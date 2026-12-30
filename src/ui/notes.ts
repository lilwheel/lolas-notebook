// The writing beside the card, and where it sits.
import type { Card } from '../content/cards.ts';
import type { Box } from '../picture/motes.ts';
import { byId, el } from './dom.ts';

export const ANSWER_LIMIT = 120;

/** A small link that opens the sources. */
export const FROM = 'Where this comes from';
export const sourcesOf = (card: Card, label: Node | string = FROM) =>
  el('details', {},
    el('summary', {}, label),
    card.status === 'debated' && el('p', { textContent: 'The experts don’t agree on this one.' }),
    el('ul', {}, ...card.sources.map(s => el('li', {}, el('a', { href: s.url, textContent: s.title, target: '_blank', rel: 'noopener noreferrer' })))));

export class Notes {
  private readonly box = byId('notes');
  private input: HTMLInputElement | null = null;

  write(card: Card, answer = '') {
    this.input = el('input', { id: 'answer', maxLength: ANSWER_LIMIT, autocomplete: 'off', enterKeyHint: 'done', value: answer });
    this.input.onkeydown = e => { if (e.key === 'Enter') this.input?.blur(); };
    this.box.replaceChildren(
      el('h2', { textContent: card.name }),
      el('p', { textContent: card.meaning }),
      el('p', { textContent: card.lola, className: 'lola' }),
      el('p', { textContent: card.history }),
      sourcesOf(card),
      el('div', {}, el('label', { htmlFor: 'answer', textContent: 'What do you think the cards said to you?' }), this.input),
    );
    [...this.box.children].forEach((e, i) => (e as HTMLElement).style.setProperty('--i', String(i)));
  }

  /** Only what helps someone read the card for another person. */
  guide(card: Card) {
    this.input = null;
    this.box.replaceChildren(
      el('h2', { textContent: card.name }),
      el('p', { textContent: card.meaning }),
      el('p', { textContent: card.lola, className: 'lola' }),
    );
  }

  get answer() {
    return this.input?.value.trim() ?? '';
  }

  show() {
    this.box.hidden = false;
    this.box.scrollTop = 0;
    this.box.focus({ preventScroll: true });
  }

  hide() {
    this.box.hidden = true;
    this.box.replaceChildren();
    this.input = null;
  }

  /**
   * The card goes to the left and the writing to its right. On a phone the card is at true size, on a
   * wide screen at double. With very large text the writing gets the full width, under the card.
   * Returns where the card rests, in the picture's own pixels.
   */
  arrange(scale: number, h: number, barHeight: number): Box {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const wide = innerWidth >= 680 && h >= 250, size = wide ? 2 : 1, cw = 64 * size, ch = 112 * size;
    const gap = wide ? 36 : 14, room = innerWidth - cw * scale - gap - 28, column = Math.min(room, wide ? 27 * rem : 400);
    const stacked = room < 10 * rem, css = this.box.style;
    const left = stacked ? 16 : Math.round((innerWidth - cw * scale - gap - column) / 2);
    const y = wide ? Math.max(44, Math.round((h - ch) / 2 - barHeight / scale / 3)) : Math.round(Math.max(142 / scale, h * 0.13));
    const top = stacked ? (y + ch) * scale + 14 : wide ? Math.max(52, y * scale - 16) : y * scale;
    css.left = `${stacked ? 16 : left + cw * scale + gap}px`;
    css.width = `${stacked ? innerWidth - 32 : column}px`;
    css.top = `${top}px`;
    css.maxHeight = `${Math.max(120, innerHeight - top - barHeight + 14)}px`;
    return { x: Math.round(left / scale), y, w: cw, h: ch };
  }
}
