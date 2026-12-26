import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Circle, Lightbulb } from 'lucide-react';
import { DIRECTIONS } from '../data/difficulties.js';

export default function WordList({ words, foundWords, activeHint }) {
  const [mobileExpanded, setMobileExpanded] = useState(true);
  const foundMap = new Map(foundWords.map((fw) => [fw.id, fw]));
  const totalCount = words.length;
  const foundCount = foundWords.length;
  const remainingCount = Math.max(0, totalCount - foundCount);
  const progressPct = totalCount > 0 ? Math.round((foundCount / totalCount) * 100) : 0;

  return (
    <aside
      className="card-surface rounded-2xl p-4 sm:p-5"
      aria-label="Target words list"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">
            Words to Find
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            <span className="font-semibold text-[#34D399] tabular-nums">{foundCount}</span> found ·{' '}
            <span className="font-semibold text-[#FFD166] tabular-nums">{remainingCount}</span> left{' '}
            <span className="text-slate-500">({progressPct}%)</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMobileExpanded((v) => !v)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-400/15 bg-[#0B1020]/50 text-[#94A3B8] lg:hidden"
          aria-expanded={mobileExpanded}
          aria-label={mobileExpanded ? 'Collapse word list' : 'Expand word list'}
        >
          {mobileExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {/* Progress bar */}
      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#0B1020]/80"
        role="progressbar"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Words found progress"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] via-[#39D5C8] to-[#34D399] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Hint callout banner */}
      {activeHint && (
        <div
          className="mt-3 flex items-center gap-2 rounded-xl border border-[#FFD166]/35 bg-[#FFD166]/10 px-3 py-2 text-xs text-[#FEF3C7]"
          role="status"
        >
          <Lightbulb className="h-4 w-4 shrink-0 text-[#FFD166]" />
          <span>
            Hint: <strong>{activeHint.display}</strong> starts at row{' '}
            <strong>{activeHint.start.row + 1}</strong>, col{' '}
            <strong>{activeHint.start.col + 1}</strong>{' '}
            <span className="text-[#FFD166]">
              ({DIRECTIONS[activeHint.direction]?.arrow}{' '}
              {DIRECTIONS[activeHint.direction]?.label})
            </span>
          </span>
        </div>
      )}

      {/* Word chips (scrollable cleanly on large 25–50 word puzzles) */}
      <div
        className={`${
          mobileExpanded ? 'mt-4 grid' : 'hidden lg:mt-4 lg:grid'
        } grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-2 ${
          totalCount >= 20 ? 'max-h-[420px] overflow-y-auto pr-1' : ''
        }`}
      >
        {words.map((item) => {
          const found = foundMap.get(item.id);
          const isHinted = activeHint?.wordId === item.id;
          return (
            <div
              key={item.id}
              data-testid={`word-item-${item.word}`}
              data-found={found ? 'true' : 'false'}
              className={`word-chip ${found ? 'word-chip--found' : ''} ${
                isHinted && !found ? 'word-chip--hinted' : ''
              }`}
              style={
                found
                  ? {
                      borderColor: `${found.color.border}66`,
                      backgroundColor: `${found.color.border}18`,
                    }
                  : undefined
              }
            >
              <span className="flex min-w-0 items-center gap-2">
                {found ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    style={{ color: found.color.border }}
                    aria-hidden="true"
                  />
                ) : isHinted ? (
                  <Lightbulb
                    className="h-3.5 w-3.5 shrink-0 text-[#FFD166]"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                )}
                <span
                  className={`truncate text-xs font-semibold tracking-wide sm:text-sm ${
                    found ? 'line-through opacity-80' : 'text-slate-100'
                  }`}
                  style={found ? { color: found.color.text } : undefined}
                >
                  {item.display}
                </span>
              </span>
              <span className="sr-only">{found ? 'Found' : 'Not yet found'}</span>
              {found?.foundByName ? (
                <span
                  className="shrink-0 truncate max-w-[4.5rem] rounded-md bg-[#0B1020]/50 px-1.5 py-0.5 text-[10px] font-medium text-slate-300"
                  title={`Spotted by ${found.foundByName}`}
                >
                  {found.foundByName}
                </span>
              ) : (
                <span className="shrink-0 text-[10px] font-medium text-[#94A3B8] tabular-nums">
                  {item.word.length}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
