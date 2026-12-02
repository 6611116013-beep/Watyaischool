import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Moon,
  Play,
  RotateCcw,
} from 'lucide-react';
import { SimulationResult, TimeOfDay } from '../types/game';

interface AnalysisPanelProps {
  timeOfDay: TimeOfDay;
  isSimulating: boolean;
  simulationResult: SimulationResult | null;
  onRunSimulation: () => void;
  onResetSimulation: () => void;
  studentName: string;
  onStudentNameChange: (v: string) => void;
  studentNo: string;
  onStudentNoChange: (v: string) => void;
  reflection: string;
  onReflectionChange: (v: string) => void;
  onDownloadPng: () => void;
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({
  timeOfDay,
  isSimulating,
  simulationResult,
  onRunSimulation,
  onResetSimulation,
  studentName,
  onStudentNameChange,
  studentNo,
  onStudentNoChange,
  reflection,
  onReflectionChange,
  onDownloadPng,
}) => {
  const score = simulationResult?.score ?? null;

  return (
    <aside className="flex flex-col gap-4">
      {/* Simulation Action Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-bold text-slate-900">ทดสอบและวิเคราะห์ผล</h2>
        <p className="mt-1 text-xs text-slate-600">
          วางบ้านเรือน ศูนย์อพยพ และเครื่องมือป้องกันให้พร้อม แล้วกดจำลองภัยพิบัติ
        </p>

        {timeOfDay === 'night' && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-indigo-950 px-3 py-2 text-xs text-indigo-100">
            <Moon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              กำลังทดสอบในช่วง <strong>ค่ำ</strong>: อย่าลืมวางเสาไฟโซลาร์เซลล์หรือหอเตือนภัยใกล้บ้านและศูนย์อพยพเพื่อส่องสว่างเส้นทางหนีภัย
            </span>
          </div>
        )}

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={isSimulating}
            onClick={onRunSimulation}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Play className="h-4 w-4 fill-current shrink-0" />
            {isSimulating ? 'กำลังจำลอง...' : 'จำลองภัยพิบัติ'}
          </button>

          {simulationResult && (
            <button
              type="button"
              onClick={onResetSimulation}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
              title="ล้างผลจำลองเพื่อปรับปรุงผัง"
            >
              <RotateCcw className="h-4 w-4" />
              ปรับปรุงผัง
            </button>
          )}
        </div>
      </section>

      {/* Analytical Score & Reasoning */}
      {simulationResult && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">
              คะแนนความปลอดภัยชุมชน
            </span>
            <span
              className={`text-xs font-bold ${
                score !== null && score >= 75
                  ? 'text-emerald-700'
                  : score !== null && score >= 50
                  ? 'text-amber-700'
                  : 'text-rose-700'
              }`}
            >
              {simulationResult.gradeLabel}
            </span>
          </div>

          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-4xl font-bold tabular-nums ${
                score !== null && score >= 75
                  ? 'text-emerald-600'
                  : score !== null && score >= 50
                  ? 'text-amber-600'
                  : 'text-rose-600'
              }`}
            >
              {simulationResult.score}
            </span>
            <span className="text-sm font-semibold text-slate-500">
              / 100 คะแนน
            </span>
          </div>

          {/* Summary Metrics */}
          <div className="mt-3 grid grid-cols-2 gap-2 border-y border-slate-100 py-2.5 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
              <span className="text-slate-600">บ้านปลอดภัย</span>
              <span className="font-bold tabular-nums text-slate-900">
                {simulationResult.stats.safeHouses}/
                {simulationResult.stats.totalHouses}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
              <span className="text-slate-600">ศูนย์อพยพ</span>
              <span className="font-bold tabular-nums text-slate-900">
                {simulationResult.stats.safeShelters}/
                {simulationResult.stats.totalShelters}
              </span>
            </div>
          </div>

          {/* Geographical Explanations */}
          <div className="mt-3">
            <h3 className="text-xs font-bold text-slate-900">
              คำอธิบายเหตุผลเชิงภูมิศาสตร์
            </h3>
            <ul className="mt-2 flex flex-col gap-2">
              {simulationResult.reasons.map((reason, idx) => {
                const isWarn =
                  reason.includes('⚠️') ||
                  reason.includes('ได้รับผลกระทบ') ||
                  reason.includes('ยังไม่มี') ||
                  reason.includes('จุดเสี่ยง');
                return (
                  <li
                    key={idx}
                    className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      isWarn
                        ? 'bg-rose-50 text-rose-900'
                        : 'bg-emerald-50 text-emerald-950'
                    }`}
                  >
                    {isWarn ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    )}
                    <span>{reason.replace('⚠️ ', '')}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* Student Reflection & PNG Export */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-bold text-slate-900">
          บันทึกผลการเรียนรู้ส่งครู
        </h2>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label
              htmlFor="student-name"
              className="block text-xs font-medium text-slate-700"
            >
              ชื่อ-นามสกุล
            </label>
            <input
              id="student-name"
              type="text"
              value={studentName}
              onChange={(e) => onStudentNameChange(e.target.value)}
              placeholder="เช่น ด.ช.ภูผา ใจดี"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="student-no"
              className="block text-xs font-medium text-slate-700"
            >
              เลขที่
            </label>
            <input
              id="student-no"
              type="text"
              value={studentNo}
              onChange={(e) => onStudentNoChange(e.target.value)}
              placeholder="เช่น 12"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3">
          <label
            htmlFor="student-reflection"
            className="block text-xs font-medium leading-relaxed text-slate-700"
          >
            อธิบายความสัมพันธ์ระหว่างภูมิประเทศในแผนที่นี้กับวิธีป้องกันที่นักเรียนเลือกใช้
          </label>
          <textarea
            id="student-reflection"
            rows={4}
            value={reflection}
            onChange={(e) => onReflectionChange(e.target.value)}
            placeholder="พิมพ์คำตอบของนักเรียนที่นี่ เช่น พื้นที่ด้านบนเป็นภูเขาสูงและเชิงเขาลาดชัน จึงปลูกป่าและสร้างฝายชะลอน้ำ..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={onDownloadPng}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
        >
          <Download className="h-4 w-4 shrink-0" />
          บันทึกภาพผลงาน (Download PNG)
        </button>
      </section>
    </aside>
  );
};
