import React, { lazy, Suspense } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { AnimatePresence, motion } from 'framer-motion';

// Lazy-loaded pages
const Home = lazy(() => import('./pages/Home'));
const Lobby = lazy(() => import('./pages/Lobby'));
const Game = lazy(() => import('./pages/Game'));
const Results = lazy(() => import('./pages/Results'));

// ───── Loading Spinner ─────
function Loader() {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-10 h-10 border-2 border-[#00f0ff] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ───── Top Bar ─────
function TopBar() {
  const { room, connected, phase, disconnectSocket } = useGame();
  const showRoomCode = phase !== 'home' && room.code;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-2 bg-[#0a0e17]/80 backdrop-blur-md border-b border-[rgba(0,240,255,0.08)]">
      <div className="flex items-center gap-3">
        <button
          onClick={() => { if (phase !== 'home') disconnectSocket(); }}
          className="text-lg font-bold tracking-wider neon-text cursor-pointer hover:opacity-80 transition-opacity bg-transparent border-none p-0"
        >
          UNDERCOVER
        </button>
        {showRoomCode && (
          <span className="ml-2 px-3 py-0.5 text-xs font-mono tracking-widest rounded bg-[rgba(0,240,255,0.1)] border border-[rgba(0,240,255,0.2)] text-[#00f0ff] select-all">
            {room.code}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span
          className={`inline-block w-2 h-2 rounded-full ${
            connected ? 'bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.6)]' : 'bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.6)]'
          }`}
        />
        <span className="text-slate-400">
          {connected ? 'Connecté' : 'Déconnecté'}
        </span>
      </div>
    </header>
  );
}

// ───── Error Toast ─────
function ErrorToast() {
  const { error, clearError } = useGame();

  if (!error) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-lg bg-red-500/90 backdrop-blur-sm text-white text-sm font-medium shadow-lg max-w-md text-center"
    >
      <p>{error}</p>
      <button
        onClick={clearError}
        className="mt-1 text-xs underline opacity-75 hover:opacity-100"
      >
        Fermer
      </button>
    </motion.div>
  );
}

// ───── Page Router ─────
function PageRouter() {
  const { phase } = useGame();

  const renderPage = () => {
    switch (phase) {
      case 'home':
        return <Home key="home" />;
      case 'lobby':
        return <Lobby key="lobby" />;
      case 'clue-phase':
      case 'voting':
      case 'vote-result':
      case 'mr-white-guess':
        return <Game key="game" />;
      case 'game-over':
        return <Results key="results" />;
      default:
        return <Home key="home" />;
    }
  };

  return (
    <main className="pt-14 min-h-screen">
      <Suspense fallback={<Loader />}>
        <AnimatePresence mode="wait">
          <motion.div
            key={phase === 'clue-phase' || phase === 'voting' || phase === 'vote-result' || phase === 'mr-white-guess' ? 'game' : phase}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </Suspense>
    </main>
  );
}

// ───── App ─────
export default function App() {
  return (
    <GameProvider>
      <TopBar />
      <AnimatePresence>
        <ErrorToast />
      </AnimatePresence>
      <PageRouter />
    </GameProvider>
  );
}
