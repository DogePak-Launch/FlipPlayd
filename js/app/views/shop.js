// FlipPlayd — Badge shop page (#/shop): avatar frames and cosmetic site themes.
// Everything is bought with Flip Coins that the site already saves. There is no payment
// code and no real money. Coins only go down when a buy works.
// Saved fields:
//   flipplayd:site:v1  frames, activeFrame  = the original 5 mint avatar frames
//   flipplayd:shop:v1  { owned: [...ids], activeFrame } = the new frames and the 4 site themes
//   flipplayd:theme    the chosen site theme ("mint" | "sunset" | "ocean" | "lavender"), or light/dark
// Nothing else is touched.

import { esc, icon, pageHead, fmtInt } from '../ui.js';
import { store } from '../store.js';
import { toast } from '../toast.js';
import { refresh } from '../router.js';
import { readSavedData, changeSaved } from './saved.js';
import { spinCardHTML, mountDailySpin } from './daily-spin.js';
import { readTheme, setTheme } from '../theme.js';
import { logCoins, coinHistoryHTML } from './coin-log.js';

export const SHOP_KEY = 'flipplayd:shop:v1';

export const FRAMES = [
  { id: 'mint-ring', name: 'Mint Ring', price: 20, desc: 'A clean mint ring around your avatar.' },
  { id: 'mint-dash', name: 'Mint Dash', price: 30, desc: 'A dotted mint ring for a playful look.' },
  { id: 'mint-glow', name: 'Mint Glow', price: 35, desc: 'A soft mint glow with a bright edge.' },
  { id: 'mint-double', name: 'Double Mint', price: 45, desc: 'Two mint rings, one inside the other.' },
  { id: 'mint-halo', name: 'Mint Halo', price: 60, desc: 'A wide halo of mint and gold.' },
];

/* New avatar frames kept in flipplayd:shop:v1. */
export const SHOP_FRAMES = [
  { id: 'sun-gold', name: 'Sun Gold', price: 40, desc: 'A warm gold ring with a soft glow.' },
  { id: 'ocean-wave', name: 'Ocean Wave', price: 45, desc: 'A blue ring with a dashed outer wave.' },
];

/* Cosmetic site themes kept in flipplayd:shop:v1; the chosen one is saved in flipplayd:theme. */
export const SITE_THEMES = [
  { id: 'mint', name: 'Mint', price: 40, desc: 'Soft mint paper and deep mint links.', swatch: ['#16b889', '#e8f8f0', '#ffffff'] },
  { id: 'sunset', name: 'Sunset', price: 50, desc: 'Warm peach paper with a sunset orange accent.', swatch: ['#f06a3d', '#fff1e6', '#ffffff'] },
  { id: 'ocean', name: 'Ocean', price: 50, desc: 'Cool sky paper with a deep ocean blue accent.', swatch: ['#1f6feb', '#e6f4ff', '#ffffff'] },
  { id: 'lavender', name: 'Lavender', price: 60, desc: 'Pale lavender paper with a violet accent.', swatch: ['#7c5cf6', '#f1ecff', '#ffffff'] },
];

const FRAME_IDS = FRAMES.map((f) => f.id);
const SHOP_FRAME_IDS = SHOP_FRAMES.map((f) => f.id);
const THEME_IDS = SITE_THEMES.map((t) => t.id);
const SHOP_IDS = [...THEME_IDS, ...SHOP_FRAME_IDS];
export const FRAME_MAP = FRAMES.reduce((map, f) => { map[f.id] = f; return map; }, {});
export const SHOP_FRAME_MAP = SHOP_FRAMES.reduce((map, f) => { map[f.id] = f; return map; }, {});
export const THEME_MAP = SITE_THEMES.reduce((map, t) => { map[t.id] = t; return map; }, {});

function cleanOwned(value) {
  if (!Array.isArray(value)) return [];
  return SHOP_IDS.filter((id) => value.includes(id));
}

/* The saved shop data: { owned, activeFrame }. Bad or missing data gives empty lists. */
export function readShop() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SHOP_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { owned: [], activeFrame: '' };
    const owned = cleanOwned(parsed.owned);
    const activeFrame = typeof parsed.activeFrame === 'string' && SHOP_FRAME_IDS.includes(parsed.activeFrame) && owned.includes(parsed.activeFrame) ? parsed.activeFrame : '';
    return { owned, activeFrame };
  } catch (err) {
    return { owned: [], activeFrame: '' };
  }
}

function writeShop(shop) {
  const clean = {
    owned: cleanOwned(shop && shop.owned),
    activeFrame: shop && SHOP_FRAME_IDS.includes(shop.activeFrame) ? shop.activeFrame : '',
  };
  try { window.localStorage.setItem(SHOP_KEY, JSON.stringify(clean)); return clean; } catch (err) { return null; }
}

/* Coins saved in the site data (the same coins the top bar shows). */
function savedCoins(saved = readSavedData() || {}) {
  return Number.isFinite(saved.coins) ? saved.coins : (Number.isFinite(store.state.coins) ? store.state.coins : 0);
}

/* The new shop items this player owns. */
export function ownedShopIds() {
  return readShop().owned;
}

/* Buy a new frame or site theme with coins. Returns { ok, reason }. */
export function buyShopItem(id) {
  const isTheme = THEME_IDS.includes(id);
  const isFrame = SHOP_FRAME_IDS.includes(id);
  if (!isTheme && !isFrame) return { ok: false, reason: 'unknown' };
  const item = isTheme ? THEME_MAP[id] : SHOP_FRAME_MAP[id];
  const shop = readShop();
  if (shop.owned.includes(id)) return { ok: false, reason: 'owned' };
  let reason = 'ok';
  const saved = changeSaved((s) => {
    const coins = savedCoins(s);
    if (coins < item.price) { reason = 'coins'; return false; }
    s.coins = coins - item.price;
    return true;
  });
  if (!saved) return { ok: false, reason: reason === 'coins' ? 'coins' : 'save' };
  const next = { owned: [...shop.owned, id], activeFrame: isFrame ? id : shop.activeFrame };
  if (!writeShop(next)) return { ok: false, reason: 'save' };
  if (isTheme) setTheme(id);
  logCoins(-item.price, 'purchase', item.name);
  try { store.update(() => {}); } catch (err) { /* saved coins are right */ }
  return { ok: true, reason, coins: saved.coins };
}

/* Put one of the new frames on the profile avatar. */
export function wearShopFrame(id) {
  const shop = readShop();
  if (!SHOP_FRAME_IDS.includes(id) || !shop.owned.includes(id)) return false;
  if (!writeShop({ ...shop, activeFrame: id })) return false;
  /* An old mint frame is taken off, so only one frame shows. */
  changeSaved((s) => { if (s.activeFrame) { s.activeFrame = ''; return true; } return false; });
  return true;
}

/* The chosen site theme in use now, or "" when plain light or dark is on. */
export function activeShopTheme() {
  const raw = readTheme();
  return THEME_IDS.includes(raw) ? raw : '';
}

/* ---------- Original mint frames (flipplayd:site:v1) ---------- */

export function ownedFrameIds(saved = readSavedData() || {}) {
  const raw = Array.isArray(saved.frames) ? saved.frames : [];
  return FRAME_IDS.filter((id) => raw.includes(id));
}

export function activeFrameId(saved = readSavedData() || {}) {
  /* A new shop frame is worn first when one is chosen. */
  const shop = readShop();
  if (shop.activeFrame) return shop.activeFrame;
  const owned = ownedFrameIds(saved);
  return typeof saved.activeFrame === 'string' && owned.includes(saved.activeFrame) ? saved.activeFrame : '';
}

/* The CSS class for the ring on the profile avatar ("", when no frame is chosen). */
export function frameClass(id) {
  return id && (FRAME_MAP[id] || SHOP_FRAME_MAP[id]) ? `avf-${id}` : '';
}

/* Buy an original mint frame with coins. Returns { ok, reason }. */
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
  if (!saved) return { ok: false, reason: reason === 'coins' ? 'coins' : 'save' };
  if (reason === 'ok') {
    logCoins(-frame.price, 'purchase', frame.name);
    /* A new shop frame is taken off, so only one frame shows. */
    const shop = readShop();
    if (shop.activeFrame) writeShop({ ...shop, activeFrame: '' });
    try { store.update(() => {}); } catch (err) { /* saved coins are right */ }
    return { ok: true, reason };
  }
  return { ok: false, reason };
}

/* Put a bought mint frame on your avatar (empty id takes it off). */
export function wearFrame(id) {
  let ok = false;
  changeSaved((s) => {
    const owned = ownedFrameIds(s);
    if (id && !owned.includes(id)) return false;
    s.activeFrame = id || '';
    ok = true;
    return true;
  });
  if (ok && id) {
    const shop = readShop();
    if (shop.activeFrame) writeShop({ ...shop, activeFrame: '' });
  }
  return ok;
}

/* ---------- Shop page ---------- */

function previewHTML(frame) {
  const cls = frame ? ` avf-${frame.id}` : '';
  return `<span class="shop-avatar-frame${cls}" aria-hidden="true"><span class="shop-avatar-face">${icon('smile')}</span></span>`;
}

function themePreviewHTML(theme) {
  return `<span class="shop-theme-preview" aria-hidden="true" style="--sw-bg:${theme.swatch[1]};--sw-accent:${theme.swatch[0]};--sw-card:${theme.swatch[2]}"><span class="shop-theme-bar"><i></i><i></i><i></i></span><span class="shop-theme-card"></span><span class="shop-theme-btn"></span></span>`;
}

function frameItemHTML(frame, owned, wearing, shopItem = false) {
  const useAttr = shopItem ? 'data-shop-use-frame' : 'data-shop-wear';
  let action = '';
  if (wearing) action = `<button class="btn btn-primary btn-sm" type="button" disabled aria-disabled="true">${icon('check')} In use</button>`;
  else if (owned) action = `<button class="btn btn-primary btn-sm" type="button" ${useAttr}="${esc(frame.id)}">${icon('sparkles')} Use</button>`;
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

function themeItemHTML(theme, owned, active) {
  const inUse = active === theme.id;
  let action = '';
  if (inUse) action = `<button class="btn btn-primary btn-sm" type="button" disabled aria-disabled="true">${icon('check')} In use</button>`;
  else if (owned) action = `<button class="btn btn-primary btn-sm" type="button" data-shop-use-theme="${esc(theme.id)}">${icon('palette')} Use</button>`;
  else action = `<button class="btn btn-primary btn-sm" type="button" data-shop-buy="${esc(theme.id)}" data-price="${theme.price}">${icon('coin')} Buy for ${theme.price} coins</button>`;
  return `
      <article class="panel shop-item shop-item--theme${owned ? ' is-owned' : ''}${inUse ? ' is-wearing' : ''}" data-shop-item="${esc(theme.id)}" data-shop-theme="${esc(theme.id)}" data-price="${theme.price}">
        <div class="shop-preview">${themePreviewHTML(theme)}</div>
        <h3 class="shop-name">${esc(theme.name)}</h3>
        <p class="shop-desc">${esc(theme.desc)}</p>
        <div class="shop-row">
          <span class="shop-price">${owned ? '<span class="shop-owned-tag">Owned</span>' : `${icon('coin')} ${theme.price} coins`}</span>
          ${action}
        </div>
      </article>`;
}

export function shopView(ctx) {
  const state = ctx.state;
  const saved = readSavedData() || {};
  const coins = savedCoins(saved);
  const ownedOld = ownedFrameIds(saved);
  const activeFrame = activeFrameId(saved);
  const shop = readShop();
  const activeTheme = activeShopTheme();
  const html = `
  <div class="page page--shop">
    ${pageHead({
    eyebrow: 'BADGE SHOP',
    title: 'Badge frames and site themes.',
    desc: 'Cosmetic frames for your avatar and four site themes, bought with Flip Coins. Coins come from playing, daily quests and the weekly quest. Nothing here costs real money, and these items never change gameplay.',
    actions: `<span class="shop-wallet" data-shop-coins>${icon('coin')} <strong>${fmtInt(coins)}</strong> coins</span><a class="btn btn-ghost" href="#/profile/me">${icon('user')} Your profile</a>`,
  })}
    <p class="shop-note" data-shop-note role="status" hidden></p>
    ${spinCardHTML()}

    <section class="shop-section" aria-labelledby="shop-themes-title">
      <div class="panel-title-row"><h2 id="shop-themes-title">${icon('palette')} Site themes</h2><span class="shop-section-note">${SITE_THEMES.length} themes · saved on this device</span></div>
      <div class="shop-grid shop-grid--themes" data-shop-themes>${SITE_THEMES.map((t) => themeItemHTML(t, shop.owned.includes(t.id), activeTheme)).join('')}</div>
    </section>

    <section class="shop-section" aria-labelledby="shop-frames-title">
      <div class="panel-title-row"><h2 id="shop-frames-title">${icon('smile')} Avatar frames</h2><span class="shop-section-note">Frames show on your profile avatar</span></div>
      <div class="shop-grid" data-shop-frames>${SHOP_FRAMES.map((f) => frameItemHTML(f, shop.owned.includes(f.id), activeFrame === f.id, true)).join('')}${FRAMES.map((f) => frameItemHTML(f, ownedOld.includes(f.id), activeFrame === f.id, false)).join('')}</div>
    </section>

    ${coinHistoryHTML()}

    <div class="inline-note">${icon('info')}<div><strong>Coins only.</strong> Frames and themes are cosmetic and saved in this browser. The Light and Dark switch in the top bar still works. A site theme sets the page colours; Dark overrides it while it is on. ${activeFrame && (FRAME_MAP[activeFrame] || SHOP_FRAME_MAP[activeFrame]) ? `You are wearing ${esc((FRAME_MAP[activeFrame] || SHOP_FRAME_MAP[activeFrame]).name)}.` : 'Choose a frame to show a ring on your profile avatar.'}</div></div>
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
        const useFrame = event.target.closest('[data-shop-use-frame]');
        const useTheme = event.target.closest('[data-shop-use-theme]');
        if (buy) {
          const id = buy.dataset.shopBuy;
          if (THEME_IDS.includes(id) || SHOP_FRAME_IDS.includes(id)) {
            const res = buyShopItem(id);
            if (res.ok) {
              const item = THEME_MAP[id] || SHOP_FRAME_MAP[id];
              toast(THEME_IDS.includes(id) ? `Theme “${item.name}” bought and on.` : `Frame “${item.name}” bought. It is now on your profile avatar.`, { icon: 'sparkles' });
              refresh({ scroll: false, preserveFocus: false });
              return;
            }
            if (res.reason === 'coins') say('Not enough coins for that item. Play games, finish daily quests and the weekly quest to earn more.', true);
            else if (res.reason === 'owned') say('You already own that item.', true);
            else say('The item could not be saved. Check that this browser lets the site save data.', true);
            return;
          }
          const res = buyFrame(id);
          if (res.ok) { toast('Frame bought. It is now on your profile avatar.', { icon: 'sparkles' }); refresh({ scroll: false, preserveFocus: false }); return; }
          if (res.reason === 'coins') say('Not enough coins for that frame. Play games and finish daily quests to earn more.', true);
          else if (res.reason === 'owned') say('You already own that frame.', true);
          else say('The frame could not be saved. Check that this browser lets the site save data.', true);
          return;
        }
        if (useTheme) {
          const id = useTheme.dataset.shopUseTheme;
          if (!THEME_IDS.includes(id) || !readShop().owned.includes(id)) { say('Buy that theme first, then press Use.', true); return; }
          setTheme(id);
          toast(`Theme “${THEME_MAP[id].name}” on.`, { icon: 'palette' });
          refresh({ scroll: false, preserveFocus: false });
          return;
        }
        if (useFrame) {
          if (wearShopFrame(useFrame.dataset.shopUseFrame)) { toast('Frame on. It shows on your profile avatar.', { icon: 'sparkles' }); refresh({ scroll: false, preserveFocus: false }); }
          else say('The frame could not be saved.', true);
          return;
        }
        if (wear) {
          if (wearFrame(wear.dataset.shopWear)) { toast('Frame on. It shows on your profile avatar.', { icon: 'sparkles' }); refresh({ scroll: false, preserveFocus: false }); }
          else say('The frame could not be saved.', true);
        }
      };
      root.addEventListener('click', onClick);
      const stopSpin = mountDailySpin(root);
      return () => { root.removeEventListener('click', onClick); if (stopSpin) stopSpin(); };
    },
  };
}
