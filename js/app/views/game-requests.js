// FlipPlayd — Request a game page (#/requests).
// A small form (game name, why, optional category) saved on this device, no signup.
// Your requests show with a Remove button. "Most wanted" combines your requests
// with a few sample ones. Saved under one new key:
//   flipplayd:game-requests:v1: [{ id, name, why, category, at }]

import { esc, icon, pageHead, fmtDate } from '../ui.js';
import { uid } from '../store.js';
import { toast } from '../toast.js';

export const REQUESTS_KEY = 'flipplayd:game-requests:v1';
export const REQUEST_NAME_MAX = 60;
export const REQUEST_WHY_MAX = 200;
const CATEGORIES = [
  { value: '', label: 'Any category' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'social', label: 'Social' },
  { value: 'arcade', label: 'Arcade' },
  { value: 'racing', label: 'Racing' },
  { value: 'creative', label: 'Creative' },
  { value: 'mystery', label: 'Mystery' },
  { value: 'roleplay', label: 'Roleplay' },
  { value: 'sports', label: 'Sports' },
  { value: 'party', label: 'Party' },
  { value: 'horror', label: 'Horror' },
];

/* Sample wishes from other players (demo data). */
const SAMPLE_WANTED = [
  { name: 'Space Zoo Tycoon', why: 'I want to feed alien animals and build domes.', category: 'creative', votes: 312 },
  { name: 'Deep Sea Racing', why: 'Karts under the ocean would be wild.', category: 'racing', votes: 245 },
  { name: 'Cozy Train Town', why: 'Slow trains, warm lights and lots of tea stops.', category: 'social', votes: 198 },
  { name: 'Pixel Kitchen Battle', why: 'Cook fast with friends before the soup spills!', category: 'party', votes: 141 },
];

function cleanText(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function categoryLabel(value) {
  const c = CATEGORIES.find((x) => x.value === value);
  return c && c.value ? c.label : '';
}

/* Saved requests, newest first. Bad data is skipped. */
export function readRequests() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(REQUESTS_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((r) => r && typeof r === 'object' && typeof r.name === 'string' && r.name.trim())
      .map((r) => ({ id: String(r.id || ''), name: cleanText(r.name, REQUEST_NAME_MAX), why: cleanText(r.why, REQUEST_WHY_MAX), category: String(r.category || ''), at: typeof r.at === 'string' ? r.at : '' }))
      .filter((r) => r.id && r.name);
  } catch (err) { return []; }
}

function saveRequests(list) {
  try { window.localStorage.setItem(REQUESTS_KEY, JSON.stringify(list)); return true; } catch (err) { return false; }
}

/* Add one request. Returns the saved record, or null when the name is empty. */
export function addRequest({ name, why = '', category = '' } = {}) {
  const cleanName = cleanText(name, REQUEST_NAME_MAX);
  if (!cleanName) return null;
  const record = {
    id: uid('req'), name: cleanName, why: cleanText(why, REQUEST_WHY_MAX),
    category: CATEGORIES.some((c) => c.value === category) ? category : '', at: new Date().toISOString(),
  };
  const list = [record, ...readRequests().filter((r) => r.id !== record.id)];
  if (!saveRequests(list)) return null;
  return record;
}

/* Remove one of your requests. Returns true when it was found and removed. */
export function removeRequest(id) {
  const list = readRequests();
  const next = list.filter((r) => r.id !== id);
  if (next.length === list.length) return false;
  return saveRequests(next);
}

/* Most wanted: your requests (newest first) with one vote each, then the sample wishes.
   A request with the same name as a sample wish (ignoring case) adds its vote to that wish. */
export function mostWanted(yours = readRequests()) {
  const list = SAMPLE_WANTED.map((s) => ({ ...s, mine: false }));
  const key = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  let mineAdded = 0;
  yours.forEach((r) => {
    const hit = list.find((s) => key(s.name) === key(r.name));
    if (hit) { hit.votes += 1; hit.mine = true; mineAdded += 1; return; }
    list.unshift({ name: r.name, why: r.why || 'Your request', category: r.category || '', votes: 1, mine: true });
    mineAdded += 1;
  });
  /* Sort by votes, highest first; your requests win a tie so they are easy to see. */
  return { list: list.sort((a, b) => (b.votes - a.votes) || (Number(b.mine) - Number(a.mine))), mineCount: mineAdded };
}

function yourRowHTML(r) {
  const cat = categoryLabel(r.category);
  return `<li class="gr-mine" data-request-id="${esc(r.id)}">
      <span class="gr-mine-ico" aria-hidden="true">${icon('gamepad')}</span>
      <div class="gr-mine-copy">
        <strong>${esc(r.name)}</strong>
        ${r.why ? `<p>${esc(r.why)}</p>` : ''}
        <small>${cat ? `${esc(cat)} · ` : ''}Saved ${esc(r.at ? fmtDate(r.at) : 'on this device')}</small>
      </div>
      <button class="btn btn-danger-ghost btn-sm gr-remove" type="button" data-action="remove-request" data-id="${esc(r.id)}" aria-label="Remove request for ${esc(r.name)}">${icon('trash')}Remove</button>
    </li>`;
}

function wantedRowHTML(item, rank) {
  const cat = categoryLabel(item.category);
  return `<li class="gr-want${item.mine ? ' is-mine' : ''}" data-wanted="${esc(item.name)}" data-votes="${item.votes}">
      <span class="gr-rank" aria-hidden="true">#${rank}</span>
      <div class="gr-want-copy">
        <strong>${esc(item.name)}${item.mine ? ' <span class="gr-tag">Your request</span>' : ''}</strong>
        <p>${esc(item.why)}</p>
        ${cat ? `<small>${esc(cat)}</small>` : ''}
      </div>
      <span class="gr-votes" title="${item.votes} ${item.votes === 1 ? 'vote' : 'votes'}">${icon('heart')}<b>${item.votes}</b></span>
    </li>`;
}

export function requestsPageView() {
  const yours = readRequests();
  const mineHTML = yours.length
    ? `<ul class="gr-mine-list" data-request-list>${yours.map(yourRowHTML).join('')}</ul>`
    : `<div class="gr-empty" data-request-empty>${icon('send')}<div><strong>No requests yet.</strong><span>Use the form to ask for a game. Your requests show here and you can remove them at any time.</span></div></div>`;
  const wanted = mostWanted(yours);
  const html = `
  <div class="page page--gr">
    ${pageHead({
    eyebrow: `${icon('send')} REQUEST A GAME`,
    title: 'Request a game',
    desc: 'Tell us what you want to play next. It takes a name and a reason. No signup and no account: your requests stay on this device.',
    actions: `<a class="btn btn-ghost" href="#/discover">${icon('compass')} Discover games</a>`,
  })}
    <div class="gr-grid">
      <section class="gr-panel" aria-labelledby="gr-form-title">
        <h2 id="gr-form-title">${icon('plus')} New request</h2>
        <form class="gr-form" data-request-form novalidate>
          <div class="gr-field">
            <label for="gr-name">Game name <span aria-hidden="true">*</span></label>
            <input class="input" id="gr-name" name="name" type="text" maxlength="${REQUEST_NAME_MAX}" placeholder="For example: Cozy Train Town" autocomplete="off" required aria-describedby="gr-err">
          </div>
          <div class="gr-field">
            <label for="gr-why">Why do you want it?</label>
            <textarea class="input gr-textarea" id="gr-why" name="why" rows="3" maxlength="${REQUEST_WHY_MAX}" placeholder="Tell us what would be fun about it."></textarea>
          </div>
          <div class="gr-field">
            <label for="gr-category">Category <small>(optional)</small></label>
            <select class="input input-select" id="gr-category" name="category">${CATEGORIES.map((c) => `<option value="${esc(c.value)}">${esc(c.label)}</option>`).join('')}</select>
          </div>
          <p class="gr-err" id="gr-err" data-request-error role="alert" hidden></p>
          <div class="gr-form-actions">
            <button class="btn btn-primary" type="submit" data-request-submit>${icon('send')} Send request</button>
            <span class="gr-note">Saved in this browser only.</span>
          </div>
        </form>
        <p class="gr-thanks" data-request-thanks role="status" aria-live="polite" hidden></p>
      </section>

      <section class="gr-panel" aria-labelledby="gr-mine-title">
        <div class="gr-panel-head"><h2 id="gr-mine-title">${icon('list')} Your requests <span class="gr-count" data-request-count>${yours.length}</span></h2></div>
        <div data-mine-wrap>${mineHTML}</div>
      </section>

      <section class="gr-panel gr-panel--wide" aria-labelledby="gr-wanted-title">
        <div class="gr-panel-head"><h2 id="gr-wanted-title">${icon('crown')} Most wanted</h2><span class="gr-note">Your requests plus a few sample wishes</span></div>
        <ol class="gr-want-list" data-wanted-list>${wanted.list.map((item, i) => wantedRowHTML(item, i + 1)).join('')}</ol>
      </section>
    </div>
  </div>`;

  return {
    title: 'Request a Game',
    html,
    mount(root) {
      const form = root && root.querySelector('[data-request-form]');
      if (!form) return undefined;
      const nameInput = form.querySelector('#gr-name');
      const whyInput = form.querySelector('#gr-why');
      const catInput = form.querySelector('#gr-category');
      const err = root.querySelector('[data-request-error]');
      const thanks = root.querySelector('[data-request-thanks]');
      const mineWrap = root.querySelector('[data-mine-wrap]');
      const count = root.querySelector('[data-request-count]');
      const wantedList = root.querySelector('[data-wanted-list]');

      const paintLists = () => {
        const list = readRequests();
        mineWrap.innerHTML = list.length
          ? `<ul class="gr-mine-list" data-request-list>${list.map(yourRowHTML).join('')}</ul>`
          : `<div class="gr-empty" data-request-empty>${icon('send')}<div><strong>No requests yet.</strong><span>Use the form to ask for a game. Your requests show here and you can remove them at any time.</span></div></div>`;
        if (count) count.textContent = String(list.length);
        wantedList.innerHTML = mostWanted(list).list.map((item, i) => wantedRowHTML(item, i + 1)).join('');
      };
      const hideThanks = () => { if (thanks) { thanks.hidden = true; thanks.textContent = ''; } };

      const onSubmit = (event) => {
        event.preventDefault();
        hideThanks();
        const name = nameInput ? nameInput.value.trim() : '';
        if (!name) {
          if (err) { err.textContent = 'Write the game name first.'; err.hidden = false; }
          if (nameInput) try { nameInput.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
          return;
        }
        if (err) { err.hidden = true; err.textContent = ''; }
        const saved = addRequest({ name, why: whyInput ? whyInput.value : '', category: catInput ? catInput.value : '' });
        if (!saved) {
          if (err) { err.textContent = 'The request could not be saved in this browser.'; err.hidden = false; }
          return;
        }
        form.reset();
        paintLists();
        if (thanks) { thanks.textContent = `Thanks! “${saved.name}” is saved in your requests.`; thanks.hidden = false; }
        toast(`Request saved: ${saved.name}`, { icon: 'check' });
      };
      const onClick = (event) => {
        const btn = event.target.closest ? event.target.closest('[data-action="remove-request"]') : null;
        if (!btn) return;
        const row = btn.closest('[data-request-id]');
        const nameEl = row ? row.querySelector('strong') : null;
        const name = nameEl ? nameEl.textContent : 'Request';
        if (removeRequest(btn.dataset.id)) {
          paintLists();
          hideThanks();
          toast(`Removed: ${name}`, { icon: 'trash' });
          const next = mineWrap.querySelector('.gr-remove');
          if (next) try { next.focus({ preventScroll: true }); } catch (e) { /* ignore */ } else if (nameInput) try { nameInput.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        }
      };
      form.addEventListener('submit', onSubmit);
      mineWrap.addEventListener('click', onClick);
      return () => { form.removeEventListener('submit', onSubmit); mineWrap.removeEventListener('click', onClick); };
    },
  };
}
