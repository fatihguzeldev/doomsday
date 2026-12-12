import { catalog, locales } from '../content/catalog.js';
import { type World, worlds } from '../content/events.js';
import { escape, plainText } from '../text.js';
import { storyPage } from './story.js';
import { missingPage } from './layout.js';
import { origin } from './metadata.js';
import { timeline } from './timeline.js';

function sitemap(routes: Map<string, Map<string, string>>) {
  const urls = [];
  for (const [route, translations] of routes) {
    const links = [...translations, ['x-default', origin + '/' + route]]
      .map(
        ([lang, href]) =>
          `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escape(href)}"/>`,
      )
      .join('\n');
    for (const url of translations.values()) {
      urls.push(`  <url>
    <loc>${escape(url)}</loc>
${links}
  </url>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
}

export function renderSite() {
  const models = locales.map(catalog);
  const turkish = models.find((model) => model.code === 'tr');
  if (!turkish) throw new Error('Legacy event URLs require the Turkish catalog');

  const files = new Map<string, string>();
  const routes = new Map<string, Map<string, string>>();
  for (const model of models) {
    const base = model.base.slice(1);
    function addPage(route: string, html: string, lang = model.code) {
      files.set(base + route + 'index.html', html);
      // Partial translations can display English fallback stories at local URLs.
      if (lang !== model.code) return;
      const translations = routes.get(route) ?? new Map<string, string>();
      translations.set(lang, origin + model.base + route);
      routes.set(route, translations);
    }

    addPage('', timeline(model));
    files.set(base + '404.html', missingPage(model));

    for (const world of Object.keys(worlds) as World[]) {
      addPage(`universes/${worlds[world].path}/`, timeline(model, world));
    }

    const search = [];
    for (const entry of model.entries.values()) {
      addPage(`events/${entry.id}/`, storyPage(model, entry), entry.lang);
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
        connections: Object.fromEntries(
          entry.connections.map(({ from, topic, question, answer }) => [
            from,
            [topic, question, answer].filter(Boolean).join(' '),
          ]),
        ),
      });
    }
    files.set(base + 'search.json', JSON.stringify(search));
  }
  files.set('sitemap.xml', sitemap(routes));
  files.set('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);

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
