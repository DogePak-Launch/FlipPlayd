// FlipPlayd — "Your history" page (#/history).
// One sorted list of everything the player did on this device, newest first:
// plays (from the play log), reviews, tips, notes, ratings and badge unlocks.
// Each row has an icon, the game name, a short label and a time ("2 hours ago").
// Filter row: All, Plays, Reviews, Tips, Notes. Read-only: it never changes saved data.

import { icon, esc, pageHead, emptyState, timeAgo } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { readPlayLog } from './home-most-played.js';
import { readAllTips } from './game-tips.js';
import { readNotes } from './game-notes.js';
import { readReviews } from './game-review.js';
import { readRatings, readRatingLog } from './game-rating.js';
import { readUnlocked, REAL_BADGES } from './badge-engine.js';

export const HISTORY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'play', label: 'Plays' },
  { id: 'review', label: 'Reviews' },
  { id: 'tip', label: 'Tips' },
  { id: 'note', label: 'Notes' },
];

function timeOf(value) {
  const t = Date.parse(value || '');
  return Number.isFinite(t) ? t : 0;
}

/* A short time text for a saved time: "2 hours ago", "yesterday", "Dec 20, 2026". */
export function historyAgo(ms) {
  if (!ms) return 'Saved on this device';
  const diff = Date.now() - ms;
  if (diff < 60000) return 'just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  try {
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch (err) {
    return '';
  }
}

/* One play row for each play log entry of a known game. */
function playRows() {
  const log = readPlayLog();
  const rows = [];
  Object.keys(log).forEach((gameId) => {
    const game = GAME_MAP[gameId];
    if (!game || !Array.isArray(log[gameId])) return;
    log[gameId].forEach((entry, index) => {
      if (!entry) return;
      const at = timeOf(entry.t) || timeOf(entry.d ? `${entry.d}T12:00:00` : '');
      rows.push({
        kind: 'play', icon: 'play', gameId, name: game.title, label: 'Played this game',
        at, href: `#/game/${gameId}`, key: `play:${gameId}:${index}:${entry.t || entry.d || ''}`,
      });
    });
  });
  return rows;
}

function reviewRows() {
  const reviews = readReviews();
  return Object.keys(reviews)
    .filter((id) => GAME_MAP[id])
    .map((id) => ({
      kind: 'review', icon: 'message', gameId: id, name: GAME_MAP[id].title, label: 'Wrote a review',
      at: timeOf(reviews[id].at), href: `#/game/${id}`, key: `review:${id}`,
    }));
}

function tipRows() {
  const tips = readAllTips();
  const rows = [];
  Object.keys(tips).forEach((gameId) => {
    const game = GAME_MAP[gameId];
    if (!game) return;
    tips[gameId].forEach((tip, index) => {
      rows.push({
        kind: 'tip', icon: 'sparkles', gameId, name: game.title, label: 'Added a tip',
        at: timeOf(tip.at), href: `#/game/${gameId}`, key: `tip:${gameId}:${index}:${tip.at || ''}`,
      });
    });
  });
  return rows;
}

function noteRows() {
  const notes = readNotes();
  return Object.keys(notes)
    .filter((id) => GAME_MAP[id])
    .map((id) => ({
      kind: 'note', icon: 'edit', gameId: id, name: GAME_MAP[id].title, label: 'Saved a note',
      at: timeOf(notes[id].updated), href: `#/game/${id}`, key: `note:${id}`,
    }));
}

function ratingRows() {
  const ratings = readRatings();
  const log = readRatingLog();
  return Object.keys(ratings)
    .filter((id) => GAME_MAP[id])
    .map((id) => ({
      kind: 'rating', icon: 'star-fill', gameId: id, name: GAME_MAP[id].title,
      label: `Rated ${ratings[id]} out of 5`, at: timeOf(log[id]), href: `#/game/${id}`, key: `rating:${id}`,
    }));
}

function badgeRows() {
  const unlocked = readUnlocked();
  return Object.keys(unlocked).map((badgeId) => {
    const badge = REAL_BADGES.find((b) => b.id === badgeId);
    if (!badge) return null;
    const date = unlocked[badgeId];
    let at = 0;
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      at = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))).getTime();
    } else {
      at = timeOf(date);
    }
    return {
      kind: 'badge', icon: 'trophy', gameId: '', name: badge.name, label: 'Badge unlocked',
      at: Number.isFinite(at) ? at : 0, href: '#/achievements', key: `badge:${badgeId}`,
    };
  }).filter(Boolean);
}

/* Every history row, newest first. */
export function historyItems() {
  const items = [...playRows(), ...reviewRows(), ...tipRows(), ...noteRows(), ...ratingRows(), ...badgeRows()];
  return items.sort((a, b) => (b.at - a.at) || String(a.key).localeCompare(String(b.key)));
}

function rowHTML(item) {
  const iso = item.at ? new Date(item.at).toISOString() : '';
  return `
        <li class="hist-row" data-history-row data-history-kind="${esc(item.kind)}" data-history-game="${esc(item.gameId)}" data-history-at="${item.at}">
          <span class="hist-icon hist-icon--${esc(item.kind)}" aria-hidden="true">${icon(item.icon)}</span>
          <span class="hist-copy">
            <strong class="hist-name">${esc(item.name)}</strong>
            <small class="hist-label">${esc(item.label)}</small>
          </span>
          <span class="hist-side">
            <time class="hist-time"${iso ? ` datetime="${esc(iso)}"` : ''}>${esc(historyAgo(item.at))}</time>
            ${item.href ? `<a class="hist-open" href="${item.href}" aria-label="Open ${esc(item.name)}">${icon('chevron-right')}</a>` : ''}
          </span>
        </li>`;
}

export function historyView(ctx) {
  const items = historyItems(ctx.state || store.state);
  /* A fresh device can unlock a badge from the starting favorites. Until the player has
     a play, review, tip, note or rating, the page shows the empty state. */
  const hasActivity = items.some((item) => item.kind !== 'badge');
  const body = hasActivity
    ? `<ol class="hist-list" data-history-list>${items.map(rowHTML).join('')}</ol>
       <p class="hist-filter-empty" data-history-filter-empty hidden></p>`
    : emptyState({
      iconName: 'clock', title: 'Your history',
      desc: 'Nothing here yet. Play a game to start your history.',
      actions: '<a class="btn btn-primary" href="#/discover">Find a game</a><a class="btn btn-ghost" href="#/home">Back to Home</a>',
    }).replace('<div class="empty-state', '<div class="empty-state" data-history-empty');
  const html = `
  <div class="page page--history" data-history-page>
    ${pageHead({
    eyebrow: 'YOUR HISTORY',
    title: 'Everything you did here.',
    desc: 'One list for this device, newest first: plays, reviews, tips, notes, ratings and badges. It stays in this browser.',
    actions: `<a class="btn btn-ghost" href="#/profile/me">${icon('user')} Your profile</a><a class="btn btn-primary" href="#/playtime">${icon('chart')} Playtime</a>`,
  })}
    <div class="hist-filters" role="group" aria-label="Filter your history" data-history-filters>
      ${HISTORY_FILTERS.map((f) => `<button class="chip chip-sm hist-chip${f.id === 'all' ? ' is-active' : ''}" type="button" data-history-filter="${f.id}" aria-pressed="${f.id === 'all'}">${esc(f.label)}</button>`).join('')}
    </div>
    ${body}
  </div>`;

  return {
    title: 'Your History', html,
    mount(root) {
      const bar = root.querySelector('[data-history-filters]');
      const list = root.querySelector('[data-history-list]');
      const emptyNote = root.querySelector('[data-history-filter-empty]');
      if (!bar || !list) return undefined;
      let filter = 'all';
      const paint = () => {
        bar.querySelectorAll('[data-history-filter]').forEach((btn) => {
          const on = btn.dataset.historyFilter === filter;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', String(on));
        });
        let shown = 0;
        list.querySelectorAll('[data-history-row]').forEach((row) => {
          const on = filter === 'all' || row.dataset.historyKind === filter;
          row.hidden = !on;
          if (on) shown += 1;
        });
        if (emptyNote) {
          const label = filter === 'all' ? '' : (HISTORY_FILTERS.find((f) => f.id === filter) || {}).label || '';
          emptyNote.textContent = filter !== 'all' && shown === 0 ? `No ${label.toLowerCase()} yet.` : '';
          emptyNote.hidden = !(filter !== 'all' && shown === 0);
        }
      };
      const onClick = (event) => {
        const btn = event.target.closest('[data-history-filter]');
        if (!btn) return;
        filter = HISTORY_FILTERS.some((f) => f.id === btn.dataset.historyFilter) ? btn.dataset.historyFilter : 'all';
        paint();
      };
      bar.addEventListener('click', onClick);
      paint();
      return () => bar.removeEventListener('click', onClick);
    },
  };
}

/* Short "saved X" text for other views that show history times. */
export function historyTimeText(ms) {
  return ms ? (timeAgo(new Date(ms).toISOString()) || historyAgo(ms)) : historyAgo(0);
}
