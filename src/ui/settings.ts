// The settings panel: volume, animation, and how the shuffle works.
import type { Look, Scene } from '../picture/scene.ts';
import { C } from '../picture/pix.ts';
import { byId } from './dom.ts';
import { recall, remember } from './memory.ts';
import { gear, lettering } from './pixels.ts';
import type { Sound } from './sound.ts';

/** From left to right on the slider. */
const LOOKS: readonly Look[] = ['90s', 'hd', 'fade'];
const NAMES: Record<Look, string> = { '90s': '90s, slow and stepped', hd: 'HD-2D, smooth and quicker', fade: 'Fade, nothing moves' };

export class Settings {
  private readonly lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly animation = byId<HTMLInputElement>('animation');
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

    this.animation.oninput = () => {
      remember('animation', LOOKS[Number(this.animation.value)]);
      this.apply();
    };
    this.lessMotion.addEventListener('change', () => this.apply());
    this.apply();
  }

  /** What they chose here. Until they choose, it's the middle one, or only fades if the phone asks for less motion. */
  private get look(): Look {
    const chosen = recall('animation');
    // the two words this was saved with before there were three to choose from
    if (chosen === 'off') return 'fade';
    return LOOKS.find(look => look === chosen) ?? (chosen !== 'on' && this.lessMotion.matches ? 'fade' : 'hd');
  }

  private apply() {
    const { look } = this, { classList } = document.documentElement;
    this.scene.setLook(look);
    classList.toggle('calm', look === 'fade');
    classList.toggle('hd', look === 'hd');
    this.animation.value = String(LOOKS.indexOf(look));
    this.animation.setAttribute('aria-valuetext', NAMES[look]);
  }
}
