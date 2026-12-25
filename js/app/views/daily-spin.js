// FlipPlayd — Daily spin: a free wheel for coins, once a day.
// The wheel shows on Home and as a card in the Badge Shop. It costs nothing to spin.
// Saved in the existing site data (flipplayd:site:v1): coins (existing field), spinDay
// (local date YYYY-MM-DD of the last spin) and spinCount (how many spins in total).

import { icon, fmtInt } from '../ui.js';
import { store } from '../store.js';
import { toast } from '../toast.js';
import { refresh } from '../router.js';
import { readSavedData, changeSaved, todayKey } from './saved.js';
import { logCoins } from './coin-log.js';

/* Wheel rewards in wheel order. The first slice sits at the top of the wheel. */
export const SPIN_PRIZES = [10, 25, 15, 50, 20, 30, 40, 5];
export const WHEEL_COLORS = ['#16b889', '#2fd8ff', '#7c5cf6', '#ffb84d', '#ff5fa2', '#b9ff4b', '#ff8a4c', '#8ef0a8'];
const SLICE = 360 / SPIN_PRIZES.length;

/* The saved spin fields and coin balance. */
export function readSpin() {
  const s = readSavedData() || store.state || {};
  return {
    day: typeof s.spinDay === 'string' ? s.spinDay : '',
    count: Number.isFinite(s.spinCount) ? s.spinCount : 0,
    coins: Number.isFinite(s.coins) ? s.coins : 0,
  };
}

export function spunToday(date = new Date()) {
  return readSpin().day === todayKey(date);
}

/* Pick the prize for a spin. rand() returns 0..1; the reward is random and fair. */
export function pickPrize(rand = Math.random) {
  const i = Math.min(SPIN_PRIZES.length - 1, Math.floor(rand() * SPIN_PRIZES.length));
  return { index: i, coins: SPIN_PRIZES[i] };
}

/* Spin once for today. Returns { ok, coins, index } or { ok: false, reason: 'today' | 'save' }. */
export function spinToday(rand = Math.random, date = new Date()) {
  const today = todayKey(date);
  if (readSpin().day === today) return { ok: false, reason: 'today' };
  const prize = pickPrize(rand);
  let reason = 'ok';
  const saved = changeSaved((s) => {
    if (s.spinDay === today) { reason = 'today'; return false; }
    const coins = Number.isFinite(s.coins) ? s.coins : 0;
    s.coins = coins + prize.coins;
    s.spinDay = today;
    s.spinCount = (Number.isFinite(s.spinCount) ? s.spinCount : 0) + 1;
    return true;
  });
  if (!saved || reason !== 'ok') return { ok: false, reason: reason === 'today' ? 'today' : 'save' };
  logCoins(prize.coins, 'spin', 'Daily spin');
  try { store.update(() => {}); } catch (err) { /* saved coins are right */ }
  return { ok: true, coins: prize.coins, index: prize.index };
}

/* One wedge of the wheel as an SVG path. 0 degrees is the top; wedges go clockwise. */
function wedgePath(i, r = 96) {
  const a0 = ((i * SLICE - 90) * Math.PI) / 180;
  const a1 = (((i + 1) * SLICE - 90) * Math.PI) / 180;
  const x0 = 100 + r * Math.cos(a0); const y0 = 100 + r * Math.sin(a0);
  const x1 = 100 + r * Math.cos(a1); const y1 = 100 + r * Math.sin(a1);
  return `M100 100 L${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
}

function wheelSVG() {
  const wedges = SPIN_PRIZES.map((coins, i) => `<path d="${wedgePath(i)}" fill="${WHEEL_COLORS[i % WHEEL_COLORS.length]}" stroke="#fff" stroke-width="1.5"/>`).join('');
  const labels = SPIN_PRIZES.map((coins, i) => {
    const mid = i * SLICE + SLICE / 2;
    return `<text x="100" y="26" text-anchor="middle" transform="rotate(${mid} 100 100)" class="ds-wheel-label">${coins}</text>`;
  }).join('');
  return `<svg class="ds-wheel-svg" viewBox="0 0 200 200" role="img" aria-label="Prize wheel with ${SPIN_PRIZES.length} coin prizes">
      <circle cx="100" cy="100" r="97" fill="#fff" stroke="#dfeae6" stroke-width="2"/>
      ${wedges}${labels}
      <circle cx="100" cy="100" r="17" fill="#fff" stroke="#dfeae6" stroke-width="2"/>
    </svg>
    <span class="ds-pointer" aria-hidden="true"></span>`;
}

/* Home panel: the wheel, the Spin button and the coins balance. */
export function spinSectionHTML(extraClass = '') {
  const spin = readSpin();
  const done = spunToday();
  return `
    <section class="panel ds-card${extraClass ? ` ${extraClass}` : ''}" data-daily-spin aria-labelledby="ds-title">
      <div class="ds-copy">
        <p class="ds-eyebrow">${icon('gift')} DAILY SPIN</p>
        <h2 id="ds-title">Spin the wheel for coins</h2>
        <p class="ds-lead">One free spin every day. No coins needed to spin.</p>
        <p class="ds-status" data-spin-status role="status">${done ? `${icon('check')} You spun today. Come back tomorrow for another free spin.` : `${icon('coin')} Your free spin is ready.`}</p>
        <div class="ds-actions">
          <button class="btn btn-primary" type="button" data-spin-go ${done ? 'disabled aria-disabled="true"' : ''}>${icon(done ? 'check' : 'gift')} <span data-spin-label>${done ? 'Spun today' : 'Spin for free'}</span></button>
          <span class="ds-balance">${icon('coin')} <strong data-spin-coins>${fmtInt(spin.coins)}</strong> coins</span>
        </div>
      </div>
      <div class="ds-wheel" data-spin-wheel>${wheelSVG()}</div>
    </section>`;
}

/* Shop card: compact wheel with the same state and button. */
export function spinCardHTML() {
  const spin = readSpin();
  const done = spunToday();
  return `
    <article class="panel ds-card ds-card--shop" data-daily-spin data-shop-spin aria-labelledby="ds-shop-title">
      <div class="ds-wheel ds-wheel--sm" data-spin-wheel>${wheelSVG()}</div>
      <div class="ds-copy">
        <h3 class="ds-shop-title" id="ds-shop-title">${icon('gift')} Daily spin</h3>
        <p class="ds-lead">${done ? 'You already spun today. The wheel is back tomorrow.' : 'One free spin a day for bonus coins. Free to spin, no buying.'}</p>
        <div class="ds-actions">
          <button class="btn btn-primary btn-sm" type="button" data-spin-go ${done ? 'disabled aria-disabled="true"' : ''}>${icon(done ? 'check' : 'gift')} <span data-spin-label>${done ? 'Spun today' : 'Spin for free'}</span></button>
          ${done ? `<span class="ds-balance">${icon('check')} Spun today</span>` : ''}
        </div>
      </div>
    </article>`;
}

/* Wire every spin wheel on the page (Home or Shop). Returns a cleanup function. */
export function mountDailySpin(root) {
  const cards = root && root.querySelectorAll ? Array.from(root.querySelectorAll('[data-daily-spin]')) : [];
  if (!cards.length) return null;
  const timers = [];
  let busy = false;
  const setCard = (card, done, text) => {
    const btn = card.querySelector('[data-spin-go]');
    const label = card.querySelector('[data-spin-label]');
    const status = card.querySelector('[data-spin-status]');
    if (btn) { btn.disabled = done; btn.setAttribute('aria-disabled', done ? 'true' : 'false'); }
    if (label) label.textContent = done ? 'Spun today' : 'Spin for free';
    if (status && text) status.innerHTML = text;
  };
  const onClick = (event) => {
    const btn = event.target.closest('[data-spin-go]');
    if (!btn || busy) return;
    const card = btn.closest('[data-daily-spin]');
    const wheel = card ? card.querySelector('[data-spin-wheel]') : null;
    if (spunToday()) { toast('You already spun today. Come back tomorrow.', { icon: 'clock' }); return; }
    const res = spinToday();
    if (!res.ok) { toast(res.reason === 'today' ? 'You already spun today. Come back tomorrow.' : 'The spin could not be saved in this browser.', { icon: 'alert' }); return; }
    busy = true;
    /* Turn the wheel so the pointer lands on the prize slice: 5 full turns, then the slice. */
    const turns = 5;
    const target = turns * 360 + (360 - (res.index * SLICE + SLICE / 2));
    const reduce = document.documentElement.classList.contains('reduce-motion');
    const ms = reduce ? 0 : 2400;
    if (wheel) {
      wheel.style.transition = `transform ${ms}ms cubic-bezier(0.18, 0.7, 0.2, 1)`;
      wheel.style.transform = `rotate(${target}deg)`;
    }
    const finish = () => {
      busy = false;
      const won = `${icon('check')} You won ${fmtInt(res.coins)} coins. Come back tomorrow for another free spin.`;
      cards.forEach((c) => setCard(c, true, won));
      cards.forEach((c) => { const coinsEl = c.querySelector('[data-spin-coins]'); if (coinsEl) coinsEl.textContent = fmtInt(readSpin().coins); });
      toast(`You won ${fmtInt(res.coins)} coins.`, { icon: 'coin' });
      if (card.closest('.page--shop')) refresh({ scroll: false });
    };
    if (ms) timers.push(window.setTimeout(finish, ms)); else finish();
  };
  document.addEventListener('click', onClick);
  return () => {
    document.removeEventListener('click', onClick);
    timers.forEach((t) => window.clearTimeout(t));
  };
}
