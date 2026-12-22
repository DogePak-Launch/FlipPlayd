// FlipPlayd — "More like this" row on the game page.
// Up to 4 other games from the same category. Most played first, then A to Z.
// Each card is the same card the Favorites and Recently played rows on Home use.

import { icon, esc, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAMES } from '../data/games.js';
import { store } from '../store.js';

const ART = 'assets/images/home-ui/';
const GENRE_ART = {
  adventure: ['featured-obby', 'rec-island'], social: ['rec-city', 'featured-hangout'], arcade: ['pvp-rainbow', 'featured-obby'],
  racing: ['featured-racers', 'pvp-sky'], creative: ['pvp-builders', 'rec-garden'], mystery: ['pvp-hide', 'pvp-defend'],
  roleplay: ['featured-town', 'rec-fashion'], sports: ['pvp-defend', 'featured-racers'], party: ['pvp-parkour', 'featured-hangout'],
  horror: ['pvp-hide', 'pvp-defend'],
};

/* Other games in the same category: most played first, then A to Z. Never the open game. */
export function moreLikeThis(game, games = GAMES) {
  if (!game) return [];
  return games
    .filter((g) => g.genre === game.genre && g.id !== game.id)
    .sort((a, b) => (b.players || 0) - (a.players || 0)
      || String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' }))
    .slice(0, 4);
}

/* The row. Returns '' when fewer than 2 other games share the category, so no empty box is drawn. */
export function moreLikeThisHTML(game, favorites = store.state.favorites || []) {
  const list = moreLikeThis(game);
  if (list.length < 2) return '';
  const genre = genreOf(game.genre);
  const cards = list.map((g) => {
    const badge = myRatingBadge(g).replace('class="my-rate"', 'class="my-rate mlt-rate"');
    const art = GENRE_ART[g.genre] || GENRE_ART.adventure;
    const fav = favorites.includes(g.id);
    return `
    <article class="nh-card nh-card--favorite" data-game-card="${esc(g.id)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge" style="--gd-accent:${esc(g.accent)}">
        <a class="nh-art-link" href="#/game/${esc(g.id)}" aria-label="Open ${esc(g.title)}">
          <span class="nh-art"><img class="nh-art-back" src="${ART}${art[0]}.webp" alt="" width="228" height="139" loading="lazy" decoding="async"><img class="nh-art-mark" src="${esc(g.image)}" alt="${esc(g.title)} key art" width="228" height="139" loading="lazy" decoding="async"></span>
        </a>
        <button class="nh-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(g.id)}" data-focus-key="nh-fav-${esc(g.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(g.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
        ${badge || ''}
      </div>
      <a class="nh-card-link" href="#/game/${esc(g.id)}"><h3>${icon(genreOf(g.genre).icon)}<span>${esc(g.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genreOf(g.genre).label)} · ${compact(g.players)} playing</p>
    </article>`;
  }).join('');
  return `
        <section class="gd-more" data-gd-more aria-labelledby="gd-more-title">
          <div class="nh-head"><h2 id="gd-more-title">More like this</h2><a class="nh-see-all" href="#/category/${esc(game.genre)}">All ${esc(genre.label)} games ${icon('chevron-right')}</a></div>
          <div class="nh-grid nh-grid--favorites gd-more-grid">${cards}</div>
        </section>`;
}
