import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, locales } from '../src/content/catalog.js';
import { metadata, origin, siteTitle } from '../src/site/metadata.js';
import { renderSite } from '../src/site/render.js';
import { escape } from '../src/text.js';

function graph(html: string) {
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)];
  assert.equal(scripts.length, 1);
  return JSON.parse(scripts[0][1])['@graph'];
}

await test('structured data describes the visible story or the ordered timeline', () => {
  const { files, images } = renderSite();
  const titles = new Set<string>();
  const summaries = new Set<string>();
  for (const [file, html] of files) {
    if (!file.endsWith('index.html') || file.startsWith('olay/')) continue;
    const url = origin + '/' + file.slice(0, -'index.html'.length);
    if (!html.includes(`rel="canonical" href="${url}"`)) continue; // untranslated fallback
    const [site, page] = graph(html);
    assert.equal(site.name, siteTitle);
    assert.equal(page.url, url);
    assert.ok(html.includes(`<html lang="${page.inLanguage}">`), file);
    assert.ok(html.includes(`name="description" content="${escape(page.description)}"`), file);
    assert.match(html, /name="robots" content="max-image-preview:large"/);
    assert.equal(html.match(/<h1\b/g)?.length, 1, file);
    const title = html.match(/<title>(.*?)<\/title>/)![1];
    assert.ok(!titles.has(title), file);
    assert.ok(!summaries.has(page.description), file);
    titles.add(title);
    summaries.add(page.description);
    if (html.includes('<article ')) {
      const article = page.mainEntity;
      assert.equal(article['@type'], 'Article');
      assert.ok(html.includes(`<h1>${escape(article.headline)}</h1>`));
      assert.ok(images.includes(new URL(article.image).pathname.slice(1)));
      assert.equal(article.mainEntityOfPage['@id'], url);
      assert.equal(page.breadcrumb.itemListElement.length, 3);
    } else {
      assert.match(html, /<details class="reading-guide">/);
      assert.equal(page.mainEntity['@type'], 'ItemList');
      const links = [...html.matchAll(/<a href="([^"]+)" class="event"/g)];
      const items = page.mainEntity.itemListElement;
      assert.equal(items.length, links.length, file);
      for (const [i, link] of links.entries()) {
        assert.equal(items[i].position, i + 1);
        assert.equal(items[i].url, origin + link[1]);
      }
    }
    if (page.breadcrumb) {
      const crumbs = page.breadcrumb.itemListElement;
      assert.equal(crumbs.at(-1).item, url);
      for (const crumb of crumbs)
        assert.ok(files.has(new URL(crumb.item).pathname.slice(1) + 'index.html'));
    }
  }
});

await test('raw markup in a translation cannot close a structured data script', () => {
  const description = 'a </script><script> & b';
  const html = metadata(catalog(locales[0]), '', { title: 'Test', description });
  assert.equal(graph(html)[1].description, description);
});
