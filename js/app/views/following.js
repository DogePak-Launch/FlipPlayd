// FlipPlayd — follow a game (wishlist) and the Following page (#/following).
// Followed game ids are saved on this device under one key (flipplayd:following:v1).
// Followed tag slugs come from flipplayd:followtags:v1 (game-tags.js).
// Newest first, no duplicates. Bad or missing data gives an empty list.

import { icon, esc, pageHead, genreOf } from '../ui.js';
import { GAME_MAP, TAG_MAP, gamesByTag } from '../data/games.js';
import { toast } from '../toast.js';
import { readFollowedTags, toggleFollowTag } from './game-tags.js';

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

/* ---------- Following page (#/following): followed games and followed tags ---------- */

/* Followed tags from flipplayd:followtags:v1 with the number of games for each. */
function followedTagsForPage() {
  return readFollowedTags()
    .map((slug) => TAG_MAP[slug])
    .filter(Boolean)
    .map((t) => ({ slug: t.slug, label: t.label, count: gamesByTag(t.slug).length }));
}

function gamesBodyHTML(games) {
  if (!games.length) {
    return `<div class="empty-state" data-follow-empty="games">
        <span class="empty-icon">${icon('heart')}</span>
        <h2>No followed games yet</h2>
        <p>Press Follow on a game card or a game page. Your followed games show up here and get a small Following chip on their cards.</p>
        <div class="empty-actions"><a class="btn btn-primary" href="#/discover">${icon('compass')} Find a game</a><a class="btn btn-ghost" href="#/home">Go Home</a></div>
      </div>`;
  }
  return `<div class="follow-grid" data-follow-grid>${games.map((game) => {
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
  }).join('')}</div>`;
}

function tagsBodyHTML(tags) {
  if (!tags.length) {
    return `<div class="empty-state" data-follow-empty="tags">
        <span class="empty-icon">${icon('tag')}</span>
        <h2>No followed tags yet</h2>
        <p>Open any tag page and press Follow. Your followed tags show up here and on the Home page.</p>
        <div class="empty-actions"><a class="btn btn-primary" href="#/games">${icon('gamepad')} Browse all games</a><a class="btn btn-ghost" href="#/discover">${icon('compass')} Discover games</a></div>
      </div>`;
  }
  return `<div class="follow-grid" data-follow-tag-grid>${tags.map((t) => `
      <article class="panel follow-card follow-tag-card" data-follow-tag-card="${esc(t.slug)}">
        <span class="follow-art follow-tag-art" aria-hidden="true">#</span>
        <div class="follow-copy">
          <h2>#${esc(t.label)}</h2>
          <p class="follow-cat">${icon('tag')} ${t.count} ${t.count === 1 ? 'game' : 'games'}</p>
        </div>
        <div class="follow-actions">
          <a class="btn btn-primary btn-sm" href="#/tag/${esc(t.slug)}">Open ${icon('arrow-right')}</a>
          <button class="btn btn-ghost btn-sm" type="button" data-follow-tag="${esc(t.slug)}" aria-pressed="true">${icon('x')}<span data-follow-tag-label>Unfollow</span></button>
        </div>
      </article>`).join('')}</div>`;
}

function followCountHTML(gameCount, tagCount) {
  return `<span data-follow-games-count>${gameCount}</span> followed ${gameCount === 1 ? 'game' : 'games'} · <span data-follow-tags-count>${tagCount}</span> followed ${tagCount === 1 ? 'tag' : 'tags'}`;
}

export function followingView() {
  const ids = readFollowing();
  const games = ids.map((id) => GAME_MAP[id]).filter(Boolean);
  const tags = followedTagsForPage();
  const html = `
  <div class="page page--following">
    ${pageHead({
    eyebrow: `${icon('heart')} FOLLOWING`,
    title: 'Games and tags you follow.',
    desc: 'A wishlist saved in this browser. Follow a game from any game card or game page, and follow a tag on any tag page. Nothing here sends a message or needs an account.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('compass')} Find more games</a><a class="btn btn-primary" href="#/home">${icon('home')} Back to Home</a>`,
  })}
    <p class="follow-count" data-follow-count>${followCountHTML(games.length, tags.length)}</p>
    <div class="follow-filter-chips" role="group" aria-label="Show followed games or followed tags" data-follow-chips>
      <button class="chip chip-sm follow-filter-chip is-active" type="button" data-follow-filter="games" aria-pressed="true">${icon('gamepad')} Games <span class="follow-filter-n" data-follow-filter-count="games">${games.length}</span></button>
      <button class="chip chip-sm follow-filter-chip" type="button" data-follow-filter="tags" aria-pressed="false">${icon('tag')} Tags <span class="follow-filter-n" data-follow-filter-count="tags">${tags.length}</span></button>
    </div>
    <div class="follow-panel" data-follow-panel="games">${gamesBodyHTML(games)}</div>
    <div class="follow-panel" data-follow-panel="tags" hidden><div data-follow-tags-body>${tagsBodyHTML(tags)}</div></div>
  </div>`;

  /* Follow buttons on game cards use the global data-action="toggle-follow" handler in
     actions.js, which draws this page again after an unfollow. The filter chips and the
     tag Unfollow buttons are handled here so the chosen chip stays open. */
  return {
    title: 'Following', html,
    mount(root) {
      const chips = Array.from(root.querySelectorAll('[data-follow-filter]'));
      const panels = Array.from(root.querySelectorAll('[data-follow-panel]'));
      const setFilter = (next) => {
        const filter = next === 'tags' ? 'tags' : 'games';
        chips.forEach((c) => {
          const on = c.dataset.followFilter === filter;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        panels.forEach((p) => { p.hidden = p.dataset.followPanel !== filter; });
      };
      const onClick = (event) => {
        const chip = event.target.closest ? event.target.closest('[data-follow-filter]') : null;
        if (chip) { event.preventDefault(); setFilter(chip.dataset.followFilter); return; }
        const un = event.target.closest ? event.target.closest('[data-follow-tag]') : null;
        if (!un) return;
        event.preventDefault();
        const slug = un.dataset.followTag;
        const res = toggleFollowTag(slug);
        if (!res.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
        const info = TAG_MAP[slug];
        toast(res.on ? `You follow #${info ? info.label : slug}.` : `You stopped following #${info ? info.label : slug}.`, { icon: res.on ? 'check' : 'tag' });
        const tags = followedTagsForPage();
        const body = root.querySelector('[data-follow-tags-body]');
        if (body) body.innerHTML = tagsBodyHTML(tags);
        const chipCount = root.querySelector('[data-follow-filter-count="tags"]');
        if (chipCount) chipCount.textContent = String(tags.length);
        const countLine = root.querySelector('[data-follow-count]');
        const gameCount = root.querySelectorAll('[data-follow-card]').length;
        if (countLine) countLine.innerHTML = followCountHTML(gameCount, tags.length);
      };
      root.addEventListener('click', onClick);
      return () => root.removeEventListener('click', onClick);
    },
  };
}
