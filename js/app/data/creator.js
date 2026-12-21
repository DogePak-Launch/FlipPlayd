// FlipPlayd — creator ecosystem demo data. Projects and analytics live in this browser only.

export const TEMPLATES = [
  { id: 'tpl-obby', name: 'Obby Tower', category: 'Arcade', icon: 'gamepad', difficulty: 'Beginner', suggestedName: 'My Obby Tower', colors: ['#b9ff4b', '#18216b'], desc: 'Stack platforms, add checkpoints and build a climbable tower with a finish line.' },
  { id: 'tpl-social', name: 'Social Hangout', category: 'Social', icon: 'users', difficulty: 'Beginner', suggestedName: 'My Hangout', colors: ['#ff7a3d', '#7c6cff'], desc: 'A cosy place with spots to sit, chat and emote together.' },
  { id: 'tpl-racing', name: 'Race Circuit', category: 'Racing', icon: 'flag', difficulty: 'Intermediate', suggestedName: 'My Race Circuit', colors: ['#7c6cff', '#2fd8ff'], desc: 'Lay out a looping track, boost pads and a finish gate.' },
  { id: 'tpl-adventure', name: 'Quest World', category: 'Adventure', icon: 'compass', difficulty: 'Intermediate', suggestedName: 'My Quest World', colors: ['#2fd8ff', '#8ef0a8'], desc: 'Islands, treasure pickups and a simple quest flow to explore.' },
  { id: 'tpl-builder', name: 'Build Plot', category: 'Creative', icon: 'cube', difficulty: 'Beginner', suggestedName: 'My Build Plot', colors: ['#8ef0a8', '#ffb84d'], desc: 'A clean plot with starting blocks and simple building tools.' },
  { id: 'tpl-mystery', name: 'Mystery Map', category: 'Mystery', icon: 'eye', difficulty: 'Advanced', suggestedName: 'My Mystery Map', colors: ['#a78bfa', '#18216b'], desc: 'Locked doors, hidden clues and a clue-board setup.' },
];

export const TEMPLATE_MAP = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

export const TUTORIALS = [
  {
    id: 'tu1', title: 'Your first plot in FlipPlayd Studio', category: 'Studio basics', level: 'Beginner', minutes: 8,
    icon: 'cube', colors: ['#b9ff4b', '#18216b'],
    desc: 'A gentle tour of how a project is organised, from the workspace to saving your first draft.',
    lessons: ['Meet the workspace', 'Placing your first blocks', 'Changing materials', 'Saving and reopening a draft'],
  },
  {
    id: 'tu2', title: 'Build a simple obstacle course', category: 'Game design', level: 'Beginner', minutes: 12,
    icon: 'gamepad', colors: ['#7c6cff', '#2fd8ff'],
    desc: 'Plan a fun route, space out jumps fairly and add a clear finish moment.',
    lessons: ['Sketching a route on paper', 'Spacing platforms fairly', 'Adding checkpoints', 'Placing the finish flag', 'Playtesting the flow'],
  },
  {
    id: 'tu3', title: 'Add checkpoints and win logic', category: 'Logic blocks', level: 'Intermediate', minutes: 14,
    icon: 'bolt', colors: ['#2fd8ff', '#7c6cff'],
    desc: 'Learn the ideas behind simple visual logic: triggers, checkpoints and a round-win event.',
    lessons: ['What a logic block does', 'Checkpoint triggers', 'Counting players at the finish', 'Showing a round-win message'],
  },
  {
    id: 'tu4', title: 'Hosting a playtest with friends', category: 'Testing & sharing', level: 'Intermediate', minutes: 10,
    icon: 'users', colors: ['#ff7a3d', '#ffb84d'],
    desc: 'How to prepare a friendly playtest, what to watch for and how to collect useful feedback.',
    lessons: ['Writing a short playtest goal', 'Inviting friends safely', 'Watching where players get stuck', 'Turning notes into one clear change'],
  },
  {
    id: 'tu5', title: 'Designing a friendly party lobby', category: 'Multiplayer', level: 'Advanced', minutes: 16,
    icon: 'sparkles', colors: ['#ffb84d', '#7c6cff'],
    desc: 'Design a lobby where new players feel welcome, with clear signals and easy rematches.',
    lessons: ['Lobby flow basics', 'Clear signs and countdowns', 'Rematch and invite hooks', 'Safety settings and reporting touchpoints'],
  },
];

export const TUTORIAL_MAP = Object.fromEntries(TUTORIALS.map((t) => [t.id, t]));

export const STUDIO_ASSETS = [
  { id: 'as1', name: 'Low-Poly Pine Pack', category: 'Nature', creatorId: 'c7', icon: 'tree', colors: ['#8ef0a8', '#143d59'], price: 0, priceLabel: 'Free', downloads: 12400, rating: 4.8, size: '2.4 MB', desc: 'Six chunky, stylised pine trees in three sizes. Great for quick forests.' },
  { id: 'as2', name: 'Cozy Cottage Kit', category: 'Structures', creatorId: 'c2', icon: 'house', colors: ['#ff7a3d', '#ffb84d'], price: 160, priceLabel: '160 coins', downloads: 8100, rating: 4.9, size: '8.1 MB', desc: 'Walls, windows, awnings and doors that snap together into warm little homes.' },
  { id: 'as3', name: 'Lantern & Streetlight Set', category: 'Props', creatorId: 'c5', icon: 'lamp', colors: ['#ffb84d', '#7c6cff'], price: 0, priceLabel: 'Free', downloads: 9700, rating: 4.7, size: '1.8 MB', desc: 'Warm hanging lanterns and streetlights with a gentle glow.' },
  { id: 'as4', name: 'Block Character Base Rig', category: 'Models', creatorId: 'c1', icon: 'cube', colors: ['#2fd8ff', '#7c6cff'], price: 220, priceLabel: '220 coins', downloads: 6300, rating: 4.6, size: '4.6 MB', desc: 'A neutral block-style character rig with walk, jump and wave poses.' },
  { id: 'as5', name: 'Glow Material Pack', category: 'Materials', creatorId: 'c5', icon: 'palette', colors: ['#b9ff4b', '#2fd8ff'], price: 90, priceLabel: '90 coins', downloads: 11200, rating: 4.9, size: '6.2 MB', desc: 'Twelve luminous materials for signs, plants, crystals and night-time builds.' },
  { id: 'as6', name: 'Arcade Boost Sound Pack', category: 'Audio', creatorId: 'c4', icon: 'music', colors: ['#7c6cff', '#ff5fa2'], price: 0, priceLabel: 'Free', downloads: 5800, rating: 4.5, size: '11.3 MB', desc: 'Boost whooshes, countdown beeps and a cheerful results jingle.' },
  { id: 'as7', name: 'Checkpoint Logic Kit', category: 'Logic', creatorId: 'c3', icon: 'bolt', colors: ['#b9ff4b', '#7c6cff'], price: 140, priceLabel: '140 coins', downloads: 7400, rating: 4.8, size: '0.9 MB', desc: 'Ready-made logic groups for checkpoints, timers and respawn points.' },
  { id: 'as8', name: 'Cloud & Sky Dome Set', category: 'Nature', creatorId: 'c1', icon: 'cloud', colors: ['#2fd8ff', '#e9edff'], price: 80, priceLabel: '80 coins', downloads: 4900, rating: 4.7, size: '7.4 MB', desc: 'Fluffy cloud clusters and three bright sky domes for floating worlds.' },
  { id: 'as9', name: 'Racing Ramp Bundle', category: 'Structures', creatorId: 'c4', icon: 'flag', colors: ['#7c6cff', '#2fd8ff'], price: 120, priceLabel: '120 coins', downloads: 4200, rating: 4.6, size: '3.8 MB', desc: 'Banked corners, boost pads, ramps and a checkered finish arch.' },
  { id: 'as10', name: 'Emote Rack Starter', category: 'Props', creatorId: 'c2', icon: 'sparkles', colors: ['#ff7a3d', '#ffb84d'], price: 0, priceLabel: 'Free', downloads: 10600, rating: 4.8, size: '1.5 MB', desc: 'A small stage and prop rack for social hangouts and party lobbies.' },
  { id: 'as11', name: 'Neon Sign Pack', category: 'Props', creatorId: 'c4', icon: 'zap', colors: ['#7c6cff', '#ff5fa2'], price: 110, priceLabel: '110 coins', downloads: 6000, rating: 4.7, size: '2.9 MB', desc: 'Abstract neon shapes and frames for midnight city streets.' },
  { id: 'as12', name: 'Quest Board Template', category: 'Logic', creatorId: 'c6', icon: 'list', colors: ['#a78bfa', '#2fd8ff'], price: 0, priceLabel: 'Free', downloads: 3500, rating: 4.6, size: '1.1 MB', desc: 'A simple quest board and objective checklist layout to start from.' },
];

export const ASSET_CATEGORIES = ['All', 'Models', 'Nature', 'Structures', 'Props', 'Materials', 'Audio', 'Logic'];
export const STUDIO_ASSET_MAP = Object.fromEntries(STUDIO_ASSETS.map((a) => [a.id, a]));

export const CHALLENGES = [
  {
    id: 'ch-1', title: 'Cozy Worlds Build Jam', status: 'active', featured: true, type: 'Build Jam',
    theme: 'Somewhere you would love to spend a rainy afternoon.',
    dates: 'Jan 3 – Jan 10, 2027', deadline: '2027-01-10T12:00:00Z', entries: 286,
    prize: 'Featured spotlight + Cozy Creator badge (demo)', hostId: 'c5',
    colors: ['#ff7a3d', '#ffb84d'], icon: 'house',
    summary: 'Plan the cosiest place in FlipPlayd. A reading nook, a tea shop, a blanket fort — if you would happily spend a rainy afternoon there, we want to see it.',
    prompt: 'Design an experience, room or world about comfort. Think about warm lighting, soft colours, a clear sense of place and one small interactive surprise for visitors. You can register a new or existing draft project.',
    rules: ['Your idea must be your own original work.', 'Keep the theme friendly for all ages.', 'One project entry per creator.', 'Projects can be updated until the deadline.'],
    judging: ['Cosy feeling — 40%', 'Original idea — 35%', 'Community spirit — 25%'],
  },
  {
    id: 'ch-2', title: 'Neon Track Challenge', status: 'active', featured: false, type: 'Design Sprint',
    theme: 'Design a one-corner wonder: a single spectacular drift corner.',
    dates: 'Dec 18 – Jan 4, 2027', deadline: '2027-01-04T18:00:00Z', entries: 142,
    prize: 'Featured in Speed & Neon + Neon Designer badge (demo)', hostId: 'c4',
    colors: ['#7c6cff', '#2fd8ff'], icon: 'flag',
    summary: 'One corner, maximum style. Show how a single turn can feel fast, fair and unforgettable.',
    prompt: 'Sketch or block out one drift corner for a racing experience. Tell us what makes it special: the banking, the lights, the shortcut, the risk. Register a draft project with your plan.',
    rules: ['Keep the corner readable for new racers.', 'No impossible shortcuts.', 'One entry per creator.'],
    judging: ['Driving feel — 45%', 'Visual style — 30%', 'Fairness — 25%'],
  },
  {
    id: 'ch-3', title: 'Tiny Mystery Rooms', status: 'active', featured: false, type: 'Puzzle Prompt',
    theme: 'One room. One clever clue. One satisfying “aha!” moment.',
    dates: 'Dec 12 – Jan 6, 2027', deadline: '2027-01-06T12:00:00Z', entries: 97,
    prize: 'Mystery Makers badge + Creator Spotlight (demo)', hostId: 'c6',
    colors: ['#a78bfa', '#2fd8ff'], icon: 'eye',
    summary: 'Create a compact mystery that a pair of friends can solve in ten minutes. Small spaces often hide the best puzzles.',
    prompt: 'Design a single-room mystery with one central clue that rewards looking twice. Describe the room, the clue chain and the final reveal, then register your draft project.',
    rules: ['Solvable without guessing.', 'All-ages friendly spooky-cute tone.', 'Credit any collaborators.'],
    judging: ['Clue design — 40%', 'Aha moment — 35%', 'Atmosphere — 25%'],
  },
  {
    id: 'ch-4', title: 'Arcade in 60 Seconds', status: 'active', featured: false, type: 'Minigame',
    theme: 'A complete arcade idea you can explain in under a minute.',
    dates: 'Dec 20 – Jan 12, 2027', deadline: '2027-01-12T18:00:00Z', entries: 64,
    prize: 'Arcade Spotlight + Rapid Designer badge (demo)', hostId: 'c3',
    colors: ['#b9ff4b', '#7c6cff'], icon: 'gamepad',
    summary: 'Fast to learn, fast to play, impossible to forget. Pitch a minigame with one twist that changes everything.',
    prompt: 'Write a one-minute pitch for a new arcade minigame: the goal, the twist and why friends will hit rematch. Register a draft project for your entry.',
    rules: ['One clear twist.', 'Readable in one paragraph.', 'Family-friendly competition.'],
    judging: ['Fun factor — 45%', 'Clarity — 30%', 'Rematch appeal — 25%'],
  },
  {
    id: 'ch-5', title: 'First Steps Showcase', status: 'past', featured: false, type: 'Showcase',
    theme: 'Your very first original world.',
    dates: 'Nov 1 – Nov 30, 2026', entries: 410,
    prize: 'Featured in New Experiences + First Steps badge (demo)', hostId: 'c2',
    colors: ['#ffb84d', '#8ef0a8'], icon: 'sparkles',
    summary: 'A gentle challenge for first-time creators. The winner turned a simple reading corner into a whole rainy-day story.',
    prompt: 'Share the first world you have ever planned. Winners were chosen for warmth, personality and a clear point of view.',
    rules: ['Open to new creators only.', 'Archived challenge — entries are closed.'],
    judging: ['Warmth — 40%', 'Personality — 30%', 'Clarity — 30%'],
    winner: 'Lumen Leaf — “Rainy Day Reading Nook”',
  },
  {
    id: 'ch-6', title: 'Hidden Gems Sprint', status: 'past', featured: false, type: 'Discovery',
    theme: 'A tiny adventure that surprises the player.',
    dates: 'Oct 1 – Oct 24, 2026', entries: 233,
    prize: 'Featured in Hidden Gems + Gem Finder badge (demo)', hostId: 'c7',
    colors: ['#2fd8ff', '#8ef0a8'], icon: 'compass',
    summary: 'Creators hid a small surprise inside a calm, quiet world. The winning idea turned a bell tower into a musical puzzle.',
    prompt: 'Plan a short exploration experience built around one unexpected discovery.',
    rules: ['Archived challenge — entries are closed.'],
    judging: ['Surprise — 45%', 'Exploration — 30%', 'Charm — 25%'],
    winner: 'Tidepool Games — “The Sunken Bell Tower”',
  },
];

export const CHALLENGE_MAP = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));

export const INITIAL_PROJECTS = [
  {
    id: 'p-skyforge-island', title: 'Skyforge Island', description: 'A floating starting island with a forge gate, rope bridges and a gentle first quest. Built from the Quest World template.',
    template: 'tpl-adventure', templateName: 'Quest World', status: 'draft', createdAt: '2026-11-20T10:00:00Z', updatedAt: '2026-12-20T17:30:00Z',
    version: '0.4.0', colors: ['#2fd8ff', '#7c6cff'], icon: 'compass', tags: ['Adventure', 'Co-op', 'Floating islands'], visibility: 'Private draft',
    updates: [{ version: '0.4.0', title: 'Sky bridge pass', notes: 'Added three rope bridges and a new wind current near the forge gate.', at: '2026-12-20T17:30:00Z' }],
    analytics: { plays: 0, visits: 12, favorites: 0, rating: null, ratingsCount: 0, avgSession: 0, completion: 0, followersGained: 0 },
  },
  {
    id: 'p-cloudhopper-rally', title: 'Cloudhopper Rally', description: 'A bouncy rooftop rally through a pastel city in the clouds. A published demo workspace entry with sample analytics.',
    template: 'tpl-racing', templateName: 'Race Circuit', status: 'published', createdAt: '2026-09-10T09:00:00Z', updatedAt: '2026-12-16T12:00:00Z', publishedAt: '2026-10-24T15:00:00Z',
    version: '1.2.0', colors: ['#ff7a3d', '#7c6cff'], icon: 'flag', tags: ['Racing', 'Arcade', 'Clouds'], visibility: 'Public demo entry',
    updates: [
      { version: '1.2.0', title: 'Sunset skyway', notes: 'New skyway route, tighter boost pads and a fresh soundtrack loop.', at: '2026-12-16T12:00:00Z' },
      { version: '1.1.0', title: 'Rematch button', notes: 'Added quick rematches and a shorter practice loop.', at: '2026-11-08T10:30:00Z' },
    ],
    analytics: { plays: 3240, visits: 5880, favorites: 410, rating: 4.6, ratingsCount: 128, avgSession: 11.4, completion: 62, followersGained: 46 },
  },
  {
    id: 'p-cozy-nook', title: 'Cozy Nook Decorator', description: 'A tiny room-decorating toy about making the perfect reading corner. Still at the ideas stage.',
    template: 'tpl-builder', templateName: 'Build Plot', status: 'draft', createdAt: '2026-12-08T19:20:00Z', updatedAt: '2026-12-14T09:10:00Z',
    version: '0.1.0', colors: ['#8ef0a8', '#ffb84d'], icon: 'house', tags: ['Cosy', 'Decorating'], visibility: 'Private draft', updates: [],
    analytics: { plays: 0, visits: 4, favorites: 0, rating: null, ratingsCount: 0, avgSession: 0, completion: 0, followersGained: 0 },
  },
];

export const CREATOR_ACTIVITY = [
  { id: 'ca1', type: 'favorite', text: 'PixelBloom favorited Cloudhopper Rally.', at: '2026-12-21T12:10:00Z', icon: 'heart' },
  { id: 'ca2', type: 'milestone', text: 'Cloudhopper Rally passed 3,200 demo plays this month.', at: '2026-12-21T09:00:00Z', icon: 'chart' },
  { id: 'ca3', type: 'follow', text: 'Cozy Corners started following your creator profile.', at: '2026-12-20T16:45:00Z', icon: 'users' },
  { id: 'ca4', type: 'challenge', text: 'Neon Track Challenge is accepting project entries until Jan 4.', at: '2026-12-20T10:00:00Z', icon: 'trophy' },
  { id: 'ca5', type: 'update', text: 'You published update 1.2.0 “Sunset skyway” for Cloudhopper Rally.', at: '2026-12-16T12:00:00Z', icon: 'upload' },
];

export const STUDIO_ROADMAP = [
  { title: 'Studio entry & workspace', status: 'Ready now', desc: 'Templates, tutorials, project drafts and this entry page work in your browser.', icon: 'check' },
  { title: '3D world editor', status: 'In development', desc: 'Block placement, terrain, materials and playtesting need the Studio engine phase.', icon: 'cube' },
  { title: 'Multiplayer runtime', status: 'Later phase', desc: 'Live servers, presence, matchmaking and synced parties need game backend services.', icon: 'globe' },
  { title: 'Publishing pipeline', status: 'Later phase', desc: 'Public listings, moderation review and creator payouts need a review and payments backend.', icon: 'upload' },
];
