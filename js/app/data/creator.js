// FlipPlayd — creator ecosystem demo data. Projects and analytics live in this browser only.

export const TEMPLATES = [
  { id: 'tpl-obby', name: 'Untitled', category: 'Arcade', icon: 'gamepad', difficulty: 'Beginner', suggestedName: 'Untitled', colors: ['#b9ff4b', '#18216b'], desc: 'Stack platforms, add checkpoints and build a climbable tower with a finish line.' },
  { id: 'tpl-social', name: 'Untitled', category: 'Social', icon: 'users', difficulty: 'Beginner', suggestedName: 'Untitled', colors: ['#ff7a3d', '#7c6cff'], desc: 'A cosy place with spots to sit, chat and emote together.' },
  { id: 'tpl-racing', name: 'Untitled', category: 'Racing', icon: 'flag', difficulty: 'Intermediate', suggestedName: 'Untitled', colors: ['#7c6cff', '#2fd8ff'], desc: 'Lay out a looping track, boost pads and a finish gate.' },
  { id: 'tpl-adventure', name: 'Untitled', category: 'Adventure', icon: 'compass', difficulty: 'Intermediate', suggestedName: 'Untitled', colors: ['#2fd8ff', '#8ef0a8'], desc: 'Islands, treasure pickups and a simple quest flow to explore.' },
  { id: 'tpl-builder', name: 'Untitled', category: 'Creative', icon: 'cube', difficulty: 'Beginner', suggestedName: 'Untitled', colors: ['#8ef0a8', '#ffb84d'], desc: 'A clean plot with starting blocks and simple building tools.' },
  { id: 'tpl-mystery', name: 'Untitled', category: 'Mystery', icon: 'eye', difficulty: 'Advanced', suggestedName: 'Untitled', colors: ['#a78bfa', '#18216b'], desc: 'Locked doors, hidden clues and a clue-board setup.' },
];

export const TEMPLATE_MAP = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

export const TUTORIALS = [
  {
    id: 'tu1', title: 'Your first plot in the creator workspace', category: 'Project basics', level: 'Beginner', minutes: 8,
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
  { id: 'as1', name: 'Untitled', category: 'Nature', creatorId: 'c0', icon: 'tree', colors: ['#8ef0a8', '#143d59'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as2', name: 'Untitled', category: 'Structures', creatorId: 'c0', icon: 'house', colors: ['#ff7a3d', '#ffb84d'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as3', name: 'Untitled', category: 'Props', creatorId: 'c0', icon: 'lamp', colors: ['#ffb84d', '#7c6cff'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as4', name: 'Untitled', category: 'Models', creatorId: 'c0', icon: 'cube', colors: ['#2fd8ff', '#7c6cff'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as5', name: 'Untitled', category: 'Materials', creatorId: 'c0', icon: 'palette', colors: ['#b9ff4b', '#2fd8ff'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as6', name: 'Untitled', category: 'Audio', creatorId: 'c0', icon: 'music', colors: ['#7c6cff', '#ff5fa2'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as7', name: 'Untitled', category: 'Logic', creatorId: 'c0', icon: 'bolt', colors: ['#b9ff4b', '#7c6cff'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as8', name: 'Untitled', category: 'Nature', creatorId: 'c0', icon: 'cloud', colors: ['#2fd8ff', '#e9edff'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as9', name: 'Untitled', category: 'Structures', creatorId: 'c0', icon: 'flag', colors: ['#7c6cff', '#2fd8ff'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as10', name: 'Untitled', category: 'Props', creatorId: 'c0', icon: 'sparkles', colors: ['#ff7a3d', '#ffb84d'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as11', name: 'Untitled', category: 'Props', creatorId: 'c0', icon: 'zap', colors: ['#7c6cff', '#ff5fa2'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
  { id: 'as12', name: 'Untitled', category: 'Logic', creatorId: 'c0', icon: 'list', colors: ['#a78bfa', '#2fd8ff'], price: 0, priceLabel: '0 coins', downloads: 0, rating: 0, size: '', desc: '' },
];

export const ASSET_CATEGORIES = ['All', 'Models', 'Nature', 'Structures', 'Props', 'Materials', 'Audio', 'Logic'];
export const STUDIO_ASSET_MAP = Object.fromEntries(STUDIO_ASSETS.map((a) => [a.id, a]));

export const CHALLENGES = [
  {
    id: 'ch-1', title: 'Untitled', status: 'active', featured: true, type: 'Build Jam',
    theme: 'Somewhere you would love to spend a rainy afternoon.',
    dates: 'Jan 3 – Jan 10, 2027', deadline: '2027-01-10T12:00:00Z', entries: 0,
    prize: '', hostId: 'c0',
    colors: ['#ff7a3d', '#ffb84d'], icon: 'house',
    summary: 'Plan the cosiest place in FlipPlayd. A reading nook, a tea shop, a blanket fort — if you would happily spend a rainy afternoon there, we want to see it.',
    prompt: 'Design an experience, room or world about comfort. Think about warm lighting, soft colours, a clear sense of place and one small interactive surprise for visitors. You can register a new or existing draft project.',
    rules: ['Your idea must be your own original work.', 'Keep the theme friendly for all ages.', 'One project entry per creator.', 'Projects can be updated until the deadline.'],
    judging: ['Cosy feeling — 40%', 'Original idea — 35%', 'Community spirit — 25%'],
  },
  {
    id: 'ch-2', title: 'Untitled', status: 'active', featured: false, type: 'Design Sprint',
    theme: 'Design a one-corner wonder: a single spectacular drift corner.',
    dates: 'Dec 18 – Jan 4, 2027', deadline: '2027-01-04T18:00:00Z', entries: 0,
    prize: '', hostId: 'c0',
    colors: ['#7c6cff', '#2fd8ff'], icon: 'flag',
    summary: 'One corner, maximum style. Show how a single turn can feel fast, fair and unforgettable.',
    prompt: 'Sketch or block out one drift corner for a racing experience. Tell us what makes it special: the banking, the lights, the shortcut, the risk. Register a draft project with your plan.',
    rules: ['Keep the corner readable for new racers.', 'No impossible shortcuts.', 'One entry per creator.'],
    judging: ['Driving feel — 45%', 'Visual style — 30%', 'Fairness — 25%'],
  },
  {
    id: 'ch-3', title: 'Untitled', status: 'active', featured: false, type: 'Puzzle Prompt',
    theme: 'One room. One clever clue. One satisfying “aha!” moment.',
    dates: 'Dec 12 – Jan 6, 2027', deadline: '2027-01-06T12:00:00Z', entries: 0,
    prize: '', hostId: 'c0',
    colors: ['#a78bfa', '#2fd8ff'], icon: 'eye',
    summary: 'Create a compact mystery that a pair of friends can solve in ten minutes. Small spaces often hide the best puzzles.',
    prompt: 'Design a single-room mystery with one central clue that rewards looking twice. Describe the room, the clue chain and the final reveal, then register your draft project.',
    rules: ['Solvable without guessing.', 'All-ages friendly spooky-cute tone.', 'Credit any collaborators.'],
    judging: ['Clue design — 40%', 'Aha moment — 35%', 'Atmosphere — 25%'],
  },
  {
    id: 'ch-4', title: 'Untitled', status: 'active', featured: false, type: 'Minigame',
    theme: 'A complete arcade idea you can explain in under a minute.',
    dates: 'Dec 20 – Jan 12, 2027', deadline: '2027-01-12T18:00:00Z', entries: 0,
    prize: '', hostId: 'c0',
    colors: ['#b9ff4b', '#7c6cff'], icon: 'gamepad',
    summary: 'Fast to learn, fast to play, impossible to forget. Pitch a minigame with one twist that changes everything.',
    prompt: 'Write a one-minute pitch for a new arcade minigame: the goal, the twist and why friends will hit rematch. Register a draft project for your entry.',
    rules: ['One clear twist.', 'Readable in one paragraph.', 'Family-friendly competition.'],
    judging: ['Fun factor — 45%', 'Clarity — 30%', 'Rematch appeal — 25%'],
  },
  {
    id: 'ch-5', title: 'Untitled', status: 'past', featured: false, type: 'Showcase',
    theme: 'Your very first original world.',
    dates: 'Nov 1 – Nov 30, 2026', entries: 0,
    prize: '', hostId: 'c0',
    colors: ['#ffb84d', '#8ef0a8'], icon: 'sparkles',
    summary: 'A gentle challenge for first-time creators. The winner turned a simple reading corner into a whole rainy-day story.',
    prompt: 'Share the first world you have ever planned. Winners were chosen for warmth, personality and a clear point of view.',
    rules: ['Open to new creators only.', 'Archived challenge — entries are closed.'],
    judging: ['Warmth — 40%', 'Personality — 30%', 'Clarity — 30%'],
    winner: '',
  },
  {
    id: 'ch-6', title: 'Untitled', status: 'past', featured: false, type: 'Discovery',
    theme: 'A tiny adventure that surprises the player.',
    dates: 'Oct 1 – Oct 24, 2026', entries: 0,
    prize: '', hostId: 'c0',
    colors: ['#2fd8ff', '#8ef0a8'], icon: 'compass',
    summary: 'Creators hid a small surprise inside a calm, quiet world. The winning idea turned a bell tower into a musical puzzle.',
    prompt: 'Plan a short exploration experience built around one unexpected discovery.',
    rules: ['Archived challenge — entries are closed.'],
    judging: ['Surprise — 45%', 'Exploration — 30%', 'Charm — 25%'],
    winner: '',
  },
];

export const CHALLENGE_MAP = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));

const EMPTY_ANALYTICS = { plays: 0, visits: 0, favorites: 0, rating: 0, ratingsCount: 0, avgSession: 0, completion: 0, followersGained: 0 };

export const INITIAL_PROJECTS = [
  {
    id: 'p-skyforge-island', title: 'Untitled', description: '',
    template: 'tpl-adventure', templateName: 'Untitled', status: 'draft', createdAt: '2026-11-20T10:00:00Z', updatedAt: '2026-12-20T17:30:00Z',
    version: '0.4.0', colors: ['#2fd8ff', '#7c6cff'], icon: 'compass', tags: [], visibility: 'Private draft',
    updates: [{ version: '0.4.0', title: '', notes: '', at: '2026-12-20T17:30:00Z' }],
    analytics: { ...EMPTY_ANALYTICS },
  },
  {
    id: 'p-cloudhopper-rally', title: 'Untitled', description: '',
    template: 'tpl-racing', templateName: 'Untitled', status: 'published', createdAt: '2026-09-10T09:00:00Z', updatedAt: '2026-12-16T12:00:00Z', publishedAt: '2026-10-24T15:00:00Z',
    version: '1.2.0', colors: ['#ff7a3d', '#7c6cff'], icon: 'flag', tags: [], visibility: 'Public preview',
    updates: [
      { version: '1.2.0', title: '', notes: '', at: '2026-12-16T12:00:00Z' },
      { version: '1.1.0', title: '', notes: '', at: '2026-11-08T10:30:00Z' },
    ],
    analytics: { ...EMPTY_ANALYTICS },
  },
  {
    id: 'p-cozy-nook', title: 'Untitled', description: '',
    template: 'tpl-builder', templateName: 'Untitled', status: 'draft', createdAt: '2026-12-08T19:20:00Z', updatedAt: '2026-12-14T09:10:00Z',
    version: '0.1.0', colors: ['#8ef0a8', '#ffb84d'], icon: 'house', tags: [], visibility: 'Private draft', updates: [],
    analytics: { ...EMPTY_ANALYTICS },
  },
];

export const CREATOR_ACTIVITY = [
  { id: 'ca1', type: 'favorite', text: 'Untitled was favorited.', at: '2026-12-21T12:10:00Z', icon: 'heart' },
  { id: 'ca2', type: 'milestone', text: 'Untitled has 0 plays this month.', at: '2026-12-21T09:00:00Z', icon: 'chart' },
  { id: 'ca3', type: 'follow', text: 'Creator started following your creator profile.', at: '2026-12-20T16:45:00Z', icon: 'users' },
  { id: 'ca4', type: 'challenge', text: 'Untitled is accepting project entries until Jan 4.', at: '2026-12-20T10:00:00Z', icon: 'trophy' },
  { id: 'ca5', type: 'update', text: 'You published an update for Untitled.', at: '2026-12-16T12:00:00Z', icon: 'upload' },
];

export const STUDIO_ROADMAP = [
  { title: 'Creator entry & workspace', status: 'Ready now', desc: 'Templates, tutorials, project drafts and this entry page work in your browser.', icon: 'check' },
  { title: '3D world editor', status: 'In development', desc: 'Block placement, terrain, materials and playtesting need the game engine phase.', icon: 'cube' },
  { title: 'Multiplayer runtime', status: 'Later phase', desc: 'Live servers, presence, matchmaking and synced parties need game backend services.', icon: 'globe' },
  { title: 'Publishing pipeline', status: 'Later phase', desc: 'Public listings, moderation review and creator payouts need a review and payments backend.', icon: 'upload' },
];
