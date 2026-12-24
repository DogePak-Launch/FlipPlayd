// FlipPlayd — command palette. Ctrl+K (or Cmd+K) and the top-bar search button open
// a keyboard-friendly overlay: pages first, then games, filtered as you type.
// Enter opens the first result, Escape closes, arrow keys move the highlight.

import { icon, esc } from '../ui.js';
import { GAMES } from '../data/games.js';
import { closeModal, openModal } from '../modals.js';
import { navigate } from '../router.js';

const PAGES = [
  { label: 'Home', hint: 'Your FlipPlayd dashboard', href: '#/home', iconName: 'home', keys: 'home dashboard start' },
  { label: 'Discover', hint: 'Find something unforgettable', href: '#/discover', iconName: 'compass', keys: 'discover explore games search' },
  { label: 'Categories', hint: 'Browse games by category', href: '#/categories', iconName: 'grid', keys: 'categories genres' },
  { label: 'Collections', hint: 'Playlists for whole worlds', href: '#/collections', iconName: 'layers', keys: 'collections lists' },
  { label: 'Play Later', hint: 'Games you saved for later', href: '#/play-later', iconName: 'bookmark', keys: 'play later wishlist saved' },
  { label: 'Playtime', hint: 'Your playtime stats', href: '#/playtime', iconName: 'clock', keys: 'playtime stats time minutes' },
  { label: 'Achievements', hint: 'Badges you have earned', href: '#/achievements', iconName: 'trophy', keys: 'achievements badges trophies' },
  { label: 'Settings', hint: 'Theme, text size, motion and data', href: '#/settings', iconName: 'sliders', keys: 'settings preferences options' },
  { label: 'Help', hint: 'Answers and support', href: '#/help', iconName: 'info', keys: 'help faq support' },
];

let openPalette = null;

function resultsFor(query) {
  const q = String(query || '').trim().toLowerCase();
  const words = q ? q.split(/\s+/).filter(Boolean) : [];
  const pageHits = PAGES.filter((p) => !words.length || words.every((w) => `${p.label} ${p.keys}`.toLowerCase().includes(w)))
    .map((p) => ({ type: 'page', label: p.label, hint: p.hint, href: p.href, iconName: p.iconName, hay: `${p.label} ${p.keys}`.toLowerCase() }));
  const gameHits = GAMES.map((g) => ({ type: 'game', label: g.title, hint: g.tagline || g.genre, href: `#/game/${g.id}`, image: g.image, hay: `${g.title} ${g.genre} ${(g.tags || []).join(' ')}`.toLowerCase() }))
    .filter((g) => words.every((w) => g.hay.includes(w)))
    .sort((a, b) => {
      const at = a.label.toLowerCase().startsWith(q) ? 0 : 1;
      const bt = b.label.toLowerCase().startsWith(q) ? 0 : 1;
      return at - bt || a.label.localeCompare(b.label);
    });
  return [...pageHits, ...gameHits];
}

function rowHTML(item, index) {
  const thumb = item.type === 'game'
    ? `<img class="cp-thumb" src="${esc(item.image)}" alt="" loading="lazy" decoding="async">`
    : `<span class="cp-ico">${icon(item.iconName)}</span>`;
  return `<li role="option" id="cp-opt-${index}" class="cp-row${index === 0 ? ' is-active' : ''}" data-cp-row data-cp-href="${esc(item.href)}" aria-selected="${index === 0 ? 'true' : 'false'}">
    ${thumb}
    <span class="cp-copy"><strong>${esc(item.label)}</strong><small>${esc(item.hint || '')}</small></span>
    <span class="cp-type">${item.type === 'game' ? 'Game' : 'Page'}</span>
  </li>`;
}

export function openCommandPalette(initialQuery = '') {
  if (openPalette) return openPalette;
  const state = { items: [], active: 0 };

  const modal = openModal({
    eyebrow: 'SEARCH &amp; GO',
    title: 'Where to next?',
    size: 'md',
    className: 'cp-modal',
    html: `
      <div class="cp-search">
        <span class="cp-search-ico" aria-hidden="true">${icon('search')}</span>
        <input class="cp-input" id="cp-input" type="text" placeholder="Search pages and games…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="true" aria-controls="cp-list" aria-autocomplete="list" aria-label="Search pages and games">
        <button class="cp-clear" type="button" data-cp-clear aria-label="Clear search" hidden>${icon('close')}</button>
      </div>
      <ul class="cp-list" id="cp-list" role="listbox" aria-label="Results"></ul>
      <p class="cp-empty" data-cp-empty hidden></p>
      <div class="cp-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>`,
    onClose: () => { openPalette = null; },
  });
  if (!modal) return null;
  openPalette = modal;

  const body = modal.body;
  const input = body.querySelector('#cp-input');
  const list = body.querySelector('#cp-list');
  const empty = body.querySelector('[data-cp-empty]');
  const clearBtn = body.querySelector('[data-cp-clear]');

  const go = (href) => {
    if (openPalette) closeModal({ restoreFocus: false });
    if (href) navigate(href.replace(/^#/, ''));
  };

  const paintActive = () => {
    Array.from(list.children).forEach((row, i) => {
      const on = i === state.active;
      row.classList.toggle('is-active', on);
      row.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) {
        const top = row.offsetTop;
        const bottom = top + row.offsetHeight;
        if (top < list.scrollTop) list.scrollTop = top - 4;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 4;
        if (input) input.setAttribute('aria-activedescendant', row.id);
      }
    });
  };

  const render = () => {
    const q = input.value;
    state.items = resultsFor(q);
    if (state.active >= state.items.length) state.active = 0;
    if (state.active < 0) state.active = state.items.length ? 0 : -1;
    if (clearBtn) clearBtn.hidden = !q;
    if (!state.items.length) {
      list.innerHTML = '';
      empty.hidden = false;
      empty.textContent = `No pages or games match “${q.trim()}”. Try another word.`;
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    empty.hidden = true;
    input.setAttribute('aria-expanded', 'true');
    let html = '';
    let lastType = '';
    state.items.forEach((item, i) => {
      if (item.type !== lastType) {
        html += `<li class="cp-group" role="presentation">${item.type === 'page' ? 'Pages' : 'Games'}</li>`;
        lastType = item.type;
      }
      html += rowHTML(item, i);
    });
    list.innerHTML = html;
    /* Recompute row ids after headers shift the order. */
    Array.from(list.querySelectorAll('[data-cp-row]')).forEach((row, i) => {
      row.id = `cp-opt-${i}`;
    });
    paintActive();
  };

  const move = (step) => {
    if (!state.items.length) return;
    state.active = (state.active + step + state.items.length) % state.items.length;
    paintActive();
    const row = list.querySelectorAll('[data-cp-row]')[state.active];
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
  };

  const onKey = (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); move(-1); }
    else if (event.key === 'Enter') {
      event.preventDefault();
      const item = state.items[state.active] || state.items[0];
      if (item) go(item.href);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeModal();
    }
  };

  input.addEventListener('input', () => { state.active = 0; render(); });
  input.addEventListener('keydown', onKey);
  clearBtn.addEventListener('click', () => { input.value = ''; state.active = 0; render(); input.focus({ preventScroll: true }); });
  list.addEventListener('mousemove', (event) => {
    const row = event.target.closest && event.target.closest('[data-cp-row]');
    if (!row) return;
    const rows = Array.from(list.querySelectorAll('[data-cp-row]'));
    const index = rows.indexOf(row);
    if (index >= 0 && index !== state.active) { state.active = index; paintActive(); }
  });
  list.addEventListener('click', (event) => {
    const row = event.target.closest && event.target.closest('[data-cp-row]');
    if (row) go(row.dataset.cpHref);
  });

  input.value = initialQuery || '';
  state.active = 0;
  render();
  modal.focusInput = () => { try { input.focus({ preventScroll: true }); input.select(); } catch (err) { /* ignore */ } };
  /* openModal moves focus to the first field on the next frame; keep focus in the palette input. */
  const focusNow = () => { if (document.body.contains(input) && document.activeElement !== input) { try { input.focus({ preventScroll: true }); } catch (err) { /* ignore */ } } };
  window.setTimeout(focusNow, 0);
  window.setTimeout(focusNow, 40);
  window.setTimeout(focusNow, 120);
  return modal;
}

/* Global keyboard shortcut: Ctrl+K or Cmd+K toggles the palette. */
export function initCommandPaletteShortcut() {
  document.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (String(event.key || '').toLowerCase() !== 'k') return;
    event.preventDefault();
    if (openPalette) { closeModal(); return; }
    const opened = openCommandPalette();
    if (opened && opened.focusInput) opened.focusInput();
  });
}
