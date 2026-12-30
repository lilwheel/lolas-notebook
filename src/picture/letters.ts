// Lettering drawn in pixels: capitals like the ones on the cards, five pixels wide and seven tall.
import { Pix, type Rgb } from './pix.ts';

export const TALL = 7;
/** Each letter's seven rows, one after another. */
const LETTERS: Record<string, string> = {
  A: '.###. #...# #...# ##### #...# #...# #...#', B: '####. #...# #...# ####. #...# #...# ####.',
  C: '.###. #...# #.... #.... #.... #...# .###.', D: '####. #...# #...# #...# #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####', F: '##### #.... #.... ####. #.... #.... #....',
  G: '.###. #...# #.... #.### #...# #...# .###.', H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '### .#. .#. .#. .#. .#. ###', J: '..### ...#. ...#. ...#. ...#. #..#. .##..',
  K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#', L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#', N: '#...# ##..# ##..# #.#.# #..## #..## #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.', P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#', R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.', T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.', V: '#...# #...# #...# #...# #...# .#.#. ..#..',
  W: '#...# #...# #...# #.#.# #.#.# ##.## #...#', X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', Z: '##### ....# ...#. ..#.. .#... #.... #####',
  0: '.###. #...# #..## #.#.# ##..# #...# .###.', 1: '.#. ##. .#. .#. .#. .#. ###',
  2: '.###. #...# ....# ..##. .#... #.... #####', 3: '####. ....# ....# .###. ....# ....# ####.',
  4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.', 5: '##### #.... ####. ....# ....# #...# .###.',
  6: '.###. #.... #.... ####. #...# #...# .###.', 7: '##### ....# ...#. ..#.. ..#.. .#... .#...',
  8: '.###. #...# #...# .###. #...# #...# .###.', 9: '.###. #...# #...# .#### ....# ....# .###.',
  '.': '. . . . . . #',
};

/** A smaller set, five tall, for the labels on small cards. */
const LITTLE: Record<string, string> = {
  A: '.#. #.# ### #.# #.#', B: '##. #.# ##. #.# ##.', C: '.## #.. #.. #.. .##', D: '##. #.# #.# #.# ##.', E: '### #.. ##. #.. ###',
  F: '### #.. ##. #.. #..', G: '.## #.. #.# #.# .##', H: '#.# #.# ### #.# #.#', I: '# # # # #', J: '..# ..# ..# #.# .#.',
  K: '#.# #.# ##. #.# #.#', L: '#.. #.. #.. #.. ###', M: '#...# ##.## #.#.# #...# #...#', N: '#..# ##.# #.## #..# #..#',
  O: '### #.# #.# #.# ###', P: '### #.# ### #.. #..', Q: '### #.# #.# ### ..#', R: '##. #.# ##. #.# #.#', S: '### #.. ### ..# ###',
  T: '### .#. .#. .#. .#.', U: '#.# #.# #.# #.# ###', V: '#.# #.# #.# #.# .#.', W: '#...# #...# #.#.# ##.## #...#', X: '#.# #.# .#. #.# #.#',
  Y: '#.# #.# .#. .#. .#.', Z: '### ..# .#. #.. ###', ' ': '.. .. .. .. ..',
};
const LITTLE_TALL = 5;

/** A card's name in little letters, without its "The", on as many lines as it needs. */
export function label(name: string, ink: Rgb, wide: number): Pix {
  const lines: Pix[] = [];
  let line = '';
  for (const word of name.replace(/^The /, '').split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && draw(longer, ink, LITTLE, LITTLE_TALL).w > wide) { lines.push(draw(line, ink, LITTLE, LITTLE_TALL)); line = word; } else line = longer;
  }
  lines.push(draw(line, ink, LITTLE, LITTLE_TALL));
  const pix = new Pix(Math.max(...lines.map(l => l.w)), lines.length * (LITTLE_TALL + 1) - 1);
  lines.forEach((l, i) => pix.stamp(l, Math.floor((pix.w - l.w) / 2), i * (LITTLE_TALL + 1)));
  return pix;
}

/** True when every letter of the text has been drawn. */
export const canLetter = (text: string) => [...text.toUpperCase()].every(ch => ch === ' ' || ch in LETTERS);

/** One word as a picture. */
export const letterWord = (word: string, ink: Rgb) => draw(word, ink, LETTERS, TALL);

/** Letters side by side, a pixel apart. One that isn't drawn is left out. */
function draw(text: string, ink: Rgb, letters: Record<string, string>, tall: number): Pix {
  const rows = [...text.toUpperCase()].filter(ch => ch in letters).map(ch => letters[ch].split(' '));
  const pix = new Pix(Math.max(1, rows.reduce((w, r) => w + r[0].length + 1, -1)), tall);
  let x = 0;
  for (const letter of rows) {
    letter.forEach((row, y) => [...row].forEach((on, i) => { if (on === '#') pix.dot(ink, x + i, y); }));
    x += letter[0].length + 1;
  }
  return pix;
}
