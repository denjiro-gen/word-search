import React, { Suspense, lazy } from 'react';
import Navbar from './components/Navbar.jsx';
import { useGameStore } from './store/gameStore.js';
import LandingPage from './pages/LandingPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import GamePage from './pages/GamePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

const StatisticsPage = lazy(() => import('./pages/StatisticsPage.jsx'));
const CoopPage = lazy(() => import('./pages/CoopPage.jsx'));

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
