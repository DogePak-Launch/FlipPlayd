// FlipPlayd — "Jump back in" row on Home, under "Your week".
// The last 3 games played on this device, newest first, as small cards with a Play
// button. The list comes from the saved play log (latest play for each game), then
// the saved recently played list. The row is hidden when there is no play history.

import { icon, esc, genreOf } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { getRecent } from '../store.js';
import { readPlayLog } from './home-most-played.js';
import { rowMenuHTML } from './home-rows.js';

export function jumpBackInGames(limit = 3) {
  const log = readPlayLog();
  const latest = {};
  Object.keys(log).forEach((id) => {
    if (!GAME_MAP[id] || !Array.isArray(log[id])) return;
    log[id].forEach((entry) => {
      if (!entry) return;
      const t = Date.parse(entry.t || (entry.d ? `${entry.d}T12:00:00` : ''));
      if (Number.isFinite(t) && (!latest[id] || t > latest[id])) latest[id] = t;
    });
  });
  const ordered = Object.keys(latest).sort((a, b) => latest[b] - latest[a]);
  getRecent().forEach((id) => {
    if (GAME_MAP[id] && !ordered.includes(id)) ordered.push(id);
  });
  return ordered.slice(0, limit).map((id) => GAME_MAP[id]).filter(Boolean);
}

export function jumpBackInHTML() {
  const games = jumpBackInGames(3);
  if (!games.length) return '';
  return `
        <section class="nh-section jbi" data-jump-back-in aria-labelledby="jbi-title">
          <div class="nh-head"><h2 id="jbi-title">${icon('play')}Jump back in</h2><div class="nh-head-tools">${rowMenuHTML('jump', 'Jump back in')}</div></div>
          <div class="jbi-row">
            ${games.map((game) => {
    const genre = genreOf(game.genre);
    return `
            <article class="jbi-card" data-jbi-card="${esc(game.id)}">
              <a class="jbi-art placeholder-art" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}"></a>
              <span class="jbi-copy">
                <a class="jbi-name" href="#/game/${esc(game.id)}"><strong>${esc(game.title)}</strong></a>
                <small>${icon(genre.icon)}${esc(genre.label)}</small>
              </span>
              <button class="btn btn-primary btn-sm jbi-play" type="button" data-action="play-game" data-id="${esc(game.id)}" data-play-from="home" data-play-key="jbi:${esc(game.id)}">${icon('play')} Play</button>
            </article>`;
  }).join('')}
          </div>
        </section>`;
}
