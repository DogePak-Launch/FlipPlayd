// FlipPlayd — profile page upgrade on your own profile:
// 1) Badge shelf: the achievements earned so far, from the existing badge data.
// 2) Favorite games row: the games you saved with the heart.
// 3) "Copy profile link" button: copies https://dogepak-launch.github.io/FlipPlayd/index.html#/profile/me
// Read-only: it never changes saved data.

import { icon, esc, compact, genreOf, myRatingBadge, fmtDate } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { profileBadgeState } from './profile-achievements.js';
import { journeyBadgeState } from './achievements.js';
import { readUnlocked, REAL_BADGES } from './badge-engine.js';
import { copyToClipboard } from './saved.js';
import { toast } from '../toast.js';

/* The public profile link the button copies. */
export const PROFILE_LINK = 'https://dogepak-launch.github.io/FlipPlayd/index.html#/profile/me';

/* Every earned achievement: the Player Journey badges first, then the player badges. */
export function earnedShelfBadges(state) {
  const journey = journeyBadgeState(state).filter((b) => b.earned).map((b) => ({ id: b.id, name: b.name, desc: b.desc, icon: b.icon }));
  const profile = profileBadgeState(state).badges.filter((b) => b.earned).map((b) => ({ id: b.id, name: b.name, desc: b.hint, icon: b.icon }));
  const seen = new Set();
  return [...journey, ...profile].filter((b) => (seen.has(b.id) ? false : (seen.add(b.id), true)));
}

/* The "Recent badges" strip: the last 4 earned badges with their dates, newest first.
   Returns '' when no badge is earned yet. */
export function recentBadgesStripHTML() {
  const unlocked = readUnlocked();
  const earned = REAL_BADGES
    .map((b, index) => ({ id: b.id, name: b.name, how: b.how, icon: b.icon, index, date: unlocked[b.id] || '' }))
    .filter((b) => b.date)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.index - b.index)
    .slice(0, 4);
  if (!earned.length) return '';
  return `
    <section class="panel profile-panel pup-recent-badges" data-recent-badges aria-labelledby="profile-recent-badges-title">
      <div class="panel-title-row">
        <h2 id="profile-recent-badges-title">${icon('trophy')} Recent badges <span class="nh-count">${earned.length}</span></h2>
        <a class="see-all" href="#/achievements">All achievements ${icon('arrow-right')}</a>
      </div>
      <ul class="rb-strip">${earned.map((b) => `<li class="rb-item" data-recent-badge="${esc(b.id)}" title="${esc(b.how)}"><span class="rb-icon" aria-hidden="true">${icon(b.icon)}</span><strong class="rb-name">${esc(b.name)}</strong><small class="rb-date" data-recent-badge-date>${esc(fmtDate(b.date))}</small></li>`).join('')}</ul>
      <p class="section-fineprint">${icon('info')} Your last ${earned.length} earned ${earned.length === 1 ? 'badge' : 'badges'}, newest first. Open All achievements to see every badge.</p>
    </section>`;
}

/* The badge shelf: earned achievements only. Shows a short note when none are earned yet. */
export function badgeShelfHTML(state) {
  const earned = earnedShelfBadges(state);
  const body = earned.length
    ? `<ul class="pup-shelf" data-badge-shelf>${earned.map((b) => `<li class="pup-badge" data-achievement="${esc(b.id)}" title="${esc(b.desc)}"><span class="pup-badge-icon">${icon(b.icon)}</span><strong>${esc(b.name)}</strong><small>${esc(b.desc)}</small></li>`).join('')}</ul>`
    : `<div class="mini-empty" data-badge-shelf-empty>${icon('trophy')} <span>No badges earned yet. Play games, save favorites, rate and review to fill your shelf.</span> <a class="nh-fav-empty-link nh-fav-empty-link--ghost" href="#/achievements">See all badges ${icon('arrow-right')}</a></div>`;
  return `
    <section class="panel profile-panel pup-shelf-panel" data-profile-shelf aria-labelledby="profile-shelf-title">
      <div class="panel-title-row">
        <h2 id="profile-shelf-title">${icon('trophy')} Badge shelf <span class="nh-count">${earned.length}</span></h2>
        <a class="see-all" href="#/achievements">All achievements ${icon('arrow-right')}</a>
      </div>
      ${body}
      <p class="section-fineprint">${icon('info')} Only badges you have earned show on the shelf. They come from games, favorites, ratings and reviews saved in this browser.</p>
    </section>`;
}

function favCard(game, favorite) {
  const genre = genreOf(game.genre);
  const fav = favorite.includes(game.id);
  return `
    <article class="nh-card nh-card--favorite" data-game-card="${esc(game.id)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge placeholder-art">
        <a class="nh-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}">
          <span class="nh-art placeholder-art"></span>
        </a>
        <button class="nh-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
        ${myRatingBadge(game)}
      </div>
      <a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genre.label)}</p>
    </article>`;
}

/* Favorite games row: one card for each game in the player's favorites. */
export function favoriteGamesRowHTML(favorites) {
  const games = (Array.isArray(favorites) ? favorites : []).map((id) => GAME_MAP[id]).filter(Boolean);
  const body = games.length
    ? `<div class="nh-grid nh-grid--favorites pup-fav-row" data-favorite-row>${games.map((g) => favCard(g, favorites)).join('')}</div>`
    : `<div class="mini-empty" data-favorite-row-empty>${icon('heart')} <span>No favorite games yet. Tap the heart on any game card or game page.</span> <a class="nh-fav-empty-link nh-fav-empty-link--ghost" href="#/discover">Discover games ${icon('arrow-right')}</a></div>`;
  return `
    <section class="panel profile-panel pup-fav-panel" data-profile-favorites aria-labelledby="profile-fav-title">
      <div class="panel-title-row">
        <h2 id="profile-fav-title">${icon('heart')} Favorite games${games.length ? ` <span class="nh-count">${games.length}</span>` : ''}</h2>
        <a class="see-all" href="#/favorites">See all ${icon('arrow-right')}</a>
      </div>
      ${body}
    </section>`;
}

/* The "Copy profile link" button for the profile header. */
export function copyLinkButtonHTML() {
  return `<button class="btn btn-ghost" type="button" data-copy-profile-link data-profile-link="${esc(PROFILE_LINK)}">${icon('link')} <span data-copy-profile-label>Copy profile link</span></button>`;
}

/* Wire the button: copies the public profile link. Returns a cleanup function. */
export function mountCopyProfileLink(root) {
  const page = root.querySelector('.page--profile') || root;
  let timer = null;
  const onClick = async (event) => {
    const btn = event.target.closest ? event.target.closest('[data-copy-profile-link]') : null;
    if (!btn) return;
    event.preventDefault();
    const ok = await copyToClipboard(PROFILE_LINK);
    const label = btn.querySelector('[data-copy-profile-label]');
    if (ok) {
      if (label) label.textContent = 'Profile link copied';
      toast('Profile link copied.', { icon: 'link' });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { if (label) label.textContent = 'Copy profile link'; }, 2000);
    } else {
      toast('Could not copy the link. Copy it from here: ' + PROFILE_LINK, { icon: 'alert' });
    }
  };
  page.addEventListener('click', onClick);
  return () => {
    page.removeEventListener('click', onClick);
    window.clearTimeout(timer);
  };
}
