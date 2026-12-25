import { useGameStore } from '../store/gameStore.js';

/**
 * Selector hook encapsulating active game state and actions.
 */
export function useGameState() {
  const puzzle = useGameStore((s) => s.puzzle);
  const status = useGameStore((s) => s.status);
  const foundWords = useGameStore((s) => s.foundWords);
  const score = useGameStore((s) => s.score);
  const wordStreak = useGameStore((s) => s.wordStreak);
  const hintsRemaining = useGameStore((s) => s.hintsRemaining);
  const hintsUsed = useGameStore((s) => s.hintsUsed);
  const activeHint = useGameStore((s) => s.activeHint);
  const wrongSelections = useGameStore((s) => s.wrongSelections);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const elapsedSeconds = useGameStore((s) => s.elapsedSeconds);
  const lastFeedback = useGameStore((s) => s.lastFeedback);
  const completionSummary = useGameStore((s) => s.completionSummary);

  const submitSelection = useGameStore((s) => s.submitSelection);
  const useHint = useGameStore((s) => s.useHint);
  const clearHint = useGameStore((s) => s.clearHint);
  const pauseGame = useGameStore((s) => s.pauseGame);
  const resumeGame = useGameStore((s) => s.resumeGame);
  const restartGame = useGameStore((s) => s.restartGame);
  const exitGame = useGameStore((s) => s.exitGame);
  const tickTimer = useGameStore((s) => s.tickTimer);

  return {
    puzzle,
    status,
    foundWords,
    score,
    wordStreak,
    hintsRemaining,
    hintsUsed,
    activeHint,
    wrongSelections,
    timeRemaining,
    elapsedSeconds,
    lastFeedback,
    completionSummary,
    submitSelection,
    useHint,
    clearHint,
    pauseGame,
    resumeGame,
    restartGame,
    exitGame,
    tickTimer,
  };
}
