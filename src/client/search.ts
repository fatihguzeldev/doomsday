import { indexSearch, rankSearch, type SearchRecord } from './rank.js';

const fields = ['id', 'title', 'period', 'world', 'summary', 'text'] as const;

function validate(record: unknown): record is SearchRecord {
  if (!record || typeof record !== 'object') return false;
  const row = record as Partial<SearchRecord>;
  if (
    row.connections !== undefined &&
    (!row.connections ||
      typeof row.connections !== 'object' ||
      Array.isArray(row.connections) ||
      !Object.entries(row.connections).every(
        ([from, text]) => /^[a-z0-9-]+$/.test(from) && typeof text === 'string',
      ))
  )
    return false;
  return fields.every((field) => typeof row[field] === 'string') && /^[a-z0-9-]+$/.test(row.id!);
}

export function setupSearch(): void {
  const trigger = document.querySelector<HTMLButtonElement>('[data-search]');
  const dialog = document.querySelector<HTMLDialogElement>('#search');
  if (!trigger || !dialog || typeof dialog.showModal !== 'function') return;

  const input = dialog.querySelector<HTMLInputElement>('input')!;
  const results = dialog.querySelector<HTMLElement>('#matches')!;
  const status = dialog.querySelector<HTMLElement>('[role="status"]')!;
  const clear = dialog.querySelector<HTMLButtonElement>('[data-clear]')!;
  const retry = dialog.querySelector<HTMLButtonElement>('[data-retry]')!;
  const close = dialog.querySelector<HTMLButtonElement>('[data-close]')!;
  const indexUrl = new URL(dialog.dataset.index!, location.href);
  const base = new URL('.', indexUrl).pathname;

  let index: ReturnType<typeof indexSearch> | undefined;
  let request: AbortController | undefined;
  let options: HTMLAnchorElement[] = [];
  let active = -1;

  function select(position: number) {
    if (options[active]) options[active].setAttribute('aria-selected', 'false');
    active = position;
    const selected = options[position];
    if (selected) {
      selected.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', selected.id);
      selected.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function render() {
    select(-1);
    if (!index) return;
    const matches = rankSearch(index, input.value);
    options = matches.map(({ id, title, period, world, connection }) => {
      const link = document.createElement('a');
      link.className = 'match';
      link.href = `${base}events/${id}/${connection ? '#pair-' + connection : ''}`;
      link.id = 'match-' + id;
      link.tabIndex = -1;
      link.setAttribute('role', 'option');
      link.setAttribute('aria-selected', 'false');

      const photo = document.createElement('img');
      photo.src = `/events/${id}/thumb.webp`;
      photo.alt = '';
      photo.loading = 'lazy';

      const copy = document.createElement('span');
      const name = document.createElement('strong');
      name.textContent = title;
      const context = document.createElement('small');
      context.textContent = period;
      const universe = document.createElement('small');
      universe.textContent = world;
      copy.append(name, context);
      link.append(photo, copy, universe);
      return link;
    });
    results.replaceChildren(...options);
    results.parentElement!.scrollTop = 0;
    input.setAttribute('aria-expanded', String(options.length > 0));
    status.textContent = matches.length
      ? `${status.dataset.results} (${matches.length})`
      : input.value.trim()
        ? status.dataset.none!
        : '';
  }

  const load = async () => {
    if (index || request) return;
    const current = new AbortController();
    request = current;
    retry.hidden = true;
    status.textContent = status.dataset.loading!;
    results.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(indexUrl, { signal: current.signal });
      if (!response.ok) throw new Error(String(response.status));
      const records: unknown = await response.json();
      if (!Array.isArray(records) || !records.every(validate))
        throw new Error('Invalid search index');
      if (current.signal.aborted || !dialog.open || !dialog.isConnected) return;
      index = indexSearch(records);
      render();
    } catch {
      if (current.signal.aborted || !dialog.open || !dialog.isConnected) return;
      status.textContent = status.dataset.error!;
      retry.hidden = false;
    } finally {
      if (request === current) {
        request = undefined;
        results.removeAttribute('aria-busy');
      }
    }
  };

  const closeSearch = () => {
    request?.abort();
    request = undefined;
    results.removeAttribute('aria-busy');
    dialog.close();
    trigger.focus({ preventScroll: true });
  };

  trigger.addEventListener('click', () => {
    if (dialog.open) {
      input.focus();
      return;
    }
    dialog.showModal();
    input.focus();
    if (index) render();
    else void load();
  });
  close.addEventListener('click', closeSearch);
  retry.addEventListener('click', () => {
    input.focus();
    void load();
  });
  clear.addEventListener('click', () => {
    input.value = '';
    input.focus();
    input.dispatchEvent(new Event('input'));
  });
  input.addEventListener('input', () => {
    clear.hidden = !input.value;
    render();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeSearch();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (
        event.clientX < left ||
        event.clientX >= right ||
        event.clientY < top ||
        event.clientY >= bottom
      ) {
        closeSearch();
      }
    } else if (
      event.button === 0 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !event.altKey &&
      (event.target as Element).closest('.match')
    ) {
      closeSearch();
    }
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeSearch();
    }
  });
  input.addEventListener('keydown', (event) => {
    if (event.isComposing || !options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next =
        event.key === 'ArrowDown' ? active + 1 : active < 0 ? options.length - 1 : active - 1;
      select((next + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      options[active < 0 ? 0 : active].click();
    }
  });
}
