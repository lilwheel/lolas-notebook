// The table as seen from your own seat, and how the lamp's light falls on it.
import { C, eachInShape, Pix, steady } from './pix.ts';

export interface Table {
  w: number; h: number; cx: number;
  /** Where the far edge of the table meets the dark. */
  top: number;
  /** Below this line the table may ripple. The lamp and the Santo Nino stand above it. */
  rippleFrom: number;
  /** The middle of the flame's glass. */
  lamp: { x: number; y: number };
  /** Where the deck is now. It slides between home and aside. */
  deck: { x: number; y: number; w: number; h: number };
  home: { x: number; y: number };
  /** Out of the way, for a reading. */
  aside: { x: number; y: number };
  book: { x: number; y: number; w: number; h: number };
  /** The loose sampaguita, on its own so it can be cleared away. */
  strand: { pix: Pix; x: number; y: number };
  /** The Santo Nino, apart from his stand. x and y are the middle of the stand. */
  nino: { pix: Pix; x: number; y: number };
  /** The shadow he casts, and his own shaded side, while he's standing. */
  ninoShade: Float32Array;
  /** Colours without any light on them. */
  colours: Pix;
  /** How much of the lamp reaches each pixel, before shadows. */
  reach: Float32Array;
  /** Shadows: 1 is none. */
  shade: Float32Array;
  /** The same, without the notebook's shadow. */
  clearShade: Float32Array;
}

export function buildTable(w: number, h: number): Table {
  const cx = w >> 1, top = Math.round(h * 0.36), lamp = { x: cx - 52, y: top - 20 };
  const g = new Pix(w, h), rnd = steady(5), t = top;
  const book = { x: cx - 80, y: Math.max(t + 24, Math.min(t + 42, h - 172)), w: 96, h: 128 };
  const home = { x: cx + 28, y: Math.min(t + 92, h - 104) }, aside = { x: cx + 38, y: t + 33 };
  const strand = { pix: new Pix(64, 32), x: cx + 58 - 40, y: t + 50 - 14 };

  g.rect(C.ink, 0, 0, w, h);
  wood(g, t, rnd);
  oilLamp(g, lamp.x, t + 22);
  const nx = cx + 58, ny = t + 16;
  stand(g, nx, ny);
  const nino = { pix: new Pix(32, 53), x: nx, y: ny };
  santoNino(nino.pix, NINO.x, NINO.y);
  garland(g, nx, ny);
  looseStrand(strand.pix, 40, 14);

  const clearShade = new Float32Array(w * h).fill(1);
  const dark = (v: number, points: [number, number][], on = clearShade) =>
    eachInShape(points, (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) on[y * w + x] = Math.min(on[y * w + x], v); });
  // every shadow falls away from the lamp
  // the lamp stands level with him, so his falls straight across the table
  const ninoShade = new Float32Array(w * h).fill(1);
  dark(0.47, [[nx - 8, ny + 5], [nx + 13, ny - 4], [nx + 84, ny - 3], [nx + 84, ny + 11], [nx + 13, ny + 6]], ninoShade);
  dark(0.55, [[lamp.x - 16, t + 27], [lamp.x + 17, t + 27], [lamp.x + 12, t + 31], [lamp.x - 11, t + 31]]);
  // everything past the table falls into darkness
  for (let i = 0; i < t * w; i++) if (g.data[i * 4] === C.ink[0]) clearShade[i] = 0.2;
  // the side of the Santo Nino turned away from the flame
  dark(0.72, [[nx + 2, ny - 57], [nx + 18, ny - 50], [nx + 18, ny - 3], [nx + 2, ny - 3]], ninoShade);

  const shade = clearShade.slice();
  dark(0.4, [[book.x + book.w, book.y + 6], [book.x + book.w + 9, book.y + 13], [book.x + book.w + 9, book.y + book.h + 8],
    [book.x + 9, book.y + book.h + 8], [book.x + 2, book.y + book.h], [book.x + book.w, book.y + book.h]], shade);

  const reach = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x - lamp.x) / 118, dy = (y - lamp.y) / (y > t ? 132 : 92);
    reach[y * w + x] = 1 / (1 + 1.6 * (dx * dx + dy * dy));
  }
  return { w, h, cx, top, rippleFrom: t + 28, lamp, deck: { ...home, w: 44, h: 58 }, home, aside, book, strand, nino, ninoShade, colours: g, reach, shade, clearShade };
}

function wood(g: Pix, t: number, rnd: () => number) {
  g.rect(C.clay, 0, t, g.w, g.h - t);
  g.rect(C.tan, 0, t, g.w, 2);
  const seams: number[] = [];
  for (let y = t + 16, k = 0; y < g.h; y += 24 + k * 5, k++) seams.push(y);
  // long, thin grain that follows the planks
  for (let i = 0; i < (g.w * g.h) / 300; i++) {
    const x = rnd() * g.w, y = t + 3 + rnd() * (g.h - t), long = 5 + rnd() * 26, c = rnd() < 0.72 ? C.bark : C.tan;
    for (let k = 0; k < long; k++) if (c === C.bark ? k % 5 !== 3 : k % 3 === 0) g.dot(c, x + k, y + Math.sin((x + k) * 0.05) * 1.2);
  }
  for (const y of seams) {
    g.rect(C.bark, 0, y, g.w);
    for (let x = 0; x < g.w; x += 2) if (rnd() < 0.5) g.dot(C.tan, x, y + 1);
  }
  // a knot, and an old ring left by a cup
  for (const r of [2, 4]) for (let a = 0; a < 6.28; a += 0.2) g.dot(C.bark, g.w * 0.5 - 70 + Math.cos(a) * r * 2, t + 190 + Math.sin(a) * r);
  for (let a = 0; a < 5.4; a += 0.09) if (rnd() < 0.8) g.dot(C.bark, g.w * 0.5 + 66 + Math.cos(a) * 13, t + 186 + Math.sin(a) * 7);
}

function oilLamp(g: Pix, x: number, base: number) {
  g.oval(C.bark, x, base + 1, 13, 4);
  g.oval(C.tan, x, base, 13, 4);
  g.oval(C.gold, x - 1, base - 2, 11, 3);
  g.oval(C.tan, x, base - 11, 10, 8);
  for (let y = -17; y < -4; y++) for (let i = -9; i < 3; i++)
    if ((i + 4) ** 2 / 40 + (y + 12) ** 2 / 34 < 1) g.dot(C.gold, x + i, base + y);
  g.oval(C.cream, x - 4, base - 14, 2, 1);
  g.rect(C.bark, x - 6, base - 18, 13);
  g.rect(C.tan, x - 6, base - 21, 13, 3);
  g.rect(C.gold, x - 6, base - 21, 13);
  // the small wheel that turns the wick
  g.rect(C.gold, x + 7, base - 20, 3, 2);
  g.dot(C.cream, x + 9, base - 20);
}

/** Where the middle of the stand would be in his own picture. */
export const NINO = { x: 14, y: 58 };

function stand(g: Pix, x: number, y: number) {
  g.rect(C.bark, x - 13, y - 3, 27, 8);
  g.rect(C.clay, x - 12, y - 2, 25, 5);
  g.rect(C.tan, x - 13, y - 3, 27);
  g.rect(C.bark, x - 10, y - 6, 21, 3);
  g.rect(C.tan, x - 10, y - 6, 21);
}

/** A calm, small figure. */
function santoNino(g: Pix, x: number, y: number) {
  // cape and robe
  g.shape(C.red, [[x - 5, y - 37], [x + 6, y - 37], [x + 14, y - 6], [x - 13, y - 6]]);
  g.shape(C.bone, [[x - 2, y - 36], [x + 3, y - 36], [x + 6, y - 6], [x - 5, y - 6]]);
  g.line(C.gold, x - 3, y - 35, x - 6, y - 7);
  g.line(C.gold, x + 4, y - 35, x + 7, y - 7);
  g.line(C.bark, x - 8, y - 22, x - 10, y - 9);
  g.line(C.bark, x + 9, y - 22, x + 11, y - 9);
  g.rect(C.gold, x - 13, y - 8, 27, 2);
  for (let i = -12; i < 14; i += 3) g.dot(C.cream, x + i, y - 8);
  for (let k = y - 30; k < y - 10; k += 6) { g.rect(C.gold, x, k, 1, 3); g.rect(C.gold, x - 1, k + 1, 3); }
  // collar, hair and face
  g.rect(C.bone, x - 5, y - 38, 11, 3);
  for (let i = -5; i < 6; i += 2) g.dot(C.cream, x + i, y - 36);
  g.oval(C.bark, x, y - 43, 6, 6);
  g.oval(C.cream, x, y - 42, 4, 5);
  g.rect(C.tan, x + 3, y - 45, 2, 7);
  g.rect(C.tan, x - 2, y - 38, 6);
  g.rect(C.bark, x - 3, y - 47, 7);
  g.dot(C.ink, x - 2, y - 43);
  g.dot(C.ink, x + 2, y - 43);
  g.dot(C.tan, x, y - 41);
  g.rect(C.clay, x - 1, y - 39, 3);
  // crown
  g.rect(C.gold, x - 5, y - 50, 11, 3);
  for (const k of [-5, 0, 5]) g.rect(C.gold, x + k, y - 53, 1, 3);
  for (const k of [-3, 3]) g.dot(C.gold, x + k, y - 51);
  g.dot(C.red, x, y - 49);
  g.dot(C.cream, x, y - 54);
  g.rect(C.gold, x - 1, y - 56, 3);
  g.rect(C.gold, x, y - 57, 1, 3);
  // one hand raised in blessing, the other holding the globe
  g.line(C.red, x - 6, y - 30, x - 10, y - 34);
  g.line(C.red, x - 6, y - 29, x - 10, y - 33);
  g.rect(C.cream, x - 12, y - 38, 3, 4);
  g.line(C.red, x + 7, y - 29, x + 10, y - 27);
  g.oval(C.gold, x + 12, y - 29, 3);
  g.rect(C.bark, x + 9, y - 29, 7);
  g.rect(C.cream, x + 12, y - 36, 1, 5);
  g.rect(C.cream, x + 11, y - 34, 3);
}

/** One sampaguita bud. */
function bud(g: Pix, x: number, y: number) {
  g.oval(C.ash, x + 0.6, y + 0.8, 1.6);
  g.oval(C.bone, x, y, 1.3);
}

/** The sampaguita at the Santo Nino's feet. It stays with him. */
function garland(g: Pix, nx: number, ny: number) {
  for (let a = 0; a < Math.PI; a += 0.2) bud(g, nx - Math.cos(a) * 15, ny + 1 + Math.sin(a) * 6);
}

/** The strand lying loose on the table. */
function looseStrand(g: Pix, x: number, y: number) {
  for (let a = 0; a < 6.28; a += 0.17) bud(g, x + Math.cos(a) * 19 + Math.sin(a * 3), y + Math.sin(a) * 9);
  for (let i = 0; i < 7; i++) bud(g, x - 16 - i * 2.6, y + 6 + i * 1.6 + Math.sin(i) * 1.2);
  for (const [dx, dy] of [[-22, -1], [17, -5], [4, 9]]) g.rect(C.leaf, x + dx, y + dy, 4, 2);
  g.oval(C.cream, x - 35, y + 18, 2);
}
