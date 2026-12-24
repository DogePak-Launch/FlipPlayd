// FlipPlayd — "Leaderboard" on the game page: top 5 local high scores per game.
// High scores are saved on this device only, under the key flipplayd:scores:v1:
//   { "tower-rush": [{ name, score, at }, ...], ... }   (best first, 5 per game)
// Any other saved data is never touched. Bad or missing data gives an empty board.

import { icon, esc, compact } from '../ui.js';

export const SCORES_KEY = 'flipplayd:scores:v1';
export const SCORES_MAX = 5;
export const SCORE_NAME_MAX = 16;
export const SCORE_MAX = 1000000000;

function cleanName(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, SCORE_NAME_MAX);
}

function cleanScore(value) {
  if (value == null || String(value).trim() === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(n)) return null;
  const whole = Math.floor(n);
  if (whole < 0 || whole >= SCORE_MAX) return null;
  return whole;
}

function cleanEntry(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
  const name = cleanName(entry.name);
  const score = cleanScore(entry.score);
  if (!name || score == null) return null;
  return { name, score, at: typeof entry.at === 'string' ? entry.at : '' };
}

function sortScores(list) {
  return list.slice().sort((a, b) => (b.score - a.score) || String(a.at).localeCompare(String(b.at)) || a.name.localeCompare(b.name));
}

function readAll() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SCORES_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

/* The top 5 saved scores for one game, best first. */
export function readScores(gameId) {
  if (!gameId) return [];
  const all = readAll();
  const list = Array.isArray(all[gameId]) ? all[gameId] : [];
  return sortScores(list.map(cleanEntry).filter(Boolean)).slice(0, SCORES_MAX);
}

/* Save one score for a game. Returns { ok, rank, scores, error }. The list keeps the top 5. */
export function addScore(gameId, name, score) {
  if (!gameId || typeof gameId !== 'string') return { ok: false, error: 'That game could not be found.', scores: [] };
  const clean = cleanName(name);
  const current = readScores(gameId);
  if (!clean) return { ok: false, error: 'Type your name first.', scores: current };
  if (String(name).trim().length > SCORE_NAME_MAX) return { ok: false, error: 'Keep the name to 16 letters or less.', scores: current };
  const value = cleanScore(score);
  if (value == null) return { ok: false, error: 'Type a whole number from 0 to 999,999,999.', scores: current };
  const all = readAll();
  const entry = { name: clean, score: value, at: new Date().toISOString() };
  const merged = sortScores([...current, entry]);
  const rank = merged.findIndex((e) => e === entry) + 1;
  const top = merged.slice(0, SCORES_MAX);
  all[gameId] = top;
  try { window.localStorage.setItem(SCORES_KEY, JSON.stringify(all)); } catch (err) {
    return { ok: false, error: 'This browser could not save the score.', scores: current };
  }
  return { ok: true, rank: rank <= SCORES_MAX ? rank : 0, scores: top };
}

function rowHTML(entry, i) {
  return `
          <li class="gsc-row${i === 0 ? ' is-top' : ''}" data-score-row="${i + 1}">
            <span class="gsc-rank" aria-label="Rank ${i + 1}">${i === 0 ? icon('crown') : i + 1}</span>
            <strong class="gsc-name">${esc(entry.name)}</strong>
            <span class="gsc-pts">${esc(compact(entry.score))} pts</span>
          </li>`;
}

/* The list only. The card draws it again after a score is saved. */
export function scoresListHTML(gameId) {
  const list = readScores(gameId);
  if (!list.length) {
    return `<p class="gsc-empty" data-scores-empty>${icon('trophy')} No scores yet. Be the first on the board.</p>`;
  }
  return `<ol class="gsc-list" data-scores-list>${list.map(rowHTML).join('')}
        </ol>`;
}

/* The "Leaderboard" card for the game page. Sits in the main column below "Players also liked". */
export function scoreboardHTML(game) {
  if (!game || !game.id) return '';
  return `
        <section class="gd-panel gsc" data-gd-scores data-game="${esc(game.id)}" aria-labelledby="gd-scores-title">
          <div class="gsc-head">
            <h2 class="gsc-title" id="gd-scores-title">${icon('trophy')}Leaderboard</h2>
            <span class="gsc-tag">${icon('info')}Local · this device</span>
          </div>
          <div class="gsc-list-wrap" data-scores-list-wrap>${scoresListHTML(game.id)}</div>
          <form class="gsc-form" data-score-form novalidate autocomplete="off">
            <div class="gsc-field gsc-field--name">
              <label for="gsc-name-${esc(game.id)}">Your name</label>
              <input class="gsc-input" id="gsc-name-${esc(game.id)}" name="name" type="text" maxlength="${SCORE_NAME_MAX + 1}" placeholder="Player name" autocomplete="off" spellcheck="false" data-score-name>
            </div>
            <div class="gsc-field gsc-field--score">
              <label for="gsc-score-${esc(game.id)}">Score</label>
              <input class="gsc-input" id="gsc-score-${esc(game.id)}" name="score" type="number" inputmode="numeric" min="0" step="1" max="${SCORE_MAX - 1}" placeholder="0" data-score-value>
            </div>
            <button class="gsc-save" type="submit" data-score-save>${icon('plus')}<span>Add your score</span></button>
          </form>
          <p class="gsc-note" data-score-note role="status" aria-live="polite"></p>
          <p class="gd-fine">${icon('info')} Top ${SCORES_MAX} high scores for this game, saved on this device only. Nothing is sent to a server.</p>
        </section>`;
}

/* Connect the form and the list for one game. Returns a cleanup function for the router. */
export function mountScoreboard(scope, game) {
  const card = scope && scope.querySelector ? scope.querySelector('[data-gd-scores]') : null;
  if (!card || !game || !game.id) return undefined;
  const form = card.querySelector('[data-score-form]');
  const nameEl = card.querySelector('[data-score-name]');
  const scoreEl = card.querySelector('[data-score-value]');
  const note = card.querySelector('[data-score-note]');
  const listWrap = card.querySelector('[data-scores-list-wrap]');
  if (!form || !nameEl || !scoreEl || !listWrap) return undefined;
  const say = (text, bad = false) => {
    if (!note) return;
    note.textContent = text;
    note.classList.toggle('is-bad', Boolean(bad));
  };
  const onInput = () => { if (note && note.textContent) say(''); };
  const onSubmit = (event) => {
    event.preventDefault();
    const result = addScore(game.id, nameEl.value, scoreEl.value);
    if (!result.ok) { say(result.error, true); return; }
    listWrap.innerHTML = scoresListHTML(game.id);
    scoreEl.value = '';
    say(result.rank ? `Score saved at number ${result.rank} on your leaderboard.` : 'Score saved. It is outside the top 5 for now.');
  };
  nameEl.addEventListener('input', onInput);
  scoreEl.addEventListener('input', onInput);
  form.addEventListener('submit', onSubmit);
  return () => {
    nameEl.removeEventListener('input', onInput);
    scoreEl.removeEventListener('input', onInput);
    form.removeEventListener('submit', onSubmit);
  };
}
