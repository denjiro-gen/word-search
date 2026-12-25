import { describe, it, expect } from 'vitest';
import {
  computeLinePath,
  isValidStraightPath,
  validateSelection,
} from '../../src/engine/selectionEngine.js';

const sampleGrid = [
  ['C', 'A', 'T', 'X', 'Z'],
  ['D', 'O', 'G', 'Y', 'W'],
  ['S', 'U', 'N', 'A', 'B'],
  ['R', 'E', 'D', 'T', 'C'],
  ['L', 'M', 'P', 'K', 'E'],
];

const targetWords = [
  {
    id: 'CAT-0',
    word: 'CAT',
    display: 'CAT',
    direction: 'E',
    cells: [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ],
  },
  {
    id: 'CDR-1',
    word: 'CDS',
    display: 'CDS',
    direction: 'S',
    cells: [
      { row: 0, col: 0 },
      { row: 1, col: 0 },
      { row: 2, col: 0 },
    ],
  },
  {
    id: 'CON-2',
    word: 'CON',
    display: 'CON',
    direction: 'SE',
    cells: [
      { row: 0, col: 0 },
      { row: 1, col: 1 },
      { row: 2, col: 2 },
    ],
  },
  {
    id: 'GOT-3',
    word: 'GOD',
    display: 'GOD',
    direction: 'W',
    cells: [
      { row: 1, col: 2 },
      { row: 1, col: 1 },
      { row: 1, col: 0 },
    ],
  },
];

describe('SelectionEngine', () => {
  it('validates straight horizontal, vertical, diagonal, and backward lines', () => {
    expect(isValidStraightPath(computeLinePath({ row: 0, col: 0 }, { row: 0, col: 2 }))).toEqual({
      valid: true,
      direction: 'E',
    });
    expect(isValidStraightPath(computeLinePath({ row: 0, col: 0 }, { row: 2, col: 0 }))).toEqual({
      valid: true,
      direction: 'S',
    });
    expect(isValidStraightPath(computeLinePath({ row: 0, col: 0 }, { row: 2, col: 2 }))).toEqual({
      valid: true,
      direction: 'SE',
    });
    expect(isValidStraightPath(computeLinePath({ row: 1, col: 2 }, { row: 1, col: 0 }))).toEqual({
      valid: true,
      direction: 'W',
    });
  });

  it('rejects non-adjacent or crooked paths', () => {
    expect(
      isValidStraightPath([
        { row: 0, col: 0 },
        { row: 0, col: 2 },
      ]).valid
    ).toBe(false);

    expect(
      isValidStraightPath([
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 1 },
      ]).valid
    ).toBe(false);
  });

  it('matches horizontal, vertical, diagonal, and backward target words', () => {
    const horiz = validateSelection({
      cells: targetWords[0].cells,
      grid: sampleGrid,
      targetWords,
      foundWordIds: [],
      allowBackward: false,
      allowedDirections: ['E', 'S'],
    });
    expect(horiz.status).toBe('found');
    expect(horiz.matchedWord.word).toBe('CAT');

    const vert = validateSelection({
      cells: targetWords[1].cells,
      grid: sampleGrid,
      targetWords,
      foundWordIds: [],
      allowBackward: false,
      allowedDirections: ['E', 'S'],
    });
    expect(vert.status).toBe('found');
    expect(vert.matchedWord.word).toBe('CDS');

    const diag = validateSelection({
      cells: targetWords[2].cells,
      grid: sampleGrid,
      targetWords,
      foundWordIds: [],
      allowBackward: true,
      allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    });
    expect(diag.status).toBe('found');
    expect(diag.matchedWord.word).toBe('CON');

    const backward = validateSelection({
      cells: targetWords[3].cells,
      grid: sampleGrid,
      targetWords,
      foundWordIds: [],
      allowBackward: true,
      allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    });
    expect(backward.status).toBe('found');
    expect(backward.matchedWord.word).toBe('GOD');
  });

  it('rejects backward selection on Easy difficulty when disabled', () => {
    const reversedCat = [
      { row: 0, col: 2 },
      { row: 0, col: 1 },
      { row: 0, col: 0 },
    ];
    const res = validateSelection({
      cells: reversedCat,
      grid: sampleGrid,
      targetWords,
      foundWordIds: [],
      allowBackward: false,
      allowedDirections: ['E', 'S'],
    });
    expect(res.status).toBe('invalid');
  });

  it('prevents duplicate word completion', () => {
    const res = validateSelection({
      cells: targetWords[0].cells,
      grid: sampleGrid,
      targetWords,
      foundWordIds: ['CAT-0'],
      allowBackward: true,
      allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    });
    expect(res.status).toBe('already-found');
  });

  it('rejects invalid non-target word selections', () => {
    const res = validateSelection({
      cells: [
        { row: 0, col: 2 },
        { row: 0, col: 3 },
        { row: 0, col: 4 },
      ],
      grid: sampleGrid,
      targetWords,
      foundWordIds: [],
      allowBackward: true,
      allowedDirections: ['E', 'W', 'S', 'N', 'SE', 'NW', 'SW', 'NE'],
    });
    expect(res.status).toBe('invalid');
  });
});
