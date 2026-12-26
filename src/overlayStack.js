// Open overlays, topmost last. Each one owns a browser history entry so the
// phone's back button closes the top screen instead of leaving the site.
const stack = [];
let historyDepth = 0;
let rewinding = false;
let syncTimer = null;

function scheduleSync() {
  if (syncTimer === null) syncTimer = window.setTimeout(syncHistory, 0);
}

// Reconciled after the fact, so swapping one overlay for another (or React's
// StrictMode remount) does not race pushState against history.go.
function syncHistory() {
  syncTimer = null;
  if (rewinding) return;
  const missing = stack.length - historyDepth;
  if (missing < 0) {
    rewinding = true;
    historyDepth = stack.length;
    window.history.go(missing);
    return;
  }
  for (let index = 0; index < missing; index += 1) {
    window.history.pushState({ overlay: true }, '');
  }
  historyDepth = stack.length;
}

window.addEventListener('popstate', () => {
  if (rewinding) {
    rewinding = false;
    scheduleSync();
    return;
  }
  if (historyDepth === 0) return;
  historyDepth -= 1;
  stack[stack.length - 1]?.close();
  // An overlay may refuse to close (unsaved work); put its entry back.
  window.setTimeout(scheduleSync, 50);
});

window.addEventListener('keydown', event => {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    top.close();
  } else if (event.key === 'Tab') {
    keepFocusInside(top.element(), event);
  }
});

function keepFocusInside(container, event) {
  if (!container) return;
  const focusable = [...container.querySelectorAll(
    'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)'
  )].filter(element => element.getClientRects().length > 0);
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === container || !container.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

export function openOverlay(entry) {
  stack.push(entry);
  document.documentElement.classList.add('overlay-open');
  scheduleSync();

  return () => {
    const index = stack.indexOf(entry);
    if (index !== -1) stack.splice(index, 1);
    document.documentElement.classList.toggle('overlay-open', stack.length > 0);
    scheduleSync();
  };
}
