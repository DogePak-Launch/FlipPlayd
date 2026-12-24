// FlipPlayd — Pin 3 favorite games on your profile.
// Saved on this device under a new key: flipplayd:pinned:v1  → ["game-id", "game-id", ...] (max 3)
// The games to choose from are the ones you played (plays in flipplayd:site:v1, plus
// your recently played list). Nothing else in the saved data changes.

import { icon, esc } from '../ui.js';
import { GAME_MAP } from '../data/games.js';
import { getRecent } from '../store.js';
import { readPlays } from './home-most-played.js';
import { closeModal, openModal } from '../modals.js';
import { refresh, navigate } from '../router.js';
import { toast } from '../toast.js';

export const PINNED_KEY = 'flipplayd:pinned:v1';
export const PIN_LIMIT = 3;

/* The saved pin list: known game ids, no doubles, max 3. Bad data gives an empty list. */
export function readPinned() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(PINNED_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((id) => {
      if (typeof id === 'string' && GAME_MAP[id] && !out.includes(id) && out.length < PIN_LIMIT) out.push(id);
    });
    return out;
  } catch (err) {
    return [];
  }
}

export function writePinned(ids) {
  const list = [];
  (Array.isArray(ids) ? ids : []).forEach((id) => {
    if (typeof id === 'string' && GAME_MAP[id] && !list.includes(id) && list.length < PIN_LIMIT) list.push(id);
  });
  try {
    window.localStorage.setItem(PINNED_KEY, JSON.stringify(list));
    return list;
  } catch (err) {
    return null;
  }
}

/* Games the player has played: most plays first, then recently played. */
export function playedGames() {
  const plays = readPlays();
  const ids = [];
  const add = (id) => { if (typeof id === 'string' && GAME_MAP[id] && !ids.includes(id)) ids.push(id); };
  Object.keys(plays).sort((a, b) => (plays[b] - plays[a]) || a.localeCompare(b)).forEach(add);
  getRecent().forEach(add);
  return ids.map((id) => ({ id, plays: plays[id] || 0, game: GAME_MAP[id] }));
}

/* The "Pinned" row for your own profile. Empty when nothing is pinned. */
export function pinnedRowHTML() {
  const pinned = readPinned().map((id) => GAME_MAP[id]).filter(Boolean);
  return `
  <section class="panel pp-pinned" data-pinned-row aria-labelledby="pp-pinned-title">
    <div class="panel-title-row pp-pinned-head">
      <h2 id="pp-pinned-title">${icon('pin')} Pinned</h2>
      <button class="btn btn-ghost btn-sm" type="button" data-action="pin-games">${icon('edit')} ${pinned.length ? 'Edit pins' : `Pin up to ${PIN_LIMIT}`}</button>
    </div>
    ${pinned.length
    ? `<div class="pp-pinned-row">${pinned.map((g, i) => `
        <a class="pp-pin" href="#/game/${esc(g.id)}" data-pinned-game="${esc(g.id)}" style="--pin-accent:${esc(g.accent || '#16b889')}">
          <span class="pp-pin-art"><img src="${esc(g.image)}" alt="" loading="lazy" decoding="async"><i class="pp-pin-rank">${i + 1}</i></span>
          <span class="pp-pin-copy"><strong>${esc(g.title)}</strong><small>${icon('star-fill')} ${Number(g.rating || 0).toFixed(1)} · ${esc(g.genre || '')}</small></span>
        </a>`).join('')}</div>`
    : `<div class="mini-empty">${icon('pin')} <span>${playedGames().length ? `Pin up to ${PIN_LIMIT} favorite games to show them at the top of your profile.` : 'Play a game first. Then you can pin up to 3 favorites here.'}</span></div>`}
  </section>`;
}

/* Shared helper: when no game was played yet, fall back to the catalog so the picker is never empty. */
function choices() {
  const played = playedGames();
  if (played.length) return { list: played, fallback: false };
  const ids = Object.keys(GAME_MAP).slice(0, 12);
  return { list: ids.map((id) => ({ id, plays: 0, game: GAME_MAP[id] })), fallback: true };
}

function pickerHTML(pinned) {
  const { list, fallback } = choices();
  const set = new Set(pinned);
  return `
    <form class="form-stack pin-form" id="pin-form" novalidate>
      <p class="pin-lead">${icon('pin')} <span>Pick up to <strong>${PIN_LIMIT}</strong> games${fallback ? '' : ' you played'}. They show in the “Pinned” row on your profile.</span></p>
      <div class="pin-grid" role="group" aria-label="Games you played">
        ${list.map(({ id, plays, game }) => `
        <label class="pin-pick${set.has(id) ? ' is-picked' : ''}">
          <input type="checkbox" name="pin" value="${esc(id)}" ${set.has(id) ? 'checked' : ''}>
          <img src="${esc(game.image)}" alt="" loading="lazy" decoding="async">
          <span class="pin-pick-copy"><strong>${esc(game.title)}</strong><small>${plays ? `${plays} ${plays === 1 ? 'play' : 'plays'}` : 'Not played yet'}</small></span>
          <i class="pin-pick-check" aria-hidden="true">${icon('check')}</i>
        </label>`).join('')}
      </div>
      <p class="pin-count" data-pin-count>${set.size} of ${PIN_LIMIT} pinned</p>
      <p class="cc-err" data-pin-err hidden></p>
      <div class="modal-actions">
        <button class="btn btn-primary" type="submit">${icon('check')} Save pins</button>
        <button class="btn btn-ghost" type="button" id="pin-clear">${icon('x')} Clear pins</button>
        <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
      </div>
    </form>`;
}

export function openPinModal() {
  const pinned = readPinned();
  return openModal({
    eyebrow: 'PROFILE · PINNED',
    title: 'Pin 3 favorite games',
    size: 'lg',
    className: 'pin-modal',
    html: pickerHTML(pinned),
    onMount: (body) => {
      const form = body.querySelector('#pin-form');
      const boxes = Array.from(body.querySelectorAll('input[name="pin"]'));
      const count = body.querySelector('[data-pin-count]');
      const err = body.querySelector('[data-pin-err]');
      const clearBtn = body.querySelector('#pin-clear');
      const sync = () => {
        const on = boxes.filter((b) => b.checked);
        boxes.forEach((b) => { const label = b.closest('.pin-pick'); if (label) label.classList.toggle('is-picked', b.checked); });
        if (count) count.textContent = `${on.length} of ${PIN_LIMIT} pinned`;
        const over = on.length > PIN_LIMIT;
        if (err) { err.hidden = !over; err.textContent = over ? `You can pin ${PIN_LIMIT} games. Remove one first.` : ''; }
        return on;
      };
      boxes.forEach((b) => b.addEventListener('change', () => {
        /* A 4th pick replaces the oldest pick so the limit is always 3. */
        const on = boxes.filter((x) => x.checked);
        if (on.length > PIN_LIMIT) {
          const first = on.find((x) => x !== b) || on[0];
          if (first) first.checked = false;
        }
        sync();
      }));
      if (clearBtn) clearBtn.addEventListener('click', () => { boxes.forEach((b) => { b.checked = false; }); sync(); });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const ids = boxes.filter((b) => b.checked).map((b) => b.value);
        const saved = writePinned(ids);
        if (saved === null) {
          if (err) { err.hidden = false; err.textContent = 'This browser did not let FlipPlayd save. Check that local storage is on.'; }
          return;
        }
        closeModal({ restoreFocus: false });
        toast(saved.length ? `${saved.length} ${saved.length === 1 ? 'game pinned' : 'games pinned'} to your profile.` : 'Pins cleared.', { icon: 'pin' });
        if (window.location.hash.split('?')[0] === '#/profile/me' || window.location.hash.split('?')[0] === '#/profile') refresh({ preserveFocus: false });
        else navigate('/profile/me');
      });
    },
  });
}
