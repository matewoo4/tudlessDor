// client/src/components/HomeScreen.jsx
import React, { useState } from 'react';
import {
  Swords,
  Users,
  BookOpen,
  Settings2,
  Play,
  LogIn,
  Shield,
  Sparkles,
  Wifi,
  WifiOff
} from 'lucide-react';
import { soundEngine } from '../services/soundEngine.js';

export default function HomeScreen({
  nickname,
  onNicknameChange,
  packs,
  connected,
  initialRoomCode,
  onCreateRoom,
  onJoinRoom,
  onOpenPackManager,
  errorMessage
}) {
  const [selectedPackId, setSelectedPackId] = useState(packs[0]?.id || '');
  const [joinCode, setJoinCode] = useState(initialRoomCode || '');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mcqTimeSec, setMcqTimeSec] = useState(12);
  const [rapidTimeSec, setRapidTimeSec] = useState(10);
  const [warRounds, setWarRounds] = useState(4);
  const [busy, setBusy] = useState(false);

  const selectedPack = packs.find((p) => p.id === selectedPackId) || packs[0];

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!nickname.trim() || !selectedPack) return;
    soundEngine.playClick();
    setBusy(true);
    await onCreateRoom({
      nickname: nickname.trim(),
      pack: selectedPack,
      settings: { mcqTimeSec, rapidTimeSec, warRounds }
    });
    setBusy(false);
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!nickname.trim() || !joinCode.trim()) return;
    soundEngine.playClick();
    setBusy(true);
    await onJoinRoom({
      nickname: nickname.trim(),
      roomCode: joinCode.trim().toUpperCase()
    });
    setBusy(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          Strategie Teritorială · 15 Regiuni · Pachete Custom Live
        </div>

        <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-3">
          TUDLESS<span className="text-amber-400">DOR</span>
        </h1>
        <p className="text-slate-400 max-w-xl mx-auto text-sm sm:text-base">
          Cucerește harta României în 3 jucători prin întrebări de cultură generală sau propriile tale
          pachete de trivia. Fără cont, direct din browser.
        </p>

        <div className="mt-3 inline-flex items-center gap-2 text-xs">
          {connected ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <Wifi className="w-3.5 h-3.5" /> Server multiplayer conectat
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-400 animate-pulse">
              <WifiOff className="w-3.5 h-3.5" /> Se conectează la server...
            </span>
          )}
        </div>
      </div>

      <div className="max-w-md mx-auto mb-6 bg-surface-900/90 border border-slate-700/70 rounded-2xl p-4">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          Numele tău de jucător (Nickname)
        </label>
        <input
          type="text"
          maxLength={20}
          value={nickname}
          onChange={(e) => onNicknameChange(e.target.value)}
          placeholder="ex: Matei, Alex, Strateg99..."
          className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-indigo-500 focus:outline-none text-white font-semibold text-base"
        />
      </div>

      {errorMessage && (
        <div className="max-w-2xl mx-auto mb-6 p-3.5 rounded-xl bg-red-950/60 border border-red-500/50 text-red-200 text-sm text-center">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
        <form
          onSubmit={handleCreate}
          className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Swords className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Creează Cameră Privată</h2>
                <p className="text-xs text-slate-400">Joacă cu prietenii sau testează cu Boți AI</p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Pachet de întrebări
              </label>
              <select
                value={selectedPack?.id || ''}
                onChange={(e) => setSelectedPackId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-indigo-500 focus:outline-none text-white text-sm"
              >
                {packs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.mcq.length} Grilă · {p.rapid.length} Rapide)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 hover:text-indigo-200 mb-3"
            >
              <Settings2 className="w-3.5 h-3.5" />
              {showAdvanced ? 'Ascunde configurarea avansată' : 'Configurează timpii și rundele (opțional)'}
            </button>

            {showAdvanced && (
              <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Grilă (sec)</label>
                  <input
                    type="number"
                    min={6}
                    max={30}
                    value={mcqTimeSec}
                    onChange={(e) => setMcqTimeSec(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Rapid (sec)</label>
                  <input
                    type="number"
                    min={5}
                    max={30}
                    value={rapidTimeSec}
                    onChange={(e) => setRapidTimeSec(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Runde război</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={warRounds}
                    onChange={(e) => setWarRounds(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!connected || busy || !nickname.trim()}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/40 transition"
          >
            <Play className="w-4 h-4" />
            Deschide Lobby
          </button>
        </form>

        <div className="flex flex-col gap-5">
          <form
            onSubmit={handleJoin}
            className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Intră într-o Cameră</h2>
                <p className="text-xs text-slate-400">Introdu codul primit de la un prieten</p>
              </div>
            </div>

            <div className="flex gap-2.5">
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="ex: A7K9"
                className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none text-white font-mono text-lg tracking-[0.25em] uppercase text-center"
              />
              <button
                type="submit"
                disabled={!connected || busy || !nickname.trim() || joinCode.trim().length < 4}
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold inline-flex items-center gap-2 transition"
              >
                <LogIn className="w-4 h-4" />
                Intră
              </button>
            </div>
          </form>

          <div className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Pachetele mele de întrebări</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Ai <strong className="text-slate-200">{packs.length}</strong>{' '}
                  {packs.length === 1 ? 'pachet disponibil' : 'pachete disponibile'}. Creează seturi
                  personalizate (Grilă + Rapide) sau importă/exportă fișiere JSON.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenPackManager();
              }}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <Shield className="w-4 h-4 text-amber-400" />
              Deschide Editorul de Întrebări
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}