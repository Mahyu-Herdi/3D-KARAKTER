import * as THREE from 'three';
import {
  buildBambooWeavePbr,
  buildGrassPbr,
  buildMicroDetailPack,
  buildMudPbr,
  buildThatchPbr,
  buildWaterRippleNormal,
  buildWoodPbr,
} from './pbrWeathering';

export interface TaniMaterialSet {
  // Woods & bamboo
  woodWarm: THREE.MeshStandardMaterial;
  woodAged: THREE.MeshStandardMaterial;
  woodDusty: THREE.MeshStandardMaterial;
  woodFurniture: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  bambooWoven: THREE.MeshStandardMaterial;
  bambooPole: THREE.MeshStandardMaterial;
  rumbiaThatch: THREE.MeshStandardMaterial;
  zincTrim: THREE.MeshStandardMaterial;
  // Metals
  ironForged: THREE.MeshStandardMaterial;
  ironDirt: THREE.MeshStandardMaterial;
  steelBlade: THREE.MeshStandardMaterial;
  steelClean: THREE.MeshStandardMaterial;
  aluminum: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  darkChassis: THREE.MeshStandardMaterial;
  carbonFiber: THREE.MeshPhysicalMaterial;
  // Painted machine & prop finishes
  sprayerBlue: THREE.MeshPhysicalMaterial;
  sprayerOrange: THREE.MeshStandardMaterial;
  tractorRed: THREE.MeshPhysicalMaterial;
  transplanterGreen: THREE.MeshPhysicalMaterial;
  modernWhite: THREE.MeshPhysicalMaterial;
  harvesterEmerald: THREE.MeshPhysicalMaterial;
  harvesterAccent: THREE.MeshStandardMaterial;
  droneOrange: THREE.MeshPhysicalMaterial;
  tankTranslucent: THREE.MeshPhysicalMaterial;
  glassTinted: THREE.MeshPhysicalMaterial;
  cabGlassClear: THREE.MeshPhysicalMaterial;
  rubberTire: THREE.MeshStandardMaterial;
  rubberBlack: THREE.MeshStandardMaterial;
  plasticRugged: THREE.MeshStandardMaterial;
  // Smart farming screens & LEDs
  solarPanel: THREE.MeshPhysicalMaterial;
  droneScreen: THREE.MeshStandardMaterial;
  tabletScreen: THREE.MeshStandardMaterial;
  ledGreen: THREE.MeshStandardMaterial;
  ledAmber: THREE.MeshStandardMaterial;
  ledWhite: THREE.MeshStandardMaterial;
  // Environment & fields
  mudSoil: THREE.MeshStandardMaterial;
  mudBund: THREE.MeshStandardMaterial;
  grassBund: THREE.MeshStandardMaterial;
  paddyWater: THREE.MeshPhysicalMaterial;
  riceStalkGreen: THREE.MeshStandardMaterial;
  riceStalkGold: THREE.MeshStandardMaterial;
  ricePanicleGold: THREE.MeshStandardMaterial;
  burlapSack: THREE.MeshStandardMaterial;
  sackRope: THREE.MeshStandardMaterial;
  // Food & dining
  ceramicWhite: THREE.MeshPhysicalMaterial;
  ceramicCream: THREE.MeshPhysicalMaterial;
  ceramicBowl: THREE.MeshPhysicalMaterial;
  coffeeLiquid: THREE.MeshPhysicalMaterial;
  steamSpriteTex: THREE.CanvasTexture;
  cookedRice: THREE.MeshStandardMaterial;
  sambalRed: THREE.MeshPhysicalMaterial;
  saltedFish: THREE.MeshStandardMaterial;
  omeletGold: THREE.MeshStandardMaterial;
  cucumberGreen: THREE.MeshStandardMaterial;
  chiliAccent: THREE.MeshStandardMaterial;
  redCord: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const t = trackTex(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  } else {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  return t;
}

function createSoilIronTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#5a626b');
  g.addColorStop(0.5, '#4c5259');
  g.addColorStop(0.76, '#6e5842');
  g.addColorStop(1, '#7c5d3f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle dry soil flecks near blade edge
  for (let i = 0; i < 240; i++) {
    const x = (i * 61) % 256;
    const y = 115 + ((i * 89) % 140);
    const r = 2 + (i % 7);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 96, 62, 0.48)' : 'rgba(92, 66, 42, 0.36)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTex(c, maxAniso, trackTex);
}

function createBurlapTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c8aa7a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 6) {
    ctx.fillStyle = i % 12 === 0 ? 'rgba(92, 68, 38, 0.22)' : 'rgba(255, 244, 220, 0.14)';
    ctx.fillRect(0, i, 256, 2);
    ctx.fillRect(i, 0, 2, 256);
  }
  // Subtle harvest green stencil band
  ctx.fillStyle = 'rgba(42, 104, 52, 0.65)';
  ctx.fillRect(0, 112, 256, 6);
  ctx.fillRect(0, 144, 256, 6);
  ctx.fillStyle = 'rgba(42, 104, 52, 0.8)';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GABAH PILIHAN', 128, 131);
  return finalizeColorTex(c, maxAniso, trackTex);
}

function createSolarTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0e2854';
  ctx.fillRect(0, 0, 256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, 'rgba(56, 128, 224, 0.45)');
  g.addColorStop(0.5, 'rgba(12, 34, 72, 0.1)');
  g.addColorStop(1, 'rgba(96, 180, 255, 0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(210, 228, 255, 0.72)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    const p = i * 64;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190, 212, 240, 0.35)';
  ctx.lineWidth = 1;
  for (let x = 16; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  return finalizeColorTex(c, maxAniso, trackTex);
}

function createCarbonTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const even = ((x / 8) + (y / 8)) % 2 === 0;
      ctx.fillStyle = even ? '#272d36' : '#14171c';
      ctx.fillRect(x, y, 7, 7);
    }
  }
  return finalizeColorTex(c, maxAniso, trackTex, 4, 4);
}

function createTireTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1f2226';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#333840';
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y + 8);
    ctx.lineTo(118, y + 24);
    ctx.lineTo(118, y + 32);
    ctx.lineTo(0, y + 18);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(256, y + 8);
    ctx.lineTo(138, y + 24);
    ctx.lineTo(138, y + 32);
    ctx.lineTo(256, y + 18);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeColorTex(c, maxAniso, trackTex, 1, 3);
}

function createDroneScreenTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#0c1622';
  ctx.fillRect(0, 0, 512, 320);
  // Paddy map grid
  ctx.fillStyle = '#153428';
  ctx.fillRect(20, 48, 300, 248);
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 20; x <= 320; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, 48);
    ctx.lineTo(x, 296);
    ctx.stroke();
  }
  for (let y = 48; y <= 296; y += 31) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(320, y);
    ctx.stroke();
  }
  // Flight spray path
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(48, 80);
  ctx.lineTo(292, 80);
  ctx.lineTo(292, 130);
  ctx.lineTo(48, 130);
  ctx.lineTo(48, 180);
  ctx.lineTo(230, 180);
  ctx.stroke();
  // Active drone blip
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.arc(230, 180, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top status bar
  ctx.fillStyle = '#142336';
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.fillText('RTK LOCK', 18, 24);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('BAT 87%', 395, 24);

  // Right telemetry column
  const stats = [
    ['TINGGI', '3.2 m', '#38bdf8'],
    ['TANGKI', '74%', '#4ade80'],
    ['FLOW', '4.8 L/m', '#fbbf24'],
    ['ANGIN', '2.1 m/s', '#e2e8f0'],
  ];
  stats.forEach(([k, v, col], idx) => {
    const sy = 56 + idx * 60;
    ctx.fillStyle = '#162536';
    ctx.fillRect(338, sy, 154, 48);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(k, 350, sy + 18);
    ctx.fillStyle = col;
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(v, 350, sy + 40);
  });

  const t = finalizeColorTex(c, maxAniso, trackTex);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function createTabletDashboardTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(512, 360);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 360);

  // Header
  ctx.fillStyle = '#132a24';
  ctx.fillRect(0, 0, 512, 52);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SMART PADI ANALYTICS', 22, 33);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('CERAH 31°C', 388, 32);

  // KPI Cards
  const cards = [
    { x: 20, title: 'KELEMBAPAN', val: '78%', sub: 'Optimal', col: '#38bdf8' },
    { x: 184, title: 'SUHU TANAH', val: '26.4°C', sub: 'Stabil', col: '#fbbf24' },
    { x: 348, title: 'SIAP PANEN', val: '92%', sub: '+4 hari', col: '#4ade80' },
  ];
  cards.forEach((card) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(card.x, 68, 144, 86);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.title, card.x + 12, 90);
    ctx.fillStyle = card.col;
    ctx.font = 'bold 28px "JetBrains Mono", monospace';
    ctx.fillText(card.val, card.x + 12, 126);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.sub, card.x + 12, 144);
  });

  // Main growth & moisture chart box
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(20, 172, 304, 168);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Grafik Kelembapan & Pertumbuhan', 34, 198);

  // Grid lines
  ctx.strokeStyle = 'rgba(148,163,184,0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const gy = 220 + i * 32;
    ctx.beginPath();
    ctx.moveTo(36, gy);
    ctx.lineTo(308, gy);
    ctx.stroke();
  }
  // Bars
  const bars = [42, 55, 62, 58, 72, 78, 86, 92];
  bars.forEach((b, i) => {
    const bx = 42 + i * 32;
    const bh = b * 1.05;
    ctx.fillStyle = i >= 6 ? '#34d399' : '#38bdf8';
    ctx.fillRect(bx, 320 - bh, 18, bh);
  });
  // Line trend
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  bars.forEach((b, i) => {
    const px = 51 + i * 32;
    const py = 315 - b * 0.92;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Status right card
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(340, 172, 152, 168);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Status Lahan', 356, 198);
  const rows = [
    ['Blok A', 'Hijau', '#4ade80'],
    ['Blok B', 'Kuning', '#fbbf24'],
    ['Irigasi', 'Aktif', '#38bdf8'],
    ['Sensor', 'Online', '#34d399'],
  ];
  rows.forEach(([lbl, st, col], idx) => {
    const ry = 228 + idx * 28;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(lbl, 356, ry);
    ctx.fillStyle = col;
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText(st, 424, ry);
  });

  const t = finalizeColorTex(c, maxAniso, trackTex);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function createRiceTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f5f2e9';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = (i * 59) % 256;
    const y = (i * 97) % 256;
    const ang = ((i * 37) % 180) * (Math.PI / 180);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#ebe5d5' : '#f8f6ef';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return finalizeColorTex(c, maxAniso, trackTex);
}

function createSambalTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 380; i++) {
    const x = (i * 43) % 256;
    const y = (i * 79) % 256;
    ctx.fillStyle = i % 9 === 0 ? '#f6d18a' : i % 3 === 0 ? '#7f1d1d' : '#dc2626';
    ctx.beginPath();
    ctx.ellipse(x, y, i % 9 === 0 ? 3.5 : 6, i % 9 === 0 ? 2 : 4, i, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTex(c, maxAniso, trackTex);
}

function createOmeletTex(maxAniso: number, trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 200; i++) {
    const x = (i * 67) % 256;
    const y = (i * 101) % 256;
    ctx.fillStyle =
      i % 8 === 0
        ? '#15803d'
        : i % 5 === 0
          ? '#b45309'
          : i % 3 === 0
            ? '#facc15'
            : '#d97706';
    ctx.beginPath();
    ctx.ellipse(x, y, i % 8 === 0 ? 4 : 7, i % 8 === 0 ? 2.5 : 5, i * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTex(c, maxAniso, trackTex);
}

function createSteamSpriteTex(trackTex: <T extends THREE.Texture>(t: T) => T) {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.5, 'rgba(245,248,252,0.28)');
  g.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = trackTex(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createTaniMaterials(maxAniso: number): TaniMaterialSet {
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const woodWarmPbr = buildWoodPbr('#9e6b3f', '#673f1e', maxAniso, 1, 1, trackTex, { seed: 2309 });
  const woodAgedPbr = buildWoodPbr('#7c5a3c', '#49301c', maxAniso, 1, 1, trackTex, { moss: true, seed: 2333 });
  const woodDustyPbr = buildWoodPbr('#92704e', '#594028', maxAniso, 1, 1, trackTex, { dusty: true, seed: 2357 });
  const woodFurnPbr = buildWoodPbr('#8b5a34', '#563218', maxAniso, 1, 1, trackTex, { seed: 2381 });
  const bambooPbr = buildBambooWeavePbr(maxAniso, 2, 2, trackTex, 2411);
  const thatchPbr = buildThatchPbr(maxAniso, 2, 1.5, trackTex, 2437);
  const mudSoilPbr = buildMudPbr(maxAniso, 1.5, 1.5, trackTex, { dark: true, mossAmount: 0.2, seed: 2459 });
  const mudBundPbr = buildMudPbr(maxAniso, 2, 2, trackTex, { dark: false, mossAmount: 0.36, seed: 2477 });
  const grassBundPbr = buildGrassPbr(maxAniso, 3, 3, trackTex, 2503);
  const waterRippleTex = buildWaterRippleNormal(maxAniso, 5, 5, trackTex, 2531);

  const metalPit = buildMicroDetailPack(maxAniso, 2, 2, trackTex, {
    basePeriod: 12,
    strength: 3.4,
    normalScale: 0.42,
    minRough: 0.36,
    maxRough: 0.72,
    seed: 2557,
  });
  const burlapMicro = buildMicroDetailPack(maxAniso, 4, 4, trackTex, {
    basePeriod: 20,
    strength: 4.5,
    normalScale: 0.78,
    minRough: 0.84,
    maxRough: 0.98,
    seed: 2579,
  });
  const tireMicro = buildMicroDetailPack(maxAniso, 2, 4, trackTex, {
    basePeriod: 16,
    strength: 3.6,
    normalScale: 0.6,
    minRough: 0.74,
    maxRough: 0.94,
    seed: 2609,
  });
  const foodMicro = buildMicroDetailPack(maxAniso, 2, 2, trackTex, {
    basePeriod: 14,
    strength: 2.8,
    normalScale: 0.45,
    minRough: 0.42,
    maxRough: 0.76,
    seed: 2633,
  });

  const soilIronTex = createSoilIronTex(maxAniso, trackTex);
  const burlapTex = createBurlapTex(maxAniso, trackTex);
  const solarTex = createSolarTex(maxAniso, trackTex);
  const carbonTex = createCarbonTex(maxAniso, trackTex);
  const tireTex = createTireTex(maxAniso, trackTex);
  const droneScreenTex = createDroneScreenTex(maxAniso, trackTex);
  const tabletScreenTex = createTabletDashboardTex(maxAniso, trackTex);
  const riceTex = createRiceTex(maxAniso, trackTex);
  const sambalTex = createSambalTex(maxAniso, trackTex);
  const omeletTex = createOmeletTex(maxAniso, trackTex);
  const steamSpriteTex = createSteamSpriteTex(trackTex);

  const set: TaniMaterialSet = {
    woodWarm: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodWarmPbr.map,
        normalMap: woodWarmPbr.normalMap,
        normalScale: woodWarmPbr.normalScale,
        roughnessMap: woodWarmPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.02,
      }),
    ),
    woodAged: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodAgedPbr.map,
        normalMap: woodAgedPbr.normalMap,
        normalScale: woodAgedPbr.normalScale,
        roughnessMap: woodAgedPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.02,
      }),
    ),
    woodDusty: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodDustyPbr.map,
        normalMap: woodDustyPbr.normalMap,
        normalScale: woodDustyPbr.normalScale,
        roughnessMap: woodDustyPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
    ),
    woodFurniture: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodFurnPbr.map,
        normalMap: woodFurnPbr.normalMap,
        normalScale: woodFurnPbr.normalScale,
        roughnessMap: woodFurnPbr.roughnessMap,
        roughness: 0.88,
        metalness: 0.04,
      }),
    ),
    woodDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x432b18,
        normalMap: woodAgedPbr.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.84,
        metalness: 0.02,
      }),
    ),
    bambooWoven: trackMat(
      new THREE.MeshStandardMaterial({
        map: bambooPbr.map,
        normalMap: bambooPbr.normalMap,
        normalScale: bambooPbr.normalScale,
        roughnessMap: bambooPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    ),
    bambooPole: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa68952,
        normalMap: woodWarmPbr.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.7,
        metalness: 0.02,
      }),
    ),
    rumbiaThatch: trackMat(
      new THREE.MeshStandardMaterial({
        map: thatchPbr.map,
        normalMap: thatchPbr.normalMap,
        normalScale: thatchPbr.normalScale,
        roughnessMap: thatchPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
    ),
    zincTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9aa4af,
        normalMap: metalPit.normalMap,
        normalScale: new THREE.Vector2(0.22, 0.22),
        roughness: 0.42,
        metalness: 0.78,
      }),
    ),

    ironForged: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x414852,
        normalMap: metalPit.normalMap,
        normalScale: metalPit.normalScale,
        roughnessMap: metalPit.roughnessMap,
        roughness: 1.0,
        metalness: 0.74,
      }),
    ),
    ironDirt: trackMat(
      new THREE.MeshStandardMaterial({
        map: soilIronTex,
        normalMap: metalPit.normalMap,
        normalScale: new THREE.Vector2(0.62, 0.62),
        roughness: 0.72,
        metalness: 0.56,
      }),
    ),
    steelBlade: trackMat(new THREE.MeshStandardMaterial({ color: 0xc2cbd4, roughness: 0.24, metalness: 0.9 })),
    steelClean: trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d7df, roughness: 0.28, metalness: 0.86 })),
    aluminum: trackMat(new THREE.MeshStandardMaterial({ color: 0xc8d0d8, roughness: 0.28, metalness: 0.84 })),
    brass: trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.3, metalness: 0.86 })),
    darkChassis: trackMat(new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.48, metalness: 0.55 })),
    carbonFiber: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: carbonTex,
        roughness: 0.34,
        metalness: 0.32,
        clearcoat: 0.55,
        clearcoatRoughness: 0.25,
      }),
    ),

    sprayerBlue: trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1d70b8, roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.22 })),
    sprayerOrange: trackMat(new THREE.MeshStandardMaterial({ color: 0xea6a1f, roughness: 0.42, metalness: 0.05 })),
    tractorRed: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xc62828, roughness: 0.28, metalness: 0.22, clearcoat: 0.65, clearcoatRoughness: 0.16 })),
    transplanterGreen: trackMat(new THREE.MeshPhysicalMaterial({ color: 0x22a84a, roughness: 0.28, metalness: 0.16, clearcoat: 0.62, clearcoatRoughness: 0.16 })),
    modernWhite: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.14, clearcoat: 0.58, clearcoatRoughness: 0.18 })),
    harvesterEmerald: trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0f766e, roughness: 0.26, metalness: 0.28, clearcoat: 0.72, clearcoatRoughness: 0.14 })),
    harvesterAccent: trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.34, metalness: 0.2 })),
    droneOrange: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.28, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.18 })),
    tankTranslucent: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        roughness: 0.18,
        metalness: 0.0,
        transparent: true,
        opacity: 0.72,
        clearcoat: 0.85,
      }),
    ),
    glassTinted: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f2537,
        roughness: 0.08,
        metalness: 0.25,
        transparent: true,
        opacity: 0.82,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
    ),
    cabGlassClear: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        roughness: 0.04,
        metalness: 0.05,
        transparent: true,
        opacity: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
      }),
    ),
    rubberTire: trackMat(
      new THREE.MeshStandardMaterial({
        map: tireTex,
        normalMap: tireMicro.normalMap,
        normalScale: tireMicro.normalScale,
        roughnessMap: tireMicro.roughnessMap,
        roughness: 1.0,
        metalness: 0.04,
      }),
    ),
    rubberBlack: trackMat(new THREE.MeshStandardMaterial({ color: 0x1d2025, roughness: 0.82, metalness: 0.05 })),
    plasticRugged: trackMat(new THREE.MeshStandardMaterial({ color: 0x2d343d, roughness: 0.58, metalness: 0.08 })),

    solarPanel: trackMat(new THREE.MeshPhysicalMaterial({ map: solarTex, roughness: 0.16, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.08 })),
    droneScreen: trackMat(
      new THREE.MeshStandardMaterial({
        map: droneScreenTex,
        emissive: 0xffffff,
        emissiveMap: droneScreenTex,
        emissiveIntensity: 0.55,
        roughness: 0.2,
      }),
    ),
    tabletScreen: trackMat(
      new THREE.MeshStandardMaterial({
        map: tabletScreenTex,
        emissive: 0xffffff,
        emissiveMap: tabletScreenTex,
        emissiveIntensity: 0.62,
        roughness: 0.18,
      }),
    ),
    ledGreen: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
    ),
    ledAmber: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    ),
    ledWhite: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xfef3c7,
        emissiveIntensity: 1.3,
        roughness: 0.18,
      }),
    ),

    mudSoil: trackMat(
      new THREE.MeshStandardMaterial({
        map: mudSoilPbr.map,
        normalMap: mudSoilPbr.normalMap,
        normalScale: mudSoilPbr.normalScale,
        roughnessMap: mudSoilPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.16,
      }),
    ),
    mudBund: trackMat(
      new THREE.MeshStandardMaterial({
        map: mudBundPbr.map,
        normalMap: mudBundPbr.normalMap,
        normalScale: mudBundPbr.normalScale,
        roughnessMap: mudBundPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.14,
      }),
    ),
    grassBund: trackMat(
      new THREE.MeshStandardMaterial({
        map: grassBundPbr.map,
        normalMap: grassBundPbr.normalMap,
        normalScale: grassBundPbr.normalScale,
        roughnessMap: grassBundPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.16,
      }),
    ),
    paddyWater: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x526549,
        normalMap: waterRippleTex,
        normalScale: new THREE.Vector2(0.36, 0.36),
        roughness: 0.42,
        metalness: 0.0,
        transparent: true,
        opacity: 0.5,
        clearcoat: 0.12,
        clearcoatRoughness: 0.46,
        envMapIntensity: 0.22,
      }),
    ),
    riceStalkGreen: trackMat(new THREE.MeshStandardMaterial({ color: 0x439c36, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide })),
    riceStalkGold: trackMat(new THREE.MeshStandardMaterial({ color: 0xc8a93e, roughness: 0.76, metalness: 0.0, side: THREE.DoubleSide })),
    ricePanicleGold: trackMat(new THREE.MeshStandardMaterial({ color: 0xe6be43, roughness: 0.64, metalness: 0.04 })),
    burlapSack: trackMat(
      new THREE.MeshStandardMaterial({
        map: burlapTex,
        normalMap: burlapMicro.normalMap,
        normalScale: burlapMicro.normalScale,
        roughnessMap: burlapMicro.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
    ),
    sackRope: trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5a32, roughness: 0.9, metalness: 0.0 })),

    ceramicWhite: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.16, clearcoat: 0.85, clearcoatRoughness: 0.12 })),
    ceramicCream: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4eee0, roughness: 0.22, clearcoat: 0.72, clearcoatRoughness: 0.18 })),
    ceramicBowl: trackMat(new THREE.MeshPhysicalMaterial({ color: 0x3b6e5c, roughness: 0.2, clearcoat: 0.78, clearcoatRoughness: 0.14 })),
    coffeeLiquid: trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1a0f0a, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.06 })),
    steamSpriteTex,
    cookedRice: trackMat(
      new THREE.MeshStandardMaterial({
        map: riceTex,
        normalMap: foodMicro.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.64,
        metalness: 0.0,
      }),
    ),
    sambalRed: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: sambalTex,
        normalMap: foodMicro.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: 0.26,
        clearcoat: 0.6,
        clearcoatRoughness: 0.22,
      }),
    ),
    saltedFish: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa47c51,
        normalMap: foodMicro.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughness: 0.82,
        metalness: 0.04,
      }),
    ),
    omeletGold: trackMat(
      new THREE.MeshStandardMaterial({
        map: omeletTex,
        normalMap: foodMicro.normalMap,
        normalScale: new THREE.Vector2(0.48, 0.48),
        roughness: 0.58,
        metalness: 0.02,
      }),
    ),
    cucumberGreen: trackMat(new THREE.MeshStandardMaterial({ color: 0x65a34e, roughness: 0.45, metalness: 0.0 })),
    chiliAccent: trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.02 })),
    redCord: trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85, metalness: 0.0 })),

    dispose() {
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };

  return set;
}
