// The rules of the draw. Nothing here knows about the screen.

export type Rng = () => number;

export interface KeptCard {
  /** The local date it was drawn, as YYYY-MM-DD */
  on: string;
  /** What the player thought it said. May be empty. */
  answer: string;
}

export interface Progress {
  kept: Record<string, KeptCard>;
  /** Today's card: the first one drawn on `day`. */
  first: { card: string; day: string; answer: string } | null;
  /** The card on the table now. Saved the moment a pile is chosen, so reloading can't reroll it. */
  open: { card: string; isFirst: boolean } | null;
  /** True once the player has seen the offer to install. */
  installOffered: boolean;
}

export const emptyProgress = (): Progress => ({ kept: {}, first: null, open: null, installOffered: false });

export const DECK_SIZE = 22;
/** How many cards sit in the left, middle and right piles. */
export const PILES = [8, 7, 7] as const;

/** The phone's own local date. */
export const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const isFirstDraw = (p: Progress, today: string) => p.first?.day !== today;

/** The same cards in a new order, every order equally likely. */
export function shuffled(rng: Rng, deck: readonly string[]): string[] {
  const order = [...deck];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Put the three piles back together: the first one picked goes to the bottom, the last on top. */
export function restack(deck: readonly string[], picks: readonly number[]): string[] {
  const starts = [0, PILES[0], PILES[0] + PILES[1]];
  return picks.flatMap(p => deck.slice(starts[p], starts[p] + PILES[p]));
}

/** The top card is drawn. It can be any card, kept before or not. */
export function drawCard(p: Progress, card: string, today: string): Progress {
  const isFirst = isFirstDraw(p, today);
  return {
    ...p,
    first: isFirst ? { card, day: today, answer: '' } : p.first,
    open: { card, isFirst },
  };
}

/** Can the card being read be kept? A first card stays keepable while it's open, even past midnight. */
export const canKeepOpen = (p: Progress) =>
  !!p.open && p.open.isFirst && p.first?.card === p.open.card && !p.kept[p.open.card];

/** Today's card, if it was closed without being kept. The notebook offers it until midnight. */
export const waitingCard = (p: Progress, today: string) =>
  p.first && p.first.day === today && !p.kept[p.first.card] ? p.first.card : null;

const keepFirst = (p: Progress, answer: string): Progress =>
  p.first ? { ...p, kept: { ...p.kept, [p.first.card]: { on: p.first.day, answer } } } : p;

export const keepOpen = (p: Progress, answer: string): Progress =>
  canKeepOpen(p) ? { ...keepFirst(p, answer), open: null } : p;

export const keepWaiting = (p: Progress, today: string): Progress =>
  waitingCard(p, today) ? keepFirst(p, p.first!.answer) : p;

/** Close with the X. What they wrote stays with today's card, in case they keep it later. */
export const closeOpen = (p: Progress, answer: string): Progress => ({
  ...p,
  first: canKeepOpen(p) && p.first ? { ...p.first, answer } : p.first,
  open: null,
});

export const isComplete = (p: Progress) => Object.keys(p.kept).length === DECK_SIZE;
