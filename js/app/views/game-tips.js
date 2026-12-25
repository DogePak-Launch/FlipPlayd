// FlipPlayd — "Tips" section on the game page, under How to play.
// Tips are saved on this device only, under the key flipplayd:tips:v1:
//   { "<gameId>": [{ text, at }, ...] }   (newest first, 50 per game)
// Any other saved data is never touched. Bad or missing data gives an empty list.

import { icon, esc } from '../ui.js';
import { timeText } from './saved.js';
import { displayAuthor, readProfileName } from './profile-name.js';

export const TIPS_KEY = 'flipplayd:tips:v1';
export const TIP_MAX = 160;
export const TIPS_PER_GAME = 50;

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TIP_MAX);
}

function readAll() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(TIPS_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

function cleanList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item === 'object' && cleanText(item.text))
    .map((item) => ({ text: cleanText(item.text), at: typeof item.at === 'string' ? item.at : '', author: typeof item.author === 'string' ? item.author.trim().slice(0, 24) : '' }))
    .slice(0, TIPS_PER_GAME);
}

/* Every saved tip for every known game, newest first per game. Bad data gives {}. */
export function readAllTips() {
  const all = readAll();
  const out = {};
  Object.keys(all).forEach((id) => {
    const list = cleanList(all[id]);
    if (list.length) out[id] = list;
  });
  return out;
}

/* The saved tips for one game, newest first. */
export function readTips(gameId) {
  if (!gameId) return [];
  const all = readAll();
  return cleanList(all[gameId]);
}

/* The number of tips saved on this device across all games. */
export function readTipCount() {
  const all = readAll();
  return Object.keys(all).reduce((sum, id) => sum + cleanList(all[id]).length, 0);
}

/* Save one tip for a game. Returns { ok, tips, error }. */
export function addTip(gameId, text) {
  const current = readTips(gameId);
  const clean = cleanText(text);
  if (!gameId || typeof gameId !== 'string') return { ok: false, error: 'That game could not be found.', tips: current };
  if (!clean) return { ok: false, error: 'Type a tip first.', tips: current };
  const all = readAll();
  const entry = { text: clean, at: new Date().toISOString(), author: readProfileName() };
  const next = [entry, ...current].slice(0, TIPS_PER_GAME);
  all[gameId] = next;
  try {
    window.localStorage.setItem(TIPS_KEY, JSON.stringify(all));
  } catch (err) {
    return { ok: false, error: 'This browser could not save the tip.', tips: current };
  }
  /* A new tip can unlock the "First tip" badge. */
  import('./badge-engine.js').then((m) => m.syncAchievements()).catch(() => {});
  return { ok: true, tips: next };
}

function listHTML(tips) {
  if (!tips.length) {
    return `<p class="tip-empty" data-tips-empty>${icon('info')} No tips yet. Add the first one for this game.</p>`;
  }
  return `<ul class="tip-list" data-tip-list>${tips.map((tip) => `
    <li class="tip-row" data-tip-row>
      <span class="tip-mark" aria-hidden="true">${icon('sparkles')}</span>
      <div class="tip-body">
        <p>${esc(tip.text)}</p>
        <small class="tip-by">${esc(displayAuthor(tip.author))}${tip.at ? ` · ${esc(timeText(tip.at))}` : ''}</small>
      </div>
    </li>`).join('')}</ul>`;
}

/* The Tips section for the game page. Sits under How to play. */
export function tipsSectionHTML(game) {
  if (!game || !game.id) return '';
  const tips = readTips(game.id);
  return `
        <h2 class="gd-h2" id="gd-tips-title">Tips</h2>
        <div class="gd-panel gd-tips" data-gd-tips data-game="${esc(game.id)}" aria-labelledby="gd-tips-title">
          <p class="gd-tips-lead">Short tips for ${esc(game.title || 'this game')}. They stay on this device only.</p>
          <div class="tip-list-wrap" data-tip-list-wrap>${listHTML(tips)}</div>
          <form class="tip-form" data-tip-form novalidate autocomplete="off">
            <label class="sr-only" for="tip-input-${esc(game.id)}">Add a tip</label>
            <input class="input tip-input" id="tip-input-${esc(game.id)}" name="tip" type="text" maxlength="${TIP_MAX}" placeholder="Add a tip" autocomplete="off">
            <button class="btn btn-primary btn-sm" type="submit" data-tip-save>${icon('plus')} Add a tip</button>
          </form>
          <p class="tip-note" data-tip-note role="status" aria-live="polite"></p>
        </div>`;
}

/* Connect the form and list for one game. Returns a cleanup function for the router. */
export function mountTips(scope, game) {
  const card = scope && scope.querySelector ? scope.querySelector('[data-gd-tips]') : null;
  if (!card || !game || !game.id) return undefined;
  const form = card.querySelector('[data-tip-form]');
  const input = card.querySelector('.tip-input');
  const listWrap = card.querySelector('[data-tip-list-wrap]');
  const note = card.querySelector('[data-tip-note]');
  if (!form || !input || !listWrap) return undefined;
  const say = (text, bad = false) => {
    if (!note) return;
    note.textContent = text;
    note.classList.toggle('is-bad', Boolean(bad));
  };
  const onInput = () => { if (note && note.textContent) say(''); };
  const onSubmit = (event) => {
    event.preventDefault();
    const result = addTip(game.id, input.value);
    if (!result.ok) { say(result.error, true); input.focus({ preventScroll: true }); return; }
    listWrap.innerHTML = listHTML(result.tips);
    input.value = '';
    say('Tip saved on this device.');
  };
  input.addEventListener('input', onInput);
  form.addEventListener('submit', onSubmit);
  return () => {
    input.removeEventListener('input', onInput);
    form.removeEventListener('submit', onSubmit);
  };
}
