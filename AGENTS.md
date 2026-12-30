# AGENTS.md — Instruksi Ringkas untuk Semua AI

- **Dilarang** membuat file `.html`/`.js`/`.mjs` baru berisi `new THREE.Scene`, `new THREE.BoxGeometry`, atau gaya kotak/Minecraft/Roblox (`"Karakter Voxel 3D"` di `metadata.json` hanya nama historis; `src/scene/export/` hanya untuk tombol Unduh UI).
- **Hemat kuota:** untuk membuat video, **cukup baca `WORLD_MAP.md` dan edit `STORYBOARD.shots` di `scripts/capture-reels.mjs`**. Jangan baca `src/scene/characterScene.ts` (349 KB) atau file panduan lain kecuali memang diminta mengubah kode/fitur.
- **Alur wajib (GPU maupun CPU/`SwiftShader`):**
  1. `npm run build && npx vite preview --port 4173 --host 127.0.0.1`
  2. Edit `STORYBOARD.shots` di `scripts/capture-reels.mjs` (URL default `http://127.0.0.1:4173/?clean=1&hq=1`).
  3. `node scripts/capture-reels.mjs --keyframes-only`, lalu `node scripts/capture-reels.mjs`.
- **Tes gagal:** jika skrip berisi `new THREE.Scene`/`BoxGeometry` atau keyframe tampak kotak/pixel seperti Minecraft -> batalkan dan pakai `scripts/capture-reels.mjs`.
- **Referensi lanjutan (buka hanya jika perlu):** `CLAUDE.md`, `WORLD_MAP.md`, `CINEMATOGRAPHY.md`, `README.md`, `src/scene/assetRegistry.ts`.
