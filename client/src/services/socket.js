// client/src/services/socket.js
import { io } from 'socket.io-client';

const CLIENT_ID_KEY = 'territoria_client_id_v1';
const NICKNAME_KEY = 'territoria_nickname_v1';
const ACTIVE_ROOM_KEY = 'territoria_active_room_v1';

export function getOrCreateClientId() {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `cli-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function getSavedNickname() {
  return localStorage.getItem(NICKNAME_KEY) || '';
}

export function saveNickname(nickname) {
  localStorage.setItem(NICKNAME_KEY, String(nickname || '').trim().slice(0, 20));
}

export function getActiveRoomCode() {
  return sessionStorage.getItem(ACTIVE_ROOM_KEY) || '';
}

export function setActiveRoomCode(code) {
  if (code) {
    sessionStorage.setItem(ACTIVE_ROOM_KEY, String(code).toUpperCase());
  } else {
    sessionStorage.removeItem(ACTIVE_ROOM_KEY);
  }
}

// În dev Vite face proxy pe același origin; în prod serverul Express servește frontend-ul.
// Opțional se poate suprascrie prin VITE_SERVER_URL dacă frontend-ul și backend-ul sunt separate.
const SERVER_URL = import.meta.env.VITE_SERVER_URL || undefined;

export const socket = io(SERVER_URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 800,
  reconnectionDelayMax: 4000,
  transports: ['websocket', 'polling']
});

export function emitWithAck(event, payload = {}) {
  return new Promise((resolve) => {
    socket.emit(event, payload, (response) => {
      resolve(response || { ok: false, error: 'Serverul nu a răspuns.' });
    });
  });
}