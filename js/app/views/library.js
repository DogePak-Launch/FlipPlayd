// FlipPlayd — Continue Playing, My Library and Favorites.

import {
  icon, esc, getCreator, avatarHTML, gameCard, gameGrid, sectionHead, pageHead, emptyState, demoTag, compact, timeAgo, genreOf, myRatingBadge,
} from '../ui.js';
import { GAME_MAP, COLLECTION_MAP } from '../data/games.js';
import { collectionCardHTML } from '../components.js';
import { readPlayLater } from './play-later.js';
import { readCustomCollections } from './custom-collections.js';
import { readPlays } from './home-most-played.js';
import { myNotesHTML } from './game-notes.js';
import { refresh } from '../router.js';

/* Sort for the Favorites and Play later rows on #/library, saved in flipplayd:librarysort:v1:
   { favorites: "recent" | "az" | "plays", playLater: "recent" | "az" | "plays" }. */
export const LIBSORT_KEY = 'flipplayd:librarysort:v1';
const LIB_SORTS = [
  { id: 'recent', label: 'Recently added' },
  { id: 'az', label: 'A to Z' },
  { id: 'plays', label: 'Most played' },
];
const SORT_IDS = LIB_SORTS.map((s) => s.id);

export function readLibSort() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LIBSORT_KEY) || '{}');
    const pick = (value) => (SORT_IDS.includes(value) ? value : 'recent');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { favorites: 'recent', playLater: 'recent' };
    return { favorites: pick(parsed.favorites), playLater: pick(parsed.playLater) };
  } catch (err) {
    return { favorites: 'recent', playLater: 'recent' };
  }
}

function writeLibSort(next) {
  try { window.localStorage.setItem(LIBSORT_KEY, JSON.stringify(next)); return true; } catch (err) { return false; }
}

/* Sort a row of games: recent keeps the saved order (newest added first), az by title, plays by saved plays. */
function sortRowGames(games, mode) {
  const list = games.slice();
  const byName = (a, b) => String(a.title).localeCompare(String(b.title), undefined, { sensitivity: 'base' }) || String(a.id).localeCompare(String(b.id));
  if (mode === 'az') list.sort(byName);
  else if (mode === 'plays') {
    const plays = readPlays() || {};
    list.sort((a, b) => ((Number(plays[b.id]) || 0) - (Number(plays[a.id]) || 0)) || byName(a, b));
  }
  return list;
}

function sortSelectHTML(key, value, title) {
  return `<label class="lib-sort"><span class="sr-only">Sort ${esc(title)}</span><select class="input input-select input-sm" data-lib-sort="${esc(key)}" aria-label="Sort ${esc(title)}">${LIB_SORTS.map((s) => `<option value="${s.id}"${s.id === value ? ' selected' : ''}>${s.label}</option>`).join('')}</select></label>`;
}

function progressBar(pct, label = 'Saved progress') {
  const value = Math.max(0, Math.min(100, Number(pct) || 0));
  return `<div class="progress-row"><div class="progress-bar" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><i style="width:${value}%"></i></div><strong>${value}%</strong></div>`;
}

export function continueView(ctx) {
  const state = ctx.state;
  const entries = state.library
    .filter((entry) => GAME_MAP[entry.gameId])
    .slice()
    .sort((a, b) => new Date(b.lastPlayed) - new Date(a.lastPlayed));

  const body = !entries.length
    ? emptyState({
      iconName: 'clock', title: 'Nothing to continue just yet',
      desc: 'Open any experience and press Play. It adds the game to My Library with a saved progress value so you can see Continue Playing in action.',
      actions: '<a class="btn btn-primary" href="#/discover">Discover games</a><a class="btn btn-ghost" href="#/games">Browse all games</a>',
    })
    : `<div class="continue-list">${entries.map((entry) => {
      const game = GAME_MAP[entry.gameId];
      const genre = genreOf(game.genre);
      return `
      <article class="continue-card">
        <a class="continue-thumb" href="#/game/${esc(game.id)}" aria-label="View ${esc(game.title)} details">
          <span class="continue-thumb-art placeholder-art" aria-hidden="true"></span>
          <span class="continue-thumb-badge">${entry.progress}%</span>
          ${myRatingBadge(game)}
        </a>
        <div class="continue-info">
          <div class="continue-flags">
            <span class="badge" style="--badge-color:${esc(genre.color)}">${esc(genre.label)}</span>
            <span class="lib-saved-chip">Saved on this device</span>
            ${entry.progress >= 90 ? '<span class="badge badge-new">Almost finished</span>' : ''}
          </div>
          <h2><a href="#/game/${esc(game.id)}">${esc(game.title)}</a></h2>
          ${progressBar(entry.progress, `${game.title} saved progress`)}
          <p class="continue-meta">${icon('clock')} Last opened ${esc(timeAgo(entry.lastPlayed))}</p>
          <div class="continue-actions">
            <button class="btn btn-primary" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')} Continue</button>
            <a class="btn btn-ghost" href="#/game/${esc(game.id)}">View details</a>
            <button class="btn btn-danger-ghost btn-sm" type="button" data-action="remove-library" data-id="${esc(game.id)}">${icon('trash')} Remove</button>
          </div>
        </div>
      </article>`;
    }).join('')}</div>`;

  const html = `
  <div class="page page--continue">
    ${pageHead({
    eyebrow: 'CONTINUE PLAYING',
    title: 'Jump back in.',
    desc: 'Your recent worlds, sorted by when you last opened them. Progress percentages are saves stored only in this browser.',
    actions: `<a class="btn btn-ghost" href="#/library">${icon('library')} My Library</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Find something new</a>`,
  })}
    ${entries.length ? `<div class="inline-note">${icon('info')}<div><strong>Universal Game Launcher preview.</strong> “Continue” opens the launcher interface and bumps your saved progress. Live cloud saves and playable sessions need the game runtime and account services.</div></div>` : ''}
    ${body}
  </div>`;
  return { title: 'Continue Playing', html };
}

/* One saved group (Favorites, Play later or a collection): a count and a row of game cards. */
function savedRowSection(id, title, href, games, state, emptyText, sortKey = '', sortValue = '') {
  const count = games.length;
  return `
    <section class="lib-section panel panel--flat" data-lib-section="${esc(id)}" aria-labelledby="lib-title-${esc(id)}">
      <div class="lib-section-head">
        <h2 id="lib-title-${esc(id)}">${esc(title)} <span class="lib-count" data-lib-count>${count}</span></h2>
        <div class="lib-section-tools">
          ${sortKey ? sortSelectHTML(sortKey, sortValue, title) : ''}
          ${href ? `<a class="nh-see-all" href="${esc(href)}">Open ${icon('chevron-right')}</a>` : ''}
        </div>
      </div>
      ${count
    ? `<div class="lib-row" role="list" aria-label="${esc(title)} games">${games.map((g) => `<div class="lib-item" role="listitem">${gameCard(g, state)}</div>`).join('')}</div>`
    : `<p class="lib-empty">${icon('info')} <span>${esc(emptyText)}</span></p>`}
    </section>`;
}

export function libraryView(ctx) {
  const state = ctx.state;
  const entries = state.library
    .filter((entry) => GAME_MAP[entry.gameId])
    .slice()
    .sort((a, b) => new Date(b.lastPlayed) - new Date(a.lastPlayed));

  const favorites = (state.favorites || []).map((id) => GAME_MAP[id]).filter(Boolean);
  const later = readPlayLater((id) => Boolean(GAME_MAP[id])).map((id) => GAME_MAP[id]).filter(Boolean);
  const savedCollections = (state.collectionsSaved || []).map((id) => COLLECTION_MAP[id]).filter(Boolean);
  const customCollections = readCustomCollections();

  const libSort = readLibSort();
  const favoritesSorted = sortRowGames(favorites, libSort.favorites);
  const laterSorted = sortRowGames(later, libSort.playLater);

  const savedSections = [
    savedRowSection('favorites', 'Favorites', '#/favorites', favoritesSorted, state, 'No favorites yet. Tap the heart on a game card to save it here.', 'favorites', libSort.favorites),
    savedRowSection('play-later', 'Play later', '#/play-later', laterSorted, state, 'Nothing saved for later yet. Press “Save for later” on a game page.', 'playLater', libSort.playLater),
    ...savedCollections.map((col) => savedRowSection(`col-${col.id}`, col.title, `#/collection/${col.id}`, (col.games || []).map((id) => GAME_MAP[id]).filter(Boolean), state, 'This collection has no games yet.')),
    ...customCollections.map((col) => savedRowSection(`cc-${col.id}`, col.name, `#/collection/${col.id}`, (col.games || []).map((id) => GAME_MAP[id]).filter(Boolean), state, 'This collection has no games yet.')),
  ].join('');

  const body = !entries.length
    ? emptyState({
      iconName: 'library', title: 'Your library is waiting',
      desc: 'Experiences you open in the launcher are saved here. Add a few worlds and they will stay in this browser between visits.',
      actions: '<a class="btn btn-primary" href="#/discover">Discover games</a><a class="btn btn-ghost" href="#/popular">See what is popular</a>',
    })
    : `<div class="library-list panel panel--flat">
        <div class="library-head-row" aria-hidden="true"><span>Experience</span><span>Progress</span><span>Last opened</span><span>Actions</span></div>
        ${entries.map((entry) => {
      const game = GAME_MAP[entry.gameId];
      return `
          <article class="library-row">
            <a class="library-thumb placeholder-art" href="#/game/${esc(game.id)}" aria-label="View ${esc(game.title)}"></a>
            <div class="library-info">
              <h3><a href="#/game/${esc(game.id)}">${esc(game.title)}</a>${myRatingBadge(game)}</h3>
              <span class="library-genre">${esc(genreOf(game.genre).label)}</span>
            </div>
            <div class="library-progress">
              ${progressBar(entry.progress, `${game.title} saved progress`)}
              <span class="lib-saved-chip">Saved on this device</span>
            </div>
            <div class="library-last">${icon('clock')} <span>${esc(timeAgo(entry.lastPlayed))}</span></div>
            <div class="library-actions">
              <button class="btn btn-primary btn-sm" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')} Play</button>
              <a class="btn btn-ghost btn-sm" href="#/game/${esc(game.id)}">Details</a>
              <button class="icon-btn icon-btn--danger" type="button" data-action="remove-library" data-id="${esc(game.id)}" aria-label="Remove ${esc(game.title)} from library" title="Remove from library">${icon('trash')}</button>
            </div>
          </article>`;
    }).join('')}
      </div>`;

  const collectionCount = savedCollections.length + customCollections.length;
  const html = `
  <div class="page page--library">
    ${pageHead({
    eyebrow: 'MY LIBRARY',
    title: 'Everything you have saved.',
    desc: 'Favorites, Play later and every collection in one place. Counts and game cards come from the data saved in this browser.',
    actions: `<a class="btn btn-ghost" href="#/queue">${icon('list')} Play queue</a><a class="btn btn-ghost" href="#/play-later">${icon('bookmark')} Play later</a><a class="btn btn-ghost" href="#/favorites">${icon('heart')} Favorites</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Discover games</a>`,
  })}
    <div class="stat-pills">
      <span class="stat-pill">${icon('heart')} <strong>${favorites.length}</strong> favorites</span>
      <span class="stat-pill">${icon('bookmark-fill')} <strong>${later.length}</strong> saved for later</span>
      <span class="stat-pill">${icon('layers')} <strong>${collectionCount}</strong> collections</span>
      <span class="stat-pill">${icon('library')} <strong>${entries.length}</strong> in library</span>
      ${demoTag('Saved on this device')}
    </div>
    <div class="lib-sections">${savedSections}</div>
    <section class="lib-opened" aria-labelledby="lib-opened-title">
      ${sectionHead('Opened in the launcher', { iconName: 'library', color: '#16b889', count: entries.length, subtitle: 'Games you started, newest first, with their saved progress.' })}
      ${body}
    </section>
    ${myNotesHTML()}
  </div>`;
  return {
    title: 'My Library', html,
    mount(root) {
      const onChange = (event) => {
        const select = event.target.closest ? event.target.closest('[data-lib-sort]') : null;
        if (!select) return;
        const key = select.dataset.libSort;
        if (key !== 'favorites' && key !== 'playLater') return;
        const next = readLibSort();
        next[key] = SORT_IDS.includes(select.value) ? select.value : 'recent';
        if (writeLibSort(next)) refresh({ scroll: false, preserveFocus: false });
      };
      root.addEventListener('change', onChange);
      return () => root.removeEventListener('change', onChange);
    },
  };
}

export function favoritesView(ctx) {
  const state = ctx.state;
  const games = state.favorites.map((id) => GAME_MAP[id]).filter(Boolean);
  const savedCollections = state.collectionsSaved.map((id) => COLLECTION_MAP[id]).filter(Boolean);
  const html = `
  <div class="page page--favorites">
    ${pageHead({
    eyebrow: 'FAVORITES',
    title: 'Worlds you love.',
    desc: 'Tap the heart on any experience card to save it here. Favorites are stored in this browser and power your recommendations.',
    actions: `<a class="btn btn-ghost" href="#/collections">${icon('layers')} Collections</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Find more</a>`,
  })}
    ${games.length
    ? `<div class="stat-pills"><span class="stat-pill">${icon('heart-fill')} <strong>${games.length}</strong> favorite ${games.length === 1 ? 'experience' : 'experiences'}</span>${demoTag('Saved on this device')}</div>
       ${gameGrid(games, state)}`
    : emptyState({
      iconName: 'heart', title: 'No favorites yet',
      desc: 'When you find a world you love, press the heart button on its card. It will show up here right away.',
      actions: '<a class="btn btn-primary" href="#/discover">Discover games</a><a class="btn btn-ghost" href="#/popular">See what is popular</a>',
    })}
    <section class="home-section">
      ${sectionHead('Saved collections', { iconName: 'layers', color: '#a78bfa', subtitle: 'Playlists for whole worlds that you have bookmarked.', href: '#/collections', linkLabel: 'All collections' })}
      ${savedCollections.length
    ? `<div class="collection-grid">${savedCollections.map((col) => collectionCardHTML(col, state)).join('')}</div>`
    : `<div class="rail-empty"><span class="rail-empty-icon">${icon('layers')}</span><div><strong>No saved collections yet</strong><p>Open a Featured Collection and press “Save collection” to keep it here.</p></div><a class="btn btn-primary btn-sm" href="#/collections">Browse collections ${icon('arrow-right')}</a></div>`}
    </section>
  </div>`;
  return { title: 'Favorites', html };
}
