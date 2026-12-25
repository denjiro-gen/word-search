import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Link2,
  LogOut,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { DIFFICULTY_LIST } from '../../data/difficulties.js';
import { CATEGORIES, RANDOM_CATEGORY } from '../../data/categories.js';
import { buildVersusInviteUrl, getVersusTimeLimit } from '../../engine/versusEngine.js';

export default function VersusWaitingRoom({
  room,
  playersMap,
  myPlayerId,
  busy,
  error,
  onUpdateSettings,
  onToggleReady,
  onLeave,
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isHost = room.host_id === myPlayerId;
  const host = playersMap[room.host_id] || {
    display_name: 'Host',
    avatar_emoji: '⚡',
    avatar_color: '#7C5CFC',
    wins: 0,
    losses: 0,
  };
  const guest = room.guest_id
    ? playersMap[room.guest_id] || {
        display_name: 'Challenger',
        avatar_emoji: '🔥',
        avatar_color: '#FB7185',
        wins: 0,
        losses: 0,
      }
    : null;

  const amReady = isHost ? room.host_ready : room.guest_ready;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(buildVersusInviteUrl(room.code));
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      <div className="card-surface rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#FB7185]">
              Private 1v1 Match Lobby
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
              {guest ? 'Both Challengers Ready Up!' : 'Waiting for an Opponent…'}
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

        {/* Code + Invite link */}
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-[#7C5CFC]/35 bg-[#7C5CFC]/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
              Room Code
            </p>
            <p className="mt-0.5 font-mono text-3xl font-extrabold tracking-[0.28em] text-white sm:text-4xl">
              {room.code}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleCopyCode} className="btn-secondary px-4 py-2 text-xs">
              {copiedCode ? <Check className="h-4 w-4 text-[#34D399]" /> : <Copy className="h-4 w-4" />}
              {copiedCode ? 'Copied' : 'Copy Code'}
            </button>
            <button type="button" onClick={handleCopyLink} className="btn-primary px-4 py-2 text-xs">
              {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              {copiedLink ? 'Invite Link Copied!' : 'Copy Invite Link'}
            </button>
          </div>
        </div>

        {/* Face-off cards */}
        <div className="mt-6 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
          {/* Host */}
          <div
            className={`rounded-2xl border p-5 text-center transition-all ${
              room.host_ready
                ? 'border-[#34D399]/60 bg-[#34D399]/10'
                : 'border-[#7C5CFC]/35 bg-[#121A2B]/85'
            }`}
          >
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-3xl"
              style={{ backgroundColor: `${host.avatar_color}30`, border: `2px solid ${host.avatar_color}` }}
            >
              {host.avatar_emoji}
            </div>
            <p className="mt-3 font-display text-base font-bold text-white">
              {host.display_name}
              {room.host_id === myPlayerId && (
                <span className="ml-1.5 text-xs font-medium text-[#A78BFA]">(You)</span>
              )}
            </p>
            <p className="text-xs text-[#94A3B8]">
              Host · {host.wins}W–{host.losses}L
            </p>
            <div className="mt-3">
              {room.host_ready ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/20 px-3 py-1 text-xs font-bold text-[#34D399]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                </span>
              ) : (
                <span className="inline-flex rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-400">
                  Not Ready
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#FB7185]/40 bg-[#FB7185]/15 font-display text-xs font-extrabold text-[#FDA4AF]">
              VS
            </span>
          </div>

          {/* Guest */}
          {guest ? (
            <div
              className={`rounded-2xl border p-5 text-center transition-all ${
                room.guest_ready
                  ? 'border-[#34D399]/60 bg-[#34D399]/10'
                  : 'border-[#FB7185]/35 bg-[#121A2B]/85'
              }`}
            >
              <div
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-3xl"
                style={{ backgroundColor: `${guest.avatar_color}30`, border: `2px solid ${guest.avatar_color}` }}
              >
                {guest.avatar_emoji}
              </div>
              <p className="mt-3 font-display text-base font-bold text-white">
                {guest.display_name}
                {room.guest_id === myPlayerId && (
                  <span className="ml-1.5 text-xs font-medium text-[#FDA4AF]">(You)</span>
                )}
              </p>
              <p className="text-xs text-[#94A3B8]">
                Challenger · {guest.wins}W–{guest.losses}L
              </p>
              <div className="mt-3">
                {room.guest_ready ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/20 px-3 py-1 text-xs font-bold text-[#34D399]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                  </span>
                ) : (
                  <span className="inline-flex rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-400">
                    Not Ready
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-500/35 bg-[#0B1020]/45 p-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/70">
                <Swords className="h-6 w-6 animate-pulse text-slate-500" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-300">Open Challenger Slot</p>
              <p className="mt-0.5 text-xs text-slate-500">Share code or invite link above</p>
            </div>
          )}
        </div>

        {/* Settings */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="wait-versus-diff" className="block text-xs font-semibold text-[#94A3B8]">
              Match Difficulty {!isHost && '(Host controls)'}
            </label>
            <select
              id="wait-versus-diff"
              disabled={!isHost}
              value={room.difficulty}
              onChange={(e) => onUpdateSettings({ difficulty: e.target.value, category: room.category })}
              className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3 py-2.5 text-sm text-white disabled:opacity-60"
            >
              {DIFFICULTY_LIST.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.gridSize}×{d.gridSize}, {getVersusTimeLimit(d.id) / 60}m)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="wait-versus-cat" className="block text-xs font-semibold text-[#94A3B8]">
              Category {!isHost && '(Host controls)'}
            </label>
            <select
              id="wait-versus-cat"
              disabled={!isHost}
              value={room.category}
              onChange={(e) => onUpdateSettings({ difficulty: room.difficulty, category: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3 py-2.5 text-sm text-white disabled:opacity-60"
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
          <div role="alert" className="mt-4 rounded-xl border border-[#FB7185]/45 bg-[#FB7185]/12 px-4 py-2 text-xs font-semibold text-[#FECDD3]">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            disabled={!guest || busy}
            onClick={() => onToggleReady(!amReady)}
            data-testid="versus-ready-btn"
            className={`w-full rounded-2xl py-3.5 text-sm font-bold transition-all disabled:opacity-45 sm:w-auto sm:min-w-[260px] ${
              amReady
                ? 'border border-[#34D399]/50 bg-[#34D399]/20 text-[#ECFDF5] hover:bg-[#34D399]/30'
                : 'btn-primary'
            }`}
          >
            {amReady ? '✓ Ready! (Click to Cancel)' : guest ? 'I’m Ready to Battle!' : 'Waiting for Opponent…'}
          </button>
          <p className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
            Match starts automatically with a synchronized 3-2-1 countdown when both players are ready.
          </p>
        </div>
      </div>
    </div>
  );
}
