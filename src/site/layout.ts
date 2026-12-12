import { languageKey, openPreferredPage } from '../client/language.js';
import { styleVersion } from './styles.js';
import { type Catalog, locales } from '../content/catalog.js';
import { type World, worlds } from '../content/events.js';
import { escape as e } from '../text.js';
import { icon } from './icons.js';

export const brand = { lead: 'The Road to', name: 'Doomsday' };
const siteTitle = `${brand.lead} ${brand.name}`;
export const origin = 'https://doomsday.fatihguzel.dev';
const shareImage = `${origin}/og.png`;
const github = 'https://github.com/fatihguzeldev/doomsday';

export function missingPage({ code, base, ui }: Catalog) {
  return `<!doctype html>
<html lang="${code}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>404 | ${siteTitle}</title>
  <link rel="icon" href="/art/avengers.svg">
  <link rel="stylesheet" href="/fonts/fonts.css">
  <link rel="stylesheet" href="/site.css?v=${styleVersion}">
</head>
<body>
  <main class="missing">
    <img src="/art/avengers.svg" width="64" height="64" alt="Avengers">
    <h1>404</h1>
    <a class="begin" href="${base}">${icon('back')} ${e(ui.timeline)}</a>
  </main>
</body>
</html>`;
}

function header({ base, code, ui }: Catalog, route: string) {
  const sections = (Object.keys(worlds) as World[])
    .map((key) => {
      const { path, image } = worlds[key];
      return `<a href="${base}universes/${path}/" ${route === 'universes/' + path + '/' ? 'aria-current="page"' : ''}>
      <img src="/events/${image}/thumb.webp" loading="lazy" alt="">${e(ui.worlds[key])} ${icon('arrow')}</a>`;
    })
    .join('');
  return `<header class="mast">
    <div class="shell topbar">
      <a class="brand" href="${base}" aria-label="${e(ui.home)}">
        <img src="/art/avengers.svg" alt="Avengers" style="width: auto; height: clamp(38px, calc(var(--bar) - 32px), 50px)">
      </a>
      <nav class="main-nav" aria-label="${e(ui.home)}">
        <a href="${base}#timeline">${e(ui.timeline)}</a>
        <details class="world-picker">
          <summary><span>${e(ui.universes)}</span>${icon('down')}</summary>
          <div class="dropdown world-list">
            <a class="compact" href="${base}#timeline">${e(ui.timeline)} ${icon('arrow')}</a>
            ${sections}
          </div>
        </details>
      </nav>
      <div class="tools">
        <button data-music data-play="${e(ui.soundOn)}" data-pause="${e(ui.soundOff)}" data-error="${e(ui.audioError)}" class="music js-only" aria-label="${e(ui.soundOn)}" aria-pressed="false">
          <i></i><i></i><i></i><i></i><i></i>
        </button>
        <details class="languages">
          <summary aria-label="${code.toUpperCase()}, ${e(ui.language)} (${e(ui.name)})">${icon('globe')}${code.toUpperCase()}${icon('down')}</summary>
          <div class="dropdown">
            ${locales.map((lang) => `<a href="${lang.base}${route}" lang="${lang.code}" hreflang="${lang.code}" ${lang.code === code ? 'aria-current="true"' : ''}>${e(lang.ui.name)} ${lang.code === code ? icon('check') : ''}</a>`).join('')}
            <a class="translate" href="${github}/blob/main/CONTRIBUTING.md#translation" target="_blank" rel="noopener noreferrer"
              aria-label="${e(ui.translate)} (GitHub)">${e(ui.translate)} ${icon('github')}</a>
          </div>
        </details>
        <button class="js-only find" aria-label="${e(ui.search)}" aria-haspopup="dialog" data-search>${icon('search')}</button>
      </div>
    </div>
    ${route.startsWith('events/') ? '<div class="progress" aria-hidden="true"></div>' : ''}
  </header>`;
}

function search({ ui, base }: Catalog) {
  return `<dialog id="search" aria-label="${e(ui.search)}" data-index="${base}search.json">
    <div class="query">
      ${icon('search')}
      <input type="search" role="combobox" aria-label="${e(ui.search)}" aria-controls="matches" aria-expanded="false"
        aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="${e(ui.searchHint)}">
      <button type="button" data-clear hidden>${e(ui.clear)}</button>
      <button aria-label="${e(ui.close)}" data-close>${icon('close')}</button>
    </div>
    <div class="found">
      <p role="status" data-loading="${e(ui.loading)}" data-none="${e(ui.noResults)}" data-error="${e(ui.error)}" data-results="${e(ui.results)}"></p>
      <button data-retry hidden>${e(ui.retry)}</button>
      <div id="matches" role="listbox" aria-label="${e(ui.results)}"></div>
    </div>
  </dialog>`;
}

export function page(
  model: Catalog,
  route: string,
  title: string,
  description: string,
  content: string,
) {
  const { code, ui } = model;
  const headTitle = route ? e(title) + ' | ' + siteTitle : siteTitle;
  const summary = e(description);
  const canonical = origin + model.base + route;
  const { language, region } = new Intl.Locale(code).maximize();
  return `<!doctype html>
<html lang="${code}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${headTitle}</title>
  <meta name="description" content="${summary}">
  <meta name="theme-color" content="#080b0b">
  <link rel="canonical" href="${canonical}">
  <meta property="og:site_name" content="${siteTitle}">
  <meta property="og:type" content="${route.startsWith('events/') ? 'article' : 'website'}">
  <meta property="og:locale" content="${language}_${region}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${headTitle}">
  <meta property="og:description" content="${summary}">
  <meta property="og:image" content="${shareImage}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${siteTitle}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${headTitle}">
  <meta name="twitter:description" content="${summary}">
  <meta name="twitter:image" content="${shareImage}">
  <meta name="twitter:image:alt" content="${siteTitle}">
  ${locales.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${origin}${l.base}${route}">`).join('\n  ')}
  <link rel="alternate" hreflang="x-default" href="${origin}/${route}">
  ${code === 'en' ? `<script>(${openPreferredPage})(${JSON.stringify(languageKey)})</script>` : ''}
  <link rel="icon" type="image/svg+xml" href="/art/avengers.svg">
  <link rel="preload" href="/fonts/manrope-latin.woff2" as="font" type="font/woff2" crossorigin>
  ${route.startsWith('events/') ? '<link rel="preload" href="/fonts/sourceserif4-latin.woff2" as="font" type="font/woff2" crossorigin>' : ''}
  <link rel="stylesheet" href="/fonts/fonts.css">
  <link rel="stylesheet" data-site href="/site.css?v=${styleVersion}">
  <script type="module" src="/client/main.js"></script>
</head>
<body>
  <audio id="score" src="/audio/borrowed-time.m4a" loop preload="none"></audio>
  <div id="page">
    <a class="skip" href="#main">${e(ui.skip)}</a>
    ${header(model, route)}
    <main id="main" tabindex="-1">${content}<div id="preview" hidden></div></main>
    <footer class="shell">
      <div>
        <p>${e(ui.unofficial)}</p>
        <p>${e(ui.rights)}</p>
      </div>
      <a class="contribute" href="${github}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">
        ${icon('github')}
        <span>${e(ui.missing)}<strong>${e(ui.contribute)} ${icon('external')}</strong></span>
      </a>
    </footer>
    ${search(model)}
  </div>
</body>
</html>`;
}
