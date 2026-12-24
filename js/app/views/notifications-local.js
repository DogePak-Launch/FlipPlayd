// FlipPlayd — local events for the Notifications page (#/notifications).
// A short list of things that happened on this device: a new quest, a friend played,
// a review got a like. Saved in its own key so the saved site data is not touched.
// A kind of event is added at most once a day, and only when the thing is true.

import { icon, esc, fmtInt, getPerson, pageHead } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { refresh } from '../router.js';
import { toast } from '../toast.js';

export const LOCAL_KEY = 'flipplayd:local-events:v1';
const MAX_EVENTS = 20;
const KEEP_DAYS = 30;
const DAY_MS = 86400000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const KINDS = {
  quest: { icon: 'zap', label: 'New quest' },
  friend: { icon: 'users', label: 'Friend played' },
  like: { icon: 'heart-fill', label: 'Review like' },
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

/* The Notifications page (#/notifications). */
export function notificationsLocalView() {
  const events = syncLocalEvents();
  const unread = events.filter((e) => !e.read).length;
  const today = events.filter((e) => eventTime(e.at).startsWith('Today')).length;
  const html = `
  <div class="page page--notifications page--local-notifications">
    ${pageHead({
      eyebrow: `${icon('bell')} NOTIFICATIONS`,
      title: 'What happened here.',
      desc: 'Short updates from this device: new quests, friends in games and likes on your reviews. Saved in this browser.',
      actions: `<button class="btn btn-primary" type="button" data-local-mark-all data-action="mark-all-local-read" ${unread ? '' : 'disabled'}>${icon('check')} Mark all read</button>`,
    })}
    <div class="stat-pills">
      <span class="stat-pill">${icon('bell')} <strong data-local-unread>${unread}</strong> unread</span>
      <span class="stat-pill">${icon('mail')} <strong>${events.length}</strong> total</span>
      <span class="stat-pill">${icon('clock')} <strong>${today}</strong> today</span>
    </div>
    ${events.length
    ? `<div class="notification-list panel panel--flat loc-list">${events.map((e) => {
      const kind = KINDS[e.kind];
      const inner = `
        <span class="loc-icon" aria-hidden="true">${icon(kind.icon)}</span>
        <span class="loc-body">
          <strong>${esc(e.text)}</strong>
          ${e.detail ? `<small>${esc(e.detail)}</small>` : ''}
          <small class="loc-meta"><span>${icon('clock')} ${esc(eventTime(e.at))}</span><span>${esc(kind.label)}</span></small>
        </span>
        <span class="loc-dot${e.read ? ' is-read' : ''}" aria-hidden="true"></span>`;
      if (e.href) {
        return `<a class="notification-row loc-row${e.read ? '' : ' is-unread'}" href="${esc(e.href)}" data-local-open="${esc(e.id)}" aria-label="${esc(kind.label)}: ${esc(e.text)}${e.read ? '' : ' (unread)'}">${inner}</a>`;
      }
      return `<button class="notification-row loc-row${e.read ? '' : ' is-unread'}" type="button" data-local-open="${esc(e.id)}" aria-label="${esc(kind.label)}: ${esc(e.text)}${e.read ? '' : ' (unread)'}">${inner}</button>`;
    }).join('')}</div>`
    : `<div class="empty-state">
        <span class="empty-icon">${icon('bell')}</span>
        <h2>Nothing new yet.</h2>
        <p>Play a game, save one to Play Later or write a review. Updates about this device show up here.</p>
        <div class="empty-actions"><a class="btn btn-primary" href="#/discover">${icon('compass')} Find a game</a><a class="btn btn-ghost" href="#/home">Go Home</a></div>
      </div>`}
    <p class="section-fineprint">${icon('info')} These updates are made on this device only. No push, email or server message is sent.</p>
  </div>`;

  return {
    title: 'Notifications', html,
    mount(root) {
      const onMarkAll = (event) => {
        event.preventDefault();
        markLocalEventsRead();
        refresh({ scroll: false });
        toast('All notifications marked as read.', { icon: 'check' });
      };
      const btn = root.querySelector('[data-local-mark-all]');
      const onRow = (event) => {
        const row = event.target.closest('[data-local-open]');
        if (!row) return;
        markLocalEventRead(row.dataset.localOpen);
      };
      if (btn) btn.addEventListener('click', onMarkAll);
      root.addEventListener('click', onRow);
      return () => {
        if (btn) btn.removeEventListener('click', onMarkAll);
        root.removeEventListener('click', onRow);
      };
    },
  };
}
