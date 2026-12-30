// What the device remembers. If storage is missing, full or damaged, the app still works.
import { emptyProgress, type Progress } from './draw.ts';

const KEY = 'lolas-notebook';
type Box = Pick<Storage, 'getItem' | 'setItem'>;

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const object = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** Read saved progress, dropping anything that doesn't make sense. */
export function parseProgress(raw: string | null, ids: readonly string[]): Progress {
  const clean = emptyProgress();
  let saved: Record<string, unknown>;
  try {
    saved = object(JSON.parse(raw ?? 'null'));
  } catch {
    return clean;
  }
  const isCard = (v: unknown): v is string => typeof v === 'string' && ids.includes(v);
  for (const [id, value] of Object.entries(object(saved.kept))) {
    const { on, answer } = object(value);
    if (isCard(id) && isDay(on)) clean.kept[id] = { on, answer: text(answer) };
  }
  const first = object(saved.first), open = object(saved.open);
  if (isCard(first.card) && isDay(first.day)) clean.first = { card: first.card, day: first.day, answer: text(first.answer) };
  if (isCard(open.card)) clean.open = { card: open.card, isFirst: open.isFirst === true };
  clean.installOffered = saved.installOffered === true;
  return clean;
}

export class Store {
  /** False when the device refused to save. */
  saved = true;
  private memory: string | null = null;
  private box: Box | null;
  private ids: readonly string[];

  constructor(box: Box | null, ids: readonly string[]) {
    this.box = box;
    this.ids = ids;
  }

  get(): Progress {
    try {
      if (this.box && this.saved) return parseProgress(this.box.getItem(KEY), this.ids);
    } catch { /* fall back to memory */ }
    return parseProgress(this.memory, this.ids);
  }

  /** Always starts from what is saved now, so two open tabs can't undo each other. */
  update(change: (p: Progress) => Progress): Progress {
    const next = change(this.get());
    this.memory = JSON.stringify(next);
    try {
      if (!this.box) throw new Error('No storage');
      this.box.setItem(KEY, this.memory);
      this.saved = true;
    } catch {
      this.saved = false;
    }
    return next;
  }
}

export function deviceStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
