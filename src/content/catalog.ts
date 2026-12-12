import { existsSync, statSync } from 'node:fs';
import { segments } from '../text.js';
import { type EventData, loadEvents } from './events.js';
import { type Locale, loadLocales, storyPath } from './locales.js';
import { read } from './json.js';

type Story = {
  title: string;
  searchTitle?: string;
  period: string;
  summary: string;
  story: string[];
  notes: Record<string, { name: string; text: string }>;
  coverAlt: string;
  sceneAlt: string;
  extraAlt?: string;
  closingAlt?: string;
  sourceLabels: string[];
  connections?: Record<string, { topic?: string; question: string; answer: string }>;
};

export type Entry = Omit<Story, 'connections'> &
  Omit<EventData, 'stills' | 'connections'> & {
    lang: string;
    connections: ReturnType<typeof connect>;
    stills: (EventData['stills'][number] & { alt: string })[];
  };
export type Catalog = Locale & { entries: Map<string, Entry> };

export const events = loadEvents();
export const locales = loadLocales(new Set(events.keys()));
const guide = read<Record<string, { source: string; image: string }>>('content/guide/credits.json');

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

export function hasStory(code: string, id: string) {
  return code === 'en' || code === 'tr' || existsSync(storyPath(code, id));
}

function connect(
  event: EventData,
  copy: Story,
  previous: Map<string, { story: string[] }>,
  file: string,
) {
  const pairs = Object.entries(event.connections ?? {});
  if (pairs.length !== Object.keys(copy.connections ?? {}).length)
    throw new Error(`Mismatched connections in ${file}`);
  return pairs.map(([from, moments]) => {
    const earlier = previous.get(from);
    const caption = copy.connections?.[from];
    if (!earlier || moments.then.image === moments.now.image)
      throw new Error(`Invalid or future connection in ${file}: ${from}`);
    if (
      !caption?.question?.trim() ||
      !caption.answer?.trim() ||
      (pairs.length > 1 && !caption.topic?.trim())
    )
      throw new Error(`Incomplete connection in ${file}: ${from}`);
    for (const side of ['then', 'now'] as const) {
      const { paragraph, image } = moments[side];
      const target = side === 'then' ? earlier : copy;
      const id = side === 'then' ? from : event.id;
      const isStill = ['cover', 'scene', 'extra', 'closing'].some(
        (name) => image === `events/${id}/${name}`,
      );
      const isGuide = image.startsWith('guide/') && Object.hasOwn(guide, image.slice(6));
      if (
        !Number.isInteger(paragraph) ||
        !target.story[paragraph - 1] ||
        (!isStill && !isGuide) ||
        !statSync(`content/${image}.webp`).size
      )
        throw new Error(`Invalid ${side} moment for ${from} in ${file}`);
    }
    const { topic, question, answer } = caption;
    return { from, ...moments, topic, question, answer };
  });
}

function translate(event: EventData, code: string, previous: Map<string, Entry>): Entry {
  const { id } = event;
  const lang = hasStory(code, id) ? code : 'en';
  const file = storyPath(lang, id);
  const copy = read<Story>(file);
  for (const key of ['title', 'period', 'summary', 'coverAlt'] as const) {
    if (!copy[key]?.trim()) throw new Error(`Missing ${file}.${key}`);
  }
  if (
    !Array.isArray(copy.story) ||
    copy.story.length < 2 ||
    copy.story.some((text) => !text.trim())
  )
    throw new Error(`Invalid story: ${file}`);
  if (
    copy.sourceLabels?.length !== event.sources.length ||
    copy.sourceLabels.some((label) => !label.trim())
  )
    throw new Error(`Missing credit: ${file}`);
  const stills = event.stills.map((still) => {
    const alt = copy[`${still.name}Alt`];
    if (!alt?.trim() || still.after > copy.story.length)
      throw new Error(`Invalid ${still.name} in ${file}`);
    return { ...still, alt };
  });
  checkStory(copy, previous, file);
  return { ...copy, ...event, lang, stills, connections: connect(event, copy, previous, file) };
}

export function catalog(locale: Locale): Catalog {
  const entries = new Map<string, Entry>();
  for (const event of events.values()) {
    if (!locale.ui.chapterTitles[event.chapter] || !locale.ui.types[event.type])
      throw new Error(`Unknown chapter or type for ${event.id}`);
    entries.set(event.id, translate(event, locale.code, entries));
  }
  return { ...locale, entries };
}
