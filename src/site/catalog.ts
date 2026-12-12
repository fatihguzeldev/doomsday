import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { segments } from './text.js';
import english from '../../locales/en/ui.json' with { type: 'json' };

export type UI = typeof english;
export type World = keyof UI['worlds'];
export type ChapterId = keyof UI['chapterTitles'];
export type Chapter = { id: ChapterId; tracks: Partial<Record<World, string[]>> };
export type Locale = { code: string; base: string; ui: UI };
type Credit = { url: string; credit: string };
type EventMeta = {
  type: keyof UI['types'];
  searchYears?: number[];
  related: string[];
  cover: Credit & { focal?: [number, number]; fit?: 'contain' };
  sources: { url: string }[];
};
type Still = Credit & { after: number; width: number; height: number };
type Story = {
  title: string;
  period: string;
  summary: string;
  story: string[];
  notes: Record<string, { name: string; text: string }>;
  coverAlt: string;
  sceneAlt: string;
  extraAlt?: string;
  closingAlt?: string;
  sourceLabels: string[];
};
export type Entry = Story &
  EventMeta & {
    id: string;
    lang: string;
    chapter: ChapterId;
    world: World;
    stills: (Still & { name: string; alt: string })[];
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
    else if (typeof field !== 'string' || !String(field).trim())
      throw new Error(`Missing ${path}.${key}`);
  }
}

export const locales = readdirSync('locales', { withFileTypes: true })
  .filter((item) => item.isDirectory())
  .map((item) => item.name)
  .sort()
  .map((code) => {
    const file = `locales/${code}/ui.json`;
    if (!/^[a-z]{2,3}(-[a-z0-9]+)*$/.test(code)) throw new Error(`Invalid language: ${code}`);
    const ui = read<UI>(file);
    checkFields(english, ui, file);
    if (new URL(ui.trailerUrl).protocol !== 'https:') throw new Error(file);
    return { code, base: code === 'en' ? '/' : `/${code}/`, ui };
  });

export const chapters = read<Chapter[]>('content/timeline.json');

const guide = read<Record<string, { source: string; image: string }>>('content/guide/credits.json');

function readStills(dir: string, copy: Story): Entry['stills'] {
  const names = (['scene', 'extra', 'closing'] as const).filter(
    (name) => name === 'scene' || existsSync(dir + name + '.json'),
  );
  const images = [readFileSync(dir + 'cover.webp')];
  let last = 0;
  return names.map((name) => {
    const still = read<Still>(dir + name + '.json');
    const alt = copy[`${name}Alt`];
    if (
      !alt?.trim() ||
      !still.credit?.trim() ||
      ![still.after, still.width, still.height].every((n) => Number.isInteger(n) && n > 0) ||
      still.after <= last ||
      still.after > copy.story.length
    )
      throw new Error(`Invalid ${dir}${name}`);
    const bytes = readFileSync(dir + name + '.webp');
    if (!bytes.length || images.some((image) => image.equals(bytes)))
      throw new Error(`Empty or duplicate still: ${dir}${name}`);
    images.push(bytes);
    last = still.after;
    return { ...still, name, alt };
  });
}

function checkStory(copy: Story, previous: Map<string, Entry>, file: string) {
  const used = new Set<string>();
  for (const { target } of copy.story.flatMap(segments)) {
    if (!target) continue;
    if (!target.startsWith('@')) {
      if (!previous.has(target)) throw new Error(`Unknown or future story in ${file}: ${target}`);
      continue;
    }
    const slug = target.slice(1);
    const note = copy.notes?.[slug];
    const credit = guide[slug];
    if (
      !note?.name?.trim() ||
      !note.text?.trim() ||
      !credit ||
      [credit.source, credit.image].some((url) => new URL(url).protocol !== 'https:') ||
      !statSync(`content/guide/${slug}.webp`).size
    )
      throw new Error(`Invalid note in ${file}: ${slug}`);
    used.add(slug);
  }
  if (!used.size || Object.keys(copy.notes).length !== used.size) {
    throw new Error(`Missing or unused notes in ${file}`);
  }
}

export function catalog(locale: Locale): Catalog {
  const entries = new Map<string, Entry>();
  for (const [index, { id: chapter, tracks }] of chapters.entries()) {
    if (!locale.ui.chapterTitles[chapter]) throw new Error(`Missing chapter: ${chapter}`);
    statSync(`content/art/chapters/${index + 1}.webp`);
    for (const world of Object.keys(tracks) as World[]) {
      if (!Object.hasOwn(worlds, world)) throw new Error(`Unknown world: ${world}`);
      for (const id of tracks[world]!) {
        if (entries.has(id) || !/^[a-z0-9-]+$/.test(id))
          throw new Error(`Invalid or duplicate event: ${id}`);
        const dir = `content/events/${id}/`;
        const meta = read<EventMeta>(dir + 'event.json');
        if (
          meta.searchYears !== undefined &&
          (!Array.isArray(meta.searchYears) || !meta.searchYears.every(Number.isInteger))
        ) {
          throw new Error(`Invalid search years: ${dir}`);
        }
        const path = (lang: string) => `locales/${lang}/stories/${id}.json`;
        const lang = locale.code === 'tr' || existsSync(path(locale.code)) ? locale.code : 'en';
        const copy = read<Story>(path(lang));
        for (const key of ['title', 'period', 'summary', 'coverAlt', 'sceneAlt'] as const) {
          if (!copy[key]?.trim()) throw new Error(`Missing ${path(lang)}.${key}`);
        }
        if (
          !copy.story ||
          copy.story.length < 2 ||
          copy.story.some((text) => !text.trim()) ||
          !locale.ui.types[meta.type]
        ) {
          throw new Error(`Invalid story: ${path(lang)}`);
        }
        if (!statSync(dir + 'cover.webp').size) throw new Error(dir + 'cover');
        const stills = readStills(dir, copy);
        const { focal, fit } = meta.cover;
        if (
          (fit && fit !== 'contain') ||
          (focal &&
            (focal.length !== 2 || focal.some((n) => !Number.isFinite(n) || n < 0 || n > 100)))
        ) {
          throw new Error(`Invalid focal point: ${dir}`);
        }
        if (
          !meta.cover.credit?.trim() ||
          !meta.sources.length ||
          copy.sourceLabels?.length !== meta.sources.length ||
          copy.sourceLabels.some((label) => !label.trim())
        ) {
          throw new Error(`Missing credit: ${path(lang)}`);
        }
        for (const source of [meta.cover, ...stills, ...meta.sources]) {
          if (new URL(source.url).protocol !== 'https:') {
            throw new Error(`Invalid credit: ${dir}`);
          }
        }
        checkStory(copy, entries, path(lang));
        entries.set(id, { ...meta, ...copy, id, lang, stills, world, chapter });
      }
    }
  }
  for (const id of readdirSync('content/events', { withFileTypes: true })
    .filter((f) => f.isDirectory())
    .map((f) => f.name)) {
    if (!entries.has(id)) throw new Error(`Event missing from timeline: ${id}`);
  }
  for (const event of entries.values()) {
    for (const id of event.related) {
      if (id === event.id || !entries.has(id)) throw new Error(`Invalid link: ${event.id} → ${id}`);
    }
  }
  return { ...locale, entries };
}
