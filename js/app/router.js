// FlipPlayd — small hash router with view lifecycle hooks.

import { store } from './store.js';

let routes = [];
let notFound = null;
let outlet = null;
let hooks = {};
let current = null;
let cleanup = null;
/* The pages visited in this tab, oldest first, so the Backspace shortcut can step back. */
let navTrail = [];

function splitPath(path) {
  const clean = String(path || '/').replace(/^#/, '').split('?')[0] || '/';
  const normalized = clean.startsWith('/') ? clean : '/' + clean;
  const trimmed = normalized.length > 1 ? normalized.replace(/\/+$/, '') : normalized;
  return trimmed.split('/').filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch (err) { return part; }
  });
}

export function parseHash(hash = window.location.hash) {
  const raw = String(hash || '').replace(/^#/, '') || '/home';
  const qIndex = raw.indexOf('?');
  const pathPart = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
  const queryPart = qIndex >= 0 ? raw.slice(qIndex + 1) : '';
  const segments = splitPath(pathPart);
  const query = {};
  new URLSearchParams(queryPart).forEach((value, key) => { query[key] = value; });
  return { path: '/' + segments.join('/'), segments, query, raw };
}

function match(segments) {
  for (const route of routes) {
    const routeSegs = splitPath(route.path);
    if (routeSegs.length !== segments.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < routeSegs.length; i += 1) {
      const part = routeSegs[i];
      if (part.startsWith(':')) params[part.slice(1)] = segments[i];
      else if (part !== segments[i]) { ok = false; break; }
    }
    if (ok) return { route, params };
  }
  return null;
}

export function buildPath(path, query = {}) {
  const qs = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') qs.set(key, value);
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return `${path}${suffix}`;
}

export function navigate(to, options = {}) {
  const clean = String(to || '/home').replace(/^#/, '');
  const target = clean.startsWith('/') ? clean : '/' + clean;
  try { window.history.replaceState({ ...(window.history.state || {}), flNavIdx: navTrail.length }, ''); } catch (err) { /* ignore */ }
  if (!navTrail.length) navTrail = [window.location.hash || '#/home'];
  navTrail = [...navTrail.slice(0, navTrail.length), `#${target}`];
  /* replace: the address changes at once and the page is drawn for that address. The address bar
     can still show the old hash in this tick, so the router is told which address to draw. */
  if (options.replace) {
    const from = window.location.hash;
    window.history.replaceState(null, '', `#${target}`);
    return renderCurrent({ scroll: options.scroll !== false, focus: false, hash: `#${target}`, fromHash: from });
  }
  if (window.location.hash === `#${target}`) {
    return renderCurrent({ scroll: options.scroll !== false, focus: false });
  }
  window.location.hash = `#${target}`;
}

export function getCurrent() {
  return current;
}

/* True when this tab has an earlier page to go back to after the Backspace key. */
export function canGoBack() {
  const idx = window.history.state && window.history.state.flNavIdx;
  return Number.isFinite(idx) ? idx > 0 : navTrail.length > 1;
}

export function refresh(options = {}) {
  return renderCurrent({ scroll: options.scroll === true, focus: false, preserveFocus: options.preserveFocus !== false });
}

function fromPath(hash) {
  const raw = String(hash || '').replace(/^#/, '').split('?')[0] || '/home';
  return `#${raw.startsWith('/') ? raw : `/${raw}`}`;
}

async function renderCurrent(options = {}) {
  if (!outlet) return;
  const parsed = parseHash(options.hash != null ? options.hash : window.location.hash);
  const matched = match(parsed.segments);
  if (matched && matched.route.redirect) {
    navigate(matched.route.redirect, { replace: true });
    return;
  }

  const activeBefore = document.activeElement;
  const focusKey = options.preserveFocus && activeBefore && (activeBefore.dataset.focusKey || activeBefore.id) || null;
  const savedScroll = window.scrollY;
  /* Same view again (the bell on Notifications, an in-page scroll link): keep the scroll position. */
  const sameViewHash = Boolean(current && `#${current.path}` === String(options.hash != null ? options.hash : window.location.hash).split('?')[0]);

  if (typeof cleanup === 'function') {
    try { cleanup(); } catch (err) { /* ignore cleanup errors */ }
    cleanup = null;
  }
  if (hooks.beforeRender) hooks.beforeRender();

  const resolved = matched
    ? { route: matched.route, params: matched.params, path: parsed.path, query: parsed.query, segments: parsed.segments }
    : { route: { path: '*', name: 'not-found', title: 'Page not found' }, params: {}, path: parsed.path, query: parsed.query, segments: parsed.segments };

  const view = matched ? resolved.route.view : notFound;
  const ctx = {
    params: resolved.params, query: resolved.query, path: resolved.path, segments: resolved.segments,
    route: resolved.route, navigate, refresh, state: store.state, matched: Boolean(matched),
  };

  let result;
  try {
    result = await view(ctx);
  } catch (err) {

    console.error('FlipPlayd view error:', err);
    result = {
      title: 'Something went wrong',
      html: `
        <div class="page page--narrow">
          <div class="empty-state empty-state--error">
            <span class="empty-icon">${'<svg class="icon" aria-hidden="true"><use href="#i-alert"/></svg>'}</span>
            <p class="eyebrow">ERROR STATE</p>
            <h1>This page hit a snag.</h1>
            <p>FlipPlayd could not draw this view. Your saved demo data is safe in this browser. Try again or head back home.</p>
            <div class="empty-actions">
              <button class="btn btn-primary" type="button" onclick="window.location.reload()">Reload page</button>
              <a class="btn btn-ghost" href="#/home">Back to Home</a>
            </div>
          </div>
        </div>`,
    };
  }

  const viewResult = typeof result === 'string' ? { html: result } : (result || { html: '' });

  outlet.innerHTML = `<div class="view" data-view="${resolved.route.name || 'page'}">${viewResult.html || ''}</div>`;
  if (hooks.afterRender) hooks.afterRender({ ...resolved, root: outlet.firstElementChild });
  if (typeof viewResult.mount === 'function') {
    try {
      const maybeCleanup = viewResult.mount(outlet.firstElementChild, ctx);
      if (typeof maybeCleanup === 'function') cleanup = maybeCleanup;
    } catch (err) {
      console.error('FlipPlayd mount error:', err);
    }
  }

  current = {
    path: resolved.path, segments: resolved.segments, params: resolved.params, query: resolved.query,
    name: resolved.route.name || 'page', title: viewResult.title || resolved.route.title || 'FlipPlayd', matched: Boolean(matched),
  };

  /* A link to the page you are on (for example the bell on Notifications, or an in-page
     data-scroll-to link) keeps the scroll position. */
  if (options.scroll && !sameViewHash) {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  } else if (options.preserveFocus && focusKey) {
    window.scrollTo({ top: savedScroll, left: 0, behavior: 'auto' });
    const target = outlet.querySelector(`[data-focus-key="${CSS.escape(focusKey)}"], #${CSS.escape(focusKey)}`);
    if (target && typeof target.focus === 'function') {
      target.focus({ preventScroll: true });
      if (typeof target.setSelectionRange === 'function' && typeof target.value === 'string') {
        const end = target.value.length;
        try { target.setSelectionRange(end, end); } catch (err) { /* not a text input */ }
      }
    }
  }

  if (options.focus) {
    outlet.focus({ preventScroll: true });
  }

  if (hooks.routeChange) hooks.routeChange(current);
  if (options.fromHash !== undefined && options.hash && window.location.hash === options.hash) {
    /* Tell a re-rendered page where the visitor came from (used by the game page Back button). */
    try {
      window.history.replaceState({ flipFrom: fromPath(options.fromHash) }, '', options.hash);
    } catch (err) { /* ignore */ }
  }
  return current;
}

export function initRouter(config) {
  routes = config.routes || [];
  notFound = config.notFound || (() => '<div class="page"><h1>Page not found</h1></div>');
  outlet = config.outlet;
  hooks = config.hooks || {};
  window.addEventListener('hashchange', () => {
    const prev = current;
    if (hooks.onHashChange) hooks.onHashChange();
    renderCurrent({ scroll: true, focus: true, hash: window.location.hash, fromHash: prev && prev.path ? `#${prev.path}` : '#/home' });
  });
  if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#/') {
    window.history.replaceState(null, '', '#/home');
  }
  return renderCurrent({ scroll: false, focus: false });
}
