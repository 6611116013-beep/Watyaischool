import { BUILDING_META, DISASTER_META, GRID_SIZE, TERRAIN_META } from '../data/missions';
import {
  BuildingEvaluation,
  BuildingType,
  DisasterType,
  HazardTileState,
  SimulationResult,
  TerrainType,
  TimeOfDay,
} from '../types/game';

const keyOf = (r: number, c: number) => `${r},${c}`;

const ORTHO_DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE;
}

function chebyshevDist(r1: number, c1: number, r2: number, c2: number): number {
  return Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2));
}

export function runDisasterSimulation(
  terrainGrid: TerrainType[][],
  buildingGrid: (BuildingType | null)[][],
  disasterType: DisasterType,
  timeOfDay: TimeOfDay
): SimulationResult {
  const hazardTiles: Record<string, HazardTileState> = {};
  const protectedTiles: Record<string, boolean> = {};
  const litTiles: Record<string, boolean> = {};

  // 1. Collect lights & warning towers
  const lightSources: { r: number; c: number; radius: number }[] = [];
  const warningTowers: { r: number; c: number }[] = [];
  let checkDamCount = 0;
  let totalDefenses = 0;
  let effectiveDefenses = 0;

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const b = buildingGrid[r][c];
      if (!b) continue;
      if (BUILDING_META[b].category === 'protection') {
        totalDefenses++;
      }
      if (b === 'solar_light') {
        lightSources.push({ r, c, radius: 2 });
      } else if (b === 'warning_tower') {
        lightSources.push({ r, c, radius: 2 });
        warningTowers.push({ r, c });
      } else if (b === 'check_dam') {
        checkDamCount++;
      }
    }
  }

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const isLit = lightSources.some(
        (src) => chebyshevDist(r, c, src.r, src.c) <= src.radius
      );
      if (isLit) {
        litTiles[keyOf(r, c)] = true;
      }
    }
  }

  // 2. Propagate physical disaster across the 8x8 terrain
  interface QueueNode {
    r: number;
    c: number;
    step: number;
    intensity: number;
  }

  const queue: QueueNode[] = [];
  const visitedStep: Record<string, number> = {};

  const markHazard = (
    r: number,
    c: number,
    step: number,
    intensity: number,
    blockedByDefense = false
  ) => {
    const k = keyOf(r, c);
    const prev = hazardTiles[k];
    if (!prev || step < prev.step || intensity > prev.intensity) {
      hazardTiles[k] = { row: r, col: c, step, intensity, blockedByDefense };
    }
    if (blockedByDefense) {
      protectedTiles[k] = true;
    }
  };

  if (disasterType === 'landslide_flashflood') {
    // Origin: mountain ridges and steep foothills
    let hasMountain = false;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (terrainGrid[r][c] === 'mountain') hasMountain = true;
      }
    }

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = terrainGrid[r][c];
        const b = buildingGrid[r][c];
        if (t === 'mountain' || (!hasMountain && t === 'foothill')) {
          if (b === 'vetiver_forest') {
            protectedTiles[keyOf(r, c)] = true;
            effectiveDefenses++;
          } else {
            markHazard(r, c, 0, 1);
            visitedStep[keyOf(r, c)] = 0;
            queue.push({ r, c, step: 0, intensity: 1 });
          }
        }
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.step >= 3) continue;

      const curElev = TERRAIN_META[terrainGrid[cur.r][cur.c]].elevationMeters;

      for (const [dr, dc] of ORTHO_DIRS) {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        if (!inBounds(nr, nc)) continue;

        const nt = terrainGrid[nr][nc];
        const nb = buildingGrid[nr][nc];
        const nextElev = TERRAIN_META[nt].elevationMeters;

        // Water & mud flow downhill or along flat valley channels
        if (nextElev > curElev) continue;
        if (nt === 'sea') continue;

        // Avoid spilling onto upland plateaus unless directly under an unshielded steep mountain/foothill
        if (nt === 'upland' && curElev - nextElev < 15) continue;
        if (nt === 'upland' && terrainGrid[cur.r][cur.c] === 'river') continue;

        const nk = keyOf(nr, nc);
        const nextStep = cur.step + 1;

        if (nb === 'check_dam' || nb === 'levee_seawall' || nb === 'vetiver_forest') {
          markHazard(nr, nc, nextStep, 0.25, true);
          effectiveDefenses++;
          continue; // Stops propagation through this tile
        }

        if (visitedStep[nk] !== undefined && visitedStep[nk] <= nextStep) {
          continue;
        }

        visitedStep[nk] = nextStep;
        const nextIntensity = nt === 'foothill' ? 0.95 : nt === 'river' ? 0.9 : 0.75;
        markHazard(nr, nc, nextStep, nextIntensity, false);

        // Keep flowing along river/foothill/lowland
        if (nt === 'foothill' || nt === 'river' || (nt === 'lowland' && nextStep < 3)) {
          queue.push({ r: nr, c: nc, step: nextStep, intensity: nextIntensity });
        }
      }
    }
  } else if (disasterType === 'river_flood') {
    // Check dams on rivers or foothills slow flood reach
    const maxFloodSteps = checkDamCount >= 2 ? 1 : checkDamCount === 1 ? 2 : 3;

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (terrainGrid[r][c] === 'river') {
          const b = buildingGrid[r][c];
          if (b === 'check_dam') {
            protectedTiles[keyOf(r, c)] = true;
            effectiveDefenses++;
            markHazard(r, c, 0, 0.4, true);
            // Check dam prevents direct overflow from this specific river cell
            continue;
          }
          markHazard(r, c, 0, 1);
          visitedStep[keyOf(r, c)] = 0;
          queue.push({ r, c, step: 0, intensity: 1 });
        }
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.step >= maxFloodSteps) continue;

      for (const [dr, dc] of ORTHO_DIRS) {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        if (!inBounds(nr, nc)) continue;

        const nt = terrainGrid[nr][nc];
        const nb = buildingGrid[nr][nc];
        // Flood only enters lowland (and river) — upland (+12m), foothill (+24m), mountain (+45m) stay dry!
        if (nt !== 'lowland' && nt !== 'river') continue;

        const nk = keyOf(nr, nc);
        const nextStep = cur.step + 1;

        if (nb === 'levee_seawall') {
          markHazard(nr, nc, nextStep, 0.2, true);
          effectiveDefenses++;
          continue; // Levee blocks floodwater!
        }

        const effectiveNextStep =
          nb === 'vetiver_forest' ? nextStep + 1 : nextStep;

        if (nb === 'vetiver_forest') {
          effectiveDefenses++;
        }

        if (visitedStep[nk] !== undefined && visitedStep[nk] <= effectiveNextStep) {
          continue;
        }

        if (effectiveNextStep <= maxFloodSteps) {
          visitedStep[nk] = effectiveNextStep;
          const intensity = Math.max(0.5, 1 - effectiveNextStep * 0.18);
          markHazard(nr, nc, nextStep, intensity, false);
          queue.push({ r: nr, c: nc, step: effectiveNextStep, intensity });
        }
      }
    }
  } else if (disasterType === 'storm_surge') {
    const maxSurgeSteps = 3;

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (terrainGrid[r][c] === 'sea') {
          markHazard(r, c, 0, 1);
          visitedStep[keyOf(r, c)] = 0;
          queue.push({ r, c, step: 0, intensity: 1 });
        }
      }
    }

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.step >= maxSurgeSteps) continue;

      for (const [dr, dc] of ORTHO_DIRS) {
        const nr = cur.r + dr;
        const nc = cur.c + dc;
        if (!inBounds(nr, nc)) continue;

        const nt = terrainGrid[nr][nc];
        const nb = buildingGrid[nr][nc];
        // Storm surge hits coastal lowlands and pushes up river mouths; upland/foothill/mountain are safe
        if (nt !== 'lowland' && nt !== 'river') continue;

        const nk = keyOf(nr, nc);
        const nextStep = cur.step + 1;

        if (nb === 'levee_seawall') {
          markHazard(nr, nc, nextStep, 0.2, true);
          effectiveDefenses++;
          continue; // Seawall stops the storm surge wave
        }

        if (nb === 'vetiver_forest') {
          // Mangrove / coastal forest buffers wave energy
          markHazard(nr, nc, nextStep, 0.4, true);
          effectiveDefenses++;
          if (nextStep >= 2) continue;
          visitedStep[nk] = nextStep + 1;
          queue.push({ r: nr, c: nc, step: nextStep + 1, intensity: 0.55 });
          continue;
        }

        if (visitedStep[nk] !== undefined && visitedStep[nk] <= nextStep) {
          continue;
        }

        visitedStep[nk] = nextStep;
        const intensity = nt === 'river' ? 0.9 : Math.max(0.55, 1 - nextStep * 0.16);
        markHazard(nr, nc, nextStep, intensity, false);
        queue.push({ r: nr, c: nc, step: nextStep, intensity });
      }
    }
  }

  // Mark warning tower protection zones if warning tower itself is safe
  let hasSafeWarningTower = false;
  for (const wt of warningTowers) {
    const h = hazardTiles[keyOf(wt.r, wt.c)];
    if (!h || h.blockedByDefense) {
      hasSafeWarningTower = true;
      effectiveDefenses++;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (chebyshevDist(r, c, wt.r, wt.c) <= 3) {
            protectedTiles[keyOf(r, c)] = true;
          }
        }
      }
    }
  }

  // 3. Evaluate community buildings (houses & shelters)
  const buildingEvaluations: BuildingEvaluation[] = [];
  let totalHouses = 0;
  let safeHouses = 0;
  let totalShelters = 0;
  let safeShelters = 0;
  let unlitCommunityCount = 0;

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const b = buildingGrid[r][c];
      if (b !== 'house' && b !== 'shelter') continue;

      const t = terrainGrid[r][c];
      const terrainInfo = TERRAIN_META[t];
      const k = keyOf(r, c);
      const hazard = hazardTiles[k];
      const hitByHazard = Boolean(hazard && !hazard.blockedByDefense);
      const isLit = Boolean(litTiles[k]);
      const nightVisibilityIssue = timeOfDay === 'night' && !isLit;

      if (b === 'house') totalHouses++;
      if (b === 'shelter') totalShelters++;

      if (nightVisibilityIssue) {
        unlitCommunityCount++;
      }

      let status: 'safe' | 'risk' = 'safe';
      let reason = '';

      if (hitByHazard) {
        status = 'risk';
        if (disasterType === 'landslide_flashflood') {
          reason = `ตั้งอยู่ในพื้นที่${terrainInfo.name} (${terrainInfo.elevationLabel}) ซึ่งเป็นทางน้ำป่าหรือพื้นที่เสี่ยงดินถล่มโดยไม่มีแนวปลูกป่า/ฝายป้องกัน`;
        } else if (disasterType === 'river_flood') {
          reason = `ตั้งอยู่บน${terrainInfo.name} (${terrainInfo.elevationLabel}) ใกล้แม่น้ำและไม่มีคันกั้นน้ำ ทำให้ถูกน้ำล้นตลิ่งเข้าท่วม`;
        } else {
          reason = `ตั้งอยู่บน${terrainInfo.name} (${terrainInfo.elevationLabel}) ใกล้ชายฝั่งโดยไม่มีเขื่อนกันคลื่นหรือป่าชายเลนบังคลื่น`;
        }
      } else if (nightVisibilityIssue) {
        status = 'risk';
        reason = `พื้นที่พ้นภัยทางกายภาพ แต่เกิดเหตุในช่วงค่ำและไม่มีเสาไฟโซลาร์เซลล์หรือหอเตือนภัยในรัศมีใกล้เคียง ทำให้ทัศนวิสัยมืดและอพยพยาก`;
      } else {
        status = 'safe';
        if (b === 'house') safeHouses++;
        if (b === 'shelter') safeShelters++;
        reason =
          t === 'upland'
            ? `ตั้งอยู่บน${terrainInfo.name} (${terrainInfo.elevationLabel}) ซึ่งสูงพ้นระดับภัยพิบัติ${timeOfDay === 'night' ? ' และมีแสงสว่างนำทางอพยพชัดเจน' : ''}`
            : `ได้รับการป้องกันจากแนวป้องกันภัยพิบัติในพื้นที่${terrainInfo.name}อย่างเหมาะสม`;
      }

      buildingEvaluations.push({
        row: r,
        col: c,
        building: b,
        status,
        reason,
        litAtNight: isLit,
      });
    }
  }

  // 4. Calculate Score (out of 100)
  const totalCommunity = totalHouses + totalShelters;
  const safeCommunity = safeHouses + safeShelters;
  const reasons: string[] = [];

  let score = 0;
  let nightPenaltyApplied = false;

  if (totalCommunity === 0) {
    score = 0;
    reasons.push(
      'ยังไม่มีการวางบ้านเรือนหรือศูนย์อพยพบนแผนที่ กรุณาวางสิ่งปลูกสร้างชุมชนอย่างน้อย 1 บ้านเรือน และ 1 ศูนย์อพยพก่อนจำลองภัยพิบัติ'
    );
  } else {
    // 55 pts: Survival of placed community buildings
    const survivalScore = Math.round((safeCommunity / totalCommunity) * 55);

    // 15 pts: Community planning completeness (House + Shelter)
    let planningScore = 0;
    if (totalHouses > 0) planningScore += 8;
    if (totalShelters > 0) planningScore += 7;

    // 15 pts: Effective protection & warning tower
    let defenseScore = 0;
    if (effectiveDefenses > 0) {
      defenseScore += Math.min(8, effectiveDefenses * 4);
    } else if (safeCommunity === totalCommunity && totalCommunity > 0) {
      // Natural smart siting on high ground still earns partial credit
      defenseScore += 5;
    }
    if (hasSafeWarningTower) {
      defenseScore += 7;
    }

    // 15 pts: Time-of-day visibility & evacuation readiness
    let visibilityScore = 15;
    if (timeOfDay === 'night') {
      if (unlitCommunityCount > 0) {
        nightPenaltyApplied = true;
        const litRatio = Math.max(0, (totalCommunity - unlitCommunityCount) / totalCommunity);
        visibilityScore = Math.round(litRatio * 8); // Heavy penalty when unlit at night
      }
    } else if (totalShelters === 0 || safeShelters === 0) {
      visibilityScore = 8;
    }

    score = Math.min(100, survivalScore + planningScore + defenseScore + visibilityScore);

    // Build clear geographical explanations
    if (totalHouses === 0) {
      reasons.push('ควรวาง "บ้านเรือน" เพื่อจำลองผลกระทบต่อที่อยู่อาศัยของชุมชน');
    }
    if (totalShelters === 0) {
      reasons.push('ยังไม่มี "ศูนย์อพยพ / โรงเรียน" สำหรับให้ชาวบ้านหนีภัยขึ้นที่ปลอดภัย');
    } else if (safeShelters === totalShelters) {
      reasons.push('ศูนย์อพยพตั้งอยู่ในจุดที่ปลอดภัย สามารถรองรับชาวบ้านในยามฉุกเฉินได้');
    } else {
      reasons.push('ศูนย์อพยพบางแห่งยังอยู่ในจุดเสี่ยงภัย ควรย้ายไปตั้งบน "เนินสูง/ที่ดอน (+12 ม.)" หรือสร้างแนวป้องกัน');
    }

    if (safeHouses === totalHouses && totalHouses > 0) {
      reasons.push(
        `บ้านเรือนทั้งหมด (${safeHouses}/${totalHouses} หลัง) ปลอดภัยจาก${DISASTER_META[disasterType].label} เพราะเลือกทำเลพ้นทางภัยหรือมีเครื่องมือป้องกันถูกจุด`
      );
    } else if (totalHouses > 0) {
      reasons.push(
        `บ้านเรือนได้รับผลกระทบ ${totalHouses - safeHouses} จาก ${totalHouses} หลัง เนื่องจากตั้งอยู่ในจุดที่ลักษณะภูมิประเทศเอื้อให้ภัยพิบัติเข้าถึง`
      );
    }

    if (disasterType === 'landslide_flashflood') {
      reasons.push(
        effectiveDefenses > 0
          ? 'แนวปลูกป่า/หญ้าแฝกและฝายชะลอน้ำช่วยยึดหน้าดินบนเชิงเขาและลดความแรงของน้ำป่าไหลหลากได้ดี'
          : 'คำแนะนำเชิงภูมิศาสตร์: บนภูเขาและเชิงเขาลาดชันควรวาง "แนวปลูกป่า/หญ้าแฝก" และ "ฝายชะลอน้ำ" ในลำน้ำตอนบน'
      );
    } else if (disasterType === 'river_flood') {
      reasons.push(
        effectiveDefenses > 0
          ? 'คันกั้นน้ำและฝายชะลอน้ำช่วยสกัดกั้นน้ำล้นตลิ่งไม่ให้ไหลเข้าท่วมพื้นที่ราบลุ่มด้านหลังได้'
          : 'คำแนะนำเชิงภูมิศาสตร์: ที่ราบลุ่มริมแม่น้ำ (+3 ม.) น้ำท่วมถึงง่าย ควรสร้าง "คันกั้นน้ำ" ขวางทางน้ำหรือย้ายบ้านขึ้น "เนินสูง (+12 ม.)"'
      );
    } else {
      reasons.push(
        effectiveDefenses > 0
          ? 'เขื่อนกันคลื่นและแนวป่าชายเลนช่วยลดพลังงานคลื่นซัดฝั่งก่อนถึงพื้นที่ชุมชน'
          : 'คำแนะนำเชิงภูมิศาสตร์: ชุมชนชายฝั่งทะเลควรวาง "เขื่อนกันคลื่น" และ "แนวปลูกป่า" แนบชายฝั่ง พร้อมตั้งบ้านบนที่ดอน'
      );
    }

    if (timeOfDay === 'night') {
      if (nightPenaltyApplied) {
        reasons.push(
          `⚠️ เงื่อนไขช่วงค่ำ: พบสิ่งปลูกสร้าง ${unlitCommunityCount} แห่งขาดแสงสว่างและสัญญาณเตือนภัยใกล้เคียง คะแนนความปลอดภัยจึงลดลงเพราะทัศนวิสัยมืดมิด (ควรวางเสาไฟโซลาร์เซลล์หรือหอเตือนภัยใกล้บ้านเรือนและศูนย์อพยพ)`
        );
      } else {
        reasons.push(
          'แสงสว่างจากเสาไฟโซลาร์เซลล์และไฟสัญญาณบนหอเตือนภัยช่วยให้มองเห็นเส้นทางอพยพชัดเจนแม้เกิดภัยพิบัติในช่วงค่ำ'
        );
      }
    }
  }

  let gradeLabel = 'ต้องปรับปรุงผังชุมชน';
  if (score >= 90) gradeLabel = 'ชุมชนต้นแบบรับมือภัยพิบัติยอดเยี่ยม';
  else if (score >= 75) gradeLabel = 'ชุมชนปลอดภัยระดับดี';
  else if (score >= 50) gradeLabel = 'ชุมชนพอรับมือได้ แต่ยังมีจุดเสี่ยง';

  return {
    disasterType,
    timeOfDay,
    score,
    maxScore: 100,
    gradeLabel,
    hazardTiles,
    protectedTiles,
    litTiles,
    buildingEvaluations,
    reasons,
    nightPenaltyApplied,
    stats: {
      totalHouses,
      safeHouses,
      totalShelters,
      safeShelters,
      defensesPlaced: totalDefenses,
      effectiveDefenses,
      hasWarningTower: hasSafeWarningTower,
      hasSolarLights: lightSources.length > warningTowers.length,
    },
  };
}
