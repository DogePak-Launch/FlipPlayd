// FlipPlayd — demonstration catalog. Every title, count and creator here is sample data.

const IMG = 'assets/images/';
const ART = 'assets/games/';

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
   Each category lists real games from the catalog. A game can sit in more than one category. */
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

function servers(ping) {
  return [
    { id: 'eu-west', name: 'Europe West', ping, status: 'online' },
    { id: 'us-east', name: 'US East', ping: ping + 68, status: 'online' },
    { id: 'asia-east', name: 'Asia East', ping: ping + 112, status: 'busy' },
  ];
}

export const GAMES = [
  {
    id: 'adventure-islands', title: 'Adventure Islands', creatorId: 'c1', genre: 'adventure',
    tags: ['Co-op exploration', 'Floating worlds', 'Treasure hunts', 'Cross-platform'],
    image: IMG + 'game-adventure.webp',
    tagline: 'Chart floating isles and sail the clouds with friends.',
    description: 'Climb crystal peaks, cross rope bridges and uncover the secrets of a world that never stops floating. Team up with friends to chart new islands, solve ancient sky-shrine puzzles and race to recover the lost Star Compass. Built for curious explorers and the friends who join the ride.',
    players: 12400, rating: 4.8, ratingsCount: 2140, favoritesCount: 48200, visits: 1240000,
    releaseDate: '2026-09-18', updated: '2026-12-14', version: '1.4.2', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(24),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['story-explorers'], accent: '#2fd8ff',
  },
  {
    id: 'city-life', title: 'City Life', creatorId: 'c2', genre: 'social',
    tags: ['Life sim', 'Player homes', 'Social hangouts', 'Cosy'],
    image: IMG + 'game-city.webp',
    tagline: 'Design your block, run a corner cafe and meet your neighbors.',
    description: 'Create a home that feels like you, decorate every corner and bump into friends on streets that change with every season. Open a little shop, join a street festival or simply cruise downtown on a scooter. There is no wrong way to spend a day in the city.',
    players: 8900, rating: 4.6, ratingsCount: 1510, favoritesCount: 36400, visits: 920000,
    releaseDate: '2026-08-02', updated: '2026-12-05', version: '1.7.0', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(28),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['cozy-afternoons'], accent: '#ff7a3d',
  },
  {
    id: 'tower-rush', title: 'Tower Rush', creatorId: 'c3', genre: 'arcade',
    tags: ['Obstacle courses', 'Party chaos', 'Speed runs', 'Cross-platform'],
    image: IMG + 'game-tower.webp',
    heroImage: IMG + 'game-tower.webp',
    heroCopy: 'Climb a twisting tower of traps, jumps and gloriously unfair surprises. How high can you go before your friends catch up?',
    tagline: 'Climb a twisting tower of traps, jumps and surprises.',
    description: 'Every floor is a new test of timing. Dodge swinging beams, bounce off pads and race your friends to the top, then watch them try. Short rounds, rematch buttons that never get old and a new gauntlet every week make Tower Rush easy to start and impossible to put down.',
    players: 21700, rating: 4.9, ratingsCount: 4820, favoritesCount: 91400, visits: 3120000,
    releaseDate: '2026-05-14', updated: '2026-12-19', version: '2.1.0', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(18),
    isOriginal: true, featured: true, hiddenGem: false, isNew: false,
    collections: ['friends-night', 'speed-and-neon'], accent: '#b9ff4b',
  },
  {
    id: 'speed-legends', title: 'Speed Legends', creatorId: 'c4', genre: 'racing',
    tags: ['Arcade racing', 'Time trials', 'Custom karts', 'Cross-platform'],
    image: IMG + 'game-speed.webp',
    heroImage: IMG + 'game-speed.webp',
    heroCopy: 'Drift neon coastlines, chain boosts and leave your rivals in the sparks. Every shortcut is worth the risk.',
    tagline: 'Drift sunset coastlines and leave your rivals in the sparks.',
    description: 'Pick a kart, tune its style and tear along sunset tracks where every shortcut is worth the risk. Chain drifts to fill your boost meter, master eight coastal circuits and challenge friends to async time trials that never end quietly.',
    players: 16200, rating: 4.7, ratingsCount: 2980, favoritesCount: 58600, visits: 1980000,
    releaseDate: '2026-04-26', updated: '2026-12-08', version: '2.0.3', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(20),
    isOriginal: true, featured: true, hiddenGem: false, isNew: false,
    collections: ['speed-and-neon'], accent: '#7c6cff',
  },
  {
    id: 'build-explore', title: 'Build & Explore', creatorId: 'c5', genre: 'creative',
    tags: ['Sandbox building', 'Share worlds', 'Creative tools', 'Cross-platform'],
    image: IMG + 'game-build.webp',
    tagline: 'Start with a patch of sky and finish with a kingdom.',
    description: 'Stack, sculpt and share floating places that other players can explore. Snap blocks together with friendly tools, paint with glowing materials and publish your world for friends to wander. Whether you build a tiny treehouse or a whole sky citadel, the only limit is your imagination.',
    players: 9600, rating: 4.8, ratingsCount: 1870, favoritesCount: 42100, visits: 1120000,
    releaseDate: '2026-03-11', updated: '2026-12-10', version: '3.2.1', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet'], servers: servers(26),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['cozy-afternoons', 'creative-starters'], accent: '#8ef0a8',
  },
  {
    id: 'mystery-mansion', title: 'Mystery Mansion', creatorId: 'c6', genre: 'mystery',
    tags: ['Co-op puzzles', 'Hidden clues', 'Spooky-cute'],
    image: IMG + 'game-mystery.webp',
    tagline: 'Solve playful puzzles and befriend the manor\'s shy ghosts.',
    description: 'Every creaking door hides a clue. Team up with up to four friends, think sideways and piece together a mystery that changes each time you play. The mansion is full of friendly ghosts, secret passages and riddles that reward looking twice.',
    players: 5300, rating: 4.5, ratingsCount: 870, favoritesCount: 21800, visits: 510000,
    releaseDate: '2026-02-07', updated: '2026-11-27', version: '1.9.4', ageRating: '10+',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(32),
    isOriginal: true, featured: false, hiddenGem: true, isNew: false,
    collections: ['hidden-gems', 'friends-night'], accent: '#a78bfa',
  },
  {
    id: 'skyforge-saga', title: 'Skyforge Saga', creatorId: 'c1', genre: 'adventure',
    tags: ['Action adventure', 'Co-op quests', 'Crafting', 'Season 1'],
    image: ART + 'skyforge.svg', banner: IMG + 'hero-poster.webp', heroImage: IMG + 'hero-poster.webp',
    heroCopy: 'Forge your legend above the clouds. Team up, craft mythical gear and defend the floating citadel from the coming storm.',
    tagline: 'Forge your legend in a world above the clouds.',
    description: 'The floating citadel of Skyforge has awakened, and its ancient forges need a new keeper. Explore drifting islands, craft gear from sky-crystal and team up for three-player quests across a hand-built world. Season 1 introduces the Stormfront raid and a brand-new airship hub.',
    players: 18400, rating: 4.9, ratingsCount: 3120, favoritesCount: 61400, visits: 2140000,
    releaseDate: '2026-12-12', updated: '2026-12-18', version: '1.1.0', ageRating: '10+',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(22),
    isOriginal: true, featured: true, hiddenGem: false, isNew: true,
    collections: ['story-explorers'], accent: '#7c6cff', isOriginalSpotlight: true,
  },
  {
    id: 'neon-drift', title: 'Neon Drift', creatorId: 'c4', genre: 'racing',
    tags: ['Anti-gravity racing', 'Neon city', 'Ranked laps', 'New'],
    image: ART + 'neon-drift.svg',
    tagline: 'Hover through rain-slick streets at the speed of light.',
    description: 'Slide a hover car around glowing city corners where every wall is a suggestion and every drift earns electric boost. Neon Drift trades sunny coastlines for midnight skylines, with eight reverse-layout tracks and a weekly ghost league for your friends list.',
    players: 11500, rating: 4.7, ratingsCount: 1480, favoritesCount: 28900, visits: 740000,
    releaseDate: '2026-12-05', updated: '2026-12-16', version: '1.0.3', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(19),
    isOriginal: true, featured: true, hiddenGem: false, isNew: true,
    collections: ['speed-and-neon'], accent: '#7c6cff',
  },
  {
    id: 'deep-sea-odyssey', title: 'Deep Sea Odyssey', creatorId: 'c7', genre: 'adventure',
    tags: ['Underwater exploration', 'Chill pace', 'Marine life', 'Hidden gem'],
    image: ART + 'deep-sea.svg',
    tagline: 'Pilot a tiny submarine into a glowing blue unknown.',
    description: 'Take the helm of the Nautilus Jr., a bright little submarine with a big heart. Chart luminous reefs, befriend cube-shaped sea creatures and piece together the story of a forgotten city beneath the waves. A calm, gorgeous adventure for one or two players.',
    players: 6800, rating: 4.8, ratingsCount: 940, favoritesCount: 24700, visits: 480000,
    releaseDate: '2026-10-10', updated: '2026-12-09', version: '2.0.1', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet'], servers: servers(30),
    isOriginal: true, featured: false, hiddenGem: true, isNew: false,
    collections: ['hidden-gems', 'story-explorers'], accent: '#2fd8ff',
  },
  {
    id: 'byte-brawl', title: 'Byte Brawl', creatorId: 'c3', genre: 'arcade',
    tags: ['Arena brawler', '4 players', 'Quick rounds', 'New'],
    image: ART + 'byte-brawl.svg',
    tagline: 'Bounce, bonk and blast your friends out of the arena.',
    description: 'Pick a tiny robot, grab a glowing orb and send your friends flying in fast two-minute arena rounds. Six robots with different bounce styles, party-friendly drop-in lobbies and a chaos dial that goes up to eleven. Best played loud.',
    players: 14100, rating: 4.5, ratingsCount: 1720, favoritesCount: 33700, visits: 1060000,
    releaseDate: '2026-12-01', updated: '2026-12-15', version: '1.3.0', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(21),
    isOriginal: true, featured: false, hiddenGem: false, isNew: true,
    collections: ['friends-night'], accent: '#b9ff4b',
  },
  {
    id: 'cozy-cafe', title: 'Cozy Cafe', creatorId: 'c2', genre: 'social',
    tags: ['Cafe sim', 'Baking', 'Friends', 'New'],
    image: ART + 'cozy-cafe.svg',
    tagline: 'Bake, brew and catch up with friends at the corner cafe.',
    description: 'Run the warmest little cafe on the block. Take orders from cute cube customers, stack towering cakes, invent new drinks and invite friends over to hang out on the rooftop patio. No timers, no stress, just good snacks and better company.',
    players: 10200, rating: 4.8, ratingsCount: 1610, favoritesCount: 34900, visits: 890000,
    releaseDate: '2026-11-22', updated: '2026-12-11', version: '1.2.4', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(27),
    isOriginal: true, featured: false, hiddenGem: false, isNew: true,
    collections: ['cozy-afternoons'], accent: '#ff7a3d',
  },
  {
    id: 'starlight-farm', title: 'Starlight Farm', creatorId: 'c8', genre: 'roleplay',
    tags: ['Farming sim', 'Cosy', 'Decorating', 'Hidden gem'],
    image: ART + 'starlight-farm.svg',
    tagline: 'Grow glowing crops under a sky full of stars.',
    description: 'Inherit a sleepy hilltop farm and turn it into the place you always dreamed of. Plant star-shaped crops that glow after sunset, raise round sheep, restore the old windmill and trade recipes with neighbouring farmers. Slow living with a little sparkle.',
    players: 7700, rating: 4.9, ratingsCount: 1100, favoritesCount: 28500, visits: 530000,
    releaseDate: '2026-10-03', updated: '2026-12-07', version: '1.6.0', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(29),
    isOriginal: true, featured: false, hiddenGem: true, isNew: false,
    collections: ['hidden-gems', 'cozy-afternoons'], accent: '#ffb84d',
  },
  {
    id: 'pixel-detectives', title: 'Pixel Detectives', creatorId: 'c6', genre: 'mystery',
    tags: ['Detective', 'Co-op clues', 'Neon noir', 'Story'],
    image: ART + 'pixel-detectives.svg',
    tagline: 'Follow the glowing footprints through a rainy neon city.',
    description: 'A thief is lifting the city\'s brightest signs one by one, and only the Pixel Detectives can crack the case. Work with a partner to question quirky cube residents, connect clues on your case board and solve four self-contained mysteries with satisfying finales.',
    players: 5600, rating: 4.7, ratingsCount: 820, favoritesCount: 19400, visits: 410000,
    releaseDate: '2026-09-26', updated: '2026-11-29', version: '1.2.1', ageRating: '10+',
    devices: ['web', 'chromebook', 'tablet'], servers: servers(31),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['story-explorers'], accent: '#a78bfa',
  },
  {
    id: 'dragons-keep', title: 'Dragon\'s Keep', creatorId: 'c1', genre: 'adventure',
    tags: ['Fantasy', 'Boss battles', 'Co-op', 'Season 2'],
    image: ART + 'dragons-keep.svg',
    tagline: 'Storm a floating keep and befriend its grumpy dragon.',
    description: 'A grumpy dragon has parked itself on the royal keep, and the kingdom needs a hero with snacks. Battle through four colourful keeps, solve elemental gate puzzles and face larger-than-life bosses in co-op. Season 2 adds the Emberwing armor set and a lava forge.',
    players: 19300, rating: 4.8, ratingsCount: 2860, favoritesCount: 55300, visits: 2020000,
    releaseDate: '2026-06-29', updated: '2026-12-03', version: '2.4.0', ageRating: '10+',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(23),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['story-explorers'], accent: '#ff7a3d',
  },
  {
    id: 'hoop-heroes', title: 'Hoop Heroes', creatorId: 'c9', genre: 'sports',
    tags: ['Arcade basketball', '2v2', 'Big dunks'],
    image: ART + 'hoop-heroes.svg',
    tagline: 'Big dunks, bouncy shoes and two-minute 2v2 showdowns.',
    description: 'Fast, silly, arcade basketball made for quick rematches. Choose a hero with a signature special, pass, dodge and launch from way downtown. Matches last two minutes, so the "one more game" count is basically unlimited.',
    players: 9900, rating: 4.4, ratingsCount: 1210, favoritesCount: 19200, visits: 640000,
    releaseDate: '2026-11-08', updated: '2026-12-13', version: '1.1.2', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(25),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['friends-night'], accent: '#ff7a3d',
  },
  {
    id: 'aqua-arena', title: 'Aqua Arena', creatorId: 'c3', genre: 'party',
    tags: ['Water park', 'Party mode', '8 players', 'Minigames'],
    image: ART + 'aqua-arena.svg',
    tagline: 'Slide, splash and survive the wildest water park in town.',
    description: 'Grab your floatie and jump into a rotating set of water-park minigames. Race down twisty slides, dodge the wave machine and hold your ground on disappearing platforms. Bright, bouncy and built for big groups.',
    players: 13200, rating: 4.6, ratingsCount: 1930, favoritesCount: 41200, visits: 1320000,
    releaseDate: '2026-08-21', updated: '2026-11-30', version: '1.8.0', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(20),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['friends-night'], accent: '#2fd8ff',
  },
  {
    id: 'hollow-halls', title: 'Hollow Halls', creatorId: 'c6', genre: 'horror',
    tags: ['Spooky-cute', 'Co-op scares', 'Flashlight puzzles', '13+'],
    image: ART + 'hollow-halls.svg',
    tagline: 'Tiptoe through a very haunted school after midnight.',
    description: 'Detention ended hours ago, but the lights in Hollow Hall are still flickering. Explore with up to three friends, share flashlight battery and solve shadow puzzles while the hallways rearrange themselves. More playful than terrifying, with jump scares you can turn down in settings.',
    players: 7300, rating: 4.5, ratingsCount: 990, favoritesCount: 17400, visits: 390000,
    releaseDate: '2026-10-28', updated: '2026-12-02', version: '1.2.0', ageRating: '13+',
    devices: ['web', 'chromebook', 'tablet'], servers: servers(34),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: [], accent: '#9b7bff',
  },
  {
    id: 'dream-garden', title: 'Dream Garden', creatorId: 'c5', genre: 'creative',
    tags: ['Garden builder', 'Relaxing', 'Share creations', 'Hidden gem'],
    image: ART + 'dream-garden.svg',
    tagline: 'Plant impossible flowers and share your tiny glowing world.',
    description: 'Plant a seed, paint the sky and watch a floating garden bloom around you. Dream Garden is a gentle creative sandbox where every flower is a tiny light source and every creation can be shared with friends by link. Perfect for a quiet ten minutes or a long Sunday build.',
    players: 4100, rating: 4.6, ratingsCount: 510, favoritesCount: 13900, visits: 280000,
    releaseDate: '2026-11-15', updated: '2026-12-08', version: '1.0.5', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(28),
    isOriginal: true, featured: false, hiddenGem: true, isNew: false,
    collections: ['hidden-gems', 'cozy-afternoons', 'creative-starters'], accent: '#8ef0a8',
  },
  {
    id: 'fashion-frenzy', title: 'Fashion Frenzy', creatorId: 'c2', genre: 'roleplay',
    tags: ['Runway', 'Outfit battles', 'Cosmetics', 'Creative'],
    image: ART + 'fashion-frenzy.svg',
    tagline: 'Style bold looks, strike a pose and own the runway.',
    description: 'Mix, match and remix outfits from a wardrobe of playful pieces, then take to the runway for friendly themed challenges. Vote on other players\' looks, unlock new fabrics and turn your avatar into a walking work of art. Confidence strongly recommended.',
    players: 8700, rating: 4.4, ratingsCount: 1180, favoritesCount: 26300, visits: 620000,
    releaseDate: '2026-09-05', updated: '2026-11-21', version: '1.5.1', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(30),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['cozy-afternoons', 'creative-starters'], accent: '#ff7a3d',
  },
  {
    id: 'goal-rush', title: 'Goal Rush', creatorId: 'c9', genre: 'sports',
    tags: ['Arcade football', '3v3', 'Tournaments'],
    image: ART + 'goal-rush.svg',
    tagline: 'Three-a-side football with rocket shots and wobbly keepers.',
    description: 'Compact pitches, oversized goals and a power shot meter that sends the ball into orbit. Build a squad of three, pick a captain with a wild special move and climb the weekend tournament ladder. Easy to learn, ridiculous in the best way.',
    players: 15800, rating: 4.6, ratingsCount: 2240, favoritesCount: 38900, visits: 1380000,
    releaseDate: '2026-07-17', updated: '2026-12-01', version: '1.9.3', ageRating: 'E',
    devices: ['web', 'chromebook', 'tablet', 'mobile'], servers: servers(22),
    isOriginal: true, featured: false, hiddenGem: false, isNew: false,
    collections: ['friends-night'], accent: '#2fd8ff',
  },
];

export const GAME_MAP = Object.fromEntries(GAMES.map((g) => [g.id, g]));
export const FEATURED_GAME_IDS = ['skyforge-saga', 'tower-rush', 'speed-legends'];
export const HIDDEN_GEM_IDS = GAMES.filter((g) => g.hiddenGem).map((g) => g.id);
export const ORIGINAL_IDS = ['tower-rush', 'speed-legends', 'adventure-islands', 'city-life', 'build-explore', 'mystery-mansion', 'skyforge-saga', 'cozy-cafe'];

export const COLLECTIONS = [
  {
    id: 'hidden-gems', title: 'Hidden Gems', tag: 'Curated by FlipPlayd',
    description: 'Brilliant worlds with smaller crowds. Give one of these underrated experiences a spotlight.',
    image: ART + 'starlight-farm.svg', accent: '#b9ff4b', saves: 4820, updated: '2026-12-19',
    games: ['mystery-mansion', 'deep-sea-odyssey', 'starlight-farm', 'dream-garden'],
  },
  {
    id: 'cozy-afternoons', title: 'Cozy Afternoons', tag: 'Mood: warm & slow',
    description: 'Low-pressure worlds for a relaxed session. Grab a snack and settle in.',
    image: IMG + 'game-build.webp', accent: '#ffb84d', saves: 6310, updated: '2026-12-15',
    games: ['city-life', 'cozy-cafe', 'starlight-farm', 'build-explore', 'fashion-frenzy'],
  },
  {
    id: 'speed-and-neon', title: 'Speed & Neon', tag: 'High energy',
    description: 'Boost meters, drifting corners and bright lights. For when you want to go fast.',
    image: IMG + 'game-speed.webp', accent: '#7c6cff', saves: 7190, updated: '2026-12-17',
    games: ['speed-legends', 'neon-drift', 'tower-rush', 'aqua-arena'],
  },
  {
    id: 'friends-night', title: 'Friends Night', tag: 'Play together',
    description: 'Pick-up games that get a whole party laughing. Short rounds, instant rematches.',
    image: IMG + 'community-party.webp', accent: '#ff7a3d', saves: 9840, updated: '2026-12-20',
    games: ['tower-rush', 'byte-brawl', 'aqua-arena', 'hoop-heroes', 'goal-rush', 'mystery-mansion'],
  },
  {
    id: 'story-explorers', title: 'Story Explorers', tag: 'Big adventures',
    description: 'Worlds with secrets to uncover, from floating islands to neon noir streets.',
    image: IMG + 'hero-poster.webp', accent: '#2fd8ff', saves: 5420, updated: '2026-12-18',
    games: ['adventure-islands', 'skyforge-saga', 'deep-sea-odyssey', 'dragons-keep', 'pixel-detectives'],
  },
  {
    id: 'creative-starters', title: 'Creative Starters', tag: 'Make something',
    description: 'Build, decorate and style your own corner of FlipPlayd.',
    image: IMG + 'studio-canvas.webp', accent: '#8ef0a8', saves: 3980, updated: '2026-12-12',
    games: ['build-explore', 'dream-garden', 'cozy-cafe', 'fashion-frenzy'],
  },
];

export const COLLECTION_MAP = Object.fromEntries(COLLECTIONS.map((c) => [c.id, c]));

export const REVIEW_POOL = {
  adventure: [
    { rating: 5, title: 'Every island feels handcrafted', body: 'Spent a whole afternoon exploring with two friends and we still found a new shortcut. The art is gorgeous and the puzzles are clever without ever being frustrating.' },
    { rating: 5, title: 'My comfort game', body: 'It is so easy to jump in for ten minutes or three hours. Cross-platform play works really well on my tablet, and the world feels alive.' },
    { rating: 4, title: 'Brilliant co-op, tiny camera gripes', body: 'Love the treasure hunts and the sky views. The camera gets a little tight on rope bridges, but that is a small thing in a really lovely game.' },
  ],
  social: [
    { rating: 5, title: 'The cosiest place on FlipPlayd', body: 'I opened a tiny cafe with my friends and now we hang out there every evening. The little details, from the lights to the music, are perfect.' },
    { rating: 5, title: 'So much to decorate', body: 'Every update adds fun furniture and outfits. It runs smoothly on my Chromebook and the controls are simple to learn.' },
    { rating: 4, title: 'Relaxing and full of charm', body: 'No pressure, no timers, just good vibes. I would love more neighbourhoods, but what is here already feels really complete.' },
  ],
  arcade: [
    { rating: 5, title: 'One more round, I promise', body: 'The controls are tight and the rounds are short enough that losing never feels bad. My whole group plays this every Friday.' },
    { rating: 5, title: 'Perfect party game', body: 'Easy for anyone to pick up and chaotic in the best way. The new arena is brilliant and the rematch flow is super fast.' },
    { rating: 4, title: 'Great fun, watch out for the traps', body: 'I have fallen off the same platform about forty times and I keep coming back. Smooth on mobile and the music is a banger.' },
  ],
  racing: [
    { rating: 5, title: 'Drift physics feel amazing', body: 'Chaining a full boost around a corner is pure joy. The tracks are bright and readable, and time trials keep me coming back.' },
    { rating: 5, title: 'Fast, colourful and fair', body: 'You can feel yourself getting better every run. Racing with friends is a blast and I love customising my kart.' },
    { rating: 4, title: 'Super smooth on Chromebook', body: 'Looks fantastic and runs really well. A couple of tracks are tough at first, but learning the shortcuts is half the fun.' },
  ],
  creative: [
    { rating: 5, title: 'Building feels effortless', body: 'The tools snap together so nicely and the glowing materials make everything look magical. I built a whole floating library in one evening.' },
    { rating: 5, title: 'Endless ideas', body: 'Visiting friends\' worlds is my favourite part. Every week someone makes something I never would have thought of.' },
    { rating: 4, title: 'Lovely creative sandbox', body: 'Really approachable even if you have never built anything before. More block shapes would be nice, but it is already wonderful.' },
  ],
  mystery: [
    { rating: 5, title: 'Clever clues, great scares', body: 'Solving this with friends was so satisfying. The ghosts are more cute than scary and the twists actually surprised us.' },
    { rating: 5, title: 'A proper co-op puzzle night', body: 'Everyone gets a job to do and nobody feels left out. The atmosphere is fantastic and the music sets the mood perfectly.' },
    { rating: 4, title: 'Spooky and smart', body: 'The riddles hit the sweet spot between tricky and fair. We solved the first case in an hour and immediately started the next.' },
  ],
  roleplay: [
    { rating: 5, title: 'Pure cosy magic', body: 'I planned to try this for five minutes and stayed for two hours. Every little thing you grow or make feels rewarding.' },
    { rating: 5, title: 'The nicest community', body: 'Visited a friend\'s place, swapped recipes and ended up redesigning my whole garden. Relaxing and full of heart.' },
    { rating: 4, title: 'A little slice of calm', body: 'Gorgeous glow effects and a lovely soundtrack. Would love more storage space, but I am hooked.' },
  ],
  sports: [
    { rating: 5, title: 'Hilarious and competitive', body: 'Two-minute matches are the perfect length. The special shots are ridiculous and the celebration animations make everyone laugh.' },
    { rating: 4, title: 'Easy to pick up', body: 'My little cousin beat me on her first go, so it is definitely beginner friendly. Responsive controls and bright, clear arenas.' },
    { rating: 4, title: 'Great with a group', body: 'We ran a mini tournament with six friends and it was a riot. A couple more arenas would make it perfect.' },
  ],
  party: [
    { rating: 5, title: 'Chaos in the best way', body: 'Played with a full lobby and nobody stopped laughing. The minigames rotate quickly so it never gets stale.' },
    { rating: 5, title: 'Instant party favourite', body: 'No long tutorials, just jump in and splash. The water park theme is so bright and cheerful.' },
    { rating: 4, title: 'Wobbly, wild fun', body: 'Some rounds are hilariously unfair, but that is part of the charm. Runs great on every device we tried.' },
  ],
  horror: [
    { rating: 5, title: 'Spooky without being too much', body: 'Perfect for a brave group night. The hallways shifting around you is such a cool idea and the flashlight puzzles are clever.' },
    { rating: 4, title: 'Jump scares you can tune', body: 'I love that there is an option to soften the scares. Really atmospheric lighting and fun co-op moments.' },
    { rating: 4, title: 'Great Halloween vibes', body: 'Played with two friends and we screamed more than we solved clues. Would love a second school building.' },
  ],
};

export function ratingBreakdown(game) {
  const r = game.rating || 4.5;
  const shift = Math.max(0, Math.min(1, (r - 4.2) / 0.8));
  const five = Math.round(52 + shift * 30);
  const four = Math.round(30 - shift * 14);
  const three = Math.max(4, 100 - five - four - 4);
  const two = 3;
  const one = 1;
  return [five, four, three, two, one];
}

export function gamesByGenre(slug) {
  return GAMES.filter((g) => g.genre === slug);
}
