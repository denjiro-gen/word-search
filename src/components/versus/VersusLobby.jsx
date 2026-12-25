import React, { useState } from 'react';
import {
  ArrowRight,
  Clock,
  LogIn,
  PlusCircle,
  Swords,
  Trophy,
} from 'lucide-react';
import { DIFFICULTY_LIST } from '../../data/difficulties.js';
import { CATEGORIES, RANDOM_CATEGORY } from '../../data/categories.js';
import { AVATAR_OPTIONS, getVersusTimeLimit } from '../../engine/versusEngine.js';
import VersusSetupNotice from './VersusSetupNotice.jsx';
import VersusLeaderboard from './VersusLeaderboard.jsx';
import VersusMatchHistory from './VersusMatchHistory.jsx';

export default function VersusLobby({
  configured,
  profile,
  initialCode = '',
  defaultDifficulty = 'medium',
  defaultCategory = 'animals',
  busy,
  error,
  myPlayerId,
  myRecord,
  leaderboard,
  history,
  statsLoading,
  onProfileChange,
  onCreateRoom,
  onJoinRoom,
  onRefreshStats,
}) {
  const [tab, setTab] = useState('arena'); // 'arena' | 'leaderboard' | 'history'
  const [difficulty, setDifficulty] = useState(defaultDifficulty);
  const [category, setCategory] = useState(defaultCategory);
  const [joinCode, setJoinCode] = useState(initialCode);

  const handleCreate = (e) => {
    e.preventDefault();
    onCreateRoom({ difficulty, category });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    onJoinRoom(joinCode.trim().toUpperCase());
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      {/* Banner */}
      <div className="card-surface rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FB7185]/35 bg-[#FB7185]/12 px-3 py-1 text-xs font-bold text-[#FDA4AF]">
              <Swords className="h-3.5 w-3.5" />
              1v1 Competitive Arena
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Race Head-to-Head on the Same Grid
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#94A3B8]">
              Identical puzzle, live rival cursor, first-come word claims validated securely in
              Supabase, synchronized countdown, fair tie-breaking, and ranked leaderboards.
            </p>
          </div>

          {/* Sub-tabs */}
          <div className="inline-flex rounded-2xl border border-slate-400/15 bg-[#0B1020]/70 p-1">
            {[
              { id: 'arena', label: 'Arena', icon: Swords },
              { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
              { id: 'history', label: 'History', icon: Clock },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  if (id !== 'arena') onRefreshStats?.();
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                  tab === id
                    ? 'bg-[#7C5CFC] text-white shadow-accent'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!configured && (
        <div className="mt-6">
          <VersusSetupNotice />
        </div>
      )}

      {tab === 'arena' && configured && (
        <div className="mt-6 space-y-6">
          {/* Challenger identity & avatar picker */}
          <div className="card-surface rounded-3xl p-5 sm:p-6">
            <div className="grid gap-5 md:grid-cols-[minmax(0,280px)_1fr] md:items-center">
              <div>
                <label htmlFor="versus-name" className="block text-xs font-semibold text-[#94A3B8]">
                  Challenger Name
                </label>
                <input
                  id="versus-name"
                  data-testid="versus-player-name"
                  type="text"
                  maxLength={24}
                  value={profile.displayName}
                  onChange={(e) => onProfileChange({ displayName: e.target.value })}
                  placeholder="Enter your battle tag"
                  className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/75 px-4 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:border-[#FB7185] focus:outline-none"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-[#94A3B8]">Select Avatar</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {AVATAR_OPTIONS.map((opt) => {
                    const active = profile.avatarEmoji === opt.emoji;
                    return (
                      <button
                        key={opt.emoji}
                        type="button"
                        onClick={() =>
                          onProfileChange({ avatarEmoji: opt.emoji, avatarColor: opt.color })
                        }
                        aria-label={`Avatar ${opt.label}`}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl transition-transform ${
                          active ? 'scale-110 ring-2 ring-white' : 'opacity-75 hover:opacity-100 hover:scale-105'
                        }`}
                        style={{ backgroundColor: `${opt.color}30`, border: `1px solid ${opt.color}66` }}
                      >
                        {opt.emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#FB7185]/45 bg-[#FB7185]/12 px-4 py-2.5 text-xs font-semibold text-[#FECDD3] sm:text-sm"
              >
                {error}
              </div>
            )}
          </div>

          {/* Create & Join */}
          <div className="grid gap-5 md:grid-cols-2">
            <form onSubmit={handleCreate} className="card-surface flex flex-col justify-between rounded-3xl p-6">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7C5CFC]/20 text-[#A78BFA]">
                  <PlusCircle className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">
                  Create Private Match
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Generate a room code &amp; shareable invite link for your opponent.
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="versus-diff" className="block text-xs font-semibold text-[#94A3B8]">
                      Difficulty
                    </label>
                    <select
                      id="versus-diff"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3 py-2.5 text-sm text-white focus:border-[#7C5CFC] focus:outline-none"
                    >
                      {DIFFICULTY_LIST.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.gridSize}×{d.gridSize}, {getVersusTimeLimit(d.id) / 60}m)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="versus-cat" className="block text-xs font-semibold text-[#94A3B8]">
                      Category
                    </label>
                    <select
                      id="versus-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3 py-2.5 text-sm text-white focus:border-[#7C5CFC] focus:outline-none"
                    >
                      {[...CATEGORIES, RANDOM_CATEGORY].map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                data-testid="versus-create-btn"
                className="btn-primary mt-6 w-full py-3 text-sm disabled:opacity-50"
              >
                <Swords className="h-4 w-4" />
                {busy ? 'Creating Room…' : 'Create 1v1 Room'}
              </button>
            </form>

            <form onSubmit={handleJoin} className="card-surface flex flex-col justify-between rounded-3xl p-6">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FB7185]/20 text-[#FDA4AF]">
                  <LogIn className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">
                  Join Match by Code
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Enter your rival&apos;s 6-character code or click their invite link directly.
                </p>

                <div className="mt-5">
                  <label htmlFor="versus-join-code" className="block text-xs font-semibold text-[#94A3B8]">
                    Match Code
                  </label>
                  <input
                    id="versus-join-code"
                    data-testid="versus-join-code"
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) =>
                      setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                    }
                    placeholder="e.g. X9K4T2"
                    className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-4 py-3 text-center font-mono text-xl font-extrabold tracking-[0.28em] text-[#FDA4AF] placeholder-slate-600 focus:border-[#FB7185] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy || joinCode.length < 4}
                data-testid="versus-join-btn"
                className="btn-secondary mt-6 w-full border-[#FB7185]/45 py-3 text-sm text-[#FFE4E6] hover:border-[#FB7185] disabled:opacity-45"
              >
                <span>{busy ? 'Joining…' : 'Enter Arena'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'leaderboard' && configured && (
        <div className="mt-6">
          <VersusLeaderboard
            leaderboard={leaderboard}
            myPlayerId={myPlayerId}
            myRecord={myRecord}
            loading={statsLoading}
            onRefresh={onRefreshStats}
          />
        </div>
      )}

      {tab === 'history' && configured && (
        <div className="mt-6">
          <VersusMatchHistory
            history={history}
            myPlayerId={myPlayerId}
            loading={statsLoading}
          />
        </div>
      )}
    </div>
  );
}
