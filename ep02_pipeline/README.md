# Zezen Universe — Episode 02: Rumah Tua dan Rahasia Foto Lama

Paket produksi otomatis berbasis **Python + Blender Python API (`bpy`) + faster-whisper + Rhubarb Lip-Sync + FFmpeg** untuk menghasilkan video vertikal **9:16** siap unggah (TikTok, Instagram Reels, YouTube Shorts).

## Spesifikasi Audio Master
- Sumber: `ElevenLabs_2026-12-27T15_29_18__s50_sim75_v4_eff7edc8.mp3`
- Durasi asli: **169.72 detik** (`00:02:49.72`)
- Mixing: **VO 100%**, **BGM 10%**, **SFX 12%**

## Persyaratan Sistem
- Python 3.10+ (`pip install -r requirements.txt`)
- FFmpeg & FFprobe (di `PATH`)
- Blender 3.6 LTS atau 4.x (di `PATH`, atau lewat `--blender-bin`)
- Opsional: binary `rhubarb` (DanielSWolf/rhubarb-lip-sync). Jika tidak terpasang, otomatis memakai fallback envelope RMS.
- Opsional: `faster-whisper`. Jika tidak terpasang, otomatis memakai `timeline_ep02.json` / `subtitles_seed.srt`.
- Opsional: file musik/SFX eksternal di `assets/bgm/` (`mystery_tense.mp3`, `comedy_light.mp3`, `warm_friendly.mp3`, `mystery_emotional.mp3`, `comedy_chase.mp3`) dan `assets/sfx/` (`rain.wav`). Jika tidak tersedia, otomatis disintesis secara prosedural tanpa error.

## Cara Menjalankan
```bash
cd ep02_pipeline
pip install -r requirements.txt

# 1. Uji cepat timing, lip-sync & kamera (540x960 @ 15 FPS)
python3 run_all.py --preview

# 2. Render kualitas penuh Full HD vertikal (1080x1920 @ 30 FPS)
python3 run_all.py --final

# Opsional: simpan project .blend agar bisa di-tweak manual di Blender
python3 run_all.py --final --save-blend
```

Output akhir akan ditulis ke:
- `ep02_pipeline/preview_output.mp4` (`--preview`)
- `ep02_pipeline/final_output.mp4` (`--final`)
