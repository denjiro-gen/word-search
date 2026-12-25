import React, { Suspense, lazy, useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import { useGameStore } from './store/gameStore.js';
import LandingPage from './pages/LandingPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import GamePage from './pages/GamePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import { parseVersusInviteParams } from './engine/versusEngine.js';

const StatisticsPage = lazy(() => import('./pages/StatisticsPage.jsx'));
const CoopPage = lazy(() => import('./pages/CoopPage.jsx'));
const VersusPage = lazy(() => import('./pages/VersusPage.jsx'));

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
  const [inviteCode, setInviteCode] = useState('');

  // Support direct 1v1 invitation links (?mode=versus&code=XXXXXX)
  useEffect(() => {
    const parsed = parseVersusInviteParams();
    if (parsed.isVersus) {
      if (parsed.code) setInviteCode(parsed.code);
      navigate('versus');
    }
  }, [navigate]);

  return (
    <div className="flex min-h-screen flex-col">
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
        {activePage === 'stats' && (
          <Suspense fallback={<PageLoader />}>
            <StatisticsPage />
          </Suspense>
        )}
        {activePage === 'profile' && <ProfilePage />}
      </main>
    </div>
  );
}
