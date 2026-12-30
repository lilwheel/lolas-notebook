import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CARDS, numeral } from '../src/content/cards.ts';
import { canLetter, label, letterWord, TALL } from '../src/picture/letters.ts';
import { C } from '../src/picture/pix.ts';

test('everything written in pixels has all its letters', () => {
  const months = Array.from({ length: 12 }, (_, m) => new Date(2026, m, 1).toLocaleDateString('en-GB', { month: 'long' }));
  const book = readFileSync('src/ui/book.ts', 'utf8');
  const labels = [...book.matchAll(/(?:lettering|pixelButton)\('([^']+)'/g)].map(m => m[1]);
  assert.ok(labels.length >= 5);
  for (const text of [...CARDS.map(c => c.name), ...CARDS.map(numeral), ...months, ...labels, 'Where this comes from', 'Settings', 'How the shuffle works', '0123456789', 'All 22 cards. The notebook is full.', '3 of 22 cards'])
    assert.ok(canLetter(text), text);
});

test('every letter is a tidy block', () => {
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.') {
    const one = letterWord(ch, C.ink), two = letterWord(ch + ch, C.ink);
    assert.equal(one.h, TALL);
    assert.equal(two.w, one.w * 2 + 1, ch);
    assert.ok(one.data.some(v => v > 0), ch);
  }
});

test('every name fits on a small card, on one or two lines', () => {
  for (const { name } of CARDS) {
    const { w, h } = label(name, C.ink, 44);
    assert.ok(w <= 44 && h <= 11, `${name}: ${w} x ${h}`);
  }
});
