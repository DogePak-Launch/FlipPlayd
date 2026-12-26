// FlipPlayd — Play queue page (#/queue).
// Shows the games in queue order, with "Start next" (opens the first game and takes it
// out of the queue), "Remove" on each game and "Clear all". Saved on this device.

import { icon, esc, gameCard, emptyState, pageHead, demoTag } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readQueue } from './play-queue.js';

export function queueView(ctx) {
  const state = ctx.state;
  const games = readQueue().map((id) => GAME_MAP[id]).filter(Boolean);
  const first = games[0];
  const body = !games.length
    ? emptyState({
      iconName: 'list', title: 'Your queue is empty',
      desc: 'Press “Add to queue” on any game card or game page. The game waits here until you press Start next.',
      actions: '<a class="btn btn-primary" href="#/discover">Discover games</a><a class="btn btn-ghost" href="#/library">My Library</a>',
    })
    : `
      <div class="pq-bar panel">
        <div class="pq-bar-copy">
          <strong>${first ? `Next up: ${esc(first.title)}` : 'Your queue is ready'}</strong>
          <p>Start next opens the first game in the queue and takes it out of the list.</p>
        </div>
        <div class="pq-bar-actions">
          <button class="btn btn-primary" type="button" data-action="queue-start-next">${icon('play')} Start next</button>
          <button class="btn btn-ghost" type="button" data-action="queue-save-collection" title="Make a new collection from the games in the queue">${icon('layers')} Save queue as collection</button>
          <button class="btn btn-danger-ghost" type="button" data-action="queue-clear">${icon('trash')} Clear queue</button>
        </div>
      </div>
      <ol class="pq-list" data-queue-list aria-label="Games in your queue">
        ${games.map((game, i) => `
        <li class="pq-item" data-queue-item="${esc(game.id)}">
          <span class="pq-num" aria-hidden="true">${i + 1}</span>
          <div class="pq-card">${gameCard(game, state)}</div>
          <div class="pq-move" role="group" aria-label="Change the order of ${esc(game.title)} in the queue">
            <button class="btn btn-ghost btn-sm pq-up" type="button" data-action="queue-up" data-id="${esc(game.id)}" data-focus-key="queue-up-${esc(game.id)}" aria-label="Move ${esc(game.title)} up in the queue" title="Move up"${i === 0 ? ' disabled' : ''}>${icon('arrow-up')} Move up</button>
            <button class="btn btn-ghost btn-sm pq-down" type="button" data-action="queue-down" data-id="${esc(game.id)}" data-focus-key="queue-down-${esc(game.id)}" aria-label="Move ${esc(game.title)} down in the queue" title="Move down"${i === games.length - 1 ? ' disabled' : ''}>${icon('arrow-down')} Move down</button>
            <button class="btn btn-ghost btn-sm pq-remove" type="button" data-action="queue-remove" data-id="${esc(game.id)}" aria-label="Remove ${esc(game.title)} from the queue">${icon('x')} Remove</button>
          </div>
        </li>`).join('')}
      </ol>`;
  const html = `
  <div class="page page--queue">
    ${pageHead({
    eyebrow: 'PLAY QUEUE',
    title: 'Your play queue.',
    desc: 'Games you lined up to play next, in the order you added them. The queue is saved in this browser.',
    actions: `<a class="btn btn-ghost" href="#/library">${icon('library')} My Library</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Discover games</a>`,
  })}
    <div class="stat-pills">
      <span class="stat-pill">${icon('list')} <strong>${games.length}</strong> ${games.length === 1 ? 'game' : 'games'} in queue</span>
      ${demoTag('Saved on this device')}
    </div>
    ${body}
  </div>`;
  return { title: 'Play Queue', html };
}
