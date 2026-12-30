// The ritual, step by step: ask, shuffle, let go, cut, choose, turn, read, finish.
import { CARD_IDS, cardById } from './content/cards.ts';
import { topOfPile } from './picture/air.ts';
import type { Art } from './picture/art.ts';
import type { Scene, Shown } from './picture/scene.ts';
import {
  canKeepOpen, choosePile, closeOpen, isComplete, isFirstDraw, keepOpen, keepWaiting, localDay, shuffleAndCut, waitingCard, type Deal,
} from './rules/draw.ts';
import type { Store } from './rules/store.ts';
import { Bar, type Choice } from './ui/bar.ts';
import { Book } from './ui/book.ts';
import { byId, writtenDate } from './ui/dom.ts';
import { askToStay, canInstallNow, HOW, installNow, shouldOffer, WHY } from './ui/install.ts';
import { Keepsake } from './ui/keepsake.ts';
import { Notes } from './ui/notes.ts';
import type { Sound } from './ui/sound.ts';

type Step = 'ask' | 'rest' | 'shuffle' | 'busy' | 'cut' | 'turn' | 'read' | 'book';
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const today = () => localDay(new Date());
const SHORTEST_HOLD = 0.9;

export class Ritual {
  private step: Step = 'busy';
  private deal: Deal | null = null;
  private pointer: number | null = null;
  private readonly bar = new Bar();
  private readonly notes = new Notes();
  private readonly keepsake = new Keepsake();
  private readonly book: Book;
  private readonly openButton = byId('open');
  private readonly closeButton = byId('close');
  /** What the bar goes back to when the notebook closes. */
  private afterBook: () => void = () => this.ask();

  private readonly scene: Scene;
  private readonly art: Art;
  private readonly store: Store;
  private readonly sound: Sound;

  constructor(scene: Scene, art: Art, store: Store, sound: Sound) {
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
    scene.onRiffle = sound.riffle;
    this.openButton.onclick = () => this.openBook();
    this.closeButton.onclick = () => this.close();
    addEventListener('keydown', e => { if (e.key === 'Escape' && !this.keepsake.isOpen) this.close(); });
    addEventListener('resize', () => this.resized());
    this.listenToTable();
  }

  begin() {
    const p = this.store.get();
    if (p.open) return this.resume(p.open.card);
    if (!p.first && !p.installOffered && shouldOffer()) return this.offerInstall();
    this.ask();
  }

  // ---- before the cards ----

  private offerInstall() {
    const done = () => { this.store.update(p => ({ ...p, installOffered: true })); this.ask(); };
    this.bar.show(WHY, [
      ['Add it', async () => {
        if (canInstallNow()) { await installNow(); done(); } else this.bar.show(HOW, [['Carry on here', done]]);
      }],
      ['Not now', done],
    ]);
  }

  private ask() {
    this.setStep('ask');
    this.afterBook = () => this.ask();
    this.bar.show('Before you touch the cards, think of what you want to ask.', [['Next', () => this.askWell()]]);
  }

  private askWell() {
    this.afterBook = () => this.askWell();
    this.bar.show('Not a yes or no. Instead of “Will he call?”, try “What should I know about him?”', [
      ['I have my question', () => this.rest('Keep it in your head. Now press and hold the cards.')],
      ['Nothing today', () => this.rest('Then ask, “What do I need today?” Keep it in your head, then press and hold the cards.')],
    ]);
  }

  private rest(hint: string) {
    this.setStep('rest');
    this.afterBook = () => this.rest(hint);
    this.bar.show(hint, [['Or shuffle for me', () => this.shuffleForMe()]]);
  }

  // ---- the shuffle ----

  private listenToTable() {
    const table = byId<HTMLCanvasElement>('table');
    // holding must never open the phone's own menu or select anything
    table.addEventListener('contextmenu', e => e.preventDefault());
    table.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    table.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button > 0) return;
      e.preventDefault();
      (document.activeElement as HTMLElement | null)?.blur();
      const x = e.offsetX / this.scene.scale, y = e.offsetY / this.scene.scale;
      this.touched(x, y, () => { this.pointer = e.pointerId; table.setPointerCapture(e.pointerId); });
    });
    const letGo = (e: PointerEvent) => {
      if (e.pointerId !== this.pointer) return;
      this.pointer = null;
      if (this.step === 'shuffle') void (this.scene.holding > SHORTEST_HOLD ? this.gather() : this.setDown());
    };
    table.addEventListener('pointerup', letGo);
    table.addEventListener('pointercancel', letGo);
  }

  private touched(x: number, y: number, hold: () => void) {
    const { book, deck } = this.scene.table;
    const on = (b: { x: number; y: number; w: number; h: number }, slack = 0) =>
      x > b.x - slack && x < b.x + b.w + slack && y > b.y - slack && y < b.y + b.h + slack;
    if (this.step === 'turn') void this.turn();
    else if ((this.step === 'ask' || this.step === 'rest') && on(book) && !on(deck)) this.openBook();
    else if (this.step === 'rest') {
      if (this.scene.calm) return this.shuffleForMe();
      this.startShuffle('Keep holding. They move on their own.');
      hold();
    } else if (this.step === 'cut') {
      const air = this.scene.air!, pile = Math.round((x - this.scene.table.cx) / air.gap) + 1;
      if (Math.abs(y - air.midY) < 52 && pile >= 0 && pile <= 2) void this.choose(pile as 0 | 1 | 2);
    }
  }

  private startShuffle(hint: string) {
    this.setStep('shuffle');
    this.bar.show(hint);
    this.scene.liftDeck();
    this.scene.isHeld = true;
  }

  private shuffleForMe() {
    if (this.step !== 'rest') return;
    this.startShuffle('They move on their own.');
    if (this.scene.calm) { this.scene.air!.lift = 1; void this.gather(); return; }
    void this.scene.wait(2600).then(() => this.gather());
  }

  /** Too short: the deck goes gently back down. */
  private async setDown() {
    this.setStep('busy');
    this.scene.isHeld = false;
    const air = this.scene.air!, { lift, ring } = air;
    await this.scene.tween(700, t => { air.lift = lift * (1 - t); air.ring = ring * (1 - t); });
    await this.scene.wait(250);
    this.scene.air = null;
    this.rest('Hold a little longer.');
  }

  private async gather() {
    this.setStep('busy');
    this.scene.isHeld = false;
    // the shuffle is real: this is where the order is set, before the cut
    this.deal = shuffleAndCut(Math.random, CARD_IDS, this.store.get(), today());
    this.bar.show('…');
    const { scene } = this, air = scene.air!, { lift, ring, speed } = air;
    await scene.tween(900, t => { air.ring = ring * (1 - t); air.lift = mix(lift, 1, t); air.speed = speed * (1 - t); });
    await scene.wait(350);
    this.sound.snap();
    await scene.tween(1100, t => { air.split = t; });
    this.setStep('cut');
    this.bar.show('Cut in three. Which pile goes on top?', [
      ['Left', () => this.choose(0)], ['Middle', () => this.choose(1)], ['Right', () => this.choose(2)],
    ]);
    this.bar.focus();
  }

  private async choose(pile: 0 | 1 | 2) {
    if (this.step !== 'cut' || !this.deal) return;
    this.setStep('busy');
    // the day may have turned since the shuffle; if so, shuffle by the new day's rules
    const day = today(), saved = this.store.get(), { scene } = this, air = scene.air!;
    if (isFirstDraw(saved, day) && saved.kept[this.deal.tops[pile]] && !isComplete(saved))
      this.deal = shuffleAndCut(Math.random, CARD_IDS, saved, day);
    const deal = this.deal, id = this.store.update(p => choosePile(p, deal, pile, day)).open!.card;
    this.bar.show('…');
    this.sound.snap();
    air.picked = pile;
    await scene.tween(1100, t => { air.drop = t; air.forward = t; });
    await scene.wait(250);
    const top = topOfPile(pile), from = air.cards[top];
    const card: Shown = { id, x: from.x - 19, y: from.y - 33, w: 38, h: 67, turn: 0, lift: 0.6 }, rest = this.facing();
    air.gone = top;
    scene.card = card;
    scene.burstFrom(card);
    this.sound.snap();
    const start = { ...card };
    await scene.tween(1200, t => { place(card, start, rest, t); air.down = t; });
    scene.air = null;
    this.readyToTurn('Turn it over.');
  }

  /** The app was closed after a pile was chosen. The same card is still here. */
  private resume(id: string) {
    const card = (this.scene.card = { id, ...this.facing(), turn: 0, lift: 0.6 });
    this.scene.gatherAround(card);
    this.readyToTurn('Your card is still here. Turn it over.');
  }

  private readyToTurn(hint: string) {
    this.setStep('turn');
    this.bar.show(hint, [['Turn the card', () => this.turn()]]);
    this.bar.focus();
  }

  /** Where a face-down card waits. */
  private facing() {
    const { cx, h } = this.scene.table;
    return { x: cx - 32, y: Math.round(h * 0.5 - 56), w: 64, h: 112 };
  }

  // ---- the reveal ----

  private async turn() {
    const { scene } = this, card = scene.card;
    if (this.step !== 'turn' || !card) return;
    this.setStep('busy');
    this.bar.hide();
    const { cx, h } = scene.table, y0 = card.y;
    await scene.wait(350);
    scene.dipFlame(0.55);
    await scene.tween(260, t => { card.y = y0 + 4 * t; });
    this.sound.snap();
    await scene.tween(760, t => {
      card.turn = t;
      card.lift = 0.6 + 0.4 * t;
      card.y = y0 + 4 - 9 * Math.sin(t * Math.PI) - 4 * t;
    });
    await scene.wait(300);
    // time stops: the room goes dark and the art gets its moment
    this.sound.page();
    const from = { ...card };
    await scene.tween(900, t => {
      place(card, from, { x: cx - 64, y: Math.round(h * 0.46 - 112), w: 128, h: 224 }, t);
      scene.veil = t;
    });
    scene.dipFlame(1.2);
    if (!scene.calm) await scene.tween(1000, t => { scene.glint = t; });
    scene.glint = -1;
    await scene.wait(700);
    const p = this.store.get();
    this.notes.write(cardById(card.id), p.open?.isFirst ? p.first?.answer : '');
    this.readingChoices();
    const large = { ...card }, rest = this.arrange();
    this.bar.hide();
    await scene.tween(900, t => place(card, large, rest, t));
    this.setStep('read');
    this.notes.show();
    // the writing arrives first, then what to do with it
    await scene.wait(2600);
    if (this.isReading()) this.readingChoices();
  }

  private isReading() {
    return this.step === 'read';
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
      await this.keepsake.show(card, this.art.faces.get(card.id)!, this.notes.answer, writtenDate(today()));
    } catch {
      this.bar.say('The picture couldn’t be made this time.');
    }
  }

  // ---- the finish ----

  private async putAway(keep: boolean) {
    const { scene } = this, card = scene.card;
    if (this.step !== 'read' || !card) return;
    this.setStep('busy');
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

  private again(hint: string) {
    this.setStep('ask');
    this.afterBook = () => this.again(hint);
    this.bar.show(hint, [['I have another question', () => this.rest('Keep it in your head. Now press and hold the cards.')]]);
  }

  // ---- the notebook ----

  private openBook() {
    if (this.step !== 'ask' && this.step !== 'rest') return;
    this.setStep('busy');
    this.bar.hide();
    this.sound.page();
    void this.scene.tween(620, t => { this.scene.bookOpen = t; this.scene.veil = 0.75 * t; }).then(() => {
      this.book.open();
      this.setStep('book');
    });
  }

  private close() {
    if (this.step === 'read') void this.putAway(false);
    if (this.step !== 'book') return;
    this.setStep('busy');
    this.book.close();
    this.sound.page();
    void this.scene.tween(520, t => { this.scene.bookOpen = 1 - t; this.scene.veil = 0.75 * (1 - t); }).then(() => {
      this.afterBook();
      this.openButton.focus({ preventScroll: true });
    });
  }

  private setStep(step: Step) {
    this.step = step;
    this.openButton.hidden = step !== 'ask' && step !== 'rest';
    this.closeButton.hidden = step !== 'read' && step !== 'book';
  }

  private resized() {
    this.scene.resize();
    const { card } = this.scene;
    if (!card) return;
    if (this.step === 'read') Object.assign(card, this.arrange());
    else if (this.step === 'turn') Object.assign(card, this.facing());
  }
}

function place(card: Shown, from: { x: number; y: number; w: number; h: number }, to: { x: number; y: number; w: number; h: number }, t: number) {
  card.x = mix(from.x, to.x, t);
  card.y = mix(from.y, to.y, t);
  card.w = mix(from.w, to.w, t);
  card.h = mix(from.h, to.h, t);
}
