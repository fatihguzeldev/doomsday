import type { Catalog, Entry } from '../content/catalog.js';
import { escape as e } from '../text.js';
import { icon } from './icons.js';
import { srcset } from './images.js';

function still(image: string) {
  const asset = image + '.webp';
  const kind = image.endsWith('/cover') ? 'thumbnails' : 'reader';
  const sources = image.startsWith('events/')
    ? `srcset="${srcset(asset, kind)}" sizes="auto, (max-width: 700px) 45vw, 320px"`
    : '';
  return `<img src="/${asset}" ${sources} width="640" height="360" alt="" loading="lazy" decoding="async">`;
}

export function connections({ entries, ui, code, base }: Catalog, entry: Entry) {
  const pairs = entry.connections;
  if (!pairs.length) return '';
  const multiple = pairs.length > 1;
  const tabs = multiple
    ? `<div class="topics js-only" role="tablist" aria-labelledby="connections-title">
      ${pairs
        .map(
          ({ from, topic }, i) =>
            `<button role="tab" id="topic-${from}" aria-controls="pair-${from}" aria-selected="${i === 0}"
          tabindex="${i === 0 ? 0 : -1}" data-connection="${from}">${e(topic!)}</button>`,
        )
        .join('')}
    </div>`
    : '';
  const panels = pairs.map(({ from, then, now, question, answer }, i) => {
    const earlier = entries.get(from)!;
    const panel = multiple
      ? `role="tabpanel" id="pair-${from}" aria-labelledby="topic-${from}"`
      : '';
    return `<div class="moment-pair" ${panel} ${i === 0 ? 'data-active' : ''}>
      <div class="moment-frames">${still(then.image)}${still(now.image)}</div>
      <h3>${e(question)}</h3>
      <p>${e(answer)}</p>
      <a class="moment" id="then-${from}" href="${base}events/${from}/#p-${then.paragraph}" lang="${earlier.lang}">
        ${icon('back')}${e(earlier.title)}
      </a>
    </div>`;
  });
  return `<section id="connections" aria-labelledby="connections-title">
    <h2 id="connections-title" lang="${code}">${icon('branch')}${e(ui.connections)}</h2>
    ${tabs}
    <div class="moments">${panels.join('')}</div>
  </section>`;
}
