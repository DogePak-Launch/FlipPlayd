// FlipPlayd — first-visit tour.
// Three small steps: play a game, save to Play Later, earn coins. It shows once on the
// first visit, can be skipped, and can be opened again from Settings (#/settings).
// The "seen" flag stays in its own key so it is not part of the saved site data.

import { icon, esc } from '../ui.js';

export const TOUR_KEY = 'flipplayd:tour:v1';

export const TOUR_STEPS = [
  {
    icon: 'play',
    title: 'Play a game',
    text: 'Open any game card and press Play. Your recently played list, play streak and Playtime Stats fill up as you play.',
    href: '#/discover', link: 'Find a game',
  },
  {
    icon: 'bookmark-fill',
    title: 'Save to Play Later',
    text: 'Use the bookmark on a game to save it for later. It waits for you on the Play Later page.',
    href: '#/play-later', link: 'Open Play Later',
  },
  {
    icon: 'coin',
    title: 'Earn coins',
    text: 'Complete daily quests on Home to earn Flip Coins. Spend them in the Badge shop on cosmetic badges.',
    href: '#/shop', link: 'Visit the shop',
  },
];

export function tourSeen() {
  try { return window.localStorage.getItem(TOUR_KEY) === 'seen'; } catch (err) { return false; }
}

export function markTourSeen() {
  try { window.localStorage.setItem(TOUR_KEY, 'seen'); return true; } catch (err) { return false; }
}

export function resetTour() {
  try { window.localStorage.removeItem(TOUR_KEY); } catch (err) { /* ignore */ }
}

/* Show the tour now (first visit, or again from Settings). It is drawn above the page. */
export function openTour(startStep = 0) {
  closeTour();
  let step = Math.max(0, Math.min(TOUR_STEPS.length - 1, Number(startStep) || 0));
  const wrap = document.createElement('div');
  wrap.className = 'tour-backdrop';
  wrap.setAttribute('data-tour', 'open');
  document.body.appendChild(wrap);
  let lastFocus = document.activeElement;

  function done(seen = true) {
    if (seen) markTourSeen();
    closeTour();
  }

  function draw() {
    const s = TOUR_STEPS[step];
    const last = step === TOUR_STEPS.length - 1;
    wrap.innerHTML = `<section class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
      <div class="tour-top">
        <span class="tour-step">Step ${step + 1} of ${TOUR_STEPS.length}</span>
        <button class="tour-skip" type="button" data-tour="skip" aria-label="Skip the tour">Skip tour ${icon('x')}</button>
      </div>
      <span class="tour-icon" aria-hidden="true">${icon(s.icon)}</span>
      <h2 id="tour-title">${esc(s.title)}</h2>
      <p id="tour-text">${esc(s.text)}</p>
      <div class="tour-dots" aria-hidden="true">${TOUR_STEPS.map((_, i) => `<i class="${i === step ? 'is-on' : ''}"></i>`).join('')}</div>
      <div class="tour-actions">
        ${step > 0 ? `<button class="btn btn-ghost btn-sm" type="button" data-tour="back">Back</button>` : `<a class="btn btn-ghost btn-sm" href="${esc(s.href)}" data-tour="go">${esc(s.link)} ${icon('arrow-right')}</a>`}
        <button class="btn btn-primary btn-sm" type="button" data-tour="next">${last ? 'Finish' : 'Next'} ${icon(last ? 'check' : 'arrow-right')}</button>
      </div>
    </section>`;
    const primary = wrap.querySelector('[data-tour="next"]');
    if (primary) primary.focus({ preventScroll: true });
  }

  function onClick(event) {
    const t = event.target.closest ? event.target.closest('[data-tour]') : null;
    if (!t) return;
    const act = t.dataset.tour;
    if (act === 'skip') { event.preventDefault(); done(true); }
    else if (act === 'next') { event.preventDefault(); if (step >= TOUR_STEPS.length - 1) done(true); else { step += 1; draw(); } }
    else if (act === 'back') { event.preventDefault(); step = Math.max(0, step - 1); draw(); }
    else if (act === 'go') { markTourSeen(); closeTour(); }
  }
  function onKey(event) {
    if (event.key === 'Escape') { event.preventDefault(); done(true); }
  }
  wrap.addEventListener('click', onClick);
  /* A click on the dark backdrop counts as Skip. */
  wrap.addEventListener('mousedown', (event) => { if (event.target === wrap) done(true); });
  document.addEventListener('keydown', onKey);
  wrap._close = () => {
    document.removeEventListener('keydown', onKey);
    if (typeof lastFocus === 'object' && lastFocus && lastFocus.focus && lastFocus.isConnected) {
      try { lastFocus.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
    lastFocus = null;
  };
  draw();
  return wrap;
}

export function closeTour() {
  document.querySelectorAll('.tour-backdrop').forEach((el) => {
    if (typeof el._close === 'function') { try { el._close(); } catch (err) { /* ignore */ } }
    el.remove();
  });
}

/* First visit: show the tour once, a moment after the page is drawn. */
export function maybeStartTour() {
  if (tourSeen()) return false;
  if (document.querySelector('.tour-backdrop')) return false;
  window.setTimeout(() => {
    if (!tourSeen() && !document.querySelector('.tour-backdrop')) openTour(0);
  }, 500);
  return true;
}
