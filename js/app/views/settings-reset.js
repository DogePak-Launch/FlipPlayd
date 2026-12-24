// FlipPlayd — Settings: "Reset my data" button. A confirm dialog asks first. On confirm it
// removes every key that starts with "flipplayd" from this browser's localStorage
// (site data, theme, recent plays, scores, tour flag and so on) and reloads the page.

import { icon } from '../ui.js';
import { store } from '../store.js';
import { openModal, closeModal } from '../modals.js';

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

/* The button row for Settings. */
export function resetDataRowHTML() {
  return `
          <div class="setting-row" data-reset-row>
            <div class="setting-copy"><strong>Reset my data</strong><p>Turns this browser back into a fresh start. Removes every FlipPlayd key saved here: favorites, play history, scores, theme and settings. Then the page reloads.</p></div>
            <button class="btn btn-danger-ghost btn-sm" type="button" data-action="reset-my-data">${icon('refresh')} Reset my data</button>
          </div>`;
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
