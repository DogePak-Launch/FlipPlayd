// FlipPlayd — Discover: "Best rated" row (top 4 by average rating) and the minimum
// rating filter (Any, 3+, 4+) used with the existing filters and sort.
// The chosen minimum is kept in the link as #/discover?min=4 and added to the bar
// by mountDiscover (see discover.js).

import { icon, esc, gameCard, sectionHead } from '../ui.js';
import { GAMES } from '../data/games.js';

/* Top 4 games by average rating. A tie goes to more ratings, then more players. */
export function bestRatedGames(games = GAMES, limit = 4) {
  return games
    .filter((g) => g && Number.isFinite(Number(g.rating)))
    .slice()
    .sort((a, b) => (Number(b.rating) - Number(a.rating))
      || ((b.ratingsCount || 0) - (a.ratingsCount || 0))
      || ((b.players || 0) - (a.players || 0)))
    .slice(0, limit);
}

/* The minimum rating choices. '' means any rating. */
export const MIN_RATING_OPTIONS = [
  ['', 'Any'],
  ['3', '3+'],
  ['4', '4+'],
];

/* Read a minimum rating value from a link or a control. Anything else gives ''. */
export function readMinRating(value) {
  const v = String(value == null ? '' : value).trim();
  return MIN_RATING_OPTIONS.some(([key]) => key === v) ? v : '';
}

/* True when the game's average rating is at or above the minimum. '' lets every game through. */
export function meetsMinRating(game, min) {
  const m = readMinRating(min);
  if (!m) return true;
  const r = Number(game && game.rating);
  if (!Number.isFinite(r)) return false;
  return r >= Number(m);
}

/* The min-rating control for the Discover filter bar. The change handler is in discover.js. */
export function minRatingHTML(initial = '') {
  const min = readMinRating(initial);
  return `
      <div class="dsc-sort dsc-minrating" role="group" aria-label="Minimum rating">
        <span class="dsc-sort-icon" aria-hidden="true">${icon('star-fill')}</span>
        <span class="dsc-sort-label">Rating</span>
        <span class="dsc-min-opts">
          ${MIN_RATING_OPTIONS.map(([value, label]) => `<button class="chip chip-sm dsc-min-btn${min === value ? ' is-active' : ''}" type="button" data-dsc-min="${esc(value)}" aria-pressed="${min === value}">${esc(label)}</button>`).join('')}
        </span>
      </div>`;
}

/* The "Best rated" row: the top 4 games by average rating. */
export function bestRatedSectionHTML(state) {
  const list = bestRatedGames(GAMES, 4);
  if (!list.length) return '';
  return `
    <section class="dsc-row dsc-row--best" data-discover-row="best-rated" aria-labelledby="dsc-row-best-rated">
      ${sectionHead('Best rated', { iconName: 'star-fill', color: '#f0a020', subtitle: 'The top 4 games by average player rating in the demo catalog.' })}
      <div class="dsc-row-rail dsc-row-rail--best">${list.map((g, i) => `<div class="dsc-row-item dsc-row-item--best"><span class="dsc-best-rank" aria-label="Rank ${i + 1}">#${i + 1}</span>${gameCard(g, state)}</div>`).join('')}</div>
    </section>`;
}
