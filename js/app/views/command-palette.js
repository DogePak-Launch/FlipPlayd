// FlipPlayd — command palette. Ctrl+K (or Cmd+K), the top-bar search button and the
// "?" key open a keyboard-friendly overlay: pages first, then games, filtered as you type.
// Enter opens the first result, Escape closes, arrow keys move the highlight.
// "?" and the "Keyboard shortcuts" button open the same overlay on its shortcuts list.

import { icon, esc } from '../ui.js';
import { GAMES, GENRE_MAP } from '../data/games.js';
import { closeModal, openModal } from '../modals.js';
import { navigate } from '../router.js';

const PAGES = [
  { label: 'Home', hint: 'Your FlipPlayd dashboard', href: '#/home', iconName: 'home', keys: 'home dashboard start' },
  { label: 'Discover', hint: 'Find something unforgettable', href: '#/discover', iconName: 'compass', keys: 'discover explore games search' },
  { label: 'Pulse', hint: 'This week on FlipPlayd', href: '#/pulse', iconName: 'flame', keys: 'pulse this week new arrivals top rated most played spotlight your week' },
  { label: 'Friends', hint: 'All 8 friends and their activity', href: '#/friends', iconName: 'users', keys: 'friends follow activity feed' },
  { label: 'Weekly Challenges', hint: 'Four challenges that reset each week', href: '#/challenges', iconName: 'trophy', keys: 'challenges weekly coins rewards' },
  { label: 'Request a Game', hint: 'Ask for a game you want to play', href: '#/requests', iconName: 'send', keys: 'requests request a game most wanted wish' },
  { label: 'My Reviews', hint: 'Ratings and reviews you left', href: '#/reviews', iconName: 'message', keys: 'reviews my reviews ratings edit delete' },
  { label: 'Categories', hint: 'Browse games by category', href: '#/categories', iconName: 'grid', keys: 'categories genres' },
  { label: 'Collections', hint: 'Playlists for whole worlds', href: '#/collections', iconName: 'layers', keys: 'collections lists' },
  { label: 'Play Queue', hint: 'Games lined up to play next', href: '#/queue', iconName: 'list', keys: 'queue play next up next' },
  { label: 'Play Later', hint: 'Games you saved for later', href: '#/play-later', iconName: 'bookmark', keys: 'play later wishlist saved' },
  { label: 'Playtime', hint: 'Your playtime stats', href: '#/playtime', iconName: 'clock', keys: 'playtime stats time minutes' },
  { label: 'Achievements', hint: 'Badges you have earned', href: '#/achievements', iconName: 'trophy', keys: 'achievements badges trophies' },
  { label: 'Settings', hint: 'Theme, accent colour, text size, motion and data', href: '#/settings', iconName: 'sliders', keys: 'settings preferences options accent colour color' },
  { label: 'Help', hint: 'Answers and support', href: '#/help', iconName: 'info', keys: 'help faq support' },
];

/* Every keyboard shortcut the site has. */
export const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], also: 'Cmd K on Mac', label: 'Open or close the command palette (pages and games)' },
  { keys: ['?'], also: '', label: 'Show this list of keyboard shortcuts' },
  { keys: ['/'], also: '', label: 'Open search' },
  { keys: ['↑', '↓'], also: '', label: 'Move through the command palette results' },
  { keys: ['Enter'], also: '', label: 'Open the first or highlighted result' },
  { keys: ['Esc'], also: '', label: 'Close the palette or a dialog' },
  { keys: ['Tab'], also: '', label: 'Move to the next button, link or field' },
];

let openPalette = null;

/* True while the command palette is open. */
export function isPaletteOpen() {
  return Boolean(openPalette);
}

function resultsFor(query) {
  const q = String(query || '').trim().toLowerCase();
  const words = q ? q.split(/\s+/).filter(Boolean) : [];
  const pageHits = PAGES.filter((p) => !words.length || words.every((w) => `${p.label} ${p.keys}`.toLowerCase().includes(w)))
    .map((p) => ({ type: 'page', label: p.label, hint: p.hint, href: p.href, iconName: p.iconName, hay: `${p.label} ${p.keys}`.toLowerCase() }));
  const gameHits = GAMES.map((g) => ({ type: 'game', label: g.title, hint: (GENRE_MAP[g.genre] || {}).label || '', href: `#/game/${g.id}`, image: '', hay: `${g.title} ${g.genre} ${(GENRE_MAP[g.genre] || {}).label || ''}`.toLowerCase() }))
    .filter((g) => words.every((w) => g.hay.includes(w)))
    .sort((a, b) => {
      const at = a.label.toLowerCase().startsWith(q) ? 0 : 1;
      const bt = b.label.toLowerCase().startsWith(q) ? 0 : 1;
      return at - bt || a.label.localeCompare(b.label);
    });
  return [...pageHits, ...gameHits];
}

function rowHTML(item, index) {
  const thumb = item.type === 'game'
    ? '<span class="cp-thumb placeholder-art" aria-hidden="true"></span>'
    : `<span class="cp-ico">${icon(item.iconName)}</span>`;
  return `<li role="option" id="cp-opt-${index}" class="cp-row${index === 0 ? ' is-active' : ''}" data-cp-row data-cp-href="${esc(item.href)}" aria-selected="${index === 0 ? 'true' : 'false'}">
    ${thumb}
    <span class="cp-copy"><strong>${esc(item.label)}</strong><small>${esc(item.hint || '')}</small></span>
    <span class="cp-type">${item.type === 'game' ? 'Game' : 'Page'}</span>
  </li>`;
}

/* The shortcuts list, shown inside the palette. */
function shortcutsHTML() {
  return `<div class="cp-shortcuts" data-cp-shortcuts>
      <p class="cp-shortcuts-lead">${icon('zap')} <span>Work faster on a keyboard. Every shortcut works on any page.</span></p>
      <ul class="cp-shortcut-list">
        ${SHORTCUTS.map((s) => `<li class="cp-shortcut" data-shortcut>
          <span class="cp-shortcut-keys">${s.keys.map((k) => `<kbd>${esc(k)}</kbd>`).join('')}${s.also ? ` <small>or ${esc(s.also)}</small>` : ''}</span>
          <span class="cp-shortcut-label">${esc(s.label)}</span>
        </li>`).join('')}
      </ul>
      <div class="cp-shortcuts-actions">
        <button class="btn btn-primary btn-sm" type="button" data-cp-back>${icon('search')} Search pages and games</button>
        <button class="btn btn-ghost btn-sm" type="button" data-modal-close>Close</button>
      </div>
    </div>`;
}

/* Open the palette. With { shortcuts: true } it opens on the keyboard shortcuts list. */
export function openCommandPalette(initialQuery = '', options = {}) {
  if (openPalette) return openPalette;
  const startShortcuts = Boolean(options && options.shortcuts);
  const state = { items: [], active: 0, shortcuts: startShortcuts };

  const modal = openModal({
    eyebrow: 'SEARCH &amp; GO',
    title: startShortcuts ? 'Keyboard shortcuts' : 'Where to next?',
    size: 'md',
    className: 'cp-modal',
    html: `
      <div class="cp-search" data-cp-search${startShortcuts ? ' hidden' : ''}>
        <span class="cp-search-ico" aria-hidden="true">${icon('search')}</span>
        <input class="cp-input" id="cp-input" type="text" placeholder="Search pages and games…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="true" aria-controls="cp-list" aria-autocomplete="list" aria-label="Search pages and games">
        <button class="cp-clear" type="button" data-cp-clear aria-label="Clear search" hidden>${icon('close')}</button>
      </div>
      <ul class="cp-list" id="cp-list" role="listbox" aria-label="Results"></ul>
      <p class="cp-empty" data-cp-empty hidden></p>
      <div class="cp-shortcuts-slot" data-cp-shortcuts-slot${startShortcuts ? '' : ' hidden'}>${shortcutsHTML()}</div>
      <div class="cp-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>?</kbd> shortcuts</span><span><kbd>Esc</kbd> close</span></div>`,
    onClose: () => { openPalette = null; },
  });
  if (!modal) return null;
  openPalette = modal;

  const body = modal.body;
  const dialog = modal.dialog;
  const titleEl = dialog ? dialog.querySelector('#modal-title') : null;
  const eyebrowEl = dialog ? dialog.querySelector('.modal-head .eyebrow') : null;
  const searchBox = body.querySelector('[data-cp-search]');
  const shortcutsSlot = body.querySelector('[data-cp-shortcuts-slot]');
  const input = body.querySelector('#cp-input');
  const list = body.querySelector('#cp-list');
  const empty = body.querySelector('[data-cp-empty]');
  const clearBtn = body.querySelector('[data-cp-clear]');

  const go = (href) => {
    if (openPalette) closeModal({ restoreFocus: false });
    if (href) navigate(href.replace(/^#/, ''));
  };

  const paintActive = () => {
    Array.from(list.children).forEach((row, i) => {
      if (!row.hasAttribute('data-cp-row')) return;
      const on = i === state.active;
      row.classList.toggle('is-active', on);
      row.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) {
        const top = row.offsetTop;
        const bottom = top + row.offsetHeight;
        if (top < list.scrollTop) list.scrollTop = top - 4;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 4;
        if (input) input.setAttribute('aria-activedescendant', row.id);
      }
    });
  };

  const render = () => {
    const q = input.value;
    state.items = resultsFor(q);
    if (state.active >= state.items.length) state.active = 0;
    if (state.active < 0) state.active = state.items.length ? 0 : -1;
    if (clearBtn) clearBtn.hidden = !q;
    if (!state.items.length) {
      list.innerHTML = '';
      empty.hidden = false;
      empty.textContent = `No pages or games match “${q.trim()}”. Try another word.`;
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    empty.hidden = true;
    input.setAttribute('aria-expanded', 'true');
    let html = '';
    let lastType = '';
    state.items.forEach((item, i) => {
      if (item.type !== lastType) {
        html += `<li class="cp-group" role="presentation">${item.type === 'page' ? 'Pages' : 'Games'}</li>`;
        lastType = item.type;
      }
      html += rowHTML(item, i);
    });
    list.innerHTML = html;
    /* Recompute row ids after headers shift the order. */
    Array.from(list.querySelectorAll('[data-cp-row]')).forEach((row, i) => {
      row.id = `cp-opt-${i}`;
    });
    paintActive();
  };

  /* Swap between the search view and the shortcuts list inside the same dialog. */
  const setMode = (shortcuts) => {
    state.shortcuts = Boolean(shortcuts);
    if (searchBox) searchBox.hidden = state.shortcuts;
    if (shortcutsSlot) shortcutsSlot.hidden = !state.shortcuts;
    if (list) list.hidden = state.shortcuts;
    if (titleEl) titleEl.textContent = state.shortcuts ? 'Keyboard shortcuts' : 'Where to next?';
    if (eyebrowEl) eyebrowEl.textContent = state.shortcuts ? 'SHORTCUTS' : 'SEARCH & GO';
    body.dataset.cpMode = state.shortcuts ? 'shortcuts' : 'search';
    if (state.shortcuts) {
      const back = shortcutsSlot ? shortcutsSlot.querySelector('[data-cp-back]') : null;
      if (back) try { back.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    } else {
      try { input.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  };

  const move = (step) => {
    if (!state.items.length) return;
    state.active = (state.active + step + state.items.length) % state.items.length;
    paintActive();
    const row = list.querySelectorAll('[data-cp-row]')[state.active];
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
  };

  const onKey = (event) => {
    /* Esc closes the palette from either mode, also when the focus is in the search field. */
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeModal();
      return;
    }
    if (state.shortcuts) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); move(-1); }
    else if (event.key === 'Enter') {
      event.preventDefault();
      const item = state.items[state.active] || state.items[0];
      if (item) go(item.href);
    }
  };

  input.addEventListener('input', () => { state.active = 0; render(); });
  input.addEventListener('keydown', onKey);
  clearBtn.addEventListener('click', () => { input.value = ''; state.active = 0; render(); input.focus({ preventScroll: true }); });
  list.addEventListener('mousemove', (event) => {
    const row = event.target.closest && event.target.closest('[data-cp-row]');
    if (!row) return;
    const rows = Array.from(list.querySelectorAll('[data-cp-row]'));
    const index = rows.indexOf(row);
    if (index >= 0 && index !== state.active) { state.active = index; paintActive(); }
  });
  list.addEventListener('click', (event) => {
    const row = event.target.closest && event.target.closest('[data-cp-row]');
    if (row) go(row.dataset.cpHref);
  });
  shortcutsSlot.addEventListener('click', (event) => {
    const back = event.target.closest && event.target.closest('[data-cp-back]');
    if (back) setMode(false);
  });

  input.value = initialQuery || '';
  state.active = 0;
  body.dataset.cpMode = state.shortcuts ? 'shortcuts' : 'search';
  if (state.shortcuts) list.hidden = true;
  render();
  modal.focusInput = () => {
    try {
      if (state.shortcuts) { const b = shortcutsSlot.querySelector('[data-cp-back]'); if (b) b.focus({ preventScroll: true }); return; }
      input.focus({ preventScroll: true });
      input.select();
    } catch (err) { /* ignore */ }
  };
  modal.showShortcuts = () => setMode(true);
  /* openModal moves focus to the first field on the next frame; keep focus in the palette. */
  const focusNow = () => {
    if (!document.body.contains(input)) return;
    const target = state.shortcuts ? shortcutsSlot.querySelector('[data-cp-back]') : input;
    if (target && document.activeElement !== target) { try { target.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
  };
  window.setTimeout(focusNow, 0);
  window.setTimeout(focusNow, 40);
  window.setTimeout(focusNow, 120);
  return modal;
}

/* Open the palette on its keyboard shortcuts list. */
export function openShortcuts() {
  if (openPalette) {
    if (typeof openPalette.showShortcuts === 'function') openPalette.showShortcuts();
    return openPalette;
  }
  return openCommandPalette('', { shortcuts: true });
}

function isTyping(target) {
  return Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable));
}

/* Global keyboard shortcuts: Ctrl+K or Cmd+K toggles the palette; "?" opens the shortcuts list. */
export function initCommandPaletteShortcut() {
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && String(event.key || '').toLowerCase() === 'k') {
      event.preventDefault();
      if (openPalette) { closeModal(); return; }
      const opened = openCommandPalette();
      if (opened && opened.focusInput) opened.focusInput();
      return;
    }
    /* "?" opens the shortcuts list (Shift and / on most keyboards). Not while typing in a field. */
    if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey && !isTyping(event.target)) {
      event.preventDefault();
      const opened = openShortcuts();
      if (opened && opened.focusInput) opened.focusInput();
    }
  });
}

export { PAGES };
