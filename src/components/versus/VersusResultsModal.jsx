import React, { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { LogOut, RotateCcw, Scale, Swords, Trophy } from 'lucide-react';
import { formatNumber, formatTime } from '../../utils/helpers.js';

const CelebrationThree = lazy(() => import('../CelebrationThree.jsx'));

const REASON_COPY = {
  score: 'Decided by highest score',
  words: 'Tie-break: most correctly discovered words',
  time: 'Tie-break: fastest final word discovery time',
  draw: 'Exact dead heat — score, words & time tied!',
};

export default function VersusResultsModal({
  room,
  host,
  guest,
  hostStats,
  guestStats,
  myPlayerId,
  reducedMotion,
  onRematch,
  onLeave,
}) {
  const isDraw = !room.winner_id;
  const didIWin = room.winner_id === myPlayerId;
  const winner = room.winner_id === host.id ? host : room.winner_id === guest.id ? guest : null;
  const amHost = room.host_id === myPlayerId;
  const myRematchReady = amHost ? room.rematch_host_ready : room.rematch_guest_ready;
  const oppRematchReady = amHost ? room.rematch_guest_ready : room.rematch_host_ready;

  const durationSeconds = room.starts_at && room.completed_at
    ? Math.max(1, Math.round((new Date(room.completed_at) - new Date(room.starts_at)) / 1000))
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1020]/84 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="1v1 match results"
    >
      <motion.div
        initial={{ scale: 0.9, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 250, damping: 22 }}
        className="card-surface relative w-full max-w-xl overflow-hidden rounded-3xl p-6 text-center sm:p-8"
      >
        {(didIWin || isDraw) && (
          <Suspense fallback={null}>
            <CelebrationThree reducedMotion={reducedMotion} />
          </Suspense>
        )}

        <div className="relative z-10">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ring-1 ${
              isDraw
                ? 'bg-[#39D5C8]/20 text-[#39D5C8] ring-[#39D5C8]/40'
                : didIWin
                ? 'bg-[#FFD166]/20 text-[#FFD166] ring-[#FFD166]/45'
                : 'bg-[#FB7185]/20 text-[#FB7185] ring-[#FB7185]/45'
            }`}
          >
            {isDraw ? <Scale className="h-8 w-8" /> : didIWin ? <Trophy className="h-8 w-8" /> : <Swords className="h-8 w-8" />}
          </div>

          <h2 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">
            {isDraw ? 'It’s a Draw!' : didIWin ? 'Victory!' : `${winner?.display_name} Wins!`}
          </h2>
          <p className="mt-1 text-xs font-semibold text-[#94A3B8] sm:text-sm">
            {REASON_COPY[room.win_reason] || 'Match completed'}
          </p>

          {/* Side-by-side results */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              { player: host, stats: hostStats, accent: '#7C5CFC' },
              { player: guest, stats: guestStats, accent: '#FB7185' },
            ].map(({ player, stats, accent }) => {
              const isWinner = room.winner_id === player.id;
              return (
                <div
                  key={player.id}
                  className={`rounded-2xl border p-4 text-left ${
                    isWinner
                      ? 'border-[#FFD166]/55 bg-[#FFD166]/10'
                      : 'border-slate-400/15 bg-[#0B1020]/65'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-xl"
                        style={{ backgroundColor: `${accent}30` }}
                      >
                        {player.avatar_emoji}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{player.display_name}</p>
                        {isWinner && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFD166]">
                            Winner
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-xl font-extrabold text-white tabular-nums">
                      {formatNumber(stats.score)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-400/12 pt-2.5 text-xs text-[#94A3B8]">
                    <span>
                      Words: <strong className="text-white">{stats.words}</strong>
                    </span>
                    <span>
                      Last Claim:{' '}
                      <strong className="font-mono text-white">
                        {stats.lastClaimMs !== null ? `${(stats.lastClaimMs / 1000).toFixed(1)}s` : '—'}
                      </strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-xs text-[#94A3B8]">
            Completion Time: <strong className="font-mono text-white">{formatTime(durationSeconds)}</strong>
          </p>

          {oppRematchReady && !myRematchReady && (
            <div className="mt-3 rounded-xl border border-[#39D5C8]/40 bg-[#39D5C8]/12 px-3 py-2 text-xs font-semibold text-[#99F6E4]">
              Your opponent wants a rematch!
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onRematch}
              disabled={myRematchReady}
              className="btn-primary flex-1 py-3 text-sm disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" />
              {myRematchReady ? 'Waiting for Opponent…' : 'Rematch'}
            </button>
            <button type="button" onClick={onLeave} className="btn-secondary flex-1 py-3 text-sm">
              <LogOut className="h-4 w-4" />
              Back to Arena
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
