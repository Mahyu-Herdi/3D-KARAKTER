#!/usr/bin/env python3
"""Capture deterministic PNG frames from villa-render.html using Playwright."""
from __future__ import annotations
import argparse
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:3000/villa-render.html?manual=1")
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--duration", type=float, default=79.386)
    parser.add_argument("--out", default="render/villa-frames")
    parser.add_argument("--width", type=int, default=1080)
    parser.add_argument("--height", type=int, default=1920)
    args = parser.parse_args()

    total_frames = round(args.duration * args.fps)
    output = Path(args.out)
    output.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, args=["--use-gl=angle", "--use-angle=swiftshader"])
        page = browser.new_page(
            viewport={"width": args.width, "height": args.height},
            device_scale_factor=1,
        )
        page.goto(args.url, wait_until="networkidle")
        page.wait_for_function("window.zezenVilla && typeof window.zezenVilla.renderFrame === 'function'")
        canvas = page.locator("#villa-canvas")
        for frame in range(total_frames):
            page.evaluate(
                "({frame, fps}) => window.zezenVilla.renderFrame(frame, fps)",
                {"frame": frame, "fps": args.fps},
            )
            data_url = page.evaluate("document.querySelector('#villa-canvas').toDataURL('image/png')")
            image_bytes = base64.b64decode(data_url.split(',', 1)[1])
            (output / f"frame_{frame:06d}.png").write_bytes(image_bytes)
            if frame % 150 == 0:
                print(f"Captured {frame}/{total_frames} frames")
        browser.close()
    print(f"Done: {total_frames} frames at {args.fps} fps -> {output}")


if __name__ == "__main__":
    main()
