// FlipPlayd — "Search my notes and reviews too" for the search page (#/search).
// The switch is saved in flipplayd:searchmine:v1 ("1" = on, "0" = off). Off by default.
// When it is on, matching note text and review text show as "From your notes" and
// "From your reviews" lists under the results, each linking to the game.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readNotes } from './game-notes.js';
import { readReviews, shorten } from './game-review.js';

export const SEARCH_MINE_KEY = 'flipplayd:searchmine:v1';

function fold(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/* True when the saved switch is on. Missing or bad data counts as off. */
export function readSearchMine() {
  try {
    const raw = window.localStorage.getItem(SEARCH_MINE_KEY);
    return raw === '1' || raw === 'true';
  } catch (err) {
    return false;
  }
}

/* Save the switch. Returns the saved value. */
export function saveSearchMine(on) {
  try { window.localStorage.setItem(SEARCH_MINE_KEY, on ? '1' : '0'); } catch (err) { /* storage unavailable */ }
  return Boolean(on);
}

function termsOf(query) {
  return fold(query).trim().split(/\s+/).filter(Boolean);
}

function matches(text, terms) {
  if (!terms.length) return false;
  const hay = fold(text);
  return terms.every((term) => hay.includes(term));
}

/* Notes whose text matches the search words, newest first. */
export function matchingNotes(query) {
  const terms = termsOf(query);
  if (!terms.length) return [];
  const notes = readNotes();
  return Object.keys(notes)
    .filter((id) => GAME_MAP[id] && matches(notes[id].text, terms))
    .map((id) => ({ gameId: id, game: GAME_MAP[id], text: notes[id].text, at: notes[id].updated || '' }))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/* Reviews whose text matches the search words, newest first. */
export function matchingReviews(query) {
  const terms = termsOf(query);
  if (!terms.length) return [];
  const reviews = readReviews();
  return Object.keys(reviews)
    .filter((id) => GAME_MAP[id] && matches(reviews[id].text, terms))
    .map((id) => ({ gameId: id, game: GAME_MAP[id], text: reviews[id].text, at: reviews[id].at || '' }))
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

function listHTML(kind, rows, emptyText) {
  if (!rows.length) return '';
  const title = kind === 'notes' ? 'From your notes' : 'From your reviews';
  const iconName = kind === 'notes' ? 'edit' : 'message';
  const color = kind === 'notes' ? '#16b889' : '#ff7a3d';
  return `
  <section class="search-section search-mine-sec" aria-label="${esc(title)}" data-search-mine-${esc(kind)}>
    <div class="dsc-sec-head">
      <span class="dsc-sec-icon" aria-hidden="true">${icon(iconName)}</span>
      <div>
        <h2>${esc(title)} <span class="search-mine-count">${rows.length}</span></h2>
        <p>${esc(emptyText)}</p>
      </div>
    </div>
    <ul class="srch-mine-list">
      ${rows.map((row) => `
      <li class="srch-mine-item" data-mine-${esc(kind)}="${esc(row.gameId)}">
        <a class="srch-mine-link" href="#/game/${esc(row.gameId)}">
          <span class="srch-mine-icon" style="--mc:${color}" aria-hidden="true">${icon(iconName)}</span>
          <span class="srch-mine-copy">
            <strong>${esc(row.game.title)}</strong>
            <small>${esc(shorten(row.text, 140))}</small>
          </span>
          <span class="srch-mine-open">Open game ${icon('arrow-right')}</span>
        </a>
      </li>`).join('')}
    </ul>
  </section>`;
}

/* The two lists for the search results. Empty when the switch is off or nothing matches. */
export function mineSectionsHTML(query) {
  if (!readSearchMine()) return '';
  const notes = matchingNotes(query);
  const reviews = matchingReviews(query);
  if (!notes.length && !reviews.length) return '';
  return `
  <div class="search-mine-results" data-search-mine-results>
    ${listHTML('notes', notes, 'Notes saved on this device that match your search.')}
    ${listHTML('reviews', reviews, 'Reviews saved on this device that match your search.')}
  </div>`;
}

/* The checkbox for the search page. */
export function searchMineToggleHTML() {
  const on = readSearchMine();
  return `
      <label class="srch-mine-toggle" for="search-mine-toggle">
        <input type="checkbox" id="search-mine-toggle" data-search-mine${on ? ' checked' : ''}>
        <span>Search my notes and reviews too</span>
      </label>`;
}
