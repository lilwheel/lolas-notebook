// Dust, which shows only where the lamp reaches it, and embers, which belong to the cards.
import type { Air } from './air.ts';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const DUST = 70, EMBERS = 220;

export interface Mote { x: number; y: number; phase: number; pace: number; vx: number; vy: number; /** 1 while it's busy helping */ busy: number }
export interface Box { x: number; y: number; w: number; h: number }

export class Dust {
  /** Places are measured from the flame. */
  readonly motes: Mote[] = Array.from({ length: DUST }, (_, i) => ({
    x: ((i * 37) % 200) - 60, y: ((i * 53) % 190) - 80, phase: i * 1.7, pace: 0.5 + (i % 5) * 0.2, vx: 0, vy: 0, busy: 0,
  }));

  /** Everything stops where it is. */
  isStill = false;
  /** Where each helper is needed, measured from the flame, or null when nobody needs help. */
  helpAt: ((i: number) => { x: number; y: number }) | null = null;

  step(dt: number, time: number, lamp: { x: number; y: number }, cx: number, air: Air | null) {
    if (this.isStill) return;
    this.motes.forEach((m, i) => {
      // every other one hurries over, some later than others, and they overshoot
      const helps = this.helpAt && i % 2 === 0;
      m.busy += ((helps ? 1 : 0) - m.busy) * Math.min(1, dt * (helps ? 5 : 1.6));
      if (helps) {
        const to = this.helpAt!(i), pull = 34 + (i % 9) * 9;
        m.vx += ((to.x - m.x) * pull - m.vx * 8) * dt;
        m.vy += ((to.y - m.y) * pull - m.vy * 8) * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        return;
      }
      const heat = Math.max(0, 1 - Math.hypot(m.x, m.y) / 45);
      let ax = Math.sin(time * 0.5 * m.pace + m.phase) * 2.2 + Math.sin(time * 1.3 + m.phase * 2) * 1.2;
      let ay = Math.cos(time * 0.4 * m.pace + m.phase) * 1.8 - 1.1 - heat * 9;
      if (air) {
        // the wind of the turning cards drags it round
        const dx = m.x - (cx - lamp.x), dy = m.y - (air.midY - lamp.y), d = Math.hypot(dx, dy) + 8;
        const wind = air.ring * Math.min(3.4, air.speed) * Math.max(0, 1 - d / 130);
        ax -= (dy / d) * wind * 26;
        ay += (dx / d) * wind * 12;
      }
      m.vx += (ax - m.vx) * dt * 2.5;
      m.vy += (ay - m.vy) * dt * 2.5;
      m.x += m.vx * dt * 2;
      m.y += m.vy * dt * 2;
      if (m.x < -80) m.x += 230;
      if (m.x > 150) m.x -= 230;
      if (m.y < -90) m.y += 230;
      if (m.y > 140) m.y -= 230;
    });
  }
}

export interface Ember {
  x: number; y: number; vx: number; vy: number;
  /** how bright, 0 to 1 */ glow: number;
  /** seconds left of flying free after a burst */ free: number;
  /** 0 in front of the cards, 1 hidden wherever a card covers it */ behind: number;
  readonly phase: number;
}

/**
 * Fewer after every step: 220 in the shuffle, 147 behind the three piles, 49 around the card,
 * then none. They burst when the card is drawn, and scatter when it's put away.
 */
export class Embers {
  readonly all: Ember[] = Array.from({ length: EMBERS }, (_, i) => ({
    x: 0, y: 0, vx: 0, vy: 0, glow: 0, free: 0, behind: 0, phase: i * 2.399,
  }));
  private scattered = true;
  /** The things they are rising from, while the table is cleared. */
  private leaving: Box[] = [];

  /** They rise from around the lamp as the deck lifts. */
  rouse(lamp: { x: number; y: number }) {
    this.scattered = false;
    this.all.forEach((s, i) => {
      s.x = lamp.x + Math.sin(i * 7.3) * (12 + (i % 60));
      s.y = lamp.y + 18 + ((i * 29) % 90);
      s.vx = s.vy = s.glow = s.free = s.behind = 0;
    });
  }

  /** These things are fading. Specks come loose all over them and drift up. */
  loosen(things: Box[]) {
    this.scattered = false;
    this.leaving = things;
    this.all.forEach((s, i) => {
      const { x, y, w, h } = things[i % things.length];
      Object.assign(s, { x: x + w * ((i * 0.7549) % 1), y: y + h * ((i * 0.5698) % 1), vx: 0, vy: 0, glow: 0, free: 0, behind: 0 });
    });
  }

  /** Then a small burst where each thing was, and nothing. */
  pop() {
    this.all.forEach((s, i) => {
      const { x, y, w, h } = this.leaving[i % this.leaving.length];
      this.fling(s, x + w / 2, y + h / 2, 0.5);
    });
    this.leaving = [];
    this.scattered = true;
  }

  burst(x: number, y: number) {
    for (const s of this.all) if (s.glow >= 0.05) this.fling(s, x, y, 1);
  }

  private fling(s: Ember, x: number, y: number, force: number) {
    const a = Math.atan2(s.y - y, s.x - x) + (Math.random() - 0.5) * 1.5, v = (50 + Math.random() * 190) * force;
    s.vx = Math.cos(a) * v;
    s.vy = Math.sin(a) * v;
    s.free = (0.7 + Math.random() * 0.5) * force;
  }

  /** The card is being put away. None of them travel with it. */
  scatter(x: number, y: number) {
    this.burst(x, y);
    this.scattered = true;
  }

  step(dt: number, time: number, cx: number, air: Air | null, card: Box | null) {
    if (this.leaving.length) return this.driftUp(dt, time);
    this.all.forEach((s, i) => {
      const stays = i % 3 === 0 && i % 9 > 0 && !this.scattered;
      const behind = air && !this.scattered && (!card || s.free > 0) ? Math.min(1, air.split * 1.6) : 0;
      s.behind += (behind - s.behind) * Math.min(1, dt * (behind ? 8 : 2.5));
      if (s.free > 0 || this.scattered || (card && !stays)) {
        s.free -= dt;
        const slow = Math.exp(-dt * 1.7);
        s.vx *= slow;
        s.vy *= slow;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (!stays) s.glow *= Math.exp(-dt * (s.free > 0 ? 1.1 : 4));
        return;
      }
      let x = s.x, y = s.y + 14, glow = 0, pull = 9;
      if (card) {
        x = card.x + card.w / 2 + roam(i, s.phase, time * 0.7) * (card.w * 1.2 + 8);
        y = card.y + card.h / 2 + roam(i + 3, s.phase * 1.7 + 2, time * 0.7) * (card.h * 1.16 + 12);
        glow = 0.9;
        pull = 4 + (i % 4);
      } else if (air) {
        const c = air.cards[i % air.cards.length], a = s.phase + time * (1.1 + (i % 4) * 0.35);
        const wide = air.gap * (1 - air.join * 0.6) + 42;
        x = mix(c.x + Math.cos(a) * c.to.w * (0.62 + (i % 6) * 0.11), cx + roam(i, s.phase, time) * wide, air.split);
        y = mix(c.y + Math.sin(a) * c.to.w * 1.76 * (0.56 + (i % 5) * 0.08),
          air.midY + roam(i + 3, s.phase * 1.7 + 2, time) * 68, air.split);
        glow = Math.min(1, air.lift * 1.4) * (0.55 + 0.45 * Math.max(air.ring, air.split)) * (i % 3 === 1 ? 1 - air.split : 1);
        pull = 5 + (i % 5) * 2 * (1 - air.split);
      }
      s.vx += ((x - s.x) * pull - s.vx * 4.2) * dt;
      s.vy += ((y - s.y) * pull - s.vy * 4.2) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.glow += (glow - s.glow) * Math.min(1, dt * 2.6);
    });
  }

  /** Half of them, each at its own pace. */
  private driftUp(dt: number, time: number) {
    this.all.forEach((s, i) => {
      s.vx = Math.sin(time * 2 + s.phase) * 7;
      s.vy = -5 - (i % 5) * 4;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.glow += ((i % 2 ? 0.95 : 0) - s.glow) * Math.min(1, dt * 5);
    });
  }
}

/** A slow wander between -1 and 1 that never visibly repeats. */
const roam = (i: number, phase: number, t: number) =>
  (Math.sin(t * (0.35 + (i % 7) * 0.07) + phase) + 0.6 * Math.sin(t * (0.8 + (i % 5) * 0.11) + phase * 2.3)) / 1.6;
