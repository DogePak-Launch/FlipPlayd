// FlipPlayd — "Players also liked" row on the game page.
// Shown on every game page. Other games from the same category come first:
// highest player rating first, then most players, then A to Z. Other top games
// (best rating first, then players) from any category fill the row to 4 cards. Never the open
// game, never twice. Other categories are a different order from "More like this".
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

function bestFirst(a, b) {
  return ((b.rating || 0) - (a.rating || 0))
    || ((b.players || 0) - (a.players || 0))
    || String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' });
}

/* The row's games: same category first, then other top games from any category.
   Returns [{ game, same }] with 3 or 4 cards when the catalog has them. Never the open game, never twice. */
export function playersAlsoLikedPicks(game, games = GAMES) {
  if (!game) return [];
  const pool = games.filter((g) => g && g.id !== game.id);
  const seen = new Set([game.id]);
  const picks = [];
  /* Same category first: best rating, then players, then A to Z. */
  const same = pool.filter((g) => g.genre === game.genre).sort(bestFirst);
  if (same.length >= 4) return same.slice(0, 4).map((g) => ({ game: g, same: true }));
  same.forEach((g) => { seen.add(g.id); picks.push({ game: g, same: true }); });
  /* Other top games from any category fill the row to 4 cards: best rating, then players. */
  pool.filter((g) => !seen.has(g.id)).sort((a, b) => ((b.rating || 0) - (a.rating || 0))
    || ((b.players || 0) - (a.players || 0))
    || String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' })).forEach((g) => {
    if (picks.length >= 4 || seen.has(g.id)) return;
    seen.add(g.id);
    picks.push({ game: g, same: false });
  });
  return picks;
}

/* The games only, in row order. */
export function playersAlsoLiked(game, games = GAMES) {
  return playersAlsoLikedPicks(game, games).map((p) => p.game);
}

/* Honest fine print for the cards shown: how many are from the same category. */
export function alsoLikedFinePrint(genreLabel, total, sameCount) {
  const chips = `${total} game${total === 1 ? '' : 's'}`;
  if (total === 0) return 'No other games to show yet.';
  if (sameCount === total) return `All ${chips} are from the same category (${genreLabel}), sorted by rating and players.`;
  if (sameCount === 0) return `0 of ${chips} are from the same category (${genreLabel}). All are top games from other categories, sorted by rating and players.`;
  return `${sameCount} of ${chips} ${sameCount === 1 ? 'is' : 'are'} from the same category (${genreLabel}), sorted by rating and players. The rest are top games from other categories.`;
}

/* The row. Shown on every game page. */
export function playersAlsoLikedHTML(game, favorites = (store.state && store.state.favorites) || []) {
  const picks = playersAlsoLikedPicks(game);
  if (!picks.length) return '';
  const genre = genreOf(game.genre);
  const sameCount = picks.filter((p) => p.same).length;
  const cards = picks.map(({ game: g }) => {
    const badge = myRatingBadge(g).replace('class="my-rate"', 'class="my-rate mlt-rate"');
    const art = GENRE_ART[g.genre] || GENRE_ART.adventure;
    const fav = favorites.includes(g.id);
    const ratingText = g.rating != null ? `${g.rating.toFixed(1)} ${icon('star-fill')}` : '';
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
      <p class="nh-card-detail">${ratingText ? `<span class="pal-rate">${ratingText}</span> · ` : ''}${compact(g.players)} playing</p>
    </article>`;
  }).join('');
  return `
        <section class="gd-more gd-also" data-gd-also aria-labelledby="gd-also-title">
          <div class="nh-head"><h2 id="gd-also-title">Players also liked</h2><a class="nh-see-all" href="#/category/${esc(game.genre)}">All ${esc(genre.label)} games ${icon('chevron-right')}</a></div>
          <div class="nh-grid nh-grid--favorites gd-more-grid">${cards}</div>
          <p class="gd-fine">${icon('info')} ${esc(alsoLikedFinePrint(genre.label, picks.length, sameCount))}</p>
        </section>`;
}
