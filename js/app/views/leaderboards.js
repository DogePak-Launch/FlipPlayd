// FlipPlayd — Leaderboards page (#/leaderboards).
// Three tabs: Top rated, Most played and Newest. Built from the game catalog plus
// the saved data on this device: your ratings (site state), your plays (site state)
// and your high scores (flipplayd:scores:v1). A tab with no data shows an empty state.

import { icon, esc, pageHead, emptyState, genreOf, compact, starsHTML } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { readRatings } from './game-rating.js';
import { readPlays } from './home-most-played.js';
import { readScores } from './game-scoreboard.js';

const TABS = [
  ['rated', 'Top rated', 'star-fill'],
  ['played', 'Most played', 'flame'],
  ['newest', 'Newest', 'sparkles'],
];

function bestScore(id) {
  const list = readScores(id);
  return list.length ? list[0].score : null;
}

function rowHTML(entry, i) {
  const game = entry.game;
  const genre = genreOf(game.genre);
  const score = entry.score != null ? entry.score : bestScore(game.id);
  return `
    <li class="lb-row" data-lb-row="${i + 1}">
      <span class="lb-rank${i < 3 ? ' is-top' : ''}" aria-label="Rank ${i + 1}">${i === 0 ? icon('crown') : i + 1}</span>
      <a class="lb-art placeholder-art" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}"></a>
      <div class="lb-info">
        <h3><a href="#/game/${esc(game.id)}">${esc(game.title)}</a></h3>
        <p class="lb-meta"><span class="chip chip-static chip-sm">${icon(genre.icon)}${esc(genre.label)}</span>${entry.note}</p>
      </div>
      <div class="lb-side">
        ${score != null ? `<span class="lb-score">${icon('trophy')} Best score: ${esc(compact(score))}</span>` : ''}
        <a class="btn btn-ghost btn-sm" href="#/game/${esc(game.id)}">Open</a>
      </div>
    </li>`;
}

function listHTML(rows) {
  return `<ol class="lb-list" data-lb-list>${rows.map(rowHTML).join('')}</ol>`;
}

function topRatedPanel() {
  const ratings = readRatings();
  const rows = Object.keys(ratings)
    .filter((id) => GAME_MAP[id] && Number(ratings[id]) > 0)
    .map((id) => ({ game: GAME_MAP[id], rating: Number(ratings[id]) }))
    .sort((a, b) => (b.rating - a.rating) || a.game.title.localeCompare(b.game.title) || a.game.id.localeCompare(b.game.id))
    .map((r) => ({
      game: r.game,
      note: `<span class="lb-fact">Your rating: ${starsHTML(r.rating)} ${r.rating} / 5</span>`,
    }));
  if (!rows.length) {
    return emptyState({
      iconName: 'star-fill', title: 'No rated games yet',
      desc: 'Rate a game with the stars on its page. Your ratings then make this board, highest first.',
      actions: '<a class="btn btn-primary" href="#/games">Browse all games</a><a class="btn btn-ghost" href="#/discover">Open Discover</a>',
    });
  }
  return listHTML(rows);
}

function mostPlayedPanel() {
  const plays = readPlays();
  const rows = Object.keys(plays)
    .filter((id) => GAME_MAP[id] && Number(plays[id]) > 0)
    .map((id) => ({ game: GAME_MAP[id], count: Number(plays[id]) }))
    .sort((a, b) => (b.count - a.count) || a.game.title.localeCompare(b.game.title) || a.game.id.localeCompare(b.game.id))
    .map((r) => ({
      game: r.game,
      note: `<span class="lb-fact">${r.count} ${r.count === 1 ? 'play' : 'plays'} saved in this browser</span>`,
    }));
  if (!rows.length) {
    return emptyState({
      iconName: 'flame', title: 'No plays yet',
      desc: 'Open a game, press Play and then Start in the launcher. Each play adds to this board.',
      actions: '<a class="btn btn-primary" href="#/games">Browse all games</a><a class="btn btn-ghost" href="#/discover">Open Discover</a>',
    });
  }
  return listHTML(rows);
}

function newestPanel() {
  /* The catalog has no release dates, so it keeps its own order: the first entries are the newest. */
  const rows = GAMES.map((game, i) => ({
    game,
    note: `<span class="lb-fact">Number ${i + 1} in the catalog</span>`,
  }));
  if (!rows.length) {
    return emptyState({
      iconName: 'gamepad', title: 'The catalog is empty',
      desc: 'New games will show up here when they are added to the catalog.',
      actions: '<a class="btn btn-primary" href="#/discover">Open Discover</a>',
    });
  }
  return listHTML(rows);
}

export function leaderboardsView(ctx) {
  const requested = ctx && ctx.query && TABS.some(([key]) => key === ctx.query.tab) ? ctx.query.tab : 'rated';
  const panels = { rated: topRatedPanel(), played: mostPlayedPanel(), newest: newestPanel() };
  const html = `
  <div class="page page--leaderboards">
    ${pageHead({
      eyebrow: `${icon('trophy')} LEADERBOARDS`,
      title: 'The boards.',
      desc: 'Three boards from the game catalog and the data saved in this browser: your ratings, your plays and your best scores.',
      actions: `<a class="btn btn-ghost" href="#/games">${icon('gamepad')} All games</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Discover games</a>`,
    })}
    <div data-tab-scope>
      <div class="tabs" role="tablist" aria-label="Leaderboard boards" data-tabs="lb">
        ${TABS.map(([key, label, iconName]) => `<button class="tab${requested === key ? ' is-active' : ''}" type="button" role="tab" id="lbtab-${key}" aria-selected="${requested === key}" aria-controls="lbpanel-${key}" data-tab="${key}" tabindex="${requested === key ? '0' : '-1'}">${icon(iconName)} ${esc(label)}</button>`).join('')}
      </div>
      <div class="tab-panels">
        ${TABS.map(([key]) => `<div class="tab-panel" id="lbpanel-${key}" role="tabpanel" aria-labelledby="lbtab-${key}" data-panel="${key}" data-panels="lb" ${requested === key ? '' : 'hidden'}>${panels[key]}</div>`).join('')}
      </div>
    </div>
    <p class="section-fineprint">${icon('info')} Ratings, plays and scores stay on this device. The catalog has no live player counts or release dates yet.</p>
  </div>`;
  return { title: 'Leaderboards', html };
}
