// FlipPlayd — "Daily goal" card on Home.
// The goal (15, 30 or 60 minutes) is saved in the site state: settings.dailyGoal.
// Minutes played today come from the saved play history (playLog): one play counts
// as about six minutes, the same as on the Playtime page. Bad or missing data gives 0.

import { icon, esc } from '../ui.js';
import { store } from '../store.js';
import { readPlayLog } from './home-most-played.js';
import { dateKey } from './play-streak.js';
import { MINUTES_PER_PLAY } from './playtime.js';
import { rowMenuHTML } from './home-rows.js';

export const DAILY_GOALS = [15, 30, 60];
export const DEFAULT_DAILY_GOAL = 30;

/* The saved daily goal in minutes. Anything else gives 30. */
export function readDailyGoal(state = store.state) {
  const value = Number(state && state.settings ? state.settings.dailyGoal : 0);
  return DAILY_GOALS.includes(value) ? value : DEFAULT_DAILY_GOAL;
}

/* Minutes played today from the saved play log. */
export function todayMinutes(today = new Date(), log = readPlayLog()) {
  const key = dateKey(today);
  let count = 0;
  Object.keys(log || {}).forEach((gameId) => {
    const list = Array.isArray(log[gameId]) ? log[gameId] : [];
    list.forEach((entry) => { if (entry && entry.d === key) count += 1; });
  });
  return count * MINUTES_PER_PLAY;
}

/* The small card for Home: a ring, "Today X of Y min" and "Goal reached" when it passes. */
export function dailyGoalHTML() {
  const goal = readDailyGoal();
  const minutes = todayMinutes();
  const pct = Math.min(100, Math.round((minutes / goal) * 100));
  const reached = minutes >= goal;
  const left = Math.max(0, goal - minutes);
  return `
        <section class="dg-card nh-section" data-daily-goal data-dg-minutes="${minutes}" data-dg-goal="${goal}" aria-labelledby="dg-title">
          <div class="dg-ring" role="progressbar" aria-label="Daily goal progress" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(minutes, goal)}" style="--dg-pct:${pct}">
            <span class="dg-ring-in"><strong>${pct}%</strong></span>
          </div>
          <div class="dg-copy">
            <h2 id="dg-title">${icon('clock')} Daily goal</h2>
            <p class="dg-line" data-dg-line>Today ${minutes} of ${goal} min</p>
            <p class="dg-status${reached ? ' is-reached' : ''}" data-dg-status>${reached ? `${icon('check')} Goal reached` : `${left} min to go`}</p>
          </div>
          <div class="dg-actions">
            <a class="nh-see-all" href="#/settings">Change goal ${icon('chevron-right')}</a>
            ${rowMenuHTML('goal', 'Daily goal')}
          </div>
        </section>`;
}
