// FlipPlayd — "Add to collection" dialog on the game page.
// Lists the custom collections saved in flipplayd:collections:v1 with checkboxes
// and a field for a new collection name. Saving changes only that key.

import { icon, esc } from '../ui.js';
import { toast } from '../toast.js';
import { openModal, closeModal } from '../modals.js';
import { readCustomCollections, saveCustomCollection } from './custom-collections.js';

const NAME_MAX = 40;

function cleanName(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
}

function dialogHTML(game, cols) {
  const list = cols.length
    ? cols.map((col) => {
      const has = col.games.includes(game.id);
      return `
        <label class="col-pick${has ? ' is-in' : ''}" data-col-in="${has ? '1' : '0'}">
          <input type="checkbox" name="col" value="${esc(col.id)}"${has ? ' checked' : ''}>
          <span><strong>${esc(col.name)}</strong><small>${col.games.length} ${col.games.length === 1 ? 'game' : 'games'}</small></span>
          ${has ? `<span class="col-pick-in">${icon('check')} Already added</span>` : ''}
        </label>`;
    }).join('')
    : '<p class="col-pick-empty">No collections yet. Type a name below to make your first one.</p>';
  return `
    <form class="form-stack col-pick-form" id="col-pick-form" novalidate autocomplete="off">
      <p class="col-pick-lead">Pick the collections for ${esc(game.title || 'this game')}. Collections stay on this device.</p>
      <div class="col-pick-list" data-col-pick-list role="group" aria-label="Your collections">${list}</div>
      <div class="field-group">
        <label class="field-label" for="col-new-name">New collection name</label>
        <input class="input" id="col-new-name" name="newName" type="text" maxlength="${NAME_MAX}" placeholder="For example: Weekend co-op">
      </div>
      <p class="col-pick-err" data-col-pick-err role="alert" hidden></p>
      <div class="modal-actions">
        <button class="btn btn-primary" type="submit">${icon('check')} Save</button>
        <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
      </div>
    </form>`;
}

/* Open the dialog for one game. Returns the modal instance. */
export function openAddToCollection(game) {
  if (!game || !game.id) return null;
  const cols = readCustomCollections();
  return openModal({
    eyebrow: 'ADD TO COLLECTION',
    title: 'Add to collection',
    size: 'sm',
    className: 'col-pick-modal',
    html: dialogHTML(game, cols),
    onMount: (body) => {
      const form = body.querySelector('#col-pick-form');
      const err = body.querySelector('[data-col-pick-err]');
      if (!form) return;
      const say = (text) => { if (err) { err.textContent = text; err.hidden = !text; } };
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const checked = new Set(Array.from(form.querySelectorAll('input[name="col"]:checked')).map((el) => el.value));
        const newName = cleanName(form.elements.newName ? form.elements.newName.value : '');
        let ok = true;
        let added = 0;
        /* Update each collection listed when the dialog opened. */
        readCustomCollections().forEach((col) => {
          const want = checked.has(col.id);
          const has = col.games.includes(game.id);
          if (want === has) return;
          const nextGames = want ? [...col.games, game.id] : col.games.filter((id) => id !== game.id);
          if (!saveCustomCollection(col.id, col.name, nextGames)) ok = false;
          else if (want) added += 1;
        });
        if (newName) {
          const created = saveCustomCollection('', newName, [game.id]);
          if (!created) ok = false;
          else added += 1;
        }
        if (!ok) {
          say('This browser could not save the collection. Check that local storage is on.');
          return;
        }
        closeModal({ restoreFocus: false });
        toast(added ? `Saved to ${added} ${added === 1 ? 'collection' : 'collections'}.` : 'Collections updated on this device.', { icon: 'check' });
      });
    },
  });
}
