import React from 'react';
import { Clock, Swords } from 'lucide-react';
import { formatNumber, formatRelativeDate, formatTime } from '../../utils/helpers.js';
import { getDifficultyConfig } from '../../data/difficulties.js';

const REASON_LABELS = {
  score: 'Score',
  words: 'Words tie-break',
  time: 'Speed tie-break',
  draw: 'Draw',
};

export default function VersusMatchHistory({ history, myPlayerId, loading }) {
  if (loading) {
    return (
      <div className="card-surface rounded-3xl py-12 text-center text-sm text-[#94A3B8]">
        Loading match history…
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="card-surface rounded-3xl py-12 text-center">
        <Clock className="mx-auto h-8 w-8 text-slate-500" />
        <p className="mt-2 text-sm font-semibold text-white">No 1v1 matches recorded yet</p>
        <p className="mt-1 text-xs text-[#94A3B8]">
          Challenge a friend in a private room to start building your match history.
        </p>
      </div>
    );
  }

  return (
    <div className="card-surface overflow-hidden rounded-3xl">
      <div className="flex items-center gap-2 border-b border-slate-400/12 px-5 py-4">
        <Swords className="h-5 w-5 text-[#FB7185]" />
        <h2 className="font-display text-base font-bold text-white">Recent 1v1 Matches</h2>
      </div>

      <div className="divide-y divide-slate-400/10">
        {history.map((m) => {
          const diff = getDifficultyConfig(m.difficulty);
          const isParticipant = m.player1_id === myPlayerId || m.player2_id === myPlayerId;
          const didWin = isParticipant && m.winner_id === myPlayerId;
          const didDraw = !m.winner_id;

          return (
            <div
              key={m.id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-800/30"
            >
              {/* Scoreline */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{m.player1_avatar}</span>
                  <span
                    className={`text-sm font-bold ${
                      m.winner_id === m.player1_id ? 'text-[#34D399]' : 'text-white'
                    }`}
                  >
                    {m.player1_name}
                  </span>
                </div>

                <div className="rounded-xl bg-[#0B1020]/75 px-3 py-1 font-mono text-sm font-extrabold tabular-nums">
                  <span className="text-[#A78BFA]">{formatNumber(m.player1_score)}</span>
                  <span className="mx-2 text-slate-500">vs</span>
                  <span className="text-[#FDA4AF]">{formatNumber(m.player2_score)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-bold ${
                      m.winner_id === m.player2_id ? 'text-[#34D399]' : 'text-white'
                    }`}
                  >
                    {m.player2_name}
                  </span>
                  <span className="text-lg">{m.player2_avatar}</span>
                </div>
              </div>

              {/* Meta badges */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {isParticipant && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-bold ${
                      didDraw
                        ? 'bg-slate-700/70 text-slate-200'
                        : didWin
                        ? 'bg-[#34D399]/15 text-[#34D399]'
                        : 'bg-[#FB7185]/15 text-[#FB7185]'
                    }`}
                  >
                    {didDraw ? 'Draw' : didWin ? 'Victory' : 'Defeat'}
                  </span>
                )}
                <span
                  className="rounded-md px-2 py-0.5 font-semibold"
                  style={{ backgroundColor: `${diff.color}20`, color: diff.color }}
                >
                  {diff.name}
                </span>
                <span className="rounded-md bg-[#0B1020]/60 px-2 py-0.5 text-[#94A3B8]">
                  {REASON_LABELS[m.win_reason] || m.win_reason}
                </span>
                <span className="font-mono text-[#94A3B8] tabular-nums">
                  {formatTime(m.duration_seconds)}
                </span>
                <span className="text-slate-500">{formatRelativeDate(m.completed_at)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
