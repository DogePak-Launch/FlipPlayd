// FlipPlayd — Play queue. Games wait here in the order you add them.
// Saved on this device under its own key: flipplayd:queue:v1  (["<gameId>", ...]).
// "Start next" takes the first game out of the queue and opens it.
// Unknown ids and bad data are skipped, so the rest of the site keeps working.

import { icon } from '../icons.js';
import { GAME_MAP } from '../data/games.js';

export const QUEUE_KEY = 'flipplayd:queue:v1';

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function knownGame(id) {
  return Boolean(id && GAME_MAP[id]);
}

function cleanList(value, known) {
  if (!Array.isArray(value)) return [];
  const out = [];
  value.forEach((id) => {
    if (typeof id !== 'string' || !id || out.includes(id) || (known && !known(id))) return;
    out.push(id);
  });
  return out;
}

/* The saved queue, first game first. Bad data gives an empty list. */
export function readQueue(known = knownGame) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(QUEUE_KEY) || '[]');
    return cleanList(parsed, known);
  } catch (err) {
    return [];
  }
}

function writeQueue(next, known = knownGame) {
  const list = cleanList(next, known);
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(list));
    /* Tell the top bar to update its queue count badge at once. */
    try { window.dispatchEvent(new CustomEvent('flipplayd:queue-changed', { detail: { count: list.length } })); } catch (err) { /* ignore */ }
    return list;
  } catch (err) {
    return null;
  }
}

export function isQueued(id, known = knownGame) {
  return Boolean(id) && readQueue(known).includes(id);
}

/* Add to the end of the queue. A game already in the queue is not added twice. */
export function addToQueue(id, known = knownGame) {
  if (!id || (known && !known(id))) return { added: false, saved: false };
  const list = readQueue(known);
  if (list.includes(id)) return { added: false, saved: true, already: true };
  const saved = writeQueue([...list, id], known);
  if (saved !== null) {
    /* The queue can unlock the "Queue of 5" badge. */
    import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
  }
  return { added: saved !== null, saved: saved !== null };
}

export function removeFromQueue(id, known = knownGame) {
  const list = readQueue(known);
  const next = list.filter((x) => x !== id);
  const saved = writeQueue(next, known);
  return { removed: list.length !== next.length, saved: saved !== null };
}

/* Move a game one place up (-1) or down (1) in the queue. The saved list keeps its shape: ["<gameId>", ...]. */
export function moveInQueue(id, dir, known = knownGame) {
  const list = readQueue(known);
  const i = list.indexOf(id);
  const j = i + (Number(dir) < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= list.length) return { moved: false, saved: true };
  [list[i], list[j]] = [list[j], list[i]];
  const saved = writeQueue(list, known);
  return { moved: saved !== null, saved: saved !== null };
}

/* Empty the queue. Nothing else in the saved data changes. */
export function clearQueue(known = knownGame) {
  const saved = writeQueue([], known);
  return { saved: saved !== null };
}

/* Take the first game out of the queue and return its id, or '' when the queue is empty. */
export function takeNextFromQueue(known = knownGame) {
  const list = readQueue(known);
  if (!list.length) return { id: '', saved: true };
  const [first, ...rest] = list;
  const saved = writeQueue(rest, known);
  return { id: first, saved: saved !== null, remaining: rest.length };
}

/* Small round button on a game card. */
export function queueCardButtonHTML(id, on) {
  const title = on ? 'In your queue. Press to remove.' : 'Add to queue';
  return `<button class="gcard-queue${on ? ' is-active' : ''}" type="button" data-action="toggle-queue" data-id="${esc(id)}" aria-pressed="${on}" aria-label="${on ? 'Remove from' : 'Add to'} play queue" title="${esc(title)}">${icon(on ? 'check' : 'plus')}</button>`;
}

/* The "Add to queue" button on a game page, next to Save for later. */
export function queuePageButtonHTML(game, on) {
  return `<button class="gd-later gd-queue${on ? ' is-active' : ''}" type="button" data-action="toggle-queue" data-id="${esc(game.id)}" data-focus-key="gd-queue" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(game.title)} ${on ? 'from' : 'to'} play queue" title="${on ? 'In your queue. Press to remove.' : 'Add to queue'}">${icon(on ? 'check' : 'plus')}<span data-gd-queue-label>${on ? 'In queue' : 'Add to queue'}</span></button>`;
}

/* Update every queue button for this game on the page. */
export function syncQueueButtons(id, on) {
  document.querySelectorAll('[data-action="toggle-queue"]').forEach((btn) => {
    if (btn.dataset.id !== id) return;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
    const label = btn.querySelector('[data-gd-queue-label]');
    const card = btn.classList.contains('gcard-queue');
    btn.setAttribute('title', on ? (card ? 'In your queue. Press to remove.' : 'In your queue. Press to remove.') : 'Add to queue');
    if (card) btn.setAttribute('aria-label', `${on ? 'Remove from' : 'Add to'} play queue`);
    if (label) label.textContent = on ? 'In queue' : 'Add to queue';
    const svg = btn.querySelector('svg');
    const next = icon(card ? (on ? 'check' : 'plus') : (on ? 'check' : 'plus'));
    if (svg) svg.outerHTML = next;
    else btn.insertAdjacentHTML('afterbegin', next);
  });
}
