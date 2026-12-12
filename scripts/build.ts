import { cp, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { catalog, locales, type World, worlds } from '../src/site/catalog.js';
import { storyPage } from '../src/site/story.js';
import { escape, plainText } from '../src/site/text.js';
import { timeline } from '../src/site/timeline.js';

export function renderSite() {
  const models = locales.map(catalog);
  const turkish = models.find((model) => model.code === 'tr');
  if (!turkish) throw new Error('Legacy event URLs require the Turkish catalog');

  const files = new Map<string, string>();
  for (const model of models) {
    const base = model.base.slice(1);
    files.set(base + 'index.html', timeline(model));

    for (const world of Object.keys(worlds) as World[]) {
      files.set(`${base}universes/${worlds[world].path}/index.html`, timeline(model, world));
    }

    const search = [];
    for (const entry of model.entries.values()) {
      files.set(`${base}events/${entry.id}/index.html`, storyPage(model, entry));
      search.push({
        id: entry.id,
        title: entry.title,
        period: entry.period,
        world: model.ui.worlds[entry.world],
        summary: entry.summary,
        text: [
          ...entry.story.map(plainText),
          ...Object.values(entry.notes).flatMap((n) => [n.name, n.text]),
          ...(entry.searchYears ?? []),
        ].join(' '),
      });
    }
    files.set(base + 'search.json', JSON.stringify(search));
  }

  for (const { id, title } of turkish.entries.values()) {
    const url = `${turkish.base}events/${id}/`;
    files.set(
      `olay/${id}/index.html`,
      `<!doctype html>
<html lang="tr">
<head><meta charset="utf-8"><title>${escape(title)}</title><meta http-equiv="refresh" content="0; url=${url}"></head>
<body><a href="${url}">${escape(title)}</a></body>
</html>`,
    );
  }

  const images = [...turkish.entries.values()].flatMap((entry) =>
    ['cover', ...entry.stills.map((still) => still.name)].map(
      (name) => `events/${entry.id}/${name}.webp`,
    ),
  );
  return { files, images, eventIds: [...turkish.entries.keys()] };
}

async function publish({ files, images, eventIds }: ReturnType<typeof renderSite>) {
  const stage = await mkdtemp('.doomsday-dist-');
  try {
    await cp('public/fonts', join(stage, 'fonts'), { recursive: true });
    await cp('public/site.css', join(stage, 'site.css'));
    await cp('.build/src/client', join(stage, 'client'), { recursive: true });
    await cp('content/art', join(stage, 'art'), { recursive: true });
    await cp('content/guide', join(stage, 'guide'), { recursive: true });
    await cp('content/audio', join(stage, 'audio'), { recursive: true });

    for (const asset of images) await cp(`content/${asset}`, join(stage, asset));
    // Only the story hero needs the full cover. Menus, rows and previews share one smaller copy.
    await Promise.all(
      eventIds.map((id) => {
        const dir = join(stage, 'events', id);
        return sharp(join(dir, 'cover.webp'))
          .resize({ width: 720, height: 410, fit: 'outside', withoutEnlargement: true })
          .webp({ quality: 87 })
          .toFile(join(dir, 'thumb.webp'));
      }),
    );
    for (const [path, html] of files) {
      const file = join(stage, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, html);
    }

    await rm('dist', { recursive: true, force: true });
    await rename(stage, 'dist');
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const site = renderSite();
  if (!process.argv.includes('--check')) await publish(site);
  console.log(
    `Validated ${site.eventIds.length} events in ${locales.length} languages (${site.files.size} files).`,
  );
}
