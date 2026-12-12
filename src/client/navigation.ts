import { readingLine } from './reading.js';

type Position = { y?: number; query?: string; focus?: string };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let rendered = location.pathname;
let pending: AbortController | undefined;

function place(url: URL, restore: Position, smooth: boolean) {
  const target = document.getElementById(url.hash.slice(1));
  const behavior = smooth && !reduced.matches ? 'smooth' : 'instant';
  if (restore.y !== undefined) scrollTo({ top: restore.y, behavior });
  else if (target) target.scrollIntoView({ behavior });
  else scrollTo({ top: 0, behavior });

  const focus = restore.focus ? document.getElementById(restore.focus) : target;
  const destination = focus?.matches('li') ? focus.querySelector('a') : focus;
  if (destination && !destination.matches('a, [tabindex]')) destination.tabIndex = -1;
  (destination ?? document.querySelector('main'))?.focus({ preventScroll: true });
  if (restore.query !== undefined) {
    const input = document.querySelector<HTMLInputElement>('#search input')!;
    input.value = restore.query;
    document.querySelector<HTMLButtonElement>('[data-search]')!.click();
    input.dispatchEvent(new Event('input'));
  }
}

// A translation can change line lengths. Align the same paragraph or timeline row.
function readingPosition() {
  const items = document.querySelectorAll('.prose > *, .lane li');
  const bottom = document.documentElement.scrollHeight - innerHeight - scrollY;
  const prose = document.querySelector('.prose');
  if (bottom <= 1 && prose) return { bottom };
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
}

// Keep real links for external navigation, opening new tabs, and browsers without JS.
export function navigate(setup: () => void) {
  history.scrollRestoration = 'manual';
  // Track the active entry, not just the URL. Back/Forward can leave a page without a click.
  const positions = new Map<number, number>();
  let entry = 0;
  let latest = 0;
  history.replaceState({ entry }, '');
  window.addEventListener('scroll', () => positions.set(entry, scrollY), { passive: true });

  async function visit(url: URL, restore?: Position, language = false) {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    const current = url.pathname === rendered;
    let incoming: Document | undefined;
    try {
      if (!current) {
        const response = await fetch(url, { signal: request.signal });
        if (!response.ok) throw new Error('Navigation failed');
        incoming = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (!incoming.getElementById('page')) throw new Error('Unknown page');
      }

      const swap = () => {
        if (request.signal.aborted) return;
        if (!restore && url.href !== location.href) {
          entry = ++latest;
          history.pushState({ entry }, '', url);
        }
        const translated = language && scrollY > 0 ? readingPosition() : undefined;
        if (incoming) {
          const style = document.querySelector<HTMLLinkElement>('link[data-site]');
          const nextStyle = incoming.querySelector<HTMLLinkElement>('link[data-site]');
          if (style && nextStyle && style.href !== nextStyle.href) style.href = nextStyle.href;
          document.documentElement.lang = incoming.documentElement.lang;
          document.title = incoming.title;
          for (const meta of document.head.querySelectorAll(
            'meta[name=description], link[hreflang]',
          ))
            meta.remove();
          document.head.append(
            ...incoming.head.querySelectorAll('meta[name=description], link[hreflang]'),
          );
          document.getElementById('page')!.replaceWith(incoming.getElementById('page')!);
          rendered = url.pathname;
          setup();
        }
        let destination = restore;
        if (translated?.selector) {
          const anchor = document.querySelector(translated.selector);
          if (anchor)
            destination = { y: scrollY + anchor.getBoundingClientRect().top - translated.top };
        } else if (translated?.bottom !== undefined) {
          destination = {
            y: document.documentElement.scrollHeight - innerHeight - translated.bottom,
          };
        }
        place(url, destination ?? {}, current && !restore);
      };
      if (!current && document.startViewTransition && !reduced.matches) {
        await document.startViewTransition(swap).updateCallbackDone;
      } else swap();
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
    if (language) url.hash = location.hash;
    const query = link.matches('.match')
      ? document.querySelector<HTMLInputElement>('#search input')!.value
      : undefined;
    const focus = link.closest('li')?.id;
    history.replaceState({ entry, y: scrollY, query, focus }, '');
    void visit(url, undefined, language);
  });

  window.addEventListener('popstate', (event) => {
    entry = event.state?.entry ?? ++latest;
    const y = positions.get(entry) ?? event.state?.y;
    void visit(new URL(location.href), { ...event.state, y });
  });
}
