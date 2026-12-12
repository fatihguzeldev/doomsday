import type { Catalog, Entry } from '../content/catalog.js';
import { escape as e } from '../text.js';
import { icon } from './icons.js';
import { srcset } from './images.js';

type Connection = Entry['connections'][number];

function moment(entry: Entry, pair: Connection, side: 'then' | 'now', base: string) {
  const { image, paragraph } = pair[side];
  const href = side === 'then' ? `${base}events/${entry.id}/` : '';
  const asset = image + '.webp';
  const kind = image.endsWith('/cover') ? 'thumbnails' : 'reader';
  const sources = image.startsWith('events/')
    ? `srcset="${srcset(asset, kind)}" sizes="auto, (max-width: 600px) 32vw, 320px"`
    : '';
  return `<a class="moment" id="${side}-${pair.from}" href="${href}#p-${paragraph}">
    <span class="moment-frame"><img src="/${asset}" ${sources} width="640" height="360" alt="" loading="lazy" decoding="async"></span>
    <div>
      <strong lang="${entry.lang}">${e(entry.title)}&nbsp;${icon('external')}</strong>
      <p>${e(pair.captions[side])}</p>
    </div>
  </a>`;
}

export function connections({ entries, ui, code, base }: Catalog, entry: Entry) {
  const pairs = entry.connections;
  if (!pairs.length) return '';
  const multiple = pairs.length > 1;
  const tabs = multiple
    ? `<div class="topics js-only" role="tablist" aria-labelledby="connections-title">
      ${pairs
        .map(
          ({ from, captions }, i) =>
            `<button role="tab" id="topic-${from}" aria-controls="pair-${from}" aria-selected="${i === 0}"
          tabindex="${i === 0 ? 0 : -1}" data-connection="${from}">${e(captions.topic)}</button>`,
        )
        .join('')}
    </div>`
    : '';
  const panels = pairs.map((pair, i) => {
    const panel = multiple
      ? `role="tabpanel" id="pair-${pair.from}" aria-labelledby="topic-${pair.from}"`
      : '';
    return `<div class="moment-pair" ${panel} ${i === 0 ? 'data-active' : ''}>
      ${moment(entries.get(pair.from)!, pair, 'then', base)}
      ${moment(entry, pair, 'now', base)}
    </div>`;
  });
  return `<section id="connections" aria-labelledby="connections-title">
    <h2 id="connections-title" lang="${code}">${icon('branch')}${e(ui.connections)}</h2>
    ${tabs}
    <div class="moments">${panels.join('')}</div>
  </section>`;
}
