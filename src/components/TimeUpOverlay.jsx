import React from 'react';
import { motion } from 'framer-motion';
import { AlarmClockOff, LayoutDashboard, RotateCcw } from 'lucide-react';
import { formatNumber } from '../utils/helpers.js';

export default function TimeUpOverlay({ summary, onPlayAgain, onDashboard }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1020]/82 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Time is up"
    >
      <motion.div
        initial={{ scale: 0.92, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        className="card-surface w-full max-w-md rounded-3xl p-6 text-center sm:p-8"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FB7185]/15 text-[#FB7185]">
          <AlarmClockOff className="h-8 w-8" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold text-white">Time&apos;s Up!</h2>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          No completion bonus this round, but you still earned every word you found.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#0B1020]/60 p-3">
            <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Score</p>
            <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
              {formatNumber(summary.score)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B1020]/60 p-3">
            <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Found</p>
            <p className="mt-1 font-display text-lg font-bold text-[#39D5C8] tabular-nums">
              {summary.wordsFound}/{summary.totalWords}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B1020]/60 p-3">
            <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Accuracy</p>
            <p className="mt-1 font-display text-lg font-bold text-[#FFD166] tabular-nums">
              {summary.accuracy}%
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button type="button" onClick={onPlayAgain} className="btn-primary flex-1 py-3 text-sm">
            <RotateCcw className="h-4 w-4" />
            Try Again
          </button>
          <button type="button" onClick={onDashboard} className="btn-secondary flex-1 py-3 text-sm">
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
