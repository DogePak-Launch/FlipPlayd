// FlipPlayd — "Saved on this device" page (#/offline).
// Shows the online or offline status, the pages the site keeps for offline use,
// the number of games saved in the library and a short note on how offline works.
// Every number comes from saved data in this browser. Nothing is sent anywhere.

import { icon, esc, pageHead, fmtDate, timeShort } from '../ui.js';
import { store } from '../store.js';
import { GAME_MAP } from '../data/games.js';

/* The time the saved copy of the pages was last written down, as an ISO date.
   js/pwa.js saves it after the service worker caches the site files. */
export const OFFLINE_SAVED_KEY = 'flipplayd:offlinesaved:v1';
export const OFFLINE_CACHE_PREFIX = 'flipplayd-offline-';

function readSavedAt() {
  try {
    const raw = window.localStorage.getItem(OFFLINE_SAVED_KEY);
    if (!raw) return '';
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? '' : raw;
  } catch (err) {
    return '';
  }
}

/* "Last saved: 26 Dec 2026, 10:15" or "Not saved yet on this device." */
export function savedAtText(iso = readSavedAt()) {
  if (!iso) return 'Page list not saved yet on this device.';
  const date = fmtDate(iso);
  const time = timeShort(iso);
  return date ? `Page list last saved: ${date}${time ? `, ${time}` : ''}.` : 'Page list not saved yet on this device.';
}

/* Pages that open from the saved site files. The app pages share one saved copy of
   index.html, the styles and the scripts (see STATIC_FILES in sw.js). The launch page
   and the offline page are saved as their own files. */
export const OFFLINE_PAGES = [
  { id: 'home', label: 'Home', href: '#/home', iconName: 'home', note: 'The home page, your rows and quick links.' },
  { id: 'discover', label: 'Discover', href: '#/discover', iconName: 'compass', note: 'Browse and search every game.' },
  { id: 'games', label: 'All games', href: '#/games', iconName: 'gamepad', note: 'The full game list.' },
  { id: 'collections', label: 'Collections', href: '#/collections', iconName: 'layers', note: 'Built-in collections and your own.' },
  { id: 'play-later', label: 'Play Later', href: '#/play-later', iconName: 'bookmark', note: 'Games you saved for later.' },
  { id: 'queue', label: 'Play queue', href: '#/queue', iconName: 'list', note: 'The games waiting for their turn.' },
  { id: 'library', label: 'My Library', href: '#/library', iconName: 'library', note: 'Games you saved to your library.' },
  { id: 'favorites', label: 'Favorites', href: '#/favorites', iconName: 'heart', note: 'Games you marked with a heart.' },
  { id: 'playtime', label: 'Playtime Stats', href: '#/playtime', iconName: 'clock', note: 'Your play numbers and calendar.' },
  { id: 'notes', label: 'Notes', href: '#/notes', iconName: 'edit', note: 'Every note saved on this device.' },
  { id: 'settings', label: 'Settings', href: '#/settings', iconName: 'settings', note: 'Theme, data and preferences.' },
  { id: 'help', label: 'Help', href: '#/help', iconName: 'help', note: 'Answers and feedback.' },
  { id: 'landing', label: 'Launch page', href: 'landing.html', iconName: 'sparkles', note: 'The public welcome page.' },
  { id: 'offline-page', label: 'Offline page', href: 'offline.html', iconName: 'alert', note: 'The page your browser shows when a page cannot load.' },
];

/* The full web address of one page in the offline list, for example "https://site/index.html#/home". */
export function offlinePageUrl(page, base) {
  const href = page && page.href ? String(page.href) : '';
  try { return new URL(href, base || window.location.href).href; } catch (err) { return href; }
}

/* The full web address of every page in the offline list, in list order. */
export function offlinePageUrls(base) {
  return OFFLINE_PAGES.map((p) => offlinePageUrl(p, base));
}

/* Games saved in the library on this device. Unknown ids are skipped. */
export function savedLibraryCount(state = store.state) {
  const rows = state && Array.isArray(state.library) ? state.library : [];
  return new Set(rows.filter((e) => e && GAME_MAP[e.gameId]).map((e) => e.gameId)).size;
}

function statusHTML() {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  return offline
    ? '<h2 id="offline-status-title" data-offline-status role="status" aria-live="polite">You are offline.</h2><p data-offline-status-text>FlipPlayd loads the pages it saved on this device. Pages that need the internet wait until you are back online.</p>'
    : '<h2 id="offline-status-title" data-offline-status role="status" aria-live="polite">You are online.</h2><p data-offline-status-text>Your browser can load the live site and update the saved copy on this device.</p>';
}

export function offlineView() {
  const libCount = savedLibraryCount();
  const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
  const savedAt = savedAtText();
  const html = `
  <div class="page page--offline">
    ${pageHead({
    eyebrow: `${icon('download')} SAVED ON THIS DEVICE`,
    title: 'Saved on this device.',
    desc: 'What FlipPlayd keeps on this device for offline use, and what it needs the internet for.',
    actions: `<button class="btn btn-primary" type="button" data-offline-check-updates>${icon('refresh')} Check for updates</button><a class="btn btn-ghost" href="#/settings">${icon('settings')} Settings</a><a class="btn btn-ghost" href="#/library">${icon('library')} My Library</a>`,
  })}
    <section class="panel offline-status-panel${offlineNow ? ' is-offline' : ''}" data-offline-status-panel data-offline-now="${offlineNow ? 'offline' : 'online'}" aria-labelledby="offline-status-title">
      <span class="offline-status-dot" aria-hidden="true"></span>
      <div class="offline-status-copy">${statusHTML()}</div>
    </section>
    <div class="offline-grid">
      <section class="panel offline-pages-panel" data-offline-pages-panel aria-labelledby="offline-pages-title">
        <div class="panel-title-row"><h2 id="offline-pages-title">${icon('list')} Pages kept for offline use</h2><span class="pt-chart-total">${OFFLINE_PAGES.length} pages</span></div>
        <p class="offline-pages-hint">These pages open from the files the browser saved on your last visit while online.</p>
        <p class="offline-saved-at" data-offline-saved-at>${icon('clock')} <span>${esc(savedAt)}</span></p>
        <p class="offline-check-msg" data-offline-check-msg role="status" aria-live="polite"></p>
        <ul class="offline-pages" data-offline-pages>
          ${OFFLINE_PAGES.map((p) => `
          <li class="offline-page-row" data-offline-page="${esc(p.id)}">
            <span class="offline-page-icon" aria-hidden="true">${icon(p.iconName)}</span>
            <span class="offline-page-copy"><a href="${esc(p.href)}">${esc(p.label)}</a><small>${esc(p.note)}</small></span>
          </li>`).join('')}
        </ul>
        <p class="section-fineprint">${icon('info')} The list is the same for every visitor because the site saves these files together.</p>
      </section>
      <div class="offline-side">
        <section class="panel offline-lib-panel" aria-labelledby="offline-lib-title">
          <div class="panel-title-row"><h2 id="offline-lib-title">${icon('library')} Games saved in your library</h2></div>
          <p class="offline-lib-count"><strong data-offline-library-count>${libCount}</strong> <span>${libCount === 1 ? 'game' : 'games'} saved in your library on this device.</span></p>
          <a class="btn btn-ghost btn-sm" href="#/library" data-offline-library-link>${icon('library')} Open My Library ${icon('arrow-right')}</a>
        </section>
        <section class="panel offline-how" aria-labelledby="offline-how-title">
          <div class="panel-title-row"><h2 id="offline-how-title">${icon('info')} How offline works</h2></div>
          <ol class="offline-how-list">
            <li>When you open FlipPlayd while online, the browser saves the site files on this device: the page, the styles, the scripts and the art.</li>
            <li>When you have no connection, the browser loads those saved files. The pages in the list open from the saved copy.</li>
            <li>Your favorites, library, notes, reviews, queue and collections stay in this browser's own storage. They are not sent anywhere.</li>
            <li>A page or file that was not saved yet needs the internet. When you are back online, reload the page so the saved copy can update.</li>
          </ol>
        </section>
      </div>
    </div>
  </div>`;
  return {
    title: 'Saved on this device', html,
    mount(root) {
      const panel = root.querySelector('[data-offline-status-panel]');
      const apply = () => {
        if (!panel) return;
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        panel.classList.toggle('is-offline', offline);
        panel.dataset.offlineNow = offline ? 'offline' : 'online';
        const copy = panel.querySelector('.offline-status-copy');
        if (copy) copy.innerHTML = statusHTML();
      };
      /* Check for updates: remove this site's saved copy, then reload the page so the
         browser fetches fresh files and saves them again. Other site caches stay. */
      const checkMsg = root.querySelector('[data-offline-check-msg]');
      const onCheck = async (event) => {
        const btn = event.target && event.target.closest ? event.target.closest('[data-offline-check-updates]') : null;
        if (!btn) return;
        event.preventDefault();
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
        if (checkMsg) checkMsg.textContent = 'Clearing the saved copy…';
        let removed = 0;
        try {
          if (typeof caches !== 'undefined' && caches && typeof caches.keys === 'function') {
            const keys = await caches.keys();
            const mine = keys.filter((k) => String(k).indexOf(OFFLINE_CACHE_PREFIX) === 0);
            await Promise.all(mine.map((k) => caches.delete(k)));
            removed = mine.length;
          }
        } catch (err) { /* the reload still fetches fresh files */ }
        try { window.localStorage.removeItem(OFFLINE_SAVED_KEY); } catch (err) { /* ignore */ }
        if (checkMsg) checkMsg.textContent = removed ? 'Saved copy cleared. Reloading…' : 'Reloading…';
        window.location.reload();
      };
      if (root && root.addEventListener) root.addEventListener('click', onCheck);
      window.addEventListener('online', apply);
      window.addEventListener('offline', apply);
      return () => {
        if (root && root.removeEventListener) root.removeEventListener('click', onCheck);
        window.removeEventListener('online', apply);
        window.removeEventListener('offline', apply);
      };
    },
  };
}
