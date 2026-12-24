// FlipPlayd — "How to play" card on the game page.
// A short controls list and 3 tips, in the same gd-panel style as the other game page panels.
// The controls are for a keyboard and a mouse or touch screen; the tips point at real page buttons.

import { icon, esc } from '../ui.js';

/* Controls for any game: two rows, keyboard and mouse or touch. */
export function controlsFor() {
  return [
    { keys: ['W', 'A', 'S', 'D'], also: 'or arrow keys', label: 'Move your character' },
    { keys: ['Space'], also: 'or tap the screen', label: 'Jump, confirm or use an action' },
    { keys: ['Esc'], also: '', label: 'Pause or close a menu' },
  ];
}

/* Three tips that work on the game page. */
export function tipsFor(game) {
  const title = game && game.title ? game.title : 'the game';
  return [
    `Tap the heart to save ${title} to your Favorites. Then press the heart again to remove it.`,
    'Press Play Later to keep the game for another time. It shows up under Play Later in the menu.',
    'Press Share or Copy link to send the game page to a friend. In the demo launcher, pick your device, then press Start.',
  ];
}

export function howToPlayHTML(game) {
  const rows = controlsFor().map((row, i) => `
      <tr class="gd-howto-row" data-howto-control="${i}">
        <td class="gd-howto-keys">${row.keys.map((k) => `<kbd>${esc(k)}</kbd>`).join('')}${row.also ? ` <small>${esc(row.also)}</small>` : ''}</td>
        <td>${esc(row.label)}</td>
      </tr>`).join('');
  const tips = tipsFor(game).map((tip) => `<li>${esc(tip)}</li>`).join('');
  return `
        <h2 class="gd-h2" id="gd-howto-title">How to play</h2>
        <div class="gd-panel gd-howto" data-how-to-play aria-labelledby="gd-howto-title">
          <p class="gd-howto-lead">${esc((game && game.title) || 'Untitled')} has no live game on this site yet. These are the controls for the web game layout and how to use this page.</p>
          <p class="gd-howto-caption">${icon('sliders')} Controls</p>
          <table class="gd-howto-table" aria-label="Controls">
            <thead><tr><th scope="col">Keys</th><th scope="col">What it does</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="gd-howto-tips">
            <h3>${icon('sparkles')} Tips</h3>
            <ol>${tips}</ol>
          </div>
        </div>`;
}
