// server/roomManager.js
import { DEMO_PACK, validateQuestionPack } from '../shared/demoPack.js';
import { GameEngine } from './gameEngine.js';
import { pickBotName } from './botController.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_IDLE_TTL_MS = 1000 * 60 * 45; // 45 minute de inactivitate

function clampInt(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeNickname(raw) {
  const cleaned = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
  return cleaned || `Jucător${Math.floor(100 + Math.random() * 899)}`;
}

export class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // code -> room
    this.socketToSession = new Map(); // socketId -> { roomCode, playerId }

    // Curățare periodică a camerelor abandonate
    this.cleanupInterval = setInterval(() => this.cleanupIdleRooms(), 1000 * 60 * 5);
  }

  generateRoomCode() {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return `R${Date.now().toString(36).slice(-3).toUpperCase()}`;
  }

  getRoomSummary(code) {
    const room = this.rooms.get(String(code || '').toUpperCase());
    if (!room) return null;
    return {
      code: room.code,
      status: room.status,
      packName: room.pack.name,
      playersCount: room.players.length,
      maxPlayers: 3
    };
  }

  createRoom({ socket, clientId, nickname, pack, settings }) {
    this.detachSocketFromCurrentRoom(socket);

    const safeNickname = sanitizeNickname(nickname);
    const safeClientId = String(clientId || socket.id);

    // Validare pachet trimis de client (fallback sigur la pachetul Demo)
    let activePack = DEMO_PACK;
    if (pack) {
      const check = validateQuestionPack(pack);
      if (!check.valid) {
        return { ok: false, error: check.errors[0] || 'Pachet de întrebări invalid.' };
      }
      activePack = check.sanitized;
    }

    const code = this.generateRoomCode();
    const hostPlayer = {
      id: safeClientId,
      socketId: socket.id,
      nickname: safeNickname,
      isBot: false,
      isHost: true,
      ready: true,
      connected: true
    };

    const room = {
      code,
      status: 'LOBBY', // LOBBY | PLAYING
      hostId: hostPlayer.id,
      players: [hostPlayer],
      pack: activePack,
      settings: {
        mcqTimeSec: clampInt(settings?.mcqTimeSec, 6, 30, 12),
        rapidTimeSec: clampInt(settings?.rapidTimeSec, 5, 30, 10),
        warRounds: clampInt(settings?.warRounds, 1, 8, 4)
      },
      chat: [
        {
          id: `sys-${Date.now()}`,
          system: true,
          sender: 'Sistem',
          text: `${safeNickname} a creat camera ${code} cu pachetul „${activePack.name}”.`,
          timestamp: Date.now()
        }
      ],
      engine: null,
      lastActivityAt: Date.now()
    };

    this.rooms.set(code, room);
    socket.join(code);
    this.socketToSession.set(socket.id, { roomCode: code, playerId: hostPlayer.id });

    this.broadcastRoomState(room);
    return { ok: true, roomCode: code, playerId: hostPlayer.id };
  }

  joinRoom({ socket, roomCode, clientId, nickname }) {
    const code = String(roomCode || '').trim().toUpperCase();
    const room = this.rooms.get(code);

    if (!room) {
      return { ok: false, error: `Camera „${code}” nu există sau a expirat.` };
    }

    room.lastActivityAt = Date.now();
    const safeClientId = String(clientId || socket.id);

    // 1. Verificăm dacă este o reconectare (același clientId existent în cameră)
    const existing = room.players.find((p) => p.id === safeClientId && !p.isBot);
    if (existing) {
      this.detachSocketFromCurrentRoom(socket, code);
      existing.socketId = socket.id;
      existing.connected = true;
      if (nickname && room.status === 'LOBBY') {
        existing.nickname = sanitizeNickname(nickname);
      }

      socket.join(code);
      this.socketToSession.set(socket.id, { roomCode: code, playerId: existing.id });

      if (room.engine) {
        room.engine.setPlayerConnection(existing.id, true);
      }

      this.pushSystemChat(room, `${existing.nickname} s-a reconectat.`);
      this.broadcastRoomState(room);
      return { ok: true, roomCode: code, playerId: existing.id, reconnected: true };
    }

    // 2. Intrare nouă: permisă doar în Lobby și dacă mai există locuri
    if (room.status !== 'LOBBY') {
      return { ok: false, error: 'Meciul din această cameră a început deja.' };
    }

    if (room.players.length >= 3) {
      // Dacă există un bot, îl înlocuim automat pentru a face loc prietenului real
      const botIndex = room.players.findIndex((p) => p.isBot);
      if (botIndex !== -1) {
        const removedBot = room.players.splice(botIndex, 1)[0];
        this.pushSystemChat(room, `${removedBot.nickname} a cedat locul unui jucător real.`);
      } else {
        return { ok: false, error: 'Camera este deja plină (3/3 jucători).' };
      }
    }

    this.detachSocketFromCurrentRoom(socket);

    const safeNickname = this.ensureUniqueNickname(room, sanitizeNickname(nickname));
    const newPlayer = {
      id: safeClientId,
      socketId: socket.id,
      nickname: safeNickname,
      isBot: false,
      isHost: false,
      ready: false,
      connected: true
    };

    room.players.push(newPlayer);
    socket.join(code);
    this.socketToSession.set(socket.id, { roomCode: code, playerId: newPlayer.id });

    this.pushSystemChat(room, `${safeNickname} a intrat în cameră.`);
    this.broadcastRoomState(room);
    return { ok: true, roomCode: code, playerId: newPlayer.id, reconnected: false };
  }

  ensureUniqueNickname(room, candidate) {
    const existing = new Set(room.players.map((p) => p.nickname.toLowerCase()));
    if (!existing.has(candidate.toLowerCase())) return candidate;
    let suffix = 2;
    while (existing.has(`${candidate} ${suffix}`.toLowerCase())) {
      suffix += 1;
    }
    return `${candidate} ${suffix}`.slice(0, 20);
  }

  getRoomAndPlayer(socket) {
    const session = this.socketToSession.get(socket.id);
    if (!session) return { room: null, player: null };
    const room = this.rooms.get(session.roomCode);
    if (!room) return { room: null, player: null };
    const player = room.players.find((p) => p.id === session.playerId) || null;
    return { room, player };
  }

  updateSettings(socket, { settings, pack }) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return { ok: false, error: 'Nu ești într-o cameră.' };
    if (!player.isHost) return { ok: false, error: 'Doar Host-ul poate modifica setările.' };
    if (room.status !== 'LOBBY') return { ok: false, error: 'Setările se pot schimba doar în lobby.' };

    if (settings) {
      room.settings = {
        mcqTimeSec: clampInt(settings.mcqTimeSec, 6, 30, room.settings.mcqTimeSec),
        rapidTimeSec: clampInt(settings.rapidTimeSec, 5, 30, room.settings.rapidTimeSec),
        warRounds: clampInt(settings.warRounds, 1, 8, room.settings.warRounds)
      };
    }

    if (pack) {
      const check = validateQuestionPack(pack);
      if (!check.valid) {
        return { ok: false, error: check.errors[0] || 'Pachet invalid.' };
      }
      room.pack = check.sanitized;
      this.pushSystemChat(room, `Pachetul a fost schimbat în „${room.pack.name}”.`);
    }

    room.lastActivityAt = Date.now();
    this.broadcastRoomState(room);
    return { ok: true };
  }

  addBot(socket) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return { ok: false, error: 'Nu ești într-o cameră.' };
    if (!player.isHost) return { ok: false, error: 'Doar Host-ul poate adăuga boți.' };
    if (room.status !== 'LOBBY') return { ok: false, error: 'Nu poți adăuga boți în timpul meciului.' };
    if (room.players.length >= 3) return { ok: false, error: 'Camera are deja 3 participanți.' };

    const botCount = room.players.filter((p) => p.isBot).length;
    if (botCount >= 2) return { ok: false, error: 'Poți adăuga cel mult 2 boți AI.' };

    const botName = pickBotName(room.players.map((p) => p.nickname));
    const bot = {
      id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      socketId: null,
      nickname: botName,
      isBot: true,
      isHost: false,
      ready: true,
      connected: true
    };

    room.players.push(bot);
    room.lastActivityAt = Date.now();
    this.pushSystemChat(room, `${botName} a fost adăugat în cameră.`);
    this.broadcastRoomState(room);
    return { ok: true };
  }

  removeBot(socket, botId) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return { ok: false, error: 'Nu ești într-o cameră.' };
    if (!player.isHost) return { ok: false, error: 'Doar Host-ul poate elimina boți.' };
    if (room.status !== 'LOBBY') return { ok: false, error: 'Nu poți elimina boți în timpul meciului.' };

    const idx = botId
      ? room.players.findIndex((p) => p.isBot && p.id === botId)
      : room.players.findIndex((p) => p.isBot);

    if (idx === -1) return { ok: false, error: 'Nu există niciun bot de eliminat.' };

    const removed = room.players.splice(idx, 1)[0];
    room.lastActivityAt = Date.now();
    this.pushSystemChat(room, `${removed.nickname} a fost eliminat.`);
    this.broadcastRoomState(room);
    return { ok: true };
  }

  toggleReady(socket) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return { ok: false, error: 'Nu ești într-o cameră.' };
    if (room.status !== 'LOBBY') return { ok: false, error: 'Meciul a început deja.' };

    player.ready = !player.ready;
    room.lastActivityAt = Date.now();
    this.broadcastRoomState(room);
    return { ok: true, ready: player.ready };
  }

  startMatch(socket) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return { ok: false, error: 'Nu ești într-o cameră.' };
    if (!player.isHost) return { ok: false, error: 'Doar Host-ul poate porni meciul.' };
    if (room.status !== 'LOBBY') return { ok: false, error: 'Meciul rulează deja.' };
    if (room.players.length !== 3) {
      return { ok: false, error: 'Sunt necesari exact 3 jucători (poți completa locurile libere cu Boți AI).' };
    }

    const notReadyHumans = room.players.filter((p) => !p.isBot && !p.isHost && !p.ready);
    if (notReadyHumans.length > 0) {
      return {
        ok: false,
        error: `Așteaptă confirmarea (Ready) de la: ${notReadyHumans.map((p) => p.nickname).join(', ')}.`
      };
    }

    if (room.engine) {
      room.engine.destroy();
    }

    room.status = 'PLAYING';
    room.lastActivityAt = Date.now();
    this.pushSystemChat(room, 'Meciul a început! Mult succes tuturor!');

    room.engine = new GameEngine({
      players: room.players,
      pack: room.pack,
      settings: room.settings,
      onStateChange: () => {
        room.lastActivityAt = Date.now();
        this.broadcastRoomState(room);
      },
      onMatchEnd: () => {
        room.lastActivityAt = Date.now();
      }
    });

    room.engine.start();
    return { ok: true };
  }

  playAgain(socket) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return { ok: false, error: 'Nu ești într-o cameră.' };
    if (!player.isHost) return { ok: false, error: 'Doar Host-ul poate iniția un meci nou.' };

    if (room.engine) {
      room.engine.destroy();
      room.engine = null;
    }

    // Eliminăm jucătorii umani rămași complet deconectați la finalul meciului
    room.players = room.players.filter((p) => p.isBot || p.connected);
    for (const p of room.players) {
      p.ready = p.isHost || p.isBot;
    }

    room.status = 'LOBBY';
    room.lastActivityAt = Date.now();
    this.pushSystemChat(room, 'Camera s-a întors în Lobby pentru un nou meci!');
    this.broadcastRoomState(room);
    return { ok: true };
  }

  selectRegion(socket, regionId) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player || !room.engine) {
      return { ok: false, error: 'Nu există un meci activ.' };
    }
    room.lastActivityAt = Date.now();
    return room.engine.handleSelectRegion(player.id, regionId);
  }

  submitAnswer(socket, value) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player || !room.engine) {
      return { ok: false, error: 'Nu există un meci activ.' };
    }
    room.lastActivityAt = Date.now();
    return room.engine.handleSubmitAnswer(player.id, value);
  }

  sendChat(socket, rawText) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return { ok: false, error: 'Nu ești într-o cameră.' };

    const text = String(rawText || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!text) return { ok: false, error: 'Mesaj gol.' };

    const colorIndex = Math.max(0, room.players.findIndex((p) => p.id === player.id));
    const msg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      system: false,
      senderId: player.id,
      sender: player.nickname,
      colorIndex,
      text,
      timestamp: Date.now()
    };

    room.chat.push(msg);
    if (room.chat.length > 80) {
      room.chat.shift();
    }

    room.lastActivityAt = Date.now();
    this.io.to(room.code).emit('chat_message', msg);
    return { ok: true };
  }

  leaveRoom(socket) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return { ok: true };

    socket.leave(room.code);
    this.socketToSession.delete(socket.id);

    if (room.status === 'LOBBY') {
      room.players = room.players.filter((p) => p.id !== player.id);
      this.pushSystemChat(room, `${player.nickname} a părăsit camera.`);
      this.reassignHostIfNeeded(room);

      const humansLeft = room.players.filter((p) => !p.isBot);
      if (humansLeft.length === 0) {
        this.destroyRoom(room.code);
        return { ok: true };
      }
      this.broadcastRoomState(room);
    } else {
      // În timpul meciului marcăm deconectarea pentru a păstra integritatea hărții
      player.connected = false;
      player.socketId = null;
      if (room.engine) {
        room.engine.setPlayerConnection(player.id, false);
      }
      this.pushSystemChat(room, `${player.nickname} a ieșit din meci.`);
      this.reassignHostIfNeeded(room);
      this.broadcastRoomState(room);
    }

    return { ok: true };
  }

  handleDisconnect(socket) {
    const { room, player } = this.getRoomAndPlayer(socket);
    if (!room || !player) return;

    this.socketToSession.delete(socket.id);
    if (player.socketId !== socket.id) return; // S-a reconectat deja pe alt socket

    player.connected = false;
    player.socketId = null;

    if (room.engine) {
      room.engine.setPlayerConnection(player.id, false);
    }

    this.pushSystemChat(room, `${player.nickname} s-a deconectat (poate reveni cu refresh).`);
    this.broadcastRoomState(room);
  }

  detachSocketFromCurrentRoom(socket, exceptRoomCode = null) {
    const session = this.socketToSession.get(socket.id);
    if (session && session.roomCode !== exceptRoomCode) {
      this.leaveRoom(socket);
    }
  }

  reassignHostIfNeeded(room) {
    const currentHost = room.players.find((p) => p.id === room.hostId && !p.isBot);
    if (currentHost && (room.status === 'PLAYING' || currentHost.connected)) {
      return;
    }
    const nextHuman =
      room.players.find((p) => !p.isBot && p.connected) ||
      room.players.find((p) => !p.isBot);

    if (nextHuman) {
      for (const p of room.players) p.isHost = p.id === nextHuman.id;
      room.hostId = nextHuman.id;
      nextHuman.ready = true;
      this.pushSystemChat(room, `${nextHuman.nickname} este acum noul Host.`);
    }
  }

  pushSystemChat(room, text) {
    const msg = {
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      system: true,
      sender: 'Sistem',
      text,
      timestamp: Date.now()
    };
    room.chat.push(msg);
    if (room.chat.length > 80) {
      room.chat.shift();
    }
    this.io.to(room.code).emit('chat_message', msg);
  }

  broadcastRoomState(room) {
    for (const p of room.players) {
      if (p.isBot || !p.socketId) continue;
      const payload = this.buildPayloadForPlayer(room, p.id);
      this.io.to(p.socketId).emit('room_state', payload);
    }
  }

  buildPayloadForPlayer(room, viewerId) {
    return {
      code: room.code,
      status: room.status,
      myPlayerId: viewerId,
      hostId: room.hostId,
      settings: room.settings,
      packSummary: {
        id: room.pack.id,
        name: room.pack.name,
        description: room.pack.description || '',
        mcqCount: room.pack.mcq.length,
        rapidCount: room.pack.rapid.length
      },
      players: room.players.map((p, idx) => ({
        id: p.id,
        nickname: p.nickname,
        isBot: p.isBot,
        isHost: p.isHost,
        ready: p.ready,
        connected: p.connected,
        colorIndex: idx
      })),
      chat: room.chat,
      game: room.engine ? room.engine.getPublicState(viewerId) : null
    };
  }

  destroyRoom(code) {
    const room = this.rooms.get(code);
    if (!room) return;
    if (room.engine) {
      room.engine.destroy();
    }
    this.rooms.delete(code);
  }

  cleanupIdleRooms() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const anyConnectedHuman = room.players.some((p) => !p.isBot && p.connected);
      const idleMs = now - room.lastActivityAt;
      if ((!anyConnectedHuman && idleMs > 1000 * 60 * 10) || idleMs > ROOM_IDLE_TTL_MS) {
        this.destroyRoom(code);
      }
    }
  }
}