// FlipPlayd — Home row controls: hide a row from its "..." menu, then bring rows
// back with the "Show hidden rows" control. The hidden row ids are saved on this
// device under one key. Bad or missing data gives no hidden rows.

import { icon, esc } from '../ui.js';

const STORAGE_KEY = 'flipplayd:home-hidden:v1';

/* Every Home row that can be hidden, in page order. */
export const HOME_ROWS = [
  { id: 'featured', label: 'Featured Event Games' },
  { id: 'battle', label: 'Popular PvP Battles' },
  { id: 'recommended', label: 'Recommended for You' },
  { id: 'foryou', label: 'For you' },
  { id: 'spin', label: 'Daily spin' },
  { id: 'goal', label: 'Daily goal' },
  { id: 'week', label: 'Your week' },
  { id: 'streak', label: 'Play streak' },
  { id: 'quests', label: 'Daily quests' },
  { id: 'daily', label: 'Game of the Day' },
  { id: 'recent', label: 'Recently played' },
  { id: 'continue', label: 'Continue playing' },
  { id: 'because', label: 'Because you played' },
  { id: 'upnext', label: 'Up next' },
  { id: 'mostp', label: 'Your most played' },
  { id: 'favorites', label: 'Favorites' },
];
const ROW_IDS = HOME_ROWS.map((r) => r.id);

function labelFor(id) {
  const row = HOME_ROWS.find((r) => r.id === id);
  return row ? row.label : id;
}

/* The saved hidden rows, in page order. Unknown ids and duplicates are dropped. */
export function readHiddenRows() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return ROW_IDS.filter((id) => parsed.includes(id));
  } catch (err) {
    return [];
  }
}

function writeHiddenRows(ids) {
  const clean = ROW_IDS.filter((id) => Array.isArray(ids) && ids.includes(id));
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch (err) { /* storage unavailable */ }
  return clean;
}

export function isRowHidden(id) {
  return readHiddenRows().includes(id);
}

/* Hide one row: add its id to the saved list. */
export function hideRow(id) {
  if (!ROW_IDS.includes(id)) return readHiddenRows();
  const list = readHiddenRows();
  if (!list.includes(id)) list.push(id);
  return writeHiddenRows(list);
}

/* Bring one row back. */
export function showRow(id) {
  return writeHiddenRows(readHiddenRows().filter((x) => x !== id));
}

/* Bring every hidden row back. */
export function showAllRows() {
  return writeHiddenRows([]);
}

/* The small "..." menu button for a row heading. */
export function rowMenuHTML(id, label) {
  if (!ROW_IDS.includes(id)) return '';
  const name = label || labelFor(id);
  return `<span class="row-menu-wrap" data-row-menu-wrap="${esc(id)}"><button class="row-menu-btn" type="button" data-home-row-menu="${esc(id)}" aria-haspopup="menu" aria-expanded="false" aria-label="More options for ${esc(name)}" title="More options">${icon('dots')}</button></span>`;
}

/* The "Show hidden rows" control. It stays hidden while every row is shown. */
export function hiddenBarHTML() {
  return `<div class="home-hidden-bar" data-home-hidden-bar role="status" hidden>
    <span class="home-hidden-copy">${icon('eye-off')}<span data-home-hidden-text>Hidden rows</span></span>
    <button class="home-hidden-show" type="button" data-home-show-hidden>${icon('eye')} Show hidden rows</button>
  </div>`;
}

/* Add data-home-row and the saved hidden state to a row? Not needed: rows mark themselves in the view. */

/* Refresh the "Show hidden rows" bar and every row's hidden state from the saved list. */
export function applyHiddenRows(scope = document) {
  const hidden = readHiddenRows();
  scope.querySelectorAll('[data-home-row]').forEach((el) => {
    const on = hidden.includes(el.dataset.homeRow);
    el.hidden = on;
  });
  const bar = scope.querySelector('[data-home-hidden-bar]');
  if (bar) {
    const names = hidden.map(labelFor);
    const text = bar.querySelector('[data-home-hidden-text]');
    if (text) text.textContent = names.length ? `Hidden row${names.length === 1 ? '' : 's'}: ${names.join(', ')}` : '';
    bar.hidden = names.length === 0;
  }
  return hidden;
}

/* Wire the row menus and the "Show hidden rows" button inside a Home view.
   Returns a cleanup function for the router. */
export function initHomeRows(root, hooks = {}) {
  const scope = root && root.querySelector ? (root.querySelector('#home.fp-dash') || root) : null;
  if (!scope) return null;
  const cleanups = [];
  const on = (el, type, fn, opts) => {
    if (!el) return;
    el.addEventListener(type, fn, opts);
    cleanups.push(() => el.removeEventListener(type, fn, opts));
  };
  const notify = typeof hooks.toast === 'function' ? hooks.toast : () => {};

  const closeMenus = () => {
    scope.querySelectorAll('.row-menu-wrap.is-open').forEach((wrap) => {
      wrap.classList.remove('is-open');
      const btn = wrap.querySelector('[data-home-row-menu]');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      const menu = wrap.querySelector('.row-menu');
      if (menu) menu.remove();
    });
  };

  const openMenu = (btn) => {
    const wrap = btn.closest('.row-menu-wrap');
    const id = btn.dataset.homeRowMenu;
    if (!wrap || !id) return;
    const wasOpen = wrap.classList.contains('is-open');
    closeMenus();
    if (wasOpen) return;
    wrap.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    const menu = document.createElement('div');
    menu.className = 'row-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = `<button class="row-menu-item" type="button" role="menuitem" data-home-row-hide="${esc(id)}">${icon('eye-off')}<span>Hide this row</span></button>`;
    wrap.appendChild(menu);
    const item = menu.querySelector('[data-home-row-hide]');
    if (item) item.focus({ preventScroll: true });
  };

  on(scope, 'click', (event) => {
    const t = event.target;
    if (!t || !t.closest) return;
    const menuBtn = t.closest('[data-home-row-menu]');
    if (menuBtn) {
      event.preventDefault();
      openMenu(menuBtn);
      return;
    }
    const hideBtn = t.closest('[data-home-row-hide]');
    if (hideBtn) {
      event.preventDefault();
      const id = hideBtn.dataset.homeRowHide;
      hideRow(id);
      closeMenus();
      applyHiddenRows(scope);
      notify(`Row hidden. Press “Show hidden rows” to bring it back.`, { icon: 'eye-off' });
      return;
    }
    if (t.closest('[data-home-show-hidden]')) {
      event.preventDefault();
      showAllRows();
      closeMenus();
      applyHiddenRows(scope);
      notify('Hidden rows are back.', { icon: 'eye' });
      return;
    }
    if (!t.closest('.row-menu-wrap')) closeMenus();
  });

  on(document, 'keydown', (event) => {
    if (event.key === 'Escape') {
      const open = scope.querySelector('.row-menu-wrap.is-open');
      if (!open) return;
      const btn = open.querySelector('[data-home-row-menu]');
      closeMenus();
      if (btn && typeof btn.focus === 'function') btn.focus({ preventScroll: true });
    }
  });

  applyHiddenRows(scope);

  return () => {
    closeMenus();
    cleanups.forEach((fn) => { try { fn(); } catch (err) { /* ignore */ } });
    cleanups.length = 0;
  };
}
