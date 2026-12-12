import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, locales } from '../src/content/catalog.js';
import { storyPage } from '../src/site/story.js';
import { escape } from '../src/text.js';

await test('each connection explains two stills and links only to the earlier paragraph', () => {
  for (const locale of locales) {
    const model = catalog(locale);
    for (const entry of model.entries.values()) {
      const path = `${model.base}events/${entry.id}/`;
      const html = storyPage(model, entry);
      const sections = html.match(/<section id="connections"[^>]*>.*?<\/section>/gs) ?? [];
      assert.equal(sections.length, entry.connections.length ? 1 : 0, path);
      const [section] = sections;
      if (!section) continue;

      const panels = section.split('<div class="moment-pair"').slice(1);
      assert.equal(panels.length, entry.connections.length, path);
      for (const [
        index,
        { from, then, now, topic, question, answer },
      ] of entry.connections.entries()) {
        const panel = panels[index];
        const earlier = `${model.base}events/${from}/#p-${then.paragraph}`;
        assert.notEqual(entry.id, from, path);
        assert.deepEqual(
          [...panel.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]),
          [earlier],
          path,
        );
        assert.ok(panel.includes(escape(model.entries.get(from)!.title)), path);
        assert.ok(panel.includes(`<h3>${escape(question)}</h3>`), path);
        assert.ok(panel.includes(`<p>${escape(answer)}</p>`), path);
        assert.deepEqual(
          [...panel.matchAll(/<img src="([^"]+)"[^>]+loading="lazy"/g)].map((m) => m[1]),
          [`/${then.image}.webp`, `/${now.image}.webp`],
          path,
        );
        if (entry.connections.length > 1) assert.ok(topic && section.includes(escape(topic)), path);
        if (entry.story[now.paragraph - 1].includes(`[[${from}|`)) {
          const paragraph = html.split(`<p id="p-${now.paragraph}">`)[1].split('</p>')[0];
          assert.ok(paragraph.includes(`href="${earlier}"`), path);
        }
      }
    }
  }
});
