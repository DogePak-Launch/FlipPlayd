// FlipPlayd — Game of the Day card for the Home page, and the Surprise me pick.
// The daily game comes from the date (the same game for everyone that day).
// Surprise me picks a different random game and never picks the game that is open now.

import { icon, esc, compact, genreOf } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { rowMenuHTML } from './home-rows.js';

/* Day number since 1 Jan 1970 in UTC. Every visitor gets the same number on the same day. */
export function dayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
}

/* Game of the Day: game id index = day number modulo the games list length. */
export function gameOfDay(date = new Date()) {
  if (!GAMES.length) return null;
  const n = dayNumber(date);
  return GAMES[((n % GAMES.length) + GAMES.length) % GAMES.length];
}

/* A random game, but never the one with id `avoid` (the game open now). Works offline: no network. */
export function surprisePick(avoid = '', rand = Math.random) {
  const game = GAME_MAP[avoid] ? GAME_MAP[avoid] : null;
  const pool = game && GAMES.length > 1 ? GAMES.filter((g) => g.id !== game.id) : GAMES;
  if (!pool.length) return null;
  const i = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
  return pool[i];
}

/* Wait until the router has drawn the game page, then scroll it to the top. */
function goToGame(id) {
  if (typeof window === 'undefined') return;
  window.location.hash = `#/game/${encodeURIComponent(id)}`;
  window.setTimeout(() => {
    if (document.querySelector('.gd-page')) window.scrollTo({ top: 0, behavior: 'auto' });
  }, 80);
}

/* The Game of the Day card. Same heart as the other Home cards; the Play button opens the game page. */
export function dailyPickHTML(game = gameOfDay()) {
  if (!game) return '';
  const genre = genreOf(game.genre);
  const fav = (store.state.favorites || []).includes(game.id);
  const href = `#/game/${esc(game.id)}`;
  return `
        <section class="nh-section nh-section--daily" data-nh-daily aria-labelledby="nh-daily-title">
          <div class="nh-head"><h2 id="nh-daily-title">Game of the Day</h2><div class="nh-head-tools"><span class="nh-daily-date">${icon('calendar')}New pick every day</span>${rowMenuHTML('daily', 'Game of the Day')}</div></div>
          <div class="nh-daily-card">
            <a class="nh-daily-art" href="${href}" aria-label="Open ${esc(game.title)}">
              <img src="${esc(game.image)}" alt="${esc(game.title)} cover" width="480" height="300" loading="lazy" decoding="async">
            </a>
            <div class="nh-daily-copy">
              <span class="nh-daily-tag" style="--nh-daily-accent:${esc(game.accent || '#16b889')}">${icon(genre.icon)}${esc(genre.label)}</span>
              <a class="nh-daily-name" href="${href}">${esc(game.title)}</a>
              <p class="nh-daily-line">${esc(game.tagline)}</p>
              <p class="nh-daily-meta">${compact(game.players)} playing${game.rating != null ? ` · ${game.rating.toFixed(1)} rating` : ''} · demo data</p>
            </div>
            <div class="nh-daily-actions">
              <button class="nh-fav nh-daily-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="nh-fav-daily" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
              <a class="nh-daily-play" href="${href}">${icon('play')}Play ${icon('arrow-right')}</a>
              <button class="nh-daily-surprise" type="button" data-daily-surprise>${icon('sparkles')}Surprise me</button>
            </div>
          </div>
        </section>`;
}

/* Wire the Surprise me button and keep the card's data-id current when the game changes. */
export function mountDailyPick(root) {
  const section = root && root.querySelector ? root.querySelector('[data-nh-daily]') : null;
  const button = section ? section.querySelector('[data-daily-surprise]') : null;
  if (!section || !button) return null;
  const onSurprise = () => {
    const pick = surprisePick(section.dataset.game || '');
    if (pick) goToGame(pick.id);
  };
  const onHash = () => {
    const game = gameOfDay();
    const fav = section.querySelector('.nh-fav');
    section.dataset.game = game ? game.id : '';
    if (fav && game) {
      const on = (store.state.favorites || []).includes(game.id);
      fav.classList.toggle('is-active', on);
      fav.setAttribute('aria-pressed', String(on));
      fav.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${game.title} ${on ? 'from' : 'to'} favorites`);
      fav.setAttribute('title', on ? 'Remove from favorites' : 'Add to favorites');
    }
  };
  onHash();
  button.addEventListener('click', onSurprise);
  window.addEventListener('hashchange', onHash);
  return () => {
    button.removeEventListener('click', onSurprise);
    window.removeEventListener('hashchange', onHash);
  };
}
