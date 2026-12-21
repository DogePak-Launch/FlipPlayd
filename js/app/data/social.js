// FlipPlayd — demonstration social data. No real players, messages or events exist here.

const IMG = 'assets/images/';
const CH = 'assets/characters/';

export const CREATORS = [
  {
    id: 'c1', name: 'Skyline Labs', handle: 'skylinelabs', avatarSrc: CH + 'zuri.webp', accent: '#2fd8ff',
    tagline: 'Adventure worlds with heart.',
    bio: 'We are a small team of world-builders making bright, generous adventures you can share. Creators of Adventure Islands, Skyforge Saga and Dragon\'s Keep.',
    followers: 128000, joined: '2025-11-08', location: 'Edinburgh, UK', verified: true, featured: true,
    badges: ['Launch Creator', 'World Builder', '100K Community'],
  },
  {
    id: 'c2', name: 'Cozy Corners', handle: 'cozycorners', avatarSrc: CH + 'milo.webp', accent: '#ff7a3d',
    tagline: 'Cosy places to hang out.',
    bio: 'A two-person studio obsessed with warm lighting, tiny details and places where friends can simply be together. Makers of City Life, Cozy Cafe and Fashion Frenzy.',
    followers: 96400, joined: '2025-12-02', location: 'Lisbon, Portugal', verified: true, featured: true,
    badges: ['Launch Creator', 'Cosy Specialist'],
  },
  {
    id: 'c3', name: 'ByteBounce', handle: 'bytebounce', avatarSrc: CH + 'nova.webp', accent: '#b9ff4b',
    tagline: 'Fast games, big laughs.',
    bio: 'We design pick-up-and-play chaos for your whole friend group. Known for Tower Rush, Byte Brawl and Aqua Arena, plus far too many trampolines.',
    followers: 152000, joined: '2025-10-19', location: 'Toronto, Canada', verified: true, featured: true,
    badges: ['Launch Creator', 'Party Master', 'Top 10 Studio'],
  },
  {
    id: 'c4', name: 'Apex Arcade', handle: 'apexarcade', avatarSrc: CH + 'kiko.webp', accent: '#7c6cff',
    tagline: 'Racing studio built for speed.',
    bio: 'A crew of racing fans chasing the perfect drift. Speed Legends and Neon Drift are just the start of our little racing universe.',
    followers: 87300, joined: '2026-01-15', location: 'Tokyo, Japan', verified: true, featured: true,
    badges: ['Racing Specialist', 'Rising Studio'],
  },
  {
    id: 'c5', name: 'Blockhaven', handle: 'blockhaven', initials: 'BH', accent: '#8ef0a8',
    tagline: 'Build it, decorate it, share it.',
    bio: 'Blockhaven makes creative sandboxes that feel like a sketchbook you can step inside. Creators of Build & Explore and Dream Garden.',
    followers: 54200, joined: '2026-02-11', location: 'Oslo, Norway', verified: true, featured: true,
    badges: ['World Builder', 'Creative Pick'],
  },
  {
    id: 'c6', name: 'Moonlit Studio', handle: 'moonlitstudio', initials: 'MS', accent: '#a78bfa',
    tagline: 'Mystery, puzzles and friendly ghosts.',
    bio: 'We make spooky-cute mysteries for friends who love to think together. Home of Mystery Mansion, Pixel Detectives and Hollow Halls.',
    followers: 61700, joined: '2026-01-03', location: 'Dublin, Ireland', verified: true, featured: false,
    badges: ['Mystery Makers', 'Editor\'s Pick'],
  },
  {
    id: 'c7', name: 'Tidepool Games', handle: 'tidepoolgames', initials: 'TG', accent: '#2fd8ff',
    tagline: 'Calm adventures under the sea.',
    bio: 'A tiny studio making calm, curious worlds to get lost in. Deep Sea Odyssey is our love letter to the ocean.',
    followers: 32100, joined: '2026-03-22', location: 'Sydney, Australia', verified: true, featured: false,
    badges: ['Hidden Gem', 'Rising Studio'],
  },
  {
    id: 'c8', name: 'Lumen Leaf', handle: 'lumenleaf', initials: 'LL', accent: '#ffb84d',
    tagline: 'Slow living, glowing worlds.',
    bio: 'Lumen Leaf builds gentle games about growing things and taking your time. Starlight Farm is our first world.',
    followers: 28900, joined: '2026-04-06', location: 'Vancouver, Canada', verified: true, featured: false,
    badges: ['Hidden Gem', 'Cosy Specialist'],
  },
  {
    id: 'c9', name: 'Playground Works', handle: 'playgroundworks', initials: 'PW', accent: '#ff8a4c',
    tagline: 'Arcade sports for everyone.',
    bio: 'Big shots, short matches and celebrations you can feel. Creators of Hoop Heroes and Goal Rush.',
    followers: 44600, joined: '2026-02-27', location: 'Manchester, UK', verified: true, featured: false,
    badges: ['Sports Specialist'],
  },
];

export const CREATOR_MAP = Object.fromEntries(CREATORS.map((c) => [c.id, c]));

export const USERS = [
  {
    id: 'u1', name: 'NovaRider', handle: 'novarider', avatarSrc: CH + 'nova.webp', accent: '#b9ff4b',
    online: true, presence: 'Online · In a party', playing: 'tower-rush', level: 24, xp: 6400, nextXp: 8000,
    joined: '2026-03-02', bio: 'Speedrunner, tower climber and professional snack collector. Always up for one more round.',
    badges: ['Founding Explorer', 'Tower Climber', 'Party Starter'], favoriteGames: ['tower-rush', 'speed-legends', 'neon-drift', 'byte-brawl'], lastSeen: 'Online now',
  },
  {
    id: 'u2', name: 'MiloMakes', handle: 'milomakes', avatarSrc: CH + 'milo.webp', accent: '#ff7a3d',
    online: true, presence: 'Online · Building', playing: 'build-explore', level: 18, xp: 3100, nextXp: 5000,
    joined: '2026-04-17', bio: 'Builder of impossible treehouses. I will absolutely visit your world and leave a nice note.',
    badges: ['Beta Builder', 'Kind Commenter'], favoriteGames: ['build-explore', 'dream-garden', 'cozy-cafe', 'starlight-farm'], lastSeen: 'Online now',
  },
  {
    id: 'u3', name: 'ZuriQuest', handle: 'zuriquest', avatarSrc: CH + 'zuri.webp', accent: '#2fd8ff',
    online: true, presence: 'Online · Exploring', playing: 'adventure-islands', level: 31, xp: 9200, nextXp: 10000,
    joined: '2026-02-21', bio: 'Map nerd and puzzle enjoyer. If there is a hidden passage, I have probably already checked behind it.',
    badges: ['Founding Explorer', 'Puzzle Solver', 'World Traveller'], favoriteGames: ['adventure-islands', 'mystery-mansion', 'skyforge-saga', 'pixel-detectives'], lastSeen: 'Online now',
  },
  {
    id: 'u4', name: 'LunaBytes', handle: 'lunabytes', avatarSrc: CH + 'kiko.webp', accent: '#7c6cff',
    online: true, presence: 'Online · Browsing', playing: null, level: 12, xp: 1400, nextXp: 3000,
    joined: '2026-08-09', bio: 'New here! Looking for people to try co-op mysteries and racing games with.',
    badges: ['New Explorer'], favoriteGames: ['mystery-mansion', 'speed-legends', 'fashion-frenzy'], lastSeen: 'Online now',
  },
  {
    id: 'u5', name: 'KikoRacer', handle: 'kikoracer', initials: 'KR', accent: '#ff5fa2',
    online: false, presence: 'Offline', playing: null, level: 22, xp: 5200, nextXp: 7000,
    joined: '2026-05-11', bio: 'Drift first, ask questions later. Usually found on the coastal circuits.',
    badges: ['Speed Demon', 'Good Sport'], favoriteGames: ['speed-legends', 'neon-drift', 'hoop-heroes'], lastSeen: '2 hours ago',
  },
  {
    id: 'u6', name: 'EchoCraft', handle: 'echocraft', initials: 'EC', accent: '#8ef0a8',
    online: true, presence: 'Online · Solving clues', playing: 'mystery-mansion', level: 27, xp: 7300, nextXp: 9000,
    joined: '2026-03-29', bio: 'Mystery fan, lore hunter and part-time ghost whisperer. I bring snacks to every investigation.',
    badges: ['Founding Explorer', 'Clue Finder', 'Group Host'], favoriteGames: ['mystery-mansion', 'pixel-detectives', 'hollow-halls', 'deep-sea-odyssey'], lastSeen: 'Online now',
  },
  {
    id: 'u7', name: 'CloudyFox', handle: 'cloudyfox', initials: 'CF', accent: '#2fd8ff',
    online: false, presence: 'Offline', playing: null, level: 9, xp: 850, nextXp: 2400,
    joined: '2026-10-04', bio: 'Casual player, big fan of cosy cafes and glowing gardens.',
    badges: ['New Explorer'], favoriteGames: ['cozy-cafe', 'starlight-farm', 'dream-garden'], lastSeen: 'Yesterday',
  },
  {
    id: 'u8', name: 'PixelBloom', handle: 'pixelbloom', initials: 'PB', accent: '#ffb84d',
    online: true, presence: 'Online · Decorating', playing: 'dream-garden', level: 16, xp: 2700, nextXp: 4500,
    joined: '2026-06-23', bio: 'I make tiny gardens and take too many screenshots of sunsets.',
    badges: ['Beta Builder', 'Creative Spark'], favoriteGames: ['dream-garden', 'starlight-farm', 'city-life', 'fashion-frenzy'], lastSeen: 'Online now',
  },
  {
    id: 'u9', name: 'TangoTurtle', handle: 'tangoturtle', initials: 'TT', accent: '#b9ff4b',
    online: false, presence: 'Offline', playing: null, level: 14, xp: 2100, nextXp: 4000,
    joined: '2026-07-14', bio: 'Slow and steady wins the obstacle course. Eventually.',
    badges: ['Good Sport'], favoriteGames: ['goal-rush', 'hoop-heroes', 'aqua-arena'], lastSeen: '5 hours ago',
  },
  {
    id: 'u10', name: 'MossyMochi', handle: 'mossymochi', initials: 'MM', accent: '#8ef0a8',
    online: true, presence: 'Online · Exploring', playing: 'deep-sea-odyssey', level: 11, xp: 1900, nextXp: 3200,
    joined: '2026-09-01', bio: 'Exploring every calm corner of FlipPlayd, one hidden gem at a time.',
    badges: ['Hidden Gem Hunter'], favoriteGames: ['deep-sea-odyssey', 'mystery-mansion', 'starlight-farm'], lastSeen: 'Online now',
  },
  {
    id: 'u11', name: 'GlitchGoblin', handle: 'glitchgoblin', initials: 'GG', accent: '#a78bfa',
    online: false, presence: 'Offline', playing: null, level: 20, xp: 4400, nextXp: 6000,
    joined: '2026-05-30', bio: 'Chaos enjoyer. If a party needs one more person to jump off the tower, that is me.',
    badges: ['Party Starter'], favoriteGames: ['tower-rush', 'byte-brawl', 'aqua-arena'], lastSeen: '3 hours ago',
  },
  {
    id: 'u12', name: 'SunnySprocket', handle: 'sunnysprocket', initials: 'SS', accent: '#ff7a3d',
    online: true, presence: 'Online · Racing', playing: 'speed-legends', level: 17, xp: 3400, nextXp: 5000,
    joined: '2026-06-08', bio: 'Racing, ramen and rewriting my kart every weekend.',
    badges: ['Speed Demon', 'Creative Spark'], favoriteGames: ['speed-legends', 'neon-drift', 'city-life'], lastSeen: 'Online now',
  },
];

export const USER_MAP = Object.fromEntries(USERS.map((u) => [u.id, u]));

export const INITIAL_FRIENDS = ['u1', 'u2', 'u3', 'u6'];
export const INITIAL_REQUESTS = [
  { id: 'r1', userId: 'u4', direction: 'incoming', at: '2026-12-21T11:20:00Z' },
  { id: 'r2', userId: 'u5', direction: 'outgoing', at: '2026-12-20T17:05:00Z' },
];

export const GROUPS = [
  {
    id: 'g1', name: 'Cozy Builders Club', category: 'Creative', categoryLabel: 'Creative', handle: 'cozybuilderclub',
    description: 'A kind corner for builders, decorators and garden-makers. Share works in progress, trade tips and join relaxed build-alongs.',
    image: IMG + 'studio-canvas.webp', accent: '#8ef0a8', members: 4820, ownerId: 'c5', privacy: 'public',
    createdAt: '2026-04-02', eventIds: ['e3'], rules: ['Be kind and give helpful feedback.', 'Keep builds your own or credit the original creator.', 'No spoilers for build-jam challenges.'],
  },
  {
    id: 'g2', name: 'Speed & Neon Racers', category: 'Play', categoryLabel: 'Racing', handle: 'speedandneon',
    description: 'For everyone who hears a boost meter and comes running. Track guides, friendly time trials and weekly race nights.',
    image: IMG + 'game-speed.webp', accent: '#7c6cff', members: 9310, ownerId: 'c4', privacy: 'public',
    createdAt: '2026-05-11', eventIds: ['e4'], rules: ['Rubbing is racing, bullying is not.', 'Share shortcuts, not put-downs.', 'Keep voice chat friendly for all ages.'],
  },
  {
    id: 'g3', name: 'Mystery Solvers Society', category: 'Play', categoryLabel: 'Mystery', handle: 'mysterysolvers',
    description: 'Puzzle fans, clue collectors and friendly ghost enthusiasts. Bring your wildest theories, tag spoilers, and help new detectives get started.',
    image: IMG + 'game-mystery.webp', accent: '#a78bfa', members: 3740, ownerId: 'c6', privacy: 'public',
    createdAt: '2026-03-18', eventIds: [], rules: ['Tag spoilers before discussing endings.', 'Help first-time detectives without giving everything away.', 'Respectful debate only.'],
  },
  {
    id: 'g4', name: 'Studio Sketchbook', category: 'Creative', categoryLabel: 'Game Design', handle: 'studiosketchbook',
    description: 'Share early ideas, concept art and project plans with other FlipPlayd creators. Feedback threads and monthly prompt lists live here.',
    image: IMG + 'logo-reveal.webp', accent: '#2fd8ff', members: 6120, ownerId: 'c1', privacy: 'public',
    createdAt: '2026-06-07', eventIds: ['e3'], rules: ['Give feedback on ideas before posting your own.', 'Keep critique constructive.', 'No pressure to share work before you are ready.'],
  },
  {
    id: 'g5', name: 'Party Night Crew', category: 'Social', categoryLabel: 'Social', handle: 'partynightcrew',
    description: 'The official home of weekend party sessions. Find a lobby, post your game night plan and make new friends before the next event starts.',
    image: IMG + 'community-party.webp', accent: '#ff7a3d', members: 12400, ownerId: 'c3', privacy: 'public',
    createdAt: '2026-07-25', eventIds: ['e1'], rules: ['Everyone gets a turn to pick the next game.', 'Use reporting tools if someone makes you uncomfortable.', 'Keep party chats friendly and age-appropriate.'],
  },
  {
    id: 'g6', name: 'Hidden Gem Hunters', category: 'Discovery', categoryLabel: 'Discovery', handle: 'hiddengemhunters',
    description: 'We find the brilliant worlds with smaller crowds and share them with everyone. Weekly hidden-gem picks, reviews and low-key play sessions.',
    image: IMG + 'game-adventure.webp', accent: '#b9ff4b', members: 2260, ownerId: 'c7', privacy: 'public',
    createdAt: '2026-09-14', eventIds: ['e2'], rules: ['Every recommendation gets a kind reply.', 'No self-promotion outside the weekly thread.', 'Spoiler-tag story moments.'],
  },
];

export const GROUP_MAP = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

export const INITIAL_GROUP_POSTS = {
  g1: [
    { id: 'gp101', authorId: 'c5', text: 'Weekly prompt: build something with only five block types! Drop a screenshot or describe your idea below. I will start: a lighthouse made of stairs.', at: '2026-12-21T09:15:00Z', likes: 48 },
    { id: 'gp102', authorId: 'u2', text: 'Tried making a floating treehouse with the five-block rule. The roof is three lanterns stacked sideways. It counts.', at: '2026-12-21T10:02:00Z', likes: 21 },
    { id: 'gp103', authorId: 'u8', text: 'Does anyone have tips for making glow blocks look soft instead of blinding? I am building a night garden.', at: '2026-12-21T12:40:00Z', likes: 9 },
  ],
  g2: [
    { id: 'gp201', authorId: 'c4', text: 'Track guide: the lighthouse corner in Speed Legends gives you a full boost chain if you start drifting just after the second cone. Who is trying it tonight?', at: '2026-12-20T18:30:00Z', likes: 76 },
    { id: 'gp202', authorId: 'u12', text: 'Finally beat my coastal circuit ghost by 0.4 seconds. Neon Drift has officially taken over my evenings.', at: '2026-12-21T08:12:00Z', likes: 17 },
  ],
  g3: [
    { id: 'gp301', authorId: 'c6', text: 'Without spoiling anything: what is the first room you always check in Mystery Mansion? Ours is the library, obviously.', at: '2026-12-20T14:00:00Z', likes: 54 },
    { id: 'gp302', authorId: 'u3', text: 'Found a new shortcut through the greenhouse. Please tell me someone else has noticed the watering can is a clue and not just decoration.', at: '2026-12-21T11:26:00Z', likes: 32 },
  ],
  g4: [
    { id: 'gp401', authorId: 'c1', text: 'Concept prompt of the week: design a hub world for a game about delivering lost mail. What does the central plaza look like?', at: '2026-12-19T16:45:00Z', likes: 63 },
  ],
  g5: [
    { id: 'gp501', authorId: 'c3', text: 'Winter Play Festival starts today! Post which experience you are most excited to jump into and find a lobby in the replies.', at: '2026-12-21T08:00:00Z', likes: 112 },
  ],
  g6: [
    { id: 'gp601', authorId: 'c7', text: 'This week\'s hidden gem is Dream Garden. If you like gentle building and very large flowers, tell us what you think after a session.', at: '2026-12-20T10:20:00Z', likes: 41 },
  ],
};

export const EVENTS = [
  {
    id: 'e1', title: 'FlipPlayd Winter Play Festival', status: 'live', category: 'Platform event',
    timeLabel: 'Today · 18:00 UTC', start: '2026-12-21T18:00:00Z', end: '2026-12-21T22:00:00Z',
    image: IMG + 'community-party.webp', accent: '#7c6cff', hostId: 'flipplayd', hostLabel: 'FlipPlayd Community Team',
    tagline: 'One night, every world. Join the community for a platform-wide party to close out the season.',
    description: 'The Winter Play Festival is FlipPlayd\'s community-wide celebration: rotating party lobbies, creator hangouts, hidden-gem showcases and a shared fireworks finale. Pick a game, bring a friend and drop in whenever you can. All activities are free and open to everyone.',
    games: ['tower-rush', 'cozy-cafe', 'aqua-arena'],
    attendees: ['u1', 'u2', 'u3', 'u6', 'u8', 'u10', 'u12'], interestedCount: 18400,
    schedule: [
      { time: '18:00', title: 'Opening parade & lantern walk', desc: 'Meet in Tower Rush lobby for the community photo and first climb.' },
      { time: '18:45', title: 'Cozy Cafe rooftop hangout', desc: 'Share a table, swap recipes and meet creators from the Cozy Corners team.' },
      { time: '19:30', title: 'Aqua Arena party lobbies', desc: 'Open lobbies with rotating minigames. Drop in for one round or ten.' },
      { time: '21:30', title: 'Fireworks finale', desc: 'Everyone gathers for the community screenshot and season wrap-up.' },
    ],
    rewards: ['Winter Lantern badge (demo)', 'Festival frame for your profile (demo)'],
    rules: ['Be kind in every lobby.', 'Follow the community guidelines and use reporting tools if needed.', 'Have fun — there is no scoreboard for the whole night.'],
  },
  {
    id: 'e2', title: 'Hidden Gems Showcase', status: 'upcoming', category: 'Discovery',
    timeLabel: '27 Dec · 15:00 UTC', start: '2026-12-27T15:00:00Z', end: '2026-12-27T17:30:00Z',
    image: 'assets/games/starlight-farm.svg', accent: '#b9ff4b', hostId: 'flipplayd', hostLabel: 'FlipPlayd Discovery Team',
    tagline: 'Small crowds, big worlds. Meet the underrated experiences our community cannot stop recommending.',
    description: 'A relaxed afternoon dedicated to the hidden gems of FlipPlayd. Each host gives a short tour of a lower-profile world, then everyone jumps in together to play. Perfect if you want to find something new before the new year.',
    games: ['starlight-farm', 'deep-sea-odyssey', 'mystery-mansion', 'dream-garden'],
    attendees: ['u3', 'u6', 'u8', 'u10'], interestedCount: 4200,
    schedule: [
      { time: '15:00', title: 'Welcome & hidden-gem picks', desc: 'Community hosts introduce four worlds in ten minutes each.' },
      { time: '15:45', title: 'Starlight Farm group tour', desc: 'Visit community farms and swap glowing crop tips.' },
      { time: '16:30', title: 'Deep Sea Odyssey dive', desc: 'A calm co-op expedition to the sunken bell tower.' },
    ],
    rewards: ['Hidden Gem Hunter badge (demo)'],
    rules: ['Drop in and out whenever you like.', 'Tag spoilers for story games.', 'Keep recommendations positive.'],
  },
  {
    id: 'e3', title: 'Studio Build Jam: Cozy Worlds', status: 'upcoming', category: 'Creator event',
    timeLabel: '3 Jan · 12:00 UTC', start: '2027-01-03T12:00:00Z', end: '2027-01-10T12:00:00Z',
    image: IMG + 'studio-canvas.webp', accent: '#8ef0a8', hostId: 'c5', hostLabel: 'Blockhaven × FlipPlayd Studio',
    tagline: 'A week to dream up the cosiest place in FlipPlayd. Your prompt: somewhere you would love to spend a rainy afternoon.',
    description: 'The Studio Build Jam is a community creation challenge. Plan a space, sketch your idea and register your demo project in the creator workspace. When FlipPlayd Studio opens, the full jam will run inside the editor.',
    games: ['build-explore', 'dream-garden', 'starlight-farm'],
    attendees: ['u2', 'u5', 'u8', 'u11'], interestedCount: 2860,
    schedule: [
      { time: '3 Jan', title: 'Prompt reveal & planning sheet', desc: 'Open to everyone. Plan your build on paper or in your project notes.' },
      { time: '6 Jan', title: 'Mid-jam feedback social', desc: 'Share a description of your idea and get kind feedback in Studio Sketchbook.' },
      { time: '10 Jan', title: 'Showcase deadline', desc: 'Register your project in the creator workspace to take part in the demo jam.' },
    ],
    rewards: ['Cozy Worlds participant badge (demo)', 'Spotlight for three standout ideas'],
    rules: ['Your idea must be your own.', 'Keep themes all-ages friendly.', 'One project entry per creator.'],
  },
  {
    id: 'e4', title: 'Tower Rush Climb Night', status: 'upcoming', category: 'Play together',
    timeLabel: '23 Dec · 19:00 UTC', start: '2026-12-23T19:00:00Z', end: '2026-12-23T21:00:00Z',
    image: IMG + 'game-tower.webp', accent: '#b9ff4b', hostId: 'c3', hostLabel: 'ByteBounce',
    tagline: 'How high can the community climb? Open lobbies, friendly rivalries and a lot of falling.',
    description: 'A casual climb night hosted by the ByteBounce team. Rotate through open party lobbies, cheer on first-time climbers and see who reaches the top floor before the final bell.',
    games: ['tower-rush'],
    attendees: ['u1', 'u3', 'u9', 'u11'], interestedCount: 7300,
    schedule: [
      { time: '19:00', title: 'Warm-up lobbies', desc: 'Open parties, all skill levels, zero pressure.' },
      { time: '20:00', title: 'Squad relay', desc: 'Teams of three race to split the tower between them.' },
      { time: '20:45', title: 'Final climb', desc: 'One big open lobby for the last run of the night.' },
    ],
    rewards: ['Climb Night participant badge (demo)'],
    rules: ['No blocking at the top platform (okay, a little).', 'Keep it friendly for new climbers.', 'Have a rematch ready.'],
  },
  {
    id: 'e5', title: 'Launch Week Block Party', status: 'past', category: 'Platform event',
    timeLabel: '28 Nov · Finished', start: '2026-11-28T16:00:00Z', end: '2026-11-28T20:00:00Z',
    image: IMG + 'hero-poster.webp', accent: '#ff7a3d', hostId: 'flipplayd', hostLabel: 'FlipPlayd Community Team',
    tagline: 'Thank you to everyone who joined our first community block party!',
    description: 'Our first big community get-together celebrated the opening of the FlipPlayd preview site. Hundreds of demo attendees shared screenshots, voted on their favorite worlds and helped shape the first Featured Collections.',
    games: ['adventure-islands', 'city-life', 'mystery-mansion'],
    attendees: ['u1', 'u2', 'u3', 'u4', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12'], interestedCount: 12600,
    schedule: [
      { time: '16:00', title: 'Opening hangout', desc: 'Guests explored the first showcase worlds together.' },
      { time: '18:00', title: 'Community favorites vote', desc: 'Players helped pick the first Featured Collections.' },
      { time: '19:30', title: 'Thank-you showcase', desc: 'A look ahead at Skyforge Saga and Creator Challenges.' },
    ],
    rewards: ['Founding Explorer badge (demo)'],
    rules: ['Archived event.'],
  },
];

export const EVENT_MAP = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

export const INITIAL_NOTIFICATIONS = [
  { id: 'n1', type: 'party', text: 'NovaRider invited you to the party “Friday Night Crew”.', detail: 'Tower Rush · Friends only', at: '2026-12-21T15:40:00Z', read: false, link: '#/parties' },
  { id: 'n2', type: 'friend', text: 'LunaBytes sent you a friend request.', detail: '12 mutual friends · 2 shared games', at: '2026-12-21T11:20:00Z', read: false, link: '#/friends' },
  { id: 'n3', type: 'game', text: 'Skyline Labs published a new experience: Skyforge Saga.', detail: 'Adventure · Featured this week', at: '2026-12-21T09:05:00Z', read: false, link: '#/game/skyforge-saga' },
  { id: 'n4', type: 'update', text: 'Tower Rush updated to version 2.1.0.', detail: 'New gauntlet, rematch button and bug fixes.', at: '2026-12-19T16:30:00Z', read: true, link: '#/game/tower-rush' },
  { id: 'n5', type: 'message', text: 'MiloMakes sent you a message.', detail: '“Let me know when it’s ready for a playtest.”', at: '2026-12-19T14:12:00Z', read: true, link: '#/messages/u2' },
  { id: 'n6', type: 'event', text: 'Reminder: FlipPlayd Winter Play Festival starts today.', detail: 'Today · 18:00 UTC · Community event', at: '2026-12-21T07:00:00Z', read: true, link: '#/event/e1' },
  { id: 'n7', type: 'creator', text: 'Your project Cloudhopper Rally received 24 new demo plays.', detail: 'Creator analytics · Sample data', at: '2026-12-18T10:00:00Z', read: true, link: '#/creator/analytics' },
];

export const INITIAL_THREADS = {
  u1: {
    unread: 0,
    messages: [
      { id: 'm101', from: 'u1', text: 'Are we still on for Tower Rush tonight?', at: '2026-12-20T18:02:00Z' },
      { id: 'm102', from: 'u1', text: 'I found a shortcut on floor 12. You are going to love it.', at: '2026-12-20T18:03:00Z' },
      { id: 'm103', from: 'me', text: '100%. Give me 10 minutes to finish this round.', at: '2026-12-20T18:05:00Z' },
      { id: 'm104', from: 'u1', text: 'Perfect. I will warm up the party lobby.', at: '2026-12-20T18:06:00Z' },
    ],
  },
  u2: {
    unread: 1,
    messages: [
      { id: 'm201', from: 'u2', text: 'Your Skyforge Island draft looks so good!', at: '2026-12-19T13:48:00Z' },
      { id: 'm202', from: 'u2', text: 'The floating forge gate is my favorite part.', at: '2026-12-19T13:49:00Z' },
      { id: 'm203', from: 'me', text: 'Thanks! Still tuning the sky bridges.', at: '2026-12-19T13:58:00Z' },
      { id: 'm204', from: 'u2', text: 'Let me know when it’s ready for a playtest.', at: '2026-12-19T14:12:00Z' },
    ],
  },
  u3: {
    unread: 0,
    messages: [
      { id: 'm301', from: 'me', text: 'That Adventure Islands bridge jump was wild.', at: '2026-12-18T20:15:00Z' },
      { id: 'm302', from: 'u3', text: 'Took me 14 tries. Worth it.', at: '2026-12-18T20:17:00Z' },
      { id: 'm303', from: 'u3', text: 'I will send you the route to the crystal peak.', at: '2026-12-18T20:18:00Z' },
    ],
  },
  u6: {
    unread: 0,
    messages: [
      { id: 'm601', from: 'u6', text: 'Mystery Mansion clue swap later?', at: '2026-12-17T17:40:00Z' },
      { id: 'm602', from: 'me', text: 'Yes! 8pm?', at: '2026-12-17T17:42:00Z' },
      { id: 'm603', from: 'u6', text: 'Deal. I will bring the lantern.', at: '2026-12-17T17:44:00Z' },
    ],
  },
};

export const INITIAL_PARTY = {
  id: 'party-friday', name: 'Friday Night Crew', hostId: 'me', gameId: 'tower-rush',
  memberIds: ['me', 'u1', 'u3'], invitedIds: ['u2'], privacy: 'friends', createdAt: '2026-12-20T18:10:00Z',
  messages: [
    { id: 'pm1', from: 'u3', text: 'Party lobby is open! Who is climbing first?', at: '2026-12-20T18:11:00Z' },
    { id: 'pm2', from: 'u1', text: 'Me! I want to test that floor 12 shortcut.', at: '2026-12-20T18:12:00Z' },
    { id: 'pm3', from: 'me', text: 'I will host. Give me a minute to pick a server.', at: '2026-12-20T18:13:00Z' },
  ],
};

export const ACHIEVEMENTS = [
  { id: 'a1', name: 'First Steps', desc: 'Play your first experience.', icon: 'play', xp: 50 },
  { id: 'a2', name: 'Social Butterfly', desc: 'Add three friends to your crew.', icon: 'users', xp: 100 },
  { id: 'a3', name: 'Hidden Gem Hunter', desc: 'Try three Hidden Gem experiences.', icon: 'sparkles', xp: 150 },
  { id: 'a4', name: 'Creator Spark', desc: 'Create your first Studio project.', icon: 'wand', xp: 100 },
  { id: 'a5', name: 'Party Starter', desc: 'Host or join a party.', icon: 'gamepad', xp: 75 },
  { id: 'a6', name: 'Style Icon', desc: 'Save a custom outfit in the Avatar Editor.', icon: 'shirt', xp: 75 },
];

export const TRENDING_SEARCHES = ['Skyforge Saga', 'Tower Rush', 'Cozy Cafe', 'hidden gems', 'Skyline Labs', 'obstacle courses', 'racing'];
