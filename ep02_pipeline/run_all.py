#!/usr/bin/env python3
"""
Eksekutor Utama — Zezen Universe Episode 02: Rumah Tua dan Rahasia Foto Lama.

Contoh penggunaan:
  # Mode preview cepat (540x960 @ 15 FPS)
  python3 run_all.py --preview

  # Mode final Full HD vertikal (1080x1920 @ 30 FPS)
  python3 run_all.py --final

  # Hanya siapkan subtitle, lip-sync visemes JSON, dan stem audio BGM/SFX
  python3 run_all.py --preview --prep-only
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Optional


ROOT = Path(__file__).resolve().parent
SCRIPTS = ROOT / "scripts"
BUILD = ROOT / "build"
ASSETS = ROOT / "assets"
TIMELINE = ROOT / "timeline_ep02.json"


def resolve_master_audio(override: Optional[Path]) -> Path:
    if override and override.exists():
        return override.resolve()
    tl = json.loads(TIMELINE.read_text(encoding="utf-8"))
    rel_candidate = (ROOT / tl["master_audio_rel"]).resolve()
    if rel_candidate.exists():
        return rel_candidate
    local_dir = ASSETS / "audio"
    if local_dir.exists():
        mp3s = sorted(local_dir.glob("*.mp3"))
        if mp3s:
            return mp3s[0].resolve()
    raise SystemExit(
        "[ERROR] File audio master ElevenLabs tidak ditemukan.\n"
        f"Letakkan MP3 di '{ASSETS / 'audio'}' atau gunakan `--audio /path/ke/file.mp3`."
    )


def run_cmd(cmd: list[str], label: str) -> None:
    print(f"\n=== [{label}] ===")
    print("$ " + " ".join(cmd))
    subprocess.run(cmd, check=True)


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Pipeline otomatis Ep 02 Zezen Universe.")
    grp = p.add_mutually_exclusive_group()
    grp.add_argument("--preview", action="store_true", help="Render cepat 540x960 @ 15 FPS.")
    grp.add_argument("--final", action="store_true", help="Render Full HD 1080x1920 @ 30 FPS.")
    p.add_argument("--audio", type=Path, default=None, help="Path MP3 master ElevenLabs (opsional).")
    p.add_argument("--blender-bin", default=None, help="Path executable Blender (default: cari di PATH).")
    p.add_argument("--rhubarb-bin", default=None, help="Path executable Rhubarb Lip-Sync (opsional).")
    p.add_argument("--whisper-model", default="medium", help="Model faster-whisper.")
    p.add_argument("--skip-whisper", action="store_true", help="Langsung pakai timeline seed Bahasa Indonesia.")
    p.add_argument("--engine", choices=("auto", "eevee", "cycles"), default="auto", help="Engine render Blender.")
    p.add_argument("--scene-filter", default="", help="Render 1 scene saja untuk tes cepat, mis. scene_0.")
    p.add_argument("--prep-only", action="store_true", help="Berhenti setelah Step 1–3 (tanpa render Blender).")
    p.add_argument("--save-blend", action="store_true", help="Simpan project Blender build/ep02_scene.blend.")
    return p.parse_args()


def main() -> int:
    args = parse_args()
    mode = "final" if args.final else "preview"
    res = "1080x1920" if mode == "final" else "540x960"
    audio_path = resolve_master_audio(args.audio)
    BUILD.mkdir(parents=True, exist_ok=True)
    scenes_dir = BUILD / "scenes"
    scenes_dir.mkdir(parents=True, exist_ok=True)

    print(f"[INIT] Mode: {mode.upper()} ({res})")
    print(f"[INIT] Audio master: {audio_path}")

    if not shutil.which("ffmpeg"):
        raise SystemExit("[ERROR] FFmpeg belum terpasang di PATH sistem.")

    # Step 1: Transkrip & Subtitle (.srt / .ass)
    cmd1 = [
        sys.executable, str(SCRIPTS / "step1_transcribe.py"),
        "--audio", str(audio_path),
        "--timeline", str(TIMELINE),
        "--out-dir", str(BUILD),
        "--model", args.whisper_model,
        "--res", res,
    ]
    if args.skip_whisper:
        cmd1.append("--skip-whisper")
    run_cmd(cmd1, "STEP 1: TRANSKRIP & SUBTITLE")

    # Step 2: Auto Lip-Sync (Rhubarb CLI atau fallback RMS envelope)
    cmd2 = [
        sys.executable, str(SCRIPTS / "step2_lipsync.py"),
        "--audio", str(audio_path),
        "--timeline", str(TIMELINE),
        "--out-dir", str(BUILD),
    ]
    if args.rhubarb_bin:
        cmd2.extend(["--rhubarb-bin", args.rhubarb_bin])
    run_cmd(cmd2, "STEP 2: AUTO LIP-SYNC VISEMES")

    # Step 3: Audio Stems BGM & SFX (eksternal bila ada, jika tidak sintesis prosedural)
    cmd3 = [
        sys.executable, str(SCRIPTS / "step3_synth_audio.py"),
        "--timeline", str(TIMELINE),
        "--assets-dir", str(ASSETS),
        "--out-dir", str(BUILD),
    ]
    run_cmd(cmd3, "STEP 3: AUDIO STEMS (BGM & SFX)")

    if args.prep_only:
        print("\n[DONE] Mode --prep-only selesai. Aset subtitle, visemes, & audio siap di folder build/.")
        return 0

    # Step 4: Render Blender 3D Voxel Scene 0–6
    blender_bin = args.blender_bin or shutil.which("blender")
    if not blender_bin:
        raise SystemExit(
            "\n[STOP] Step 1–3 selesai dengan sukses, tetapi executable `blender` belum ditemukan di PATH.\n"
            "Pasang Blender 3.6 LTS / 4.x lalu jalankan ulang:\n"
            f"  python3 run_all.py --{mode} --blender-bin /path/ke/blender"
        )

    cmd4 = [
        blender_bin, "--background",
        "--python", str(SCRIPTS / "step4_blender_scene.py"),
        "--",
        "--timeline", str(TIMELINE),
        "--visemes", str(BUILD / "lipsync_visemes.json"),
        "--out-dir", str(scenes_dir),
        "--mode", mode,
        "--engine", args.engine,
    ]
    if args.scene_filter:
        cmd4.extend(["--scene-filter", args.scene_filter])
    if args.save_blend:
        cmd4.extend(["--save-blend", str(BUILD / "ep02_scene.blend")])
    run_cmd(cmd4, "STEP 4: BLENDER 3D VOXEL RENDER (SCENE 0–6)")

    # Step 5: Compositing & Export MP4 Final
    out_mp4 = ROOT / ("final_output.mp4" if mode == "final" else "preview_output.mp4")
    cmd5 = [
        sys.executable, str(SCRIPTS / "step5_composite.py"),
        "--timeline", str(TIMELINE),
        "--scenes-dir", str(scenes_dir),
        "--audio", str(audio_path),
        "--bgm", str(BUILD / "bgm_mixed.wav"),
        "--sfx", str(BUILD / "sfx_mixed.wav"),
        "--ass", str(BUILD / "subtitles.ass"),
        "--out", str(out_mp4),
        "--mode", mode,
    ]
    run_cmd(cmd5, "STEP 5: COMPOSITING, AUDIO MIX & SUBTITLE BURN-IN")
    print(f"\n[SELESAI] Video berhasil dibuat: {out_mp4}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
