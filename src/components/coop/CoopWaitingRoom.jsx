import React, { useState } from 'react';
import {
  Check,
  Copy,
  LogOut,
  Play,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DIFFICULTY_LIST } from '../../data/difficulties.js';
import { CATEGORIES, RANDOM_CATEGORY } from '../../data/categories.js';
import CoopChat from './CoopChat.jsx';

export default function CoopWaitingRoom({
  room,
  myPlayerId,
  busy,
  error,
  onUpdateSettings,
  onStartGame,
  onSendChat,
  onLeave,
}) {
  const [copied, setCopied] = useState(false);
  const canStart = room.players.length === 2;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        {/* Room card */}
        <div className="card-surface rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#39D5C8]">
                Cooperative Lobby
              </p>
              <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
                {canStart ? 'Team Ready to Play!' : 'Waiting for Your Teammate'}
              </h1>
            </div>

            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#0B1020]/60 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-[#FB7185]/45 hover:text-[#FB7185]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave
            </button>
          </div>

          {/* Copyable room code */}
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#7C5CFC]/35 bg-[#7C5CFC]/10 p-5 sm:flex-row">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C4B5FD]">
                Room Code
              </p>
              <p
                data-testid="room-code-display"
                className="mt-1 font-mono text-3xl font-extrabold tracking-[0.28em] text-white sm:text-4xl"
              >
                {room.code}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="btn-secondary w-full px-4 py-2.5 text-xs sm:w-auto"
            >
              {copied ? <Check className="h-4 w-4 text-[#34D399]" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Code Copied!' : 'Copy Code'}
            </button>
          </div>

          {/* Players */}
          <div className="mt-6">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
              <Users className="h-4 w-4" />
              Team ({room.players.length}/2)
            </h2>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[0, 1].map((slotIdx) => {
                const player = room.players[slotIdx];
                if (!player) {
                  return (
                    <div
                      key={slotIdx}
                      className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-500/35 bg-[#0B1020]/40 p-4"
                    >
                      <span className="h-10 w-10 animate-pulse rounded-xl bg-slate-800/80" />
                      <div>
                        <p className="text-sm font-semibold text-slate-400">Open Spot</p>
                        <p className="text-xs text-slate-500">Share code to invite</p>
                      </div>
                    </div>
                  );
                }
                const isMe = player.id === myPlayerId;
                return (
                  <div
                    key={player.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-400/20 bg-[#121A2B]/85 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold text-white"
                        style={{ backgroundColor: player.color }}
                      >
                        {player.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {player.name}{' '}
                          {isMe && <span className="text-xs font-medium text-[#94A3B8]">(You)</span>}
                        </p>
                        <p className="text-xs text-[#94A3B8]">
                          {player.isHost ? 'Room Host' : 'Teammate'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        player.connected
                          ? 'bg-[#34D399]/15 text-[#34D399]'
                          : 'bg-[#FFD166]/15 text-[#FFD166]'
                      }`}
                    >
                      {player.connected ? (
                        <Wifi className="h-3 w-3" />
                      ) : (
                        <WifiOff className="h-3 w-3" />
                      )}
                      {player.connected ? 'Online' : 'Offline'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shared puzzle settings */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="wait-diff" className="block text-xs font-semibold text-[#94A3B8]">
                Shared Difficulty
              </label>
              <select
                id="wait-diff"
                value={room.difficulty}
                onChange={(e) => onUpdateSettings({ difficulty: e.target.value })}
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
              <label htmlFor="wait-cat" className="block text-xs font-semibold text-[#94A3B8]">
                Shared Category
              </label>
              <select
                id="wait-cat"
                value={room.category}
                onChange={(e) => onUpdateSettings({ category: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3 py-2.5 text-sm text-white focus:border-[#39D5C8] focus:outline-none"
              >
                {[...CATEGORIES, RANDOM_CATEGORY].map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/12 px-3.5 py-2 text-xs font-semibold text-[#FECDD3]">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={!canStart || busy}
            onClick={() => onStartGame({ difficulty: room.difficulty, category: room.category })}
            data-testid="coop-start-btn"
            className="btn-primary mt-6 w-full py-3.5 text-sm disabled:opacity-45"
          >
            <Play className="h-4 w-4" />
            {canStart
              ? busy
                ? 'Generating Shared Grid…'
                : 'Start Playing Together'
              : 'Waiting for 2nd Player…'}
          </button>
        </div>

        {/* Chat panel */}
        <CoopChat
          messages={room.chat || []}
          myPlayerId={myPlayerId}
          onSend={onSendChat}
          defaultOpen
        />
      </div>
    </div>
  );
}
