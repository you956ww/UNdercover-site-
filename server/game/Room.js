/**
 * Classe Room - Gère une salle de jeu Undercover
 * Chaque salle contient les joueurs, les paramètres, l'état du jeu,
 * et toute la logique de déroulement d'une partie.
 */

import { v4 as uuidv4 } from "uuid";
import { getWordPair, addCustomPair } from "./wordBank.js";

/**
 * Génère un code de salle aléatoire de 6 caractères alphanumériques majuscules
 * @returns {string} Code à 6 caractères
 */
function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Exclut les caractères ambigus (0/O, 1/I)
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Mélange un tableau en place (algorithme de Fisher-Yates)
 * @param {Array} array - Tableau à mélanger
 * @returns {Array} Le même tableau mélangé
 */
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// Phases possibles du jeu
export const GamePhase = {
  LOBBY: "lobby",         // En attente de joueurs
  CLUE: "clue",           // Phase d'indices
  VOTE: "vote",           // Phase de vote
  VOTE_RESULT: "vote_result", // Résultat du vote
  MR_WHITE_GUESS: "mr_white_guess", // Mr. White tente de deviner
  GAME_OVER: "game_over", // Fin de partie
};

export default class Room {
  /**
   * @param {string} hostId - ID unique de l'hôte
   * @param {string} hostName - Nom d'affichage de l'hôte
   * @param {string} hostAvatar - Avatar de l'hôte
   */
  constructor(hostId, hostName, hostAvatar) {
    this.id = generateRoomCode();
    this.host = hostId;
    this.players = [];
    this.createdAt = Date.now();

    // Paramètres de la partie (modifiables par l'hôte dans le lobby)
    this.settings = {
      maxPlayers: 8,
      numUndercovers: 1,
      hasMrWhite: false,
      timerDuration: 60, // secondes
      theme: "animaux",
      showRole: true, // afficher le rôle pendant la partie
    };

    // État du jeu
    this.gameState = GamePhase.LOBBY;
    this.currentRound = 0;
    this.currentTurnIndex = 0; // Index du joueur dont c'est le tour de donner un indice
    this.turnOrder = [];       // Ordre de passage des joueurs vivants
    this.clues = [];           // Indices du tour en cours
    this.votes = {};           // { voterId: targetId }
    this.eliminatedPlayers = [];
    this.wordPair = null;      // { citizen, undercover }
    this.customPairs = [];     // Paires personnalisées ajoutées par l'hôte
    this.winner = null;        // 'citizens', 'undercovers', ou 'mrwhite'
    this.chatMessages = [];

    // Ajouter l'hôte comme premier joueur
    this.addPlayer(hostId, hostName, hostAvatar);
  }

  // ─────────────────────────────────────────────
  // GESTION DES JOUEURS
  // ─────────────────────────────────────────────

  /**
   * Ajoute un joueur à la salle
   * @param {string} id - ID unique (socketId)
   * @param {string} name - Nom d'affichage
   * @param {string} avatar - Identifiant d'avatar
   * @returns {{ success: boolean, player?: object, error?: string }}
   */
  addPlayer(id, name, avatar) {
    // Vérifier que la partie n'est pas en cours
    if (this.gameState !== GamePhase.LOBBY) {
      return { success: false, error: "La partie est déjà en cours." };
    }

    // Vérifier le nombre maximum de joueurs
    if (this.players.length >= this.settings.maxPlayers) {
      return { success: false, error: "La salle est pleine." };
    }

    // Vérifier que le joueur n'est pas déjà dans la salle
    if (this.players.find((p) => p.id === id)) {
      return { success: false, error: "Vous êtes déjà dans cette salle." };
    }

    const player = {
      id,
      socketId: id, // Par défaut, l'ID est le socketId
      name: name || `Joueur ${this.players.length + 1}`,
      avatar: avatar || "default",
      role: null,     // Attribué au démarrage de la partie
      word: null,     // Attribué au démarrage de la partie
      isAlive: true,
      points: 0,
      clues: [],      // Historique des indices donnés par ce joueur
    };

    this.players.push(player);
    return { success: true, player };
  }

  /**
   * Retire un joueur de la salle
   * Gère le transfert d'hôte si nécessaire
   * @param {string} playerId - ID du joueur à retirer
   * @returns {{ success: boolean, newHost?: string, roomEmpty?: boolean }}
   */
  removePlayer(playerId) {
    const playerIndex = this.players.findIndex((p) => p.id === playerId);
    if (playerIndex === -1) {
      return { success: false, error: "Joueur introuvable." };
    }

    this.players.splice(playerIndex, 1);

    // Si la salle est vide, signaler la suppression
    if (this.players.length === 0) {
      return { success: true, roomEmpty: true };
    }

    // Transférer l'hôte si nécessaire
    let newHost = null;
    if (this.host === playerId) {
      this.host = this.players[0].id;
      newHost = this.host;
    }

    // Si une partie est en cours, gérer la déconnexion en jeu
    if (this.gameState !== GamePhase.LOBBY && this.gameState !== GamePhase.GAME_OVER) {
      // Marquer le joueur comme éliminé dans le contexte du jeu
      // (il a déjà été retiré du tableau players)
      this._handleMidGameDisconnect(playerId);
    }

    return { success: true, newHost };
  }

  /**
   * Gère la déconnexion d'un joueur en cours de partie
   * @param {string} playerId - ID du joueur déconnecté
   * @private
   */
  _handleMidGameDisconnect(playerId) {
    // Retirer de l'ordre de passage
    this.turnOrder = this.turnOrder.filter((id) => id !== playerId);

    // Ajuster l'index du tour si nécessaire
    if (this.currentTurnIndex >= this.turnOrder.length) {
      this.currentTurnIndex = 0;
    }

    // Retirer les votes du joueur et les votes contre lui
    delete this.votes[playerId];

    // Vérifier si la phase en cours peut continuer
    if (this.gameState === GamePhase.CLUE) {
      // Si tous les joueurs vivants restants ont donné un indice, passer au vote
      if (this._allAlivePlayersGaveClue()) {
        this.gameState = GamePhase.VOTE;
      }
    } else if (this.gameState === GamePhase.VOTE) {
      // Vérifier si tous les joueurs vivants ont voté
      if (this._allAlivePlayersVoted()) {
        // Les votes seront résolus par le handler
      }
    }

    // Vérifier la condition de victoire
    const winCheck = this.checkWinCondition();
    if (winCheck) {
      this.gameState = GamePhase.GAME_OVER;
      this.winner = winCheck;
    }
  }

  // ─────────────────────────────────────────────
  // DÉMARRAGE ET CONFIGURATION
  // ─────────────────────────────────────────────

  /**
   * Démarre la partie : attribue les rôles, les mots, et mélange l'ordre
   * @returns {{ success: boolean, error?: string }}
   */
  startGame() {
    // Vérifications préalables
    if (this.gameState !== GamePhase.LOBBY) {
      return { success: false, error: "La partie est déjà en cours." };
    }

    const minPlayers = 3;
    if (this.players.length < minPlayers) {
      return { success: false, error: `Il faut au moins ${minPlayers} joueurs pour commencer.` };
    }

    // Vérifier que le nombre de rôles spéciaux ne dépasse pas le nombre de joueurs
    const totalSpecial = this.settings.numUndercovers + (this.settings.hasMrWhite ? 1 : 0);
    if (totalSpecial >= this.players.length) {
      return {
        success: false,
        error: "Trop de rôles spéciaux pour le nombre de joueurs.",
      };
    }

    // Sélectionner la paire de mots
    this.wordPair = getWordPair(this.settings.theme);
    if (!this.wordPair) {
      return { success: false, error: "Thème invalide ou aucune paire disponible." };
    }

    // Attribuer les rôles
    this._assignRoles();

    // Mélanger l'ordre de passage
    const alivePlayerIds = this.players.map((p) => p.id);
    this.turnOrder = shuffleArray([...alivePlayerIds]);
    this.currentTurnIndex = 0;
    this.currentRound = 1;
    this.gameState = GamePhase.CLUE;
    this.clues = [];
    this.votes = {};
    this.eliminatedPlayers = [];
    this.winner = null;

    return { success: true };
  }

  /**
   * Attribue les rôles et mots aux joueurs de manière aléatoire
   * @private
   */
  _assignRoles() {
    // Réinitialiser tous les joueurs
    this.players.forEach((p) => {
      p.role = "citizen";
      p.word = this.wordPair.citizen;
      p.isAlive = true;
      p.points = 0;
      p.clues = [];
    });

    // Mélanger les indices pour l'attribution aléatoire
    const indices = this.players.map((_, i) => i);
    shuffleArray(indices);

    let assignedSpecial = 0;

    // Attribuer les infiltrés (undercovers)
    for (let i = 0; i < this.settings.numUndercovers; i++) {
      const player = this.players[indices[assignedSpecial]];
      player.role = "undercover";
      player.word = this.wordPair.undercover;
      assignedSpecial++;
    }

    // Attribuer Mr. White si activé
    if (this.settings.hasMrWhite) {
      const player = this.players[indices[assignedSpecial]];
      player.role = "mrwhite";
      player.word = null; // Mr. White ne connaît pas le mot
      assignedSpecial++;
    }
  }

  /**
   * Met à jour les paramètres de la salle (hôte uniquement)
   * @param {string} playerId - ID du joueur demandant la modification
   * @param {object} newSettings - Nouveaux paramètres
   * @returns {{ success: boolean, error?: string }}
   */
  updateSettings(playerId, newSettings) {
    if (playerId !== this.host) {
      return { success: false, error: "Seul l'hôte peut modifier les paramètres." };
    }

    if (this.gameState !== GamePhase.LOBBY) {
      return { success: false, error: "Impossible de modifier les paramètres en cours de partie." };
    }

    // Valider et appliquer les paramètres
    if (newSettings.maxPlayers !== undefined) {
      const max = Math.min(Math.max(parseInt(newSettings.maxPlayers) || 8, 3), 12);
      this.settings.maxPlayers = max;
    }
    if (newSettings.numUndercovers !== undefined) {
      this.settings.numUndercovers = Math.max(parseInt(newSettings.numUndercovers) || 1, 1);
    }
    if (newSettings.hasMrWhite !== undefined) {
      this.settings.hasMrWhite = Boolean(newSettings.hasMrWhite);
    }
    if (newSettings.timerDuration !== undefined) {
      this.settings.timerDuration = Math.min(
        Math.max(parseInt(newSettings.timerDuration) || 60, 15),
        300
      );
    }
    if (newSettings.theme !== undefined) {
      this.settings.theme = newSettings.theme;
    }
    if (newSettings.showRole !== undefined) {
      this.settings.showRole = Boolean(newSettings.showRole);
    }

    return { success: true };
  }

  // ─────────────────────────────────────────────
  // PHASE D'INDICES
  // ─────────────────────────────────────────────

  /**
   * Soumet un indice pour le joueur actuel
   * @param {string} playerId - ID du joueur
   * @param {string} clue - L'indice donné
   * @returns {{ success: boolean, nextPlayerId?: string, allCluesSubmitted?: boolean, error?: string }}
   */
  submitClue(playerId, clue) {
    if (this.gameState !== GamePhase.CLUE) {
      return { success: false, error: "Ce n'est pas la phase d'indices." };
    }

    const player = this._getAlivePlayer(playerId);
    if (!player) {
      return { success: false, error: "Joueur introuvable ou éliminé." };
    }

    // Vérifier que c'est bien le tour de ce joueur
    const currentPlayerId = this.turnOrder[this.currentTurnIndex];
    if (playerId !== currentPlayerId) {
      return { success: false, error: "Ce n'est pas votre tour." };
    }

    // Vérifier que l'indice n'est pas vide
    const trimmedClue = clue?.trim();
    if (!trimmedClue) {
      return { success: false, error: "L'indice ne peut pas être vide." };
    }

    // Enregistrer l'indice
    const clueEntry = {
      playerId,
      playerName: player.name,
      clue: trimmedClue,
      round: this.currentRound,
    };

    this.clues.push(clueEntry);
    player.clues.push(trimmedClue);

    // Passer au joueur suivant
    this.currentTurnIndex++;

    // Vérifier si tous les joueurs vivants ont donné leur indice
    if (this.currentTurnIndex >= this.turnOrder.length) {
      this.gameState = GamePhase.VOTE;
      return { success: true, allCluesSubmitted: true };
    }

    return {
      success: true,
      nextPlayerId: this.turnOrder[this.currentTurnIndex],
      allCluesSubmitted: false,
    };
  }

  // ─────────────────────────────────────────────
  // PHASE DE VOTE
  // ─────────────────────────────────────────────

  /**
   * Enregistre le vote d'un joueur
   * @param {string} playerId - ID du votant
   * @param {string} targetId - ID de la cible du vote
   * @returns {{ success: boolean, allVoted?: boolean, error?: string }}
   */
  submitVote(playerId, targetId) {
    if (this.gameState !== GamePhase.VOTE) {
      return { success: false, error: "Ce n'est pas la phase de vote." };
    }

    const voter = this._getAlivePlayer(playerId);
    if (!voter) {
      return { success: false, error: "Joueur introuvable ou éliminé." };
    }

    // Interdire de voter pour soi-même
    if (playerId === targetId) {
      return { success: false, error: "Vous ne pouvez pas voter pour vous-même." };
    }

    // Vérifier que la cible est un joueur vivant
    const target = this._getAlivePlayer(targetId);
    if (!target) {
      return { success: false, error: "Cible invalide ou déjà éliminée." };
    }

    // Enregistrer le vote (un joueur ne peut voter qu'une fois par tour)
    this.votes[playerId] = targetId;

    // Vérifier si tous les joueurs vivants ont voté
    const allVoted = this._allAlivePlayersVoted();

    return { success: true, allVoted };
  }

  /**
   * Résout les votes : élimine le joueur le plus voté
   * @returns {{ eliminatedPlayer: object|null, isMrWhite: boolean, voteDetails: object, winResult: string|null }}
   */
  resolveVotes() {
    // Compter les votes
    const voteCounts = {};
    for (const targetId of Object.values(this.votes)) {
      voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
    }

    // Trouver le maximum de votes
    const maxVotes = Math.max(...Object.values(voteCounts), 0);

    // Trouver tous les joueurs avec le maximum de votes (pour le tie-break)
    const candidates = Object.entries(voteCounts)
      .filter(([, count]) => count === maxVotes)
      .map(([id]) => id);

    // Tie-break aléatoire si nécessaire
    const eliminatedId = candidates[Math.floor(Math.random() * candidates.length)];
    const eliminatedPlayer = this.players.find((p) => p.id === eliminatedId);

    // Détail des votes pour l'affichage
    const voteDetails = {};
    for (const [voterId, targetId] of Object.entries(this.votes)) {
      const voterName = this.players.find((p) => p.id === voterId)?.name || "Inconnu";
      const targetName = this.players.find((p) => p.id === targetId)?.name || "Inconnu";
      voteDetails[voterName] = targetName;
    }

    let isMrWhite = false;

    if (eliminatedPlayer) {
      eliminatedPlayer.isAlive = false;
      this.eliminatedPlayers.push({
        id: eliminatedPlayer.id,
        name: eliminatedPlayer.name,
        role: eliminatedPlayer.role,
        round: this.currentRound,
      });

      // Attribuer les points pour les votes corrects contre un infiltré
      if (eliminatedPlayer.role === "undercover" || eliminatedPlayer.role === "mrwhite") {
        for (const [voterId, targetId] of Object.entries(this.votes)) {
          if (targetId === eliminatedId) {
            const voter = this.players.find((p) => p.id === voterId);
            if (voter) voter.points += 50;
          }
        }
      }

      // Vérifier si c'est Mr. White (il peut tenter de deviner)
      if (eliminatedPlayer.role === "mrwhite") {
        isMrWhite = true;
        this.gameState = GamePhase.MR_WHITE_GUESS;
      }
    }

    // Vérifier la condition de victoire (sauf si Mr. White doit deviner)
    let winResult = null;
    if (!isMrWhite) {
      winResult = this.checkWinCondition();
      if (winResult) {
        this._applyEndGamePoints(winResult);
        this.gameState = GamePhase.GAME_OVER;
        this.winner = winResult;
      } else {
        // Préparer le tour suivant
        this.gameState = GamePhase.VOTE_RESULT;
      }
    }

    return {
      eliminatedPlayer: eliminatedPlayer
        ? {
            id: eliminatedPlayer.id,
            name: eliminatedPlayer.name,
            role: eliminatedPlayer.role,
          }
        : null,
      isMrWhite,
      voteDetails,
      voteCounts,
      winResult,
    };
  }

  // ─────────────────────────────────────────────
  // MR. WHITE
  // ─────────────────────────────────────────────

  /**
   * Tente de deviner le mot des civils (Mr. White uniquement)
   * @param {string} playerId - ID du joueur (doit être Mr. White)
   * @param {string} guess - Le mot deviné
   * @returns {{ success: boolean, correct: boolean, winResult?: string, error?: string }}
   */
  mrWhiteGuess(playerId, guess) {
    if (this.gameState !== GamePhase.MR_WHITE_GUESS) {
      return { success: false, error: "Ce n'est pas le moment de deviner." };
    }

    const player = this.players.find((p) => p.id === playerId);
    if (!player || player.role !== "mrwhite") {
      return { success: false, error: "Seul Mr. White peut deviner." };
    }

    // Comparer le mot deviné avec le mot des civils (insensible à la casse)
    const correct =
      guess?.trim().toLowerCase() === this.wordPair.citizen.toLowerCase();

    if (correct) {
      // Mr. White gagne !
      player.points += 200;
      this.winner = "mrwhite";
      this.gameState = GamePhase.GAME_OVER;
      return { success: true, correct: true, winResult: "mrwhite" };
    }

    // Mr. White échoue, vérifier la condition de victoire normale
    const winResult = this.checkWinCondition();
    if (winResult) {
      this._applyEndGamePoints(winResult);
      this.gameState = GamePhase.GAME_OVER;
      this.winner = winResult;
    } else {
      // La partie continue
      this.gameState = GamePhase.VOTE_RESULT;
    }

    return { success: true, correct: false, winResult };
  }

  // ─────────────────────────────────────────────
  // CONDITIONS DE VICTOIRE
  // ─────────────────────────────────────────────

  /**
   * Vérifie si une condition de victoire est remplie
   * - Civils gagnent : tous les infiltrés et Mr. White éliminés
   * - Infiltrés gagnent : nombre d'infiltrés >= nombre de civils
   * @returns {string|null} 'citizens', 'undercovers', ou null si pas fini
   */
  checkWinCondition() {
    const alivePlayers = this.players.filter((p) => p.isAlive);
    const aliveUndercovers = alivePlayers.filter(
      (p) => p.role === "undercover" || p.role === "mrwhite"
    );
    const aliveCitizens = alivePlayers.filter((p) => p.role === "citizen");

    // Victoire des civils : plus aucun infiltré/Mr. White en vie
    if (aliveUndercovers.length === 0) {
      return "citizens";
    }

    // Victoire des infiltrés : ils sont en nombre >= aux civils
    if (aliveUndercovers.length >= aliveCitizens.length) {
      return "undercovers";
    }

    return null;
  }

  /**
   * Attribue les points de fin de partie
   * @param {string} winner - 'citizens' ou 'undercovers'
   * @private
   */
  _applyEndGamePoints(winner) {
    this.players.forEach((p) => {
      if (winner === "citizens" && p.role === "citizen" && p.isAlive) {
        p.points += 100; // Bonus de survie pour les civils
      } else if (
        winner === "undercovers" &&
        (p.role === "undercover" || p.role === "mrwhite") &&
        p.isAlive
      ) {
        p.points += 150; // Bonus pour les infiltrés gagnants
      }
    });
  }

  // ─────────────────────────────────────────────
  // GESTION DES TOURS
  // ─────────────────────────────────────────────

  /**
   * Passe au tour suivant : réinitialise les indices et votes
   * @returns {{ success: boolean, error?: string }}
   */
  nextRound() {
    if (this.gameState !== GamePhase.VOTE_RESULT) {
      return { success: false, error: "Impossible de passer au tour suivant maintenant." };
    }

    this.currentRound++;
    this.clues = [];
    this.votes = {};
    this.currentTurnIndex = 0;

    // Recalculer l'ordre de passage avec uniquement les joueurs vivants
    this.turnOrder = shuffleArray(
      this.players.filter((p) => p.isAlive).map((p) => p.id)
    );

    this.gameState = GamePhase.CLUE;

    return { success: true };
  }

  /**
   * Réinitialise la partie pour rejouer avec les mêmes joueurs
   * @returns {{ success: boolean }}
   */
  resetGame() {
    this.gameState = GamePhase.LOBBY;
    this.currentRound = 0;
    this.currentTurnIndex = 0;
    this.turnOrder = [];
    this.clues = [];
    this.votes = {};
    this.eliminatedPlayers = [];
    this.wordPair = null;
    this.winner = null;

    // Réinitialiser l'état de chaque joueur
    this.players.forEach((p) => {
      p.role = null;
      p.word = null;
      p.isAlive = true;
      p.points = 0;
      p.clues = [];
    });

    return { success: true };
  }

  // ─────────────────────────────────────────────
  // ÉTAT DU JEU (pour envoi aux clients)
  // ─────────────────────────────────────────────

  /**
   * Retourne l'état public de la salle (sans informations secrètes)
   * Peut être envoyé à tous les joueurs sans risque
   * @returns {object}
   */
  getPublicState() {
    return {
      id: this.id,
      host: this.host,
      gameState: this.gameState,
      currentRound: this.currentRound,
      currentTurnIndex: this.currentTurnIndex,
      currentPlayerId: this.turnOrder[this.currentTurnIndex] || null,
      turnOrder: this.turnOrder,
      settings: { ...this.settings },
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        isAlive: p.isAlive,
        points: p.points,
        // Le rôle n'est visible que si le joueur est éliminé ou que la partie est terminée
        role:
          !p.isAlive || this.gameState === GamePhase.GAME_OVER
            ? p.role
            : null,
        clues: p.clues,
      })),
      clues: this.clues,
      eliminatedPlayers: this.eliminatedPlayers,
      winner: this.winner,
      // Révéler les mots à la fin de la partie
      wordPair: this.gameState === GamePhase.GAME_OVER ? this.wordPair : null,
      timerDuration: this.settings.timerDuration,
    };
  }

  /**
   * Retourne l'état personnalisé pour un joueur spécifique
   * Inclut son rôle et son mot (informations secrètes)
   * @param {string} playerId - ID du joueur
   * @returns {object|null}
   */
  getPlayerState(playerId) {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return null;

    return {
      ...this.getPublicState(),
      myRole: player.role,
      myWord: player.word,
      myId: player.id,
    };
  }

  // ─────────────────────────────────────────────
  // UTILITAIRES PRIVÉS
  // ─────────────────────────────────────────────

  /**
   * Récupère un joueur vivant par son ID
   * @param {string} playerId
   * @returns {object|null}
   * @private
   */
  _getAlivePlayer(playerId) {
    return this.players.find((p) => p.id === playerId && p.isAlive) || null;
  }

  /**
   * Vérifie si tous les joueurs vivants ont donné un indice ce tour
   * @returns {boolean}
   * @private
   */
  _allAlivePlayersGaveClue() {
    const aliveIds = new Set(
      this.players.filter((p) => p.isAlive).map((p) => p.id)
    );
    const cluePlayerIds = new Set(
      this.clues
        .filter((c) => c.round === this.currentRound)
        .map((c) => c.playerId)
    );
    for (const id of aliveIds) {
      if (!cluePlayerIds.has(id)) return false;
    }
    return true;
  }

  /**
   * Vérifie si tous les joueurs vivants ont voté
   * @returns {boolean}
   * @private
   */
  _allAlivePlayersVoted() {
    const alivePlayers = this.players.filter((p) => p.isAlive);
    return alivePlayers.every((p) => this.votes[p.id] !== undefined);
  }

  /**
   * Ajoute un message au chat de la salle
   * @param {string} playerId - ID de l'expéditeur
   * @param {string} message - Contenu du message
   * @returns {{ success: boolean, chatMessage?: object }}
   */
  addChatMessage(playerId, message) {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) {
      return { success: false, error: "Joueur introuvable." };
    }

    const chatMessage = {
      id: uuidv4(),
      playerId,
      playerName: player.name,
      message: message?.trim(),
      timestamp: Date.now(),
    };

    this.chatMessages.push(chatMessage);

    // Limiter l'historique du chat à 200 messages
    if (this.chatMessages.length > 200) {
      this.chatMessages = this.chatMessages.slice(-200);
    }

    return { success: true, chatMessage };
  }
}
