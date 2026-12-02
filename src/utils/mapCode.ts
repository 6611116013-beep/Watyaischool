import { GRID_SIZE } from '../data/missions';
import { DisasterType, TerrainType } from '../types/game';

const TERRAIN_TO_CHAR: Record<TerrainType, string> = {
  mountain: 'M',
  foothill: 'F',
  upland: 'U',
  lowland: 'L',
  river: 'R',
  sea: 'S',
};

const CHAR_TO_TERRAIN: Record<string, TerrainType> = {
  M: 'mountain',
  F: 'foothill',
  U: 'upland',
  L: 'lowland',
  R: 'river',
  S: 'sea',
};

const DISASTER_TO_CODE: Record<DisasterType, string> = {
  landslide_flashflood: '1',
  river_flood: '2',
  storm_surge: '3',
};

const CODE_TO_DISASTER: Record<string, DisasterType> = {
  '1': 'landslide_flashflood',
  '2': 'river_flood',
  '3': 'storm_surge',
};

/**
 * Encodes an 8x8 terrain grid + disaster type into a compact, readable share code.
 * Uses simple run-length encoding: e.g. DRC1-1-3M2F3U...
 */
export function encodeMapCode(
  grid: TerrainType[][],
  disasterType: DisasterType
): string {
  const flat: string[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      flat.push(TERRAIN_TO_CHAR[grid[r][c]] ?? 'L');
    }
  }

  let rle = '';
  let i = 0;
  while (i < flat.length) {
    const ch = flat[i];
    let count = 1;
    while (i + count < flat.length && flat[i + count] === ch && count < 99) {
      count++;
    }
    rle += count > 1 ? `${count}${ch}` : ch;
    i += count;
  }

  return `DRC-${DISASTER_TO_CODE[disasterType]}-${rle}`;
}

export function decodeMapCode(
  rawCode: string
): { grid: TerrainType[][]; disasterType: DisasterType } | null {
  const cleaned = rawCode.trim().toUpperCase();
  const match = cleaned.match(/^DRC-([123])-([0-9MFULRS]+)$/);
  if (!match) return null;

  const disasterType = CODE_TO_DISASTER[match[1]];
  const rle = match[2];
  if (!disasterType) return null;

  const flat: TerrainType[] = [];
  const tokenRegex = /(\d*)([MFULRS])/g;
  let token: RegExpExecArray | null;

  while ((token = tokenRegex.exec(rle)) !== null) {
    const count = token[1] ? parseInt(token[1], 10) : 1;
    const terrain = CHAR_TO_TERRAIN[token[2]];
    if (!terrain || count <= 0 || flat.length + count > GRID_SIZE * GRID_SIZE) {
      return null;
    }
    for (let k = 0; k < count; k++) {
      flat.push(terrain);
    }
  }

  if (flat.length !== GRID_SIZE * GRID_SIZE) {
    return null;
  }

  const grid: TerrainType[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    grid.push(flat.slice(r * GRID_SIZE, (r + 1) * GRID_SIZE));
  }

  return { grid, disasterType };
}
