// FlipPlayd — Avatar editor, Inventory and Marketplace (cosmetics + creator assets).

import {
  icon, esc, fmtInt, compact, pageHead, sectionHead, emptyState, demoTag, getCreator, timeAgo,
} from '../ui.js';
import {
  AVATAR_BASES, AVATAR_BASE_MAP, AVATAR_COLORS, AVATAR_COLOR_MAP, ITEM_CATEGORIES, ITEMS, ITEM_MAP, RARITY_COLORS, BUNDLES,
} from '../data/avatar.js';
import {
  STUDIO_ASSETS, STUDIO_ASSET_MAP, ASSET_CATEGORIES,
} from '../data/creator.js';
import { store } from '../store.js';
import { navigate } from '../router.js';
import { itemArtHTML, rarityTag, assetArtHTML } from '../components.js';

const RARITY_RANK = { Common: 1, Rare: 2, Epic: 3, Legendary: 4 };
const CATEGORY_LABEL = { clothing: 'Clothing', accessories: 'Accessories', animations: 'Animations', emotes: 'Emotes' };
const SLOT_LABEL = { clothing: 'Clothing', accessory: 'Accessory', animation: 'Animation', emote: 'Emote' };
const SOURCE_LABEL = { starter: 'Starter item', store: 'Marketplace', earn: 'Earned cosmetic' };

function owned(item, state) {
  return state.owned.includes(item.id);
}

function safeItem(id) {
  return ITEM_MAP[id] || null;
}

/* ------------------------------------------------------------------ Avatar editor */

function equippedCardHTML(item, state) {
  const isOwned = owned(item, state);
  const equipped = state.avatar[item.slot] === item.id;
  let action = '';
  if (isOwned) {
    if (equipped) {
      action = item.slot === 'accessory'
        ? `<button class="btn btn-ghost btn-sm is-equipped" type="button" data-action="unequip-item" data-id="${esc(item.id)}">${icon('x')} Remove accessory</button>`
        : `<span class="btn btn-primary btn-sm is-equipped" aria-label="${esc(item.name)} is equipped">${icon('check')} Equipped</span>`;
    } else {
      action = `<button class="btn btn-ghost btn-sm" type="button" data-action="equip-item" data-id="${esc(item.id)}">${icon('plus')} Equip</button>`;
    }
  } else {
    action = `<a class="btn btn-ghost btn-sm" href="#/marketplace?item=${esc(item.id)}">${icon(item.price > 0 ? 'coin' : 'gift')} ${item.price > 0 ? `${fmtInt(item.price)} coins in Marketplace` : 'Earn in Marketplace'}</a>`;
  }
  return `
  <article class="avatar-item${equipped ? ' is-equipped' : ''}" data-item-id="${esc(item.id)}">
    ${itemArtHTML(item, 'md')}
    <div class="avatar-item-copy">
      <div class="avatar-item-top">
        <h4>${esc(item.name)}</h4>
        ${rarityTag(item.rarity)}
      </div>
      <p>${esc(isOwned ? item.desc : (item.earnText || (item.price > 0 ? `Available in the Marketplace for ${fmtInt(item.price)} demo Flip Coins.` : 'Earn this cosmetic by joining in with community activities.')))}</p>
      <div class="avatar-item-foot">${action}</div>
    </div>
  </article>`;
}

function outfitCardHTML(outfit) {
  const base = AVATAR_BASE_MAP[outfit.base] || AVATAR_BASES[0];
  const color = AVATAR_COLOR_MAP[outfit.color] || AVATAR_COLORS[0];
  const clothing = safeItem(outfit.clothing);
  const accessory = safeItem(outfit.accessory);
  const animation = safeItem(outfit.animation);
  const emote = safeItem(outfit.emote);
  return `
  <article class="outfit-card">
    <div class="outfit-thumb" style="--oc:${esc(color.hex)};--os:${esc(color.soft)}">
      <span class="outfit-thumb-glow"></span>
      <img src="${esc(base.image)}" alt="${esc(base.name)} avatar base in the ${esc(outfit.name)} outfit" width="160" height="160" loading="lazy" decoding="async" data-fallback="icon:user">
      <span class="outfit-color-dot" style="background:${esc(color.hex)}"></span>
    </div>
    <div class="outfit-copy">
      <strong>${esc(outfit.name)}</strong>
      <small>${esc(base.name)} · ${esc(color.name)}</small>
      <div class="outfit-tags">
        ${clothing ? `<span class="mini-tag">${icon(clothing.icon)} ${esc(clothing.name)}</span>` : ''}
        ${accessory ? `<span class="mini-tag">${icon(accessory.icon)} ${esc(accessory.name)}</span>` : ''}
        ${animation ? `<span class="mini-tag">${icon('zap')} ${esc(animation.name)}</span>` : ''}
        ${emote ? `<span class="mini-tag">${icon('smile')} ${esc(emote.name)}</span>` : ''}
      </div>
    </div>
    <div class="outfit-actions">
      <button class="btn btn-ghost btn-sm" type="button" data-action="apply-outfit" data-id="${esc(outfit.id)}">${icon('refresh')} Apply</button>
      <button class="icon-chip icon-chip--danger" type="button" data-action="delete-outfit" data-id="${esc(outfit.id)}" aria-label="Delete saved outfit ${esc(outfit.name)}" title="Delete outfit">${icon('trash')}</button>
    </div>
  </article>`;
}

export function avatarView(ctx) {
  const state = ctx.state;
  const avatar = state.avatar;
  const base = AVATAR_BASE_MAP[avatar.base] || AVATAR_BASES[0];
  const color = AVATAR_COLOR_MAP[avatar.color] || AVATAR_COLORS[0];
  const clothing = safeItem(avatar.clothing);
  const accessory = safeItem(avatar.accessory);
  const animation = safeItem(avatar.animation);
  const emote = safeItem(avatar.emote);
  const animClass = animation ? animation.cssClass : 'anim-bounce';
  const activeCat = ITEM_CATEGORIES.some((c) => c.id === ctx.query.tab) ? ctx.query.tab : 'clothing';
  const ownedCount = state.owned.length;

  const equippedPills = [
    clothing ? { label: 'Clothing', name: clothing.name, icon: clothing.icon } : null,
    accessory ? { label: 'Accessory', name: accessory.name, icon: accessory.icon } : { label: 'Accessory', name: 'None equipped', icon: 'minus' },
    animation ? { label: 'Animation', name: animation.name, icon: 'zap' } : null,
    emote ? { label: 'Emote', name: emote.name, icon: 'smile' } : null,
  ].filter(Boolean);

  const tabsHTML = ITEM_CATEGORIES.map((cat, i) => {
    const on = cat.id === activeCat;
    return `<button class="tab${on ? ' is-active' : ''}" type="button" role="tab" id="avtab-${cat.id}" aria-selected="${on}" aria-controls="avpanel-${cat.id}" data-tab="${cat.id}" tabindex="${on ? '0' : '-1'}">${icon(cat.icon)} ${cat.label} <span class="tab-count">${ITEMS.filter((it) => it.category === cat.id).length}</span></button>`;
  }).join('');

  const panelsHTML = ITEM_CATEGORIES.map((cat) => {
    const on = cat.id === activeCat;
    const list = ITEMS.filter((it) => it.category === cat.id);
    return `<div class="tab-panel" id="avpanel-${cat.id}" role="tabpanel" aria-labelledby="avtab-${cat.id}" data-panel="${cat.id}" data-panels="avatar" ${on ? '' : 'hidden'}>
      <div class="avatar-item-grid">${list.map((it) => equippedCardHTML(it, state)).join('')}</div>
    </div>`;
  }).join('');

  const html = `
  <div class="page page--avatar">
    ${pageHead({
    eyebrow: 'AVATAR & INVENTORY',
    title: 'Build a look that is unmistakably you.',
    desc: 'Pick an avatar base, add a splash of colour and choose clothing, accessories, animations and emotes. Everything you change is saved in this browser.',
    actions: `<a class="btn btn-ghost" href="#/inventory">${icon('backpack')} Inventory <span class="btn-count">${ownedCount}</span></a><button class="btn btn-primary" type="button" data-action="open-save-outfit">${icon('bookmark')} Save outfit</button>`,
  })}
    <div class="inline-note">${icon('info')}<div><strong>Cosmetic preview.</strong> This demo records your loadout — base, colour, clothing, accessory, animation and emote — and applies the matching animation. The character artwork changes with the base you choose; layered 3D cosmetics arrive with the avatar backend and rendering engine.</div></div>

    <div class="avatar-layout">
      <aside class="avatar-stage" aria-label="Avatar preview">
        <div class="avatar-stage-card" style="--av:${esc(color.hex)};--av-soft:${esc(color.soft)}">
          <span class="avatar-stage-glow"></span>
          <span class="avatar-ring avatar-ring--one"></span>
          <span class="avatar-ring avatar-ring--two"></span>
          <div class="avatar-stage-top">
            <span class="status-chip status-preview">${icon('sparkles')} Preview</span>
            <button class="icon-chip" type="button" id="avatar-play-emote" data-action="avatar-preview-emote" aria-label="Preview emote animation" title="Play emote preview">${icon('play')}</button>
          </div>
          <div class="avatar-figure ${esc(animClass)}" id="avatar-figure" data-anim="${esc(animClass)}" data-emote="${esc(emote ? emote.cssClass : 'anim-wave')}">
            <img src="${esc(base.image)}" alt="${esc(base.name)} avatar base — ${esc(base.subtitle)}" width="420" height="420" loading="eager" decoding="async" data-fallback="icon:user">
          </div>
          <span class="avatar-emote-bubble" id="avatar-emote-bubble" hidden></span>
          <div class="avatar-nameplate">
            <span class="avatar-color-chip" style="background:${esc(color.hex)}"></span>
            <div>
              <strong>${esc(state.user.displayName)}</strong>
              <small>@${esc(state.user.handle)} · ${esc(base.name)} the ${esc(base.subtitle)}</small>
            </div>
          </div>
        </div>

        <div class="panel avatar-loadout">
          <div class="panel-title-row"><h2>${icon('layers')} Equipped loadout</h2><span class="demo-tag">Saved locally</span></div>
          <ul class="loadout-list">
            ${equippedPills.map((p) => `<li><span class="loadout-icon">${icon(p.icon)}</span><span><small>${esc(p.label)}</small><strong>${esc(p.name)}</strong></span></li>`).join('')}
          </ul>
          <a class="btn btn-ghost btn-sm btn-wide" href="#/inventory">${icon('backpack')} Open inventory</a>
        </div>
      </aside>

      <div class="avatar-editor">
        <section class="panel avatar-panel">
          <div class="panel-title-row">
            <div><h2>${icon('user')} Choose your base</h2><p class="panel-sub">Each base is a full character style. Pick the one that feels like you.</p></div>
            <span class="status-chip status-soft">${esc(base.name)}</span>
          </div>
          <div class="base-grid" role="group" aria-label="Avatar bases">
            ${AVATAR_BASES.map((b) => {
    const on = b.id === base.id;
    return `<button class="base-option${on ? ' is-active' : ''}" type="button" data-action="select-avatar-base" data-id="${esc(b.id)}" aria-pressed="${on}" style="--ba:${esc(b.accent)}">
                <span class="base-option-art"><span class="base-option-glow"></span><img src="${esc(b.image)}" alt="" width="160" height="160" loading="lazy" decoding="async" data-fallback="icon:user"></span>
                <span class="base-option-copy"><strong>${esc(b.name)}</strong><small>${esc(b.subtitle)}</small></span>
                ${on ? `<span class="base-check">${icon('check')}</span>` : ''}
              </button>`;
  }).join('')}
          </div>
          <p class="section-fineprint">${icon('info')} ${esc(base.desc)}</p>
        </section>

        <section class="panel avatar-panel">
          <div class="panel-title-row">
            <div><h2>${icon('palette')} Accent colour</h2><p class="panel-sub">Used for your profile ring, nameplate glow and preview stage.</p></div>
            <span class="status-chip status-soft">${esc(color.name)}</span>
          </div>
          <div class="color-row" role="group" aria-label="Avatar accent colours">
            ${AVATAR_COLORS.map((c) => {
    const on = c.id === color.id;
    return `<button class="color-swatch${on ? ' is-active' : ''}" type="button" data-action="select-avatar-color" data-id="${esc(c.id)}" aria-pressed="${on}" aria-label="${esc(c.name)}" title="${esc(c.name)}" style="--sw:${esc(c.hex)};--sw-soft:${esc(c.soft)}">
                <span class="color-swatch-dot"></span><span class="color-swatch-name">${esc(c.name)}</span>${on ? `<span class="color-swatch-check">${icon('check')}</span>` : ''}
              </button>`;
  }).join('')}
          </div>
        </section>

        <section class="panel avatar-panel">
          <div class="panel-title-row">
            <div><h2>${icon('shirt')} Customise your look</h2><p class="panel-sub">Equip owned items, or follow a locked item to the Marketplace to see how to get it.</p></div>
            <a class="see-all" href="#/marketplace">Marketplace ${icon('arrow-right')}</a>
          </div>
          <div data-tab-scope>
            <div class="tabs tabs--pill" role="tablist" aria-label="Cosmetic categories" data-tabs="avatar">${tabsHTML}</div>
            <div class="tab-panels">${panelsHTML}</div>
          </div>
        </section>

        <section class="panel avatar-panel">
          <div class="panel-title-row">
            <div><h2>${icon('bookmark')} Saved outfits</h2><p class="panel-sub">Keep up to 8 complete looks. Apply one to switch instantly.</p></div>
            <button class="btn btn-ghost btn-sm" type="button" data-action="open-save-outfit">${icon('plus')} Save current look</button>
          </div>
          ${state.outfits.length
    ? `<div class="outfit-grid">${state.outfits.map(outfitCardHTML).join('')}</div>`
    : emptyState({ iconName: 'bookmark', title: 'No saved outfits yet', desc: 'Set up a combination you like, then choose “Save outfit” to keep it here.', actions: '<button class="btn btn-primary btn-sm" type="button" data-action="open-save-outfit">Save current look</button>' })}
        </section>
      </div>
    </div>
  </div>`;

  return {
    title: 'Avatar Editor', html,
    mount(root) {
      const btn = root.querySelector('#avatar-play-emote');
      const figure = root.querySelector('#avatar-figure');
      const bubble = root.querySelector('#avatar-emote-bubble');
      if (!btn || !figure) return;
      let timer = null;
      btn.addEventListener('click', () => {
        const baseAnim = figure.dataset.anim || 'anim-bounce';
        const emoteClass = figure.dataset.emote || 'anim-wave';
        window.clearTimeout(timer);
        figure.classList.remove(baseAnim);
        figure.classList.add(emoteClass);
        btn.classList.add('is-playing');
        if (bubble) { bubble.textContent = emote ? emote.name : 'Emote preview'; bubble.hidden = false; }
        timer = window.setTimeout(() => {
          figure.classList.remove(emoteClass);
          figure.classList.add(baseAnim);
          btn.classList.remove('is-playing');
          if (bubble) bubble.hidden = true;
        }, 1800);
      });
    },
  };
}

/* ------------------------------------------------------------------ Inventory */

export function inventoryView(ctx) {
  const state = ctx.state;
  const ownedItems = state.owned.map((id) => ITEM_MAP[id]).filter(Boolean);
  // Order: equipped items first, then by category order.
  const slotOrder = { clothing: 0, accessory: 1, animation: 2, emote: 3 };
  const sorted = [...ownedItems].sort((a, b) => {
    const ea = state.avatar[a.slot] === a.id ? 0 : 1;
    const eb = state.avatar[b.slot] === b.id ? 0 : 1;
    if (ea !== eb) return ea - eb;
    return (slotOrder[a.slot] - slotOrder[b.slot]) || a.name.localeCompare(b.name);
  });
  const earned = ownedItems.filter((it) => it.source === 'earn');
  const bought = ownedItems.filter((it) => it.source === 'store');
    const activeCat = ITEM_CATEGORIES.some((c) => c.id === ctx.query.cat) ? ctx.query.cat : 'all';
  const activeSrc = ['all', 'starter', 'earn', 'store'].includes(ctx.query.src) ? ctx.query.src : 'all';
  const activeQuery = (ctx.query.q || '').trim();
  const cardHTML = (item) => {
    const equipped = state.avatar[item.slot] === item.id;
    return `<article class="inv-card${equipped ? ' is-equipped' : ''}" data-inv-cat="${esc(item.category)}" data-inv-source="${esc(item.source)}" data-inv-name="${esc(`${item.name} ${item.desc} ${item.rarity} ${CATEGORY_LABEL[item.category] || ''}`.toLowerCase())}">
      <div class="inv-art">
        ${itemArtHTML(item, 'lg')}
        <span class="inv-art-rarity">${rarityTag(item.rarity)}</span>
        ${equipped ? `<span class="inv-equipped-badge">${icon('check')} Equipped</span>` : ''}
      </div>
      <div class="inv-body">
        <h3>${esc(item.name)}</h3>
        <div class="chip-row chip-row--xs">
          <span class="chip chip-sm chip-static">${icon(item.category === 'clothing' ? 'shirt' : (item.category === 'accessories' ? 'sparkles' : (item.category === 'animations' ? 'zap' : 'smile')))} ${esc(CATEGORY_LABEL[item.category] || item.category)}</span>
          <span class="chip chip-sm chip-static chip--${esc(item.source)}">${esc(SOURCE_LABEL[item.source] || item.source)}</span>
        </div>
        <p>${esc(item.source === 'earn' && item.earnText ? item.earnText : item.desc)}</p>
        <div class="inv-foot">
          ${equipped
    ? (item.slot === 'accessory'
      ? `<button class="btn btn-ghost btn-sm" type="button" data-action="unequip-item" data-id="${esc(item.id)}">${icon('x')} Remove</button>`
      : '<span class="inv-equipped-text">' + icon('check') + ' Currently equipped</span>')
    : `<button class="btn btn-primary btn-sm" type="button" data-action="equip-item" data-id="${esc(item.id)}">${icon('plus')} Equip</button>`}
          <span class="inv-slot">${esc(SLOT_LABEL[item.slot] || '')} slot</span>
        </div>
      </div>
    </article>`;
  };

  const html = `
  <div class="page page--inventory">
    ${pageHead({
    eyebrow: 'YOUR COLLECTION',
    title: 'Inventory',
    desc: 'Every cosmetic you own, from starter favourites to earned trophies. Equip items here or head to the Avatar editor to see your full look.',
    actions: `<a class="btn btn-ghost" href="#/avatar">${icon('user')} Avatar editor</a><a class="btn btn-primary" href="#/marketplace">${icon('tag')} Visit Marketplace</a>`,
  })}
    <div class="stat-pills">
      <span class="stat-pill">${icon('backpack')} <strong>${ownedItems.length}</strong> cosmetics owned</span>
      <span class="stat-pill">${icon('gift')} <strong>${earned.length}</strong> earned</span>
      <span class="stat-pill">${icon('tag')} <strong>${bought.length}</strong> from Marketplace</span>
      <span class="stat-pill">${icon('bookmark')} <strong>${state.outfits.length}</strong> saved ${state.outfits.length === 1 ? 'outfit' : 'outfits'}</span>
      ${demoTag('Demo inventory')}
    </div>

    <section class="panel inventory-panel">
      <div class="inventory-toolbar">
        <div class="filter-chips" id="inv-cat-chips" role="group" aria-label="Filter inventory by category">
          <button class="chip${activeCat === 'all' ? ' is-active' : ''}" type="button" data-inv-cat="all" aria-pressed="${activeCat === 'all'}">All <span>${ownedItems.length}</span></button>
          ${ITEM_CATEGORIES.map((cat) => {
    const count = ownedItems.filter((it) => it.category === cat.id).length;
    return `<button class="chip${activeCat === cat.id ? ' is-active' : ''}" type="button" data-inv-cat="${cat.id}" aria-pressed="${activeCat === cat.id}">${esc(cat.label)} <span>${count}</span></button>`;
  }).join('')}
        </div>
        <div class="inventory-filters">
          <label class="search-field search-field--sm">
            <span class="sr-only">Search your inventory</span>
            ${icon('search')}
            <input class="input" type="search" id="inv-search" placeholder="Search items…" autocomplete="off" value="${esc(activeQuery)}">
          </label>
          <label class="select-field select-field--sm">
            <span class="sr-only">Filter by source</span>
            ${icon('filter')}
            <select class="input input-select" id="inv-source">
              <option value="all" ${activeSrc === 'all' ? 'selected' : ''}>All sources</option>
              <option value="starter" ${activeSrc === 'starter' ? 'selected' : ''}>Starter items</option>
              <option value="earn" ${activeSrc === 'earn' ? 'selected' : ''}>Earned cosmetics</option>
              <option value="store" ${activeSrc === 'store' ? 'selected' : ''}>Marketplace purchases</option>
            </select>
          </label>
        </div>
      </div>
      <div class="inv-grid" id="inv-grid">${sorted.map(cardHTML).join('')}</div>
      <div class="empty-state" id="inv-empty" hidden>
        <span class="empty-icon">${icon('search')}</span>
        <h3>No items match those filters</h3>
        <p>Try a different category, source or search word.</p>
        <button class="btn btn-ghost btn-sm" type="button" id="inv-reset">${icon('refresh')} Clear filters</button>
      </div>
    </section>

    <section class="creator-section">
      ${sectionHead('Earned cosmetics', { iconName: 'gift', color: '#ffb84d', count: earned.length, subtitle: 'Trophies from events and community goals. Earn goals are shown as gentle demo objectives.' })}
      ${earned.length
    ? `<div class="earned-strip">${earned.map((it) => `<article class="earned-card">${itemArtHTML(it, 'md')}<div><strong>${esc(it.name)}</strong><small>${esc(it.earnText || 'Earned cosmetic')}</small><span class="earned-status">${icon('check')} In your inventory</span></div></article>`).join('')}</div>`
    : emptyState({ iconName: 'gift', title: 'No earned cosmetics yet', desc: 'Join community events and challenges to earn badges and bonus cosmetics. Earn goals in this preview are demo objectives.' })}
      <div class="inline-note">${icon('info')}<div><strong>More cosmetics to earn.</strong> Locked items such as the Starlight Cape, Cloud Crown and Zero-G Glide animation are shown in the Avatar editor and Marketplace with their demo earn goals.</div></div>
    </section>
  </div>`;

  return {
    title: 'Inventory', html,
    mount(root) {
      const grid = root.querySelector('#inv-grid');
      if (!grid) return;
      const empty = root.querySelector('#inv-empty');
      const cards = Array.from(grid.querySelectorAll('[data-inv-cat]'));
      const chips = Array.from(root.querySelectorAll('#inv-cat-chips [data-inv-cat]'));
      const search = root.querySelector('#inv-search');
      const source = root.querySelector('#inv-source');
      const reset = root.querySelector('#inv-reset');
      let cat = activeCat;
      let src = activeSrc;
      let query = activeQuery.toLowerCase();
      if (search) search.value = activeQuery;
      if (source) source.value = activeSrc;
      /* Keep filters in the URL query so equipping an item (which re-renders the view) keeps them. */
      const syncUrl = () => {
        try {
          const params = new URLSearchParams();
          if (cat !== 'all') params.set('cat', cat);
          if (src !== 'all') params.set('src', src);
          if (query) params.set('q', query);
          const qs = params.toString();
          window.history.replaceState(null, '', `#/inventory${qs ? `?${qs}` : ''}`);
        } catch (err) { /* ignore */ }
      };

      const apply = () => {
        let visible = 0;
        cards.forEach((card) => {
          const show = (cat === 'all' || card.dataset.invCat === cat)
            && (src === 'all' || card.dataset.invSource === src)
            && (!query || (card.dataset.invName || '').includes(query));
          card.hidden = !show;
          if (show) visible += 1;
        });
        if (empty) empty.hidden = visible !== 0;
        grid.hidden = visible === 0;
      };
      chips.forEach((chip) => chip.addEventListener('click', () => {
        cat = chip.dataset.invCat || 'all';
        chips.forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
        syncUrl();
        apply();
      }));
      if (search) search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); syncUrl(); apply(); });
      if (source) source.addEventListener('change', () => { src = source.value; syncUrl(); apply(); });
      if (reset) reset.addEventListener('click', () => {
        cat = 'all'; src = 'all'; query = '';
        if (search) search.value = '';
        if (source) source.value = 'all';
        chips.forEach((c) => { const on = c.dataset.invCat === 'all'; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', String(on)); });
        syncUrl();
        apply();
      });
      apply();
    },
  };
}

/* ------------------------------------------------------------------ Marketplace */

function bundleState(bundle, state) {
  const missing = bundle.items.filter((id) => !state.owned.includes(id));
  const items = bundle.items.map((id) => ITEM_MAP[id]).filter(Boolean);
  return { missing, items, allOwned: missing.length === 0 };
}

function bundleCardHTML(bundle, state) {
  const { missing, items, allOwned } = bundleState(bundle, state);
  return `
  <article class="bundle-card" style="--bnd-a:${esc(bundle.colors[0])};--bnd-b:${esc(bundle.colors[1])}">
    <div class="bundle-art">
      <span class="bundle-art-glow"></span>
      <span class="bundle-art-icon">${icon(bundle.icon)}</span>
      <div class="bundle-art-top"><span class="bundle-label">${icon('gift')} Bundle</span>${rarityTag(bundle.rarity)}</div>
      <div class="bundle-art-items">${items.map((it) => itemArtHTML(it, 'xs')).join('')}</div>
    </div>
    <div class="bundle-body">
      <h3>${esc(bundle.name)}</h3>
      <p>${esc(bundle.desc)}</p>
      <ul class="bundle-list">
        ${items.map((it) => `<li class="${state.owned.includes(it.id) ? 'is-owned' : ''}"><span>${state.owned.includes(it.id) ? icon('check') : icon('plus')} ${esc(it.name)}</span><small>${state.owned.includes(it.id) ? 'Owned' : (it.price > 0 ? `${fmtInt(it.price)} coins` : 'Earn item')}</small></li>`).join('')}
      </ul>
      <div class="bundle-foot">
        ${allOwned
    ? `<span class="status-chip status-published">${icon('check')} All items owned</span>`
    : `<div class="bundle-price"><strong>${icon('coin')} ${fmtInt(bundle.price)}</strong><s>${fmtInt(bundle.wasPrice)}</s><small>demo coins · ${missing.length} ${missing.length === 1 ? 'item' : 'items'} to unlock</small></div>
           <button class="btn btn-primary btn-sm" type="button" data-action="buy-bundle" data-id="${esc(bundle.id)}">${icon('gift')} Buy bundle</button>`}
      </div>
    </div>
  </article>`;
}

function marketCardHTML(item, state, index) {
  const isOwned = owned(item, state);
  const equipped = state.avatar[item.slot] === item.id;
  const earnOnly = !isOwned && item.source === 'earn' && item.price === 0;
  let action = '';
  if (isOwned) {
    action = equipped
      ? `<span class="market-owned">${icon('check')} Owned · Equipped</span>`
      : `<button class="btn btn-ghost btn-sm" type="button" data-action="equip-item" data-id="${esc(item.id)}">${icon('plus')} Equip now</button>`;
  } else if (earnOnly) {
    action = `<span class="market-earn-note">${icon('gift')} Earn only — not for sale</span><a class="btn btn-ghost btn-sm" href="#/creator/challenges">See challenges ${icon('arrow-right')}</a>`;
  } else {
    action = `<button class="btn btn-primary btn-sm" type="button" data-action="buy-item" data-id="${esc(item.id)}">${icon('coin')} Buy · ${fmtInt(item.price)}</button>`;
    if (item.price > state.coins) action += '<span class="market-short">Not enough demo coins yet</span>';
  }
  return `
  <article class="market-card${isOwned ? ' is-owned' : ''}${equipped ? ' is-equipped' : ''}" data-mkt-item="${esc(item.id)}" data-mkt-cat="${esc(item.category)}" data-mkt-rarity="${esc(item.rarity)}" data-mkt-price="${item.price}" data-mkt-order="${index}" data-mkt-name="${esc(`${item.name} ${item.desc} ${item.rarity} ${CATEGORY_LABEL[item.category] || ''}`.toLowerCase())}">
    <div class="market-card-art">
      ${itemArtHTML(item, 'lg')}
      <div class="market-card-art-top">${rarityTag(item.rarity)}${isOwned ? `<span class="market-art-owned">${icon('check')} Owned</span>` : ''}</div>
    </div>
    <div class="market-card-body">
      <div class="market-card-title"><h3>${esc(item.name)}</h3><span class="market-cat">${esc(CATEGORY_LABEL[item.category] || item.category)}</span></div>
      <p>${esc(item.desc)}</p>
      ${!isOwned && item.earnText ? `<small class="market-earn">${icon('gift')} ${esc(item.earnText)}</small>` : ''}
      <div class="market-card-foot">${action}</div>
    </div>
  </article>`;
}

function featureCardHTML(item, state) {
  const isOwned = owned(item, state);
  const equipped = state.avatar[item.slot] === item.id;
  const earnOnly = !isOwned && item.source === 'earn' && item.price === 0;
  let actions = `<a class="btn btn-primary" href="#/avatar?tab=${esc(item.category)}">${icon('user')} Open avatar editor</a>`;
  if (!isOwned && !earnOnly) {
    actions = `<button class="btn btn-primary" type="button" data-action="buy-item" data-id="${esc(item.id)}">${icon('coin')} Buy for ${fmtInt(item.price)} demo coins</button><a class="btn btn-ghost" href="#/marketplace">Back to all items</a>`;
  } else if (earnOnly) {
    actions = `<a class="btn btn-primary" href="#/creator/challenges">${icon('trophy')} See Creator Challenges</a><a class="btn btn-ghost" href="#/marketplace">Back to all items</a>`;
  } else if (!equipped) {
    actions = `<button class="btn btn-primary" type="button" data-action="equip-item" data-id="${esc(item.id)}">${icon('plus')} Equip now</button><a class="btn btn-ghost" href="#/marketplace">Back to all items</a>`;
  } else {
    actions = `<span class="status-chip status-published">${icon('check')} Owned &amp; equipped</span><a class="btn btn-ghost" href="#/avatar?tab=${esc(item.category)}">${icon('user')} Open avatar editor</a><a class="btn btn-ghost" href="#/marketplace">Back to all items</a>`;
  }
  return `
  <section class="panel market-feature" aria-label="Selected marketplace item">
    <div class="market-feature-art">
      ${itemArtHTML(item, 'xl')}
      <span class="market-feature-glow"></span>
    </div>
    <div class="market-feature-copy">
      <span class="eyebrow">${icon('sparkles')} MARKETPLACE ITEM · ${esc(CATEGORY_LABEL[item.category] || item.category).toUpperCase()}</span>
      <div class="market-feature-title"><h2>${esc(item.name)}</h2>${rarityTag(item.rarity)}</div>
      <p>${esc(item.desc)}</p>
      <div class="market-feature-meta">
        <span class="stat-pill">${icon(item.price > 0 ? 'coin' : 'gift')} <strong>${isOwned ? 'Owned' : (earnOnly ? 'Earn only' : `${fmtInt(item.price)} demo coins`)}</strong></span>
        <span class="stat-pill">${icon('layers')} ${esc(SLOT_LABEL[item.slot] || 'Cosmetic')} slot</span>
        <span class="stat-pill">${icon('info')} ${esc(item.earnText || SOURCE_LABEL[item.source] || '')}</span>
      </div>
      ${!isOwned && item.price > state.coins && !earnOnly ? `<p class="market-short market-short--lg">${icon('info')} You have ${fmtInt(state.coins)} demo coins. You need ${fmtInt(item.price - state.coins)} more — the demo coin wallet explains how to top up.</p>` : ''}
      <div class="market-feature-actions">${actions}</div>
    </div>
  </section>`;
}

function marketplaceAssetsPanel(state) {
  const listings = state.assetListings || [];
  return `
  <div class="inline-note">${icon('info')}<div><strong>Creator Asset Marketplace (demo).</strong> Assets are building-block packs for future FlipPlayd Studio projects. Getting an asset spends demo Flip Coins and saves it to your local asset library. Real file downloads, uploads, licences and creator payouts need the creator backend.</div></div>

  <section class="panel listing-panel">
    <div class="panel-title-row">
      <div><h2>${icon('tag')} Your asset listings</h2><p class="panel-sub">Draft listings you create here stay in this browser. They are not published to a public marketplace.</p></div>
      <button class="btn btn-primary btn-sm" type="button" data-action="open-asset-listing">${icon('plus')} List an asset</button>
    </div>
    ${listings.length
    ? `<div class="listing-grid">${listings.map((l) => `<article class="listing-card"><span class="listing-icon">${icon('box')}</span><div><strong>${esc(l.name)}</strong><small>${esc(l.category)} · ${l.price > 0 ? `${fmtInt(l.price)} coins (demo)` : 'Free'}</small><p>${esc(l.description)}</p></div><div class="listing-side"><span class="status-chip status-draft">${icon('lock')} ${esc(l.status || 'Draft (demo)')}</span><small>${esc(timeAgo(l.createdAt))}</small></div></article>`).join('')}</div>`
    : '<div class="listing-empty">' + icon('box') + '<div><strong>No listings yet.</strong><span>Share a pack idea as a draft listing to preview how creator selling will work.</span></div><button class="btn btn-ghost btn-sm" type="button" data-action="open-asset-listing">' + icon('plus') + ' Create draft listing</button></div>'}
  </section>

  <div class="studio-assets-toolbar panel panel--flat">
    <div class="filter-chips" id="mkt-asset-chips" role="group" aria-label="Filter assets by category">
      ${ASSET_CATEGORIES.map((cat, i) => `<button class="chip${i === 0 ? ' is-active' : ''}" type="button" data-asset-cat="${esc(cat)}" aria-pressed="${i === 0}">${esc(cat)}</button>`).join('')}
    </div>
    <label class="search-field search-field--sm">
      <span class="sr-only">Search creator assets</span>
      ${icon('search')}
      <input class="input" type="search" id="mkt-asset-search" placeholder="Search creator assets…" autocomplete="off">
    </label>
  </div>
  <div class="asset-lib-grid" id="mkt-asset-grid">
    ${STUDIO_ASSETS.map((a) => {
    const saved = state.savedAssets.includes(a.id);
    const creator = getCreator(a.creatorId, state);
    return `<article class="asset-lib-card${saved ? ' is-saved' : ''}" data-asset-card="${esc(a.id)}" data-category="${esc(a.category)}" data-name="${esc(`${a.name} ${a.category} ${creator ? creator.name : ''}`.toLowerCase())}">
        <div class="asset-lib-art">${assetArtHTML(a, 'lg')}${saved ? `<span class="asset-saved-badge">${icon('check')} In library</span>` : ''}</div>
        <div class="asset-lib-body">
          <div class="asset-lib-head"><h3>${esc(a.name)}</h3>${a.price === 0 ? '<span class="rarity-chip rarity-free">Free</span>' : `<span class="rarity-chip rarity-rare">${icon('coin')} ${fmtInt(a.price)}</span>`}</div>
          <p>${esc(a.desc)}</p>
          <div class="asset-lib-meta"><span>${icon('user')} ${esc(creator ? creator.name : 'FlipPlayd')}</span><span>${icon('star-fill')} ${a.rating.toFixed(1)} (demo)</span><span>${icon('download')} ${compact(a.downloads)} (demo)</span><span>${esc(a.size)}</span></div>
          <div class="asset-lib-foot">
            ${saved
    ? `<span class="status-chip status-published">${icon('check')} Saved in your library</span><a class="btn btn-ghost btn-sm" href="#/studio">Use in Studio</a>`
    : `<button class="btn btn-primary btn-sm" type="button" data-action="get-asset" data-id="${esc(a.id)}">${icon(a.price === 0 ? 'download' : 'coin')} ${a.price === 0 ? 'Get free asset' : `Get for ${fmtInt(a.price)}`}</button>`}
            <button class="btn btn-ghost btn-sm" type="button" data-action="open-info" data-topic="data" aria-label="About ${esc(a.name)} compatibility">${icon('info')} Info</button>
          </div>
        </div>
      </article>`;
  }).join('')}
  </div>
  <div class="empty-state" id="mkt-asset-empty" hidden>
    <span class="empty-icon">${icon('search')}</span>
    <h3>No assets match those filters</h3>
    <p>Try another category or a shorter search word.</p>
    <button class="btn btn-ghost btn-sm" type="button" id="mkt-asset-reset">${icon('refresh')} Clear filters</button>
  </div>
  <p class="section-fineprint">${icon('info')} Download counts, ratings and creators are sample data. ${state.savedAssets.length} of ${STUDIO_ASSETS.length} assets are saved in your local library.</p>`;
}

export function marketplaceView(ctx) {
  const state = ctx.state;
  const activeTab = ctx.query.tab === 'assets' ? 'assets' : 'cosmetics';
  const detailItem = ctx.query.item && ITEM_MAP[ctx.query.item] ? ITEM_MAP[ctx.query.item] : null;
  const spendable = ITEMS.filter((it) => !owned(it, state) && !(it.source === 'earn' && it.price === 0)).length;
  const ownedItems = ITEMS.filter((it) => owned(it, state)).length;

  const tabBtn = (key, label, iconName, count) => {
    const on = key === activeTab;
    const href = key === 'assets' ? '#/marketplace?tab=assets' : '#/marketplace';
    return `<button class="tab${on ? ' is-active' : ''}" type="button" role="tab" id="mkttab-${key}" aria-selected="${on}" aria-controls="mktpanel-${key}" tabindex="${on ? '0' : '-1'}" data-mkt-tab="${key}" data-href="${href}">${icon(iconName)} ${label} <span class="tab-count">${count}</span></button>`;
  };

  const cosmeticCards = ITEMS.map((it, i) => marketCardHTML(it, state, i)).join('');

  const html = `
  <div class="page page--marketplace">
    ${pageHead({
    eyebrow: 'MARKETPLACE',
    title: 'Fresh looks and building blocks.',
    desc: 'Spend demo Flip Coins on cosmetics for your avatar, or browse creator-made asset packs planned for FlipPlayd Studio. All items and prices are sample data.',
    actions: `<button class="btn btn-coins" type="button" data-action="open-coins" aria-label="Demo Flip Coins balance: ${fmtInt(state.coins)}. Open coin wallet.">${icon('coin')} <span class="coin-value">${fmtInt(state.coins)}</span><span class="coin-label">Flip Coins · demo</span></button>`,
  })}
    <div class="inline-note">${icon('info')}<div><strong>Demo store.</strong> Purchases use demo Flip Coins kept in this browser — no real money is involved and no payment provider is connected. Live commerce needs accounts, payments, entitlements and receipts on a backend.</div></div>

    <div class="tabs tabs--route" role="tablist" aria-label="Marketplace sections">
      ${tabBtn('cosmetics', 'Cosmetics', 'shirt', ITEMS.length)}
      ${tabBtn('assets', 'Creator Assets', 'box', STUDIO_ASSETS.length)}
    </div>

    <div class="tab-panel" id="mktpanel-cosmetics" role="tabpanel" aria-labelledby="mkttab-cosmetics" data-mkt-panel="cosmetics" ${activeTab === 'cosmetics' ? '' : 'hidden'}>
      ${detailItem ? featureCardHTML(detailItem, state) : ''}

      <section class="creator-section">
        ${sectionHead('Bundles', { iconName: 'gift', color: '#ffb84d', count: BUNDLES.length, subtitle: 'Save demo coins with curated looks. Bundles unlock every item inside them.' })}
        <div class="bundle-grid">${BUNDLES.map((b) => bundleCardHTML(b, state)).join('')}</div>
      </section>

      <section class="creator-section">
        ${sectionHead('Cosmetics catalog', { iconName: 'shirt', color: '#b9ff4b', count: ITEMS.length, subtitle: `${ownedItems} owned · ${spendable} available to buy · earn-only items are unlocked through demo goals.` })}
        <div class="market-toolbar panel panel--flat">
          <div class="filter-chips" id="mkt-cat-chips" role="group" aria-label="Filter cosmetics by category">
            <button class="chip is-active" type="button" data-mkt-cat="all" aria-pressed="true">All <span>${ITEMS.length}</span></button>
            ${ITEM_CATEGORIES.map((cat) => `<button class="chip" type="button" data-mkt-cat="${cat.id}" aria-pressed="false">${esc(cat.label)} <span>${ITEMS.filter((it) => it.category === cat.id).length}</span></button>`).join('')}
          </div>
          <div class="inventory-filters">
            <label class="search-field search-field--sm">
              <span class="sr-only">Search cosmetics</span>
              ${icon('search')}
              <input class="input" type="search" id="mkt-search" placeholder="Search cosmetics…" autocomplete="off">
            </label>
            <label class="select-field select-field--sm">
              <span class="sr-only">Sort cosmetics</span>
              ${icon('sort')}
              <select class="input input-select" id="mkt-sort">
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="rarity">Rarity: highest first</option>
              </select>
            </label>
          </div>
        </div>
        <div class="market-grid" id="mkt-cosmetic-grid">${cosmeticCards}</div>
        <div class="empty-state" id="mkt-cosmetic-empty" hidden>
          <span class="empty-icon">${icon('search')}</span>
          <h3>No cosmetics match those filters</h3>
          <p>Try another category, sort option or a shorter search word.</p>
          <button class="btn btn-ghost btn-sm" type="button" id="mkt-cosmetic-reset">${icon('refresh')} Clear filters</button>
        </div>
      </section>
    </div>

    <div class="tab-panel" id="mktpanel-assets" role="tabpanel" aria-labelledby="mkttab-assets" data-mkt-panel="assets" ${activeTab === 'assets' ? '' : 'hidden'}>
      ${marketplaceAssetsPanel(state)}
    </div>
  </div>`;

  return {
    title: activeTab === 'assets' ? 'Marketplace — Creator Assets' : 'Marketplace', html,
    mount(root) {
      /* Route-driven tabs */
      const tabs = Array.from(root.querySelectorAll('[data-mkt-tab]'));
      tabs.forEach((tab) => tab.addEventListener('click', () => {
        const href = tab.dataset.href;
        if (href && window.location.hash !== href) navigate(tab.dataset.mktTab === 'assets' ? '/marketplace?tab=assets' : '/marketplace');
      }));

      /* Cosmetics filtering + sorting */
      const cosGrid = root.querySelector('#mkt-cosmetic-grid');
      if (cosGrid) {
        const cosEmpty = root.querySelector('#mkt-cosmetic-empty');
        const cards = Array.from(cosGrid.querySelectorAll('[data-mkt-item]'));
        const chips = Array.from(root.querySelectorAll('#mkt-cat-chips [data-mkt-cat]'));
        const search = root.querySelector('#mkt-search');
        const sort = root.querySelector('#mkt-sort');
        const reset = root.querySelector('#mkt-cosmetic-reset');
        let cat = 'all';
        let query = '';

        const applyCosmetics = () => {
          const mode = sort ? sort.value : 'featured';
          const sortedCards = [...cards].sort((a, b) => {
            if (mode === 'price-asc' || mode === 'price-desc') {
              const pa = Number(a.dataset.mktPrice) || 0;
              const pb = Number(b.dataset.mktPrice) || 0;
              // Earn-only items cannot be bought, so keep them at the end of price sorts.
              const ea = a.dataset.mktCat && a.querySelector('.market-earn-note') ? 1 : 0;
              const eb = b.dataset.mktCat && b.querySelector('.market-earn-note') ? 1 : 0;
              if (ea !== eb) return ea - eb;
              return mode === 'price-asc' ? pa - pb : pb - pa;
            }
            if (mode === 'rarity') return (RARITY_RANK[b.dataset.mktRarity] || 0) - (RARITY_RANK[a.dataset.mktRarity] || 0);
            return (Number(a.dataset.mktOrder) || 0) - (Number(b.dataset.mktOrder) || 0);
          });
          let visible = 0;
          sortedCards.forEach((card) => {
            cosGrid.appendChild(card);
            const show = (cat === 'all' || card.dataset.mktCat === cat) && (!query || (card.dataset.mktName || '').includes(query));
            card.hidden = !show;
            if (show) visible += 1;
          });
          if (cosEmpty) cosEmpty.hidden = visible !== 0;
          cosGrid.hidden = visible === 0;
        };
        chips.forEach((chip) => chip.addEventListener('click', () => {
          cat = chip.dataset.mktCat || 'all';
          chips.forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
          applyCosmetics();
        }));
        if (search) search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); applyCosmetics(); });
        if (sort) sort.addEventListener('change', applyCosmetics);
        if (reset) reset.addEventListener('click', () => {
          cat = 'all'; query = '';
          if (search) search.value = '';
          if (sort) sort.value = 'featured';
          chips.forEach((c) => { const on = c.dataset.mktCat === 'all'; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', String(on)); });
          applyCosmetics();
        });
        if (sort && RARITY_COLORS) { /* rarity colours are used via CSS classes; nothing else to init */ }
      }

      /* Creator assets filtering */
      const assetGrid = root.querySelector('#mkt-asset-grid');
      if (assetGrid) {
        const assetEmpty = root.querySelector('#mkt-asset-empty');
        const assetCards = Array.from(assetGrid.querySelectorAll('[data-asset-card]'));
        const assetChips = Array.from(root.querySelectorAll('#mkt-asset-chips [data-asset-cat]'));
        const assetSearch = root.querySelector('#mkt-asset-search');
        const assetReset = root.querySelector('#mkt-asset-reset');
        let assetCat = 'All';
        let assetQuery = '';
        const applyAssets = () => {
          let visible = 0;
          assetCards.forEach((card) => {
            const show = (assetCat === 'All' || card.dataset.category === assetCat) && (!assetQuery || (card.dataset.name || '').includes(assetQuery));
            card.hidden = !show;
            if (show) visible += 1;
          });
          if (assetEmpty) assetEmpty.hidden = visible !== 0;
          assetGrid.hidden = visible === 0;
        };
        assetChips.forEach((chip) => chip.addEventListener('click', () => {
          assetCat = chip.dataset.assetCat || 'All';
          assetChips.forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
          applyAssets();
        }));
        if (assetSearch) assetSearch.addEventListener('input', () => { assetQuery = assetSearch.value.trim().toLowerCase(); applyAssets(); });
        if (assetReset) assetReset.addEventListener('click', () => {
          assetCat = 'All'; assetQuery = '';
          if (assetSearch) assetSearch.value = '';
          assetChips.forEach((c, i) => { c.classList.toggle('is-active', i === 0); c.setAttribute('aria-pressed', String(i === 0)); });
          applyAssets();
        });
      }
    },
  };
}
