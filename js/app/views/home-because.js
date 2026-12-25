// FlipPlayd — "Because you played <game>" row on Home.
// Sits under "Continue playing". The last game the player played is the base. The row
// shows 3 to 4 other games the player has NOT played yet: the same genre first, then
// related genres, then other unplayed games to fill to 4 cards. Games the player has
// already played never show here. The row hides itself when the player has no play
// history yet. Read-only: it never changes saved data.

import { esc, icon, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { getRecent } from '../store.js';
import { readPlays, readPlayLog } from './home-most-played.js';
import { rowMenuHTML } from './home-rows.js';

/* Genres that sit close to each other. Used after the base game's own genre. */
const RELATED_GENRES = {
  adventure: ['mystery', 'roleplay', 'creative'],
  social: ['party', 'roleplay', 'creative'],
  arcade: ['party', 'racing', 'sports'],
  racing: ['sports', 'arcade', 'party'],
  creative: ['roleplay', 'adventure', 'social'],
  mystery: ['adventure', 'horror', 'roleplay'],
  roleplay: ['social', 'creative', 'adventure'],
  sports: ['arcade', 'racing', 'party'],
  party: ['social', 'arcade', 'sports'],
  horror: ['mystery', 'adventure'],
};

export function relatedGenres(genre) {
  return RELATED_GENRES[genre] || [];
}

function bestFirst(a, b) {
  return String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' }) || String(a.id).localeCompare(String(b.id), 'en');
}

/* Every known game id with any play history on this device, as a Set. */
export function playedBefore() {
  const played = new Set();
  getRecent().forEach((id) => { if (GAME_MAP[id]) played.add(id); });
  const plays = readPlays();
  Object.keys(plays).forEach((id) => { if (GAME_MAP[id] && plays[id] > 0) played.add(id); });
  const log = readPlayLog();
  Object.keys(log).forEach((id) => { if (GAME_MAP[id] && Array.isArray(log[id]) && log[id].length) played.add(id); });
  return played;
}

/* The last game the player played: the newest entry of the recently played list.
   If that list is empty, the newest play in the saved play log. Else null. */
export function becauseBaseGame(recent = getRecent()) {
  for (const id of recent || []) {
    if (GAME_MAP[id]) return GAME_MAP[id];
  }
  const log = readPlayLog();
  let bestId = '';
  let bestTime = -Infinity;
  Object.keys(log).forEach((id) => {
    if (!GAME_MAP[id] || !Array.isArray(log[id])) return;
    log[id].forEach((entry) => {
      if (!entry) return;
      const t = Date.parse(entry.t || (entry.d ? `${entry.d}T12:00:00` : ''));
      if (Number.isFinite(t) && t > bestTime) { bestTime = t; bestId = id; }
    });
  });
  return bestId ? GAME_MAP[bestId] : null;
}

/* 3 to 4 unplayed games for the row: [{ game, same, related }].
   Same genre first, then related genres, then other unplayed games. */
export function becauseYouPlayedPicks(base, games = GAMES, played = playedBefore()) { 
  if (!base || !base.id) return [];
  const related = relatedGenres(base.genre);
  const pool = games.filter((g) => g && g.id !== base.id && !played.has(g.id));
  const seen = new Set();
  const picks = [];
  const add = (list, same, isRelated) => {
    list.sort(bestFirst).forEach((g) => {
      if (picks.length >= 4 || seen.has(g.id)) return;
      seen.add(g.id);
      picks.push({ game: g, same, related: isRelated });
    });
  };
  add(pool.filter((g) => g.genre === base.genre), true, false);
  add(pool.filter((g) => related.includes(g.genre)), false, true);
  add(pool.filter((g) => g.genre !== base.genre && !related.includes(g.genre)), false, false);
  return picks;
}

function cardHTML(g) {
  const genre = genreOf(g.genre);
  const badge = myRatingBadge(g);
  return `
    <article class="nh-card nh-card--favorite nh-card--because" data-game-card="${esc(g.id)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge placeholder-art">
        <a class="nh-art-link" href="#/game/${esc(g.id)}" aria-label="Open ${esc(g.title)}">
          <span class="nh-art placeholder-art"></span>
        </a>
        ${badge}
      </div>
      <a class="nh-card-link" href="#/game/${esc(g.id)}"><h3>${icon(genre.icon)}<span>${esc(g.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genre.label)}</p>
    </article>`;
}

/* The row for Home. Returns '' when the player has no recent game. */
export function becauseYouPlayedSection(recent = getRecent()) {
  const base = becauseBaseGame(recent);
  if (!base) return '';
  const played = playedBefore();
  const picks = becauseYouPlayedPicks(base, GAMES, played);
  if (picks.length < 3) return '';
  const sameCount = picks.filter((p) => p.same).length;
  const genre = genreOf(base.genre);
  const fine = sameCount
    ? `${sameCount} of ${picks.length} games ${sameCount === 1 ? 'is' : 'are'} from the same genre (${genre.label}). All of them are games you have not played yet.`
    : `None of the other ${genre.label} games are unplayed yet, so these are from related genres. All of them are games you have not played yet.`;
  return `
        <section class="nh-section nh-section--because" data-nh-because data-because-base="${esc(base.id)}" aria-labelledby="nh-because-title">
          <div class="nh-head"><h2 id="nh-because-title">Because you played ${esc(base.title)}</h2><div class="nh-head-tools"><a class="nh-see-all" href="#/discover?cat=${esc(base.genre)}">${esc(genre.label)} games ${icon('chevron-right')}</a>${rowMenuHTML('because', 'Because you played')}</div></div>
          <div class="nh-grid nh-grid--favorites nh-grid--because">${picks.map((p) => cardHTML(p.game)).join('')}</div>
          <p class="nh-continue-fine">${icon('info')} ${esc(fine)}</p>
        </section>`;
}
