import { CARD_IDS } from './content/cards.ts';
import { loadArt } from './picture/art.ts';
import { Scene } from './picture/scene.ts';
import { Ritual } from './ritual.ts';
import { deviceStorage, Store } from './rules/store.ts';
import { byId } from './ui/dom.ts';
import { workOffline } from './ui/install.ts';
import { Sound } from './ui/sound.ts';

workOffline();
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const art = await loadArt(CARD_IDS);
const scene = new Scene(byId<HTMLCanvasElement>('table'), art, lessMotion.matches);
lessMotion.addEventListener('change', () => { scene.calm = lessMotion.matches; });
new Ritual(scene, art, new Store(deviceStorage(), CARD_IDS), new Sound()).begin();
