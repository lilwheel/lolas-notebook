// The daily card: ask, draw, read, keep it in the notebook.
import type { Ceremony, Mode, Pile, Step } from './ceremony.ts';
import { place } from './ceremony.ts';
import { CARD_IDS, cardById } from './content/cards.ts';
import type { Art } from './picture/art.ts';
import type { Scene } from './picture/scene.ts';
import {
  canKeepOpen, choosePile, closeOpen, isComplete, isFirstDraw, keepOpen, keepWaiting, localDay, shuffleAndCut, waitingCard, type Deal,
} from './rules/draw.ts';
import type { Store } from './rules/store.ts';
import type { Choice } from './ui/bar.ts';
import { Book } from './ui/book.ts';
import { byId, writtenDate } from './ui/dom.ts';
import { askToStay, canInstallNow, HOW, installNow, shouldOffer, WHY } from './ui/install.ts';
import type { Keepsake } from './ui/keepsake.ts';
import type { Notes } from './ui/notes.ts';
import { layOver } from './ui/pixels.ts';
import type { Sound } from './ui/sound.ts';

const today = () => localDay(new Date());

export class Ritual implements Mode {
  private deal: Deal | null = null;
  private readonly book: Book;
  private readonly openButton = byId('open');
  private readonly closeButton = byId('close');
  private readonly guideButton = byId('guide');
  private readonly settingsButton = byId('open-settings');
  private readonly modeButton = byId<HTMLButtonElement>('mode');
  /** What the bar goes back to after the notebook or a reading. */
  private comeBack: () => void = () => this.ask();

  private readonly table: Ceremony;
  private readonly notes: Notes;
  private readonly keepsake: Keepsake;
  private readonly scene: Scene;
  private readonly art: Art;
  private readonly store: Store;
  private readonly sound: Sound;

  constructor(table: Ceremony, notes: Notes, keepsake: Keepsake, scene: Scene, art: Art, store: Store, sound: Sound) {
    this.table = table;
    this.notes = notes;
    this.keepsake = keepsake;
    this.scene = scene;
    this.art = art;
    this.store = store;
    this.sound = sound;
    this.book = new Book(art, {
      progress: () => store.get(),
      waiting: () => waitingCard(store.get(), today()),
      keepWaiting: () => { store.update(p => keepWaiting(p, today())); askToStay(); },
      pageTurned: sound.page,
    });
    this.openButton.onclick = () => this.openBook();
    this.closeButton.onclick = () => this.close();
    addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) this.close(); });
    this.fit();
  }

  begin() {
    this.table.play(this);
    const p = this.store.get();
    if (p.open) return this.table.bringBack(p.open.card, 'Your card is still here. Turn it over.');
    if (!p.first && !p.installOffered && shouldOffer()) return this.offerInstall();
    this.ask();
  }

  // ---- before the cards ----

  private offerInstall() {
    const done = () => { this.store.update(p => ({ ...p, installOffered: true })); this.ask(); };
    this.bar.show(WHY, [
      ['Add it', async () => {
        if (canInstallNow()) { await installNow(); done(); } else this.bar.show(HOW, [['Carry on here', done]], true);
      }],
      ['Not now', done],
    ], true);
  }

  private ask() {
    this.table.step = 'ask';
    this.comeBack = () => this.ask();
    this.bar.show('Before you touch the cards, think of what you want to ask.', [['Next', () => this.askWell(), 'byTouch']]);
  }

  private askWell() {
    this.comeBack = () => this.askWell();
    this.bar.show('Not a yes or no. Instead of “Will he call?”, try “What should I know about him?”', [
      ['I have my question', () => this.rest('Keep it in your head. Now press and hold the cards.'), 'byTouch'],
      ['Nothing today', () => this.rest('Then ask, “What do I need today?” Keep it in your head, then press and hold the cards.'), 'byTouch'],
    ]);
  }

  private rest(hint: string) {
    this.table.rest(hint);
  }

  // ---- the draw ----

  shuffle() {
    this.deal = shuffleAndCut(Math.random, CARD_IDS, this.store.get(), today());
  }

  cut(picks: Pile[]) {
    const pile = picks[2];
    // the day may have turned since the shuffle; if so, shuffle by the new day's rules
    const day = today(), saved = this.store.get();
    if (isFirstDraw(saved, day) && saved.kept[this.deal!.tops[pile]] && !isComplete(saved)) this.shuffle();
    const deal = this.deal!;
    return this.store.update(p => choosePile(p, deal, pile, day)).open!.card;
  }

  async shown(id: string) {
    const p = this.store.get(), { scene, notes } = this, card = scene.card!;
    notes.write(cardById(id), p.open?.isFirst ? p.first?.answer : '');
    this.readingChoices();
    const large = { ...card }, rest = this.arrange();
    this.bar.hide();
    await scene.tween(900, t => place(card, large, rest, t));
    this.table.step = 'read';
    notes.show();
    // the writing arrives first, then what to do with it
    await scene.wait(2600);
    if (this.isReading()) this.readingChoices();
  }

  private get bar() {
    return this.table.bar;
  }

  private isReading() {
    return this.table.step === 'read';
  }

  private arrange() {
    const { scale, table } = this.scene;
    return this.notes.arrange(scale, table.h, this.bar.height);
  }

  private readingChoices() {
    const p = this.store.get(), card = cardById(this.scene.card!.id);
    const picture: Choice = ['Save a picture', () => this.savePicture()];
    if (canKeepOpen(p)) return this.bar.show('', [['Keep this card', () => this.putAway(true)], picture]);
    const quiet = p.kept[card.id] ? 'This one is already in the notebook.'
      : p.first ? `Today’s card for the notebook is ${cardById(p.first.card).name}.` : '';
    this.bar.show(quiet, [picture]);
  }

  private async savePicture() {
    const card = cardById(this.scene.card!.id);
    try {
      await this.keepsake.showCard(card, this.art.faces.get(card.id)!, this.notes.answer, writtenDate(today()));
    } catch {
      this.bar.say('The picture couldn’t be made this time.', true);
    }
  }

  // ---- the finish ----

  private async putAway(keep: boolean) {
    const { scene } = this, card = scene.card;
    if (this.table.step !== 'read' || !card) return;
    this.table.step = 'busy';
    const { answer } = this.notes, before = this.store.get(), kept = keep && canKeepOpen(before);
    const after = this.store.update(p => (kept ? keepOpen(p, answer) : closeOpen(p, answer)));
    if (kept) askToStay();
    this.notes.hide();
    this.bar.hide();
    this.sound.page();
    scene.scatterFrom(card);
    const from = { ...card }, { book, deck } = scene.table;
    const to = kept ? { x: book.x + 26, y: book.y + book.h / 2 - 28, w: 44, h: 58 } : { ...deck };
    await scene.tween(1200, t => {
      place(card, from, to, t);
      card.lift = 1 - t;
      scene.veil = 1 - t;
      if (!kept) card.turn = 1 - t;
    });
    scene.card = null;
    if (kept && isComplete(after)) { this.again('That was the last one. The notebook is full.'); this.openBook(); return; }
    const waiting = waitingCard(after, today());
    this.again(!this.store.saved ? 'This phone isn’t letting the notebook save, so it may forget your cards.'
      : kept ? 'It’s in the notebook. Ask again whenever you like.'
      : before.open?.isFirst && waiting ? 'Ask again whenever you like. Today’s card waits in the notebook until midnight.'
      : 'Ask again whenever you like.');
    this.bar.focus();
  }

  /** Back from a reading. */
  back() {
    this.table.play(this);
    this.comeBack();
    this.modeButton.focus({ preventScroll: true });
  }

  private again(hint: string) {
    this.table.step = 'ask';
    this.comeBack = () => this.again(hint);
    this.bar.show(hint, [['I have another question', () => this.rest('Keep it in your head. Now press and hold the cards.'), 'byTouch']], !this.store.saved);
  }

  // ---- the notebook ----

  private openBook() {
    if (this.table.step !== 'ask' && this.table.step !== 'rest') return;
    if (this.table.step === 'rest') this.comeBack = () => this.rest(this.table.hint);
    this.table.step = 'busy';
    this.bar.hide();
    this.sound.page();
    void this.scene.tween(620, t => { this.scene.bookOpen = t; this.scene.veil = 0.75 * t; }).then(() => {
      this.book.open();
      this.table.step = 'book';
    });
  }

  private close() {
    if (this.table.step === 'read') void this.putAway(false);
    if (this.table.step !== 'book') return;
    this.table.step = 'busy';
    this.book.close();
    this.sound.page();
    void this.scene.tween(520, t => { this.scene.bookOpen = 1 - t; this.scene.veil = 0.75 * (1 - t); }).then(() => {
      this.comeBack();
      this.openButton.focus({ preventScroll: true });
    });
  }

  stepped(step: Step) {
    const free = step === 'ask' || step === 'rest';
    this.openButton.hidden = !free;
    this.closeButton.hidden = step !== 'read' && step !== 'book';
    this.modeButton.hidden = !free;
    // the open notebook lies over these
    this.guideButton.hidden = this.settingsButton.hidden = step === 'book';
    this.modeButton.textContent = 'Reading mode';
    this.modeButton.disabled = false;
  }

  private fit() {
    layOver(this.openButton, this.scene.table.book, this.scene.scale);
  }

  resized() {
    this.fit();
    if (this.table.step === 'book') this.book.fit();
    if (this.table.step === 'read') Object.assign(this.scene.card!, this.arrange());
  }
}
