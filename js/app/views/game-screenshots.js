// FlipPlayd — game page screenshots strip and full-screen viewer.
// 3 to 4 thumbnail tiles from the game's real art open a simple viewer with
// Previous / Next arrows, a counter and Escape to close.

import { icon, esc } from '../ui.js';

const ART = 'assets/images/home-ui/';
const GENRE_ART = {
  adventure: ['featured-obby', 'rec-island'], social: ['rec-city', 'featured-hangout'], arcade: ['pvp-rainbow', 'featured-obby'],
  racing: ['featured-racers', 'pvp-sky'], creative: ['pvp-builders', 'rec-garden'], mystery: ['pvp-hide', 'pvp-defend'],
  roleplay: ['featured-town', 'rec-fashion'], sports: ['pvp-defend', 'featured-racers'], party: ['pvp-parkour', 'featured-hangout'],
  horror: ['pvp-hide', 'pvp-defend'],
};

/* 3 or 4 different art files for a game: cover, banner, category art and the hero poster. */
export function screenshotList(game) {
  if (!game) return [];
  const art = GENRE_ART[game.genre] || GENRE_ART.adventure;
  const candidates = [
    game.banner, game.heroImage, game.image,
    `${ART}${art[0]}.webp`, `${ART}${art[1]}.webp`,
    'assets/images/hero-poster.webp',
  ];
  const out = [];
  candidates.forEach((src) => { if (src && !out.includes(src)) out.push(src); });
  return out.slice(0, 4);
}

function shotLabel(game, index) {
  return `${game.title} screenshot ${index + 1}`;
}

export function screenshotsStripHTML(game) {
  const shots = screenshotList(game);
  if (shots.length < 3) return '';
  return `
        <section class="gd-shots" data-gd-shots aria-labelledby="gd-shots-title">
          <div class="gd-shots-head">
            <h2 class="gd-h2" id="gd-shots-title">Screenshots</h2>
            <span class="gd-shots-hint">${icon('image')} ${shots.length} images · press one to view</span>
          </div>
          <div class="gd-shots-grid">
            ${shots.map((src, i) => `<button class="gd-shot" type="button" data-gd-shot="${i}" aria-label="Open screenshot ${i + 1} of ${shots.length} for ${esc(game.title)}"><img src="${esc(src)}" alt="${esc(shotLabel(game, i))}" loading="lazy" decoding="async" width="600" height="338"><span class="gd-shot-num" aria-hidden="true">${i + 1}</span></button>`).join('')}
          </div>
        </section>`;
}

/* Open the viewer for the first screenshot, then wire the tiles, arrows, keys and backdrop.
   Returns a cleanup function for the router. */
export function mountScreenshots(scope, game) {
  const shots = screenshotList(game);
  const grid = scope && scope.querySelector ? scope.querySelector('[data-gd-shots]') : null;
  if (!grid || shots.length < 3) return () => {};

  let viewer = null;
  let index = 0;
  let opener = null;

  const onKey = (event) => {
    if (!viewer) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); return; }
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1); return; }
    if (event.key === 'Tab') {
      /* Keep the keyboard inside the viewer while it is open. */
      const focusables = Array.from(viewer.querySelectorAll('button'));
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  };

  function paint() {
    if (!viewer) return;
    const img = viewer.querySelector('.shot-viewer-img');
    const count = viewer.querySelector('[data-shot-count]');
    if (img) {
      img.src = shots[index];
      img.alt = shotLabel(game, index);
    }
    if (count) count.textContent = `${index + 1} / ${shots.length}`;
  }

  function step(dir) {
    index = (index + dir + shots.length) % shots.length;
    paint();
  }

  function close() {
    if (!viewer) return;
    viewer.remove();
    viewer = null;
    document.removeEventListener('keydown', onKey, true);
    document.body.classList.remove('shot-viewer-open');
    if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
    opener = null;
  }

  function open(start, button) {
    close();
    index = Math.max(0, Math.min(shots.length - 1, Number(start) || 0));
    opener = button || null;
    const wrap = document.createElement('div');
    wrap.className = 'shot-viewer';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', `${game.title} screenshots`);
    wrap.innerHTML = `
      <div class="shot-viewer-backdrop" data-shot-close></div>
      <div class="shot-viewer-stage">
        <button class="shot-viewer-btn shot-viewer-close" type="button" data-shot-close aria-label="Close screenshots" title="Close (Escape)">${icon('x')}</button>
        <button class="shot-viewer-btn shot-viewer-prev" type="button" data-shot-prev aria-label="Previous screenshot" title="Previous (Left arrow)">${icon('chevron-left')}</button>
        <figure class="shot-viewer-figure">
          <img class="shot-viewer-img" src="${esc(shots[index])}" alt="${esc(shotLabel(game, index))}" decoding="async">
          <figcaption class="shot-viewer-cap"><strong>${esc(game.title)}</strong><span data-shot-count>${index + 1} / ${shots.length}</span><span class="shot-viewer-tip">Use the arrow keys to move. Press Escape to close.</span></figcaption>
        </figure>
        <button class="shot-viewer-btn shot-viewer-next" type="button" data-shot-next aria-label="Next screenshot" title="Next (Right arrow)">${icon('chevron-right')}</button>
      </div>`;
    document.body.appendChild(wrap);
    viewer = wrap;
    document.body.classList.add('shot-viewer-open');
    wrap.addEventListener('click', (event) => {
      const t = event.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-shot-close]')) { close(); return; }
      if (t.closest('[data-shot-prev]')) { step(-1); return; }
      if (t.closest('[data-shot-next]')) { step(1); }
    });
    document.addEventListener('keydown', onKey, true);
    const closeBtn = wrap.querySelector('.shot-viewer-close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  const onClick = (event) => {
    const t = event.target;
    if (!t || !t.closest) return;
    const tile = t.closest('[data-gd-shot]');
    if (!tile) return;
    event.preventDefault();
    open(tile.dataset.gdShot, tile);
  };
  grid.addEventListener('click', onClick);

  return () => {
    close();
    grid.removeEventListener('click', onClick);
  };
}
