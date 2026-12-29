import { useEffect, useState } from 'react';
import {
  Armchair,
  Backpack,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Footprints,
  Home,
  LogOut,
  MessageSquare,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Sunset,
  Swords,
  X,
} from 'lucide-react';
import { CustomizerPanel } from './CustomizerPanel';
import type {
  CustomizerColorCategory,
  CustomizerSnapshot,
  OptionalAssetMeta,
  OptionalAssetSlot,
} from '../scene/characterCustomizer';
import {
  ARMADA_ITEMS,
  CHARACTERS,
  EXPLORE_ACTORS,
  EXPLORE_PROPS,
  EXPLORE_VEHICLES,
  EXPRESSIONS,
  HORROR_CHARACTERS,
  LOKASI_ITEMS,
  POSES,
  SENJATA_ITEMS,
  TANI_CATEGORIES,
  TANI_ITEMS,
  TIME_OF_DAY_LIST,
  isArmadaView,
  isHorrorView,
  isLokasiView,
  isSenjataView,
  isTaniView,
  type CharacterId,
  type DownloadableHtmlId,
  type ExploreActorId,
  type ExplorePropId,
  type ExploreVehicleId,
  type Expression,
  type Pose,
  type ShipBoardingState,
  type ShipCameraMode,
  type TaniCategory,
  type TimeOfDay,
} from '../scene/types';

interface ControlDockProps {
  activeCharacter: CharacterId;
  expression: Expression;
  pose: Pose;
  talking: boolean;
  timeOfDay: TimeOfDay;
  autoCycle: boolean;
  shipBoarding: ShipBoardingState;
  shipCameraMode: ShipCameraMode;
  robotCombatMode: boolean;
  robotShieldActive: boolean;
  houseRoofOpen: boolean;
  reelsFrame: boolean;
  exploreMode: boolean;
  exploreActor: ExploreActorId;
  exploreVehicle: ExploreVehicleId;
  exploreProp: ExplorePropId;
  exploreCampingPack: boolean;
  collapsed: boolean;
  onCharacterChange: (id: CharacterId) => void;
  onExpressionChange: (expr: Expression) => void;
  onPoseChange: (pose: Pose) => void;
  onTalkingToggle: () => void;
  onTimeOfDayChange: (time: TimeOfDay) => void;
  onAutoCycleToggle: () => void;
  onShipBoardingChange: (state: ShipBoardingState) => void;
  onShipCameraModeChange: (mode: ShipCameraMode) => void;
  onRobotCombatToggle: () => void;
  onRobotShieldToggle: () => void;
  onHouseRoofToggle: () => void;
  onReelsFrameToggle: () => void;
  onExploreToggle: () => void;
  onExploreActorChange: (actor: ExploreActorId) => void;
  onExploreVehicleChange: (vehicle: ExploreVehicleId) => void;
  onExplorePropChange: (prop: ExplorePropId) => void;
  onExploreCampingPackToggle: () => void;
  onToggleCollapse: () => void;
  onDownloadCharacterHtml: (target: DownloadableHtmlId) => void;
  customizerSnapshot: CustomizerSnapshot;
  availableOptionalAssets: OptionalAssetMeta[];
  onCustomizerColorChange: (category: CustomizerColorCategory, hex: string | null) => void;
  onCustomizerSkinChange: (hex: string | null) => void;
  onCustomizerAssetChange: (slot: OptionalAssetSlot, value: string | null) => void;
  onCustomizerRandomize: () => void;
  onCustomizerReset: () => void;
}

export function ControlDock({
  activeCharacter,
  expression,
  pose,
  talking,
  timeOfDay,
  autoCycle,
  shipBoarding,
  shipCameraMode,
  robotCombatMode,
  robotShieldActive,
  houseRoofOpen,
  reelsFrame,
  exploreMode,
  exploreActor,
  exploreVehicle,
  exploreProp,
  exploreCampingPack,
  collapsed,
  onCharacterChange,
  onExpressionChange,
  onPoseChange,
  onTalkingToggle,
  onTimeOfDayChange,
  onAutoCycleToggle,
  onShipBoardingChange,
  onShipCameraModeChange,
  onRobotCombatToggle,
  onRobotShieldToggle,
  onHouseRoofToggle,
  onReelsFrameToggle,
  onExploreToggle,
  onExploreActorChange,
  onExploreVehicleChange,
  onExplorePropChange,
  onExploreCampingPackToggle,
  onToggleCollapse,
  onDownloadCharacterHtml,
  customizerSnapshot,
  availableOptionalAssets,
  onCustomizerColorChange,
  onCustomizerSkinChange,
  onCustomizerAssetChange,
  onCustomizerRandomize,
  onCustomizerReset,
}: ControlDockProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [taniCategory, setTaniCategory] = useState<TaniCategory>('semua');
  const showHorrorBar = isHorrorView(activeCharacter);
  const showArmadaBar = isArmadaView(activeCharacter);
  const showSenjataBar = isSenjataView(activeCharacter);
  const showTaniBar = isTaniView(activeCharacter);
  const showLokasiBar = isLokasiView(activeCharacter);
  const isEnvOnly = showTaniBar || showLokasiBar;
  const customizableActor = EXPLORE_ACTORS.find((a) => a.id === activeCharacter) ?? null;
  const filteredTaniItems =
    taniCategory === 'semua'
      ? TANI_ITEMS
      : TANI_ITEMS.filter((i) => i.category === taniCategory);
  const activeHorrorItem = HORROR_CHARACTERS.find((i) => i.id === activeCharacter);
  const activeArmadaItem = ARMADA_ITEMS.find((i) => i.id === activeCharacter);
  const activeSenjataItem = SENJATA_ITEMS.find((i) => i.id === activeCharacter);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    if (!customizableActor && customizerOpen) {
      setCustomizerOpen(false);
    }
  }, [customizableActor, customizerOpen]);

  useEffect(() => {
    if (!customizerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCustomizerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [customizerOpen]);

  return (
    <>
      {/* Mobile (< md): slim bottom nav + expandable sheet */}
      <div className="fixed inset-x-0 bottom-0 z-20 md:hidden">
        {customizerOpen && customizableActor && (
          <div className="mx-3 mb-2 flex justify-center">
            <CustomizerPanel
              actorId={customizableActor.id}
              actorLabel={customizableActor.label}
              snapshot={customizerSnapshot}
              availableAssets={availableOptionalAssets}
              onColorChange={onCustomizerColorChange}
              onSkinChange={onCustomizerSkinChange}
              onAssetChange={onCustomizerAssetChange}
              onRandomize={onCustomizerRandomize}
              onReset={onCustomizerReset}
              onClose={() => setCustomizerOpen(false)}
            />
          </div>
        )}
        {mobileOpen && (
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
                <span className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Pose
                </span>
                <div
                  role="group"
                  aria-label="Aksi dan pose karakter"
                  className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
                >
                  {POSES.map((item) => {
                    const active = pose === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onPoseChange(item.id)}
                        aria-pressed={active}
                        className={`h-9 min-w-[4.5rem] flex-1 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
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
            </div>
          </div>
        )}

        {showHorrorBar && (
          <div
            role="region"
            aria-label="Pilih karakter seram"
            className="border-t border-slate-900/10 bg-white px-2.5 py-1.5 transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] sm:px-4"
          >
            <div className="flex items-center gap-1.5">
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {HORROR_CHARACTERS.map((item) => {
                  const active = activeCharacter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onCharacterChange(item.id)}
                      aria-pressed={active}
                      className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#991b1b] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {activeHorrorItem && (
                <button
                  type="button"
                  onClick={() => onDownloadCharacterHtml(activeHorrorItem.id as DownloadableHtmlId)}
                  aria-label={`Unduh HTML ${activeHorrorItem.label}`}
                  title={`Unduh HTML ${activeHorrorItem.label}`}
                  className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-red-900/15 bg-red-50 px-2 text-[11px] font-semibold text-red-800 transition-colors hover:bg-red-100 dark:border-red-400/20 dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-900/60"
                >
                  <Download className="h-3 w-3 shrink-0" strokeWidth={2} />
                  <span>Unduh</span>
                </button>
              )}
            </div>
          </div>
        )}

        {showArmadaBar && (
          <div
            role="region"
            aria-label="Pilih properti armada"
            className="border-t border-slate-900/10 bg-white px-2.5 py-1.5 transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] sm:px-4"
          >
            <div className="flex items-center gap-1.5">
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {ARMADA_ITEMS.map((item) => {
                  const active = activeCharacter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onCharacterChange(item.id)}
                      aria-pressed={active}
                      className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#1d4ed8] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {activeArmadaItem && (
                <button
                  type="button"
                  onClick={() => onDownloadCharacterHtml(activeArmadaItem.id as DownloadableHtmlId)}
                  aria-label={`Unduh HTML ${activeArmadaItem.label}`}
                  title={`Unduh HTML ${activeArmadaItem.label}`}
                  className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-blue-900/15 bg-blue-50 px-2 text-[11px] font-semibold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-400/20 dark:bg-blue-950/50 dark:text-blue-200 dark:hover:bg-blue-900/60"
                >
                  <Download className="h-3 w-3 shrink-0" strokeWidth={2} />
                  <span>Unduh</span>
                </button>
              )}
            </div>
            {(activeCharacter === 'roket' || activeCharacter === 'robot') && (
              <div
                role="group"
                aria-label={
                  activeCharacter === 'robot'
                    ? 'Kontrol pilot dan kokpit robot'
                    : 'Kontrol penumpang dan kokpit pesawat'
                }
                className="mt-1.5 flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <button
                  type="button"
                  onClick={() => onShipBoardingChange('inside')}
                  aria-pressed={shipBoarding === 'inside'}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                    shipBoarding === 'inside'
                      ? 'bg-[#1d4ed8] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <Armchair className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>{activeCharacter === 'robot' ? 'Duduk di Robot' : 'Duduk di Pesawat'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShipBoardingChange('outside')}
                  aria-pressed={shipBoarding === 'outside'}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                    shipBoarding === 'outside'
                      ? 'bg-[#1d4ed8] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>Turun</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onShipCameraModeChange(shipCameraMode === 'cockpit' ? 'exterior' : 'cockpit')
                  }
                  aria-pressed={shipCameraMode === 'cockpit'}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                    shipCameraMode === 'cockpit'
                      ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  {shipCameraMode === 'cockpit' ? (
                    <EyeOff className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  ) : (
                    <Eye className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  )}
                  <span>{shipCameraMode === 'cockpit' ? 'Lihat Luar' : 'Lihat Dalam'}</span>
                </button>
                {activeCharacter === 'robot' && (
                  <>
                    <button
                      type="button"
                      onClick={onRobotCombatToggle}
                      aria-pressed={robotCombatMode}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                        robotCombatMode
                          ? 'bg-[#c82328] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                      }`}
                    >
                      <Swords className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      <span>Bertarung</span>
                    </button>
                    <button
                      type="button"
                      onClick={onRobotShieldToggle}
                      aria-pressed={robotShieldActive}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                        robotShieldActive
                          ? 'bg-[#0891b2] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                      }`}
                    >
                      <Shield className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      <span>Perisai</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {showSenjataBar && (
          <div
            role="region"
            aria-label="Pilih properti senjata"
            className="border-t border-slate-900/10 bg-white px-2.5 py-1.5 transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] sm:px-4"
          >
            <div className="flex items-center gap-1.5">
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {SENJATA_ITEMS.map((item) => {
                  const active = activeCharacter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onCharacterChange(item.id)}
                      aria-pressed={active}
                      className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#3f6212] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {activeSenjataItem && (
                <button
                  type="button"
                  onClick={() => onDownloadCharacterHtml(activeSenjataItem.id as DownloadableHtmlId)}
                  aria-label={`Unduh HTML ${activeSenjataItem.label}`}
                  title={`Unduh HTML ${activeSenjataItem.label}`}
                  className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-lime-900/15 bg-lime-50 px-2 text-[11px] font-semibold text-lime-900 transition-colors hover:bg-lime-100 dark:border-lime-400/20 dark:bg-lime-950/50 dark:text-lime-200 dark:hover:bg-lime-900/60"
                >
                  <Download className="h-3 w-3 shrink-0" strokeWidth={2} />
                  <span>Unduh</span>
                </button>
              )}
            </div>
          </div>
        )}

        {showTaniBar && (
          <div
            role="region"
            aria-label="Pilih properti pertanian padi"
            className="border-t border-slate-900/10 bg-white px-2.5 py-1.5 transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] sm:px-4"
          >
            <div className="mb-1.5 flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {TANI_CATEGORIES.map((cat) => {
                const active = taniCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTaniCategory(cat.id)}
                    aria-pressed={active}
                    className={`h-7 shrink-0 whitespace-nowrap rounded-md px-2 text-[10px] font-semibold uppercase tracking-wide transition-colors ${
                      active
                        ? 'bg-[#15803d] text-white'
                        : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
            <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filteredTaniItems.map((item) => {
                const active = activeCharacter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#15803d] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {showLokasiBar && (
          <div
            role="region"
            aria-label="Pilih sudut kamera studio desa & sawah"
            className="border-t border-slate-900/10 bg-white px-2.5 py-1.5 transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] sm:px-4"
          >
            <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => onCharacterChange('lokasi')}
                aria-pressed={activeCharacter === 'lokasi'}
                className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                  activeCharacter === 'lokasi'
                    ? 'bg-[#b45309] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                }`}
              >
                Studio Penuh
              </button>
              {LOKASI_ITEMS.map((item) => {
                const active = activeCharacter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#b45309] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onExploreToggle}
                aria-pressed={exploreMode}
                title={exploreMode ? 'Matikan mode jelajah' : 'Jalan-jalan bebas di dalam Studio Desa & Sawah'}
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                  exploreMode
                    ? 'bg-[#15803d] text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
                }`}
              >
                <Footprints className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{exploreMode ? 'Stop Jelajah' : 'Jelajah'}</span>
              </button>
              <button
                type="button"
                onClick={onHouseRoofToggle}
                aria-pressed={houseRoofOpen}
                title={houseRoofOpen ? 'Tutup atap rumah' : 'Buka atap untuk melihat seluruh ruangan'}
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                  houseRoofOpen
                    ? 'bg-[#d96b43] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                }`}
              >
                <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{houseRoofOpen ? 'Tutup Atap' : 'Buka Atap'}</span>
              </button>
              <button
                type="button"
                onClick={onReelsFrameToggle}
                aria-pressed={reelsFrame}
                title="Tampilkan bingkai vertikal 9:16 untuk Reels"
                className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                  reelsFrame
                    ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>9:16</span>
              </button>
            </div>
            {exploreMode && (
              <div className="mt-1.5 flex flex-col gap-1.5 border-t border-slate-900/10 pt-1.5 dark:border-white/10">
                <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <span className="shrink-0 pr-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Karakter
                  </span>
                  {EXPLORE_ACTORS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onExploreActorChange(item.id)}
                      aria-pressed={exploreActor === item.id}
                      className={`h-7 shrink-0 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors ${
                        exploreActor === item.id
                          ? 'bg-[#d96b43] text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-[#262e3a] dark:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <span className="shrink-0 pr-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Naik
                  </span>
                  {EXPLORE_VEHICLES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onExploreVehicleChange(item.id)}
                      aria-pressed={exploreVehicle === item.id}
                      className={`h-7 shrink-0 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors ${
                        exploreVehicle === item.id
                          ? 'bg-[#1d4ed8] text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-[#262e3a] dark:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <span className="shrink-0 pr-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Pegang
                  </span>
                  <button
                    type="button"
                    onClick={onExploreCampingPackToggle}
                    aria-pressed={exploreCampingPack}
                    className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      exploreCampingPack || exploreProp === 'tas_camping'
                        ? 'bg-[#b45309] text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-[#262e3a] dark:text-slate-200'
                    }`}
                  >
                    <Backpack className="h-3 w-3 shrink-0" strokeWidth={2} />
                    <span>Tas Camping</span>
                  </button>
                  {EXPLORE_PROPS.filter((item) => item.id !== 'tas_camping').map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onExplorePropChange(item.id)}
                      aria-pressed={exploreProp === item.id}
                      className={`h-7 shrink-0 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors ${
                        exploreProp === item.id
                          ? 'bg-[#3f6212] text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-[#262e3a] dark:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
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
                const active =
                  activeCharacter === item.id ||
                  (item.id === 'seram' && isHorrorView(activeCharacter)) ||
                  (item.id === 'armada' && isArmadaView(activeCharacter)) ||
                  (item.id === 'senjata' && isSenjataView(activeCharacter)) ||
                  (item.id === 'tani' && isTaniView(activeCharacter)) ||
                  (item.id === 'lokasi' && isLokasiView(activeCharacter));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? item.id === 'seram'
                          ? 'bg-[#991b1b] text-white shadow-xs'
                          : item.id === 'armada'
                            ? 'bg-[#1d4ed8] text-white shadow-xs'
                            : item.id === 'senjata'
                              ? 'bg-[#3f6212] text-white shadow-xs'
                              : item.id === 'tani'
                                ? 'bg-[#15803d] text-white shadow-xs'
                                : item.id === 'lokasi'
                                  ? 'bg-[#b45309] text-white shadow-xs'
                                  : 'bg-[#d96b43] text-white shadow-xs'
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
              {customizableActor && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setCustomizerOpen((prev) => !prev);
                  }}
                  aria-pressed={customizerOpen}
                  aria-label="Kustomisasi gaya karakter"
                  title="Gaya & Warna"
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    customizerOpen
                      ? 'border-[#d96b43] bg-[#d96b43] text-white'
                      : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <Palette className="h-4 w-4" strokeWidth={2} />
                </button>
              )}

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
            </div>
          </div>
        </nav>
      </div>

      {/* Desktop / Tablet (>= md): single-row floating dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 hidden flex-col items-center gap-2 px-4 md:flex">
        {!collapsed && showHorrorBar && (
          <div
            role="group"
            aria-label="Pilih kelompok karakter seram"
            className="pointer-events-auto inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-900/10 bg-white px-3 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
          >
            <span className="whitespace-nowrap text-xs font-semibold text-[#991b1b] dark:text-red-400">
              Kelompok Seram
            </span>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]">
              {HORROR_CHARACTERS.map((item) => {
                const active = activeCharacter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#991b1b] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            {activeHorrorItem && (
              <button
                type="button"
                onClick={() => onDownloadCharacterHtml(activeHorrorItem.id as DownloadableHtmlId)}
                title={`Unduh HTML ${activeHorrorItem.label}`}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-red-900/15 bg-red-50 px-2.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 dark:border-red-400/20 dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-900/60"
              >
                <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Unduh {activeHorrorItem.label}</span>
              </button>
            )}
          </div>
        )}

        {!collapsed && showArmadaBar && (
          <div
            role="group"
            aria-label="Pilih kelompok armada"
            className="pointer-events-auto inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-900/10 bg-white px-3 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
          >
            <span className="whitespace-nowrap text-xs font-semibold text-[#1d4ed8] dark:text-blue-400">
              Kelompok Armada
            </span>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]">
              {ARMADA_ITEMS.map((item) => {
                const active = activeCharacter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#1d4ed8] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            {(activeCharacter === 'roket' || activeCharacter === 'robot') && (
              <>
                <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />
                <div
                  role="group"
                  aria-label={
                    activeCharacter === 'robot'
                      ? 'Kontrol pilot dan kokpit robot'
                      : 'Kontrol penumpang dan kokpit pesawat'
                  }
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
                >
                  <button
                    type="button"
                    onClick={() => onShipBoardingChange('inside')}
                    aria-pressed={shipBoarding === 'inside'}
                    title={
                      activeCharacter === 'robot'
                        ? 'Tempatkan Dek Dun & Om Yek duduk di dalam kokpit robot'
                        : 'Tempatkan Bayu & Zezen duduk di dalam pesawat'
                    }
                    className={`inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      shipBoarding === 'inside'
                        ? 'bg-[#1d4ed8] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <Armchair className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{activeCharacter === 'robot' ? 'Duduk di Robot' : 'Duduk di Pesawat'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onShipBoardingChange('outside')}
                    aria-pressed={shipBoarding === 'outside'}
                    title={
                      activeCharacter === 'robot'
                        ? 'Turunkan Dek Dun & Om Yek ke samping robot'
                        : 'Turunkan Bayu & Zezen ke samping pesawat'
                    }
                    className={`inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      shipBoarding === 'outside'
                        ? 'bg-[#1d4ed8] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <LogOut className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>Turun</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onShipCameraModeChange(shipCameraMode === 'cockpit' ? 'exterior' : 'cockpit')
                    }
                    aria-pressed={shipCameraMode === 'cockpit'}
                    title={
                      shipCameraMode === 'cockpit'
                        ? activeCharacter === 'robot'
                          ? 'Kembali ke tampilan luar robot'
                          : 'Kembali ke tampilan luar pesawat'
                        : activeCharacter === 'robot'
                          ? 'Buka palka dan lihat bagian dalam kokpit robot'
                          : 'Buka kanopi dan lihat bagian dalam kokpit'
                    }
                    className={`inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      shipCameraMode === 'cockpit'
                        ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {shipCameraMode === 'cockpit' ? (
                      <EyeOff className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    ) : (
                      <Eye className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    )}
                    <span>{shipCameraMode === 'cockpit' ? 'Lihat Luar' : 'Lihat Dalam'}</span>
                  </button>
                </div>
                {activeCharacter === 'robot' && (
                  <>
                    <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />
                    <div
                      role="group"
                      aria-label="Mode bertarung dan perisai robot"
                      className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]"
                    >
                      <button
                        type="button"
                        onClick={onRobotCombatToggle}
                        aria-pressed={robotCombatMode}
                        title="Aktifkan kuda-kuda dan tebasan pedang robot"
                        className={`inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                          robotCombatMode
                            ? 'bg-[#c82328] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        <Swords className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                        <span>Bertarung</span>
                      </button>
                      <button
                        type="button"
                        onClick={onRobotShieldToggle}
                        aria-pressed={robotShieldActive}
                        title="Aktifkan perisai energi di lengan kiri robot"
                        className={`inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                          robotShieldActive
                            ? 'bg-[#0891b2] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        <Shield className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                        <span>Perisai</span>
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
            {activeArmadaItem && (
              <button
                type="button"
                onClick={() => onDownloadCharacterHtml(activeArmadaItem.id as DownloadableHtmlId)}
                title={`Unduh HTML ${activeArmadaItem.label}`}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-blue-900/15 bg-blue-50 px-2.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-400/20 dark:bg-blue-950/50 dark:text-blue-200 dark:hover:bg-blue-900/60"
              >
                <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Unduh {activeArmadaItem.label}</span>
              </button>
            )}
          </div>
        )}

        {!collapsed && showSenjataBar && (
          <div
            role="group"
            aria-label="Pilih kelompok senjata"
            className="pointer-events-auto inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-900/10 bg-white px-3 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
          >
            <span className="whitespace-nowrap text-xs font-semibold text-[#3f6212] dark:text-lime-400">
              Kelompok Senjata
            </span>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]">
              {SENJATA_ITEMS.map((item) => {
                const active = activeCharacter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#3f6212] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            {activeSenjataItem && (
              <button
                type="button"
                onClick={() => onDownloadCharacterHtml(activeSenjataItem.id as DownloadableHtmlId)}
                title={`Unduh HTML ${activeSenjataItem.label}`}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-lime-900/15 bg-lime-50 px-2.5 text-xs font-semibold text-lime-900 transition-colors hover:bg-lime-100 dark:border-lime-400/20 dark:bg-lime-950/50 dark:text-lime-200 dark:hover:bg-lime-900/60"
              >
                <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Unduh {activeSenjataItem.label}</span>
              </button>
            )}
          </div>
        )}

        {!collapsed && showTaniBar && (
          <div
            role="group"
            aria-label="Pilih properti Upgrade Berantai Pertanian Padi"
            className="pointer-events-auto flex max-w-[96vw] flex-col items-center gap-1.5 rounded-2xl border border-slate-900/10 bg-white px-3 py-2 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
          >
            <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
              <span className="whitespace-nowrap text-xs font-semibold text-[#15803d] dark:text-emerald-400">
                Pertanian Padi
              </span>
              <div className="flex items-center gap-1 rounded-lg bg-emerald-50 p-0.5 dark:bg-emerald-950/40">
                {TANI_CATEGORIES.map((cat) => {
                  const active = taniCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setTaniCategory(cat.id)}
                      aria-pressed={active}
                      className={`h-6 shrink-0 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#15803d] text-white shadow-xs'
                          : 'text-emerald-900 hover:bg-white/80 dark:text-emerald-200 dark:hover:bg-white/10'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:bg-[#262e3a]">
              {filteredTaniItems.map((item) => {
                const active = activeCharacter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#15803d] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!collapsed && showLokasiBar && (
          <div
            role="group"
            aria-label="Pilih sudut kamera studio desa & sawah"
            className="pointer-events-auto inline-flex max-w-[96vw] flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-900/10 bg-white px-3 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
          >
            <span className="whitespace-nowrap text-xs font-semibold text-[#b45309] dark:text-amber-400">
              Studio Desa
            </span>
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:bg-[#262e3a]">
              <button
                type="button"
                onClick={() => onCharacterChange('lokasi')}
                aria-pressed={activeCharacter === 'lokasi'}
                title="Lihat keseluruhan studio desa & sawah dalam 1 peta terpadu"
                className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                  activeCharacter === 'lokasi'
                    ? 'bg-[#b45309] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                Studio Penuh
              </button>
              {LOKASI_ITEMS.map((item) => {
                const active = activeCharacter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCharacterChange(item.id)}
                    aria-pressed={active}
                    title={item.subtitle}
                    className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#b45309] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />
            <button
              type="button"
              onClick={onExploreToggle}
              aria-pressed={exploreMode}
              title={exploreMode ? 'Keluar dari mode jelajah' : 'Jalan-jalan bebas di Studio Desa & Sawah (WASD, Shift lari, E pintu)'}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                exploreMode
                  ? 'border-[#15803d] bg-[#15803d] text-white shadow-xs'
                  : 'border-emerald-800/20 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400/25 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
              }`}
            >
              <Footprints className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>{exploreMode ? 'Stop Jelajah' : 'Jelajah'}</span>
            </button>
            <button
              type="button"
              onClick={onHouseRoofToggle}
              aria-pressed={houseRoofOpen}
              title={houseRoofOpen ? 'Tutup kembali atap genteng rumah' : 'Buka atap untuk masuk & lihat seluruh ruangan'}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                houseRoofOpen
                  ? 'border-[#d96b43] bg-[#d96b43] text-white shadow-xs'
                  : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
              }`}
            >
              <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>{houseRoofOpen ? 'Tutup Atap' : 'Buka Atap'}</span>
            </button>
            <button
              type="button"
              onClick={onReelsFrameToggle}
              aria-pressed={reelsFrame}
              title="Tampilkan panduan bingkai vertikal 9:16 untuk syuting Reels"
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                reelsFrame
                  ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white shadow-xs dark:border-[#4c9aa8] dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                  : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>9:16 Reels</span>
            </button>
          </div>
        )}

        {!collapsed && showLokasiBar && exploreMode && (
          <div
            role="group"
            aria-label="Pengaturan mode jelajah karakter, kendaraan, dan properti"
            className="pointer-events-auto inline-flex max-w-[96vw] flex-wrap items-center justify-center gap-2 rounded-2xl border border-emerald-700/20 bg-white px-3 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-colors duration-200 dark:border-emerald-400/20 dark:bg-[#1c222c] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
          >
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]">
              <span className="px-1.5 text-[11px] font-semibold text-[#d96b43]">Karakter</span>
              {EXPLORE_ACTORS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onExploreActorChange(item.id)}
                  aria-pressed={exploreActor === item.id}
                  className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
                    exploreActor === item.id
                      ? 'bg-[#d96b43] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a]">
              <span className="px-1.5 text-[11px] font-semibold text-[#1d4ed8] dark:text-blue-400">Naik</span>
              {EXPLORE_VEHICLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onExploreVehicleChange(item.id)}
                  aria-pressed={exploreVehicle === item.id}
                  className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
                    exploreVehicle === item.id
                      ? 'bg-[#1d4ed8] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:bg-[#262e3a]">
              <span className="shrink-0 px-1.5 text-[11px] font-semibold text-[#3f6212] dark:text-lime-400">Pegang</span>
              <button
                type="button"
                onClick={onExploreCampingPackToggle}
                aria-pressed={exploreCampingPack}
                title="Pakai atau lepas Tas Camping di punggung sambil memegang alat lain"
                className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors ${
                  exploreCampingPack || exploreProp === 'tas_camping'
                    ? 'bg-[#b45309] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/70 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                <Backpack className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Tas Camping</span>
              </button>
              {EXPLORE_PROPS.filter((item) => item.id !== 'tas_camping').map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onExplorePropChange(item.id)}
                  aria-pressed={exploreProp === item.id}
                  className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
                    exploreProp === item.id
                      ? 'bg-[#3f6212] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {customizerOpen && customizableActor && !collapsed && (
          <CustomizerPanel
            actorId={customizableActor.id}
            actorLabel={customizableActor.label}
            snapshot={customizerSnapshot}
            availableAssets={availableOptionalAssets}
            onColorChange={onCustomizerColorChange}
            onSkinChange={onCustomizerSkinChange}
            onAssetChange={onCustomizerAssetChange}
            onRandomize={onCustomizerRandomize}
            onReset={onCustomizerReset}
            onClose={() => setCustomizerOpen(false)}
          />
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
        ) : (
          <div
            role="region"
            aria-label="Kontrol ekspresi, pose, dan bicara"
            className="pointer-events-auto inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-slate-900/10 bg-white px-3 py-2 shadow-[0_10px_32px_rgba(15,23,42,0.09)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_12px_36px_rgba(0,0,0,0.42)]"
          >
            {!isEnvOnly && (
              <>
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
                  className="flex max-w-[23rem] items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:max-w-none dark:bg-[#262e3a]"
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
              </>
            )}

            {customizableActor && (
              <>
                <button
                  type="button"
                  onClick={() => setCustomizerOpen((prev) => !prev)}
                  aria-pressed={customizerOpen}
                  title="Kustomisasi warna, kulit bersama, dan aksesori"
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    customizerOpen
                      ? 'bg-[#d96b43] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>Gaya</span>
                </button>
                <div className="h-6 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />
              </>
            )}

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
        )}
      </div>
    </>
  );
}
