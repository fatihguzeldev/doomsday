import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, locales } from '../src/content/catalog.js';
import { storyPage } from '../src/site/story.js';
import { escape } from '../src/text.js';

await test('connected events pair the earlier moment with the current one in reading order', () => {
  for (const locale of locales) {
    const model = catalog(locale);
    for (const entry of model.entries.values()) {
      const path = `${model.base}events/${entry.id}/`;
      const html = storyPage(model, entry);
      const sections = html.match(/<section id="connections"[^>]*>.*?<\/section>/gs) ?? [];
      assert.equal(sections.length, entry.connections.length ? 1 : 0, path);
      const [section] = sections;
      if (!section) continue;

      const links = section.match(/<a [^>]*class="moment"[^>]*>.*?<\/a>/gs) ?? [];
      assert.equal(links.length, 2 * entry.connections.length, path);
      for (const [index, { from, then, now, captions }] of entry.connections.entries()) {
        const earlier = `${model.base}events/${from}/#p-${then.paragraph}`;
        if (entry.story[now.paragraph - 1].includes(`[[${from}|`)) {
          const paragraph = html.split(`<p id="p-${now.paragraph}">`)[1].split('</p>')[0];
          assert.ok(paragraph.includes(`href="${earlier}"`), path);
        }
        const current = `#p-${now.paragraph}`;
        if (entry.connections.length > 1) assert.ok(section.includes(escape(captions.topic)), path);
        for (const [link, href, image, caption] of [
          [links[2 * index], earlier, then.image, captions.then],
          [links[2 * index + 1], current, now.image, captions.now],
        ]) {
          assert.equal(link.match(/href="([^"]+)"/)?.[1], href, path);
          const img = link.match(/<img [^>]*>/)?.[0];
          assert.ok(img?.includes(`src="/${image}.webp"`), path);
          assert.ok(img?.includes('loading="lazy"'), path);
          assert.ok(link.includes(`<p>${escape(caption)}</p>`), path);
        }
      }
    }
  }
});
