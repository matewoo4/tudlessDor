// client/src/components/PostMatchScreen.jsx
import React, { useEffect } from 'react';
import {
  Trophy,
  RotateCcw,
  LogOut,
  Target,
  Clock,
  Swords,
  MapPin,
  Bot,
  User
} from 'lucide-react';
import { PLAYER_COLORS } from '../../../shared/mapData.js';
import { soundEngine } from '../services/soundEngine.js';

const MEDAL_STYLES = [
  'bg-amber-500/20 border-amber-400/70 text-amber-300',
  'bg-slate-400/15 border-slate-400/50 text-slate-200',
  'bg-orange-700/20 border-orange-500/50 text-orange-300'
];

export default function PostMatchScreen({ room, myPlayerId, onPlayAgain, onLeaveRoom }) {
  const rankings = room.game?.rankings || [];
  const winner = rankings[0];
  const isHost = room.hostId === myPlayerId;

  useEffect(() => {
    soundEngine.playVictory();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Banner Victorie */}
      <div className="bg-surface-900/95 border border-amber-500/40 rounded-3xl p-6 sm:p-8 text-center mb-6 shadow-2xl">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-300 flex items-center justify-center mx-auto mb-4">
          <Trophy className="w-9 h-9" />
        </div>
        <div className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-1">
          Meci încheiat · Pachet „{room.packSummary?.name}”
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white mb-2">
          {winner ? `${winner.nickname} câștigă partida!` : 'Partidă încheiată'}
        </h1>
        {winner && (
          <p className="text-slate-300 text-sm sm:text-base">
            Scor final: <strong className="text-amber-300 font-mono">{winner.score} puncte</strong> ·{' '}
            {winner.territoriesCount} teritorii controlate
          </p>
        )}
      </div>

      {/* Clasament & Statistici */}
      <div className="space-y-3 mb-7">
        {rankings.map((r, idx) => {
          const palette = PLAYER_COLORS[r.colorIndex];
          const isMe = r.playerId === myPlayerId;

          return (
            <div
              key={r.playerId}
              className={`rounded-2xl border p-4 sm:p-5 bg-surface-900/90 ${
                idx === 0
                  ? 'border-amber-400/60 shadow-lg shadow-amber-950/30'
                  : 'border-slate-700/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl border font-black text-lg flex items-center justify-center shrink-0 ${
                      MEDAL_STYLES[idx] || MEDAL_STYLES[2]
                    }`}
                  >
                    #{r.placement}
                  </div>

                  <div
                    className={`w-10 h-10 rounded-xl ${palette.bgClass} text-white flex items-center justify-center shrink-0`}
                  >
                    {r.isBot ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                  </div>

                  <div>
                    <div className="font-bold text-white text-base flex items-center gap-2">
                      {r.nickname}
                      {isMe && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/25 text-indigo-300 font-semibold">
                          TU
                        </span>
                      )}
                      {r.eliminated && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 font-semibold">
                          Eliminat
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">
                      {palette.name} · {r.isBot ? 'Bot AI' : 'Jucător'}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-black font-mono text-white">{r.score}</div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">puncte</div>
                </div>
              </div>

              {/* Metrici detaliate */}
              <div className="mt-4 pt-3.5 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/80">
                  <div className="text-slate-400 flex items-center gap-1 mb-0.5">
                    <Target className="w-3.5 h-3.5 text-emerald-400" />
                    Acuratețe Grilă
                  </div>
                  <div className="font-bold text-white text-sm">
                    {r.mcqAccuracy}%{' '}
                    <span className="text-slate-400 font-normal text-xs">
                      ({r.mcqCorrect}/{r.mcqAnswered})
                    </span>
                  </div>
                </div>

                <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/80">
                  <div className="text-slate-400 flex items-center gap-1 mb-0.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-400" />
                    Timp mediu
                  </div>
                  <div className="font-bold text-white text-sm">
                    {r.avgResponseSec > 0 ? `${r.avgResponseSec}s` : '—'}
                  </div>
                </div>

                <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/80">
                  <div className="text-slate-400 flex items-center gap-1 mb-0.5">
                    <Swords className="w-3.5 h-3.5 text-amber-400" />
                    Dueluri câștigate
                  </div>
                  <div className="font-bold text-white text-sm">{r.battlesWon}</div>
                </div>

                <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/80">
                  <div className="text-slate-400 flex items-center gap-1 mb-0.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-400" />
                    Teritorii finale
                  </div>
                  <div className="font-bold text-white text-sm">{r.territoriesCount} / 15</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Acțiuni finale */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {isHost ? (
          <button
            onClick={() => {
              soundEngine.playClick();
              onPlayAgain();
            }}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold inline-flex items-center gap-2 shadow-lg shadow-indigo-900/50 transition"
          >
            <RotateCcw className="w-4 h-4" />
            Joacă din nou în aceeași cameră
          </button>
        ) : (
          <div className="px-5 py-3 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 text-sm">
            Așteaptă ca Host-ul să apese „Joacă din nou”...
          </div>
        )}

        <button
          onClick={() => {
            soundEngine.playClick();
            onLeaveRoom();
          }}
          className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold inline-flex items-center gap-2 transition"
        >
          <LogOut className="w-4 h-4" />
          Înapoi acasă
        </button>
      </div>
    </div>
  );
}