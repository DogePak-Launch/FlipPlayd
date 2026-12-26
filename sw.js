/* FlipPlayd — service worker.
   Caches the site shell so the landing page and the web app open offline.
   Only FlipPlayd's own cache is touched. Videos are never cached. */

const CACHE_NAME = 'flipplayd-offline-v60';

const STATIC_FILES = [
  'index.html',
  'landing.html',
  'offline.html',
  'manifest.webmanifest',

  'landing.css?v=20261223b',

  'css/app-base.css?v=20261226f',
  'css/app-shell.css?v=20261226f',
  'css/app-components.css?v=20261226f',
  'css/app-pages.css?v=20261226f',
  'css/placeholder.css?v=20261226f',

  'sw.js',
  'js/pwa.js',
  'js/landing.js',

  'js/app/main.js',
  'js/app/views/command-palette.js',
  'js/app/views/recap.js',
  'js/app/views/custom-collections.js',
  'js/app/views/backup.js',
  'js/app/views/collection-progress.js',
  'js/app/views/compare.js',
  'js/app/views/game-tags.js',
  'js/app/views/game-your-history.js',
  'js/app/views/discover-new-for-you.js',
  'js/app/views/home-friends-played.js',
  'js/app/views/pinned-games.js',
  'js/app/views/game-card.js',
  'js/app/views/game-notes.js',
  'js/app/views/notes.js',
  'js/app/views/profile-card.js',
  'js/app/views/game-tabs.js',
  'js/app/views/history.js',
  'js/app/views/jump-back-in.js',
  'js/app/views/coin-log.js',
  'js/app/views/search-mine.js',
  'js/app/views/offline-banner.js',
  'js/app/views/offline.js',
  'js/app/views/discover-follow-tags.js',
  'js/app/views/discover-recent-tags.js',
  'js/app/views/home-your-data.js',
  'js/app/views/collection-print.js',
  'js/app/views/friends-follow.js',
  'js/app/views/weekly-challenges.js',
  'js/app/views/game-requests.js',
  'js/app/views/my-reviews.js',
  'js/app/views/continue-playing.js',
  'js/app/views/players-also-liked.js',
  'js/app/theme-accent.js',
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
  'js/app/views/genre-picker.js',
  'js/app/views/daily-spin.js',
  'js/app/views/badge-showcase.js',
  'js/app/views/game-how-to-play.js',
  'js/app/views/discover.js',
  'js/app/views/discover-filters.js',
  'js/app/views/game-rating.js',
  'js/app/views/game-review.js',
  'js/app/views/game-screenshots.js',
  'js/app/views/game.js',
  'js/app/views/home.js',
  'js/app/views/all-games.js',
  'js/app/views/genre-page.js',
  'js/app/views/home-daily-goal.js',
  'js/app/views/leaderboards.js',
  'js/app/views/game-tips.js',
  'js/app/views/game-collections.js',
  'js/app/views/profile-name.js',
  'js/app/views/whats-new.js',
  'js/app/views/pulse.js',
  'js/app/views/genre-spotlight.js',
  'js/app/views/play-queue.js',
  'js/app/views/queue.js',
  'js/app/views/discover-because.js',
  'js/app/views/badge-engine.js',
  'js/app/views/game-status.js',
  'js/app/views/your-week.js',
  'js/app/views/home-behavior.js',
  'js/app/views/home-most-played.js',
  'js/app/views/home-rows.js',
  'js/app/views/home-followed-tags.js',
  'js/app/views/home-customize.js',
  'js/app/views/home-weekly-quest.js',
  'js/app/views/following.js',
  'js/app/views/game-reviews-panel.js',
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
  'js/app/views/library.js',
  'js/app/views/notfound.js',
  'js/app/views/game-scoreboard.js',
  'js/app/views/home-because.js',
  'js/app/views/discover-best.js',
  'js/app/views/profile-upgrade.js',
  'js/app/views/settings-sound.js',
  'js/app/views/settings-reset.js',
  'js/app/views/mobile-nav.js',
  'js/app/views/profile.js',
  'js/app/views/settings.js',
  'js/app/views/social.js',
  'js/app/views/notifications-local.js',
  'js/app/views/playtime.js',
  'js/app/views/achievements.js',
  'js/app/views/tour.js',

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

/* A new sw.js takes over at once. The page asks for this so the new release shows
   on the next reload, without clearing the browser cache by hand. */
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting' || (event.data && event.data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
  }
});

function shouldBypass(request, url) {
  if (request.method !== 'GET') return true;
  if (url.origin !== self.location.origin) return true;
  if (request.headers.has('range')) return true;
  if (url.pathname.indexOf('/assets/videos/') !== -1) return true;
  const rel = url.pathname.indexOf(scopeUrl.pathname) === 0 ? url.pathname.slice(scopeUrl.pathname.length) : url.pathname.slice(1);
  // Files that change with each release stay on the network: the HTML pages, the service worker and the boot script.
  // This stops an old browser cache from holding an old page or an old service worker.
  if (request.mode === 'navigate') return true;
  const bootPath = new URL('js/pwa.js', scopeUrl).pathname;
  if (rel === 'sw.js' || url.pathname === bootPath) return true;
  // Crawler files stay on the network: robots.txt, sitemap.xml and the IndexNow key file.
  if (rel === 'robots.txt' || rel === 'sitemap.xml' || /^[a-f0-9]{32}\.txt$/i.test(rel)) return true;
  return false;
}

async function offlineFallback(request) {
  const cache = await caches.open(CACHE_NAME);
  const offlinePage = await cache.match(new URL('offline.html', scopeUrl).href);
  if (offlinePage && request.mode === 'navigate') return offlinePage;
  const shell = await cache.match(new URL('index.html', scopeUrl).href);
  if (shell && request.mode === 'navigate') return shell;
  return new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (shouldBypass(request, url)) {
    /* Navigations normally go straight to the network. When the network is down,
       the cached offline page answers instead, so a failed page load has a page. */
    if (request.mode === 'navigate' && url.origin === self.location.origin) {
      event.respondWith((async () => {
        try {
          return await fetch(request);
        } catch (error) {
          try { return await offlineFallback(request); } catch (err) { return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } }); }
        }
      })());
    }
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
      try { return await offlineFallback(request); } catch (err) { return new Response('', { status: 504, statusText: 'Offline' }); }
    }
  })());
});
