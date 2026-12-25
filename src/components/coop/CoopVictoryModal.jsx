import React, { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { HeartHandshake, LogOut, RotateCcw, Sparkles } from 'lucide-react';
import { formatTime } from '../../utils/helpers.js';
import { getDifficultyConfig } from '../../data/difficulties.js';
import { getCategoryById } from '../../data/categories.js';

const CelebrationThree = lazy(() => import('../CelebrationThree.jsx'));

export default function CoopVictoryModal({
  room,
  elapsedSeconds,
  reducedMotion,
  onPlayAgain,
  onLeave,
}) {
  const diffCfg = getDifficultyConfig(room.difficulty);
  const catCfg = getCategoryById(room.category);
  const totalWords = room.puzzle?.words?.length || room.foundWords.length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1020]/84 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Shared cooperative victory"
      data-testid="coop-victory-modal"
    >
      <motion.div
        initial={{ scale: 0.9, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 250, damping: 22 }}
        className="card-surface relative w-full max-w-lg overflow-hidden rounded-3xl p-6 text-center sm:p-8"
      >
        <Suspense fallback={null}>
          <CelebrationThree reducedMotion={reducedMotion} />
        </Suspense>

        <div className="relative z-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#34D399]/25 via-[#39D5C8]/25 to-[#7C5CFC]/25 text-[#34D399] ring-1 ring-[#34D399]/40">
            <HeartHandshake className="h-8 w-8" />
          </div>

          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FFD166]/15 px-3 py-1 text-xs font-bold text-[#FFD166]">
            <Sparkles className="h-3.5 w-3.5" />
            Shared Team Victory
          </div>

          <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
            You Did It Together!
          </h2>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Awesome teamwork on the{' '}
            <strong style={{ color: diffCfg.color }}>{diffCfg.name}</strong> {catCfg.name} grid.
          </p>

          {/* Teammate celebration avatars */}
          <div className="mt-5 flex items-center justify-center gap-3">
            {room.players.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2 rounded-2xl border border-slate-400/20 bg-[#0B1020]/70 px-4 py-2.5"
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl font-display text-xs font-extrabold text-white"
                  style={{ backgroundColor: p.color }}
                >
                  {p.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="text-sm font-bold text-white">{p.name}</span>
              </div>
            ))}
          </div>

          {/* Shared team stats (no competitive individual scores!) */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#0B1020]/70 p-3">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Shared Time</p>
              <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                {formatTime(elapsedSeconds)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0B1020]/70 p-3">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Words Found</p>
              <p className="mt-1 font-display text-lg font-bold text-[#34D399] tabular-nums">
                {totalWords}/{totalWords}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0B1020]/70 p-3">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Hints Used</p>
              <p className="mt-1 font-display text-lg font-bold text-[#39D5C8] tabular-nums">
                {room.hintsUsed}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onPlayAgain}
              data-testid="coop-play-again"
              className="btn-primary flex-1 py-3 text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again Together
            </button>
            <button type="button" onClick={onLeave} className="btn-secondary flex-1 py-3 text-sm">
              <LogOut className="h-4 w-4" />
              Back to Lobby
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
