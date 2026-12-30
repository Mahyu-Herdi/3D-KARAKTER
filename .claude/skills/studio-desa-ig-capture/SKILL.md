---
name: studio-desa-ig-capture
description: Standar wajib screenshot, cover/thumbnail, safe zone, encoding video, dan QA visual khusus Instagram (Reels 9:16, Feed 4:5, Profile Grid 3:4, Square 1:1, dan Landscape 16:9) untuk Studio Desa 3D. Gunakan setiap kali mengambil SS, membuat thumbnail/cover, atau merender video siap posting.
---

# Studio Desa Instagram Capture & Visual QA Skill (Anti-Burik)

Gunakan skill ini **setiap kali** mengambil screenshot (SS), menyiapkan *cover/thumbnail*, atau merender video dari Studio Desa 3D untuk **Instagram Reels, Stories, Feed Carousel, Profile Grid, maupun master Landscape**.

Prinsip inti: **tajam di resolusi native, simetris/seimbang saat di-crop IG, bebas UI editor, warna konsisten di HP iOS/Android, dan nol artefak burik.**

---

## 1. Spesifikasi Dimensi Resmi & Safe Zone Instagram (2025/2026)

Selalu samakan rasio canvas Three.js (`renderer.setSize` & `camera.aspect`) dengan dimensi output agar gambar **tidak pernah gepeng, melar, atau terpotong paksa**.

| Format | Resolusi Native | Rasio | Kegunaan |
| --- | --- | --- | --- |
| **Reels / Stories** | **`1080 × 1920 px`** | `9:16` | Video vertikal utama, Stories, footage HP |
| **Feed Preview / Portrait** | **`1080 × 1350 px`** | `4:5` | Screenshot & carousel feed vertikal (paling luas di layar HP) |
| **Profile Grid / Cover Crop** | **`1080 × 1440 px`** *(atau preview `420 × 654`)* | `3:4` | Tampilan tab profil IG & crop tengah Reels |
| **Square Post** | **`1080 × 1080 px`** | `1:1` | Carousel persegi & crop kotak lama |
| **Landscape Master** | **`1920 × 1080 px`** | `16:9` | Arsip YouTube, PC, atau materi presentasi |

### Peta Safe Zone Reels `1080 × 1920` (WAJIB Dipatuhi!)

UI Instagram akan menutupi area tepi. **Jangan taruh wajah utama, subtitle, logo, atau aksi kunci di zona merah:**

```text
+--------------------------------------+  y = 0
|  [ATAS TERBLOKIR ~14% / 269 px]      |  Header Reels, tombol Back/Camera/Search
+--------------------------------------+  y = 269  (aman mulai dari sini)
|  [6%]  |                    | [6%+UI]|  x = 65 .. 1015 px
|        |  ZONA AMAN UTAMA   |        |  Tahan teks/subtitle agak menjauh dari
|        |   ~950 x 979 px    | [LIKE] |  kolom tombol kanan (Like, Comment,
|        |  (Wajah, Aksi,     | [CMNT] |  Share, Save, Audio Disc)
|        |   Hook & Subtitle) | [SHAR] |
|        |                    | [SAVE] |
+--------------------------------------+  y = 1248 (batas aman teks bawah)
|  [BAWAH TERBLOKIR ~35% / 672 px]     |  Avatar, username, caption, judul lagu,
|                                      |  progress bar & tombol CTA
+--------------------------------------+  y = 1920
```

### Aturan Multi-Crop (1 Render Aman di Semua Tampilan IG!)
- **Crop Feed Home (`4:5` = `1080 × 1350`):** Instagram memotong sekitar **`285 px` atas** dan **`285 px` bawah** dari Reels `1080 × 1920`.
- **Crop Profile Grid (`3:4`):** Instagram memotong sekitar **`240 px` atas & bawah** dari frame `9:16`.
- **Solusi Emas:** posisikan **wajah, ekspresi, judul cover, dan titik aksi utama** di kotak tengah **`950 × 979 px`** (aman untuk Reels `9:16`, aman untuk Feed `4:5`, aman untuk Profile Grid `3:4` sekaligus!).

---

## 2. Komposisi, Simetri & Tata Letak "Good Looking"

1. **Simetri vs Asimetri Terukur:**
   - **Simetri Tengah Rapi:** pakai untuk *cover/thumbnail*, *hero shot* karakter ikonik, Rumah Desa Besar, jembatan, atau formasi duo/keluarga seimbang.
   - **Rule of Thirds:** pakai untuk adegan dialog, aksi berjalan, atau *candid screenshot* (taruh mata pada garis `1/3` atas zona aman).
2. **Horizon Lurus & Ruang Napas:**
   - Kunci garis horizon (`roll = 0°`), kecuali *Dutch Angle* terukur (`6°–14°`) khusus adegan tegang/seram.
   - Jangan memotong ubun-ubun kepala, dagu, lutut, atau pergelangan kaki tepat di tepi crop (`9:16` maupun `4:5`).
3. **Pemisahan Subjek–Latar (Figure-Ground Separation):**
   - Pastikan siluet baju & rambut karakter kontras terhadap latar belakang (misalnya karakter baju gelap jangan menempel tepat di depan bayangan pintu gelap tanpa *rim light*).
   - Manfaatkan **kedalaman atmosfer** existing (`skyAtmosphere.ts` fog halus siang/sore/malam) dan 3 lapisan ruang (*Foreground*, *Midground*, *Background*).
4. **Harmoni Warna & Mood Waktu:**
   - Pertahankan palet waktu asli proyek (`siang`, `sore`, `malam`) lewat `setTimeOfDay` dan `colorGrading.ts`.
   - Hindari *blown-out white* pada baju putih/langit siang, maupun *crushed black* pada adegan malam (selalu jaga detail wajah & mata tetap terbaca!).

---

## 3. Strategi Cover / Thumbnail & Screenshot Carousel IG

Agar screenshot/cover langsung menghentikan jari saat orang scroll:
- **1 Titik Fokus Jelas:** 1 karakter ekspresif utama (atau maks 2–3 karakter dalam formasi segitiga rapi) — jangan terlalu ramai sehingga wajah mengecil.
- **Ekspresi + Aksi + Konteks Desa:** kombinasikan ekspresi wajah kuat (`happy`, `surprised`, `angry`), properti ikonik (Scoopy, pancing, cangkul, UFO, karakter seram), dan latar Studio Desa yang kaya.
- **Eye-Level / Sedikit Low-Angle:** bidik setinggi mata atau sedikit dari bawah dengan FOV `34°–42°` agar karakter tampak proporsional dan tidak cembung/penyok.
- **Ruang Bersih untuk Teks (Opsional):** jika cover/carousel akan diberi judul teks di editor, sisakan ruang langit/dedaunan yang tenang di bagian atas zona aman (`y = 300–520 px`) dengan kontras tinggi.
- **Konsistensi Carousel:** jaga ukuran font, gaya warna waktu, dan rasio seragam (`1080 × 1350` untuk semua slide carousel) agar feed tampak rapi seperti produksi studio profesional.

---

## 4. Pengaturan Render Scene (Wajib Tajam, Bersih dari HUD)

Sebelum menekan capture atau memulai rekaman frame:
1. **Sembunyikan Seluruh UI Editor & Pakai Build Statis:**
   - Buka hasil build (`npm run build && npx vite preview --port 4173 --host 127.0.0.1`) dengan query **`?clean=1&hq=1`** (jangan pakai `vite dev` untuk capture karena rawan `Rate exceeded.`). Template eksekusi siap pakai tersedia di `scripts/capture-reels.mjs`.
   - Query `?clean=1` otomatis menyembunyikan `TopNav`, `ControlDock`, `ExploreHud`, dan `CustomizerPanel` (jangan biarkan tombol dock, kursor mouse, atau teks petunjuk ikut terekam ke dalam SS/video IG!).
2. **Aktifkan Pipeline Kualitas Penuh (`src/scene/characterScene.ts`):**
   - `antialias: true`
   - `toneMapping: THREE.ACESFilmicToneMapping`
   - `shadowMap.enabled: true` & `PCFSoftShadowMap`
   - `pixelRatio` minimal `1` pada resolusi native penuh (lebih tajam pakai `deviceScaleFactor: 2` / supersampling `2160×3840` lalu *downsample* Lanczos ke `1080×1920` untuk tepi rambut/daun super mulus!).
   - **Tanpa GPU (CPU / `SwiftShader`):** tetap lanjut render dengan **`?hq=1`** agar `antialias`, `shadowMap`, dan `colorGrading` penuh tetap menyala (proses per frame lebih lambat, tetapi hasil tetap tajam dan boleh dijadikan render final).
3. **Tunggu Aset & Stabilisasi Frame:**
   - Tunggu minimal beberapa frame (`3–6` tick) setelah ganti waktu (`setTimeOfDay`), ganti pose (`setPose`), ganti ekspresi (`setExpression`), atau teleport kamera agar `damp` eksponensial, exposure, kabut, dan bayangan stabil penuh.
4. **Pastikan Aspect Ratio Tepat:**
   - Hitung `camera.aspect = width / height`, lalu `camera.updateProjectionMatrix()` sebelum merender frame capture.

---

## 5. Spesifikasi Export Screenshot & Video (Anti-Kompresi Burik)

### A. Screenshot / Still Frame / Cover
- **Format Master Arsip:** **PNG (lossless, sRGB, 8-bit RGBA/RGB)**. Jangan simpan master sebagai JPEG kualitas rendah karena langsung menghasilkan *artifact* di tepi wajah & langit.
- **Jika Export JPG untuk Upload Cepat:** kualitas `92–95%`, chroma subsampling `4:4:4`, color space `sRGB`.
- **Untuk Hasil Paling Tajam (Anti-Aliasing Sempurna):** render di `2×` ukuran target (`2160 × 2700` untuk `4:5` atau `2160 × 3840` untuk `9:16`), lalu *resize* turun ke ukuran native (`1080 × 1350` / `1080 × 1920`) dengan filter **Lanczos / Bicubic sharper**.

### B. Video Reels (FFmpeg Standar Emas IG)
- **Container:** `.mp4` dengan `-movflags +faststart`
- **Video Codec:** `libx264`, `-profile:v high`, `-level 4.2`
- **Pixel Format:** `-pix_fmt yuv420p` (wajib agar tidak error / hitam di iOS & Android)
- **Color Space Tagging:** wajib tag **`bt709`** (`-colorspace bt709 -color_primaries bt709 -color_trc bt709`) agar warna sore/malam/kulit tidak tampak pudar atau hijau saat di-upload ke Instagram!
- **Kualitas Tajam (Zero Blocky Compression):**
  - `-crf 16` sampai **`-crf 18`** (target bitrate efektif `~12–16 Mbps` pada `1080×1920`).
  - `-preset slow` atau `medium`
- **Frame Rate Tetap (CFR):** **`30 FPS`** (dialog/drama tenang) atau **`60 FPS`** (aksi cepat/Scoopy/parallax kamera) — hindari VFR (*variable frame rate*).
- **Audio (bila ada):** `AAC`, `48 kHz`, stereo, `192 kbps`, loudness `-14 LUFS` (true peak max `-1 dBTP`).
- **Anti-Banding Langit & Kabut:** jika terlihat garis tangga (*color banding*) pada gradien langit sore/malam setelah encoding, tambahkan *dither/grain* film super halus (`noise=alls=2:allf=t`) sebelum encode H.264.

Contoh perintah FFmpeg standar:
```bash
ffmpeg -y -framerate 60 -i frame_%05d.png \
  -c:v libx264 -preset slow -crf 17 -profile:v high -level 4.2 \
  -pix_fmt yuv420p -r 60 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -movflags +faststart output_reels_1080x1920.mp4
```

---

## 6. Ritme Video Reels untuk Retensi Tinggi

- **Hook `0.0–1.5 dtk`:** buka langsung dengan gerakan atau visual paling kuat (reveal pohon kelapa, Scoopy melintas parallax, ekspresi kaget dekat, atau karakter seram di balik kabut malam) — jangan layar diam lambat!
- **Pergantian Shot:** `1.5–3.5 dtk` per shot mengikuti `CINEMATOGRAPHY.md` (beda sudut min `30°`, jaga aturan `180°`, variasikan `WS -> OTS -> MCU -> POV/Detail`).
- **Match-Cut & Loop Halus:** bila memungkinkan, sambung akhir video kembali ke komposisi/arah gerak mirip frame pembuka agar nyaman diputar berulang (*seamless loop*).
- **Subtitle (Jika Ada):** maksimal 2 baris pendek, ukuran jelas di HP, taruh di area aman `y = 1000–1200 px` (di atas zona terblokir bawah `672 px` dan tidak menabrak kolom tombol kanan).

---

## 7. Checklist QA Wajib Sebelum Menyatakan SS / Video Siap

Tolak dan ulangi render jika ada satu saja item di bawah yang gagal:

- [ ] **Resolusi & Rasio Native:** pas `1080×1920` (Reels), `1080×1350` (Feed `4:5`), `1080×1080` (Square), atau `1920×1080` (16:9) — tanpa gepeng/melar/upscale.
- [ ] **Safe Zone Lulus:** wajah utama, aksi penting, logo, dan teks aman di dalam kotak tengah (`y = 269–1248 px`, `x = 65–1015 px` menjauhi tombol kanan), serta tetap utuh saat di-crop `4:5` (feed) & `3:4` (profil).
- [ ] **Bebas HUD Editor:** tidak ada dock, tombol nav, analog stick, tooltip, atau kursor mouse yang ikut tertangkap.
- [ ] **Tajam & Anti-Burik:** tepi rambut, daun, padi, dan kulit jernih (`antialias` + `shadowMap` aktif via GPU atau `?hq=1` di CPU, encoding `CRF 16–18`, `yuv420p`, `bt709`).
- [ ] **Pencahayaan & Warna Seimbang:** mood `siang`/`sore`/`malam` utuh, wajah tidak gelap pekat (*crushed*) dan langit/baju putih tidak silau pecah (*blown-out*).
- [ ] **Simetri & Framing Rapi:** horizon rata (`roll = 0°` kecuali Dutch sengaja), headroom lega, tidak ada kepala/sendi terpotong canggung, dan wajah tidak tertutup objek.
- [ ] **Keyframes Diverifikasi Visual:** sudah periksa screenshot awal, tengah, dan akhir tiap shot (tidak ada clipping, karakter melayang, atau tekstur blur).
- [ ] **Gerak Mulus:** `30/60 FPS` konstan (*deterministic frame-step*), tidak patah-patah atau loncat frame.
