/**
 * Complete Gamification Catalog for WordHunt 3D:
 *  - Leveling titles
 *  - Miles per Score milestones (10K up to 1,000,000 miles)
 *  - Achievements across Beginner, Intermediate, Advanced, Expert, Legendary + Co-op
 *  - Reward Shop cosmetic items (avatars, board themes, backgrounds, titles)
 */

export const LEVEL_TITLES = [
  { minLevel: 1, title: 'Word Seeker', color: '#94A3B8' },
  { minLevel: 3, title: 'Letter Scout', color: '#34D399' },
  { minLevel: 5, title: 'Grid Explorer', color: '#39D5C8' },
  { minLevel: 8, title: 'Lexicon Ranger', color: '#60A5FA' },
  { minLevel: 12, title: 'Cipher Hunter', color: '#A78BFA' },
  { minLevel: 16, title: 'Puzzle Tactician', color: '#7C5CFC' },
  { minLevel: 21, title: 'Syntax Knight', color: '#F97316' },
  { minLevel: 27, title: 'Word Master', color: '#FFD166' },
  { minLevel: 34, title: 'Grand Cartographer', color: '#FB7185' },
  { minLevel: 42, title: 'Mythic Decoder', color: '#E879F9' },
  { minLevel: 50, title: 'WordHunt Legend', color: '#FDE047' },
];

/**
 * Miles milestones tied to cumulative player score (1 score point ≈ 10 miles,
 * scaled by difficulty multiplier so high-difficulty & 50-word puzzles feel rewarding).
 */
export const MILES_MILESTONES = [
  { id: 'miles-10k', target: 10000, label: '10K Miles', title: 'Local Explorer', icon: 'Compass', color: '#34D399', xpReward: 150, coinReward: 120 },
  { id: 'miles-20k', target: 20000, label: '20K Miles', title: 'City Sprinter', icon: 'Navigation', color: '#39D5C8', xpReward: 220, coinReward: 180 },
  { id: 'miles-50k', target: 50000, label: '50K Miles', title: 'Horizon Chaser', icon: 'Plane', color: '#60A5FA', xpReward: 350, coinReward: 260 },
  { id: 'miles-100k', target: 100000, label: '100K Miles', title: 'Continental Ace', icon: 'Globe2', color: '#7C5CFC', xpReward: 500, coinReward: 400 },
  { id: 'miles-250k', target: 250000, label: '250K Miles', title: 'Cloud Voyager', icon: 'Rocket', color: '#A78BFA', xpReward: 750, coinReward: 600 },
  { id: 'miles-500k', target: 500000, label: '500K Miles', title: 'Orbital Pioneer', icon: 'Orbit', color: '#FFD166', xpReward: 1100, coinReward: 900 },
  { id: 'miles-750k', target: 750000, label: '750K Miles', title: 'Starlight Nomad', icon: 'Sparkles', color: '#FB7185', xpReward: 1500, coinReward: 1200 },
  { id: 'miles-1m', target: 1000000, label: '1M Miles', title: 'Million-Mile Legend', icon: 'Crown', color: '#FDE047', xpReward: 2500, coinReward: 2500 },
];

export const ACHIEVEMENT_TIERS = {
  beginner: { label: 'Beginner', color: '#34D399' },
  intermediate: { label: 'Intermediate', color: '#39D5C8' },
  advanced: { label: 'Advanced', color: '#7C5CFC' },
  expert: { label: 'Expert', color: '#FFD166' },
  legendary: { label: 'Legendary', color: '#FB7185' },
};

export const ACHIEVEMENTS_CATALOG = [
  // BEGINNER
  { id: 'first-puzzle', title: 'First Discovery', description: 'Complete your first word search puzzle.', tier: 'beginner', category: 'solo', icon: 'Sparkles', metric: 'gamesCompleted', target: 1, xpReward: 80, coinReward: 40 },
  { id: 'word-starter', title: 'Word Starter', description: 'Discover 25 hidden words across any mode.', tier: 'beginner', category: 'general', icon: 'Search', metric: 'totalWordsFound', target: 25, xpReward: 100, coinReward: 50 },
  { id: 'easy-explorer', title: 'Full Easy Sweep', description: 'Complete 3 Easy puzzles (10–15 words each).', tier: 'beginner', category: 'solo', icon: 'Compass', metric: 'easyCompleted', target: 3, xpReward: 120, coinReward: 60 },
  { id: 'streak-3', title: 'Daily Spark', description: 'Play 3 consecutive calendar days.', tier: 'beginner', category: 'streak', icon: 'Flame', metric: 'bestDailyStreak', target: 3, xpReward: 140, coinReward: 75 },
  { id: 'coop-first', title: 'Better Together', description: 'Complete your first 2-player cooperative puzzle.', tier: 'beginner', category: 'coop', icon: 'HeartHandshake', metric: 'coopCompleted', target: 1, xpReward: 150, coinReward: 85 },

  // INTERMEDIATE
  { id: 'word-finder-150', title: 'Word Finder', description: 'Find 150 total hidden words.', tier: 'intermediate', category: 'general', icon: 'Target', metric: 'totalWordsFound', target: 150, xpReward: 200, coinReward: 110 },
  { id: 'sharp-mind', title: 'No Hints Needed', description: 'Complete a puzzle without using a single hint.', tier: 'intermediate', category: 'solo', icon: 'Brain', metric: 'noHintWins', target: 1, xpReward: 180, coinReward: 100 },
  { id: 'medium-master', title: 'Classic Strategist', description: 'Complete 5 Medium puzzles.', tier: 'intermediate', category: 'solo', icon: 'Layers', metric: 'mediumCompleted', target: 5, xpReward: 240, coinReward: 130 },
  { id: 'coop-words-50', title: 'Shared Vision', description: 'Help discover 50 words together in Co-op mode.', tier: 'intermediate', category: 'coop', icon: 'Users', metric: 'coopWordsFound', target: 50, xpReward: 240, coinReward: 140 },
  { id: 'miles-10k-ach', title: 'First 10K Miles', description: 'Travel 10,000 score miles in WordHunt 3D.', tier: 'intermediate', category: 'miles', icon: 'Navigation', metric: 'totalMiles', target: 10000, xpReward: 220, coinReward: 125 },
  { id: 'streak-7', title: 'Weekly Flame', description: 'Maintain a 7-day daily play streak.', tier: 'intermediate', category: 'streak', icon: 'Flame', metric: 'bestDailyStreak', target: 7, xpReward: 300, coinReward: 175 },

  // ADVANCED
  { id: 'puzzle-vet-20', title: 'Puzzle Veteran', description: 'Complete 20 total puzzles.', tier: 'advanced', category: 'general', icon: 'Award', metric: 'gamesCompleted', target: 20, xpReward: 350, coinReward: 220 },
  { id: 'word-hunter-500', title: 'Lexicon Hunter', description: 'Uncover 500 hidden words.', tier: 'advanced', category: 'general', icon: 'BookOpen', metric: 'totalWordsFound', target: 500, xpReward: 420, coinReward: 260 },
  { id: 'hard-conqueror', title: 'Grid Tactician', description: 'Finish 5 Hard puzzles (25–35 words).', tier: 'advanced', category: 'solo', icon: 'Shield', metric: 'hardCompleted', target: 5, xpReward: 450, coinReward: 280 },
  { id: 'coop-team-5', title: 'Dream Team', description: 'Complete 5 cooperative puzzles with partners.', tier: 'advanced', category: 'coop', icon: 'HeartHandshake', metric: 'coopCompleted', target: 5, xpReward: 400, coinReward: 250 },
  { id: 'coop-chat-20', title: 'Great Communicator', description: 'Send 20 encouraging messages in Co-op chat.', tier: 'advanced', category: 'coop', icon: 'MessageCircle', metric: 'coopChatsSent', target: 20, xpReward: 260, coinReward: 160 },
  { id: 'big-board', title: 'Mega Grid Finisher', description: 'Complete a puzzle with 35 or more words.', tier: 'advanced', category: 'solo', icon: 'Grid3x3', metric: 'maxWordsSingleGame', target: 35, xpReward: 380, coinReward: 240 },

  // EXPERT
  { id: 'expert-clear', title: 'Expert Conqueror', description: 'Master 3 Expert puzzles (35–50 words).', tier: 'expert', category: 'solo', icon: 'Crown', metric: 'expertCompleted', target: 3, xpReward: 650, coinReward: 400 },
  { id: 'fifty-club', title: 'The 50-Word Club', description: 'Finish a massive 50-word Expert puzzle.', tier: 'expert', category: 'solo', icon: 'Zap', metric: 'maxWordsSingleGame', target: 50, xpReward: 700, coinReward: 450 },
  { id: 'coop-no-hint', title: 'Telepathic Duo', description: 'Finish a Co-op puzzle using zero team hints.', tier: 'expert', category: 'coop', icon: 'Sparkles', metric: 'coopNoHintWins', target: 1, xpReward: 550, coinReward: 350 },
  { id: 'miles-100k-ach', title: '100K Mile Voyager', description: 'Reach 100,000 cumulative miles.', tier: 'expert', category: 'miles', icon: 'Globe2', metric: 'totalMiles', target: 100000, xpReward: 700, coinReward: 450 },
  { id: 'streak-14', title: 'Unstoppable Habit', description: 'Keep your daily streak alive for 14 days.', tier: 'expert', category: 'streak', icon: 'Flame', metric: 'bestDailyStreak', target: 14, xpReward: 750, coinReward: 480 },

  // LEGENDARY
  { id: 'word-legend-2000', title: 'Grand Lexicon', description: 'Discover 2,000 total hidden words.', tier: 'legendary', category: 'general', icon: 'Trophy', metric: 'totalWordsFound', target: 2000, xpReward: 1200, coinReward: 850 },
  { id: 'coop-legend-20', title: 'Soulmate Solvers', description: 'Complete 20 Cooperative puzzles together.', tier: 'legendary', category: 'coop', icon: 'Crown', metric: 'coopCompleted', target: 20, xpReward: 1100, coinReward: 800 },
  { id: 'miles-1m-ach', title: 'Million-Mile Legend', description: 'Reach 1,000,000 total score miles!', tier: 'legendary', category: 'miles', icon: 'Rocket', metric: 'totalMiles', target: 1000000, xpReward: 2500, coinReward: 2000 },
  { id: 'streak-30', title: 'Month of Mastery', description: 'Maintain a 30-day consecutive play streak.', tier: 'legendary', category: 'streak', icon: 'Star', metric: 'bestDailyStreak', target: 30, xpReward: 1500, coinReward: 1000 },
];

export const SHOP_ITEMS = [
  // AVATARS
  { id: 'avatar-default', type: 'avatar', name: 'Explorer Badge', emoji: '🧭', price: 0, description: 'Classic WordHunt 3D starter avatar.', color: '#7C5CFC' },
  { id: 'avatar-fox', type: 'avatar', name: 'Clever Fox', emoji: '🦊', price: 120, description: 'Sharp eyes for sneaky diagonals.', color: '#F97316' },
  { id: 'avatar-owl', type: 'avatar', name: 'Night Owl', emoji: '🦉', price: 180, description: 'Wisdom for late-night word hunts.', color: '#60A5FA' },
  { id: 'avatar-dragon', type: 'avatar', name: 'Lexicon Dragon', emoji: '🐉', price: 420, description: 'Fierce protector of hidden letters.', color: '#34D399' },
  { id: 'avatar-astronaut', type: 'avatar', name: 'Star Voyager', emoji: '🧑‍🚀', price: 550, description: 'Exploring 1M miles across the grid.', color: '#39D5C8' },
  { id: 'avatar-crown', type: 'avatar', name: 'Royal Monarch', emoji: '👑', price: 900, description: 'Reserved for true puzzle royalty.', color: '#FFD166' },

  // BOARD THEMES (apply accent / tile styling to the word search grid)
  { id: 'theme-midnight', type: 'theme', name: 'Midnight Violet', price: 0, description: 'Default crisp dark-slate WordHunt look.', preview: ['#0B1020', '#7C5CFC', '#39D5C8'] },
  { id: 'theme-emerald', type: 'theme', name: 'Emerald Forest', price: 220, description: 'Calm botanical emerald & mint tiles.', preview: ['#071915', '#34D399', '#2DD4BF'] },
  { id: 'theme-amber', type: 'theme', name: 'Solar Gold', price: 320, description: 'Warm amber glow with crisp obsidian contrast.', preview: ['#18120A', '#FFD166', '#F97316'] },
  { id: 'theme-cyber', type: 'theme', name: 'Neon Cyber', price: 480, description: 'High-contrast cyan & magenta arcade vibe.', preview: ['#090B1A', '#22D3EE', '#E879F9'] },
  { id: 'theme-crimson', type: 'theme', name: 'Royal Sunset', price: 650, description: 'Rich rose & gold championship palette.', preview: ['#1A0C16', '#FB7185', '#FFD166'] },

  // APP BACKGROUNDS
  { id: 'bg-default', type: 'background', name: 'Deep Nebula', price: 0, description: 'Subtle violet & teal radial nebula.', css: 'radial-gradient(ellipse 80% 50% at 15% -10%, rgba(124, 92, 252, 0.14), transparent 60%), radial-gradient(ellipse 65% 45% at 88% 8%, rgba(57, 213, 200, 0.1), transparent 55%), #0B1020' },
  { id: 'bg-aurora', type: 'background', name: 'Northern Aurora', price: 280, description: 'Emerald & aqua shimmer across the sky.', css: 'radial-gradient(ellipse 75% 50% at 20% 0%, rgba(52, 211, 153, 0.16), transparent 60%), radial-gradient(ellipse 70% 55% at 80% 20%, rgba(56, 189, 248, 0.14), transparent 55%), #07131A' },
  { id: 'bg-sunset', type: 'background', name: 'Twilight Horizon', price: 380, description: 'Rose, violet, and dusk amber atmosphere.', css: 'radial-gradient(ellipse 80% 50% at 15% 0%, rgba(251, 113, 133, 0.14), transparent 60%), radial-gradient(ellipse 70% 50% at 85% 5%, rgba(255, 209, 102, 0.11), transparent 55%), #120B1C' },
  { id: 'bg-cosmos', type: 'background', name: 'Midnight Cosmos', price: 600, description: 'Deep indigo stardust for focused play.', css: 'radial-gradient(ellipse 85% 55% at 50% -15%, rgba(167, 139, 250, 0.18), transparent 62%), radial-gradient(ellipse 50% 40% at 10% 85%, rgba(57, 213, 200, 0.1), transparent 55%), #050713' },

  // COSMETIC TITLES
  { id: 'title-default', type: 'title', name: 'Auto (By Level)', price: 0, description: 'Displays your highest earned level title.' },
  { id: 'title-eagle', type: 'title', name: 'Eagle Eye', price: 200, description: 'Equip the sharp-sighted "Eagle Eye" badge.' },
  { id: 'title-team', type: 'title', name: 'Co-op Captain', price: 300, description: 'Celebrate teamwork with "Co-op Captain".' },
  { id: 'title-architect', type: 'title', name: 'Grid Architect', price: 450, description: 'Show off your love for huge puzzles.' },
  { id: 'title-legend', type: 'title', name: 'Million-Mile Icon', price: 1200, description: 'Prestigious golden title for elite hunters.' },
];

export const DEFAULT_OWNED_ITEMS = [
  'avatar-default',
  'theme-midnight',
  'bg-default',
  'title-default',
];

export function getShopItemById(id) {
  return SHOP_ITEMS.find((item) => item.id === id) || null;
}

export function getTitleForLevel(level) {
  let matched = LEVEL_TITLES[0];
  for (const t of LEVEL_TITLES) {
    if (level >= t.minLevel) matched = t;
  }
  return matched;
}
