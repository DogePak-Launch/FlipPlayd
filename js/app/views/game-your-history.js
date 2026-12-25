// FlipPlayd — "Your history" list on the Overview tab of every game page.
// Read-only. It reads data already saved in this browser:
//   flipplayd:site:v1  -> playLog[gameId] = [{ d: "YYYY-MM-DD", t: ISO time }, ...] and ratings
//   flipplayd:notes:v1 -> the saved note for this game
//   flipplayd:tips:v1  -> the saved tips for this game
// Bad or missing data is skipped. No saved data is changed here.

import { esc, icon, fmtDate, timeAgo } from '../ui.js';
import { readSavedData, timeText } from './saved.js';
import { ratingFor } from './game-rating.js';
import { noteFor } from './game-notes.js';
import { readTips } from './game-tips.js';

const PLAYS_SHOWN = 8;
const TEXT_SHOWN = 180;

function clipText(value, max = TEXT_SHOWN) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

/* Play entries for one game from the play log, newest first. */
function playEntries(saved, gameId) {
  const log = saved && saved.playLog && typeof saved.playLog === 'object' && !Array.isArray(saved.playLog) ? saved.playLog[gameId] : null;
  if (!Array.isArray(log)) return [];
  const out = [];
  log.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const day = typeof entry.d === 'string' && entry.d ? entry.d.slice(0, 10) : '';
    const t = typeof entry.t === 'string' ? entry.t : '';
    if (!day && !t) return;
    out.push({ day, t });
  });
  /* The log is oldest first: show the newest play first. */
  return out.reverse();
}

/* The saved day key "YYYY-MM-DD" is shown as that same local day: fmtDate reads the
   year, month and day parts in local time, with no UTC conversion. A play saved today
   shows today, even when its ISO time t is late in the UTC day. */
function playDateText(entry) {
  const dayText = entry.day ? fmtDate(entry.day) : '';
  const when = entry.t ? timeText(entry.t) : '';
  if (dayText && when && when !== dayText) return `${dayText} · ${when}`;
  return dayText || when || 'Saved play';
}

/* The data behind the list for one game. */
export function gameHistory(gameId) {
  const saved = readSavedData() || {};
  const plays = playEntries(saved, gameId);
  const rating = ratingFor(gameId);
  const note = noteFor(gameId);
  const tips = readTips(gameId);
  return {
    plays,
    rating,
    note: { text: String(note.text || '').trim(), updated: note.updated || '' },
    tip: tips[0] || null,
  };
}

/* "Your history" panel for the Overview tab. */
export function yourHistoryHTML(gameId) {
  if (!gameId) return '';
  const h = gameHistory(gameId);
  const shown = h.plays.slice(0, PLAYS_SHOWN);
  const more = h.plays.length - shown.length;
  const playsHTML = shown.length
    ? `<ol class="gyh-plays">${shown.map((p) => `<li class="gyh-play" data-gyh-play><span class="gyh-play-dot" aria-hidden="true">${icon('play')}</span><time datetime="${esc(p.day || p.t)}">${esc(playDateText(p))}</time></li>`).join('')}</ol>${more > 0 ? `<small class="gyh-more">+${more} more ${more === 1 ? 'play' : 'plays'}</small>` : ''}`
    : '<span class="gyh-none">No plays yet</span>';

  const ratingHTML = h.rating
    ? `<span class="gyh-rating">${icon('star-fill')} ${h.rating} / 5</span>`
    : '<span class="gyh-none">Not rated yet</span>';

  const noteHTML = h.note.text
    ? `<span class="gyh-quote">${esc(clipText(h.note.text))}</span>${h.note.updated ? `<small class="gyh-when">${esc(timeAgo(h.note.updated))}</small>` : ''}`
    : '<span class="gyh-none">No note yet</span>';

  const tipHTML = h.tip
    ? `<span class="gyh-quote">${esc(clipText(h.tip.text))}</span>${h.tip.at ? `<small class="gyh-when">${esc(timeText(h.tip.at))}</small>` : ''}`
    : '<span class="gyh-none">No tip yet</span>';

  return `
        <section class="gd-history gd-panel" data-gd-history data-history-game="${esc(gameId)}" aria-labelledby="gyh-title">
          <div class="gyh-head">
            <h2 class="gd-h2" id="gyh-title">${icon('clock')} Your history</h2>
            <span class="gyh-sub">${icon('pin')} Saved on this device</span>
          </div>
          <dl class="gyh-list">
            <div class="gyh-row" data-gyh="plays"><dt>Your plays</dt><dd>${playsHTML}</dd></div>
            <div class="gyh-row" data-gyh="rating"><dt>Your rating</dt><dd>${ratingHTML}</dd></div>
            <div class="gyh-row" data-gyh="note"><dt>Your note</dt><dd>${noteHTML}</dd></div>
            <div class="gyh-row" data-gyh="tip"><dt>Your tip</dt><dd>${tipHTML}</dd></div>
          </dl>
        </section>`;
}
