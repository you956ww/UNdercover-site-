import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../context/GameContext';

const AVATARS = ['🕵️', '👤', '🦊', '🐺', '🎭', '👻', '🤖', '🦇', '🐱', '🦉', '🎩', '💀'];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: 'easeOut' },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const avatarVariant = {
  hidden: { opacity: 0, scale: 0.5 },
  visible: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 20 } },
};

function AvatarSelector({ selected, onSelect }) {
  return (
    <motion.div
      className="grid grid-cols-6 gap-2"
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {AVATARS.map((emoji) => (
        <motion.button
          key={emoji}
          type="button"
          variants={avatarVariant}
          onClick={() => onSelect(emoji)}
          className={`text-2xl sm:text-3xl p-2 rounded-lg cursor-pointer transition-all duration-200 ${
            selected === emoji
              ? 'ring-2 ring-[var(--neon-cyan)] shadow-[0_0_12px_rgba(0,240,255,0.5)] bg-[rgba(0,240,255,0.1)]'
              : 'hover:bg-[rgba(255,255,255,0.05)]'
          }`}
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
        >
          {emoji}
        </motion.button>
      ))}
    </motion.div>
  );
}

export default function Home() {
  const { createRoom, joinRoom } = useGame();

  // Create state
  const [createName, setCreateName] = useState('');
  const [createAvatar, setCreateAvatar] = useState('🕵️');

  // Join state
  const [joinName, setJoinName] = useState('');
  const [joinAvatar, setJoinAvatar] = useState('🕵️');
  const [roomCode, setRoomCode] = useState('');

  // Errors
  const [createError, setCreateError] = useState('');
  const [joinError, setJoinError] = useState('');

  const validateName = (name) => name.trim().length >= 2 && name.trim().length <= 12;

  const handleCreate = (e) => {
    e.preventDefault();
    setCreateError('');
    if (!validateName(createName)) {
      setCreateError('Le pseudo doit contenir entre 2 et 12 caractères.');
      return;
    }
    createRoom(createName.trim(), createAvatar);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    setJoinError('');
    if (!validateName(joinName)) {
      setJoinError('Le pseudo doit contenir entre 2 et 12 caractères.');
      return;
    }
    if (roomCode.length !== 6) {
      setJoinError('Le code de la salle doit contenir 6 caractères.');
      return;
    }
    joinRoom(roomCode.toUpperCase(), joinName.trim(), joinAvatar);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      {/* Title */}
      <motion.div
        className="text-center mb-10"
        initial="hidden"
        animate="visible"
        variants={fadeUp}
        custom={0}
      >
        <motion.h1
          className="text-5xl sm:text-7xl font-extrabold tracking-widest neon-text mb-3"
          animate={{
            textShadow: [
              '0 0 7px rgba(0,240,255,0.6), 0 0 20px rgba(0,240,255,0.3), 0 0 40px rgba(0,240,255,0.15)',
              '0 0 10px rgba(0,240,255,0.8), 0 0 30px rgba(0,240,255,0.5), 0 0 60px rgba(0,240,255,0.25)',
              '0 0 7px rgba(0,240,255,0.6), 0 0 20px rgba(0,240,255,0.3), 0 0 40px rgba(0,240,255,0.15)',
            ],
          }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        >
          UNDERCOVER
        </motion.h1>
        <motion.p
          className="text-lg sm:text-xl text-gray-400 tracking-wide"
          variants={fadeUp}
          custom={1}
        >
          Le jeu d&apos;infiltration
        </motion.p>
      </motion.div>

      {/* Main Cards */}
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        {/* Create a Game */}
        <motion.form
          onSubmit={handleCreate}
          className="glass p-6 sm:p-8 flex flex-col gap-5"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          custom={2}
        >
          <h2 className="text-xl font-bold text-[var(--neon-gold)] tracking-wide uppercase">
            Créer une partie
          </h2>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Pseudo</label>
            <input
              type="text"
              placeholder="Ton pseudo..."
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              maxLength={12}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Avatar</label>
            <AvatarSelector selected={createAvatar} onSelect={setCreateAvatar} />
          </div>

          {createError && (
            <motion.p
              className="text-sm text-[var(--neon-pink)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {createError}
            </motion.p>
          )}

          <button type="submit" className="btn-gold w-full mt-2">
            Créer une partie
          </button>
        </motion.form>

        {/* Join a Game */}
        <motion.form
          onSubmit={handleJoin}
          className="glass p-6 sm:p-8 flex flex-col gap-5"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          custom={3}
        >
          <h2 className="text-xl font-bold text-[var(--neon-cyan)] tracking-wide uppercase">
            Rejoindre une partie
          </h2>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Pseudo</label>
            <input
              type="text"
              placeholder="Ton pseudo..."
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              maxLength={12}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Avatar</label>
            <AvatarSelector selected={joinAvatar} onSelect={setJoinAvatar} />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Code de la salle</label>
            <input
              type="text"
              placeholder="ABCDEF"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 6))}
              maxLength={6}
              className="uppercase tracking-[0.3em] text-center font-mono text-lg"
            />
          </div>

          {joinError && (
            <motion.p
              className="text-sm text-[var(--neon-pink)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {joinError}
            </motion.p>
          )}

          <button type="submit" className="btn-primary w-full mt-2">
            Rejoindre
          </button>
        </motion.form>
      </div>

      {/* Rules */}
      <motion.div
        className="glass p-6 sm:p-8 w-full max-w-5xl"
        initial="hidden"
        animate="visible"
        variants={fadeUp}
        custom={4}
      >
        <h3 className="text-lg font-semibold neon-text mb-3">Comment jouer ?</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-300 leading-relaxed">
          <motion.div variants={fadeUp} custom={5}>
            <span className="text-2xl block mb-1">🎭</span>
            <strong className="text-white">Les rôles</strong>
            <p>
              Chaque joueur reçoit un mot secret. Les Citoyens ont le même mot, les Undercovers un
              mot similaire, et Mr. White n&apos;a aucun mot.
            </p>
          </motion.div>
          <motion.div variants={fadeUp} custom={6}>
            <span className="text-2xl block mb-1">🗣️</span>
            <strong className="text-white">La discussion</strong>
            <p>
              À chaque tour, décrivez votre mot en un seul indice. Soyez subtil : trop précis vous
              trahit, trop vague vous rend suspect !
            </p>
          </motion.div>
          <motion.div variants={fadeUp} custom={7}>
            <span className="text-2xl block mb-1">🗳️</span>
            <strong className="text-white">Le vote</strong>
            <p>
              Après la discussion, votez pour éliminer un joueur. Les Citoyens gagnent en éliminant
              tous les infiltrés. Bonne chance !
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
