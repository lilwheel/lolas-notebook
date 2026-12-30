import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARD_IDS } from '../src/content/cards.ts';
import {
  canKeepOpen, closeOpen, drawCard, emptyProgress, isComplete, keepOpen, keepWaiting, localDay, PILES, restack, shuffled,
  waitingCard, type Progress,
} from '../src/rules/draw.ts';
import { seeded } from './seeded.ts';

const day = (n: number) => localDay(new Date(2026, 11, 30 + n, 9));
const withKept = (ids: readonly string[]): Progress => ({
  ...emptyProgress(), kept: Object.fromEntries(ids.map(id => [id, { on: day(0), answer: '' }])),
});

const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

test('the first pile picked goes to the bottom and the last on top, with nothing lost', () => {
  const rng = seeded(5);
  for (let n = 0; n < 1000; n++) for (const picks of ORDERS) {
    const deck = shuffled(rng, CARD_IDS), stacked = restack(deck, picks);
    assert.deepEqual([...stacked].sort(), [...CARD_IDS].sort());
    const piles = [deck.slice(0, PILES[0]), deck.slice(PILES[0], PILES[0] + PILES[1]), deck.slice(PILES[0] + PILES[1])];
    assert.deepEqual(stacked, [...piles[picks[0]], ...piles[picks[1]], ...piles[picks[2]]]);
    assert.equal(stacked.at(-1), piles[picks[2]].at(-1));
  }
});

test('the draw is fair: every card is about equally likely to be on top, and second, and third', () => {
  const rng = seeded(6), n = 22000, counts = Array.from({ length: 3 }, () => new Map<string, number>());
  for (let i = 0; i < n; i++) {
    const deck = restack(shuffled(rng, CARD_IDS), ORDERS[i % 6]);
    for (const place of counts) { const card = deck.pop()!; place.set(card, (place.get(card) ?? 0) + 1); }
  }
  for (const place of counts) for (const id of CARD_IDS) assert.ok(Math.abs(place.get(id)! - n / 22) < 160, `${id}: ${place.get(id)}`);
});

test('the daily card can be one that is already kept, and then it stays as it was', () => {
  const p = withKept(CARD_IDS.slice(0, 11)), again = drawCard(p, CARD_IDS[0], day(1));
  assert.equal(again.open?.isFirst, true);
  assert.equal(canKeepOpen(again), false);
  assert.equal(waitingCard(again, day(1)), null);
  assert.deepEqual(closeOpen(keepOpen(again, 'new words'), 'new words').kept, p.kept);
  assert.equal(canKeepOpen(drawCard(p, CARD_IDS[11], day(1))), true);
});

test("only the day's first card can be kept, and the notebook can still be filled", () => {
  const rng = seeded(7), draw = () => restack(shuffled(rng, CARD_IDS), [2, 0, 1]).at(-1)!;
  let p = emptyProgress(), d = 0;
  for (; !isComplete(p) && d < 2000; d++) {
    p = closeOpen(keepOpen(drawCard(p, draw(), day(d)), ''), '');
    const { kept } = p;
    p = drawCard(p, draw(), day(d));
    assert.equal(canKeepOpen(p), false);
    p = closeOpen(keepOpen(p, ''), '');
    assert.deepEqual(p.kept, kept);
  }
  assert.ok(isComplete(p), `still not full after ${d} days`);
});

test("closing today's card keeps it waiting until midnight, with its answer", () => {
  const card = CARD_IDS[4];
  let p = drawCard(emptyProgress(), card, day(0));
  p = closeOpen(p, 'be patient');
  p = closeOpen(drawCard(p, CARD_IDS[9], day(0)), 'something else');
  assert.equal(waitingCard(p, day(0)), card);
  assert.equal(waitingCard(p, day(1)), null);
  assert.deepEqual(keepWaiting(p, day(1)), p);
  assert.deepEqual(keepWaiting(p, day(0)).kept, { [card]: { on: day(0), answer: 'be patient' } });
});

test('a card still being read at midnight can be kept, under the day it was drawn', () => {
  const p = drawCard(emptyProgress(), CARD_IDS[4], day(0));
  const kept = keepOpen(p, 'yes');
  assert.equal(Object.values(kept.kept)[0].on, day(0));
  assert.equal(drawCard(kept, CARD_IDS[5], day(1)).open?.isFirst, true);
});

test('the day changes at local midnight', () => {
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59, 59)), '2026-12-31');
  assert.equal(localDay(new Date(2027, 0, 1, 0, 0, 0)), '2027-01-01');
});
