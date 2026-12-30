import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANDS, leanAt, OVER, spotOn, UPRIGHT } from '../src/picture/tumble.ts';

test('he starts and ends standing exactly where he was', () => {
  for (const t of [-1, 0, UPRIGHT, OVER, 99]) assert.equal(Math.abs(leanAt(t)), 0);
  assert.equal(leanAt(LANDS), -90);
  // he goes at once: no teetering first
  for (let t = 0.02; t < LANDS; t += 0.02) assert.ok(leanAt(t) < leanAt(t - 0.02), `${t}`);
  const feet = spotOn(0, 5, 20);
  assert.deepEqual([feet.x, feet.y], [5, -20]);
});

test('he only ever tips towards the lamp, and never sinks through the table', () => {
  for (let t = 0; t < OVER; t += 0.01) {
    const lean = leanAt(t);
    assert.ok(lean >= -90 && lean <= 10, `${t}: ${lean}`);
    for (const up of [0, 52]) for (const side of [0, 27]) assert.ok(spotOn(lean, side, up).y <= 11, `${t}`);
  }
});
