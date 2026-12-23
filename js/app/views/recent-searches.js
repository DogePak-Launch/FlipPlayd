// FlipPlayd — "Recent searches" chips on Discover.
// The searches the player ran are kept in one field of the saved device data:
// searchHistory: ["rac", "neon", ...] (newest first, no duplicates, at most 8).
// Every change reads the full saved data, changes only searchHistory, then saves it,
// so favorites, library, ratings, reviews, playLater, playDays and plays are never lost.
// Bad data is ignored and the rest of the page keeps working.

import { esc, icon } from '../ui.js';
import { store } from '../store.js';

const STORAGE_KEY = 'flipplayd:site:v1';
export const MAX_RECENT_SEARCHES = 8;

/* Lower case, no accents: "Neon" and "neon" are the same search. */
function fold(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/* One search word as it is saved: single spaces, no spaces at the ends, at most 80 letters. */
function cleanWord(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 80).trim().toLowerCase();
}

/* A search needs two letters or more. One-letter searches and empty searches are not saved. */
function hasRealWords(clean) {
  return (clean.match(/[\p{L}\p{N}]/gu) || []).length >= 2;
}

/* Saved searches, newest first, no duplicates, at most 8. Bad entries are skipped. */
function cleanHistory(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  const seen = new Set();
  value.forEach((item) => {
    if (typeof item !== 'string') return;
    const clean = cleanWord(item);
    if (!hasRealWords(clean)) return;
    const key = fold(clean);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  });
  return out.slice(0, MAX_RECENT_SEARCHES);
}

function readSaved() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    return null;
  }
}

/* The saved searches, newest first. Bad data gives an empty list. */
export function readSearchHistory() {
  const saved = readSaved();
  return saved ? cleanHistory(saved.searchHistory) : [];
}

/* Put one search at the front of the list. An earlier copy of the same words
   (any letter case) is removed. Keeps at most 8. Returns the new list, or null
   when nothing was saved (empty, one letter, same search in the same second).
   When this device has no saved data yet, the normal starting data is saved first. */
export function recordSearch(raw) {
  const clean = cleanWord(raw);
  if (!hasRealWords(clean)) return null;
  const saved = readSaved() || { ...store.exportSnapshot(), searchHistory: [] };
  const old = cleanHistory(saved.searchHistory);
  const now = Date.now();
  const last = saved.searchHistoryTime && typeof saved.searchHistoryTime === 'object' ? saved.searchHistoryTime : {};
  const key = fold(clean);
  /* The same search in the same second is already saved. Times older than one second are dropped. */
  const times = {};
  Object.keys(last).forEach((k) => {
    const t = Number(last[k] || 0);
    if (t && now - t < 1000) times[k] = t;
  });
  if (times[key]) return null;
  const next = [clean, ...old.filter((item) => fold(item) !== key)].slice(0, MAX_RECENT_SEARCHES);
  times[key] = now;
  try {
    saved.searchHistory = next;
    saved.searchHistoryTime = times;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    syncStore(next, times);
    return next;
  } catch (err) {
    return null;
  }
}

/* Keep the live app state in step with the saved data, so a later save of
   favorites, ratings or other fields never writes an old search list back. */
function syncStore(next, times) {
  try {
    store.state.searchHistory = next;
    if (times) store.state.searchHistoryTime = times;
    else delete store.state.searchHistoryTime;
  } catch (err) { /* the store stays as it is */ }
}

/* Empty the saved searches. Other saved data stays. */
export function clearSearchHistory() {
  const saved = readSaved();
  if (!saved) return false;
  try {
    saved.searchHistory = [];
    delete saved.searchHistoryTime;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    syncStore([], null);
    return true;
  } catch (err) {
    return false;
  }
}

/* The card under the search box on Discover. It stays hidden when there is no saved search. */
export function recentSearchesHTML() {
  const items = readSearchHistory();
  return `
    <section class="panel psc" data-recent-searches aria-labelledby="recent-searches-title"${items.length ? '' : ' hidden'}>
      <div class="panel-title-row psc-head">
        <h2 id="recent-searches-title">${icon('clock')}<span>Recent searches</span></h2>
      </div>
      <div class="psc-row">
        ${items.map((term) => `<button class="psc-chip" type="button" data-recent-search="${esc(term)}">${icon('search')}<span>${esc(term)}</span></button>`).join('')}
        <button class="psc-clear" type="button" data-recent-clear>Clear</button>
      </div>
    </section>`;
}
