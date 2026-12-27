// server/index.js
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { RoomManager } from './roomManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;
const CLIENT_DIST_DIR = path.resolve(__dirname, '../client/dist');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  maxHttpBufferSize: 2e6 // 2 MB pentru pachete custom generoase
});

const roomManager = new RoomManager(io);

// API REST minimal (health check + verificare existență cameră)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'territoria-server',
    activeRooms: roomManager.rooms.size,
    timestamp: Date.now()
  });
});

app.get('/api/room/:code', (req, res) => {
  const summary = roomManager.getRoomSummary(req.params.code);
  if (!summary) {
    return res.status(404).json({ ok: false, error: 'Camera nu a fost găsită.' });
  }
  return res.json({ ok: true, room: summary });
});

// Evenimente Socket.IO
io.on('connection', (socket) => {
  socket.on('create_room', (payload, ack) => {
    const res = roomManager.createRoom({
      socket,
      clientId: payload?.clientId,
      nickname: payload?.nickname,
      pack: payload?.pack,
      settings: payload?.settings
    });
    ack?.(res);
  });

  socket.on('join_room', (payload, ack) => {
    const res = roomManager.joinRoom({
      socket,
      roomCode: payload?.roomCode,
      clientId: payload?.clientId,
      nickname: payload?.nickname
    });
    ack?.(res);
  });

  socket.on('update_settings', (payload, ack) => {
    const res = roomManager.updateSettings(socket, {
      settings: payload?.settings,
      pack: payload?.pack
    });
    ack?.(res);
  });

  socket.on('add_bot', (_payload, ack) => {
    const res = roomManager.addBot(socket);
    ack?.(res);
  });

  socket.on('remove_bot', (payload, ack) => {
    const res = roomManager.removeBot(socket, payload?.botId);
    ack?.(res);
  });

  socket.on('toggle_ready', (_payload, ack) => {
    const res = roomManager.toggleReady(socket);
    ack?.(res);
  });

  socket.on('start_match', (_payload, ack) => {
    const res = roomManager.startMatch(socket);
    ack?.(res);
  });

  socket.on('play_again', (_payload, ack) => {
    const res = roomManager.playAgain(socket);
    ack?.(res);
  });

  socket.on('select_region', (payload, ack) => {
    const res = roomManager.selectRegion(socket, payload?.regionId);
    ack?.(res);
  });

  socket.on('submit_answer', (payload, ack) => {
    const res = roomManager.submitAnswer(socket, payload?.value);
    ack?.(res);
  });

  socket.on('send_chat', (payload, ack) => {
    const res = roomManager.sendChat(socket, payload?.text);
    ack?.(res);
  });

  socket.on('leave_room', (_payload, ack) => {
    const res = roomManager.leaveRoom(socket);
    ack?.(res);
  });

  socket.on('disconnect', () => {
    roomManager.handleDisconnect(socket);
  });
});

// În producție servim build-ul static React direct din acest server
if (fs.existsSync(CLIENT_DIST_DIR)) {
  app.use(express.static(CLIENT_DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
  });
}

httpServer.listen(PORT, () => {
  console.log(`[Territoria] Server activ pe portul ${PORT}`);
});