// FlipPlayd — light and dark theme switch, plus the cosmetic site themes from the shop.
// One key holds the choice: flipplayd:theme. Values:
//   "light" (default), "dark", or a site theme "mint" | "sunset" | "ocean" | "lavender".
// Dark is written on <html data-theme="dark">; a site theme is written on <html data-skin="...">.
// Light and dark still work: the sun/moon button switches between them and clears a site theme.
// index.html reads the saved value before the page paints.

import { icon } from './icons.js';

export const THEME_KEY = 'flipplayd:theme';
export const SITE_SKINS = ['mint', 'sunset', 'ocean', 'lavender'];
const SKIN_META = { mint: '#e8f8f0', sunset: '#fff1e6', ocean: '#e6f4ff', lavender: '#f1ecff' };

function cleanTheme(value) {
  if (value === 'dark') return 'dark';
  if (SITE_SKINS.includes(value)) return value;
  return 'light';
}

/* The theme in use now: "light" or "dark". A site theme counts as light with colours. */
export function getTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/* The site theme in use now, or "" for none (plain light, or dark). */
export function getSkin() {
  const skin = document.documentElement.dataset.skin || '';
  return SITE_SKINS.includes(skin) ? skin : '';
}

/* The raw saved choice on this device: "light", "dark" or a site theme id. */
export function readTheme() {
  try {
    return cleanTheme(window.localStorage.getItem(THEME_KEY));
  } catch (err) {
    return 'light';
  }
}

/* Put the saved choice on the page and refresh every switch button. */
export function applyTheme(theme) {
  const value = cleanTheme(theme);
  const root = document.documentElement;
  if (value === 'dark') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  if (SITE_SKINS.includes(value)) root.dataset.skin = value;
  else delete root.dataset.skin;
  root.style.colorScheme = value === 'dark' ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', value === 'dark' ? '#0b1220' : (SKIN_META[value] || '#ffffff'));
  syncThemeButtons();
  return value === 'dark' ? 'dark' : 'light';
}

/* Save a choice on this device and show it at once. Returns "light" or "dark". */
export function setTheme(theme) {
  const value = cleanTheme(theme);
  try { window.localStorage.setItem(THEME_KEY, value); } catch (err) { /* storage unavailable */ }
  /* A theme pick is a real change: keep the other saved data in step with it. */
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new CustomEvent('flipplayd:theme-changed', { detail: value }));
  } catch (err) { /* ignore */ }
  return applyTheme(value);
}

/* Switch between light and dark. Returns the new theme. */
export function toggleTheme() {
  return setTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

/* The icon and words for a switch button. Light shows a moon (go dark). */
export function themeButtonParts(theme = getTheme()) {
  const dark = theme === 'dark';
  return {
    icon: dark ? 'sun' : 'moon',
    label: dark ? 'Switch to light theme' : 'Switch to dark theme',
    title: dark ? 'Light theme' : 'Dark theme',
  };
}

/* Inner HTML for a theme button (icon only). */
export function themeButtonInner() {
  return icon(themeButtonParts().icon);
}

/* Refresh the icon, label and pressed state on every theme button in the page. */
export function syncThemeButtons() {
  const dark = getTheme() === 'dark';
  document.querySelectorAll('[data-action="toggle-theme"]').forEach((btn) => {
    const p = themeButtonParts();
    btn.innerHTML = icon(p.icon);
    btn.setAttribute('aria-label', p.label);
    btn.setAttribute('title', p.label);
    btn.setAttribute('aria-pressed', String(dark));
  });
}
