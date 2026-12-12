import { constants, copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { assertLanguage, storyPath, type UI } from '../src/content/locales.js';
import { read } from '../src/content/json.js';

function start(code: string, id?: string) {
  assertLanguage(code);
  if (id && (!/^[a-z0-9-]+$/.test(id) || !existsSync(storyPath('en', id)))) {
    throw new Error(`Unknown story "${id}". See locales/en/stories for filenames.`);
  }

  const ui = `locales/${code}/ui.json`;
  if (!existsSync(ui)) {
    const template = read<UI>('locales/en/ui.json');
    template.name = new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code;
    mkdirSync(`locales/${code}`, { recursive: true });
    writeFileSync(ui, JSON.stringify(template, null, 2) + '\n', { flag: 'wx' });
  }
  console.log('Interface:', ui);
  if (!id) return;

  const story = storyPath(code, id);
  if (!existsSync(story)) {
    mkdirSync(`locales/${code}/stories`, { recursive: true });
    copyFileSync(storyPath('en', id), story, constants.COPYFILE_EXCL);
  }
  console.log('Story:', story);
}

const [code, id, ...rest] = process.argv.slice(2);
if (!code || rest.length) {
  console.error('Usage: npm run translate -- <language> [story-id]');
  process.exitCode = 1;
} else start(code.toLowerCase(), id);
