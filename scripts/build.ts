import { appendFile, cp, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { clientPath, clientSource, styles } from '../src/site/assets.js';
import sharp from 'sharp';
import { eventImages } from '../src/site/images.js';
import { renderSite } from '../src/site/render.js';
import { locales } from '../src/content/catalog.js';
import { chapters } from '../src/content/events.js';

async function coverArt(dir: string) {
  // Phones only show the middle half of the backdrop, centered at 53%.
  await sharp(join(dir, 'doom.webp'))
    .extract({ left: 717, top: 0, width: 1280, height: 1074 })
    .webp({ quality: 87 })
    .toFile(join(dir, 'doom-phone.webp'));
  await sharp(join(dir, 'doomsday.webp'))
    .resize(1200)
    .webp({ quality: 90 })
    .toFile(join(dir, 'doomsday-small.webp'));
  for (const [index] of chapters.entries()) {
    const name = join(dir, 'chapters', String(index + 1));
    await sharp(name + '.webp')
      .resize(260)
      .webp({ quality: 86 })
      .toFile(name + '-small.webp');
  }
}

async function publish({ files, images }: ReturnType<typeof renderSite>) {
  const stage = await mkdtemp('.doomsday-dist-');
  try {
    await cp('public', stage, { recursive: true });
    await writeFile(join(stage, 'site.css'), styles);
    await cp(clientSource, join(stage, clientPath), { recursive: true });
    await appendFile(join(stage, '_redirects'), `\n/client/:file /${clientPath}/:file 302\n`);
    await cp('content/art', join(stage, 'art'), { recursive: true });
    await coverArt(join(stage, 'art'));
    await cp('content/guide', join(stage, 'guide'), { recursive: true });
    await cp('content/audio', join(stage, 'audio'), { recursive: true });

    for (const asset of images) await cp(`content/${asset}`, join(stage, asset));
    await Promise.all(
      images.flatMap((asset) => {
        const { reader, thumbnails } = eventImages.get(asset)!;
        return [...reader, ...thumbnails]
          .filter(({ path }) => path !== asset)
          .map(({ path, width }) =>
            sharp(join(stage, asset))
              .resize({ width, withoutEnlargement: true })
              .webp({ quality: 86 })
              .toFile(join(stage, path)),
          );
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
