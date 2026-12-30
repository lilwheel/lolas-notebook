import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildContent, OUT } from '../scripts/build-content.ts';
import { CARDS } from '../src/content/cards.ts';

test('the content file matches docs/card-text.md (if not, run: npm run content)', () => {
  assert.equal(readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'), buildContent());
});

test('all 22 cards are complete, in order, and have web sources and art', () => {
  assert.deepEqual(CARDS.map(c => c.number), Array.from({ length: 22 }, (_, i) => i));
  for (const c of CARDS) {
    for (const s of c.sources) assert.match(s.url, /^https?:\/\/[^\s<>]+$/, c.name);
    assert.ok(c.sources.length >= 1, c.name);
    assert.ok(existsSync(`art/cards/cards-${c.id}.png`), `art for ${c.name}`);
  }
});
