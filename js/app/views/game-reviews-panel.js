// FlipPlayd — "Ratings & reviews" panel on the game page.
// Sort saved reviews (Newest / Most helpful / Highest rated), filter by stars, and show a
// star breakdown bar (5 to 1) from the saved ratings. The sort choice for each game is kept
// in flipplayd:revsort:v1 as { "<gameId>": "newest" | "helpful" | "rating" }.
// Reviews and ratings come from the data the site already saves. Nothing here changes saved data.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { readReviews, reviewHelpfulCount } from './game-review.js';
import { ratingFor } from './game-rating.js';
import { readProfileName, displayAuthor } from './profile-name.js';
import { openModal, closeModal } from '../modals.js';

export const REVSORT_KEY = 'flipplayd:revsort:v1';

/* Reported reviews: saved in this browser only, under flipplayd:reports:v1 as a list of
   { key: "<gameId>::<author>", reason, at: ISO time }. Older saved data holds plain key
   strings; it still loads and shows an empty reason and date. Reported reviews stay hidden
   behind "Show reported". Undo report removes one entry again. */
export const REPORTS_KEY = 'flipplayd:reports:v1';
export const REPORT_REASONS = [
  'Bullying or harassment',
  'Scam or spam',
  'Inappropriate content',
  'Breaking community rules',
  'Something else',
];

function reviewKey(row) {
  return `${String((row && row.gameId) || '')}::${String((row && row.author) || '')}`;
}

/* Every report as { key, reason, at }, in the order they were saved. Bad data gives []. */
export function readReportEntries() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(REPORTS_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const out = [];
    parsed.forEach((item) => {
      let entry = null;
      if (typeof item === 'string' && item) entry = { key: item, reason: '', at: '' };
      else if (item && typeof item === 'object' && typeof item.key === 'string' && item.key) {
        entry = {
          key: item.key,
          reason: typeof item.reason === 'string' ? item.reason.slice(0, 80) : '',
          at: typeof item.at === 'string' ? item.at.slice(0, 40) : '',
        };
      }
      if (!entry || seen.has(entry.key)) return;
      seen.add(entry.key);
      out.push(entry);
    });
    return out;
  } catch (err) {
    return [];
  }
}

function writeReportEntries(list) {
  try { window.localStorage.setItem(REPORTS_KEY, JSON.stringify(list)); return true; } catch (err) { return false; }
}

/* Every reported review key. Bad data gives []. */
export function readReports() {
  return readReportEntries().map((e) => e.key);
}

/* Save one reported review key with a reason and the time of the report. Returns { ok, already }. */
export function reportReview(key, reason = '') {
  if (!key || typeof key !== 'string') return { ok: false, already: false };
  const list = readReportEntries();
  if (list.some((e) => e.key === key)) return { ok: true, already: true };
  const cleanReason = typeof reason === 'string' ? reason.slice(0, 80) : '';
  const ok = writeReportEntries([...list, { key, reason: cleanReason, at: new Date().toISOString() }]);
  return { ok, already: false };
}

/* Remove one report, so the review shows up again. Returns { ok, removed }. */
export function undoReport(key) {
  if (!key || typeof key !== 'string') return { ok: false, removed: false };
  const list = readReportEntries();
  const next = list.filter((e) => e.key !== key);
  if (next.length === list.length) return { ok: true, removed: false };
  return { ok: writeReportEntries(next), removed: true };
}

/* True when a review was written by this player (author is empty, "You" or the profile name). */
function reviewIsMine(row) {
  return displayAuthor(row && row.author) === readProfileName();
}

/* Replies to reviews: saved in this browser only, under flipplayd:reviewreplies:v1
   as { "<gameId>": { text, at } }. Bad data is ignored. */
export const REPLIES_KEY = 'flipplayd:reviewreplies:v1';
export const REPLY_MAX = 280;

function cleanReplyText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, REPLY_MAX);
}

/* Every saved reply as { gameId: { text, at } }. Never throws: bad data gives {}. */
export function readReplies() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(REPLIES_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out = {};
    Object.keys(parsed).forEach((id) => {
      const rec = parsed[id];
      if (!id || !rec || typeof rec !== 'object' || Array.isArray(rec)) return;
      const text = cleanReplyText(rec.text);
      if (text) out[id] = { text, at: typeof rec.at === 'string' ? rec.at : '' };
    });
    return out;
  } catch (err) {
    return {};
  }
}

/* The saved reply for one game, or null. */
export function replyFor(gameId) {
  if (!gameId) return null;
  return readReplies()[gameId] || null;
}

/* Save, change or remove the reply for one game. Only the replies key changes. */
export function setReply(gameId, text) {
  if (!gameId || typeof gameId !== 'string') return null;
  const clean = cleanReplyText(text);
  const next = readReplies();
  if (clean) next[gameId] = { text: clean, at: new Date().toISOString() };
  else delete next[gameId];
  try { window.localStorage.setItem(REPLIES_KEY, JSON.stringify(next)); } catch (err) { /* storage unavailable */ }
  /* A saved reply can unlock the "Review reply" badge. */
  if (clean) import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
  return clean ? next[gameId] : null;
}

function replyTimeText(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
  } catch (err) {
    return '';
  }
}

/* The reply block under one review: Reply button, saved reply with You + time, or the form. */
function replyBlockHTML(gameId, reply, editing) {
  if (editing) {
    const id = `gdr-reply-input-${esc(gameId)}`;
    return `
      <div class="gdr-reply-form" data-gdr-reply-form>
        <label class="sr-only" for="${id}">Reply to this review</label>
        <textarea class="input gdr-reply-input" id="${id}" rows="2" maxlength="${REPLY_MAX}" placeholder="Write a reply…" data-gdr-reply-input>${esc(reply ? reply.text : '')}</textarea>
        <div class="gdr-reply-actions">
          <button class="btn btn-primary btn-sm" type="button" data-gdr-reply-save>${icon('check')} Save reply</button>
          <button class="btn btn-ghost btn-sm" type="button" data-gdr-reply-cancel>Cancel</button>
        </div>
      </div>`;
  }
  if (reply) {
    return `
      <div class="gdr-reply" data-gdr-reply>
        <div class="gdr-reply-head"><span class="gdr-reply-who">${icon('message')} You</span><small class="gdr-reply-time" data-gdr-reply-time>${esc(replyTimeText(reply.at))}</small></div>
        <p class="gdr-reply-text" data-gdr-reply-text>${esc(reply.text)}</p>
        <div class="gdr-reply-actions">
          <button class="gdr-reply-btn" type="button" data-gdr-reply-edit>${icon('edit')} Edit</button>
          <button class="gdr-reply-btn gdr-reply-btn--danger" type="button" data-gdr-reply-delete>${icon('trash')} Delete</button>
        </div>
      </div>`;
  }
  return `
      <div class="gdr-reply-box">
        <button class="gdr-reply-btn gdr-reply-btn--open" type="button" data-gdr-reply-open>${icon('message')} Reply</button>
      </div>`;
}
export const SORTS = [
  { id: 'newest', label: 'Newest' },
  { id: 'helpful', label: 'Most helpful' },
  { id: 'rating', label: 'Highest rated' },
];
const SORT_IDS = SORTS.map((s) => s.id);
export const STAR_FILTERS = [
  { value: '0', label: 'All stars' },
  { value: '5', label: '5 stars' },
  { value: '4', label: '4 stars' },
  { value: '3', label: '3 stars' },
  { value: '2', label: '2 stars' },
  { value: '1', label: '1 star' },
];

function readRawSorts() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(REVSORT_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

/* All saved review sorts as { gameId: sortId }. Bad entries are skipped. */
export function readRevSorts() {
  const raw = readRawSorts();
  const out = {};
  Object.keys(raw).forEach((id) => { if (id && SORT_IDS.includes(raw[id])) out[id] = raw[id]; });
  return out;
}

/* The saved sort for one game. Default is Newest. */
export function revSortFor(gameId) {
  const id = gameId ? readRevSorts()[gameId] : '';
  return SORT_IDS.includes(id) ? id : 'newest';
}

/* Save the sort for one game. Returns the saved sort id. */
export function setRevSort(gameId, sort) {
  if (!gameId || typeof gameId !== 'string' || !SORT_IDS.includes(sort)) return revSortFor(gameId);
  const next = { ...readRevSorts(), [gameId]: sort };
  try { window.localStorage.setItem(REVSORT_KEY, JSON.stringify(next)); } catch (err) { /* storage unavailable */ }
  return sort;
}

/* Star breakdown for a game from saved ratings: 5 rows, highest first. */
export function starBreakdown(gameId) {
  const stars = ratingFor(gameId);
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (stars) counts[stars] = 1;
  const total = stars ? 1 : 0;
  const rows = [5, 4, 3, 2, 1].map((n) => ({
    stars: n,
    count: counts[n],
    pct: total ? Math.round((counts[n] / total) * 100) : 0,
  }));
  return { total, average: stars, rows };
}

/* True when a review's game has this star rating. */
function matchesStars(gameId, stars) {
  return stars <= 0 || ratingFor(gameId) === stars;
}

/* The saved review for this game, sorted and filtered by stars (0 = all). */
export function reviewRowsFor(gameId, sort = 'newest', stars = 0) {
  const map = readReviews();
  const rows = Object.keys(map)
    .filter((id) => id === gameId && matchesStars(id, stars))
    .map((id) => {
      const record = map[id];
      return {
        gameId: id,
        text: record.text,
        at: record.at || '',
        author: record.author || '',
        stars: ratingFor(id),
        helpful: reviewHelpfulCount(id),
      };
    });
  const time = (r) => { const t = Date.parse(r.at); return Number.isFinite(t) ? t : 0; };
  if (sort === 'helpful') rows.sort((a, b) => (b.helpful - a.helpful) || (time(b) - time(a)));
  else if (sort === 'rating') rows.sort((a, b) => (b.stars - a.stars) || (time(b) - time(a)));
  else rows.sort((a, b) => time(b) - time(a));
  return rows;
}

function starsText(n) {
  return n ? `${n} / 5` : 'Not rated';
}

function dateText(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (err) {
    return '';
  }
}

function listHTML(gameId, sort, stars, editing = false, showReported = false) {
  const allRows = reviewRowsFor(gameId, sort, stars);
  const reports = readReports();
  const isReported = (r) => reports.includes(reviewKey(r));
  const reportedCount = allRows.filter(isReported).length;
  const rows = showReported ? allRows : allRows.filter((r) => !isReported(r));
  const toggle = reportedCount
    ? `<div class="gdr-reported-bar"><button class="gdr-reply-btn gdr-reported-toggle" type="button" data-gdr-show-reported aria-pressed="${showReported}">${icon('flag')} ${showReported ? 'Hide reported' : `Show reported (${reportedCount})`}</button></div>`
    : '';
  if (!rows.length) {
    const emptyText = reportedCount
      ? 'All reviews here are reported. Use Show reported to see them.'
      : (stars ? 'No saved reviews match that star filter.' : 'No saved reviews yet. Write a review above and it shows up here.');
    return `${toggle}<div class="gdr-empty" data-gdr-empty>${icon('message')}<span>${emptyText}</span></div>`;
  }
  const reply = replyFor(gameId);
  return `${toggle}<ul class="gdr-list" data-gdr-list>${rows.map((r) => {
    const reported = isReported(r);
    const key = reviewKey(r);
    const mine = reviewIsMine(r);
    return `
    <li class="gdr-item${reported ? ' is-reported' : ''}" data-gdr-item data-gdr-stars="${r.stars}" data-gdr-game="${esc(r.gameId)}"${reported ? ' data-gdr-reported="true"' : ''}>
      <div class="gdr-item-head">
        <strong class="gdr-title">${esc(GAME_TITLE(r.gameId))}</strong>
        <span class="gdr-stars" title="${esc(starsText(r.stars))}">${icon(r.stars ? 'star-fill' : 'star')} ${esc(starsText(r.stars))}</span>
      </div>
      <p class="gdr-text">${esc(r.text)}</p>
      <p class="gdr-meta">${esc(displayAuthor(r.author))}${r.at ? ` · ${esc(dateText(r.at))}` : ''} · ${r.helpful ? 'Marked helpful' : 'Not marked helpful yet'}</p>
      ${reported
    ? `<p class="gdr-reported-tag" data-gdr-reported-tag>${icon('flag')} Reported</p>`
    : (!mine ? `<div class="gdr-item-actions"><button class="gdr-report-btn" type="button" data-gdr-report="${esc(key)}" aria-label="Report this review">${icon('flag')} Report</button></div>` : '')}
      ${replyBlockHTML(r.gameId, reply, editing)}
    </li>`;
  }).join('')}</ul>`;
}

/* Game titles come from the catalog; kept in a small helper so this file stays easy to read. */
function GAME_TITLE(id) {
  return GAME_MAP[id] ? GAME_MAP[id].title : id;
}

export function reviewsPanelHTML(game) {
  if (!game || !game.id) return '';
  const sort = revSortFor(game.id);
  const bd = starBreakdown(game.id);
  const optionRow = (list, selected, attr) => list.map((o) => {
    const value = attr === 'data-gdr-sort' ? o.id : o.value;
    const label = o.label;
    return `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`;
  }).join('');
  return `
        <section class="gd-panel gdr-panel" data-gd-reviews aria-labelledby="gdr-title">
          <div class="gdr-head">
            <h2 class="gd-h2" id="gdr-title">${icon('message')} Ratings &amp; reviews</h2>
            <div class="gdr-controls">
              <label class="gdr-field"><span>Sort</span>
                <select class="input input-select input-sm" data-gdr-sort aria-label="Sort reviews">${optionRow(SORTS, sort, 'data-gdr-sort')}</select>
              </label>
              <label class="gdr-field"><span>Stars</span>
                <select class="input input-select input-sm" data-gdr-star aria-label="Filter reviews by stars">${optionRow(STAR_FILTERS, '0', 'data-gdr-star')}</select>
              </label>
            </div>
          </div>
          <div class="gdr-breakdown" data-gdr-breakdown>
            <div class="gdr-bd-head"><strong data-gdr-average>${bd.total ? `${esc(starsText(bd.average))}` : 'Not rated yet'}</strong><small data-gdr-total>${bd.total} saved ${bd.total === 1 ? 'rating' : 'ratings'}</small></div>
            ${bd.rows.map((r) => `<div class="gdr-bd-row" data-gdr-bd="${r.stars}"><span class="gdr-bd-label">${r.stars} ${icon('star-fill')}</span><span class="gdr-bd-track" role="img" aria-label="${r.stars} stars: ${r.count}"><i style="width:${r.pct}%"></i></span><span class="gdr-bd-count">${r.count}</span></div>`).join('')}
          </div>
          <div class="gdr-list-wrap" data-gdr-wrap>${listHTML(game.id, sort, 0)}</div>
          <p class="gdr-reply-msg" data-gdr-reply-msg role="status" aria-live="polite"></p>
          <p class="section-fineprint">${icon('info')} Reviews, replies and ratings are saved in this browser. The sort choice is saved for this game.</p>
        </section>`;
}

/* Wire the sort and stars selects. Redraws when a review or rating changes. */
export function mountReviewsPanel(scope, game) {
  const panel = scope && scope.querySelector ? scope.querySelector('[data-gd-reviews]') : null;
  if (!panel || !game || !game.id) return () => {};
  const sortSel = panel.querySelector('[data-gdr-sort]');
  const starSel = panel.querySelector('[data-gdr-star]');
  const wrap = panel.querySelector('[data-gdr-wrap]');
  const bdBox = panel.querySelector('[data-gdr-breakdown]');
  const replyMsg = panel.querySelector('[data-gdr-reply-msg]');
  let stars = Number(starSel && starSel.value) || 0;
  /* True while the reply form under the review is open. */
  let replyEditing = false;
  /* True while reported reviews are shown. */
  let showReported = false;

  const setReplyMsg = (text) => { if (replyMsg) replyMsg.textContent = text || ''; };
  const paintList = () => {
    if (wrap) wrap.innerHTML = listHTML(game.id, revSortFor(game.id), stars, replyEditing, showReported);
  };
  const paintBreakdown = () => {
    if (!bdBox) return;
    const bd = starBreakdown(game.id);
    const head = bdBox.querySelector('[data-gdr-average]');
    const total = bdBox.querySelector('[data-gdr-total]');
    if (head) head.textContent = bd.total ? starsText(bd.average) : 'Not rated yet';
    if (total) total.textContent = `${bd.total} saved ${bd.total === 1 ? 'rating' : 'ratings'}`;
    bd.rows.forEach((r) => {
      const row = bdBox.querySelector(`[data-gdr-bd="${r.stars}"]`);
      if (!row) return;
      const track = row.querySelector('.gdr-bd-track');
      if (track) { track.setAttribute('aria-label', `${r.stars} stars: ${r.count}`); const fill = track.querySelector('i'); if (fill) fill.style.width = `${r.pct}%`; }
      const count = row.querySelector('.gdr-bd-count');
      if (count) count.textContent = String(r.count);
    });
  };
  const onSort = () => { if (sortSel) setRevSort(game.id, sortSel.value); paintList(); };
  const onStar = () => { stars = Number(starSel && starSel.value) || 0; paintList(); };
  const onChange = () => { replyEditing = false; paintList(); paintBreakdown(); };
  /* Reply buttons: open the form, save, cancel, edit and delete. Local storage only. */
  const focusReplyInput = () => {
    const input = panel.querySelector('[data-gdr-reply-input]');
    if (!input) return;
    try {
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
    } catch (err) { /* ignore */ }
  };
  /* Ask why the review is reported, then save the report with the reason and the date. */
  const askReport = (key) => {
    openModal({
      eyebrow: 'REVIEWS', title: 'Report this review', size: 'sm',
      html: `
        <form class="form-stack" id="gdr-report-form" novalidate>
          <p class="form-intro">The review stays on this device and sits behind “Show reported”. You can undo the report in Settings.</p>
          <div class="field-group">
            <label class="field-label" for="gdr-report-reason">Why are you reporting it?</label>
            <select class="input" id="gdr-report-reason" name="reason" data-autofocus data-gdr-reason>${REPORT_REASONS.map((r) => `<option>${esc(r)}</option>`).join('')}</select>
          </div>
          <div class="modal-actions">
            <button class="btn btn-primary" type="submit">${icon('flag')} Report review</button>
            <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
          </div>
        </form>`,
      onMount(body) {
        const form = body.querySelector('#gdr-report-form');
        const sel = body.querySelector('[data-gdr-reason]');
        if (!form) return;
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const res = reportReview(key, sel ? sel.value : '');
          if (!res.ok) { setReplyMsg('The report could not be saved here. Please try again.'); return; }
          closeModal();
          replyEditing = false;
          paintList();
          setReplyMsg('Review reported. Use Show reported to see it again, or undo it in Settings.');
        });
      },
    });
  };
  const onPanelClick = (event) => {
    const btn = event.target && event.target.closest ? event.target.closest('[data-gdr-reply-open], [data-gdr-reply-edit], [data-gdr-reply-cancel], [data-gdr-reply-save], [data-gdr-reply-delete], [data-gdr-report], [data-gdr-show-reported]') : null;
    if (!btn || !panel.contains(btn)) return;
    if (btn.hasAttribute('data-gdr-show-reported')) {
      showReported = !showReported;
      paintList();
      return;
    }
    if (btn.hasAttribute('data-gdr-report')) {
      askReport(btn.dataset.gdrReport || '');
      return;
    }
    if (btn.hasAttribute('data-gdr-reply-open') || btn.hasAttribute('data-gdr-reply-edit')) {
      replyEditing = true;
      setReplyMsg('');
      paintList();
      focusReplyInput();
      return;
    }
    if (btn.hasAttribute('data-gdr-reply-cancel')) {
      replyEditing = false;
      setReplyMsg('');
      paintList();
      return;
    }
    if (btn.hasAttribute('data-gdr-reply-save')) {
      const input = panel.querySelector('[data-gdr-reply-input]');
      const text = cleanReplyText(input ? input.value : '');
      if (!text) {
        setReplyMsg('Write a reply first.');
        focusReplyInput();
        return;
      }
      setReply(game.id, text);
      replyEditing = false;
      paintList();
      setReplyMsg('Reply saved on this device.');
      return;
    }
    if (btn.hasAttribute('data-gdr-reply-delete')) {
      setReply(game.id, '');
      replyEditing = false;
      paintList();
      setReplyMsg('Reply deleted.');
    }
  };
  if (sortSel) sortSel.addEventListener('change', onSort);
  if (starSel) starSel.addEventListener('change', onStar);
  panel.addEventListener('click', onPanelClick);
  window.addEventListener('flipplayd:reviews-changed', onChange);
  window.addEventListener('flipplayd:ratings-changed', onChange);
  return () => {
    if (sortSel) sortSel.removeEventListener('change', onSort);
    if (starSel) starSel.removeEventListener('change', onStar);
    panel.removeEventListener('click', onPanelClick);
    window.removeEventListener('flipplayd:reviews-changed', onChange);
    window.removeEventListener('flipplayd:ratings-changed', onChange);
  };
}
