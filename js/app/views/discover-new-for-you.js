// FlipPlayd — "Trending tags" strip and "New for you" row on Discover.
// Trending tags: the top 6 tags by number of games in the catalog. Each chip links to #/tag/<tag>.
// New for you: games that share tags with the games in your favorites. The fine print
// says why the row is there. Read-only: it never changes saved data.

import { icon, esc, gameCard, sectionHead } from '../ui.js';
import { GAMES, GAME_MAP, TAG_MAP, usedTags } from '../data/games.js';
import { store } from '../store.js';

const TOP_TAGS = 6;
const NEW_PICKS = 4;

/* The top tags by game count, highest first. A tie goes to the label A to Z. */
export function trendingTags(limit = TOP_TAGS) {
  return usedTags()
    .slice()
    .sort((a, b) => (b.count - a.count) || String(a.label).localeCompare(String(b.label)))
    .slice(0, limit);
}

/* The "Trending tags" strip. Hidden when the catalog has no tags. */
export function trendingTagsHTML() {
  const tags = trendingTags();
  if (!tags.length) return '';
  return `
    <section class="dsc-tt home-section" data-dsc-trending-tags aria-label="Trending tags">
      <div class="dsc-tt-head">
        <span class="dsc-sec-icon dsc-tt-icon" aria-hidden="true">${icon('tag')}</span>
        <div>
          <h2 id="dsc-tt-title">Trending tags</h2>
          <p>The 6 tags with the most games. Pick one to see every game with that tag.</p>
        </div>
      </div>
      <div class="dsc-tt-row" role="list">
        ${tags.map((t) => `<a class="tag-chip dsc-tt-chip" role="listitem" href="#/tag/${esc(t.slug)}" data-trending-tag="${esc(t.slug)}" title="See every game tagged ${esc(t.label)}"><span class="tag-chip-hash" aria-hidden="true">#</span>${esc(t.label)}<span class="tag-chip-n">${t.count}</span></a>`).join('')}
      </div>
    </section>`;
}

/* Tags of the favorite games, with how many of your favorites use each tag. */
export function favoriteTagCounts(state = store.state) {
  const favGames = (state && Array.isArray(state.favorites) ? state.favorites : [])
    .map((id) => GAME_MAP[id])
    .filter(Boolean);
  const counts = new Map();
  favGames.forEach((g) => {
    (g.tags || []).forEach((t) => {
      if (TAG_MAP[t]) counts.set(t, (counts.get(t) || 0) + 1);
    });
  });
  return { favGames, counts };
}

/* Games for "New for you": not already a favorite, shares at least one tag with a favorite.
   Most shared tags first, then title A to Z. */
export function newForYouPicks(state = store.state, games = GAMES, limit = NEW_PICKS) {
  const { favGames, counts } = favoriteTagCounts(state);
  if (!favGames.length || !counts.size) return { picks: [], tags: [], favGames };
  const favIds = new Set(favGames.map((g) => g.id));
  const picks = games
    .filter((g) => !favIds.has(g.id))
    .map((g) => ({ game: g, shared: (g.tags || []).filter((t) => counts.has(t)) }))
    .filter((p) => p.shared.length)
    .sort((a, b) => (b.shared.length - a.shared.length)
      || String(a.game.title).localeCompare(String(b.game.title))
      || String(a.game.id).localeCompare(String(b.game.id)))
    .slice(0, limit);
  const tags = [...counts.keys()]
    .sort((a, b) => (counts.get(b) - counts.get(a)) || String(TAG_MAP[a].label).localeCompare(String(TAG_MAP[b].label)))
    .map((slug) => ({ slug, label: TAG_MAP[slug].label, count: counts.get(slug) }));
  return { picks, tags, favGames };
}

/* The "New for you" row. Returns '' when there are no favorites or no games to show. */
export function newForYouSection(state = store.state) {
  const { picks, tags } = newForYouPicks(state);
  if (!picks.length) return '';
  const tagText = tags.slice(0, 3).map((t) => `#${t.label}`).join(', ');
  return `
    <section class="home-section dsc-section dsc-nfy" data-discover-new-for-you aria-label="New for you">
      ${sectionHead('New for you', { iconName: 'sparkles', color: '#7c6cff', subtitle: 'Games that share tags with the games you favorite.' })}
      <div class="game-grid dsc-nfy-grid" data-nfy-grid>${picks.map((p) => gameCard(p.game, state)).join('')}</div>
      <p class="nh-continue-fine dsc-nfy-fine" data-nfy-fine>${icon('info')} Built from the tags of your favorite games (${esc(tagText)}). Add or remove favorites to change this row.</p>
    </section>`;
}
