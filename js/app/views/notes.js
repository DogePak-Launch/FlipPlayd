// FlipPlayd — Notes page (#/notes).
// Every note saved on this device in one list, with a search box, the game name,
// a link to the game page and a count. Notes come from flipplayd:notes:v1
// (game-notes.js). This page reads and changes nothing else.

import { icon, esc, pageHead, timeAgo } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readNotes } from './game-notes.js';

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/* Every saved note, newest first: [{ id, game, text, updated }]. */
export function noteRows() {
  const notes = readNotes();
  return Object.keys(notes)
    .map((id) => ({ id, game: GAME_MAP[id], ...notes[id] }))
    .filter((row) => row.game)
    .sort((a, b) => String(b.updated).localeCompare(String(a.updated)) || a.game.title.localeCompare(b.game.title) || a.id.localeCompare(b.id));
}

function noteRowHTML(row) {
  return `
    <li class="notes-row" data-note-item="${esc(row.id)}" data-note-hay="${esc(`${row.game.title} ${row.text}`.toLowerCase())}">
      <div class="notes-row-copy">
        <strong class="notes-game"><a href="#/game/${esc(row.id)}" data-notes-game-link="${esc(row.id)}">${icon('gamepad')} ${esc(row.game.title)}</a></strong>
        <p class="notes-text">${esc(row.text)}</p>
        <small class="notes-meta">${icon('clock')} ${row.updated ? esc(timeAgo(row.updated)) : 'Saved on this device'}</small>
      </div>
      <a class="btn btn-ghost btn-sm notes-open" href="#/game/${esc(row.id)}">Open game ${icon('arrow-right')}</a>
    </li>`;
}

export function notesView() {
  const rows = noteRows();
  const count = rows.length;
  const html = `
  <div class="page page--notes">
    ${pageHead({
    eyebrow: `${icon('edit')} NOTES`,
    title: 'Every note you wrote.',
    desc: 'All the notes saved on this device, in one list. Use the search box to find a note by its words or by the game name.',
    actions: `<a class="btn btn-ghost" href="#/library">${icon('library')} My Library</a><a class="btn btn-ghost" href="#/help">${icon('help')} Help</a><a class="btn btn-primary" href="#/discover">${icon('compass')} Discover games</a>`,
  })}
    <section class="panel panel--flat notes-panel" data-notes-page aria-labelledby="notes-list-title">
      <div class="notes-head">
        <h2 id="notes-list-title">${icon('edit')} Your notes <span class="lib-count" data-notes-count>${count}</span></h2>
        <div class="notes-search">
          <span class="notes-search-icon" aria-hidden="true">${icon('search')}</span>
          <label class="sr-only" for="notes-search-input">Search your notes</label>
          <input id="notes-search-input" class="input notes-search-input" type="search" placeholder="Search notes or game names…" autocomplete="off" spellcheck="false" data-notes-search>
          <button class="notes-search-clear" type="button" data-notes-clear aria-label="Clear the note search" hidden>${icon('x')}</button>
        </div>
      </div>
      <p class="notes-status" data-notes-status role="status" aria-live="polite">${count ? `${count} ${count === 1 ? 'note' : 'notes'} saved on this device.` : ''}</p>
      ${count
    ? `<ul class="notes-list" data-notes-list>${rows.map(noteRowHTML).join('')}</ul>`
    : `<div class="mini-empty" data-notes-empty>${icon('edit')} <span>No notes yet. Open a game page and write a note in “Your notes”.</span></div>`}
      <div class="mini-empty notes-none" data-notes-none hidden>${icon('search')} <span>No notes match that search. Try another word.</span></div>
    </section>
  </div>`;
  return {
    title: 'Notes', html,
    mount(root) {
      const input = root.querySelector('[data-notes-search]');
      const clearBtn = root.querySelector('[data-notes-clear]');
      const status = root.querySelector('[data-notes-status]');
      const none = root.querySelector('[data-notes-none]');
      const countEl = root.querySelector('[data-notes-count]');
      const items = Array.from(root.querySelectorAll('[data-notes-list] [data-note-item]'));
      if (!input) return undefined;
      const apply = () => {
        const q = normalize(input.value).trim();
        let shown = 0;
        items.forEach((li) => {
          const ok = !q || q.split(/\s+/).every((term) => normalize(li.dataset.noteHay).includes(term));
          li.hidden = !ok;
          if (ok) shown += 1;
        });
        if (clearBtn) clearBtn.hidden = !input.value;
        if (none) none.hidden = !(q && shown === 0);
        if (status) {
          status.textContent = q
            ? `${shown} of ${items.length} ${items.length === 1 ? 'note' : 'notes'} match “${input.value.trim()}”.`
            : `${items.length} ${items.length === 1 ? 'note' : 'notes'} saved on this device.`;
        }
        if (countEl) countEl.textContent = String(q ? shown : items.length);
      };
      const onInput = () => apply();
      const onClear = () => { input.value = ''; apply(); try { input.focus({ preventScroll: true }); } catch (err) { /* ignore */ } };
      input.addEventListener('input', onInput);
      if (clearBtn) clearBtn.addEventListener('click', onClear);
      return () => {
        input.removeEventListener('input', onInput);
        if (clearBtn) clearBtn.removeEventListener('click', onClear);
      };
    },
  };
}
