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
import { getDifficultyConfig } from '../data/difficulties.js';
import { getWordColor } from '../utils/helpers.js';
import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
} from '../utils/storage.js';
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

function getInitialPersisted() {
  const saved = loadPersistedState();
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
  };
}

function persistSnapshot(state) {
  savePersistedState({
    profile: state.profile,
    stats: state.stats,
    history: state.history,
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

const persisted = getInitialPersisted();

export const useGameStore = create((set, get) => ({
  // Navigation view: 'landing' | 'dashboard' | 'game' | 'stats' | 'profile'
  activePage: 'landing',

  // Persisted player state
  profile: persisted.profile,
  stats: persisted.stats,
  history: persisted.history,

  // Active game session state
  selectedDifficulty: persisted.profile.preferredDifficulty || 'medium',
  selectedCategory: persisted.profile.preferredCategory || 'animals',
  puzzle: null,
  status: 'idle', // 'idle' | 'playing' | 'paused' | 'completed' | 'timeout'
  foundWords: [], // [{ id, word, display, cells, colorIndex, foundAt }]
  score: 0,
  wordStreak: 0,
  bestWordStreakInGame: 0,
  hintsRemaining: 0,
  hintsUsed: 0,
  activeHint: null, // { wordId, start: {row, col}, direction, revealAt }
  wrongSelections: 0,
  timeRemaining: 0,
  elapsedSeconds: 0,
  lastFeedback: null, // { type: 'found'|'invalid'|'hint'|'already-found', message, points?, id }
  completionSummary: null,
  timerWarningPlayed: false,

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
      stats: { ...DEFAULT_STATS, difficultyStats: { ...DEFAULT_STATS.difficultyStats }, categoryCounts: {} },
      history: [],
      puzzle: null,
      status: 'idle',
      activePage: 'dashboard',
    });
  },

  setSelectionOptions: ({ difficulty, category }) => {
    set((state) => {
      const nextDiff = difficulty || state.selectedDifficulty;
      const nextCat = category || state.selectedCategory;
      const profile = {
        ...state.profile,
        preferredDifficulty: nextDiff,
        preferredCategory: nextCat,
      };
      persistSnapshot({ ...state, profile });
      return {
        selectedDifficulty: nextDiff,
        selectedCategory: nextCat,
        profile,
      };
    });
  },

  // Game lifecycle
  startNewGame: (overrideOptions = {}) => {
    const state = get();
    const difficulty = overrideOptions.difficulty || state.selectedDifficulty;
    const category = overrideOptions.category || state.selectedCategory;
    const puzzle = generateWordSearch({ difficulty, category });
    const diffCfg = getDifficultyConfig(difficulty);

    playClickSound(state.profile.soundEnabled);

    // Update games played & category/difficulty play counts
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
      puzzle,
      status: 'playing',
      foundWords: [],
      score: 0,
      wordStreak: 0,
      bestWordStreakInGame: 0,
      hintsRemaining: diffCfg.maxHints,
      hintsUsed: 0,
      activeHint: null,
      wrongSelections: 0,
      timeRemaining: diffCfg.timeLimitSeconds,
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
      // Time up — no completion bonus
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
      persistSnapshot({ ...state, stats: nextStats, history: nextHistory });
      playInvalidSound(state.profile.soundEnabled);

      set({
        timeRemaining: 0,
        elapsedSeconds: nextElapsed,
        status: 'timeout',
        activeHint: null,
        stats: nextStats,
        history: nextHistory,
        completionSummary: {
          ...record,
          bonusBreakdown: { completionBonus: 0, timeBonus: 0, noHintBonus: 0, total: 0 },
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

    if (result.status === 'ignored') {
      return result;
    }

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

    // Valid undiscovered target word found!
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
    persistSnapshot({ ...state, stats: nextStats, history: nextHistory });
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
      completionSummary: {
        ...record,
        bonusBreakdown,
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
