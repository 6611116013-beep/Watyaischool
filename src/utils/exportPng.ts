import { BUILDING_META, DISASTER_META, GRID_SIZE, TERRAIN_META } from '../data/missions';
import {
  BuildingType,
  DisasterType,
  SimulationResult,
  TerrainType,
  TimeOfDay,
} from '../types/game';

interface ExportPngOptions {
  studentName: string;
  studentNo: string;
  reflection: string;
  missionTitle: string;
  disasterType: DisasterType;
  timeOfDay: TimeOfDay;
  terrainGrid: TerrainType[][];
  buildingGrid: (BuildingType | null)[][];
  simulationResult: SimulationResult | null;
}

const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'ช่วงเช้า (แสงอุ่น)',
  day: 'ช่วงกลางวัน (สว่างสดใส)',
  night: 'ช่วงค่ำ (ทดสอบทัศนวิสัย)',
};

function getCanvasColors(terrain: TerrainType, timeOfDay: TimeOfDay) {
  if (timeOfDay === 'night') {
    switch (terrain) {
      case 'mountain':
        return { top: '#244b3c', left: '#1a362c', right: '#122620' };
      case 'foothill':
        return { top: '#2e5d43', left: '#214531', right: '#173224' };
      case 'upland':
        return { top: '#3c6e47', left: '#2d5336', right: '#203d27' };
      case 'lowland':
        return { top: '#2c6647', left: '#204d35', right: '#163826' };
      case 'river':
        return { top: '#134e7a', left: '#0e3a5c', right: '#092a44' };
      case 'sea':
        return { top: '#0c3b66', left: '#082a4a', right: '#051e36' };
    }
  }
  if (timeOfDay === 'morning') {
    switch (terrain) {
      case 'mountain':
        return { top: '#639b66', left: '#527858', right: '#3d5c43' };
      case 'foothill':
        return { top: '#7cb56b', left: '#698c54', right: '#516d41' };
      case 'upland':
        return { top: '#a7cc70', left: '#8d9e57', right: '#6e7b43' };
      case 'lowland':
        return { top: '#83ca73', left: '#68a25b', right: '#4f7f45' };
      case 'river':
        return { top: '#43a5d8', left: '#2c82b5', right: '#1e638e' };
      case 'sea':
        return { top: '#2684c2', left: '#1b6497', right: '#134c75' };
    }
  }
  switch (terrain) {
    case 'mountain':
      return { top: '#53945d', left: '#46744f', right: '#33583b' };
    case 'foothill':
      return { top: '#6eb368', left: '#589154', right: '#42703f' };
    case 'upland':
      return { top: '#99cb66', left: '#7aa650', right: '#5f843d' };
    case 'lowland':
      return { top: '#74c66d', left: '#5aa254', right: '#437f3e' };
    case 'river':
      return { top: '#38a7e0', left: '#2482b8', right: '#19638f' };
    case 'sea':
      return { top: '#1d82c4', left: '#156296', right: '#0e4973' };
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapThaiText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const ch of Array.from(para)) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export function downloadWorkAsPng(opts: ExportPngOptions): void {
  const width = 1600;
  const height = 1020;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Header Banner
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, 108);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px Prompt, Kanit, sans-serif';
  ctx.fillText(
    'นักวางผังชุมชนรับมือภัยพิบัติ (Disaster-Ready Community)',
    44,
    52
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 18px Prompt, Kanit, sans-serif';
  ctx.fillText(
    `วิชาสังคมศึกษา ชั้น ป.6 (ส 5.1 ป.6/2) · ${opts.missionTitle} · ${TIME_LABELS[opts.timeOfDay]}`,
    44,
    84
  );

  // Left Stage Card (Isometric Map Snapshot)
  const mapCardX = 40;
  const mapCardY = 136;
  const mapCardW = 900;
  const mapCardH = 844;

  const skyGrad = ctx.createLinearGradient(0, mapCardY, 0, mapCardY + mapCardH);
  if (opts.timeOfDay === 'night') {
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(1, '#1e1b4b');
  } else if (opts.timeOfDay === 'morning') {
    skyGrad.addColorStop(0, '#ffedd5');
    skyGrad.addColorStop(1, '#ffe4e6');
  } else {
    skyGrad.addColorStop(0, '#bae6fd');
    skyGrad.addColorStop(1, '#ecfdf5');
  }

  drawRoundedRect(ctx, mapCardX, mapCardY, mapCardW, mapCardH, 22);
  ctx.fillStyle = skyGrad;
  ctx.fill();
  ctx.strokeStyle = opts.timeOfDay === 'night' ? '#312e81' : '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Map header pill inside stage
  ctx.fillStyle = opts.timeOfDay === 'night' ? '#e2e8f0' : '#0f172a';
  ctx.font = '600 20px Prompt, Kanit, sans-serif';
  ctx.fillText(
    `ภัยพิบัติที่จำลอง: ${DISASTER_META[opts.disasterType].label}`,
    mapCardX + 28,
    mapCardY + 42
  );

  // Draw 8x8 Isometric Diorama
  const tileW = 48;
  const tileH = 24;
  const originX = mapCardX + 450;
  const originY = mapCardY + 230;
  const baseDepth = 18;

  const evalMap: Record<string, 'safe' | 'risk'> = {};
  if (opts.simulationResult) {
    for (const ev of opts.simulationResult.buildingEvaluations) {
      evalMap[`${ev.row},${ev.col}`] = ev.status;
    }
  }

  const ordered: { r: number; c: number }[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      ordered.push({ r, c });
    }
  }
  ordered.sort((a, b) => a.r + a.c - (b.r + b.c) || a.r - b.r);

  for (const { r, c } of ordered) {
    const terrain = opts.terrainGrid[r][c];
    const building = opts.buildingGrid[r][c];
    const h = TERRAIN_META[terrain].blockHeight;
    const colors = getCanvasColors(terrain, opts.timeOfDay);
    const cx = originX + (c - r) * tileW;
    const cy = originY + (c + r) * tileH;
    const topY = cy - h;

    // Left wall
    ctx.beginPath();
    ctx.moveTo(cx - tileW, topY);
    ctx.lineTo(cx, topY + tileH);
    ctx.lineTo(cx, cy + tileH + baseDepth);
    ctx.lineTo(cx - tileW, cy + baseDepth);
    ctx.closePath();
    ctx.fillStyle = colors.left;
    ctx.fill();

    // Right wall
    ctx.beginPath();
    ctx.moveTo(cx, topY + tileH);
    ctx.lineTo(cx + tileW, topY);
    ctx.lineTo(cx + tileW, cy + baseDepth);
    ctx.lineTo(cx, cy + tileH + baseDepth);
    ctx.closePath();
    ctx.fillStyle = colors.right;
    ctx.fill();

    // Top diamond
    ctx.beginPath();
    ctx.moveTo(cx, topY - tileH);
    ctx.lineTo(cx + tileW, topY);
    ctx.lineTo(cx, topY + tileH);
    ctx.lineTo(cx - tileW, topY);
    ctx.closePath();
    ctx.fillStyle = colors.top;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Mountain peak
    if (terrain === 'mountain') {
      ctx.beginPath();
      ctx.moveTo(cx, topY - 36);
      ctx.lineTo(cx - 30, topY);
      ctx.lineTo(cx, topY + 12);
      ctx.closePath();
      ctx.fillStyle = opts.timeOfDay === 'night' ? '#2e5749' : '#5f9c67';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx, topY - 36);
      ctx.lineTo(cx, topY + 12);
      ctx.lineTo(cx + 30, topY);
      ctx.closePath();
      ctx.fillStyle = opts.timeOfDay === 'night' ? '#1b382f' : '#3f6e47';
      ctx.fill();
    }

    // Hazard overlay
    const hazard = opts.simulationResult?.hazardTiles[`${r},${c}`];
    if (hazard && !hazard.blockedByDefense) {
      ctx.beginPath();
      ctx.moveTo(cx, topY - tileH);
      ctx.lineTo(cx + tileW, topY);
      ctx.lineTo(cx, topY + tileH);
      ctx.lineTo(cx - tileW, topY);
      ctx.closePath();
      ctx.fillStyle =
        opts.disasterType === 'landslide_flashflood' &&
        (terrain === 'mountain' || terrain === 'foothill')
          ? 'rgba(180, 83, 9, 0.7)'
          : 'rgba(2, 132, 199, 0.68)';
      ctx.fill();
    }

    // Simple crisp building glyphs on canvas
    if (building) {
      if (building === 'house' || building === 'shelter') {
        const isShelter = building === 'shelter';
        ctx.fillStyle = isShelter ? '#f8fafc' : '#fef3c7';
        ctx.fillRect(cx - 13, topY - 14, 26, 15);
        ctx.beginPath();
        ctx.moveTo(cx, topY - 26);
        ctx.lineTo(cx - 17, topY - 13);
        ctx.lineTo(cx + 17, topY - 13);
        ctx.closePath();
        ctx.fillStyle = isShelter ? '#2563eb' : '#dc2626';
        ctx.fill();
      } else if (building === 'vetiver_forest') {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(cx - 7, topY - 10, 7, 0, Math.PI * 2);
        ctx.arc(cx + 7, topY - 11, 7.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (building === 'check_dam' || building === 'levee_seawall') {
        ctx.fillStyle = building === 'check_dam' ? '#78716c' : '#cbd5e1';
        ctx.fillRect(cx - 15, topY - 9, 30, 8);
      } else if (building === 'warning_tower') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cx - 3, topY - 22, 6, 22);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(cx, topY - 25, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (building === 'solar_light') {
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 2);
        ctx.lineTo(cx, topY - 18);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(cx + 4, topY - 16, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const status = evalMap[`${r},${c}`];
      if (status) {
        drawRoundedRect(ctx, cx - 32, topY - 46, 64, 19, 6);
        ctx.fillStyle = status === 'safe' ? '#059669' : '#dc2626';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11px Prompt, Kanit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(status === 'safe' ? '✓ ปลอดภัย' : '✕ เสี่ยงภัย', cx, topY - 33);
        ctx.textAlign = 'left';
      }
    }
  }

  // Right Info & Reflection Column
  const rightX = 968;
  const rightW = 592;

  // Student Info Card
  drawRoundedRect(ctx, rightX, 136, rightW, 132, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '600 16px Prompt, Kanit, sans-serif';
  ctx.fillText('ข้อมูลผู้จัดทำผลงาน', rightX + 24, 170);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 22px Prompt, Kanit, sans-serif';
  ctx.fillText(
    `ชื่อ-นามสกุล: ${opts.studentName.trim() || 'ไม่ได้ระบุชื่อ'}`,
    rightX + 24,
    206
  );
  ctx.font = '600 18px Prompt, Kanit, sans-serif';
  ctx.fillText(
    `เลขที่: ${opts.studentNo.trim() || '-'}   ·   ชั้นประถมศึกษาปีที่ 6`,
    rightX + 24,
    240
  );

  // Score & Analytical Card
  drawRoundedRect(ctx, rightX, 288, rightW, 326, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  const score = opts.simulationResult?.score ?? 0;
  ctx.fillStyle = '#475569';
  ctx.font = '600 16px Prompt, Kanit, sans-serif';
  ctx.fillText('ผลการประเมินความปลอดภัยชุมชน', rightX + 24, 322);

  ctx.fillStyle = score >= 75 ? '#059669' : score >= 50 ? '#d97706' : '#dc2626';
  ctx.font = '700 52px Prompt, Kanit, sans-serif';
  ctx.fillText(`${score}`, rightX + 24, 384);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 22px Prompt, Kanit, sans-serif';
  ctx.fillText('/ 100 คะแนน', rightX + 105, 382);

  ctx.fillStyle = '#0f172a';
  ctx.font = '600 17px Prompt, Kanit, sans-serif';
  ctx.fillText(
    opts.simulationResult?.gradeLabel ?? 'ยังไม่ได้กดจำลองภัยพิบัติ',
    rightX + 24,
    418
  );

  // Key geographical explanations
  ctx.fillStyle = '#334155';
  ctx.font = '400 15px Prompt, Kanit, sans-serif';
  const summaryLines = (opts.simulationResult?.reasons ?? [
    'กรุณากดปุ่มจำลองภัยพิบัติก่อนบันทึกภาพเพื่อให้แสดงผลการวิเคราะห์',
  ]).slice(0, 3);

  let reasonY = 454;
  for (const rText of summaryLines) {
    const wrapped = wrapThaiText(ctx, `• ${rText}`, rightW - 48).slice(0, 2);
    for (const line of wrapped) {
      ctx.fillText(line, rightX + 24, reasonY);
      reasonY += 23;
    }
    reasonY += 4;
  }

  // Student Reflection Box
  drawRoundedRect(ctx, rightX, 634, rightW, 346, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  ctx.fillStyle = '#0369a1';
  ctx.font = '600 16px Prompt, Kanit, sans-serif';
  ctx.fillText('คำตอบสะท้อนคิดเชิงภูมิศาสตร์:', rightX + 24, 668);

  ctx.fillStyle = '#475569';
  ctx.font = '400 14px Prompt, Kanit, sans-serif';
  ctx.fillText(
    '“อธิบายความสัมพันธ์ระหว่างภูมิประเทศในแผนที่นี้กับวิธีป้องกันที่นักเรียนเลือกใช้”',
    rightX + 24,
    694
  );

  ctx.fillStyle = '#0f172a';
  ctx.font = '400 17px Prompt, Kanit, sans-serif';
  const reflectionText =
    opts.reflection.trim() || '(นักเรียนยังไม่ได้พิมพ์คำตอบสะท้อนคิด)';
  const refLines = wrapThaiText(ctx, reflectionText, rightW - 48).slice(0, 8);
  let refY = 734;
  for (const line of refLines) {
    ctx.fillText(line, rightX + 24, refY);
    refY += 28;
  }

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const safeNo = opts.studentNo.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'p6';
  link.download = `disaster-ready-community-${safeNo}.png`;
  link.href = dataUrl;
  link.click();
}

export function countPlacedBuildings(
  buildingGrid: (BuildingType | null)[][]
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const key of Object.keys(BUILDING_META)) {
    counts[key] = 0;
  }
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const b = buildingGrid[r][c];
      if (b) counts[b] = (counts[b] || 0) + 1;
    }
  }
  return counts;
}
