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
  const caption = document.createElement('span');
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
  content.append(picture, caption);
  box.replaceChildren(content);
  box.hidden = false;
  ref.setAttribute('aria-describedby', 'preview');

  const rect = ref.getBoundingClientRect();
  const height = box.offsetHeight;
  const left = rect.left + (rect.width - box.offsetWidth) / 2;
  const above = rect.top - height - 9;
  const top = above >= 8 ? above : rect.bottom + 9;
  box.style.left = Math.max(8, Math.min(left, innerWidth - box.offsetWidth - 8)) + 'px';
  box.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + 'px';
}

export function setupPreviews() {
  const box = popup();
  const later = () => { clearTimeout(dismiss); dismiss = window.setTimeout(hidePreview, 180); };
  box.addEventListener('pointerenter', () => clearTimeout(dismiss));
  box.addEventListener('pointerleave', later);

  for (const ref of document.querySelectorAll<HTMLElement>('[data-preview]')) {
    ref.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') showPreview(ref);
    });
    ref.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') later();
    });
    ref.addEventListener('focus', () => {
      requestAnimationFrame(() => {
        if (ref.matches(':focus-visible')) showPreview(ref);
      });
    });
    ref.addEventListener('blur', later);
    ref.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const link = !ref.classList.contains('photo');
      if (link && (!event.detail || trigger === ref || matchMedia('(hover:hover)').matches)) return;
      event.preventDefault();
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
