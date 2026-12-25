import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, Gamepad2, Target, Trophy } from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import { DIFFICULTY_LIST } from '../data/difficulties.js';
import { getCategoryById } from '../data/categories.js';
import { formatNumber, formatTime } from '../utils/helpers.js';

const tooltipStyle = {
  backgroundColor: '#121A2B',
  border: '1px solid rgba(148,163,184,0.2)',
  borderRadius: '12px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export default function StatisticsPage() {
  const stats = useGameStore((s) => s.stats);
  const history = useGameStore((s) => s.history);
  const startNewGame = useGameStore((s) => s.startNewGame);

  const completionRate = useMemo(() => {
    if (!stats.gamesPlayed) return 0;
    return Math.round((stats.gamesCompleted / stats.gamesPlayed) * 100);
  }, [stats]);

  const difficultyData = useMemo(
    () =>
      DIFFICULTY_LIST.map((diff) => {
        const d = stats.difficultyStats?.[diff.id] || {
          played: 0,
          completed: 0,
          bestScore: 0,
        };
        return {
          name: diff.name,
          played: d.played,
          completed: d.completed,
          bestScore: d.bestScore,
          color: diff.color,
        };
      }),
    [stats]
  );

  const wordsOverTimeData = useMemo(() => {
    const recent = history.slice(0, 12).reverse();
    return recent.map((rec, idx) => ({
      game: `#${idx + 1}`,
      words: rec.wordsFound,
      score: rec.score,
    }));
  }, [history]);

  const pieData = useMemo(() => {
    const incomplete = Math.max(0, stats.gamesPlayed - stats.gamesCompleted);
    return [
      { name: 'Completed', value: stats.gamesCompleted, color: '#34D399' },
      { name: 'Unfinished', value: incomplete, color: '#334155' },
    ];
  }, [stats]);

  const favoriteCategoryName = getCategoryById(stats.favoriteCategory || 'animals').name;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#39D5C8]">
            Analytics
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Player Statistics
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Your progress, scores, and completion rate persisted locally.
          </p>
        </div>
        <button
          type="button"
          onClick={() => startNewGame()}
          className="btn-primary px-5 py-2.5 text-sm"
        >
          <Gamepad2 className="h-4 w-4" />
          New Puzzle
        </button>
      </div>

      {/* KPI cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5 sm:gap-4">
        <div className="card-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Games Played</span>
            <Gamepad2 className="h-4 w-4 text-[#7C5CFC]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {formatNumber(stats.gamesPlayed)}
          </p>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Completion</span>
            <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#34D399] tabular-nums">
            {completionRate}%
          </p>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Total Words</span>
            <Target className="h-4 w-4 text-[#39D5C8]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#39D5C8] tabular-nums">
            {formatNumber(stats.totalWordsFound)}
          </p>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Best Score</span>
            <Trophy className="h-4 w-4 text-[#FFD166]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#FFD166] tabular-nums">
            {formatNumber(stats.bestScore)}
          </p>
        </div>
        <div className="card-surface col-span-2 rounded-2xl p-4 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Best Time</span>
            <Award className="h-4 w-4 text-[#FB7185]" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-white tabular-nums">
            {stats.bestTimeSeconds !== null ? formatTime(stats.bestTimeSeconds) : '--:--'}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#94A3B8]">
            Fav: {favoriteCategoryName}
          </p>
        </div>
      </div>

      {/* Charts grid */}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {/* Games played by difficulty */}
        <div className="card-surface rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-white">
            Games Played by Difficulty
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">Total started vs. completed rounds</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={difficultyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="played" name="Played" fill="#7C5CFC" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#34D399" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Best score by difficulty */}
        <div className="card-surface rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-white">
            Best Score by Difficulty
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">Highest single-game score recorded</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={difficultyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="bestScore" name="Best Score" radius={[6, 6, 0, 0]}>
                  {difficultyData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Words found over time */}
        <div className="card-surface rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-white">
            Words Found Over Time
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">Your last 12 recorded games</p>
          {wordsOverTimeData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-[#94A3B8]">
              Complete a game to plot your progress trend.
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={wordsOverTimeData}>
                  <defs>
                    <linearGradient id="wordsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#39D5C8" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#39D5C8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="game" stroke="#94A3B8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="words"
                    name="Words Found"
                    stroke="#39D5C8"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#wordsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Completion rate donut */}
        <div className="card-surface rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-white">Completion Rate</h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">Share of puzzles finished before time up</p>
          {stats.gamesPlayed === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-[#94A3B8]">
              Play your first round to see your completion ratio.
            </div>
          ) : (
            <div className="relative mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-3xl font-extrabold text-white tabular-nums">
                  {completionRate}%
                </span>
                <span className="text-xs text-[#94A3B8]">
                  {stats.gamesCompleted} of {stats.gamesPlayed}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
