// One old page of the notebook, lit by the same lamp as the table.
import { LEVELS, stepOf } from './light.ts';
import { C, Pix, steady } from './pix.ts';

/** Where the red margin line runs, in the page's own pixels. */
const MARGIN = 17;

export function drawPaper(w: number, h: number): Pix {
  const page = new Pix(w, h), rnd = steady(77), d = page.data;
  page.rect(C.bone, 0, 0, w, h);
  // flecks and a few long fibres in the paper
  for (let i = 0; i < (w * h) / 160; i++) page.dot(rnd() < 0.85 ? C.cream : C.tan, rnd() * w, rnd() * h);
  for (let i = 0; i < (w * h) / 2600; i++) {
    const x = rnd() * w, y = rnd() * h;
    page.rect(C.cream, x, y, 3 + rnd() * 6);
  }
  for (let y = 0; y < h; y++) if (y % 2) page.dot(C.red, MARGIN, y);
  // stitches along the fold
  for (let y = 9; y < h - 6; y += 18) page.rect(C.tan, 3, y, 1, 7);
  page.rect(C.tan, w - 1, 0, 1, h);
  page.rect(C.tan, 0, h - 1, w);

  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fold = Math.max(0, 1 - x / 13), edge = Math.min(x + 6, w - 1 - x, y, h - 1 - y);
    const v = 0.93 - 0.2 * Math.min(1, Math.hypot(x / w, (y / h) * 0.8)) - 0.45 * fold ** 1.6 - (edge < 3 ? 0.14 : 0);
    // the same steps as the lamp on the table, and yellowed with age
    const q = stepOf(v, x, y) / LEVELS, p = (y * w + x) * 4;
    d[p] *= q;
    d[p + 1] *= q * 0.88;
    d[p + 2] *= q ** 1.3 * 0.76;
  }
  // worn away: nibbles along the open edges, and soft corners
  const gone = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < w && y < h) d[(y * w + x) * 4 + 3] = 0; };
  for (let i = 0; i < (w + h) / 9; i++) {
    const long = 1 + Math.floor(rnd() * 4), at = Math.floor(rnd() * (w + h));
    for (let k = 0; k < long; k++) if (at < h) gone(w - 1, at + k); else gone(at - h + k, i % 2 ? 0 : h - 1);
  }
  for (const y of [0, 1, 2]) for (let k = 0; k < 3 - y; k++) { gone(w - 1 - k, y); gone(w - 1 - k, h - 1 - y); }
  return page;
}
