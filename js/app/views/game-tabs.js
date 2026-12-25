// FlipPlayd — tab row on the game page (#/game/<id>).
// Tabs: Overview, Reviews & tips, High scores, Your history. One panel is open at a
// time. The last tab for each game is kept for the visit in sessionStorage
// (flipplayd:gametab:v1 as { "<gameId>": "<tabId>" }).

import { icon } from '../ui.js';

export const GAME_TAB_KEY = 'flipplayd:gametab:v1';
export const GAME_TABS = [
  { id: 'overview', label: 'Overview', icon: 'info' },
  { id: 'reviews', label: 'Reviews & tips', icon: 'message' },
  { id: 'scores', label: 'High scores', icon: 'trophy' },
  { id: 'history', label: 'Your history', icon: 'clock' },
];
const TAB_IDS = GAME_TABS.map((t) => t.id);

function readAll() {
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(GAME_TAB_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

/* The last tab opened for this game in this visit. Default is Overview. */
export function readGameTab(gameId) {
  const tab = gameId ? readAll()[gameId] : '';
  return TAB_IDS.includes(tab) ? tab : 'overview';
}

/* Remember the tab for this game for the visit. */
export function saveGameTab(gameId, tab) {
  if (!gameId || !TAB_IDS.includes(tab)) return;
  const all = readAll();
  all[gameId] = tab;
  try { window.sessionStorage.setItem(GAME_TAB_KEY, JSON.stringify(all)); } catch (err) { /* storage unavailable */ }
}

/* The tab row. Panels are drawn by the game page with data-gt-panel="<tabId>". */
export function gameTabsHTML(gameId) {
  const active = readGameTab(gameId);
  return `
        <div class="gd-tabs" role="tablist" aria-label="Game page sections" data-gt-tabs data-gt-active="${active}">
          ${GAME_TABS.map((tab) => {
    const on = tab.id === active;
    return `<button class="gd-tab${on ? ' is-active' : ''}" type="button" role="tab" id="gdt-${tab.id}" aria-selected="${on}" aria-controls="gdp-${tab.id}" tabindex="${on ? '0' : '-1'}" data-gt-tab="${tab.id}">${icon(tab.icon)}<span>${tab.label}</span></button>`;
  }).join('')}
        </div>`;
}

/* Wire the tab row: click, arrow keys and the saved tab. Returns a cleanup function. */
export function mountGameTabs(scope, gameId) {
  const bar = scope && scope.querySelector ? scope.querySelector('[data-gt-tabs]') : null;
  if (!bar) return () => {};
  const tabs = Array.from(bar.querySelectorAll('[data-gt-tab]'));
  const panels = Array.from(scope.querySelectorAll('[data-gt-panel]'));
  const activate = (id, focus = false) => {
    const tab = TAB_IDS.includes(id) ? id : 'overview';
    tabs.forEach((el) => {
      const on = el.dataset.gtTab === tab;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', String(on));
      el.tabIndex = on ? 0 : -1;
      if (on && focus) { try { el.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
    });
    panels.forEach((panel) => { panel.hidden = panel.dataset.gtPanel !== tab; });
    bar.dataset.gtActive = tab;
    saveGameTab(gameId, tab);
  };
  const onClick = (event) => {
    const tab = event.target.closest ? event.target.closest('[data-gt-tab]') : null;
    if (!tab || !bar.contains(tab)) return;
    event.preventDefault();
    activate(tab.dataset.gtTab);
  };
  const onKey = (event) => {
    const tab = event.target.closest ? event.target.closest('[data-gt-tab]') : null;
    if (!tab || !bar.contains(tab)) return;
    const index = tabs.indexOf(tab);
    let next = null;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    activate(tabs[next].dataset.gtTab, true);
  };
  bar.addEventListener('click', onClick);
  bar.addEventListener('keydown', onKey);
  activate(readGameTab(gameId));
  return () => {
    bar.removeEventListener('click', onClick);
    bar.removeEventListener('keydown', onKey);
  };
}
