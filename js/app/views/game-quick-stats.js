// FlipPlayd — "Your quick stats" block on the game page.
// Three numbers for this game, from data already saved in this browser:
// "Your plays" (plays), "Your rating" (ratings, or "Not rated") and
// "Last played" (library lastPlayed, or "Never"). Read-only: it never changes saved data.

import { esc, icon } from '../ui.js';
import { readSavedData, timeText } from './saved.js';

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
