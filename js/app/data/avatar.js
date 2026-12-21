// FlipPlayd — avatar, inventory and cosmetic demo data.

const CH = 'assets/characters/';

export const AVATAR_BASES = [
  { id: 'nova', name: 'Nova', subtitle: 'Street Explorer', image: CH + 'nova.webp', accent: '#b9ff4b', desc: 'Lime puffer, star visor and cargo utility. Always ready for the next climb.' },
  { id: 'milo', name: 'Milo', subtitle: 'Cozy Maker', image: CH + 'milo.webp', accent: '#ffb84d', desc: 'Orange overalls, workshop goggles and a tool belt full of good ideas.' },
  { id: 'kiko', name: 'Kiko', subtitle: 'Neon Racer', image: CH + 'kiko.webp', accent: '#ff5fa2', desc: 'Cyan race suit, twin buns and a cat-ear helmet for maximum speed.' },
  { id: 'zuri', name: 'Zuri', subtitle: 'Star Cartographer', image: CH + 'zuri.webp', accent: '#2fd8ff', desc: 'Violet hoodie, amber lenses and a galaxy pack for mapping the unknown.' },
];

export const AVATAR_BASE_MAP = Object.fromEntries(AVATAR_BASES.map((b) => [b.id, b]));

export const AVATAR_COLORS = [
  { id: 'lime', name: 'Fresh Green', hex: '#b9ff4b', soft: '#2c4a1c' },
  { id: 'orange', name: 'Bright Orange', hex: '#ff7a3d', soft: '#4d2a1c' },
  { id: 'purple', name: 'Purplish Blue', hex: '#7c6cff', soft: '#2b2660' },
  { id: 'cyan', name: 'Electric Blue', hex: '#2fd8ff', soft: '#143d59' },
  { id: 'pink', name: 'Pixel Pink', hex: '#ff5fa2', soft: '#4a1f38' },
];

export const AVATAR_COLOR_MAP = Object.fromEntries(AVATAR_COLORS.map((c) => [c.id, c]));

export const ITEM_CATEGORIES = [
  { id: 'clothing', label: 'Clothing', icon: 'shirt' },
  { id: 'accessories', label: 'Accessories', icon: 'sparkles' },
  { id: 'animations', label: 'Animations', icon: 'zap' },
  { id: 'emotes', label: 'Emotes', icon: 'smile' },
];

export const ITEMS = [
  // Clothing
  {
    id: 'c-lime-puffer', name: 'Volt Puffer', category: 'clothing', slot: 'clothing', rarity: 'Rare',
    price: 0, source: 'starter', defaultOwned: true, icon: 'shirt', colors: ['#b9ff4b', '#0b1230'],
    desc: 'A bright fresh-green puffer jacket built for big adventures and bigger jumps.',
  },
  {
    id: 'c-orange-overalls', name: 'Maker Overalls', category: 'clothing', slot: 'clothing', rarity: 'Rare',
    price: 0, source: 'earn', defaultOwned: true, icon: 'shirt', colors: ['#ff7a3d', '#ffd166'],
    earnText: 'Earned during the FlipPlayd preview showcase.',
    desc: 'Bright orange overalls with enough pockets for every spare block.',
  },
  {
    id: 'c-cyan-suit', name: 'Neon Racer Suit', category: 'clothing', slot: 'clothing', rarity: 'Epic',
    price: 0, source: 'starter', defaultOwned: true, icon: 'bolt', colors: ['#2fd8ff', '#18216b'],
    desc: 'A streamlined electric-blue suit with racing stripes that glow in the dark.',
  },
  {
    id: 'c-purple-hoodie', name: 'Cartographer Hoodie', category: 'clothing', slot: 'clothing', rarity: 'Rare',
    price: 280, source: 'store', defaultOwned: false, icon: 'shirt', colors: ['#7c6cff', '#ffb84d'],
    desc: 'A soft purplish-blue hoodie for plotting new routes across the sky.',
  },
  {
    id: 'c-cloud-knit', name: 'Cloud Knit', category: 'clothing', slot: 'clothing', rarity: 'Epic',
    price: 320, source: 'store', defaultOwned: false, icon: 'cloud', colors: ['#e9edff', '#b9ff4b'],
    desc: 'A fluffy cloud-white knit with fresh green trim. Extremely cosy.',
  },
  {
    id: 'c-star-cape', name: 'Starlight Cape', category: 'clothing', slot: 'clothing', rarity: 'Legendary',
    price: 0, source: 'earn', defaultOwned: false, icon: 'sparkles', colors: ['#7c6cff', '#2fd8ff'],
    earnText: 'Earn by: finish a Creator Challenge (demo goal).',
    desc: 'A shimmering cape stitched from night-sky thread. A true creator trophy.',
  },
  // Accessories
  {
    id: 'a-star-shades', name: 'Star Shades', category: 'accessories', slot: 'accessory', rarity: 'Rare',
    price: 0, source: 'starter', defaultOwned: true, icon: 'star', colors: ['#ffb84d', '#0b1230'],
    desc: 'Oversized star-shaped shades that make every entrance a grand entrance.',
  },
  {
    id: 'a-headphones', name: 'Studio Headphones', category: 'accessories', slot: 'accessory', rarity: 'Common',
    price: 0, source: 'starter', defaultOwned: true, icon: 'music', colors: ['#ff7a3d', '#7c6cff'],
    desc: 'Chunky orange headphones tuned to the sound of a perfect build.',
  },
  {
    id: 'a-goggles', name: 'Spark Goggles', category: 'accessories', slot: 'accessory', rarity: 'Rare',
    price: 0, source: 'starter', defaultOwned: true, icon: 'eye', colors: ['#b9ff4b', '#2fd8ff'],
    desc: 'Workshop goggles with bright green lenses. Safety first, style always.',
  },
  {
    id: 'a-founders-pin', name: 'Founding Explorer Pin', category: 'accessories', slot: 'accessory', rarity: 'Epic',
    price: 0, source: 'earn', defaultOwned: true, icon: 'trophy', colors: ['#2fd8ff', '#b9ff4b'],
    earnText: 'Earned by: joined during the FlipPlayd preview season.',
    desc: 'A shiny pin for the first explorers who stepped into the FlipPlayd preview.',
  },
  {
    id: 'a-cat-helmet', name: 'Nova Cat Helmet', category: 'accessories', slot: 'accessory', rarity: 'Epic',
    price: 420, source: 'store', defaultOwned: false, icon: 'shield', colors: ['#ff7a3d', '#2fd8ff'],
    desc: 'A sleek racing helmet with cat-ear vents and a glossy visor.',
  },
  {
    id: 'a-glow-lantern', name: 'Glow Lantern', category: 'accessories', slot: 'accessory', rarity: 'Rare',
    price: 240, source: 'store', defaultOwned: false, icon: 'lamp', colors: ['#ffb84d', '#7c6cff'],
    desc: 'A warm little lantern that floats beside you and never needs batteries.',
  },
  {
    id: 'a-cloud-crown', name: 'Cloud Crown', category: 'accessories', slot: 'accessory', rarity: 'Legendary',
    price: 0, source: 'earn', defaultOwned: false, icon: 'crown', colors: ['#e9edff', '#ffb84d'],
    earnText: 'Earn by: win a community event (demo goal).',
    desc: 'A crown woven from soft clouds. Reserved for community champions.',
  },
  // Animations
  {
    id: 'an-idle-bounce', name: 'Bounce Idle', category: 'animations', slot: 'animation', rarity: 'Common',
    price: 0, source: 'starter', defaultOwned: true, icon: 'zap', colors: ['#b9ff4b', '#143d59'], cssClass: 'anim-bounce',
    desc: 'A cheerful little bounce that keeps you ready for action.',
  },
  {
    id: 'an-victory-spin', name: 'Victory Spin', category: 'animations', slot: 'animation', rarity: 'Rare',
    price: 0, source: 'starter', defaultOwned: true, icon: 'refresh', colors: ['#2fd8ff', '#2b2660'], cssClass: 'anim-spin',
    desc: 'A full spin with jazz hands for when you beat your best time.',
  },
  {
    id: 'an-happy-wave', name: 'Happy Wave', category: 'animations', slot: 'animation', rarity: 'Rare',
    price: 0, source: 'earn', defaultOwned: false, icon: 'smile', colors: ['#ff7a3d', '#ffb84d'], cssClass: 'anim-wave',
    earnText: 'Earn by: join your first group (demo goal).',
    desc: 'A big friendly wave that says “hey, good to see you!”',
  },
  {
    id: 'an-hero-pose', name: 'Hero Pose', category: 'animations', slot: 'animation', rarity: 'Epic',
    price: 300, source: 'store', defaultOwned: false, icon: 'star', colors: ['#7c6cff', '#ff7a3d'], cssClass: 'anim-pose',
    desc: 'A dramatic pose with a sparkle burst. Perfect for victory screens.',
  },
  {
    id: 'an-zero-g', name: 'Zero-G Glide', category: 'animations', slot: 'animation', rarity: 'Legendary',
    price: 0, source: 'earn', defaultOwned: false, icon: 'moon', colors: ['#2fd8ff', '#7c6cff'], cssClass: 'anim-float',
    earnText: 'Earn by: complete a Creator Challenge (demo goal).',
    desc: 'Drift gently off the floor like gravity is just a suggestion.',
  },
  // Emotes
  {
    id: 'em-wave', name: 'Friendly Wave', category: 'emotes', slot: 'emote', rarity: 'Common',
    price: 0, source: 'starter', defaultOwned: true, icon: 'smile', colors: ['#b9ff4b', '#143d59'], cssClass: 'anim-wave',
    desc: 'Say hello with a warm, bouncy wave.',
  },
  {
    id: 'em-dance', name: 'Block Party Dance', category: 'emotes', slot: 'emote', rarity: 'Rare',
    price: 0, source: 'starter', defaultOwned: true, icon: 'music', colors: ['#ff7a3d', '#7c6cff'], cssClass: 'anim-dance',
    desc: 'A joyful side-to-side groove for every lobby celebration.',
  },
  {
    id: 'em-laugh', name: 'Giggle Loop', category: 'emotes', slot: 'emote', rarity: 'Common',
    price: 0, source: 'starter', defaultOwned: true, icon: 'sparkles', colors: ['#ffb84d', '#ff7a3d'], cssClass: 'anim-laugh',
    desc: 'A bouncy giggle that spreads around the party.',
  },
  {
    id: 'em-sparkle', name: 'Star Sparkle', category: 'emotes', slot: 'emote', rarity: 'Epic',
    price: 180, source: 'store', defaultOwned: false, icon: 'sparkles', colors: ['#7c6cff', '#2fd8ff'], cssClass: 'anim-sparkle',
    desc: 'A burst of tiny stars that makes any arrival feel magical.',
  },
  {
    id: 'em-hero', name: 'Hero Landing', category: 'emotes', slot: 'emote', rarity: 'Rare',
    price: 260, source: 'store', defaultOwned: false, icon: 'zap', colors: ['#2fd8ff', '#ff7a3d'], cssClass: 'anim-pose',
    desc: 'Drop in from above and land with a confident superhero pose.',
  },
  {
    id: 'em-rocket', name: 'Rocket Salute', category: 'emotes', slot: 'emote', rarity: 'Epic',
    price: 0, source: 'earn', defaultOwned: false, icon: 'zap', colors: ['#ff7a3d', '#2fd8ff'], cssClass: 'anim-float',
    earnText: 'Earn by: complete a Creator Challenge (demo goal).',
    desc: 'A playful countdown salute as you float up, up and away.',
  },
];

export const ITEM_MAP = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const RARITY_COLORS = {
  Common: '#a6b0d4',
  Rare: '#2fd8ff',
  Epic: '#a78bfa',
  Legendary: '#ffb84d',
};

export const BUNDLES = [
  {
    id: 'b-volt', name: 'Volt Explorer Bundle', rarity: 'Epic', price: 580, wasPrice: 700,
    items: ['c-purple-hoodie', 'a-glow-lantern', 'em-sparkle'], colors: ['#b9ff4b', '#7c6cff'], icon: 'backpack',
    desc: 'Everything a stylish sky explorer needs: hoodie, floating lantern and sparkle emote.',
  },
  {
    id: 'b-neon', name: 'Neon Nights Bundle', rarity: 'Legendary', price: 980, wasPrice: 1300,
    items: ['c-cloud-knit', 'a-cat-helmet', 'an-hero-pose', 'em-hero'], colors: ['#2fd8ff', '#ff5fa2'], icon: 'star',
    desc: 'The complete neon look: cloud knit, cat helmet and two show-stopping emotes.',
  },
];

export const INITIAL_OUTFITS = [
  { id: 'outfit-starter', name: 'Everyday Volt', base: 'nova', color: 'lime', clothing: 'c-lime-puffer', accessory: 'a-star-shades', animation: 'an-idle-bounce', emote: 'em-wave' },
];

export const INITIAL_AVATAR = {
  base: 'nova', color: 'lime', clothing: 'c-lime-puffer', accessory: 'a-star-shades', animation: 'an-idle-bounce', emote: 'em-wave',
};
