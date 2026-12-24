// FlipPlayd — Badge shop page (#/shop).
// Cosmetic badge frames bought with Flip Coins only. There is no payment code and no real money.
// Saved fields in flipplayd:site:v1:
//   frames:      list of bought frame ids
//   activeFrame: id of the frame on your profile avatar ("" for none)
// Coins go to the existing coins field. Nothing else is touched.

import { esc, icon, pageHead, fmtInt } from '../ui.js';
import { store } from '../store.js';
import { toast } from '../toast.js';
import { refresh } from '../router.js';
import { readSavedData, changeSaved } from './saved.js';
import { spinCardHTML, mountDailySpin } from './daily-spin.js';

export const FRAMES = [
  { id: 'mint-ring', name: 'Mint Ring', price: 20, desc: 'A clean mint ring around your avatar.' },
  { id: 'mint-dash', name: 'Mint Dash', price: 30, desc: 'A dotted mint ring for a playful look.' },
  { id: 'mint-glow', name: 'Mint Glow', price: 35, desc: 'A soft mint glow with a bright edge.' },
  { id: 'mint-double', name: 'Double Mint', price: 45, desc: 'Two mint rings, one inside the other.' },
  { id: 'mint-halo', name: 'Mint Halo', price: 60, desc: 'A wide halo of mint and gold.' },
];

const FRAME_IDS = FRAMES.map((f) => f.id);
export const FRAME_MAP = FRAMES.reduce((map, f) => { map[f.id] = f; return map; }, {});

export function ownedFrameIds(saved = readSavedData() || {}) {
  const raw = Array.isArray(saved.frames) ? saved.frames : [];
  return FRAME_IDS.filter((id) => raw.includes(id));
}

export function activeFrameId(saved = readSavedData() || {}) {
  const owned = ownedFrameIds(saved);
  return typeof saved.activeFrame === 'string' && owned.includes(saved.activeFrame) ? saved.activeFrame : '';
}

/* The CSS class for the ring on the profile avatar ("" when no frame is chosen). */
export function frameClass(id) {
  return id && FRAME_MAP[id] ? `avf-${id}` : '';
}

/* Buy a frame with coins. Returns { ok, reason }. */
export function buyFrame(id) {
  const frame = FRAME_MAP[id];
  if (!frame) return { ok: false, reason: 'unknown' };
  let reason = 'ok';
  const saved = changeSaved((s) => {
    const owned = ownedFrameIds(s);
    if (owned.includes(id)) { reason = 'owned'; return false; }
    const coins = Number.isFinite(s.coins) ? s.coins : 0;
    if (coins < frame.price) { reason = 'coins'; return false; }
    s.coins = coins - frame.price;
    s.frames = [...owned, id];
    s.activeFrame = id;
    return true;
  });
  if (!saved) return { ok: false, reason: 'save' };
  if (reason === 'ok') { try { store.update(() => {}); } catch (err) { /* saved coins are right */ } return { ok: true, reason }; }
  return { ok: false, reason };
}

/* Put a bought frame on your avatar (empty id takes it off). */
export function wearFrame(id) {
  let ok = false;
  changeSaved((s) => {
    const owned = ownedFrameIds(s);
    if (id && !owned.includes(id)) return false;
    s.activeFrame = id || '';
    ok = true;
    return true;
  });
  return ok;
}

function previewHTML(frame) {
  const cls = frame ? ` avf-${frame.id}` : '';
  return `<span class="shop-avatar-frame${cls}" aria-hidden="true"><span class="shop-avatar-face">${icon('smile')}</span></span>`;
}

function itemHTML(frame, owned, active) {
  const wearing = active === frame.id;
  let action = '';
  if (wearing) action = `<button class="btn btn-primary btn-sm" type="button" disabled aria-disabled="true">${icon('check')} Wearing</button>`;
  else if (owned) action = `<button class="btn btn-primary btn-sm" type="button" data-shop-wear="${esc(frame.id)}">${icon('sparkles')} Wear frame</button>`;
  else action = `<button class="btn btn-primary btn-sm" type="button" data-shop-buy="${esc(frame.id)}" data-price="${frame.price}">${icon('coin')} Buy for ${frame.price} coins</button>`;
  return `
      <article class="panel shop-item${owned ? ' is-owned' : ''}${wearing ? ' is-wearing' : ''}" data-shop-item="${esc(frame.id)}" data-price="${frame.price}">
        <div class="shop-preview">${previewHTML(frame)}</div>
        <h3 class="shop-name">${esc(frame.name)}</h3>
        <p class="shop-desc">${esc(frame.desc)}</p>
        <div class="shop-row">
          <span class="shop-price">${owned ? '<span class="shop-owned-tag">Owned</span>' : `${icon('coin')} ${frame.price} coins`}</span>
          ${action}
        </div>
      </article>`;
}

export function shopView(ctx) {
  const state = ctx.state;
  const saved = readSavedData() || {};
  const coins = Number.isFinite(saved.coins) ? saved.coins : (Number.isFinite(state.coins) ? state.coins : 0);
  const owned = ownedFrameIds(saved);
  const active = activeFrameId(saved);
  const html = `
  <div class="page page--shop">
    ${pageHead({
    eyebrow: 'BADGE SHOP',
    title: 'Badge frames for your avatar.',
    desc: 'Cosmetic frames bought with Flip Coins. Coins come from playing and daily quests. Nothing here costs real money, and frames never change gameplay.',
    actions: `<span class="shop-wallet" data-shop-coins>${icon('coin')} <strong>${fmtInt(coins)}</strong> coins</span><a class="btn btn-ghost" href="#/profile/me">${icon('user')} Your profile</a>`,
  })}
    <p class="shop-note" data-shop-note role="status" hidden></p>
    ${spinCardHTML()}
    <div class="shop-grid">${FRAMES.map((f) => itemHTML(f, owned.includes(f.id), active)).join('')}</div>
    <div class="inline-note">${icon('info')}<div><strong>Demo coins only.</strong> Frames are cosmetic and saved in this browser. ${active ? `You are wearing ${esc(FRAME_MAP[active].name)}.` : 'Choose a frame to show a mint ring on your profile avatar.'}</div></div>
  </div>`;

  return {
    title: 'Badge Shop', html,
    mount(root) {
      const note = root.querySelector('[data-shop-note]');
      const say = (text, bad) => {
        if (!note) return;
        note.textContent = text;
        note.classList.toggle('is-bad', Boolean(bad));
        note.hidden = false;
      };
      const onClick = (event) => {
        const buy = event.target.closest('[data-shop-buy]');
        const wear = event.target.closest('[data-shop-wear]');
        if (buy) {
          const res = buyFrame(buy.dataset.shopBuy);
          if (res.ok) { toast('Frame bought. It is now on your profile avatar.', { icon: 'sparkles' }); refresh(); return; }
          if (res.reason === 'coins') say('Not enough coins for that frame. Play games and finish daily quests to earn more.', true);
          else if (res.reason === 'owned') say('You already own that frame.', true);
          else say('The frame could not be saved. Check that this browser lets the site save data.', true);
          return;
        }
        if (wear) {
          if (wearFrame(wear.dataset.shopWear)) { toast('Frame on. It shows on your profile avatar.', { icon: 'sparkles' }); refresh(); }
          else say('The frame could not be saved.', true);
        }
      };
      root.addEventListener('click', onClick);
      const stopSpin = mountDailySpin(root);
      return () => { root.removeEventListener('click', onClick); if (stopSpin) stopSpin(); };
    },
  };
}
