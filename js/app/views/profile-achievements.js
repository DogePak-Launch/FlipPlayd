// FlipPlayd — "Achievements" card on your own profile.
// Every badge is based on data already saved in this browser: the play history in
// state.library plus flipplayd:recent:v1, favorites, ratings and reviews.
// Nothing new is saved here and no saved data changes.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { readRatings } from './game-rating.js';
import { readReviews } from './game-review.js';

const RECENT_KEY = 'flipplayd:recent:v1';

function recentIds() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id) => typeof id === 'string' && GAME_MAP[id]);
  } catch (err) {
    return [];
  }
}

/* How many different games the player has played, from the demo library and Recently played. */
export function playedCount(state) {
  const ids = new Set();
  const library = state && Array.isArray(state.library) ? state.library : [];
  library.forEach((entry) => {
    if (entry && typeof entry.gameId === 'string' && GAME_MAP[entry.gameId]) ids.add(entry.gameId);
  });
  recentIds().forEach((id) => ids.add(id));
  return ids.size;
}

/* How many different games the player has in favorites. */
export function favoriteCount(state) {
  const list = state && Array.isArray(state.favorites) ? state.favorites : [];
  return new Set(list.filter((id) => typeof id === 'string' && GAME_MAP[id])).size;
}

export const PROFILE_BADGES = [
  { id: 'first-play', name: 'First play', hint: 'Play 1 game', icon: 'gamepad', goal: 1, count: (c) => c.played },
  { id: 'explorer', name: 'Explorer', hint: 'Play 5 games', icon: 'compass', goal: 5, count: (c) => c.played },
  { id: 'regular', name: 'Regular', hint: 'Play 10 games', icon: 'flame', goal: 10, count: (c) => c.played },
  { id: 'collector', name: 'Collector', hint: 'Save 5 favorite games', icon: 'heart-fill', goal: 5, count: (c) => c.favorites },
  { id: 'star-giver', name: 'Star giver', hint: 'Rate 3 games', icon: 'star-fill', goal: 3, count: (c) => c.ratings },
  { id: 'critic', name: 'Critic', hint: 'Write 2 reviews', icon: 'edit', goal: 2, count: (c) => c.reviews },
];

/* The player's counts from saved data and the badges with their earned state. */
export function profileBadgeState(state = store.state) {
  const counts = {
    played: playedCount(state),
    favorites: favoriteCount(state),
    ratings: Object.keys(readRatings()).length,
    reviews: Object.keys(readReviews()).length,
  };
  const badges = PROFILE_BADGES.map((badge) => {
    const value = badge.count(counts);
    return { id: badge.id, name: badge.name, hint: badge.hint, icon: badge.icon, goal: badge.goal, value, earned: value >= badge.goal };
  });
  return { badges, earned: badges.filter((b) => b.earned).length, total: badges.length };
}

function badgeHTML(badge) {
  return `<li class="pach-badge${badge.earned ? ' is-earned' : ' is-locked'}" data-achievement="${esc(badge.id)}" data-earned="${badge.earned ? 'true' : 'false'}">
    <span class="pach-icon">${icon(badge.icon)}</span>
    <strong class="pach-name">${esc(badge.name)}</strong>
    <small class="pach-hint">${esc(badge.hint)}</small>
    ${badge.earned ? '<span class="pach-earned">Earned</span>' : `<span class="pach-lock">${icon('lock')} ${Math.min(badge.value, badge.goal)} / ${badge.goal}</span>`}
  </li>`;
}

/* The Achievements card for your own profile. Sits under the profile header. */
export function profileAchievementsHTML(state = store.state) {
  const { badges, earned } = profileBadgeState(state);
  return `
    <section class="panel pach" aria-labelledby="profile-achievements-title" data-profile-achievements data-earned-count="${earned}">
      <div class="panel-title-row pach-head">
        <h2 id="profile-achievements-title">${icon('trophy')} Achievements</h2>
        <span class="pach-count" data-achievements-count>${earned} of ${badges.length} earned</span>
      </div>
      <ul class="pach-grid">${badges.map(badgeHTML).join('')}</ul>
      <p class="section-fineprint">${icon('info')} Badges come from your games, favorites, ratings and reviews saved in this browser.</p>
    </section>`;
}
