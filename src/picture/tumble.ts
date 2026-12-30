// A small hidden thing: tap the Santo Nino and he topples. The dust by the lamp stops, then hurries
// over and stands him up again, not very well. He never breaks, and his face never changes.

/** Seconds, and how far he leans: 0 standing, -90 lying towards the lamp. "hard" arrives with a bump. */
const LEAN: [at: number, lean: number, how?: 'hard'][] = [
  [0, 0], [0.45, -90, 'hard'], [0.55, -83], [0.65, -90, 'hard'],
  // they get under him, and lift in little heaves
  [2.3, -90], [2.5, -76], [2.6, -78], [2.8, -58], [2.9, -61], [3.1, -42],
  // he slips
  [3.35, -70, 'hard'], [3.6, -68],
  // all together now, and a bit too hard
  [4.1, -20], [4.35, 10], [4.6, -7], [4.8, 5], [4.97, -2], [5.1, 0],
];
export const LANDS = 0.45, NOTICED = 1.55, UPRIGHT = 5.1, OVER = 5.75;

export function leanAt(time: number): number {
  const next = LEAN.findIndex(([at]) => at > time);
  if (next < 1) return time <= 0 ? LEAN[0][1] : LEAN[LEAN.length - 1][1];
  const [t0, from] = LEAN[next - 1], [t1, to, how] = LEAN[next], t = (time - t0) / (t1 - t0);
  return from + (to - from) * (how ? t * (0.35 + 0.65 * t) : t * t * (3 - 2 * t));
}

/** Where a spot on him is, seen from the corner he tips over: `side` across, `up` from his feet. */
export function spotOn(lean: number, side: number, up: number) {
  const a = (lean * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  // off his stand, he comes down onto the table
  const drop = 10 * Math.min(1, Math.max(0, -lean - 30) / 60);
  return { x: side * cos + up * sin, y: side * sin - up * cos + drop };
}
