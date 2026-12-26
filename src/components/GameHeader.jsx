import React from 'react';
import { LogOut, Pause, Play, RotateCcw } from 'lucide-react';
import Timer from './Timer.jsx';
import ScoreBoard from './ScoreBoard.jsx';
import HintButton from './HintButton.jsx';
import { getDifficultyConfig } from '../data/difficulties.js';
import { getCategoryById } from '../data/categories.js';

export default function GameHeader({
  difficulty,
  category,
  timeRemaining,
  timeLimitSeconds,
  score,
  wordStreak,
  hintsRemaining,
  foundCount = 0,
  totalWords = 0,
  status,
  onHint,
  onPauseToggle,
  onRestart,
  onExit,
}) {
  const diffCfg = getDifficultyConfig(difficulty);
  const catCfg = getCategoryById(category);

  return (
    <div className="card-surface rounded-2xl p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-wider"
            style={{
              backgroundColor: `${diffCfg.color}20`,
              color: diffCfg.color,
              border: `1px solid ${diffCfg.color}45`,
            }}
          >
            {diffCfg.name}
          </span>
          <span className="inline-flex items-center rounded-lg border border-slate-400/15 bg-[#0B1020]/55 px-2.5 py-1 text-xs font-semibold text-slate-200">
            {catCfg.name}
          </span>
          {totalWords > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-lg border border-[#39D5C8]/30 bg-[#39D5C8]/12 px-2.5 py-1 font-mono text-xs font-bold text-[#99F6E4] tabular-nums"
              data-testid="game-word-counter"
            >
              {foundCount}/{totalWords} · {Math.max(0, totalWords - foundCount)} left
            </span>
          )}
        </div>

        {/* Timer & Score */}
        <div className="flex flex-wrap items-center gap-2">
          <Timer
            timeRemaining={timeRemaining}
            timeLimitSeconds={timeLimitSeconds}
            paused={status === 'paused'}
          />
          <ScoreBoard score={score} wordStreak={wordStreak} />
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <HintButton
            hintsRemaining={hintsRemaining}
            penalty={diffCfg.hintPenalty}
            disabled={status !== 'playing'}
            onClick={onHint}
          />
          <button
            type="button"
            onClick={onPauseToggle}
            disabled={status === 'completed' || status === 'timeout'}
            data-testid="pause-button"
            aria-label={status === 'paused' ? 'Resume game' : 'Pause game'}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#182338]/80 px-2.5 text-xs font-semibold text-slate-100 transition-colors hover:border-[#39D5C8]/45 hover:text-white disabled:opacity-40 sm:px-3 sm:text-sm"
          >
            {status === 'paused' ? <Play className="h-4 w-4 text-[#34D399]" /> : <Pause className="h-4 w-4" />}
            <span className="hidden sm:inline">{status === 'paused' ? 'Resume' : 'Pause'}</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart game"
            title="Restart with a fresh grid"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/20 bg-[#182338]/80 text-slate-200 transition-colors hover:border-[#7C5CFC]/50 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            aria-label="Exit to dashboard"
            title="Exit to Dashboard"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/20 bg-[#182338]/80 text-slate-200 transition-colors hover:border-[#FB7185]/50 hover:text-[#FB7185]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
