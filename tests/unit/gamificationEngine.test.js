import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateMilesFromScore,
  calculatePuzzleRewards,
  computeLevelFromXp,
  evaluateAchievements,
  evaluateDailyStreak,
  evaluateMilesMilestones,
  generateDailyChallenges,
  generateWeeklyChallenges,
} from '../../src/engine/gamificationEngine.js';
import { useGameStore } from '../../src/store/gameStore.js';

describe('Gamification Engine', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useGameStore.getState().resetAllData();
  });

  it('progresses levels and titles smoothly from total XP', () => {
    expect(computeLevelFromXp(0).level).toBe(1);
    expect(computeLevelFromXp(0).title).toBe('Word Seeker');
    expect(computeLevelFromXp(1500).level).toBeGreaterThan(3);
    expect(computeLevelFromXp(25000).level).toBeGreaterThan(10);
  });

  it('scales XP, coins, and miles rewards with word count, difficulty, and co-op mode', () => {
    const easy = calculatePuzzleRewards({
      difficultyId: 'easy',
      wordsFound: 12,
      totalWords: 12,
      score: 1400,
      hintsUsed: 1,
      completed: true,
      mode: 'solo',
    });
    const expert = calculatePuzzleRewards({
      difficultyId: 'expert',
      wordsFound: 50,
      totalWords: 50,
      score: 15000,
      hintsUsed: 0,
      completed: true,
      mode: 'coop',
    });

    expect(expert.xp).toBeGreaterThan(easy.xp * 3);
    expect(expert.coins).toBeGreaterThan(easy.coins * 3);
    expect(expert.miles).toBeGreaterThan(easy.miles * 10);
    expect(calculateMilesFromScore(2000, 'hard')).toBeGreaterThan(
      calculateMilesFromScore(2000, 'easy')
    );
  });

  it('evaluates Miles milestones from 10K all the way to 1,000,000 miles without duplicates', () => {
    const first = evaluateMilesMilestones(25000, []);
    expect(first.newlyReached.map((m) => m.id)).toEqual(['miles-10k', 'miles-20k']);
    expect(first.nextMilestone.id).toBe('miles-50k');

    const second = evaluateMilesMilestones(25000, ['miles-10k', 'miles-20k']);
    expect(second.newlyReached.length).toBe(0);

    const legend = evaluateMilesMilestones(1000000, []);
    expect(legend.newlyReached.some((m) => m.id === 'miles-1m')).toBe(true);
    expect(legend.overallPct).toBe(100);
  });

  it('tracks consecutive calendar-day streaks accurately', () => {
    const day1 = evaluateDailyStreak(null, 0, 0, '2026-12-01');
    expect(day1.currentDailyStreak).toBe(1);
    expect(day1.changed).toBe(true);

    const sameDay = evaluateDailyStreak('2026-12-01', 1, 1, '2026-12-01');
    expect(sameDay.changed).toBe(false);
    expect(sameDay.streakBonusCoins).toBe(0);

    const day2 = evaluateDailyStreak('2026-12-01', 1, 1, '2026-12-02');
    expect(day2.currentDailyStreak).toBe(2);
    expect(day2.bestDailyStreak).toBe(2);

    const missed = evaluateDailyStreak('2026-12-02', 2, 2, '2026-12-05');
    expect(missed.currentDailyStreak).toBe(1);
    expect(missed.bestDailyStreak).toBe(2);
  });

  it('generates rotating daily & weekly challenges and unlocks co-op achievements', () => {
    const daily = generateDailyChallenges('2026-12-26');
    const weekly = generateWeeklyChallenges('2026-W52');
    expect(daily.length).toBe(3);
    expect(weekly.length).toBe(3);

    const ach = evaluateAchievements(
      { coopCompleted: 1, coopWordsFound: 50, totalWordsFound: 50 },
      []
    );
    const ids = ach.newlyUnlocked.map((a) => a.id);
    expect(ids).toContain('coop-first');
    expect(ids).toContain('coop-words-50');
  });

  it('prevents duplicate shop purchases and deducts coins properly in store', () => {
    const store = useGameStore.getState();
    // Insufficient coins (avatar-fox is 12,000 coins in Rare tier)
    expect(store.purchaseShopItem('avatar-fox').ok).toBe(false);

    // Grant coins & purchase
    useGameStore.setState((s) => ({
      gamification: { ...s.gamification, coins: 20000 },
    }));
    const buy = useGameStore.getState().purchaseShopItem('avatar-fox');
    expect(buy.ok).toBe(true);
    expect(useGameStore.getState().gamification.coins).toBe(8000);
    expect(useGameStore.getState().gamification.equippedAvatar).toBe('avatar-fox');

    // Repeat purchase does NOT double-charge
    const dup = useGameStore.getState().purchaseShopItem('avatar-fox');
    expect(dup.alreadyOwned).toBe(true);
    expect(useGameStore.getState().gamification.coins).toBe(8000);
  });

  it('unlocks and equips every cosmetic inside a million-coin luxury bundle atomically', () => {
    useGameStore.setState((s) => ({
      gamification: { ...s.gamification, coins: 1200000 },
    }));
    const res = useGameStore.getState().purchaseShopItem('bundle-million');
    expect(res.ok).toBe(true);

    const gam = useGameStore.getState().gamification;
    expect(gam.coins).toBe(200000);
    expect(gam.ownedItems).toContain('bundle-million');
    expect(gam.ownedItems).toContain('avatar-crown');
    expect(gam.ownedItems).toContain('frame-sovereign');
    expect(gam.ownedItems).toContain('title-sovereign');
    expect(gam.ownedItems).toContain('theme-imperial');
    expect(gam.ownedItems).toContain('sel-starlight');

    expect(gam.equippedAvatar).toBe('avatar-crown');
    expect(gam.equippedFrame).toBe('frame-sovereign');
    expect(gam.equippedTitle).toBe('title-sovereign');
    expect(gam.equippedTheme).toBe('theme-imperial');
    expect(gam.equippedSelectionEffect).toBe('sel-starlight');

    // Re-buying bundle does not double-charge
    const dup = useGameStore.getState().purchaseShopItem('bundle-million');
    expect(dup.alreadyOwned).toBe(true);
    expect(useGameStore.getState().gamification.coins).toBe(200000);
  });
});
