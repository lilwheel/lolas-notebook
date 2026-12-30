import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readPng, writePng } from '../scripts/png.ts';
import { CARD_IDS } from '../src/content/cards.ts';
import { C } from '../src/picture/pix.ts';

const open = (name: string) => readPng(readFileSync(`art/${name}.png`));
const colourAt = (p: ReturnType<typeof open>, i: number) => p.data.subarray(i * 4, i * 4 + 3).join();
const palette = new Set(Object.values(C).map(c => c.join()));

test('the card back looks the same upside down, so it can never give a reversed card away', () => {
  const back = open('cards/cards-back'), n = back.w * back.h;
  for (let i = 0; i < n; i++) assert.equal(colourAt(back, i), colourAt(back, n - 1 - i), `pixel ${i % back.w}, ${Math.floor(i / back.w)}`);
});

test('every drawing is the right size and keeps to the 14 colours', () => {
  const sizes: [string, number, number][] = [
    ['cards/cards-back', 64, 112], ...CARD_IDS.map((id): [string, number, number] => [`cards/cards-${id}`, 64, 112]),
    ['notebook/notebook-cover', 96, 128], ['notebook/notebook-open', 160, 112], ['notebook/notebook-app-icon', 64, 64],
  ];
  for (const [name, w, h] of sizes) {
    const p = open(name);
    assert.deepEqual([p.w, p.h], [w, h], name);
    for (let i = 0; i < w * h; i++) assert.ok(palette.has(colourAt(p, i)), `${name}: ${colourAt(p, i)}`);
  }
});

test('pictures survive being written and read again', () => {
  const p = open('notebook/notebook-app-icon');
  assert.deepEqual(readPng(writePng(p)), p);
});
