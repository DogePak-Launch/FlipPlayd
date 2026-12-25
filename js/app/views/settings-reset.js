// FlipPlayd — Settings: "Reset my data" and "Reset settings" buttons.
// "Reset my data" removes every key that starts with "flipplayd" and reloads the page.
// "Reset settings" puts theme, accent colour, text size, motion, sound and daily goal
// back to their defaults. Games, favorites, collections, plays and the name stay.

import { icon } from '../ui.js';
import { store, applyThemeFlags } from '../store.js';
import { openModal, closeModal } from '../modals.js';
import { setTheme } from '../theme.js';
import { setAccent, DEFAULT_ACCENT } from '../theme-accent.js';
import { toast } from '../toast.js';
import { refresh } from '../router.js';

/* The keys this reset removes, in storage order. */
export function flipplaydKeys() {
  const keys = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.indexOf('flipplayd') === 0) keys.push(key);
    }
  } catch (err) { /* storage unavailable */ }
  return keys;
}

/* Remove every flipplayd key. Returns the keys that were removed. */
export function resetMyData() {
  const keys = flipplaydKeys();
  try { keys.forEach((key) => window.localStorage.removeItem(key)); } catch (err) { /* ignore */ }
  return keys;
}

/* The button row for "Reset my data" in Settings. */
export function resetDataRowHTML() {
  return `
          <div class="setting-row" data-reset-row>
            <div class="setting-copy"><strong>Reset my data</strong><p>Turns this browser back into a fresh start. Removes every FlipPlayd key saved here: favorites, play history, scores, theme and settings. Then the page reloads.</p></div>
            <button class="btn btn-danger-ghost btn-sm" type="button" data-action="reset-my-data">${icon('refresh')} Reset my data</button>
          </div>`;
}

/* The button row for "Reset settings" in Settings. */
export function resetSettingsRowHTML() {
  return `
          <div class="setting-row" data-reset-settings-row>
            <div class="setting-copy"><strong>Reset settings</strong><p>Puts theme, accent colour, text size, motion, contrast, sound effects and daily goal back to their defaults. Your games, favorites, collections, plays and name stay.</p></div>
            <button class="btn btn-ghost btn-sm" type="button" data-action="reset-settings">${icon('refresh')} Reset settings</button>
          </div>`;
}

/* Default values for the settings this reset changes. */
export const DEFAULT_SETTINGS = { reduceMotion: false, biggerText: false, textSize: 'normal', highContrast: false, sfx: false, dailyGoal: 30 };

/* Put theme, accent colour, text size, motion, sound and daily goal back to defaults.
   Other saved data is not changed. */
export function resetSettings() {
  try { window.localStorage.removeItem('flipplayd:theme'); } catch (err) { /* ignore */ }
  setTheme('light');
  setAccent(DEFAULT_ACCENT);
  store.save();
  store.update((draft) => {
    const next = { ...(draft.settings && typeof draft.settings === 'object' ? draft.settings : {}) };
    Object.keys(DEFAULT_SETTINGS).forEach((key) => { next[key] = DEFAULT_SETTINGS[key]; });
    delete next.accent;
    draft.settings = next;
  }, { silent: true });
  applyThemeFlags(store.state);
}

/* Ask first with a confirm dialog, then reset the settings. */
export function openResetSettingsDialog() {
  return openModal({
    eyebrow: 'RESET SETTINGS',
    title: 'Reset your settings to defaults?',
    size: 'sm',
    html: `
      <div class="confirm-body">
        <span class="confirm-icon">${icon('refresh')}</span>
        <p>Theme goes back to light, accent colour to green, text size to normal, motion on, high contrast off, sound effects off and the daily goal to 30 minutes. Your games, favorites, collections, plays and name stay saved.</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="button" id="confirm-settings-yes" data-reset-settings-confirm data-autofocus>Reset settings</button>
        <button class="btn btn-ghost" type="button" id="confirm-settings-no" data-reset-settings-cancel>Keep my settings</button>
      </div>`,
    onMount: (body) => {
      const cancel = body.querySelector('[data-reset-settings-cancel]');
      if (cancel) cancel.addEventListener('click', () => closeModal());
      const yes = body.querySelector('[data-reset-settings-confirm]');
      if (yes) yes.addEventListener('click', () => {
        resetSettings();
        closeModal({ restoreFocus: false });
        toast('Settings reset. Your games, favorites and name are still saved.', { icon: 'check' });
        refresh({ preserveFocus: false });
      });
    },
  });
}

/* Ask first with a confirm dialog, then remove the keys and reload. */
export function openResetDataDialog() {
  return openModal({
    eyebrow: 'RESET MY DATA',
    title: 'Reset all FlipPlayd data in this browser?',
    size: 'sm',
    html: `
      <div class="confirm-body">
        <span class="confirm-icon is-danger">${icon('alert')}</span>
        <p>Every key saved under <code>flipplayd</code> on this device will be removed: favorites, play history, high scores, theme and settings. The page reloads after the reset. This cannot be undone.</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-danger" type="button" id="confirm-yes" data-reset-confirm data-autofocus>Reset my data</button>
        <button class="btn btn-ghost" type="button" id="confirm-no" data-reset-cancel>Keep my data</button>
      </div>`,
    onMount: (body) => {
      const cancel = body.querySelector('[data-reset-cancel]');
      if (cancel) cancel.addEventListener('click', () => closeModal());
      const yes = body.querySelector('[data-reset-confirm]');
      if (yes) yes.addEventListener('click', () => {
        resetMyData();
        store.reset();
        try { window.sessionStorage.setItem('flipplayd:reset-at', String(Date.now())); } catch (err) { /* ignore */ }
        closeModal({ restoreFocus: false });
        window.location.reload();
      });
    },
  });
}
