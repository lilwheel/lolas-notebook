import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { enlarged, readPng, writePng } from './scripts/png.ts';

const ICON = 'art/notebook/notebook-app-icon.png';
const INK: [number, number, number] = [0x0b, 0x07, 0x12];

const icons = () => {
  const art = readPng(readFileSync(ICON));
  return {
    'icon-192.png': writePng(enlarged(art, 3, 192, INK)),
    'icon-512.png': writePng(enlarged(art, 8, 512, INK)),
    // Android may crop the edges of this one, so the drawing sits well inside it
    'icon-512-safe.png': writePng(enlarged(art, 6, 512, INK)),
  };
};

const manifest = JSON.stringify({
  name: 'Lola’s Notebook', short_name: 'Lola’s Notebook', description: 'Ask a question, draw a tarot card, and read what Lola wrote about it.',
  id: './', start_url: './', scope: './', display: 'standalone', background_color: '#070508', theme_color: '#070508', lang: 'en',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icon-512-safe.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2);

/** Saves every file of this version on the first visit, then answers from the saved copy. */
const offline = (files: string[], version: string) => `const NAME = 'lolas-notebook-${version}';
const FILES = ${JSON.stringify(files)};
addEventListener('install', e => e.waitUntil(
  caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(
  caches.keys().then(all => Promise.all(all.filter(n => n.startsWith('lolas-notebook-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME)
    .then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true, ignoreVary: true }))
    .then(saved => saved ?? fetch(e.request)));
});
`;

const app = (): Plugin => ({
  name: 'lolas-notebook',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const name = (req.url ?? '').split('?')[0].slice(1), icon = Object.entries(icons()).find(([n]) => n === name);
      if (name === 'manifest.webmanifest') { res.setHeader('Content-Type', 'application/manifest+json'); res.end(manifest); }
      else if (icon) { res.setHeader('Content-Type', 'image/png'); res.end(icon[1]); }
      else next();
    });
  },
  transformIndexHtml: {
    order: 'post',
    // the built page may load and contact nothing but itself
    handler: (html, ctx) => ctx.server ? html : html.replace('<meta charset="utf-8">', `$&\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'">`),
  },
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const add = (fileName: string, source: string | Uint8Array) => this.emitFile({ type: 'asset', fileName, source });
      const extras = { ...icons(), 'manifest.webmanifest': manifest };
      for (const [name, source] of Object.entries(extras)) add(name, source);
      const hash = createHash('sha256');
      for (const file of Object.values(bundle)) hash.update(file.fileName).update(file.type === 'chunk' ? file.code : file.source);
      for (const source of Object.values(extras)) hash.update(source);
      const files = ['./', ...new Set([...Object.keys(bundle), ...Object.keys(extras)])].filter(f => f !== 'index.html').map(f => (f === './' ? f : `./${f}`));
      add('sw.js', offline(files, hash.digest('hex').slice(0, 12)));
    },
  },
});

export default defineConfig({
  // relative addresses, so it works under any repo name
  base: './',
  publicDir: false,
  build: { target: 'es2022', modulePreload: { polyfill: false } },
  plugins: [app()],
});
