// The HD-2D look: the table stays in big pixels, and everything that floats is drawn over it at the
// screen's own sharpness, with soft shadows and glowing light. It reads the same cards, embers and
// dust as the 90s look, so only the drawing differs.
import type { Air } from './air.ts';
import { LEVELS, LIT } from './light.ts';
import type { Ember, Mote } from './motes.ts';
import type { Pix } from './pix.ts';
import type { Shown } from './scene.ts';
import type { Table } from './table.ts';

/** One instant of the scene. Places are in the table's own pixels. */
export interface Moment {
  table: Table;
  /** Screen pixels to each of the table's. */ zoom: number;
  time: number;
  air: Air | null;
  card: Shown | null;
  embers: Ember[];
  dust: Mote[];
  /** How bright the flame is now. */ power: number;
  veil: number;
  glint: number;
  savings: number;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Drawings are first enlarged this much with hard pixels, so they stay crisp when turned or scaled. */
const ENLARGED = 3;
const DARK = '12, 5, 6';

export class Smooth {
  private readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;
  private readonly back: Pix;
  private readonly faces: Map<string, Pix>;
  private readonly ready = new Map<Pix, HTMLCanvasElement>();
  private readonly glow = spot('255, 190, 104');
  private readonly shadow = spot('4, 2, 5');
  private isClear = true;

  constructor(canvas: HTMLCanvasElement, back: Pix, faces: Map<string, Pix>) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d')!;
    this.back = back;
    this.faces = faces;
  }

  clear() {
    if (this.isClear) return;
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.isClear = true;
  }

  paint(m: Moment) {
    const { canvas, g } = this, { table, zoom } = m, w = table.w * zoom, h = table.h * zoom;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w / devicePixelRatio}px`;
      canvas.style.height = `${h / devicePixelRatio}px`;
    }
    this.clear();
    this.isClear = false;
    g.imageSmoothingQuality = 'high';
    g.setTransform(zoom, 0, 0, zoom, 0, 0);
    this.lamp(m);
    this.dust(m);
    if (m.air) this.shadows(m.air, table);
    this.embers(m, true);
    if (m.air) this.floating(m.air, m);
    if (m.card) this.shown(m.card, m);
    this.embers(m, false);
  }

  private light(image: HTMLCanvasElement, x: number, y: number, size: number, strength: number) {
    if (strength < 0.02) return;
    this.g.globalAlpha = Math.min(1, strength);
    this.g.drawImage(image, x - size / 2, y - size / 2, size, size);
  }

  /** The lamp blooms a little into the dark around it. */
  private lamp({ table: { lamp }, power, veil }: Moment) {
    this.g.globalCompositeOperation = 'lighter';
    this.light(this.glow, lamp.x, lamp.y + 8, 190 * power, 0.2 * power * (1 - veil));
    this.light(this.glow, lamp.x, lamp.y + 7, 46 * power, 0.42 * power * (1 - veil));
    this.finish();
  }

  private dust({ dust, table, time, power, veil, savings }: Moment) {
    const { lamp, reach, w, h } = table;
    this.g.globalCompositeOperation = 'lighter';
    dust.forEach((d, i) => {
      if (savings >= 2 && i % 2) return;
      const x = lamp.x + d.x, y = lamp.y + d.y;
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const lit = Math.max(0, reach[Math.floor(y) * w + Math.floor(x)] - 0.3) * (0.55 + 0.45 * Math.sin(time * 1.1 * d.pace + d.phase));
      this.light(this.glow, x, y, 3.2 + (i % 3) * 0.7, 1.5 * lit * power * (1 - veil * 0.6));
      // the ones helping the Santo Nino
      this.light(this.glow, x, y, 6, d.busy * (1 - veil));
    });
    this.finish();
  }

  /** Brightest ones have a small heart and a wide, faint halo. */
  private embers({ embers, time, savings }: Moment, behind: boolean) {
    this.g.globalCompositeOperation = 'lighter';
    embers.forEach((s, i) => {
      if (savings >= 1 && i % 2) return;
      // while they settle in front of the cards or behind them, each layer has its share
      const share = behind ? s.behind : 1 - s.behind;
      const a = s.glow * share * (0.62 + 0.38 * Math.sin(time * (2 + (i % 3)) + s.phase));
      if (a < 0.04) return;
      this.light(this.glow, s.x, s.y, i % 4 < 2 ? 9 : 6, a * 0.5);
      this.light(this.glow, s.x, s.y, 2.6, a);
      if (Math.abs(s.vx) + Math.abs(s.vy) > 14)
        for (const [back, k] of [[0.018, 0.5], [0.036, 0.3], [0.054, 0.15]]) this.light(this.glow, s.x - s.vx * back, s.y - s.vy * back, 2.6, a * k);
    });
    this.finish();
  }

  /** Soft shadows on the table. They slide away from the lamp, and spread and pale as a card rises. */
  private shadows(air: Air, { lamp }: Table) {
    air.cards.forEach((c, i) => {
      if (i === air.gone || c.to.lift < 0.05) return;
      const wide = c.to.w * (1 + 0.35 * c.to.lift);
      this.g.globalAlpha = 0.2 * c.to.lift;
      this.g.drawImage(this.shadow, c.x + (c.x - lamp.x) * 0.16 - wide / 2, air.midY + 56 + (c.to.depth - 100) * 0.1, wide, 17);
    });
    this.finish();
  }

  private floating(air: Air, { table, power, veil }: Moment) {
    const { lamp, reach, w, h } = table;
    for (const c of air.cards.filter((_, i) => i !== air.gone).sort((a, b) => a.to.depth - b.to.depth)) {
      const { lift } = c.to, away = Math.hypot(c.x - lamp.x, c.y - lamp.y);
      const far = reach[clamp(Math.floor(c.y), 0, h - 1) * w + clamp(Math.floor(c.x), 0, w - 1)];
      const own = (0.34 + 0.2 * clamp((c.to.depth - 60) / 80, 0, 1) + 0.38 / (1 + (away * away) / 5200)) * (1.05 - (0.35 * Math.max(0, c.x - lamp.x)) / 170);
      const bright = mix(far * 0.9, own * 1.15, lift) * power * (1 - veil * 0.86);
      const tall = c.to.w * mix(58 / 44, 112 / 64, lift);
      this.place(c.x, c.y, c.angle, () => this.one(this.back, c.to.w, tall, bright, {
        edge: 0.34, rim: clamp(lift * (1.15 - away / 120), 0, 1) * 0.75, left: c.x > lamp.x, top: c.y > lamp.y + 20,
      }));
    }
  }

  private shown(card: Shown, { table, power, glint }: Moment) {
    const { g } = this, { reach, w, h } = table, x = card.x + card.w / 2, y = card.y + card.h / 2;
    const across = Math.max(0.5, card.w * Math.abs(Math.cos(card.turn * Math.PI)));
    const far = reach[clamp(Math.floor(y), 0, h - 1) * w + clamp(Math.floor(x), 0, w - 1)];
    this.place(x, y, 0, () => {
      g.globalAlpha = 0.6;
      g.drawImage(this.shadow, -across * 0.62 + 4, -card.h * 0.58 + 7, across * 1.24, card.h * 1.16);
      g.globalAlpha = 1;
      this.one(card.turn < 0.5 ? this.back : this.faces.get(card.id)!, across, card.h, mix(far, 1, card.lift) * power, { edge: 0, rim: 0.25 * card.lift, left: true, top: true });
      const side = g.createLinearGradient(-across / 2, -card.h / 2, across / 2, card.h / 2);
      side.addColorStop(0, `rgba(${DARK}, 0)`);
      side.addColorStop(1, `rgba(${DARK}, .3)`);
      g.fillStyle = side;
      g.fillRect(-across / 2, -card.h / 2, across, card.h);
      if (glint < 0) return;
      // one band of lamplight crosses the card
      const at = (glint * 1.5 - 0.25) * (across + card.h * 0.45) - across / 2, band = g.createLinearGradient(at - 16, -card.h / 2, at + 16, -card.h / 2 + 7);
      band.addColorStop(0, 'rgba(255, 205, 130, 0)');
      band.addColorStop(0.5, 'rgba(255, 214, 150, .55)');
      band.addColorStop(1, 'rgba(255, 205, 130, 0)');
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = band;
      g.fillRect(-across / 2, -card.h / 2, across, card.h);
    });
    this.finish();
  }

  private place(x: number, y: number, angle: number, draw: () => void) {
    this.g.save();
    this.g.translate(x, y);
    this.g.rotate(angle);
    draw();
    this.g.restore();
  }

  /** One card around the middle: its thin shadow, its picture, how dark it is, and the lamp along its edges. */
  private one(pix: Pix, w: number, h: number, bright: number, on: { edge: number; rim: number; left: boolean; top: boolean }) {
    const { g } = this, x = -w / 2, y = -h / 2;
    if (on.edge) {
      g.fillStyle = `rgba(${DARK}, ${on.edge})`;
      g.fillRect(x + 0.8, y + 1.8, w, h);
    }
    g.drawImage(this.enlarged(pix), x, y, w, h);
    const dark = 1 - clamp(bright, 0, 1);
    if (dark > 0.01) {
      g.fillStyle = `rgba(${DARK}, ${dark})`;
      g.fillRect(x, y, w, h);
    }
    if (on.rim > 0.03) {
      g.fillStyle = `rgba(255, 220, 150, ${on.rim})`;
      g.fillRect(on.left ? x : x + w - 0.7, y, 0.7, h);
      if (on.top) g.fillRect(x, y, w, 0.7);
    }
  }

  private finish() {
    this.g.globalAlpha = 1;
    this.g.globalCompositeOperation = 'source-over';
  }

  /** The drawing in full lamplight, enlarged once and kept. */
  private enlarged(pix: Pix): HTMLCanvasElement {
    const kept = this.ready.get(pix);
    if (kept) return kept;
    const made = document.createElement('canvas'), w = (made.width = pix.w * ENLARGED), h = (made.height = pix.h * ENLARGED);
    const image = new ImageData(w, h), [r, g, b] = LIT[LEVELS];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = (Math.floor(y / ENLARGED) * pix.w + Math.floor(x / ENLARGED)) * 4, p = (y * w + x) * 4;
      image.data[p] = r[pix.data[s]];
      image.data[p + 1] = g[pix.data[s + 1]];
      image.data[p + 2] = b[pix.data[s + 2]];
      image.data[p + 3] = pix.data[s + 3];
    }
    made.getContext('2d')!.putImageData(image, 0, 0);
    this.ready.set(pix, made);
    return made;
  }
}

/** A round spot that fades out towards its edge. */
function spot(colour: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d')!, fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of [[0, 1], [0.25, 0.6], [0.55, 0.2], [1, 0]]) fade.addColorStop(at, `rgba(${colour}, ${a})`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return canvas;
}
