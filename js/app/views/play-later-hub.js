// FlipPlayd — Play Later hub (#/play-later).
// Shows the games the player saved with "Save for later", newest first, with a
// Remove button on each card and an empty state when nothing is saved.

import { icon, esc, gameCard, emptyState, pageHead, demoTag } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readPlayLater } from './play-later.js';

/* Saved game ids that exist in the catalog, newest first. */
export function playLaterGames() {
  return readPlayLater((id) => Boolean(GAME_MAP[id])).map((id) => GAME_MAP[id]).filter(Boolean);
}

export function playLaterView(ctx) {
  const state = ctx.state;
  const games = playLaterGames();
  const body = !games.length
    ? emptyState({
      iconName: 'bookmark', title: 'Nothing saved for later yet',
      desc: 'Open any game page and press “Save for later”. The game waits here and in Up next on the Home page. Your list is saved in this browser.',
      actions: '<a class="btn btn-primary" href="#/discover">Discover games</a><a class="btn btn-ghost" href="#/games">Browse all games</a>',
    })
    : `<div class="game-grid pl-grid">${games.map((game) => `
        <div class="pl-item" data-play-later-card="${esc(game.id)}">
          ${gameCard(game, state)}
          <button class="btn btn-danger-ghost btn-sm pl-remove" type="button" data-action="remove-play-later" data-id="${esc(game.id)}" aria-label="Remove ${esc(game.title)} from Play later">${icon('trash')} Remove</button>
        </div>`).join('')}</div>`;
  const html = `
  <div class="page page--play-later">
    ${pageHead({
    eyebrow: 'PLAY LATER',
    title: 'Saved for later.',
    desc: 'The games you saved to play later, newest first. Press Remove when you are done with a game. Your list stays in this browser.',
    actions: `<a class="btn btn-ghost" href="#/library">${icon('library')} My Library</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Discover games</a>`,
  })}
    <div class="stat-pills">
      <span class="stat-pill">${icon('bookmark-fill')} <strong>${games.length}</strong> saved for later</span>
      ${demoTag('Saved on this device')}
    </div>
    ${body}
  </div>`;
  return { title: 'Play Later', html };
}
