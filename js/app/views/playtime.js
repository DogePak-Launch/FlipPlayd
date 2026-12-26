// FlipPlayd — Playtime Stats page (#/playtime) and the numbers it uses.
// Every number comes from the saved data in this browser: the play counts (plays),
// the play days (playDays) and the play history (flipplayd:recent:v1).

import { icon, esc, pageHead, genreOf } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readPlays, readPlayLog } from './home-most-played.js';
import { readPlayDays, streakStats, dateKey } from './play-streak.js';
import { toast } from '../toast.js';
import { refresh } from '../router.js';

/* Weekly minutes goal, saved on this device in flipplayd:weeklygoal:v1 (a whole number of minutes). */
export const WEEKLY_GOAL_KEY = 'flipplayd:weeklygoal:v1';
export const WEEKLY_GOALS = [60, 120, 240, 360];
export const DEFAULT_WEEKLY_GOAL = 120;

export function readWeeklyGoal() {
  try {
    const raw = window.localStorage.getItem(WEEKLY_GOAL_KEY);
    const n = parseInt(String(raw == null ? '' : raw).replace(/^"|"$/g, ''), 10);
    return Number.isFinite(n) && n >= 5 && n <= 1000 ? n : DEFAULT_WEEKLY_GOAL;
  } catch (err) {
    return DEFAULT_WEEKLY_GOAL;
  }
}

function writeWeeklyGoal(minutes) {
  const n = Math.round(Number(minutes));
  if (!Number.isFinite(n) || n < 5 || n > 1000) return false;
  try { window.localStorage.setItem(WEEKLY_GOAL_KEY, String(n)); return true; } catch (err) { return false; }
}

/* Weekly goal block: set the goal, see this week's minutes against it. */
function weeklyGoalHTML(week) {
  const goal = readWeeklyGoal();
  const pct = goal > 0 ? Math.min(100, Math.round((week.minutes / goal) * 100)) : 0;
  const reached = week.minutes >= goal;
  return `
      <div class="pt-goal" data-pt-goal data-pt-goal-value="${goal}" aria-label="Weekly minutes goal">
        <div class="pt-goal-head">
          <strong>${icon('trophy')} Weekly goal</strong>
          <span class="pt-goal-text" data-pt-goal-text>${week.minutes} of ${goal} min${reached ? ' · goal reached' : ''}</span>
        </div>
        <div class="progress-bar pt-goal-bar" role="progressbar" aria-label="Weekly minutes goal progress" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(week.minutes, goal)}" data-pt-goal-bar><i style="width:${pct}%"></i></div>
        <span class="pt-goal-pct" data-pt-goal-pct>${pct}% of your weekly goal</span>
        <div class="pt-goal-set" role="group" aria-label="Pick a weekly minutes goal">
          ${WEEKLY_GOALS.map((n) => `<button class="nf-chip lib-group-btn${n === goal ? ' is-active' : ''}" type="button" data-pt-goal-set="${n}" aria-pressed="${n === goal}">${n} min</button>`).join('')}
        </div>
        <form class="pt-goal-form" data-pt-goal-form novalidate>
          <label class="pt-goal-label" for="pt-goal-input">Your own goal (minutes)</label>
          <input class="input input-sm pt-goal-input" id="pt-goal-input" type="number" inputmode="numeric" min="5" max="1000" step="5" value="${goal}" data-pt-goal-input>
          <button class="btn btn-primary btn-sm" type="submit">${icon('check')} Save goal</button>
        </form>
      </div>`;
}

/* About six minutes for one play. */
export const MINUTES_PER_PLAY = 6;
const DAY_MS = 86400000;
const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dayKeyOf(date) {
  return dateKey(date);
}

/* The last 7 days, oldest first: [{ key, label, letter, isToday, minutes, plays }]. */
export function weekBars(days, plays, today = new Date()) {
  const has = new Set(days);
  const start = startOfDay(today);
  const out = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(start.getTime() - i * DAY_MS);
    const key = dayKeyOf(d);
    /* One play on a day adds about six minutes to that day. */
    const dayPlays = has.has(key) ? 1 : 0;
    out.push({
      key,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      letter: LETTERS[d.getDay()],
      isToday: i === 0,
      plays: dayPlays,
      minutes: dayPlays * MINUTES_PER_PLAY,
    });
  }
  return out;
}

/* All the playtime numbers from the saved data. */
export function playtimeStats(plays = readPlays(), days = readPlayDays(), today = new Date()) {
  const counts = Object.values(plays).filter((n) => Number.isFinite(n) && n > 0);
  const totalPlays = counts.reduce((sum, n) => sum + n, 0);
  const totalMinutes = totalPlays * MINUTES_PER_PLAY;
  const bars = weekBars(days, plays, today);
  const weekStart = bars.length ? bars[0].key : dayKeyOf(today);
  const weekEnd = bars.length ? bars[bars.length - 1].key : weekStart;
  /* Plays this week: the play days in the last 7 days (one play a day adds six minutes). */
  const weekDays = days.filter((key) => key >= weekStart && key <= weekEnd);
  const weekPlays = weekDays.length;
  const weekMinutes = weekPlays * MINUTES_PER_PLAY;
  /* Most played game: the highest play count. A tie goes to the game's title. */
  const ranked = Object.keys(plays)
    .filter((id) => GAME_MAP[id] && plays[id] > 0)
    .map((id) => ({ id, count: plays[id], game: GAME_MAP[id] }))
    .sort((a, b) => (b.count - a.count) || a.game.title.localeCompare(b.game.title));
  const mostPlayed = ranked[0] || null;
  const streak = streakStats(days);
  return {
    totalPlays, totalMinutes, weekPlays, weekMinutes, bars, mostPlayed, top: ranked.slice(0, 5),
    streak: streak.current, best: streak.best, gamesPlayed: ranked.length,
    avgPerDay: weekDays.length ? Math.round(weekMinutes / 7) : 0,
    weekDaysPlayed: weekDays.length,
  };
}

/* "Your week": the last 7 days. Plays this week uses the same play-day count as the
   "Plays this week" stat on this page (one play a day adds one play). Minutes are not
   stored, so each play counts as MINUTES_PER_PLAY. Top genre = the genre with the most
   play log entries this week. */
export function yourWeekStats(today = new Date(), log = readPlayLog(), days = readPlayDays()) {
  const bars = weekBars(days, {}, today);
  const weekStart = bars.length ? bars[0].key : dayKeyOf(today);
  const weekEnd = bars.length ? bars[bars.length - 1].key : weekStart;
  const genreCounts = new Map();
  Object.keys(log || {}).forEach((gameId) => {
    const game = GAME_MAP[gameId];
    if (!game) return;
    const list = Array.isArray(log[gameId]) ? log[gameId] : [];
    list.forEach((entry) => {
      const key = String((entry && entry.d) || '');
      if (key < weekStart || key > weekEnd) return;
      const genre = game.genre || 'other';
      genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1);
    });
  });
  const dayList = Array.isArray(days) ? days : [];
  const plays = new Set(dayList.filter((key) => key >= weekStart && key <= weekEnd)).size;
  const top = Array.from(genreCounts.entries())
    .map(([genre, count]) => ({ genre, label: genreOf(genre).label, count }))
    .sort((a, b) => (b.count - a.count) || a.label.localeCompare(b.label))[0] || null;
  return { plays, minutes: plays * MINUTES_PER_PLAY, topGenre: top };
}

function yourWeekHTML(today = new Date()) {
  const week = yourWeekStats(today);
  const genre = week.topGenre;
  return `
    <section class="panel pt-week" data-pt-week aria-labelledby="pt-week-title">
      <div class="panel-title-row"><h2 id="pt-week-title">${icon('calendar')} Your week</h2><span class="pt-chart-total">Last 7 days</span></div>
      <div class="pt-week-grid">
        <div class="pt-week-stat"><small>Plays this week</small><strong data-pt-week-plays>${week.plays}</strong></div>
        <div class="pt-week-stat"><small>Minutes this week</small><strong data-pt-week-minutes>${week.minutes}</strong><span>about ${MINUTES_PER_PLAY} min a play</span></div>
        <div class="pt-week-stat"><small>Top genre this week</small><strong data-pt-week-genre>${genre ? esc(genre.label) : 'No plays yet'}</strong>${genre ? `<span>${genre.count} ${genre.count === 1 ? 'play' : 'plays'}</span>` : '<span>Play a game to see it here</span>'}</div>
      </div>
      ${weeklyGoalHTML(week)}
    </section>`;
}

/* Games played on each day from the play log: { "YYYY-MM-DD": number of different games }.
   A day in playDays with no log entry counts as one game. */
export function gamesPerDay(days = readPlayDays(), log = readPlayLog()) {
  const sets = new Map();
  Object.keys(log || {}).forEach((gameId) => {
    if (!GAME_MAP[gameId]) return;
    const list = Array.isArray(log[gameId]) ? log[gameId] : [];
    list.forEach((entry) => {
      const key = String((entry && entry.d) || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
      if (!sets.has(key)) sets.set(key, new Set());
      sets.get(key).add(gameId);
    });
  });
  const out = {};
  sets.forEach((set, key) => { out[key] = set.size; });
  (Array.isArray(days) ? days : []).forEach((key) => {
    if (!out[key] && /^\d{4}-\d{2}-\d{2}$/.test(String(key))) out[key] = 1;
  });
  return out;
}

/* The last 8 weeks as a grid of days, oldest first in weeks from Monday to Sunday.
   Each cell: { key, count, level (0-4), future, isToday }. */
export function heatmapCells(days = readPlayDays(), log = readPlayLog(), today = new Date()) {
  const counts = gamesPerDay(days, log);
  const start = startOfDay(today);
  const todayN = Math.round(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()) / DAY_MS);
  const dow = (start.getDay() + 6) % 7; /* Monday = 0 */
  const firstMonday = todayN - dow - 7 * 7; /* Monday of the week 7 weeks ago */
  const cells = [];
  for (let i = 0; i < 56; i += 1) {
    const n = firstMonday + i;
    const d = new Date(n * DAY_MS);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    const future = n > todayN;
    const count = future ? 0 : (Number(counts[key]) || 0);
    cells.push({ key, count, level: Math.min(4, count), future, isToday: n === todayN });
  }
  return cells;
}

function heatmapHTML(today = new Date()) {
  const cells = heatmapCells(undefined, undefined, today);
  const active = cells.filter((c) => c.count > 0).length;
  return `
    <section class="panel pt-heat" data-pt-heat aria-labelledby="pt-heat-title">
      <div class="panel-title-row"><h2 id="pt-heat-title">${icon('calendar')} Last 8 weeks</h2><span class="pt-chart-total" data-pt-heat-active>${active} ${active === 1 ? 'day' : 'days'} with plays</span></div>
      <div class="pt-hm-wrap">
        <div class="pt-hm-days" aria-hidden="true"><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span>Sun</span></div>
        <div class="pt-hm" role="img" aria-label="Play heat map of the last 8 weeks. Darker squares mean more games were played that day.">
          ${cells.map((c) => (c.future
    ? '<span class="pt-hm-cell is-future" aria-hidden="true"></span>'
    : `<span class="pt-hm-cell is-l${c.level}${c.isToday ? ' is-today' : ''}" data-pt-hm-day="${esc(c.key)}" data-pt-hm-count="${c.count}" title="${esc(dayLabel(c.key))}: ${c.count} ${c.count === 1 ? 'game' : 'games'}" aria-label="${esc(dayLabel(c.key))}: ${c.count} ${c.count === 1 ? 'game' : 'games'}"></span>`)).join('')}
        </div>
      </div>
      <div class="pt-hm-legend" aria-hidden="true"><span>Less</span><i class="pt-hm-cell is-l0"></i><i class="pt-hm-cell is-l1"></i><i class="pt-hm-cell is-l2"></i><i class="pt-hm-cell is-l3"></i><i class="pt-hm-cell is-l4"></i><span>More</span></div>
      <p class="section-fineprint">${icon('info')} Each square is one day. Darker squares mean more games were played that day. Hover or tap a square to see the date and the count.</p>
    </section>`;
}

/* Plays by genre from the saved play counts (plays): top 5 genres, highest first. */
export function genrePlays(plays = readPlays()) {
  const totals = new Map();
  let total = 0;
  Object.keys(plays || {}).forEach((id) => {
    const game = GAME_MAP[id];
    const n = Number(plays[id]);
    if (!game || !Number.isFinite(n) || n <= 0) return;
    const genre = game.genre || 'other';
    totals.set(genre, (totals.get(genre) || 0) + n);
    total += n;
  });
  const rows = Array.from(totals.entries())
    .map(([genre, count]) => ({ genre, label: genreOf(genre).label, count, pct: total ? Math.round((count / total) * 100) : 0 }))
    .sort((a, b) => (b.count - a.count) || a.label.localeCompare(b.label));
  return { total, top: rows.slice(0, 5), all: rows };
}

/* One month as a Monday-first calendar. monthOffset 0 is the month of `today`;
   -1 is the month before and so on. Positive offsets are clamped to 0, so the
   calendar never goes past the current month. Each cell is a blank, or a day with
   { day, key, played, isToday, future }. */
export function monthCalendar(days = readPlayDays(), today = new Date(), monthOffset = 0) {
  const off = Math.min(0, Math.trunc(Number(monthOffset) || 0));
  const first = new Date(today.getFullYear(), today.getMonth() + off, 1);
  const y = first.getFullYear();
  const m = first.getMonth();
  const offset = (first.getDay() + 6) % 7; /* Monday = 0 */
  const count = new Date(y, m + 1, 0).getDate();
  const has = new Set(Array.isArray(days) ? days : []);
  const todayKey = dayKeyOf(today);
  const cells = [];
  for (let i = 0; i < offset; i += 1) cells.push({ blank: true });
  for (let d = 1; d <= count; d += 1) {
    const key = dateKey(new Date(y, m, d));
    cells.push({ day: d, key, played: has.has(key), isToday: key === todayKey, future: key > todayKey });
  }
  return {
    title: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    offset: off,
    cells,
    played: cells.filter((c) => c.played).length,
  };
}

function genreChartHTML() {
  const data = genrePlays();
  const max = data.top.length ? data.top[0].count : 0;
  return `
    <section class="panel pt-genres" data-pt-genres aria-labelledby="pt-genres-title">
      <div class="panel-title-row"><h2 id="pt-genres-title">${icon('chart')} Plays by genre</h2><span class="pt-chart-total" data-pt-genre-total>Top ${Math.min(5, data.top.length)} of ${data.all.length || 0} ${data.all.length === 1 ? 'genre' : 'genres'}</span></div>
      ${data.top.length
    ? `<ol class="pt-gb-list" aria-label="Top 5 genres by plays">${data.top.map((row, i) => `<li class="pt-gb-row" data-pt-genre="${esc(row.genre)}" data-pt-genre-count="${row.count}"><span class="pt-gb-rank">${i + 1}</span><span class="pt-gb-label">${esc(row.label)}</span><span class="pt-gb-track" role="img" aria-label="${esc(row.label)}: ${row.count} ${row.count === 1 ? 'play' : 'plays'}"><i style="width:${max ? Math.max(6, Math.round((row.count / max) * 100)) : 0}%"></i></span><span class="pt-gb-count">${row.count} ${row.count === 1 ? 'play' : 'plays'} <small>${row.pct}%</small></span></li>`).join('')}</ol>`
    : `<div class="mini-empty">${icon('gamepad')} <span>No plays yet. Play a game and your top genres show up here.</span></div>`}
      <p class="section-fineprint">${icon('info')} Counts come from the saved play counts for each game. The top 5 genres are shown.</p>
    </section>`;
}

function calendarHTML(today = new Date(), monthOffset = 0) {
  const cal = monthCalendar(undefined, today, monthOffset);
  const heads = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const atCurrent = cal.offset >= 0;
  return `
    <section class="panel pt-cal" data-pt-cal data-pt-cal-offset="${cal.offset}" aria-labelledby="pt-cal-title">
      <div class="pt-cal-nav">
        <button class="btn btn-ghost btn-sm pt-cal-nav-btn" type="button" data-pt-cal-prev aria-label="Show the previous month">${icon('chevron-left')} Previous month</button>
        <h2 id="pt-cal-title">${icon('calendar')} ${esc(cal.title)}</h2>
        <button class="btn btn-ghost btn-sm pt-cal-nav-btn" type="button" data-pt-cal-next aria-label="Show the next month"${atCurrent ? ' disabled aria-disabled="true"' : ''}>Next month ${icon('chevron-right')}</button>
      </div>
      <div class="pt-cal-meta"><span class="pt-chart-total" data-pt-cal-played>${cal.played} ${cal.played === 1 ? 'day' : 'days'} with plays</span></div>
      ${monthLineHTML(today)}
      <div class="pt-cal-grid" role="grid" aria-label="Plays in ${esc(cal.title)}">
        ${heads.map((h, i) => `<span class="pt-cal-head" role="columnheader" aria-label="${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}">${h}</span>`).join('')}
        ${cal.cells.map((c) => (c.blank
    ? '<span class="pt-cal-cell is-blank" aria-hidden="true"></span>'
    : `<span class="pt-cal-cell${c.played ? ' is-played' : ''}${c.isToday ? ' is-today' : ''}${c.future ? ' is-future' : ''}" role="gridcell" data-pt-cal-day="${esc(c.key)}" data-pt-cal-played="${c.played}" title="${esc(dayLabel(c.key))}: ${c.played ? 'played' : 'no play'}" aria-label="${esc(dayLabel(c.key))}: ${c.played ? 'played' : 'no play'}">${c.day}${c.played ? '<i class="pt-cal-dot" aria-hidden="true"></i>' : ''}</span>`)).join('')}
      </div>
      <div class="pt-cal-legend" aria-hidden="true"><span><i class="pt-cal-swatch is-played"></i> Day with plays</span><span><i class="pt-cal-swatch is-today"></i> Today</span></div>
      <p class="section-fineprint">${icon('info')} Days with plays come from the play days saved in this browser.</p>
    </section>`;
}

/* This month: plays, different games and minutes for the month of `today` (local time).
   Plays and games come from the play log. A play day with no log entry still counts as
   one play, the same way the rest of this page counts plays. */
export function monthStats(today = new Date(), log = readPlayLog(), days = readPlayDays()) {
  const prefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  let plays = 0;
  const games = new Set();
  const logDays = new Set();
  Object.keys(log || {}).forEach((gameId) => {
    if (!GAME_MAP[gameId]) return;
    const list = Array.isArray(log[gameId]) ? log[gameId] : [];
    list.forEach((entry) => {
      const key = String((entry && entry.d) || '');
      if (!key.startsWith(prefix)) return;
      plays += 1;
      games.add(gameId);
      logDays.add(key);
    });
  });
  (Array.isArray(days) ? days : []).forEach((key) => {
    const k = String(key || '');
    if (k.startsWith(prefix) && !logDays.has(k)) plays += 1;
  });
  return { key: prefix, plays, games: games.size, minutes: plays * MINUTES_PER_PLAY };
}

/* The "This month" summary line, shown above the calendar grid. */
function monthLineHTML(today = new Date()) {
  const m = monthStats(today);
  return `<p class="pt-month-line" data-pt-month="${esc(m.key)}">${icon('calendar')} <strong>This month</strong><span class="pt-month-sep" aria-hidden="true">·</span><span data-pt-month-plays>${m.plays} ${m.plays === 1 ? 'play' : 'plays'}</span><span class="pt-month-sep" aria-hidden="true">·</span><span data-pt-month-games>${m.games} ${m.games === 1 ? 'game' : 'games'}</span><span class="pt-month-sep" aria-hidden="true">·</span><span data-pt-month-minutes>${m.minutes} ${m.minutes === 1 ? 'minute' : 'minutes'}</span></p>`;
}

/* "1 ha 12 min", "45 min", "0 min". */
export function durationText(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

/* A readable date for a "YYYY-MM-DD" key, for example "Mon, 21 Dec 2026". */
export function dayLabel(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
  if (!m) return '';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/* The play history grouped by day, newest first. Today and Yesterday have their own names.
   Each day holds the games played that day (newest first) and the play count. */
export function playHistoryByDay(today = new Date(), log = readPlayLog()) {
  const todayKey = dayKeyOf(today);
  const yKey = dayKeyOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1));
  const days = new Map();
  Object.keys(log || {}).forEach((gameId) => {
    const game = GAME_MAP[gameId];
    const list = Array.isArray(log[gameId]) ? log[gameId] : [];
    if (!game) return;
    list.forEach((entry) => {
      const key = String((entry && entry.d) || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
      if (!days.has(key)) days.set(key, new Map());
      const games = days.get(key);
      const row = games.get(gameId) || { game, count: 0, lastAt: '' };
      row.count += 1;
      const at = String((entry && entry.t) || '');
      if (at > row.lastAt) row.lastAt = at;
      games.set(gameId, row);
    });
  });
  return Array.from(days.keys()).sort().reverse().map((key) => {
    const rows = Array.from(days.get(key).values()).sort((a, b) => (b.lastAt > a.lastAt ? 1 : b.lastAt < a.lastAt ? -1 : 0) || a.game.title.localeCompare(b.game.title));
    const count = rows.reduce((sum, r) => sum + r.count, 0);
    const label = key === todayKey ? 'Today' : key === yKey ? 'Yesterday' : dayLabel(key);
    /* "Yesterday" is the full heading; older days show the date. */
    return { key, label, isToday: key === todayKey, isYesterday: key === yKey, count, minutes: count * MINUTES_PER_PLAY, games: rows };
  });
}

function historyHTML(days) {
  if (!days.length) {
    return `<div class="mini-empty">${icon('clock')} <span>No play history yet. Play a game and it shows up here, grouped by day.</span></div>`;
  }
  return `<ol class="pt-history" data-pt-history>${days.map((day) => `
    <li class="pt-day${day.isToday ? ' is-today' : ''}" data-pt-day="${esc(day.key)}">
      <div class="pt-day-head">
        <div><h3 class="pt-day-title">${icon(day.isToday ? 'sparkles' : 'calendar')} ${esc(day.label)}</h3></div>
        <span class="pt-day-count" data-pt-day-count>${day.count} ${day.count === 1 ? 'play' : 'plays'} <small>· ${esc(durationText(day.minutes))}</small></span>
      </div>
      <ul class="pt-day-games">${day.games.map((row) => `<li><a href="#/game/${esc(row.game.id)}">${esc(row.game.title)}</a><span class="pt-top-count">${row.count} ${row.count === 1 ? 'play' : 'plays'}</span></li>`).join('')}</ul>
    </li>`).join('')}</ol>`;
}

function barHTML(bar, max) {
  const pct = max > 0 ? Math.round((bar.minutes / max) * 100) : 0;
  const value = bar.minutes > 0 ? `${bar.minutes} min` : '0';
  return `<li class="pt-bar${bar.isToday ? ' is-today' : ''}${bar.minutes ? ' has-play' : ''}">
    <span class="pt-bar-value">${esc(value)}</span>
    <span class="pt-bar-track" role="img" aria-label="${esc(bar.label)} ${bar.isToday ? '(today)' : ''}: ${esc(bar.minutes ? `${bar.minutes} minutes` : 'no play')}"><i style="height:${Math.max(pct, bar.minutes ? 8 : 0)}%"></i></span>
    <span class="pt-bar-day">${esc(bar.letter)}</span>
  </li>`;
}

export function playtimeView() {
  const stats = playtimeStats();
  const days = playHistoryByDay();
  const max = Math.max(...stats.bars.map((b) => b.minutes), 0);
  const most = stats.mostPlayed;
  const html = `
  <div class="page page--playtime">
    ${pageHead({
      eyebrow: `${icon('clock')} PLAYTIME STATS`,
      title: 'Your playtime, by the numbers.',
      desc: 'Real numbers from the data saved in this browser. One play counts as about six minutes.',
      actions: `<a class="btn btn-ghost" href="#/home">${icon('home')} Back to Home</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Find a game</a>`,
    })}

    ${yourWeekHTML()}

    <div class="pt-grid">
      <section class="pt-stat pt-stat--main" aria-labelledby="pt-total-title">
        <span class="pt-stat-icon">${icon('play')}</span>
        <div><small id="pt-total-title">Total plays</small><strong data-pt="plays">${stats.totalPlays}</strong><span>${icon('clock')} ${esc(durationText(stats.totalMinutes))} played</span></div>
      </section>
      <section class="pt-stat">
        <span class="pt-stat-icon">${icon('clock')}</span>
        <div><small>Total minutes</small><strong data-pt="minutes">${stats.totalMinutes}</strong><span>about ${MINUTES_PER_PLAY} min a play</span></div>
      </section>
      <section class="pt-stat">
        <span class="pt-stat-icon">${icon('calendar')}</span>
        <div><small>Plays this week</small><strong data-pt="week">${stats.weekPlays}</strong><span>${esc(durationText(stats.weekMinutes))} in the last 7 days</span></div>
      </section>
      <section class="pt-stat">
        <span class="pt-stat-icon">${icon('flame')}</span>
        <div><small>Longest streak</small><strong data-pt="streak">${stats.best} ${stats.best === 1 ? 'day' : 'days'}</strong><span>Current streak: ${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}</span></div>
      </section>
    </div>

    <div class="pt-cols">
      <section class="panel pt-chart" aria-labelledby="pt-chart-title">
        <div class="panel-title-row"><h2 id="pt-chart-title">${icon('chart')} Last 7 days</h2><span class="pt-chart-total">${esc(durationText(stats.weekMinutes))} this week</span></div>
        <ol class="pt-bars" aria-label="Minutes played on each of the last 7 days">${stats.bars.map((b) => barHTML(b, max)).join('')}</ol>
        <p class="section-fineprint">${icon('info')} Each day you played adds about ${MINUTES_PER_PLAY} minutes. The bars use the play days saved in this browser.</p>
      </section>

      <section class="panel pt-most" aria-labelledby="pt-most-title">
        <div class="panel-title-row"><h2 id="pt-most-title">${icon('trophy')} Most played game</h2></div>
        ${most
    ? `<a class="pt-most-card" href="#/game/${esc(most.game.id)}">
            <span class="pt-most-art placeholder-art" aria-hidden="true"></span>
            <span><strong>${esc(most.game.title)}</strong><small>${esc(genreOf(most.game.genre).label)}</small><em>${most.count} ${most.count === 1 ? 'play' : 'plays'} · ${esc(durationText(most.count * MINUTES_PER_PLAY))}</em></span>
          </a>`
    : `<div class="mini-empty">${icon('gamepad')} <span>No plays yet. Start a game and your most played game shows up here.</span></div>`}
        ${stats.top.length > 1 ? `<ol class="pt-top" aria-label="Games by plays">${stats.top.slice(1).map((row, i) => `<li><span class="pt-top-rank">${i + 2}</span><a href="#/game/${esc(row.game.id)}">${esc(row.game.title)}</a><span class="pt-top-count">${row.count} ${row.count === 1 ? 'play' : 'plays'}</span></li>`).join('')}</ol>` : ''}
        <p class="section-fineprint">${icon('info')} Counts come from every play you started in this browser.</p>
      </section>
    </div>
    ${heatmapHTML()}
    <div class="pt-cols pt-cols--cal">
      ${genreChartHTML()}
      ${calendarHTML()}
    </div>
    <section class="panel pt-history-panel" aria-labelledby="pt-history-title" data-pt-history-panel>
      <div class="panel-title-row"><h2 id="pt-history-title">${icon('clock')} Play history by day</h2><span class="pt-chart-total">${days.length} ${days.length === 1 ? 'day' : 'days'} with plays</span></div>
      ${historyHTML(days)}
    </section>
    ${stats.totalPlays === 0 ? `<div class="inline-note">${icon('info')}<div><strong>No plays saved yet.</strong> Open any game, press Play and then Start in the launcher. Then come back to see your playtime.</div></div>` : ''}
  </div>`;

  return {
    title: 'Playtime Stats', html,
    mount(root) {
      /* Calendar month: 0 is the current month. It never goes past the current month. */
      let calOffset = 0;
      const paintCalendar = () => {
        const old = root && root.querySelector ? root.querySelector('[data-pt-cal]') : null;
        if (!old) return;
        const wrap = document.createElement('div');
        wrap.innerHTML = calendarHTML(new Date(), calOffset).trim();
        const fresh = wrap.firstElementChild;
        if (fresh) old.replaceWith(fresh);
      };
      const onClick = (event) => {
        const calBtn = event.target.closest ? event.target.closest('[data-pt-cal-prev], [data-pt-cal-next]') : null;
        if (calBtn) {
          event.preventDefault();
          if (calBtn.disabled) return;
          const isPrev = calBtn.hasAttribute('data-pt-cal-prev');
          const next = Math.min(0, calOffset + (isPrev ? -1 : 1));
          if (next === calOffset) return;
          calOffset = next;
          paintCalendar();
          const same = root.querySelector(isPrev ? '[data-pt-cal-prev]' : '[data-pt-cal-next]');
          const target = same && !same.disabled ? same : root.querySelector('[data-pt-cal-prev]');
          if (target) { try { target.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
          return;
        }
        const btn = event.target.closest ? event.target.closest('[data-pt-goal-set]') : null;
        if (!btn) return;
        event.preventDefault();
        const n = Number(btn.dataset.ptGoalSet);
        if (!Number.isFinite(n)) return;
        if (!writeWeeklyGoal(n)) { toast('Could not save the goal on this device.', { type: 'error', icon: 'alert' }); return; }
        toast(`Weekly goal set to ${n} minutes.`, { icon: 'check' });
        refresh({ scroll: false, preserveFocus: false });
      };
      const onSubmit = (event) => {
        const form = event.target.closest ? event.target.closest('[data-pt-goal-form]') : null;
        if (!form) return;
        event.preventDefault();
        const input = form.querySelector('[data-pt-goal-input]');
        const n = Math.round(Number(input ? input.value : NaN));
        if (!Number.isFinite(n) || n < 5 || n > 1000) {
          toast('Pick a goal from 5 to 1000 minutes.', { type: 'error', icon: 'alert' });
          if (input) { try { input.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
          return;
        }
        if (!writeWeeklyGoal(n)) { toast('Could not save the goal on this device.', { type: 'error', icon: 'alert' }); return; }
        toast(`Weekly goal set to ${n} minutes.`, { icon: 'check' });
        refresh({ scroll: false, preserveFocus: false });
      };
      if (root && root.addEventListener) {
        root.addEventListener('click', onClick);
        root.addEventListener('submit', onSubmit);
      }
      return () => {
        if (root && root.removeEventListener) {
          root.removeEventListener('click', onClick);
          root.removeEventListener('submit', onSubmit);
        }
      };
    },
  };
}
