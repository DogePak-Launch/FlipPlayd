// FlipPlayd — real badges that unlock from data the site already saves.
// Unlocked badges are kept in flipplayd:achievements:v1 as { "<badgeId>": "YYYY-MM-DD" }.
// The check runs on site load, on every store change, after queue, tip, review and
// collection changes, and before each page is drawn. Each new badge shows a small
// toast ("Badge earned: <name>") and adds one notification on the Notifications page.
// Bad data is ignored. No other saved data is changed.

import { store, getRecent } from '../store.js';
import { GAME_MAP } from '../data/games.js';
import { toast } from '../toast.js';
import { addBadgeNotification } from './notifications-local.js';
import { readPlays, readPlayLog } from './home-most-played.js';
import { todayMinutes, readDailyGoal } from './home-daily-goal.js';
import { readPlayDays, streakStats, dateKey } from './play-streak.js';
import { readQueue } from './play-queue.js';
import { readCustomCollections } from './custom-collections.js';
import { readReviews } from './game-review.js';
import { readTipCount } from './game-tips.js';
import { readNotes } from './game-notes.js';
import { readReplies } from './game-reviews-panel.js';

export const ACHIEVEMENTS_KEY = 'flipplayd:achievements:v1';

/* Every real badge: id, name, how to earn it and an icon name. */
export const REAL_BADGES = [
  { id: 'first-play', name: 'First play', how: 'Play 1 game.', icon: 'gamepad' },
  { id: 'five-plays', name: '5 plays', how: 'Play games 5 times.', icon: 'play' },
  { id: 'plays-25', name: '25 plays', how: 'Play games 25 times.', icon: 'bolt' },
  { id: 'three-favorites', name: '3 favorites', how: 'Add 3 games to favorites.', icon: 'heart-fill' },
  { id: 'first-collection', name: 'First collection', how: 'Make 1 collection in Collections.', icon: 'layers' },
  { id: 'queue-five', name: 'Queue of 5', how: 'Put 5 games in your play queue.', icon: 'list' },
  { id: 'first-review', name: 'First review', how: 'Write 1 review on a game page.', icon: 'message' },
  { id: 'first-tip', name: 'First tip', how: 'Add 1 tip on a game page.', icon: 'sparkles' },
  { id: 'daily-goal', name: 'Daily goal', how: 'Reach your daily play goal.', icon: 'clock' },
  { id: 'streak-3', name: '3-day streak', how: 'Play on 3 days in a row.', icon: 'flame' },
  { id: 'first-note', name: 'First note', how: 'Save a note on a game page.', icon: 'edit' },
  { id: 'first-reply', name: 'Review reply', how: 'Reply to a review on a game page.', icon: 'message' },
  { id: 'queue-three', name: 'Queue of 3', how: 'Put 3 games in your play queue.', icon: 'list' },
  { id: 'five-tags', name: 'Tag explorer', how: 'Play games from 5 different tags or genres.', icon: 'tag' },
];

const BADGE_IDS = REAL_BADGES.map((b) => b.id);

function readRaw() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(ACHIEVEMENTS_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

/* Unlocked badges from this device as { badgeId: "YYYY-MM-DD" }. Bad entries are skipped. */
export function readUnlocked() {
  const raw = readRaw();
  const out = {};
  BADGE_IDS.forEach((id) => {
    const date = raw[id];
    if (typeof date === 'string' && date) out[id] = date.slice(0, 40);
  });
  return out;
}

function writeUnlocked(map) {
  try {
    const raw = readRaw();
    BADGE_IDS.forEach((id) => { if (map[id]) raw[id] = map[id]; });
    window.localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(raw));
    return true;
  } catch (err) {
    return false;
  }
}

/* How many different tags and genres the played games cover. Played games come from the
   play counters, the play log and the recent list. */
function triedTagsAndGenres() {
  let log = {};
  try { log = readPlayLog(); } catch (err) { log = {}; }
  const ids = new Set([...Object.keys(readPlays()), ...Object.keys(log), ...getRecent()]);
  const seen = new Set();
  ids.forEach((id) => {
    const game = GAME_MAP[id];
    if (!game) return;
    if (game.genre) seen.add(`genre:${game.genre}`);
    (game.tags || []).forEach((tag) => seen.add(`tag:${tag}`));
  });
  return seen.size;
}

/* The numbers behind the badges, from the saved data. */
export function progressCounts(state = store.state) {
  const plays = readPlays();
  let totalPlays = Object.keys(plays).reduce((sum, id) => sum + (Number(plays[id]) || 0), 0);
  /* Older saved data may have play history but no play counters yet. */
  if (!totalPlays) totalPlays = getRecent().length;
  const favorites = new Set((state && Array.isArray(state.favorites) ? state.favorites : []).filter((id) => GAME_MAP[id]));
  return {
    plays: totalPlays,
    favorites: favorites.size,
    collections: readCustomCollections().length,
    queue: readQueue().length,
    reviews: Object.keys(readReviews()).length,
    tips: readTipCount(),
    notes: Object.keys(readNotes()).length,
    replies: Object.keys(readReplies()).length,
    tagsTried: triedTagsAndGenres(),
    goalReached: todayMinutes() >= readDailyGoal(state),
    streak: streakStats(readPlayDays()).best,
  };
}

const RULES = {
  'first-play': (c) => c.plays >= 1,
  'five-plays': (c) => c.plays >= 5,
  'plays-25': (c) => c.plays >= 25,
  'three-favorites': (c) => c.favorites >= 3,
  'first-collection': (c) => c.collections >= 1,
  'queue-five': (c) => c.queue >= 5,
  'first-review': (c) => c.reviews >= 1,
  'first-tip': (c) => c.tips >= 1,
  'daily-goal': (c) => c.goalReached,
  'streak-3': (c) => c.streak >= 3,
  'first-note': (c) => c.notes >= 1,
  'first-reply': (c) => c.replies >= 1,
  'queue-three': (c) => c.queue >= 3,
  'five-tags': (c) => c.tagsTried >= 5,
};

/* Check every badge against the saved data, save the new ones with today's date,
   and show a toast and a notification for each. Returns the new badges. */
export function syncAchievements(state = store.state) {
  const unlocked = readUnlocked();
  let counts;
  try {
    counts = progressCounts(state);
  } catch (err) {
    return [];
  }
  const fresh = [];
  REAL_BADGES.forEach((badge) => {
    if (unlocked[badge.id]) return;
    const rule = RULES[badge.id];
    if (rule && rule(counts)) {
      unlocked[badge.id] = dateKey();
      fresh.push(badge);
    }
  });
  if (!fresh.length) return [];
  writeUnlocked(unlocked);
  fresh.forEach((badge, index) => {
    /* Notifications are added at once. Toasts are spaced out, so every new badge is seen
       even when old saved data unlocks several on the same load. */
    addBadgeNotification(badge.id, badge.name);
    const showToast = () => toast(`Badge earned: ${badge.name}`, { icon: 'trophy', duration: 5000 });
    if (index === 0) showToast();
    else window.setTimeout(showToast, index * 650);
  });
  try { window.dispatchEvent(new CustomEvent('flipplayd:achievements-changed')); } catch (err) { /* ignore */ }
  return fresh;
}

/* Every real badge for the Achievements page: earned first with their date,
   then locked badges with a short how-to-earn line. */
export function realBadgeState(state = store.state) {
  const unlocked = readUnlocked();
  const rows = REAL_BADGES.map((badge, index) => ({
    id: badge.id, name: badge.name, how: badge.how, icon: badge.icon, index,
    earned: Boolean(unlocked[badge.id]), date: unlocked[badge.id] || '',
  }));
  const earned = rows.filter((r) => r.earned).sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.index - b.index);
  const locked = rows.filter((r) => !r.earned);
  return [...earned, ...locked];
}
