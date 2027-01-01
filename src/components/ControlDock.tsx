import { useEffect, useMemo, useRef, useState } from 'react';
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
  LayoutGrid,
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
  Wrench,
  X,
} from 'lucide-react';
import { CustomizerPanel } from './CustomizerPanel';
import type {
  CustomizerColorCategory,
  CustomizerSnapshot,
  OptionalAssetMeta,
  OptionalAssetSlot,
} from '../scene/characters/shared/characterCustomizer';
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

type MobileSheet = 'none' | 'nav' | 'explore' | 'kontrol' | 'customizer';
type DesktopPopover = 'none' | 'sub' | 'explore' | 'kontrol' | 'customizer';

const COLLECTION_IDS = new Set<CharacterId>([
  'seram',
  'armada',
  'senjata',
  'tani',
  'lokasi',
  'all',
]);

const MAIN_CHARACTERS = CHARACTERS.filter((c) => !COLLECTION_IDS.has(c.id));
const COLLECTION_ITEMS = CHARACTERS.filter((c) => COLLECTION_IDS.has(c.id));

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
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>('none');
  const [desktopPopover, setDesktopPopover] = useState<DesktopPopover>('none');
  const [taniCategory, setTaniCategory] = useState<TaniCategory>('semua');

  const mobileDockRef = useRef<HTMLDivElement>(null);
  const desktopDockRef = useRef<HTMLDivElement>(null);

  const showHorrorBar = isHorrorView(activeCharacter);
  const showArmadaBar = isArmadaView(activeCharacter);
  const showSenjataBar = isSenjataView(activeCharacter);
  const showTaniBar = isTaniView(activeCharacter);
  const showLokasiBar = isLokasiView(activeCharacter);
  const showSubBar =
    showHorrorBar || showArmadaBar || showSenjataBar || showTaniBar || showLokasiBar;
  const isEnvOnly = showTaniBar || showLokasiBar;
  const customizableActor = EXPLORE_ACTORS.find((a) => a.id === activeCharacter) ?? null;

  const filteredTaniItems = useMemo(
    () =>
      taniCategory === 'semua'
        ? TANI_ITEMS
        : TANI_ITEMS.filter((i) => i.category === taniCategory),
    [taniCategory],
  );

  const activeHorrorItem = HORROR_CHARACTERS.find((i) => i.id === activeCharacter);
  const activeArmadaItem = ARMADA_ITEMS.find((i) => i.id === activeCharacter);
  const activeSenjataItem = SENJATA_ITEMS.find((i) => i.id === activeCharacter);
  const activeTaniItem = TANI_ITEMS.find((i) => i.id === activeCharacter);
  const activeLokasiItem = LOKASI_ITEMS.find((i) => i.id === activeCharacter);

  const activeExploreActorLabel =
    EXPLORE_ACTORS.find((a) => a.id === exploreActor)?.label ?? exploreActor;
  const activeExploreVehicleLabel =
    EXPLORE_VEHICLES.find((v) => v.id === exploreVehicle)?.label ?? exploreVehicle;
  const activeExplorePropLabel =
    EXPLORE_PROPS.find((p) => p.id === exploreProp)?.label ?? exploreProp;
  const activePoseLabel = POSES.find((p) => p.id === pose)?.label ?? pose;
  const activeExprLabel = EXPRESSIONS.find((e) => e.id === expression)?.label ?? expression;

  const activeViewMeta = useMemo(() => {
    if (showHorrorBar) {
      return {
        label: activeHorrorItem?.label ?? 'Seram',
        group: 'Seram',
        badgeClass: 'bg-[#991b1b] text-white',
        textClass: 'text-[#991b1b] dark:text-red-400',
        activeBtnClass: 'bg-[#991b1b] text-white shadow-xs',
      };
    }
    if (showArmadaBar) {
      return {
        label: activeArmadaItem?.label ?? 'Armada',
        group: 'Armada',
        badgeClass: 'bg-[#1d4ed8] text-white',
        textClass: 'text-[#1d4ed8] dark:text-blue-400',
        activeBtnClass: 'bg-[#1d4ed8] text-white shadow-xs',
      };
    }
    if (showSenjataBar) {
      return {
        label: activeSenjataItem?.label ?? 'Senjata',
        group: 'Senjata',
        badgeClass: 'bg-[#3f6212] text-white',
        textClass: 'text-[#3f6212] dark:text-lime-400',
        activeBtnClass: 'bg-[#3f6212] text-white shadow-xs',
      };
    }
    if (showTaniBar) {
      return {
        label: activeTaniItem?.label ?? 'Pertanian',
        group: 'Pertanian',
        badgeClass: 'bg-[#15803d] text-white',
        textClass: 'text-[#15803d] dark:text-emerald-400',
        activeBtnClass: 'bg-[#15803d] text-white shadow-xs',
      };
    }
    if (showLokasiBar) {
      return {
        label: activeLokasiItem?.label ?? 'Studio Penuh',
        group: 'Lokasi',
        badgeClass: 'bg-[#b45309] text-white',
        textClass: 'text-[#b45309] dark:text-amber-400',
        activeBtnClass: 'bg-[#b45309] text-white shadow-xs',
      };
    }
    const found = CHARACTERS.find((c) => c.id === activeCharacter);
    return {
      label: found?.label ?? 'Bayu',
      group: found?.label ?? 'Bayu',
      badgeClass: 'bg-[#d96b43] text-white',
      textClass: 'text-[#d96b43]',
      activeBtnClass: 'bg-[#d96b43] text-white shadow-xs',
    };
  }, [
    activeArmadaItem,
    activeCharacter,
    activeHorrorItem,
    activeLokasiItem,
    activeSenjataItem,
    activeTaniItem,
    showArmadaBar,
    showHorrorBar,
    showLokasiBar,
    showSenjataBar,
    showTaniBar,
  ]);

  const exploreSummary = useMemo(() => {
    const parts = [activeExploreActorLabel];
    if (exploreVehicle !== 'foot') parts.push(activeExploreVehicleLabel);
    else if (exploreProp !== 'none') parts.push(activeExplorePropLabel);
    else if (exploreCampingPack) parts.push('Tas Camping');
    return parts.join(' · ');
  }, [
    activeExploreActorLabel,
    activeExplorePropLabel,
    activeExploreVehicleLabel,
    exploreCampingPack,
    exploreProp,
    exploreVehicle,
  ]);

  useEffect(() => {
    if (!customizableActor) {
      setMobileSheet((prev) => (prev === 'customizer' ? 'none' : prev));
      setDesktopPopover((prev) => (prev === 'customizer' ? 'none' : prev));
    }
  }, [customizableActor]);

  useEffect(() => {
    if (!showLokasiBar || !exploreMode) {
      setMobileSheet((prev) => (prev === 'explore' ? 'none' : prev));
      setDesktopPopover((prev) => (prev === 'explore' ? 'none' : prev));
    }
  }, [exploreMode, showLokasiBar]);

  useEffect(() => {
    if (!showSubBar) {
      setDesktopPopover((prev) => (prev === 'sub' ? 'none' : prev));
    }
  }, [showSubBar]);

  useEffect(() => {
    if (collapsed) {
      setMobileSheet('none');
      setDesktopPopover('none');
    }
  }, [collapsed]);

  useEffect(() => {
    if (mobileSheet === 'none' && desktopPopover === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileSheet('none');
        setDesktopPopover('none');
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      const inMobile = mobileDockRef.current?.contains(target) ?? false;
      const inDesktop = desktopDockRef.current?.contains(target) ?? false;
      if (!inMobile && !inDesktop) {
        setMobileSheet('none');
        setDesktopPopover('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [desktopPopover, mobileSheet]);

  const toggleMobileSheet = (sheet: MobileSheet) => {
    setMobileSheet((prev) => (prev === sheet ? 'none' : sheet));
  };

  const toggleDesktopPopover = (popover: DesktopPopover) => {
    setDesktopPopover((prev) => (prev === popover ? 'none' : popover));
  };

  const handleSelectCharacter = (id: CharacterId, closeMobile = false) => {
    onCharacterChange(id);
    if (closeMobile && !COLLECTION_IDS.has(id)) {
      setMobileSheet('none');
    }
  };

  const renderContextSection = (compact: boolean) => {
    if (showHorrorBar) {
      return (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#991b1b] dark:text-red-400">
              Kelompok Seram
            </span>
            {activeHorrorItem && (
              <button
                type="button"
                onClick={() => onDownloadCharacterHtml(activeHorrorItem.id as DownloadableHtmlId)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-900/15 bg-red-50 px-2.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 dark:border-red-400/20 dark:bg-red-950/50 dark:text-red-200 dark:hover:bg-red-900/60"
              >
                <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Unduh {activeHorrorItem.label}</span>
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label="Pilih karakter seram"
            className={`grid gap-1.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3 lg:grid-cols-5'}`}
          >
            {HORROR_CHARACTERS.map((item) => {
              const active = activeCharacter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCharacterChange(item.id)}
                  aria-pressed={active}
                  className={`h-9 min-w-0 truncate rounded-lg px-2.5 text-xs font-medium transition-colors ${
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
        </div>
      );
    }

    if (showArmadaBar) {
      return (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1d4ed8] dark:text-blue-400">
              Kelompok Armada
            </span>
            {activeArmadaItem && (
              <button
                type="button"
                onClick={() => onDownloadCharacterHtml(activeArmadaItem.id as DownloadableHtmlId)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-900/15 bg-blue-50 px-2.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-400/20 dark:bg-blue-950/50 dark:text-blue-200 dark:hover:bg-blue-900/60"
              >
                <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Unduh {activeArmadaItem.label}</span>
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label="Pilih properti armada"
            className={`grid gap-1.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-4 lg:grid-cols-6'}`}
          >
            {ARMADA_ITEMS.map((item) => {
              const active = activeCharacter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCharacterChange(item.id)}
                  aria-pressed={active}
                  className={`h-9 min-w-0 truncate rounded-lg px-2.5 text-xs font-medium transition-colors ${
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
          {(activeCharacter === 'roket' || activeCharacter === 'robot') && (
            <div className="border-t border-slate-900/10 pt-2.5 dark:border-white/10">
              <span className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {activeCharacter === 'robot' ? 'Kontrol Robot & Kokpit' : 'Kontrol Pesawat & Kokpit'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onShipBoardingChange('inside')}
                  aria-pressed={shipBoarding === 'inside'}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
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
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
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
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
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
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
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
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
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
            </div>
          )}
        </div>
      );
    }

    if (showSenjataBar) {
      return (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#3f6212] dark:text-lime-400">
              Kelompok Senjata
            </span>
            {activeSenjataItem && (
              <button
                type="button"
                onClick={() => onDownloadCharacterHtml(activeSenjataItem.id as DownloadableHtmlId)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-lime-900/15 bg-lime-50 px-2.5 text-xs font-semibold text-lime-900 transition-colors hover:bg-lime-100 dark:border-lime-400/20 dark:bg-lime-950/50 dark:text-lime-200 dark:hover:bg-lime-900/60"
              >
                <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Unduh {activeSenjataItem.label}</span>
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label="Pilih properti senjata"
            className={`grid gap-1.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-4 lg:grid-cols-6'}`}
          >
            {SENJATA_ITEMS.map((item) => {
              const active = activeCharacter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCharacterChange(item.id)}
                  aria-pressed={active}
                  className={`h-9 min-w-0 truncate rounded-lg px-2.5 text-xs font-medium transition-colors ${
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
        </div>
      );
    }

    if (showTaniBar) {
      return (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#15803d] dark:text-emerald-400">
              Pertanian Padi
            </span>
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-emerald-50 p-1 dark:bg-emerald-950/40">
              {TANI_CATEGORIES.map((cat) => {
                const active = taniCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTaniCategory(cat.id)}
                    aria-pressed={active}
                    className={`h-7 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors ${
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
          <div
            role="group"
            aria-label="Pilih properti pertanian padi"
            className={`grid gap-1.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3 lg:grid-cols-5'}`}
          >
            {filteredTaniItems.map((item) => {
              const active = activeCharacter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCharacterChange(item.id)}
                  aria-pressed={active}
                  className={`h-9 min-w-0 truncate rounded-lg px-2.5 text-xs font-medium transition-colors ${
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
      );
    }

    if (showLokasiBar) {
      return (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#b45309] dark:text-amber-400">
              Sudut Kamera Studio Desa
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onExploreToggle}
                aria-pressed={exploreMode}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  exploreMode
                    ? 'border-[#15803d] bg-[#15803d] text-white shadow-xs'
                    : 'border-emerald-800/20 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400/25 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
                }`}
              >
                <Footprints className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{exploreMode ? 'Stop Jelajah' : 'Mulai Jelajah'}</span>
              </button>
              <button
                type="button"
                onClick={onHouseRoofToggle}
                aria-pressed={houseRoofOpen}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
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
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  reelsFrame
                    ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white shadow-xs dark:border-[#4c9aa8] dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>9:16 Reels</span>
              </button>
            </div>
          </div>
          <div
            role="group"
            aria-label="Pilih sudut kamera studio desa"
            className={`grid gap-1.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-3 lg:grid-cols-5'}`}
          >
            <button
              type="button"
              onClick={() => onCharacterChange('lokasi')}
              aria-pressed={activeCharacter === 'lokasi'}
              className={`h-9 min-w-0 truncate rounded-lg px-2.5 text-xs font-medium transition-colors ${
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
                  title={item.subtitle}
                  className={`h-9 min-w-0 truncate rounded-lg px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#b45309] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    return null;
  };

  const renderExploreSection = (compact: boolean) => (
    <div className="flex flex-col gap-3">
      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
        <div>
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#d96b43]">
            Karakter
          </span>
          <div className={`grid gap-1.5 ${compact ? 'grid-cols-3' : 'grid-cols-3 xl:grid-cols-5'}`}>
            {EXPLORE_ACTORS.map((item) => {
              const active = exploreActor === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onExploreActorChange(item.id)}
                  aria-pressed={active}
                  className={`h-9 min-w-0 truncate rounded-lg px-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#d96b43] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-[#1d4ed8] dark:text-blue-400">
            Naik Kendaraan
          </span>
          <div className={`grid gap-1.5 ${compact ? 'grid-cols-3' : 'grid-cols-3 xl:grid-cols-4'}`}>
            {EXPLORE_VEHICLES.map((item) => {
              const active = exploreVehicle === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onExploreVehicleChange(item.id)}
                  aria-pressed={active}
                  className={`h-9 min-w-0 truncate rounded-lg px-2 text-xs font-medium transition-colors ${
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
        </div>
      </div>

      <div className="border-t border-slate-900/10 pt-2.5 dark:border-white/10">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#3f6212] dark:text-lime-400">
            Pegang Alat &amp; Perlengkapan
          </span>
          <button
            type="button"
            onClick={onExploreCampingPackToggle}
            aria-pressed={exploreCampingPack}
            className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
              exploreCampingPack || exploreProp === 'tas_camping'
                ? 'bg-[#b45309] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
            }`}
          >
            <Backpack className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Tas Camping di Punggung</span>
          </button>
        </div>
        <div
          className={`grid gap-1.5 ${compact ? 'grid-cols-3' : 'grid-cols-4 md:grid-cols-5 lg:grid-cols-6'}`}
        >
          {EXPLORE_PROPS.filter((item) => item.id !== 'tas_camping').map((item) => {
            const active = exploreProp === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onExplorePropChange(item.id)}
                aria-pressed={active}
                className={`h-9 min-w-0 truncate rounded-lg px-2 text-xs font-medium transition-colors ${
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
      </div>
    </div>
  );

  const renderControlSection = (compact: boolean) => (
    <div className="flex flex-col gap-3">
      {!isEnvOnly && (
        <>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Ekspresi Wajah
              </span>
              <button
                type="button"
                onClick={onTalkingToggle}
                aria-pressed={talking}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors ${
                  talking
                    ? 'bg-[#d96b43] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                }`}
              >
                <MessageSquare className="h-3 w-3 shrink-0" strokeWidth={2} />
                <span>{talking ? 'Bicara: Aktif' : 'Bicara'}</span>
              </button>
            </div>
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
                    title={`${item.label} (${item.shortcut})`}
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
            <span className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Aksi &amp; Pose
            </span>
            <div
              role="group"
              aria-label="Aksi dan pose karakter"
              className={`grid gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a] ${
                compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5'
              }`}
            >
              {POSES.map((item) => {
                const active = pose === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onPoseChange(item.id)}
                    aria-pressed={active}
                    className={`h-8 min-w-0 truncate rounded-lg px-2 text-xs font-medium transition-colors ${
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
        </>
      )}

      <div className={compact ? '' : 'lg:hidden'}>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Waktu Langit
          </span>
          <button
            type="button"
            onClick={onAutoCycleToggle}
            aria-pressed={autoCycle}
            className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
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

      {compact && (showLokasiBar || customizableActor) && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-900/10 pt-2.5 dark:border-white/10">
          {customizableActor && (
            <button
              type="button"
              onClick={() => setMobileSheet('customizer')}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]"
            >
              <Palette className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Gaya &amp; Warna</span>
            </button>
          )}
          {showLokasiBar && (
            <>
              <button
                type="button"
                onClick={onHouseRoofToggle}
                aria-pressed={houseRoofOpen}
                className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  houseRoofOpen
                    ? 'bg-[#d96b43] text-white'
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
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  reelsFrame
                    ? 'bg-[#2c6e7a] text-white dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>9:16</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile (< md): slim single-row bottom bar + organized bottom sheets */}
      <div ref={mobileDockRef} className="pointer-events-none fixed inset-x-0 bottom-0 z-20 md:hidden">
        {collapsed ? (
          <div className="flex justify-center pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-expanded={false}
              aria-label="Tampilkan kontrol"
              className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-900/12 bg-white px-4 text-xs font-semibold text-slate-700 shadow-[0_6px_20px_rgba(15,23,42,0.12)] transition-colors hover:text-slate-900 dark:border-white/12 dark:bg-[#1c222c] dark:text-slate-200 dark:hover:text-white"
            >
              <ChevronUp className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Tampilkan Kontrol</span>
            </button>
          </div>
        ) : (
          <>
            {mobileSheet === 'customizer' && customizableActor && (
              <div className="pointer-events-auto mx-2.5 mb-2 flex justify-center">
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
                  onClose={() => setMobileSheet('none')}
                />
              </div>
            )}

            {mobileSheet === 'nav' && (
              <div
                role="region"
                aria-label="Menu karakter dan dunia"
                className="pointer-events-auto mx-2.5 mb-2 max-h-[62dvh] overflow-y-auto rounded-2xl border border-slate-900/10 bg-white p-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.16)] dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_14px_38px_rgba(0,0,0,0.5)]"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Karakter &amp; Dunia
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileSheet('none')}
                    aria-label="Tutup menu"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
                  >
                    <X className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  <div>
                    <span className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Karakter Utama
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {MAIN_CHARACTERS.map((item) => {
                        const active = activeCharacter === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectCharacter(item.id, true)}
                            aria-pressed={active}
                            className={`h-9 min-w-0 truncate rounded-lg px-2 text-xs font-medium transition-colors ${
                              active
                                ? 'bg-[#d96b43] text-white shadow-xs'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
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
                      Kelompok &amp; Lokasi
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {COLLECTION_ITEMS.map((item) => {
                        const active =
                          activeCharacter === item.id ||
                          (item.id === 'seram' && showHorrorBar) ||
                          (item.id === 'armada' && showArmadaBar) ||
                          (item.id === 'senjata' && showSenjataBar) ||
                          (item.id === 'tani' && showTaniBar) ||
                          (item.id === 'lokasi' && showLokasiBar);
                        const activeClass =
                          item.id === 'seram'
                            ? 'bg-[#991b1b] text-white shadow-xs'
                            : item.id === 'armada'
                              ? 'bg-[#1d4ed8] text-white shadow-xs'
                              : item.id === 'senjata'
                                ? 'bg-[#3f6212] text-white shadow-xs'
                                : item.id === 'tani'
                                  ? 'bg-[#15803d] text-white shadow-xs'
                                  : item.id === 'lokasi'
                                    ? 'bg-[#b45309] text-white shadow-xs'
                                    : 'bg-[#d96b43] text-white shadow-xs';
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectCharacter(item.id, false)}
                            aria-pressed={active}
                            className={`h-9 min-w-0 truncate rounded-lg px-2 text-xs font-medium transition-colors ${
                              active
                                ? activeClass
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {showSubBar && (
                    <div className="border-t border-slate-900/10 pt-3 dark:border-white/10">
                      {renderContextSection(true)}
                    </div>
                  )}
                </div>
              </div>
            )}

            {mobileSheet === 'explore' && showLokasiBar && exploreMode && (
              <div
                role="region"
                aria-label="Alat, kendaraan, dan karakter jelajah"
                className="pointer-events-auto mx-2.5 mb-2 max-h-[62dvh] overflow-y-auto rounded-2xl border border-emerald-700/20 bg-white p-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.16)] dark:border-emerald-400/20 dark:bg-[#1c222c] dark:shadow-[0_14px_38px_rgba(0,0,0,0.5)]"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Jelajah Studio Desa
                    </span>
                    <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {exploreSummary}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onExploreToggle}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#15803d] px-2.5 text-[11px] font-semibold text-white"
                    >
                      <span>Stop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileSheet('none')}
                      aria-label="Tutup panel jelajah"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
                    >
                      <X className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                {renderExploreSection(true)}
              </div>
            )}

            {mobileSheet === 'kontrol' && (
              <div
                role="region"
                aria-label="Pengaturan ekspresi, pose, dan waktu"
                className="pointer-events-auto mx-2.5 mb-2 max-h-[62dvh] overflow-y-auto rounded-2xl border border-slate-900/10 bg-white p-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.16)] dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_14px_38px_rgba(0,0,0,0.5)]"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {isEnvOnly ? 'Waktu & Tampilan' : 'Ekspresi, Pose & Waktu'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileSheet('none')}
                    aria-label="Tutup panel kontrol"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
                  >
                    <X className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>

                {renderControlSection(true)}
              </div>
            )}

            <nav
              aria-label="Navigasi karakter dan kontrol"
              className="pointer-events-auto border-t border-slate-900/10 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_-6px_24px_rgba(0,0,0,0.35)]"
            >
              <div className="flex h-14 items-center gap-1.5 px-2.5">
                {/* Active Character / World menu trigger */}
                <button
                  type="button"
                  onClick={() => toggleMobileSheet('nav')}
                  aria-expanded={mobileSheet === 'nav'}
                  aria-label="Pilih karakter atau dunia"
                  className={`inline-flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border px-2.5 text-left text-xs font-semibold transition-colors ${
                    mobileSheet === 'nav'
                      ? 'border-slate-900/20 bg-slate-900 text-white dark:border-white/20 dark:bg-white dark:text-slate-900'
                      : 'border-slate-900/10 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${activeViewMeta.badgeClass}`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{activeViewMeta.label}</span>
                  <ChevronUp
                    className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${
                      mobileSheet === 'nav' ? 'rotate-180' : ''
                    }`}
                    strokeWidth={2}
                  />
                </button>

                {/* Context-aware primary action */}
                {showLokasiBar && exploreMode ? (
                  <button
                    type="button"
                    onClick={() => toggleMobileSheet('explore')}
                    aria-expanded={mobileSheet === 'explore'}
                    aria-label="Pilih karakter, kendaraan, dan alat jelajah"
                    className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                      mobileSheet === 'explore'
                        ? 'border-[#15803d] bg-[#15803d] text-white'
                        : 'border-emerald-800/20 bg-emerald-50 text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/60 dark:text-emerald-200'
                    }`}
                  >
                    <Wrench className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>Alat</span>
                  </button>
                ) : showLokasiBar ? (
                  <button
                    type="button"
                    onClick={onExploreToggle}
                    aria-pressed={exploreMode}
                    aria-label="Mulai mode jelajah"
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-emerald-800/20 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-400/25 dark:bg-emerald-950/60 dark:text-emerald-200"
                  >
                    <Footprints className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>Jelajah</span>
                  </button>
                ) : (
                  <>
                    {customizableActor && (
                      <button
                        type="button"
                        onClick={() => toggleMobileSheet('customizer')}
                        aria-pressed={mobileSheet === 'customizer'}
                        aria-label="Kustomisasi gaya karakter"
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                          mobileSheet === 'customizer'
                            ? 'border-[#d96b43] bg-[#d96b43] text-white'
                            : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200'
                        }`}
                      >
                        <Palette className="h-4 w-4" strokeWidth={2} />
                      </button>
                    )}
                    {!isEnvOnly && (
                      <button
                        type="button"
                        onClick={onTalkingToggle}
                        aria-pressed={talking}
                        aria-label={talking ? 'Matikan bicara' : 'Aktifkan bicara'}
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                          talking
                            ? 'border-[#d96b43] bg-[#d96b43] text-white'
                            : 'border-slate-900/10 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200'
                        }`}
                      >
                        <MessageSquare className="h-4 w-4" strokeWidth={2} />
                      </button>
                    )}
                  </>
                )}

                {/* Control panel trigger */}
                <button
                  type="button"
                  onClick={() => toggleMobileSheet('kontrol')}
                  aria-expanded={mobileSheet === 'kontrol'}
                  aria-label="Kontrol ekspresi, pose, dan waktu"
                  className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                    mobileSheet === 'kontrol'
                      ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white dark:border-[#4c9aa8] dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                      : 'border-slate-900/10 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span className="hidden min-[380px]:inline">Kontrol</span>
                </button>

                {/* Minimize dock */}
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-expanded={true}
                  aria-label="Sembunyikan dock"
                  className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </nav>
          </>
        )}
      </div>

      {/* Desktop / Tablet (>= md): slim single-row floating dock + organized grid popovers */}
      <div
        ref={desktopDockRef}
        className="pointer-events-none fixed inset-x-0 bottom-3 z-20 hidden flex-col items-center gap-2 px-4 md:flex"
      >
        {!collapsed && desktopPopover === 'sub' && showSubBar && (
          <div
            role="region"
            aria-label={`Opsi ${activeViewMeta.group}`}
            className="pointer-events-auto max-h-[54vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-900/10 bg-white p-3.5 shadow-[0_12px_34px_rgba(15,23,42,0.14)] dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_14px_40px_rgba(0,0,0,0.48)]"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold ${activeViewMeta.textClass}`}>
                {activeViewMeta.group} · {activeViewMeta.label}
              </span>
              <button
                type="button"
                onClick={() => setDesktopPopover('none')}
                aria-label="Tutup panel"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            {renderContextSection(false)}
          </div>
        )}

        {!collapsed && desktopPopover === 'explore' && showLokasiBar && exploreMode && (
          <div
            role="region"
            aria-label="Pengaturan mode jelajah karakter, kendaraan, dan alat"
            className="pointer-events-auto max-h-[56vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-emerald-700/20 bg-white p-3.5 shadow-[0_12px_34px_rgba(15,23,42,0.14)] dark:border-emerald-400/20 dark:bg-[#1c222c] dark:shadow-[0_14px_40px_rgba(0,0,0,0.48)]"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-xs font-semibold text-[#15803d] dark:text-emerald-400">
                  Pengaturan Jelajah
                </span>
                <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {exploreSummary}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDesktopPopover('none')}
                aria-label="Tutup pengaturan jelajah"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            {renderExploreSection(false)}
          </div>
        )}

        {!collapsed && desktopPopover === 'kontrol' && (
          <div
            role="region"
            aria-label="Pengaturan ekspresi, pose, dan waktu"
            className="pointer-events-auto max-h-[54vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-900/10 bg-white p-3.5 shadow-[0_12px_34px_rgba(15,23,42,0.14)] dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_14px_40px_rgba(0,0,0,0.48)]"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {isEnvOnly ? 'Waktu Langit' : 'Ekspresi & Pose'}
              </span>
              <button
                type="button"
                onClick={() => setDesktopPopover('none')}
                aria-label="Tutup panel kontrol"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            {renderControlSection(false)}
          </div>
        )}

        {!collapsed && desktopPopover === 'customizer' && customizableActor && (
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
            onClose={() => setDesktopPopover('none')}
          />
        )}

        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={false}
            aria-label="Tampilkan kontrol"
            className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-900/12 bg-white px-4 text-xs font-semibold text-slate-700 shadow-[0_6px_20px_rgba(15,23,42,0.1)] transition-colors hover:text-slate-900 dark:border-white/12 dark:bg-[#1c222c] dark:text-slate-200 dark:hover:text-white"
          >
            <ChevronUp className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Tampilkan Kontrol</span>
          </button>
        ) : (
          <div
            role="region"
            aria-label="Kontrol utama studio"
            className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-2xl border border-slate-900/10 bg-white px-2 py-1.5 shadow-[0_10px_30px_rgba(15,23,42,0.1)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_12px_36px_rgba(0,0,0,0.44)]"
          >
            {/* Contextual group/view selector */}
            {showSubBar && (
              <>
                <button
                  type="button"
                  onClick={() => toggleDesktopPopover('sub')}
                  aria-expanded={desktopPopover === 'sub'}
                  title={`Buka daftar ${activeViewMeta.group}`}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors ${
                    desktopPopover === 'sub'
                      ? activeViewMeta.activeBtnClass
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span className="max-w-[11rem] truncate">{activeViewMeta.label}</span>
                  <ChevronUp
                    className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${
                      desktopPopover === 'sub' ? 'rotate-180' : ''
                    }`}
                    strokeWidth={2}
                  />
                </button>
                <div className="h-5 w-px shrink-0 bg-slate-200 dark:bg-white/10" aria-hidden="true" />
              </>
            )}

            {/* Lokasi & Explore quick controls */}
            {showLokasiBar && (
              <>
                <button
                  type="button"
                  onClick={onExploreToggle}
                  aria-pressed={exploreMode}
                  title={exploreMode ? 'Keluar dari mode jelajah' : 'Jalan-jalan bebas di Studio Desa'}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    exploreMode
                      ? 'border-[#15803d] bg-[#15803d] text-white shadow-xs'
                      : 'border-emerald-800/20 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400/25 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
                  }`}
                >
                  <Footprints className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>{exploreMode ? 'Stop Jelajah' : 'Jelajah'}</span>
                </button>

                {exploreMode && (
                  <button
                    type="button"
                    onClick={() => toggleDesktopPopover('explore')}
                    aria-expanded={desktopPopover === 'explore'}
                    title="Pilih karakter, kendaraan, dan alat jelajah"
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors ${
                      desktopPopover === 'explore'
                        ? 'bg-[#3f6212] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                    }`}
                  >
                    <Wrench className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span className="max-w-[12rem] truncate">{exploreSummary}</span>
                    <ChevronUp
                      className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${
                        desktopPopover === 'explore' ? 'rotate-180' : ''
                      }`}
                      strokeWidth={2}
                    />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onHouseRoofToggle}
                  aria-pressed={houseRoofOpen}
                  title={houseRoofOpen ? 'Tutup kembali atap rumah' : 'Buka atap rumah'}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                    houseRoofOpen
                      ? 'bg-[#d96b43] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>{houseRoofOpen ? 'Tutup Atap' : 'Atap'}</span>
                </button>

                <button
                  type="button"
                  onClick={onReelsFrameToggle}
                  aria-pressed={reelsFrame}
                  title="Tampilkan bingkai vertikal 9:16"
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                    reelsFrame
                      ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>9:16</span>
                </button>

                <div className="hidden h-5 w-px shrink-0 bg-slate-200 lg:block dark:bg-white/10" aria-hidden="true" />
              </>
            )}

            {/* Quick expression/pose controls when viewing characters/props */}
            {!isEnvOnly && (
              <>
                <div
                  role="group"
                  aria-label="Ekspresi wajah"
                  className="hidden shrink-0 items-center gap-0.5 rounded-xl bg-slate-100 p-1 xl:flex dark:bg-[#262e3a]"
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
                        className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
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

                <button
                  type="button"
                  onClick={() => toggleDesktopPopover('kontrol')}
                  aria-expanded={desktopPopover === 'kontrol'}
                  title="Pilih ekspresi wajah dan semua pose"
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors ${
                    desktopPopover === 'kontrol'
                      ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-100 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span className="xl:hidden">
                    {activeExprLabel} · {activePoseLabel}
                  </span>
                  <span className="hidden xl:inline">Pose: {activePoseLabel}</span>
                  <ChevronUp
                    className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${
                      desktopPopover === 'kontrol' ? 'rotate-180' : ''
                    }`}
                    strokeWidth={2}
                  />
                </button>

                <button
                  type="button"
                  onClick={onTalkingToggle}
                  aria-pressed={talking}
                  title={talking ? 'Matikan bicara' : 'Aktifkan bicara'}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                    talking
                      ? 'bg-[#d96b43] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>Bicara</span>
                </button>
              </>
            )}

            {customizableActor && (
              <button
                type="button"
                onClick={() => toggleDesktopPopover('customizer')}
                aria-pressed={desktopPopover === 'customizer'}
                title="Kustomisasi warna, kulit bersama, dan aksesori"
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                  desktopPopover === 'customizer'
                    ? 'bg-[#d96b43] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                }`}
              >
                <Palette className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Gaya</span>
              </button>
            )}

            {/* Compact Waktu trigger on md tablets; inline segment on lg+ */}
            {isEnvOnly && (
              <button
                type="button"
                onClick={() => toggleDesktopPopover('kontrol')}
                aria-expanded={desktopPopover === 'kontrol'}
                title="Pilih waktu langit"
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-semibold transition-colors lg:hidden ${
                  desktopPopover === 'kontrol'
                    ? 'bg-[#d96b43] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
                }`}
              >
                <Sun className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Waktu</span>
              </button>
            )}

            {!isEnvOnly && (
              <div className="hidden h-5 w-px shrink-0 bg-slate-200 lg:block dark:bg-white/10" aria-hidden="true" />
            )}

            <div
              role="group"
              aria-label="Siklus waktu langit"
              className="hidden shrink-0 items-center gap-0.5 rounded-xl bg-slate-100 p-1 lg:flex dark:bg-[#262e3a]"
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
                    className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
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
                title="Siklus waktu otomatis"
                className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors ${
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
              className="inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
            >
              <ChevronDown className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
