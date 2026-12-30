// Off until someone turns it on. Everything is made here, so there are no sound files.
import { byId } from './dom.ts';
import { recall, remember } from './memory.ts';
import { speaker } from './pixels.ts';

export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private on = false;
  private readonly control = byId('sound');
  /** 1 to 100. How loud it is whenever it's on. */
  volume = Number(recall('volume')) || 80;

  constructor() {
    this.control.append(speaker(false));
    this.control.onclick = () => this.turn(!this.on);
    document.addEventListener('visibilitychange', () => {
      if (!this.context || !this.on) return;
      void (document.hidden ? this.context.suspend() : this.context.resume());
    });
  }

  get isOn() {
    return this.on;
  }

  /** Moving the volume up turns the sound on, and all the way down turns it off. */
  setVolume(to: number) {
    if (to > 0) {
      this.volume = to;
      remember('volume', String(to));
    }
    this.turn(to > 0);
  }

  riffle = () => this.rustle(0.05, 2600 + Math.random() * 900, 0.16);
  snap = () => this.rustle(0.09, 2300, 0.6);
  page = () => this.rustle(0.4, 850, 0.38, 0.6);

  private turn(on: boolean) {
    try {
      this.start();
    } catch {
      this.control.ariaLabel = 'No sound here';
      return;
    }
    this.on = on;
    const now = this.context!.currentTime, { gain } = this.out!;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(on ? this.volume / 100 : 0, now + 0.3);
    this.control.replaceChildren(speaker(on));
    this.control.ariaPressed = String(on);
  }

  /** A browser only allows sound after a touch, so nothing is made until then. */
  private start() {
    if (!this.context) {
      this.context = new AudioContext();
      this.out = this.context.createGain();
      this.out.gain.value = 0;
      this.out.connect(this.context.destination);
      this.hum(this.context, this.out);
    }
    void this.context.resume();
  }

  /** A faint, uneasy hum: three tones, each bent by another, swelling at their own slow pace. */
  private hum(context: AudioContext, out: AudioNode) {
    [[55, 1.5], [82.4, 2.01], [110.6, 0.5]].forEach(([pitch, ratio], i) => {
      const tone = context.createOscillator(), bend = context.createOscillator(), swell = context.createOscillator();
      const depth = context.createGain(), level = context.createGain(), swellBy = context.createGain();
      tone.frequency.value = pitch;
      bend.frequency.value = pitch * ratio;
      depth.gain.value = pitch * 0.7;
      level.gain.value = 0.05;
      swell.frequency.value = 0.05 + i * 0.03;
      swellBy.gain.value = 0.03;
      swell.connect(swellBy).connect(level.gain);
      bend.connect(depth).connect(tone.frequency);
      tone.connect(level).connect(out);
      for (const o of [tone, bend, swell]) o.start();
    });
  }

  /** Paper: a short breath of filtered noise. */
  private rustle(seconds: number, pitch: number, volume: number, width = 1) {
    if (!this.on || !this.context || !this.out) return;
    const { context } = this, buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), level = context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = width;
    level.gain.value = volume;
    source.connect(filter).connect(level).connect(this.out);
    source.start();
  }
}
