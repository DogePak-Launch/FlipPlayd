// FlipPlayd — homepage view.

import {
  icon, esc, getGame, getCreator, getPerson, avatarHTML, railHTML, sectionHead, gameGrid, compact, fmtInt, starsHTML, demoTag,
} from '../ui.js';
import {
  GAMES, GAME_MAP, HIDDEN_GEM_IDS, ORIGINAL_IDS, COLLECTIONS, GENRES, FEATURED_GAME_IDS,
} from '../data/games.js';
import { CREATORS } from '../data/social.js';
import { creatorCardHTML, collectionCardHTML } from '../components.js';

function recommendedGames(state) {
  const favGenres = new Set(state.favorites.map((id) => GAME_MAP[id] && GAME_MAP[id].genre).filter(Boolean));
  const favCreators = new Set(state.favorites.map((id) => GAME_MAP[id] && GAME_MAP[id].creatorId).filter(Boolean));
  return GAMES.map((game) => {
    let score = (game.rating || 0) + Math.log10((game.players || 1) + 1) * 0.3;
    if (favGenres.has(game.genre)) score += 5;
    if (favCreators.has(game.creatorId)) score += 4;
    if (game.hiddenGem) score += 1.4;
    if (game.isNew) score += 1.1;
    return { game, score };
  }).sort((a, b) => b.score - a.score).slice(0, 7).map((entry) => entry.game);
}

function heroSlides(state) {
  return FEATURED_GAME_IDS.map((id) => getGame(id)).filter(Boolean);
}

function heroHTML(state) {
  const slides = heroSlides(state);
  return `
  <h1 class="sr-only">FlipPlayd — discover, play and create original experiences</h1>
  <section class="hero-carousel" id="home-hero" aria-roledescription="carousel" aria-label="Featured experiences">
    <div class="hero-slides">
      ${slides.map((game, index) => {
    const creator = getCreator(game.creatorId, state);
    const genre = (GENRES.find((g) => g.slug === game.genre) || {}).label || game.genre;
    const bg = game.heroImage || game.banner || game.image;
    return `
        <article class="hero-slide${index === 0 ? ' is-active' : ''}" data-slide="${index}" aria-hidden="${index === 0 ? 'false' : 'true'}" aria-label="${index + 1} of ${slides.length}: ${esc(game.title)}">
          <img class="hero-slide-bg" src="${esc(bg)}" alt="" ${index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
          <span class="hero-scrim" aria-hidden="true"></span>
          <div class="hero-content">
            <div class="hero-flags">
              <span class="hero-flag">${icon('sparkles')} Featured experience</span>
              ${game.isNew ? '<span class="badge badge-new">New this week</span>' : ''}
              ${game.isOriginal && ORIGINAL_IDS.includes(game.id) ? '<span class="badge badge-original">FlipPlayd Original</span>' : ''}
              ${demoTag()}
            </div>
            <h2 class="hero-title">${esc(game.title)}</h2>
            <p class="hero-tagline">${esc(game.heroCopy || game.tagline)}</p>
            <div class="hero-meta">
              <a class="hero-creator" href="#/creators/${esc(game.creatorId)}">
                ${avatarHTML(creator, 'sm')}
                <span><small>Created by</small><strong>${esc(creator ? creator.name : 'FlipPlayd Creator')} ${creator && creator.verified ? `<span class="verified">${icon('check')}</span>` : ''}</strong></span>
              </a>
              <span class="hero-meta-sep" aria-hidden="true"></span>
              <span class="hero-stat">${icon('star-fill')} <strong>${game.rating != null ? game.rating.toFixed(1) : 'New'}</strong> ${game.rating != null ? `<small>(${compact(game.ratingsCount)})</small>` : ''}</span>
              <span class="hero-stat"><i class="dot dot-online"></i> <strong>${compact(game.players)}</strong> <small>playing · demo</small></span>
              <span class="hero-stat hero-stat--genre">${icon('gamepad')} ${esc(genre)}</span>
            </div>
            <div class="hero-actions">
              <button class="btn btn-primary btn-xl" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')} <span>Play now</span></button>
              <a class="btn btn-hero-ghost btn-xl" href="#/game/${esc(game.id)}">View details ${icon('arrow-right')}</a>
            </div>
          </div>
        </article>`;
  }).join('')}
    </div>
    <div class="hero-controls">
      <div class="hero-dots" role="tablist" aria-label="Featured experiences">
        ${slides.map((game, index) => `<button class="hero-dot${index === 0 ? ' is-active' : ''}" type="button" role="tab" data-hero-dot="${index}" aria-selected="${index === 0}" aria-label="${esc(game.title)}" tabindex="${index === 0 ? '0' : '-1'}"></button>`).join('')}
      </div>
      <div class="hero-pager" aria-hidden="true"><strong id="hero-current">01</strong><span>/</span><span>${String(slides.length).padStart(2, '0')}</span></div>
      <div class="hero-control-btns">
        <button class="hero-ctrl" type="button" id="hero-pause" aria-label="Pause featured rotation" aria-pressed="false" title="Pause featured rotation">${icon('pause')}</button>
        <button class="hero-ctrl" type="button" id="hero-prev" aria-label="Previous featured experience">${icon('chevron-left')}</button>
        <button class="hero-ctrl" type="button" id="hero-next" aria-label="Next featured experience">${icon('chevron-right')}</button>
      </div>
    </div>
  </section>`;
}

function emptyRailHTML(title, text, href, cta, iconName) {
  return `
  <div class="rail-empty">
    <span class="rail-empty-icon">${icon(iconName || 'compass')}</span>
    <div><strong>${esc(title)}</strong><p>${esc(text)}</p></div>
    <a class="btn btn-primary btn-sm" href="${href}">${esc(cta)} ${icon('arrow-right')}</a>
  </div>`;
}

export function homeView() {
  const state = arguments[0] ? arguments[0].state : null;
  const s = state;
  const continueEntries = s.library.slice().sort((a, b) => new Date(b.lastPlayed) - new Date(a.lastPlayed)).filter((e) => GAME_MAP[e.gameId]);
  const continueGames = continueEntries.map((e) => GAME_MAP[e.gameId]);
  const progressById = Object.fromEntries(continueEntries.map((e) => [e.gameId, e.progress]));
  const recommended = recommendedGames(s);
  const popular = GAMES.slice().sort((a, b) => b.players - a.players).slice(0, 8);
  const recent = GAMES.slice().sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate)).slice(0, 8);
  const hiddenGems = HIDDEN_GEM_IDS.map((id) => GAME_MAP[id]).filter(Boolean);
  const fresh = GAMES.filter((g) => g.isNew).sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate));
  const originals = ORIGINAL_IDS.map((id) => GAME_MAP[id]).filter(Boolean);
  const featuredCreators = CREATORS.filter((c) => c.featured);
  const friendList = [];
  const seen = new Set();
  s.friends.forEach((fid) => {
    const person = getPerson(fid, s);
    if (person && person.playing && GAME_MAP[person.playing] && !seen.has(person.playing)) {
      seen.add(person.playing);
      friendList.push({ game: GAME_MAP[person.playing], friendId: fid });
    }
  });

  const html = `
  <div class="page page--home">
    ${heroHTML(s)}

    <div class="mood-strip" aria-label="Browse by category">
      <a class="mood-chip mood-chip--all" href="#/games">${icon('gamepad')} All games <span>${GAMES.length}</span></a>
      ${GENRES.slice(0, 7).map((g) => `<a class="mood-chip" href="#/category/${esc(g.slug)}" style="--mc:${esc(g.color)}">${icon(g.icon)} ${esc(g.label)}</a>`).join('')}
      <button class="mood-chip mood-chip--surprise" type="button" data-action="surprise-me">${icon('shuffle')} Surprise me</button>
    </div>

    <section class="home-section" aria-labelledby="sec-continue">
      <div id="sec-continue">${sectionHead('Continue Playing', { iconName: 'clock', color: '#b9ff4b', subtitle: 'Pick up where you left off. Progress is a demo save stored in this browser.', href: '#/continue', linkLabel: 'Open Continue Playing' })}</div>
      ${continueGames.length
    ? railHTML('rail-continue', 'Continue Playing', continueGames, s, { card: { showProgress: true } }).replace(/<article class="gcard/g, (m, offset) => m)
    : emptyRailHTML('Your next adventure starts here', 'Play or open a demo launcher for any experience, and it will appear here.', '#/discover', 'Discover games', 'compass')}
    </section>

    <section class="home-section">
      ${sectionHead('Recommended for You', { iconName: 'sparkles', color: '#7c6cff', subtitle: 'Based on the worlds you have favorited. Demo recommendations.', href: '#/discover', linkLabel: 'More like this' })}
      ${railHTML('rail-recommended', 'Recommended for You', recommended, s)}
    </section>

    <section class="home-section">
      ${sectionHead('Popular Right Now', { iconName: 'flame', color: '#ff7a3d', subtitle: 'The busiest worlds in the demo catalog today.', href: '#/popular', linkLabel: 'See the chart' })}
      ${railHTML('rail-popular', 'Popular Right Now', popular, s)}
    </section>

    <section class="home-section">
      ${sectionHead('Recently Released', { iconName: 'rocket', color: '#2fd8ff', subtitle: 'Fresh worlds, newest first.', href: '#/games', linkLabel: 'All games' })}
      ${railHTML('rail-recent', 'Recently Released', recent, s)}
    </section>

    <section class="home-section home-section--gems">
      <div class="gems-band">
        <div class="gems-band-copy">
          <span class="gems-band-icon">${icon('sparkles')}</span>
          <div>
            <p class="eyebrow">ORIGINAL FLIPPLAYD FEATURE</p>
            <h2>Hidden Gems</h2>
            <p>Brilliant worlds with smaller crowds. Discovery Rotation gives underrated experiences a chance to shine — try one and help it climb.</p>
            <a class="see-all" href="#/collection/hidden-gems">Explore the Hidden Gems collection ${icon('arrow-right')}</a>
          </div>
        </div>
        <div class="gems-band-cards">${hiddenGems.slice(0, 3).map((g) => `<a class="gem-mini" href="#/game/${esc(g.id)}"><img src="${esc(g.image)}" alt="" loading="lazy"><span><strong>${esc(g.title)}</strong><small>${icon('star-fill')} ${g.rating != null ? g.rating.toFixed(1) : 'New'} · ${compact(g.players)} playing</small></span></a>`).join('')}</div>
      </div>
      ${railHTML('rail-gems', 'Hidden Gems', hiddenGems, s)}
    </section>

    <section class="home-section">
      ${sectionHead('New Experiences', { iconName: 'zap', color: '#ffb84d', subtitle: 'Just landed on FlipPlayd. Be one of the first to try them.', href: '#/games', linkLabel: 'Browse all' })}
      ${fresh.length ? railHTML('rail-new', 'New Experiences', fresh, s) : emptyRailHTML('Nothing new just yet', 'Fresh experiences will show up here as soon as they land.', '#/discover', 'Explore Discover', 'zap')}
    </section>

    <section class="home-section">
      ${sectionHead('Friends Are Playing', { iconName: 'users', color: '#2fd8ff', subtitle: 'See what your crew is up to. Friend activity is demo data.', href: '#/friends', linkLabel: 'Friends' })}
      ${friendList.length
    ? `<div class="rail-wrap" data-rail-wrap>
          <button class="rail-arrow rail-arrow--prev" type="button" data-rail-target="rail-friends" data-rail-dir="-1" aria-label="Scroll Friends Are Playing left" hidden>${icon('chevron-left')}</button>
          <div class="rail" id="rail-friends" role="list" aria-label="Friends Are Playing" tabindex="0">
            ${friendList.map((entry) => `<div class="rail-item" role="listitem">${friendPlayingCard(entry.game, entry.friendId, s)}</div>`).join('')}
          </div>
          <button class="rail-arrow rail-arrow--next" type="button" data-rail-target="rail-friends" data-rail-dir="1" aria-label="Scroll Friends Are Playing right" hidden>${icon('chevron-right')}</button>
        </div>`
    : emptyRailHTML('No friends are playing right now', 'When a friend is online in an experience, it will show up here. You can invite friends to a party any time.', '#/friends', 'Open Friends', 'users')}
    </section>

    <section class="home-section">
      ${sectionHead('FlipPlayd Originals', { iconName: 'wand', color: '#b9ff4b', subtitle: 'Signature worlds imagined and built by the FlipPlayd community team.', href: '#/collection/story-explorers', linkLabel: 'Explore collection' })}
      ${railHTML('rail-originals', 'FlipPlayd Originals', originals, s)}
    </section>

    <section class="home-section">
      ${sectionHead('Creator Spotlight', { iconName: 'sparkles', color: '#ff7a3d', subtitle: 'Meet the studios and makers behind the worlds you love.', href: '#/community', linkLabel: 'More creators' })}
      <div class="rail-wrap" data-rail-wrap>
        <button class="rail-arrow rail-arrow--prev" type="button" data-rail-target="rail-creators" data-rail-dir="-1" aria-label="Scroll Creator Spotlight left" hidden>${icon('chevron-left')}</button>
        <div class="rail rail--creators" id="rail-creators" role="list" aria-label="Creator Spotlight" tabindex="0">
          ${featuredCreators.map((c) => `<div class="rail-item rail-item--creator" role="listitem">${creatorCardHTML(c, s)}</div>`).join('')}
        </div>
        <button class="rail-arrow rail-arrow--next" type="button" data-rail-target="rail-creators" data-rail-dir="1" aria-label="Scroll Creator Spotlight right" hidden>${icon('chevron-right')}</button>
      </div>
    </section>

    <section class="home-section">
      ${sectionHead('Featured Collections', { iconName: 'layers', color: '#a78bfa', subtitle: 'Hand-picked groups of experiences for every mood.', href: '#/collections', linkLabel: 'All collections' })}
      <div class="rail-wrap" data-rail-wrap>
        <button class="rail-arrow rail-arrow--prev" type="button" data-rail-target="rail-collections" data-rail-dir="-1" aria-label="Scroll Featured Collections left" hidden>${icon('chevron-left')}</button>
        <div class="rail rail--collections" id="rail-collections" role="list" aria-label="Featured Collections" tabindex="0">
          ${COLLECTIONS.map((c) => `<div class="rail-item rail-item--collection" role="listitem">${collectionCardHTML(c, s)}</div>`).join('')}
        </div>
        <button class="rail-arrow rail-arrow--next" type="button" data-rail-target="rail-collections" data-rail-dir="1" aria-label="Scroll Featured Collections right" hidden>${icon('chevron-right')}</button>
      </div>
    </section>

    <section class="studio-cta" aria-label="FlipPlayd Studio">
      <div class="studio-cta-glow" aria-hidden="true"></div>
      <div class="studio-cta-copy">
        <p class="eyebrow">FLIPPLAYD STUDIO <span class="status-pill">IN DEVELOPMENT</span></p>
        <h2>Your imagination has no limits.</h2>
        <p>Start with a template, save drafts in your creator workspace and learn the basics with tutorials today. The 3D editor and live publishing arrive in the Studio development phase.</p>
        <div class="studio-cta-points">
          <span>${icon('cube')} 3D world editor <em>planned</em></span>
          <span>${icon('folder')} Project workspace <em class="is-ready">ready</em></span>
          <span>${icon('trophy')} Creator Challenges <em class="is-ready">ready</em></span>
        </div>
      </div>
      <div class="studio-cta-actions">
        <a class="btn btn-primary btn-lg" href="#/studio">${icon('wand')} Explore Studio</a>
        <button class="btn btn-ghost btn-lg" type="button" data-action="new-project">${icon('plus')} Create new game</button>
      </div>
    </section>
  </div>`;

  return {
    title: 'Home',
    html,
    mount(root) {
      const carousel = root.querySelector('#home-hero');
      if (!carousel) return undefined;
      const slides = Array.from(carousel.querySelectorAll('.hero-slide'));
      const dots = Array.from(carousel.querySelectorAll('[data-hero-dot]'));
      const currentEl = carousel.querySelector('#hero-current');
      const pauseBtn = carousel.querySelector('#hero-pause');
      const prevBtn = carousel.querySelector('#hero-prev');
      const nextBtn = carousel.querySelector('#hero-next');
      let index = 0;
      let timer = null;
      let hovering = false;
      let keyboardPaused = false;
      let userPaused = false;
      const reduced = () => document.documentElement.classList.contains('reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const stop = () => { if (timer) { window.clearInterval(timer); timer = null; } };
      const restart = () => {
        stop();
        if (userPaused || hovering || keyboardPaused || reduced() || slides.length < 2) return;
        timer = window.setInterval(() => {
          if (!document.hidden) show(index + 1);
        }, 8000);
      };
      function show(next, moveFocus = false) {
        index = (next + slides.length) % slides.length;
        slides.forEach((slide, i) => {
          const on = i === index;
          slide.classList.toggle('is-active', on);
          slide.setAttribute('aria-hidden', String(!on));
        });
        dots.forEach((dot, i) => {
          const on = i === index;
          dot.classList.toggle('is-active', on);
          dot.setAttribute('aria-selected', String(on));
          dot.tabIndex = on ? 0 : -1;
          if (on && moveFocus) dot.focus();
        });
        if (currentEl) currentEl.textContent = String(index + 1).padStart(2, '0');
        restart();
      }

      if (prevBtn) prevBtn.addEventListener('click', () => show(index - 1));
      if (nextBtn) nextBtn.addEventListener('click', () => show(index + 1));
      dots.forEach((dot) => dot.addEventListener('click', () => show(Number(dot.dataset.heroDot) || 0)));
      if (pauseBtn) {
        const syncPause = () => {
          pauseBtn.setAttribute('aria-pressed', String(userPaused));
          pauseBtn.setAttribute('aria-label', userPaused ? 'Resume featured rotation' : 'Pause featured rotation');
          pauseBtn.title = userPaused ? 'Resume featured rotation' : 'Pause featured rotation';
          pauseBtn.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${userPaused ? 'play' : 'pause'}"/></svg>`;
        };
        pauseBtn.addEventListener('click', () => { userPaused = !userPaused; syncPause(); restart(); });
        syncPause();
      }
      dots.forEach((dot) => dot.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1, true); }
        else if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1, true); }
        else if (event.key === 'Home') { event.preventDefault(); show(0, true); }
        else if (event.key === 'End') { event.preventDefault(); show(slides.length - 1, true); }
      }));
      carousel.addEventListener('mouseenter', () => { hovering = true; stop(); });
      carousel.addEventListener('mouseleave', () => { hovering = false; restart(); });
      carousel.addEventListener('focusin', (event) => {
        try {
          if (event.target.matches(':focus-visible')) { keyboardPaused = true; stop(); }
        } catch (err) { /* older browser */ }
      });
      carousel.addEventListener('focusout', (event) => {
        if (!carousel.contains(event.relatedTarget)) { keyboardPaused = false; restart(); }
      });
      restart();
      return stop;
    },
  };
}

function friendPlayingCard(game, friendId, state) {
  const friend = getPerson(friendId, state);
  const creator = getCreator(game.creatorId, state);
  return `
  <article class="gcard gcard--friend">
    <div class="gcard-media">
      <a class="gcard-cover" href="#/game/${esc(game.id)}" aria-label="View ${esc(game.title)}">
        <img src="${esc(game.image)}" alt="${esc(game.title)} key art" loading="lazy" decoding="async" width="600" height="400">
      </a>
      <div class="gcard-badges"><span class="badge badge-friend">${icon('users')} Friend playing</span></div>
      <button class="gcard-play" type="button" data-action="play-game" data-id="${esc(game.id)}" aria-label="Join ${esc(friend.name)} in ${esc(game.title)} via demo launcher">${icon('play')}<span>Join</span></button>
    </div>
    <div class="gcard-body">
      <div class="gcard-title-row"><h3><a href="#/game/${esc(game.id)}">${esc(game.title)}</a></h3></div>
      <a class="gcard-creator" href="#/creators/${esc(game.creatorId)}">${avatarHTML(creator, 'xs')}<span>${esc(creator ? creator.name : 'Creator')}</span></a>
      <div class="gcard-meta">
        <span class="gcard-stat gcard-stat--live"><i class="dot dot-online"></i>${compact(game.players)} playing</span>
        <span class="gcard-stat"><span class="gcard-star">${icon('star-fill')}</span>${game.rating != null ? game.rating.toFixed(1) : 'New'}</span>
      </div>
      <a class="gcard-friend" href="#/profile/${esc(friend.id)}">${avatarHTML(friend, 'xs')}<span><strong>${esc(friend.name)}</strong> is playing now</span></a>
    </div>
  </article>`;
}
