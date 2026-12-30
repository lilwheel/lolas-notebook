// A small picture made of plain pixels, and the few shapes the table is drawn with.

export type Rgb = readonly [number, number, number];

/** The 14 colours the cards use. Everything else is drawn with them too. */
export const C = {
  ink: [0x0b, 0x07, 0x12], night: [0x14, 0x1a, 0x33], gold: [0xe0, 0xa0, 0x30], bone: [0xe6, 0xdc, 0xc6],
  clay: [0x6e, 0x45, 0x30], ash: [0x8e, 0x8a, 0x9e], bark: [0x3f, 0x2a, 0x1e], tan: [0x9c, 0x70, 0x40],
  cream: [0xf0, 0xd3, 0x8a], red: [0xc8, 0x55, 0x3a], leaf: [0x3e, 0x6a, 0x48], teal: [0x3a, 0x9a, 0x94],
  plum: [0xb0, 0x45, 0x7a], violet: [0x64, 0x55, 0xa8],
} as const satisfies Record<string, Rgb>;

export class Pix {
  readonly w: number;
  readonly h: number;
  /** Red, green, blue, alpha for each pixel. */
  readonly data: Uint8ClampedArray<ArrayBuffer>;

  constructor(w: number, h: number, data = new Uint8ClampedArray(w * h * 4)) {
    this.w = w;
    this.h = h;
    this.data = data;
  }

  dot(c: Rgb, x: number, y: number) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const p = (y * this.w + x) * 4;
    this.data[p] = c[0]; this.data[p + 1] = c[1]; this.data[p + 2] = c[2]; this.data[p + 3] = 255;
  }

  rect(c: Rgb, x: number, y: number, w = 1, h = 1) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) this.dot(c, x + i, y + j);
  }

  oval(c: Rgb, cx: number, cy: number, rx: number, ry = rx) {
    for (let y = -Math.ceil(ry); y <= ry; y++) {
      const k = 1 - (y * y) / (ry * ry);
      if (k < 0) continue;
      const w = Math.round(rx * Math.sqrt(k));
      this.rect(c, cx - w, cy + y, w * 2 + 1);
    }
  }

  line(c: Rgb, x0: number, y0: number, x1: number, y1: number) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.dot(c, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n);
  }

  shape(c: Rgb, points: readonly (readonly [number, number])[]) {
    eachInShape(points, (x, y) => this.dot(c, x, y));
  }

  /** Copy a picture on top, leaving its see-through pixels out. */
  stamp(from: Pix, x: number, y: number) {
    x = Math.round(x); y = Math.round(y);
    for (let j = Math.max(0, -y); j < from.h && y + j < this.h; j++)
      for (let i = Math.max(0, -x); i < from.w && x + i < this.w; i++) {
        const s = (j * from.w + i) * 4, d = ((y + j) * this.w + x + i) * 4;
        if (from.data[s + 3] < 128) continue;
        this.data[d] = from.data[s]; this.data[d + 1] = from.data[s + 1];
        this.data[d + 2] = from.data[s + 2]; this.data[d + 3] = 255;
      }
  }
}

export function eachInShape(points: readonly (readonly [number, number])[], visit: (x: number, y: number) => void) {
  const ys = points.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      if (a[1] <= y !== b[1] <= y) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    });
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = Math.round(xs[i]); x < Math.max(Math.round(xs[i + 1]), Math.round(xs[i]) + 1); x++) visit(x, y);
  }
}

/** The same "random" numbers every time, so the grain and the stains never shift. */
export function steady(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
