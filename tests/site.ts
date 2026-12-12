import assert from 'node:assert/strict';
import { test } from 'node:test';
import { locales } from '../src/content/catalog.js';
import { renderSite } from '../src/site/render.js';
import type { SearchRecord } from '../src/client/rank.js';
import { escape, plainText, segments } from '../src/text.js';

await test('inline links preserve the reading text, punctuation, and suffixes', () => {
  const paragraph =
    '[[@peggy-carter|Peggy Carter]], [[endgame|1970 ziyaretinde]]; [[@shield|S.H.I.E.L.D.]]’da.';
  assert.deepEqual(segments(paragraph), [
    { target: '@peggy-carter', text: 'Peggy Carter' },
    { text: ', ' },
    { target: 'endgame', text: '1970 ziyaretinde' },
    { text: '; ' },
    { target: '@shield', text: 'S.H.I.E.L.D.' },
    { text: '’da.' },
  ]);
  assert.equal(plainText(paragraph), 'Peggy Carter, 1970 ziyaretinde; S.H.I.E.L.D.’da.');
  assert.equal(escape('A & <B> "C"'), 'A &amp; &lt;B&gt; &quot;C&quot;');
});

await test('malformed inline markers fail instead of appearing in the story', () => {
  for (const marker of [
    '[[#scene|A]]',
    '[[#cover|A]]',
    '[[@|A]]',
    '[[#other|A]]',
    '[[endgame|]]',
    '[[endgame|A|B]]',
    '[[endgame|A',
    'A]]',
  ]) {
    assert.throws(() => segments(marker), /Malformed link/);
  }
});

await test('share cards follow the page title, language and canonical route', () => {
  const { files } = renderSite();
  const origin = 'https://doomsday.fatihguzel.dev';
  for (const [path, html] of files) {
    if (!path.endsWith('index.html') || path.startsWith('olay/')) continue;
    const canonical = origin + '/' + path.slice(0, -'index.html'.length);
    const title = html.match(/<title>(.+)<\/title>/)![1];
    const meta = new Map(
      [...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)">/g)].map(
        ([, key, value]) => [key, value],
      ),
    );
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`), path);
    assert.equal(meta.get('og:url'), canonical, path);
    assert.equal(meta.get('twitter:card'), 'summary_large_image', path);
    assert.ok(meta.get('description'), path);
    for (const key of ['og', 'twitter']) {
      assert.equal(meta.get(`${key}:title`), title, path);
      assert.equal(meta.get(`${key}:description`), meta.get('description'), path);
      assert.equal(meta.get(`${key}:image`), origin + '/og.png', path);
    }
  }
  assert.match(files.get('index.html')!, /property="og:locale" content="en_US"/);
  assert.match(files.get('tr/index.html')!, /property="og:locale" content="tr_TR"/);
});

await test('renders local timelines, stories, universe routes, search, and Turkish redirects', () => {
  const { files, eventIds } = renderSite();
  const file = (path: string) => {
    const content = files.get(path);
    assert.ok(content, path);
    return content;
  };

  const style = file('index.html').match(/href="(\/site\.css\?v=[a-f0-9]+)"/)?.[1];
  assert.ok(style);
  const client = file('index.html').match(/src="(\/client\/[a-f0-9]{12})\/main\.js"/)?.[1];
  assert.ok(client);
  for (const home of ['index.html', 'tr/index.html']) {
    assert.match(file(home), /<title>The Road to Doomsday \| MCU [^<]+<\/title>/);
    assert.match(
      file(home),
      /<h1 lang="en" translate="no">\s*<span class="lead">The Road to<\/span>\s*<img [^>]*src="\/art\/doomsday\.webp"[^>]*alt="Doomsday"/,
    );
  }
  assert.match(file('index.html'), /<html lang="en">/);
  assert.match(file('tr/index.html'), /<html lang="tr">/);
  assert.match(
    file('universes/x-men/index.html'),
    /hreflang="tr" href="https:\/\/doomsday\.fatihguzel\.dev\/tr\/universes\/x-men\/"/,
  );
  assert.match(
    file('tr/universes/x-men/index.html'),
    /hreflang="en" href="https:\/\/doomsday\.fatihguzel\.dev\/universes\/x-men\/"/,
  );
  assert.match(file('events/first-avenger/index.html'), /\/events\/first-avenger\/scene\.webp/);
  assert.match(file('tr/events/agent-carter/index.html'), /href="\/tr\/events\/first-avenger\/"/);
  assert.doesNotMatch(
    file('tr/events/first-avenger/index.html'),
    /Endgame|Kaynaklar ve görseller|Görsel kaynakları|\/tr\/events\/avengers\//,
  );
  assert.match(
    file('tr/events/first-avenger/index.html'),
    /data-caption="Abraham Erskine" data-note="Almanya/,
  );
  assert.match(file('tr/index.html'), />Infinity War</);
  assert.match(
    file('olay/first-avenger/index.html'),
    /http-equiv="refresh" content="0; url=\/tr\/events\/first-avenger\/"/,
  );

  for (const locale of locales) {
    const base = locale.base.slice(1);
    const search: SearchRecord[] = JSON.parse(file(base + 'search.json'));
    assert.deepEqual(
      search.map((entry) => entry.id),
      eventIds,
    );
    // A relative caption still needs to match a calendar year in search.
    assert.match(search.find((entry) => entry.id === 'thor')!.text, /\b2010\b/);
    for (const { connections, ...entry } of search) {
      assert.deepEqual(Object.keys(entry), ['id', 'title', 'period', 'world', 'summary', 'text']);
      assert.ok(Object.values(entry).every((value) => typeof value === 'string' && value.trim()));
      assert.doesNotMatch(entry.text, /\[\[|\]\]/);
      const html = file(`${base}events/${entry.id}/index.html`);
      assert.ok(connections);
      for (const [from, text] of Object.entries(connections)) {
        assert.ok(text.trim() && html.includes(`id="pair-${from}"`), entry.id);
      }
      const prose = html.split('<div class="prose">')[1].split('</div>')[0];
      assert.doesNotMatch(html, /class="sources"|<figcaption>|\[\[|\]\]/);
      assert.match(prose, /data-preview="\/guide\/[a-z0-9-]+\.webp"[^>]+data-note="[^"]+"/);
      assert.match(prose, /<figure><img [^>]*width="[1-9]\d+" height="[1-9]\d+"/);
      for (const [, target] of prose.matchAll(
        /href="\/(?:[a-z0-9-]+\/)?events\/([a-z0-9-]+)\/(?:#p-\d+)?"/g,
      )) {
        assert.ok(
          eventIds.slice(0, eventIds.indexOf(entry.id)).includes(target),
          `${entry.id} → ${target}`,
        );
      }
    }
  }
  assert.notEqual(
    JSON.parse(file('search.json')).find((entry: { id: string }) => entry.id === 'first-avenger')
      .text,
    JSON.parse(file('tr/search.json')).find((entry: { id: string }) => entry.id === 'first-avenger')
      .text,
  );

  for (const [path, html] of files) {
    assert.doesNotMatch(html, /[\u00b7\u2022]/, path);
    if (!path.endsWith('.html')) continue;
    if (path.endsWith('404.html')) {
      assert.ok(html.includes(`href="/${path.slice(0, -'404.html'.length)}"`), path);
      assert.doesNotMatch(html, /location.replace/);
      continue;
    }
    if (!path.startsWith('olay/')) {
      assert.ok(html.includes(style), path);
      assert.ok(html.includes(`src="${client}/main.js"`), path);
      assert.ok(html.includes(`href="${client}/audio.js"`), path);
      const guide = 'https://github.com/fatihguzeldev/doomsday/blob/main/CONTRIBUTING.md';
      assert.ok(html.includes(`class="translate" href="${guide}#translation"`), path);
      assert.ok(html.includes(`class="contribute" href="${guide}"`), path);
      assert.doesNotMatch(html, /data-top|Image credits|Görsel kaynakları/);
      assert.equal(html.includes('class="spoilers"'), html.includes('class="hero"'), path);
    }
    for (const [, href] of html.matchAll(/\bhref="(\/[^"?#]*)/g)) {
      if (href.endsWith('/') && !href.startsWith('//')) {
        assert.ok(files.has(href.slice(1) + 'index.html'), `${path} → ${href}`);
      }
    }
  }
});

await test('translations keep the same reading anchors, notes and scene breaks', () => {
  const { files, eventIds, images } = renderSite();
  function article(path: string) {
    const html = files.get(path)!;
    const prose = html.split('<div class="prose">')[1].split('</div>')[0];
    const breaks = [...prose.matchAll(/<p id="(p-\d+)"|<img src="\/(events\/[^"]+)"/g)].map(
      ([, anchor, image]) => {
        if (image) assert.ok(images.includes(image), image);
        return anchor ?? image;
      },
    );
    // Switching language restores a paragraph. Its references should travel with it.
    const previews = [...prose.matchAll(/<p id="p-\d+">(.*?)<\/p>/gs)].map(([, paragraph]) =>
      [...paragraph.matchAll(/data-preview="([^"]+)"/g)].map((m) => m[1]).sort(),
    );
    return { breaks, previews };
  }
  for (const id of eventIds) {
    const path = `events/${id}/index.html`;
    for (const { base, code } of locales) {
      if (code === 'en') continue;
      const translated = base.slice(1) + path;
      assert.deepEqual(article(translated), article(path), translated);
      if (code === 'tr') assert.match(files.get(translated)!, /<article lang="tr"/, translated);
    }
  }
  assert.deepEqual(article('events/encore/index.html').breaks, [
    'p-1',
    'events/encore/scene.webp',
    'p-2',
    'events/encore/extra.webp',
    'p-3',
    'events/encore/closing.webp',
    'p-4',
  ]);
});
