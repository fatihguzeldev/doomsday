import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderSite } from '../scripts/build.js';
import { escape, plainText, segments } from '../src/site/text.js';

test('inline links preserve the reading text, punctuation, and suffixes', () => {
  const paragraph = '[[#scene|Peggy Carter]], [[endgame|1970 ziyaretinde]]; [[#cover|S.H.I.E.L.D.]]’da.';
  assert.deepEqual(segments(paragraph), [
    { target: '#scene', text: 'Peggy Carter' },
    { text: ', ' },
    { target: 'endgame', text: '1970 ziyaretinde' },
    { text: '; ' },
    { target: '#cover', text: 'S.H.I.E.L.D.' },
    { text: '’da.' },
  ]);
  assert.equal(plainText(paragraph), 'Peggy Carter, 1970 ziyaretinde; S.H.I.E.L.D.’da.');
  assert.equal(escape('A & <B> "C"'), 'A &amp; &lt;B&gt; &quot;C&quot;');
});

test('malformed inline markers fail instead of appearing in the story', () => {
  for (const marker of ['[[#other|A]]', '[[endgame|]]', '[[endgame|A|B]]', '[[endgame|A', 'A]]']) {
    assert.throws(() => segments(marker), /Malformed link/);
  }
});

test('renders local timelines, stories, universe routes, search, and Turkish redirects', () => {
  const { files, eventIds } = renderSite();
  const file = (path: string) => {
    const content = files.get(path);
    assert.ok(content, path);
    return content;
  };

  const style = file('index.html').match(/href="(\/site\.css\?v=[a-f0-9]+)"/)?.[1];
  assert.ok(style);
  assert.match(file('index.html'), /<html lang="en">/);
  assert.match(file('tr/index.html'), /<html lang="tr">/);
  assert.match(file('universes/x-men/index.html'), /hreflang="tr" href="\/tr\/universes\/x-men\/"/);
  assert.match(file('tr/universes/x-men/index.html'), /hreflang="en" href="\/universes\/x-men\/"/);
  assert.match(file('events/first-avenger/index.html'), /\/events\/first-avenger\/scene\.webp/);
  assert.match(file('tr/events/first-avenger/index.html'), /href="\/tr\/events\/avengers\/"/);
  assert.match(file('olay/first-avenger/index.html'), /http-equiv="refresh" content="0; url=\/tr\/events\/first-avenger\/"/);

  for (const base of ['', 'tr/']) {
    const search: Record<string, string>[] = JSON.parse(file(base + 'search.json'));
    assert.deepEqual(search.map(entry => entry.id), eventIds);
    for (const entry of search) {
      assert.deepEqual(Object.keys(entry), ['id', 'title', 'period', 'world', 'summary', 'text']);
      assert.ok(Object.values(entry).every(value => typeof value === 'string' && value.trim()));
      assert.doesNotMatch(entry.text, /\[\[|\]\]/);
    }
  }
  assert.notEqual(
    JSON.parse(file('search.json')).find((entry: { id: string }) => entry.id === 'first-avenger').text,
    JSON.parse(file('tr/search.json')).find((entry: { id: string }) => entry.id === 'first-avenger').text,
  );

  for (const [path, html] of files) {
    if (!path.endsWith('.html')) continue;
    if (!path.startsWith('olay/')) assert.ok(html.includes(style), path);
    for (const [, href] of html.matchAll(/\bhref="(\/[^"?#]*)/g)) {
      if (href.endsWith('/') && !href.startsWith('//')) {
        assert.ok(files.has(href.slice(1) + 'index.html'), `${path} → ${href}`);
      }
    }
  }
});
