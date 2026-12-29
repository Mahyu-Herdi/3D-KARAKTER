import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpDown,
  ArrowUpFromLine,
  Axe,
  Binoculars,
  Cog,
  Crosshair,
  Disc3,
  DoorClosed,
  DoorOpen,
  Droplets,
  EyeOff,
  Fish,
  Footprints,
  Hammer,
  HandFist,
  HandGrab,
  LogIn,
  LogOut,
  Minus,
  MoveDown,
  Plus,
  RotateCw,
  Scissors,
  Send,
  Sprout,
  TriangleAlert,
  Wrench,
  Zap,
} from 'lucide-react';
import type {
  ExploreDoorPrompt,
  ExploreFishingStatus,
  ExploreLadderStatus,
  ExplorePropId,
  ExploreStance,
  ExploreStuntId,
  ExploreVehicleId,
  ExploreVehiclePrompt,
} from '../scene/types';

interface ExploreHudProps {
  vehicle: ExploreVehicleId;
  prop: ExplorePropId;
  stance: ExploreStance;
  sprint: boolean;
  backpedal: boolean;
  toolPressed: boolean;
  machineWorking: boolean;
  activeStunt: ExploreStuntId;
  dockCollapsed: boolean;
  doorPrompt: ExploreDoorPrompt | null;
  vehiclePrompt: ExploreVehiclePrompt | null;
  fishingStatus: ExploreFishingStatus | null;
  ladderStatus: ExploreLadderStatus | null;
  onAnalogChange: (x: number, z: number) => void;
  onVerticalChange: (v: number) => void;
  onJump: () => void;
  onPickup: () => void;
  onToggleStance: (target: Exclude<ExploreStance, 'stand'>) => void;
  onToggleSprint: () => void;
  onBackpedalChange: (active: boolean) => void;
  onToolPressedChange: (pressed: boolean) => void;
  onToggleMachineWork: () => void;
  onTriggerStunt: (stunt: Exclude<ExploreStuntId, 'none'>) => void;
  onDismount: () => void;
  onMountNearest: () => void;
  onToggleDoor: () => void;
  onToggleLadderPlace: () => void;
  onAdjustLadderHeight: (deltaM: number) => void;
}

const MAX_STICK_RADIUS = 44;
const ADAPTIVE_ORIGIN_CLAMP = 22;
const DEADZONE = 0.08;

function getFootPropActionLabel(
  prop: ExplorePropId,
  fishingStatus: ExploreFishingStatus | null,
  ladderStatus: ExploreLadderStatus | null,
): string | null {
  switch (prop) {
    case 'cangkul':
      return 'Cangkul';
    case 'sabit':
      return 'Sabit';
    case 'semprot':
      return 'Semprot';
    case 'controller':
      return 'Kontrol';
    case 'pistol':
    case 'ak47':
    case 'sniper':
    case 'm14':
    case 'plasma':
      return 'Tembak';
    case 'pisau':
      return 'Tebas';
    case 'tombak':
      return 'Tusuk';
    case 'kapak':
      return 'Tebang';
    case 'palu':
      return 'Pukul';
    case 'obeng':
      return 'Putar';
    case 'bor':
      return 'Bor';
    case 'teropong':
      return 'Teropong';
    case 'gergaji':
      return 'Gergaji';
    case 'lem':
      return 'Oles';
    case 'lakban':
      return 'Rekat';
    case 'pancing':
      if (fishingStatus?.phase === 'biting') return 'Tarik Ikan';
      if (fishingStatus?.phase === 'waiting') return 'Tarik';
      return 'Lempar';
    case 'tangga':
      if (ladderStatus?.climbing) return 'Lepas';
      return ladderStatus?.placed ? 'Lipat' : 'Pasang';
    case 'none':
    case 'caping':
    case 'tas_camping':
      return 'Pukul';
    default:
      return null;
  }
}

function getMachineWorkLabel(vehicle: ExploreVehicleId): string | null {
  switch (vehicle) {
    case 'traktor':
      return 'Bajak';
    case 'transplanter':
      return 'Tanam';
    case 'harvester':
      return 'Panen';
    case 'drone':
      return 'Semprot';
    default:
      return null;
  }
}

export function ExploreHud({
  vehicle,
  prop,
  stance,
  sprint,
  backpedal,
  toolPressed,
  machineWorking,
  activeStunt,
  dockCollapsed,
  doorPrompt,
  vehiclePrompt,
  fishingStatus,
  ladderStatus,
  onAnalogChange,
  onVerticalChange,
  onJump,
  onPickup,
  onToggleStance,
  onToggleSprint,
  onBackpedalChange,
  onToolPressedChange,
  onToggleMachineWork,
  onTriggerStunt,
  onDismount,
  onMountNearest,
  onToggleDoor,
  onToggleLadderPlace,
  onAdjustLadderHeight,
}: ExploreHudProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [stickActive, setStickActive] = useState(false);
  const [baseOffset, setBaseOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickSprintZone, setStickSprintZone] = useState(false);
  const [stuntsOpen, setStuntsOpen] = useState(false);

  const isFoot = vehicle === 'foot';
  const isFlying = vehicle === 'roket' || vehicle === 'ufo' || vehicle === 'drone';
  const footActionLabel = isFoot ? getFootPropActionLabel(prop, fishingStatus, ladderStatus) : null;
  const machineWorkLabel = !isFoot ? getMachineWorkLabel(vehicle) : null;

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const dx = clientX - originRef.current.x;
    const dy = clientY - originRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, MAX_STICK_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;
    setKnobOffset({ x: kx, y: ky });

    const normMag = clampedDist / MAX_STICK_RADIUS;
    setStickSprintZone(normMag > 0.88);
    if (normMag < DEADZONE) {
      onAnalogChange(0, 0);
      return;
    }
    const scaledMag = (normMag - DEADZONE) / (1 - DEADZONE);
    const nx = (kx / clampedDist) * scaledMag;
    const nz = (ky / clampedDist) * scaledMag;
    onAnalogChange(nx, nz);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setStickActive(false);
    setBaseOffset({ x: 0, y: 0 });
    setKnobOffset({ x: 0, y: 0 });
    setStickSprintZone(false);
    onAnalogChange(0, 0);
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    const el = padRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;

    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const relX = Math.max(-ADAPTIVE_ORIGIN_CLAMP, Math.min(ADAPTIVE_ORIGIN_CLAMP, e.clientX - cx));
    const relY = Math.max(-ADAPTIVE_ORIGIN_CLAMP, Math.min(ADAPTIVE_ORIGIN_CLAMP, e.clientY - cy));

    originRef.current = { x: cx + relX, y: cy + relY };
    setBaseOffset({ x: relX, y: relY });
    setStickActive(true);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handlePadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    resetStick();
  };

  const bottomClass = dockCollapsed
    ? 'bottom-[calc(3.75rem+env(safe-area-inset-bottom))] md:bottom-[calc(3.75rem+env(safe-area-inset-bottom))]'
    : 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-[calc(5.25rem+env(safe-area-inset-bottom))]';

  return (
    <div
      className={`pointer-events-none fixed inset-x-2.5 z-10 flex items-end justify-between select-none sm:inset-x-5 ${bottomClass}`}
    >
      {/* Left Side: Adaptive Virtual Analog Stick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Analog gerak adaptif"
        onPointerDown={handlePadPointerDown}
        onPointerMove={handlePadPointerMove}
        onPointerUp={handlePadPointerUp}
        onPointerCancel={handlePadPointerUp}
        className="pointer-events-auto relative flex h-32 w-32 touch-none items-center justify-center rounded-full sm:h-36 sm:w-36"
      >
        <div
          style={{
            transform: `translate(${baseOffset.x}px, ${baseOffset.y}px)`,
          }}
          className={`relative flex h-24 w-24 items-center justify-center rounded-full border transition-colors sm:h-28 sm:w-28 ${
            stickActive
              ? stickSprintZone
                ? 'border-emerald-400 bg-slate-950/65 shadow-[0_6px_20px_rgba(16,185,129,0.28)]'
                : 'border-white/55 bg-slate-950/65 shadow-[0_6px_20px_rgba(0,0,0,0.4)]'
              : 'border-slate-900/20 bg-white/85 shadow-[0_6px_20px_rgba(15,23,42,0.16)] dark:border-white/25 dark:bg-[#1c222c]/90 dark:shadow-[0_6px_20px_rgba(0,0,0,0.45)]'
          }`}
        >
          {/* Subtle cardinal ticks */}
          <span className="pointer-events-none absolute top-1.5 h-1.5 w-0.5 rounded-full bg-slate-400/70 dark:bg-white/40" />
          <span className="pointer-events-none absolute bottom-1.5 h-1.5 w-0.5 rounded-full bg-slate-400/70 dark:bg-white/40" />
          <span className="pointer-events-none absolute left-1.5 h-0.5 w-1.5 rounded-full bg-slate-400/70 dark:bg-white/40" />
          <span className="pointer-events-none absolute right-1.5 h-0.5 w-1.5 rounded-full bg-slate-400/70 dark:bg-white/40" />

          {/* Analog Thumb Knob */}
          <div
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
            className={`pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border shadow-md transition-colors ${
              stickActive
                ? stickSprintZone
                  ? 'border-emerald-200 bg-emerald-600 text-white'
                  : 'border-white/80 bg-[#2c6e7a] text-white'
                : 'border-slate-900/15 bg-slate-800 text-white dark:border-white/30 dark:bg-slate-200 dark:text-slate-900'
            }`}
          >
            <div className="h-3 w-3 rounded-full bg-current opacity-85" />
          </div>
        </div>
      </div>

      {/* Right Side: Contextual Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {/* Proximity & Gear Status Prompts */}
        <div className="flex flex-col items-end gap-1.5">
          {isFoot && fishingStatus && (
            <div
              role="status"
              className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-md ${
                fishingStatus.phase === 'biting'
                  ? 'border-emerald-300 bg-emerald-700 text-white'
                  : 'border-sky-400/35 bg-slate-900/90 text-sky-100'
              }`}
            >
              <Fish className="h-4 w-4 shrink-0 text-sky-300" strokeWidth={2.1} />
              <div className="flex flex-col items-end leading-tight">
                <span>
                  {fishingStatus.phase === 'biting'
                    ? 'Ikan menyambar! Tekan Tarik'
                    : fishingStatus.phase === 'waiting'
                      ? 'Menunggu umpan disambar...'
                      : fishingStatus.phase === 'casting'
                        ? 'Melempar kail...'
                        : fishingStatus.phase === 'reeling'
                          ? 'Menggulung ikan ke timba...'
                          : fishingStatus.nearWater
                            ? 'Siap memancing di tepi air'
                            : 'Dekati sungai atau telaga'}
                </span>
                <span className="text-[10px] font-medium text-sky-200/85">
                  Timba: {fishingStatus.fishCount} ikan
                  {fishingStatus.lastCatchName ? ` · Terakhir: ${fishingStatus.lastCatchName}` : ''}
                </span>
              </div>
            </div>
          )}

          {isFoot && ladderStatus && (
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold text-amber-100 shadow-md">
              <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-amber-300" strokeWidth={2.1} />
              <span className="max-w-[9.5rem] truncate text-[11px]">
                {ladderStatus.targetLabel ?? 'Tangga'} ({ladderStatus.heightM.toFixed(1)}m)
              </span>
              <button
                type="button"
                onClick={() => onAdjustLadderHeight(-0.5)}
                aria-label="Pendekkan tangga"
                className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/15 text-white hover:bg-white/25"
              >
                <Minus className="h-3 w-3" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={() => onAdjustLadderHeight(0.5)}
                aria-label="Panjangkan tangga"
                className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/15 text-white hover:bg-white/25"
              >
                <Plus className="h-3 w-3" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                onClick={onToggleLadderPlace}
                className="ml-0.5 rounded-md bg-amber-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-amber-500"
              >
                {ladderStatus.climbing ? 'Lepas' : ladderStatus.placed ? 'Lipat' : 'Pasang'}
              </button>
            </div>
          )}

          {doorPrompt && (
            <button
              type="button"
              onClick={onToggleDoor}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/90 px-3 text-xs font-semibold text-amber-100 shadow-md transition-transform active:scale-95"
            >
              {doorPrompt.open ? (
                <DoorOpen className="h-4 w-4 shrink-0" strokeWidth={2} />
              ) : (
                <DoorClosed className="h-4 w-4 shrink-0" strokeWidth={2} />
              )}
              <span>
                {doorPrompt.open ? 'Tutup' : 'Buka'} {doorPrompt.label}
              </span>
            </button>
          )}
          {isFoot && vehiclePrompt && (
            <button
              type="button"
              onClick={onMountNearest}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-400/50 bg-[#1d4ed8] px-3 text-xs font-semibold text-white shadow-md transition-transform active:scale-95"
            >
              <LogIn className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>Naik {vehiclePrompt.label}</span>
            </button>
          )}
        </div>

        {isFoot ? (
          <div
            role="group"
            aria-label="Tombol aksi karakter"
            className="flex flex-col items-end gap-2"
          >
            {/* Primary Action row: Tool Use / Punch + Pickup + Jump */}
            <div className="flex items-center gap-1.5">
              {footActionLabel && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onToolPressedChange(true);
                  }}
                  onPointerUp={() => onToolPressedChange(false)}
                  onPointerLeave={() => onToolPressedChange(false)}
                  onPointerCancel={() => onToolPressedChange(false)}
                  aria-label={footActionLabel}
                  aria-pressed={toolPressed}
                  className={`flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl border shadow-[0_6px_18px_rgba(15,23,42,0.18)] transition-transform active:scale-95 sm:w-16 ${
                    toolPressed
                      ? 'border-amber-300 bg-[#d96b43] text-white'
                      : 'border-amber-500/40 bg-amber-950/90 text-amber-100'
                  }`}
                >
                  {prop === 'semprot' ? (
                    <Droplets className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'cangkul' || prop === 'sabit' ? (
                    <Sprout className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'kapak' ? (
                    <Axe className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'palu' ? (
                    <Hammer className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'obeng' || prop === 'bor' || prop === 'lem' || prop === 'lakban' ? (
                    <Wrench className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'gergaji' ? (
                    <Scissors className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'teropong' ? (
                    <Binoculars className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'pancing' ? (
                    <Fish className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'tangga' ? (
                    <ArrowUpDown className="h-5 w-5" strokeWidth={2.2} />
                  ) : prop === 'none' || prop === 'caping' || prop === 'tas_camping' ? (
                    <HandFist className="h-5 w-5" strokeWidth={2.2} />
                  ) : (
                    <Crosshair className="h-5 w-5" strokeWidth={2.2} />
                  )}
                  <span className="text-[11px] font-semibold leading-none">{footActionLabel}</span>
                </button>
              )}

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onPickup();
                }}
                aria-label="Ambil"
                title="Ambil (V)"
                className="flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl border border-slate-900/15 bg-white text-slate-900 shadow-[0_6px_18px_rgba(15,23,42,0.16)] transition-transform active:scale-95 dark:border-white/20 dark:bg-[#1c222c] dark:text-white dark:shadow-[0_6px_18px_rgba(0,0,0,0.45)] sm:w-16"
              >
                <HandGrab className="h-5 w-5 text-[#2c6e7a] dark:text-[#4c9aa8]" strokeWidth={2.2} />
                <span className="text-[11px] font-semibold">Ambil</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onJump();
                }}
                aria-label="Loncat"
                className="flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl border border-slate-900/15 bg-white text-slate-900 shadow-[0_6px_18px_rgba(15,23,42,0.16)] transition-transform active:scale-95 dark:border-white/20 dark:bg-[#1c222c] dark:text-white dark:shadow-[0_6px_18px_rgba(0,0,0,0.45)] sm:w-16"
              >
                <ArrowUpFromLine className="h-5 w-5 text-[#2c6e7a] dark:text-[#4c9aa8]" strokeWidth={2.2} />
                <span className="text-[11px] font-semibold">Loncat</span>
              </button>
            </div>

            {/* Stance & movement row (compact 2x2 on HP, single row on PC) */}
            <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center">
              <button
                type="button"
                onClick={() => onToggleStance('crouch')}
                aria-pressed={stance === 'crouch'}
                className={`flex h-11 w-[3.6rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold shadow-sm transition-colors ${
                  stance === 'crouch'
                    ? 'border-[#d96b43] bg-[#d96b43] text-white'
                    : 'border-slate-900/15 bg-white text-slate-800 dark:border-white/20 dark:bg-[#1c222c] dark:text-slate-100'
                }`}
              >
                <ArrowDown className="h-3.5 w-3.5" strokeWidth={2.1} />
                <span>Jongkok</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleStance('prone')}
                aria-pressed={stance === 'prone'}
                className={`flex h-11 w-[3.6rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold shadow-sm transition-colors ${
                  stance === 'prone'
                    ? 'border-[#d96b43] bg-[#d96b43] text-white'
                    : 'border-slate-900/15 bg-white text-slate-800 dark:border-white/20 dark:bg-[#1c222c] dark:text-slate-100'
                }`}
              >
                <ArrowDownToLine className="h-3.5 w-3.5" strokeWidth={2.1} />
                <span>Tiarap</span>
              </button>
              <button
                type="button"
                onClick={onToggleSprint}
                aria-pressed={sprint}
                className={`flex h-11 w-[3.6rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold shadow-sm transition-colors ${
                  sprint
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-900/15 bg-white text-slate-800 dark:border-white/20 dark:bg-[#1c222c] dark:text-slate-100'
                }`}
              >
                <Zap className="h-3.5 w-3.5" strokeWidth={2.1} />
                <span>Lari</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onBackpedalChange(true);
                }}
                onPointerUp={() => onBackpedalChange(false)}
                onPointerLeave={() => onBackpedalChange(false)}
                onPointerCancel={() => onBackpedalChange(false)}
                aria-pressed={backpedal}
                className={`flex h-11 w-[3.6rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold shadow-sm transition-colors ${
                  backpedal
                    ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white'
                    : 'border-slate-900/15 bg-white text-slate-800 dark:border-white/20 dark:bg-[#1c222c] dark:text-slate-100'
                }`}
              >
                <MoveDown className="h-3.5 w-3.5" strokeWidth={2.1} />
                <span>Mundur</span>
              </button>
            </div>

            {/* Collapsible stunt menu keeps viewport unobstructed on phone and desktop */}
            <div className="relative flex flex-col items-end gap-1.5">
              {stuntsOpen && (
                <div
                  role="group"
                  aria-label="Aksi akrobatik dan ekspresi gerak"
                  className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-900/10 bg-white/95 p-2 shadow-[0_10px_28px_rgba(15,23,42,0.16)] dark:border-white/15 dark:bg-[#1c222c]/95 dark:shadow-[0_12px_32px_rgba(0,0,0,0.48)]"
                >
                  <button
                    type="button"
                    onClick={() => onTriggerStunt('salto')}
                    aria-pressed={activeStunt === 'salto'}
                    className={`flex h-11 w-[3.85rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold transition-colors ${
                      activeStunt === 'salto'
                        ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white'
                        : 'border-slate-900/10 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <RotateCw className="h-3.5 w-3.5" strokeWidth={2.1} />
                    <span>Salto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerStunt('lempar')}
                    aria-pressed={activeStunt === 'lempar'}
                    className={`flex h-11 w-[3.85rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold transition-colors ${
                      activeStunt === 'lempar'
                        ? 'border-[#d96b43] bg-[#d96b43] text-white'
                        : 'border-slate-900/10 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <Send className="h-3.5 w-3.5" strokeWidth={2.1} />
                    <span>Lempar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerStunt('kepeleset')}
                    aria-pressed={activeStunt === 'kepeleset'}
                    className={`flex h-11 w-[3.85rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold transition-colors ${
                      activeStunt === 'kepeleset'
                        ? 'border-[#b45309] bg-[#b45309] text-white'
                        : 'border-slate-900/10 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <Footprints className="h-3.5 w-3.5" strokeWidth={2.1} />
                    <span>Kepeleset</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerStunt('jatuh_sakit')}
                    aria-pressed={activeStunt === 'jatuh_sakit'}
                    className={`flex h-11 w-[3.85rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold transition-colors ${
                      activeStunt === 'jatuh_sakit'
                        ? 'border-[#b91c1c] bg-[#b91c1c] text-white'
                        : 'border-slate-900/10 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <TriangleAlert className="h-3.5 w-3.5" strokeWidth={2.1} />
                    <span>Jatuh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerStunt('sembunyi')}
                    aria-pressed={activeStunt === 'sembunyi'}
                    className={`flex h-11 w-[3.85rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold transition-colors ${
                      activeStunt === 'sembunyi'
                        ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white'
                        : 'border-slate-900/10 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" strokeWidth={2.1} />
                    <span>Sembunyi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerStunt('breakdance')}
                    aria-pressed={activeStunt === 'breakdance'}
                    className={`flex h-11 w-[3.85rem] flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold transition-colors ${
                      activeStunt === 'breakdance'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-900/10 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <Disc3 className={`h-3.5 w-3.5 ${activeStunt === 'breakdance' ? 'animate-spin' : ''}`} strokeWidth={2.1} />
                    <span>Breakdance</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setStuntsOpen((prev) => !prev)}
                aria-expanded={stuntsOpen}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-sm transition-colors ${
                  stuntsOpen || activeStunt !== 'none'
                    ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white dark:border-[#4c9aa8] dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'border-slate-900/15 bg-white text-slate-800 hover:bg-slate-100 dark:border-white/20 dark:bg-[#1c222c] dark:text-slate-100 dark:hover:bg-[#262e3a]'
                }`}
              >
                <Disc3 className={`h-3.5 w-3.5 ${activeStunt === 'breakdance' ? 'animate-spin' : ''}`} strokeWidth={2.1} />
                <span>{activeStunt === 'none' ? 'Gerak' : 'Gerak Aktif'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            role="group"
            aria-label="Tombol aksi kendaraan"
            className="flex flex-col items-end gap-2"
          >
            {isFlying && (
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  aria-label="Terbang naik"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onVerticalChange(1);
                  }}
                  onPointerUp={() => onVerticalChange(0)}
                  onPointerLeave={() => onVerticalChange(0)}
                  onPointerCancel={() => onVerticalChange(0)}
                  className="flex h-11 w-16 items-center justify-center gap-1 rounded-xl border border-blue-400/35 bg-[#1d4ed8] text-xs font-semibold text-white shadow-md active:scale-95"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
                  <span>Naik</span>
                </button>
                <button
                  type="button"
                  aria-label="Terbang turun"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onVerticalChange(-1);
                  }}
                  onPointerUp={() => onVerticalChange(0)}
                  onPointerLeave={() => onVerticalChange(0)}
                  onPointerCancel={() => onVerticalChange(0)}
                  className="flex h-11 w-16 items-center justify-center gap-1 rounded-xl border border-blue-300/30 bg-slate-800 text-xs font-semibold text-white shadow-md active:scale-95"
                >
                  <ArrowDown className="h-4 w-4" strokeWidth={2.2} />
                  <span>Rendah</span>
                </button>
              </div>
            )}

            {machineWorkLabel && (
              <button
                type="button"
                onClick={onToggleMachineWork}
                aria-pressed={machineWorking}
                aria-label={`${machineWorking ? 'Hentikan' : 'Aktifkan'} ${machineWorkLabel}`}
                className={`flex h-13 w-20 flex-col items-center justify-center gap-0.5 rounded-2xl border shadow-md transition-transform active:scale-95 ${
                  machineWorking
                    ? 'border-emerald-300/70 bg-emerald-600 text-white'
                    : 'border-slate-900/15 bg-white text-slate-900 dark:border-white/20 dark:bg-[#1c222c] dark:text-slate-100'
                }`}
              >
                {vehicle === 'drone' ? (
                  <Droplets className="h-4 w-4" strokeWidth={2.2} />
                ) : (
                  <Cog className={`h-4 w-4 ${machineWorking ? 'animate-spin' : ''}`} strokeWidth={2.2} />
                )}
                <span className="text-[11px] font-semibold">
                  {machineWorking ? `${machineWorkLabel} Aktif` : machineWorkLabel}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onDismount}
              aria-label="Turun dari kendaraan"
              className="flex h-14 w-20 flex-col items-center justify-center gap-0.5 rounded-2xl border border-red-500/40 bg-[#b91c1c] text-white shadow-[0_6px_18px_rgba(185,28,28,0.32)] transition-transform active:scale-95"
            >
              <LogOut className="h-5 w-5" strokeWidth={2.2} />
              <span className="text-[11px] font-semibold">Turun</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
