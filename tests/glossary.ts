import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, locales } from '../src/content/catalog.js';
import { storyPage } from '../src/site/story.js';
import { escape } from '../src/text.js';

await test('the glossary links each term to its first mention in reading order', () => {
  for (const locale of locales) {
    const model = catalog(locale);
    const html = storyPage(model, {
      ...model.entries.get('iron-man')!,
      story: ['[[@a|First]]', '[[@b|Second]] and [[@a|First]] again.'],
      notes: {
        b: { name: 'B', text: 'Second.' },
        a: { name: 'A & A', text: '<First>.' },
      },
    });
    const glossary = html.match(/<details class="glossary">([\s\S]+?)<\/details>/)?.[1];
    assert.ok(glossary && glossary.includes(escape(locale.ui.glossary)));
    assert.deepEqual(
      [...glossary.matchAll(/href="#(p-\d+)">([^<]+)<\/a><\/dt><dd>([^<]+)<\/dd>/g)].map((match) =>
        match.slice(1),
      ),
      [
        ['p-1', 'A &amp; A', '&lt;First&gt;.'],
        ['p-2', 'B', 'Second.'],
      ],
    );
  }
});
