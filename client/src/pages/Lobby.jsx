import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../context/GameContext';

const THEMES = [
  { value: 'animaux', label: 'Animaux' },
  { value: 'cuisine', label: 'Cuisine' },
  { value: 'sport', label: 'Sport' },
  { value: 'cinema', label: 'Cinéma' },
  { value: 'nature', label: 'Nature' },
  { value: 'objets', label: 'Objets' },
];

const TIMER_OPTIONS = [30, 45, 60, 90];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.25 } },
};

const playerVariant = {
  hidden: { opacity: 0, x: -30 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 200, damping: 20 } },
  exit: { opacity: 0, x: 30, transition: { duration: 0.2 } },
};

export default function Lobby() {
  const state = useGame();
  const { updateSettings, startGame, sendChat } = state;
  const { player, room, messages: chatMessages } = state;

  const isHost = player?.id === room?.host;
  const players = room?.players || [];

  // Settings (host only)
  const [undercovers, setUndercovers] = useState(room?.settings?.numUndercovers || 1);
  const [mrWhite, setMrWhite] = useState(room?.settings?.hasMrWhite || false);
  const [timer, setTimer] = useState(room?.settings?.timerDuration || 60);
  const [theme, setTheme] = useState(room?.settings?.theme || 'animaux');
  const [showRole, setShowRole] = useState(room?.settings?.showRole !== false);
  const [customCitizen, setCustomCitizen] = useState('');
  const [customUndercover, setCustomUndercover] = useState('');

  // Bulk paste
  const [bulkWords, setBulkWords] = useState('');
  const [bulkPairs, setBulkPairs] = useState([]);

  // Chat
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Sync settings from room updates
  useEffect(() => {
    if (room?.settings) {
      setUndercovers(room.settings.numUndercovers ?? 1);
      setMrWhite(room.settings.hasMrWhite ?? false);
      setTimer(room.settings.timerDuration ?? 60);
      setTheme(room.settings.theme ?? 'animaux');
      setShowRole(room.settings.showRole !== false);
    }
  }, [room?.settings]);

  const handleCopyCode = () => {
    if (room?.code) {
      navigator.clipboard.writeText(room.code);
    }
  };

  const keyMap = { undercovers: 'numUndercovers', mrWhite: 'hasMrWhite', timer: 'timerDuration', theme: 'theme', showRole: 'showRole' };

  const handleSettingChange = (key, value) => {
    if (key === 'undercovers') setUndercovers(value);
    if (key === 'mrWhite') setMrWhite(value);
    if (key === 'timer') setTimer(value);
    if (key === 'theme') setTheme(value);
    if (key === 'showRole') setShowRole(value);

    updateSettings({ [keyMap[key]]: value });
  };

  const handleAddCustomWords = () => {
    if (customCitizen.trim() && customUndercover.trim()) {
      updateSettings({
        customWords: {
          citizen: customCitizen.trim(),
          undercover: customUndercover.trim(),
        },
      });
      setCustomCitizen('');
      setCustomUndercover('');
    }
  };

  const handleBulkParse = (text) => {
    setBulkWords(text);
    const words = text
      .split(/[\n,;]+/)
      .map(w => w.trim())
      .filter(Boolean);
    const pairs = [];
    for (let i = 0; i + 1 < words.length; i += 2) {
      pairs.push({ citizen: words[i], undercover: words[i + 1] });
    }
    setBulkPairs(pairs);
  };

  const handleBulkAdd = () => {
    bulkPairs.forEach(pair => {
      updateSettings({ customWords: pair });
    });
    setBulkWords('');
    setBulkPairs([]);
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (chatInput.trim()) {
      sendChat(chatInput.trim());
      setChatInput('');
    }
  };

  const handleStartGame = () => {
    if (players.length >= 3) {
      startGame();
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8">
      {/* Room Code Header */}
      <motion.div
        className="text-center mb-8"
        initial="hidden"
        animate="visible"
        variants={fadeUp}
      >
        <p className="text-sm text-gray-400 uppercase tracking-widest mb-2">Code de la salle</p>
        <div className="flex items-center gap-3 justify-center">
          <span className="text-4xl sm:text-5xl font-mono font-bold tracking-[0.35em] neon-text">
            {room?.code || '------'}
          </span>
          <motion.button
            onClick={handleCopyCode}
            className="btn-primary !px-3 !py-2 !text-xs"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Copier
          </motion.button>
        </div>
      </motion.div>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Player List */}
        <motion.div
          className="glass p-6 lg:col-span-1"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
        >
          <h2 className="text-lg font-bold text-[var(--neon-cyan)] mb-4 uppercase tracking-wide">
            Joueurs ({players.length})
          </h2>

          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {players.map((p) => (
                <motion.div
                  key={p.id}
                  layout
                  variants={playerVariant}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex items-center gap-3 p-3 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]"
                >
                  <span className="text-2xl">{p.avatar}</span>
                  <span className="font-medium flex-1 truncate">{p.name}</span>
                  {p.id === room?.host && (
                    <span className="text-lg" title="Hôte">
                      👑
                    </span>
                  )}
                  {p.id === player?.id && (
                    <span className="text-xs text-[var(--neon-cyan)] font-semibold">(vous)</span>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {players.length < 3 && (
            <p className="text-xs text-gray-500 mt-4 text-center">
              Minimum 3 joueurs pour commencer
            </p>
          )}
        </motion.div>

        {/* Settings or Waiting */}
        <motion.div
          className="glass p-6 lg:col-span-2"
          initial="hidden"
          animate="visible"
          variants={fadeUp}
        >
          {isHost ? (
            <>
              <h2 className="text-lg font-bold text-[var(--neon-gold)] mb-5 uppercase tracking-wide">
                Paramètres de la partie
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Undercovers */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">
                    Nombre d&apos;Undercovers
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => handleSettingChange('undercovers', n)}
                        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                          undercovers === n
                            ? 'bg-[var(--neon-cyan)] text-[var(--bg-dark)] shadow-[0_0_12px_rgba(0,240,255,0.4)]'
                            : 'bg-[rgba(255,255,255,0.05)] text-gray-400 hover:bg-[rgba(255,255,255,0.1)]'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mr. White */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Mr. White</label>
                  <button
                    type="button"
                    onClick={() => handleSettingChange('mrWhite', !mrWhite)}
                    className={`w-full py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                      mrWhite
                        ? 'bg-[var(--neon-pink)] text-white shadow-[0_0_12px_rgba(255,59,122,0.4)]'
                        : 'bg-[rgba(255,255,255,0.05)] text-gray-400 hover:bg-[rgba(255,255,255,0.1)]'
                    }`}
                  >
                    {mrWhite ? 'Activé' : 'Désactivé'}
                  </button>
                </div>

                {/* Afficher le rôle */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Afficher le rôle</label>
                  <button
                    type="button"
                    onClick={() => handleSettingChange('showRole', !showRole)}
                    className={`w-full py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                      showRole
                        ? 'bg-[var(--neon-cyan)] text-[var(--bg-dark)] shadow-[0_0_12px_rgba(0,240,255,0.4)]'
                        : 'bg-[rgba(255,255,255,0.05)] text-gray-400 hover:bg-[rgba(255,255,255,0.1)]'
                    }`}
                  >
                    {showRole ? 'Visible' : 'Caché'}
                  </button>
                </div>

                {/* Timer */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Durée du timer</label>
                  <div className="flex gap-2">
                    {TIMER_OPTIONS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleSettingChange('timer', t)}
                        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                          timer === t
                            ? 'bg-[var(--neon-cyan)] text-[var(--bg-dark)] shadow-[0_0_12px_rgba(0,240,255,0.4)]'
                            : 'bg-[rgba(255,255,255,0.05)] text-gray-400 hover:bg-[rgba(255,255,255,0.1)]'
                        }`}
                      >
                        {t}s
                      </button>
                    ))}
                  </div>
                </div>

                {/* Theme */}
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Thème</label>
                  <select
                    value={theme}
                    onChange={(e) => handleSettingChange('theme', e.target.value)}
                  >
                    {THEMES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Custom Words */}
                <div className="sm:col-span-2">
                  <label className="block text-sm text-gray-400 mb-2">Mots personnalisés</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Mot citoyen"
                      value={customCitizen}
                      onChange={(e) => setCustomCitizen(e.target.value)}
                      className="flex-1"
                    />
                    <input
                      type="text"
                      placeholder="Mot undercover"
                      value={customUndercover}
                      onChange={(e) => setCustomUndercover(e.target.value)}
                      className="flex-1"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomWords}
                      className="btn-primary !px-4 !py-2 !text-sm"
                      disabled={!customCitizen.trim() || !customUndercover.trim()}
                    >
                      Ajouter
                    </button>
                  </div>
                </div>

                {/* Bulk Paste */}
                <div className="sm:col-span-2">
                  <label className="block text-sm text-gray-400 mb-2">
                    Coller une liste de mots
                    <span className="text-gray-600 ml-1">(les mots sont mis en paires : 1↔2, 3↔4...)</span>
                  </label>
                  <textarea
                    value={bulkWords}
                    onChange={(e) => handleBulkParse(e.target.value)}
                    placeholder={"Chat\nTigre\nPizza\nTarte flambée\n..."}
                    rows={4}
                    className="w-full bg-[rgba(15,20,35,0.6)] border border-[var(--border-subtle)] rounded-lg text-[#e2e8f0] p-3 text-sm resize-y focus:border-[rgba(0,240,255,0.4)] focus:outline-none"
                  />
                  {bulkPairs.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="text-xs text-gray-400">{bulkPairs.length} paire{bulkPairs.length > 1 ? 's' : ''} détectée{bulkPairs.length > 1 ? 's' : ''} :</p>
                      <div className="flex flex-wrap gap-2">
                        {bulkPairs.map((p, i) => (
                          <span key={i} className="text-xs px-2 py-1 rounded-md bg-[rgba(0,240,255,0.08)] border border-[rgba(0,240,255,0.15)] text-[#00f0ff]">
                            {p.citizen} ↔ {p.undercover}
                          </span>
                        ))}
                      </div>
                      {bulkWords.split(/[\n,;]+/).map(w => w.trim()).filter(Boolean).length % 2 !== 0 && (
                        <p className="text-xs text-[var(--neon-pink)]">
                          Nombre impair de mots — le dernier mot sera ignoré.
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={handleBulkAdd}
                        className="btn-primary !px-4 !py-2 !text-sm mt-2"
                      >
                        Ajouter {bulkPairs.length} paire{bulkPairs.length > 1 ? 's' : ''}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Start Game */}
              <motion.button
                onClick={handleStartGame}
                disabled={players.length < 3}
                className="btn-gold w-full mt-6 text-lg py-3"
                whileHover={players.length >= 3 ? { scale: 1.02 } : {}}
                whileTap={players.length >= 3 ? { scale: 0.98 } : {}}
              >
                Lancer la partie
              </motion.button>

              {players.length < 3 && (
                <p className="text-xs text-gray-500 mt-2 text-center">
                  En attente de {3 - players.length} joueur{3 - players.length > 1 ? 's' : ''} supplémentaire{3 - players.length > 1 ? 's' : ''}...
                </p>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16">
              <motion.div
                className="text-6xl mb-6"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                ⏳
              </motion.div>
              <motion.p
                className="text-xl text-gray-300 font-medium"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                En attente du lancement...
              </motion.p>
              <p className="text-sm text-gray-500 mt-2">
                L&apos;hôte configure la partie
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Chat */}
      <motion.div
        className="glass p-4 sm:p-6 w-full max-w-6xl mt-6"
        initial="hidden"
        animate="visible"
        variants={fadeUp}
      >
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
          Chat du salon
        </h3>

        {/* Messages */}
        <div className="h-40 sm:h-52 overflow-y-auto mb-3 space-y-1 pr-1">
          <AnimatePresence initial={false}>
            {(chatMessages || []).map((msg, i) => (
              <motion.div
                key={msg.id || i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-sm"
              >
                <span className="mr-1">{msg.avatar}</span>
                <span className="font-semibold text-[var(--neon-cyan)]">{msg.name}</span>
                <span className="text-gray-500 mx-1">:</span>
                <span className="text-gray-300">{msg.text}</span>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSendChat} className="flex gap-2">
          <input
            type="text"
            placeholder="Écrire un message..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            className="flex-1"
          />
          <button
            type="submit"
            className="btn-primary !px-4 !py-2"
            disabled={!chatInput.trim()}
          >
            Envoyer
          </button>
        </form>
      </motion.div>
    </div>
  );
}
