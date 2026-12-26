import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Lightbulb, Gamepad2 } from 'lucide-react';
import GameHeader from '../components/GameHeader.jsx';
import GameGrid from '../components/GameGrid.jsx';
import WordList from '../components/WordList.jsx';
import PauseOverlay from '../components/PauseOverlay.jsx';
import CompletionModal from '../components/CompletionModal.jsx';
import TimeUpOverlay from '../components/TimeUpOverlay.jsx';
import { useGameState } from '../hooks/useGameState.js';
import { useGameTimer } from '../hooks/useGameTimer.js';
import { useGameStore } from '../store/gameStore.js';

export default function GamePage() {
  const {
    puzzle,
    status,
    foundWords,
    score,
    wordStreak,
    hintsRemaining,
    activeHint,
    timeRemaining,
    lastFeedback,
    completionSummary,
    submitSelection,
    useHint,
    pauseGame,
    resumeGame,
    restartGame,
    exitGame,
    tickTimer,
  } = useGameState();

  const clearFeedback = useGameStore((s) => s.clearFeedback);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const reducedMotion = useGameStore((s) => s.profile.reducedMotion);

  // Clean countdown timer strictly running only while status === 'playing'
  useGameTimer(status === 'playing', tickTimer);

  // Auto-dismiss transient feedback toast
  useEffect(() => {
    if (!lastFeedback) return undefined;
    const t = window.setTimeout(() => {
      clearFeedback();
    }, 2600);
    return () => window.clearTimeout(t);
  }, [lastFeedback, clearFeedback]);

  if (!puzzle) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="card-surface rounded-3xl p-8">
          <Gamepad2 className="mx-auto h-10 w-10 text-[#7C5CFC]" />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            No Active Puzzle
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Start a new game to generate a fresh WordHunt 3D puzzle grid.
          </p>
          <button
            type="button"
            onClick={() => startNewGame()}
            className="btn-primary mt-6 px-6 py-3 text-sm"
          >
            Start Game
          </button>
        </div>
      </div>
    );
  }

  const handlePauseToggle = () => {
    if (status === 'paused') resumeGame();
    else pauseGame();
  };

  return (
    <div className="game-layout-container px-3 py-4 sm:px-6 sm:py-6 safe-area-pad">
      <GameHeader
        difficulty={puzzle.difficulty}
        category={puzzle.category}
        timeRemaining={timeRemaining}
        timeLimitSeconds={puzzle.timeLimitSeconds}
        score={score}
        wordStreak={wordStreak}
        hintsRemaining={hintsRemaining}
        foundCount={foundWords.length}
        totalWords={puzzle.words.length}
        status={status}
        onHint={useHint}
        onPauseToggle={handlePauseToggle}
        onRestart={restartGame}
        onExit={exitGame}
      />

      {/* Live feedback toast slot */}
      <div className="mt-3 flex min-h-[2.4rem] items-center justify-center">
        <AnimatePresence mode="wait">
          {lastFeedback && (
            <motion.div
              key={lastFeedback.id}
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              role="status"
              aria-live="polite"
              data-testid="game-feedback"
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold sm:text-sm ${
                lastFeedback.type === 'found'
                  ? 'border-[#34D399]/40 bg-[#34D399]/15 text-[#A7F3D0]'
                  : lastFeedback.type === 'hint'
                  ? 'border-[#FFD166]/45 bg-[#FFD166]/15 text-[#FEF3C7]'
                  : lastFeedback.type === 'already-found'
                  ? 'border-[#39D5C8]/40 bg-[#39D5C8]/15 text-[#CCFBF1]'
                  : 'border-[#FB7185]/45 bg-[#FB7185]/15 text-[#FFE4E6]'
              }`}
            >
              {lastFeedback.type === 'found' && <CheckCircle2 className="h-4 w-4 text-[#34D399]" />}
              {lastFeedback.type === 'hint' && <Lightbulb className="h-4 w-4 text-[#FFD166]" />}
              {(lastFeedback.type === 'invalid' || lastFeedback.type === 'already-found') && (
                <AlertCircle className="h-4 w-4 text-[#FB7185]" />
              )}
              <span>{lastFeedback.message}</span>
              {typeof lastFeedback.points === 'number' && (
                <span className="font-mono text-xs font-bold tabular-nums opacity-90">
                  {lastFeedback.points > 0 ? `+${lastFeedback.points}` : lastFeedback.points}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main grid + word list responsive layout */}
      <div className="game-play-grid mt-2 flex flex-col gap-5 pb-10">
        <div className="game-board-column">
          <GameGrid
            grid={puzzle.grid}
            gridSize={puzzle.gridSize}
            foundWords={foundWords}
            activeHint={activeHint}
            disabled={status !== 'playing'}
            lastFeedback={lastFeedback}
            onSubmitSelection={submitSelection}
          />
        </div>

        <div className="w-full lg:sticky lg:top-20">
          <WordList
            words={puzzle.words}
            foundWords={foundWords}
            activeHint={activeHint}
          />
        </div>
      </div>

      {/* Modals / overlays */}
      <AnimatePresence>
        {status === 'paused' && (
          <PauseOverlay
            onResume={resumeGame}
            onRestart={restartGame}
            onExit={exitGame}
          />
        )}
      </AnimatePresence>

      {status === 'completed' && completionSummary && (
        <CompletionModal
          summary={completionSummary}
          reducedMotion={reducedMotion}
          onPlayAgain={restartGame}
          onDashboard={exitGame}
        />
      )}

      {status === 'timeout' && completionSummary && (
        <TimeUpOverlay
          summary={completionSummary}
          onPlayAgain={restartGame}
          onDashboard={exitGame}
        />
      )}
    </div>
  );
}
