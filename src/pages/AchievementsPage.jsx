import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Flame,
  Globe2,
  Grid3x3,
  HeartHandshake,
  Layers,
  Lock,
  MessageCircle,
  Navigation,
  Rocket,
  Search,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import { ACHIEVEMENT_TIERS } from '../data/gamification.js';
import { evaluateAchievements } from '../engine/gamificationEngine.js';
import { formatNumber } from '../utils/helpers.js';

const ICONS = {
  Award,
  BookOpen,
  Brain,
  Compass,
  Crown,
  Flame,
  Globe2,
  Grid3x3,
  HeartHandshake,
  Layers,
  MessageCircle,
  Navigation,
  Rocket,
  Search,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Zap,
};

export default function AchievementsPage() {
  const gamification = useGameStore((s) => s.gamification);
  const stats = useGameStore((s) => s.stats);
  const [tierFilter, setTierFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const mergedMetrics = useMemo(
    () => ({
      ...gamification.metrics,
      gamesCompleted: Math.max(gamification.metrics.gamesCompleted || 0, stats.gamesCompleted || 0),
      totalWordsFound: Math.max(gamification.metrics.totalWordsFound || 0, stats.totalWordsFound || 0),
      bestDailyStreak: Math.max(gamification.metrics.bestDailyStreak || 0, gamification.bestDailyStreak || 0),
      totalMiles: gamification.totalMiles || 0,
    }),
    [gamification, stats]
  );

  const { items } = useMemo(
    () => evaluateAchievements(mergedMetrics, gamification.unlockedAchievementIds),
    [mergedMetrics, gamification.unlockedAchievementIds]
  );

  const unlockedCount = items.filter((a) => a.unlocked).length;

  const filtered = useMemo(
    () =>
      items.filter((a) => {
        if (tierFilter !== 'all' && a.tier !== tierFilter) return false;
        if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
        return true;
      }),
    [items, tierFilter, categoryFilter]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      <div className="card-surface flex flex-col gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#FFD166]">
            Achievement Collection
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Badges &amp; Milestones
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Unlock beginner through legendary trophies across Solo, Co-op teamwork, Streaks, and Miles.
          </p>
        </div>

        <div className="rounded-2xl border border-[#FFD166]/35 bg-[#FFD166]/10 px-5 py-3 text-center">
          <p className="text-xs font-semibold text-[#FDE68A]">Unlocked</p>
          <p className="font-display text-2xl font-extrabold text-white tabular-nums">
            {unlockedCount}{' '}
            <span className="text-sm font-normal text-[#94A3B8]">/ {items.length}</span>
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'beginner', 'intermediate', 'advanced', 'expert', 'legendary'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTierFilter(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                tierFilter === t
                  ? 'bg-[#7C5CFC] text-white'
                  : 'border border-slate-400/15 bg-[#182338]/70 text-[#94A3B8] hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'solo', label: 'Solo' },
            { id: 'coop', label: 'Co-op' },
            { id: 'streak', label: 'Streaks' },
            { id: 'miles', label: 'Miles' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === c.id
                  ? 'bg-[#39D5C8] text-[#0B1020]'
                  : 'border border-slate-400/15 bg-[#182338]/70 text-[#94A3B8] hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Achievement cards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ach) => {
          const Icon = ICONS[ach.icon] || Award;
          const tierMeta = ACHIEVEMENT_TIERS[ach.tier] || ACHIEVEMENT_TIERS.beginner;
          return (
            <div
              key={ach.id}
              className={`card-surface flex flex-col justify-between rounded-2xl p-5 transition-all ${
                ach.unlocked ? 'border-slate-300/25' : 'opacity-80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: ach.unlocked ? `${tierMeta.color}26` : 'rgba(148,163,184,0.1)',
                      color: ach.unlocked ? tierMeta.color : '#64748B',
                    }}
                  >
                    {ach.unlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {ach.category === 'coop' && (
                      <span className="rounded-md bg-[#39D5C8]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#39D5C8]">
                        Co-op
                      </span>
                    )}
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{ backgroundColor: `${tierMeta.color}22`, color: tierMeta.color }}
                    >
                      {tierMeta.label}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 flex items-center gap-2 font-display text-base font-bold text-white">
                  {ach.title}
                  {ach.unlocked && <CheckCircle2 className="h-4 w-4 text-[#34D399]" />}
                </h3>
                <p className="mt-1 text-xs text-[#94A3B8]">{ach.description}</p>
              </div>

              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-mono font-semibold text-slate-300 tabular-nums">
                    {formatNumber(ach.current)} / {formatNumber(ach.target)}
                  </span>
                  <span className="flex items-center gap-1.5 font-bold">
                    <span className="text-[#C4B5FD]">+{ach.xpReward} XP</span>
                    <span className="inline-flex items-center gap-0.5 text-[#FFD166]">
                      <Coins className="h-3 w-3" /> {ach.coinReward}
                    </span>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1020]/80">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${ach.progressPct}%`,
                      backgroundColor: ach.unlocked ? '#34D399' : tierMeta.color,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
