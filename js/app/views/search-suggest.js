// FlipPlayd — live suggestion list for the game search boxes on Home and Discover.
// Typing 2 or more letters shows up to 5 games. A game matches on its name or its category.

import { icon, esc } from '../ui.js';
import { GAMES, GENRE_MAP } from '../data/games.js';

export const MIN_SUGGEST_LETTERS = 2;
export const MAX_SUGGESTIONS = 5;

/* Lower case, no accents. "Pokémon" is also found with "pokemon". */
function fold(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/* "Dragon's Keep" is also found with "dragons", so the marks are dropped for matching. */
function matchText(value) {
  return fold(value).replace(/['’]/g, '');
}

/* Where the match starts and ends in the text without its spaces, for the mint marks. */
function rangeOf(text, terms) {
  const lower = text.toLowerCase();
  const flat = lower.replace(/\s+/g, '');
  for (const term of terms) {
    const at = lower.indexOf(term);
    if (at < 0) continue;
    const lead = lower.slice(0, at).replace(/\s+/g, '').length;
    return [lead, lead + term.replace(/\s+/g, '').length];
  }
  if (flat && terms.length) {
    const joined = terms.join('');
    const at = flat.indexOf(joined);
    if (at >= 0) return [at, at + joined.length];
  }
  return null;
}

/* The letters to show in mint: a name match first, else the category match. */
export function highlightRanges(title, genreLabel, rawQuery) {
  const terms = fold(rawQuery).split(/\s+/).filter(Boolean);
  const nameText = matchText(title);
  const name = rangeOf(nameText, terms);
  if (name) return { part: 'name', range: name, text: title };
  const categoryText = fold(genreLabel);
  const category = rangeOf(categoryText, terms);
  if (category) return { part: 'category', range: category, text: genreLabel };
  return { part: '', range: null, text: '' };
}

/* The list row text: the letters that match the typed words are marked. "rac" marks "Rac" in Racing. */
function listMarkInfo(game, rawQuery) {
  const genre = GENRE_MAP[game.genre];
  const label = genre ? genre.label : '';
  const info = highlightRanges(game.title, label, rawQuery);
  if (info.range) return info;
  /* The letters can run over two words ("ca" in "Cafe" no; "ty ma" in "Mystery Mansion" yes). */
  const terms = fold(rawQuery).split(/\s+/).filter(Boolean);
  const nameText = matchText(game.title);
  const words = nameText.replace(/\s+/g, '');
  const joined = terms.join('');
  const at = words.indexOf(joined);
  if (at >= 0 && joined) return { part: 'name', range: [at, at + joined.length], text: game.title };
  const catJoined = fold(label).replace(/\s+/g, '');
  const catAt = catJoined.indexOf(joined);
  if (catAt >= 0 && joined) return { part: 'category', range: [catAt, catAt + joined.length], text: label };
  return { part: '', range: null, text: '' };
}

/* Up to 5 games whose name or category has the typed letters. Names that start with
   the letters come first, then the busiest games. */
export function suggestGames(rawQuery, games = GAMES, limit = MAX_SUGGESTIONS) {
  const q = fold(rawQuery).trim();
  if (q.length < MIN_SUGGEST_LETTERS) return [];
  const terms = q.split(/\s+/);
  const out = [];
  games.forEach((game) => {
    const name = matchText(game.title);
    const genre = GENRE_MAP[game.genre];
    const category = fold(genre ? genre.label : '');
    const hay = `${name} ${category}`;
    const joined = hay.replace(/\s+/g, '');
    if (!terms.every((term) => hay.includes(term) || joined.includes(term) || joined.includes(terms.join('')))) return;
    let score = 0;
    if (name.startsWith(q)) score = 3;
    else if (name.includes(q)) score = 2;
    else if (category.startsWith(q)) score = 1;
    out.push({ game, score });
  });
  return out
    .sort((a, b) => b.score - a.score || (b.game.players || 0) - (a.game.players || 0))
    .slice(0, limit)
    .map((entry) => entry.game);
}

export function suggestionListHTML(games, rawQuery = '') {
  if (!games.length) {
    return `<li class="srch-sug-empty" role="presentation">${icon('search')}<span>No games match</span></li>`;
  }
  return games.map((game) => {
    const genre = GENRE_MAP[game.genre];
    const label = genre ? genre.label : '';
    const mark = listMarkInfo(game, rawQuery);
    return `
      <li class="srch-sug-row" role="presentation">
        <a class="srch-sug-item" role="option" tabindex="-1" aria-selected="false" id="srch-sug-${esc(game.id)}" href="#/game/${esc(game.id)}" data-sug-id="${esc(game.id)}">
          <img class="srch-sug-art" src="${esc(game.image)}" alt="" width="40" height="40" decoding="async">
          <span class="srch-sug-text">
            <span class="srch-sug-name">${mark.part === 'name' ? markText(mark.text, mark.range) : esc(game.title)}</span>
            <span class="srch-sug-cat">${mark.part === 'category' ? markText(mark.text, mark.range) : esc(label)}</span>
          </span>
        </a>
      </li>`;
  }).join('');
}

/* Text with the matching letters in a mint mark. The text is escaped, so the name is safe. */
function markText(text, range) {
  if (!range || range[0] < 0 || range[1] <= range[0] || range[0] >= text.length) return esc(text);
  const end = Math.min(text.length, range[1]);
  const base = text.slice(0, range[0]);
  const mid = text.slice(range[0], end);
  const tail = text.slice(end);
  return `${esc(base)}<mark class="srch-sug-mark">${esc(mid)}</mark>${esc(tail)}`;
}

const mounted = new Set();
/* Close the list on every search box (for example when the page changes). */
export function closeAllSuggestions() {
  mounted.forEach((api) => api.close());
}

/* Connect one search box to a suggestion list. opts.setSearch(q) pushes a new value into the
   page search (Discover); the chosen game then opens on its own page.
   Returns a cleanup function for the router. */
export function mountSearchSuggest(root, input, opts = {}) {
  if (!input || !input.parentNode) return undefined;
  const owned = [];
  const dropOwned = () => {
    owned.forEach((item) => item.undo());
    owned.length = 0;
  };
  let wrap = input.parentNode;
  if (wrap.classList.contains('nh-search') || wrap.classList.contains('dsc-search')) {
    /* A label around the box that is a direct child of the page head row (Home): the page grid
       looks for .nh-head-row > label.nh-search, so a new box keeps that class on the outer box. */
    const inHead = wrap.classList.contains('nh-search') && wrap.parentElement && wrap.parentElement.classList.contains('nh-head-row');
    if (inHead) wrap = mountOuterLabel(wrap, input);
    else wrap.classList.add('has-sug');
  } else if (wrap.classList.contains('srch-sug-wrap')) {
    wrap = wrap.closest('.srch-sug-wrap');
  } else {
    wrap = mountOuterLabel(wrap, input);
  }
  const listBox = wrap;
  function mountOuterLabel(inner, boxEl) {
    /* A label around a text box (Home) that the page grid places: put a box beside it for the
       list and the click target. The outer box keeps the class and the grid place of the label. */
    const inHeadRow = inner.parentElement && inner.parentElement.classList.contains('nh-head-row');
    const outer = document.createElement('div');
    outer.className = inHeadRow ? 'srch-sug-wrap nh-head-search' : 'srch-sug-wrap';
    const onLabelClick = (event) => {
      if (event.target.closest('[data-sug-list]')) return;
      if (event.target === boxEl) return;
      event.preventDefault();
      boxEl.focus();
      if (boxEl.value) open();
    };
    inner.parentNode.insertBefore(outer, inner);
    outer.appendChild(inner);
    /* The list lines up with the visible box, not with the space around it. */
    if (inHeadRow) { outer.classList.add('srch-sug-wrap--pad'); outer.style.setProperty('--sug-pad', window.getComputedStyle(inner).paddingLeft || '0px'); }
    inner.addEventListener('click', onLabelClick);
    owned.push({ undo() { inner.removeEventListener('click', onLabelClick); outer.parentNode.insertBefore(inner, outer); outer.remove(); } });
    return outer;
  }

  const list = document.createElement('div');
  list.className = 'srch-sug';
  list.id = `srch-sug-list-${Math.random().toString(36).slice(2, 8)}`;
  list.setAttribute('data-sug-list', '');
  list.hidden = true;
  listBox.appendChild(list);
  owned.push({ undo() { listBox.classList.remove('has-sug'); list.remove(); } });

  const box = input;
  box.setAttribute('role', 'combobox');
  box.setAttribute('aria-autocomplete', 'list');
  box.setAttribute('aria-controls', list.id);
  box.setAttribute('aria-expanded', 'false');
  box.setAttribute('aria-haspopup', 'listbox');

  let games = [];
  let active = -1;

  const options = () => Array.from(list.querySelectorAll('[data-sug-id]'));

  const setActive = (index, { scroll = false } = {}) => {
    const rows = options();
    active = index >= 0 && index < rows.length ? index : -1;
    rows.forEach((row, i) => {
      const on = i === active;
      row.classList.toggle('is-active', on);
      row.setAttribute('aria-selected', String(on));
    });
    if (active >= 0) box.setAttribute('aria-activedescendant', rows[active].id);
    else box.removeAttribute('aria-activedescendant');
    /* The keyboard row must be seen: scroll the list if needed, and the page if the list is out of view. */
    if (scroll && active >= 0) {
      const row = rows[active];
      const top = row.getBoundingClientRect().top;
      const bottom = row.getBoundingClientRect().bottom;
      const bounds = list.getBoundingClientRect();
      if (top < bounds.top) list.scrollTop -= (bounds.top - top) + 6;
      else if (bottom > bounds.bottom) list.scrollTop += (bottom - bounds.bottom) + 6;
      row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  const close = () => {
    if (list.hidden) return;
    list.hidden = true;
    list.innerHTML = '';
    games = [];
    active = -1;
    box.setAttribute('aria-expanded', 'false');
    box.removeAttribute('aria-activedescendant');
  };

  const open = () => {
    if (document.activeElement !== box) return;
    const found = suggestGames(box.value);
    if (!found.length && fold(box.value).trim().length < MIN_SUGGEST_LETTERS) { close(); return; }
    games = found;
    list.innerHTML = `<ul class="srch-sug-list" role="listbox" aria-label="Game suggestions">${suggestionListHTML(games, box.value)}</ul>`;
    list.hidden = false;
    box.setAttribute('aria-expanded', 'true');
    setActive(-1);
  };

  const choose = (id) => {
    const game = games.find((g) => g.id === id);
    if (!game) return;
    close();
    box.value = '';
    if (typeof opts.setSearch === 'function') {
      try { opts.setSearch(''); } catch (err) { /* the page search is optional */ }
    }
    window.location.hash = `#/game/${game.id}`;
  };

  const isOpen = () => !list.hidden;
  const inside = (node) => node === wrap || (node instanceof Node && wrap.contains(node));

  const onInput = () => open();
  const onFocus = () => open();
  const onWrapClick = (event) => {
    if (event.target.closest('[data-nh-clear]') || event.target.closest('[data-dsc-clear-q]')) { close(); return; }
    /* The round X on the search field clears the box but keeps focus: show the list for the new text. */
    if (isOpen() || event.target !== box) return;
    window.setTimeout(() => { if (document.activeElement === box) open(); }, 0);
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      if (!isOpen()) open();
      if (!isOpen() || !games.length) return;
      event.preventDefault();
      event.stopPropagation();
      setActive(active + 1 >= games.length ? 0 : active + 1, { scroll: true });
    } else if (event.key === 'ArrowUp') {
      if (!isOpen() || !games.length) return;
      event.preventDefault();
      event.stopPropagation();
      setActive(active - 1 < 0 ? games.length - 1 : active - 1, { scroll: true });
    } else if (event.key === 'Enter') {
      /* With no row highlighted, Enter keeps its old job (the page search runs), also when the list is open. */
      if (!isOpen() || active < 0 || !games[active]) return;
      event.preventDefault();
      event.stopPropagation();
      choose(games[active].id);
    } else if (event.key === 'Escape') {
      if (!isOpen()) return;
      /* Escape only closes the list. The next Escape clears the box, as before. */
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };
  /* A press outside the box closes the list. The press on a game row must still open the link. */
  const onOutsidePress = (event) => {
    if (!isOpen() || inside(event.target)) return;
    close();
  };
  const onDocClick = (event) => {
    if (!isOpen() || inside(event.target)) return;
    close();
  };
  const onDocFocus = (event) => {
    if (!isOpen() || inside(event.target)) return;
    close();
  };
  const onBlur = () => {
    window.setTimeout(() => {
      if (document.activeElement !== box && !inside(document.activeElement)) close();
    }, 0);
  };

  input.addEventListener('input', onInput);
  input.addEventListener('focus', onFocus);
  input.addEventListener('keydown', onKeyDown);
  input.addEventListener('blur', onBlur);
  wrap.addEventListener('click', onWrapClick);
  document.addEventListener('pointerdown', onOutsidePress, true);
  document.addEventListener('mousedown', onOutsidePress, true);
  document.addEventListener('click', onDocClick, true);
  document.addEventListener('focusin', onDocFocus, true);

  const api = { close, isOpen: () => !list.hidden };
  mounted.add(api);

  /* Same object for the page: stop.isOpen() and stop.close() work, and stop() cleans up. */
  const stop = () => {
    mounted.delete(api);
    input.removeEventListener('input', onInput);
    input.removeEventListener('focus', onFocus);
    input.removeEventListener('keydown', onKeyDown);
    input.removeEventListener('blur', onBlur);
    wrap.removeEventListener('click', onWrapClick);
    document.removeEventListener('pointerdown', onOutsidePress, true);
    document.removeEventListener('mousedown', onOutsidePress, true);
    document.removeEventListener('click', onDocClick, true);
    document.removeEventListener('focusin', onDocFocus, true);
    box.removeAttribute('role');
    box.removeAttribute('aria-autocomplete');
    box.removeAttribute('aria-controls');
    box.removeAttribute('aria-expanded');
    box.removeAttribute('aria-haspopup');
    box.removeAttribute('aria-activedescendant');
    dropOwned();
  };
  stop.isOpen = api.isOpen;
  stop.close = api.close;
  return stop;
}
