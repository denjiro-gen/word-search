import React, { useState } from 'react';
import {
  BarChart3,
  Gamepad2,
  Home,
  LayoutDashboard,
  Menu,
  Swords,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore.js';

const NAV_ITEMS = [
  { id: 'landing', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'coop', label: 'Play Together', icon: Users },
  { id: 'versus', label: '1v1 Versus', icon: Swords },
  { id: 'stats', label: 'Statistics', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function Navbar() {
  const activePage = useGameStore((s) => s.activePage);
  const navigate = useGameStore((s) => s.navigate);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const soundEnabled = useGameStore((s) => s.profile.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id) => {
    navigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-400/10 bg-[#0B1020]/80 backdrop-blur-xl safe-area-pad">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand logo */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="flex items-center gap-2.5 text-left transition-transform hover:scale-[1.01]"
          aria-label="Go to WordHunt 3D home"
        >
          <img
            src="/logo.png"
            alt="WordHunt 3D logo"
            className="h-10 w-10 rounded-xl object-contain drop-shadow"
          />
          <div className="leading-tight">
            <span className="block font-display text-base font-bold tracking-tight text-white">
              WordHunt <span className="text-[#39D5C8]">3D</span>
            </span>
          </div>
        </button>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#7C5CFC]/20 text-white'
                    : 'text-[#94A3B8] hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2">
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
            onClick={() => startNewGame()}
            className="btn-primary hidden px-4 py-2 text-sm sm:inline-flex"
          >
            <Gamepad2 className="h-4 w-4" />
            Quick Play
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/15 bg-[#182338]/70 text-white md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-400/10 bg-[#0F172A]/95 px-4 py-3 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    active ? 'bg-[#7C5CFC]/20 text-white' : 'text-[#94A3B8] hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                startNewGame();
              }}
              className="btn-primary mt-2 w-full py-2.5 text-sm"
            >
              <Gamepad2 className="h-4 w-4" />
              Play Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
