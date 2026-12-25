// FlipPlayd — "#/pulse" This week on FlipPlayd: new arrivals, top rated, most
// played, the genre spotlight of the day and a "Your week" summary.
// Everything comes from the catalog and the saved data in this browser.

import { icon, esc, gameCard, pageHead, sectionHead } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { readPlays } from './home-most-played.js';
import { readRatings } from './game-rating.js';
import { playtimeStats, durationText } from './playtime.js';
import { spotlightOfDay } from './genre-spotlight.js';

/* Games with the most saved plays, highest first. Ties keep catalog order. */
export function topPlayed(limit = 4) {
  const plays = readPlays();
  const order = new Map(GAMES.map((g, i) => [g.id, i]));
  return Object.keys(plays)
    .filter((id) => GAME_MAP[id] && plays[id] > 0)
    .sort((a, b) => (plays[b] - plays[a]) || (order.get(a) - order.get(b)))
    .slice(0, limit)
    .map((id) => GAME_MAP[id]);
}

/* Games with the highest saved ratings, highest first. Ties keep catalog order. */
export function topRated(limit = 4) {
  const ratings = readRatings();
  const order = new Map(GAMES.map((g, i) => [g.id, i]));
  return Object.keys(ratings)
    .filter((id) => GAME_MAP[id] && ratings[id] > 0)
    .sort((a, b) => (ratings[b] - ratings[a]) || (order.get(a) - order.get(b)))
    .slice(0, limit)
    .map((id) => GAME_MAP[id]);
}

function gridHTML(games, state) {
  return `<div class="game-grid pl-grid">${games.map((g) => gameCard(g, state)).join('')}</div>`;
}

export function pulseView(ctx) {
  const state = (ctx && ctx.state) || store.state;
  const stats = playtimeStats();
  const arrivals = GAMES.slice(0, 4);
  const rated = topRated(4);
  const played = topPlayed(4);
  const spot = spotlightOfDay();
  const daysPlayed = stats.weekDaysPlayed || 0;
  const html = `
  <div class="page page--pulse">
    ${pageHead({
    eyebrow: `${icon('flame')} PULSE`,
    title: 'This week on FlipPlayd.',
    desc: 'What is fresh, what players rate high, what gets played most and the genre in the spotlight today. New arrivals and charts use the catalog; your plays and ratings come from this browser.',
    actions: `<a class="btn btn-ghost" href="#/playtime">${icon('clock')} Playtime stats</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Open Discover</a>`,
  })}

    <section class="panel pl-week" data-pulse-week aria-labelledby="pl-week-title">
      <div class="panel-title-row"><h2 id="pl-week-title">${icon('calendar')} Your week</h2><span class="pl-week-range">Last 7 days</span></div>
      <div class="pl-week-stats">
        <div class="pl-week-stat"><strong data-pulse-plays>${stats.weekPlays}</strong><small>${stats.weekPlays === 1 ? 'play' : 'plays'}</small></div>
        <div class="pl-week-stat"><strong data-pulse-minutes>${esc(durationText(stats.weekMinutes))}</strong><small>played</small></div>
        <div class="pl-week-stat"><strong data-pulse-days>${daysPlayed}</strong><small>${daysPlayed === 1 ? 'day' : 'days'} played</small></div>
      </div>
      <p class="section-fineprint">${icon('info')} One play counts as about six minutes. The numbers come from the plays saved in this browser. <a href="#/playtime">Open Playtime stats</a></p>
    </section>

    <section class="home-section pl-section" data-pulse-section="new-arrivals">
      ${sectionHead('New arrivals', { iconName: 'sparkles', color: '#2fd8ff', subtitle: 'The newest entries in the catalog.', href: '#/all', linkLabel: 'All games' })}
      ${gridHTML(arrivals, state)}
    </section>

    <section class="home-section pl-section" data-pulse-section="top-rated">
      ${sectionHead('Top rated', { iconName: 'star', color: '#ffb84d', subtitle: rated.length ? 'The games you rated highest on this device.' : 'No ratings saved yet. Rate a game and it shows up here first.', href: '#/discover', linkLabel: 'Find a game' })}
      ${gridHTML(rated.length ? rated : arrivals, state)}
    </section>

    <section class="home-section pl-section" data-pulse-section="most-played">
      ${sectionHead('Most played', { iconName: 'flame', color: '#ff7a3d', subtitle: played.length ? 'The games you started most in this browser.' : 'No plays saved yet. Play a game and it shows up here first.', href: '#/playtime', linkLabel: 'Playtime stats' })}
      ${gridHTML(played.length ? played : arrivals, state)}
    </section>

    <section class="gsp-band pl-spot" data-pulse-spotlight="${esc(spot.slug)}" style="--gsp-color:${esc(spot.color || '#16b889')}" aria-labelledby="pl-spot-title">
      <div class="gsp-head">
        <span class="gsp-icon" aria-hidden="true">${icon(spot.icon || 'sparkles')}</span>
        <div class="gsp-copy">
          <p class="eyebrow">${icon('sparkles')} GENRE SPOTLIGHT OF THE DAY</p>
          <h2 id="pl-spot-title">${esc(spot.label)}</h2>
          <p>${esc(spot.blurb || '')} Three games from this genre, picked fresh each day.</p>
        </div>
        <a class="btn btn-ghost btn-sm" href="#/genre/${esc(spot.slug)}">Open the genre ${icon('arrow-right')}</a>
      </div>
      <div class="game-grid gsp-grid">${spot.games.map((g) => gameCard(g, state)).join('')}</div>
    </section>
  </div>`;

  return { title: 'Pulse', html };
}
