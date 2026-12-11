import { featured } from './timeline.mjs';

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const storyUrl = id => `/olay/${id}/`;
const title = 'Doomsday’e giden yol';
const kindLabels = { film: 'Film', dizi: 'Dizi', 'özel': 'Özel bölüm', 'kısa': 'Kısa film', sahne: 'Jenerik sahnesi', 'tanıtım': 'Resmî tanıtım' };

function layout(pageTitle, description, body, { enhanced = false, preloadHero = '' } = {}) {
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(pageTitle)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="theme-color" content="#f4f1e9">
  ${preloadHero ? `<link rel="preload" as="image" href="${escape(preloadHero)}">` : ''}
  <link rel="stylesheet" href="/fonts/fonts.css">
  <link rel="stylesheet" href="/tokens.css">
  <link rel="stylesheet" href="/site.css">
  ${enhanced ? '<script type="module" src="/timeline.js"></script>' : ''}
</head>
<body>
  <a class="skip" href="#icerik">İçeriğe geç</a>
  <header class="site-header">
    <div class="wrap topbar">
      <a href="/" class="site-name">${title}</a>
      <nav class="topnav" aria-label="Ana menü">
        <a href="/#baslangic">Çizelge</a>
        <a href="/#esik">Jenerikler</a>
      </nav>
    </div>
  </header>
  ${body}
  <footer class="site-footer">
    <div class="wrap footer-inner">
      <span>${title} <small>Bağımsız Marvel okuma rehberi</small></span>
      <a href="https://www.disney.com.tr/filmler/avengers-doomsday">Resmî film sayfası <span aria-hidden="true">↗</span></a>
    </div>
  </footer>
</body>
</html>`;
}

function thumb(still, { hero = false, decorative = false } = {}) {
  if (!still) return '';
  return `<img src="${escape(still.src)}" alt="${decorative ? '' : escape(still.alt)}" ${hero ? 'fetchpriority="high"' : decorative ? 'loading="lazy" decoding="async"' : 'decoding="async"'}>`;
}

function card(entry, still) {
  const image = featured.has(entry.id) && still;
  return `<li id="olay-${entry.id}" class="event${image ? ' event-featured' : ''}">
    <a data-entry="${entry.id}" href="${storyUrl(entry.id)}" class="event-link">
      ${image ? `<div class="event-image">${thumb(still, { decorative: true })}</div>` : ''}
      <div class="event-copy">
        <div class="event-meta"><span>${escape(entry.period)}</span><span>${kindLabels[entry.kind] || escape(entry.kind)}</span></div>
        <h4>${escape(entry.title)}</h4>
        ${image ? `<p>${escape(entry.summary)}</p>` : ''}
        <span class="event-arrow" aria-hidden="true">↗</span>
      </div>
    </a>
  </li>`;
}

function chapterView(chapter, model) {
  return `<section class="chapter wrap" id="${chapter.id}" aria-labelledby="baslik-${chapter.id}">
    <header class="chapter-head">
      <h2 id="baslik-${chapter.id}">${escape(chapter.title)}</h2>
      <p>${escape(chapter.intro)}</p>
    </header>
    ${Object.keys(chapter.lanes).length > 1 ? `<div class="track-jumps">
      ${Object.keys(chapter.lanes).map(lane => `<a class="lane-${lane}" href="#${chapter.id}-${lane}">${model.lanes[lane].title} <span aria-hidden="true">↓</span></a>`).join('')}
    </div>` : ''}
    <div class="lanes${Object.keys(chapter.lanes).length === 1 ? ' single-lane' : ''}">
    ${Object.entries(chapter.lanes).map(([lane, ids]) => `
      <section class="lane lane-${lane}" aria-labelledby="baslik-${chapter.id} ${chapter.id}-${lane}">
        <header class="lane-head">
          <h3 id="${chapter.id}-${lane}">${model.lanes[lane].title}</h3>
          <span>${model.lanes[lane].world}</span>
        </header>
        <ol class="lane-events">${ids.map(id => card(model.stories.get(id), model.stills[id])).join('')}</ol>
      </section>`).join('')}
    </div>
  </section>`;
}

function article(entry, model, { modal = false } = {}) {
  const { lane } = model.placement.get(entry.id);
  const still = model.stills[entry.id];
  const headingId = modal ? 'story-dialog-title' : 'story-title';
  const headingTag = modal ? 'h2' : 'h1';
  return `<article class="story lane-${lane}" aria-labelledby="${headingId}">
    <header class="story-heading">
      <${headingTag} id="${headingId}" class="story-title">${escape(entry.title)}</${headingTag}>
      <p class="story-label">${escape(model.lanes[lane].title)} <span>${escape(entry.period)}</span> <span>${kindLabels[entry.kind] || escape(entry.kind)}</span></p>
      <p class="story-deck">${escape(entry.summary)}</p>
    </header>
    ${still ? `<figure class="story-picture">
      ${thumb(still)}
      <figcaption><a href="${escape(still.url)}">${escape(still.credit)} görseli <span aria-hidden="true">↗</span></a></figcaption>
    </figure>` : ''}
    <div class="story-body">${entry.story.map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}</div>
    ${entry.related.length ? `<section class="related">
      <h2>Bağlandığı olaylar</h2>
      <ul>${entry.related.map(id => `<li><a data-entry="${id}" href="${storyUrl(id)}">${escape(model.stories.get(id).title)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>
    </section>` : ''}
    ${entry.sources.length ? `<section class="sources">
      <h2>Kaynaklar</h2>
      <ul>${entry.sources.map(source => `<li><a href="${escape(source.url)}">${escape(source.label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>
    </section>` : ''}
  </article>`;
}

export function homePage(model) {
  const still = model.stills.hero;
  return layout(title, 'Marvel’ın ana evrenini, Fox X-Men’i, TVA’yı ve Fantastic Four’u Avengers: Doomsday’e bağlayan Türkçe olay çizelgesi.', `
  <main id="icerik">
    <section class="hero" aria-labelledby="hero-title">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <h1 id="hero-title"><span>Doomsday’e</span> <span>giden yol.</span></h1>
          <p>Avengers’ın kuruluşundan evrenlerin çarpışmasına. Marvel hikâyesini olay sırasıyla takip et.</p>
          <a class="hero-cta" href="#baslangic">Hikâyeye başla <span aria-hidden="true">↓</span></a>
        </div>
        <figure class="hero-frame">
          <div class="hero-image">${thumb(still, { hero: true })}</div>
          <figcaption><a href="${escape(still.url)}">Avengers: Doomsday görseli <span aria-hidden="true">↗</span></a></figcaption>
        </figure>
      </div>
      <div class="wrap hero-bottom">
        <span>Türkiye vizyonu <time datetime="2026-12-18">18 Aralık 2026</time></span>
        <span>Spoiler içerir</span>
      </div>
    </section>
    <nav class="chapter-index" aria-label="Bölümler">
      <div class="wrap index-inner">
        <strong>Bölümler</strong>
        <ul>${model.chapters.map(chapter => `<li><a href="#${chapter.id}">${escape(chapter.title)}</a></li>`).join('')}</ul>
      </div>
    </nav>
    ${model.chapters.map(chapter => chapterView(chapter, model)).join('')}
  </main>
  <dialog class="reading-dialog" aria-labelledby="story-dialog-title">
    <div class="dialog-bar">
      <a class="standalone" href="/">Ayrı sayfada aç <span aria-hidden="true">↗</span></a>
      <button class="close-dialog" type="button" aria-label="Olayı kapat">Kapat <span aria-hidden="true">×</span></button>
    </div>
    <div data-reading></div>
  </dialog>
  ${Array.from(model.stories.values(), entry => `<template id="metin-${entry.id}">${article(entry, model, { modal: true })}</template>`).join('')}`,
  { enhanced: true, preloadHero: still.src });
}

export function storyPage(entry, model) {
  return layout(`${entry.title} | ${title}`, entry.summary, `<main id="icerik" class="wrap story-page">
    <a class="back-link" href="/#olay-${entry.id}"><span aria-hidden="true">←</span> Zaman çizelgesine dön</a>
    ${article(entry, model)}
  </main>`);
}
