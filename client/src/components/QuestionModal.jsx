// client/src/components/QuestionModal.jsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  Swords,
  Shield,
  Delete,
  CornerDownLeft,
  Trophy,
  Timer
} from 'lucide-react';
import { PLAYER_COLORS } from '../../../shared/mapData.js';
import { soundEngine } from '../services/soundEngine.js';

function formatError(val) {
  if (!Number.isFinite(val)) return '—';
  return Number.isInteger(val) ? String(val) : val.toFixed(2);
}

function formatSec(ms) {
  if (!Number.isFinite(ms)) return '—';
  return `${(ms / 1000).toFixed(2)}s`;
}

export default function QuestionModal({
  game,
  myPlayerId,
  clockOffsetMs,
  onSubmitAnswer
}) {
  const { activeQuestion, lastResolution, phaseEndsAt, phaseDurationMs, players, battle } = game;
  const [numericInput, setNumericInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
  const lastSecondRef = useRef(null);
  const prevQuestionIdRef = useRef(null);

  const playerById = Object.fromEntries(players.map((p) => [p.id, p]));

  useEffect(() => {
    const qKey = activeQuestion ? `${game.phase}-${activeQuestion.id}` : null;
    if (qKey !== prevQuestionIdRef.current) {
      prevQuestionIdRef.current = qKey;
      setNumericInput('');
      setSubmitting(false);
      lastSecondRef.current = null;
    }
  }, [activeQuestion, game.phase]);

  useEffect(() => {
    if (!phaseEndsAt) {
      setRemainingMs(0);
      return;
    }

    const update = () => {
      const serverNow = Date.now() + clockOffsetMs;
      const left = Math.max(0, phaseEndsAt - serverNow);
      setRemainingMs(left);

      if (activeQuestion) {
        const sec = Math.ceil(left / 1000);
        if (sec > 0 && sec <= 3 && sec !== lastSecondRef.current) {
          lastSecondRef.current = sec;
          soundEngine.playTick(true);
        }
      }
    };

    update();
    const interval = setInterval(update, 80);
    return () => clearInterval(interval);
  }, [phaseEndsAt, clockOffsetMs, activeQuestion]);

  const submitNumeric = async (valStr) => {
    if (!activeQuestion || activeQuestion.hasSubmitted || !activeQuestion.isParticipant || submitting) {
      return;
    }
    const cleaned = String(valStr).replace(',', '.').trim();
    if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === '-.') return;
    if (!Number.isFinite(Number(cleaned))) return;

    soundEngine.playClick();
    setSubmitting(true);
    await onSubmitAnswer(cleaned);
    setSubmitting(false);
  };

  const submitMcq = async (idx) => {
    if (!activeQuestion || activeQuestion.hasSubmitted || !activeQuestion.isParticipant || submitting) {
      return;
    }
    soundEngine.playClick();
    setSubmitting(true);
    await onSubmitAnswer(idx);
    setSubmitting(false);
  };

  useEffect(() => {
    if (!activeQuestion || !activeQuestion.isParticipant || activeQuestion.hasSubmitted) return;

    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
        return;
      }

      if (activeQuestion.type === 'RAPID') {
        if (e.key >= '0' && e.key <= '9') {
          e.preventDefault();
          setNumericInput((prev) => (prev.length < 12 ? prev + e.key : prev));
        } else if (e.key === '.' || e.key === ',') {
          e.preventDefault();
          setNumericInput((prev) => (prev.includes('.') ? prev : prev === '' ? '0.' : prev + '.'));
        } else if (e.key === '-') {
          e.preventDefault();
          setNumericInput((prev) => (prev.startsWith('-') ? prev.slice(1) : '-' + prev));
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          setNumericInput((prev) => prev.slice(0, -1));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          submitNumeric(numericInput);
        }
      } else if (activeQuestion.type === 'MCQ') {
        const keyMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined) {
          e.preventDefault();
          submitMcq(idx);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeQuestion, numericInput, submitting]);

  const handlePadPress = (key) => {
    if (!activeQuestion?.isParticipant || activeQuestion.hasSubmitted) return;
    soundEngine.playClick();

    if (key === 'CLEAR') {
      setNumericInput('');
    } else if (key === 'BACK') {
      setNumericInput((prev) => prev.slice(0, -1));
    } else if (key === '.') {
      setNumericInput((prev) => (prev.includes('.') ? prev : prev === '' ? '0.' : prev + '.'));
    } else if (key === '-') {
      setNumericInput((prev) => (prev.startsWith('-') ? prev.slice(1) : '-' + prev));
    } else if (key === 'SUBMIT') {
      submitNumeric(numericInput);
    } else {
      setNumericInput((prev) => (prev.length < 12 ? prev + key : prev));
    }
  };

  // =========================================================================
  // 1. MODAL ÎNTREBARE ACTIVĂ
  // =========================================================================
  if (activeQuestion) {
    const totalMs = (activeQuestion.durationSec || 10) * 1000;
    const progressPct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
    const secondsDisplay = Math.ceil(remainingMs / 1000);
    const isUrgent = secondsDisplay <= 3;

    const isDuel = game.phase === 'WAR_BATTLE_MCQ' || game.phase === 'WAR_BATTLE_TIEBREAK';
    const attacker = battle ? playerById[battle.attackerId] : null;
    const defender = battle ? playerById[battle.defenderId] : null;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/78 backdrop-blur-sm">
        <div className="w-full max-w-xl bg-surface-900 border border-slate-700/90 rounded-2xl shadow-2xl overflow-hidden no-select-text">
          {/* Bară progres cronometru */}
          <div className="h-2.5 bg-slate-800 w-full overflow-hidden">
            <div
              className={`h-full transition-all duration-75 ${
                isUrgent ? 'bg-red-500' : activeQuestion.type === 'RAPID' ? 'bg-amber-400' : 'bg-indigo-500'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg ${
                    activeQuestion.type === 'RAPID'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  }`}
                >
                  {activeQuestion.type === 'RAPID'
                    ? game.phase === 'WAR_BATTLE_TIEBREAK'
                      ? 'Departajare Rapidă'
                      : game.phase === 'FINAL_TIEBREAK'
                        ? 'Departajare Finală'
                        : 'Estimare Rapidă'
                    : `Grilă · ${activeQuestion.category || 'Cultură generală'}`}
                </span>

                {!activeQuestion.isParticipant && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300">
                    <Eye className="w-3.5 h-3.5" />
                    Spectator
                  </span>
                )}
              </div>

              <div
                className={`inline-flex items-center gap-1.5 font-mono text-base font-black px-2.5 py-1 rounded-lg ${
                  isUrgent
                    ? 'bg-red-500/20 text-red-400 animate-pulse'
                    : 'bg-slate-800 text-slate-100'
                }`}
              >
                <Clock className="w-4 h-4" />
                {secondsDisplay}s
              </div>
            </div>

            {isDuel && attacker && defender && (
              <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs sm:text-sm">
                <span className={`font-bold ${PLAYER_COLORS[attacker.colorIndex]?.textClass}`}>
                  <Swords className="w-4 h-4 inline mr-1" />
                  {attacker.nickname}
                </span>
                <span className="text-slate-300 font-bold">
                  {battle.isSiege ? `Asediu ${battle.targetRegionName}` : battle.targetRegionName}
                </span>
                <span className={`font-bold ${PLAYER_COLORS[defender.colorIndex]?.textClass}`}>
                  {defender.nickname}
                  <Shield className="w-4 h-4 inline ml-1" />
                </span>
              </div>
            )}

            <h3 className="text-lg sm:text-xl font-bold text-white leading-snug mb-5">
              {activeQuestion.prompt}
            </h3>

            {activeQuestion.type === 'MCQ' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeQuestion.options.map((opt, idx) => {
                  const letter = ['A', 'B', 'C', 'D'][idx];
                  const isMyChoice = activeQuestion.hasSubmitted && activeQuestion.mySubmittedValue === idx;
                  const disabled = !activeQuestion.isParticipant || activeQuestion.hasSubmitted || submitting;

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={disabled}
                      onClick={() => submitMcq(idx)}
                      className={`text-left p-3.5 rounded-xl border flex items-center gap-3 transition ${
                        isMyChoice
                          ? 'bg-indigo-600/30 border-indigo-400 text-white shadow-lg shadow-indigo-950/50'
                          : disabled
                            ? 'bg-slate-950/50 border-slate-800 text-slate-400 cursor-default'
                            : 'bg-slate-950/80 border-slate-700 hover:border-indigo-400 hover:bg-slate-800/80 text-slate-100 active:scale-[0.99]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg font-black text-sm flex items-center justify-center shrink-0 ${
                          isMyChoice ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-indigo-300'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm sm:text-base font-medium leading-tight">{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeQuestion.type === 'RAPID' && (
              <div>
                {activeQuestion.isParticipant ? (
                  <>
                    <div className="mb-3 flex items-center justify-between px-4 py-3 rounded-xl bg-slate-950 border-2 border-amber-500/50">
                      <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                        Estimarea ta
                      </span>
                      <span className="font-mono text-2xl sm:text-3xl font-black text-amber-300 tracking-wider min-h-[36px]">
                        {activeQuestion.hasSubmitted
                          ? String(activeQuestion.mySubmittedValue)
                          : numericInput || <span className="text-slate-600">0</span>}
                      </span>
                    </div>

                    {!activeQuestion.hasSubmitted ? (
                      <>
                        <div className="grid grid-cols-3 gap-2">
                          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'BACK'].map((key) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handlePadPress(key)}
                              className="h-12 sm:h-11 rounded-xl bg-slate-800/90 hover:bg-slate-700 active:bg-slate-600 border border-slate-700 text-white font-bold text-lg flex items-center justify-center transition"
                            >
                              {key === 'BACK' ? <Delete className="w-5 h-5 text-slate-300" /> : key}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-[1fr_1fr_2fr] gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => handlePadPress('-')}
                            className="h-11 rounded-xl bg-slate-800/70 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-base transition"
                          >
                            +/-
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePadPress('CLEAR')}
                            className="h-11 rounded-xl bg-slate-800/70 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold text-xs uppercase transition"
                          >
                            Șterge
                          </button>
                          <button
                            type="button"
                            disabled={!numericInput || submitting}
                            onClick={() => handlePadPress('SUBMIT')}
                            className="h-11 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-1.5 shadow-lg shadow-amber-950/40 transition"
                          >
                            <CornerDownLeft className="w-4 h-4" />
                            Trimite (Enter)
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-sm text-center font-medium">
                        Răspuns înregistrat! Așteptăm ceilalți participanți...
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-300 text-sm text-center">
                    Asistezi ca spectator la această departajare. Răspunsurile se vor afișa imediat ce se încheie runda.
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Status participanți:</span>
              <div className="flex flex-wrap items-center gap-2">
                {activeQuestion.participants.map((pId) => {
                  const p = playerById[pId];
                  const answered = activeQuestion.answeredIds.includes(pId);
                  if (!p) return null;
                  return (
                    <span
                      key={pId}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold ${
                        answered
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${PLAYER_COLORS[p.colorIndex]?.bgClass}`}
                      />
                      {p.nickname}
                      {answered && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. MODAL REZULTATE MARI & EVIDENȚIATE PER JUCĂTOR
  // =========================================================================
  if (lastResolution) {
    const resDuration = phaseDurationMs || 6000;
    const resProgress = Math.max(0, Math.min(100, (remainingMs / resDuration) * 100));
    const resSecondsLeft = Math.ceil(remainingMs / 1000);

    const isRapidOnly =
      lastResolution.type === 'FREE_RAPID' || lastResolution.type === 'FINAL_TIEBREAK';
    const isBattleOrTie =
      lastResolution.type === 'WAR_BATTLE' || lastResolution.type === 'WAR_MCQ_TIE';

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm">
        <div className="w-full max-w-2xl bg-surface-900 border border-slate-600/80 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
          {/* Bară cronometru pentru pauza de vizualizare */}
          <div className="h-2 bg-slate-800 w-full overflow-hidden shrink-0">
            <div
              className="h-full bg-indigo-400 transition-all duration-75"
              style={{ width: `${resProgress}%` }}
            />
          </div>

          <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
            {/* =========================================================== */}
            {/* A. REZULTAT ESTIMARE RAPIDĂ (Extindere / Departajare finală) */}
            {/* =========================================================== */}
            {isRapidOnly && (() => {
              const finiteErrors = lastResolution.ranked
                .filter((r) => r.answered && Number.isFinite(r.absError))
                .map((r) => r.absError);
              const maxErr = Math.max(...finiteErrors, 1);

              return (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs uppercase tracking-wider font-extrabold text-amber-400">
                      {lastResolution.type === 'FINAL_TIEBREAK'
                        ? 'Rezultat Departajare Finală'
                        : 'Rezultate Estimare · Răspunsurile Jucătorilor'}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Continuă în {resSecondsLeft}s
                    </span>
                  </div>

                  <p className="text-sm sm:text-base text-slate-200 font-semibold leading-snug">
                    {lastResolution.prompt}
                  </p>

                  {/* Răspunsul corect mare */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-amber-400/25 to-amber-500/20 border-2 border-amber-400/60 text-center">
                    <div className="text-xs uppercase tracking-widest text-amber-200 font-bold mb-1">
                      Răspunsul Corect
                    </div>
                    <div className="text-4xl sm:text-5xl font-black font-mono text-white tracking-tight">
                      {lastResolution.correctAnswer}
                    </div>
                  </div>

                  {/* Carduri mari pentru fiecare jucător */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {lastResolution.ranked.map((entry, idx) => {
                      const palette = PLAYER_COLORS[entry.colorIndex] || PLAYER_COLORS[0];
                      const isWinner = idx === 0 && entry.answered;
                      const closenessPct = !entry.answered
                        ? 0
                        : entry.absError === 0
                          ? 100
                          : Math.max(12, Math.round((1 - entry.absError / (maxErr * 1.15)) * 100));

                      return (
                        <div
                          key={entry.playerId}
                          className={`rounded-2xl border-2 p-4 flex flex-col justify-between relative overflow-hidden ${
                            isWinner
                              ? 'bg-emerald-950/50 border-emerald-400 shadow-lg shadow-emerald-950/40'
                              : idx === 1 && entry.answered
                                ? 'bg-slate-900/90 border-indigo-400/60'
                                : 'bg-slate-950/80 border-slate-700/80'
                          }`}
                        >
                          <div className={`absolute top-0 left-0 right-0 h-1.5 ${palette.bgClass}`} />

                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                                  isWinner
                                    ? 'bg-amber-400 text-slate-950'
                                    : 'bg-slate-800 text-slate-200'
                                }`}
                              >
                                #{idx + 1}
                              </span>
                              <span className="font-bold text-white text-sm truncate">
                                {entry.nickname}
                              </span>
                            </div>
                          </div>

                          <div className="text-center my-2">
                            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                              A răspuns
                            </div>
                            {entry.answered ? (
                              <div className="text-3xl font-black font-mono text-white mt-0.5 break-all">
                                {entry.value}
                              </div>
                            ) : (
                              <div className="text-base font-extrabold text-red-400 mt-1.5">
                                TIMP EXPIRAT
                              </div>
                            )}
                          </div>

                          {/* Bară vizuală de apropiere */}
                          <div className="mt-2 space-y-1.5">
                            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isWinner ? 'bg-emerald-400' : palette.bgClass
                                }`}
                                style={{ width: `${closenessPct}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-300 font-semibold">
                                {entry.answered ? `Δ ${formatError(entry.absError)}` : '—'}
                              </span>
                              <span className="text-slate-400 font-mono">
                                {entry.answered ? formatSec(entry.responseTimeMs) : '—'}
                              </span>
                            </div>
                            {entry.picksAwarded > 0 && (
                              <div className="pt-1 text-center text-xs font-extrabold text-emerald-300">
                                +{entry.picksAwarded}{' '}
                                {entry.picksAwarded === 1 ? 'teritoriu de ales' : 'teritorii de ales'}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}

            {/* =========================================================== */}
            {/* B. REZULTAT DUEL RĂZBOI (Grilă evidențiată + eventual Rapid) */}
            {/* =========================================================== */}
            {isBattleOrTie && (() => {
              const attPalette =
                PLAYER_COLORS[
                  lastResolution.attackerColorIndex ??
                    playerById[lastResolution.attackerId]?.colorIndex ??
                    0
                ];
              const defPalette =
                PLAYER_COLORS[
                  lastResolution.defenderColorIndex ??
                    playerById[lastResolution.defenderId]?.colorIndex ??
                    1
                ];
              const mcq = lastResolution.mcqSummary;

              return (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {lastResolution.type === 'WAR_MCQ_TIE' ? (
                        <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
                      ) : lastResolution.winnerRole === 'ATTACKER' ? (
                        <Swords className="w-6 h-6 text-amber-400 shrink-0" />
                      ) : (
                        <Shield className="w-6 h-6 text-emerald-400 shrink-0" />
                      )}
                      <h3 className="text-lg sm:text-xl font-black text-white leading-snug">
                        {lastResolution.headline}
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-slate-400 shrink-0 mt-1">
                      {resSecondsLeft}s
                    </span>
                  </div>

                  {/* Carduri mari cu verdictul fiecărui duelist */}
                  {mcq && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        {
                          role: 'ATACATOR',
                          name: lastResolution.attackerName,
                          palette: attPalette,
                          choice: mcq.attackerChoice,
                          correct: mcq.attackerCorrect,
                          timeMs: mcq.attackerTimeMs
                        },
                        {
                          role: 'APĂRĂTOR',
                          name: lastResolution.defenderName,
                          palette: defPalette,
                          choice: mcq.defenderChoice,
                          correct: mcq.defenderCorrect,
                          timeMs: mcq.defenderTimeMs
                        }
                      ].map((duelist) => (
                        <div
                          key={duelist.role}
                          className={`rounded-2xl border-2 p-3.5 relative overflow-hidden ${
                            duelist.correct
                              ? 'bg-emerald-950/45 border-emerald-500/75'
                              : 'bg-red-950/35 border-red-500/60'
                          }`}
                        >
                          <div className={`absolute top-0 left-0 right-0 h-1.5 ${duelist.palette.bgClass}`} />

                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {duelist.role}
                              </div>
                              <div className="text-base font-black text-white">{duelist.name}</div>
                            </div>

                            {duelist.correct ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-xs">
                                <CheckCircle2 className="w-4 h-4" />
                                CORECT
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500 text-white font-black text-xs">
                                <XCircle className="w-4 h-4" />
                                {duelist.choice === null ? 'EXPIRAT' : 'GREȘIT'}
                              </span>
                            )}
                          </div>

                          <div className="text-sm font-bold text-slate-100 bg-slate-950/60 rounded-xl px-3 py-2 border border-slate-800/80">
                            {duelist.choice !== null ? (
                              <>
                                <span className="text-amber-300 font-black mr-1.5">
                                  {['A', 'B', 'C', 'D'][duelist.choice]}.
                                </span>
                                {mcq.options[duelist.choice]}
                              </>
                            ) : (
                              <span className="text-slate-400 italic">Nu a trimis niciun răspuns</span>
                            )}
                          </div>

                          {duelist.timeMs !== null && (
                            <div className="mt-1.5 text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                              <Timer className="w-3 h-3" />
                              Timp răspuns: {formatSec(duelist.timeMs)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Cele 4 variante Grilă cu badge-urile jucătorilor lipite direct pe opțiunea aleasă */}
                  {mcq && (
                    <div className="bg-slate-950/65 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                      <div className="text-xs sm:text-sm font-semibold text-slate-300">
                        {mcq.prompt}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {mcq.options.map((opt, idx) => {
                          const letter = ['A', 'B', 'C', 'D'][idx];
                          const isCorrectOpt = idx === mcq.correctIndex;
                          const pickedByAtt = mcq.attackerChoice === idx;
                          const pickedByDef = mcq.defenderChoice === idx;

                          return (
                            <div
                              key={idx}
                              className={`p-2.5 rounded-xl border-2 flex flex-col gap-1.5 ${
                                isCorrectOpt
                                  ? 'bg-emerald-950/60 border-emerald-400 text-white'
                                  : pickedByAtt || pickedByDef
                                    ? 'bg-red-950/45 border-red-500/70 text-red-100'
                                    : 'bg-slate-900/60 border-slate-800 text-slate-400 opacity-75'
                              }`}
                            >
                              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                                <span
                                  className={`w-6 h-6 rounded-md font-black text-xs flex items-center justify-center shrink-0 ${
                                    isCorrectOpt
                                      ? 'bg-emerald-400 text-slate-950'
                                      : pickedByAtt || pickedByDef
                                        ? 'bg-red-500 text-white'
                                        : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {letter}
                                </span>
                                <span className="leading-tight">{opt}</span>
                              </div>

                              {(pickedByAtt || pickedByDef) && (
                                <div className="flex flex-wrap gap-1.5 pl-8">
                                  {pickedByAtt && (
                                    <span
                                      className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md text-white ${attPalette.bgClass}`}
                                    >
                                      ⚔ {lastResolution.attackerName}
                                    </span>
                                  )}
                                  {pickedByDef && (
                                    <span
                                      className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md text-white ${defPalette.bgClass}`}
                                    >
                                      🛡 {lastResolution.defenderName}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Departajare Rapidă (dacă a avut loc) — carduri mari side-by-side */}
                  {lastResolution.tiebreakSummary && (
                    <div className="bg-amber-950/35 border-2 border-amber-400/50 rounded-2xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-black text-amber-300 text-sm flex items-center gap-1.5">
                          <Trophy className="w-4 h-4" />
                          Departajare Rapidă
                        </div>
                        <div className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-black font-mono text-sm">
                          Corect: {lastResolution.tiebreakSummary.correctAnswer}
                        </div>
                      </div>

                      <div className="text-xs text-slate-200">
                        {lastResolution.tiebreakSummary.prompt}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {lastResolution.tiebreakSummary.ranked.map((r, i) => {
                          const pCol = PLAYER_COLORS[r.colorIndex] || PLAYER_COLORS[0];
                          const won = i === 0 && r.answered;
                          return (
                            <div
                              key={r.playerId}
                              className={`rounded-xl border-2 p-3 relative overflow-hidden ${
                                won
                                  ? 'bg-emerald-950/55 border-emerald-400'
                                  : 'bg-slate-950/75 border-slate-700'
                              }`}
                            >
                              <div className={`absolute top-0 left-0 right-0 h-1 ${pCol.bgClass}`} />
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-white text-sm">{r.nickname}</span>
                                {won && (
                                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-400 text-slate-950">
                                    Câștigător
                                  </span>
                                )}
                              </div>
                              <div className="text-2xl font-black font-mono text-amber-200">
                                {r.answered ? r.value : 'Fără răspuns'}
                              </div>
                              {r.answered && (
                                <div className="text-xs text-slate-300 mt-1 flex items-center justify-between">
                                  <span>Distanță: Δ {formatError(r.absError)}</span>
                                  <span className="font-mono text-slate-400">
                                    {formatSec(r.responseTimeMs)}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </div>
    );
  }

  return null;
}