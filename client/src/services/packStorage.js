// client/src/services/packStorage.js
import { DEMO_PACK, validateQuestionPack } from '../../../shared/demoPack.js';

const STORAGE_KEY = 'territoria_custom_packs_v1';

function readCustomPacks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomPacks(packs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(packs));
}

/**
 * Returnează pachetul Demo preîncărcat urmat de toate pachetele custom salvate local.
 */
export function loadAllPacks() {
  const custom = readCustomPacks().filter((p) => p && p.id && p.id !== DEMO_PACK.id);
  return [DEMO_PACK, ...custom];
}

export function getPackById(packId) {
  return loadAllPacks().find((p) => p.id === packId) || DEMO_PACK;
}

/**
 * Salvează (creează sau actualizează) un pachet custom după validare strictă.
 */
export function saveCustomPack(packDraft) {
  const result = validateQuestionPack({ ...packDraft, isBuiltIn: false });
  if (!result.valid) {
    return { ok: false, errors: result.errors, warnings: result.warnings, pack: null };
  }

  const sanitized = {
    ...result.sanitized,
    id:
      packDraft.id && packDraft.id !== DEMO_PACK.id
        ? packDraft.id
        : `pack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    isBuiltIn: false,
    updatedAt: new Date().toISOString()
  };

  const existing = readCustomPacks();
  const idx = existing.findIndex((p) => p.id === sanitized.id);
  if (idx >= 0) {
    existing[idx] = sanitized;
  } else {
    existing.unshift(sanitized);
  }

  writeCustomPacks(existing);
  return {
    ok: true,
    errors: [],
    warnings: result.warnings,
    pack: sanitized,
    allPacks: [DEMO_PACK, ...existing]
  };
}

export function deleteCustomPack(packId) {
  if (packId === DEMO_PACK.id) {
    return { ok: false, error: 'Pachetul Demo preîncărcat nu poate fi șters.' };
  }
  const next = readCustomPacks().filter((p) => p.id !== packId);
  writeCustomPacks(next);
  return { ok: true, allPacks: [DEMO_PACK, ...next] };
}

export function duplicatePack(sourcePack) {
  const clone = {
    ...sourcePack,
    id: `pack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${sourcePack.name} (Copie)`.slice(0, 80),
    isBuiltIn: false,
    updatedAt: new Date().toISOString(),
    mcq: (sourcePack.mcq || []).map((q, idx) => ({
      ...q,
      id: `mcq-${Date.now()}-${idx}`
    })),
    rapid: (sourcePack.rapid || []).map((q, idx) => ({
      ...q,
      id: `rap-${Date.now()}-${idx}`
    }))
  };
  return saveCustomPack(clone);
}

export function exportPackAsJson(pack) {
  const exportObj = {
    schemaVersion: 1,
    name: pack.name,
    description: pack.description || '',
    mcq: pack.mcq,
    rapid: pack.rapid
  };
  const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = String(pack.name || 'pachet-territoria')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  a.href = url;
  a.download = `${slug || 'pachet-territoria'}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importPackFromJsonText(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, errors: ['Fișierul nu conține JSON valid.'], warnings: [] };
  }

  return saveCustomPack({
    ...parsed,
    id: undefined,
    isBuiltIn: false
  });
}