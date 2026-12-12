// The player lives outside the part of the document replaced by navigation.
const score = document.querySelector<HTMLAudioElement>('#score')!;
const positionKey = 'doomsday.audio';
const preferenceKey = 'doomsday.music';
let enabled = true;
let needsGesture = false;
score.volume = 0.55;

export function syncAudio() {
  const control = document.querySelector<HTMLButtonElement>('[data-music]')!;
  const label = score.error
    ? control.dataset.error
    : score.paused
      ? control.dataset.play
      : control.dataset.pause;
  control.setAttribute('aria-pressed', String(!score.paused && !score.error));
  control.toggleAttribute(
    'data-blocked',
    enabled && needsGesture && score.paused && !score.error && document.readyState === 'complete',
  );
  control.setAttribute('aria-label', label!);
  control.title = label!;
}

async function play() {
  needsGesture = false;
  try {
    await score.play();
  } catch (error) {
    // A blocked start isn't a request to turn music off.
    needsGesture = error instanceof DOMException && error.name === 'NotAllowedError';
    syncAudio();
  }
}

for (const type of ['play', 'pause', 'error']) score.addEventListener(type, syncAudio);
function onInteraction(event: Event) {
  // Mouse presses activate on down. A touch or pen activates on release.
  if (event instanceof PointerEvent && event.type !== 'click') {
    const activation = event.pointerType === 'mouse' ? 'pointerdown' : 'pointerup';
    if (!event.isPrimary || event.button !== 0 || event.type !== activation) return;
  }
  if (event.target instanceof Element && event.target.closest('[data-music]')) {
    // Button taps and keyboard activation also dispatch a click. Toggle only once.
    if (event.type !== 'click') return;
    enabled = score.paused;
    try {
      localStorage.setItem(preferenceKey, String(enabled));
    } catch {
      /* Keep the choice in this document. */
    }
    if (enabled) void play();
    else score.pause();
  } else if (needsGesture && enabled && score.paused && event.isTrusted) {
    void play();
  }
}

for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
  document.addEventListener(type, onInteraction, { capture: true, passive: true });
}

function remember() {
  try {
    sessionStorage.setItem(positionKey, String(score.currentTime));
  } catch {
    /* Storage may be unavailable. */
  }
}

function restore() {
  try {
    enabled = localStorage.getItem(preferenceKey) !== 'false';
  } catch {
    /* Storage may be unavailable. */
  }
  try {
    const position = Number(sessionStorage.getItem(positionKey));
    if (Number.isFinite(position) && position > 0) score.currentTime = position;
  } catch {
    /* Playback can start without a saved position. */
  }
  if (!enabled) score.pause();
  else if (score.paused && document.readyState === 'complete') void play();
  else if (score.paused) needsGesture = true;
}

// Leave the network to the cover until load, unless the reader interacts sooner.
window.addEventListener('load', () => {
  if (enabled && needsGesture && score.paused) void play();
});
window.addEventListener('pagehide', remember);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) restore();
});
restore();
