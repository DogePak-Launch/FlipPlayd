// FlipPlayd — "Your rating" card on the game page, and the "Games you rated" list on your profile.
// A rating is a star count from 1 to 5. It is saved in the site store under one new key,
// state.ratings, as { "<gameId>": 4 }. Favorites, library, history and profile data are not touched.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { recordQuestEvent } from './home-quests.js';

export const RATING_STARS = 5;
export const RATINGS_KEY = 'ratings';
export const RATINGLOG_KEY = 'flipplayd:ratinglog:v1';
export const THANKS_MS = 2000;

/* When each rating was saved, as { gameId: ISO time }. Older ratings have no time here. */
export function readRatingLog() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RATINGLOG_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out = {};
    Object.keys(parsed).forEach((id) => {
      if (id && GAME_MAP[id] && typeof parsed[id] === 'string' && parsed[id]) out[id] = parsed[id].slice(0, 40);
    });
    return out;
  } catch (err) {
    return {};
  }
}

function recordRatingTime(gameId, on) {
  const log = readRatingLog();
  if (on) log[gameId] = new Date().toISOString();
  else delete log[gameId];
  try { window.localStorage.setItem(RATINGLOG_KEY, JSON.stringify(log)); } catch (err) { /* storage unavailable */ }
}

function cleanValue(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > RATING_STARS) return 0;
  return n;
}

/* All saved ratings as a plain { gameId: stars } object. Never throws: bad data gives {}. */
export function readRatings() {
  let raw = null;
  try {
    raw = store.state ? store.state.ratings : null;
  } catch (err) {
    return {};
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  Object.keys(raw).forEach((id) => {
    const n = cleanValue(raw[id]);
    if (id && n) out[id] = n;
  });
  return out;
}

/* The saved rating for one game (0 when the player has not rated it). */
export function ratingFor(gameId) {
  if (!gameId) return 0;
  return cleanValue(readRatings()[gameId]);
}

/* Saved ratings in the order the player made them, newest first. */
export function ratedEntries() {
  const map = readRatings();
  return Object.keys(map)
    .filter((id) => GAME_MAP[id])
    .map((id) => ({ game: GAME_MAP[id], stars: map[id] }))
    .reverse();
}

/* Save, change or remove the rating of one game. Only the ratings key changes. */
export function setRating(gameId, stars) {
  const value = cleanValue(stars);
  if (!gameId || typeof gameId !== 'string') return 0;
  store.update((state) => {
    const next = {};
    const current = state.ratings;
    if (current && typeof current === 'object' && !Array.isArray(current)) {
      Object.keys(current).forEach((id) => {
        const n = cleanValue(current[id]);
        if (id && n && id !== gameId) next[id] = n;
      });
    }
    /* Removed games go last, so the list stays in the order the player rated them. */
    if (value) {
      const keys = Object.keys(next);
      const kept = keys.filter((id) => id !== gameId);
      if (kept.length !== keys.length) delete next[gameId];
      next[gameId] = value;
    }
    state.ratings = next;
  }, { silent: true });
  /* A saved rating counts toward the "Rate 1 game" daily quest on Home. */
  if (value) recordQuestEvent('ratings');
  recordRatingTime(gameId, Boolean(value));
  /* Tell the Ratings & reviews panel on the game page to redraw its star breakdown. */
  try { window.dispatchEvent(new CustomEvent('flipplayd:ratings-changed')); } catch (err) { /* ignore */ }
  return value;
}

export function starsText(stars) {
  const n = cleanValue(stars);
  return `${n} out of ${RATING_STARS}`;
}

/* ---------- Game page card ---------- */

function statusHTML(current) {
  if (!current) return 'Tap a star to rate this game.';
  return `<span class="gd-rate-saved">${icon('star-fill')}Your rating: ${esc(starsText(current))}</span><button class="gd-rate-remove" type="button" data-rate-remove>Remove</button>`;
}

function starsHTML(game, current) {
  const name = esc(game.title);
  let out = '';
  for (let n = 1; n <= RATING_STARS; n += 1) {
    const on = n <= current;
    out += `<button class="gd-rate-star${on ? ' is-on' : ''}" type="button" data-rate-star="${n}" aria-pressed="${on}" aria-label="Rate ${n} star${n === 1 ? '' : 's'}" title="Rate ${n} star${n === 1 ? '' : 's'} for ${name}">${icon(on ? 'star-fill' : 'star')}</button>`;
  }
  return out;
}

/* Small card under the Play row. The demo rating number and review count are not part of it. */
export function ratingCardHTML(game, current = ratingFor(game && game.id)) {
  if (!game || !game.id) return '';
  return `
        <section class="gd-rate" data-gd-rate aria-labelledby="gd-rate-title">
          <div class="gd-rate-head">
            <h2 class="gd-rate-title" id="gd-rate-title">${icon('star-fill')}Your rating</h2>
            <p class="gd-rate-thanks" data-rate-thanks role="status" aria-live="polite" hidden></p>
          </div>
          <div class="gd-rate-stars" role="group" aria-label="Rate ${esc(game.title)} from 1 to ${RATING_STARS} stars" data-rate-stars>${starsHTML(game, current)}</div>
          <p class="gd-rate-status" data-rate-status role="status" aria-live="polite">${statusHTML(current)}</p>
        </section>`;
}

/* Card behavior: tap a star to save, Remove to clear, a short thank-you line for about 2 seconds. */
export function mountRatingCard(scope, game) {
  const card = scope && scope.querySelector ? scope.querySelector('[data-gd-rate]') : null;
  if (!card || !game || !game.id) return () => {};
  const starsBox = card.querySelector('[data-rate-stars]');
  const status = card.querySelector('[data-rate-status]');
  const thanks = card.querySelector('[data-rate-thanks]');
  let timer = null;
  let current = ratingFor(game.id);

  const hideThanks = () => {
    window.clearTimeout(timer);
    timer = null;
    if (thanks) { thanks.hidden = true; thanks.textContent = ''; }
  };
  const showThanks = () => {
    if (!thanks) return;
    window.clearTimeout(timer);
    thanks.textContent = 'Thanks! Your rating is saved on this device.';
    thanks.hidden = false;
    timer = window.setTimeout(() => { thanks.hidden = true; thanks.textContent = ''; }, THANKS_MS);
  };
  const draw = () => {
    if (starsBox) starsBox.innerHTML = starsHTML(game, current);
    if (status) status.innerHTML = statusHTML(current);
  };
  const onClick = (event) => {
    const target = event.target && event.target.closest ? event.target.closest('[data-rate-star], [data-rate-remove]') : null;
    if (!target || !card.contains(target)) return;
    if (target.hasAttribute('data-rate-remove')) {
      current = setRating(game.id, 0);
      hideThanks();
      draw();
      const first = starsBox ? starsBox.querySelector('[data-rate-star]') : null;
      if (first) try { first.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      return;
    }
    const stars = Number(target.getAttribute('data-rate-star'));
    current = setRating(game.id, stars);
    draw();
    showThanks();
  };
  card.addEventListener('click', onClick);
  return () => {
    card.removeEventListener('click', onClick);
    window.clearTimeout(timer);
  };
}

/* ---------- Profile: "Games you rated" ---------- */

function starRowHTML(stars) {
  let out = '';
  for (let n = 1; n <= RATING_STARS; n += 1) {
    out += `<span class="mini-rated-star${n <= stars ? ' is-on' : ''}" aria-hidden="true">${icon(n <= stars ? 'star-fill' : 'star')}</span>`;
  }
  return out;
}

/* The section for your own profile. Returns '' when there are no ratings, so it stays hidden. */
export function ratedSectionHTML() {
  const entries = ratedEntries();
  if (!entries.length) return '';
  return `
            <section class="panel profile-panel" aria-labelledby="profile-rated-title" data-profile-rated>
              <div class="panel-title-row"><h2 id="profile-rated-title">${icon('star-fill')} Games you rated</h2><span class="demo-tag">${entries.length} game${entries.length === 1 ? '' : 's'} · saved in this browser</span></div>
              <div class="mini-games">${entries.map(({ game, stars }) => `<a class="mini-game mini-rated" href="#/game/${esc(game.id)}" data-rated-game="${esc(game.id)}"><span class="mini-game-art placeholder-art" aria-hidden="true"></span><span><strong>${esc(game.title)}</strong><small class="mini-rated-stars" title="${esc(starsText(stars))}">${starRowHTML(stars)}<span class="mini-rated-text">${esc(starsText(stars))}</span></small></span></a>`).join('')}</div>
              <p class="section-fineprint">${icon('info')} Your ratings stay in this browser. Tap a game to open its page and change or remove its rating.</p>
            </section>`;
}
