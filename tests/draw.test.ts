import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARD_IDS } from '../src/content/cards.ts';
import {
  canKeepOpen, choosePile, closeOpen, emptyProgress, isComplete, keepOpen, keepWaiting, localDay,
  PILES, shuffleAndCut, waitingCard, type Progress,
} from '../src/rules/draw.ts';

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const day = (n: number) => localDay(new Date(2026, 11, 30 + n, 9));
const pileOf = (rng: () => number) => Math.floor(rng() * 3) as 0 | 1 | 2;
const withKept = (ids: readonly string[]): Progress => ({
  ...emptyProgress(), kept: Object.fromEntries(ids.map(id => [id, { on: day(0), answer: '' }])),
});

test('the card is always the top card of the chosen pile', () => {
  const rng = seeded(1);
  for (let n = 0; n < 5000; n++) {
    const p = withKept(CARD_IDS.filter(() => rng() < 0.5));
    const deal = shuffleAndCut(rng, CARD_IDS, p, day(1));
    assert.deepEqual([...deal.order].sort(), [...CARD_IDS].sort());
    const pile = pileOf(rng);
    assert.equal(choosePile(p, deal, pile, day(1)).open?.card, deal.tops[pile]);
    const unfound = CARD_IDS.filter(id => !p.kept[id]);
    if (unfound.length >= 3) {
      assert.deepEqual(deal.tops, [deal.order[PILES[0] - 1], deal.order[PILES[0] + PILES[1] - 1], deal.order[21]]);
      assert.equal(new Set(deal.tops).size, 3);
    }
    if (unfound.length) assert.ok(deal.tops.every(id => !p.kept[id]));
  }
});

test('the draw is fair: every card and every pile comes up about equally often', () => {
  const rng = seeded(2), counts = new Map<string, number>(), n = 44000;
  for (let i = 0; i < n; i++) {
    const card = shuffleAndCut(rng, CARD_IDS, emptyProgress(), day(0)).tops[i % 3];
    counts.set(card, (counts.get(card) ?? 0) + 1);
  }
  for (const id of CARD_IDS) assert.ok(Math.abs(counts.get(id)! - n / 22) < 200, `${id}: ${counts.get(id)}`);
});

test('all 22 cards can be kept in 22 days with no repeats, even with extra draws every day', () => {
  for (let run = 0; run < 200; run++) {
    const rng = seeded(run + 10);
    let p = emptyProgress();
    for (let d = 0; d < 22; d++) {
      assert.equal(isComplete(p), false);
      p = choosePile(p, shuffleAndCut(rng, CARD_IDS, p, day(d)), pileOf(rng), day(d));
      assert.ok(canKeepOpen(p));
      p = keepOpen(p, '');
      p = choosePile(p, shuffleAndCut(rng, CARD_IDS, p, day(d)), pileOf(rng), day(d));
      assert.equal(canKeepOpen(p), false);
      p = closeOpen(keepOpen(p, ''), '');
      assert.equal(Object.keys(p.kept).length, d + 1);
    }
    assert.ok(isComplete(p));
    const after = shuffleAndCut(rng, CARD_IDS, p, day(30));
    assert.equal(canKeepOpen(choosePile(p, after, 0, day(30))), false);
  }
});

test('a later draw can be any card, found or not', () => {
  const rng = seeded(5), seen = new Set<string>();
  const p = { ...withKept(CARD_IDS.slice(0, 11)), first: { card: CARD_IDS[0], day: day(0), answer: '' } };
  for (let i = 0; i < 2000; i++) seen.add(shuffleAndCut(rng, CARD_IDS, p, day(0)).tops[i % 3]);
  assert.equal(seen.size, 22);
});

test("closing today's card keeps it waiting until midnight, with its answer", () => {
  const rng = seeded(3);
  let p = emptyProgress();
  p = choosePile(p, shuffleAndCut(rng, CARD_IDS, p, day(0)), 1, day(0));
  const card = p.open!.card;
  p = closeOpen(p, 'be patient');
  p = closeOpen(choosePile(p, shuffleAndCut(rng, CARD_IDS, p, day(0)), 2, day(0)), 'something else');
  assert.equal(waitingCard(p, day(0)), card);
  assert.equal(waitingCard(p, day(1)), null);
  assert.deepEqual(keepWaiting(p, day(1)), p);
  assert.deepEqual(keepWaiting(p, day(0)).kept, { [card]: { on: day(0), answer: 'be patient' } });
});

test('a card still being read at midnight can be kept, under the day it was drawn', () => {
  const p = choosePile(emptyProgress(), shuffleAndCut(seeded(4), CARD_IDS, emptyProgress(), day(0)), 0, day(0));
  const kept = keepOpen(p, 'yes');
  assert.equal(Object.values(kept.kept)[0].on, day(0));
  assert.equal(choosePile(kept, shuffleAndCut(seeded(6), CARD_IDS, kept, day(1)), 0, day(1)).open?.isFirst, true);
});

test('the day changes at local midnight', () => {
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59, 59)), '2026-12-31');
  assert.equal(localDay(new Date(2027, 0, 1, 0, 0, 0)), '2027-01-01');
});
