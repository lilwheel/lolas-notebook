// Makes the app's one content file from docs/card-text.md, with sources from docs/card-stories.md.
// Run it with: npm run content. A test fails if the file is out of date.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TEXT = 'docs/card-text.md';
const STORIES = 'docs/card-stories.md';
export const OUT = 'src/content/cards.json';

const sections = (file: string) =>
  readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split(/^## /m).slice(1)
    .map(s => /^(\d+)\. (.+)\n([\s\S]*)$/.exec(s))
    .filter(m => m !== null)
    .map(m => ({ number: Number(m[1]), name: m[2].trim(), body: m[3] }));

const pick = (body: string, pattern: RegExp, what: string) => {
  const m = pattern.exec(body);
  if (!m) throw new Error(`Missing ${what}`);
  return m;
};

function sourcesOf(body: string) {
  // The list follows " · " and is separated by commas. Notes after the list are for us, not the screen.
  const list = pick(body, /^\*\*Checked.* · (.+)$/m, 'sources')[1];
  const link = /^\[([^\]]+)\]\((?:<([^>]+)>|((?:[^()]|\([^)]*\))+))\)(?:, )?/;
  const found: { title: string; url: string }[] = [];
  for (let rest = list, m = link.exec(rest); m; rest = rest.slice(m[0].length), m = link.exec(rest))
    found.push({ title: m[1], url: m[2] ?? m[3] });
  if (!found.length) throw new Error('No sources');
  return found;
}

export function buildContent(): string {
  const stories = sections(STORIES);
  const cards = sections(TEXT).map(({ number, name, body }) => {
    const story = stories.find(s => s.number === number);
    if (!story || story.name !== name) throw new Error(`No story for ${number}. ${name}`);
    const history = pick(body, /^\*\*History \((checked|debated)\):\*\* (.+)$/m, `history of ${name}`);
    return {
      id: `${String(number).padStart(2, '0')}-${name.toLowerCase().replace(/ /g, '-')}`,
      number,
      name,
      inShort: pick(body, /^\*\*In short:\*\* (.+)$/m, `short meaning of ${name}`)[1],
      meaning: pick(body, /^\*\*Meaning:\*\* (.+)$/m, `meaning of ${name}`)[1],
      lola: pick(body, /^\*\*Lola:\*\* (“.+”)$/m, `Lola's words for ${name}`)[1],
      history: history[2],
      status: history[1],
      sources: sourcesOf(story.body),
    };
  });
  if (cards.length !== 22) throw new Error(`Expected 22 cards, found ${cards.length}`);
  return JSON.stringify(cards, null, 2) + '\n';
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(OUT, buildContent());
