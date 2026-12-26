// FlipPlayd — game tags and the tag page (#/tag/<tag>).
// Every game has a few short tags in the catalog (data/games.js). A tag chip links to
// #/tag/<tag>, which lists every game with that tag, with a count. An unknown tag shows
// a clear empty state with links to the tags that exist.

import { icon, esc, pageHead, emptyState, gameCard } from '../ui.js';
import { TAGS, TAG_MAP, GAMES, gamesByTag, usedTags, tagsOf } from '../data/games.js';
import { store } from '../store.js';
import { toast } from '../toast.js';
import { readPlays } from './home-most-played.js';

/* Sort for the tag page (#/tag/<tag>): "plays" (Most played), "az" (A to Z) or "newest"
   (catalog order, since games have no dates). Saved on this device in flipplayd:tagsort:v1. */
export const TAG_SORT_KEY = 'flipplayd:tagsort:v1';
export const TAG_SORTS = [
  { id: 'plays', label: 'Most played' },
  { id: 'az', label: 'A to Z' },
  { id: 'newest', label: 'Newest' },
];
const TAG_SORT_IDS = TAG_SORTS.map((s) => s.id);
const CATALOG_ORDER = new Map(GAMES.map((g, i) => [g.id, i]));

export function readTagSort() {
  try {
    const raw = String(window.localStorage.getItem(TAG_SORT_KEY) || '').replace(/^"|"$/g, '');
    return TAG_SORT_IDS.includes(raw) ? raw : 'newest';
  } catch (err) {
    return 'newest';
  }
}

function writeTagSort(id) {
  try { window.localStorage.setItem(TAG_SORT_KEY, TAG_SORT_IDS.includes(id) ? id : 'newest'); return true; } catch (err) { return false; }
}

/* Sort the games on a tag page. Most played uses the saved play counts (high first). */
export function sortTagGames(games, mode = 'newest') {
  const byName = (a, b) => String(a.title).localeCompare(String(b.title), undefined, { sensitivity: 'base' }) || String(a.id).localeCompare(String(b.id));
  const list = games.slice();
  if (mode === 'az') list.sort(byName);
  else if (mode === 'plays') {
    const plays = readPlays() || {};
    list.sort((a, b) => ((Number(plays[b.id]) || 0) - (Number(plays[a.id]) || 0)) || byName(a, b));
  } else {
    list.sort((a, b) => ((CATALOG_ORDER.has(a.id) ? CATALOG_ORDER.get(a.id) : 1e9) - (CATALOG_ORDER.has(b.id) ? CATALOG_ORDER.get(b.id) : 1e9)) || byName(a, b));
  }
  return list;
}

function tagSortHTML(active) {
  return `<label class="tag-page-sort"><span class="tag-page-sort-label">${icon('sort')} Sort</span><span class="sr-only">Sort games on this tag page</span><select class="input input-select input-sm" data-tag-sort aria-label="Sort games on this tag page">${TAG_SORTS.map((s) => `<option value="${s.id}"${s.id === active ? ' selected' : ''}>${s.label}</option>`).join('')}</select></label>`;
}

/* Followed tag slugs, newest first. Saved on this device in flipplayd:followtags:v1. */
export const FOLLOW_TAGS_KEY = 'flipplayd:followtags:v1';

function cleanTagList(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  value.forEach((slug) => {
    if (typeof slug === 'string' && TAG_MAP[slug] && !seen.has(slug)) { seen.add(slug); out.push(slug); }
  });
  return out;
}

/* Followed tag slugs, newest first. Never throws. */
export function readFollowedTags() {
  try {
    return cleanTagList(JSON.parse(window.localStorage.getItem(FOLLOW_TAGS_KEY) || '[]'));
  } catch (err) {
    return [];
  }
}

export function isFollowedTag(slug) {
  return Boolean(slug) && readFollowedTags().includes(slug);
}

/* Add or remove one tag from the follow list. Returns { on, saved }. */
export function toggleFollowTag(slug) {
  if (!TAG_MAP[slug]) return { on: false, saved: false };
  const list = readFollowedTags();
  const on = !list.includes(slug);
  const next = on ? [slug, ...list.filter((x) => x !== slug)] : list.filter((x) => x !== slug);
  try {
    window.localStorage.setItem(FOLLOW_TAGS_KEY, JSON.stringify(next));
    return { on, saved: true };
  } catch (err) {
    return { on, saved: false };
  }
}

/* Follow / Following button for a tag page. */
export function tagFollowButtonHTML(slug) {
  const info = TAG_MAP[slug];
  if (!info) return '';
  const on = isFollowedTag(slug);
  return `<button class="btn tag-follow-btn ${on ? 'btn-primary is-active' : 'btn-ghost'}" type="button" data-follow-tag="${esc(slug)}" aria-pressed="${on}" aria-label="${on ? 'Stop following' : 'Follow'} tag ${esc(info.label)}">${icon(on ? 'check' : 'plus')}<span data-follow-tag-label>${on ? 'Following' : 'Follow'}</span></button>`;
}

/* A small clickable tag chip. Clicking it opens the tag page. */
export function tagChipHTML(tag, opts = {}) {
  const info = typeof tag === 'string' ? TAG_MAP[tag] : tag;
  if (!info) return '';
  const cls = ['tag-chip', opts.className || ''].filter(Boolean).join(' ');
  const label = opts.label || info.label || info.slug;
  const showHash = opts.hash !== false;
  return `<a class="${cls}" href="#/tag/${esc(info.slug)}" data-tag-chip="${esc(info.slug)}" title="See every game tagged ${esc(label)}">${showHash ? '<span class="tag-chip-hash" aria-hidden="true">#</span>' : ''}${esc(label)}</a>`;
}

/* The tag chips for one game. Shows up to `max` tags (all when max is 0). */
export function gameTagsHTML(game, opts = {}) {
  const max = Number(opts.max) || 0;
  const list = tagsOf(game);
  const shown = max > 0 ? list.slice(0, max) : list;
  if (!shown.length) return '';
  const cls = ['tag-chips', opts.className || ''].filter(Boolean).join(' ');
  return `<div class="${cls}" data-game-tags="${esc(game && game.id ? game.id : '')}">${shown.map((t) => tagChipHTML(t)).join('')}</div>`;
}

/* Every tag in use, as a chip row. `active` marks the chosen tag. */
export function tagRowHTML(active = 'all', opts = {}) {
  const attr = opts.attr || 'data-tag-filter';
  const allAttr = opts.allAttr || 'data-tag-all';
  const tags = usedTags();
  const all = '<button class="chip chip-sm sbar-cat{ON}" type="button" {ALL}>{ICON} All tags</button>'
    .replace('{ON}', active === 'all' ? ' is-active' : '')
    .replace('{ALL}', `${allAttr} aria-pressed="${active === 'all'}"`)
    .replace('{ICON}', icon('tag'));
  return `${all}${tags.map((t) => `<button class="chip chip-sm sbar-cat${active === t.slug ? ' is-active' : ''}" type="button" ${attr}="${esc(t.slug)}" aria-pressed="${active === t.slug}"><span class="tag-chip-hash" aria-hidden="true">#</span>${esc(t.label)}<span class="sbar-cat-n">${t.count}</span></button>`).join('')}`;
}

/* The tag page: #/tag/<tag>. */
export function tagView(ctx) {
  const raw = String((ctx.params && ctx.params.tag) || '').trim().toLowerCase();
  const info = TAG_MAP[raw];
  const tagSort = readTagSort();
  const games = info ? sortTagGames(gamesByTag(raw), tagSort) : [];
  const allTags = TAGS.map((t) => ({ ...t, count: gamesByTag(t.slug).length }));
  const tagLinks = `<div class="tag-page-all" data-tag-page-all>${allTags.map((t) => `<a class="tag-chip${t.slug === raw ? ' is-active' : ''}" href="#/tag/${esc(t.slug)}" data-tag-chip="${esc(t.slug)}"><span class="tag-chip-hash" aria-hidden="true">#</span>${esc(t.label)}<span class="tag-chip-n">${t.count}</span></a>`).join('')}</div>`;
  if (!info) {
    const html = `
  <div class="page page--tag" data-tag-page="${esc(raw)}">
    ${pageHead({ eyebrow: 'TAG', title: `No tag called “${esc(raw || 'empty')}”.`, desc: 'Pick a tag below to see every game with that tag.' })}
    ${emptyState({
    iconName: 'tag', title: 'No games with this tag', heading: 'h1',
    desc: 'This tag does not exist in the catalog. Choose one of the tags that games use:',
    actions: '<a class="btn btn-primary" href="#/games">Browse all games</a><a class="btn btn-ghost" href="#/search">Search games</a>',
  })}
    ${tagLinks}
  </div>`;
    return { title: `Tag: ${raw || 'unknown'}`, html };
  }
  const count = games.length;
  const countText = `${count} ${count === 1 ? 'game' : 'games'} tagged ${info.label}`;
  const html = `
  <div class="page page--tag" data-tag-page="${esc(info.slug)}">
    ${pageHead({
    eyebrow: `TAG · #${esc(info.slug)}`,
    title: `#${esc(info.label)} games`,
    desc: `${countText}. ${count ? 'Open a game to see its page, or pick another tag below.' : 'No game has this tag yet.'}`,
    actions: `${tagFollowButtonHTML(info.slug)}<a class="btn btn-ghost" href="#/search">${icon('search')} Search games</a><a class="btn btn-ghost" href="#/games">${icon('gamepad')} All games</a>`,
  })}
    <p class="tag-page-count" data-tag-count="${count}"><strong>${count}</strong> ${count === 1 ? 'game' : 'games'} with the tag <span class="tag-chip tag-chip--static"><span class="tag-chip-hash" aria-hidden="true">#</span>${esc(info.label)}</span> <span class="tag-follow-state" data-tag-follow-state>${isFollowedTag(info.slug) ? `${icon('check')} Following` : ''}</span></p>
    ${count
    ? `<div class="tag-page-tools">${tagSortHTML(tagSort)}</div>
       <div class="game-grid tag-game-grid" data-tag-grid>${games.map((g) => gameCard(g, store.state)).join('')}</div>`
    : emptyState({
      iconName: 'tag', title: `No games tagged ${info.label} yet`, heading: 'h2',
      desc: 'No game in the catalog has this tag right now. Try another tag or browse all games.',
      actions: '<a class="btn btn-primary" href="#/games">Browse all games</a>',
    })}
    <section class="tag-page-more" aria-label="Other tags">
      <h2 class="tag-page-more-title">${icon('tag')} Other tags</h2>
      ${tagLinks}
    </section>
  </div>`;
  return {
    title: `#${info.label} games`, html,
    mount(root) {
      const scope = root && root.querySelector ? root : document;
      const onClick = (event) => {
        const btn = event.target.closest ? event.target.closest('[data-follow-tag]') : null;
        if (!btn) return;
        event.preventDefault();
        const slug = btn.dataset.followTag;
        const res = toggleFollowTag(slug);
        if (!res.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
        const label = btn.querySelector('[data-follow-tag-label]');
        const svg = btn.querySelector('svg');
        if (svg) svg.outerHTML = icon(res.on ? 'check' : 'plus');
        if (label) label.textContent = res.on ? 'Following' : 'Follow';
        btn.classList.toggle('btn-primary', res.on);
        btn.classList.toggle('btn-ghost', !res.on);
        btn.classList.toggle('is-active', res.on);
        btn.setAttribute('aria-pressed', String(res.on));
        const state = scope.querySelector('[data-tag-follow-state]');
        if (state) state.innerHTML = res.on ? `${icon('check')} Following` : '';
        const info = TAG_MAP[slug];
        toast(res.on ? `You follow #${info ? info.label : slug}. Find it on the Home page.` : `You stopped following #${info ? info.label : slug}.`, { icon: res.on ? 'check' : 'tag' });
      };
      const sortEl = scope.querySelector('[data-tag-sort]');
      const gridEl = scope.querySelector('[data-tag-grid]');
      const onSort = () => {
        if (!sortEl || !gridEl) return;
        const next = TAG_SORT_IDS.includes(sortEl.value) ? sortEl.value : 'newest';
        if (!writeTagSort(next)) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
        const sorted = sortTagGames(gamesByTag(raw), next);
        gridEl.innerHTML = sorted.map((g) => gameCard(g, store.state)).join('');
      };
      if (sortEl) sortEl.addEventListener('change', onSort);
      scope.addEventListener('click', onClick);
      return () => {
        scope.removeEventListener('click', onClick);
        if (sortEl) sortEl.removeEventListener('change', onSort);
      };
    },
  };
}
