// FlipPlayd — "Weekly quest" card on Home: "Play 5 games this week".
// Progress counts the different games played this week (Monday to today), not the days:
//   - s.playLog[gameId] entries whose date d is Monday..today (saved play history);
//   - plus games in s.plays (saved play counts) whose library entry was last opened this
//     week when the play log has no dated entry for them (saved data from before the log);
//   - plus, when there is no play log for this week at all but a play day this week is saved,
//     the games with a saved play count (older saved data).
// A game counts once, even with several plays.
// The coin reward is paid once for that week and kept in flipplayd:weeklyquest:v1 as
// { claimed: "YYYY-MM-DD" } (the Monday of the claimed week). Coins go to the saved coins field.

import { icon, esc, fmtInt } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { readSavedData, changeSaved } from './saved.js';
import { dateKey } from './play-streak.js';
import { rowMenuHTML } from './home-rows.js';
import { logCoins } from './coin-log.js';

export const WEEKLY_GOAL = 5;
export const WEEKLY_REWARD = 25;
export const WEEKLY_KEY = 'flipplayd:weeklyquest:v1';

/* Monday of the week of a date, as "YYYY-MM-DD". */
export function weekStartKey(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dow = (d.getDay() + 6) % 7; /* Monday = 0 */
  d.setDate(d.getDate() - dow);
  return dateKey(d);
}

function readClaim() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(WEEKLY_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof parsed.claimed === 'string' ? parsed.claimed : '';
  } catch (err) {
    return '';
  }
}

function writeClaim(week) {
  try { window.localStorage.setItem(WEEKLY_KEY, JSON.stringify({ claimed: week })); return true; } catch (err) { return false; }
}

function isDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/* True when a date key is inside Monday..today of the week that holds today. */
function inThisWeek(key, start, end) {
  return isDateKey(key) && key >= start && key <= end;
}

/* The distinct game ids played this week (Monday to today). Bad or missing data gives []. */
export function weekPlayedGames(today = new Date(), saved = readSavedData() || {}) {
  const start = weekStartKey(today);
  const end = dateKey(today);
  const data = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  const log = data.playLog && typeof data.playLog === 'object' && !Array.isArray(data.playLog) ? data.playLog : {};
  const plays = data.plays && typeof data.plays === 'object' && !Array.isArray(data.plays) ? data.plays : {};
  const games = new Set();

  /* 1. Saved play log: a game counts when one entry is dated this week. */
  Object.keys(log).forEach((id) => {
    if (!GAME_MAP[id]) return;
    const list = Array.isArray(log[id]) ? log[id] : [];
    if (list.some((entry) => entry && inThisWeek(entry.d, start, end))) games.add(id);
  });

  /* 2. Saved play counts with a play this week (data saved before the play log):
        the library "last played" time tells when the game was last opened. */
  const library = Array.isArray(data.library) ? data.library : [];
  const mondayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  mondayStart.setDate(mondayStart.getDate() - ((mondayStart.getDay() + 6) % 7));
  const dayAfterToday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  library.forEach((entry) => {
    const id = entry && entry.gameId;
    if (!id || !GAME_MAP[id] || games.has(id)) return;
    const count = Number(plays[id]);
    if (!Number.isFinite(count) || count < 1) return;
    /* With a dated play log for this game, only the log decides. */
    if (Array.isArray(log[id]) && log[id].length) return;
    const t = Date.parse(entry.lastPlayed || '');
    if (Number.isFinite(t) && t >= mondayStart.getTime() && t < dayAfterToday.getTime()) games.add(id);
  });

  /* 3. No play log yet for this week, but a saved play day this week and saved play counts:
        older saved data with no dates per game. */
  if (!games.size) {
    const days = Array.isArray(data.playDays) ? data.playDays : [];
    if (days.some((key) => inThisWeek(key, start, end))) {
      Object.keys(plays).forEach((id) => {
        const count = Number(plays[id]);
        if (GAME_MAP[id] && Number.isFinite(count) && count > 0) games.add(id);
      });
    }
  }

  return Array.from(games);
}

/* How many different games were played this week (Monday to today). */
export function weekGameCount(today = new Date(), saved = readSavedData() || {}) {
  return weekPlayedGames(today, saved).length;
}

/* Pay the weekly reward once when the goal is reached. Returns the coins earned now (0 or reward). */
export function claimWeeklyQuest(today = new Date()) {
  const week = weekStartKey(today);
  const games = weekGameCount(today);
  if (games < WEEKLY_GOAL) return 0;
  if (readClaim() === week) return 0;
  let earned = 0;
  const saved = changeSaved((s) => {
    s.coins = (Number.isFinite(s.coins) ? s.coins : 0) + WEEKLY_REWARD;
    earned = WEEKLY_REWARD;
    return true;
  });
  if (!saved) return 0;
  if (!writeClaim(week)) return 0;
  logCoins(WEEKLY_REWARD, 'quest', 'Weekly quest');
  try { store.update(() => {}); } catch (err) { /* saved coins are right */ }
  return earned;
}

/* The Weekly quest card for Home. Sits next to the Daily goal card. */
export function weeklyQuestHTML(today = new Date()) {
  const games = weekGameCount(today);
  const week = weekStartKey(today);
  const claimed = readClaim() === week;
  const wereDone = games >= WEEKLY_GOAL;
  /* Claim on draw when the goal is reached and the reward is still open. */
  if (wereDone && !claimed) claimWeeklyQuest(today);
  const paid = readClaim() === week;
  /* One number for the ring, the aria value, the bar and the "to go" line. */
  const have = Math.min(WEEKLY_GOAL, games);
  const left = Math.max(0, WEEKLY_GOAL - have);
  const pct = Math.round((have / WEEKLY_GOAL) * 100);
  const saved = readSavedData() || {};
  const coins = Number.isFinite(saved.coins) ? saved.coins : (Number.isFinite(store.state.coins) ? store.state.coins : 0);
  const status = paid
    ? `${icon('check')} Reward claimed`
    : wereDone ? `${icon('gift')} Reward paid` : `${left} to go this week`;
  return `
        <section class="wq-card nh-section" data-weekly-quest data-wq-plays="${have}" data-wq-games="${have}" data-wq-total="${games}" data-wq-done="${paid}" data-wq-week="${esc(week)}" aria-labelledby="wq-title">
          <div class="wq-ring" role="progressbar" aria-label="Weekly quest progress" aria-valuemin="0" aria-valuemax="${WEEKLY_GOAL}" aria-valuenow="${have}" style="--wq-pct:${pct}">
            <span class="wq-ring-in"><strong data-wq-count>${have}/${WEEKLY_GOAL}</strong></span>
          </div>
          <div class="wq-copy">
            <h2 id="wq-title">${icon('trophy')} Weekly quest</h2>
            <p class="wq-line" data-wq-line>Play ${WEEKLY_GOAL} games this week</p>
            <span class="wq-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
            <p class="wq-status${paid ? ' is-reached' : ''}" data-wq-status>${status} · ${icon('coin')} +${WEEKLY_REWARD} coins <span data-wq-coins>(${fmtInt(coins)})</span></p>
          </div>
          <div class="wq-actions">
            <a class="nh-see-all" href="#/playtime">Open Playtime ${icon('chevron-right')}</a>
            ${rowMenuHTML('wquest', 'Weekly quest')}
          </div>
        </section>`;
}
