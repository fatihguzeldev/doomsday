export const languageKey = 'doomsday.language';

export function rememberLanguage(code: string) {
  try {
    localStorage.setItem(languageKey, code);
  } catch {
    // This visit can still switch languages.
  }
}

// Inlined in the English page's head before the first paint. Keep it self-contained.
export function openPreferredPage(key: string) {
  const pages = new Map<string, string>();
  for (const link of document.querySelectorAll<HTMLLinkElement>(
    'link[hreflang]:not([hreflang="x-default"])',
  )) {
    // Alternate links point to production. Stay on this host for previews and local builds.
    pages.set(link.hreflang, new URL(link.href).pathname);
  }
  const preferences = navigator.languages?.length
    ? [...navigator.languages]
    : [navigator.language || document.documentElement.lang];
  try {
    const saved = localStorage.getItem(key);
    if (saved && pages.has(saved)) preferences.unshift(saved);
  } catch {
    // Browser preferences also work without storage.
  }

  for (const preference of preferences) {
    // Try the most specific tag first, e.g. zh-Hant-TW, zh-Hant, zh.
    const parts = preference.toLowerCase().split('-');
    while (parts.length) {
      const code = parts.join('-');
      const href = pages.get(code);
      if (href) {
        if (code !== document.documentElement.lang) {
          location.replace(href + location.search + location.hash);
        }
        return;
      }
      parts.pop();
    }
  }
}
