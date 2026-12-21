/* ==========================================================================
   FlipPlayd — Landing Page Interactions
   No libraries, no network requests, no backend. Works from file://.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (selector, ctx) => (ctx || document).querySelector(selector);
  const $$ = (selector, ctx) => Array.from((ctx || document).querySelectorAll(selector));
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReduced = () => motionQuery.matches;

  /* ------------------------------------------------------------------------
     Content data
     ------------------------------------------------------------------------ */
  const GAME_DATA = {
    adventure: {
      title: 'Adventure Islands',
      genre: 'Adventure',
      players: '12.4K playing',
      image: 'assets/images/game-adventure.webp',
      alt: 'Adventure Islands key art: a block-style explorer overlooking floating green islands and a small airship.',
      long: 'Climb crystal peaks, cross rope bridges and uncover the secrets of a world that never stops floating. Built for curious explorers and the friends who join the ride.',
      tags: ['Co-op exploration', 'Floating worlds', 'Treasure hunts']
    },
    city: {
      title: 'City Life',
      genre: 'Social',
      players: '8.9K playing',
      image: 'assets/images/game-city.webp',
      alt: 'City Life key art: a bright block-style city plaza at dusk with a cafe, Ferris wheel and friendly characters.',
      long: 'Create a home that feels like you, decorate every corner, and bump into friends on streets that change with every season.',
      tags: ['Life sim', 'Player homes', 'Social hangouts']
    },
    tower: {
      title: 'Tower Rush',
      genre: 'Arcade',
      players: '21.7K playing',
      image: 'assets/images/game-tower.webp',
      alt: 'Tower Rush key art: a spiraling tower of colorful platforms rising through clouds with tiny block-style climbers.',
      long: 'Every floor is a new test of timing. Dodge swinging beams, bounce off pads and race your friends to the top — then watch them try.',
      tags: ['Obstacle courses', 'Party chaos', 'Speed runs']
    },
    speed: {
      title: 'Speed Legends',
      genre: 'Racing',
      players: '16.2K playing',
      image: 'assets/images/game-speed.webp',
      alt: 'Speed Legends key art: a lime-and-magenta block-style kart drifting along a coastal track at sunset.',
      long: 'Pick a kart, tune its style and tear along sunset tracks where every shortcut is worth the risk.',
      tags: ['Arcade racing', 'Time trials', 'Custom karts']
    },
    build: {
      title: 'Build & Explore',
      genre: 'Creative',
      players: '9.6K playing',
      image: 'assets/images/game-build.webp',
      alt: 'Build and Explore key art: a block-style builder holding a blueprint below a floating treehouse citadel.',
      long: 'Start with a patch of sky and finish with a kingdom. Stack, sculpt and share places that other players can explore.',
      tags: ['Sandbox building', 'Share worlds', 'Creative tools']
    },
    mystery: {
      title: 'Mystery Mansion',
      genre: 'Mystery',
      players: '5.3K playing',
      image: 'assets/images/game-mystery.webp',
      alt: 'Mystery Mansion key art: a crooked block-style mansion glowing at twilight with a friendly ghost in the window.',
      long: 'Every creaking door hides a clue. Team up, think sideways and piece together a mystery that changes each time you play.',
      tags: ['Co-op puzzles', 'Hidden clues', 'Spooky-cute']
    }
  };
  const GAME_KEYS = Object.keys(GAME_DATA);

  const CHARACTER_DATA = {
    nova: { name: 'Nova', caption: 'the Street Explorer. Lime puffer, star visor, cargo utility.' },
    milo: { name: 'Milo', caption: 'the Cozy Maker. Orange overalls, goggles, tool belt.' },
    kiko: { name: 'Kiko', caption: 'the Neon Racer. Cyan race suit, twin buns, cat-ear helmet.' },
    zuri: { name: 'Zuri', caption: 'the Star Cartographer. Teal cape, amber lenses, galaxy pack.' }
  };

  const INFO_CONTENT = {
    about: {
      eyebrow: 'ABOUT FLIPPLAYD',
      title: 'Play, create and connect — all in one place.',
      body: [
        'FlipPlayd is an original user-generated gaming platform in development. The idea is simple: make it easy to discover great games, build your own worlds, and play with friends.',
        'This site is the first public look at FlipPlayd. It introduces the planned platform, our visual world and a set of concept games. The FlipPlayd web app can be installed from this site today. FlipPlayd Studio, store apps and player accounts are features we are building — not services you can use yet.'
      ],
      note: '<strong>Pre-launch showcase.</strong> Game titles and player counts are demonstration entries and may change.'
    },
    support: {
      eyebrow: 'SUPPORT',
      title: 'Support opens with the first release.',
      body: [
        'FlipPlayd does not offer live accounts or online gameplay yet, and no support desk is running at this time. Here is what you can expect from this preview site:'
      ],
      list: [
        '<strong>Trailer and sound:</strong> the official trailer is stored inside this site and plays offline.',
        '<strong>Favorites:</strong> saved only in this browser on this device.',
        '<strong>Install the app:</strong> FlipPlayd can be installed from your browser and works offline. FlipPlayd Studio and store apps are still in development.'
      ],
      note: 'Support contact details will be published here before accounts go live.'
    },
    privacy: {
      eyebrow: 'PRIVACY',
      title: 'Your data stays on this device.',
      body: [
        'This preview site does not collect personal information, use analytics, or send data to a server. It is a static site that runs fully in your browser, including when you open index.html directly from your computer.'
      ],
      list: [
        'No cookies or tracking scripts are used.',
        'No account details are requested or stored.',
        'Game favorites are kept in your browser\'s local storage on this device only. Clear your browser data to remove them.'
      ],
      note: 'When FlipPlayd accounts launch, a full privacy policy will be published before any sign-up opens.'
    },
    terms: {
      eyebrow: 'TERMS',
      title: 'Preview site terms.',
      body: [
        'This website is a pre-launch concept showcase for FlipPlayd. By browsing it, you agree that all content is provided for information and demonstration only.'
      ],
      list: [
        'Game titles, artwork, player counts and descriptions are demonstration entries, not live products.',
        'FlipPlayd Studio and player accounts are planned features marked Coming Soon. The FlipPlayd web app can be installed from this site; separate Windows, iPad, iPhone and Chromebook apps are still in development.',
        'No purchases or online services are offered through this site. Installing the web app stores its files in your browser so it can open offline.',
        'FlipPlayd names, logos and original artwork belong to FlipPlayd and may not be reused without permission.'
      ],
      note: 'Details may change as FlipPlayd develops.'
    }
  };

  /* ------------------------------------------------------------------------
     Smooth scrolling helpers
     ------------------------------------------------------------------------ */
  function scrollToId(id) {
    const clean = String(id || '').replace(/^#/, '');
    const el = document.getElementById(clean);
    if (!el) return;
    if (clean === 'home' || clean === 'main') {
      window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' });
      return;
    }
    const offset = window.innerWidth <= 980 ? 78 : 88;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: prefersReduced() ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------------------
     Header, mobile menu and scroll spy
     ------------------------------------------------------------------------ */
  const header = $('#site-header');
  const menuToggle = $('#menu-toggle');
  const mobileMenu = $('#mobile-menu');

  function updateHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    document.body.classList.toggle('menu-open', open);
    menuToggle.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      setMenu(!document.body.classList.contains('menu-open'));
    });
  }

  const navLinks = $$('.desktop-nav .nav-link');
  const scrollSpyIds = ['games', 'discover', 'create', 'characters', 'community', 'download'];
  let spyTicking = false;

  function updateSpy() {
    if (!navLinks.length) return;
    const probe = window.scrollY + window.innerHeight * 0.38;
    let current = null;
    for (const id of scrollSpyIds) {
      const el = document.getElementById(id);
      if (el && probe >= el.offsetTop && probe < el.offsetTop + el.offsetHeight) {
        current = id;
        break;
      }
    }
    navLinks.forEach((link) => {
      const active = link.dataset.nav === current;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    spyTicking = false;
  }

  function onScroll() {
    updateHeader();
    if (!spyTicking) {
      spyTicking = true;
      window.requestAnimationFrame(updateSpy);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 980 && document.body.classList.contains('menu-open')) setMenu(false);
    onScroll();
  });

  // Internal anchor links: smooth scroll with header offset, close the menu first.
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const targetId = href.slice(1);
      if (!document.getElementById(targetId)) return;
      event.preventDefault();
      const wasMenuOpen = document.body.classList.contains('menu-open');
      if (wasMenuOpen) setMenu(false);
      window.setTimeout(() => scrollToId(targetId), wasMenuOpen ? 80 : 0);
    });
  });

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */
  const revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !prefersReduced()) {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* ------------------------------------------------------------------------
     Cinematic hero video
     ------------------------------------------------------------------------ */
  function initHeroVideo() {
    const video = $('#hero-video');
    const frame = $('#hero-frame');
    if (!video || !frame) return;

    const toggleBtn = $('#video-toggle');
    const muteBtn = $('#video-mute');
    const muteLabel = $('#video-mute-label');
    const bigPlay = $('#hero-bigplay');
    const progress = $('#video-progress');
    const fill = $('#video-progress-fill');
    const timeEl = $('#video-time');
    const FALLBACK_DURATION = 38;
    let seeking = false;

    const getDuration = () => {
      const d = video.duration;
      return Number.isFinite(d) && d > 0 ? d : FALLBACK_DURATION;
    };
    const formatTime = (seconds) => {
      const s = Math.max(0, Math.floor(seconds || 0));
      return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    };

    function syncPlayState() {
      const paused = video.paused || video.ended;
      frame.classList.toggle('is-paused', paused);
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-label', paused ? 'Play trailer' : 'Pause trailer');
        toggleBtn.title = paused ? 'Play trailer' : 'Pause trailer';
      }
      if (bigPlay) bigPlay.setAttribute('aria-label', paused ? 'Play trailer' : 'Pause trailer');
    }

    function syncMuteState() {
      frame.classList.toggle('is-muted', video.muted);
      if (muteBtn) {
        const label = video.muted ? 'Turn trailer sound on' : 'Turn trailer sound off';
        muteBtn.setAttribute('aria-label', label);
        muteBtn.title = label;
      }
      if (muteLabel) muteLabel.textContent = video.muted ? 'Sound off' : 'Sound on';
    }

    function syncProgress() {
      if (!progress || !fill || !timeEl) return;
      const duration = getDuration();
      const current = Math.min(Math.max(video.currentTime || 0, 0), duration);
      const pct = duration ? (current / duration) * 100 : 0;
      fill.style.width = pct.toFixed(2) + '%';
      progress.style.setProperty('--p', pct.toFixed(2) + '%');
      progress.setAttribute('aria-valuemin', '0');
      progress.setAttribute('aria-valuemax', String(Math.round(duration)));
      progress.setAttribute('aria-valuenow', String(Math.round(current)));
      progress.setAttribute('aria-valuetext', formatTime(current) + ' of ' + formatTime(duration));
      timeEl.textContent = formatTime(current) + ' / ' + formatTime(duration);
    }

    function attemptPlay() {
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => syncPlayState());
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (video.paused || video.ended) attemptPlay();
        else video.pause();
      });
    }
    if (bigPlay) bigPlay.addEventListener('click', attemptPlay);

    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        video.muted = !video.muted;
        syncMuteState();
      });
    }

    video.addEventListener('play', syncPlayState);
    video.addEventListener('pause', syncPlayState);
    video.addEventListener('volumechange', syncMuteState);
    video.addEventListener('timeupdate', () => {
      if (!seeking) syncProgress();
    });
    video.addEventListener('loadedmetadata', syncProgress);
    video.addEventListener('seeked', syncProgress);
    video.addEventListener('error', () => {
      frame.classList.add('is-paused');
      if (toggleBtn) toggleBtn.disabled = true;
      if (bigPlay) bigPlay.disabled = true;
    });

    // Progress bar: pointer dragging + keyboard seeking.
    if (progress) {
      const seekFromPointer = (event) => {
        const rect = progress.getBoundingClientRect();
        if (!rect.width) return;
        const pct = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        const duration = getDuration();
        try { video.currentTime = pct * duration; } catch (err) { /* media not ready */ }
        progress.style.setProperty('--p', (pct * 100).toFixed(2) + '%');
        if (fill) fill.style.width = (pct * 100).toFixed(2) + '%';
      };

      progress.addEventListener('pointerdown', (event) => {
        seeking = true;
        try { progress.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
        seekFromPointer(event);
      });
      progress.addEventListener('pointermove', (event) => {
        if (seeking) seekFromPointer(event);
      });
      const endSeek = (event) => {
        if (!seeking) return;
        seeking = false;
        try { progress.releasePointerCapture(event.pointerId); } catch (err) { /* ignore */ }
        syncProgress();
      };
      progress.addEventListener('pointerup', endSeek);
      progress.addEventListener('pointercancel', endSeek);

      progress.addEventListener('keydown', (event) => {
        const duration = getDuration();
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = (video.currentTime || 0) + 2;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = (video.currentTime || 0) - 2;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = Math.max(0, duration - 0.1);
        if (next === null) return;
        event.preventDefault();
        try { video.currentTime = Math.min(duration, Math.max(0, next)); } catch (err) { /* ignore */ }
        syncProgress();
      });
    }

    // Start muted so every browser allows autoplay. Sound is one click away.
    video.muted = true;
    video.volume = 0.9;
    syncMuteState();
    syncProgress();

    if (prefersReduced()) {
      video.pause();
      syncPlayState();
    } else {
      attemptPlay();
    }
  }
  initHeroVideo();

  /* ------------------------------------------------------------------------
     Favorites (local to this browser) + toast
     ------------------------------------------------------------------------ */
  const FAV_KEY = 'flipplayd:favorites:v1';
  let memoryFavorites = [];
  let favorites = [];

  function loadFavorites() {
    try {
      const raw = window.localStorage.getItem(FAV_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((key) => GAME_KEYS.includes(key)) : [];
    } catch (err) {
      return memoryFavorites.slice();
    }
  }
  function persistFavorites() {
    memoryFavorites = favorites.slice();
    try { window.localStorage.setItem(FAV_KEY, JSON.stringify(favorites)); } catch (err) { /* storage unavailable */ }
  }
  const isFavorite = (key) => favorites.includes(key);
  function toggleFavorite(key) {
    if (!GAME_DATA[key]) return false;
    favorites = isFavorite(key) ? favorites.filter((k) => k !== key) : favorites.concat(key);
    persistFavorites();
    return isFavorite(key);
  }
  favorites = loadFavorites();

  const toastEl = $('#toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
  }

  /* ------------------------------------------------------------------------
     Modal system
     ------------------------------------------------------------------------ */
  const modal = $('#modal');
  const modalDialog = modal ? $('.modal-dialog', modal) : null;
  const modalContent = $('#modal-content');
  let lastFocused = null;
  let activeGameKey = null;

  function getModalFocusable() {
    if (!modalDialog) return [];
    return $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', modalDialog)
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
  }

  function openModal(html, options) {
    if (!modal || !modalDialog || !modalContent) return;
    const opts = options || {};
    activeGameKey = opts.gameKey || null;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modalContent.innerHTML = html;
    modalDialog.classList.toggle('modal-wide', Boolean(opts.wide));
    modalDialog.scrollTop = 0;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    window.requestAnimationFrame(() => {
      const closeBtn = $('.modal-close', modalDialog);
      if (closeBtn) closeBtn.focus();
      else modalDialog.focus();
    });
  }

  function closeModal(restoreFocus) {
    if (!modal || modal.hidden) return;
    const shouldRestore = restoreFocus !== false;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (modalContent) modalContent.innerHTML = '';
    const previous = lastFocused;
    activeGameKey = null;
    lastFocused = null;
    if (shouldRestore && previous && document.contains(previous) && typeof previous.focus === 'function') {
      previous.focus({ preventScroll: true });
    }
  }

  if (modal) {
    modal.addEventListener('click', (event) => {
      const favoriteBtn = event.target.closest('[data-action="favorite"]');
      if (favoriteBtn) { handleFavoriteClick(favoriteBtn); return; }
      const gotoBtn = event.target.closest('[data-action="goto"]');
      if (gotoBtn) {
        const target = gotoBtn.dataset.target;
        closeModal(false);
        window.setTimeout(() => scrollToId(target), 60);
        return;
      }
      if (event.target.closest('[data-close-modal]')) closeModal();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (modal && !modal.hidden) { closeModal(); return; }
      if (document.body.classList.contains('menu-open')) {
        setMenu(false);
        if (menuToggle) menuToggle.focus();
      }
      return;
    }
    if (event.key === 'Tab' && modal && !modal.hidden && modalDialog) {
      const focusable = getModalFocusable();
      if (!focusable.length) { event.preventDefault(); modalDialog.focus(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!modalDialog.contains(active)) { event.preventDefault(); first.focus(); return; }
      if (event.shiftKey && (active === first || active === modalDialog)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
    }
  });

  /* ------------------------------------------------------------------------
     Featured games: concept modals, filters and favorites
     ------------------------------------------------------------------------ */
  function gameModalHTML(key) {
    const g = GAME_DATA[key];
    const saved = isFavorite(key);
    return `
      <div class="modal-game-media">
        <img src="${g.image}" alt="${g.alt}" width="1000" height="667">
        <div class="modal-game-badges">
          <span>${g.genre}</span>
          <span><i class="live-dot" aria-hidden="true"></i>${g.players}</span>
          <span>Demo count</span>
        </div>
      </div>
      <p class="modal-eyebrow">CONCEPT PREVIEW · DEMO ENTRY</p>
      <h2 class="modal-title" id="modal-title">${g.title}</h2>
      <p class="modal-text">${g.long}</p>
      <div class="modal-tags">${g.tags.map((tag) => `<span>${tag}</span>`).join('')}</div>
      <div class="modal-note">
        <svg class="icon" aria-hidden="true"><use href="#i-info"/></svg>
        <span><strong>Not playable yet.</strong> ${g.title} is a demonstration entry for the FlipPlayd concept. Live online play is planned for launch.</span>
      </div>
      <div class="modal-actions">
        <button class="btn btn-volt${saved ? ' is-saved' : ''}" type="button" data-action="favorite" aria-pressed="${saved}">
          <svg class="icon" aria-hidden="true"><use href="#${saved ? 'i-bookmark-fill' : 'i-bookmark'}"/></svg>
          <span>${saved ? 'Saved to favorites' : 'Save to favorites'}</span>
        </button>
        <button class="btn btn-ghost" type="button" data-action="goto" data-target="games">Explore all worlds <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></button>
      </div>
      <p class="modal-footnote">Favorites are stored only in this browser on this device.</p>
    `;
  }

  function openGameModal(key) {
    if (!GAME_DATA[key]) return;
    openModal(gameModalHTML(key), { gameKey: key });
  }

  function handleFavoriteClick(btn) {
    if (!activeGameKey || !GAME_DATA[activeGameKey]) return;
    const saved = toggleFavorite(activeGameKey);
    btn.classList.toggle('is-saved', saved);
    btn.setAttribute('aria-pressed', String(saved));
    btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#' + (saved ? 'i-bookmark-fill' : 'i-bookmark') + '"/></svg><span>' + (saved ? 'Saved to favorites' : 'Save to favorites') + '</span>';
    const title = GAME_DATA[activeGameKey].title;
    showToast(saved ? title + ' saved to favorites on this device.' : title + ' removed from favorites.');
  }

  const gamesGrid = $('#games-grid');
  const filterChips = $$('.filter-chip');
  const gameCards = $$('.game-card');
  const gamesCount = $('#games-count');
  const FILTER_LABELS = { adventure: 'Adventure', social: 'Social', arcade: 'Arcade', racing: 'Racing', creative: 'Creative', mystery: 'Mystery' };

  function applyFilter(filter) {
    const activeFilter = filter || 'all';
    let shown = 0;
    gameCards.forEach((card) => {
      const match = activeFilter === 'all' || card.dataset.genre === activeFilter;
      card.hidden = !match;
      if (!match) return;
      shown += 1;
      card.classList.add('is-visible');
      if (!prefersReduced() && typeof card.animate === 'function') {
        card.animate(
          [{ opacity: 0, transform: 'translateY(14px) scale(0.985)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }],
          { duration: 380, easing: 'cubic-bezier(0.22, 0.8, 0.26, 1)' }
        );
      }
    });
    filterChips.forEach((chip) => {
      const active = (chip.dataset.filter || 'all') === activeFilter;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
    if (gamesCount) {
      if (activeFilter === 'all') {
        gamesCount.textContent = 'Showing all ' + gameCards.length + ' worlds';
      } else {
        const label = FILTER_LABELS[activeFilter] || activeFilter;
        gamesCount.textContent = 'Showing ' + shown + ' ' + label + ' world' + (shown === 1 ? '' : 's');
      }
    }
  }

  if (gamesGrid) {
    gamesGrid.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-game]');
      if (!trigger) return;
      openGameModal(trigger.dataset.game);
    });
  }
  filterChips.forEach((chip) => chip.addEventListener('click', () => applyFilter(chip.dataset.filter || 'all')));

  const surpriseBtn = $('#surprise-btn');
  let lastSurprise = null;
  if (surpriseBtn) {
    surpriseBtn.addEventListener('click', () => {
      const pool = GAME_KEYS.filter((key) => key !== lastSurprise);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      lastSurprise = pick;
      openGameModal(pick);
    });
  }

  /* ------------------------------------------------------------------------
     Info, account and Studio modals
     ------------------------------------------------------------------------ */
  function openInfoModal(key) {
    const info = INFO_CONTENT[key];
    if (!info) return;
    const body = info.body.map((paragraph) => `<p class="modal-text">${paragraph}</p>`).join('');
    const list = info.list
      ? `<ul class="modal-list">${info.list.map((item) => `<li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span>${item}</span></li>`).join('')}</ul>`
      : '';
    const note = info.note
      ? `<div class="modal-note"><svg class="icon" aria-hidden="true"><use href="#i-info"/></svg><span>${info.note}</span></div>`
      : '';
    openModal(`
      <p class="modal-eyebrow">${info.eyebrow}</p>
      <h2 class="modal-title" id="modal-title">${info.title}</h2>
      ${body}${list}${note}
      <div class="modal-actions"><button class="btn btn-volt" type="button" data-close-modal>Back to FlipPlayd</button></div>
    `);
  }
  $$('[data-info]').forEach((btn) => btn.addEventListener('click', () => openInfoModal(btn.dataset.info)));

  function openAuthModal(type) {
    const isLogin = type === 'login';
    const action = isLogin ? 'Log in' : 'Sign up';
    const title = isLogin ? 'Log in opens at launch.' : 'Sign up opens at launch.';
    const intro = isLogin
      ? 'Player accounts are not live yet, so there is nothing to log in to right now.'
      : 'Player accounts are not live yet, so no sign-up details are being collected.';
    openModal(`
      <div class="modal-auth-visual" aria-hidden="true"><svg><use href="#logo-mark"/></svg></div>
      <p class="modal-eyebrow">ACCOUNTS · COMING SOON</p>
      <h2 class="modal-title" id="modal-title">${title}</h2>
      <p class="modal-text">${intro} When accounts arrive, one FlipPlayd profile will keep your worlds, characters and friends together.</p>
      <div class="modal-pass" aria-hidden="true"><span>${action}</span><b>Coming Soon</b></div>
      <ul class="modal-list">
        <li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span>Save favorite worlds to your profile.</span></li>
        <li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span>Carry your characters and creations across devices.</span></li>
        <li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span>Add friends and join parties in one tap.</span></li>
      </ul>
      <div class="modal-note">
        <svg class="icon" aria-hidden="true"><use href="#i-info"/></svg>
        <span><strong>Nothing was submitted.</strong> Accounts are a planned feature. No email, password or personal details are requested on this preview site.</span>
      </div>
      <div class="modal-actions">
        <button class="btn btn-volt" type="button" data-action="goto" data-target="games">Explore featured worlds <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></button>
        <button class="btn btn-ghost" type="button" data-action="goto" data-target="download">See launch platforms</button>
      </div>
    `);
  }
  $$('[data-auth]').forEach((btn) => btn.addEventListener('click', () => {
    if (document.body.classList.contains('menu-open')) setMenu(false);
    openAuthModal(btn.dataset.auth);
  }));

  function openInstallHelpModal(options) {
    const installed = Boolean(options && options.installed);
    const pwa = window.FlipPlaydPWA;
    const info = (pwa && typeof pwa.instructions === 'function') ? pwa.instructions() : {
      label: 'your device',
      steps: ['Open your browser menu and choose Install app or Add to Home screen.'],
      note: 'Install works best in Chrome, Edge or Safari.'
    };
    const steps = info.steps.map((step) => `<li>${step}</li>`).join('');
    openModal(`
      <div class="modal-download-visual" aria-hidden="true"><img src="assets/icons/app-icon.svg" alt="" width="84" height="84"></div>
      <p class="modal-eyebrow">${installed ? 'FLIPPLAYD APP · INSTALLED' : 'INSTALL THE APP'}</p>
      <h2 class="modal-title" id="modal-title">${installed ? 'FlipPlayd is already installed.' : 'Add FlipPlayd to your device.'}</h2>
      <p class="modal-text">${installed
        ? 'Open FlipPlayd from your home screen, desktop or app list. It opens like an app and works offline.'
        : `Your browser did not open the install prompt. Follow these steps to install FlipPlayd on <strong>${info.label}</strong>:`}</p>
      ${installed ? '' : `<ol class="modal-steps">${steps}</ol>`}
      <div class="modal-note">
        <svg class="icon" aria-hidden="true"><use href="#i-info"/></svg>
        <span>${installed
          ? '<strong>Works offline.</strong> Your demo favorites, drafts and settings stay in this browser.'
          : `<strong>Good to know.</strong> ${info.note}`}</span>
      </div>
      <div class="modal-actions">
        <a class="btn btn-volt" href="index.html#/home">Open FlipPlayd <svg class="icon" aria-hidden="true"><use href="#i-arrow-up-right"/></svg></a>
        <button class="btn btn-ghost" type="button" data-close-modal>Back to the page</button>
      </div>
    `);
  }

  async function handleDownloadClick() {
    if (document.body.classList.contains('menu-open')) setMenu(false);
    const pwa = window.FlipPlaydPWA;
    if (!pwa) { openInstallHelpModal(); return; }
    if (pwa.state().installed) { openInstallHelpModal({ installed: true }); return; }
    const result = await pwa.prompt();
    if (result.outcome === 'accepted') {
      showToast('FlipPlayd is installed. Open it from your home screen, desktop or app list.');
      return;
    }
    if (result.outcome === 'dismissed') {
      showToast('Install cancelled. You can install FlipPlayd at any time.');
      return;
    }
    openInstallHelpModal();
  }
  $$('[data-download-app]').forEach((btn) => btn.addEventListener('click', handleDownloadClick));

  function openStudioModal() {
    openModal(`
      <div class="modal-auth-visual" aria-hidden="true"><svg><use href="#logo-mark"/></svg></div>
      <p class="modal-eyebrow">FLIPPLAYD STUDIO · PLANNED FEATURE</p>
      <h2 class="modal-title" id="modal-title">Your imagination has no limits.</h2>
      <p class="modal-text">FlipPlayd Studio is the planned creation suite for building 3D games and interactive worlds — no advanced coding needed. The editor on this page is an interactive concept preview, not a released product.</p>
      <ul class="modal-list">
        <li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span><strong>Terrain and world tools</strong> — shape islands, paths, water and skies.</span></li>
        <li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span><strong>Block logic</strong> — connect switches, pickups, doors and quests without code.</span></li>
        <li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span><strong>Instant playtests</strong> — jump into your world in one click and invite friends.</span></li>
        <li><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span><strong>Publishing</strong> — share your creations with the FlipPlayd community.</span></li>
      </ul>
      <div class="modal-note">
        <svg class="icon" aria-hidden="true"><use href="#i-info"/></svg>
        <span><strong>Planned feature.</strong> FlipPlayd Studio is not available yet. The preview on this page is for illustration only.</span>
      </div>
      <div class="modal-actions">
        <button class="btn btn-volt" type="button" data-action="goto" data-target="characters">Meet the characters <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></button>
        <button class="btn btn-ghost" type="button" data-close-modal>Back to the page</button>
      </div>
    `, { wide: true });
  }
  const studioOpenBtn = $('#studio-open-btn');
  if (studioOpenBtn) studioOpenBtn.addEventListener('click', openStudioModal);

  /* ------------------------------------------------------------------------
     FlipPlayd Studio concept editor
     ------------------------------------------------------------------------ */
  function initEditor() {
    const editor = $('#editor');
    if (!editor) return;

    const tools = $$('.tool-btn', editor);
    const hint = $('#editor-hint', editor);
    const hintText = hint ? $('span', hint) : null;
    const hintUse = hint ? $('use', hint) : null;
    const toolLabel = $('#editor-tool-label', editor);

    const TOOL_INFO = {
      select: { label: 'Select', hint: 'Select tool — click any object in the scene' },
      move: { label: 'Move', hint: 'Move tool — drag the arrows to reposition blocks' },
      rotate: { label: 'Rotate', hint: 'Rotate tool — turn blocks in 15° snaps' },
      scale: { label: 'Scale', hint: 'Scale tool — drag a handle to resize blocks' },
      terrain: { label: 'Terrain', hint: 'Terrain tool — sculpt hills, paths and water' },
      block: { label: 'Block', hint: 'Block tool — drop new blocks into the world' },
      logic: { label: 'Logic', hint: 'Logic tool — connect switches, pickups and triggers' }
    };

    function setHint(text, iconId) {
      if (hintText) hintText.textContent = text;
      if (hintUse && iconId) hintUse.setAttribute('href', '#i-' + iconId);
    }

    tools.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.tool;
        const info = TOOL_INFO[key];
        if (!info) return;
        tools.forEach((other) => {
          const active = other === btn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        if (toolLabel) toolLabel.textContent = info.label;
        setHint(info.hint, key);
      });
    });

    // Inspector tabs
    const tabs = $$('.inspector-tab', editor);
    const panels = $$('.inspector-panel', editor);
    function selectTab(tab) {
      const key = tab.dataset.tab;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      panels.forEach((panel) => { panel.hidden = panel.dataset.panel !== key; });
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(tab));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        let nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else nextIndex = tabs.length - 1;
        selectTab(tabs[nextIndex]);
        tabs[nextIndex].focus();
      });
    });

    // Material swatches recolour the selection in the viewport
    const swatches = $$('.mat-swatch', editor);
    const materialNote = $('#material-note', editor);
    swatches.forEach((swatch) => {
      swatch.addEventListener('click', () => {
        swatches.forEach((other) => {
          const active = other === swatch;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        editor.style.setProperty('--sel', swatch.dataset.color || '#C8FF4D');
        const name = swatch.dataset.name || 'Custom material';
        if (materialNote) materialNote.textContent = 'Previewing: ' + name;
        setHint('Material applied — ' + name + ' on Treehouse_Fortress_04', 'cube');
      });
    });

    // Logic switches
    const switches = $$('.switch', editor);
    const logicNote = $('#logic-note', editor);
    function updateLogicState(announce) {
      const active = switches.filter((s) => s.getAttribute('aria-checked') === 'true');
      if (logicNote) logicNote.textContent = active.length + ' of ' + switches.length + ' logic blocks active';
      if (announce) {
        const names = active.map((s) => s.dataset.switch || 'Logic').join(', ');
        setHint('Logic preview — ' + (names || 'no blocks') + ' active', 'bolt');
      }
    }
    switches.forEach((sw) => {
      sw.addEventListener('click', () => {
        const on = sw.getAttribute('aria-checked') !== 'true';
        sw.setAttribute('aria-checked', String(on));
        sw.classList.toggle('is-on', on);
        updateLogicState(true);
      });
    });
  }
  initEditor();

  /* ------------------------------------------------------------------------
     Character customization showcase
     ------------------------------------------------------------------------ */
  function initCharacters() {
    const charCards = $$('.char-card');
    const vibeChips = $$('.vibe-chip');
    const charCaption = $('#char-caption');
    const charTrack = $('#characters-track');
    const railPrev = $('#rail-prev');
    const railNext = $('#rail-next');
    if (!charCards.length) return;

    function selectCharacter(id, options) {
      const data = CHARACTER_DATA[id];
      if (!data) return;
      charCards.forEach((card) => {
        const active = card.dataset.char === id;
        card.classList.toggle('is-selected', active);
        card.setAttribute('aria-pressed', String(active));
      });
      vibeChips.forEach((chip) => {
        const active = chip.dataset.char === id;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', String(active));
      });
      if (charCaption) charCaption.innerHTML = 'Selected: <strong>' + data.name + '</strong> — ' + data.caption;

      if (options && options.revealInRail && charTrack && window.matchMedia('(max-width: 640px)').matches) {
        const card = charCards.find((c) => c.dataset.char === id);
        if (card) {
          const trackRect = charTrack.getBoundingClientRect();
          const cardRect = card.getBoundingClientRect();
          const delta = (cardRect.left + cardRect.width / 2) - (trackRect.left + trackRect.width / 2);
          charTrack.scrollTo({ left: charTrack.scrollLeft + delta, behavior: prefersReduced() ? 'auto' : 'smooth' });
        }
      }
    }

    charCards.forEach((card) => card.addEventListener('click', () => selectCharacter(card.dataset.char)));
    vibeChips.forEach((chip) => chip.addEventListener('click', () => selectCharacter(chip.dataset.char, { revealInRail: true })));

    function updateRailButtons() {
      if (!charTrack) return;
      const max = charTrack.scrollWidth - charTrack.clientWidth;
      if (railPrev) railPrev.disabled = charTrack.scrollLeft <= 8 || max <= 8;
      if (railNext) railNext.disabled = charTrack.scrollLeft >= max - 8 || max <= 8;
    }

    function scrollRail(direction) {
      if (!charTrack) return;
      const card = charTrack.querySelector('.char-card');
      const step = card ? card.getBoundingClientRect().width + 14 : charTrack.clientWidth * 0.8;
      charTrack.scrollBy({ left: direction * step, behavior: prefersReduced() ? 'auto' : 'smooth' });
    }

    if (railPrev) railPrev.addEventListener('click', () => scrollRail(-1));
    if (railNext) railNext.addEventListener('click', () => scrollRail(1));
    if (charTrack) {
      let railRaf = null;
      charTrack.addEventListener('scroll', () => {
        if (railRaf) return;
        railRaf = window.requestAnimationFrame(() => {
          railRaf = null;
          updateRailButtons();
        });
      }, { passive: true });
      updateRailButtons();
    }
    window.addEventListener('resize', updateRailButtons);
  }
  initCharacters();

  /* ------------------------------------------------------------------------
     Initial state
     ------------------------------------------------------------------------ */
  updateHeader();
  updateSpy();
  window.addEventListener('load', () => {
    updateHeader();
    updateSpy();
  });
})();
