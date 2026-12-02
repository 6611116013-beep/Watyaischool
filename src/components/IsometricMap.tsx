import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { BUILDING_META, GRID_SIZE, TERRAIN_META } from '../data/missions';
import {
  BuildingType,
  DisasterType,
  SimulationResult,
  TerrainType,
  TimeOfDay,
  ToolSelection,
} from '../types/game';

interface IsometricMapProps {
  terrainGrid: TerrainType[][];
  buildingGrid: (BuildingType | null)[][];
  timeOfDay: TimeOfDay;
  disasterType: DisasterType;
  selectedTool: ToolSelection;
  simulationResult: SimulationResult | null;
  simulationStep: number; // -1 = idle, 0..3 = animating, 4 = complete
  isSimulating: boolean;
  onTileClick: (row: number, col: number) => void;
}

const TILE_W = 46;
const TILE_H = 23;
const ORIGIN_X = 430;
const ORIGIN_Y = 128;
const BASE_DEPTH = 16;

interface FaceColors {
  top: string;
  left: string;
  right: string;
  stroke: string;
}

function getTerrainColors(terrain: TerrainType, timeOfDay: TimeOfDay): FaceColors {
  if (timeOfDay === 'night') {
    switch (terrain) {
      case 'mountain':
        return { top: '#244b3c', left: '#1a362c', right: '#122620', stroke: '#2f5e4d' };
      case 'foothill':
        return { top: '#2e5d43', left: '#214531', right: '#173224', stroke: '#3a7153' };
      case 'upland':
        return { top: '#3c6e47', left: '#2d5336', right: '#203d27', stroke: '#4b8658' };
      case 'lowland':
        return { top: '#2c6647', left: '#204d35', right: '#163826', stroke: '#387d58' };
      case 'river':
        return { top: '#134e7a', left: '#0e3a5c', right: '#092a44', stroke: '#1b6ca8' };
      case 'sea':
        return { top: '#0c3b66', left: '#082a4a', right: '#051e36', stroke: '#13528c' };
    }
  }

  if (timeOfDay === 'morning') {
    switch (terrain) {
      case 'mountain':
        return { top: '#639b66', left: '#527858', right: '#3d5c43', stroke: '#7bb57e' };
      case 'foothill':
        return { top: '#7cb56b', left: '#698c54', right: '#516d41', stroke: '#93ca82' };
      case 'upland':
        return { top: '#a7cc70', left: '#8d9e57', right: '#6e7b43', stroke: '#bddf87' };
      case 'lowland':
        return { top: '#83ca73', left: '#68a25b', right: '#4f7f45', stroke: '#9ade8a' };
      case 'river':
        return { top: '#43a5d8', left: '#2c82b5', right: '#1e638e', stroke: '#68bce6' };
      case 'sea':
        return { top: '#2684c2', left: '#1b6497', right: '#134c75', stroke: '#449dd6' };
    }
  }

  // Daytime: bright, crisp city-builder colors
  switch (terrain) {
    case 'mountain':
      return { top: '#53945d', left: '#46744f', right: '#33583b', stroke: '#6cae75' };
    case 'foothill':
      return { top: '#6eb368', left: '#589154', right: '#42703f', stroke: '#86c880' };
    case 'upland':
      return { top: '#99cb66', left: '#7aa650', right: '#5f843d', stroke: '#b1de80' };
    case 'lowland':
      return { top: '#74c66d', left: '#5aa254', right: '#437f3e', stroke: '#8fd988' };
    case 'river':
      return { top: '#38a7e0', left: '#2482b8', right: '#19638f', stroke: '#62c1f0' };
    case 'sea':
      return { top: '#1d82c4', left: '#156296', right: '#0e4973', stroke: '#3ca0de' };
  }
}

function tileCenter(row: number, col: number) {
  return {
    cx: ORIGIN_X + (col - row) * TILE_W,
    cy: ORIGIN_Y + (col + row) * TILE_H,
  };
}

export const IsometricMap: React.FC<IsometricMapProps> = ({
  terrainGrid,
  buildingGrid,
  timeOfDay,
  disasterType,
  selectedTool,
  simulationResult,
  simulationStep,
  isSimulating,
  onTileClick,
}) => {
  const [hoveredTile, setHoveredTile] = useState<{ row: number; col: number } | null>(null);
  const [pinnedTile, setPinnedTile] = useState<{ row: number; col: number } | null>(null);
  const [showAreaLabels, setShowAreaLabels] = useState(true);

  const activeInfoTile = hoveredTile ?? pinnedTile;

  // Painter's order: sort all 64 tiles back-to-front by (row + col, row)
  const orderedTiles = useMemo(() => {
    const list: { row: number; col: number }[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        list.push({ row: r, col: c });
      }
    }
    list.sort((a, b) => {
      const sumA = a.row + a.col;
      const sumB = b.row + b.col;
      if (sumA !== sumB) return sumA - sumB;
      return a.row - b.row;
    });
    return list;
  }, []);

  // Pick up to 4 representative terrain landmark labels cleanly spaced across the map
  const landmarkPins = useMemo(() => {
    if (!showAreaLabels) return [];
    const wanted: TerrainType[] = ['mountain', 'foothill', 'upland', 'lowland', 'river', 'sea'];
    const found: { terrain: TerrainType; row: number; col: number }[] = [];

    for (const target of wanted) {
      let best: { row: number; col: number } | null = null;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (terrainGrid[r][c] === target) {
            // Prefer tiles that aren't overcrowded by already chosen pins
            const farEnough = found.every(
              (f) => Math.abs(f.row - r) + Math.abs(f.col - c) >= 2
            );
            if (!best || farEnough) {
              best = { row: r, col: c };
              if (farEnough) break;
            }
          }
        }
        if (
          best &&
          found.every((f) => Math.abs(f.row - best!.row) + Math.abs(f.col - best!.col) >= 2)
        ) {
          break;
        }
      }
      if (best) {
        found.push({ terrain: target, row: best.row, col: best.col });
      }
    }
    return found;
  }, [terrainGrid, showAreaLabels]);

  const skyBackdropClass =
    timeOfDay === 'night'
      ? 'bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900'
      : timeOfDay === 'morning'
      ? 'bg-gradient-to-b from-amber-100 via-orange-100 to-rose-100'
      : 'bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-50';

  const evalLookup = useMemo(() => {
    const map: Record<string, { status: 'safe' | 'risk'; reason: string }> = {};
    if (simulationResult) {
      for (const ev of simulationResult.buildingEvaluations) {
        map[`${ev.row},${ev.col}`] = { status: ev.status, reason: ev.reason };
      }
    }
    return map;
  }, [simulationResult]);

  const activeMeta = activeInfoTile
    ? TERRAIN_META[terrainGrid[activeInfoTile.row][activeInfoTile.col]]
    : null;
  const activeBuilding = activeInfoTile
    ? buildingGrid[activeInfoTile.row][activeInfoTile.col]
    : null;
  const activeKey = activeInfoTile ? `${activeInfoTile.row},${activeInfoTile.col}` : '';
  const activeEval = activeInfoTile ? evalLookup[activeKey] : undefined;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border transition-colors duration-500 ${
        timeOfDay === 'night' ? 'border-indigo-900/80' : 'border-slate-200'
      } ${skyBackdropClass}`}
    >
      {/* Atmospheric Sky Elements */}
      {timeOfDay === 'night' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute right-8 top-6 h-10 w-10 rounded-full bg-amber-100 shadow-[0_0_28px_rgba(254,243,199,0.55)]" />
          <div className="absolute left-12 top-8 h-1 w-1 rounded-full bg-white/80" />
          <div className="absolute left-36 top-14 h-1.5 w-1.5 rounded-full bg-sky-200/70" />
          <div className="absolute right-40 top-12 h-1 w-1 rounded-full bg-white/80" />
          <div className="absolute left-1/2 top-6 h-1 w-1 rounded-full bg-amber-100/80" />
          <div className="absolute right-24 top-20 h-1 w-1 rounded-full bg-white/60" />
        </div>
      )}

      {timeOfDay === 'morning' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-8 -top-8 h-44 w-44 rounded-full bg-amber-300/35 blur-2xl" />
          <div className="absolute left-8 top-6 h-11 w-11 rounded-full bg-gradient-to-br from-amber-200 to-orange-400 shadow-[0_0_32px_rgba(251,146,60,0.6)]" />
        </div>
      )}

      {timeOfDay === 'day' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute right-10 top-6 h-10 w-10 rounded-full bg-amber-300 shadow-[0_0_24px_rgba(252,211,77,0.65)]" />
        </div>
      )}

      {/* Top Overlay Controls on Map Stage */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium backdrop-blur-sm ${
            timeOfDay === 'night'
              ? 'bg-slate-900/75 text-slate-100 border border-indigo-800/70'
              : 'bg-white/85 text-slate-700 border border-slate-200/80 shadow-sm'
          }`}
        >
          <MapPin className="h-3.5 w-3.5 text-sky-600 shrink-0" />
          <span>
            {selectedTool.kind === 'terrain'
              ? `กำลังปั้นภูมิประเทศ: ${TERRAIN_META[selectedTool.type].name}`
              : selectedTool.kind === 'erase'
              ? 'โหมดรื้อถอน: คลิกบนสิ่งปลูกสร้างเพื่อลบ'
              : `กำลังวาง: ${BUILDING_META[selectedTool.type].name}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowAreaLabels((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            timeOfDay === 'night'
              ? 'bg-slate-900/75 text-slate-200 border border-indigo-800/70 hover:bg-slate-800'
              : 'bg-white/85 text-slate-700 border border-slate-200/80 shadow-sm hover:bg-white'
          }`}
        >
          {showAreaLabels ? (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              ซ่อนป้ายชื่อพื้นที่
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" />
              แสดงป้ายชื่อพื้นที่
            </>
          )}
        </button>
      </div>

      {/* Interactive SVG 2.5D Isometric Grid */}
      <div className="relative w-full select-none px-2 pb-4 pt-1">
        <svg
          viewBox="0 20 860 545"
          className="mx-auto block h-auto w-full max-w-[920px]"
          role="img"
          aria-label="แผนที่ชุมชน 3 มิติแบบไอโซเมตริกขนาด 8 คูณ 8"
        >
          <defs>
            <filter id="night-glow-warm" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="night-beacon-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="solar-light-cone" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.62" />
              <stop offset="55%" stopColor="#facc15" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="house-warm-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft diorama base shadow */}
          <polygon
            points={`${ORIGIN_X},${ORIGIN_Y - TILE_H + 14} ${ORIGIN_X + GRID_SIZE * TILE_W},${
              ORIGIN_Y + (GRID_SIZE - 1) * TILE_H + 22
            } ${ORIGIN_X},${ORIGIN_Y + (GRID_SIZE * 2 - 1) * TILE_H + 26} ${
              ORIGIN_X - GRID_SIZE * TILE_W
            },${ORIGIN_Y + (GRID_SIZE - 1) * TILE_H + 22}`}
            fill={timeOfDay === 'night' ? 'rgba(2, 6, 23, 0.65)' : 'rgba(15, 23, 42, 0.16)'}
          />

          {/* 64 Isometric Tiles */}
          {orderedTiles.map(({ row, col }) => {
            const terrain = terrainGrid[row][col];
            const building = buildingGrid[row][col];
            const meta = TERRAIN_META[terrain];
            const h = meta.blockHeight;
            const colors = getTerrainColors(terrain, timeOfDay);
            const { cx, cy } = tileCenter(row, col);

            const topY = cy - h;
            const topPts = `${cx},${topY - TILE_H} ${cx + TILE_W},${topY} ${cx},${
              topY + TILE_H
            } ${cx - TILE_W},${topY}`;
            const leftPts = `${cx - TILE_W},${topY} ${cx},${topY + TILE_H} ${cx},${
              cy + TILE_H + BASE_DEPTH
            } ${cx - TILE_W},${cy + BASE_DEPTH}`;
            const rightPts = `${cx},${topY + TILE_H} ${cx + TILE_W},${topY} ${
              cx + TILE_W
            },${cy + BASE_DEPTH} ${cx},${cy + TILE_H + BASE_DEPTH}`;

            const k = `${row},${col}`;
            const isHovered =
              hoveredTile?.row === row && hoveredTile?.col === col;
            const hazard = simulationResult?.hazardTiles[k];
            const showHazard =
              hazard && simulationStep >= hazard.step && !hazard.blockedByDefense;
            const showBlockedShield =
              hazard && simulationStep >= hazard.step && hazard.blockedByDefense;
            const isLit = Boolean(simulationResult?.litTiles[k]);
            const evalItem = simulationStep >= 4 ? evalLookup[k] : undefined;

            // Also preview solar light illumination even before simulation when night mode is active
            const hasNearbyLightPreview = (() => {
              if (timeOfDay !== 'night') return false;
              for (let rr = Math.max(0, row - 2); rr <= Math.min(GRID_SIZE - 1, row + 2); rr++) {
                for (let cc = Math.max(0, col - 2); cc <= Math.min(GRID_SIZE - 1, col + 2); cc++) {
                  const nb = buildingGrid[rr][cc];
                  if (nb === 'solar_light' || nb === 'warning_tower') return true;
                }
              }
              return false;
            })();

            return (
              <g
                key={k}
                className="cursor-pointer transition-opacity"
                onMouseEnter={() => setHoveredTile({ row, col })}
                onMouseLeave={() => setHoveredTile(null)}
                onClick={() => {
                  setPinnedTile({ row, col });
                  onTileClick(row, col);
                }}
              >
                {/* 3D Extruded Left & Right Faces */}
                <polygon
                  points={leftPts}
                  fill={colors.left}
                  stroke={colors.stroke}
                  strokeWidth={0.6}
                />
                <polygon
                  points={rightPts}
                  fill={colors.right}
                  stroke={colors.stroke}
                  strokeWidth={0.6}
                />

                {/* Top Diamond Face */}
                <polygon
                  points={topPts}
                  fill={colors.top}
                  stroke={isHovered ? '#ffffff' : colors.stroke}
                  strokeWidth={isHovered ? 2.2 : 0.8}
                />

                {/* Night Ambient Illumination Pool from Solar Lights / Warning Towers */}
                {timeOfDay === 'night' && (hasNearbyLightPreview || isLit) && (
                  <polygon
                    points={topPts}
                    fill="rgba(250, 204, 21, 0.14)"
                    pointerEvents="none"
                  />
                )}

                {/* Terrain Surface Features */}
                {terrain === 'mountain' && (
                  <g pointerEvents="none">
                    {/* Left sunlit slope of mountain peak */}
                    <polygon
                      points={`${cx},${topY - 36} ${cx - 32},${topY} ${cx},${topY + 14}`}
                      fill={
                        timeOfDay === 'night'
                          ? '#2e5749'
                          : timeOfDay === 'morning'
                          ? '#74a875'
                          : '#5f9c67'
                      }
                    />
                    {/* Right shaded slope of mountain peak */}
                    <polygon
                      points={`${cx},${topY - 36} ${cx},${topY + 14} ${cx + 32},${topY}`}
                      fill={
                        timeOfDay === 'night'
                          ? '#1b382f'
                          : timeOfDay === 'morning'
                          ? '#4c7351'
                          : '#3f6e47'
                      }
                    />
                    {/* Snowy / rocky ridge cap */}
                    <polygon
                      points={`${cx},${topY - 36} ${cx - 10},${topY - 24} ${cx},${topY - 20} ${
                        cx + 10
                      },${topY - 24}`}
                      fill={timeOfDay === 'night' ? '#94a3b8' : '#f8fafc'}
                      opacity={0.92}
                    />
                    {/* Small hillside pine if no building */}
                    {!building && (
                      <g transform={`translate(${cx - 18}, ${topY + 3})`}>
                        <polygon points="0,-10 -5,0 5,0" fill="#166534" />
                      </g>
                    )}
                  </g>
                )}

                {terrain === 'foothill' && (
                  <g pointerEvents="none" opacity={0.8}>
                    {/* Contour terrace stripes showing slope */}
                    <path
                      d={`M ${cx - 24} ${topY - 2} Q ${cx} ${topY + 8} ${cx + 22} ${topY - 3}`}
                      fill="none"
                      stroke={timeOfDay === 'night' ? '#475569' : '#d9f99d'}
                      strokeWidth={1.3}
                      opacity={0.55}
                    />
                    {!building && (
                      <g transform={`translate(${cx + 15}, ${topY - 3})`}>
                        <circle cx="0" cy="-4" r="4.5" fill={timeOfDay === 'night' ? '#1e4d37' : '#2f855a'} />
                        <circle cx="-4" cy="-2" r="3.2" fill={timeOfDay === 'night' ? '#163b2a' : '#38a169'} />
                      </g>
                    )}
                  </g>
                )}

                {terrain === 'upland' && !building && (
                  <g pointerEvents="none" opacity={0.75}>
                    <circle
                      cx={cx - 16}
                      cy={topY + 2}
                      r="2.2"
                      fill={timeOfDay === 'night' ? '#365314' : '#bef264'}
                    />
                    <circle
                      cx={cx + 14}
                      cy={topY - 4}
                      r="1.8"
                      fill={timeOfDay === 'night' ? '#365314' : '#d9f99d'}
                    />
                  </g>
                )}

                {terrain === 'river' && (
                  <g pointerEvents="none">
                    {/* Animated flowing current */}
                    <path
                      d={`M ${cx - 20} ${topY - 6} L ${cx + 20} ${topY + 6}`}
                      stroke={timeOfDay === 'night' ? '#38bdf8' : '#e0f2fe'}
                      strokeWidth={2}
                      strokeDasharray="6 6"
                      className="animate-water-flow"
                      opacity={0.8}
                    />
                    <path
                      d={`M ${cx - 16} ${topY + 6} L ${cx + 16} ${topY - 6}`}
                      stroke={timeOfDay === 'night' ? '#7dd3fc' : '#bae6fd'}
                      strokeWidth={1.4}
                      strokeDasharray="4 6"
                      className="animate-water-flow"
                      opacity={0.65}
                    />
                  </g>
                )}

                {terrain === 'sea' && (
                  <g pointerEvents="none">
                    <path
                      d={`M ${cx - 16} ${topY} Q ${cx - 6} ${topY - 4} ${cx + 4} ${topY} T ${
                        cx + 18
                      } ${topY}`}
                      fill="none"
                      stroke={timeOfDay === 'night' ? '#38bdf8' : '#e0f2fe'}
                      strokeWidth={1.6}
                      strokeDasharray="6 4"
                      className="animate-water-flow"
                      opacity={0.75}
                    />
                  </g>
                )}

                {/* Animated Disaster Flow Overlay */}
                {showHazard && (
                  <g pointerEvents="none" className="animate-hazard">
                    <polygon
                      points={topPts}
                      fill={
                        disasterType === 'landslide_flashflood'
                          ? terrain === 'mountain' || terrain === 'foothill'
                            ? 'rgba(180, 83, 9, 0.72)'
                            : 'rgba(14, 116, 144, 0.65)'
                          : disasterType === 'river_flood'
                          ? 'rgba(2, 132, 199, 0.68)'
                          : 'rgba(3, 105, 161, 0.72)'
                      }
                    />
                    {/* Wave / mud ripple lines */}
                    <path
                      d={`M ${cx - 18} ${topY + 2} Q ${cx} ${topY - 5} ${cx + 18} ${topY + 2}`}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={1.8}
                      strokeDasharray="4 4"
                      className="animate-water-flow"
                      opacity={0.85}
                    />
                  </g>
                )}

                {/* Blocked Defense Shield Pulse */}
                {showBlockedShield && (
                  <g pointerEvents="none">
                    <polygon
                      points={topPts}
                      fill="rgba(16, 185, 129, 0.25)"
                      stroke="#10b981"
                      strokeWidth={1.8}
                    />
                  </g>
                )}

                {/* Placed Buildings & Protection Structures */}
                {building && (
                  <IsometricStructure
                    type={building}
                    cx={cx}
                    topY={topY}
                    timeOfDay={timeOfDay}
                  />
                )}

                {/* Hover Selection Highlight Ring */}
                {isHovered && (
                  <polygon
                    points={topPts}
                    fill="rgba(255,255,255,0.18)"
                    stroke="#ffffff"
                    strokeWidth={2}
                    pointerEvents="none"
                  />
                )}

                {/* Post-Simulation Green/Red Status Badges over Buildings */}
                {evalItem && (
                  <g
                    transform={`translate(${cx}, ${topY - (building === 'shelter' ? 46 : 38)})`}
                    pointerEvents="none"
                    className="animate-float-badge"
                  >
                    <rect
                      x="-32"
                      y="-11"
                      width="64"
                      height="20"
                      rx="6"
                      fill={evalItem.status === 'safe' ? '#059669' : '#dc2626'}
                      stroke="#ffffff"
                      strokeWidth="1.4"
                    />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="Prompt, Kanit, sans-serif"
                    >
                      {evalItem.status === 'safe' ? '✓ ปลอดภัย' : '✕ เสี่ยงภัย'}
                    </text>
                  </g>
                )}

                {/* Shield Indicator over effective protection tools */}
                {showBlockedShield && building && (
                  <g transform={`translate(${cx}, ${topY - 30})`} pointerEvents="none">
                    <rect
                      x="-28"
                      y="-9"
                      width="56"
                      height="17"
                      rx="5"
                      fill="#047857"
                      stroke="#a7f3d0"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      กันภัยได้!
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Floating Area Labels (Like Reference Map) */}
          {landmarkPins.map((pin) => {
            const { cx, cy } = tileCenter(pin.row, pin.col);
            const h = TERRAIN_META[pin.terrain].blockHeight;
            const hasBuilding = Boolean(buildingGrid[pin.row][pin.col]);
            const labelY = cy - h - (hasBuilding ? 42 : pin.terrain === 'mountain' ? 44 : 18);
            const labelText = TERRAIN_META[pin.terrain].name;
            const boxW = Math.max(76, labelText.length * 6.8 + 18);

            return (
              <g
                key={`pin-${pin.terrain}`}
                transform={`translate(${cx}, ${labelY})`}
                pointerEvents="none"
              >
                <line
                  x1="0"
                  y1="8"
                  x2="0"
                  y2="16"
                  stroke={timeOfDay === 'night' ? '#cbd5e1' : '#334155'}
                  strokeWidth="1.2"
                />
                <rect
                  x={-boxW / 2}
                  y="-12"
                  width={boxW}
                  height="20"
                  rx="6"
                  fill={timeOfDay === 'night' ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)'}
                  stroke={timeOfDay === 'night' ? '#475569' : '#cbd5e1'}
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="1.5"
                  textAnchor="middle"
                  fill={timeOfDay === 'night' ? '#f8fafc' : '#0f172a'}
                  fontSize="10.5"
                  fontWeight="600"
                  fontFamily="Prompt, Kanit, sans-serif"
                >
                  {labelText}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Interactive Inspector Card (on Hover / Click) */}
        {activeInfoTile && activeMeta && (
          <div
            className={`mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm transition-all ${
              timeOfDay === 'night'
                ? 'border-indigo-800/80 bg-slate-900/90 text-slate-100'
                : 'border-slate-200 bg-white/95 text-slate-800 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold text-sky-600 dark:text-sky-400">
                ช่อง ({activeInfoTile.row + 1}, {activeInfoTile.col + 1}) · {activeMeta.name}
              </span>
              <span
                className={`text-xs font-medium tabular-nums ${
                  timeOfDay === 'night' ? 'text-amber-300' : 'text-slate-600'
                }`}
              >
                ระดับความสูง {activeMeta.elevationLabel}
              </span>
              {activeBuilding && (
                <span
                  className={`text-xs font-semibold ${
                    timeOfDay === 'night' ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  · สิ่งปลูกสร้าง: {BUILDING_META[activeBuilding].name}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              {activeEval ? (
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    activeEval.status === 'safe' ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {activeEval.status === 'safe' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {activeEval.reason}
                </span>
              ) : (
                <span className={timeOfDay === 'night' ? 'text-slate-300' : 'text-slate-600'}>
                  {activeMeta.riskSummary}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Simulation Animation Progress Notice */}
        {isSimulating && (
          <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-xl border border-amber-300 bg-amber-50/95 px-4 py-2 text-xs font-semibold text-amber-900 shadow-md">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-amber-600" />
              กำลังจำลองการเคลื่อนที่ของภัยพิบัติตามลักษณะภูมิประเทศ...
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

interface StructureProps {
  type: BuildingType;
  cx: number;
  topY: number;
  timeOfDay: TimeOfDay;
}

const IsometricStructure: React.FC<StructureProps> = ({ type, cx, topY, timeOfDay }) => {
  const isNight = timeOfDay === 'night';

  if (type === 'house') {
    return (
      <g transform={`translate(${cx}, ${topY})`} pointerEvents="none">
        {isNight && (
          <ellipse cx="0" cy="-2" rx="28" ry="14" fill="url(#house-warm-aura)" />
        )}
        {/* Stilts */}
        <line x1="-11" y1="-2" x2="-11" y2="5" stroke="#78350f" strokeWidth="2" />
        <line x1="0" y1="3" x2="0" y2="10" stroke="#78350f" strokeWidth="2" />
        <line x1="11" y1="-2" x2="11" y2="5" stroke="#78350f" strokeWidth="2" />
        {/* House walls */}
        <polygon points="-14,-13 0,-6 0,6 -14,-1" fill="#fef3c7" stroke="#b45309" strokeWidth="0.7" />
        <polygon points="0,-6 14,-13 14,-1 0,6" fill="#fde68a" stroke="#b45309" strokeWidth="0.7" />
        {/* Roof */}
        <polygon points="0,-24 -17,-12 0,-5" fill="#ea580c" stroke="#9a3412" strokeWidth="0.7" />
        <polygon points="0,-24 0,-5 17,-12" fill="#dc2626" stroke="#9a3412" strokeWidth="0.7" />
        {/* Glowing Windows at night */}
        <polygon
          points="-10,-8 -5,-5.5 -5,-1.5 -10,-4"
          fill={isNight ? '#fef08a' : '#38bdf8'}
          filter={isNight ? 'url(#night-glow-warm)' : undefined}
        />
        <polygon
          points="5,-5.5 10,-8 10,-4 5,-1.5"
          fill={isNight ? '#fef08a' : '#38bdf8'}
          filter={isNight ? 'url(#night-glow-warm)' : undefined}
        />
      </g>
    );
  }

  if (type === 'shelter') {
    return (
      <g transform={`translate(${cx}, ${topY})`} pointerEvents="none">
        {isNight && (
          <ellipse cx="0" cy="-2" rx="34" ry="17" fill="url(#house-warm-aura)" />
        )}
        {/* Courtyard pad */}
        <polygon
          points="0,-11 24,0 0,11 -24,0"
          fill={isNight ? '#334155' : '#e2e8f0'}
          stroke="#64748b"
          strokeWidth="0.8"
        />
        {/* Main School/Shelter Hall */}
        <polygon points="-18,-15 0,-6 0,5 -18,-4" fill="#f8fafc" stroke="#475569" strokeWidth="0.7" />
        <polygon points="0,-6 18,-15 18,-4 0,5" fill="#e2e8f0" stroke="#475569" strokeWidth="0.7" />
        {/* Blue-slate hipped roof */}
        <polygon points="0,-25 -21,-14 0,-5" fill="#2563eb" stroke="#1e40af" strokeWidth="0.7" />
        <polygon points="0,-25 0,-5 21,-14" fill="#1d4ed8" stroke="#1e40af" strokeWidth="0.7" />
        {/* Glowing windows */}
        <polygon
          points="-14,-10 -4,-5 -4,-2 -14,-7"
          fill={isNight ? '#fde047' : '#38bdf8'}
          filter={isNight ? 'url(#night-glow-warm)' : undefined}
        />
        <polygon
          points="4,-5 14,-10 14,-7 4,-2"
          fill={isNight ? '#fde047' : '#38bdf8'}
          filter={isNight ? 'url(#night-glow-warm)' : undefined}
        />
        {/* Flagpole with Thai flag */}
        <line x1="-15" y1="-1" x2="-15" y2="-22" stroke="#94a3b8" strokeWidth="1.2" />
        <rect x="-15" y="-22" width="8" height="5" fill="#ef4444" />
        <rect x="-15" y="-20.5" width="8" height="2" fill="#1d4ed8" />
        {/* Green cross / shelter marker */}
        <rect x="-3" y="-22" width="6" height="6" rx="1.5" fill="#10b981" />
        <path d="M0,-21 V-17 M-2,-19 H2" stroke="#ffffff" strokeWidth="1.3" />
      </g>
    );
  }

  if (type === 'check_dam') {
    return (
      <g transform={`translate(${cx}, ${topY})`} pointerEvents="none">
        {/* Stepped stone & log weir across stream */}
        <polygon points="-20,-6 2,-16 18,-8 -4,2" fill="#94a3b8" stroke="#475569" strokeWidth="0.8" />
        <polygon points="-20,-6 -4,2 -4,8 -20,0" fill="#64748b" stroke="#334155" strokeWidth="0.8" />
        <polygon points="-4,2 18,-8 18,-2 -4,8" fill="#475569" stroke="#334155" strokeWidth="0.8" />
        {/* Timber crest */}
        <line x1="-18" y1="-5" x2="-4" y2="2" stroke="#92400e" strokeWidth="2.5" />
        <line x1="-4" y1="2" x2="16" y2="-7" stroke="#78350f" strokeWidth="2.5" />
        {/* Cascading water foam */}
        <path d="M-8,4 L-2,10 M2,3 L8,9" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    );
  }

  if (type === 'vetiver_forest') {
    return (
      <g transform={`translate(${cx}, ${topY})`} pointerEvents="none">
        {/* Vetiver grass rows */}
        <path
          d="M-16,4 L-12,-2 L-8,4 M-4,7 L0,1 L4,7 M8,3 L12,-3 L16,3"
          fill="none"
          stroke={isNight ? '#4ade80' : '#65a30d'}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Cluster of 3 lush canopy trees */}
        <g transform="translate(-10, -4)">
          <rect x="-1.5" y="-3" width="3" height="6" fill="#78350f" />
          <circle cx="0" cy="-9" r="7" fill={isNight ? '#15803d' : '#16a34a'} />
          <circle cx="-3" cy="-7" r="4.5" fill={isNight ? '#166534' : '#22c55e'} />
        </g>
        <g transform="translate(8, -6)">
          <rect x="-1.5" y="-3" width="3" height="6" fill="#78350f" />
          <circle cx="0" cy="-10" r="7.5" fill={isNight ? '#14532d' : '#15803d'} />
          <circle cx="3" cy="-8" r="4.5" fill={isNight ? '#166534' : '#22c55e'} />
        </g>
        <g transform="translate(0, 1)">
          <rect x="-1.5" y="-3" width="3" height="6" fill="#78350f" />
          <circle cx="0" cy="-8" r="6" fill={isNight ? '#166534' : '#22c55e'} />
        </g>
      </g>
    );
  }

  if (type === 'levee_seawall') {
    return (
      <g transform={`translate(${cx}, ${topY})`} pointerEvents="none">
        {/* Concrete embankment wall */}
        <polygon points="-22,-4 0,-15 22,-4 0,7" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.8" />
        <polygon points="-22,-4 0,7 0,13 -22,2" fill="#94a3b8" stroke="#475569" strokeWidth="0.8" />
        <polygon points="0,7 22,-4 22,2 0,13" fill="#64748b" stroke="#334155" strokeWidth="0.8" />
        {/* Raised parapet ridge */}
        <polygon points="-16,-4 0,-12 16,-4 0,4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.7" />
        {/* Hazard stripe / marker */}
        <line x1="-10" y1="0" x2="0" y2="5" stroke="#0284c7" strokeWidth="1.8" />
        <line x1="0" y1="5" x2="10" y2="0" stroke="#0284c7" strokeWidth="1.8" />
      </g>
    );
  }

  if (type === 'warning_tower') {
    return (
      <g transform={`translate(${cx}, ${topY})`} pointerEvents="none">
        {isNight && (
          <ellipse cx="0" cy="-2" rx="34" ry="17" fill="url(#solar-light-cone)" />
        )}
        {/* Tower base */}
        <polygon points="-8,2 0,-2 8,2 0,6" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
        {/* White-and-red tapered tower body */}
        <polygon points="-5,1 -3,-18 3,-18 5,1" fill="#f8fafc" stroke="#64748b" strokeWidth="0.8" />
        <polygon points="-4,-6 4,-6 3.5,-11 -3.5,-11" fill="#ef4444" />
        {/* Siren cones */}
        <polygon points="-6,-20 -2,-22 -2,-18" fill="#334155" />
        <polygon points="6,-20 2,-22 2,-18" fill="#334155" />
        {/* Blinking Beacon Light */}
        <circle
          cx="0"
          cy="-25"
          r="4.2"
          fill="#ef4444"
          className="animate-beacon"
          filter={isNight ? 'url(#night-beacon-glow)' : undefined}
        />
        <circle cx="0" cy="-25" r="1.8" fill="#fecaca" className="animate-beacon" />
      </g>
    );
  }

  // solar_light
  return (
    <g transform={`translate(${cx}, ${topY})`} pointerEvents="none">
      {isNight && (
        <ellipse cx="0" cy="0" rx="38" ry="19" fill="url(#solar-light-cone)" />
      )}
      {/* Pole base & shaft */}
      <ellipse cx="0" cy="2" rx="4" ry="2" fill="#475569" />
      <line x1="0" y1="2" x2="0" y2="-20" stroke="#cbd5e1" strokeWidth="2.2" />
      {/* Solar panel on top */}
      <polygon points="-5,-24 3,-26 7,-22 -1,-20" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="0.7" />
      {/* Lamp arm + glowing bulb */}
      <line x1="0" y1="-17" x2="6" y2="-17" stroke="#94a3b8" strokeWidth="1.5" />
      <circle
        cx="6"
        cy="-15.5"
        r={isNight ? 3.5 : 2.5}
        fill={isNight ? '#fef08a' : '#fde047'}
        filter={isNight ? 'url(#night-glow-warm)' : undefined}
      />
    </g>
  );
};
