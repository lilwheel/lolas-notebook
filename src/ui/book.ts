// Mga kwento ni Lola: 22 spaces, and a page for every card that was kept.
import { cardById, CARDS, numeral } from '../content/cards.ts';
import type { Art } from '../picture/art.ts';
import { toCanvas } from '../picture/art.ts';
import { isComplete, type Progress } from '../rules/draw.ts';
import { button, byId, el, writtenDate } from './dom.ts';
import { sourcesOf } from './notes.ts';

export interface BookSource {
  progress(): Progress;
  /** Today's card, if it was closed without being kept. */
  waiting(): string | null;
  keepWaiting(): void;
  pageTurned(): void;
}

export class Book {
  private readonly box = byId('book');
  private readonly art: Art;
  private readonly source: BookSource;

  constructor(art: Art, source: BookSource) {
    this.art = art;
    this.source = source;
  }

  open() {
    this.contents();
    this.box.hidden = false;
    this.box.focus({ preventScroll: true });
  }

  close() {
    this.box.hidden = true;
    this.box.replaceChildren();
  }

  private picture(id: string) {
    return toCanvas(this.art.faces.get(id)!);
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
        return el('li', {}, el('span', { className: 'missing' },
          el('span', { textContent: numeral(card), ariaHidden: 'true' }), el('span', { className: 'unseen', textContent: `Card ${card.number}, not found yet` })));
      const open = button('', () => this.page(card.id));
      open.ariaLabel = card.name;
      open.dataset.card = card.id;
      open.append(this.picture(card.id));
      return el('li', {}, open);
    });
    this.turnTo(
      el('h2', { textContent: 'Mga kwento ni Lola' }),
      el('p', { textContent: line }),
      waiting !== null && el('p', {}, `Today’s card is ${cardById(waiting).name}. `, button('Keep this card', () => {
        this.source.keepWaiting();
        this.contents(waiting);
      }, 'act')),
      el('ul', { className: 'spaces' }, ...spaces),
    );
    if (lastSeen) this.box.querySelector<HTMLElement>(`[data-card="${lastSeen}"]`)?.focus();
  }

  private page(id: string) {
    const { kept } = this.source.progress(), card = cardById(id), { on, answer } = kept[id];
    const found = CARDS.filter(c => kept[c.id]), at = found.indexOf(card), before = found[at - 1], after = found[at + 1];
    this.source.pageTurned();
    this.turnTo(
      this.picture(id),
      el('h2', { textContent: card.name }),
      el('p', { textContent: `Kept on ${writtenDate(on)}` }),
      el('p', { textContent: card.meaning }),
      el('p', { textContent: card.lola, className: 'lola' }),
      answer !== '' && el('p', { className: 'said' }, el('b', { textContent: 'What you thought it said' }), answer),
      el('p', { textContent: card.history }),
      sourcesOf(card),
      before && button('Previous', () => this.page(before.id), 'act'),
      after && button('Next', () => this.page(after.id), 'act'),
      button('All cards', () => this.contents(id), 'act'),
    );
    this.box.focus({ preventScroll: true });
  }
}
