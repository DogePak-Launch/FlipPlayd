// FlipPlayd — mobile bottom nav bar. Shows under 700 px wide only: Home, Discover,
// Play later, Friends, Profile. On wider screens the bar is hidden and the top bar is used.
// The markup is added to the app shell by main.js and the active link follows the page.

import { icon, esc } from '../ui.js';

export const MOBILE_NAV_MAX = 700;

export const MOBILE_NAV_LINKS = [
  { key: 'home', label: 'Home', icon: 'home', href: '#/home', nav: ['home', 'continue', 'library', 'favorites'] },
  { key: 'discover', label: 'Discover', icon: 'compass', href: '#/discover', nav: ['discover', 'popular', 'games', 'game', 'search', 'categories', 'category', 'collections', 'collection'] },
  { key: 'play-later', label: 'Play later', icon: 'bookmark', href: '#/play-later', nav: ['play-later'] },
  { key: 'friends', label: 'Friends', icon: 'users', href: '#/friends', nav: ['friends', 'community-friends'] },
  { key: 'profile', label: 'Profile', icon: 'user', href: '#/profile/me', nav: ['profile', 'creator-profile'] },
];

/* The bottom nav bar. It sits after the footer inside the app shell. */
export function mobileNavHTML() {
  return `
    <nav class="mobile-bottom-nav" id="mobile-bottom-nav" aria-label="Mobile navigation">
      ${MOBILE_NAV_LINKS.map((l) => `<a class="mbn-link" href="${l.href}" data-mbn="${esc(l.key)}" data-mbn-nav="${esc(l.nav.join(' '))}">${icon(l.icon)}<span>${esc(l.label)}</span></a>`).join('')}
    </nav>`;
}

/* True when the screen is narrow enough for the bottom bar (under 700 px). */
export function isMobileNavShown(width = window.innerWidth) {
  return Number(width) < MOBILE_NAV_MAX;
}

/* Mark the link of the open page. current is the router's current page ({ name, path }). */
export function updateMobileNav(current) {
  const name = current ? current.name || '' : '';
  const path = String(current && current.path ? current.path : '').replace(/^\//, '').split('/')[0];
  document.querySelectorAll('.mbn-link').forEach((el) => {
    const keys = (el.dataset.mbnNav || '').split(/\s+/);
    const on = (Boolean(name) && keys.includes(name)) || (Boolean(path) && keys.includes(path));
    el.classList.toggle('is-active', on);
    if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  document.documentElement.classList.toggle('has-mobile-nav', isMobileNavShown());
}
