// FlipPlayd — "Genre spotlight of the day": one genre and three games.
// The genre comes from the day number, so it changes each day and is the same
// on the Discover page and the Pulse page. Only genres with two or more games
// take a turn. The genre's own games come first; when the genre has fewer than
// three games, the rest are top games from other genres and the words say so.

import { icon, esc, gameCard } from '../ui.js';
import { GAMES, GENRES } from '../data/games.js';

const DAY_MS = 86400000;
const SHOWN = 3;

/* Whole days since 1970-01-01 for the local date. */
function localDayIndex(date = new Date()) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/* Genres with at least two games in the catalog. */
function spotlightGenres() {
  return GENRES.filter((g) => GAMES.filter((game) => game.genre === g.slug).length >= 2);
}

/* Today's spotlight: { slug, label, blurb, icon, color, games, ownCount, otherCount }. */
export function spotlightOfDay(date = new Date()) {
  const list = spotlightGenres();
  if (!list.length) return null;
  const idx = ((localDayIndex(date) % list.length) + list.length) % list.length;
  const genre = list[idx];
  const own = GAMES.filter((game) => game.genre === genre.slug).slice(0, SHOWN);
  /* Top games from other genres fill the rest: catalog order, same genre skipped. */
  const others = GAMES.filter((game) => game.genre !== genre.slug).slice(0, SHOWN - own.length);
  return {
    slug: genre.slug, label: genre.label, blurb: genre.blurb, icon: genre.icon, color: genre.color,
    games: [...own, ...others], ownCount: own.length, otherCount: others.length,
  };
}

/* The count words for the spotlight, so they always match the cards shown. */
export function spotlightCopy(spot) {
  if (!spot) return '';
  const total = spot.games.length;
  if (spot.otherCount === 0) {
    return `${total} ${total === 1 ? 'game' : 'games'} from ${spot.label}, picked fresh each day.`;
  }
  const rest = spot.otherCount === 1
    ? 'The other one is a top game from another genre.'
    : `The other ${spot.otherCount} are top games from other genres.`;
  return `${spot.ownCount} of these ${total} games ${spot.ownCount === 1 ? 'is' : 'are'} from ${spot.label}. ${rest} Picked fresh each day.`;
}

function spotlightHTML(state, date, attrs) {
  const spot = spotlightOfDay(date);
  if (!spot || !spot.games.length) return '';
  return `
    <section class="gsp-band${attrs.className ? ` ${attrs.className}` : ''}" ${attrs.root}="${esc(spot.slug)}" style="--gsp-color:${esc(spot.color || '#16b889')}" aria-labelledby="${esc(attrs.titleId)}">
      <div class="gsp-head">
        <span class="gsp-icon" aria-hidden="true">${icon(spot.icon || 'sparkles')}</span>
        <div class="gsp-copy">
          <p class="eyebrow">${icon('sparkles')} GENRE SPOTLIGHT OF THE DAY</p>
          <h2 id="${esc(attrs.titleId)}">${esc(spot.label)}</h2>
          <p>${esc(spot.blurb || '')} ${esc(spotlightCopy(spot))}</p>
        </div>
        <a class="btn btn-ghost btn-sm" href="#/genre/${esc(spot.slug)}">Open the genre ${icon('arrow-right')}</a>
      </div>
      <div class="game-grid gsp-grid">${spot.games.map((g) => gameCard(g, state)).join('')}</div>
    </section>`;
}

/* The band for Discover. */
export function genreSpotlightBandHTML(state, date = new Date()) {
  return spotlightHTML(state, date, { root: 'data-genre-spotlight', titleId: 'gsp-title' });
}

/* The same block on the Pulse page. */
export function pulseSpotlightHTML(state, date = new Date()) {
  return spotlightHTML(state, date, { root: 'data-pulse-spotlight', titleId: 'pl-spot-title', className: 'pl-spot' });
}
