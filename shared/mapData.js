// shared/mapData.js
// Topologie verificată: 15 regiuni, 42 unități administrative, 31 muchii de adiacență.
// R14: Vălenii de Munte. Contur organic al României construit din muchii partajate exact.

export const MAP_VIEWBOX = '0 0 960 660';

export const PLAYER_COLORS = [
  {
    index: 0,
    id: 'blue',
    name: 'Albastru',
    fill: '#2563eb',
    fillLight: '#60a5fa',
    fillDark: '#1e3a8a',
    fillHover: '#3b82f6',
    fillBase: '#1d4ed8',
    stroke: '#93c5fd',
    bgClass: 'bg-blue-600',
    textClass: 'text-blue-400',
    borderClass: 'border-blue-500',
    badgeBg: 'bg-blue-500/20'
  },
  {
    index: 1,
    id: 'crimson',
    name: 'Roșu',
    fill: '#dc2626',
    fillLight: '#f87171',
    fillDark: '#7f1d1d',
    fillHover: '#ef4444',
    fillBase: '#b91c1c',
    stroke: '#fca5a5',
    bgClass: 'bg-red-600',
    textClass: 'text-red-400',
    borderClass: 'border-red-500',
    badgeBg: 'bg-red-500/20'
  },
  {
    index: 2,
    id: 'emerald',
    name: 'Verde',
    fill: '#059669',
    fillLight: '#34d399',
    fillDark: '#064e3b',
    fillHover: '#10b981',
    fillBase: '#047857',
    stroke: '#6ee7b7',
    bgClass: 'bg-emerald-600',
    textClass: 'text-emerald-400',
    borderClass: 'border-emerald-500',
    badgeBg: 'bg-emerald-500/20'
  }
];

// ============================================================================
// Noduri de joncțiune și frontiere organice (0 spații goale, 0 suprapuneri)
// ============================================================================
const J = {
  // Granița exterioară a României (în sens orar)
  O_03_02: [92, 336],
  O_02_01: [204, 134],
  O_01_07: [486, 62],
  O_07_08: [674, 146],
  O_08_09: [750, 306],
  O_09_15: [794, 400],
  O_15_13: [704, 586],
  O_13_12: [526, 606],
  O_12_11: [418, 598],
  O_11_10: [316, 612],
  O_10_03: [186, 510],

  // Joncțiuni interne între regiuni
  I_01_02_04: [278, 188],
  I_01_04_07: [476, 158],
  I_02_04_05: [286, 272],
  I_02_03_05: [212, 346],
  I_03_05_10: [238, 446],
  I_04_05_06: [438, 286],
  I_04_06_07: [516, 224],
  I_06_07_08: [586, 232],
  I_06_08_09: [594, 316],
  I_05_10_11: [326, 466],
  I_05_11_12: [418, 434],
  I_05_06_12: [462, 396],
  I_06_12_14: [540, 408],
  I_06_09_14: [612, 376],
  I_09_14_15: [722, 424],
  I_12_13_14: [550, 498],
  I_13_14_15: [696, 514]
};

// Segmente de frontieră (exterioare + cele 31 interne)
const E = {
  // Granițe exterioare (în sens orar)
  OUT_01: [J.O_02_01, [224, 106], [262, 86], [308, 72], [358, 64], [404, 74], [448, 76], J.O_01_07],
  OUT_02: [J.O_03_02, [104, 294], [122, 250], [148, 206], [174, 162], J.O_02_01],
  OUT_03: [J.O_10_03, [152, 498], [118, 476], [88, 446], [66, 408], [62, 372], [74, 348], J.O_03_02],
  OUT_07: [J.O_01_07, [530, 54], [576, 46], [616, 66], [648, 102], J.O_07_08],
  OUT_08: [J.O_07_08, [704, 186], [728, 228], [744, 268], J.O_08_09],
  OUT_09: [J.O_08_09, [758, 344], [774, 376], J.O_09_15],
  OUT_15: [
    J.O_09_15,
    [838, 392],
    [876, 406],
    [886, 434],
    [860, 456],
    [834, 484],
    [818, 516],
    [810, 548],
    [800, 578],
    [754, 580],
    J.O_15_13
  ],
  OUT_13: [J.O_15_13, [656, 594], [608, 604], [566, 608], J.O_13_12],
  OUT_12: [J.O_13_12, [484, 610], [446, 604], J.O_12_11],
  OUT_11: [J.O_12_11, [382, 606], [344, 614], J.O_11_10],
  OUT_10: [J.O_11_10, [276, 604], [240, 584], [214, 558], [198, 526], J.O_10_03],

  // Cele 31 frontiere interne
  B_01_07: [J.O_01_07, [486, 112], J.I_01_04_07],
  B_01_04: [J.I_01_04_07, [426, 166], [362, 174], [316, 182], J.I_01_02_04],
  B_01_02: [J.I_01_02_04, [242, 164], J.O_02_01],
  B_02_04: [J.I_01_02_04, [276, 228], J.I_02_04_05],
  B_02_05: [J.I_02_04_05, [254, 312], J.I_02_03_05],
  B_02_03: [J.I_02_03_05, [154, 338], J.O_03_02],
  B_03_05: [J.I_02_03_05, [232, 396], J.I_03_05_10],
  B_03_10: [J.I_03_05_10, [216, 480], J.O_10_03],
  B_04_07: [J.I_01_04_07, [502, 192], J.I_04_06_07],
  B_04_06: [J.I_04_06_07, [478, 258], J.I_04_05_06],
  B_04_05: [J.I_04_05_06, [364, 282], J.I_02_04_05],
  B_05_06: [J.I_04_05_06, [446, 342], J.I_05_06_12],
  B_05_12: [J.I_05_06_12, [440, 416], J.I_05_11_12],
  B_05_11: [J.I_05_11_12, [372, 452], J.I_05_10_11],
  B_05_10: [J.I_05_10_11, [282, 458], J.I_03_05_10],
  B_06_07: [J.I_04_06_07, [552, 226], J.I_06_07_08],
  B_06_08: [J.I_06_07_08, [586, 274], J.I_06_08_09],
  B_06_09: [J.I_06_08_09, [606, 346], J.I_06_09_14],
  B_06_14: [J.I_06_09_14, [576, 394], J.I_06_12_14],
  B_06_12: [J.I_06_12_14, [500, 404], J.I_05_06_12],
  B_07_08: [J.O_07_08, [632, 194], J.I_06_07_08],
  B_08_09: [J.O_08_09, [672, 314], J.I_06_08_09],
  B_09_15: [J.O_09_15, [756, 414], J.I_09_14_15],
  B_09_14: [J.I_09_14_15, [666, 402], J.I_06_09_14],
  B_10_11: [J.I_05_10_11, [322, 538], J.O_11_10],
  B_11_12: [J.I_05_11_12, [422, 518], J.O_12_11],
  B_12_14: [J.I_06_12_14, [548, 452], J.I_12_13_14],
  B_12_13: [J.I_12_13_14, [536, 552], J.O_13_12],
  B_13_14: [J.I_12_13_14, [624, 504], J.I_13_14_15],
  B_13_15: [J.I_13_14_15, [702, 550], J.O_15_13],
  B_14_15: [J.I_09_14_15, [710, 468], J.I_13_14_15]
};

function rev(seg) {
  return [...seg].reverse();
}

function stitchToPath(segments) {
  const pts = [];
  for (const seg of segments) {
    for (let i = 0; i < seg.length; i++) {
      const [x, y] = seg[i];
      const prev = pts[pts.length - 1];
      if (!prev || prev[0] !== x || prev[1] !== y) {
        pts.push([x, y]);
      }
    }
  }
  if (pts.length > 1) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) {
      pts.pop();
    }
  }
  return pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ') + ' Z';
}

// Conturul exterior complet al României pentru umbră și efect de bordură 3D
export const ROMANIA_OUTLINE_PATH = stitchToPath([
  E.OUT_01,
  E.OUT_07,
  E.OUT_08,
  E.OUT_09,
  E.OUT_15,
  E.OUT_13,
  E.OUT_12,
  E.OUT_11,
  E.OUT_10,
  E.OUT_03,
  E.OUT_02
]);

export const REGIONS = [
  {
    id: 'R01',
    name: 'Maramureș',
    shortName: 'Maramureș',
    counties: ['SM', 'MM', 'SJ'],
    neighbors: ['R02', 'R04', 'R07'],
    labelX: 356,
    labelY: 124,
    path: stitchToPath([E.OUT_01, E.B_01_07, E.B_01_04, E.B_01_02])
  },
  {
    id: 'R02',
    name: 'Crișana',
    shortName: 'Crișana',
    counties: ['BH', 'AR'],
    neighbors: ['R01', 'R03', 'R04', 'R05'],
    labelX: 196,
    labelY: 254,
    path: stitchToPath([E.OUT_02, rev(E.B_01_02), E.B_02_04, E.B_02_05, E.B_02_03])
  },
  {
    id: 'R03',
    name: 'Banat',
    shortName: 'Banat',
    counties: ['TM', 'CS'],
    neighbors: ['R02', 'R05', 'R10'],
    labelX: 148,
    labelY: 422,
    path: stitchToPath([E.OUT_03, rev(E.B_02_03), E.B_03_05, E.B_03_10])
  },
  {
    id: 'R04',
    name: 'Transilvania Nord',
    shortName: 'Transilv. N',
    counties: ['CJ', 'BN', 'MS'],
    neighbors: ['R01', 'R02', 'R05', 'R06', 'R07'],
    labelX: 392,
    labelY: 228,
    path: stitchToPath([rev(E.B_01_04), E.B_04_07, E.B_04_06, E.B_04_05, rev(E.B_02_04)])
  },
  {
    id: 'R05',
    name: 'Transilvania Vest',
    shortName: 'Transilv. V',
    counties: ['AB', 'HD', 'SB'],
    neighbors: ['R02', 'R03', 'R04', 'R06', 'R10', 'R11', 'R12'],
    labelX: 336,
    labelY: 372,
    path: stitchToPath([
      rev(E.B_04_05),
      E.B_05_06,
      E.B_05_12,
      E.B_05_11,
      E.B_05_10,
      rev(E.B_03_05),
      rev(E.B_02_05)
    ])
  },
  {
    id: 'R06',
    name: 'Transilvania Est',
    shortName: 'Transilv. E',
    counties: ['HR', 'CV', 'BV'],
    neighbors: ['R04', 'R05', 'R07', 'R08', 'R09', 'R12', 'R14'],
    labelX: 526,
    labelY: 322,
    path: stitchToPath([
      E.B_06_07,
      E.B_06_08,
      E.B_06_09,
      E.B_06_14,
      E.B_06_12,
      rev(E.B_05_06),
      rev(E.B_04_06)
    ])
  },
  {
    id: 'R07',
    name: 'Bucovina & Moldova N',
    shortName: 'Bucovina',
    counties: ['SV', 'BT'],
    neighbors: ['R01', 'R04', 'R06', 'R08'],
    labelX: 572,
    labelY: 146,
    path: stitchToPath([E.OUT_07, E.B_07_08, rev(E.B_06_07), rev(E.B_04_07), rev(E.B_01_07)])
  },
  {
    id: 'R08',
    name: 'Moldova Centru',
    shortName: 'Moldova C',
    counties: ['IS', 'NT', 'VS'],
    neighbors: ['R06', 'R07', 'R09'],
    labelX: 664,
    labelY: 252,
    path: stitchToPath([E.OUT_08, E.B_08_09, rev(E.B_06_08), rev(E.B_07_08)])
  },
  {
    id: 'R09',
    name: 'Moldova Sud',
    shortName: 'Moldova S',
    counties: ['BC', 'VN', 'GL'],
    neighbors: ['R06', 'R08', 'R14', 'R15'],
    labelX: 684,
    labelY: 364,
    path: stitchToPath([E.OUT_09, E.B_09_15, E.B_09_14, rev(E.B_06_09), rev(E.B_08_09)])
  },
  {
    id: 'R10',
    name: 'Oltenia Vest',
    shortName: 'Oltenia V',
    counties: ['MH', 'GJ', 'DJ'],
    neighbors: ['R03', 'R05', 'R11'],
    labelX: 262,
    labelY: 534,
    path: stitchToPath([rev(E.B_03_10), rev(E.B_05_10), E.B_10_11, E.OUT_10])
  },
  {
    id: 'R11',
    name: 'Oltenia Est',
    shortName: 'Oltenia E',
    counties: ['VL', 'OT'],
    neighbors: ['R05', 'R10', 'R12'],
    labelX: 372,
    labelY: 528,
    path: stitchToPath([rev(E.B_10_11), rev(E.B_05_11), E.B_11_12, E.OUT_11])
  },
  {
    id: 'R12',
    name: 'Muntenia Vest',
    shortName: 'Muntenia V',
    counties: ['AG', 'DB', 'TR'],
    neighbors: ['R05', 'R06', 'R11', 'R13', 'R14'],
    labelX: 484,
    labelY: 512,
    path: stitchToPath([
      rev(E.B_11_12),
      rev(E.B_05_12),
      rev(E.B_06_12),
      E.B_12_14,
      E.B_12_13,
      E.OUT_12
    ])
  },
  {
    id: 'R13',
    name: 'București-Ilfov & Sud',
    shortName: 'București',
    counties: ['B', 'IF', 'GR', 'CL'],
    neighbors: ['R12', 'R14', 'R15'],
    labelX: 616,
    labelY: 556,
    path: stitchToPath([rev(E.B_12_13), E.B_13_14, E.B_13_15, E.OUT_13])
  },
  {
    id: 'R14',
    name: 'Vălenii de Munte',
    shortName: 'Vălenii de M.',
    counties: ['PH', 'BZ', 'BR', 'IL'],
    neighbors: ['R06', 'R09', 'R12', 'R13', 'R15'],
    labelX: 628,
    labelY: 452,
    path: stitchToPath([
      rev(E.B_12_14),
      rev(E.B_06_14),
      rev(E.B_09_14),
      E.B_14_15,
      rev(E.B_13_14)
    ])
  },
  {
    id: 'R15',
    name: 'Dobrogea',
    shortName: 'Dobrogea',
    counties: ['TL', 'CT'],
    neighbors: ['R09', 'R13', 'R14'],
    labelX: 778,
    labelY: 498,
    path: stitchToPath([rev(E.B_09_15), E.OUT_15, rev(E.B_13_15), rev(E.B_14_15)])
  }
];

export const REGION_MAP = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

export const ADJACENCY = Object.fromEntries(
  REGIONS.map((r) => [r.id, r.neighbors])
);

export function areAdjacent(regionIdA, regionIdB) {
  const list = ADJACENCY[regionIdA];
  return Array.isArray(list) && list.includes(regionIdB);
}

/**
 * Generează toate tripletele valide de 3 baze neadiacente între ele (146 de combinații).
 */
export function getValidBaseTriplets() {
  const ids = REGIONS.map((r) => r.id);
  const triplets = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      if (areAdjacent(ids[i], ids[j])) continue;
      for (let k = j + 1; k < ids.length; k++) {
        if (areAdjacent(ids[i], ids[k]) || areAdjacent(ids[j], ids[k])) continue;
        triplets.push([ids[i], ids[j], ids[k]]);
      }
    }
  }
  return triplets;
}

const CACHED_TRIPLETS = getValidBaseTriplets();

export function pickRandomBaseTriplet() {
  const chosen = [...CACHED_TRIPLETS[Math.floor(Math.random() * CACHED_TRIPLETS.length)]];
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return chosen;
}

export function getFreeRegions(board) {
  return REGIONS.filter((r) => !board[r.id]?.ownerId).map((r) => r.id);
}

export function getAttackableRegions(board, attackerId) {
  const ownedIds = REGIONS.filter((r) => board[r.id]?.ownerId === attackerId).map((r) => r.id);
  const targets = new Set();

  for (const ownedId of ownedIds) {
    for (const neighborId of ADJACENCY[ownedId]) {
      const cell = board[neighborId];
      if (cell && cell.ownerId && cell.ownerId !== attackerId) {
        targets.add(neighborId);
      }
    }
  }

  return Array.from(targets);
}