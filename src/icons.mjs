const icons = {
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  bookmark: '<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5Z"/>',
  next: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  up: '<path d="M12 21V3M5 10l7-7 7 7"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M7 3v4m10-4v4"/>',
  spoiler: '<path d="m3 3 18 18M9.4 5.4C16 3 21 10 22 12a15 15 0 0 1-3 4M6 7a17 17 0 0 0-4 5c2 4 9 10 15 5M10 10a3 3 0 0 0 4 4"/>',
  down: '<path d="M12 3v18m-7-7 7 7 7-7"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  menu: '<path d="M3 8h18M3 16h18"/>',
  play: '<path fill="currentColor" d="M7 4.5 20 12 7 19.5Z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
  external: '<path d="M5 19 19 5M7 5h12v12"/>',
  share: '<path d="M5 11H3v10h18V11h-2M12 15V2m-5 5 5-5 5 5"/>',
};
export function icon(name) {
  if (!icons[name]) throw new Error(name);
  return `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${icons[name]}</svg>`;
}
