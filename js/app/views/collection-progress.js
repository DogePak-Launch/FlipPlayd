// FlipPlayd — Collection progress: how many games in a collection are played.
// A game counts as played when it is in the Recently played list, has a play count
// larger than zero, or has an entry in the saved play log. Read-only: it never changes
// saved data. "Play unplayed" adds the games not played yet to the play queue.
// Unknown ids are skipped, so the rest of the page keeps working.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { getRecent } from '../store.js';
import { readPlays, readPlayLog } from './home-most-played.js';

/* All known game ids the player has played on this device, as a Set. */
export function playedGameIds() {
  const played = new Set();
  getRecent().forEach((id) => { if (GAME_MAP[id]) played.add(id); });
  const plays = readPlays();
  Object.keys(plays).forEach((id) => { if (GAME_MAP[id] && plays[id] > 0) played.add(id); });
  const log = readPlayLog();
  Object.keys(log).forEach((id) => {
    if (GAME_MAP[id] && Array.isArray(log[id]) && log[id].length) played.add(id);
  });
  return played;
}

/* Known game ids in the list, in order, without duplicates. */
function cleanIds(gameIds) {
  if (!Array.isArray(gameIds)) return [];
  return [...new Set(gameIds.filter((id) => typeof id === 'string' && GAME_MAP[id]))];
}

/* { total, played, unplayed: [gameId, ...] } for the games in a collection. */
export function collectionProgress(gameIds) {
  const ids = cleanIds(gameIds);
  const playedSet = playedGameIds();
  const done = ids.filter((id) => playedSet.has(id));
  const unplayed = ids.filter((id) => !playedSet.has(id));
  return { total: ids.length, played: done.length, unplayed };
}

/* "2 of 5 played" with a small progress bar. */
export function collectionProgressHTML(gameIds) {
  const p = collectionProgress(gameIds);
  const pct = p.total ? Math.round((p.played / p.total) * 100) : 0;
  return `
      <div class="cp-progress" data-collection-progress data-played="${p.played}" data-total="${p.total}">
        <span class="cp-progress-label">${p.played} of ${p.total} played</span>
        <span class="cp-progress-bar" role="progressbar" aria-label="Games played" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.played}"><i style="width:${pct}%"></i></span>
      </div>`;
}

/* "Play unplayed" button: adds the games not played yet to the play queue.
   Shows a quiet "All played" button when every game in the collection is played. */
export function playUnplayedHTML(gameIds, extraClass = '') {
  const p = collectionProgress(gameIds);
  if (!p.total) return '';
  const cls = extraClass ? ` ${extraClass}` : '';
  if (!p.unplayed.length) {
    return `<button class="btn btn-ghost btn-sm cp-unplayed${cls}" type="button" disabled title="You have played every game in this collection">${icon('check')} All played</button>`;
  }
  const n = p.unplayed.length;
  return `<button class="btn btn-ghost btn-sm cp-unplayed${cls}" type="button" data-action="play-unplayed" data-games="${esc(p.unplayed.join(','))}" title="Add the ${n} unplayed ${n === 1 ? 'game' : 'games'} to your play queue">${icon('play')} Play unplayed (${n})</button>`;
}
