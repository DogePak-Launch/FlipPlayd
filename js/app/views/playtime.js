// FlipPlayd — Playtime Stats page (#/playtime) and the numbers it uses.
// Every number comes from the saved data in this browser: the play counts (plays),
// the play days (playDays) and the play history (flipplayd:recent:v1).

import { icon, esc, pageHead, genreOf, compact } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readPlays } from './home-most-played.js';
import { readPlayDays, streakStats, dateKey } from './play-streak.js';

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
  };
}

/* "1 ha 12 min", "45 min", "0 min". */
export function durationText(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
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
            <img src="${esc(most.game.image)}" alt="" width="120" height="80" loading="lazy" decoding="async">
            <span><strong>${esc(most.game.title)}</strong><small>${esc(genreOf(most.game.genre).label)} · ${esc(compact(most.game.players))} playing</small><em>${most.count} ${most.count === 1 ? 'play' : 'plays'} · ${esc(durationText(most.count * MINUTES_PER_PLAY))}</em></span>
          </a>`
    : `<div class="mini-empty">${icon('gamepad')} <span>No plays yet. Start a game and your most played game shows up here.</span></div>`}
        ${stats.top.length > 1 ? `<ol class="pt-top" aria-label="Games by plays">${stats.top.slice(1).map((row, i) => `<li><span class="pt-top-rank">${i + 2}</span><a href="#/game/${esc(row.game.id)}">${esc(row.game.title)}</a><span class="pt-top-count">${row.count} ${row.count === 1 ? 'play' : 'plays'}</span></li>`).join('')}</ol>` : ''}
        <p class="section-fineprint">${icon('info')} Counts come from every play you started in this browser.</p>
      </section>
    </div>
    ${stats.totalPlays === 0 ? `<div class="inline-note">${icon('info')}<div><strong>No plays saved yet.</strong> Open any game and press Play. Then come back to see your playtime.</div></div>` : ''}
  </div>`;

  return { title: 'Playtime Stats', html };
}
