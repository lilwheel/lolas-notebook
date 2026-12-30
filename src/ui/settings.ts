// The settings panel: volume, animation, and how the shuffle works.
import type { Scene } from '../picture/scene.ts';
import { C } from '../picture/pix.ts';
import { byId } from './dom.ts';
import { recall, remember } from './memory.ts';
import { gear, lettering, toggle } from './pixels.ts';
import type { Sound } from './sound.ts';

export class Settings {
  private readonly lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly animation = byId('animation');
  private readonly scene: Scene;

  constructor(scene: Scene, sound: Sound) {
    this.scene = scene;
    const panel = byId<HTMLDialogElement>('settings'), note = byId<HTMLDialogElement>('shuffle-note');
    const volume = byId<HTMLInputElement>('volume');
    byId('settings-title').append(lettering('Settings', 2, C.gold));
    byId('shuffle-title').append(lettering('How the shuffle works', 1, C.gold));

    const open = byId('open-settings');
    open.append(gear());
    open.onclick = () => {
      volume.value = String(sound.isOn ? sound.volume : 0);
      panel.showModal();
    };
    // each has its own way out, and a tap outside closes it too
    for (const dialog of [panel, note]) dialog.onclick = e => {
      if (e.target === dialog || (e.target as HTMLElement).closest('.done')) dialog.close();
    };
    byId('about-shuffle').onclick = () => note.showModal();

    volume.oninput = () => sound.setVolume(Number(volume.value));
    volume.onchange = () => sound.snap();

    this.animation.onclick = () => {
      remember('animation', this.isMoving ? 'off' : 'on');
      this.apply();
    };
    this.lessMotion.addEventListener('change', () => this.apply());
    this.apply();
  }

  /** What they chose here. Until they choose, the phone's own motion setting decides. */
  private get isMoving() {
    const chosen = recall('animation');
    return chosen ? chosen === 'on' : !this.lessMotion.matches;
  }

  private apply() {
    const on = this.isMoving;
    this.scene.setCalm(!on);
    document.documentElement.classList.toggle('calm', !on);
    this.animation.replaceChildren(toggle(on));
    this.animation.ariaChecked = String(on);
  }
}
