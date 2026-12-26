import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Coins, Flame, Navigation, Sparkles, Trophy, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import { formatNumber } from '../utils/helpers.js';

const TYPE_STYLE = {
  achievement: {
    border: 'border-[#FFD166]/55',
    bg: 'bg-[#182338]/95',
    badge: 'text-[#FFD166]',
    icon: Trophy,
    label: 'Achievement Unlocked',
  },
  levelup: {
    border: 'border-[#7C5CFC]/65',
    bg: 'bg-[#191E3A]/95',
    badge: 'text-[#C4B5FD]',
    icon: Sparkles,
    label: 'Level Up!',
  },
  miles: {
    border: 'border-[#39D5C8]/60',
    bg: 'bg-[#112633]/95',
    badge: 'text-[#39D5C8]',
    icon: Navigation,
    label: 'Miles Milestone',
  },
  streak: {
    border: 'border-[#F97316]/60',
    bg: 'bg-[#261A18]/95',
    badge: 'text-[#FDBA74]',
    icon: Flame,
    label: 'Daily Streak',
  },
  challenge: {
    border: 'border-[#34D399]/60',
    bg: 'bg-[#112722]/95',
    badge: 'text-[#34D399]',
    icon: Award,
    label: 'Challenge Reward',
  },
};

export default function RewardToastQueue() {
  const notifications = useGameStore((s) => s.rewardNotifications);
  const dismissNotification = useGameStore((s) => s.dismissRewardNotification);
  const active = notifications[0] || null;

  useEffect(() => {
    if (!active) return undefined;
    const t = window.setTimeout(() => {
      dismissNotification(active.id);
    }, 4500);
    return () => window.clearTimeout(t);
  }, [active, dismissNotification]);

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:bottom-6 sm:right-6"
      aria-live="polite"
    >
      <AnimatePresence mode="wait">
        {active && (() => {
          const style = TYPE_STYLE[active.type] || TYPE_STYLE.achievement;
          const Icon = style.icon;
          return (
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-xl ${style.border} ${style.bg}`}
              role="status"
            >
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ${style.badge}`}>
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <p className={`text-[10px] font-bold uppercase tracking-widest ${style.badge}`}>
                  {style.label}
                </p>
                <p className="mt-0.5 text-sm font-bold text-white">{active.title}</p>
                {active.subtitle && (
                  <p className="mt-0.5 text-xs text-slate-300">{active.subtitle}</p>
                )}
                {(active.xp > 0 || active.coins > 0) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    {active.xp > 0 && (
                      <span className="rounded-md bg-[#7C5CFC]/25 px-2 py-0.5 text-[#DDD6FE]">
                        +{formatNumber(active.xp)} XP
                      </span>
                    )}
                    {active.coins > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FFD166]/20 px-2 py-0.5 text-[#FDE68A]">
                        <Coins className="h-3 w-3" /> +{formatNumber(active.coins)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismissNotification(active.id)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
