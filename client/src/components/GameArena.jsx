// client/src/components/GameArena.jsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Castle,
  Bot,
  User,
  Send,
  LogOut,
  MessageSquare,
  ScrollText,
  Clock,
  Skull,
  WifiOff
} from 'lucide-react';
import { PLAYER_COLORS } from '../../../shared/mapData.js';
import { soundEngine } from '../services/soundEngine.js';
import RomaniaMapSVG from './RomaniaMapSVG.jsx';
import QuestionModal from './QuestionModal.jsx';

export default function GameArena({
  room,
  myPlayerId,
  clockOffsetMs,
  onSelectRegion,
  onSubmitAnswer,
  onSendChat,
  onLeaveRoom
}) {
  const game = room.game;
  const [sideTab, setSideTab] = useState('chat'); // 'chat' | 'log'
  const [chatInput, setChatInput] = useState('');
  const [pickSecondsLeft, setPickSecondsLeft] = useState(null);
  const chatEndRef = useRef(null);
  const lastPhaseRef = useRef(null);
  const lastResKeyRef = useRef(null);

  // Efecte audio automate la tranzițiile de fază și rezultate
  useEffect(() => {
    if (!game) return;

    if (game.phase !== lastPhaseRef.current) {
      lastPhaseRef.current = game.phase;
      if (game.phase === 'WAR_BATTLE_MCQ' || game.phase === 'WAR_BATTLE_TIEBREAK') {
        soundEngine.playBattleStart();
      }
    }

    if (game.lastResolution) {
      const resKey = `${game.phase}-${game.lastResolution.headline || game.lastResolution.correctAnswer}-${game.warTurnGlobal}-${game.expansionRound}`;
      if (resKey !== lastResKeyRef.current) {
        lastResKeyRef.current = resKey;
        if (game.lastResolution.type === 'WAR_BATTLE') {
          if (game.lastResolution.isSiege && game.lastResolution.winnerRole === 'ATTACKER') {
            soundEngine.playTowerDown();
          } else if (game.lastResolution.winnerId === myPlayerId) {
            soundEngine.playConquer();
          } else if (
            game.lastResolution.attackerId === myPlayerId ||
            game.lastResolution.defenderId === myPlayerId
          ) {
            soundEngine.playWrong();
          } else {
            soundEngine.playClick();
          }
        } else {
          soundEngine.playCorrect();
        }
      }
    }
  }, [game, myPlayerId]);

  // Cronometru vizibil în banner pentru fazele de alegere pe hartă (FREE_PICK / WAR_TURN_PICK)
  useEffect(() => {
    const isPickPhase = game?.phase === 'FREE_PICK' || game?.phase === 'WAR_TURN_PICK';
    if (!isPickPhase || !game?.phaseEndsAt) {
      setPickSecondsLeft(null);
      return;
    }

    const update = () => {
      const left = Math.max(0, Math.ceil((game.phaseEndsAt - (Date.now() + clockOffsetMs)) / 1000));
      setPickSecondsLeft(left);
    };
    update();
    const id = setInterval(update, 200);
    return () => clearInterval(id);
  }, [game?.phase, game?.phaseEndsAt, clockOffsetMs]);

  useEffect(() => {
    if (sideTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [room.chat?.length, sideTab]);

  if (!game) return null;

  const handleRegionClick = (regionId) => {
    soundEngine.playClick();
    onSelectRegion(regionId);
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  const handleLeaveConfirm = () => {
    if (window.confirm('Sigur vrei să părăsești meciul curent?')) {
      onLeaveRoom();
    }
  };

  const isMyPickTurn =
    (game.phase === 'FREE_PICK' || game.phase === 'WAR_TURN_PICK') &&
    game.activePlayerId === myPlayerId;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4">
      {/* 1. Panou superior: 3 Carduri de Jucător */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-3">
        {game.players.map((p) => {
          const palette = PLAYER_COLORS[p.colorIndex];
          const isActive =
            game.activePlayerId === p.id ||
            (game.battle && (game.battle.attackerId === p.id || game.battle.defenderId === p.id));
          const isMe = p.id === myPlayerId;

          return (
            <div
              key={p.id}
              className={`rounded-xl sm:rounded-2xl border p-2.5 sm:p-3.5 transition relative overflow-hidden ${
                p.eliminated
                  ? 'bg-slate-950/60 border-slate-800 opacity-55'
                  : isActive
                    ? `bg-surface-900 ${palette.borderClass} ring-2 ring-amber-400/50 shadow-lg`
                    : 'bg-surface-900/85 border-slate-700/70'
              }`}
            >
              {/* Bandă superioară de culoare */}
              <div className={`absolute top-0 left-0 right-0 h-1 ${palette.bgClass}`} />

              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl ${palette.bgClass} text-white flex items-center justify-center shrink-0`}
                  >
                    {p.eliminated ? (
                      <Skull className="w-4 h-4" />
                    ) : p.isBot ? (
                      <Bot className="w-4 h-4 sm:w-5 sm:h-5" />
                    ) : (
                      <User className="w-4 h-4 sm:w-5 sm:h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-white text-xs sm:text-sm truncate flex items-center gap-1">
                      {p.nickname}
                      {isMe && (
                        <span className="hidden sm:inline text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/25 text-indigo-300 font-semibold">
                          TU
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-slate-400">
                      <span className="font-mono font-black text-sm sm:text-base text-white">
                        {p.score}
                      </span>
                      <span className="hidden sm:inline">pct</span>
                      {!p.connected && !p.isBot && (
                        <WifiOff className="w-3 h-3 text-amber-400" title="Deconectat" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Turnuri castel rămase */}
                <div className="flex flex-col items-end shrink-0">
                  <div className="flex items-center gap-0.5" title={`Turnuri castel: ${p.towersRemaining}/3`}>
                    {[0, 1, 2].map((tIdx) => (
                      <Castle
                        key={tIdx}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                          tIdx < p.towersRemaining ? 'text-amber-400' : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  {isActive && !p.eliminated && (
                    <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Activ
                    </span>
                  )}
                  {p.eliminated && (
                    <span className="mt-1 text-[10px] font-bold uppercase text-red-400">
                      Eliminat
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Banner de etapă și instrucțiune curentă */}
      <div
        className={`mb-3 px-4 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
          isMyPickTurn
            ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
            : 'bg-surface-900/90 border-slate-700/70 text-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
          <span className="px-2.5 py-0.5 rounded-lg bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 font-bold text-xs">
            {game.stageLabel}
          </span>
          <span className="font-semibold">{game.bannerText}</span>
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          {pickSecondsLeft !== null && (
            <span
              className={`inline-flex items-center gap-1 font-mono font-bold text-xs px-2.5 py-1 rounded-lg ${
                pickSecondsLeft <= 3
                  ? 'bg-red-500/25 text-red-300 animate-pulse'
                  : 'bg-slate-800 text-slate-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {pickSecondsLeft}s
            </span>
          )}

          <button
            onClick={handleLeaveConfirm}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-red-950/60 hover:text-red-300 text-slate-400 text-xs transition"
            title="Părăsește meciul"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ieși</span>
          </button>
        </div>
      </div>

      {/* 3. Layout principal: Hartă SVG + Sidebar Chat & Jurnal */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="bg-surface-900/80 border border-slate-700/70 rounded-2xl p-2.5 sm:p-4">
          <RomaniaMapSVG
            board={game.board}
            players={game.players}
            validTargets={game.validTargets}
            battleTargetId={game.battle?.targetRegionId || null}
            onSelectRegion={handleRegionClick}
          />
        </div>

        {/* Panou Chat + Jurnal */}
        <div className="bg-surface-900/90 border border-slate-700/70 rounded-2xl flex flex-col h-[300px] lg:h-[540px]">
          <div className="grid grid-cols-2 border-b border-slate-800">
            <button
              onClick={() => setSideTab('chat')}
              className={`py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                sideTab === 'chat'
                  ? 'text-white border-b-2 border-indigo-500 bg-slate-800/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Chat Meci
            </button>
            <button
              onClick={() => setSideTab('log')}
              className={`py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                sideTab === 'log'
                  ? 'text-white border-b-2 border-indigo-500 bg-slate-800/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              Jurnal ({game.eventLog?.length || 0})
            </button>
          </div>

          {sideTab === 'chat' ? (
            <>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs sm:text-sm">
                {(room.chat || []).map((msg) => (
                  <div key={msg.id} className={msg.system ? 'text-[11px] text-slate-400 italic' : ''}>
                    {msg.system ? (
                      <span>• {msg.text}</span>
                    ) : (
                      <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl px-2.5 py-1.5">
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

              <form onSubmit={handleSendChat} className="p-2.5 border-t border-slate-800 flex gap-2">
                <input
                  type="text"
                  maxLength={240}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Mesaj în meci..."
                  className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-indigo-500 focus:outline-none text-white text-xs sm:text-sm"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
              {(game.eventLog || []).map((ev) => (
                <div
                  key={ev.id}
                  className="px-2.5 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80 text-slate-300"
                >
                  {ev.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4. Modal Întrebare / Rezultat Rundă */}
      <QuestionModal
        game={game}
        myPlayerId={myPlayerId}
        clockOffsetMs={clockOffsetMs}
        onSubmitAnswer={onSubmitAnswer}
      />
    </div>
  );
}