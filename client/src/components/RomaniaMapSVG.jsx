// client/src/components/RomaniaMapSVG.jsx
import React, { useState } from 'react';
import {
  REGIONS,
  MAP_VIEWBOX,
  ROMANIA_OUTLINE_PATH,
  PLAYER_COLORS
} from '../../../shared/mapData.js';

/**
 * Cetate medievală stilizată cu 3 turnuri, poartă și steaguri în culoarea jucătorului.
 * Turnurile doborâte apar ca ruine întunecate.
 */
function MedievalCastle({ x, y, towers, flagColor }) {
  const towerPositions = [
    { dx: -15, h: 17, w: 9 },
    { dx: 0, h: 22, w: 11 }, // Turnul central mai înalt
    { dx: 15, h: 17, w: 9 }
  ];

  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      {/* Umbră sub cetate */}
      <ellipse cx="0" cy="7" rx="26" ry="5.5" fill="rgba(2, 6, 23, 0.65)" />

      {/* Zidul de legătură dintre turnuri */}
      <rect
        x="-18"
        y="-6"
        width="36"
        height="12"
        rx="1.5"
        fill="#cbd5e1"
        stroke="#0f172a"
        strokeWidth="1.2"
      />
      {/* Poarta cetății */}
      <path
        d="M -4 6 L -4 0 A 4 4 0 0 1 4 0 L 4 6 Z"
        fill="#1e293b"
        stroke="#0f172a"
        strokeWidth="0.9"
      />

      {/* Cele 3 turnuri */}
      {towerPositions.map((t, idx) => {
        const standing = idx < towers;
        const topY = 6 - t.h;
        const halfW = t.w / 2;

        if (!standing) {
          // Turn distrus (ruină)
          return (
            <g key={idx} transform={`translate(${t.dx}, 0)`}>
              <path
                d={`M ${-halfW} 6 L ${-halfW} -2 L ${-halfW + 3} -5 L 0 -1 L ${halfW - 2} -4 L ${halfW} 0 L ${halfW} 6 Z`}
                fill="#334155"
                stroke="#0f172a"
                strokeWidth="1.1"
              />
            </g>
          );
        }

        return (
          <g key={idx} transform={`translate(${t.dx}, 0)`}>
            {/* Corpul turnului din piatră */}
            <rect
              x={-halfW}
              y={topY}
              width={t.w}
              height={t.h}
              rx="1"
              fill="#f1f5f9"
              stroke="#0f172a"
              strokeWidth="1.2"
            />
            {/* Crenele */}
            <rect x={-halfW - 1} y={topY - 3} width={t.w + 2} height={3.5} fill="#e2e8f0" stroke="#0f172a" strokeWidth="1" />
            {/* Fereastră îngustă */}
            <rect x="-1.2" y={topY + 4} width="2.4" height="4.5" rx="1" fill="#1e293b" />
            {/* Catarg + steag în culoarea proprietarului */}
            <line x1="0" y1={topY - 3} x2="0" y2={topY - 11} stroke="#f8fafc" strokeWidth="1.2" />
            <path
              d={`M 0 ${topY - 11} L 8 ${topY - 8.5} L 0 ${topY - 6} Z`}
              fill={flagColor || '#facc15'}
              stroke="#0f172a"
              strokeWidth="0.6"
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Iconiță de săbii încrucișate peste regiunea atacată în acest moment.
 */
function BattleSwordsBadge({ x, y }) {
  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      <circle r="15" fill="#dc2626" stroke="#fef08a" strokeWidth="2.5" />
      <path
        d="M -6 -6 L 6 6 M 6 -6 L -6 6 M -4 2 L -2 4 M 4 2 L 2 4"
        stroke="#ffffff"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </g>
  );
}

export default function RomaniaMapSVG({
  board,
  players,
  validTargets = [],
  battleTargetId = null,
  onSelectRegion
}) {
  const [hoveredId, setHoveredId] = useState(null);

  const playerById = Object.fromEntries(players.map((p) => [p.id, p]));
  const validSet = new Set(validTargets);
  const hoveredRegion = hoveredId ? REGIONS.find((r) => r.id === hoveredId) : null;
  const hoveredCell = hoveredId ? board[hoveredId] : null;
  const hoveredOwner = hoveredCell?.ownerId ? playerById[hoveredCell.ownerId] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={MAP_VIEWBOX}
        className="w-full h-auto max-h-[64vh] lg:max-h-[72vh] mx-auto"
        role="img"
        aria-label="Harta strategică a României cu 15 regiuni — TudlessDor"
      >
        <defs>
          {/* Fundal tactic cu tentă subtilă de hartă maritimă */}
          <radialGradient id="tacticalSeaBg" cx="52%" cy="48%" r="65%">
            <stop offset="0%" stopColor="#16233d" />
            <stop offset="65%" stopColor="#0c1426" />
            <stop offset="100%" stopColor="#070c18" />
          </radialGradient>

          {/* Marea Neagră în colțul SE */}
          <radialGradient id="blackSeaGlow" cx="88%" cy="76%" r="32%">
            <stop offset="0%" stopColor="rgba(14, 165, 233, 0.22)" />
            <stop offset="100%" stopColor="rgba(14, 165, 233, 0)" />
          </radialGradient>

          {/* Grid subtil de hartă */}
          <pattern id="mapGrid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="rgba(148, 163, 184, 0.06)"
              strokeWidth="1"
            />
          </pattern>

          {/* Gradient neutru (teritoriu liber) */}
          <linearGradient id="grad-neutral" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b4963" />
            <stop offset="100%" stopColor="#232e42" />
          </linearGradient>
          <linearGradient id="grad-neutral-hover" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#526485" />
            <stop offset="100%" stopColor="#313f59" />
          </linearGradient>

          {/* Gradiente 3D per jucător */}
          {PLAYER_COLORS.map((c) => (
            <React.Fragment key={c.id}>
              <linearGradient id={`grad-p-${c.index}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={c.fillLight} />
                <stop offset="45%" stopColor={c.fill} />
                <stop offset="100%" stopColor={c.fillDark} />
              </linearGradient>
              <linearGradient id={`grad-p-${c.index}-base`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={c.fill} />
                <stop offset="100%" stopColor={c.fillDark} />
              </linearGradient>
            </React.Fragment>
          ))}

          {/* Umbră de relief sub silueta României */}
          <filter id="romaniaShadow" x="-8%" y="-8%" width="116%" height="120%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#020617" floodOpacity="0.85" />
          </filter>
        </defs>

        {/* Fundal + grid + Marea Neagră */}
        <rect x="0" y="0" width="960" height="660" rx="22" fill="url(#tacticalSeaBg)" />
        <rect x="0" y="0" width="960" height="660" rx="22" fill="url(#mapGrid)" />
        <rect x="0" y="0" width="960" height="660" rx="22" fill="url(#blackSeaGlow)" />

        {/* Etichetă discretă Marea Neagră */}
        <text
          x="878"
          y="565"
          textAnchor="middle"
          fontSize="12"
          fontStyle="italic"
          fontWeight="600"
          letterSpacing="1.6"
          fill="rgba(125, 211, 252, 0.35)"
        >
          MAREA
        </text>
        <text
          x="878"
          y="581"
          textAnchor="middle"
          fontSize="12"
          fontStyle="italic"
          fontWeight="600"
          letterSpacing="1.6"
          fill="rgba(125, 211, 252, 0.35)"
        >
          NEAGRĂ
        </text>

        {/* Silueta exterioară a României (bază 3D + bordură aurie/închisă) */}
        <path
          d={ROMANIA_OUTLINE_PATH}
          fill="#0f172a"
          stroke="rgba(226, 232, 240, 0.25)"
          strokeWidth="6"
          strokeLinejoin="round"
          filter="url(#romaniaShadow)"
        />

        {/* Strat 1: Cele 15 regiuni cu relief, culori și evidențiere țintă */}
        {[...REGIONS]
          .sort((a, b) => {
            const score = (id) =>
              id === battleTargetId ? 3 : validSet.has(id) ? 2 : id === hoveredId ? 1 : 0;
            return score(a.id) - score(b.id);
          })
          .map((region) => {
            const cell = board[region.id] || {};
            const owner = cell.ownerId ? playerById[cell.ownerId] : null;
            const isValid = validSet.has(region.id);
            const isBattleTarget = battleTargetId === region.id;
            const isHovered = hoveredId === region.id;

            let fillUrl = isHovered && isValid ? 'url(#grad-neutral-hover)' : 'url(#grad-neutral)';
            if (owner) {
              fillUrl = cell.isBase
                ? `url(#grad-p-${owner.colorIndex}-base)`
                : `url(#grad-p-${owner.colorIndex})`;
            }

            let stroke = '#0b1222';
            let strokeWidth = 2.2;
            if (isBattleTarget) {
              stroke = '#fef08a';
              strokeWidth = 4.6;
            } else if (isValid) {
              stroke = '#facc15';
              strokeWidth = isHovered ? 4.8 : 3.6;
            }

            return (
              <g key={region.id}>
                <path
                  d={region.path}
                  fill={fillUrl}
                  fillOpacity={
                    isHovered && isValid ? 1 : owner ? 0.96 : isValid ? 0.92 : 0.85
                  }
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                  className={`transition-all duration-150 ${
                    isBattleTarget
                      ? 'region-battle-focus'
                      : isValid
                        ? 'region-valid-target'
                        : 'cursor-default'
                  }`}
                  onMouseEnter={() => setHoveredId(region.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    if (isValid && onSelectRegion) {
                      onSelectRegion(region.id);
                    }
                  }}
                />
                {/* Lumină subtilă interioară pe hover pentru regiunile selectabile */}
                {isHovered && isValid && (
                  <path
                    d={region.path}
                    fill="rgba(254, 240, 138, 0.16)"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

        {/* Strat 2: Castele, nume regiuni, insigne punctaj și indicator luptă */}
        {REGIONS.map((region) => {
          const cell = board[region.id] || {};
          const owner = cell.ownerId ? playerById[cell.ownerId] : null;
          const palette = owner ? PLAYER_COLORS[owner.colorIndex] : null;
          const totalPoints = (cell.points || 0) + (cell.defenseBonus || 0);
          const isValid = validSet.has(region.id);
          const isBattleTarget = battleTargetId === region.id;

          return (
            <g key={`label-${region.id}`} pointerEvents="none">
              {/* Castel cu 3 turnuri pe capitale */}
              {cell.isBase && cell.towers > 0 && (
                <MedievalCastle
                  x={region.labelX}
                  y={region.labelY - 22}
                  towers={cell.towers}
                  flagColor={palette?.fillLight}
                />
              )}

              {/* Indicator săbii pe regiunea sub atac */}
              {isBattleTarget && (
                <BattleSwordsBadge
                  x={region.labelX}
                  y={region.labelY - (cell.isBase ? 50 : 28)}
                />
              )}

              {/* Nume regiune */}
              <text
                x={region.labelX}
                y={region.labelY + (cell.isBase ? 9 : 0)}
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="800"
                fill="#ffffff"
                style={{
                  paintOrder: 'stroke',
                  stroke: 'rgba(2, 6, 23, 0.92)',
                  strokeWidth: '4px',
                  strokeLinejoin: 'round'
                }}
              >
                {region.shortName}
              </text>

              {/* Insignă scut punctaj */}
              <g transform={`translate(${region.labelX}, ${region.labelY + (cell.isBase ? 26 : 18)})`}>
                <rect
                  x={cell.defenseBonus > 0 ? -34 : -26}
                  y={-10}
                  width={cell.defenseBonus > 0 ? 68 : 52}
                  height={18}
                  rx={9}
                  fill={
                    isBattleTarget
                      ? '#dc2626'
                      : isValid
                        ? '#facc15'
                        : 'rgba(9, 14, 28, 0.85)'
                  }
                  stroke={
                    isBattleTarget
                      ? '#fef08a'
                      : isValid
                        ? '#713f12'
                        : cell.isBase
                          ? 'rgba(250, 204, 21, 0.65)'
                          : 'rgba(148, 163, 184, 0.35)'
                  }
                  strokeWidth={1.2}
                />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="900"
                  fill={isValid && !isBattleTarget ? '#0f172a' : '#f8fafc'}
                >
                  {totalPoints > 0 ? `${totalPoints}` : 'LIBER'}
                  {cell.defenseBonus > 0 ? ' ★' : ''}
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      {/* Bară informativă pentru regiunea sub cursor */}
      <div className="mt-2 min-h-[30px] flex items-center justify-between px-3.5 py-1.5 rounded-xl bg-slate-950/75 border border-slate-800 text-xs text-slate-300">
        {hoveredRegion ? (
          <>
            <div className="flex items-center gap-2 truncate">
              <span className="font-mono text-indigo-400 font-bold">{hoveredRegion.id}</span>
              <span className="font-bold text-white">{hoveredRegion.name}</span>
              <span className="text-slate-500 hidden sm:inline">
                ({hoveredRegion.counties.join(', ')})
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {hoveredOwner ? (
                <span className={`font-semibold ${PLAYER_COLORS[hoveredOwner.colorIndex]?.textClass}`}>
                  {hoveredOwner.nickname} · {(hoveredCell.points || 0) + (hoveredCell.defenseBonus || 0)} pct
                  {hoveredCell.defenseBonus > 0 ? ` (+${hoveredCell.defenseBonus} apărare)` : ''}
                </span>
              ) : (
                <span className="text-slate-400">Teritoriu liber (+200 pct)</span>
              )}
            </div>
          </>
        ) : (
          <span className="text-slate-400">
            {validTargets.length > 0
              ? `Click pe una dintre cele ${validTargets.length} regiuni evidențiate cu auriu.`
              : 'TudlessDor · Harta României (15 regiuni strategice)'}
          </span>
        )}
      </div>
    </div>
  );
}