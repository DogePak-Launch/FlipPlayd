// FlipPlayd — "Your stats" card on your own profile.
// Four numbers from data already saved in this browser: total plays and games
// played (the plays field in flipplayd:site:v1), favorites (state.favorites)
// and the best streak (playDays, same rule as the Play streak card on Home).
// This card is read-only. It never changes any saved data.

import { icon, esc } from '../ui.js';
import { store } from '../store.js';
import { readPlays } from './home-most-played.js';
import { readPlayDays, streakStats } from './play-streak.js';

/* The four numbers for the card. Missing or bad data gives 0. */
export function profileStats() {
  const plays = Object.values(readPlays());
  const totalPlays = plays.reduce((sum, n) => sum + n, 0);
  const gamesPlayed = plays.length;
  const favList = store.state && Array.isArray(store.state.favorites) ? store.state.favorites : [];
  const favorites = new Set(favList.filter((id) => typeof id === 'string' && id)).size;
  const bestStreak = streakStats(readPlayDays()).best;
  return { totalPlays, gamesPlayed, favorites, bestStreak };
}

function tileHTML(key, value, label, iconName) {
  return `
        <div class="pst-tile" data-stat="${esc(key)}">
          <span class="pst-icon" aria-hidden="true">${icon(iconName)}</span>
          <strong class="pst-num" data-stat-value>${value}</strong>
          <small class="pst-label">${esc(label)}</small>
        </div>`;
}

/* The "Your stats" card for your own profile. Sits under the profile header, above Achievements. */
export function profileStatsHTML() {
  const s = profileStats();
  const head = 'Your stats';
  return `
    <section class="panel pst" aria-labelledby="profile-stats-title" data-profile-stats>
      <div class="panel-title-row pst-head">
        <h2 id="profile-stats-title">${icon('chart')}${head}</h2>
      </div>
      <div class="pst-grid">
        ${tileHTML('total-plays', s.totalPlays, 'Total plays', 'gamepad')}
        ${tileHTML('games-played', s.gamesPlayed, 'Games played', 'grid')}
        ${tileHTML('favorites', s.favorites, 'Favorites', 'heart')}
        ${tileHTML('best-streak', s.bestStreak, 'Best streak', 'flame')}
      </div>
      <p class="section-fineprint">${icon('info')} Numbers come from your plays, favorites and play days saved in this browser.</p>
    </section>`;
}
