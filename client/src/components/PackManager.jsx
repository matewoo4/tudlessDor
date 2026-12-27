// client/src/components/PackManager.jsx
import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  Download,
  Upload,
  Copy,
  Save,
  AlertTriangle,
  CheckCircle2,
  ListChecks,
  Hash,
  FileJson
} from 'lucide-react';
import {
  QUESTION_CATEGORIES,
  RECOMMENDED_MIN_MCQ,
  RECOMMENDED_MIN_RAPID,
  validateQuestionPack
} from '../../../shared/demoPack.js';
import {
  saveCustomPack,
  deleteCustomPack,
  duplicatePack,
  exportPackAsJson,
  importPackFromJsonText
} from '../services/packStorage.js';
import { soundEngine } from '../services/soundEngine.js';

function createEmptyDraft() {
  return {
    id: null,
    name: '',
    description: '',
    isBuiltIn: false,
    mcq: [
      {
        id: `mcq-${Date.now()}-1`,
        prompt: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        category: 'Cultură generală'
      }
    ],
    rapid: [
      {
        id: `rap-${Date.now()}-1`,
        prompt: '',
        answer: ''
      }
    ]
  };
}

export default function PackManager({ packs, onPacksUpdated, onBack }) {
  const [editingDraft, setEditingDraft] = useState(null);
  const [activeTab, setActiveTab] = useState('mcq'); // 'mcq' | 'rapid'
  const [feedback, setFeedback] = useState(null); // { type: 'error' | 'success', messages: [] }
  const fileInputRef = useRef(null);

  const liveValidation = useMemo(() => {
    if (!editingDraft) return null;
    return validateQuestionPack(editingDraft);
  }, [editingDraft]);

  const handleStartCreate = () => {
    soundEngine.playClick();
    setFeedback(null);
    setActiveTab('mcq');
    setEditingDraft(createEmptyDraft());
  };

  const handleStartEdit = (pack) => {
    soundEngine.playClick();
    setFeedback(null);
    setActiveTab('mcq');
    // Clonare profundă pentru editare sigură
    setEditingDraft({
      ...pack,
      mcq: pack.mcq.map((q) => ({ ...q, options: [...q.options] })),
      rapid: pack.rapid.map((q) => ({ ...q, answer: String(q.answer) }))
    });
  };

  const handleDuplicate = (pack) => {
    soundEngine.playClick();
    const res = duplicatePack(pack);
    if (res.ok) {
      onPacksUpdated(res.allPacks);
      setFeedback({ type: 'success', messages: [`Pachetul „${res.pack.name}” a fost creat prin clonare.`] });
    }
  };

  const handleDelete = (pack) => {
    if (pack.isBuiltIn) return;
    if (!window.confirm(`Sigur vrei să ștergi pachetul „${pack.name}”?`)) return;
    soundEngine.playClick();
    const res = deleteCustomPack(pack.id);
    if (res.ok) {
      onPacksUpdated(res.allPacks);
      setFeedback({ type: 'success', messages: [`Pachetul „${pack.name}” a fost șters.`] });
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const res = importPackFromJsonText(text);
      if (!res.ok) {
        setFeedback({ type: 'error', messages: res.errors });
        return;
      }
      soundEngine.playCorrect();
      onPacksUpdated(res.allPacks);
      setFeedback({
        type: 'success',
        messages: [
          `Pachetul „${res.pack.name}” a fost importat (${res.pack.mcq.length} Grilă, ${res.pack.rapid.length} Rapide).`,
          ...(res.warnings || [])
        ]
      });
    } catch {
      setFeedback({ type: 'error', messages: ['Eroare la citirea fișierului JSON.'] });
    }
  };

  const handleSaveDraft = () => {
    if (!editingDraft) return;
    const res = saveCustomPack(editingDraft);
    if (!res.ok) {
      soundEngine.playWrong();
      setFeedback({ type: 'error', messages: res.errors });
      return;
    }
    soundEngine.playCorrect();
    onPacksUpdated(res.allPacks);
    setEditingDraft(null);
    setFeedback({
      type: 'success',
      messages: [
        `Pachetul „${res.pack.name}” a fost salvat cu succes!`,
        ...(res.warnings || [])
      ]
    });
  };

  // Mutatoare întrebări în editor
  const addMcqQuestion = () => {
    soundEngine.playClick();
    setEditingDraft((prev) => ({
      ...prev,
      mcq: [
        ...prev.mcq,
        {
          id: `mcq-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          prompt: '',
          options: ['', '', '', ''],
          correctIndex: 0,
          category: 'Cultură generală'
        }
      ]
    }));
  };

  const updateMcqField = (idx, field, value) => {
    setEditingDraft((prev) => {
      const next = [...prev.mcq];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, mcq: next };
    });
  };

  const updateMcqOption = (qIdx, optIdx, value) => {
    setEditingDraft((prev) => {
      const next = [...prev.mcq];
      const options = [...next[qIdx].options];
      options[optIdx] = value;
      next[qIdx] = { ...next[qIdx], options };
      return { ...prev, mcq: next };
    });
  };

  const removeMcqQuestion = (idx) => {
    soundEngine.playClick();
    setEditingDraft((prev) => ({
      ...prev,
      mcq: prev.mcq.filter((_, i) => i !== idx)
    }));
  };

  const addRapidQuestion = () => {
    soundEngine.playClick();
    setEditingDraft((prev) => ({
      ...prev,
      rapid: [
        ...prev.rapid,
        {
          id: `rap-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          prompt: '',
          answer: ''
        }
      ]
    }));
  };

  const updateRapidField = (idx, field, value) => {
    setEditingDraft((prev) => {
      const next = [...prev.rapid];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, rapid: next };
    });
  };

  const removeRapidQuestion = (idx) => {
    soundEngine.playClick();
    setEditingDraft((prev) => ({
      ...prev,
      rapid: prev.rapid.filter((_, i) => i !== idx)
    }));
  };

  // =========================================================================
  // VEDERE EDITOR DE PACHET
  // =========================================================================
  if (editingDraft) {
    const mcqCount = editingDraft.mcq.length;
    const rapidCount = editingDraft.rapid.length;

    return (
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <button
            onClick={() => {
              soundEngine.playClick();
              setEditingDraft(null);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-sm font-medium transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Înapoi la pachete
          </button>

          <button
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-900/40 transition"
          >
            <Save className="w-4 h-4" />
            Salvează Pachetul
          </button>
        </div>

        {feedback && (
          <div
            className={`mb-5 p-4 rounded-xl border text-sm space-y-1 ${
              feedback.type === 'error'
                ? 'bg-red-950/50 border-red-500/50 text-red-200'
                : 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200'
            }`}
          >
            {feedback.messages.map((m, i) => (
              <div key={i}>{m}</div>
            ))}
          </div>
        )}

        {/* Metadata Pachet */}
        <div className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-5 mb-5">
          <h2 className="text-lg font-bold text-white mb-4">
            {editingDraft.id ? 'Editare pachet de întrebări' : 'Pachet nou de întrebări'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Nume pachet *
              </label>
              <input
                type="text"
                maxLength={80}
                value={editingDraft.name}
                onChange={(e) => setEditingDraft((p) => ({ ...p, name: e.target.value }))}
                placeholder="ex: Trivia Gașca Noastră, Istorie, Fotbal..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-indigo-500 focus:outline-none text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Descriere (opțional)
              </label>
              <input
                type="text"
                maxLength={200}
                value={editingDraft.description}
                onChange={(e) => setEditingDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Scurtă descriere a tematicii..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-indigo-500 focus:outline-none text-white"
              />
            </div>
          </div>

          {/* Contoare și avertismente live */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium ${
                mcqCount >= RECOMMENDED_MIN_MCQ
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              Grilă: {mcqCount} (recomandat {RECOMMENDED_MIN_MCQ}+)
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium ${
                rapidCount >= RECOMMENDED_MIN_RAPID
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              Rapide: {rapidCount} (recomandat {RECOMMENDED_MIN_RAPID}+)
            </span>

            {liveValidation?.warnings?.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-amber-300/90">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Întrebările se vor recicla ordonat dacă se termină în timpul meciului.
              </span>
            )}
          </div>
        </div>

        {/* Tab-uri Grilă / Rapide */}
        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={() => setActiveTab('mcq')}
            className={`px-4 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center gap-2 transition ${
              activeTab === 'mcq'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                : 'bg-surface-900 text-slate-300 hover:bg-slate-800 border border-slate-700/60'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            Întrebări Grilă ({mcqCount})
          </button>

          <button
            onClick={() => setActiveTab('rapid')}
            className={`px-4 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center gap-2 transition ${
              activeTab === 'rapid'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                : 'bg-surface-900 text-slate-300 hover:bg-slate-800 border border-slate-700/60'
            }`}
          >
            <Hash className="w-4 h-4" />
            Întrebări Rapide / Estimare ({rapidCount})
          </button>
        </div>

        {/* Lista de întrebări Grilă */}
        {activeTab === 'mcq' && (
          <div className="space-y-4">
            {editingDraft.mcq.map((q, qIdx) => (
              <div
                key={q.id}
                className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    Întrebare Grilă #{qIdx + 1}
                  </span>

                  <div className="flex items-center gap-2">
                    <select
                      value={q.category || 'Cultură generală'}
                      onChange={(e) => updateMcqField(qIdx, 'category', e.target.value)}
                      className="text-xs bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      {QUESTION_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => removeMcqQuestion(qIdx)}
                      title="Șterge întrebarea"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={q.prompt}
                  onChange={(e) => updateMcqField(qIdx, 'prompt', e.target.value)}
                  placeholder="Scrie enunțul întrebării..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-indigo-500 focus:outline-none text-white text-sm mb-3 resize-none"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = q.correctIndex === optIdx;
                    const letter = ['A', 'B', 'C', 'D'][optIdx];
                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center gap-2 p-2 rounded-xl border transition ${
                          isCorrect
                            ? 'bg-emerald-950/40 border-emerald-500/60'
                            : 'bg-slate-950/60 border-slate-700/80'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateMcqField(qIdx, 'correctIndex', optIdx)}
                          title="Marchează drept răspuns corect"
                          className={`w-8 h-8 rounded-lg font-bold text-xs shrink-0 flex items-center justify-center transition ${
                            isCorrect
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {letter}
                        </button>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => updateMcqOption(qIdx, optIdx, e.target.value)}
                          placeholder={`Varianta ${letter}...`}
                          className="w-full bg-transparent text-sm text-white focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Click pe litera A/B/C/D pentru a selecta varianta corectă (evidențiată cu verde).
                </p>
              </div>
            ))}

            <button
              onClick={addMcqQuestion}
              className="w-full py-3 rounded-xl border border-dashed border-slate-600 hover:border-indigo-400 text-slate-300 hover:text-indigo-300 font-medium text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <Plus className="w-4 h-4" />
              Adaugă întrebare Grilă
            </button>
          </div>
        )}

        {/* Lista de întrebări Rapide */}
        {activeTab === 'rapid' && (
          <div className="space-y-4">
            {editingDraft.rapid.map((q, qIdx) => (
              <div
                key={q.id}
                className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Întrebare Rapidă #{qIdx + 1}
                  </span>
                  <button
                    onClick={() => removeRapidQuestion(qIdx)}
                    title="Șterge întrebarea"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-3">
                  <input
                    type="text"
                    value={q.prompt}
                    onChange={(e) => updateRapidField(qIdx, 'prompt', e.target.value)}
                    placeholder="ex: În ce an a fost fondat orașul...?"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-amber-500 focus:outline-none text-white text-sm"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={q.answer}
                    onChange={(e) => updateRapidField(qIdx, 'answer', e.target.value)}
                    placeholder="Număr exact (ex: 1989)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-amber-500/40 focus:border-amber-400 focus:outline-none text-amber-200 font-mono text-sm"
                  />
                </div>
              </div>
            ))}

            <button
              onClick={addRapidQuestion}
              className="w-full py-3 rounded-xl border border-dashed border-slate-600 hover:border-amber-400 text-slate-300 hover:text-amber-300 font-medium text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <Plus className="w-4 h-4" />
              Adaugă întrebare Rapidă (Estimare)
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VEDERE LISTĂ PACHETE
  // =========================================================================
  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundEngine.playClick();
              onBack();
            }}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-sm font-medium transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Acasă
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">Pachetele mele de întrebări</h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Salvate local în browser · Creează, editează sau schimbă pachete JSON cu prietenii
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium transition"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>

          <button
            onClick={handleStartCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-900/40 transition"
          >
            <Plus className="w-4 h-4" />
            Pachet Nou
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-5 p-4 rounded-xl border text-sm space-y-1 ${
            feedback.type === 'error'
              ? 'bg-red-950/50 border-red-500/50 text-red-200'
              : 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {feedback.messages.map((m, i) => (
            <div key={i} className="flex items-start gap-2">
              {feedback.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{m}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {packs.map((pack) => {
          const lowMcq = pack.mcq.length < RECOMMENDED_MIN_MCQ;
          const lowRapid = pack.rapid.length < RECOMMENDED_MIN_RAPID;

          return (
            <div
              key={pack.id}
              className="bg-surface-900/90 border border-slate-700/70 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-slate-600 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <h3 className="text-base font-bold text-white leading-snug">{pack.name}</h3>
                  {pack.isBuiltIn ? (
                    <span className="shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      Preîncărcat
                    </span>
                  ) : (
                    <span className="shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Custom
                    </span>
                  )}
                </div>

                {pack.description && (
                  <p className="text-xs text-slate-400 mb-3 line-clamp-2">{pack.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-medium">
                    Grilă: <strong className="text-indigo-300">{pack.mcq.length}</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-medium">
                    Rapide: <strong className="text-amber-300">{pack.rapid.length}</strong>
                  </span>
                  {(lowMcq || lowRapid) && (
                    <span className="inline-flex items-center gap-1 text-amber-400 text-[11px]">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Set mic (reciclare activă)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800">
                {!pack.isBuiltIn && (
                  <button
                    onClick={() => handleStartEdit(pack)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-semibold transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editează
                  </button>
                )}

                <button
                  onClick={() => handleDuplicate(pack)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Clonează
                </button>

                <button
                  onClick={() => {
                    soundEngine.playClick();
                    exportPackAsJson(pack);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON
                </button>

                {!pack.isBuiltIn && (
                  <button
                    onClick={() => handleDelete(pack)}
                    className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 text-xs font-medium transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Șterge
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Format JSON de referință */}
      <div className="mt-6 bg-surface-900/60 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400 flex items-start gap-3">
        <FileJson className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-200">Sfat rapid pentru pachete JSON:</strong> Poți da{' '}
          <em>Export JSON</em> pe pachetul Demo pentru a vedea structura exactă, apoi îl poți edita
          sau completa cu propriile întrebări și reimporta instant cu <em>Import JSON</em>.
        </div>
      </div>
    </div>
  );
}