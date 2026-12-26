import { useEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { TopNav } from './components/TopNav';
import { VerticalStoryMode } from './components/VerticalStoryMode';
import { createCharacterScene } from './scene/characterScene';
import { downloadCharacterHtml } from './scene/standaloneHtml';
import {
  CAR_COLORS,
  type CameraFocusId,
  type CameraNavMode,
  type CharacterController,
  type CharacterId,
  type Expression,
  type Pose,
  type SoloCharacterId,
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
  const [carColor, setCarColor] = useState<string>(CAR_COLORS[0].hex);
  const [cameraFocus, setCameraFocus] = useState<CameraFocusId>('desa');
  const [navMode, setNavMode] = useState<CameraNavMode>('orbit');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('siang');
  const [autoCycle, setAutoCycle] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [showVerticalStory, setShowVerticalStory] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    controllerRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const controller = createCharacterScene({
      container: el,
      initialTheme: 'light',
      initialCharacter: 'bayu',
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
        setCameraFocus('desa');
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
    setCameraFocus('desa');
    if (id !== 'jalan' && id !== 'all') {
      setNavMode('orbit');
      controllerRef.current?.setNavMode('orbit');
    }
    controllerRef.current?.setActiveCharacter(id);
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

  const handleCarColorChange = (hex: string) => {
    setCarColor(hex);
    controllerRef.current?.setCarColor(hex);
  };

  const handleThemeToggle = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleResetCamera = () => {
    setCameraFocus('desa');
    controllerRef.current?.resetCamera();
  };

  const handleFocusArea = (focus: CameraFocusId) => {
    setCameraFocus(focus);
    controllerRef.current?.focusArea(focus);
  };

  const handleNavModeChange = (mode: CameraNavMode) => {
    setNavMode(mode);
    controllerRef.current?.setNavMode(mode);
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

  const handleDownloadCharacterHtml = (target: SoloCharacterId) => {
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
          : activeCharacter === 'scoopy'
            ? 'Motor Scoopy'
            : activeCharacter === 'mobil'
              ? 'Mobil'
              : activeCharacter === 'jalan'
                ? 'Jalan & Desa Kampung'
                : activeCharacter === 'rumah'
                  ? 'Rumah Mewah 2 Lantai'
                  : 'Bayu, Risma, Zezen, Scoopy, Mobil & Jalan';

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
        onOpenVerticalStory={() => setShowVerticalStory(true)}
      />

      {showVerticalStory && (
        <VerticalStoryMode onClose={() => setShowVerticalStory(false)} />
      )}

      <p className="pointer-events-none fixed left-5 top-[calc(3.5rem+0.75rem+env(safe-area-inset-top))] z-10 hidden select-none text-[11px] text-slate-600/85 dark:text-slate-400/80 md:block">
        {activeCharacter === 'jalan' || activeCharacter === 'all'
          ? navMode === 'pan'
            ? 'Mode Geser: klik kiri geser posisi · klik kanan putar · WASD/Panah terbang · gulir zoom'
            : 'Mode Putar: klik kiri putar · klik kanan geser posisi · WASD/Panah terbang · gulir zoom'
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
        carColor={carColor}
        cameraFocus={cameraFocus}
        navMode={navMode}
        timeOfDay={timeOfDay}
        autoCycle={autoCycle}
        collapsed={collapsed}
        onCharacterChange={handleCharacterChange}
        onExpressionChange={handleExpression}
        onPoseChange={handlePose}
        onTalkingToggle={handleTalkingToggle}
        onCarColorChange={handleCarColorChange}
        onFocusArea={handleFocusArea}
        onNavModeChange={handleNavModeChange}
        onTimeOfDayChange={handleTimeOfDayChange}
        onAutoCycleToggle={handleAutoCycleToggle}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />
    </main>
  );
}
