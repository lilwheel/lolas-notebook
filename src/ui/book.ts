// Mga kwento ni Lola: 22 spaces, and a page for every card that was kept.
import { cardById, CARDS, numeral } from '../content/cards.ts';
import type { Art } from '../picture/art.ts';
import { TINY, toCanvas } from '../picture/art.ts';
import { drawPaper } from '../picture/paper.ts';
import { letterWord } from '../picture/letters.ts';
import { C, Pix } from '../picture/pix.ts';
import { isComplete, type Progress } from '../rules/draw.ts';
import { button, byId, el, writtenDate } from './dom.ts';
import { FROM, sourcesOf } from './notes.ts';
import { drawing, lettering, pixelButton, snapToGrid } from './pixels.ts';

export interface BookSource {
  progress(): Progress;
  /** Today's card, if it was closed without being kept. */
  waiting(): string | null;
  keepWaiting(): void;
  pageTurned(): void;
}

/** An empty space: a dashed outline with the card's number. */
function emptySpace(number: string): Pix {
  const { w, h } = TINY, pix = new Pix(w, h), word = letterWord(number, C.bark);
  for (let i = 0; i < w; i++) if (i % 4 < 2) { pix.dot(C.clay, i, 0); pix.dot(C.clay, w - 1 - i, h - 1); }
  for (let i = 0; i < h; i++) if (i % 4 < 2) { pix.dot(C.clay, w - 1, i); pix.dot(C.clay, 0, h - 1 - i); }
  pix.stamp(word, (w - word.w) / 2, (h - word.h) / 2);
  return pix;
}

export class Book {
  private readonly box = byId('book');
  private readonly tab = byId('close');
  private readonly art: Art;
  private readonly source: BookSource;

  constructor(art: Art, source: BookSource) {
    this.art = art;
    this.source = source;
  }

  open() {
    this.box.hidden = false;
    this.fit();
    this.contents();
    this.box.focus({ preventScroll: true });
  }

  close() {
    this.box.hidden = true;
    this.tab.classList.remove('tab');
    this.tab.style.left = this.tab.style.top = '';
    this.box.replaceChildren();
  }

  /** Draw the page to fill the screen it has. */
  fit() {
    const { w, h } = snapToGrid(this.box);
    // the X is a tab sticking up from the page's own corner, clear of the writing
    const { style } = this.tab, { offsetLeft, offsetTop, offsetWidth } = this.box;
    this.tab.classList.add('tab');
    style.left = `${offsetLeft + offsetWidth - 60}px`;
    style.top = `${offsetTop - 44}px`;
    this.box.style.backgroundImage = `url(${toCanvas(drawPaper(w, h)).toDataURL()})`;
  }

  private turnTo(...page: (Node | string | null | false)[]) {
    this.box.replaceChildren(el('div', { className: 'leaf' }, ...page));
    this.box.scrollTop = 0;
  }

  private contents(lastSeen?: string) {
    const p = this.source.progress(), count = Object.keys(p.kept).length, waiting = this.source.waiting();
    const line = isComplete(p) ? 'All 22 cards. The notebook is full.'
      : count ? `${count} of 22 cards` : 'No cards yet. The first one you draw each day can go in here.';
    const spaces = CARDS.map(card => {
      if (!p.kept[card.id])
        return el('li', {}, el('span', { className: 'missing' }, drawing(emptySpace(numeral(card)))),
          el('span', { className: 'unseen', textContent: `Card ${card.number}, not found yet` }));
      const open = button('', () => this.page(card.id));
      open.ariaLabel = card.name;
      open.dataset.card = card.id;
      open.append(drawing(this.art.tiny.get(card.id)!));
      return el('li', {}, open);
    });
    this.turnTo(
      el('h2', {}, lettering('Mga kwento ni Lola', 2)),
      el('p', {}, count ? lettering(line) : line),
      waiting !== null && el('p', {}, `Today’s card is ${cardById(waiting).name}. `, pixelButton('Keep this card', () => {
        this.source.keepWaiting();
        this.contents(waiting);
      })),
      el('ul', { className: 'spaces' }, ...spaces),
    );
    if (lastSeen) this.box.querySelector<HTMLElement>(`[data-card="${lastSeen}"]`)?.focus();
  }

  private page(id: string) {
    const { kept } = this.source.progress(), card = cardById(id), { on, answer } = kept[id];
    const found = CARDS.filter(c => kept[c.id]), at = found.indexOf(card), before = found[at - 1], after = found[at + 1];
    this.source.pageTurned();
    this.turnTo(
      el('h2', {}, lettering(card.name, 2)),
      drawing(this.art.faces.get(id)!),
      el('p', {}, lettering(`Kept on ${writtenDate(on)}`)),
      el('p', { textContent: card.meaning }),
      el('p', { textContent: card.lola, className: 'lola' }),
      answer !== '' && el('p', { className: 'said' }, el('b', {}, lettering('What you thought it said')), answer),
      el('p', { textContent: card.history }),
      sourcesOf(card, lettering(FROM)),
      before && pixelButton('Previous', () => this.page(before.id)),
      after && pixelButton('Next', () => this.page(after.id)),
      pixelButton('All cards', () => this.contents(id)),
    );
    this.box.focus({ preventScroll: true });
  }
}
