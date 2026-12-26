// FlipPlayd — game detail page (new-UI layout).
// One shareable page per game at #/game/<game-id>. It uses the same mint-and-white
// look as the home page (classes prefixed gd-). Art, category, player counts and
// friends come from the demo catalog; favorites and the demo launcher come from the store.
// The Universal Game Launcher popup stays in modals.js as the fallback.

import { icon, esc, getGame, genreOf } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { store, addRecent } from '../store.js';
import { navigate } from '../router.js';
import { openLauncherModal } from '../modals.js';
import { moreLikeThisHTML } from './more-like-this.js';
import { playersAlsoLikedHTML } from './players-also-liked.js';
import { quickStatsHTML, yourStatsHTML, gameQuickStats } from './game-quick-stats.js';
import { ratingCardHTML, mountRatingCard, readRatings } from './game-rating.js';
import { reviewCardHTML, mountReviewCard } from './game-review.js';
import { playLaterButtonHTML, playLaterLabelHTML, readPlayLater } from './play-later.js';
import { queuePageButtonHTML, isQueued, readQueue } from './play-queue.js';
import { screenshotsStripHTML, mountScreenshots } from './game-screenshots.js';
import { scoreboardHTML, mountScoreboard } from './game-scoreboard.js';
import { howToPlayHTML } from './game-how-to-play.js';
import { tipsSectionHTML, mountTips } from './game-tips.js';
import { openAddToCollection } from './game-collections.js';
import { readPlays } from './home-most-played.js';
import { statusButtonsHTML, getStatus, statusLabel, setStatus as setGameStatus } from './game-status.js';
import { followButtonHTML, followChipHTML } from './following.js';
import { reviewsPanelHTML, mountReviewsPanel } from './game-reviews-panel.js';
import { gameNotesHTML, mountGameNotes } from './game-notes.js';
import { yourHistoryHTML } from './game-your-history.js';
import { gameTabsHTML, mountGameTabs } from './game-tabs.js';
import { gameTagsHTML } from './game-tags.js';

/* 4 to 6 games from the same category, then games from other categories to fill the row. */
function relatedGames(game) {
  const same = GAMES.filter((g) => g.id !== game.id && g.genre === game.genre);
  const others = GAMES.filter((g) => g.id !== game.id && g.genre !== game.genre);
  return { same: same.slice(0, 6), others: others.slice(0, Math.max(0, 6 - same.length)) };
}

function genreTone(genre) {
  const map = { adventure: 'cyan', social: 'orange', arcade: 'mint', racing: 'violet', creative: 'mint', mystery: 'violet', roleplay: 'amber', sports: 'orange', party: 'cyan', horror: 'violet' };
  return map[genre] || 'mint';
}

function favButtonHTML(game, fav, extraClass = '') {
  return `<button class="gd-fav${fav ? ' is-active' : ''}${extraClass ? ' ' + extraClass : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="gd-fav" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>`;
}

function relatedCard(game, index) {
  const genre = genreOf(game.genre);
  const fav = store.state.favorites.includes(game.id);
  return `
    <article class="nh-card gd-card" data-game-card="${esc(game.id)}" style="--i:${index}">
      <div class="nh-art-button gd-art gd-art--badge placeholder-art">
        <a class="gd-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}">
          <span class="nh-art placeholder-art"></span>
        </a>
        <span class="nh-pill nh-pill--${genreTone(game.genre)} gd-pill">${icon(genre.icon)}${esc(genre.label)}</span>
      </div>
      <a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genre.label)}</p>
      <div class="gd-card-actions">
        <button class="nh-join" type="button" data-action="play-game" data-id="${esc(game.id)}">Play ${icon('arrow-right')}</button>
        ${favButtonHTML(game, fav, 'gd-fav--card')}
      </div>
      ${followChipHTML(game.id)}
    </article>`;
}

function missingHTML(id) {
  return `
  <div class="page page--game-detail gd-page">
    <div class="gd-missing">
      <span class="gd-missing-icon">${icon('gamepad')}</span>
      <p class="gd-eyebrow">GAME NOT FOUND</p>
      <h1>We could not find that game.</h1>
      <p>There is no game with the id “${esc(id)}”. It may have been renamed, or the link may be broken.</p>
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
  const fav = state.favorites.includes(game.id);
  const inLibrary = state.library.some((e) => e.gameId === game.id);
  const related = relatedGames(game);
  const savedForLater = readPlayLater((id) => Boolean(GAME_MAP[id])).includes(game.id);
  const queued = isQueued(game.id);
  /* The next game in the play queue, not counting this game. Empty when there is no other game. */
  const nextUpId = readQueue().find((id) => id !== game.id && GAME_MAP[id]) || '';
  const playsCount = Number((readPlays() || {})[game.id]) || 0;
  /* "Compare with another game" opens #/compare with this game and a likely rival picked. */
  const compareOther = (GAMES.find((g) => g.id !== game.id && g.genre === game.genre) || GAMES.find((g) => g.id !== game.id) || {}).id || '';

  const html = `
  <div class="page page--game-detail gd-page" data-gd style="--gd-accent:${esc(genre.color || '#16b889')}">
    <div class="gd-head">
      <button class="gd-back" type="button" data-gd-back aria-label="Go back to the previous page">${icon('arrow-left')}<span>Back</span></button>
      <nav class="gd-crumbs" aria-label="Breadcrumb">
        <a href="#/home">Home</a>${icon('chevron-right')}
        <a href="#/games">Games</a>${icon('chevron-right')}
        <a href="#/genre/${esc(game.genre)}" data-gd-genre-link>${esc(genre.label)}</a>${icon('chevron-right')}
        <span aria-current="page">${esc(game.title)}</span>
      </nav>
    </div>

    <section class="gd-hero" aria-labelledby="gd-title">
      <div class="gd-cover gd-cover--placeholder">
        <span class="gd-cover-art placeholder-art" role="img" aria-label="${esc(game.title)} cover"></span>
        <div class="gd-cover-tags">
          <a class="nh-pill nh-pill--${genreTone(game.genre)} gd-tag genre-link" href="#/genre/${esc(game.genre)}" title="Open the ${esc(genre.label)} genre page">${icon(genre.icon)}${esc(genre.label)}</a>
        </div>
      </div>

      <div class="gd-card">
        <p class="gd-eyebrow">${icon('gamepad')}GAME DETAIL</p>
        <h1 id="gd-title">${esc(game.title)}</h1>
        <ul class="gd-facts" aria-label="Game facts">
          <li class="gd-fact gd-fact--genre" title="Genre">${icon(genre.icon)}<a class="genre-link" href="#/genre/${esc(game.genre)}">${esc(genre.label)}</a></li>
        </ul>
        <div class="gd-tag-row" data-gd-tags aria-label="Game tags">${gameTagsHTML(game, { className: 'gd-tags' })}</div>

        <div class="gd-actions">
          <button class="gd-play" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')}<span>${playsCount > 0 ? 'Play again' : 'Play now'}</span></button>
          ${nextUpId ? `<button class="gd-share gd-play-next" type="button" data-action="play-next" data-id="${esc(game.id)}" title="Open the next game in your play queue and take both out of the queue">${icon('arrow-right')}<span>Play next</span></button>` : ''}
          ${favButtonHTML(game, fav, 'gd-fav--hero')}
          ${followButtonHTML(game, 'gd-follow--hero')}
          ${playLaterButtonHTML(game, savedForLater)}
          ${queuePageButtonHTML(game, queued)}
          <a class="gd-share gd-compare-btn" href="#/compare?a=${esc(game.id)}${compareOther ? `&amp;b=${esc(compareOther)}` : ''}" data-gd-compare>${icon('chart')}<span>Compare with another game</span></a>
          <button class="gd-share gd-col-btn" type="button" data-gd-add-collection>${icon('layers')}<span>Add to collection</span></button>
          <button class="gd-share gd-shuffle-btn" type="button" data-gd-shuffle>${icon('shuffle')}<span>Shuffle</span></button>
          <button class="gd-share" type="button" data-action="gd-share" data-url="${esc(shareUrl(game.id))}">${icon('share')}<span>Share</span></button>
          <button class="gd-copy" type="button" data-gd-copy>${icon('link')}<span data-gd-copy-label>Copy link</span></button>
          <button class="gd-share gd-card-btn" type="button" data-action="download-game-card" data-game-id="${esc(game.id)}" data-plays="${Number(gameQuickStats(game.id).plays) || 0}" title="Save a 1200 x 630 PNG card with the title">${icon('download')}<span>Download game card</span></button>
          <button class="gd-share gd-share-card-btn" type="button" data-action="download-share-card" data-game-id="${esc(game.id)}" data-plays="${playsCount}" data-rating="${Number((readRatings() || {})[game.id]) || 0}" title="Save a PNG share card with the name, tags, your plays and your rating">${icon('share')}<span>Share card</span></button>
          ${typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    ? `<button class="gd-share" type="button" data-gd-web-share>${icon('share')}<span>Share</span></button>` : ''}
        </div>
        <div class="gd-copy-fallback" data-gd-copy-fallback hidden><label for="gd-copy-input-${esc(game.id)}">Copy the link by hand:</label><input id="gd-copy-input-${esc(game.id)}" type="text" readonly value="${esc(shareUrl(game.id))}" data-gd-copy-input></div>
        <div class="gd-status" data-gd-status>
          <span class="gd-status-label" id="gd-status-label-${esc(game.id)}">${icon('tag')} My status</span>
          <div class="gd-status-btns" role="group" aria-labelledby="gd-status-label-${esc(game.id)}">${statusButtonsHTML(game.id)}</div>
          <span class="gd-status-now" data-gd-status-now>${statusLabel(getStatus(game.id)) ? `Status: ${esc(statusLabel(getStatus(game.id)))}` : 'No status picked'}</span>
        </div>
        <p class="gd-note" data-gd-note>${inLibrary ? 'This game is in your library and Continue Playing list.' : 'This saves the game to your library. The game itself is not playable here yet.'}</p>
        ${playLaterLabelHTML(savedForLater)}
      </div>
      <div class="gd-more-slot">${moreLikeThisHTML(game, state.favorites)}</div>
    </section>

    <div class="gd-layout">
      <section class="gd-main" aria-label="Game details">
        ${gameTabsHTML(game.id)}

        <div class="gd-tab-panel" id="gdp-overview" role="tabpanel" aria-labelledby="gdt-overview" data-gt-panel="overview">
          <h2 class="gd-h2" id="gd-about-title">About this game</h2>
          <div class="gd-panel gd-about">
            <p>There is no description for this game yet. It has no cover art, rating, reviews or play count. They will show up here when real game data is connected.</p>
          </div>

          ${yourStatsHTML(game.id)}

          ${yourHistoryHTML(game.id)}

          ${screenshotsStripHTML(game)}

          ${howToPlayHTML(game)}

          ${gameNotesHTML(game)}

          <section class="gd-related" aria-labelledby="gd-related-title">
            <div class="nh-head">
              <h2 id="gd-related-title">More games like this</h2>
              <a class="nh-see-all" href="#/genre/${esc(game.genre)}">All ${esc(genre.label)} games ${icon('chevron-right')}</a>
            </div>
            <div class="nh-grid nh-grid--related gd-related-grid">
              ${related.same.map((g, i) => relatedCard(g, i)).join('')}
              ${related.others.map((g, i) => relatedCard(g, related.same.length + i)).join('')}
            </div>
            <p class="gd-fine">${icon('info')} Same category first: ${esc(genre.label)}. ${related.others.length ? 'Other games fill the row because few games share this category.' : 'All of these games are in the same category.'}</p>
          </section>

          <div class="gd-more-slot">${playersAlsoLikedHTML(game, state.favorites)}</div>
        </div>

        <div class="gd-tab-panel" id="gdp-reviews" role="tabpanel" aria-labelledby="gdt-reviews" data-gt-panel="reviews" hidden>
          ${reviewsPanelHTML(game)}

          ${tipsSectionHTML(game)}
        </div>

        <div class="gd-tab-panel" id="gdp-scores" role="tabpanel" aria-labelledby="gdt-scores" data-gt-panel="scores" hidden>
          ${scoreboardHTML(game)}
        </div>

        <div class="gd-tab-panel" id="gdp-history" role="tabpanel" aria-labelledby="gdt-history" data-gt-panel="history" hidden>
          ${quickStatsHTML(game.id)}
          ${ratingCardHTML(game)}
          ${reviewCardHTML(game)}
          <p class="gd-fine">${icon('info')} Your plays, rating, review and notes for ${esc(game.title)} stay on this device. See <a class="genre-link" href="#/history">your full history</a>.</p>
        </div>
      </section>

      <aside class="gd-side" aria-label="More about this game">

        <div class="gd-side-links">
          <button type="button" data-action="open-report" data-context="game: ${esc(game.title)}">${icon('flag')}Report this game</button>
          <a class="gd-problem-btn" href="#/help?topic=game&game=${esc(game.id)}" data-report-game-link="${esc(game.id)}" title="Report a problem with this game">${icon('alert')}Report a problem</a>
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
      /* Tabs: Overview, Reviews & tips, High scores, Your history. The last tab stays for the visit. */
      const stopTabs = mountGameTabs(scope, game.id);
      /* Your rating: stars saved in this browser for this game. */
      const stopRating = mountRatingCard(scope, game);
      /* Your review: a short text saved in this browser for this game. */
      const stopReview = mountReviewCard(scope, game);
      /* Ratings & reviews panel: sort, stars filter and star breakdown. */
      const stopReviews = mountReviewsPanel(scope, game);
      /* Screenshots strip: thumbnails open a full-screen viewer with arrows and Escape. */
      const stopShots = mountScreenshots(scope, game);
      /* Leaderboard: top 5 local high scores and the "Add your score" form. */
      const stopScores = mountScoreboard(scope, game);
      /* Tips: the small "Add a tip" form and the saved list for this game. */
      const stopTips = mountTips(scope, game);
      /* Your notes: a text saved in this browser for this game. */
      const stopNotes = mountGameNotes(scope, game);

      /* Copy link: copies the full address of this game page. The label shows "Link copied" for 2 seconds. */
      /* Add to collection: a small dialog with checkboxes and a new-collection name field. */
      const colBtn = scope.querySelector('[data-gd-add-collection]');
      const onAddCollection = (event) => { event.preventDefault(); openAddToCollection(game); };
      if (colBtn) colBtn.addEventListener('click', onAddCollection);
      /* Status buttons: Want to play / Playing / Finished. Press the chosen one again to clear it. */
      const statusBtns = Array.from(scope.querySelectorAll('[data-gs-set]'));
      const statusNow = scope.querySelector('[data-gd-status-now]');
      const paintStatus = (current) => {
        statusBtns.forEach((btn) => {
          const on = btn.dataset.gsSet === current;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', String(on));
        });
        if (statusNow) statusNow.textContent = current ? `Status: ${statusLabel(current)}` : 'No status picked';
      };
      const onStatusClick = (event) => {
        const btn = event.target.closest && event.target.closest('[data-gs-set]');
        if (!btn) return;
        event.preventDefault();
        const pick = btn.dataset.gsSet;
        const next = getStatus(game.id) === pick ? '' : pick;
        setGameStatus(game.id, next);
        paintStatus(next);
      };
      if (statusBtns.length) scope.querySelector('.gd-status-btns').addEventListener('click', onStatusClick);
      /* Shuffle: open another random game from the catalog. */
      const shuffleBtn = scope.querySelector('[data-gd-shuffle]');
      const onShuffle = (event) => {
        event.preventDefault();
        const others = GAMES.filter((g) => g.id !== game.id);
        if (!others.length) return;
        const pick = others[Math.floor(Math.random() * others.length)];
        navigate(`/game/${pick.id}`);
      };
      if (shuffleBtn) shuffleBtn.addEventListener('click', onShuffle);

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
        if (statusBtns.length) scope.querySelector('.gd-status-btns').removeEventListener('click', onStatusClick);
        if (colBtn) colBtn.removeEventListener('click', onAddCollection);
        if (shuffleBtn) shuffleBtn.removeEventListener('click', onShuffle);
        if (copyBtn) copyBtn.removeEventListener('click', onCopy);
        if (webShareBtn) webShareBtn.removeEventListener('click', onWebShare);
        window.clearTimeout(copyTimer);
        stopTabs();
        stopRating();
        stopReview();
        stopReviews();
        stopShots();
        if (typeof stopScores === 'function') stopScores();
        if (typeof stopTips === 'function') stopTips();
        if (typeof stopNotes === 'function') stopNotes();
        setOpenFoot(false);
      };
    },
  };
}

function shareUrl(gameId) {
  const base = window.location.href.split('#')[0];
  return `${base}#/game/${gameId}`;
}
