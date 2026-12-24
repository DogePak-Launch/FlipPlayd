// FlipPlayd — small "Report a problem" form on the game page.
// It opens a short local form (what is wrong), saves the note on this device and shows
// a thank-you line. No signup and nothing is sent: the note goes to the same local
// reports list that the site's report dialog already uses (state.reports).

import { icon, esc } from '../ui.js';
import { store, uid } from '../store.js';
import { openModal } from '../modals.js';

export const PROBLEM_TYPES = [
  { value: 'does-not-load', label: 'The game does not load or start' },
  { value: 'broken-feature', label: 'Something in the game is broken' },
  { value: 'wrong-info', label: 'The page has wrong information' },
  { value: 'unsafe-content', label: 'Something is not safe or not kind' },
  { value: 'other', label: 'Something else' },
];
export const PROBLEM_MAX = 200;

/* Saved problem reports for games, newest first. */
export function readGameReports() {
  const list = store.state && Array.isArray(store.state.reports) ? store.state.reports : [];
  return list.filter((r) => r && r.kind === 'game-problem');
}

/* Save one problem report on this device. Returns the saved record, or null. */
export function saveGameProblem({ game, type, text }) {
  if (!game || !game.id) return null;
  const known = PROBLEM_TYPES.some((t) => t.value === type) ? type : 'other';
  const details = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, PROBLEM_MAX);
  const record = {
    id: uid('gp'), kind: 'game-problem', gameId: game.id, gameTitle: game.title, type: known,
    label: (PROBLEM_TYPES.find((t) => t.value === known) || {}).label || known,
    details, context: `game: ${game.title}`, at: new Date().toISOString(),
  };
  try {
    store.update((draft) => {
      if (!Array.isArray(draft.reports)) draft.reports = [];
      draft.reports.push(record);
    });
  } catch (err) { return null; }
  return record;
}

export function openGameProblemModal(game) {
  if (!game || !game.id) return null;
  return openModal({
    eyebrow: 'REPORT A PROBLEM', title: `Report a problem with ${esc(game.title)}`, size: 'sm', className: 'gp-modal',
    html: `
      <form class="gp-form" data-gp-form novalidate>
        <p class="gp-lead">${icon('info')} <span>Tell us what is wrong. Your report is saved in this browser only and is not sent to anyone.</span></p>
        <div class="gp-field">
          <label class="field-label" for="gp-type">What is wrong?</label>
          <select class="input input-select" id="gp-type" name="type">
            ${PROBLEM_TYPES.map((t) => `<option value="${esc(t.value)}">${esc(t.label)}</option>`).join('')}
          </select>
        </div>
        <div class="gp-field">
          <label class="field-label" for="gp-text">More details <small>(optional)</small></label>
          <textarea class="input gp-textarea" id="gp-text" name="details" rows="3" maxlength="${PROBLEM_MAX}" placeholder="For example: the Play button does nothing."></textarea>
        </div>
        <p class="gp-err" data-gp-error role="alert" hidden></p>
        <p class="gp-thanks" data-gp-thanks role="status" aria-live="polite" hidden></p>
        <div class="modal-actions gp-actions" data-gp-actions>
          <button class="btn btn-primary" type="submit">${icon('flag')} Send report</button>
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
        </div>
      </form>`,
    onMount(body) {
      const form = body.querySelector('[data-gp-form]');
      const typeSel = body.querySelector('#gp-type');
      const textArea = body.querySelector('#gp-text');
      const err = body.querySelector('[data-gp-error]');
      const thanks = body.querySelector('[data-gp-thanks]');
      const actions = body.querySelector('[data-gp-actions]');
      if (!form) return;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const record = saveGameProblem({ game, type: typeSel ? typeSel.value : 'other', text: textArea ? textArea.value : '' });
        if (!record) {
          if (err) { err.textContent = 'The report could not be saved in this browser.'; err.hidden = false; }
          return;
        }
        if (err) err.hidden = true;
        form.querySelectorAll('select, textarea, button[type="submit"]').forEach((el) => { el.disabled = true; });
        if (actions) actions.hidden = true;
        if (thanks) {
          thanks.innerHTML = `${icon('check')} <span><strong>Thank you!</strong> Your report is saved on this device. The FlipPlayd team will look into it.</span>`;
          thanks.hidden = false;
        }
        const closeBtn = body.querySelector('.modal-close');
        if (closeBtn) try { closeBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      });
    },
  });
}
