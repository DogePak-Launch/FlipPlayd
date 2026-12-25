// FlipPlayd — "Ratings & reviews" panel on the game page.
// Sort saved reviews (Newest / Most helpful / Highest rated), filter by stars, and show a
// star breakdown bar (5 to 1) from the saved ratings. The sort choice for each game is kept
// in flipplayd:revsort:v1 as { "<gameId>": "newest" | "helpful" | "rating" }.
// Reviews and ratings come from the data the site already saves. Nothing here changes saved data.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readReviews, reviewHelpfulCount } from './game-review.js';
import { ratingFor } from './game-rating.js';

export const REVSORT_KEY = 'flipplayd:revsort:v1';
export const SORTS = [
  { id: 'newest', label: 'Newest' },
  { id: 'helpful', label: 'Most helpful' },
  { id: 'rating', label: 'Highest rated' },
];
const SORT_IDS = SORTS.map((s) => s.id);
export const STAR_FILTERS = [
  { value: '0', label: 'All stars' },
  { value: '5', label: '5 stars' },
  { value: '4', label: '4 stars' },
  { value: '3', label: '3 stars' },
  { value: '2', label: '2 stars' },
  { value: '1', label: '1 star' },
];

function readRawSorts() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(REVSORT_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

/* All saved review sorts as { gameId: sortId }. Bad entries are skipped. */
export function readRevSorts() {
  const raw = readRawSorts();
  const out = {};
  Object.keys(raw).forEach((id) => { if (id && SORT_IDS.includes(raw[id])) out[id] = raw[id]; });
  return out;
}

/* The saved sort for one game. Default is Newest. */
export function revSortFor(gameId) {
  const id = gameId ? readRevSorts()[gameId] : '';
  return SORT_IDS.includes(id) ? id : 'newest';
}

/* Save the sort for one game. Returns the saved sort id. */
export function setRevSort(gameId, sort) {
  if (!gameId || typeof gameId !== 'string' || !SORT_IDS.includes(sort)) return revSortFor(gameId);
  const next = { ...readRevSorts(), [gameId]: sort };
  try { window.localStorage.setItem(REVSORT_KEY, JSON.stringify(next)); } catch (err) { /* storage unavailable */ }
  return sort;
}

/* Star breakdown for a game from saved ratings: 5 rows, highest first. */
export function starBreakdown(gameId) {
  const stars = ratingFor(gameId);
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (stars) counts[stars] = 1;
  const total = stars ? 1 : 0;
  const rows = [5, 4, 3, 2, 1].map((n) => ({
    stars: n,
    count: counts[n],
    pct: total ? Math.round((counts[n] / total) * 100) : 0,
  }));
  return { total, average: stars, rows };
}

/* True when a review's game has this star rating. */
function matchesStars(gameId, stars) {
  return stars <= 0 || ratingFor(gameId) === stars;
}

/* The saved review for this game, sorted and filtered by stars (0 = all). */
export function reviewRowsFor(gameId, sort = 'newest', stars = 0) {
  const map = readReviews();
  const rows = Object.keys(map)
    .filter((id) => id === gameId && matchesStars(id, stars))
    .map((id) => {
      const record = map[id];
      return {
        gameId: id,
        text: record.text,
        at: record.at || '',
        author: record.author || '',
        stars: ratingFor(id),
        helpful: reviewHelpfulCount(id),
      };
    });
  const time = (r) => { const t = Date.parse(r.at); return Number.isFinite(t) ? t : 0; };
  if (sort === 'helpful') rows.sort((a, b) => (b.helpful - a.helpful) || (time(b) - time(a)));
  else if (sort === 'rating') rows.sort((a, b) => (b.stars - a.stars) || (time(b) - time(a)));
  else rows.sort((a, b) => time(b) - time(a));
  return rows;
}

function starsText(n) {
  return n ? `${n} / 5` : 'Not rated';
}

function dateText(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (err) {
    return '';
  }
}

function listHTML(gameId, sort, stars) {
  const rows = reviewRowsFor(gameId, sort, stars);
  if (!rows.length) {
    return `<div class="gdr-empty" data-gdr-empty>${icon('message')}<span>${stars ? 'No saved reviews match that star filter.' : 'No saved reviews yet. Write a review above and it shows up here.'}</span></div>`;
  }
  return `<ul class="gdr-list" data-gdr-list>${rows.map((r) => `
    <li class="gdr-item" data-gdr-item data-gdr-stars="${r.stars}" data-gdr-game="${esc(r.gameId)}">
      <div class="gdr-item-head">
        <strong class="gdr-title">${esc(GAME_TITLE(r.gameId))}</strong>
        <span class="gdr-stars" title="${esc(starsText(r.stars))}">${icon(r.stars ? 'star-fill' : 'star')} ${esc(starsText(r.stars))}</span>
      </div>
      <p class="gdr-text">${esc(r.text)}</p>
      <p class="gdr-meta">${esc(r.author || 'You')}${r.at ? ` · ${esc(dateText(r.at))}` : ''} · ${r.helpful ? 'Marked helpful' : 'Not marked helpful yet'}</p>
    </li>`).join('')}</ul>`;
}

/* Game titles come from the catalog; kept in a small helper so this file stays easy to read. */
function GAME_TITLE(id) {
  return GAME_MAP[id] ? GAME_MAP[id].title : id;
}

export function reviewsPanelHTML(game) {
  if (!game || !game.id) return '';
  const sort = revSortFor(game.id);
  const bd = starBreakdown(game.id);
  const optionRow = (list, selected, attr) => list.map((o) => {
    const value = attr === 'data-gdr-sort' ? o.id : o.value;
    const label = o.label;
    return `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`;
  }).join('');
  return `
        <section class="gd-panel gdr-panel" data-gd-reviews aria-labelledby="gdr-title">
          <div class="gdr-head">
            <h2 class="gd-h2" id="gdr-title">${icon('message')} Ratings &amp; reviews</h2>
            <div class="gdr-controls">
              <label class="gdr-field"><span>Sort</span>
                <select class="input input-select input-sm" data-gdr-sort aria-label="Sort reviews">${optionRow(SORTS, sort, 'data-gdr-sort')}</select>
              </label>
              <label class="gdr-field"><span>Stars</span>
                <select class="input input-select input-sm" data-gdr-star aria-label="Filter reviews by stars">${optionRow(STAR_FILTERS, '0', 'data-gdr-star')}</select>
              </label>
            </div>
          </div>
          <div class="gdr-breakdown" data-gdr-breakdown>
            <div class="gdr-bd-head"><strong data-gdr-average>${bd.total ? `${esc(starsText(bd.average))}` : 'Not rated yet'}</strong><small data-gdr-total>${bd.total} saved ${bd.total === 1 ? 'rating' : 'ratings'}</small></div>
            ${bd.rows.map((r) => `<div class="gdr-bd-row" data-gdr-bd="${r.stars}"><span class="gdr-bd-label">${r.stars} ${icon('star-fill')}</span><span class="gdr-bd-track" role="img" aria-label="${r.stars} stars: ${r.count}"><i style="width:${r.pct}%"></i></span><span class="gdr-bd-count">${r.count}</span></div>`).join('')}
          </div>
          <div class="gdr-list-wrap" data-gdr-wrap>${listHTML(game.id, sort, 0)}</div>
          <p class="section-fineprint">${icon('info')} Reviews and ratings are saved in this browser. The sort choice is saved for this game.</p>
        </section>`;
}

/* Wire the sort and stars selects. Redraws when a review or rating changes. */
export function mountReviewsPanel(scope, game) {
  const panel = scope && scope.querySelector ? scope.querySelector('[data-gd-reviews]') : null;
  if (!panel || !game || !game.id) return () => {};
  const sortSel = panel.querySelector('[data-gdr-sort]');
  const starSel = panel.querySelector('[data-gdr-star]');
  const wrap = panel.querySelector('[data-gdr-wrap]');
  const bdBox = panel.querySelector('[data-gdr-breakdown]');
  let stars = Number(starSel && starSel.value) || 0;

  const paintList = () => {
    if (wrap) wrap.innerHTML = listHTML(game.id, revSortFor(game.id), stars);
  };
  const paintBreakdown = () => {
    if (!bdBox) return;
    const bd = starBreakdown(game.id);
    const head = bdBox.querySelector('[data-gdr-average]');
    const total = bdBox.querySelector('[data-gdr-total]');
    if (head) head.textContent = bd.total ? starsText(bd.average) : 'Not rated yet';
    if (total) total.textContent = `${bd.total} saved ${bd.total === 1 ? 'rating' : 'ratings'}`;
    bd.rows.forEach((r) => {
      const row = bdBox.querySelector(`[data-gdr-bd="${r.stars}"]`);
      if (!row) return;
      const track = row.querySelector('.gdr-bd-track');
      if (track) { track.setAttribute('aria-label', `${r.stars} stars: ${r.count}`); const fill = track.querySelector('i'); if (fill) fill.style.width = `${r.pct}%`; }
      const count = row.querySelector('.gdr-bd-count');
      if (count) count.textContent = String(r.count);
    });
  };
  const onSort = () => { if (sortSel) setRevSort(game.id, sortSel.value); paintList(); };
  const onStar = () => { stars = Number(starSel && starSel.value) || 0; paintList(); };
  const onChange = () => { paintList(); paintBreakdown(); };
  if (sortSel) sortSel.addEventListener('change', onSort);
  if (starSel) starSel.addEventListener('change', onStar);
  window.addEventListener('flipplayd:reviews-changed', onChange);
  window.addEventListener('flipplayd:ratings-changed', onChange);
  return () => {
    if (sortSel) sortSel.removeEventListener('change', onSort);
    if (starSel) starSel.removeEventListener('change', onStar);
    window.removeEventListener('flipplayd:reviews-changed', onChange);
    window.removeEventListener('flipplayd:ratings-changed', onChange);
  };
}
