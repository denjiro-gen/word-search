import { describe, it, expect } from 'vitest';
import {
  calculateWordFoundPoints,
  calculateHintPenalty,
  calculateWrongSelectionPenalty,
  calculateCompletionBonus,
  calculateAccuracy,
  applyScoreDelta,
} from '../../src/engine/scoringEngine.js';

describe('ScoringEngine', () => {
  it('awards base points scaled by difficulty and consecutive streak', () => {
    expect(calculateWordFoundPoints('easy', 1).total).toBe(100);
    expect(calculateWordFoundPoints('medium', 1).total).toBe(150);
    expect(calculateWordFoundPoints('hard', 1).total).toBe(200);
    expect(calculateWordFoundPoints('expert', 1).total).toBe(300);

    const streak3 = calculateWordFoundPoints('medium', 3);
    expect(streak3.basePoints).toBe(150);
    expect(streak3.streakBonus).toBe(80);
    expect(streak3.total).toBe(230);
  });

  it('never drops score below zero on penalties', () => {
    expect(applyScoreDelta(10, -calculateHintPenalty('expert'))).toBe(0);
    expect(applyScoreDelta(5, -calculateWrongSelectionPenalty('hard'))).toBe(0);
  });

  it('grants completion, time, and no-hint bonuses only when completed', () => {
    const win = calculateCompletionBonus({
      difficultyId: 'hard',
      timeRemainingSeconds: 300,
      timeLimitSeconds: 600,
      hintsUsed: 0,
      completed: true,
    });
    expect(win.completionBonus).toBe(550);
    expect(win.timeBonus).toBe(275);
    expect(win.noHintBonus).toBe(350);
    expect(win.total).toBe(1175);

    const timeout = calculateCompletionBonus({
      difficultyId: 'hard',
      timeRemainingSeconds: 0,
      timeLimitSeconds: 600,
      hintsUsed: 0,
      completed: false,
    });
    expect(timeout.total).toBe(0);
  });

  it('calculates accuracy cleanly', () => {
    expect(calculateAccuracy(0, 0)).toBe(100);
    expect(calculateAccuracy(8, 2)).toBe(80);
    expect(calculateAccuracy(5, 0)).toBe(100);
  });
});
