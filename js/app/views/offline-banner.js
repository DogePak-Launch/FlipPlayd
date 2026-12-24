// FlipPlayd — small offline banner. Shows "You are offline, showing your saved games"
// while navigator.onLine is false, and hides again when the browser is back online.
// Also asks the service worker for the cached offline.html when a page load fails.

const TEXT = 'You are offline, showing your saved games.';

let bannerEl = null;

function ensureBanner() {
  if (bannerEl && document.body.contains(bannerEl)) return bannerEl;
  const el = document.createElement('div');
  el.className = 'offline-banner';
  el.id = 'offline-banner';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<span class="offline-banner-dot" aria-hidden="true"></span><strong>${TEXT}</strong><button class="offline-banner-x" type="button" aria-label="Hide offline notice" title="Hide">&times;</button>`;
  el.hidden = true;
  el.style.display = 'none';
  el.querySelector('.offline-banner-x').addEventListener('click', () => { el.style.display = 'none'; el.hidden = true; });
  document.body.appendChild(el);
  bannerEl = el;
  return el;
}

export function syncOfflineBanner() {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const el = ensureBanner();
  if (offline && el.hidden) {
    el.hidden = false;
    el.style.display = '';
    document.documentElement.classList.add('is-offline');
  } else if (!offline) {
    el.hidden = true;
    el.style.display = 'none';
    document.documentElement.classList.remove('is-offline');
  }
  return offline;
}

export function initOfflineBanner() {
  syncOfflineBanner();
  window.addEventListener('online', syncOfflineBanner);
  window.addEventListener('offline', syncOfflineBanner);
  /* If the page itself fails to load while offline and the service worker is not
     available, go to the static offline page. */
  window.addEventListener('error', (event) => {
    const target = event.target;
    if (target && target.tagName === 'SCRIPT' && navigator.onLine === false && !window.__fpOfflineRedirect) {
      const main = document.querySelector('script[type="module"][src*="js/app/main.js"]');
      if (main && target === main && !document.querySelector('.app-shell')) {
        window.__fpOfflineRedirect = true;
        window.location.href = 'offline.html';
      }
    }
  }, true);
}
