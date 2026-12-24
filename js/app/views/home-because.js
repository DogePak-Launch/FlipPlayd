// FlipPlayd — "Because you played <game>" row on Home.
// Sits under "Continue playing". Four games: the same category as the last game the
// player started first (best rating, then players, then A to Z), then other top games
// from any category to fill to 4 cards (best rating, then players). Never the game
// that was played, never twice. The row hides itself when the player has no recent game.
// Read-only: it never changes saved data.

import { esc, icon, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { getRecent } from '../store.js';
import { rowMenuHTML } from './home-rows.js';

function bestFirst(a, b) {
  return String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' });
}

/* The last game the player started (the newest entry of the recently played list), or null. */
export function becauseBaseGame(recent = getRecent()) {
  for (const id of recent || []) {
    if (GAME_MAP[id]) return GAME_MAP[id];
  }
  return null;
}

/* Four games for the row: [{ game, same }]. Same category first, then other top games. */
export function becauseYouPlayedPicks(base, games = GAMES) {
  if (!base || !base.id) return [];
  const pool = games.filter((g) => g && g.id !== base.id);
  const seen = new Set([base.id]);
  const picks = [];
  pool.filter((g) => g.genre === base.genre).sort(bestFirst).forEach((g) => {
    if (picks.length >= 4 || seen.has(g.id)) return;
    seen.add(g.id);
    picks.push({ game: g, same: true });
  });
  pool.filter((g) => !seen.has(g.id)).sort(bestFirst).forEach((g) => {
    if (picks.length >= 4 || seen.has(g.id)) return;
    seen.add(g.id);
    picks.push({ game: g, same: false });
  });
  return picks;
}

function cardHTML(g) {
  const genre = genreOf(g.genre);
  const badge = myRatingBadge(g);
  return `
    <article class="nh-card nh-card--favorite nh-card--because" data-game-card="${esc(g.id)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge placeholder-art">
        <a class="nh-art-link" href="#/game/${esc(g.id)}" aria-label="Open ${esc(g.title)}">
          <span class="nh-art placeholder-art"></span>
        </a>
        ${badge}
      </div>
      <a class="nh-card-link" href="#/game/${esc(g.id)}"><h3>${icon(genre.icon)}<span>${esc(g.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genre.label)}</p>
    </article>`;
}

/* The row for Home. Returns '' when the player has no recent game. */
export function becauseYouPlayedSection(recent = getRecent()) {
  const base = becauseBaseGame(recent);
  if (!base) return '';
  const picks = becauseYouPlayedPicks(base);
  if (!picks.length) return '';
  const sameCount = picks.filter((p) => p.same).length;
  const genre = genreOf(base.genre);
  const fine = sameCount
    ? `${sameCount} of ${picks.length} games ${sameCount === 1 ? 'is' : 'are'} from the same category (${genre.label}). The rest are games from other categories.`
    : `All ${picks.length} games are from other categories (${genre.label} has no other game yet).`;
  return `
        <section class="nh-section nh-section--because" data-nh-because data-because-base="${esc(base.id)}" aria-labelledby="nh-because-title">
          <div class="nh-head"><h2 id="nh-because-title">Because you played ${esc(base.title)}</h2><div class="nh-head-tools"><a class="nh-see-all" href="#/discover?cat=${esc(base.genre)}">${esc(genre.label)} games ${icon('chevron-right')}</a>${rowMenuHTML('because', 'Because you played')}</div></div>
          <div class="nh-grid nh-grid--favorites nh-grid--because">${picks.map((p) => cardHTML(p.game)).join('')}</div>
          <p class="nh-continue-fine">${icon('info')} ${esc(fine)}</p>
        </section>`;
}
