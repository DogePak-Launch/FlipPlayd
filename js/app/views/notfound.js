// FlipPlayd — 404 view.

import { icon, pageHead, gameGrid } from '../ui.js';
import { GAMES } from '../data/games.js';

export function notFoundView(ctx) {
  const picks = GAMES.slice(0, 4);
  const html = `
  <div class="page page--notfound">
    <section class="notfound-hero">
      <div class="notfound-art" aria-hidden="true">
        <span class="notfound-glow"></span>
        <span class="notfound-code">4</span>
        <span class="notfound-planet">${icon('compass')}</span>
        <span class="notfound-code">4</span>
      </div>
      <span class="eyebrow">${icon('compass')} PAGE NOT FOUND</span>
      <h1>This page drifted off the map.</h1>
      <p>The address <code>${ctx && ctx.path ? String(ctx.path) : ''}</code> does not match a FlipPlayd page. It may have moved, or the link may be mistyped. Try one of these instead:</p>
      <div class="notfound-actions">
        <a class="btn btn-primary btn-lg" href="#/home">${icon('home')} Back to Home</a>
        <a class="btn btn-hero-ghost btn-lg" href="#/discover">${icon('compass')} Discover games</a>
        <button class="btn btn-hero-ghost btn-lg" type="button" data-action="open-search">${icon('search')} Search FlipPlayd</button>
      </div>
      <div class="notfound-links">
        <a href="#/popular">${icon('flame')} Popular</a>
        <a href="#/collections">${icon('layers')} Collections</a>
        <a href="#/community">${icon('users')} Community</a>
        <a href="#/studio">${icon('wand')} Studio</a>
        <a href="#/settings">${icon('sliders')} Settings</a>
      </div>
    </section>

    <section class="section">
      ${pageHead({ heading: 'h2', eyebrow: 'WHILE YOU ARE HERE', title: 'Popular demo experiences', desc: 'A few sample worlds other players are exploring. All game data on this site is demonstration data.' })}
      ${gameGrid(picks, ctx.state, { cols: 4 })}
    </section>
  </div>`;
  return { title: 'Page not found', html, notFound: true };
}
