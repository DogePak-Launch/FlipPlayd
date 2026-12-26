// FlipPlayd — application shell, routing, chrome, delegated interactions.

import { mountSprite, icon, logoMark } from './icons.js';
import { store, applyThemeFlags, syncFromStorage, storageHasUnknownFields } from './store.js';
import { initRouter, navigate, getCurrent, canGoBack } from './router.js';
import { closeModal, openSearchModal, openLauncherModal } from './modals.js';
import { handleAction, setGamePageModule, setFavoritesCard } from './actions.js';
import { avatarHTML, getPerson, esc, fmtInt } from './ui.js';
import { toast } from './toast.js';
import { themeButtonInner, syncThemeButtons } from './theme.js';
import { playLaterView } from './views/play-later-hub.js';
import { queueView } from './views/queue.js';

import { homeView, favoriteCard } from './views/home.js';
import {
  discoverView, catalogView, searchView, popularView, categoriesView, categoryView, collectionsView, collectionView,
} from './views/discover.js';
import { continueView, libraryView, favoritesView } from './views/library.js';
import { profileView, creatorProfileView } from './views/profile.js';
import {
  communityView, friendsView, partiesView, groupsView, groupView, eventsView, eventView, notificationsView, messagesView,
} from './views/social.js';
import {
  creatorDashboardView, creatorProjectsView, analyticsView, challengesView as creatorChallengesView,
} from './views/creator.js';
import { friendsPageView } from './views/friends-follow.js';
import { weeklyPageView } from './views/weekly-challenges.js';
import { requestsPageView } from './views/game-requests.js';
import { reviewsView } from './views/my-reviews.js';
import { applyAccent, readAccent } from './theme-accent.js';
import { avatarView, inventoryView, marketplaceView } from './views/avatar.js';
import { recapView } from './views/recap.js';
import { initCommandPaletteShortcut, isPaletteOpen } from './views/command-palette.js';
import { initOfflineBanner } from './views/offline-banner.js';
import { shopView, activeFrameId, frameClass } from './views/shop.js';
import { followingView } from './views/following.js';
import { customizeHomeView } from './views/home-customize.js';
import { notesView } from './views/notes.js';
import { offlineView } from './views/offline.js';
import { helpView } from './views/help.js';
import { settingsView } from './views/settings.js';
import { notificationsLocalView, unreadLocalEvents } from './views/notifications-local.js';
import { playtimeView } from './views/playtime.js';
import { achievementsView } from './views/achievements.js';
import { syncAchievements } from './views/badge-engine.js';
import { maybeStartTour } from './views/tour.js';
import { notFoundView } from './views/notfound.js';
import { mobileNavHTML, updateMobileNav } from './views/mobile-nav.js';
import { initSoundEffects } from './views/settings-sound.js';
import { openResetDataDialog } from './views/settings-reset.js';
import { allGamesView } from './views/all-games.js';
import { genreView } from './views/genre-page.js';
import { leaderboardsView } from './views/leaderboards.js';
import { whatsNewView } from './views/whats-new.js';
import { pulseView } from './views/pulse.js';
import { historyView } from './views/history.js';
import { compareView } from './views/compare.js';
import { tagView } from './views/game-tags.js';
import { readQueue } from './views/play-queue.js';
import { readPlayDays, streakStats } from './views/play-streak.js';

/* ------------------------------------------------------------------ Routes */

/* The game detail page is loaded on its own. If that file cannot load, Play buttons and every
   "Play" link fall back to the launcher popup that was used before the page existed. */
function fallbackView(ctx) {
  const id = ctx && ctx.params ? ctx.params.id : '';
  return { title: 'Game', html: fallbackHTML(id), mount: () => { window.setTimeout(() => openLauncherModal(id), 40); } };
}

function fallbackHTML(id) {
  return `<div class="page page--narrow"><div class="empty-state">
    <span class="empty-icon">${icon('gamepad')}</span>
    <h1>The game page could not load.</h1>
    <p>The play popup opens instead for “${esc(id)}”. Check your connection, then try again.</p>
    <div class="empty-actions">
      <button class="btn btn-primary" type="button" data-action="play-game" data-id="${esc(id)}">${icon('play')} Open the play popup</button>
      <a class="btn btn-ghost" href="#/games">Browse all games</a>
    </div>
  </div></div>`;
}

let gamePage = null;
/* Do not wait for the page file at boot: the Home page must not depend on it.
   The first "Play" press or #/game/<id> link waits for this one load. */
const gamePageLoad = import('./views/game.js')
  .then((mod) => { gamePage = mod; setGamePageModule(mod); return mod; })
  .catch((err) => {
    console.error('FlipPlayd game page could not load. Play buttons use the launcher popup instead.', err);
    setGamePageModule(null);
    return null;
  });

async function gameRouteView(ctx) {
  /* If the page file fails to load, build the page again once without it so the app can fall back. */
  if (!gamePage) await gamePageLoad;
  if (gamePage) return gamePage.gameView(ctx);
  return fallbackView(ctx);
}

const routes = [
  { path: '/', redirect: '/home' },
  { path: '/home', name: 'home', view: homeView, title: 'Home' },
  { path: '/discover', name: 'discover', view: discoverView, title: 'Discover' },
  { path: '/compare', name: 'compare', view: compareView, title: 'Compare games' },
  { path: '/tag/:tag', name: 'tag', view: tagView, title: 'Tag' },
  { path: '/games', name: 'games', view: catalogView, title: 'All Games' },
  { path: '/all', name: 'all-games', view: allGamesView, title: 'All Games' },
  { path: '/genre/:slug', name: 'genre', view: genreView, title: 'Genre' },
  { path: '/popular', name: 'popular', view: popularView, title: 'Popular' },
  { path: '/categories', name: 'categories', view: categoriesView, title: 'Categories' },
  { path: '/category/:slug', name: 'category', view: categoryView, title: 'Category' },
  { path: '/leaderboards', name: 'leaderboards', view: leaderboardsView, title: 'Leaderboards' },
  { path: '/whats-new', name: 'whats-new', view: whatsNewView, title: "What's New" },
  { path: '/pulse', name: 'pulse', view: pulseView, title: 'Pulse' },
  { path: '/following', name: 'following', view: followingView, title: 'Following' },
  { path: '/customize', name: 'customize', view: customizeHomeView, title: 'Customize Home' },
  { path: '/notes', name: 'notes', view: notesView, title: 'Notes' },
  { path: '/offline', name: 'offline', view: offlineView, title: 'Saved on this device' },
  { path: '/play-later', name: 'play-later', view: playLaterView, title: 'Play Later' },
  { path: '/queue', name: 'queue', view: queueView, title: 'Play Queue' },
  { path: '/collections', name: 'collections', view: collectionsView, title: 'Collections' },
  { path: '/collection/:id', name: 'collection', view: collectionView, title: 'Collection' },
  { path: '/continue', name: 'continue', view: continueView, title: 'Continue Playing' },
  { path: '/library', name: 'library', view: libraryView, title: 'My Library' },
  { path: '/favorites', name: 'favorites', view: favoritesView, title: 'Favorites' },
  { path: '/game/:id', name: 'game', view: gameRouteView, title: 'Game' },
  { path: '/search', name: 'search', view: searchView, title: 'Search' },
  { path: '/community', name: 'community', view: communityView, title: 'Community' },
  { path: '/community/friends', name: 'community-friends', view: friendsView, title: 'Manage Friends' },
  { path: '/friends', name: 'friends', view: friendsPageView, title: 'Friends' },
  { path: '/challenges', name: 'challenges', view: weeklyPageView, title: 'Weekly Challenges' },
  { path: '/requests', name: 'requests', view: requestsPageView, title: 'Request a Game' },
  { path: '/reviews', name: 'reviews', view: reviewsView, title: 'My Reviews' },
  { path: '/parties', name: 'parties', view: partiesView, title: 'Parties' },
  { path: '/groups', name: 'groups', view: groupsView, title: 'Groups' },
  { path: '/group/:id', name: 'group', view: groupView, title: 'Group' },
  { path: '/events', name: 'events', view: eventsView, title: 'Events' },
  { path: '/event/:id', name: 'event', view: eventView, title: 'Event' },
  { path: '/notifications', name: 'notifications', view: notificationsLocalView, title: 'Notifications' },
  { path: '/playtime', name: 'playtime', view: playtimeView, title: 'Playtime Stats' },
  { path: '/achievements', name: 'achievements', view: achievementsView, title: 'Achievements' },
  { path: '/recap', name: 'recap', view: recapView, title: 'Your 2026 in FlipPlayd' },
  { path: '/messages', name: 'messages', view: messagesView, title: 'Messages' },
  { path: '/messages/:userId', name: 'messages', view: messagesView, title: 'Messages' },
  { path: '/history', name: 'history', view: historyView, title: 'Your History' },
  { path: '/profile', redirect: '/profile/me' },
  { path: '/profile/:id', name: 'profile', view: profileView, title: 'Player Profile' },
  { path: '/creators/:id', name: 'creator-profile', view: creatorProfileView, title: 'Creator Profile' },
  { path: '/creator', name: 'creator', view: creatorDashboardView, title: 'Creator Dashboard' },
  { path: '/creator/projects', name: 'creator-projects', view: creatorProjectsView, title: 'My Creations' },
  { path: '/creator/analytics', name: 'analytics', view: analyticsView, title: 'Game Analytics' },
  { path: '/creator/challenges', name: 'creator-challenges', view: creatorChallengesView, title: 'Creator Challenges' },
  { path: '/avatar', name: 'avatar', view: avatarView, title: 'Avatar Editor' },
  { path: '/inventory', name: 'inventory', view: inventoryView, title: 'Inventory' },
  { path: '/marketplace', name: 'marketplace', view: marketplaceView, title: 'Marketplace' },
  { path: '/settings', name: 'settings', view: settingsView, title: 'Settings' },
  { path: '/shop', name: 'shop', view: shopView, title: 'Badge Shop' },
  { path: '/help', name: 'help', view: helpView, title: 'Help' },
];

/* The light top bar: the site name and the main links. No side menu. */
const TOP_LINKS = [
  { key: 'home', label: 'Home', icon: 'home', href: '#/home', nav: ['home'] },
  { key: 'discover', label: 'Discover', icon: 'compass', href: '#/discover', nav: ['discover', 'popular', 'games', 'game', 'search', 'all-games', 'genre', 'tag'] },
  { key: 'pulse', label: 'Pulse', icon: 'flame', href: '#/pulse', nav: ['pulse'] },
  { key: 'categories', label: 'Categories', icon: 'grid', href: '#/categories', nav: ['categories', 'category'] },
  { key: 'collections', label: 'Collections', icon: 'layers', href: '#/collections', nav: ['collections', 'collection'] },
  { key: 'friends', label: 'Friends', icon: 'users', href: '#/friends', nav: ['friends', 'community-friends'] },
  { key: 'challenges', label: 'Challenges', icon: 'trophy', href: '#/challenges', nav: ['challenges'] },
  { key: 'profile', label: 'Profile', icon: 'user', href: '#/profile/me', nav: ['profile', 'creator-profile'] },
  { key: 'shop', label: 'Shop', icon: 'gift', href: '#/shop', nav: ['shop'] },
  { key: 'help', label: 'Help', icon: 'info', href: '#/help', nav: ['help'] },
];

/* Name of the top bar link that matches the open page, from the hash. */
function activeTopKey() {
  const seg = String(window.location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/')[0] || 'home';
  if (seg === 'profile' || seg === 'creators' || seg === 'creator-profile') return 'profile';
  if (seg === 'game' || seg === 'popular' || seg === 'games' || seg === 'search' || seg === 'all' || seg === 'genre' || seg === 'tag') return 'discover';
  if (seg === 'categories' || seg === 'category') return 'categories';
  if (seg === 'collections' || seg === 'collection') return 'collections';
  if (seg === 'friends' || seg === 'community-friends') return 'friends';
  return seg;
}
function topLinkHTML(link, active) {
  const on = Boolean(active) && link.nav.includes(active);
  return `<a class="ltop-link${on ? ' is-active' : ''}" href="${link.href}" data-nav="${link.nav.join(' ')}"${on ? ' aria-current="page"' : ''}>${icon(link.icon)}<span>${esc(link.label)}</span></a>`;
}

/* ------------------------------------------------------------------ Shell markup */

/* One centered light column: a simple top bar, the page, then the footer. */
function shellHTML() {
  return `
  <div class="app-shell" id="shell">
    <header class="ltop" id="ltop">
      <div class="ltop-inner">
        <a class="ltop-brand" href="#/home" aria-label="FlipPlayd home">
          ${logoMark('brand-mark')}
          <span class="brand-word">Flip<span>Playd</span></span>
        </a>
        <nav class="ltop-nav" id="ltop-nav" aria-label="Main navigation">
          ${TOP_LINKS.map(topLinkHTML).join('')}
        </nav>
        <div class="ltop-actions">
          <a class="ltop-icon" href="#/settings" aria-label="Settings" title="Settings">${icon('settings')}</a>
          <button class="ltop-icon ltop-theme" type="button" data-action="toggle-theme" aria-label="Switch to dark theme" title="Switch to dark theme" aria-pressed="false">${themeButtonInner()}</button>
          <button class="ltop-icon" type="button" data-action="open-palette" aria-label="Search FlipPlayd (Ctrl+K)" title="Search FlipPlayd (Ctrl+K)" aria-haspopup="dialog">${icon('search')}</button>
          <a class="ltop-icon ltop-bell" id="ltop-bell" href="#/notifications" aria-label="Notifications" title="Notifications">${icon('bell')}<span class="ltop-bell-count" id="ltop-bell-count" hidden>0</span></a>
          <div class="ltop-pill">
            <a class="ltop-coin" href="#/shop" aria-label="Flip Coins. Open the Badge shop." title="Flip Coins">${icon('coin')}<span id="coin-balance">1,250</span></a>
            <a class="ltop-streak" id="ltop-streak" href="#/playtime" aria-label="Play streak" title="Play streak" hidden>${icon('flame')}<span id="ltop-streak-count">0</span></a>
            <a class="ltop-queue" id="ltop-queue" href="#/queue" aria-label="Play queue" title="Play queue" hidden>${icon('list')}<span class="ltop-queue-count" id="ltop-queue-count">0</span></a>
          </div>
          <div class="ltop-avatar-wrap" data-avatar-menu-wrap>
            <button class="ltop-avatar" id="topbar-avatar-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="topbar-avatar-menu" aria-label="Open your avatar menu" title="Your account"><span id="topbar-avatar"></span></button>
            <div class="ltop-avatar-menu" id="topbar-avatar-menu" role="menu" aria-label="Account menu" hidden>
              <div class="ltop-avatar-head"><span class="ltop-avatar-head-icon" aria-hidden="true">${icon('user')}</span><span><strong data-avatar-menu-name>You</strong><small>@you · this device</small></span></div>
              <a class="ltop-avatar-item" role="menuitem" href="#/profile/me">${icon('user')}<span>Your profile</span></a>
              <a class="ltop-avatar-item" role="menuitem" href="#/friends">${icon('users')}<span>Friends</span></a>
              <a class="ltop-avatar-item" role="menuitem" href="#/following">${icon('heart')}<span>Following</span></a>
              <a class="ltop-avatar-item" role="menuitem" href="#/reviews">${icon('message')}<span>My reviews</span></a>
              <a class="ltop-avatar-item" role="menuitem" href="#/history">${icon('clock')}<span>Your history</span></a>
              <a class="ltop-avatar-item" role="menuitem" href="#/challenges">${icon('trophy')}<span>Weekly challenges</span></a>
              <a class="ltop-avatar-item" role="menuitem" href="#/requests">${icon('send')}<span>Request a game</span></a>
              <a class="ltop-avatar-item" role="menuitem" href="#/settings">${icon('settings')}<span>Settings</span></a>
            </div>
          </div>
        </div>
      </div>
    </header>

    <main class="lmain" id="main" tabindex="-1">
      <div id="view" class="view-outlet" aria-live="off"></div>
        <footer class="site-footer">
          <div class="footer-grid">
            <div class="footer-brand">
              <a class="brand" href="#/home" aria-label="FlipPlayd home">${logoMark('brand-mark')}<span class="brand-word">Flip<span>Playd</span></span></a>
              <p>A new home for player-made play. Discover original worlds, follow creators, customize your avatar and play together.</p>
              <div class="footer-palette" aria-label="FlipPlayd signature palette">
                <i style="background:#b9ff4b" title="Fresh Green"></i>
                <i style="background:#070b1f;border:1px solid rgba(255,255,255,.25)" title="Deep Navy"></i>
                <i style="background:#7c6cff" title="Purplish Blue"></i>
                <i style="background:#ff7a3d" title="Bright Orange"></i>
                <i style="background:#2fd8ff" title="Electric Blue"></i>
              </div>
              <span class="footer-note">${icon('shield')} Friendly by design · Friends-first privacy defaults</span>
            </div>
            <div class="footer-col">
              <h3>Explore</h3>
              <a href="#/discover">Discover</a>
              <a href="#/games">All games</a>
              <a href="#/popular">Popular now</a>
              <a href="#/leaderboards">Leaderboards</a>
              <a href="#/collections">Collections</a>
              <a href="#/compare">Compare games</a>
              <a href="#/marketplace">Marketplace</a>
            </div>
            <div class="footer-col">
              <h3>Players</h3>
              <a href="#/friends">Friends</a>
              <a href="#/challenges">Weekly challenges</a>
              <a href="#/requests">Request a game</a>
              <a href="#/reviews">My reviews</a>
              <a href="#/parties">Parties</a>
              <a href="#/groups">Groups</a>
              <a href="#/events">Events</a>
            </div>
            <div class="footer-col">
              <h3>Creators</h3>
              <a href="#/creator">Creator Dashboard</a>
              <a href="#/creator/challenges">Creator Challenges</a>
              <a href="#/marketplace?tab=assets">Asset Marketplace</a>
              <a href="#/creator/analytics">Game Analytics</a>
            </div>
            <div class="footer-col">
              <h3>About</h3>
              <button class="footer-link-btn" type="button" data-action="open-info" data-topic="about">About FlipPlayd</button>
              <button class="footer-link-btn" type="button" data-action="open-info" data-topic="data">What works today</button>
              <button class="footer-link-btn" type="button" data-action="open-info" data-topic="safety">Safety centre</button>
              <button class="footer-link-btn" type="button" data-action="open-info" data-topic="privacy">Privacy overview</button>
              <button class="footer-link-btn" type="button" data-action="open-info" data-topic="terms">Terms of use</button>
              <a href="#/whats-new">What's new</a>
              <a href="#/offline">Saved on this device</a>
              <a href="#/help">Help &amp; feedback</a>
              <a href="landing.html">Launch page</a>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© 2026 FlipPlayd. All rights reserved.</span>
            <a href="#/home" class="footer-top-link">Back to top ${icon('arrow-up')}</a>
          </div>
      </footer>
    </main>
    ${mobileNavHTML()}
  </div>`;
}

/* ------------------------------------------------------------------ DOM boot */

function boot() {
  const app = document.getElementById('app');
  if (!app) return;
  mountSprite();
  setFavoritesCard(favoriteCard);
  app.innerHTML = shellHTML();
  syncThemeButtons();
  /* Short click on button presses when "Sound effects" is on in Settings. */
  initSoundEffects();

  const outlet = document.getElementById('view');
  const prefersReduced = () => document.documentElement.classList.contains('reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Chrome (theme flags, coin count, avatar) */
  function updateChrome(state) {
    applyThemeFlags(state);
    const me = getPerson('me', state);
    const coin = document.getElementById('coin-balance');
    if (coin) coin.textContent = fmtInt(state.coins);
    updateStreakPill();
    const avatarSlot = document.getElementById('topbar-avatar');
    if (avatarSlot) {
      /* The owned active avatar frame shows around the top bar avatar. */
      const topFrame = frameClass(activeFrameId());
      avatarSlot.innerHTML = avatarHTML(me, 'sm', { className: topFrame ? `ltop-avf ${topFrame}` : '' });
    }
    const menuName = document.querySelector('[data-avatar-menu-name]');
    if (menuName) menuName.textContent = me && me.name ? me.name : 'You';
    updateBellCount(state);
    updateQueueBadge();
  }

  /* The top bar queue badge: the number of games in the play queue. Hidden at 0. */
  function updateQueueBadge() {
    const count = readQueue().length;
    const link = document.getElementById('ltop-queue');
    const num = document.getElementById('ltop-queue-count');
    if (num) num.textContent = count > 99 ? '99+' : String(count);
    if (link) {
      link.hidden = count === 0;
      link.setAttribute('aria-label', count === 1 ? 'Play queue, 1 game' : `Play queue, ${count} games`);
      link.title = count === 1 ? 'Play queue (1 game)' : `Play queue (${count} games)`;
    }
  }
  window.addEventListener('flipplayd:queue-changed', updateQueueBadge);

  /* The top bar streak pill: the current play streak in days. Hidden at 0. */
  function updateStreakPill() {
    const link = document.getElementById('ltop-streak');
    const count = document.getElementById('ltop-streak-count');
    if (!link || !count) return;
    let days = 0;
    try { days = streakStats(readPlayDays()).current; } catch (err) { days = 0; }
    count.textContent = days > 99 ? '99+' : String(days);
    link.hidden = days < 1;
    const label = days === 1 ? 'Play streak: 1 day' : `Play streak: ${days} days`;
    link.setAttribute('aria-label', label);
    link.title = label;
  }

  /* The bell in the top bar shows the number of unread updates: local events, badge
     notifications and saved notifications. Opening Notifications marks them all read. */
  function updateBellCount(state) {
    const savedUnread = state && Array.isArray(state.notifications) ? state.notifications.filter((n) => !n.read).length : 0;
    const count = unreadLocalEvents() + savedUnread;
    const badge = document.getElementById('ltop-bell-count');
    const bell = document.getElementById('ltop-bell');
    if (badge) {
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.hidden = count === 0;
    }
    if (bell) {
      bell.classList.toggle('has-unread', count > 0);
      bell.setAttribute('aria-label', count ? `Notifications, ${count} unread` : 'Notifications');
      bell.title = count ? `Notifications (${count} unread)` : 'Notifications';
    }
    /* The Home page has its own replica bell. Keep its count in line too. */
    const fpBell = document.querySelector('[data-fp-bell]');
    const fpCount = document.querySelector('[data-fp-bell-count]');
    if (fpBell) {
      fpBell.setAttribute('aria-label', count ? `Notifications, ${count} unread` : 'Notifications');
      fpBell.title = count ? `Notifications (${count} unread)` : 'Notifications';
    }
    if (fpCount) {
      fpCount.textContent = count > 99 ? '99+' : String(count);
      fpCount.hidden = count === 0;
    }
  }
  window.addEventListener('flipplayd:notifications-changed', () => updateBellCount(store.state));
  /* After a wipe, storage is empty until the next real change. A theme pick is one. */
  window.addEventListener('flipplayd:theme-changed', () => {
    try { if (window.localStorage.getItem('flipplayd:site:v1') === null) store.save(); } catch (err) { /* ignore */ }
  });
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key.indexOf('flipplayd:') === 0) {
      if (event.key === 'flipplayd:site:v1') { syncFromStorage(); applyThemeFlags(store.state); }
      /* A field this copy does not know (a newer version saved it): start again from the saved data. */
      if ((event.key === 'flipplayd:site:v1' || event.key === null) && storageHasUnknownFields()) reloadFromSaved();
      if (event.key === 'flipplayd:accent:v1' || event.key === null) applyAccent(readAccent());
      if (event.key === 'flipplayd:queue:v1' || event.key === null) updateQueueBadge();
      updateBellCount(store.state);
    }
  });

  /* ---------------- Top bar avatar menu: Friends, profile, reviews, challenges, requests, settings */
  const avatarBtn = document.getElementById('topbar-avatar-btn');
  const avatarMenu = document.getElementById('topbar-avatar-menu');
  const setAvatarMenu = (open, focusFirst = false) => {
    if (!avatarBtn || !avatarMenu) return;
    avatarMenu.hidden = !open;
    avatarBtn.setAttribute('aria-expanded', String(open));
    if (open && focusFirst) {
      const first = avatarMenu.querySelector('[role="menuitem"]');
      if (first) try { first.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  };
  if (avatarBtn && avatarMenu) {
    avatarBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      setAvatarMenu(avatarMenu.hidden, true);
    });
    avatarBtn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') { event.preventDefault(); setAvatarMenu(true, true); }
    });
    avatarMenu.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = Array.from(avatarMenu.querySelectorAll('[role="menuitem"]'));
      const i = items.indexOf(document.activeElement);
      if (!items.length) return;
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next].focus();
    });
    avatarMenu.addEventListener('click', (event) => {
      const item = event.target.closest('[role="menuitem"]');
      if (item) setAvatarMenu(false);
    });
    document.addEventListener('click', (event) => {
      if (avatarMenu.hidden) return;
      if (event.target.closest && event.target.closest('[data-avatar-menu-wrap]')) return;
      setAvatarMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !avatarMenu.hidden) { setAvatarMenu(false); try { avatarBtn.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
    });
  }

  /* Start again from the saved data when it holds fields this copy does not know
     (for example a list saved by another tab or a newer version). It is done once. */
  let reloading = false;
  function reloadFromSaved() {
    if (reloading) return;
    reloading = true;
    /* The page that wrote the data may still be in the middle of its own navigation:
       start again a moment later, from the saved data as it is then. */
    window.setTimeout(() => { window.location.reload(); }, 300);
  }

  function updateNavActive(current) {
    const name = current ? current.name : '';
    const path = String(current && current.path ? current.path : '').replace(/^\//, '').split('/')[0];
    document.querySelectorAll('[data-nav]').forEach((el) => {
          const keys = (el.dataset.nav || '').split(/\s+/);
    const on = Boolean(name) && (keys.includes(name) || (Boolean(path) && keys.includes(path)));
    el.classList.toggle('is-active', on);
    if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  /* Mobile bottom nav bar (under 700 px): mark the open page. */
  updateMobileNav(current || getCurrent());
    /* Top bar links: the open section is marked with a class the accent styles use.
       The hash gives the section on first load; the router gives it on every later page. */
    const key = (current && current.name && current.name !== 'home') ? (TOP_LINKS.find((l) => l.nav.includes(name) || l.nav.includes(path)) || {}).href || '' : '';
  }

  /* ---------------- Rails */
  function updateRails() {
    document.querySelectorAll('.rail-wrap').forEach((wrap) => {
      const rail = wrap.querySelector('.rail');
      if (!rail) return;
      const max = rail.scrollWidth - rail.clientWidth;
      const prev = wrap.querySelector('[data-rail-dir="-1"]');
      const next = wrap.querySelector('[data-rail-dir="1"]');
      const overflow = max > 4;
      if (prev) prev.hidden = !overflow || rail.scrollLeft <= 4;
      if (next) next.hidden = !overflow || rail.scrollLeft >= max - 4;
    });
  }
  let railRaf = 0;
  function queueRails() {
    window.cancelAnimationFrame(railRaf);
    railRaf = window.requestAnimationFrame(updateRails);
  }
  function bindRails(root) {
    if (!root) return;
    root.querySelectorAll('.rail').forEach((rail) => {
      if (rail.dataset.railBound) return;
      rail.dataset.railBound = '1';
      rail.addEventListener('scroll', queueRails, { passive: true });
    });
  }

  /* Persist route-backed tab choices in the URL query so refresh() keeps them. */
  function syncTabQuery(group, key) {
    if (group !== 'avatar' && group !== 'projects' && group !== 'notifs' && group !== 'lb') return;
    try {
      const raw = window.location.hash.replace(/^#/, '') || '/home';
      const [pathPart, queryPart = ''] = raw.split('?');
      const params = new URLSearchParams(queryPart);
      const isDefault = (group === 'avatar' && key === 'clothing') || (group === 'lb' && key === 'rated') || (group !== 'avatar' && group !== 'lb' && key === 'all');
      if (isDefault) params.delete('tab'); else params.set('tab', key);
      const qs = params.toString();
      window.history.replaceState(null, '', `#${pathPart}${qs ? `?${qs}` : ''}`);
    } catch (err) { /* ignore */ }
  }

  /* ---------------- Generic tabs (click + arrow keys) */
  function activateTab(tabEl, focus = false) {
    const groupEl = tabEl.closest('[data-tabs]');
    if (!groupEl) return;
    const group = groupEl.dataset.tabs;
    const scope = tabEl.closest('[data-tab-scope]') || document;
    const key = tabEl.dataset.tab;
    if (!group || !key) return;
    groupEl.querySelectorAll('[data-tab]').forEach((t) => {
      const on = t === tabEl;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    scope.querySelectorAll(`[data-panel][data-panels="${CSS.escape(group)}"]`).forEach((panel) => {
      panel.hidden = panel.dataset.panel !== key;
    });
    syncTabQuery(group, key);
    if (focus) tabEl.focus();
  }

  /* ---------------- Delegated clicks */
  document.addEventListener('click', (event) => {
    /* Tabs */
    const tabEl = event.target.closest('[data-tab]');
    if (tabEl && tabEl.closest('[data-tabs]') && !tabEl.hasAttribute('data-mkt-tab')) {
      if (tabEl.tagName === 'BUTTON' || tabEl.tagName === 'A') event.preventDefault();
      activateTab(tabEl);
      /* generic behaviour does not stop here: element may also carry data-action */
    }

    /* Rail arrows */
    const railBtn = event.target.closest('[data-rail-dir]');
    if (railBtn) {
      const wrap = railBtn.closest('.rail-wrap');
      const rail = (railBtn.dataset.railTarget && document.getElementById(railBtn.dataset.railTarget)) || (wrap && wrap.querySelector('.rail'));
      if (rail) {
        const dir = Number(railBtn.dataset.railDir) || 1;
        rail.scrollBy({ left: dir * Math.max(Math.round(rail.clientWidth * 0.82), 320), behavior: prefersReduced() ? 'auto' : 'smooth' });
        window.setTimeout(updateRails, 420);
      }
      return;
    }

    /* In-page section scroll (game page subnav, settings nav) */
    const scrollBtn = event.target.closest('[data-scroll-to]');
    if (scrollBtn) {
      event.preventDefault();
      const navScope = scrollBtn.closest('.game-subnav, .settings-nav');
      /* Settings links are real #/settings links: move the hash without a new render. */
      if (scrollBtn.closest('.settings-nav') && window.location.hash !== '#/settings') {
        try { window.history.replaceState(null, '', '#/settings'); } catch (err) { /* ignore */ }
      }
      const target = document.getElementById(scrollBtn.dataset.scrollTo);
      if (target) {
        target.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
        const group = navScope || document;
        group.querySelectorAll('[data-scroll-to]').forEach((b) => {
          const on = b === scrollBtn;
          b.classList.toggle('is-active', on);
          if (navScope && navScope.classList.contains('settings-nav')) {
            if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
          }
        });
      }
      return;
    }

    /* Actions */
    const actionEl = event.target.closest('[data-action]');
    if (actionEl) {
      if (actionEl.getAttribute('aria-disabled') === 'true') { event.preventDefault(); return; }
      const action = actionEl.dataset.action;
      if (!action || action === 'avatar-preview-emote') return;
      Promise.resolve(handleAction(action, actionEl, event)).catch((err) => {
        console.error('FlipPlayd action error:', action, err);
        toast('Something went wrong. Please try again.', { type: 'error', icon: 'alert' });
      });
    }
  });

  /* Tabs keyboard support */
  document.addEventListener('keydown', (event) => {
    const tabEl = event.target.closest && event.target.closest('[data-tab]');
    if (!tabEl) return;
    const groupEl = tabEl.closest('[data-tabs]');
    if (!groupEl) return;
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    const tabs = Array.from(groupEl.querySelectorAll('[data-tab]')).filter((t) => !t.hidden);
    if (!tabs.length) return;
    const index = tabs.indexOf(tabEl);
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    event.preventDefault();
    activateTab(tabs[next], true);
  });

  /* ---------------- Arrow keys move focus between game cards, Enter opens the game */
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (!target || !target.closest) return;
    const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable;
    if (typing || document.body.classList.contains('modal-open')) return;
    const card = target.closest('[data-game-card]');
    if (!card) return;
    if (event.key === 'Enter') {
      /* A focused card itself opens the game. Links and buttons inside a card keep their own Enter. */
      if (target === card) {
        const id = card.dataset.gameCard;
        if (id) { event.preventDefault(); navigate(`/game/${id}`); }
      }
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const cards = Array.from(document.querySelectorAll('#view [data-game-card]')).filter((el) => {
      if (el.hidden || el.closest('[hidden]')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (cards.length < 2) return;
    const cur = card.getBoundingClientRect();
    const cx = cur.left + cur.width / 2;
    const cy = cur.top + cur.height / 2;
    let best = null;
    let bestScore = Infinity;
    cards.forEach((el) => {
      if (el === card) return;
      const r = el.getBoundingClientRect();
      const dx = (r.left + r.width / 2) - cx;
      const dy = (r.top + r.height / 2) - cy;
      let primary = 0;
      let perp = 0;
      if (event.key === 'ArrowRight') { if (dx <= 8) return; primary = dx; perp = Math.abs(dy); }
      else if (event.key === 'ArrowLeft') { if (dx >= -8) return; primary = -dx; perp = Math.abs(dy); }
      else if (event.key === 'ArrowDown') { if (dy <= 8) return; primary = dy; perp = Math.abs(dx); }
      else { if (dy >= -8) return; primary = -dy; perp = Math.abs(dx); }
      const score = primary + perp * 2.5;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (!best) return;
    event.preventDefault();
    if (!best.hasAttribute('tabindex')) best.setAttribute('tabindex', '-1');
    try { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (err) { /* ignore */ }
  });

  /* ---------------- Command palette (Ctrl+K / Cmd+K) and offline banner */
  initCommandPaletteShortcut();
  initOfflineBanner();

  /* ---------------- Global keyboard shortcuts */
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
    const modalOpen = document.body.classList.contains('modal-open');
    if (event.key === '/' && !typing && !modalOpen && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      openSearchModal();
      return;
    }
    /* Esc closes the command palette even when the focus is in its search field. */
    if (event.key === 'Escape' && isPaletteOpen()) {
      event.preventDefault();
      closeModal();
      return;
    }
    /* The keys below do not run in a text field, with Ctrl/Alt/Cmd held, or while a dialog is open. */
    if (typing || modalOpen || event.ctrlKey || event.metaKey || event.altKey) return;
    /* H: go to Home. */
    if (event.key === 'h' || event.key === 'H') {
      if (event.shiftKey || event.repeat) return;
      if (getCurrent() !== '/home') { event.preventDefault(); navigate('/home'); }
      return;
    }
    /* Backspace: go back to the last page in this tab. */
    if (event.key === 'Backspace') {
      if (canGoBack()) { event.preventDefault(); window.history.back(); }
    }
  });

  /* ---------------- Image fallback (never show broken art) */
  document.addEventListener('error', (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = '1';
    const fb = img.dataset.fallback || 'icon:image';
    const name = fb.indexOf('icon:') === 0 ? fb.slice(5) : 'image';
    const span = document.createElement('span');
    span.className = `img-fallback ${img.className || ''}`.trim();
    span.setAttribute('role', 'img');
    span.setAttribute('aria-label', img.alt || 'FlipPlayd artwork');
    span.innerHTML = icon(name);
    if (img.parentNode) img.parentNode.replaceChild(span, img);
  }, true);

  /* ---------------- Resize handling */
  let resizeTimer = 0;
  const onViewportChange = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      updateChrome(store.state);
      updateRails();
      updateMobileNav(getCurrent());
    }, 100);
  };
  window.addEventListener('resize', onViewportChange, { passive: true });

  /* Close the "..." menu on a game card when the click is outside it, or on Escape. */
  document.addEventListener('click', (event) => {
    document.querySelectorAll('details.gcard-menu[open]').forEach((menu) => {
      if (!menu.contains(event.target)) menu.removeAttribute('open');
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    document.querySelectorAll('details.gcard-menu[open]').forEach((menu) => menu.removeAttribute('open'));
  });

  /* ---------------- Store subscription */
  store.subscribe((state) => {
    updateChrome(state);
    /* Favorites, reviews and other saved data can unlock a badge. */
    syncAchievements(state);
  });

  /* ---------------- Router */
  initRouter({
    routes,
    outlet,
    notFound: notFoundView,
    hooks: {
      onHashChange() {
        closeModal({ restoreFocus: false });
        setAvatarMenu(false);
      },
      beforeRender() {
        /* Old saved data unlocks its badges at once (on load and on each page draw). */
        syncAchievements();
      },
      afterRender(info) {
        bindRails(info.root);
        queueRails();
        /* First visit: show the 3-step tour once. It remembers that it was seen. */
        maybeStartTour();
      },
      routeChange(current) {
        /* The Home page uses Mr.Doge's replica top bar and footer; the light site shell
           top bar and footer hide there, and come back on every other page. */
        if (storageHasUnknownFields()) { reloadFromSaved(); return; }
        document.documentElement.classList.toggle('route-home', Boolean(current && current.name === 'home'));
        document.title = current && current.title ? `${current.title} · FlipPlayd` : 'FlipPlayd — Discover. Play. Create.';
        updateChrome(store.state);
        updateNavActive(current || getCurrent());
        queueRails();
      },
    },
  }).catch((err) => {
    console.error('FlipPlayd boot error:', err);
    if (outlet) {
      outlet.innerHTML = `<div class="page page--narrow"><div class="empty-state empty-state--error"><span class="empty-icon">${icon('alert')}</span><h1>FlipPlayd could not start.</h1><p>Reload the page to try again. If the problem continues, open the <a href="landing.html">FlipPlayd launch page</a>.</p><div class="empty-actions"><button class="btn btn-primary" type="button" onclick="window.location.reload()">Reload page</button></div></div></div>`;
    }
  });

  /* Initial chrome paint before the first view resolves. */
  applyAccent(readAccent());
  updateChrome(store.state);
  window.addEventListener('load', queueRails, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueRails).catch(() => {});
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
