// FlipPlayd — "What's new" page (#/whats-new). A short list of recent updates,
// each with one line and a link to the page where it lives.

import { icon, esc, pageHead } from '../ui.js';

const UPDATES = [
  {
    key: 'daily-goal', icon: 'flame', title: 'Daily goal',
    line: 'Set a daily play goal on Home and see how many minutes you played today.',
    href: '#/home', link: 'Open Home',
  },
  {
    key: 'library', icon: 'library', title: 'Library',
    line: 'Your favorites, Play later and every collection in one counted list.',
    href: '#/library', link: 'Open Library',
  },
  {
    key: 'leaderboards', icon: 'trophy', title: 'Leaderboards',
    line: 'Top rated, Most played and Newest tabs built from the data on this device.',
    href: '#/leaderboards', link: 'Open Leaderboards',
  },
  {
    key: 'tips', icon: 'sparkles', title: 'Tips',
    line: 'Add short tips at the bottom of any game page. They stay on this device.',
    href: '#/game/tower-rush', link: 'Open a game page',
  },
  {
    key: 'play-now', icon: 'play', title: 'Play now counts',
    line: 'The Play button now says Play now or Play again, and each start adds one play.',
    href: '#/profile/me', link: 'Open your profile',
  },
  {
    key: 'all-games', icon: 'gamepad', title: 'All games A to Z',
    line: 'Every game in one list, with a letter bar, a sort select and genre chips.',
    href: '#/all', link: 'Open All games',
  },
  {
    key: 'genre-pages', icon: 'grid', title: 'Genre pages',
    line: 'Each genre has its own page with its games and a short description.',
    href: '#/genre/adventure', link: 'Open a genre page',
  },
  {
    key: 'whats-new', icon: 'info', title: "What's new",
    line: 'This list of recent updates, linked from the footer and the Help page.',
    href: '#/whats-new', link: "Open What's new",
  },
];

export function whatsNewView() {
  const rows = UPDATES.map((item) => `
    <li class="wn-row" data-wn-item="${esc(item.key)}">
      <span class="wn-icon" aria-hidden="true">${icon(item.icon)}</span>
      <div class="wn-copy">
        <h2>${esc(item.title)}</h2>
        <p>${esc(item.line)}</p>
      </div>
      <a class="btn btn-ghost btn-sm wn-link" href="${esc(item.href)}">${esc(item.link)} ${icon('arrow-right')}</a>
    </li>`).join('');
  const html = `
  <div class="page page--whatsnew">
    ${pageHead({
    eyebrow: `${icon('sparkles')} WHAT'S NEW`,
    title: "What's new on FlipPlayd.",
    desc: 'Recent updates to the website. Each one links to the page where you can use it.',
    actions: `<a class="btn btn-ghost" href="#/help">${icon('info')} Help</a><a class="btn btn-primary" href="#/home">${icon('home')} Back to Home</a>`,
  })}
    <ul class="wn-list panel" data-wn-list>${rows}</ul>
  </div>`;
  return { title: "What's New", html };
}
