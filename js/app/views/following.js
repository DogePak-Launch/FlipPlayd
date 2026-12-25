// FlipPlayd — follow a game (wishlist) and the Following page (#/following).
// Followed game ids are saved on this device under one key (flipplayd:following:v1).
// Newest first, no duplicates. Bad or missing data gives an empty list.

import { icon, esc, pageHead, genreOf } from '../ui.js';
import { GAME_MAP } from '../data/games.js';

export const FOLLOWING_KEY = 'flipplayd:following:v1';
const MAX_FOLLOWING = 100;

function cleanIds(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  value.forEach((id) => {
    if (typeof id === 'string' && GAME_MAP[id] && !seen.has(id)) { seen.add(id); out.push(id); }
  });
  return out.slice(0, MAX_FOLLOWING);
}

/* Followed game ids, newest first. Never throws. */
export function readFollowing() {
  try {
    return cleanIds(JSON.parse(window.localStorage.getItem(FOLLOWING_KEY) || '[]'));
  } catch (err) {
    return [];
  }
}

function writeFollowing(ids) {
  const clean = cleanIds(ids);
  try { window.localStorage.setItem(FOLLOWING_KEY, JSON.stringify(clean)); return clean; } catch (err) { return null; }
}

export function isFollowing(id) {
  return Boolean(id) && readFollowing().includes(id);
}

/* Add or remove one game from the follow list. Returns { on, saved }. */
export function toggleFollowing(id) {
  if (!GAME_MAP[id]) return { on: false, saved: false };
  const list = readFollowing();
  const on = !list.includes(id);
  const next = on ? [id, ...list.filter((x) => x !== id)] : list.filter((x) => x !== id);
  const saved = writeFollowing(next);
  return { on, saved: Boolean(saved) };
}

/* Small "Following" chip for a game card. Empty when the game is not followed. */
export function followChipHTML(id) {
  return isFollowing(id) ? `<span class="follow-chip" data-follow-chip>${icon('check')}Following</span>` : '';
}

/* Follow button for a game page or a game card. */
export function followButtonHTML(game, extraClass = '') {
  if (!game || !game.id) return '';
  const on = isFollowing(game.id);
  return `<button class="gd-follow-btn${on ? ' is-active' : ''}${extraClass ? ` ${extraClass}` : ''}" type="button" data-action="toggle-follow" data-id="${esc(game.id)}" aria-pressed="${on}" aria-label="${on ? 'Stop following' : 'Follow'} ${esc(game.title)}">${icon(on ? 'check' : 'plus')}<span data-follow-label>${on ? 'Following' : 'Follow'}</span></button>`;
}

/* Put every follow button and card chip for one game in step after a toggle. */
export function syncFollowButtons(id, on) {
  document.querySelectorAll('[data-action="toggle-follow"]').forEach((btn) => {
    if (btn.dataset.id !== id) return;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
    const svg = btn.querySelector('svg');
    if (svg) svg.outerHTML = icon(on ? 'check' : 'plus');
    const label = btn.querySelector('[data-follow-label]');
    if (label) label.textContent = on ? 'Following' : 'Follow';
  });
  const game = GAME_MAP[id];
  document.querySelectorAll(`[data-game-card="${id}"]`).forEach((card) => {
    const has = card.querySelector('[data-follow-chip]');
    if (on && !has) {
      const chip = document.createElement('span');
      chip.className = 'follow-chip follow-chip--card';
      chip.setAttribute('data-follow-chip', '');
      chip.innerHTML = `${icon('check')}Following`;
      card.appendChild(chip);
    } else if (!on && has) {
      has.remove();
    }
    if (game) card.classList.toggle('is-followed', on);
  });
}

/* The Following page (#/following): every followed game with its category and Open. */
export function followingView() {
  const ids = readFollowing();
  const games = ids.map((id) => GAME_MAP[id]).filter(Boolean);
  const body = games.length
    ? `<div class="follow-grid" data-follow-grid>${games.map((game) => {
      const genre = genreOf(game.genre);
      return `
      <article class="panel follow-card" data-follow-card="${esc(game.id)}">
        <span class="follow-art placeholder-art" aria-hidden="true"></span>
        <div class="follow-copy">
          <h2>${esc(game.title)}</h2>
          <p class="follow-cat">${icon(genre.icon)}${esc(genre.label)}</p>
        </div>
        <div class="follow-actions">
          <a class="btn btn-primary btn-sm" href="#/game/${esc(game.id)}">Open ${icon('arrow-right')}</a>
          <button class="btn btn-ghost btn-sm" type="button" data-action="toggle-follow" data-id="${esc(game.id)}" aria-pressed="true">${icon('x')}<span data-follow-label>Unfollow</span></button>
        </div>
      </article>`;
    }).join('')}</div>`
    : `<div class="empty-state" data-follow-empty>
        <span class="empty-icon">${icon('heart')}</span>
        <h2>No followed games yet</h2>
        <p>Press Follow on a game card or a game page. Your followed games show up here and get a small Following chip on their cards.</p>
        <div class="empty-actions"><a class="btn btn-primary" href="#/discover">${icon('compass')} Find a game</a><a class="btn btn-ghost" href="#/home">Go Home</a></div>
      </div>`;

  const html = `
  <div class="page page--following">
    ${pageHead({
    eyebrow: `${icon('heart')} FOLLOWING`,
    title: 'Games you follow.',
    desc: 'A wishlist of games saved in this browser. Follow a game from any game card or game page. Nothing here sends a message or needs an account.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('compass')} Find more games</a><a class="btn btn-primary" href="#/home">${icon('home')} Back to Home</a>`,
  })}
    <p class="follow-count" data-follow-count>${games.length} followed ${games.length === 1 ? 'game' : 'games'}</p>
    ${body}
  </div>`;

  /* Follow buttons use the global data-action="toggle-follow" handler (actions.js),
     which draws this page again after an unfollow. */
  return { title: 'Following', html };
}
