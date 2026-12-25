import React from 'react';
import { motion } from 'framer-motion';
import { LogOut, Play, RotateCcw } from 'lucide-react';

export default function PauseOverlay({ onResume, onRestart, onExit }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1020]/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Game paused"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="card-surface w-full max-w-sm rounded-3xl p-6 text-center sm:p-8"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFD166]/15 text-[#FFD166]">
          <Play className="h-7 w-7 translate-x-0.5" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold text-white">Game Paused</h2>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Your timer is stopped. Ready to jump back in?
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button type="button" onClick={onResume} className="btn-primary w-full py-3 text-sm">
            <Play className="h-4 w-4" />
            Resume Game
          </button>
          <button type="button" onClick={onRestart} className="btn-secondary w-full py-2.5 text-sm">
            <RotateCcw className="h-4 w-4" />
            Restart Puzzle
          </button>
          <button
            type="button"
            onClick={onExit}
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium text-[#94A3B8] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Exit to Dashboard
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
