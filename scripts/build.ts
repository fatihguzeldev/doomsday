import { cp, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { styles } from '../src/site/styles.js';
import sharp from 'sharp';
import { renderSite } from '../src/site/render.js';
import { locales } from '../src/content/catalog.js';

async function publish({ files, images, eventIds }: ReturnType<typeof renderSite>) {
  const stage = await mkdtemp('.doomsday-dist-');
  try {
    await cp('public', stage, { recursive: true });
    await writeFile(join(stage, 'site.css'), styles);
    await cp('.build/src/client', join(stage, 'client'), { recursive: true });
    await cp('content/art', join(stage, 'art'), { recursive: true });
    await cp('content/guide', join(stage, 'guide'), { recursive: true });
    await cp('content/audio', join(stage, 'audio'), { recursive: true });

    for (const asset of images) await cp(`content/${asset}`, join(stage, asset));
    // Only the story hero needs the full cover. Menus, rows and previews share one smaller copy.
    await Promise.all(
      eventIds.map((id) => {
        const dir = join(stage, 'events', id);
        return sharp(join(dir, 'cover.webp'))
          .resize({ width: 720, height: 410, fit: 'outside', withoutEnlargement: true })
          .webp({ quality: 87 })
          .toFile(join(dir, 'thumb.webp'));
      }),
    );
    for (const [path, html] of files) {
      const file = join(stage, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, html);
    }

    await rm('dist', { recursive: true, force: true });
    await rename(stage, 'dist');
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

const site = renderSite();
if (!process.argv.includes('--check')) await publish(site);
console.log(
  `Validated ${site.eventIds.length} events in ${locales.length} languages (${site.files.size} files).`,
);
