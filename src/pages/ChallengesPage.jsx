import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Crown,
  Flame,
  Gift,
  Globe2,
  HeartHandshake,
  Navigation,
  Orbit,
  Plane,
  Rocket,
  Search,
  Shield,
  Sparkles,
  Trophy,
  Users,
  BookOpen,
  Brain,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import {
  evaluateMilesMilestones,
  generateDailyChallenges,
  generateWeeklyChallenges,
  getUtcDateKey,
  getUtcWeekKey,
} from '../engine/gamificationEngine.js';
import { formatNumber } from '../utils/helpers.js';

const ICONS = {
  Search,
  CheckCircle2,
  Brain,
  Compass,
  HeartHandshake,
  Navigation,
  BookOpen,
  Trophy,
  Shield,
  Users,
  Rocket,
  Plane,
  Globe2,
  Orbit,
  Sparkles,
  Crown,
};

function getTimeLeftLabel(period) {
  const now = new Date();
  if (period === 'daily') {
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
    const hrs = Math.floor((next - now) / 3600000);
    const mins = Math.floor(((next - now) % 3600000) / 60000);
    return `Resets in ${hrs}h ${mins}m`;
  }
  const day = now.getUTCDay() || 7;
  const daysLeft = 8 - day;
  return `Resets in ${daysLeft}d`;
}

function ChallengeCard({ challenge, progress, claimed, onClaim }) {
  const Icon = ICONS[challenge.icon] || Trophy;
  const safeProgress = Math.min(progress, challenge.target);
  const pct = Math.min(100, Math.round((safeProgress / challenge.target) * 100));
  const ready = progress >= challenge.target && !claimed;

  return (
    <div
      className={`card-surface flex flex-col justify-between rounded-2xl p-5 transition-all ${
        ready ? 'border-[#34D399]/60 shadow-[0_0_24px_-8px_rgba(52,211,153,0.45)]' : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C5CFC]/20 text-[#C4B5FD]">
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            <span className="rounded-md bg-[#7C5CFC]/20 px-2 py-0.5 text-[#DDD6FE]">
              +{challenge.xpReward} XP
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#FFD166]/20 px-2 py-0.5 text-[#FDE68A]">
              <Coins className="h-3 w-3" /> {challenge.coinReward}
            </span>
          </div>
        </div>

        <h3 className="mt-3 font-display text-base font-bold text-white">{challenge.title}</h3>
        <p className="mt-1 text-xs text-[#94A3B8]">{challenge.description}</p>

        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">Progress</span>
            <span className="font-mono font-bold text-white tabular-nums">
              {formatNumber(safeProgress)} / {formatNumber(challenge.target)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B1020]/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#39D5C8] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={!ready}
        onClick={() => onClaim(challenge.id)}
        className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
          claimed
            ? 'border border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]'
            : ready
            ? 'btn-primary'
            : 'border border-slate-500/20 bg-slate-800/45 text-slate-400 cursor-not-allowed'
        }`}
      >
        {claimed ? (
          <>
            <CheckCircle2 className="h-4 w-4" /> Claimed
          </>
        ) : ready ? (
          <>
            <Gift className="h-4 w-4" /> Claim Reward
          </>
        ) : (
          `${pct}% Complete`
        )}
      </button>
    </div>
  );
}

export default function ChallengesPage() {
  const gamification = useGameStore((s) => s.gamification);
  const claimChallengeReward = useGameStore((s) => s.claimChallengeReward);

  const dailyChallenges = useMemo(
    () => generateDailyChallenges(getUtcDateKey()),
    [gamification.dailyKey]
  );
  const weeklyChallenges = useMemo(
    () => generateWeeklyChallenges(getUtcWeekKey()),
    [gamification.weeklyKey]
  );
  const milesInfo = useMemo(
    () => evaluateMilesMilestones(gamification.totalMiles, gamification.claimedMilesIds),
    [gamification.totalMiles, gamification.claimedMilesIds]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="card-surface flex flex-col gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#39D5C8]">
            Challenges &amp; Milestones
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Daily Quests &amp; 1M-Mile Journey
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Earn XP, coins, and travel miles across Single Player and 2-Player Co-op.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-2xl border border-[#F97316]/35 bg-[#F97316]/10 px-4 py-2.5 text-center">
            <p className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#FDBA74]">
              <Flame className="h-3.5 w-3.5" /> Daily Streak
            </p>
            <p className="font-display text-xl font-extrabold text-white tabular-nums">
              {gamification.dailyStreak} <span className="text-xs font-normal text-[#94A3B8]">days</span>
            </p>
          </div>
          <div className="rounded-2xl border border-[#FFD166]/35 bg-[#FFD166]/10 px-4 py-2.5 text-center">
            <p className="flex items-center justify-center gap-1 text-[11px] font-semibold text-[#FDE68A]">
              <Coins className="h-3.5 w-3.5" /> Coins
            </p>
            <p className="font-display text-xl font-extrabold text-[#FFD166] tabular-nums">
              {formatNumber(gamification.coins)}
            </p>
          </div>
        </div>
      </div>

      {/* Daily challenges */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white">Daily Challenges</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#182338] px-3 py-1 text-xs font-semibold text-[#39D5C8]">
            <Clock className="h-3.5 w-3.5" /> {getTimeLeftLabel('daily')}
          </span>
        </div>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {dailyChallenges.map((ch) => (
            <ChallengeCard
              key={ch.id}
              challenge={ch}
              progress={gamification.dailyProgress?.[ch.metric] || 0}
              claimed={gamification.claimedChallengeIds.includes(ch.id)}
              onClaim={claimChallengeReward}
            />
          ))}
        </div>
      </section>

      {/* Weekly challenges */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-white">Weekly Challenges</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#182338] px-3 py-1 text-xs font-semibold text-[#A78BFA]">
            <Clock className="h-3.5 w-3.5" /> {getTimeLeftLabel('weekly')}
          </span>
        </div>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {weeklyChallenges.map((ch) => (
            <ChallengeCard
              key={ch.id}
              challenge={ch}
              progress={gamification.weeklyProgress?.[ch.metric] || 0}
              claimed={gamification.claimedChallengeIds.includes(ch.id)}
              onClaim={claimChallengeReward}
            />
          ))}
        </div>
      </section>

      {/* Miles per Score Milestones (10K -> 1,000,000) */}
      <section className="mt-10">
        <div className="card-surface rounded-3xl p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#FFD166]">
                Miles per Score
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-white">
                {formatNumber(gamification.totalMiles)}{' '}
                <span className="text-sm font-medium text-[#94A3B8]">/ 1,000,000 Miles</span>
              </h2>
            </div>
            {milesInfo.nextMilestone && (
              <span className="rounded-xl border border-[#39D5C8]/35 bg-[#39D5C8]/12 px-3 py-1.5 text-xs font-semibold text-[#99F6E4]">
                Next: <strong>{milesInfo.nextMilestone.label}</strong> ({milesInfo.nextMilestone.title})
              </span>
            )}
          </div>

          {/* Overall 1M progress bar */}
          <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#0B1020]/85">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#34D399] via-[#39D5C8] to-[#FFD166] transition-all duration-500"
              style={{ width: `${Math.max(1, milesInfo.overallPct)}%` }}
            />
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {milesInfo.milestones.map((m) => {
              const Icon = ICONS[m.icon] || Navigation;
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-4 transition-all ${
                    m.reached
                      ? 'border-[#34D399]/50 bg-[#34D399]/10'
                      : 'border-slate-400/12 bg-[#0B1020]/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${m.color}25`, color: m.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    {m.reached ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/20 px-2 py-0.5 text-[10px] font-bold text-[#34D399]">
                        <CheckCircle2 className="h-3 w-3" /> Unlocked
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] font-semibold text-[#94A3B8]">
                        {m.progressPct}%
                      </span>
                    )}
                  </div>
                  <p className="mt-3 font-display text-base font-extrabold text-white">{m.label}</p>
                  <p className="text-xs text-[#94A3B8]">{m.title}</p>
                  <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-bold">
                    <span className="rounded bg-[#7C5CFC]/20 px-1.5 py-0.5 text-[#DDD6FE]">
                      +{m.xpReward} XP
                    </span>
                    <span className="rounded bg-[#FFD166]/20 px-1.5 py-0.5 text-[#FDE68A]">
                      +{m.coinReward} coins
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
