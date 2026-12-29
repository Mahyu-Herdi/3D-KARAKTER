# Zezen Universe — Miniature Villa Render

## Renderer entrypoint
Open `/villa-render.html` through the Vite dev server. This is isolated from the existing character viewer.

```bash
npm install
npm run dev -- --host 0.0.0.0
```

Preview:
`http://localhost:3000/villa-render.html`

The page exposes a deterministic renderer at `window.zezenVilla`. To render an exact frame:
`window.zezenVilla.renderFrame(frameNumber, 30)`

## Capture frames
Python 3 + Playwright + Chromium and FFmpeg are required. Install Playwright in the render environment and install its Chromium browser.

```bash
pip install playwright
playwright install chromium
python tools/capture_villa_frames.py --fps 30 --duration 79.386 --out render/villa-frames
```

This creates numbered PNG frames at 1080×1920. The expected frame count is 2,382.

## Assemble silent video and mix supplied audio

```bash
ffmpeg -framerate 30 -i render/villa-frames/frame_%06d.png -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p render/villa_silent.mp4
ffmpeg -i render/villa_silent.mp4 -i VO.mp3 -stream_loop -1 -i BGM.mp3 -filter_complex "[1:a]volume=1.0[vo];[2:a]volume=0.10[bgm];[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest ZEZEN_VILA_MINIATUR_FINAL.mp4
```

Put the supplied narration file at `VO.mp3` and the chosen instrumental at `BGM.mp3`. Keep narration at 100%; adjust BGM only if the mix masks speech.

## Important validation note
The renderer and capture pipeline are additive source code. Run the repository typecheck/build and a short browser smoke test before committing a final render. If the browser cannot create a WebGL context in headless mode, run Chromium with GPU acceleration enabled or use a desktop browser for frame capture.
