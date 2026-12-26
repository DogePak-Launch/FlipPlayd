// FlipPlayd — reusable cross-page components.

import { icon } from './icons.js';
import {
  esc, avatarHTML, getPerson, getCreator, compact, fmtInt, timeAgo, starsHTML, helpfulCount, genreOf,
} from './ui.js';
import { GAMES } from './data/games.js';
import { collectionProgressHTML } from './views/collection-progress.js';

/* Creator names shown on cards, lists and page titles are the same for every profile. */
export function creatorName(creator) {
  return (creator && creator.id === 'me') ? creator.name : 'Creator';
}

export function verifiedMark(person, label = 'Verified creator') {
  if (!person || !person.verified) return '';
  return `<span class="verified" title="${esc(label)}" aria-label="${esc(label)}">${icon('check')}</span>`;
}

export function creatorCardHTML(creator, state) {
  if (!creator) return '';
  const followed = state.follows.includes(creator.id);
  const games = GAMES.filter((g) => g.creatorId === creator.id);
  return `
  <article class="creator-card">
    <a class="creator-card-cover" href="#/creators/${esc(creator.id)}" style="--cc:${esc(creator.accent)}" tabindex="-1" aria-hidden="true">
      <span class="placeholder-art creator-cover-art" aria-hidden="true"></span>
      <span class="creator-cover-shade"></span>
      <span class="creator-cover-mark">${icon('sparkles')}</span>
    </a>
    <div class="creator-card-body">
      <a class="creator-avatar-link" href="#/creators/${esc(creator.id)}" aria-label="${esc(creatorName(creator))} creator profile">${avatarHTML(creator, 'lg')}</a>
      <div class="creator-card-name">
        <h3><a href="#/creators/${esc(creator.id)}">${esc(creatorName(creator))}</a></h3>
        ${verifiedMark(creator)}
      </div>
      <p class="creator-handle">@${esc(creator.handle)}</p>
      ${creator.tagline ? `<p class="creator-tagline">${esc(creator.tagline)}</p>` : ''}
      <div class="creator-card-meta">
        <span>${icon('gamepad')} ${games.length} ${games.length === 1 ? 'experience' : 'experiences'}</span>
        ${creator.followers > 0 ? `<span>${icon('users')} ${compact(creator.followers)} followers</span>` : ''}
      </div>
      <div class="creator-card-actions">
        <a class="btn btn-ghost btn-sm" href="#/creators/${esc(creator.id)}">View profile</a>
        <button class="btn ${followed ? 'btn-ghost' : 'btn-primary'} btn-sm" type="button" data-action="follow-creator" data-id="${esc(creator.id)}" aria-pressed="${followed}">${icon(followed ? 'check' : 'plus')} ${followed ? 'Following' : 'Follow'}</button>
      </div>
    </div>
  </article>`;
}

/* One small game thumbnail for a collection strip. */
function stripThumbHTML(game) {
  if (!game) return '';
  const genre = genreOf(game.genre);
  return `<a class="col-thumb" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}" title="${esc(game.title)}"><span class="col-thumb-art placeholder-art" aria-hidden="true"></span><span class="col-thumb-name">${esc(genre.label)}</span></a>`;
}

/* A featured collection as one wide strip (used on #/collections): cover and name on
   the left, game thumbnails in the middle, Play all and Open on the right. */
export function collectionStripHTML(col, state) {
  if (!col) return '';
  const saved = state.collectionsSaved.includes(col.id);
  const games = (col.games || []).map((id) => GAMES.find((g) => g.id === id)).filter(Boolean);
  return `
  <article class="collection-card col-strip" style="--col-accent:${esc(col.accent || '#7c6cff')}" data-collection-strip="${esc(col.id)}">
    <div class="col-strip-main">
      <a class="col-strip-cover" href="#/collection/${esc(col.id)}" aria-label="Open collection ${esc(col.title)}">
        ${col.image ? `<img src="${esc(col.image)}" alt="" loading="lazy" decoding="async">` : '<span class="collection-cover-art placeholder-art" aria-hidden="true"></span>'}
        <span class="collection-shade"></span>
        <span class="collection-tag">${icon('sparkles')} ${esc(col.tag)}</span>
      </a>
      <div class="col-strip-info">
        <div class="collection-title-row">
          <h3><a href="#/collection/${esc(col.id)}">${esc(col.title)}</a></h3>
          ${saved ? `<span class="saved-flag" title="Saved collection">${icon('bookmark-fill')} Saved</span>` : ''}
        </div>
        <p>${esc(col.description)}</p>
        <div class="collection-meta">
          <span>${icon('layers')} ${col.games.length} experiences</span>
          <span>${icon('bookmark')} ${compact(col.saves)} saves</span>
        </div>
        ${collectionProgressHTML(col.games)}
      </div>
      <div class="col-strip-thumbs" role="group" aria-label="Games in ${esc(col.title)}">
        ${games.map(stripThumbHTML).join('')}
      </div>
      <div class="col-strip-actions">
        <button class="btn btn-primary btn-sm" type="button" data-action="play-collection" data-collection-id="${esc(col.id)}" data-games="${esc((col.games || []).join(','))}" title="Add every game in this collection to your play queue">${icon('play')} Play all</button>
        <a class="btn btn-ghost btn-sm" href="#/collection/${esc(col.id)}">${icon('arrow-up-right')} Open</a>
      </div>
    </div>
  </article>`;
}

export function collectionCardHTML(col, state) {
  if (!col) return '';
  const saved = state.collectionsSaved.includes(col.id);
  return `
  <article class="collection-card" style="--col-accent:${esc(col.accent)}">
    <a class="collection-cover" href="#/collection/${esc(col.id)}" aria-label="Open collection ${esc(col.title)}">
      ${col.image ? `<img src="${esc(col.image)}" alt="" loading="lazy" decoding="async">` : '<span class="placeholder-art collection-cover-art" aria-hidden="true"></span>'}
      <span class="collection-shade"></span>
      <span class="collection-tag">${icon('sparkles')} ${esc(col.tag)}</span>
      <span class="collection-arrow">${icon('arrow-up-right')}</span>
    </a>
    <div class="collection-body">
      <div class="collection-title-row">
        <h3><a href="#/collection/${esc(col.id)}">${esc(col.title)}</a></h3>
        ${saved ? `<span class="saved-flag" title="Saved collection">${icon('bookmark-fill')} Saved</span>` : ''}
      </div>
      <p>${esc(col.description)}</p>
      ${collectionProgressHTML(col.games)}
      <div class="collection-meta">
        <span>${icon('layers')} ${col.games.length} experiences</span>
        <span>${icon('bookmark')} ${compact(col.saves)} saves</span>
      </div>
      <div class="collection-actions">
        <button class="btn btn-primary btn-sm" type="button" data-action="play-collection" data-collection-id="${esc(col.id)}" data-games="${esc((col.games || []).join(','))}" title="Add every game in this collection to your play queue">${icon('play')} Play all</button>
      </div>
    </div>
  </article>`;
}

export function eventStatusLabel(status) {
  if (status === 'live') return 'Live now';
  if (status === 'upcoming') return 'Upcoming';
  return 'Finished';
}

export function eventCardHTML(ev, state, opts = {}) {
  if (!ev) return '';
  const reminded = state.eventsReminders.includes(ev.id);
  const host = getPerson(ev.hostId, state);
  return `
  <article class="event-card event-card--${esc(ev.status)}${opts.compact ? ' event-card--compact' : ''}" data-event-status="${esc(ev.status)}">
    <a class="event-cover" href="#/event/${esc(ev.id)}" aria-label="Open event ${esc(ev.title)}">
      <img src="${esc(ev.image)}" alt="" loading="lazy" decoding="async">
      <span class="event-cover-shade"></span>
      <span class="status-chip status-event-${esc(ev.status)}">${ev.status === 'live' ? '<i class="dot dot-live"></i>' : ''}${esc(eventStatusLabel(ev.status))}</span>
      <span class="event-date">${icon('calendar')} ${esc(ev.timeLabel)}</span>
    </a>
    <div class="event-body">
      <p class="event-cat">${esc(ev.category)}</p>
      <h3><a href="#/event/${esc(ev.id)}">${esc(ev.title)}</a></h3>
      ${opts.compact ? '' : `<p class="event-tagline">${esc(ev.tagline)}</p>`}
      <div class="event-host">${avatarHTML(host, 'xs')} <span>Hosted by <strong>${esc(host.name)}</strong></span></div>
      <div class="event-meta">
        <span>${icon('users')} ${compact(ev.interestedCount)} interested</span>
        <span>${icon('gamepad')} ${ev.games.length} ${ev.games.length === 1 ? 'game' : 'games'}</span>
      </div>
      <div class="event-actions">
        ${ev.status !== 'past' ? `<button class="btn btn-sm ${reminded ? 'btn-primary' : 'btn-ghost'}" type="button" data-action="toggle-reminder" data-id="${esc(ev.id)}" aria-pressed="${reminded}">${icon(reminded ? 'check' : 'bell')} ${reminded ? 'Reminder on' : 'Remind me'}</button>` : ''}
        <a class="btn btn-ghost btn-sm" href="#/event/${esc(ev.id)}">View event ${icon('arrow-right')}</a>
      </div>
    </div>
  </article>`;
}

export function groupCoverInner(group) {
  if (group.image) {
    return `<img src="${esc(group.image)}" alt="" loading="lazy" decoding="async">`;
  }
  const a = (group.colors && group.colors[0]) || group.accent || '#7c6cff';
  const b = (group.colors && group.colors[1]) || '#2fd8ff';
  return `<span class="group-cover-fallback" style="--ga:${esc(a)};--gb:${esc(b)}">${icon('users')}</span>`;
}

export function groupCardHTML(group, state) {
  if (!group) return '';
  const joined = state.groupsJoined.includes(group.id);
  const owner = getPerson(group.ownerId, state);
  const canJoin = joined || group.privacy !== 'invite';
  return `
  <article class="group-card" data-group-card="${esc(group.id)}">
    <a class="group-cover" href="#/group/${esc(group.id)}" aria-label="Open group ${esc(group.name)}">
      ${groupCoverInner(group)}
      <span class="group-cover-shade"></span>
      <span class="group-badge">${icon(group.privacy === 'public' ? 'globe' : 'lock')} ${group.privacy === 'public' ? 'Public group' : 'Invite only'}</span>
      ${joined ? '<span class="group-joined-flag">Joined</span>' : ''}
    </a>
    <div class="group-body">
      <div class="group-title-row">
        <h3><a href="#/group/${esc(group.id)}">${esc(group.name)}</a></h3>
        <span class="status-chip status-soft">${esc(group.categoryLabel)}</span>
      </div>
      <p class="group-desc">${esc(group.description)}</p>
      <div class="group-meta">
        <span>${icon('users')} ${compact(group.members)} members</span>
        <span>${icon('user')} ${esc(owner.name)}</span>
      </div>
      <div class="group-actions">
        <a class="btn btn-ghost btn-sm" href="#/group/${esc(group.id)}">Open group</a>
        ${joined
    ? `<button class="btn btn-ghost btn-sm" type="button" data-action="leave-group" data-id="${esc(group.id)}">${icon('check')} Joined</button>`
    : (canJoin
      ? `<button class="btn btn-primary btn-sm" type="button" data-action="join-group" data-id="${esc(group.id)}">${icon('plus')} Join group</button>`
      : '<button class="btn btn-ghost btn-sm" type="button" disabled title="Invite-only groups need an invite">Invite only</button>')}
      </div>
    </div>
  </article>`;
}

export function projectCardHTML(project, state, opts = {}) {
  if (!project) return '';
  const context = opts.context || 'dashboard';
  const updates = project.updates || [];
  const latest = updates[0];
  const a = project.analytics || {};
  const published = project.status === 'published';
  return `
  <article class="project-card" data-project-card="${esc(project.id)}">
    <div class="project-cover" style="--pc-a:${esc(project.colors[0])};--pc-b:${esc(project.colors[1])}">
      <span class="project-cover-glow"></span>
      <span class="project-cover-icon">${icon(project.icon)}</span>
      <div class="project-cover-top">
        <span class="status-chip status-${published ? 'published' : 'draft'}">${published ? `${icon('globe')} Published` : `${icon('lock')} Draft`}</span>
        <button class="icon-chip" type="button" data-action="edit-project" data-id="${esc(project.id)}" aria-label="Edit ${esc(project.title)} details" title="Edit details">${icon('edit')}</button>
      </div>
      <div class="project-cover-bottom">
        <small>${esc(project.templateName)}</small>
        <strong>v${esc(project.version)}</strong>
      </div>
    </div>
    <div class="project-body">
      <div class="project-title-row">
        <h3>${esc(project.title)}</h3>
        <span class="project-vis">${icon(published ? 'globe' : 'lock')} ${esc(project.visibility)}</span>
      </div>
      ${project.description ? `<p class="project-desc">${esc(project.description)}</p>` : ''}
      <div class="chip-row chip-row--sm">${(project.tags || []).map((tag) => `<span class="chip chip-static chip-sm">${esc(tag)}</span>`).join('')}</div>
      ${published
    ? `<div class="project-stats">
          <span>${icon('play')} ${fmtInt(a.plays || 0)} ${Number(a.plays) === 1 ? 'play' : 'plays'}</span>
          <span>${icon('heart')} ${compact(a.favorites || 0)}</span>
          <span>${icon('star-fill')} ${a.rating != null ? Number(a.rating).toFixed(1) : 'No ratings'}</span>
        </div>`
    : `<div class="project-stats project-stats--muted">
          <span>${icon('eye')} ${fmtInt(a.visits || 0)} preview visits</span>
          <span>${icon('clock')} Updated ${esc(timeAgo(project.updatedAt))}</span>
        </div>`}
      ${latest
    ? `<div class="project-latest"><span class="project-latest-icon">${icon('megaphone')}</span><div><strong>v${esc(latest.version)}${latest.title ? ` · ${esc(latest.title)}` : ''}</strong><small>${esc(timeAgo(latest.at))} · update note</small></div></div>`
    : '<div class="project-latest project-latest--empty">' + icon('info') + '<span>No updates posted yet.</span></div>'}
      <div class="project-actions">
        ${!published ? `<button class="btn btn-ghost btn-sm" type="button" data-action="publish-project" data-id="${esc(project.id)}">${icon('upload')} Publish…</button>` : ''}
        ${published ? `<a class="btn btn-ghost btn-sm" href="#/creator/analytics?project=${esc(project.id)}">${icon('chart')} Analytics</a>` : ''}
        <button class="btn btn-ghost btn-sm" type="button" data-action="update-project" data-id="${esc(project.id)}">${icon('megaphone')} ${latest ? 'New update' : 'Post update'}</button>
        ${context === 'projects'
    ? `<button class="btn btn-danger-ghost btn-sm btn-icon-text" type="button" data-action="delete-project" data-id="${esc(project.id)}" aria-label="Delete ${esc(project.title)}" title="Delete project">${icon('trash')}<span>Delete</span></button>`
    : `<button class="btn btn-ghost btn-sm" type="button" data-action="edit-project" data-id="${esc(project.id)}">${icon('edit')} Edit</button>`}
      </div>
    </div>
  </article>`;
}

export function challengeCardHTML(ch, state, opts = {}) {
  if (!ch) return '';
  const active = ch.status === 'active';
  const joined = state.joinedChallenges.includes(ch.id) || state.challengeEntries.some((e) => e.challengeId === ch.id);
  const entry = state.challengeEntries.find((e) => e.challengeId === ch.id);
  const entryProject = entry ? state.projects.find((p) => p.id === entry.projectId) : null;
  const drafts = state.projects.filter((p) => p.status === 'draft');
  const host = getCreator(ch.hostId, state);
  return `
  <article class="challenge-card${active ? '' : ' is-past'}${opts.featured ? ' challenge-card--featured' : ''}">
    <div class="challenge-banner" style="--ch-a:${esc(ch.colors[0])};--ch-b:${esc(ch.colors[1])}">
      <span class="challenge-banner-glow"></span>
      <span class="challenge-banner-icon">${icon(ch.icon)}</span>
      <div class="challenge-banner-top">
        <span class="status-chip status-event-${active ? 'live' : 'past'}">${active ? '<i class="dot dot-live"></i>Active challenge' : 'Past challenge'}</span>
        <span class="challenge-type">${esc(ch.type)}</span>
      </div>
      <div class="challenge-banner-copy">
        <small>${icon('calendar')} ${esc(ch.dates)}</small>
        <h3>${esc(ch.title)}</h3>
        <p>${esc(ch.theme)}</p>
      </div>
    </div>
    <div class="challenge-body">
      <p class="challenge-summary">${esc(ch.summary)}</p>
      <div class="challenge-meta-grid">
        <div><small>Prize</small><span>${icon('trophy')} ${esc(ch.prize)}</span></div>
        <div><small>Host</small><span>${avatarHTML(host, 'xs')} ${esc(host ? host.name : 'FlipPlayd')}</span></div>
        <div><small>Entries</small><span>${icon('users')} ${fmtInt(ch.entries)} entries</span></div>
      </div>
      ${ch.winner ? `<div class="challenge-winner">${icon('crown')} <span><strong>Winner:</strong> ${esc(ch.winner)}</span></div>` : ''}
      ${active && joined ? `
      <div class="challenge-entry-box">
        <p class="entry-status">${entryProject ? `${icon('check')} Registered entry: <strong>${esc(entryProject.title)}</strong>` : `${icon('info')} You joined. Register a draft project to enter.`}</p>
        ${drafts.length
    ? `<div class="entry-controls">
            <label class="sr-only" for="challenge-project-${esc(ch.id)}">Choose a draft project</label>
            <select class="input input-sm" id="challenge-project-${esc(ch.id)}">${drafts.map((d) => `<option value="${esc(d.id)}" ${entry && entry.projectId === d.id ? 'selected' : ''}>${esc(d.title)}</option>`).join('')}</select>
            <button class="btn btn-primary btn-sm" type="button" data-action="submit-challenge" data-id="${esc(ch.id)}">${entry ? 'Update entry' : 'Register entry'}</button>
          </div>`
    : `<a class="btn btn-ghost btn-sm" href="#/creator/projects">Create a draft project first ${icon('arrow-right')}</a>`}
      </div>` : ''}
      <div class="challenge-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-action="open-challenge" data-id="${esc(ch.id)}">View details ${icon('arrow-right')}</button>
        ${active
    ? (joined
      ? `<button class="btn btn-ghost btn-sm" type="button" data-action="leave-challenge" data-id="${esc(ch.id)}">Leave challenge</button>`
      : `<button class="btn btn-primary btn-sm" type="button" data-action="join-challenge" data-id="${esc(ch.id)}" data-title="${esc(ch.title)}">${icon('plus')} Join challenge</button>`)
    : ''}
      </div>
    </div>
  </article>`;
}

export function creatorNavHTML(active) {
  const links = [
    { key: 'dashboard', label: 'Dashboard', icon: 'chart', href: '#/creator' },
    { key: 'projects', label: 'My Creations', icon: 'folder', href: '#/creator/projects' },
    { key: 'analytics', label: 'Game Analytics', icon: 'chart', href: '#/creator/analytics' },
    { key: 'challenges', label: 'Challenges', icon: 'trophy', href: '#/creator/challenges' },
    { key: 'assets', label: 'Asset Marketplace', icon: 'box', href: '#/marketplace?tab=assets' },
    { key: 'profile', label: 'Creator Profile', icon: 'user', href: '#/creators/me' },
  ];
  return `<nav class="subnav creator-nav" aria-label="Creator tools">${links.map((link) => `<a class="subnav-link${link.key === active ? ' is-active' : ''}" href="${link.href}" ${link.key === active ? 'aria-current="page"' : ''}>${icon(link.icon)}<span>${link.label}</span></a>`).join('')}</nav>`;
}

export function groupPostHTML(post, state) {
  const author = getPerson(post.authorId, state);
  const liked = state.likedPosts.includes(post.id);
  return `
  <article class="post-card">
    <div class="post-head">
      ${avatarHTML(author, 'sm')}
      <div class="post-author">
        <strong>${esc(author.name)}</strong>${verifiedMark(author)}
        <small>@${esc(author.handle)} · ${esc(timeAgo(post.at))}</small>
      </div>
      <span class="demo-tag">Local post</span>
    </div>
    <p class="post-text">${esc(post.text)}</p>
    <div class="post-actions">
      <button class="like-btn${liked ? ' is-liked' : ''}" type="button" data-action="like-post" data-id="${esc(post.id)}" aria-pressed="${liked}" aria-label="Like post">${icon(liked ? 'heart-fill' : 'heart')} ${fmtInt((post.likes || 0) + (liked ? 1 : 0))}</button>
    </div>
  </article>`;
}

const NOTIF_ICONS = {
  party: { icon: 'gamepad', cls: 'orange' }, friend: { icon: 'user-plus', cls: 'green' }, game: { icon: 'gamepad', cls: 'cyan' },
  update: { icon: 'megaphone', cls: 'purple' }, message: { icon: 'message', cls: 'cyan' }, event: { icon: 'calendar', cls: 'orange' },
  creator: { icon: 'chart', cls: 'green' },
};

export function notificationRowHTML(n, state) {
  const meta = NOTIF_ICONS[n.type] || { icon: 'bell', cls: 'purple' };
  return `
  <button class="notification-row${n.read ? '' : ' is-unread'}" type="button" data-action="notification-open" data-id="${esc(n.id)}" data-link="${esc(n.link || '')}">
    <span class="notif-icon notif-${meta.cls}">${icon(meta.icon)}</span>
    <span class="notif-copy">
      <span class="notif-text">${esc(n.text)}</span>
      ${n.detail ? `<small>${esc(n.detail)}</small>` : ''}
      <span class="notif-time">${icon('clock')} ${esc(timeAgo(n.at))}</span>
    </span>
    ${n.read ? '' : '<span class="unread-dot" aria-label="Unread"></span>'}
  </button>`;
}

export function reviewCardHTML(review, state, gameId) {
  const author = getPerson(review.authorId, state);
  const isMine = Boolean(review.isMine);
  const marked = Boolean(review.seeded && state.reviewHelpful[review.id]);
  return `
  <article class="review-card${isMine ? ' is-mine' : ''}">
    <div class="review-head">
      ${avatarHTML(author, 'sm')}
      <div class="review-author">
        <strong>${esc(author.name)}${isMine ? ' <span class="you-tag">You</span>' : ''}</strong>
        <small>@${esc(author.handle)} · ${esc(timeAgo(review.at))} · ${isMine ? 'Your review' : 'Review'}</small>
      </div>
      <div class="review-rating">${starsHTML(review.rating)}</div>
    </div>
    <h4>${esc(review.title || 'Player review')}</h4>
    <p>${esc(review.body)}</p>
    <div class="review-actions">
      ${review.seeded ? `<button class="like-btn${marked ? ' is-liked' : ''}" type="button" data-action="helpful-review" data-id="${esc(review.id)}" aria-pressed="${marked}">${icon('check')} Helpful <span>${fmtInt(helpfulCount(review, state))}</span></button>` : ''}
      ${isMine ? `<button class="btn btn-danger-ghost btn-sm" type="button" data-action="delete-review" data-id="${esc(gameId)}">${icon('trash')} Delete review</button>` : ''}
    </div>
  </article>`;
}

export function itemArtHTML(item, size = 'md') {
  if (!item) return '';
  const a = (item.colors && item.colors[0]) || '#7c6cff';
  const b = (item.colors && item.colors[1]) || '#2fd8ff';
  return `<span class="item-art item-art--${esc(size)}" style="--ia:${esc(a)};--ib:${esc(b)}" aria-hidden="true"><span class="item-art-shine"></span>${icon(item.icon)}</span>`;
}

export function rarityTag(rarity) {
  return `<span class="rarity-chip rarity-${esc(String(rarity).toLowerCase())}">${esc(rarity)}</span>`;
}

export function assetArtHTML(asset, size = 'md') {
  if (!asset) return '';
  return `<span class="item-art item-art--${esc(size)} asset-art" style="--ia:${esc(asset.colors[0])};--ib:${esc(asset.colors[1])}" aria-hidden="true"><span class="item-art-shine"></span>${icon(asset.icon)}</span>`;
}
