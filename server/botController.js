// server/botController.js
import { REGIONS, ADJACENCY } from '../shared/mapData.js';

const BOT_NAMES = [
  'Vlad [Bot]',
  'Elena [Bot]',
  'Andrei [Bot]',
  'Mara [Bot]',
  'Radu [Bot]',
  'Ioana [Bot]'
];

export function pickBotName(existingNames = []) {
  const lower = new Set(existingNames.map((n) => n.toLowerCase()));
  const available = BOT_NAMES.filter((name) => !lower.has(name.toLowerCase()));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }
  return `Strateg #${Math.floor(10 + Math.random() * 89)} [Bot]`;
}

/**
 * Generează un timp de reacție realist între 3.0s și 9.0s (plafonat sub limita rundei).
 */
export function getBotReactionDelayMs(maxTimeSec) {
  const minMs = 3000;
  const maxMs = Math.min(9000, Math.max(3800, (maxTimeSec - 1.2) * 1000));
  return Math.floor(minMs + Math.random() * (maxMs - minMs));
}

/**
 * Răspuns AI la o întrebare Grilă (~65% acuratețe).
 */
export function decideBotMcqAnswer(question) {
  const accuracy = 0.65;
  if (Math.random() < accuracy) {
    return question.correctIndex;
  }
  const wrongIndices = [0, 1, 2, 3].filter((i) => i !== question.correctIndex);
  return wrongIndices[Math.floor(Math.random() * wrongIndices.length)];
}

/**
 * Răspuns AI la o întrebare Rapidă (estimare numerică realistă).
 * ~65% șansă de estimare apropiată (eroare 1%-18%), ~35% estimare mai largă (18%-55%).
 */
export function decideBotRapidAnswer(question) {
  const correct = Number(question.answer);
  const isDecimal = !Number.isInteger(correct);
  const isClose = Math.random() < 0.65;

  const spread = isClose
    ? 0.01 + Math.random() * 0.17
    : 0.18 + Math.random() * 0.37;

  const direction = Math.random() < 0.5 ? -1 : 1;

  // Tratare specială pentru numere foarte mici (ex: 0..20)
  const magnitude = Math.abs(correct) < 15 ? Math.max(3, Math.abs(correct)) : Math.abs(correct);
  let guess = correct + direction * magnitude * spread;

  // Evită valori negative dacă răspunsul corect este pozitiv (ani, populații, distanțe)
  if (correct >= 0 && guess < 0) {
    guess = Math.max(0, correct * (1 - spread * 0.5));
  }

  if (isDecimal) {
    return Number(guess.toFixed(2));
  }
  return Math.round(guess);
}

/**
 * Strategie AI pentru alegerea unui teritoriu liber în faza de extindere:
 * preferă teritorii adiacente propriilor posesiuni și cu conectivitate bună.
 */
export function chooseBotFreeRegion(board, botId, freeRegionIds) {
  if (!freeRegionIds.length) return null;

  const owned = new Set(
    REGIONS.filter((r) => board[r.id]?.ownerId === botId).map((r) => r.id)
  );

  let bestId = freeRegionIds[0];
  let bestScore = -Infinity;

  for (const regionId of freeRegionIds) {
    const neighbors = ADJACENCY[regionId] || [];
    const touchesOwned = neighbors.some((n) => owned.has(n)) ? 10 : 0;
    const degreeBonus = neighbors.length * 1.4;
    const jitter = Math.random() * 4;
    const score = touchesOwned + degreeBonus + jitter;

    if (score > bestScore) {
      bestScore = score;
      bestId = regionId;
    }
  }

  return bestId;
}

/**
 * Strategie AI pentru alegerea țintei de atac în Faza de Război:
 * preferă bazele deja avariate, liderul din clasament și teritoriile de valoare mare.
 */
export function chooseBotAttackTarget(board, players, botId, attackableIds) {
  if (!attackableIds.length) return null;

  const scoresByPlayer = Object.fromEntries(players.map((p) => [p.id, p.score]));
  const maxEnemyScore = Math.max(
    ...players.filter((p) => p.id !== botId && !p.eliminated).map((p) => p.score),
    1
  );

  let bestId = attackableIds[0];
  let bestWeight = -Infinity;

  for (const targetId of attackableIds) {
    const cell = board[targetId];
    if (!cell) continue;

    let weight = cell.points / 100;

    if (cell.isBase) {
      // Dacă un castel are deja turnuri distruse, devine prioritate mare
      weight += cell.towers === 1 ? 14 : cell.towers === 2 ? 9 : 4.5;
    }

    // Preferință moderată spre liderul clasamentului
    if (scoresByPlayer[cell.ownerId] === maxEnemyScore) {
      weight += 3;
    }

    weight += Math.random() * 5;

    if (weight > bestWeight) {
      bestWeight = weight;
      bestId = targetId;
    }
  }

  return bestId;
}