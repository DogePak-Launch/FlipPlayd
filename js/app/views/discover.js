// FlipPlayd — discovery, catalog, search, charts, categories and collections.

import {
  icon, esc, gameCard, gameGrid, sectionHead, pageHead, emptyState, demoTag, getCreator, compact, fmtInt, listGames,
} from '../ui.js';
import {
  GAMES, GAME_MAP, GENRES, GENRE_MAP, HIDDEN_GEM_IDS, COLLECTIONS, COLLECTION_MAP, CATEGORIES, CATEGORY_MAP,
} from '../data/games.js';
import { CREATORS } from '../data/social.js';
import { TRENDING, searchAll } from '../search.js';
import { store } from '../store.js';
import { buildPath } from '../router.js';
import { creatorCardHTML, collectionCardHTML } from '../components.js';
import { usedCategories, discoverBarHTML, mountDiscover, discoverCard } from './discover-filters.js';
import { recentSearchesHTML, recordSearch } from './recent-searches.js';
import { trendingSectionHTML } from './discover-trending.js';

const SORTS = {
  popular: (a, b) => b.players - a.players,
  rating: (a, b) => (b.rating || 0) - (a.rating || 0) || b.ratingsCount - a.ratingsCount,
  newest: (a, b) => new Date(b.releaseDate) - new Date(a.releaseDate),
  name: (a, b) => a.title.localeCompare(b.title),
  gems: (a, b) => (Number(b.hiddenGem) - Number(a.hiddenGem)) || (b.rating || 0) - (a.rating || 0),
};

const SORT_LABELS = [
  ['popular', 'Most popular'], ['rating', 'Top rated'], ['newest', 'Newest first'], ['gems', 'Hidden gems first'], ['name', 'Name A–Z'],
];

export function sortGames(games, sort = 'popular') {
  return games.slice().sort(SORTS[sort] || SORTS.popular);
}

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function matchesCatalogQuery(game, query, state) {
  const q = normalize(query).trim();
  if (!q) return true;
  const creator = getCreator(game.creatorId, state);
  const genre = GENRE_MAP[game.genre];
  const hay = normalize([game.title, game.tagline, game.description, game.tags.join(' '), creator ? creator.name : '', genre ? genre.label : ''].join(' '));
  return q.split(/\s+/).every((term) => hay.includes(term));
}

export function filterCatalog(state, { genre = 'all', sort = 'popular', query = '' } = {}) {
  const filtered = GAMES.filter((g) => (genre === 'all' || g.genre === genre) && matchesCatalogQuery(g, query, state));
  return sortGames(filtered, sort);
}

export function catalogSkeleton(count = 6) {
  return `<div class="game-grid game-grid--skeleton" aria-hidden="true">${Array.from({ length: count }).map(() => `
    <div class="skeleton-card"><div class="skeleton skeleton-media"></div><div class="skeleton-card-body"><div class="skeleton skeleton-line" style="width:62%"></div><div class="skeleton skeleton-line" style="width:38%"></div><div class="skeleton skeleton-line" style="width:78%"></div></div></div>`).join('')}</div>`;
}

/* ------------------------------------------------------------------ Discover */

function dayOfYear(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  return Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start.getTime()) / 86400000);
}

function rotationGames(seed) {
  const start = (dayOfYear() * 3 + seed * 5 + 1) % GAMES.length;
  const picks = [];
  for (let i = 0; i < 4; i += 1) {
    const game = GAMES[(start + i * 5) % GAMES.length];
    if (game && !picks.includes(game)) picks.push(game);
  }
  return picks;
}

/* Browse by mood: four short mood rows, each a horizontal row of four real game cards. */
const MOODS = [
  { id: 'chill', label: 'Chill', icon: 'heart', blurb: 'Low-pressure worlds for a quiet session.', games: ['cozy-cafe', 'starlight-farm', 'dream-garden', 'deep-sea-odyssey'] },
  { id: 'fast', label: 'Fast', icon: 'zap', blurb: 'Quick rounds and high-speed runs.', games: ['tower-rush', 'speed-legends', 'neon-drift', 'byte-brawl'] },
  { id: 'spooky', label: 'Spooky', icon: 'moon', blurb: 'Playful scares and curious mysteries.', games: ['hollow-halls', 'mystery-mansion', 'pixel-detectives', 'dragons-keep'] },
  { id: 'friends', label: 'With friends', icon: 'users', blurb: 'Pick-up games that get the whole group in.', games: ['goal-rush', 'hoop-heroes', 'aqua-arena', 'adventure-islands'] },
];

function moodStripHTML(state) {
  return `
    <section class="mood-browse" aria-labelledby="mood-title" data-mood-strip>
      <div class="dsc-sec-head">
        <span class="dsc-sec-icon" aria-hidden="true">${icon('sparkles')}</span>
        <div>
          <h2 id="mood-title">Browse by mood</h2>
          <p>Four quick moods. Each row holds four real games from the catalog.</p>
        </div>
      </div>
      <div class="mood-rows">
        ${MOODS.map((mood) => `
          <div class="mood-block" data-mood="${esc(mood.id)}">
            <div class="mood-head">
              <h3>${icon(mood.icon)}${esc(mood.label)}</h3>
              <span>${esc(mood.blurb)}</span>
            </div>
            <div class="mood-row" role="list" aria-label="${esc(mood.label)} games">
              ${mood.games.map((id) => GAME_MAP[id]).filter(Boolean).map((game) => `<div class="mood-item" role="listitem">${discoverCard(game, state)}</div>`).join('')}
            </div>
          </div>`).join('')}
      </div>
    </section>`;
}

export function discoverView(ctx) {
  const state = ctx.state;
  const seed = state.rotationSeed || 0;
  const picks = rotationGames(seed);
  const gems = HIDDEN_GEM_IDS.map((id) => GAME_MAP[id]).filter(Boolean);
  const cats = usedCategories();
  const html = `
  <div class="page page--discover dsc-page">
    ${pageHead({
    eyebrow: 'DISCOVER',
    title: 'Find something unforgettable.',
    desc: 'Fresh picks, underrated worlds and a daily rotation that gives every experience a turn in the spotlight. Every listing is demonstration data until the live catalog connects.',
    actions: `<button class="btn btn-ghost" type="button" data-dsc-copy-link aria-label="Copy filters link" title="Copy a link that opens Discover with the filters in use now"><span data-icon>${icon('link')}</span><span class="dsc-copy-label">Copy filters link</span></button><button class="btn btn-primary" type="button" data-action="surprise-me" data-surprise-current>${icon('sparkles')} Surprise me</button>`,
  })}

    <section class="home-section dsc-section" id="discover-games" aria-labelledby="discover-games-title">
      <div class="dsc-sec-head">
        <span class="dsc-sec-icon" aria-hidden="true">${icon('compass')}</span>
        <div>
          <h2 id="discover-games-title">Explore all games</h2>
          <p>Pick a category, sort the list, or search by game name or category.</p>
        </div>
      </div>
      <div class="dsc-bar-wrap">${discoverBarHTML(cats, { initial: ctx.query })}</div>
      <div class="dsc-recent-wrap" id="dsc-recent-wrap">${recentSearchesHTML()}</div>
      <div id="catalog-grid" class="dsc-grid-wrap"></div>
    </section>

    ${moodStripHTML(state)}

    <section class="rotation-panel" aria-labelledby="rotation-title">
      <div class="rotation-glow" aria-hidden="true"></div>
      <div class="rotation-head">
        <div class="rotation-copy">
          <p class="eyebrow">${icon('refresh')} ORIGINAL FLIPPLAYD FEATURE</p>
          <h2 id="rotation-title">Discovery Rotation <span class="demo-tag">Round ${seed + 1}</span></h2>
          <p>Every day the spotlight moves. Different worlds get a turn beside the fan favorites, so smaller experiences still get discovered. Shuffle to preview another rotation.</p>
        </div>
        <div class="rotation-legend">
          <span>${icon('sparkles')} 4 rotating picks</span>
          <span>${icon('clock')} Refreshes daily</span>
          <span>${icon('heart')} Fair exposure for new creators</span>
          <button class="btn btn-ghost btn-sm rotation-shuffle" type="button" data-action="shuffle-rotation">${icon('shuffle')} Shuffle rotation</button>
        </div>
      </div>
      <div class="rotation-grid">
        ${picks.map((g, i) => `<div class="rotation-item" style="--rot-delay:${i * 60}ms">${gameCard(g, state)}</div>`).join('')}
      </div>
    </section>

    ${trendingSectionHTML()}

    <section class="gems-strip" aria-labelledby="gems-strip-title">
      <div class="gems-strip-copy">
        <span class="gems-strip-icon">${icon('sparkles')}</span>
        <div>
          <h2 id="gems-strip-title">Hidden Gems</h2>
          <p>Underrated experiences our community keeps coming back to. Lower player counts, huge heart.</p>
        </div>
        <a class="btn btn-ghost btn-sm" href="#/collection/hidden-gems">Open collection ${icon('arrow-right')}</a>
      </div>
      <div class="gems-strip-list">
        ${gems.map((g) => `<a class="gem-pill" href="#/game/${esc(g.id)}"><img src="${esc(g.image)}" alt="" loading="lazy"><span><strong>${esc(g.title)}</strong><small>${esc(g.tagline)}</small></span>${icon('chevron-right')}</a>`).join('')}
      </div>
    </section>

    <section class="home-section" aria-label="Featured collections">
      ${sectionHead('Featured Collections', { iconName: 'layers', color: '#a78bfa', subtitle: 'Curated starting points for whatever you are in the mood for.', href: '#/collections', linkLabel: 'All collections' })}
      <div class="collection-hub-row"><a class="btn btn-primary btn-sm" href="#/collections" data-collections-hub>${icon('layers')} Open the Collections hub ${icon('arrow-right')}</a><span>Big cards for every featured collection. Each one opens its own list of games.</span></div>
      <div class="collection-grid">${COLLECTIONS.slice(0, 3).map((c) => collectionCardHTML(c, state)).join('')}</div>
    </section>
  </div>`;

  return {
    title: 'Discover', html,
    mount(root) {
      return mountDiscover(root, ctx);
    },
  };
}

/* ------------------------------------------------------------------ Games catalog */

export function catalogView(ctx) {
  const state = ctx.state;
  const html = `
  <div class="page page--catalog">
    ${pageHead({
    eyebrow: 'GAMES',
    title: 'Browse every experience.',
    desc: `${GAMES.length} original worlds across ${GENRES.length} categories, from quick arcade rounds to slow cosy afternoons. Filter, sort and find your next favorite.`,
    actions: `<a class="btn btn-ghost" href="#/studio">${icon('wand')} Build your own</a><button class="btn btn-primary" type="button" data-action="surprise-me">${icon('shuffle')} Surprise me</button>`,
  })}
    <div class="catalog-toolbar-wrap dsc-bar-wrap--catalog">${discoverBarHTML(GENRES.map((g) => ({ ...g, count: GAMES.filter((game) => game.genre === g.slug).length })), { catalog: true, initial: ctx.query })}</div>
    <div id="catalog-grid" class="catalog-grid-wrap"></div>
    <div class="inline-note">${icon('info')}<div><strong>Demo catalog.</strong> These ${GAMES.length} experiences, their creators, ratings and player counts are sample entries. Live playable builds will appear here when the game catalog and runtime are connected.</div></div>
  </div>`;

  return {
    title: 'Games', html,
    mount(root) {
      return mountDiscover(root, ctx, {
        catalog: true,
        card: (game, st) => gameCard(game, st),
        filter: (p) => filterCatalog(store.state, { genre: p.cat, sort: p.sort, query: p.q }),
      });
    },
  };
}

/* ------------------------------------------------------------------ Search */

function searchEmptyQueryHTML(state) {
  const popular = sortGames(GAMES, 'popular').slice(0, 6);
  const creators = CREATORS.filter((c) => c.featured).slice(0, 3);
  return `
  <section class="search-section">
    <div class="search-trending-panel">
      <p class="eyebrow">${icon('flame')} TRENDING SEARCHES <span class="demo-tag">Demo</span></p>
      <div class="chip-row">${TRENDING.map((term) => `<button class="chip" type="button" data-search-term="${esc(term)}">${icon('search')} ${esc(term)}</button>`).join('')}</div>
      <p class="search-hint">Search by game title, creator, genre, feature or mood — try “cosy”, “racing”, “co-op” or “Skyline Labs”.</p>
    </div>
  </section>
  <section class="search-section">
    ${sectionHead('Popular right now', { iconName: 'flame', color: '#ff7a3d', subtitle: 'Not sure what to search for? Start with what players are enjoying.', href: '#/popular', linkLabel: 'See the chart' })}
    <div class="game-grid">${popular.map((g) => gameCard(g, state)).join('')}</div>
  </section>
  <section class="search-section">
    ${sectionHead('Creators to know', { iconName: 'sparkles', color: '#7c6cff', subtitle: 'Studios and makers building worlds on FlipPlayd.', href: '#/community', linkLabel: 'Community' })}
    <div class="creator-grid">${creators.map((c) => creatorCardHTML(c, state)).join('')}</div>
  </section>`;
}

function searchResultsHTML(query, state) {
  const res = searchAll(query, state);
  if (!res.total) {
    return emptyState({
      iconName: 'search', title: `No matches for “${esc(query)}”`,
      desc: 'Check the spelling or try a broader word like “racing”, “cosy”, “puzzle”, “arcade” or a creator name.',
      actions: '<button class="btn btn-primary" type="button" data-search-clear>Clear search</button><a class="btn btn-ghost" href="#/discover">Open Discover</a>',
    });
  }
  return `
  <div class="search-summary">
    <p class="eyebrow">SEARCH RESULTS</p>
    <h2>Results for “${esc(query)}”</h2>
    <p>${res.total} ${res.total === 1 ? 'match' : 'matches'} in the demo catalog: ${res.games.length} experiences, ${res.creators.length} creators and ${res.collections.length} collections.</p>
  </div>
  ${res.games.length ? `<section class="search-section" aria-label="Experiences">
    ${sectionHead('Experiences', { iconName: 'gamepad', color: '#2fd8ff', count: res.games.length })}
    <div class="game-grid">${res.games.map((g) => gameCard(g, state)).join('')}</div>
  </section>` : ''}
  ${res.creators.length ? `<section class="search-section" aria-label="Creators">
    ${sectionHead('Creators', { iconName: 'sparkles', color: '#7c6cff', count: res.creators.length })}
    <div class="creator-grid">${res.creators.map((c) => creatorCardHTML(c, state)).join('')}</div>
  </section>` : ''}
  ${res.collections.length ? `<section class="search-section" aria-label="Collections">
    ${sectionHead('Collections', { iconName: 'layers', color: '#ff7a3d', count: res.collections.length })}
    <div class="collection-grid">${res.collections.map((c) => collectionCardHTML(c, state)).join('')}</div>
  </section>` : ''}`;
}

export function searchView(ctx) {
  const initialQ = (ctx.query.q || '').trim();
  const state = ctx.state;
  const html = `
  <div class="page page--search">
    <section class="search-hero">
      <p class="eyebrow">SEARCH FLIPPLAYD</p>
      <h1>What do you want to play?</h1>
      <form class="search-big" id="search-page-form" role="search" autocomplete="off">
        <span class="search-big-icon">${icon('search')}</span>
        <input id="search-page-input" type="search" value="${esc(initialQ)}" placeholder="Search games, creators, collections or moods…" aria-label="Search games, creators and collections" data-focus-key="search-page-input">
        <button class="btn btn-primary" type="submit">Search</button>
      </form>
      <div class="search-trending-line">
        <span>Trending:</span>
        ${TRENDING.slice(0, 5).map((term) => `<button class="chip chip-sm" type="button" data-search-term="${esc(term)}">${esc(term)}</button>`).join('')}
      </div>
    </section>
    <div id="search-results" class="search-results" aria-live="polite">${initialQ.trim() ? searchResultsHTML(initialQ, state) : searchEmptyQueryHTML(state)}</div>
  </div>`;

  return {
    title: initialQ ? `Search: ${initialQ}` : 'Search', html,
    mount(root) {
      const input = root.querySelector('#search-page-input');
      const results = root.querySelector('#search-results');
      const form = root.querySelector('#search-page-form');
      if (!input || !results || !form) return undefined;
      let timer = null;
      let token = 0;
      const reduced = () => document.documentElement.classList.contains('reduce-motion');

      const syncUrl = (q) => {
        const clean = q.trim();
        try { window.history.replaceState(null, '', `#${buildPath('/search', clean ? { q: clean } : {})}`); } catch (err) { /* ignore */ }
      };
      const saveHistory = (q) => {
        if (recordSearch(q)) store.persist();
      };
      const render = (q, immediate = true) => {
        const clean = q.trim();
        token += 1;
        window.clearTimeout(timer);
        if (!clean) {
          results.innerHTML = searchEmptyQueryHTML(store.state);
          syncUrl('');
          return;
        }
        if (!immediate) {
          results.innerHTML = `<div class="search-loading" role="status"><span class="spinner"></span> Searching the demo catalog for “${esc(clean)}”…</div>${catalogSkeleton(4)}`;
          const my = token;
          timer = window.setTimeout(() => {
            if (my !== token) return;
            results.innerHTML = searchResultsHTML(input.value.trim(), store.state);
            syncUrl(input.value);
          }, 190);
          return;
        }
        results.innerHTML = searchResultsHTML(clean, store.state);
        syncUrl(clean);
      };
      let inputTimer = null;
      input.addEventListener('input', () => {
        window.clearTimeout(inputTimer);
        const value = input.value;
        if (!value.trim()) { render('', true); return; }
        inputTimer = window.setTimeout(() => render(value, false), 140);
      });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        render(input.value, true);
        saveHistory(input.value);
        if (reduced()) window.scrollTo({ top: 0, behavior: 'auto' });
      });
      root.addEventListener('click', (event) => {
        const termBtn = event.target.closest('[data-search-term]');
        if (termBtn) {
          input.value = termBtn.dataset.searchTerm || '';
          render(input.value, true);
          saveHistory(input.value);
          input.focus({ preventScroll: true });
          return;
        }
        const clearBtn = event.target.closest('[data-search-clear]');
        if (clearBtn) {
          input.value = '';
          render('', true);
          input.focus({ preventScroll: true });
        }
      });
      return () => { window.clearTimeout(timer); window.clearTimeout(inputTimer); };
    },
  };
}

/* ------------------------------------------------------------------ Popular */

export function popularView(ctx) {
  const state = ctx.state;
  const ranked = sortGames(GAMES, 'popular');
  const top5 = ranked.slice(0, 5);
  const trends = [18, 12, 9, 6, 4];
  const html = `
  <div class="page page--popular">
    ${pageHead({
    eyebrow: 'POPULAR',
    title: 'What everyone is playing.',
    desc: 'The busiest experiences in the FlipPlayd demo catalog, ranked by sample player counts. Try something new or see why the top worlds keep pulling people back.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('shuffle')} Open Discover</a><button class="btn btn-primary" type="button" data-action="surprise-me">${icon('sparkles')} Surprise me</button>`,
  })}
    <div class="chart-panel">
      <div class="chart-head">
        <div><p class="eyebrow">${icon('flame')} TRENDING CHART</p><h2>Top 5 right now</h2></div>
        <span class="demo-tag">Sample ranking</span>
      </div>
      <ol class="chart-list">
        ${top5.map((g, i) => {
    const creator = getCreator(g.creatorId, state);
    return `
        <li class="chart-row">
          <span class="chart-rank${i < 3 ? ' is-top' : ''}">${i + 1}</span>
          <a class="chart-thumb" href="#/game/${esc(g.id)}" aria-label="View ${esc(g.title)}"><img src="${esc(g.image)}" alt="" loading="lazy" decoding="async"></a>
          <div class="chart-info">
            <h3><a href="#/game/${esc(g.id)}">${esc(g.title)}</a></h3>
            <a class="chart-creator" href="#/creators/${esc(g.creatorId)}">${esc(creator ? creator.name : 'Creator')}</a>
            <div class="chart-tags">${g.tags.slice(0, 2).map((tag) => `<span class="chip chip-static chip-sm">${esc(tag)}</span>`).join('')}</div>
          </div>
          <div class="chart-stats">
            <span class="chart-players"><i class="dot dot-online"></i>${compact(g.players)} <small>playing · demo</small></span>
            <small class="chart-rating">${icon('star-fill')} ${g.rating != null ? g.rating.toFixed(1) : 'New'} · ${compact(g.ratingsCount)} ratings</small>
          </div>
          <div class="chart-trend">${icon('arrow-up')} ${trends[i]}%<small>demo trend</small></div>
          <div class="chart-actions">
            <button class="btn btn-primary btn-sm" type="button" data-action="play-game" data-id="${esc(g.id)}">${icon('play')} Play</button>
            <a class="btn btn-ghost btn-sm" href="#/game/${esc(g.id)}">Details</a>
          </div>
        </li>`;
  }).join('')}
      </ol>
      <p class="chart-footnote">${icon('info')} Rankings, player counts, ratings and trends are demonstration data. Live charts will use real presence and play events.</p>
    </div>

    <section class="home-section">
      ${sectionHead('Popular experiences', { iconName: 'gamepad', color: '#b9ff4b', subtitle: 'The top six worlds by demo player count.' })}
      <div class="game-grid">${ranked.slice(0, 6).map((g, i) => gameCard(g, state, { rank: i + 1 })).join('')}</div>
    </section>

    <section class="home-section">
      ${sectionHead('More to explore', { iconName: 'compass', color: '#2fd8ff', subtitle: 'Rising worlds outside the top six.', href: '#/games', linkLabel: 'Browse all games' })}
      <div class="game-grid">${ranked.slice(6, 12).map((g, i) => gameCard(g, state, { rank: i + 7 })).join('')}</div>
    </section>
  </div>`;
  return { title: 'Popular', html };
}

/* ------------------------------------------------------------------ Categories */

/* The eight category cards. Each card shows the game count and a row of matching games.
   The card head and the "See all" link open Discover filtered to that category. */
export function categoriesView() {
  const cards = CATEGORIES.map((cat) => {
    const games = cat.games.map((id) => GAME_MAP[id]).filter(Boolean).sort((a, b) => b.players - a.players);
    const total = games.length;
    const countText = `${total} ${total === 1 ? 'game' : 'games'}`;
    const filterHref = `#/discover?cat=${esc(cat.slug)}`;
    return `
      <article class="cat-card" data-cat-card="${esc(cat.slug)}" style="--cat-color:${esc(cat.color)}">
        <a class="cat-card-head" href="${filterHref}" data-cat-filter="${esc(cat.slug)}" aria-label="Filter Discover by ${esc(cat.label)} (${countText})">
          <span class="cat-card-icon" aria-hidden="true">${icon(cat.icon)}</span>
          <span class="cat-card-copy">
            <strong>${esc(cat.label)}</strong>
            <small>${esc(cat.blurb)}</small>
          </span>
          <span class="cat-card-meta"><span class="cat-card-count">${countText}</span><span class="cat-card-go" aria-hidden="true">${icon('arrow-right')}</span></span>
        </a>
        <div class="cat-card-games" role="list" aria-label="${esc(cat.label)} games">
          ${games.slice(0, 4).map((g) => `<a class="cat-game" role="listitem" href="#/game/${esc(g.id)}"><span class="cat-game-art"><img src="${esc(g.image)}" alt="" loading="lazy" decoding="async" width="240" height="150"></span><span class="cat-game-name">${esc(g.title)}</span></a>`).join('')}
        </div>
        <a class="cat-card-more" href="${filterHref}">See all ${countText} in ${esc(cat.label)} ${icon('arrow-right')}</a>
      </article>`;
  }).join('');
  const html = `
  <div class="page page--categories">
    ${pageHead({
    eyebrow: 'CATEGORIES',
    title: 'Pick a category. Find your game.',
    desc: 'Eight categories, real games in each. Pick a category to open Discover filtered to it, or open a game from its row.',
    actions: `<a class="btn btn-ghost" href="#/games">${icon('gamepad')} All games</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}
    <div class="cat-grid">${cards}</div>
  </div>`;
  return { title: 'Categories', html };
}

export function categoryView(ctx) {
  const state = ctx.state;
  const slug = ctx.params.slug;
  const siteCat = CATEGORY_MAP[slug] || null;
  const genre = siteCat || GENRE_MAP[slug];
  if (!genre) {
    return {
      title: 'Category not found',
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'alert', title: 'That category does not exist',
        desc: `There is no category called “${esc(slug)}” in the demo catalog. Try browsing all categories instead.`,
        actions: '<a class="btn btn-primary" href="#/categories">All categories</a><a class="btn btn-ghost" href="#/games">Browse all games</a>',
      })}</div>`,
    };
  }
  const baseGames = () => (siteCat
    ? siteCat.games.map((id) => GAME_MAP[id]).filter(Boolean)
    : GAMES.filter((g) => g.genre === genre.slug));
  const games = sortGames(baseGames(), 'popular');
  const chips = siteCat ? CATEGORIES : GENRES;
  const html = `
  <div class="page page--category" style="--cat-color:${esc(genre.color)}">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/categories">Categories</a>${icon('chevron-right')}<span aria-current="page">${esc(genre.label)}</span></nav>
    <header class="category-hero">
      <span class="category-hero-icon">${icon(genre.icon)}</span>
      <div class="category-hero-copy">
        <p class="eyebrow">CATEGORY</p>
        <h1>${esc(genre.label)}</h1>
        <p>${esc(genre.blurb)} ${games.length} ${games.length === 1 ? 'game' : 'games'} in the demo catalog.</p>
      </div>
      <label class="catalog-sort category-hero-sort">
        <span class="sr-only">Sort experiences</span>${icon('sort')}
        <select class="input input-select" id="category-sort">${SORT_LABELS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
      </label>
    </header>
    <div class="genre-chips" role="group" aria-label="Other categories">
      ${chips.map((g) => `<a class="chip${g.slug === slug ? ' is-active' : ''}" href="#/category/${esc(g.slug)}" ${g.slug === slug ? 'aria-current="page"' : ''}>${icon(g.icon)} ${esc(g.label)}</a>`).join('')}
    </div>
    <div id="category-grid">${gameGrid(games, state)}</div>
  </div>`;

  return {
    title: genre.label, html,
    mount(root) {
      const sortEl = root.querySelector('#category-sort');
      const gridEl = root.querySelector('#category-grid');
      if (!sortEl || !gridEl) return;
      sortEl.addEventListener('change', () => {
        const list = sortGames(baseGames(), sortEl.value);
        gridEl.innerHTML = `<div class="game-grid">${list.map((g) => gameCard(g, store.state)).join('')}</div>`;
        gridEl.classList.remove('is-refreshing');
        void gridEl.offsetWidth;
        gridEl.classList.add('is-refreshing');
      });
    },
  };
}

/* ------------------------------------------------------------------ Collections */

export function collectionsView(ctx) {
  const state = ctx.state;
  const html = `
  <div class="page page--collections">
    ${pageHead({
    eyebrow: 'COLLECTIONS',
    title: 'Playlists for whole worlds.',
    desc: 'Hand-picked groups of experiences built around a mood, a moment or a type of night. Save the ones you like and they will be waiting in your collections.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}
    <div class="collection-grid">${COLLECTIONS.map((c) => collectionCardHTML(c, state)).join('')}</div>
    <div class="inline-note">${icon('info')}<div><strong>Curated by the FlipPlayd team (demo).</strong> Collections are editable starting points. Community-made collections will arrive with accounts and sharing tools.</div></div>
  </div>`;
  return { title: 'Collections', html };
}

export function collectionView(ctx) {
  const state = ctx.state;
  const col = COLLECTION_MAP[ctx.params.id];
  if (!col) {
    return {
      title: 'Collection not found',
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'layers', title: 'Collection not found',
        desc: 'This featured collection is not in the demo catalog. It may have been renamed or removed.',
        actions: '<a class="btn btn-primary" href="#/collections">All collections</a><a class="btn btn-ghost" href="#/discover">Open Discover</a>',
      })}</div>`,
    };
  }
  const games = listGames(col.games);
  const saved = state.collectionsSaved.includes(col.id);
  const html = `
  <div class="page page--collection" style="--col-accent:${esc(col.accent)}">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/collections">Collections</a>${icon('chevron-right')}<span aria-current="page">${esc(col.title)}</span></nav>
    <section class="collection-hero">
      <img src="${esc(col.image)}" alt="" class="collection-hero-bg" loading="eager" decoding="async">
      <span class="collection-hero-shade" aria-hidden="true"></span>
      <div class="collection-hero-content">
        <span class="hero-flag">${icon('sparkles')} ${esc(col.tag)}</span>
        <h1>${esc(col.title)}</h1>
        <p>${esc(col.description)}</p>
        <div class="collection-hero-meta">
          <span>${icon('layers')} ${games.length} experiences</span>
          <span>${icon('bookmark')} ${compact(col.saves)} saves (demo)</span>
          <span>${icon('clock')} Updated ${esc(new Date(col.updated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }))}</span>
          ${demoTag()}
        </div>
        <div class="collection-hero-actions">
          <button class="btn ${saved ? 'btn-primary' : 'btn-hero-ghost'} btn-lg" type="button" data-action="save-collection" data-id="${esc(col.id)}" aria-pressed="${saved}">${icon(saved ? 'bookmark-fill' : 'bookmark')} ${saved ? 'Saved to your collections' : 'Save collection'}</button>
          <button class="btn btn-hero-ghost btn-lg" type="button" data-action="share-page">${icon('share')} Share</button>
        </div>
      </div>
    </section>
    <section class="home-section">
      ${sectionHead(`Experiences in ${col.title}`, { iconName: 'gamepad', color: col.accent, count: games.length, subtitle: 'Open any world for details, reviews and the demo launcher.' })}
      ${games.length ? gameGrid(games, state) : emptyState({ iconName: 'layers', title: 'This collection is empty', desc: 'Games will appear here when they are added.', actions: '<a class="btn btn-primary" href="#/games">Browse all games</a>' })}
    </section>
  </div>`;
  return { title: col.title, html };
}
