import { DIRECTIONS } from '../data/difficulties.js';
import { isInBounds } from './wordPlacement.js';

/**
 * Independently scan the grid to locate all exact occurrences of `word`
 * along the given allowed direction keys.
 */
export function findWordInGrid(grid, word, allowedDirections) {
  const size = grid.length;
  const matches = [];
  if (!word || !size) return matches;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] !== word[0]) continue;
      for (const dirKey of allowedDirections) {
        const dir = DIRECTIONS[dirKey];
        if (!dir) continue;
        const endRow = r + dir.dr * (word.length - 1);
        const endCol = c + dir.dc * (word.length - 1);
        if (!isInBounds(endRow, endCol, size)) continue;

        let matched = true;
        const cells = [];
        for (let i = 0; i < word.length; i++) {
          const nr = r + dir.dr * i;
          const nc = c + dir.dc * i;
          if (grid[nr][nc] !== word[i]) {
            matched = false;
            break;
          }
          cells.push({ row: nr, col: nc });
        }
        if (matched) {
          matches.push({
            word,
            direction: dirKey,
            start: { row: r, col: c },
            end: { row: endRow, col: endCol },
            cells,
          });
        }
      }
    }
  }

  return matches;
}

/**
 * Independent verification function for a generated puzzle.
 * Ensures:
 *  - Grid is non-empty and square, containing only single uppercase A-Z characters.
 *  - No duplicate target words exist.
 *  - Every target word has valid recorded placement coordinates inside the grid.
 *  - Every recorded placement follows an allowed direction.
 *  - Every letter along the placement matches the target word.
 *  - An independent grid scan confirms the word actually exists in the grid.
 */
export function verifyPuzzle(puzzle) {
  const errors = [];

  if (!puzzle || !Array.isArray(puzzle.grid) || puzzle.grid.length === 0) {
    return { valid: false, errors: ['Grid is empty or missing.'] };
  }

  const size = puzzle.grid.length;
  for (let r = 0; r < size; r++) {
    if (!Array.isArray(puzzle.grid[r]) || puzzle.grid[r].length !== size) {
      errors.push(`Row ${r} does not match expected square length ${size}.`);
      continue;
    }
    for (let c = 0; c < size; c++) {
      const ch = puzzle.grid[r][c];
      if (typeof ch !== 'string' || !/^[A-Z]$/.test(ch)) {
        errors.push(`Invalid letter "${ch}" at (${r}, ${c}).`);
      }
    }
  }

  const allowedDirections = puzzle.allowedDirections || Object.keys(DIRECTIONS);
  const words = puzzle.words || [];
  if (words.length === 0) {
    errors.push('Puzzle contains no target words.');
  }

  const seenWords = new Set();
  for (const item of words) {
    const { word, direction, cells, start, end } = item;

    if (!word || typeof word !== 'string' || !/^[A-Z]+$/.test(word)) {
      errors.push(`Invalid target word "${word}".`);
      continue;
    }

    if (seenWords.has(word)) {
      errors.push(`Duplicate target word "${word}".`);
      continue;
    }
    seenWords.add(word);

    if (word.length > size) {
      errors.push(`Word "${word}" is longer than grid size ${size}.`);
      continue;
    }

    if (!allowedDirections.includes(direction)) {
      errors.push(`Word "${word}" uses disallowed direction "${direction}".`);
      continue;
    }

    const dir = DIRECTIONS[direction];
    if (!dir) {
      errors.push(`Unknown direction "${direction}" for word "${word}".`);
      continue;
    }

    if (!Array.isArray(cells) || cells.length !== word.length) {
      errors.push(`Word "${word}" has invalid cells length.`);
      continue;
    }

    // Verify start/end match cells endpoints
    if (
      !start ||
      !end ||
      start.row !== cells[0].row ||
      start.col !== cells[0].col ||
      end.row !== cells[cells.length - 1].row ||
      end.col !== cells[cells.length - 1].col
    ) {
      errors.push(`Word "${word}" start/end metadata mismatches cell list.`);
    }

    // Verify every cell is in bounds, follows direction delta, and matches letter
    for (let i = 0; i < word.length; i++) {
      const { row, col } = cells[i];
      if (!isInBounds(row, col, size)) {
        errors.push(`Word "${word}" cell (${row}, ${col}) is out of bounds.`);
        break;
      }
      const expectedRow = cells[0].row + dir.dr * i;
      const expectedCol = cells[0].col + dir.dc * i;
      if (row !== expectedRow || col !== expectedCol) {
        errors.push(`Word "${word}" cell ${i} does not follow direction ${direction}.`);
        break;
      }
      if (puzzle.grid[row][col] !== word[i]) {
        errors.push(
          `Word "${word}" letter mismatch at (${row}, ${col}): expected "${word[i]}", found "${puzzle.grid[row][col]}".`
        );
        break;
      }
    }

    // Independent grid scan
    const foundMatches = findWordInGrid(puzzle.grid, word, allowedDirections);
    if (foundMatches.length === 0) {
      errors.push(`Independent scan failed to find "${word}" in the grid.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    wordCount: words.length,
    gridSize: size,
  };
}
