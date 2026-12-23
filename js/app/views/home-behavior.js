// FlipPlayd — home page behaviour for the new-UI layout.
// Runs after .nh-page is rendered: the search box filters the three rows, the
// side list marks the current section and closes on narrow screens.

import { mountSearchSuggest } from './search-suggest.js';
import { recordSearch } from './recent-searches.js';

function normalize(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function initHome(root) {
  /* The router passes the .view wrapper; the home root sits one level inside. */
  const scope = root && root.matches && root.matches('[data-nh]') ? root : (root && root.querySelector ? root.querySelector('[data-nh]') : null);
  if (!scope) return null;
  root = scope;
  const input = root.querySelector('[data-nh-search]');
  const clear = root.querySelector('[data-nh-clear]');
  const empty = root.querySelector('[data-nh-empty]');
  const querySlot = root.querySelector('[data-nh-query]');
  const sections = Array.from(root.querySelectorAll('.nh-section'));
  const favSection = root.querySelector('[data-nh-favorites]');
  const recentSection = root.querySelector('[data-nh-recent]');
  const dailySection = root.querySelector('[data-nh-daily]');
  const streakSection = root.querySelector('[data-play-streak]');
  const questsSection = root.querySelector('[data-daily-quests]');
  const upNextRow = root.querySelector('[data-nh-upnext]');
  const mostPlayedRow = root.querySelector('[data-nh-mostp]');

  const applyFilter = () => {
    const q = normalize(input ? input.value : '');
    let shown = 0;
    sections.forEach((section) => {
      /* While a search is typed, the Game of the Day, Play streak, Favorites and Recently played rows step aside
         and the results show in the rows below. */
      if ((section === dailySection || section === streakSection || section === questsSection || section === favSection || section === recentSection || section === mostPlayedRow) && q) { section.hidden = true; return; }
      /* The Up next row is hidden while the queue is empty. */
      if (section === upNextRow && !section.querySelector('.nh-card')) { section.hidden = true; return; }
      /* "Your most played" stays hidden until the player has play data. */
      if (section === mostPlayedRow && !section.querySelector('.nh-card')) { section.hidden = true; return; }
      let any = false;
      section.querySelectorAll('.nh-card').forEach((card) => {
        const hay = normalize(card.textContent);
        const match = !q || hay.includes(q);
        card.hidden = !match;
        if (match) any = true;
      });
      section.hidden = !any;
      if (any) shown += 1;
    });
    if (clear) clear.hidden = !q;
    if (empty) empty.hidden = !q || shown > 0;
    if (querySlot) querySlot.textContent = input ? input.value.trim() : '';
  };

  /* When the search box is emptied, the Game of the Day card and the Favorites row come back at once,
     even if the other rows have no match and hide. */
  const restore = () => {
    if (dailySection) dailySection.hidden = false;
    if (streakSection) streakSection.hidden = false;
    if (questsSection) questsSection.hidden = false;
    if (favSection) favSection.hidden = false;
  };
  const onInput = () => {
    applyFilter();
    if (input && !normalize(input.value)) restore();
  };
  const onClear = () => {
    if (!input) return;
    input.value = '';
    applyFilter();
    restore();
    input.focus();
    /* The round X clears the box but keeps focus: show the list again for the new text. */
    input.dispatchEvent(new Event('input'));
  };
  if (input) input.addEventListener('input', onInput);
  if (clear) clear.addEventListener('click', onClear);
  /* Enter in the Home search box saves the typed words for the "Recent searches" chips on Discover.
     The row filter already shows the results as the player types. */
  const onSearchEnter = (event) => {
    if (event.key !== 'Enter' || event.defaultPrevented) return;
    if (event.target.closest && event.target.closest('[data-sug-list]')) return;
    if (recordSearch(input.value)) input.dispatchEvent(new CustomEvent('flipplayd:search-saved', { bubbles: true }));
  };
  if (input) input.addEventListener('keydown', onSearchEnter);
  /* The app's top search also listens on document for `/` etc. Do not let typing
     here trigger the global shortcuts or the top search suggestion box. */
  const stop = (event) => event.stopPropagation();
  if (input) {
    input.addEventListener('keydown', stop);
    input.addEventListener('keyup', stop);
  }
  /* Live game suggestions under the box (see search-suggest.js). */
  const stopSuggest = input ? mountSearchSuggest(root, input) : null;

  const side = root.querySelector('#nh-side');
  const sideLinks = Array.from(root.querySelectorAll('[data-nh-side]'));
  const onSideClick = (event) => {
    const link = event.target.closest('[data-nh-side]');
    if (!link) return;
    /* The side "Favorites" link scrolls to the Favorites row on this page ("See all" opens the full list). */
    if (link.dataset.nhAnchor === 'favorites') {
      event.preventDefault();
      if (favSection) favSection.scrollIntoView({ behavior: root.classList.contains('reduce-motion') ? 'auto' : 'smooth', block: 'start' });
    }
    sideLinks.forEach((l) => l.classList.toggle('is-current', l === link));
    root.classList.remove('nh-side-open');
    const btn = root.querySelector('[data-action="nh-sidebar"]');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (link.getAttribute('href') === '#/home' && side) side.scrollIntoView({ block: 'nearest' });
  };
  if (side) side.addEventListener('click', onSideClick);

  const toggle = root.querySelector('[data-action="nh-sidebar"]');
  const onToggle = () => {
    const open = !root.classList.contains('nh-side-open');
    root.classList.toggle('nh-side-open', open);
    if (toggle) toggle.setAttribute('aria-expanded', String(open));
  };
  if (toggle) toggle.addEventListener('click', onToggle);

  const onKey = (event) => {
    if (event.key === 'Escape') {
      if (root.classList.contains('nh-side-open')) {
        root.classList.remove('nh-side-open');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      } else if (input && document.activeElement === input && input.value) {
        input.value = '';
        applyFilter();
      }
    }
  };
  root.addEventListener('keydown', onKey);

  return () => {
    if (stopSuggest) stopSuggest();
    if (input) input.removeEventListener('input', onInput);
    if (input) input.removeEventListener('keydown', onSearchEnter);
    if (clear) clear.removeEventListener('click', onClear);
    if (side) side.removeEventListener('click', onSideClick);
    if (toggle) toggle.removeEventListener('click', onToggle);
    root.removeEventListener('keydown', onKey);
  };
}
