import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARD_IDS } from '../src/content/cards.ts';
import { PILES, shuffled } from '../src/rules/draw.ts';
import { restack, SPREAD } from '../src/rules/spread.ts';
import { seeded } from './seeded.ts';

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

test('a reading is fair: every card comes up about equally often in every place', () => {
  const rng = seeded(6), n = 22000, counts = Array.from({ length: SPREAD }, () => new Map<string, number>());
  for (let i = 0; i < n; i++) {
    const deck = restack(shuffled(rng, CARD_IDS), ORDERS[i % 6]);
    for (const place of counts) { const card = deck.pop()!; place.set(card, (place.get(card) ?? 0) + 1); }
  }
  for (const place of counts) for (const id of CARD_IDS) assert.ok(Math.abs(place.get(id)! - n / 22) < 160, `${id}: ${place.get(id)}`);
});
