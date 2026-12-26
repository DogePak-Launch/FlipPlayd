// FlipPlayd — "Recently played tags" row on Discover.
// The tags come from the last 5 games the player played (flipplayd:recent:v1),
// newest game first, with no duplicate tags. Each tag is a chip that links to
// #/tag/<tag>. The row hides itself when the player has no plays yet.
// Read-only: it never changes saved data.

import { icon, esc, sectionHead } from '../ui.js';
import { GAME_MAP, TAG_MAP, tagsOf } from '../data/games.js';
import { getRecent } from '../store.js';

const RECENT_GAMES = 5;

/* Tag slugs from the last 5 played games, newest first, no duplicates. */
export function recentPlayedTags(recent = getRecent()) {
  const slugs = [];
  (recent || []).slice(0, RECENT_GAMES).forEach((id) => {
    const game = GAME_MAP[id];
    if (!game) return;
    tagsOf(game).forEach((t) => {
      const slug = typeof t === 'string' ? t : (t && t.slug);
      if (slug && TAG_MAP[slug] && !slugs.includes(slug)) slugs.push(slug);
    });
  });
  return slugs;
}

/* The row for Discover. Returns '' when the player has no plays yet. */
export function discoverRecentTagsSection(recent = getRecent()) {
  const slugs = recentPlayedTags(recent);
  if (!slugs.length) return '';
  const count = Math.min(RECENT_GAMES, (recent || []).filter((id) => GAME_MAP[id]).length);
  return `
    <section class="home-section dsc-section dsc-recent-tags" data-discover-recent-tags aria-label="Recently played tags">
      ${sectionHead('Recently played tags', { iconName: 'tag', color: '#16b889', subtitle: `Tags from the last ${count} ${count === 1 ? 'game' : 'games'} you played. Open a tag to see every game with it.` })}
      <div class="dsc-rt-chips" role="list">${slugs.map((slug) => `<a class="tag-chip dsc-rt-chip" role="listitem" href="#/tag/${esc(slug)}" data-recent-tag="${esc(slug)}"><span class="tag-chip-hash" aria-hidden="true">#</span>${esc(TAG_MAP[slug].label)}</a>`).join('')}</div>
      <p class="nh-continue-fine dsc-rt-fine">${icon('info')} Tags come from the last ${RECENT_GAMES} games you played on this device.</p>
    </section>`;
}
