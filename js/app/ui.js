// FlipPlayd — shared UI helpers and reusable components.

import { icon, logoMark } from './icons.js';
import { GAME_MAP, GENRE_MAP } from './data/games.js';
import { CREATOR_MAP, USER_MAP, USERS } from './data/social.js';
import { AVATAR_BASE_MAP, AVATAR_COLOR_MAP } from './data/avatar.js';
import { isFavorite as favCheck, libraryEntry } from './store.js';
import { ratingFor } from './views/game-rating.js';
import { statusChipHTML } from './views/game-status.js';
import { isQueued, queueCardButtonHTML } from './views/play-queue.js';
import { isFollowing, followButtonHTML } from './views/following.js';
import { gameTagsHTML } from './views/game-tags.js';

export { icon, logoMark };

export function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function fmtInt(n) {
  return new Intl.NumberFormat('en-US').format(Number(n) || 0);
}

export function compact(n) {
  const num = Number(n) || 0;
  if (num >= 1000000) return (num / 1000000).toFixed(num >= 10000000 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(num >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K';
  return String(num);
}

export function plural(count, one, many) {
  return `${fmtInt(count)} ${count === 1 ? one : (many || one + 's')}`;
}

/* A local Date for a "YYYY-MM-DD" day key. The parts are used as local year, month and
   day. Plain new Date("YYYY-MM-DD") reads the key as UTC midnight, which shows the day
   before in time zones west of UTC. Returns null for any other value. */
export function localDateFromKey(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key == null ? '' : key));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return null;
  /* Reject a key that rolled over, for example 2026-02-31. */
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
  return d;
}

/* A Date for a day key (local parts, no UTC) or for a full time value. */
function dateForDisplay(value) {
  if (value == null || value === '') return null;
  const fromKey = localDateFromKey(value);
  if (fromKey) return fromKey;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDate(iso, opts = {}) {
  const d = dateForDisplay(iso);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', ...opts });
}

export function fmtDateShort(iso) {
  const d = dateForDisplay(iso);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function timeShort(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  if (diff < 0) return fmtDateShort(iso);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return fmtDateShort(iso);
}

export function shiftDays(iso, days) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString();
}

export function daysBetween(isoA, isoB) {
  const a = new Date(isoA).getTime();
  const b = new Date(isoB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.ceil(Math.abs(b - a) / 86400000);
}

/* ------------------------------------------------------------------ People */

export function getCreator(id, state) {
  if (id === 'me') {
    const user = state.user;
    const base = AVATAR_BASE_MAP[state.avatar.base] || AVATAR_BASE_MAP.nova;
    const color = AVATAR_COLOR_MAP[state.avatar.color] || AVATAR_COLOR_MAP.lime;
    return {
      id: 'me', name: (state.profile && state.profile.name) || user.displayName || 'You', handle: user.handle, avatarSrc: base.image, accent: color.hex,
      tagline: 'FlipPlayd player',
      bio: 'Builder of sky islands and cosy corners. Learning in public and sharing every draft along the way. This creator workspace stays in this browser.',
      followers: 0, joined: user.joined, location: user.country, verified: false, featured: false,
      badges: ['Rising Creator', 'Player', 'Founding Explorer'], isMe: true,
    };
  }
  return CREATOR_MAP[id] || null;
}

export function getUser(id, state) {
  if (id === 'me') {
    const base = AVATAR_BASE_MAP[state.avatar.base] || AVATAR_BASE_MAP.nova;
    const color = AVATAR_COLOR_MAP[state.avatar.color] || AVATAR_COLOR_MAP.lime;
    return {
      id: 'me', name: (state.profile && state.profile.name) || state.user.displayName || 'You', handle: state.user.handle, avatarSrc: base.image, accent: color.hex,
      online: true, presence: 'Online · FlipPlayd player', playing: null, level: 7, xp: 2400, nextXp: 4000,
      joined: state.user.joined, bio: state.user.bio, status: state.user.status,
      badges: ['Rising Creator', 'Player', 'Founding Explorer'], favoriteGames: state.favorites, lastSeen: 'Online now', isMe: true,
    };
  }
  return USER_MAP[id] || null;
}

export function getPerson(id, state) {
  if (id === 'flipplayd') {
    return { id: 'flipplayd', name: 'FlipPlayd Team', handle: 'flipplayd', logo: true, accent: '#b9ff4b', url: null, verified: true };
  }
  if (id === 'me') {
    const u = getUser('me', state);
    return { ...u, url: `#/profile/me` };
  }
  if (USER_MAP[id]) {
    const u = USER_MAP[id];
    return { ...u, url: `#/profile/${u.id}` };
  }
  if (CREATOR_MAP[id]) {
    const c = CREATOR_MAP[id];
    return { ...c, url: `#/creators/${c.id}` };
  }
  return { id, name: 'FlipPlayd Player', handle: 'player', initials: 'FP', accent: '#7c6cff', url: null };
}

export function getGame(id) {
  return GAME_MAP[id] || null;
}

export function genreOf(slug) {
  return GENRE_MAP[slug] || { slug, label: slug, icon: 'gamepad', color: '#7c6cff', blurb: '' };
}

export function avatarHTML(person, size = 'md', opts = {}) {
  if (!person) return '';
  const cls = `avatar avatar-${size}${opts.className ? ' ' + opts.className : ''}`;
  const style = `--av-accent:${esc(person.accent || '#7c6cff')}`;
  const status = opts.status
    ? `<i class="avatar-status ${person.online ? 'is-online' : 'is-offline'}" aria-hidden="true"></i>` : '';
  let inner;
  if (person.logo) {
    inner = `<span class="avatar-logo">${logoMark('avatar-logo-mark')}</span>`;
  } else if (person.avatarSrc) {
    inner = `<img src="${esc(person.avatarSrc)}" alt="" loading="lazy" decoding="async">`;
  } else {
    inner = `<span class="avatar-initials" aria-hidden="true">${esc(person.initials || person.name.slice(0, 2).toUpperCase())}</span>`;
  }
  return `<span class="${cls}" style="${style}" ${opts.label ? `role="img" aria-label="${esc(opts.label)}"` : ''}>${inner}${status}</span>`;
}

export function personLink(id, state, opts = {}) {
  const p = getPerson(id, state);
  const inner = `${avatarHTML(p, opts.size || 'sm')}<span class="person-link-copy"><strong>${esc(p.name)}</strong>${opts.sub ? `<small>${esc(opts.sub)}</small>` : ''}</span>`;
  if (!p.url) return `<span class="person-link">${inner}</span>`;
  return `<a class="person-link" href="${p.url}">${inner}</a>`;
}

/* ------------------------------------------------------------------ Ratings & meta */

export const DEVICE_META = {
  web: { label: 'Web browser', icon: 'browser' },
  chromebook: { label: 'Chromebook', icon: 'laptop' },
  tablet: { label: 'Tablet', icon: 'tablet' },
  mobile: { label: 'Mobile', icon: 'phone' },
};

export function starsHTML(rating, opts = {}) {
  const rounded = Math.round((Number(rating) || 0) * 2) / 2;
  let out = '';
  for (let i = 1; i <= 5; i += 1) {
    out += `<span class="star ${i <= rounded ? 'is-full' : (i - 0.5 === rounded ? 'is-half' : '')}">${icon(i <= rounded ? 'star-fill' : 'star')}</span>`;
  }
  return `<span class="stars" aria-label="${Number(rating || 0).toFixed(1)} out of 5 stars">${out}</span>${opts.value ? `<span class="stars-value">${Number(rating).toFixed(1)}</span>` : ''}`;
}

/* A small mint badge with the player's own star rating. Empty when the game is not rated. */
export function myRatingBadge(game, extraClass = '') {
  const id = typeof game === 'string' ? game : (game && game.id);
  const stars = ratingFor(id);
  if (!stars) return '';
  return `<span class="my-rate${extraClass ? ` ${esc(extraClass)}` : ''}" data-my-rate="${esc(stars)}" title="Your rating: ${stars} out of 5" aria-label="Your rating: ${stars} out of 5 stars"><span class="my-rate-star">${icon('star-fill')}</span>${stars}</span>`;
}

export function demoTag(label = 'Saved on this device') {
  return `<span class="demo-tag" title="Saved in this browser">${esc(label)}</span>`;
}

/* ------------------------------------------------------------------ Game card */

export function gameCard(game, state, opts = {}) {
  if (!game) return '';
  const fav = favCheck(state, game.id);
  const following = isFollowing(game.id);
  const queued = isQueued(game.id);
  const genre = genreOf(game.genre);
  const entry = opts.progress != null ? { progress: opts.progress } : libraryEntry(state, game.id);
  const progress = opts.showProgress && entry ? entry.progress : null;
  const friend = opts.friendId ? getPerson(opts.friendId, state) : null;
  return `
  <article class="gcard${progress != null ? ' gcard--progress' : ''}" data-game-card="${esc(game.id)}">
    <div class="gcard-media">
      <a class="gcard-cover" href="#/game/${esc(game.id)}" aria-label="View ${esc(game.title)} details"></a>
      <div class="gcard-badges">
        <span class="badge" style="--badge-color:${esc(genre.color)}">${esc(genre.label)}</span>
        ${myRatingBadge(game)}
        ${statusChipHTML(game.id)}
        ${following ? `<span class="follow-chip" data-follow-chip>${icon('check')}Following</span>` : ''}
      </div>
      <button class="gcard-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="fav-${esc(game.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
      ${queueCardButtonHTML(game.id, queued)}
      <button class="gcard-play" type="button" data-action="play-game" data-id="${esc(game.id)}" data-play-key="card:${esc(game.id)}" aria-label="Open ${esc(game.title)} game page">${icon('play')}<span>Play</span></button>
      ${progress != null ? `<div class="gcard-progress" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><i style="width:${Math.max(2, Math.min(100, progress))}%"></i></div>` : ''}
    </div>
    <div class="gcard-body">
      <div class="gcard-title-row">
        <h3><a href="#/game/${esc(game.id)}">${esc(game.title)}</a></h3>
        ${opts.rank ? `<span class="gcard-rank" aria-label="Rank ${opts.rank}">#${opts.rank}</span>` : ''}
        <details class="gcard-menu">
          <summary class="gcard-menu-btn" aria-label="More options for ${esc(game.title)}" title="More options">${icon('dots')}</summary>
          <div class="gcard-menu-pop" role="menu">
            <a class="gcard-menu-item" role="menuitem" href="#/compare?a=${esc(game.id)}" data-gcard-compare="${esc(game.id)}">${icon('chart')}<span>Compare with…</span></a>
          </div>
        </details>
      </div>
      <p class="gcard-meta">${esc(genre.label)}</p>
      ${gameTagsHTML(game, { max: 2, className: 'gcard-tags' })}
      ${followButtonHTML(game, 'gd-follow--card')}
      ${friend ? `<div class="gcard-friend">${avatarHTML(friend, 'xs', { status: false })}<span><strong>${esc(friend.name)}</strong> is playing now</span></div>` : ''}
      ${progress != null ? `<div class="gcard-continue"><span>${progress}% complete</span><button class="link-btn" type="button" data-action="play-game" data-id="${esc(game.id)}" data-play-key="continue:${esc(game.id)}">Continue ${icon('arrow-right')}</button></div>` : ''}
    </div>
  </article>`;
}

export function gameGrid(games, state, opts = {}) {
  if (!games.length) return '';
  return `<div class="game-grid">${games.map((g) => gameCard(g, state, opts.cardOpts || {})).join('')}</div>`;
}

export function railHTML(id, label, games, state, opts = {}) {
  if (!games.length) return '';
  return `
  <div class="rail-wrap" data-rail-wrap>
    <button class="rail-arrow rail-arrow--prev" type="button" data-rail-target="${esc(id)}" data-rail-dir="-1" aria-label="Scroll ${esc(label)} left" hidden>${icon('chevron-left')}</button>
    <div class="rail" id="${esc(id)}" role="list" aria-label="${esc(label)}" tabindex="0">
      ${games.map((g) => `<div class="rail-item" role="listitem">${gameCard(g, state, opts.card || {})}</div>`).join('')}
    </div>
    <button class="rail-arrow rail-arrow--next" type="button" data-rail-target="${esc(id)}" data-rail-dir="1" aria-label="Scroll ${esc(label)} right" hidden>${icon('chevron-right')}</button>
  </div>`;
}

export function sectionHead(title, opts = {}) {
  return `
  <div class="section-head">
    <div class="section-head-copy">
      <h2>${opts.iconName ? `<span class="section-head-icon" style="--sh-color:${esc(opts.color || '#2fd8ff')}">${icon(opts.iconName)}</span>` : ''}${esc(title)}${opts.count != null ? `<span class="section-count">${esc(opts.count)}</span>` : ''}</h2>
      ${opts.subtitle ? `<p>${esc(opts.subtitle)}</p>` : ''}
    </div>
    ${opts.href ? `<a class="see-all" href="${esc(opts.href)}">${esc(opts.linkLabel || 'See all')} ${icon('arrow-right')}</a>` : ''}
  </div>`;
}

export function pageHead(opts) {
  /* Secondary section heads on a page that already has an h1 pass heading: 'h2'. */
  const tag = opts.heading === 'h2' ? 'h2' : 'h1';
  return `
  <header class="page-head">
    <div class="page-head-copy">
      ${opts.eyebrow ? `<p class="eyebrow">${opts.eyebrow}</p>` : ''}
      <${tag}>${opts.title}</${tag}>
      ${opts.desc ? `<p class="page-desc">${opts.desc}</p>` : ''}
    </div>
    ${opts.actions ? `<div class="page-head-actions">${opts.actions}</div>` : ''}
  </header>`;
}

export function emptyState(opts) {
  /* Whole-page empty states (unknown game, player, group…) pass heading 'h1'
     so the page still has a top-level heading. Nested empty states keep <h2>. */
  const tag = opts.heading === 'h1' ? 'h1' : 'h2';
  return `
  <div class="empty-state">
    <span class="empty-icon">${icon(opts.iconName || 'compass')}</span>
    <${tag}>${esc(opts.title)}</${tag}>
    <p>${opts.desc || ''}</p>
    ${opts.actions ? `<div class="empty-actions">${opts.actions}</div>` : ''}
  </div>`;
}

export function demoNote(text) {
  return `<div class="inline-note">${icon('info')}<div><strong>Good to know.</strong> ${text}</div></div>`;
}

/* ------------------------------------------------------------------ Reviews */

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

export function getReviews(game, state) {
  const pool = [];
  const seeded = pool.map((r, i) => ({
    id: `seed-${game.id}-${i}`, authorId: 'u1', rating: r.rating, title: r.title, body: r.body,
    at: game.updated || new Date().toISOString(), helpful: 0, seeded: true,
  }));
  const saved = state && state.reviews && state.reviews[game.id];
  const mine = saved && typeof saved === 'object' ? saved : null;
  return { seeded, mine };
}

export function helpfulCount(review, state) {
  return (review.helpful || 0) + (review.seeded && state.reviewHelpful[review.id] ? 1 : 0);
}

/* ------------------------------------------------------------------ Misc */

export function setPageTitle(title) {
  document.title = title ? `${title} · FlipPlayd` : 'FlipPlayd — Discover. Play. Create.';
}

export function creatorUrl(id) {
  return `#/creators/${id}`;
}

export function listGames(ids) {
  return ids.map((id) => GAME_MAP[id]).filter(Boolean);
}

export function getAllUsersSorted(state) {
  return USERS.slice();
}
