// client/src/components/LobbyScreen.jsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Check,
  Bot,
  User,
  Crown,
  Play,
  LogOut,
  Send,
  Trash2,
  PlusCircle,
  Settings2,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { PLAYER_COLORS } from '../../../shared/mapData.js';
import { soundEngine } from '../services/soundEngine.js';

export default function LobbyScreen({
  room,
  myPlayerId,
  packs,
  onAddBot,
  onRemoveBot,
  onToggleReady,
  onStartMatch,
  onUpdateSettings,
  onSendChat,
  onLeaveRoom,
  errorMessage
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef(null);

  const isHost = room.hostId === myPlayerId;
  const me = room.players.find((p) => p.id === myPlayerId);
  const botCount = room.players.filter((p) => p.isBot).length;
  const canAddBot = isHost && room.players.length < 3 && botCount < 2;
  const allHumansReady = room.players.every((p) => p.isBot || p.isHost || p.ready);
  const canStart = isHost && room.players.length === 3 && allHumansReady;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room.chat?.length]);

  const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${room.code}`;

  const copyText = async (text, setter) => {
    soundEngine.playClick();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setter(true);
    setTimeout(() => setter(false), 1800);
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  const handlePackChange = (packId) => {
    const found = packs.find((p) => p.id === packId);
    if (found) {
      soundEngine.playClick();
      onUpdateSettings({ pack: found });
    }
  };

  const handleSettingChange = (key, value) => {
    onUpdateSettings({
      settings: {
        ...room.settings,
        [key]: Number(value)
      }
    });
  };

  const slots = [0, 1, 2].map((idx) => room.players[idx] || null);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Header cameră */}
      <div className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-4 sm:p-5 mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Cod Cameră Privată
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl sm:text-3xl font-black font-mono tracking-[0.2em] text-white">
                {room.code}
              </span>
              <button
                onClick={() => copyText(room.code, setCopiedCode)}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                title="Copiază codul"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            onClick={() => copyText(inviteUrl, setCopiedLink)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 text-sm font-semibold transition"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copiedLink ? 'Link copiat!' : 'Copiază link invitație'}
          </button>
        </div>

        <button
          onClick={() => {
            soundEngine.playClick();
            onLeaveRoom();
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-red-950/60 hover:text-red-300 border border-slate-700 text-slate-300 text-sm font-medium transition"
        >
          <LogOut className="w-4 h-4" />
          Părăsește camera
        </button>
      </div>

      {errorMessage && (
        <div className="mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-500/50 text-red-200 text-sm">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
        {/* Coloana stângă: Jucători + Setări + Start */}
        <div className="space-y-5">
          {/* 3 Sloturi jucători */}
          <div className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-white">
                Jucători ({room.players.length}/3)
              </h2>
              {canAddBot && (
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onAddBot();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-semibold transition"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Adaugă Bot AI ({botCount}/2)
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {slots.map((player, idx) => {
                const palette = PLAYER_COLORS[idx];

                if (!player) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-4 flex flex-col items-center justify-center text-center min-h-[126px]"
                    >
                      <div className="w-9 h-9 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-500 mb-2">
                        <User className="w-4 h-4" />
                      </div>
                      <span className="text-xs text-slate-400 font-medium">Loc liber ({palette.name})</span>
                      <span className="text-[11px] text-slate-500 mt-0.5">
                        Așteaptă prieten sau Bot AI
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={player.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between min-h-[126px] bg-slate-950/70 ${
                      player.id === myPlayerId ? 'border-indigo-400/70' : 'border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl ${palette.bgClass} text-white flex items-center justify-center shrink-0 shadow`}
                        >
                          {player.isBot ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white text-sm truncate flex items-center gap-1">
                            {player.nickname}
                            {player.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {player.isBot ? 'Bot AI (~65%)' : player.id === myPlayerId ? 'Tu' : 'Jucător'}
                          </div>
                        </div>
                      </div>

                      {isHost && player.isBot && (
                        <button
                          onClick={() => {
                            soundEngine.playClick();
                            onRemoveBot(player.id);
                          }}
                          title="Elimină bot"
                          className="p-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <span className={`font-semibold ${palette.textClass}`}>{palette.name}</span>
                      {player.ready || player.isHost || player.isBot ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Pregătit
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          Așteptare
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Configurație meci & Pachet activ */}
          <div className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Settings2 className="w-4 h-4 text-indigo-400" />
              <h2 className="text-base font-bold text-white">Reguli & Pachet activ (Modul Blitzkrieg)</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Pachet de întrebări
                </div>
                {isHost ? (
                  <select
                    value={
                      packs.some((p) => p.id === room.packSummary.id)
                        ? room.packSummary.id
                        : '__current__'
                    }
                    onChange={(e) => handlePackChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-indigo-500"
                  >
                    {!packs.some((p) => p.id === room.packSummary.id) && (
                      <option value="__current__">
                        {room.packSummary.name} ({room.packSummary.mcqCount}G / {room.packSummary.rapidCount}R)
                      </option>
                    )}
                    {packs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.mcq.length} Grilă · {p.rapid.length} Rapide)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-sm text-white">
                    <div className="font-semibold">{room.packSummary.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {room.packSummary.mcqCount} Grilă · {room.packSummary.rapidCount} Rapide
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                    Grilă (s)
                  </label>
                  {isHost ? (
                    <input
                      type="number"
                      min={6}
                      max={30}
                      value={room.settings.mcqTimeSec}
                      onChange={(e) => handleSettingChange('mcqTimeSec', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm text-center"
                    />
                  ) : (
                    <div className="px-2.5 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-white text-sm text-center font-semibold">
                      {room.settings.mcqTimeSec}s
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                    Rapid (s)
                  </label>
                  {isHost ? (
                    <input
                      type="number"
                      min={5}
                      max={30}
                      value={room.settings.rapidTimeSec}
                      onChange={(e) => handleSettingChange('rapidTimeSec', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm text-center"
                    />
                  ) : (
                    <div className="px-2.5 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-white text-sm text-center font-semibold">
                      {room.settings.rapidTimeSec}s
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                    Runde
                  </label>
                  {isHost ? (
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={room.settings.warRounds}
                      onChange={(e) => handleSettingChange('warRounds', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm text-center"
                    />
                  ) : (
                    <div className="px-2.5 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-white text-sm text-center font-semibold">
                      {room.settings.warRounds}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Buton principal Ready / Start */}
            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-400">
                {room.players.length < 3
                  ? `Mai lipsesc ${3 - room.players.length} participanți. Invită prieteni sau adaugă Boți AI.`
                  : !allHumansReady
                    ? 'Așteptăm ca toți jucătorii să apese „Sunt pregătit”.'
                    : isHost
                      ? 'Totul este pregătit! Poți porni meciul.'
                      : 'Așteptăm ca Host-ul să pornească meciul.'}
              </div>

              {isHost ? (
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onStartMatch();
                  }}
                  disabled={!canStart}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold inline-flex items-center gap-2 shadow-lg shadow-emerald-950/50 transition"
                >
                  <Play className="w-4 h-4" />
                  Start Meci
                </button>
              ) : (
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onToggleReady();
                  }}
                  className={`px-6 py-3 rounded-xl font-bold inline-flex items-center gap-2 transition ${
                    me?.ready
                      ? 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/50'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {me?.ready ? 'Anulează Ready' : 'Sunt pregătit (Ready)'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Coloana dreaptă: Chat Lobby */}
        <div className="bg-surface-900/90 border border-slate-700/70 rounded-2xl flex flex-col h-[420px] lg:h-auto lg:min-h-[460px]">
          <div className="px-4 py-3 border-b border-slate-800 font-bold text-sm text-white">
            Chat Lobby
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-sm">
            {(room.chat || []).map((msg) => (
              <div key={msg.id} className={msg.system ? 'text-xs text-slate-400 italic' : ''}>
                {msg.system ? (
                  <span>• {msg.text}</span>
                ) : (
                  <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2">
                    <span
                      className={`font-bold text-xs mr-1.5 ${
                        PLAYER_COLORS[msg.colorIndex]?.textClass || 'text-indigo-300'
                      }`}
                    >
                      {msg.sender}:
                    </span>
                    <span className="text-slate-200 break-words">{msg.text}</span>
                  </div>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleChatSubmit} className="p-3 border-t border-slate-800 flex gap-2">
            <input
              type="text"
              maxLength={240}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Scrie un mesaj..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-indigo-500 focus:outline-none text-white text-sm"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition"
              title="Trimite"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}