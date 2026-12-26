// FlipPlayd — global click actions. Uses one delegated handler for every view.

import { store, uid, applyThemeFlags, syncFromStorage } from './store.js';
import { navigate, refresh, getCurrent } from './router.js';
import { toast } from './toast.js';
import { getGame, getPerson, esc, fmtInt, compact, genreOf } from './ui.js';
import { icon } from './icons.js';
import { surprisePick } from './views/daily-pick.js';
import { togglePlayLater, removePlayLater, clearPlayLater, syncPlayLaterButtons } from './views/play-later.js';
import { addToQueue, removeFromQueue, clearQueue, takeNextFromQueue, isQueued, syncQueueButtons, moveInQueue, readQueue } from './views/play-queue.js';
import { toggleTheme, getTheme, setTheme, getSkin } from './theme.js';
import { toggleFollowing, syncFollowButtons } from './views/following.js';
import { clearLocalData } from './views/settings.js';
import { openResetDataDialog } from './views/settings-reset.js';
import { openCommandPalette, openShortcuts } from './views/command-palette.js';
import { setAccent } from './theme-accent.js';
import { openPinModal } from './views/pinned-games.js';
import { downloadGameCard, downloadShareCard } from './views/game-card.js';
import { downloadProfileCard } from './views/profile-card.js';
import { openTour } from './views/tour.js';
import { undoReport } from './views/game-reviews-panel.js';
import { downloadCollectionShareCard } from './views/game-card.js';
import { readCustomCollections, saveCustomCollection } from './views/custom-collections.js';
import { syncUpNextRow } from './views/home-up-next.js';
import { ITEM_MAP, BUNDLES } from './data/avatar.js';
import { GAMES, GAME_MAP, COLLECTION_MAP } from './data/games.js';
import { GROUP_MAP, EVENT_MAP } from './data/social.js';

function eventById(id) {
  return EVENT_MAP[id] || null;
}
import { STUDIO_ASSET_MAP, TEMPLATE_MAP } from './data/creator.js';
import * as modals from './modals.js';
import { clearLocalEvents } from './views/notifications-local.js';
import { logCoins } from './views/coin-log.js';

function rerender(opts = {}) {
  refresh({ scroll: false, preserveFocus: opts.preserveFocus !== false });
}

/* ------------------------------------------------------------------ Game detail page helpers
   Every game in the catalog has a detail page (#/game/<id>). The launcher popup is the
   fallback for any game whose page cannot load: modals.js tries to import the page module,
   and when that import fails it sets this flag so Play opens the popup again. */
const gamePage = { module: null, failed: false, triedAt: 0, opened: new Set() };

export function setGamePageModule(mod) {
  gamePage.module = mod || null;
  gamePage.failed = !mod;
}

function pageDisabled() {
  return gamePage.failed || !gamePage.module;
}

/* "Play" always opens the demo launcher (popup) when the visitor is already on that game's page. */
function onGamePage(id) {
  const current = getCurrent();
  return Boolean(current && current.name === 'game' && current.params && current.params.id === id);
}

function pageForId(id) {
  if (onGamePage(id)) return null;
  if (pageDisabled()) {
    /* The page file failed earlier (for example a short network drop). Try it again before
       using the popup, at most once a minute. */
    if (Date.now() - gamePage.triedAt > 60000) {
      gamePage.triedAt = Date.now();
      import('./views/game.js')
        .then((mod) => { setGamePageModule(mod); })
        .catch(() => {});
    }
    return null;
  }
  const mod = gamePage.module;
  const game = GAME_MAP[id];
  if (!game || typeof mod.ready !== 'function' || !mod.ready(game)) return null;
  return {
    samePage() {
      const current = getCurrent();
      return Boolean(current && current.name === 'game' && current.params && current.params.id === id);
    },
    freshKey(key) {
      const tag = `${id}|${key}`;
      const fresh = !gamePage.opened.has(tag);
      gamePage.opened.add(tag);
      return fresh;
    },
  };
}

/* Home page Favorites row: redraw it in place after a heart changes, so the row never shows
   a game that is no longer a favorite. (Home is the only view with this row.) */
function syncFavoritesRow() {
  const row = document.querySelector('[data-nh-favorites]');
  const current = getCurrent();
  if (!row || !current || current.name !== 'home') return;
  const games = (store.state.favorites || []).map((favId) => GAME_MAP[favId]).filter(Boolean);
  const head = row.querySelector('.nh-head h2');
  const grid = row.querySelector('.nh-grid--favorites');
  if (!games.length) {
    if (grid) grid.remove();
    if (head) head.textContent = 'Favorites';
    if (!row.querySelector('.nh-fav-empty')) {
      const empty = document.createElement('div');
      empty.className = 'nh-fav-empty';
      empty.innerHTML = `<span class="nh-fav-empty-icon" aria-hidden="true">${icon('heart')}</span><div><strong>No favorites yet</strong><p>Tap the heart on any game card or game page. Your favorites are saved in this browser and show up here.</p></div><a class="nh-fav-empty-link" href="#/games">Find a game ${icon('arrow-right')}</a>`;
      row.appendChild(empty);
    }
    return;
  }
  const empty = row.querySelector('.nh-fav-empty');
  if (empty) empty.remove();
  if (head) head.innerHTML = `Favorites <span class="nh-count">${games.length}</span>`;
  if (!grid || !favoritesCard) return;
  renderFavoritesInto(grid, games);
}

function renderFavoritesInto(grid, games) {
  /* One card layout for the whole app: the same function the Home page uses. */
  grid.innerHTML = games.map((game) => favoritesCard(game)).join('');
}

let favoritesCard = null;
export function setFavoritesCard(fn) {
  favoritesCard = typeof fn === 'function' ? fn : null;
}

function findGroup(id) {
  return store.state.customGroups.find((g) => g.id === id) || GROUP_MAP[id] || null;
}

async function copyText(text, successMessage) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      toast(successMessage);
    } else {
      throw new Error('Clipboard API unavailable');
    }
  } catch (err) {
    modals.openCopyFallback(text);
  }
}

async function handleDownloadApp() {
  const pwa = window.FlipPlaydPWA;
  if (!pwa) { modals.openInstallHelpModal(); return; }
  if (pwa.state().installed) { modals.openInstallHelpModal({ installed: true }); return; }
  const result = await pwa.prompt();
  if (result.outcome === 'accepted') {
    toast('FlipPlayd is installed. Open it from your home screen, desktop or app list.', { icon: 'download' });
    if (typeof pwa.syncButtons === 'function') pwa.syncButtons();
    return;
  }
  if (result.outcome === 'dismissed') {
    toast('Install cancelled. You can install FlipPlayd at any time.');
    return;
  }
  modals.openInstallHelpModal();
}

export async function handleAction(action, el, event) {
  const id = el.dataset.id || '';
  const state = store.state;

  switch (action) {
    /* ---------------------------------------------------------- Discovery */
    case 'toggle-favorite': {
      const game = GAME_MAP[id];
      if (!game) return;
      let added = false;
      store.update((s) => {
        if (s.favorites.includes(id)) s.favorites = s.favorites.filter((x) => x !== id);
        else { s.favorites.unshift(id); added = true; }
      });
      toast(added ? `${game.title} added to favorites.` : `${game.title} removed from favorites.`, { icon: added ? 'heart-fill' : 'heart' });
      const current = getCurrent();
      if (current && current.name === 'favorites') {
        rerender();
        break;
      }
      // Update every matching favorite control in place so scroll position and filters stay intact.
      document.querySelectorAll('[data-action="toggle-favorite"]').forEach((btn) => {
        if (btn.dataset.id !== id) return;
        btn.classList.toggle('is-active', added);
        btn.classList.toggle('is-fav', added);
        btn.setAttribute('aria-pressed', String(added));
        const svg = btn.querySelector('svg');
        if (svg) svg.outerHTML = icon(added ? 'heart-fill' : 'heart');
        const favText = btn.querySelector('.fav-text');
        if (favText) favText.textContent = added ? (btn.classList.contains('btn-hero-ghost') ? 'In favorites' : 'Saved to favorites') : 'Add to favorites';
        if (btn.classList.contains('gcard-fav')) btn.setAttribute('aria-label', `${added ? 'Remove' : 'Add'} ${game.title} ${added ? 'from' : 'to'} favorites`);
        if (btn.classList.contains('gd-fav')) {
          btn.setAttribute('aria-label', `${added ? 'Remove' : 'Add'} ${game.title} ${added ? 'from' : 'to'} favorites`);
          const label = btn.querySelector('.gd-fav-label');
          if (label) label.textContent = added ? 'In favorites' : 'Favorite';
        }
        btn.setAttribute('title', added ? 'Remove from favorites' : 'Add to favorites');
      });
      const note = document.querySelector('[data-gd-note]');
      if (note) note.textContent = added ? `${game.title} is in your favorites. Find it on the Home page and the Favorites page.` : `${game.title} was removed from your favorites.`;
      syncFavoritesRow();
      break;
    }
    /* Follow a game (wishlist): a Follow button on game cards and game pages. */
    case 'toggle-follow': {
      const fGame = GAME_MAP[id];
      if (!fGame) return;
      const res = toggleFollowing(id);
      if (!res.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      const currentF = getCurrent();
      if (currentF && currentF.name === 'following') { rerender(); break; }
      syncFollowButtons(id, res.on);
      toast(res.on ? `${fGame.title} followed. Find it on the Following page.` : `${fGame.title} removed from Following.`, { icon: res.on ? 'heart-fill' : 'heart' });
      break;
    }
    /* "Save for later" on a game page: add the game to the Play later queue, or take it out again. */
    case 'toggle-play-later': {
      const game = GAME_MAP[id];
      if (!game) return;
      const result = togglePlayLater(id, (gid) => Boolean(GAME_MAP[gid]));
      if (!result.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      syncPlayLaterButtons(id, result.on);
      const note = document.querySelector('[data-gd-note]');
      if (note) note.textContent = result.on ? `${game.title} is saved for later. Find it in Up next on the Home page.` : `${game.title} was removed from Up next.`;
      toast(result.on ? `${game.title} saved for later.` : `${game.title} removed from Up next.`, { icon: result.on ? 'bookmark-fill' : 'bookmark' });
      syncUpNextRow();
      break;
    }
    /* The "x" on an Up next card: take that one game out of the queue. */
    case 'remove-play-later': {
      const game = GAME_MAP[id];
      const result = removePlayLater(id, (gid) => Boolean(GAME_MAP[gid]));
      if (!result.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      const current = getCurrent();
      const hub = Boolean(current && current.name === 'play-later');
      if (result.removed) toast(`${game ? game.title : 'The game'} removed from ${hub ? 'Play later' : 'Up next'}.`, { icon: 'bookmark' });
      if (hub) { rerender(); break; }
      syncUpNextRow();
      break;
    }
    /* The sun/moon button in the top bar: switch between the light and dark theme. */
    case 'toggle-theme': {
      const next = toggleTheme();
      toast(next === 'dark' ? 'Dark theme on.' : 'Light theme on.', { icon: next === 'dark' ? 'moon' : 'sun' });
      if (getCurrent().path === '/settings') refresh({ scroll: false });
      break;
    }
    /* Settings: accent colour (blue, green, purple, orange). Saved on this device. */
    case 'set-accent': {
      const id = setAccent(el && el.dataset.accentValue);
      if (id) {
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        /* Keep the saved site data in step, so the accent stays after a reload even with no local save yet. */
        try {
          const raw = window.localStorage.getItem('flipplayd:site:v1');
          if (raw) {
            const saved = JSON.parse(raw);
            if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
              Object.keys(store.state).forEach((key) => { saved[key] = store.state[key]; });
              if (saved.settings && typeof saved.settings === 'object') saved.settings.accent = id;
              window.localStorage.setItem('flipplayd:site:v1', JSON.stringify(saved));
              syncFromStorage();
            }
          }
        } catch (err) { /* the accent key is still saved */ }
        toast(`${id.charAt(0).toUpperCase() + id.slice(1)} accent colour on.`, { icon: 'palette' });
      }
      break;
    }
    /* Settings: "Keyboard shortcuts" button opens the list in the command palette. */
    case 'open-shortcuts': {
      const opened = openShortcuts();
      if (opened && opened.focusInput) opened.focusInput();
      break;
    }
    /* Game page: small local "Report a problem" form. */
    case 'report-game-problem': {
      const rpGame = GAME_MAP[el.dataset.gameId];
      if (rpGame) modals.openGameProblemModal(rpGame);
      break;
    }
    /* Settings: pick Light or Dark directly. */
    case 'set-theme': {
      const want = (el && el.dataset.themeValue) === 'dark' ? 'dark' : 'light';
      if (getTheme() !== want || getSkin()) {
        const next = setTheme(want);
        toast(next === 'dark' ? 'Dark theme on.' : 'Light theme on.', { icon: next === 'dark' ? 'moon' : 'sun' });
      }
      if (getCurrent().path === '/settings') refresh({ scroll: false });
      break;
    }
    /* Settings: clear my local data. Ask once, then wipe with a fresh start. */
    case 'clear-local-data': {
      modals.confirmDialog({
        eyebrow: 'CLEAR MY LOCAL DATA', title: 'Clear all data saved in this browser?',
        message: 'Favorites, Play Later, library progress, coins, messages, outfits, settings, theme and the tour flag on this device will be removed. This cannot be undone.',
        confirmLabel: 'Clear my local data', cancelLabel: 'Keep my data', danger: true, iconName: 'trash',
        onConfirm: () => {
          clearLocalData();
          store.reset();
          applyThemeFlags(store.state);
          try { window.dispatchEvent(new CustomEvent('flipplayd:notifications-changed')); } catch (err) { /* ignore */ }
          toast('Local data cleared. FlipPlayd starts fresh on this device.', { icon: 'trash' });
          navigate('/home');
        },
      });
      break;
    }
    /* Settings: open the first-visit tour again. */
    case 'open-tour': {
      openTour(0);
      break;
    }
    /* "Clear" on the Up next row: ask Yes or No, then empty the queue. */
    case 'clear-play-later': {
      const count = document.querySelectorAll('[data-nh-upnext] .nh-card').length;
      if (!count) return;
      modals.confirmDialog({
        eyebrow: 'UP NEXT', title: 'Clear your Up next list?',
        message: `This removes ${count === 1 ? 'the game' : `all ${count} games`} from Up next. Your favorites, library, ratings and reviews stay.`,
        confirmLabel: 'Yes, clear', cancelLabel: 'No', iconName: 'bookmark',
        onConfirm: () => {
          const result = clearPlayLater((gid) => Boolean(GAME_MAP[gid]));
          if (!result.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
          toast('Up next is empty.', { icon: 'bookmark' });
          syncUpNextRow();
        },
      });
      break;
    }
    /* Collections: "Play all" adds every game in the collection to the play queue (no duplicates) and opens the queue. */
    case 'play-collection': {
      const ids = String(el.dataset.games || '').split(',').map((g) => g.trim()).filter((g) => GAME_MAP[g]);
      if (!ids.length) { toast('This collection has no games yet.', { icon: 'info' }); break; }
      let added = 0;
      ids.forEach((gid) => { if (addToQueue(gid).added) added += 1; });
      const skipped = ids.length - added;
      if (added && skipped) toast(`${added} ${added === 1 ? 'game' : 'games'} added to your queue. ${skipped} already in the queue.`, { icon: 'list' });
      else if (added) toast(`${added} ${added === 1 ? 'game' : 'games'} added to your queue.`, { icon: 'list' });
      else toast('All games in this collection are already in your queue.', { icon: 'list' });
      navigate('/queue');
      break;
    }
    /* Collections: "Play unplayed" adds only the games not played yet to the play queue and opens the queue. */
    case 'play-unplayed': {
      const ids = String(el.dataset.games || '').split(',').map((g) => g.trim()).filter((g) => GAME_MAP[g]);
      if (!ids.length) { toast('You have played every game in this collection.', { icon: 'check' }); break; }
      let added = 0;
      ids.forEach((gid) => { if (addToQueue(gid).added) added += 1; });
      const skipped = ids.length - added;
      if (added && skipped) toast(`${added} unplayed ${added === 1 ? 'game' : 'games'} added to your queue. ${skipped} already in the queue.`, { icon: 'list' });
      else if (added) toast(`${added} unplayed ${added === 1 ? 'game' : 'games'} added to your queue.`, { icon: 'list' });
      else toast('The unplayed games are already in your queue.', { icon: 'list' });
      navigate('/queue');
      break;
    }
    /* Play queue: add or take out one game from cards and game pages. */
    case 'toggle-queue': {
      const qGame = GAME_MAP[id];
      if (!qGame) return;
      const was = isQueued(id);
      const result = was ? removeFromQueue(id) : addToQueue(id);
      if (!result.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      const on = !was;
      syncQueueButtons(id, on);
      const currentQ = getCurrent();
      if (currentQ && currentQ.name === 'queue') { rerender(); break; }
      toast(on ? `${qGame.title} added to your queue.` : `${qGame.title} removed from your queue.`, { icon: on ? 'list' : 'x' });
      break;
    }
    case 'queue-remove': {
      const qGame = GAME_MAP[id];
      const result = removeFromQueue(id);
      if (!result.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      syncQueueButtons(id, false);
      if (getCurrent() && getCurrent().name === 'queue') rerender();
      toast(`${qGame ? qGame.title : 'The game'} removed from your queue.`, { icon: 'x' });
      break;
    }
    /* Play queue: move one game up or down in the order. */
    case 'queue-up':
    case 'queue-down': {
      const result = moveInQueue(id, action === 'queue-up' ? -1 : 1);
      if (!result.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      if (!result.moved) return;
      if (getCurrent() && getCurrent().name === 'queue') { rerender(); return; }
      break;
    }
    /* Play queue: "Clear queue" asks first, then empties the queue. */
    case 'queue-clear': {
      const count = document.querySelectorAll('[data-queue-item]').length;
      if (!count) return;
      modals.confirmDialog({
        eyebrow: 'PLAY QUEUE', title: 'Clear your play queue?',
        message: `This removes ${count === 1 ? 'the game' : `all ${count} games`} from your queue. Your favorites, library and saved collections stay.`,
        confirmLabel: 'Yes, clear queue', cancelLabel: 'No', iconName: 'trash', danger: true,
        onConfirm: () => {
          const result = clearQueue();
          if (!result.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
          toast('Play queue is empty.', { icon: 'list' });
          rerender();
        },
      });
      break;
    }
    /* Play queue: "Save queue as collection" asks first, then makes a new collection from the
       queue (saved in flipplayd:collections:v1) and clears the queue. */
    case 'queue-save-collection': {
      const ids = readQueue();
      const count = ids.length;
      if (!count) { toast('Your queue is empty. Add a game first.', { icon: 'info' }); rerender(); break; }
      modals.confirmDialog({
        eyebrow: 'PLAY QUEUE', title: 'Save the queue as a collection?',
        message: `This makes a new collection called “Play queue” with ${count === 1 ? 'the game' : `all ${count} games`} in your queue. Then it clears your queue. Favorites, library and other collections stay.`,
        confirmLabel: 'Save and clear queue', cancelLabel: 'Cancel', iconName: 'layers',
        onConfirm: () => {
          const saved = saveCustomCollection('', 'Play queue', ids);
          if (!saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
          const cleared = clearQueue();
          if (!cleared.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
          toast(`“${saved.name}” saved with ${count} ${count === 1 ? 'game' : 'games'}. The queue is empty.`, { icon: 'layers' });
          rerender({ preserveFocus: false });
        },
      });
      break;
    }
    /* Play queue: open the first game, then take it out of the queue. */
    case 'queue-start-next': {
      const next = takeNextFromQueue();
      const nextGame = next.id ? GAME_MAP[next.id] : null;
      if (!nextGame) { toast('Your queue is empty. Add a game first.', { icon: 'info' }); rerender(); break; }
      if (!next.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      toast(`Starting ${nextGame.title}. It left your queue.`, { icon: 'play' });
      navigate(`/game/${encodeURIComponent(nextGame.id)}?play=${encodeURIComponent(nextGame.id)}`);
      break;
    }
    /* Game page "Play next": drop this game off the queue, take the next game off the queue and open it. */
    case 'play-next': {
      const current = GAME_MAP[id] || null;
      const fromId = id || '';
      if (fromId && readQueue().includes(fromId)) {
        const drop = removeFromQueue(fromId);
        if (!drop.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      }
      const next = takeNextFromQueue();
      const nextGame = next.id ? GAME_MAP[next.id] : null;
      if (!nextGame) { toast('Your play queue is empty.', { icon: 'info' }); rerender({ preserveFocus: false }); break; }
      if (!next.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      toast(current ? `${current.title} left your queue. Next up: ${nextGame.title}.` : `Next up: ${nextGame.title}.`, { icon: 'arrow-right' });
      navigate(`/game/${encodeURIComponent(nextGame.id)}`);
      break;
    }
    case 'surprise-me': {
      /* A random game from the catalog, but never the game that is open now.
         See views/daily-pick.js. Works offline: the list is in the page data. */
      const cur = getCurrent();
      const openId = cur && cur.name === 'game' && cur.params ? cur.params.id : '';
      const pick = surprisePick(openId);
      if (!pick) break;
      toast(`Surprise pick: ${pick.title}. Explore something new!`, { icon: 'sparkles' });
      /* A replace: the address changes at once and the game page is drawn even if the router is busy. */
      navigate(`/game/${pick.id}`, { replace: true });
      break;
    }
    case 'shuffle-rotation': {
      store.update((s) => { s.rotationSeed = (s.rotationSeed || 0) + 1; });
      toast('Discovery Rotation reshuffled. Fresh picks are now in the rotation.', { icon: 'shuffle' });
      rerender();
      break;
    }
    /* The launcher popup is the fallback. When a game has a detail page, the button opens
       that page first; a second press on the same page (or ?play=<id>) opens the launcher. */
    case 'play-game': {
      const game = GAME_MAP[id];
      const page = pageForId(id);
      if (game && !pageDisabled() && page) {
        /* Card buttons open the game page. A second press on that page opens the demo launcher. */
        const key = el.dataset.playKey || `btn:${id}`;
        if (page.samePage()) {
          modals.openLauncherModal(game.id);
        } else if (el.dataset.playFrom === 'home') {
          navigate(`/game/${game.id}?play=${encodeURIComponent(game.id)}`);
        } else {
          navigate(`/game/${game.id}?open=${encodeURIComponent(key)}`);
        }
        break;
      }
      /* Fallback: a game without a page keeps the popup. On a game page, play the game that page shows. */
      const current = getCurrent();
      const pageGameId = current && current.name === 'game' && current.params ? current.params.id : '';
      modals.openLauncherModal(GAME_MAP[pageGameId] ? pageGameId : id);
      break;
    }
    case 'open-info': {
      modals.openInfoModal(el.dataset.topic || 'about');
      break;
    }
    /* New-UI home: an art tile opens the game page, or a short event dialog when the tile has no game. */
    case 'nh-open': {
      const href = el.dataset.href || '';
      const gameId = href.indexOf('#/game/') === 0 ? href.slice(7) : '';
      if (gameId && GAME_MAP[gameId]) navigate(`/game/${gameId}`);
      else modals.openHomeEventModal(eventById(el.dataset.event));
      break;
    }
    case 'nh-open-event': {
      modals.openHomeEventModal(eventById(id));
      break;
    }
    case 'download-app': {
      await handleDownloadApp();
      break;
    }
    case 'open-coins': {
      modals.openCoinsModal();
      break;
    }
    case 'open-search': {
      openCommandPalette();
      break;
    }
    case 'open-profile-edit': {
      modals.openProfileEditModal();
      break;
    }
    /* Settings: "Reset my data" asks first, then clears the flipplayd keys and reloads. */
    case 'reset-my-data': {
      openResetDataDialog();
      break;
    }
    case 'open-report': {
      modals.openReportModal(el.dataset.context || 'this page');
      break;
    }
    case 'share-page': {
      await copyText(window.location.href, 'Page link copied to clipboard.');
      break;
    }
    case 'gd-share': {
      await copyText(el.dataset.url || window.location.href, 'Game link copied. Share it with friends.');
      break;
    }
    case 'copy-text': {
      await copyText(el.dataset.text || window.location.href, el.dataset.message || 'Copied to clipboard.');
      break;
    }

    /* ---------------------------------------------------------- Friends & requests */
    case 'add-friend': {
      /* Friends on this device: Add friend saves the player in friends at once. No server is used. */
      const person = getPerson(id, state);
      if (!person || state.friends.includes(id)) return;
      store.update((s) => {
        s.requests = s.requests.filter((r) => r.userId !== id);
        if (!s.friends.includes(id)) s.friends.push(id);
      });
      toast(`${person.name} is now your friend (saved on this device).`, { icon: 'user-plus' });
      rerender();
      break;
    }
    case 'accept-request': {
      const req = state.requests.find((r) => r.id === id);
      if (!req) return;
      const person = getPerson(req.userId, state);
      store.update((s) => {
        s.requests = s.requests.filter((r) => r.id !== id);
        if (!s.friends.includes(req.userId)) s.friends.push(req.userId);
      });
      toast(`You and ${person.name} are now friends.`, { icon: 'user-check' });
      rerender();
      break;
    }
    case 'decline-request': {
      const req = state.requests.find((r) => r.id === id);
      if (!req) return;
      store.update((s) => { s.requests = s.requests.filter((r) => r.id !== id); });
      toast('Friend request declined.', { icon: 'x' });
      rerender();
      break;
    }
    case 'cancel-request': {
      store.update((s) => { s.requests = s.requests.filter((r) => r.id !== id); });
      toast('Friend request cancelled.', { icon: 'x' });
      rerender();
      break;
    }
    case 'remove-friend': {
      const person = getPerson(id, state);
      modals.confirmDialog({
        eyebrow: 'FRIENDS', title: `Remove ${person.name}?`,
        message: 'They will be removed from your friends list and any party invite will be cancelled. You can send a new request later.',
        confirmLabel: 'Remove friend', iconName: 'user-x', danger: true,
        onConfirm: () => {
          store.update((s) => {
            s.friends = s.friends.filter((f) => f !== id);
            if (s.party) {
              s.party.memberIds = s.party.memberIds.filter((m) => m !== id);
              s.party.invitedIds = s.party.invitedIds.filter((m) => m !== id);
            }
          });
          toast(`${person.name} removed from friends.`);
          rerender({ preserveFocus: false });
        },
      });
      break;
    }
    case 'block-user': {
      const person = getPerson(id, state);
      modals.confirmDialog({
        eyebrow: 'SAFETY', title: `Block ${person.name}?`,
        message: 'Blocking removes them from your friends list and cancels party invites. The block list stays in this browser.',
        confirmLabel: 'Block player', iconName: 'shield', danger: true,
        onConfirm: () => {
          store.update((s) => {
            if (!s.blocked.includes(id)) s.blocked.push(id);
            s.friends = s.friends.filter((f) => f !== id);
            s.requests = s.requests.filter((r) => r.userId !== id);
            if (s.party) {
              s.party.memberIds = s.party.memberIds.filter((m) => m !== id);
              s.party.invitedIds = s.party.invitedIds.filter((m) => m !== id);
            }
          });
          toast(`${person.name} has been blocked on this device.`, { icon: 'shield' });
          rerender({ preserveFocus: false });
        },
      });
      break;
    }
    case 'unblock-user': {
      store.update((s) => { s.blocked = s.blocked.filter((b) => b !== id); });
      toast('Player unblocked.');
      rerender();
      break;
    }

    /* ---------------------------------------------------------- Party */
    case 'start-party': {
      const now = new Date().toISOString();
      store.update((s) => {
        s.party = {
          id: uid('party'), name: `${s.user.displayName}'s Party`, hostId: 'me', gameId: 'tower-rush',
          memberIds: ['me'], invitedIds: [], privacy: 'friends', createdAt: now,
          messages: [{ id: uid('pm'), from: 'system', text: 'Party created. Invite friends to join. This party is stored in your browser only.', at: now }],
        };
      });
      toast('Party started. Only friends can be invited by default.', { icon: 'users' });
      rerender({ preserveFocus: false });
      break;
    }
    case 'invite-party': {
      if (!state.party) { toast('Start a party first.', { type: 'info' }); return; }
      const person = getPerson(id, state);
      if (state.party.memberIds.includes(id)) { toast(`${person.name} is already in the party.`, { type: 'info' }); return; }
      if (state.party.invitedIds.includes(id)) { toast(`${person.name} already has an invite.`, { type: 'info' }); return; }
      store.update((s) => { s.party.invitedIds.push(id); });
      toast(`Invited ${person.name} to your party.`, { icon: 'send' });
      rerender();
      break;
    }
    case 'cancel-party-invite': {
      store.update((s) => { if (s.party) s.party.invitedIds = s.party.invitedIds.filter((i) => i !== id); });
      toast('Party invite cancelled.');
      rerender();
      break;
    }
    case 'remove-party-member': {
      const person = getPerson(id, state);
      store.update((s) => { if (s.party) s.party.memberIds = s.party.memberIds.filter((m) => m !== id); });
      toast(`${person.name} removed from the party.`);
      rerender();
      break;
    }
    case 'suggest-party-game': {
      if (!state.party) return;
      const pool = ['tower-rush', 'aqua-arena', 'byte-brawl', 'mystery-mansion', 'speed-legends', 'build-explore', 'skyforge-saga', 'hoop-heroes', 'cozy-cafe', 'deep-sea-odyssey'].filter((g) => g !== state.party.gameId);
      const previous = state.party.gameId;
      const next = pool[Math.floor(Math.random() * pool.length)];
      store.update((s) => { s.party.gameId = next; });
      toast(`Party game changed from ${GAME_MAP[previous] ? GAME_MAP[previous].title : 'the queue'} to ${GAME_MAP[next].title}.`, { icon: 'shuffle' });
      rerender();
      break;
    }
    case 'leave-party': {
      modals.confirmDialog({
        eyebrow: 'PARTY', title: 'Leave this party?',
        message: 'You will leave the party and return to the party start screen. The party chat will be removed from this browser.',
        confirmLabel: 'Leave party', danger: true, iconName: 'users',
        onConfirm: () => {
          store.update((s) => { s.party = null; });
          toast('You left the party.');
          rerender({ preserveFocus: false });
        },
      });
      break;
    }

    /* ---------------------------------------------------------- Notifications & events */
    case 'notification-open': {
      const note = state.notifications.find((n) => n.id === id);
      if (!note) return;
      store.update((s) => { const n = s.notifications.find((x) => x.id === id); if (n) n.read = true; });
      if (note.link) navigate(note.link);
      else rerender();
      break;
    }
    case 'mark-all-read': {
      store.update((s) => { s.notifications.forEach((n) => { n.read = true; }); });
      toast('All notifications marked as read.');
      rerender();
      break;
    }
    case 'clear-all-notifications': {
      modals.confirmDialog({
        eyebrow: 'NOTIFICATIONS', title: 'Clear all notifications?',
        message: 'This removes every notification from this browser. It cannot be undone.',
        confirmLabel: 'Clear all', danger: true, iconName: 'trash',
        onConfirm: () => {
          store.update((s) => { s.notifications = []; });
          clearLocalEvents();
          toast('All notifications cleared.', { icon: 'check' });
          rerender({ preserveFocus: false });
        },
      });
      break;
    }
    case 'toggle-interest': {
      const ev = EVENT_MAP[id];
      if (!ev) return;
      const was = state.eventsInterested.includes(id);
      store.update((s) => {
        s.eventsInterested = was ? s.eventsInterested.filter((x) => x !== id) : [...s.eventsInterested, id];
      });
      toast(was ? `Removed interest from ${ev.title}.` : `Marked interested in ${ev.title}.`, { icon: 'star' });
      rerender();
      break;
    }
    case 'toggle-reminder': {
      const ev = EVENT_MAP[id];
      if (!ev) return;
      const was = state.eventsReminders.includes(id);
      store.update((s) => {
        s.eventsReminders = was ? s.eventsReminders.filter((x) => x !== id) : [...s.eventsReminders, id];
      });
      toast(was ? 'Event reminder removed.' : 'Reminder saved on this device. Push and email delivery are not connected yet.', { icon: was ? 'bell' : 'bell' });
      rerender();
      break;
    }

    /* ---------------------------------------------------------- Groups */
    case 'join-group': {
      const group = findGroup(id);
      if (!group) return;
      store.update((s) => { if (!s.groupsJoined.includes(id)) s.groupsJoined.push(id); });
      toast(`You joined ${group.name}.`, { icon: 'users' });
      rerender();
      break;
    }
    case 'leave-group': {
      const group = findGroup(id);
      if (!group) return;
      modals.confirmDialog({
        eyebrow: 'GROUPS', title: `Leave ${group.name}?`,
        message: 'You will stop seeing this group in your joined list. You can join again later.',
        confirmLabel: 'Leave group', danger: true, iconName: 'users',
        onConfirm: () => {
          store.update((s) => { s.groupsJoined = s.groupsJoined.filter((g) => g !== id); });
          toast(`You left ${group.name}.`);
          rerender({ preserveFocus: false });
        },
      });
      break;
    }
    case 'like-post': {
      store.update((s) => {
        s.likedPosts = s.likedPosts.includes(id) ? s.likedPosts.filter((p) => p !== id) : [...s.likedPosts, id];
      });
      rerender();
      break;
    }
    case 'create-group': {
      modals.openGroupCreateModal();
      break;
    }
    case 'follow-creator': {
      const person = getPerson(id, state);
      const was = state.follows.includes(id);
      store.update((s) => { s.follows = was ? s.follows.filter((c) => c !== id) : [...s.follows, id]; });
      toast(was ? `Unfollowed ${person.name}.` : `Following ${person.name}.`, { icon: was ? 'user-x' : 'user-check' });
      rerender();
      break;
    }
    case 'save-collection': {
      const col = COLLECTION_MAP[id];
      if (!col) return;
      const was = state.collectionsSaved.includes(id);
      store.update((s) => { s.collectionsSaved = was ? s.collectionsSaved.filter((c) => c !== id) : [...s.collectionsSaved, id]; });
      toast(was ? `Removed “${col.title}” from saved collections.` : `Saved “${col.title}” to your collections.`, { icon: was ? 'bookmark' : 'bookmark-fill' });
      rerender();
      break;
    }

    /* ---------------------------------------------------------- Library */
    case 'remove-library': {
      const game = GAME_MAP[id];
      if (!game) return;
      store.update((s) => { s.library = s.library.filter((e) => e.gameId !== id); });
      toast(`${game.title} removed from My Library.`);
      rerender({ preserveFocus: false });
      break;
    }

    /* ---------------------------------------------------------- Avatar & outfits */
    case 'select-avatar-base': {
      if (!state.avatar) return;
      store.update((s) => { s.avatar.base = id; });
      rerender({ preserveFocus: false });
      break;
    }
    case 'select-avatar-color': {
      store.update((s) => { s.avatar.color = id; });
      rerender({ preserveFocus: false });
      break;
    }
    case 'equip-item': {
      const item = ITEM_MAP[id];
      if (!item) return;
      if (!state.owned.includes(id)) { toast('You do not own this item yet. Find it in the Marketplace.', { type: 'info', icon: 'lock' }); return; }
      store.update((s) => { s.avatar[item.slot] = id; });
      toast(`${item.name} equipped.`, { icon: 'check' });
      rerender({ preserveFocus: false });
      break;
    }
    case 'unequip-item': {
      const item = ITEM_MAP[id];
      if (!item) return;
      if (item.slot !== 'accessory') return;
      store.update((s) => { s.avatar.accessory = null; });
      toast(`${item.name} removed.`, { icon: 'x' });
      rerender({ preserveFocus: false });
      break;
    }
    case 'apply-outfit': {
      const outfit = state.outfits.find((o) => o.id === id);
      if (!outfit) return;
      store.update((s) => {
        s.avatar = { base: outfit.base, color: outfit.color, clothing: outfit.clothing, accessory: outfit.accessory, animation: outfit.animation, emote: outfit.emote };
      });
      toast(`Outfit “${outfit.name}” applied.`);
      rerender({ preserveFocus: false });
      break;
    }
    case 'delete-outfit': {
      const outfit = state.outfits.find((o) => o.id === id);
      if (!outfit) return;
      store.update((s) => { s.outfits = s.outfits.filter((o) => o.id !== id); });
      toast(`Outfit “${outfit.name}” deleted.`);
      rerender();
      break;
    }
    case 'open-save-outfit': {
      const count = state.outfits.length;
      const modal = modals.openModal({
        eyebrow: 'SAVED OUTFITS', title: 'Save this look', size: 'sm',
        html: `
          <form class="form-stack" id="outfit-form" novalidate>
            <div class="field-group">
              <label class="field-label" for="outfit-name">Outfit name</label>
              <input class="input" id="outfit-name" name="name" type="text" maxlength="28" value="Look ${count + 1}" required data-autofocus>
            </div>
            <p class="form-error" id="outfit-error" role="alert" hidden></p>
            <div class="inline-note">${icon('info')}<div>Your current base, colour, clothing, accessory, animation and emote are saved together.</div></div>
            <div class="modal-actions">
              <button class="btn btn-primary" type="submit">${icon('bookmark')} Save outfit</button>
              <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
            </div>
          </form>`,
        onMount: (body) => {
          const form = body.querySelector('#outfit-form');
          const err = body.querySelector('#outfit-error');
          form.addEventListener('submit', (ev) => {
            ev.preventDefault();
            const name = String(new FormData(form).get('name') || '').trim();
            if (name.length < 2) { err.textContent = 'Give your outfit a name of at least 2 characters.'; err.hidden = false; return; }
            if (store.state.outfits.length >= 8) { err.textContent = 'You can save up to 8 outfits in this browser. Delete one to make room.'; err.hidden = false; return; }
            store.update((s) => {
              s.outfits.unshift({ id: uid('outfit'), name, ...s.avatar });
            });
            modals.closeModal({ restoreFocus: false });
            toast(`Outfit “${name}” saved.`);
            rerender({ preserveFocus: false });
          });
        },
      });
      return modal;
    }

    /* ---------------------------------------------------------- Marketplace */
    case 'buy-item': {
      const item = ITEM_MAP[id];
      if (!item) return;
      if (state.owned.includes(id)) { toast(`${item.name} is already in your inventory.`, { type: 'info' }); return; }
      if (state.coins < item.price) { modals.openInsufficientCoinsModal(item.price - state.coins, state.coins); return; }
      store.update((s) => { s.coins -= item.price; s.owned.push(id); });
      toast(`Purchased ${item.name} for ${fmtInt(item.price)} Flip Coins.`);
      rerender({ preserveFocus: false });
      break;
    }
    case 'buy-bundle': {
      const bundle = BUNDLES.find((b) => b.id === id);
      if (!bundle) return;
      const missing = bundle.items.filter((itemId) => !state.owned.includes(itemId));
      if (!missing.length) { toast('You already own everything in this bundle.', { type: 'info' }); return; }
      if (state.coins < bundle.price) { modals.openInsufficientCoinsModal(bundle.price - state.coins, state.coins); return; }
      store.update((s) => { s.coins -= bundle.price; missing.forEach((itemId) => s.owned.push(itemId)); });
      toast(`Purchased ${bundle.name} for ${fmtInt(bundle.price)} Flip Coins.`);
      rerender({ preserveFocus: false });
      break;
    }
    case 'get-asset': {
      const asset = STUDIO_ASSET_MAP[id];
      if (!asset) return;
      if (state.savedAssets.includes(id)) { toast(`${asset.name} is already in your asset library.`, { type: 'info' }); return; }
      if (asset.price > 0 && state.coins < asset.price) { modals.openInsufficientCoinsModal(asset.price - state.coins, state.coins); return; }
      store.update((s) => {
        if (asset.price > 0) s.coins -= asset.price;
        s.savedAssets.push(id);
      });
      toast(asset.price > 0 ? `${asset.name} acquired for ${fmtInt(asset.price)} Flip Coins.` : `${asset.name} saved to your asset library.`, { icon: 'box' });
      rerender({ preserveFocus: false });
      break;
    }
    case 'open-asset-listing': {
      modals.openAssetListingModal();
      break;
    }

    /* ---------------------------------------------------------- Creator projects */
    case 'new-project': {
      toast('That feature is not available in this version. You can still browse your draft projects.');
      break;
    }
    case 'open-projects-picker': {
      toast('That feature is not available in this version.');
      break;
    }
    case 'open-project': {
      toast('That feature is not available in this version.');
      break;
    }
    case 'edit-project': {
      modals.openEditProjectModal(id);
      break;
    }
    case 'publish-project': {
      modals.openPublishModal(id);
      break;
    }
    case 'update-project': {
      modals.openUpdateModal(id);
      break;
    }
    case 'delete-project': {
      const project = state.projects.find((p) => p.id === id);
      if (!project) return;
      modals.confirmDialog({
        eyebrow: 'PROJECT MANAGEMENT', title: `Delete “${project.title}”?`,
        message: 'This removes the draft project from your local workspace, including its updates and analytics preview. This cannot be undone.',
        confirmLabel: 'Delete project', danger: true, iconName: 'trash',
        onConfirm: () => {
          store.update((s) => {
            s.projects = s.projects.filter((p) => p.id !== id);
            s.challengeEntries = s.challengeEntries.filter((e) => e.projectId !== id);
          });
          toast(`“${project.title}” deleted from your local workspace.`);
          rerender({ preserveFocus: false });
        },
      });
      break;
    }
    case 'open-tutorial': {
      toast('Tutorials are not available in this version.');
      break;
    }
    /* ---------------------------------------------------------- Command palette, pins, game card */
    case 'open-palette': {
      const opened = openCommandPalette();
      if (opened && opened.focusInput) opened.focusInput();
      break;
    }
    case 'pin-games': {
      openPinModal();
      break;
    }
    case 'download-game-card': {
      downloadGameCard(el.dataset.gameId ? (GAME_MAP[el.dataset.gameId] || null) || {} : {}, { plays: Number(el.dataset.plays) || 0 }).then((info) => {
        toast(`Game card saved: ${info.name} (${info.width} x ${info.height} PNG).`, { icon: 'download' });
      }).catch(() => {
        toast('The game card could not be saved here. Please try again.', { type: 'error', icon: 'alert' });
      });
      break;
    }
    /* Collection page "Share card": a PNG with the name, game count and first 3 game names. */
    case 'download-collection-card': {
      const colId = el.dataset.collectionId || '';
      const kind = el.dataset.colKind || '';
      let col = null;
      if (kind === 'custom') {
        const custom = readCustomCollections().find((c) => c.id === colId);
        if (custom) col = { id: custom.id, name: custom.name, games: (custom.games || []).map((gid) => GAME_MAP[gid]).filter(Boolean) };
      } else {
        const builtIn = COLLECTION_MAP[colId];
        if (builtIn) col = { id: builtIn.id, name: builtIn.title, games: (builtIn.games || []).map((gid) => GAME_MAP[gid]).filter(Boolean), accent: builtIn.accent };
      }
      if (!col) { toast('That collection card could not be made.', { type: 'error', icon: 'alert' }); break; }
      downloadCollectionShareCard(col).then((info) => {
        toast(`Collection card saved: ${info.name} (${info.width} x ${info.height} PNG).`, { icon: 'download' });
      }).catch(() => {
        toast('The collection card could not be saved here. Please try again.', { type: 'error', icon: 'alert' });
      });
      break;
    }
    /* Collection page "Copy game list": copies the game names in this collection, one per line. */
    case 'copy-collection-list': {
      const colId = el.dataset.collectionId || '';
      const kind = el.dataset.colKind || '';
      let ids = [];
      if (kind === 'custom') {
        const custom = readCustomCollections().find((c) => c.id === colId);
        ids = custom ? (custom.games || []) : [];
      } else {
        const builtIn = COLLECTION_MAP[colId];
        ids = builtIn ? (builtIn.games || []) : [];
      }
      const names = ids.map((gid) => GAME_MAP[gid]).filter(Boolean).map((game) => game.title);
      if (!names.length) { toast('This collection has no games to copy yet.', { icon: 'info' }); break; }
      await copyText(names.join('\n'), 'List copied');
      break;
    }
    /* Settings "Reported reviews": remove one report so the review shows again. */
    case 'undo-report': {
      const res = undoReport(id || '');
      if (!res.ok) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      toast(res.removed ? 'Report undone. The review shows again.' : 'That report was already gone.', { icon: 'flag' });
      rerender({ preserveFocus: false });
      break;
    }
    case 'download-share-card': {
      const shareGame = el.dataset.gameId ? (GAME_MAP[el.dataset.gameId] || null) : null;
      if (!shareGame) { toast('That game card could not be made.', { type: 'error', icon: 'alert' }); break; }
      downloadShareCard(shareGame, { plays: Number(el.dataset.plays) || 0, rating: Number(el.dataset.rating) || 0 }).then((info) => {
        toast(`Share card saved: ${info.name} (${info.width} x ${info.height} PNG).`, { icon: 'download' });
      }).catch(() => {
        toast('The share card could not be saved here. Please try again.', { type: 'error', icon: 'alert' });
      });
      break;
    }
    case 'download-profile-card': {
      downloadProfileCard(store.state).then((info) => {
        toast(`Profile card saved: ${info.name} (${info.width} x ${info.height} PNG).`, { icon: 'download' });
      }).catch(() => {
        toast('The profile card could not be saved here. Please try again.', { type: 'error', icon: 'alert' });
      });
      break;
    }

    /* ---------------------------------------------------------- Challenges */
    case 'join-challenge': {
      const title = el.dataset.title || 'the challenge';
      store.update((s) => { if (!s.joinedChallenges.includes(id)) s.joinedChallenges.push(id); });
      toast(`You joined ${title}. Register a draft project when you are ready.`, { icon: 'trophy' });
      rerender();
      break;
    }
    case 'leave-challenge': {
      modals.confirmDialog({
        eyebrow: 'CREATOR CHALLENGES', title: 'Leave this challenge?',
        message: 'Your joined status and any registered project entry will be removed from this local workspace.',
        confirmLabel: 'Leave challenge', danger: true, iconName: 'trophy',
        onConfirm: () => {
          store.update((s) => {
            s.joinedChallenges = s.joinedChallenges.filter((c) => c !== id);
            s.challengeEntries = s.challengeEntries.filter((e) => e.challengeId !== id);
          });
          toast('You left the challenge.');
          rerender({ preserveFocus: false });
        },
      });
      break;
    }
    case 'submit-challenge': {
      const select = document.getElementById(`challenge-project-${id}`);
      const projectId = select ? select.value : '';
      const project = store.state.projects.find((p) => p.id === projectId);
      if (!project) { toast('Create a draft project first, then register it here.', { type: 'info', icon: 'info' }); return; }
      store.update((s) => {
        if (!s.joinedChallenges.includes(id)) s.joinedChallenges.push(id);
        s.challengeEntries = s.challengeEntries.filter((e) => e.challengeId !== id);
        s.challengeEntries.push({ challengeId: id, projectId, at: new Date().toISOString() });
      });
      toast(`“${project.title}” registered for the challenge.`, { icon: 'trophy' });
      rerender();
      break;
    }
    case 'open-challenge': {
      modals.openChallengeModal(id);
      break;
    }

    /* ---------------------------------------------------------- Settings & misc */
    case 'reset-demo': {
      modals.confirmDialog({
        eyebrow: 'RESET SAVED DATA', title: 'Reset everything in this browser?',
        message: 'Favorites, library progress, avatar items, outfits, messages, groups, projects and settings will return to their starting state.',
        confirmLabel: 'Reset saved data', danger: true, iconName: 'refresh',
        onConfirm: () => {
          const before = Number(store.state.coins) || 0;
          store.reset();
          applyThemeFlags(store.state);
          logCoins((Number(store.state.coins) || 0) - before, 'reset', 'Saved data reset');
          toast('Saved data reset to its starting state.', { icon: 'refresh' });
          navigate('/home');
        },
      });
      break;
    }
    case 'open-new-message': {
      modals.openNewMessageModal();
      break;
    }
    case 'helpful-review': {
      store.update((s) => {
        if (s.reviewHelpful[id]) delete s.reviewHelpful[id];
        else s.reviewHelpful[id] = true;
      });
      rerender();
      break;
    }
    case 'delete-review': {
      const game = GAME_MAP[id];
      if (!state.reviews[id]) { toast('You have not written a review for this game.', { type: 'info' }); return; }
      modals.confirmDialog({
        eyebrow: 'YOUR REVIEW', title: 'Delete your review?',
        message: `${game ? `Your review for ${game.title}` : 'Your review'} will be removed. You can write a new one later.`,
        confirmLabel: 'Delete review', danger: true, iconName: 'trash',
        onConfirm: () => {
          store.update((s) => { delete s.reviews[id]; });
          toast('Your review was deleted.');
          rerender({ preserveFocus: false });
        },
      });
      break;
    }
    case 'account-info': {
      modals.openInfoModal('data');
      break;
    }
    default:
      break;
  }
}
