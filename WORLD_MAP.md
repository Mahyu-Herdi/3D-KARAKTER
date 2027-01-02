# WORLD_MAP.md — Peta Koordinat Asli, Enum Valid & Storyboard Referensi

Dokumen ini adalah **sumber fakta tunggal** agar AI (Claude atau lainnya) tidak menebak koordinat, tidak mengarang enum/ID, dan tidak membangun scene Three.js baru dari nol.

Seluruh angka dan ID di bawah diambil langsung dari kode aktual (`src/scene/world/studioCollision.ts`, `src/scene/world/lokasiStudio.ts`, `src/scene/world/kebunTanaman.ts`, `src/scene/types.ts`, dan `src/scene/characterScene.ts`).

---

## 1. Peta Koordinat Dunia Studio Desa (`x, z`)

Gunakan `window.__studioCapture.getGroundY(x, z, curY)` (atau `getStudioGroundY(x, z, curY)` di kode) untuk mendapatkan tinggi `y` tanah/lantai yang tepat — jangan menebak `y = 0` di atas bukit, jembatan, atau teras!

| Landmark / Area | Koordinat `(x, z)` | Catatan / Batas Aman |
| --- | --- | --- |
| **Rumah Utama Desa — Nek Din & Wa Limah (`HX, HZ`)** | `(17.8, -2.5)` | Lebar X: `10.65 .. 24.95`, Z: `-7.95 .. 2.95` (foto ruang tamu Nek Din & Wa Limah + papan nama teras) |
| **Pintu Utama Rumah Besar** | `(21.3, 2.8)` | Buka pintu via `setDoorOpen('front', true)` atau `setHouseRoofOpen(true)` untuk top-down |
| **Pintu Kamar Tidur** | `(18.5, -3.0)` | Buka via `setDoorOpen('bedroom', true)` |
| **Pintu Toilet** | `(11.8, -3.0)` | Buka via `setDoorOpen('toilet', true)` |
| **Spawn Depan Halaman Rumah** | `(21.3, 7.6)` | Titik aman terbuka di depan teras |
| **Stasiun Ikan & Jagung Bakar** | `(12.0, 5.05)` | Live prop `ikan_jagung_bakar` (`scale 1.08`, `rotation.y 0.42`) |
| **Teras / Pilar Depan** | `z ≈ 4.18 .. 4.62` | Bangku teras di dunia `(12.6..14.3, 3.42..3.98)` |
| **Pagar Bambu Halaman** | `(8.2, 5.4..8.4)` | Hindari menaruh karakter menempel pagar |
| **Lampu Halaman Depan** | `(13.8, 7.1)` & `(23.8, 7.1)` | Sumber cahaya hangat sore/malam |
| **Lampu Samping & Belakang** | `(9.2, -1.6)`, `(26.9, -0.4)`, `(14.2, -8.15)`, `(22.6, -8.15)` | Cocok untuk *rim light* malam |
| **Jembatan Bambu (Akses Desa)** | `(3.9, 2.85)` | Di atas parit drainase menuju halaman rumah |
| **Saung Sawah** | `(-8.4, -1.2)` | Terhubung batu pijakan dari pematang |
| **Pematang Utama** | `x ≈ -0.35 .. 0.6` | Mengikuti `getPematangCenterX(z)` (`z = -40 .. +16`) |
| **Kebun Jagung (3 fase tumbuh + bedeng siram)** | `x: 38..56, z: -8..6` | Papan nama `(39.5, 7.2)` |
| **Kebun Tebu** | Sekitar papan `(40.5, -8.6)` | Bagian `AreaKebunPertanianLengkap` |
| **Kebun Timun** | Sekitar papan `(38.5, -19.2)` | Rangka bambu huruf A |
| **Kebun Melon** | Sekitar papan `(38.5, -29.2)` | Hamparan jerami & melon |
| **Kebun Ubi** | Sekitar papan `(53.5, -19.2)` | Sulur rendah & umbi |
| **Kebun Labu** | Sekitar papan `(53.5, -29.2)` | Labu oranye & hijau |
| **Sungai Utama & Air Terjun** | Utara `(12, -65.5)` -> Timur `(75.8, 7.5)` -> Selatan `(21.2, 40.5)` -> Barat `(-85.0, 7.0)` | Cek jarak air via `getRiverSignedDist(x, z)` (`< 0` = air) |
| **Percabangan Utara / Bendungan** | `(12, -65.5)` -> `(-3.2, -62.0)` -> `(-54.0, -62.5)` | `NORTH_FORK_ANCHORS` |
| **Rumah Bayu, Zezen & Risma (2 Lantai)** | `(46.5, -64.5)` | L1: ruang tamu (foto bertiga), dapur, WC, kamar Zezen; L2: kamar Risma + balkon; terhubung jalan timur ke desa |
| **Studio ERBEA (Milik Bayu)** | `(57.5, -61.5)` | Sebelah pohon besar `(52.3, -62.5)`; PC, kamera tripod, sofa, TV, kasur, dapur, WC, kulkas, mesin cuci, jemuran |
| **Rumah Om Yek, Cek Dan, Dek Dun & Budi (2 Lantai — Keluarga Adik Bayu)** | `(-66.0, 7.5)` | Ujung barat sawah hijau; L1: 3 kamar (Cek Dan, Dek Dun, Budi), ruang tamu (TV, sound, PS, foto berempat), meja makan, dapur, kulkas, WC, mesin cuci, jemuran; L2: Kamar Om Yek + balkon keliling + tangga luar barat; parkir depan: Sepeda, NMax, Vario 160cc, Fazzio Pink; terhubung jalan selatan (`z ≈ 25.2`) |
| **Pangkalan ERBEA (Lahan Datar Selatan)** | Pusat `(21.2, 65.5)`, `x: -3.8..46.2`, `z: 48.5..84.5` | Tanah lapang datar (`y = 0.06`) di selatan Jembatan Sungai Desa |
| **Landasan Beton & Marka Parkir** | `x: 2.2..40.2`, `z: 50.5..79.5`, `ERBEA PAD-01` di `(13.2, 59.5)` | Lantai beton (`y = 0.115`), rambu landasan & lampu tepi |
| **Hanggar Pesawat Besar & Pintu Otomatis** | Pusat `(29.2, 70.0)`, gerbang hadap Utara di `z = 62.54` | Lebar dalam `14.2m × 14.4m`, lantai `y = 0.13`, pintu buka `10.6m × 4.6m` via `setHangarDoorOpen(true)` |
| **Menara Pengawas (Ruang Kaca + Radar)** | `(5.4, 70.5)` | Dek observasi `y = 6.9..9.1m`, atap `y = 9.42m` |
| **Ruang Perbaikan Pesawat** | `(36.0, 56.8)` | Kanopi servis, crane hoist, meja kerja & layar diagnostik |
| **Papan Nama `PANGKALAN ERBEA`** | `(14.2, 49.4)` | Monumen pintu masuk menghadap jalan jembatan (`rotY = 0.28`) |

### Area Interior Rumah Utama Desa — Nek Din & Wa Limah (Koordinat Dunia)
- **Ruang Tamu (Sofa / TV / Meja):** `x ≈ 12.3 .. 17.6`, `z ≈ -2.0 .. 1.5`
- **Ruang Makan (Meja Makan):** `x ≈ 21.0 .. 23.0`, `z ≈ -5.9 .. -4.9` (bukaan lengkung lebar di `z ≈ -3.0`)
- **Kamar Tidur (Kasur / Lemari):** `x ≈ 14.8 .. 19.1`, `z ≈ -7.2 .. -5.0`
- **Toilet (Kloset / Wastafel / Bak):** `x ≈ 11.0 .. 13.8`, `z ≈ -7.5 .. -4.6`

---

## 2. Skala Karakter & Tinggi Pinggul Asli (`baseHipY`)

Di Studio Desa gunakan **`EXPLORE_HUMAN_SCALE = 0.52`** (`EXPLORE_SCOOPY_SCALE = 0.74`).

| Karakter (`ExploreActorId`) | `baseHipY` (Rig Lokal) | Estimasi Tinggi Dunia (`×0.52`) | Catatan Peran |
| --- | --- | --- | --- |
| **Om Yek** (`omyek`) | `1.88` | Tinggi & lebar (dewasa) | Adik Bayu & paman Zezen, tinggal di L2 bersama Cek Dan, Dek Dun & Budi |
| **Bayu** (`bayu`) | `1.76` | Dewasa muda proporsional | Kaos ERBEA gelap + celana chino |
| **Cek Dan** (`cekdan`) | `1.76` | Dewasa muda sporty | Jersey merah + cargo hitam + fade hair |
| **Budi** (`budi`) | `1.72` | Dewasa ramah | Kopiah, baju koko, sarung songket Aceh |
| **Risma** (`risma`) | `1.66` | Dewasa ramping | Hijab sandstone + gamis terakota |
| **Nek Din** (`nekdin`) | `1.64` | Sepuh agak pendek | Kacamata, singlet, sarung kotak-kotak |
| **Wa Limah** (`walimah`) | `1.58` | Sepuh ramah agak bungkuk | Sanggul konde, kebaya maroon, kain batik |
| **Dek Dun** (`dekdun`) | `1.38` | Anak/remaja kecil | Kaos hijau garis, celana denim, sandal |
| **Zezen** (`zezen`) | `1.06` | Anak paling kecil | Topi, kaos coral, tas, sepatu sneaker |

> **Target Kamera Ideal:** bidik `target.y` ke tinggi **dada/mata karakter**, yaitu sekitar `groundY + baseHipY * 0.52 * 1.45` (sekitar `+0.8m` untuk Zezen hingga `+1.4m` untuk Om Yek) — jangan membidik tanah (`y = 0`).

---

## 3. Daftar Eksak Enum / ID Valid (`src/scene/types.ts`)

**Jangan mengarang nilai baru** seperti `'run'`, `'sad'`, atau `'pagi'`! Gunakan hanya ID di bawah:

- **`TimeOfDay`:** `'siang' | 'sore' | 'malam'`
- **`Expression`:** `'normal' | 'happy' | 'angry' | 'surprised'`
- **`Pose`:** `'idle' | 'walk' | 'wave' | 'sit' | 'crouch' | 'sembunyi' | 'breakdance'`
- **`ExploreStance`:** `'stand' | 'crouch' | 'prone'`
- **`ExploreStuntId`:** `'none' | 'salto' | 'kepeleset' | 'jatuh_sakit' | 'sembunyi' | 'breakdance' | 'lempar'`
- **`ExploreActorId`:** `'bayu' | 'risma' | 'zezen' | 'dekdun' | 'omyek' | 'budi' | 'nekdin' | 'cekdan' | 'walimah'`
- **`HorrorCharacterId`:** `'pocong' | 'kuntilanak' | 'zombie' | 'suster' | 'alien' | 'anjing' | 'kingkong' | 'tuyul' | 'maop'`
- **`ExploreVehicleId`:** `'foot' | 'scoopy' | 'sepeda' | 'traktor' | 'transplanter' | 'harvester' | 'drone' | 'roket' | 'robot' | 'ufo'`
- **`ExplorePropId`:** `'none' | 'cangkul' | 'sabit' | 'semprot' | 'caping' | 'controller' | 'pistol' | 'ak47' | 'sniper' | 'm14' | 'pisau' | 'tombak' | 'plasma' | 'kapak' | 'palu' | 'obeng' | 'bor' | 'teropong' | 'gergaji' | 'lem' | 'lakban' | 'tangga' | 'pancing' | 'tas_camping'`
- **`TaniId`:** `'cangkul' | 'sabit' | 'semprot' | 'thresher' | 'caping' | 'traktor' | 'transplanter' | 'drone' | 'controller' | 'harvester' | 'iot' | 'tablet' | 'saung' | 'kopi' | 'sawah_lumpur' | 'sawah_hijau' | 'sawah_kuning' | 'karung' | 'meja_makan' | 'nasi_panas' | 'sambal' | 'ikan_telur' | 'ikan_jagung_bakar'`
- **`LokasiId`:** `'pematang' | 'saung_eksterior' | 'rumah_desa' | 'ruang_tamu' | 'ruang_makan' | 'kamar_tidur' | 'toilet' | 'sawah_sunset' | 'pangkalan_erbea'`
- **`ArmadaId`:** `'ufo' | 'roket' | 'astronot' | 'robot'`
- **`SenjataId`:** `'pistol' | 'ak47' | 'sniper' | 'm14' | 'pisau' | 'tombak' | 'plasma'`
- **`DoorId`:** `'front' | 'bedroom' | 'toilet'`

---

## 4. Mode Capture Bersih & API Sutradara (`?clean=1` + `window.__studioCapture`)

**WAJIB pakai app asli ini untuk screenshot/video** — jangan bikin HTML Three.js baru dari nol!

1. **Gunakan build statis (`vite preview`), bukan dev server**, agar tidak terkena limit `Rate exceeded.` atau stall akibat puluhan request ESM:
   ```bash
   npm run build
   npx vite preview --port 4173 --host 127.0.0.1
   ```
2. Buka **`http://127.0.0.1:4173/?clean=1&hq=1`** di viewport native **`1080×1920`** (Reels `9:16`), **`1080×1350`** (Feed `4:5`), atau **`1920×1080`** (Landscape `16:9`). Query `clean=1` menyembunyikan HUD editor, sedangkan `hq=1` menjaga `antialias`, `shadowMap`, dan `colorGrading` penuh tetap aktif meskipun di CPU/software GL (`SwiftShader`).
3. Gunakan bridge global **`window.__studioCapture`** (lihat contoh eksekusi di `scripts/capture-reels.mjs`):
   - `getInfo()` — ukuran canvas, `isSoftwareGl`, `rawSoftwareGl`, `forceHq`, kamera, karakter aktif, `timeOfDay`, serta status jelajah (`exploreMode`, `exploreActorId`, `exploreVehicle`, `exploreProp`, `exploreStance`, `explorePos`, `exploreYaw`, `doors`).
   - `getGroundY(x, z, curY?)` — ambil tinggi permukaan tanah/lantai akurat.
   - `setActiveCharacter(id)` — pindah tampilan (`'bayu'`, `'lokasi'`, `'rumah_desa'`, `'pematang'`, `'ikan_jagung_bakar'`, `'all'`, dll.).
   - `setTimeOfDay('siang' | 'sore' | 'malam')` — ikuti suasana langit, awan, fog, dan lampu asli.
   - `setPose(pose)` & `setExpression(expr)` & `setTalking(bool)` — atur pose, ekspresi, dan lip-sync.
   - `setHouseRoofOpen(open)` — buka/tutup atap Rumah Besar untuk shot interior.
   - `setDoorOpen('front' | 'bedroom' | 'toilet', open)` — buka/tutup pintu (majukan ~30 frame dengan `stepFrame(1 / 60)` agar animasi pintu terbuka penuh).
   - `setPangkalanStage(0 | 1 | 2 | 3)` — atur fase pembangunan Pangkalan ERBEA per episode (`0`: tanah lapang & material, `1`: landasan beton & marka, `2`: rangka hanggar/menara & lampu landasan, `3`: pangkalan operasional penuh).
   - `setHangarDoorOpen(open)` — buka/tutup pintu otomatis ganda Hanggar ERBEA (majukan ~60 frame dengan `stepFrame(1 / 60)` agar pintu bergeser penuh).
   - `setExploreMode(enabled, actorId)` — aktifkan mode jelajah Studio Desa untuk **1 aktor aktif** per shot.
   - `setExploreTransform(x, z, yawRad?, y?)` — pindahkan posisi & arah hadap aktor/kendaraan tepat ke koordinat shot tanpa mengganggu `setCamera`.
   - `setExploreMoveInput(x, z, vertical?, sprint?, backpedal?)` — gerakkan aktor/kendaraan secara halus selama loop `stepFrame`.
   - `setExploreStance('stand' | 'crouch' | 'prone')` & `triggerExploreJump()`.
   - `setExploreVehicle(vehicle)`, `setExploreProp(prop)`, `triggerExploreStunt(stunt)`.
   - `setCamera([x, y, z], [tx, ty, tz], fov?, rollDeg?)` — set sudut kamera bebas (menonaktifkan OrbitControls).
   - `clearCameraOverride()` — kembalikan kontrol kamera normal.
   - `setPaused(true)` — hentikan loop real-time agar render deterministik.
   - `stepFrame(1 / 60)` atau `stepFrame(1 / 30)` — majukan simulasi tepat `dt` detik lalu render 1 frame tajam.
   - `renderOnce()` — render ulang state saat ini tanpa memajukan waktu.

> Catatan penting: saat ini `exploreMode` mengontrol **1 aktor aktif per waktu**. Jika cerita melibatkan 2 karakter, gunakan potongan shot/OTS bergantian.

---

## 5. Golden Reference Storyboard (100% Sinkron dengan `scripts/capture-reels.mjs`)

Seluruh field di bawah langsung dipetakan ke metode nyata `window.__studioCapture`:

```json
{
  "format": "reels_9_16",
  "resolution": [1080, 1920],
  "fps": 30,
  "timeOfDay": "sore",
  "url": "http://127.0.0.1:4173/?clean=1&hq=1",
  "shots": [
    {
      "id": "S1_establishing_bridge",
      "type": "Establishing 3/4 + Reveal Wipe",
      "durationSec": 2.5,
      "mode": "location",
      "activeCharacter": "rumah_desa",
      "doors": { "front": true },
      "cameraStart": { "pos": [-1.8, 2.1, 10.5], "target": [17.8, 2.2, -1.5], "fov": 48, "rollDeg": 0 },
      "cameraEnd":   { "pos": [1.8, 2.4, 8.2],  "target": [17.8, 2.1, -1.5], "fov": 48, "rollDeg": 0 }
    },
    {
      "id": "S2_lateral_truck_yard",
      "type": "Lateral Truck Parallax",
      "durationSec": 2.5,
      "mode": "explore",
      "exploreActor": "bayu",
      "vehicle": "scoopy",
      "transform": { "x": 21.3, "z": 7.6, "yawRad": 3.14159 },
      "expression": "happy",
      "cameraStart": { "pos": [16.5, 1.35, 10.8], "target": [21.3, 1.15, 7.6], "fov": 42, "rollDeg": 0 },
      "cameraEnd":   { "pos": [23.8, 1.45, 10.4], "target": [21.3, 1.15, 7.6], "fov": 42, "rollDeg": 0 }
    },
    {
      "id": "S3_low_hero_saung",
      "type": "Low-Angle Hero + Arc Orbit (35°)",
      "durationSec": 2.5,
      "mode": "explore",
      "exploreActor": "zezen",
      "vehicle": "foot",
      "transform": { "x": -8.4, "z": -1.2, "yawRad": 0.45 },
      "expression": "surprised",
      "stunt": "salto",
      "cameraStart": { "pos": [-5.2, 0.75, 2.6], "target": [-8.4, 0.9, -1.2], "fov": 38, "rollDeg": 0 },
      "cameraEnd":   { "pos": [-4.6, 1.05, 0.8], "target": [-8.4, 1.0, -1.2], "fov": 38, "rollDeg": 0 }
    },
    {
      "id": "S4_mcu_closing",
      "type": "MCU 3/4 + Talking",
      "durationSec": 2.5,
      "mode": "explore",
      "exploreActor": "bayu",
      "vehicle": "foot",
      "transform": { "x": 21.3, "z": 7.6, "yawRad": 0.3 },
      "pose": "wave",
      "expression": "happy",
      "talking": true,
      "cameraStart": { "pos": [22.9, 1.55, 9.6], "target": [21.3, 1.32, 7.6], "fov": 34, "rollDeg": 0 },
      "cameraEnd":   { "pos": [22.6, 1.58, 9.35], "target": [21.3, 1.32, 7.6], "fov": 34, "rollDeg": 0 }
    }
  ]
}
```
