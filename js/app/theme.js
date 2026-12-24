// FlipPlayd — light and dark theme switch.
// The choice is saved in this browser under one key. Light is the default.
// The theme is written on <html data-theme="dark"> so every page and the Home
// replica can use it. index.html reads the saved value before the page paints.

import { icon } from './icons.js';

export const THEME_KEY = 'flipplayd:theme';

/* The theme in use now: "light" or "dark". */
export function getTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/* The saved theme on this device. Bad or missing data gives the light theme. */
export function readTheme() {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch (err) {
    return 'light';
  }
}

/* Put the theme on the page and refresh every switch button. */
export function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  const root = document.documentElement;
  if (next === 'dark') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  root.style.colorScheme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'dark' ? '#0b1220' : '#ffffff');
  syncThemeButtons();
  return next;
}

/* Save the theme on this device and show it at once. */
export function setTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  try { window.localStorage.setItem(THEME_KEY, next); } catch (err) { /* storage unavailable */ }
  /* A theme pick is a real change: keep the other saved data in step with it. */
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new CustomEvent('flipplayd:theme-changed', { detail: next }));
  } catch (err) { /* ignore */ }
  return applyTheme(next);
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
