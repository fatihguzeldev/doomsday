function activate(selected: HTMLButtonElement) {
  const tabs = selected.parentElement!.querySelectorAll<HTMLButtonElement>('[data-connection]');
  for (const tab of tabs) {
    const active = tab === selected;
    tab.tabIndex = active ? 0 : -1;
    tab.setAttribute('aria-selected', String(active));
    document
      .getElementById(tab.getAttribute('aria-controls')!)!
      .toggleAttribute('data-active', active);
  }
  // Keep a shared or searched scene link on the visible topic without adding Back steps.
  const hash = '#' + selected.getAttribute('aria-controls');
  if (location.hash.startsWith('#pair-') && location.hash !== hash)
    history.replaceState(history.state, '', hash);
}

export function restoreConnection(from?: string) {
  if (!from && location.hash.startsWith('#pair-')) from = location.hash.slice(6);
  if (!from) return;
  const selected = document.getElementById('topic-' + from);
  if (selected instanceof HTMLButtonElement) activate(selected);
}

export function setupConnections() {
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-connection]')];
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', (event) => {
      const keys: Record<string, number> = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(keys, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const next = tabs[keys[event.key]];
      activate(next);
      next.focus();
    });
  });
}
