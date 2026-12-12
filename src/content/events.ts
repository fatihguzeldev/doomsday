import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import type { UI } from './locales.js';
import { read } from './json.js';

export type World = keyof UI['worlds'];
export type ChapterId = keyof UI['chapterTitles'];
export type Chapter = { id: ChapterId; tracks: Partial<Record<World, string[]>> };
type Credit = { url: string; credit: string };
type EventMeta = {
  type: keyof UI['types'];
  searchYears?: number[];
  related: string[];
  cover: Credit & { focal?: [number, number]; fit?: 'contain' };
  sources: { url: string }[];
};
type Still = Credit & { after: number; width: number; height: number };
export const worlds = {
  earth: { path: 'earth-616', image: 'avengers' },
  fox: { path: 'x-men', image: 'deadpool-wolverine' },
  tva: { path: 'tva', image: 'loki-2' },
  fantastic: { path: 'earth-828', image: 'first-steps' },
};

export const chapters = read<Chapter[]>('content/timeline.json');

function readStills(dir: string) {
  const names = (['scene', 'extra', 'closing'] as const).filter(
    (name) => name === 'scene' || existsSync(dir + name + '.json'),
  );
  const cover = readFileSync(dir + 'cover.webp');
  if (!cover.length) throw new Error(`Empty cover: ${dir}`);
  const images = [cover];
  let last = 0;
  return names.map((name) => {
    const still = read<Still>(dir + name + '.json');
    if (
      !still.credit?.trim() ||
      ![still.after, still.width, still.height].every((n) => Number.isInteger(n) && n > 0) ||
      still.after <= last
    )
      throw new Error(`Invalid ${dir}${name}`);
    const bytes = readFileSync(dir + name + '.webp');
    if (!bytes.length || images.some((image) => image.equals(bytes)))
      throw new Error(`Empty or duplicate still: ${dir}${name}`);
    images.push(bytes);
    last = still.after;
    return { ...still, name };
  });
}

function readEvent(id: string, world: World, chapter: ChapterId) {
  const dir = `content/events/${id}/`;
  const meta = read<EventMeta>(dir + 'event.json');
  if (
    meta.searchYears !== undefined &&
    (!Array.isArray(meta.searchYears) || !meta.searchYears.every(Number.isInteger))
  )
    throw new Error(`Invalid search years: ${dir}`);
  const { focal, fit } = meta.cover;
  if (
    (fit && fit !== 'contain') ||
    (focal && (focal.length !== 2 || focal.some((n) => !Number.isFinite(n) || n < 0 || n > 100)))
  )
    throw new Error(`Invalid focal point: ${dir}`);
  if (!meta.cover.credit?.trim() || !meta.sources.length) throw new Error(`Missing credit: ${dir}`);
  const stills = readStills(dir);
  for (const source of [meta.cover, ...stills, ...meta.sources]) {
    if (new URL(source.url).protocol !== 'https:') throw new Error(`Invalid credit: ${dir}`);
  }
  return { ...meta, id, world, chapter, stills };
}

export type EventData = ReturnType<typeof readEvent>;

export function loadEvents() {
  const events = new Map<string, EventData>();
  for (const [index, { id: chapter, tracks }] of chapters.entries()) {
    statSync(`content/art/chapters/${index + 1}.webp`);
    for (const world of Object.keys(tracks) as World[]) {
      if (!Object.hasOwn(worlds, world)) throw new Error(`Unknown world: ${world}`);
      for (const id of tracks[world]!) {
        if (events.has(id) || !/^[a-z0-9-]+$/.test(id))
          throw new Error(`Invalid or duplicate event: ${id}`);
        events.set(id, readEvent(id, world, chapter));
      }
    }
  }
  for (const id of readdirSync('content/events', { withFileTypes: true })
    .filter((f) => f.isDirectory())
    .map((f) => f.name)) {
    if (!events.has(id)) throw new Error(`Event missing from timeline: ${id}`);
  }
  for (const event of events.values()) {
    for (const id of event.related) {
      if (id === event.id || !events.has(id)) throw new Error(`Invalid link: ${event.id} → ${id}`);
    }
  }
  return events;
}
