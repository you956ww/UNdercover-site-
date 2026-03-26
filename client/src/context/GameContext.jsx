import React, { createContext, useContext, useReducer, useCallback, useEffect, useRef } from 'react';
import socket from '../socket';

// ───── Initial State ─────
const initialState = {
  // Connection
  connected: false,
  error: null,

  // Player
  player: {
    id: null,
    name: '',
    avatar: '',
    role: null,      // 'civil' | 'undercover' | 'mr-white'
    word: null,
    isAlive: true,
  },

  // Room
  room: {
    code: null,
    players: [],
    host: null,
    settings: {
      maxPlayers: 8,
      undercoverCount: 1,
      mrWhiteCount: 0,
      clueTime: 60,
      voteTime: 45,
      wordPack: 'classique',
    },
  },

  // Game
  phase: 'home', // 'home' | 'lobby' | 'clue-phase' | 'voting' | 'vote-result' | 'mr-white-guess' | 'game-over'
  round: 0,
  currentTurn: null,
  clues: [],          // { playerId, playerName, clue, round }
  votes: {},          // { voterId: targetId }
  voteResult: null,   // { eliminatedPlayer, role, votes }
  winner: null,       // 'civil' | 'undercover' | 'mr-white'

  // Chat
  messages: [],

  // Timer
  timer: 0,
  timerRunning: false,

  // Scores
  scores: {},

  // UI
  showWord: false,
};

// ───── Action Types ─────
const ACTIONS = {
  SET_CONNECTED: 'SET_CONNECTED',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  SET_PLAYER: 'SET_PLAYER',
  SET_ROOM: 'SET_ROOM',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
  UPDATE_PLAYERS: 'UPDATE_PLAYERS',
  SET_PHASE: 'SET_PHASE',
  SET_ROLE: 'SET_ROLE',
  SET_ROUND: 'SET_ROUND',
  SET_CURRENT_TURN: 'SET_CURRENT_TURN',
  ADD_CLUE: 'ADD_CLUE',
  SET_CLUES: 'SET_CLUES',
  SET_VOTES: 'SET_VOTES',
  SET_VOTE_RESULT: 'SET_VOTE_RESULT',
  SET_WINNER: 'SET_WINNER',
  ADD_MESSAGE: 'ADD_MESSAGE',
  SET_TIMER: 'SET_TIMER',
  SET_TIMER_RUNNING: 'SET_TIMER_RUNNING',
  SET_SCORES: 'SET_SCORES',
  TOGGLE_SHOW_WORD: 'TOGGLE_SHOW_WORD',
  PLAYER_ELIMINATED: 'PLAYER_ELIMINATED',
  RESET: 'RESET',
};

// ───── Reducer ─────
function gameReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SET_CONNECTED:
      return { ...state, connected: action.payload };

    case ACTIONS.SET_ERROR:
      return { ...state, error: action.payload };

    case ACTIONS.CLEAR_ERROR:
      return { ...state, error: null };

    case ACTIONS.SET_PLAYER:
      return { ...state, player: { ...state.player, ...action.payload } };

    case ACTIONS.SET_ROOM:
      return { ...state, room: { ...state.room, ...action.payload } };

    case ACTIONS.UPDATE_SETTINGS:
      return {
        ...state,
        room: {
          ...state.room,
          settings: { ...state.room.settings, ...action.payload },
        },
      };

    case ACTIONS.UPDATE_PLAYERS:
      return {
        ...state,
        room: { ...state.room, players: action.payload },
      };

    case ACTIONS.SET_PHASE:
      return { ...state, phase: action.payload };

    case ACTIONS.SET_ROLE:
      return {
        ...state,
        player: {
          ...state.player,
          role: action.payload.role,
          word: action.payload.word,
        },
      };

    case ACTIONS.SET_ROUND:
      return { ...state, round: action.payload };

    case ACTIONS.SET_CURRENT_TURN:
      return { ...state, currentTurn: action.payload };

    case ACTIONS.ADD_CLUE:
      return { ...state, clues: [...state.clues, action.payload] };

    case ACTIONS.SET_CLUES:
      return { ...state, clues: action.payload };

    case ACTIONS.SET_VOTES:
      return { ...state, votes: action.payload };

    case ACTIONS.SET_VOTE_RESULT:
      return { ...state, voteResult: action.payload };

    case ACTIONS.SET_WINNER:
      return { ...state, winner: action.payload };

    case ACTIONS.ADD_MESSAGE:
      return { ...state, messages: [...state.messages, action.payload] };

    case ACTIONS.SET_TIMER:
      return { ...state, timer: action.payload };

    case ACTIONS.SET_TIMER_RUNNING:
      return { ...state, timerRunning: action.payload };

    case ACTIONS.SET_SCORES:
      return { ...state, scores: action.payload };

    case ACTIONS.TOGGLE_SHOW_WORD:
      return { ...state, showWord: !state.showWord };

    case ACTIONS.PLAYER_ELIMINATED:
      return {
        ...state,
        player: {
          ...state.player,
          isAlive: state.player.id === action.payload ? false : state.player.isAlive,
        },
      };

    case ACTIONS.RESET:
      return {
        ...initialState,
        connected: state.connected,
        player: { ...initialState.player, name: state.player.name, avatar: state.player.avatar },
      };

    default:
      return state;
  }
}

// ───── Context ─────
const GameContext = createContext(null);

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame doit être utilisé dans un GameProvider');
  return ctx;
}

// ───── Provider ─────
export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const timerRef = useRef(null);

  // ── Socket event listeners ──
  useEffect(() => {
    function onConnect() {
      dispatch({ type: ACTIONS.SET_CONNECTED, payload: true });
      dispatch({ type: ACTIONS.SET_PLAYER, payload: { id: socket.id } });
    }

    function onDisconnect() {
      dispatch({ type: ACTIONS.SET_CONNECTED, payload: false });
    }

    function onConnectError(err) {
      dispatch({ type: ACTIONS.SET_ERROR, payload: `Erreur de connexion : ${err.message}` });
      dispatch({ type: ACTIONS.SET_CONNECTED, payload: false });
    }

    function onError(data) {
      dispatch({ type: ACTIONS.SET_ERROR, payload: data.message || 'Une erreur est survenue' });
    }

    function onRoomCreated(data) {
      dispatch({ type: ACTIONS.SET_ROOM, payload: { code: data.code, players: data.players, host: data.host } });
      if (data.settings) dispatch({ type: ACTIONS.UPDATE_SETTINGS, payload: data.settings });
      dispatch({ type: ACTIONS.SET_PHASE, payload: 'lobby' });
    }

    function onRoomJoined(data) {
      dispatch({ type: ACTIONS.SET_ROOM, payload: { code: data.code, players: data.players, host: data.host } });
      if (data.settings) dispatch({ type: ACTIONS.UPDATE_SETTINGS, payload: data.settings });
      dispatch({ type: ACTIONS.SET_PHASE, payload: 'lobby' });
    }

    function onPlayerJoined(data) {
      dispatch({ type: ACTIONS.UPDATE_PLAYERS, payload: data.players });
      dispatch({
        type: ACTIONS.ADD_MESSAGE,
        payload: { type: 'system', text: `${data.playerName} a rejoint la partie`, timestamp: Date.now() },
      });
    }

    function onPlayerLeft(data) {
      dispatch({ type: ACTIONS.UPDATE_PLAYERS, payload: data.players });
      if (data.newHost) dispatch({ type: ACTIONS.SET_ROOM, payload: { host: data.newHost } });
      dispatch({
        type: ACTIONS.ADD_MESSAGE,
        payload: { type: 'system', text: `${data.playerName} a quitté la partie`, timestamp: Date.now() },
      });
    }

    function onSettingsUpdated(data) {
      dispatch({ type: ACTIONS.UPDATE_SETTINGS, payload: data });
    }

    function onGameStarted(data) {
      dispatch({ type: ACTIONS.SET_ROLE, payload: { role: data.role, word: data.word } });
      dispatch({ type: ACTIONS.SET_ROUND, payload: 1 });
      dispatch({ type: ACTIONS.SET_CLUES, payload: [] });
      dispatch({ type: ACTIONS.SET_PHASE, payload: 'clue-phase' });
      dispatch({ type: ACTIONS.SET_PLAYER, payload: { isAlive: true } });
    }

    function onCluePhase(data) {
      dispatch({ type: ACTIONS.SET_PHASE, payload: 'clue-phase' });
      dispatch({ type: ACTIONS.SET_CURRENT_TURN, payload: data.currentPlayer });
      if (data.round) dispatch({ type: ACTIONS.SET_ROUND, payload: data.round });
      dispatch({ type: ACTIONS.SET_TIMER, payload: data.timeLeft || state.room.settings.clueTime });
      dispatch({ type: ACTIONS.SET_TIMER_RUNNING, payload: true });
    }

    function onClueSubmitted(data) {
      dispatch({ type: ACTIONS.ADD_CLUE, payload: data });
      dispatch({ type: ACTIONS.SET_CURRENT_TURN, payload: data.nextPlayer || null });
    }

    function onVotingPhase(data) {
      dispatch({ type: ACTIONS.SET_PHASE, payload: 'voting' });
      dispatch({ type: ACTIONS.SET_VOTES, payload: {} });
      dispatch({ type: ACTIONS.SET_TIMER, payload: data.timeLeft || state.room.settings.voteTime });
      dispatch({ type: ACTIONS.SET_TIMER_RUNNING, payload: true });
      if (data.clues) dispatch({ type: ACTIONS.SET_CLUES, payload: data.clues });
    }

    function onVoteResult(data) {
      dispatch({ type: ACTIONS.SET_PHASE, payload: 'vote-result' });
      dispatch({ type: ACTIONS.SET_VOTE_RESULT, payload: data });
      dispatch({ type: ACTIONS.SET_TIMER_RUNNING, payload: false });
      if (data.eliminatedPlayer) {
        dispatch({ type: ACTIONS.PLAYER_ELIMINATED, payload: data.eliminatedPlayer.id });
      }
      if (data.players) dispatch({ type: ACTIONS.UPDATE_PLAYERS, payload: data.players });
    }

    function onMrWhiteGuess(data) {
      dispatch({ type: ACTIONS.SET_PHASE, payload: 'mr-white-guess' });
      dispatch({ type: ACTIONS.SET_TIMER, payload: data.timeLeft || 30 });
      dispatch({ type: ACTIONS.SET_TIMER_RUNNING, payload: true });
    }

    function onGameOver(data) {
      dispatch({ type: ACTIONS.SET_PHASE, payload: 'game-over' });
      dispatch({ type: ACTIONS.SET_WINNER, payload: data.winner });
      if (data.scores) dispatch({ type: ACTIONS.SET_SCORES, payload: data.scores });
      if (data.players) dispatch({ type: ACTIONS.UPDATE_PLAYERS, payload: data.players });
      dispatch({ type: ACTIONS.SET_TIMER_RUNNING, payload: false });
    }

    function onTimerUpdate(data) {
      dispatch({ type: ACTIONS.SET_TIMER, payload: data.timeLeft });
    }

    function onChatMessage(data) {
      dispatch({ type: ACTIONS.ADD_MESSAGE, payload: { ...data, type: 'chat', timestamp: Date.now() } });
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('error', onError);
    socket.on('room:created', onRoomCreated);
    socket.on('room:joined', onRoomJoined);
    socket.on('room:player-joined', onPlayerJoined);
    socket.on('room:player-left', onPlayerLeft);
    socket.on('room:settings-updated', onSettingsUpdated);
    socket.on('game:started', onGameStarted);
    socket.on('game:clue-phase', onCluePhase);
    socket.on('game:clue-submitted', onClueSubmitted);
    socket.on('game:voting-phase', onVotingPhase);
    socket.on('game:vote-result', onVoteResult);
    socket.on('game:mr-white-guess', onMrWhiteGuess);
    socket.on('game:over', onGameOver);
    socket.on('game:timer', onTimerUpdate);
    socket.on('chat:message', onChatMessage);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('error', onError);
      socket.off('room:created', onRoomCreated);
      socket.off('room:joined', onRoomJoined);
      socket.off('room:player-joined', onPlayerJoined);
      socket.off('room:player-left', onPlayerLeft);
      socket.off('room:settings-updated', onSettingsUpdated);
      socket.off('game:started', onGameStarted);
      socket.off('game:clue-phase', onCluePhase);
      socket.off('game:clue-submitted', onClueSubmitted);
      socket.off('game:voting-phase', onVotingPhase);
      socket.off('game:vote-result', onVoteResult);
      socket.off('game:mr-white-guess', onMrWhiteGuess);
      socket.off('game:over', onGameOver);
      socket.off('game:timer', onTimerUpdate);
      socket.off('chat:message', onChatMessage);
    };
  }, []);

  // ── Timer countdown ──
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (state.timerRunning && state.timer > 0) {
      timerRef.current = setInterval(() => {
        dispatch({ type: ACTIONS.SET_TIMER, payload: Math.max(0, state.timer - 1) });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.timerRunning, state.timer]);

  // ── Actions ──
  const connectSocket = useCallback(() => {
    if (!socket.connected) socket.connect();
  }, []);

  const disconnectSocket = useCallback(() => {
    socket.disconnect();
    dispatch({ type: ACTIONS.RESET });
    dispatch({ type: ACTIONS.SET_PHASE, payload: 'home' });
  }, []);

  const createRoom = useCallback((playerName, avatar) => {
    connectSocket();
    dispatch({ type: ACTIONS.SET_PLAYER, payload: { name: playerName, avatar } });
    socket.emit('room:create', { playerName, avatar });
  }, [connectSocket]);

  const joinRoom = useCallback((roomCode, playerName, avatar) => {
    connectSocket();
    dispatch({ type: ACTIONS.SET_PLAYER, payload: { name: playerName, avatar } });
    socket.emit('room:join', { code: roomCode, playerName, avatar });
  }, [connectSocket]);

  const updateSettings = useCallback((settings) => {
    socket.emit('room:update-settings', settings);
  }, []);

  const startGame = useCallback(() => {
    socket.emit('game:start');
  }, []);

  const submitClue = useCallback((clue) => {
    socket.emit('game:submit-clue', { clue });
  }, []);

  const submitVote = useCallback((targetId) => {
    socket.emit('game:vote', { targetId });
  }, []);

  const sendChat = useCallback((text) => {
    socket.emit('chat:send', { text });
  }, []);

  const mrWhiteGuess = useCallback((guess) => {
    socket.emit('game:mr-white-guess', { guess });
  }, []);

  const restartGame = useCallback(() => {
    socket.emit('game:restart');
    dispatch({ type: ACTIONS.SET_CLUES, payload: [] });
    dispatch({ type: ACTIONS.SET_VOTES, payload: {} });
    dispatch({ type: ACTIONS.SET_VOTE_RESULT, payload: null });
    dispatch({ type: ACTIONS.SET_WINNER, payload: null });
  }, []);

  const toggleShowWord = useCallback(() => {
    dispatch({ type: ACTIONS.TOGGLE_SHOW_WORD });
  }, []);

  const clearError = useCallback(() => {
    dispatch({ type: ACTIONS.CLEAR_ERROR });
  }, []);

  const value = {
    // State
    ...state,

    // Actions
    connectSocket,
    disconnectSocket,
    createRoom,
    joinRoom,
    updateSettings,
    startGame,
    submitClue,
    submitVote,
    sendChat,
    mrWhiteGuess,
    restartGame,
    toggleShowWord,
    clearError,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export default GameContext;
