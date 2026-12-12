// The player lives outside the part of the document replaced by navigation.
const score = document.querySelector<HTMLAudioElement>('#score')!;
const storageKey = 'doomsday.audio';
score.volume = .55;

export function syncAudio() {
  const control = document.querySelector<HTMLButtonElement>('[data-music]')!;
  const label = score.error ? control.dataset.error : score.paused ? control.dataset.play : control.dataset.pause;
  control.setAttribute('aria-pressed', String(!score.paused));
  control.setAttribute('aria-label', label!);
  control.title = label!;
}

async function play() {
  try {
    await score.play();
  } catch {
    // A full reload can require a new gesture. Keep the position for the next click.
    syncAudio();
  }
}

for (const type of ['play', 'pause', 'error']) score.addEventListener(type, syncAudio);
document.addEventListener('click', event => {
  if (!(event.target as Element).closest('[data-music]')) return;
  if (score.paused) void play();
  else score.pause();
});

function remember() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ time: score.currentTime, playing: !score.paused }));
  } catch { /* Storage may be unavailable. */ }
}

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    if (!saved) return;
    if (Number.isFinite(saved.time)) score.currentTime = saved.time;
    if (saved.playing) void play();
    else score.pause();
  } catch { /* Start with audio off. */ }
}

window.addEventListener('pagehide', remember);
window.addEventListener('pageshow', event => {
  if (event.persisted) restore();
});
restore();
