// FlipPlayd — "Sound effects" on Settings and the short click it plays.
// The switch is saved in the site state as settings.sfx (default off).
// When it is on, a short click plays on button presses. The sound is made in the
// browser with the Web Audio API, so there is no audio file to download.

import { icon, esc } from '../ui.js';
import { store, syncFromStorage } from '../store.js';

/* The current choice: true when sound effects are on. */
export function soundEffectsOn(state = store.state) {
  return Boolean(state && state.settings && state.settings.sfx);
}

/* Read the saved choice again (another tab may have changed it). */
export function refreshSoundSetting() {
  try { syncFromStorage(); } catch (err) { /* ignore */ }
  return soundEffectsOn();
}

/* Save the choice in the site state. Returns the new value. */
export function setSoundEffects(on) {
  const value = Boolean(on);
  store.save();
  store.update((draft) => { draft.settings = { ...(draft.settings || {}), sfx: value }; }, { silent: true });
  return value;
}

let audio = null;
/* Play the short click. Returns true when a sound was started. */
export function playClick() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    if (!audio) audio = new Ctx();
    if (audio.state === 'suspended' && typeof audio.resume === 'function') audio.resume().catch(() => {});
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.05);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.07);
    return true;
  } catch (err) {
    return false;
  }
}

/* Pressed element is a button (not a text field, link or switch). */
function isButton(target) {
  const el = target && target.closest ? target.closest('button, [role="button"], input[type="button"], input[type="submit"]') : null;
  if (!el) return false;
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
  if (el.matches('input[type="checkbox"], input[type="radio"], [data-setting]')) return false;
  return true;
}

/* One click listener for the whole document: plays the short click when the switch is on. */
export function initSoundEffects() {
  try { syncFromStorage(); } catch (err) { /* ignore */ }
  const onClick = (event) => {
    if (event.defaultPrevented) return;
    if (!isButton(event.target)) return;
    if (!soundEffectsOn()) return;
    playClick();
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}

/* The "Sound effects" row for Settings. */
export function soundEffectsRowHTML(state = store.state) {
  const on = soundEffectsOn(state);
  return `
  <div class="setting-row" data-sfx-row>
    <div class="setting-copy"><strong id="set-label-sfx">${icon('volume-on')} Sound effects</strong><p>Plays a short click when you press a button. Saved in this browser with your other settings.</p></div>
    <label class="switch">
      <input type="checkbox" data-setting="sfx" aria-labelledby="set-label-sfx" ${on ? 'checked' : ''}>
      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
      <span class="sr-only">${esc('Sound effects')}</span>
    </label>
  </div>`;
}
