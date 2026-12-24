// FlipPlayd — All games page (#/all): all 20 games in one A-Z list with a letter jump bar
// and a search box. Every title is "Untitled", so the A-Z order is by game id.

import { icon, esc, gameCard, pageHead } from '../ui.js';
import { GAMES, GENRES } from '../data/games.js';
import { store } from '../store.js';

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
      <div class="game-grid ag-grid">${grp.games.map((g) => `<div class="ag-item" data-ag-item data-ag-id="${esc(g.id)}" data-ag-search="${esc(normalize(`${g.title} ${g.id.replace(/-/g, ' ')} ${(GENRES.find((x) => x.slug === g.genre) || {}).label || ''}`))}">${gameCard(g, state)}</div>`).join('')}</div>
    </section>`).join('');
}

export function allGamesView(ctx) {
  const state = (ctx && ctx.state) || store.state;
  const games = alphaGames();
  const letters = ['#'].concat('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
  const present = new Set(games.map(letterOf));
  const jump = letters.map((l) => (present.has(l)
    ? `<a class="ag-jump-btn" href="#/all" data-ag-jump="${esc(l)}">${esc(l)}</a>`
    : `<span class="ag-jump-btn is-off" aria-disabled="true">${esc(l)}</span>`)).join('');
  const html = `
  <div class="page page--allgames">
    ${pageHead({
    eyebrow: `${icon('gamepad')} ALL GAMES`,
    title: 'Every game, A to Z.',
    desc: `${games.length} games in one list. Jump to a letter or search by name.`,
    actions: `<a class="btn btn-ghost" href="#/help">${icon('info')} Help</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}
    <div class="ag-tools panel">
      <label class="ag-search">
        <span class="sr-only">Search all games</span>
        ${icon('search')}
        <input class="input" id="ag-search" type="search" placeholder="Search games by name or genre…" autocomplete="off" spellcheck="false" data-ag-search-input>
      </label>
      <p class="ag-count" role="status" aria-live="polite" data-ag-count>Showing all ${games.length} games.</p>
      <nav class="ag-jump" aria-label="Jump to a letter" data-ag-jumpbar>${jump}</nav>
    </div>
    <div class="ag-list" data-ag-list>${listHTML(games, state)}</div>
    <p class="mini-empty" data-ag-empty hidden>${icon('search')} <span>No games match that search. Try another word.</span></p>
  </div>`;

  return {
    title: 'All Games', html,
    mount(root) {
      const input = root.querySelector('[data-ag-search-input]');
      const list = root.querySelector('[data-ag-list]');
      const empty = root.querySelector('[data-ag-empty]');
      const count = root.querySelector('[data-ag-count]');
      const bar = root.querySelector('[data-ag-jumpbar]');
      if (!input || !list) return undefined;
      const apply = (raw, scrollToLetter) => {
        const q = normalize(raw);
        const shown = games.filter((g) => matchAllGames(g, q));
        const ids = new Set(shown.map((g) => g.id));
        /* Hide cards that do not match, then hide a letter group with no cards left. */
        list.querySelectorAll('[data-ag-item]').forEach((el) => { el.hidden = !ids.has(el.dataset.agId); });
        const groups = Array.from(list.querySelectorAll('[data-ag-group]'));
        groups.forEach((grp) => { grp.hidden = !grp.querySelector('[data-ag-item]:not([hidden])'); });
        if (bar) {
          bar.querySelectorAll('[data-ag-jump]').forEach((el) => { el.classList.toggle('is-off', !groups.some((g) => g.dataset.agGroup === el.dataset.agJump && !g.hidden)); });
        }
        if (count) count.textContent = q ? `${shown.length} of ${games.length} games match “${raw.trim()}”.` : `Showing all ${games.length} games.`;
        if (empty) empty.hidden = shown.length > 0;
        if (scrollToLetter) {
          const target = groups.find((g) => g.dataset.agGroup === scrollToLetter && !g.hidden);
          if (target && typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'start' });
        }
      };
      const onInput = () => apply(input.value, null);
      const onClick = (event) => {
        const jump = event.target.closest && event.target.closest('[data-ag-jump]');
        if (!jump) return;
        event.preventDefault();
        apply(input.value, jump.dataset.agJump);
      };
      input.addEventListener('input', onInput);
      if (bar) bar.addEventListener('click', onClick);
      return () => { input.removeEventListener('input', onInput); if (bar) bar.removeEventListener('click', onClick); };
    },
  };
}
