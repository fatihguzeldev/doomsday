import { readdirSync, existsSync } from 'node:fs';
import type english from '../../locales/en/ui.json';
import { read } from './json.js';

export type UI = typeof english;
export type Locale = { code: string; base: string; ui: UI };

export function assertLanguage(code: string) {
  if (!/^[a-z]{2,3}(-[a-z0-9]+)*$/.test(code)) throw new Error(`Invalid language: ${code}`);
}

export function storyPath(code: string, id: string) {
  return `locales/${code}/stories/${id}.json`;
}

function checkFields(reference: Record<string, unknown>, value: unknown, path: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error(`Expected an object at ${path}`);
  const fields = value as Record<string, unknown>;
  for (const key of Object.keys(fields)) {
    if (!Object.hasOwn(reference, key)) throw new Error(`Unknown key ${path}.${key}`);
  }
  for (const [key, item] of Object.entries(reference)) {
    const field = fields[key];
    if (typeof item === 'object' && item)
      checkFields(item as Record<string, unknown>, field, path + '.' + key);
    else if (typeof field !== 'string' || !field.trim()) throw new Error(`Missing ${path}.${key}`);
  }
}

export function loadLocales(ids: Set<string>): Locale[] {
  const source = read<UI>('locales/en/ui.json');
  return readdirSync('locales', { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map((item) => item.name)
    .sort()
    .map((code) => {
      assertLanguage(code);
      const file = `locales/${code}/ui.json`;
      const ui = code === 'en' ? source : read<UI>(file);
      checkFields(source, ui, file);
      if (new URL(ui.trailerUrl).protocol !== 'https:')
        throw new Error(`Invalid trailer URL in ${file}`);
      const dir = `locales/${code}/stories`;
      if (existsSync(dir)) {
        for (const story of readdirSync(dir)) {
          if (story.endsWith('.json') && !ids.has(story.slice(0, -5)))
            throw new Error(`Unknown story: ${dir}/${story}`);
        }
      }
      return { code, base: code === 'en' ? '/' : `/${code}/`, ui };
    });
}
