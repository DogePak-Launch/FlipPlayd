// FlipPlayd — local events for the Notifications page (#/notifications).
// A short list of things that happened on this device: a new quest, a friend played,
// a review got a like. Saved in its own key so the saved site data is not touched.
// A kind of event is added at most once a day, and only when the thing is true.

import { icon, esc, fmtInt, getPerson, pageHead, timeAgo } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { refresh } from '../router.js';
import { toast } from '../toast.js';
import { confirmDialog } from '../modals.js';
import { readPlayDays, streakStats } from './play-streak.js';
import { todayMinutes, readDailyGoal } from './home-daily-goal.js';

export const LOCAL_KEY = 'flipplayd:local-events:v1';
/* Notifications page filter: "all" or a filter id (games, friends, rewards). Saved on this device. */
export const FILTER_KEY = 'flipplayd:notif-filter:v1';
/* Notification switches from Settings. Saved as { badges, streaks, dailyGoal, quests } (true = on). */
export const NOTIF_PREFS_KEY = 'flipplayd:notifprefs:v1';
export const NOTIF_PREFS = [
  { id: 'badges', label: 'Badges', desc: 'Tell me when I earn a badge.' },
  { id: 'streaks', label: 'Streaks', desc: 'Tell me about my play streak.' },
  { id: 'dailyGoal', label: 'Daily goal', desc: 'Tell me when I reach my daily play goal.' },
  { id: 'quests', label: 'Quests', desc: 'Tell me when new daily quests are ready.' },
];
const PREF_IDS = NOTIF_PREFS.map((p) => p.id);
/* Which switch belongs to each local event kind. Kinds without an entry are always added. */
const KIND_PREF = { badge: 'badges', streak: 'streaks', goal: 'dailyGoal', quest: 'quests' };
const BADGE_PREF = { 'daily-goal': 'dailyGoal', 'streak-3': 'streaks' };

/* The saved notification switches. Missing or bad values count as on. */
export function readNotifPrefs() {
  const out = {};
  PREF_IDS.forEach((id) => { out[id] = true; });
  try {
    const parsed = JSON.parse(window.localStorage.getItem(NOTIF_PREFS_KEY) || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      PREF_IDS.forEach((id) => { if (typeof parsed[id] === 'boolean') out[id] = parsed[id]; });
    }
  } catch (err) { /* defaults stay on */ }
  return out;
}

/* Save one switch. Returns the new value. */
export function setNotifPref(id, on) {
  if (!PREF_IDS.includes(id)) return true;
  const prefs = readNotifPrefs();
  prefs[id] = Boolean(on);
  try { window.localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs)); } catch (err) { /* storage unavailable */ }
  return prefs[id];
}

/* True when notifications of this kind are allowed by the saved switches. */
function kindAllowed(kind) {
  const pref = KIND_PREF[kind];
  return !pref || readNotifPrefs()[pref] !== false;
}
const MAX_EVENTS = 20;
const KEEP_DAYS = 30;
const DAY_MS = 86400000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const KINDS = {
  quest: { icon: 'zap', label: 'New quest' },
  friend: { icon: 'users', label: 'Friend played' },
  like: { icon: 'heart-fill', label: 'Review like' },
  spin: { icon: 'gift', label: 'Daily spin' },
  badge: { icon: 'trophy', label: 'Badge earned' },
  streak: { icon: 'flame', label: 'Play streak' },
  goal: { icon: 'clock', label: 'Daily goal' },
};

function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readRaw() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_KEY) || 'null');
    return parsed && typeof parsed === 'object' && Array.isArray(parsed.events) ? parsed : { events: [], seen: {} };
  } catch (err) {
    return { events: [], seen: {} };
  }
}

function cleanEvents(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  const seen = new Set();
  value.forEach((e) => {
    if (!e || typeof e !== 'object') return;
    if (typeof e.id !== 'string' || !e.id || seen.has(e.id)) return;
    if (!KINDS[e.kind]) return;
    if (typeof e.text !== 'string' || !e.text.trim()) return;
    const at = Number(e.at);
    if (!Number.isFinite(at) || at <= 0) return;
    seen.add(e.id);
    out.push({
      id: e.id,
      kind: e.kind,
      text: e.text.slice(0, 160),
      detail: typeof e.detail === 'string' ? e.detail.slice(0, 120) : '',
      at,
      read: Boolean(e.read),
      href: typeof e.href === 'string' && e.href.indexOf('#/') === 0 ? e.href : '',
    });
  });
  return out.sort((a, b) => b.at - a.at).slice(0, MAX_EVENTS);
}

function cleanSeen(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  Object.keys(value).forEach((key) => {
    if (DATE_RE.test(key) && Array.isArray(value[key])) {
      out[key] = value[key].filter((k) => typeof k === 'string' && KINDS[k]);
    }
  });
  return out;
}

/* All local events, newest first. */
export function readLocalEvents() {
  return cleanEvents(readRaw().events);
}

function writeAll(events, seen) {
  const oldest = dayKey(new Date(Date.now() - (KEEP_DAYS - 1) * DAY_MS));
  const newest = dayKey(new Date(Date.now() + DAY_MS));
  const keepSeen = {};
  Object.keys(cleanSeen(seen)).forEach((key) => { if (key >= oldest && key <= newest) keepSeen[key] = seen[key]; });
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify({ events: cleanEvents(events), seen: keepSeen }));
    return true;
  } catch (err) {
    return false;
  }
}

/* Add one local event for today. The same kind is added only once a day. Returns the new event or null. */
export function addLocalEvent(kind, text, detail = '', href = '') {
  if (!KINDS[kind] || !text) return null;
  /* A kind the player turned off in Settings is not added again. */
  if (!kindAllowed(kind)) return null;
  const raw = readRaw();
  const seen = cleanSeen(raw.seen);
  const today = dayKey();
  if ((seen[today] || []).includes(kind)) return null;
  const at = Date.now();
  const event = { id: `le-${kind}-${today}-${at.toString(36)}`, kind, text, detail, at, read: false, href };
  seen[today] = [...(seen[today] || []), kind];
  const ok = writeAll([event, ...cleanEvents(raw.events)], seen);
  if (ok) {
    /* Storage may be empty after a wipe: the first new update saves the starting data too,
       so favorites, the tour flag and settings stay as they are. */
    try { if (window.localStorage.getItem('flipplayd:site:v1') === null) store.save(); } catch (err) { /* ignore */ }
    notifyCount();
  }
  return ok ? event : null;
}

/* Add one notification for a newly unlocked badge. There is one per badge, so
   two badges can unlock on the same day. Returns the new event or null. */
export function addBadgeNotification(badgeId, name) {
  if (typeof badgeId !== 'string' || !badgeId || !name) return null;
  /* Badge, streak and daily goal switches can each stop their own notifications. */
  const prefs = readNotifPrefs();
  if (!prefs.badges) return null;
  const extraPref = BADGE_PREF[badgeId];
  if (extraPref && !prefs[extraPref]) return null;
  const id = `le-badge-${badgeId}`;
  const raw = readRaw();
  const events = cleanEvents(raw.events);
  if (events.some((e) => e.id === id)) return null;
  const event = {
    id, kind: 'badge', text: `Badge earned: ${name}`, detail: 'Open Achievements to see your badges.',
    at: Date.now(), read: false, href: '#/achievements',
  };
  const ok = writeAll([event, ...events], cleanSeen(raw.seen));
  if (ok) notifyCount();
  return ok ? event : null;
}

function notifyCount() {
  try { window.dispatchEvent(new CustomEvent('flipplayd:notifications-changed')); } catch (err) { /* ignore */ }
}

/* Mark every local event read. Returns true when the data was saved. */
export function markLocalEventsRead() {
  const raw = readRaw();
  const events = cleanEvents(raw.events).map((e) => ({ ...e, read: true }));
  const ok = writeAll(events, cleanSeen(raw.seen));
  if (ok) notifyCount();
  return ok;
}

/* Remove every local event. The seen list stays, so a kind is still added once a day. */
export function clearLocalEvents() {
  const raw = readRaw();
  const ok = writeAll([], cleanSeen(raw.seen));
  if (ok) notifyCount();
  return ok;
}

/* Mark one local event read. */
export function markLocalEventRead(id) {
  const raw = readRaw();
  let changed = false;
  const events = cleanEvents(raw.events).map((e) => {
    if (e.id === id && !e.read) { changed = true; return { ...e, read: true }; }
    return e;
  });
  const ok = writeAll(events, cleanSeen(raw.seen));
  if (ok && changed) notifyCount();
  return ok;
}

export function unreadLocalEvents() {
  return readLocalEvents().filter((e) => !e.read).length;
}

const pad = (n) => String(n).padStart(2, '0');

/* A short time for an event: the clock time today, otherwise the date and time. */
export function eventTime(at, now = new Date()) {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return '';
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (dayKey(d) === dayKey(now)) return `Today · ${time}`;
  const y = new Date(now.getTime() - DAY_MS);
  if (dayKey(d) === dayKey(y)) return `Yesterday · ${time}`;
  try {
    return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${time}`;
  } catch (err) {
    return time;
  }
}

/* Look at the saved data and add the local events that are true now. Runs when the page opens.
   Returns the full list, newest first. */
export function syncLocalEvents(state = store.state) {
  /* New quest: Home has fresh daily quests today. */
  addLocalEvent('quest', 'New daily quests are ready', 'Open Home to see today’s quests and their coin rewards.', '#/home');

  /* Play streak: a current streak of at least one day. */
  try {
    const streak = streakStats(readPlayDays()).current;
    if (streak >= 1) addLocalEvent('streak', `${streak} day play streak`, 'Play a game today to keep your streak going.', '#/home');
  } catch (err) { /* no streak update today */ }

  /* Daily goal reached: today's minutes meet the saved goal. */
  try {
    if (todayMinutes() >= readDailyGoal()) addLocalEvent('goal', 'Daily goal reached', 'You reached your daily play goal today. Nice work!', '#/playtime');
  } catch (err) { /* no goal update today */ }

  /* Friend played: a friend is in a game right now (from the friend list data). */
  for (const id of (state.friends || [])) {
    const person = getPerson(id, state);
    if (person && person.online && person.playing && GAME_MAP[person.playing]) {
      addLocalEvent('friend', `${person.name} is playing ${GAME_MAP[person.playing].title}`, 'A friend is in a game right now. Jump in or send a message.', '#/friends');
      break;
    }
  }

  /* Review got a like: one of your reviews has at least one helpful mark. */
  const reviews = state.reviews && typeof state.reviews === 'object' ? state.reviews : {};
  const helpful = state.reviewHelpful && typeof state.reviewHelpful === 'object' ? state.reviewHelpful : {};
  for (const gameId of Object.keys(reviews)) {
    const game = GAME_MAP[gameId];
    const likes = Number(helpful[gameId]) || 0;
    if (game && reviews[gameId] && likes > 0) {
      addLocalEvent('like', `Your review of ${game.title} got a like`, `${fmtInt(likes)} ${likes === 1 ? 'person found' : 'people found'} it helpful.`, `#/game/${gameId}`);
      break;
    }
  }
  return readLocalEvents();
}

/* Filter chips: All, Games, Friends, Rewards. Each type of notification belongs to one chip. */
export const NOTIF_FILTERS = [
  { id: 'all', label: 'All', icon: 'bell' },
  { id: 'games', label: 'Games', icon: 'gamepad' },
  { id: 'friends', label: 'Friends', icon: 'users' },
  { id: 'rewards', label: 'Rewards', icon: 'gift' },
];

const FILTER_IDS = NOTIF_FILTERS.map((f) => f.id);

/* The filter for a saved or typed notification. */
export function filterFor(type) {
  switch (type) {
    case 'party': case 'friend': case 'message': case 'follow': return 'friends';
    case 'game': case 'update': case 'event': return 'games';
    case 'reward': case 'coins': case 'challenge': case 'badge': return 'rewards';
    default: return 'games';
  }
}

/* The filter for a local event. Quests, spins, likes and badges sit under Rewards. */
function localFilter(event) {
  if (event.kind === 'friend') return 'friends';
  if (event.kind === 'quest' || event.kind === 'spin' || event.kind === 'like' || event.kind === 'badge' || event.kind === 'streak' || event.kind === 'goal') return 'rewards';
  return 'games';
}

export function readNotifFilter() {
  try {
    const v = window.localStorage.getItem(FILTER_KEY);
    return FILTER_IDS.includes(v) ? v : 'all';
  } catch (err) { return 'all'; }
}

function saveNotifFilter(id) {
  try { window.localStorage.setItem(FILTER_KEY, FILTER_IDS.includes(id) ? id : 'all'); } catch (err) { /* ignore */ }
}

/* The Notifications page (#/notifications). */
export function notificationsLocalView() {
  const state = store.state;
  const events = syncLocalEvents();
  const saved = (state.notifications || []).map((n) => ({ ...n, group: filterFor(n.type) }));
  const local = events.map((e) => ({ ...e, group: localFilter(e) }));
  const filter = readNotifFilter();
  const unread = events.filter((e) => !e.read).length + saved.filter((n) => !n.read).length;
  const today = events.filter((e) => eventTime(e.at).startsWith('Today')).length;
  const counts = {};
  FILTER_IDS.forEach((id) => { counts[id] = saved.filter((n) => n.group === id).length + local.filter((e) => e.group === id).length; });
  counts.all = saved.length + local.length;

  const chips = NOTIF_FILTERS.map((f) => `<button class="nf-chip${filter === f.id ? ' is-active' : ''}" type="button" data-notif-filter="${f.id}" aria-pressed="${filter === f.id ? 'true' : 'false'}">${icon(f.icon)}<span>${esc(f.label)}</span><span class="nf-count">${counts[f.id]}</span></button>`).join('');

  const todayKey = dayKey();
  const isTodayAt = (at) => {
    const d = new Date(at);
    return !Number.isNaN(d.getTime()) && dayKey(d) === todayKey;
  };

  const savedRows = saved.filter((n) => filter === 'all' || n.group === filter).map((n) => {
    const inner = `
        <span class="loc-icon" aria-hidden="true">${icon(filterIcon(n.type))}</span>
        <span class="loc-body">
          <strong>${esc(n.text)}</strong>
          ${n.detail ? `<small>${esc(n.detail)}</small>` : ''}
          <small class="loc-meta"><span>${icon('clock')} ${esc(timeAgo(n.at) || '')}</span><span>${esc(filterLabel(n.group))}</span></small>
        </span>
        <span class="loc-dot${n.read ? ' is-read' : ''}" aria-hidden="true"></span>`;
    const cls = `notification-row loc-row${n.read ? '' : ' is-unread'}`;
    const label = `${esc(n.text)}${n.read ? '' : ' (unread)'}`;
    const rowHtml = n.link
      ? `<a class="${cls}" href="${esc(n.link)}" data-notif-open="${esc(n.id)}" aria-label="${label}">${inner}</a>`
      : `<button class="${cls}" type="button" data-notif-open="${esc(n.id)}" aria-label="${label}">${inner}</button>`;
    return { html: rowHtml, today: isTodayAt(n.at) };
  });

  const localRows = local.filter((e) => filter === 'all' || e.group === filter).map((e) => {
    const kind = KINDS[e.kind];
    const inner = `
        <span class="loc-icon" aria-hidden="true">${icon(kind.icon)}</span>
        <span class="loc-body">
          <strong>${esc(e.text)}</strong>
          ${e.detail ? `<small>${esc(e.detail)}</small>` : ''}
          <small class="loc-meta"><span>${icon('clock')} ${esc(eventTime(e.at))}</span><span>${esc(kind.label)}</span></small>
        </span>
        <span class="loc-dot${e.read ? ' is-read' : ''}" aria-hidden="true"></span>`;
    const cls = `notification-row loc-row${e.read ? '' : ' is-unread'}`;
    const label = `${esc(kind.label)}: ${esc(e.text)}${e.read ? '' : ' (unread)'}`;
    const rowHtml = e.href
      ? `<a class="${cls}" href="${esc(e.href)}" data-local-open="${esc(e.id)}" aria-label="${label}">${inner}</a>`
      : `<button class="${cls}" type="button" data-local-open="${esc(e.id)}" aria-label="${label}">${inner}</button>`;
    return { html: rowHtml, today: eventTime(e.at).startsWith('Today') };
  });

  const allRows = [...localRows, ...savedRows];
  const todayRows = allRows.filter((r) => r.today).map((r) => r.html);
  const earlierRows = allRows.filter((r) => !r.today).map((r) => r.html);
  const rows = todayRows.join('') + earlierRows.join('');
  const filterLabelText = filter === 'all' ? '' : (NOTIF_FILTERS.find((f) => f.id === filter) || {}).label || '';
  const emptyFilter = filter !== 'all';
  const listHTML = rows
    ? `<div class="notification-list panel panel--flat loc-list" data-notif-list>
        ${todayRows.length ? `<h3 class="loc-group-title" data-notif-group="today">${icon('clock')} Today</h3><div class="loc-group" data-notif-today>${todayRows.join('')}</div>` : ''}
        ${earlierRows.length ? `<h3 class="loc-group-title" data-notif-group="earlier">${icon('calendar')} Earlier</h3><div class="loc-group" data-notif-earlier>${earlierRows.join('')}</div>` : ''}
      </div>`
    : `<div class="empty-state" data-notif-empty>
        <span class="empty-icon">${icon('bell')}</span>
        <h2>${emptyFilter ? `No ${esc(filterLabelText.toLowerCase())} notifications.` : 'Nothing new yet.'}</h2>
        <p>${emptyFilter ? `There are no ${esc(filterLabelText.toLowerCase())} notifications right now. Pick another filter or show all.` : 'Play a game, save one to Play Later or write a review. Updates about this device show up here.'}</p>
        <div class="empty-actions">${emptyFilter ? '<button class="btn btn-primary" type="button" data-notif-filter="all">Show all notifications</button>' : `<a class="btn btn-primary" href="#/discover">${icon('compass')} Find a game</a>`}<a class="btn btn-ghost" href="#/home">Go Home</a></div>
      </div>`;

  const html = `
  <div class="page page--notifications page--local-notifications">
    ${pageHead({
      eyebrow: `${icon('bell')} NOTIFICATIONS`,
      title: 'What happened here.',
      desc: 'Short updates from this device and your feed: new quests, friends in games, rewards and likes on your reviews. Saved in this browser.',
      actions: `<button class="btn btn-primary" type="button" data-local-mark-all data-action="mark-all-local-read" ${unread ? '' : 'disabled'}>${icon('check')} Mark all as read</button><button class="btn btn-ghost btn-danger-ghost" type="button" data-notif-clear ${counts.all ? '' : 'disabled'}>${icon('trash')} Clear all</button>`,
    })}
    <div class="stat-pills">
      <span class="stat-pill">${icon('bell')} <strong data-local-unread>${unread}</strong> unread</span>
      <span class="stat-pill">${icon('mail')} <strong data-notif-total>${counts.all}</strong> total</span>
      <span class="stat-pill">${icon('clock')} <strong>${today}</strong> today</span>
    </div>
    <div class="nf-chips" role="group" aria-label="Filter notifications by type" data-notif-chips>${chips}</div>
    <p class="nf-summary" role="status" data-notif-summary>${filter === 'all' ? `Showing all ${counts.all} notifications.` : `Showing ${rows ? counts[filter] : 0} ${esc(filterLabelText.toLowerCase())} notification${counts[filter] === 1 ? '' : 's'}.`}</p>
    ${listHTML}
    <p class="section-fineprint">${icon('info')} These updates are saved on this device only. No push, email or server message is sent.</p>
  </div>`;

  return {
    title: 'Notifications', html,
    mount(root) {
      /* Opening the page keeps the unread rows until the player presses "Mark all as read"
         or opens one row. */
      const onMarkAll = (event) => {
        if (!event.target.closest('[data-local-mark-all]')) return;
        markLocalEventsRead();
        const data = readSavedDataSafe();
        const anySavedUnread = data.notifications && data.notifications.some((n) => !n.read);
        if (anySavedUnread) store.update((st) => { st.notifications.forEach((n) => { n.read = true; }); }, { silent: true });
        refresh({ scroll: false });
        toast('All notifications marked as read.', { icon: 'check' });
      };
      const onRow = (event) => {
        const localRow = event.target.closest('[data-local-open]');
        if (localRow) { markLocalEventRead(localRow.dataset.localOpen); return; }
        const row = event.target.closest('[data-notif-open]');
        if (!row) return;
        const note = (store.state.notifications || []).find((n) => n.id === row.dataset.notifOpen);
        if (note && !note.read) store.update((st) => { const n = st.notifications.find((x) => x.id === note.id); if (n) n.read = true; }, { silent: true });
      };
      const onFilter = (event) => {
        const chip = event.target.closest('[data-notif-filter]');
        if (!chip) return;
        saveNotifFilter(chip.dataset.notifFilter);
        refresh({ scroll: false });
      };
      const onClear = (event) => {
        if (!event.target.closest('[data-notif-clear]')) return;
        confirmDialog({
          eyebrow: 'NOTIFICATIONS', title: 'Clear all notifications?',
          message: 'This removes every notification from this browser, including the local updates. It cannot be undone.',
          confirmLabel: 'Clear all', cancelLabel: 'Keep them', danger: true, iconName: 'trash',
          onConfirm: () => {
            store.update((st) => { st.notifications = []; });
            clearLocalEvents();
            toast('All notifications cleared.', { icon: 'check' });
            refresh({ scroll: false });
          },
        });
      };
      root.addEventListener('click', onMarkAll);
      root.addEventListener('click', onRow);
      root.addEventListener('click', onFilter);
      root.addEventListener('click', onClear);
      return () => {
        root.removeEventListener('click', onMarkAll);
        root.removeEventListener('click', onRow);
        root.removeEventListener('click', onFilter);
        root.removeEventListener('click', onClear);
      };
    },
  };
}

function readSavedDataSafe() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem('flipplayd:site:v1') || 'null');
    return parsed && typeof parsed === 'object' && Array.isArray(parsed.notifications) ? parsed : { notifications: [] };
  } catch (err) { return { notifications: [] }; }
}

function filterLabel(id) {
  const f = NOTIF_FILTERS.find((x) => x.id === id);
  return f ? f.label : 'Games';
}

/* A small icon for each demo notification type. */
function filterIcon(type) {
  switch (type) {
    case 'party': return 'users';
    case 'friend': return 'user';
    case 'message': return 'message';
    case 'event': return 'calendar';
    case 'follow': return 'users';
    case 'reward': case 'coins': case 'challenge': return 'gift';
    case 'badge': return 'trophy';
    default: return 'gamepad';
  }
}
