// FlipPlayd — "Print game list" for a collection page (#/collection/<id>).
// The button opens the browser print dialog. A print-only list holds the title,
// your display name, the date, and the genre and link of every game in the collection.
// No new page route is used.

import { icon, esc, genreOf, fmtDate } from '../ui.js';
import { readProfileName } from './profile-name.js';

/* The print-only list. Screen styles hide it; the print styles show only this list. */
export function printListHTML(title, games = []) {
  const who = readProfileName();
  const today = fmtDate(new Date().toISOString());
  const rows = (games || []).map((g) => {
    const genre = genreOf(g.genre);
    const url = `${window.location.origin}${window.location.pathname}#/game/${g.id}`;
    return `<li data-print-game="${esc(g.id)}"><strong>${esc(g.title)}</strong><span class="col-print-genre">${esc(genre.label)}</span><a href="${esc(url)}">${esc(url)}</a></li>`;
  }).join('');
  return `
    <section class="col-print-list" data-col-print-list aria-hidden="true">
      <h1>${esc(title)}</h1>
      <p class="col-print-meta" data-col-print-meta>By ${esc(who)} · ${esc(today)}</p>
      <p>${games.length} ${games.length === 1 ? 'game' : 'games'} · FlipPlayd collection</p>
      <ol>${rows}</ol>
    </section>`;
}

/* The button in the collection hero actions. */
export function printButtonHTML() {
  return `<button class="btn btn-hero-ghost btn-lg col-print-btn" type="button" data-col-print title="Open the print dialog with a clean list of this collection's games"><span data-icon>${icon('list')}</span><span>Print game list</span></button>`;
}

/* Wire the button. Returns a cleanup function. */
export function mountCollectionPrint(root) {
  const page = root && root.querySelector ? (root.querySelector('.page--collection') || root) : null;
  if (!page) return undefined;
  const onClick = (event) => {
    const btn = event.target && event.target.closest ? event.target.closest('[data-col-print]') : null;
    if (!btn || !page.contains(btn)) return;
    event.preventDefault();
    try { window.print(); } catch (err) { /* print not available in this browser */ }
  };
  page.addEventListener('click', onClick);
  return () => page.removeEventListener('click', onClick);
}
