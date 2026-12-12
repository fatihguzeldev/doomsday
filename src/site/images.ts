import sharp from 'sharp';
import { events } from '../content/catalog.js';

type Candidate = { path: string; width: number };

export const eventImages = new Map<string, { reader: Candidate[]; thumbnails: Candidate[] }>();
export const coverPreviews = new Map<string, string>();
const moments = new Set(
  [...events.values()].flatMap(({ connections }) =>
    Object.values(connections ?? {}).flatMap(({ then, now }) => [then.image, now.image]),
  ),
);

for (const { id, stills } of events.values()) {
  const dir = `events/${id}`;
  const source = sharp(`content/${dir}/cover.webp`);
  const cover = await source.metadata();
  // A few hundred inline bytes keep the frame filled even before the first network image.
  const preview = await source.resize(40).blur(1).webp({ quality: 55 }).toBuffer();
  coverPreviews.set(id, 'data:image/webp;base64,' + preview.toString('base64'));
  for (const { name, width } of [{ name: 'cover', width: cover.width }, ...stills]) {
    const base = `${dir}/${name}`;
    const sizes = name !== 'cover' && moments.has(base) ? [420, 900, 1440] : [900, 1440];
    const reader = sizes
      .filter((size) => size < width)
      .map((size) => ({ path: `${base}-${size}.webp`, width: size }));
    reader.push({ path: `${base}.webp`, width });

    const thumbnails = [];
    if (name === 'cover') {
      for (const size of [280, 480])
        thumbnails.push({ path: `${dir}/thumb-${size}.webp`, width: size });
      // Wide frames also need enough height for the 190px preview on Retina screens.
      thumbnails.push({
        path: `${dir}/thumb.webp`,
        width: Math.max(720, Math.ceil((410 * width) / cover.height)),
      });
    }
    eventImages.set(`${base}.webp`, { reader, thumbnails });
  }
}

export function srcset(asset: string, kind: 'reader' | 'thumbnails') {
  const candidates = eventImages.get(asset)![kind];
  return candidates.map(({ path, width }) => `/${path} ${width}w`).join(', ');
}
