import { describe, it, expect } from 'vitest';
import { generateWordSearch } from '../../src/engine/wordSearchEngine.js';
import { verifyPuzzle, findWordInGrid } from '../../src/engine/wordValidation.js';
import { DIFFICULTY_LIST, DIFFICULTIES } from '../../src/data/difficulties.js';
import { CATEGORIES } from '../../src/data/categories.js';

describe('WordSearchEngine', () => {
  it.each(DIFFICULTY_LIST)(
    'generates valid, independently verified $name puzzles with correct constraints',
    (diff) => {
      for (let i = 0; i < 6; i++) {
        const category = CATEGORIES[i % CATEGORIES.length].id;
        const puzzle = generateWordSearch({ difficulty: diff.id, category });

        expect(puzzle.difficulty).toBe(diff.id);
        expect(puzzle.category).toBe(category);
        expect(puzzle.gridSize).toBeGreaterThanOrEqual(diff.gridSize);
        expect(puzzle.grid.length).toBe(puzzle.gridSize);
        expect(puzzle.words.length).toBe(diff.wordCount);
        expect(puzzle.timeLimitSeconds).toBeGreaterThanOrEqual(diff.timeLimitSeconds);
        expect(puzzle.maxHints).toBe(diff.maxHints);

        const verification = verifyPuzzle(puzzle);
        expect(verification.valid, verification.errors.join('; ')).toBe(true);

        // Every word length fits inside grid size & respects allowed directions
        for (const w of puzzle.words) {
          expect(w.word.length).toBeLessThanOrEqual(puzzle.gridSize);
          expect(diff.allowedDirections).toContain(w.direction);
          const scan = findWordInGrid(puzzle.grid, w.word, diff.allowedDirections);
          expect(scan.length).toBeGreaterThan(0);
        }
      }
    }
  );

  it('prevents backward and diagonal placements on Easy difficulty', () => {
    for (let i = 0; i < 10; i++) {
      const puzzle = generateWordSearch({ difficulty: 'easy', category: 'animals' });
      expect(puzzle.allowBackward).toBe(false);
      expect(puzzle.allowDiagonal).toBe(false);
      for (const word of puzzle.words) {
        expect(['E', 'S']).toContain(word.direction);
      }
    }
  });

  it('supports random category selection without duplicates', () => {
    const puzzle = generateWordSearch({ difficulty: 'hard', category: 'random' });
    expect(CATEGORIES.some((c) => c.id === puzzle.category)).toBe(true);
    const unique = new Set(puzzle.words.map((w) => w.word));
    expect(unique.size).toBe(puzzle.words.length);
    expect(verifyPuzzle(puzzle).valid).toBe(true);
  });

  it('detects tampered grids via independent verifyPuzzle()', () => {
    const puzzle = generateWordSearch({ difficulty: 'easy', category: 'food' });
    const target = puzzle.words[0];
    const { row, col } = target.cells[0];
    const original = puzzle.grid[row][col];
    puzzle.grid[row][col] = original === 'Z' ? 'Q' : 'Z';

    const verification = verifyPuzzle(puzzle);
    expect(verification.valid).toBe(false);
    expect(verification.errors.length).toBeGreaterThan(0);
  });

  it('handles every category at Expert difficulty (35–50 words)', () => {
    for (const cat of CATEGORIES) {
      const puzzle = generateWordSearch({ difficulty: 'expert', category: cat.id });
      expect(puzzle.words.length).toBe(DIFFICULTIES.expert.wordCount);
      expect(verifyPuzzle(puzzle).valid).toBe(true);
    }
  });

  it('generates and validates maximum word counts including 50-word Expert puzzles', () => {
    for (const diff of DIFFICULTY_LIST) {
      const puzzle = generateWordSearch({
        difficulty: diff.id,
        category: 'animals',
        wordCount: diff.maxWordCount,
      });
      expect(puzzle.words.length).toBe(diff.maxWordCount);
      const unique = new Set(puzzle.words.map((w) => w.word));
      expect(unique.size).toBe(diff.maxWordCount);
      const verification = verifyPuzzle(puzzle);
      expect(verification.valid, verification.errors.join('; ')).toBe(true);
    }
  });
});
