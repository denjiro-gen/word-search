import React, { useMemo, useState } from 'react';
import {
  Check,
  Save,
  Trash2,
  User,
  Volume2,
  VolumeX,
  Accessibility,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import { DIFFICULTY_LIST } from '../data/difficulties.js';
import { CATEGORIES, RANDOM_CATEGORY, getCategoryById } from '../data/categories.js';
import { computeAchievements, formatNumber, formatTime } from '../utils/helpers.js';
import AchievementBadge from '../components/AchievementBadge.jsx';

export default function ProfilePage() {
  const profile = useGameStore((s) => s.profile);
  const stats = useGameStore((s) => s.stats);
  const history = useGameStore((s) => s.history);
  const updateProfile = useGameStore((s) => s.updateProfile);
  const setSelectionOptions = useGameStore((s) => s.setSelectionOptions);
  const resetAllData = useGameStore((s) => s.resetAllData);

  const [nameInput, setNameInput] = useState(profile.name);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const achievements = useMemo(
    () => computeAchievements(stats, history),
    [stats, history]
  );

  const handleSaveName = (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Explorer';
    updateProfile({ name: cleaned });
    setNameInput(cleaned);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#7C5CFC]">
          Player Profile
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Settings &amp; Achievements
        </h1>
      </div>

      {/* Profile header card */}
      <div className="card-surface mt-6 rounded-3xl p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7C5CFC] to-[#39D5C8] text-white shadow-accent">
              <User className="h-8 w-8" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-white">{profile.name}</h2>
              <p className="text-xs text-[#94A3B8]">
                {formatNumber(stats.totalPoints)} lifetime pts · Best Streak:{' '}
                <strong className="text-[#FFD166]">{stats.highestStreak}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[#0B1020]/60 px-3 py-2">
              <p className="text-[10px] uppercase text-[#94A3B8]">Best Time</p>
              <p className="font-mono text-sm font-bold text-white">
                {stats.bestTimeSeconds !== null ? formatTime(stats.bestTimeSeconds) : '--:--'}
              </p>
            </div>
            <div className="rounded-xl bg-[#0B1020]/60 px-3 py-2">
              <p className="text-[10px] uppercase text-[#94A3B8]">Favorite</p>
              <p className="truncate text-sm font-bold text-[#39D5C8]">
                {getCategoryById(stats.favoriteCategory || 'animals').name}
              </p>
            </div>
            <div className="rounded-xl bg-[#0B1020]/60 px-3 py-2">
              <p className="text-[10px] uppercase text-[#94A3B8]">Completed</p>
              <p className="font-display text-sm font-bold text-[#34D399]">
                {stats.gamesCompleted}
              </p>
            </div>
          </div>
        </div>

        {/* Name form */}
        <form onSubmit={handleSaveName} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label htmlFor="player-name" className="block text-xs font-semibold text-[#94A3B8]">
              Player Name
            </label>
            <input
              id="player-name"
              type="text"
              maxLength={24}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/70 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#39D5C8] focus:outline-none"
              placeholder="Enter your player name"
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full px-5 py-2.5 text-sm sm:w-auto">
              {savedNotice ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {savedNotice ? 'Saved' : 'Save Name'}
            </button>
          </div>
        </form>
      </div>

      {/* Preferences */}
      <div className="card-surface mt-6 rounded-3xl p-6">
        <h2 className="font-display text-lg font-bold text-white">Game Preferences</h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-difficulty" className="block text-xs font-semibold text-[#94A3B8]">
              Default Difficulty
            </label>
            <select
              id="pref-difficulty"
              value={profile.preferredDifficulty}
              onChange={(e) => setSelectionOptions({ difficulty: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#39D5C8] focus:outline-none"
            >
              {DIFFICULTY_LIST.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.gridSize}×{d.gridSize})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pref-category" className="block text-xs font-semibold text-[#94A3B8]">
              Default Category
            </label>
            <select
              id="pref-category"
              value={profile.preferredCategory}
              onChange={(e) => setSelectionOptions({ category: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#39D5C8] focus:outline-none"
            >
              {[...CATEGORIES, RANDOM_CATEGORY].map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => updateProfile({ soundEnabled: !profile.soundEnabled })}
            className="flex items-center justify-between rounded-2xl border border-slate-400/15 bg-[#0B1020]/55 px-4 py-3 text-left transition-colors hover:border-[#39D5C8]/40"
          >
            <span className="flex items-center gap-3">
              {profile.soundEnabled ? (
                <Volume2 className="h-5 w-5 text-[#39D5C8]" />
              ) : (
                <VolumeX className="h-5 w-5 text-slate-500" />
              )}
              <span>
                <span className="block text-sm font-semibold text-white">Sound Effects</span>
                <span className="text-xs text-[#94A3B8]">Clicks, discoveries, and win fanfare</span>
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                profile.soundEnabled
                  ? 'bg-[#34D399]/15 text-[#34D399]'
                  : 'bg-slate-700/60 text-slate-400'
              }`}
            >
              {profile.soundEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateProfile({ reducedMotion: !profile.reducedMotion })}
            className="flex items-center justify-between rounded-2xl border border-slate-400/15 bg-[#0B1020]/55 px-4 py-3 text-left transition-colors hover:border-[#7C5CFC]/40"
          >
            <span className="flex items-center gap-3">
              <Accessibility className="h-5 w-5 text-[#7C5CFC]" />
              <span>
                <span className="block text-sm font-semibold text-white">Reduced Motion</span>
                <span className="text-xs text-[#94A3B8]">Disable 3D backgrounds &amp; heavy motion</span>
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                profile.reducedMotion
                  ? 'bg-[#FFD166]/20 text-[#FFD166]'
                  : 'bg-slate-700/60 text-slate-400'
              }`}
            >
              {profile.reducedMotion ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Achievements */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">All Achievements</h2>
          <span className="text-xs font-semibold text-[#94A3B8]">
            {achievements.filter((a) => a.unlocked).length} / {achievements.length} unlocked
          </span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {achievements.map((ach) => (
            <AchievementBadge key={ach.id} achievement={ach} />
          ))}
        </div>
      </section>

      {/* Danger zone */}
      <div className="mt-8 rounded-2xl border border-[#FB7185]/25 bg-[#FB7185]/5 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-bold text-white">Reset Local Progress</h3>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Clear all saved statistics, game history, and preferences from LocalStorage.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/15 px-4 py-2 text-xs font-semibold text-[#FDA4AF] hover:bg-[#FB7185]/25"
            >
              <Trash2 className="h-4 w-4" />
              Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmReset(false);
                }}
                className="rounded-xl bg-[#FB7185] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-slate-500/30 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
