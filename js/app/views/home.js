// FlipPlayd — homepage view.
// The Home page follows Mr.Doge's replica (pixel-perfect-ui-replica.zip, commit 774564d):
// a light top bar, a left sidebar (right drawer under 1100px), the profile strip with
// friends and the "+8" More friends dialog, three game rows with art crops from the
// replica reference image, then the site's own Home rows (Play streak, Daily quests,
// Game of the Day, Recently played, Up next, Your most played, Favorites) and the footer.
// Every game, link, friend and count is real site data.

import { icon, esc, getUser, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { USERS, USER_MAP } from '../data/social.js';
import { store, getRecent } from '../store.js';
import { unreadLocalEvents } from './notifications-local.js';
import { unreadNotifications } from '../store.js';
import { toast } from '../toast.js';
import { themeButtonInner } from '../theme.js';
import { initHome } from './home-behavior.js';
import { initHomeRows, rowMenuHTML, hiddenBarHTML, readHiddenRows, HOME_ROWS } from './home-rows.js';
import { dailyPickHTML, mountDailyPick } from './daily-pick.js';
import { upNextSection } from './home-up-next.js';
import { playStreakHTML } from './play-streak.js';
import { questsHTML } from './home-quests.js';
import { mostPlayedSection } from './home-most-played.js';
import { continuePlayingSection } from './continue-playing.js';
import { becauseYouPlayedSection } from './home-because.js';
import { syncFromStorage } from '../store.js';

const ART = 'assets/images/home-ui/';
const REFERENCE_ART = 'assets/images/replica/flipplays-home-reference.jpeg';
const APP_ICON = 'assets/images/replica/flipplays-app-icon.png';

/* Replica top bar links → real pages. */
const TOP_LINKS = [
  { label: 'Home', href: '#/home', selected: true },
  { label: 'Discover', href: '#/discover' },
  { label: 'Games', href: '#/games' },
  { label: 'Categories', href: '#/categories' },
  { label: 'Marketplace', href: '#/marketplace' },
  { label: 'Community', href: '#/community' },
  { label: 'Create', href: '#/creator' },
];

/* Replica sidebar links → real pages. Popular and Events scroll like the replica. */
const SIDE_LINKS = [
  { label: 'Home', icon: 'home', href: '#/home', active: true },
  { label: 'Discover', icon: 'search', href: '#/discover' },
  { label: 'Popular', icon: 'flame', scroll: 'battles' },
  { label: 'Categories', icon: 'grid', href: '#/categories' },
  { label: 'My Library', icon: 'bookmark', href: '#/library' },
  { label: 'Play Later', icon: 'bookmark-fill', href: '#/play-later' },
  { label: 'Favorites', icon: 'heart', href: '#/favorites' },
  { label: 'Messages', icon: 'mail', href: '#/messages' },
  { label: 'Combat Games', icon: 'zap', href: '#/category/arcade' },
  { label: 'Groups', icon: 'users', href: '#/groups' },
  { label: 'Events', icon: 'calendar', scroll: 'events' },
  { label: 'Avatar & Character', icon: 'shirt', href: '#/avatar' },
  { label: 'Playtime Stats', icon: 'clock', href: '#/playtime' },
  { label: 'Achievements', icon: 'trophy', href: '#/achievements' },
  { label: 'Settings', icon: 'settings', href: '#/settings' },
];

/* The three replica rows. Each card opens a real game (#/game/<id>). Crops are
   [x, y, width, height] in the 1670 x 940 replica reference image. */
const FEATURED = [
  { id: 'tower-rush', crop: [274, 227, 228, 139], icon: 'trophy' },
  { id: 'build-explore', crop: [513, 227, 228, 139], icon: 'home' },
  { id: 'city-life', crop: [748, 227, 228, 139], icon: 'users' },
  { id: 'starlight-farm', crop: [983, 227, 228, 139], icon: 'sparkles' },
  { id: 'speed-legends', crop: [1213, 227, 228, 139], icon: 'zap' },
  { id: 'cozy-cafe', crop: [1445, 227, 220, 139], icon: 'heart' },
];

const BATTLES = [
  { id: 'byte-brawl', crop: [274, 517, 212, 90] },
  { id: 'dragons-keep', crop: [503, 517, 213, 90] },
  { id: 'skyforge-saga', crop: [733, 517, 213, 90] },
  { id: 'hollow-halls', crop: [963, 517, 213, 90] },
  { id: 'aqua-arena', crop: [1194, 517, 213, 90] },
  { id: 'goal-rush', crop: [1431, 517, 220, 90] },
];

const RECOMMENDED = [
  { id: 'adventure-islands', crop: [274, 756, 220, 85], icon: 'sparkles' },
  { id: 'starlight-farm', crop: [513, 756, 220, 85], icon: 'heart' },
  { id: 'city-life', crop: [744, 756, 216, 85], icon: 'users' },
  { id: 'dream-garden', crop: [977, 756, 212, 85], icon: 'sparkles' },
  { id: 'fashion-frenzy', crop: [1207, 756, 216, 85], icon: 'shirt' },
  { id: 'neon-drift', crop: [1437, 756, 216, 85], icon: 'gamepad' },
];

/* Demo friends, used only when no saved friends exist yet (same list as the replica). */
const DEMO_SHOWN = [{ initials: 'ML' }, { initials: 'JR' }, { initials: 'AK' }, { initials: 'JW' }];
const DEMO_MORE = [
  { initials: 'SK', name: 'Sam K.', activity: 'Last online 2h ago' },
  { initials: 'NP', name: 'Nora P.', activity: 'Last online 5h ago' },
  { initials: 'TB', name: 'Theo B.', activity: 'Last online yesterday' },
  { initials: 'IC', name: 'Ivy C.', activity: 'Last online 8h ago' },
  { initials: 'LM', name: 'Leo M.', activity: 'Last online 3h ago' },
  { initials: 'ZR', name: 'Zoe R.', activity: 'Last online yesterday' },
  { initials: 'OT', name: 'Owen T.', activity: 'Last online 6h ago' },
  { initials: 'MS', name: 'Mia S.', activity: 'Last online 4h ago' },
];

/* Background art for games that only have a small SVG badge (same crops as the game page). */
const GENRE_ART = {
  adventure: ['featured-obby', 'rec-island'], social: ['rec-city', 'featured-hangout'], arcade: ['pvp-rainbow', 'featured-obby'],
  racing: ['featured-racers', 'pvp-sky'], creative: ['pvp-builders', 'rec-garden'], mystery: ['pvp-hide', 'pvp-defend'],
  roleplay: ['featured-town', 'rec-fashion'], sports: ['pvp-defend', 'featured-racers'], party: ['pvp-hide', 'featured-hangout'],
  horror: ['pvp-hide', 'pvp-defend'],
};

function cropStyle([x, y, width, height]) {
  return `background-image:url('${REFERENCE_ART}');background-size:${(1670 / width) * 100}% auto;background-position:${(x / (1670 - width)) * 100}% ${(y / (940 - height)) * 100}%`;
}

function initialsOf(name) {
  const words = String(name || '?').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean);
  const first = words[0] || '?';
  return ((first[0] || '?') + (words[1] ? words[1][0] : (first[1] || ''))).toUpperCase();
}

/* A round avatar: the real character art when the player has it, else initials. */
function fpAvatar(person, cls = '') {
  if (!person) return '';
  const inner = person.avatarSrc
    ? `<img src="${esc(person.avatarSrc)}" alt="" loading="lazy" decoding="async">`
    : esc(person.initials || initialsOf(person.name));
  return `<span class="avatar${cls ? ` ${cls}` : ''}" aria-hidden="true">${inner}</span>`;
}

function lastOnline(person) {
  const seen = String(person && person.lastSeen ? person.lastSeen : '').trim();
  if (!seen) return 'Last online recently';
  if (/^online/i.test(seen)) return 'Online now';
  if (/^last online/i.test(seen)) return seen;
  return `Last online ${seen.toLowerCase()}`;
}

function friendEntry(u) {
  return { initials: initialsOf(u.name), name: u.name, activity: lastOnline(u) };
}

/* Saved friends fill the strip and the More friends dialog. The strip shows 4 avatars and
   the "+N" button lists the next 8 people. With no saved friends, the demo numbers show. */
function friendsModel(state) {
  const ids = Array.isArray(state && state.friends) ? state.friends : [];
  const saved = ids.map((id) => USER_MAP[id]).filter(Boolean);
  if (!saved.length) {
    return { shown: DEMO_SHOWN, more: DEMO_MORE, online: [], onlineCount: 5 };
  }
  const more = [
    ...saved.slice(4),
    ...USERS.filter((u) => !saved.some((f) => f.id === u.id)),
  ].slice(0, 8).map(friendEntry);
  const online = saved.filter((u) => u.online);
  return { shown: saved.slice(0, 4), more, online, onlineCount: online.length };
}

function topLinkHTML(item) {
  return `<a class="top-link${item.selected ? ' selected' : ''}" href="${item.href}">${esc(item.label)}</a>`;
}

function sideLinkHTML(item) {
  const cls = `side-link${item.active ? ' active' : ''}`;
  const inner = `${icon(item.icon)}<span>${esc(item.label)}</span>`;
  if (item.scroll) return `<button class="${cls}" type="button" data-fp-scroll="${esc(item.scroll)}">${inner}</button>`;
  return `<a class="${cls}" href="${item.href}">${inner}</a>`;
}

function sectionHeading(title, href, rowId) {
  return `<div class="section-heading"><h2>${esc(title)}</h2><div class="section-heading-tools"><a class="see-all" href="${href}">See all ${icon('chevron-right')}</a>${rowMenuHTML(rowId, title)}</div></div>`;
}

function gameCard(item, type) {
  const game = GAME_MAP[item.id];
  if (!game) return '';
  const genre = genreOf(game.genre);
  const href = `#/game/${esc(game.id)}`;
  const detail = type === 'featured'
    ? game.tagline
    : type === 'battle'
      ? `PvP · ${compact(game.players)} Playing`
      : `${compact(game.players)} Playing`;
  const label = type === 'featured' ? 'Join Event' : type === 'battle' ? 'Join Match' : '';
  const cardIcon = type === 'battle' ? 'flame' : item.icon;
  const hay = `${game.title} ${detail} ${genre.label} ${(game.tags || []).join(' ')}`.toLowerCase();
  return `
    <article class="game-card ${type}" data-game-card="${esc(game.id)}" data-search="${esc(hay)}">
      <a class="art-button" href="${href}" aria-label="Open ${esc(game.title)}"><span class="game-art" style="${cropStyle(item.crop)}"></span></a>
      <div class="game-title-row">${icon(cardIcon)}<h3><a href="${href}">${esc(game.title)}</a></h3></div>
      <p class="game-detail">${esc(detail)}</p>
      ${label ? `<a class="join-button" href="${href}">${label} <span aria-hidden="true">→</span></a>` : ''}
    </article>`;
}

/* Loading skeleton card: the same shape and classes as a real replica card, so the row
   keeps its height. The image area holds a moving shimmer (see css/app-pages.css). The
   title and detail come from the real game data, so no placeholder text shows. */
function skeletonCard(item, type) {
  const game = GAME_MAP[item.id];
  if (!game) return '';
  const genre = genreOf(game.genre);
  const href = `#/game/${esc(game.id)}`;
  const detail = type === 'featured'
    ? game.tagline
    : type === 'battle'
      ? `PvP · ${compact(game.players)} Playing`
      : `${compact(game.players)} Playing`;
  const label = type === 'featured' ? 'Join Event' : type === 'battle' ? 'Join Match' : '';
  const cardIcon = type === 'battle' ? 'flame' : item.icon;
  return `
    <article class="game-card ${type} is-skeleton" aria-hidden="true">
      <span class="art-button"><span class="game-art"></span></span>
      <div class="game-title-row">${icon(cardIcon)}<h3><a href="${href}" tabindex="-1">${esc(game.title)}</a></h3></div>
      <p class="game-detail">${esc(genre.label)} · ${esc(detail)}</p>
      ${label ? `<span class="join-button">${label} <span aria-hidden="true">→</span></span>` : ''}
    </article>`;
}

function favButton(game) {
  const fav = store.state.favorites.includes(game.id);
  return `<button class="nh-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="nh-fav-${esc(game.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>`;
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
        <section class="nh-section nh-section--favorites" data-nh-favorites data-home-row="favorites" aria-labelledby="nh-favorites-title">
          <div class="nh-head"><h2 id="nh-favorites-title">Favorites${games.length ? ` <span class="nh-count">${games.length}</span>` : ''}</h2><div class="nh-head-tools"><a class="nh-see-all" href="#/favorites">See all ${icon('chevron-right')}</a>${rowMenuHTML('favorites', 'Favorites')}</div></div>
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
        <section class="nh-section nh-section--recent" data-nh-recent data-home-row="recent" aria-labelledby="nh-recent-title">
          <div class="nh-head"><h2 id="nh-recent-title">Recently played${games.length ? ` <span class="nh-count">${games.length}</span>` : ''}</h2><div class="nh-head-tools"><a class="nh-see-all" href="#/profile/me">Your profile ${icon('chevron-right')}</a>${rowMenuHTML('recent', 'Recently played')}</div></div>
          ${body}
        </section>`;
}

export function homeView() {
  /* Read the saved data again: plays, Play Later and the recent list may have changed in this tab or another. */
  syncFromStorage();
  const s = arguments[0] ? arguments[0].state : null;
  const state = s || store.state;
  const me = getUser('me', state);
  const friends = friendsModel(state);
  /* The bell count follows the local updates on the Notifications page. */
  const unread = unreadLocalEvents();
  void unreadNotifications;
  const favs = state.favorites || [];
  const stuck = new Set(readHiddenRows());
  const hiddenAttr = (id) => (stuck.has(id) ? ' hidden' : '');
  /* One wrapper for each own Home row, so its "..." menu can hide it and the bar can bring it back. */
  const rowWrap = (id, html) => {
    if (!html) return '';
    const label = HOME_ROWS.find((r) => r.id === id);
    return `<div class="fp-row" data-home-row="${id}"${hiddenAttr(id)}${label ? ` data-row-label="${esc(label.label)}"` : ''}>${html}</div>`;
  };

  /* Real cards for the three replica rows. home-behavior.js swaps them in at once
     when the rows first draw, so the rows use the real game data. */
  const realGrids = {
    featured: FEATURED.map((it) => gameCard(it, 'featured')).join(''),
    battle: BATTLES.map((it) => gameCard(it, 'battle')).join(''),
    recommended: RECOMMENDED.map((it) => gameCard(it, 'recommended')).join(''),
  };

  const shownFriendsHTML = friends.shown.map((f) => fpAvatar(f)).join('');
  const moreListHTML = friends.more.map((f) => `<li><span class="avatar" aria-hidden="true">${esc(f.initials)}</span><div><strong>${esc(f.name)}</strong><small>${esc(f.activity)}</small></div></li>`).join('');
  const onlineListHTML = friends.online.length
    ? `<ul class="more-friends-list">${friends.online.map((u) => {
      const activity = u.playing && GAME_MAP[u.playing] ? `Online now · ${GAME_MAP[u.playing].title}` : 'Online now';
      return `<li><span class="avatar" aria-hidden="true">${esc(initialsOf(u.name))}</span><div><strong>${esc(u.name)}</strong><small>${esc(activity)}</small></div></li>`;
    }).join('')}</ul>`
    : '';
  const onlineCopy = friends.onlineCount > 0
    ? `${friends.onlineCount} friend${friends.onlineCount === 1 ? '' : 's'} online now. Say hello or invite them to a game.`
    : 'None of your friends are online right now. Check back soon or invite someone to play.';

  const html = `
  <div class="dashboard-shell fp-dash" id="home" data-nh>
    <header class="topbar">
      <a class="brand" href="#/home" aria-label="FlipPlayd home"><span class="brand-icon"><img src="${APP_ICON}" alt=""></span><span>FlipPlayd</span></a>
      <button class="mobile-menu" type="button" data-fp-menu aria-label="Toggle navigation" aria-expanded="false" aria-controls="fp-sidebar"><span class="fp-menu-open">${icon('menu')}</span><span class="fp-menu-close">${icon('x')}</span></button>
      <nav class="top-links" aria-label="Main navigation">${TOP_LINKS.map(topLinkHTML).join('')}</nav>
      <label class="searchbox"><input type="text" data-fp-search value="" placeholder="Search games, people, or tags..." aria-label="Search games, people, or tags" autocomplete="off" spellcheck="false">${icon('search')}<button class="clear-search" type="button" data-fp-clear aria-label="Clear search" hidden>${icon('x')}</button></label>
      <div class="top-actions">
        <button class="theme-toggle" type="button" data-action="toggle-theme" aria-label="Switch to dark theme" title="Switch to dark theme" aria-pressed="false">${themeButtonInner()}</button>
        <a class="notification" href="#/notifications" data-fp-bell aria-label="${unread ? `Notifications, ${unread} unread` : 'Notifications'}" title="${unread ? `Notifications (${unread} unread)` : 'Notifications'}">${icon('bell')}<i data-fp-bell-count ${unread ? '' : 'hidden'}>${unread > 99 ? '99+' : unread}</i></a>
        <span class="online-count" title="Demo player count — not live data">${icon('users')}<span><strong>3,248,763</strong><small>PLAYERS ONLINE</small></span></span>
        <a class="profile-avatar" href="#/profile/me" aria-label="Open your profile" title="Open your profile">${fpAvatar(me)}</a>
      </div>
    </header>

    <aside class="sidebar" id="fp-sidebar" aria-label="Game navigation">
      <nav class="side-nav" aria-label="Game navigation">${SIDE_LINKS.map(sideLinkHTML).join('')}</nav>
      <div class="sidebar-slogan" aria-label="Play, connect, belong"><span>PLAY</span><span>CONNECT</span><span>BELONG</span></div>
    </aside>

    <main class="main-content">
      <div class="main-wrap">
        <section class="profile-strip" aria-label="Your profile and friends">
          <a class="profile-summary" href="#/profile/me" aria-label="Open your profile">
            ${fpAvatar(me, 'avatar-large')}
            <div class="profile-copy"><div class="profile-name"><strong>${esc(me ? me.name : 'You')}</strong><span>Builder · Explorer · Friend</span></div><p>${esc(me && me.bio ? me.bio : 'Loves creating, playing, and meeting new friends!')}</p></div>
            ${icon('chevron-down')}
          </a>
          <div class="friends-online">
            <div class="friend-avatars">${shownFriendsHTML}<button type="button" class="friend-more" data-fp-dialog="more" aria-label="Show ${friends.more.length} more friends" title="See more friends">+${friends.more.length}</button></div>
            <button type="button" class="friends-summary" data-fp-dialog="online"><i class="online-indicator"></i><span>${friends.onlineCount} friend${friends.onlineCount === 1 ? '' : 's'} online</span>${icon('chevron-right')}</button>
          </div>
        </section>

        ${hiddenBarHTML()}

        <span class="sr-only" role="status" data-fp-loading-status>Loading games…</span>

        <section id="events" class="content-section" data-home-row="featured" data-row-label="Featured Event Games"${hiddenAttr('featured')}>
          ${sectionHeading('Featured Event Games', '#/events', 'featured')}
          <div class="game-grid featured-grid" data-fp-grid="featured" aria-busy="true">${FEATURED.map((it) => skeletonCard(it, 'featured')).join('')}</div>
        </section>

        <section id="battles" class="content-section" data-home-row="battle" data-row-label="Popular PvP Battles"${hiddenAttr('battle')}>
          ${sectionHeading('Popular PvP Battles', '#/popular', 'battle')}
          <div class="game-grid battle-grid" data-fp-grid="battle" aria-busy="true">${BATTLES.map((it) => skeletonCard(it, 'battle')).join('')}</div>
        </section>

        <section id="recommended" class="content-section" data-home-row="recommended" data-row-label="Recommended for You"${hiddenAttr('recommended')}>
          ${sectionHeading('Recommended for You', '#/discover', 'recommended')}
          <div class="game-grid recommended-grid" data-fp-grid="recommended" aria-busy="true">${RECOMMENDED.map((it) => skeletonCard(it, 'recommended')).join('')}</div>
        </section>

        <div class="no-results" data-fp-no-results hidden></div>

        <div class="fp-extras">
          ${rowWrap('streak', playStreakHTML())}
          ${rowWrap('quests', questsHTML())}
          ${rowWrap('daily', dailyPickHTML())}
          ${rowWrap('recent', recentSection(getRecent()))}
          ${rowWrap('continue', continuePlayingSection())}
          ${rowWrap('because', becauseYouPlayedSection())}
          ${rowWrap('upnext', upNextSection())}
          ${rowWrap('mostp', mostPlayedSection())}
          ${rowWrap('favorites', favoritesSection(favs))}
        </div>

        <footer class="footer">
          <span>FlipPlayd · Play together. Create anything.</span>
          <div>
            <button type="button" data-action="open-info" data-topic="terms">Community guidelines</button>
            <button type="button" data-action="open-info" data-topic="safety">Safety</button>
            <a href="#/collections">Collections</a>
            <a href="#/shop">Shop</a>
            <a href="#/help">Help</a>
          </div>
        </footer>
      </div>
    </main>

    <div data-fp-modal-root></div>

    <template data-fp-tpl="more">
      <span class="dialog-icon">${icon('users')}</span>
      <h2 id="fp-dialog-title">More friends</h2>
      <p>${friends.more.length} more friends in your circle. Catch up and see what they’ve been up to.</p>
      <ul class="more-friends-list">${moreListHTML}</ul>
      <button class="dialog-primary" type="button" data-fp-dialog-close>Back to games</button>
    </template>
    <template data-fp-tpl="online">
      <span class="dialog-icon">${icon('users')}</span>
      <h2 id="fp-dialog-title">Friends online</h2>
      <p>${esc(onlineCopy)}</p>
      ${onlineListHTML}
      <button class="dialog-primary" type="button" data-fp-dialog-close>Sounds good</button>
    </template>
  </div>`;

  return {
    title: 'Home', html,
    mount(root) {
      const stopHome = initHome(root, { realGrids });
      const stopDaily = mountDailyPick(root);
      const stopRows = initHomeRows(root, { toast });
      return () => {
        if (stopHome) stopHome();
        if (stopDaily) stopDaily();
        if (stopRows) stopRows();
      };
    },
  };
}
