#!/usr/bin/env python3
"""
Step 2: Auto Lip-Sync Generator (Rhubarb Lip-Sync CLI + Fallback RMS Audio Envelope).

1. Mengonversi MP3 master ke WAV PCM 16-bit mono 16kHz via FFmpeg (tanpa mengubah durasi/kecepatan).
2. Jika binary `rhubarb` (DanielSWolf/rhubarb-lip-sync) tersedia di PATH atau --rhubarb-bin,
   jalankan Rhubarb dengan recognizer `phonetic` (optimal untuk Bahasa Indonesia non-Inggris).
3. Jika Rhubarb tidak terpasang, hitung kurva energi RMS per frame (30 FPS) murni dari stdlib Python
   sehingga mouth cues (A/B/C/D/X) tetap sinkron terhadap intonasi VO asli.
4. Memetakan setiap cue viseme ke karakter yang sedang berbicara berdasarkan timeline_ep02.json,
   sehingga HANYA karakter yang sedang berbicara yang melakukan lip-sync.
"""
from __future__ import annotations

import argparse
import json
import math
import shutil
import struct
import subprocess
import wave
from pathlib import Path
from typing import Any, Dict, List


# Mapping bukaan mulut (0.0 tertutup -> 1.0 terbuka lebar) untuk shape key / scale rahang Blender
VISEME_OPENNESS = {
    "A": 0.08,  # tertutup rapat (M, B, P)
    "B": 0.34,  # gigi sedikit rapat (K, S, T, konsonan)
    "C": 0.56,  # sedang terbuka (E, I)
    "D": 0.92,  # terbuka lebar (A)
    "E": 0.68,  # bulat sedang (O)
    "F": 0.44,  # bibir mengerucut (U, W)
    "G": 0.25,  # gigi atas di bibir bawah (F, V)
    "H": 0.48,  # lidah di atas (L)
    "X": 0.00,  # diam
}


def convert_to_wav(mp3_path: Path, wav_path: Path, sr: int = 16000) -> None:
    cmd = [
        "ffmpeg", "-y", "-i", str(mp3_path),
        "-ac", "1", "-ar", str(sr), "-c:a", "pcm_s16le",
        str(wav_path),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def run_rhubarb(wav_path: Path, out_json: Path, rhubarb_bin: str) -> List[Dict[str, Any]]:
    cmd = [
        rhubarb_bin,
        "-f", "json",
        "-r", "phonetic",
        "--machineReadable",
        "-o", str(out_json),
        str(wav_path),
    ]
    print(f"[STEP2] Menjalankan Rhubarb Lip-Sync: {' '.join(cmd)}")
    subprocess.run(cmd, check=True)
    data = json.loads(out_json.read_text(encoding="utf-8"))
    return data.get("mouthCues", [])


def rms_fallback_cues(wav_path: Path, step_sec: float = 0.05) -> List[Dict[str, Any]]:
    """Menghasilkan mouthCues (X/A/B/C/D/E) dari amplitudo RMS file WAV menggunakan stdlib."""
    cues: List[Dict[str, Any]] = []
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        n_frames = wf.getnframes()
        win = max(1, int(sr * step_sec))
        raw = wf.readframes(n_frames)

    samples = struct.unpack(f"<{n_frames}h", raw)
    # Hitung RMS puncak (persentil 95) untuk normalisasi adaptif
    rms_values: List[float] = []
    for i in range(0, len(samples), win):
        chunk = samples[i : i + win]
        if not chunk:
            continue
        mean_sq = sum(s * s for s in chunk) / len(chunk)
        rms_values.append(math.sqrt(mean_sq))

    if not rms_values:
        return [{"start": 0.0, "end": 0.1, "value": "X"}]

    sorted_rms = sorted(rms_values)
    p95 = max(1.0, sorted_rms[int(0.95 * (len(sorted_rms) - 1))])

    prev_val = None
    cue_start = 0.0
    for idx, val in enumerate(rms_values):
        t = idx * step_sec
        norm = min(1.0, val / p95)
        if norm < 0.07:
            vis = "X"
        elif norm < 0.22:
            vis = "A"
        elif norm < 0.40:
            vis = "B"
        elif norm < 0.62:
            vis = "C"
        elif norm < 0.80:
            vis = "E"
        else:
            vis = "D"

        if prev_val is None:
            prev_val = vis
            cue_start = t
        elif vis != prev_val:
            cues.append({"start": round(cue_start, 3), "end": round(t, 3), "value": prev_val})
            prev_val = vis
            cue_start = t

    end_t = round(len(samples) / sr, 3)
    if prev_val is not None:
        cues.append({"start": round(cue_start, 3), "end": end_t, "value": prev_val})
    return cues


def assign_speaker_tracks(
    cues: List[Dict[str, Any]],
    dialogues: List[Dict[str, Any]],
) -> Dict[str, List[Dict[str, Any]]]:
    speakers = sorted({d["speaker"] for d in dialogues})
    tracks: Dict[str, List[Dict[str, Any]]] = {sp: [] for sp in speakers}

    for d in dialogues:
        sp = d["speaker"]
        d_start, d_end = float(d["start"]), float(d["end"])
        for c in cues:
            c_s = max(d_start, float(c["start"]))
            c_e = min(d_end, float(c["end"]))
            if c_e <= c_s:
                continue
            vis = c["value"]
            tracks[sp].append(
                {
                    "start": round(c_s, 3),
                    "end": round(c_e, 3),
                    "viseme": vis,
                    "open": VISEME_OPENNESS.get(vis, 0.0),
                }
            )
    return tracks


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Auto lip-sync generator via Rhubarb / fallback RMS.")
    p.add_argument("--audio", type=Path, required=True, help="Path MP3 master ElevenLabs.")
    p.add_argument("--timeline", type=Path, required=True, help="Path timeline_ep02.json.")
    p.add_argument("--out-dir", type=Path, required=True, help="Folder output WAV & JSON visemes.")
    p.add_argument("--rhubarb-bin", default=None, help="Path executable rhubarb (opsional).")
    return p.parse_args()


def main() -> int:
    args = parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)
    timeline = json.loads(args.timeline.read_text(encoding="utf-8"))

    wav_path = args.out_dir / "master_16k.wav"
    convert_to_wav(args.audio, wav_path, sr=16000)

    rhubarb_bin = args.rhubarb_bin or shutil.which("rhubarb")
    raw_json = args.out_dir / "rhubarb_raw.json"
    source = "rms_fallback"
    cues: List[Dict[str, Any]] = []

    if rhubarb_bin and Path(rhubarb_bin).exists():
        try:
            cues = run_rhubarb(wav_path, raw_json, rhubarb_bin)
            source = "rhubarb"
        except Exception as exc:
            print(f"[STEP2][WARN] Rhubarb gagal ({exc}). Beralih ke fallback envelope RMS.")

    if not cues:
        if not rhubarb_bin:
            print("[STEP2][WARN] Binary `rhubarb` tidak ditemukan di PATH. Memakai fallback envelope RMS (stdlib).")
        cues = rms_fallback_cues(wav_path, step_sec=0.05)

    tracks = assign_speaker_tracks(cues, timeline["dialogues"])
    out_path = args.out_dir / "lipsync_visemes.json"
    payload = {
        "source": source,
        "duration_sec": timeline["duration_sec"],
        "total_cues": len(cues),
        "tracks": tracks,
    }
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"[STEP2] Selesai ({source}) -> {out_path.name} ({len(cues)} cues, {len(tracks)} pembicara)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
