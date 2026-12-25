import { DIRECTIONS } from '../data/difficulties.js';

/**
 * Given a start cell and current pointer cell, snap to the nearest valid
 * straight line (horizontal, vertical, or exact 45-degree diagonal) and
 * return all contiguous cells from start to the snapped end cell.
 */
export function computeLinePath(start, end) {
  if (!start) return [];
  if (!end || (start.row === end.row && start.col === end.col)) {
    return [{ row: start.row, col: start.col }];
  }

  const rawDr = end.row - start.row;
  const rawDc = end.col - start.col;
  const absDr = Math.abs(rawDr);
  const absDc = Math.abs(rawDc);

  let stepR = 0;
  let stepC = 0;
  let steps = 0;

  // Determine the closest of the 8 cardinal/diagonal axes using angle bands
  if (absDr === 0) {
    stepR = 0;
    stepC = Math.sign(rawDc);
    steps = absDc;
  } else if (absDc === 0) {
    stepR = Math.sign(rawDr);
    stepC = 0;
    steps = absDr;
  } else {
    const ratio = absDr / absDc;
    if (ratio < 0.42) {
      // Closer to horizontal
      stepR = 0;
      stepC = Math.sign(rawDc);
      steps = absDc;
    } else if (ratio > 2.4) {
      // Closer to vertical
      stepR = Math.sign(rawDr);
      stepC = 0;
      steps = absDr;
    } else {
      // Exact 45° diagonal
      stepR = Math.sign(rawDr);
      stepC = Math.sign(rawDc);
      steps = Math.min(absDr, absDc);
    }
  }

  const cells = [];
  for (let i = 0; i <= steps; i++) {
    cells.push({
      row: start.row + stepR * i,
      col: start.col + stepC * i,
    });
  }
  return cells;
}

/**
 * Determine the direction key matching a (dr, dc) step vector.
 */
export function getDirectionKeyFromStep(dr, dc) {
  for (const [key, dir] of Object.entries(DIRECTIONS)) {
    if (dir.dr === dr && dir.dc === dc) return key;
  }
  return null;
}

/**
 * Strictly validate that a sequence of cells forms a contiguous straight line
 * of adjacent cells (horizontal, vertical, or diagonal).
 */
export function isValidStraightPath(cells) {
  if (!Array.isArray(cells) || cells.length === 0) {
    return { valid: false, direction: null };
  }
  if (cells.length === 1) {
    return { valid: true, direction: null };
  }

  const dr = cells[1].row - cells[0].row;
  const dc = cells[1].col - cells[0].col;

  if (Math.abs(dr) > 1 || Math.abs(dc) > 1 || (dr === 0 && dc === 0)) {
    return { valid: false, direction: null };
  }

  const dirKey = getDirectionKeyFromStep(dr, dc);
  if (!dirKey) {
    return { valid: false, direction: null };
  }

  for (let i = 1; i < cells.length; i++) {
    const stepR = cells[i].row - cells[i - 1].row;
    const stepC = cells[i].col - cells[i - 1].col;
    if (stepR !== dr || stepC !== dc) {
      return { valid: false, direction: null };
    }
  }

  return { valid: true, direction: dirKey };
}

/**
 * Build the selected string from a list of cell coordinates.
 */
export function extractLetters(grid, cells) {
  if (!grid || !Array.isArray(cells)) return '';
  return cells
    .map((cell) => {
      if (
        cell.row < 0 ||
        cell.row >= grid.length ||
        cell.col < 0 ||
        cell.col >= grid[0].length
      ) {
        return '';
      }
      return grid[cell.row][cell.col];
    })
    .join('');
}

/**
 * Compare two cell arrays for exact coordinate equality.
 */
export function areCellPathsEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].row !== b[i].row || a[i].col !== b[i].col) return false;
  }
  return true;
}

/**
 * Validate a player's letter selection against the active puzzle.
 *
 * Returns one of:
 *  - { status: 'found', matchedWord, letters, direction }
 *  - { status: 'already-found', matchedWord, letters, direction }
 *  - { status: 'invalid', reason, letters, direction }
 */
export function validateSelection({
  cells,
  grid,
  targetWords,
  foundWordIds = [],
  allowBackward = false,
  allowedDirections = null,
}) {
  if (!Array.isArray(cells) || cells.length < 2) {
    return {
      status: 'ignored',
      reason: 'Selection must span at least two letters.',
      letters: extractLetters(grid, cells || []),
      direction: null,
    };
  }

  // Ensure all cells are within bounds
  const size = grid.length;
  for (const cell of cells) {
    if (cell.row < 0 || cell.row >= size || cell.col < 0 || cell.col >= size) {
      return {
        status: 'invalid',
        reason: 'Selection extends outside the grid.',
        letters: '',
        direction: null,
      };
    }
  }

  const pathCheck = isValidStraightPath(cells);
  if (!pathCheck.valid) {
    return {
      status: 'invalid',
      reason: 'Selection must form a straight line of adjacent letters.',
      letters: extractLetters(grid, cells),
      direction: null,
    };
  }

  const forwardLetters = extractLetters(grid, cells);
  const reverseLetters = forwardLetters.split('').reverse().join('');

  // Enforce allowed direction rules on forward selections
  const isDirectionAllowed =
    !allowedDirections || allowedDirections.includes(pathCheck.direction);

  // Check for reverse direction allowance
  const reverseCells = cells.slice().reverse();
  const reverseDir = getDirectionKeyFromStep(
    reverseCells[1].row - reverseCells[0].row,
    reverseCells[1].col - reverseCells[0].col
  );
  const isReverseAllowed =
    allowBackward && (!allowedDirections || allowedDirections.includes(reverseDir));

  // Match strictly against target words (allowing a matching letter string on the grid
  // even if the same word happens to appear elsewhere, as long as direction is permitted)
  const foundSet = new Set(foundWordIds);

  const candidateMatches = targetWords.filter((tw) => {
    const matchesForward = isDirectionAllowed && forwardLetters === tw.word;
    const matchesReverse = isReverseAllowed && reverseLetters === tw.word;
    return matchesForward || matchesReverse;
  });

  if (candidateMatches.length === 0) {
    return {
      status: 'invalid',
      reason: !isDirectionAllowed
        ? 'That direction is not enabled on this difficulty.'
        : 'Not a target word.',
      letters: forwardLetters,
      direction: pathCheck.direction,
    };
  }

  // Prefer an unfound target word if multiple match
  const unfound = candidateMatches.find((tw) => !foundSet.has(tw.id));
  if (unfound) {
    const isForwardMatch = isDirectionAllowed && forwardLetters === unfound.word;
    return {
      status: 'found',
      matchedWord: unfound,
      letters: unfound.word,
      direction: isForwardMatch ? pathCheck.direction : reverseDir,
      selectedCells: cells.slice(),
    };
  }

  return {
    status: 'already-found',
    matchedWord: candidateMatches[0],
    letters: candidateMatches[0].word,
    direction: pathCheck.direction,
  };
}
