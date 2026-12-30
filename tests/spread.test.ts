import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARD_IDS } from '../src/content/cards.ts';
import { cutTheRest, SPREAD } from '../src/rules/spread.ts';
import { seeded } from './seeded.ts';

test('a reading never repeats a card, and each one is the top of its pile', () => {
  const rng = seeded(5);
  for (let n = 0; n < 5000; n++) {
    const laid: string[] = [];
    while (laid.length < SPREAD) {
      const { order, tops } = cutTheRest(rng, CARD_IDS, laid);
      assert.deepEqual([...order, ...laid].sort(), [...CARD_IDS].sort());
      assert.equal(new Set(tops).size, 3);
      assert.equal(tops[2], order.at(-1));
      const ends = tops.map(id => order.indexOf(id) + 1), sizes = [ends[0], ends[1] - ends[0], ends[2] - ends[1]];
      assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, sizes.join());
      laid.push(tops[Math.floor(rng() * 3)]);
    }
    assert.equal(new Set(laid).size, SPREAD);
  }
});

test('a reading is fair: every card comes up about equally often in every place and pile', () => {
  const rng = seeded(6), n = 22000;
  const counts = [0, 1, 2].map(() => new Map<string, number>());
  for (let i = 0; i < n; i++) {
    const laid: string[] = [];
    for (const place of counts) {
      const card = cutTheRest(rng, CARD_IDS, laid).tops[i % 3];
      place.set(card, (place.get(card) ?? 0) + 1);
      laid.push(card);
    }
  }
  for (const place of counts) for (const id of CARD_IDS) assert.ok(Math.abs(place.get(id)! - n / 22) < 160, `${id}: ${place.get(id)}`);
});
