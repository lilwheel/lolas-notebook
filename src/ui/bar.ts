import { byId, button } from './dom.ts';
import { recall, remember } from './memory.ts';
import { writing } from './pixels.ts';

/** What can be done now. "byTouch" means the table itself can be touched to do the same. */
export type Choice = [label: string, act: () => void, byTouch?: 'byTouch'];

/** The quiet line at the bottom: one sentence, and what can be done now. */
export class Bar {
  /** Called when the guide text is switched on or off, because the bar's height changes. */
  onSwitch: () => void = () => {};
  /** Called when the bar is tapped anywhere but on a button. */
  onTap: () => void = () => {};
  private readonly bar = byId('bar');
  private readonly hint = byId('hint');
  private readonly choices = byId('choices');
  private readonly control = byId('guide');
  private isOn = recall('guide') !== 'off';

  constructor() {
    this.control.onclick = () => {
      this.isOn = !this.isOn;
      remember('guide', this.isOn ? 'on' : 'off');
      this.drawSwitch();
      this.onSwitch();
    };
    this.bar.onclick = e => { if (!(e.target as HTMLElement).closest('button')) this.onTap(); };
    this.drawSwitch();
  }

  /** Without the guide text, only what can't be done by touching the table is shown. */
  get isGuiding() {
    return this.isOn;
  }

  private drawSwitch() {
    this.control.replaceChildren(writing(this.isOn));
    this.control.ariaPressed = String(this.isOn);
    this.bar.classList.toggle('unguided', !this.isOn);
  }

  show(hint: string, choices: Choice[] = [], isImportant = false) {
    const hadFocus = this.bar.contains(document.activeElement);
    this.bar.hidden = false;
    this.say(hint, isImportant);
    this.choices.replaceChildren(...choices.map(([label, act, byTouch]) => button(label, act, byTouch)));
    if (hadFocus) this.focus();
  }

  /** Important lines show even without the guide text. */
  say(hint: string, isImportant = false) {
    if (this.hint.textContent !== hint) this.hint.textContent = hint;
    this.hint.hidden = !hint;
    this.hint.classList.toggle('important', isImportant);
  }

  /** The same as pressing the first button. */
  goOn() {
    this.choices.querySelector('button')?.click();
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
