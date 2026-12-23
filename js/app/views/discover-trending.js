// FlipPlayd — "Trending this week" row on Discover.
// Built from the saved play counts (plays) and the last played times (library lastPlayed).
// This row is read-only. It never changes saved data. Hidden when there is no play data.

import { esc, icon } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readSavedData, timeText } from './saved.js';

const TOP = 4;

function cleanPlays(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  Object.keys(value).forEach((id) => {
    if (!GAME_MAP[id]) return;
    const n = value[id];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 1 || Math.floor(n) !== n) return;
    out[id] = n;
  });
  return out;
}

/* Last played time for each game, from the library. */
function lastPlayedMap(saved) {
  const map = {};
  if (!Array.isArray(saved.library)) return map;
  saved.library.forEach((entry) => {
    if (!entry || typeof entry !== 'object' || !GAME_MAP[entry.gameId]) return;
    if (typeof entry.lastPlayed === 'string' && entry.lastPlayed) map[entry.gameId] = entry.lastPlayed;
  });
  return map;
}

/* Up to 4 games with the most plays, highest first. A tie goes to the game played most recently. */
export function trendingGames() {
  const saved = readSavedData();
  if (!saved) return [];
  const plays = cleanPlays(saved.plays);
  const last = lastPlayedMap(saved);
  const stamp = (id) => { const t = Date.parse(last[id] || ''); return Number.isNaN(t) ? 0 : t; };
  return Object.keys(plays)
    .map((id) => ({ id, plays: plays[id], lastPlayed: last[id] || '' }))
    .sort((a, b) => (b.plays - a.plays) || (stamp(b.id) - stamp(a.id)))
    .slice(0, TOP)
    .map((row) => ({ ...row, game: GAME_MAP[row.id] }));
}

function cardHTML(row) {
  const { game } = row;
  const title = esc(game.title);
  const when = timeText(row.lastPlayed);
  return `
      <a class="trw-card" href="#/game/${esc(game.id)}" data-trending-game="${esc(game.id)}" data-plays="${row.plays}">
        <span class="trw-art"><img src="${esc(game.image)}" alt="${title} cover art" width="228" height="139" loading="lazy" decoding="async"></span>
        <span class="trw-copy">
          <strong class="trw-name">${title}</strong>
          <small class="trw-meta">${icon('gamepad')} ${row.plays} play${row.plays === 1 ? '' : 's'}${when ? ` · ${esc(when)}` : ''}</small>
        </span>
      </a>`;
}

/* The row. It stays hidden when the player has no saved plays yet. */
export function trendingSectionHTML() {
  const rows = trendingGames();
  return `
    <section class="trw home-section" data-discover-trending aria-labelledby="trw-title"${rows.length ? '' : ' hidden'}>
      <div class="trw-head">
        <span class="trw-label" data-trending-label>${icon('flame')} Trending</span>
        <h2 id="trw-title">Trending this week</h2>
        <p>Your most played games, newest first. Built from the plays saved in this browser.</p>
      </div>
      ${rows.length ? `<div class="trw-grid">${rows.map(cardHTML).join('')}</div>` : ''}
    </section>`;
}
