import { catalog, locales } from '../content/catalog.js';
import { type World, worlds } from '../content/events.js';
import { storyPage } from './story.js';
import { missingPage } from './layout.js';
import { escape, plainText } from '../text.js';
import { timeline } from './timeline.js';

export function renderSite() {
  const models = locales.map(catalog);
  const turkish = models.find((model) => model.code === 'tr');
  if (!turkish) throw new Error('Legacy event URLs require the Turkish catalog');

  const files = new Map<string, string>();
  for (const model of models) {
    const base = model.base.slice(1);
    files.set(base + 'index.html', timeline(model));
    files.set(base + '404.html', missingPage(model));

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

  const shared = models.find((model) => model.code === 'en')!.entries;
  const images = [...shared.values()].flatMap((entry) =>
    ['cover', ...entry.stills.map((still) => still.name)].map(
      (name) => `events/${entry.id}/${name}.webp`,
    ),
  );
  return { files, images, eventIds: [...shared.keys()] };
}
