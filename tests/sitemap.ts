import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderSite } from '../src/site/render.js';

const alternates = (text: string) =>
  [...text.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
    .map(([, lang, link]) => lang + ' ' + link)
    .sort();

await test('the sitemap lists each canonical page with its reciprocal language links', () => {
  const { files } = renderSite();
  const xml = files.get('sitemap.xml')!;
  assert.ok(xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));

  const pages = new Map<string, string>();
  for (const [file, html] of files) {
    if (!file.endsWith('index.html') || file.startsWith('olay/')) continue;
    const href = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.ok(href, file);
    if (new URL(href).pathname + 'index.html' === '/' + file) pages.set(href, html);
  }
  for (const [, url] of xml.matchAll(/<url>(.*?)<\/url>/gs)) {
    const href = url.match(/<loc>([^<]+)<\/loc>/)![1];
    const html = pages.get(href);
    assert.ok(html, 'Unexpected or duplicate URL: ' + href);
    assert.match(url, /<xhtml:link rel="alternate"/);
    assert.deepEqual(alternates(url), alternates(html), href);
    pages.delete(href);
  }
  assert.deepEqual([...pages.keys()], []);
  assert.equal(
    files.get('robots.txt'),
    'User-agent: *\nAllow: /\n\nSitemap: https://doomsday.fatihguzel.dev/sitemap.xml\n',
  );
});
