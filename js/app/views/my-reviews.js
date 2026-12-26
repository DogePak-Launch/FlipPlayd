// FlipPlayd — My reviews page (#/reviews).
// Every review you left (state.reviews in flipplayd:site:v1) with the game, your stars
// (state.ratings), the date and the text. Each one has Edit and Delete buttons.
// A count sits at the top. With no reviews, an empty state links to Discover.
// Reviews and ratings are saved with the same helpers the game page uses.

import { esc, icon, pageHead, fmtDate, plural, genreOf } from '../ui.js';
import { syncFromStorage } from '../store.js';
import { GAME_MAP } from '../data/games.js';
import { readReviews, setReview, REVIEW_MAX, isReviewHelpful } from './game-review.js';
import { readReplies, revSortFor, setRevSort } from './game-reviews-panel.js';
import { store } from '../store.js';
import { readRatings, starsText } from './game-rating.js';
import { displayAuthor } from './profile-name.js';
import { toast } from '../toast.js';

/* Every saved review with its game and rating, newest first (the saved order, last first). */
export function myReviewEntries() {
  const reviews = readReviews();
  const ratings = readRatings();
  return Object.keys(reviews)
    .filter((id) => GAME_MAP[id])
    .map((id) => ({ id, game: GAME_MAP[id], text: reviews[id].text, at: reviews[id].at || '', author: displayAuthor(reviews[id].author), stars: ratings[id] || 0 }))
    .reverse();
}

/* Sort chips on this page. The choice is saved in the same key the game page uses,
   flipplayd:revsort:v1, under the page id "my-reviews" (game ids stay unchanged). */
export const MY_REVIEWS_SORT_ID = 'my-reviews';
const MR_SORTS = [
  { id: 'newest', label: 'Newest' },
  { id: 'rating', label: 'Highest rated' },
  { id: 'helpful', label: 'Most helpful' },
];
const MR_SORT_IDS = MR_SORTS.map((s) => s.id);

export function readMyReviewsSort() {
  const id = revSortFor(MY_REVIEWS_SORT_ID);
  return MR_SORT_IDS.includes(id) ? id : 'newest';
}

/* Newest first, highest stars first, or most helpful first. Equal values keep newest first. */
function sortEntries(entries, sort = 'newest') {
  const list = entries.slice();
  const time = (e) => { const t = Date.parse(e.at); return Number.isFinite(t) ? t : 0; };
  if (sort === 'rating') list.sort((a, b) => (b.stars - a.stars) || (time(b) - time(a)));
  else if (sort === 'helpful') list.sort((a, b) => ((isReviewHelpful(b.id) ? 1 : 0) - (isReviewHelpful(a.id) ? 1 : 0)) || (time(b) - time(a)));
  else list.sort((a, b) => time(b) - time(a));
  return list;
}

/* Games that have a saved review, in list order. The genre label tells same-name games apart. */
function reviewedGames(entries) {
  const seen = new Set();
  const out = [];
  entries.forEach((e) => {
    if (seen.has(e.id)) return;
    seen.add(e.id);
    out.push({ id: e.id, label: `${e.game.title} · ${genreOf(e.game.genre).label}` });
  });
  return out;
}

/* Sort chips and a game filter that lists only the games you reviewed. */
function controlsHTML(entries, sort, gameId) {
  const games = reviewedGames(entries);
  return `
    <div class="mr-controls" data-review-controls>
      <div class="mr-sort" role="group" aria-label="Sort your reviews">
        <span class="mr-control-label">${icon('sort')} Sort</span>
        ${MR_SORTS.map((s) => `<button class="chip chip-sm sbar-cat mr-sort-btn${s.id === sort ? ' is-active' : ''}" type="button" data-review-sort="${s.id}" aria-pressed="${s.id === sort}">${esc(s.label)}</button>`).join('')}
      </div>
      <label class="mr-filter"><span class="mr-control-label">${icon('gamepad')} Game</span><span class="sr-only">Show reviews for one game</span>
        <select class="input input-select input-sm" data-review-game-filter aria-label="Show reviews for one game">
          <option value="all"${gameId === 'all' ? ' selected' : ''}>All reviewed games</option>
          ${games.map((g) => `<option value="${esc(g.id)}"${gameId === g.id ? ' selected' : ''}>${esc(g.label)}</option>`).join('')}
        </select>
      </label>
    </div>`;
}

function starsHTML(stars, title) {
  let out = '';
  for (let n = 1; n <= 5; n += 1) out += `<span class="mr-star${n <= stars ? ' is-on' : ''}" aria-hidden="true">${icon(n <= stars ? 'star-fill' : 'star')}</span>`;
  return stars ? `<span class="mr-stars" title="${esc(title)}" aria-label="${esc(title)}">${out}</span>` : '';
}

function dateText(iso) {
  if (!iso) return 'Saved on this device';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Saved on this device';
  return `Written ${fmtDate(iso)}`;
}

/* Your saved reply for this game, under the review, with the game name and a link to the game page. */
function replyHTML(e) {
  const reply = readReplies()[e.id];
  if (!reply) return '';
  const when = reply.at ? ` · ${fmtDate(reply.at)}` : '';
  return `<div class="mr-reply" data-review-reply><p class="mr-reply-label">${icon('message')} Your reply on <a class="mr-reply-game" href="#/game/${esc(e.game.id)}" data-review-reply-game>${esc(e.game.title)}</a><span class="mr-reply-date">${esc(when)}</span></p><p class="mr-reply-text" data-review-reply-text>${esc(reply.text)}</p></div>`;
}

function cardHTML(e, index) {
  const title = starsText(e.stars);
  const helped = isReviewHelpful(e.id);
  return `<li class="mr-card panel" data-review="${esc(e.id)}">
      <a class="mr-thumb placeholder-art" href="#/game/${esc(e.game.id)}" aria-label="Open ${esc(e.game.title)}"></a>
      <div class="mr-body">
        <div class="mr-top">
          <a class="mr-game" href="#/game/${esc(e.game.id)}">${esc(e.game.title)}</a>
          <span class="mr-meta">${starsHTML(e.stars, title)}${e.stars ? `<span class="mr-stars-text">${esc(title)}</span>` : '<span class="mr-stars-text">Not rated</span>'}<span class="mr-dot" aria-hidden="true">·</span><span class="mr-author" data-review-author>${esc(e.author)}</span><span class="mr-dot" aria-hidden="true">·</span><time datetime="${esc(e.at)}">${esc(dateText(e.at))}</time></span>
        </div>
        <p class="mr-text" data-review-text>${esc(e.text)}</p>
        ${replyHTML(e)}
        <form class="mr-edit" data-review-edit-form hidden>
          <label class="sr-only" for="mr-edit-${esc(e.id)}">Edit your review for ${esc(e.game.title)}</label>
          <textarea class="input gr-textarea" id="mr-edit-${esc(e.id)}" rows="3" maxlength="${REVIEW_MAX}" data-review-edit-input>${esc(e.text)}</textarea>
          <div class="mr-edit-row">
            <span class="mr-count" data-review-edit-count>${e.text.length}/${REVIEW_MAX}</span>
            <span class="mr-edit-btns"><button class="btn btn-primary btn-sm" type="submit">${icon('check')} Save</button><button class="btn btn-ghost btn-sm" type="button" data-review-cancel>${icon('x')} Cancel</button></span>
          </div>
        </form>
        <p class="mr-err" data-review-err role="alert" hidden></p>
        <div class="mr-actions">
          <button class="btn btn-ghost btn-sm mr-helpful${helped ? ' is-active' : ''}" type="button" data-review-helpful aria-pressed="${helped}" aria-label="Mark this review as helpful">${icon('check')} Helpful <span data-review-helpful-count>${helped ? 1 : 0}</span></button>
          <button class="btn btn-ghost btn-sm" type="button" data-review-edit>${icon('edit')} Edit</button>
          <button class="btn btn-danger-ghost btn-sm" type="button" data-review-delete>${icon('trash')} Delete</button>
          <span class="mr-undo" data-review-undo hidden>${icon('check')} Review deleted.</span>
        </div>
      </div>
    </li>`;
}

/* Shared header: title, count, empty state, list. */
export function reviewsView() {
  /* Read the saved data again, so a review written on a game page or in another tab shows here. */
  syncFromStorage();
  const entries = myReviewEntries();
  const count = entries.length;
  const head = pageHead({
    eyebrow: `${icon('message')} MY REVIEWS`,
    title: 'My reviews',
    desc: 'Every rating and review you left, saved in this browser. Edit or delete any of them here.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('compass')} Discover games</a>`,
  });
  const pageSort = readMyReviewsSort();
  const sortedEntries = sortEntries(entries, pageSort);
  const countHTML = `<p class="mr-count-line" data-review-count-line>${icon('message')} <strong data-review-count>${count}</strong> ${count === 1 ? 'review' : 'reviews'} written · ${plural(count, 'game', 'games')} reviewed</p>`;
  const listWrap = (list, n) => (n
    ? `<ul class="mr-list" data-review-list>${list.map(cardHTML).join('')}</ul>`
    : `<div class="empty-state mr-empty" data-review-empty>
        <span class="empty-icon">${icon('message')}</span>
        <h2>No reviews yet</h2>
        <p>You have not rated or reviewed a game yet. Open a game you played, tap the stars and write a short review. It shows up here.</p>
        <div class="empty-actions"><a class="btn btn-primary" href="#/discover">${icon('compass')} Go to Discover</a></div>
      </div>`);
  const html = `
  <div class="page page--mr">
    ${head}
    <div data-review-controls-wrap>${count ? controlsHTML(sortedEntries, pageSort, 'all') : ''}</div>
    <div data-review-count-wrap>${countHTML}</div>
    <div data-review-list-wrap>${listWrap(sortedEntries, count)}</div>
  </div>`;

  return {
    title: 'My Reviews',
    html,
    mount(root) {
      const countWrap = root && root.querySelector('[data-review-count-wrap]');
      const listWrapEl = root && root.querySelector('[data-review-list-wrap]');
      const controlsWrapEl = root && root.querySelector('[data-review-controls-wrap]');
      if (!countWrap || !listWrapEl) return undefined;
      let gameFilter = 'all';
      const paint = () => {
        const all = myReviewEntries();
        const games = reviewedGames(all);
        if (gameFilter !== 'all' && !games.some((g) => g.id === gameFilter)) gameFilter = 'all';
        const sort = readMyReviewsSort();
        const shown = sortEntries(gameFilter === 'all' ? all : all.filter((e) => e.id === gameFilter), sort);
        if (controlsWrapEl) controlsWrapEl.innerHTML = all.length ? controlsHTML(all, sort, gameFilter) : '';
        const activeGame = gameFilter === 'all' ? null : games.find((g) => g.id === gameFilter);
        const note = activeGame ? ` · showing ${shown.length} for ${esc(activeGame.label)}` : '';
        countWrap.innerHTML = `<p class="mr-count-line" data-review-count-line>${icon('message')} <strong data-review-count>${all.length}</strong> ${all.length === 1 ? 'review' : 'reviews'} written · ${plural(all.length, 'game', 'games')} reviewed<span data-review-filter-note>${note}</span></p>`;
        listWrapEl.innerHTML = listWrap(shown, shown.length);
      };
      const onControlsClick = (event) => {
        const btn = event.target && event.target.closest ? event.target.closest('[data-review-sort]') : null;
        if (!btn) return;
        const next = btn.dataset.reviewSort;
        if (!MR_SORT_IDS.includes(next)) return;
        setRevSort(MY_REVIEWS_SORT_ID, next);
        paint();
        const again = controlsWrapEl && controlsWrapEl.querySelector('[data-review-sort].is-active');
        if (again) try { again.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      };
      const onControlsChange = (event) => {
        const sel = event.target && event.target.closest ? event.target.closest('[data-review-game-filter]') : null;
        if (!sel) return;
        gameFilter = sel.value || 'all';
        paint();
        const again = controlsWrapEl && controlsWrapEl.querySelector('[data-review-game-filter]');
        if (again) try { again.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      };
      if (controlsWrapEl) {
        controlsWrapEl.addEventListener('click', onControlsClick);
        controlsWrapEl.addEventListener('change', onControlsChange);
      }
      const onEdit = (card) => {
        const id = card.dataset.review;
        const entry = myReviewEntries().find((e) => e.id === id);
        if (!entry) return;
        const text = card.querySelector('[data-review-text]');
        const form = card.querySelector('[data-review-edit-form]');
        const input = card.querySelector('[data-review-edit-input]');
        if (!form || !input) return;
        input.value = entry.text;
        if (text) text.hidden = true;
        form.hidden = false;
        card.classList.add('is-editing');
        const countEl = form.querySelector('[data-review-edit-count]');
        if (countEl) countEl.textContent = `${entry.text.length}/${REVIEW_MAX}`;
        try { input.focus({ preventScroll: true }); input.setSelectionRange(input.value.length, input.value.length); } catch (err) { /* ignore */ }
      };
      const onCancel = (card) => {
        const text = card.querySelector('[data-review-text]');
        const form = card.querySelector('[data-review-edit-form]');
        if (form) form.hidden = true;
        if (text) text.hidden = false;
        card.classList.remove('is-editing');
        const err = card.querySelector('[data-review-err]');
        if (err) err.hidden = true;
        const btn = card.querySelector('[data-review-edit]');
        if (btn) try { btn.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      };
      const onSave = (card) => {
        const id = card.dataset.review;
        const form = card.querySelector('[data-review-edit-form]');
        const input = card.querySelector('[data-review-edit-input]');
        const err = card.querySelector('[data-review-err]');
        const value = input ? String(input.value || '').replace(/\r\n?/g, '\n').trim() : '';
        if (!value) {
          if (err) { err.textContent = 'Write something first. A review cannot be empty.'; err.hidden = false; }
          if (input) try { input.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
          return;
        }
        setReview(id, value);
        /* Redraw, then mark the saved review and put focus on its Edit button. */
        paint();
        const savedCard = listWrapEl.querySelector(`[data-review="${CSS.escape(id)}"]`);
        if (savedCard) {
          const savedText = savedCard.querySelector('[data-review-text]');
          if (savedText) savedText.textContent = value;
          savedCard.classList.add('is-just-saved');
          const btn = savedCard.querySelector('[data-review-edit]');
          if (btn) try { btn.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        }
        toast('Your review is updated.', { icon: 'check' });
      };
      const onDelete = (card) => {
        const id = card.dataset.review;
        const entry = myReviewEntries().find((e) => e.id === id);
        setReview(id, '');
        paint();
        const list = myReviewEntries();
        const nextBtn = listWrapEl.querySelector('[data-review-edit]');
        if (nextBtn) try { nextBtn.focus({ preventScroll: true }); } catch (e) { /* ignore */ } else {
          const link = listWrapEl.querySelector('a[href="#/discover"]');
          if (link) try { link.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        }
        toast(entry ? `Deleted your review of ${entry.game.title}.` : 'Your review is deleted.', { icon: 'trash' });
      };
      const onClick = (event) => {
        const t = event.target;
        if (!t || !t.closest) return;
        const card = t.closest('[data-review]');
        if (!card) return;
        const btn = t.closest('[data-review-edit], [data-review-delete], [data-review-cancel], [data-review-helpful]');
        if (!btn) return;
        if (btn.hasAttribute('data-review-helpful')) {
          /* One Helpful vote per review on this device. Press again to take it back. */
          const gid = card.dataset.review;
          store.update((s) => {
            if (!s.reviewHelpful || typeof s.reviewHelpful !== 'object') s.reviewHelpful = {};
            if (s.reviewHelpful[gid]) delete s.reviewHelpful[gid];
            else s.reviewHelpful[gid] = true;
          }, { silent: true });
          const on = isReviewHelpful(gid);
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', String(on));
          const c = btn.querySelector('[data-review-helpful-count]');
          if (c) c.textContent = on ? '1' : '0';
          return;
        }
        if (btn.hasAttribute('data-review-edit')) onEdit(card);
        else if (btn.hasAttribute('data-review-delete')) onDelete(card);
        else if (btn.hasAttribute('data-review-cancel')) onCancel(card);
      };
      const onInput = (event) => {
        const input = event.target.closest ? event.target.closest('[data-review-edit-input]') : null;
        if (!input) return;
        const card = input.closest('[data-review]');
        const countEl = card ? card.querySelector('[data-review-edit-count]') : null;
        if (countEl) countEl.textContent = `${input.value.length}/${REVIEW_MAX}`;
        const err = card ? card.querySelector('[data-review-err]') : null;
        if (err) err.hidden = true;
      };
      const onSubmit = (event) => {
        const form = event.target.closest ? event.target.closest('[data-review-edit-form]') : null;
        if (!form) return;
        event.preventDefault();
        const card = form.closest('[data-review]');
        if (card) onSave(card);
      };
      listWrapEl.addEventListener('click', onClick);
      listWrapEl.addEventListener('input', onInput);
      listWrapEl.addEventListener('submit', onSubmit);
      return () => {
        listWrapEl.removeEventListener('click', onClick);
        listWrapEl.removeEventListener('input', onInput);
        listWrapEl.removeEventListener('submit', onSubmit);
        if (controlsWrapEl) {
          controlsWrapEl.removeEventListener('click', onControlsClick);
          controlsWrapEl.removeEventListener('change', onControlsChange);
        }
      };
    },
  };
}

/* Used by other views: the number of saved reviews. */
export function reviewCount() {
  return myReviewEntries().length;
}
