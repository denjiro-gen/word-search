import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  Award,
  Check,
  Coins,
  Flame,
  Navigation,
  Save,
  ShoppingBag,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import { DIFFICULTY_LIST } from '../data/difficulties.js';
import { CATEGORIES, RANDOM_CATEGORY, getCategoryById } from '../data/categories.js';
import { getShopItemById, SHOP_ITEMS, getRarityMeta } from '../data/shopCatalog.js';
import {
  computeLevelFromXp,
  evaluateAchievements,
  evaluateMilesMilestones,
} from '../engine/gamificationEngine.js';
import { formatNumber, formatTime } from '../utils/helpers.js';

export default function ProfilePage() {
  const profile = useGameStore((s) => s.profile);
  const stats = useGameStore((s) => s.stats);
  const gamification = useGameStore((s) => s.gamification);
  const updateProfile = useGameStore((s) => s.updateProfile);
  const setSelectionOptions = useGameStore((s) => s.setSelectionOptions);
  const navigate = useGameStore((s) => s.navigate);
  const resetAllData = useGameStore((s) => s.resetAllData);

  const [nameInput, setNameInput] = useState(profile.name);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const levelInfo = useMemo(() => computeLevelFromXp(gamification.xp), [gamification.xp]);
  const avatarItem = getShopItemById(gamification.equippedAvatar);
  const frameItem = getShopItemById(gamification.equippedFrame);
  const auraItem = getShopItemById(gamification.equippedAura);
  const titleItem = getShopItemById(gamification.equippedTitle);
  const displayTitle =
    titleItem && titleItem.id !== 'title-default' ? titleItem.name : levelInfo.title;
  const isUltimateTitle = titleItem?.rarity === 'ultimate';
  const ownedCollectibles = useMemo(
    () =>
      SHOP_ITEMS.filter(
        (i) => i.type === 'collectible' && gamification.ownedItems.includes(i.id)
      ),
    [gamification.ownedItems]
  );

  const { items: achievements } = useMemo(
    () =>
      evaluateAchievements(
        {
          ...gamification.metrics,
          gamesCompleted: Math.max(gamification.metrics.gamesCompleted || 0, stats.gamesCompleted || 0),
          totalWordsFound: Math.max(gamification.metrics.totalWordsFound || 0, stats.totalWordsFound || 0),
          bestDailyStreak: Math.max(gamification.metrics.bestDailyStreak || 0, gamification.bestDailyStreak || 0),
          totalMiles: gamification.totalMiles || 0,
        },
        gamification.unlockedAchievementIds
      ),
    [gamification, stats]
  );

  const milesInfo = useMemo(
    () => evaluateMilesMilestones(gamification.totalMiles, gamification.claimedMilesIds),
    [gamification.totalMiles, gamification.claimedMilesIds]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const handleSaveName = (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Explorer';
    updateProfile({ name: cleaned });
    setNameInput(cleaned);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#7C5CFC]">
          Player Profile
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Level, Rewards &amp; Customization
        </h1>
      </div>

      {/* Hero profile card with XP bar, equipped avatar & title */}
      <div className="card-surface mt-6 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative flex items-center justify-center">
              {auraItem?.auraClass && <span className={`aura-layer ${auraItem.auraClass}`} />}
              <div className={`frame-wrap relative z-10 ${frameItem?.frameClass || ''}`}>
                <div
                  className="frame-inner flex h-16 w-16 shrink-0 items-center justify-center text-3xl shadow-accent"
                  style={{
                    backgroundColor: `${avatarItem?.color || '#7C5CFC'}28`,
                    border: frameItem?.frameClass ? undefined : `2px solid ${avatarItem?.color || '#7C5CFC'}`,
                  }}
                >
                  {avatarItem?.emoji || '🧭'}
                </div>
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-white">{profile.name}</h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD166]/45 bg-[#FFD166]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FDE68A]">
                  <Sparkles className="h-3 w-3" />
                  <span
                    className={isUltimateTitle ? 'title-ultimate-text' : ''}
                    style={
                      !isUltimateTitle && titleItem?.titleColor
                        ? { color: titleItem.titleColor }
                        : undefined
                    }
                  >
                    {displayTitle}
                  </span>
                </span>
              </div>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Level <strong className="text-white">{levelInfo.level}</strong> ·{' '}
                {formatNumber(gamification.xp)} total XP · Fav:{' '}
                <strong className="text-[#39D5C8]">
                  {getCategoryById(stats.favoriteCategory || 'animals').name}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => navigate('shop')} className="btn-secondary px-4 py-2 text-xs">
              <ShoppingBag className="h-3.5 w-3.5" /> Customize in Shop
            </button>
            <button type="button" onClick={() => navigate('achievements')} className="btn-secondary px-4 py-2 text-xs">
              <Award className="h-3.5 w-3.5" /> View Badges
            </button>
          </div>
        </div>

        {/* XP Level progress bar */}
        <div className="mt-5 rounded-2xl bg-[#0B1020]/60 p-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#C4B5FD]">
              Level {levelInfo.level} → Level {levelInfo.level + 1}
            </span>
            <span className="font-mono font-bold text-white tabular-nums">
              {formatNumber(levelInfo.currentLevelXp)} / {formatNumber(levelInfo.nextLevelXp)} XP ({levelInfo.progressPct}%)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] via-[#39D5C8] to-[#34D399] transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>

        {/* Stats summary grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl bg-[#0B1020]/60 p-3 text-center">
            <p className="text-[10px] uppercase text-[#94A3B8]">Puzzles Won</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#34D399] tabular-nums">
              {formatNumber(stats.gamesCompleted)}
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1020]/60 p-3 text-center">
            <p className="text-[10px] uppercase text-[#94A3B8]">Words Found</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#39D5C8] tabular-nums">
              {formatNumber(stats.totalWordsFound)}
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1020]/60 p-3 text-center">
            <p className="text-[10px] uppercase text-[#94A3B8]">Badges</p>
            <p className="mt-1 font-display text-lg font-extrabold text-[#FFD166] tabular-nums">
              {unlockedCount}/{achievements.length}
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1020]/60 p-3 text-center">
            <p className="text-[10px] uppercase text-[#94A3B8]">Best Streak</p>
            <p className="mt-1 inline-flex items-center gap-1 font-display text-lg font-extrabold text-[#F97316] tabular-nums">
              <Flame className="h-4 w-4" />
              {gamification.bestDailyStreak}d
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1020]/60 p-3 text-center">
            <p className="text-[10px] uppercase text-[#94A3B8]">Coins</p>
            <p className="mt-1 inline-flex items-center gap-1 font-display text-lg font-extrabold text-[#FFD166] tabular-nums">
              <Coins className="h-4 w-4" />
              {formatNumber(gamification.coins)}
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1020]/60 p-3 text-center">
            <p className="text-[10px] uppercase text-[#94A3B8]">Miles</p>
            <p className="mt-1 inline-flex items-center gap-1 font-mono text-sm font-extrabold text-[#39D5C8] tabular-nums">
              <Navigation className="h-3.5 w-3.5" />
              {formatNumber(gamification.totalMiles)}
            </p>
          </div>
        </div>

        {/* Miles summary */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-400/12 bg-[#0B1020]/45 px-4 py-2.5 text-xs text-[#94A3B8]">
          <span>
            Best Time:{' '}
            <strong className="font-mono text-white">
              {stats.bestTimeSeconds !== null ? formatTime(stats.bestTimeSeconds) : '--:--'}
            </strong>
          </span>
          {milesInfo.nextMilestone ? (
            <span>
              Next Milestone: <strong className="text-[#FFD166]">{milesInfo.nextMilestone.label}</strong> ({milesInfo.nextMilestone.title})
            </span>
          ) : (
            <span className="font-bold text-[#FFD166]">1,000,000 Miles Legend!</span>
          )}
        </div>

        {/* Name form */}
        <form onSubmit={handleSaveName} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label htmlFor="player-name" className="block text-xs font-semibold text-[#94A3B8]">
              Player Name
            </label>
            <input
              id="player-name"
              type="text"
              maxLength={24}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/70 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#39D5C8] focus:outline-none"
              placeholder="Enter your player name"
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full px-5 py-2.5 text-sm sm:w-auto">
              {savedNotice ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {savedNotice ? 'Saved' : 'Save Name'}
            </button>
          </div>
        </form>
      </div>

      {/* Permanent Limited Edition Collectible Showcase */}
      <div className="card-surface mt-6 rounded-3xl p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Collectible Vault</h2>
            <p className="text-xs text-[#94A3B8]">
              Permanent limited-edition relics acquired from the Luxury Boutique.
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-[#FFD166]">
            {ownedCollectibles.length} / {SHOP_ITEMS.filter((i) => i.type === 'collectible').length}
          </span>
        </div>

        {ownedCollectibles.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-500/30 bg-[#0B1020]/45 p-6 text-center text-xs text-[#94A3B8]">
            No collectibles yet. Visit the{' '}
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="font-bold text-[#39D5C8] hover:underline"
            >
              Luxury Shop
            </button>{' '}
            to begin your collection.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ownedCollectibles.map((col) => {
              const rMeta = getRarityMeta(col.rarity);
              return (
                <div
                  key={col.id}
                  className="flex flex-col items-center rounded-2xl border bg-[#0B1020]/65 p-3 text-center"
                  style={{ borderColor: rMeta.border, boxShadow: rMeta.glow }}
                >
                  <span className="text-3xl">{col.emoji}</span>
                  <p className="mt-1.5 text-xs font-bold text-white">{col.name}</p>
                  <span className="mt-0.5 text-[9px] font-bold uppercase" style={{ color: rMeta.color }}>
                    {col.limitedTag || rMeta.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preferences */}
      <div className="card-surface mt-6 rounded-3xl p-6">
        <h2 className="font-display text-lg font-bold text-white">Game Preferences</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-difficulty" className="block text-xs font-semibold text-[#94A3B8]">
              Default Difficulty
            </label>
            <select
              id="pref-difficulty"
              value={profile.preferredDifficulty}
              onChange={(e) => setSelectionOptions({ difficulty: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#39D5C8] focus:outline-none"
            >
              {DIFFICULTY_LIST.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.minWordCount}–{d.maxWordCount} words)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pref-category" className="block text-xs font-semibold text-[#94A3B8]">
              Default Category
            </label>
            <select
              id="pref-category"
              value={profile.preferredCategory}
              onChange={(e) => setSelectionOptions({ category: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-400/20 bg-[#0B1020]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#39D5C8] focus:outline-none"
            >
              {[...CATEGORIES, RANDOM_CATEGORY].map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => updateProfile({ soundEnabled: !profile.soundEnabled })}
            className="flex items-center justify-between rounded-2xl border border-slate-400/15 bg-[#0B1020]/55 px-4 py-3 text-left transition-colors hover:border-[#39D5C8]/40"
          >
            <span className="flex items-center gap-3">
              {profile.soundEnabled ? (
                <Volume2 className="h-5 w-5 text-[#39D5C8]" />
              ) : (
                <VolumeX className="h-5 w-5 text-slate-500" />
              )}
              <span>
                <span className="block text-sm font-semibold text-white">Sound Effects</span>
                <span className="text-xs text-[#94A3B8]">Clicks, discoveries, and win fanfare</span>
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                profile.soundEnabled
                  ? 'bg-[#34D399]/15 text-[#34D399]'
                  : 'bg-slate-700/60 text-slate-400'
              }`}
            >
              {profile.soundEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateProfile({ reducedMotion: !profile.reducedMotion })}
            className="flex items-center justify-between rounded-2xl border border-slate-400/15 bg-[#0B1020]/55 px-4 py-3 text-left transition-colors hover:border-[#7C5CFC]/40"
          >
            <span className="flex items-center gap-3">
              <Accessibility className="h-5 w-5 text-[#7C5CFC]" />
              <span>
                <span className="block text-sm font-semibold text-white">Reduced Motion</span>
                <span className="text-xs text-[#94A3B8]">Disable 3D backgrounds &amp; heavy motion</span>
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                profile.reducedMotion
                  ? 'bg-[#FFD166]/20 text-[#FFD166]'
                  : 'bg-slate-700/60 text-slate-400'
              }`}
            >
              {profile.reducedMotion ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* Danger zone */}
      <div className="mt-8 rounded-2xl border border-[#FB7185]/25 bg-[#FB7185]/5 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-bold text-white">Reset Local Progress</h3>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Clear saved statistics, coins, XP, badges, and history from LocalStorage.
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#FB7185]/40 bg-[#FB7185]/15 px-4 py-2 text-xs font-semibold text-[#FDA4AF] hover:bg-[#FB7185]/25"
            >
              <Trash2 className="h-4 w-4" /> Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmReset(false);
                }}
                className="rounded-xl bg-[#FB7185] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-slate-500/30 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
