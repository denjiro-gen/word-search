import React from 'react';
import { Award, Flame, Swords, Trophy } from 'lucide-react';
import { formatNumber } from '../../utils/helpers.js';

export default function VersusLeaderboard({ leaderboard, myPlayerId, myRecord, loading, onRefresh }) {
  return (
    <div className="space-y-6">
      {/* Personal competitive record */}
      {myRecord && (
        <div className="card-surface rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl shadow-lg"
                style={{ backgroundColor: `${myRecord.avatar_color}25`, border: `1px solid ${myRecord.avatar_color}66` }}
              >
                {myRecord.avatar_emoji}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#FB7185]">Your 1v1 Record</p>
                <p className="font-display text-lg font-bold text-white">{myRecord.display_name}</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 text-center sm:gap-5">
              <div>
                <p className="text-[11px] text-[#94A3B8]">W–L–D</p>
                <p className="font-mono text-sm font-bold text-white tabular-nums">
                  <span className="text-[#34D399]">{myRecord.wins}</span>–
                  <span className="text-[#FB7185]">{myRecord.losses}</span>–
                  <span className="text-slate-400">{myRecord.draws}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#94A3B8]">Streak</p>
                <p className="inline-flex items-center gap-1 font-mono text-sm font-bold text-[#FFD166] tabular-nums">
                  <Flame className="h-3.5 w-3.5 text-[#F97316]" />
                  {myRecord.current_streak}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#94A3B8]">Best Streak</p>
                <p className="font-mono text-sm font-bold text-white tabular-nums">
                  {myRecord.best_streak}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#94A3B8]">Total Pts</p>
                <p className="font-mono text-sm font-bold text-[#39D5C8] tabular-nums">
                  {formatNumber(myRecord.total_score)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Leaderboard table */}
      <div className="card-surface overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-400/12 px-5 py-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#FFD166]" />
            <h2 className="font-display text-base font-bold text-white">Competitive Leaderboard</h2>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg border border-slate-400/20 bg-[#0B1020]/60 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-[#39D5C8]/45 hover:text-white"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[#94A3B8]">Loading rankings…</div>
        ) : leaderboard.length === 0 ? (
          <div className="py-12 text-center">
            <Swords className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-2 text-sm font-semibold text-white">No ranked matches yet</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Complete a 1v1 duel to claim the #1 spot on the leaderboard.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-400/10 text-[11px] uppercase tracking-wider text-[#94A3B8]">
                  <th className="px-5 py-3 font-semibold">Rank</th>
                  <th className="px-4 py-3 font-semibold">Player</th>
                  <th className="px-4 py-3 font-semibold">W–L–D</th>
                  <th className="px-4 py-3 font-semibold">Win Rate</th>
                  <th className="px-4 py-3 font-semibold">Streak</th>
                  <th className="px-4 py-3 font-semibold">Words</th>
                  <th className="px-5 py-3 text-right font-semibold">Total Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {leaderboard.map((row, idx) => {
                  const isMe = row.id === myPlayerId;
                  const winRate =
                    row.matches_played > 0
                      ? Math.round((row.wins / row.matches_played) * 100)
                      : 0;
                  return (
                    <tr
                      key={row.id}
                      className={isMe ? 'bg-[#7C5CFC]/12' : 'hover:bg-slate-800/35'}
                    >
                      <td className="px-5 py-3 font-mono font-bold">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#FFD166]">
                            <Award className="h-4 w-4" /> #1
                          </span>
                        ) : idx === 1 ? (
                          <span className="text-slate-200">#2</span>
                        ) : idx === 2 ? (
                          <span className="text-[#F59E0B]">#3</span>
                        ) : (
                          <span className="text-[#94A3B8]">#{idx + 1}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-base"
                            style={{ backgroundColor: `${row.avatar_color}25` }}
                          >
                            {row.avatar_emoji}
                          </span>
                          <span className="font-semibold text-white">
                            {row.display_name}
                            {isMe && <span className="ml-1.5 text-xs text-[#A78BFA]">(You)</span>}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <span className="text-[#34D399]">{row.wins}</span>–
                        <span className="text-[#FB7185]">{row.losses}</span>–
                        <span className="text-slate-400">{row.draws}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#39D5C8] tabular-nums">
                        {winRate}%
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <span className="text-[#FFD166]">{row.current_streak}</span>
                        <span className="text-slate-500"> / {row.best_streak}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-300 tabular-nums">
                        {formatNumber(row.total_words)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-[#FFD166] tabular-nums">
                        {formatNumber(row.total_score)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
