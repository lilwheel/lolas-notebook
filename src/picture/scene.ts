// Paints the table, the lamp and the cards, one small grid of pixels scaled up by whole numbers.
import { Air } from './air.ts';
import { LAID, type Art } from './art.ts';
import { LIT, stepOf } from './light.ts';
import { Dust, Embers, type Box } from './motes.ts';
import { C, Pix, type Rgb } from './pix.ts';
import { Smooth } from './smooth.ts';
import { buildTable, NINO, type Table } from './table.ts';
import { LANDS, leanAt, NOTICED, OVER, spotOn, UPRIGHT } from './tumble.ts';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
/** Three slow waves at uneven speeds, so the flicker never visibly repeats. */
const sway = (t: number) => Math.sin(t * 1.7) + Math.sin(t * 3.3 + 1.5) * 0.5 + Math.sin(t * 7.1 + 0.3) * 0.25;

/** How everything moves: in steps like an old console, smoothly, or not at all. */
export type Look = '90s' | 'hd' | 'fade';

const BUSY_FRAME = 1000 / 24, QUIET_FRAME = 1000 / 12;
/** How long a change takes when nothing moves, in milliseconds. */
const FADE = 240;

/** The one card being shown to the player. */
export interface Shown extends Box {
  id: string;
  /** 0 face down, 1 face up */ turn: number;
  /** how much it is lit for itself, 0 to 1 */ lift: number;
}

const ANGLES = 6; // turned cards use 13 fixed angles, six each way
interface Turned { w: number; h: number; from: Int32Array; edge: Uint8Array }

export class Scene {
  table!: Table;
  air: Air | null = null;
  card: Shown | null = null;
  /** Holding the cards: they lift, and spin faster the longer it lasts. */
  holding = 0;
  isHeld = false;
  /** 0 the room, 1 near black */
  veil = 0;
  /** 0 closed on the table, 1 open in front of you */
  bookOpen = 0;
  /** 0 the everyday table, 1 cleared for a reading */
  cleared = 0;
  /** The cards of a reading, in the order they were laid. */
  readonly laid: string[] = [];
  /** Which of them is held up instead of lying there, or -1 */
  taken = -1;
  /** 0 lying there, 1 faded away */
  private laidGone = 0;
  /** Where the band of lamplight is on the card, or -1 */
  glint = -1;
  /** Called about twice a second or faster while the cards turn, for the sound. */
  onRiffle: () => void = () => {};
  private look: Look = '90s';
  private readonly smooth: Smooth;
  private zoom = 1;
  /** When the table was last painted, and how long that takes. */
  private tableAt = 0;
  private tableCost = 4;
  /** Called when the Santo Nino lands, and when he's back on his feet. */
  onKnock: () => void = () => {};
  /** Seconds since he was tapped, or -1. */
  private tumble = -1;
  /** The picture being faded away from, and how much of it is left. */
  private before = new Uint8ClampedArray(0);
  private fade = 0;

  private readonly canvas: HTMLCanvasElement;
  private readonly out: CanvasRenderingContext2D;
  private readonly art: Art;
  private readonly dust = new Dust();
  private readonly embers = new Embers();
  private readonly turned = new Map<number, Turned>();
  private image!: ImageData;
  private frame!: Pix;
  /** What each pixel belongs to: 0 the table, 1 a floating card, 2 the shown card, 3 the lifted notebook, 4 a card of a reading, 5 the Santo Nino */
  private owner!: Uint8Array;
  private own!: Float32Array;
  private lifted!: Float32Array;
  private time = 0;
  private last = 0;
  private riffle = 0;
  private flicker = 1;
  private dip = 1;
  private tweens = new Set<(dt: number) => void>();
  /** 0 everything, 1 half the embers, 2 half the dust too, 3 no ripple either */
  private savings = 0;
  private slowFor = 0;

  constructor(canvas: HTMLCanvasElement, over: HTMLCanvasElement, art: Art) {
    this.smooth = new Smooth(over, art.back, art.faces);
    this.canvas = canvas;
    this.out = canvas.getContext('2d', { alpha: false })!;
    this.art = art;
    this.resize();
    requestAnimationFrame(this.loop);
  }

  /** No movement: everything changes with a quick fade. */
  get calm() {
    return this.look === 'fade';
  }

  private get isSmooth() {
    return this.look === 'hd';
  }

  /** The smooth look is also quicker. */
  private get pace() {
    return this.isSmooth ? 1.8 : 1;
  }

  setLook(look: Look) {
    this.look = look;
    this.smooth.clear();
    if (this.calm) this.stopTumble();
    this.dip = this.flicker = 1;
  }

  /** CSS pixels to each pixel of the picture. */
  get scale() {
    return this.canvas.clientWidth / this.table.w;
  }

  resize() {
    const d = devicePixelRatio || 1, vw = innerWidth, vh = innerHeight;
    const s = Math.max(1, Math.floor(Math.min(vw / 176, vh / 300) * d));
    const w = Math.ceil((vw * d) / s), h = Math.ceil((vh * d) / s);
    if (this.table?.w === w && this.table.h === h) return;
    this.zoom = s;
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.width = `${(w * s) / d}px`;
    this.canvas.style.height = `${(h * s) / d}px`;
    this.table = buildTable(w, h);
    this.slideDeck();
    this.image = this.out.createImageData(w, h);
    this.frame = new Pix(w, h, this.image.data);
    this.owner = new Uint8Array(w * h);
    this.own = new Float32Array(w * h);
    this.lifted = new Float32Array(w * h);
    this.fade = 0;
    if (this.air) this.air = Object.assign(new Air(this.table), pickState(this.air));
    this.air?.settleNow();
    this.paint();
  }

  /** Change something smoothly. The picture's own clock drives it, so it waits while the app is hidden. */
  tween(ms: number, change: (t: number) => void): Promise<void> {
    if (this.calm) {
      // steps that follow at once share one fade, from what is showing now
      if (this.fade < 1) {
        this.before = this.image.data.slice();
        this.fade = 1;
      }
      change(1);
      this.air?.settleNow();
      this.paint();
      return Promise.resolve();
    }
    return new Promise(done => {
      let t = 0;
      const run = (dt: number) => {
        t = Math.min(1, t + (dt * 1000 * this.pace) / ms);
        change(ease(t));
        if (t === 1) { this.tweens.delete(run); done(); }
      };
      this.tweens.add(run);
    });
  }

  wait(ms: number) {
    return this.tween(ms, () => {});
  }

  /** Where a card of a reading lies: three in a row, below the deck. */
  slot(i: number): Box {
    const { cx, top, h } = this.table;
    return { x: cx - 82 + i * 58, y: Math.min(top + 96, h - LAID.h - Math.round(112 / this.scale)), ...LAID };
  }

  private slideDeck() {
    const { deck, home, aside } = this.table;
    deck.x = mix(home.x, aside.x, this.cleared);
    deck.y = mix(home.y, aside.y, this.cleared);
  }

  /** Clear the table for a reading (1), or put it back (0). Cards already laid are swept away too. */
  async sweep(to: 0 | 1) {
    const { book, strand } = this.table, from = this.cleared, things: Box[] = this.laid.map((_, i) => this.slot(i));
    if (to !== from) things.push(book, { x: strand.x, y: strand.y, w: strand.pix.w, h: strand.pix.h });
    if (!this.calm) this.embers.loosen(things);
    this.dipFlame(0.7);
    await this.tween(900, t => {
      this.cleared = mix(from, to, t);
      this.laidGone = t;
      this.slideDeck();
    });
    this.laid.length = 0;
    this.laidGone = 0;
    if (!this.calm) this.embers.pop();
    await this.wait(350);
  }

  /** The table as it looks now, without the buttons, for keeping. */
  picture(): HTMLCanvasElement {
    this.flicker = this.dip = 1;
    this.fade = 0;
    this.paint();
    const { cx, top, w: all } = this.table, w = Math.min(all, 196), x = Math.round(cx - w / 2), y = Math.max(0, top - 60);
    const h = Math.min(this.table.h, this.slot(0).y + LAID.h + 16) - y, times = Math.ceil(1080 / w);
    const canvas = document.createElement('canvas');
    canvas.width = w * times;
    canvas.height = h * times;
    const g = canvas.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(this.canvas, x, y, w, h, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  /** Was the Santo Nino touched? If so, over he goes. */
  tapNino(x: number, y: number): boolean {
    const { nino } = this.table;
    if (Math.abs(x - nino.x - 1) > 17 || y < nino.y - 60 || y > nino.y + 6) return false;
    if (this.tumble < 0 && !this.calm) this.tumble = 0;
    return true;
  }

  private stepTumble(dt: number) {
    if (this.tumble < 0) return;
    const was = this.tumble, now = (this.tumble += dt), { nino, lamp } = this.table, passes = (at: number) => was < at && now >= at;
    if (passes(LANDS)) { this.dipFlame(0.72); this.onKnock(); }
    if (passes(UPRIGHT)) this.onKnock();
    this.dust.isStill = now > LANDS && now < NOTICED;
    this.dust.helpAt = now < NOTICED || now > OVER - 0.25 ? null : i => {
      // spread along the side they push from, jostling
      const spot = spotOn(leanAt(now), 1 + ((i * 5) % 7) + Math.sin(now * 17 + i) * 2.5, 5 + ((i * 7) % 44));
      return { x: nino.x - 12 + spot.x - lamp.x, y: nino.y - 6 + spot.y - lamp.y + Math.cos(now * 13 + i * 2) * 2 };
    };
    if (now >= OVER) this.stopTumble();
  }

  private stopTumble() {
    this.tumble = -1;
    this.dust.isStill = false;
    this.dust.helpAt = null;
  }

  liftDeck() {
    this.air = new Air(this.table);
    this.holding = 0;
    if (!this.calm) this.embers.rouse(this.table.lamp);
    this.dipFlame(0.5);
  }

  dipFlame(to: number) {
    if (!this.calm) this.dip = to;
  }

  burstFrom(card: Box) {
    if (!this.calm) this.embers.burst(card.x + card.w / 2, card.y + card.h / 2);
  }

  /** A card that was already waiting still has its few embers. */
  gatherAround(card: Box) {
    if (!this.calm) this.embers.rouse({ x: card.x + card.w / 2, y: card.y });
  }

  scatterFrom(card: Box) {
    if (!this.calm) this.embers.scatter(card.x + card.w / 2, card.y + card.h / 2);
  }

  private loop = (now: number) => {
    requestAnimationFrame(this.loop);
    if (document.hidden) { this.last = now; return; }
    if (this.isSmooth) return this.smoothLoop(now);
    const busy = this.tweens.size > 0 || this.air !== null || this.fade > 0 || this.tumble >= 0, gap = now - this.last;
    if (gap < (busy ? BUSY_FRAME : QUIET_FRAME) - 4) return;
    this.last = now;
    const dt = Math.min(0.1, gap / 1000);
    if (this.isHeld) this.saveEffort(gap);
    this.advance(dt);
    this.paint();
  };

  /** As many pictures a second as the screen shows. The big-pixel table underneath needs fewer. */
  private smoothLoop(now: number) {
    const isChanging = this.tweens.size > 0 || this.tumble >= 0, gap = now - this.last;
    const isMoving = isChanging || this.air !== null || this.card !== null || this.embers.all.some(s => s.glow > 0.04);
    if (!isMoving && gap < 1000 / 30 - 4) return;
    this.last = now;
    if (this.isHeld) this.saveEffort(gap);
    this.advance(Math.min(0.1, gap / 1000));
    // a slow phone repaints the table less often, so the cards themselves stay smooth
    if (now - this.tableAt >= (isChanging ? this.tableCost * 2.5 : 1000 / 30) - 4) {
      const start = performance.now();
      this.paint();
      this.tableAt = now;
      this.tableCost += (performance.now() - start - this.tableCost) * 0.1;
    }
    this.smooth.paint({
      table: this.table, zoom: this.zoom, time: this.time, air: this.air, card: this.card, embers: this.embers.all, dust: this.dust.motes,
      power: this.flicker * this.dip, veil: this.veil, glint: this.glint, savings: this.savings,
    });
  }

  /** If a phone can't manage 18 pictures a second, give up embers first, then dust, then the ripple. */
  private saveEffort(gap: number) {
    this.slowFor = gap > 1000 / 18 ? this.slowFor + 1 : Math.max(0, this.slowFor - 0.5);
    if (this.slowFor > 8 && this.savings < 3) { this.savings++; this.slowFor = 0; }
  }

  private advance(dt: number) {
    this.time += dt;
    for (const run of [...this.tweens]) run(dt);
    const { air, card, pace } = this;
    this.fade = Math.max(0, this.fade - dt * 1000 / FADE);
    if (this.calm) {
      air?.settleNow();
      return;
    }
    if (air && this.isHeld) {
      this.holding += dt;
      air.lift = Math.min(1, air.lift + dt * 1.05 * pace);
      if (air.lift > 0.5) air.ring += (1 - air.ring) * Math.min(1, dt * 2.4 * pace);
      air.speed = Math.min(4.2, 0.8 + this.holding * 1.1);
      if ((this.riffle += dt * air.speed) > 0.5) { this.riffle = 0; this.onRiffle(); }
    }
    air?.step(dt, pace);
    this.stepTumble(dt);
    this.dust.step(dt, this.time, this.table.lamp, this.table.cx, air);
    this.embers.step(dt, this.time, this.table.cx, air, card);
    this.flicker = 1 + sway(this.time * 3) * 0.028;
    // these were set by eye for the old look's own pictures a second
    const old = this.isSmooth ? dt * 24 : 1;
    if (!card && !air && Math.random() < 0.006 * old) this.dip = 0.62;
    this.dip += (1 - this.dip) * (1 - 0.78 ** old);
  }

  private paint() {
    this.owner.fill(0);
    this.paintTable();
    if (!this.isSmooth) {
      if (this.air) this.paintAir(this.air);
      if (this.card) this.paintShown(this.card);
    }
    this.light();
    if (!this.isSmooth) {
      this.paintDust();
      this.paintEmbers();
    }
    this.paintFlame();
    if (this.fade > 0) this.mixBefore();
    this.out.putImageData(this.image, 0, 0);
  }

  private mixBefore() {
    const now = this.image.data, { before, fade } = this;
    for (let p = 0; p < now.length; p++) now[p] = mix(now[p], before[p], fade);
  }

  private paintTable() {
    const { table: t, frame, air, art } = this, from = t.colours.data, to = frame.data, row = t.w * 4;
    to.set(from);
    const bend = air && this.isHeld && this.savings < 3 && !this.calm ? 4 * air.lift * (1 - air.lift) : 0;
    if (bend > 0.02)
      for (let y = t.rippleFrom; y < t.h; y++) {
        const by = Math.round(Math.sin(y * 0.13 + this.time * 8) * bend * 2 * Math.min(1, (y - t.rippleFrom) / 14)) * 4;
        if (by > 0) to.set(from.subarray(y * row, (y + 1) * row - by), y * row + by);
        else if (by < 0) to.set(from.subarray(y * row - by, (y + 1) * row), y * row);
      }
    this.paintNino();
    this.stampFading(t.strand.pix, t.strand.x, t.strand.y, this.cleared);
    if (!air)
      for (let i = 0; i < 5; i++) {
        const x = Math.round(t.deck.x - i * 0.6), y = Math.round(t.deck.y - i * 1.2);
        frame.rect(C.ink, x + 2, y + 3, t.deck.w, t.deck.h);
        frame.stamp(art.lying, x, y);
      }
    const k = Math.min(1, this.bookOpen * 2), book = this.bookOpen < 0.5 ? art.cover : art.openBook;
    const x = Math.round(mix(t.book.x, t.cx - book.w / 2, k)), y = Math.round(mix(t.book.y, (t.h - book.h) / 2, k));
    this.stampFading(book, x, y, this.cleared);
    this.laid.forEach((id, i) => { if (i !== this.taken) this.paintLaid(id, this.slot(i)); });
    // once it's off the table, the shadows lying there no longer fall on it
    if (k > 0) for (let j = Math.max(0, y); j < Math.min(t.h, y + book.h); j++) this.owner.fill(3, j * t.w + Math.max(0, x), j * t.w + Math.min(t.w, x + book.w));
  }

  private paintNino() {
    const { nino, w, h } = this.table, { pix } = nino, lean = this.tumble < 0 ? 0 : leanAt(this.tumble), a = (lean * Math.PI) / 180;
    // he tips over the corner of his stand nearest the lamp
    const x0 = nino.x - 12, y0 = nino.y - 6, cos = Math.cos(a), sin = Math.sin(a), { y: drop } = spotOn(lean, 0, 0), reach = lean ? 58 : 34;
    for (let y = Math.max(0, y0 - 58); y < Math.min(h, y0 + 14); y++) for (let x = Math.max(0, x0 - reach); x < Math.min(w, x0 + 34); x++) {
      const dx = x - x0, dy = y - y0 - drop;
      const u = Math.round(dx * cos + dy * sin) + NINO.x - 12, v = Math.round(dy * cos - dx * sin) + NINO.y - 6;
      if (u < 0 || v < 0 || u >= pix.w || v >= pix.h) continue;
      const s = (v * pix.w + u) * 4, p = (y * w + x) * 4;
      if (pix.data[s + 3] < 128) continue;
      for (let k = 0; k < 3; k++) this.frame.data[p + k] = pix.data[s + k];
      this.owner[y * w + x] = 5;
    }
  }

  private paintLaid(id: string, { x, y, w, h }: Box) {
    const { w: across } = this.table, d = this.frame.data;
    // its shadow fades with it
    for (let j = y + 3; j < y + 3 + h; j++) for (let i = x + 2; i < x + 2 + w; i++) {
      const p = (j * across + i) * 4;
      for (let k = 0; k < 3; k++) d[p + k] = mix(C.ink[k], d[p + k], this.laidGone);
    }
    if (this.laidGone < 0.5) for (let j = y; j < y + h; j++) this.owner.fill(4, j * across + x, j * across + x + w);
    this.stampFading(this.art.laid.get(id)!, x, y, this.laidGone);
  }

  /** A thing on the table, fading away as `gone` goes from 0 to 1. */
  private stampFading(pix: Pix, x: number, y: number, gone: number) {
    if (gone <= 0) return this.frame.stamp(pix, x, y);
    if (gone >= 1) return;
    const { w, h } = this.table, to = this.frame.data, from = pix.data;
    for (let j = 0; j < pix.h; j++) for (let i = 0; i < pix.w; i++) {
      const s = (j * pix.w + i) * 4, px = x + i, py = y + j, d = (py * w + px) * 4;
      if (from[s + 3] < 128 || px < 0 || py < 0 || px >= w || py >= h) continue;
      for (let k = 0; k < 3; k++) to[d + k] = mix(from[s + k], to[d + k], gone);
    }
  }

  private paintAir(air: Air) {
    const { table: t, frame, art, owner } = this, { w, h, lamp } = t;
    const order = air.cards.filter((_, i) => i !== air.gone).sort((a, b) => a.to.depth - b.to.depth);
    // shadows stay on the table, slide away from the lamp and shrink as the cards rise
    for (const c of order) {
      if (c.to.lift < 0.05) continue;
      const x = c.x + (c.x - lamp.x) * 0.16, y = air.midY + 64 + (c.to.depth - 100) * 0.1;
      const rx = c.to.w * 0.42 * (1 - 0.25 * c.to.lift), keep = 1 - 0.1 * c.to.lift;
      for (let j = -4; j <= 4; j++) {
        const half = Math.round(rx * Math.sqrt(1 - (j * j) / 16)), py = Math.round(y + j);
        if (py < 0 || py >= h) continue;
        for (let px = Math.max(0, Math.round(x - half)); px <= Math.min(w - 1, Math.round(x + half)); px++) {
          const p = (py * w + px) * 4;
          frame.data[p] *= keep; frame.data[p + 1] *= keep; frame.data[p + 2] *= keep;
        }
      }
    }
    const src = art.floating.data;
    for (const c of order) {
      const s = this.turnedCard(c.angle, c.to.w), x0 = Math.round(c.x - s.w / 2), y0 = Math.round(c.y - s.h / 2), l = c.to.lift;
      const away = Math.hypot(c.x - lamp.x, c.y - lamp.y), rim = clamp(l * (1.15 - away / 120), 0, 1);
      const lampSide = (c.x > lamp.x ? 1 : 2) | (c.y > lamp.y + 20 ? 4 : 0);
      const bright = 0.34 + 0.2 * clamp((c.to.depth - 60) / 80, 0, 1) + 0.38 / (1 + (away * away) / 5200);
      // first its own thin shadow, so stacked cards stay apart, then the card
      for (const [ox, oy] of [[1, 2], [0, 0]]) for (let j = 0; j < s.h; j++) {
        const y = y0 + j + oy;
        if (y < 0 || y >= h) continue;
        for (let i = 0; i < s.w; i++) {
          const from = s.from[j * s.w + i], x = x0 + i + ox;
          if (from < 0 || x < 0 || x >= w) continue;
          const at = y * w + x, p = at * 4, warm = s.edge[j * s.w + i] & lampSide ? rim : 0;
          for (let k = 0; k < 3; k++) frame.data[p + k] = oy ? C.ink[k] : mix(src[from + k], C.cream[k], warm);
          owner[at] = 1;
          this.own[at] = bright;
          this.lifted[at] = l;
        }
      }
    }
  }

  /** The floating back at the nearest fixed angle and size, worked out once so its edges stay clean. */
  private turnedCard(angle: number, width: number): Turned {
    const step = clamp(Math.round(angle / 0.075), -ANGLES, ANGLES), cw = Math.round(width / 2) * 2, key = step * 1000 + cw;
    const ready = this.turned.get(key);
    if (ready) return ready;
    const src = this.art.floating, ch = Math.round((cw * src.h) / src.w), a = step * 0.075, cos = Math.cos(a), sin = Math.sin(a);
    const w = Math.ceil(Math.abs(cw * cos) + Math.abs(ch * sin)) + 1, h = Math.ceil(Math.abs(cw * sin) + Math.abs(ch * cos)) + 1;
    const made: Turned = { w, h, from: new Int32Array(w * h).fill(-1), edge: new Uint8Array(w * h) };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - w / 2, dy = y + 0.5 - h / 2;
      const u = Math.floor(dx * cos + dy * sin + cw / 2), v = Math.floor(dy * cos - dx * sin + ch / 2);
      if (u < 0 || v < 0 || u >= cw || v >= ch) continue;
      made.from[y * w + x] = (Math.floor((v * src.h) / ch) * src.w + Math.floor((u * src.w) / cw)) * 4;
      made.edge[y * w + x] = (u === 0 ? 1 : 0) | (u === cw - 1 ? 2 : 0) | (v === 0 ? 4 : 0);
    }
    this.turned.set(key, made);
    return made;
  }

  private paintShown(card: Shown) {
    const { frame, owner } = this, { w, h } = this.table;
    const face = card.turn < 0.5 ? this.art.back : this.art.faces.get(card.id)!;
    const cw = Math.max(1, Math.round(card.w * Math.abs(Math.cos(card.turn * Math.PI)))), ch = Math.round(card.h);
    const x0 = Math.round(card.x + (card.w - cw) / 2), y0 = Math.round(card.y);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = x0 + i + 4, y = y0 + j + 6;
      if (x >= 0 && y >= 0 && x < w && y < h) {
        const p = (y * w + x) * 4;
        for (let k = 0; k < 3; k++) frame.data[p + k] = mix(frame.data[p + k], C.ink[k], 0.55);
      }
    }
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = x0 + i, y = y0 + j;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const s = (Math.floor(((j + 0.5) * face.h) / ch) * face.w + Math.floor(((i + 0.5) * face.w) / cw)) * 4;
      if (face.data[s + 3] < 128) continue;
      const at = y * w + x, p = at * 4;
      for (let k = 0; k < 3; k++) frame.data[p + k] = face.data[s + k];
      owner[at] = 2;
      let v = 0.95 - (0.16 * i) / cw - (0.1 * j) / ch;
      // one band of lamplight crosses the card
      if (this.glint >= 0 && face.data[s] > 140 && Math.abs(((i + j * 0.45) * 64) / cw - this.glint * 130) < 5) v += 0.55;
      this.own[at] = v;
    }
  }

  /** The lamp is the only light. Everything painted so far is seen by it. */
  private light() {
    const { reach, shade, clearShade, ninoShade, w, h, lamp } = this.table, standing = this.tumble < 0 ? 1 : Math.max(0, 1 + leanAt(this.tumble) / 45), unshadowed = Math.min(1, this.cleared * 1.2), { owner, own, lifted, air, card } = this, d = this.frame.data;
    const glow = Math.max(air ? air.lift * (1 - air.down) * 0.45 : 0, card ? card.lift : 0);
    const power = this.flicker * this.dip * 1.18, room = 1 - this.veil * 0.86;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const far = reach[i];
      let v: number;
      if (owner[i] === 2) v = mix(far, own[i], glow);
      else {
        v = far * (1 - glow * 0.5) * (owner[i] === 3 ? 1
          : Math.min(owner[i] === 5 ? 1 : mix(shade[i], clearShade[i], unshadowed), mix(1, ninoShade[i], Math.min(1, standing))));
        // the cards of a reading are turned to the lamp, so all three can be read
        if (owner[i] === 4) v = (0.55 + far * 0.35) * (1 - glow * 0.5);
        if (owner[i] === 1) v = mix(far * 0.9, own[i] * (1.05 - (0.35 * Math.max(0, x - lamp.x)) / 170), lifted[i]);
        v *= room;
      }
      const [r, g, b] = LIT[stepOf(v * power, x, y)], p = i * 4;
      d[p] = r[d[p]];
      d[p + 1] = g[d[p + 1]];
      d[p + 2] = b[d[p + 2]];
      d[p + 3] = 255;
    }
  }

  private add(c: Rgb, x: number, y: number, a: number) {
    const { w, h } = this.table;
    if (a < 0.02 || x < 0 || y < 0 || x >= w || y >= h) return;
    const p = (y * w + x) * 4, d = this.frame.data;
    d[p] += c[0] * a; d[p + 1] += c[1] * a; d[p + 2] += c[2] * a;
  }

  private paintDust() {
    const { lamp, reach, w, h } = this.table, power = this.flicker * this.dip;
    if (this.calm) return;
    this.dust.motes.forEach((m, i) => {
      if (this.savings >= 2 && i % 2) return;
      const x = Math.round(lamp.x + m.x), y = Math.round(lamp.y + m.y);
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const twinkle = 0.55 + 0.45 * Math.sin(this.time * 1.1 * m.pace + m.phase);
      this.add(EMBER_DEEP, x, y, Math.min(0.75, Math.max(0, reach[y * w + x] - 0.3) * twinkle * power * (1 - this.veil * 0.6)));
      // the busy ones carry a little of the lamp with them
      if (m.busy > 0.05) for (const [ox, oy, a] of [[0, 0, 0.8], [1, 0, 0.3], [-1, 0, 0.3], [0, 1, 0.3], [0, -1, 0.3]])
        this.add(EMBER_PALE, x + ox, y + oy, m.busy * a * (1 - this.veil));
    });
  }

  private paintEmbers() {
    const { w, h } = this.table, { owner } = this;
    if (this.calm) return;
    this.embers.all.forEach((s, i) => {
      if (this.savings >= 1 && i % 2) return;
      const a = s.glow * (0.62 + 0.38 * Math.sin(this.time * (2 + (i % 3)) + s.phase)), c = i % 3 ? EMBER_DEEP : EMBER_PALE;
      if (a < 0.05) return;
      const dot = (x: number, y: number, v: number) => {
        x = Math.round(x); y = Math.round(y);
        const covered = s.behind > 0 && x >= 0 && y >= 0 && x < w && y < h && owner[y * w + x] > 0;
        this.add(c, x, y, covered ? v * (1 - s.behind) : v);
      };
      dot(s.x, s.y, a);
      if (Math.abs(s.vx) + Math.abs(s.vy) > 14) {
        dot(s.x - s.vx * 0.028, s.y - s.vy * 0.028, a * 0.5);
        dot(s.x - s.vx * 0.056, s.y - s.vy * 0.056, a * 0.25);
      }
      if (i % 4 < 2) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(s.x + x, s.y + y, a * 0.38);
    });
  }

  private paintFlame() {
    const { lamp } = this.table, { x, y } = lamp, f = this.frame;
    const seen = (1 - (this.card ? this.card.lift : this.air ? this.air.lift * 0.45 : 0) * 0.45) * (1 - this.veil);
    if (seen < 0.02) return;
    const layer = (c: Rgb, px: number, py: number, k = 1) => {
      px = Math.round(px); py = Math.round(py);
      if (px < 0 || py < 0 || px >= f.w || py >= f.h || this.owner[py * f.w + px]) return;
      const p = (py * f.w + px) * 4;
      for (let i = 0; i < 3; i++) f.data[p + i] = mix(f.data[p + i], c[i], seen * k);
    };
    const oval = (c: Rgb, cy: number, rx: number, ry: number) => {
      for (let j = -Math.ceil(ry); j <= ry; j++) {
        const k = 1 - (j * j) / (ry * ry);
        if (k >= 0) for (let i = -Math.round(rx * Math.sqrt(k)); i <= Math.round(rx * Math.sqrt(k)); i++) layer(c, x + i, cy + j);
      }
    };
    // the glass
    for (let j = -26; j < 18; j++) {
      const r = j < -12 ? 4 : j < 6 ? 4 + Math.round((j + 12) * 0.28) : 9 - Math.round((j - 6) * 0.25);
      layer(C.clay, x - r, y + j);
      layer(C.clay, x + r, y + j);
      if (j > -8) for (let i = -r + 1; i < r; i++) if ((i + j) & 1) layer(C.tan, x + i, y + j, 0.55);
    }
    for (let i = -4; i <= 4; i++) layer(C.tan, x + i, y - 27);
    for (let j = -2; j < 10; j++) layer(C.cream, x - 6 - (j > 3 ? 1 : 0), y + j, 0.7);
    // the flame: only its tip leans
    const tall = this.flicker > 1.02 ? 1 : 0, tip = this.calm ? 0 : Math.round(sway(this.time * 2.2) * 0.8);
    layer(C.bark, x - 1, y + 15); layer(C.bark, x, y + 15); layer(C.bark, x + 1, y + 15);
    oval(C.gold, y + 7, 4, 7 + tall);
    oval(C.cream, y + 9, 3, 5 + tall);
    oval(C.bone, y + 11, 1, 3);
    for (let j = 0; j < 3; j++) layer(C.cream, x + tip, y - 2 - tall + j);
    for (let j = 0; j < 2; j++) layer(C.gold, x + tip, y - 4 - tall + j);
  }
}

/** The lamp's own colour, deeper and paler. */
const EMBER_DEEP: Rgb = [255, 186, 96], EMBER_PALE: Rgb = [255, 214, 140];

const pickState = (a: Air) => ({
  lift: a.lift, ring: a.ring, split: a.split, picks: a.picks, stacked: a.stacked, join: a.join, down: a.down,
  speed: a.speed, gone: a.gone, time: a.time,
});
