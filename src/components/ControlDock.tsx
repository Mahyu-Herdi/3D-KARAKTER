import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Lightbulb,
  MessageSquare,
  Moon,
  Move,
  RefreshCw,
  RotateCw,
  SlidersHorizontal,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import {
  CAMERA_FOCUSES,
  CAR_COLORS,
  CHARACTERS,
  EXPRESSIONS,
  POSES,
  TIME_OF_DAY_LIST,
  type CameraFocusId,
  type CameraNavMode,
  type CharacterId,
  type Expression,
  type Pose,
  type TimeOfDay,
} from '../scene/types';

interface ControlDockProps {
  activeCharacter: CharacterId;
  expression: Expression;
  pose: Pose;
  talking: boolean;
  carColor: string;
  cameraFocus: CameraFocusId;
  navMode: CameraNavMode;
  timeOfDay: TimeOfDay;
  autoCycle: boolean;
  collapsed: boolean;
  onCharacterChange: (id: CharacterId) => void;
  onExpressionChange: (expr: Expression) => void;
  onPoseChange: (pose: Pose) => void;
  onTalkingToggle: () => void;
  onCarColorChange: (hex: string) => void;
  onFocusArea: (focus: CameraFocusId) => void;
  onNavModeChange: (mode: CameraNavMode) => void;
  onTimeOfDayChange: (time: TimeOfDay) => void;
  onAutoCycleToggle: () => void;
  onToggleCollapse: () => void;
}

export function ControlDock({
  activeCharacter,
  expression,
  pose,
  talking,
  carColor,
  cameraFocus,
  navMode,
  timeOfDay,
  autoCycle,
  collapsed,
  onCharacterChange,
  onExpressionChange,
  onPoseChange,
  onTalkingToggle,
  onCarColorChange,
  onFocusArea,
  onNavModeChange,
  onTimeOfDayChange,
  onAutoCycleToggle,
  onToggleCollapse,
}: ControlDockProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const showCarColors = activeCharacter === 'mobil' || activeCharacter === 'all';
  const showAreaFocus = activeCharacter === 'jalan' || activeCharacter === 'all';
  const isRoadOnly = activeCharacter === 'jalan';
  const lampLit = pose === 'walk';
  const activeColorMeta = CAR_COLORS.find(
    (c) => c.hex.toLowerCase() === carColor.toLowerCase(),
  );

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <>
      {/* Mobile (< md): slim bottom nav + always-visible area strip + expandable sheet */}
      <div className="fixed inset-x-0 bottom-0 z-20 md:hidden">
        {mobileOpen && !isRoadOnly && (
          <div
            role="region"
            aria-label="Pengaturan ekspresi dan pose"
            className="mx-3 mb-2 rounded-2xl border border-slate-900/10 bg-white p-3 shadow-[0_10px_30px_rgba(15,23,42,0.14)] dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_12px_36px_rgba(0,0,0,0.48)]"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Ekspresi &amp; Pose
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup panel kontrol"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Ekspresi
                </span>
                <div
                  role="group"
                  aria-label="Ekspresi wajah"
                  className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
                >
                  {EXPRESSIONS.map((item) => {
                    const active = expression === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onExpressionChange(item.id)}
                        aria-pressed={active}
                        className={`h-9 min-w-0 truncate rounded-lg px-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                            : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Waktu Langit
                  </span>
                  <button
                    type="button"
                    onClick={onAutoCycleToggle}
                    aria-pressed={autoCycle}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      autoCycle
                        ? 'bg-[#2c6e7a] text-white dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-[#313b4a] dark:text-slate-200'
                    }`}
                  >
                    <RefreshCw className={`h-3 w-3 ${autoCycle ? 'animate-spin' : ''}`} strokeWidth={2} />
                    <span>Auto-Cycle</span>
                  </button>
                </div>
                <div
                  role="group"
                  aria-label="Pilih waktu langit"
                  className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
                >
                  {TIME_OF_DAY_LIST.map((item) => {
                    const active = !autoCycle && timeOfDay === item.id;
                    const Icon = item.id === 'siang' ? Sun : item.id === 'sore' ? Sunset : Moon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onTimeOfDayChange(item.id)}
                        aria-pressed={active}
                        className={`inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#d96b43] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Pose
                </span>
                <div
                  role="group"
                  aria-label="Aksi dan pose karakter"
                  className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
                >
                  {POSES.map((item) => {
                    const active = pose === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onPoseChange(item.id)}
                        aria-pressed={active}
                        className={`h-9 min-w-0 truncate rounded-lg px-2 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                            : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Waktu Langit
                  </span>
                  <button
                    type="button"
                    onClick={onAutoCycleToggle}
                    aria-pressed={autoCycle}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      autoCycle
                        ? 'bg-[#2c6e7a] text-white dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-[#313b4a] dark:text-slate-200'
                    }`}
                  >
                    <RefreshCw className={`h-3 w-3 ${autoCycle ? 'animate-spin' : ''}`} strokeWidth={2} />
                    <span>Auto-Cycle</span>
                  </button>
                </div>
                <div
                  role="group"
                  aria-label="Pilih waktu langit"
                  className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
                >
                  {TIME_OF_DAY_LIST.map((item) => {
                    const active = !autoCycle && timeOfDay === item.id;
                    const Icon = item.id === 'siang' ? Sun : item.id === 'sore' ? Sunset : Moon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onTimeOfDayChange(item.id)}
                        aria-pressed={active}
                        className={`inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#d96b43] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {showCarColors && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Warna Mobil
                    </span>
                    {activeColorMeta && (
                      <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                        {activeColorMeta.label}
                      </span>
                    )}
                  </div>
                  <div
                    role="group"
                    aria-label="Pilih warna cat mobil"
                    className="flex items-center justify-between rounded-xl bg-slate-100 px-2.5 py-2 dark:bg-[#262e3a]"
                  >
                    {CAR_COLORS.map((c) => {
                      const active = carColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onCarColorChange(c.hex)}
                          aria-pressed={active}
                          aria-label={`Warna ${c.label}`}
                          title={c.label}
                          className={`h-8 w-8 shrink-0 rounded-full border transition-transform ${
                            active
                              ? 'border-slate-900 ring-2 ring-[#d96b43] ring-offset-2 ring-offset-slate-100 dark:border-white dark:ring-offset-[#262e3a]'
                              : 'border-slate-900/20 hover:border-slate-900/45 dark:border-white/25 dark:hover:border-white/60'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {showAreaFocus && (
          <div
            role="region"
            aria-label="Fokus area dan mode kamera"
            className="border-t border-slate-900/10 bg-white px-2.5 py-1.5 transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] sm:px-4"
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavModeChange(navMode === 'orbit' ? 'pan' : 'orbit')}
                aria-pressed={navMode === 'pan'}
                title={navMode === 'pan' ? 'Geser 1 jari: Pindah Posisi' : 'Geser 1 jari: Putar Kamera'}
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                  navMode === 'pan'
                    ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white dark:border-[#4c9aa8] dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200'
                }`}
              >
                {navMode === 'pan' ? (
                  <Move className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                ) : (
                  <RotateCw className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                )}
                <span>{navMode === 'pan' ? 'Geser' : 'Putar'}</span>
              </button>

              <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />

              <div
                role="group"
                aria-label="Fokus area desa"
                className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {CAMERA_FOCUSES.map((item) => {
                  const active = cameraFocus === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onFocusArea(item.id)}
                      aria-pressed={active}
                      className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#d96b43] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}

                <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />

                {TIME_OF_DAY_LIST.map((item) => {
                  const active = !autoCycle && timeOfDay === item.id;
                  const Icon = item.id === 'siang' ? Sun : item.id === 'sore' ? Sunset : Moon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onTimeOfDayChange(item.id)}
                      aria-pressed={active}
                      className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#d96b43] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" strokeWidth={2} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onAutoCycleToggle}
                  aria-pressed={autoCycle}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                    autoCycle
                      ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <RefreshCw className={`h-3 w-3 shrink-0 ${autoCycle ? 'animate-spin' : ''}`} strokeWidth={2} />
                  <span>Auto</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <nav
          aria-label="Navigasi karakter dan kontrol"
          className="border-t border-slate-900/10 bg-white pb-[env(safe-area-inset-bottom)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c]"
        >
          <div className="flex h-14 items-center gap-2 px-2.5 sm:px-4">
            {/* Mobile Character & Prop Switcher */}
            <div
              role="group"
              aria-label="Pilih karakter atau properti"
              className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto rounded-xl bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:bg-[#262e3a]"
            >
              {CHARACTERS.map((item) => {
                const active = activeCharacter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#d96b43] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Quick actions */}
            <div className="flex shrink-0 items-center gap-1.5">
              {isRoadOnly ? (
                <button
                  type="button"
                  onClick={() => onPoseChange(lampLit ? 'idle' : 'walk')}
                  aria-pressed={lampLit}
                  aria-label={lampLit ? 'Lampu jalan menyala' : 'Lampu jalan otomatis'}
                  className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                    lampLit
                      ? 'border-[#d96b43] bg-[#d96b43] text-white'
                      : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span className="hidden min-[420px]:inline">
                    {lampLit ? 'Lampu: Nyala' : 'Lampu'}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onTalkingToggle}
                    aria-pressed={talking}
                    aria-label={talking ? 'Matikan bicara' : 'Aktifkan bicara'}
                    title={talking ? 'Bicara: Aktif' : 'Bicara'}
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                      talking
                        ? 'border-[#d96b43] bg-[#d96b43] text-white'
                        : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <MessageSquare className="h-4 w-4" strokeWidth={2} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobileOpen((prev) => !prev)}
                    aria-expanded={mobileOpen}
                    aria-label="Kontrol ekspresi dan pose"
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border text-xs font-semibold transition-colors min-[420px]:w-auto min-[420px]:px-2.5 ${
                      mobileOpen
                        ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white dark:border-[#4c9aa8] dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                        : 'border-slate-900/10 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span className="hidden min-[420px]:inline">Kontrol</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </nav>
      </div>

      {/* Desktop / Tablet (>= md): single-row floating dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 hidden flex-col items-center gap-2 px-4 md:flex">
        {!collapsed && showAreaFocus && (
          <div
            role="group"
            aria-label="Fokus area desa dan mode navigasi"
            className="pointer-events-auto inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-900/10 bg-white px-3 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
          >
            <span className="whitespace-nowrap text-xs font-medium text-slate-600 dark:text-slate-300">
              Fokus Area
            </span>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]">
              {CAMERA_FOCUSES.map((item) => {
                const active = cameraFocus === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onFocusArea(item.id)}
                    aria-pressed={active}
                    className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#d96b43] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />

            <div
              role="group"
              aria-label="Mode geser kamera"
              className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
            >
              <button
                type="button"
                onClick={() => onNavModeChange('orbit')}
                aria-pressed={navMode === 'orbit'}
                title="Klik kiri untuk putar kamera"
                className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                  navMode === 'orbit'
                    ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                <RotateCw className="h-3 w-3 shrink-0" strokeWidth={2} />
                <span>Putar</span>
              </button>
              <button
                type="button"
                onClick={() => onNavModeChange('pan')}
                aria-pressed={navMode === 'pan'}
                title="Klik kiri untuk geser posisi ke mana saja"
                className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                  navMode === 'pan'
                    ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                <Move className="h-3 w-3 shrink-0" strokeWidth={2} />
                <span>Geser</span>
              </button>
            </div>

            <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />

            <div
              role="group"
              aria-label="Siklus waktu langit"
              className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
            >
              {TIME_OF_DAY_LIST.map((item) => {
                const active = !autoCycle && timeOfDay === item.id;
                const Icon = item.id === 'siang' ? Sun : item.id === 'sore' ? Sunset : Moon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTimeOfDayChange(item.id)}
                    aria-pressed={active}
                    title={`Waktu ${item.label}`}
                    className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#d96b43] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onAutoCycleToggle}
                aria-pressed={autoCycle}
                title="Siklus waktu otomatis berputar mulus"
                className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
                  autoCycle
                    ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                <RefreshCw className={`h-3 w-3 shrink-0 ${autoCycle ? 'animate-spin' : ''}`} strokeWidth={2} />
                <span>Auto</span>
              </button>
            </div>

            {isRoadOnly && (
              <>
                <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onPoseChange(lampLit ? 'idle' : 'walk')}
                  aria-pressed={lampLit}
                  className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                    lampLit
                      ? 'border-[#d96b43] bg-[#d96b43] text-white'
                      : 'border-slate-900/10 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>{lampLit ? 'Lampu: Nyala' : 'Lampu: Otomatis'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-expanded={true}
                  aria-label="Sembunyikan kontrol"
                  title="Sembunyikan Kontrol (H)"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" strokeWidth={2} />
                </button>
              </>
            )}
          </div>
        )}

        {!collapsed && showCarColors && (
          <div
            role="group"
            aria-label="Pilih warna cat mobil"
            className="pointer-events-auto inline-flex items-center gap-3 rounded-2xl border border-slate-900/10 bg-white px-3.5 py-2 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
          >
            <span className="whitespace-nowrap text-xs font-medium text-slate-600 dark:text-slate-300">
              Warna Mobil
            </span>
            <div className="flex items-center gap-2">
              {CAR_COLORS.map((c) => {
                const active = carColor.toLowerCase() === c.hex.toLowerCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onCarColorChange(c.hex)}
                    aria-pressed={active}
                    aria-label={`Warna ${c.label}`}
                    title={c.label}
                    className={`h-6 w-6 shrink-0 rounded-full border transition-colors ${
                      active
                        ? 'border-slate-900 ring-2 ring-[#d96b43] ring-offset-2 ring-offset-white dark:border-white dark:ring-offset-[#1c222c]'
                        : 'border-slate-900/20 hover:border-slate-900/50 dark:border-white/25 dark:hover:border-white/60'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
            {activeColorMeta && (
              <>
                <div className="h-4 w-px bg-slate-200 dark:bg-white/10" aria-hidden="true" />
                <span className="min-w-[92px] whitespace-nowrap text-xs font-medium text-slate-800 dark:text-slate-100">
                  {activeColorMeta.label}
                </span>
              </>
            )}
          </div>
        )}

        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={false}
            aria-label="Tampilkan kontrol"
            className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-900/10 bg-white px-4 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:text-slate-900 dark:border-white/10 dark:bg-[#1c222c] dark:text-slate-200 dark:hover:text-white"
          >
            <ChevronUp className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Tampilkan Kontrol</span>
          </button>
        ) : !isRoadOnly ? (
          <div
            role="region"
            aria-label="Kontrol ekspresi, pose, dan bicara"
            className="pointer-events-auto inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-slate-900/10 bg-white px-3 py-2 shadow-[0_10px_32px_rgba(15,23,42,0.09)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_12px_36px_rgba(0,0,0,0.42)]"
          >
            {/* Expressions */}
            <div
              role="group"
              aria-label="Ekspresi wajah"
              className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
            >
              {EXPRESSIONS.map((item) => {
                const active = expression === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onExpressionChange(item.id)}
                    aria-pressed={active}
                    title={`${item.label} (${item.shortcut})`}
                    className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors lg:px-3 ${
                      active
                        ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="h-6 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />

            {/* Poses */}
            <div
              role="group"
              aria-label="Aksi dan pose karakter"
              className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
            >
              {POSES.map((item) => {
                const active = pose === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onPoseChange(item.id)}
                    aria-pressed={active}
                    className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors lg:px-3 ${
                      active
                        ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="h-6 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />

            {/* Siklus Waktu Langit */}
            <div
              role="group"
              aria-label="Siklus waktu langit"
              className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
            >
              {TIME_OF_DAY_LIST.map((item) => {
                const active = !autoCycle && timeOfDay === item.id;
                const Icon = item.id === 'siang' ? Sun : item.id === 'sore' ? Sunset : Moon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTimeOfDayChange(item.id)}
                    aria-pressed={active}
                    title={`Waktu ${item.label}`}
                    className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#d96b43] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onAutoCycleToggle}
                aria-pressed={autoCycle}
                title="Siklus waktu otomatis berputar mulus"
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
                  autoCycle
                    ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                <RefreshCw className={`h-3 w-3 shrink-0 ${autoCycle ? 'animate-spin' : ''}`} strokeWidth={2} />
                <span>Auto</span>
              </button>
            </div>

            <div className="h-6 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />

            {/* Siklus Waktu Langit */}
            <div
              role="group"
              aria-label="Siklus waktu langit"
              className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
            >
              {TIME_OF_DAY_LIST.map((item) => {
                const active = !autoCycle && timeOfDay === item.id;
                const Icon = item.id === 'siang' ? Sun : item.id === 'sore' ? Sunset : Moon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTimeOfDayChange(item.id)}
                    aria-pressed={active}
                    title={`Waktu ${item.label}`}
                    className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#d96b43] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onAutoCycleToggle}
                aria-pressed={autoCycle}
                title="Siklus waktu otomatis berputar mulus"
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
                  autoCycle
                    ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                <RefreshCw className={`h-3 w-3 shrink-0 ${autoCycle ? 'animate-spin' : ''}`} strokeWidth={2} />
                <span>Auto</span>
              </button>
            </div>

            <div className="h-6 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />

            {/* Talking toggle */}
            <button
              type="button"
              onClick={onTalkingToggle}
              aria-pressed={talking}
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${
                talking
                  ? 'border-[#d96b43] bg-[#d96b43] text-white hover:bg-[#c55d37]'
                  : 'border-slate-900/10 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>{talking ? 'Bicara: Aktif' : 'Bicara'}</span>
            </button>

            {/* Hide dock */}
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-expanded={true}
              aria-label="Sembunyikan kontrol"
              title="Sembunyikan Kontrol (H)"
              className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
            >
              <ChevronDown className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
