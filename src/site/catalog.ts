import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { segments } from './text.js';
import english from '../../content/locales/en.json' with { type: 'json' };

export type UI = typeof english;
export type World = keyof UI['worlds'];
export type ChapterId = keyof UI['chapterTitles'];
export type Chapter = { id: ChapterId; tracks: Partial<Record<World, string[]>> };
export type Locale = { code: string; base: string; ui: UI };
type Credit = { url: string; credit: string };
type EventMeta = {
  type: keyof UI['types'];
  related: string[];
  cover: Credit & { focal?: [number, number]; fit?: 'contain' };
  sources: { url: string }[];
};
type Story = {
  title: string;
  period: string;
  summary: string;
  story: string[];
  coverAlt: string;
  sceneAlt: string;
  sourceLabels: string[];
};
export type Entry = Story & EventMeta & {
  id: string;
  lang: string;
  chapter: ChapterId;
  world: World;
  scene: Credit;
};
export type Catalog = Locale & { entries: Map<string, Entry> };

export const worlds = {
  earth: { path: 'earth-616', image: 'avengers' },
  fox: { path: 'x-men', image: 'deadpool-wolverine' },
  tva: { path: 'tva', image: 'loki-2' },
  fantastic: { path: 'earth-828', image: 'first-steps' },
};

function read<T>(file: string): T {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (cause) {
    throw new Error(`Cannot read ${file}`, { cause });
  }
}

function checkFields(reference: object, value: object, path: string) {
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(reference, key)) throw new Error(`Unknown key ${path}.${key}`);
  }
  for (const [key, item] of Object.entries(reference)) {
    const field = value[key as keyof typeof value];
    if (typeof item === 'object' && field) checkFields(item, field, path + '.' + key);
    else if (typeof field !== 'string' || !String(field).trim()) throw new Error(`Missing ${path}.${key}`);
  }
}

export const locales = readdirSync('content/locales').filter(file => file.endsWith('.json')).sort().map(file => {
  const code = file.slice(0, -5);
  if (!/^[a-z]{2,3}(-[a-z0-9]+)*$/.test(code)) throw new Error(`Invalid language: ${code}`);
  const ui = read<UI>('content/locales/' + file);
  checkFields(english, ui, file);
  if (new URL(ui.trailerUrl).protocol !== 'https:') throw new Error(file);
  return { code, base: code === 'en' ? '/' : `/${code}/`, ui };
});

export const chapters = read<Chapter[]>('content/timeline.json');
export const chapterCredits = ['content/art/credits.json', 'content/art/chapters/credits.json']
  .flatMap(path => read<{name: string; source: string}[]>(path));

export function catalog(locale: Locale): Catalog {
  const entries = new Map<string, Entry>();
  for (const [index, { id: chapter, tracks }] of chapters.entries()) {
    if (!locale.ui.chapterTitles[chapter]) throw new Error(`Missing chapter: ${chapter}`);
    statSync(`content/art/chapters/${index+1}.webp`);
    for (const world of Object.keys(tracks) as World[]) {
      if (!Object.hasOwn(worlds, world)) throw new Error(`Unknown world: ${world}`);
      for (const id of tracks[world]!) {
        if (entries.has(id) || !/^[a-z0-9-]+$/.test(id)) throw new Error(`Invalid or duplicate event: ${id}`);
        const dir = `content/events/${id}/`;
        const meta = read<EventMeta>(dir + 'event.json');
        const scene = read<Credit>(dir + 'scene.json');
        const lang = locale.code === 'tr' || existsSync(dir + locale.code + '.json') ? locale.code : 'en';
        const copy = read<Story>(dir + lang + '.json');
        for (const key of ['title','period','summary','coverAlt','sceneAlt'] as const) {
          if (!copy[key]?.trim()) throw new Error(`Missing ${dir}${lang}.${key}`);
        }
        if (!copy.story || copy.story.length < 2 || copy.story.some(text => !text.trim()) || !locale.ui.types[meta.type]) {
          throw new Error(`Invalid story: ${dir}${lang}`);
        }
        for (const image of ['cover', 'scene']) {
          if (!statSync(dir + image + '.webp').size) throw new Error(dir + image);
        }
        const {focal, fit} = meta.cover;
        if ((fit && fit !== 'contain') || (focal && (focal.length !== 2 || focal.some(n => !Number.isFinite(n) || n < 0 || n > 100)))) {
          throw new Error(`Invalid focal point: ${dir}`);
        }
        if (readFileSync(dir + 'cover.webp').equals(readFileSync(dir + 'scene.webp'))) {
          throw new Error(`Duplicate still: ${dir}`);
        }
        if (!meta.cover.credit?.trim() || !scene.credit?.trim() || !meta.sources.length ||
            copy.sourceLabels?.length !== meta.sources.length || copy.sourceLabels.some(label => !label.trim())) {
          throw new Error(`Missing credit: ${dir}${lang}`);
        }
        for (const source of [meta.cover, scene, ...meta.sources]) {
          if (new URL(source.url).protocol !== 'https:') {
            throw new Error(`Invalid credit: ${dir}`);
          }
        }
        entries.set(id, { ...meta, ...copy, id, lang, scene, world, chapter });
      }
    }
  }
  for (const id of readdirSync('content/events', { withFileTypes: true }).filter(f => f.isDirectory()).map(f => f.name)) {
    if (!entries.has(id)) throw new Error(`Event missing from timeline: ${id}`);
  }
  for (const event of entries.values()) {
    const links = event.story.flatMap(segments).flatMap(part => part.target ? [part.target] : []);
    const references = links.filter(id => !id.startsWith('#'));
    if (!references.length || references.length === links.length) {
      throw new Error(`Missing inline photo or story reference: ${event.id} (${event.lang})`);
    }
    for (const id of [...event.related, ...references]) {
      if (id === event.id || !entries.has(id)) throw new Error(`Invalid link: ${event.id} → ${id}`);
    }
  }
  return { ...locale, entries };
}
