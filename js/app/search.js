// FlipPlayd — demo search across games, creators and collections.

import { GAMES, COLLECTIONS, GENRE_MAP } from './data/games.js';
import { CREATORS, USER_MAP } from './data/social.js';
import { getCreator } from './ui.js';
import { creatorName } from './views/creator.js';

function normalize(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export const TRENDING = ['hidden gems', 'Creator', 'cosy', 'racing', 'mystery', 'sports', 'creative'];

export function searchAll(rawQuery, state) {
  const q = normalize(rawQuery);
  const empty = { games: [], creators: [], collections: [], total: 0, query: String(rawQuery || '').trim() };
  if (!q) return empty;
  const terms = q.split(/\s+/).filter(Boolean);

  const matchesAll = (text) => terms.every((term) => text.includes(term));
  const scoreText = (primary, secondary) => {
    let score = 0;
    if (normalize(primary) === q) score += 120;
    else if (normalize(primary).startsWith(q)) score += 80;
    else if (normalize(primary).includes(q)) score += 50;
    terms.forEach((term) => {
      if (normalize(primary).includes(term)) score += 22;
      if (normalize(secondary).includes(term)) score += 8;
    });
    return score;
  };

  const games = GAMES.map((game) => {
    const genre = GENRE_MAP[game.genre];
    const hay = normalize([game.title, genre ? genre.label : ''].join(' '));
    if (!matchesAll(hay)) return null;
    const score = scoreText(game.title, genre ? genre.label : '');
    return { game, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).map((entry) => entry.game);

  const allCreators = CREATORS.slice();
  const me = state ? getCreator('me', state) : null;
  const creatorPool = me ? [me, ...allCreators] : allCreators;
  const creators = creatorPool.map((creator) => {
    const hay = normalize([creator.name, creator.handle, creator.tagline, creator.bio, (creator.badges || []).join(' ')].join(' '));
    if (!matchesAll(hay)) return null;
    const score = scoreText(creator.name, [creator.handle, creator.tagline, creator.bio].join(' '));
    return { creator, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).map((entry) => entry.creator);

  const collections = COLLECTIONS.map((col) => {
    const hay = normalize([col.title, col.tag, col.description].join(' '));
    if (!matchesAll(hay)) return null;
    return { col, score: scoreText(col.title, [col.tag, col.description].join(' ')) };
  }).filter(Boolean).sort((a, b) => b.score - a.score).map((entry) => entry.col);

  return { games, creators, collections, total: games.length + creators.length + collections.length, query: String(rawQuery || '').trim() };
}

export function suggestionsFor(rawQuery, state, limit = 6) {
  const q = normalize(rawQuery);
  if (!q) return [];
  const out = [];
  const games = GAMES.filter((g) => normalize([g.title, GENRE_MAP[g.genre] ? GENRE_MAP[g.genre].label : ''].join(' ')).includes(q)).slice(0, 4);
  games.forEach((g) => out.push({ type: 'game', id: g.id, title: g.title, sub: GENRE_MAP[g.genre] ? GENRE_MAP[g.genre].label : '', href: `#/game/${g.id}`, image: '' }));
  const creators = CREATORS.filter((c) => normalize([c.name, c.handle, c.tagline].join(' ')).includes(q)).slice(0, 2);
  creators.forEach((c) => out.push({ type: 'creator', id: c.id, title: creatorName(c), sub: c.handle && c.handle !== 'creator' ? `Creator · @${c.handle}` : 'Creator', href: `#/creators/${c.id}`, accent: c.accent, initials: c.id === 'me' ? 'ME' : 'CR' }));
  const cols = COLLECTIONS.filter((c) => normalize([c.title, c.tag, c.description].join(' ')).includes(q)).slice(0, 1);
  cols.forEach((c) => out.push({ type: 'collection', id: c.id, title: c.title, sub: 'Featured collection', href: `#/collection/${c.id}`, image: c.image }));
  const users = Object.values(USER_MAP).filter((u) => normalize([u.name, u.handle].join(' ')).includes(q)).slice(0, 1);
  users.forEach((u) => out.push({ type: 'user', id: u.id, title: u.name, sub: `Player · @${u.handle}`, href: `#/profile/${u.id}`, image: u.avatarSrc, accent: u.accent, initials: u.initials }));
  return out.slice(0, limit);
}
