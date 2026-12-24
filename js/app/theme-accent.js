// FlipPlayd — accent colour. Four choices (blue, green, purple, orange) applied site-wide
// with one CSS variable (--fl-accent on <html>) and saved on this device under one key.
// index.html reads the saved value before the first paint, so there is no flash.

export const ACCENT_KEY = 'flipplayd:accent:v1';

export const ACCENTS = [
  { id: 'blue', label: 'Blue', color: '#2f7cf6', soft: '#eaf1ff', dark: '#eaf1ff' },
  { id: 'green', label: 'Green', color: '#16b889', soft: '#e8f8f0', dark: '#7fe7c4' },
  { id: 'purple', label: 'Purple', color: '#7c5cf6', soft: '#f0ecff', dark: '#c4b5ff' },
  { id: 'orange', label: 'Orange', color: '#f06a24', soft: '#fff0e6', dark: '#ffb27f' },
];

export const DEFAULT_ACCENT = 'green';

export function accentInfo(id) {
  return ACCENTS.find((a) => a.id === id) || ACCENTS.find((a) => a.id === DEFAULT_ACCENT);
}

/* The saved accent id. Bad or missing data gives the default (green). */
export function readAccent() {
  try {
    const id = window.localStorage.getItem(ACCENT_KEY);
    return ACCENTS.some((a) => a.id === id) ? id : DEFAULT_ACCENT;
  } catch (err) {
    return DEFAULT_ACCENT;
  }
}

/* Put the accent on <html> and refresh every accent button in the page. */
export function applyAccent(id) {
  const info = accentInfo(id);
  const root = document.documentElement;
  root.dataset.accent = info.id;
  root.style.setProperty('--fl-accent', info.color);
  root.style.setProperty('--fl-accent-soft', info.soft);
  root.style.setProperty('--fl-accent-dark', info.dark);
  document.querySelectorAll('[data-action="set-accent"]').forEach((btn) => {
    const on = btn.dataset.accentValue === info.id;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  return info.id;
}

/* Save the accent and show it at once. */
export function setAccent(id) {
  const next = accentInfo(id).id;
  try { window.localStorage.setItem(ACCENT_KEY, next); } catch (err) { /* storage unavailable */ }
  return applyAccent(next);
}
