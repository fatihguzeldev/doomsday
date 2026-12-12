import sharp from 'sharp';
import { events } from '../content/catalog.js';

type Candidate = { path: string; width: number };

export const eventImages = new Map<string, { reader: Candidate[]; thumbnails: Candidate[] }>();

for (const { id, stills } of events.values()) {
  const dir = `events/${id}`;
  const cover = await sharp(`content/${dir}/cover.webp`).metadata();
  for (const { name, width } of [{ name: 'cover', width: cover.width }, ...stills]) {
    const base = `${dir}/${name}`;
    const reader = [900, 1440]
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
