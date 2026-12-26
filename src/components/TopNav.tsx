import { useEffect, useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Video } from 'lucide-react';
import {
  CHARACTERS,
  type CharacterId,
  type SoloCharacterId,
  type ThemeMode,
} from '../scene/types';

interface TopNavProps {
  title: string;
  activeCharacter: CharacterId;
  theme: ThemeMode;
  onCharacterChange: (id: CharacterId) => void;
  onThemeToggle: () => void;
  onResetCamera: () => void;
  onDownloadCharacterHtml: (target: SoloCharacterId) => void;
  onOpenVerticalStory?: () => void;
}

export function TopNav({
  title,
  activeCharacter,
  theme,
  onCharacterChange,
  onThemeToggle,
  onResetCamera,
  onDownloadCharacterHtml,
  onOpenVerticalStory,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleDownloadClick = () => {
    if (activeCharacter !== 'all') {
      onDownloadCharacterHtml(activeCharacter);
      return;
    }
    setMenuOpen((prev) => !prev);
  };

  const downloadLabel =
    activeCharacter === 'bayu'
      ? 'HTML Bayu'
      : activeCharacter === 'risma'
        ? 'HTML Risma'
        : activeCharacter === 'zezen'
          ? 'HTML Zezen'
          : activeCharacter === 'scoopy'
            ? 'HTML Scoopy'
            : activeCharacter === 'mobil'
              ? 'HTML Mobil'
              : activeCharacter === 'jalan'
                ? 'HTML Jalan'
                : activeCharacter === 'rumah'
                  ? 'HTML Rumah'
                  : 'Unduh HTML';

  const getItemLabel = (cid: SoloCharacterId) =>
    cid === 'bayu'
      ? 'HTML Bayu'
      : cid === 'risma'
        ? 'HTML Risma'
        : cid === 'zezen'
          ? 'HTML Zezen'
          : cid === 'scoopy'
            ? 'HTML Scoopy'
            : cid === 'mobil'
              ? 'HTML Mobil'
              : cid === 'jalan'
                ? 'HTML Jalan'
                : 'HTML Rumah Mewah';

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-slate-900/10 bg-white pt-[env(safe-area-inset-top)] transition-colors duration-200 dark:border-white/10 dark:bg-[#1c222c]">
      <div className="mx-auto flex h-12 w-full max-w-[1440px] items-center justify-between gap-3 px-3 sm:h-14 sm:gap-6 sm:px-5">
        {/* Brand / Active character title */}
        <h1 className="min-w-0 shrink-0 truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
          {title}
        </h1>

        {/* Desktop / tablet character switcher */}
        <div
          role="group"
          aria-label="Pilih karakter atau properti"
          className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#262e3a] md:flex"
        >
          {CHARACTERS.map((item) => {
            const active = activeCharacter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onCharacterChange(item.id);
                }}
                aria-pressed={active}
                className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors lg:px-3.5 ${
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
            onClick={onResetCamera}
            aria-label="Reset posisi kamera"
            title="Reset Kamera (R)"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.8} />
          </button>

          {onOpenVerticalStory && (
            <button
              type="button"
              onClick={onOpenVerticalStory}
              aria-label="Buka Mode Video Cerita Vertikal Reels / Shorts"
              title="Mode Video Cerita (Reels / Shorts)"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-900/10 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]"
            >
              <Video className="h-4 w-4 shrink-0 text-[#d96b43]" strokeWidth={1.8} />
              <span className="hidden md:inline">Video Reels</span>
            </button>
          )}

          <div className="relative" ref={menuRef}>
            {menuOpen && activeCharacter === 'all' && (
              <div
                role="menu"
                className="absolute right-0 top-11 flex min-w-[172px] flex-col gap-1 rounded-xl border border-slate-900/10 bg-white p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.14)] dark:border-white/10 dark:bg-[#1c222c] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
              >
                {(['bayu', 'risma', 'zezen', 'scoopy', 'mobil', 'jalan', 'rumah'] as SoloCharacterId[]).map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onDownloadCharacterHtml(cid);
                    }}
                    className="flex items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#262e3a]"
                  >
                    <span>{getItemLabel(cid)}</span>
                    <Download className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.8} />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadClick}
              aria-label={downloadLabel}
              aria-expanded={activeCharacter === 'all' ? menuOpen : undefined}
              title={
                activeCharacter === 'all'
                  ? 'Pilih file HTML Bayu, Risma, Zezen, Scoopy, Mobil, Jalan, atau Rumah Mewah'
                  : `Unduh file ${getItemLabel(activeCharacter)} mandiri`
              }
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white sm:w-auto sm:px-3"
            >
              <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span className="hidden sm:inline">{downloadLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
