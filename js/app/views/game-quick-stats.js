// FlipPlayd — your stats blocks on the game page.
// "Your quick stats" (Your history tab): three numbers for this game, from data already
// saved in this browser: "Your plays" (plays), "Your rating" (ratings, or "Not rated")
// and "Last played" (library lastPlayed, or "Never"). Read-only: it never changes saved data.
// "Your stats" (Overview tab): times played, last played, your rating, and whether you
// saved a note or a tip for this game. Shows "Not played yet" when there is no play.

import { esc, icon } from '../ui.js';
import { readSavedData, timeText } from './saved.js';
import { noteFor } from './game-notes.js';
import { readTips } from './game-tips.js';

function playLogFor(saved, gameId) {
  const log = saved && saved.playLog && typeof saved.playLog === 'object' && !Array.isArray(saved.playLog) ? saved.playLog[gameId] : null;
  return Array.isArray(log) ? log.filter((e) => e && typeof e === 'object') : [];
}

export function gameQuickStats(gameId) {
  const saved = readSavedData() || {};
  const playsRaw = saved.plays && typeof saved.plays === 'object' && !Array.isArray(saved.plays) ? saved.plays[gameId] : 0;
  const plays = typeof playsRaw === 'number' && Number.isFinite(playsRaw) && playsRaw > 0 ? Math.floor(playsRaw) : 0;
  const ratingRaw = saved.ratings && typeof saved.ratings === 'object' && !Array.isArray(saved.ratings) ? Number(saved.ratings[gameId]) : 0;
  const rating = Number.isInteger(ratingRaw) && ratingRaw >= 1 && ratingRaw <= 5 ? ratingRaw : 0;
  const entry = Array.isArray(saved.library) ? saved.library.find((e) => e && e.gameId === gameId) : null;
  const lastRaw = entry && typeof entry.lastPlayed === 'string' ? entry.lastPlayed : '';
  return { plays, rating, lastRaw, lastText: lastRaw ? (timeText(lastRaw) || lastRaw) : '' };
}

/* Full stats for the "Your stats" card: plays, last played, rating, note and tip. */
export function gameStats(gameId) {
  const saved = readSavedData() || {};
  const basic = gameQuickStats(gameId);
  const log = playLogFor(saved, gameId);
  const plays = Math.max(basic.plays, log.length);
  /* Last played: the newest time from the play log and the library entry. */
  let lastRaw = basic.lastRaw;
  let lastTime = lastRaw ? Date.parse(lastRaw) : NaN;
  log.forEach((entry) => {
    const raw = typeof entry.t === 'string' ? entry.t : (typeof entry.d === 'string' ? `${entry.d}T12:00:00` : '');
    const t = raw ? Date.parse(raw) : NaN;
    if (Number.isFinite(t) && (!Number.isFinite(lastTime) || t > lastTime)) {
      lastTime = t;
      lastRaw = raw;
    }
  });
  const note = noteFor(gameId);
  const noteSaved = Boolean(note && String(note.text || '').trim());
  const tipCount = readTips(gameId).length;
  const empty = plays === 0 && !lastRaw;
  return {
    plays, rating: basic.rating, lastRaw, lastText: lastRaw ? (timeText(lastRaw) || lastRaw) : '',
    noteSaved, tipCount, empty,
  };
}

/* "Your stats" card on the Overview tab of every game page. */
export function yourStatsHTML(gameId) {
  const s = gameStats(gameId);
  const ratingText = s.rating ? `${s.rating} / 5` : 'Not rated';
  const lastText = s.lastRaw ? s.lastText : 'Not played yet';
  return `
        <section class="gqs gd-your-stats" data-game-your-stats aria-labelledby="gys-title">
          <div class="gqs-head"><h2 id="gys-title">${icon('chart')}Your stats</h2>${s.empty ? '<span class="gys-empty" data-ys-empty>Not played yet</span>' : ''}</div>
          <dl class="gqs-grid gys-grid">
            <div class="gqs-item" data-ys="plays"><dt>Times played</dt><dd data-ys-value>${s.empty ? 'Not played yet' : s.plays}</dd></div>
            <div class="gqs-item" data-ys="last"><dt>Last played</dt><dd data-ys-value${s.lastRaw ? ` title="${esc(s.lastRaw)}"` : ''}>${esc(lastText)}</dd></div>
            <div class="gqs-item" data-ys="rating"><dt>Your rating</dt><dd data-ys-value>${s.rating ? `${icon('star-fill')} ${esc(ratingText)}` : esc(ratingText)}</dd></div>
            <div class="gqs-item" data-ys="note"><dt>Your note</dt><dd data-ys-value>${s.noteSaved ? 'Saved' : 'No note'}</dd></div>
            <div class="gqs-item" data-ys="tip"><dt>Your tip</dt><dd data-ys-value>${s.tipCount ? 'Saved' : 'No tip'}</dd></div>
          </dl>
          ${s.empty ? `<p class="gys-empty-note">${icon('info')} Not played yet. Play this game to start your stats.</p>` : ''}
        </section>`;
}

export function quickStatsHTML(gameId) {
  const s = gameQuickStats(gameId);
  const ratingText = s.rating ? `${s.rating} / 5` : 'Not rated';
  const lastText = s.lastRaw ? s.lastText : 'Never';
  return `
        <section class="gqs" data-game-quick-stats aria-labelledby="gqs-title">
          <div class="gqs-head"><h2 id="gqs-title">${icon('chart')}Your quick stats</h2></div>
          <dl class="gqs-grid">
            <div class="gqs-item" data-qs="plays"><dt>Your plays</dt><dd data-qs-value>${s.plays}</dd></div>
            <div class="gqs-item" data-qs="rating"><dt>Your rating</dt><dd data-qs-value>${s.rating ? `${icon('star-fill')} ${esc(ratingText)}` : esc(ratingText)}</dd></div>
            <div class="gqs-item" data-qs="last"><dt>Last played</dt><dd data-qs-value${s.lastRaw ? ` title="${esc(s.lastRaw)}"` : ''}>${esc(lastText)}</dd></div>
          </dl>
        </section>`;
}
