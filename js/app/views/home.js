// FlipPlayd — homepage view.
// Layout from the new-UI zip (pixel-perfect-ui-replica): light dashboard shell with a
// topbar, side navigation, profile strip and three game rows. The games and art come
// from that design; the profile, friends and counts are live demo data from the store.

import { icon, esc, getUser, getPerson, fmtInt, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { INITIAL_FRIENDS, EVENTS } from '../data/social.js';
import { store, getRecent } from '../store.js';
import { initHome } from './home-behavior.js';
import { dailyPickHTML, mountDailyPick } from './daily-pick.js';
import { upNextSection } from './home-up-next.js';
import { playStreakHTML } from './play-streak.js';
import { questsHTML } from './home-quests.js';
import { mostPlayedSection } from './home-most-played.js';

const ART = 'assets/images/home-ui/';

const FEATURED = [
  { title: 'Mega Obby Challenge', detail: 'Race, jump, and reach the finish!', art: 'featured-obby', icon: 'trophy', event: 'e1' },
  { title: 'Dream Home Decor', detail: 'Build, decorate, and show your style!', art: 'featured-home', icon: 'home', event: 'e1' },
  { title: 'Roleplay Town', detail: 'Work, explore, make friends!', art: 'featured-town', icon: 'users', event: 'e1' },
  { title: 'Pet Adventure', detail: 'Collect, care, and explore together!', art: 'featured-pet', icon: 'paw', event: 'e2' },
  { title: 'Speed Racers', detail: 'Race with friends, earn rewards!', art: 'featured-racers', icon: 'flame', event: 'e2' },
  { title: 'Social Hangout', detail: 'Chat, play, and chill together!', art: 'featured-hangout', icon: 'heart', event: 'e2' },
];

const BATTLES = [
  { title: 'Rainbow Obby Run', art: 'pvp-rainbow' },
  { title: 'Build & Defend', art: 'pvp-defend' },
  { title: 'Sky Islands Race', art: 'pvp-sky' },
  { title: 'Hide and Seek', art: 'pvp-hide' },
  { title: 'Parkour Legends', art: 'pvp-parkour' },
  { title: 'Team Builders', art: 'pvp-builders' },
];

const RECOMMENDED = [
  { title: 'Island Life', art: 'rec-island', icon: 'paw' },
  { title: 'Pet Farm', art: 'rec-farm', icon: 'paw' },
  { title: 'City Roleplay', art: 'rec-city', icon: 'users' },
  { title: 'Garden Tycoon', art: 'rec-garden', icon: 'trophy' },
  { title: 'Fashion Plaza', art: 'rec-fashion', icon: 'shirt' },
  { title: 'Space Hangout', art: 'rec-space', icon: 'rocket' },
];

/* Background art for games that only have a small SVG badge (same crops as the game page). */
const GENRE_ART = {
  adventure: ['featured-obby', 'rec-island'], social: ['rec-city', 'featured-hangout'], arcade: ['pvp-rainbow', 'featured-obby'],
  racing: ['featured-racers', 'pvp-sky'], creative: ['pvp-builders', 'rec-garden'], mystery: ['pvp-hide', 'pvp-defend'],
  roleplay: ['featured-town', 'rec-fashion'], sports: ['pvp-defend', 'featured-racers'], party: ['pvp-parkour', 'featured-hangout'],
  horror: ['pvp-hide', 'pvp-defend'],
};

const SIDE_ITEMS = [
  { label: 'Home', icon: 'home', href: '#/home', nav: 'home' },
  { label: 'Discover', icon: 'search', href: '#/discover', nav: 'discover popular categories category collections collection' },
  { label: 'Popular', icon: 'flame', href: '#/popular', nav: 'popular' },
  { label: 'Categories', icon: 'grid', href: '#/categories', nav: 'categories category' },
  { label: 'My Library', icon: 'bookmark', href: '#/library', nav: 'library' },
  { label: 'Favorites', icon: 'heart', href: '#/favorites', nav: 'favorites', anchor: 'favorites' },
  { label: 'Messages', icon: 'mail', href: '#/messages', nav: 'messages' },
  { label: 'Combat Games', icon: 'gamepad', href: '#/discover', nav: '' },
  { label: 'Groups', icon: 'users', href: '#/groups', nav: 'groups group' },
  { label: 'Events', icon: 'calendar', href: '#/events', nav: 'events event' },
  { label: 'Avatar & Character', icon: 'shirt', href: '#/avatar', nav: 'avatar' },
  { label: 'Playtime Stats', icon: 'clock', href: '#/creator/analytics', nav: 'analytics' },
];

/* Top links that exist as app pages. "Community" opens the community page; the other
   two are the nearest real pages so no link is a dead end. */
const TOP_LINKS = [
  { label: 'Home', href: '#/home' },
  { label: 'Discover', href: '#/discover' },
  { label: 'Games', href: '#/games' },
  { label: 'Marketplace', href: '#/marketplace' },
  { label: 'Community', href: '#/community' },
  { label: 'Create', href: '#/creator' },
];

function matchGame(title) {
  const t = title.toLowerCase();
  const words = t.split(/[^a-z]+/).filter((w) => w.length > 2);
  let best = null;
  let bestScore = 0;
  GAMES.forEach((game) => {
    const hay = `${game.title} ${game.genre} ${(game.tags || []).join(' ')} ${game.tagline}`.toLowerCase();
    let score = 0;
    words.forEach((w) => { if (hay.includes(w)) score += 1; });
    if (score > bestScore) { bestScore = score; best = game; }
  });
  return bestScore > 0 ? best : null;
}

function eventById(id) {
  return EVENTS.find((e) => e.id === id) || EVENTS[0];
}

/* Event countdown shown on each featured card (the zip shows an "Ends …" pill). */
function timeLeft(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'Live now';
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  if (days >= 1) return `Ends in ${days}d`;
  return `Ends in ${Math.max(1, hours)}h`;
}

function favButton(game) {
  const fav = store.state.favorites.includes(game.id);
  return `<button class="nh-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="nh-fav-${esc(game.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>`;
}

function featuredCard(item, idx) {
  const game = matchGame(item.title);
  const event = eventById(item.event);
  const target = game ? `#/game/${game.id}` : `#/events/${event.id}`;
  const action = game
    ? `data-action="play-game" data-id="${esc(game.id)}" data-play-from="home"`
    : `data-action="nh-open-event" data-id="${esc(event.id)}"`;
  return `
    <article class="nh-card nh-card--featured" style="--i:${idx}"${game ? ` data-game-card="${esc(game.id)}"` : ''}>
      <div class="nh-art-button nh-art-wrap">
        <a class="nh-art-link" href="${target}" aria-label="Open ${game ? esc(game.title) : esc(item.title)}">
          <span class="nh-art"><img src="${ART}${item.art}.webp" alt="${esc(item.title)} artwork" width="228" height="139" loading="lazy" decoding="async"></span>
        </a>
        <span class="nh-pill nh-pill--${['mint', 'violet', 'orange', 'cyan', 'pink', 'amber'][idx % 6]}">${icon('gift')}${esc(timeLeft(event.end))}</span>
        ${game ? favButton(game) : ''}
      </div>
      <a class="nh-card-link" href="${target}">
        <h3>${icon(item.icon)}<span>${esc(item.title)}</span></h3>
      </a>
      ${game ? myRatingBadge(game, 'nh-card-rate') : ''}
      <p class="nh-card-detail">${esc(item.detail)}</p>
      <button class="nh-join" type="button" ${action}>${game ? 'Play' : 'Join Event'} ${icon('arrow-right')}</button>
    </article>`;
}

function battleCard(item, idx) {
  const game = matchGame(item.title);
  const target = game ? `#/game/${game.id}` : '#/popular';
  const action = game ? `data-action="play-game" data-id="${esc(game.id)}" data-play-from="home"` : '';
  const players = game ? `${compact(game.players)} playing` : 'Demo match';
  return `
    <article class="nh-card nh-card--battle" style="--i:${idx}"${game ? ` data-game-card="${esc(game.id)}"` : ''}>
      <div class="nh-art-button nh-art-wrap">
        <a class="nh-art-link" href="${target}" aria-label="Open ${esc(game ? game.title : item.title)}">
          <span class="nh-art"><img src="${ART}${item.art}.webp" alt="${esc(item.title)} artwork" width="212" height="90" loading="lazy" decoding="async"></span>
        </a>
        ${game ? favButton(game) : ''}
        ${game ? myRatingBadge(game) : ''}
      </div>
      <a class="nh-card-link" href="${target}"><h3>${icon('flame')}<span>${esc(item.title)}</span></h3></a>
      <p class="nh-card-detail">PvP · ${esc(players)}</p>
      ${action
    ? `<button class="nh-join" type="button" ${action}>Join Match ${icon('arrow-right')}</button>`
    : `<a class="nh-join" href="${target}">Join Match ${icon('arrow-right')}</a>`}
    </article>`;
}

function recommendedCard(item, idx) {
  const game = matchGame(item.title);
  const target = game ? `#/game/${game.id}` : '#/discover';
  const players = game ? `${compact(game.players)} playing` : 'Demo pick';
  return `
    <article class="nh-card nh-card--recommended" style="--i:${idx}"${game ? ` data-game-card="${esc(game.id)}"` : ''}>
      <div class="nh-art-button nh-art-wrap">
        <a class="nh-art-link" href="${target}" aria-label="Open ${esc(game ? game.title : item.title)}">
          <span class="nh-art"><img src="${ART}${item.art}.webp" alt="${esc(item.title)} artwork" width="220" height="85" loading="lazy" decoding="async"></span>
        </a>
        ${game ? favButton(game) : ''}
        ${game ? myRatingBadge(game) : ''}
      </div>
      <a class="nh-card-link" href="${target}"><h3>${icon(item.icon)}<span>${esc(item.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(players)}</p>
    </article>`;
}

/* Favorites row: one card for each game the player saved in this browser. */
export { favoriteCard };
function favoriteCard(game, variant = 'favorite') {
  const genre = genreOf(game.genre);
  const art = GENRE_ART[game.genre] || GENRE_ART.adventure;
  const recent = variant === 'recent';
  return `
    <article class="nh-card nh-card--favorite${recent ? ' nh-card--recent' : ''}" data-game-card="${esc(game.id)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge" style="--gd-accent:${esc(game.accent)}">
        <a class="nh-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}">
          <span class="nh-art"><img class="nh-art-back" src="${ART}${art[0]}.webp" alt="" width="228" height="139" loading="lazy" decoding="async"><img class="nh-art-mark" src="${esc(game.image)}" alt="${esc(game.title)} key art" width="228" height="139" loading="lazy" decoding="async"></span>
        </a>
        ${favButton(game)}
        ${myRatingBadge(game)}
      </div>
      <a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genre.label)} · ${compact(game.players)} playing</p>
    </article>`;
}

function favoritesSection(favorites) {
  const games = favorites.map((favId) => GAME_MAP[favId]).filter(Boolean);
  const body = games.length
    ? `<div class="nh-grid nh-grid--favorites">${games.map(favoriteCard).join('')}</div>`
    : `<div class="nh-fav-empty">
        <span class="nh-fav-empty-icon" aria-hidden="true">${icon('heart')}</span>
        <div>
          <strong>No favorites yet</strong>
          <p>Tap the heart on any game card or game page. Your favorites are saved in this browser and show up here.</p>
        </div>
        <a class="nh-fav-empty-link" href="#/games">Find a game ${icon('arrow-right')}</a>
      </div>`;
  return `
        <section class="nh-section nh-section--favorites" data-nh-favorites aria-labelledby="nh-favorites-title">
          <div class="nh-head"><h2 id="nh-favorites-title">Favorites${games.length ? ` <span class="nh-count">${games.length}</span>` : ''}</h2><a class="nh-see-all" href="#/favorites">See all ${icon('chevron-right')}</a></div>
          ${body}
        </section>`;
}

/* Recently played row: the last 10 games the player started, newest first. Same card as Favorites. */
function recentCard(game) {
  return favoriteCard(game, 'recent');
}

function recentSection(ids) {
  const games = (ids || []).map((gid) => GAME_MAP[gid]).filter(Boolean);
  const body = games.length
    ? `<div class="nh-grid nh-grid--favorites nh-grid--recent">${games.map(recentCard).join('')}</div>`
    : `<div class="nh-fav-empty nh-recent-empty">
        <span class="nh-fav-empty-icon nh-recent-empty-icon" aria-hidden="true">${icon('clock')}</span>
        <div>
          <strong>Nothing played yet</strong>
          <p>Start a game and it shows up here. Your last 10 games are saved in this browser.</p>
        </div>
        <a class="nh-fav-empty-link" href="#/discover">Discover games ${icon('arrow-right')}</a>
      </div>`;
  return `
        <section class="nh-section nh-section--recent" data-nh-recent aria-labelledby="nh-recent-title">
          <div class="nh-head"><h2 id="nh-recent-title">Recently played${games.length ? ` <span class="nh-count">${games.length}</span>` : ''}</h2><a class="nh-see-all" href="#/profile/me">Your profile ${icon('chevron-right')}</a></div>
          ${body}
        </section>`;
}

function heading(title, href, linkLabel = 'See all') {
  return `<div class="nh-head"><h2>${esc(title)}</h2><a class="nh-see-all" href="${href}">${esc(linkLabel)} ${icon('chevron-right')}</a></div>`;
}

function initials(name) {
  const parts = String(name || '?').replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean);
  return ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
}

function avatar(person, cls = '') {
  const style = `--av-accent:${esc(person.accent || '#16b889')}`;
  const img = person.avatarSrc ? `<img src="${esc(person.avatarSrc)}" alt="" loading="lazy" decoding="async">` : esc(person.initials || initials(person.name));
  return `<span class="nh-avatar ${cls}" style="${style}" aria-hidden="true">${img}</span>`;
}

function searchEmptyHTML() {
  return `
    <div class="nh-no-results" data-nh-empty hidden>
      <strong>No games match “<span data-nh-query></span>”</strong>
      <span>Try “obby”, “racing”, “roleplay” or browse all games.</span>
    </div>`;
}

export function homeView() {
  const s = arguments[0] ? arguments[0].state : null;
  const me = getUser('me', s);
  const onlineFriends = INITIAL_FRIENDS.map((id) => getPerson(id, s)).filter((p) => p && p.online);
  const playingNow = GAMES.slice().sort((a, b) => b.players - a.players);

  const html = `
  <div class="page page--home nh-page" data-nh>
    <div class="nh-head-row">
      <div class="nh-title">
        <button class="nh-menu-btn" type="button" data-action="nh-sidebar" aria-label="Open navigation" aria-expanded="false" aria-controls="nh-side">${icon('menu')}</button>
        <span class="nh-title-brand"><span class="nh-title-icon"><img src="assets/icons/icon-192.png" alt="" width="30" height="30"></span><span>FlipPlayd</span></span>
        <nav class="nh-top-links" aria-label="Home sections">
          ${TOP_LINKS.map((l, i) => `<a class="nh-top-link${i === 0 ? ' is-current' : ''}" href="${l.href}">${esc(l.label)}</a>`).join('')}
        </nav>
      </div>
      <label class="nh-search">
        <input type="search" data-nh-search placeholder="Search games, people, or tags..." aria-label="Search the home games" autocomplete="off">
        ${icon('search')}
        <button class="nh-clear" type="button" data-nh-clear aria-label="Clear search" hidden>${icon('x')}</button>
      </label>
      <div class="nh-tools">
        <a class="nh-bell" href="#/notifications" aria-label="Notifications">${icon('bell')}<i>3</i></a>
        <a class="nh-players" href="#/popular" title="Demo figure: the sum of demo player counts on this site. Not live data.">${icon('users')}<span><strong>${fmtInt(playingNow.reduce((sum, g) => sum + (g.players || 0), 0))}</strong><small>PLAYING · DEMO</small></span></a>
        <a class="nh-avatar-btn" href="#/profile/me" aria-label="Open profile">${avatar(me, 'nh-avatar--lg')}</a>
      </div>
    </div>

    <div class="nh-body">
      <aside class="nh-side" id="nh-side" aria-label="Home navigation">
        <nav>
          ${SIDE_ITEMS.map((it, i) => `<a class="nh-side-link${i === 0 ? ' is-current' : ''}" href="${it.href}" data-nh-side${it.anchor ? ` data-nh-anchor="${it.anchor}"` : ''}>${icon(it.icon)}<span>${esc(it.label)}</span></a>`).join('')}
        </nav>
        <div class="nh-slogan" aria-hidden="true"><span>PLAY</span><span>CONNECT</span><span>BELONG</span></div>
      </aside>

      <div class="nh-main">
        <a class="nh-strip" href="#/profile/me" aria-label="Your profile and friends">
          ${avatar(me, 'nh-avatar--xl')}
          <span class="nh-strip-copy">
            <span class="nh-strip-name"><strong>${esc(me ? me.name : 'You')}</strong><span>Builder · Explorer · Friend</span></span>
            <span class="nh-strip-bio">${esc(me && me.bio ? me.bio : 'Loves creating, playing, and meeting new friends!')}</span>
          </span>
          ${icon('chevron-right')}
        </a>

        ${playStreakHTML()}

        ${questsHTML()}

        ${dailyPickHTML()}

        ${recentSection(getRecent())}

        ${upNextSection()}

        ${mostPlayedSection()}

        ${favoritesSection(s.favorites || [])}

        <section class="nh-section">
          ${heading('Featured Event Games', '#/events')}
          <div class="nh-grid nh-grid--featured">
            ${FEATURED.map((it, i) => featuredCard(it, i)).join('')}
          </div>
        </section>

        <section class="nh-section">
          ${heading('Popular PvP Battles', '#/popular')}
          <div class="nh-grid nh-grid--battles">
            ${BATTLES.map((it, i) => battleCard(it, i)).join('')}
          </div>
        </section>

        <section class="nh-section">
          ${heading('Recommended for You', '#/discover')}
          <div class="nh-grid nh-grid--recommended">
            ${RECOMMENDED.map((it, i) => recommendedCard(it, i)).join('')}
          </div>
        </section>

        ${searchEmptyHTML()}

        <div class="nh-foot">
          <span>FlipPlayd · Play together. Create anything.</span>
          <span>
            <button type="button" data-action="open-info" data-topic="safety">Safety</button>
            <button type="button" data-action="open-info" data-topic="terms">Community guidelines</button>
            <a class="nh-foot-link" href="#/favorites">All favorites</a>
          </span>
        </div>
      </div>
    </div>
  </div>`;

  return {
    title: 'Home', html,
    mount(root) {
      const stopHome = initHome(root);
      const stopDaily = mountDailyPick(root);
      return () => {
        if (stopHome) stopHome();
        if (stopDaily) stopDaily();
      };
    },
  };
}
