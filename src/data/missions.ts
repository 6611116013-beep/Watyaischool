import {
  BuildingMeta,
  DisasterType,
  MissionConfig,
  TerrainMeta,
  TerrainType,
} from '../types/game';

export const GRID_SIZE = 8;

export const TERRAIN_META: Record<TerrainType, TerrainMeta> = {
  mountain: {
    type: 'mountain',
    name: 'ภูเขาสูง',
    elevationLabel: '+45 ม.',
    elevationMeters: 45,
    blockHeight: 50,
    description: 'พื้นที่สูงชันและยอดเขา ต้นกำเนิดลำน้ำและแนวรับฝน',
    riskSummary: 'เสี่ยงดินถล่มเมื่อฝนตกหนัก ควรอนุรักษ์ป่าต้นน้ำ',
    canBuildCommunity: true,
  },
  foothill: {
    type: 'foothill',
    name: 'เชิงเขาลาดชัน',
    elevationLabel: '+24 ม.',
    elevationMeters: 24,
    blockHeight: 32,
    description: 'พื้นที่ลาดเอียงเชื่อมต่อระหว่างภูเขากับที่ราบ',
    riskSummary: 'ทางผ่านของน้ำป่าไหลหลากและดินสไลด์ ต้องมีฝายและหญ้าแฝก',
    canBuildCommunity: true,
  },
  upland: {
    type: 'upland',
    name: 'เนินสูง / ที่ดอน',
    elevationLabel: '+12 ม.',
    elevationMeters: 12,
    blockHeight: 20,
    description: 'พื้นที่ดอนระดับสูง น้ำท่วมขังได้ยาก เหมาะตั้งถิ่นฐาน',
    riskSummary: 'ปลอดภัยจากน้ำล้นตลิ่งและคลื่นซัดฝั่ง เหมาะตั้งศูนย์อพยพ',
    canBuildCommunity: true,
  },
  lowland: {
    type: 'lowland',
    name: 'ที่ราบลุ่ม',
    elevationLabel: '+3 ม.',
    elevationMeters: 3,
    blockHeight: 11,
    description: 'ที่ราบต่ำอุดมสมบูรณ์ ใกล้แหล่งน้ำและชายฝั่ง',
    riskSummary: 'น้ำท่วมขังและน้ำล้นตลิ่งง่าย ต้องสร้างคันกั้นน้ำป้องกัน',
    canBuildCommunity: true,
  },
  river: {
    type: 'river',
    name: 'แม่น้ำ',
    elevationLabel: '0 ม.',
    elevationMeters: 0,
    blockHeight: 6,
    description: 'ทางน้ำไหลหลักของชุมชน เชื่อมต่อจากต้นน้ำสู่ทะเล',
    riskSummary: 'จุดกำเนิดน้ำล้นตลิ่งในฤดูน้ำหลาก วางฝายชะลอน้ำตอนบนได้',
    canBuildCommunity: false,
  },
  sea: {
    type: 'sea',
    name: 'ทะเล',
    elevationLabel: '-2 ม.',
    elevationMeters: -2,
    blockHeight: 4,
    description: 'น่านน้ำชายฝั่งและทะเลเปิด รับอิทธิพลพายุและมรสุม',
    riskSummary: 'แหล่งเกิดคลื่นซัดฝั่งและน้ำทะเลหนุนเมื่อมีพายุ',
    canBuildCommunity: false,
  },
};

export const BUILDING_META: Record<
  | 'house'
  | 'shelter'
  | 'check_dam'
  | 'vetiver_forest'
  | 'levee_seawall'
  | 'warning_tower'
  | 'solar_light',
  BuildingMeta
> = {
  house: {
    type: 'house',
    category: 'community',
    name: 'บ้านเรือน',
    shortName: 'บ้านเรือน',
    description: 'ที่อยู่อาศัยของชาวบ้าน ควรวางบนที่ดอนหรือหลังแนวป้องกันที่แข็งแรง',
    recommendedTerrains: ['upland', 'lowland'],
    allowedTerrains: ['mountain', 'foothill', 'upland', 'lowland'],
  },
  shelter: {
    type: 'shelter',
    category: 'community',
    name: 'ศูนย์อพยพ / โรงเรียน',
    shortName: 'ศูนย์อพยพ',
    description: 'พื้นที่ปลอดภัยสำหรับอพยพคนในชุมชน ควรอยู่บนที่ดอนและมีไฟส่องสว่าง',
    recommendedTerrains: ['upland'],
    allowedTerrains: ['mountain', 'foothill', 'upland', 'lowland'],
  },
  check_dam: {
    type: 'check_dam',
    category: 'protection',
    name: 'ฝายชะลอน้ำ',
    shortName: 'ฝายชะลอน้ำ',
    description: 'ชะลอความเร็วของน้ำป่าและดักตะกอน เหมาะวางในลำน้ำหรือเชิงเขา',
    recommendedTerrains: ['river', 'foothill'],
    allowedTerrains: ['river', 'foothill', 'lowland'],
  },
  vetiver_forest: {
    type: 'vetiver_forest',
    category: 'protection',
    name: 'แนวปลูกป่า / หญ้าแฝก',
    shortName: 'ป่า/หญ้าแฝก',
    description: 'รากพืชช่วยยึดหน้าดินป้องกันดินถล่มบนเขา หรือปลูกป่าชายเลนลดแรงคลื่น',
    recommendedTerrains: ['mountain', 'foothill', 'lowland'],
    allowedTerrains: ['mountain', 'foothill', 'upland', 'lowland'],
  },
  levee_seawall: {
    type: 'levee_seawall',
    category: 'protection',
    name: 'คันกั้นน้ำ / เขื่อนกันคลื่น',
    shortName: 'คันกั้นน้ำ/คลื่น',
    description: 'แนวกำแพงป้องกันน้ำล้นตลิ่งริมแม่น้ำและคลื่นพายุซัดฝั่งบนที่ราบลุ่ม',
    recommendedTerrains: ['lowland', 'upland'],
    allowedTerrains: ['lowland', 'upland', 'foothill'],
  },
  warning_tower: {
    type: 'warning_tower',
    category: 'protection',
    name: 'หอเตือนภัย',
    shortName: 'หอเตือนภัย',
    description: 'แจ้งเตือนภัยล่วงหน้าและมีไฟสัญญาณชัดเจนในเวลากลางคืน (รัศมี 3 ช่อง)',
    recommendedTerrains: ['upland', 'foothill', 'lowland'],
    allowedTerrains: ['mountain', 'foothill', 'upland', 'lowland'],
  },
  solar_light: {
    type: 'solar_light',
    category: 'protection',
    name: 'เสาไฟโซลาร์เซลล์นำทาง',
    shortName: 'ไฟโซลาร์เซลล์',
    description: 'ส่องสว่างเส้นทางอพยพช่วงค่ำ ป้องกันอันตรายจากทัศนวิสัยมืด (รัศมี 2 ช่อง)',
    recommendedTerrains: ['upland', 'lowland', 'foothill'],
    allowedTerrains: ['mountain', 'foothill', 'upland', 'lowland'],
  },
};

export const DISASTER_META: Record<
  DisasterType,
  {
    type: DisasterType;
    label: string;
    shortLabel: string;
    summary: string;
    colorHex: string;
  }
> = {
  landslide_flashflood: {
    type: 'landslide_flashflood',
    label: 'ดินถล่มและน้ำป่าไหลหลาก',
    shortLabel: 'ดินถล่ม/น้ำป่า',
    summary: 'ฝนตกหนักบนยอดเขาทำให้น้ำป่าและดินโคลนไหลบ่าจากที่สูงลงสู่เชิงเขาและลำน้ำ',
    colorHex: '#b45309',
  },
  river_flood: {
    type: 'river_flood',
    label: 'น้ำล้นตลิ่งและน้ำท่วมขัง',
    shortLabel: 'น้ำล้นตลิ่ง',
    summary: 'ปริมาณน้ำในแม่น้ำเอ่อล้นตลิ่งเข้าท่วมที่ราบลุ่มต่ำรอบสายน้ำ',
    colorHex: '#0284c7',
  },
  storm_surge: {
    type: 'storm_surge',
    label: 'พายุและคลื่นซัดฝั่ง',
    shortLabel: 'พายุ/คลื่นซัดฝั่ง',
    summary: 'ลมมรสุมและคลื่นขนาดใหญ่ซัดเข้าหาชายฝั่งและเอ่อเข้าสู่ปากแม่น้ำ',
    colorHex: '#0369a1',
  },
};

export const MISSIONS: MissionConfig[] = [
  {
    id: 'mission-1-foothill',
    number: 1,
    title: 'ด่าน 1: หมู่บ้านเชิงเขาลาดชัน',
    subtitle: 'รับมือดินถล่มและน้ำป่าไหลหลาก',
    disasterType: 'landslide_flashflood',
    disasterLabel: 'ดินถล่มและน้ำป่าไหลหลาก',
    brief:
      'ชุมชนตั้งอยู่ใต้แนวภูเขาสูงและเชิงเขาลาดชัน เมื่อฝนตกหนัก น้ำป่าจะไหลจากที่สูงลงสู่ลำห้วยด้านล่าง',
    learningGoal:
      'เลือกตั้งบ้านเรือนและศูนย์อพยพบนที่ดอนให้พ้นทางน้ำป่า พร้อมปลูกป่า/หญ้าแฝกและสร้างฝายชะลอน้ำ',
    grid: [
      ['mountain', 'mountain', 'mountain', 'foothill', 'mountain', 'mountain', 'foothill', 'upland'],
      ['mountain', 'foothill', 'foothill', 'river', 'foothill', 'foothill', 'upland', 'upland'],
      ['foothill', 'foothill', 'upland', 'river', 'foothill', 'upland', 'upland', 'lowland'],
      ['foothill', 'upland', 'upland', 'river', 'lowland', 'lowland', 'lowland', 'lowland'],
      ['upland', 'upland', 'lowland', 'river', 'river', 'lowland', 'lowland', 'lowland'],
      ['upland', 'lowland', 'lowland', 'lowland', 'river', 'lowland', 'upland', 'lowland'],
      ['lowland', 'lowland', 'lowland', 'lowland', 'river', 'lowland', 'upland', 'upland'],
      ['lowland', 'lowland', 'lowland', 'lowland', 'river', 'lowland', 'lowland', 'lowland'],
    ],
  },
  {
    id: 'mission-2-riverplain',
    number: 2,
    title: 'ด่าน 2: ชุมชนที่ราบลุ่มริมแม่น้ำ',
    subtitle: 'รับมือน้ำล้นตลิ่งและน้ำท่วมขัง',
    disasterType: 'river_flood',
    disasterLabel: 'น้ำล้นตลิ่งและน้ำท่วมขัง',
    brief:
      'แม่น้ำสายใหญ่ไหลผ่านกลางที่ราบลุ่มอันอุดมสมบูรณ์ ในฤดูน้ำหลากระดับน้ำจะเอ่อล้นตลิ่งเข้าท่วมพื้นที่ต่ำ',
    learningGoal:
      'ใช้คันกั้นน้ำปกป้องพื้นที่ลุ่ม วางฝายตอนบน และย้ายศูนย์อพยพไปตั้งบนเนินสูง/ที่ดอน',
    grid: [
      ['foothill', 'upland', 'river', 'lowland', 'lowland', 'lowland', 'upland', 'upland'],
      ['upland', 'lowland', 'river', 'lowland', 'lowland', 'lowland', 'lowland', 'upland'],
      ['lowland', 'lowland', 'river', 'river', 'lowland', 'lowland', 'lowland', 'lowland'],
      ['lowland', 'lowland', 'lowland', 'river', 'river', 'lowland', 'lowland', 'lowland'],
      ['lowland', 'lowland', 'lowland', 'lowland', 'river', 'lowland', 'lowland', 'upland'],
      ['upland', 'lowland', 'lowland', 'lowland', 'river', 'river', 'lowland', 'upland'],
      ['upland', 'upland', 'lowland', 'lowland', 'lowland', 'river', 'lowland', 'lowland'],
      ['upland', 'lowland', 'lowland', 'lowland', 'lowland', 'river', 'lowland', 'lowland'],
    ],
  },
  {
    id: 'mission-3-coastal',
    number: 3,
    title: 'ด่าน 3: ชุมชนชายฝั่งทะเล',
    subtitle: 'รับมือพายุและคลื่นซัดฝั่ง',
    disasterType: 'storm_surge',
    disasterLabel: 'พายุและคลื่นซัดฝั่ง',
    brief:
      'ชุมชนประมงติดทะเลและปากแม่น้ำ เมื่อพายุหมุนพัดเข้าฝั่ง คลื่นลมแรงจะซัดท่วมชายหาดและที่ราบลุ่มริมทะเล',
    learningGoal:
      'สร้างเขื่อนกันคลื่นและแนวป่าชายเลนตามชายฝั่ง ตั้งชุมชนและศูนย์อพยพบนเนินสูงห่างฝั่ง',
    grid: [
      ['upland', 'upland', 'upland', 'lowland', 'river', 'lowland', 'lowland', 'sea'],
      ['upland', 'upland', 'lowland', 'lowland', 'river', 'lowland', 'sea', 'sea'],
      ['foothill', 'upland', 'lowland', 'lowland', 'river', 'lowland', 'sea', 'sea'],
      ['upland', 'upland', 'lowland', 'lowland', 'river', 'river', 'sea', 'sea'],
      ['upland', 'lowland', 'lowland', 'lowland', 'lowland', 'sea', 'sea', 'sea'],
      ['lowland', 'lowland', 'lowland', 'lowland', 'lowland', 'sea', 'sea', 'sea'],
      ['lowland', 'lowland', 'lowland', 'lowland', 'sea', 'sea', 'sea', 'sea'],
      ['lowland', 'lowland', 'lowland', 'sea', 'sea', 'sea', 'sea', 'sea'],
    ],
  },
];

export const DEFAULT_SANDBOX_GRID: TerrainType[][] = [
  ['mountain', 'mountain', 'foothill', 'upland', 'upland', 'lowland', 'lowland', 'lowland'],
  ['mountain', 'foothill', 'foothill', 'river', 'lowland', 'lowland', 'lowland', 'lowland'],
  ['foothill', 'foothill', 'upland', 'river', 'lowland', 'lowland', 'lowland', 'sea'],
  ['upland', 'upland', 'lowland', 'river', 'lowland', 'lowland', 'sea', 'sea'],
  ['upland', 'lowland', 'lowland', 'river', 'river', 'lowland', 'sea', 'sea'],
  ['lowland', 'lowland', 'lowland', 'lowland', 'river', 'lowland', 'sea', 'sea'],
  ['lowland', 'lowland', 'upland', 'lowland', 'river', 'sea', 'sea', 'sea'],
  ['lowland', 'lowland', 'lowland', 'lowland', 'sea', 'sea', 'sea', 'sea'],
];
