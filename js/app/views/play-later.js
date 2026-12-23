// FlipPlayd — "Play later" queue.
// The queue is one new field in the saved device data: playLater: ["<gameId>", ...].
// Every change reads the full saved data, changes only playLater, then saves it,
// so favorites, library, ratings, reviews and history are never lost.
// Bad or unknown data is ignored and the rest of the page keeps working.

import { esc, icon } from '../ui.js';

const STORAGE_KEY = 'flipplayd:site:v1';

function readSaved() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    return null;
  }
}

function cleanList(value, known) {
  if (!Array.isArray(value)) return [];
  const out = [];
  value.forEach((id) => {
    if (typeof id !== 'string' || !id || !known(id) || out.includes(id)) return;
    out.push(id);
  });
  return out;
}

function knownGame(id) {
  return Boolean(id);
}

/* The saved queue, newest first. Bad data gives an empty list. */
export function readPlayLater(known = knownGame) {
  const saved = readSaved();
  return saved ? cleanList(saved.playLater, known) : [];
}

/* Change only playLater in the saved data. Returns the new list, or null when storage is not usable. */
function writePlayLater(next, known = knownGame) {
  const saved = readSaved() || { version: 1 };
  const list = cleanList(next, known);
  try {
    saved.playLater = list;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    return list;
  } catch (err) {
    return null;
  }
}

export function isPlayLater(id, known = knownGame) {
  return Boolean(id) && readPlayLater(known).includes(id);
}

/* Add to the front of the queue, or take it out when it is already there. */
export function togglePlayLater(id, known = knownGame) {
  const list = readPlayLater(known);
  const has = list.includes(id);
  const next = has ? list.filter((x) => x !== id) : [id, ...list];
  const saved = writePlayLater(next, known);
  return { on: !has, saved: saved !== null };
}

/* Take one game out of the queue. */
export function removePlayLater(id, known = knownGame) {
  const list = readPlayLater(known);
  const next = list.filter((x) => x !== id);
  const saved = writePlayLater(next, known);
  return { removed: list.length !== next.length, saved: saved !== null };
}

/* Empty the queue. Nothing else in the saved data changes. */
export function clearPlayLater(known = knownGame) {
  const saved = writePlayLater([], known);
  return { saved: saved !== null };
}

/* Game page button text, icon and labels for the two states. */
function buttonParts(on) {
  return {
    icon: icon(on ? 'bookmark-fill' : 'bookmark'),
    label: on ? 'Saved' : 'Save for later',
    title: on ? 'Remove from Play later' : 'Save for later',
  };
}

/* Game page: the "Save for later" button next to the favorite heart. */
export function playLaterButtonHTML(game, on) {
  const p = buttonParts(on);
  return `<button class="gd-later${on ? ' is-active' : ''}" type="button" data-action="toggle-play-later" data-id="${esc(game.id)}" data-focus-key="gd-later" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Save'} ${esc(game.title)} ${on ? 'from' : 'for'} later" title="${esc(p.title)}">${p.icon}<span data-gd-later-label>${p.label}</span></button>`;
}

/* Game page: the small "Saved for later" label. Hidden when the game is not in the queue. */
export function playLaterLabelHTML(on) {
  return `<p class="gd-later-tag" data-gd-later-tag${on ? '' : ' hidden'}>${icon('bookmark-fill')}<span>Saved for later</span></p>`;
}

/* Change every "Save for later" button and label for this game on the page. */
export function syncPlayLaterButtons(id, on) {
  document.querySelectorAll('[data-action="toggle-play-later"]').forEach((btn) => {
    if (btn.dataset.id !== id) return;
    const p = buttonParts(on);
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('title', p.title);
    const label = btn.querySelector('[data-gd-later-label]');
    const svg = btn.querySelector('svg');
    if (svg) svg.outerHTML = p.icon;
    else btn.insertAdjacentHTML('afterbegin', p.icon);
    if (label) label.textContent = p.label;
    const game = btn.closest('.gd-page');
    const titleEl = game ? game.querySelector('h1') : null;
    const title = titleEl ? titleEl.textContent.trim() : '';
    if (title) btn.setAttribute('aria-label', `${on ? 'Remove' : 'Save'} ${title} ${on ? 'from' : 'for'} later`);
  });
  document.querySelectorAll('[data-gd-later-tag]').forEach((tag) => { tag.hidden = !on; });
}
