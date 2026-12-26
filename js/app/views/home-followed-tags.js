// FlipPlayd — Home row "Tags you follow".
// Shows the tags the player follows (saved in flipplayd:followtags:v1) with the number
// of games for each. The row stays hidden when no tag is followed.

import { icon, esc } from '../ui.js';
import { TAG_MAP, gamesByTag } from '../data/games.js';
import { readFollowedTags } from './game-tags.js';
import { rowMenuHTML } from './home-rows.js';

export function followedTagsHTML() {
  const slugs = readFollowedTags();
  if (!slugs.length) return '';
  const tags = slugs.map((slug) => TAG_MAP[slug]).filter(Boolean).map((t) => ({ ...t, count: gamesByTag(t.slug).length }));
  if (!tags.length) return '';
  return `
        <section class="nh-section ft-section" data-followed-tags data-home-row="followtags" aria-labelledby="ft-title">
          <div class="nh-head"><h2 id="ft-title">Tags you follow <span class="nh-count">${tags.length}</span></h2><div class="nh-head-tools"><a class="nh-see-all" href="#/games">All games ${icon('chevron-right')}</a>${rowMenuHTML('followtags', 'Tags you follow')}</div></div>
          <div class="ft-chips" role="list" aria-label="Tags you follow">
            ${tags.map((t) => `<a class="ft-chip" role="listitem" href="#/tag/${esc(t.slug)}" data-followed-tag="${esc(t.slug)}"><span class="tag-chip-hash" aria-hidden="true">#</span><span class="ft-chip-label">${esc(t.label)}</span><span class="ft-count">${t.count} ${t.count === 1 ? 'game' : 'games'}</span></a>`).join('')}
          </div>
        </section>`;
}
