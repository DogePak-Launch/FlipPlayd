// FlipPlayd — "Your notes" on every game page (#/game/<id>) and "My notes" on #/library.
// Saved on this device in flipplayd:notes:v1:
//   { "<gameId>": { text: "note text", updated: "ISO time" } }
// Bad or unknown data is skipped. No other saved data is changed.

import { icon, esc, timeAgo } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { toast } from '../toast.js';

export const NOTES_KEY = 'flipplayd:notes:v1';
const MAX_TEXT = 2000;

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, MAX_TEXT);
}

/* All notes for known games, as { gameId: { text, updated } }. Bad data gives {}. */
export function readNotes() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(NOTES_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out = {};
    Object.keys(parsed).forEach((id) => {
      if (!GAME_MAP[id]) return;
      const row = parsed[id];
      if (!row || typeof row !== 'object' || Array.isArray(row)) return;
      const text = cleanText(row.text);
      if (!text.trim()) return;
      out[id] = { text, updated: typeof row.updated === 'string' && row.updated ? row.updated.slice(0, 40) : '' };
    });
    return out;
  } catch (err) {
    return {};
  }
}

function writeNotes(map) {
  try { window.localStorage.setItem(NOTES_KEY, JSON.stringify(map)); return true; } catch (err) { return false; }
}

/* The note for one game. Missing data gives an empty note. */
export function noteFor(gameId) {
  const notes = readNotes();
  return notes[gameId] || { text: '', updated: '' };
}

/* Save the note for one game. An empty text removes the note. Returns { ok, removed }. */
export function saveNote(gameId, value) {
  if (!GAME_MAP[gameId]) return { ok: false, removed: false };
  const text = cleanText(value).trim();
  const notes = readNotes();
  if (!text) {
    if (!notes[gameId]) return { ok: true, removed: false };
    delete notes[gameId];
    return { ok: writeNotes(notes), removed: true };
  }
  notes[gameId] = { text, updated: new Date().toISOString() };
  const ok = writeNotes(notes);
  /* A saved note can unlock the "First note" badge. */
  if (ok) import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
  return { ok, removed: false };
}

/* The "Your notes" box for the game page. */
export function gameNotesHTML(game) {
  if (!game) return '';
  const note = noteFor(game.id);
  return `
        <section class="gd-notes gd-panel" data-gd-notes data-notes-game="${esc(game.id)}" aria-labelledby="gd-notes-title">
          <div class="gd-notes-head">
            <h2 class="gd-h2" id="gd-notes-title">${icon('edit')} Your notes</h2>
            <span class="gd-notes-meta" data-notes-meta role="status">${note.updated ? `Saved ${esc(timeAgo(note.updated))}` : 'Saved on this device only.'}</span>
          </div>
          <label class="sr-only" for="gd-notes-input">Your note for ${esc(game.title)}</label>
          <textarea id="gd-notes-input" class="input gd-notes-input" data-notes-input rows="3" maxlength="${MAX_TEXT}" placeholder="Write a note about ${esc(game.title)}. For example: a tip for friends or the best level.">${esc(note.text)}</textarea>
          <div class="gd-notes-actions">
            <button class="btn btn-primary btn-sm" type="button" data-notes-save>${icon('check')} Save note</button>
            <button class="btn btn-ghost btn-sm" type="button" data-notes-clear>Clear note</button>
            <a class="btn btn-ghost btn-sm gd-notes-all" href="#/notes" data-notes-all-link>${icon('list')} All notes</a>
          </div>
        </section>`;
}

/* Wire the note box on the game page. Returns a cleanup function. */
export function mountGameNotes(scope, game) {
  if (!scope || !game) return () => {};
  const box = scope.querySelector('[data-gd-notes]');
  if (!box) return () => {};
  const input = box.querySelector('[data-notes-input]');
  const saveBtn = box.querySelector('[data-notes-save]');
  const clearBtn = box.querySelector('[data-notes-clear]');
  const meta = box.querySelector('[data-notes-meta]');
  const setMeta = (text) => { if (meta) meta.textContent = text; };
  const onSave = () => {
    const res = saveNote(game.id, input ? input.value : '');
    if (!res.ok) { setMeta('This browser did not let FlipPlayd save the note.'); toast('The note could not be saved here.', { type: 'error', icon: 'alert' }); return; }
    if (res.removed) {
      if (input) input.value = '';
      setMeta('Note cleared.');
      toast('Note cleared.', { icon: 'trash' });
      return;
    }
    const saved = noteFor(game.id);
    setMeta(saved.updated ? `Saved ${timeAgo(saved.updated)}` : 'Note saved.');
    toast('Note saved on this device.', { icon: 'check' });
  };
  const onClear = () => {
    if (input) input.value = '';
    const res = saveNote(game.id, '');
    if (!res.ok) { setMeta('This browser did not let FlipPlayd save the note.'); return; }
    setMeta('Note cleared.');
    toast('Note cleared.', { icon: 'trash' });
  };
  const onKey = (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); onSave(); }
  };
  if (saveBtn) saveBtn.addEventListener('click', onSave);
  if (clearBtn) clearBtn.addEventListener('click', onClear);
  if (input) input.addEventListener('keydown', onKey);
  return () => {
    if (saveBtn) saveBtn.removeEventListener('click', onSave);
    if (clearBtn) clearBtn.removeEventListener('click', onClear);
    if (input) input.removeEventListener('keydown', onKey);
  };
}

/* The "My notes" list at the bottom of #/library. Newest note first, with Open links. */
export function myNotesHTML() {
  const notes = readNotes();
  const rows = Object.keys(notes)
    .map((id) => ({ id, game: GAME_MAP[id], ...notes[id] }))
    .sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
  return `
    <section class="lib-notes panel panel--flat" data-my-notes aria-labelledby="lib-notes-title">
      <div class="lib-section-head">
        <h2 id="lib-notes-title">${icon('edit')} My notes <span class="lib-count" data-my-notes-count>${rows.length}</span></h2>
      </div>
      ${rows.length
    ? `<ul class="lib-notes-list">${rows.map((n) => `
        <li class="lib-note-row" data-note-item="${esc(n.id)}">
          <div class="lib-note-copy">
            <strong><a href="#/game/${esc(n.id)}">${esc(n.game.title)}</a></strong>
            <p class="lib-note-text">${esc(n.text)}</p>
            <small class="lib-note-meta">${n.updated ? esc(timeAgo(n.updated)) : 'Saved on this device'}</small>
          </div>
          <a class="btn btn-ghost btn-sm lib-note-open" href="#/game/${esc(n.id)}" data-note-open="${esc(n.id)}">Open ${icon('arrow-right')}</a>
        </li>`).join('')}</ul>`
    : `<p class="lib-empty">${icon('info')} <span>No notes yet. Open a game page and write a note in “Your notes”.</span></p>`}
    </section>`;
}
