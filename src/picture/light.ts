// How the lamp's light looks: a few steps, woven together. The table and the notebook share it.
export const LEVELS = 11;
/** Spreads the steps of light into a fine weave instead of hard bands. */
const WEAVE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.5) * 0.95);
/** For each step of light, what every shade of red, green and blue becomes. Dim light turns warm. */
export const LIT = Array.from({ length: LEVELS + 2 }, (_, level) => {
  const q = level / LEVELS;
  const table = (f: (v: number) => number) => Uint8ClampedArray.from({ length: 256 }, (_, v) => f(v));
  return [table(v => v * q * 1.16 + 5), table(v => v * q ** 1.14 + 3), table(v => v * q ** 1.45 + 6)] as const;
});

/** Which step of light a pixel gets. */
export const stepOf = (v: number, x: number, y: number) =>
  Math.max(0, Math.min(LEVELS + 1, Math.round(v * LEVELS + WEAVE[(y & 3) * 4 + (x & 3)])));
