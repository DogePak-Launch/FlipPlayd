// FlipPlayd — "Continue playing" row on Home.
// Games you played and did not save to Play Later, newest first, with last played time.
// Plays come from flipplayd:site:v1 (plays, library lastPlayed), the order from the
// Recently played list (flipplayd:recent:v1) and Play Later from the same saved site data.
// The row hides itself when it is empty. Read-only: it never changes saved data.

import { esc, icon, compact, genreOf, myRatingBadge } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { getRecent } from '../store.js';
import { readPlays } from './home-most-played.js';
import { readPlayLater } from './play-later.js';
import { readSavedData, timeText } from './saved.js';
import { rowMenuHTML } from './home-rows.js';

const ART = 'assets/images/home-ui/';
const GENRE_ART = {
  adventure: ['featured-obby', 'rec-island'], social: ['rec-city', 'featured-hangout'], arcade: ['pvp-rainbow', 'featured-obby'],
  racing: ['featured-racers', 'pvp-sky'], creative: ['pvp-builders', 'rec-garden'], mystery: ['pvp-hide', 'pvp-defend'],
  roleplay: ['featured-town', 'rec-fashion'], sports: ['pvp-defend', 'featured-racers'], party: ['pvp-parkour', 'featured-hangout'],
  horror: ['pvp-hide', 'pvp-defend'],
};

function lastPlayedTime(gameId) {
  const saved = readSavedData() || {};
  const entry = Array.isArray(saved.library) ? saved.library.find((e) => e && e.gameId === gameId) : null;
  const raw = entry && typeof entry.lastPlayed === 'string' ? entry.lastPlayed : '';
  if (!raw) return { raw: '', text: 'Played recently' };
  return { raw, text: timeText(raw) || 'Played recently' };
}

/* Up to 6 games: played, not in Play Later, newest first. */
export function continuePlayingGames(limit = 6) {
  const plays = readPlays();
  const playLater = new Set(readPlayLater((id) => Boolean(GAME_MAP[id]) || Boolean(id)));
  const recent = getRecent();
  const ids = [...new Set([...recent, ...Object.keys(plays)])];
  const out = [];
  ids.forEach((id) => {
    if (!GAME_MAP[id] || playLater.has(id)) return;
    const count = plays[id] || 0;
    const last = lastPlayedTime(id);
    if (!count && !last.raw && !recent.includes(id)) return;
    const order = recent.indexOf(id);
    out.push({ id, game: GAME_MAP[id], count, lastRaw: last.raw, lastText: last.text, order: order === -1 ? Number.MAX_SAFE_INTEGER : order });
  });
  /* Newest first: Recently played order first, then by last played time. */
  out.sort((a, b) => (a.order - b.order) || (Date.parse(b.lastRaw) || 0) - (Date.parse(a.lastRaw) || 0));
  return out.slice(0, limit);
}

function cardHTML(item) {
  const g = item.game;
  const genre = genreOf(g.genre);
  const art = GENRE_ART[g.genre] || GENRE_ART.adventure;
  return `
    <article class="nh-card nh-card--favorite nh-card--continue" data-continue-game="${esc(g.id)}" data-last-played="${esc(item.lastRaw)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge" style="--gd-accent:${esc(g.accent)}">
        <a class="nh-art-link" href="#/game/${esc(g.id)}" aria-label="Open ${esc(g.title)}">
          <span class="nh-art"><img class="nh-art-back" src="${ART}${art[0]}.webp" alt="" width="228" height="139" loading="lazy" decoding="async"><img class="nh-art-mark" src="${esc(g.image)}" alt="${esc(g.title)} key art" width="228" height="139" loading="lazy" decoding="async"></span>
        </a>
        ${myRatingBadge(g)}
      </div>
      <a class="nh-card-link" href="#/game/${esc(g.id)}"><h3>${icon(genre.icon)}<span>${esc(g.title)}</span></h3></a>
      <p class="cp-last" data-continue-time>${icon('clock')}${esc(item.lastText)}</p>
      <p class="nh-card-detail">${esc(genre.label)} · ${compact(g.players)} playing</p>
    </article>`;
}

/* The row for Home. Returns '' when there is nothing to continue (so no empty box is drawn). */
export function continuePlayingSection() {
  const items = continuePlayingGames();
  if (!items.length) return '';
  return `
        <section class="nh-section nh-section--continue" data-nh-continue aria-labelledby="nh-continue-title">
          <div class="nh-head"><h2 id="nh-continue-title">Continue playing <span class="nh-count">${items.length}</span></h2><div class="nh-head-tools"><a class="nh-see-all" href="#/continue">See all ${icon('chevron-right')}</a>${rowMenuHTML('continue', 'Continue playing')}</div></div>
          <div class="nh-grid nh-grid--favorites nh-grid--continue">${items.map(cardHTML).join('')}</div>
          <p class="nh-continue-fine">${icon('info')} Games you played and did not save to Play Later, newest first.</p>
        </section>`;
}
