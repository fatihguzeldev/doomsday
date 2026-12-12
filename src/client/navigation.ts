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
  (focus?.querySelector<HTMLElement>('a') ?? focus ?? document.querySelector('main'))?.focus({ preventScroll: true });
  if (restore.query !== undefined) {
    const input = document.querySelector<HTMLInputElement>('#search input')!;
    input.value = restore.query;
    document.querySelector<HTMLButtonElement>('[data-search]')!.click();
    input.dispatchEvent(new Event('input'));
  }
}

// Keep real links for external navigation, opening new tabs, and browsers without JS.
export function navigate(setup: () => void) {
  history.scrollRestoration = 'manual';

  async function visit(url: URL, restore?: Position) {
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
        if (!restore && url.href !== location.href) history.pushState({}, '', url);
        if (incoming) {
          document.documentElement.lang = incoming.documentElement.lang;
          document.title = incoming.title;
          for (const meta of document.head.querySelectorAll('meta[name=description], link[hreflang]')) meta.remove();
          document.head.append(...incoming.head.querySelectorAll('meta[name=description], link[hreflang]'));
          document.getElementById('page')!.replaceWith(incoming.getElementById('page')!);
          rendered = url.pathname;
          setup();
        }
        place(url, restore ?? {}, current && !restore);
      };
      if (!current && document.startViewTransition && !reduced.matches) {
        await document.startViewTransition(swap).updateCallbackDone;
      } else swap();
    } catch {
      if (!request.signal.aborted) location.assign(url.href);
    }
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin) return;
    event.preventDefault();
    const url = new URL(link.href);
    const language = link.hasAttribute('hreflang');
    if (language) url.hash = location.hash;
    const query = link.matches('.match') ? document.querySelector<HTMLInputElement>('#search input')!.value : undefined;
    const focus = link.closest('li')?.id;
    history.replaceState({ y: scrollY, query, focus }, '');
    void visit(url);
  });

  window.addEventListener('popstate', e => { void visit(new URL(location.href), e.state ?? {}); });
}
