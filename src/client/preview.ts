let trigger: HTMLElement | null = null;
let dismiss: number;
const popup = () => document.getElementById('preview')!;

export function hidePreview() {
  clearTimeout(dismiss);
  if (!trigger) return;
  trigger.removeAttribute('aria-describedby');
  trigger = null;
  popup().hidden = true;
  popup().replaceChildren();
}

function showPreview(ref: HTMLElement) {
  clearTimeout(dismiss);
  if (ref === trigger) return;
  hidePreview();
  trigger = ref;
  const box = popup();
  const picture = document.createElement('img');
  const caption = document.createElement('strong');
  const note = document.createElement('p');
  note.textContent = ref.dataset.note!;
  const {preview, alt, caption: text} = ref.dataset;
  picture.src = preview!;
  picture.alt = alt ?? '';
  caption.textContent = text!;
  const content = document.createElement(ref.classList.contains('photo') ? 'div' : 'a');
  if (content instanceof HTMLAnchorElement) {
    content.href = (ref as HTMLAnchorElement).href;
    content.tabIndex = -1;
    caption.append(' →');
  }
  content.append(picture, caption, note);
  box.lang = ref.closest('[lang]')!.getAttribute('lang')!;
  box.replaceChildren(content);
  box.hidden = false;
  ref.setAttribute('aria-describedby', 'preview');

  const rect = ref.getBoundingClientRect();
  const column = ref.closest('.prose')!.getBoundingClientRect();
  const gutter = column.right + 26;
  const edge = 12;
  const maxLeft = document.documentElement.clientWidth - box.offsetWidth - edge;
  box.style.maxHeight = '';
  if (gutter <= maxLeft) {
    const top = rect.top - 72;
    box.style.left = gutter + 'px';
    box.style.top = Math.max(edge, Math.min(top, innerHeight - box.offsetHeight - edge)) + 'px';
  } else {
    // Keep the annotated line visible, even when the phone is in landscape.
    const left = rect.left + (rect.width - box.offsetWidth) / 2;
    const above = rect.top - 2 * edge;
    const below = innerHeight - rect.bottom - 2 * edge;
    const up = above >= box.offsetHeight || above > below;
    box.style.maxHeight = Math.max(above, below) + 'px';
    box.style.left = Math.max(edge, Math.min(left, maxLeft)) + 'px';
    box.style.top = (up ? rect.top - box.offsetHeight - edge : rect.bottom + edge) + 'px';
  }
}

export function setupPreviews() {
  const box = popup();
  const later = () => { clearTimeout(dismiss); dismiss = window.setTimeout(hidePreview, 180); };
  box.addEventListener('pointerenter', () => clearTimeout(dismiss));
  box.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') later(); });

  for (const ref of document.querySelectorAll<HTMLElement>('[data-preview]')) {
    ref.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') showPreview(ref);
    });
    ref.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') later();
    });
    ref.addEventListener('focus', () => {
      requestAnimationFrame(() => {
        if (ref.isConnected && ref.matches(':focus-visible')) showPreview(ref);
      });
    });
    ref.addEventListener('blur', later);
    ref.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const link = !ref.classList.contains('photo');
      if (link && (!event.detail || trigger === ref || matchMedia('(hover:hover)').matches)) return;
      event.preventDefault();
      if (trigger === ref && !event.detail) return;
      if (trigger === ref) hidePreview();
      else showPreview(ref);
    });
  }
}

document.addEventListener('pointerdown', event => {
  if (!(event.target as Element).closest('#preview, [data-preview]')) hidePreview();
});
window.addEventListener('resize', hidePreview);
window.addEventListener('scroll', hidePreview, { passive: true });
