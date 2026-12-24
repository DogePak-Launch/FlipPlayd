// FlipPlayd — Friends page (#/friends): the 8 friends with initials, name, last online
// and a Follow / Following button saved on this device, plus an "Activity" feed of
// recent friend events (played a game, left a review, earned a badge), newest first.
// Follow state lives under one new key, flipplayd:friends-follow:v1: ["u1", ...].
// Sample data only: no live presence or accounts.

import { icon, esc, pageHead, timeAgo } from '../ui.js';
import { USERS } from '../data/social.js';
import { GAME_MAP } from '../data/games.js';
import { toast } from '../toast.js';

export const FOLLOW_KEY = 'flipplayd:friends-follow:v1';

/* Initials from a name: "Player One" -> "PO", "MiloMakes" -> "MM". */
export function initialsOf(name) {
  const words = String(name || '?').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean);
  const first = words[0] || '?';
  return ((first[0] || '?') + (words[1] ? words[1][0] : (first[1] || ''))).toUpperCase();
}

/* Last online text from the user record: "Online now", "Last online 2 hours ago". */
export function lastOnlineText(user) {
  if (!user) return 'Last online recently';
  if (user.online) return 'Online now';
  const seen = String(user.lastSeen || '').trim();
  if (!seen) return 'Last online recently';
  if (/^online/i.test(seen)) return 'Online now';
  if (/^last online/i.test(seen)) return seen;
  return `Last online ${seen.toLowerCase()}`;
}

/* The 8 friends: the saved friend list first (up to 8), then other players to reach 8. */
export function friendList(state = {}) {
  const savedIds = Array.isArray(state.friends) ? state.friends : [];
  const out = [];
  const add = (u) => { if (u && out.length < 8 && !out.some((f) => f.id === u.id)) out.push(u); };
  savedIds.forEach((id) => add(USERS.find((u) => u.id === id)));
  USERS.forEach(add);
  return out;
}

/* Saved follow list. Bad data gives an empty list. */
export function readFollows() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FOLLOW_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id) => typeof id === 'string' && USERS.some((u) => u.id === id)))];
  } catch (err) { return []; }
}

function saveFollows(list) {
  try { window.localStorage.setItem(FOLLOW_KEY, JSON.stringify(list)); return true; } catch (err) { return false; }
}

export function isFollowing(id) {
  return readFollows().includes(id);
}

/* Follow or unfollow one friend. Returns the new state. */
export function toggleFollow(id) {
  if (!USERS.some((u) => u.id === id)) return false;
  const list = readFollows();
  const on = !list.includes(id);
  saveFollows(on ? [...list, id] : list.filter((x) => x !== id));
  return on;
}

/* Recent friend events. Times are relative to now so the feed always looks recent.
   Kinds: played (a game), review (left a review), badge (earned a badge). */
const EVENTS = [
  { id: 'fe1', userId: 'u1', kind: 'played', gameId: 'tower-rush', mins: 12, text: 'Played Tower Rush — reached floor 40' },
  { id: 'fe2', userId: 'u2', kind: 'badge', badge: 'Master Builder', mins: 48 },
  { id: 'fe3', userId: 'u6', kind: 'review', gameId: 'mystery-mansion', stars: 5, mins: 95, text: '“The hidden library puzzle is the best one yet!”' },
  { id: 'fe4', userId: 'u3', kind: 'played', gameId: 'adventure-islands', mins: 180, text: 'Played Adventure Islands — found the Sky Temple' },
  { id: 'fe5', userId: 'u8', kind: 'badge', badge: 'Green Thumb', mins: 320 },
  { id: 'fe6', userId: 'u2', kind: 'review', gameId: 'dream-garden', stars: 4, mins: 540, text: '“Calm, bright and full of tiny details.”' },
  { id: 'fe7', userId: 'u3', kind: 'played', gameId: 'pixel-detectives', mins: 1500, text: 'Played Pixel Detectives — case closed' },
  { id: 'fe8', userId: 'u1', kind: 'badge', badge: 'Tower Climber', mins: 2880 },
  { id: 'fe9', userId: 'u6', kind: 'played', gameId: 'hollow-halls', mins: 4320, text: 'Played Hollow Halls — beat the lantern ghost' },
  { id: 'fe10', userId: 'u8', kind: 'review', gameId: 'cozy-cafe', stars: 5, mins: 5760, text: '“My favourite place to hang out after school.”' },
];

export function friendActivity(now = Date.now()) {
  return EVENTS.map((e) => {
    const user = USERS.find((u) => u.id === e.userId);
    const game = e.gameId ? GAME_MAP[e.gameId] : null;
    const at = new Date(now - e.mins * 60000).toISOString();
    const iconName = e.kind === 'played' ? 'gamepad' : (e.kind === 'review' ? 'message' : 'trophy');
    const verb = e.kind === 'played' ? 'played' : (e.kind === 'review' ? 'left a review on' : 'earned a badge');
    const target = game ? `<a href="#/game/${esc(game.id)}">${esc(game.title)}</a>` : esc(e.badge || '');
    return {
      ...e, at, user, game, iconName, verb, when: timeAgo(at),
      line: `${esc(user ? user.name : 'A friend')} ${esc(verb)}${target ? ` ${target}` : ''}${e.kind === 'review' && e.stars ? ` <span class="ff-stars" aria-label="${e.stars} out of 5 stars">${icon('star-fill')}${e.stars}</span>` : ''}`,
    };
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export function followButtonHTML(user, following = isFollowing(user.id), cls = '') {
  return `<button class="gt-follow${following ? ' is-following' : ''}${cls ? ` ${cls}` : ''}" type="button" data-action="toggle-follow" data-id="${esc(user.id)}" aria-pressed="${following}" aria-label="${following ? 'Unfollow' : 'Follow'} ${esc(user.name)}">${icon(following ? 'check' : 'plus')}<span data-follow-label>${following ? 'Following' : 'Follow'}</span></button>`;
}

export function friendsPageView(ctx) {
  const state = (ctx && ctx.state) || {};
  const followed = readFollows();
  const friends = friendList(state);
  const activity = friendActivity();
  const online = friends.filter((f) => f.online).length;

  const rowsHTML = friends.map((f) => {
    const on = followed.includes(f.id);
    return `<li class="gt-friend" data-friend-id="${esc(f.id)}" data-following="${on}">
      <a class="gt-friend-person" href="#/profile/${esc(f.id)}">
        <span class="gt-initials" style="--gt-accent:${esc(f.accent || '#16b889')}" aria-hidden="true">${esc(initialsOf(f.name))}</span>
        <span class="gt-friend-copy"><strong>${esc(f.name)}</strong><small>@${esc(f.handle)} · <span class="${f.online ? 'gt-on' : 'gt-off'}" data-last-online>${esc(lastOnlineText(f))}</span></small></span>
      </a>
      ${followButtonHTML(f, on)}
    </li>`;
  }).join('');

  const feedHTML = activity.map((e) => `<li class="gt-event" data-event-kind="${esc(e.kind)}">
      <span class="gt-event-ico gt-event-ico--${esc(e.kind)}" aria-hidden="true">${icon(e.iconName)}</span>
      <span class="gt-event-copy"><span class="gt-event-line"><strong>${esc(e.user ? e.user.name : 'Friend')}</strong> ${esc(e.verb)}${e.game ? ` <a href="#/game/${esc(e.game.id)}">${esc(e.game.title)}</a>` : ` <b>${esc(e.badge || '')}</b>`}${e.kind === 'review' && e.stars ? ` <span class="ff-stars" aria-label="${e.stars} out of 5 stars">${icon('star-fill')}${e.stars}</span>` : ''}</span>
      ${e.kind === 'review' && e.text ? `<small class="gt-event-quote">${esc(e.text)}</small>` : ''}
      <time class="gt-event-time" datetime="${esc(e.at)}">${esc(e.when)}</time></span>
    </li>`).join('');

  const html = `
  <div class="page page--gt">
    ${pageHead({
    eyebrow: `${icon('users')} FRIENDS`,
    title: 'Friends',
    desc: 'All 8 friends, when they were last online, and what they have been doing. Follow a friend to keep up with them. Follows stay on this device.',
    actions: `<a class="btn btn-ghost" href="#/community">${icon('users')} Community</a><a class="btn btn-ghost" href="#/messages">${icon('message')} Messages</a>`,
  })}

    <section class="gt-panel" aria-labelledby="gt-friends-title">
      <div class="gt-panel-head">
        <h2 id="gt-friends-title">${icon('users')} All friends <span class="gt-count" data-friend-count>${friends.length}</span></h2>
        <span class="gt-note" data-follow-note><span data-following-count>${followed.length}</span> following · ${online} online now</span>
      </div>
      <ul class="gt-friend-list" data-friend-list>${rowsHTML}</ul>
      <p class="gt-fine">${icon('info')} Names, initials and last-online times are sample data. Your Follow choices are saved in this browser.</p>
    </section>

    <section class="gt-panel" aria-labelledby="gt-activity-title">
      <div class="gt-panel-head">
        <h2 id="gt-activity-title">${icon('bolt')} Activity</h2>
        <span class="gt-note">Newest first</span>
      </div>
      <ol class="gt-feed" data-activity-feed>${feedHTML}</ol>
      <p class="gt-fine">${icon('info')} Sample friend activity: games played, reviews left and badges earned.</p>
    </section>
  </div>`;

  return {
    title: 'Friends',
    html,
    mount(root) {
      const list = root && root.querySelector('[data-friend-list]');
      if (!list) return undefined;
      const paint = (btn, on) => {
        btn.classList.toggle('is-following', on);
        btn.setAttribute('aria-pressed', String(on));
        const label = btn.querySelector('[data-follow-label]');
        if (label) label.textContent = on ? 'Following' : 'Follow';
        const svg = btn.querySelector('svg');
        const next = icon(on ? 'check' : 'plus');
        if (svg) svg.outerHTML = next; else btn.insertAdjacentHTML('afterbegin', next);
        const row = btn.closest('[data-friend-id]');
        if (row) row.dataset.following = String(on);
        const user = USERS.find((u) => u.id === btn.dataset.id);
        if (user) btn.setAttribute('aria-label', `${on ? 'Unfollow' : 'Follow'} ${user.name}`);
      };
      const onClick = (event) => {
        const btn = event.target.closest ? event.target.closest('[data-action="toggle-follow"]') : null;
        if (!btn) return;
        const id = btn.dataset.id;
        const on = toggleFollow(id);
        paint(btn, on);
        /* Keep the "N following" count in the header in step with the buttons at once. */
        const note = root.querySelector('[data-follow-note]');
        const count = root.querySelector('[data-following-count]');
        const total = list.querySelectorAll('.gt-follow.is-following').length;
        if (count) count.textContent = String(total);
        const newNote = `${total} following · ${online} online now`;
        if (note && note.textContent !== newNote) note.textContent = newNote;
        const user = USERS.find((u) => u.id === id);
        toast(on ? `You now follow ${user ? user.name : 'this friend'}.` : `You stopped following ${user ? user.name : 'this friend'}.`, { icon: on ? 'check' : 'user-x' });
      };
      list.addEventListener('click', onClick);
      return () => list.removeEventListener('click', onClick);
    },
  };
}
