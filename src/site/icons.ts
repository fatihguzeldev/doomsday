const paths = {
  search: '<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/>',
  next: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  arrow: '<path d="m9 6 6 6-6 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  globe: '<circle cx="12" cy="12" r="9.25"/><path d="M2.75 12h18.5M12 2.75C6 7 6 17 12 21.25c6-4.25 6-14.25 0-18.5Z"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  menu: '<path d="M3 8h18M3 16h18"/>',
  external: '<path d="M5 19 19 5M7 5h12v12"/>',
  share: '<path d="M10 13a5 5 0 0 0 7.3.5l3.2-3.2a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.3-.5l-3.2 3.2a5 5 0 0 0 7 7l1.8-1.8"/>',
  photo: '<rect x="2.5" y="4" width="19" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="M4 19l5-5 2 2 5-6 5 5"/>',
  top: '<path d="M12 21V3M5 10l7-7 7 7"/>',
};
export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6">${paths[name]}</svg>`;
}
