#!/usr/bin/env node
/**
 * Template capture video Reels 9:16 langsung dari app asli Studio Desa 3D.
 *
 * Cara pakai:
 *   1. npm run build
 *   2. npx vite preview --port 4173 --host 127.0.0.1
 *   3. Cek keyframe dulu:
 *        node scripts/capture-reels.mjs --keyframes-only
 *   4. Render penuh + encode MP4 (butuh playwright & ffmpeg terpasang):
 *        node scripts/capture-reels.mjs
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const opts = {
    url: 'http://127.0.0.1:4173/?clean=1&hq=1',
    outDir: 'capture_out',
    width: 1080,
    height: 1920,
    fps: 30,
    keyframesOnly: false,
    softwareGl: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--url' && argv[i + 1]) opts.url = argv[++i];
    else if (a === '--out' && argv[i + 1]) opts.outDir = argv[++i];
    else if (a === '--width' && argv[i + 1]) opts.width = Number(argv[++i]);
    else if (a === '--height' && argv[i + 1]) opts.height = Number(argv[++i]);
    else if (a === '--fps' && argv[i + 1]) opts.fps = Number(argv[++i]);
    else if (a === '--keyframes-only') opts.keyframesOnly = true;
    else if (a === '--software-gl') opts.softwareGl = true;
  }
  return opts;
}

const STORYBOARD = {
  timeOfDay: 'sore',
  shots: [
    {
      id: 'PJK01_establishing_saung',
      durationSec: 3,
      mode: 'location',
      activeCharacter: 'saung_eksterior',
      cameraStart: { pos: [-16.5, 5.2, 5.8], target: [-8.4, 1.8, -1.2], fov: 48, rollDeg: 0 },
      cameraEnd: { pos: [-13.5, 4.1, 4.0], target: [-8.4, 1.7, -1.2], fov: 45, rollDeg: 0 },
    },
    {
      id: 'PJK02_zezen_arrives',
      durationSec: 3,
      mode: 'explore',
      exploreActor: 'zezen',
      vehicle: 'foot',
      transform: { x: -10.2, z: 2.2, yawRad: 0.45 },
      expression: 'happy',
      pose: 'walk',
      cameraStart: { pos: [-13.8, 2.0, 5.6], target: [-10.2, 1.0, 2.2], fov: 38, rollDeg: 0 },
      cameraEnd: { pos: [-12.8, 2.1, 4.6], target: [-10.2, 1.0, 2.2], fov: 36, rollDeg: 0 },
    },
    {
      id: 'PJK03_omyek_with_axe',
      durationSec: 3,
      mode: 'explore',
      exploreActor: 'omyek',
      vehicle: 'foot',
      prop: 'kapak',
      transform: { x: -8.8, z: 1.1, yawRad: 2.8 },
      expression: 'happy',
      pose: 'idle',
      cameraStart: { pos: [-5.6, 2.0, 4.0], target: [-8.8, 1.2, 1.1], fov: 38, rollDeg: 0 },
      cameraEnd: { pos: [-6.2, 1.8, 3.2], target: [-8.8, 1.2, 1.1], fov: 35, rollDeg: 0 },
    },
    {
      id: 'PJK04_cutting_bamboo_tool',
      durationSec: 3,
      mode: 'explore',
      exploreActor: 'omyek',
      vehicle: 'foot',
      prop: 'gergaji',
      transform: { x: -7.8, z: 0.0, yawRad: 1.8 },
      expression: 'normal',
      pose: 'crouch',
      cameraStart: { pos: [-4.9, 1.35, 2.4], target: [-7.8, 0.9, 0.0], fov: 32, rollDeg: 0 },
      cameraEnd: { pos: [-5.2, 1.25, 1.8], target: [-7.8, 0.9, 0.0], fov: 30, rollDeg: 0 },
    },
    {
      id: 'PJK05_dekdun_digging',
      durationSec: 3,
      mode: 'explore',
      exploreActor: 'dekdun',
      vehicle: 'foot',
      prop: 'cangkul',
      transform: { x: -6.2, z: -2.4, yawRad: 0.2 },
      expression: 'happy',
      pose: 'crouch',
      cameraStart: { pos: [-9.2, 1.5, 0.2], target: [-6.2, 0.8, -2.4], fov: 34, rollDeg: 0 },
      cameraEnd: { pos: [-8.4, 1.45, -0.4], target: [-6.2, 0.8, -2.4], fov: 32, rollDeg: 0 },
    },
    {
      id: 'PJK06_zezen_sabit',
      durationSec: 3,
      mode: 'explore',
      exploreActor: 'zezen',
      vehicle: 'foot',
      prop: 'sabit',
      transform: { x: -9.8, z: -3.0, yawRad: 0.7 },
      expression: 'surprised',
      pose: 'idle',
      cameraStart: { pos: [-12.5, 1.55, -0.2], target: [-9.8, 0.8, -3.0], fov: 34, rollDeg: 0 },
      cameraEnd: { pos: [-11.8, 1.5, -0.8], target: [-9.8, 0.8, -3.0], fov: 32, rollDeg: 0 },
    },
    {
      id: 'PJK07_saung_and_new_garden',
      durationSec: 3,
      mode: 'location',
      activeCharacter: 'saung_eksterior',
      cameraStart: { pos: [-15.0, 5.0, 5.0], target: [-8.4, 1.5, -1.2], fov: 46, rollDeg: 0 },
      cameraEnd: { pos: [-12.0, 4.2, 2.5], target: [-8.4, 1.5, -1.2], fov: 42, rollDeg: 0 },
    },
    {
      id: 'PJK08_zezen_closing',
      durationSec: 3,
      mode: 'explore',
      exploreActor: 'zezen',
      vehicle: 'foot',
      transform: { x: -8.4, z: -1.2, yawRad: 0.45 },
      pose: 'wave',
      expression: 'happy',
      talking: true,
      cameraStart: { pos: [-6.2, 1.65, 1.0], target: [-8.4, 1.0, -1.2], fov: 34, rollDeg: 0 },
      cameraEnd: { pos: [-6.5, 1.7, 0.6], target: [-8.4, 1.0, -1.2], fov: 32, rollDeg: 0 },
    },
  ],
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpVec3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error(
      'Playwright belum tersedia di environment ini. Jangan bikin HTML mandiri — pasang playwright atau jalankan skrip ini di mesin lokal yang memiliki Chromium + Playwright.',
    );
    process.exit(1);
  }

  if (!opts.keyframesOnly) {
    const ffCheck = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    if (ffCheck.status !== 0) {
      console.error('ffmpeg belum tersedia. Gunakan --keyframes-only atau pasang ffmpeg terlebih dahulu.');
      process.exit(1);
    }
  }

  const framesDir = path.join(opts.outDir, 'frames');
  const keyframesDir = path.join(opts.outDir, 'keyframes');
  fs.mkdirSync(keyframesDir, { recursive: true });
  if (!opts.keyframesOnly) fs.mkdirSync(framesDir, { recursive: true });

  const launchArgs = [
    '--use-gl=angle',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
  ];
  if (opts.softwareGl) {
    launchArgs.push('--use-angle=swiftshader');
  }

  let browser;
  try {
    browser = await playwright.chromium.launch({
      headless: true,
      args: launchArgs,
    });
  } catch (err) {
    if (opts.softwareGl) throw err;
    console.warn('Launch default gagal, mencoba fallback CPU/SwiftShader...');
    browser = await playwright.chromium.launch({
      headless: true,
      args: [...launchArgs, '--use-angle=swiftshader'],
    });
  }

  try {
    const context = await browser.newContext({
      viewport: { width: opts.width, height: opts.height },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.goto(opts.url, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForFunction(() => Boolean(window.__studioCapture), { timeout: 60000 });

    const info = await page.evaluate(() => {
      const api = window.__studioCapture;
      api.setPaused(true);
      return api.getInfo();
    });

    console.log('Studio Capture Info:', info);
    if (info.rawSoftwareGl && info.forceHq) {
      console.log('Mode render: CPU/SwiftShader dengan ?hq=1 (antialias & shadowMap tetap aktif).');
    } else if (info.isSoftwareGl) {
      console.log('Mode render: CPU/SwiftShader standar (tambahkan ?hq=1 pada URL untuk bayangan & AA penuh).');
    }

    let globalFrame = 0;

    for (const shot of STORYBOARD.shots) {
      await page.evaluate(
        ({ s, timeOfDay }) => {
          const api = window.__studioCapture;
          api.setTimeOfDay(timeOfDay);
          api.setTalking(false);
          api.setExploreMoveInput(0, 0);

          if (s.mode === 'explore') {
            api.setExploreMode(true, s.exploreActor);
            api.setExploreVehicle(s.vehicle ?? 'foot');
            api.setExploreProp(s.prop ?? 'none');
            if (s.transform) {
              api.setExploreTransform(s.transform.x, s.transform.z, s.transform.yawRad, s.transform.y);
            }
          } else {
            api.setExploreMode(false, 'bayu');
            api.setActiveCharacter(s.activeCharacter ?? 'rumah_desa');
          }

          if (s.doors) {
            for (const [doorId, open] of Object.entries(s.doors)) {
              api.setDoorOpen(doorId, Boolean(open));
            }
          }
          if (typeof s.roofOpen === 'boolean') api.setHouseRoofOpen(s.roofOpen);
          if (s.pose) api.setPose(s.pose);
          if (s.expression) api.setExpression(s.expression);
          if (typeof s.talking === 'boolean') api.setTalking(s.talking);

          // Warmup frame agar animasi pintu/kamera/culling stabil
          const warmup = s.doors ? 30 : 4;
          for (let i = 0; i < warmup; i++) api.stepFrame(1 / 60);

          if (s.stunt) api.triggerExploreStunt(s.stunt);
        },
        { s: shot, timeOfDay: STORYBOARD.timeOfDay },
      );

      const totalFrames = Math.max(1, Math.round(shot.durationSec * opts.fps));
      const midFrame = Math.floor(totalFrames / 2);

      for (let f = 0; f < totalFrames; f++) {
        const shouldCapture = opts.keyframesOnly ? f === midFrame : true;
        if (opts.keyframesOnly && f > midFrame) break;

        const u = totalFrames > 1 ? f / (totalFrames - 1) : 0;
        const pos = lerpVec3(shot.cameraStart.pos, shot.cameraEnd.pos, u);
        const target = lerpVec3(shot.cameraStart.target, shot.cameraEnd.target, u);
        const fov = lerp(shot.cameraStart.fov, shot.cameraEnd.fov, u);
        const rollDeg = lerp(shot.cameraStart.rollDeg ?? 0, shot.cameraEnd.rollDeg ?? 0, u);

        await page.evaluate(
          ({ pos, target, fov, rollDeg, dt }) => {
            const api = window.__studioCapture;
            api.setCamera(pos, target, fov, rollDeg);
            api.stepFrame(dt);
          },
          { pos, target, fov, rollDeg, dt: 1 / opts.fps },
        );

        if (shouldCapture) {
          if (f === midFrame) {
            await page.screenshot({
              path: path.join(keyframesDir, `${shot.id}_mid.png`),
              type: 'png',
              timeout: 60000,
            });
          }
          if (!opts.keyframesOnly) {
            const file = path.join(framesDir, `frame_${String(globalFrame).padStart(5, '0')}.png`);
            await page.screenshot({ path: file, type: 'png', timeout: 60000 });
            globalFrame++;
          }
        }
      }
      console.log(`Selesai shot: ${shot.id}`);
    }

    if (!opts.keyframesOnly) {
      const mp4Path = path.join(opts.outDir, 'reels.mp4');
      const res = spawnSync(
        'ffmpeg',
        [
          '-y',
          '-framerate',
          String(opts.fps),
          '-i',
          path.join(framesDir, 'frame_%05d.png'),
          '-c:v',
          'libx264',
          '-crf',
          '16',
          '-preset',
          'slow',
          '-profile:v',
          'high',
          '-level',
          '4.2',
          '-pix_fmt',
          'yuv420p',
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          '-movflags',
          '+faststart',
          mp4Path,
        ],
        { stdio: 'inherit' },
      );
      if (res.status !== 0) process.exit(res.status ?? 1);
      console.log(`Video selesai: ${mp4Path}`);
    } else {
      console.log(`Keyframe tersimpan di: ${keyframesDir}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
