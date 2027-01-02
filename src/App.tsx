import { useEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { ExploreHud } from './components/ExploreHud';
import { TopNav } from './components/TopNav';
import { createCharacterScene } from './scene/characterScene';
import { downloadCharacterHtml } from './scene/export/standaloneHtml';
import { formatGlbBytes } from './utils/exportGlb';
import {
  EXPLORE_ACTORS,
  LOKASI_ITEMS,
  isLokasiView,
  isTaniView,
  type CharacterController,
  type CharacterId,
  type DownloadableHtmlId,
  type ExploreActorId,
  type ExploreDoorPrompt,
  type ExploreFishingStatus,
  type ExploreLadderStatus,
  type ExplorePropId,
  type ExploreStance,
  type ExploreStuntId,
  type ExploreVehicleId,
  type ExploreVehiclePrompt,
  type Expression,
  type Pose,
  type ShipBoardingState,
  type ShipCameraMode,
  type ThemeMode,
  type TimeOfDay,
} from './scene/types';
import {
  createEmptySnapshot,
  type CustomizerColorCategory,
  type CustomizerSnapshot,
  type OptionalAssetMeta,
  type OptionalAssetSlot,
} from './scene/characters/shared/characterCustomizer';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<CharacterController | null>(null);

  const [activeCharacter, setActiveCharacter] = useState<CharacterId>('bayu');
  const [expression, setExpression] = useState<Expression>('normal');
  const [pose, setPose] = useState<Pose>('idle');
  const [talking, setTalking] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('malam');
  const [autoCycle, setAutoCycle] = useState(false);
  const [shipBoarding, setShipBoarding] = useState<ShipBoardingState>('hidden');
  const [shipCameraMode, setShipCameraMode] = useState<ShipCameraMode>('exterior');
  const [robotCombatMode, setRobotCombatMode] = useState(false);
  const [robotShieldActive, setRobotShieldActive] = useState(false);
  const [houseRoofOpen, setHouseRoofOpen] = useState(false);
  const [reelsFrame, setReelsFrame] = useState(false);
  const [exploreMode, setExploreMode] = useState(false);
  const [exploreActor, setExploreActor] = useState<ExploreActorId>('bayu');
  const [exploreVehicle, setExploreVehicle] = useState<ExploreVehicleId>('foot');
  const [exploreProp, setExploreProp] = useState<ExplorePropId>('none');
  const [exploreStance, setExploreStance] = useState<ExploreStance>('stand');
  const [exploreSprint, setExploreSprint] = useState(false);
  const [exploreBackpedal, setExploreBackpedal] = useState(false);
  const [exploreToolPressed, setExploreToolPressed] = useState(false);
  const [exploreMachineWorking, setExploreMachineWorking] = useState(false);
  const [exploreCampingPack, setExploreCampingPack] = useState(false);
  const [exploreStunt, setExploreStunt] = useState<ExploreStuntId>('none');
  const [fishingStatus, setFishingStatus] = useState<ExploreFishingStatus | null>(null);
  const [ladderStatus, setLadderStatus] = useState<ExploreLadderStatus | null>(null);
  const [doorPrompt, setDoorPrompt] = useState<ExploreDoorPrompt | null>(null);
  const [vehiclePrompt, setVehiclePrompt] = useState<ExploreVehiclePrompt | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [cleanMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('clean') === '1';
  });
  const [forceFullQuality] = useState(() => {
    if (typeof window === 'undefined') return false;
    const q = new URLSearchParams(window.location.search);
    return q.get('hq') === '1' || q.get('clean') === '1';
  });
  const [lightPreview, setLightPreview] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const q = new URLSearchParams(window.location.search);
    if (q.get('hq') === '1' || q.get('clean') === '1') return false;
    try {
      const saved = window.localStorage.getItem('karakter3d.lightPreview');
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch {
      // Ignore storage access errors in restricted iframes
    }
    return Boolean(
      window.matchMedia?.('(pointer: coarse)').matches ||
        window.matchMedia?.('(max-width: 767px)').matches ||
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent),
    );
  });
  const [previewFps, setPreviewFps] = useState<number>(30);
  const [contextLost, setContextLost] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [exportingGlb, setExportingGlb] = useState(false);
  const [customizerSnapshot, setCustomizerSnapshot] = useState<CustomizerSnapshot>(createEmptySnapshot);
  const [availableOptionalAssets, setAvailableOptionalAssets] = useState<OptionalAssetMeta[]>([]);

  const exploreModeRef = useRef(false);
  const exploreVehicleRef = useRef<ExploreVehicleId>('foot');
  const exploreSprintRef = useRef(false);
  const exploreBackpedalRef = useRef(false);
  const keysRef = useRef<Set<string>>(new Set());
  const dpadRef = useRef<{ x: number; z: number; v: number }>({ x: 0, z: 0, v: 0 });

  useEffect(() => {
    exploreModeRef.current = exploreMode;
  }, [exploreMode]);

  useEffect(() => {
    exploreVehicleRef.current = exploreVehicle;
  }, [exploreVehicle]);

  useEffect(() => {
    exploreSprintRef.current = exploreSprint;
  }, [exploreSprint]);

  useEffect(() => {
    exploreBackpedalRef.current = exploreBackpedal;
  }, [exploreBackpedal]);

  const flushExploreInput = () => {
    const k = keysRef.current;
    let x = dpadRef.current.x;
    let z = dpadRef.current.z;
    let v = dpadRef.current.v;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) z -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) z += 1;
    if (k.has('Space')) v += 1;
    if (k.has('KeyC')) v -= 1;
    const sprint = exploreSprintRef.current || k.has('ShiftLeft') || k.has('ShiftRight');
    controllerRef.current?.setExploreMoveInput?.(
      Math.max(-1, Math.min(1, x)),
      Math.max(-1, Math.min(1, z)),
      Math.max(-1, Math.min(1, v)),
      sprint,
      exploreBackpedalRef.current,
    );
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    controllerRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const controller = createCharacterScene({
      container: el,
      initialTheme: 'dark',
      initialTimeOfDay: 'malam',
      initialCharacter: 'bayu',
      initialLightPreview: lightPreview,
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });
    controllerRef.current = controller;
    controller.onFpsUpdate?.((fps) => setPreviewFps(fps));
    controller.onExploreDoorPrompt?.((prompt) => setDoorPrompt(prompt));
    controller.onExploreVehiclePrompt?.((prompt) => setVehiclePrompt(prompt));
    controller.onExploreFishingStatus?.((status) => setFishingStatus(status));
    controller.onExploreLadderStatus?.((status) => setLadderStatus(status));
    controller.onExploreStuntChange?.((stunt) => setExploreStunt(stunt));
    controller.onExploreVehicleChange?.((vid) => {
      setExploreVehicle(vid);
      setExploreMachineWorking(false);
      setExploreToolPressed(false);
      setExploreStunt('none');
      controller.setExploreMachineWorking?.(false);
      controller.setExploreToolPressed?.(false);
      if (vid !== 'foot') {
        setExploreStance('stand');
        setExploreBackpedal(false);
      }
    });
    if (controller.getCustomizerSnapshot) {
      setCustomizerSnapshot(controller.getCustomizerSnapshot());
    }
    if (controller.getAvailableOptionalAssets) {
      setAvailableOptionalAssets(controller.getAvailableOptionalAssets('bayu'));
    }

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const isMoveCode = (code: string) =>
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      const inExplore = exploreModeRef.current;
      const veh = exploreVehicleRef.current;
      const isFlying = veh === 'roket' || veh === 'ufo' || veh === 'drone';

      if (inExplore && (isMoveCode(e.code) || (isFlying && (e.code === 'Space' || e.code === 'KeyC')))) {
        e.preventDefault();
        keysRef.current.add(e.code);
        flushExploreInput();
        return;
      }

      if (inExplore && veh === 'foot' && e.code === 'KeyG' && !e.repeat) {
        e.preventDefault();
        setExploreToolPressed(true);
        controllerRef.current?.setExploreToolPressed?.(true);
        return;
      }

      if (
        inExplore &&
        (veh === 'traktor' || veh === 'transplanter' || veh === 'harvester' || veh === 'drone') &&
        e.code === 'KeyG' &&
        !e.repeat
      ) {
        e.preventDefault();
        setExploreMachineWorking((prev) => {
          const next = !prev;
          controllerRef.current?.setExploreMachineWorking?.(next);
          return next;
        });
        return;
      }

      if (inExplore && veh === 'foot' && e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setExploreStance('stand');
        controllerRef.current?.triggerExploreJump?.();
        return;
      }

      if (inExplore && veh === 'foot' && e.code === 'KeyV' && !e.repeat) {
        e.preventDefault();
        setExploreStance((prev) => {
          if (prev === 'prone') {
            controllerRef.current?.setExploreStance?.('stand');
            return 'stand';
          }
          return prev;
        });
        controllerRef.current?.triggerExplorePickup?.();
        return;
      }

      if (inExplore && veh === 'foot' && e.code === 'KeyV' && !e.repeat) {
        e.preventDefault();
        setExploreStance((prev) => {
          if (prev === 'prone') {
            controllerRef.current?.setExploreStance?.('stand');
            return 'stand';
          }
          return prev;
        });
        controllerRef.current?.triggerExplorePickup?.();
        return;
      }

      if (inExplore && veh === 'foot' && e.code === 'KeyC' && !e.repeat) {
        e.preventDefault();
        setExploreStance((prev) => {
          const next: ExploreStance = prev === 'crouch' ? 'stand' : 'crouch';
          controllerRef.current?.setExploreStance?.(next);
          return next;
        });
        return;
      }

      if (inExplore && veh === 'foot' && e.code === 'KeyZ' && !e.repeat) {
        e.preventDefault();
        setExploreStance((prev) => {
          const next: ExploreStance = prev === 'prone' ? 'stand' : 'prone';
          controllerRef.current?.setExploreStance?.(next);
          return next;
        });
        return;
      }

      if (inExplore && e.code === 'KeyF' && !e.repeat) {
        e.preventDefault();
        if (veh !== 'foot') {
          controllerRef.current?.dismountExploreVehicle?.();
        } else {
          controllerRef.current?.mountNearestExploreVehicle?.();
        }
        return;
      }

      if (inExplore && e.code === 'KeyE' && !e.repeat) {
        e.preventDefault();
        controllerRef.current?.toggleNearestDoor?.();
        return;
      }

      if (key === 'h') {
        setCollapsed((prev) => !prev);
      } else if (key === 'r') {
        controllerRef.current?.resetCamera();
      } else if (key === ' ') {
        e.preventDefault();
        setTalking((prev) => {
          const next = !prev;
          controllerRef.current?.setTalking(next);
          return next;
        });
      } else if (key === '1') {
        setExpression('normal');
        controllerRef.current?.setExpression('normal');
      } else if (key === '2') {
        setExpression('happy');
        controllerRef.current?.setExpression('happy');
      } else if (key === '3') {
        setExpression('angry');
        controllerRef.current?.setExpression('angry');
      } else if (key === '4') {
        setExpression('surprised');
        controllerRef.current?.setExpression('surprised');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyG' && exploreModeRef.current && exploreVehicleRef.current === 'foot') {
        setExploreToolPressed(false);
        controllerRef.current?.setExploreToolPressed?.(false);
      }
      if (keysRef.current.delete(e.code)) {
        flushExploreInput();
      }
    };

    const onBlur = () => {
      keysRef.current.clear();
      dpadRef.current = { x: 0, z: 0, v: 0 };
      exploreBackpedalRef.current = false;
      setExploreBackpedal(false);
      setExploreToolPressed(false);
      controllerRef.current?.setExploreToolPressed?.(false);
      flushExploreInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const handleCharacterChange = (id: CharacterId) => {
    setActiveCharacter(id);
    if (!isLokasiView(id) && exploreMode) {
      setExploreMode(false);
      setDoorPrompt(null);
      setVehiclePrompt(null);
      setExploreStance('stand');
      setExploreSprint(false);
      setExploreBackpedal(false);
      setExploreToolPressed(false);
      setExploreMachineWorking(false);
      setExploreStunt('none');
      setFishingStatus(null);
      setLadderStatus(null);
      keysRef.current.clear();
      dpadRef.current = { x: 0, z: 0, v: 0 };
      controllerRef.current?.setExploreMoveInput?.(0, 0, 0, false, false);
    }
    if (id !== activeCharacter) {
      setShipBoarding('hidden');
      setShipCameraMode('exterior');
      if (id !== 'robot') {
        setRobotCombatMode(false);
        setRobotShieldActive(false);
      }
    }
    controllerRef.current?.setActiveCharacter(id);
    if (id === 'lokasi') {
      setTimeOfDay('siang');
      setAutoCycle(false);
      controllerRef.current?.setTimeOfDay('siang');
      setHouseRoofOpen(false);
      controllerRef.current?.setHouseRoofOpen?.(false);
    } else if (isTaniView(id)) {
      setTimeOfDay('siang');
      setAutoCycle(false);
      controllerRef.current?.setTimeOfDay('siang');
    } else {
      const locMeta = LOKASI_ITEMS.find((item) => item.id === id);
      if (locMeta) {
        setTimeOfDay(locMeta.defaultTime);
        setAutoCycle(false);
        controllerRef.current?.setTimeOfDay(locMeta.defaultTime);
        const isInteriorRoom =
          id === 'ruang_tamu' || id === 'ruang_makan' || id === 'kamar_tidur' || id === 'toilet';
        setHouseRoofOpen(isInteriorRoom);
        controllerRef.current?.setHouseRoofOpen?.(isInteriorRoom);
      }
    }
    const actorMeta = EXPLORE_ACTORS.find((a) => a.id === id);
    if (actorMeta && controllerRef.current?.getAvailableOptionalAssets) {
      setAvailableOptionalAssets(controllerRef.current.getAvailableOptionalAssets(actorMeta.id));
    } else {
      setAvailableOptionalAssets([]);
    }
  };

  const handleShipBoardingChange = (next: ShipBoardingState) => {
    setShipBoarding(next);
    controllerRef.current?.setShipBoarding?.(next);
  };

  const handleShipCameraModeChange = (next: ShipCameraMode) => {
    setShipCameraMode(next);
    controllerRef.current?.setShipCameraMode?.(next);
  };

  const handleRobotCombatToggle = () => {
    setRobotCombatMode((prev) => {
      const next = !prev;
      controllerRef.current?.setRobotCombatMode?.(next);
      return next;
    });
  };

  const handleRobotShieldToggle = () => {
    setRobotShieldActive((prev) => {
      const next = !prev;
      controllerRef.current?.setRobotShieldActive?.(next);
      return next;
    });
  };

  const handleExpression = (expr: Expression) => {
    setExpression(expr);
    controllerRef.current?.setExpression(expr);
  };

  const handlePose = (nextPose: Pose) => {
    setPose(nextPose);
    controllerRef.current?.setPose(nextPose);
  };

  const handleTalkingToggle = () => {
    setTalking((prev) => {
      const next = !prev;
      controllerRef.current?.setTalking(next);
      return next;
    });
  };

  const handleThemeToggle = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleResetCamera = () => {
    controllerRef.current?.resetCamera();
  };

  const handleLightPreviewToggle = () => {
    if (forceFullQuality) return;
    setLightPreview((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('karakter3d.lightPreview', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      controllerRef.current?.setLightPreviewMode?.(next);
      return next;
    });
  };

  const handleTimeOfDayChange = (time: TimeOfDay) => {
    setTimeOfDay(time);
    setAutoCycle(false);
    controllerRef.current?.setTimeOfDay(time);
  };

  const handleAutoCycleToggle = () => {
    setAutoCycle((prev) => {
      const next = !prev;
      controllerRef.current?.setAutoCycle(next);
      return next;
    });
  };

  const handleDownloadCharacterHtml = (target: DownloadableHtmlId) => {
    const filename = downloadCharacterHtml(target);
    setDownloadNotice(`File ${filename} siap dipakai.`);
    window.setTimeout(() => setDownloadNotice(null), 2800);
  };

  const handleExportGlb = async (target: 'active' | 'lokasi') => {
    const ctrl = controllerRef.current;
    if (!ctrl?.exportGlb || exportingGlb) return;
    setExportingGlb(true);
    setDownloadNotice(
      target === 'lokasi'
        ? 'Menyiapkan ekspor lokasi .glb...'
        : 'Menyiapkan ekspor aset .glb...',
    );
    try {
      const result = await ctrl.exportGlb(target);
      const skipNote =
        result.instancedSkipped > 0
          ? ` (${result.instancedSkipped} instanced dilewati)`
          : '';
      setDownloadNotice(
        `Ekspor ${result.filename} (${formatGlbBytes(result.byteLength)}) selesai${skipNote}.`,
      );
      window.setTimeout(() => setDownloadNotice(null), 4200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengekspor .glb.';
      console.error('[exportGlb]', err);
      setDownloadNotice(msg);
      window.setTimeout(() => setDownloadNotice(null), 4500);
    } finally {
      setExportingGlb(false);
    }
  };

  const handleExploreToggle = () => {
    setExploreMode((prev) => {
      const next = !prev;
      if (next && !isLokasiView(activeCharacter)) {
        setActiveCharacter('lokasi');
      }
      if (!next) {
        setDoorPrompt(null);
        setVehiclePrompt(null);
        setExploreStance('stand');
        setExploreSprint(false);
        setExploreBackpedal(false);
        setExploreToolPressed(false);
        setExploreMachineWorking(false);
        setExploreStunt('none');
        setFishingStatus(null);
        setLadderStatus(null);
        keysRef.current.clear();
        dpadRef.current = { x: 0, z: 0, v: 0 };
        controllerRef.current?.setExploreMoveInput?.(0, 0, 0, false, false);
      }
      controllerRef.current?.setExploreMode?.(next, exploreActor);
      return next;
    });
  };

  const handleExploreActorChange = (actor: ExploreActorId) => {
    setExploreActor(actor);
    if (exploreMode) {
      controllerRef.current?.setExploreMode?.(true, actor);
    }
  };

  const handleExploreVehicleChange = (vehicle: ExploreVehicleId) => {
    setExploreVehicle(vehicle);
    setExploreMachineWorking(false);
    setExploreToolPressed(false);
    if (vehicle !== 'foot') {
      setExploreStance('stand');
      setExploreBackpedal(false);
    }
    controllerRef.current?.setExploreVehicle?.(vehicle);
  };

  const handleExplorePropChange = (prop: ExplorePropId) => {
    setExploreProp(prop);
    setExploreToolPressed(false);
    controllerRef.current?.setExploreProp?.(prop);
  };

  const handleToggleCampingPack = () => {
    setExploreCampingPack((prev) => {
      const next = !prev;
      controllerRef.current?.setExploreCampingPack?.(next);
      return next;
    });
  };

  const handleToolPressedChange = (pressed: boolean) => {
    setExploreToolPressed(pressed);
    controllerRef.current?.setExploreToolPressed?.(pressed);
  };

  const handleToggleMachineWork = () => {
    setExploreMachineWorking((prev) => {
      const next = !prev;
      controllerRef.current?.setExploreMachineWorking?.(next);
      return next;
    });
  };

  const handleAnalogChange = (x: number, z: number) => {
    dpadRef.current.x = x;
    dpadRef.current.z = z;
    flushExploreInput();
  };

  const handleVerticalChange = (v: number) => {
    dpadRef.current.v = v;
    flushExploreInput();
  };

  const handleExploreJump = () => {
    setExploreStance('stand');
    controllerRef.current?.triggerExploreJump?.();
  };

  const handleExplorePickup = () => {
    setExploreStance((prev) => {
      if (prev === 'prone') {
        controllerRef.current?.setExploreStance?.('stand');
        return 'stand';
      }
      return prev;
    });
    controllerRef.current?.triggerExplorePickup?.();
  };

  const handleToggleStance = (target: Exclude<ExploreStance, 'stand'>) => {
    setExploreStance((prev) => {
      const next: ExploreStance = prev === target ? 'stand' : target;
      controllerRef.current?.setExploreStance?.(next);
      if (next !== 'stand') {
        exploreSprintRef.current = false;
        setExploreSprint(false);
        if (next === 'prone') {
          exploreBackpedalRef.current = false;
          setExploreBackpedal(false);
        }
        flushExploreInput();
      }
      return next;
    });
  };

  const handleToggleSprint = () => {
    setExploreSprint((prev) => {
      const next = !prev;
      exploreSprintRef.current = next;
      if (next) {
        setExploreStance('stand');
        controllerRef.current?.setExploreStance?.('stand');
      }
      flushExploreInput();
      return next;
    });
  };

  const handleBackpedalChange = (active: boolean) => {
    exploreBackpedalRef.current = active;
    setExploreBackpedal(active);
    if (active) {
      setExploreStance((prev) => {
        if (prev === 'prone') {
          controllerRef.current?.setExploreStance?.('stand');
          return 'stand';
        }
        return prev;
      });
    }
    flushExploreInput();
  };

  const exploreActorLabel = EXPLORE_ACTORS.find((a) => a.id === exploreActor)?.label ?? 'Bayu';
  const titleText = exploreMode
    ? `Jelajah Studio — ${exploreActorLabel}`
    : activeCharacter === 'bayu'
      ? 'Bayu'
      : activeCharacter === 'risma'
        ? 'Risma'
        : activeCharacter === 'zezen'
          ? 'Zezen'
          : activeCharacter === 'dekdun'
            ? 'Dek Dun'
            : activeCharacter === 'omyek'
              ? 'Om Yek'
              : activeCharacter === 'budi'
                ? 'Ustad Budi'
                : activeCharacter === 'nekdin'
                  ? 'Nek Din'
                  : activeCharacter === 'cekdan'
                    ? 'Cek Dan'
                    : activeCharacter === 'walimah'
                      ? 'Wa Limah'
                      : activeCharacter === 'seram'
                  ? 'Kelompok Seram'
                  : activeCharacter === 'pocong'
                    ? 'Pocong'
                    : activeCharacter === 'kuntilanak'
                      ? 'Kuntilanak'
                      : activeCharacter === 'zombie'
                        ? 'Zombie'
                        : activeCharacter === 'suster'
                          ? 'Suster Ngesot'
                          : activeCharacter === 'alien'
                            ? 'Alien'
                            : activeCharacter === 'anjing'
                              ? 'Anjing Gila'
                              : activeCharacter === 'kingkong'
                                ? 'Kingkong Gila'
                                : activeCharacter === 'tuyul'
                                  ? 'Tuyul'
                                  : activeCharacter === 'maop'
                                    ? 'Maop'
                                    : activeCharacter === 'armada'
                                  ? 'Armada Antariksa & Robot'
                                  : activeCharacter === 'ufo'
                                    ? 'UFO'
                                    : activeCharacter === 'roket'
                                      ? 'Pesawat Angkasa ERBEA'
                                      : activeCharacter === 'astronot'
                                        ? 'Baju Astronot ERBEA'
                                        : activeCharacter === 'robot'
                                          ? 'Robot Tempur ERBEA'
                                          : activeCharacter === 'senjata'
                                            ? 'Koleksi Senjata'
                                            : activeCharacter === 'pistol'
                                              ? 'Pistol Taktis'
                                              : activeCharacter === 'ak47'
                                                ? 'AK-47'
                                                : activeCharacter === 'sniper'
                                                  ? 'Sniper'
                                                  : activeCharacter === 'm14'
                                                    ? 'M14'
                                                    : activeCharacter === 'pisau'
                                                      ? 'Pisau Army'
                                                      : activeCharacter === 'tombak'
                                                        ? 'Pedang Tombak'
                                                        : activeCharacter === 'plasma'
                                                          ? 'Senjata Plasma'
                                                          : activeCharacter === 'scoopy'
                                                            ? 'Motor Scoopy'
                                                            : activeCharacter === 'tani'
                                                              ? 'Upgrade Berantai Pertanian Padi'
                                                              : activeCharacter === 'cangkul'
                                                                ? 'Cangkul Kayu & Besi'
                                                                : activeCharacter === 'sabit'
                                                                  ? 'Sabit Panen Padi'
                                                                  : activeCharacter === 'semprot'
                                                                    ? 'Tangki Semprot Manual'
                                                                    : activeCharacter === 'thresher'
                                                                      ? 'Perontok Padi Pedal'
                                                                      : activeCharacter === 'caping'
                                                                        ? 'Caping Anyaman Bambu'
                                                                        : activeCharacter === 'traktor'
                                                                          ? 'Traktor Tangan Modern'
                                                                          : activeCharacter === 'transplanter'
                                                                            ? 'Rice Transplanter'
                                                                            : activeCharacter === 'drone'
                                                                              ? 'Drone Pertanian'
                                                                              : activeCharacter === 'controller'
                                                                                ? 'Smart Controller Drone'
                                                                                : activeCharacter === 'harvester'
                                                                                  ? 'Combine Harvester'
                                                                                  : activeCharacter === 'iot'
                                                                                    ? 'Sensor IoT Pertanian'
                                                                                    : activeCharacter === 'tablet'
                                                                                      ? 'Tablet Analitik Padi'
                                                                                      : activeCharacter === 'saung'
                                                                                        ? 'Saung Sawah'
                                                                                        : activeCharacter === 'kopi'
                                                                                          ? 'Kopi Hitam Panas'
                                                                                          : activeCharacter === 'sawah_lumpur'
                                                                                            ? 'Petak Sawah Berlumpur'
                                                                                            : activeCharacter === 'sawah_hijau'
                                                                                              ? 'Sawah Padi Hijau'
                                                                                              : activeCharacter === 'sawah_kuning'
                                                                                                ? 'Sawah Padi Menguning'
                                                                                                : activeCharacter === 'karung'
                                                                                                  ? 'Karung Gabah Penuh'
                                                                                                  : activeCharacter === 'meja_makan'
                                                                                                    ? 'Meja Makan Ending Set'
                                                                                                    : activeCharacter === 'nasi_panas'
                                                                                                      ? 'Dua Piring Nasi Panas'
                                                                                                      : activeCharacter === 'sambal'
                                                                                                        ? 'Mangkuk Sambal Merah'
                                                                                                        : activeCharacter === 'ikan_telur'
                                                                                                          ? 'Ikan Asin & Telur Dadar'
                                                                                                          : activeCharacter === 'ikan_jagung_bakar'
                                                                                                            ? 'Ikan & Jagung Bakar Berasap'
                                                                                                            : activeCharacter === 'lokasi'
                                                                                                            ? 'Studio Desa & Sawah'
                                                                                                            : activeCharacter === 'pematang'
                                                                                                              ? 'Pematang Sawah (Transisi / Hook)'
                                                                                                              : activeCharacter === 'saung_eksterior'
                                                                                                                ? 'Eksterior Saung Sawah'
                                                                                                                : activeCharacter === 'rumah_desa'
                                                                                                                  ? 'Rumah Utama Desa · Nek Din & Wa Limah'
                                                                                                                  : activeCharacter === 'ruang_tamu'
                                                                                                                    ? 'Ruang Tamu Nek Din & Wa Limah'
                                                                                                                    : activeCharacter === 'ruang_makan'
                                                                                                                      ? 'Ruang Makan (Dalam Rumah)'
                                                                                                                      : activeCharacter === 'kamar_tidur'
                                                                                                                        ? 'Kamar Tidur'
                                                                                                                        : activeCharacter === 'toilet'
                                                                                                                          ? 'Toilet / Kamar Mandi'
                                                                                                                          : activeCharacter === 'sawah_sunset'
                                                                                                                            ? 'Sawah Menguning (Golden Hour)'
                                                                                                                            : 'Bayu, Risma, Zezen, Dek Dun, Om Yek, Budi & Scoopy';

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#eaeff2] transition-colors duration-300 dark:bg-[#14181f]">
      <div ref={mountRef} className="h-full w-full" />

      {!cleanMode && reelsFrame && isLokasiView(activeCharacter) && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center"
        >
          <div className="h-full flex-1 bg-black/50" />
          <div className="relative h-full aspect-[9/16] max-h-[100dvh] shrink-0 border-x border-white/60">
            {/* Subtle rule-of-thirds guides for vertical Reels framing */}
            <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-white/25" />
            <div className="absolute inset-x-0 top-2/3 border-t border-dashed border-white/25" />
            <div className="absolute inset-y-0 left-1/3 border-l border-dashed border-white/25" />
            <div className="absolute inset-y-0 left-2/3 border-l border-dashed border-white/25" />
            {/* Corner brackets */}
            <div className="absolute left-3 top-[calc(3.75rem+env(safe-area-inset-top))] h-5 w-5 border-l-2 border-t-2 border-amber-300/90" />
            <div className="absolute right-3 top-[calc(3.75rem+env(safe-area-inset-top))] h-5 w-5 border-r-2 border-t-2 border-amber-300/90" />
            <div className="absolute bottom-[calc(8.25rem+env(safe-area-inset-bottom))] left-3 h-5 w-5 border-b-2 border-l-2 border-amber-300/90" />
            <div className="absolute bottom-[calc(8.25rem+env(safe-area-inset-bottom))] right-3 h-5 w-5 border-b-2 border-r-2 border-amber-300/90" />
            <span className="absolute left-1/2 top-[calc(3.9rem+env(safe-area-inset-top))] -translate-x-1/2 rounded bg-black/65 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-amber-200">
              9:16 REELS
            </span>
          </div>
          <div className="h-full flex-1 bg-black/50" />
        </div>
      )}

      {!cleanMode && (
        <TopNav
          title={titleText}
          activeCharacter={activeCharacter}
          theme={theme}
          onCharacterChange={handleCharacterChange}
          onThemeToggle={handleThemeToggle}
          onResetCamera={handleResetCamera}
          lightPreview={lightPreview}
          onLightPreviewToggle={handleLightPreviewToggle}
          onDownloadCharacterHtml={handleDownloadCharacterHtml}
          exportingGlb={exportingGlb}
          onExportGlb={handleExportGlb}
        />
      )}

      {!cleanMode && lightPreview && (
        <div
          aria-live="off"
          className="pointer-events-none fixed right-3 top-[calc(3.5rem+0.6rem+env(safe-area-inset-top))] z-10 select-none rounded-lg border border-slate-900/10 bg-white/85 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-700 dark:border-white/10 dark:bg-[#161c24]/85 dark:text-slate-200"
        >
          {previewFps} FPS
        </div>
      )}

      {!cleanMode && (
        <p className="pointer-events-none fixed left-5 top-[calc(3.5rem+0.75rem+env(safe-area-inset-top))] z-10 hidden select-none text-[11px] text-slate-600/85 dark:text-slate-400/80 md:block">
          {exploreMode
            ? exploreVehicle === 'roket' || exploreVehicle === 'ufo' || exploreVehicle === 'drone'
              ? 'Analog / WASD terbang · Space naik · C turun · G kerja alat · F turun kendaraan · gulir untuk zoom'
              : exploreVehicle === 'foot'
                ? 'Analog / WASD jalan · Space loncat · C jongkok · Z tiarap · G pukul/alat · V ambil · F naik · gulir zoom'
                : exploreVehicle === 'traktor' ||
                    exploreVehicle === 'transplanter' ||
                    exploreVehicle === 'harvester'
                  ? 'Analog / WASD kemudi · Shift cepat · G aktifkan alat · F turun kendaraan · gulir zoom'
                  : 'Analog / WASD kemudi · Shift gas cepat · F turun kendaraan · gulir untuk zoom'
            : activeCharacter === 'all' ||
                activeCharacter === 'seram' ||
                activeCharacter === 'armada' ||
                activeCharacter === 'senjata' ||
                activeCharacter === 'tani' ||
                isLokasiView(activeCharacter)
              ? 'Klik kiri putar · klik kanan geser · gulir untuk zoom · tekan H untuk kontrol'
              : 'Geser untuk putar · gulir untuk zoom · tekan H untuk kontrol'}
        </p>
      )}

      {!cleanMode && exploreMode && (
        <ExploreHud
          vehicle={exploreVehicle}
          prop={exploreProp}
          stance={exploreStance}
          sprint={exploreSprint}
          backpedal={exploreBackpedal}
          toolPressed={exploreToolPressed}
          machineWorking={exploreMachineWorking}
          activeStunt={exploreStunt}
          dockCollapsed={collapsed}
          doorPrompt={doorPrompt}
          vehiclePrompt={vehiclePrompt}
          fishingStatus={fishingStatus}
          ladderStatus={ladderStatus}
          onAnalogChange={handleAnalogChange}
          onVerticalChange={handleVerticalChange}
          onJump={handleExploreJump}
          onPickup={handleExplorePickup}
          onToggleStance={handleToggleStance}
          onToggleSprint={handleToggleSprint}
          onBackpedalChange={handleBackpedalChange}
          onToolPressedChange={handleToolPressedChange}
          onToggleMachineWork={handleToggleMachineWork}
          onTriggerStunt={(stunt) => {
            setExploreStance('stand');
            controllerRef.current?.triggerExploreStunt?.(stunt);
          }}
          onDismount={() => controllerRef.current?.dismountExploreVehicle?.()}
          onMountNearest={() => controllerRef.current?.mountNearestExploreVehicle?.()}
          onToggleDoor={() => controllerRef.current?.toggleNearestDoor?.()}
          onToggleLadderPlace={() => controllerRef.current?.toggleExploreLadderPlace?.()}
          onAdjustLadderHeight={(delta) => controllerRef.current?.adjustExploreLadderHeight?.(delta)}
        />
      )}

      {!cleanMode && downloadNotice && (
        <div
          role="status"
          className="pointer-events-none fixed right-3 top-[calc(3.5rem+0.75rem+env(safe-area-inset-top))] z-40 rounded-xl border border-slate-900/10 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 shadow-sm dark:border-white/10 dark:bg-[#1c222c] dark:text-slate-100 sm:right-5"
        >
          {downloadNotice}
        </div>
      )}

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#eaeff2] p-6 text-center dark:bg-[#14181f]">
          <div className="max-w-sm rounded-2xl border border-slate-900/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1c222c]">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Tampilan 3D terhenti sementara
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Koneksi grafis WebGL terputus. Muat ulang halaman untuk menampilkan karakter lagi.
            </p>
          </div>
        </div>
      )}

      {!cleanMode && (
      <ControlDock
        activeCharacter={activeCharacter}
        expression={expression}
        pose={pose}
        talking={talking}
        timeOfDay={timeOfDay}
        autoCycle={autoCycle}
        shipBoarding={shipBoarding}
        shipCameraMode={shipCameraMode}
        robotCombatMode={robotCombatMode}
        robotShieldActive={robotShieldActive}
        houseRoofOpen={houseRoofOpen}
        reelsFrame={reelsFrame}
        exploreMode={exploreMode}
        exploreActor={exploreActor}
        exploreVehicle={exploreVehicle}
        exploreProp={exploreProp}
        exploreCampingPack={exploreCampingPack}
        collapsed={collapsed}
        onCharacterChange={handleCharacterChange}
        onExpressionChange={handleExpression}
        onPoseChange={handlePose}
        onTalkingToggle={handleTalkingToggle}
        onTimeOfDayChange={handleTimeOfDayChange}
        onAutoCycleToggle={handleAutoCycleToggle}
        onShipBoardingChange={handleShipBoardingChange}
        onShipCameraModeChange={handleShipCameraModeChange}
        onRobotCombatToggle={handleRobotCombatToggle}
        onRobotShieldToggle={handleRobotShieldToggle}
        onHouseRoofToggle={() => {
          setHouseRoofOpen((prev) => {
            const next = !prev;
            controllerRef.current?.setHouseRoofOpen?.(next);
            return next;
          });
        }}
        onReelsFrameToggle={() => setReelsFrame((prev) => !prev)}
        onExploreToggle={handleExploreToggle}
        onExploreActorChange={handleExploreActorChange}
        onExploreVehicleChange={handleExploreVehicleChange}
        onExplorePropChange={handleExplorePropChange}
        onExploreCampingPackToggle={handleToggleCampingPack}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        onDownloadCharacterHtml={handleDownloadCharacterHtml}
        customizerSnapshot={customizerSnapshot}
        availableOptionalAssets={availableOptionalAssets}
        onCustomizerColorChange={(category: CustomizerColorCategory, hex: string | null) => {
          const actorMeta = EXPLORE_ACTORS.find((a) => a.id === activeCharacter);
          if (!actorMeta) return;
          controllerRef.current?.updateCharacterColor?.(actorMeta.id, category, hex);
          const next = controllerRef.current?.getCustomizerSnapshot?.();
          if (next) setCustomizerSnapshot(next);
        }}
        onCustomizerSkinChange={(hex: string | null) => {
          controllerRef.current?.updateSharedSkin?.(hex);
          const next = controllerRef.current?.getCustomizerSnapshot?.();
          if (next) setCustomizerSnapshot(next);
        }}
        onCustomizerAssetChange={(slot: OptionalAssetSlot, value: string | null) => {
          const actorMeta = EXPLORE_ACTORS.find((a) => a.id === activeCharacter);
          if (!actorMeta) return;
          controllerRef.current?.setCharacterAsset?.(actorMeta.id, slot, value);
          const next = controllerRef.current?.getCustomizerSnapshot?.();
          if (next) setCustomizerSnapshot(next);
        }}
        onCustomizerRandomize={() => {
          const actorMeta = EXPLORE_ACTORS.find((a) => a.id === activeCharacter);
          if (!actorMeta) return;
          const next = controllerRef.current?.randomizeCharacter?.(actorMeta.id);
          if (next) setCustomizerSnapshot(next);
        }}
        onCustomizerReset={() => {
          const actorMeta = EXPLORE_ACTORS.find((a) => a.id === activeCharacter);
          if (!actorMeta) return;
          const next = controllerRef.current?.resetCharacterCustomization?.(actorMeta.id);
          if (next) setCustomizerSnapshot(next);
        }}
      />
      )}
    </main>
  );
}
