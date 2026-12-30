// The deck in the air: table, ring, one hovering deck, then three piles.
import { DECK_SIZE, PILES } from '../rules/draw.ts';
import type { Table } from './table.ts';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Which pile a card belongs to, counting from the bottom of the deck. */
const pileOf = (i: number) => (i < PILES[0] ? 0 : i < PILES[0] + PILES[1] ? 1 : 2);
const pileStart = [0, PILES[0], PILES[0] + PILES[1]];
export const topOfPile = (pile: number) => pileStart[pile] + PILES[pile] - 1;

interface Pose { x: number; y: number; w: number; angle: number; depth: number; lift: number }
interface Flying { x: number; y: number; vx: number; vy: number; angle: number; to: Pose }

export class Air {
  /** 0 on the table, 1 fully up */ lift = 0;
  /** 0 a deck, 1 a turning ring */ ring = 0;
  /** 0 one deck, 1 three piles */ split = 0;
  /** the unchosen piles going back down */ drop = 0;
  /** the chosen pile coming to the middle */ forward = 0;
  /** the chosen pile going back down, once its card is drawn */ down = 0;
  /** turning speed of the ring */ speed = 0.8;
  picked = -1;
  /** the card that has left its pile */ gone = -1;
  time = 0;
  private spin = 0;
  private owed = 0;
  readonly gap: number;
  readonly midY: number;
  readonly cards: Flying[];
  private table: Table;

  constructor(table: Table) {
    this.table = table;
    this.gap = Math.min(54, table.w * 0.29);
    this.midY = table.h * 0.47;
    this.cards = Array.from({ length: DECK_SIZE }, (_, i) => {
      const to = this.pose(i);
      return { x: to.x, y: to.y, vx: 0, vy: 0, angle: 0, to };
    });
  }

  /** Put every card exactly in its place, for when motion is turned down. */
  settleNow() {
    this.cards.forEach((c, i) => {
      c.to = this.pose(i);
      c.x = c.to.x; c.y = c.to.y; c.angle = c.to.angle * c.to.lift;
      c.vx = c.vy = 0;
    });
  }

  step(dt: number) {
    this.time += dt;
    this.spin += this.speed * dt;
    // springs run at 60 steps a second, however often the picture is shown
    for (this.owed += dt * 60; this.owed >= 1; this.owed--)
      this.cards.forEach((c, i) => {
        const to = (c.to = this.pose(i));
        c.vx = (c.vx + (to.x - c.x) * 0.045) * 0.8;
        c.vy = (c.vy + (to.y - c.y) * 0.045) * 0.8;
        c.x += c.vx;
        c.y += c.vy;
        c.angle += (to.angle * to.lift + clamp(c.vx * 0.035, -0.3, 0.3) - c.angle) * 0.2;
      });
  }

  private pose(i: number): Pose {
    const { cx, deck, w } = this.table, t = this.time, y = this.midY, n = DECK_SIZE, p = pileOf(i);
    const a = (i / n) * Math.PI * 2 + this.spin, near = (Math.sin(a) + 1) / 2, up = this.picked < 0 || this.picked === p;
    const lying = { x: deck.x + 22 - i * 0.12, y: deck.y + 29 - i * 0.28, w: 44, angle: 0, depth: i };
    const ring = {
      x: cx + Math.cos(a) * Math.min(64, w * 0.36), y: y + Math.sin(a) * 24 + Math.sin(t * 2 + i) * 3,
      w: 30 + 8 * near, angle: Math.cos(a) * 0.42, depth: 100 + Math.sin(a) * 50,
    };
    const deckUp = { x: cx + i * 0.15, y: y - i * 0.4 + Math.sin(t * 1.8) * 2, w: 38, angle: 0, depth: 100 + i };
    const pile = {
      x: cx + (p - 1) * this.gap * (1 - (this.picked === p ? this.forward : 0)),
      y: y + Math.sin(t * 1.6 + p * 1.9) * 4 - (i - pileStart[p]) * 0.6 + (p === 1 ? -4 : 3),
      w: 38, angle: (p - 1) * 0.07 + Math.sin(t * 1.1 + p) * 0.02, depth: 100 + i,
    };
    // one card after another, top card first
    const lift = clamp(this.lift * 1.7 - ((n - 1 - i) / n) * 0.7, 0, 1) * (1 - (up ? this.down : this.drop));
    const at = (k: keyof typeof lying) => mix(lying[k], mix(mix(deckUp[k], ring[k], this.ring), pile[k], this.split), lift);
    return { x: at('x'), y: at('y'), w: at('w'), angle: at('angle'), depth: at('depth'), lift };
  }
}
