// FlipPlayd — Home row order and hidden rows.
// One key holds both: flipplayd:home:v1 = { order: [rowId, ...], hidden: [rowId, ...] }.
// The old hidden list (flipplayd:home-hidden:v1) is read once when the new key is missing.
// Bad or missing data gives the default row order and no hidden rows.

import { icon, esc } from '../ui.js';

const STORAGE_KEY = 'flipplayd:home:v1';
const ROWS_KEY = 'flipplayd:homerows:v1';
const LEGACY_KEY = 'flipplayd:home-hidden:v1';

/* Every Home row that can be moved or hidden, in default page order. */
export const HOME_ROWS = [
  { id: 'foryou', label: 'For you' },
  { id: 'spin', label: 'Daily spin' },
  { id: 'featured', label: 'Featured Event Games' },
  { id: 'battle', label: 'Popular PvP Battles' },
  { id: 'recommended', label: 'Recommended for You' },
  { id: 'goal', label: 'Daily goal' },
  { id: 'wquest', label: 'Weekly quest' },
  { id: 'week', label: 'Your week' },
  { id: 'jump', label: 'Jump back in' },
  { id: 'streak', label: 'Play streak' },
  { id: 'quests', label: 'Daily quests' },
  { id: 'daily', label: 'Game of the Day' },
  { id: 'recent', label: 'Recently played' },
  { id: 'continue', label: 'Continue playing' },
  { id: 'because', label: 'Because you played' },
  { id: 'friendsplayed', label: 'Friends played' },
  { id: 'upnext', label: 'Up next' },
  { id: 'mostp', label: 'Your most played' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'followtags', label: 'Tags you follow' },
];
const ROW_IDS = HOME_ROWS.map((r) => r.id);

function labelFor(id) {
  const row = HOME_ROWS.find((r) => r.id === id);
  return row ? row.label : id;
}

/* The name of a Home row for other views (the Customize Home page). */
export function labelForRow(id) {
  return labelFor(id);
}

function cleanOrder(value) {
  const out = [];
  if (Array.isArray(value)) value.forEach((id) => { if (ROW_IDS.includes(id) && !out.includes(id)) out.push(id); });
  ROW_IDS.forEach((id) => { if (!out.includes(id)) out.push(id); });
  return out;
}

function cleanHidden(value) {
  if (!Array.isArray(value)) return [];
  return ROW_IDS.filter((id) => value.includes(id));
}

function readLegacyHidden() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LEGACY_KEY) || '[]');
    return cleanHidden(parsed);
  } catch (err) {
    return [];
  }
}

/* The saved row order from flipplayd:homerows:v1 (a list of row ids), or null when it is missing or bad. */
function readRowsKey() {
  try {
    const raw = window.localStorage.getItem(ROWS_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return cleanOrder(parsed);
  } catch (err) {
    return null;
  }
}

/* Saved Home config: { order, hidden }. The order comes from flipplayd:homerows:v1 when it
   exists, then from flipplayd:home:v1 (older data), then from the default order. */
export function readHomeConfig() {
  const rowsOrder = readRowsKey();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return { order: rowsOrder || cleanOrder(parsed.order), hidden: cleanHidden(parsed.hidden) };
      }
    }
  } catch (err) { /* fall through to defaults */ }
  return { order: rowsOrder || cleanOrder(null), hidden: readLegacyHidden() };
}

function writeHomeConfig(config) {
  const clean = { order: cleanOrder(config && config.order), hidden: cleanHidden(config && config.hidden) };
  try {
    window.localStorage.setItem(ROWS_KEY, JSON.stringify(clean.order));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch (err) { /* storage unavailable */ }
  return clean;
}

/* The row order on Home, hidden rows included. */
export function homeOrder() {
  return readHomeConfig().order;
}

/* The saved hidden rows, in page order. Unknown ids and duplicates are dropped. */
export function readHiddenRows() {
  return readHomeConfig().hidden;
}

export function isRowHidden(id) {
  return readHiddenRows().includes(id);
}

/* Hide one row: add its id to the saved hidden list. */
export function hideRow(id) {
  if (!ROW_IDS.includes(id)) return readHiddenRows();
  const cfg = readHomeConfig();
  if (!cfg.hidden.includes(id)) cfg.hidden.push(id);
  return writeHomeConfig(cfg).hidden;
}

/* Bring one row back. */
export function showRow(id) {
  const cfg = readHomeConfig();
  cfg.hidden = cfg.hidden.filter((x) => x !== id);
  return writeHomeConfig(cfg).hidden;
}

/* Bring every hidden row back. */
export function showAllRows() {
  const cfg = readHomeConfig();
  cfg.hidden = [];
  return writeHomeConfig(cfg).hidden;
}

/* Move one row one step up or down in the saved order. dir is -1 (up) or 1 (down). */
export function moveRow(id, dir) {
  const cfg = readHomeConfig();
  const i = cfg.order.indexOf(id);
  const j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= cfg.order.length) return cfg.order;
  const order = cfg.order.slice();
  [order[i], order[j]] = [order[j], order[i]];
  return writeHomeConfig({ ...cfg, order }).order;
}

/* Put every row back in the default order and show them all. */
export function resetHomeRows() {
  return writeHomeConfig({ order: cleanOrder(null), hidden: [] });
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
