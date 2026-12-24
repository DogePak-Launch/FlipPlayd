// FlipPlayd — game detail page (new-UI layout).
// One shareable page per game at #/game/<game-id>. It uses the same mint-and-white
// look as the home page (classes prefixed gd-). Art, category, player counts and
// friends come from the demo catalog; favorites and the demo launcher come from the store.
// The Universal Game Launcher popup stays in modals.js as the fallback.

import { icon, esc, getGame, getCreator, getPerson, compact, genreOf, fmtInt } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { store, addRecent } from '../store.js';
import { navigate } from '../router.js';
import { openLauncherModal } from '../modals.js';
import { moreLikeThisHTML } from './more-like-this.js';
import { playersAlsoLikedHTML } from './players-also-liked.js';
import { quickStatsHTML, gameQuickStats } from './game-quick-stats.js';
import { ratingCardHTML, mountRatingCard } from './game-rating.js';
import { reviewCardHTML, mountReviewCard } from './game-review.js';
import { playLaterButtonHTML, playLaterLabelHTML, readPlayLater } from './play-later.js';
import { screenshotsStripHTML, mountScreenshots } from './game-screenshots.js';
import { scoreboardHTML, mountScoreboard } from './game-scoreboard.js';

/* Fallback art for games that only have a small SVG badge: a home-page crop from
   the same category, used behind the badge. Built once, the first time it is needed. */
const ART = 'assets/images/home-ui/';
const GENRE_ART = {
  adventure: ['featured-obby', 'rec-island'],
  social: ['rec-city', 'featured-hangout'],
  arcade: ['pvp-rainbow', 'featured-obby'],
  racing: ['featured-racers', 'pvp-sky'],
  creative: ['pvp-builders', 'rec-garden'],
  mystery: ['pvp-hide', 'pvp-defend'],
  roleplay: ['featured-town', 'rec-fashion'],
  sports: ['pvp-defend', 'featured-racers'],
  party: ['pvp-parkour', 'featured-hangout'],
  horror: ['pvp-hide', 'pvp-defend'],
};

function gameArt(game) {
  return game.banner || game.heroImage || game.image;
}

/* Each category names a home-page card first so that the "More games like this"
   row is complete for every game (a shared card is never in two rows). */
const GENRE_CARDS = {
  adventure: ['Sky Islands Race', 'featured-obby', 'Mega Obby Challenge'],
  social: ['Social Hangout', 'featured-hangout', 'Roleplay Town'],
  arcade: ['Mega Obby Challenge', 'featured-obby', 'Rainbow Obby Run'],
  racing: ['Speed Racers', 'featured-racers', 'Sky Islands Race'],
  creative: ['Team Builders', 'pvp-builders', 'Dream Home Decor'],
  mystery: ['Hide and Seek', 'pvp-hide', 'Build & Defend'],
  roleplay: ['City Roleplay', 'rec-city', 'Roleplay Town'],
  sports: ['Rainbow Obby Run', 'pvp-rainbow', 'Pet Adventure'],
  party: ['Parkour Legends', 'pvp-parkour', 'Build & Defend'],
  horror: ['Build & Defend', 'pvp-defend', 'Mega Obby Challenge'],
};

function words(title) {
  return title.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
}

function matchGame(title) {
  const list = words(title);
  let best = null;
  let bestScore = 0;
  GAMES.forEach((game) => {
    const hay = `${game.title} ${game.genre} ${(game.tags || []).join(' ')} ${game.tagline}`.toLowerCase();
    let score = 0;
    list.forEach((w) => { if (hay.includes(w)) score += 1; });
    if (score > bestScore) { bestScore = score; best = game; }
  });
  return bestScore > 0 ? best : null;
}

function homeRows() {
  const out = [];
  ['adventure', 'social', 'arcade', 'racing', 'creative', 'mystery', 'roleplay', 'sports', 'party', 'horror'].forEach((genre) => {
    const spec = GENRE_CARDS[genre];
    if (!spec) return;
    out.push({ title: spec[0], art: spec[1], type: 'featured' });
    if (spec[2]) out.push({ title: spec[2], art: spec[1], type: 'battle' });
  });
  return out;
}

let homeIndex = null;
function homeMap() {
  if (homeIndex) return homeIndex;
  homeIndex = new Map();
  homeRows().forEach((row) => {
    const game = matchGame(row.title);
    if (!game) return;
    if (!homeIndex.has(game.id)) homeIndex.set(game.id, row);
  });
  return homeIndex;
}

function number(i) { return String(i + 1).padStart(2, '0'); }

/* 4 to 6 games from the same category. A game that also has a home-page card shows
   that card, so the related row keeps the home look. */
function relatedGames(game) {
  const same = GAMES.filter((g) => g.id !== game.id && g.genre === game.genre);
  const others = GAMES
    .filter((g) => g.id !== game.id && g.genre !== game.genre)
    .map((g) => {
      let score = g.collections.filter((c) => game.collections.includes(c)).length * 2;
      if (g.creatorId === game.creatorId) score += 1;
      score += (g.rating || 0) * 0.1;
      return { g, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((e) => e.g);
  return { same: same.slice(0, 6), others: others.slice(0, Math.max(0, 6 - same.length)) };
}

function genreTone(genre) {
  const map = { adventure: 'cyan', social: 'orange', arcade: 'mint', racing: 'violet', creative: 'mint', mystery: 'violet', roleplay: 'amber', sports: 'orange', party: 'cyan', horror: 'violet' };
  return map[genre] || 'mint';
}

function favButtonHTML(game, fav, extraClass = '') {
  return `<button class="gd-fav${fav ? ' is-active' : ''}${extraClass ? ' ' + extraClass : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="gd-fav" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>`;
}

function relatedCard(game, index, isHomeCard) {
  const genre = genreOf(game.genre);
  if (isHomeCard) {
    const row = homeMap().get(game.id);
    const tag = row ? `<span class="nh-pill nh-pill--${genreTone(game.genre)} gd-pill">${icon('heart')}${esc(row.type === 'battle' ? 'PvP' : genre.label)}</span>` : '';
    return `
    <article class="nh-card gd-card" style="--i:${index}">
      <div class="nh-art-button gd-art">
        <a class="gd-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}">
          <span class="nh-art"><img src="${ART}${row ? row.art : 'pvp-builders'}.webp" alt="${esc((row && row.title) || game.title)} artwork" width="228" height="139" loading="lazy" decoding="async"></span>
        </a>
        ${tag}
      </div>
      <a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genre.label)} · ${compact(game.players)} playing</p>
      <button class="nh-join" type="button" data-action="play-game" data-id="${esc(game.id)}">Play ${icon('arrow-right')}</button>
    </article>`;
  }
  const art = GENRE_ART[game.genre] || GENRE_ART.adventure;
  const fav = store.state.favorites.includes(game.id);
  return `
    <article class="nh-card gd-card" style="--i:${index}">
      <div class="nh-art-button gd-art gd-art--badge" style="--gd-accent:${esc(game.accent)}">
        <a class="gd-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}">
          <span class="nh-art"><img class="gd-art-back" src="${ART}${art[index % 2]}.webp" alt="" width="228" height="139" loading="lazy" decoding="async"><img class="gd-art-mark" src="${esc(game.image)}" alt="${esc(game.title)} key art" width="228" height="139" loading="lazy" decoding="async"></span>
        </a>
        <span class="nh-pill nh-pill--${genreTone(game.genre)} gd-pill">${icon(genre.icon)}${esc(genre.label)}</span>
      </div>
      <a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(game.tagline)}</p>
      <div class="gd-card-actions">
        <button class="nh-join" type="button" data-action="play-game" data-id="${esc(game.id)}">Play ${icon('arrow-right')}</button>
        ${favButtonHTML(game, fav, 'gd-fav--card')}
      </div>
    </article>`;
}

function missingHTML(id) {
  return `
  <div class="page page--game-detail gd-page">
    <div class="gd-missing">
      <span class="gd-missing-icon">${icon('gamepad')}</span>
      <p class="gd-eyebrow">GAME NOT FOUND</p>
      <h1>We could not find that game.</h1>
      <p>There is no demo game with the id “${esc(id)}”. It may have been renamed, or the link may be broken.</p>
      <div class="gd-missing-actions">
        <a class="btn btn-primary" href="#/games">Browse all games</a>
        <a class="btn btn-ghost" href="#/home">Back to Home</a>
      </div>
    </div>
  </div>`;
}

/* Play buttons that already sent the visitor to this game's page in this tab. */
const seenKeys = new Set();

/* Small footer for the game page while it fills the Home slot (Home has its own small footer). */
function footHTML() {
  return `
    <div class="gd-foot">
      <span>FlipPlayd · Play together. Create anything.</span>
      <span>
        <button type="button" data-action="open-info" data-topic="safety">Safety</button>
        <button type="button" data-action="open-info" data-topic="terms">Community guidelines</button>
        <a class="nh-foot-link" href="#/favorites">All favorites</a>
      </span>
    </div>`;
}

function whereFrom() {
  try {
    const state = window.history.state;
    if (state && state.flipFrom) return String(state.flipFrom);
  } catch (err) { /* ignore */ }
  return '';
}

/* The app shell has the full site footer on every page. The home page hides it and shows
   its own small footer instead; the game page does the same while it is the app's home view. */
const OPEN_FOOT = 'gd-open-foot';
const footEl = () => document.querySelector('#shell .site-footer');

function setOpenFoot(on) {
  document.body.classList.toggle(OPEN_FOOT, Boolean(on));
  const foot = footEl();
  if (foot) foot.hidden = Boolean(on);
}

export function ready(game) {
  if (!game) return false;
  try {
    // eslint-disable-next-line no-new
    return Boolean(game && game.id && game.title && game.genre);
  } catch (err) {
    return false;
  }
}

export function gameView(ctx) {
  const state = ctx.state || store.state;
  const game = getGame(ctx.params.id);
  /* The home page has no address of its own: index.html#/home and the site root (no hash yet) both show it.
     ctx.path is the hash path as the router parsed it (for example "/home"). */
  const hashPath = String(window.location.hash || '').replace(/^#/, '').split('?')[0];
  const openManagedFoot = /(^|\/)home\/?$/.test(String(ctx.path || '')) || !hashPath;
  if (!game) {
    setOpenFoot(openManagedFoot);
    return { title: 'Game not found', html: missingHTML(ctx.params.id) };
  }
  const genre = genreOf(game.genre);
  const creator = getCreator(game.creatorId, state);
  const fav = state.favorites.includes(game.id);
  const inLibrary = state.library.some((e) => e.gameId === game.id);
  const art = gameArt(game);
  const home = homeMap();
  const related = relatedGames(game);
  const friendsPlaying = state.friends
    .map((fid) => getPerson(fid, state))
    .filter((p) => p && p.playing === game.id);
  const tags = (game.tags || []).slice(0, 4);
  const likeCount = (game.favoritesCount || 0) + (fav ? 1 : 0);
  const savedForLater = readPlayLater((id) => Boolean(GAME_MAP[id])).includes(game.id);

  const html = `
  <div class="page page--game-detail gd-page" data-gd style="--gd-accent:${esc(game.accent || '#16b889')}">
    <div class="gd-head">
      <button class="gd-back" type="button" data-gd-back aria-label="Go back to the previous page">${icon('arrow-left')}<span>Back</span></button>
      <nav class="gd-crumbs" aria-label="Breadcrumb">
        <a href="#/home">Home</a>${icon('chevron-right')}
        <a href="#/games">Games</a>${icon('chevron-right')}
        <a href="#/category/${esc(game.genre)}">${esc(genre.label)}</a>${icon('chevron-right')}
        <span aria-current="page">${esc(game.title)}</span>
      </nav>
    </div>

    <section class="gd-hero" aria-labelledby="gd-title">
      <div class="gd-cover${game.banner && game.banner !== game.image ? ' gd-cover--split' : ''}">
        ${game.banner && game.banner !== game.image
    ? `<img class="gd-cover-bg" src="${esc(game.banner)}" alt="" width="1200" height="560" decoding="async"><img class="gd-cover-front" src="${esc(game.image)}" alt="${esc(game.title)} cover art" width="600" height="400" decoding="async">`
    : `<img class="gd-cover-img" src="${esc(art)}" alt="${esc(game.title)} cover art" width="1200" height="560" fetchpriority="high" decoding="async">`}
        <div class="gd-cover-tags">
          <span class="nh-pill nh-pill--${genreTone(game.genre)} gd-tag">${icon(genre.icon)}${esc(genre.label)}</span>
          ${game.isNew ? '<span class="nh-pill nh-pill--pink gd-tag">NEW</span>' : ''}
          ${game.hiddenGem ? `<span class="nh-pill nh-pill--amber gd-tag">${icon('sparkles')}HIDDEN GEM</span>` : ''}
          <span class="nh-pill nh-pill--mint gd-tag gd-tag--demo">${icon('info')}DEMO</span>
        </div>
      </div>

      <div class="gd-card">
        <p class="gd-eyebrow">${icon(game.isOriginal ? 'sparkles' : 'gamepad')}${game.isOriginal ? 'FLIPPLAYD ORIGINAL' : 'PLAYER-MADE WORLD'} · GAME DETAIL</p>
        <h1 id="gd-title">${esc(game.title)}</h1>
        <p class="gd-lede">${esc(game.tagline)}</p>
        <ul class="gd-facts" aria-label="Game facts">
          <li class="gd-fact gd-fact--genre" title="Category">${icon(genre.icon)}<span>${esc(genre.label)}</span></li>
          <li class="gd-fact" title="Players playing now (demo figure)"><i class="gd-dot" aria-hidden="true"></i><strong>${fmtInt(game.players)}</strong><span>playing · demo</span></li>
          <li class="gd-fact" title="Sample player rating">${icon('star-fill')}<strong>${game.rating != null ? game.rating.toFixed(1) : '—'}</strong><span>${game.ratingsCount ? `(${compact(game.ratingsCount)} ratings · demo)` : 'not rated yet'}</span></li>
          <li class="gd-fact" title="Demo likes from the demo catalog">${icon('heart')}<strong data-gd-likes>${fmtInt(likeCount)}</strong><span>likes · demo</span></li>
        </ul>

        <div class="gd-actions">
          <button class="gd-play" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')}<span>Play</span><small>${inLibrary ? 'Demo launcher · in your library' : 'Start the demo'}</small></button>
          ${favButtonHTML(game, fav, 'gd-fav--hero')}
          ${playLaterButtonHTML(game, savedForLater)}
          <button class="gd-share" type="button" data-action="gd-share" data-url="${esc(shareUrl(game.id))}">${icon('share')}<span>Share</span></button>
          <button class="gd-copy" type="button" data-gd-copy>${icon('link')}<span data-gd-copy-label>Copy link</span></button>
          <button class="gd-share gd-card-btn" type="button" data-action="download-game-card" data-game-id="${esc(game.id)}" data-plays="${Number(gameQuickStats(game.id).plays) || 0}" title="Save a 1200 x 630 PNG card with the title, rating and plays">${icon('download')}<span>Download game card</span></button>
          ${typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    ? `<button class="gd-share" type="button" data-gd-web-share>${icon('share')}<span>Share</span></button>` : ''}
        </div>
        <div class="gd-copy-fallback" data-gd-copy-fallback hidden><label for="gd-copy-input-${esc(game.id)}">Copy the link by hand:</label><input id="gd-copy-input-${esc(game.id)}" type="text" readonly value="${esc(shareUrl(game.id))}" data-gd-copy-input></div>
        <p class="gd-note" data-gd-note>${inLibrary ? 'This game is in your library and Continue Playing list.' : 'Play opens the demo launcher. It saves this game to your library. No live game starts.'}</p>
        ${playLaterLabelHTML(savedForLater)}
        ${quickStatsHTML(game.id)}
        ${ratingCardHTML(game)}
        ${reviewCardHTML(game)}
      </div>
      <div class="gd-more-slot">${moreLikeThisHTML(game, state.favorites)}</div>
    </section>

    <div class="gd-layout">
      <section class="gd-main" aria-labelledby="gd-about-title">
        <h2 class="gd-h2" id="gd-about-title">About this game</h2>
        <div class="gd-panel gd-about">
          <p>${esc(game.description)}</p>
          ${tags.length ? `<div class="gd-chips">${tags.map((tag) => `<span class="gd-chip">${icon('tag')}${esc(tag)}</span>`).join('')}</div>` : ''}
        </div>

        ${screenshotsStripHTML(game)}

        <section class="gd-related" aria-labelledby="gd-related-title">
          <div class="nh-head">
            <h2 id="gd-related-title">More games like this</h2>
            <a class="nh-see-all" href="#/category/${esc(game.genre)}">All ${esc(genre.label)} games ${icon('chevron-right')}</a>
          </div>
          <div class="nh-grid nh-grid--related gd-related-grid">
            ${related.same.map((g, i) => relatedCard(g, i, home.has(g.id))).join('')}
            ${related.others.map((g, i) => relatedCard(g, related.same.length + i, home.has(g.id))).join('')}
          </div>
          <p class="gd-fine">${icon('info')} Same category first: ${esc(genre.label)}. ${related.others.length ? 'Other games fill the row because few games share this category.' : 'All of these games are in the same category.'}</p>
        </section>

        <div class="gd-more-slot">${playersAlsoLikedHTML(game, state.favorites)}</div>

        ${scoreboardHTML(game)}
      </section>

      <aside class="gd-side" aria-label="Players and creator">
        <section class="gd-panel gd-side-card">
          <h2 class="gd-side-title">${icon('users')}Players</h2>
          ${friendsPlaying.length
    ? `<ul class="gd-friends">${friendsPlaying.map((p) => `<li><span class="nh-avatar">${p.avatarSrc ? `<img src="${esc(p.avatarSrc)}" alt="">` : esc(p.initials || 'FP')}</span><span><strong>${esc(p.name)}</strong><small>${esc(p.presence || 'Playing now')}</small></span><i class="gd-dot" aria-hidden="true"></i></li>`).join('')}</ul>`
    : '<p class="gd-side-text">None of your friends are playing this game right now. Friend lists are demo data.</p>'}
          <p class="gd-side-text">${fmtInt(game.players)} players are in this world (demo figure, not live data).</p>
        </section>

        <section class="gd-panel gd-side-card">
          <h2 class="gd-side-title">${icon('sparkles')}Creator</h2>
          <a class="gd-creator" href="#/creators/${esc(creator ? creator.id : game.creatorId)}">
            <span class="nh-avatar nh-avatar--lg" style="--av-accent:${esc((creator && creator.accent) || '#16b889')}">${creator && creator.avatarSrc ? `<img src="${esc(creator.avatarSrc)}" alt="">` : esc((creator && creator.initials) || 'FP')}</span>
            <span><strong>${esc(creator ? creator.name : 'FlipPlayd Creator')}</strong><small>@${esc(creator ? creator.handle : 'creator')}</small></span>
            ${icon('chevron-right')}
          </a>
          ${creator && creator.tagline ? `<p class="gd-side-text">${esc(creator.tagline)}</p>` : ''}
        </section>

        <div class="gd-side-links">
          <button type="button" data-action="open-report" data-context="game: ${esc(game.title)}">${icon('flag')}Report this game</button>
          <button type="button" class="gd-problem-btn" data-action="report-game-problem" data-game-id="${esc(game.id)}" title="Report a problem with this game">${icon('alert')}Report a problem</button>
          <button type="button" data-action="open-info" data-topic="safety">${icon('shield')}Safety</button>
          <button type="button" data-action="open-info" data-topic="data">${icon('info')}What is real on this site?</button>
        </div>
      </aside>
    </div>

    ${footHTML()}
  </div>`;

  return {
    title: game.title,
    html,
    mount(root) {
      const scope = root && root.querySelector ? (root.querySelector('[data-gd]') || root) : null;
      if (!scope) return null;
      setOpenFoot(openManagedFoot);

      /* Back: return to the page the visitor came from. With no history (a shared link opened
         in a new tab), go to the game's category page. */
      const back = scope.querySelector('[data-gd-back]');
      const onBack = () => {
        const from = whereFrom();
        const here = window.location.hash.split('?')[0];
        if (from && from.split('?')[0] !== here) {
          navigate(from);
          return;
        }
        if (window.history.length > 1 && document.referrer) {
          window.history.back();
          return;
        }
        navigate(`/category/${game.genre}`, { replace: true });
      };
      if (back) back.addEventListener('click', onBack);
      /* The Play button opens the demo launcher. The launcher records the play once, when the demo
         launch runs, so one launch counts as one play. */
      /* Your rating: stars saved in this browser for this game. */
      const stopRating = mountRatingCard(scope, game);
      /* Your review: a short text saved in this browser for this game. */
      const stopReview = mountReviewCard(scope, game);
      /* Screenshots strip: thumbnails open a full-screen viewer with arrows and Escape. */
      const stopShots = mountScreenshots(scope, game);
      /* Leaderboard: top 5 local high scores and the "Add your score" form. */
      const stopScores = mountScoreboard(scope, game);

      /* Copy link: copies the full address of this game page. The label shows "Link copied" for 2 seconds. */
      const copyBtn = scope.querySelector('[data-gd-copy]');
      const copyLabel = scope.querySelector('[data-gd-copy-label]');
      const copyBox = scope.querySelector('[data-gd-copy-fallback]');
      const copyInput = scope.querySelector('[data-gd-copy-input]');
      const webShareBtn = scope.querySelector('[data-gd-web-share]');
      const gameLink = () => `${window.location.href.split('#')[0]}#/game/${game.id}`;
      let copyTimer = null;
      const onCopy = async () => {
        const url = gameLink();
        let ok = false;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try { await navigator.clipboard.writeText(url); ok = true; } catch (err) { ok = false; }
        }
        if (!ok && copyInput) {
          copyInput.value = url;
          try { copyBox.hidden = false; copyInput.focus({ preventScroll: true }); copyInput.select(); copyInput.setSelectionRange(0, url.length); } catch (err) { /* ignore */ }
          try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
          if (ok && copyBtn) try { copyBtn.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
        }
        if (ok) {
          if (copyBox) { copyBox.hidden = true; if (copyInput) copyInput.value = ''; }
          if (copyLabel) copyLabel.textContent = 'Link copied';
          window.clearTimeout(copyTimer);
          copyTimer = window.setTimeout(() => { if (copyLabel) copyLabel.textContent = 'Copy link'; }, 2000);
        } else if (copyBox) {
          /* Automatic copy is blocked: show the link text, selected, so the player can copy it by hand. */
          copyBox.hidden = false;
          try { copyInput.focus({ preventScroll: true }); copyInput.select(); copyInput.setSelectionRange(0, url.length); } catch (err) { /* ignore */ }
        }
      };
      const onWebShare = async () => {
        try { await navigator.share({ title: game.title, text: `${game.title} on FlipPlayd`, url: gameLink() }); } catch (err) { /* the player closed the share sheet */ }
      };
      if (copyBtn) copyBtn.addEventListener('click', onCopy);
      if (webShareBtn) webShareBtn.addEventListener('click', onWebShare);

      /* Shared play links: ?play=<id> (from a Home card button) and ?open=<key> (from any other
         Play button). They open the demo launcher for this game and clean the address bar. */
      const query = ctx.query || {};
      const playId = query.play || (query.open ? game.id : '');
      const cleanHash = `#/game/${game.id}`;
      if (query.play || query.open) {
        /* A card button I already pressed (seenKeys) does not open the launcher twice: a second press
           lands on this page and the Play button opens the demo launcher. A fresh link or Home card
           Play button opens it right away. */
        let alreadyOpened = false;
        try {
          if (query.open) {
            alreadyOpened = Boolean(seenKeys.has(`${game.id}|${query.open}`));
            seenKeys.add(`${game.id}|${query.open}`);
          }
        } catch (err) { /* ignore */ }
        try { window.history.replaceState(window.history.state, '', cleanHash); } catch (err) { /* ignore */ }
        if (playId && GAME_MAP[playId] && !alreadyOpened) {
          window.setTimeout(() => { openLauncherModal(game.id); }, 60);
        }
      }

      return () => {
        if (back) back.removeEventListener('click', onBack);
        if (copyBtn) copyBtn.removeEventListener('click', onCopy);
        if (webShareBtn) webShareBtn.removeEventListener('click', onWebShare);
        window.clearTimeout(copyTimer);
        stopRating();
        stopReview();
        stopShots();
        if (typeof stopScores === 'function') stopScores();
        setOpenFoot(false);
      };
    },
  };
}

function shareUrl(gameId) {
  const base = window.location.href.split('#')[0];
  return `${base}#/game/${gameId}`;
}
