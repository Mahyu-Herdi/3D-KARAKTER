# Render "Si Budi vs. Bayu"

Salin folder `render/` ke akar repo 3D-KARAKTER. Perlu Node 20+, FFmpeg di PATH, dan sebaiknya GPU.

    npm install
    npm install --no-save playwright
    npx playwright install chromium
    node render/render.mjs --stills        # cek 20 gambar contoh di render/out/
    node render/render.mjs --scale 0.5     # pratinjau cepat
    node render/render.mjs                 # final 1080x1920, 30fps

Tanpa GPU tambahkan `--cpu` (jauh lebih lambat).

## Status
Skrip ini BELUM pernah dijalankan dengan Three.js. Audio (`audio/mix_final.wav`) sudah jadi.
Jika ada error, kirim teks errornya beserta beberapa gambar dari `--stills`.

## Mengubah timing
Edit `timeline.json` (awal adegan, jendela dialog untuk lip-sync, waktu SFX), lalu:

    python3 render/mix_audio.py vo.mp3 bgm.mp3     # butuh numpy

Semua waktu di timeline adalah perkiraan dari jeda suara dan panjang naskah.
