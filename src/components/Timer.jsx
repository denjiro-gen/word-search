import React from 'react';
import { Clock } from 'lucide-react';
import { formatTime } from '../utils/helpers.js';

export default function Timer({ timeRemaining, timeLimitSeconds, paused = false }) {
  const ratio = timeLimitSeconds > 0 ? timeRemaining / timeLimitSeconds : 0;
  const isUrgent = timeRemaining <= 30 && timeRemaining > 0;
  const isWarning = !isUrgent && ratio <= 0.25;

  const toneClass = paused
    ? 'border-[#FFD166]/40 bg-[#FFD166]/10 text-[#FFD166]'
    : isUrgent
    ? 'border-[#FB7185]/50 bg-[#FB7185]/15 text-[#FB7185] animate-pulse'
    : isWarning
    ? 'border-[#FFD166]/40 bg-[#FFD166]/10 text-[#FFD166]'
    : 'border-slate-400/15 bg-[#0B1020]/65 text-white';

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold tabular-nums transition-colors ${toneClass}`}
      aria-label={`Time remaining ${formatTime(timeRemaining)}${paused ? ', paused' : ''}`}
      data-testid="game-timer"
    >
      <Clock className="h-4 w-4 shrink-0" />
      <span>{formatTime(timeRemaining)}</span>
    </div>
  );
}
