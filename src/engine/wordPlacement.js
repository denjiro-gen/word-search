import { DIRECTIONS } from '../data/difficulties.js';

/**
 * Shuffle an array using Fisher-Yates without mutating the original.
 */
export function shuffle(array, rng = Math.random) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Create an empty square grid filled with null cells.
 */
export function createEmptyGrid(size) {
  return Array.from({ length: size }, () => Array(size).fill(null));
}

/**
 * Clone a 2D grid matrix.
 */
export function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

/**
 * Check if a coordinate lies strictly inside the grid.
 */
export function isInBounds(row, col, size) {
  return row >= 0 && row < size && col >= 0 && col < size;
}

/**
 * Compute all coordinates for a word placed from (startRow, startCol) in direction dirKey.
 */
export function computeWordCells(startRow, startCol, dirKey, length) {
  const dir = DIRECTIONS[dirKey];
  if (!dir) return null;
  const cells = [];
  for (let i = 0; i < length; i++) {
    cells.push({
      row: startRow + dir.dr * i,
      col: startCol + dir.dc * i,
    });
  }
  return cells;
}

/**
 * Check whether a word can be legally placed at (startRow, startCol, dirKey).
 * Returns { valid: boolean, overlaps: number, cells: Array<{row, col}> }.
 */
export function canPlaceWord(grid, word, startRow, startCol, dirKey) {
  const size = grid.length;
  const dir = DIRECTIONS[dirKey];
  if (!dir || !word || word.length === 0) {
    return { valid: false, overlaps: 0, cells: [] };
  }

  const endRow = startRow + dir.dr * (word.length - 1);
  const endCol = startCol + dir.dc * (word.length - 1);

  if (!isInBounds(startRow, startCol, size) || !isInBounds(endRow, endCol, size)) {
    return { valid: false, overlaps: 0, cells: [] };
  }

  let overlaps = 0;
  const cells = [];

  for (let i = 0; i < word.length; i++) {
    const r = startRow + dir.dr * i;
    const c = startCol + dir.dc * i;
    const existing = grid[r][c];
    if (existing !== null && existing !== word[i]) {
      return { valid: false, overlaps: 0, cells: [] };
    }
    if (existing === word[i]) {
      overlaps += 1;
    }
    cells.push({ row: r, col: c });
  }

  return { valid: true, overlaps, cells };
}

/**
 * Write a word onto the grid and return the cells written along with
 * undo metadata so backtracking can revert only newly written letters.
 */
export function applyWordToGrid(grid, word, cells) {
  const written = [];
  for (let i = 0; i < word.length; i++) {
    const { row, col } = cells[i];
    if (grid[row][col] === null) {
      grid[row][col] = word[i];
      written.push({ row, col });
    }
  }
  return written;
}

/**
 * Revert previously written cells back to null.
 */
export function revertCells(grid, written) {
  for (const { row, col } of written) {
    grid[row][col] = null;
  }
}

/**
 * Build candidate placements for a word, optionally favoring overlaps
 * according to overlapBias (0 = uniform random, 1 = strong overlap preference).
 */
export function getCandidatesForWord(grid, word, allowedDirections, overlapBias = 0.3, rng = Math.random) {
  const size = grid.length;
  const candidates = [];

  for (const dirKey of allowedDirections) {
    const dir = DIRECTIONS[dirKey];
    if (!dir) continue;

    // Precompute valid start ranges to avoid unnecessary out-of-bounds checks
    const minRow = dir.dr < 0 ? word.length - 1 : 0;
    const maxRow = dir.dr > 0 ? size - word.length : size - 1;
    const minCol = dir.dc < 0 ? word.length - 1 : 0;
    const maxCol = dir.dc > 0 ? size - word.length : size - 1;

    if (minRow > maxRow || minCol > maxCol) continue;

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const check = canPlaceWord(grid, word, r, c, dirKey);
        if (check.valid) {
          // Score candidate: higher overlapBias boosts intersecting words
          const overlapScore = check.overlaps * (overlapBias * 3);
          const directionJitter = rng() * 1.5;
          candidates.push({
            startRow: r,
            startCol: c,
            endRow: check.cells[check.cells.length - 1].row,
            endCol: check.cells[check.cells.length - 1].col,
            direction: dirKey,
            overlaps: check.overlaps,
            cells: check.cells,
            priority: overlapScore + directionJitter,
          });
        }
      }
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates;
}

/**
 * Place all words onto the grid using backtracking with bounded search steps.
 * Words should be sorted longest-first for best packing success.
 */
export function placeWordsWithBacktracking(
  size,
  wordEntries,
  allowedDirections,
  overlapBias = 0.3,
  rng = Math.random,
  maxSteps = 4000,
  branchLimit = 18
) {
  const grid = createEmptyGrid(size);
  const placements = [];
  let steps = 0;

  // Sort longest first (deterministic tie-break via shuffle first)
  const sorted = shuffle(wordEntries, rng).sort(
    (a, b) => b.word.length - a.word.length
  );

  function backtrack(index) {
    if (index === sorted.length) return true;
    if (steps >= maxSteps) return false;

    const entry = sorted[index];
    const candidates = getCandidatesForWord(
      grid,
      entry.word,
      allowedDirections,
      overlapBias,
      rng
    );

    const limit = Math.min(candidates.length, branchLimit);
    for (let i = 0; i < limit; i++) {
      steps += 1;
      if (steps >= maxSteps) return false;

      const cand = candidates[i];
      const written = applyWordToGrid(grid, entry.word, cand.cells);
      placements.push({
        id: `${entry.word}-${index}`,
        word: entry.word,
        display: entry.display,
        start: { row: cand.startRow, col: cand.startCol },
        end: { row: cand.endRow, col: cand.endCol },
        direction: cand.direction,
        overlaps: cand.overlaps,
        cells: cand.cells,
      });

      if (backtrack(index + 1)) {
        return true;
      }

      placements.pop();
      revertCells(grid, written);
    }

    return false;
  }

  const success = backtrack(0);
  if (!success) {
    return null;
  }

  return { grid, placements };
}
