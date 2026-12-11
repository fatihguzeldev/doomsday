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
    <button class="sound" aria-label="Ortam sesi" aria-pressed="false"><span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span>Ses kapalı</span></button>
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
</body>
</html>`;
}

function cover({ chapters, stills }) {
  return `<section class="cover" aria-label="Doomsday">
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
  </section>`;
}

export function homePage(model) {
  return shell(model, title, 'Avengers, X-Men, TVA ve Fantastic Four’u Doomsday’e bağlayan olaylar.', cover(model));
}

export function storyPage(entry, model) {
  return shell(model, entry.title, entry.summary, '');
}
