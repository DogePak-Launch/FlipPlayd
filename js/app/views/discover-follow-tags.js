// FlipPlayd — "Because you follow #tag" rows on Discover.
// One row for each tag the player follows (flipplayd:followtags:v1), newest first,
// with up to two rows. Each row holds real games from that tag, a fine print line
// and a link to the tag page. The rows hide themselves when no tag is followed.
// Read-only: it never changes saved data.

import { icon, esc, gameCard, sectionHead } from '../ui.js';
import { TAG_MAP, gamesByTag } from '../data/games.js';
import { readFollowedTags } from './game-tags.js';
import { store } from '../store.js';

const MAX_ROWS = 2;
const ROW_GAMES = 4;

/* The followed tags to show, newest first: [{ tag, games, total }], max 2 rows. */
export function discoverFollowTagsPicks(slugs = readFollowedTags()) {
  const out = [];
  (slugs || []).forEach((slug) => {
    if (out.length >= MAX_ROWS) return;
    const info = TAG_MAP[slug];
    if (!info) return;
    const all = gamesByTag(slug);
    const games = all.slice(0, ROW_GAMES);
    if (!games.length) return;
    out.push({ tag: info, games, total: all.length });
  });
  return out;
}

/* The rows for Discover. Returns '' when the player follows no tag with games. */
export function discoverFollowTagsSection(state = store.state) {
  const rows = discoverFollowTagsPicks();
  if (!rows.length) return '';
  return rows.map(({ tag, games, total }) => {
    const shown = games.length;
    const fine = shown >= total
      ? `All ${total} ${total === 1 ? 'game' : 'games'} tagged #${tag.label}. You follow this tag on this device.`
      : `The first ${shown} of ${total} games tagged #${tag.label}. You follow this tag on this device.`;
    return `
    <section class="home-section dsc-section dsc-follow-tags" data-discover-follow-tag="${esc(tag.slug)}" aria-label="Because you follow ${esc(tag.label)}">
      ${sectionHead(`Because you follow #${tag.label}`, { iconName: 'tag', color: '#16b889', subtitle: `Games with the tag #${tag.label} from the tags you follow.`, href: `#/tag/${esc(tag.slug)}`, linkLabel: `Open #${tag.label}` })}
      <div class="game-grid dsc-follow-grid">${games.map((g) => gameCard(g, state)).join('')}</div>
      <p class="nh-continue-fine dsc-follow-fine">${icon('info')} ${esc(fine)}</p>
    </section>`;
  }).join('');
}
