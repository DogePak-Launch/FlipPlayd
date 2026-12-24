// FlipPlayd — "More like this" row on the game page.
// Shown on every game page. Other games from the same category come first: most
// played first, then A to Z. When fewer than 4 games share the category, other top
// games from any category fill the row (most played first). Never the open game,
// never twice.
// Each card is the same card the Favorites and Recently played rows on Home use.

import { icon, esc, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAMES } from '../data/games.js';
import { store } from '../store.js';

const ART = 'assets/images/home-ui/';
const GENRE_ART = {
  adventure: ['featured-obby', 'rec-island'], social: ['rec-city', 'featured-hangout'], arcade: ['pvp-rainbow', 'featured-obby'],
  racing: ['featured-racers', 'pvp-sky'], creative: ['pvp-builders', 'rec-garden'], mystery: ['pvp-hide', 'pvp-defend'],
  roleplay: ['featured-town', 'rec-fashion'], sports: ['pvp-defend', 'featured-racers'], party: ['pvp-rainbow', 'featured-hangout'],
  horror: ['pvp-hide', 'pvp-defend'],
};

function mostPlayedFirst(a, b) {
  return (b.players || 0) - (a.players || 0)
    || String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' });
}

/* Up to 4 other games: same category first (most played first, then A to Z), then
   other games from any category (most played first) to fill the row. Never the open
   game, never twice. Returns [{ game, same }]. */
export function moreLikeThisPicks(game, games = GAMES) {
  if (!game) return [];
  const pool = games.filter((g) => g && g.id !== game.id);
  const seen = new Set([game.id]);
  const picks = [];
  pool.filter((g) => g.genre === game.genre).sort(mostPlayedFirst).forEach((g) => {
    if (picks.length >= 4 || seen.has(g.id)) return;
    seen.add(g.id);
    picks.push({ game: g, same: true });
  });
  pool.filter((g) => !seen.has(g.id)).sort(mostPlayedFirst).forEach((g) => {
    if (picks.length >= 4 || seen.has(g.id)) return;
    seen.add(g.id);
    picks.push({ game: g, same: false });
  });
  return picks;
}

/* Other games in the same category: most played first, then A to Z. Never the open game. */
export function moreLikeThis(game, games = GAMES) {
  if (!game) return [];
  return games
    .filter((g) => g.genre === game.genre && g.id !== game.id)
    .sort(mostPlayedFirst)
    .slice(0, 4);
}

/* Honest fine print: how many cards are from the same category. */
export function moreLikeThisFinePrint(genreLabel, total, sameCount) {
  const chips = `${total} game${total === 1 ? '' : 's'}`;
  if (sameCount === total) return `All ${chips} are from the same category (${genreLabel}), most played first.`;
  if (sameCount === 0) return `0 of ${chips} are from the same category (${genreLabel}). All are top games from other categories, most played first.`;
  return `${sameCount} of ${chips} ${sameCount === 1 ? 'is' : 'are'} from the same category (${genreLabel}), most played first. The rest are top games from other categories.`;
}

/* The row. Shown on every game page. */
export function moreLikeThisHTML(game, favorites = (store.state && store.state.favorites) || []) {
  const picks = moreLikeThisPicks(game);
  if (!picks.length) return '';
  const genre = genreOf(game.genre);
  const sameCount = picks.filter((p) => p.same).length;
  const cards = picks.map(({ game: g }) => {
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
          <p class="gd-fine">${icon('info')} ${esc(moreLikeThisFinePrint(genre.label, picks.length, sameCount))}</p>
        </section>`;
}
