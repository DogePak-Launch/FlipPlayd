// FlipPlayd — catalog.
// The catalog holds placeholder entries only: each has the name "Untitled" and no cover art,
// creator, rating, play count, scores, description or dates. Each entry has a few short tags.
// The id, genre, category and tag lists are kept so the pages, filters and saved data of this
// browser keep working.

export const GENRES = [
  { slug: 'adventure', label: 'Adventure', icon: 'compass', color: '#2fd8ff', blurb: 'Explore big worlds and uncover hidden stories.' },
  { slug: 'social', label: 'Social', icon: 'users', color: '#ff7a3d', blurb: 'Hang out, team up and tell your own stories.' },
  { slug: 'arcade', label: 'Arcade', icon: 'gamepad', color: '#b9ff4b', blurb: 'Fast rounds, tricky jumps and quick rematches.' },
  { slug: 'racing', label: 'Racing', icon: 'flag', color: '#7c6cff', blurb: 'Drift, boost and chase the perfect lap.' },
  { slug: 'creative', label: 'Creative', icon: 'palette', color: '#8ef0a8', blurb: 'Build, decorate and share something original.' },
  { slug: 'mystery', label: 'Mystery', icon: 'eye', color: '#a78bfa', blurb: 'Follow clues and solve puzzles together.' },
  { slug: 'roleplay', label: 'Roleplay', icon: 'smile', color: '#ffb84d', blurb: 'Live a different life, one cosy day at a time.' },
  { slug: 'sports', label: 'Sports', icon: 'trophy', color: '#ff8a4c', blurb: 'Arcade sports with big plays and big smiles.' },
  { slug: 'party', label: 'Party', icon: 'sparkles', color: '#2fd8ff', blurb: 'Pick-up-and-play chaos for your whole crew.' },
  { slug: 'horror', label: 'Horror', icon: 'moon', color: '#9b7bff', blurb: 'Spooky-cute scares for brave explorers.' },
];

export const GENRE_MAP = Object.fromEntries(GENRES.map((g) => [g.slug, g]));

/* The eight site categories for the Categories page and the Discover category chips.
   Each category lists games from the catalog. A game can sit in more than one category. */
export const CATEGORIES = [
  { slug: 'action', label: 'Action', icon: 'zap', color: '#ff7a3d', blurb: 'Fast fights, quick rounds and big wins.', games: ['byte-brawl', 'tower-rush', 'dragons-keep', 'skyforge-saga', 'hoop-heroes', 'goal-rush'] },
  { slug: 'adventure', label: 'Adventure', icon: 'compass', color: '#2fd8ff', blurb: 'Explore big worlds and uncover hidden stories.', games: ['adventure-islands', 'skyforge-saga', 'deep-sea-odyssey', 'dragons-keep', 'pixel-detectives', 'mystery-mansion'] },
  { slug: 'tycoon', label: 'Tycoon', icon: 'chart', color: '#ffb84d', blurb: 'Build, grow and run your own little empire.', games: ['starlight-farm', 'cozy-cafe', 'city-life', 'build-explore'] },
  { slug: 'racing', label: 'Racing', icon: 'flag', color: '#7c6cff', blurb: 'Drift, boost and chase the perfect lap.', games: ['speed-legends', 'neon-drift', 'aqua-arena'] },
  { slug: 'obby', label: 'Obby', icon: 'gamepad', color: '#b9ff4b', blurb: 'Jump, dodge and climb tricky obstacle courses.', games: ['tower-rush', 'aqua-arena', 'adventure-islands'] },
  { slug: 'horror', label: 'Horror', icon: 'moon', color: '#9b7bff', blurb: 'Spooky-cute scares for brave explorers.', games: ['hollow-halls', 'mystery-mansion', 'pixel-detectives'] },
  { slug: 'social', label: 'Social', icon: 'users', color: '#ff5fa2', blurb: 'Hang out, team up and tell your own stories.', games: ['city-life', 'cozy-cafe', 'fashion-frenzy', 'mystery-mansion', 'aqua-arena', 'hoop-heroes', 'goal-rush'] },
  { slug: 'sandbox', label: 'Sandbox', icon: 'palette', color: '#8ef0a8', blurb: 'Build, decorate and make a world that is yours.', games: ['build-explore', 'dream-garden', 'starlight-farm', 'fashion-frenzy', 'city-life'] },
];
export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));

/* The placeholder name every catalog entry shows. */
export const PLACEHOLDER_TITLE = 'Untitled';

/* Game tags. Each game has a few short tags. A tag page lists every game with that tag. */
export const TAGS = [
  { slug: 'co-op', label: 'Co-op' },
  { slug: 'fast', label: 'Fast' },
  { slug: 'chill', label: 'Chill' },
  { slug: 'puzzle', label: 'Puzzle' },
  { slug: 'space', label: 'Space' },
  { slug: 'party', label: 'Party' },
  { slug: 'competitive', label: 'Competitive' },
  { slug: 'creative', label: 'Creative' },
  { slug: 'story', label: 'Story' },
  { slug: 'spooky', label: 'Spooky' },
  { slug: 'sports', label: 'Sports' },
  { slug: 'racing', label: 'Racing' },
  { slug: 'building', label: 'Building' },
  { slug: 'cosy', label: 'Cosy' },
  { slug: 'mystery', label: 'Mystery' },
];
export const TAG_MAP = Object.fromEntries(TAGS.map((t) => [t.slug, t]));

/* The catalog entries: id, genre and tags. */
const ENTRIES = [
  ['adventure-islands', 'adventure', ['co-op', 'chill', 'story']],
  ['city-life', 'social', ['chill', 'creative', 'party']],
  ['tower-rush', 'arcade', ['fast', 'co-op', 'competitive']],
  ['speed-legends', 'racing', ['racing', 'fast', 'competitive']],
  ['build-explore', 'creative', ['building', 'creative', 'chill']],
  ['mystery-mansion', 'mystery', ['puzzle', 'mystery', 'co-op']],
  ['skyforge-saga', 'adventure', ['story', 'space', 'co-op']],
  ['neon-drift', 'racing', ['racing', 'fast', 'space']],
  ['deep-sea-odyssey', 'adventure', ['story', 'mystery', 'chill']],
  ['byte-brawl', 'arcade', ['fast', 'competitive', 'party']],
  ['cozy-cafe', 'social', ['chill', 'cosy', 'creative']],
  ['starlight-farm', 'roleplay', ['chill', 'cosy', 'building']],
  ['pixel-detectives', 'mystery', ['puzzle', 'mystery', 'story']],
  ['dragons-keep', 'adventure', ['story', 'co-op', 'competitive']],
  ['hoop-heroes', 'sports', ['sports', 'party', 'competitive']],
  ['aqua-arena', 'party', ['party', 'fast', 'competitive']],
  ['hollow-halls', 'horror', ['spooky', 'puzzle', 'co-op']],
  ['dream-garden', 'creative', ['chill', 'creative', 'cosy']],
  ['fashion-frenzy', 'roleplay', ['creative', 'cosy', 'party']],
  ['goal-rush', 'sports', ['sports', 'fast', 'party']],
];

export const GAMES = ENTRIES.map(([id, genre, tags]) => ({
  id, genre, title: PLACEHOLDER_TITLE, image: '', isPlaceholder: true, tags: (tags || []).filter((t) => TAG_MAP[t]),
}));

export const GAME_MAP = Object.fromEntries(GAMES.map((g) => [g.id, g]));
export const FEATURED_GAME_IDS = ['skyforge-saga', 'tower-rush', 'speed-legends'];
export const HIDDEN_GEM_IDS = ['mystery-mansion', 'deep-sea-odyssey', 'starlight-farm', 'dream-garden'];
export const ORIGINAL_IDS = [];

export const COLLECTIONS = [
  {
    id: 'hidden-gems', title: 'Hidden Gems', tag: 'Curated by FlipPlayd',
    description: 'Brilliant worlds with smaller crowds. Give one of these underrated experiences a spotlight.',
    image: '', saves: 4820, updated: '2026-12-19',
    games: ['mystery-mansion', 'deep-sea-odyssey', 'starlight-farm', 'dream-garden'],
  },
  {
    id: 'cozy-afternoons', title: 'Cozy Afternoons', tag: 'Mood: warm & slow',
    description: 'Low-pressure worlds for a relaxed session. Grab a snack and settle in.',
    image: '', saves: 6310, updated: '2026-12-15',
    games: ['city-life', 'cozy-cafe', 'starlight-farm', 'build-explore', 'fashion-frenzy'],
  },
  {
    id: 'speed-and-neon', title: 'Speed & Neon', tag: 'High energy',
    description: 'Boost meters, drifting corners and bright lights. For when you want to go fast.',
    image: '', saves: 7190, updated: '2026-12-17',
    games: ['speed-legends', 'neon-drift', 'tower-rush', 'aqua-arena'],
  },
  {
    id: 'friends-night', title: 'Friends Night', tag: 'Play together',
    description: 'Pick-up games that get a whole party laughing. Short rounds, instant rematches.',
    image: '', saves: 9840, updated: '2026-12-20',
    games: ['tower-rush', 'byte-brawl', 'aqua-arena', 'hoop-heroes', 'goal-rush', 'mystery-mansion'],
  },
  {
    id: 'story-explorers', title: 'Story Explorers', tag: 'Big adventures',
    description: 'Worlds with secrets to uncover, from floating islands to neon noir streets.',
    image: '', saves: 5420, updated: '2026-12-18',
    games: ['adventure-islands', 'skyforge-saga', 'deep-sea-odyssey', 'dragons-keep', 'pixel-detectives'],
  },
  {
    id: 'creative-starters', title: 'Creative Starters', tag: 'Make something',
    description: 'Build, decorate and style your own corner of FlipPlayd.',
    image: '', saves: 3980, updated: '2026-12-12',
    games: ['build-explore', 'dream-garden', 'cozy-cafe', 'fashion-frenzy'],
  },
];

export const COLLECTION_MAP = Object.fromEntries(COLLECTIONS.map((c) => [c.id, c]));

/* There are no player reviews to show: the old sample review texts are gone. */
export const REVIEW_POOL = {};

export function ratingBreakdown() {
  return [0, 0, 0, 0, 0];
}

export function gamesByGenre(slug) {
  return GAMES.filter((g) => g.genre === slug);
}

/* Every game with one tag, in catalog order. */
export function gamesByTag(slug) {
  return GAMES.filter((g) => Array.isArray(g.tags) && g.tags.includes(slug));
}

/* Tags that at least one game has, with the number of games for each. */
export function usedTags() {
  return TAGS.map((t) => ({ ...t, count: GAMES.filter((g) => Array.isArray(g.tags) && g.tags.includes(t.slug)).length })).filter((t) => t.count > 0);
}

/* The tags of one game, in catalog order, as { slug, label } objects. */
export function tagsOf(game) {
  if (!game || !Array.isArray(game.tags)) return [];
  return game.tags.map((slug) => TAG_MAP[slug]).filter(Boolean);
}
