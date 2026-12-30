// What the daily card and a reading share: press and hold, let go, cut, put the piles in order, turn the top card.
import { CARD_IDS } from './content/cards.ts';
import { topOfPile } from './picture/air.ts';
import type { Box } from './picture/motes.ts';
import type { Scene, Shown } from './picture/scene.ts';
import { restack, shuffled } from './rules/draw.ts';
import { Bar, type Choice } from './ui/bar.ts';
import { byId } from './ui/dom.ts';
import { setPixelSize } from './ui/pixels.ts';
import type { Sound } from './ui/sound.ts';

export type Pile = 0 | 1 | 2;
export type Step = 'busy' | 'ask' | 'rest' | 'shuffle' | 'cut' | 'turn' | 'read' | 'book' | 'draw' | 'up' | 'done';

/** The mode being played. It decides which card it is, and what happens once it's turned. */
export interface Mode {
  /** The step has changed: show the right corner buttons. */
  stepped(step: Step): void;
  /** The deck is cut, and this is the card on top. Called before anything else moves. */
  drawn(id: string): void;
  /** The card has had its moment, large in the dark. */
  shown(id: string): void;
  resized(): void;
}

const PILE_NAMES = ['Left', 'Middle', 'Right'];
/** What is asked before each pile is picked. */
const CUT = ['Cut in three. Which pile goes at the bottom?', 'Which one goes in the middle?', 'And the last one goes on top.'];
const SHORTEST_HOLD = 0.9;
/** While the cards are held, the whole deck is shuffled again this often, in milliseconds. */
const SHUFFLE_AGAIN = 2000;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class Ceremony {
  readonly bar = new Bar();
  /** The last thing said while the deck was waiting. */
  hint = '';
  private mode!: Mode;
  private now: Step = 'busy';
  /** From bottom to top. Cards are only ever taken off the top. */
  private deck: string[] = [];
  private shuffling = 0;
  /** A pile is on its way to the new deck. */
  private isStacking = false;
  private pointer: number | null = null;
  private readonly scene: Scene;
  private readonly sound: Sound;

  constructor(scene: Scene, sound: Sound) {
    this.scene = scene;
    this.sound = sound;
    scene.onRiffle = sound.riffle;
    scene.onKnock = sound.snap;
    setPixelSize(scene.scale);
    addEventListener('resize', () => this.resized());
    this.bar.onSwitch = () => this.mode.resized();
    this.bar.onTap = () => { if (this.step === 'ask' && this.bar.isGuiding) this.bar.goOn(); };
    this.listenToTable();
  }

  get step() {
    return this.now;
  }

  set step(step: Step) {
    this.now = step;
    this.mode.stepped(step);
  }

  play(mode: Mode) {
    this.mode = mode;
  }

  // ---- the shuffle ----

  rest(hint: string) {
    this.hint = hint;
    this.step = 'rest';
    this.bar.show(hint, [['Or shuffle for me', () => this.shuffleForMe(), 'byTouch']]);
  }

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
    // only while the table is quiet
    if (['ask', 'rest', 'draw', 'done'].includes(this.step) && this.scene.tapNino(x, y)) return;
    if (this.step === 'ask') {
      // a tap anywhere moves the opening lines on
      if (this.bar.isGuiding) return this.bar.goOn();
      // without the guide text nobody is asked for a question first, so the cards are ready at once
      this.rest('Press and hold the cards.');
    }
    if (this.step === 'turn') void this.turn();
    else if (this.step === 'rest') {
      if (this.scene.calm) return this.shuffleForMe();
      this.startShuffle('Keep holding. They move on their own.');
      hold();
    } else if (this.step === 'cut') {
      const air = this.scene.air!, pile = Math.round((x - this.scene.table.cx) / air.gap) + 1;
      if (Math.abs(y - air.midY) < 52 && pile >= 0 && pile <= 2) void this.pick(pile as Pile);
    }
  }

  private startShuffle(hint: string) {
    this.step = 'shuffle';
    // the shuffle is real. How long the cards are held decides which order they stop in
    this.shuffle();
    this.shuffling = setInterval(() => this.shuffle(), SHUFFLE_AGAIN);
    this.bar.show(hint);
    this.scene.liftDeck();
    this.scene.isHeld = true;
  }

  private shuffle() {
    this.deck = shuffled(Math.random, CARD_IDS);
  }

  private shuffleForMe() {
    if (this.step !== 'rest') return;
    this.startShuffle('They move on their own.');
    if (this.scene.calm) { this.scene.air!.lift = 1; void this.gather(); return; }
    void this.scene.wait(2600).then(() => this.gather());
  }

  /** Too short: the deck goes gently back down. */
  private async setDown() {
    this.step = 'busy';
    await this.lowerDeck();
    this.rest('Hold a little longer.');
  }

  /** Whatever is in the air goes back to being one deck on the table. */
  async lowerDeck() {
    const { scene } = this, { air } = scene;
    clearInterval(this.shuffling);
    scene.isHeld = false;
    if (!air) return;
    const { lift, ring, split } = air;
    await scene.tween(700, t => { air.lift = lift * (1 - t); air.ring = ring * (1 - t); air.split = split * (1 - t); });
    await scene.wait(250);
    scene.air = null;
  }

  private async gather() {
    this.step = 'busy';
    this.scene.isHeld = false;
    clearInterval(this.shuffling);
    this.bar.show('…');
    const { scene } = this, air = scene.air!, { lift, ring, speed } = air;
    await scene.tween(900, t => { air.ring = ring * (1 - t); air.lift = mix(lift, 1, t); air.speed = speed * (1 - t); });
    await scene.wait(350);
    this.sound.snap();
    await scene.tween(1100, t => { air.split = t; });
    this.step = 'cut';
    this.isStacking = false;
    this.askForPile();
  }

  private askForPile() {
    const { picks } = this.scene.air!, left = ([0, 1, 2] as const).filter(p => !picks.includes(p));
    const choices = left.map((p): Choice => [PILE_NAMES[p], () => this.pick(p), 'byTouch']);
    if (picks.length) choices.push(['Undo', () => this.undoPick()]);
    this.bar.show(CUT[picks.length], choices);
    this.bar.focus();
  }

  /** The last pile picked goes back to its place. */
  private async undoPick() {
    const { air } = this.scene;
    if (this.step !== 'cut' || this.isStacking || !air?.picks.length) return;
    this.isStacking = true;
    const pile = air.picks[air.picks.length - 1];
    this.sound.snap();
    await this.scene.tween(450, t => { air.stacked[pile] = 1 - t; });
    air.picks.pop();
    this.isStacking = false;
    if (this.step === 'cut') this.askForPile();
  }

  private async pick(pile: Pile) {
    const { scene } = this, air = scene.air!;
    if (this.step !== 'cut' || this.isStacking || air.picks.includes(pile)) return;
    this.isStacking = true;
    air.picks.push(pile);
    const isLast = air.picks.length === 3;
    let id = '';
    if (isLast) {
      // the card is settled here, before anything else moves
      this.deck = restack(this.deck, air.picks);
      id = this.deck.pop()!;
      this.mode.drawn(id);
      this.step = 'busy';
      this.bar.show('…');
    }
    this.sound.snap();
    await scene.tween(550, t => { air.stacked[pile] = t; });
    this.isStacking = false;
    if (!isLast) {
      if (this.step === 'cut') this.askForPile();
      return;
    }
    await scene.tween(700, t => { air.join = t; });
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

  /** Slide the next card off the deck on the table. */
  async drawNext() {
    const { scene } = this, id = this.deck.pop()!, from = { ...scene.table.deck }, card: Shown = (scene.card = { id, ...from, turn: 0, lift: 0 });
    this.step = 'busy';
    this.bar.show('…');
    this.sound.snap();
    scene.gatherAround(card);
    const to = this.facing();
    await scene.tween(900, t => { place(card, from, to, t); card.lift = 0.6 * t; });
    this.readyToTurn('Turn it over.');
  }

  // ---- the reveal ----

  /** A card that was chosen before the app was closed waits again, face down. */
  bringBack(id: string, hint: string) {
    const card = (this.scene.card = { id, ...this.facing(), turn: 0, lift: 0.6 });
    this.scene.gatherAround(card);
    this.readyToTurn(hint);
  }

  private readyToTurn(hint: string) {
    this.step = 'turn';
    this.bar.show(hint, [['Turn the card', () => this.turn(), 'byTouch']]);
    this.bar.focus();
  }

  private async turn() {
    const { scene } = this, { card } = scene;
    if (this.step !== 'turn' || !card) return;
    this.step = 'busy';
    this.bar.hide();
    const y0 = card.y;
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
      place(card, from, this.large(), t);
      scene.veil = t;
    });
    scene.dipFlame(1.2);
    if (!scene.calm) await scene.tween(1000, t => { scene.glint = t; });
    scene.glint = -1;
    await scene.wait(700);
    this.mode.shown(card.id);
  }

  /** Where a face-down card waits. */
  private facing(): Box {
    const { cx, h } = this.scene.table;
    return { x: cx - 32, y: Math.round(h * 0.5 - 56), w: 64, h: 112 };
  }

  /** Where a card is shown large. */
  large(): Box {
    const { cx, h } = this.scene.table;
    return { x: cx - 64, y: Math.round(h * 0.46 - 112), w: 128, h: 224 };
  }

  private resized() {
    this.scene.resize();
    setPixelSize(this.scene.scale);
    if (this.step === 'turn') Object.assign(this.scene.card!, this.facing());
    this.mode.resized();
  }
}

/** Put a card part of the way between two places. */
export function place(card: Shown, from: Box, to: Box, t: number) {
  card.x = mix(from.x, to.x, t);
  card.y = mix(from.y, to.y, t);
  card.w = mix(from.w, to.w, t);
  card.h = mix(from.h, to.h, t);
}
