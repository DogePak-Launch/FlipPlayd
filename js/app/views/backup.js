// FlipPlayd — Backup and restore of all saved data on this device (#/settings).
// Save code: "FPS1-" + base64 of a small JSON object that holds every localStorage key
// that starts with "flipplayd". Download backup: the same JSON as a .json file.
// Restore: paste a save code (or the JSON from a backup file), confirm, and the saved
// data on this device is replaced by the data in the code. Nothing is sent to a server.
// Bad codes are refused and nothing on this device changes.

import { icon, esc } from '../ui.js';
import { toast } from '../toast.js';
import { confirmDialog } from '../modals.js';
import { copyToClipboard } from './saved.js';

export const BACKUP_PREFIX = 'FPS1-';
export const BACKUP_FORMAT = 'flipplayd-backup';
const BACKUP_VERSION = 1;
const KEY_PREFIX = 'flipplayd:';
const MESSAGE_KEY = 'flipplayd:backup-msg';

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

/* Every FlipPlayd key saved in localStorage on this device, as { key: stringValue }. */
export function collectBackupData() {
  const data = {};
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || key.indexOf(KEY_PREFIX) !== 0) continue;
      const value = window.localStorage.getItem(key);
      if (typeof value === 'string') data[key] = value;
    }
  } catch (err) {
    return null;
  }
  return data;
}

/* The backup as an object: format, version, time and data. */
export function makeBackupObject() {
  const data = collectBackupData();
  if (!data) return null;
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, savedAt: new Date().toISOString(), data };
}

/* A save code that holds all saved data on this device. Empty string when it cannot be made. */
export function makeSaveCode() {
  const backup = makeBackupObject();
  if (!backup) return '';
  try {
    return BACKUP_PREFIX + b64encode(JSON.stringify(backup));
  } catch (err) {
    return '';
  }
}

/* The backup as a JSON text, for the .json download. */
export function makeBackupJSON() {
  const backup = makeBackupObject();
  if (!backup) return '';
  try {
    return JSON.stringify(backup, null, 2);
  } catch (err) {
    return '';
  }
}

export function backupFileName(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `flipplayd-backup-${y}-${m}-${d}.json`;
}

/* Check the backup object and return its clean data map, or null when it is bad. */
function cleanBackup(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  if (parsed.format !== BACKUP_FORMAT) return null;
  if (parsed.version !== BACKUP_VERSION) return null;
  const raw = parsed.data;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const keys = Object.keys(raw);
  if (!keys.length) return null;
  const data = {};
  for (const key of keys) {
    if (key.indexOf(KEY_PREFIX) !== 0) return null;
    if (key === 'flipplayd:' || key.length > 80) return null;
    if (typeof raw[key] !== 'string') return null;
    data[key] = raw[key];
  }
  /* When the site data is in the backup, it must be a valid saved-data object. */
  if (data['flipplayd:site:v1'] !== undefined) {
    try {
      const site = JSON.parse(data['flipplayd:site:v1']);
      if (!site || typeof site !== 'object' || Array.isArray(site)) return null;
    } catch (err) {
      return null;
    }
  }
  return data;
}

/* Read a save code (or the JSON from a downloaded backup). Returns { data } or null. */
export function parseSaveCode(raw) {
  const text = String(raw == null ? '' : raw).trim();
  if (!text) return null;
  let parsed = null;
  if (text.indexOf(BACKUP_PREFIX) === 0) {
    const body = text.slice(BACKUP_PREFIX.length).replace(/\s+/g, '');
    if (!body || !/^[A-Za-z0-9+/=]+$/.test(body)) return null;
    try {
      parsed = JSON.parse(b64decode(body));
    } catch (err) {
      return null;
    }
  } else if (text.charAt(0) === '{') {
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      return null;
    }
  } else {
    return null;
  }
  const data = cleanBackup(parsed);
  return data ? { data } : null;
}

/* Replace every FlipPlayd key in localStorage with the data from the backup.
   Keys that are not in the backup are removed. Returns true when the data was saved. */
export function applyBackupData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  try {
    const remove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.indexOf('flipplayd') === 0) remove.push(key);
    }
    remove.forEach((key) => window.localStorage.removeItem(key));
    Object.keys(data).forEach((key) => {
      if (key.indexOf(KEY_PREFIX) === 0 && typeof data[key] === 'string') window.localStorage.setItem(key, data[key]);
    });
    return true;
  } catch (err) {
    return false;
  }
}

/* Remember a short status message for the Settings page after the page reloads. */
function saveMessage(text) {
  try { window.sessionStorage.setItem(MESSAGE_KEY, text); } catch (err) { /* ignore */ }
}

function takeMessage() {
  try {
    const text = window.sessionStorage.getItem(MESSAGE_KEY);
    if (text) { window.sessionStorage.removeItem(MESSAGE_KEY); return text; }
  } catch (err) { /* ignore */ }
  return '';
}

/* Start a download of the backup .json file. Returns true when the download was started. */
export function downloadBackupFile() {
  const json = makeBackupJSON();
  if (!json) return false;
  try {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => { try { URL.revokeObjectURL(url); } catch (err) { /* ignore */ } }, 4000);
    return true;
  } catch (err) {
    return false;
  }
}

/* The "Backup & restore" panel on #/settings. */
export function backupPanelHTML() {
  return `
        <section class="panel settings-panel" id="settings-backup" data-backup-panel>
          <div class="panel-title-row">
            <div><h2>${icon('download')} Backup &amp; restore</h2><p class="panel-sub">Save all FlipPlayd data on this device as a code or a .json file, or load it back from a code. Nothing is sent to a server.</p></div>
          </div>
          <div class="backup-box" data-backup-box>
            <div class="backup-actions">
              <button class="btn btn-primary btn-sm" type="button" data-backup-copy>${icon('copy')} Copy save code</button>
              <button class="btn btn-ghost btn-sm" type="button" data-backup-download>${icon('download')} Download backup</button>
            </div>
            <p class="progress-note" data-backup-note>The save code starts with <code>FPS1-</code> and holds every FlipPlayd key saved in this browser: favorites, play history, ratings, reviews, collections, notes, tips, scores, settings and more. Keep it private.</p>
            <label for="backup-input">Restore from code</label>
            <textarea id="backup-input" class="progress-input" data-backup-input rows="3" spellcheck="false" placeholder="Paste a code that starts with FPS1-"></textarea>
            <div class="progress-box-row">
              <button class="btn btn-ghost btn-sm" type="button" data-backup-restore>${icon('upload')} Restore from code</button>
              <button class="btn btn-ghost btn-sm" type="button" data-backup-clear>Clear box</button>
            </div>
            <p class="backup-msg" data-backup-msg role="status" aria-live="polite" hidden></p>
          </div>
        </section>`;
}

/* Wire the Backup & restore panel. Returns a cleanup function. */
export function mountBackup(root) {
  const box = root && root.querySelector ? root.querySelector('[data-backup-box]') : null;
  if (!box) return () => {};
  const area = box.querySelector('[data-backup-input]');
  const note = box.querySelector('[data-backup-note]');
  const msg = box.querySelector('[data-backup-msg]');
  const say = (text, bad = false) => {
    if (!msg) return;
    msg.textContent = text;
    msg.classList.toggle('is-bad', Boolean(bad));
    msg.hidden = !text;
  };
  /* A message left after the page reloads (after a restore). */
  const pending = takeMessage();
  if (pending) say(pending);

  const onClick = async (event) => {
    const t = event.target.closest ? event.target.closest('[data-backup-copy], [data-backup-download], [data-backup-restore], [data-backup-clear]') : null;
    if (!t) return;
    event.preventDefault();
    if (t.hasAttribute('data-backup-copy')) {
      const code = makeSaveCode();
      if (!code) { say('That code did not work. The save code could not be made on this device.', true); return; }
      const ok = await copyToClipboard(code);
      if (area) area.value = code;
      say(ok ? 'Save code copied. Keep it safe.' : 'Your browser blocked the copy. The code is in the box below: select it and copy it.', !ok);
      toast(ok ? 'Save code copied.' : 'Select the code in the box and copy it.', { icon: 'copy' });
      return;
    }
    if (t.hasAttribute('data-backup-download')) {
      const ok = downloadBackupFile();
      if (!ok) { say('The backup file could not be made on this device.', true); return; }
      say('Backup downloaded.');
      toast('Backup downloaded.', { icon: 'download' });
      return;
    }
    if (t.hasAttribute('data-backup-restore')) {
      const parsed = parseSaveCode(area ? area.value : '');
      if (!parsed) { say('That code did not work.', true); return; }
      const keyCount = Object.keys(parsed.data).length;
      confirmDialog({
        eyebrow: 'RESTORE BACKUP',
        title: 'Replace the saved data on this device?',
        message: `This replaces all FlipPlayd data saved in this browser (${keyCount} saved ${keyCount === 1 ? 'item' : 'items'}) with the data in the code. This cannot be undone.`,
        confirmLabel: 'Restore backup', cancelLabel: 'Cancel', danger: true, iconName: 'upload',
        onConfirm: () => {
          if (!applyBackupData(parsed.data)) { say('That code did not work.', true); return; }
          saveMessage('Saved. Your data was restored from the code.');
          toast('Saved. Your data was restored.', { icon: 'check' });
          window.location.reload();
        },
      });
      return;
    }
    if (t.hasAttribute('data-backup-clear')) {
      if (area) area.value = '';
      say('Box cleared.');
    }
  };
  box.addEventListener('click', onClick);
  /* Keep the helper text aligned with the panel state when the page is drawn again. */
  if (note) note.classList.add('backup-note');
  return () => { box.removeEventListener('click', onClick); };
}

export { esc };
