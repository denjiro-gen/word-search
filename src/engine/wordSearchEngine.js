import { getDifficultyConfig } from '../data/difficulties.js';
import { CATEGORIES, getCategoryById } from '../data/categories.js';
import { getEligibleWords } from '../data/words.js';
import { placeWordsWithBacktracking, shuffle } from './wordPlacement.js';
import { verifyPuzzle } from './wordValidation.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Weighted English-friendly filler pool mixed with target-word distractor letters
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
 * Select a clean, duplicate-free set of words from the category matching difficulty rules.
 * Ensures no word is longer than the grid size.
 */
export function pickWordSet(categoryId, difficultyConfig, gridSize, rng = Math.random) {
  const maxAllowedLen = Math.min(difficultyConfig.maxWordLength, gridSize);
  let pool = getEligibleWords(categoryId, difficultyConfig.minWordLength, maxAllowedLen);

  // Fallback only if a category ever lacks enough words in the strict range
  if (pool.length < difficultyConfig.wordCount) {
    const broader = getEligibleWords(categoryId, 3, gridSize);
    const seen = new Set(pool.map((w) => w.word));
    for (const w of broader) {
      if (!seen.has(w.word)) {
        seen.add(w.word);
        pool.push(w);
      }
    }
  }

  const shuffled = shuffle(pool, rng);
  return shuffled.slice(0, difficultyConfig.wordCount);
}

/**
 * Generate a complete, independently verified WordHunt 3D puzzle.
 *
 * Options:
 *  - difficulty: 'easy' | 'medium' | 'hard' | 'expert'
 *  - category: category id or 'random'
 *  - rng: optional pseudo-random generator () => [0, 1)
 *  - maxRetries: retries per grid size before expanding (default 6)
 */
export function generateWordSearch({
  difficulty = 'medium',
  category = 'animals',
  rng = Math.random,
  maxRetries = 6,
} = {}) {
  const diffConfig = getDifficultyConfig(difficulty);
  const resolvedCategoryId =
    category === 'random'
      ? CATEGORIES[Math.floor(rng() * CATEGORIES.length)].id
      : getCategoryById(category).id;

  const allowedDirections = diffConfig.allowedDirections.slice();
  const minGrid = diffConfig.gridSize;
  const maxGrid = Math.max(minGrid, diffConfig.maxGridSize || minGrid + 2);

  for (let gridSize = minGrid; gridSize <= maxGrid; gridSize++) {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const wordEntries = pickWordSet(resolvedCategoryId, diffConfig, gridSize, rng);

      const placementResult = placeWordsWithBacktracking(
        gridSize,
        wordEntries,
        allowedDirections,
        diffConfig.overlapBias,
        rng
      );

      if (!placementResult) continue;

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
        grid,
        words,
        allowedDirections,
        allowBackward: diffConfig.allowBackward,
        allowDiagonal: diffConfig.allowDiagonal,
        timeLimitSeconds: diffConfig.timeLimitSeconds,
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
    `Failed to generate a valid ${diffConfig.name} puzzle for category "${resolvedCategoryId}".`
  );
}
