import { useEffect, useRef, useState } from 'react';
import { Box, ChevronDown, Download, Gauge, Moon, RotateCcw, Sun } from 'lucide-react';
import {
  ARMADA_ITEMS,
  CHARACTERS,
  HORROR_CHARACTERS,
  SENJATA_ITEMS,
  isArmadaView,
  isHorrorView,
  isSenjataView,
  isTaniView,
  isLokasiView,
  type CharacterId,
  type DownloadableHtmlId,
  type ThemeMode,
} from '../scene/types';

interface TopNavProps {
  title: string;
  activeCharacter: CharacterId;
  theme: ThemeMode;
  onCharacterChange: (id: CharacterId) => void;
  onThemeToggle: () => void;
  onResetCamera: () => void;
  lightPreview: boolean;
  onLightPreviewToggle: () => void;
  onDownloadCharacterHtml: (target: DownloadableHtmlId) => void;
  exportingGlb?: boolean;
  onExportGlb: (target: 'active' | 'lokasi') => void;
}

const HTML_LABELS: Record<DownloadableHtmlId, string> = {
  bayu: 'HTML Bayu',
  risma: 'HTML Risma',
  zezen: 'HTML Zezen',
  dekdun: 'HTML Dek Dun',
  omyek: 'HTML Om Yek',
  budi: 'HTML Budi',
  nekdin: 'HTML Nek Din',
  cekdan: 'HTML Cek Dan',
  walimah: 'HTML Wa Limah',
  scoopy: 'HTML Scoopy',
  seram: 'Semua Seram (Kelompok)',
  pocong: 'HTML Pocong',
  kuntilanak: 'HTML Kuntilanak',
  zombie: 'HTML Zombie',
  suster: 'HTML Suster Ngesot',
  alien: 'HTML Alien',
  anjing: 'HTML Anjing Gila',
  kingkong: 'HTML Kingkong',
  tuyul: 'HTML Tuyul',
  maop: 'HTML Maop',
  armada: 'Semua Armada (Kelompok)',
  ufo: 'HTML UFO',
  roket: 'HTML Pesawat Angkasa ERBEA',
  astronot: 'HTML Astronot',
  robot: 'HTML Robot Tempur',
  senjata: 'Semua Senjata (Kelompok)',
  pistol: 'HTML Pistol',
  ak47: 'HTML AK-47',
  sniper: 'HTML Sniper',
  m14: 'HTML M14',
  pisau: 'HTML Pisau Army',
  tombak: 'HTML Pedang Tombak',
  plasma: 'HTML Plasma',
};

const SOLO_CHARACTER_DOWNLOADS: DownloadableHtmlId[] = [
  'bayu',
  'risma',
  'zezen',
  'dekdun',
  'omyek',
  'budi',
  'nekdin',
  'cekdan',
  'walimah',
];

interface DownloadSection {
  key: string;
  heading: string;
  accentClass: string;
  items: DownloadableHtmlId[];
}

const ALL_SECTIONS: DownloadSection[] = [
  {
    key: 'karakter',
    heading: 'Karakter',
    accentClass: 'text-slate-400',
    items: SOLO_CHARACTER_DOWNLOADS,
  },
  {
    key: 'seram',
    heading: 'Kelompok Seram',
    accentClass: 'text-red-500 dark:text-red-400',
    items: HORROR_CHARACTERS.map((item) => item.id as DownloadableHtmlId),
  },
  {
    key: 'armada',
    heading: 'Kelompok Armada',
    accentClass: 'text-blue-600 dark:text-blue-400',
    items: ARMADA_ITEMS.map((item) => item.id as DownloadableHtmlId),
  },
  {
    key: 'senjata',
    heading: 'Kelompok Senjata',
    accentClass: 'text-lime-700 dark:text-lime-400',
    items: SENJATA_ITEMS.map((item) => item.id as DownloadableHtmlId),
  },
];

export function TopNav({
  title,
  activeCharacter,
  theme,
  onCharacterChange,
  onThemeToggle,
  onResetCamera,
  lightPreview,
  onLightPreviewToggle,
  onDownloadCharacterHtml,
  exportingGlb = false,
  onExportGlb,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [glbMenuOpen, setGlbMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const glbMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen && !glbMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (glbMenuRef.current && !glbMenuRef.current.contains(target)) {
        setGlbMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setGlbMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, glbMenuOpen]);

  const isTani = isTaniView(activeCharacter);
  const isLokasi = isLokasiView(activeCharacter);
  const hideDownload = isTani || isLokasi;

  const isGroupView =
    activeCharacter === 'all' ||
    activeCharacter === 'seram' ||
    activeCharacter === 'armada' ||
    activeCharacter === 'senjata' ||
    activeCharacter === 'tani' ||
    activeCharacter === 'lokasi';

  const priorityKey = isHorrorView(activeCharacter)
    ? 'seram'
    : isArmadaView(activeCharacter)
      ? 'armada'
      : isSenjataView(activeCharacter)
        ? 'senjata'
        : 'karakter';

  const orderedSections = [
    ...ALL_SECTIONS.filter((s) => s.key === priorityKey),
    ...ALL_SECTIONS.filter((s) => s.key !== priorityKey),
  ];

  const downloadLabel = hideDownload
    ? ''
    : activeCharacter === 'all'
      ? 'Unduh HTML'
      : activeCharacter === 'seram'
        ? 'Unduh Seram'
        : activeCharacter === 'armada'
          ? 'Unduh Armada'
          : activeCharacter === 'senjata'
            ? 'Unduh Senjata'
            : HTML_LABELS[activeCharacter as DownloadableHtmlId];

  const navScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const activeBtn = navScrollRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    activeBtn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }, [activeCharacter]);

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-slate-900/10 bg-white pt-[env(safe-area-inset-top)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c]">
      <div className="mx-auto flex h-12 w-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-14 sm:gap-3 sm:px-5">
        {/* Brand / Active character title */}
        <h1 className="min-w-0 shrink truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:max-w-[11rem] md:max-w-[12.5rem] lg:max-w-[16rem] sm:text-base">
          {title}
        </h1>

        {/* Desktop / tablet character switcher (never overflows utility buttons) */}
        <div
          ref={navScrollRef}
          role="group"
          aria-label="Pilih karakter atau properti"
          className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 [scrollbar-width:thin] dark:bg-[#262e3a] md:flex xl:flex-none"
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
                onClick={() => {
                  setMenuOpen(false);
                  onCharacterChange(item.id);
                }}
                aria-pressed={active}
                className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors lg:px-2.5 ${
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

        {/* Utility actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onThemeToggle}
            aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            title={theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" strokeWidth={1.8} />
            ) : (
              <Sun className="h-4 w-4" strokeWidth={1.8} />
            )}
          </button>

          <button
            type="button"
            onClick={onLightPreviewToggle}
            aria-pressed={lightPreview}
            aria-label={lightPreview ? 'Matikan mode Preview Ringan' : 'Aktifkan mode Preview Ringan'}
            title={lightPreview ? 'Preview Ringan: ON (30 FPS, hemat GPU)' : 'Preview Ringan: OFF (Kualitas Penuh)'}
            className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
              lightPreview
                ? 'border-[#2c6e7a] bg-[#2c6e7a] text-white shadow-xs dark:border-[#4c9aa8] dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                : 'border-slate-900/10 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]'
            }`}
          >
            <Gauge className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span className="hidden sm:inline">Preview Ringan</span>
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Reset posisi kamera"
            title="Reset Kamera (R)"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.8} />
          </button>

          <div className="relative" ref={glbMenuRef}>
            {glbMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-11 flex w-56 flex-col gap-0.5 rounded-xl border border-slate-900/10 bg-white p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.14)] dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
              >
                <span className="block px-2.5 pb-0.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Ekspor Blender (.glb)
                </span>
                <button
                  type="button"
                  role="menuitem"
                  disabled={exportingGlb}
                  onClick={() => {
                    setGlbMenuOpen(false);
                    onExportGlb('active');
                  }}
                  className="flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:text-slate-100 dark:hover:bg-[#262e3a]"
                >
                  <span>Aset / Karakter Aktif</span>
                  <Box className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={exportingGlb}
                  onClick={() => {
                    setGlbMenuOpen(false);
                    onExportGlb('lokasi');
                  }}
                  className="flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:text-slate-100 dark:hover:bg-[#262e3a]"
                >
                  <span>Lokasi Studio Desa</span>
                  <Box className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.8} />
                </button>
              </div>
            )}

            <div className="inline-flex h-9 shrink-0 items-stretch overflow-hidden rounded-xl border border-slate-900/10 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-100">
              <button
                type="button"
                disabled={exportingGlb}
                onClick={() => {
                  setMenuOpen(false);
                  setGlbMenuOpen(false);
                  onExportGlb(isLokasi ? 'lokasi' : 'active');
                }}
                aria-label={isLokasi ? 'Ekspor lokasi ke .glb' : 'Ekspor aset aktif ke .glb'}
                title={
                  isLokasi
                    ? 'Ekspor preset lokasi studio aktif ke .glb'
                    : 'Ekspor karakter atau aset aktif ke .glb (pose diam)'
                }
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap px-2.5 text-xs font-semibold transition-colors hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-[#313b4a]"
              >
                <Box className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span className="hidden sm:inline">
                  {exportingGlb ? 'Proses...' : isLokasi ? 'GLB Lokasi' : 'GLB'}
                </span>
              </button>
              <button
                type="button"
                disabled={exportingGlb}
                onClick={() => {
                  setMenuOpen(false);
                  setGlbMenuOpen((prev) => !prev);
                }}
                aria-label="Pilih target ekspor .glb"
                aria-expanded={glbMenuOpen}
                title="Pilih target ekspor .glb"
                className="inline-flex w-7 items-center justify-center border-l border-slate-900/10 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-white/10 dark:hover:bg-[#313b4a]"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${glbMenuOpen ? 'rotate-180' : ''}`}
                  strokeWidth={2}
                />
              </button>
            </div>
          </div>

          {!hideDownload && (
            <div className="relative" ref={menuRef}>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-11 flex max-h-[72vh] w-60 flex-col gap-0.5 overflow-y-auto rounded-xl border border-slate-900/10 bg-white p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.14)] dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                >
                  {orderedSections.map((section, idx) => (
                    <div key={section.key}>
                      {idx > 0 && <div className="my-1 h-px bg-slate-200/80 dark:bg-white/10" />}
                      <span
                        className={`block px-2.5 pb-0.5 pt-1 text-[10px] font-semibold uppercase tracking-wider ${section.accentClass}`}
                      >
                        {section.heading}
                      </span>
                      {section.items.map((cid) => {
                        const isCurrent = activeCharacter === cid;
                        return (
                          <button
                            key={cid}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false);
                              onDownloadCharacterHtml(cid);
                            }}
                            className={`flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                              isCurrent
                                ? 'bg-slate-100 text-slate-950 dark:bg-[#262e3a] dark:text-white'
                                : 'text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#262e3a]'
                            }`}
                          >
                            <span>{HTML_LABELS[cid]}</span>
                            <Download className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.8} />
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}

              {isGroupView ? (
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Pilih file HTML untuk diunduh"
                  aria-expanded={menuOpen}
                  title="Unduh per properti atau per kelompok"
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white sm:px-3"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span className="hidden sm:inline">{downloadLabel}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                    strokeWidth={2}
                  />
                </button>
              ) : (
                <div className="inline-flex h-9 shrink-0 items-stretch overflow-hidden rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDownloadCharacterHtml(activeCharacter as DownloadableHtmlId);
                    }}
                    aria-label={downloadLabel}
                    title={`Unduh ${HTML_LABELS[activeCharacter as DownloadableHtmlId]} mandiri`}
                    className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap px-2.5 text-xs font-semibold transition-colors hover:bg-slate-800 dark:hover:bg-white sm:px-3"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span className="hidden sm:inline">{downloadLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-label="Pilih properti lain untuk diunduh"
                    aria-expanded={menuOpen}
                    title="Pilih properti lain untuk diunduh"
                    className="inline-flex w-7 items-center justify-center border-l border-white/15 transition-colors hover:bg-slate-800 dark:border-slate-900/15 dark:hover:bg-white"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                      strokeWidth={2}
                    />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
