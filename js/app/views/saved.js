// FlipPlayd — shared helpers for the saved device data (localStorage key flipplayd:site:v1).
// Every new feature reads the full saved data, changes only its own fields, then saves it,
// so favorites, library, ratings, reviews, coins and the other fields are never lost.

import { store } from '../store.js';

export const STORAGE_KEY = 'flipplayd:site:v1';

/* The full saved data, or null when nothing is saved or the data is bad. */
export function readSavedData() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    return null;
  }
}

/* Local date as "YYYY-MM-DD". */
export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/* Read the full saved data (or the starting data when nothing is saved yet), let the caller
   change some fields, save it back, and copy the saved fields into the live app state so a
   later save of favorites, ratings or coins never writes old data back.
   Returns the saved data, or null when storage is not usable. */
export function changeSaved(mutate) {
  let saved = readSavedData();
  if (!saved) {
    try { saved = JSON.parse(JSON.stringify(store.exportSnapshot())); } catch (err) { return null; }
  }
  try {
    if (mutate(saved) === false) return null;
  } catch (err) {
    return null;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch (err) {
    return null;
  }
  try {
    Object.keys(saved).forEach((key) => { store.state[key] = saved[key]; });
  } catch (err) { /* the live state stays as it is */ }
  return saved;
}

/* Copy text to the clipboard. Falls back to the old copy command when the Clipboard API is not
   allowed (for example in a test browser). Returns true when the copy worked. */
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) { /* try the fallback below */ }
  const previous = document.activeElement;
  let area = null;
  try {
    area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus({ preventScroll: true });
    area.select();
    const ok = document.execCommand('copy');
    return ok;
  } catch (err) {
    return false;
  } finally {
    if (area && area.parentNode) area.remove();
    /* Give the keyboard focus back to the button that asked for the copy. */
    if (previous && previous.focus && previous.isConnected) { try { previous.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
  }
}

/* A short time text for a saved time (for example "2 days ago", "Dec 20, 2026"). */
export function timeText(value) {
  if (!value) return '';
  const t = Date.parse(value);
  if (Number.isNaN(t)) return '';
  const diff = Date.now() - t;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} h ago`;
  if (diff < 7 * 86400000) return `${Math.floor(diff / 86400000)} d ago`;
  try {
    return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch (err) {
    return '';
  }
}
