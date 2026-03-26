import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../context/GameContext';

/* ──────────────────────────────────────
   Helpers
   ────────────────────────────────────── */
const roleColor = (role) => {
  switch (role) {
    case 'undercover': return '#ff3b7a';
    case 'mrwhite':    return '#ffffff';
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

/* ──────────────────────────────────────
   Timer Ring (SVG circular progress)
   ────────────────────────────────────── */
function TimerRing({ remaining, total }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const pct = total > 0 ? remaining / total : 0;
  const urgent = remaining <= 5;

  return (
    <div className="flex items-center gap-2">
      <svg width="48" height="48" className="rotate-[-90deg]">
        <circle cx="24" cy="24" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
        <motion.circle
          cx="24" cy="24" r={radius}
          fill="none"
          stroke={urgent ? '#ff3b7a' : '#00f0ff'}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          transition={{ duration: 0.4 }}
        />
      </svg>
      <span className={`text-lg font-bold ${urgent ? 'text-pink-400' : 'neon-text'}`}>
        {remaining}s
      </span>
    </div>
  );
}

/* ──────────────────────────────────────
   Game Top Bar
   ────────────────────────────────────── */
function GameTopBar() {
  const { room, timer, round } = useGame();
  const timerTotal = room?.settings?.timerDuration || room?.settings?.clueTime || 60;

  return (
    <div className="glass flex items-center justify-between px-4 py-2 mb-4">
      <span className="text-sm font-semibold text-slate-300">
        Manche <span className="neon-text">{round || 1}</span>
      </span>
      <TimerRing remaining={timer || 0} total={timerTotal} />
      <span className="text-xs font-mono tracking-widest text-slate-400">
        Salon : <span className="neon-text">{room?.code}</span>
      </span>
    </div>
  );
}

/* ──────────────────────────────────────
   Grille de cartes joueurs (centre)
   ────────────────────────────────────── */
function PlayerCards({ onVote, voted, selectedVote, phase }) {
  const { room, currentTurn, clues, round, player: me } = useGame();
  const players = room?.players ?? [];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 w-full">
      {players.map((p) => {
        const isTurn = p.id === currentTurn;
        const alive = p.isAlive !== false;
        const isMe = p.id === me?.id;
        const canVote = phase === 'voting' && alive && !isMe && !voted;
        const isSelected = selectedVote === p.id;
        const playerClues = (clues ?? []).filter(c => c.playerId === p.id);

        return (
          <motion.div
            key={p.id}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: alive ? 1 : 0.4, y: 0 }}
            className={`relative flex flex-col items-center rounded-xl border p-3 gap-2 transition-all
              ${isTurn && alive
                ? 'border-[#00f0ff] bg-[rgba(0,240,255,0.07)] shadow-[0_0_18px_rgba(0,240,255,0.18)]'
                : isSelected
                  ? 'border-pink-500 bg-[rgba(255,59,122,0.08)] shadow-[0_0_14px_rgba(255,59,122,0.2)]'
                  : 'border-slate-700/50 bg-slate-800/30'}
              ${canVote ? 'cursor-pointer hover:border-pink-400 hover:bg-[rgba(255,59,122,0.06)]' : ''}
              ${!alive ? 'grayscale' : ''}`}
            onClick={() => canVote && onVote(p.id)}
          >
            {/* Tour indicator */}
            {isTurn && alive && (
              <span className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-[#00f0ff] shadow-[0_0_8px_#00f0ff] animate-pulse" />
            )}

            {/* Avatar + nom */}
            <span className="text-3xl">{p.avatar ?? '🎭'}</span>
            <p className={`text-sm font-semibold text-center truncate w-full text-center
              ${isTurn && alive ? 'neon-text' : isMe ? 'text-[#f5c542]' : 'text-white'}`}>
              {p.name}{isMe ? ' (vous)' : ''}
            </p>

            {/* Points */}
            {p.points > 0 && (
              <span className="text-[10px] font-mono text-[#f5c542] font-bold">{p.points} pts</span>
            )}

            {/* Rôle si éliminé */}
            {!alive && p.role && (
              <span className="text-[10px] uppercase font-semibold" style={{ color: roleColor(p.role) }}>
                {roleLabel(p.role)}
              </span>
            )}
            {!alive && !p.role && (
              <span className="text-[10px] text-red-400 uppercase font-semibold">Éliminé</span>
            )}

            {/* Indices du joueur */}
            {playerClues.length > 0 && (
              <div className="w-full border-t border-slate-700/50 pt-2 mt-1 space-y-0.5">
                {playerClues.map((c, i) => (
                  <motion.p
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-[11px] text-slate-300 text-center italic"
                  >
                    <span className="text-slate-500 text-[10px] not-italic">M{c.round} — </span>
                    «&nbsp;{c.clue}&nbsp;»
                  </motion.p>
                ))}
              </div>
            )}

            {/* Bouton vote */}
            {canVote && (
              <button
                className={`mt-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded transition-colors
                  ${isSelected
                    ? 'bg-pink-500 text-white'
                    : 'bg-[rgba(255,59,122,0.15)] text-pink-400 hover:bg-pink-500 hover:text-white'}`}
              >
                {isSelected ? '✓ Sélectionné' : 'Voter'}
              </button>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

/* ──────────────────────────────────────
   Chat & Game Log
   ────────────────────────────────────── */
function ChatPanel() {
  const { messages, clues, round, sendChat } = useGame();
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState('log');
  const bottomRef = useRef(null);

  const chatMessages = messages ?? [];
  const allClues = clues ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, allClues]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!msg.trim()) return;
    sendChat(msg.trim());
    setMsg('');
  };

  return (
    <div className="glass p-3 flex flex-col h-full max-h-[45vh] lg:max-h-none">
      {/* Tabs */}
      <div className="flex gap-2 mb-2">
        {['log', 'chat'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`text-xs uppercase tracking-wider px-3 py-1 rounded-md transition-colors
              ${tab === t ? 'bg-cyan-500/20 neon-text' : 'text-slate-400 hover:text-slate-200'}`}
          >
            {t === 'log' ? 'Indices' : 'Chat'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto text-sm space-y-1 pr-1">
        {tab === 'log' ? (
          allClues.length === 0 ? (
            <p className="text-slate-500 italic text-xs">Aucun indice pour le moment...</p>
          ) : (
            allClues.map((c, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex gap-2 text-sm"
              >
                <span className="text-cyan-400 font-medium">{c.playerName}</span>
                <span className="text-slate-400">:</span>
                <span className="text-slate-300">{c.clue}</span>
              </motion.div>
            ))
          )
        ) : chatMessages.length === 0 ? (
          <p className="text-slate-500 italic text-xs">Pas de messages...</p>
        ) : (
          chatMessages.filter(m => m.type === 'chat').map((m, i) => (
            <p key={i} className="text-slate-300">
              <span className="text-pink-400 font-medium">{m.playerName}</span> : {m.message || m.text}
            </p>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Chat input */}
      {tab === 'chat' && (
        <form onSubmit={handleSend} className="flex gap-2 mt-2">
          <input
            type="text"
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            placeholder="Message..."
            className="flex-1 text-sm !py-1.5"
          />
          <button type="submit" className="btn-primary !py-1.5 !px-3 !text-xs">
            Envoyer
          </button>
        </form>
      )}
    </div>
  );
}

/* ──────────────────────────────────────
   Word Reveal — grand mot centré
   ────────────────────────────────────── */
function WordReveal() {
  const { player, room } = useGame();
  const word = player?.word;
  const role = player?.role;
  const showRoleSetting = room?.settings?.showRole !== false; // true par défaut

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass px-8 py-5 text-center w-fit mx-auto mb-4 min-w-[200px]"
    >
      <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">Votre mot secret</p>
      <p
        className="text-4xl font-extrabold neon-text tracking-wide select-none"
        style={{ textShadow: '0 0 20px rgba(0,240,255,0.5)' }}
      >
        {word || (role === 'mrwhite' ? '???' : '...')}
      </p>
      {showRoleSetting && role && (
        <span
          className="inline-block mt-3 text-xs px-3 py-1 rounded-full font-semibold uppercase tracking-wider"
          style={{ color: roleColor(role), background: `${roleColor(role)}18`, border: `1px solid ${roleColor(role)}40` }}
        >
          {roleLabel(role)}
        </span>
      )}
    </motion.div>
  );
}

/* ──────────────────────────────────────
   Spectator Banner
   ────────────────────────────────────── */
function SpectatorBanner() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass border-pink-500/30 text-center py-2 px-4 mb-4"
    >
      <span className="text-pink-400 font-semibold text-sm">
        Vous êtes spectateur 👀
      </span>
    </motion.div>
  );
}

/* ══════════════════════════════════════
   PHASE: Clue
   ══════════════════════════════════════ */
function CluePhase() {
  const { player, room, currentTurn, submitClue } = useGame();
  const [clue, setClue] = useState('');
  const isAlive = player?.isAlive !== false;
  const isMyTurn = currentTurn === player?.id;
  const currentPlayer = (room?.players ?? []).find((p) => p.id === currentTurn);

  const handleSubmit = (e) => {
    e.preventDefault();
    const word = clue.trim();
    if (!word) return;
    submitClue(word);
    setClue('');
  };

  return (
    <motion.div
      key="clue"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col items-center gap-4 w-full"
    >
      <WordReveal />

      {/* Statut du tour */}
      <div className="text-center">
        <p className="text-slate-400 text-xs uppercase tracking-widest mb-1">Phase d'indices</p>
        {isAlive ? (
          isMyTurn ? (
            <form onSubmit={handleSubmit} className="flex gap-2 w-full max-w-sm mt-2">
              <input
                type="text"
                value={clue}
                onChange={(e) => setClue(e.target.value)}
                placeholder="Votre indice (1 mot)..."
                maxLength={30}
                autoFocus
                className="flex-1"
              />
              <button type="submit" className="btn-primary" disabled={!clue.trim()}>
                Envoyer
              </button>
            </form>
          ) : (
            <motion.p
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="text-slate-300 italic mt-1"
            >
              Tour de <span className="neon-text font-semibold">{currentPlayer?.name ?? '...'}</span>
            </motion.p>
          )
        ) : (
          <SpectatorBanner />
        )}
      </div>

      {/* Cartes joueurs */}
      <PlayerCards phase="clue-phase" />
    </motion.div>
  );
}

/* ══════════════════════════════════════
   PHASE: Voting
   ══════════════════════════════════════ */
function VotingPhase() {
  const { player, submitVote } = useGame();
  const [selected, setSelected] = useState(null);
  const [voted, setVoted] = useState(false);
  const isAlive = player?.isAlive !== false;

  const handleVote = (playerId) => {
    if (voted) return;
    setSelected(playerId);
    submitVote(playerId);
    setVoted(true);
  };

  return (
    <motion.div
      key="voting"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col items-center gap-4 w-full"
    >
      <WordReveal />

      <div className="text-center">
        <p className="text-xl font-bold neon-text uppercase tracking-wider">Phase de vote</p>
        {isAlive && !voted && (
          <p className="text-sm text-slate-400 mt-1">Cliquez sur un joueur pour voter</p>
        )}
        {voted && (
          <motion.p
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="text-slate-400 italic text-sm mt-1"
          >
            En attente des autres votes...
          </motion.p>
        )}
        {!isAlive && <SpectatorBanner />}
      </div>

      <PlayerCards
        phase="voting"
        onVote={handleVote}
        voted={voted}
        selectedVote={selected}
      />
    </motion.div>
  );
}

/* ══════════════════════════════════════
   PHASE: Vote Result
   ══════════════════════════════════════ */
function VoteResultPhase() {
  const { voteResult, room } = useGame();
  const eliminated = voteResult?.eliminatedPlayer;
  const voteDetails = voteResult?.voteDetails ?? {};
  const voteCounts = voteResult?.voteCounts ?? {};
  const players = room?.players ?? [];

  const playerMap = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p])),
    [players]
  );

  return (
    <motion.div
      key="vote-result"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center gap-6"
    >
      {eliminated ? (
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="glass p-6 flex flex-col items-center gap-3"
        >
          <span className="text-5xl">{eliminated.avatar ?? '🎭'}</span>
          <p className="text-xl font-bold">{eliminated.name}</p>
          <p
            className="text-sm font-semibold uppercase tracking-wider"
            style={{ color: roleColor(eliminated.role) }}
          >
            {roleLabel(eliminated.role)}
          </p>
          <p className="text-red-400 text-sm">a été éliminé(e) !</p>
        </motion.div>
      ) : (
        <p className="text-slate-400">Aucun joueur éliminé ce tour.</p>
      )}

      {/* Vote breakdown */}
      <div className="glass p-4 w-full max-w-md">
        <p className="text-xs text-slate-500 uppercase mb-3">Détail des votes</p>
        <div className="space-y-2">
          {Object.entries(voteCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([playerId, count]) => {
              const target = playerMap[playerId];
              return (
                <div key={playerId} className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">{target?.name ?? playerId}</span>
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2 rounded-full bg-cyan-500/50"
                      style={{ width: `${Math.max(count * 30, 12)}px` }}
                    />
                    <span className="neon-text font-bold">{count}</span>
                  </div>
                </div>
              );
            })}
        </div>

        {Object.keys(voteDetails).length > 0 && (
          <div className="mt-3 pt-3 border-t border-white/5 space-y-1">
            {Object.entries(voteDetails).map(([voter, target]) => (
              <p key={voter} className="text-xs text-slate-500">
                {voter} → {target}
              </p>
            ))}
          </div>
        )}
      </div>

      <motion.p
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="text-slate-400 italic text-sm"
      >
        Tour suivant dans quelques secondes...
      </motion.p>
    </motion.div>
  );
}

/* ══════════════════════════════════════
   PHASE: Mr. White Guess
   ══════════════════════════════════════ */
function MrWhiteGuessPhase() {
  const { player, mrWhiteGuess } = useGame();
  const [guess, setGuess] = useState('');
  const isMrWhite = player?.role === 'mrwhite';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!guess.trim()) return;
    mrWhiteGuess(guess.trim());
  };

  return (
    <motion.div
      key="mr-white-guess"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col items-center gap-4"
    >
      <motion.div
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ repeat: Infinity, duration: 2.5 }}
        className="text-3xl"
      >
        🕵️
      </motion.div>

      {isMrWhite ? (
        <>
          <p className="text-xl font-bold text-white">Devinez le mot des Civils !</p>
          <form onSubmit={handleSubmit} className="flex gap-2 w-full max-w-sm">
            <input
              type="text"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder="Votre réponse..."
              autoFocus
              className="flex-1"
            />
            <button type="submit" className="btn-gold" disabled={!guess.trim()}>
              Deviner
            </button>
          </form>
        </>
      ) : (
        <>
          <p className="text-xl font-bold neon-text">Mr. White tente de deviner le mot...</p>
          <motion.div
            className="flex gap-1"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className="w-2 h-2 rounded-full bg-white" />
            ))}
          </motion.div>
        </>
      )}
    </motion.div>
  );
}

/* ══════════════════════════════════════
   MAIN GAME PAGE
   ══════════════════════════════════════ */
export default function Game() {
  const { phase } = useGame();
  const [chatOpen, setChatOpen] = useState(false);

  const renderPhase = () => {
    switch (phase) {
      case 'clue-phase':      return <CluePhase />;
      case 'voting':          return <VotingPhase />;
      case 'vote-result':     return <VoteResultPhase />;
      case 'mr-white-guess':  return <MrWhiteGuessPhase />;
      default: return (
        <p className="text-slate-400 text-center italic">En attente du démarrage...</p>
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col p-3 lg:p-6 max-w-7xl mx-auto">
      <GameTopBar />

      <div className="flex-1 flex flex-col lg:flex-row gap-4">
        <main className="flex-1 flex flex-col items-center justify-start order-1 py-4 lg:py-6">
          <AnimatePresence mode="wait">
            {renderPhase()}
          </AnimatePresence>
        </main>

        <aside className="hidden lg:flex lg:w-72 shrink-0 order-2 flex-col">
          <ChatPanel />
        </aside>
      </div>

      {/* Mobile chat toggle */}
      <div className="lg:hidden fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setChatOpen((v) => !v)}
          className="btn-primary !rounded-full !p-3 shadow-lg"
        >
          💬
        </button>
      </div>

      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="lg:hidden fixed inset-x-3 bottom-16 z-40 h-[50vh]"
          >
            <ChatPanel />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
