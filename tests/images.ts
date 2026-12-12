import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import sharp from 'sharp';
import { events } from '../src/content/catalog.js';
import { renderSite } from '../src/site/render.js';

await test('the sharing card matches its declared dimensions', async () => {
  const { format, width, height } = await sharp('public/og.png').metadata();
  assert.deepEqual([format, width, height], ['png', 1200, 630]);
});

await test('covers fill the reader and stills reserve their exact aspect ratio', async () => {
  for (const { id, stills } of events.values()) {
    const dir = `content/events/${id}`;
    const cover = await sharp(dir + '/cover.webp').metadata();
    assert.ok(cover.width >= 1900, `Cover narrower than the reader: ${dir}`);
    for (const { name, width, height } of stills) {
      const file = `${dir}/${name}.webp`;
      const image = await sharp(file).metadata();
      assert.deepEqual([image.width, image.height], [width, height], file);
    }
  }
});

await test('guide pictures cover a 326 by 190 preview at double density', async () => {
  for (const file of readdirSync('content/guide').filter((name) => name.endsWith('.webp'))) {
    const image = await sharp('content/guide/' + file).metadata();
    assert.ok(image.width >= 652 && image.height >= 380, file);
  }
});

await test('reader images offer smaller sources and keep the original at native width', async () => {
  const { images, files } = renderSite();
  for (const asset of images) {
    const dir = asset.slice(0, asset.lastIndexOf('/'));
    const html = files.get(`${dir}/index.html`)!;
    if (asset.endsWith('/cover.webp')) {
      const preview = html.match(/--preview:url\(data:image\/webp;base64,([^)]+)\)/)?.[1];
      assert.ok(preview && preview.length < 1024, asset);
      assert.equal((await sharp(Buffer.from(preview, 'base64')).metadata()).width, 40);
    }
    const tag = html.split(`<img src="/${asset}"`)[1]?.split('>')[0];
    const sources = tag?.match(/srcset="([^"]+)"/)?.[1].split(', ');
    assert.ok(sources && tag.includes('sizes="'), asset);
    const { width } = await sharp(`content/${asset}`).metadata();
    assert.equal(sources.at(-1), `/${asset} ${width}w`, asset);
    const widths = sources.map((source) => Number.parseInt(source.split(' ')[1]));
    assert.ok(widths[0] <= 900 && widths.every((w, i) => !i || w > widths[i - 1]), asset);
    if (width >= 1900)
      assert.ok(
        widths.some((w) => w >= 1200 && w <= 1500),
        asset,
      );
  }
  const timeline = files.get('index.html')!;
  assert.match(timeline, /thumb-280.webp 280w,[^"]*thumb-480.webp 480w,[^"]*thumb.webp/);
});
