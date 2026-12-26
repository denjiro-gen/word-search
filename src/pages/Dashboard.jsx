import React, { Suspense, lazy } from 'react';
import {
  Atom,
  BarChart3,
  Clock,
  Code2,
  Flame,
  Gamepad2,
  Globe2,
  Orbit,
  PawPrint,
  Shuffle,
  Sparkles,
  Swords,
  Trees,
  Trophy,
  Users,
  Utensils,
  Cpu,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Music,
  Navigation,
  Waves,
} from 'lucide-react';
import { CATEGORIES, RANDOM_CATEGORY, getCategoryById } from '../data/categories.js';
import { DIFFICULTY_LIST, clampWordCount, getDifficultyConfig } from '../data/difficulties.js';
import { useGameStore } from '../store/gameStore.js';
import { computeLevelFromXp } from '../engine/gamificationEngine.js';
import { formatNumber, formatRelativeDate, formatTime } from '../utils/helpers.js';

const DashboardThreeAccent = lazy(() => import('../components/DashboardThreeAccent.jsx'));

const CATEGORY_ICONS = {
  PawPrint,
  Cpu,
  Atom,
  Trees,
  Utensils,
  Globe2,
  Trophy,
  Orbit,
  Code2,
  Sparkles,
  Shuffle,
  Waves,
  Music,
  Crown,
  Compass,
};

export default function Dashboard() {
  const profile = useGameStore((s) => s.profile);
  const stats = useGameStore((s) => s.stats);
  const history = useGameStore((s) => s.history);
  const selectedDifficulty = useGameStore((s) => s.selectedDifficulty);
  const selectedCategory = useGameStore((s) => s.selectedCategory);
  const selectedWordCount = useGameStore((s) => s.selectedWordCount);
  const gamification = useGameStore((s) => s.gamification);
  const setSelectionOptions = useGameStore((s) => s.setSelectionOptions);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const navigate = useGameStore((s) => s.navigate);

  const allCategories = [...CATEGORIES, RANDOM_CATEGORY];
  const activeDiff = getDifficultyConfig(selectedDifficulty);
  const activeCat = getCategoryById(selectedCategory);
  const safeWordCount = clampWordCount(selectedDifficulty, selectedWordCount);
  const levelInfo = computeLevelFromXp(gamification.xp);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Welcome hero banner */}
      <div className="card-surface flex flex-col justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#39D5C8]">
            Game Dashboard
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Welcome back, <span className="text-gradient">{profile.name}</span>
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Ready for your next puzzle? Select a difficulty and category below to generate a fresh,
            verified WordHunt 3D grid.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                startNewGame({
                  difficulty: selectedDifficulty,
                  category: selectedCategory,
                  wordCount: safeWordCount,
                })
              }
              className="btn-primary px-6 py-3 text-sm"
              data-testid="dashboard-play-btn"
            >
              <Gamepad2 className="h-4 w-4" />
              Play {activeDiff.name} ({safeWordCount}w) · {activeCat.name}
            </button>
            <button
              type="button"
              onClick={() => navigate('coop')}
              data-testid="dashboard-play-together-btn"
              className="btn-secondary border-[#39D5C8]/40 px-5 py-3 text-sm text-[#CCFBF1] hover:border-[#39D5C8]"
            >
              <Users className="h-4 w-4 text-[#39D5C8]" />
              Play Together
            </button>
            <button
              type="button"
              onClick={() => navigate('versus')}
              data-testid="dashboard-versus-btn"
              className="btn-secondary border-[#FB7185]/45 px-5 py-3 text-sm text-[#FFE4E6] hover:border-[#FB7185]"
            >
              <Swords className="h-4 w-4 text-[#FB7185]" />
              1v1 Versus
            </button>
            <button
              type="button"
              onClick={() => navigate('stats')}
              className="btn-secondary px-5 py-3 text-sm"
            >
              <BarChart3 className="h-4 w-4" />
              View Statistics
            </button>
          </div>
        </div>

        <div className="hidden sm:block">
          <Suspense fallback={null}>
            <DashboardThreeAccent reducedMotion={profile.reducedMotion} />
          </Suspense>
        </div>
      </div>

      {/* Key metrics + Progression strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <div className="card-surface rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-medium">Level {levelInfo.level}</span>
            <Sparkles className="h-4 w-4 text-[#7C5CFC]" />
          </div>
          <p className="mt-1 truncate text-sm font-bold text-white">{levelInfo.title}</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B1020]/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#39D5C8]"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>

        <div className="card-surface rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-medium">Coins</span>
            <Coins className="h-4 w-4 text-[#FFD166]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#FFD166] tabular-nums">
            {formatNumber(gamification.coins)}
          </p>
        </div>

        <div className="card-surface rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-medium">Miles</span>
            <Navigation className="h-4 w-4 text-[#39D5C8]" />
          </div>
          <p className="mt-2 font-display text-xl font-extrabold text-[#39D5C8] tabular-nums sm:text-2xl">
            {formatNumber(gamification.totalMiles)}
          </p>
        </div>

        <div className="card-surface rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#94A3B8]">
            <span className="text-xs font-medium">Daily Streak</span>
            <Flame className="h-4 w-4 text-[#F97316]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white tabular-nums">
            {gamification.dailyStreak} <span className="text-xs font-medium text-[#94A3B8]">days</span>
          </p>
        </div>
      </div>

      {/* Difficulty selector */}
      <section className="mt-8">
        <h2 className="font-display text-lg font-bold text-white">1. Choose Difficulty &amp; Word Count</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DIFFICULTY_LIST.map((diff) => {
            const active = selectedDifficulty === diff.id;
            return (
              <button
                key={diff.id}
                type="button"
                data-testid={`difficulty-option-${diff.id}`}
                onClick={() => setSelectionOptions({ difficulty: diff.id })}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-[#7C5CFC] bg-[#7C5CFC]/15 shadow-accent'
                    : 'border-slate-400/15 bg-[#182338]/75 hover:border-slate-300/35'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-white">
                    {diff.name}
                  </span>
                  <span
                    className="rounded-md px-2 py-0.5 font-mono text-[11px] font-bold"
                    style={{
                      backgroundColor: `${diff.color}22`,
                      color: diff.color,
                    }}
                  >
                    {diff.minWordCount}–{diff.maxWordCount}w
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#94A3B8]">
                  Auto-sized grid · {diff.maxHints} hints · {diff.milesMultiplier}× miles
                </p>
              </button>
            );
          })}
        </div>

        {/* Configurable word count slider */}
        <div className="card-surface mt-4 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-white">
              Target Word Count:{' '}
              <span className="font-mono text-[#39D5C8]">{safeWordCount} words</span>
            </p>
            <p className="text-xs text-[#94A3B8]">
              Grid size &amp; XP/coin rewards automatically scale for {activeDiff.name} ({activeDiff.minWordCount}–{activeDiff.maxWordCount} words).
            </p>
          </div>
          <div className="flex w-full items-center gap-3 sm:max-w-xs">
            <span className="font-mono text-xs text-[#94A3B8]">{activeDiff.minWordCount}</span>
            <input
              type="range"
              aria-label="Target word count"
              data-testid="word-count-slider"
              min={activeDiff.minWordCount}
              max={activeDiff.maxWordCount}
              value={safeWordCount}
              onChange={(e) => setSelectionOptions({ wordCount: Number(e.target.value) })}
              className="h-2 flex-1 cursor-pointer accent-[#7C5CFC]"
            />
            <span className="font-mono text-xs text-[#94A3B8]">{activeDiff.maxWordCount}</span>
          </div>
        </div>
      </section>

      {/* Category selector */}
      <section className="mt-8">
        <h2 className="font-display text-lg font-bold text-white">2. Choose Category</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {allCategories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon] || Sparkles;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-testid={`category-option-${cat.id}`}
                onClick={() => setSelectionOptions({ category: cat.id })}
                className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-[#39D5C8] bg-[#39D5C8]/12'
                    : 'border-slate-400/12 bg-[#182338]/70 hover:border-slate-300/30'
                }`}
              >
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${cat.color}20`,
                    color: cat.color,
                  }}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <p className="mt-2.5 text-xs font-bold text-white sm:text-sm">{cat.name}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent game history */}
      <section className="mt-10 pb-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Recent Game History</h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('stats')}
              className="text-xs font-semibold text-[#39D5C8] hover:underline"
            >
              See full analytics
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="card-surface mt-3 rounded-2xl p-8 text-center">
            <Clock className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-3 text-sm font-semibold text-white">No games completed yet</p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Start your first WordHunt 3D round to track your progress and high scores here.
            </p>
          </div>
        ) : (
          <div className="card-surface mt-3 overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-400/12 text-xs uppercase tracking-wider text-[#94A3B8]">
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Difficulty</th>
                  <th className="px-4 py-3 font-semibold">Words</th>
                  <th className="px-4 py-3 font-semibold">Score</th>
                  <th className="px-4 py-3 font-semibold">Time</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {history.slice(0, 8).map((rec) => {
                  const diff = getDifficultyConfig(rec.difficulty);
                  const cat = getCategoryById(rec.category);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-800/35">
                      <td className="px-4 py-3 font-semibold text-white">{cat.name}</td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded-md px-2 py-0.5 text-xs font-bold"
                          style={{ backgroundColor: `${diff.color}20`, color: diff.color }}
                        >
                          {diff.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-200">
                        {rec.wordsFound}/{rec.totalWords}
                      </td>
                      <td className="px-4 py-3 font-bold tabular-nums text-[#FFD166]">
                        {formatNumber(rec.score)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-300">
                        {formatTime(rec.elapsedSeconds)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            rec.completed
                              ? 'bg-[#34D399]/15 text-[#34D399]'
                              : 'bg-[#FB7185]/15 text-[#FB7185]'
                          }`}
                        >
                          {rec.completed ? 'Completed' : 'Time Up'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-[#94A3B8]">
                        {formatRelativeDate(rec.date)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
