import { createZezenVillaRenderer } from './villaRender';

const canvas = document.querySelector<HTMLCanvasElement>('#villa-canvas');
const timeline = document.querySelector<HTMLInputElement>('#timeline');
const playButton = document.querySelector<HTMLButtonElement>('#play');
const saveButton = document.querySelector<HTMLButtonElement>('#save');
const readout = document.querySelector<HTMLDivElement>('#readout');

if (!canvas || !timeline || !playButton || !saveButton || !readout) {
  throw new Error('Villa preview UI is incomplete.');
}

const FPS = 30;
const TOTAL_FRAMES = 2382;
let renderer: Awaited<ReturnType<typeof createZezenVillaRenderer>> | null = null;
let frame = 0;
let playing = false;
let lastTick = 0;
let raf = 0;

const showFrame = (nextFrame: number): void => {
  frame = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(nextFrame)));
  timeline.value = String(frame);
  renderer?.renderFrame(frame, FPS);
  const seconds = frame / FPS;
  readout.textContent = `Frame ${frame + 1}/${TOTAL_FRAMES} • ${seconds.toFixed(2)}s / 79.40s`;
};

const tick = (now: number): void => {
  if (!playing) return;
  if (!lastTick || now - lastTick >= 1000 / FPS) {
    lastTick = now;
    if (frame >= TOTAL_FRAMES - 1) {
      playing = false;
      playButton.textContent = 'Putar';
      return;
    }
    showFrame(frame + 1);
  }
  raf = requestAnimationFrame(tick);
};

try {
  renderer = await createZezenVillaRenderer(canvas);
  showFrame(Number(new URLSearchParams(location.search).get('frame') ?? 0));
  playButton.addEventListener('click', () => {
    playing = !playing;
    playButton.textContent = playing ? 'Jeda' : 'Putar';
    lastTick = 0;
    cancelAnimationFrame(raf);
    if (playing) raf = requestAnimationFrame(tick);
  });
  timeline.addEventListener('input', () => showFrame(Number(timeline.value)));
  saveButton.addEventListener('click', () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `zezen-villa-frame-${String(frame + 1).padStart(4, '0')}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  });
  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(raf);
    renderer?.dispose();
  });
} catch (error) {
  console.error(error);
  readout.textContent = `Gagal memuat preview: ${error instanceof Error ? error.message : String(error)}`;
}