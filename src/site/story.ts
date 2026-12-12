import type { Catalog, Entry } from '../content/catalog.js';
import { worlds } from '../content/events.js';
import { connections } from './connections.js';
import { page } from './layout.js';
import { icon } from './icons.js';
import { coverPreviews, srcset } from './images.js';
import { escape as e, segments } from '../text.js';

function paragraph(model: Catalog, entry: Entry, index: number) {
  return segments(entry.story[index])
    .map(({ text, target }) => {
      if (!target) return e(text);
      if (target.startsWith('@')) {
        const slug = target.slice(1);
        const note = entry.notes[slug];
        const image = `/guide/${slug}.webp`;
        return `<a href="${image}" class="reference photo" data-preview="${image}"
        data-caption="${e(note.name)}" data-note="${e(note.text)}" aria-label="${e(text)}, ${e(model.ui.preview)}">${e(text)}</a>`;
      }
      const other = model.entries.get(target)!;
      const pair = entry.connections.find(
        ({ from, now }) => from === target && now.paragraph === index + 1,
      );
      const anchor = pair ? `#p-${pair.then.paragraph}` : '';
      return `<a class="reference" href="${model.base}events/${target}/${anchor}" data-preview="/events/${target}/thumb.webp"
      data-caption="${e(other.title)}" data-note="${e(other.summary)}" data-alt="${e(other.coverAlt)}">${e(text)}</a>`;
    })
    .join('');
}

function glossary({ ui, code }: Catalog, { story, notes }: Entry) {
  const terms = new Map<string, string>();
  for (const [index, text] of story.entries()) {
    for (const { target } of segments(text)) {
      if (!target?.startsWith('@') || terms.has(target)) continue;
      const note = notes[target.slice(1)];
      terms.set(
        target,
        `<dt><a class="reference" href="#p-${index + 1}">${e(note.name)}</a></dt><dd>${e(note.text)}</dd>`,
      );
    }
  }
  return `<details class="glossary">
    <summary lang="${code}">${e(ui.glossary)} ${icon('down')}</summary>
    <dl>${[...terms.values()].join('')}</dl>
  </details>`;
}

function turnPage({ ui, base, entries }: Catalog, id: string) {
  const order = Array.from(entries.values());
  const index = order.findIndex((story) => story.id === id);
  const prev = order[index - 1];
  const next = order[index + 1];
  return `<nav class="turn">
    ${prev ? `<a class="prev" href="${base}events/${prev.id}/">${icon('back')} ${e(ui.previous)}</a>` : ''}
    ${
      next
        ? `<a class="next" href="${base}events/${next.id}/">
      <img src="/events/${next.id}/thumb.webp" srcset="${srcset(`events/${next.id}/cover.webp`, 'thumbnails')}"
        sizes="(max-width: 760px) 28vw, 122px" alt="" loading="lazy" decoding="async">
      <span><small>${e(ui.next)}</small>${e(next.title)}</span> ${icon('next')}</a>`
        : `<a class="next" href="${e(ui.trailerUrl)}" target="_blank" rel="noopener noreferrer">${e(ui.trailer)} ${icon('external')}</a>`
    }
  </nav>`;
}

export function storyPage(model: Catalog, entry: Entry) {
  const { ui, base } = model;
  const { id, world, title, stills } = entry;
  const suffix = entry.type === 'credits' || entry.type === 'preview' ? entry.type : 'recap';
  const [x, y] = entry.cover.focal ?? [50, 32];
  return page(
    model,
    `events/${id}/`,
    {
      title: entry.searchTitle ?? `${title} ${ui.storyTitles[suffix]}`,
      description: entry.summary,
      entry,
    },
    `
    <article lang="${entry.lang}" data-event="${id}" aria-label="${e(title)} (${e(ui.types[entry.type])})">
      <div class="still${entry.cover.fit ? ' poster' : ''}" style="--focal:${x}% ${y}%;--preview:url(${coverPreviews.get(id)})">
        <img src="/events/${id}/cover.webp" srcset="${srcset(`events/${id}/cover.webp`, 'reader')}"
          sizes="(max-width: 760px) max(100vw, min(55svh, 480px)), min(100vw, 1900px)" alt="${e(entry.coverAlt)}" fetchpriority="high">
      </div>
      <div class="column">
        <div class="byline">
          <a href="${base}#event-${id}">${icon('back')} ${e(ui.timeline)}</a>
          <span> / </span>
          <a href="${base}universes/${worlds[world].path}/#event-${id}">${e(ui.worlds[world])}</a>
          <button class="js-only" data-copy="${e(ui.copy)}" data-success="${e(ui.copied)}" data-failure="${e(ui.copyError)}"
            aria-label="${e(ui.copy)}">${icon('share')} <span role="status"></span></button>
        </div>
        <h1>${e(title)}</h1>
        <p class="period">${e(entry.period)}</p>
        <div class="prose">
          ${entry.story
            .map((_, i) => {
              const still = stills.find((image) => image.after === i + 1);
              const prose = `<p id="p-${i + 1}">${paragraph(model, entry, i)}</p>`;
              return still
                ? prose +
                    `<figure><img src="/events/${id}/${still.name}.webp" alt="${e(still.alt)}"
              srcset="${srcset(`events/${id}/${still.name}.webp`, 'reader')}" sizes="auto, min(100vw, 870px)"
              loading="lazy" decoding="async" width="${still.width}" height="${still.height}" style="--native-width:${still.width}px"></figure>`
                : prose;
            })
            .join('')}
        </div>
        ${connections(model, entry)}
        ${glossary(model, entry)}
        ${turnPage(model, id)}
      </div>
    </article>`,
  );
}
