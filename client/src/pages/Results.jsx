import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../context/GameContext';

/* ──────────────────────────────────────
   Helpers
   ────────────────────────────────────── */
const roleColor = (role) => {
  switch (role) {
    case 'undercover': return '#ff3b7a';
    case 'mrwhite':    return '#a855f7';
    default:           return '#00f0ff';
  }
};

const roleLabel = (role) => {
  switch (role) {
    case 'undercover': return 'Infiltré';
    case 'mrwhite':    return 'Mr. White';
    default:           return 'Civil';
  }
};

const roleBg = (role) => {
  switch (role) {
    case 'undercover': return 'bg-pink-500/15 border-pink-500/30';
    case 'mrwhite':    return 'bg-purple-500/10 border-purple-500/20';
    default:           return 'bg-cyan-500/10 border-cyan-500/25';
  }
};

/* ──────────────────────────────────────
   CSS Confetti
   ────────────────────────────────────── */
function Confetti() {
  const particles = useMemo(() => {
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: Math.random() * 3,
      duration: 2.5 + Math.random() * 2,
      size: 4 + Math.random() * 6,
      color: ['#00f0ff', '#f5c542', '#ff3b7a', '#a855f7', '#34d399'][
        Math.floor(Math.random() * 5)
      ],
      drift: (Math.random() - 0.5) * 120,
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -20, x: 0, opacity: 1, rotate: 0 }}
          animate={{
            y: '110vh',
            x: p.drift,
            opacity: [1, 1, 0],
            rotate: Math.random() * 720 - 360,
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: 'linear',
            repeat: Infinity,
          }}
          style={{
            position: 'absolute',
            left: p.left,
            top: -10,
            width: p.size,
            height: p.size,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            background: p.color,
          }}
        />
      ))}
    </div>
  );
}

/* ──────────────────────────────────────
   Winner Banner
   ────────────────────────────────────── */
function WinnerBanner({ winner }) {
  const labels = {
    citizens:    'Victoire des Civils !',
    undercovers: 'Victoire des Infiltrés !',
    mrwhite:     'Victoire de Mr. White !',
  };

  const colors = {
    citizens:    'neon-text',
    undercovers: 'text-pink-400',
    mrwhite:     'text-purple-400',
  };

  const shadows = {
    citizens:    '0 0 30px rgba(0,240,255,0.4), 0 0 60px rgba(0,240,255,0.15)',
    undercovers: '0 0 30px rgba(255,59,122,0.4), 0 0 60px rgba(255,59,122,0.15)',
    mrwhite:     '0 0 30px rgba(168,85,247,0.4), 0 0 60px rgba(168,85,247,0.15)',
  };

  const label = labels[winner] ?? 'Partie terminée !';
  const colorClass = colors[winner] ?? 'neon-text';

  return (
    <motion.div
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 180, damping: 12, delay: 0.2 }}
      className="text-center"
    >
      <motion.h1
        className={`text-3xl sm:text-5xl font-extrabold ${colorClass} tracking-tight`}
        style={{ textShadow: shadows[winner] ?? shadows.citizens }}
        animate={{ scale: [1, 1.03, 1] }}
        transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
      >
        {label}
      </motion.h1>
    </motion.div>
  );
}

/* ──────────────────────────────────────
   Word Reveal
   ────────────────────────────────────── */
function WordsReveal({ wordPair }) {
  if (!wordPair) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6 }}
      className="flex flex-wrap justify-center gap-4 sm:gap-8"
    >
      <div className="glass px-6 py-3 text-center border-cyan-500/25">
        <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Mot des Civils</p>
        <p className="text-xl font-bold neon-text">{wordPair.citizen ?? '???'}</p>
      </div>
      <div className="glass px-6 py-3 text-center border-pink-500/25">
        <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Mot des Infiltrés</p>
        <p className="text-xl font-bold text-pink-400">{wordPair.undercover ?? '???'}</p>
      </div>
    </motion.div>
  );
}

/* ──────────────────────────────────────
   Podium (Top 3)
   ────────────────────────────────────── */
function Podium({ sortedPlayers }) {
  const top3 = sortedPlayers.slice(0, 3);
  if (top3.length === 0) return null;

  // Display order: 2nd, 1st, 3rd
  const podiumOrder = top3.length >= 3
    ? [top3[1], top3[0], top3[2]]
    : top3.length === 2
      ? [top3[1], top3[0]]
      : [top3[0]];

  const heights = { 0: 100, 1: 140, 2: 75 };
  const medals  = { 0: '🥈', 1: '🥇', 2: '🥉' };
  const delays  = { 0: 1.0, 1: 0.8, 2: 1.2 };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.8 }}
      className="flex items-end justify-center gap-3 sm:gap-6 mt-6 mb-4"
    >
      {podiumOrder.map((p, i) => {
        const h = heights[i];
        return (
          <motion.div
            key={p.id}
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              type: 'spring',
              stiffness: 150,
              damping: 14,
              delay: delays[i],
            }}
            className="flex flex-col items-center"
          >
            <span className="text-2xl mb-1">{medals[i]}</span>
            <span className="text-3xl sm:text-4xl mb-1">{p.avatar ?? '🎭'}</span>
            <p className="text-sm font-bold text-white truncate max-w-[80px] sm:max-w-[120px]">
              {p.name}
            </p>
            <p className="text-xs font-semibold" style={{ color: roleColor(p.role) }}>
              {roleLabel(p.role)}
            </p>
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: h }}
              transition={{ delay: delays[i] + 0.2, duration: 0.5, ease: 'easeOut' }}
              className={`w-20 sm:w-24 mt-2 rounded-t-lg flex items-start justify-center pt-2
                ${i === 1
                  ? 'bg-gradient-to-t from-cyan-600/40 to-cyan-400/20 border border-cyan-500/30'
                  : 'bg-gradient-to-t from-slate-700/40 to-slate-600/20 border border-white/10'}`}
            >
              <span className="text-lg font-extrabold neon-text">{p.points}</span>
            </motion.div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

/* ──────────────────────────────────────
   Full Scoreboard
   ────────────────────────────────────── */
function Scoreboard({ sortedPlayers, myId }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.4 }}
      className="glass p-4 sm:p-6 w-full max-w-2xl mx-auto"
    >
      <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-4">Classement final</h3>

      <div className="space-y-2">
        {sortedPlayers.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.5 + i * 0.1 }}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 border ${roleBg(p.role)}
              ${p.id === myId ? 'ring-1 ring-cyan-500/30' : ''}`}
          >
            <span className="text-sm font-bold text-slate-400 w-6 text-center">{i + 1}</span>
            <span className="text-xl">{p.avatar ?? '🎭'}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">
                {p.name}
                {p.id === myId && <span className="text-[10px] text-[#00f0ff] ml-1">(vous)</span>}
              </p>
              <p className="text-[10px] uppercase tracking-wider font-medium" style={{ color: roleColor(p.role) }}>
                {roleLabel(p.role)}
              </p>
            </div>
            <span className="text-lg font-extrabold neon-text">{p.points}</span>
            <span className="text-[10px] text-slate-500 uppercase">pts</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

/* ══════════════════════════════════════
   RESULTS PAGE
   ══════════════════════════════════════ */
export default function Results() {
  const { winner, room, scores, player, restartGame, disconnectSocket } = useGame();

  const isHost = player?.id === room?.host;

  // Build sorted player list with scores
  const sortedPlayers = useMemo(() => {
    const players = room?.players ?? [];
    return [...players]
      .map(p => ({
        ...p,
        points: scores?.[p.id] ?? p.points ?? 0,
      }))
      .sort((a, b) => b.points - a.points);
  }, [room?.players, scores]);

  // Determine if current player is on winning team
  const isWinner = useMemo(() => {
    if (!player?.role || !winner) return false;
    if (winner === 'citizens' && player.role === 'citizen') return true;
    if (winner === 'undercovers' && player.role === 'undercover') return true;
    if (winner === 'mrwhite' && player.role === 'mrwhite') return true;
    return false;
  }, [player, winner]);

  // Get word pair from room public state (revealed at game over)
  const wordPair = room?.wordPair || null;

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8 sm:py-12 max-w-4xl mx-auto relative">
      {isWinner && <Confetti />}

      <WinnerBanner winner={winner} />

      <div className="mt-6 sm:mt-8">
        <WordsReveal wordPair={wordPair} />
      </div>

      <Podium sortedPlayers={sortedPlayers} />

      <div className="w-full mt-4 sm:mt-6">
        <Scoreboard sortedPlayers={sortedPlayers} myId={player?.id} />
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
        className="flex flex-wrap justify-center gap-4 mt-8 sm:mt-10"
      >
        {isHost && (
          <button className="btn-gold" onClick={restartGame}>
            Rejouer
          </button>
        )}
        <button className="btn-danger" onClick={disconnectSocket}>
          Quitter
        </button>
      </motion.div>
    </div>
  );
}
