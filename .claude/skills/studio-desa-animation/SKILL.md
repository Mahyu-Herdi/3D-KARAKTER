---
name: studio-desa-animation
description: Standar wajib animasi karakter 3D, pose, staging, gerak sekunder, lip-sync, dan anti-kliping untuk seluruh karakter dan kendaraan di Studio Desa. Gunakan setiap kali membuat, memodifikasi, atau merekam animasi, pose, stunt, transisi gerak, maupun adegan cerita.
---

# Studio Desa Animation Skill (Anti-Kaku & Anti-Burik)

Gunakan skill ini **setiap kali** membuat atau mengubah animasi, pose, transisi, blocking karakter, ekspresi wajah, interaksi alat, atau cutscene di repositori ini.

**Target Kualitas:** Setiap karakter harus terasa memiliki **berat badan, keseimbangan, emosi, napas, dan gesekan fisik nyata** — tidak pernah kaku seperti patung, melayang, *moonwalk*, atau saling tembus.

---

## 1. API Existing yang Wajib Dipakai (Jangan Buat Ulang)

Semua animasi wajib terhubung ke modul existing di `src/scene/assetRegistry.ts`:

| Kebutuhan | Modul | Simbol Utama |
| --- | --- | --- |
| Rantai kinematik & stunt | `src/scene/characters/shared/humanMotion.ts` | `createHumanMotionState`, `evaluateKineticChain`, `stepLandingSquash`, `computeStuntKinematics`, `blendExpressionParams`, `PAIN_EXPRESSION`, `STEALTH_EXPRESSION` |
| Pegas gerak sekunder (rambut/kain/ayunan) | `src/scene/characters/shared/smoothHelpers.ts` | `createSecondarySpringState`, `stepSecondarySpring` |
| IK lengan 2-tulang & grip jari | `src/scene/characters/shared/smoothHelpers.ts` | `solveTwoBoneArmIK`, `poseHandAndWrist`, `HandGripStyle` |
| Deformasi rok/gamis (Risma) | `src/scene/characters/shared/smoothHelpers.ts` | `computeSkirtClothDeform`, `SkirtLegPose` |
| Deformasi sarung (Budi, Nek Din, Wa Limah) | `src/scene/characters/shared/sarungHelpers.ts` | `createSarungStrideUpdater`, `createSarungOuterGeometry` |
| Kontrak rig & penamaan sendi | `src/scene/characters/shared/rigContract.ts` | `normalizeCharacterRig`, `CHARACTER_RIG_CONTRACT.md` |
| Tanah, air, atap & gundukan | `src/scene/world/studioCollision.ts` | `getStudioGroundY`, `isOnWalkableGround`, `isInsideRumahBesar` |
| Kolisi dinding/pohon/hewan/karakter | `src/scene/world/studioCollision.ts` | `resolveStudioMove`, `syncCharacterObstacles`, `resolveCharacterPairOverlaps`, `getCharacterCollisionRadius`, `getCharacterCollisionHeight` |
| Angin lingkungan | `src/scene/world/lokasiMaterials.ts` | `GlobalWindState` |

---

## 2. 12 Prinsip Animasi Klasik (Diterapkan ke Three.js)

1. **Squash & Stretch (Volume Tetap):**
   - Pakai `stepLandingSquash` saat mendarat dari lompat, jatuh, atau stunt (`salto`, `kepeleset`).
   - Saat sumbu `Y` memampat (`0.88–0.94`), kompensasi ringan pada `X/Z` agar volume tubuh tidak tampak mengkerut seperti kertas.
2. **Anticipation (Ancang-ancang):**
   - Sebelum aksi besar (melompat, melempar, menoleh cepat, berlari, mengayunkan alat, memukul), selalu beri gerakan berlawanan selama `0.10–0.25 detik` (tekuk lutut, tarik bahu/tangan ke belakang, condongkan torso).
3. **Staging (Siluet Jelas):**
   - Pose tubuh dan tangan harus langsung terbaca bahkan jika dilihat sebagai siluet hitam.
   - Hindari tangan menempel rata di depan dada menutupi wajah atau saling menyilang tanpa alasan; pisahkan lengan sedikit dari torso untuk keterbacaan aksi.
4. **Straight Ahead vs Pose-to-Pose:**
   - Rancang pose kunci (*key poses*: Start -> Anticipation -> Contact -> Breakdown -> Peak -> Follow-Through -> Settle) terlebih dahulu, lalu biarkan spring & noise organik mengisi detail kecilnya.
5. **Follow-Through & Overlapping Action:**
   - Anggota tubuh tidak pernah berhenti di frame yang sama. Urutan keterlambatan (*drag*): **Pinggul -> Dada/Bahu -> Kepala -> Lengan atas -> Siku -> Pergelangan/Jari -> Rambut/Hijab/Sarung/Gamis**.
   - Gunakan `createSecondarySpringState` + `stepSecondarySpring` dengan *offset fase* `0.06–0.18 detik` pada ujung kain/rambut/tali tas.
6. **Slow In & Slow Out (Easing Halus):**
   - **DILARANG** memakai interpolasi linear patah untuk rotasi sendi, kamera, atau perpindahan pose.
   - Gunakan *critically damped lerp* (`damp` berbasis `exp(-k * dt)`), `smoothstep`, atau kurva `evaluateKineticChain` agar percepatan/perlambatan selalu terasa berbobot.
7. **Arcs (Lintasan Melengkung):**
   - Ayunan lengan, langkah kaki, lemparan objek, dan gelengan kepala harus bergerak membentuk **busur lengkung (arc)**, bukan garis lurus robotik.
8. **Secondary Action (Aksi Pendukung):**
   - Saat karakter bicara atau berjalan, tambahkan mikro-aksi alami: kedip mata, menggeser tumpuan berat badan, sedikit ayunan jari, pandangan melirik lawan bicara, dan napas halus di dada/bahu.
9. **Timing & Weight (Ritme & Berat Badan):**
   - Sesuaikan tempo dengan massa & usia karakter di Studio Desa (`EXPLORE_HUMAN_SCALE = 0.52`):
     - **Anak-anak (Zezen, Dek Dun):** ayunan lebih lincah, step frekuensi lebih cepat, rebound lebih ringan.
     - **Dewasa muda (Bayu, Risma, Om Yek, Cek Dan):** tempo seimbang, ayunan bahu/pinggul natural.
     - **Orang tua / sepuh (Nek Din, Wa Limah):** langkah lebih pendek, tempo lebih tenang, *posture* sedikit membungkuk ramah, inersia lebih lembut.
     - **Karakter seram (`horrorCharacters.ts`):** jeda *uncanny* (diam singkat lalu akselerasi tak wajar atau melayang stabil tanpa ayunan manusia normal).
10. **Exaggeration (Ekspresi Terukur):**
    - Ekspresi komedi/kaget (`surprised`, `kepeleset`, `jatuh_sakit`) boleh dilebihkan `10–25%` agar terbaca jelas di layar HP `9:16`, tapi tetap jaga batas sendi anatomis agar bahu/lutut tidak patah/terpelintir.
11. **Solid Drawing / Anatomi 3D:**
    - Selalu jaga *balance line* (pusat gravitasi di antara atau tepat di atas kaki tumpuan).
    - Jangan memutar lutut/siku ke arah yang mustahil secara anatomis (*hyperextension*).
12. **Appeal (Daya Tarik Hidup):**
    - Beri asimetri halus pada pose diam (*contrapposto*): satu kaki sedikit maju, pinggul miring `2°–4°`, bahu kompensasi berlawanan, kepala sedikit menoleh (`3°–8°`), kedua tangan tidak dalam sudut kembar identik.

---

## 3. Standar Pose, Siklus Gerak & Transisi

### A. Pose Diam (`idle`) — Jangan Pernah Statis
- **Napas:** gelombang lambat (`0.22–0.32 Hz`) pada dada (`+Y` & sedikit rotasi `X`), bahu terangkat sangat halus (`±0.008–0.015`).
- **Tumpuan Berat (Weight Shift):** ayunan lateral sangat halus (`0.08–0.14 Hz`) antara kaki kiri/kanan.
- **Tangan & Jari:** jangan mengepal kaku atau lurus papan; gunakan `poseHandAndWrist(..., 'relaxed')` dengan jari melengkung lembut asimetris.
- **Kepala & Pandangan:** *micro-look* berkala (`±3°–6°`) dan kedip mata tidak teratur (`2.5–5.5 dtk` sekali, durasi `0.12–0.18 dtk`).

### B. Siklus Jalan & Lari (Anti-Moonwalk & Anti-Floating)
- Kecepatan langkah (`stride phase`) **WAJIB dikunci** ke kecepatan perpindahan posisi dunia (`dx, dz`), bukan konstanta tetap yang tidak sinkron dengan kecepatan jalan.
- **Fase kontak wajib jelas:** *Heel strike -> Weight down (passing low) -> Toe push-off -> High arc recovery*.
- **Bobbing pinggul:** naik-turun **2× frekuensi langkah** (terendah saat kaki menahan beban penuh, tertinggi saat satu kaki melintas di tengah).
- **Counter-rotation:** saat kaki kanan maju, pinggul sedikit berputar kiri dan dada/bahu kanan berayun berlawanan (`±6°–12°`) agar tidak tampak seperti robot balok.
- **Jejak Tanah Wajib:** setiap frame hitung `groundY = getStudioGroundY(x, z, curY)` dan tempelkan `contactShadow` tepat di permukaan tanah/lantai agar karakter tidak melayang maupun tenggelam.

### C. Duduk, Jongkok, Menunduk & Bangkit
- Saat duduk atau jongkok, geser pinggul sedikit ke belakang sebelum turun (jaga titik berat), tekuk lutut dan engkel mengikuti sudut alami, dan **selalu jalankan updater kain/sarung** (`createSarungStrideUpdater` / `computeSkirtClothDeform`) agar paha & lutut tidak menembus sarung atau gamis.
- Saat memegang tanah/benda rendah, arahkan pandangan kepala terlebih dahulu `0.10–0.18 dtk` sebelum torso ikut menekuk.

### D. Interaksi Alat, Kendaraan & Stunt
- **Pegangan tangan:** wajib gunakan `solveTwoBoneArmIK` + `poseHandAndWrist` dengan style grip sesuai objek (`'pistol'`, `'twoHandRifle'`, `'twoHandTool'`, `'handlebar'`, `'remote'`, `'punch'`, `'openReach'`, `'wave'`, `'sprint'`).
- **Hindari telapak tembus gagang:** cek jarak `palmAnchor` ke grip properti (kapak, palu, pancing, cangkul, setang Scoopy/sepeda).
- **Stunt & Reaksi:** pakai `computeStuntKinematics` untuk `salto`, `lempar`, `kepeleset`, `jatuh_sakit`, `sembunyi`, dan `breakdance`. Jangan mengarang rotasi Euler liar yang bikin sendi terlepas.
- **Transisi antar state:** selalu *crossfade / blend* antar pose (`0.12–0.30 dtk` untuk aksi cepat, `0.30–0.50 dtk` untuk kembali ke idle) agar tidak terjadi *popping* 1 frame.

---

## 4. Blocking, Posisi & Anti-Tabrakan Antar Karakter

- **Jarak Percakapan Alami:**
  - Dialog santai 2 karakter: `0.9–1.5 m` (skala Studio Desa) dengan sudut hadap `25°–45°` terbuka ke kamera (*open cheat-out*, jangan saling membelakangi kamera penuh).
  - Adegan kelompok (3–5 karakter): susun **segitiga / busur setengah lingkaran berlapis kedalaman** — hindari baris lurus kaku seperti foto paspor atau karakter belakang tertutup penuh karakter depan.
- **Kolisi Wajib Aktif:**
  - Setiap tick update posisi, daftarkan posisi karakter lewat `syncCharacterObstacles(...)`.
  - Gerakkan karakter melewati `resolveStudioMove(...)` untuk menghormati dinding, pintu, pohon, sungai, dan hewan.
  - Jalankan `resolveCharacterPairOverlaps(...)` agar bahu/badan karakter tidak saling tembus saat berpapasan atau berkerumun.
- **Aturan Mata & Kepala saat Dialog:**
  - Arahkan mata & sedikit rotasi kepala karakter ke tinggi **mata lawan bicara** (`target.y`), bukan lurus ke depan kosong.
  - Hindari 2 karakter menatap kamera tepat bersamaan tanpa alasan cerita (*breaking 4th wall*).

---

## 5. Akting Wajah, Kedip & Lip-Sync

- **Hierarki Wajah:** mata memimpin -> alis ikut -> kepala menyusul -> mulut/rahang berbicara.
- **Kedip Alami:** gunakan interval acak (bukan tepat tiap 3.0 detik). Saat menoleh cepat (> `35°`), picu **kedip transisi** otomatis agar tampak realistis.
- **Lip-Sync:**
  - Cocokkan bukaan rahang/mulut dengan ritme suku kata dan penekanan emosi; sisakan jeda tutup rapat singkat pada konsonan bibir (`m/b/p`).
  - Saat dialog diam, kembalikan bibir lembut ke ekspresi dasar (bukan terbuka menggantung).
- **Ekspresi Emosi:** gunakan `blendExpressionParams` dengan `PAIN_EXPRESSION` / `STEALTH_EXPRESSION` atau preset ekspresi scene (`normal`, `happy`, `angry`, `surprised`, dll.) — jangan loncat ekspresi 0->1 dalam satu frame.

---

## 6. Disiplin Waktu & Frame-Rate (Anti-Animasi Patah / Burik)

- **Delta-Time Aman:** selalu batasi `dt = Math.min(Math.max(rawDt, 0.001), 0.05)` agar tidak ada lompatan pose saat tab lag atau saat capture frame.
- **Deterministic Frame-Stepping untuk Render Video:** saat merekam video lewat headless browser / script capture, majukan simulasi dengan langkah waktu tetap (`dt = 1 / 30` atau `dt = 1 / 60`) per frame gambar — jangan mengandalkan *wall-clock* `Date.now()` yang bisa melompat dan menghasilkan animasi tersendat/patah.
- **Kualitas Motion:** pada adegan aksi cepat (Scoopy ngebut, lari, salto), preferensi **`60 FPS`** agar gerakan tetap mulus tanpa patah-patah.

---

## 7. Daftar Kesalahan Umum yang Wajib Dihindari

| Kesalahan | Dampak | Perbaikan Wajib |
| --- | --- | --- |
| Pose *T-pose* / tangan kembar simetris | Terlihat seperti patung manekin | Gunakan *contrapposto*, asimetri bahu/jari, dan napas halus |
| Linear lerp / `dt` tidak di-clamp | Gerakan patah, loncat saat lag | Gunakan `damp` eksponensial, `evaluateKineticChain`, dan clamp `dt <= 0.05` |
| Kecepatan langkah tidak sinkron jarak | Kaki meluncur (*moonwalk*) | Kunci fase langkah ke kecepatan gerak aktual (`hypot(vx, vz)`) |
| Tidak memanggil `getStudioGroundY` | Kaki melayang atau tenggelam tanah | Clamp Y dan tempelkan `contactShadow` setiap frame |
| Tidak memanggil `resolveCharacterPairOverlaps` | Karakter saling tembus saat lewat | Aktifkan `syncCharacterObstacles` + `resolveCharacterPairOverlaps` |
| Lupa deformasi sarung/gamis | Lutut menembus kain saat jalan/duduk | Wajib update `createSarungStrideUpdater` / `computeSkirtClothDeform` |
| Semua sendi berhenti serentak | Terasa kaku seperti robot | Beri *follow-through* & spring lag `0.06–0.18 dtk` pada kepala/tangan/kain/rambut |
| Wajah kosong tanpa kedip/pandangan | Karakter terlihat mati | Aktifkan kedip acak, arah pandang ke lawan bicara, dan lip-sync |
| Pergelangan/jari lurus kaku saat pegang alat | Alat terlihat menempel palsu | Pakai `solveTwoBoneArmIK` + `poseHandAndWrist` sesuai `HandGripStyle` |

---

## 8. Checklist QA Animasi Sebelum Final

- [ ] Apakah semua karakter yang tampil aktif bernapas, berkedip acak, dan punya tumpuan berat badan (*contrapposto*)?
- [ ] Apakah gerak punya *anticipation*, *arc*, *easing* halus, dan *follow-through* (rambut/hijab/sarung/gamis)?
- [ ] Apakah kaki menempel tanah tanpa melayang/tenggelam/`moonwalk`, dan `contactShadow` tepat di permukaan?
- [ ] Apakah sarung (Budi, Nek Din, Wa Limah) dan gamis (Risma) bersih tanpa ditembus paha/lutut?
- [ ] Apakah pegangan alat/setang memakai 2-bone IK + pose jari yang pas tanpa menembus mesh?
- [ ] Apakah karakter tidak saling tembus dan jarak dialog/blocking terbuka ke kamera?
- [ ] Apakah ekspresi wajah, arah pandang, dan lip-sync nyambung dengan aksi/dialog?
- [ ] Apakah animasi tetap halus dan konsisten dengan `dt` tetap (`1/30` atau `1/60`) saat dirender ke video?
