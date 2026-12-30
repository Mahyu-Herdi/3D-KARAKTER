# CLAUDE.md — Aturan Ringkas Studio Desa 3D

## Aturan Utama (Wajib)
- **Pakai app & aset asli repo.** Dilarang bikin file `.html`/`.js`/`.mjs` baru yang merakit `new THREE.Scene`, `new THREE.BoxGeometry`, atau gaya kotak/Minecraft/Roblox.
- Judul `"Karakter Voxel 3D"` di `metadata.json` hanya nama historis. Folder `src/scene/export/` hanya untuk tombol Unduh UI, bukan membuat video.
- **Hemat kuota:** saat membuat video, **cukup baca `WORLD_MAP.md` dan edit `STORYBOARD.shots` di `scripts/capture-reels.mjs`**. **Jangan** membuka `src/scene/characterScene.ts` (8.692 baris / ~349 KB) atau semua file `.md`/`SKILL.md` sekaligus kecuali diminta mengubah kode/fitur terkait.

## Alur Video / Screenshot (1-2-3)
1. Build & preview statis (jangan `npm run dev` agar tidak kena `Rate exceeded.`):
   ```bash
   npm run build && npx vite preview --port 4173 --host 127.0.0.1
   ```
2. Edit hanya `STORYBOARD.shots` di `scripts/capture-reels.mjs` (koordinat & enum ada di `WORLD_MAP.md`).
3. Jalankan ke `http://127.0.0.1:4173/?clean=1&hq=1` (aman di CPU/`SwiftShader` — `hq=1` menjaga `antialias`, `shadowMap`, dan `colorGrading` aktif):
   ```bash
   node scripts/capture-reels.mjs --keyframes-only
   node scripts/capture-reels.mjs
   ```

## Jika Terjadi Kendala
- **Tidak ada GPU (`rawSoftwareGl === true`):** tetap lanjut render dengan `?clean=1&hq=1`, jangan berhenti atau bikin HTML mandiri.
- **`Rate exceeded.` / layar putih:** pakai `npm run build && npx vite preview`, bukan `vite dev`.
- **`playwright` / `ffmpeg` tidak ada:** stop dan beri tahu user (dilarang bikin HTML pengganti).
- **Keyframe tampak kotak/Minecraft atau skrip berisi `new THREE.BoxGeometry`:** batalkan dan pakai `scripts/capture-reels.mjs`.
- **Pintu tertutup di awal shot:** panggil `setDoorOpen(doorId, true)` lalu `stepFrame(1 / 60)` ~30 kali.
- **Butuh >1 karakter gerak bersamaan:** `exploreMode` mengontrol 1 aktor aktif per waktu; pakai potongan shot/OTS atau minta izin user dulu.

## Ringkasan Teknis Proyek
- **Aset aktif:** `src/scene/assetRegistry.ts` (`characters/`, `world/`, `props/`, `rendering/`, `export/`). Salinan duplikat lama di root `src/scene/` sudah dihapus.
- **Skala & data:** `EXPLORE_HUMAN_SCALE = 0.52`, `EXPLORE_SCOOPY_SCALE = 0.74`. Pertahankan `localStorage` key `erbea_customizer_v1`.
- **Kualitas video:** native `1080×1920` (`9:16`) atau `1920×1080` (`16:9`), `30/60 FPS`, `libx264`, `CRF 16–18`, `yuv420p`, `bt709`, sudut kamera bervariasi (bukan cuma zoom lurus), dunia hidup, karakter tidak kaku.
- **Kode & UI:** TypeScript + Tailwind, tanpa emoji di UI, dukung Light/Dark mode, jalankan `npm run build` & `npm run lint` setelah mengubah kode, jawab singkat dalam bahasa Indonesia.

## Referensi (Buka Hanya Saat Dibutuhkan)
- `WORLD_MAP.md` — koordinat, enum valid, & API `window.__studioCapture` (buka saat bikin/edit storyboard).
- `CINEMATOGRAPHY.md` — panduan kamera & komposisi (buka hanya jika butuh detail sudut shot).
- `.claude/skills/studio-desa-animation/SKILL.md` — buka hanya saat mengubah kode animasi/rig/IK.
- `.claude/skills/studio-desa-ig-capture/SKILL.md` — buka hanya saat mengatur safe zone/encoding IG detail.
- `README.md` — peta lengkap folder & file.
