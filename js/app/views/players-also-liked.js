// FlipPlayd — "Players also liked" row on the game page.
// Shown on every game page. Other games from the same category come first:
// highest player rating first, then most players, then A to Z. Other top games
// (best rating first, then players) from any category fill the row to 4 cards. Never the open
// game, never twice. Other categories are a different order from "More like this".
// Each card is the same card the Favorites and Recently played rows on Home use.

import { icon, esc, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAMES } from '../data/games.js';
import { store } from '../store.js';

function bestFirst(a, b) {
  return String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' });
}

/* The row's games: same category first, then other games from any category.
   Returns [{ game, same }] with 3 or 4 cards when the catalog has them. Never the open game, never twice. */
export function playersAlsoLikedPicks(game, games = GAMES) {
  if (!game) return [];
  const pool = games.filter((g) => g && g.id !== game.id);
  const seen = new Set([game.id]);
  const picks = [];
  /* Same category first: A to Z. */
  const same = pool.filter((g) => g.genre === game.genre).sort(bestFirst);
  if (same.length >= 4) return same.slice(0, 4).map((g) => ({ game: g, same: true }));
  same.forEach((g) => { seen.add(g.id); picks.push({ game: g, same: true }); });
  /* Other games from any category fill the row to 4 cards: A to Z. */
  pool.filter((g) => !seen.has(g.id)).sort((a, b) => String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' })).forEach((g) => {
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
  if (sameCount === total) return `All ${chips} are from the same category (${genreLabel}), in catalog order.`;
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
    const fav = favorites.includes(g.id);
    return `
    <article class="nh-card nh-card--favorite" data-game-card="${esc(g.id)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge placeholder-art">
        <a class="nh-art-link" href="#/game/${esc(g.id)}" aria-label="Open ${esc(g.title)}">
          <span class="nh-art placeholder-art"></span>
        </a>
        <button class="nh-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(g.id)}" data-focus-key="nh-fav-${esc(g.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(g.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
        ${badge || ''}
      </div>
      <a class="nh-card-link" href="#/game/${esc(g.id)}"><h3>${icon(genreOf(g.genre).icon)}<span>${esc(g.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genreOf(g.genre).label)}</p>
    </article>`;
  }).join('');
  return `
        <section class="gd-more gd-also" data-gd-also aria-labelledby="gd-also-title">
          <div class="nh-head"><h2 id="gd-also-title">Players also liked</h2><a class="nh-see-all" href="#/category/${esc(game.genre)}">All ${esc(genre.label)} games ${icon('chevron-right')}</a></div>
          <div class="nh-grid nh-grid--favorites gd-more-grid">${cards}</div>
          <p class="gd-fine">${icon('info')} ${esc(alsoLikedFinePrint(genre.label, picks.length, sameCount))}</p>
        </section>`;
}
