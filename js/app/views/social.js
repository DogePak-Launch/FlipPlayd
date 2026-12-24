// FlipPlayd — community hub, friends, parties, groups, events, notifications and messages.

import {
  icon, esc, getPerson, getCreator, getUser, avatarHTML, gameCard, sectionHead, pageHead, emptyState, demoTag,
  compact, fmtInt, fmtDate, timeAgo, timeShort, fmtDateShort, personLink,
} from '../ui.js';
import { GAME_MAP, GAMES } from '../data/games.js';
import { USERS, USER_MAP, GROUPS, GROUP_MAP, INITIAL_GROUP_POSTS, EVENTS, EVENT_MAP } from '../data/social.js';
import { STUDIO_ASSET_MAP } from '../data/creator.js';
import { store, uid } from '../store.js';
import { refresh } from '../router.js';
import { toast } from '../toast.js';
import {
  creatorCardHTML, eventCardHTML, eventStatusLabel, groupCardHTML, groupPostHTML, groupCoverInner, notificationRowHTML, verifiedMark,
} from '../components.js';

/* ------------------------------------------------------------------ Community hub */

export function communityView(ctx) {
  const state = ctx.state;
  const friends = state.friends.map((id) => getPerson(id, state)).filter(Boolean);
  const onlineFriends = friends.filter((f) => f.online);
  const joinedCount = state.groupsJoined.length;
  const upcoming = EVENTS.filter((e) => e.status !== 'past');
  const party = state.party;
  const partyGame = party ? GAME_MAP[party.gameId] : null;
  const partyMembers = party ? party.memberIds.map((id) => getPerson(id, state)).filter(Boolean) : [];
  const suggestedGroups = [...state.customGroups, ...GROUPS].filter((g) => !state.groupsJoined.includes(g.id)).slice(0, 3);
  const spotlight = getCreator('c2', state);
  const html = `
  <div class="page page--community">
    <section class="community-hero">
      <img src="assets/images/community-party.webp" alt="" class="community-hero-bg" fetchpriority="high" decoding="async">
      <span class="community-hero-shade" aria-hidden="true"></span>
      <div class="community-hero-content">
        <div class="hero-flags"><span class="hero-flag">${icon('sparkles')} FlipPlayd Events · Live now (demo)</span>${demoTag()}</div>
        <h1>Better together.</h1>
        <p>Friends, parties, groups and platform-wide events. Find your crew, swap ideas and celebrate the worlds you love — all in one place.</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-xl" href="#/event/e1">${icon('calendar')} Open Winter Play Festival</a>
          <a class="btn btn-hero-ghost btn-xl" href="#/events">All events ${icon('arrow-right')}</a>
        </div>
      </div>
    </section>

    <div class="stat-pills">
      <span class="stat-pill">${icon('users')} <strong>${onlineFriends.length}</strong> of ${friends.length} friends online (demo)</span>
      <span class="stat-pill">${icon('shield')} <strong>${joinedCount}</strong> groups joined</span>
      <span class="stat-pill">${icon('calendar')} <strong>${upcoming.length}</strong> upcoming events</span>
      <span class="stat-pill">${icon('gamepad')} <strong>${party ? party.memberIds.length : 0}</strong> in your party</span>
    </div>

    <div class="community-grid">
      <section class="panel community-panel">
        <div class="panel-title-row"><h2>${icon('users')} Friends online</h2><a class="see-all" href="#/friends">All friends ${icon('arrow-right')}</a></div>
        ${onlineFriends.length
    ? `<div class="community-friend-list">${onlineFriends.slice(0, 4).map((f) => `
            <div class="community-friend-row">
              <a class="person-link" href="#/profile/${esc(f.id)}">${avatarHTML(f, 'sm', { status: true })}<span class="person-link-copy"><strong>${esc(f.name)}</strong><small>${esc(f.presence)}</small></span></a>
              <div class="community-friend-actions"><a class="icon-btn" href="#/messages/${esc(f.id)}" aria-label="Message ${esc(f.name)}" title="Message">${icon('message')}</a><button class="icon-btn" type="button" data-action="invite-party" data-id="${esc(f.id)}" aria-label="Invite ${esc(f.name)} to your party" title="Invite to party">${icon('plus')}</button></div>
            </div>`).join('')}</div>`
    : `<div class="mini-empty">${icon('users')} <span>None of your friends are online right now. Demo presence changes are not live.</span></div>`}
        <div class="panel-actions"><a class="btn btn-ghost btn-sm" href="#/friends">${icon('user-plus')} Find friends</a><button class="btn btn-ghost btn-sm" type="button" data-action="open-new-message">${icon('message')} New message</button></div>
      </section>

      <section class="panel community-panel">
        <div class="panel-title-row"><h2>${icon('gamepad')} Your party</h2><a class="see-all" href="#/parties">${party ? 'Open party' : 'Parties'} ${icon('arrow-right')}</a></div>
        ${party && partyGame
    ? `<div class="community-party-card">
            <a class="community-party-art" href="#/parties"><img src="${esc(partyGame.image)}" alt="" loading="lazy"></a>
            <div class="community-party-copy">
              <span class="status-chip status-soft">${icon('lock')} Friends only</span>
              <h3>${esc(party.name)}</h3>
              <p>${partyMembers.length} members · Playing <a href="#/game/${esc(partyGame.id)}">${esc(partyGame.title)}</a></p>
              <div class="avatar-stack">${partyMembers.slice(0, 5).map((m) => avatarHTML(m, 'sm', { status: true })).join('')}</div>
            </div>
          </div>
          <div class="panel-actions"><a class="btn btn-primary btn-sm" href="#/parties">${icon('users')} Open party room</a><button class="btn btn-ghost btn-sm" type="button" data-action="play-game" data-id="${esc(partyGame.id)}">${icon('play')} Launch demo</button></div>`
    : `<div class="mini-empty">${icon('gamepad')} <span>You are not in a party right now. Start one and invite friends.</span></div>
          <div class="panel-actions"><button class="btn btn-primary btn-sm" type="button" data-action="start-party">${icon('plus')} Start a party</button></div>`}
      </section>

      <section class="panel community-panel">
        <div class="panel-title-row"><h2>${icon('calendar')} Upcoming events</h2><a class="see-all" href="#/events">All events ${icon('arrow-right')}</a></div>
        <div class="community-event-list">
          ${upcoming.slice(0, 3).map((ev) => `
          <a class="community-event-row" href="#/event/${esc(ev.id)}">
            <img src="${esc(ev.image)}" alt="" loading="lazy">
            <span class="community-event-copy"><small>${esc(ev.timeLabel)} · ${esc(eventStatusLabel(ev.status))}</small><strong>${esc(ev.title)}</strong></span>
            ${icon('chevron-right')}
          </a>`).join('')}
        </div>
      </section>

      <section class="panel community-panel">
        <div class="panel-title-row"><h2>${icon('shield')} Groups for you</h2><a class="see-all" href="#/groups">All groups ${icon('arrow-right')}</a></div>
        ${suggestedGroups.length
    ? `<div class="community-group-list">${suggestedGroups.map((g) => `
            <div class="community-group-row">
              <a class="community-group-thumb" href="#/group/${esc(g.id)}">${g.image ? `<img src="${esc(g.image)}" alt="" loading="lazy">` : `<span class="group-cover-fallback" style="--ga:${esc(g.colors[0])};--gb:${esc(g.colors[1])}">${icon('users')}</span>`}</a>
              <div class="community-group-copy"><a href="#/group/${esc(g.id)}"><strong>${esc(g.name)}</strong></a><small>${esc(g.categoryLabel)} · ${compact(g.members)} members (demo)</small></div>
              <button class="btn btn-ghost btn-sm" type="button" data-action="join-group" data-id="${esc(g.id)}">${icon('plus')} Join</button>
            </div>`).join('')}</div>`
    : `<div class="mini-empty">${icon('check')} <span>You have joined every demo group! Create your own group to keep going.</span></div>`}
        <div class="panel-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="create-group">${icon('plus')} Create a group</button></div>
      </section>

      <section class="community-spotlight">
        ${creatorCardHTML(spotlight, state)}
      </section>

      <section class="panel community-panel community-safety">
        <div class="panel-title-row"><h2>${icon('shield-check')} Safe by default</h2><span class="demo-tag">Preview controls</span></div>
        <ul class="check-list">
          <li>New accounts can only be messaged by accepted friends.</li>
          <li>Party invites start as friends-only, and new groups are invite-only.</li>
          <li>You can hide your online status and activity in <a href="#/settings">Settings</a>.</li>
          <li>Report a profile, group or message; manage blocked players in Settings.</li>
        </ul>
        <div class="panel-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="open-info" data-topic="safety">${icon('info')} Read safety guide</button><button class="btn btn-ghost btn-sm" type="button" data-action="open-report" data-context="Community hub">${icon('flag')} Report a concern</button></div>
      </section>
    </div>

    <section class="community-links-band" aria-label="Explore community">
      <a href="#/friends"><span>${icon('users')}</span><strong>Friends</strong><small>Requests, presence & suggestions</small>${icon('arrow-right')}</a>
      <a href="#/parties"><span>${icon('gamepad')}</span><strong>Parties</strong><small>Friends-only lobbies & chat</small>${icon('arrow-right')}</a>
      <a href="#/groups"><span>${icon('shield')}</span><strong>Groups</strong><small>Clubs, discussions & posts</small>${icon('arrow-right')}</a>
      <a href="#/events"><span>${icon('calendar')}</span><strong>Events</strong><small>Play festivals & creator jams</small>${icon('arrow-right')}</a>
    </section>
  </div>`;
  return { title: 'Community', html };
}

/* ------------------------------------------------------------------ Friends */

function friendRowHTML(person, state) {
  const party = state.party;
  const inParty = party && party.memberIds.includes(person.id);
  const invited = party && party.invitedIds.includes(person.id);
  return `
  <article class="friend-row" data-friend-row data-name="${esc((person.name + ' ' + person.handle).toLowerCase())}">
    <a class="friend-row-person" href="#/profile/${esc(person.id)}">
      ${avatarHTML(person, 'md', { status: true })}
      <span class="friend-row-copy">
        <strong>${esc(person.name)}</strong>
        <small>@${esc(person.handle)} · <span class="${person.online ? 'text-online' : 'text-muted'}">${esc(person.presence)}</span></small>
        ${person.playing && GAME_MAP[person.playing] ? `<span class="friend-playing">${icon('gamepad')} ${esc(GAME_MAP[person.playing].title)}</span>` : ''}
      </span>
    </a>
    <div class="friend-row-actions">
      <a class="btn btn-primary btn-sm" href="#/messages/${esc(person.id)}">${icon('message')} Message</a>
      ${inParty
    ? `<span class="btn btn-ghost btn-sm is-static">${icon('check')} In party</span>`
    : (invited
      ? `<button class="btn btn-ghost btn-sm" type="button" data-action="cancel-party-invite" data-id="${esc(person.id)}">${icon('clock')} Invite sent</button>`
      : `<button class="btn btn-ghost btn-sm" type="button" data-action="invite-party" data-id="${esc(person.id)}">${icon('plus')} Invite to party</button>`)}
      <a class="btn btn-ghost btn-sm" href="#/profile/${esc(person.id)}">Profile</a>
      <button class="icon-btn icon-btn--danger" type="button" data-action="remove-friend" data-id="${esc(person.id)}" aria-label="Remove ${esc(person.name)} from friends" title="Remove friend">${icon('user-x')}</button>
    </div>
  </article>`;
}

export function friendsView(ctx) {
  const state = ctx.state;
  const friends = state.friends.map((id) => getPerson(id, state)).filter(Boolean);
  const online = friends.filter((f) => f.online);
  const offline = friends.filter((f) => !f.online);
  const incoming = state.requests.filter((r) => r.direction === 'incoming');
  const outgoing = state.requests.filter((r) => r.direction === 'outgoing');
  const pendingIds = new Set(state.requests.map((r) => r.userId));
  const suggestions = USERS.filter((u) => !state.friends.includes(u.id) && !state.blocked.includes(u.id) && !pendingIds.has(u.id)).map((u) => getPerson(u.id, state));

  const requestsHTML = `
    <section class="panel friends-panel" aria-labelledby="requests-title">
      <div class="panel-title-row"><h2 id="requests-title">${icon('user-plus')} Friend requests <span class="section-count">${incoming.length + outgoing.length}</span></h2><span class="demo-tag">Demo requests</span></div>
      ${(!incoming.length && !outgoing.length)
    ? `<div class="mini-empty">${icon('check')} <span>No pending requests. New requests will appear here.</span></div>`
    : `<div class="request-list">
          ${incoming.map((req) => {
    const p = getPerson(req.userId, state);
    return `<div class="request-row">
              <a class="person-link" href="#/profile/${esc(p.id)}">${avatarHTML(p, 'md', { status: true })}<span class="person-link-copy"><strong>${esc(p.name)}</strong><small>@${esc(p.handle)} · wants to be friends · ${esc(timeAgo(req.at))}</small></span></a>
              <div class="request-actions"><button class="btn btn-primary btn-sm" type="button" data-action="accept-request" data-id="${esc(req.id)}">${icon('check')} Accept</button><button class="btn btn-ghost btn-sm" type="button" data-action="decline-request" data-id="${esc(req.id)}">${icon('x')} Decline</button></div>
            </div>`;
  }).join('')}
          ${outgoing.map((req) => {
    const p = getPerson(req.userId, state);
    return `<div class="request-row request-row--outgoing">
              <a class="person-link" href="#/profile/${esc(p.id)}">${avatarHTML(p, 'md', { status: true })}<span class="person-link-copy"><strong>${esc(p.name)}</strong><small>@${esc(p.handle)} · request sent ${esc(timeAgo(req.at))}</small></span></a>
              <div class="request-actions"><span class="status-chip status-soft">${icon('clock')} Pending</span><button class="btn btn-ghost btn-sm" type="button" data-action="cancel-request" data-id="${esc(req.id)}">Cancel</button></div>
            </div>`;
  }).join('')}
        </div>`}
      <p class="section-fineprint">${icon('shield')} Requests are limited to friends-of-friends by default. Change this in <a href="#/settings">Settings → Privacy &amp; safety</a>.</p>
    </section>`;

  const directoryHTML = !friends.length
    ? emptyState({ iconName: 'users', title: 'No friends yet', desc: 'Send a request to someone in the suggestions below. Once they accept, you can message and party up.', actions: '<a class="btn btn-primary" href="#friend-suggestions">See suggestions</a>' })
    : `
    <section class="panel friends-panel" aria-labelledby="friends-dir-title">
      <div class="panel-title-row">
        <h2 id="friends-dir-title">${icon('users')} Your friends <span class="section-count">${friends.length}</span></h2>
        <div class="friends-filter"><span>${icon('search')}</span><input class="input input-sm" id="friend-filter" type="search" placeholder="Filter friends by name…" aria-label="Filter friends by name" autocomplete="off"></div>
      </div>
      <div id="friends-directory">
        ${online.length ? `<h3 class="directory-subhead"><i class="dot dot-online"></i> Online now <span>${online.length}</span></h3><div class="friend-list">${online.map((p) => friendRowHTML(p, state)).join('')}</div>` : ''}
        ${offline.length ? `<h3 class="directory-subhead directory-subhead--offline"><i class="dot dot-offline"></i> Offline <span>${offline.length}</span></h3><div class="friend-list">${offline.map((p) => friendRowHTML(p, state)).join('')}</div>` : ''}
        <div class="mini-empty" id="friends-no-results" hidden>${icon('search')} <span>No friends match that filter.</span></div>
      </div>
      <p class="section-fineprint">${icon('info')} Presence, last-seen times and currently played games are demonstration data. Live presence needs realtime account services.</p>
    </section>`;

  const html = `
  <div class="page page--friends">
    ${pageHead({
    eyebrow: 'FRIENDS',
    title: 'Your crew, one click away.',
    desc: 'Manage friend requests, see who is online and invite friends to your party. Safe defaults keep new accounts friends-only until you choose otherwise.',
    actions: `<a class="btn btn-ghost" href="#/community/friends">${icon('gear')} Manage friends &amp; requests</a><a class="btn btn-ghost" href="#/parties">${icon('gamepad')} Open party</a><a class="btn btn-primary" href="#/messages">${icon('message')} Messages</a>`,
  })}
    <div class="inline-note">${icon('info')}<div><strong>Demo social graph.</strong> Friends, requests and online status are sample data saved in this browser. Accepting or declining only changes your local preview.</div></div>
    ${requestsHTML}
    ${directoryHTML}
    <section class="panel friends-panel" id="friend-suggestions" aria-labelledby="suggestions-title">
      <div class="panel-title-row"><h2 id="suggestions-title">${icon('user-plus')} People you may know <span class="section-count">${suggestions.length}</span></h2><span class="demo-tag">Suggestions</span></div>
      ${suggestions.length
    ? `<div class="suggestion-grid">${suggestions.map((p, i) => `
          <article class="suggestion-card">
            <a href="#/profile/${esc(p.id)}" class="suggestion-avatar">${avatarHTML(p, 'lg', { status: true })}</a>
            <div class="suggestion-copy"><strong><a href="#/profile/${esc(p.id)}">${esc(p.name)}</a></strong><small>@${esc(p.handle)} · ${esc(p.presence)}</small><span class="suggestion-mutual">${icon('users')} ${2 + ((i * 3) % 7)} mutual friends (demo)</span></div>
            <div class="suggestion-actions"><button class="btn btn-primary btn-sm" type="button" data-action="add-friend" data-id="${esc(p.id)}">${icon('user-plus')} Add friend</button><a class="btn btn-ghost btn-sm" href="#/profile/${esc(p.id)}">Profile</a></div>
          </article>`).join('')}</div>`
    : `<div class="mini-empty">${icon('check')} <span>You have sent requests to or added everyone in the demo suggestions!</span></div>`}
    </section>
  </div>`;

  return {
    title: 'Friends', html,
    mount(root) {
      const input = root.querySelector('#friend-filter');
      const dir = root.querySelector('#friends-directory');
      if (!input || !dir) return;
      input.addEventListener('input', () => {
        const q = input.value.trim().toLowerCase();
        let visible = 0;
        dir.querySelectorAll('[data-friend-row]').forEach((row) => {
          const match = !q || row.dataset.name.includes(q);
          row.hidden = !match;
          if (match) visible += 1;
        });
        dir.querySelectorAll('.directory-subhead').forEach((head) => {
          const list = head.nextElementSibling;
          const any = list && Array.from(list.children).some((c) => !c.hidden);
          head.hidden = !any;
        });
        const none = dir.querySelector('#friends-no-results');
        if (none) none.hidden = visible > 0 || !q;
      });
    },
  };
}

/* ------------------------------------------------------------------ Parties */

export function partiesView(ctx) {
  const state = ctx.state;
  const party = state.party;
  let content = '';
  if (!party) {
    content = `
    ${emptyState({
    iconName: 'users', title: 'No party right now',
    desc: 'Start a friends-only party to suggest a game, invite friends and try the party chat interface. A live party needs realtime social services, so this one is saved only in your browser.',
    actions: '<button class="btn btn-primary btn-lg" type="button" data-action="start-party">Start a party</button><a class="btn btn-ghost btn-lg" href="#/friends">Open Friends</a>',
  })}
    <div class="info-cards-3">
      <div class="panel info-card"><span class="info-card-icon info-card-icon--green">${icon('lock')}</span><h3>Friends-only by default</h3><p>New parties are private. Only accepted friends can be invited, and nothing is public.</p></div>
      <div class="panel info-card"><span class="info-card-icon info-card-icon--orange">${icon('gamepad')}</span><h3>Pick a game together</h3><p>Suggest an experience from the queue, then open the Universal Game Launcher preview when everyone is ready.</p></div>
      <div class="panel info-card"><span class="info-card-icon info-card-icon--purple">${icon('message')}</span><h3>Chat in one place</h3><p>Party chat is saved locally for this demo. Live chat, invites and presence need a realtime backend with moderation.</p></div>
    </div>`;
  } else {
    const game = GAME_MAP[party.gameId] || GAME_MAP['tower-rush'];
    const creator = getCreator(game.creatorId, state);
    const members = party.memberIds.map((id) => getPerson(id, state)).filter(Boolean);
    const invited = party.invitedIds.map((id) => getPerson(id, state)).filter(Boolean);
    const candidates = state.friends.filter((id) => !party.memberIds.includes(id) && !party.invitedIds.includes(id)).map((id) => getPerson(id, state)).filter(Boolean);
    const isHost = party.hostId === 'me';
    const bubbles = party.messages.map((m) => {
      if (m.from === 'system') return `<div class="bubble-system">${esc(m.text)}</div>`;
      const mine = m.from === 'me';
      const person = getPerson(m.from, state);
      return `<div class="bubble-row${mine ? ' is-me' : ''}">
        ${mine ? '' : avatarHTML(person, 'xs')}
        <div class="bubble">${mine ? '' : `<strong class="bubble-author">${esc(person.name)}</strong>`}<p>${esc(m.text)}</p><span>${esc(timeShort(m.at))} · demo</span></div>
      </div>`;
    }).join('');

    content = `
    <div class="party-layout">
      <div class="party-main">
        <section class="party-hero">
          <img src="${esc(game.image)}" alt="" class="party-hero-bg" loading="lazy" decoding="async">
          <span class="party-hero-shade" aria-hidden="true"></span>
          <div class="party-hero-content">
            <div class="hero-flags"><span class="hero-flag">${icon('users')} Party room</span><span class="badge badge-soft">${icon('lock')} Friends only</span>${demoTag()}</div>
            <h2>${esc(party.name)}</h2>
            <p>Hosted by ${isHost ? 'you' : esc(getPerson(party.hostId, state).name)} · ${members.length} of 6 members · Invites can only be sent to accepted friends.</p>
            <div class="avatar-stack">${members.slice(0, 6).map((m) => avatarHTML(m, 'md', { status: true })).join('')}</div>
          </div>
        </section>

        <section class="panel party-panel">
          <div class="panel-title-row"><h2>${icon('gamepad')} Party game queue</h2><span class="demo-tag">Demo suggestion</span></div>
          <div class="party-game-row">
            <a class="party-game-thumb" href="#/game/${esc(game.id)}"><img src="${esc(game.image)}" alt="${esc(game.title)} key art" loading="lazy" decoding="async"></a>
            <div class="party-game-copy">
              <h3><a href="#/game/${esc(game.id)}">${esc(game.title)}</a></h3>
              <p>${esc(game.tagline)}</p>
              <small>${esc(creator ? creator.name : 'Creator')} · ${compact(game.players)} playing (demo) · ${esc(game.genreLabel || '')}</small>
            </div>
            <div class="party-game-actions">
              <button class="btn btn-primary" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')} Launch party session</button>
              <button class="btn btn-ghost" type="button" data-action="suggest-party-game">${icon('shuffle')} Suggest another</button>
            </div>
          </div>
          <p class="section-fineprint">${icon('info')} “Launch party session” opens the demo launcher. Real synchronized multiplayer sessions and server selection need the game runtime and party backend.</p>
        </section>

        <section class="panel party-panel">
          <div class="panel-title-row"><h2>${icon('users')} Members <span class="section-count">${members.length}/6</span></h2><span class="demo-tag">Local demo party</span></div>
          <div class="party-member-list">
            ${members.map((m) => {
      const self = m.id === 'me';
      return `<div class="party-member-row">
                ${avatarHTML(m, 'sm', { status: true })}
                <div class="party-member-copy"><strong>${esc(m.name)} ${self ? '<span class="you-tag">You</span>' : ''}</strong><small>${esc(self ? 'Party host · Online (demo)' : m.presence || 'Online')}</small></div>
                ${self ? '<span class="status-chip status-soft">Host</span>' : (isHost ? `<button class="btn btn-ghost btn-sm" type="button" data-action="remove-party-member" data-id="${esc(m.id)}">${icon('x')} Remove</button>` : '')}
              </div>`;
    }).join('')}
          </div>
          ${invited.length ? `
          <h3 class="party-subhead">Invited · waiting for a reply (demo)</h3>
          <div class="party-invited-list">
            ${invited.map((m) => `<div class="party-member-row is-invited">${avatarHTML(m, 'sm', { status: true })}<div class="party-member-copy"><strong>${esc(m.name)}</strong><small>Invited · demo invites never expire</small></div><button class="btn btn-ghost btn-sm" type="button" data-action="cancel-party-invite" data-id="${esc(m.id)}">Cancel invite</button></div>`).join('')}
          </div>` : ''}
          <h3 class="party-subhead">Invite a friend</h3>
          ${candidates.length
      ? `<div class="party-candidates">${candidates.map((c) => `<div class="party-candidate-row">${avatarHTML(c, 'sm', { status: true })}<div class="party-candidate-copy"><strong>${esc(c.name)}</strong><small>${esc(c.presence)}</small></div><button class="btn btn-primary btn-sm" type="button" data-action="invite-party" data-id="${esc(c.id)}" ${members.length >= 6 ? 'disabled title="Party is full"' : ''}>${icon('plus')} Invite</button></div>`).join('')}</div>`
      : `<div class="mini-empty">${icon('users')} <span>${state.friends.length ? 'All of your friends are in the party or already invited.' : 'You have no friends to invite yet.'} Add more friends from the <a href="#/friends">Friends page</a>.</span></div>`}
        </section>
      </div>

      <aside class="party-side">
        <section class="panel party-chat">
          <div class="party-chat-head">
            <h2>${icon('message')} Party chat</h2>
            <button class="icon-btn" type="button" data-action="copy-text" data-text="Join my FlipPlayd demo party!" data-message="Demo invite text copied." aria-label="Copy demo invite text" title="Copy demo invite text">${icon('copy')}</button>
          </div>
          <div class="chat-log chat-log--party" id="party-chat-log" role="log" aria-label="Party chat messages" aria-live="polite">${bubbles}</div>
          <form class="chat-form" id="party-chat-form" autocomplete="off">
            <label class="sr-only" for="party-chat-input">Message your party</label>
            <input class="input" id="party-chat-input" type="text" maxlength="240" placeholder="Message your party…" data-focus-key="party-chat-input">
            <button class="btn btn-primary btn-icon" type="submit" aria-label="Send message">${icon('send')}</button>
          </form>
          <p class="chat-note">${icon('shield')} Demo chat saved only in this browser. Live party chat needs realtime messaging and moderation.</p>
        </section>
        <section class="panel party-side-panel">
          <h3>${icon('shield')} Party privacy</h3>
          <p>New parties are friends-only. Only accepted friends can be invited or see the party. You can leave at any time and the demo chat is removed from this browser.</p>
          <button class="btn btn-danger-ghost btn-sm btn-wide" type="button" data-action="leave-party">${icon('arrow-left')} Leave party</button>
        </section>
      </aside>
    </div>`;
  }

  const html = `
  <div class="page page--parties">
    ${pageHead({
    eyebrow: 'PARTIES',
    title: 'Team up and press play.',
    desc: 'A party is a small, friends-only lobby for picking a game and hanging out. Party data and chat here are stored in this browser only.',
    actions: party ? `<a class="btn btn-ghost" href="#/friends">${icon('user-plus')} Invite friends</a><button class="btn btn-primary" type="button" data-action="suggest-party-game">${icon('shuffle')} Shuffle suggestion</button>` : `<a class="btn btn-ghost" href="#/friends">${icon('users')} Friends</a>`,
  })}
    ${content}
  </div>`;

  return {
    title: 'Parties', html,
    mount(root) {
      const log = root.querySelector('#party-chat-log');
      const form = root.querySelector('#party-chat-form');
      if (log) log.scrollTop = log.scrollHeight;
      if (!form) return;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const input = form.querySelector('#party-chat-input');
        const text = input.value.trim();
        if (!text) { input.focus(); return; }
        store.update((draft) => {
          if (!draft.party) return;
          draft.party.messages.push({ id: uid('pm'), from: 'me', text: text.slice(0, 240), at: new Date().toISOString() });
        });
        refresh({ scroll: false, preserveFocus: true });
      });
    },
  };
}

/* ------------------------------------------------------------------ Groups */

function allGroups(state) {
  return [...state.customGroups, ...GROUPS];
}

export function groupsView(ctx) {
  const state = ctx.state;
  const groups = allGroups(state);
  const filters = [['all', 'All groups', 'grid'], ['mine', 'My groups', 'check'], ['Creative', 'Creative', 'palette'], ['Play', 'Play', 'gamepad'], ['Social', 'Social', 'users'], ['Discovery', 'Discovery', 'compass']];
  const html = `
  <div class="page page--groups">
    ${pageHead({
    eyebrow: 'GROUPS',
    title: 'Find your people.',
    desc: 'Groups are home bases for shared interests — share work in progress, swap tips and organise play sessions. Demo groups and posts stay in this browser.',
    actions: `<button class="btn btn-primary" type="button" data-action="create-group">${icon('plus')} Create group</button>`,
  })}
    <div class="inline-note">${icon('shield')}<div><strong>Safe defaults.</strong> New groups start invite-only with friends-only invites. Public discovery, moderation and member limits need the community backend.</div></div>
    <div class="filter-toolbar">
      <div class="chip-row" role="group" aria-label="Filter groups" id="groups-filters">
        ${filters.map(([value, label, iconName], i) => `<button class="chip${i === 0 ? ' is-active' : ''}" type="button" data-group-filter="${esc(value)}" aria-pressed="${i === 0}">${icon(iconName)} ${esc(label)}</button>`).join('')}
      </div>
      <div class="friends-filter"><span>${icon('search')}</span><input class="input input-sm" id="groups-search" type="search" placeholder="Search groups…" aria-label="Search groups" autocomplete="off"></div>
    </div>
    <p class="catalog-count" id="groups-count" role="status" aria-live="polite"></p>
    <div class="groups-grid" id="groups-grid">
      ${groups.map((g) => `<div class="group-card-wrap" data-group-item data-cat="${esc(g.category)}" data-name="${esc((g.name + ' ' + g.description + ' ' + g.categoryLabel).toLowerCase())}" data-joined="${state.groupsJoined.includes(g.id)}">${groupCardHTML(g, state)}</div>`).join('')}
    </div>
    <div id="groups-empty" hidden>${emptyState({ iconName: 'shield', title: 'No groups match those filters', desc: 'Try a different category or clear your search. You can also create a new group of your own.', actions: '<button class="btn btn-primary" type="button" data-groups-reset>Clear filters</button><button class="btn btn-ghost" type="button" data-action="create-group">Create group</button>' })}</div>
  </div>`;

  return {
    title: 'Groups', html,
    mount(root) {
      const items = Array.from(root.querySelectorAll('[data-group-item]'));
      const chips = Array.from(root.querySelectorAll('[data-group-filter]'));
      const search = root.querySelector('#groups-search');
      const count = root.querySelector('#groups-count');
      const grid = root.querySelector('#groups-grid');
      const empty = root.querySelector('#groups-empty');
      let filter = 'all';
      let query = '';
      const apply = () => {
        let shown = 0;
        items.forEach((item) => {
          const joined = item.dataset.joined === 'true';
          const catOk = filter === 'all' || (filter === 'mine' ? joined : item.dataset.cat === filter);
          const qOk = !query || item.dataset.name.includes(query);
          const on = catOk && qOk;
          item.hidden = !on;
          if (on) shown += 1;
        });
        chips.forEach((chip) => {
          const on = chip.dataset.groupFilter === filter;
          chip.classList.toggle('is-active', on);
          chip.setAttribute('aria-pressed', String(on));
        });
        count.textContent = `${shown} of ${items.length} groups · demo directory`;
        if (grid) grid.hidden = shown === 0;
        if (empty) empty.hidden = shown !== 0;
      };
      chips.forEach((chip) => chip.addEventListener('click', () => { filter = chip.dataset.groupFilter || 'all'; apply(); }));
      if (search) search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); apply(); });
      root.addEventListener('click', (event) => {
        if (!event.target.closest('[data-groups-reset]')) return;
        filter = 'all'; query = '';
        if (search) search.value = '';
        apply();
      });
      apply();
    },
  };
}

export function groupView(ctx) {
  const state = ctx.state;
  const id = ctx.params.id;
  const group = state.customGroups.find((g) => g.id === id) || GROUP_MAP[id];
  if (!group) {
    return {
      title: 'Group not found',
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'shield', title: 'Group not found',
        desc: `There is no demo group with the id “${esc(id)}”. It may have been removed, or the link may be broken.`,
        actions: '<a class="btn btn-primary" href="#/groups">Browse groups</a><a class="btn btn-ghost" href="#/community">Community hub</a>',
      })}</div>`,
    };
  }
  const joined = state.groupsJoined.includes(id);
  const owner = getPerson(group.ownerId, state);
  const added = state.groupPosts[id] || [];
  const seeded = INITIAL_GROUP_POSTS[id] || [];
  const posts = [...added, ...seeded].slice().sort((a, b) => new Date(b.at) - new Date(a.at));
  const linkedEvents = (group.eventIds || []).map((eid) => EVENT_MAP[eid]).filter(Boolean);
  const memberPool = [owner, ...USERS.slice(0, 5).map((u) => getPerson(u.id, state))].filter((p, i, arr) => p && arr.findIndex((x) => x && x.id === p.id) === i).slice(0, 6);
  if (joined && !memberPool.some((p) => p.id === 'me')) memberPool.push(getPerson('me', state));
  const related = allGroups(state).filter((g) => g.id !== id && (g.category === group.category || g.categoryLabel === group.categoryLabel)).slice(0, 2);
  const coverStyle = group.image ? '' : `style="--ga:${esc(group.colors[0])};--gb:${esc(group.colors[1])}"`;
  const canJoin = joined || group.privacy !== 'invite';

  const html = `
  <div class="page page--group" style="--group-accent:${esc(group.accent)}">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/groups">Groups</a>${icon('chevron-right')}<span aria-current="page">${esc(group.name)}</span></nav>
    <section class="group-hero">
      <div class="group-hero-cover">${group.image ? `<img src="${esc(group.image)}" alt="" decoding="async">` : `<span class="group-cover-fallback group-cover-fallback--hero" style="--ga:${esc(group.colors[0])};--gb:${esc(group.colors[1])}">${icon('users')}</span>`}<span class="group-hero-shade" aria-hidden="true"></span></div>
      <div class="group-hero-inner">
        <span class="group-hero-avatar" ${coverStyle}>${group.image ? `<img src="${esc(group.image)}" alt="" loading="lazy">` : icon('users')}</span>
        <div class="group-hero-copy">
          <div class="hero-flags"><span class="badge badge-original">${esc(group.categoryLabel)}</span><span class="badge badge-soft">${icon(group.privacy === 'public' ? 'globe' : 'lock')} ${group.privacy === 'public' ? 'Public group' : 'Invite only'}</span>${demoTag('Demo group')}</div>
          <h1>${esc(group.name)}</h1>
          <p>${esc(group.description)}</p>
          <div class="group-hero-meta">
            <span>${icon('users')} ${compact(group.members)} members (demo)</span>
            <span>${icon('user')} Owner: <a href="${owner.url || '#/groups'}">${esc(owner.name)}</a></span>
            <span>${icon('calendar')} Created ${esc(fmtDate(group.createdAt))}</span>
            ${joined ? `<span class="text-online">${icon('check')} You are a member</span>` : ''}
          </div>
        </div>
        <div class="group-hero-actions">
          ${joined
    ? `<button class="btn btn-ghost" type="button" data-action="leave-group" data-id="${esc(id)}">${icon('check')} Joined · leave</button>`
    : (canJoin
      ? `<button class="btn btn-primary" type="button" data-action="join-group" data-id="${esc(id)}">${icon('plus')} Join group</button>`
      : '<button class="btn btn-ghost" type="button" disabled>Invite only</button>')}
          <button class="btn btn-ghost" type="button" data-action="share-page">${icon('share')} Share</button>
        </div>
      </div>
    </section>

    <div class="group-layout">
      <div class="group-main">
        <section class="panel group-panel">
          <h2>${icon('info')} About this group</h2>
          <p class="profile-about">${esc(group.longDescription || group.description)}</p>
          <h3 class="group-subhead">${icon('shield')} Group rules</h3>
          <ul class="rule-list">${(group.rules || []).map((r) => `<li>${icon('check')} <span>${esc(r)}</span></li>`).join('')}</ul>
        </section>

        <section class="panel group-panel" id="discussion">
          <div class="panel-title-row"><h2>${icon('message')} Discussion <span class="section-count">${posts.length}</span></h2><span class="demo-tag">Demo posts · local</span></div>
          ${joined
    ? `<form class="post-composer" id="group-post-form" novalidate>
              <label class="sr-only" for="group-post-input">Write a post for ${esc(group.name)}</label>
              <textarea class="input" id="group-post-input" rows="3" maxlength="500" placeholder="Share an update, ask a question or start a conversation…" data-focus-key="group-post-input"></textarea>
              <div class="post-composer-foot"><span class="field-hint">${icon('info')} Posts are saved in this browser only. Keep them kind and all-ages friendly.</span><button class="btn btn-primary" type="submit">${icon('send')} Post to group</button></div>
              <p class="form-error" id="group-post-error" role="alert" hidden></p>
            </form>`
    : `<div class="inline-note">${icon('lock')}<div><strong>Join this group to post.</strong> Reading is open in this demo, but new posts need membership. ${canJoin ? 'Press “Join group” above to take part.' : 'This group is invite-only.'}</div></div>`}
          <div class="post-list" id="group-posts">
            ${posts.length ? posts.map((p) => groupPostHTML(p, state)).join('') : `<div class="mini-empty">${icon('message')} <span>No posts yet. Be the first to start the conversation.</span></div>`}
          </div>
        </section>
      </div>

      <aside class="group-side">
        <section class="panel party-side-panel">
          <h3>${icon('users')} Members <span class="section-count">${compact(group.members)}</span></h3>
          <div class="group-member-list">
            ${memberPool.map((m) => `<a class="group-member-row" href="${m.id === 'me' ? '#/profile/me' : (m.url || `#/profile/${m.id}`)}">${avatarHTML(m, 'sm', { status: true })}<span><strong>${esc(m.name)} ${m.id === 'me' ? '<span class="you-tag">You</span>' : ''}</strong><small>${m.id === owner.id ? 'Group owner' : (m.id === 'me' ? 'Member · demo' : 'Member · demo')}</small></span></a>`).join('')}
          </div>
          <p class="section-fineprint">${icon('info')} Showing a sample of members. Member counts and profiles are demo data.</p>
        </section>

        <section class="panel party-side-panel">
          <h3>${icon('calendar')} Group events</h3>
          ${linkedEvents.length
    ? linkedEvents.map((ev) => `<a class="community-event-row" href="#/event/${esc(ev.id)}"><img src="${esc(ev.image)}" alt="" loading="lazy"><span class="community-event-copy"><small>${esc(ev.timeLabel)}</small><strong>${esc(ev.title)}</strong></span>${icon('chevron-right')}</a>`).join('')
    : `<div class="mini-empty">${icon('calendar')} <span>This group has no events scheduled right now.</span></div>`}
          <a class="btn btn-ghost btn-sm btn-wide" href="#/events">Browse all events ${icon('arrow-right')}</a>
        </section>

        <section class="panel party-side-panel">
          <h3>${icon('compass')} Related groups</h3>
          ${related.length
    ? related.map((g) => `<a class="related-group-row" href="#/group/${esc(g.id)}"><span class="related-group-thumb">${groupCoverInner(g)}</span><span><strong>${esc(g.name)}</strong><small>${esc(g.categoryLabel)} · ${compact(g.members)} members (demo)</small></span>${icon('chevron-right')}</a>`).join('')
    : `<div class="mini-empty">${icon('compass')} <span>No similar groups yet. <a href="#/groups">Browse all groups</a>.</span></div>`}
        </section>

        <div class="side-links">
          <button class="text-link-btn" type="button" data-action="open-report" data-context="group: ${esc(group.name)}">${icon('flag')} Report this group</button>
          <button class="text-link-btn" type="button" data-action="open-info" data-topic="safety">${icon('shield')} Safety &amp; community guidelines</button>
        </div>
      </aside>
    </div>
  </div>`;

  return {
    title: group.name, html,
    mount(root) {
      const form = root.querySelector('#group-post-form');
      if (!form) return;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const input = form.querySelector('#group-post-input');
        const errorEl = form.querySelector('#group-post-error');
        const text = input.value.trim();
        if (text.length < 2) { errorEl.textContent = 'Write at least 2 characters before posting.'; errorEl.hidden = false; input.focus(); return; }
        store.update((draft) => {
          if (!draft.groupPosts[id]) draft.groupPosts[id] = [];
          draft.groupPosts[id].unshift({ id: uid('gp'), authorId: 'me', text: text.slice(0, 500), at: new Date().toISOString(), likes: 0 });
        });
        toast('Posted to the group discussion (demo). Saved in this browser.');
        refresh({ scroll: false, preserveFocus: false });
      });
    },
  };
}

/* ------------------------------------------------------------------ Events */

export function eventsView(ctx) {
  const state = ctx.state;
  const live = EVENTS.find((e) => e.status === 'live');
  const filters = [['all', 'All events'], ['live', 'Live now'], ['upcoming', 'Upcoming'], ['past', 'Past']];
  const defaultFilter = ['all', 'live', 'upcoming', 'past'].includes(ctx.query.when) ? ctx.query.when : 'all';
  const interestedEvents = state.eventsInterested.map((id) => EVENT_MAP[id]).filter(Boolean);
  const remindedCount = state.eventsReminders.filter((id) => EVENT_MAP[id]).length;

  const html = `
  <div class="page page--events">
    ${pageHead({
    eyebrow: 'EVENTS',
    title: 'Something is always happening.',
    desc: 'Platform-wide festivals, creator build jams and community play nights. Save a reminder or mark interest — event listings and counts are demo data.',
    actions: `<a class="btn btn-ghost" href="#/creator/challenges">${icon('trophy')} Creator Challenges</a><a class="btn btn-primary" href="#/event/e1">${icon('sparkles')} Winter Play Festival</a>`,
  })}
    ${live ? `
    <section class="event-feature">
      <img src="${esc(live.image)}" alt="" class="event-feature-bg" decoding="async">
      <span class="event-feature-shade" aria-hidden="true"></span>
      <div class="event-feature-content">
        <div class="hero-flags"><span class="status-chip status-event-live"><i class="dot dot-live"></i>Live now (demo)</span><span class="hero-flag">${icon('calendar')} ${esc(live.timeLabel)}</span>${demoTag()}</div>
        <h2>${esc(live.title)}</h2>
        <p>${esc(live.tagline)}</p>
        <div class="event-feature-meta">
          <span>${avatarHTML(getPerson(live.hostId, state), 'xs')} ${esc(getPerson(live.hostId, state).name)}</span>
          <span>${icon('users')} ${compact(live.interestedCount)} interested (demo)</span>
          <span>${icon('gamepad')} ${live.games.length} featured games</span>
        </div>
        <div class="hero-actions">
          <a class="btn btn-primary btn-xl" href="#/event/${esc(live.id)}">Open event ${icon('arrow-right')}</a>
          <button class="btn btn-hero-ghost btn-xl" type="button" data-action="toggle-reminder" data-id="${esc(live.id)}" aria-pressed="${state.eventsReminders.includes(live.id)}">${icon(state.eventsReminders.includes(live.id) ? 'check' : 'bell')} ${state.eventsReminders.includes(live.id) ? 'Reminder on' : 'Remind me'}</button>
        </div>
      </div>
    </section>` : ''}

    <div class="stat-pills">
      <span class="stat-pill">${icon('star')} <strong>${interestedEvents.length}</strong> interested</span>
      <span class="stat-pill">${icon('bell')} <strong>${remindedCount}</strong> reminders saved</span>
      <span class="stat-pill">${icon('calendar')} <strong>${EVENTS.length}</strong> demo events</span>
      ${demoTag('Sample events')}
    </div>

    <div class="filter-toolbar">
      <div class="chip-row" role="group" aria-label="Filter events" id="event-filters">
        ${filters.map(([value, label]) => `<button class="chip${value === defaultFilter ? ' is-active' : ''}" type="button" data-event-filter="${value}" aria-pressed="${value === defaultFilter}">${esc(label)}</button>`).join('')}
      </div>
      <p class="catalog-count" id="events-count" role="status" aria-live="polite"></p>
    </div>
    <div class="events-grid" id="events-grid">
      ${EVENTS.map((ev) => eventCardHTML(ev, state)).join('')}
    </div>
    <div id="events-empty" hidden>${emptyState({ iconName: 'calendar', title: 'No events in this filter', desc: 'Try another filter to see what else is happening across FlipPlayd.', actions: '<button class="btn btn-primary" type="button" data-events-reset>Show all events</button>' })}</div>
    <div class="inline-note">${icon('info')}<div><strong>Event experience preview.</strong> Interested counts, attendees, reminders and schedules are demonstration data. Live events need scheduling, realtime lobbies and notification delivery services.</div></div>
  </div>`;

  return {
    title: 'Events', html,
    mount(root) {
      const cards = Array.from(root.querySelectorAll('[data-event-status]'));
      const chips = Array.from(root.querySelectorAll('[data-event-filter]'));
      const count = root.querySelector('#events-count');
      const grid = root.querySelector('#events-grid');
      const empty = root.querySelector('#events-empty');
      let filter = defaultFilter;
      const apply = () => {
        let shown = 0;
        cards.forEach((card) => {
          const on = filter === 'all' || card.dataset.eventStatus === filter;
          card.hidden = !on;
          if (on) shown += 1;
        });
        chips.forEach((chip) => {
          const on = chip.dataset.eventFilter === filter;
          chip.classList.toggle('is-active', on);
          chip.setAttribute('aria-pressed', String(on));
        });
        count.textContent = `${shown} of ${cards.length} events shown · demo calendar`;
        if (grid) grid.hidden = shown === 0;
        if (empty) empty.hidden = shown !== 0;
      };
      chips.forEach((chip) => chip.addEventListener('click', () => { filter = chip.dataset.eventFilter || 'all'; apply(); }));
      root.addEventListener('click', (event) => {
        if (!event.target.closest('[data-events-reset]')) return;
        filter = 'all';
        apply();
      });
      apply();
    },
  };
}

export function eventView(ctx) {
  const state = ctx.state;
  const ev = EVENT_MAP[ctx.params.id];
  if (!ev) {
    return {
      title: 'Event not found',
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'calendar', title: 'Event not found',
        desc: `There is no demo event with the id “${esc(ctx.params.id)}”. It may have ended or the link may be broken.`,
        actions: '<a class="btn btn-primary" href="#/events">Browse events</a><a class="btn btn-ghost" href="#/community">Community hub</a>',
      })}</div>`,
    };
  }
  const host = getPerson(ev.hostId, state);
  const interested = state.eventsInterested.includes(ev.id);
  const reminded = state.eventsReminders.includes(ev.id);
  const past = ev.status === 'past';
  const eventGames = ev.games.map((gid) => GAME_MAP[gid]).filter(Boolean);
  const attendees = ev.attendees.map((uidItem) => getPerson(uidItem, state)).filter(Boolean);
  const moreCount = Math.max(0, ev.interestedCount - attendees.length);

  const html = `
  <div class="page page--event" style="--event-accent:${esc(ev.accent)}">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/events">Events</a>${icon('chevron-right')}<span aria-current="page">${esc(ev.title)}</span></nav>
    <section class="event-hero">
      <img src="${esc(ev.image)}" alt="" class="event-hero-bg" decoding="async">
      <span class="event-hero-shade" aria-hidden="true"></span>
      <div class="event-hero-content">
        <div class="hero-flags">
          <span class="status-chip status-event-${esc(ev.status)}">${ev.status === 'live' ? '<i class="dot dot-live"></i>' : ''}${esc(eventStatusLabel(ev.status))}</span>
          <span class="hero-flag">${icon('sparkles')} ${esc(ev.category)}</span>
          ${demoTag()}
        </div>
        <h1>${esc(ev.title)}</h1>
        <p class="event-hero-tagline">${esc(ev.tagline)}</p>
        <div class="event-hero-meta">
          <span class="hero-stat">${icon('calendar')} <strong>${esc(ev.timeLabel)}</strong></span>
          <span class="hero-stat">${avatarHTML(host, 'xs')} Hosted by <strong>${esc(host.name)}</strong></span>
          <span class="hero-stat">${icon('users')} <strong>${compact(ev.interestedCount)}</strong> interested (demo)</span>
        </div>
        <div class="hero-actions">
          ${!past ? `
          <button class="btn ${interested ? 'btn-primary' : 'btn-hero-ghost'} btn-lg" type="button" data-action="toggle-interest" data-id="${esc(ev.id)}" aria-pressed="${interested}">${icon(interested ? 'star-fill' : 'star')} ${interested ? 'Interested' : 'Mark interested'}</button>
          <button class="btn ${reminded ? 'btn-primary' : 'btn-hero-ghost'} btn-lg" type="button" data-action="toggle-reminder" data-id="${esc(ev.id)}" aria-pressed="${reminded}">${icon(reminded ? 'check' : 'bell')} ${reminded ? 'Reminder on' : 'Remind me'}</button>` : `<span class="status-chip status-event-past">${icon('check')} This event has finished</span>`}
          ${eventGames[0] ? `<button class="btn btn-hero-ghost btn-lg" type="button" data-action="play-game" data-id="${esc(eventGames[0].id)}">${icon('play')} Try ${esc(eventGames[0].title)} (demo launcher)</button>` : ''}
          <button class="btn btn-hero-ghost btn-lg" type="button" data-action="share-page">${icon('share')} Share</button>
        </div>
      </div>
    </section>

    <div class="event-layout">
      <div class="event-main">
        <section class="panel group-panel">
          <h2>${icon('info')} About this event</h2>
          <p class="profile-about">${esc(ev.description)}</p>
          <div class="chip-row"><span class="chip chip-static">${icon('sparkles')} ${esc(ev.category)}</span><span class="chip chip-static">${icon('gamepad')} ${eventGames.length} featured games</span><span class="chip chip-static">${icon('users')} Open to everyone</span><span class="chip chip-static">${icon('globe')} Cross-platform</span></div>
        </section>

        <section class="panel group-panel">
          <div class="panel-title-row"><h2>${icon('clock')} Schedule</h2><span class="demo-tag">Demo schedule · UTC</span></div>
          <ol class="schedule-list">
            ${ev.schedule.map((item) => `<li><span class="schedule-time">${esc(item.time)}</span><span class="schedule-dot" aria-hidden="true"></span><div class="schedule-copy"><strong>${esc(item.title)}</strong><p>${esc(item.desc)}</p></div></li>`).join('')}
          </ol>
        </section>

        <section class="panel group-panel">
          <div class="panel-title-row"><h2>${icon('gamepad')} Games in this event</h2><span class="see-all">${eventGames.length} featured</span></div>
          ${eventGames.length ? `<div class="game-grid game-grid--event">${eventGames.map((g) => gameCard(g, state)).join('')}</div>` : `<div class="mini-empty">${icon('gamepad')} <span>No games are attached to this event.</span></div>`}
        </section>

        <section class="panel group-panel">
          <h2>${icon('shield')} Event guidelines</h2>
          <ul class="rule-list">${ev.rules.map((r) => `<li>${icon('check')} <span>${esc(r)}</span></li>`).join('')}</ul>
        </section>
      </div>

      <aside class="event-side">
        <section class="panel party-side-panel">
          <h3>${icon('calendar')} Event details</h3>
          <dl class="detail-list">
            <div><dt>When</dt><dd>${icon('calendar')} ${esc(ev.timeLabel)}</dd></div>
            <div><dt>Status</dt><dd>${icon('sparkles')} ${esc(eventStatusLabel(ev.status))}</dd></div>
            <div><dt>Category</dt><dd>${icon('tag')} ${esc(ev.category)}</dd></div>
            <div><dt>Interested</dt><dd>${icon('users')} ${fmtInt(ev.interestedCount)} people (demo)</dd></div>
          </dl>
          ${!past ? `<div class="event-reminder-box">${reminded ? `${icon('check')} Reminder saved on this device (demo).` : `${icon('bell')} Turn on “Remind me” to save this event here. Push and email delivery are not connected yet.`}</div>` : ''}
        </section>

        <section class="panel party-side-panel">
          <h3>${icon('user')} Hosted by</h3>
          <div class="host-card">
            ${avatarHTML(host, 'lg')}
            <div><strong>${esc(host.name)} ${verifiedMark(host)}</strong><small>@${esc(host.handle)} · ${ev.hostLabel || 'Event host'}</small></div>
          </div>
          ${host.url ? `<a class="btn btn-ghost btn-sm btn-wide" href="${host.url}">View creator profile ${icon('arrow-right')}</a>` : ''}
        </section>

        <section class="panel party-side-panel">
          <h3>${icon('users')} Who is going <span class="section-count">${fmtInt(ev.interestedCount)}</span></h3>
          <div class="attendee-list">
            ${attendees.map((p) => `<a class="attendee-chip" href="${p.url || '#/community'}">${avatarHTML(p, 'sm', { status: false })}<span>${esc(p.name)}</span></a>`).join('')}
            ${moreCount > 0 ? `<span class="attendee-more">+${compact(moreCount)} more interested (demo)</span>` : ''}
          </div>
          <p class="section-fineprint">${icon('info')} Attendees and interested counts are demonstration data. A live event needs real RSVP and lobby services.</p>
        </section>

        <div class="side-links">
          <button class="text-link-btn" type="button" data-action="open-report" data-context="event: ${esc(ev.title)}">${icon('flag')} Report this event</button>
          <button class="text-link-btn" type="button" data-action="open-info" data-topic="safety">${icon('shield')} Safety guidelines</button>
        </div>
      </aside>
    </div>
  </div>`;
  return { title: ev.title, html };
}

/* ------------------------------------------------------------------ Notifications */

export function notificationsView(ctx) {
  const state = ctx.state;
  const unread = state.notifications.filter((n) => !n.read);
  const activeTab = ctx.query.tab === 'unread' ? 'unread' : 'all';
  const rowsAll = state.notifications.map((n) => notificationRowHTML(n, state)).join('');
  const html = `
  <div class="page page--notifications">
    ${pageHead({
    eyebrow: 'NOTIFICATIONS',
    title: 'Stay in the loop.',
    desc: 'Invites, friend requests, creator updates and event reminders in one feed. Notifications here are demo entries stored in this browser.',
    actions: `<button class="btn btn-primary" type="button" data-action="mark-all-read" ${unread.length ? '' : 'disabled'}>${icon('check')} Mark all as read</button>`,
  })}
    <div class="stat-pills">
      <span class="stat-pill">${icon('bell')} <strong>${unread.length}</strong> unread</span>
      <span class="stat-pill">${icon('mail')} <strong>${state.notifications.length}</strong> total notifications</span>
      ${demoTag('Local demo feed')}
    </div>
    <div data-tab-scope>
      <div class="tabs" role="tablist" aria-label="Notification filters" data-tabs="notifs">
        <button class="tab${activeTab === 'all' ? ' is-active' : ''}" type="button" role="tab" id="ntab-all" aria-selected="${activeTab === 'all'}" aria-controls="npanel-all" data-tab="all" tabindex="${activeTab === 'all' ? '0' : '-1'}">All <span class="tab-count">${state.notifications.length}</span></button>
        <button class="tab${activeTab === 'unread' ? ' is-active' : ''}" type="button" role="tab" id="ntab-unread" aria-selected="${activeTab === 'unread'}" aria-controls="npanel-unread" data-tab="unread" tabindex="${activeTab === 'unread' ? '0' : '-1'}">Unread <span class="tab-count">${unread.length}</span></button>
      </div>
      <div class="tab-panels">
        <div class="tab-panel" id="npanel-all" role="tabpanel" aria-labelledby="ntab-all" data-panel="all" data-panels="notifs" ${activeTab === 'all' ? '' : 'hidden'}>
          <div class="notification-list panel panel--flat">${rowsAll}</div>
        </div>
        <div class="tab-panel" id="npanel-unread" role="tabpanel" aria-labelledby="ntab-unread" data-panel="unread" data-panels="notifs" ${activeTab === 'unread' ? '' : 'hidden'}>
          ${unread.length ? `<div class="notification-list panel panel--flat">${unread.map((n) => notificationRowHTML(n, state)).join('')}</div>` : emptyState({ iconName: 'check', title: 'You are all caught up', desc: 'No unread notifications. New demo invites and updates will appear here when actions add them.', actions: '<a class="btn btn-primary" href="#/community">Open Community</a>' })}
        </div>
      </div>
    </div>
    <div class="inline-note">${icon('info')}<div><strong>Demo notification feed.</strong> Clicking a notification marks it read and follows its link. Live push, email and in-app delivery need a notification service.</div></div>
  </div>`;
  return { title: 'Notifications', html };
}

/* ------------------------------------------------------------------ Messages */

function bubbleRow(msg, state, otherPerson) {
  const mine = msg.from === 'me';
  const person = mine ? null : (msg.from === otherPerson.id ? otherPerson : getPerson(msg.from, state));
  return `<div class="bubble-row${mine ? ' is-me' : ''}">
    ${mine ? '' : avatarHTML(person, 'xs')}
    <div class="bubble"><p>${esc(msg.text)}</p><span>${esc(timeShort(msg.at))} · demo</span></div>
  </div>`;
}

export function messagesView(ctx) {
  const state = ctx.state;
  const requested = ctx.params.userId || '';
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches;

  if (requested) {
    if (!USER_MAP[requested] && requested !== 'me') {
      return {
        title: 'Player not found',
        html: `<div class="page">${emptyState({
          heading: 'h1', iconName: 'message', title: 'Conversation not found',
          desc: `There is no demo player with the id “${esc(requested)}”, so there is no conversation to open.`,
          actions: '<a class="btn btn-primary" href="#/messages">Back to messages</a><a class="btn btn-ghost" href="#/friends">Open Friends</a>',
        })}</div>`,
      };
    }
    if (requested === 'me' || !state.friends.includes(requested)) {
      const other = requested !== 'me' ? getPerson(requested, state) : null;
      return {
        title: 'Messages',
        html: `<div class="page">${emptyState({
          heading: 'h1', iconName: 'shield', title: 'Messages are friends-only',
          desc: other ? `For safety, new accounts can only message accepted friends. Add ${esc(other.name)} as a friend first to start chatting.` : 'You cannot start a conversation with yourself.',
          actions: other ? `<a class="btn btn-primary" href="#/profile/${esc(other.id)}">Open ${esc(other.name)}'s profile</a><a class="btn btn-ghost" href="#/friends">Open Friends</a>` : '<a class="btn btn-primary" href="#/messages">Back to messages</a>',
        })}</div>`,
      };
    }
  }

  const friendIds = state.friends.filter((id) => getPerson(id, state));
  const convIds = Array.from(new Set([...friendIds, ...Object.keys(state.threads).filter((id) => getPerson(id, state))]));
  const lastAt = (id) => {
    const msgs = (state.threads[id] && state.threads[id].messages) || [];
    return msgs.length ? new Date(msgs[msgs.length - 1].at).getTime() : 0;
  };
  convIds.sort((a, b) => lastAt(b) - lastAt(a));
  let activeId = requested || '';
  if (!activeId && convIds.length && !isMobile) activeId = convIds[0];

  if (activeId && state.threads[activeId] && state.threads[activeId].unread) {
    store.update((draft) => { if (draft.threads[activeId]) draft.threads[activeId].unread = 0; }, { silent: true });
  }
  const activePerson = activeId ? getPerson(activeId, state) : null;
  const activeThread = activeId ? (state.threads[activeId] || { unread: 0, messages: [] }) : null;
  const activeMessages = activeThread ? activeThread.messages : [];

  const convListHTML = convIds.map((id) => {
    const p = getPerson(id, state);
    const th = state.threads[id];
    const msgs = (th && th.messages) || [];
    const last = msgs[msgs.length - 1];
    const unread = id === activeId ? 0 : ((th && th.unread) || 0);
    const preview = last ? `${last.from === 'me' ? 'You: ' : ''}${last.text}` : 'No messages yet — say hello!';
    return `<a class="conv-item${id === activeId ? ' is-active' : ''}" href="#/messages/${esc(id)}" data-conv data-name="${esc((p.name + ' ' + p.handle).toLowerCase())}" ${id === activeId ? 'aria-current="page"' : ''}>
      ${avatarHTML(p, 'md', { status: true })}
      <span class="conv-main">
        <span class="conv-top"><strong>${esc(p.name)}</strong><small>${last ? esc(timeAgo(last.at)) : 'New'}</small></span>
        <span class="conv-bottom"><span class="conv-preview">${esc(preview)}</span>${unread ? `<span class="count-badge count-badge--inline">${unread}</span>` : ''}</span>
      </span>
    </a>`;
  }).join('');

  const chatHTML = activePerson && activeThread
    ? `
      <div class="chat-head">
        <a class="icon-btn chat-back" href="#/messages" aria-label="Back to conversations">${icon('arrow-left')}</a>
        <a class="chat-person" href="#/profile/${esc(activePerson.id)}">${avatarHTML(activePerson, 'md', { status: true })}<span><strong>${esc(activePerson.name)}</strong><small>${esc(activePerson.online ? activePerson.presence : `Offline · last seen ${activePerson.lastSeen || 'recently'}`)}</small></span></a>
        <div class="chat-head-actions">
          <a class="btn btn-ghost btn-sm" href="#/profile/${esc(activePerson.id)}">${icon('user')} Profile</a>
          <button class="icon-btn" type="button" data-action="invite-party" data-id="${esc(activePerson.id)}" aria-label="Invite ${esc(activePerson.name)} to your party" title="Invite to party">${icon('plus')}</button>
        </div>
      </div>
      <div class="chat-safety">${icon('shield')} <span>Demo chat. Messages are saved in this browser only. Never share personal information with someone you do not know.</span></div>
      <div class="chat-log" id="chat-log" role="log" aria-label="Messages with ${esc(activePerson.name)}" aria-live="polite">
        ${activeMessages.length
    ? activeMessages.map((m) => bubbleRow(m, state, activePerson)).join('')
    : `<div class="chat-empty">${icon('message')}<strong>Say hello to ${esc(activePerson.name)}</strong><p>No messages in this conversation yet. Your demo messages stay in this browser.</p></div>`}
      </div>
      <form class="chat-form" id="chat-form" autocomplete="off">
        <label class="sr-only" for="chat-input">Message ${esc(activePerson.name)}</label>
        <input class="input" id="chat-input" type="text" maxlength="500" placeholder="Message ${esc(activePerson.name)}…" data-focus-key="chat-input">
        <button class="btn btn-primary btn-icon" type="submit" aria-label="Send message">${icon('send')}</button>
      </form>
      <p class="chat-note">${icon('shield')} Only accepted friends can message you by default. Change this in <a href="#/settings">Settings → Privacy &amp; safety</a>. Live chat needs realtime messaging and moderation.</p>`
    : `
      <div class="chat-placeholder">
        <span class="empty-icon">${icon('message')}</span>
        <h2>${convIds.length ? 'Choose a conversation' : 'No conversations yet'}</h2>
        <p>${convIds.length ? 'Pick a friend on the left to read your demo chat, or start a new conversation.' : 'Add a friend, then start a conversation. Messages in this preview stay in your browser.'}</p>
        <div class="empty-actions">${convIds.length ? `<button class="btn btn-primary" type="button" data-action="open-new-message">${icon('plus')} New message</button>` : `<a class="btn btn-primary" href="#/friends">${icon('users')} Open Friends</a>`}</div>
      </div>`;

  const html = `
  <div class="page page--messages">
    <div class="messages-layout${activeId ? ' has-thread' : ''}">
      <aside class="conv-panel panel panel--flat" aria-label="Conversations">
        <div class="conv-head">
          <div><p class="eyebrow">MESSAGES</p><h1>Inbox <span class="demo-tag">Demo</span></h1></div>
          <button class="btn btn-primary btn-sm" type="button" data-action="open-new-message">${icon('plus')} New</button>
        </div>
        <div class="friends-filter conv-search"><span>${icon('search')}</span><input class="input input-sm" id="conv-search" type="search" placeholder="Search conversations…" aria-label="Search conversations" autocomplete="off"></div>
        <div class="conv-list" id="conv-list">
          ${convListHTML || `<div class="mini-empty">${icon('message')} <span>No conversations yet. Start one with a friend.</span></div>`}
          <div class="mini-empty" id="conv-no-results" hidden>${icon('search')} <span>No conversations match that search.</span></div>
        </div>
        <p class="chat-note conv-note">${icon('shield')} Demo inbox · saved locally. Live messaging needs a realtime backend with safety controls.</p>
      </aside>
      <section class="chat-panel panel panel--flat${activeId ? '' : ' chat-panel--empty'}" aria-label="${activePerson ? `Conversation with ${esc(activePerson.name)}` : 'Conversation'}">
        ${chatHTML}
      </section>
    </div>
  </div>`;

  return {
    title: activePerson ? `Chat with ${activePerson.name}` : 'Messages', html,
    mount(root) {
      const log = root.querySelector('#chat-log');
      if (log) log.scrollTop = log.scrollHeight;
      const search = root.querySelector('#conv-search');
      if (search) {
        search.addEventListener('input', () => {
          const q = search.value.trim().toLowerCase();
          let shown = 0;
          root.querySelectorAll('[data-conv]').forEach((item) => {
            const on = !q || item.dataset.name.includes(q);
            item.hidden = !on;
            if (on) shown += 1;
          });
          const none = root.querySelector('#conv-no-results');
          if (none) none.hidden = shown > 0 || !q;
        });
      }
      const form = root.querySelector('#chat-form');
      if (form && activeId) {
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const input = form.querySelector('#chat-input');
          const text = input.value.trim();
          if (!text) { input.focus(); return; }
          store.update((draft) => {
            if (!draft.threads[activeId]) draft.threads[activeId] = { unread: 0, messages: [] };
            draft.threads[activeId].unread = 0;
            draft.threads[activeId].messages.push({ id: uid('m'), from: 'me', text: text.slice(0, 500), at: new Date().toISOString() });
          });
          refresh({ scroll: false, preserveFocus: true });
        });
      }
    },
  };
}
