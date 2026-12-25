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

export const CUSTOM_COLLECTIONS_KEY = 'flipplayd:collections:v1';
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
      <div class="collection-meta">
        <span>${icon('layers')} ${col.games.length} ${col.games.length === 1 ? 'game' : 'games'}</span>
        <span>${icon('pin')} On this device</span>
      </div>
      <div class="cc-actions">
        <button class="btn btn-primary btn-sm" type="button" data-action="play-collection" data-collection-id="${esc(col.id)}" data-games="${esc((col.games || []).join(','))}" title="Add every game in this collection to your play queue">${icon('play')} Play all</button>
        <button class="btn btn-ghost btn-sm" type="button" data-cc-rename="${esc(col.id)}">${icon('edit')} Rename</button>
        <button class="btn btn-ghost btn-sm cc-delete" type="button" data-cc-delete="${esc(col.id)}">${icon('trash')} Delete</button>
      </div>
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
  const onClick = (event) => {
    const rename = event.target.closest && event.target.closest('[data-cc-rename]');
    if (rename) { event.preventDefault(); openCollectionEditor(rename.dataset.ccRename); return; }
    const del = event.target.closest && event.target.closest('[data-cc-delete]');
    if (del) { event.preventDefault(); confirmDeleteCollection(del.dataset.ccDelete); return; }
    const create = event.target.closest && event.target.closest('[data-cc-new]');
    if (create) { event.preventDefault(); openCollectionEditor(''); }
  };
  scope.addEventListener('click', onClick);
  return () => scope.removeEventListener('click', onClick);
}
