import data from './cards.json' with { type: 'json' };

export interface Card {
  /** Also the art's file name: art/cards/cards-<id>.png */
  id: string;
  number: number;
  name: string;
  inShort: string;
  meaning: string;
  lola: string;
  history: string;
  status: string;
  sources: { title: string; url: string }[];
}

export const CARDS: readonly Card[] = data;
export const CARD_IDS: readonly string[] = CARDS.map(c => c.id);

export function cardById(id: string): Card {
  const card = CARDS.find(c => c.id === id);
  if (!card) throw new Error(`Unknown card: ${id}`);
  return card;
}

const NUMERALS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII',
  'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
export const numeral = (card: Card) => NUMERALS[card.number];
