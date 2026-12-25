import React, { useState } from 'react';
import {
  ArrowRight,
  HeartHandshake,
  LogIn,
  PlusCircle,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DIFFICULTY_LIST } from '../../data/difficulties.js';
import { CATEGORIES, RANDOM_CATEGORY } from '../../data/categories.js';

export default function CoopLobby({
  defaultName,
  defaultDifficulty,
  defaultCategory,
  connected,
  busy,
  error,
  onCreateRoom,
  onJoinRoom,
}) {
  const [playerName, setPlayerName] = useState(defaultName || 'Explorer');
  const [difficulty, setDifficulty] = useState(defaultDifficulty || 'medium');
  const [category, setCategory] = useState(defaultCategory || 'animals');
  const [joinCode, setJoinCode] = useState('');

  const handleCreate = (e) => {
    e.preventDefault();
    onCreateRoom({
      playerName: playerName.trim() || 'Explorer',
      difficulty,
      category,
    });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    onJoinRoom({
      playerName: playerName.trim() || 'Explorer',
      roomCode: joinCode.trim().toUpperCase(),
    });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      {/* Header banner */}
      <div className="card-surface rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#39D5C8]/30 bg-[#39D5C8]/10 px-3 py-1 text-xs font-semibold text-[#39D5C8]">
              <HeartHandshake className="h-3.5 w-3.5" />
              2-Player Cooperative Mode
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Play Together on One Shared Grid
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#94A3B8]">
              Team up in real time with a friend or family member. No competition, no individual
              scores — just one shared puzzle, live cursor teamwork, chat, and a shared victory!
            </p>
          </div>

          <div
            className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              connected
                ? 'border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]'
                : 'border-[#FFD166]/35 bg-[#FFD166]/10 text-[#FFD166]'
            }`}
          >
            {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connected ? 'Live Server Ready' : 'Connecting…'}
          </div>
        </div>

        {/* Shared display name input */}
        <div className="mt-6 max-w-sm">
          <label htmlFor="coop-player-name" className="block text-xs font-semibold text-[#94A3B8]">
            Your Display Name
          </label>
          <input
            id="coop-player-name"
            data-testid="coop-player-name"
            type="text"
            maxLength={20}
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Enter your name"
            className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/75 px-4 py-2.5 text-sm font-medium text-white placeholder-slate-500 focus:border-[#39D5C8] focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/12 px-4 py-2.5 text-xs font-semibold text-[#FECDD3] sm:text-sm"
          >
            {error}
          </div>
        )}
      </div>

      {/* Create & Join cards */}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {/* Create Room */}
        <form onSubmit={handleCreate} className="card-surface flex flex-col justify-between rounded-3xl p-6">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7C5CFC]/20 text-[#A78BFA]">
              <PlusCircle className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-white">Create a Room</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Generate a unique 6-character code and invite your teammate.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="coop-difficulty" className="block text-xs font-semibold text-[#94A3B8]">
                  Difficulty
                </label>
                <select
                  id="coop-difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3 py-2.5 text-sm text-white focus:border-[#7C5CFC] focus:outline-none"
                >
                  {DIFFICULTY_LIST.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.gridSize}×{d.gridSize}, {d.wordCount} words)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="coop-category" className="block text-xs font-semibold text-[#94A3B8]">
                  Category
                </label>
                <select
                  id="coop-category"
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
            disabled={busy || !connected}
            data-testid="create-room-btn"
            className="btn-primary mt-6 w-full py-3 text-sm disabled:opacity-50"
          >
            <Users className="h-4 w-4" />
            {busy ? 'Creating Room…' : 'Create Cooperative Room'}
          </button>
        </form>

        {/* Join Room */}
        <form onSubmit={handleJoin} className="card-surface flex flex-col justify-between rounded-3xl p-6">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#39D5C8]/20 text-[#39D5C8]">
              <LogIn className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-white">Join a Room</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Enter the room code shared by your partner to jump right into their puzzle.
            </p>

            <div className="mt-5">
              <label htmlFor="coop-room-code" className="block text-xs font-semibold text-[#94A3B8]">
                Room Code
              </label>
              <input
                id="coop-room-code"
                data-testid="join-code-input"
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="e.g. K7M4PX"
                className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-4 py-3 text-center font-mono text-xl font-extrabold tracking-[0.28em] text-[#39D5C8] placeholder-slate-600 focus:border-[#39D5C8] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || !connected || joinCode.length < 4}
            data-testid="join-room-btn"
            className="btn-secondary mt-6 w-full py-3 text-sm hover:border-[#39D5C8]/60 disabled:opacity-45"
          >
            <span>{busy ? 'Joining…' : 'Join Teammate'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
