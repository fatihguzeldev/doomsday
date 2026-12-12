import { type Catalog, type Entry, worlds } from './catalog.js';
import { page } from './layout.js';
import { icon } from './icons.js';
import { escape as e, segments } from './text.js';

function paragraph(model: Catalog, entry: Entry, text: string) {
  return segments(text).map(({ text, target }) => {
    if (!target) return e(text);
    if (target === '#cover' || target === '#scene') {
      const alt = target === '#cover' ? entry.coverAlt : entry.sceneAlt;
      const image = `/events/${entry.id}/${target.slice(1)}.webp`;
      const split = text.lastIndexOf(' ') + 1;
      return `<a href="${image}" class="reference photo" data-preview="${image}"
        data-caption="${e(alt)}" aria-label="${e(text)} · ${e(model.ui.preview)}">${e(text.slice(0,split))}<span>${e(text.slice(split))}${icon('photo')}</span></a>`;
    }
    const other = model.entries.get(target)!;
    return `<a class="reference" href="${model.base}events/${target}/" data-preview="/events/${target}/cover.webp"
      data-caption="${e(other.title)}" data-alt="${e(other.coverAlt)}">${e(text)}</a>`;
  }).join('');
}

function sources({ui, code}: Catalog, entry: Entry) {
  const link = (label: string, url: string) => `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)} ${icon('external')}</a>`;
  return `<details class="sources">
    <summary>${e(ui.sources)}${icon('down')}</summary>
    ${entry.sources.map(({label,url}, i) => link(code === 'tr' ? label : `${i+1}. ${new URL(url).hostname.replace(/^www\./, '')}`, url)).join('')}
    ${[entry.cover, entry.scene].map(({credit,url},i) => link(`${ui.filmStill} ${i+1} · ${credit}`, url)).join('')}
  </details>`;
}

function turnPage({ui,base,entries}: Catalog, id: string) {
  const order = Array.from(entries.values());
  const index = order.findIndex(story => story.id === id);
  const prev = order[index-1];
  const next = order[index+1];
  return `<nav class="turn">
    ${prev ? `<a class="prev" href="${base}events/${prev.id}/">${icon('back')} ${e(ui.previous)}</a>` : ''}
    ${next ? `<a class="next" href="${base}events/${next.id}/">
      <img src="/events/${next.id}/cover.webp" alt="" loading="lazy">
      <span><small>${e(ui.next)}</small>${e(next.title)}</span> ${icon('next')}</a>`
      : `<a class="next" href="${e(ui.trailerUrl)}" target="_blank" rel="noopener noreferrer">${e(ui.trailer)} ${icon('external')}</a>`}
  </nav>`;
}

export function storyPage(model: Catalog, entry: Entry) {
  const {ui, base} = model;
  const {id, world, title} = entry;
  const [x,y] = entry.cover.focal ?? [50,32];
  return page(model, `events/${id}/`, title, entry.summary, `
    <article lang="${entry.lang}">
      <div class="still${entry.cover.fit ? ' poster' : ''}" style="--focal:${x}% ${y}%">
        <img src="/events/${id}/cover.webp" alt="${e(entry.coverAlt)}" fetchpriority="high">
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
        <div class="period">${e(ui.types[entry.type])} <span>·</span> ${e(entry.period)}</div>
        <div class="prose">
          ${entry.story.map((p,i) => `<p>${paragraph(model,entry,p)}</p>` + (i === 0 ?
            `<figure><img src="/events/${id}/scene.webp" alt="${e(entry.sceneAlt)}" loading="lazy">
              <figcaption>${e(entry.sceneAlt)}</figcaption></figure>` : '')).join('')}
        </div>
        ${sources(model, entry)}
        ${turnPage(model,id)}
      </div>
    </article>`);
}
