# CLAUDE.md — Panduan Wajib Proyek Studio Desa 3D

Saat bekerja di repositori ini, **patuhi semua aturan di bawah ini tanpa kecuali**.

## 0. Mulai di Sini — Alur Wajib 1-2-3 Membuat Video / Screenshot
**Catatan penting sebelum mulai:**
- Judul lama `"Karakter Voxel 3D"` di `metadata.json` hanyalah **nama historis** — **bukan** izin membuat karakter kotak atau scene Minecraft/Roblox. Aset asli repo adalah karakter & dunia **Studio Desa 3D** yang halus.
- Folder `src/scene/export/` hanya untuk fitur tombol Unduh di UI aplikasi, **bukan** cara membuat video.
- **DILARANG** membuat file `.html`/`.js`/`.mjs` baru yang merakit `new THREE.Scene` atau `new THREE.BoxGeometry`.

Ikuti 3 langkah ini:

1. **Build & jalankan preview statis** (jangan pakai `npm run dev` untuk capture karena puluhan request ESM bisa memicu `Rate exceeded.` atau timeout):
   ```bash
   npm run build
   npx vite preview --port 4173 --host 127.0.0.1
   ```
2. **Edit hanya `STORYBOARD.shots` di `scripts/capture-reels.mjs`**, lalu jalankan ke URL `http://127.0.0.1:4173/?clean=1&hq=1`.
   - Query `hq=1` memaksa `antialias`, `shadowMap`, dan `colorGrading` penuh tetap aktif meskipun berjalan di CPU/software GL (`SwiftShader`/`llvmpipe`).
   - Buka `WORLD_MAP.md` terlebih dahulu untuk koordinat akurat, daftar enum valid, dan signature lengkap `window.__studioCapture`.
   - Untuk mengatur posisi karakter/kendaraan gunakan `setExploreTransform(x, z, yawRad?, y?)`; untuk pintu rumah gunakan `setDoorOpen(doorId, open)` lalu `stepFrame` ~30 frame agar animasi selesai.
3. **Cek keyframe PNG dulu, baru encode MP4** (`--keyframes-only` lalu render penuh ke `MP4` `libx264`, `CRF 16–18`, `yuv420p`, `bt709`).

### Tes Gagal Otomatis (Batalkan & Ulangi Jika Terjadi)
- Skrip buatanmu berisi `new THREE.Scene`, `new THREE.BoxGeometry`, atau scene Three.js mandiri -> **SALAH**, pakai `scripts/capture-reels.mjs`.
- Keyframe terlihat kotak/pixel ala Minecraft, tanah hijau kotak-kotak, atau ikan/bambu balok -> **SALAH**, kamu tidak menangkap aplikasi Studio Desa asli.

### Dilarang Fallback Mandiri — Jika Gagal X, Lakukan Y
| Kendala | Yang Wajib Dilakukan |
| --- | --- |
| Muncul `Rate exceeded.` / putih saat load dev server | Pindah ke hasil build: `npm run build && npx vite preview --port 4173 --host 127.0.0.1` |
| `playwright` atau `ffmpeg` tidak tersedia di mesin | **STOP dan beri tahu user** apa yang kurang. **DILARANG** bikin HTML/video mandiri sebagai pengganti. |
| Tidak ada GPU (`rawSoftwareGl === true`) | **TETAP LANJUT RENDER** memakai CPU/software GL (`SwiftShader`) dengan **`?clean=1&hq=1`** agar `antialias` dan `shadowMap` tetap penuh (lebih lambat per frame, tetapi tetap memakai aset repo & hasil final tetap tajam). **DILARANG** berhenti atau bikin HTML mandiri. |
| Karakter/kendaraan tidak berpindah ke titik shot | Panggil `setExploreMode(true, actorId)` lalu `setExploreTransform(x, z, yawRad)` dan `stepFrame(1 / 60)`. |
| Pintu rumah masih tertutup di frame pertama | Panggil `setDoorOpen('front' | 'bedroom' | 'toilet', true)` lalu `stepFrame(1 / 60)` ~30 kali. |
| Storyboard butuh >1 karakter aktif bergerak bersamaan | API `window.__studioCapture` saat ini mengontrol 1 aktor jelajah per waktu (`exploreMode`). Gunakan potongan shot/OTS atau minta persetujuan user untuk menambah kontrol multi-karakter di `characterScene.ts` — **jangan** bikin scene baru. |
| File aset tidak ditemukan di root `src/scene/` | Salinan duplikat lama di root `src/scene/` sudah dihapus. Pakai folder aktif di bagian 1 atau impor dari `src/scene/assetRegistry.ts`. |

---

## 1. Wajib Gunakan Aset & Lokasi Existing (Jangan Buat dari Nol)
- **DILARANG** membuat ulang karakter kotak/sederhana, rumah tiruan, sawah baru, atau kendaraan placeholder.
- **SELALU** impor dan gunakan ulang lokasi, karakter, properti, gerak, dan kolisi yang sudah tersedia.
- Pintu masuk utama aset: `src/scene/assetRegistry.ts` (peta folder lengkap ada di `README.md`).

### Daftar Karakter Utama (1 folder = 1 karakter)
- **Bayu:** `src/scene/characters/bayu/buildBayu.ts` (`buildSmoothBayuRigParts`)
- **Risma:** `src/scene/characters/risma/buildRisma.ts` (`buildSmoothRismaRigParts`)
- **Zezen:** `src/scene/characters/zezen/buildZezen.ts` (`buildSmoothZezenRigParts`)
- **Dek Dun:** `src/scene/characters/dekdun/buildDekDun.ts` (`buildSmoothDekDunRigParts`)
- **Om Yek:** `src/scene/characters/omyek/buildOmYek.ts` (`buildSmoothOmYekRigParts`)
- **Budi:** `src/scene/characters/budi/buildBudi.ts` (`buildSmoothBudiRigParts`)
- **Nek Din:** `src/scene/characters/nekdin/buildNekDin.ts` (`buildSmoothNekDinRigParts`)
- **Cek Dan:** `src/scene/characters/cekdan/buildCekDan.ts` (`buildSmoothCekDanRigParts`)
- **Wa Limah:** `src/scene/characters/walimah/buildWaLimah.ts` (`buildSmoothWaLimahRigParts`)
- **Karakter Seram:** `src/scene/characters/horror/horrorCharacters.ts` (`buildHorrorGroup`)

### Lokasi Dunia & Properti Existing (Jalur Folder Aktif)
- **Studio Desa & Sawah:** `src/scene/world/lokasiGroup.ts` (`buildLokasiGroup`) & `src/scene/world/lokasiStudio.ts` (`buildUnifiedLokasiStudio`).
- **Rumah Besar, Kebun & Ikan Sungai:** `src/scene/world/rumahBesar.ts`, `src/scene/world/kebunTanaman.ts`, `src/scene/world/riverFish.ts`.
- **Properti & Kendaraan:**
  - Scoopy: `src/scene/props/scoopy/scoopyProp.ts` (`buildScoopyProp`)
  - Sepeda: `src/scene/props/sepeda/sepedaProp.ts` (`buildSepedaProp`)
  - Alat Jelajah (kapak, palu, obeng, bor, teropong, gergaji, lem, lakban, tangga, pancing, timba, tas camping): `src/scene/props/explore-tools/exploreTools.ts`
  - Armada (UFO, roket, astronot, robot): `src/scene/props/armada/armadaGroup.ts` (`buildArmadaGroup`)
  - Senjata: `src/scene/props/senjata/senjataGroup.ts` (`buildSenjataGroup`)
  - Pertanian & Kuliner Desa (termasuk `ikan_jagung_bakar`): `src/scene/props/tani/taniGroup.ts` (`buildTaniGroup`)

## 2. Skala, Rig, Gerak & Kolisi
- Skala manusia di Studio Desa: `EXPLORE_HUMAN_SCALE = 0.52` (`EXPLORE_SCOOPY_SCALE = 0.74`).
- Gunakan kontrak penamaan rig di `src/scene/characters/shared/CHARACTER_RIG_CONTRACT.md` (`normalizeCharacterRig`).
- Gunakan kinematika gerak manusia & stunt existing di `src/scene/characters/shared/humanMotion.ts`.
- Gunakan helper sarung/kain existing di `src/scene/characters/shared/sarungHelpers.ts` & `smoothHelpers.ts` agar kaki tidak tembus sarung atau gamis.
- Gunakan sistem kolisi di `src/scene/world/studioCollision.ts`:
  - `getStudioGroundY(x, z, curY)` untuk menjejak tanah/gundukan/atap/air.
  - `resolveStudioMove(...)` untuk bergerak melewati dinding, pintu, pohon, hewan, dan **antar karakter**.
  - `syncCharacterObstacles(...)` & `resolveCharacterPairOverlaps(...)` agar karakter tidak saling tembus saat berpapasan.
- Jaga backward compatibility dan data pengguna (`localStorage` key `erbea_customizer_v1` tidak boleh diubah/dihapus).

## 3. Wajib Ikuti Suasana Waktu, Langit & Cuaca Existing
- **DILARANG** mengganti background menjadi warna polos atau pencahayaan datar yang memutus mood Studio Desa.
- Selalu gunakan sistem langit, waktu, dan atmosfer existing:
  - `src/scene/rendering/skyAtmosphere.ts` — gradien langit, awan prosedural bergerak, matahari & halo, serta sinkronisasi warna `scene.fog`.
  - `src/scene/rendering/colorGrading.ts` — post-processing & color grading.
  - `src/scene/characterScene.ts` — siklus waktu **`siang` / `sore` / `malam`** (`setTimeOfDay` & `setAutoCycle`), preset fog/cahaya, bintang malam, dan lampu otomatis kendaraan.
  - `src/scene/world/lokasiStudio.ts` — `rumahBesar.setAtmosphere(wSiang, wSore, wMalam)` dan angin dedaunan/padi (`GlobalWindState` di `src/scene/world/lokasiMaterials.ts`).
- Saat ini proyek belum memiliki partikel hujan/petir bawaan; jika cerita membutuhkan hujan atau badai, **tambahkan di atas sistem langit/fog/angin existing** (gelapkan awan, pertebal kabut, tambah intensitas angin) tanpa merusak preset Siang/Sore/Malam.

## 4. Wajib Patuhi Super Cinematography (`CINEMATOGRAPHY.md`)
- Sebelum membuat adegan kamera, preset angle, cutscene, storyboard, atau video Reels `9:16` / `16:9`, **WAJIB baca dan ikuti `CINEMATOGRAPHY.md`**.
- **DILARANG** membuat shot monoton yang hanya *zoom in/out* atau *dolly in/out* lurus.
- Gunakan kombinasi sudut nyata (`Establishing 3/4` dengan parallax foreground, `Lateral Truck`, `Arc Orbit`, `OTS`, `Low-Angle Hero`, `Crane/Pedestal Reveal`, `MCU/CU 3/4`, `Dutch Angle` seperlunya), ditambah 1–2 shot kreatif (*frame-within-a-frame*, *reveal wipe* pohon/kusen, refleksi sungai, POV alat, atau *match-cut* gerak).
- Jaga **simetri & kerapian frame**, aturan `30°` & `180°`, bidik tinggi dada/mata karakter, dan pakai FOV natural (`30°–54°`).
- **Wajib Anti-Burik & QA Keyframe:** render pada resolusi native (`1080×1920` untuk `9:16` atau `1920×1080` untuk `16:9`), `30/60 FPS`, kualitas encoding tinggi (`CRF 16–18`, `yuv420p`, `bt709`), gunakan `?clean=1&hq=1` agar `antialias` + `shadowMap` aktif baik di GPU maupun CPU (`SwiftShader`), dan periksa screenshot keyframe tiap shot sebelum render final.

## 5. Wajib Jaga Dunia Hidup, Karakter Alami & Material Realistis
- **Jangan dunia kosong:** selalu tampilkan lingkungan Studio Desa lengkap (`lokasiFloraFauna.ts`, `lokasiWildlife.ts`, `riverFish.ts`, `kebunTanaman.ts`, `rumahBesar.ts`, properti desa/tani, serta angin daun/padi `GlobalWindState`).
- **Jangan karakter seperti patung:** aktifkan napas halus, kedip mata, tumpuan berat badan, tolehan kepala, ayunan sekunder rambut/kain/sarung/gamis (`smoothHelpers.ts`, `sarungHelpers.ts`), lip-sync saat bicara, reaksi ekspresi/stunt (`humanMotion.ts`), IK tangan, dan `contactShadow` menempel tanah.
- **Jangan material terasa plastik:** dilarang memakai `MeshBasicMaterial` polos untuk kulit/kain/tanah/kayu/tembok/atap. Pakai `src/scene/rendering/proceduralMaps.ts` dan `src/scene/rendering/pbrWeathering.ts` serta aktifkan `colorGrading.ts`.

## 6. Dokumen & Skill Referensi
- **Peta Koordinat, Enum Valid & API `window.__studioCapture`:** `WORLD_MAP.md`
- **Template Capture Siap Pakai:** `scripts/capture-reels.mjs`
- **Animasi, Pose, Blocking & Anti-Kliping:** `.claude/skills/studio-desa-animation/SKILL.md`
- **Screenshot, Cover & Video Instagram Anti-Burik:** `.claude/skills/studio-desa-ig-capture/SKILL.md`

## 7. Standar Kode & UI
- Gunakan TypeScript & Tailwind CSS yang bersih; dilarang menambah dependency berat tanpa alasan kuat.
- Dilarang memakai emoji di UI. Gunakan ikon Lucide yang konsisten dan dukung dual Light/Dark mode.
- Selalu jalankan validasi build & typecheck (`npm run build` dan `npm run lint`) setelah mengubah kode.
- Jelaskan hasil dengan bahasa Indonesia yang singkat, jelas, dan langsung ke inti.
