import { readingLine } from './reading.js';

function selectedTopic() {
  return document.querySelector<HTMLButtonElement>('[data-connection][aria-selected="true"]');
}

export function snapshot() {
  return {
    y: scrollY,
    expanded: Boolean(document.querySelector('main details[open]')),
    connection: selectedTopic()?.dataset.connection,
  };
}

export type Position = Partial<ReturnType<typeof snapshot>> & { query?: string; focus?: string };
export type TimelineOrigin = ReturnType<typeof snapshot> & {
  route: string;
  focus?: string;
  offset?: number;
};

function route(doc: Document) {
  return doc.querySelector<HTMLLinkElement>('link[hreflang="x-default"]')!.getAttribute('href')!;
}

// This belongs to the reading journey. Carry it through Next, Previous and translations.
export function timelineOrigin(link: HTMLAnchorElement): TimelineOrigin | undefined {
  const list = document.getElementById('timeline');
  if (!list || list.getBoundingClientRect().top >= innerHeight) return;
  const row =
    link.closest('li') ??
    [...list.querySelectorAll('li')].find(
      (item) => item.getBoundingClientRect().bottom > innerHeight / 2,
    );
  return {
    route: route(document),
    ...snapshot(),
    focus: row?.id,
    offset: row?.getBoundingClientRect().top,
  };
}

export function returningToTimeline(doc: Document, url: URL, origin?: TimelineOrigin) {
  return origin &&
    (url.hash === '#timeline' || url.hash.startsWith('#event-')) &&
    route(doc) === origin.route
    ? origin
    : undefined;
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function place(url: URL, restore: Position, smooth: boolean, offset?: number) {
  const row = restore.focus ? document.getElementById(restore.focus) : null;
  const target = document.getElementById(url.hash.slice(1));
  const behavior = smooth && !reduced.matches ? 'smooth' : 'instant';
  if (row && offset !== undefined)
    scrollBy({ top: row.getBoundingClientRect().top - offset, behavior: 'instant' });
  else if (restore.y !== undefined) scrollTo({ top: restore.y, behavior });
  else if (target) target.scrollIntoView({ behavior });
  else scrollTo({ top: 0, behavior });

  // A later tab choice can hide the link recorded on the first visit.
  const focus = row?.closest('.moment-pair:not([data-active])') ? selectedTopic() : (row ?? target);
  const destination = focus?.matches('li') ? focus.querySelector('a') : focus;
  if (destination && !destination.matches('a, [tabindex]')) destination.tabIndex = -1;
  (destination ?? document.querySelector('main'))?.focus({ preventScroll: true });
}

// A translation can change line lengths. Align the same paragraph or timeline row.
export function readingPosition() {
  const items = document.querySelectorAll('.prose > *, #connections, .lane li');
  const bottom = document.documentElement.scrollHeight - innerHeight - scrollY;
  const prose = document.querySelector('.prose');
  if (bottom <= 1) return { bottom };
  const line = prose ? readingLine() : innerHeight / 2;
  for (const [index, item] of items.entries()) {
    const { top, bottom } = item.getBoundingClientRect();
    if (bottom > line && top < innerHeight) {
      return {
        selector: item.id ? '#' + item.id : '.prose > :nth-child(' + (index + 1) + ')',
        top,
      };
    }
  }
  if (prose && prose.getBoundingClientRect().bottom <= line) return { bottom };
  return { y: scrollY };
}

export function translatedPosition(saved?: ReturnType<typeof readingPosition>): Position {
  if (saved?.selector) {
    const anchor = document.querySelector(saved.selector);
    if (anchor) return { y: scrollY + anchor.getBoundingClientRect().top - saved.top };
  }
  if (saved?.bottom !== undefined)
    return { y: document.documentElement.scrollHeight - innerHeight - saved.bottom };
  return { y: saved?.y ?? 0 };
}
