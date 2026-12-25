// FlipPlayd — "Because you liked <genre>" row on Discover.
// The genre comes from the most recently played game. Games from that genre come first,
// then top games from other genres fill the row. The row hides itself when the player
// has no plays yet. Read-only: it never changes saved data.

import { icon, esc, genreOf, gameCard, sectionHead } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { store, getRecent } from '../store.js';

const SHOWN = 4;

function byName(a, b) {
  return String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' }) || String(a.id).localeCompare(String(b.id));
}

/* The most recently played game, or null. */
export function lastPlayedGame(recent = getRecent()) {
  for (const id of recent || []) {
    if (GAME_MAP[id]) return GAME_MAP[id];
  }
  return null;
}

/* Picks for the row: [{ game, same }]. Same genre first, then other top games. */
export function discoverBecausePicks(base, games = GAMES) {
  if (!base || !base.id) return [];
  const seen = new Set([base.id]);
  const picks = [];
  games.filter((g) => g.genre === base.genre).sort(byName).forEach((g) => {
    if (picks.length >= SHOWN || seen.has(g.id)) return;
    seen.add(g.id);
    picks.push({ game: g, same: true });
  });
  games.filter((g) => g.genre !== base.genre).sort(byName).forEach((g) => {
    if (picks.length >= SHOWN || seen.has(g.id)) return;
    seen.add(g.id);
    picks.push({ game: g, same: false });
  });
  return picks;
}

/* The row for Discover. Returns '' when the player has no plays yet. */
export function discoverBecauseSection(recent = getRecent(), state = store.state) {
  const base = lastPlayedGame(recent);
  if (!base) return '';
  const picks = discoverBecausePicks(base);
  if (!picks.length) return '';
  const genre = genreOf(base.genre);
  const sameCount = picks.filter((p) => p.same).length;
  const fine = sameCount >= picks.length
    ? `All ${picks.length} games are from ${genre.label}.`
    : sameCount
      ? `${sameCount} of ${picks.length} games ${sameCount === 1 ? 'is' : 'are'} from ${genre.label}. The rest are top games from other genres.`
      : `Top games from other genres, because ${genre.label} has no other game yet.`;
  return `
    <section class="home-section dsc-section" data-discover-because data-because-genre="${esc(base.genre)}" aria-labelledby="dsc-because-title">
      ${sectionHead(`Because you liked ${genre.label}`, { iconName: genre.icon || 'sparkles', color: genre.color || '#16b889', subtitle: `Based on the last game you played (${base.title}).`, href: `#/genre/${esc(base.genre)}`, linkLabel: `All ${genre.label} games` })}
      <div class="game-grid dsc-because-grid">${picks.map((p) => gameCard(p.game, state)).join('')}</div>
      <p class="nh-continue-fine">${icon('info')} ${esc(fine)}</p>
    </section>`;
}
