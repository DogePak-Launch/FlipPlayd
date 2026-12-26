// FlipPlayd — Help page (#/help).
// Searchable FAQ, feedback form with a topic, and a "Your feedback" list saved on this device.
// No signup, no network send. Feedback is saved in flipplayd:site:v1 under helpFeedback:
//   [{ topic, text, at, gameId?, gameTitle? }] newest first, at most 20 notes.
// A game page link "#/help?topic=game&game=<id>" fills in the topic and the game.

import { esc, icon, pageHead, genreOf } from '../ui.js';
import { GAME_MAP, GENRES } from '../data/games.js';
import { toast } from '../toast.js';
import { readSavedData, changeSaved, timeText } from './saved.js';

const MAX_NOTES = 20;
const MAX_TEXT = 500;

/* Keyboard shortcuts shown on the Help page. main.js listens for these same keys. */
export const HELP_SHORTCUTS = [
  { action: 'Open the command palette', keys: ['Ctrl', 'K'], also: 'Cmd K on Mac' },
  { action: 'Open search', keys: ['/'], also: '' },
  { action: 'Go to Home', keys: ['H'], also: '' },
  { action: 'Go back to the last page', keys: ['Backspace'], also: 'Alt Left on Mac' },
  { action: 'Close the dialog, palette or menu', keys: ['Esc'], also: '' },
];

export const FAQS = [
  ['What is FlipPlayd?', 'FlipPlayd is a preview of a place to discover games, follow creators and play together. Every game, player count and post on this site is sample data. No live servers are connected.'],
  ['Do I need an account or the app store?', 'No. Everything runs in your web browser. There is no sign-up, no download and no install. Open the site and play.'],
  ['Where is my progress saved?', 'Your favorites, library, ratings, reviews, coins, quests, friends and badge frames are saved in this browser only. Use Save progress and Load progress on your profile to move that data to another browser.'],
  ['How do Flip Coins work?', 'Flip Coins are free coins. You start with 1,250 and you earn more by finishing daily quests on Home and with the free daily spin. Spend them in the Badge Shop on cosmetic avatar frames. Nothing costs real money.'],
  ['How do I change my avatar?', 'Open Avatar from the side menu. You can change the base, colors and outfits. Bought badge frames show around your avatar on your profile.'],
  ['How do I reset saved data?', 'Open Settings and use the reset option. That clears the data saved in this browser. Save a progress code first if you want to keep a copy.'],
  ['How does the play queue work?', 'Press “Add to queue” on a game card or game page. Open Play queue from My Library or the command palette. Start next opens the first game and takes it out of the list.'],
  ['How do I report a problem with a game?', 'Open the game page and press “Report a problem” in the side links. The feedback form on this page opens with the game filled in. Your note is saved on this device.'],
  ['Can I change motion, text size or contrast?', 'Yes. Open Settings and look at Theme and motion. Reduce motion, Bigger text and High contrast are saved switches that change every page at once.'],
];

/* Feedback topics for the form. */
export const FEEDBACK_TOPICS = [
  { value: 'bug', label: 'Something is broken' },
  { value: 'idea', label: 'An idea for FlipPlayd' },
  { value: 'game', label: 'A problem with a game' },
  { value: 'kindness', label: 'Safety or unkind content' },
  { value: 'other', label: 'Something else' },
];

function topicLabel(value) {
  const found = FEEDBACK_TOPICS.find((t) => t.value === value);
  return found ? found.label : FEEDBACK_TOPICS[FEEDBACK_TOPICS.length - 1].label;
}

function cleanTopic(value) {
  return FEEDBACK_TOPICS.some((t) => t.value === value) ? value : 'other';
}

function cleanNotes(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  value.forEach((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
    const text = typeof entry.text === 'string' ? entry.text.trim().slice(0, MAX_TEXT) : '';
    if (!text) return;
    const topic = cleanTopic(entry.topic);
    const note = { topic, text, at: typeof entry.at === 'string' ? entry.at : '' };
    if (typeof entry.gameId === 'string' && entry.gameId && GAME_MAP[entry.gameId]) {
      note.gameId = entry.gameId;
      note.gameTitle = GAME_MAP[entry.gameId].title;
    }
    out.push(note);
  });
  return out.slice(0, MAX_NOTES);
}

function notesHTML(notes) {
  if (!notes.length) return '';
  return `
    <h3 class="help-saved-title">${icon('message')} Your feedback <span class="tab-count">${notes.length}</span></h3>
    <ul class="help-notes" data-help-list>${notes.map((n) => `<li class="help-note-item" data-help-note-topic="${esc(n.topic)}"><span class="help-topic-chip">${esc(topicLabel(n.topic))}</span>${n.gameTitle ? `<span class="help-note-game">${icon('gamepad')} ${esc(n.gameTitle)}</span>` : ''}<p>${esc(n.text)}</p><small>${icon('clock')} ${esc(timeText(n.at) || 'Saved on this device')}</small></li>`).join('')}</ul>`;
}

/* FAQ details for the page, with data-search text for the filter. */
function faqHTML() {
  return FAQS.map(([q, a], i) => `<details class="panel help-q" data-help-faq${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
}

export function helpView(ctx = {}) {
  const saved = readSavedData() || {};
  const notes = cleanNotes(saved.helpFeedback);
  const query = ctx.query || {};
  const linkedGame = query.game && GAME_MAP[query.game] ? GAME_MAP[query.game] : null;
  const presetTopic = linkedGame ? 'game' : (query.topic ? cleanTopic(query.topic) : 'bug');
  const html = `
  <div class="page page--help">
    ${pageHead({
    eyebrow: 'HELP',
    title: 'Help and feedback.',
    desc: 'Search the answers, send a note with a topic, and see what you sent before. Feedback stays on this device.',
    actions: `<a class="btn btn-ghost" href="#/notes">${icon('edit')} My notes</a><a class="btn btn-ghost" href="#/all">${icon('gamepad')} All games</a><a class="btn btn-ghost" href="#/whats-new">${icon('sparkles')} What's new</a><a class="btn btn-ghost" href="#/home">${icon('home')} Back to Home</a>`,
  })}
    <section class="home-section" aria-labelledby="help-faq-title">
      <div class="section-head"><div class="section-head-copy"><h2 id="help-faq-title"><span class="section-head-icon" style="--sh-color:#16b889">${icon('info')}</span>Common questions</h2></div></div>
      <div class="help-search">
        <span class="help-search-icon" aria-hidden="true">${icon('search')}</span>
        <label class="sr-only" for="help-search-input">Search the common questions</label>
        <input id="help-search-input" class="input help-search-input" type="search" placeholder="Search questions, for example: saved, coins, queue…" autocomplete="off" spellcheck="false" data-help-search>
        <button class="help-search-clear" type="button" data-help-search-clear aria-label="Clear the question search">${icon('x')}</button>
      </div>
      <p class="help-search-note" data-help-search-note role="status" aria-live="polite" hidden></p>
      <div class="help-faq" data-help-faq-list>${faqHTML()}</div>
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
    <section class="panel help-feedback" id="help-feedback" data-help-feedback aria-labelledby="help-feedback-title">
      <h2 id="help-feedback-title">${icon('send')} Send feedback</h2>
      <p class="help-lead">Pick a topic and write a short message. No signup needed. Your note is saved in this browser only and nothing is sent to a server.</p>
      ${linkedGame ? `<p class="help-about" data-help-about>${icon('gamepad')} <span>About the game: <strong>${esc(linkedGame.title)}</strong> · ${esc(genreOf(linkedGame.genre).label)}</span></p>` : ''}
      <div class="help-form-row">
        <label class="help-label" for="help-topic-input">Topic</label>
        <select id="help-topic-input" class="input input-select help-input-select" data-help-topic>
          ${FEEDBACK_TOPICS.map((t) => `<option value="${esc(t.value)}"${t.value === presetTopic ? ' selected' : ''}>${esc(t.label)}</option>`).join('')}
        </select>
      </div>
      <label class="help-label" for="help-feedback-input">Your message</label>
      <textarea id="help-feedback-input" class="help-input" data-help-input rows="4" maxlength="${MAX_TEXT}" placeholder="Write a few words about FlipPlayd…">${linkedGame ? `Problem with ${esc(linkedGame.title)} (${esc(genreOf(linkedGame.genre).label)}): ` : ''}</textarea>
      <div class="help-row">
        <button class="btn btn-primary" type="button" data-help-save>${icon('send')} Send feedback</button>
        <span class="help-status" data-help-note role="status"></span>
      </div>
      <div data-help-saved>${notesHTML(notes)}</div>
    </section>
  </div>`;

  return {
    title: 'Help', html,
    mount(root) {
      /* ---- FAQ search: filter the questions as you type ---- */
      const searchInput = root.querySelector('[data-help-search]');
      const clearBtn = root.querySelector('[data-help-search-clear]');
      const searchNote = root.querySelector('[data-help-search-note]');
      const faqItems = Array.from(root.querySelectorAll('[data-help-faq]'));
      const runSearch = () => {
        const q = String(searchInput ? searchInput.value : '').toLowerCase().replace(/\s+/g, ' ').trim();
        const terms = q.split(' ').filter(Boolean);
        let shown = 0;
        faqItems.forEach((item) => {
          const hay = String(item.textContent || '').toLowerCase();
          const ok = !terms.length || terms.every((term) => hay.includes(term));
          item.hidden = !ok;
          if (ok) {
            shown += 1;
            if (terms.length) item.open = true;
          }
        });
        if (clearBtn) clearBtn.hidden = !q;
        if (searchNote) {
          if (terms.length && !shown) {
            searchNote.hidden = false;
            searchNote.textContent = `No questions match “${searchInput.value.trim()}”. Try another word, or send a note below.`;
          } else if (terms.length) {
            searchNote.hidden = false;
            searchNote.textContent = `${shown} of ${faqItems.length} questions match “${searchInput.value.trim()}”.`;
          } else {
            searchNote.hidden = true;
            searchNote.textContent = '';
          }
        }
      };
      const onSearch = () => runSearch();
      const onClearSearch = () => {
        if (searchInput) { searchInput.value = ''; searchInput.focus(); }
        runSearch();
      };
      if (searchInput) searchInput.addEventListener('input', onSearch);
      if (clearBtn) clearBtn.addEventListener('click', onClearSearch);

      /* ---- Feedback form: topic, message, Send, saved list ---- */
      const form = root.querySelector('[data-help-feedback]');
      const cleanupSearch = () => {
        if (searchInput) searchInput.removeEventListener('input', onSearch);
        if (clearBtn) clearBtn.removeEventListener('click', onClearSearch);
      };
      if (!form) return cleanupSearch;
      const input = form.querySelector('[data-help-input]');
      const topicSel = form.querySelector('[data-help-topic]');
      const note = form.querySelector('[data-help-note]');
      const savedSlot = form.querySelector('[data-help-saved]');
      let sentCount = 0;
      const onSave = (event) => {
        if (!event.target.closest('[data-help-save]')) return;
        const text = input ? input.value.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT) : '';
        if (text.length < 2) {
          if (note) { note.textContent = 'Write a few words first.'; note.classList.add('is-bad'); }
          if (input) input.focus();
          return;
        }
        const topic = cleanTopic(topicSel ? topicSel.value : 'other');
        const entry = { topic, text, at: new Date().toISOString() };
        if (linkedGame) { entry.gameId = linkedGame.id; entry.gameTitle = linkedGame.title; }
        const savedNow = changeSaved((s) => {
          const list = cleanNotes(s.helpFeedback);
          list.unshift(entry);
          s.helpFeedback = list.slice(0, MAX_NOTES);
          return true;
        });
        if (!savedNow) {
          if (note) { note.textContent = 'The note could not be saved. Check that this browser lets the site save data.'; note.classList.add('is-bad'); }
          return;
        }
        if (input) input.value = '';
        sentCount += 1;
        if (note) { note.textContent = 'Sent. Saved on this device. Nothing left this browser.'; note.classList.remove('is-bad'); }
        if (savedSlot) savedSlot.innerHTML = notesHTML(cleanNotes(savedNow.helpFeedback));
        toast('Feedback saved on this device.', { icon: 'check' });
      };
      form.addEventListener('click', onSave);
      return () => { form.removeEventListener('click', onSave); cleanupSearch(); };
    },
  };
}
