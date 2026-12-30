# Peta Struktur Repo — Studio Desa 3D

> **Wajib untuk AI:** Jangan bikin scene Three.js baru atau karakter kotak/Minecraft (`new THREE.Scene` / `BoxGeometry`). Untuk membuat video atau screenshot, jalankan `npm run build && npx vite preview --port 4173 --host 127.0.0.1`, edit hanya `STORYBOARD.shots` di `scripts/capture-reels.mjs`, lalu arahkan ke `http://127.0.0.1:4173/?clean=1&hq=1` (aman di CPU/`SwiftShader` maupun GPU). Nama lama `"Karakter Voxel 3D"` di `metadata.json` hanyalah nama historis proyek.

Dokumentasi ringkas agar manusia maupun AI langsung tahu lokasi tepat setiap karakter, properti, dunia, dan modul UI tanpa perlu menebak.

- **`AGENTS.md`** — Pintu masuk singkat wajib untuk semua AI (aturan anti-Minecraft & alur capture 3 langkah).
- **`CLAUDE.md`** — Aturan wajib agar AI selalu memakai lokasi Studio Desa, seluruh karakter, properti, dan sistem kolisi existing.
- **`CINEMATOGRAPHY.md`** — Standar Super Cinematography untuk seluruh shot, sudut kamera, komposisi, simetri, anti-burik video, dan pergerakan 3D (bukan sekadar zoom/dolly lurus).
- **`.claude/skills/studio-desa-animation/SKILL.md`** — Skill wajib animasi karakter (12 prinsip animasi, siklus jalan/lari, staging/blocking, IK pegangan alat, sarung/gamis, lip-sync, & QA gerak).
- **`.claude/skills/studio-desa-ig-capture/SKILL.md`** — Skill wajib screenshot, cover/thumbnail, safe zone Instagram (`9:16` / `4:5` / `3:4` / `1:1`), encoding FFmpeg anti-burik, & QA visual.
- **`WORLD_MAP.md`** — Peta koordinat asli Studio Desa, `baseHipY` karakter, daftar enum/ID valid (`types.ts`), mode `?clean=1&hq=1` + `window.__studioCapture`, dan contoh storyboard Reels `9:16`.
- **`scripts/capture-reels.mjs`** — Template skrip capture siap pakai (Playwright + FFmpeg, mendukung fallback CPU/`SwiftShader`).
- **`src/scene/assetRegistry.ts`** — Satu pintu import untuk seluruh karakter, properti, dunia, gerak, dan kolisi.

## Inti Aplikasi
- `src/App.tsx` — Entry UI utama, state karakter/mode jelajah, dan penghubung ke scene 3D.
- `src/components/TopNav.tsx` — Bar atas (pemilih karakter/kelompok, tema, reset kamera, unduh HTML).
- `src/components/ControlDock.tsx` — Dock bawah HP & PC (menu grid karakter, alat jelajah, ekspresi, pose, waktu, sembunyikan dock).
- `src/components/ExploreHud.tsx` — Kontrol analog, stance, gerak khusus/stunt, dan prompt interaksi saat mode jelajah.
- `src/components/CustomizerPanel.tsx` — Panel kustomisasi warna baju, kulit, dan aksesori karakter.
- `src/scene/types.ts` — Kontrak tipe TypeScript global, daftar karakter, kelompok, properti, dan controller API.
- `src/scene/characterScene.ts` — Orkestrator scene Three.js utama, animasi runtime, IK lengan, ground clamp, dan mode jelajah.

## Karakter Utama (`src/scene/characters/`)
1 folder = 1 karakter lengkap.

| Karakter | Lokasi File | Export Utama |
| --- | --- | --- |
| Bayu | `src/scene/characters/bayu/buildBayu.ts` | `buildSmoothBayuRigParts` |
| Risma | `src/scene/characters/risma/buildRisma.ts` | `buildSmoothRismaRigParts` |
| Zezen | `src/scene/characters/zezen/buildZezen.ts` | `buildSmoothZezenRigParts` |
| Dek Dun | `src/scene/characters/dekdun/buildDekDun.ts` | `buildSmoothDekDunRigParts` |
| Om Yek | `src/scene/characters/omyek/buildOmYek.ts` | `buildSmoothOmYekRigParts` |
| Budi | `src/scene/characters/budi/buildBudi.ts` | `buildSmoothBudiRigParts` |
| Nek Din | `src/scene/characters/nekdin/buildNekDin.ts` | `buildSmoothNekDinRigParts` |
| Cek Dan | `src/scene/characters/cekdan/buildCekDan.ts` | `buildSmoothCekDanRigParts` |
| Wa Limah | `src/scene/characters/walimah/buildWaLimah.ts` | `buildSmoothWaLimahRigParts` |
| Seram (Pocong, Kuntilanak, dll.) | `src/scene/characters/horror/horrorCharacters.ts` | `buildHorrorGroup` |

### Helper Bersama Karakter (`src/scene/characters/shared/`)
- `smoothHelpers.ts` — Builder anatomi, wajah, tangan, kacamata, IK lengan 2-tulang, spring physics, dan deformasi kain/rok.
- `castSharedHelpers.ts` — Material kulit/kain/rambut, tali sandal, sandal selop, dan sneaker bersama.
- `sarungHelpers.ts` — Geometri sarung luar/dalam, rim, lipatan atas, dan deformasi langkah/duduk/jatuh (dipakai Budi, Nek Din, Wa Limah).
- `humanMotion.ts` — Rantai kinematik gerak manusia, stance, stunt (`salto`, `lempar`, `kepeleset`, `jatuh_sakit`, `sembunyi`, `breakdance`), dan ekspresi otomatis.
- `characterCustomizer.ts` — Penyimpanan kustomisasi (`localStorage` key: `erbea_customizer_v1`) dan palet warna/aksesori.
- `rigContract.ts` & `CHARACTER_RIG_CONTRACT.md` — Standar penamaan bagian rig (`Character_<id>`).

## Properti (`src/scene/props/`)
1 folder = 1 properti atau kelompok properti.

| Properti / Kelompok | Lokasi |
| --- | --- |
| Motor Scoopy | `src/scene/props/scoopy/scoopyProp.ts` |
| Sepeda | `src/scene/props/sepeda/sepedaProp.ts` |
| Alat Jelajah (kapak, palu, obeng, bor, teropong, gergaji, lem, lakban, tangga, pancing, timba, tas camping) | `src/scene/props/explore-tools/exploreTools.ts` |
| Armada (UFO, Roket, Astronot, Robot) | `src/scene/props/armada/armadaGroup.ts` |
| Senjata | `src/scene/props/senjata/senjataGroup.ts` |
| Pertanian Padi & Kuliner Desa (cangkul, sabit, traktor, drone, harvester, saung, sawah, `ikan_jagung_bakar`, dll.) | `src/scene/props/tani/` (`taniGroup.ts`, `taniMaterials.ts`, `taniPropsPart1.ts`, `taniPropsPart2.ts`) |
| Pangkalan Pesawat Angkasa ERBEA (lahan datar, landasan beton, marka, hanggar, pintu otomatis, menara pengawas, ruang perbaikan, papan nama, material konstruksi, peralatan servis, lampu & rambu) | `src/scene/props/pangkalan/` (`pangkalanGroup.ts`, `pangkalanMaterials.ts`, `pangkalanStructures.ts`, `pangkalanSupport.ts`) |

## Dunia & Studio Desa (`src/scene/world/`)
- `lokasiGroup.ts` & `lokasiStudio.ts` — Perakitan utama Studio Desa & Sawah.
- `lokasiPart1.ts`, `lokasiPart2.ts`, `lokasiMaterials.ts` — Geometri lahan, sawah, saung, gunung, dan material lingkungan.
- `lokasiFloraFauna.ts` & `lokasiWildlife.ts` — Pohon, tanaman, burung, bebek, dan fauna sekitar.
- `kebunTanaman.ts` — Kebun & gundukan tanah.
- `rumahBesar.ts` — Rumah utama (buka/tutup atap & pintu).
- `riverFish.ts` — Sistem ikan sungai untuk fitur memancing.
- `studioCollision.ts` — Tinggi permukaan tanah, air, gundukan, kolisi pohon/bangunan, dan interaksi pintu/tangga.

## Rendering & Atmosfer (`src/scene/rendering/`)
- `proceduralMaps.ts` — Peta normal/roughness prosedural untuk karakter.
- `pbrWeathering.ts` — Peta PBR prosedural untuk lingkungan.
- `skyAtmosphere.ts` — Langit dan pencahayaan siklus waktu (siang/sore/malam).
- `colorGrading.ts` — Post-processing & color grading.

## Export HTML Standalone (Khusus Tombol Unduh UI — Bukan untuk Render Video)
- `standaloneHtml.ts` — Export HTML mandiri dari tombol Unduh untuk 9 karakter utama dan Scoopy.
- `groupStandaloneHtml.ts` — Export HTML mandiri dari tombol Unduh untuk kelompok Seram, Armada, dan Senjata.
