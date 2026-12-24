// FlipPlayd — "Play streak" card on Home and the play-days store.
// The days the player opened a game are kept in one new field of the saved device
// data: playDays: ["YYYY-MM-DD", ...] (local dates). The list keeps up to 366 days:
// all days of the current year plus today, so "Days played" and "Best streak" can use
// every day the site has saved. Old saved lists (the last 30 days) merge in as they are.
// Every change reads the full saved data, changes only playDays, then saves it, so
// favorites, library, ratings, reviews, playLater and history are never lost.
// Bad data is ignored and the rest of the page keeps working.

import { esc, icon } from '../ui.js';
import { rowMenuHTML } from './home-rows.js';

const STORAGE_KEY = 'flipplayd:site:v1';
export const MAX_PLAY_DAYS = 366;
const DAY_MS = 86400000;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/* Local date as "YYYY-MM-DD". */
export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/* Day number (days since 1970-01-01) for a date key. NaN for a bad key or a date that does not exist. */
export function dayNumber(key) {
  if (typeof key !== 'string') return NaN;
  const m = DATE_RE.exec(key);
  if (!m) return NaN;
  const y = Number(m[1]); const mo = Number(m[2]); const d = Number(m[3]);
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return NaN;
  return Math.round(t / DAY_MS);
}

/* Day number of the local date (today when called with no date). */
export function localDayNumber(date = new Date()) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

/* "YYYY-MM-DD" for a day number. */
export function keyFromNumber(n) {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/* Weekday letter, Monday first: M T W T F S S. */
function letterFor(n) {
  const dow = new Date(n * DAY_MS).getUTCDay(); // 0 = Sunday
  return LETTERS[(dow + 6) % 7];
}

function readSaved() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    return null;
  }
}

/* Valid date keys, no duplicates, sorted oldest to newest. */
export function cleanDays(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  value.forEach((key) => {
    if (Number.isNaN(dayNumber(key)) || seen.has(key)) return;
    seen.add(key);
    out.push(key);
  });
  return out.sort();
}

/* Keep the newest MAX_PLAY_DAYS (366) days. Bad dates are dropped. */
export function capDays(days) {
  const clean = cleanDays(days);
  return clean.length > MAX_PLAY_DAYS ? clean.slice(clean.length - MAX_PLAY_DAYS) : clean;
}

/* The saved play days, oldest to newest. Every valid saved day is kept (up to 366).
   The playDays list and the older playDaysLong list (if any) are merged, so data
   saved by an earlier version still counts. Bad data gives an empty list. */
export function readPlayDays() {
  const saved = readSaved();
  if (!saved) return [];
  return capDays([...cleanDays(saved.playDays), ...cleanDays(saved.playDaysLong)]);
}

/* Record a play for today. Adds today when it is missing and keeps the last 366 days.
   Returns the new list, or null when storage has no saved data or is not usable. */
export function recordPlayDay(today = localDayNumber()) {
  const saved = readSaved();
  if (!saved) return null;
  const first = today - (MAX_PLAY_DAYS - 1);
  const keep = capDays([...cleanDays(saved.playDays), ...cleanDays(saved.playDaysLong)]).filter((key) => {
    const n = dayNumber(key);
    return n >= first && n <= today;
  });
  if (!keep.includes(keyFromNumber(today))) keep.push(keyFromNumber(today));
  try {
    /* One list only after this save: playDays holds every day (year to date plus today). */
    saved.playDays = keep;
    delete saved.playDaysLong;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    return keep;
  } catch (err) {
    return null;
  }
}

/* Current streak: count back from today, or from yesterday when today has no play yet.
   Best streak: the longest run of consecutive days over the whole list given. */
export function streakStats(days, today = localDayNumber()) {
  const nums = [...new Set(cleanDays(days).map(dayNumber).filter((n) => !Number.isNaN(n)))].sort((a, b) => a - b);
  const has = new Set(nums);
  let best = 0;
  let run = 0;
  let prev = null;
  nums.forEach((n) => {
    run = prev !== null && n === prev + 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = n;
  });
  let current = 0;
  let cursor = has.has(today) ? today : (has.has(today - 1) ? today - 1 : null);
  while (cursor !== null && has.has(cursor)) { current += 1; cursor -= 1; }
  return { current, best, has };
}

/* The Play streak card for Home. Sits under the profile strip, above the game rows. */
export function playStreakHTML(today = localDayNumber()) {
  const { current, best, has } = streakStats(readPlayDays(), today);
  const dots = [];
  for (let i = 6; i >= 0; i -= 1) {
    const n = today - i;
    dots.push({ n, played: has.has(n), isToday: i === 0, letter: letterFor(n), date: keyFromNumber(n) });
  }
  /* "1 day streak", "3 day streak" (the same form Mr.Doge's example uses). */
  const title = current > 0 ? `${current} day streak` : 'Start a streak today';
  const state = current > 0 ? 'Play today to keep your streak going.' : 'Play a game today to start a streak.';
  return `
    <section class="nh-section ps" data-play-streak aria-labelledby="ps-title" data-streak="${current}" data-best="${best}">
      <div class="ps-head"><h2 id="ps-title">${icon('flame')}Play streak</h2><div class="nh-head-tools"><span class="ps-best" data-ps-best>Best: ${best} day${best === 1 ? '' : 's'}</span>${rowMenuHTML('streak', 'Play streak')}</div></div>
      <div class="ps-body">
        <div class="ps-main">
          <strong class="ps-count${current > 0 ? '' : ' ps-count--empty'}" data-ps-count>${esc(title)}</strong>
          <span class="ps-sub">${esc(state)}</span>
        </div>
        <ol class="ps-week" aria-label="Last 7 days, oldest to newest">
          ${dots.map((d) => `<li class="ps-day${d.played ? ' is-played' : ''}${d.isToday ? ' is-today' : ''}"><span class="ps-letter" aria-hidden="true">${d.letter}</span><span class="ps-dot" role="img" aria-label="${d.isToday ? 'Today' : d.letter}: ${d.played ? 'played' : 'no play'}" title="${d.date}${d.isToday ? ' (today)' : ''}"></span>${d.isToday ? '<span class="ps-today" aria-hidden="true">Today</span>' : ''}</li>`).join('')}
        </ol>
      </div>
    </section>`;
}
