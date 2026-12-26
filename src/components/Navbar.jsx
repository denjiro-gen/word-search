import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Coins,
  Gamepad2,
  Home,
  LayoutDashboard,
  Menu,
  ShoppingBag,
  Swords,
  Target,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';
import { computeLevelFromXp } from '../engine/gamificationEngine.js';
import { formatNumber } from '../utils/helpers.js';

const NAV_ITEMS = [
  { id: 'landing', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Play', icon: LayoutDashboard },
  { id: 'coop', label: 'Co-op', icon: Users },
  { id: 'versus', label: '1v1', icon: Swords },
  { id: 'challenges', label: 'Quests', icon: Target },
  { id: 'achievements', label: 'Badges', icon: Award },
  { id: 'shop', label: 'Shop', icon: ShoppingBag },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function Navbar() {
  const activePage = useGameStore((s) => s.activePage);
  const navigate = useGameStore((s) => s.navigate);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const soundEnabled = useGameStore((s) => s.profile.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const xp = useGameStore((s) => s.gamification.xp);
  const coins = useGameStore((s) => s.gamification.coins);
  const [mobileOpen, setMobileOpen] = useState(false);

  const lvl = computeLevelFromXp(xp);

  const handleNav = (id) => {
    navigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-400/10 bg-[#0B1020]/82 backdrop-blur-xl safe-area-pad">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Brand logo */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="flex shrink-0 items-center gap-2 text-left transition-transform hover:scale-[1.01]"
          aria-label="Go to WordHunt 3D home"
        >
          <img
            src="/logo.png"
            alt="WordHunt 3D logo"
            className="h-9 w-9 rounded-xl object-contain drop-shadow sm:h-10 sm:w-10"
          />
          <span className="hidden font-display text-base font-bold tracking-tight text-white sm:block">
            WordHunt <span className="text-[#39D5C8]">3D</span>
          </span>
        </button>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors xl:px-3 xl:text-sm ${
                  active
                    ? 'bg-[#7C5CFC]/22 text-white'
                    : 'text-[#94A3B8] hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Right HUD: Level + Coins + Sound + Quick Play */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="hidden items-center gap-1.5 rounded-xl border border-[#7C5CFC]/35 bg-[#7C5CFC]/15 px-2.5 py-1.5 text-xs font-bold text-[#DDD6FE] hover:bg-[#7C5CFC]/25 sm:inline-flex"
            title={`Level ${lvl.level} – ${lvl.title}`}
          >
            <span>Lv.{lvl.level}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('shop')}
            className="inline-flex items-center gap-1 rounded-xl border border-[#FFD166]/35 bg-[#FFD166]/12 px-2.5 py-1.5 text-xs font-bold text-[#FDE68A] hover:bg-[#FFD166]/20 tabular-nums"
            title="Coin balance — open Reward Shop"
          >
            <Coins className="h-3.5 w-3.5 text-[#FFD166]" />
            <span>{formatNumber(coins)}</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/15 bg-[#182338]/70 text-[#94A3B8] transition-colors hover:border-[#39D5C8]/40 hover:text-white"
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound On' : 'Sound Off'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-[#39D5C8]" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/15 bg-[#182338]/70 text-white lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / tablet drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-400/10 bg-[#0F172A]/95 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                    active ? 'bg-[#7C5CFC]/25 text-white' : 'text-[#94A3B8] hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              startNewGame();
            }}
            className="btn-primary mt-3 w-full py-2.5 text-sm"
          >
            <Gamepad2 className="h-4 w-4" />
            Quick Play
          </button>
        </div>
      )}
    </header>
  );
}
