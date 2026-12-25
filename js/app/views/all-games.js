// FlipPlayd — All games page (#/all): all 20 games in one A-Z list with a letter jump bar,
// a search box, a Sort select (A to Z / Z to A) and genre filter chips.
// Every title is "Untitled", so the A-Z order is by game id.

import { icon, esc, gameCard, pageHead, genreOf } from '../ui.js';
import { GAMES, GENRES } from '../data/games.js';
import { store } from '../store.js';
import { GAME_STATUSES, getStatus, statusLabel } from './game-status.js';

/* A-Z list: by title, then by id (the ids keep the list in a fixed order). */
export function alphaGames() {
  return GAMES.slice().sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

/* The search matches the title, the id words and the genre name. */
export function matchAllGames(game, query) {
  const q = normalize(query);
  if (!q) return true;
  const genre = GENRES.find((g) => g.slug === game.genre);
  const hay = normalize([game.title, game.id.replace(/-/g, ' '), genre ? genre.label : ''].join(' '));
  return q.split(/\s+/).every((term) => hay.includes(term));
}

/* One letter of the jump bar for a game: the first letter of its title. */
export function letterOf(game) {
  const ch = String(game.title || '').trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(ch) ? ch : '#';
}

/* Games that have at least one entry, in catalog genre order. */
const GENRE_OPTIONS = GENRES.filter((g) => GAMES.some((game) => game.genre === g.slug));

/* Sort the list: A to Z (default) or Z to A. */
export function sortAllGames(list, sort) {
  const dir = sort === 'za' ? -1 : 1;
  return list.slice().sort((a, b) => dir * (a.title.localeCompare(b.title) || a.id.localeCompare(b.id)));
}

function listHTML(games, state) {
  if (!games.length) return '';
  const groups = [];
  games.forEach((g) => {
    const letter = letterOf(g);
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) last.games.push(g);
    else groups.push({ letter, games: [g] });
  });
  return groups.map((grp) => `
    <section class="ag-group" data-ag-group="${esc(grp.letter)}" aria-labelledby="ag-letter-${esc(grp.letter === '#' ? 'num' : grp.letter)}">
      <h2 class="ag-letter" id="ag-letter-${esc(grp.letter === '#' ? 'num' : grp.letter)}">${esc(grp.letter)}</h2>
      <div class="game-grid ag-grid">${grp.games.map((g) => `<div class="ag-item" data-ag-item data-ag-id="${esc(g.id)}" data-ag-item-genre="${esc(g.genre)}" data-ag-search="${esc(normalize(`${g.title} ${g.id.replace(/-/g, ' ')} ${(GENRES.find((x) => x.slug === g.genre) || {}).label || ''}`))}">${gameCard(g, state)}</div>`).join('')}</div>
    </section>`).join('');
}

function jumpHTML(letters, present) {
  return letters.map((l) => (present.has(l)
    ? `<a class="ag-jump-btn" href="#/all" data-ag-jump="${esc(l)}">${esc(l)}</a>`
    : `<span class="ag-jump-btn is-off" aria-disabled="true">${esc(l)}</span>`)).join('');
}

export function allGamesView(ctx) {
  const state = (ctx && ctx.state) || store.state;
  const games = alphaGames();
  const letters = ['#'].concat('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
  const present = new Set(games.map(letterOf));
  const html = `
  <div class="page page--allgames">
    ${pageHead({
    eyebrow: `${icon('gamepad')} ALL GAMES`,
    title: 'Every game, A to Z.',
    desc: `${games.length} games in one list. Jump to a letter, search by name, or pick a genre.`,
    actions: `<a class="btn btn-ghost" href="#/help">${icon('info')} Help</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}
    <div class="ag-tools panel">
      <label class="ag-search">
        <span class="sr-only">Search all games</span>
        ${icon('search')}
        <input class="input" id="ag-search" type="search" placeholder="Search games by name or genre…" autocomplete="off" spellcheck="false" data-ag-search-input>
      </label>
      <div class="ag-filters">
        <label class="ag-sort-field">
          <span class="sbar-label">${icon('sort')} Sort</span>
          <select class="input input-select input-sm ag-sort" data-ag-sort aria-label="Sort games">
            <option value="az">A to Z</option>
            <option value="za">Z to A</option>
          </select>
        </label>
        <label class="ag-sort-field">
          <span class="sbar-label">${icon('tag')} My games</span>
          <select class="input input-select input-sm ag-sort" data-ag-status aria-label="Filter my games by status">
            <option value="all">All statuses</option>
            ${GAME_STATUSES.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('')}
          </select>
        </label>
        <div class="ag-chips" role="group" aria-label="Filter games by genre" data-ag-genres>
          <button class="chip chip-sm is-active" type="button" data-ag-genre="all" aria-pressed="true">${icon('grid')} All</button>
          ${GENRE_OPTIONS.map((g) => `<button class="chip chip-sm" type="button" data-ag-genre="${esc(g.slug)}" aria-pressed="false"><i class="dsc-chip-dot" style="background:${esc(g.color || '#16b889')}"></i>${esc(g.label)}</button>`).join('')}
        </div>
      </div>
      <p class="ag-count" role="status" aria-live="polite" data-ag-count>Showing all ${games.length} games.</p>
      <nav class="ag-jump" aria-label="Jump to a letter" data-ag-jumpbar>${jumpHTML(letters, present)}</nav>
    </div>
    <div class="ag-list" data-ag-list>${listHTML(games, state)}</div>
    <p class="mini-empty" data-ag-empty hidden>${icon('search')} <span data-ag-empty-text>No games match that search. Try another word.</span></p>
  </div>`;

  return {
    title: 'All Games', html,
    mount(root) {
      const input = root.querySelector('[data-ag-search-input]');
      const list = root.querySelector('[data-ag-list]');
      const empty = root.querySelector('[data-ag-empty]');
      const emptyText = root.querySelector('[data-ag-empty-text]');
      const count = root.querySelector('[data-ag-count]');
      const bar = root.querySelector('[data-ag-jumpbar]');
      const sortSel = root.querySelector('[data-ag-sort]');
      const genreWrap = root.querySelector('[data-ag-genres]');
      if (!input || !list) return undefined;
      const statusSel = root.querySelector('[data-ag-status]');
      let genre = 'all';
      let sort = 'az';
      let status = 'all';

      const apply = (raw, scrollToLetter) => {
        const q = normalize(raw);
        const shown = sortAllGames(games.filter((g) => matchAllGames(g, q) && (genre === 'all' || g.genre === genre) && (status === 'all' || getStatus(g.id) === status)), sort);
        list.innerHTML = listHTML(shown, store.state);
        const presentLetters = new Set(shown.map(letterOf));
        if (bar) bar.innerHTML = jumpHTML(letters, presentLetters);
        const filtersOn = genre !== 'all' || q !== '' || status !== 'all';
        if (count) {
          count.textContent = filtersOn
            ? `${shown.length} of ${games.length} games${genre !== 'all' ? ` in ${genreOf(genre).label}` : ''}${status !== 'all' ? ` with status ${statusLabel(status)}` : ''}${q ? ` match “${raw.trim()}”` : ''} · ${sort === 'za' ? 'Z to A' : 'A to Z'}.`
            : `Showing all ${games.length} games · A to Z.`;
        }
        if (empty) empty.hidden = shown.length > 0;
        if (emptyText) {
          emptyText.textContent = status !== 'all' && genre === 'all' && q === ''
            ? 'No games have this status yet. Pick a status on a game page to add it here.'
            : genre !== 'all'
              ? 'No games match that genre and search. Pick another genre or clear the search.'
              : 'No games match that search. Try another word.';
        }
        if (scrollToLetter) {
          const target = list.querySelector(`[data-ag-group="${CSS.escape(scrollToLetter)}"]`);
          if (target && typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'start' });
        }
      };
      const onInput = () => apply(input.value, null);
      const onSort = () => {
        sort = sortSel && sortSel.value === 'za' ? 'za' : 'az';
        apply(input.value, null);
      };
      const onStatus = () => {
        status = GAME_STATUSES.some((s) => s.id === statusSel.value) ? statusSel.value : 'all';
        apply(input.value, null);
      };
      const onClick = (event) => {
        const jump = event.target.closest && event.target.closest('[data-ag-jump]');
        if (jump) {
          event.preventDefault();
          const target = list.querySelector(`[data-ag-group="${CSS.escape(jump.dataset.agJump)}"]`);
          if (target && typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'start' });
          return;
        }
        const chip = event.target.closest && event.target.closest('[data-ag-genre]');
        if (chip) {
          genre = GENRE_OPTIONS.some((g) => g.slug === chip.dataset.agGenre) ? chip.dataset.agGenre : 'all';
          if (genreWrap) {
            genreWrap.querySelectorAll('[data-ag-genre]').forEach((el) => {
              const on = el.dataset.agGenre === genre;
              el.classList.toggle('is-active', on);
              el.setAttribute('aria-pressed', String(on));
            });
          }
          apply(input.value, null);
        }
      };
      input.addEventListener('input', onInput);
      if (sortSel) sortSel.addEventListener('change', onSort);
      if (statusSel) statusSel.addEventListener('change', onStatus);
      if (bar) bar.addEventListener('click', onClick);
      if (genreWrap) genreWrap.addEventListener('click', onClick);
      apply('', null);
      return () => {
        input.removeEventListener('input', onInput);
        if (sortSel) sortSel.removeEventListener('change', onSort);
        if (statusSel) statusSel.removeEventListener('change', onStatus);
        if (bar) bar.removeEventListener('click', onClick);
        if (genreWrap) genreWrap.removeEventListener('click', onClick);
      };
    },
  };
}
