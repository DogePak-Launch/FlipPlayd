// FlipPlayd — custom collections made on this device (#/collections).
// Saved under a new key in localStorage: flipplayd:collections:v1
// Shape: [{ id, name, games: [gameId, ...], cover: gameId, createdAt }]
// "games" is the saved order (the owner can move games up or down). "cover" is the
// chosen cover game; older collections without it use their first game.
// Built-in collections stay in js/app/data/games.js and are never changed here.

import { icon, esc, fmtInt, genreOf, gameCard } from '../ui.js';
import { GAME_MAP, GAMES } from '../data/games.js';
import { uid } from '../store.js';
import { toast } from '../toast.js';
import { openModal, closeModal, confirmDialog } from '../modals.js';
import { refresh, navigate } from '../router.js';
import { copyToClipboard } from './saved.js';
import { collectionProgressHTML, playUnplayedHTML } from './collection-progress.js';

export const CUSTOM_COLLECTIONS_KEY = 'flipplayd:collections:v1';
export const SHARE_PREFIX = 'FPC1-';
const IMPORT_MSG_KEY = 'flipplayd:cc-import-msg';
const MAX_NAME = 40;
const ACCENTS = ['#16b889', '#7c6cff', '#2fd8ff', '#ff7a3d', '#ff5fa2', '#ffb84d'];

function cleanName(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
}

/* The cover must be a game in the collection. Missing or bad values use the first game. */
function cleanCover(value, games) {
  return typeof value === 'string' && games.includes(value) ? value : (games[0] || '');
}

function cleanList(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  value.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const name = cleanName(item.name);
    if (!name) return;
    const id = typeof item.id === 'string' && item.id ? item.id : uid('col');
    const games = Array.isArray(item.games) ? [...new Set(item.games.filter((g) => typeof g === 'string' && GAME_MAP[g]))] : [];
    out.push({ id, name, games, cover: cleanCover(item.cover, games), createdAt: Number(item.createdAt) || Date.now() });
  });
  return out;
}

/* All custom collections saved on this device. Bad data gives an empty list. */
export function readCustomCollections() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(CUSTOM_COLLECTIONS_KEY) || '[]');
    return cleanList(raw);
  } catch (err) {
    return [];
  }
}

function writeCustomCollections(list) {
  try {
    window.localStorage.setItem(CUSTOM_COLLECTIONS_KEY, JSON.stringify(list));
    return true;
  } catch (err) {
    return false;
  }
}

export function getCustomCollection(id) {
  return readCustomCollections().find((c) => c.id === id) || null;
}

export function saveCustomCollection(id, name, games, cover = '') {
  const clean = cleanName(name);
  if (!clean) return null;
  const list = readCustomCollections();
  const picked = [...new Set((games || []).filter((g) => typeof g === 'string' && GAME_MAP[g]))];
  if (id) {
    const found = list.find((c) => c.id === id);
    if (!found) return null;
    found.name = clean;
    found.games = picked;
    /* Keep the chosen cover when it is still in the collection; otherwise use the first game. */
    found.cover = cleanCover(cover || found.cover, picked);
    if (!writeCustomCollections(list)) return null;
    import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
    return found;
  }
  const created = { id: uid('col'), name: clean, games: picked, cover: cleanCover(cover, picked), createdAt: Date.now() };
  list.push(created);
  if (!writeCustomCollections(list)) return null;
  /* A new collection can unlock the "First collection" badge. */
  import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
  return created;
}

/* Move one game one place up (-1) or down (1). The order is saved in flipplayd:collections:v1. */
export function moveCustomCollectionGame(id, gameId, dir) {
  const list = readCustomCollections();
  const found = list.find((c) => c.id === id);
  if (!found) return { moved: false, saved: true };
  const i = found.games.indexOf(gameId);
  const j = i + (Number(dir) < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= found.games.length) return { moved: false, saved: true };
  [found.games[i], found.games[j]] = [found.games[j], found.games[i]];
  const ok = writeCustomCollections(list);
  return { moved: ok, saved: ok };
}

/* Choose one game as the cover of a collection. Saved in flipplayd:collections:v1. */
export function setCustomCollectionCover(id, gameId) {
  const list = readCustomCollections();
  const found = list.find((c) => c.id === id);
  if (!found || !found.games.includes(gameId)) return { ok: false, saved: true };
  if (found.cover === gameId) return { ok: true, saved: true, same: true };
  found.cover = gameId;
  const ok = writeCustomCollections(list);
  return { ok, saved: ok };
}

/* Move one custom collection row one place up (-1) or down (1) on #/collections.
   The order is saved in flipplayd:collections:v1. */
export function moveCustomCollection(id, dir) {
  const list = readCustomCollections();
  const i = list.findIndex((c) => c.id === id);
  const j = i + (Number(dir) < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= list.length) return { moved: false, saved: true };
  [list[i], list[j]] = [list[j], list[i]];
  const ok = writeCustomCollections(list);
  return { moved: ok, saved: ok };
}

export function deleteCustomCollection(id) {
  const list = readCustomCollections();
  const next = list.filter((c) => c.id !== id);
  if (next.length === list.length) return false;
  return writeCustomCollections(next);
}

/* ---------- Share and import a collection (all local, no backend) ---------- */

function b64encode(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return window.btoa(bin);
}

function b64decode(text) {
  const bin = window.atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/* A share code for one collection: FPC1- plus base64 JSON of the name, game ids and cover.
   Older codes without the cover field still import and use the first game as the cover. */
export function encodeCollectionShare(col) {
  if (!col || !cleanName(col.name)) return '';
  const games = Array.isArray(col.games) ? [...new Set(col.games.filter((g) => typeof g === 'string' && GAME_MAP[g]))] : [];
  const cover = cleanCover(col.cover, games);
  return SHARE_PREFIX + b64encode(JSON.stringify({ n: cleanName(col.name), g: games, c: cover }));
}

/* Read a share code. Bad or unknown data gives null. */
export function decodeCollectionShare(code) {
  const raw = String(code == null ? '' : code).replace(/\s+/g, '');
  if (!raw.startsWith(SHARE_PREFIX)) return null;
  const body = raw.slice(SHARE_PREFIX.length);
  if (!body || !/^[A-Za-z0-9+/=]+$/.test(body)) return null;
  let parsed = null;
  try { parsed = JSON.parse(b64decode(body)); } catch (err) { return null; }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const name = cleanName(parsed.n != null ? parsed.n : parsed.name);
  if (!name) return null;
  const list = Array.isArray(parsed.g) ? parsed.g : parsed.games;
  if (!Array.isArray(list)) return null;
  const games = [...new Set(list.filter((g) => typeof g === 'string' && GAME_MAP[g]))];
  const cover = typeof parsed.c === 'string' && games.includes(parsed.c) ? parsed.c : '';
  return { name, games, cover };
}

/* Make a new collection from a share code. Returns { ok, collection } or { ok: false }. */
export function importCollectionCode(code) {
  const parsed = decodeCollectionShare(code);
  if (!parsed) return { ok: false };
  const collection = saveCustomCollection('', parsed.name, parsed.games, parsed.cover || '');
  if (!collection) return { ok: false, save: true };
  return { ok: true, collection };
}

/* The "Import a collection" box on #/collections. */
export function collectionImportHTML() {
  return `
    <section class="home-section cc-import" aria-labelledby="cc-import-title" data-cc-import>
      <div class="panel panel--flat cc-import-panel">
        <div class="cc-import-head">
          <h2 id="cc-import-title">${icon('upload')} Import a collection</h2>
          <p>Paste a share code from a friend. It makes a new collection on this device. Nothing is sent to a server.</p>
        </div>
        <form class="cc-import-form" data-cc-import-form novalidate autocomplete="off">
          <label class="sr-only" for="cc-import-code">Collection share code</label>
          <input class="input cc-import-input" id="cc-import-code" name="code" type="text" placeholder="Paste a code that starts with FPC1-" autocomplete="off" spellcheck="false" data-cc-import-input>
          <button class="btn btn-primary" type="submit" data-cc-import-submit>${icon('upload')} Import a collection</button>
        </form>
        <p class="cc-import-msg" data-cc-import-msg role="status" aria-live="polite"></p>
      </div>
    </section>`;
}

function showShareCode(card, code) {
  if (!card) return;
  const box = card.querySelector('[data-cc-share-msg]');
  if (!box) return;
  box.innerHTML = `Share code copied. <code data-cc-share-code>${esc(code)}</code>`;
  box.hidden = false;
}

/* One small game thumbnail for a collection strip. */
export function collectionThumbHTML(game, opts = {}) {
  if (!game) return '';
  const genre = genreOf(game.genre);
  if (opts.button) {
    return `<button class="col-thumb${opts.selected ? ' is-selected' : ''}" type="button" data-cc-thumb-select="${esc(game.id)}" aria-pressed="${opts.selected ? 'true' : 'false'}" title="Pick ${esc(genre.label)} as the cover"><span class="col-thumb-art placeholder-art" aria-hidden="true"></span><span class="col-thumb-name">${esc(genre.label)}</span></button>`;
  }
  return `<a class="col-thumb" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}" title="${esc(game.title)}"><span class="col-thumb-art placeholder-art" aria-hidden="true"></span><span class="col-thumb-name">${esc(genre.label)}</span></a>`;
}

/* A custom collection as one wide strip: cover and name on the left, game thumbnails in
   the middle, and Move up / Move down / Use as cover / Open on the right. The extra
   actions (Play all, Share, Rename, Delete) sit in a small row under the strip. */
export function customCollectionCardHTML(col, opts = {}) {
  if (!col) return '';
  const accent = ACCENTS[col.games.length % ACCENTS.length];
  const games = (col.games || []).map((id) => GAME_MAP[id]).filter(Boolean);
  const cover = games.find((g) => g.id === col.cover) || games[0] || null;
  const coverGenre = cover ? genreOf(cover.genre) : null;
  const index = Number.isFinite(opts.index) ? opts.index : 0;
  const total = Number.isFinite(opts.total) ? opts.total : 1;
  return `
  <article class="collection-card col-strip cc-card" style="--col-accent:${accent}" data-custom-collection="${esc(col.id)}" data-cover-game="${esc(cover ? cover.id : '')}">
    <div class="col-strip-main">
      <a class="col-strip-cover" href="#/collection/${esc(col.id)}" aria-label="Open collection ${esc(col.name)}">
        <span class="collection-cover-art placeholder-art${cover ? ' cc-cover-game' : ''}" aria-hidden="true">${cover ? `<span class="cc-cover-badge">${icon(coverGenre.icon)} ${esc(coverGenre.label)}</span>` : ''}</span>
        <span class="collection-shade"></span>
        <span class="collection-tag">${icon('user')} My collection${cover ? ` · cover: ${esc(coverGenre.label)}` : ''}</span>
      </a>
      <div class="col-strip-info">
        <h3><a href="#/collection/${esc(col.id)}">${esc(col.name)}</a></h3>
        <p>${col.games.length ? `Saved on this device. ${fmtInt(col.games.length)} ${col.games.length === 1 ? 'game' : 'games'} in this collection.` : 'Saved on this device. No games picked yet — use Rename to add some.'}</p>
        <div class="collection-meta">
          <span>${icon('layers')} ${col.games.length} ${col.games.length === 1 ? 'game' : 'games'}</span>
          <span>${icon('pin')} On this device</span>
        </div>
        ${collectionProgressHTML(col.games)}
      </div>
      <div class="col-strip-thumbs" role="group" aria-label="Games in ${esc(col.name)}">
        ${games.length ? games.map((g) => collectionThumbHTML(g, { button: true, selected: cover && g.id === cover.id })).join('') : '<span class="col-strip-nogames">No games yet</span>'}
      </div>
      <div class="col-strip-actions">
        <button class="btn btn-ghost btn-sm cc-move" type="button" data-cc-row-up="${esc(col.id)}" aria-label="Move ${esc(col.name)} up" title="Move up"${index <= 0 ? ' disabled' : ''}>${icon('arrow-up')} Move up</button>
        <button class="btn btn-ghost btn-sm cc-move" type="button" data-cc-row-down="${esc(col.id)}" aria-label="Move ${esc(col.name)} down" title="Move down"${index >= total - 1 ? ' disabled' : ''}>${icon('arrow-down')} Move down</button>
        <button class="btn btn-ghost btn-sm cc-cover-btn" type="button" data-cc-cover-apply="${esc(col.id)}"${games.length ? '' : ' disabled'}>${icon('star')} Use as cover</button>
        <a class="btn btn-primary btn-sm" href="#/collection/${esc(col.id)}">${icon('arrow-up-right')} Open</a>
      </div>
    </div>
    <div class="cc-actions col-strip-extra">
      <button class="btn btn-primary btn-sm" type="button" data-action="play-collection" data-collection-id="${esc(col.id)}" data-games="${esc((col.games || []).join(','))}" title="Add every game in this collection to your play queue">${icon('play')} Play all</button>
      ${playUnplayedHTML(col.games)}
      <button class="btn btn-ghost btn-sm cc-share" type="button" data-cc-share="${esc(col.id)}">${icon('share')} Share</button>
      <button class="btn btn-ghost btn-sm" type="button" data-cc-rename="${esc(col.id)}">${icon('edit')} Rename</button>
      <button class="btn btn-ghost btn-sm cc-delete" type="button" data-cc-delete="${esc(col.id)}">${icon('trash')} Delete</button>
    </div>
    <p class="cc-share-msg" data-cc-share-msg role="status" aria-live="polite" hidden></p>
  </article>`;
}

function pickerHTML(col) {
  const picked = new Set(col ? col.games : []);
  return `
    <form class="form-stack cc-form" id="cc-form" novalidate>
      <div class="field-group">
        <label class="field-label" for="cc-name">Collection name</label>
        <input class="input" id="cc-name" name="name" type="text" maxlength="${MAX_NAME}" placeholder="For example: Weekend co-op" value="${esc(col ? col.name : '')}" autocomplete="off" required>
      </div>
      <div class="cc-pick-head">
        <strong>Pick games</strong>
        <span class="cc-count" data-cc-count>${picked.size} picked</span>
      </div>
      <div class="cc-pick-grid" role="group" aria-label="Pick games">
        ${GAMES.map((g) => `
        <label class="cc-pick">
          <input type="checkbox" name="game" value="${esc(g.id)}" ${picked.has(g.id) ? 'checked' : ''}>
          <span class="pick-thumb-art placeholder-art" aria-hidden="true"></span>
          <span>${esc(g.title)}</span>
        </label>`).join('')}
      </div>
      <p class="cc-err" data-cc-err hidden></p>
      <div class="modal-actions">
        <button class="btn btn-primary" type="submit">${icon('check')} ${col ? 'Save changes' : 'Save collection'}</button>
        <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
      </div>
    </form>`;
}

function mountPicker(body, col) {
  const form = body.querySelector('#cc-form');
  const count = body.querySelector('[data-cc-count]');
  const err = body.querySelector('[data-cc-err]');
  const boxes = Array.from(body.querySelectorAll('input[name="game"]'));
  const updateCount = () => { if (count) count.textContent = `${boxes.filter((b) => b.checked).length} picked`; };
  boxes.forEach((b) => b.addEventListener('change', updateCount));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = cleanName(form.elements.name.value);
    if (!name) {
      if (err) { err.hidden = false; err.textContent = 'Give your collection a name first.'; }
      form.elements.name.focus({ preventScroll: true });
      return;
    }
    const games = boxes.filter((b) => b.checked).map((b) => b.value);
    const saved = saveCustomCollection(col ? col.id : '', name, games);
    if (!saved) {
      if (err) { err.hidden = false; err.textContent = 'This browser did not let FlipPlayd save. Check that local storage is on.'; }
      return;
    }
    closeModal({ restoreFocus: false });
    toast(col ? `“${saved.name}” updated.` : `“${saved.name}” saved on this device.`, { icon: 'check' });
    if (window.location.hash.split('?')[0] === `#/collection/${saved.id}` || window.location.hash.split('?')[0] === '#/collections') refresh({ preserveFocus: false });
    else navigate('/collections');
  });
  try { form.elements.name.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}

export function openCollectionEditor(colId = '') {
  const col = colId ? getCustomCollection(colId) : null;
  return openModal({
    eyebrow: col ? 'EDIT COLLECTION' : 'NEW COLLECTION',
    title: col ? `Rename “${esc(col.name)}”` : 'Create your own collection',
    size: 'lg',
    className: 'cc-modal',
    html: pickerHTML(col),
    onMount: (body) => mountPicker(body, col),
  });
}

export function confirmDeleteCollection(id) {
  const col = getCustomCollection(id);
  if (!col) return;
  confirmDialog({
    eyebrow: 'MY COLLECTIONS',
    title: `Delete “${col.name}”?`,
    message: 'This removes the collection from this device. The games stay in the catalog and your saved data is not changed.',
    confirmLabel: 'Delete collection', danger: true, iconName: 'trash',
    onConfirm: () => {
      deleteCustomCollection(id);
      toast(`“${col.name}” deleted.`, { icon: 'trash' });
      const here = window.location.hash.split('?')[0];
      if (here === `#/collection/${id}`) navigate('/collections', { replace: true });
      else refresh({ preserveFocus: false });
    },
  });
}

/* The saved order of games in a custom collection, with Move up / Move down and
   Use as cover per row. The owner picks the order; it is saved in flipplayd:collections:v1. */
export function customCollectionOrderHTML(col, state) {
  if (!col) return '';
  const ids = (col.games || []).filter((id) => GAME_MAP[id]);
  if (!ids.length) return '';
  const coverId = col.cover && ids.includes(col.cover) ? col.cover : ids[0];
  return `
    <ol class="cc-order-list" data-cc-order="${esc(col.id)}" aria-label="Games in ${esc(col.name)}, in saved order">
      ${ids.map((id, i) => {
    const game = GAME_MAP[id];
    const isCover = id === coverId;
    const title = game.title || id;
    return `
      <li class="cc-row${isCover ? ' is-cover' : ''}" data-cc-row="${esc(id)}">
        <span class="cc-row-num" aria-hidden="true">${i + 1}</span>
        <div class="cc-row-card">${gameCard(game, state)}</div>
        <div class="cc-row-tools">
          ${isCover ? `<span class="cc-row-cover" data-cc-cover-badge>${icon('star-fill')} Cover</span>` : ''}
          <button class="btn btn-ghost btn-sm cc-move" type="button" data-cc-up="${esc(col.id)}" data-game="${esc(id)}" data-focus-key="cc-up-${esc(id)}" aria-label="Move ${esc(title)} up" title="Move up"${i === 0 ? ' disabled' : ''}>${icon('arrow-up')} Move up</button>
          <button class="btn btn-ghost btn-sm cc-move" type="button" data-cc-down="${esc(col.id)}" data-game="${esc(id)}" data-focus-key="cc-down-${esc(id)}" aria-label="Move ${esc(title)} down" title="Move down"${i === ids.length - 1 ? ' disabled' : ''}>${icon('arrow-down')} Move down</button>
          <button class="btn btn-ghost btn-sm cc-cover-btn${isCover ? ' is-active' : ''}" type="button" data-cc-cover="${esc(col.id)}" data-game="${esc(id)}" data-focus-key="cc-cover-${esc(id)}" aria-pressed="${isCover}"${isCover ? ' disabled' : ''}>${icon(isCover ? 'check' : 'star')} ${isCover ? 'Cover game' : 'Use as cover'}</button>
        </div>
      </li>`;
  }).join('')}
    </ol>`;
}

/* Wire the buttons on a rendered page. Returns a cleanup function. */
export function bindCustomCollectionActions(root) {
  const scope = root || document;
  const msgBox = scope.querySelector ? scope.querySelector('[data-cc-import-msg]') : null;
  const say = (text, bad = false) => {
    if (!msgBox) return;
    msgBox.textContent = text;
    msgBox.classList.toggle('is-bad', Boolean(bad));
  };
  /* "Collection added" stays visible after the page is drawn again. */
  if (msgBox) {
    try {
      const saved = window.sessionStorage.getItem(IMPORT_MSG_KEY);
      if (saved) { window.sessionStorage.removeItem(IMPORT_MSG_KEY); say(saved); }
    } catch (err) { /* ignore */ }
  }
  const onClick = (event) => {
    const rowMove = event.target.closest && event.target.closest('[data-cc-row-up], [data-cc-row-down]');
    if (rowMove) {
      event.preventDefault();
      const colId = rowMove.dataset.ccRowUp || rowMove.dataset.ccRowDown;
      const dir = rowMove.hasAttribute('data-cc-row-up') ? -1 : 1;
      const res = moveCustomCollection(colId, dir);
      if (!res.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      if (!res.moved) return;
      toast('Collection order saved.', { icon: 'check' });
      refresh({ scroll: false, preserveFocus: false });
      return;
    }
    const thumb = event.target.closest && event.target.closest('[data-cc-thumb-select]');
    if (thumb) {
      event.preventDefault();
      const row = thumb.closest('[data-custom-collection]');
      if (row) {
        row.querySelectorAll('[data-cc-thumb-select]').forEach((b) => {
          const on = b === thumb;
          b.classList.toggle('is-selected', on);
          b.setAttribute('aria-pressed', String(on));
        });
      }
      return;
    }
    const coverApply = event.target.closest && event.target.closest('[data-cc-cover-apply]');
    if (coverApply) {
      event.preventDefault();
      const row = coverApply.closest('[data-custom-collection]');
      const picked = row ? row.querySelector('[data-cc-thumb-select][aria-pressed="true"]') : null;
      const gameId = picked ? picked.dataset.ccThumbSelect : '';
      if (!gameId) { toast('Pick a game thumbnail first, then press Use as cover.', { icon: 'star' }); return; }
      const res = setCustomCollectionCover(coverApply.dataset.ccCoverApply, gameId);
      if (!res.saved || !res.ok) { toast('Could not save the cover on this device.', { type: 'error', icon: 'alert' }); return; }
      toast('Cover game saved.', { icon: 'star-fill' });
      refresh({ scroll: false, preserveFocus: false });
      return;
    }
    const move = event.target.closest && event.target.closest('[data-cc-up], [data-cc-down]');
    if (move) {
      event.preventDefault();
      const colId = move.dataset.ccUp || move.dataset.ccDown;
      const gameId = move.dataset.game || '';
      const dir = move.hasAttribute('data-cc-up') ? -1 : 1;
      const res = moveCustomCollectionGame(colId, gameId, dir);
      if (!res.saved) { toast('Could not save on this device. Check that this browser lets the site save data.', { type: 'error', icon: 'alert' }); return; }
      if (!res.moved) return;
      toast('Collection order saved.', { icon: 'check' });
      refresh({ scroll: false, preserveFocus: false });
      return;
    }
    const pageCover = event.target.closest && event.target.closest('[data-col-cover-pick][data-col-kind="custom"]');
    if (pageCover) {
      event.preventDefault();
      const res = setCustomCollectionCover(pageCover.dataset.colCoverPick, pageCover.dataset.game || '');
      if (!res.saved || !res.ok) { toast('Could not save the cover on this device.', { type: 'error', icon: 'alert' }); return; }
      toast('Cover game saved.', { icon: 'star-fill' });
      refresh({ scroll: false, preserveFocus: false });
      return;
    }
    const coverBtn = event.target.closest && event.target.closest('[data-cc-cover]');
    if (coverBtn) {
      event.preventDefault();
      const res = setCustomCollectionCover(coverBtn.dataset.ccCover, coverBtn.dataset.game || '');
      if (!res.saved || !res.ok) { toast('Could not save the cover on this device.', { type: 'error', icon: 'alert' }); return; }
      toast('Cover game saved.', { icon: 'star-fill' });
      refresh({ scroll: false, preserveFocus: false });
      return;
    }
    const rename = event.target.closest && event.target.closest('[data-cc-rename]');
    if (rename) { event.preventDefault(); openCollectionEditor(rename.dataset.ccRename); return; }
    const del = event.target.closest && event.target.closest('[data-cc-delete]');
    if (del) { event.preventDefault(); confirmDeleteCollection(del.dataset.ccDelete); return; }
    const create = event.target.closest && event.target.closest('[data-cc-new]');
    if (create) { event.preventDefault(); openCollectionEditor(''); return; }
    const share = event.target.closest && event.target.closest('[data-cc-share]');
    if (share) {
      event.preventDefault();
      const col = getCustomCollection(share.dataset.ccShare);
      const card = share.closest('[data-custom-collection]');
      const code = col ? encodeCollectionShare(col) : '';
      if (!code) { toast('That collection could not be shared.', { type: 'error', icon: 'alert' }); return; }
      showShareCode(card, code);
      copyToClipboard(code).then((ok) => {
        toast(ok ? 'Share code copied.' : 'Share code is ready below. Copy it by hand.', { icon: 'share' });
      }).catch(() => {});
    }
  };
  const onSubmit = (event) => {
    const form = event.target.closest && event.target.closest('[data-cc-import-form]');
    if (!form) return;
    event.preventDefault();
    const input = form.querySelector('[data-cc-import-input]');
    const code = input ? input.value : '';
    const res = importCollectionCode(code);
    if (!res.ok) {
      say(res.save ? 'This browser did not let FlipPlayd save. Check that local storage is on.' : 'That code did not work.', true);
      if (input) { try { input.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
      return;
    }
    try { window.sessionStorage.setItem(IMPORT_MSG_KEY, 'Collection added'); } catch (err) { /* ignore */ }
    toast('Collection added', { icon: 'check' });
    refresh({ scroll: false, preserveFocus: false });
  };
  scope.addEventListener('click', onClick);
  scope.addEventListener('submit', onSubmit);
  return () => { scope.removeEventListener('click', onClick); scope.removeEventListener('submit', onSubmit); };
}
