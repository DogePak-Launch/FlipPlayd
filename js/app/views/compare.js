// FlipPlayd — Compare games (#/compare).
// Two game pickers side by side and a small table: genre, your plays, your rating,
// average rating, in your queue and in your favorites. The table is read from data
// already saved in this browser. The two picks stay in the address (#/compare?a=..&b=..).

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

/* The table rows for two games. */
export function compareTableHTML(aId, bId) {
  const a = GAME_MAP[aId];
  const b = GAME_MAP[bId];
  if (!a || !b) return '';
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
  const colA = cell(aId);
  const colB = cell(bId);
  const rows = [
    ['Genre', 'genre'],
    ['Your plays', 'plays'],
    ['Your rating', 'rating'],
    ['Average rating', 'average'],
    ['In your queue', 'queue'],
    ['In your favorites', 'favorites'],
  ];
  return `
        <table class="cmp-table" data-cmp-table>
          <thead>
            <tr>
              <th scope="col"><span class="sr-only">Measure</span></th>
              <th scope="col" data-cmp-head="a"><a href="#/game/${esc(aId)}">${esc(compareOptionLabel(a))}</a></th>
              <th scope="col" data-cmp-head="b"><a href="#/game/${esc(bId)}">${esc(compareOptionLabel(b))}</a></th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(([label, key]) => `
            <tr data-cmp-row="${key}">
              <th scope="row">${esc(label)}</th>
              <td data-cmp-a>${esc(colA[key])}</td>
              <td data-cmp-b>${esc(colB[key])}</td>
            </tr>`).join('')}
          </tbody>
        </table>`;
}

function pickFrom(ctx, key, fallback) {
  const raw = ctx && ctx.query ? String(ctx.query[key] || '') : '';
  return GAME_MAP[raw] ? raw : fallback;
}

export function compareView(ctx) {
  const aId = pickFrom(ctx, 'a', GAMES[0].id);
  const fallbackB = (GAMES.find((g) => g.id !== aId) || GAMES[1] || GAMES[0]).id;
  const bId = pickFrom(ctx, 'b', fallbackB);
  const html = `
  <div class="page page--compare">
    ${pageHead({
    eyebrow: 'COMPARE',
    title: 'Compare two games.',
    desc: 'Pick two games and see your plays, your rating and other facts from this browser side by side. Nothing is sent to a server.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}
    <section class="panel cmp-panel" aria-label="Compare two games">
      <div class="cmp-pickers">
        ${pickerHTML('a', 'First game', aId)}
        <span class="cmp-vs" aria-hidden="true">VS</span>
        ${pickerHTML('b', 'Second game', bId)}
      </div>
      <div class="cmp-table-wrap" data-cmp-wrap>${compareTableHTML(aId, bId)}</div>
    </section>
  </div>`;

  return {
    title: 'Compare games', html,
    mount(root) {
      const scope = root && root.querySelector ? root : document;
      const selA = scope.querySelector('[data-cmp-pick="a"]');
      const selB = scope.querySelector('[data-cmp-pick="b"]');
      const wrap = scope.querySelector('[data-cmp-wrap]');
      if (!selA || !selB || !wrap) return null;
      const update = () => {
        const a = GAME_MAP[selA.value] ? selA.value : GAMES[0].id;
        const b = GAME_MAP[selB.value] ? selB.value : ((GAMES.find((g) => g.id !== a) || GAMES[0]).id);
        wrap.innerHTML = compareTableHTML(a, b);
        const openA = scope.querySelector('[data-cmp-open="a"]');
        const openB = scope.querySelector('[data-cmp-open="b"]');
        if (openA) openA.setAttribute('href', `#/game/${a}`);
        if (openB) openB.setAttribute('href', `#/game/${b}`);
        try {
          const params = new URLSearchParams();
          params.set('a', a);
          params.set('b', b);
          window.history.replaceState(window.history.state, '', `#/compare?${params.toString()}`);
        } catch (err) { /* ignore */ }
      };
      selA.addEventListener('change', update);
      selB.addEventListener('change', update);
      return () => {
        selA.removeEventListener('change', update);
        selB.removeEventListener('change', update);
      };
    },
  };
}
