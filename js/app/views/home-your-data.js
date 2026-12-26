// FlipPlayd — "Your data" summary card on Home.
// Real counts from the data saved in this browser: plays, games played, notes,
// tips, reviews, collections and badges. It links to Settings and to Your history.
// The card stays hidden for a brand-new visitor with 0 plays. Read-only.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readPlays } from './home-most-played.js';
import { readNotes } from './game-notes.js';
import { readTipCount } from './game-tips.js';
import { readReviews } from './game-review.js';
import { readCustomCollections } from './custom-collections.js';
import { readUnlocked } from './badge-engine.js';

/* The seven numbers, all from saved data. */
export function yourDataCounts() {
  const plays = readPlays() || {};
  const totalPlays = Object.values(plays).reduce((sum, n) => sum + (Number.isFinite(n) && n > 0 ? n : 0), 0);
  const gamesPlayed = Object.keys(plays).filter((id) => GAME_MAP[id] && Number(plays[id]) > 0).length;
  return {
    plays: totalPlays,
    games: gamesPlayed,
    notes: Object.keys(readNotes()).length,
    tips: readTipCount(),
    reviews: Object.keys(readReviews()).length,
    collections: readCustomCollections().length,
    badges: Object.keys(readUnlocked()).length,
  };
}

/* The card. Returns '' for a brand-new visitor with 0 plays. */
export function yourDataSummaryHTML() {
  const c = yourDataCounts();
  if (c.plays < 1) return '';
  const items = [
    { key: 'plays', label: 'Plays', value: c.plays, iconName: 'play', href: '#/playtime' },
    { key: 'games', label: 'Games played', value: c.games, iconName: 'gamepad', href: '#/playtime' },
    { key: 'notes', label: 'Notes', value: c.notes, iconName: 'edit', href: '#/notes' },
    { key: 'tips', label: 'Tips', value: c.tips, iconName: 'sparkles', href: '#/notes' },
    { key: 'reviews', label: 'Reviews', value: c.reviews, iconName: 'message', href: '#/reviews' },
    { key: 'collections', label: 'Collections', value: c.collections, iconName: 'layers', href: '#/collections' },
    { key: 'badges', label: 'Badges', value: c.badges, iconName: 'trophy', href: '#/achievements' },
  ];
  return `
        <section class="nh-section hd-section" data-home-your-data data-your-data-plays="${c.plays}" aria-labelledby="hd-title">
          <div class="nh-head">
            <h2 id="hd-title">${icon('chart')}Your data <span class="nh-count">${c.plays} ${c.plays === 1 ? 'play' : 'plays'}</span></h2>
            <div class="nh-head-tools">
              <a class="nh-see-all" href="#/history">Your history ${icon('chevron-right')}</a>
              <a class="nh-see-all" href="#/settings">Settings ${icon('chevron-right')}</a>
            </div>
          </div>
          <div class="hd-grid">
            ${items.map((it) => `<a class="hd-card" href="${it.href}" data-home-data-card="${it.key}"><span class="hd-icon" aria-hidden="true">${icon(it.iconName)}</span><strong data-home-data-value="${it.key}">${it.value}</strong><small>${esc(it.label)}</small></a>`).join('')}
          </div>
          <p class="hd-actions"><a class="btn btn-ghost btn-sm" href="#/settings">${icon('settings')} Open Settings</a><a class="btn btn-ghost btn-sm" href="#/history">${icon('clock')} Open your history</a><span class="hd-fine">Counts come from the data saved in this browser.</span></p>
        </section>`;
}
