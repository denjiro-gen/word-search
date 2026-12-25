import React from 'react';
import { Lightbulb } from 'lucide-react';

export default function HintButton({ hintsRemaining, penalty, disabled, onClick }) {
  const isDisabled = disabled || hintsRemaining <= 0;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      data-testid="hint-button"
      title={
        hintsRemaining > 0
          ? `Reveal start position & direction (-${penalty} pts)`
          : 'No hints remaining'
      }
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
        isDisabled
          ? 'cursor-not-allowed border-slate-500/20 bg-slate-800/40 text-slate-500'
          : 'border-[#FFD166]/45 bg-[#FFD166]/15 text-[#FDE68A] hover:bg-[#FFD166]/25'
      }`}
    >
      <Lightbulb className="h-4 w-4" />
      <span>Hint</span>
      <span className="rounded-md bg-[#0B1020]/60 px-1.5 py-0.5 text-[11px] font-bold tabular-nums">
        {hintsRemaining}
      </span>
    </button>
  );
}
