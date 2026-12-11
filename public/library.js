const panel = document.querySelector('#library');
const heading = panel.querySelector('h2');
const input = panel.querySelector('input');
const hits = panel.querySelector('.hits');
const status = panel.querySelector('.status');
const template = panel.querySelector('template');
const worlds = new Map(Array.from(panel.querySelectorAll('[data-panel="worlds"] button'), button =>
  [button.dataset.open, button.querySelector('span').firstChild.textContent]));
const titles = { menu: 'Menü', chapters: 'Bölümler', worlds: 'Evrenler', search: 'Ara', saved: 'Kaydettiklerim' };
const storageKey = 'nexus-saved';
const saved = new Set();
let catalog;
let current;

function updateBookmarks() {
  document.querySelectorAll('[data-save]').forEach(button => {
    button.setAttribute('aria-pressed', saved.has(button.dataset.save));
  });
  document.querySelector('[data-open="saved"]').classList.toggle('has-saved', saved.size > 0);
  if (panel.open && current === 'saved') display();
}

function syncBookmarks() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    saved.clear();
    if (Array.isArray(stored)) stored.forEach(id => saved.add(id));
  } catch { /* Private browsing may only allow in-page bookmarks. */ }
  updateBookmarks();
}

const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  .replaceAll('ı', 'i').replace(/[^a-z0-9]+/g, ' ').trim();

function display() {
  if (!catalog) return;
  const query = normalize(input.value);
  const words = query.split(' ');
  let list;
  if (current === 'search') {
    list = catalog.filter(item => words.every(word => item.content.includes(word)));
    if (query) list.sort((a, b) => Number(b.name.includes(query)) - Number(a.name.includes(query)));
  } else if (current === 'saved') {
    list = catalog.filter(item => saved.has(item.id));
  } else if (worlds.has(current)) {
    list = catalog.filter(item => item.lane === current);
  } else return;

  status.textContent = list.length ? `${list.length} olay` : current === 'saved'
    ? 'Henüz bir olay kaydetmedin. Daha sonra okumak için olayın yanındaki yer imine dokun.'
    : 'Eşleşme bulunamadı. Başka bir karakter ya da film adı dene.';
  hits.replaceChildren(...list.map(item => {
    const link = template.content.firstElementChild.cloneNode(true);
    link.href = `/olay/${item.id}/`;
    const image = new Image();
    image.loading = 'lazy';
    image.alt = '';
    image.src = item.image;
    link.prepend(image);
    link.querySelector('strong').textContent = item.title;
    link.querySelector('small').textContent = [...new Set([worlds.get(item.lane), item.period])].join(' / ');
    return link;
  }));
}

async function openPanel(key) {
  current = key;
  const isWorld = worlds.has(key);
  heading.textContent = titles[key] ?? worlds.get(key);
  panel.querySelector('header button').hidden = !isWorld;
  panel.querySelectorAll('[data-panel]').forEach(section => { section.hidden = section.dataset.panel !== key; });
  status.textContent = '';
  hits.replaceChildren();
  if (key !== 'search') input.value = '';
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  (key === 'search' ? input : panel.querySelector('.dismiss')).focus({ preventScroll: true });
  if (key === 'search') input.select();
  if (!isWorld && key !== 'saved' && key !== 'search') return;

  if (!catalog) {
    status.textContent = 'Olaylar yükleniyor…';
    try {
      const response = await fetch('/index.json');
      if (!response.ok) throw new Error(response.status);
      catalog = (await response.json()).map(item => ({
        ...item, name: normalize(item.title),
        content: normalize([item.title, item.period, worlds.get(item.lane), item.text].join(' ')),
      }));
    } catch {
      if (key === current) status.textContent = 'Olaylar yüklenemedi. Paneli kapatıp yeniden dene.';
      return;
    }
  }
  if (key === current) display();
}

input.addEventListener('input', display);
document.addEventListener('click', event => {
  const action = event.target.closest('[data-open],[data-save]');
  if (action?.dataset.open) {
    openPanel(action.dataset.open);
  } else if (action?.dataset.save) {
    const id = action.dataset.save;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]));
    } catch {
      action.setAttribute('title', 'Yer imi sadece bu sayfa açıkken saklanacak.');
    }
    updateBookmarks();
  } else if (event.target === panel || event.target.closest('#library nav a,.dismiss')) {
    panel.close();
  }
});
document.addEventListener('keydown', event => {
  if (panel.open && event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    panel.close();
  }
  if (!panel.open && (event.key === '/' || (event.key === 'k' && (event.metaKey || event.ctrlKey)))) {
    event.preventDefault();
    openPanel('search');
  }
});
window.addEventListener('storage', syncBookmarks);
window.addEventListener('pageshow', syncBookmarks);
syncBookmarks();
