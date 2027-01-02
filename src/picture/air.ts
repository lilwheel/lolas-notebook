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
  /** the piles picked so far, the bottom one first */ picks: number[] = [];
  /** each pile moving onto the new deck */ stacked = [0, 0, 0];
  /** the new deck rising to the middle */ join = 0;
  /** the deck going back down, once its top card is drawn */ down = 0;
  /** turning speed of the ring */ speed = 0.8;
  /** the card that has left its pile */ gone = -1;
  time = 0;
  private spin = 0;
  private owed = 0;
  readonly gap: number;
  readonly midY: number;
  /** How far below the piles the new deck is put together. */
  private readonly stackDrop: number;
  readonly cards: Flying[];
  private table: Table;

  constructor(table: Table) {
    this.table = table;
    this.gap = Math.min(54, table.w * 0.29);
    this.midY = table.h * 0.47;
    this.stackDrop = Math.min(84, table.h * 0.2);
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

  step(dt: number, pace = 1) {
    this.time += dt;
    this.spin += this.speed * dt;
    // springs run at 60 steps a second, however often the picture is shown
    for (this.owed += dt * 60 * pace; this.owed >= 1; this.owed--)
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
    const a = (i / n) * Math.PI * 2 + this.spin, near = (Math.sin(a) + 1) / 2;
    // where the card is in the deck, counting from the bottom, once its pile has been picked
    const rank = this.picks.indexOf(p), below = this.picks.slice(0, Math.max(0, rank)).reduce((sum, q) => sum + PILES[q], 0);
    const at = rank < 0 ? i : below + i - pileStart[p];
    const lying = { x: deck.x + 22 - at * 0.12, y: deck.y + 29 - at * 0.28, w: 44, angle: 0, depth: at };
    const ring = {
      x: cx + Math.cos(a) * Math.min(64, w * 0.36), y: y + Math.sin(a) * 24 + Math.sin(t * 2 + i) * 3,
      w: 30 + 8 * near, angle: Math.cos(a) * 0.42, depth: 100 + Math.sin(a) * 50,
    };
    const deckUp = { x: cx + i * 0.15, y: y - i * 0.4 + Math.sin(t * 1.8) * 2, w: 38, angle: 0, depth: 100 + i };
    const pile = {
      x: cx + (p - 1) * this.gap,
      y: y + Math.sin(t * 1.6 + p * 1.9) * 4 - (i - pileStart[p]) * 0.6 + (p === 1 ? -4 : 3),
      w: 38, angle: (p - 1) * 0.07 + Math.sin(t * 1.1 + p) * 0.02, depth: 100 + i,
    };
    const stack = {
      x: cx + at * 0.15, y: y + this.stackDrop * (1 - this.join) - at * 0.4 + Math.sin(t * 1.6) * 2, w: 38, angle: 0, depth: 200 + at,
    };
    // one card after another, top card first
    const lift = clamp(this.lift * 1.7 - ((n - 1 - i) / n) * 0.7, 0, 1) * (1 - this.down);
    const now = (k: keyof typeof lying) =>
      mix(lying[k], mix(mix(mix(deckUp[k], ring[k], this.ring), pile[k], this.split), stack[k], this.stacked[p]), lift);
    return { x: now('x'), y: now('y'), w: now('w'), angle: now('angle'), depth: now('depth'), lift };
  }
}
