import { getDifficultyConfig } from '../data/difficulties.js';
import { CATEGORIES, getCategoryById } from '../data/categories.js';
import { getEligibleWords } from '../data/words.js';
import {
  placeWordsWithBacktracking,
  placeWordsWithFastMultiPass,
  shuffle,
} from './wordPlacement.js';
import { verifyPuzzle } from './wordValidation.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Weighted filler pool mixed with target-word distractor letters
 * so higher difficulties feel genuinely challenging.
 */
function buildFillerPool(wordEntries, distractorBias = 0.25) {
  const letters = [];
  for (const ch of ALPHABET) {
    letters.push(ch);
  }
  if (distractorBias > 0) {
    const wordLetters = wordEntries.flatMap((entry) => entry.word.split(''));
    const extraCopies = Math.round(wordLetters.length * distractorBias);
    if (wordLetters.length > 0) {
      for (let i = 0; i < extraCopies; i++) {
        letters.push(wordLetters[i % wordLetters.length]);
      }
    }
  }
  return letters;
}

/**
 * Fill empty (null) cells in the grid with random letters from the filler pool.
 */
function fillEmptyCells(grid, fillerPool, rng = Math.random) {
  const size = grid.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === null) {
        const idx = Math.floor(rng() * fillerPool.length);
        grid[r][c] = fillerPool[idx];
      }
    }
  }
  return grid;
}

/**
 * Automatically calculate the ideal starting grid dimension based on
 * difficulty rules, requested word count, and longest word length.
 */
export function computeAutoGridSize(diffConfig, wordEntries, targetWordCount) {
  const totalLetters = wordEntries.reduce((sum, e) => sum + e.word.length, 0);
  const longestWord = wordEntries.reduce((max, e) => Math.max(max, e.word.length), 0);

  // Target comfortable packing density (looser for 2-direction Easy puzzles)
  const densityFactor = diffConfig.allowDiagonal ? 0.56 : 0.42;
  const areaEstimate = Math.ceil(Math.sqrt(totalLetters / densityFactor));
  const countFloor =
    targetWordCount >= 45
      ? 19
      : targetWordCount >= 35
      ? 17
      : targetWordCount >= 25
      ? 15
      : targetWordCount >= 18
      ? 13
      : 10;

  return Math.max(diffConfig.gridSize, countFloor, longestWord + 1, areaEstimate);
}

/**
 * Select a clean, duplicate-free set of words from the category matching difficulty rules.
 * If a single category has fewer strict-length words than requested (e.g., 50-word Expert),
 * it safely widens the length range within the same category first, and only blends
 * related general words if absolutely needed to guarantee zero missing words.
 */
export function pickWordSet(categoryId, difficultyConfig, gridSize, targetCount, rng = Math.random) {
  const desiredCount = targetCount || difficultyConfig.wordCount;
  const maxAllowedLen = Math.min(difficultyConfig.maxWordLength, gridSize);
  let pool = getEligibleWords(categoryId, difficultyConfig.minWordLength, maxAllowedLen);
  const seen = new Set(pool.map((w) => w.word));

  // First widen length bounds inside the same category
  if (pool.length < desiredCount) {
    const broader = getEligibleWords(categoryId, 3, gridSize);
    for (const w of broader) {
      if (!seen.has(w.word)) {
        seen.add(w.word);
        pool.push(w);
      }
    }
  }

  // Fallback blend from general knowledge if still short
  if (pool.length < desiredCount) {
    const generalPool = getEligibleWords('general', 3, Math.min(12, gridSize));
    for (const w of generalPool) {
      if (!seen.has(w.word)) {
        seen.add(w.word);
        pool.push(w);
      }
    }
  }

  const shuffled = shuffle(pool, rng);
  return shuffled.slice(0, desiredCount);
}

/**
 * Generate a complete, independently verified WordHunt 3D puzzle.
 *
 * Options:
 *  - difficulty: 'easy' | 'medium' | 'hard' | 'expert'
 *  - category: category id or 'random'
 *  - wordCount: optional target word count (clamped to difficulty range)
 *  - rng: optional pseudo-random generator () => [0, 1)
 *  - maxRetries: retries per grid size before expanding
 */
export function generateWordSearch({
  difficulty = 'medium',
  category = 'animals',
  wordCount = null,
  rng = Math.random,
  maxRetries = 6,
} = {}) {
  const diffConfig = getDifficultyConfig(difficulty);
  const targetCount = wordCount
    ? Math.max(
        diffConfig.minWordCount,
        Math.min(diffConfig.maxWordCount, Math.round(wordCount))
      )
    : diffConfig.wordCount;

  const resolvedCategoryId =
    category === 'random'
      ? CATEGORIES[Math.floor(rng() * CATEGORIES.length)].id
      : getCategoryById(category).id;

  const allowedDirections = diffConfig.allowedDirections.slice();
  const sampleWords = pickWordSet(
    resolvedCategoryId,
    diffConfig,
    Math.max(diffConfig.maxGridSize, 18),
    targetCount,
    rng
  );
  const minGrid = computeAutoGridSize(diffConfig, sampleWords, targetCount);
  const maxGrid = Math.max(minGrid + 2, diffConfig.maxGridSize || 24);
  const timeLimitSeconds = Math.max(
    diffConfig.timeLimitSeconds,
    Math.ceil((targetCount * (diffConfig.secondsPerWord || 30)) / 30) * 30
  );

  for (let gridSize = minGrid; gridSize <= maxGrid; gridSize++) {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const wordEntries = pickWordSet(
        resolvedCategoryId,
        diffConfig,
        gridSize,
        targetCount,
        rng
      );

      // Use fast multi-pass greedy solver for large word counts (20–50 words)
      // and classic backtracking for smaller puzzles.
      const placementResult =
        wordEntries.length > 18
          ? placeWordsWithFastMultiPass(
              gridSize,
              wordEntries,
              allowedDirections,
              diffConfig.overlapBias,
              rng,
              24
            )
          : placeWordsWithBacktracking(
              gridSize,
              wordEntries,
              allowedDirections,
              diffConfig.overlapBias,
              rng,
              6000,
              20
            ) ||
            placeWordsWithFastMultiPass(
              gridSize,
              wordEntries,
              allowedDirections,
              diffConfig.overlapBias,
              rng,
              18
            );

      if (!placementResult || placementResult.placements.length !== wordEntries.length) {
        continue;
      }

      const fillerPool = buildFillerPool(wordEntries, diffConfig.distractorBias);
      const grid = fillEmptyCells(placementResult.grid, fillerPool, rng);

      // Sort target words alphabetically for a clean player-facing word list
      const words = placementResult.placements
        .slice()
        .sort((a, b) => a.display.localeCompare(b.display));

      const puzzle = {
        id: `${diffConfig.id}-${resolvedCategoryId}-${Date.now()}-${Math.floor(rng() * 1e6)}`,
        difficulty: diffConfig.id,
        category: resolvedCategoryId,
        gridSize,
        wordCount: words.length,
        grid,
        words,
        allowedDirections,
        allowBackward: diffConfig.allowBackward,
        allowDiagonal: diffConfig.allowDiagonal,
        timeLimitSeconds,
        maxHints: diffConfig.maxHints,
        createdAt: new Date().toISOString(),
      };

      const verification = verifyPuzzle(puzzle);
      if (verification.valid) {
        return puzzle;
      }
    }
  }

  throw new Error(
    `Failed to generate a valid ${diffConfig.name} puzzle (${targetCount} words) for category "${resolvedCategoryId}".`
  );
}
