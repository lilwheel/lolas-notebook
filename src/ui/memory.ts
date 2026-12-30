// Small choices the phone remembers, such as the volume. If it won't, they last until the app is closed.
const name = (what: string) => `lolas-notebook-${what}`;

export function recall(what: string): string | null {
  try { return localStorage.getItem(name(what)); } catch { return null; }
}

export function remember(what: string, value: string) {
  try { localStorage.setItem(name(what), value); } catch { /* it's only a preference */ }
}
