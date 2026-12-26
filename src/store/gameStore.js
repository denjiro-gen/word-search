import { create } from 'zustand';
import { generateWordSearch } from '../engine/wordSearchEngine.js';
import { validateSelection } from '../engine/selectionEngine.js';
import {
  applyScoreDelta,
  calculateAccuracy,
  calculateCompletionBonus,
  calculateHintPenalty,
  calculateWordFoundPoints,
  calculateWrongSelectionPenalty,
} from '../engine/scoringEngine.js';
import { clampWordCount, getDifficultyConfig } from '../data/difficulties.js';
import { DEFAULT_OWNED_ITEMS, getShopItemById } from '../data/gamification.js';
import {
  calculatePuzzleRewards,
  computeLevelFromXp,
  evaluateAchievements,
  evaluateDailyStreak,
  evaluateMilesMilestones,
  generateDailyChallenges,
  generateWeeklyChallenges,
  getUtcDateKey,
  getUtcWeekKey,
} from '../engine/gamificationEngine.js';
import { getWordColor } from '../utils/helpers.js';
import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
} from '../utils/storage.js';
import {
  grantServerReward,
  purchaseServerItem,
  syncProgressionToServer,
} from '../utils/gamificationSync.js';
import {
  playClickSound,
  playCompletionSound,
  playHintSound,
  playInvalidSound,
  playWordFoundSound,
} from '../utils/sound.js';

const DEFAULT_PROFILE = {
  name: 'Explorer',
  soundEnabled: true,
  reducedMotion: false,
  preferredDifficulty: 'medium',
  preferredCategory: 'animals',
};

const DEFAULT_STATS = {
  gamesPlayed: 0,
  gamesCompleted: 0,
  totalWordsFound: 0,
  totalPoints: 0,
  bestScore: 0,
  bestTimeSeconds: null,
  currentStreak: 0,
  highestStreak: 0,
  categoryCounts: {},
  difficultyStats: {
    easy: { played: 0, completed: 0, bestScore: 0, totalScore: 0 },
    medium: { played: 0, completed: 0, bestScore: 0, totalScore: 0 },
    hard: { played: 0, completed: 0, bestScore: 0, totalScore: 0 },
    expert: { played: 0, completed: 0, bestScore: 0, totalScore: 0 },
  },
};

function createDefaultGamification() {
  return {
    xp: 0,
    coins: 0,
    totalMiles: 0,
    dailyStreak: 0,
    bestDailyStreak: 0,
    lastActiveDateKey: null,
    ownedItems: [...DEFAULT_OWNED_ITEMS],
    equippedAvatar: 'avatar-default',
    equippedFrame: 'frame-none',
    equippedTheme: 'theme-midnight',
    equippedBackground: 'bg-default',
    equippedTitle: 'title-default',
    equippedSelectionEffect: 'sel-default',
    equippedVictoryEffect: 'vic-default',
    equippedAura: 'aura-none',
    unlockedAchievementIds: [],
    claimedMilesIds: [],
    claimedChallengeIds: [],
    claimedRewardKeys: [],
    dailyKey: getUtcDateKey(),
    dailyProgress: {
      wordsFound: 0,
      puzzlesCompleted: 0,
      noHintWins: 0,
      mediumPlusWins: 0,
      hardPlusWins: 0,
      coopCompleted: 0,
      milesEarned: 0,
    },
    weeklyKey: getUtcWeekKey(),
    weeklyProgress: {
      wordsFound: 0,
      puzzlesCompleted: 0,
      noHintWins: 0,
      mediumPlusWins: 0,
      hardPlusWins: 0,
      coopCompleted: 0,
      milesEarned: 0,
    },
    metrics: {
      gamesCompleted: 0,
      totalWordsFound: 0,
      easyCompleted: 0,
      mediumCompleted: 0,
      hardCompleted: 0,
      expertCompleted: 0,
      noHintWins: 0,
      maxWordsSingleGame: 0,
      bestDailyStreak: 0,
      coopCompleted: 0,
      coopWordsFound: 0,
      coopChatsSent: 0,
      coopNoHintWins: 0,
      totalMiles: 0,
    },
  };
}

function getInitialPersisted() {
  const saved = loadPersistedState();
  const baseGamification = createDefaultGamification();
  const savedGam = saved?.gamification || {};
  const todayKey = getUtcDateKey();
  const weekKey = getUtcWeekKey();

  return {
    profile: { ...DEFAULT_PROFILE, ...(saved?.profile || {}) },
    stats: {
      ...DEFAULT_STATS,
      ...(saved?.stats || {}),
      difficultyStats: {
        ...DEFAULT_STATS.difficultyStats,
        ...(saved?.stats?.difficultyStats || {}),
      },
      categoryCounts: {
        ...(saved?.stats?.categoryCounts || {}),
      },
    },
    history: Array.isArray(saved?.history) ? saved.history : [],
    gamification: {
      ...baseGamification,
      ...savedGam,
      ownedItems: Array.isArray(savedGam.ownedItems)
        ? Array.from(new Set([...DEFAULT_OWNED_ITEMS, ...savedGam.ownedItems]))
        : baseGamification.ownedItems,
      unlockedAchievementIds: Array.isArray(savedGam.unlockedAchievementIds)
        ? savedGam.unlockedAchievementIds
        : [],
      claimedMilesIds: Array.isArray(savedGam.claimedMilesIds)
        ? savedGam.claimedMilesIds
        : [],
      claimedChallengeIds: Array.isArray(savedGam.claimedChallengeIds)
        ? savedGam.claimedChallengeIds
        : [],
      claimedRewardKeys: Array.isArray(savedGam.claimedRewardKeys)
        ? savedGam.claimedRewardKeys.slice(-300)
        : [],
      metrics: {
        ...baseGamification.metrics,
        ...(savedGam.metrics || {}),
      },
      dailyKey: todayKey,
      dailyProgress:
        savedGam.dailyKey === todayKey && savedGam.dailyProgress
          ? { ...baseGamification.dailyProgress, ...savedGam.dailyProgress }
          : { ...baseGamification.dailyProgress },
      weeklyKey: weekKey,
      weeklyProgress:
        savedGam.weeklyKey === weekKey && savedGam.weeklyProgress
          ? { ...baseGamification.weeklyProgress, ...savedGam.weeklyProgress }
          : { ...baseGamification.weeklyProgress },
    },
  };
}

function persistSnapshot(state) {
  savePersistedState({
    profile: state.profile,
    stats: state.stats,
    history: state.history,
    gamification: state.gamification,
  });
}

function computeFavoriteCategory(categoryCounts) {
  let topId = 'animals';
  let topCount = -1;
  for (const [id, count] of Object.entries(categoryCounts || {})) {
    if (count > topCount) {
      topCount = count;
      topId = id;
    }
  }
  return topId;
}

/**
 * Pure helper to process gamification updates (XP, coins, miles, daily/weekly challenges,
 * daily streak, achievements, and miles milestones) atomically with duplicate-reward guards.
 */
function applyGamificationEvent(currentGamification, statsSnapshot, event) {
  const todayKey = getUtcDateKey();
  const weekKey = getUtcWeekKey();
  const notifications = [];

  let gam = {
    ...currentGamification,
    metrics: { ...currentGamification.metrics },
    dailyKey: todayKey,
    dailyProgress:
      currentGamification.dailyKey === todayKey
        ? { ...currentGamification.dailyProgress }
        : { ...createDefaultGamification().dailyProgress },
    weeklyKey: weekKey,
    weeklyProgress:
      currentGamification.weeklyKey === weekKey
        ? { ...currentGamification.weeklyProgress }
        : { ...createDefaultGamification().weeklyProgress },
    unlockedAchievementIds: [...currentGamification.unlockedAchievementIds],
    claimedMilesIds: [...currentGamification.claimedMilesIds],
    claimedRewardKeys: [...currentGamification.claimedRewardKeys],
  };

  // Deduplicate exact puzzle reward keys
  if (event.rewardKey && gam.claimedRewardKeys.includes(event.rewardKey)) {
    return { gamification: gam, notifications, rewardDelta: { xp: 0, coins: 0, miles: 0 } };
  }
  if (event.rewardKey) {
    gam.claimedRewardKeys.push(event.rewardKey);
    if (gam.claimedRewardKeys.length > 300) gam.claimedRewardKeys.shift();
  }

  const prevLevel = computeLevelFromXp(gam.xp).level;
  let bonusXp = 0;
  let bonusCoins = 0;
  let bonusMiles = 0;

  // Daily calendar streak check
  if (event.countActivity) {
    const streakRes = evaluateDailyStreak(
      gam.lastActiveDateKey,
      gam.dailyStreak,
      gam.bestDailyStreak,
      todayKey
    );
    gam.lastActiveDateKey = streakRes.lastActiveDateKey;
    gam.dailyStreak = streakRes.currentDailyStreak;
    gam.bestDailyStreak = streakRes.bestDailyStreak;

    if (streakRes.changed) {
      bonusXp += streakRes.streakBonusXp;
      bonusCoins += streakRes.streakBonusCoins;
      notifications.push({
        id: `streak-${Date.now()}-${Math.random()}`,
        type: 'streak',
        title: `${streakRes.currentDailyStreak}-Day Streak!`,
        subtitle: streakRes.currentDailyStreak === 1
          ? 'Welcome back! Daily streak started.'
          : 'Consecutive day bonus unlocked.',
        xp: streakRes.streakBonusXp,
        coins: streakRes.streakBonusCoins,
      });
      grantServerReward({
        rewardKey: `streak:${todayKey}`,
        rewardType: 'streak',
        xp: streakRes.streakBonusXp,
        coins: streakRes.streakBonusCoins,
      });
    }
  }

  // Apply direct event deltas
  const evXp = Math.max(0, Math.round(event.xp || 0));
  const evCoins = Math.max(0, Math.round(event.coins || 0));
  const evMiles = Math.max(0, Math.round(event.miles || 0));
  bonusXp += evXp;
  bonusCoins += evCoins;
  bonusMiles += evMiles;

  // Update challenge progress counters
  const addProgress = (key, amt = 0) => {
    if (!amt) return;
    gam.dailyProgress[key] = (gam.dailyProgress[key] || 0) + amt;
    gam.weeklyProgress[key] = (gam.weeklyProgress[key] || 0) + amt;
  };
  if (event.progressDelta) {
    for (const [k, v] of Object.entries(event.progressDelta)) {
      addProgress(k, v);
    }
  }

  // Update persistent achievement metrics
  if (event.metricsDelta) {
    for (const [k, v] of Object.entries(event.metricsDelta)) {
      gam.metrics[k] = (gam.metrics[k] || 0) + v;
    }
  }
  if (event.maxWordsSingleGame) {
    gam.metrics.maxWordsSingleGame = Math.max(
      gam.metrics.maxWordsSingleGame || 0,
      event.maxWordsSingleGame
    );
  }
  // Keep global totals synced with core single-player stats
  gam.metrics.totalWordsFound = Math.max(
    gam.metrics.totalWordsFound || 0,
    statsSnapshot.totalWordsFound || 0
  );
  gam.metrics.gamesCompleted = Math.max(
    gam.metrics.gamesCompleted || 0,
    statsSnapshot.gamesCompleted || 0
  );
  gam.metrics.bestDailyStreak = Math.max(gam.metrics.bestDailyStreak || 0, gam.bestDailyStreak);
  gam.totalMiles += bonusMiles;
  gam.metrics.totalMiles = gam.totalMiles;

  // Check Miles milestones (10K -> 20K -> ... -> 1M)
  const milesRes = evaluateMilesMilestones(gam.totalMiles, gam.claimedMilesIds);
  for (const m of milesRes.newlyReached) {
    gam.claimedMilesIds.push(m.id);
    bonusXp += m.xpReward;
    bonusCoins += m.coinReward;
    notifications.push({
      id: `miles-${m.id}-${Date.now()}`,
      type: 'miles',
      title: `${m.label} Reached!`,
      subtitle: `Earned badge: ${m.title}`,
      xp: m.xpReward,
      coins: m.coinReward,
    });
    grantServerReward({
      rewardKey: `miles:${m.id}`,
      rewardType: 'miles',
      xp: m.xpReward,
      coins: m.coinReward,
    });
  }

  // Check Achievements across all 5 tiers + Co-op
  const achRes = evaluateAchievements(gam.metrics, gam.unlockedAchievementIds);
  for (const ach of achRes.newlyUnlocked) {
    gam.unlockedAchievementIds.push(ach.id);
    bonusXp += ach.xpReward;
    bonusCoins += ach.coinReward;
    notifications.push({
      id: `ach-${ach.id}-${Date.now()}`,
      type: 'achievement',
      title: ach.title,
      subtitle: `${ach.tier.toUpperCase()} · ${ach.description}`,
      xp: ach.xpReward,
      coins: ach.coinReward,
    });
    grantServerReward({
      rewardKey: `achievement:${ach.id}`,
      rewardType: 'achievement',
      xp: ach.xpReward,
      coins: ach.coinReward,
    });
  }

  gam.xp += bonusXp;
  gam.coins += bonusCoins;

  const newLevelInfo = computeLevelFromXp(gam.xp);
  if (newLevelInfo.level > prevLevel) {
    notifications.unshift({
      id: `lvl-${newLevelInfo.level}-${Date.now()}`,
      type: 'levelup',
      title: `Level ${newLevelInfo.level}!`,
      subtitle: `New title unlocked: ${newLevelInfo.title}`,
      xp: 0,
      coins: 50,
    });
    gam.coins += 50;
  }

  if (event.rewardKey && (evXp > 0 || evCoins > 0 || evMiles > 0)) {
    grantServerReward({
      rewardKey: event.rewardKey,
      rewardType: event.rewardType || 'puzzle',
      xp: evXp,
      coins: evCoins,
      miles: evMiles,
    });
  }

  syncProgressionToServer(gam);

  return {
    gamification: gam,
    notifications,
    rewardDelta: { xp: bonusXp, coins: bonusCoins, miles: bonusMiles },
  };
}

const persisted = getInitialPersisted();

export const useGameStore = create((set, get) => ({
  // Navigation view: 'landing' | 'dashboard' | 'game' | 'coop' | 'versus' | 'challenges' | 'achievements' | 'shop' | 'stats' | 'profile'
  activePage: 'landing',

  // Persisted player state
  profile: persisted.profile,
  stats: persisted.stats,
  history: persisted.history,
  gamification: persisted.gamification,
  rewardNotifications: [],

  // Active game session state
  selectedDifficulty: persisted.profile.preferredDifficulty || 'medium',
  selectedCategory: persisted.profile.preferredCategory || 'animals',
  selectedWordCount: getDifficultyConfig(persisted.profile.preferredDifficulty || 'medium').wordCount,
  puzzle: null,
  status: 'idle', // 'idle' | 'playing' | 'paused' | 'completed' | 'timeout'
  foundWords: [],
  score: 0,
  wordStreak: 0,
  bestWordStreakInGame: 0,
  hintsRemaining: 0,
  hintsUsed: 0,
  activeHint: null,
  wrongSelections: 0,
  timeRemaining: 0,
  elapsedSeconds: 0,
  lastFeedback: null,
  completionSummary: null,

  // Notifications
  dismissRewardNotification: (id) =>
    set((state) => ({
      rewardNotifications: state.rewardNotifications.filter((n) => n.id !== id),
    })),

  // Navigation
  navigate: (page) => {
    const state = get();
    playClickSound(state.profile.soundEnabled);
    set({ activePage: page });
  },

  // Profile & preferences
  updateProfile: (patch) => {
    set((state) => {
      const profile = { ...state.profile, ...patch };
      const next = { ...state, profile };
      persistSnapshot(next);
      return { profile };
    });
  },

  toggleSound: () => {
    set((state) => {
      const nextSound = !state.profile.soundEnabled;
      const profile = { ...state.profile, soundEnabled: nextSound };
      if (nextSound) playClickSound(true);
      persistSnapshot({ ...state, profile });
      return { profile };
    });
  },

  resetAllData: () => {
    clearPersistedState();
    set({
      profile: { ...DEFAULT_PROFILE },
      stats: {
        ...DEFAULT_STATS,
        difficultyStats: { ...DEFAULT_STATS.difficultyStats },
        categoryCounts: {},
      },
      history: [],
      gamification: createDefaultGamification(),
      rewardNotifications: [],
      puzzle: null,
      status: 'idle',
      selectedWordCount: getDifficultyConfig('medium').wordCount,
      activePage: 'dashboard',
    });
  },

  setSelectionOptions: ({ difficulty, category, wordCount }) => {
    set((state) => {
      const nextDiff = difficulty || state.selectedDifficulty;
      const nextCat = category || state.selectedCategory;
      const nextWordCount =
        wordCount !== undefined
          ? clampWordCount(nextDiff, wordCount)
          : difficulty && difficulty !== state.selectedDifficulty
          ? getDifficultyConfig(nextDiff).wordCount
          : clampWordCount(nextDiff, state.selectedWordCount);

      const profile = {
        ...state.profile,
        preferredDifficulty: nextDiff,
        preferredCategory: nextCat,
      };
      persistSnapshot({ ...state, profile });
      return {
        selectedDifficulty: nextDiff,
        selectedCategory: nextCat,
        selectedWordCount: nextWordCount,
        profile,
      };
    });
  },

  // Reward Shop & Cosmetics (supports single items, collectibles, and multi-item bundles)
  purchaseShopItem: (itemId) => {
    const state = get();
    const item = getShopItemById(itemId);
    if (!item) return { ok: false, error: 'Item not found.' };

    const gam = state.gamification;
    const isBundle = item.type === 'bundle' && Array.isArray(item.bundleItems);

    if (gam.ownedItems.includes(itemId)) {
      return { ok: true, alreadyOwned: true };
    }
    if (isBundle && item.bundleItems.every((bid) => gam.ownedItems.includes(bid))) {
      return { ok: true, alreadyOwned: true };
    }
    if (gam.coins < item.price) {
      return {
        ok: false,
        error: 'Not enough coins yet. Complete puzzles, quests, or miles milestones to earn more!',
      };
    }

    const itemsToAdd = isBundle ? [itemId, ...item.bundleItems] : [itemId];
    const nextOwned = Array.from(new Set([...gam.ownedItems, ...itemsToAdd]));

    const nextGam = {
      ...gam,
      coins: gam.coins - item.price,
      ownedItems: nextOwned,
    };

    const applyEquip = (target) => {
      if (!target) return;
      if (target.type === 'avatar') nextGam.equippedAvatar = target.id;
      if (target.type === 'frame') nextGam.equippedFrame = target.id;
      if (target.type === 'theme') nextGam.equippedTheme = target.id;
      if (target.type === 'background') nextGam.equippedBackground = target.id;
      if (target.type === 'title') nextGam.equippedTitle = target.id;
      if (target.type === 'selectionEffect') nextGam.equippedSelectionEffect = target.id;
      if (target.type === 'victoryEffect') nextGam.equippedVictoryEffect = target.id;
      if (target.type === 'aura') nextGam.equippedAura = target.id;
    };

    if (isBundle) {
      for (const bid of item.bundleItems) {
        applyEquip(getShopItemById(bid));
      }
    } else {
      applyEquip(item);
    }

    playCompletionSound(state.profile.soundEnabled);
    purchaseServerItem({
      itemId,
      price: item.price,
      extraItems: isBundle ? item.bundleItems : [],
    });
    syncProgressionToServer(nextGam);

    const nextState = { ...state, gamification: nextGam };
    persistSnapshot(nextState);
    set({
      gamification: nextGam,
      rewardNotifications: [
        ...state.rewardNotifications,
        {
          id: `shop-${itemId}-${Date.now()}`,
          type: 'achievement',
          title: isBundle ? `Bundle Unlocked: ${item.name}!` : `Unlocked ${item.name}!`,
          subtitle: isBundle
            ? `${item.bundleItems.length} exclusive cosmetics added & equipped.`
            : item.type === 'collectible'
            ? 'Added permanently to your Collectible Showcase!'
            : 'Equipped live to your profile & game.',
          xp: 0,
          coins: 0,
        },
      ],
    });
    return { ok: true };
  },

  equipShopItem: (itemId) => {
    const state = get();
    const item = getShopItemById(itemId);
    if (!item || !state.gamification.ownedItems.includes(itemId)) return false;
    if (item.type === 'collectible' || item.type === 'bundle') return false;

    const nextGam = { ...state.gamification };
    if (item.type === 'avatar') nextGam.equippedAvatar = itemId;
    if (item.type === 'frame') nextGam.equippedFrame = itemId;
    if (item.type === 'theme') nextGam.equippedTheme = itemId;
    if (item.type === 'background') nextGam.equippedBackground = itemId;
    if (item.type === 'title') nextGam.equippedTitle = itemId;
    if (item.type === 'selectionEffect') nextGam.equippedSelectionEffect = itemId;
    if (item.type === 'victoryEffect') nextGam.equippedVictoryEffect = itemId;
    if (item.type === 'aura') nextGam.equippedAura = itemId;

    playClickSound(state.profile.soundEnabled);
    syncProgressionToServer(nextGam);
    persistSnapshot({ ...state, gamification: nextGam });
    set({ gamification: nextGam });
    return true;
  },

  // Daily & Weekly Challenge claim
  claimChallengeReward: (challengeId) => {
    const state = get();
    const gam = state.gamification;
    if (gam.claimedChallengeIds.includes(challengeId)) return { ok: false, error: 'Already claimed.' };

    const allChallenges = [
      ...generateDailyChallenges(getUtcDateKey()),
      ...generateWeeklyChallenges(getUtcWeekKey()),
    ];
    const ch = allChallenges.find((c) => c.id === challengeId);
    if (!ch) return { ok: false, error: 'Challenge expired.' };

    const progressMap = ch.period === 'daily' ? gam.dailyProgress : gam.weeklyProgress;
    const current = progressMap[ch.metric] || 0;
    if (current < ch.target) return { ok: false, error: 'Objective not completed yet.' };

    const nextGamBase = {
      ...gam,
      claimedChallengeIds: [...gam.claimedChallengeIds, ch.id],
    };

    const res = applyGamificationEvent(nextGamBase, state.stats, {
      rewardKey: `challenge:${ch.id}`,
      rewardType: 'challenge',
      xp: ch.xpReward,
      coins: ch.coinReward,
      miles: 0,
      countActivity: false,
    });

    const notification = {
      id: `ch-${ch.id}-${Date.now()}`,
      type: 'challenge',
      title: `${ch.title} Claimed!`,
      subtitle: `${ch.period === 'daily' ? 'Daily' : 'Weekly'} challenge complete.`,
      xp: ch.xpReward,
      coins: ch.coinReward,
    };

    playCompletionSound(state.profile.soundEnabled);
    const nextNotifications = [...state.rewardNotifications, notification, ...res.notifications];
    persistSnapshot({ ...state, gamification: res.gamification });
    set({ gamification: res.gamification, rewardNotifications: nextNotifications });
    return { ok: true };
  },

  // Cooperative mode gamification hooks
  recordCoopWordFound: () => {
    const state = get();
    const res = applyGamificationEvent(state.gamification, state.stats, {
      rewardKey: null,
      xp: 8,
      coins: 3,
      miles: 200,
      countActivity: true,
      progressDelta: { wordsFound: 1, milesEarned: 200 },
      metricsDelta: { coopWordsFound: 1, totalWordsFound: 1 },
    });
    persistSnapshot({ ...state, gamification: res.gamification });
    set({
      gamification: res.gamification,
      rewardNotifications: [...state.rewardNotifications, ...res.notifications],
    });
  },

  recordCoopChatSent: () => {
    const state = get();
    const res = applyGamificationEvent(state.gamification, state.stats, {
      rewardKey: null,
      xp: 0,
      coins: 0,
      miles: 0,
      countActivity: false,
      metricsDelta: { coopChatsSent: 1 },
    });
    persistSnapshot({ ...state, gamification: res.gamification });
    set({
      gamification: res.gamification,
      rewardNotifications: [...state.rewardNotifications, ...res.notifications],
    });
  },

  recordCoopGameCompleted: ({ roomCode, difficulty, totalWords, hintsUsed }) => {
    const state = get();
    const rewards = calculatePuzzleRewards({
      difficultyId: difficulty,
      wordsFound: totalWords,
      totalWords,
      score: totalWords * getDifficultyConfig(difficulty).pointsPerWord,
      hintsUsed,
      completed: true,
      mode: 'coop',
      dailyStreak: state.gamification.dailyStreak || 1,
    });

    const rewardKey = `coop-complete:${roomCode}:${totalWords}:${hintsUsed}:${getUtcDateKey()}`;
    const res = applyGamificationEvent(state.gamification, state.stats, {
      rewardKey,
      rewardType: 'puzzle',
      xp: rewards.xp,
      coins: rewards.coins,
      miles: rewards.miles,
      countActivity: true,
      maxWordsSingleGame: totalWords,
      progressDelta: {
        puzzlesCompleted: 1,
        coopCompleted: 1,
        milesEarned: rewards.miles,
        noHintWins: hintsUsed === 0 ? 1 : 0,
        mediumPlusWins: ['medium', 'hard', 'expert'].includes(difficulty) ? 1 : 0,
        hardPlusWins: ['hard', 'expert'].includes(difficulty) ? 1 : 0,
      },
      metricsDelta: {
        coopCompleted: 1,
        gamesCompleted: 1,
        coopNoHintWins: hintsUsed === 0 ? 1 : 0,
      },
    });
    persistSnapshot({ ...state, gamification: res.gamification });
    set({
      gamification: res.gamification,
      rewardNotifications: [...state.rewardNotifications, ...res.notifications],
    });
  },

  // Single-player Game lifecycle
  startNewGame: (overrideOptions = {}) => {
    const state = get();
    const difficulty = overrideOptions.difficulty || state.selectedDifficulty;
    const category = overrideOptions.category || state.selectedCategory;
    const requestedCount =
      overrideOptions.wordCount !== undefined
        ? overrideOptions.wordCount
        : overrideOptions.difficulty && overrideOptions.difficulty !== state.selectedDifficulty
        ? getDifficultyConfig(difficulty).wordCount
        : state.selectedWordCount;
    const wordCount = clampWordCount(difficulty, requestedCount);

    const puzzle = generateWordSearch({ difficulty, category, wordCount });

    playClickSound(state.profile.soundEnabled);

    const nextCategoryCounts = {
      ...state.stats.categoryCounts,
      [puzzle.category]: (state.stats.categoryCounts[puzzle.category] || 0) + 1,
    };
    const prevDiffStats = state.stats.difficultyStats[difficulty] || {
      played: 0,
      completed: 0,
      bestScore: 0,
      totalScore: 0,
    };
    const nextStats = {
      ...state.stats,
      gamesPlayed: state.stats.gamesPlayed + 1,
      categoryCounts: nextCategoryCounts,
      favoriteCategory: computeFavoriteCategory(nextCategoryCounts),
      difficultyStats: {
        ...state.stats.difficultyStats,
        [difficulty]: {
          ...prevDiffStats,
          played: prevDiffStats.played + 1,
        },
      },
    };

    persistSnapshot({ ...state, stats: nextStats });

    set({
      selectedDifficulty: difficulty,
      selectedCategory: category,
      selectedWordCount: wordCount,
      puzzle,
      status: 'playing',
      foundWords: [],
      score: 0,
      wordStreak: 0,
      bestWordStreakInGame: 0,
      hintsRemaining: puzzle.maxHints,
      hintsUsed: 0,
      activeHint: null,
      wrongSelections: 0,
      timeRemaining: puzzle.timeLimitSeconds,
      elapsedSeconds: 0,
      lastFeedback: null,
      completionSummary: null,
      activePage: 'game',
      stats: nextStats,
    });
  },

  restartGame: () => {
    const state = get();
    if (!state.puzzle) {
      get().startNewGame();
      return;
    }
    get().startNewGame({
      difficulty: state.puzzle.difficulty,
      category: state.puzzle.category,
      wordCount: state.puzzle.words.length,
    });
  },

  pauseGame: () => {
    set((state) => {
      if (state.status !== 'playing') return {};
      playClickSound(state.profile.soundEnabled);
      return { status: 'paused' };
    });
  },

  resumeGame: () => {
    set((state) => {
      if (state.status !== 'paused') return {};
      playClickSound(state.profile.soundEnabled);
      return { status: 'playing' };
    });
  },

  exitGame: () => {
    const state = get();
    playClickSound(state.profile.soundEnabled);
    set({
      status: 'idle',
      activeHint: null,
      activePage: 'dashboard',
    });
  },

  tickTimer: () => {
    const state = get();
    if (state.status !== 'playing' || !state.puzzle) return;

    const nextRemaining = Math.max(0, state.timeRemaining - 1);
    const nextElapsed = state.elapsedSeconds + 1;

    if (nextRemaining === 0) {
      const accuracy = calculateAccuracy(state.foundWords.length, state.wrongSelections);
      const record = {
        id: `game-${Date.now()}`,
        date: new Date().toISOString(),
        difficulty: state.puzzle.difficulty,
        category: state.puzzle.category,
        score: state.score,
        wordsFound: state.foundWords.length,
        totalWords: state.puzzle.words.length,
        elapsedSeconds: nextElapsed,
        hintsUsed: state.hintsUsed,
        accuracy,
        completed: false,
      };
      const prevDiffStats = state.stats.difficultyStats[state.puzzle.difficulty];
      const nextStats = {
        ...state.stats,
        totalPoints: state.stats.totalPoints + state.score,
        bestScore: Math.max(state.stats.bestScore, state.score),
        currentStreak: 0,
        difficultyStats: {
          ...state.stats.difficultyStats,
          [state.puzzle.difficulty]: {
            ...prevDiffStats,
            bestScore: Math.max(prevDiffStats.bestScore, state.score),
            totalScore: prevDiffStats.totalScore + state.score,
          },
        },
      };
      const nextHistory = [record, ...state.history].slice(0, 50);

      // Grant partial XP / coins / miles for words found
      const partialRewards = calculatePuzzleRewards({
        difficultyId: state.puzzle.difficulty,
        wordsFound: state.foundWords.length,
        totalWords: state.puzzle.words.length,
        score: state.score,
        hintsUsed: state.hintsUsed,
        completed: false,
        mode: 'solo',
      });
      const gamRes = applyGamificationEvent(state.gamification, nextStats, {
        rewardKey: `timeout:${state.puzzle.id}`,
        rewardType: 'puzzle',
        xp: partialRewards.xp,
        coins: partialRewards.coins,
        miles: partialRewards.miles,
        countActivity: state.foundWords.length > 0,
        progressDelta: {
          wordsFound: state.foundWords.length,
          milesEarned: partialRewards.miles,
        },
      });

      persistSnapshot({
        ...state,
        stats: nextStats,
        history: nextHistory,
        gamification: gamRes.gamification,
      });
      playInvalidSound(state.profile.soundEnabled);

      set({
        timeRemaining: 0,
        elapsedSeconds: nextElapsed,
        status: 'timeout',
        activeHint: null,
        stats: nextStats,
        history: nextHistory,
        gamification: gamRes.gamification,
        rewardNotifications: [...state.rewardNotifications, ...gamRes.notifications],
        completionSummary: {
          ...record,
          bonusBreakdown: { completionBonus: 0, timeBonus: 0, noHintBonus: 0, total: 0 },
          rewardsEarned: gamRes.rewardDelta,
          isNewBest: state.score > state.stats.bestScore && state.score > 0,
          previousBest: state.stats.bestScore,
        },
      });
      return;
    }

    set({
      timeRemaining: nextRemaining,
      elapsedSeconds: nextElapsed,
    });
  },

  submitSelection: (cells) => {
    const state = get();
    if (state.status !== 'playing' || !state.puzzle) return { status: 'ignored' };

    const result = validateSelection({
      cells,
      grid: state.puzzle.grid,
      targetWords: state.puzzle.words,
      foundWordIds: state.foundWords.map((fw) => fw.id),
      allowBackward: state.puzzle.allowBackward,
      allowedDirections: state.puzzle.allowedDirections,
    });

    if (result.status === 'ignored') return result;

    if (result.status === 'already-found') {
      set({
        lastFeedback: {
          id: Date.now(),
          type: 'already-found',
          message: `"${result.matchedWord.display}" is already found!`,
        },
      });
      return result;
    }

    if (result.status === 'invalid') {
      const penalty = calculateWrongSelectionPenalty(state.puzzle.difficulty);
      const nextScore = applyScoreDelta(state.score, -penalty);
      playInvalidSound(state.profile.soundEnabled);
      set({
        score: nextScore,
        wordStreak: 0,
        wrongSelections: state.wrongSelections + 1,
        lastFeedback: {
          id: Date.now(),
          type: 'invalid',
          message: result.letters
            ? `"${result.letters}" is not a target word`
            : result.reason,
          points: -penalty,
        },
      });
      return result;
    }

    const nextStreak = state.wordStreak + 1;
    const pts = calculateWordFoundPoints(state.puzzle.difficulty, nextStreak);
    const colorIndex = state.foundWords.length;
    const color = getWordColor(colorIndex);
    const newFound = {
      id: result.matchedWord.id,
      word: result.matchedWord.word,
      display: result.matchedWord.display,
      cells: result.selectedCells,
      colorIndex,
      color,
      foundAt: Date.now(),
    };
    const nextFoundWords = [...state.foundWords, newFound];
    const nextBestWordStreak = Math.max(state.bestWordStreakInGame, nextStreak);
    const nextHighestStreak = Math.max(state.stats.highestStreak, nextStreak);
    const clearHint =
      state.activeHint && state.activeHint.wordId === newFound.id
        ? null
        : state.activeHint;

    const allFound = nextFoundWords.length === state.puzzle.words.length;

    if (!allFound) {
      playWordFoundSound(state.profile.soundEnabled, nextStreak);
      const nextStats = {
        ...state.stats,
        totalWordsFound: state.stats.totalWordsFound + 1,
        highestStreak: nextHighestStreak,
      };
      persistSnapshot({ ...state, stats: nextStats });

      set({
        foundWords: nextFoundWords,
        score: applyScoreDelta(state.score, pts.total),
        wordStreak: nextStreak,
        bestWordStreakInGame: nextBestWordStreak,
        activeHint: clearHint,
        stats: nextStats,
        lastFeedback: {
          id: Date.now(),
          type: 'found',
          message:
            pts.streakBonus > 0
              ? `Found ${newFound.display}! Streak ×${nextStreak}`
              : `Found ${newFound.display}!`,
          points: pts.total,
        },
      });
      return result;
    }

    // Puzzle completed!
    const bonusBreakdown = calculateCompletionBonus({
      difficultyId: state.puzzle.difficulty,
      timeRemainingSeconds: state.timeRemaining,
      timeLimitSeconds: state.puzzle.timeLimitSeconds,
      hintsUsed: state.hintsUsed,
      completed: true,
    });
    const finalScore = applyScoreDelta(state.score, pts.total + bonusBreakdown.total);
    const accuracy = calculateAccuracy(nextFoundWords.length, state.wrongSelections);
    const previousBest = state.stats.bestScore;
    const isNewBest = finalScore > previousBest;

    const record = {
      id: `game-${Date.now()}`,
      date: new Date().toISOString(),
      difficulty: state.puzzle.difficulty,
      category: state.puzzle.category,
      score: finalScore,
      wordsFound: nextFoundWords.length,
      totalWords: state.puzzle.words.length,
      elapsedSeconds: state.elapsedSeconds,
      hintsUsed: state.hintsUsed,
      accuracy,
      completed: true,
    };

    const prevDiffStats = state.stats.difficultyStats[state.puzzle.difficulty];
    const nextStats = {
      ...state.stats,
      gamesCompleted: state.stats.gamesCompleted + 1,
      totalWordsFound: state.stats.totalWordsFound + 1,
      totalPoints: state.stats.totalPoints + finalScore,
      bestScore: Math.max(previousBest, finalScore),
      bestTimeSeconds:
        state.stats.bestTimeSeconds === null
          ? state.elapsedSeconds
          : Math.min(state.stats.bestTimeSeconds, state.elapsedSeconds),
      currentStreak: state.stats.currentStreak + 1,
      highestStreak: Math.max(nextHighestStreak, state.stats.currentStreak + 1),
      difficultyStats: {
        ...state.stats.difficultyStats,
        [state.puzzle.difficulty]: {
          ...prevDiffStats,
          completed: prevDiffStats.completed + 1,
          bestScore: Math.max(prevDiffStats.bestScore, finalScore),
          totalScore: prevDiffStats.totalScore + finalScore,
        },
      },
    };
    const nextHistory = [record, ...state.history].slice(0, 50);

    // Gamification rewards (XP, Coins, Miles, Challenges, Achievements, Streak)
    const puzzleRewards = calculatePuzzleRewards({
      difficultyId: state.puzzle.difficulty,
      wordsFound: nextFoundWords.length,
      totalWords: state.puzzle.words.length,
      score: finalScore,
      hintsUsed: state.hintsUsed,
      completed: true,
      mode: 'solo',
      dailyStreak: state.gamification.dailyStreak || 1,
    });
    const diffMetricKey = `${state.puzzle.difficulty}Completed`;
    const gamRes = applyGamificationEvent(state.gamification, nextStats, {
      rewardKey: `puzzle:${state.puzzle.id}`,
      rewardType: 'puzzle',
      xp: puzzleRewards.xp,
      coins: puzzleRewards.coins,
      miles: puzzleRewards.miles,
      countActivity: true,
      maxWordsSingleGame: state.puzzle.words.length,
      progressDelta: {
        wordsFound: nextFoundWords.length,
        puzzlesCompleted: 1,
        noHintWins: state.hintsUsed === 0 ? 1 : 0,
        mediumPlusWins: ['medium', 'hard', 'expert'].includes(state.puzzle.difficulty) ? 1 : 0,
        hardPlusWins: ['hard', 'expert'].includes(state.puzzle.difficulty) ? 1 : 0,
        milesEarned: puzzleRewards.miles,
      },
      metricsDelta: {
        [diffMetricKey]: 1,
        noHintWins: state.hintsUsed === 0 ? 1 : 0,
      },
    });

    persistSnapshot({
      ...state,
      stats: nextStats,
      history: nextHistory,
      gamification: gamRes.gamification,
    });
    playCompletionSound(state.profile.soundEnabled);

    set({
      foundWords: nextFoundWords,
      score: finalScore,
      wordStreak: nextStreak,
      bestWordStreakInGame: nextBestWordStreak,
      status: 'completed',
      activeHint: null,
      stats: nextStats,
      history: nextHistory,
      gamification: gamRes.gamification,
      rewardNotifications: [...state.rewardNotifications, ...gamRes.notifications],
      completionSummary: {
        ...record,
        bonusBreakdown,
        rewardsEarned: gamRes.rewardDelta,
        isNewBest,
        previousBest,
      },
      lastFeedback: {
        id: Date.now(),
        type: 'found',
        message: `Puzzle complete! Found ${newFound.display}!`,
        points: pts.total + bonusBreakdown.total,
      },
    });
    return result;
  },

  useHint: () => {
    const state = get();
    if (state.status !== 'playing' || !state.puzzle) return null;
    if (state.hintsRemaining <= 0) return null;

    const foundSet = new Set(state.foundWords.map((fw) => fw.id));
    const remaining = state.puzzle.words.filter((w) => !foundSet.has(w.id));
    if (remaining.length === 0) return null;

    const target = remaining[0];
    const penalty = calculateHintPenalty(state.puzzle.difficulty);
    const hint = {
      wordId: target.id,
      display: target.display,
      start: target.start,
      direction: target.direction,
      createdAt: Date.now(),
    };

    playHintSound(state.profile.soundEnabled);

    set({
      hintsRemaining: state.hintsRemaining - 1,
      hintsUsed: state.hintsUsed + 1,
      score: applyScoreDelta(state.score, -penalty),
      activeHint: hint,
      lastFeedback: {
        id: Date.now(),
        type: 'hint',
        message: `Hint: "${target.display}" starts at row ${target.start.row + 1}, col ${target.start.col + 1}`,
        points: -penalty,
      },
    });

    return hint;
  },

  clearHint: () => set({ activeHint: null }),
  clearFeedback: () => set({ lastFeedback: null }),
}));
