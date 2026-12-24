// FlipPlayd — Save progress / Load progress codes.
// A code is the saved device data as text: "FP1-" + base64(JSON). No server is used.
// Load checks the code first: bad codes are refused and nothing is changed.

import { store } from '../store.js';
import { STORAGE_KEY, readSavedData } from './saved.js';
import { CUSTOM_COLLECTIONS_KEY } from './custom-collections.js';

export const CODE_PREFIX = 'FP1-';

function toBase64(text) {
  return btoa(unescape(encodeURIComponent(text)));
}

function fromBase64(text) {
  return decodeURIComponent(escape(atob(text)));
}

/* A progress code for the saved data (or the live state when nothing is saved yet). */
export function makeProgressCode() {
  const data = readSavedData() || store.exportSnapshot();
  /* Custom collections live in their own key: carry them inside the code too. */
  if (!data.customCollections) {
    try {
      const cols = JSON.parse(window.localStorage.getItem(CUSTOM_COLLECTIONS_KEY) || '[]');
      if (Array.isArray(cols) && cols.length) data.customCollections = cols;
    } catch (err) { /* no custom collections */ }
  }
  try {
    return CODE_PREFIX + toBase64(JSON.stringify(data));
  } catch (err) {
    return '';
  }
}

function validData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  if (data.version !== 1) return false;
  if (!data.user || typeof data.user !== 'object' || typeof data.user.handle !== 'string' || !data.user.handle) return false;
  if (typeof data.coins !== 'number' || !Number.isFinite(data.coins) || data.coins < 0) return false;
  if (!Array.isArray(data.favorites) || !Array.isArray(data.library)) return false;
  if (!data.ratings || typeof data.ratings !== 'object' || Array.isArray(data.ratings)) return false;
  if (!data.reviews || typeof data.reviews !== 'object' || Array.isArray(data.reviews)) return false;
  return true;
}

/* Read a progress code. Returns the saved data, or null when the code is bad. */
export function parseProgressCode(raw) {
  const text = String(raw == null ? '' : raw).replace(/\s+/g, '');
  if (!text || !text.startsWith(CODE_PREFIX)) return null;
  const body = text.slice(CODE_PREFIX.length);
  if (!body || !/^[A-Za-z0-9+/=]+$/.test(body)) return null;
  let data;
  try {
    data = JSON.parse(fromBase64(body));
  } catch (err) {
    return null;
  }
  return validData(data) ? data : null;
}

/* Replace the saved data with the loaded data and refresh the live app state.
   Returns true when the data was saved. */
export function applyProgressData(data) {
  if (!validData(data)) return false;
  const { customCollections } = data;
  const saved = { ...data };
  delete saved.customCollections;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    if (Array.isArray(customCollections)) window.localStorage.setItem(CUSTOM_COLLECTIONS_KEY, JSON.stringify(customCollections));
  } catch (err) {
    return false;
  }
  try {
    Object.keys(store.state).forEach((key) => { if (!(key in saved)) delete store.state[key]; });
    Object.keys(saved).forEach((key) => { store.state[key] = saved[key]; });
    /* Write the state back and tell the page to update (coins, avatar, badges). */
    store.update(() => {});
  } catch (err) { /* saved data is already in place */ }
  /* The play history lives in its own key: bring it in line with the loaded data. */
  import('../store.js').then((m) => { if (m.setRecent) m.setRecent(saved.recent); }).catch(() => {});
  return true;
}
