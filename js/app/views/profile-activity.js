// FlipPlayd — "Recent activity" card on your own profile.
// Lists your last 6 rating and review actions, newest first, with the game name and time.
// Built from the saved ratings and reviews, with the last played times from library.
// Read-only: it never changes saved data. Hidden when there is nothing to show.

import { esc, icon } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readSavedData, timeText } from './saved.js';

const MAX_ITEMS = 6;

function obj(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function reviewText(record) {
  if (typeof record === 'string') return record.trim();
  if (!record || typeof record !== 'object') return '';
  if (typeof record.text === 'string') return record.text.trim();
  if (typeof record.body === 'string') return record.body.trim();
  return '';
}

/* The last 6 rating and review actions, newest first. */
export function activityItems(saved = readSavedData() || {}) {
  const ratings = obj(saved.ratings);
  const reviews = obj(saved.reviews);
  const lastPlayed = {};
  (Array.isArray(saved.library) ? saved.library : []).forEach((entry) => {
    if (entry && typeof entry === 'object' && GAME_MAP[entry.gameId] && typeof entry.lastPlayed === 'string' && entry.lastPlayed) {
      lastPlayed[entry.gameId] = entry.lastPlayed;
    }
  });
  const items = [];
  Object.keys(ratings).forEach((gameId) => {
    const game = GAME_MAP[gameId];
    const stars = Number(ratings[gameId]);
    if (!game || !Number.isInteger(stars) || stars < 1 || stars > 5) return;
    items.push({
      kind: 'rating', gameId, title: game.title, icon: 'star-fill',
      text: `You rated ${game.title}`, detail: `${stars} star${stars === 1 ? '' : 's'}`,
      at: lastPlayed[gameId] || '',
    });
  });
  Object.keys(reviews).forEach((gameId) => {
    const game = GAME_MAP[gameId];
    const text = reviewText(reviews[gameId]);
    if (!game || !text) return;
    const record = reviews[gameId];
    const at = lastPlayed[gameId] || (record && typeof record === 'object' && typeof record.at === 'string' ? record.at : '');
    const short = text.length > 64 ? `${text.slice(0, 61)}…` : text;
    items.push({
      kind: 'review', gameId, title: game.title, icon: 'edit',
      text: `You reviewed ${game.title}`, detail: short, at,
    });
  });
  const stamp = (item) => { const t = Date.parse(item.at || ''); return Number.isNaN(t) ? 0 : t; };
  return items
    .sort((a, b) => stamp(b) - stamp(a) || (a.kind === b.kind ? a.title.localeCompare(b.title) : (a.kind === 'review' ? -1 : 1)))
    .slice(0, MAX_ITEMS);
}

function rowHTML(item) {
  const when = timeText(item.at);
  return `
        <li class="pa-item" data-activity-item data-activity-kind="${esc(item.kind)}" data-game-id="${esc(item.gameId)}">
          <span class="pa-icon" aria-hidden="true">${icon(item.icon)}</span>
          <span class="pa-copy">
            <a class="pa-title" href="#/game/${esc(item.gameId)}">${esc(item.text)}</a>
            <small class="pa-detail">${esc(item.detail)}</small>
          </span>
          <span class="pa-time" data-activity-time${item.at ? ` title="${esc(item.at)}"` : ''}>${esc(when || 'Time not saved')}</span>
        </li>`;
}

/* The "Recent activity" card for your own profile. Hidden when there is no rating or review yet. */
export function activityFeedHTML() {
  const items = activityItems();
  return `
      <section class="panel profile-panel pa" data-profile-activity aria-labelledby="pa-title"${items.length ? '' : ' hidden'}>
        <div class="panel-title-row"><h2 id="pa-title">${icon('clock')} Recent activity</h2>${items.length ? `<span class="demo-tag">Last ${items.length} rating and review actions</span>` : ''}</div>
        ${items.length ? `<ul class="pa-list">${items.map(rowHTML).join('')}</ul>` : ''}
        <p class="section-fineprint">${icon('info')} Built from your ratings and reviews saved in this browser, with the last played time of each game.</p>
      </section>`;
}
