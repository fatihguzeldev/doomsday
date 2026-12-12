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
}

export function restoreConnection(from: string) {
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
