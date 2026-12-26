import React, { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { LayoutDashboard, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { formatNumber, formatTime } from '../utils/helpers.js';
import { getDifficultyConfig } from '../data/difficulties.js';
import { useGameStore } from '../store/gameStore.js';
import { getShopItemById } from '../data/shopCatalog.js';

const CelebrationThree = lazy(() => import('./CelebrationThree.jsx'));

export default function CompletionModal({ summary, reducedMotion, onPlayAgain, onDashboard }) {
  const diffCfg = getDifficultyConfig(summary.difficulty);
  const { bonusBreakdown } = summary;
  const equippedVictoryId = useGameStore((s) => s.gamification.equippedVictoryEffect);
  const victoryItem = getShopItemById(equippedVictoryId);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1020]/82 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Puzzle complete"
      data-testid="completion-modal"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="card-surface relative w-full max-w-lg overflow-hidden rounded-3xl p-6 text-center sm:p-8"
      >
        <Suspense fallback={null}>
          <CelebrationThree
            reducedMotion={reducedMotion}
            palette={victoryItem?.palette}
            shape={victoryItem?.shape}
          />
        </Suspense>

        <div className="relative z-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFD166]/25 to-[#7C5CFC]/25 text-[#FFD166] ring-1 ring-[#FFD166]/40">
            <Trophy className="h-8 w-8" />
          </div>

          {summary.isNewBest && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#34D399]/15 px-3 py-1 text-xs font-bold text-[#34D399]">
              <Sparkles className="h-3.5 w-3.5" />
              New Best Score!
            </div>
          )}

          <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Congratulations!
          </h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            You solved the <strong style={{ color: diffCfg.color }}>{diffCfg.name}</strong> puzzle and found all{' '}
            <strong className="text-white">{summary.totalWords}</strong> words.
          </p>

          {/* Main metrics */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-[#0B1020]/70 p-3">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Final Score</p>
              <p className="mt-1 font-display text-lg font-extrabold text-[#FFD166] tabular-nums">
                {formatNumber(summary.score)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0B1020]/70 p-3">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Time</p>
              <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                {formatTime(summary.elapsedSeconds)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0B1020]/70 p-3">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Words</p>
              <p className="mt-1 font-display text-lg font-bold text-[#39D5C8] tabular-nums">
                {summary.wordsFound}/{summary.totalWords}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0B1020]/70 p-3">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Accuracy</p>
              <p className="mt-1 font-display text-lg font-bold text-[#34D399] tabular-nums">
                {summary.accuracy}%
              </p>
            </div>
          </div>

          {/* Rewards earned (XP, Coins, Miles) */}
          {summary.rewardsEarned && (summary.rewardsEarned.xp > 0 || summary.rewardsEarned.coins > 0 || summary.rewardsEarned.miles > 0) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {summary.rewardsEarned.xp > 0 && (
                <span className="rounded-xl border border-[#7C5CFC]/40 bg-[#7C5CFC]/15 px-3 py-1.5 text-xs font-bold text-[#DDD6FE]">
                  +{formatNumber(summary.rewardsEarned.xp)} XP
                </span>
              )}
              {summary.rewardsEarned.coins > 0 && (
                <span className="rounded-xl border border-[#FFD166]/40 bg-[#FFD166]/15 px-3 py-1.5 text-xs font-bold text-[#FDE68A]">
                  +{formatNumber(summary.rewardsEarned.coins)} Coins
                </span>
              )}
              {summary.rewardsEarned.miles > 0 && (
                <span className="rounded-xl border border-[#39D5C8]/40 bg-[#39D5C8]/15 px-3 py-1.5 text-xs font-bold text-[#99F6E4]">
                  +{formatNumber(summary.rewardsEarned.miles)} Miles
                </span>
              )}
            </div>
          )}

          {/* Bonus breakdown */}
          <div className="mt-4 rounded-2xl border border-slate-400/12 bg-[#0B1020]/55 p-3.5 text-left text-xs">
            <div className="flex items-center justify-between text-[#94A3B8]">
              <span>Completion Bonus</span>
              <span className="font-semibold text-[#34D399] tabular-nums">
                +{formatNumber(bonusBreakdown.completionBonus)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[#94A3B8]">
              <span>Speed Bonus</span>
              <span className="font-semibold text-[#39D5C8] tabular-nums">
                +{formatNumber(bonusBreakdown.timeBonus)}
              </span>
            </div>
            {bonusBreakdown.noHintBonus > 0 && (
              <div className="mt-1.5 flex items-center justify-between text-[#94A3B8]">
                <span>No-Hint Bonus</span>
                <span className="font-semibold text-[#FFD166] tabular-nums">
                  +{formatNumber(bonusBreakdown.noHintBonus)}
                </span>
              </div>
            )}
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-400/15 pt-2 text-[#94A3B8]">
              <span>Previous Best</span>
              <span className="font-semibold text-white tabular-nums">
                {formatNumber(summary.previousBest)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button type="button" onClick={onPlayAgain} className="btn-primary flex-1 py-3 text-sm">
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
            <button type="button" onClick={onDashboard} className="btn-secondary flex-1 py-3 text-sm">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
