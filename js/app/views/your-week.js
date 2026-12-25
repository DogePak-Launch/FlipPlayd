// FlipPlayd — "Your week" card on Home: plays, minutes and days played in the last
// seven days, from the saved play data. Links to Playtime and Pulse.

import { icon, esc } from '../ui.js';
import { playtimeStats, durationText } from './playtime.js';
import { rowMenuHTML } from './home-rows.js';

export function yourWeekHTML(today = new Date()) {
  const stats = playtimeStats(undefined, undefined, today);
  const plays = stats.weekPlays;
  const minutes = stats.weekMinutes;
  const days = stats.weekDaysPlayed || 0;
  return `
    <section class="nh-section hw-card" data-your-week aria-labelledby="hw-title">
      <div class="nh-head"><h2 id="hw-title">${icon('calendar')} Your week</h2><div class="nh-head-tools">${rowMenuHTML('week', 'Your week')}</div></div>
      <div class="hw-stats">
        <div class="hw-stat"><strong data-hw="plays">${plays}</strong><small>${plays === 1 ? 'play' : 'plays'}</small></div>
        <div class="hw-stat"><strong data-hw="minutes">${esc(durationText(minutes))}</strong><small>played</small></div>
        <div class="hw-stat"><strong data-hw="days">${days}</strong><small>${days === 1 ? 'day' : 'days'} played</small></div>
      </div>
      <div class="hw-actions">
        <a class="btn btn-ghost btn-sm" href="#/playtime">${icon('clock')} Open Playtime</a>
        <a class="btn btn-primary btn-sm" href="#/pulse">${icon('flame')} This week on FlipPlayd</a>
      </div>
    </section>`;
}
