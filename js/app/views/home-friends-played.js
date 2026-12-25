// FlipPlayd — "Friends played" row on Home.
// Shows 4 to 6 games that the friend names already on the site have played. Each card
// has a small line that says who played the game. The row hides itself when there is
// nothing to show (no friends with games). Read-only: it never changes saved data.

import { icon, esc, genreOf, myRatingBadge } from '../ui.js';
import { GAMES, GAME_MAP } from '../data/games.js';
import { USERS, USER_MAP } from '../data/social.js';
import { rowMenuHTML } from './home-rows.js';

/* The friends used for the row: the saved friends first. With no saved friends yet,
   the players already listed on the site fill the row. */
export function friendsPlayedPeople(state) {
  const ids = Array.isArray(state && state.friends) ? state.friends : [];
  const saved = ids.map((id) => USER_MAP[id]).filter(Boolean);
  /* With no saved friends, use the named players already listed on the site. */
  return saved.length ? saved : USERS.filter((u) => u.name && u.name !== 'Player').slice(0, 4);
}

/* 4 to 6 games with the friend who played each one: [{ game, friend }].
   Games in the catalog only, never the same game twice. */
export function friendsPlayedPicks(state, games = GAMES) {
  const people = friendsPlayedPeople(state);
  const known = new Set(games.map((g) => g.id));
  const seen = new Set();
  const picks = [];
  people.forEach((person) => {
    const favs = Array.isArray(person.favoriteGames) ? person.favoriteGames : [];
    favs.forEach((gid) => {
      if (picks.length >= 6 || seen.has(gid) || !known.has(gid) || !GAME_MAP[gid]) return;
      seen.add(gid);
      picks.push({ game: GAME_MAP[gid], friend: person });
    });
  });
  return picks;
}

function cardHTML(pick) {
  const { game, friend } = pick;
  const genre = genreOf(game.genre);
  const badge = myRatingBadge(game);
  return `
    <article class="nh-card nh-card--favorite nh-card--friends" data-game-card="${esc(game.id)}" data-friend-played="${esc(friend.id)}">
      <div class="nh-art-button nh-art-wrap nh-art-wrap--badge placeholder-art">
        <a class="nh-art-link" href="#/game/${esc(game.id)}" aria-label="Open ${esc(game.title)}">
          <span class="nh-art placeholder-art"></span>
        </a>
        ${badge}
      </div>
      <a class="nh-card-link" href="#/game/${esc(game.id)}"><h3>${icon(genre.icon)}<span>${esc(game.title)}</span></h3></a>
      <p class="nh-card-detail">${esc(genre.label)}</p>
      <p class="nh-friend-line">${icon('users')}<span><strong>${esc(friend.name)}</strong> played this</span></p>
    </article>`;
}

/* The row for Home. Returns '' when fewer than 4 games can be shown. */
export function friendsPlayedSection(state) {
  const picks = friendsPlayedPicks(state);
  if (picks.length < 4) return '';
  const people = friendsPlayedPeople(state);
  const count = new Set(picks.map((p) => p.friend.id)).size;
  const fine = count === 1
    ? `1 friend played these games. ${people.length ? 'Open a friend profile to add more.' : ''}`.trim()
    : `${count} friends played these games.`;
  return `
        <section class="nh-section nh-section--friends-played" data-nh-friends-played aria-labelledby="nh-friends-played-title">
          <div class="nh-head"><h2 id="nh-friends-played-title">Friends played</h2><div class="nh-head-tools"><a class="nh-see-all" href="#/friends">Friends ${icon('chevron-right')}</a>${rowMenuHTML('friendsplayed', 'Friends played')}</div></div>
          <div class="nh-grid nh-grid--favorites nh-grid--friends-played">${picks.map((p) => cardHTML(p)).join('')}</div>
          <p class="nh-continue-fine">${icon('info')} ${esc(fine)}</p>
        </section>`;
}
