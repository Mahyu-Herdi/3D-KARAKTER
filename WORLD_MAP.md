# WORLD_MAP.md — Peta Koordinat Asli, Enum Valid & Storyboard Referensi

Dokumen ini adalah **sumber fakta tunggal** agar AI (Claude atau lainnya) tidak menebak koordinat, tidak mengarang enum/ID, dan tidak membangun scene Three.js baru dari nol.

Seluruh angka di bawah diambil langsung dari kode aktual (`src/scene/world/studioCollision.ts`, `src/scene/world/lokasiStudio.ts`, `src/scene/types.ts`, dan `src/scene/characterScene.ts`).

---

## 1. Peta Koordinat Dunia Studio Desa (`x, z`)

Gunakan `getStudioGroundY(x, z, curY)` untuk mendapatkan tinggi `y` tanah/lantai yang tepat — jangan menebak `y = 0` di atas bukit, jembatan, atau teras!

| Landmark / Area | Koordinat `(x, z)` | Catatan / Batas Aman |
| --- | --- | --- |
| **Pusat Rumah Desa Besar (`HX, HZ`)** | `(17.8, -2.5)` | Lebar X: `10.65 .. 24.95`, Z: `-7.95 .. 2.95` |
| **Pintu Utama Rumah Besar** | `(21.3, 2.8)` | Buka pintu via `toggleNearestDoor` atau `setHouseRoofOpen(true)` untuk top-down |
| **Pintu Kamar Tidur** | `(18.5, -3.0)` | Di dalam Rumah Besar |
| **Pintu Toilet** | `(11.8, -3.0)` | Di dalam Rumah Besar |
| **Spawn Depan Halaman Rumah** | `(21.3, 7.6)` | Titik aman terbuka di depan teras |
| **Teras / Pilar Depan** | `z ≈ 4.18 .. 4.62` | Bangku teras di lokal `x: -5.2..-3.5, z: 5.92..6.48` -> dunia `(12.6..14.3, 3.42..3.98)` |
| **Pagar Bambu Halaman** | `(8.2, 5.4..8.4)` | Hindari menaruh karakter menempel pagar |
| **Lampu Halaman Depan** | `(13.8, 7.1)` & `(23.8, 7.1)` | Sumber cahaya hangat sore/malam |
| **Lampu Samping & Belakang** | `(9.2, -1.6)`, `(26.9, -0.4)`, `(14.2, -8.15)`, `(22.6, -8.15)` | Cocok untuk *rim light* malam |
| **Jembatan Bambu (Akses Desa)** | `(3.9, 2.85)` | Di atas parit drainase menuju halaman rumah |
| **Saung Sawah** | `(-8.4, -1.2)` | Terhubung batu pijakan dari pematang |
| **Pematang Utama** | `x ≈ -0.35 .. 0.6` | Mengikuti `getPematangCenterX(z)` (`z = -40 .. +16`) |
| **Sungai Utama & Air Terjun** | Utara `(12, -65.5)` -> Timur `(75.8, 7.5)` -> Selatan `(21.2, 40.5)` -> Barat `(-66.8, 5.5)` | Cek jarak air via `getRiverSignedDist(x, z)` (`< 0` = air) |
| **Percabangan Utara / Bendungan** | `(12, -65.5)` -> `(-3.2, -62.0)` -> `(-54.0, -62.5)` | `NORTH_FORK_ANCHORS` |

### Area Interior Rumah Besar (Koordinat Dunia)
- **Ruang Tamu (Sofa / TV / Meja):** `x ≈ 12.3 .. 17.6`, `z ≈ -2.0 .. 1.5`
- **Ruang Makan (Meja Makan):** `x ≈ 21.0 .. 23.0`, `z ≈ -5.9 .. -4.9` (bukaan lengkung lebar di `z ≈ -3.0`)
- **Kamar Tidur (Kasur / Lemari):** `x ≈ 14.8 .. 19.1`, `z ≈ -7.2 .. -5.0`
- **Toilet (Kloset / Wastafel / Bak):** `x ≈ 11.0 .. 13.8`, `z ≈ -7.5 .. -4.6`

---

## 2. Skala Karakter & Tinggi Pinggul Asli (`baseHipY`)

Di Studio Desa gunakan **`EXPLORE_HUMAN_SCALE = 0.52`** (`EXPLORE_SCOOPY_SCALE = 0.74`).

| Karakter (`ExploreActorId`) | `baseHipY` (Rig Lokal) | Estimasi Tinggi Dunia (`×0.52`) | Catatan Peran |
| --- | --- | --- | --- |
| **Om Yek** (`omyek`) | `1.88` | Tinggi & lebar (dewasa) | Paman Zezen, overshirt + tote bag |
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
- **`ExploreStuntId`:** `'none' | 'salto' | 'kepeleset' | 'jatuh_sakit' | 'sembunyi' | 'breakdance' | 'lempar'`
- **`ExploreActorId`:** `'bayu' | 'risma' | 'zezen' | 'dekdun' | 'omyek' | 'budi' | 'nekdin' | 'cekdan' | 'walimah'`
- **`HorrorCharacterId`:** `'pocong' | 'kuntilanak' | 'zombie' | 'suster' | 'alien' | 'anjing' | 'kingkong' | 'tuyul' | 'maop'`
- **`ExploreVehicleId`:** `'foot' | 'scoopy' | 'sepeda' | 'traktor' | 'transplanter' | 'harvester' | 'drone' | 'roket' | 'robot' | 'ufo'`
- **`ExplorePropId`:** `'none' | 'cangkul' | 'sabit' | 'semprot' | 'caping' | 'controller' | 'pistol' | 'ak47' | 'sniper' | 'm14' | 'pisau' | 'tombak' | 'plasma' | 'kapak' | 'palu' | 'obeng' | 'bor' | 'teropong' | 'gergaji' | 'lem' | 'lakban' | 'tangga' | 'pancing' | 'tas_camping'`
- **`LokasiId`:** `'pematang' | 'saung_eksterior' | 'rumah_desa' | 'ruang_tamu' | 'ruang_makan' | 'kamar_tidur' | 'toilet' | 'sawah_sunset'`
- **`ArmadaId`:** `'ufo' | 'roket' | 'astronot' | 'robot'`
- **`SenjataId`:** `'pistol' | 'ak47' | 'sniper' | 'm14' | 'pisau' | 'tombak' | 'plasma'`

---

## 4. Mode Capture Bersih & API Sutradara (`?clean=1` + `window.__studioCapture`)

**WAJIB pakai app asli ini untuk screenshot/video** — jangan bikin HTML Three.js baru dari nol!

1. Buka aplikasi dengan query **`?clean=1`** (misalnya `http://localhost:3000/?clean=1`) di viewport native **`1080×1920`** (Reels `9:16`), **`1080×1350`** (Feed `4:5`), atau **`1920×1080`** (Landscape `16:9`). Seluruh HUD editor (`TopNav`, `ControlDock`, `ExploreHud`, hint & toast) otomatis disembunyikan.
2. Gunakan bridge global **`window.__studioCapture`** (tersedia otomatis setelah scene selesai dimount):
   - `getInfo()` — cek ukuran canvas, `isSoftwareGl`, posisi kamera, karakter aktif, `timeOfDay`.
   - `setActiveCharacter(id)` — pindah tampilan (`'bayu'`, `'lokasi'`, `'rumah_desa'`, `'pematang'`, `'all'`, dll.).
   - `setTimeOfDay('siang' | 'sore' | 'malam')` — ikuti suasana langit, awan, fog, dan lampu asli.
   - `setPose(pose)` & `setExpression(expr)` & `setTalking(bool)` — atur pose, ekspresi, dan lip-sync.
   - `setHouseRoofOpen(open)` — buka/tutup atap Rumah Besar untuk shot interior.
   - `setExploreMode(true, 'bayu')`, `setExploreVehicle('scoopy')`, `setExploreProp('pancing')`, `triggerExploreStunt('salto')`.
   - `setCamera([x, y, z], [tx, ty, tz], fov?, rollDeg?)` — set sudut kamera bebas (menonaktifkan gangguan OrbitControls).
   - `clearCameraOverride()` — kembalikan kontrol kamera normal.
   - `setPaused(true)` — hentikan loop `requestAnimationFrame` real-time agar render deterministik.
   - `stepFrame(1 / 60)` atau `stepFrame(1 / 30)` — majukan simulasi tepat `dt` detik lalu render 1 frame tajam!
   - `renderOnce()` — render ulang state saat ini tanpa memajukan waktu.

---

## 5. Golden Reference Storyboard (Contoh Asli Reels `9:16` · 10 Detik)

Contoh alur 4 shot yang **100% memakai koordinat asli, enum valid, aturan `30°/180°`, parallax, dan kualitas anti-burik**:

```json
{
  "format": "reels_9_16",
  "resolution": [1080, 1920],
  "fps": 60,
  "timeOfDay": "sore",
  "url": "http://localhost:3000/?clean=1",
  "shots": [
    {
      "id": "S1_establishing_bridge",
      "type": "Establishing 3/4 + Reveal Wipe",
      "durationSec": 2.5,
      "activeCharacter": "rumah_desa",
      "cameraStart": { "pos": [-1.8, 2.1, 10.5], "target": [17.8, 2.2, -1.5], "fov": 48, "rollDeg": 0 },
      "cameraEnd":   { "pos": [1.8, 2.4, 8.2],  "target": [17.8, 2.1, -1.5], "fov": 48, "rollDeg": 0 },
      "note": "Parallax pematang & jembatan bambu (3.9, 2.85) membuka Rumah Besar (17.8, -2.5) saat sore."
    },
    {
      "id": "S2_lateral_truck_yard",
      "type": "Lateral Truck Parallax",
      "durationSec": 2.5,
      "exploreActor": "bayu",
      "vehicle": "scoopy",
      "pose": "idle",
      "expression": "happy",
      "cameraStart": { "pos": [16.5, 1.35, 10.8], "target": [21.3, 1.15, 7.6], "fov": 42, "rollDeg": 0 },
      "cameraEnd":   { "pos": [23.8, 1.45, 10.4], "target": [21.3, 1.15, 7.6], "fov": 42, "rollDeg": 0 },
      "note": "Gerak menyamping sejajar halaman depan (21.3, 7.6), subjek di 1/3 tengah safe zone IG."
    },
    {
      "id": "S3_low_hero_saung",
      "type": "Low-Angle Hero + Arc Orbit (35°)",
      "durationSec": 2.5,
      "exploreActor": "zezen",
      "expression": "surprised",
      "stunt": "salto",
      "cameraStart": { "pos": [-5.2, 0.75, 2.6], "target": [-8.4, 0.9, -1.2], "fov": 38, "rollDeg": 0 },
      "cameraEnd":   { "pos": [-4.6, 1.05, 0.8], "target": [-8.4, 1.0, -1.2], "fov": 38, "rollDeg": 0 },
      "note": "Sudut rendah dekat Saung Sawah (-8.4, -1.2), target setinggi dada/wajah Zezen."
    },
    {
      "id": "S4_mcu_closing",
      "type": "MCU 3/4 + Talking",
      "durationSec": 2.5,
      "activeCharacter": "bayu",
      "pose": "wave",
      "expression": "happy",
      "talking": true,
      "cameraStart": { "pos": [22.9, 1.55, 9.6], "target": [21.3, 1.32, 7.6], "fov": 34, "rollDeg": 0 },
      "cameraEnd":   { "pos": [22.6, 1.58, 9.35], "target": [21.3, 1.32, 7.6], "fov": 34, "rollDeg": 0 },
      "note": "Tutup dengan lambaian hangat, horizon rata, wajah & subtitle aman di tengah y=269..1248 px."
    }
  ]
}
```
