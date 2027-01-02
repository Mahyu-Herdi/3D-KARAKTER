import { createZezenVillaRenderer } from './villaRender';

const canvas = document.querySelector<HTMLCanvasElement>('#villa-canvas')!;
const timeline = document.querySelector<HTMLInputElement>('#timeline')!;
const playButton = document.querySelector<HTMLButtonElement>('#play')!;
const saveButton = document.querySelector<HTMLButtonElement>('#save')!;
const resetButton = document.querySelector<HTMLButtonElement>('#reset')!;
const recordButton = document.querySelector<HTMLButtonElement>('#record')!;
const voiceInput = document.querySelector<HTMLInputElement>('#voice')!;
const voiceAudio = document.querySelector<HTMLAudioElement>('#voice-audio')!;
const readout = document.querySelector<HTMLDivElement>('#readout')!;
const FPS = 30;
const TOTAL_FRAMES = 2382;
let renderer: Awaited<ReturnType<typeof createZezenVillaRenderer>> | null = null;
let frame = 0;
let playing = false;
let recording = false;
let raf = 0;
let lastTick = 0;
let voiceUrl: string | null = null;

function showFrame(value: number) {
  frame = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(value)));
  timeline.value = String(frame);
  renderer?.renderFrame(frame, FPS);
  readout.textContent = `Frame ${frame + 1}/${TOTAL_FRAMES} • ${(frame / FPS).toFixed(2)} detik`;
}
function stopPlayback() {
  playing = false;
  cancelAnimationFrame(raf);
  playButton.textContent = 'Putar';
}
function tick(now: number) {
  if (!playing) return;
  if (!lastTick || now - lastTick >= 1000 / FPS) {
    lastTick = now;
    if (frame >= TOTAL_FRAMES - 1) { stopPlayback(); return; }
    showFrame(frame + 1);
  }
  raf = requestAnimationFrame(tick);
}

try {
  renderer = await createZezenVillaRenderer(canvas);
  showFrame(0);
  voiceInput.addEventListener('change', () => {
    const file = voiceInput.files?.[0];
    if (!file) return;
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    voiceUrl = URL.createObjectURL(file);
    voiceAudio.src = voiceUrl;
    readout.textContent = `VO dipilih: ${file.name}`;
  });
  playButton.addEventListener('click', () => {
    if (recording) return;
    if (playing) stopPlayback();
    else {
      if (frame >= TOTAL_FRAMES - 1) showFrame(0);
      playing = true; lastTick = 0; playButton.textContent = 'Jeda';
      raf = requestAnimationFrame(tick);
    }
  });
  timeline.addEventListener('input', () => { if (!recording) showFrame(Number(timeline.value)); });
  resetButton.addEventListener('click', () => {
    if (recording) return;
    stopPlayback(); voiceAudio.pause(); voiceAudio.currentTime = 0; showFrame(0);
  });
  saveButton.addEventListener('click', () => canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `zezen-villa-frame-${String(frame + 1).padStart(4, '0')}.png`;
    a.click(); URL.revokeObjectURL(url);
  }, 'image/png'));

  recordButton.addEventListener('click', async () => {
    if (recording) return;
    const mime = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm']
      .find((type) => MediaRecorder.isTypeSupported(type));
    if (!mime) { readout.textContent = 'Browser tidak mendukung perekaman video.'; return; }
    recording = true; stopPlayback(); showFrame(0);
    for (const control of [recordButton,playButton,saveButton,resetButton,timeline,voiceInput]) control.disabled = true;
    recordButton.textContent = 'Sedang merekam…';
    let audioContext: AudioContext | null = null;
    let audioSource: MediaElementAudioSourceNode | null = null;
    let audioTracks: MediaStreamTrack[] = [];
    try {
      const tracks = [...canvas.captureStream(FPS).getVideoTracks()];
      if (voiceUrl) {
        audioContext = new AudioContext();
        await audioContext.resume();
        audioSource = audioContext.createMediaElementSource(voiceAudio);
        const destination = audioContext.createMediaStreamDestination();
        audioSource.connect(destination);
        audioTracks = destination.stream.getAudioTracks();
        tracks.push(...audioTracks);
        voiceAudio.currentTime = 0;
        await voiceAudio.play();
      }
      const recorder = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 8_000_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      const completed = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }));
        recorder.onerror = () => reject(new Error('MediaRecorder gagal.'));
      });
      recorder.start(1000);
      const started = performance.now();
      while (frame < TOTAL_FRAMES - 1) {
        const next = Math.min(TOTAL_FRAMES - 1, Math.floor((performance.now() - started) * FPS / 1000));
        if (next > frame) showFrame(next);
        readout.textContent = `Render video: ${(frame / FPS).toFixed(1)} / 79.4 detik`;
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      await new Promise((resolve) => window.setTimeout(resolve, 120));
      recorder.stop();
      const blob = await completed;
      const ext = recorder.mimeType.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `ZEZEN_VILA_MINIATUR.${ext}`;
      a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      readout.textContent = `Rekaman selesai • ${ext.toUpperCase()} • ${(blob.size / 1048576).toFixed(1)} MB`;
    } catch (error) {
      readout.textContent = `Gagal merekam: ${error instanceof Error ? error.message : String(error)}`;
    } finally {
      voiceAudio.pause(); audioSource?.disconnect(); audioTracks.forEach((track) => track.stop());
      await audioContext?.close();
      recording = false;
      for (const control of [recordButton,playButton,saveButton,resetButton,timeline,voiceInput]) control.disabled = false;
      recordButton.textContent = 'Rekam video 9:16';
      showFrame(frame);
    }
  });
  window.addEventListener('beforeunload', () => {
    stopPlayback(); renderer?.dispose();
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
  });
} catch (error) {
  console.error(error);
  readout.textContent = `Gagal memuat preview: ${error instanceof Error ? error.message : String(error)}`;
}