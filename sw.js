/* FlipPlayd — service worker.
   Caches the site shell so the landing page and the web app open offline.
   Only FlipPlayd's own cache is touched. Videos are never cached. */

const CACHE_NAME = 'flipplayd-offline-v25';

const STATIC_FILES = [
  'index.html',
  'landing.html',
  'manifest.webmanifest',

  'landing.css?v=20261222w',

  'css/app-base.css?v=20261222w',
  'css/app-shell.css?v=20261222w',
  'css/app-components.css?v=20261222w',
  'css/app-pages.css?v=20261222w',

  'js/pwa.js',
  'js/landing.js',

  'js/app/main.js',
  'js/app/actions.js',
  'js/app/components.js',
  'js/app/icons.js',
  'js/app/modals.js',
  'js/app/router.js',
  'js/app/search.js',
  'js/app/store.js',
  'js/app/theme.js',
  'js/app/toast.js',
  'js/app/ui.js',

  'js/app/data/avatar.js',
  'js/app/data/creator.js',
  'js/app/data/games.js',
  'js/app/data/social.js',

  'js/app/views/avatar.js',
  'js/app/views/creator.js',
  'js/app/views/daily-pick.js',
  'js/app/views/discover.js',
  'js/app/views/discover-filters.js',
  'js/app/views/game-rating.js',
  'js/app/views/game-review.js',
  'js/app/views/game-screenshots.js',
  'js/app/views/game.js',
  'js/app/views/home.js',
  'js/app/views/home-behavior.js',
  'js/app/views/home-most-played.js',
  'js/app/views/home-rows.js',
  'js/app/views/more-like-this.js',
  'js/app/views/home-up-next.js',
  'js/app/views/profile-achievements.js',
  'js/app/views/profile-stats.js',
  'js/app/views/recent-searches.js',
  'js/app/views/saved.js',
  'js/app/views/discover-trending.js',
  'js/app/views/game-quick-stats.js',
  'js/app/views/home-quests.js',
  'js/app/views/progress-code.js',
  'js/app/views/profile-activity.js',
  'js/app/views/profile-extras.js',
  'js/app/views/shop.js',
  'js/app/views/help.js',
  'js/app/views/play-later.js',
  'js/app/views/play-later-hub.js',
  'js/app/views/play-streak.js',
  'js/app/views/search-suggest.js',
  'assets/images/home-ui/featured-hangout.webp',
  'assets/images/home-ui/featured-home.webp',
  'assets/images/home-ui/featured-obby.webp',
  'assets/images/home-ui/featured-pet.webp',
  'assets/images/home-ui/featured-racers.webp',
  'assets/images/home-ui/featured-town.webp',
  'assets/images/home-ui/pvp-builders.webp',
  'assets/images/home-ui/pvp-defend.webp',
  'assets/images/home-ui/pvp-hide.webp',
  'assets/images/home-ui/pvp-parkour.webp',
  'assets/images/home-ui/pvp-rainbow.webp',
  'assets/images/home-ui/pvp-sky.webp',
  'assets/images/home-ui/rec-city.webp',
  'assets/images/home-ui/rec-farm.webp',
  'assets/images/home-ui/rec-fashion.webp',
  'assets/images/home-ui/rec-garden.webp',
  'assets/images/home-ui/rec-island.webp',
  'assets/images/home-ui/rec-space.webp',
  'assets/images/replica/flipplays-home-reference.jpeg',
  'assets/images/replica/flipplays-app-icon.png',
  'assets/images/replica/flipplayd-hero.jpeg',
  'assets/images/replica/flipplayd-event.jpeg',
  'assets/images/replica/flipplayd-reference.jpeg',
  'js/app/views/library.js',
  'js/app/views/notfound.js',
  'js/app/views/profile.js',
  'js/app/views/settings.js',
  'js/app/views/social.js',
  'js/app/views/studio.js',

  'assets/fonts/bricolage-normal.woff2',
  'assets/fonts/manrope-normal.woff2',

  'assets/icons/favicon.svg',
  'assets/icons/favicon-app-32.png',
  'assets/icons/logo-mark.svg',
  'assets/icons/app-icon.svg',
  'assets/icons/app-icon-maskable.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-192.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',

  'assets/images/community-party.webp',
  'assets/images/game-adventure.webp',
  'assets/images/game-build.webp',
  'assets/images/game-city.webp',
  'assets/images/game-mystery.webp',
  'assets/images/game-speed.webp',
  'assets/images/game-tower.webp',
  'assets/images/hero-poster.webp',
  'assets/images/logo-reveal.webp',
  'assets/images/studio-canvas.webp',

  'assets/characters/kiko.webp',
  'assets/characters/milo.webp',
  'assets/characters/nova.webp',
  'assets/characters/zuri.webp',

  'assets/games/aqua-arena.svg',
  'assets/games/byte-brawl.svg',
  'assets/games/cozy-cafe.svg',
  'assets/games/deep-sea.svg',
  'assets/games/dragons-keep.svg',
  'assets/games/dream-garden.svg',
  'assets/games/fashion-frenzy.svg',
  'assets/games/goal-rush.svg',
  'assets/games/hollow-halls.svg',
  'assets/games/hoop-heroes.svg',
  'assets/games/neon-drift.svg',
  'assets/games/pixel-detectives.svg',
  'assets/games/skyforge.svg',
  'assets/games/starlight-farm.svg'
];

const scopeUrl = new URL('./', self.location.href);
const precacheUrls = STATIC_FILES.map((path) => new URL(path, scopeUrl).href);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(precacheUrls.map(async (url) => {
      try {
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (response && response.ok) await cache.put(url, response);
      } catch (error) {
        // A file that cannot be fetched now still loads from the network later.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.indexOf('flipplayd-offline-') === 0 && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

function shouldBypass(request, url) {
  if (request.method !== 'GET') return true;
  if (url.origin !== self.location.origin) return true;
  if (request.headers.has('range')) return true;
  if (url.pathname.indexOf('/assets/videos/') !== -1) return true;
  // Crawler files stay on the network: robots.txt, sitemap.xml and the IndexNow key file.
  const rel = url.pathname.indexOf(scopeUrl.pathname) === 0 ? url.pathname.slice(scopeUrl.pathname.length) : url.pathname.slice(1);
  if (rel === 'robots.txt' || rel === 'sitemap.xml' || /^[a-f0-9]{32}\.txt$/i.test(rel)) return true;
  return false;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (shouldBypass(request, url)) return;

  // Pages: try the network first, then use the cached page when offline.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        const wantsLanding = /\/landing\.html$/.test(url.pathname);
        const fallbackUrl = new URL(wantsLanding ? 'landing.html' : 'index.html', scopeUrl).href;
        const fallback = await cache.match(fallbackUrl);
        if (fallback) return fallback;
        return new Response('FlipPlayd is offline and this page is not cached yet.', {
          status: 503,
          statusText: 'Offline',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  // Static files: serve from cache first, then fill the cache from the network.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        const destination = request.destination;
        if (destination === 'image' || destination === 'font' || destination === 'style' ||
            destination === 'script' || destination === 'manifest') {
          cache.put(request, response.clone());
        }
      }
      return response;
    } catch (error) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
