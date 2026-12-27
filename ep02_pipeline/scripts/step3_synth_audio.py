#!/usr/bin/env python3
"""
Step 3: Pengelola & Sintesis BGM/SFX Prosedural (Anti-Crash Fallback).

Membangun track `bgm_mixed.wav` dan `sfx_mixed.wav` sepanjang durasi audio master (169.72s)
yang langsung selaras dengan perubahan mood di setiap scene:
- Scene 0 (0.00–26.18s): mystery_tense (pad minor dingin + ketegangan hujan)
- Scene 1–2 (26.18–63.78s): comedy_light (pizzicato ringan riang-jenaka)
- Scene 3 (63.78–92.72s): warm_friendly (akord mayor hangat & tenang)
- Scene 4 (92.72–119.66s): mystery_emotional (pad dalam & piano lembut)
- Scene 5 (119.66–146.95s): comedy_chase (tempo cepat jenaka kejar-kejaran)
- Scene 6 (146.95–169.72s): mystery_emotional (fade-out misteri menyentuh)

Jika file eksternal ditemukan di `assets/bgm/<mood>.(mp3|wav)` atau
`assets/sfx/<nama>.(mp3|wav)`, file tersebut akan diprioritaskan.
Jika tidak ditemukan, script mengeluarkan peringatan dan otomatis mensintesis
audio WAV stereo 44.1kHz ringan menggunakan stdlib Python (tanpa crash).
"""
from __future__ import annotations

import argparse
import array
import json
import math
import random
import subprocess
import wave
from pathlib import Path
from typing import Dict, List, Optional, Tuple


SR = 44100


def find_asset(folder: Path, stem: str) -> Optional[Path]:
    for ext in (".wav", ".mp3", ".ogg", ".m4a", ".flac"):
        p = folder / f"{stem}{ext}"
        if p.exists():
            return p
    return None


def decode_audio_to_stereo_floats(path: Path, target_len_samples: int) -> List[float]:
    """Decode file audio eksternal ke interleaved stereo float [-1, 1] via FFmpeg."""
    cmd = [
        "ffmpeg", "-v", "error", "-i", str(path),
        "-ac", "2", "-ar", str(SR), "-f", "s16le", "-",
    ]
    raw = subprocess.check_output(cmd)
    arr = array.array("h")
    arr.frombytes(raw)
    if not arr:
        return [0.0] * (target_len_samples * 2)
    out = [0.0] * (target_len_samples * 2)
    src_len = len(arr)
    for i in range(target_len_samples * 2):
        out[i] = arr[i % src_len] / 32768.0
    return out


def write_stereo_wav(path: Path, samples_lr: List[float]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = array.array("h", (max(-32767, min(32767, int(s * 32767.0))) for s in samples_lr))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_mood_segment(mood: str, dur_sec: float, seed: int) -> List[float]:
    """Menghasilkan audio stereo ambient/musik prosedural sesuai mood scene."""
    rng = random.Random(seed)
    n = max(1, int(round(dur_sec * SR)))
    out = [0.0] * (n * 2)

    if mood == "mystery_tense":
        freqs = (110.0, 130.81, 164.81, 207.65)  # A minor + maj7 warna tegang
        for i in range(n):
            t = i / SR
            env = 0.55 + 0.25 * math.sin(2.0 * math.pi * 0.14 * t)
            val = sum(math.sin(2.0 * math.pi * f * t + k) * (0.18 / (k + 1)) for k, f in enumerate(freqs))
            pulse = 0.12 * math.sin(2.0 * math.pi * 1.15 * t) ** 4
            s = (val + pulse) * env * 0.65
            out[2 * i] = s * (0.92 + 0.08 * math.sin(t * 0.5))
            out[2 * i + 1] = s * (0.92 - 0.08 * math.sin(t * 0.5))
    elif mood == "comedy_light":
        notes = [261.63, 329.63, 392.00, 329.63, 293.66, 349.23, 392.00, 440.00]
        step = 0.28
        for i in range(n):
            t = i / SR
            idx = int(t / step) % len(notes)
            local = t - math.floor(t / step) * step
            env = math.exp(-local * 11.0)
            f = notes[idx]
            val = (math.sin(2.0 * math.pi * f * local) + 0.3 * math.sin(4.0 * math.pi * f * local)) * env
            bass = 0.16 * math.sin(2.0 * math.pi * (f * 0.5) * local) * math.exp(-local * 6.0)
            s = (val * 0.38 + bass)
            pan = 0.15 if idx % 2 == 0 else -0.15
            out[2 * i] = s * (1.0 - pan)
            out[2 * i + 1] = s * (1.0 + pan)
    elif mood == "warm_friendly":
        chords = [
            (261.63, 329.63, 392.00),  # C
            (220.00, 261.63, 329.63),  # Am
            (174.61, 220.00, 261.63),  # F
            (196.00, 246.94, 293.66),  # G
        ]
        bar = 3.2
        for i in range(n):
            t = i / SR
            ch = chords[int(t / bar) % len(chords)]
            local = t % bar
            fade = min(1.0, local / 0.45) * min(1.0, (bar - local) / 0.45 + 0.2)
            s = sum(math.sin(2.0 * math.pi * f * t) for f in ch) * 0.12 * fade
            out[2 * i] = s
            out[2 * i + 1] = s * 0.96
    elif mood == "comedy_chase":
        notes = [329.63, 392.00, 440.00, 493.88, 523.25, 493.88, 440.00, 392.00]
        step = 0.145
        for i in range(n):
            t = i / SR
            idx = int(t / step) % len(notes)
            local = t - math.floor(t / step) * step
            env = math.exp(-local * 15.0)
            f = notes[idx]
            val = (math.sin(2.0 * math.pi * f * local) + 0.25 * math.sin(6.0 * math.pi * f * local)) * env
            kick = 0.24 * math.sin(2.0 * math.pi * (85.0 - 45.0 * local / step) * local) * math.exp(-local * 18.0) if idx % 2 == 0 else 0.0
            s = val * 0.34 + kick * 0.5
            out[2 * i] = s
            out[2 * i + 1] = s
    else:  # mystery_emotional
        chords = [
            (196.00, 233.08, 293.66),  # Gm
            (174.61, 207.65, 261.63),  # Fm
            (155.56, 196.00, 233.08),  # Eb
            (146.83, 185.00, 220.00),  # D
        ]
        bar = 4.0
        mel = [392.0, 349.23, 311.13, 293.66]
        for i in range(n):
            t = i / SR
            ci = int(t / bar) % len(chords)
            local = t % bar
            pad = sum(math.sin(2.0 * math.pi * f * t) for f in chords[ci]) * 0.11
            bell = math.sin(2.0 * math.pi * mel[ci] * local) * math.exp(-local * 1.4) * 0.18
            s = pad + bell
            out[2 * i] = s * (0.95 + 0.05 * math.sin(t * 0.4))
            out[2 * i + 1] = s * (0.95 - 0.05 * math.sin(t * 0.4))

    # Crossfade halus di awal dan akhir segmen (0.8s)
    fade_n = min(n // 4, int(0.8 * SR))
    for k in range(fade_n):
        g = k / max(1, fade_n)
        out[2 * k] *= g
        out[2 * k + 1] *= g
        ri = n - 1 - k
        out[2 * ri] *= g
        out[2 * ri + 1] *= g
    return out


def add_rain_bed(buf: List[float], start_sec: float, end_sec: float, amp: float = 0.24) -> None:
    rng = random.Random(2026)
    i0 = max(0, int(start_sec * SR))
    i1 = min(len(buf) // 2, int(end_sec * SR))
    lp = 0.0
    for i in range(i0, i1):
        t = (i - i0) / SR
        dur = max(0.01, (i1 - i0) / SR)
        env = min(1.0, t / 0.8) * min(1.0, (dur - t) / 1.5)
        white = rng.uniform(-1.0, 1.0)
        lp = lp * 0.78 + white * 0.22
        hp = white - lp
        val = (lp * 0.55 + hp * 0.35) * amp * env
        buf[2 * i] += val
        buf[2 * i + 1] += val * 0.94


def add_thunder(buf: List[float], at_sec: float, amp: float = 0.65) -> None:
    rng = random.Random(int(at_sec * 100) + 17)
    i0 = max(0, int(at_sec * SR))
    dur_n = int(3.2 * SR)
    lp = 0.0
    for k in range(dur_n):
        idx = i0 + k
        if idx >= len(buf) // 2:
            break
        t = k / SR
        env = min(1.0, t / 0.06) * math.exp(-t * 1.15)
        raw = rng.uniform(-1.0, 1.0)
        lp = lp * 0.96 + raw * 0.04
        sub = math.sin(2.0 * math.pi * 48.0 * t) * 0.22
        val = (lp * 2.2 + sub) * env * amp
        buf[2 * idx] += val
        buf[2 * idx + 1] += val * 0.92


def add_cane_tap(buf: List[float], at_sec: float, amp: float = 0.45) -> None:
    i0 = max(0, int(at_sec * SR))
    dur_n = int(0.18 * SR)
    for k in range(dur_n):
        idx = i0 + k
        if idx >= len(buf) // 2:
            break
        t = k / SR
        val = (
            math.sin(2.0 * math.pi * 195.0 * t) * 0.65
            + math.sin(2.0 * math.pi * 520.0 * t) * 0.35
        ) * math.exp(-t * 32.0) * amp
        buf[2 * idx] += val
        buf[2 * idx + 1] += val


def add_door_creak(buf: List[float], at_sec: float, amp: float = 0.30) -> None:
    i0 = max(0, int(at_sec * SR))
    dur_n = int(1.1 * SR)
    for k in range(dur_n):
        idx = i0 + k
        if idx >= len(buf) // 2:
            break
        t = k / SR
        freq = 280.0 + 160.0 * math.sin(t * 9.0) - t * 90.0
        env = math.sin(math.pi * k / dur_n)
        val = (math.sin(2.0 * math.pi * freq * t) + 0.35 * math.sin(4.0 * math.pi * freq * t)) * env * amp
        buf[2 * idx] += val
        buf[2 * idx + 1] += val * 0.9


def add_dog_bark(buf: List[float], at_sec: float, amp: float = 0.48) -> None:
    for offset in (0.0, 0.24):
        i0 = max(0, int((at_sec + offset) * SR))
        dur_n = int(0.19 * SR)
        for k in range(dur_n):
            idx = i0 + k
            if idx >= len(buf) // 2:
                break
            t = k / SR
            f0 = 360.0 - 190.0 * (t / 0.19)
            env = math.sin(math.pi * k / dur_n) ** 0.7
            val = (
                math.sin(2.0 * math.pi * f0 * t) * 0.55
                + math.sin(2.0 * math.pi * f0 * 2.1 * t) * 0.35
                + math.sin(2.0 * math.pi * f0 * 3.2 * t) * 0.20
            ) * env * amp
            buf[2 * idx] += val
            buf[2 * idx + 1] += val


def clamp_stereo(buf: List[float]) -> List[float]:
    return [max(-0.98, min(0.98, v)) for v in buf]


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Build/synthesize BGM & SFX stems for Ep 02.")
    p.add_argument("--timeline", type=Path, required=True, help="Path timeline_ep02.json.")
    p.add_argument("--assets-dir", type=Path, required=True, help="Folder assets/ (berisi bgm/ dan sfx/).")
    p.add_argument("--out-dir", type=Path, required=True, help="Folder output WAV stem.")
    return p.parse_args()


def main() -> int:
    args = parse_args()
    timeline = json.loads(args.timeline.read_text(encoding="utf-8"))
    total_dur = float(timeline["duration_sec"])
    total_samples = int(round(total_dur * SR))

    bgm_dir = args.assets_dir / "bgm"
    sfx_dir = args.assets_dir / "sfx"

    # --- 1. BGM per mood scene ---
    bgm_buf = [0.0] * (total_samples * 2)
    for idx, scene in enumerate(timeline["scenes"]):
        mood = scene["bgm_mood"]
        s0 = float(scene["start"])
        s1 = float(scene["end"])
        seg_n = max(1, int(round((s1 - s0) * SR)))
        ext = find_asset(bgm_dir, mood)
        if ext:
            print(f"[STEP3] Memakai BGM eksternal '{ext.name}' untuk {scene['id']} ({mood})")
            seg = decode_audio_to_stereo_floats(ext, seg_n)
        else:
            print(f"[STEP3][WARN] BGM eksternal '{mood}.(wav/mp3)' tidak ditemukan di {bgm_dir}. Mensintesis ambient prosedural.")
            seg = synth_mood_segment(mood, s1 - s0, seed=100 + idx)

        i0 = int(round(s0 * SR))
        for k in range(min(seg_n, total_samples - i0)):
            bgm_buf[2 * (i0 + k)] += seg[2 * k]
            bgm_buf[2 * (i0 + k) + 1] += seg[2 * k + 1]

    # Fade out 3.5 detik terakhir pada ending misterius
    fade_out_n = min(total_samples, int(3.5 * SR))
    for k in range(fade_out_n):
        idx = total_samples - fade_out_n + k
        g = 1.0 - (k / max(1, fade_out_n))
        bgm_buf[2 * idx] *= g
        bgm_buf[2 * idx + 1] *= g

    # --- 2. SFX berlapis ---
    sfx_buf = [0.0] * (total_samples * 2)
    ext_rain = find_asset(sfx_dir, "rain")
    if ext_rain:
        print(f"[STEP3] Memakai SFX hujan eksternal '{ext_rain.name}'.")
        rain_n = int(round(27.5 * SR))
        rseg = decode_audio_to_stereo_floats(ext_rain, rain_n)
        for k in range(min(rain_n, total_samples)):
            sfx_buf[2 * k] += rseg[2 * k] * 0.45
            sfx_buf[2 * k + 1] += rseg[2 * k + 1] * 0.45
    else:
        print(f"[STEP3][WARN] SFX eksternal 'rain.(wav/mp3)' tidak ditemukan. Mensintesis hujan, petir, pintu, tongkat, & anjing.")
        add_rain_bed(sfx_buf, 0.0, 27.5, amp=0.25)
        add_rain_bed(sfx_buf, 27.5, 146.9, amp=0.05)  # hujan samar dari balik dinding
        add_rain_bed(sfx_buf, 146.9, 169.7, amp=0.03) # hujan mereda di ending

    for t_thunder in (2.1, 10.6, 22.8):
        add_thunder(sfx_buf, t_thunder, amp=0.58)
    add_door_creak(sfx_buf, 24.4, amp=0.35)
    for t_tap in (63.82, 64.45, 65.05):
        add_cane_tap(sfx_buf, t_tap, amp=0.48)
    for t_bark in (119.72, 127.15, 158.75):
        add_dog_bark(sfx_buf, t_bark, amp=0.46)

    bgm_out = args.out_dir / "bgm_mixed.wav"
    sfx_out = args.out_dir / "sfx_mixed.wav"
    write_stereo_wav(bgm_out, clamp_stereo(bgm_buf))
    write_stereo_wav(sfx_out, clamp_stereo(sfx_buf))
    print(f"[STEP3] Selesai -> {bgm_out.name}, {sfx_out.name} ({total_dur:.2f}s stereo 44.1kHz)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
