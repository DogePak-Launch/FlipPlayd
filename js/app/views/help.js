// FlipPlayd — Help page (#/help).
// Short answers to common questions, and a feedback box that saves the words on this device.
// No signup, no network send. Feedback is saved in flipplayd:site:v1 under helpFeedback:
//   [{ text, at }] newest first, at most 20 notes. Nothing else is touched.

import { esc, icon, pageHead } from '../ui.js';
import { toast } from '../toast.js';
import { readSavedData, changeSaved, timeText } from './saved.js';

const MAX_NOTES = 20;

/* Keyboard shortcuts shown on the Help page. main.js listens for these same keys. */
export const HELP_SHORTCUTS = [
  { action: 'Open the command palette', keys: ['Ctrl', 'K'], also: 'Cmd K on Mac' },
  { action: 'Open search', keys: ['/'], also: '' },
  { action: 'Go to Home', keys: ['H'], also: '' },
  { action: 'Go back to the last page', keys: ['Backspace'], also: 'Alt Left on Mac' },
  { action: 'Close the dialog, palette or menu', keys: ['Esc'], also: '' },
];
const MAX_TEXT = 500;

export const FAQS = [
  ['What is FlipPlayd?', 'FlipPlayd is a demo preview of a place to discover games, follow creators and play together. Every game, player count and post on this site is sample data. No live servers are connected.'],
  ['Do I need an account or the app store?', 'No. Everything runs in your web browser. There is no sign-up, no download and no install. Open the site and play.'],
  ['Where is my progress saved?', 'Your favorites, library, ratings, reviews, coins, quests, friends and badge frames are saved in this browser only. Use Save progress and Load progress on your profile to move that data to another browser.'],
  ['How do Flip Coins work?', 'Flip Coins are free demo coins. You start with 1,250 and you earn more by finishing daily quests on Home and with the free daily spin. Spend them in the Badge Shop on cosmetic avatar frames. Nothing costs real money.'],
  ['How do I change my avatar?', 'Open Avatar from the side menu. You can change the base, colors and outfits. Bought badge frames show around your avatar on your profile.'],
  ['How do I reset saved data?', 'Open Settings and use the reset option. That clears the data saved in this browser. Save a progress code first if you want to keep a copy.'],
];

function cleanNotes(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  value.forEach((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
    const text = typeof entry.text === 'string' ? entry.text.trim().slice(0, MAX_TEXT) : '';
    if (!text) return;
    out.push({ text, at: typeof entry.at === 'string' ? entry.at : '' });
  });
  return out.slice(0, MAX_NOTES);
}

function notesHTML(notes) {
  if (!notes.length) return '';
  return `<ul class="help-notes" data-help-list>${notes.map((n) => `<li class="help-note-item"><p>${esc(n.text)}</p><small>${icon('clock')} ${esc(timeText(n.at) || 'Saved on this device')}</small></li>`).join('')}</ul>`;
}

export function helpView() {
  const saved = readSavedData() || {};
  const notes = cleanNotes(saved.helpFeedback);
  const html = `
  <div class="page page--help">
    ${pageHead({
    eyebrow: 'HELP',
    title: 'Help and feedback.',
    desc: 'Short answers to common questions. If something is unclear, save a note below. Feedback stays on this device.',
    actions: `<a class="btn btn-ghost" href="#/all">${icon('gamepad')} All games</a><a class="btn btn-ghost" href="#/whats-new">${icon('sparkles')} What's new</a><a class="btn btn-ghost" href="#/home">${icon('home')} Back to Home</a>`,
  })}
    <section class="home-section" aria-labelledby="help-faq-title">
      <div class="section-head"><div class="section-head-copy"><h2 id="help-faq-title"><span class="section-head-icon" style="--sh-color:#16b889">${icon('info')}</span>Common questions</h2></div></div>
      <div class="help-faq">${FAQS.map(([q, a], i) => `<details class="panel help-q" data-help-faq${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    </section>
    <section class="panel help-shortcuts" data-help-shortcuts aria-labelledby="help-shortcuts-title">
      <h2 id="help-shortcuts-title">${icon('zap')} Keyboard shortcuts</h2>
      <p class="help-lead">Use these keys on any page. They do not work while you type in a search box or form field.</p>
      <div class="help-table-wrap">
        <table class="help-shortcuts-table">
          <thead><tr><th scope="col">Action</th><th scope="col">Keys</th></tr></thead>
          <tbody>${HELP_SHORTCUTS.map((s, i) => `<tr data-help-shortcut="${i}"><td>${esc(s.action)}</td><td class="help-keys">${s.keys.map((k) => `<kbd>${esc(k)}</kbd>`).join(' + ')}${s.also ? ` <small>or ${esc(s.also)}</small>` : ''}</td></tr>`).join('')}</tbody>
        </table>
      </div>
    </section>
    <section class="panel help-feedback" data-help-feedback aria-labelledby="help-feedback-title">
      <h2 id="help-feedback-title">${icon('edit')} Send feedback</h2>
      <p class="help-lead">Tell us what works, what does not, or what you want next. Your note is saved in this browser only. Nothing is sent to a server.</p>
      <label class="help-label" for="help-feedback-input">Your feedback</label>
      <textarea id="help-feedback-input" class="help-input" data-help-input rows="4" maxlength="${MAX_TEXT}" placeholder="Write a few words about FlipPlayd…"></textarea>
      <div class="help-row">
        <button class="btn btn-primary" type="button" data-help-save>${icon('send')} Save feedback</button>
        <span class="help-status" data-help-note role="status"></span>
      </div>
      <div data-help-saved>${notesHTML(notes)}</div>
    </section>
  </div>`;

  return {
    title: 'Help', html,
    mount(root) {
      const form = root.querySelector('[data-help-feedback]');
      if (!form) return undefined;
      const input = form.querySelector('[data-help-input]');
      const note = form.querySelector('[data-help-note]');
      const savedSlot = form.querySelector('[data-help-saved]');
      const onSave = (event) => {
        if (!event.target.closest('[data-help-save]')) return;
        const text = input ? input.value.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT) : '';
        if (text.length < 2) {
          if (note) { note.textContent = 'Write a few words first.'; note.classList.add('is-bad'); }
          if (input) input.focus();
          return;
        }
        const saved = changeSaved((s) => {
          const list = cleanNotes(s.helpFeedback);
          list.unshift({ text, at: new Date().toISOString() });
          s.helpFeedback = list.slice(0, MAX_NOTES);
          return true;
        });
        if (!saved) {
          if (note) { note.textContent = 'The note could not be saved. Check that this browser lets the site save data.'; note.classList.add('is-bad'); }
          return;
        }
        if (input) input.value = '';
        if (note) { note.textContent = 'Saved on this device. Nothing was sent.'; note.classList.remove('is-bad'); }
        if (savedSlot) savedSlot.innerHTML = notesHTML(cleanNotes(saved.helpFeedback));
        toast('Feedback saved on this device.', { icon: 'check' });
      };
      form.addEventListener('click', onSave);
      return () => form.removeEventListener('click', onSave);
    },
  };
}
