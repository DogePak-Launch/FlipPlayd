// FlipPlayd — "Genre spotlight of the day": one genre and three of its games.
// The genre comes from the day number, so it changes each day and is the same
// on the Discover page and the Pulse page. The games come from the catalog.

import { icon, esc, gameCard } from '../ui.js';
import { CATEGORIES, GAME_MAP } from '../data/games.js';

const DAY_MS = 86400000;

/* Whole days since 1970-01-01 for the local date. */
function localDayIndex(date = new Date()) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/* Today's spotlight: { slug, label, blurb, icon, color, games }. */
export function spotlightOfDay(date = new Date()) {
  const list = CATEGORIES;
  const idx = ((localDayIndex(date) % list.length) + list.length) % list.length;
  const cat = list[idx];
  const games = cat.games.map((id) => GAME_MAP[id]).filter(Boolean).slice(0, 3);
  return { slug: cat.slug, label: cat.label, blurb: cat.blurb, icon: cat.icon, color: cat.color, games };
}

/* The band for Discover: a heading, the genre link and three game cards. */
export function genreSpotlightBandHTML(state, date = new Date()) {
  const spot = spotlightOfDay(date);
  if (!spot.games.length) return '';
  return `
    <section class="gsp-band" data-genre-spotlight="${esc(spot.slug)}" style="--gsp-color:${esc(spot.color || '#16b889')}" aria-labelledby="gsp-title">
      <div class="gsp-head">
        <span class="gsp-icon" aria-hidden="true">${icon(spot.icon || 'sparkles')}</span>
        <div class="gsp-copy">
          <p class="eyebrow">${icon('sparkles')} GENRE SPOTLIGHT OF THE DAY</p>
          <h2 id="gsp-title">${esc(spot.label)}</h2>
          <p>${esc(spot.blurb || '')} Three games from this genre, picked fresh each day.</p>
        </div>
        <a class="btn btn-ghost btn-sm" href="#/genre/${esc(spot.slug)}">Open the genre ${icon('arrow-right')}</a>
      </div>
      <div class="game-grid gsp-grid">${spot.games.map((g) => gameCard(g, state)).join('')}</div>
    </section>`;
}
