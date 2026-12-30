// A picture to keep. Made on the phone and sent nowhere. Their question is never in it.
import type { Card } from '../content/cards.ts';
import { toCanvas } from '../picture/art.ts';
import type { Pix } from '../picture/pix.ts';
import { byId } from './dom.ts';

const W = 1080, H = 1350, TITLE = 'Alegreya, Georgia, serif', HAND = 'Kalam, "Segoe Print", cursive';

interface Line { text: string; font: string; size: number; colour: string; y: number }

export function drawKeepsake(card: Card, face: Pix, answer: string, date: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const light = g.createRadialGradient(300, 330, 40, 300, 330, 1100);
  light.addColorStop(0, '#4a2a1a');
  light.addColorStop(0.5, '#1d1010');
  light.addColorStop(1, '#0b0709');
  g.fillStyle = light;
  g.fillRect(0, 0, W, H);
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#000000aa';
  g.fillRect(392, 72, 320, 560);
  g.drawImage(toCanvas(face), 380, 56, 320, 560);
  g.fillStyle = '#c0702022';
  g.fillRect(380, 56, 320, 560);
  g.textAlign = 'center';

  // if the words don't fit, set everything a little smaller until they do
  let lines: Line[] = [];
  for (let k = 1.24; k > 0.4; k -= 0.04) {
    let y = 686;
    lines = [];
    const add = (text: string, style: string, family: string, size: number, colour: string, after: number) => {
      const px = Math.round(size * k), font = `${style} ${px}px ${family}`;
      g.font = font;
      let row = '';
      const push = () => { lines.push({ text: row, font, size: px, colour, y }); y += px * 1.3; };
      for (const word of splitLong(text, t => g.measureText(t).width)) {
        if (row && g.measureText(`${row} ${word}`).width > 900) { push(); row = word; } else row = row ? `${row} ${word}` : word;
      }
      push();
      y += after;
    };
    add(card.inShort[0].toUpperCase() + card.inShort.slice(1), '300', HAND, 32, '#d9c9a0', 14);
    add(card.lola, 'italic 500', TITLE, 42, '#f0d79a', answer ? 20 : 0);
    if (answer) {
      add('What I think it said:', '300', HAND, 28, '#c9a877', 4);
      add(answer, '400', HAND, 36, '#fff0c4', 0);
    }
    const last = lines[lines.length - 1];
    if (last.y + last.size * 0.4 < H - 82) break;
  }
  for (const l of lines) { g.font = l.font; g.fillStyle = l.colour; g.fillText(l.text, W / 2, l.y); }
  g.font = `300 28px ${HAND}`;
  g.fillStyle = '#b08a55';
  g.fillText(`Lola’s Notebook, ${date}`, W / 2, H - 44);
  return canvas;
}

/** Words, with any that are wider than the picture cut into pieces. */
function splitLong(text: string, width: (t: string) => number): string[] {
  return text.split(/\s+/).flatMap(word => {
    const parts: string[] = [];
    let part = '';
    for (const ch of word) {
      if (width(part + ch) > 900) { parts.push(part); part = ''; }
      part += ch;
    }
    return [...parts, part];
  });
}

export class Keepsake {
  private readonly dialog = byId<HTMLDialogElement>('keepsake');
  private readonly note = byId('picture-note');
  private file: File | null = null;
  private url = '';

  constructor() {
    byId('back').onclick = () => this.dialog.close();
    byId('save').onclick = () => this.save();
    this.dialog.onclose = () => URL.revokeObjectURL(this.url);
  }

  get isOpen() {
    return this.dialog.open;
  }

  async showCard(card: Card, face: Pix, answer: string, date: string) {
    await Promise.all([`italic 500 42px Alegreya`, '300 32px Kalam', '400 36px Kalam'].map(f => document.fonts.load(f)));
    await this.show(drawKeepsake(card, face, answer, date), card.id, `${card.name}. ${card.lola}${answer ? ` What I think it said: ${answer}` : ''}`);
  }

  async show(canvas: HTMLCanvasElement, name: string, alt: string) {
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/png'));
    if (!blob) throw new Error('No picture was made');
    this.file = new File([blob], `lolas-notebook-${name}.png`, { type: 'image/png' });
    this.url = URL.createObjectURL(blob);
    const img = byId<HTMLImageElement>('picture');
    img.src = this.url;
    img.alt = alt;
    this.note.textContent = '';
    this.dialog.showModal();
  }

  private async save() {
    const { file } = this;
    if (!file) return;
    const phone = matchMedia('(pointer: coarse)').matches;
    if (phone && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    } else if (!phone) {
      const link = document.createElement('a');
      link.href = this.url;
      link.download = file.name;
      link.click();
      this.note.textContent = 'It’s in your downloads.';
      return;
    }
    this.note.textContent = 'Press and hold the picture to save it.';
  }
}
