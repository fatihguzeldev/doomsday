const key = 'doomsday.reading';

function restore(link: HTMLAnchorElement) {
  let saved: string | null;
  try {
    saved = localStorage.getItem(key);
  } catch {
    return;
  }
  const match = saved?.match(/^([a-z0-9-]+)#(p-\d+)$/);
  if (!match) return;
  const row = document.getElementById('event-' + match[1])?.querySelector('a');
  if (!row) return;
  link.href = row.href + '#' + match[2];
  link.querySelector('strong')!.textContent = row.querySelector('strong')!.textContent;
  link.hidden = false;
}

// Use the same edge as scrollIntoView, including the space under the header.
export function readingLine() {
  return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
}

export function setupReading() {
  const link = document.querySelector<HTMLAnchorElement>('.resume');
  if (link) restore(link);
  const article = document.querySelector<HTMLElement>('article[data-event]');
  if (!article) return;
  const cover = article.querySelector<HTMLImageElement>('.still img')!;
  const useThumbnail = () => {
    cover.src = `/events/${article.dataset.event}/thumb.webp`;
    cover.removeAttribute('srcset');
  };
  if (cover.complete && !cover.naturalWidth) useThumbnail();
  else if (!cover.complete) cover.addEventListener('error', useThumbnail, { once: true });

  const paragraphs = [...article.querySelectorAll('.prose p')];
  const meter = document.querySelector<HTMLElement>('.progress')!;
  let last = '';

  return (remember: boolean) => {
    const extent = document.documentElement.scrollHeight - innerHeight;
    meter.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / Math.max(1, extent)))})`;
    if (!remember || scrollY < 40) return;
    // A paragraph survives a change of language or screen size. Pixel offsets don't.
    const line = readingLine();
    const current =
      paragraphs.find((p) => p.getBoundingClientRect().bottom > line) ?? paragraphs.at(-1)!;
    if (current.id === last || current.getBoundingClientRect().top > innerHeight * 0.7) return;
    last = current.id;
    try {
      localStorage.setItem(key, article.dataset.event + '#' + last);
    } catch {
      // Reading still works when the browser doesn't allow storage.
    }
  };
}
