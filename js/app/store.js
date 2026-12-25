// FlipPlayd — local demonstration state. Everything here stays in this browser.

import {
  INITIAL_FRIENDS, INITIAL_REQUESTS, INITIAL_NOTIFICATIONS, INITIAL_THREADS, INITIAL_PARTY, INITIAL_GROUP_POSTS,
} from './data/social.js';
import { ITEMS, INITIAL_AVATAR, INITIAL_OUTFITS } from './data/avatar.js';
import { INITIAL_PROJECTS } from './data/creator.js';
import { recordPlayDay } from './views/play-streak.js';
import { recordPlay, recordPlayLog } from './views/home-most-played.js';
import { recordQuestEvent } from './views/home-quests.js';

/* Old default bio words. Saved data with this bio is moved to the plain wording. */
const OLD_DEFAULT_BIO = 'Preview explorer, part-time builder and full-time snack collector. Looking for friends to try co-op mysteries with.';
const DEFAULT_BIO = 'FlipPlayd player. Looking for friends to try co-op mysteries with.';

const STORAGE_KEY = 'flipplayd:site:v1';
const STATE_VERSION = 1;
/* Recently played games: a small list of game ids under its own key. Newest first, no duplicates. */
export const RECENT_KEY = 'flipplayd:recent:v1';
export const RECENT_MAX = 10;

function loadRecent() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id) => typeof id === 'string' && id))].slice(0, RECENT_MAX);
  } catch (err) { return []; }
}

let recent = loadRecent();

function saveRecent() {
  try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (err) { /* storage unavailable */ }
}

/* The last games the player started, newest first. */
export function getRecent() { return recent.slice(); }

/* The saved site data in localStorage may be different from the copy in memory.
   Example: a progress code was loaded from another tab, or the recap test wrote
   plays and play days directly. This syncs the memory copy with the saved data.
   It does not save anything and never creates data when storage is empty. */
export function syncFromStorage() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    Object.keys(state).forEach((key) => { if (key in parsed) state[key] = parsed[key]; });
    if (state.user && state.user.bio === OLD_DEFAULT_BIO) state.user.bio = DEFAULT_BIO;
    return true;
  } catch (err) { return false; }
}

/* True when the saved data has fields the live copy does not list yet (for example a field
   another tab or a newer version saved). Those fields would be lost on the next save, so
   the caller starts again from the saved data. */
export function storageHasUnknownFields() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    /* "reports" is the only field with no slot of its own: the report forms keep the
       reports in the saved data only. It is not a reason to reload the page. */
    return Object.keys(parsed).some((key) => key !== 'reports' && !(key in state));
  } catch (err) { return false; }
}

/* Put a game at the front of the list. A game played again moves to the front; the list keeps 10. */
export function addRecent(gameId) {
  if (!gameId || typeof gameId !== 'string') return;
  /* The play counters below save the full data again. Read the saved data into the live
     copy first, so a field saved a moment ago (library, reviews, Play Later, ratings)
     is never written back with an older value. */
  syncFromStorage();
  /* Read the list again so two open tabs do not overwrite each other. */
  recent = [gameId, ...loadRecent().filter((id) => id !== gameId)].slice(0, RECENT_MAX);
  saveRecent();
  /* Also mark today as a play day for the Play streak card on Home. */
  recordPlayDay();
  /* Also add one play to the game's count for the "Your most played" row on Home. */
  recordPlay(gameId);
  /* Also add this play to the play history by day (Playtime page). */
  recordPlayLog(gameId);
  /* Also count today's play toward the Daily quests card on Home. */
  recordQuestEvent('plays');
}

/* Clear the play history only. Favorites and other saved data stay. */
export function clearRecent() {
  recent = [];
  try { window.localStorage.removeItem(RECENT_KEY); } catch (err) { /* ignore */ }
}

/* Replace the play history (after a progress code is loaded). */
export function setRecent(list) {
  recent = Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === 'string' && id))].slice(0, RECENT_MAX) : [];
  saveRecent();
}

export function uid(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createDefaultState() {
  return {
    version: STATE_VERSION,
    /* Display name saved as profile.name. Default "You". */
    profile: { name: 'You' },
    user: {
      displayName: 'You',
      handle: 'you',
      bio: DEFAULT_BIO,
      status: 'Building sky islands and chasing high scores.',
      country: 'United Kingdom',
      ageBand: 'Teen (13–17)',
      joined: '2026-03-14',
    },
    coins: 1250,
    favorites: ['tower-rush', 'mystery-mansion', 'starlight-farm'],
    library: [
      { gameId: 'adventure-islands', progress: 42, lastPlayed: '2026-12-20T18:20:00Z' },
      { gameId: 'speed-legends', progress: 68, lastPlayed: '2026-12-19T20:05:00Z' },
      { gameId: 'city-life', progress: 25, lastPlayed: '2026-12-17T16:30:00Z' },
    ],
    friends: clone(INITIAL_FRIENDS),
    requests: clone(INITIAL_REQUESTS),
    blocked: [],
    party: clone(INITIAL_PARTY),
    groupsJoined: ['g1', 'g3'],
    groupPosts: {},
    likedPosts: [],
    customGroups: [],
    eventsInterested: ['e1'],
    eventsReminders: ['e2'],
    notifications: clone(INITIAL_NOTIFICATIONS),
    threads: clone(INITIAL_THREADS),
    reviews: {},
    reviewHelpful: {},
    ratings: {},
    /* Play counters written by addRecent (home-most-played.js): plays { gameId: number },
       playLater [gameId, ...] (play-later.js) and playDays [YYYY-MM-DD, ...] (play-streak.js).
       They are listed here so the live copy knows them; they start empty, as before. */
    plays: {},
    playLater: [],
    playDays: [],
    avatar: clone(INITIAL_AVATAR),
    owned: ITEMS.filter((item) => item.defaultOwned).map((item) => item.id),
    outfits: clone(INITIAL_OUTFITS),
    follows: ['c1', 'c3'],
    /* Daily spin: the local date (YYYY-MM-DD) of the last free spin, or "" when not spun yet. */
    spinDay: '',
    spinCount: 0,
    collectionsSaved: ['cozy-afternoons'],
    projects: clone(INITIAL_PROJECTS),
    tutorialsDone: [],
    savedAssets: [],
    assetListings: [],
    joinedChallenges: ['ch-2'],
    challengeEntries: [],
    settings: {
      showOnline: true,
      showActivity: true,
      allowRequests: 'friends-of-friends',
      allowMessages: 'friends',
      allowInvites: 'friends',
      matureFilter: true,
      eventReminders: true,
      creatorUpdates: true,
      groupActivity: false,
      reduceMotion: false,
      biggerText: false,
      /* Text size for the whole site: "normal", "large" or "xlarge". */
      textSize: 'normal',
      highContrast: false,
      sfx: false,
      /* Daily play goal in minutes (15, 30 or 60). The Home card shows today's minutes from playLog. */
      dailyGoal: 30,
    },
    sidebarCollapsed: false,
    searchHistory: [],
    rotationSeed: 0,
  };
}

function loadState() {
  const base = createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== STATE_VERSION) return base;
    const merged = { ...base, ...parsed };
    merged.settings = { ...base.settings, ...(parsed.settings || {}) };
    merged.user = { ...base.user, ...(parsed.user || {}) };
    if (merged.user.bio === OLD_DEFAULT_BIO) merged.user.bio = DEFAULT_BIO;
    merged.profile = { ...base.profile, ...(parsed.profile || {}) };
    merged.avatar = { ...base.avatar, ...(parsed.avatar || {}) };
    return merged;
  } catch (err) {
    return base;
  }
}

let state = loadState();
const listeners = new Set();
let storageOk = true;

/* Saved fields the live copy does not list (for example "reports": the report forms save
   notes there). They are read back and kept on every save. Nothing is read here when this
   browser has no working storage (for example in a test that only checks the pick rules). */
function savedExtraFields() {
  try {
    if (!window.localStorage || typeof window.localStorage.getItem !== 'function' || !window.localStorage.getItem(STORAGE_KEY)) return null;
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const extra = {};
    Object.keys(parsed).forEach((key) => {
      if (key in state) return;
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
      extra[key] = parsed[key];
    });
    return extra;
  } catch (err) {
    return null;
  }
}

function persist() {
  if (!storageOk) return;
  try {
    /* Read the saved data first and keep fields the live copy does not list, so a save
       never drops them (for example the report notes saved by a game page form). */
    const extra = savedExtraFields();
    const out = Object.keys(extra || {}).length ? { ...state, ...extra } : state;
    /* Fields that are listed in the live copy always win (anything changed in this tab). */
    if (out !== state) Object.keys(state).forEach((key) => { out[key] = state[key]; });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
  } catch (err) {
    storageOk = false;
  }
}

export const store = {
  get state() { return state; },
  get storageOk() { return storageOk; },
  update(mutator, options = {}) {
    mutator(state);
    persist();
    if (!options.silent) listeners.forEach((fn) => fn(state));
  },
  persist,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  reset() {
    /* A fresh start. Nothing is written back to storage until the next real change,
       so "Clear my local data" leaves this browser empty. */
    state = createDefaultState();
    listeners.forEach((fn) => fn(state));
  },
  /* Write the current state to storage again (for example after a wipe). */
  save() {
    storageOk = true;
    persist();
  },
  exportSnapshot() {
    return clone(state);
  },
};

// Derived helpers
export function unreadNotifications(s = state) {
  return s.notifications.filter((n) => !n.read).length;
}

export function unreadMessages(s = state) {
  return Object.values(s.threads).reduce((sum, t) => sum + (t.unread || 0), 0);
}

export function incomingRequests(s = state) {
  return s.requests.filter((r) => r.direction === 'incoming');
}

export function isFavorite(s, gameId) {
  return s.favorites.includes(gameId);
}

export function libraryEntry(s, gameId) {
  return s.library.find((entry) => entry.gameId === gameId) || null;
}

export function isOwned(s, itemId) {
  return s.owned.includes(itemId);
}

export function hasJoinedChallenge(s, challengeId) {
  return s.joinedChallenges.includes(challengeId) || s.challengeEntries.some((e) => e.challengeId === challengeId);
}

export function unreadThread(s, userId) {
  return (s.threads[userId] && s.threads[userId].unread) || 0;
}

export function applyThemeFlags(s = state) {
  const root = document.documentElement;
  root.classList.toggle('reduce-motion', Boolean(s.settings && s.settings.reduceMotion));
  root.classList.toggle('bigger-text', Boolean(s.settings && s.settings.biggerText));
  const textSize = s && s.settings && s.settings.textSize;
  root.classList.toggle('text-size-large', textSize === 'large');
  root.classList.toggle('text-size-xlarge', textSize === 'xlarge');
  root.classList.toggle('high-contrast', Boolean(s.settings && s.settings.highContrast));
  /* Set the accent CSS variable when the saved site data is not readable yet (for example
     before the first write), so the chosen accent stays after a reload. */
  const accent = s && s.settings && s.settings.accent;
  if (root.style.getPropertyValue('--fl-accent') === '' && typeof accent === 'string' && ACCENT_HEX[accent]) {
    root.style.setProperty('--fl-accent', ACCENT_HEX[accent]);
  }
}
const ACCENT_HEX = { blue: '#2f7cf6', green: '#16b889', purple: '#7c5cf6', orange: '#f06a24' };
