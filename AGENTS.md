# AGENTS.md — Instruksi Wajib untuk Semua AI

**STOP — BACA INI SEBELUM MENULIS KODE ATAU MEMBUAT VIDEO.**

## Dilarang Keras
- **DILARANG** membuat file `.html`, `.js`, atau `.mjs` baru yang berisi `new THREE.Scene`, `new THREE.BoxGeometry`, karakter kotak, tanah hijau kotak-kotak, atau gaya **Minecraft/Roblox/blocky**.
- **Catatan nama historis:** judul `"Karakter Voxel 3D"` di `metadata.json` hanyalah nama lama proyek — **bukan** izin membuat karakter kotak atau scene baru. Aset asli repo ini adalah karakter & dunia **Studio Desa 3D** halus (`buildSmooth*RigParts`, `lokasiStudio`, `kebunTanaman`, `riverFish`, `ikan_jagung_bakar`).
- **Jangan salah pakai folder `src/scene/export/`:** folder itu hanya untuk tombol Unduh di UI aplikasi, **bukan** untuk membuat video atau animasi cerita.

## Cara Satu-Satunya Membuat Video / Screenshot
1. Build dan jalankan preview statis (jangan pakai `npm run dev` agar tidak kena `Rate exceeded.`):
   ```bash
   npm run build
   npx vite preview --port 4173 --host 127.0.0.1
   ```
2. **Edit hanya daftar `STORYBOARD.shots` di `scripts/capture-reels.mjs`** memakai koordinat & enum valid dari `WORLD_MAP.md`.
3. Jalankan capture ke app asli dengan **`?clean=1&hq=1`** (tetap **wajib lanjut** walau tanpa GPU/CPU `SwiftShader` — `hq=1` menjaga `antialias` dan `shadowMap` aktif):
   ```bash
   node scripts/capture-reels.mjs --keyframes-only
   node scripts/capture-reels.mjs
   ```

## Tes Gagal Otomatis (Wajib Dibatalkan Jika Terjadi)
- Kamu menulis `new THREE.Scene`, `new THREE.BoxGeometry`, atau scene Three.js mandiri di luar aplikasi -> **BATALKAN**, pakai `scripts/capture-reels.mjs`.
- Keyframe terlihat kotak/pixel seperti Minecraft, ikan berbentuk kotak, atau rumput hijau kotak-kotak -> **BATALKAN**, kamu tidak sedang menangkap aplikasi Studio Desa asli.

## Baca Juga (Urutan Wajib)
1. `CLAUDE.md` — aturan lengkap proyek & tabel penanganan gagal.
2. `WORLD_MAP.md` — koordinat dunia akurat, enum valid (`types.ts`), dan API `window.__studioCapture`.
3. `CINEMATOGRAPHY.md` — standar sudut kamera, pacing, dan kualitas video.
4. `.claude/skills/studio-desa-animation/SKILL.md` & `.claude/skills/studio-desa-ig-capture/SKILL.md`.
5. `src/scene/assetRegistry.ts` — satu pintu import semua aset aktif (salinan duplikat lama di root `src/scene/` sudah dihapus).
