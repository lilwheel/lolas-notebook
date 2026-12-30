// The rules of a reading: three cards from one deck. It knows nothing of the daily card or the notebook.
import { shuffled, type Deal, type Rng } from './draw.ts';

export const SPREAD = 3;

/** Shuffle the cards that aren't on the table yet, and cut them in three. Each pile's top card is the last in it. */
export function cutTheRest(rng: Rng, deck: readonly string[], laid: readonly string[]): Deal {
  const order = shuffled(rng, deck.filter(id => !laid.includes(id))), n = order.length;
  const first = Math.ceil(n / 3), second = first + Math.ceil((n - first) / 2);
  return { order, tops: [order[first - 1], order[second - 1], order[n - 1]] };
}
