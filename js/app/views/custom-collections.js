// FlipPlayd — custom collections made on this device (#/collections).
// Saved under a new key in localStorage: flipplayd:collections:v1
// Shape: [{ id, name, games: [gameId, ...], createdAt }]
// Built-in collections stay in js/app/data/games.js and are never changed here.

import { icon, esc, fmtInt, genreOf } from '../ui.js';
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

function cleanList(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  value.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const name = cleanName(item.name);
    if (!name) return;
    const id = typeof item.id === 'string' && item.id ? item.id : uid('col');
    const games = Array.isArray(item.games) ? [...new Set(item.games.filter((g) => typeof g === 'string' && GAME_MAP[g]))] : [];
    out.push({ id, name, games, createdAt: Number(item.createdAt) || Date.now() });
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

export function saveCustomCollection(id, name, games) {
  const clean = cleanName(name);
  if (!clean) return null;
  const list = readCustomCollections();
  const picked = [...new Set((games || []).filter((g) => typeof g === 'string' && GAME_MAP[g]))];
  if (id) {
    const found = list.find((c) => c.id === id);
    if (!found) return null;
    found.name = clean;
    found.games = picked;
    if (!writeCustomCollections(list)) return null;
    import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
    return found;
  }
  const created = { id: uid('col'), name: clean, games: picked, createdAt: Date.now() };
  list.push(created);
  if (!writeCustomCollections(list)) return null;
  /* A new collection can unlock the "First collection" badge. */
  import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
  return created;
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

/* A share code for one collection: FPC1- plus base64 JSON of the name and game ids. */
export function encodeCollectionShare(col) {
  if (!col || !cleanName(col.name)) return '';
  const games = Array.isArray(col.games) ? [...new Set(col.games.filter((g) => typeof g === 'string' && GAME_MAP[g]))] : [];
  return SHARE_PREFIX + b64encode(JSON.stringify({ n: cleanName(col.name), g: games }));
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
  return { name, games };
}

/* Make a new collection from a share code. Returns { ok, collection } or { ok: false }. */
export function importCollectionCode(code) {
  const parsed = decodeCollectionShare(code);
  if (!parsed) return { ok: false };
  const collection = saveCustomCollection('', parsed.name, parsed.games);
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

/* A card in the same shape as the built-in collection cards. */
export function customCollectionCardHTML(col) {
  if (!col) return '';
  const accent = ACCENTS[col.games.length % ACCENTS.length];
  const cover = (col.games || []).map((id) => GAME_MAP[id]).filter(Boolean)[0] || null;
  const coverGenre = cover ? genreOf(cover.genre) : null;
  return `
  <article class="collection-card cc-card" style="--col-accent:${accent}" data-custom-collection="${esc(col.id)}" data-cover-game="${esc(cover ? cover.id : '')}">
    <a class="collection-cover" href="#/collection/${esc(col.id)}" aria-label="Open collection ${esc(col.name)}">
      <span class="collection-cover-art placeholder-art${cover ? ' cc-cover-game' : ''}" aria-hidden="true">${cover ? `<span class="cc-cover-badge">${icon(coverGenre.icon)} ${esc(coverGenre.label)}</span><span class="cc-cover-name">${esc(cover.title)}</span>` : ''}</span>
      <span class="collection-shade"></span>
      <span class="collection-tag">${icon('user')} My collection${cover ? ` · cover: ${esc(coverGenre.label)}` : ''}</span>
      <span class="collection-arrow">${icon('arrow-up-right')}</span>
    </a>
    <div class="collection-body">
      <div class="collection-title-row">
        <h3><a href="#/collection/${esc(col.id)}">${esc(col.name)}</a></h3>
      </div>
      <p>${col.games.length ? `Saved on this device. ${fmtInt(col.games.length)} ${col.games.length === 1 ? 'game' : 'games'} in this collection.` : 'Saved on this device. No games picked yet — use Rename to add some.'}</p>
      ${collectionProgressHTML(col.games)}
      <div class="collection-meta">
        <span>${icon('layers')} ${col.games.length} ${col.games.length === 1 ? 'game' : 'games'}</span>
        <span>${icon('pin')} On this device</span>
      </div>
      <div class="cc-actions">
        <button class="btn btn-primary btn-sm" type="button" data-action="play-collection" data-collection-id="${esc(col.id)}" data-games="${esc((col.games || []).join(','))}" title="Add every game in this collection to your play queue">${icon('play')} Play all</button>
        ${playUnplayedHTML(col.games)}
        <button class="btn btn-ghost btn-sm cc-share" type="button" data-cc-share="${esc(col.id)}">${icon('share')} Share</button>
        <button class="btn btn-ghost btn-sm" type="button" data-cc-rename="${esc(col.id)}">${icon('edit')} Rename</button>
        <button class="btn btn-ghost btn-sm cc-delete" type="button" data-cc-delete="${esc(col.id)}">${icon('trash')} Delete</button>
      </div>
      <p class="cc-share-msg" data-cc-share-msg role="status" aria-live="polite" hidden></p>
    </div>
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
