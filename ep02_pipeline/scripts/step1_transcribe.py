#!/usr/bin/env python3
"""
Step 1: Ekstraksi Transkrip & Subtitle Bahasa Indonesia Otomatis (.srt & .ass).

Menggunakan SYSTRAN/faster-whisper jika tersedia di environment.
Jika faster-whisper belum terpasang atau gagal (mis. offline), otomatis memakai
subtitles_seed.srt yang sudah disinkronkan dengan timeline_ep02.json, lalu
menghasilkan file .ass vertikal 9:16 siap burn-in untuk TikTok/Reels/Shorts.
"""
from __future__ import annotations

import argparse
import json
import re
import textwrap
from pathlib import Path
from typing import List, Dict, Any

SPEAKER_COLORS_ASS = {
    # Format ASS BGR (&H00BBGGRR)
    "narrator": "&H00E8E8E8",
    "zezen": "&H0066D1FF",      # Kuning hangat
    "dekdun": "&H007CE08A",     # Hijau cerah
    "omyek": "&H00B5D8FF",      # Cream hangat
    "nekdin": "&H008CD2F5",     # Emas lembut
    "tuyul": "&H009CD4A3",      # Hijau pastel
    "pocong": "&H00E4E8DF",     # Putih kain
    "kuntilanak": "&H00D4C4E8", # Pucat mistis
}

SPEAKER_LABELS = {
    "narrator": "",
    "zezen": "ZEZEN",
    "dekdun": "DEK DUN",
    "omyek": "OM YEK",
    "nekdin": "NEK DIN",
    "tuyul": "TUYUL",
    "pocong": "POCONG",
    "kuntilanak": "KUNTILANAK",
}


def format_srt_ts(seconds: float) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    h, rem = divmod(ms_total, 3600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def format_ass_ts(seconds: float) -> str:
    cs_total = max(0, int(round(seconds * 100)))
    h, rem = divmod(cs_total, 3600_00)
    m, rem = divmod(rem, 60_00)
    s, cs = divmod(rem, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def wrap_indonesian(text: str, width: int = 34) -> str:
    clean = re.sub(r"\s+", " ", text.strip())
    lines = textwrap.wrap(clean, width=width, break_long_words=False)
    return "\n".join(lines[:3])


def write_srt(segments: List[Dict[str, Any]], out_path: Path) -> None:
    blocks = []
    for idx, seg in enumerate(segments, 1):
        txt = wrap_indonesian(seg["text"], width=38)
        blocks.append(
            f"{idx}\n{format_srt_ts(seg['start'])} --> {format_srt_ts(seg['end'])}\n{txt}\n"
        )
    out_path.write_text("\n".join(blocks), encoding="utf-8")


def write_ass(
    segments: List[Dict[str, Any]],
    out_path: Path,
    play_res_x: int = 1080,
    play_res_y: int = 1920,
) -> None:
    font_size = max(28, int(round(play_res_y * 0.032)))
    outline = max(2, int(round(play_res_y * 0.0028)))
    margin_v = int(round(play_res_y * 0.145))
    margin_lr = int(round(play_res_x * 0.08))

    header = f"""[Script Info]
Title: Zezen Universe - Episode 02: Rumah Tua dan Rahasia Foto Lama
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
PlayResX: {play_res_x}
PlayResY: {play_res_y}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,DejaVu Sans,{font_size},&H00FFFFFF,&H0000FFFF,&H00121010,&H96000000,1,0,0,0,100,100,0,0,1,{outline},2,2,{margin_lr},{margin_lr},{margin_v},1
Style: Narrator,DejaVu Sans,{int(font_size * 0.90)},&H00EFECE4,&H0000FFFF,&H00101214,&H96000000,0,1,0,0,100,100,0,0,1,{outline},2,2,{margin_lr},{margin_lr},{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header.rstrip()]
    for seg in segments:
        speaker = seg.get("speaker", "narrator")
        start_s = format_ass_ts(seg["start"])
        end_s = format_ass_ts(seg["end"])
        wrapped = wrap_indonesian(seg["text"], width=30).replace("\n", r"\N")
        if speaker == "narrator":
            lines.append(f"Dialogue: 0,{start_s},{end_s},Narrator,narrator,0,0,0,,{wrapped}")
        else:
            label = SPEAKER_LABELS.get(speaker, speaker.upper())
            color = SPEAKER_COLORS_ASS.get(speaker, "&H00FFFFFF")
            prefix = f"{{\\c{color}\\b1}}{label}:{{\\r}} " if label else ""
            lines.append(f"Dialogue: 0,{start_s},{end_s},Default,{speaker},0,0,0,,{prefix}{wrapped}")
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def match_speaker(start: float, end: float, timeline_dialogues: List[Dict[str, Any]]) -> str:
    mid = (start + end) * 0.5
    best_speaker = "narrator"
    best_overlap = -1.0
    for d in timeline_dialogues:
        ov = max(0.0, min(end, d["end"]) - max(start, d["start"]))
        if ov > best_overlap:
            best_overlap = ov
            best_speaker = d["speaker"]
        elif ov == 0.0 and d["start"] <= mid <= d["end"]:
            return d["speaker"]
    return best_speaker


def run_faster_whisper(
    audio_path: Path,
    model_size: str,
    timeline_dialogues: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    from faster_whisper import WhisperModel  # type: ignore

    print(f"[STEP1] Memuat faster-whisper model='{model_size}' (id)...")
    model = WhisperModel(model_size, device="auto", compute_type="int8")
    raw_segments, info = model.transcribe(
        str(audio_path),
        language="id",
        beam_size=5,
        vad_filter=True,
        word_timestamps=True,
    )
    print(f"[STEP1] Terdeteksi bahasa={info.language} prob={info.language_probability:.2f} dur={info.duration:.2f}s")

    results: List[Dict[str, Any]] = []
    for seg in raw_segments:
        txt = seg.text.strip()
        if not txt:
            continue
        speaker = match_speaker(float(seg.start), float(seg.end), timeline_dialogues)
        words = [
            {"word": w.word.strip(), "start": round(float(w.start), 3), "end": round(float(w.end), 3)}
            for w in (seg.words or [])
        ]
        results.append(
            {
                "start": round(float(seg.start), 3),
                "end": round(float(seg.end), 3),
                "speaker": speaker,
                "text": txt,
                "words": words,
            }
        )
    return results


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Transkrip otomatis Ep 02 dengan faster-whisper + fallback seed.")
    p.add_argument("--audio", type=Path, required=True, help="Path MP3 master ElevenLabs.")
    p.add_argument("--timeline", type=Path, required=True, help="Path timeline_ep02.json.")
    p.add_argument("--out-dir", type=Path, required=True, help="Folder output subtitle/JSON.")
    p.add_argument("--model", default="medium", help="Ukuran model faster-whisper (tiny/base/small/medium/large-v3).")
    p.add_argument("--res", default="1080x1920", help="Resolusi target ASS WxH.")
    p.add_argument("--skip-whisper", action="store_true", help="Langsung pakai timeline_ep02.json seed.")
    return p.parse_args()


def main() -> int:
    args = parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)
    timeline = json.loads(args.timeline.read_text(encoding="utf-8"))
    dialogues = timeline["dialogues"]

    w_str, h_str = args.res.lower().split("x")
    res_w, res_h = int(w_str), int(h_str)

    segments: List[Dict[str, Any]] = []
    source = "timeline_seed"
    if not args.skip_whisper:
        try:
            segments = run_faster_whisper(args.audio, args.model, dialogues)
            if segments:
                source = f"faster-whisper:{args.model}"
        except Exception as exc:
            print(f"[STEP1][WARN] faster-whisper tidak tersedia/gagal ({exc}). Beralih ke timeline seed presisi.")

    if not segments:
        segments = [
            {
                "start": d["start"],
                "end": d["end"],
                "speaker": d["speaker"],
                "emotion": d.get("emotion", "neutral"),
                "text": d["text"],
                "words": [],
            }
            for d in dialogues
        ]

    srt_path = args.out_dir / "subtitles.srt"
    ass_path = args.out_dir / "subtitles.ass"
    json_path = args.out_dir / "transcript.json"

    write_srt(segments, srt_path)
    write_ass(segments, ass_path, play_res_x=res_w, play_res_y=res_h)
    json_path.write_text(
        json.dumps({"source": source, "segment_count": len(segments), "segments": segments}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"[STEP1] Selesai ({source}) -> {srt_path.name}, {ass_path.name}, {json_path.name} ({len(segments)} segmen)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
