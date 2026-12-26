// FlipPlayd — discovery, catalog, search, charts, categories and collections.

import {
  icon, esc, gameCard, gameGrid, sectionHead, pageHead, emptyState, genreOf, compact, listGames,
} from '../ui.js';
import {
  GAMES, GAME_MAP, GENRES, GENRE_MAP, HIDDEN_GEM_IDS, COLLECTIONS, COLLECTION_MAP, CATEGORIES, CATEGORY_MAP,
} from '../data/games.js';
import { CREATORS, USERS } from '../data/social.js';
import { TRENDING, searchAll } from '../search.js';
import { store } from '../store.js';
import { buildPath, refresh } from '../router.js';
import { toast } from '../toast.js';
import { creatorCardHTML, collectionCardHTML, collectionStripHTML, creatorName } from '../components.js';
import { usedCategories, discoverBarHTML, mountDiscover, discoverCard, readFilterPatch, saveSearchFilters, readSearchTag } from './discover-filters.js';
import { tagRowHTML } from './game-tags.js';
import { TAG_MAP } from '../data/games.js';
import { recentSearchesHTML, recordSearch, removeSearch, clearSearchHistory } from './recent-searches.js';
import { readPlays } from './home-most-played.js';
import { getRecent } from '../store.js';
import { categoryInfo, inCategory } from './discover-filters.js';
import { trendingSectionHTML } from './discover-trending.js';
import { collectionProgressHTML, playUnplayedHTML } from './collection-progress.js';
import { bestRatedSectionHTML, meetsMinRating, MIN_RATING_OPTIONS, readMinRating } from './discover-best.js';
import { readRatings } from './game-rating.js';
import { readCustomCollections, getCustomCollection, setCustomCollectionCover, customCollectionCardHTML, customCollectionOrderHTML, bindCustomCollectionActions, collectionImportHTML } from './custom-collections.js';
import { searchMineToggleHTML, saveSearchMine, mineSectionsHTML } from './search-mine.js';
import { genreSpotlightBandHTML } from './genre-spotlight.js';
import { discoverBecauseSection } from './discover-because.js';
import { discoverFollowTagsSection } from './discover-follow-tags.js';
import { discoverRecentTagsSection } from './discover-recent-tags.js';
import { printListHTML, printButtonHTML, mountCollectionPrint } from './collection-print.js';
import { trendingTagsHTML, newForYouSection } from './discover-new-for-you.js';

const byName = (a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
const SORTS = {
  popular: byName,
  rating: byName,
  newest: byName,
  name: byName,
  gems: byName,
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
  const genre = GENRE_MAP[game.genre];
  const hay = normalize([game.title, genre ? genre.label : '', CATEGORIES.filter((c) => c.games.includes(game.id)).map((c) => c.label).join(' ')].join(' '));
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

/* Two extra Discover rows: "New this week" and "Hidden gems".
   The catalog has no release dates, play counts or ratings yet, so both rows just
   take the first eight catalog entries. */
export function discoverRowsHTML(state = store.state) {
  const newest = GAMES.slice(0, 8);
  const gems = GAMES.filter((g) => HIDDEN_GEM_IDS.includes(g.id)).slice(0, 8);
  const row = (key, title, sub, iconName, color, list) => `
    <section class="dsc-row" data-discover-row="${key}" aria-labelledby="dsc-row-${key}">
      ${sectionHead(title, { iconName, color, subtitle: sub })}
      <div class="dsc-row-rail">${list.map((g) => `<div class="dsc-row-item">${gameCard(g, state)}</div>`).join('')}</div>
    </section>`;
  return `
    ${row('new-this-week', 'New this week', 'Fresh releases from the catalog.', 'sparkles', '#2fd8ff', newest)}
    ${row('hidden-gems', 'Hidden gems', 'Small worlds worth a closer look.', 'gem', '#ffb84d', gems)}
    <p class="dsc-row-meta" data-dsc-row-meta>${esc(newest.length ? `${newest.length} new this week` : 'Nothing new yet')} · ${gems.length} hidden gems</p>`;
}

/* "Your collections" row on Discover: the collections the player made on this device.
   Returns '' when there are none, so the row stays hidden. */
function yourCollectionsRowHTML() {
  const customs = readCustomCollections();
  if (!customs.length) return '';
  return `
    <section class="home-section dsc-your-cols" data-discover-collections aria-labelledby="dsc-your-cols-title">
      <div class="section-head">
        <div class="section-head-copy">
          <h2 id="dsc-your-cols-title"><span class="section-head-icon" style="--sh-color:#16b889">${icon('user')}</span>Your collections<span class="section-count">${customs.length}</span></h2>
          <p>Collections you made. They stay on this device.</p>
        </div>
        <a class="see-all" href="#/collections">All collections ${icon('arrow-right')}</a>
      </div>
      <div class="your-col-row" data-your-collections-grid>
        ${customs.map((c) => {
    const count = (c.games || []).length;
    return `
        <article class="panel your-col-card" data-your-col-card="${esc(c.id)}">
          <span class="your-col-art placeholder-art" aria-hidden="true">${icon('layers')}</span>
          <div class="your-col-copy">
            <h3>${esc(c.name)}</h3>
            <p>${count} ${count === 1 ? 'game' : 'games'}</p>
          </div>
          <a class="btn btn-primary btn-sm your-col-open" href="#/collection/${esc(c.id)}">Open ${icon('arrow-right')}</a>
        </article>`;
  }).join('')}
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
    desc: 'Fresh picks, underrated worlds and a daily rotation that gives every experience a turn in the spotlight.',
    actions: `<a class="btn btn-ghost" href="#/compare">${icon('sliders')} Compare games</a><button class="btn btn-ghost" type="button" data-dsc-copy-link aria-label="Copy filters link" title="Copy a link that opens Discover with the filters in use now"><span data-icon>${icon('link')}</span><span class="dsc-copy-label">Copy filters link</span></button><button class="btn btn-primary" type="button" data-action="surprise-me" data-surprise-current>${icon('sparkles')} Surprise me</button>`,
      })}

    ${yourCollectionsRowHTML()}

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

    ${trendingTagsHTML()}

    ${genreSpotlightBandHTML(state)}

    ${bestRatedSectionHTML(state)}

    ${discoverBecauseSection(getRecent(), state)}

    ${discoverFollowTagsSection(state)}

    ${discoverRecentTagsSection()}

    ${newForYouSection(state)}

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

    ${discoverRowsHTML(state)}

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
        ${gems.map((g) => `<a class="gem-pill" href="#/game/${esc(g.id)}"><span class="gem-pill-art placeholder-art" aria-hidden="true"></span><span><strong>${esc(g.title)}</strong><small>${esc(genreOf(g.genre).label)}</small></span>${icon('chevron-right')}</a>`).join('')}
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
    desc: `${GAMES.length} entries across ${GENRES.length} genres, from quick arcade rounds to slow cosy afternoons. Filter, sort and find your next favorite.`,
    actions: `<button class="btn btn-primary" type="button" data-action="surprise-me">${icon('shuffle')} Surprise me</button>`,
  })}
    <p class="catalog-all-link"><a class="btn btn-ghost btn-sm" href="#/all">${icon('list')} All games: one A–Z list</a></p>
    <div class="catalog-toolbar-wrap dsc-bar-wrap--catalog">${discoverBarHTML(GENRES.map((g) => ({ ...g, count: GAMES.filter((game) => game.genre === g.slug).length })), { catalog: true, initial: ctx.query })}</div>
    <div id="catalog-grid" class="catalog-grid-wrap"></div>
  </div>`;

  return {
    title: 'Games', html,
    mount(root) {
      return mountDiscover(root, ctx, {
        catalog: true,
        card: (game, st) => gameCard(game, st),
        filter: (p) => filterCatalog(store.state, { genre: p.cat, sort: p.sort, query: p.q }).filter((g) => meetsMinRating(g, p.min)),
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
      <p class="eyebrow">${icon('flame')} TRENDING SEARCHES</p>
      <div class="chip-row">${TRENDING.map((term) => `<button class="chip" type="button" data-search-term="${esc(term)}">${icon('search')} ${esc(term)}</button>`).join('')}</div>
      <p class="search-hint">Search by game title, creator, genre or collection — try “racing”, “cosy”, “mystery” or “hidden gems”.</p>
    </div>
  </section>
  <section class="search-section">
    ${sectionHead('Popular right now', { iconName: 'flame', color: '#ff7a3d', subtitle: 'Not sure what to search for? Start with these games.', href: '#/popular', linkLabel: 'See the chart' })}
    <div class="game-grid">${popular.map((g) => gameCard(g, state)).join('')}</div>
  </section>
  <section class="search-section">
    ${sectionHead('Creators to know', { iconName: 'sparkles', color: '#7c6cff', subtitle: 'Creators and makers building worlds on FlipPlayd.', href: '#/community', linkLabel: 'Community' })}
    <div class="creator-grid">${creators.map((c) => creatorCardHTML(c, state)).join('')}</div>
  </section>`;
}

/* ------------------------------------------------------------------ Search page (#/search)
   Results can be sorted by name, most played (your plays) and newest, and filtered by
   category chips. Picks stay in memory for this visit and in the URL (?sort=&cat=). */

const SEARCH_SORTS = [
  ['relevance', 'Best match'],
  ['name', 'A to Z'],
  ['played', 'Most played'],
  ['favorited', 'Most favorited'],
];
const SEARCH_SORT_KEYS = SEARCH_SORTS.map(([key]) => key);

/* How many players favorited each game: the site player profiles plus your own favorites. */
function favoriteCounts(state = store.state) {
  const counts = {};
  USERS.forEach((u) => (u.favoriteGames || []).forEach((id) => { if (GAME_MAP[id]) counts[id] = (counts[id] || 0) + 1; }));
  (state && Array.isArray(state.favorites) ? state.favorites : []).forEach((id) => { if (GAME_MAP[id]) counts[id] = (counts[id] || 0) + 1; });
  return counts;
}

let searchPicks = { sort: 'relevance', cat: 'all', genre: 'all', min: '', tag: 'all' };
const GENRE_CHIPS = GENRES.map((g) => ({ slug: g.slug, label: g.label, icon: g.icon, color: g.color }));
function genreChipInfo(slug) {
  return GENRE_CHIPS.find((g) => g.slug === slug) || GENRE_MAP[slug] || null;
}
function readGenreChip(value) {
  return value && genreChipInfo(value) ? value : 'all';
}
function tagInfo(slug) {
  return TAG_MAP[slug] || { slug, label: slug };
}

/* Sort the games of a search:
   'name'      A to Z by title
   'played'    games with plays saved in this browser first, most plays on top; the rest A to Z
   'favorited' games with the most favorites first (site player profiles and your favorites)
   'relevance' the best-match order from the search */
export function sortSearchGames(games, sort = 'relevance', plays = readPlays()) {
  const list = games.slice();
  if (sort === 'name') {
    return list.sort(function (a, b) { return a.title.localeCompare(b.title) || a.id.localeCompare(b.id); });
  }
  if (sort === 'favorited') {
    const favs = favoriteCounts();
    return list.sort(function (a, b) {
      return ((favs[b.id] || 0) - (favs[a.id] || 0)) || String(a.title).localeCompare(String(b.title)) || a.id.localeCompare(b.id);
    });
  }
  if (sort === 'played') {
    /* Your plays first (most to least), then the games you have not played, in A to Z order. */
    const mine = [];
    const rest = [];
    for (let i = 0; i < list.length; i += 1) {
      const g = list[i];
      const n = plays ? Number(plays[g.id]) : 0;
      if (n > 0) mine.push({ g: g, n: n }); else rest.push(g);
    }
    mine.sort(function (a, b) { return b.n - a.n; });
    rest.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    const out = [];
    for (let i = 0; i < mine.length; i += 1) out.push(mine[i].g);
    for (let i = 0; i < rest.length; i += 1) out.push(rest[i]);
    return out;
  }
  return list.slice();
}

/* Three titles to try when nothing matches. The catalog titles are all "Untitled", so each
   title also shows its genre to tell them apart. */
function noMatchHTML(games, state) {
  const list = games.slice(0, 3);
  return `
  <div class="empty-state search-no-match" data-search-no-match>
    <span class="empty-icon">${icon('search')}</span>
    <h2>No games match</h2>
    <p>${list.length ? 'No games match your search and filters. Try one of these titles:' : 'No games match your search. Clear the search or try a broader word.'}</p>
    ${list.length ? `<ul class="snm-try" aria-label="Titles to try">${list.map((g) => `<li><a class="snm-try-link" href="#/game/${esc(g.id)}">${icon('gamepad')}<span>${esc(g.title)}</span><small>${esc(genreOf(g.genre).label)}</small></a></li>`).join('')}</ul>` : ''}
    <div class="empty-actions"><button class="btn btn-primary" type="button" data-search-clear>Clear search</button><button class="btn btn-ghost" type="button" data-search-reset>Reset filters</button></div>
  </div>`;
}

function searchResultsHTML(query, state, picks = searchPicks) {
  const plays = readPlays();
  const ratings = readRatings();
  const res = searchAll(query, state);
  const sort = SEARCH_SORT_KEYS.includes(picks.sort) ? picks.sort : 'relevance';
  const cat = picks.cat && categoryInfo(picks.cat) ? picks.cat : 'all';
  const allGames = res.games;
  const genre = readGenreChip(picks.genre);
  const min = readMinRating(picks.min);
  const tag = readSearchTag(picks.tag);
  const base = allGames.filter((g) => inCategory(g, cat) && (genre === 'all' || g.genre === genre) && (tag === 'all' || (Array.isArray(g.tags) && g.tags.includes(tag))) && meetsMinRating({ ...g, rating: Number(ratings[g.id]) || 0 }, min));
  const games = sortSearchGames(base, sort, plays);
  const isDefault = sort === 'relevance' && cat === 'all' && genre === 'all' && !min && tag === 'all';
  /* Category chips: only the categories that hold at least one game in these results. */
  const cats = usedCategories().filter((c) => allGames.some((g) => inCategory(g, c.slug)));
  const sortLabel = (SEARCH_SORTS.find(([key]) => key === sort) || SEARCH_SORTS[0])[1];
  const catInfo = cat === 'all' ? null : categoryInfo(cat);
  const genreInfo = genre === 'all' ? null : genreChipInfo(genre);
  /* The count always starts with the number of games shown: "N games". */
  const gamesWord = games.length === 1 ? 'game' : 'games';
  let countText = `${games.length} ${gamesWord}`;
  if (cat !== 'all') countText += ` in ${catInfo ? catInfo.label : 'this category'}`;
  if (genre !== 'all') countText += ` in ${genreInfo ? genreInfo.label : 'this genre'}`;
  if (tag !== 'all') countText += ` tagged #${tagInfo(tag).label}`;
  if (min) countText += ` rated ${min}+`;
  return `
  <div class="search-summary">
    <p class="eyebrow">SEARCH RESULTS</p>
    <h2>Results for “${esc(query)}”</h2>
    <p>${res.total} ${res.total === 1 ? 'match' : 'matches'}: ${res.games.length} games, ${res.creators.length} creators and ${res.collections.length} collections.</p>
  </div>
  <div class="sbar" data-search-bar>
    <div class="sbar-selects" data-search-selects>
      <label class="sbar-field"><span class="sbar-label">${icon('tag')} Genre</span>
        <select class="input input-select input-sm search-select" data-search-select="genre" aria-label="Genre">
          <option value="all"${genre === 'all' ? ' selected' : ''}>All genres</option>
          ${GENRES.map((g) => `<option value="${esc(g.slug)}"${genre === g.slug ? ' selected' : ''}>${esc(g.label)}</option>`).join('')}
        </select>
      </label>
      <label class="sbar-field"><span class="sbar-label">${icon('star-fill')} Min rating</span>
        <select class="input input-select input-sm search-select" data-search-select="rating" aria-label="Minimum rating">
          ${MIN_RATING_OPTIONS.map(([value, label]) => `<option value="${esc(value)}"${min === value ? ' selected' : ''}>${esc(value ? `${label} stars` : label)}</option>`).join('')}
        </select>
      </label>
      <label class="sbar-field"><span class="sbar-label">${icon('sort')} Sort</span>
        <select class="input input-select input-sm search-select" data-search-select="sort" aria-label="Sort results">
          ${SEARCH_SORTS.map(([key, label]) => `<option value="${key}"${sort === key ? ' selected' : ''}>${esc(label)}</option>`).join('')}
        </select>
      </label>
    </div>
    <div class="sbar-cats" role="group" aria-label="Filter results by category">
      <button class="chip chip-sm sbar-cat${cat === 'all' ? ' is-active' : ''}" type="button" data-search-cat="all" aria-pressed="${cat === 'all'}">${icon('grid')} All</button>
      ${cats.map((c) => `<button class="chip chip-sm sbar-cat${cat === c.slug ? ' is-active' : ''}" type="button" data-search-cat="${esc(c.slug)}" aria-pressed="${cat === c.slug}"><i class="dsc-chip-dot" style="background:${esc(c.color || '#16b889')}"></i>${esc(c.label)}<span class="sbar-cat-n">${allGames.filter((g) => inCategory(g, c.slug)).length}</span></button>`).join('')}
    </div>
    <div class="sbar-tags" role="group" aria-label="Filter results by tag" data-search-tags>${tagRowHTML(tag, { attr: 'data-search-tag', allAttr: 'data-search-tag-all' })}</div>
    <div class="sbar-foot">
      <p class="sbar-count" role="status" aria-live="polite">${countText} · ${esc(sortLabel)}${sort === 'played' ? ' (plays saved in this browser)' : ''}${sort === 'favorited' ? ' (favorites on FlipPlayd and in this browser)' : ''}</p>
      <button class="sbar-reset" type="button" data-search-reset ${isDefault && games.length ? 'hidden' : ''}>${icon('x')} Reset sort and filter</button>
    </div>
  </div>
  <section class="search-section" aria-label="Experiences">
    ${sectionHead('Experiences', { iconName: 'gamepad', color: '#2fd8ff', count: games.length })}
    ${games.length
    ? `<div class="game-grid" data-search-grid data-search-order="${esc(games.map((g) => g.id).join(' '))}">${games.map((g) => searchGameCard(g, state, plays)).join('')}</div>`
    : noMatchHTML((genre !== 'all' ? GAMES.filter((g) => g.genre === genre) : (allGames.length ? allGames : GAMES)).slice(0, 3), state)}
  </section>
  ${res.creators.length ? `<section class="search-section" aria-label="Creators">
    ${sectionHead('Creators', { iconName: 'sparkles', color: '#7c6cff', count: res.creators.length })}
    <div class="creator-grid">${res.creators.map((c) => creatorCardHTML(c, state)).join('')}</div>
  </section>` : ''}
  ${res.collections.length ? `<section class="search-section" aria-label="Collections">
    ${sectionHead('Collections', { iconName: 'layers', color: '#ff7a3d', count: res.collections.length })}
    <div class="collection-grid">${res.collections.map((c) => collectionCardHTML(c, state)).join('')}</div>
  </section>` : ''}${mineSectionsHTML(query)}`;
}

/* A game card for the search results, with a small "Your plays" line when the game was played. */
function searchGameCard(game, state, plays) {
  const n = Number(plays && plays[game.id]) || 0;
  const card = gameCard(game, state);
  if (!n) return card;
  const badge = `<span class="sres-plays" title="Plays saved in this browser">${icon('play')} Your plays: ${n}</span>`;
  return card.replace(/<\/article>\s*$/, `${badge}</article>`);
}

export function searchView(ctx) {
  const initialQ = (ctx.query.q || '').trim();
  const state = ctx.state;
  /* The saved genre, minimum rating and sort come back after a reload. */
  const savedRaw = readFilterPatch().search;
  const saved = savedRaw && typeof savedRaw === 'object' && !Array.isArray(savedRaw) ? savedRaw : {};
  searchPicks = {
    sort: SEARCH_SORT_KEYS.includes(saved.sort) ? saved.sort : 'relevance',
    cat: saved.cat && categoryInfo(saved.cat) ? saved.cat : 'all',
    genre: readGenreChip(saved.genre),
    min: readMinRating(saved.min),
    tag: readSearchTag(saved.tag),
  };
  /* Sort and category can come from the address: #/search?q=racing&sort=newest&cat=racing */
  const qSort = SEARCH_SORT_KEYS.includes(ctx.query.sort) ? ctx.query.sort : null;
  const qCat = ctx.query.cat && categoryInfo(ctx.query.cat) ? ctx.query.cat : null;
  const qGenre = ctx.query.genre ? readGenreChip(ctx.query.genre) : null;
  const qMin = ctx.query.min != null ? readMinRating(ctx.query.min) : null;
  const qTag = ctx.query.tag ? readSearchTag(ctx.query.tag) : null;
  if (qSort) searchPicks.sort = qSort;
  if (qCat) searchPicks.cat = qCat;
  if (qGenre) searchPicks.genre = qGenre;
  if (qMin != null) searchPicks.min = qMin;
  if (qTag) searchPicks.tag = qTag;
  const html = `
  <div class="page page--search">
    <section class="search-hero">
      <p class="eyebrow">SEARCH FLIPPLAYD</p>
      <h1>What do you want to play?</h1>
      <form class="search-big" id="search-page-form" role="search" autocomplete="off">
        <span class="search-big-icon">${icon('search')}</span>
        <input id="search-page-input" type="search" value="${esc(initialQ)}" placeholder="Search games, creators, collections or moods…" aria-label="Search games, creators and collections" data-focus-key="search-page-input" autocomplete="off" spellcheck="false" enterkeyhint="search">
        <button class="btn btn-primary" type="submit">Search</button>
      </form>
      <div class="search-trending-line">
        <span>Trending:</span>
        ${TRENDING.slice(0, 5).map((term) => `<button class="chip chip-sm" type="button" data-search-term="${esc(term)}">${esc(term)}</button>`).join('')}
      </div>
      ${searchMineToggleHTML()}
    </section>
    <div class="dsc-recent-wrap" id="search-recent-wrap">${recentSearchesHTML()}</div>
    <div id="search-results" class="search-results" aria-live="polite">${initialQ.trim() ? searchResultsHTML(initialQ, state) : searchEmptyQueryHTML(state)}</div>
  </div>`;

  return {
    title: initialQ ? `Search: ${initialQ}` : 'Search', html,
    mount(root) {
      const input = root.querySelector('#search-page-input');
      const results = root.querySelector('#search-results');
      const form = root.querySelector('#search-page-form');
      const recentWrap = root.querySelector('#search-recent-wrap');
      if (!input || !results || !form) return undefined;
      let timer = null;
      let token = 0;
      let lastQuery = initialQ;
      const reduced = () => document.documentElement.classList.contains('reduce-motion');

      const syncUrl = (q) => {
        const clean = q.trim();
        saveSearchFilters(searchPicks);
        const query = {};
        if (clean) query.q = clean;
        if (clean && searchPicks.sort !== 'relevance') query.sort = searchPicks.sort;
        if (clean && searchPicks.cat !== 'all') query.cat = searchPicks.cat;
        if (clean && searchPicks.genre !== 'all') query.genre = searchPicks.genre;
        if (clean && searchPicks.min) query.min = searchPicks.min;
        if (clean && searchPicks.tag !== 'all') query.tag = searchPicks.tag;
        try { window.history.replaceState(null, '', `#${buildPath('/search', query)}`); } catch (err) { /* ignore */ }
      };
      /* Recent searches show only while the search box is empty. */
      const syncRecent = () => {
        if (!recentWrap) return;
        recentWrap.innerHTML = recentSearchesHTML();
        const card = recentWrap.querySelector('[data-recent-searches]');
        const has = Boolean(card && card.querySelector('[data-recent-search]'));
        if (card) card.hidden = !has || input.value.trim() !== '';
      };
      const saveHistory = (q) => {
        /* recordSearch saves the word itself in flipplayd:searches:v1. */
        recordSearch(q);
        syncRecent();
      };
      const render = (q, immediate = true) => {
        const clean = q.trim();
        lastQuery = clean;
        token += 1;
        window.clearTimeout(timer);
        if (!clean) {
          results.innerHTML = searchEmptyQueryHTML(store.state);
          syncUrl('');
          return;
        }
        if (!immediate) {
          results.innerHTML = `<div class="search-loading" role="status"><span class="spinner"></span> Searching for “${esc(clean)}”…</div>${catalogSkeleton(4)}`;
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
        syncRecent();
        if (!value.trim()) { render('', true); return; }
        searchPicks.cat = 'all'; /* a new search starts without the old category filter */
        searchPicks.genre = 'all'; /* and without the old genre chip */
        searchPicks.min = ''; /* and without the old minimum rating */
        searchPicks.tag = 'all'; /* and without the old tag chip */
        inputTimer = window.setTimeout(() => render(value, false), 140);
      });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        /* A search sent with the button or Enter wins over the typing timer of the last letter. */
        window.clearTimeout(inputTimer);
        window.clearTimeout(timer);
        searchPicks.cat = 'all'; /* a new search starts without the old category filter */
        searchPicks.genre = 'all'; /* and without the old genre chip */
        searchPicks.min = ''; /* and without the old minimum rating */
        searchPicks.tag = 'all'; /* and without the old tag chip */
        render(input.value, true);
        saveHistory(input.value);
        if (reduced()) window.scrollTo({ top: 0, behavior: 'auto' });
      });
      const onResultsClick = (event) => {
        const sortBtn = event.target.closest('[data-search-sort]');
        if (sortBtn) {
          searchPicks.sort = SEARCH_SORT_KEYS.includes(sortBtn.dataset.searchSort) ? sortBtn.dataset.searchSort : 'relevance';
          render(lastQuery || input.value, true);
          const again = results.querySelector('[data-search-sort].is-active');
          if (again) again.focus({ preventScroll: true });
          return;
        }
        const catBtn = event.target.closest('[data-search-cat]');
        if (catBtn) {
          searchPicks.cat = catBtn.dataset.searchCat && categoryInfo(catBtn.dataset.searchCat) ? catBtn.dataset.searchCat : 'all';
          render(lastQuery || input.value, true);
          const again = results.querySelector('[data-search-cat].is-active');
          if (again) again.focus({ preventScroll: true });
          return;
        }
        const genreBtn = event.target.closest('[data-search-genre]');
        if (genreBtn) {
          searchPicks.genre = readGenreChip(genreBtn.dataset.searchGenre);
          render(lastQuery || input.value, true);
          const again = results.querySelector('[data-search-genre].is-active');
          if (again) again.focus({ preventScroll: true });
          return;
        }
        const tagBtn = event.target.closest('[data-search-tag], [data-search-tag-all]');
        if (tagBtn) {
          searchPicks.tag = readSearchTag(tagBtn.dataset.searchTag || 'all');
          render(lastQuery || input.value, true);
          const again = results.querySelector('[data-search-tag].is-active, [data-search-tag-all].is-active');
          if (again) again.focus({ preventScroll: true });
          return;
        }
        const resetBtn = event.target.closest('[data-search-reset]');
        if (resetBtn) {
          searchPicks = { sort: 'relevance', cat: 'all', genre: 'all', min: '', tag: 'all' };
          render(lastQuery || input.value, true);
          const again = results.querySelector('[data-search-sort="relevance"]');
          if (again) again.focus({ preventScroll: true });
        }
      };
      results.addEventListener('click', onResultsClick);
      const onResultsChange = (event) => {
        const sel = event.target.closest ? event.target.closest('[data-search-select]') : null;
        if (!sel) return;
        const which = sel.dataset.searchSelect;
        if (which === 'genre') searchPicks.genre = readGenreChip(sel.value);
        else if (which === 'rating') searchPicks.min = readMinRating(sel.value);
        else if (which === 'sort') searchPicks.sort = SEARCH_SORT_KEYS.includes(sel.value) ? sel.value : 'relevance';
        render(lastQuery || input.value, true);
        const again = results.querySelector(`[data-search-select="${which}"]`);
        if (again) again.focus({ preventScroll: true });
      };
      results.addEventListener('change', onResultsChange);
      const onRootChange = (event) => {
        const box = event.target.closest ? event.target.closest('[data-search-mine]') : null;
        if (!box) return;
        saveSearchMine(box.checked);
        render(lastQuery || input.value, true);
      };
      root.addEventListener('change', onRootChange);
      const onRootClick = (event) => {
        const termBtn = event.target.closest('[data-search-term]');
        if (termBtn) {
          input.value = termBtn.dataset.searchTerm || '';
          render(input.value, true);
          saveHistory(input.value);
          input.focus({ preventScroll: true });
          return;
        }
        const removeBtn = event.target.closest('[data-recent-remove]');
        if (removeBtn) {
          removeSearch(removeBtn.dataset.recentRemove || '');
          syncRecent();
          input.focus({ preventScroll: true });
          return;
        }
        const recentBtn = event.target.closest('[data-recent-search]');
        if (recentBtn) {
          input.value = recentBtn.dataset.recentSearch || '';
          render(input.value, true);
          saveHistory(input.value);
          syncRecent();
          input.focus({ preventScroll: true });
          return;
        }
        if (event.target.closest('[data-recent-clear]')) {
          clearSearchHistory();
          syncRecent();
          input.focus({ preventScroll: true });
          return;
        }
        const clearBtn = event.target.closest('[data-search-clear]');
        if (clearBtn) {
          input.value = '';
          render('', true);
          syncRecent();
          input.focus({ preventScroll: true });
        }
      };
      root.addEventListener('click', onRootClick);
      syncRecent();
      return () => { window.clearTimeout(timer); window.clearTimeout(inputTimer); results.removeEventListener('click', onResultsClick); results.removeEventListener('change', onResultsChange); root.removeEventListener('click', onRootClick); root.removeEventListener('change', onRootChange); };
    },
  };
}

/* ------------------------------------------------------------------ Popular */

export function popularView(ctx) {
  const state = ctx.state;
  const ranked = sortGames(GAMES, 'popular');
  const top5 = ranked.slice(0, 5);
  const html = `
  <div class="page page--popular">
    ${pageHead({
    eyebrow: 'POPULAR',
    title: 'Popular right now.',
    desc: 'The top entries from the FlipPlayd catalog. Try something new or open a game to see its page.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('shuffle')} Open Discover</a><button class="btn btn-primary" type="button" data-action="surprise-me">${icon('sparkles')} Surprise me</button>`,
  })}
    <div class="chart-panel">
      <div class="chart-head">
        <div><p class="eyebrow">${icon('flame')} TRENDING CHART</p><h2>Top 5 right now</h2></div>
        
      </div>
      <ol class="chart-list">
        ${top5.map((g, i) => {
    const genre = genreOf(g.genre);
    return `
        <li class="chart-row">
          <span class="chart-rank${i < 3 ? ' is-top' : ''}">${i + 1}</span>
          <a class="chart-thumb placeholder-art" href="#/game/${esc(g.id)}" aria-label="View ${esc(g.title)}"></a>
          <div class="chart-info">
            <h3><a href="#/game/${esc(g.id)}">${esc(g.title)}</a></h3>
            <div class="chart-tags"><span class="chip chip-static chip-sm">${icon(genre.icon)}${esc(genre.label)}</span></div>
          </div>
          <div class="chart-actions">
            <button class="btn btn-primary btn-sm" type="button" data-action="play-game" data-id="${esc(g.id)}">${icon('play')} Play</button>
            <a class="btn btn-ghost btn-sm" href="#/game/${esc(g.id)}">Details</a>
          </div>
        </li>`;
  }).join('')}
      </ol>
      <p class="chart-footnote">${icon('info')} This chart lists catalog entries. Player counts, ratings and trends show up here when live data is connected.</p>
    </div>

    <section class="home-section">
      ${sectionHead('Popular experiences', { iconName: 'gamepad', color: '#b9ff4b', subtitle: 'The first six entries in the catalog.' })}
      <div class="game-grid">${ranked.slice(0, 6).map((g, i) => gameCard(g, state, { rank: i + 1 })).join('')}</div>
    </section>

    <section class="home-section">
      ${sectionHead('More to explore', { iconName: 'compass', color: '#2fd8ff', subtitle: 'More entries from the catalog.', href: '#/games', linkLabel: 'Browse all games' })}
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
    const games = cat.games.map((id) => GAME_MAP[id]).filter(Boolean);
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
          ${games.slice(0, 4).map((g) => `<a class="cat-game" role="listitem" href="#/game/${esc(g.id)}"><span class="cat-game-art placeholder-art" aria-hidden="true"></span><span class="cat-game-name">${esc(g.title)}</span></a>`).join('')}
        </div>
        <a class="cat-card-more" href="${filterHref}">See all ${countText} in ${esc(cat.label)} ${icon('arrow-right')}</a>
        <a class="cat-card-genre" href="#/genre/${esc(cat.slug)}" data-cat-genre="${esc(cat.slug)}">Open the ${esc(cat.label)} genre page</a>
      </article>`;
  }).join('');
  const html = `
  <div class="page page--categories">
    ${pageHead({
    eyebrow: 'CATEGORIES',
    title: 'Pick a category. Find your game.',
    desc: 'Eight categories, each with its games. Pick a category to open Discover filtered to it, or open a game from its row.',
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
        desc: `There is no category called “${esc(slug)}”. Try browsing all categories instead.`,
        actions: '<a class="btn btn-primary" href="#/categories">All categories</a><a class="btn btn-ghost" href="#/games">Browse all games</a>',
      })}</div>`,
    };
  }
  const baseGames = () => (siteCat
    ? siteCat.games.map((id) => GAME_MAP[id]).filter(Boolean)
    : GAMES.filter((g) => g.genre === genre.slug));
  const games = sortGames(baseGames(), 'name');
  const chips = siteCat ? CATEGORIES : GENRES;
  const html = `
  <div class="page page--category" style="--cat-color:${esc(genre.color)}">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/categories">Categories</a>${icon('chevron-right')}<span aria-current="page">${esc(genre.label)}</span></nav>
    <header class="category-hero">
      <span class="category-hero-icon">${icon(genre.icon)}</span>
      <div class="category-hero-copy">
        <p class="eyebrow">CATEGORY</p>
        <h1>${esc(genre.label)}</h1>
        <p><a class="genre-link" href="#/genre/${esc(slug)}">Open the ${esc(genre.label)} genre page ${icon('arrow-right')}</a></p>
        <p>${esc(genre.blurb)} ${games.length} ${games.length === 1 ? 'game' : 'games'}.</p>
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
  const customs = readCustomCollections();
  const html = `
  <div class="page page--collections">
    ${pageHead({
    eyebrow: 'COLLECTIONS',
    title: 'Playlists for whole worlds.',
    desc: 'Hand-picked groups of experiences built around a mood, a moment or a type of night. Save the ones you like and they will be waiting in your collections.',
    actions: `<button class="btn btn-primary" type="button" data-cc-new>${icon('plus')} Create collection</button><a class="btn btn-ghost" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}
    <div class="collection-grid collection-strips" data-collection-strips>${COLLECTIONS.map((c) => collectionStripHTML(c, state)).join('')}</div>
    <section class="home-section cc-hub" aria-labelledby="cc-hub-title">
      ${sectionHead('My collections', { iconName: 'user', color: '#16b889', count: customs.length, subtitle: 'Collections you made. They stay on this device and sit beside the built-in collections.' })}
      ${customs.length
    ? `<div class="collection-grid cc-grid collection-strips" data-my-collection-strips>${customs.map((c, i) => customCollectionCardHTML(c, { index: i, total: customs.length })).join('')}</div>`
    : `<div class="mini-empty">${icon('layers')} <span>No collections of your own yet. Name one, tick a few games and save it on this device. <button class="link-btn" type="button" data-cc-new>Create collection</button></span></div>`}
    </section>
    ${collectionImportHTML()}
    <div class="inline-note">${icon('info')}<div><strong>Curated by the FlipPlayd team.</strong> Collections are editable starting points. Share one with a code, or import a friend's code above to add their collection here.</div></div>
  </div>`;
  return { title: 'Collections', html, mount(root) { return bindCustomCollectionActions(root); } };
}

/* A collection the player made on this device. Rename and Delete sit in the hero. */
/* Chosen cover for a built-in collection: flipplayd:colcovers:v1 = { "<collectionId>": "<gameId>" }.
   Custom collections keep their cover in flipplayd:collections:v1 (custom-collections.js). */
export const COLCOVERS_KEY = 'flipplayd:colcovers:v1';

function readColCovers() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(COLCOVERS_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out = {};
    Object.keys(parsed).forEach((id) => {
      if (typeof parsed[id] === 'string' && parsed[id]) out[id] = parsed[id];
    });
    return out;
  } catch (err) {
    return {};
  }
}

/* The saved cover game for a built-in collection, or the first game when none is picked. */
export function builtinCollectionCover(colId) {
  const col = COLLECTION_MAP[colId];
  const games = col ? listGames(col.games) : [];
  if (!games.length) return '';
  const picked = readColCovers()[colId];
  return games.some((g) => g.id === picked) ? picked : games[0].id;
}

function setBuiltinCollectionCover(colId, gameId) {
  const col = COLLECTION_MAP[colId];
  if (!col || !(col.games || []).includes(gameId)) return { ok: false, saved: true };
  const map = readColCovers();
  map[colId] = gameId;
  try { window.localStorage.setItem(COLCOVERS_KEY, JSON.stringify(map)); return { ok: true, saved: true }; } catch (err) { return { ok: false, saved: false }; }
}

/* The "Choose cover" row on a collection page: one thumbnail button for each game in it. */
function coverRowHTML(colId, games, coverId, kind) {
  if (!games.length) return '';
  const cover = games.find((g) => g.id === coverId) || games[0];
  const coverGenre = genreOf(cover.genre);
  return `
    <section class="panel panel--flat col-covers" data-col-covers data-col-cover-current="${esc(cover.id)}" aria-labelledby="col-covers-title-${esc(colId)}">
      <div class="lib-section-head">
        <h2 id="col-covers-title-${esc(colId)}">${icon('star')} Choose cover <span class="col-cover-current" data-col-cover-label>Cover: ${esc(cover.title)} · ${esc(coverGenre.label)}</span></h2>
      </div>
      <p class="col-cover-hint">Pick any game in this collection to be its cover. Your choice is saved on this device.</p>
      <div class="col-cover-row" role="group" aria-label="Choose cover for this collection">
        ${games.map((g) => {
    const sel = g.id === cover.id;
    const genre = genreOf(g.genre);
    return `<button class="col-cover-pick${sel ? ' is-selected' : ''}" type="button" data-col-cover-pick="${esc(colId)}" data-col-kind="${esc(kind)}" data-game="${esc(g.id)}" aria-pressed="${sel}" title="Use ${esc(g.title)} as the cover"><span class="col-thumb-art placeholder-art" aria-hidden="true"></span><span class="col-thumb-name">${esc(genre.label)}</span><span class="col-cover-tag">${sel ? `${icon('check')} Cover` : 'Use as cover'}</span></button>`;
  }).join('')}
      </div>
    </section>`;
}

function customCollectionView(col, state) {
  const games = listGames(col.games);
  const html = `
  <div class="page page--collection page--custom-collection" style="--col-accent:#16b889">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/collections">Collections</a>${icon('chevron-right')}<span aria-current="page">${esc(col.name)}</span></nav>
    <section class="collection-hero cc-hero">
      <span class="placeholder-art collection-hero-art" aria-hidden="true"></span>
      <span class="collection-hero-shade" aria-hidden="true"></span>
      <div class="collection-hero-content">
        <span class="hero-flag">${icon('user')} My collection</span>
        <h1>${esc(col.name)}</h1>
        <p>A collection you made. It is saved on this device and appears beside the built-in collections.</p>
        <div class="collection-hero-meta">
          <span>${icon('layers')} ${games.length} ${games.length === 1 ? 'game' : 'games'}</span>
          <span>${icon('pin')} On this device</span>
        </div>
        ${collectionProgressHTML(col.games)}
        <div class="collection-hero-actions">
          ${playUnplayedHTML(col.games, 'btn-lg btn-hero-ghost')}
          <button class="btn btn-primary btn-lg" type="button" data-cc-rename="${esc(col.id)}">${icon('edit')} Rename</button>
          <button class="btn btn-hero-ghost btn-lg" type="button" data-action="copy-collection-list" data-collection-id="${esc(col.id)}" data-col-kind="custom" title="Copy the names of the games in this collection, one per line">${icon('copy')} Copy game list</button>
          ${printButtonHTML()}
          <button class="btn btn-hero-ghost btn-lg" type="button" data-action="download-collection-card" data-collection-id="${esc(col.id)}" data-col-kind="custom" title="Save a 1200 x 630 PNG card with the name, game count and first 3 games">${icon('share')} Share card</button>
          <button class="btn btn-hero-ghost btn-lg" type="button" data-cc-delete="${esc(col.id)}">${icon('trash')} Delete</button>
        </div>
      </div>
    </section>
    ${coverRowHTML(col.id, games, col.cover, 'custom')}
    <section class="home-section">
      ${sectionHead(`Games in ${col.name}`, { iconName: 'gamepad', color: '#16b889', count: games.length, subtitle: 'Move games up or down to change the order. Use as cover picks the cover game.' })}
      ${games.length ? customCollectionOrderHTML(col, state) : emptyState({ iconName: 'layers', title: 'This collection has no games yet', desc: 'Use Rename to tick the games you want in this collection.', actions: `<button class="btn btn-primary" type="button" data-cc-rename="${esc(col.id)}">${icon('edit')} Pick games</button>` })}
    </section>
    ${printListHTML(col.name, games)}
  </div>`;
  return {
    title: col.name, html,
    mount(root) {
      const stopActions = bindCustomCollectionActions(root);
      const stopPrint = mountCollectionPrint(root);
      return () => {
        if (typeof stopActions === 'function') stopActions();
        if (typeof stopPrint === 'function') stopPrint();
      };
    },
  };
}

export function collectionView(ctx) {
  const state = ctx.state;
  const builtIn = COLLECTION_MAP[ctx.params.id];
  if (!builtIn) {
    const custom = readCustomCollections().find((c) => c.id === ctx.params.id);
    if (custom) return customCollectionView(custom, state);
  }
  const col = builtIn;
  if (!col) {
    return {
      title: 'Collection not found',
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'layers', title: 'Collection not found',
        desc: 'This featured collection is not in the catalog. It may have been renamed or removed.',
        actions: '<a class="btn btn-primary" href="#/collections">All collections</a><a class="btn btn-ghost" href="#/discover">Open Discover</a>',
      })}</div>`,
    };
  }
  const games = listGames(col.games);
  const saved = state.collectionsSaved.includes(col.id);
  const coverId = builtinCollectionCover(col.id);
  const html = `
  <div class="page page--collection" style="--col-accent:${esc(col.accent)}">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/collections">Collections</a>${icon('chevron-right')}<span aria-current="page">${esc(col.title)}</span></nav>
    <section class="collection-hero">
      <span class="placeholder-art collection-hero-art" aria-hidden="true"></span>
      <span class="collection-hero-shade" aria-hidden="true"></span>
      <div class="collection-hero-content">
        <span class="hero-flag">${icon('sparkles')} ${esc(col.tag)}</span>
        <h1>${esc(col.title)}</h1>
        <p>${esc(col.description)}</p>
        <div class="collection-hero-meta">
          <span>${icon('layers')} ${games.length} experiences</span>
          <span>${icon('bookmark')} ${compact(col.saves)} saves</span>
        </div>
        ${collectionProgressHTML(col.games)}
        <div class="collection-hero-actions">
          <button class="btn ${saved ? 'btn-primary' : 'btn-hero-ghost'} btn-lg" type="button" data-action="save-collection" data-id="${esc(col.id)}" aria-pressed="${saved}">${icon(saved ? 'bookmark-fill' : 'bookmark')} ${saved ? 'Saved to your collections' : 'Save collection'}</button>
          <button class="btn btn-hero-ghost btn-lg" type="button" data-action="share-page">${icon('share')} Share</button>
          <button class="btn btn-hero-ghost btn-lg" type="button" data-action="copy-collection-list" data-collection-id="${esc(col.id)}" data-col-kind="builtin" title="Copy the names of the games in this collection, one per line">${icon('copy')} Copy game list</button>
          ${printButtonHTML()}
          <button class="btn btn-hero-ghost btn-lg" type="button" data-action="download-collection-card" data-collection-id="${esc(col.id)}" data-col-kind="builtin" title="Save a 1200 x 630 PNG card with the name, game count and first 3 games">${icon('share')} Share card</button>
        </div>
      </div>
    </section>
    ${coverRowHTML(col.id, games, coverId, 'builtin')}
    <section class="home-section">
      ${sectionHead(`Experiences in ${col.title}`, { iconName: 'gamepad', color: col.accent, count: games.length, subtitle: 'Open any world for details and reviews.' })}
      ${games.length ? gameGrid(games, state) : emptyState({ iconName: 'layers', title: 'This collection is empty', desc: 'Games will appear here when they are added.', actions: '<a class="btn btn-primary" href="#/games">Browse all games</a>' })}
    </section>
    ${printListHTML(col.title, games)}
  </div>`;
  return {
    title: col.title, html,
    mount(root) {
      const stopPrint = mountCollectionPrint(root);
      const onClick = (event) => {
        const btn = event.target.closest ? event.target.closest('[data-col-cover-pick][data-col-kind="builtin"]') : null;
        if (!btn) return;
        event.preventDefault();
        const res = setBuiltinCollectionCover(btn.dataset.colCoverPick, btn.dataset.game || '');
        if (!res.saved) { toast('Could not save the cover on this device.', { type: 'error', icon: 'alert' }); return; }
        if (!res.ok) return;
        toast('Cover game saved.', { icon: 'star-fill' });
        refresh({ scroll: false, preserveFocus: false });
      };
      if (root && root.addEventListener) root.addEventListener('click', onClick);
      return () => {
        if (root && root.removeEventListener) root.removeEventListener('click', onClick);
        if (typeof stopPrint === 'function') stopPrint();
      };
    },
  };
}
