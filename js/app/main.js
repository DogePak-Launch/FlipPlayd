// FlipPlayd — application shell, routing, chrome, delegated interactions.

import { mountSprite, icon, logoMark } from './icons.js';
import {
  store, unreadNotifications, unreadMessages, incomingRequests, applyThemeFlags,
} from './store.js';
import { initRouter, navigate } from './router.js';
import { closeModal, openSearchModal, openLauncherModal } from './modals.js';
import { handleAction, setGamePageModule, setFavoritesCard } from './actions.js';
import { avatarHTML, getPerson, esc, fmtInt } from './ui.js';
import { suggestionsFor } from './search.js';
import { toast } from './toast.js';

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
  creatorDashboardView, creatorProjectsView, analyticsView, challengesView,
} from './views/creator.js';
import { avatarView, inventoryView, marketplaceView } from './views/avatar.js';
import { studioView } from './views/studio.js';
import { shopView } from './views/shop.js';
import { helpView } from './views/help.js';
import { settingsView } from './views/settings.js';
import { notFoundView } from './views/notfound.js';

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
    <p>The demo launcher opens instead for “${esc(id)}”. Check your connection, then try again.</p>
    <div class="empty-actions">
      <button class="btn btn-primary" type="button" data-action="play-game" data-id="${esc(id)}">${icon('play')} Open demo launcher</button>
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
  { path: '/games', name: 'games', view: catalogView, title: 'All Games' },
  { path: '/popular', name: 'popular', view: popularView, title: 'Popular' },
  { path: '/categories', name: 'categories', view: categoriesView, title: 'Categories' },
  { path: '/category/:slug', name: 'category', view: categoryView, title: 'Category' },
  { path: '/collections', name: 'collections', view: collectionsView, title: 'Collections' },
  { path: '/collection/:id', name: 'collection', view: collectionView, title: 'Collection' },
  { path: '/continue', name: 'continue', view: continueView, title: 'Continue Playing' },
  { path: '/library', name: 'library', view: libraryView, title: 'My Library' },
  { path: '/favorites', name: 'favorites', view: favoritesView, title: 'Favorites' },
  { path: '/game/:id', name: 'game', view: gameRouteView, title: 'Game' },
  { path: '/search', name: 'search', view: searchView, title: 'Search' },
  { path: '/community', name: 'community', view: communityView, title: 'Community' },
  { path: '/friends', name: 'friends', view: friendsView, title: 'Friends' },
  { path: '/parties', name: 'parties', view: partiesView, title: 'Parties' },
  { path: '/groups', name: 'groups', view: groupsView, title: 'Groups' },
  { path: '/group/:id', name: 'group', view: groupView, title: 'Group' },
  { path: '/events', name: 'events', view: eventsView, title: 'Events' },
  { path: '/event/:id', name: 'event', view: eventView, title: 'Event' },
  { path: '/notifications', name: 'notifications', view: notificationsView, title: 'Notifications' },
  { path: '/messages', name: 'messages', view: messagesView, title: 'Messages' },
  { path: '/messages/:userId', name: 'messages', view: messagesView, title: 'Messages' },
  { path: '/profile', redirect: '/profile/me' },
  { path: '/profile/:id', name: 'profile', view: profileView, title: 'Player Profile' },
  { path: '/creators/:id', name: 'creator-profile', view: creatorProfileView, title: 'Creator Profile' },
  { path: '/creator', name: 'creator', view: creatorDashboardView, title: 'Creator Dashboard' },
  { path: '/creator/projects', name: 'creator-projects', view: creatorProjectsView, title: 'My Creations' },
  { path: '/creator/analytics', name: 'analytics', view: analyticsView, title: 'Game Analytics' },
  { path: '/creator/challenges', name: 'challenges', view: challengesView, title: 'Creator Challenges' },
  { path: '/challenges', name: 'challenges', view: challengesView, title: 'Creator Challenges' },
  { path: '/studio', name: 'studio', view: studioView, title: 'FlipPlayd Studio' },
  { path: '/avatar', name: 'avatar', view: avatarView, title: 'Avatar Editor' },
  { path: '/inventory', name: 'inventory', view: inventoryView, title: 'Inventory' },
  { path: '/marketplace', name: 'marketplace', view: marketplaceView, title: 'Marketplace' },
  { path: '/settings', name: 'settings', view: settingsView, title: 'Settings' },
  { path: '/shop', name: 'shop', view: shopView, title: 'Badge Shop' },
  { path: '/help', name: 'help', view: helpView, title: 'Help' },
];

/* Open games route uses the catalog; keep the canonical nav group lists. */
const SIDEBAR_SECTIONS = [
  {
    label: 'Play',
    links: [
      { key: 'home', label: 'Home', icon: 'home', href: '#/home', nav: ['home'] },
      { key: 'discover', label: 'Discover', icon: 'compass', href: '#/discover', nav: ['discover'] },
      { key: 'popular', label: 'Popular', icon: 'flame', href: '#/popular', nav: ['popular'] },
      { key: 'categories', label: 'Categories', icon: 'grid', href: '#/categories', nav: ['categories', 'category'] },
      { key: 'collections', label: 'Collections', icon: 'layers', href: '#/collections', nav: ['collections', 'collection'] },
      { key: 'continue', label: 'Continue Playing', icon: 'play', href: '#/continue', nav: ['continue'], badge: 'continue' },
      { key: 'library', label: 'My Library', icon: 'library', href: '#/library', nav: ['library'] },
      { key: 'favorites', label: 'Favorites', icon: 'heart', href: '#/favorites', nav: ['favorites'], badge: 'favorites' },
    ],
  },
  {
    label: 'Player',
    links: [
      { key: 'avatar', label: 'Avatar', icon: 'user', href: '#/avatar', nav: ['avatar'] },
      { key: 'inventory', label: 'Inventory', icon: 'backpack', href: '#/inventory', nav: ['inventory'] },
      { key: 'friends', label: 'Friends', icon: 'users', href: '#/friends', nav: ['friends'], badge: 'requests' },
      { key: 'parties', label: 'Parties', icon: 'gamepad', href: '#/parties', nav: ['parties'] },
      { key: 'groups', label: 'Groups', icon: 'message', href: '#/groups', nav: ['groups', 'group'] },
      { key: 'events', label: 'Events', icon: 'calendar', href: '#/events', nav: ['events', 'event'] },
    ],
  },
  {
    label: 'Create',
    links: [
      { key: 'creator', label: 'Creator Dashboard', icon: 'chart', href: '#/creator', nav: ['creator', 'creator-projects', 'analytics', 'challenges'] },
      { key: 'studio', label: 'FlipPlayd Studio', icon: 'wand', href: '#/studio', nav: ['studio'] },
      { key: 'settings', label: 'Settings', icon: 'sliders', href: '#/settings', nav: ['settings'] },
    ],
  },
];

const TOP_NAV = [
  { key: 'home', label: 'Home', href: '#/home', nav: ['home'] },
  { key: 'discover', label: 'Discover', href: '#/discover', nav: ['discover', 'popular', 'categories', 'category', 'collections', 'collection'] },
  { key: 'games', label: 'Games', href: '#/games', nav: ['games', 'game', 'search'] },
  { key: 'marketplace', label: 'Marketplace', href: '#/marketplace', nav: ['marketplace'] },
  { key: 'community', label: 'Community', href: '#/community', nav: ['community', 'friends', 'parties', 'groups', 'group', 'events', 'event', 'profile', 'creator-profile', 'messages', 'notifications'] },
  { key: 'creator', label: 'Create', href: '#/creator', nav: ['creator', 'creator-projects', 'analytics', 'challenges', 'studio'] },
];

const MOBILE_NAV = [
  { key: 'home', label: 'Home', icon: 'home', href: '#/home', nav: ['home'] },
  { key: 'discover', label: 'Discover', icon: 'compass', href: '#/discover', nav: ['discover', 'popular', 'categories', 'category', 'collections', 'collection'] },
  { key: 'games', label: 'Games', icon: 'gamepad', href: '#/games', nav: ['games', 'game'] },
  { key: 'community', label: 'Community', icon: 'users', href: '#/community', nav: ['community', 'friends', 'parties', 'groups', 'group', 'events', 'event', 'profile', 'creator-profile', 'messages', 'notifications'] },
  { key: 'creator', label: 'Create', icon: 'wand', href: '#/creator', nav: ['creator', 'creator-projects', 'analytics', 'challenges', 'studio'] },
];

/* ------------------------------------------------------------------ Shell markup */

function sideLinkHTML(link) {
  return `<a class="side-link" href="${link.href}" data-nav="${link.nav.join(' ')}" title="${esc(link.label)}">${icon(link.icon)}<span class="side-label">${esc(link.label)}</span>${link.badge ? `<span class="side-badge" data-side-badge="${link.badge}" hidden></span>` : ''}</a>`;
}

function shellHTML() {
  return `
  <div class="app-shell" id="shell">
    <header class="topbar" id="topbar">
      <div class="topbar-inner">
        <button class="icon-btn sidebar-toggle" id="sidebar-toggle" type="button" aria-label="Collapse sidebar" aria-controls="sidebar" aria-expanded="true" title="Toggle navigation">${icon('panel-left')}</button>
        <a class="brand" href="#/home" aria-label="FlipPlayd home">
          ${logoMark('brand-mark')}
          <span class="brand-word">Flip<span>Playd</span></span>
        </a>
        <nav class="topnav" aria-label="Primary navigation">
          ${TOP_NAV.map((n) => `<a class="topnav-link" href="${n.href}" data-nav="${n.nav.join(' ')}">${esc(n.label)}</a>`).join('')}
        </nav>
        <div class="topsearch" id="topsearch" role="search">
          <form class="topsearch-form" id="topsearch-form" novalidate>
            <span class="topsearch-icon">${icon('search')}</span>
            <input class="topsearch-input" id="topsearch-input" type="search" name="q" placeholder="Search games, creators, collections…" aria-label="Search FlipPlayd" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="topsearch-panel" aria-autocomplete="list">
            <kbd class="topsearch-kbd" title="Press / to search" aria-hidden="true">/</kbd>
          </form>
          <div class="topsearch-panel" id="topsearch-panel" role="listbox" aria-label="Search suggestions" hidden></div>
        </div>
        <div class="topbar-actions">
          <button class="icon-btn topbar-search-btn" type="button" data-action="open-search" aria-label="Search FlipPlayd" title="Search FlipPlayd">${icon('search')}</button>
          <a class="icon-btn topbar-icon" href="#/notifications" aria-label="Notifications" title="Notifications">${icon('bell')}<span class="count-badge" id="badge-notifications" hidden></span></a>
          <a class="icon-btn topbar-icon" href="#/messages" aria-label="Messages" title="Messages">${icon('message')}<span class="count-badge" id="badge-messages" hidden></span></a>
          <button class="coin-pill" type="button" data-action="open-coins" aria-label="Flip Coins balance (demo). Open wallet." title="Flip Coins (demo)">${icon('coin')}<span class="coin-value" id="coin-balance">1,250</span></button>
          <div class="profile-menu-wrap" id="profile-menu-wrap">
            <button class="avatar-btn" type="button" id="profile-menu-btn" aria-haspopup="true" aria-expanded="false" aria-controls="profile-menu" aria-label="Open profile menu"><span id="topbar-avatar"></span></button>
            <div class="profile-menu" id="profile-menu" role="menu" aria-label="Profile menu" hidden>
              <div class="profile-menu-head" id="profile-menu-identity"></div>
              <div class="profile-menu-sep" role="separator"></div>
              <a class="profile-menu-item" role="menuitem" href="#/profile/me">${icon('user')} View profile</a>
              <a class="profile-menu-item" role="menuitem" href="#/creators/me">${icon('sparkles')} Creator profile</a>
              <a class="profile-menu-item" role="menuitem" href="#/creator">${icon('chart')} Creator dashboard</a>
              <a class="profile-menu-item" role="menuitem" href="#/avatar">${icon('shirt')} Avatar editor</a>
              <a class="profile-menu-item" role="menuitem" href="#/inventory">${icon('backpack')} Inventory</a>
              <a class="profile-menu-item" role="menuitem" href="#/settings">${icon('sliders')} Settings</a>
              <div class="profile-menu-sep" role="separator"></div>
              <button class="profile-menu-item" role="menuitem" type="button" data-action="open-info" data-topic="data">${icon('info')} What works today</button>
            </div>
          </div>
        </div>
      </div>
      <div class="demo-strip" role="note">
        <div class="demo-strip-inner">
          ${icon('info')}
          <p><strong>Demo preview:</strong> all games, player counts, social posts, chats, events and analytics on this site are sample data saved in your browser. No live servers, accounts or payments are connected.</p>
          <button class="link-btn demo-strip-link" type="button" data-action="open-info" data-topic="data">What works today ${icon('arrow-right')}</button>
        </div>
      </div>
    </header>

    <div class="app-body">
      <div class="sidebar-scrim" id="sidebar-scrim" hidden></div>
      <aside class="sidebar" id="sidebar" aria-label="Site sections">
        <div class="sidebar-mobile-head">
          <span class="sidebar-mobile-brand">${logoMark('brand-mark')} <span class="brand-word">Flip<span>Playd</span></span></span>
          <button class="icon-btn" id="sidebar-mobile-close" type="button" aria-label="Close navigation">${icon('close')}</button>
        </div>
        <nav class="side-nav" aria-label="Sidebar navigation">
          ${SIDEBAR_SECTIONS.map((section) => `
          <div class="side-group">
            <p class="side-group-label">${esc(section.label)}</p>
            ${section.links.map(sideLinkHTML).join('')}
          </div>`).join('')}
        </nav>
        <div class="sidebar-promo">
          <span class="sidebar-promo-icon">${icon('wand')}</span>
          <strong>FlipPlayd Studio</strong>
          <p>Templates, tutorials and drafts are ready now. The 3D editor engine is in development.</p>
          <a class="btn btn-primary btn-sm btn-wide" href="#/studio">Explore Studio ${icon('arrow-right')}</a>
        </div>
        <button class="sidebar-collapse" id="sidebar-collapse-btn" type="button" aria-label="Collapse sidebar" aria-controls="sidebar" aria-expanded="true" title="Collapse sidebar">${icon('panel-left')}<span class="side-label">Collapse sidebar</span></button>
      </aside>

      <main class="main" id="main" tabindex="-1">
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
              <a href="#/collections">Collections</a>
              <a href="#/marketplace">Marketplace</a>
            </div>
            <div class="footer-col">
              <h3>Players</h3>
              <a href="#/friends">Friends</a>
              <a href="#/parties">Parties</a>
              <a href="#/groups">Groups</a>
              <a href="#/events">Events</a>
              <a href="#/avatar">Avatar editor</a>
            </div>
            <div class="footer-col">
              <h3>Creators</h3>
              <a href="#/creator">Creator Dashboard</a>
              <a href="#/studio">FlipPlayd Studio</a>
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
              <a href="#/help">Help &amp; feedback</a>
              <a href="landing.html">Launch page</a>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© 2026 FlipPlayd. All rights reserved.</span>
            <span class="footer-demo">${icon('info')} Official front-end preview · demonstration data only</span>
            <a href="#/home" class="footer-top-link">Back to top ${icon('arrow-up')}</a>
          </div>
        </footer>
      </main>
    </div>

    <nav class="mobile-nav" aria-label="Mobile navigation">
      ${MOBILE_NAV.map((n) => `<a class="mobile-nav-link" href="${n.href}" data-nav="${n.nav.join(' ')}">${icon(n.icon)}<span>${esc(n.label)}</span></a>`).join('')}
    </nav>
  </div>`;
}

/* ------------------------------------------------------------------ DOM boot */

function boot() {
  const app = document.getElementById('app');
  if (!app) return;
  mountSprite();
  setFavoritesCard(favoriteCard);
  app.innerHTML = shellHTML();

  const shell = document.getElementById('shell');
  const outlet = document.getElementById('view');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebarCollapse = document.getElementById('sidebar-collapse-btn');
  const sidebarScrim = document.getElementById('sidebar-scrim');
  const sidebarMobileClose = document.getElementById('sidebar-mobile-close');
  const profileWrap = document.getElementById('profile-menu-wrap');
  const profileBtn = document.getElementById('profile-menu-btn');
  const profileMenu = document.getElementById('profile-menu');
  const topsearch = document.getElementById('topsearch');
  const topsearchForm = document.getElementById('topsearch-form');
  const topsearchInput = document.getElementById('topsearch-input');
  const topsearchPanel = document.getElementById('topsearch-panel');

  const mqMobile = window.matchMedia('(max-width: 1023px)');
  const isMobile = () => mqMobile.matches;
  const prefersReduced = () => document.documentElement.classList.contains('reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Chrome (header badges, avatar, sidebar state) */
  function setBadge(id, count, max = 99) {
    const el = document.getElementById(id);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > max ? `${max}+` : String(count);
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  }
  function setSideBadge(key, count) {
    document.querySelectorAll(`[data-side-badge="${key}"]`).forEach((el) => {
      if (count > 0) { el.textContent = count > 99 ? '99+' : String(count); el.hidden = false; }
      else { el.textContent = ''; el.hidden = true; }
    });
  }

  function updateChrome(state) {
    applyThemeFlags(state);
    const me = getPerson('me', state);
    const coin = document.getElementById('coin-balance');
    if (coin) coin.textContent = fmtInt(state.coins);
    const avatarSlot = document.getElementById('topbar-avatar');
    if (avatarSlot) avatarSlot.innerHTML = avatarHTML(me, 'sm');
    const identity = document.getElementById('profile-menu-identity');
    if (identity) {
      identity.innerHTML = `${avatarHTML(me, 'md')}<span><strong>${esc(state.user.displayName)}</strong><small>@${esc(state.user.handle)} · ${esc(state.user.ageBand)}</small></span>`;
    }
    setBadge('badge-notifications', unreadNotifications(state));
    setBadge('badge-messages', unreadMessages(state));
    setSideBadge('continue', state.library.length);
    setSideBadge('library', state.library.length);
    setSideBadge('favorites', state.favorites.length);
    setSideBadge('requests', incomingRequests(state).length);

    shell.classList.toggle('sidebar-collapsed', Boolean(state.sidebarCollapsed));
    const mobileOpen = shell.classList.contains('sidebar-open');
    if (isMobile()) {
      sidebarToggle.setAttribute('aria-expanded', String(mobileOpen));
      sidebarToggle.setAttribute('aria-label', mobileOpen ? 'Close navigation' : 'Open navigation');
    } else {
      sidebarToggle.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
      sidebarToggle.setAttribute('aria-label', state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
    }
    if (sidebarCollapse) {
      sidebarCollapse.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
      sidebarCollapse.setAttribute('aria-label', state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
      sidebarCollapse.title = state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
      const label = sidebarCollapse.querySelector('.side-label');
      if (label) label.textContent = state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
    }
  }

  function updateNavActive(current) {
    const name = current ? current.name : '';
    document.querySelectorAll('[data-nav]').forEach((el) => {
      const keys = (el.dataset.nav || '').split(/\s+/);
      const on = Boolean(name) && keys.includes(name);
      el.classList.toggle('is-active', on);
      if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
  }

  /* ---------------- Mobile sidebar */
  function setMobileSidebar(open) {
    const next = Boolean(open) && isMobile();
    shell.classList.toggle('sidebar-open', next);
    document.body.classList.toggle('sidebar-locked', next);
    if (sidebarScrim) sidebarScrim.hidden = !next;
    if (isMobile()) sidebarToggle.setAttribute('aria-expanded', String(next));
  }
  function closeMobileSidebar() {
    if (shell.classList.contains('sidebar-open')) setMobileSidebar(false);
  }

  const toggleSidebar = () => {
    if (isMobile()) setMobileSidebar(!shell.classList.contains('sidebar-open'));
    else store.update((s) => { s.sidebarCollapsed = !s.sidebarCollapsed; });
  };
  sidebarToggle.addEventListener('click', toggleSidebar);
  if (sidebarCollapse) sidebarCollapse.addEventListener('click', () => store.update((s) => { s.sidebarCollapsed = !s.sidebarCollapsed; }));
  if (sidebarScrim) sidebarScrim.addEventListener('click', closeMobileSidebar);
  if (sidebarMobileClose) sidebarMobileClose.addEventListener('click', closeMobileSidebar);

  /* ---------------- Profile dropdown */
  function setProfileMenu(open, focusFirst = false) {
    if (!profileMenu || !profileBtn) return;
    profileMenu.hidden = !open;
    profileBtn.setAttribute('aria-expanded', String(open));
    if (open && focusFirst) {
      const first = profileMenu.querySelector('a, button');
      if (first) first.focus();
    }
  }
  if (profileBtn) {
    profileBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      setProfileMenu(profileMenu.hidden);
    });
  }
  document.addEventListener('click', (event) => {
    if (profileMenu && !profileMenu.hidden && !profileWrap.contains(event.target)) setProfileMenu(false);
  });
  if (profileMenu) {
    profileMenu.addEventListener('click', (event) => {
      if (event.target.closest('a, button')) setProfileMenu(false);
    });
  }

  /* ---------------- Top search with live suggestions */
  let sugIndex = -1;
  function hideSuggestions() {
    if (!topsearchPanel) return;
    topsearchPanel.hidden = true;
    topsearchPanel.innerHTML = '';
    topsearchInput.setAttribute('aria-expanded', 'false');
    topsearchInput.removeAttribute('aria-activedescendant');
    sugIndex = -1;
  }
  function suggestionRowHTML(s, i) {
    let art = '';
    if (s.type === 'game' && s.image) art = `<img src="${esc(s.image)}" alt="" loading="lazy">`;
    else if (s.type === 'collection') art = `<span class="sug-icon">${icon('layers')}</span>`;
    else if (s.type === 'creator') art = `<span class="sug-icon sug-icon--creator">${icon('sparkles')}</span>`;
    else art = `<span class="sug-icon">${icon('user')}</span>`;
    return `<a class="topsearch-item" role="option" id="topsearch-opt-${i}" href="${esc(s.href)}" data-sug-index="${i}" aria-selected="false"><span class="sug-art">${art}</span><span class="sug-copy"><strong>${esc(s.title)}</strong><small>${esc(s.sub || '')}</small></span>${icon('arrow-up-right')}</a>`;
  }
  function renderSuggestions() {
    if (!topsearchPanel || !topsearchInput) return;
    const q = topsearchInput.value.trim();
    if (!q) { hideSuggestions(); return; }
    const items = suggestionsFor(q, store.state, 6);
    sugIndex = -1;
    topsearchPanel.innerHTML = `
      ${items.length
    ? `<p class="topsearch-label">Suggestions</p>${items.map(suggestionRowHTML).join('')}`
    : `<p class="topsearch-empty">${icon('search')} No quick matches for “${esc(q)}”. Search everything to see all results.</p>`}
      <a class="topsearch-all" role="option" id="topsearch-opt-${items.length}" href="#/search?q=${encodeURIComponent(q)}" data-sug-index="${items.length}" aria-selected="false">${icon('search')}<span>Search for <strong>“${esc(q)}”</strong> in all games</span>${icon('arrow-right')}</a>`;
    topsearchPanel.hidden = false;
    topsearchInput.setAttribute('aria-expanded', 'true');
  }
  function moveSuggestion(delta) {
    if (!topsearchPanel || topsearchPanel.hidden) return;
    const opts = Array.from(topsearchPanel.querySelectorAll('[data-sug-index]'));
    if (!opts.length) return;
    sugIndex = (sugIndex + delta + opts.length) % opts.length;
    opts.forEach((el, i) => {
      const on = i === sugIndex;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', String(on));
    });
    const active = opts[sugIndex];
    if (active) {
      topsearchInput.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    }
  }
  if (topsearchInput) {
    topsearchInput.addEventListener('input', renderSuggestions);
    topsearchInput.addEventListener('focus', () => { if (topsearchInput.value.trim()) renderSuggestions(); });
    topsearchInput.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') { event.preventDefault(); if (topsearchPanel.hidden) renderSuggestions(); moveSuggestion(1); }
      else if (event.key === 'ArrowUp') { event.preventDefault(); moveSuggestion(-1); }
      else if (event.key === 'Escape') {
        if (!topsearchPanel.hidden) { event.stopPropagation(); hideSuggestions(); }
        else topsearchInput.blur();
      } else if (event.key === 'Enter') {
        const active = topsearchPanel && !topsearchPanel.hidden ? topsearchPanel.querySelector('.topsearch-item.is-active, .topsearch-all.is-active') : null;
        if (active) { event.preventDefault(); active.click(); }
      }
    });
    topsearchInput.addEventListener('blur', () => { window.setTimeout(() => { if (!topsearch || !topsearch.contains(document.activeElement)) hideSuggestions(); }, 120); });
  }
  if (topsearchForm) {
    topsearchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const q = topsearchInput.value.trim();
      hideSuggestions();
      topsearchInput.blur();
      navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    });
  }
  document.addEventListener('pointerdown', (event) => {
    if (topsearch && !topsearch.contains(event.target)) hideSuggestions();
    if (profileMenu && !profileMenu.hidden && !profileWrap.contains(event.target)) setProfileMenu(false);
  });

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
    if (group !== 'avatar' && group !== 'projects' && group !== 'notifs') return;
    try {
      const raw = window.location.hash.replace(/^#/, '') || '/home';
      const [pathPart, queryPart = ''] = raw.split('?');
      const params = new URLSearchParams(queryPart);
      const isDefault = (group === 'avatar' && key === 'clothing') || (group !== 'avatar' && key === 'all');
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

    /* In-page section scroll (game page subnav) */
    const scrollBtn = event.target.closest('[data-scroll-to]');
    if (scrollBtn) {
      event.preventDefault();
      const target = document.getElementById(scrollBtn.dataset.scrollTo);
      if (target) {
        target.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
        const navScope = scrollBtn.closest('.game-subnav, .settings-nav');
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

  /* ---------------- Global keyboard shortcuts */
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
    const modalOpen = document.body.classList.contains('modal-open');

    if (event.key === '/' && !typing && !modalOpen && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (topsearchInput && topsearchInput.getClientRects().length) {
        topsearchInput.focus();
        topsearchInput.select();
      } else {
        openSearchModal();
      }
      return;
    }
    if (event.key === 'Escape') {
      if (profileMenu && !profileMenu.hidden) { setProfileMenu(false); profileBtn.focus(); return; }
      if (shell.classList.contains('sidebar-open')) { closeMobileSidebar(); sidebarToggle.focus(); return; }
      if (topsearchPanel && !topsearchPanel.hidden) { hideSuggestions(); return; }
    }
    if (event.key === 'Tab' && profileMenu && !profileMenu.hidden) {
      if (!profileWrap.contains(target)) setProfileMenu(false);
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
      if (!isMobile()) {
        closeMobileSidebar();
        document.body.classList.remove('sidebar-locked');
      }
      updateChrome(store.state);
      updateRails();
    }, 100);
  };
  window.addEventListener('resize', onViewportChange, { passive: true });
  if (typeof mqMobile.addEventListener === 'function') mqMobile.addEventListener('change', onViewportChange);

  /* ---------------- Store subscription */
  store.subscribe((state) => {
    updateChrome(state);
  });

  /* ---------------- Router */
  initRouter({
    routes,
    outlet,
    notFound: notFoundView,
    hooks: {
      onHashChange() {
        closeModal({ restoreFocus: false });
        closeMobileSidebar();
        setProfileMenu(false);
        hideSuggestions();
      },
      beforeRender() {
        /* Nothing to clean up globally; views return their own cleanup. */
      },
      afterRender(info) {
        bindRails(info.root);
        queueRails();
      },
      routeChange(current) {
        document.title = current && current.title ? `${current.title} · FlipPlayd` : 'FlipPlayd — Discover. Play. Create.';
        updateChrome(store.state);
        updateNavActive(current);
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
  updateChrome(store.state);
  window.addEventListener('load', queueRails, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueRails).catch(() => {});
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
