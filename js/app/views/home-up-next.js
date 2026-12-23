// FlipPlayd — "Up next" row on Home: the games saved with "Save for later".
// Same game cards as the Favorites row, with an "x" on each card to take that
// game out of the queue. The whole row is hidden when the queue is empty.

import { icon, esc, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { readPlayLater } from './play-later.js';
import { rowMenuHTML } from './home-rows.js';

const ART = 'assets/images/home-ui/';
const GENRE_ART = {
  adventure: ['featured-obby', 'rec-island'], social: ['rec-city', 'featured-hangout'], arcade: ['pvp-rainbow', 'featured-obby'],
  racing: ['featured-racers', 'pvp-sky'], creative: ['pvp-builders', 'rec-garden'], mystery: ['pvp-hide', 'pvp-defend'],
  roleplay: ['featured-town', 'rec-fashion'], sports: ['pvp-defend', 'featured-racers'], party: ['pvp-parkour', 'featured-hangout'],
  horror: ['pvp-hide', 'pvp-defend'],
};

function knownGame(id) {
  return Boolean(GAME_MAP[id]);
}

/* The saved games in queue order. Unknown ids and bad data are skipped. */
export function upNextGames() {
  return readPlayLater(knownGame).map((id) => GAME_MAP[id]).filter(Boolean);
}

function favState(game) {
  return (store.state.favorites || []).includes(game.id);
}

function cardHTML(game) {
  const genre = genreOf(game.genre);
  const art = GENRE_ART[game.genre] || GENRE_ART.adventure;
  const fav = favState(game);
  const title = esc(game.title);
  return `
    <article class="nh-card nh-card--favorite nh-card--upnext" data-game-card="${esc(game.id)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge" style="--gd-accent:${esc(game.accent)}">
        <a class="nh-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${title}">
          <span class="nh-art"><img class="nh-art-back" src="${ART}${art[0]}.webp" alt="" width="228" height="139" loading="lazy" decoding="async"><img class="nh-art-mark" src="${esc(game.image)}" alt="${title} key art" width="228" height="139" loading="lazy" decoding="async"></span>
        </a>
        <button class="nh-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="nh-fav-${esc(game.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${title} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
        <button class="upn-x" type="button" data-action="remove-play-later" data-id="${esc(game.id)}" aria-label="Remove ${title} from Up next" title="Remove from Up next">${icon('x')}</button>
        ${myRatingBadge(game)}
      </div>
      <a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genre.label)} · ${compact(game.players)} playing</p>
    </article>`;
}

function rowHTML(games) {
  const body = games.length
    ? `<div class="nh-grid nh-grid--favorites nh-grid--upnext">${games.map(cardHTML).join('')}</div>`
    : '';
  return `
        <section class="nh-section nh-section--upnext" data-nh-upnext aria-labelledby="nh-upnext-title"${games.length ? '' : ' hidden'}>
          <div class="nh-head"><h2 id="nh-upnext-title">${icon('bookmark')}Up next${games.length ? ` <span class="nh-count">${games.length}</span>` : ''}</h2><div class="nh-head-tools"><button class="upn-clear" type="button" data-action="clear-play-later">Clear</button>${rowMenuHTML('upnext', 'Up next')}</div></div>
          ${body}
        </section>`;
}

/* The row sits right under "Recently played" on Home. It stays hidden while the queue is empty. */
export function upNextSection() {
  return rowHTML(upNextGames());
}

/* Redraw the row in place after the queue changes. An empty queue hides the row. */
export function syncUpNextRow() {
  const row = document.querySelector('[data-nh-upnext]');
  if (!row) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = rowHTML(upNextGames()).trim();
  const next = wrap.firstElementChild;
  if (!next) return;
  row.innerHTML = next.innerHTML;
  row.hidden = next.hidden;
}
