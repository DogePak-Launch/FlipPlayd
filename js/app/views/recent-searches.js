// FlipPlayd — "Recent searches" chips on Discover and the Search page.
// The searches the player ran are kept in flipplayd:searches:v1:
//   ["rac", "neon", ...] (newest first, no duplicates, at most 8).
// Older saved searches in flipplayd:site:v1 (searchHistory) are read until the new
// key has a list, so old data still shows. No other saved data is changed.
// Bad data is ignored and the rest of the page keeps working.

import { esc, icon } from '../ui.js';

const SEARCHES_KEY = 'flipplayd:searches:v1';
const SITE_KEY = 'flipplayd:site:v1';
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

/* Searches from the older site data, used only when the new key has no list yet. */
function readLegacy() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SITE_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? cleanHistory(parsed.searchHistory) : [];
  } catch (err) {
    return [];
  }
}

/* The saved searches, newest first. Bad data gives an empty list. */
export function readSearchHistory() {
  try {
    const raw = window.localStorage.getItem(SEARCHES_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return cleanHistory(parsed);
    }
  } catch (err) { /* fall through */ }
  return readLegacy();
}

function writeHistory(list) {
  const clean = cleanHistory(list);
  try {
    window.localStorage.setItem(SEARCHES_KEY, JSON.stringify(clean));
    return clean;
  } catch (err) {
    return null;
  }
}

let lastRecord = { term: '', at: 0 };

/* Put one search at the front of the list. An earlier copy of the same words
   (any letter case) is removed. Keeps at most 8. Returns the new list, or null
   when nothing was saved (empty, one letter, same search in the same second). */
export function recordSearch(raw) {
  const clean = cleanWord(raw);
  if (!hasRealWords(clean)) return null;
  const now = Date.now();
  const key = fold(clean);
  if (lastRecord.term === key && now - lastRecord.at < 1000) return null;
  const old = readSearchHistory();
  const next = [clean, ...old.filter((item) => fold(item) !== key)].slice(0, MAX_RECENT_SEARCHES);
  const saved = writeHistory(next);
  if (!saved) return null;
  lastRecord = { term: key, at: now };
  return saved;
}

/* Remove one search from the list. Other searches stay. */
export function removeSearch(raw) {
  const key = fold(cleanWord(raw));
  if (!key) return readSearchHistory();
  const next = readSearchHistory().filter((item) => fold(item) !== key);
  const saved = writeHistory(next);
  return saved || next;
}

/* Empty the saved searches. Other saved data stays. */
export function clearSearchHistory() {
  return writeHistory([]) !== null;
}

/* The card under the search box. It stays hidden when there is no saved search.
   Each chip runs its search; the small x on it removes only that search. */
export function recentSearchesHTML() {
  const items = readSearchHistory();
  return `
    <section class="panel psc" data-recent-searches aria-labelledby="recent-searches-title"${items.length ? '' : ' hidden'}>
      <div class="panel-title-row psc-head">
        <h2 id="recent-searches-title">${icon('clock')}<span>Recent searches</span></h2>
      </div>
      <div class="psc-row">
        ${items.map((term) => `<span class="psc-chipwrap" data-recent-item="${esc(term)}"><button class="psc-chip" type="button" data-recent-search="${esc(term)}">${icon('search')}<span>${esc(term)}</span></button><button class="psc-chip-x" type="button" data-recent-remove="${esc(term)}" aria-label="Remove ${esc(term)} from recent searches" title="Remove">${icon('x')}</button></span>`).join('')}
        <button class="psc-clear" type="button" data-recent-clear>Clear all</button>
      </div>
    </section>`;
}
