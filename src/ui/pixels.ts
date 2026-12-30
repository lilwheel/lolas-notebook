// Pixel drawings as parts of the page. One pixel is as wide as --px, so everything shares one grid.
import { toCanvas } from '../picture/art.ts';
import { letterWord } from '../picture/letters.ts';
import { C, Pix, type Rgb } from '../picture/pix.ts';
import { el } from './dom.ts';

let px = 2;

/** About the table's own pixel, a little larger when the phone's text is larger. Always whole screen dots. */
export function setPixelSize(tableScale: number) {
  const d = devicePixelRatio || 1, text = parseFloat(getComputedStyle(document.documentElement).fontSize) / 17;
  px = Math.max(1, Math.round(Math.max(2, Math.min(2.5, tableScale)) * text * d)) / d;
  document.documentElement.style.setProperty('--px', `${px}px`);
  return px;
}

/** Show a drawing with each of its pixels this many grid pixels wide. */
export function drawing(pix: Pix, times = 1): HTMLCanvasElement {
  const canvas = toCanvas(pix);
  canvas.style.width = `calc(var(--px) * ${pix.w * times})`;
  canvas.style.height = `calc(var(--px) * ${pix.h * times})`;
  return canvas;
}

/** Text in pixel letters. Each word is a picture, so lines still wrap, and screen readers get real text. */
export function lettering(text: string, times = 1, ink: Rgb = C.bark): HTMLElement {
  return el('span', {},
    el('span', { className: 'unseen', textContent: text }),
    el('span', { className: 'letters', ariaHidden: 'true' }, ...text.split(' ').flatMap(word => [drawing(letterWord(word, ink), times), ' '])));
}

/** A button whose words are in pixels. */
export const pixelButton = (label: string, onclick: () => void) =>
  el('button', { type: 'button', className: 'act', onclick }, lettering(label));

const SPEAKER = ['.....#', '....##', '#####.', '##..#.', '##..#.', '##..#.', '#####.', '....##', '.....#'];
const WAVES = ['.#...', '..#..', '#..#.', '.#.#.', '.#.#.', '.#.#.', '#..#.', '..#..', '.#...'];
const CROSS = ['.....', '.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '.....', '.....'];

const LINES = ['......', '######', '......', '######', '......', '######', '......', '######', '......'];
const LINE_ENDS = ['.....', '####.', '.....', '#####', '.....', '####.', '.....', '#....', '.....'];

/** A small gold sign with something beside it. */
function sign(rows: string[], beside: string[]): HTMLCanvasElement {
  const pix = new Pix(13, 9);
  const put = (from: string[], x0: number) =>
    from.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') pix.dot(C.gold, x0 + x, y); }));
  put(rows, 0);
  put(beside, 7);
  return drawing(pix);
}

/** The speaker: with waves when the sound is on, and a cross when it's off. */
export const speaker = (on: boolean) => sign(SPEAKER, on ? WAVES : CROSS);

/** Lines of writing: whole when the guide text is on, and crossed out when it's off. */
export const writing = (on: boolean) => sign(LINES, on ? LINE_ENDS : CROSS);

const DISK = ['###########.', '#..#####..##', '#..###.#..##', '#..###.#..##', '#..#####..##', '#..........#', '#.########.#',
  '#.#......#.#', '#.#.####.#.#', '#.#......#.#', '#.#.####.#.#', '############'];

/** The old floppy disk, for saving. */
export function disk(): HTMLCanvasElement {
  const pix = new Pix(12, 12);
  DISK.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') pix.dot(C.gold, x, y); }));
  return drawing(pix);
}

/** Keep an element's box on the grid, and return its size in grid pixels. */
export function snapToGrid(box: HTMLElement): { w: number; h: number } {
  box.style.width = box.style.height = '';
  const w = Math.floor(box.offsetWidth / px), h = Math.floor(box.offsetHeight / px);
  box.style.width = `${w * px}px`;
  box.style.height = `${h * px}px`;
  return { w, h };
}

/** Lay a clear button over something painted on the table, so a keyboard or screen reader can reach it. */
export function layOver(button: HTMLElement, at: { x: number; y: number; w: number; h: number }, scale: number) {
  Object.assign(button.style, { left: `${at.x * scale}px`, top: `${at.y * scale}px`, width: `${at.w * scale}px`, height: `${at.h * scale}px` });
}
