import type { Catalog, Entry } from '../content/catalog.js';
import { chapters, type World, worlds } from '../content/events.js';
import { page } from './layout.js';
import { brand } from './metadata.js';
import { icon } from './icons.js';
import { srcset } from './images.js';
import { escape as e, plainText, segments } from '../text.js';

const number = (value: number) => String(value + 1).padStart(2, '0');

export function cover({ ui, base, entries }: Catalog) {
  return `<section class="hero">
    <div class="sky">
      <picture>
        <source media="(max-width: 460px)" srcset="/art/doom-phone.webp">
        <img src="/art/doom.webp" srcset="/art/doom-small.webp 1500w, /art/doom.webp 2560w"
          sizes="(max-width: 900px) 1450px, max(107vw, min(160svh, 1910px))" alt="${e(ui.heroAlt)}" fetchpriority="high">
      </picture>
    </div>
    <div class="intro">
      <h1 lang="en" translate="no">
        <span class="lead">${brand.lead}</span>
        <img class="headline" src="/art/doomsday.webp" width="2198" height="170" alt="${brand.name}"
          srcset="/art/doomsday-small.webp 1200w, /art/doomsday.webp 2198w"
          sizes="(max-width: 900px) 90vw, min(72vw, 108svh, 1200px)" fetchpriority="high">
      </h1>
      <div class="hero-clock"></div>
      <a class="begin" href="${base}events/${entries.keys().next().value}/">${e(ui.start)} ${icon('next')}</a>
      <a class="resume" hidden>${e(ui.resume)} ${icon('next')} <strong></strong></a>
    </div>
    <nav class="reel" aria-label="${e(ui.chapters)}">
      <div class="shell slides">
        ${chapters
          .map(
            (c, i) => `<a href="#${c.id}">
          <img src="/art/chapters/${i + 1}.webp" alt="" loading="lazy" decoding="async"
            srcset="/art/chapters/${i + 1}-small.webp 260w, /art/chapters/${i + 1}.webp 480w"
            sizes="auto, (max-width: 900px) 200px, min(14vw, 250px)">
          <span class="chapter-number">${number(i)}</span>
          <span class="chapter-name">${e(ui.chapterTitles[c.id])}</span>
        </a>`,
          )
          .join('')}
      </div>
    </nav>
  </section>`;
}

function row(model: Catalog, entry: Entry) {
  return `<li id="event-${entry.id}">
    <a href="${model.base}events/${entry.id}/" class="event" lang="${entry.lang}">
      <img class="${entry.cover.fit ?? ''}" loading="lazy" decoding="async" src="/events/${entry.id}/thumb.webp"
        srcset="${srcset(`events/${entry.id}/cover.webp`, 'thumbnails')}"
        sizes="(max-width: 680px) 38vw, clamp(146px, 17vw, 230px)" alt="">
      <span><small>${e(entry.period)}</small><strong>${e(entry.title)}</strong></span>
      ${icon('arrow')}
    </a>
  </li>`;
}

function readingGuide(model: Catalog, guide: Catalog['ui']['readingGuide']['all']) {
  const answer = segments(guide.answer).map(({ text, target }) => {
    if (!target) return e(text);
    if (!model.entries.has(target)) throw new Error(`Unknown guide link: ${target}`);
    return `<a class="reference" href="${model.base}events/${target}/">${e(text)}</a>`;
  });
  return `<details class="reading-guide">
    <summary>${e(guide.question)} ${icon('down')}</summary>
    <p>${answer.join('')}</p>
  </details>`;
}

export function timeline(model: Catalog, filter?: World) {
  const { ui, base, entries } = model;
  const guide = ui.readingGuide[filter ?? 'all'];
  const title = filter ? ui.worlds[filter] : ui.timeline;
  const route = filter ? 'universes/' + worlds[filter].path + '/' : '';
  const sections = chapters.flatMap((chapter, i) => {
    const tracks = (Object.keys(chapter.tracks) as World[]).filter(
      (key) => !filter || key === filter,
    );
    if (!tracks.length) return [];
    const label = ui.chapterTitles[chapter.id];
    return [
      {
        id: chapter.id,
        label,
        index: number(i),
        html: `<section class="era" id="${chapter.id}" aria-labelledby="heading-${chapter.id}">
        <h2 id="heading-${chapter.id}"><span>${number(i)}</span>${e(label)}</h2>
        ${tracks
          .map(
            (key) => `<div class="lane ${key}">
          <h3><a href="${base}universes/${worlds[key].path}/">${e(ui.worlds[key])}</a></h3>
          <ol>${chapter.tracks[key]!.map((id) => row(model, entries.get(id)!)).join('')}</ol>
        </div>`,
          )
          .join('')}
      </section>`,
      },
    ];
  });
  const heading = filter ? 'h1' : 'h2';
  return page(
    model,
    route,
    {
      title: guide.title,
      description: filter ? plainText(guide.answer) : ui.description,
      world: filter,
    },
    `
    ${filter ? '' : cover(model)}
    <div class="shell timeline" id="timeline">
      <aside>
        <${heading}>${e(title)}</${heading}>
        <nav aria-label="${e(title)}">
          ${sections.map((c) => `<a href="#${c.id}"><span>${c.index}</span>${e(c.label)}</a>`).join('')}
        </nav>
        ${
          filter
            ? `<a href="${base}#timeline" class="all">${icon('back')} ${e(ui.all)}</a>`
            : `<small class="spoilers">${icon('eye')} ${e(ui.spoilers)}</small>`
        }
      </aside>
      <div class="flow">
        ${readingGuide(model, guide)}
        ${sections.map((c) => c.html).join('')}
      </div>
    </div>`,
  );
}
