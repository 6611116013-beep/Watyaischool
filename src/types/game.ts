export type TerrainType =
  | 'mountain'
  | 'foothill'
  | 'upland'
  | 'lowland'
  | 'river'
  | 'sea';

export type BuildingType =
  | 'house'
  | 'shelter'
  | 'check_dam'
  | 'vetiver_forest'
  | 'levee_seawall'
  | 'warning_tower'
  | 'solar_light';

export type ToolSelection =
  | { kind: 'building'; type: BuildingType }
  | { kind: 'erase' }
  | { kind: 'terrain'; type: TerrainType };

export type TimeOfDay = 'morning' | 'day' | 'night';

export type DisasterType =
  | 'landslide_flashflood'
  | 'river_flood'
  | 'storm_surge';

export type GameMode = 'mission' | 'sandbox';

export interface TileCoord {
  row: number;
  col: number;
}

export interface TileCell {
  row: number;
  col: number;
  terrain: TerrainType;
  building: BuildingType | null;
}

export interface TerrainMeta {
  type: TerrainType;
  name: string;
  elevationLabel: string;
  elevationMeters: number;
  blockHeight: number;
  description: string;
  riskSummary: string;
  canBuildCommunity: boolean;
}

export interface BuildingMeta {
  type: BuildingType;
  category: 'community' | 'protection';
  name: string;
  shortName: string;
  description: string;
  recommendedTerrains: TerrainType[];
  allowedTerrains: TerrainType[];
}

export interface MissionConfig {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  disasterType: DisasterType;
  disasterLabel: string;
  brief: string;
  learningGoal: string;
  grid: TerrainType[][];
}

export interface BuildingEvaluation {
  row: number;
  col: number;
  building: BuildingType;
  status: 'safe' | 'risk';
  reason: string;
  litAtNight: boolean;
}

export interface HazardTileState {
  row: number;
  col: number;
  step: number; // 0..3 progression wave
  intensity: number; // 0..1
  blockedByDefense: boolean;
}

export interface SimulationResult {
  disasterType: DisasterType;
  timeOfDay: TimeOfDay;
  score: number;
  maxScore: number;
  gradeLabel: string;
  hazardTiles: Record<string, HazardTileState>;
  protectedTiles: Record<string, boolean>;
  litTiles: Record<string, boolean>;
  buildingEvaluations: BuildingEvaluation[];
  reasons: string[];
  nightPenaltyApplied: boolean;
  stats: {
    totalHouses: number;
    safeHouses: number;
    totalShelters: number;
    safeShelters: number;
    defensesPlaced: number;
    effectiveDefenses: number;
    hasWarningTower: boolean;
    hasSolarLights: boolean;
  };
}
