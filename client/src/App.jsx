// client/src/App.jsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Compass } from 'lucide-react';
import {
  socket,
  emitWithAck,
  getOrCreateClientId,
  getSavedNickname,
  saveNickname,
  getActiveRoomCode,
  setActiveRoomCode
} from './services/socket.js';
import { loadAllPacks } from './services/packStorage.js';
import { soundEngine } from './services/soundEngine.js';
import HomeScreen from './components/HomeScreen.jsx';
import PackManager from './components/PackManager.jsx';
import LobbyScreen from './components/LobbyScreen.jsx';
import GameArena from './components/GameArena.jsx';
import PostMatchScreen from './components/PostMatchScreen.jsx';

export default function App() {
  const clientIdRef = useRef(getOrCreateClientId());
  const [connected, setConnected] = useState(socket.connected);
  const [nickname, setNickname] = useState(() => getSavedNickname());
  const [packs, setPacks] = useState(() => loadAllPacks());
  const [view, setView] = useState('home');
  const [room, setRoom] = useState(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  const [inviteRoomCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  });

  const handleNicknameChange = (val) => {
    setNickname(val);
    saveNickname(val);
  };

  const clearUrlRoomParam = () => {
    if (window.location.search.includes('room=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  };

  const attemptReconnectSavedRoom = useCallback(async () => {
    const savedCode = getActiveRoomCode();
    if (!savedCode) return;

    const res = await emitWithAck('join_room', {
      roomCode: savedCode,
      clientId: clientIdRef.current,
      nickname: getSavedNickname() || 'Jucător'
    });

    if (!res.ok) {
      setActiveRoomCode('');
    }
  }, []);

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      attemptReconnectSavedRoom();
    };

    const onDisconnect = () => {
      setConnected(false);
    };

    const onRoomState = (nextRoom) => {
      setErrorMessage('');
      setRoom(nextRoom);
      setActiveRoomCode(nextRoom.code);
      if (nextRoom.game?.serverNow) {
        setClockOffsetMs(nextRoom.game.serverNow - Date.now());
      }
    };

    const onChatMessage = (msg) => {
      setRoom((prev) => {
        if (!prev) return prev;
        if (prev.chat?.some((m) => m.id === msg.id)) return prev;
        return {
          ...prev,
          chat: [...(prev.chat || []), msg].slice(-80)
        };
      });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room_state', onRoomState);
    socket.on('chat_message', onChatMessage);

    if (socket.connected) {
      attemptReconnectSavedRoom();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room_state', onRoomState);
      socket.off('chat_message', onChatMessage);
    };
  }, [attemptReconnectSavedRoom]);

  const handleCreateRoom = async ({ nickname: nick, pack, settings }) => {
    setErrorMessage('');
    saveNickname(nick);
    const res = await emitWithAck('create_room', {
      clientId: clientIdRef.current,
      nickname: nick,
      pack,
      settings
    });
    if (!res.ok) {
      setErrorMessage(res.error || 'Nu s-a putut crea camera.');
    } else {
      clearUrlRoomParam();
    }
  };

  const handleJoinRoom = async ({ nickname: nick, roomCode }) => {
    setErrorMessage('');
    saveNickname(nick);
    const res = await emitWithAck('join_room', {
      clientId: clientIdRef.current,
      nickname: nick,
      roomCode
    });
    if (!res.ok) {
      setErrorMessage(res.error || 'Nu s-a putut intra în cameră.');
    } else {
      clearUrlRoomParam();
    }
  };

  const handleUpdateSettings = async (payload) => {
    const res = await emitWithAck('update_settings', payload);
    if (!res.ok) setErrorMessage(res.error || 'Eroare la actualizarea setărilor.');
  };

  const handleAddBot = async () => {
    const res = await emitWithAck('add_bot');
    if (!res.ok) setErrorMessage(res.error || 'Nu s-a putut adăuga botul.');
  };

  const handleRemoveBot = async (botId) => {
    const res = await emitWithAck('remove_bot', { botId });
    if (!res.ok) setErrorMessage(res.error || 'Nu s-a putut elimina botul.');
  };

  const handleToggleReady = async () => {
    const res = await emitWithAck('toggle_ready');
    if (!res.ok) setErrorMessage(res.error || 'Eroare la actualizarea statusului Ready.');
  };

  const handleStartMatch = async () => {
    const res = await emitWithAck('start_match');
    if (!res.ok) setErrorMessage(res.error || 'Nu s-a putut porni meciul.');
  };

  const handlePlayAgain = async () => {
    const res = await emitWithAck('play_again');
    if (!res.ok) setErrorMessage(res.error || 'Nu s-a putut reporni camera.');
  };

  const handleSelectRegion = async (regionId) => {
    const res = await emitWithAck('select_region', { regionId });
    if (!res.ok) setErrorMessage(res.error || '');
  };

  const handleSubmitAnswer = async (value) => {
    const res = await emitWithAck('submit_answer', { value });
    if (!res.ok) setErrorMessage(res.error || '');
    return res;
  };

  const handleSendChat = async (text) => {
    await emitWithAck('send_chat', { text });
  };

  const handleLeaveRoom = async () => {
    await emitWithAck('leave_room');
    setActiveRoomCode('');
    setRoom(null);
    setErrorMessage('');
    setView('home');
  };

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.playClick();
    }
  };

  const isMatchEnded = room?.status === 'PLAYING' && room?.game?.phase === 'MATCH_END';
  const isPlaying = room?.status === 'PLAYING' && !isMatchEnded;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-surface-950/85 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow shadow-indigo-900/50">
              <Compass className="w-4 h-4" />
            </div>
            <span className="font-black tracking-tight text-white text-base">
              TUDLESS<span className="text-amber-400">DOR</span>
            </span>
            {room && (
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono text-xs">
                #{room.code}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!connected && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Reconectare...
              </span>
            )}
            <button
              onClick={handleToggleMute}
              title={muted ? 'Activează sunetul' : 'Dezactivează sunetul (Mute)'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700/70 transition"
            >
              {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              <span className="hidden sm:inline">{muted ? 'Mute' : 'Audio'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {!room && view === 'home' && (
          <HomeScreen
            nickname={nickname}
            onNicknameChange={handleNicknameChange}
            packs={packs}
            connected={connected}
            initialRoomCode={inviteRoomCode}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onOpenPackManager={() => setView('packs')}
            errorMessage={errorMessage}
          />
        )}

        {!room && view === 'packs' && (
          <PackManager
            packs={packs}
            onPacksUpdated={(nextPacks) => setPacks(nextPacks)}
            onBack={() => setView('home')}
          />
        )}

        {room && room.status === 'LOBBY' && (
          <LobbyScreen
            room={room}
            myPlayerId={room.myPlayerId}
            packs={packs}
            onAddBot={handleAddBot}
            onRemoveBot={handleRemoveBot}
            onToggleReady={handleToggleReady}
            onStartMatch={handleStartMatch}
            onUpdateSettings={handleUpdateSettings}
            onSendChat={handleSendChat}
            onLeaveRoom={handleLeaveRoom}
            errorMessage={errorMessage}
          />
        )}

        {room && isPlaying && (
          <GameArena
            room={room}
            myPlayerId={room.myPlayerId}
            clockOffsetMs={clockOffsetMs}
            onSelectRegion={handleSelectRegion}
            onSubmitAnswer={handleSubmitAnswer}
            onSendChat={handleSendChat}
            onLeaveRoom={handleLeaveRoom}
          />
        )}

        {room && isMatchEnded && (
          <PostMatchScreen
            room={room}
            myPlayerId={room.myPlayerId}
            onPlayAgain={handlePlayAgain}
            onLeaveRoom={handleLeaveRoom}
          />
        )}
      </main>
    </div>
  );
}