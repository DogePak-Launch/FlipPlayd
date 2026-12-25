// FlipPlayd — "Your review" card on the game page, and the "Your reviews" list on your profile.
// A review is one text of 1 to 280 characters for one game. It is saved in the site store
// in state.reviews[gameId] as { text, at }, which is the key the site already uses for
// reviews. Favorites, library, ratings and other data are not touched. Old review records
// with a "body" field are still read. Bad data is ignored and the card still works.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { store } from '../store.js';
import { readProfileName, displayAuthor } from './profile-name.js';

export const REVIEW_MAX = 280;
export const PREVIEW_MAX = 110;

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, REVIEW_MAX);
}

/* One saved record to { text, at }, or null when the record has no text. */
function cleanRecord(record) {
  try {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
    let text = record.text;
    if (typeof text !== 'string') text = record.body;
    text = cleanText(text);
    if (!text) return null;
    return { text, at: typeof record.at === 'string' ? record.at : '', author: typeof record.author === 'string' ? record.author.trim().slice(0, 24) : '' };
  } catch (err) {
    return null;
  }
}

/* All saved reviews as { gameId: { text, at } }. Never throws: bad data gives {}. */
export function readReviews() {
  let raw = null;
  try {
    raw = store.state ? store.state.reviews : null;
  } catch (err) {
    return {};
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  Object.keys(raw).forEach((id) => {
    const record = cleanRecord(raw[id]);
    if (id && record) out[id] = record;
  });
  return out;
}

/* The saved review for one game (null when the player has not written one). */
export function reviewFor(gameId) {
  if (!gameId) return null;
  return readReviews()[gameId] || null;
}

/* Saved reviews in the order the player wrote them, newest first. */
export function reviewedEntries() {
  const map = readReviews();
  return Object.keys(map)
    .filter((id) => GAME_MAP[id])
    .map((id) => ({ game: GAME_MAP[id], text: map[id].text }))
    .reverse();
}

/* Save, change or remove the review of one game. Only the reviews key changes. */
export function setReview(gameId, text) {
  if (!gameId || typeof gameId !== 'string') return null;
  const clean = cleanText(text);
  store.update((state) => {
    const next = {};
    const current = state.reviews;
    if (current && typeof current === 'object' && !Array.isArray(current)) {
      Object.keys(current).forEach((id) => {
        if (id && id !== gameId && current[id]) next[id] = current[id];
      });
    }
    if (clean) next[gameId] = { text: clean, at: new Date().toISOString(), author: readProfileName() };
    state.reviews = next;
  }, { silent: true });
  /* A new review can unlock the "First review" badge. */
  if (clean) import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
  /* Tell the Ratings & reviews panel on the game page to redraw its list. */
  try { window.dispatchEvent(new CustomEvent('flipplayd:reviews-changed')); } catch (err) { /* ignore */ }
  return clean ? (readReviews()[gameId] || null) : null;
}

/* True when this device marked the saved review of a game as helpful. One vote per review. */
export function isReviewHelpful(gameId) {
  try {
    const map = store.state && store.state.reviewHelpful;
    return Boolean(gameId && map && typeof map === 'object' && map[gameId]);
  } catch (err) {
    return false;
  }
}

/* The helpful count of a saved review: 1 when this device voted, otherwise 0. */
export function reviewHelpfulCount(gameId) {
  return isReviewHelpful(gameId) ? 1 : 0;
}

/* Short text for the profile list: long text is cut and ends with "...". */
export function shorten(text, max = PREVIEW_MAX) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/* ---------- Game page card ---------- */

function savedHTML(review, helped = false) {
  return `
            <div class="gd-rev-saved">
              <p class="gd-rev-label">${icon('message')}Your review</p>
              <p class="gd-rev-text" data-rev-text>${esc(review.text)}</p>
              <p class="gd-rev-meta">${esc(displayAuthor(review.author))} · ${esc(review.at ? `Saved on this device · ${timeText(review.at)}` : 'Saved on this device')}</p>
              <div class="gd-rev-btns">
                <button class="gd-rev-btn gd-rev-helpful${helped ? ' is-active' : ''}" type="button" data-rev-helpful aria-pressed="${helped}" aria-label="Mark this review as helpful">${icon('check')} Helpful <span data-rev-helpful-count>${helped ? 1 : 0}</span></button>
                <button class="gd-rev-btn gd-rev-btn--main" type="button" data-rev-edit>${icon('edit')}Edit</button>
                <button class="gd-rev-btn gd-rev-btn--danger" type="button" data-rev-delete>${icon('trash')}Delete</button>
              </div>
            </div>`;
}

function timeText(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (err) {
    return '';
  }
}

/* Small card under the "Your rating" card. */
export function reviewCardHTML(game, saved = reviewFor(game && game.id)) {
  if (!game || !game.id) return '';
  const id = `gd-rev-input-${esc(game.id)}`;
  return `
        <section class="gd-rev" data-gd-rev data-game="${esc(game.id)}" aria-labelledby="gd-rev-title">
          <h2 class="gd-rev-title" id="gd-rev-title">${icon('message')}Your review</h2>
          <div class="gd-rev-saved" data-rev-saved${saved ? '' : ' hidden'}>${saved ? savedHTML(saved).trim() : ''}</div>
          <div class="gd-rev-confirm" data-rev-confirm role="alertdialog" aria-labelledby="gd-rev-confirm-text" hidden>
            <p id="gd-rev-confirm-text">${icon('trash')}Delete your review?</p>
            <div class="gd-rev-btns">
              <button class="gd-rev-btn gd-rev-btn--danger-solid" type="button" data-rev-yes>Yes</button>
              <button class="gd-rev-btn" type="button" data-rev-no>No</button>
            </div>
          </div>
          <form class="gd-rev-form" data-rev-form novalidate${saved ? ' hidden' : ''}>
            <label class="sr-only" for="${id}">Write a review for ${esc(game.title)}</label>
            <textarea class="gd-rev-input" id="${id}" name="review" rows="3" maxlength="${REVIEW_MAX}" placeholder="Tell other players what you think of ${esc(game.title)}..." data-rev-input aria-describedby="gd-rev-count-${esc(game.id)}"></textarea>
            <div class="gd-rev-row">
              <span class="gd-rev-count" id="gd-rev-count-${esc(game.id)}" data-rev-count aria-live="polite">0/${REVIEW_MAX}</span>
              <div class="gd-rev-btns">
                <button class="gd-rev-btn gd-rev-btn--main" type="submit" data-rev-post disabled aria-disabled="true">${icon('send')}<span data-rev-post-label>Post review</span></button>
                <button class="gd-rev-btn" type="button" data-rev-clear>Cancel</button>
              </div>
            </div>
          </form>
          <p class="gd-rev-msg" data-rev-msg role="status" aria-live="polite"></p>
        </section>`;
}

/* Card behavior: post, edit, delete with a Yes/No question, a live counter, no empty posts. */
export function mountReviewCard(scope, game) {
  const card = scope && scope.querySelector ? scope.querySelector('[data-gd-rev]') : null;
  if (!card || !game || !game.id) return () => {};
  const form = card.querySelector('[data-rev-form]');
  const input = card.querySelector('[data-rev-input]');
  const count = card.querySelector('[data-rev-count]');
  const post = card.querySelector('[data-rev-post]');
  const postLabel = card.querySelector('[data-rev-post-label]');
  const clear = card.querySelector('[data-rev-clear]');
  const savedBox = card.querySelector('[data-rev-saved]');
  const confirmBox = card.querySelector('[data-rev-confirm]');
  const msg = card.querySelector('[data-rev-msg]');
  let saved = reviewFor(game.id);
  let helped = isReviewHelpful(game.id);
  let editing = false;

  const length = () => cleanText(input ? input.value : '').length;
  const setMsg = (text, tone = '') => {
    if (!msg) return;
    msg.textContent = text || '';
    msg.classList.toggle('is-error', tone === 'error');
    msg.classList.toggle('is-ok', tone === 'ok');
  };
  const paintCount = () => {
    if (count) count.textContent = `${length()}/${REVIEW_MAX}`;
    const ok = length() > 0;
    if (post) {
      post.disabled = !ok;
      post.setAttribute('aria-disabled', ok ? 'false' : 'true');
    }
  };
  const paint = () => {
    const showSaved = Boolean(saved) && !editing;
    if (savedBox) {
      savedBox.hidden = !showSaved;
      savedBox.innerHTML = showSaved ? savedHTML(saved, helped).trim() : '';
    }
    if (form) form.hidden = Boolean(saved) && !editing;
    if (confirmBox) confirmBox.hidden = true;
    if (postLabel) postLabel.textContent = editing && saved ? 'Save changes' : 'Post review';
    if (clear) clear.textContent = editing && saved ? 'Cancel' : 'Clear';
    card.classList.toggle('is-editing', Boolean(editing && saved));
    /* The thanks line lives in the saved block, so it goes when Edit opens the form. */
    if (Boolean(saved) && editing) setMsg('');
    paintCount();
  };
  const fillSaved = () => {
    /* Edit loads the saved text back into the text area. */
    if (input) {
      input.value = saved ? saved.text : '';
      try { input.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
    paintCount();
  };
  const focusIn = (sel) => {
    const el = card.querySelector(sel);
    if (el) try { el.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const text = cleanText(input ? input.value : '');
    if (!text) {
      setMsg('Write something first. An empty review cannot be posted.', 'error');
      paintCount();
      return;
    }
    const wasEdit = editing && saved;
    saved = setReview(game.id, text);
    editing = false;
    if (input) input.value = '';
    paint();
    setMsg(wasEdit ? 'Your review is saved on this device.' : 'Thanks! Your review is posted on this device.', 'ok');
    focusIn('[data-rev-edit]');
  };
  const onInput = () => {
    setMsg('');
    paintCount();
  };
  const onClear = () => {
    if (editing && saved) {
      /* Cancel an edit: keep the saved review as it was. */
      editing = false;
      if (input) input.value = '';
      paint();
      setMsg('');
      return;
    }
    if (input) input.value = '';
    paintCount();
    setMsg('');
    try { if (input) input.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
  };
  const onClick = (event) => {
    const t = event.target && event.target.closest ? event.target.closest('[data-rev-edit], [data-rev-delete], [data-rev-yes], [data-rev-no], [data-rev-helpful]') : null;
    if (!t || !card.contains(t)) return;
    if (t.hasAttribute('data-rev-helpful')) {
      /* One Helpful vote per review on this device. Press again to take it back. */
      store.update((s) => {
        if (!s.reviewHelpful || typeof s.reviewHelpful !== 'object') s.reviewHelpful = {};
        if (s.reviewHelpful[game.id]) delete s.reviewHelpful[game.id];
        else s.reviewHelpful[game.id] = true;
      }, { silent: true });
      helped = isReviewHelpful(game.id);
      const btn = card.querySelector('[data-rev-helpful]');
      if (btn) {
        btn.classList.toggle('is-active', helped);
        btn.setAttribute('aria-pressed', String(helped));
        const countEl = btn.querySelector('[data-rev-helpful-count]');
        if (countEl) countEl.textContent = helped ? '1' : '0';
      }
      return;
    }
    if (t.hasAttribute('data-rev-edit')) {
      editing = true;
      setMsg('');
      paint();
      fillSaved();
      return;
    }
    if (t.hasAttribute('data-rev-delete')) {
      /* Ask "Delete your review?" with Yes and No. */
      if (confirmBox) confirmBox.hidden = false;
      setMsg('');
      focusIn('[data-rev-no]');
      return;
    }
    if (t.hasAttribute('data-rev-no')) {
      if (confirmBox) confirmBox.hidden = true;
      focusIn('[data-rev-delete]');
      return;
    }
    if (t.hasAttribute('data-rev-yes')) {
      saved = setReview(game.id, '');
      editing = false;
      if (input) input.value = '';
      paint();
      setMsg('Your review is deleted.', '');
      try { if (input) input.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  };

  if (form) form.addEventListener('submit', onSubmit);
  if (input) input.addEventListener('input', onInput);
  if (clear) clear.addEventListener('click', onClear);
  card.addEventListener('click', onClick);
  paint();
  return () => {
    if (form) form.removeEventListener('submit', onSubmit);
    if (input) input.removeEventListener('input', onInput);
    if (clear) clear.removeEventListener('click', onClear);
    card.removeEventListener('click', onClick);
  };
}

/* ---------- Profile: "Your reviews" ---------- */

/* The section for your own profile. Returns '' when there are no reviews, so it stays hidden. */
export function reviewedSectionHTML() {
  const entries = reviewedEntries();
  if (!entries.length) return '';
  return `
            <section class="panel profile-panel" aria-labelledby="profile-reviews-title" data-profile-reviews>
              <div class="panel-title-row"><h2 id="profile-reviews-title">${icon('message')} Your reviews</h2><span class="demo-tag">${entries.length} review${entries.length === 1 ? '' : 's'} · saved in this browser</span></div>
              <div class="mini-games">${entries.map(({ game, text }) => `<a class="mini-game mini-review" href="#/game/${esc(game.id)}" data-reviewed-game="${esc(game.id)}"><span class="mini-game-art placeholder-art" aria-hidden="true"></span><span><strong>${esc(game.title)}</strong><small class="mini-review-text" data-review-preview>${esc(shorten(text))}</small></span></a>`).join('')}</div>
              <p class="section-fineprint">${icon('info')} Your reviews stay in this browser. Tap a game to open its page and edit or delete your review.</p>
            </section>`;
}
