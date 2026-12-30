// Reading for someone: a cleared table and three cards. Nothing here is ever saved.
import type { Ceremony, Mode, Pile, Step } from './ceremony.ts';
import { place } from './ceremony.ts';
import { CARD_IDS, cardById } from './content/cards.ts';
import type { Box } from './picture/motes.ts';
import type { Scene } from './picture/scene.ts';
import { localDay, shuffled } from './rules/draw.ts';
import { restack, SPREAD } from './rules/spread.ts';
import { button, byId } from './ui/dom.ts';
import type { Keepsake } from './ui/keepsake.ts';
import type { Notes } from './ui/notes.ts';
import { disk, layOver } from './ui/pixels.ts';
import type { Sound } from './ui/sound.ts';

const ASK = 'Let them think of their question. Then they press and hold the cards.';
/** What the button says for each card after the first. */
const NEXT = ['', 'Draw the second card', 'Draw the last card'];

export class Reading implements Mode {
  /** True from the moment the table clears until everything is back. */
  isOn = false;
  /** From bottom to top. Cards are only ever taken off the top. */
  private deck: string[] = [];
  /** The card held up is new, so it still has to be placed. */
  private isNew = false;
  private isMeaningShown = false;
  private readonly modeButton = byId<HTMLButtonElement>('mode');
  private readonly saveButton = byId('save-table');
  private readonly laidBox = byId('laid');
  private readonly spoken = byId('spoken');

  private readonly table: Ceremony;
  private readonly notes: Notes;
  private readonly keepsake: Keepsake;
  private readonly scene: Scene;
  private readonly sound: Sound;
  private readonly home: () => void;

  /** `home` takes over again once the table is back as it was. */
  constructor(table: Ceremony, notes: Notes, keepsake: Keepsake, scene: Scene, sound: Sound, home: () => void) {
    this.table = table;
    this.notes = notes;
    this.keepsake = keepsake;
    this.scene = scene;
    this.sound = sound;
    this.home = home;
    this.saveButton.append(disk());
    this.saveButton.onclick = () => this.savePicture();
  }

  // ---- in and out ----

  async enter() {
    if (this.table.step !== 'ask' && this.table.step !== 'rest') return;
    this.table.step = 'busy';
    this.isOn = true;
    this.table.play(this);
    await this.startAfresh();
  }

  async leave() {
    const { scene, table } = this, { card } = scene;
    if (table.step === 'busy' || table.step === 'shuffle') return;
    table.step = 'busy';
    table.bar.hide();
    this.notes.hide();
    this.sound.page();
    await table.lowerDeck();
    if (card) {
      // a card in the hand goes back where it came from
      const from = { ...card }, { veil } = scene, isLaid = scene.taken >= 0, to = isLaid ? scene.slot(scene.taken) : { ...scene.table.deck };
      scene.scatterFrom(card);
      await scene.tween(500, t => { place(card, from, to, t); scene.veil = veil * (1 - t); if (!isLaid) card.turn = from.turn * (1 - t); });
      scene.card = null;
      scene.taken = -1;
    }
    await scene.sweep(0);
    this.isOn = false;
    this.home();
  }

  private async startAfresh() {
    this.table.step = 'busy';
    this.table.bar.hide();
    this.sound.page();
    await this.scene.sweep(1);
    this.table.rest(ASK);
    this.table.bar.focus();
  }

  private next() {
    const { laid } = this.scene;
    if (laid.length < SPREAD) {
      this.table.step = 'draw';
      this.table.bar.show('', [[NEXT[laid.length], () => this.drawNext(), 'byTouch']]);
    } else {
      this.table.step = 'done';
      this.table.bar.show('Tap a card to see it large again.', [['New reading', () => this.startAfresh()]]);
    }
    this.table.bar.focus();
  }

  // ---- the draw ----

  shuffle() {
    this.deck = shuffled(Math.random, CARD_IDS);
  }

  cut(picks: Pile[]) {
    this.deck = restack(this.deck, picks);
    return this.deck.pop()!;
  }

  private drawNext() {
    if (this.table.step === 'draw') void this.table.drawFromDeck(this.deck.pop()!);
  }

  shown(id: string) {
    this.isNew = true;
    this.hold(id);
  }

  // ---- a card held up ----

  private hold(id: string) {
    this.isMeaningShown = false;
    this.spoken.textContent = cardById(id).name;
    this.table.step = 'up';
    this.choices();
    this.table.bar.focus();
  }

  private choices() {
    this.table.bar.show('', [
      [this.isMeaningShown ? 'Hide meaning' : 'Show meaning', () => this.toggleMeaning()],
      [this.isNew ? 'Place on the table' : 'Put it back', () => this.putDown()],
    ]);
  }

  private async toggleMeaning() {
    const { scene, table, notes } = this, card = scene.card!;
    if (table.step !== 'up') return;
    table.step = 'busy';
    this.isMeaningShown = !this.isMeaningShown;
    if (this.isMeaningShown) notes.guide(cardById(card.id)); else notes.hide();
    this.choices();
    const from = { ...card }, to = this.restingPlace();
    await scene.tween(450, t => place(card, from, to, t));
    if (this.isMeaningShown) notes.show();
    table.step = 'up';
  }

  private restingPlace() {
    return this.isMeaningShown ? this.notes.arrange(this.scene.scale, this.scene.table.h, this.table.bar.height) : this.table.large();
  }

  private async putDown() {
    const { scene, table } = this, card = scene.card!;
    if (table.step !== 'up') return;
    table.step = 'busy';
    this.notes.hide();
    table.bar.hide();
    this.spoken.textContent = '';
    this.sound.page();
    if (this.isNew) scene.scatterFrom(card);
    const at = this.isNew ? scene.laid.length : scene.taken, from = { ...card };
    await scene.tween(900, t => { place(card, from, scene.slot(at), t); scene.veil = 1 - t; });
    this.sound.snap();
    if (this.isNew) scene.laid.push(card.id);
    scene.taken = -1;
    scene.card = null;
    this.next();
  }

  private async pickUp(at: number) {
    const { scene, table } = this;
    if (table.step !== 'draw' && table.step !== 'done') return;
    table.step = 'busy';
    table.bar.hide();
    this.sound.page();
    const from = scene.slot(at), card = (scene.card = { id: scene.laid[at], ...from, turn: 1, lift: 1 });
    scene.taken = at;
    this.isNew = false;
    await scene.tween(700, t => { place(card, from, table.large(), t); scene.veil = t; });
    this.hold(card.id);
  }

  // ---- the corners ----

  stepped(step: Step) {
    this.modeButton.hidden = false;
    this.modeButton.textContent = 'Back to daily reading';
    this.modeButton.disabled = step === 'busy' || step === 'shuffle';
    this.saveButton.hidden = step !== 'done';
    this.laidBox.hidden = step !== 'draw' && step !== 'done';
    if (this.laidBox.hidden) return;
    const { laid, table } = this.scene;
    const over = (label: string, act: () => void, at: Box) => {
      const made = button('', act, 'over');
      made.ariaLabel = label;
      layOver(made, at, this.scene.scale);
      return made;
    };
    this.laidBox.replaceChildren(...laid.map((id, i) => over(cardById(id).name, () => this.pickUp(i), this.scene.slot(i))));
    if (step === 'draw') this.laidBox.append(over('The deck', () => this.drawNext(), table.deck));
  }

  resized() {
    this.stepped(this.table.step);
    if (this.table.step === 'up') Object.assign(this.scene.card!, this.restingPlace());
  }

  private async savePicture() {
    const names = this.scene.laid.map(id => cardById(id).name);
    try {
      await this.keepsake.show(this.scene.picture(), `reading-${localDay(new Date())}`, `Three cards on the table: ${names.join(', ')}.`);
    } catch {
      this.table.bar.say('The picture couldn’t be made this time.', true);
    }
  }
}
