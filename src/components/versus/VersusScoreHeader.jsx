import React from 'react';
import { Clock, LogOut } from 'lucide-react';
import { formatNumber, formatTime } from '../../utils/helpers.js';

export default function VersusScoreHeader({
  host,
  guest,
  hostStats,
  guestStats,
  myPlayerId,
  timeRemaining,
  totalWords,
  onLeave,
}) {
  const totalScore = Math.max(1, (hostStats.score || 0) + (guestStats.score || 0));
  const hostSharePct = Math.round(((hostStats.score || 0) / totalScore) * 100);
  const isUrgent = timeRemaining <= 20 && timeRemaining > 0;

  return (
    <div className="card-surface rounded-2xl p-3 sm:p-4">
      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        {/* Host (Player 1) */}
        <div className="flex items-center gap-3 rounded-xl border border-[#7C5CFC]/35 bg-[#7C5CFC]/12 px-3 py-2">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
            style={{ backgroundColor: `${host.avatar_color}30`, border: `1px solid ${host.avatar_color}` }}
          >
            {host.avatar_emoji}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                {host.display_name}
                {host.id === myPlayerId && (
                  <span className="ml-1 text-[10px] text-[#C4B5FD]">(You)</span>
                )}
              </p>
              <span className="font-mono text-sm font-extrabold text-[#DDD6FE] tabular-nums sm:text-base">
                {formatNumber(hostStats.score)}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#0B1020]/80">
                <div
                  className="h-full rounded-full bg-[#7C5CFC] transition-all duration-300"
                  style={{ width: `${totalWords ? (hostStats.words / totalWords) * 100 : 0}%` }}
                />
              </div>
              <span className="font-mono text-[10px] font-semibold text-slate-300 tabular-nums">
                {hostStats.words}w
              </span>
            </div>
          </div>
        </div>

        {/* Center timer & leave */}
        <div className="flex items-center justify-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-mono text-base font-extrabold tabular-nums ${
              isUrgent
                ? 'border-[#FB7185]/60 bg-[#FB7185]/20 text-[#FB7185] animate-pulse'
                : 'border-slate-400/20 bg-[#0B1020]/80 text-white'
            }`}
            aria-label={`Time remaining ${formatTime(timeRemaining)}`}
          >
            <Clock className="h-4 w-4" />
            {formatTime(timeRemaining)}
          </div>
          <button
            type="button"
            onClick={onLeave}
            aria-label="Leave 1v1 match"
            title="Leave Match"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-400/20 bg-[#0B1020]/65 text-slate-300 hover:border-[#FB7185]/50 hover:text-[#FB7185]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        {/* Guest (Player 2) */}
        <div className="flex items-center gap-3 rounded-xl border border-[#FB7185]/35 bg-[#FB7185]/12 px-3 py-2 md:flex-row-reverse md:text-right">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
            style={{ backgroundColor: `${guest.avatar_color}30`, border: `1px solid ${guest.avatar_color}` }}
          >
            {guest.avatar_emoji}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 md:flex-row-reverse">
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                {guest.display_name}
                {guest.id === myPlayerId && (
                  <span className="ml-1 text-[10px] text-[#FDA4AF]">(You)</span>
                )}
              </p>
              <span className="font-mono text-sm font-extrabold text-[#FFE4E6] tabular-nums sm:text-base">
                {formatNumber(guestStats.score)}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 md:flex-row-reverse">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#0B1020]/80">
                <div
                  className="h-full rounded-full bg-[#FB7185] transition-all duration-300"
                  style={{ width: `${totalWords ? (guestStats.words / totalWords) * 100 : 0}%` }}
                />
              </div>
              <span className="font-mono text-[10px] font-semibold text-slate-300 tabular-nums">
                {guestStats.words}w
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tug-of-war advantage bar */}
      <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[#0B1020]/80">
        <div
          className="h-full bg-[#7C5CFC] transition-all duration-300"
          style={{ width: `${hostStats.score === 0 && guestStats.score === 0 ? 50 : hostSharePct}%` }}
        />
        <div className="h-full flex-1 bg-[#FB7185]" />
      </div>
    </div>
  );
}
