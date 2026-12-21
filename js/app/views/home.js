// FlipPlayd — homepage view.

import {
  icon, esc, getGame, getCreator, railHTML, sectionHead, compact, demoTag,
} from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';

const FEATURED_ID = 'skyforge-saga';

function recommendedGames(state) {
  const favGenres = new Set(state.favorites.map((id) => GAME_MAP[id] && GAME_MAP[id].genre).filter(Boolean));
  const favCreators = new Set(state.favorites.map((id) => GAME_MAP[id] && GAME_MAP[id].creatorId).filter(Boolean));
  return GAMES.map((game) => {
    let score = (game.rating || 0) + Math.log10((game.players || 1) + 1) * 0.3;
    if (favGenres.has(game.genre)) score += 5;
    if (favCreators.has(game.creatorId)) score += 4;
    if (game.hiddenGem) score += 1.4;
    if (game.isNew) score += 1.1;
    return { game, score };
  }).sort((a, b) => b.score - a.score).slice(0, 7).map((entry) => entry.game);
}

function featuredHTML(state) {
  const game = getGame(FEATURED_ID) || GAMES[0];
  if (!game) return '';
  const creator = getCreator(game.creatorId, state);
  const art = game.heroImage || game.banner || game.image;
  const rating = game.rating != null ? `${game.rating.toFixed(1)} rating` : 'Not rated yet';
  return `
  <section class="home-hero" aria-labelledby="home-hero-title">
    <div class="home-hero-copy">
      <p class="home-hero-kicker">Featured game ${demoTag()}</p>
      <h1 id="home-hero-title">${esc(game.title)}</h1>
      <p class="home-hero-desc">${esc(game.heroCopy || game.tagline)}</p>
      <p class="home-hero-byline">By <a href="#/creators/${esc(game.creatorId)}">${esc(creator ? creator.name : 'FlipPlayd Creator')}</a> · ${compact(game.players)} playing in this demo · ${esc(rating)}</p>
      <div class="hero-actions">
        <button class="btn btn-primary btn-lg" type="button" data-action="play-game" data-id="${esc(game.id)}">${icon('play')} <span>Play demo</span></button>
        <a class="btn btn-ghost btn-lg" href="#/game/${esc(game.id)}">Game page ${icon('arrow-right')}</a>
      </div>
    </div>
    <a class="home-hero-art" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}">
      <img src="${esc(art)}" alt="${esc(game.title)} key art" fetchpriority="high" decoding="async">
    </a>
  </section>`;
}

export function homeView() {
  const s = arguments[0] ? arguments[0].state : null;
  const continueEntries = s.library.slice().sort((a, b) => new Date(b.lastPlayed) - new Date(a.lastPlayed)).filter((e) => GAME_MAP[e.gameId]);
  const continueGames = continueEntries.map((e) => GAME_MAP[e.gameId]);
  const recommended = recommendedGames(s);
  const popular = GAMES.slice().sort((a, b) => b.players - a.players).slice(0, 8);
  const recent = GAMES.slice().sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate)).slice(0, 8);

  const html = `
  <div class="page page--home">
    ${featuredHTML(s)}

    <section class="home-app" aria-labelledby="home-app-title">
      <img class="home-app-icon" src="assets/icons/app-icon.svg" alt="" width="72" height="72" loading="lazy">
      <div class="home-app-copy">
        <p class="home-app-kicker">FlipPlayd app · Free install</p>
        <h2 id="home-app-title">Take FlipPlayd with you.</h2>
        <p>Add FlipPlayd to your home screen or desktop. It opens like an app and works offline.</p>
      </div>
      <div class="home-app-actions">
        <button class="btn btn-app-download btn-lg" type="button" data-action="download-app" data-installed-label="Installed">${icon('download')} <span class="dl-label">Download the app</span></button>
      </div>
    </section>

    ${continueGames.length ? `
    <section class="home-section">
      ${sectionHead('Keep playing', { subtitle: 'Demo saves stored in this browser.', href: '#/continue', linkLabel: 'All saved games' })}
      ${railHTML('rail-continue', 'Keep playing', continueGames, s, { card: { showProgress: true } })}
    </section>` : ''}

    <section class="home-section">
      ${sectionHead('Picked for you', { subtitle: 'Based on the games you have favorited.', href: '#/discover', linkLabel: 'Open Discover' })}
      ${railHTML('rail-recommended', 'Picked for you', recommended, s)}
    </section>

    <section class="home-section">
      ${sectionHead('Popular now', { subtitle: 'The busiest demo games today.', href: '#/popular', linkLabel: 'See all' })}
      ${railHTML('rail-popular', 'Popular now', popular, s)}
    </section>

    <section class="home-section">
      ${sectionHead('New releases', { subtitle: 'The latest additions to the demo catalog.', href: '#/games', linkLabel: 'All games' })}
      ${railHTML('rail-recent', 'New releases', recent, s)}
    </section>

    <section class="home-studio" aria-labelledby="home-studio-title">
      <div class="home-studio-copy">
        <p class="home-studio-kicker">FlipPlayd Studio · In development</p>
        <h2 id="home-studio-title">Build your own worlds.</h2>
        <p>Start a project, save drafts and follow tutorials now. The 3D editor and publishing tools arrive later in development.</p>
      </div>
      <div class="home-studio-actions">
        <a class="btn btn-primary btn-lg" href="#/studio">${icon('wand')} Open Studio</a>
        <button class="btn btn-ghost btn-lg" type="button" data-action="new-project">${icon('plus')} New project</button>
      </div>
    </section>
  </div>`;

  return { title: 'Home', html };
}
