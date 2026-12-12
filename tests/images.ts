import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import sharp from 'sharp';
import { loadEvents } from '../src/content/events.js';

await test('covers fill the reader and stills reserve their exact aspect ratio', async () => {
  for (const { id, stills } of loadEvents().values()) {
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
