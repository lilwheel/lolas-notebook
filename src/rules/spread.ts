// The rules of a reading: shuffle once, cut once, then take three cards off the top.
// It knows nothing of the daily card or the notebook.
import { PILES } from './draw.ts';

export const SPREAD = 3;

/** Put the three piles back together: the first one picked goes to the bottom, the last on top. */
export function restack(deck: readonly string[], picks: readonly number[]): string[] {
  const starts = [0, PILES[0], PILES[0] + PILES[1]];
  return picks.flatMap(p => deck.slice(starts[p], starts[p] + PILES[p]));
}
