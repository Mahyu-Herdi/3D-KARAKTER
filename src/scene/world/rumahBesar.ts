import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';
import { addM, createBevelShape, createRiceBladeGeo } from './lokasiPart1';
import type { DoorId } from './studioCollision';
import {
  buildJemuranBaju,
  buildKulkas,
  buildMesinCuci,
  createModernHomeMaterials,
} from './commonAppliances';

export interface RumahBesarResult {
  group: THREE.Group;
  roofGroup: THREE.Group;
  setRoofOpen: (open: boolean) => void;
  setDoorOpen: (doorId: DoorId, open: boolean) => void;
  setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
  animate: (dt: number, elapsed: number) => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function buildRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rad = Math.min(r, hw * 0.9, hh * 0.9);
  return new THREE.Shape()
    .moveTo(-hw + rad, -hh)
    .lineTo(hw - rad, -hh)
    .quadraticCurveTo(hw, -hh, hw, -hh + rad)
    .lineTo(hw, hh - rad)
    .quadraticCurveTo(hw, hh, hw - rad, hh)
    .lineTo(-hw + rad, hh)
    .quadraticCurveTo(-hw, hh, -hw, hh - rad)
    .lineTo(-hw, -hh + rad)
    .quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
}

/**
 * Custom illustrated family portrait of Bayu, Zezen, and Risma together
 * using their authentic character palettes (cream shirt, backwards navy/coral cap
 * + mustard/denim overalls, sandstone hijab + dusty terracotta gamis).
 */
function createFamilyPortraitTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 540);

  // Warm golden-hour rice-field background
  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, '#6aa0c8');
  sky.addColorStop(0.58, '#f0cfa0');
  sky.addColorStop(1, '#f8e1a6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 768, 540);

  // Soft glowing sunset sun
  const sunG = ctx.createRadialGradient(384, 195, 16, 384, 195, 180);
  sunG.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
  sunG.addColorStop(0.45, 'rgba(255, 216, 130, 0.45)');
  sunG.addColorStop(1, 'rgba(255, 195, 100, 0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, 768, 380);

  // Layered distant mountains & warm paddy horizon
  ctx.fillStyle = '#5c7c72';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.quadraticCurveTo(160, 175, 310, 255);
  ctx.quadraticCurveTo(490, 160, 650, 248);
  ctx.quadraticCurveTo(720, 215, 768, 252);
  ctx.lineTo(768, 540);
  ctx.lineTo(0, 540);
  ctx.closePath();
  ctx.fill();

  const fieldG = ctx.createLinearGradient(0, 275, 0, 540);
  fieldG.addColorStop(0, '#96aa44');
  fieldG.addColorStop(0.5, '#c9a63c');
  fieldG.addColorStop(1, '#8c722c');
  ctx.fillStyle = fieldG;
  ctx.fillRect(0, 278, 768, 262);

  // Cream photo inner mat border
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.85)';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 754, 526);

  // Helper for friendly stylized eyes & warm smile
  const drawFaceFeatures = (cx: number, cy: number, scale: number, isGirl = false) => {
    // Soft blush cheeks
    ctx.fillStyle = 'rgba(220, 118, 96, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx - 28 * scale, cy + 12 * scale, 12 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 28 * scale, cy + 12 * scale, 12 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes with crisp white catchlights
    [-19, 19].forEach((ox) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx + ox * scale, cy - 2 * scale, 10 * scale, 11 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#231915';
      ctx.beginPath();
      ctx.ellipse(cx + ox * scale, cy - 1 * scale, 6.2 * scale, 7.6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + (ox - 2.3) * scale, cy - 4.2 * scale, 2.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + (ox + 2.4) * scale, cy + 1.5 * scale, 1.3 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Eyebrows / eyelashes
      ctx.strokeStyle = '#2b1b14';
      ctx.lineWidth = (isGirl ? 3.2 : 3.8) * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + (ox - 10) * scale, cy - 17 * scale);
      ctx.quadraticCurveTo(cx + ox * scale, cy - 22 * scale, cx + (ox + 10) * scale, cy - 17 * scale);
      ctx.stroke();
    });

    // Cute rounded nose
    ctx.fillStyle = 'rgba(182, 118, 82, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 9 * scale, 5 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Happy bright smile
    ctx.fillStyle = '#a3443e';
    ctx.beginPath();
    ctx.arc(cx, cy + 20 * scale, 15 * scale, 0.1 * Math.PI, 0.9 * Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff9f2';
    ctx.beginPath();
    ctx.arc(cx, cy + 20 * scale, 12.5 * scale, 0.14 * Math.PI, 0.86 * Math.PI, false);
    ctx.lineTo(cx - 10 * scale, cy + 21 * scale);
    ctx.closePath();
    ctx.fill();
  };

  // --- 1. BAYU (Left) ---
  // Shoulders & cream shirt with dark emerald jacket trim
  ctx.fillStyle = '#1d5c40';
  ctx.beginPath();
  ctx.roundRect(102, 314, 178, 226, [68, 68, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#d9c9ad';
  ctx.beginPath();
  ctx.roundRect(140, 318, 102, 222, [34, 34, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#144f36';
  ctx.fillRect(184, 318, 14, 222);
  // Neck & head
  ctx.fillStyle = '#c98e68';
  ctx.fillRect(172, 282, 38, 48);
  const bayuSkin = ctx.createRadialGradient(182, 210, 14, 191, 226, 72);
  bayuSkin.addColorStop(0, '#eac09d');
  bayuSkin.addColorStop(1, '#d39870');
  ctx.fillStyle = bayuSkin;
  ctx.beginPath();
  ctx.ellipse(191, 226, 62, 69, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears
  ctx.fillStyle = '#d59a72';
  ctx.beginPath();
  ctx.arc(129, 230, 13, 0, Math.PI * 2);
  ctx.arc(253, 230, 13, 0, Math.PI * 2);
  ctx.fill();
  // Dark thick stylized hair
  ctx.fillStyle = '#1a110d';
  ctx.beginPath();
  ctx.ellipse(191, 180, 68, 42, -0.05, Math.PI, Math.PI * 2);
  ctx.lineTo(256, 208);
  ctx.quadraticCurveTo(222, 162, 185, 184);
  ctx.quadraticCurveTo(152, 166, 126, 208);
  ctx.closePath();
  ctx.fill();
  drawFaceFeatures(191, 228, 1.02, false);

  // --- 2. RISMA (Right) ---
  // Dusty terracotta gamis shoulders
  ctx.fillStyle = '#9b5b53';
  ctx.beginPath();
  ctx.roundRect(486, 326, 176, 214, [72, 72, 0, 0]);
  ctx.fill();
  // Sandstone draped hijab outer frame
  const hijabG = ctx.createLinearGradient(500, 140, 650, 410);
  hijabG.addColorStop(0, '#e8dccb');
  hijabG.addColorStop(0.55, '#d8c7b2');
  hijabG.addColorStop(1, '#bda68d');
  ctx.fillStyle = hijabG;
  ctx.beginPath();
  ctx.ellipse(574, 240, 79, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(498, 250);
  ctx.quadraticCurveTo(486, 358, 535, 420);
  ctx.quadraticCurveTo(574, 444, 613, 420);
  ctx.quadraticCurveTo(662, 358, 650, 250);
  ctx.closePath();
  ctx.fill();
  // Soft inner fold shadow + gold brooch
  ctx.strokeStyle = 'rgba(138, 114, 90, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(516, 328);
  ctx.quadraticCurveTo(574, 372, 632, 328);
  ctx.stroke();
  ctx.fillStyle = '#e6b65c';
  ctx.beginPath();
  ctx.arc(574, 326, 8, 0, Math.PI * 2);
  ctx.fill();
  // Risma face
  const rismaSkin = ctx.createRadialGradient(566, 224, 12, 574, 238, 64);
  rismaSkin.addColorStop(0, '#f3cfb6');
  rismaSkin.addColorStop(1, '#dca98a');
  ctx.fillStyle = rismaSkin;
  ctx.beginPath();
  ctx.ellipse(574, 240, 56, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFaceFeatures(574, 242, 0.96, true);

  // --- 3. ZEZEN (Center front — cheerful 5yo kid!) ---
  // Mustard striped tee
  ctx.fillStyle = '#eab040';
  ctx.beginPath();
  ctx.roundRect(306, 378, 156, 162, [54, 54, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#f8f3ea';
  [404, 434, 464].forEach((sy) => ctx.fillRect(318, sy, 132, 10));
  // Blue denim overalls + straps + gold buttons
  ctx.fillStyle = '#3c6696';
  ctx.beginPath();
  ctx.roundRect(334, 412, 100, 128, [16, 16, 0, 0]);
  ctx.fill();
  ctx.fillRect(336, 378, 19, 44);
  ctx.fillRect(413, 378, 19, 44);
  ctx.fillStyle = '#e6b65c';
  ctx.beginPath();
  ctx.arc(345, 420, 6.5, 0, Math.PI * 2);
  ctx.arc(423, 420, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Head
  const zezenSkin = ctx.createRadialGradient(374, 304, 10, 384, 318, 60);
  zezenSkin.addColorStop(0, '#f2cba8');
  zezenSkin.addColorStop(1, '#dc9f76');
  ctx.fillStyle = zezenSkin;
  ctx.beginPath();
  ctx.ellipse(384, 322, 54, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears & peeking dark hair
  ctx.fillStyle = '#dca279';
  ctx.beginPath();
  ctx.arc(330, 324, 11, 0, Math.PI * 2);
  ctx.arc(438, 324, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e1917';
  ctx.beginPath();
  ctx.ellipse(384, 286, 54, 20, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Backwards navy cap with coral-red visor peaking right!
  ctx.fillStyle = '#e3624a';
  ctx.beginPath();
  ctx.ellipse(438, 286, 26, 9, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#284361';
  ctx.beginPath();
  ctx.ellipse(384, 280, 56, 36, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e3624a';
  ctx.beginPath();
  ctx.arc(384, 245, 5, 0, Math.PI * 2);
  ctx.fill();
  drawFaceFeatures(384, 324, 0.9, false);

  // Elegant subtle caption ribbon at bottom
  ctx.fillStyle = 'rgba(34, 24, 18, 0.56)';
  ctx.fillRect(198, 488, 372, 34);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BAYU  ·  ZEZEN  ·  RISMA', 384, 506);

  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp cream analog wall clock dial texture */
function createWallClockTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;
  const r = 240;

  const bg = ctx.createRadialGradient(cx, cy - 30, 30, cx, cy, r);
  bg.addColorStop(0, '#fffdf7');
  bg.addColorStop(0.85, '#f4ead6');
  bg.addColorStop(1, '#dfd1b6');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner subtle ring
  ctx.strokeStyle = 'rgba(110, 82, 48, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 20, 0, Math.PI * 2);
  ctx.stroke();

  // Minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const inner = isHour ? r - 38 : r - 24;
    const outer = r - 14;
    ctx.strokeStyle = isHour ? '#382414' : '#7a6349';
    ctx.lineWidth = isHour ? 7 : 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }

  // Numerals 1..12
  ctx.fillStyle = '#2d1c0f';
  ctx.font = '700 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
    const nr = r - 72;
    ctx.fillText(String(n), cx + Math.cos(a) * nr, cy + Math.sin(a) * nr + 2);
  }

  // Subtle brand mark
  ctx.fillStyle = '#8b6f4e';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('DESA', cx, cy + 72);

  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Bright cozy Indonesian rural scenery broadcast displayed on the Living Room TV */
function createTvScreenTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 288);

  const sky = ctx.createLinearGradient(0, 0, 0, 175);
  sky.addColorStop(0, '#1d6fa5');
  sky.addColorStop(0.65, '#f0a660');
  sky.addColorStop(1, '#ffe59c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 288);

  // Sun disk
  ctx.fillStyle = '#fff5cc';
  ctx.beginPath();
  ctx.arc(368, 92, 34, 0, Math.PI * 2);
  ctx.fill();

  // Mountains
  ctx.fillStyle = '#315d62';
  ctx.beginPath();
  ctx.moveTo(0, 185);
  ctx.quadraticCurveTo(95, 88, 210, 165);
  ctx.quadraticCurveTo(320, 74, 445, 160);
  ctx.lineTo(512, 136);
  ctx.lineTo(512, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();

  // Terraced golden-green fields
  const fg = ctx.createLinearGradient(0, 165, 0, 288);
  fg.addColorStop(0, '#62a43c');
  fg.addColorStop(1, '#d9b13a');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 170, 512, 118);

  // Subtle broadcast lower-third bar
  ctx.fillStyle = 'rgba(18, 24, 34, 0.72)';
  ctx.fillRect(20, 232, 320, 34);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(20, 232, 10, 34);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('PANEN RAYA DESA · LANGSUNG', 42, 254);

  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Clean ceramic bathroom tile pattern */
function createBathTileTexture(
  maxAniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  repX: number,
  repY: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d3e1e0';
  ctx.fillRect(0, 0, 256, 256);
  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const shade = ((x + y) / step) % 2 === 0 ? '#eef5f4' : '#e2eceb';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
    }
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Builds the grand walk-in Indonesian village home ("Rumah Desa Besar", 14.0m × 10.6m)
 * containing 4 real connected interior rooms:
 *   1. Ruang Tamu (Sofa, coffee table, rug, 55" TV, twin Sound Towers, live Wall Clock,
 *      and framed portrait of Bayu, Zezen & Risma together!)
 *   2. Ruang Makan (Dining table, chairs, rattan pendant lamp, sideboard, open golden-rice window)
 *   3. Kamar Tidur (Double bed, fluffy pillows, nightstand + warm lamp, wardrobe, window)
 *   4. Toilet / Kamar Mandi (Ceramic tiles, kloset duduk, wastafel + mirror, shower, bak mandi)
 */
export function buildRumahBesar(
  m: LokasiMaterialSet,
  maxAniso: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): RumahBesarResult {
  const group = new THREE.Group();
  group.name = 'RumahDesaBesar';

  const W = 14.0; // x: -7.0 .. +7.0
  const D = 10.6; // z: -5.3 .. +5.3
  const wallH = 3.6;
  const wallT = 0.2;
  const floorY = 0.30; // Dry elevated interior floor above yard plateau

  // Helper to place a beveled wall slab centered at (x, y, z)
  const addWall = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    ry = 0,
    mat: THREE.Material = m.plasterInterior,
    thickness = wallT,
  ) => {
    const s = new THREE.Shape()
      .moveTo(-w * 0.5, -h * 0.5)
      .lineTo(w * 0.5, -h * 0.5)
      .lineTo(w * 0.5, h * 0.5)
      .lineTo(-w * 0.5, h * 0.5);
    addM(parent, createBevelShape(s, thickness, 0.012, trackGeo), mat, x, y, z, 0, ry, 0, true, true);
  };

  // Dedicated materials for interior hero props
  const matDarkMetal = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.36, metalness: 0.65 }));
  const matSpeakerWood = trackMat(new THREE.MeshStandardMaterial({ color: 0x261d18, roughness: 0.58, metalness: 0.08 }));
  const matSpeakerCone = trackMat(new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.68, metalness: 0.25 }));
  const matBrass = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1a34b, roughness: 0.28, metalness: 0.85 }));
  const matChrome = trackMat(new THREE.MeshStandardMaterial({ color: 0xdce3ea, roughness: 0.16, metalness: 0.94 }));
  const matMirror = trackMat(new THREE.MeshStandardMaterial({ color: 0xcfe0ea, roughness: 0.06, metalness: 0.96 }));
  const matSofaFabric = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c8a72, roughness: 0.92, metalness: 0.0 }));
  const matCushionWarm = trackMat(new THREE.MeshStandardMaterial({ color: 0xd49b56, roughness: 0.9, metalness: 0.0 }));
  const matCushionCream = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.9, metalness: 0.0 }));
  const matRug = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f4e38, roughness: 0.95, metalness: 0.0 }));
  const matQuilt = trackMat(new THREE.MeshStandardMaterial({ color: 0x4c7c68, roughness: 0.92, metalness: 0.0 }));
  const matBedSheet = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: 0.88, metalness: 0.0 }));
  const matPorcelain = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.14, clearcoat: 0.72, clearcoatRoughness: 0.12 }));
  const matBathTileFloor = trackMat(new THREE.MeshStandardMaterial({ map: createBathTileTexture(maxAniso, trackTex, 3, 3), roughness: 0.55 }));
  const matBathTileWall = trackMat(new THREE.MeshStandardMaterial({ map: createBathTileTexture(maxAniso, trackTex, 4, 2), roughness: 0.42 }));
  const matFrostedGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9edf2,
      emissive: 0xffb34d,
      emissiveIntensity: 0.15,
      roughness: 0.45,
      transparent: true,
      opacity: 0.72,
    }),
  );
  // Subtle translucent warm glass sheet inside open shutter windows for dusk/night bloom without blocking daytime sightlines
  const matWindowSheer = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4b5,
      emissive: 0xffae3d,
      emissiveIntensity: 0.0,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
      side: THREE.DoubleSide,
      roughness: 0.35,
    }),
  );
  const matClockHand = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.35, metalness: 0.4 }));
  const matClockSec = trackMat(new THREE.MeshStandardMaterial({ color: 0xc83728, roughness: 0.38 }));

  const portraitTex = createFamilyPortraitTexture(trackTex);
  const matPortrait = trackMat(new THREE.MeshStandardMaterial({ map: portraitTex, roughness: 0.58 }));
  const clockTex = createWallClockTexture(trackTex);
  const matClockFace = trackMat(new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.48 }));
  const tvTex = createTvScreenTexture(trackTex);
  const matTvScreen = trackMat(new THREE.MeshStandardMaterial({ map: tvTex, emissiveMap: tvTex, emissive: 0xffffff, emissiveIntensity: 0.58, roughness: 0.22 }));

  // -------------------------------------------------------------------------
  // 1. DRY RAISED PLINTH, PORCH & INTERIOR CERAMIC FLOOR
  // -------------------------------------------------------------------------
  const plinthShape = buildRoundedRectShape(W + 0.9, D + 2.5, 0.22);
  addM(group, createBevelShape(plinthShape, floorY, 0.03, trackGeo), m.plasterPlinth, 0, floorY * 0.5, 0.85, Math.PI / 2, 0, 0, true, true);

  // Broad front porch steps aligned with wide double front doors (x = +3.5)
  addM(group, createBevelShape(buildRoundedRectShape(3.6, 0.72, 0.06), 0.16, 0.015, trackGeo), m.plasterPlinth, 3.5, 0.08, 7.65, Math.PI / 2, 0, 0, true, true);

  // Main ceramic floor (Ruang Tamu, Ruang Makan, Kamar Tidur)
  addM(group, trackGeo(new THREE.PlaneGeometry(W - 0.18, D - 0.18)), m.floorTile, 0, floorY + 0.01, 0, -Math.PI / 2, 0, 0, false, true);

  // Cool ceramic tile floor specifically inside Toilet (NW: x = -7.0 .. -3.6, z = -5.3 .. -0.5)
  addM(group, trackGeo(new THREE.PlaneGeometry(3.32, 4.72)), matBathTileFloor, -5.3, floorY + 0.018, -2.9, -Math.PI / 2, 0, 0, false, true);

  // -------------------------------------------------------------------------
  // 2. EXTERIOR WALLS (with REAL OPEN DOOR & WINDOW OPENINGS!)
  // -------------------------------------------------------------------------
  // --- North Back Wall (z = -5.3, overlooking LIVE golden rice fields!) ---
  // Segment breakdown (left -> right):
  //   x: -7.0 .. -5.8 (solid 1.2)
  //   x: -5.8 .. -4.8 (Toilet frosted vent window y=1.8..2.65)
  //   x: -4.8 .. -2.0 (solid 2.8)
  //   x: -2.0 .. -0.2 (Kamar Tidur open window 1.8m wide, y=1.05..2.55)
  //   x: -0.2 .. +2.9 (solid 3.1)
  //   x: +2.9 .. +5.5 (Ruang Makan BIG open shutter window 2.6m wide, y=1.05..2.70)
  //   x: +5.5 .. +7.0 (solid 1.5)
  const addWindowWallSeg = (
    cx: number,
    winW: number,
    z: number,
    sillY: number,
    headY: number,
    ry = 0,
    exteriorMat: THREE.Material = m.plasterWarm,
  ) => {
    addWall(group, winW, sillY, cx, floorY + sillY * 0.5, z, ry, exteriorMat);
    addWall(group, winW, wallH - headY, cx, floorY + headY + (wallH - headY) * 0.5, z, ry, exteriorMat);
  };

  addWall(group, 1.2, wallH, -6.4, floorY + wallH * 0.5, -5.3, 0, m.plasterWarm);
  addWindowWallSeg(-5.3, 1.0, -5.3, 1.82, 2.58, 0, m.plasterWarm);
  addM(group, trackGeo(new THREE.PlaneGeometry(0.96, 0.72)), matFrostedGlass, -5.3, floorY + 2.2, -5.3);
  addM(group, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.08, 8)), m.woodDark, -5.3, floorY + 1.82, -5.3, 0, 0, Math.PI / 2);
  addM(group, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.08, 8)), m.woodDark, -5.3, floorY + 2.58, -5.3, 0, 0, Math.PI / 2);

  addWall(group, 2.8, wallH, -3.4, floorY + wallH * 0.5, -5.3, 0, m.plasterWarm);
  addWindowWallSeg(-1.1, 1.8, -5.3, 1.05, 2.55, 0, m.plasterWarm);
  addWall(group, 3.1, wallH, 1.35, floorY + wallH * 0.5, -5.3, 0, m.plasterWarm);
  addWindowWallSeg(4.2, 2.6, -5.3, 1.05, 2.7, 0, m.plasterWarm);
  addWall(group, 1.5, wallH, 6.25, floorY + wallH * 0.5, -5.3, 0, m.plasterWarm);

  // Add open wooden shutter frames to Kamar Tidur & Ruang Makan back windows
  const addOpenShutterWindow = (cx: number, winW: number, winH: number, sillY: number, z: number, swingOut = true) => {
    const midY = floorY + sillY + winH * 0.5;
    addM(group, trackGeo(new THREE.CylinderGeometry(0.048, 0.048, winW + 0.16, 8)), m.woodDark, cx, floorY + sillY, z, 0, 0, Math.PI / 2);
    addM(group, trackGeo(new THREE.CylinderGeometry(0.048, 0.048, winW + 0.16, 8)), m.woodDark, cx, floorY + sillY + winH, z, 0, 0, Math.PI / 2);
    ([-winW * 0.5, winW * 0.5] as const).forEach((ox) => {
      addM(group, trackGeo(new THREE.CylinderGeometry(0.048, 0.048, winH + 0.08, 8)), m.woodDark, cx + ox, midY, z);
    });
    // Cross muntin bars + warm translucent bloom pane (crystal clear in daytime, glowing warm at Sore/Malam!)
    const sheer = addM(group, trackGeo(new THREE.PlaneGeometry(winW - 0.08, winH - 0.08)), matWindowSheer, cx, midY, z, 0, 0, 0, false, false);
    sheer.renderOrder = 2;
    addM(group, trackGeo(new THREE.CylinderGeometry(0.018, 0.018, winH - 0.04, 6)), m.woodDark, cx, midY, z);
    addM(group, trackGeo(new THREE.CylinderGeometry(0.018, 0.018, winW - 0.04, 6)), m.woodDark, cx, midY, z, 0, 0, Math.PI / 2);
    ([-1, 1] as const).forEach((side) => {
      const leaf = new THREE.Group();
      leaf.position.set(cx + side * winW * 0.5, midY, z + (swingOut ? -0.1 : 0.1));
      leaf.rotation.y = side * (swingOut ? 1.1 : -1.15);
      group.add(leaf);
      const lShape = buildRoundedRectShape(0.62, winH - 0.08, 0.02);
      addM(leaf, createBevelShape(lShape, 0.045, 0.012, trackGeo), m.woodWarm, side * 0.31, 0, 0);
    });
  };
  addOpenShutterWindow(-1.1, 1.8, 1.5, 1.05, -5.3, true);
  addOpenShutterWindow(4.2, 2.6, 1.65, 1.05, -5.3, true);

  // --- West & East Exterior Side Walls ---
  addWall(group, D, wallH, -7.0, floorY + wallH * 0.5, 0, Math.PI / 2, m.plasterWarm);
  addWall(group, D, wallH, 7.0, floorY + wallH * 0.5, 0, Math.PI / 2, m.plasterWarm);

  // --- South Front Wall (z = +5.3, with wide OPEN double front doorway + two windows!) ---
  // Left window x = -3.0 (1.8m wide), Front Door x = +3.5 (2.6m wide!), Right window x = +5.85 (1.3m wide)
  addWall(group, 3.1, wallH, -5.45, floorY + wallH * 0.5, 5.3, 0, m.plasterWarm);
  addWindowWallSeg(-3.0, 1.8, 5.3, 1.05, 2.6, 0, m.plasterWarm);
  addOpenShutterWindow(-3.0, 1.8, 1.55, 1.05, 5.3, false);

  addWall(group, 4.3, wallH, 0.05, floorY + wallH * 0.5, 5.3, 0, m.plasterWarm);
  // Front double door header (opening x = +2.2 .. +4.8, height = 2.45m!)
  addWall(group, 2.6, wallH - 2.45, 3.5, floorY + 2.45 + (wallH - 2.45) * 0.5, 5.3, 0, m.plasterWarm);
  addM(group, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.75, 8)), m.woodDark, 3.5, floorY + 2.45, 5.3, 0, 0, Math.PI / 2);
  ([2.2, 4.8] as const).forEach((dx) => {
    addM(group, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.48, 8)), m.woodDark, dx, floorY + 1.24, 5.3);
  });
  // Double front wood doors (animated open/close via setDoorOpen!)
  const frontDoorPivots: Array<{ pivot: THREE.Group; side: number }> = [];
  ([-1, 1] as const).forEach((side) => {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(3.5 + side * 1.25, floorY, 5.22);
    doorPivot.rotation.y = side * -1.32;
    group.add(doorPivot);
    addM(doorPivot, createBevelShape(buildRoundedRectShape(1.18, 2.38, 0.03), 0.06, 0.015, trackGeo), m.woodWarm, -side * 0.59, 1.2, 0);
    addM(doorPivot, trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), matBrass, -side * 1.0, 1.12, 0.065);
    frontDoorPivots.push({ pivot: doorPivot, side });
  });
  addWall(group, 2.2, wallH, 5.9, floorY + wallH * 0.5, 5.3, 0, m.plasterWarm);

  // Lower interior wainscoting strip along Ruang Tamu & Ruang Makan for warm architectural polish
  const wainsH = 0.96;
  addWall(group, D - 0.3, wainsH, -6.88, floorY + wainsH * 0.5, 0, Math.PI / 2, m.woodPlank, 0.04);
  addWall(group, D - 0.3, wainsH, 6.88, floorY + wainsH * 0.5, 0, Math.PI / 2, m.woodPlank, 0.04);
  // Bathroom ceramic half-height wall tiling
  addWall(group, 4.72, 1.85, -6.86, floorY + 0.925, -2.9, Math.PI / 2, matBathTileWall, 0.035);
  addWall(group, 3.32, 1.85, -5.3, floorY + 0.925, -5.18, 0, matBathTileWall, 0.035);

  // -------------------------------------------------------------------------
  // 3. INTERIOR PARTITION WALLS (Creating 4 clear rooms + wide doorways!)
  // -------------------------------------------------------------------------
  // Main horizontal divider at z = -0.5:
  //   x: -7.0 .. -6.5 (solid 0.5)
  //   x: -6.5 .. -5.5 (TOILET door opening 1.0m wide)
  //   x: -5.5 .. +0.2 (solid 5.7m! -> HOSTS TV + SOUND + CLOCK + FOTO BER-3!)
  //   x: +0.2 .. +1.2 (KAMAR TIDUR door opening 1.0m wide)
  //   x: +1.2 .. +1.8 (solid pillar 0.6)
  //   x: +1.8 .. +5.6 (RUANG MAKAN wide open archway 3.8m wide!)
  //   x: +5.6 .. +7.0 (solid 1.4)
  addWall(group, 0.5, wallH, -6.75, floorY + wallH * 0.5, -0.5, 0, m.plasterInterior, 0.16);
  addWall(group, 1.0, wallH - 2.25, -6.0, floorY + 2.25 + (wallH - 2.25) * 0.5, -0.5, 0, m.plasterInterior, 0.16);
  addWall(group, 5.7, wallH, -2.65, floorY + wallH * 0.5, -0.5, 0, m.plasterInterior, 0.16);
  addWall(group, 1.0, wallH - 2.25, 0.7, floorY + 2.25 + (wallH - 2.25) * 0.5, -0.5, 0, m.plasterInterior, 0.16);
  addWall(group, 0.6, wallH, 1.5, floorY + wallH * 0.5, -0.5, 0, m.plasterInterior, 0.16);
  addWall(group, 3.8, wallH - 2.65, 3.7, floorY + 2.65 + (wallH - 2.65) * 0.5, -0.5, 0, m.plasterInterior, 0.16);
  addWall(group, 1.4, wallH, 6.3, floorY + wallH * 0.5, -0.5, 0, m.plasterInterior, 0.16);

  // Dark wood archway trim around Ruang Makan entrance
  addM(group, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 3.88, 8)), m.woodDark, 3.7, floorY + 2.65, -0.5, 0, 0, Math.PI / 2);
  ([1.8, 5.6] as const).forEach((ax) => {
    addM(group, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.68, 8)), m.woodDark, ax, floorY + 1.34, -0.5);
  });

  // Interior doors (Toilet & Kamar Tidur) — interactive open/close!
  const addInteriorDoor = (hx: number, hz: number, openAngle: number): THREE.Group => {
    const dp = new THREE.Group();
    dp.position.set(hx, floorY, hz);
    dp.rotation.y = openAngle;
    group.add(dp);
    addM(dp, createBevelShape(buildRoundedRectShape(0.92, 2.18, 0.025), 0.05, 0.012, trackGeo), m.woodWarm, 0.46, 1.09, 0);
    addM(dp, trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), matBrass, 0.8, 1.02, 0.055);
    return dp;
  };
  const toiletDoorPivot = addInteriorDoor(-6.45, -0.5, 1.35);
  const bedroomDoorPivot = addInteriorDoor(0.22, -0.5, 1.28);
  const doorTargetOpen: Record<DoorId, boolean> = { front: true, bedroom: true, toilet: true };

  // Vertical north partition walls (z = -5.3 .. -0.5, length = 4.8m)
  //   x = -3.6 separates Toilet | Kamar Tidur
  //   x = +1.4 separates Kamar Tidur | Ruang Makan
  addWall(group, 4.8, wallH, -3.6, floorY + wallH * 0.5, -2.9, Math.PI / 2, m.plasterInterior, 0.16);
  addWall(group, 4.72, 1.85, -3.69, floorY + 0.925, -2.9, Math.PI / 2, matBathTileWall, 0.03);
  addWall(group, 4.8, wallH, 1.4, floorY + wallH * 0.5, -2.9, Math.PI / 2, m.plasterInterior, 0.16);

  // -------------------------------------------------------------------------
  // 4. FRONT PORCH / TERAS (Pillars, Lantern, Bench, Potted Plants)
  // -------------------------------------------------------------------------
  ([-6.5, -2.2, 2.2, 6.5] as const).forEach((px) => {
    addM(group, createBevelShape(buildRoundedRectShape(0.38, 0.38, 0.04), 0.45, 0.02, trackGeo), m.plasterPlinth, px, floorY + 0.225, 6.9, Math.PI / 2, 0, 0);
    addM(group, trackGeo(new THREE.CylinderGeometry(0.11, 0.125, 3.15, 14)), m.woodDark, px, floorY + 2.02, 6.9);
  });
  addM(group, trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 13.4, 12)), m.woodDark, 0, floorY + 3.55, 6.9, 0, 0, Math.PI / 2);

  // Porch warm lantern
  const porchLantern = new THREE.Group();
  porchLantern.position.set(3.5, floorY + 3.45, 6.45);
  group.add(porchLantern);
  addM(porchLantern, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 8)), m.woodDark, 0, -0.18, 0);
  addM(porchLantern, trackGeo(new THREE.SphereGeometry(0.13, 12, 10)), m.lanternGlow, 0, -0.42, 0);
  addM(porchLantern, trackGeo(new THREE.ConeGeometry(0.24, 0.12, 14)), m.woodDark, 0, -0.32, 0);
  const porchLight = new THREE.PointLight(0xffbe66, 2.6, 12, 1.5);
  porchLight.position.set(3.5, floorY + 2.75, 6.45);
  group.add(porchLight);

  // Cozy wooden porch bench on left side of teras
  const bench = new THREE.Group();
  bench.position.set(-4.35, floorY, 6.2);
  group.add(bench);
  addM(bench, createBevelShape(buildRoundedRectShape(1.65, 0.48, 0.04), 0.055, 0.015, trackGeo), m.woodFurniture, 0, 0.44, 0, Math.PI / 2, 0, 0);
  addM(bench, createBevelShape(buildRoundedRectShape(1.65, 0.42, 0.04), 0.045, 0.012, trackGeo), m.woodFurniture, 0, 0.78, -0.22);
  ([-0.68, 0.68] as const).forEach((bx) => {
    addM(bench, trackGeo(new THREE.CylinderGeometry(0.036, 0.03, 0.44, 8)), m.woodDark, bx, 0.22, -0.16);
    addM(bench, trackGeo(new THREE.CylinderGeometry(0.036, 0.03, 0.44, 8)), m.woodDark, bx, 0.22, 0.16);
    addM(bench, trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8)), m.woodDark, bx, 0.7, -0.22);
  });

  // Flanking terracotta potted porch plants
  ([1.65, 5.45] as const).forEach((px) => {
    const potPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.28, 0.38),
      new THREE.Vector2(0.32, 0.44),
      new THREE.Vector2(0.24, 0.44),
    ];
    addM(group, trackGeo(new THREE.LatheGeometry(potPts, 14)), m.terracottaPot, px, floorY, 6.35);
    addM(group, trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), m.foliageLush, px, floorY + 0.64, 6.35);
    addM(group, trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), m.foliageWarm, px + 0.14, floorY + 0.84, 6.42);
  });

  // -------------------------------------------------------------------------
  // 5. ROOM 1 — RUANG TAMU (TV, Twin Sound Towers, LIVE Wall Clock,
  //             Bingkai Foto BAYU · ZEZEN · RISMA, Sofa, Coffee Table, Rug!)
  // -------------------------------------------------------------------------
  const livingCenter = -2.45;
  // Area rug
  addM(group, trackGeo(new THREE.PlaneGeometry(4.4, 2.75)), matRug, livingCenter, floorY + 0.022, 2.45, -Math.PI / 2, 0, 0, false, true);
  // Subtle cream border stripe on rug
  addM(group, trackGeo(new THREE.PlaneGeometry(4.0, 2.35)), m.pandanMat, livingCenter, floorY + 0.024, 2.45, -Math.PI / 2, 0, 0, false, true);

  // Plush 3-seater sofa facing North toward the TV wall
  const sofa = new THREE.Group();
  sofa.position.set(livingCenter, floorY, 3.35);
  group.add(sofa);
  addM(sofa, createBevelShape(buildRoundedRectShape(2.65, 0.88, 0.1), 0.24, 0.03, trackGeo), m.woodDark, 0, 0.14, 0, Math.PI / 2, 0, 0);
  addM(sofa, createBevelShape(buildRoundedRectShape(2.45, 0.82, 0.12), 0.22, 0.04, trackGeo), matSofaFabric, 0, 0.38, -0.02, Math.PI / 2, 0, 0);
  addM(sofa, createBevelShape(buildRoundedRectShape(2.58, 0.62, 0.12), 0.2, 0.04, trackGeo), matSofaFabric, 0, 0.72, 0.32);
  ([-1.28, 1.28] as const).forEach((ax) => {
    addM(sofa, createBevelShape(buildRoundedRectShape(0.24, 0.88, 0.08), 0.44, 0.04, trackGeo), matSofaFabric, ax, 0.46, 0, Math.PI / 2, 0, 0);
  });
  // Decorative throw pillows
  addM(sofa, createBevelShape(buildRoundedRectShape(0.42, 0.38, 0.1), 0.12, 0.03, trackGeo), matCushionWarm, -0.92, 0.66, 0.12, 0.24, 0.25, -0.08);
  addM(sofa, createBevelShape(buildRoundedRectShape(0.42, 0.38, 0.1), 0.12, 0.03, trackGeo), matCushionCream, 0.92, 0.66, 0.12, 0.24, -0.22, 0.08);

  // Rounded wooden coffee table centered on rug
  const coffee = new THREE.Group();
  coffee.position.set(livingCenter, floorY, 1.85);
  group.add(coffee);
  addM(coffee, createBevelShape(buildRoundedRectShape(1.38, 0.72, 0.14), 0.055, 0.018, trackGeo), m.woodFurniture, 0, 0.42, 0, Math.PI / 2, 0, 0);
  ([[-0.56, -0.26], [0.56, -0.26], [-0.56, 0.26], [0.56, 0.26]] as const).forEach(([lx, lz]) => {
    addM(coffee, trackGeo(new THREE.CylinderGeometry(0.034, 0.025, 0.4, 8)), m.woodDark, lx, 0.2, lz);
  });
  // Two cute coffee cups on table
  addM(coffee, trackGeo(new THREE.CylinderGeometry(0.05, 0.042, 0.095, 12)), m.ceramicCream, -0.24, 0.495, 0.06);
  addM(coffee, trackGeo(new THREE.CylinderGeometry(0.05, 0.042, 0.095, 12)), m.terracottaPot, 0.2, 0.495, -0.08);

  // Cozy armchair on the west side of Ruang Tamu facing slightly inward
  const arm = new THREE.Group();
  arm.position.set(-5.05, floorY, 2.25);
  arm.rotation.y = Math.PI * 0.38;
  group.add(arm);
  addM(arm, createBevelShape(buildRoundedRectShape(0.88, 0.82, 0.12), 0.22, 0.035, trackGeo), matSofaFabric, 0, 0.34, 0, Math.PI / 2, 0, 0);
  addM(arm, createBevelShape(buildRoundedRectShape(0.88, 0.58, 0.12), 0.18, 0.035, trackGeo), matSofaFabric, 0, 0.68, 0.3);
  ([-0.42, 0.42] as const).forEach((ax) => {
    addM(arm, createBevelShape(buildRoundedRectShape(0.18, 0.8, 0.07), 0.4, 0.03, trackGeo), matSofaFabric, ax, 0.44, 0, Math.PI / 2, 0, 0);
  });
  addM(arm, createBevelShape(buildRoundedRectShape(0.36, 0.34, 0.08), 0.1, 0.025, trackGeo), matCushionWarm, 0, 0.64, 0.12, 0.25, 0, 0);

  // --- ENTERTAINMENT SHOWCASE WALL (z = -0.5, facing South into Ruang Tamu) ---
  // TV Credenza / Console
  const tvX = -3.05;
  addM(group, createBevelShape(buildRoundedRectShape(2.1, 0.44, 0.04), 0.48, 0.02, trackGeo), m.woodFurniture, tvX, floorY + 0.32, -0.14, Math.PI / 2, 0, 0);
  addM(group, createBevelShape(buildRoundedRectShape(2.18, 0.48, 0.04), 0.05, 0.015, trackGeo), m.woodDark, tvX, floorY + 0.58, -0.14, Math.PI / 2, 0, 0);
  ([-0.88, 0.88] as const).forEach((lx) => {
    addM(group, trackGeo(new THREE.CylinderGeometry(0.03, 0.022, 0.12, 8)), m.woodDark, tvX + lx, floorY + 0.06, -0.02);
    addM(group, trackGeo(new THREE.CylinderGeometry(0.03, 0.022, 0.12, 8)), m.woodDark, tvX + lx, floorY + 0.06, -0.26);
  });

  // 55" Flat-Screen Smart TV mounted sleekly above console
  const tvGroup = new THREE.Group();
  tvGroup.position.set(tvX, floorY + 1.38, -0.34);
  group.add(tvGroup);
  addM(tvGroup, createBevelShape(buildRoundedRectShape(1.74, 0.98, 0.035), 0.065, 0.01, trackGeo), matDarkMetal, 0, 0, 0);
  addM(tvGroup, trackGeo(new THREE.PlaneGeometry(1.64, 0.9)), matTvScreen, 0, 0, 0.045);
  // Subtle soundbar sitting directly under the TV on the console
  addM(group, createBevelShape(buildRoundedRectShape(1.12, 0.085, 0.028), 0.11, 0.012, trackGeo), matSpeakerWood, tvX, floorY + 0.65, -0.08);
  addM(group, trackGeo(new THREE.BoxGeometry(0.18, 0.012, 0.01)), matBrass, tvX, floorY + 0.65, -0.02);

  // Twin Floor-Standing SOUND SPEAKER TOWERS flanking the TV!
  ([-1.32, 1.32] as const).forEach((ox) => {
    const spk = new THREE.Group();
    spk.position.set(tvX + ox, floorY, -0.14);
    group.add(spk);
    // Tall speaker cabinet
    addM(spk, createBevelShape(buildRoundedRectShape(0.32, 1.32, 0.03), 0.34, 0.015, trackGeo), matSpeakerWood, 0, 0.7, 0);
    // Solid brushed base plinth
    addM(spk, createBevelShape(buildRoundedRectShape(0.38, 0.4, 0.02), 0.045, 0.01, trackGeo), matDarkMetal, 0, 0.025, 0, Math.PI / 2, 0, 0);
    // Triple driver cones (tweeter + mid + big woofer) with brass trim rings!
    ([
      [1.14, 0.048],
      [0.86, 0.088],
      [0.54, 0.105],
    ] as const).forEach(([dy, dr]) => {
      addM(spk, trackGeo(new THREE.TorusGeometry(dr, 0.012, 10, 22)), matBrass, 0, dy, 0.182);
      addM(spk, trackGeo(new THREE.CylinderGeometry(dr * 0.94, dr * 0.45, 0.032, 18)), matSpeakerCone, 0, dy, 0.168, Math.PI / 2, 0, 0);
      addM(spk, trackGeo(new THREE.SphereGeometry(dr * 0.28, 12, 10)), matDarkMetal, 0, dy, 0.184);
    });
  });

  // --- LIVE ANALOG JAM DINDING (Wall Clock centered above TV!) ---
  const clockGroup = new THREE.Group();
  clockGroup.position.set(tvX, floorY + 2.52, -0.34);
  group.add(clockGroup);
  addM(clockGroup, trackGeo(new THREE.TorusGeometry(0.33, 0.04, 14, 36)), m.woodDark, 0, 0, 0);
  addM(clockGroup, trackGeo(new THREE.TorusGeometry(0.295, 0.014, 10, 32)), matBrass, 0, 0, 0.022);
  addM(clockGroup, trackGeo(new THREE.CircleGeometry(0.295, 32)), matClockFace, 0, 0, 0.018);

  const hourPivot = new THREE.Group();
  hourPivot.position.set(0, 0, 0.032);
  clockGroup.add(hourPivot);
  addM(hourPivot, trackGeo(new THREE.BoxGeometry(0.022, 0.15, 0.008)), matClockHand, 0, 0.06, 0);

  const minPivot = new THREE.Group();
  minPivot.position.set(0, 0, 0.04);
  clockGroup.add(minPivot);
  addM(minPivot, trackGeo(new THREE.BoxGeometry(0.015, 0.21, 0.008)), matClockHand, 0, 0.09, 0);

  const secPivot = new THREE.Group();
  secPivot.position.set(0, 0, 0.048);
  clockGroup.add(secPivot);
  addM(secPivot, trackGeo(new THREE.BoxGeometry(0.007, 0.25, 0.006)), matClockSec, 0, 0.095, 0);
  addM(clockGroup, trackGeo(new THREE.SphereGeometry(0.02, 10, 8)), matBrass, 0, 0, 0.052);

  // --- HERO BINGKAI FOTO BAYU, ZEZEN & RISMA BERTIGA ---
  const familyFrame = new THREE.Group();
  familyFrame.position.set(-0.68, floorY + 1.88, -0.34);
  group.add(familyFrame);
  // Thick sculpted walnut frame + inner gold fillet + crisp family portrait!
  addM(familyFrame, createBevelShape(buildRoundedRectShape(1.32, 0.96, 0.03), 0.06, 0.015, trackGeo), m.woodDark, 0, 0, 0);
  addM(familyFrame, createBevelShape(buildRoundedRectShape(1.18, 0.84, 0.02), 0.042, 0.01, trackGeo), matBrass, 0, 0, 0.018);
  addM(familyFrame, trackGeo(new THREE.PlaneGeometry(1.12, 0.78)), matPortrait, 0, 0, 0.045);
  // Tiny gallery brass picture lamp above the portrait
  addM(familyFrame, trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 10)), matBrass, 0, 0.56, 0.14, 0, 0, Math.PI / 2);
  addM(familyFrame, trackGeo(new THREE.BoxGeometry(0.04, 0.03, 0.14)), matBrass, 0, 0.53, 0.07);

  // Corner terracotta floor plant beside front living area
  const livingPlantPot = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.32, 0.48),
    new THREE.Vector2(0.24, 0.48),
  ];
  addM(group, trackGeo(new THREE.LatheGeometry(livingPlantPot, 14)), m.terracottaPot, 5.95, floorY, 4.35);
  const leafGeo = createRiceBladeGeo(0.78, 0.12, 0.34, trackGeo);
  for (let l = 0; l < 6; l++) {
    const lf = addM(group, leafGeo, l % 2 === 0 ? m.foliageLush : m.foliageWarm, 5.95, floorY + 0.44, 4.35, 0.44, (l / 6) * Math.PI * 2, 0);
    lf.rotation.order = 'YXZ';
  }

  // Warm ambient living-room lighting (bright crisp view of TV, Sound, Clock & Portrait!)
  const livingLight = new THREE.PointLight(0xffe1a8, 5.6, 15, 1.3);
  livingLight.position.set(livingCenter + 0.8, floorY + 2.95, 1.9);
  group.add(livingLight);

  // -------------------------------------------------------------------------
  // 6. ROOM 2 — RUANG MAKAN (INSIDE the house! x = +1.4..+7.0, z = -5.3..-0.5)
  // -------------------------------------------------------------------------
  const dinX = 4.2;
  const dinZ = -2.9;

  // Soft golden sunbeam streaming through the open back shutter window onto the table!
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: m.sunbeamTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
  );
  const beam = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 4.2)), beamMat);
  beam.position.set(dinX, floorY + 1.55, -3.5);
  beam.rotation.set(-0.68, 0.08, 0);
  group.add(beam);

  // Wooden dining table + 2 empty chairs ready for staging characters!
  const table = new THREE.Group();
  table.position.set(dinX, floorY, dinZ);
  group.add(table);
  addM(table, createBevelShape(buildRoundedRectShape(1.88, 0.96, 0.1), 0.06, 0.02, trackGeo), m.woodFurniture, 0, 0.78, 0, Math.PI / 2, 0, 0);
  addM(table, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.52, 8)), m.woodDark, 0, 0.71, -0.34, 0, 0, Math.PI / 2);
  addM(table, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.52, 8)), m.woodDark, 0, 0.71, 0.34, 0, 0, Math.PI / 2);
  const tLegGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.032, 0.76, 10));
  ([[-0.74, -0.32], [0.74, -0.32], [-0.74, 0.32], [0.74, 0.32]] as const).forEach(([lx, lz]) => {
    addM(table, tLegGeo, m.woodDark, lx, 0.38, lz);
  });

  const addDiningChair = (cx: number, cz: number, rotY: number) => {
    const ch = new THREE.Group();
    ch.position.set(cx, floorY, cz);
    ch.rotation.y = rotY;
    group.add(ch);
    addM(ch, createBevelShape(buildRoundedRectShape(0.48, 0.48, 0.05), 0.045, 0.015, trackGeo), m.woodFurniture, 0, 0.45, 0, Math.PI / 2, 0, 0);
    const cLegGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.02, 0.44, 8));
    ([[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.17], [0.2, 0.17]] as const).forEach(([lx, lz]) => {
      addM(ch, cLegGeo, m.woodDark, lx, 0.22, lz);
    });
    ([-0.2, 0.2] as const).forEach((bx) => {
      const post = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 0.45, -0.17),
        new THREE.Vector3(bx, 0.72, -0.21),
        new THREE.Vector3(bx, 0.96, -0.24),
      ]);
      addM(ch, trackGeo(new THREE.TubeGeometry(post, 6, 0.024, 8, false)), m.woodDark);
    });
    ([0.68, 0.88] as const).forEach((by, bi) => {
      addM(ch, trackGeo(new THREE.CapsuleGeometry(0.025, 0.36, 3, 8)), m.woodWarm, 0, by, -0.2 - bi * 0.028, 0, 0, Math.PI / 2);
    });
  };
  addDiningChair(dinX - 1.28, dinZ, Math.PI / 2);
  addDiningChair(dinX + 1.28, dinZ, -Math.PI / 2);

  // Dining sideboard cabinet + ceramic teapot
  const cab = new THREE.Group();
  cab.position.set(1.92, floorY, -3.1);
  cab.rotation.y = Math.PI / 2;
  group.add(cab);
  addM(cab, createBevelShape(buildRoundedRectShape(1.65, 0.56, 0.04), 0.82, 0.02, trackGeo), m.woodFurniture, 0, 0.44, 0, Math.PI / 2, 0, 0);
  addM(cab, createBevelShape(buildRoundedRectShape(1.72, 0.62, 0.04), 0.05, 0.015, trackGeo), m.woodDark, 0, 0.87, 0, Math.PI / 2, 0, 0);
  const teapotPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.08, 0),
    new THREE.Vector2(0.13, 0.1),
    new THREE.Vector2(0.1, 0.2),
    new THREE.Vector2(0.06, 0.24),
    new THREE.Vector2(0, 0.27),
  ];
  addM(cab, trackGeo(new THREE.LatheGeometry(teapotPts, 14)), m.ceramicCream, -0.3, 0.9, 0.02);

  // Rice-field painting on east dining wall
  const pFrame = new THREE.Group();
  pFrame.position.set(6.82, floorY + 1.92, -3.0);
  pFrame.rotation.y = -Math.PI / 2;
  group.add(pFrame);
  addM(pFrame, createBevelShape(buildRoundedRectShape(1.28, 0.96, 0.03), 0.05, 0.015, trackGeo), m.woodDark, 0, 0, 0);
  addM(pFrame, trackGeo(new THREE.PlaneGeometry(1.12, 0.8)), m.paintingCanvas, 0, 0, 0.032);

  // Woven rattan pendant lamp hanging above dining table
  const dinPendant = new THREE.Group();
  dinPendant.position.set(dinX, floorY + wallH - 0.06, dinZ);
  group.add(dinPendant);
  addM(dinPendant, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 1.02, 8)), m.woodDark, 0, -0.5, 0);
  const shadePts = [
    new THREE.Vector2(0.08, 0.14),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.36, -0.18),
    new THREE.Vector2(0.34, -0.2),
    new THREE.Vector2(0.2, 0.0),
    new THREE.Vector2(0.06, 0.12),
  ];
  addM(dinPendant, trackGeo(new THREE.LatheGeometry(shadePts, 18)), m.rattanShade, 0, -1.1, 0);
  addM(dinPendant, trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), m.lanternGlow, 0, -1.16, 0);
  const dinLight = new THREE.PointLight(0xffcb78, 4.4, 11, 1.4);
  dinLight.position.set(dinX, floorY + 2.35, dinZ);
  group.add(dinLight);

  // -------------------------------------------------------------------------
  // 7. ROOM 3 — KAMAR TIDUR (x = -3.6..+1.4, z = -5.3..-0.5)
  // -------------------------------------------------------------------------
  const bedX = -1.25;
  const bedZ = -3.6;

  // Soft woven bedroom rug
  addM(group, trackGeo(new THREE.PlaneGeometry(2.6, 2.2)), m.pandanMat, bedX, floorY + 0.02, bedZ + 0.55, -Math.PI / 2, 0, 0, false, true);

  // Wooden bed frame + crisp mattress + fluffy pillows + folded sage blanket
  const bed = new THREE.Group();
  bed.position.set(bedX, floorY, bedZ);
  group.add(bed);
  // Headboard against back wall side
  addM(bed, createBevelShape(buildRoundedRectShape(1.92, 1.08, 0.08), 0.09, 0.02, trackGeo), m.woodDark, 0, 0.56, -1.04);
  // Frame platform
  addM(bed, createBevelShape(buildRoundedRectShape(1.88, 2.08, 0.08), 0.24, 0.025, trackGeo), m.woodFurniture, 0, 0.2, 0, Math.PI / 2, 0, 0);
  // White mattress
  addM(bed, createBevelShape(buildRoundedRectShape(1.74, 1.94, 0.09), 0.2, 0.035, trackGeo), matBedSheet, 0, 0.42, 0.02, Math.PI / 2, 0, 0);
  // Folded sage blanket covering lower half
  addM(bed, createBevelShape(buildRoundedRectShape(1.78, 1.24, 0.08), 0.23, 0.04, trackGeo), matQuilt, 0, 0.45, 0.42, Math.PI / 2, 0, 0);
  // Two fluffy pillows
  ([-0.42, 0.42] as const).forEach((px) => {
    const pil = addM(bed, trackGeo(new THREE.SphereGeometry(0.28, 14, 12)), matCushionCream, px, 0.58, -0.68);
    pil.scale.set(1.35, 0.48, 0.78);
  });

  // Nightstand + glowing warm bedside lamp
  const stand = new THREE.Group();
  stand.position.set(-2.65, floorY, -4.35);
  group.add(stand);
  addM(stand, createBevelShape(buildRoundedRectShape(0.56, 0.48, 0.04), 0.52, 0.02, trackGeo), m.woodFurniture, 0, 0.28, 0, Math.PI / 2, 0, 0);
  addM(stand, trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 0.16, 12)), m.ceramicCream, 0, 0.62, 0);
  addM(stand, trackGeo(new THREE.CylinderGeometry(0.11, 0.17, 0.22, 14)), m.lanternGlow, 0, 0.82, 0);
  const bedLight = new THREE.PointLight(0xffcf88, 3.0, 9, 1.4);
  bedLight.position.set(-2.65, floorY + 1.4, -4.1);
  group.add(bedLight);

  // Tall wooden wardrobe (lemari pakaian) against east bedroom wall
  const ward = new THREE.Group();
  ward.position.set(0.86, floorY, -3.5);
  ward.rotation.y = -Math.PI / 2;
  group.add(ward);
  addM(ward, createBevelShape(buildRoundedRectShape(1.55, 0.58, 0.03), 2.1, 0.02, trackGeo), m.woodFurniture, 0, 1.06, 0, Math.PI / 2, 0, 0);
  addM(ward, createBevelShape(buildRoundedRectShape(1.64, 0.64, 0.03), 0.08, 0.015, trackGeo), m.woodDark, 0, 2.14, 0, Math.PI / 2, 0, 0);
  addM(ward, trackGeo(new THREE.BoxGeometry(0.02, 1.9, 0.04)), m.woodDark, 0, 1.06, 0.3);
  ([-0.14, 0.14] as const).forEach((kx) => {
    addM(ward, trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), matBrass, kx, 1.04, 0.33);
  });

  // -------------------------------------------------------------------------
  // 8. ROOM 4 — TOILET / KAMAR MANDI (x = -7.0..-3.6, z = -5.3..-0.5)
  // -------------------------------------------------------------------------
  // Porcelain kloset duduk (toilet) along west wall
  const toilet = new THREE.Group();
  toilet.position.set(-6.18, floorY, -3.15);
  toilet.rotation.y = Math.PI / 2;
  group.add(toilet);
  // Water tank
  addM(toilet, createBevelShape(buildRoundedRectShape(0.42, 0.42, 0.05), 0.22, 0.02, trackGeo), matPorcelain, 0, 0.56, -0.22);
  addM(toilet, trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10)), matChrome, 0, 0.78, -0.22);
  // Pedestal base & bowl
  addM(toilet, trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.38, 16)), matPorcelain, 0, 0.19, 0.05);
  const bowl = addM(toilet, trackGeo(new THREE.CylinderGeometry(0.24, 0.19, 0.12, 18)), matPorcelain, 0, 0.4, 0.1);
  bowl.scale.set(0.88, 1, 1.18);
  addM(toilet, trackGeo(new THREE.TorusGeometry(0.185, 0.032, 10, 20)), matPorcelain, 0, 0.46, 0.1, Math.PI / 2, 0, 0);

  // Sink vanity (wastafel) + chrome faucet + wall mirror
  const sink = new THREE.Group();
  sink.position.set(-4.35, floorY, -2.55);
  sink.rotation.y = -Math.PI / 2;
  group.add(sink);
  addM(sink, createBevelShape(buildRoundedRectShape(0.76, 0.48, 0.04), 0.68, 0.02, trackGeo), m.woodWarm, 0, 0.36, 0, Math.PI / 2, 0, 0);
  addM(sink, createBevelShape(buildRoundedRectShape(0.82, 0.54, 0.05), 0.1, 0.02, trackGeo), matPorcelain, 0, 0.76, 0, Math.PI / 2, 0, 0);
  addM(sink, trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.08, 16)), matDarkMetal, 0, 0.79, 0.02);
  addM(sink, trackGeo(new THREE.CylinderGeometry(0.02, 0.022, 0.24, 8)), matChrome, 0, 0.92, -0.15);
  addM(sink, trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8)), matChrome, 0, 1.02, -0.09, Math.PI / 2, 0, 0);
  // Mirror mounted above wastafel
  addM(sink, createBevelShape(buildRoundedRectShape(0.68, 0.86, 0.06), 0.04, 0.01, trackGeo), m.woodDark, 0, 1.56, -0.22);
  addM(sink, trackGeo(new THREE.PlaneGeometry(0.58, 0.76)), matMirror, 0, 1.56, -0.18);

  // Shower area & classic Indonesian ceramic bak mandi in NW corner
  addM(group, createBevelShape(buildRoundedRectShape(0.95, 0.78, 0.08), 0.68, 0.02, trackGeo), matBathTileWall, -6.25, floorY + 0.36, -4.55, Math.PI / 2, 0, 0);
  addM(group, trackGeo(new THREE.PlaneGeometry(0.75, 0.58)), matFrostedGlass, -6.25, floorY + 0.71, -4.55, -Math.PI / 2, 0, 0);
  // Rain shower column
  addM(group, trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.55, 8)), matChrome, -5.05, floorY + 1.38, -5.06);
  addM(group, trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 16)), matChrome, -5.05, floorY + 2.15, -4.85);
  // Floor drain grate
  addM(group, trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.01, 12)), matDarkMetal, -5.05, floorY + 0.025, -4.45);
  // Bright clean bathroom light
  const bathLight = new THREE.PointLight(0xeef6ff, 2.8, 7.5, 1.5);
  bathLight.position.set(-5.3, floorY + 2.85, -3.0);
  group.add(bathLight);

  // Shared modern appliances completing Rumah Desa Besar (TV already exists in Ruang Tamu!)
  const rumahApplianceMats = createModernHomeMaterials(maxAniso, trackMat, trackTex);
  const desaKulkas = buildKulkas(rumahApplianceMats, trackGeo, 0.96);
  desaKulkas.position.set(6.32, floorY, -4.68);
  group.add(desaKulkas);

  const desaWasher = buildMesinCuci(rumahApplianceMats, trackGeo, 0.96);
  desaWasher.position.set(-4.18, floorY, -1.32);
  desaWasher.rotation.y = -Math.PI / 2;
  group.add(desaWasher);

  const desaJemuran = buildJemuranBaju(rumahApplianceMats, trackGeo, 0.08);
  desaJemuran.position.set(9.8, 0.0, -3.8);
  group.add(desaJemuran);

  // -------------------------------------------------------------------------
  // 9. REMOVABLE / TOGGLEABLE TERRACOTTA GENTENG ROOF (`roofGroup`)
  //    Closes for exterior beauty shots, hides cleanly for interior filming!
  // -------------------------------------------------------------------------
  const roofGroup = new THREE.Group();
  roofGroup.name = 'AtapRumahBesar';
  group.add(roofGroup);

  // Timber ceiling rafters & soffit underside
  addM(roofGroup, trackGeo(new THREE.PlaneGeometry(W + 0.1, D + 0.1)), m.woodPlank, 0, floorY + wallH, 0, Math.PI / 2, 0, 0, false, false);
  ([-4.2, -1.4, 1.4, 4.2] as const).forEach((bx) => {
    addM(roofGroup, trackGeo(new THREE.CylinderGeometry(0.09, 0.09, D + 0.2, 10)), m.woodDark, bx, floorY + wallH - 0.1, 0, Math.PI / 2, 0, 0);
  });

  // Grand curved terracotta Javanese/Indonesian roof sweeping smoothly over house + porch!
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-7.2, -0.1);
  roofShape.quadraticCurveTo(-3.2, 1.35, 0, 3.05);
  roofShape.quadraticCurveTo(3.2, 1.35, 7.2, -0.1);
  roofShape.lineTo(6.85, -0.35);
  roofShape.quadraticCurveTo(3.0, 1.0, 0, 2.6);
  roofShape.quadraticCurveTo(-3.0, 1.0, -6.85, -0.35);
  roofShape.closePath();

  const mainRoofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: 15.6,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.09,
      bevelSegments: 3,
    }),
  );
  mainRoofGeo.center();
  addM(roofGroup, mainRoofGeo, m.terracottaRoof, 0, floorY + wallH + 1.35, 0.85, 0, Math.PI / 2, 0, true, true);
  // Roof ridge crest
  addM(roofGroup, trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 15.9, 14)), m.terracottaPot, 0, floorY + wallH + 3.02, 0.85, 0, 0, Math.PI / 2);

  // Side gable triangle infill closing east & west roof ends cleanly
  const gableGeo = createBevelShape(new THREE.Shape().moveTo(-6.3, 0).lineTo(6.3, 0).lineTo(0, 2.72), 0.18, 0.02, trackGeo);
  addM(roofGroup, gableGeo, m.plasterWarm, -6.96, floorY + wallH + 1.36, 0.85, 0, Math.PI / 2, 0);
  addM(roofGroup, gableGeo, m.plasterWarm, 6.96, floorY + wallH + 1.36, 0.85, 0, Math.PI / 2, 0);

  let atmoFactor = 1.0;
  let beamAtmoFactor = 1.0;

  return {
    group,
    roofGroup,
    setRoofOpen(open: boolean) {
      roofGroup.visible = !open;
    },
    setDoorOpen(doorId: DoorId, open: boolean) {
      doorTargetOpen[doorId] = open;
    },
    setAtmosphere(wSiang: number, wSore: number, wMalam: number) {
      atmoFactor = wSiang * 0.28 + wSore * 0.90 + wMalam * 1.45;
      beamAtmoFactor = wSiang * 1.0 + wSore * 1.25 + wMalam * 0.0;
      matFrostedGlass.emissiveIntensity = wSiang * 0.06 + wSore * 0.85 + wMalam * 1.55;
      matWindowSheer.emissiveIntensity = wSiang * 0.0 + wSore * 0.75 + wMalam * 1.45;
      matWindowSheer.opacity = wSiang * 0.02 + wSore * 0.14 + wMalam * 0.24;
    },
    animate(dt: number, elapsed: number) {
      const k = 1 - Math.exp(-8.5 * Math.min(0.05, dt));
      frontDoorPivots.forEach(({ pivot, side }) => {
        const target = doorTargetOpen.front ? side * -1.32 : 0;
        pivot.rotation.y += (target - pivot.rotation.y) * k;
      });
      bedroomDoorPivot.rotation.y += ((doorTargetOpen.bedroom ? 1.28 : 0) - bedroomDoorPivot.rotation.y) * k;
      toiletDoorPivot.rotation.y += ((doorTargetOpen.toilet ? 1.35 : 0) - toiletDoorPivot.rotation.y) * k;

      porchLantern.rotation.z = Math.sin(elapsed * 1.4) * 0.04;
      porchLight.intensity = (2.6 + Math.sin(elapsed * 2.8) * 0.14) * atmoFactor;
      livingLight.intensity = 5.2 * atmoFactor;
      dinPendant.rotation.z = Math.sin(elapsed * 0.85) * 0.015;
      dinLight.intensity = (4.2 + Math.sin(elapsed * 2.1) * 0.14) * atmoFactor;
      bedLight.intensity = 3.0 * atmoFactor;
      bathLight.intensity = 2.6 * atmoFactor;
      beamMat.opacity = (0.31 + Math.sin(elapsed * 0.9) * 0.03) * beamAtmoFactor;

      // Live ticking analog wall clock hands (starts near pleasant 16:40 golden hour!)
      const secAngle = -((elapsed % 60) / 60) * Math.PI * 2;
      const minAngle = -(((40 + elapsed / 60) % 60) / 60) * Math.PI * 2;
      const hourAngle = -(((4 + (40 + elapsed / 60) / 60) % 12) / 12) * Math.PI * 2;
      secPivot.rotation.z = secAngle;
      minPivot.rotation.z = minAngle;
      hourPivot.rotation.z = hourAngle;
    },
  };
}
