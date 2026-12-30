// Loads the drawings by file name, so a finished drawing replaces a stand-in with no code change.
import { C, Pix, steady } from './pix.ts';

const FILES = import.meta.glob<string>(['../../art/cards/*.png', '../../art/notebook/*.png'], {
  eager: true, query: '?url', import: 'default',
});

async function load(name: string): Promise<Pix> {
  const url = FILES[`../../art/${name}.png`];
  if (!url) throw new Error(`Missing drawing: ${name}`);
  const img = new Image();
  img.src = url;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const g = canvas.getContext('2d')!;
  g.drawImage(img, 0, 0);
  return new Pix(canvas.width, canvas.height, g.getImageData(0, 0, canvas.width, canvas.height).data);
}

/** Fade the ink and wear the edges, in this one place. The original drawings are never changed. */
function aged(card: Pix, seed: number): Pix {
  const old = new Pix(card.w, card.h, card.data.slice()), d = old.data, rnd = steady(seed), { w, h } = old;
  const tint = (p: number, c: readonly number[], k: number) => {
    for (let i = 0; i < 3; i++) d[p + i] += (c[i] - d[p + i]) * k;
  };
  for (let p = 0; p < d.length; p += 4) tint(p, C.tan, 0.18);
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h), edge = Math.min(x, w - 1 - x, y, h - 1 - y);
    const long = 1 + Math.floor(rnd() * 2);
    if (edge >= 4 && rnd() >= 0.35) continue;
    for (let k = 0; k < long && x + k < w; k++) tint((y * w + x + k) * 4, edge < 4 ? C.bone : C.ink, edge < 4 ? 0.7 : 0.2);
  }
  const crease = 74 + (seed % 9);
  for (let x = 0; x < 15; x++) tint((Math.round(crease + 6 - x * 0.43) * w + x) * 4, C.bone, 0.3);
  for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) d[(y * w + x) * 4 + 3] = 0;
  return old;
}

/** A smaller copy that keeps clean pixels: each new pixel takes the commonest colour under it. */
export function reduced(from: Pix, w: number, h: number): Pix {
  const to = new Pix(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const seen = new Map<number, number>();
    let best = 0, most = 0;
    const x0 = Math.floor((x * from.w) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * from.w) / w));
    const y0 = Math.floor((y * from.h) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * from.h) / h));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const p = (j * from.w + i) * 4, d = from.data, key = (d[p] << 16) | (d[p + 1] << 8) | d[p + 2];
      // light ink wins a tie, so thin lines and petals survive
      const n = (seen.get(key) ?? 0) + 1 + (d[p] + d[p + 1] + d[p + 2]) / 1000;
      seen.set(key, n);
      if (n > most) { most = n; best = p; }
    }
    to.data.set(from.data.subarray(best, best + 3), (y * w + x) * 4);
    to.data[(y * w + x) * 4 + 3] = 255;
  }
  return to;
}

export interface Art {
  faces: Map<string, Pix>;
  back: Pix;
  /** The back, at the size of a floating card. */
  floating: Pix;
  /** The back, as seen lying on the table. */
  lying: Pix;
  cover: Pix;
  openBook: Pix;
}

export async function loadArt(ids: readonly string[]): Promise<Art> {
  const [back, cover, openBook, ...faces] = await Promise.all([
    load('cards/cards-back'), load('notebook/notebook-cover'), load('notebook/notebook-open'),
    ...ids.map(id => load(`cards/cards-${id}`)),
  ]);
  return {
    faces: new Map(ids.map((id, i) => [id, aged(faces[i], 31 + i * 23)])),
    back: aged(back, 537),
    floating: reduced(back, 38, 67),
    lying: reduced(back, 44, 58),
    cover,
    openBook,
  };
}

export function toCanvas(pix: Pix): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = pix.w;
  canvas.height = pix.h;
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
  return canvas;
}
