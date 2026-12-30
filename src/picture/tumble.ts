// A small hidden thing: tap the Santo Nino and he topples. The dust by the lamp stops, then hurries
// over and stands him up again, not very well. He never breaks, and his face never changes.

/** Seconds, and how far he leans: 0 standing, -90 lying towards the lamp. "hard" arrives with a bump. */
const LEAN: [at: number, lean: number, how?: 'hard'][] = [
  [0, 0], [0.12, 4], [0.3, -7], [0.42, -4], [0.9, -90, 'hard'], [1.0, -83], [1.1, -90, 'hard'],
  // they get under him, and lift in little heaves
  [2.75, -90], [2.95, -76], [3.05, -78], [3.25, -58], [3.35, -61], [3.55, -42],
  // he slips
  [3.8, -70, 'hard'], [4.05, -68],
  // all together now, and a bit too hard
  [4.55, -20], [4.8, 10], [5.05, -7], [5.25, 5], [5.42, -2], [5.55, 0],
];
export const LANDS = 0.9, NOTICED = 2, UPRIGHT = 5.55, OVER = 6.2;

export function leanAt(time: number): number {
  const next = LEAN.findIndex(([at]) => at > time);
  if (next < 1) return time <= 0 ? LEAN[0][1] : LEAN[LEAN.length - 1][1];
  const [t0, from] = LEAN[next - 1], [t1, to, how] = LEAN[next], t = (time - t0) / (t1 - t0);
  return from + (to - from) * (how ? t * t : t * t * (3 - 2 * t));
}

/** Where a spot on him is, seen from the corner he tips over: `side` across, `up` from his feet. */
export function spotOn(lean: number, side: number, up: number) {
  const a = (lean * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  // off his stand, he comes down onto the table
  const drop = 10 * Math.min(1, Math.max(0, -lean - 30) / 60);
  return { x: side * cos + up * sin, y: side * sin - up * cos + drop };
}
