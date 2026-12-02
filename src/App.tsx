import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { AnalysisPanel } from './components/AnalysisPanel';
import { HeaderBar } from './components/HeaderBar';
import { IsometricMap } from './components/IsometricMap';
import { ToolPalette } from './components/ToolPalette';
import {
  BUILDING_META,
  DEFAULT_SANDBOX_GRID,
  DISASTER_META,
  GRID_SIZE,
  MISSIONS,
  TERRAIN_META,
} from './data/missions';
import {
  BuildingType,
  DisasterType,
  GameMode,
  SimulationResult,
  TerrainType,
  TimeOfDay,
  ToolSelection,
} from './types/game';
import { countPlacedBuildings, downloadWorkAsPng } from './utils/exportPng';
import { decodeMapCode, encodeMapCode } from './utils/mapCode';
import { runDisasterSimulation } from './utils/simulation';

function createEmptyBuildings(): (BuildingType | null)[][] {
  return Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );
}

function createMissionStarterBuildings(missionId: string): (BuildingType | null)[][] {
  const grid = createEmptyBuildings();
  if (missionId === 'mission-1-foothill') {
    grid[2][2] = 'house';
    grid[3][4] = 'house';
    grid[5][6] = 'shelter';
  } else if (missionId === 'mission-2-riverplain') {
    grid[2][4] = 'house';
    grid[4][2] = 'house';
    grid[6][0] = 'shelter';
  } else if (missionId === 'mission-3-coastal') {
    grid[2][5] = 'house';
    grid[4][4] = 'house';
    grid[1][1] = 'shelter';
  }
  return grid;
}

function cloneTerrain(grid: TerrainType[][]): TerrainType[][] {
  return grid.map((row) => [...row]);
}

export default function App() {
  const [mode, setMode] = useState<GameMode>('mission');
  const [activeMissionId, setActiveMissionId] = useState<string>(MISSIONS[0].id);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');

  const activeMission = useMemo(
    () => MISSIONS.find((m) => m.id === activeMissionId) ?? MISSIONS[0],
    [activeMissionId]
  );

  // Terrain & Building states
  const [sandboxTerrain, setSandboxTerrain] = useState<TerrainType[][]>(() =>
    cloneTerrain(DEFAULT_SANDBOX_GRID)
  );
  const [sandboxDisaster, setSandboxDisaster] =
    useState<DisasterType>('landslide_flashflood');

  const [missionBuildings, setMissionBuildings] = useState<
    Record<string, (BuildingType | null)[][]>
  >(() => ({
    'mission-1-foothill': createMissionStarterBuildings('mission-1-foothill'),
    'mission-2-riverplain': createMissionStarterBuildings('mission-2-riverplain'),
    'mission-3-coastal': createMissionStarterBuildings('mission-3-coastal'),
  }));
  const [sandboxBuildings, setSandboxBuildings] = useState<(BuildingType | null)[][]>(
    () => createEmptyBuildings()
  );

  const [selectedTool, setSelectedTool] = useState<ToolSelection>({
    kind: 'building',
    type: 'house',
  });
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  // Simulation state
  const [simulationResult, setSimulationResult] =
    useState<SimulationResult | null>(null);
  const [simulationStep, setSimulationStep] = useState<number>(-1);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const timersRef = useRef<number[]>([]);

  // Student reflection state
  const [studentName, setStudentName] = useState('');
  const [studentNo, setStudentNo] = useState('');
  const [reflection, setReflection] = useState('');

  const currentTerrain =
    mode === 'mission' ? activeMission.grid : sandboxTerrain;
  const currentDisaster =
    mode === 'mission' ? activeMission.disasterType : sandboxDisaster;
  const currentBuildings =
    mode === 'mission'
      ? missionBuildings[activeMission.id] ?? createEmptyBuildings()
      : sandboxBuildings;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const resetSimulation = useCallback(() => {
    clearTimers();
    setIsSimulating(false);
    setSimulationStep(-1);
    setSimulationResult(null);
  }, [clearTimers]);

  // Recalculate immediately if user switches Morning / Day / Night after a completed simulation
  useEffect(() => {
    if (simulationResult && simulationStep >= 4 && !isSimulating) {
      const updated = runDisasterSimulation(
        currentTerrain,
        currentBuildings,
        currentDisaster,
        timeOfDay
      );
      setSimulationResult(updated);
    }
  }, [
    timeOfDay,
    currentTerrain,
    currentBuildings,
    currentDisaster,
    simulationResult,
    simulationStep,
    isSimulating,
  ]);

  const updateCurrentBuildings = useCallback(
    (updater: (prev: (BuildingType | null)[][]) => (BuildingType | null)[][]) => {
      if (mode === 'mission') {
        setMissionBuildings((prev) => ({
          ...prev,
          [activeMission.id]: updater(
            prev[activeMission.id] ?? createEmptyBuildings()
          ),
        }));
      } else {
        setSandboxBuildings((prev) => updater(prev));
      }
    },
    [mode, activeMission.id]
  );

  const handleModeChange = (nextMode: GameMode) => {
    resetSimulation();
    setNoticeMessage(null);
    setMode(nextMode);
    if (nextMode === 'mission' && selectedTool.kind === 'terrain') {
      setSelectedTool({ kind: 'building', type: 'house' });
    }
  };

  const handleSelectMission = (missionId: string) => {
    resetSimulation();
    setNoticeMessage(null);
    setActiveMissionId(missionId);
  };

  const handleTileClick = (row: number, col: number) => {
    setNoticeMessage(null);
    if (isSimulating) return;

    // Reset previous finished simulation when editing the map
    if (simulationResult) {
      resetSimulation();
    }

    if (selectedTool.kind === 'terrain') {
      if (mode !== 'sandbox') return;
      const nextTerrainType = selectedTool.type;
      setSandboxTerrain((prev) => {
        const copy = cloneTerrain(prev);
        copy[row][col] = nextTerrainType;
        return copy;
      });
      // Remove incompatible building if terrain became river/sea
      const existingB = currentBuildings[row][col];
      if (
        existingB &&
        !BUILDING_META[existingB].allowedTerrains.includes(nextTerrainType)
      ) {
        updateCurrentBuildings((prev) => {
          const copy = prev.map((r) => [...r]);
          copy[row][col] = null;
          return copy;
        });
      }
      return;
    }

    if (selectedTool.kind === 'erase') {
      updateCurrentBuildings((prev) => {
        const copy = prev.map((r) => [...r]);
        copy[row][col] = null;
        return copy;
      });
      return;
    }

    // Placing a building / protection tool
    const targetBuilding = selectedTool.type;
    const terrain = currentTerrain[row][col];
    const meta = BUILDING_META[targetBuilding];

    if (!meta.allowedTerrains.includes(terrain)) {
      setNoticeMessage(
        `ไม่สามารถวาง "${meta.name}" บนพื้นที่ "${TERRAIN_META[terrain].name}" ได้`
      );
      return;
    }

    updateCurrentBuildings((prev) => {
      const copy = prev.map((r) => [...r]);
      // Toggle off if clicking the same building type already on tile
      copy[row][col] = copy[row][col] === targetBuilding ? null : targetBuilding;
      return copy;
    });
  };

  const handleClearBuildings = () => {
    resetSimulation();
    setNoticeMessage(null);
    updateCurrentBuildings(() => createEmptyBuildings());
  };

  const handleRunSimulation = () => {
    clearTimers();
    setNoticeMessage(null);

    const result = runDisasterSimulation(
      currentTerrain,
      currentBuildings,
      currentDisaster,
      timeOfDay
    );

    setSimulationResult(result);
    setIsSimulating(true);
    setSimulationStep(0);

    const step1 = window.setTimeout(() => setSimulationStep(1), 380);
    const step2 = window.setTimeout(() => setSimulationStep(2), 760);
    const step3 = window.setTimeout(() => setSimulationStep(3), 1140);
    const step4 = window.setTimeout(() => {
      setSimulationStep(4);
      setIsSimulating(false);
    }, 1520);

    timersRef.current = [step1, step2, step3, step4];
  };

  const handleGenerateMapCode = () => {
    return encodeMapCode(sandboxTerrain, sandboxDisaster);
  };

  const handleLoadMapCode = (rawCode: string): boolean => {
    const decoded = decodeMapCode(rawCode);
    if (!decoded) return false;
    resetSimulation();
    setMode('sandbox');
    setSandboxTerrain(decoded.grid);
    setSandboxDisaster(decoded.disasterType);
    setSandboxBuildings(createEmptyBuildings());
    setNoticeMessage(
      `โหลดแผนที่สำเร็จ! ภัยพิบัติที่ต้องรับมือ: ${DISASTER_META[decoded.disasterType].label}`
    );
    return true;
  };

  const handleDownloadPng = () => {
    const missionTitle =
      mode === 'mission'
        ? activeMission.title
        : `แผนที่สร้างเอง (${DISASTER_META[sandboxDisaster].shortLabel})`;

    downloadWorkAsPng({
      studentName,
      studentNo,
      reflection,
      missionTitle,
      disasterType: currentDisaster,
      timeOfDay,
      terrainGrid: currentTerrain,
      buildingGrid: currentBuildings,
      simulationResult: simulationStep >= 4 ? simulationResult : null,
    });
  };

  const buildingCounts = useMemo(
    () => countPlacedBuildings(currentBuildings),
    [currentBuildings]
  );

  const terrainLegend: { type: TerrainType; color: string }[] = [
    { type: 'mountain', color: 'bg-[#53945d]' },
    { type: 'foothill', color: 'bg-[#6eb368]' },
    { type: 'upland', color: 'bg-[#99cb66]' },
    { type: 'lowland', color: 'bg-[#74c66d]' },
    { type: 'river', color: 'bg-[#38a7e0]' },
    { type: 'sea', color: 'bg-[#1d82c4]' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderBar
        mode={mode}
        onModeChange={handleModeChange}
        timeOfDay={timeOfDay}
        onTimeChange={setTimeOfDay}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Mission / Sandbox & Building Tools */}
          <div className="order-2 lg:order-1 lg:col-span-3">
            <ToolPalette
              mode={mode}
              activeMission={activeMission}
              onSelectMission={handleSelectMission}
              disasterType={currentDisaster}
              onDisasterTypeChange={(d) => {
                resetSimulation();
                setSandboxDisaster(d);
              }}
              selectedTool={selectedTool}
              onSelectTool={(tool) => {
                setNoticeMessage(null);
                setSelectedTool(tool);
              }}
              onClearBuildings={handleClearBuildings}
              buildingCounts={buildingCounts}
              onGenerateMapCode={handleGenerateMapCode}
              onLoadMapCode={handleLoadMapCode}
            />
          </div>

          {/* Center Column: Interactive 3D Isometric 2.5D Diorama Stage */}
          <div className="order-1 lg:order-2 lg:col-span-6">
            {noticeMessage && (
              <div
                role="status"
                className="mb-3 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900"
              >
                <Info className="h-4 w-4 shrink-0 text-amber-600" />
                <span>{noticeMessage}</span>
              </div>
            )}

            <IsometricMap
              terrainGrid={currentTerrain}
              buildingGrid={currentBuildings}
              timeOfDay={timeOfDay}
              disasterType={currentDisaster}
              selectedTool={selectedTool}
              simulationResult={simulationResult}
              simulationStep={simulationStep}
              isSimulating={isSimulating}
              onTileClick={handleTileClick}
            />

            {/* Terrain Elevation Legend */}
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  คำอธิบายลักษณะภูมิประเทศ 6 แบบ และระดับความสูง
                </span>
                <span className="text-[11px] text-slate-500">
                  ชี้หรือคลิกที่ช่องตารางเพื่อดูรายละเอียดพื้นที่
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {terrainLegend.map(({ type, color }) => {
                  const meta = TERRAIN_META[type];
                  return (
                    <div
                      key={type}
                      className="flex items-center gap-2 text-xs text-slate-700"
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-sm shrink-0 border border-black/10 ${color}`}
                      />
                      <span className="truncate font-medium">{meta.name}</span>
                      <span className="text-[11px] tabular-nums text-slate-500 shrink-0">
                        {meta.elevationLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Simulation, Feedback & Reflection PNG Export */}
          <div className="order-3 lg:col-span-3">
            <AnalysisPanel
              timeOfDay={timeOfDay}
              isSimulating={isSimulating}
              simulationResult={simulationStep >= 4 ? simulationResult : null}
              onRunSimulation={handleRunSimulation}
              onResetSimulation={resetSimulation}
              studentName={studentName}
              onStudentNameChange={setStudentName}
              studentNo={studentNo}
              onStudentNoChange={setStudentNo}
              reflection={reflection}
              onReflectionChange={setReflection}
              onDownloadPng={handleDownloadPng}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
