import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eraser,
  FlameKindling,
  Home,
  LampFloor,
  Mountain,
  RadioTower,
  RotateCcw,
  School,
  Share2,
  Shield,
  Trees,
  Waves,
} from 'lucide-react';
import {
  BUILDING_META,
  DISASTER_META,
  MISSIONS,
  TERRAIN_META,
} from '../data/missions';
import {
  BuildingType,
  DisasterType,
  GameMode,
  MissionConfig,
  TerrainType,
  ToolSelection,
} from '../types/game';

interface ToolPaletteProps {
  mode: GameMode;
  activeMission: MissionConfig;
  onSelectMission: (missionId: string) => void;
  disasterType: DisasterType;
  onDisasterTypeChange: (type: DisasterType) => void;
  selectedTool: ToolSelection;
  onSelectTool: (tool: ToolSelection) => void;
  onClearBuildings: () => void;
  buildingCounts: Record<string, number>;
  onGenerateMapCode: () => string;
  onLoadMapCode: (code: string) => boolean;
}

const BUILDING_ICONS: Record<BuildingType, React.ReactNode> = {
  house: <Home className="h-4 w-4 text-orange-600 shrink-0" />,
  shelter: <School className="h-4 w-4 text-blue-600 shrink-0" />,
  check_dam: <Waves className="h-4 w-4 text-cyan-700 shrink-0" />,
  vetiver_forest: <Trees className="h-4 w-4 text-emerald-600 shrink-0" />,
  levee_seawall: <Shield className="h-4 w-4 text-slate-700 shrink-0" />,
  warning_tower: <RadioTower className="h-4 w-4 text-rose-600 shrink-0" />,
  solar_light: <LampFloor className="h-4 w-4 text-amber-500 shrink-0" />,
};

const TERRAIN_SWATCHES: Record<TerrainType, string> = {
  mountain: 'bg-[#53945d]',
  foothill: 'bg-[#6eb368]',
  upland: 'bg-[#99cb66]',
  lowland: 'bg-[#74c66d]',
  river: 'bg-[#38a7e0]',
  sea: 'bg-[#1d82c4]',
};

export const ToolPalette: React.FC<ToolPaletteProps> = ({
  mode,
  activeMission,
  onSelectMission,
  disasterType,
  onDisasterTypeChange,
  selectedTool,
  onSelectTool,
  onClearBuildings,
  buildingCounts,
  onGenerateMapCode,
  onLoadMapCode,
}) => {
  const [generatedCode, setGeneratedCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleShareClick = () => {
    const code = onGenerateMapCode();
    setGeneratedCode(code);
    setCopied(false);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(() => setCopied(true)).catch(() => {});
    }
  };

  const handleLoadClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendCodeInput.trim()) return;
    const success = onLoadMapCode(friendCodeInput);
    if (success) {
      setCodeFeedback({ ok: true, message: 'โหลดแผนที่ของเพื่อนสำเร็จแล้ว!' });
      setFriendCodeInput('');
    } else {
      setCodeFeedback({
        ok: false,
        message: 'รหัสแผนที่ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง (ขึ้นต้นด้วย DRC-)',
      });
    }
  };

  const communityTools: BuildingType[] = ['house', 'shelter'];
  const protectionTools: BuildingType[] = [
    'check_dam',
    'vetiver_forest',
    'levee_seawall',
    'warning_tower',
    'solar_light',
  ];
  const terrainList: TerrainType[] = [
    'mountain',
    'foothill',
    'upland',
    'lowland',
    'river',
    'sea',
  ];

  return (
    <aside className="flex flex-col gap-4">
      {/* Mission Selector OR Sandbox Controls */}
      {mode === 'mission' ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-slate-900">เลือกด่านภารกิจ</h2>
          <div className="mt-2.5 flex flex-col gap-1.5">
            {MISSIONS.map((m) => {
              const active = m.id === activeMission.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMission(m.id)}
                  className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-sky-600 bg-sky-50 text-sky-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-bold">{m.title}</span>
                  <span className="text-[11px] text-slate-600">{m.subtitle}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">สถานการณ์พื้นที่:</p>
            <p className="mt-0.5">{activeMission.brief}</p>
            <p className="mt-2 font-semibold text-sky-800">เป้าหมายการเรียนรู้:</p>
            <p className="mt-0.5">{activeMission.learningGoal}</p>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              ปั้นภูมิประเทศและเลือกภัยพิบัติ
            </h2>
            <Mountain className="h-4 w-4 text-emerald-600" />
          </div>

          {/* Terrain Brushes */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            {terrainList.map((t) => {
              const meta = TERRAIN_META[t];
              const isSelected =
                selectedTool.kind === 'terrain' && selectedTool.type === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onSelectTool({ kind: 'terrain', type: t })}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-sm shrink-0 border border-black/10 ${TERRAIN_SWATCHES[t]}`}
                  />
                  <span className="truncate">{meta.name}</span>
                </button>
              );
            })}
          </div>

          {/* Disaster Type Selector */}
          <div className="mt-3">
            <label
              htmlFor="sandbox-disaster"
              className="block text-xs font-semibold text-slate-700"
            >
              เลือกภัยพิบัติที่จะทดสอบ
            </label>
            <select
              id="sandbox-disaster"
              value={disasterType}
              onChange={(e) => onDisasterTypeChange(e.target.value as DisasterType)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-sky-600 focus:outline-none"
            >
              {Object.values(DISASTER_META).map((d) => (
                <option key={d.type} value={d.type}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          {/* Share Map Code Feature */}
          <div className="mt-3 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                แชร์โจทย์ให้เพื่อน (Map Code)
              </span>
              <Share2 className="h-3.5 w-3.5 text-sky-600" />
            </div>

            <button
              type="button"
              onClick={handleShareClick}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <Share2 className="h-3.5 w-3.5" />
              สร้างรหัสแผนที่ของฉัน
            </button>

            {generatedCode && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                <code className="truncate font-mono text-[11px] font-semibold text-slate-800">
                  {generatedCode}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedCode);
                    setCopied(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900 shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3" /> คัดลอกแล้ว
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> คัดลอก
                    </>
                  )}
                </button>
              </div>
            )}

            <form onSubmit={handleLoadClick} className="mt-2 flex gap-1.5">
              <input
                type="text"
                value={friendCodeInput}
                onChange={(e) => setFriendCodeInput(e.target.value)}
                placeholder="ใส่รหัสแผนที่เพื่อน (DRC-...)"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                โหลด
              </button>
            </form>

            {codeFeedback && (
              <p
                className={`mt-1.5 text-[11px] font-medium ${
                  codeFeedback.ok ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {codeFeedback.message}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Community Buildings & Protection Tools */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            เครื่องมือวางผังชุมชน
          </h2>
          <button
            type="button"
            onClick={onClearBuildings}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600"
            title="ล้างสิ่งปลูกสร้างทั้งหมด"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ล้างผัง
          </button>
        </div>

        {/* Community Buildings */}
        <p className="mt-2.5 text-xs font-semibold text-slate-600">
          สิ่งปลูกสร้างชุมชน
        </p>
        <div className="mt-1.5 flex flex-col gap-1.5">
          {communityTools.map((b) => {
            const meta = BUILDING_META[b];
            const isSelected =
              selectedTool.kind === 'building' && selectedTool.type === b;
            return (
              <button
                key={b}
                type="button"
                onClick={() => onSelectTool({ kind: 'building', type: b })}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-sky-600 bg-sky-50 text-sky-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-semibold">
                  {BUILDING_ICONS[b]}
                  {meta.name}
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  {buildingCounts[b] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Protection Systems */}
        <p className="mt-3.5 text-xs font-semibold text-slate-600">
          ระบบป้องกันและแจ้งเตือนภัย
        </p>
        <div className="mt-1.5 flex flex-col gap-1.5">
          {protectionTools.map((b) => {
            const meta = BUILDING_META[b];
            const isSelected =
              selectedTool.kind === 'building' && selectedTool.type === b;
            return (
              <button
                key={b}
                type="button"
                onClick={() => onSelectTool({ kind: 'building', type: b })}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-sky-600 bg-sky-50 text-sky-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-semibold">
                  {BUILDING_ICONS[b]}
                  {meta.name}
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  {buildingCounts[b] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Erase Tool */}
        <button
          type="button"
          onClick={() => onSelectTool({ kind: 'erase' })}
          className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
            selectedTool.kind === 'erase'
              ? 'border-rose-600 bg-rose-50 text-rose-800'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Eraser className="h-3.5 w-3.5" />
          รื้อถอนสิ่งปลูกสร้าง
        </button>

        {/* Active Tool Contextual Tip */}
        <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
          {selectedTool.kind === 'building' ? (
            <>
              <span className="font-semibold text-slate-900">
                {BUILDING_META[selectedTool.type].name}:{' '}
              </span>
              {BUILDING_META[selectedTool.type].description}
            </>
          ) : selectedTool.kind === 'terrain' ? (
            <>
              <span className="font-semibold text-slate-900">
                {TERRAIN_META[selectedTool.type].name} ({TERRAIN_META[selectedTool.type].elevationLabel}):{' '}
              </span>
              {TERRAIN_META[selectedTool.type].description}
            </>
          ) : (
            <span>คลิกบนช่องที่มีสิ่งปลูกสร้างเพื่อรื้อถอนออกจากแผนที่</span>
          )}
        </div>

        {/* Quick Disaster Hint */}
        <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-amber-50/70 p-2.5 text-[11px] text-amber-900">
          <FlameKindling className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>
            <strong className="font-semibold">ภัยพิบัติในแผนที่:</strong>{' '}
            {DISASTER_META[disasterType].summary}
          </span>
        </div>
      </section>
    </aside>
  );
};
