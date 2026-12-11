import { icon } from './icons.mjs';

const esc = text => String(text).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const permalink = id => `/olay/${id}/`;
const number = n => String(n).padStart(2, '0');
const title = 'Doomsday’e Giden Yol';
const trailer = 'https://www.youtube.com/watch?v=3Eid8TbO6gQ';
const kind = { film: 'Film', dizi: 'Dizi', özel: 'Özel bölüm', kısa: 'Kısa film', sahne: 'Jenerik sahnesi', tanıtım: 'Resmî tanıtım' };
const brand = '<a class="brand" href="/" aria-label="Nexus ana sayfa"><img src="/nexus.svg" alt="" width="40" height="44">NEXUS</a>';

function tools() {
  return `<div class="tools interactive">
    <button class="icon" data-open="search" aria-label="Ara">${icon('search')}</button>
    <button class="icon" data-open="saved" aria-label="Kaydettiklerim">${icon('bookmark')}</button>
    <button class="sound" aria-label="Ses kapalı" aria-pressed="false"><span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span>Ses kapalı</span></button>
    <button class="icon mobile" data-open="menu" aria-label="Menü">${icon('menu')}</button>
  </div>`;
}

function nav() {
  return `<a href="/#cizgi">Zaman çizgisi</a>
  <button class="interactive" data-open="worlds">Evrenler ${icon('chevron')}</button>
  <a href="/#jenerik">Jenerik sonrası</a>`;
}

function shell(model, heading, description, content) {
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(heading)} | Nexus</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#080d0b">
  <style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto } }</style>
  <link rel="icon" href="/nexus.svg">
  <link rel="preload" href="/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/fonts/fonts.css">
  <link rel="stylesheet" href="/site.css">
  <script type="module" src="/atlas.js"></script>
</head>
<body>
  <a class="skip" href="#icerik">İçeriğe geç</a>
  <header class="mast"><div class="container bar">
    ${brand}
    <nav aria-label="Ana menü">${nav()}</nav>
    ${tools()}
  </div></header>
  <main id="icerik">${content}</main>
  ${footer(model)}
  ${library(model)}
</body>
</html>`;
}

function cover({ chapters, stills }) {
  return `<section class="cover" aria-label="Doomsday’e Giden Yol">
    <div class="poster"><img src="${stills.hero.src}" alt="${esc(stills.hero.alt)}" fetchpriority="high"></div>
    <div class="container intro">
      <h1><span>Doomsday’e</span> <span>Giden Yol</span></h1>
      <p>Avengers, X-Men ve Fantastic Four’un yollarını birleştiren olayları zaman çizgisinde keşfet.</p>
      <div class="actions">
        <a class="primary" href="#baslangic">Hikâyeye başla ${icon('down')}</a>
        <a class="watch" href="${trailer}" target="_blank" rel="noopener">${icon('play')} Fragmanı izle</a>
      </div>
    </div>
    <nav class="reel" id="cizgi" aria-label="Bölümler">
      <ol class="container">
      ${chapters.map((chapter, i) => `<li><a class="reel-link"${i === 0 ? ' aria-current="step"' : ''} href="#${chapter.id}">
        <span class="node" aria-hidden="true"></span>
        <span class="frame">
          <img src="/chapters/${i+1}.webp" alt="">
          <span class="caption"><span>${number(i+1)}</span>${chapter.title}</span>
        </span>
      </a></li>`).join('')}
      </ol>
    </nav>
    <div class="premiere container">
      <time datetime="2026-12-18">${icon('calendar')} 18 Aralık 2026’da sinemalarda</time>
      <span>${icon('spoiler')} Spoiler içerir</span>
    </div>
  </section>`;
}

function footer({ stills, covers }) {
  return `<footer class="container credits">
    <div>${brand}<p>Bağımsız bir Marvel okuma rehberi.</p></div>
    <div>
      <details><summary>Kapak görselleri</summary>
        <a href="${esc(stills.hero.url)}">Doctor Doom afişi ${icon('external')}</a>
        ${covers.map(cover => `<a href="${esc(cover.source)}">${esc(cover.name)} ${icon('external')}</a>`).join('')}
      </details>
      <a href="https://www.disney.com.tr/filmler/avengers-doomsday">Avengers: Doomsday ${icon('external')}</a>
    </div>
  </footer>`;
}

function photo(model, id, priority = false) {
  const { src, alt } = model.stills[id];
  return `<img src="${esc(src)}" alt="${priority ? esc(alt) : ''}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

function saveButton(entry) {
  return `<button class="icon interactive" data-save="${entry.id}" aria-label="${esc(entry.title)} için yer imi" aria-pressed="false">${icon('bookmark')}</button>`;
}

function eventRow(id, model) {
  const entry = model.stories.get(id);
  const [target, prompt] = model.threads[id] ?? [];
  return `<li class="moment" id="olay-${id}">
    <a class="open-event" href="${permalink(id)}">
      <div class="scene" style="view-transition-name: scene-${id}">${photo(model, id)}</div>
      <div class="blurb">
        <span class="date">${esc(entry.period)}</span>
        <h4>${esc(entry.title)}</h4>
        <p>${esc(entry.summary)}</p>
      </div>
    </a>
    ${saveButton(entry)}
    ${target ? `<a class="thread ${model.placement.get(target).lane}" href="#olay-${target}">
      <span>${esc(prompt)} <strong>${esc(model.stories.get(target).title)}</strong></span>
      ${icon('down')}</a>` : ''}
  </li>`;
}

function chapterView(chapter, i, model) {
  const tracks = Object.entries(chapter.lanes);
  const { id, title, intro } = chapter;
  const previous = model.chapters[i-1];
  const next = model.chapters[i+1];
  return `<section class="chapter container" id="${id}" aria-labelledby="title-${id}">
    <div class="guide">
    <div class="chapter-lead">
      <header>
        <img loading="lazy" src="/chapters/${i+1}.webp" alt="">
        <h2 id="title-${id}">${title}</h2>
      </header>
      <p>${esc(intro)}</p>
      <nav aria-label="${title} hatları" class="tracks">
        ${tracks.map(([lane, ids]) => `<a href="#${id}-${lane}" class="${lane}">${esc(model.lanes[lane].title)}<span>${ids.length} olay</span>${icon('down')}</a>`).join('')}
      </nav>
    </div>
    <nav class="steps" aria-label="${title} bölüm geçişleri">
      <a class="icon" href="#${previous?.id ?? 'cizgi'}" aria-label="${previous?.title ?? 'Bölümlere dön'}">${icon('back')}</a>
      <button class="interactive" data-open="chapters">${icon('list')}<span>Bölüm ${number(i+1)}</span> <b>${title}</b></button>
      <a class="icon" href="#${next?.id ?? 'cizgi'}" aria-label="${next?.title ?? 'Bölümlere dön'}">${icon(next ? 'next' : 'up')}</a>
    </nav>
    </div>
    <div class="events">
      ${tracks.map(([lane, ids]) => `<section class="track ${lane}" aria-labelledby="title-${id} ${id}-${lane}">
        <div class="track-head"><h3 id="${id}-${lane}">${model.lanes[lane].title}</h3><span>${model.lanes[lane].world}</span></div>
        ${id === 'esik' && lane === 'earth' ? '<h4 class="stingers" id="jenerik">Jenerik sonrası</h4>' : ''}
        <ol>${ids.map(eventId => eventRow(eventId, model)).join('')}</ol>
      </section>`).join('')}
    </div>
  </section>`;
}

export function homePage(model) {
  const sections = model.chapters.map((chapter, i) => chapterView(chapter, i, model));
  return shell(model, title, 'Avengers, X-Men, TVA ve Fantastic Four’u Doomsday’e bağlayan olaylar.', cover(model) + sections.join(''));
}

function storyLink(model, id, label) {
  return `<a class="related-link" href="${permalink(id)}">
    ${photo(model, id)}
    <span><small>${esc(label)}</small>${esc(model.stories.get(id).title)}</span>
    ${icon('next')}
  </a>`;
}

export function storyPage(entry, model) {
  const { id, summary, story, sources, related } = entry;
  const { chapter, lane } = model.placement.get(id);
  const still = model.stills[id];
  const film = entry.title.split(' · ')[0];
  const index = model.order.indexOf(id);
  const next = model.order[index+1];
  const previous = model.order[index-1];
  return shell(model, entry.title, summary, `<article class="reader ${lane}" data-story="${id}">
    <div class="container reader-bar">
      <a class="return" href="/#olay-${id}">${icon('back')} Zaman çizgisi</a>
      <span>${chapter.title} <b>${number(index + 1)} / ${model.order.length}</b></span>
      <div class="interactive">
        <button class="icon" data-share aria-label="Bağlantıyı kopyala">${icon('share')}</button>
        <span role="status" class="share-result"></span>
        ${saveButton(entry)}
      </div>
    </div>
    <div class="container spread">
      <figure>
        <div class="still" style="view-transition-name: scene-${id}">${photo(model, id, true)}</div>
        <figcaption><a href="${esc(still.url)}">${esc(still.credit)} ${icon('external')}</a></figcaption>
      </figure>
      <div class="reading">
        <div class="context"><a href="/#${chapter.id}-${lane}">${model.lanes[lane].title}</a><span>${kind[entry.kind]}</span>${entry.period === model.lanes[lane].title ? '' : `<span>${esc(entry.period)}</span>`}</div>
        <h1><span lang="en">${esc(film)}</span>${esc(entry.title.slice(film.length))}</h1>
        <p class="summary">${esc(summary)}</p>
        <div class="prose">${story.map(p => `<p>${esc(p)}</p>`).join('')}</div>
        <details>
          <summary>Kaynaklar</summary>
          ${sources.map(source => `<a href="${esc(source.url)}">${esc(source.label)} ${icon('external')}</a>`).join('')}
        </details>
        ${related.length ? `<section class="related"><h2>Bağlantılı olaylar</h2>
          ${related.map(link => storyLink(model, link, model.lanes[model.placement.get(link).lane].title)).join('')}
        </section>` : ''}
        <nav class="pager" aria-label="Okuma sırası">
          <a class="icon" aria-label="${previous ? esc(model.stories.get(previous).title) : 'Bölümler'}" href="${previous ? permalink(previous) : '/#cizgi'}">${icon('back')}</a>
          ${next ? storyLink(model, next, 'Sıradaki olay') : `<a href="/#cizgi">Bölümlere dön ${icon('list')}</a>`}
        </nav>
      </div>
    </div>
  </article>`);
}

function library(model) {
  const pictures = { earth: 'avengers', fox: 'deadpool-wolverine', tva: 'loki-2', fantastic: 'first-steps' };
  return `<dialog id="library" aria-labelledby="panel-title">
    <div class="panel">
      <header>
        <button class="icon" data-open="worlds" hidden aria-label="Evrenlere dön">${icon('back')}</button>
        <h2 id="panel-title"></h2>
        <button class="icon dismiss" aria-label="Kapat">${icon('close')}</button>
      </header>
      <nav data-panel="menu" hidden>
        ${nav()}
        <button data-open="chapters">Bölümler ${icon('list')}</button>
      </nav>
      <nav data-panel="worlds" hidden>
        ${Object.entries(model.lanes).map(([key, lane]) => `<button data-open="${key}" class="${key}">
          ${photo(model, pictures[key])}<span>${lane.title}<small>${lane.world}</small></span>${icon('next')}
        </button>`).join('')}
      </nav>
      <nav data-panel="chapters" hidden>
        ${model.chapters.map(({ id, title, lanes }, i) => `<a href="/#${id}"><img src="/chapters/${i+1}.webp" alt="">
          <span>${number(i+1)} &nbsp; ${title}<small>${Object.values(lanes).flat().length} olay</small></span>${icon('next')}
        </a>`).join('')}
      </nav>
      <label data-panel="search" hidden>${icon('search')}<input type="search" autocomplete="off" aria-label="Ara" placeholder="Yapım, karakter veya olay ara"></label>
      <p class="status" role="status"></p>
      <div class="hits"></div>
      <template id="hit">
        <a class="related-link">
          <span><small></small><strong></strong></span>
          ${icon('next')}
        </a>
      </template>
    </div>
  </dialog>`;
}
