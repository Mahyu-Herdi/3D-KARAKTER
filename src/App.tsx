import { useEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { EnvironmentSwitcher } from './components/EnvironmentSwitcher';
import { TopNav } from './components/TopNav';
import { createCharacterScene } from './scene/characterScene';
import { downloadCharacterHtml } from './scene/standaloneHtml';
import {
  type CharacterController,
  type CharacterId,
  type DownloadableHtmlId,
  type EnvironmentPreset,
  type Expression,
  type Pose,
  type ShipBoardingState,
  type ShipCameraMode,
  type ThemeMode,
  type TimeOfDay,
} from './scene/types';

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
  const [environmentPreset, setEnvironmentPreset] = useState<EnvironmentPreset>('full');
  const [spaceOrbitEnabled, setSpaceOrbitEnabled] = useState(true);
  const [shipBoarding, setShipBoarding] = useState<ShipBoardingState>('hidden');
  const [shipCameraMode, setShipCameraMode] = useState<ShipCameraMode>('exterior');
  const [robotCombatMode, setRobotCombatMode] = useState(false);
  const [robotShieldActive, setRobotShieldActive] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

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
      initialEnvironment: 'full',
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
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
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCharacterChange = (id: CharacterId) => {
    setActiveCharacter(id);
    if (id !== activeCharacter) {
      setShipBoarding('hidden');
      setShipCameraMode('exterior');
      if (id !== 'robot') {
        setRobotCombatMode(false);
        setRobotShieldActive(false);
      }
    }
    controllerRef.current?.setActiveCharacter(id);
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

  const handleEnvironmentPresetChange = (preset: EnvironmentPreset) => {
    setEnvironmentPreset(preset);
    controllerRef.current?.setEnvironmentPreset?.(preset);
  };

  const handleSpaceOrbitToggle = () => {
    setSpaceOrbitEnabled((prev) => {
      const next = !prev;
      controllerRef.current?.setSpaceOrbitEnabled?.(next);
      return next;
    });
  };

  const handleDownloadCharacterHtml = (target: DownloadableHtmlId) => {
    const filename = downloadCharacterHtml(target);
    setDownloadNotice(`File ${filename} siap dipakai.`);
    window.setTimeout(() => setDownloadNotice(null), 2800);
  };

  const titleText =
    activeCharacter === 'bayu'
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
                                                            : 'Bayu, Risma, Zezen, Dek Dun, Om Yek, Budi & Scoopy';

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#eaeff2] transition-colors duration-300 dark:bg-[#14181f]">
      <div ref={mountRef} className="h-full w-full" />

      <TopNav
        title={titleText}
        activeCharacter={activeCharacter}
        theme={theme}
        onCharacterChange={handleCharacterChange}
        onThemeToggle={handleThemeToggle}
        onResetCamera={handleResetCamera}
        onDownloadCharacterHtml={handleDownloadCharacterHtml}
      />

      <EnvironmentSwitcher
        environmentPreset={environmentPreset}
        timeOfDay={timeOfDay}
        autoCycle={autoCycle}
        spaceOrbitEnabled={spaceOrbitEnabled}
        hiddenForRecording={collapsed}
        onEnvironmentChange={handleEnvironmentPresetChange}
        onTimeOfDayChange={handleTimeOfDayChange}
        onAutoCycleToggle={handleAutoCycleToggle}
        onSpaceOrbitToggle={handleSpaceOrbitToggle}
      />

      <p className="pointer-events-none fixed right-5 top-[calc(3.5rem+0.75rem+env(safe-area-inset-top))] z-10 hidden select-none text-[11px] text-slate-600/85 dark:text-slate-400/80 md:block">
        {environmentPreset !== 'studio' ||
        activeCharacter === 'all' ||
        activeCharacter === 'seram' ||
        activeCharacter === 'armada' ||
        activeCharacter === 'senjata'
          ? 'Klik kiri putar · klik kanan geser · gulir untuk zoom · tekan H untuk kontrol'
          : 'Geser untuk putar · gulir untuk zoom · tekan H untuk kontrol'}
      </p>

      {downloadNotice && (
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
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        onDownloadCharacterHtml={handleDownloadCharacterHtml}
      />
    </main>
  );
}
