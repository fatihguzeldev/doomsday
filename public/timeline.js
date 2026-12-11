const dialog = document.querySelector('.reading-dialog');
const content = dialog.querySelector('[data-reading]');
const closeButton = dialog.querySelector('.close-dialog');
const permalink = dialog.querySelector('.standalone');
let opener;
let displayedDepth;
const readingPositions = new Map();

function syncStory() {
  if (dialog.open && displayedDepth) readingPositions.set(displayedDepth, dialog.scrollTop);

  const id = history.state?.doomsdayStory;
  const template = id && document.getElementById('metin-' + id);
  if (!template) {
    if (dialog.open) dialog.close();
    return;
  }

  content.replaceChildren(template.content.cloneNode(true));
  permalink.href = location.pathname;
  if (!dialog.open) {
    opener ??= document.querySelector('.event-link[data-entry="' + id + '"]');
    dialog.showModal();
  }
  displayedDepth = history.state.storyDepth;
  dialog.scrollTop = readingPositions.get(displayedDepth) ?? 0;
  closeButton.focus({ preventScroll: true });
}

function returnToTimeline() {
  const depth = history.state?.storyDepth;
  if (depth) history.go(-depth);
  else dialog.close();
}

document.addEventListener('click', event => {
  if (typeof dialog.showModal !== 'function' || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;

  const link = event.target.closest('a[data-entry]');
  const id = link?.dataset.entry;
  if (!id || !document.getElementById('metin-' + id)) return;

  event.preventDefault();
  if (!dialog.open) {
    opener = link;
    readingPositions.clear();
  }
  const storyDepth = (history.state?.storyDepth ?? 0) + 1;
  readingPositions.delete(storyDepth);
  history.pushState({ doomsdayStory: id, storyDepth }, '', link.href);
  syncStory();
});

closeButton.addEventListener('click', returnToTimeline);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  returnToTimeline();
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) returnToTimeline();
});
dialog.addEventListener('close', () => {
  // The same document can be restored before the asynchronous close event fires.
  if (dialog.open) return;
  opener?.focus({ preventScroll: true });
  opener = undefined;
});

window.addEventListener('popstate', syncStory);
syncStory();
