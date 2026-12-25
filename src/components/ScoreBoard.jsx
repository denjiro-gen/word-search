import React from 'react';
import { Flame, Star } from 'lucide-react';
import { formatNumber } from '../utils/helpers.js';

export default function ScoreBoard({ score, wordStreak }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#7C5CFC]/35 bg-[#7C5CFC]/15 px-3 py-1.5 text-sm font-bold text-white tabular-nums"
        aria-label={`Current score ${score}`}
        data-testid="game-score"
      >
        <Star className="h-4 w-4 fill-[#FFD166] text-[#FFD166]" />
        <span>{formatNumber(score)}</span>
      </div>

      {wordStreak >= 2 && (
        <div
          className="inline-flex items-center gap-1 rounded-xl border border-[#F97316]/40 bg-[#F97316]/15 px-2.5 py-1.5 text-xs font-bold text-[#FDBA74] tabular-nums"
          title="Consecutive word streak bonus active!"
        >
          <Flame className="h-3.5 w-3.5 text-[#F97316]" />
          <span>×{wordStreak}</span>
        </div>
      )}
    </div>
  );
}
