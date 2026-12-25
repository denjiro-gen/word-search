import { getDifficultyConfig } from '../data/difficulties.js';

/**
 * Centralized scoring engine for WordHunt 3D.
 * Keeps every point reward, bonus, penalty, and accuracy metric consistent.
 */

export function calculateWordFoundPoints(difficultyId, currentStreak = 1) {
  const cfg = getDifficultyConfig(difficultyId);
  const basePoints = cfg.pointsPerWord;
  const streakBonus = currentStreak > 1 ? Math.min((currentStreak - 1) * cfg.streakBonusStep, cfg.pointsPerWord) : 0;
  return {
    basePoints,
    streakBonus,
    total: basePoints + streakBonus,
  };
}

export function calculateHintPenalty(difficultyId) {
  return getDifficultyConfig(difficultyId).hintPenalty;
}

export function calculateWrongSelectionPenalty(difficultyId) {
  return getDifficultyConfig(difficultyId).wrongSelectionPenalty;
}

export function applyScoreDelta(currentScore, delta) {
  return Math.max(0, Math.round(currentScore + delta));
}

export function calculateCompletionBonus({
  difficultyId,
  timeRemainingSeconds,
  timeLimitSeconds,
  hintsUsed,
  completed,
}) {
  if (!completed) {
    return {
      completionBonus: 0,
      timeBonus: 0,
      noHintBonus: 0,
      total: 0,
    };
  }

  const cfg = getDifficultyConfig(difficultyId);
  const completionBonus = cfg.completionBonus;
  const safeRatio =
    timeLimitSeconds > 0
      ? Math.max(0, Math.min(1, timeRemainingSeconds / timeLimitSeconds))
      : 0;
  const timeBonus = Math.round(cfg.completionBonus * safeRatio);
  const noHintBonus = hintsUsed === 0 ? cfg.noHintBonus : 0;

  return {
    completionBonus,
    timeBonus,
    noHintBonus,
    total: completionBonus + timeBonus + noHintBonus,
  };
}

export function calculateAccuracy(correctSelections, wrongSelections) {
  const total = correctSelections + wrongSelections;
  if (total === 0) return 100;
  return Math.round((correctSelections / total) * 100);
}
