import { useState } from 'react';
import {
  Box,
  Building2,
  ChevronDown,
  ChevronUp,
  Globe2,
  Moon,
  Mountain,
  Orbit,
  RefreshCw,
  Sun,
  Sunset,
  Trees,
} from 'lucide-react';
import {
  ENVIRONMENT_PRESETS,
  TIME_OF_DAY_LIST,
  type EnvironmentPreset,
  type TimeOfDay,
} from '../scene/types';

interface EnvironmentSwitcherProps {
  environmentPreset: EnvironmentPreset;
  timeOfDay: TimeOfDay;
  autoCycle: boolean;
  spaceOrbitEnabled: boolean;
  hiddenForRecording?: boolean;
  onEnvironmentChange: (preset: EnvironmentPreset) => void;
  onTimeOfDayChange: (time: TimeOfDay) => void;
  onAutoCycleToggle: () => void;
  onSpaceOrbitToggle: () => void;
}

const PRESET_ICONS: Record<EnvironmentPreset, typeof Globe2> = {
  full: Globe2,
  village: Trees,
  city: Building2,
  mountain: Mountain,
  space: Orbit,
  studio: Box,
};

export function EnvironmentSwitcher({
  environmentPreset,
  timeOfDay,
  autoCycle,
  spaceOrbitEnabled,
  hiddenForRecording = false,
  onEnvironmentChange,
  onTimeOfDayChange,
  onAutoCycleToggle,
  onSpaceOrbitToggle,
}: EnvironmentSwitcherProps) {
  const [expanded, setExpanded] = useState(true);

  if (hiddenForRecording) return null;

  const activeMeta = ENVIRONMENT_PRESETS.find((p) => p.id === environmentPreset);
  const ActiveIcon = PRESET_ICONS[environmentPreset];

  return (
    <aside
      aria-label="Pengatur latar dunia dan atmosfer"
      className="fixed left-3 top-[calc(3.5rem+0.75rem+env(safe-area-inset-top))] z-20 w-[16.5rem] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-900/10 bg-white/95 shadow-sm transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c]/95 sm:left-5"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2c6e7a]/12 text-[#2c6e7a] dark:bg-[#4c9aa8]/18 dark:text-[#6ec0cf]">
            <ActiveIcon className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {activeMeta?.label ?? 'Latar Dunia'}
            </span>
            <span className="block truncate text-[10px] text-slate-500 dark:text-slate-400">
              {activeMeta?.subtitle ?? 'Pilih latar & suasana'}
            </span>
          </span>
        </span>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} />
        )}
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-slate-900/10 px-3 pb-3 pt-2.5 dark:border-white/10">
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Latar Dunia
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {ENVIRONMENT_PRESETS.map((preset) => {
                const Icon = PRESET_ICONS[preset.id];
                const active = environmentPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onEnvironmentChange(preset.id)}
                    aria-pressed={active}
                    title={preset.subtitle}
                    className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-left text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200/75 hover:text-slate-900 dark:bg-[#262e3a] dark:text-slate-300 dark:hover:bg-[#313b4a] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {environmentPreset === 'space' && (
            <div className="flex items-center justify-between rounded-xl bg-slate-100 px-2.5 py-1.5 dark:bg-[#262e3a]">
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                Orbit Planet
              </span>
              <button
                type="button"
                onClick={onSpaceOrbitToggle}
                aria-pressed={spaceOrbitEnabled}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  spaceOrbitEnabled
                    ? 'bg-[#2c6e7a] text-white dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'bg-white text-slate-600 dark:bg-[#1c222c] dark:text-slate-300'
                }`}
              >
                {spaceOrbitEnabled ? 'Aktif' : 'Diam'}
              </button>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Atmosfer
              </p>
              <button
                type="button"
                onClick={onAutoCycleToggle}
                aria-pressed={autoCycle}
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                  autoCycle
                    ? 'bg-[#2c6e7a] text-white dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-300'
                }`}
              >
                <RefreshCw className={`h-2.5 w-2.5 ${autoCycle ? 'animate-spin' : ''}`} strokeWidth={2} />
                <span>Auto</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]">
              {TIME_OF_DAY_LIST.map((item) => {
                const active = !autoCycle && timeOfDay === item.id;
                const Icon = item.id === 'siang' ? Sun : item.id === 'sore' ? Sunset : Moon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTimeOfDayChange(item.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[#d96b43] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" strokeWidth={2} />
                    <span className="truncate">{item.id === 'sore' ? 'Senja' : item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
