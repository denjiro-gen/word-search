/**
 * WordHunt 3D — Premium & Luxury Cosmetic Shop Catalog
 *
 * Rarity tiers: common | rare | epic | legendary | mythical | ultimate
 * Categories (10):
 *  avatar | frame | title | background | theme |
 *  selectionEffect | victoryEffect | aura | collectible | bundle
 *
 * Cosmetic-only guarantee: ZERO gameplay advantages.
 */

export const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary', 'mythical', 'ultimate'];

export const RARITY_META = {
  common: {
    id: 'common',
    label: 'Common',
    color: '#94A3B8',
    border: 'rgba(148, 163, 184, 0.25)',
    bg: 'rgba(148, 163, 184, 0.12)',
    glow: 'none',
    rank: 1,
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    color: '#38BDF8',
    border: 'rgba(56, 189, 248, 0.45)',
    bg: 'rgba(56, 189, 248, 0.14)',
    glow: '0 8px 28px -10px rgba(56, 189, 248, 0.35)',
    rank: 2,
  },
  epic: {
    id: 'epic',
    label: 'Epic',
    color: '#A78BFA',
    border: 'rgba(167, 139, 250, 0.55)',
    bg: 'rgba(167, 139, 250, 0.16)',
    glow: '0 10px 32px -10px rgba(124, 92, 252, 0.45)',
    rank: 3,
  },
  legendary: {
    id: 'legendary',
    label: 'Legendary',
    color: '#FFD166',
    border: 'rgba(255, 209, 102, 0.65)',
    bg: 'rgba(255, 209, 102, 0.16)',
    glow: '0 12px 36px -10px rgba(255, 209, 102, 0.42)',
    rank: 4,
  },
  mythical: {
    id: 'mythical',
    label: 'Mythical',
    color: '#FB7185',
    border: 'rgba(251, 113, 133, 0.7)',
    bg: 'rgba(251, 113, 133, 0.18)',
    glow: '0 12px 40px -10px rgba(251, 113, 133, 0.48)',
    rank: 5,
  },
  ultimate: {
    id: 'ultimate',
    label: 'Ultimate',
    color: '#FDE047',
    border: 'rgba(253, 224, 71, 0.8)',
    bg: 'linear-gradient(135deg, rgba(124,92,252,0.3), rgba(251,113,133,0.3), rgba(253,224,71,0.3))',
    glow: '0 14px 48px -8px rgba(253, 224, 71, 0.48)',
    rank: 6,
  },
};

export const SHOP_CATEGORIES = [
  { id: 'all', label: 'All Items' },
  { id: 'bundle', label: 'Bundles' },
  { id: 'avatar', label: 'Avatars' },
  { id: 'frame', label: 'Frames' },
  { id: 'title', label: 'Titles' },
  { id: 'background', label: 'Backgrounds' },
  { id: 'theme', label: 'Grid Themes' },
  { id: 'selectionEffect', label: 'Selection FX' },
  { id: 'victoryEffect', label: 'Victory FX' },
  { id: 'aura', label: 'Auras' },
  { id: 'collectible', label: 'Collectibles' },
];

export const DEFAULT_OWNED_ITEMS = [
  'avatar-default',
  'frame-none',
  'title-default',
  'bg-default',
  'theme-midnight',
  'sel-default',
  'vic-default',
  'aura-none',
];

export const SHOP_ITEMS = [
  // ────────────────────────── AVATARS ──────────────────────────
  { id: 'avatar-default', type: 'avatar', rarity: 'common', name: 'Explorer Badge', emoji: '🧭', price: 0, description: 'Classic WordHunt 3D starter emblem.', color: '#7C5CFC' },
  { id: 'avatar-fox', type: 'avatar', rarity: 'rare', name: 'Clever Fox', emoji: '🦊', price: 12000, description: 'Sharp eyes for sneaky diagonal placements.', color: '#F97316' },
  { id: 'avatar-owl', type: 'avatar', rarity: 'rare', name: 'Night Owl', emoji: '🦉', price: 18500, description: 'Silent observer of late-night grids.', color: '#60A5FA' },
  { id: 'avatar-wolf', type: 'avatar', rarity: 'epic', name: 'Frost Wolf', emoji: '🐺', price: 45000, description: 'Relentless pack tracker for Expert boards.', color: '#38BDF8' },
  { id: 'avatar-dragon', type: 'avatar', rarity: 'legendary', name: 'Emerald Dragon', emoji: '🐉', price: 145000, description: 'Legendary guardian of ancient lexicons.', color: '#34D399' },
  { id: 'avatar-phoenix', type: 'avatar', rarity: 'legendary', name: 'Solar Phoenix', emoji: '🔥', price: 240000, description: 'Rises brighter with every solved puzzle.', color: '#FFD166' },
  { id: 'avatar-astronaut', type: 'avatar', rarity: 'mythical', name: 'Star Voyager', emoji: '🧑‍🚀', price: 420000, description: 'Charting grids across the distant cosmos.', color: '#39D5C8' },
  { id: 'avatar-titan', type: 'avatar', rarity: 'mythical', name: 'Astral Sovereign', emoji: '🦁', price: 650000, description: 'Forged in golden nebula fire.', color: '#FB7185' },
  { id: 'avatar-crown', type: 'avatar', rarity: 'ultimate', name: 'Eternal Monarch', emoji: '👑', price: 880000, description: 'The supreme royal avatar of WordHunt 3D.', color: '#FDE047' },

  // ──────────────────── ANIMATED PROFILE FRAMES ────────────────────
  { id: 'frame-none', type: 'frame', rarity: 'common', name: 'Standard Rim', price: 0, frameClass: '', description: 'Clean minimal avatar border.' },
  { id: 'frame-emerald', type: 'frame', rarity: 'rare', name: 'Emerald Pulse', price: 16000, frameClass: 'frame-emerald', description: 'Gently breathing mint-emerald energy ring.' },
  { id: 'frame-orbit', type: 'frame', rarity: 'epic', name: 'Cyber Orbit', price: 52000, frameClass: 'frame-orbit', description: 'Rotating cyan & violet orbital rim.' },
  { id: 'frame-solar', type: 'frame', rarity: 'legendary', name: 'Solar Corona', price: 165000, frameClass: 'frame-solar', description: 'Blazing animated gold & amber corona ring.' },
  { id: 'frame-prism', type: 'frame', rarity: 'mythical', name: 'Prismatic Vortex', price: 480000, frameClass: 'frame-prism', description: 'Spinning rainbow prism light border.' },
  { id: 'frame-sovereign', type: 'frame', rarity: 'ultimate', name: 'Eternal Sovereign', price: 850000, frameClass: 'frame-sovereign', description: 'Crown-gold radiant shimmer frame for icons.' },

  // ──────────────────── EXCLUSIVE PLAYER TITLES ────────────────────
  { id: 'title-default', type: 'title', rarity: 'common', name: 'Auto (By Level)', price: 0, titleColor: '#94A3B8', description: 'Displays your highest unlocked level title.' },
  { id: 'title-eagle', type: 'title', rarity: 'rare', name: 'Eagle Eye', price: 15000, titleColor: '#38BDF8', description: 'Sharp-sighted badge for rapid scanners.' },
  { id: 'title-team', type: 'title', rarity: 'rare', name: 'Co-op Captain', price: 24000, titleColor: '#34D399', description: 'Honors true teamwork in Play Together.' },
  { id: 'title-architect', type: 'title', rarity: 'epic', name: 'Grid Architect', price: 68000, titleColor: '#A78BFA', description: 'Master of massive 50-word boards.' },
  { id: 'title-oracle', type: 'title', rarity: 'legendary', name: 'Grand Oracle', price: 195000, titleColor: '#FFD166', description: 'Foresees hidden words before they appear.' },
  { id: 'title-mythic', type: 'title', rarity: 'mythical', name: 'Celestial Savant', price: 460000, titleColor: '#FB7185', description: 'Mythical scholar of infinite letters.' },
  { id: 'title-sovereign', type: 'title', rarity: 'ultimate', name: 'Supreme Word Deity', price: 920000, titleColor: '#FDE047', description: 'The rarest shimmering crown title in existence.' },

  // ──────────────────── PREMIUM BACKGROUNDS ────────────────────
  { id: 'bg-default', type: 'background', rarity: 'common', name: 'Deep Nebula', price: 0, description: 'Subtle violet & teal radial nebula.', css: 'radial-gradient(ellipse 80% 50% at 15% -10%, rgba(124, 92, 252, 0.14), transparent 60%), radial-gradient(ellipse 65% 45% at 88% 8%, rgba(57, 213, 200, 0.1), transparent 55%), #0B1020' },
  { id: 'bg-aurora', type: 'background', rarity: 'rare', name: 'Northern Aurora', price: 22000, description: 'Emerald & aqua shimmer across the night sky.', css: 'radial-gradient(ellipse 75% 50% at 20% 0%, rgba(52, 211, 153, 0.18), transparent 60%), radial-gradient(ellipse 70% 55% at 80% 20%, rgba(56, 189, 248, 0.16), transparent 55%), #07131A' },
  { id: 'bg-sunset', type: 'background', rarity: 'epic', name: 'Twilight Horizon', price: 65000, description: 'Warm rose, violet & dusk amber expanse.', css: 'radial-gradient(ellipse 80% 50% at 15% 0%, rgba(251, 113, 133, 0.17), transparent 60%), radial-gradient(ellipse 70% 50% at 85% 5%, rgba(255, 209, 102, 0.13), transparent 55%), #120B1C' },
  { id: 'bg-cosmos', type: 'background', rarity: 'legendary', name: 'Obsidian Starfield', price: 180000, bgClass: 'bg-animated-starfield', description: 'Slowly drifting animated indigo cosmos.', css: 'linear-gradient(125deg, #050713 0%, #141236 45%, #071b24 100%)' },
  { id: 'bg-molten', type: 'background', rarity: 'mythical', name: 'Molten Gold Palace', price: 440000, bgClass: 'bg-animated-molten', description: 'Animated royal crimson & molten gold waves.', css: 'linear-gradient(135deg, #160A14 0%, #2C1222 45%, #2B1F0B 100%)' },
  { id: 'bg-prism', type: 'background', rarity: 'ultimate', name: 'Astral Prism Realm', price: 890000, bgClass: 'bg-animated-prism', description: 'Iridescent living aurora shifting seamlessly.', css: 'linear-gradient(135deg, #0B1020 0%, #211448 35%, #0F2B3C 70%, #2C1428 100%)' },

  // ──────────────────── SPECIAL WORD GRID THEMES ────────────────────
  { id: 'theme-midnight', type: 'theme', rarity: 'common', name: 'Midnight Violet', price: 0, description: 'Classic crisp dark-slate WordHunt tiles.', preview: ['#0B1020', '#7C5CFC', '#39D5C8'] },
  { id: 'theme-emerald', type: 'theme', rarity: 'rare', name: 'Emerald Forest', price: 20000, description: 'Calm botanical emerald & mint tiles.', preview: ['#071915', '#34D399', '#2DD4BF'] },
  { id: 'theme-amber', type: 'theme', rarity: 'rare', name: 'Solar Gold', price: 32000, description: 'Warm amber glow with crisp obsidian contrast.', preview: ['#18120A', '#FFD166', '#F97316'] },
  { id: 'theme-cyber', type: 'theme', rarity: 'epic', name: 'Neon Cyber', price: 78000, description: 'High-contrast cyan & magenta arcade board.', preview: ['#090B1A', '#22D3EE', '#E879F9'] },
  { id: 'theme-crimson', type: 'theme', rarity: 'legendary', name: 'Royal Sunset', price: 190000, description: 'Rich rose & gold championship palette.', preview: ['#1A0C16', '#FB7185', '#FFD166'] },
  { id: 'theme-obsidian', type: 'theme', rarity: 'mythical', name: 'Obsidian Diamond', price: 490000, description: 'Polished glass obsidian with icy diamond rims.', preview: ['#080B12', '#E2E8F0', '#38BDF8'] },
  { id: 'theme-imperial', type: 'theme', rarity: 'ultimate', name: 'Imperial Gold', price: 860000, description: 'Gilded royal marble & radiant gold tiles.', preview: ['#141008', '#FDE047', '#F59E0B'] },

  // ──────────────── ANIMATED LETTER SELECTION EFFECTS ────────────────
  { id: 'sel-default', type: 'selectionEffect', rarity: 'common', name: 'Violet Pulse', price: 0, strokeColor: '#7C5CFC', description: 'Standard smooth violet selection highlight.' },
  { id: 'sel-emerald', type: 'selectionEffect', rarity: 'rare', name: 'Emerald Ripple', price: 18000, strokeColor: '#34D399', description: 'Pulsing jade aura across every dragged letter.' },
  { id: 'sel-laser', type: 'selectionEffect', rarity: 'epic', name: 'Cyber Laser', price: 72000, strokeColor: '#22D3EE', description: 'Electric cyan laser beam connecting letters.' },
  { id: 'sel-solar', type: 'selectionEffect', rarity: 'legendary', name: 'Solar Flare', price: 210000, strokeColor: '#FFD166', description: 'Radiant golden flare sweeping as you drag.' },
  { id: 'sel-rainbow', type: 'selectionEffect', rarity: 'mythical', name: 'Chromatic Prism', price: 520000, strokeColor: '#E879F9', description: 'Animated shifting rainbow spectrum trail.' },
  { id: 'sel-starlight', type: 'selectionEffect', rarity: 'ultimate', name: 'Sovereign Starlight', price: 840000, strokeColor: '#FDE047', description: 'Blazing divine gold shimmer across the path.' },

  // ──────────────────── VICTORY ANIMATIONS ────────────────────
  { id: 'vic-default', type: 'victoryEffect', rarity: 'common', name: 'Classic Confetti', price: 0, palette: ['#7C5CFC', '#39D5C8', '#FFD166', '#34D399'], shape: 'octahedron', description: 'Crisp multicolored 3D octahedron burst.' },
  { id: 'vic-gold', type: 'victoryEffect', rarity: 'rare', name: 'Golden Rain', price: 35000, palette: ['#FDE047', '#FFD166', '#F59E0B', '#FFFBEB'], shape: 'box', description: 'Shimmering golden treasure blocks cascade.' },
  { id: 'vic-aurora', type: 'victoryEffect', rarity: 'epic', name: 'Aurora Cascade', price: 85000, palette: ['#34D399', '#39D5C8', '#38BDF8', '#A78BFA'], shape: 'icosahedron', description: 'Floating glowing northern-lights crystals.' },
  { id: 'vic-supernova', type: 'victoryEffect', rarity: 'legendary', name: 'Supernova Burst', price: 230000, palette: ['#FB7185', '#F97316', '#FFD166', '#FFFFFF'], shape: 'dodecahedron', description: 'Radiant expanding starlight explosion.' },
  { id: 'vic-meteor', type: 'victoryEffect', rarity: 'mythical', name: 'Mythic Meteor', price: 540000, palette: ['#E879F9', '#7C5CFC', '#22D3EE', '#FDE047'], shape: 'tetrahedron', description: 'High-energy diagonal cosmic shard shower.' },
  { id: 'vic-crown', type: 'victoryEffect', rarity: 'ultimate', name: 'Ultimate Crown Shower', price: 950000, palette: ['#FDE047', '#FFFFFF', '#FB7185', '#7C5CFC', '#39D5C8'], shape: 'torus', description: 'Royal ring & diamond spectacle on every win.' },

  // ──────────────────── PROFILE AURAS & EFFECTS ────────────────────
  { id: 'aura-none', type: 'aura', rarity: 'common', name: 'Calm Presence', price: 0, auraClass: '', description: 'No extra aura behind your profile badge.' },
  { id: 'aura-mist', type: 'aura', rarity: 'rare', name: 'Teal Mist', price: 28000, auraClass: 'aura-mist', description: 'Soft drifting aqua light halo.' },
  { id: 'aura-halo', type: 'aura', rarity: 'epic', name: 'Plasma Halo', price: 90000, auraClass: 'aura-halo', description: 'Vibrant pulsing violet energy field.' },
  { id: 'aura-flare', type: 'aura', rarity: 'legendary', name: 'Solar Flare', price: 260000, auraClass: 'aura-flare', description: 'Golden radiating sunbeam aura.' },
  { id: 'aura-vortex', type: 'aura', rarity: 'mythical', name: 'Astral Vortex', price: 580000, auraClass: 'aura-vortex', description: 'Swirling magenta & cyan cosmic glow.' },
  { id: 'aura-godray', type: 'aura', rarity: 'ultimate', name: 'Divine Godrays', price: 980000, auraClass: 'aura-godray', description: 'Rotating celestial golden light rays.' },

  // ──────────────────── LIMITED EDITION COLLECTIBLES ────────────────────
  { id: 'col-magnifier', type: 'collectible', rarity: 'rare', name: 'Golden Magnifier', emoji: '🔍', price: 48000, limitedTag: 'Edition 2026', description: 'Polished brass hunter relic for your vault.' },
  { id: 'col-compass', type: 'collectible', rarity: 'epic', name: 'Founders Compass', emoji: '🧭', price: 98000, limitedTag: 'Founders Relic', description: 'Always points toward the final hidden word.' },
  { id: 'col-cube', type: 'collectible', rarity: 'legendary', name: 'Nebula Core Cube', emoji: '🧊', price: 275000, limitedTag: 'Limited #1000', description: 'Crystallized energy from the WordHunt 3D core.' },
  { id: 'col-sigil', type: 'collectible', rarity: 'mythical', name: 'Mythic Dragon Sigil', emoji: '🏅', price: 620000, limitedTag: 'Season 1', description: 'Rare crest forged for master word hunters.' },
  { id: 'col-trophy', type: 'collectible', rarity: 'ultimate', name: 'Million-Mile Chalice', emoji: '🏆', price: 900000, limitedTag: 'Hall of Fame', description: 'Prestigious heirloom celebrating grand journeys.' },
  { id: 'col-lexicon', type: 'collectible', rarity: 'ultimate', name: 'Infinite Lexicon', emoji: '💎', price: 1000000, limitedTag: '1 of 1 Prestige', description: 'The crowning ultimate diamond collectible.' },

  // ──────────────────── PREMIUM COSMETIC BUNDLES ────────────────────
  {
    id: 'bundle-solar',
    type: 'bundle',
    rarity: 'legendary',
    name: 'Solar Royalty Bundle',
    emoji: '☀️',
    price: 450000,
    bundleItems: ['avatar-phoenix', 'frame-solar', 'theme-crimson', 'sel-solar', 'aura-flare'],
    description: 'Includes Solar Phoenix, Solar Corona frame, Royal Sunset theme, Solar Flare FX & Aura.',
  },
  {
    id: 'bundle-million',
    type: 'bundle',
    rarity: 'ultimate',
    name: 'Million-Coin Vault',
    emoji: '👑',
    price: 1000000,
    bundleItems: [
      'avatar-crown',
      'frame-sovereign',
      'title-sovereign',
      'theme-imperial',
      'sel-starlight',
    ],
    description: 'Exclusive 1M bundle: Eternal Monarch avatar, Sovereign frame & title, Imperial Gold grid & Starlight FX.',
  },
  {
    id: 'bundle-ascension',
    type: 'bundle',
    rarity: 'ultimate',
    name: 'Ultimate Ascension Pack',
    emoji: '🌌',
    price: 1500000,
    bundleItems: [
      'bg-prism',
      'vic-crown',
      'aura-godray',
      'col-lexicon',
      'avatar-titan',
      'frame-prism',
    ],
    description: 'Collector’s pinnacle: Astral Prism BG, Crown Shower Victory, Divine Godrays, Infinite Lexicon, Titan & Prism Frame.',
  },
];

export function getShopItemById(id) {
  return SHOP_ITEMS.find((item) => item.id === id) || null;
}

export function getRarityMeta(rarity) {
  return RARITY_META[rarity] || RARITY_META.common;
}
