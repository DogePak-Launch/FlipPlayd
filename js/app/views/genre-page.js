// FlipPlayd — Genre page (#/genre/<genre>): the games in that genre, in category order.

import { icon, esc, gameCard, pageHead, emptyState, genreOf } from '../ui.js';
import { GAMES, GENRES, GENRE_MAP, CATEGORY_MAP } from '../data/games.js';
import { store } from '../store.js';

/* A genre page can be opened with a genre name or one of the eight category names. */
export function genreInfo(slug) {
  return GENRE_MAP[slug] || CATEGORY_MAP[slug] || null;
}

/* The games on a genre page: a genre lists its own games; a category-only name lists its category games. */
export function genreGames(slug) {
  if (GENRE_MAP[slug]) return GAMES.filter((g) => g.genre === slug);
  const cat = CATEGORY_MAP[slug];
  if (!cat) return [];
  return cat.games.map((id) => GAMES.find((g) => g.id === id)).filter(Boolean);
}

export function genreView(ctx) {
  const state = (ctx && ctx.state) || store.state;
  const slug = String((ctx && ctx.params && ctx.params.slug) || '').toLowerCase();
  const genre = genreInfo(slug);
  if (!genre) {
    return {
      title: 'Genre not found',
      html: `<div class="page">${emptyState({
        heading: 'h1', iconName: 'alert', title: 'That genre does not exist',
        desc: `There is no genre called “${esc(slug)}”. Try the All games page instead.`,
        actions: '<a class="btn btn-primary" href="#/all">All games</a><a class="btn btn-ghost" href="#/categories">Categories</a>',
      })}</div>`,
    };
  }
  const games = genreGames(slug);
  const chips = GENRES.map((g) => `<a class="chip${g.slug === slug ? ' is-active' : ''}" href="#/genre/${esc(g.slug)}" ${g.slug === slug ? 'aria-current="page"' : ''}>${icon(g.icon)} ${esc(g.label)} <span class="tab-count">${GAMES.filter((x) => x.genre === g.slug).length}</span></a>`).join('');
  const html = `
  <div class="page page--genre" data-genre-page="${esc(slug)}" style="--cat-color:${esc(genre.color || '#16b889')}">
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/home">Home</a>${icon('chevron-right')}<a href="#/all">All games</a>${icon('chevron-right')}<span aria-current="page">${esc(genre.label)}</span></nav>
    ${pageHead({
    eyebrow: `${icon(genre.icon)} GENRE`,
    title: genre.label,
    desc: `${genre.blurb} ${games.length} ${games.length === 1 ? 'game' : 'games'} in this genre.`,
    actions: `<a class="btn btn-ghost" href="#/all">${icon('gamepad')} All games</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}
    <div class="genre-chips" role="group" aria-label="Other genres" data-genre-chips>${chips}</div>
    ${games.length
    ? `<div class="game-grid" data-genre-grid>${games.map((g) => gameCard(g, state)).join('')}</div>`
    : emptyState({ iconName: 'gamepad', title: 'No games in this genre yet', desc: 'Try another genre or the All games page.', actions: '<a class="btn btn-primary" href="#/all">All games</a>' })}
  </div>`;
  return { title: `${genre.label} games`, html };
}

/* A small genre label link for game pages. */
export function genreLinkHTML(slug, extraClass = '') {
  const genre = genreOf(slug);
  return `<a class="genre-link${extraClass ? ` ${extraClass}` : ''}" href="#/genre/${esc(genre.slug || slug)}">${esc(genre.label || slug)}</a>`;
}
