import React, { Suspense, lazy, useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import RewardToastQueue from './components/RewardToastQueue.jsx';
import { useGameStore } from './store/gameStore.js';
import LandingPage from './pages/LandingPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import GamePage from './pages/GamePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import { parseVersusInviteParams } from './engine/versusEngine.js';
import { getShopItemById } from './data/gamification.js';

const StatisticsPage = lazy(() => import('./pages/StatisticsPage.jsx'));
const CoopPage = lazy(() => import('./pages/CoopPage.jsx'));
const VersusPage = lazy(() => import('./pages/VersusPage.jsx'));
const ChallengesPage = lazy(() => import('./pages/ChallengesPage.jsx'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage.jsx'));
const ShopPage = lazy(() => import('./pages/ShopPage.jsx'));

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-[#94A3B8]">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#7C5CFC] border-t-transparent" />
        Loading…
      </div>
    </div>
  );
}

export default function App() {
  const activePage = useGameStore((s) => s.activePage);
  const navigate = useGameStore((s) => s.navigate);
  const equippedBackground = useGameStore((s) => s.gamification.equippedBackground);
  const equippedTheme = useGameStore((s) => s.gamification.equippedTheme);
  const equippedSelectionEffect = useGameStore((s) => s.gamification.equippedSelectionEffect);
  const [inviteCode, setInviteCode] = useState('');

  // Support direct 1v1 invitation links (?mode=versus&code=XXXXXX)
  useEffect(() => {
    const parsed = parseVersusInviteParams();
    if (parsed.isVersus) {
      if (parsed.code) setInviteCode(parsed.code);
      navigate('versus');
    }
  }, [navigate]);

  // Apply equipped Reward Shop background live
  const bgItem = getShopItemById(equippedBackground);
  const appStyle = bgItem?.css ? { background: bgItem.css } : undefined;
  const bgAnimClass = bgItem?.bgClass || '';

  return (
    <div
      className={`flex min-h-screen flex-col transition-colors duration-300 ${bgAnimClass}`}
      style={appStyle}
      data-theme={equippedTheme}
      data-selection={equippedSelectionEffect}
    >
      <Navbar />
      <main className="flex-1">
        {activePage === 'landing' && <LandingPage />}
        {activePage === 'dashboard' && <Dashboard />}
        {activePage === 'game' && <GamePage />}
        {activePage === 'coop' && (
          <Suspense fallback={<PageLoader />}>
            <CoopPage />
          </Suspense>
        )}
        {activePage === 'versus' && (
          <Suspense fallback={<PageLoader />}>
            <VersusPage initialInviteCode={inviteCode} />
          </Suspense>
        )}
        {activePage === 'challenges' && (
          <Suspense fallback={<PageLoader />}>
            <ChallengesPage />
          </Suspense>
        )}
        {activePage === 'achievements' && (
          <Suspense fallback={<PageLoader />}>
            <AchievementsPage />
          </Suspense>
        )}
        {activePage === 'shop' && (
          <Suspense fallback={<PageLoader />}>
            <ShopPage />
          </Suspense>
        )}
        {activePage === 'stats' && (
          <Suspense fallback={<PageLoader />}>
            <StatisticsPage />
          </Suspense>
        )}
        {activePage === 'profile' && <ProfilePage />}
      </main>
      <RewardToastQueue />
    </div>
  );
}
