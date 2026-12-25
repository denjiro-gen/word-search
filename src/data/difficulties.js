/**
 * Difficulty definitions for WordHunt 3D.
 * Each level directly drives grid dimensions, word count, allowed placement
 * directions, word length bounds, overlap/distractor tuning, time limit,
 * hint budget, and scoring parameters.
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
    description: 'Clean 8×8 grid with forward horizontal and vertical words.',
    gridSize: 8,
    maxGridSize: 10,
    wordCount: 5,
    minWordLength: 3,
    maxWordLength: 5,
    allowedDirections: ['E', 'S'],
    allowBackward: false,
    allowDiagonal: false,
    overlapBias: 0.1,
    distractorBias: 0.05,
    timeLimitSeconds: 300, // 5 minutes
    maxHints: 5,
    pointsPerWord: 100,
    completionBonus: 150,
    noHintBonus: 100,
    hintPenalty: 20,
    wrongSelectionPenalty: 5,
    streakBonusStep: 25,
    color: '#34D399',
  },
  medium: {
    id: 'medium',
    name: 'Medium',
    badge: 'Classic',
    description: '10×10 grid adding diagonal and backward placements.',
    gridSize: 10,
    maxGridSize: 12,
    wordCount: 8,
    minWordLength: 3,
    maxWordLength: 7,
    allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    allowBackward: true,
    allowDiagonal: true,
    overlapBias: 0.35,
    distractorBias: 0.25,
    timeLimitSeconds: 420, // 7 minutes
    maxHints: 3,
    pointsPerWord: 150,
    completionBonus: 250,
    noHintBonus: 150,
    hintPenalty: 35,
    wrongSelectionPenalty: 10,
    streakBonusStep: 40,
    color: '#39D5C8',
  },
  hard: {
    id: 'hard',
    name: 'Hard',
    badge: 'Skilled',
    description: '12×12 grid with all 8 directions and denser intersections.',
    gridSize: 12,
    maxGridSize: 14,
    wordCount: 12,
    minWordLength: 4,
    maxWordLength: 9,
    allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    allowBackward: true,
    allowDiagonal: true,
    overlapBias: 0.65,
    distractorBias: 0.45,
    timeLimitSeconds: 600, // 10 minutes
    maxHints: 2,
    pointsPerWord: 200,
    completionBonus: 400,
    noHintBonus: 250,
    hintPenalty: 50,
    wrongSelectionPenalty: 15,
    streakBonusStep: 60,
    color: '#FFD166',
  },
  expert: {
    id: 'expert',
    name: 'Expert',
    badge: 'Master',
    description: '15×15 dense grid with long overlapping words and distractors.',
    gridSize: 15,
    maxGridSize: 16,
    wordCount: 15,
    minWordLength: 5,
    maxWordLength: 12,
    allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    allowBackward: true,
    allowDiagonal: true,
    overlapBias: 0.85,
    distractorBias: 0.65,
    timeLimitSeconds: 900, // 15 minutes
    maxHints: 1,
    pointsPerWord: 300,
    completionBonus: 600,
    noHintBonus: 350,
    hintPenalty: 75,
    wrongSelectionPenalty: 25,
    streakBonusStep: 80,
    color: '#FB7185',
  },
};

export const DIFFICULTY_LIST = ['easy', 'medium', 'hard', 'expert'].map(
  (id) => DIFFICULTIES[id]
);

export function getDifficultyConfig(difficultyId) {
  return DIFFICULTIES[difficultyId] || DIFFICULTIES.medium;
}
