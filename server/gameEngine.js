// server/gameEngine.js
import {
  REGIONS,
  REGION_MAP,
  PLAYER_COLORS,
  pickRandomBaseTriplet,
  getFreeRegions,
  getAttackableRegions
} from '../shared/mapData.js';
import {
  getBotReactionDelayMs,
  decideBotMcqAnswer,
  decideBotRapidAnswer,
  chooseBotFreeRegion,
  chooseBotAttackTarget
} from './botController.js';

export const PHASES = {
  AUTO_BASES: 'AUTO_BASES',
  FREE_RAPID: 'FREE_RAPID',
  FREE_RAPID_RESULT: 'FREE_RAPID_RESULT',
  FREE_PICK: 'FREE_PICK',
  WAR_TURN_PICK: 'WAR_TURN_PICK',
  WAR_BATTLE_MCQ: 'WAR_BATTLE_MCQ',
  WAR_BATTLE_MCQ_REVEAL: 'WAR_BATTLE_MCQ_REVEAL',
  WAR_BATTLE_TIEBREAK: 'WAR_BATTLE_TIEBREAK',
  WAR_RESOLVE: 'WAR_RESOLVE',
  FINAL_TIEBREAK: 'FINAL_TIEBREAK',
  FINAL_TIEBREAK_RESULT: 'FINAL_TIEBREAK_RESULT',
  MATCH_END: 'MATCH_END'
};

// Ritm mai calm pentru a vedea clar toate răspunsurile și mișcările pe hartă
const PICK_TIMEOUT_SEC = 15;
const AUTO_BASES_DELAY_MS = 4500;
const RESULT_PAUSE_MS = 6000;
const MCQ_TIE_REVEAL_MS = 4500;
const RESOLVE_PAUSE_MS = 6200;
const ELIMINATION_PAUSE_MS = 7200;
const DISCONNECTED_GRACE_MS = 5000;

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class GameEngine {
  constructor({ players, pack, settings, onStateChange, onMatchEnd }) {
    this.settings = {
      mcqTimeSec: Number(settings?.mcqTimeSec) || 12,
      rapidTimeSec: Number(settings?.rapidTimeSec) || 10,
      warRounds: Number(settings?.warRounds) || 4
    };

    this.packName = pack.name;
    this.mcqSource = [...pack.mcq];
    this.rapidSource = [...pack.rapid];
    this.mcqQueue = shuffleArray(this.mcqSource);
    this.rapidQueue = shuffleArray(this.rapidSource);
    this.mcqCursor = 0;
    this.rapidCursor = 0;
    this.lastMcqId = null;
    this.lastRapidId = null;

    this.onStateChange = onStateChange;
    this.onMatchEnd = onMatchEnd;

    this.players = players.map((p, idx) => ({
      id: p.id,
      nickname: p.nickname,
      isBot: Boolean(p.isBot),
      connected: p.isBot ? true : Boolean(p.connected),
      colorIndex: idx,
      color: PLAYER_COLORS[idx],
      score: 0,
      baseRegionId: null,
      eliminated: false,
      tiebreakOrder: 0,
      stats: {
        mcqAnswered: 0,
        mcqCorrect: 0,
        rapidAnswered: 0,
        rapidTotalError: 0,
        totalResponseMs: 0,
        responsesCount: 0,
        battlesWon: 0,
        territoriesConquered: 0
      }
    }));

    this.board = {};
    for (const region of REGIONS) {
      this.board[region.id] = {
        id: region.id,
        ownerId: null,
        points: 0,
        defenseBonus: 0,
        isBase: false,
        wasBase: false,
        towers: 0
      };
    }

    this.phase = PHASES.AUTO_BASES;
    this.phaseEndsAt = null;
    this.phaseDurationMs = null;
    this.stageNumber = 1;
    this.stageLabel = 'Etapa I · Baze inițiale';
    this.bannerText = 'Se atribuie cele 3 capitale strategice...';

    this.expansionRound = 0;
    this.pickQueue = [];

    this.warRound = 0;
    this.warTurnGlobal = 0;
    this.warMaxTurns = this.settings.warRounds * 3;
    this.warTurnQueue = [];
    this.activePlayerId = null;
    this.battle = null;

    this.currentQuestion = null;
    this.questionStartedAt = null;
    this.questionParticipants = [];
    this.submissions = new Map();

    this.lastResolution = null;
    this.eventLog = [];
    this.rankings = null;

    this.phaseTimer = null;
    this.botTimers = [];
    this.destroyed = false;
  }

  start() {
    this.assignInitialBases();
  }

  destroy() {
    this.destroyed = true;
    this.clearAllTimers();
  }

  clearAllTimers() {
    if (this.phaseTimer) {
      clearTimeout(this.phaseTimer);
      this.phaseTimer = null;
    }
    for (const t of this.botTimers) {
      clearTimeout(t);
    }
    this.botTimers = [];
  }

  schedulePhaseTimeout(delayMs, callback) {
    if (this.phaseTimer) {
      clearTimeout(this.phaseTimer);
    }
    this.phaseDurationMs = delayMs;
    this.phaseEndsAt = Date.now() + delayMs;
    this.phaseTimer = setTimeout(() => {
      if (this.destroyed) return;
      this.phaseTimer = null;
      callback();
    }, delayMs);
  }

  addLog(text, type = 'info') {
    this.eventLog.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text,
      type,
      timestamp: Date.now()
    });
    if (this.eventLog.length > 30) {
      this.eventLog.length = 30;
    }
  }

  getPlayer(playerId) {
    return this.players.find((p) => p.id === playerId) || null;
  }

  setPlayerConnection(playerId, connected) {
    const player = this.getPlayer(playerId);
    if (player && !player.isBot) {
      player.connected = connected;
      this.emitState();
    }
  }

  recalculateScores() {
    for (const p of this.players) {
      p.score = 0;
    }
    for (const regionId of Object.keys(this.board)) {
      const cell = this.board[regionId];
      if (!cell.ownerId) continue;
      const owner = this.getPlayer(cell.ownerId);
      if (owner) {
        owner.score += cell.points + cell.defenseBonus;
      }
    }
  }

  getNextMcqQuestion() {
    if (this.mcqCursor >= this.mcqQueue.length) {
      this.mcqQueue = shuffleArray(this.mcqSource);
      if (this.mcqQueue.length > 1 && this.mcqQueue[0].id === this.lastMcqId) {
        [this.mcqQueue[0], this.mcqQueue[1]] = [this.mcqQueue[1], this.mcqQueue[0]];
      }
      this.mcqCursor = 0;
    }
    const q = this.mcqQueue[this.mcqCursor++];
    this.lastMcqId = q.id;
    return q;
  }

  getNextRapidQuestion() {
    if (this.rapidCursor >= this.rapidQueue.length) {
      this.rapidQueue = shuffleArray(this.rapidSource);
      if (this.rapidQueue.length > 1 && this.rapidQueue[0].id === this.lastRapidId) {
        [this.rapidQueue[0], this.rapidQueue[1]] = [this.rapidQueue[1], this.rapidQueue[0]];
      }
      this.rapidCursor = 0;
    }
    const q = this.rapidQueue[this.rapidCursor++];
    this.lastRapidId = q.id;
    return q;
  }

  emitState() {
    if (this.destroyed) return;
    this.recalculateScores();
    this.onStateChange?.();
  }

  // =========================================================================
  // ETAPA I — Atribuire automată a celor 3 baze neadiacente
  // =========================================================================
  assignInitialBases() {
    this.clearAllTimers();
    const triplet = pickRandomBaseTriplet();

    this.players.forEach((player, idx) => {
      const regionId = triplet[idx];
      player.baseRegionId = regionId;
      this.board[regionId] = {
        id: regionId,
        ownerId: player.id,
        points: 1000,
        defenseBonus: 0,
        isBase: true,
        wasBase: true,
        towers: 3
      };
      this.addLog(`${player.nickname} primește capitala în ${REGION_MAP[regionId].name} (1.000 pct).`, 'base');
    });

    this.phase = PHASES.AUTO_BASES;
    this.stageNumber = 1;
    this.stageLabel = 'Etapa I · Capitale inițiale';
    this.bannerText = 'Cele 3 capitale au fost amplasate pe hartă! Pregătește-te pentru Extindere...';
    this.lastResolution = null;

    this.schedulePhaseTimeout(AUTO_BASES_DELAY_MS, () => {
      this.startExpansionRapidRound();
    });
    this.emitState();
  }

  // =========================================================================
  // ETAPA II — Extindere pe teritoriile libere (Întrebări Rapide)
  // =========================================================================
  startExpansionRapidRound() {
    this.clearAllTimers();
    const freeIds = getFreeRegions(this.board);
    if (freeIds.length === 0) {
      this.startWarPhase();
      return;
    }

    this.expansionRound += 1;
    const question = this.getNextRapidQuestion();

    this.phase = PHASES.FREE_RAPID;
    this.stageNumber = 2;
    this.stageLabel = `Etapa II · Extindere (Runda ${this.expansionRound})`;
    this.bannerText = `Estimează cât mai aproape! Locul 1 alege 2 teritorii, locul 2 alege 1 teritoriu.`;
    this.lastResolution = null;
    this.activePlayerId = null;

    this.currentQuestion = { ...question, type: 'RAPID' };
    this.questionStartedAt = Date.now();
    this.questionParticipants = this.players.map((p) => p.id);
    this.submissions = new Map();

    const timeoutMs = this.settings.rapidTimeSec * 1000;
    this.schedulePhaseTimeout(timeoutMs, () => {
      this.resolveExpansionRapid();
    });

    this.scheduleBotAnswers('RAPID', this.questionParticipants, this.settings.rapidTimeSec);
    this.emitState();
  }

  resolveExpansionRapid() {
    this.clearAllTimers();
    const correct = this.currentQuestion.answer;
    const ranked = this.rankRapidSubmissions(this.questionParticipants, correct);

    for (const entry of ranked) {
      if (entry.answered) {
        const player = this.getPlayer(entry.playerId);
        if (player) {
          player.stats.rapidAnswered += 1;
          player.stats.rapidTotalError += entry.absError;
          player.stats.totalResponseMs += entry.responseTimeMs;
          player.stats.responsesCount += 1;
        }
      }
    }

    const freeCount = getFreeRegions(this.board).length;
    const firstPicks = Math.min(2, freeCount);
    const secondPicks = Math.min(1, Math.max(0, freeCount - firstPicks));

    this.pickQueue = [];
    if (firstPicks > 0 && ranked[0]) {
      this.pickQueue.push({ playerId: ranked[0].playerId, remaining: firstPicks });
    }
    if (secondPicks > 0 && ranked[1]) {
      this.pickQueue.push({ playerId: ranked[1].playerId, remaining: secondPicks });
    }

    const winnerName = this.getPlayer(ranked[0]?.playerId)?.nickname || '';
    const secondName = this.getPlayer(ranked[1]?.playerId)?.nickname || '';

    this.addLog(
      `Extindere #${this.expansionRound}: ${winnerName} câștigă (2 alegeri), ${secondName} locul 2 (1 alegere). Răspuns: ${correct}.`,
      'rapid'
    );

    this.phase = PHASES.FREE_RAPID_RESULT;
    this.bannerText = `${winnerName} a fost cel mai aproape! Răspuns corect: ${correct}`;
    this.lastResolution = {
      type: 'FREE_RAPID',
      prompt: this.currentQuestion.prompt,
      correctAnswer: correct,
      ranked: ranked.map((r, idx) => ({
        ...r,
        nickname: this.getPlayer(r.playerId)?.nickname || '',
        colorIndex: this.getPlayer(r.playerId)?.colorIndex ?? 0,
        picksAwarded: idx === 0 ? firstPicks : idx === 1 ? secondPicks : 0
      }))
    };

    this.currentQuestion = null;

    this.schedulePhaseTimeout(RESULT_PAUSE_MS, () => {
      this.advanceExpansionPick();
    });
    this.emitState();
  }

  advanceExpansionPick() {
    this.clearAllTimers();
    const freeIds = getFreeRegions(this.board);
    if (freeIds.length === 0) {
      this.startWarPhase();
      return;
    }

    while (this.pickQueue.length > 0 && this.pickQueue[0].remaining <= 0) {
      this.pickQueue.shift();
    }

    if (this.pickQueue.length === 0) {
      this.startExpansionRapidRound();
      return;
    }

    const currentPick = this.pickQueue[0];
    const activePlayer = this.getPlayer(currentPick.playerId);
    this.activePlayerId = currentPick.playerId;
    this.phase = PHASES.FREE_PICK;
    this.lastResolution = null;

    const suffix = currentPick.remaining === 1 ? '1 teritoriu liber' : `${currentPick.remaining} teritorii libere`;
    this.bannerText = `${activePlayer.nickname} alege ${suffix} (+200 pct fiecare).`;

    if (activePlayer.isBot) {
      const delay = 1800 + Math.floor(Math.random() * 1100);
      this.schedulePhaseTimeout(PICK_TIMEOUT_SEC * 1000, () => this.autoPickFreeRegion());
      const t = setTimeout(() => {
        if (this.destroyed || this.phase !== PHASES.FREE_PICK) return;
        const chosenId = chooseBotFreeRegion(this.board, activePlayer.id, getFreeRegions(this.board));
        if (chosenId) this.handleSelectRegion(activePlayer.id, chosenId);
      }, delay);
      this.botTimers.push(t);
    } else {
      const timeoutMs = activePlayer.connected ? PICK_TIMEOUT_SEC * 1000 : DISCONNECTED_GRACE_MS;
      this.schedulePhaseTimeout(timeoutMs, () => {
        this.autoPickFreeRegion();
      });
    }

    this.emitState();
  }

  autoPickFreeRegion() {
    const freeIds = getFreeRegions(this.board);
    if (!freeIds.length || !this.activePlayerId) {
      this.advanceExpansionPick();
      return;
    }
    const randomId = freeIds[Math.floor(Math.random() * freeIds.length)];
    this.handleSelectRegion(this.activePlayerId, randomId, true);
  }

  // =========================================================================
  // ETAPA III — Faza de Război (4 runde × 3 jucători = max 12 ture)
  // =========================================================================
  startWarPhase() {
    this.clearAllTimers();
    this.warRound = 0;
    this.warTurnGlobal = 0;
    this.warTurnQueue = [];
    this.battle = null;
    this.stageNumber = 3;

    this.addLog('Toate cele 15 regiuni au fost ocupate! Începe Faza de Război!', 'war');
    this.advanceWarTurn();
  }

  advanceWarTurn() {
    this.clearAllTimers();
    this.battle = null;
    this.lastResolution = null;
    this.currentQuestion = null;

    const alivePlayers = this.players.filter((p) => !p.eliminated);
    if (alivePlayers.length <= 1) {
      this.finishMatch();
      return;
    }

    while (this.warTurnQueue.length === 0) {
      if (this.warRound >= this.settings.warRounds) {
        this.checkFinalTiebreakOrEnd();
        return;
      }
      this.warRound += 1;
      this.warTurnQueue = shuffleArray(alivePlayers.map((p) => p.id));
    }

    const nextPlayerId = this.warTurnQueue.shift();
    const nextPlayer = this.getPlayer(nextPlayerId);

    if (!nextPlayer || nextPlayer.eliminated) {
      this.advanceWarTurn();
      return;
    }

    const attackableIds = getAttackableRegions(this.board, nextPlayer.id);
    if (attackableIds.length === 0) {
      this.advanceWarTurn();
      return;
    }

    this.warTurnGlobal += 1;
    this.activePlayerId = nextPlayer.id;
    this.phase = PHASES.WAR_TURN_PICK;
    this.stageLabel = `Etapa III · Război · Runda ${this.warRound}/${this.settings.warRounds}`;
    this.bannerText = `${nextPlayer.nickname} alege un teritoriu inamic adiacent pentru atac!`;

    if (nextPlayer.isBot) {
      const delay = 2000 + Math.floor(Math.random() * 1200);
      this.schedulePhaseTimeout(PICK_TIMEOUT_SEC * 1000, () => this.autoPickAttackTarget());
      const t = setTimeout(() => {
        if (this.destroyed || this.phase !== PHASES.WAR_TURN_PICK) return;
        const chosen = chooseBotAttackTarget(this.board, this.players, nextPlayer.id, attackableIds);
        if (chosen) this.handleSelectRegion(nextPlayer.id, chosen);
      }, delay);
      this.botTimers.push(t);
    } else {
      const timeoutMs = nextPlayer.connected ? PICK_TIMEOUT_SEC * 1000 : DISCONNECTED_GRACE_MS;
      this.schedulePhaseTimeout(timeoutMs, () => {
        this.autoPickAttackTarget();
      });
    }

    this.emitState();
  }

  autoPickAttackTarget() {
    if (!this.activePlayerId) return;
    const attackableIds = getAttackableRegions(this.board, this.activePlayerId);
    if (!attackableIds.length) {
      this.advanceWarTurn();
      return;
    }
    const randomId = attackableIds[Math.floor(Math.random() * attackableIds.length)];
    this.handleSelectRegion(this.activePlayerId, randomId, true);
  }

  startBattleMcq(attackerId, defenderId, targetRegionId, siegeRound = 1) {
    this.clearAllTimers();
    const targetCell = this.board[targetRegionId];
    const isSiege = Boolean(targetCell?.isBase);
    const attacker = this.getPlayer(attackerId);
    const defender = this.getPlayer(defenderId);
    const regionName = REGION_MAP[targetRegionId].name;

    this.battle = {
      attackerId,
      defenderId,
      targetRegionId,
      isSiege,
      siegeRound,
      towersBefore: targetCell.towers
    };

    const question = this.getNextMcqQuestion();
    this.phase = PHASES.WAR_BATTLE_MCQ;
    this.lastResolution = null;
    this.currentQuestion = { ...question, type: 'MCQ' };
    this.questionStartedAt = Date.now();
    this.questionParticipants = [attackerId, defenderId];
    this.submissions = new Map();

    if (isSiege) {
      const towerNumber = 4 - targetCell.towers;
      this.bannerText = `ASEDIU CASTEL (${regionName}) · Turnul ${towerNumber}/3: ${attacker.nickname} vs ${defender.nickname}`;
    } else {
      this.bannerText = `DUEL pentru ${regionName}: ${attacker.nickname} atacă pe ${defender.nickname}`;
    }

    const timeoutMs = this.settings.mcqTimeSec * 1000;
    this.schedulePhaseTimeout(timeoutMs, () => {
      this.resolveBattleMcq();
    });

    this.scheduleBotAnswers('MCQ', this.questionParticipants, this.settings.mcqTimeSec);
    this.emitState();
  }

  resolveBattleMcq() {
    this.clearAllTimers();
    const { attackerId, defenderId, targetRegionId, isSiege } = this.battle;
    const correctIndex = this.currentQuestion.correctIndex;

    const attSub = this.submissions.get(attackerId) || null;
    const defSub = this.submissions.get(defenderId) || null;

    const attCorrect = attSub !== null && attSub.value === correctIndex;
    const defCorrect = defSub !== null && defSub.value === correctIndex;

    const attacker = this.getPlayer(attackerId);
    const defender = this.getPlayer(defenderId);

    attacker.stats.mcqAnswered += 1;
    if (attCorrect) attacker.stats.mcqCorrect += 1;
    if (attSub) {
      attacker.stats.totalResponseMs += attSub.responseTimeMs;
      attacker.stats.responsesCount += 1;
    }

    defender.stats.mcqAnswered += 1;
    if (defCorrect) defender.stats.mcqCorrect += 1;
    if (defSub) {
      defender.stats.totalResponseMs += defSub.responseTimeMs;
      defender.stats.responsesCount += 1;
    }

    const mcqSummary = {
      prompt: this.currentQuestion.prompt,
      options: this.currentQuestion.options,
      correctIndex,
      attackerChoice: attSub ? attSub.value : null,
      defenderChoice: defSub ? defSub.value : null,
      attackerTimeMs: attSub ? attSub.responseTimeMs : null,
      defenderTimeMs: defSub ? defSub.responseTimeMs : null,
      attackerCorrect: attCorrect,
      defenderCorrect: defCorrect
    };

    if (attCorrect && defCorrect) {
      // Pauză clară pentru a vedea că ambii au răspuns corect înainte de departajarea rapidă
      this.battle.mcqSummary = mcqSummary;
      this.currentQuestion = null;
      this.phase = PHASES.WAR_BATTLE_MCQ_REVEAL;
      this.bannerText = `Egalitate pe Grilă! Ambii au răspuns corect — urmează departajarea rapidă!`;
      this.lastResolution = {
        type: 'WAR_MCQ_TIE',
        attackerId,
        defenderId,
        attackerName: attacker.nickname,
        defenderName: defender.nickname,
        attackerColorIndex: attacker.colorIndex,
        defenderColorIndex: defender.colorIndex,
        targetRegionId,
        targetRegionName: REGION_MAP[targetRegionId].name,
        isSiege,
        headline: 'Ambii jucători au răspuns CORECT! Urmează Departajarea Rapidă...',
        mcqSummary
      };

      this.schedulePhaseTimeout(MCQ_TIE_REVEAL_MS, () => {
        this.startBattleTiebreak();
      });
      this.emitState();
      return;
    }

    if (attCorrect && !defCorrect) {
      this.applyBattleOutcome('ATTACKER', {
        viaTiebreak: false,
        defenseBonusAwarded: false,
        mcqSummary
      });
      return;
    }

    const defenseBonusAwarded = defCorrect && !attCorrect;
    this.applyBattleOutcome('DEFENDER', {
      viaTiebreak: false,
      defenseBonusAwarded,
      mcqSummary
    });
  }

  startBattleTiebreak() {
    this.clearAllTimers();
    const { attackerId, defenderId, targetRegionId } = this.battle;
    const attacker = this.getPlayer(attackerId);
    const defender = this.getPlayer(defenderId);
    const regionName = REGION_MAP[targetRegionId].name;

    const question = this.getNextRapidQuestion();
    this.phase = PHASES.WAR_BATTLE_TIEBREAK;
    this.lastResolution = null;
    this.bannerText = `DEPARTAJARE RAPIDĂ pentru ${regionName}: ${attacker.nickname} vs ${defender.nickname}!`;
    this.currentQuestion = { ...question, type: 'RAPID' };
    this.questionStartedAt = Date.now();
    this.questionParticipants = [attackerId, defenderId];
    this.submissions = new Map();

    const timeoutMs = this.settings.rapidTimeSec * 1000;
    this.schedulePhaseTimeout(timeoutMs, () => {
      this.resolveBattleTiebreak();
    });

    this.scheduleBotAnswers('RAPID', this.questionParticipants, this.settings.rapidTimeSec);
    this.emitState();
  }

  resolveBattleTiebreak() {
    this.clearAllTimers();
    const { attackerId, defenderId } = this.battle;
    const correct = this.currentQuestion.answer;
    const ranked = this.rankRapidSubmissions([attackerId, defenderId], correct);

    for (const entry of ranked) {
      if (entry.answered) {
        const player = this.getPlayer(entry.playerId);
        if (player) {
          player.stats.rapidAnswered += 1;
          player.stats.rapidTotalError += entry.absError;
          player.stats.totalResponseMs += entry.responseTimeMs;
          player.stats.responsesCount += 1;
        }
      }
    }

    const winnerRole =
      !ranked[0].answered
        ? 'DEFENDER'
        : ranked[0].playerId === attackerId
          ? 'ATTACKER'
          : 'DEFENDER';

    const tiebreakSummary = {
      prompt: this.currentQuestion.prompt,
      correctAnswer: correct,
      ranked: ranked.map((r) => ({
        ...r,
        nickname: this.getPlayer(r.playerId)?.nickname || '',
        colorIndex: this.getPlayer(r.playerId)?.colorIndex ?? 0
      }))
    };

    this.applyBattleOutcome(winnerRole, {
      viaTiebreak: true,
      defenseBonusAwarded: false,
      mcqSummary: this.battle.mcqSummary,
      tiebreakSummary
    });
  }

  applyBattleOutcome(winnerRole, details) {
    this.clearAllTimers();
    const { attackerId, defenderId, targetRegionId, isSiege } = this.battle;
    const attacker = this.getPlayer(attackerId);
    const defender = this.getPlayer(defenderId);
    const cell = this.board[targetRegionId];
    const regionName = REGION_MAP[targetRegionId].name;

    this.currentQuestion = null;
    this.phase = PHASES.WAR_RESOLVE;

    let continueSiege = false;
    let eliminatedDefender = false;
    let headline = '';

    if (winnerRole === 'ATTACKER') {
      attacker.stats.battlesWon += 1;

      if (isSiege) {
        cell.towers = Math.max(0, cell.towers - 1);

        if (cell.towers > 0) {
          continueSiege = true;
          headline = `${attacker.nickname} doboară un turn în ${regionName}! Mai rămân ${cell.towers} ${cell.towers === 1 ? 'turn' : 'turnuri'}.`;
          this.addLog(headline, 'siege');
        } else {
          eliminatedDefender = true;
          defender.eliminated = true;

          let seizedTerritories = 0;
          for (const rId of Object.keys(this.board)) {
            const c = this.board[rId];
            if (c.ownerId === defenderId) {
              c.ownerId = attackerId;
              c.points = c.points + c.defenseBonus;
              c.defenseBonus = 0;
              if (c.isBase) {
                c.isBase = false;
                c.towers = 0;
              }
              seizedTerritories += 1;
            }
          }

          attacker.stats.territoriesConquered += seizedTerritories;
          headline = `CASTEL CUCERIT! ${attacker.nickname} îl elimină pe ${defender.nickname} și preia toate cele ${seizedTerritories} teritorii!`;
          this.addLog(headline, 'elimination');
        }
      } else {
        cell.ownerId = attackerId;
        cell.points = 400;
        cell.defenseBonus = 0;
        attacker.stats.territoriesConquered += 1;
        headline = `${attacker.nickname} cucerește ${regionName} (+400 pct)!`;
        this.addLog(headline, 'conquer');
      }
    } else {
      defender.stats.battlesWon += 1;
      if (details.defenseBonusAwarded) {
        cell.defenseBonus += 100;
        headline = `${defender.nickname} apără ${regionName} impecabil (+100 pct bonus)!`;
      } else {
        headline = `${defender.nickname} rezistă și păstrează ${regionName}.`;
      }
      this.addLog(headline, 'defend');
    }

    this.bannerText = headline;
    this.lastResolution = {
      type: 'WAR_BATTLE',
      winnerRole,
      winnerId: winnerRole === 'ATTACKER' ? attackerId : defenderId,
      attackerId,
      defenderId,
      attackerName: attacker.nickname,
      defenderName: defender.nickname,
      attackerColorIndex: attacker.colorIndex,
      defenderColorIndex: defender.colorIndex,
      targetRegionId,
      targetRegionName: regionName,
      isSiege,
      towersRemaining: cell.towers,
      continueSiege,
      eliminatedDefender,
      defenseBonusAwarded: details.defenseBonusAwarded,
      viaTiebreak: details.viaTiebreak,
      headline,
      mcqSummary: details.mcqSummary || null,
      tiebreakSummary: details.tiebreakSummary || null
    };

    const pauseMs = eliminatedDefender ? ELIMINATION_PAUSE_MS : RESOLVE_PAUSE_MS;

    this.schedulePhaseTimeout(pauseMs, () => {
      if (continueSiege) {
        this.startBattleMcq(attackerId, defenderId, targetRegionId, (this.battle?.siegeRound || 1) + 1);
      } else {
        const alive = this.players.filter((p) => !p.eliminated);
        if (alive.length <= 1) {
          this.finishMatch();
        } else {
          this.advanceWarTurn();
        }
      }
    });

    this.emitState();
  }

  // =========================================================================
  // DEPARTAJARE FINALĂ & FINAL DE MECI
  // =========================================================================
  checkFinalTiebreakOrEnd() {
    this.recalculateScores();

    const alive = this.players.filter((p) => !p.eliminated);
    const byScore = new Map();
    for (const p of alive) {
      if (!byScore.has(p.score)) byScore.set(p.score, []);
      byScore.get(p.score).push(p);
    }

    const tiedGroups = Array.from(byScore.entries())
      .filter(([, group]) => group.length > 1)
      .sort((a, b) => b[0] - a[0]);

    if (tiedGroups.length === 0) {
      this.finishMatch();
      return;
    }

    const [tiedScore, tiedPlayers] = tiedGroups[0];
    this.startFinalTiebreak(tiedPlayers.map((p) => p.id), tiedScore);
  }

  startFinalTiebreak(participantIds, tiedScore) {
    this.clearAllTimers();
    const names = participantIds.map((id) => this.getPlayer(id)?.nickname).join(' vs ');
    const question = this.getNextRapidQuestion();

    this.phase = PHASES.FINAL_TIEBREAK;
    this.stageLabel = 'Departajare Finală';
    this.bannerText = `EGALITATE la ${tiedScore} pct! Întrebare Rapidă decisivă: ${names}`;
    this.lastResolution = null;
    this.activePlayerId = null;

    this.currentQuestion = { ...question, type: 'RAPID' };
    this.questionStartedAt = Date.now();
    this.questionParticipants = participantIds;
    this.submissions = new Map();

    this.addLog(`Egalitate la ${tiedScore} pct între ${names} — începe departajarea finală!`, 'rapid');

    const timeoutMs = this.settings.rapidTimeSec * 1000;
    this.schedulePhaseTimeout(timeoutMs, () => {
      this.resolveFinalTiebreak();
    });

    this.scheduleBotAnswers('RAPID', participantIds, this.settings.rapidTimeSec);
    this.emitState();
  }

  resolveFinalTiebreak() {
    this.clearAllTimers();
    const correct = this.currentQuestion.answer;
    const ranked = this.rankRapidSubmissions(this.questionParticipants, correct);

    ranked.forEach((entry, idx) => {
      const player = this.getPlayer(entry.playerId);
      if (player) {
        player.tiebreakOrder = ranked.length - idx;
        if (entry.answered) {
          player.stats.rapidAnswered += 1;
          player.stats.rapidTotalError += entry.absError;
          player.stats.totalResponseMs += entry.responseTimeMs;
          player.stats.responsesCount += 1;
        }
      }
    });

    const winner = this.getPlayer(ranked[0].playerId);
    this.phase = PHASES.FINAL_TIEBREAK_RESULT;
    this.bannerText = `${winner.nickname} câștigă departajarea finală! Răspuns corect: ${correct}`;
    this.lastResolution = {
      type: 'FINAL_TIEBREAK',
      prompt: this.currentQuestion.prompt,
      correctAnswer: correct,
      ranked: ranked.map((r) => ({
        ...r,
        nickname: this.getPlayer(r.playerId)?.nickname || '',
        colorIndex: this.getPlayer(r.playerId)?.colorIndex ?? 0
      }))
    };

    this.currentQuestion = null;

    this.schedulePhaseTimeout(RESULT_PAUSE_MS, () => {
      this.finishMatch();
    });
    this.emitState();
  }

  finishMatch() {
    this.clearAllTimers();
    this.recalculateScores();

    const sorted = [...this.players].sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (b.score !== a.score) return b.score - a.score;
      if (b.tiebreakOrder !== a.tiebreakOrder) return b.tiebreakOrder - a.tiebreakOrder;
      return b.stats.mcqCorrect - a.stats.mcqCorrect;
    });

    this.rankings = sorted.map((p, idx) => {
      const territoriesCount = Object.values(this.board).filter((c) => c.ownerId === p.id).length;
      const mcqAccuracy =
        p.stats.mcqAnswered > 0
          ? Math.round((p.stats.mcqCorrect / p.stats.mcqAnswered) * 100)
          : 0;
      const avgResponseSec =
        p.stats.responsesCount > 0
          ? Number((p.stats.totalResponseMs / p.stats.responsesCount / 1000).toFixed(2))
          : 0;

      return {
        placement: idx + 1,
        playerId: p.id,
        nickname: p.nickname,
        isBot: p.isBot,
        colorIndex: p.colorIndex,
        score: p.score,
        eliminated: p.eliminated,
        territoriesCount,
        mcqAnswered: p.stats.mcqAnswered,
        mcqCorrect: p.stats.mcqCorrect,
        mcqAccuracy,
        rapidAnswered: p.stats.rapidAnswered,
        avgResponseSec,
        battlesWon: p.stats.battlesWon,
        territoriesConquered: p.stats.territoriesConquered
      };
    });

    this.phase = PHASES.MATCH_END;
    this.phaseEndsAt = null;
    this.phaseDurationMs = null;
    this.stageLabel = 'Meci încheiat';
    this.bannerText = `Victorie pentru ${this.rankings[0].nickname} cu ${this.rankings[0].score} puncte!`;
    this.activePlayerId = null;
    this.currentQuestion = null;
    this.lastResolution = null;

    this.addLog(`Meci încheiat! Câștigător: ${this.rankings[0].nickname} (${this.rankings[0].score} pct).`, 'victory');
    this.emitState();
    this.onMatchEnd?.(this.rankings);
  }

  // =========================================================================
  // ACȚIUNI JUCĂTORI (VALIDATE STRICT PE SERVER)
  // =========================================================================
  handleSelectRegion(playerId, regionId, isAuto = false) {
    if (!REGION_MAP[regionId]) {
      return { ok: false, error: 'Regiune invalidă.' };
    }

    if (this.phase === PHASES.FREE_PICK) {
      if (this.activePlayerId !== playerId) {
        return { ok: false, error: 'Nu este rândul tău să alegi.' };
      }
      const cell = this.board[regionId];
      if (cell.ownerId) {
        return { ok: false, error: 'Teritoriul este deja ocupat.' };
      }

      cell.ownerId = playerId;
      cell.points = 200;
      cell.defenseBonus = 0;

      const player = this.getPlayer(playerId);
      player.stats.territoriesConquered += 1;

      if (this.pickQueue.length > 0 && this.pickQueue[0].playerId === playerId) {
        this.pickQueue[0].remaining -= 1;
      }

      this.addLog(
        `${player.nickname} ocupă ${REGION_MAP[regionId].name} (+200 pct)${isAuto ? ' [auto]' : ''}.`,
        'expand'
      );

      this.advanceExpansionPick();
      return { ok: true };
    }

    if (this.phase === PHASES.WAR_TURN_PICK) {
      if (this.activePlayerId !== playerId) {
        return { ok: false, error: 'Nu este rândul tău să ataci.' };
      }
      const validTargets = getAttackableRegions(this.board, playerId);
      if (!validTargets.includes(regionId)) {
        return { ok: false, error: 'Poți ataca doar un teritoriu inamic adiacent.' };
      }

      const cell = this.board[regionId];
      const attacker = this.getPlayer(playerId);
      const defender = this.getPlayer(cell.ownerId);

      this.addLog(
        `${attacker.nickname} atacă ${REGION_MAP[regionId].name} (${defender.nickname})${isAuto ? ' [auto]' : ''}.`,
        'war'
      );

      this.startBattleMcq(playerId, cell.ownerId, regionId, 1);
      return { ok: true };
    }

    return { ok: false, error: 'Nu poți selecta o regiune în această fază.' };
  }

  handleSubmitAnswer(playerId, rawValue) {
    if (!this.currentQuestion) {
      return { ok: false, error: 'Nu există o întrebare activă.' };
    }
    if (!this.questionParticipants.includes(playerId)) {
      return { ok: false, error: 'Ești spectator la această întrebare.' };
    }
    if (this.submissions.has(playerId)) {
      return { ok: false, error: 'Ai trimis deja răspunsul.' };
    }

    const now = Date.now();
    const responseTimeMs = Math.max(50, now - this.questionStartedAt);

    if (this.currentQuestion.type === 'MCQ') {
      const choice = Number(rawValue);
      if (!Number.isInteger(choice) || choice < 0 || choice > 3) {
        return { ok: false, error: 'Variantă invalidă.' };
      }
      this.submissions.set(playerId, { value: choice, responseTimeMs, receivedAt: now });
    } else {
      const parsed =
        typeof rawValue === 'string'
          ? Number(rawValue.replace(',', '.').trim())
          : Number(rawValue);
      if (!Number.isFinite(parsed)) {
        return { ok: false, error: 'Introdu o valoare numerică validă.' };
      }
      this.submissions.set(playerId, { value: parsed, responseTimeMs, receivedAt: now });
    }

    const allSubmitted = this.questionParticipants.every((id) => this.submissions.has(id));
    if (allSubmitted) {
      // Mică pauză (450ms) ca ultimul jucător să își vadă selecția înainte de afișarea rezultatului
      this.clearAllTimers();
      this.emitState();
      this.schedulePhaseTimeout(450, () => {
        this.resolveCurrentQuestionImmediately();
      });
    } else {
      this.emitState();
    }

    return { ok: true };
  }

  resolveCurrentQuestionImmediately() {
    if (this.phase === PHASES.FREE_RAPID) {
      this.resolveExpansionRapid();
    } else if (this.phase === PHASES.WAR_BATTLE_MCQ) {
      this.resolveBattleMcq();
    } else if (this.phase === PHASES.WAR_BATTLE_TIEBREAK) {
      this.resolveBattleTiebreak();
    } else if (this.phase === PHASES.FINAL_TIEBREAK) {
      this.resolveFinalTiebreak();
    }
  }

  rankRapidSubmissions(participantIds, correctAnswer) {
    const entries = participantIds.map((playerId) => {
      const sub = this.submissions.get(playerId);
      if (!sub) {
        return {
          playerId,
          answered: false,
          value: null,
          absError: Infinity,
          responseTimeMs: Infinity
        };
      }
      return {
        playerId,
        answered: true,
        value: sub.value,
        absError: Math.abs(sub.value - correctAnswer),
        responseTimeMs: sub.responseTimeMs
      };
    });

    entries.sort((a, b) => {
      if (a.answered !== b.answered) return a.answered ? -1 : 1;
      if (Math.abs(a.absError - b.absError) > 1e-9) return a.absError - b.absError;
      if (a.responseTimeMs !== b.responseTimeMs) return a.responseTimeMs - b.responseTimeMs;
      return Math.random() - 0.5;
    });

    return entries;
  }

  scheduleBotAnswers(questionType, participantIds, maxTimeSec) {
    const questionSnapshot = this.currentQuestion;
    const phaseSnapshot = this.phase;

    for (const pId of participantIds) {
      const player = this.getPlayer(pId);
      if (!player || !player.isBot) continue;

      const delayMs = getBotReactionDelayMs(maxTimeSec);
      const timer = setTimeout(() => {
        if (this.destroyed || this.phase !== phaseSnapshot || !this.currentQuestion) return;
        const val =
          questionType === 'MCQ'
            ? decideBotMcqAnswer(questionSnapshot)
            : decideBotRapidAnswer(questionSnapshot);
        this.handleSubmitAnswer(pId, val);
      }, delayMs);

      this.botTimers.push(timer);
    }
  }

  getPublicState(viewerId) {
    let validTargets = [];
    if (this.phase === PHASES.FREE_PICK && this.activePlayerId === viewerId) {
      validTargets = getFreeRegions(this.board);
    } else if (this.phase === PHASES.WAR_TURN_PICK && this.activePlayerId === viewerId) {
      validTargets = getAttackableRegions(this.board, viewerId);
    }

    let publicQuestion = null;
    if (this.currentQuestion) {
      const mySub = this.submissions.get(viewerId) || null;
      publicQuestion = {
        id: this.currentQuestion.id,
        type: this.currentQuestion.type,
        prompt: this.currentQuestion.prompt,
        category: this.currentQuestion.category || null,
        options: this.currentQuestion.type === 'MCQ' ? this.currentQuestion.options : null,
        participants: this.questionParticipants,
        answeredIds: Array.from(this.submissions.keys()),
        isParticipant: this.questionParticipants.includes(viewerId),
        hasSubmitted: Boolean(mySub),
        mySubmittedValue: mySub ? mySub.value : null,
        durationSec:
          this.currentQuestion.type === 'MCQ'
            ? this.settings.mcqTimeSec
            : this.settings.rapidTimeSec
      };
    }

    return {
      serverNow: Date.now(),
      phase: this.phase,
      phaseEndsAt: this.phaseEndsAt,
      phaseDurationMs: this.phaseDurationMs,
      stageNumber: this.stageNumber,
      stageLabel: this.stageLabel,
      bannerText: this.bannerText,
      packName: this.packName,
      settings: this.settings,
      expansionRound: this.expansionRound,
      warRound: this.warRound,
      warMaxRounds: this.settings.warRounds,
      warTurnGlobal: this.warTurnGlobal,
      warMaxTurns: this.warMaxTurns,
      activePlayerId: this.activePlayerId,
      validTargets,
      battle: this.battle
        ? {
            attackerId: this.battle.attackerId,
            defenderId: this.battle.defenderId,
            targetRegionId: this.battle.targetRegionId,
            targetRegionName: REGION_MAP[this.battle.targetRegionId]?.name || '',
            isSiege: this.battle.isSiege,
            siegeRound: this.battle.siegeRound
          }
        : null,
      players: this.players.map((p) => {
        const baseCell = p.baseRegionId ? this.board[p.baseRegionId] : null;
        return {
          id: p.id,
          nickname: p.nickname,
          isBot: p.isBot,
          connected: p.connected,
          colorIndex: p.colorIndex,
          score: p.score,
          baseRegionId: p.baseRegionId,
          towersRemaining: !p.eliminated && baseCell && baseCell.isBase ? baseCell.towers : 0,
          eliminated: p.eliminated
        };
      }),
      board: this.board,
      activeQuestion: publicQuestion,
      lastResolution: this.lastResolution,
      eventLog: this.eventLog.slice(0, 14),
      rankings: this.rankings
    };
  }
}