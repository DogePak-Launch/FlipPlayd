// FlipPlayd — Compare games (#/compare).
// Three game pickers side by side and a small table: genre, your plays, your rating,
// average rating, in your queue and in your favorites. The table is read from data
// already saved in this browser. The picks stay in the address (#/compare?a=..&b=..&c=..).
// On a narrow screen the table scrolls sideways inside its own box, not the page.

import { icon, esc, pageHead, genreOf } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { readPlays } from './home-most-played.js';
import { readRatings, ratingFor } from './game-rating.js';
import { readQueue } from './play-queue.js';

/* A picker label. Catalog titles are all "Untitled", so the genre and id tell games apart. */
export function compareOptionLabel(game) {
  if (!game) return '';
  const genre = genreOf(game.genre).label;
  const title = String(game.title || '').trim();
  const idText = String(game.id || '').replace(/-/g, ' ');
  if (title && title !== 'Untitled') return `${title} · ${genre}`;
  return `${genre} · ${idText}`;
}

function pickerHTML(side, label, current) {
  return `
      <div class="cmp-pick">
        <label for="cmp-${side}">${esc(label)}</label>
        <select class="input input-select" id="cmp-${side}" data-cmp-pick="${side}">
          ${GAMES.map((g) => `<option value="${esc(g.id)}" ${g.id === current ? 'selected' : ''}>${esc(compareOptionLabel(g))}</option>`).join('')}
        </select>
        <a class="cmp-open" href="#/game/${esc(current)}" data-cmp-open="${side}">${icon('external')} Open game page</a>
      </div>`;
}

/* The average rating from real reviews saved on this device. When the player has not
   rated this game yet (or the game carries a rating number), "Not rated yet" shows. */
function averageRatingText(game) {
  if (!game || !game.id) return 'Not rated yet';
  const mine = ratingFor(game.id);
  if (mine > 0) return `${mine} / 5`;
  const n = Number(game.rating);
  if (Number.isFinite(n) && n > 0) return `${n.toFixed(1)} / 5`;
  return 'Not rated yet';
}

/* The table rows for two or three games. */
export function compareTableHTML(aId, bId, cId = '') {
  const a = GAME_MAP[aId];
  const b = GAME_MAP[bId];
  const c = GAME_MAP[cId] || null;
  if (!a || !b) return '';
  const ids = c ? [aId, bId, cId] : [aId, bId];
  const sides = ['a', 'b', 'c'];
  const plays = readPlays();
  const ratings = readRatings();
  const queue = readQueue();
  const favorites = (store.state && store.state.favorites) || [];
  const cell = (id) => ({
    genre: genreOf(GAME_MAP[id].genre).label,
    plays: String(Number(plays[id]) || 0),
    rating: ratings[id] ? `${ratings[id]} / 5` : 'Not rated',
    average: averageRatingText(GAME_MAP[id]),
    queue: queue.includes(id) ? 'Yes' : 'No',
    favorites: favorites.includes(id) ? 'Yes' : 'No',
  });
  const cols = ids.map(cell);
  const rows = [
    ['Genre', 'genre'],
    ['Your plays', 'plays'],
    ['Your rating', 'rating'],
    ['Average rating', 'average'],
    ['In your queue', 'queue'],
    ['In your favorites', 'favorites'],
  ];
  return `
        <table class="cmp-table cmp-table--${ids.length}" data-cmp-table>
          <thead>
            <tr>
              <th scope="col"><span class="sr-only">Measure</span></th>
              ${ids.map((id, i) => `<th scope="col" data-cmp-head="${sides[i]}"><a href="#/game/${esc(id)}">${esc(compareOptionLabel(GAME_MAP[id]))}</a></th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map(([label, key]) => `
            <tr data-cmp-row="${key}">
              <th scope="row">${esc(label)}</th>
              ${cols.map((col, i) => `<td data-cmp-${sides[i]}>${esc(col[key])}</td>`).join('')}
            </tr>`).join('')}
          </tbody>
        </table>`;
}

function pickFrom(ctx, key, fallback) {
  const raw = ctx && ctx.query ? String(ctx.query[key] || '') : '';
  return GAME_MAP[raw] ? raw : fallback;
}

function thirdFallback(aId, bId) {
  return (GAMES.find((g) => g.id !== aId && g.id !== bId) || GAMES[2] || GAMES[0]).id;
}

export function compareView(ctx) {
  const aId = pickFrom(ctx, 'a', GAMES[0].id);
  const fallbackB = (GAMES.find((g) => g.id !== aId) || GAMES[1] || GAMES[0]).id;
  const bId = pickFrom(ctx, 'b', fallbackB);
  const cId = pickFrom(ctx, 'c', thirdFallback(aId, bId));
  const html = `
  <div class="page page--compare">
    ${pageHead({
    eyebrow: 'COMPARE',
    title: 'Compare three games.',
    desc: 'Pick up to three games and see your plays, your rating and other facts from this browser side by side. Nothing is sent to a server.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}
    <section class="panel cmp-panel" aria-label="Compare games">
      <div class="cmp-pickers">
        ${pickerHTML('a', 'First game', aId)}
        ${pickerHTML('b', 'Second game', bId)}
        ${pickerHTML('c', 'Third game', cId)}
      </div>
      <div class="cmp-table-wrap" data-cmp-wrap>${compareTableHTML(aId, bId, cId)}</div>
    </section>
  </div>`;

  return {
    title: 'Compare games', html,
    mount(root) {
      const scope = root && root.querySelector ? root : document;
      const sel = {
        a: scope.querySelector('[data-cmp-pick="a"]'),
        b: scope.querySelector('[data-cmp-pick="b"]'),
        c: scope.querySelector('[data-cmp-pick="c"]'),
      };
      const wrap = scope.querySelector('[data-cmp-wrap]');
      if (!sel.a || !sel.b || !sel.c || !wrap) return null;
      const update = () => {
        const a = GAME_MAP[sel.a.value] ? sel.a.value : GAMES[0].id;
        const b = GAME_MAP[sel.b.value] ? sel.b.value : ((GAMES.find((g) => g.id !== a) || GAMES[0]).id);
        const c = GAME_MAP[sel.c.value] ? sel.c.value : thirdFallback(a, b);
        wrap.innerHTML = compareTableHTML(a, b, c);
        ['a', 'b', 'c'].forEach((side) => {
          const open = scope.querySelector(`[data-cmp-open="${side}"]`);
          if (open) open.setAttribute('href', `#/game/${sel[side].value || ''}`);
        });
        try {
          const params = new URLSearchParams();
          params.set('a', a);
          params.set('b', b);
          params.set('c', c);
          window.history.replaceState(window.history.state, '', `#/compare?${params.toString()}`);
        } catch (err) { /* ignore */ }
      };
      sel.a.addEventListener('change', update);
      sel.b.addEventListener('change', update);
      sel.c.addEventListener('change', update);
      return () => {
        sel.a.removeEventListener('change', update);
        sel.b.removeEventListener('change', update);
        sel.c.removeEventListener('change', update);
      };
    },
  };
}
