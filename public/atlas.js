import { initAmbience } from './ambience.js';
import './library.js';
document.documentElement.classList.add('js');

const mast = document.querySelector('.mast');
const cover = document.querySelector('.cover');
const reader = document.querySelector('[data-story]');

if (cover) {
  function updateHeader() {
    mast.classList.toggle('solid', window.scrollY > 40);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  const reel = document.querySelectorAll('.reel-link');
  const watch = new IntersectionObserver(entries => {
    const current = entries.find(entry => entry.isIntersecting);
    if (!current) return;
    for (const link of reel) {
      if (link.hash === '#' + current.target.id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-35% 0px -60%' });
  document.querySelectorAll('.chapter').forEach(section => watch.observe(section));
}

if (reader) {
  const share = document.querySelector('[data-share]');
  const status = document.querySelector('.share-result');
  let timer;
  share.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      status.textContent = 'Bağlantı kopyalandı';
    } catch {
      status.textContent = 'Kopyalanamadı';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { status.textContent = ''; }, 2400);
  });

  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
      document.querySelector('.return').click();
    }
  });
}
initAmbience(document.querySelector('.sound'));
