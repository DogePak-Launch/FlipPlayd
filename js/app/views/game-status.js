// FlipPlayd — game status: Want to play / Playing / Finished.
// Saved on this device under one key: flipplayd:status:v1
// Shape: { "<gameId>": "want" | "playing" | "finished" }
// Only that key changes, so favorites, library, plays and all other saved data stay.

import { icon } from '../icons.js';
import { GAME_MAP } from '../data/games.js';

export const STATUS_KEY = 'flipplayd:status:v1';

export const GAME_STATUSES = [
  { id: 'want', label: 'Want to play', icon: 'bookmark' },
  { id: 'playing', label: 'Playing', icon: 'play' },
  { id: 'finished', label: 'Finished', icon: 'check' },
];
const STATUS_MAP = Object.fromEntries(GAME_STATUSES.map((s) => [s.id, s]));

function readSaved() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STATUS_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    return null;
  }
}

/* Every saved status as { gameId: status }. Unknown games and bad values are skipped. */
export function readStatuses() {
  const saved = readSaved();
  if (!saved) return {};
  const out = {};
  Object.keys(saved).forEach((id) => {
    if (GAME_MAP[id] && STATUS_MAP[saved[id]]) out[id] = saved[id];
  });
  return out;
}

/* The saved status for one game, or "" when none is picked. */
export function getStatus(gameId) {
  if (!gameId) return '';
  return readStatuses()[gameId] || '';
}

/* Save the status of one game. Pass "" to clear it. Returns the new status or null. */
export function setStatus(gameId, status) {
  if (!gameId || !GAME_MAP[gameId]) return null;
  const next = STATUS_MAP[status] ? status : '';
  const map = readStatuses();
  if (next) map[gameId] = next;
  else delete map[gameId];
  try {
    window.localStorage.setItem(STATUS_KEY, JSON.stringify(map));
    return next;
  } catch (err) {
    return null;
  }
}

/* The words for a status id ("" for anything unknown). */
export function statusLabel(status) {
  return STATUS_MAP[status] ? STATUS_MAP[status].label : '';
}

/* A small chip for a game card. Empty when the game has no status. */
export function statusChipHTML(gameId, extraClass = '') {
  const status = getStatus(gameId);
  if (!status) return '';
  const info = STATUS_MAP[status];
  return `<span class="gst-chip gst-chip--${status}${extraClass ? ` ${extraClass}` : ''}" data-game-status="${status}" title="Your status: ${info.label}" aria-label="Your status: ${info.label}">${icon(info.icon)}<span>${info.label}</span></span>`;
}

/* The three status buttons for a game page. */
export function statusButtonsHTML(gameId) {
  const current = getStatus(gameId);
  return GAME_STATUSES.map((s) => {
    const on = current === s.id;
    return `<button class="gd-status-btn${on ? ' is-active' : ''}" type="button" data-gs-set="${s.id}" aria-pressed="${on}">${icon(s.icon)}<span>${s.label}</span></button>`;
  }).join('');
}
