import { getDifficultyConfig } from '../data/difficulties.js';
import {
  ACHIEVEMENTS_CATALOG,
  LEVEL_TITLES,
  MILES_MILESTONES,
  getTitleForLevel,
} from '../data/gamification.js';

/**
 * XP required to advance FROM `level` TO `level + 1`.
 * Balanced smooth curve: Level 1->2 = 150 XP, scaling gently upward.
 */
export function xpRequiredForLevel(level) {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(120 + safe * 45 + Math.pow(safe - 1, 1.45) * 18);
}

/**
 * Derive level, title, current-level XP progress, and percentage from total XP.
 */
export function computeLevelFromXp(totalXp = 0) {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;

  while (level < 100) {
    const needed = xpRequiredForLevel(level);
    if (remaining < needed) {
      const titleInfo = getTitleForLevel(level);
      return {
        level,
        title: titleInfo.title,
        titleColor: titleInfo.color,
        currentLevelXp: remaining,
        nextLevelXp: needed,
        progressPct: Math.min(100, Math.round((remaining / needed) * 100)),
        totalXp: Math.max(0, Math.floor(totalXp)),
      };
    }
    remaining -= needed;
    level += 1;
  }

  const maxTitle = LEVEL_TITLES[LEVEL_TITLES.length - 1];
  return {
    level: 100,
    title: maxTitle.title,
    titleColor: maxTitle.color,
    currentLevelXp: remaining,
    nextLevelXp: remaining || 1,
    progressPct: 100,
    totalXp: Math.max(0, Math.floor(totalXp)),
  };
}

/**
 * Compute Miles earned from a puzzle score & difficulty.
 * 1,000 Easy score pts ≈ 10,000 miles? No — let's balance so players hit
 * 10K miles within a few satisfying puzzles and climb steadily toward 1M!
 * Formula: score * 2 * difficulty.milesMultiplier
 * Example: Easy 12-word win (~1,800 pts) => ~3,600 miles (10K in ~3 games)
 *          Expert 40-word win (~14,000 pts) => ~70,000 miles!
 */
export function calculateMilesFromScore(score, difficultyId = 'medium') {
  const cfg = getDifficultyConfig(difficultyId);
  const safeScore = Math.max(0, Number(score) || 0);
  return Math.round(safeScore * 2 * (cfg.milesMultiplier || 1));
}

/**
 * Compute balanced XP, Coin, and Miles rewards for finishing (or making progress in) a puzzle.
 */
export function calculatePuzzleRewards({
  difficultyId = 'medium',
  wordsFound = 0,
  totalWords = 0,
  score = 0,
  hintsUsed = 0,
  completed = false,
  mode = 'solo',
  dailyStreak = 1,
}) {
  const cfg = getDifficultyConfig(difficultyId);
  const safeWords = Math.max(0, wordsFound);
  const wordXp = safeWords * cfg.xpPerWord;
  const wordCoins = safeWords * cfg.coinsPerWord;

  let xp = wordXp;
  let coins = wordCoins;

  if (completed) {
    xp += cfg.xpBase;
    coins += cfg.coinsBase;

    // Extra bonus for large word counts (15-50 words)
    if (totalWords >= 25) {
      xp += 60;
      coins += 35;
    }
    if (totalWords >= 40) {
      xp += 90;
      coins += 55;
    }

    // No-hint mastery bonus
    if (hintsUsed === 0) {
      xp += 50;
      coins += 30;
    }

    // Cooperative teamwork bonus
    if (mode === 'coop') {
      xp += 75;
      coins += 45;
    }

    // Subtle daily streak bonus (capped at +30%)
    const streakBonus = Math.min(0.3, Math.max(0, dailyStreak - 1) * 0.05);
    xp = Math.round(xp * (1 + streakBonus));
    coins = Math.round(coins * (1 + streakBonus));
  }

  const miles = calculateMilesFromScore(
    score > 0 ? score : safeWords * cfg.pointsPerWord,
    difficultyId
  );

  return { xp, coins, miles };
}

/**
 * UTC Date & Week keys for deterministic Daily & Weekly Challenge resets.
 */
export function getUtcDateKey(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUtcWeekKey(date = new Date()) {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const DAILY_POOL = [
  { key: 'daily-words', title: 'Word Sprinter', description: 'Find {target} hidden words today.', metric: 'wordsFound', targets: [20, 30, 40], xp: 140, coins: 90, icon: 'Search' },
  { key: 'daily-complete', title: 'Puzzle Finisher', description: 'Complete {target} puzzles today.', metric: 'puzzlesCompleted', targets: [1, 2], xp: 160, coins: 110, icon: 'CheckCircle2' },
  { key: 'daily-no-hint', title: 'Pure Focus', description: 'Finish {target} puzzle without using hints.', metric: 'noHintWins', targets: [1], xp: 190, coins: 130, icon: 'Brain' },
  { key: 'daily-medium', title: 'Diagonal Seeker', description: 'Complete {target} Medium+ puzzle today.', metric: 'mediumPlusWins', targets: [1], xp: 175, coins: 120, icon: 'Compass' },
  { key: 'daily-coop', title: 'Team Spirit', description: 'Play or finish {target} cooperative game today.', metric: 'coopCompleted', targets: [1], xp: 200, coins: 140, icon: 'HeartHandshake' },
  { key: 'daily-score', title: 'High Flyer', description: 'Earn {target} score miles today.', metric: 'milesEarned', targets: [5000, 10000], xp: 170, coins: 115, icon: 'Navigation' },
];

const WEEKLY_POOL = [
  { key: 'weekly-words', title: 'Lexicon Marathon', description: 'Discover {target} words this week.', metric: 'wordsFound', targets: [120, 180], xp: 520, coins: 350, icon: 'BookOpen' },
  { key: 'weekly-puzzles', title: 'Weekly Adventurer', description: 'Complete {target} puzzles this week.', metric: 'puzzlesCompleted', targets: [6, 8], xp: 580, coins: 400, icon: 'Trophy' },
  { key: 'weekly-hard', title: 'Grid Challenger', description: 'Finish {target} Hard or Expert puzzles.', metric: 'hardPlusWins', targets: [2, 3], xp: 640, coins: 440, icon: 'Shield' },
  { key: 'weekly-coop', title: 'Co-op Champions', description: 'Complete {target} 2-player co-op puzzles.', metric: 'coopCompleted', targets: [2, 3], xp: 600, coins: 420, icon: 'Users' },
  { id: 'weekly-miles', key: 'weekly-miles', title: 'Distance Climber', description: 'Rack up {target} score miles this week.', metric: 'milesEarned', targets: [40000, 60000], xp: 620, coins: 430, icon: 'Rocket' },
];

export function generateDailyChallenges(dateKey = getUtcDateKey()) {
  const seed = hashSeed(`daily-${dateKey}`);
  const indices = [0, 1, 2, 3, 4, 5];
  // Deterministic shuffle
  for (let i = indices.length - 1; i > 0; i--) {
    const j = (seed + i * 31) % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, 3).map((idx, slot) => {
    const tpl = DAILY_POOL[idx];
    const target = tpl.targets[(seed + slot) % tpl.targets.length];
    return {
      id: `daily-${dateKey}-${tpl.key}`,
      period: 'daily',
      periodKey: dateKey,
      title: tpl.title,
      description: tpl.description.replace('{target}', target.toLocaleString()),
      metric: tpl.metric,
      target,
      xpReward: tpl.xp,
      coinReward: tpl.coins,
      icon: tpl.icon,
    };
  });
}

export function generateWeeklyChallenges(weekKey = getUtcWeekKey()) {
  const seed = hashSeed(`weekly-${weekKey}`);
  const indices = [0, 1, 2, 3, 4];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = (seed + i * 17) % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, 3).map((idx, slot) => {
    const tpl = WEEKLY_POOL[idx];
    const target = tpl.targets[(seed + slot) % tpl.targets.length];
    return {
      id: `weekly-${weekKey}-${tpl.key}`,
      period: 'weekly',
      periodKey: weekKey,
      title: tpl.title,
      description: tpl.description.replace('{target}', target.toLocaleString()),
      metric: tpl.metric,
      target,
      xpReward: tpl.xp,
      coinReward: tpl.coins,
      icon: tpl.icon,
    };
  });
}

/**
 * Evaluate consecutive calendar-day streak.
 */
export function evaluateDailyStreak(lastActiveDateKey, currentStreak = 0, bestStreak = 0, todayKey = getUtcDateKey()) {
  if (lastActiveDateKey === todayKey) {
    return {
      changed: false,
      lastActiveDateKey: todayKey,
      currentDailyStreak: Math.max(1, currentStreak),
      bestDailyStreak: Math.max(1, bestStreak, currentStreak),
      streakBonusCoins: 0,
      streakBonusXp: 0,
    };
  }

  let nextStreak = 1;
  if (lastActiveDateKey) {
    const prev = new Date(`${lastActiveDateKey}T00:00:00Z`);
    const now = new Date(`${todayKey}T00:00:00Z`);
    const diffDays = Math.round((now - prev) / 86400000);
    if (diffDays === 1) {
      nextStreak = currentStreak + 1;
    }
  }

  const nextBest = Math.max(bestStreak, nextStreak);
  const streakBonusCoins = Math.min(120, 20 + nextStreak * 8);
  const streakBonusXp = Math.min(150, 25 + nextStreak * 10);

  return {
    changed: true,
    lastActiveDateKey: todayKey,
    currentDailyStreak: nextStreak,
    bestDailyStreak: nextBest,
    streakBonusCoins,
    streakBonusXp,
  };
}

/**
 * Evaluate all achievements with live progress and return newly unlocked ones.
 */
export function evaluateAchievements(metrics, unlockedIds = []) {
  const unlockedSet = new Set(unlockedIds);
  const items = [];
  const newlyUnlocked = [];

  for (const ach of ACHIEVEMENTS_CATALOG) {
    const current = Math.max(0, Number(metrics[ach.metric]) || 0);
    const pct = Math.min(100, Math.round((current / ach.target) * 100));
    const alreadyUnlocked = unlockedSet.has(ach.id);
    const qualifies = current >= ach.target;
    const unlocked = alreadyUnlocked || qualifies;

    const entry = {
      ...ach,
      current: Math.min(current, ach.target),
      rawCurrent: current,
      progressPct: pct,
      unlocked,
    };
    items.push(entry);

    if (qualifies && !alreadyUnlocked) {
      newlyUnlocked.push(entry);
    }
  }

  return { items, newlyUnlocked };
}

/**
 * Evaluate Miles milestones (10K up to 1M miles).
 */
export function evaluateMilesMilestones(totalMiles = 0, claimedIds = []) {
  const claimedSet = new Set(claimedIds);
  const milestones = [];
  const newlyReached = [];
  let nextMilestone = null;

  for (const m of MILES_MILESTONES) {
    const reached = totalMiles >= m.target;
    const claimed = claimedSet.has(m.id);
    const progressPct = Math.min(100, Math.round((totalMiles / m.target) * 100));
    const entry = { ...m, reached, claimed, progressPct };
    milestones.push(entry);
    if (reached && !claimed) newlyReached.push(entry);
    if (!reached && !nextMilestone) nextMilestone = entry;
  }

  const maxTarget = MILES_MILESTONES[MILES_MILESTONES.length - 1].target;
  const overallPct = Math.min(100, (totalMiles / maxTarget) * 100);

  return { milestones, newlyReached, nextMilestone, maxTarget, overallPct };
}
