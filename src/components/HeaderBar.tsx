import React from 'react';
import { Compass, Hammer, Moon, Sun, Sunrise } from 'lucide-react';
import { GameMode, TimeOfDay } from '../types/game';

interface HeaderBarProps {
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  timeOfDay: TimeOfDay;
  onTimeChange: (time: TimeOfDay) => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  mode,
  onModeChange,
  timeOfDay,
  onTimeChange,
}) => {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Title */}
        <div className="min-w-0">
          <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl whitespace-nowrap">
            นักวางผังชุมชนรับมือภัยพิบัติ
          </h1>
          <p className="text-xs text-slate-500 whitespace-nowrap truncate">
            Disaster-Ready Community · สังคมศึกษา ป.6 (ส 5.1 ป.6/2)
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          className="flex items-center gap-1 rounded-xl bg-slate-100 p-1"
          role="tablist"
          aria-label="โหมดการเล่น"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'mission'}
            onClick={() => onModeChange('mission')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
              mode === 'mission'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="h-4 w-4 text-sky-600 shrink-0" />
            โหมดภารกิจ (3 ด่าน)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'sandbox'}
            onClick={() => onModeChange('sandbox')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
              mode === 'sandbox'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Hammer className="h-4 w-4 text-emerald-600 shrink-0" />
            สร้างแผนที่เอง
          </button>
        </div>

        {/* Time of Day Switcher (เช้า - กลางวัน - ค่ำ) */}
        <div className="flex items-center gap-2">
          <span className="hidden text-xs font-medium text-slate-500 lg:inline whitespace-nowrap">
            ช่วงเวลา:
          </span>
          <div
            className="flex items-center gap-1 rounded-xl bg-slate-100 p-1"
            role="group"
            aria-label="เลือกช่วงเวลา"
          >
            <button
              type="button"
              onClick={() => onTimeChange('morning')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                timeOfDay === 'morning'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sunrise className="h-3.5 w-3.5 shrink-0" />
              เช้า
            </button>
            <button
              type="button"
              onClick={() => onTimeChange('day')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                timeOfDay === 'day'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sun className="h-3.5 w-3.5 shrink-0" />
              กลางวัน
            </button>
            <button
              type="button"
              onClick={() => onTimeChange('night')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                timeOfDay === 'night'
                  ? 'bg-indigo-900 text-amber-200 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Moon className="h-3.5 w-3.5 shrink-0" />
              ค่ำ
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
