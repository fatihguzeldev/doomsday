import { syncAudio } from './audio.js';
import { setupConnections } from './connections.js';
import { setupCountdown } from './countdown.js';
import { navigate } from './navigation.js';
import { hidePreview, setupPreviews } from './preview.js';
import { setupReading } from './reading.js';
import { setupSearch } from './search.js';

document.documentElement.classList.add('js');

function closeMenus(except?: Element | null) {
  for (const menu of document.querySelectorAll<HTMLDetailsElement>('.mast details[open]')) {
    if (menu !== except) menu.open = false;
  }
}

document.addEventListener('click', (event) => {
  const item = event.target as Element;
  closeMenus(item.closest('summary')?.parentElement);
});
document.addEventListener('focusin', (event) =>
  closeMenus((event.target as Element).closest('details')),
);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    hidePreview();
    document.querySelector<HTMLElement>('.mast [open] summary')?.focus();
    closeMenus();
  }
  if (event.target instanceof HTMLInputElement || event.isComposing) return;
  if (
    (event.key === '/' && !event.metaKey && !event.ctrlKey) ||
    (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey))
  ) {
    event.preventDefault();
    document.querySelector<HTMLButtonElement>('[data-search]')!.click();
  }
});

function copyLink(button: HTMLButtonElement) {
  let timer: number;
  const label = button.querySelector('span')!;
  button.title = button.dataset.copy!;
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      label.textContent = button.dataset.success!;
    } catch {
      label.textContent = button.dataset.failure!;
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      label.textContent = '';
    }, 1800);
  }
  button.addEventListener('click', () => void copy());
}

let update: (remember?: boolean) => void;
function setup() {
  hidePreview();
  setupCountdown();
  setupConnections();
  setupSearch();
  setupPreviews();
  syncAudio();
  const copy = document.querySelector<HTMLButtonElement>('[data-copy]');
  if (copy) copyLink(copy);
  const mast = document.querySelector('.mast')!;
  const hasCover = Boolean(document.querySelector('.hero,.still'));
  const sections = [...document.querySelectorAll('.era')];
  const links = document.querySelectorAll('.timeline aside nav a');
  const reading = setupReading();
  let selected = -1;
  update = (remember = false) => {
    reading?.(remember);
    mast.classList.toggle('solid', scrollY > 28 || !hasCover);
    if (!sections.length) return;
    let index = 0;
    for (let i = 1; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= innerHeight * 0.35) index = i;
    }
    if (index !== selected) {
      links[selected]?.removeAttribute('aria-current');
      links[index].setAttribute('aria-current', 'location');
      selected = index;
    }
  };
  update();
}
window.addEventListener('resize', () => update());
window.addEventListener('scroll', () => update(true), { passive: true });
setup();
navigate(setup);
