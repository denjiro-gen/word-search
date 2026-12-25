/**
 * Shared formatting and UI helpers.
 */

export function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(Math.round(num || 0));
}

export function formatRelativeDate(isoString) {
  if (!isoString) return 'Just now';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Recent';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function cellKey(row, col) {
  return `${row},${col}`;
}

/**
 * Distinct, accessible highlight palette for discovered words inside the grid.
 */
export const FOUND_WORD_COLORS = [
  { bg: 'rgba(52, 211, 153, 0.28)', border: '#34D399', text: '#ECFDF5', stroke: '#34D399' },
  { bg: 'rgba(57, 213, 200, 0.28)', border: '#39D5C8', text: '#ECFEFF', stroke: '#39D5C8' },
  { bg: 'rgba(124, 92, 252, 0.32)', border: '#9F85FF', text: '#F5F3FF', stroke: '#9F85FF' },
  { bg: 'rgba(255, 209, 102, 0.26)', border: '#FFD166', text: '#FFFBEB', stroke: '#FFD166' },
  { bg: 'rgba(96, 165, 250, 0.28)', border: '#60A5FA', text: '#EFF6FF', stroke: '#60A5FA' },
  { bg: 'rgba(251, 113, 133, 0.28)', border: '#FB7185', text: '#FFF1F2', stroke: '#FB7185' },
  { bg: 'rgba(167, 139, 250, 0.28)', border: '#A78BFA', text: '#F5F3FF', stroke: '#A78BFA' },
  { bg: 'rgba(45, 212, 191, 0.28)', border: '#2DD4BF', text: '#F0FDFA', stroke: '#2DD4BF' },
];

export function getWordColor(index) {
  return FOUND_WORD_COLORS[index % FOUND_WORD_COLORS.length];
}

export function computeAchievements(stats, history) {
  const completedGames = stats.gamesCompleted || 0;
  const totalWords = stats.totalWordsFound || 0;
  const bestScore = stats.bestScore || 0;
  const highestStreak = stats.highestStreak || 0;
  const hasExpertWin = history.some((g) => g.completed && g.difficulty === 'expert');
  const hasNoHintWin = history.some((g) => g.completed && g.hintsUsed === 0);
  const hasFastWin = history.some((g) => g.completed && g.elapsedSeconds <= 60);

  return [
    {
      id: 'first-win',
      title: 'First Discovery',
      description: 'Complete your first word search puzzle.',
      unlocked: completedGames >= 1,
      icon: 'Sparkles',
      color: '#34D399',
    },
    {
      id: 'word-hunter',
      title: 'Word Hunter',
      description: 'Find 25 hidden words across puzzles.',
      unlocked: totalWords >= 25,
      icon: 'Search',
      color: '#39D5C8',
    },
    {
      id: 'sharp-mind',
      title: 'No Hints Needed',
      description: 'Finish a puzzle without using a single hint.',
      unlocked: hasNoHintWin,
      icon: 'Brain',
      color: '#7C5CFC',
    },
    {
      id: 'speed-runner',
      title: 'Speed Runner',
      description: 'Complete a puzzle in under 60 seconds.',
      unlocked: hasFastWin,
      icon: 'Zap',
      color: '#FFD166',
    },
    {
      id: 'streak-master',
      title: 'Hot Streak',
      description: 'Reach a consecutive word streak of 5 or more.',
      unlocked: highestStreak >= 5,
      icon: 'Flame',
      color: '#F97316',
    },
    {
      id: 'expert-conqueror',
      title: 'Expert Conqueror',
      description: 'Master a 15×15 Expert puzzle.',
      unlocked: hasExpertWin,
      icon: 'Crown',
      color: '#FB7185',
    },
    {
      id: 'high-scorer',
      title: 'Score Legend',
      description: 'Reach a best score of 1,500+ points.',
      unlocked: bestScore >= 1500,
      icon: 'Trophy',
      color: '#FFD166',
    },
    {
      id: 'dedicated',
      title: 'Dedicated Puzzler',
      description: 'Play 10 total games of WordHunt 3D.',
      unlocked: (stats.gamesPlayed || 0) >= 10,
      icon: 'Award',
      color: '#60A5FA',
    },
  ];
}
