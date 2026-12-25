import React, { Suspense, lazy, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Flame,
  Gamepad2,
  MousePointerClick,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { DIFFICULTY_LIST } from '../data/difficulties.js';
import { useGameStore } from '../store/gameStore.js';
import { computeAchievements, formatNumber } from '../utils/helpers.js';
import AchievementBadge from '../components/AchievementBadge.jsx';

const ThreeBackground = lazy(() => import('../components/ThreeBackground.jsx'));

const HOW_TO_PLAY = [
  {
    step: '01',
    title: 'Choose Your Challenge',
    desc: 'Pick from Easy (8×8) up to Expert (15×15) and choose any of 10 curated word categories.',
    icon: Compass,
    color: '#7C5CFC',
  },
  {
    step: '02',
    title: 'Drag Across Letters',
    desc: 'Swipe with touch or drag with your mouse horizontally, vertically, diagonally, or backward.',
    icon: MousePointerClick,
    color: '#39D5C8',
  },
  {
    step: '03',
    title: 'Chain Streaks & Score',
    desc: 'Find words consecutively for streak multipliers, beat the clock, and skip hints for bonus points.',
    icon: Target,
    color: '#FFD166',
  },
];

export default function LandingPage() {
  const navigate = useGameStore((s) => s.navigate);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const stats = useGameStore((s) => s.stats);
  const history = useGameStore((s) => s.history);
  const reducedMotion = useGameStore((s) => s.profile.reducedMotion);

  const achievements = useMemo(
    () => computeAchievements(stats, history),
    [stats, history]
  );
  const recentAchievements = useMemo(() => {
    const unlocked = achievements.filter((a) => a.unlocked);
    return unlocked.length > 0 ? unlocked.slice(0, 4) : achievements.slice(0, 4);
  }, [achievements]);

  return (
    <div className="relative">
      {/* Hero section with subtle Three.js background */}
      <section className="relative overflow-hidden border-b border-slate-400/10 py-16 sm:py-24 lg:py-28">
        <Suspense fallback={null}>
          <ThreeBackground reducedMotion={reducedMotion} />
        </Suspense>

        <div className="relative z-10 mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <motion.img
            src="/logo.png"
            alt="WordHunt 3D"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="mx-auto mb-4 h-28 w-auto object-contain drop-shadow-[0_12px_28px_rgba(124,92,252,0.35)] sm:h-36 lg:h-40"
          />

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#39D5C8]/30 bg-[#182338]/75 px-4 py-1.5 text-xs font-semibold text-[#39D5C8] backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Interactive 3D Word Search Experience
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="mx-auto mt-6 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Sharpen Your Mind with{' '}
            <span className="text-gradient">WordHunt 3D</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#94A3B8] sm:text-lg"
          >
            Discover hidden words inside dynamically generated, verified letter grids.
            Four genuine difficulty tiers, ten rich categories, smart hints, touch &amp; mouse
            gestures, and real-time analytics.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <button
              type="button"
              onClick={() => startNewGame()}
              className="btn-primary w-full px-8 py-3.5 text-base sm:w-auto"
            >
              <Gamepad2 className="h-5 w-5" />
              Play Now
            </button>
            <button
              type="button"
              onClick={() => navigate('coop')}
              data-testid="landing-play-together-btn"
              className="btn-secondary w-full border-[#39D5C8]/40 px-7 py-3.5 text-base text-[#CCFBF1] hover:border-[#39D5C8] sm:w-auto"
            >
              <Users className="h-5 w-5 text-[#39D5C8]" />
              Play Together
            </button>
            <button
              type="button"
              onClick={() => navigate('versus')}
              data-testid="landing-versus-btn"
              className="btn-secondary w-full border-[#FB7185]/45 px-7 py-3.5 text-base text-[#FFE4E6] hover:border-[#FB7185] sm:w-auto"
            >
              <Swords className="h-5 w-5 text-[#FB7185]" />
              1v1 Versus
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="btn-secondary w-full px-7 py-3.5 text-base sm:w-auto"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>

          {/* Compact player snapshot bar */}
          <div className="mx-auto mt-12 grid max-w-2xl grid-cols-3 gap-3 sm:gap-4">
            <div className="glass-panel rounded-2xl p-3.5 sm:p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Games Played
              </p>
              <p className="mt-1 font-display text-xl font-extrabold text-white tabular-nums sm:text-2xl">
                {formatNumber(stats.gamesPlayed)}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-3.5 sm:p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Words Found
              </p>
              <p className="mt-1 font-display text-xl font-extrabold text-[#39D5C8] tabular-nums sm:text-2xl">
                {formatNumber(stats.totalWordsFound)}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-3.5 sm:p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Best Score
              </p>
              <p className="mt-1 font-display text-xl font-extrabold text-[#FFD166] tabular-nums sm:text-2xl">
                {formatNumber(stats.bestScore)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How to play */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#39D5C8]">
            How to Play
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
            Simple to Learn, Rewarding to Master
          </h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {HOW_TO_PLAY.map(({ step, title, desc, icon: Icon, color }) => (
            <div key={step} className="card-surface rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${color}20`, color }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-bold text-slate-500">{step}</span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Difficulty preview */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#7C5CFC]">
              Difficulty Tiers
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
              Tailored Grid Mechanics
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#39D5C8] hover:underline"
          >
            Browse all categories
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DIFFICULTY_LIST.map((diff) => (
            <div
              key={diff.id}
              className="card-surface flex flex-col justify-between rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-wider"
                    style={{
                      backgroundColor: `${diff.color}20`,
                      color: diff.color,
                    }}
                  >
                    {diff.name}
                  </span>
                  <span className="font-mono text-xs text-[#94A3B8]">
                    {diff.gridSize}×{diff.gridSize}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                  {diff.description}
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-300">
                  <li className="flex justify-between">
                    <span className="text-[#94A3B8]">Words</span>
                    <span className="font-semibold">{diff.wordCount}</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-[#94A3B8]">Time limit</span>
                    <span className="font-semibold">{diff.timeLimitSeconds / 60} min</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-[#94A3B8]">Hints</span>
                    <span className="font-semibold">{diff.maxHints}</span>
                  </li>
                  <li className="flex justify-between">
                    <span className="text-[#94A3B8]">Base pts / word</span>
                    <span className="font-semibold text-[#FFD166]">{diff.pointsPerWord}</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => startNewGame({ difficulty: diff.id })}
                className="btn-secondary mt-5 w-full py-2 text-xs"
              >
                Play {diff.name}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Recent achievements & streak */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#FFD166]">
              Achievements
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
              Recent Milestones
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-400/15 bg-[#182338]/70 px-3 py-1 text-xs text-[#94A3B8]">
            <Flame className="h-3.5 w-3.5 text-[#F97316]" />
            Current Streak:{' '}
            <strong className="text-white tabular-nums">{stats.currentStreak}</strong>
            <Trophy className="ml-2 h-3.5 w-3.5 text-[#FFD166]" />
            Unlocked:{' '}
            <strong className="text-white tabular-nums">
              {achievements.filter((a) => a.unlocked).length}/{achievements.length}
            </strong>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {recentAchievements.map((ach) => (
            <AchievementBadge key={ach.id} achievement={ach} />
          ))}
        </div>
      </section>
    </div>
  );
}
