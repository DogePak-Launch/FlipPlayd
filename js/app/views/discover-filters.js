// FlipPlayd — Discover filters: category chips, sort control, games search and the result grid.
// The chosen category, sort and search live in the link: #/discover?cat=racing&sort=played&q=car

import { icon, esc, myRatingBadge } from '../ui.js';
import { GAMES, GENRES, GENRE_MAP, CATEGORIES, CATEGORY_MAP, TAG_MAP } from '../data/games.js';
import { gameTagsHTML } from './game-tags.js';
import { store } from '../store.js';
import { surprisePick } from './daily-pick.js';
import { readRatings } from './game-rating.js';
import { toast } from '../toast.js';
import { mountSearchSuggest } from './search-suggest.js';
import { recordSearch, readSearchHistory, removeSearch, clearSearchHistory, recentSearchesHTML } from './recent-searches.js';
import { minRatingHTML, readMinRating, meetsMinRating } from './discover-best.js';

/* My rating: highest first. Games the player did not rate go last, then most played first. */
function byMyRating(a, b, ratings) {
  const ra = ratings[a.id] || 0;
  const rb = ratings[b.id] || 0;
  return (rb - ra) || a.title.localeCompare(b.title);
}

const SORTS = {
  played: (a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id),
  newest: (a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id),
  az: (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }),
  myrating: (a, b) => byMyRating(a, b, readRatings()),
};

/* The sort options on Discover. */
export const DISCOVER_SORTS = [
  ['played', 'Most played'],
  ['newest', 'Newest'],
  ['az', 'A to Z'],
  ['myrating', 'My rating'],
];

/* The Games catalog keeps its darker cards and its longer sort list. */
const CATALOG_SORT_OPTIONS = [
  ['popular', 'Most popular'], ['rating', 'Top rated'], ['newest', 'Newest first'], ['gems', 'Hidden gems first'], ['name', 'Name A–Z'],
];

/* Short link values that are also accepted, for example sort=popular or sort=a-z. */
const SORT_ALIASES = {
  played: 'played', popular: 'played', play: 'played', most: 'played',
  newest: 'newest', new: 'newest', recent: 'newest',
  az: 'az', 'a-z': 'az', name: 'az', alpha: 'az',
  myrating: 'myrating', myrating_desc: 'myrating', 'my-rating': 'myrating', my: 'myrating',
};

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/* Only the categories that games really have, in the site's category order: the eight
   site categories (Action, Adventure, Tycoon, Racing, Obby, Horror, Social, Sandbox). */
export function usedCategories() {
  return CATEGORIES.map((cat) => ({ ...cat, count: cat.games.filter((id) => GAMES.some((game) => game.id === id)).length })).filter((cat) => cat.count > 0);
}

/* A Discover category can be one of the eight site categories or an older genre name. */
export function categoryInfo(slug) {
  return CATEGORY_MAP[slug] || GENRE_MAP[slug] || null;
}

/* True when a game belongs to a filter value: a site category (list of ids) or a genre. */
export function inCategory(game, cat) {
  if (cat === 'all' || !cat) return true;
  if (CATEGORY_MAP[cat]) return CATEGORY_MAP[cat].games.includes(game.id);
  if (GENRE_MAP[cat]) return game.genre === cat;
  return true;
}

/* Every Discover category value the filters accept: the eight site categories first, then the genres. */
function isKnownCat(slug) {
  return Boolean(CATEGORY_MAP[slug] || GENRE_MAP[slug]);
}

/* The games search looks at the name and the category of each game. */
function titleWords(title) {
  /* "Dragon's Keep" is also found with "dragons". */
  return normalize(title).replace(/['’]/g, '');
}

function matchesQuery(game, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const genre = GENRE_MAP[game.genre];
  const words = normalize([titleWords(game.title), genre ? genre.label : game.genre].join(' '));
  const joined = words.replace(/\s+/g, '');
  return terms.every((term) => words.includes(term) || joined.includes(term));
}

/* Returns the games that match the category and the search, in the chosen sort order. */
export function filterDiscover(games, params = {}) {
  const cat = isKnownCat(params.cat) ? params.cat : 'all';
  const sort = SORTS[params.sort] ? params.sort : 'played';
  const q = params.q || '';
  const min = readMinRating(params.min);
  const list = games.filter((game) => inCategory(game, cat) && matchesQuery(game, q) && meetsMinRating(game, min));
  if (sort === 'myrating') {
    /* One read of the saved ratings for the whole list. */
    const ratings = readRatings();
    return list.sort((a, b) => byMyRating(a, b, ratings));
  }
  return list.sort(SORTS[sort]);
}

/* Read the filter from a link query. Unknown values fall back to the defaults. */
/* Saved filter choices on this device: { discover: { cat, sort, min }, search: { sort, cat, genre, min } }.
   They stay after a reload, so Discover and Search open with the last choices. */
export const FILTERS_KEY = 'flipplayd:filters:v1';

function readFilterStore() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FILTERS_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

function writeFilterStore(patch) {
  try {
    const next = { ...readFilterStore(), ...patch };
    window.localStorage.setItem(FILTERS_KEY, JSON.stringify(next));
  } catch (err) { /* storage unavailable */ }
}

export { readFilterStore as readFilterPatch };

/* The chosen search tag: a known tag slug, or "all" when no tag filter is on. */
export function readSearchTag(value) {
  const slug = String(value || '').trim().toLowerCase();
  return slug && TAG_MAP[slug] ? slug : 'all';
}

/* Keep the Discover category, minimum rating and sort after a reload. */
export function saveDiscoverFilters(params = {}) {
  writeFilterStore({ discover: { cat: params.cat || 'all', sort: params.sort || 'played', min: readMinRating(params.min) } });
}

/* Keep the Search genre, minimum rating, sort and tag after a reload. */
export function saveSearchFilters(params = {}) {
  writeFilterStore({ search: { sort: params.sort || 'relevance', cat: params.cat || 'all', genre: params.genre || 'all', min: readMinRating(params.min), tag: readSearchTag(params.tag) } });
}

/* The saved Discover choices, in the same shape as a link query. */
export function readSavedDiscoverFilters() {
  const saved = readFilterStore().discover;
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
  return { cat: saved.cat, sort: saved.sort, min: saved.min };
}

export function readDiscoverParams(query = {}, { catalog = false } = {}) {
  const rawCat = String((catalog ? (query.genre || query.cat) : (query.cat || query.genre)) || 'all').trim().toLowerCase();
  const cat = catalog ? (GENRE_MAP[rawCat] ? rawCat : 'all') : (isKnownCat(rawCat) ? rawCat : 'all');
  const rawSort = String(query.sort || '').trim().toLowerCase();
  const sort = catalog ? (CATALOG_SORTS[rawSort] ? rawSort : 'popular') : (SORT_ALIASES[rawSort] || (SORTS[rawSort] ? rawSort : 'played'));
  const q = String(query.q || '').trim().slice(0, 80);
  const min = readMinRating(query.min);
  return { cat, sort, q, min };
}
const CATALOG_SORTS = { popular: 1, rating: 1, newest: 1, gems: 1, name: 1 };

/* The link for a filter, without the default values. */
export function discoverHash(params = {}, { catalog = false } = {}) {
  const cat = catalog ? (GENRE_MAP[params.cat] ? params.cat : 'all') : (isKnownCat(params.cat) ? params.cat : 'all');
  const sort = catalog ? (CATALOG_SORTS[params.sort] ? params.sort : 'popular') : (SORTS[params.sort] ? params.sort : 'played');
  const qs = new URLSearchParams();
  if (cat !== 'all') qs.set(catalog ? 'genre' : 'cat', cat);
  if (sort !== (catalog ? 'popular' : 'played')) qs.set('sort', sort);
  const min = readMinRating(params.min);
  if (!catalog && min) qs.set('min', min);
  const q = String(params.q || '').trim();
  if (q) qs.set('q', q);
  const suffix = qs.toString();
  return suffix ? `#/discover?${suffix}` : '#/discover';
}

function searchBoxHTML() {
  return `
    <div class="dsc-search" role="search">
      <span class="dsc-search-icon" aria-hidden="true">${icon('search')}</span>
      <input class="dsc-search-input" id="catalog-search" type="search" placeholder="Search games by name or category…" aria-label="Search games by name or category" autocomplete="off" spellcheck="false" enterkeyhint="search" data-focus-key="catalog-search">
      <button class="dsc-search-clear" type="button" data-dsc-clear-q aria-label="Clear the search" hidden>${icon('x')}</button>
    </div>`;
}

/* The filter bar: search box, sort control, category chips and the result count. */
export function discoverBarHTML(cats = usedCategories(), { catalog = false, initial = {} } = {}) {
  const sortOptions = catalog ? CATALOG_SORT_OPTIONS : DISCOVER_SORTS;
  const start = readDiscoverParams(initial, { catalog });
  return `
  <div class="dsc-bar" data-dsc-bar>
    <div class="dsc-row dsc-row--top">
      ${searchBoxHTML()}
      <div class="dsc-row dsc-row--sort">
      <div class="dsc-sort">
        <span class="dsc-sort-icon" aria-hidden="true">${icon('sort')}</span>
        <label class="dsc-sort-label" for="catalog-sort">Sort by</label>
        <span class="dsc-select">
          <select class="dsc-select-input" id="catalog-sort" aria-label="Sort games">
            ${sortOptions.map(([value, label]) => `<option value="${value}">${esc(label)}</option>`).join('')}
          </select>
          <span class="dsc-select-caret" aria-hidden="true">${icon('chevron-down')}</span>
        </span>
      </div>
      ${catalog ? '' : minRatingHTML(start.min)}
      </div>
    </div>
    <div class="dsc-chips" role="group" aria-label="Filter by category" id="catalog-genres">
      <button class="dsc-chip${start.cat === 'all' ? ' is-active' : ''}" type="button" data-dsc-cat="all" aria-pressed="${start.cat === 'all'}">${icon('grid')}<span class="dsc-chip-label">All</span><span class="dsc-chip-count">${GAMES.length}</span></button>
      ${cats.map((g) => `<button class="dsc-chip${start.cat === g.slug ? ' is-active' : ''}" type="button" data-dsc-cat="${esc(g.slug)}" aria-pressed="${start.cat === g.slug}"><i class="dsc-chip-dot" style="background:${esc(g.color)}"></i><span class="dsc-chip-label">${esc(g.label)}</span><span class="dsc-chip-count">${g.count}</span></button>`).join('')}
    </div>
    <div class="dsc-foot">
      <p class="dsc-count" id="catalog-count" role="status" aria-live="polite"></p>
      <button class="dsc-clear-all" type="button" data-dsc-clear-all hidden>${icon('x')} Clear filters</button>
    </div>
  </div>
  <noscript><p class="dsc-count">Turn on JavaScript to filter and sort games.</p></noscript>`;
}

/* Loading skeleton card: the same shape and classes as a real Discover card. The image
   area holds a moving shimmer (see css/app-pages.css). The name and meta come from the
   catalog entry of the list that is about to show. */
function discoverSkeletonCard(game) {
  const genre = GENRE_MAP[game.genre] || { label: '' };
  const href = `#/game/${esc(game.id)}`;
  return `
    <article class="dsc-card is-skeleton" aria-hidden="true">
      <div class="dsc-art dsc-art--skeleton"></div>
      <h3 class="dsc-name"><a href="${href}" tabindex="-1">${esc(game.title)}</a></h3>
      <p class="dsc-meta"><span>${esc(genre.label)}</span></p>
    </article>`;
}

function discoverSkeletonHTML(list) {
  return `<div class="dsc-grid dsc-grid--loading">${list.map((game) => discoverSkeletonCard(game)).join('')}</div>`;
}

/* Short hold for the skeleton state, so the moving shimmer is seen before the full cards. */
const DISCOVER_LOAD_MS = 450;

/* One card in the mint-and-white Discover grid. It links to the game page and has a heart. */
export function discoverCard(game, state) {
  const genre = GENRE_MAP[game.genre] || { label: '', color: '#16b889' };
  const fav = (state.favorites || []).includes(game.id);
  return `
    <article class="dsc-card">
      <div class="dsc-art placeholder-art" style="--dsc-cat:${esc(genre.color)}">
        <a class="dsc-art-link" href="#/game/${esc(game.id)}" tabindex="-1" aria-hidden="true"></a>
        ${myRatingBadge(game)}
        <button class="dsc-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" data-focus-key="dsc-fav-${esc(game.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
      </div>
      <h3 class="dsc-name"><a href="#/game/${esc(game.id)}">${esc(game.title)}</a></h3>
      <p class="dsc-meta"><span>${esc(genre.label)}</span></p>
      ${gameTagsHTML(game, { max: 2, className: 'dsc-tags' })}
    </article>`;
}

function emptyHTML(params) {
  const info = params.cat !== 'all' ? categoryInfo(params.cat) : null;
  const genre = info ? { ...info, label: info.label } : null;
  const q = params.q.trim();
  /* The message names the filter that hid the games: the search word first, then the category. */
  let title = 'No games match your filters';
  let desc = `Pick another sort option, or clear the filters to see all ${GAMES.length} games.`;
  if (params.min) {
    title = `No games rated ${params.min}+ match your filters`;
    desc = 'Pick Any rating, another category chip, or clear the filters to see every game.';
  } else if (q) {
    title = `No games match “${q}”`;
    desc = genre
      ? `No ${genre.label} game has “${q}” in its name or category. Try another word, or clear the filters to see all ${GAMES.length} games.`
      : `No game has “${q}” in its name or category. Check the spelling, or clear the filters to see all ${GAMES.length} games.`;
  } else if (genre) {
    title = `No ${genre.label} games right now`;
    desc = 'Pick another category chip, or clear the filters to see every game.';
  }
  return `
    <div class="dsc-empty">
      <span class="dsc-empty-icon" aria-hidden="true">${icon('search')}</span>
      <h2>${esc(title)}</h2>
      <p>${esc(desc)}</p>
      <button class="dsc-btn dsc-btn--mint" type="button" data-dsc-clear-all>${icon('refresh')} Clear filters</button>
    </div>`;
}

/* Connect the filter bar to the grid. Returns a cleanup function for the router.
   opts.catalog: the Games page (dark cards, extra sort options). opts.card: card builder. */
export function mountDiscover(root, ctx, opts = {}) {
  const catalog = opts.catalog === true;
  const card = typeof opts.card === 'function' ? opts.card : discoverCard;
  const gridEl = root.querySelector('#catalog-grid');
  const countEl = root.querySelector('#catalog-count');
  const searchEl = root.querySelector('#catalog-search');
  const sortEl = root.querySelector('#catalog-sort');
  const chips = Array.from(root.querySelectorAll('[data-dsc-cat]'));
  const clearQ = root.querySelector('[data-dsc-clear-q]');
  if (!gridEl || !countEl || !searchEl || !sortEl) return undefined;
  const DEFAULTS = catalog ? { cat: 'all', sort: 'popular', q: '', min: '' } : { cat: 'all', sort: 'played', q: '', min: '' };
  const minBtns = Array.from(root.querySelectorAll('[data-dsc-min]'));
  const urlQuery = opts.query || ctx.query || {};
  /* A link with filter values wins. With no filter in the link, the saved choices apply. */
  const hasUrlFilter = ['cat', 'genre', 'sort', 'min'].some((key) => urlQuery[key] != null && String(urlQuery[key]).trim() !== '');
  let params = readDiscoverParams((!catalog && !hasUrlFilter) ? readSavedDiscoverFilters() : urlQuery, { catalog });
  const reduced = () => document.documentElement.classList.contains('reduce-motion');
  const pending = String(ctx.query.open || '').trim().toLowerCase();
  let focusFirst = false;
  let writingUrl = false;
  let lastFirst = '';
  let loadTimer = null;

  searchEl.value = params.q;
  sortEl.value = params.sort;
  syncControls();

  /* The link always shows the filter. replaceState keeps the router out of it, so the page is not drawn again. */
  function syncUrl() {
    if (!catalog) saveDiscoverFilters(params);
    const hash = catalog ? `#${ctx.path}${hashSuffix(params)}` : discoverHash(params);
    if (window.location.hash === hash) return;
    writingUrl = true;
    try { window.history.replaceState(null, '', hash); } catch (err) { /* ignore */ }
    window.setTimeout(() => { writingUrl = false; }, 0);
  }

  function hashSuffix(p) {
    const h = discoverHash(p, { catalog: true });
    const q = h.indexOf('?');
    return q >= 0 ? h.slice(q) : '';
  }

  /* Write a pending search word to the link at once (before the short typing delay ends). */
  function writeUrlNow() {
    if (searchEl.value.trim() !== params.q) params = readDiscoverParams({ ...params, q: searchEl.value }, { catalog });
    syncUrl();
  }

  function syncControls() {
    chips.forEach((chip) => {
      const on = chip.dataset.dscCat === params.cat;
      chip.classList.toggle('is-active', on);
      chip.setAttribute('aria-pressed', String(on));
      /* The button under the finger or the cursor comes first for a screen reader. */
      if (on) chip.setAttribute('aria-current', 'true'); else chip.removeAttribute('aria-current');
    });
    minBtns.forEach((btn) => {
      const on = (btn.dataset.dscMin || '') === (params.min || '');
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    if (sortEl.value !== params.sort) sortEl.value = params.sort;
    if (clearQ) clearQ.hidden = !params.q;
    const dirty = params.cat !== DEFAULTS.cat || params.sort !== DEFAULTS.sort || params.q.trim() !== '' || Boolean(params.min);
    root.querySelectorAll('.dsc-foot [data-dsc-clear-all]').forEach((btn) => { btn.hidden = !dirty; });
  }

  function countText(shown) {
    const total = GAMES.length;
    if (catalog) return `${shown} of ${total} experiences${params.cat !== 'all' ? ` in ${categoryInfo(params.cat).label}` : ''}`;
    const word = total === 1 ? 'game' : 'games';
    const rated = params.min ? ` rated ${params.min}+` : '';
    if (params.cat === 'all' && !params.q.trim() && !params.min) return `${total} ${word}`;
    return `${shown} of ${total} ${word}${rated}`;
  }

  function listFor(p = params) {
    if (catalog && typeof opts.filter === 'function') return opts.filter(p);
    return filterDiscover(GAMES, p);
  }

  /* The Discover grid shows a short moving skeleton state with the real game data, then
     the full cards settle in. A filter, sort or search word cancels it and draws the
     real cards at once. */
  function cancelLoadTimer() {
    if (loadTimer) { window.clearTimeout(loadTimer); loadTimer = null; }
  }

  function showLoadingCards() {
    cancelLoadTimer();
    syncControls();
    syncUrl();
    gridEl.setAttribute('aria-busy', 'true');
    countEl.textContent = 'Loading games…';
    gridEl.innerHTML = discoverSkeletonHTML(listFor());
    gridEl.classList.remove('is-refreshing');
    loadTimer = window.setTimeout(() => {
      loadTimer = null;
      render({ animate: false });
      runPendingOpen();
    }, DISCOVER_LOAD_MS);
  }

  function runPendingOpen() {
    if (!pending) return;
    /* A home card "Play" once per new card: show that game on the page and start the demo launcher. */
    const button = Array.from(gridEl.querySelectorAll('.dsc-fav')).find((el) => el.dataset.id === pending);
    if (button) import('../actions.js').then((actions) => actions.handleAction('play-game', button, null)).catch(() => {});
  }

  function render({ animate = true } = {}) {
    cancelLoadTimer();
    const list = listFor();
    syncControls();
    syncUrl();
    countEl.textContent = countText(list.length);
    if (!list.length) {
      gridEl.setAttribute('aria-busy', 'false');
      gridEl.innerHTML = emptyHTML(params);
      gridEl.classList.remove('is-refreshing');
      lastFirst = '';
      return;
    }
    const firstShown = list[0].id;
    gridEl.setAttribute('aria-busy', 'false');
    gridEl.innerHTML = catalog
      ? `<div class="game-grid">${list.map((game) => card(game, store.state)).join('')}</div>`
      : `<div class="dsc-grid">${list.map((game) => card(game, store.state)).join('')}</div>`;
    /* A new result set starts at its first card, so a visitor who was at the bottom of a long list sees it. */
    if (animate && firstShown !== lastFirst) {
      const bar = document.querySelector('#shell .demo-strip') || document.querySelector('#topbar');
      const top = bar ? bar.getBoundingClientRect().bottom : 0;
      const box = gridEl.getBoundingClientRect();
      /* Only when the first card is hidden under the header or below the screen (after a long list). */
      if (box.top < top || box.top > window.innerHeight - 120) gridEl.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
    lastFirst = firstShown;
    if (!catalog) {
      /* Images that are already cached show at once; the rest come in as the page works. */
      Array.from(gridEl.querySelectorAll('.dsc-art img')).slice(0, 8).forEach((img) => { img.loading = 'eager'; });
    }
    if (animate && !reduced()) {
      gridEl.classList.remove('is-refreshing');
      void gridEl.offsetWidth;
      gridEl.classList.add('is-refreshing');
    }
    /* After Clear filters, put the keyboard back on the first game. */
    if (focusFirst) {
      focusFirst = false;
      const target = gridEl.querySelector('.dsc-name a');
      if (target) target.focus({ preventScroll: true });
    }
  }

  function setParams(patch, { animate = true } = {}) {
    params = readDiscoverParams({ ...params, ...patch }, { catalog });
    render({ animate });
  }

  function clearAllFilters() {
    focusFirst = true;
    searchEl.value = '';
    params = { ...DEFAULTS };
    render({ animate: false });
    toast('Filters cleared.', { icon: 'refresh' });
  }

  chips.forEach((chip) => chip.addEventListener('click', () => {
    setParams({ cat: chip.dataset.dscCat || 'all' });
  }));
  sortEl.addEventListener('change', () => {
    setParams({ sort: sortEl.value });
  });
  minBtns.forEach((btn) => btn.addEventListener('click', () => {
    setParams({ min: btn.dataset.dscMin || '' });
  }));
  /* The search applies as you type: the link and the result count change at once, and the list
     waits a moment so the cards do not flicker. Enter applies it at once. */
  let timer = null;
  let token = 0;
  const applyFromInput = (immediate = false) => {
    params = readDiscoverParams({ ...params, q: searchEl.value }, { catalog });
    window.clearTimeout(timer);
    const my = ++token;
    syncRecent();
    syncControls();
    syncUrl();
    countEl.textContent = countText(listFor(params).length);
    if (immediate) { render({ animate: false }); return; }
    /* A search word shows its own results at once; the short pause only redraws them with the settle-in motion. */
    gridEl.setAttribute('aria-busy', 'true');
    render({ animate: false });
    timer = window.setTimeout(() => { if (my === token) render(); }, 140);
  };
  searchEl.addEventListener('input', () => applyFromInput(false));
  searchEl.addEventListener('keydown', (event) => {
    /* The app's global shortcuts listen on document. Typing here is only for the search box. */
    event.stopPropagation();
    if (event.key === 'Enter') {
      /* The suggestion list takes Enter first when a game row is highlighted. */
      if (event.defaultPrevented) return;
      event.preventDefault();
      window.clearTimeout(timer);
      token += 1;
      params = readDiscoverParams({ ...params, q: searchEl.value }, { catalog });
      render({ animate: false });
      recordSearch(searchEl.value);
      /* The words stay in the box, ready to be replaced by the next search. */
      searchEl.select();
    } else if (event.key === 'Escape' && searchEl.value) {
      /* Escape closes the suggestion list first; the next Escape clears the box. */
      if (event.defaultPrevented || stopSuggestState.listOpen()) return;
      event.preventDefault();
      searchEl.value = '';
      applyFromInput(true);
      event.stopPropagation();
    }
  });
  searchEl.addEventListener('keyup', (event) => event.stopPropagation());

  /* "Recent searches" under the search box (Discover only). A chip puts its words in the box and
     runs the same search. The card hides while the box has text, and comes back when it is cleared. */
  const recentWrap = catalog ? null : root.querySelector('#dsc-recent-wrap');
  function showRecent() {
    if (!recentWrap) return;
    const typing = searchEl.value.trim() !== '';
    const hadFocus = document.activeElement && recentWrap.contains(document.activeElement);
    if (hadFocus) recentWrap.innerHTML = recentSearchesHTML();
    const card = recentWrap.querySelector('[data-recent-searches]');
    const hasChips = Boolean(card && card.querySelector('[data-recent-search]'));
    if (card) card.hidden = !hasChips || typing;
    if (hadFocus) {
      const target = (!typing && hasChips && recentWrap.querySelector('[data-recent-search], [data-recent-clear]')) || searchEl;
      target.focus({ preventScroll: true });
    }
  }
  /* Hide or show the card, and draw it again only when the saved searches changed. No focus moves:
     this runs during the live search, which draws the search box again. */
  function syncRecent() {
    if (!recentWrap || !recentWrap.isConnected || document.querySelectorAll('[data-recent-searches]').length !== 1) return;
    const card = recentWrap.querySelector('[data-recent-searches]');
    if (!card) return;
    const items = readSearchHistory();
    const shown = card.querySelectorAll('[data-recent-search]');
    const same = items.length === shown.length && items.every((item, i) => shown[i].dataset.recentSearch === item);
    if (same) {
      card.hidden = items.length === 0 || searchEl.value !== '';
    } else {
      recentWrap.innerHTML = recentSearchesHTML();
      /* The live search draws the search box again: check the card again after that. */
      window.setTimeout(syncRecent, 0);
    }
  }
  if (recentWrap) {
    recentWrap.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-recent-search]');
      const remove = event.target.closest('[data-recent-remove]');
      const clear = event.target.closest('[data-recent-clear]');
      if (!chip && !clear && !remove) return;
      event.stopPropagation();
      if (remove) {
        removeSearch(remove.dataset.recentRemove || '');
        showRecent();
        return;
      }
      if (clear) {
        clearSearchHistory();
        showRecent();
        return;
      }
      window.clearTimeout(timer);
      token += 1;
      searchEl.value = chip.dataset.recentSearch || '';
      if (stopSuggest) stopSuggest.close();
      params = readDiscoverParams({ ...params, q: searchEl.value }, { catalog });
      render({ animate: false });
      showRecent();
    });
  }

  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-dsc-clear-q]')) {
      searchEl.value = '';
      applyFromInput(true);
      searchEl.focus({ preventScroll: true });
      return;
    }
    if (event.target.closest('[data-dsc-clear-all]')) clearAllFilters();
  });

  /* "Copy filters link" in the page header copies the link of the filters in use now. */
  const onCopyLink = (event) => {
    if (!event.target.closest || !event.target.closest('[data-dsc-copy-link]')) return;
    writeUrlNow();
    const url = window.location.href;
    const done = () => toast('Link copied. It opens Discover with the same filters.', { icon: 'link' });
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, () => window.prompt('Copy this link:', url));
    else window.prompt('Copy this link:', url);
  };
  root.addEventListener('click', onCopyLink);

  /* Live game suggestions under the box. A chosen game clears the box and opens its page. */
  const setSearchFromSuggest = (q) => {
    window.clearTimeout(timer);
    token += 1;
    searchEl.value = q;
    params = readDiscoverParams({ ...params, q }, { catalog });
    render({ animate: false });
    syncRecent();
  };
  const stopSuggest = catalog ? null : mountSearchSuggest(root, searchEl, { setSearch: setSearchFromSuggest });
  /* The suggestion list is above the box in the event chain, so check it here too for Escape. */
  const stopSuggestState = { listOpen: () => Boolean(stopSuggest && stopSuggest.isOpen()) };

  /* Back and Forward between two filtered Discover links (middle click, paste, address bar):
     draw the page again for the new link. The view's own link writes are ignored here. */
  const onHashChange = () => {
    if (writingUrl) return;
    const raw = String(window.location.hash || '').replace(/^#/, '');
    if (raw.split('?')[0] !== ctx.path) return;
    const next = readDiscoverParams(new URLSearchParams(raw.includes('?') ? raw.slice(raw.indexOf('?') + 1) : ''), { catalog });
    if (next.cat === params.cat && next.sort === params.sort && next.q === params.q && next.min === params.min) return;
    params = next;
    if (searchEl.value !== params.q) { searchEl.value = params.q; stopSuggest && stopSuggest.close(); }
    render({ animate: false });
    syncRecent();
  };
  window.addEventListener('hashchange', onHashChange);

  if (catalog) {
    render({ animate: false });
    runPendingOpen();
  } else {
    showLoadingCards();
  }

  /* The header "Surprise me" button opens a random game from the catalog. */
  const surpriseBtn = root.querySelector('[data-surprise-current]');
  const onSurpriseClick = () => {
    /* Surprise me never picks the game that is open now. See actions.js. */
    const first = firstCardId();
    const unfiltered = params.cat === 'all' && !params.q.trim() && params.sort === DEFAULTS.sort && !params.min;
    const avoid = unfiltered && first && first !== '#' ? first : '';
    import('../actions.js').then((actions) => actions.handleAction('surprise-me', surpriseBtn, avoid)).catch(() => {});
  };
  function firstCardId() {
    const link = gridEl.querySelector('.dsc-name a');
    const href = link ? link.getAttribute('href') || '' : '';
    return href.indexOf('#/game/') === 0 ? href.slice(7) : '';
  }
  if (surpriseBtn) surpriseBtn.addEventListener('click', onSurpriseClick);

  return () => {
    if (stopSuggest) stopSuggest();
    window.clearTimeout(timer);
    cancelLoadTimer();
    window.removeEventListener('hashchange', onHashChange);
    root.removeEventListener('click', onCopyLink);
    if (surpriseBtn) surpriseBtn.removeEventListener('click', onSurpriseClick);
  };
}
