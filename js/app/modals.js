// FlipPlayd — dialogs and interactive flows. Every backend-dependent action is labelled as a demo.

import { icon, logoMark, esc, getGame, getCreator, getPerson, avatarHTML, compact, fmtInt, DEVICE_META } from './ui.js';
import { store, uid, addRecent } from './store.js';
import { navigate, refresh, buildPath } from './router.js';
import { toast } from './toast.js';
import { TEMPLATES, TEMPLATE_MAP, CHALLENGE_MAP, TUTORIAL_MAP, STUDIO_ASSET_MAP } from './data/creator.js';
import { ITEM_MAP } from './data/avatar.js';
import { GENRES, GENRE_MAP } from './data/games.js';
import { suggestionsFor, TRENDING } from './search.js';
import { recordSearch } from './views/recent-searches.js';
import { USERS } from './data/social.js';
import { readProfileName } from './views/profile-name.js';

let active = null;

function getFocusable(container) {
  return Array.from(container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
    .filter((el) => el.getClientRects().length > 0);
}

function focusAuto(container, dialog) {
  const auto = container.querySelector('[data-autofocus]') || dialog.querySelector('[data-autofocus]');
  if (auto && auto.getClientRects().length) auto.focus({ preventScroll: true });
  else dialog.focus({ preventScroll: true });
}

export function closeModal(options = {}) {
  if (!active) return;
  const inst = active;
  active = null;
  document.removeEventListener('keydown', inst.keyHandler);
  inst.overlay.remove();
  document.body.classList.remove('modal-open');
  if (typeof inst.onClose === 'function') {
    try { inst.onClose(); } catch (err) { /* ignore */ }
  }
  if (options.restoreFocus !== false && inst.lastFocus && document.contains(inst.lastFocus)) {
    try { inst.lastFocus.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
  }
}

export function openModal(options = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return null;
  const inheritedFocus = active ? active.lastFocus : (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  if (active) closeModal({ restoreFocus: false });

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-backdrop" data-modal-close></div>
    <div class="modal-dialog modal-${options.size || 'md'}${options.className ? ' ' + options.className : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
      <button type="button" class="modal-close" data-modal-close aria-label="Close dialog">${icon('close')}</button>
      <header class="modal-head">
        ${options.eyebrow ? `<p class="eyebrow">${options.eyebrow}</p>` : ''}
        <h2 id="modal-title">${options.title || ''}</h2>
      </header>
      <div class="modal-body"></div>
    </div>`;
  root.appendChild(overlay);
  const dialog = overlay.querySelector('.modal-dialog');
  const body = overlay.querySelector('.modal-body');
  if (options.html) body.innerHTML = options.html;
  document.body.classList.add('modal-open');

  const instance = {
    lastFocus: inheritedFocus,
    overlay, dialog, body,
    onClose: options.onClose || null,
    setContent(newHtml, mountFn) {
      body.innerHTML = newHtml;
      dialog.scrollTop = 0;
      if (body.scrollTop) body.scrollTop = 0;
      if (typeof mountFn === 'function') mountFn(body, instance);
      focusAuto(body, dialog);
    },
    close(opts) { closeModal(opts); },
  };
  active = instance;

  const keyHandler = (event) => {
    if (active !== instance) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = getFocusable(dialog);
    if (!items.length) { event.preventDefault(); dialog.focus(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (!dialog.contains(current)) { event.preventDefault(); first.focus(); return; }
    if (event.shiftKey && (current === first || current === dialog)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && current === last) { event.preventDefault(); first.focus(); }
  };
  instance.keyHandler = keyHandler;
  document.addEventListener('keydown', keyHandler);

  overlay.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-modal-close]');
    if (closer && overlay.contains(closer)) closeModal();
  });

  if (typeof options.onMount === 'function') options.onMount(body, instance);
  window.requestAnimationFrame(() => {
    if (active === instance) focusAuto(body, dialog);
  });
  return instance;
}

/* ------------------------------------------------------------------ Info dialogs */

const INFO = {
  about: {
    eyebrow: 'ABOUT FLIPPLAYD', title: 'A new home for play, built in the open.',
    html: `
      <div class="info-hero"><img src="assets/images/hero-poster.webp" alt="FlipPlayd concept world artwork" loading="lazy"></div>
      <p class="info-lead">FlipPlayd is an original gaming platform for players and creators of all ages. Discover worlds, customize your character, connect with friends and build your own experiences — all in one place.</p>
      <p>This website is the official front-end preview. Every screen and flow works in your browser, while live services such as game servers, accounts and the Studio editor are still being built.</p>
      <div class="info-grid">
        <div class="info-tile"><span class="info-tile-icon info-tile-icon--green">${icon('compass')}</span><strong>Discover &amp; play</strong><span>Curated sections, Rotation, Hidden Gems and a Universal Game Launcher interface.</span></div>
        <div class="info-tile"><span class="info-tile-icon info-tile-icon--orange">${icon('users')}</span><strong>Connect</strong><span>Friends, parties, groups, events, messages and notifications with safe defaults.</span></div>
        <div class="info-tile"><span class="info-tile-icon info-tile-icon--purple">${icon('wand')}</span><strong>Create</strong><span>Creator Dashboard, project workspace, challenges, Asset Marketplace and the Studio entry page.</span></div>
      </div>
      <div class="inline-note">${icon('info')}<div><strong>Demo preview.</strong> Games, creators, player counts and social activity on this site are sample data. Open “What is real on this site?” for the full list.</div></div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="button" data-autofocus data-modal-close>Back to exploring</button>
        <a class="btn btn-ghost" href="landing.html">Open launch page ${icon('external')}</a>
      </div>`,
  },
  data: {
    eyebrow: 'DEMO BUILD · DATA GUIDE', title: 'What is real on this site?',
    html: `
      <p class="info-lead">FlipPlayd is a working website shell with local demonstration data. Nothing here pretends to be a live multiplayer service.</p>
      <div class="info-section">
        <h3><span class="dot dot-online"></span> Works now in your browser</h3>
        <ul class="check-list">
          <li>Navigation, routing, search, responsive layouts and accessible dialogs.</li>
          <li>Favorites, My Library, Continue Playing progress, saved collections and your profile edits.</li>
          <li>Avatar Editor, outfits, inventory, demo Flip Coins purchases and earned cosmetics.</li>
          <li>Friends, requests, party chat, group posts, event reminders, local messages and notifications.</li>
          <li>Creator projects, draft creation, demo publishing and game updates, analytics previews, challenges and Studio tutorials.</li>
        </ul>
      </div>
      <div class="info-section">
        <h3><span class="dot dot-demo"></span> Demonstration data — not live</h3>
        <ul class="plain-list">
          <li>All 20 experiences, their artwork, descriptions, ratings, player counts and visits are sample entries.</li>
          <li>Creators, friends, group members, events, messages, notifications and activity feeds are demo content.</li>
          <li>Flip Coins are demonstration currency. No real payments are taken and no payouts exist.</li>
          <li>Analytics numbers and project plays are sample figures. They do not come from a live game runtime.</li>
          <li>These entries stay in this browser's local storage. Clearing browser data removes them.</li>
        </ul>
      </div>
      <div class="info-section">
        <h3><span class="dot dot-purple"></span> Backend integration required for live features</h3>
        <ul class="backend-list">
          <li><strong>Accounts &amp; profiles:</strong> authentication, age-aware account setup, profile database and avatar sync.</li>
          <li><strong>Experience catalog &amp; game runtime:</strong> a catalog API, playable game builds, game servers, matchmaking and presence.</li>
          <li><strong>Social &amp; messaging:</strong> realtime friends, party and chat services with moderation, reporting queues and parental controls.</li>
          <li><strong>Creator &amp; Studio:</strong> the 3D editor engine, asset pipeline, project storage, publishing review and analytics events.</li>
          <li><strong>Wallet &amp; Marketplace:</strong> secure coin ledger, payment provider, tax handling, fraud checks and creator payouts.</li>
          <li><strong>Events &amp; notifications:</strong> event scheduling, email or push delivery and reliable reminder jobs.</li>
        </ul>
      </div>
      <div class="modal-actions"><button class="btn btn-primary" type="button" data-autofocus data-modal-close>Got it</button></div>`,
  },
  privacy: {
    eyebrow: 'PRIVACY SUMMARY', title: 'Your demo data stays in this browser.',
    html: `
      <p class="info-lead">This preview site does not run analytics, set tracking cookies or send your demo activity to a server.</p>
      <ul class="check-list">
        <li>Favorites, library progress, messages, projects, avatar items and settings are stored in your browser's local storage.</li>
        <li>No real account is created and no email address or password is requested.</li>
        <li>Reports and chat messages you enter remain on this device.</li>
        <li>You can clear everything at any time in <a href="#/settings" data-modal-close>Settings → Clear my local data</a>.</li>
      </ul>
      <div class="inline-note">${icon('shield')}<div><strong>When accounts launch,</strong> a full privacy policy and age-appropriate parental controls will be published before sign-up opens.</div></div>
      <div class="modal-actions"><button class="btn btn-primary" type="button" data-autofocus data-modal-close>Close</button></div>`,
  },
  terms: {
    eyebrow: 'PREVIEW TERMS', title: 'Preview site terms.',
    html: `
      <p class="info-lead">This website is a pre-launch product preview for FlipPlayd. By using it you agree that all content is provided for information and demonstration.</p>
      <ul class="plain-list">
        <li>Experiences, creators, counts, prices, events and analytics are demonstration entries, not live products.</li>
        <li>FlipPlayd Studio, player accounts, multiplayer, payments and store apps are planned features. The FlipPlayd web app can be installed from the launch page and works offline.</li>
        <li>No purchases or online services are offered through this site. Installing the web app stores its files in your browser so it can open offline.</li>
        <li>FlipPlayd names, logos and original artwork belong to FlipPlayd and may not be reused without permission.</li>
        <li>Please keep any text you post in demo chats, groups, reviews or reports friendly and appropriate.</li>
      </ul>
      <div class="modal-actions"><button class="btn btn-primary" type="button" data-autofocus data-modal-close>Close</button></div>`,
  },
  safety: {
    eyebrow: 'COMMUNITY SAFETY', title: 'Play kind. Stay safe.',
    html: `
      <p class="info-lead">FlipPlayd is designed for players of all ages. These defaults and tools are built into the interface from day one.</p>
      <ul class="check-list">
        <li><strong>Friends-only contact by default.</strong> Only accepted friends can message or send party invites unless you change it.</li>
        <li><strong>Private-by-default groups.</strong> New groups start as invite-only and can be opened later.</li>
        <li><strong>Online status control.</strong> You can hide your online status and profile activity in Settings at any time.</li>
        <li><strong>Reporting and blocking.</strong> Use Report on a profile or message, and manage blocked players in Settings.</li>
        <li><strong>Never share personal details</strong> with someone you do not know, even in a friendly game.</li>
      </ul>
      <div class="inline-note">${icon('alert')}<div><strong>Urgent concern?</strong> Tell a trusted adult or local support service. This demo cannot contact moderators or emergency services.</div></div>
      <div class="modal-actions"><button class="btn btn-primary" type="button" data-autofocus data-modal-close>Close</button></div>`,
  },
};

export function openInfoModal(topic = 'about') {
  const info = INFO[topic] || INFO.about;
  return openModal({ eyebrow: info.eyebrow, title: info.title, size: 'lg', html: info.html, className: 'modal-info' });
}

/* New-UI home: featured event cards open a short dialog that leads to the Events page. */
export function openHomeEventModal(event) {
  if (!event) return openInfoModal('events');
  return openModal({
    eyebrow: 'FEATURED EVENT · DEMO',
    title: event.title,
    size: 'md',
    className: 'modal-info modal-home-event',
    html: `
      <div class="info-hero"><img src="${esc(event.image)}" alt="${esc(event.title)} artwork" loading="lazy"></div>
      <p class="info-lead">${esc(event.tagline || '')}</p>
      <p>${esc(event.timeLabel || '')}${event.attendees ? ` · ${event.attendees.length ? 'Friends are going' : ''}` : ''}</p>
      <p><a class="btn btn-primary" href="#/events" data-modal-close>Open Events</a></p>`,
  });
}

export function openBackendModal() {
  return openInfoModal('data');
}

export function openInstallHelpModal(options = {}) {
  const pwa = window.FlipPlaydPWA;
  const installed = options.installed != null ? Boolean(options.installed) : Boolean(pwa && pwa.state().installed);
  const info = (pwa && typeof pwa.instructions === 'function') ? pwa.instructions() : {
    label: 'your device',
    steps: ['Open your browser menu and choose Install app or Add to Home screen.'],
    note: 'Install works best in Chrome, Edge or Safari.',
  };
  const steps = info.steps.map((step) => `<li>${esc(step)}</li>`).join('');
  return openModal({
    eyebrow: installed ? 'FLIPPLAYD APP · INSTALLED' : 'INSTALL THE APP',
    title: installed ? 'FlipPlayd is already installed.' : 'Add FlipPlayd to your device.',
    size: 'md',
    className: 'modal-info modal-download',
    html: `
      <div class="download-modal-hero">
        <img src="assets/icons/app-icon.svg" alt="FlipPlayd app icon" width="88" height="88">
        <div><strong>FlipPlayd for phone, tablet and computer</strong><span>${installed ? 'Installed app · Works offline' : 'Free install · Works offline'}</span></div>
      </div>
      <p class="info-lead">${installed
        ? 'Open FlipPlayd from your home screen, desktop or app list. It opens like an app and works offline.'
        : `Your browser did not open the install prompt. Follow these steps to install FlipPlayd on ${esc(info.label)}:`}</p>
      ${installed ? '' : `<ol class="install-steps">${steps}</ol>`}
      <div class="inline-note">${icon('info')}<div><strong>${installed ? 'Works offline.' : 'Good to know.'}</strong> ${installed ? 'Your demo favorites, drafts and settings stay in this browser.' : esc(info.note)}</div></div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="button" data-autofocus data-modal-close>${installed ? 'Keep playing' : 'Got it'}</button>
        ${installed ? '' : `<a class="btn btn-ghost" href="landing.html#download">Open the launch page ${icon('external')}</a>`}
      </div>`,
  });
}

/* ------------------------------------------------------------------ Flip Coins */

export function openCoinsModal() {
  const render = (modal) => {
    const s = store.state;
    const html = `
      <div class="wallet-card">
        <div class="wallet-top">
          <span class="wallet-coin">${icon('coin')}</span>
          <div><small>Demo balance</small><strong>${fmtInt(s.coins)} <span>Flip Coins</span></strong></div>
        </div>
        <p>Flip Coins are demonstration currency for trying out the Marketplace. No real money, card details or payments are involved, and creator payouts are not connected.</p>
        <div class="wallet-actions">
          <button class="btn btn-primary" type="button" id="add-demo-coins" ${s.coins >= 5000 ? 'disabled' : ''}>${icon('plus')} Add 250 demo coins</button>
          <a class="btn btn-ghost" href="#/marketplace" data-modal-close>Open Marketplace ${icon('arrow-right')}</a>
        </div>
        ${s.coins >= 5000 ? '<p class="field-hint">Demo balance cap reached (5,000).</p>' : '<p class="field-hint">Use this button to top up for testing. Nothing is charged.</p>'}
      </div>
      <div class="info-section compact">
        <h3>Live wallet requirements</h3>
        <p>A real Flip Coins balance needs secure accounts, a server-side transaction ledger, a payment provider, fraud checks, refund handling and regional rules for younger players. None of those are connected in this preview.</p>
      </div>
      <div class="modal-actions"><button class="btn btn-ghost" type="button" data-modal-close>Close</button></div>`;
    modal.setContent(html, (body) => {
      const addBtn = body.querySelector('#add-demo-coins');
      if (addBtn) addBtn.addEventListener('click', () => {
        store.update((draft) => { draft.coins = Math.min(5000, draft.coins + 250); });
        refresh({ scroll: false, preserveFocus: false });
        toast('Added 250 demo Flip Coins. No payment was taken.');
        render(modal);
      });
    });
  };
  const modal = openModal({ eyebrow: 'DEMO WALLET', title: 'Flip Coins', size: 'sm', onMount: (body, inst) => render(inst) });
  return modal;
}

export function openInsufficientCoinsModal(needed, balance) {
  return openModal({
    eyebrow: 'DEMO MARKETPLACE', title: 'Not enough Flip Coins', size: 'sm',
    html: `
      <div class="empty-state empty-state--compact">
        <span class="empty-icon">${icon('coin')}</span>
        <h2>You need ${fmtInt(needed)} more</h2>
        <p>This item costs more than your current demo balance of ${fmtInt(balance)} Flip Coins. Demo coins are free to add while testing the Marketplace.</p>
        <div class="empty-actions">
          <button class="btn btn-primary" type="button" id="open-wallet" data-autofocus>${icon('coin')} Open demo wallet</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Maybe later</button>
        </div>
      </div>`,
    onMount: (body) => {
      const btn = body.querySelector('#open-wallet');
      if (btn) btn.addEventListener('click', () => openCoinsModal());
    },
  });
}

/* ------------------------------------------------------------------ Search modal */

function suggestionRow(s) {
  let visual;
  if (s.type === 'game' && !s.image) visual = '<span class="suggest-thumb placeholder-art" aria-hidden="true"></span>';
  else if (s.image) visual = `<img class="suggest-thumb" src="${esc(s.image)}" alt="" loading="lazy">`;
  else visual = `<span class="suggest-avatar" style="--sg-accent:${esc(s.accent || '#7c6cff')}">${esc(s.initials || 'FP')}</span>`;
  return `<a class="suggest-item" href="${esc(s.href)}" data-modal-close>${visual}<span class="suggest-copy"><strong>${esc(s.title)}</strong><small>${esc(s.sub || '')}</small></span><span class="suggest-type">${esc(s.type)}</span></a>`;
}

export function openSearchModal() {
  return openModal({
    eyebrow: 'SEARCH FLIPPLAYD', title: 'Find your next adventure', size: 'md', className: 'modal-search',
    html: `
      <form class="search-modal-form" id="modal-search-form" role="search">
        <span class="search-modal-icon">${icon('search')}</span>
        <input id="modal-search-input" type="search" placeholder="Search games, creators, collections…" autocomplete="off" aria-label="Search FlipPlayd" data-autofocus>
        <button class="btn btn-primary btn-sm" type="submit">Search</button>
      </form>
      <div id="modal-search-results" class="suggest-area" aria-live="polite"></div>`,
    onMount: (body, modal) => {
      const input = body.querySelector('#modal-search-input');
      const results = body.querySelector('#modal-search-results');
      const form = body.querySelector('#modal-search-form');
      let timer = null;
      const render = () => {
        const q = input.value.trim();
        if (!q) {
          results.innerHTML = `
            <p class="suggest-label">Trending searches ${'<span class="demo-tag">Demo</span>'}</p>
            <div class="chip-row">${TRENDING.map((term) => `<button class="chip" type="button" data-term="${esc(term)}">${icon('flame')} ${esc(term)}</button>`).join('')}</div>
            <p class="suggest-hint">Try a game name, a creator, a genre or a mood like “cosy”.</p>`;
          return;
        }
        const items = suggestionsFor(q, store.state, 7);
        if (!items.length) {
          results.innerHTML = `
            <div class="suggest-empty">${icon('search')}<p>No quick matches for “${esc(q)}”.</p></div>
            <a class="btn btn-ghost btn-sm btn-wide" href="#/search?q=${encodeURIComponent(q)}" data-modal-close>Search everything for “${esc(q)}”</a>`;
          return;
        }
        results.innerHTML = `<p class="suggest-label">Quick results</p><div class="suggest-list">${items.map(suggestionRow).join('')}</div>
          <a class="suggest-all" href="#/search?q=${encodeURIComponent(q)}" data-modal-close>See all results for “${esc(q)}” ${icon('arrow-right')}</a>`;
      };
      input.addEventListener('input', () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(render, 90);
      });
      results.addEventListener('click', (event) => {
        const chip = event.target.closest('[data-term]');
        if (!chip) return;
        input.value = chip.dataset.term;
        input.focus();
        render();
      });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const q = input.value.trim();
        if (!q) { input.focus(); return; }
        if (recordSearch(q)) store.persist();
        closeModal({ restoreFocus: false });
        navigate(buildPath('/search', { q }));
      });
      render();
    },
  });
}

/* ------------------------------------------------------------------ Universal Game Launcher */

/* Server regions for the launcher. They are not live servers yet, so no ping or status shows. */
const LAUNCHER_REGIONS = [
  { id: 'eu-west', name: 'Europe West' },
  { id: 'us-east', name: 'US East' },
  { id: 'asia-east', name: 'Asia East' },
];

export function openLauncherModal(gameId) {
  const game = getGame(gameId);
  if (!game) return null;
  let selectedDevice = 'web';
  let selectedRegion = 'region-1';

  const setupHTML = () => `
    <div class="launcher">
      <div class="launcher-hero">
        <span class="launcher-art placeholder-art" aria-hidden="true"></span>
        <div class="launcher-hero-copy">
          <span class="badge badge-new">Game launcher</span>
          <h3>${esc(game.title)}</h3>
        </div>
      </div>
      <div class="inline-note launcher-note">${icon('info')}<div><strong>This game is a preview with no live session.</strong></div></div>
      <div class="launcher-grid">
        <div class="field-group">
          <span class="field-label">Choose a device</span>
          <div class="choice-grid" role="group" aria-label="Choose a device">
            ${Object.keys(DEVICE_META).map((key) => `<button class="choice-btn${key === selectedDevice ? ' is-active' : ''}" type="button" data-launcher-device="${esc(key)}" aria-pressed="${key === selectedDevice}">${icon(DEVICE_META[key].icon)}<span>${esc(DEVICE_META[key].label)}</span></button>`).join('')}
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="launcher-region">Server region</label>
          <select id="launcher-region" class="input">
            ${LAUNCHER_REGIONS.map((r) => `<option value="${esc(r.id)}" ${r.id === selectedRegion ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
          </select>
          <p class="field-hint">${icon('server')} Server regions open when the game servers are connected.</p>
        </div>
      </div>
      <div class="launcher-footnote"><span>${icon('gamepad')} ${esc((DEVICE_META[selectedDevice] || {}).label || '')}</span></div>
      <div class="modal-actions">
        <button class="btn btn-primary btn-lg" type="button" id="launcher-start" data-autofocus>${icon('play')} <span>Start</span></button>
        <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
      </div>
    </div>`;

  const resultHTML = () => {
    const srv = LAUNCHER_REGIONS.find((r) => r.id === selectedRegion) || LAUNCHER_REGIONS[0];
    return `
      <div class="launcher launcher-result">
        <div class="launcher-result-art placeholder-art"><span class="result-check">${icon('check')}</span></div>
        <p class="eyebrow">LAUNCHER PREVIEW READY</p>
        <h3>Play recorded.</h3>
        <p class="launcher-result-copy">This game is a preview with no live session. This play was counted and <strong>${esc(game.title)}</strong> is in My Library and Recently played.</p>
        <dl class="summary-list">
          <div><dt>Selected device</dt><dd>${icon(DEVICE_META[selectedDevice].icon)} ${esc(DEVICE_META[selectedDevice].label)}</dd></div>
          <div><dt>Region</dt><dd>${icon('server')} ${esc(srv ? srv.name : LAUNCHER_REGIONS[0].name)}</dd></div>
          <div><dt>Saved to</dt><dd>${icon('library')} My Library · Recently played</dd></div>
        </dl>
        <div class="modal-actions">
          <a class="btn btn-primary" href="#/continue" data-modal-close>Open Continue Playing ${icon('arrow-right')}</a>
          <button class="btn btn-ghost" type="button" data-modal-close>Back to the page</button>
        </div>
      </div>`;
  };

  const mountSetup = (body, modal) => {
    body.querySelectorAll('[data-launcher-device]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDevice = btn.dataset.launcherDevice;
        body.querySelectorAll('[data-launcher-device]').forEach((other) => {
          const on = other === btn;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', String(on));
        });
      });
    });
    const region = body.querySelector('#launcher-region');
    if (region) region.addEventListener('change', () => { selectedRegion = region.value; });
    const start = body.querySelector('#launcher-start');
    if (start) start.addEventListener('click', () => {
      if (region) selectedRegion = region.value;
      start.disabled = true;
      start.classList.add('is-loading');
      start.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Starting…</span>`;
      body.querySelectorAll('[data-launcher-device], #launcher-region').forEach((el) => { el.disabled = true; });
      window.setTimeout(() => {
        store.update((draft) => {
          /* Keep every saved key: make sure the saved data has its counters before the play is counted. */
          if (!Array.isArray(draft.library)) draft.library = [];
          const existing = draft.library.find((entry) => entry.gameId === game.id);
          if (existing) {
            existing.progress = Math.min(96, Math.max(existing.progress, 8) + 3);
            existing.lastPlayed = new Date().toISOString();
          } else {
            draft.library.unshift({ gameId: game.id, progress: 8, lastPlayed: new Date().toISOString() });
          }
        });
        /* The demo is now "played": put this game first in the Recently played list. */
        addRecent(game.id);
        refresh({ scroll: false, preserveFocus: false });
        if (modal && active === modal) modal.setContent(resultHTML());
      }, 950);
    });
  };

  return openModal({
    eyebrow: 'GAME LAUNCHER', title: `Play ${game.title}`, size: 'lg', className: 'modal-launcher',
    html: setupHTML(),
    onMount: mountSetup,
  });
}

/* ------------------------------------------------------------------ Profile edit */

export function openProfileEditModal() {
  const user = store.state.user;
  const profileName = readProfileName(store.state);
  const favoriteGenre = (store.state.profile && typeof store.state.profile.favoriteGenre === 'string' && GENRE_MAP[store.state.profile.favoriteGenre]) ? store.state.profile.favoriteGenre : '';
  return openModal({
    eyebrow: 'EDIT PROFILE', title: 'Make this profile yours', size: 'md',
    html: `
      <form class="form-stack" id="profile-edit-form" novalidate>
        <div class="form-row">
          <div class="field-group">
            <label class="field-label" for="pe-name">Display name</label>
            <input class="input" id="pe-name" name="displayName" type="text" maxlength="24" value="${esc(profileName)}" required data-autofocus>
          </div>
          <div class="field-group">
            <label class="field-label" for="pe-handle">Handle</label>
            <div class="input-prefix"><span>@</span><input class="input" id="pe-handle" name="handle" type="text" maxlength="18" value="${esc(user.handle)}" required pattern="[a-zA-Z0-9_]{3,18}"></div>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="pe-status">Status line</label>
          <input class="input" id="pe-status" name="status" type="text" maxlength="70" value="${esc(user.status)}" placeholder="What are you up to?">
        </div>
        <div class="field-group">
          <label class="field-label" for="pe-bio">Short bio <span class="field-count">max 160</span></label>
          <textarea class="input" id="pe-bio" name="bio" rows="2" maxlength="160" placeholder="One short line about you.">${esc(user.bio)}</textarea>
        </div>
        <div class="field-group">
          <label class="field-label" for="pe-fav-genre">Favorite genre</label>
          <select class="input" id="pe-fav-genre" name="favoriteGenre">
            <option value=""${favoriteGenre === '' ? ' selected' : ''}>No favorite genre picked</option>
            ${GENRES.map((g) => `<option value="${esc(g.slug)}"${g.slug === favoriteGenre ? ' selected' : ''}>${esc(g.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="pe-country">Region</label>
          <select class="input" id="pe-country" name="country">
            ${['United Kingdom', 'United States', 'Canada', 'Australia', 'Germany', 'France', 'Japan', 'Brazil', 'India', 'Other'].map((c) => `<option ${c === user.country ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
        <p class="form-error" id="pe-error" role="alert" hidden></p>
        <div class="inline-note">${icon('info')}<div>Profile changes are saved in this browser only. A live profile service and moderation checks are not connected yet.</div></div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit">${icon('check')} Save profile</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount: (body) => {
      const form = body.querySelector('#profile-edit-form');
      const errorEl = body.querySelector('#pe-error');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const displayName = String(data.get('displayName') || '').trim();
        const handle = String(data.get('handle') || '').trim().toLowerCase();
        const status = String(data.get('status') || '').trim();
        const bio = String(data.get('bio') || '').replace(/\s+/g, ' ').trim().slice(0, 160);
        const favRaw = String(data.get('favoriteGenre') || '');
        const favGenre = GENRE_MAP[favRaw] ? favRaw : '';
        const country = String(data.get('country') || 'Other');
        const showError = (msg) => { errorEl.textContent = msg; errorEl.hidden = false; };
        if (displayName.length < 2 || displayName.length > 24) return showError('Display name must be 2 to 24 characters.');
        if (!/^[a-z0-9_]{3,18}$/.test(handle)) return showError('Handle must be 3 to 18 letters, numbers or underscores.');
        store.update((draft) => {
          if (!draft.profile || typeof draft.profile !== 'object' || Array.isArray(draft.profile)) draft.profile = {};
          draft.profile.name = displayName;
          draft.user.displayName = displayName;
          draft.user.handle = handle;
          draft.user.status = status || 'Ready for adventure.';
          draft.user.bio = bio;
          draft.user.country = country;
          draft.profile.favoriteGenre = favGenre;
        });
        closeModal({ restoreFocus: false });
        refresh({ scroll: false, preserveFocus: false });
        toast('Profile saved in this browser.');
      });
    },
  });
}

/* ------------------------------------------------------------------ Confirmation */

export function confirmDialog(options = {}) {
  const modal = openModal({
    eyebrow: options.eyebrow || 'PLEASE CONFIRM', title: options.title || 'Are you sure?', size: 'sm',
    html: `
      <div class="confirm-body">
        <span class="confirm-icon${options.danger ? ' is-danger' : ''}">${icon(options.iconName || (options.danger ? 'alert' : 'info'))}</span>
        <p>${options.message || ''}</p>
      </div>
      <div class="modal-actions">
        <button class="btn ${options.danger ? 'btn-danger' : 'btn-primary'}" type="button" id="confirm-yes" data-autofocus>${esc(options.confirmLabel || 'Confirm')}</button>
        <button class="btn btn-ghost" type="button" id="confirm-no">${esc(options.cancelLabel || 'Cancel')}</button>
      </div>`,
    onMount: (body) => {
      body.querySelector('#confirm-no').addEventListener('click', () => closeModal());
      body.querySelector('#confirm-yes').addEventListener('click', () => {
        if (typeof options.onConfirm === 'function') options.onConfirm();
        if (active === modal) closeModal({ restoreFocus: false });
      });
    },
  });
  return modal;
}

/* ------------------------------------------------------------------ Creator: projects */

function nextVersion(version) {
  const parts = String(version || '0.1.0').split('.').map((n) => parseInt(n, 10) || 0);
  return `${parts[0] || 0}.${(parts[1] || 0) + 1}.0`;
}

export function openNewProjectModal(templateId) {
  const initialTemplate = TEMPLATE_MAP[templateId] || TEMPLATES[0];
  return openModal({
    eyebrow: 'FLIPPLAYD STUDIO · DEMO WORKSPACE', title: 'Create a new game', size: 'md',
    html: `
      <form class="form-stack" id="new-project-form" novalidate>
        <div class="inline-note">${icon('info')}<div><strong>The Studio editor is not built yet.</strong> This creates a draft project in your demo workspace so you can organise ideas, try updates and preview publishing flows.</div></div>
        <div class="field-group">
          <label class="field-label" for="np-name">Project name</label>
          <input class="input" id="np-name" name="name" type="text" maxlength="48" value="${esc(initialTemplate.suggestedName)}" required data-autofocus>
        </div>
        <div class="field-group">
          <label class="field-label" for="np-template">Starting template</label>
          <select class="input" id="np-template" name="template">
            ${TEMPLATES.map((tpl) => `<option value="${esc(tpl.id)}" ${tpl.id === initialTemplate.id ? 'selected' : ''}>${esc(tpl.name)} · ${esc(tpl.category)} · ${esc(tpl.difficulty)}</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="np-desc">Short description <span class="field-count">max 220</span></label>
          <textarea class="input" id="np-desc" name="description" rows="3" maxlength="220" placeholder="What is the idea?">${esc(initialTemplate.desc)}</textarea>
        </div>
        <div class="field-group">
          <label class="field-label" for="np-tags">Tags <span class="field-count">comma separated, optional</span></label>
          <input class="input" id="np-tags" name="tags" type="text" maxlength="80" placeholder="${esc(initialTemplate.category)}, co-op">
        </div>
        <p class="form-error" id="np-error" role="alert" hidden></p>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit" id="np-submit">${icon('plus')} <span>Create draft project</span></button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount: (body) => {
      const form = body.querySelector('#new-project-form');
      const errorEl = body.querySelector('#np-error');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const fd = new FormData(form);
        const name = String(fd.get('name') || '').trim();
        const tpl = TEMPLATE_MAP[String(fd.get('template') || '')] || initialTemplate;
        const description = String(fd.get('description') || '').trim() || tpl.desc;
        const tags = String(fd.get('tags') || '').split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 5);
        if (name.length < 3) { errorEl.textContent = 'Give your project a name with at least 3 characters.'; errorEl.hidden = false; return; }
        const submit = body.querySelector('#np-submit');
        submit.disabled = true;
        submit.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Creating draft…</span>`;
        window.setTimeout(() => {
          const id = uid('p');
          const now = new Date().toISOString();
          store.update((draft) => {
            draft.projects.unshift({
              id, title: name, description, template: tpl.id, templateName: tpl.name, status: 'draft',
              createdAt: now, updatedAt: now, version: '0.1.0', colors: tpl.colors, icon: tpl.icon,
              tags: tags.length ? tags : [tpl.category], visibility: 'Private draft', updates: [],
              analytics: { plays: 0, visits: 1, favorites: 0, rating: null, ratingsCount: 0, avgSession: 0, completion: 0, followersGained: 0 },
            });
          });
          closeModal({ restoreFocus: false });
          toast(`Draft “${name}” created in your demo workspace.`);
          navigate('/creator/projects');
        }, 600);
      });
    },
  });
}

export function openOpenProjectModal() {
  const projects = store.state.projects;
  return openModal({
    eyebrow: 'FLIPPLAYD STUDIO', title: 'Open a project', size: 'md',
    html: `
      <div class="inline-note">${icon('info')}<div><strong>Preview entry only.</strong> Projects open here for review. The real Studio editor is still in development.</div></div>
      <div class="project-picker">
        ${projects.map((p) => `
          <button class="project-pick" type="button" data-open-project="${esc(p.id)}">
            <span class="project-tile" style="--tile-a:${esc(p.colors[0])};--tile-b:${esc(p.colors[1])}">${icon(p.icon)}</span>
            <span class="project-pick-copy"><strong>${esc(p.title)}</strong><small>${esc(p.templateName)} · v${esc(p.version)} · Updated ${icon('clock')} ${esc(new Date(p.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}</small></span>
            <span class="status-chip status-${esc(p.status)}">${p.status === 'published' ? 'Published demo' : 'Draft'}</span>
          </button>`).join('') || '<p class="muted">No projects yet.</p>'}
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="button" id="open-new-from-picker" data-autofocus>${icon('plus')} Create new game</button>
        <button class="btn btn-ghost" type="button" data-modal-close>Close</button>
      </div>`,
    onMount: (body, modal) => {
      body.querySelectorAll('[data-open-project]').forEach((btn) => btn.addEventListener('click', () => openEditorUnavailableModal(btn.dataset.openProject)));
      const create = body.querySelector('#open-new-from-picker');
      if (create) create.addEventListener('click', () => openNewProjectModal());
    },
  });
}

export function openEditorUnavailableModal(projectId) {
  const project = projectId ? store.state.projects.find((p) => p.id === projectId) : null;
  return openModal({
    eyebrow: 'FLIPPLAYD STUDIO · IN DEVELOPMENT', title: 'The 3D editor is not available yet', size: 'md',
    html: `
      ${project ? `<div class="editor-project-card"><span class="project-tile" style="--tile-a:${esc(project.colors[0])};--tile-b:${esc(project.colors[1])}">${icon(project.icon)}</span><div><strong>${esc(project.title)}</strong><small>${esc(project.templateName)} · v${esc(project.version)} · ${project.status === 'published' ? 'Published demo' : 'Draft'}</small></div></div>` : ''}
      <p class="info-lead">The Studio entry page, templates, tutorials and project workspace are ready to try. The world editor itself is a separate major development phase, and we will not pretend it exists before it is built.</p>
      <div class="info-section compact">
        <h3>Planned for the editor phase</h3>
        <ul class="check-list">
          <li>3D world building with blocks, terrain and materials.</li>
          <li>Visual logic blocks, checkpoints and round rules.</li>
          <li>Instant playtests and friend invites.</li>
          <li>Publishing review, catalog listing and game updates.</li>
        </ul>
      </div>
      <div class="backend-box"><strong>Required to open a real editor</strong><span>The FlipPlayd Studio engine, cloud project storage, an asset pipeline and a game runtime to preview projects.</span></div>
      <div class="modal-actions">
        <a class="btn btn-primary" href="#/home" data-modal-close data-autofocus>Back to Home ${icon('arrow-right')}</a>
        <button class="btn btn-ghost" type="button" data-modal-close>Close</button>
      </div>`,
  });
}

export function openEditProjectModal(projectId) {
  const project = store.state.projects.find((p) => p.id === projectId);
  if (!project) return null;
  return openModal({
    eyebrow: 'PROJECT DETAILS', title: 'Edit project', size: 'md',
    html: `
      <form class="form-stack" id="edit-project-form" novalidate>
        <div class="field-group">
          <label class="field-label" for="ep-title">Project name</label>
          <input class="input" id="ep-title" name="title" type="text" maxlength="48" value="${esc(project.title)}" required data-autofocus>
        </div>
        <div class="field-group">
          <label class="field-label" for="ep-desc">Description</label>
          <textarea class="input" id="ep-desc" name="description" rows="3" maxlength="260">${esc(project.description)}</textarea>
        </div>
        <div class="field-group">
          <label class="field-label" for="ep-tags">Tags <span class="field-count">comma separated</span></label>
          <input class="input" id="ep-tags" name="tags" type="text" maxlength="90" value="${esc((project.tags || []).join(', '))}">
        </div>
        <p class="form-error" id="ep-error" role="alert" hidden></p>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit">${icon('check')} Save details</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount: (body) => {
      const form = body.querySelector('#edit-project-form');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const fd = new FormData(form);
        const title = String(fd.get('title') || '').trim();
        const description = String(fd.get('description') || '').trim();
        const tags = String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5);
        const err = body.querySelector('#ep-error');
        if (title.length < 3) { err.textContent = 'Project name must be at least 3 characters.'; err.hidden = false; return; }
        store.update((draft) => {
          const p = draft.projects.find((item) => item.id === projectId);
          if (!p) return;
          p.title = title; p.description = description || p.description; p.tags = tags;
          p.updatedAt = new Date().toISOString();
        });
        closeModal({ restoreFocus: false });
        refresh({ scroll: false, preserveFocus: false });
        toast('Project details saved.');
      });
    },
  });
}

export function openPublishModal(projectId) {
  const project = store.state.projects.find((p) => p.id === projectId);
  if (!project) return null;
  if (project.status === 'published') {
    return openModal({
      eyebrow: 'PUBLISHING', title: 'Already published (demo)', size: 'sm',
      html: `<p class="info-lead">“${esc(project.title)}” is already a published demo entry in your local workspace. Publish an update instead, or remember that the live catalog and review pipeline are not connected.</p>
        <div class="modal-actions"><button class="btn btn-primary" type="button" data-autofocus data-modal-close>Close</button></div>`,
    });
  }
  return openModal({
    eyebrow: 'PUBLISHING CHECKLIST · DEMO', title: `Publish “${project.title}”`, size: 'md',
    html: `
      <div class="inline-note">${icon('info')}<div><strong>Demo publishing only.</strong> This changes the project status in your local workspace. It does not upload a game or list it in the public catalog.</div></div>
      <form class="form-stack" id="publish-form" novalidate>
        <div class="field-group">
          <label class="field-label" for="pub-visibility">Visibility in workspace</label>
          <select class="input" id="pub-visibility" name="visibility">
            <option value="Public demo entry" selected>Public demo entry (local preview)</option>
            <option value="Unlisted demo entry">Unlisted demo entry</option>
          </select>
        </div>
        <fieldset class="check-fieldset">
          <legend class="field-label">Before publishing, confirm:</legend>
          <label class="check-line"><input type="checkbox" name="own" required> <span>This project is my own original idea.</span></label>
          <label class="check-line"><input type="checkbox" name="friendly" required> <span>The content is friendly for players of all ages.</span></label>
          <label class="check-line"><input type="checkbox" name="review" required> <span>I understand live publishing needs a moderation review and runtime.</span></label>
        </fieldset>
        <p class="form-error" id="pub-error" role="alert" hidden></p>
        <div class="backend-box"><strong>Live publishing pipeline needed</strong><span>Project upload and storage, automated and human moderation review, catalog listing, version hosting, rollback and creator payouts.</span></div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit" id="pub-submit">${icon('upload')} <span>Publish demo project</span></button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount: (body, modal) => {
      const form = body.querySelector('#publish-form');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const err = body.querySelector('#pub-error');
        const checks = Array.from(form.querySelectorAll('input[type="checkbox"]'));
        if (checks.some((c) => !c.checked)) { err.textContent = 'Please tick all three confirmations before publishing.'; err.hidden = false; return; }
        const visibility = String(new FormData(form).get('visibility') || 'Public demo entry');
        const submit = body.querySelector('#pub-submit');
        submit.disabled = true;
        submit.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Publishing preview…</span>`;
        window.setTimeout(() => {
          store.update((draft) => {
            const p = draft.projects.find((item) => item.id === projectId);
            if (!p) return;
            const now = new Date().toISOString();
            p.status = 'published'; p.publishedAt = now; p.updatedAt = now; p.visibility = visibility;
            if (!p.analytics) p.analytics = { plays: 0, visits: 0, favorites: 0, rating: null, ratingsCount: 0, avgSession: 0, completion: 0, followersGained: 0 };
            else if (!p.analytics.plays) p.analytics.visits = Math.max(1, p.analytics.visits || 1);
          });
          if (active === modal) closeModal({ restoreFocus: false });
          refresh({ scroll: false, preserveFocus: false });
          toast('Published to your demo workspace. Live catalog publishing is not connected yet.');
        }, 900);
      });
    },
  });
}

export function openUpdateModal(projectId) {
  const project = store.state.projects.find((p) => p.id === projectId);
  if (!project) return null;
  const suggested = nextVersion(project.version);
  return openModal({
    eyebrow: 'GAME UPDATE · DEMO', title: `Post an update for ${project.title}`, size: 'md',
    html: `
      <form class="form-stack" id="update-form" novalidate>
        <div class="form-row">
          <div class="field-group">
            <label class="field-label" for="up-version">Version</label>
            <input class="input" id="up-version" name="version" type="text" value="${esc(suggested)}" maxlength="14" required data-autofocus>
          </div>
          <div class="field-group">
            <label class="field-label" for="up-title">Update title</label>
            <input class="input" id="up-title" name="title" type="text" maxlength="48" placeholder="e.g. New skyway route" required>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="up-notes">What changed? <span class="field-count">max 280</span></label>
          <textarea class="input" id="up-notes" name="notes" rows="4" maxlength="280" placeholder="Describe the new content, improvements or fixes." required></textarea>
        </div>
        <p class="form-error" id="up-error" role="alert" hidden></p>
        <div class="inline-note">${icon('info')}<div>Updates are saved to this demo workspace and shown on the project card timeline. Live game patching is not connected.</div></div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit">${icon('megaphone')} Post update</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount: (body) => {
      const form = body.querySelector('#update-form');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const fd = new FormData(form);
        const version = String(fd.get('version') || '').trim();
        const title = String(fd.get('title') || '').trim();
        const notes = String(fd.get('notes') || '').trim();
        const err = body.querySelector('#up-error');
        if (!/^[0-9]+(\.[0-9]+){1,2}$/.test(version)) { err.textContent = 'Use a version like 1.3.0.'; err.hidden = false; return; }
        if (title.length < 3 || notes.length < 8) { err.textContent = 'Add a short title and a few more words about what changed.'; err.hidden = false; return; }
        const now = new Date().toISOString();
        store.update((draft) => {
          const p = draft.projects.find((item) => item.id === projectId);
          if (!p) return;
          p.updates = p.updates || [];
          p.updates.unshift({ version, title, notes, at: now });
          p.version = version; p.updatedAt = now;
        });
        closeModal({ restoreFocus: false });
        refresh({ scroll: false, preserveFocus: false });
        toast(`Update ${version} posted to your demo project.`);
      });
    },
  });
}

/* ------------------------------------------------------------------ Creator: groups, challenges, tutorials, assets, reports, messages */

export function openGroupCreateModal() {
  return openModal({
    eyebrow: 'COMMUNITY GROUPS', title: 'Create a group', size: 'md',
    html: `
      <form class="form-stack" id="group-form" novalidate>
        <div class="field-group">
          <label class="field-label" for="grp-name">Group name</label>
          <input class="input" id="grp-name" name="name" type="text" maxlength="40" placeholder="e.g. Pixel Garden Club" required data-autofocus>
        </div>
        <div class="form-row">
          <div class="field-group">
            <label class="field-label" for="grp-category">Category</label>
            <select class="input" id="grp-category" name="category">
              <option value="Creative">Creative</option>
              <option value="Play">Play</option>
              <option value="Social">Social</option>
              <option value="Discovery">Discovery</option>
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="grp-privacy">Who can join?</label>
            <select class="input" id="grp-privacy" name="privacy">
              <option value="invite" selected>Invite only (recommended)</option>
              <option value="public">Anyone can find and join</option>
            </select>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="grp-desc">Description <span class="field-count">max 200</span></label>
          <textarea class="input" id="grp-desc" name="description" rows="3" maxlength="200" placeholder="What is your group about?" required></textarea>
        </div>
        <p class="form-error" id="grp-error" role="alert" hidden></p>
        <div class="inline-note">${icon('shield')}<div><strong>Safe by default.</strong> New groups start invite-only, and only friends can be invited until you change the setting. Live groups need accounts and moderation.</div></div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit">${icon('plus')} Create group</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount: (body) => {
      const form = body.querySelector('#group-form');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const fd = new FormData(form);
        const name = String(fd.get('name') || '').trim();
        const category = String(fd.get('category') || 'Creative');
        const privacy = String(fd.get('privacy') || 'invite');
        const description = String(fd.get('description') || '').trim();
        const err = body.querySelector('#grp-error');
        if (name.length < 3) { err.textContent = 'Group name must be at least 3 characters.'; err.hidden = false; return; }
        if (description.length < 10) { err.textContent = 'Add a slightly longer description (at least 10 characters).'; err.hidden = false; return; }
        const id = uid('g');
        const now = new Date().toISOString();
        const palette = { Creative: ['#8ef0a8', '#ffb84d'], Play: ['#7c6cff', '#2fd8ff'], Social: ['#ff7a3d', '#ff5fa2'], Discovery: ['#2fd8ff', '#b9ff4b'] }[category] || ['#7c6cff', '#2fd8ff'];
        store.update((draft) => {
          draft.customGroups.unshift({
            id, name, category, categoryLabel: category, handle: name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18) || 'newgroup',
            description, longDescription: description, image: null, colors: palette, accent: palette[0], members: 1, ownerId: 'me',
            privacy, createdAt: now, eventIds: [], custom: true,
            rules: ['Be kind and welcoming.', 'Keep posts friendly for all ages.', 'No spam or personal information.'],
          });
          draft.groupsJoined.push(id);
          draft.groupPosts[id] = [{ id: uid('gp'), authorId: 'me', text: `Welcome to ${name}! This is our first post.`, at: now, likes: 0 }];
        });
        closeModal({ restoreFocus: false });
        toast(`“${name}” created. You are the group owner.`);
        navigate(`/group/${id}`);
      });
    },
  });
}

export function openChallengeModal(challengeId) {
  const ch = CHALLENGE_MAP[challengeId];
  if (!ch) return null;
  const host = getCreator(ch.hostId, store.state);
  return openModal({
    eyebrow: `${ch.status === 'active' ? 'ACTIVE CHALLENGE' : 'PAST CHALLENGE'} · ${esc(ch.type).toUpperCase()}`, title: ch.title, size: 'md',
    html: `
      <div class="challenge-modal-banner" style="--ch-a:${esc(ch.colors[0])};--ch-b:${esc(ch.colors[1])}">
        <span class="challenge-modal-icon">${icon(ch.icon)}</span>
        <div><small>${esc(ch.dates)}</small><strong>${esc(ch.theme)}</strong></div>
      </div>
      <p class="info-lead">${esc(ch.summary)}</p>
      <div class="info-section compact"><h3>The prompt</h3><p>${esc(ch.prompt)}</p></div>
      <div class="info-section compact"><h3>Rules</h3><ul class="plain-list">${ch.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>
      <div class="info-section compact"><h3>How entries are judged</h3><div class="chip-row">${ch.judging.map((j) => `<span class="chip chip-static">${esc(j)}</span>`).join('')}</div></div>
      <dl class="summary-list">
        <div><dt>Host</dt><dd>${avatarHTML(host, 'xs')} ${esc(host ? host.name : 'FlipPlayd')}</dd></div>
        <div><dt>Prize (demo)</dt><dd>${icon('trophy')} ${esc(ch.prize)}</dd></div>
        <div><dt>Entries (demo)</dt><dd>${icon('users')} ${fmtInt(ch.entries)} entries</dd></div>
        ${ch.winner ? `<div><dt>Winner</dt><dd>${icon('crown')} ${esc(ch.winner)}</dd></div>` : ''}
      </dl>
      <div class="modal-actions">
        <a class="btn btn-primary" href="#/creator/challenges" data-modal-close data-autofocus>Open Creator Challenges ${icon('arrow-right')}</a>
        <button class="btn btn-ghost" type="button" data-modal-close>Close</button>
      </div>`,
  });
}

export function openTutorialModal(tutorialId) {
  const tut = TUTORIAL_MAP[tutorialId];
  if (!tut) return null;
  const render = (modal) => {
    const done = store.state.tutorialsDone.includes(tutorialId);
    modal.setContent(`
      <div class="tutorial-modal-head" style="--ch-a:${esc(tut.colors[0])};--ch-b:${esc(tut.colors[1])}">
        <span class="challenge-modal-icon">${icon(tut.icon)}</span>
        <div><small>${esc(tut.category)} · ${esc(tut.level)} · ${tut.minutes} min read</small><strong>${esc(tut.title)}</strong></div>
      </div>
      <p class="info-lead">${esc(tut.desc)}</p>
      <div class="info-section compact">
        <h3>Preview lessons (${tut.lessons.length})</h3>
        <ol class="lesson-list">${tut.lessons.map((lesson, i) => `<li><span>${i + 1}</span>${esc(lesson)}</li>`).join('')}</ol>
      </div>
      <div class="inline-note">${icon('info')}<div><strong>Reading preview.</strong> Hands-on editor exercises arrive with FlipPlayd Studio. Marking this tutorial complete saves progress in this browser.</div></div>
      <div class="modal-actions">
        <button class="btn ${done ? 'btn-ghost' : 'btn-primary'}" type="button" id="tutorial-toggle" data-autofocus>${icon(done ? 'refresh' : 'check')} ${done ? 'Mark as not complete' : 'Mark tutorial complete'}</button>
        <button class="btn btn-ghost" type="button" data-modal-close>Close</button>
      </div>`, (body) => {
      const btn = body.querySelector('#tutorial-toggle');
      btn.addEventListener('click', () => {
        store.update((draft) => {
          if (draft.tutorialsDone.includes(tutorialId)) draft.tutorialsDone = draft.tutorialsDone.filter((id) => id !== tutorialId);
          else draft.tutorialsDone.push(tutorialId);
        });
        refresh({ scroll: false, preserveFocus: false });
        toast(done ? 'Tutorial marked as not complete.' : 'Tutorial completed. Saved in this browser.');
        render(modal);
      });
    });
  };
  return openModal({
    eyebrow: 'STUDIO TUTORIAL · PREVIEW', title: tut.title, size: 'md',
    onMount: (body, modal) => render(modal),
  });
}

export function openAssetListingModal() {
  return openModal({
    eyebrow: 'ASSET MARKETPLACE · DEMO LISTING', title: 'List a creator asset', size: 'md',
    html: `
      <form class="form-stack" id="asset-listing-form" novalidate>
        <div class="inline-note">${icon('info')}<div><strong>Draft listing only.</strong> Your listing is stored in this browser. Uploading files, moderation review and creator payouts require the creator backend.</div></div>
        <div class="field-group">
          <label class="field-label" for="al-name">Asset name</label>
          <input class="input" id="al-name" name="name" type="text" maxlength="48" placeholder="e.g. Cosy Window Pack" required data-autofocus>
        </div>
        <div class="form-row">
          <div class="field-group">
            <label class="field-label" for="al-category">Category</label>
            <select class="input" id="al-category" name="category">
              ${['Models', 'Nature', 'Structures', 'Props', 'Materials', 'Audio', 'Logic'].map((c) => `<option>${esc(c)}</option>`).join('')}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="al-price">Price in Flip Coins (0 = free)</label>
            <input class="input" id="al-price" name="price" type="number" min="0" max="2000" step="10" value="0">
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="al-desc">Description <span class="field-count">max 180</span></label>
          <textarea class="input" id="al-desc" name="description" rows="3" maxlength="180" placeholder="What is included and what does it help creators build?" required></textarea>
        </div>
        <p class="form-error" id="al-error" role="alert" hidden></p>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit">${icon('upload')} Save draft listing</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount: (body) => {
      const form = body.querySelector('#asset-listing-form');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const fd = new FormData(form);
        const name = String(fd.get('name') || '').trim();
        const category = String(fd.get('category') || 'Props');
        const price = Math.max(0, Math.min(2000, parseInt(fd.get('price'), 10) || 0));
        const description = String(fd.get('description') || '').trim();
        const err = body.querySelector('#al-error');
        if (name.length < 3 || description.length < 10) { err.textContent = 'Add an asset name and a description of at least 10 characters.'; err.hidden = false; return; }
        store.update((draft) => {
          draft.assetListings.unshift({ id: uid('listing'), name, category, price, description, status: 'Draft (demo)', createdAt: new Date().toISOString() });
        });
        closeModal({ restoreFocus: false });
        refresh({ scroll: false, preserveFocus: false });
        toast('Draft listing saved locally. Live uploads and payouts are not connected.');
      });
    },
  });
}

export function openGameProblemModal(game) {
  if (!game || !game.id) return null;
  const types = [
    { value: 'does-not-load', label: 'The game does not load or start' },
    { value: 'broken-feature', label: 'Something in the game is broken' },
    { value: 'wrong-info', label: 'The page has wrong information' },
    { value: 'unsafe-content', label: 'Something is not safe or not kind' },
    { value: 'other', label: 'Something else' },
  ];
  const MAX = 200;
  return openModal({
    eyebrow: 'REPORT A PROBLEM', title: `Report a problem with ${esc(game.title)}`, size: 'sm', className: 'gp-modal',
    html: `
      <form class="gp-form" data-gp-form novalidate>
        <p class="gp-lead">${icon('info')} <span>Tell us what is wrong. Your report is saved in this browser only and is not sent to anyone.</span></p>
        <div class="gp-field">
          <label class="field-label" for="gp-type">What is wrong?</label>
          <select class="input input-select" id="gp-type" name="type">
            ${types.map((t) => `<option value="${esc(t.value)}">${esc(t.label)}</option>`).join('')}
          </select>
        </div>
        <div class="gp-field">
          <label class="field-label" for="gp-text">More details <small>(optional)</small></label>
          <textarea class="input gp-textarea" id="gp-text" name="details" rows="3" maxlength="${MAX}" placeholder="For example: the Play button does nothing."></textarea>
        </div>
        <p class="gp-err" data-gp-error role="alert" hidden></p>
        <p class="gp-thanks" data-gp-thanks role="status" aria-live="polite" hidden></p>
        <div class="modal-actions gp-actions" data-gp-actions>
          <button class="btn btn-primary" type="submit">${icon('flag')} Send report</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount(body) {
      const form = body.querySelector('[data-gp-form]');
      const typeSel = body.querySelector('#gp-type');
      const textArea = body.querySelector('#gp-text');
      const err = body.querySelector('[data-gp-error]');
      const thanks = body.querySelector('[data-gp-thanks]');
      const actions = body.querySelector('[data-gp-actions]');
      if (!form) return;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const type = types.some((t) => t.value === (typeSel ? typeSel.value : '')) ? typeSel.value : 'other';
        const details = String(textArea ? textArea.value : '').replace(/\s+/g, ' ').trim().slice(0, MAX);
        const record = {
          id: uid('gp'), kind: 'game-problem', gameId: game.id, gameTitle: game.title, type,
          label: (types.find((t) => t.value === type) || {}).label || type,
          details, context: `game: ${game.title}`, at: new Date().toISOString(),
        };
        try { store.update((draft) => { if (!Array.isArray(draft.reports)) draft.reports = []; draft.reports.push(record); }); } catch (e) { /* storage full */ }
        let ok = false;
        try { const savedNow = JSON.parse(window.localStorage.getItem('flipplayd:site:v1') || 'null'); ok = Boolean(savedNow && Array.isArray(savedNow.reports) && savedNow.reports.some((r) => r.id === record.id)); } catch (e) { ok = false; }
        if (!ok) { if (err) { err.textContent = 'The report could not be saved in this browser.'; err.hidden = false; } return; }
        if (err) err.hidden = true;
        form.querySelectorAll('select, textarea, button[type="submit"]').forEach((el) => { el.disabled = true; });
        if (actions) actions.hidden = true;
        if (thanks) {
          thanks.innerHTML = `${icon('check')} <span><strong>Thank you!</strong> Your report is saved on this device. The FlipPlayd team will look into it.</span>`;
          thanks.hidden = false;
        }
        const closeBtn = body.querySelector('.modal-close');
        if (closeBtn) try { closeBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      });
    },
  });
}

export function openReportModal(context = 'this page') {
  return openModal({
    eyebrow: 'SAFETY TOOLS', title: 'Report a concern', size: 'sm',
    html: `
      <form class="form-stack" id="report-form" novalidate>
        <p class="form-intro">Reporting: <strong>${esc(context)}</strong>. In this preview, reports stay in your browser and are not sent to moderators.</p>
        <div class="field-group">
          <label class="field-label" for="rep-reason">What happened?</label>
          <select class="input" id="rep-reason" name="reason" data-autofocus>
            <option>Bullying or harassment</option>
            <option>Scam or spam</option>
            <option>Inappropriate content</option>
            <option>Breaking community rules</option>
            <option>Something else</option>
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="rep-details">Details <span class="field-count">optional</span></label>
          <textarea class="input" id="rep-details" name="details" rows="3" maxlength="300" placeholder="Tell us what happened."></textarea>
        </div>
        <p class="form-error" id="rep-error" role="alert" hidden></p>
        <div class="inline-note">${icon('alert')}<div>If someone is in immediate danger, contact local emergency services or a trusted adult. This demo cannot alert anyone.</div></div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="submit">${icon('flag')} Save demo report</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount: (body) => {
      const form = body.querySelector('#report-form');
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const fd = new FormData(form);
        const reason = String(fd.get('reason') || 'Something else');
        const details = String(fd.get('details') || '').trim().slice(0, 300);
        store.update((draft) => {
          draft.reports = draft.reports || [];
          draft.reports.push({ id: uid('rep'), reason, details, context, at: new Date().toISOString() });
        });
        closeModal({ restoreFocus: false });
        toast('Report saved as a demo note in this browser. Nothing was sent to moderators.', { type: 'info', icon: 'flag' });
      });
    },
  });
}

export function openNewMessageModal() {
  const state = store.state;
  const friends = state.friends.map((id) => getPerson(id, state));
  return openModal({
    eyebrow: 'MESSAGES', title: 'Start a new conversation', size: 'sm',
    html: `
      <div class="inline-note">${icon('info')}<div>You can message accepted friends. Chats in this preview are stored in this browser only.</div></div>
      <div class="people-picker">
        ${friends.map((f) => `<a class="pick-row" href="#/messages/${esc(f.id)}" data-modal-close>${avatarHTML(f, 'sm', { status: true })}<span><strong>${esc(f.name)}</strong><small>${esc(f.online ? 'Online' : f.lastSeen)}</small></span>${icon('chevron-right')}</a>`).join('') || '<p class="muted">Add a friend first to start a conversation.</p>'}
      </div>
      <div class="modal-actions"><button class="btn btn-ghost" type="button" data-autofocus data-modal-close>Close</button></div>`,
  });
}

export function openCopyFallback(text) {
  return openModal({
    eyebrow: 'COPY LINK', title: 'Copy this link', size: 'sm',
    html: `
      <p class="info-lead">Your browser blocked automatic copying. Select the link below and copy it manually.</p>
      <div class="field-group"><label class="field-label" for="copy-value">Link</label><input class="input" id="copy-value" type="text" readonly value="${esc(text)}" data-autofocus></div>
      <div class="modal-actions"><button class="btn btn-primary" type="button" data-modal-close>Done</button></div>`,
  });
}
