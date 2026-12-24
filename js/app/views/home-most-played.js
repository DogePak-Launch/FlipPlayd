// FlipPlayd — "Your most played" row on Home.
// recordsPlay(gameId) is called from addRecent in store.js: it adds one play for
// that game in a new field of the saved device data, plays: { "<gameId>": number }.
// Every change reads the full saved data, changes only plays, then saves it, so
// favorites, library, ratings, reviews, playLater and playDays are never lost.
// Unknown game ids and bad data are skipped, and the rest of the page keeps working.

import { esc, icon, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store, getRecent } from '../store.js';
import { rowMenuHTML } from './home-rows.js';

const STORAGE_KEY = 'flipplayd:site:v1';
const TOP = 4;
function readSaved() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    return null;
  }
}

/* Known game ids with a whole number of plays larger than zero. Bad entries are skipped. */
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

/* The saved play counts, as { gameId: number }. Bad data gives an empty object. */
export function readPlays() {
  const saved = readSaved();
  return saved ? cleanPlays(saved.plays) : {};
}

/* Add one play for a known game. Returns the new count, or null when the game is
   unknown or storage has no saved data or is not usable. */
export function recordPlay(gameId) {
  if (typeof gameId !== 'string' || !GAME_MAP[gameId]) return null;
  const saved = readSaved();
  if (!saved) return null;
  const plays = cleanPlays(saved.plays);
  const next = (plays[gameId] || 0) + 1;
  plays[gameId] = next;
  try {
    saved.plays = plays;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    return next;
  } catch (err) {
    return null;
  }
}

/* Play history by day: { "<gameId>": [{ "d": "YYYY-MM-DD", "t": ISO time }, ...] }, oldest first.
   It is a new field of the saved device data and keeps up to 366 days. */
function readPlayLog() {
  const saved = readSaved();
  return saved && saved.playLog && typeof saved.playLog === 'object' && !Array.isArray(saved.playLog) ? saved.playLog : {};
}
export { readPlayLog };

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/* Add one play for a known game on today's date. Returns the new list, or null. */
export function recordPlayLog(gameId, now = new Date()) {
  if (typeof gameId !== 'string' || !GAME_MAP[gameId]) return null;
  const saved = readSaved();
  if (!saved) return null;
  const log = readPlayLog();
  const day = localDateKey(now);
  const list = (Array.isArray(log[gameId]) ? log[gameId] : []).filter((e) => e && typeof e.d === 'string');
  list.push({ d: day, t: now.toISOString() });
  log[gameId] = list.slice(-500);
  /* Keep only the last 366 days. */
  const oldest = localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 365));
  Object.keys(log).forEach((id) => {
    if (!GAME_MAP[id]) { delete log[id]; return; }
    log[id] = log[id].filter((e) => e.d >= oldest);
    if (!log[id].length) delete log[id];
  });
  try {
    saved.playLog = log;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    return log[gameId];
  } catch (err) {
    return null;
  }
}

/* Up to 4 games with the most plays, highest first. A tie goes to the game
   played most recently (Recently played order). */
export function mostPlayedGames() {
  const plays = readPlays();
  const recent = getRecent();
  const rank = (id) => { const i = recent.indexOf(id); return i === -1 ? Number.MAX_SAFE_INTEGER : i; };
  return Object.keys(plays)
    .map((id) => ({ id, count: plays[id] }))
    .sort((a, b) => (b.count - a.count) || (rank(a.id) - rank(b.id)))
    .slice(0, TOP);
}

function cardHTML(game, count) {
  const genre = genreOf(game.genre);
  const fav = (store.state.favorites || []).includes(game.id);
  const title = esc(game.title);
  return `
    <article class="nh-card nh-card--favorite nh-card--mostp" data-game-card="${esc(game.id)}" data-plays="${count}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge placeholder-art">
        <a class="nh-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${title}">
          <span class="nh-art placeholder-art"></span>
        </a>
        <button class="nh-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="nh-fav-${esc(game.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${title} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
      </div>
      <div class="mp-meta"><a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>${myRatingBadge(game)}</div>
      <span class="mp-plays">${count} play${count === 1 ? '' : 's'}</span>
      <p class="nh-card-detail">${esc(genre.label)}</p>
    </article>`;
}

function rowHTML(rows) {
  const body = rows.length
    ? `<div class="nh-grid nh-grid--favorites nh-grid--mostp">${rows.map((r) => cardHTML(GAME_MAP[r.id], r.count)).join('')}</div>`
    : '';
  return `
        <section class="nh-section nh-section--mostp" data-nh-mostp aria-labelledby="nh-mostp-title"${rows.length ? '' : ' hidden'}>
          <div class="nh-head"><h2 id="nh-mostp-title">${icon('flame')}Your most played${rows.length ? ` <span class="nh-count">${rows.length}</span>` : ''}</h2><div class="nh-head-tools">${rowMenuHTML('mostp', 'Your most played')}</div></div>
          ${body}
        </section>`;
}

/* The row sits under "Up next" and above Favorites on Home. It stays hidden until a game is played. */
export function mostPlayedSection() {
  return rowHTML(mostPlayedGames());
}
