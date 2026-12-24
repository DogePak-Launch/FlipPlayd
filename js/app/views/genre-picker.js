// FlipPlayd — first-visit genre picker and the "For you" row on Home.
// A small panel asks for 3 genres the first time Home opens. The picks are saved on this device
// under its own key (flipplayd:genres:v1), so the saved site data is not touched.
// Skip saves the same key with skipped: true, so the panel does not show again.

import { icon, esc, genreOf } from '../ui.js';
import { GENRES, GAMES } from '../data/games.js';
import { store } from '../store.js';
import { refresh } from '../router.js';

export const GENRES_KEY = 'flipplayd:genres:v1';
export const PICK_COUNT = 3;

function cleanPicks(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  value.forEach((slug) => {
    if (typeof slug === 'string' && genreOf(slug) && !seen.has(slug)) { seen.add(slug); out.push(slug); }
  });
  return out;
}

/* Saved genre picks: { picked: [slug, ...], skipped: boolean, done: boolean }. done is true after the first answer. */
export function readGenrePicks() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(GENRES_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { picked: [], skipped: false, done: false };
    const picked = cleanPicks(parsed.picked);
    const skipped = Boolean(parsed.skipped);
    return { picked, skipped, done: Boolean(parsed.done) || skipped || picked.length > 0 };
  } catch (err) {
    return { picked: [], skipped: false, done: false };
  }
}

function writePicks(picked, skipped) {
  try {
    window.localStorage.setItem(GENRES_KEY, JSON.stringify({ picked: cleanPicks(picked), skipped: Boolean(skipped), done: true }));
    return true;
  } catch (err) {
    return false;
  }
}

export function saveGenrePicks(picked) {
  return writePicks(picked, false);
}

export function skipGenrePicks() {
  return writePicks([], true);
}

/* Games from the picked genres first (in pick order), then all other games. */
export function forYouGames(picked = readGenrePicks().picked) {
  const picks = cleanPicks(picked);
  if (!picks.length) return { games: [], single: false };
  const inPick = (g) => picks.includes(g.genre);
  const mine = GAMES.filter(inPick);
  const rest = GAMES.filter((g) => !inPick(g));
  return { games: [...mine, ...rest], single: mine.length === 1 };
}

/* The first-visit card. Returns '' when the player already picked genres or skipped. */
export function genrePickerHTML() {
  const saved = readGenrePicks();
  if (saved.done) return '';
  const chips = GENRES.map((g) => `<button class="gp-chip" type="button" data-gp-genre="${esc(g.slug)}" aria-pressed="false" style="--gp-color:${esc(g.color)}">${icon(g.icon)}<span>${esc(g.label)}</span></button>`).join('');
  return `
    <section class="panel gp-card" data-genre-picker aria-labelledby="gp-title">
      <div class="gp-head">
        <span class="gp-icon" aria-hidden="true">${icon('sparkles')}</span>
        <div>
          <h2 id="gp-title">What do you like to play?</h2>
          <p>Pick ${PICK_COUNT} genres. Home then shows a “For you” row with games from those genres first.</p>
        </div>
      </div>
      <div class="gp-chips" role="group" aria-label="Genres">${chips}</div>
      <div class="gp-actions">
        <button class="btn btn-primary btn-sm" type="button" data-gp-save disabled>${icon('check')} <span data-gp-save-label>Pick 3 genres</span></button>
        <button class="btn btn-ghost btn-sm" type="button" data-gp-skip>Skip for now</button>
        <span class="gp-note" data-gp-note role="status"></span>
      </div>
    </section>`;
}

/* Wire the first-visit card. Returns a cleanup function, or null when the card is not on the page. */
export function mountGenrePicker(root) {
  const card = root && root.querySelector ? root.querySelector('[data-genre-picker]') : null;
  if (!card) return null;
  const chips = Array.from(card.querySelectorAll('[data-gp-genre]'));
  const saveBtn = card.querySelector('[data-gp-save]');
  const saveLabel = card.querySelector('[data-gp-save-label]');
  const skipBtn = card.querySelector('[data-gp-skip]');
  const note = card.querySelector('[data-gp-note]');
  const chosen = [];
  const sync = () => {
    chips.forEach((chip) => {
      const on = chosen.includes(chip.dataset.gpGenre);
      chip.classList.toggle('is-active', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (saveBtn) saveBtn.disabled = chosen.length !== PICK_COUNT;
    if (saveLabel) saveLabel.textContent = chosen.length === PICK_COUNT ? 'Show my For you row' : 'Pick 3 genres';
  };
  const onClick = (event) => {
    const chip = event.target.closest('[data-gp-genre]');
    if (chip) {
      const slug = chip.dataset.gpGenre;
      const at = chosen.indexOf(slug);
      if (at >= 0) chosen.splice(at, 1);
      else if (chosen.length < PICK_COUNT) chosen.push(slug);
      else if (note) { note.textContent = `You can pick ${PICK_COUNT} genres. Tap one to remove it first.`; return; }
      if (note) note.textContent = '';
      sync();
      return;
    }
    if (event.target.closest('[data-gp-save]') && chosen.length === PICK_COUNT) {
      if (!saveGenrePicks(chosen)) { if (note) note.textContent = 'This browser did not let the site save your picks.'; return; }
      refresh({ scroll: false });
      return;
    }
    if (event.target.closest('[data-gp-skip]')) {
      skipGenrePicks();
      refresh({ scroll: false });
    }
  };
  card.addEventListener('click', onClick);
  sync();
  return () => card.removeEventListener('click', onClick);
}

/* The "For you" row for Home: games from the picked genres first, then the rest. */
export function forYouSection() {
  const saved = readGenrePicks();
  const { games, single } = forYouGames(saved.picked);
  if (!games.length) return '';
  const labels = saved.picked.map((slug) => genreOf(slug).label);
  const picksText = labels.join(', ');
  const cards = games.map((game) => {
    const genre = genreOf(game.genre);
    const fav = (store.state.favorites || []).includes(game.id);
    const mine = saved.picked.includes(game.genre) ? ' is-pick' : '';
    return `
      <article class="nh-card nh-card--favorite nh-card--foryou${mine}" data-game-card="${esc(game.id)}" data-for-you-genre="${esc(game.genre)}">
        <div class="nh-art-button nh-art-wrap nh-art-wrap--badge placeholder-art">
          <a class="nh-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}"><span class="nh-art placeholder-art"></span></a>
          <button class="nh-fav${fav ? ' is-active' : ''}" type="button" data-action="toggle-favorite" data-id="${esc(game.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove' : 'Add'} ${esc(game.title)} ${fav ? 'from' : 'to'} favorites" title="${fav ? 'Remove from favorites' : 'Add to favorites'}">${icon(fav ? 'heart-fill' : 'heart')}</button>
        </div>
        <a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>
        <p class="nh-card-detail">${esc(genre.label)}${mine ? ' · your pick' : ''}</p>
      </article>`;
  }).join('');
  return `
    <section class="nh-section nh-section--foryou" data-for-you data-for-you-picks="${esc(saved.picked.join(','))}" aria-labelledby="nh-foryou-title">
      <div class="nh-head">
        <h2 id="nh-foryou-title">For you${single ? ` <span class="nh-count">Because you like ${esc(labels[0])}</span>` : ''}</h2>
        <div class="nh-head-tools"><span class="nh-foryou-picks">${icon('sparkles')}Your genres: ${esc(picksText)}</span><a class="nh-see-all" href="#/discover">Discover ${icon('chevron-right')}</a></div>
      </div>
      <div class="nh-grid nh-grid--favorites nh-grid--foryou">${cards}</div>
    </section>`;
}
