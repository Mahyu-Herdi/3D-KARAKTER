# CLAUDE.md — Panduan Wajib Proyek Studio Desa 3D

Saat bekerja di repositori ini, **patuhi semua aturan di bawah ini tanpa kecuali**:

## 1. Wajib Gunakan Aset & Lokasi Existing (Jangan Buat dari Nol)
- **DILARANG** membuat ulang karakter kotak/sederhana, rumah tiruan, sawah baru, atau kendaraan placeholder.
- **SELALU** impor dan gunakan ulang lokasi, karakter, properti, gerak, dan kolisi yang sudah tersedia.
- Pintu masuk utama aset: `src/scene/assetRegistry.ts` (peta lengkap ada di `README.md`).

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

### Lokasi Dunia & Properti Existing
- **Studio Desa & Sawah:** `src/scene/world/lokasiGroup.ts` (`buildLokasiGroup`) & `src/scene/world/lokasiStudio.ts` (`buildUnifiedLokasiStudio`).
- **Rumah Besar & Ikan Sungai:** `src/scene/world/rumahBesar.ts`, `src/scene/world/riverFish.ts`.
- **Properti & Kendaraan:**
  - Scoopy: `src/scene/props/scoopy/scoopyProp.ts` (`buildScoopyProp`)
  - Sepeda: `src/scene/props/sepeda/sepedaProp.ts` (`buildSepedaProp`)
  - Alat Jelajah (kapak, palu, obeng, bor, teropong, gergaji, lem, lakban, tangga, pancing, timba, tas camping): `src/scene/props/explore-tools/exploreTools.ts`
  - Armada (UFO, roket, astronot, robot): `src/scene/props/armada/armadaGroup.ts` (`buildArmadaGroup`)
  - Senjata: `src/scene/props/senjata/senjataGroup.ts` (`buildSenjataGroup`)
  - Pertanian Padi: `src/scene/props/tani/taniGroup.ts` (`buildTaniGroup`)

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
- Jaga **simetri & kerapian frame** (simetri tengah rapi untuk hero/arsitektur atau *Rule of Thirds* untuk dialog, horizon rata `roll = 0°` kecuali Dutch sengaja, tanpa crop kepala/sendi canggung atau wajah tertutup objek), patuhi aturan `30°` & `180°`, bidik tinggi dada/mata karakter, dan pakai FOV natural (`30°–54°`).
- **Wajib Anti-Burik & QA Keyframe:** render pada resolusi native (`1080×1920` untuk `9:16` atau `1920×1080` untuk `16:9`), `30/60 FPS`, kualitas encoding tinggi (`CRF 16–18`, `yuv420p`), GPU `antialias` + `shadowMap` aktif (hindari software GL untuk render final), dan **periksa screenshot keyframe** tiap shot sebelum merender video final.

## 5. Wajib Jaga Dunia Hidup, Karakter Alami & Material Realistis
- **Jangan dunia kosong:** Selalu tampilkan lingkungan Studio Desa lengkap beserta kehidupan sekitarnya — gunakan `lokasiFloraFauna.ts` (`buildMixedFlora`, `buildDiverseFauna`), `lokasiWildlife.ts` (`buildFlyingBirdFlock`, `buildDuckFlock`), `riverFish.ts` (ikan sungai), `kebunTanaman.ts`, `rumahBesar.ts`, properti desa/tani, serta angin daun/padi (`GlobalWindState`). Pastikan latar depan, tengah, dan belakang selalu terisi organik.
- **Jangan karakter seperti patung:** Setiap karakter yang tampil wajib tetap hidup — aktifkan napas halus, kedip mata, perpindahan tumpuan berat badan, arah pandang/menoleh kepala, ayunan sekunder rambut/kain/sarung/gamis (`smoothHelpers.ts`, `sarungHelpers.ts`), lip-sync saat bicara, reaksi ekspresi/stunt (`humanMotion.ts`), serta penyesuaian pegangan tangan (2-bone IK) dan `contactShadow` menempel di permukaan tanah/lantai.
- **Jangan material terasa palsu/plastik:**
  - **DILARANG** memakai `MeshBasicMaterial` polos atau warna solid mengilap untuk kulit, kain, tanah, kayu, tembok, atau atap.
  - Selalu pakai peta prosedural & weathering existing: `src/scene/rendering/proceduralMaps.ts` (`fabric`, `denim`, `skin`, `hair`, `rubber`, `floor`) untuk karakter, dan `src/scene/rendering/pbrWeathering.ts` (`mud`, `grass`, `wood`, `thatch`, `plaster`, `genteng`, `ceramic`, `bamboo`, `stone`, `bark`, `waterRipple`) untuk lingkungan.
  - Jaga nilai roughness/metalness realistis (kulit & kain cenderung matte dengan `normalScale` halus, bukan licin seperti plastik), aktifkan `colorGrading.ts`, dan pastikan tidak ada permukaan yang terlihat melayang atau tembus.

## 6. Skill Khusus, Peta Koordinat & Mode Capture (Wajib Dibaca)
- **Peta Koordinat Asli, Enum Valid & Storyboard Referensi:** `WORLD_MAP.md` — wajib dibaca agar posisi karakter tidak menembus tembok/sungai, tidak mengarang enum (`pose`/`expression`/`timeOfDay`), dan mengikuti contoh storyboard asli.
- **Rekam / Screenshot Langsung dari App Asli (Jangan Bikin HTML Baru!):** buka URL dengan `?clean=1` untuk menyembunyikan seluruh HUD editor, lalu gunakan `window.__studioCapture` (`setCamera`, `setPaused`, `stepFrame`, `setTimeOfDay`, `setPose`, `setExpression`, `setTalking`, `setExploreMode`, `setExploreVehicle`, `setExploreProp`, `triggerExploreStunt`, `getInfo`).
- **Animasi, Pose, Blocking & Anti-Kliping:** `.claude/skills/studio-desa-animation/SKILL.md` — wajib diikuti setiap kali membuat/memodifikasi gerak, transisi pose, siklus jalan/lari, IK pegangan alat, deformasi sarung/gamis, ekspresi wajah, kedip, lip-sync, dan *fixed-step* `dt` saat render video.
- **Screenshot, Cover & Video Instagram Anti-Burik:** `.claude/skills/studio-desa-ig-capture/SKILL.md` — wajib diikuti setiap kali mengambil SS, membuat thumbnail/cover, atau merender video (`9:16` `1080×1920`, Feed `4:5` `1080×1350`, Profile Grid `3:4`, safe zone UI IG, sembunyikan HUD editor, `PNG` lossless & `MP4` `libx264` `CRF 16–18` `yuv420p` `bt709`).

## 7. Standar Kode & UI
- Gunakan TypeScript & Tailwind CSS yang bersih; dilarang menambah dependency berat tanpa alasan kuat.
- Dilarang memakai emoji di UI. Gunakan ikon Lucide yang konsisten dan dukung dual Light/Dark mode.
- Selalu jalankan validasi build & typecheck (`npm run build` dan `npm run lint`) setelah mengubah kode.
- Jelaskan hasil dengan bahasa Indonesia yang singkat, jelas, dan langsung ke inti.
