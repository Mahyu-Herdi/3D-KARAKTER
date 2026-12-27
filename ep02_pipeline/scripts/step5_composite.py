#!/usr/bin/env python3
"""
Step 5: Video Compositing, Audio Mixing, & Burn-in Subtitle via FFmpeg (+ opsi MoviePy check).

1. Menggabungkan scene_0.mp4 .. scene_6.mp4 secara berurutan tanpa drop frame.
2. Audio mixing sesuai spesifikasi master:
   - VO (ElevenLabs MP3 asli): 100% (gain = 1.00) — prioritas utama, tidak diubah speed/pitch
   - BGM: 10% (gain = 0.10)
   - SFX: 12% (gain = 0.12)
   Jika `bgm_mixed.wav` atau `sfx_mixed.wav` tidak ada, log peringatan dan tetap lanjut dengan VO!
3. Membakar (burn-in) subtitle Bahasa Indonesia (.ass vertikal 9:16).
4. Mengekspor MP4 H.264 (yuv420p), stereo AAC 192 kbps:
   - mode preview: 540x960 @ 15 FPS
   - mode final:   1080x1920 @ 30 FPS (Full HD 9:16)
"""
from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path
from typing import List


def escape_ff_filter_path(path: Path) -> str:
    """Escape karakter khusus untuk filter `ass=` FFmpeg di Linux/macOS/Windows."""
    s = str(path.resolve()).replace("\\", "/")
    s = s.replace(":", r"\:").replace("'", r"\'")
    return s


def concat_scenes(scene_files: List[Path], concat_list: Path, out_video: Path) -> None:
    lines = [f"file '{p.resolve().as_posix()}'" for p in scene_files]
    concat_list.write_text("\n".join(lines) + "\n", encoding="utf-8")
    cmd = [
        "ffmpeg", "-y", "-f", "concat", "-safe", "0",
        "-i", str(concat_list),
        "-c", "copy",
        str(out_video),
    ]
    print(f"[STEP5] Menggabungkan {len(scene_files)} scene -> {out_video.name}")
    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if res.returncode != 0:
        # Fallback re-encode concat bila codec antar scene berbeda
        print("[STEP5][WARN] Stream copy gagal, melakukan re-encode concat.")
        subprocess.run(
            [
                "ffmpeg", "-y", "-f", "concat", "-safe", "0",
                "-i", str(concat_list),
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "fast",
                str(out_video),
            ],
            check=True,
        )


def mix_and_export(
    video_in: Path,
    vo_mp3: Path,
    bgm_wav: Path,
    sfx_wav: Path,
    ass_path: Path,
    out_mp4: Path,
    vo_gain: float,
    bgm_gain: float,
    sfx_gain: float,
    width: int,
    height: int,
    fps: int,
    crf: int,
) -> None:
    inputs = ["-i", str(video_in), "-i", str(vo_mp3)]
    filter_parts = [f"[1:a]aformat=channel_layouts=stereo:sample_rates=44100,volume={vo_gain:.3f}[vo]"]
    mix_labels = ["[vo]"]
    next_idx = 2

    if bgm_wav.exists():
        inputs.extend(["-i", str(bgm_wav)])
        filter_parts.append(
            f"[{next_idx}:a]aformat=channel_layouts=stereo:sample_rates=44100,volume={bgm_gain:.3f}[bgm]"
        )
        mix_labels.append("[bgm]")
        next_idx += 1
    else:
        print(f"[STEP5][WARN] File BGM '{bgm_wav}' tidak ditemukan. Lanjut tanpa BGM.")

    if sfx_wav.exists():
        inputs.extend(["-i", str(sfx_wav)])
        filter_parts.append(
            f"[{next_idx}:a]aformat=channel_layouts=stereo:sample_rates=44100,volume={sfx_gain:.3f}[sfx]"
        )
        mix_labels.append("[sfx]")
        next_idx += 1
    else:
        print(f"[STEP5][WARN] File SFX '{sfx_wav}' tidak ditemukan. Lanjut tanpa SFX.")

    if len(mix_labels) > 1:
        labels = "".join(mix_labels)
        filter_parts.append(
            f"{labels}amix=inputs={len(mix_labels)}:duration=first:normalize=0:dropout_transition=0,"
            f"alimiter=limit=0.96[aout]"
        )
    else:
        filter_parts.append("[vo]alimiter=limit=0.96[aout]")

    # Video filter: scale/pad tepat 9:16 + burn-in subtitle Bahasa Indonesia (.ass)
    vf = (
        f"scale={width}:{height}:force_original_aspect_ratio=decrease,"
        f"pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:black,"
        f"fps={fps}"
    )
    if ass_path.exists():
        vf += f",ass='{escape_ff_filter_path(ass_path)}'"
    else:
        print(f"[STEP5][WARN] Subtitle '{ass_path}' tidak ditemukan. Export tanpa burn-in subtitle.")
    filter_parts.append(f"[0:v]{vf}[vout]")

    filter_complex = ";".join(filter_parts)
    cmd = [
        "ffmpeg", "-y",
        *inputs,
        "-filter_complex", filter_complex,
        "-map", "[vout]",
        "-map", "[aout]",
        "-c:v", "libx264",
        "-profile:v", "high",
        "-level", "4.2",
        "-pix_fmt", "yuv420p",
        "-crf", str(crf),
        "-preset", "medium",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ac", "2",
        "-ar", "44100",
        "-movflags", "+faststart",
        "-shortest",
        str(out_mp4),
    ]
    print(f"[STEP5] Compositing final ({width}x{height} @ {fps} FPS) -> {out_mp4}")
    subprocess.run(cmd, check=True)


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Compositing akhir & audio mix Zezen Universe Ep 02.")
    p.add_argument("--timeline", type=Path, required=True)
    p.add_argument("--scenes-dir", type=Path, required=True)
    p.add_argument("--audio", type=Path, required=True)
    p.add_argument("--bgm", type=Path, required=True)
    p.add_argument("--sfx", type=Path, required=True)
    p.add_argument("--ass", type=Path, required=True)
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--mode", choices=("preview", "final"), default="final")
    return p.parse_args()


def main() -> int:
    args = parse_args()
    timeline = json.loads(args.timeline.read_text(encoding="utf-8"))
    scene_files: List[Path] = []
    missing: List[str] = []
    for sc in timeline["scenes"]:
        p = args.scenes_dir / f"{sc['id']}.mp4"
        if p.exists():
            scene_files.append(p)
        else:
            missing.append(sc["id"])

    if not scene_files:
        raise SystemExit(
            f"[STEP5][ERROR] Tidak ada file scene_*.mp4 di {args.scenes_dir}. "
            "Jalankan Blender render (step4_blender_scene.py) terlebih dahulu."
        )
    if missing:
        print(f"[STEP5][WARN] Scene belum ada: {', '.join(missing)}. Lanjut dengan {len(scene_files)} scene yang tersedia.")

    concat_list = args.scenes_dir / "concat_list.txt"
    merged_video = args.scenes_dir / "merged_raw.mp4"
    concat_scenes(scene_files, concat_list, merged_video)

    levels = timeline.get("mix_levels", {})
    vo_gain = float(levels.get("vo_gain", 1.0))
    bgm_gain = float(levels.get("bgm_gain", 0.10))
    sfx_gain = float(levels.get("sfx_gain", 0.12))

    if args.mode == "preview":
        w, h, fps, crf = 540, 960, 15, 26
    else:
        w, h = timeline.get("resolution_final", [1080, 1920])
        fps = int(timeline.get("fps", 30))
        crf = 18

    args.out.parent.mkdir(parents=True, exist_ok=True)
    mix_and_export(
        video_in=merged_video,
        vo_mp3=args.audio,
        bgm_wav=args.bgm,
        sfx_wav=args.sfx,
        ass_path=args.ass,
        out_mp4=args.out,
        vo_gain=vo_gain,
        bgm_gain=bgm_gain,
        sfx_gain=sfx_gain,
        width=w,
        height=h,
        fps=fps,
        crf=crf,
    )
    print(f"[STEP5] SELESAI! Output akhir siap dipublikasikan: {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
