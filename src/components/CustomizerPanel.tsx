import { useState } from 'react';
import { Check, RotateCcw, Shuffle, Trash2, X } from 'lucide-react';
import {
  CUSTOMIZER_CATEGORIES,
  SKIN_PALETTE,
  type CustomizerColorCategory,
  type CustomizerSnapshot,
  type OptionalAssetMeta,
  type OptionalAssetSlot,
} from '../scene/characters/shared/characterCustomizer';
import type { ExploreActorId } from '../scene/types';

interface CustomizerPanelProps {
  actorId: ExploreActorId;
  actorLabel: string;
  snapshot: CustomizerSnapshot;
  availableAssets: OptionalAssetMeta[];
  onColorChange: (category: CustomizerColorCategory, hex: string | null) => void;
  onSkinChange: (hex: string | null) => void;
  onAssetChange: (slot: OptionalAssetSlot, value: string | null) => void;
  onRandomize: () => void;
  onReset: () => void;
  onClose: () => void;
}

export function CustomizerPanel({
  actorId,
  actorLabel,
  snapshot,
  availableAssets,
  onColorChange,
  onSkinChange,
  onAssetChange,
  onRandomize,
  onReset,
  onClose,
}: CustomizerPanelProps) {
  const [activeCategory, setActiveCategory] = useState<CustomizerColorCategory>('top');
  const charState = snapshot.characters[actorId];
  const currentCat = CUSTOMIZER_CATEGORIES.find((c) => c.id === activeCategory) ?? CUSTOMIZER_CATEGORIES[0];
  const activeHex = charState?.colors?.[currentCat.id] ?? null;

  return (
    <div
      role="region"
      aria-label={`Kustomisasi ${actorLabel}`}
      className="pointer-events-auto w-[min(94vw,440px)] rounded-2xl border border-slate-900/10 bg-white p-3.5 text-slate-900 shadow-[0_12px_36px_rgba(15,23,42,0.14)] dark:border-white/10 dark:bg-[#1c222c] dark:text-slate-100 dark:shadow-[0_14px_40px_rgba(0,0,0,0.48)]"
    >
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-xs font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Gaya {actorLabel}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Warna, kulit bersama, dan aksesori opsional
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onRandomize}
            title="Acak warna dan aksesori"
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#d96b43] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#c55d37]"
          >
            <Shuffle className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Acak</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Kembalikan warna dan aksesori bawaan"
            aria-label="Reset gaya karakter"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-900/10 bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-200 dark:hover:bg-[#313b4a]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Tutup panel gaya"
            aria-label="Tutup panel gaya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#262e3a] dark:hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Shared Skin Material */}
      <div className="mb-3 rounded-xl border border-slate-900/8 bg-slate-50 p-2.5 dark:border-white/8 dark:bg-[#232a35]">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Kulit (Material Bersama)
          </span>
          {snapshot.skinColor !== null && (
            <button
              type="button"
              onClick={() => onSkinChange(null)}
              className="text-[11px] font-medium text-[#2c6e7a] hover:underline dark:text-[#6ab8c6]"
            >
              Bawaan
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {SKIN_PALETTE.map((swatch) => {
            const active = snapshot.skinColor?.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => onSkinChange(swatch.hex)}
                aria-label={swatch.label}
                aria-pressed={active}
                title={swatch.label}
                style={{ backgroundColor: swatch.hex }}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition-transform active:scale-95 ${
                  active
                    ? 'border-slate-900 ring-2 ring-[#2c6e7a]/50 dark:border-white dark:ring-[#4c9aa8]/60'
                    : 'border-slate-900/20 hover:border-slate-900/50 dark:border-white/20 dark:hover:border-white/60'
                }`}
              >
                {active && <Check className="h-3.5 w-3.5 text-slate-900 drop-shadow-xs" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Tabs (colorCore*) */}
      <div
        role="tablist"
        aria-label="Kategori warna karakter"
        className="mb-2 flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:bg-[#262e3a]"
      >
        {CUSTOMIZER_CATEGORIES.map((cat) => {
          const active = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat.id)}
              className={`h-7 shrink-0 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-[#2c6e7a] text-white shadow-xs dark:bg-[#4c9aa8] dark:text-[#0e1419]'
                  : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Expanded Color Palette Swatches */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {currentCat.expand.colorPalette.colors.map((hex) => {
          const active = activeHex?.toLowerCase() === hex.toLowerCase();
          return (
            <button
              key={hex}
              type="button"
              onClick={() => onColorChange(currentCat.id, hex)}
              aria-label={`Pilih warna ${hex} untuk ${currentCat.label}`}
              aria-pressed={active}
              title={hex.toUpperCase()}
              style={{ backgroundColor: hex }}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-transform active:scale-95 ${
                active
                  ? 'border-slate-900 ring-2 ring-[#2c6e7a]/50 dark:border-white dark:ring-[#4c9aa8]/60'
                  : 'border-slate-900/20 hover:border-slate-900/50 dark:border-white/20 dark:hover:border-white/60'
              }`}
            >
              {active && (
                <Check
                  className={`h-3.5 w-3.5 ${
                    hex === '#f3ede2' || hex === '#dfd1bf' || hex === '#f1eee8' || hex === '#d9c29c'
                      ? 'text-slate-900'
                      : 'text-white'
                  }`}
                  strokeWidth={2.5}
                />
              )}
            </button>
          );
        })}
        {activeHex !== null && (
          <button
            type="button"
            onClick={() => onColorChange(currentCat.id, null)}
            className="h-7 rounded-lg border border-slate-900/10 bg-slate-100 px-2 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-300 dark:hover:bg-[#313b4a] dark:hover:text-white"
          >
            Bawaan
          </button>
        )}
      </div>

      {/* Removable Optional Assets */}
      {availableAssets.length > 0 && (
        <div className="border-t border-slate-900/10 pt-2.5 dark:border-white/10">
          <div className="mb-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Aksesori Opsional
          </div>
          <div className="flex flex-wrap gap-1.5">
            {availableAssets.map((asset) => {
              const removed = charState?.assets?.[asset.slot] === null;
              return (
                <div
                  key={asset.slot}
                  className={`inline-flex items-center overflow-hidden rounded-lg border text-[11px] font-medium ${
                    removed
                      ? 'border-slate-900/10 bg-slate-100 text-slate-500 dark:border-white/10 dark:bg-[#262e3a] dark:text-slate-400'
                      : 'border-[#2c6e7a]/25 bg-[#2c6e7a]/10 text-[#1d4e58] dark:border-[#4c9aa8]/30 dark:bg-[#4c9aa8]/15 dark:text-[#9bd5df]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onAssetChange(asset.slot, removed ? 'default' : asset.slot)}
                    aria-pressed={!removed}
                    className="h-7 px-2.5 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    {removed ? `Pasang ${asset.label}` : asset.label}
                  </button>
                  {!removed && (
                    <button
                      type="button"
                      onClick={() => onAssetChange(asset.slot, null)}
                      title={`Hapus ${asset.label}`}
                      aria-label={`Hapus ${asset.label}`}
                      className="inline-flex h-7 w-7 items-center justify-center border-l border-[#2c6e7a]/20 transition-colors hover:bg-rose-500/15 hover:text-rose-600 dark:border-[#4c9aa8]/25 dark:hover:bg-rose-400/20 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" strokeWidth={2} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
