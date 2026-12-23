// FlipPlayd — home page behaviour for Mr.Doge's replica layout.
// Search filters the three replica rows as you type and the X clears it. The
// hamburger opens the sidebar drawer under 1100px. "+8" and the friends summary
// open replica dialogs built from the templates in the view. Popular and Events
// scroll to their sections. The three game rows use the real game data at once; a short
// skeleton shimmer runs first, then the full cards take their place.

import { icon } from '../ui.js';

/* Short hold for the skeleton state, so the moving shimmer is seen before the full cards. */
const LOAD_MS = 450;

export function initHome(root, options = {}) {
  const scope = root && root.matches && root.matches('[data-nh]') ? root : (root && root.querySelector ? root.querySelector('[data-nh]') : null);
  if (!scope) return null;
  const realGrids = options && options.realGrids ? options.realGrids : null;

  const cleanups = [];
  const on = (el, type, fn, opts) => {
    if (!el) return;
    el.addEventListener(type, fn, opts);
    cleanups.push(() => el.removeEventListener(type, fn, opts));
  };
  const reduceMotion = () => document.documentElement.classList.contains('reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Search: filter cards as you type, X clears ---------------- */
  const input = scope.querySelector('[data-fp-search]');
  const clear = scope.querySelector('[data-fp-clear]');
  const noResults = scope.querySelector('[data-fp-no-results]');
  let cardsReady = false;
  const applyFilter = () => {
    if (!input) return;
    const raw = input.value.trim();
    const q = raw.toLowerCase();
    if (clear) clear.hidden = !raw;
    /* While the skeleton cards show, the real cards are not in the page yet. */
    if (!cardsReady) {
      if (noResults) noResults.hidden = true;
      return;
    }
    const cards = Array.from(scope.querySelectorAll('.content-section .game-card[data-game-card]'));
    let shown = 0;
    cards.forEach((card) => {
      const hay = card.dataset.search || `${card.textContent || ''}`.toLowerCase();
      const match = !q || hay.includes(q);
      card.hidden = !match;
      if (match) shown += 1;
    });
    if (noResults) {
      noResults.hidden = !(q && shown === 0);
      if (q && shown === 0) noResults.textContent = `No games match “${raw}”. Try another search.`;
    }
  };
  if (input) {
    on(input, 'input', applyFilter);
    on(input, 'keydown', (event) => {
      if (event.key === 'Escape' && input.value) { event.preventDefault(); input.value = ''; applyFilter(); }
    });
  }
  if (clear) {
    on(clear, 'click', () => {
      if (!input) return;
      input.value = '';
      applyFilter();
      input.focus();
    });
  }

  /* ---------------- Game rows: real game data, with a short skeleton state first ---------------- */
  const grids = Array.from(scope.querySelectorAll('[data-fp-grid]'));
  const loadingStatus = scope.querySelector('[data-fp-loading-status]');
  let loadTimer = null;
  const finishLoading = () => {
    loadTimer = null;
    if (cardsReady) return;
    grids.forEach((grid) => {
      const key = grid.dataset.fpGrid;
      const html = realGrids && typeof realGrids[key] === 'string' ? realGrids[key] : '';
      if (html) grid.innerHTML = html;
      grid.setAttribute('aria-busy', 'false');
    });
    cardsReady = true;
    if (loadingStatus) loadingStatus.textContent = '';
    /* A search word typed during loading is used on the real cards now. */
    applyFilter();
  };
  if (grids.length && realGrids) {
    loadTimer = window.setTimeout(finishLoading, LOAD_MS);
  } else {
    finishLoading();
  }
  applyFilter();

  /* ---------------- Sidebar drawer (under 1100px) ---------------- */
  const menuBtn = scope.querySelector('[data-fp-menu]');
  const sidebar = scope.querySelector('.sidebar');
  const setMenu = (open) => {
    if (!menuBtn || !sidebar) return;
    sidebar.classList.toggle('sidebar-open', open);
    scope.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Toggle navigation');
  };
  if (menuBtn && sidebar) {
    on(menuBtn, 'click', () => setMenu(!sidebar.classList.contains('sidebar-open')));
    on(document, 'click', (event) => {
      if (!sidebar.classList.contains('sidebar-open')) return;
      const t = event.target;
      if (t && t.closest && t.closest('.sidebar, [data-fp-menu]')) return;
      setMenu(false);
    });
  }
  if (sidebar) {
    on(sidebar, 'click', (event) => {
      const target = event.target && event.target.closest ? event.target.closest('a, button') : null;
      if (target) setMenu(false);
    });
  }
  on(document, 'keydown', (event) => {
    if (event.key === 'Escape' && sidebar && sidebar.classList.contains('sidebar-open')) setMenu(false);
  });

  /* ---------------- Scroll links (Popular, Events) + Home-to-top ---------------- */
  on(scope, 'click', (event) => {
    const t = event.target;
    if (!t || !t.closest) return;
    const scrollBtn = t.closest('[data-fp-scroll]');
    if (scrollBtn) {
      event.preventDefault();
      const target = document.getElementById(scrollBtn.dataset.fpScroll);
      if (target) target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    const homeLink = t.closest('a[href="#/home"]');
    if (homeLink && window.location.hash === '#/home') {
      event.preventDefault();
      setMenu(false);
      window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
  });

  /* ---------------- Dialogs (More friends, Friends online) ---------------- */
  const modalRoot = scope.querySelector('[data-fp-modal-root]');
  let dialogWrap = null;
  let dialogOpener = null;
  const onDialogKey = (event) => {
    if (event.key === 'Escape' && dialogWrap) { event.preventDefault(); closeDialog(); }
  };
  function closeDialog() {
    if (!dialogWrap) return;
    dialogWrap.remove();
    dialogWrap = null;
    document.removeEventListener('keydown', onDialogKey);
    if (dialogOpener && dialogOpener.isConnected && typeof dialogOpener.focus === 'function') dialogOpener.focus({ preventScroll: true });
    dialogOpener = null;
  }
  function openDialog(key, opener) {
    if (!modalRoot) return;
    const tpl = scope.querySelector(`template[data-fp-tpl="${CSS.escape(key)}"]`);
    if (!tpl) return;
    closeDialog();
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML = `<section class="dialog" role="dialog" aria-modal="true" aria-labelledby="fp-dialog-title"><button class="dialog-close" type="button" data-fp-dialog-close aria-label="Close dialog">${icon('x')}</button>${tpl.innerHTML}</section>`;
    modalRoot.appendChild(wrap);
    dialogWrap = wrap;
    dialogOpener = opener || null;
    wrap.addEventListener('mousedown', (event) => { if (event.target === wrap) closeDialog(); });
    wrap.addEventListener('click', (event) => {
      const closeBtn = event.target && event.target.closest ? event.target.closest('[data-fp-dialog-close]') : null;
      if (closeBtn) closeDialog();
    });
    document.addEventListener('keydown', onDialogKey);
    const focusTarget = wrap.querySelector('.dialog-primary') || wrap.querySelector('.dialog-close');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }
  on(scope, 'click', (event) => {
    const t = event.target;
    if (!t || !t.closest) return;
    const trigger = t.closest('[data-fp-dialog]');
    if (trigger) openDialog(trigger.dataset.fpDialog, trigger);
  });

  return () => {
    if (loadTimer) { window.clearTimeout(loadTimer); loadTimer = null; }
    closeDialog();
    cleanups.forEach((fn) => { try { fn(); } catch (err) { /* ignore */ } });
    cleanups.length = 0;
  };
}
