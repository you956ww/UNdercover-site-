import Room, { GamePhase } from '../game/Room.js';
import { addCustomPair } from '../game/wordBank.js';

/**
 * Maps socketId → roomCode for fast lookup
 */
const playerRoomMap = new Map();

/**
 * Active timers per room
 */
const roomTimers = new Map();

function clearRoomTimer(roomCode) {
  const t = roomTimers.get(roomCode);
  if (t) { clearInterval(t.interval); clearTimeout(t.timeout); }
  roomTimers.delete(roomCode);
}

function startTimer(io, room, duration, onExpire) {
  clearRoomTimer(room.id);
  let timeLeft = duration;

  const interval = setInterval(() => {
    timeLeft--;
    io.to(room.id).emit('game:timer', { timeLeft });
    if (timeLeft <= 0) {
      clearInterval(interval);
    }
  }, 1000);

  const timeout = setTimeout(() => {
    clearInterval(interval);
    onExpire();
  }, duration * 1000);

  roomTimers.set(room.id, { interval, timeout });
}

function emitPublicState(io, room) {
  // Send each player their own private state
  for (const player of room.players) {
    const sock = io.sockets.sockets.get(player.id);
    if (sock) {
      sock.emit('game:state', room.getPlayerState(player.id));
    }
  }
}

function broadcastPlayers(io, room) {
  const publicState = room.getPublicState();
  io.to(room.id).emit('room:player-update', {
    players: publicState.players,
    host: room.host,
  });
}

function startCluePhase(io, room) {
  const currentPlayerId = room.turnOrder[room.currentTurnIndex];
  const duration = room.settings.timerDuration;

  io.to(room.id).emit('game:clue-phase', {
    currentPlayer: currentPlayerId,
    round: room.currentRound,
    timeLeft: duration,
    clues: room.clues,
  });

  startTimer(io, room, duration, () => {
    // Auto-skip: submit empty clue "..." for the player
    const result = room.submitClue(currentPlayerId, '...');
    io.to(room.id).emit('game:clue-submitted', {
      playerId: currentPlayerId,
      playerName: room.players.find(p => p.id === currentPlayerId)?.name,
      clue: '...',
      round: room.currentRound,
      nextPlayer: result.nextPlayerId || null,
    });

    if (result.allCluesSubmitted) {
      startVotingPhase(io, room);
    } else {
      startCluePhase(io, room);
    }
  });
}

function startVotingPhase(io, room) {
  const duration = room.settings.timerDuration;

  io.to(room.id).emit('game:voting-phase', {
    timeLeft: duration,
    clues: room.clues,
  });

  startTimer(io, room, duration, () => {
    // Force resolve votes when timer expires
    resolveAndBroadcastVotes(io, room);
  });
}

function resolveAndBroadcastVotes(io, room) {
  clearRoomTimer(room.id);
  const result = room.resolveVotes();

  const publicState = room.getPublicState();

  io.to(room.id).emit('game:vote-result', {
    eliminatedPlayer: result.eliminatedPlayer,
    voteDetails: result.voteDetails,
    voteCounts: result.voteCounts,
    players: publicState.players,
  });

  if (result.isMrWhite) {
    // Give Mr. White 30 seconds to guess
    const mrWhitePlayer = room.players.find(
      p => p.role === 'mrwhite' && room.eliminatedPlayers.some(e => e.id === p.id && e.round === room.currentRound)
    );
    io.to(room.id).emit('game:mr-white-guess', {
      mrWhiteId: mrWhitePlayer?.id,
      timeLeft: 30,
    });
    startTimer(io, room, 30, () => {
      // Mr. White didn't guess in time — treat as wrong guess
      if (mrWhitePlayer) {
        const guessResult = room.mrWhiteGuess(mrWhitePlayer.id, '');
        broadcastGameOverOrContinue(io, room, guessResult.winResult);
      }
    });
  } else if (result.winResult) {
    broadcastGameOver(io, room);
  } else {
    // Continue to next round after a short delay
    setTimeout(() => {
      room.nextRound();
      startCluePhase(io, room);
    }, 5000);
  }
}

function broadcastGameOverOrContinue(io, room, winResult) {
  if (winResult) {
    broadcastGameOver(io, room);
  } else {
    setTimeout(() => {
      room.nextRound();
      startCluePhase(io, room);
    }, 5000);
  }
}

function broadcastGameOver(io, room) {
  clearRoomTimer(room.id);
  const publicState = room.getPublicState();
  const scores = {};
  room.players.forEach(p => { scores[p.id] = p.points; });

  io.to(room.id).emit('game:over', {
    winner: room.winner,
    scores,
    players: publicState.players,
    wordPair: room.wordPair,
  });
}

// ───── Register all socket handlers ─────
export function registerSocketHandlers(io, socket, rooms) {

  // ── Create Room ──
  socket.on('room:create', ({ playerName, avatar }) => {
    const room = new Room(socket.id, playerName, avatar);
    rooms.set(room.id, room);
    playerRoomMap.set(socket.id, room.id);
    socket.join(room.id);

    socket.emit('room:created', {
      code: room.id,
      players: room.getPublicState().players,
      host: room.host,
      settings: room.settings,
    });
  });

  // ── Join Room ──
  socket.on('room:join', ({ code, playerName, avatar }) => {
    const roomCode = code?.toUpperCase();
    const room = rooms.get(roomCode);

    if (!room) {
      return socket.emit('error', { message: 'Salle introuvable. Vérifiez le code.' });
    }

    const result = room.addPlayer(socket.id, playerName, avatar);
    if (!result.success) {
      return socket.emit('error', { message: result.error });
    }

    playerRoomMap.set(socket.id, roomCode);
    socket.join(roomCode);

    socket.emit('room:joined', {
      code: room.id,
      players: room.getPublicState().players,
      host: room.host,
      settings: room.settings,
    });

    socket.to(roomCode).emit('room:player-joined', {
      playerName,
      players: room.getPublicState().players,
    });
  });

  // ── Update Settings ──
  socket.on('room:update-settings', (newSettings) => {
    const roomCode = playerRoomMap.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return;

    // Handle custom word pairs
    if (newSettings.customWords) {
      const { citizen, undercover } = newSettings.customWords;
      if (citizen && undercover) {
        addCustomPair(room.settings.theme, citizen, undercover);
      }
    }

    const result = room.updateSettings(socket.id, newSettings);
    if (result.success) {
      io.to(roomCode).emit('room:settings-updated', room.settings);
    } else {
      socket.emit('error', { message: result.error });
    }
  });

  // ── Start Game ──
  socket.on('game:start', () => {
    const roomCode = playerRoomMap.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return;

    if (socket.id !== room.host) {
      return socket.emit('error', { message: "Seul l'hôte peut lancer la partie." });
    }

    const result = room.startGame();
    if (!result.success) {
      return socket.emit('error', { message: result.error });
    }

    // Send each player their private role/word
    for (const player of room.players) {
      const sock = io.sockets.sockets.get(player.id);
      if (sock) {
        sock.emit('game:started', {
          role: player.role,
          word: player.word,
        });
      }
    }

    // Start the first clue phase
    startCluePhase(io, room);
  });

  // ── Submit Clue ──
  socket.on('game:submit-clue', ({ clue }) => {
    const roomCode = playerRoomMap.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return;

    const result = room.submitClue(socket.id, clue);
    if (!result.success) {
      return socket.emit('error', { message: result.error });
    }

    clearRoomTimer(roomCode);

    io.to(roomCode).emit('game:clue-submitted', {
      playerId: socket.id,
      playerName: room.players.find(p => p.id === socket.id)?.name,
      clue: clue?.trim(),
      round: room.currentRound,
      nextPlayer: result.nextPlayerId || null,
    });

    if (result.allCluesSubmitted) {
      startVotingPhase(io, room);
    } else {
      startCluePhase(io, room);
    }
  });

  // ── Vote ──
  socket.on('game:vote', ({ targetId }) => {
    const roomCode = playerRoomMap.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return;

    const result = room.submitVote(socket.id, targetId);
    if (!result.success) {
      return socket.emit('error', { message: result.error });
    }

    // Notify others that someone voted (no details)
    io.to(roomCode).emit('game:vote-cast', { voterId: socket.id });

    if (result.allVoted) {
      resolveAndBroadcastVotes(io, room);
    }
  });

  // ── Mr. White Guess ──
  socket.on('game:mr-white-guess', ({ guess }) => {
    const roomCode = playerRoomMap.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return;

    const result = room.mrWhiteGuess(socket.id, guess);
    if (!result.success) {
      return socket.emit('error', { message: result.error });
    }

    clearRoomTimer(roomCode);

    io.to(roomCode).emit('game:mr-white-result', {
      correct: result.correct,
      guess: guess?.trim(),
    });

    if (result.winResult) {
      broadcastGameOver(io, room);
    } else {
      broadcastGameOverOrContinue(io, room, result.winResult);
    }
  });

  // ── Chat ──
  socket.on('chat:send', ({ text }) => {
    const roomCode = playerRoomMap.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return;

    const result = room.addChatMessage(socket.id, text);
    if (result.success) {
      io.to(roomCode).emit('chat:message', result.chatMessage);
    }
  });

  // ── Restart Game ──
  socket.on('game:restart', () => {
    const roomCode = playerRoomMap.get(socket.id);
    const room = rooms.get(roomCode);
    if (!room) return;

    if (socket.id !== room.host) {
      return socket.emit('error', { message: "Seul l'hôte peut relancer la partie." });
    }

    clearRoomTimer(roomCode);
    room.resetGame();

    io.to(roomCode).emit('room:settings-updated', room.settings);
    io.to(roomCode).emit('room:player-joined', {
      playerName: '',
      players: room.getPublicState().players,
    });

    // Move everyone back to lobby
    for (const player of room.players) {
      const sock = io.sockets.sockets.get(player.id);
      if (sock) {
        sock.emit('room:joined', {
          code: room.id,
          players: room.getPublicState().players,
          host: room.host,
          settings: room.settings,
        });
      }
    }
  });

  // ── Disconnect ──
  socket.on('disconnect', () => {
    console.log(`[-] ${socket.id} disconnected`);
    const roomCode = playerRoomMap.get(socket.id);
    if (!roomCode) return;

    const room = rooms.get(roomCode);
    if (!room) return;

    const playerName = room.players.find(p => p.id === socket.id)?.name || 'Joueur';
    const result = room.removePlayer(socket.id);
    playerRoomMap.delete(socket.id);

    if (result.roomEmpty) {
      clearRoomTimer(roomCode);
      rooms.delete(roomCode);
      return;
    }

    socket.to(roomCode).emit('room:player-left', {
      playerName,
      players: room.getPublicState().players,
      newHost: result.newHost || null,
    });

    // If game is over due to disconnect, broadcast
    if (room.gameState === GamePhase.GAME_OVER && room.winner) {
      broadcastGameOver(io, room);
    }
  });
}
