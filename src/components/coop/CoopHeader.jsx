import React from 'react';
import { Clock, LogOut, Pause, Play, Users } from 'lucide-react';
import HintButton from '../HintButton.jsx';
import { formatTime } from '../../utils/helpers.js';
import { getDifficultyConfig } from '../../data/difficulties.js';
import { getCategoryById } from '../../data/categories.js';

export default function CoopHeader({
  room,
  myPlayerId,
  elapsedSeconds,
  onHint,
  onTogglePause,
  onLeave,
}) {
  const diffCfg = getDifficultyConfig(room.difficulty);
  const catCfg = getCategoryById(room.category);
  const foundCount = room.foundWords.length;
  const totalCount = room.puzzle?.words?.length || 0;

  return (
    <div className="card-surface rounded-2xl p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Room & badges */}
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
          <span className="rounded-lg border border-[#7C5CFC]/35 bg-[#7C5CFC]/15 px-2.5 py-1 font-mono text-xs font-bold tracking-widest text-[#DDD6FE]">
            {room.code}
          </span>
        </div>

        {/* Shared progress & timer */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#34D399]/35 bg-[#34D399]/12 px-3 py-1.5 text-xs font-bold text-[#A7F3D0] tabular-nums sm:text-sm"
            data-testid="coop-progress"
          >
            <Users className="h-4 w-4 text-[#34D399]" />
            <span>
              {foundCount}/{totalCount}
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-bold tabular-nums sm:text-sm ${
              room.status === 'paused'
                ? 'border-[#FFD166]/45 bg-[#FFD166]/12 text-[#FFD166]'
                : 'border-slate-400/15 bg-[#0B1020]/65 text-white'
            }`}
            aria-label={`Shared elapsed time ${formatTime(elapsedSeconds)}`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatTime(elapsedSeconds)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <HintButton
            hintsRemaining={room.hintsRemaining}
            penalty={0}
            disabled={room.status !== 'playing'}
            onClick={onHint}
          />
          <button
            type="button"
            onClick={onTogglePause}
            disabled={room.status !== 'playing' && room.status !== 'paused'}
            aria-label={room.status === 'paused' ? 'Resume shared game' : 'Pause shared game'}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#182338]/80 px-2.5 text-xs font-semibold text-slate-100 hover:border-[#39D5C8]/45 sm:px-3"
          >
            {room.status === 'paused' ? (
              <Play className="h-4 w-4 text-[#34D399]" />
            ) : (
              <Pause className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {room.status === 'paused' ? 'Resume' : 'Pause'}
            </span>
          </button>
          <button
            type="button"
            onClick={onLeave}
            aria-label="Leave cooperative room"
            title="Leave room"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/20 bg-[#182338]/80 text-slate-200 hover:border-[#FB7185]/50 hover:text-[#FB7185]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Teammate presence row */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-400/10 pt-2.5">
        {room.players.map((p) => (
          <div
            key={p.id}
            className="inline-flex items-center gap-2 rounded-full border border-slate-400/15 bg-[#0B1020]/55 px-3 py-1 text-xs"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                p.connected ? 'bg-[#34D399]' : 'bg-[#FFD166] animate-pulse'
              }`}
              aria-hidden="true"
            />
            <span className="font-semibold text-white">
              {p.name}
              {p.id === myPlayerId ? ' (You)' : ''}
            </span>
            <span className="text-[11px] text-[#94A3B8]">
              {p.connected ? 'Online' : 'Reconnecting…'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
