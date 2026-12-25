// FlipPlayd — "Weekly quest" card on Home: "Play 5 games this week".
// Progress comes from saved play days (playDays) from Monday to today.
// The coin reward is paid once for that week and kept in flipplayd:weeklyquest:v1 as
// { claimed: "YYYY-MM-DD" } (the Monday of the claimed week). Coins go to the saved coins field.

import { icon, esc, fmtInt } from '../ui.js';
import { store } from '../store.js';
import { readSavedData, changeSaved, todayKey } from './saved.js';
import { readPlayDays, dateKey } from './play-streak.js';
import { rowMenuHTML } from './home-rows.js';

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

/* Play days in the current week (Monday to today). */
export function weekPlayDays(today = new Date(), days = readPlayDays()) {
  const start = weekStartKey(today);
  const end = dateKey(today);
  const has = new Set(Array.isArray(days) ? days : []);
  const out = [];
  for (let key = start; key <= end;) {
    if (has.has(key)) out.push(key);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!m) break;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    d.setDate(d.getDate() + 1);
    key = dateKey(d);
  }
  return out.length;
}

/* Pay the weekly reward once when the goal is reached. Returns the coins earned now (0 or reward). */
export function claimWeeklyQuest(today = new Date()) {
  const week = weekStartKey(today);
  const plays = weekPlayDays(today);
  if (plays < WEEKLY_GOAL) return 0;
  if (readClaim() === week) return 0;
  let earned = 0;
  const saved = changeSaved((s) => {
    s.coins = (Number.isFinite(s.coins) ? s.coins : 0) + WEEKLY_REWARD;
    earned = WEEKLY_REWARD;
    return true;
  });
  if (!saved) return 0;
  if (!writeClaim(week)) return 0;
  try { store.update(() => {}); } catch (err) { /* saved coins are right */ }
  return earned;
}

/* The Weekly quest card for Home. Sits next to the Daily goal card. */
export function weeklyQuestHTML(today = new Date()) {
  const plays = weekPlayDays(today);
  const week = weekStartKey(today);
  const claimed = readClaim() === week;
  const wereDone = plays >= WEEKLY_GOAL;
  /* Claim on draw when the goal is reached and the reward is still open. */
  if (wereDone && !claimed) claimWeeklyQuest(today);
  const paid = readClaim() === week;
  const have = Math.min(WEEKLY_GOAL, plays);
  const pct = Math.round((have / WEEKLY_GOAL) * 100);
  const saved = readSavedData() || {};
  const coins = Number.isFinite(saved.coins) ? saved.coins : (Number.isFinite(store.state.coins) ? store.state.coins : 0);
  const status = paid
    ? `${icon('check')} Reward claimed`
    : wereDone ? `${icon('gift')} Reward paid` : `${WEEKLY_GOAL - have} to go this week`;
  return `
        <section class="wq-card nh-section" data-weekly-quest data-wq-plays="${plays}" data-wq-done="${paid}" data-wq-week="${esc(week)}" aria-labelledby="wq-title">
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
