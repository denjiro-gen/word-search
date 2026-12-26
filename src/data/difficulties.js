/**
 * Difficulty definitions for WordHunt 3D.
 * Supports expanded configurable word counts:
 *  - Easy:   10–15 words (default 12)
 *  - Medium: 15–25 words (default 20)
 *  - Hard:   25–35 words (default 30)
 *  - Expert: 35–50 words (default 40)
 *
 * Grid size and time limits automatically scale based on chosen word count
 * and word lengths while preserving strict direction & accuracy guarantees.
 */

export const DIRECTIONS = {
  E: { dr: 0, dc: 1, name: 'horizontal', arrow: '→', label: 'Left to Right' },
  W: { dr: 0, dc: -1, name: 'horizontal-reverse', arrow: '←', label: 'Right to Left' },
  S: { dr: 1, dc: 0, name: 'vertical', arrow: '↓', label: 'Top to Bottom' },
  N: { dr: -1, dc: 0, name: 'vertical-reverse', arrow: '↑', label: 'Bottom to Top' },
  SE: { dr: 1, dc: 1, name: 'diagonal-down-right', arrow: '↘', label: 'Diagonal Down-Right' },
  NW: { dr: -1, dc: -1, name: 'diagonal-up-left', arrow: '↖', label: 'Diagonal Up-Left' },
  SW: { dr: 1, dc: -1, name: 'diagonal-down-left', arrow: '↙', label: 'Diagonal Down-Left' },
  NE: { dr: -1, dc: 1, name: 'diagonal-up-right', arrow: '↗', label: 'Diagonal Up-Right' },
};

export const ALL_DIRECTION_KEYS = ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'];

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    name: 'Easy',
    badge: 'Beginner',
    description: 'Clean forward horizontal & vertical puzzles with 10–15 words.',
    gridSize: 10,
    maxGridSize: 16,
    minWordCount: 10,
    maxWordCount: 15,
    wordCount: 12,
    minWordLength: 3,
    maxWordLength: 6,
    allowedDirections: ['E', 'S'],
    allowBackward: false,
    allowDiagonal: false,
    overlapBias: 0.15,
    distractorBias: 0.08,
    timeLimitSeconds: 420, // 7 minutes base
    secondsPerWord: 30,
    maxHints: 6,
    pointsPerWord: 100,
    completionBonus: 200,
    noHintBonus: 150,
    hintPenalty: 20,
    wrongSelectionPenalty: 5,
    streakBonusStep: 25,
    xpBase: 90,
    xpPerWord: 10,
    coinsBase: 35,
    coinsPerWord: 4,
    milesMultiplier: 1.0,
    color: '#34D399',
  },
  medium: {
    id: 'medium',
    name: 'Medium',
    badge: 'Classic',
    description: 'Diagonal & backward words across auto-sized 12–15 grids (15–25 words).',
    gridSize: 13,
    maxGridSize: 19,
    minWordCount: 15,
    maxWordCount: 25,
    wordCount: 20,
    minWordLength: 3,
    maxWordLength: 8,
    allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    allowBackward: true,
    allowDiagonal: true,
    overlapBias: 0.38,
    distractorBias: 0.25,
    timeLimitSeconds: 600, // 10 minutes base
    secondsPerWord: 32,
    maxHints: 5,
    pointsPerWord: 150,
    completionBonus: 350,
    noHintBonus: 225,
    hintPenalty: 35,
    wrongSelectionPenalty: 10,
    streakBonusStep: 40,
    xpBase: 140,
    xpPerWord: 14,
    coinsBase: 60,
    coinsPerWord: 6,
    milesMultiplier: 1.35,
    color: '#39D5C8',
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    badge: 'Skilled',
    description: 'All 8 directions & dense overlaps with 25–35 challenging words.',
    gridSize: 16,
    maxGridSize: 22,
    minWordCount: 25,
    maxWordCount: 35,
    wordCount: 30,
    minWordLength: 4,
    maxWordLength: 10,
    allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    allowBackward: true,
    allowDiagonal: true,
    overlapBias: 0.6,
    distractorBias: 0.42,
    timeLimitSeconds: 900, // 15 minutes base
    secondsPerWord: 34,
    maxHints: 4,
    pointsPerWord: 200,
    completionBonus: 550,
    noHintBonus: 350,
    hintPenalty: 50,
    wrongSelectionPenalty: 15,
    streakBonusStep: 60,
    xpBase: 210,
    xpPerWord: 18,
    coinsBase: 95,
    coinsPerWord: 8,
    milesMultiplier: 1.8,
    color: '#FFD166',
  },
  expert: {
    id: 'expert',
    name: 'Expert',
    badge: 'Master',
    description: 'Massive 35–50 word expeditions with complex intersections & distractors.',
    gridSize: 18,
    maxGridSize: 24,
    minWordCount: 35,
    maxWordCount: 50,
    wordCount: 40,
    minWordLength: 4,
    maxWordLength: 12,
    allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    allowBackward: true,
    allowDiagonal: true,
    overlapBias: 0.78,
    distractorBias: 0.58,
    timeLimitSeconds: 1500, // 25 minutes base
    secondsPerWord: 38,
    maxHints: 3,
    pointsPerWord: 300,
    completionBonus: 850,
    noHintBonus: 500,
    hintPenalty: 75,
    wrongSelectionPenalty: 25,
    streakBonusStep: 80,
    xpBase: 320,
    xpPerWord: 24,
    coinsBase: 140,
    coinsPerWord: 12,
    milesMultiplier: 2.5,
    color: '#FB7185',
  },
};

export const DIFFICULTY_LIST = ['easy', 'medium', 'hard', 'expert'].map(
  (id) => DIFFICULTIES[id]
);

export function getDifficultyConfig(difficultyId) {
  return DIFFICULTIES[difficultyId] || DIFFICULTIES.medium;
}

export function clampWordCount(difficultyId, requested) {
  const cfg = getDifficultyConfig(difficultyId);
  const num = Number(requested);
  if (!Number.isFinite(num)) return cfg.wordCount;
  return Math.max(cfg.minWordCount, Math.min(cfg.maxWordCount, Math.round(num)));
}

export function computeTimeLimitForWordCount(difficultyId, wordCount) {
  const cfg = getDifficultyConfig(difficultyId);
  const safeCount = clampWordCount(difficultyId, wordCount);
  const scaled = Math.round(safeCount * cfg.secondsPerWord);
  return Math.max(cfg.timeLimitSeconds, Math.ceil(scaled / 30) * 30);
}
