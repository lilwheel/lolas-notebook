import { byId, button } from './dom.ts';

export type Choice = [label: string, act: () => void];

/** The quiet line at the bottom: one sentence, and what can be done now. */
export class Bar {
  private readonly bar = byId('bar');
  private readonly hint = byId('hint');
  private readonly choices = byId('choices');

  show(hint: string, choices: Choice[] = []) {
    const hadFocus = this.bar.contains(document.activeElement);
    this.bar.hidden = false;
    this.say(hint);
    this.choices.replaceChildren(...choices.map(([label, act]) => button(label, act)));
    if (hadFocus) this.focus();
  }

  say(hint: string) {
    if (this.hint.textContent !== hint) this.hint.textContent = hint;
    this.hint.hidden = !hint;
  }

  focus() {
    this.choices.querySelector('button')?.focus({ preventScroll: true });
  }

  hide() {
    this.bar.hidden = true;
  }

  get height() {
    return this.bar.hidden ? 0 : this.bar.offsetHeight;
  }
}
