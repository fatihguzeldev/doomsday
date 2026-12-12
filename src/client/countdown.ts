const compact = matchMedia('(max-width: 1000px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let timeout: number;

export function setupCountdown() {
  window.clearTimeout(timeout);
  const clock = document.querySelector<HTMLElement>('.countdown')!;
  const slot = compact.matches
    ? document.querySelector('.hero-clock')
    : document.querySelector('.mast');
  clock.hidden = !slot;
  if (!slot || document.hidden) return;
  if (clock.parentElement !== slot) slot.prepend(clock);

  // Count down to the release date in the reader's time zone, independent of UI language.
  const release = new Date('2026-12-18T00:00:00');
  const lang = document.documentElement.lang;
  clock.title = `${clock.dataset.film} — ${release.toLocaleDateString(lang, { dateStyle: 'long' })}`;
  const reading = !!document.querySelector('article');
  const units = ['day', 'hour', 'minute', 'second'].slice(0, reading ? 3 : 4);
  const labels = units.map(
    (unit) => new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'long' }),
  );
  const fields = units.map(() => document.createElement('span'));
  clock.replaceChildren(...fields);

  function tick() {
    const remaining = release.getTime() - Date.now();
    clock.classList.toggle('released', remaining <= 0);
    if (remaining <= 0) {
      clock.textContent = clock.dataset.released!;
      clock.setAttribute('aria-label', `${clock.title}, ${clock.textContent}`);
      return;
    }

    const seconds = Math.ceil(remaining / 1000);
    const values = [
      Math.floor(seconds / 86400),
      Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60,
      seconds % 60,
    ];
    fields.forEach((field, index) => {
      const value = String(values[index]).padStart(2, '0');
      if (field.textContent === value) return;
      if (field.textContent && !reading && !reducedMotion.matches) {
        field.animate(
          [
            { opacity: 0.55, transform: 'translateY(-2px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 220, easing: 'ease-out' },
        );
      }
      field.textContent = value;
    });
    const duration = labels.map((label, i) => label.format(values[i])).join(', ');
    clock.setAttribute('aria-label', `${clock.title}, ${duration}`);
    // A story drops the seconds. Wake up only when the displayed minute changes.
    const delay = (remaining % 1000 || 1000) + (reading ? (seconds % 60) * 1000 : 0);
    timeout = window.setTimeout(tick, Math.min(remaining, delay));
  }
  tick();
}

compact.addEventListener('change', setupCountdown);
document.addEventListener('visibilitychange', setupCountdown);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) setupCountdown();
});
