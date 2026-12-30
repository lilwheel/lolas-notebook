import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARD_IDS } from '../src/content/cards.ts';
import { choosePile, emptyProgress, shuffleAndCut } from '../src/rules/draw.ts';
import { parseProgress, Store } from '../src/rules/store.ts';

const box = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

test('reloading after choosing a pile shows the same card', () => {
  const b = box(), a = new Store(b, CARD_IDS);
  const p = a.update(q => choosePile(q, shuffleAndCut(Math.random, CARD_IDS, q, '2026-12-30'), 1, '2026-12-30'));
  assert.deepEqual(new Store(b, CARD_IDS).get(), p);
});

test('damaged or strange data never crashes, and good parts survive', () => {
  for (const bad of [null, '', '{', '[]', '7', '"x"', '{"kept":[1],"first":3,"open":{"card":"nope"}}'])
    assert.deepEqual(parseProgress(bad, CARD_IDS), emptyProgress());
  const p = parseProgress(JSON.stringify({
    kept: { [CARD_IDS[3]]: { on: '2026-12-30', answer: 5 }, junk: { on: '2026-12-30' }, [CARD_IDS[4]]: { on: 'soon' } },
  }), CARD_IDS);
  assert.deepEqual(p.kept, { [CARD_IDS[3]]: { on: '2026-12-30', answer: '' } });
});

test('works from memory when the device refuses to save', () => {
  const full = { getItem: () => null, setItem: () => { throw new Error('full'); } };
  for (const b of [null, full]) {
    const s = new Store(b, CARD_IDS);
    s.update(p => ({ ...p, installOffered: true }));
    assert.equal(s.saved, false);
    assert.equal(s.get().installOffered, true);
  }
});
