// FlipPlayd — player profiles, Player Journey and creator profiles.

import {
  icon, esc, getUser, getCreator, getPerson, getGame, avatarHTML, gameCard, gameGrid, sectionHead, emptyState, demoTag,
  compact, fmtInt, fmtDate, timeAgo, getPerson as personById,
} from '../ui.js';
import { GAMES, GAME_MAP, GENRE_MAP, HIDDEN_GEM_IDS, ORIGINAL_IDS } from '../data/games.js';
import { ACHIEVEMENTS, CREATORS, USERS } from '../data/social.js';
import { store, clearRecent, getRecent } from '../store.js';
import { toast } from '../toast.js';
import { refresh } from '../router.js';
import { readProfileName, saveProfileName, PROFILE_NAME_MAX } from './profile-name.js';
import { creatorCardHTML, verifiedMark, projectCardHTML, creatorName } from '../components.js';
import { ratedSectionHTML } from './game-rating.js';
import { reviewedSectionHTML } from './game-review.js';
import { profileAchievementsHTML } from './profile-achievements.js';
import { badgeShowcaseHTML } from './badge-showcase.js';
import { profileStatsHTML } from './profile-stats.js';
import { activityFeedHTML } from './profile-activity.js';
import { readSavedData } from './saved.js';
import { activeFrameId, frameClass } from './shop.js';
import { mountProfileExtras } from './profile-extras.js';
import { readPlays } from './home-most-played.js';
import { pinnedRowHTML } from './pinned-games.js';
import {
  badgeShelfHTML, favoriteGamesRowHTML, copyLinkButtonHTML, mountCopyProfileLink,
} from './profile-upgrade.js';

function journeyAchievements(user, state, isMe) {
  if (isMe) {
    const libraryGames = state.library.map((e) => GAME_MAP[e.gameId]).filter(Boolean);
    const gemIds = new Set([...libraryGames.filter((g) => g.hiddenGem).map((g) => g.id), ...state.favorites.filter((id) => GAME_MAP[id] && GAME_MAP[id].hiddenGem)]);
    return [
      { pct: libraryGames.length > 0 ? 100 : 0, note: `${libraryGames.length} of 1 experience opened` },
      { pct: Math.min(100, Math.round((state.friends.length / 3) * 100)), note: `${state.friends.length} of 3 friends added` },
      { pct: Math.min(100, Math.round((gemIds.size / 3) * 100)), note: `${gemIds.size} of 3 Hidden Gems tried` },
      { pct: state.party ? 100 : 0, note: state.party ? 'You are in a party' : 'No party yet' },
      { pct: state.outfits.length >= 2 ? 100 : (state.outfits.length ? 50 : 0), note: `${state.outfits.length} of 2 outfits saved` },
    ];
  }
  const base = [{ pct: 100, note: 'Has opened experiences' }, { pct: 100, note: 'Friends added' }, { pct: 80, note: 'Trying Hidden Gems' }, { pct: 100, note: 'In a party' }, { pct: 55, note: 'Saving outfits' }];
  const rotate = (user.id.charCodeAt(1) || 0) % 3;
  return base.map((b, i) => ({ ...b, pct: Math.max(20, Math.min(100, b.pct - ((i + rotate) % 2 ? 20 : 0))) }));
}

/* Saved play count for a game (0 when it was never played). */
function entryPlays(gameId) {
  const plays = readPlays ? readPlays() : {};
  const n = Number(plays[gameId]) || 0;
  return n;
}

function playerStats(user, state, isMe) {
  const friendCount = isMe ? state.friends.length : 4 + ((user.level || 1) % 4);
  const favCount = isMe ? state.favorites.length : (user.favoriteGames ? user.favoriteGames.length : 0);
  const played = isMe ? Object.values(readPlays ? readPlays() : {}).reduce((sum, n) => sum + (Number(n) || 0), 0) : 9 + ((user.level || 1) % 8);
  return { friendCount, favCount, played };
}

function demoRecentActivity(isMe, user, state) {
  if (isMe) {
    const list = [];
    state.library.slice().sort((a, b) => new Date(b.lastPlayed) - new Date(a.lastPlayed)).slice(0, 4).forEach((entry, i) => {
      const g = GAME_MAP[entry.gameId];
      if (g) list.push({ icon: 'play', text: `Opened ${esc(g.title)} in the game launcher`, meta: `${timeAgo(entry.lastPlayed)} · saved in this browser`, color: '#b9ff4b' });
    });
    if (state.reviews && typeof state.reviews === 'object') Object.entries(state.reviews).slice(0, 2).forEach(([gid, review]) => {
      const g = GAME_MAP[gid];
      const rating = review && Number.isFinite(Number(review.rating)) && Number(review.rating) > 0 ? `${review.rating} star${review.rating > 1 ? 's' : ''}` : 'a written review';
      if (g && review && typeof review === 'object') list.push({ icon: 'star', text: `Reviewed ${g.title} with ${rating}`, meta: `${timeAgo(review.at)} · review saved in this browser`, color: '#ffb84d' });
    });
    if (!list.length) return [];
    return list.slice(0, 5);
  }
  const fav = (user.favoriteGames || [])[0];
  const gameA = GAME_MAP[fav];
  return [
    { icon: 'play', text: gameA ? `Played ${gameA.title}` : 'Played a favorite experience', meta: `${user.online ? 'Today' : user.lastSeen || 'Recently'} · saved activity`, color: '#b9ff4b' },
    { icon: 'users', text: 'Joined a party with friends', meta: 'Yesterday · saved activity', color: '#7c6cff' },
    { icon: 'star', text: 'Left a helpful review', meta: '3 days ago · saved activity', color: '#ffb84d' },
    { icon: 'sparkles', text: 'Added a new hidden gem to favorites', meta: '5 days ago · saved activity', color: '#2fd8ff' },
  ];
}

function journeyTimeline(isMe, user, state) {
  if (isMe) {
    return state.library
      .filter((e) => GAME_MAP[e.gameId])
      .slice().sort((a, b) => new Date(b.lastPlayed) - new Date(a.lastPlayed))
      .map((entry) => ({ game: GAME_MAP[entry.gameId], progress: entry.progress, when: timeAgo(entry.lastPlayed) }));
  }
  return (user.favoriteGames || []).slice(0, 4).map((gid, i) => GAME_MAP[gid] ? { game: GAME_MAP[gid], progress: Math.max(18, 92 - i * 19), when: i === 0 ? 'Today' : `${i + 1} days ago` } : null).filter(Boolean);
}

function activityListHTML(items) {
  if (!items.length) return `<div class="mini-empty">${icon('clock')} <span>No activity yet. Open a game with the play launcher and it will show up here.</span></div>`;
  return `<ul class="activity-list">${items.map((item) => `<li><span class="activity-icon" style="--ac:${esc(item.color)}">${icon(item.icon)}</span><div><strong>${esc(item.text)}</strong><small>${esc(item.meta)}</small></div></li>`).join('')}</ul>`;
}

export function profileView(ctx) {
  const state = ctx.state;
  const id = ctx.params.id || 'me';
  const isMe = id === 'me';
  let user = getUser(id, state);
  if (!user && USERS.some((u) => u.handle === id)) {
    const found = USERS.find((u) => u.handle === id);
    user = getUser(found.id, state);
    return { title: 'Profile', html: `<div class="page">${emptyState({ heading: 'h1', iconName: 'user', title: `Did you mean @${esc(id)}?`, desc: `Player handles are shown as profile links in this preview. Open ${found.name}'s profile using the link below.`, actions: `<a class="btn btn-primary" href="#/profile/${esc(found.id)}">Open ${esc(found.name)}'s profile</a>` })}</div>` };
  }
  if (!user) {
    return {
      title: 'Player not found',
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'user', title: 'We could not find that player',
        desc: `There is no profile for “${esc(id)}”. Try checking your friends list or returning home.`,
        actions: '<a class="btn btn-primary" href="#/friends">Open Friends</a><a class="btn btn-ghost" href="#/home">Back to Home</a>',
      })}</div>`,
    };
  }
  if (!isMe && state.blocked.includes(id)) {
    return {
      title: user.name,
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'shield', title: `${esc(user.name)} is blocked`,
        desc: 'You blocked this player on this device. Unblock them to see their profile and allow friend requests again.',
        actions: `<button class="btn btn-primary" type="button" data-action="unblock-user" data-id="${esc(id)}">Unblock player</button><a class="btn btn-ghost" href="#/settings">Open Settings</a>`,
      })}</div>`,
    };
  }

  const accent = user.accent || '#7c6cff';
  const friend = !isMe && state.friends.includes(id);
  const incoming = !isMe ? state.requests.find((r) => r.userId === id && r.direction === 'incoming') : null;
  const outgoing = !isMe ? state.requests.find((r) => r.userId === id && r.direction === 'outgoing') : null;
  const inParty = !isMe && state.party && state.party.memberIds.includes(id);
  const invited = !isMe && state.party && state.party.invitedIds.includes(id);
  const stats = playerStats(user, state, isMe);
  const achievements = journeyAchievements(user, state, isMe);
  const earnedCount = achievements.filter((a) => a.pct >= 100).length;
  const xpEarned = ACHIEVEMENTS.reduce((sum, ach, i) => sum + (achievements[i].pct >= 100 ? ach.xp : 0), 0);
  const xpPct = Math.min(100, Math.round((earnedCount / ACHIEVEMENTS.length) * 100));
  const playsMap = readPlays() || {};
  const playsTotal = Object.values(playsMap).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const engaged = state.library.filter((e) => GAME_MAP[e.gameId]).length;
  const onlineState = isMe ? (state.settings.showOnline ? true : null) : user.online;
  const presenceText = isMe
    ? (state.settings.showOnline ? 'Online · FlipPlayd player' : 'Online status hidden by your privacy settings')
    : user.presence;
  const favoriteIds = isMe ? state.favorites : (user.favoriteGames || []);
  const favoriteGames = favoriteIds.map((gid) => GAME_MAP[gid]).filter(Boolean);
  const activity = demoRecentActivity(isMe, user, state);
  const timeline = journeyTimeline(isMe, user, state);
  const recentGames = isMe ? getRecent().map((gid) => GAME_MAP[gid]).filter(Boolean) : [];
  const favGenre = isMe && state.profile && typeof state.profile.favoriteGenre === 'string' ? GENRE_MAP[state.profile.favoriteGenre] : null;
  const myFriendsList = isMe ? state.friends.map((fid) => getPerson(fid, state)).filter(Boolean) : USERS.filter((u) => u.id !== id).slice(0, 4).map((u) => getPerson(u.id, state));

  const profileShareUrl = `${window.location.origin}${window.location.pathname}#/profile/me`;
  const frameId = isMe ? activeFrameId(readSavedData() || state) : '';
  const friendPeople = isMe ? state.friends.map((fid) => getPerson(fid, state)).filter(Boolean) : [];
  let actionsHTML = '';
  if (isMe) {
    actionsHTML = `
      <button class="btn btn-primary" type="button" data-action="open-profile-edit">${icon('edit')} Edit profile</button>
      <a class="btn btn-ghost" href="#/friends">${icon('users')} Friends</a>
      <a class="btn btn-ghost" href="#/reviews">${icon('message')} My reviews</a>
      <a class="btn btn-ghost" href="#/challenges">${icon('trophy')} Weekly challenges</a>
      <a class="btn btn-ghost" href="#/requests">${icon('send')} Request a game</a>
      <a class="btn btn-ghost" href="#/play-later">${icon('bookmark')} Play later</a>
      <a class="btn btn-ghost" href="#/avatar">${icon('user')} Avatar editor</a>
      <a class="btn btn-ghost" href="#/creators/me">${icon('sparkles')} Creator profile</a>
      <button class="btn btn-ghost" type="button" data-share-profile data-profile-url="${esc(profileShareUrl)}">${icon('share')} Share profile</button>
      ${copyLinkButtonHTML()}
      <a class="btn btn-ghost" href="#/shop" data-shop-link>${icon('gift')} Badge shop</a>
      <button class="btn btn-ghost" type="button" data-action="download-profile-card" title="Save a 1200 x 630 PNG card with your name, badges, plays and top genre">${icon('download')} Download profile card</button>
      <button class="btn btn-ghost" type="button" data-progress-save>${icon('copy')} Save progress</button>
      <button class="btn btn-ghost" type="button" data-progress-load>${icon('upload')} Load progress</button>
      <button class="btn btn-ghost" type="button" id="profile-clear-history" data-clear-history${getRecent().length ? '' : ' disabled aria-disabled="true"'} title="${getRecent().length ? 'Clear your Recently played list. Favorites stay saved.' : 'No play history yet.'}">${icon('trash')} Clear history</button>`;
  } else if (friend) {
    actionsHTML = `
      <a class="btn btn-primary" href="#/messages/${esc(id)}">${icon('message')} Message</a>
      ${inParty
    ? `<span class="btn btn-ghost is-static">${icon('check')} In your party</span>`
    : (invited
      ? `<button class="btn btn-ghost" type="button" data-action="cancel-party-invite" data-id="${esc(id)}">${icon('clock')} Invite sent · cancel</button>`
      : `<button class="btn btn-ghost" type="button" data-action="invite-party" data-id="${esc(id)}">${icon('plus')} Invite to party</button>`)}`;
  } else if (incoming) {
    actionsHTML = `
      <button class="btn btn-primary" type="button" data-action="accept-request" data-id="${esc(incoming.id)}">${icon('user-check')} Accept friend request</button>
      <button class="btn btn-ghost" type="button" data-action="decline-request" data-id="${esc(incoming.id)}">${icon('x')} Decline</button>`;
  } else if (outgoing) {
    actionsHTML = `
      <button class="btn btn-ghost" type="button" data-action="cancel-request" data-id="${esc(outgoing.id)}">${icon('clock')} Request sent · cancel</button>`;
  } else {
    actionsHTML = `<button class="btn btn-primary" type="button" data-action="add-friend" data-id="${esc(id)}">${icon('user-plus')} Add friend</button>`;
  }
  const safetyActions = !isMe ? `
    <div class="profile-safety-row">
      ${friend ? `<button class="text-link-btn text-link-btn--danger" type="button" data-action="remove-friend" data-id="${esc(id)}">${icon('user-x')} Remove friend</button>` : ''}
      <button class="text-link-btn" type="button" data-action="open-report" data-context="profile: ${esc(user.name)}">${icon('flag')} Report</button>
      <button class="text-link-btn text-link-btn--danger" type="button" data-action="block-user" data-id="${esc(id)}">${icon('shield')} Block</button>
    </div>` : '';

  const html = `
  <div class="page page--profile" style="--profile-accent:${esc(accent)}">
    <section class="profile-header">
      <div class="profile-banner" style="--pa:${esc(accent)}" aria-hidden="true">
        <span class="profile-banner-grid"></span>
        <span class="profile-banner-orb profile-banner-orb--a"></span>
        <span class="profile-banner-orb profile-banner-orb--b"></span>
      </div>
      <div class="profile-head-body">
        <div class="profile-avatar-wrap">
          <span class="profile-avatar-frame${frameId ? ` is-framed ${frameClass(frameId)}` : ''}" data-profile-frame="${esc(frameId)}">${avatarHTML(user, 'xxl', { className: 'profile-avatar' })}</span>
          ${onlineState === true ? '<span class="profile-online-pill"><i class="dot dot-online"></i> Online</span>' : (onlineState === false ? '<span class="profile-online-pill is-offline">Offline</span>' : '<span class="profile-online-pill is-hidden">Status hidden</span>')}
        </div>
        <div class="profile-head-main">
          <div class="profile-name-row">
            <div>
              <p class="eyebrow">${isMe ? 'YOUR PROFILE' : 'PLAYER'}</p>
              <h1 data-profile-name>${esc(user.name)} ${user.level >= 20 ? `<span class="verified" title="Experienced player">${icon('check')}</span>` : ''}</h1>
              ${isMe ? `<div class="pn-row">
                <button class="btn btn-ghost btn-sm pn-edit" type="button" data-profile-name-edit>${icon('edit')} Edit</button>
                <form class="pn-form" data-profile-name-form novalidate autocomplete="off" hidden>
                  <label class="sr-only" for="profile-name-input">Display name</label>
                  <input class="input input-sm pn-input" id="profile-name-input" type="text" maxlength="${PROFILE_NAME_MAX}" value="${esc(user.name)}" data-profile-name-input>
                  <button class="btn btn-primary btn-sm" type="submit">${icon('check')} Save</button>
                  <button class="btn btn-ghost btn-sm" type="button" data-profile-name-cancel>Cancel</button>
                </form>
              </div>` : ''}
              <p class="profile-handle">@${esc(user.handle)} · <span class="profile-presence">${esc(presenceText)}</span></p>
            </div>
            <div class="profile-head-actions">${actionsHTML}</div>
          </div>
          <p class="profile-bio">${esc(isMe && state.user.status ? state.user.status : '')} ${esc(user.bio || 'This player has not written a bio yet.')}</p>
          ${favGenre ? `<p class="profile-fav-genre" data-profile-fav-genre="${esc(favGenre.slug)}">${icon(favGenre.icon || 'heart')} Favorite genre: <a class="genre-link" href="#/genre/${esc(favGenre.slug)}">${esc(favGenre.label)}</a></p>` : ''}
          <div class="profile-badges">
            ${(user.badges || []).map((b) => `<span class="badge badge-soft">${icon('sparkles')} ${esc(b)}</span>`).join('')}
            
          </div>
          ${safetyActions}
        </div>
      </div>
      ${isMe ? `<div class="profile-extras">
        <span class="profile-note" data-profile-note role="status" hidden></span>
        <div class="progress-box" data-progress-box hidden>
          <label for="profile-progress-input">Progress code</label>
          <textarea id="profile-progress-input" class="progress-input" data-progress-input rows="3" spellcheck="false" placeholder="Paste a progress code here, then press Load this code."></textarea>
          <div class="progress-box-row">
            <button class="btn btn-primary btn-sm" type="button" data-progress-apply>${icon('check')} Load this code</button>
            <button class="btn btn-ghost btn-sm" type="button" data-progress-close>Close</button>
            <span class="progress-note" data-progress-note role="status"></span>
          </div>
        </div>
      </div>` : ''}
      <div class="profile-stats">
        <div><span class="profile-stat-icon">${icon('zap')}</span><strong>${fmtInt(state.coins)} coins</strong><small>${playsTotal} ${playsTotal === 1 ? 'play' : 'plays'} saved in this browser</small></div>
        <div><span class="profile-stat-icon">${icon('users')}</span><strong>${stats.friendCount} friends</strong><small>Accepted connections</small></div>
        <div><span class="profile-stat-icon">${icon('heart')}</span><strong>${stats.favCount} favorites</strong><small>Saved experiences</small></div>
        <div><span class="profile-stat-icon">${icon('gamepad')}</span><strong>${stats.played} ${stats.played === 1 ? 'play' : 'plays'}</strong><small>${engaged} ${engaged === 1 ? 'game' : 'games'} in your library</small></div>
        <div><span class="profile-stat-icon">${icon('trophy')}</span><strong>${earnedCount} achievements</strong><small>Player Journey badges</small></div>
      </div>
    </section>
    ${isMe ? badgeShowcaseHTML(state) : ''}
    ${isMe ? profileStatsHTML() : ''}
    ${isMe ? pinnedRowHTML() : ''}
    ${isMe ? badgeShelfHTML(state) : ''}
    ${isMe ? favoriteGamesRowHTML(state.favorites) : ''}
    ${isMe ? profileAchievementsHTML(state) : ''}

    <div data-tab-scope>
      <div class="tabs" role="tablist" aria-label="Profile sections" data-tabs="profile">
        <button class="tab is-active" type="button" role="tab" id="ptab-overview" aria-selected="true" aria-controls="ppanel-overview" data-tab="overview" tabindex="0">${icon('user')} Overview</button>
        <button class="tab" type="button" role="tab" id="ptab-journey" aria-selected="false" aria-controls="ppanel-journey" data-tab="journey" tabindex="-1">${icon('compass')} Player Journey</button>
        <button class="tab" type="button" role="tab" id="ptab-friends" aria-selected="false" aria-controls="ppanel-friends" data-tab="friends" tabindex="-1">${icon('users')} Friends</button>
        <button class="tab" type="button" role="tab" id="ptab-creations" aria-selected="false" aria-controls="ppanel-creations" data-tab="creations" tabindex="-1">${icon('wand')} Creations</button>
      </div>
      <div class="tab-panels">
        <div class="tab-panel" id="ppanel-overview" role="tabpanel" aria-labelledby="ptab-overview" data-panel="overview" data-panels="profile">
          <div class="profile-grid">
            <section class="panel profile-panel">
              <h2>${icon('user')} About ${isMe ? 'you' : esc(user.name)}</h2>
              <p class="profile-about">${esc(user.bio || 'No bio yet.')}</p>
              <dl class="info-grid info-grid--compact">
                ${favGenre ? `<div><dt>Favorite genre</dt><dd>${icon(favGenre.icon || 'heart')} <a class="genre-link" href="#/genre/${esc(favGenre.slug)}">${esc(favGenre.label)}</a></dd></div>` : ''}
                <div><dt>Joined</dt><dd>${icon('calendar')} ${esc(fmtDate(user.joined))}</dd></div>
                <div><dt>Region</dt><dd>${icon('globe')} ${esc(isMe ? state.user.country : 'FlipPlayd preview')}</dd></div>
                <div><dt>Account type</dt><dd>${icon('shield-check')} ${isMe ? 'Player' : 'Player profile'}</dd></div>
                <div><dt>Visibility</dt><dd>${icon(onlineState === false ? 'eye-off' : 'eye')} ${onlineState === false ? 'Online status hidden' : 'Online status visible'}</dd></div>
              </dl>
              ${isMe ? `<div class="panel-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="open-profile-edit">${icon('edit')} Edit profile</button><a class="btn btn-ghost btn-sm" href="#/history" data-profile-history-link>${icon('clock')} Your history</a><a class="btn btn-ghost btn-sm" href="#/settings">${icon('settings')} Privacy settings</a></div>` : ''}
            </section>
            <section class="panel profile-panel">
              <div class="panel-title-row"><h2>${icon('heart')} Favorite experiences</h2><a class="see-all" href="#/favorites">${isMe ? 'Manage' : 'All favorites'} ${icon('arrow-right')}</a></div>
              ${favoriteGames.length
    ? `<div class="mini-games">${favoriteGames.slice(0, 4).map((g) => `<a class="mini-game" href="#/game/${esc(g.id)}"><span class="mini-game-art placeholder-art" aria-hidden="true"></span><span><strong>${esc(g.title)}</strong><small>${esc(g.genreLabel || 'Game')}</small></span></a>`).join('')}</div>`
    : `<div class="mini-empty">${icon('heart')} <span>No favorite experiences yet. Tap a heart on any game card.</span></div>`}
            </section>
            ${isMe ? `<section class="panel profile-panel" aria-labelledby="profile-recent-title">
              <div class="panel-title-row"><h2 id="profile-recent-title">${icon('clock')} Recently played</h2><a class="see-all" href="#/history">Your history ${icon('arrow-right')}</a></div>
              <div data-profile-recent>${recentGames.length
    ? `<div class="mini-games">${recentGames.map((g) => `<a class="mini-game" href="#/game/${esc(g.id)}"><span class="mini-game-art placeholder-art" aria-hidden="true"></span><span><strong>${esc(g.title)}</strong><small>${icon('gamepad')} ${esc(g.genreLabel || g.genre)}</small></span></a>`).join('')}</div>`
    : recentEmptyHTML('never')}</div>
              <p class="section-fineprint">${icon('info')} Clear history removes only this list. Your favorites stay saved.</p>
            </section>` : ''}
            ${isMe ? `<section class="panel profile-panel" data-profile-friends aria-labelledby="profile-friends-title">
              <div class="panel-title-row"><h2 id="profile-friends-title">${icon('users')} Friends</h2><a class="see-all" href="#/friends">Manage friends ${icon('arrow-right')}</a></div>
              ${friendPeople.length
    ? `<ul class="friend-handles">${friendPeople.map((p) => `<li class="friend-handle-row"><a class="friend-handle" href="#/profile/${esc(p.id)}" data-friend-handle="${esc(p.handle)}">${avatarHTML(p, 'sm')}<span><strong>@${esc(p.handle)}</strong><small>${esc(p.name)}</small></span></a></li>`).join('')}</ul>`
    : `<div class="mini-empty">${icon('users')} <span>No friends yet. Open a player profile and press Add friend.</span> <a class="nh-fav-empty-link nh-fav-empty-link--ghost" href="#/community">Find players ${icon('arrow-right')}</a></div>`}
              <p class="section-fineprint">${icon('info')} Friends are saved in this browser. Open a player profile to add or remove a friend.</p>
            </section>` : ''}
            ${isMe ? ratedSectionHTML() : ''}
            ${isMe ? reviewedSectionHTML() : ''}
            ${isMe ? activityFeedHTML() : `<section class="panel profile-panel">
              <h2>${icon('clock')} Recent activity</h2>
              ${activityListHTML(activity)}
              <p class="section-fineprint">${icon('info')} Activity is sample data. Privacy settings control what a live profile shares.</p>
            </section>`}
          </div>
        </div>

        <div class="tab-panel" id="ppanel-journey" role="tabpanel" aria-labelledby="ptab-journey" data-panel="journey" data-panels="profile" hidden>
          <section class="journey-head panel">
            <div class="journey-level"><span class="journey-level-badge">${icon('zap')}</span><div><p class="eyebrow">PLAYER JOURNEY</p><h2>Level ${user.level} · Explorer</h2><p>Track achievements and the experiences you have tried${isMe ? '. Progress is counted from what you do in this browser.' : ''}.</p></div></div>
            <div class="journey-xp">
              <div class="journey-xp-labels"><span>${earnedCount} of ${ACHIEVEMENTS.length} achievements</span><span>${Math.max(0, ACHIEVEMENTS.length - earnedCount)} to go</span></div>
              <div class="progress-bar progress-bar--lg" role="progressbar" aria-label="Level progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${xpPct}"><i style="width:${xpPct}%"></i></div>
              <small>${earnedCount} of ${ACHIEVEMENTS.length} achievements earned${earnedCount ? ` · ${fmtInt(xpEarned)} XP from badges` : ''}</small>
            </div>
          </section>
          <div class="profile-grid profile-grid--even">
            <section class="panel profile-panel">
              <h2>${icon('trophy')} Achievements</h2>
              <div class="achievement-list">
                ${ACHIEVEMENTS.map((ach, i) => {
    const a = achievements[i];
    const done = a.pct >= 100;
    return `<article class="achievement-card${done ? ' is-earned' : ''}">
                    <span class="achievement-icon">${icon(done ? 'check' : ach.icon)}</span>
                    <div class="achievement-copy"><strong>${esc(ach.name)} ${done ? '<span class="earned-tag">Earned</span>' : ''}</strong><small>${esc(ach.desc)} · +${ach.xp} XP</small><div class="progress-bar progress-bar--sm" role="progressbar" aria-label="${esc(ach.name)} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${a.pct}"><i style="width:${a.pct}%"></i></div><small class="achievement-note">${esc(a.note)}</small></div>
                    <span class="achievement-pct">${a.pct}%</span>
                  </article>`;
  }).join('')}
              </div>
            </section>
            <section class="panel profile-panel">
              <h2>${icon('compass')} Experiences on this journey</h2>
              ${timeline.length
    ? `<div class="journey-list">${timeline.map((item) => `<a class="journey-row" href="#/game/${esc(item.game.id)}"><img src="${esc(item.game.image)}" alt="" loading="lazy"><div><strong>${esc(item.game.title)}</strong><small>${esc(item.when)} · ${entryPlays(item.game.id)} ${entryPlays(item.game.id) === 1 ? 'play' : 'plays'}</small><div class="progress-bar progress-bar--sm"><i style="width:${item.progress}%"></i></div></div><span>${item.progress}%</span></a>`).join('')}</div>`
    : `<div class="mini-empty">${icon('compass')} <span>No experiences on this journey yet. Open a game from Discover to begin.</span></div>`}
              <div class="panel-actions"><a class="btn btn-primary btn-sm" href="#/discover">${icon('compass')} Find the next experience</a></div>
            </section>
          </div>
        </div>

        <div class="tab-panel" id="ppanel-friends" role="tabpanel" aria-labelledby="ptab-friends" data-panel="friends" data-panels="profile" hidden>
          <section class="panel profile-panel">
            <div class="panel-title-row"><h2>${icon('users')} ${isMe ? 'Your friends' : `${esc(user.name)}'s friends`}</h2><a class="see-all" href="#/friends">${isMe ? 'Manage friends' : 'Your friends'} ${icon('arrow-right')}</a></div>
            ${myFriendsList.length
    ? `<div class="people-grid">${myFriendsList.map((p) => `
              <article class="person-card">
                ${avatarHTML(p, 'lg', { status: true })}
                <div class="person-card-copy"><strong>${esc(p.name)}</strong><small>@${esc(p.handle)} · ${esc(p.online ? 'Online' : (p.lastSeen || 'Offline'))}</small></div>
                <div class="person-card-actions"><a class="btn btn-ghost btn-sm" href="#/profile/${esc(p.id)}">View profile</a>${isMe ? `<a class="btn btn-ghost btn-sm" href="#/messages/${esc(p.id)}" aria-label="Message ${esc(p.name)}">${icon('message')}</a>` : ''}</div>
              </article>`).join('')}</div>`
    : emptyState({ iconName: 'users', title: 'No friends yet', desc: 'Add friends to see them here and join parties together.', actions: '<a class="btn btn-primary" href="#/friends">Find friends</a>' })}
          </section>
        </div>

        <div class="tab-panel" id="ppanel-creations" role="tabpanel" aria-labelledby="ptab-creations" data-panel="creations" data-panels="profile" hidden>
          ${isMe
    ? `<section class="panel profile-panel">
              <div class="panel-title-row"><div><h2>${icon('wand')} Your creator workspace</h2><p class="panel-sub">Drafts and projects live in your creator workspace.</p></div><div class="panel-actions"><a class="btn btn-ghost btn-sm" href="#/creators/me">${icon('user')} View creator profile</a><a class="btn btn-primary btn-sm" href="#/creator">${icon('chart')} Creator Dashboard</a></div></div>
              <div class="project-grid">${state.projects.slice(0, 2).map((p) => projectCardHTML(p, state, { context: 'dashboard' })).join('')}</div>
              <div class="panel-actions"><a class="see-all" href="#/creator/projects">Manage all ${state.projects.length} projects ${icon('arrow-right')}</a></div>
            </section>`
    : emptyState({
      iconName: 'wand', title: 'No public creations yet',
      desc: `${esc(user.name)} is exploring FlipPlayd as a player. Their favorite worlds are on the Overview tab, and you can discover creators in the community.`,
      actions: '<a class="btn btn-primary" href="#/community">Explore creators</a>',
    })}
        </div>
      </div>
    </div>
  </div>`;
  return { title: `${user.name} (@${user.handle})`, html, mount: isMe ? mountOwnProfile : undefined };
}

/* Mount for your own profile: Clear history plus Share profile, Save progress and Load progress. */
function mountOwnProfile(root) {
  const clear = mountClearHistory(root);
  const extras = mountProfileExtras(root);
  const copyLink = mountCopyProfileLink(root);
  const nameEdit = mountProfileName(root);
  return () => {
    if (typeof clear === 'function') clear();
    if (typeof extras === 'function') extras();
    if (typeof copyLink === 'function') copyLink();
    if (typeof nameEdit === 'function') nameEdit();
  };
}

/* Small Edit button next to the profile heading: a text input and Save, stored as profile.name. */
function mountProfileName(root) {
  const btn = root.querySelector('[data-profile-name-edit]');
  const form = root.querySelector('[data-profile-name-form]');
  const input = root.querySelector('[data-profile-name-input]');
  const cancel = root.querySelector('[data-profile-name-cancel]');
  if (!btn || !form || !input) return undefined;
  const open = () => {
    form.hidden = false;
    btn.hidden = true;
    input.value = readProfileName(store.state);
    try { input.focus({ preventScroll: true }); input.select(); } catch (err) { /* ignore */ }
  };
  const close = () => { form.hidden = true; btn.hidden = false; };
  const onEdit = (event) => { event.preventDefault(); open(); };
  const onCancel = (event) => {
    event.preventDefault(); close();
    try { btn.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
  };
  const onSubmit = (event) => {
    event.preventDefault();
    const name = saveProfileName(input.value);
    if (!name) {
      toast('Type a display name first.', { type: 'error', icon: 'edit' });
      try { input.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      return;
    }
    toast(`Display name saved as “${name}”.`, { icon: 'check' });
    refresh({ preserveFocus: false });
  };
  btn.addEventListener('click', onEdit);
  if (cancel) cancel.addEventListener('click', onCancel);
  form.addEventListener('submit', onSubmit);
  return () => {
    btn.removeEventListener('click', onEdit);
    if (cancel) cancel.removeEventListener('click', onCancel);
    form.removeEventListener('submit', onSubmit);
  };
}

/* Friendly empty message for the Recently played list on your own profile. No page reload is needed. */
function recentEmptyHTML(mode = 'never') {
  return `<div class="mini-empty">${icon('clock')} <span>${mode === 'after' ? 'History cleared. Start a game and it shows up here again.' : 'No games played yet. Start a game and it shows up here.'}</span> <a class="nh-fav-empty-link nh-fav-empty-link--ghost" href="#/discover">Discover games ${icon('arrow-right')}</a></div>`;
}

/* "Clear history" on your own profile: a short confirm step, then the play history (not favorites) is cleared. */
function mountClearHistory(root) {
  const btn = root.querySelector('[data-clear-history]');
  if (!btn) return undefined;
  const scope = root.querySelector('.page--profile') || root;
  const label = btn.innerHTML;
  const title = btn.getAttribute('title');
  let step = 0;
  let timer = null;
  const reset = () => {
    step = 0;
    window.clearTimeout(timer);
    btn.classList.remove('is-confirming');
    btn.innerHTML = label;
    btn.setAttribute('aria-label', 'Clear history');
    btn.title = title;
  };
  const onCancel = (event) => { if (step && event.target !== btn) reset(); };
  const onClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!step) {
      step = 1;
      btn.classList.add('is-confirming');
      btn.innerHTML = `${icon('check')} Confirm clear`;
      btn.setAttribute('aria-label', 'Confirm: clear play history. Your favorites stay.');
      btn.title = 'Click again to clear history. Favorites stay saved.';
      timer = window.setTimeout(() => reset(), 6000);
      return;
    }
    reset();
    clearRecent();
    btn.disabled = true;
    btn.setAttribute('aria-disabled', 'true');
    btn.title = 'No play history yet.';
    const list = scope.querySelector('[data-profile-recent]');
    if (list) list.innerHTML = recentEmptyHTML('after');
    toast('Play history cleared. Your favorites are still saved.', { icon: 'trash' });
  };
  btn.addEventListener('click', onClick);
  document.addEventListener('click', onCancel, true);
  return () => {
    btn.removeEventListener('click', onClick);
    document.removeEventListener('click', onCancel, true);
    window.clearTimeout(timer);
  };
}

/* ------------------------------------------------------------------ Creator profile */

export function creatorProfileView(ctx) {
  const state = ctx.state;
  const id = ctx.params.id || 'me';
  const creator = getCreator(id, state);
  if (!creator) {
    return {
      title: 'Creator not found',
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'sparkles', title: 'We could not find that creator',
        desc: `There is no creator profile for “${esc(id)}”. Explore the community to discover featured creators.`,
        actions: '<a class="btn btn-primary" href="#/community">Community</a><a class="btn btn-ghost" href="#/home">Back to Home</a>',
      })}</div>`,
    };
  }
  const isMe = id === 'me';
  const games = GAMES.filter((g) => g.creatorId === id).slice().sort((a, b) => b.players - a.players);
  const following = state.follows.includes(id);
  const topGame = games[0];
  const avgRating = games.length ? (games.reduce((sum, g) => sum + (g.rating || 0), 0) / games.length) : 0;
    const projects = state.projects;
  const otherCreators = CREATORS.filter((c) => c.id !== id && c.featured).slice(0, 3);
  const cname = creatorName(creator);

  const actions = isMe
    ? `<a class="btn btn-primary" href="#/creator">${icon('chart')} Creator Dashboard</a><button class="btn btn-hero-ghost" type="button" data-action="share-page">${icon('share')} Share profile</button>`
    : `<button class="btn ${following ? 'btn-hero-ghost' : 'btn-primary'}" type="button" data-action="follow-creator" data-id="${esc(id)}" aria-pressed="${following}">${icon(following ? 'check' : 'plus')} ${following ? 'Following' : 'Follow creator'}</button><button class="btn btn-hero-ghost" type="button" data-action="share-page">${icon('share')} Share</button><button class="btn btn-hero-ghost" type="button" data-action="open-report" data-context="creator: ${esc(cname)}">${icon('flag')} Report</button>`;

  const html = `
  <div class="page page--creator-profile" style="--creator-accent:${esc(creator.accent)}">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/community">Community</a>${icon('chevron-right')}<span aria-current="page">${esc(cname)}</span></nav>
    <section class="creator-hero">
      <span class="creator-hero-bg placeholder-art" aria-hidden="true"></span>
      <span class="creator-hero-shade" aria-hidden="true"></span>
      <div class="creator-hero-inner">
        <div class="creator-hero-top">
          ${avatarHTML(creator, 'xxl', { className: 'creator-hero-avatar' })}
          <div class="creator-hero-copy">
            <div class="hero-flags">
              <span class="hero-flag">${icon('sparkles')} ${isMe ? 'Your creator profile' : 'FlipPlayd Creator'}</span>
              ${creator.verified ? '<span class="badge badge-new">Verified creator</span>' : '<span class="badge badge-original">Rising creator</span>'}
              
            </div>
            <h1>${esc(cname)} ${verifiedMark(creator)}</h1>
            <p class="creator-hero-handle">@${esc(creator.handle)}${creator.tagline ? ` · ${esc(creator.tagline)}` : ''}</p>
            ${creator.bio ? `<p class="creator-hero-bio">${esc(creator.bio)}</p>` : ''}
            <div class="creator-hero-badges">${(creator.badges || []).map((b) => `<span class="badge badge-soft">${icon('trophy')} ${esc(b)}</span>`).join('')}</div>
          </div>
        </div>
        <div class="creator-hero-actions">${actions}</div>
      </div>
    </section>

    <div class="creator-profile-stats">
      <div><span class="profile-stat-icon">${icon('users')}</span><strong>${fmtInt(creator.followers)}</strong><small>followers</small></div>
      <div><span class="profile-stat-icon">${icon('gamepad')}</span><strong>${isMe ? projects.filter((p) => p.status === 'published').length : games.length}</strong><small>${isMe ? 'published projects' : 'experiences'}</small></div>
      <div><span class="profile-stat-icon">${icon('star')}</span><strong>${games.length ? avgRating.toFixed(1) : '—'}</strong><small>average rating${games.length ? '' : ' · new creator'}</small></div>
      <div><span class="profile-stat-icon">${icon('globe')}</span><strong>${isMe ? 'On this device' : esc(creator.location || '—')}</strong><small>${isMe ? 'saved in this browser' : (creator.location ? 'based in' : 'location')}</small></div>
      <div><span class="profile-stat-icon">${icon('calendar')}</span><strong>${esc(fmtDate(creator.joined, { month: 'short', year: 'numeric' }))}</strong><small>joined FlipPlayd</small></div>
    </div>

    ${isMe
    ? `<section class="home-section">
        <div class="inline-note">${icon('info')}<div><strong>This is how your public creator profile will look.</strong> It is built from your saved workspace in this browser. Editing details, publishing real projects and follower counts need the creator backend.</div></div>
        ${sectionHead('My projects', { iconName: 'folder', color: creator.accent, count: projects.length, subtitle: 'Drafts and published previews stored in this browser.', href: '#/creator/projects', linkLabel: 'Manage projects' })}
        ${projects.length ? `<div class="project-grid">${projects.map((p) => projectCardHTML(p, state, { context: 'dashboard' })).join('')}</div>` : emptyState({ iconName: 'folder', title: 'No projects yet', desc: 'Start with a template and save a draft project.', actions: '<a class="btn btn-primary" href="#/creator/projects">Manage projects</a><button class="btn btn-ghost" type="button" data-action="new-project">Create new game</button>' })}
      </section>`
    : ''}

    <section class="home-section">
      ${sectionHead(isMe ? 'Published projects' : `Experiences by ${cname}`, { iconName: 'gamepad', color: creator.accent, count: isMe ? undefined : games.length, subtitle: isMe ? 'Your projects appear above. No public games are listed here yet.' : `Explore the worlds this creator has published on FlipPlayd.` })}
      ${isMe
    ? `<div class="inline-note">${icon('wand')}<div><strong>No live catalog entries yet.</strong> When the game editor and the publishing pipeline are ready, your published games will appear here for every player.</div></div>`
    : (games.length
      ? gameGrid(games, state)
      : emptyState({ iconName: 'gamepad', title: 'No experiences published yet', desc: `${esc(cname)} is still working on a first world. Follow them to hear about it when it lands.`, actions: `<button class="btn btn-primary" type="button" data-action="follow-creator" data-id="${esc(id)}">${icon('plus')} Follow creator</button>` }))}
    </section>

    ${!isMe ? `
    <section class="home-section">
      <div class="profile-grid profile-grid--even">
        <section class="panel profile-panel">
          <h2>${icon('user')} About ${esc(cname)}</h2>
          <p class="profile-about">${creator.bio ? esc(creator.bio) : 'No bio yet.'}</p>
          <dl class="info-grid info-grid--compact">
            ${creator.location ? `<div><dt>Based in</dt><dd>${icon('pin')} ${esc(creator.location)}</dd></div>` : ''}
            <div><dt>Joined FlipPlayd</dt><dd>${icon('calendar')} ${esc(fmtDate(creator.joined))}</dd></div>
            ${creator.tagline ? `<div><dt>Experience style</dt><dd>${icon('sparkles')} ${esc(creator.tagline)}</dd></div>` : ''}
            <div><dt>Games</dt><dd>${icon('users')} ${games.length} ${games.length === 1 ? 'game' : 'games'}</dd></div>
          </dl>
        </section>
        <section class="panel profile-panel">
          <h2>${icon('trophy')} Creator badges</h2>
          ${(creator.badges || []).length ? `<div class="creator-badge-grid">${creator.badges.map((b) => `<div class="creator-badge"><span>${icon('trophy')}</span><strong>${esc(b)}</strong><small>Badge · not a live award</small></div>`).join('')}</div>` : '<p class="section-fineprint">No badges yet.</p>'}
          <div class="panel-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="open-challenge" data-id="ch-1">${icon('trophy')} Creator Challenges</button><a class="btn btn-ghost btn-sm" href="#/marketplace?tab=assets">${icon('box')} Asset Marketplace</a></div>
        </section>
      </div>
    </section>` : ''}

    <section class="home-section">
      ${sectionHead('More creators to discover', { iconName: 'sparkles', color: '#ff7a3d', subtitle: 'Creators and makers building worlds on FlipPlayd.', href: '#/community', linkLabel: 'Community' })}
      <div class="creator-grid">${otherCreators.map((c) => creatorCardHTML(c, state)).join('')}</div>
    </section>
  </div>`;
  return { title: `${cname} (@${creator.handle})`, html };
}
