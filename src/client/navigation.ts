import { restoreConnection } from './connections.js';
import { rememberLanguage } from './language.js';
import {
  type Position,
  type TimelineOrigin,
  place,
  readingPosition,
  returningToTimeline,
  snapshot,
  timelineOrigin,
  translatedPosition,
} from './position.js';

type Visit = Position & { entry: number; origin?: TimelineOrigin };

// Decode the first visible art offscreen. A slow image must never hold up the reader.
async function prepare(page: HTMLElement, focus?: string) {
  const row = focus ? page.querySelector('#' + CSS.escape(focus)) : null;
  const images = row
    ? [row.previousElementSibling, row, row.nextElementSibling].map((item) =>
        item?.querySelector('img'),
      )
    : [...page.querySelectorAll<HTMLImageElement>('img[fetchpriority="high"]')];
  const decoded = images.map((image) => {
    if (!image) return;
    image.loading = 'eager';
    return image.decode();
  });
  await Promise.race([
    Promise.allSettled(decoded),
    new Promise((resolve) => setTimeout(resolve, page.querySelector('.still') ? 200 : 400)),
  ]);
}

function replacePage(doc: Document, page: HTMLElement) {
  const style = document.querySelector<HTMLLinkElement>('link[data-site]')!;
  const nextStyle = doc.querySelector<HTMLLinkElement>('link[data-site]')!;
  if (style.href !== nextStyle.href) style.href = nextStyle.href;
  document.documentElement.lang = doc.documentElement.lang;
  document.title = doc.title;
  const metadata =
    'meta[name=description], meta[property^="og:"], meta[name^="twitter:"], link[rel=canonical], link[hreflang], script[type="application/ld+json"]';
  for (const meta of document.head.querySelectorAll(metadata)) meta.remove();
  document.head.append(...doc.head.querySelectorAll(metadata));
  document.getElementById('page')!.replaceWith(page);
}

export function navigate(setup: () => void) {
  history.scrollRestoration = 'manual';
  const positions = new Map<number, ReturnType<typeof snapshot>>();
  let active: Visit = history.state ?? { entry: 0 };
  let latest = active.entry;
  let rendered = location.pathname;
  let pending: AbortController | undefined;
  history.replaceState(active, '');
  if (location.hash.startsWith('#pair-')) {
    restoreConnection();
    place(new URL(location.href), {}, false);
  }

  async function visit(url: URL, restore?: Visit, language = false) {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    try {
      let incoming: Document | undefined;
      let page: HTMLElement | undefined;
      let origin: TimelineOrigin | undefined;
      if (url.pathname !== rendered) {
        const response = await fetch(url, { signal: request.signal });
        if (!response.ok) throw new Error('Navigation failed');
        incoming = new DOMParser().parseFromString(await response.text(), 'text/html');
        const content = incoming.getElementById('page');
        if (!content) throw new Error('Unknown page');
        if (!restore) origin = returningToTimeline(incoming, url, active.origin);
        if (origin) url.hash = '';
        page = document.adoptNode(content);
        await prepare(page, origin?.focus ?? restore?.focus ?? url.hash.slice(1));
        if (request.signal.aborted) return;
      }

      // Nothing below yields: commit the URL, DOM, scroll and header in one paint.
      const translated = language && scrollY > 0 ? readingPosition() : undefined;
      // Opening a guide or glossary changes the height above the saved scroll position.
      const expanded = language ? active.expanded : (restore ?? origin)?.expanded;
      if (expanded !== undefined) {
        const details = (page ?? document).querySelector<HTMLDetailsElement>('main details');
        if (details) details.open = expanded;
      }
      const connection = language ? active.connection : restore?.connection;
      if (restore) active = restore;
      else if (url.href !== location.href) {
        active = { entry: ++latest, origin: active.origin };
        history.pushState(active, '', url);
      }
      if (incoming && page) {
        replacePage(incoming, page);
        rendered = url.pathname;
      }
      restoreConnection(connection);
      const destination = language ? translatedPosition(translated) : (restore ?? origin ?? {});
      const smooth = !incoming && !restore && !language;
      place(url, destination, smooth, origin?.offset);
      if (incoming) setup();
      if (restore?.query !== undefined) {
        const input = document.querySelector<HTMLInputElement>('#search input')!;
        input.value = restore.query;
        document.querySelector<HTMLButtonElement>('[data-search]')!.click();
        input.dispatchEvent(new Event('input'));
      }
    } catch {
      if (!request.signal.aborted) location.assign(url.href);
    }
  }

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button ||
      event.metaKey ||
      event.shiftKey ||
      event.ctrlKey ||
      event.altKey
    )
      return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (
      !link ||
      link.target ||
      link.hasAttribute('download') ||
      link.origin !== location.origin ||
      !link.pathname.endsWith('/')
    )
      return;
    event.preventDefault();
    const url = new URL(link.href);
    const language = link.hasAttribute('hreflang');
    if (language) {
      url.hash = location.hash;
      url.search = location.search;
      rememberLanguage(link.hreflang);
    }
    // Back changes history immediately. A click on the outgoing DOM must not overwrite its destination.
    const current: Visit = history.state;
    if (current?.entry === active.entry) {
      const query =
        url.href !== location.href && link.matches('.match')
          ? document.querySelector<HTMLInputElement>('#search input')!.value
          : undefined;
      const focus = link.closest('li, .moment')?.id;
      const origin = document.getElementById('timeline') ? timelineOrigin(link) : active.origin;
      active = { entry: active.entry, ...snapshot(), query, focus, origin };
      positions.delete(active.entry);
      history.replaceState(active, '');
    } else if (current && url.href === location.href) {
      void visit(url, { ...current, ...positions.get(current.entry) });
      return;
    }
    void visit(url, undefined, language);
  });

  window.addEventListener('popstate', (event) => {
    // popstate can run before the scroll event from the outgoing page.
    positions.set(active.entry, snapshot());
    const state: Visit = event.state ?? { entry: ++latest };
    latest = Math.max(latest, state.entry);
    void visit(new URL(location.href), { ...state, ...positions.get(state.entry) });
  });
}
