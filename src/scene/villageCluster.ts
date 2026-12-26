import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildLuxuryHouseProp } from './luxuryHouseProp';
import { buildNatureEnvironment } from './natureEnvironment';

export interface VillageRig {
  root: THREE.Group;
  riverCurve: THREE.CatmullRomCurve3;
  riverCenterAtZ: (z: number) => number;
  update: (dt: number, elapsedTime: number, lampOn: boolean) => void;
  dispose: () => void;
}

export interface VillageOptions {
  maxAniso: number;
  roadTopY: number;
  roadCurve: THREE.CatmullRomCurve3;
  roadHalf: number;
  frontBridgeCenter: THREE.Vector3;
  frontBridgeAngle: number;
  villageBridgeCenter: THREE.Vector3;
  villageBridgeAngle: number;
  forestRoadPoints?: THREE.Vector3[];
}

const MEADOW_Y = 0.04;
const RIVER_BED_Y = 0.01;
const RIVER_WATER_Y = 0.028;
const RIVER_HALF_WIDTH = 3.5; // 7.0m wide stream proportional to 14m road & big houses
const DIRT_TOP_Y = 0.068;
const CONC_TOP_Y = 0.074;
const FOOTBRIDGE_Y = 0.11;
const HOUSE_SCALE = 1.75; // 11.9m x 9.1m body, 2.03m x 4.34m door (Bayu 3.3m & Mobil 10.3m fit proportionally!)

// River meanders along the east edge of the residential cluster (x ~ 35..42)
const RIVER_POINTS: [number, number][] = [
  [42.0, -108.0],
  [39.8, -94.0],
  [37.8, -79.5], // North wooden footbridge
  [36.2, -64.0],
  [35.2, -50.0], // Main village road bridge
  [36.2, -35.0],
  [36.4, -21.0], // South wooden footbridge
  [35.8, -6.0],
  [35.0, 9.0],   // Front-right road bridge
  [36.8, 25.0],
  [42.5, 44.0],
  [49.0, 66.0],
];

// --- Procedural Canvas Textures (Zero external files) ---
function createRoofTileTexture(baseHex: string, darkHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 10;
  const rh = 256 / rows;
  const cw = 256 / cols;
  let seed = 1013;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const base = new THREE.Color(baseHex);
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 0.88 + rand() * 0.22;
      const cr = Math.min(255, Math.round(base.r * 255 * shade));
      const cg = Math.min(255, Math.round(base.g * 255 * shade));
      const cb = Math.min(255, Math.round(base.b * 255 * shade));
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      const x = col * cw + off;
      const y = r * rh;
      ctx.fillRect(x + 1, y + 1, cw - 2, rh - 5);
      ctx.fillStyle = 'rgba(255,245,230,0.12)';
      ctx.fillRect(x + 3, y + 2, cw - 6, 4);
      ctx.fillStyle = 'rgba(20,10,5,0.28)';
      ctx.fillRect(x, y + rh - 4, cw, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function createDirtPathTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b99b76';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 7919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const x = Math.floor(rand() * 256);
    const y = Math.floor(rand() * 256);
    const s = rand() < 0.7 ? 3 : 6;
    const d = Math.floor((rand() - 0.5) * 34);
    ctx.fillStyle = `rgb(${184 + d},${153 + d},${116 + d})`;
    ctx.fillRect(x, y, s, s);
  }
  ctx.fillStyle = 'rgba(92, 74, 54, 0.25)';
  for (let i = 0; i < 180; i++) {
    ctx.fillRect(Math.floor(rand() * 256), Math.floor(rand() * 256), 4, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function createConcretePaverTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c9cdd0';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 3571;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1600; i++) {
    const v = Math.floor(188 + (rand() - 0.5) * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 3})`;
    ctx.fillRect(Math.floor(rand() * 256), Math.floor(rand() * 256), 4, 4);
  }
  ctx.fillStyle = 'rgba(65, 72, 80, 0.35)';
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 4);
  }
  ctx.fillRect(126, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function createMeadowTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6f9658';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4200; i++) {
    const x = Math.floor(rand() * 512);
    const y = Math.floor(rand() * 512);
    const s = rand() < 0.6 ? 6 : 12;
    const d = Math.floor((rand() - 0.5) * 28);
    ctx.fillStyle = `rgb(${108 + d},${148 + d},${86 + d})`;
    ctx.fillRect(x, y, s, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = maxAniso;
  return tex;
}

function createRiverWaterTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#3a8490');
  grad.addColorStop(0.18, '#4ba0ad');
  grad.addColorStop(0.5, '#3b8c9d');
  grad.addColorStop(0.82, '#4ba0ad');
  grad.addColorStop(1, '#3a8490');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  let seed = 4423;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 65; i++) {
    const x = 18 + rand() * 220;
    const y = rand() * 512;
    const len = 26 + rand() * 58;
    const alpha = 0.14 + rand() * 0.22;
    ctx.fillStyle = `rgba(225, 248, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(x, y, 3 + rand() * 5, len);
    if (y + len > 512) {
      ctx.fillRect(x, y - 512, 3 + rand() * 5, len);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 8);
  tex.anisotropy = maxAniso;
  return tex;
}

function createRiverBedTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e5248';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 6151;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 4 + rand() * 9;
    const v = Math.floor(68 + rand() * 56);
    ctx.fillStyle = `rgb(${v + 4},${v + 2},${v - 8})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAniso;
  return tex;
}

function createWoodPlankTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#8b6342';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 2293;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < 256; y += 32) {
    const d = Math.floor((rand() - 0.5) * 26);
    ctx.fillStyle = `rgb(${139 + d},${98 + d},${65 + d})`;
    ctx.fillRect(0, y + 1, 256, 30);
    ctx.fillStyle = 'rgba(40,24,12,0.4)';
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSignTexture(text: string, maxAniso: number, bgHex = '#f5efe3', fgHex = '#2d3b2e'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#5c402a';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fgHex;
  ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createStoreSignTexture(
  mainText: string,
  subText: string,
  maxAniso: number,
  bgHex = '#f7f2e4',
  fgHex = '#1f3d32',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#734825';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 132);
  ctx.strokeStyle = '#c49a5b';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(14, 14, 484, 116);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fgHex;
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(mainText, 256, 52);

  ctx.fillStyle = '#b04a25';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subText, 256, 100);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createStripedAwningTexture(
  c1 = '#c53929',
  c2 = '#f5efe6',
  maxAniso = 4,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const sw = 32;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < 128; y += 4) {
    ctx.fillRect(0, y, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createPitchTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const bands = 12;
  const bw = w / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#4d8a42' : '#58984c';
    ctx.fillRect(i * bw, 0, bw + 1, h);
  }
  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(20,45,18,0.05)';
    ctx.fillRect(rand() * w, rand() * h, 4, 4);
  }

  const mx = 30;
  const my = 28;
  const pw = w - mx * 2;
  const ph = h - my * 2;
  const cy = h * 0.5;
  ctx.strokeStyle = '#f4f7f2';
  ctx.fillStyle = '#f4f7f2';
  ctx.lineWidth = 7;

  // Outer pitch lines & halfway line
  ctx.strokeRect(mx, my, pw, ph);
  ctx.beginPath();
  ctx.moveTo(w * 0.5, my);
  ctx.lineTo(w * 0.5, h - my);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(w * 0.5, cy, 88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.5, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right penalty boxes, goal boxes, spots & arcs
  const penW = 148;
  const penH = 280;
  const goalW = 58;
  const goalH = 148;
  ctx.strokeRect(mx, cy - penH * 0.5, penW, penH);
  ctx.strokeRect(mx, cy - goalH * 0.5, goalW, goalH);
  ctx.beginPath();
  ctx.arc(mx + 104, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx + 104, cy, 74, -0.92, 0.92);
  ctx.stroke();

  ctx.strokeRect(w - mx - penW, cy - penH * 0.5, penW, penH);
  ctx.strokeRect(w - mx - goalW, cy - goalH * 0.5, goalW, goalH);
  ctx.beginPath();
  ctx.arc(w - mx - 104, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w - mx - 104, cy, 74, Math.PI - 0.92, Math.PI + 0.92);
  ctx.stroke();

  // 4 corner arcs
  const cr = 22;
  ctx.beginPath();
  ctx.arc(mx, my, cr, 0, Math.PI * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - mx, my, cr, Math.PI * 0.5, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - mx, h - my, cr, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx, h - my, cr, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createGoalNetTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(242, 246, 250, 0.85)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function createSoccerBallTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f4f5f7';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#1c2128';
  const spots: [number, number, number][] = [
    [32, 32, 13], [96, 32, 13], [160, 32, 13], [224, 32, 13],
    [64, 96, 13], [128, 96, 13], [192, 96, 13], [0, 96, 13], [256, 96, 13],
    [128, 64, 11], [256, 64, 11], [0, 64, 11],
  ];
  spots.forEach(([x, y, r]) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// Build flat ribbon along open curve (no closing wrap)
function buildOpenRibbon(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  w0: number,
  w1: number,
  yVal: number,
  uvRepeatLen: number,
  yEdgeBot?: number,
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const totalLen = curve.getLength();

  const quad = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    d: THREE.Vector3,
    ua: number,
    va: number,
    ub: number,
    vb: number,
  ) => {
    const k = pos.length / 3;
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
    uvs.push(ua, va, ub, va, ua, vb, ub, vb);
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  };

  for (let i = 0; i < segments; i++) {
    const uA = i / segments;
    const uB = (i + 1) / segments;
    const vA = (uA * totalLen) / uvRepeatLen;
    const vB = (uB * totalLen) / uvRepeatLen;

    curve.getPointAt(uA, pt);
    curve.getTangentAt(uA, tan).normalize();
    side.crossVectors(tan, up).normalize();
    const a0 = pt.clone().addScaledVector(side, w0).setY(yVal);
    const a1 = pt.clone().addScaledVector(side, w1).setY(yVal);

    curve.getPointAt(uB, pt);
    curve.getTangentAt(uB, tan).normalize();
    side.crossVectors(tan, up).normalize();
    const b0 = pt.clone().addScaledVector(side, w0).setY(yVal);
    const b1 = pt.clone().addScaledVector(side, w1).setY(yVal);

    quad(a0, a1, b0, b1, 0, vA, 1, vB);

    if (yEdgeBot !== undefined) {
      const a0b = a0.clone().setY(yEdgeBot);
      const a1b = a1.clone().setY(yEdgeBot);
      const b0b = b0.clone().setY(yEdgeBot);
      const b1b = b1.clone().setY(yEdgeBot);
      quad(a0b, a0, b0b, b0, 0, vA, 0.25, vB);
      quad(a1, a1b, b1, b1b, 0, vA, 0.25, vB);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildVillageCluster(parent: THREE.Object3D, opts: VillageOptions): VillageRig {
  const { maxAniso, roadTopY } = opts;
  const bridgeDeckY = roadTopY + 0.004;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const addBox = (
    p: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    r = 0,
    castShadow = true,
  ) => {
    const geo = trackGeo(
      r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d),
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    p.add(mesh);
    return mesh;
  };

  const addCyl = (
    p: THREE.Object3D,
    rt: number,
    rb: number,
    h: number,
    seg: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    castShadow = true,
  ) => {
    const geo = trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    p.add(mesh);
    return mesh;
  };

  const root = new THREE.Group();
  root.name = 'DesaKampung';
  parent.add(root);

  // --- Shared PBR Materials ---
  const meadowTex = trackTex(createMeadowTexture(maxAniso));
  const matMeadow = trackMat(
    new THREE.MeshStandardMaterial({ map: meadowTex, roughness: 0.96, metalness: 0.0 }),
  );
  const dirtTex = trackTex(createDirtPathTexture(maxAniso));
  const matDirt = trackMat(
    new THREE.MeshStandardMaterial({
      map: dirtTex,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const concTex = trackTex(createConcretePaverTexture(maxAniso));
  const matConcPath = trackMat(
    new THREE.MeshStandardMaterial({
      map: concTex,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const matStone = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c8287, roughness: 0.92, metalness: 0.05 }),
  );
  const matStoneDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c6266, roughness: 0.94, metalness: 0.05 }),
  );
  const matConcrete = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb6bcc2, roughness: 0.86, metalness: 0.04 }),
  );
  const matWood = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7d5636, roughness: 0.88, metalness: 0.02 }),
  );
  const matWoodLight = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.86, metalness: 0.02 }),
  );
  const matWoodDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x543824, roughness: 0.9, metalness: 0.02 }),
  );
  const matPlank = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createWoodPlankTexture(maxAniso)),
      roughness: 0.88,
    }),
  );
  const matBamboo = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2aa68, roughness: 0.82, metalness: 0.0 }),
  );
  const matThatch = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b8250, roughness: 0.96, metalness: 0.0 }),
  );
  const matPot = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb85f3e, roughness: 0.86, metalness: 0.0 }),
  );
  const matLeaf = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4f7c42, roughness: 0.94 }),
  );
  const matLeafLight = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6c9c52, roughness: 0.92 }),
  );
  const matFlower = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd96152, roughness: 0.72 }),
  );
  const matFlowerYellow = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe3b341, roughness: 0.72 }),
  );
  const matWaterTex = trackTex(createRiverWaterTexture(maxAniso));
  const matWater = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: matWaterTex,
      color: 0x5cb3bd,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.84,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    }),
  );
  const matPondWater = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b8f9c,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.8,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    }),
  );
  const matRiverBed = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createRiverBedTexture(maxAniso)),
      roughness: 0.98,
    }),
  );
  const matWellWater = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x264b57, roughness: 0.12, clearcoat: 0.9 }),
  );
  const matRope = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2aa7c, roughness: 0.96 }),
  );
  const matWinGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x283644,
      emissive: 0xffc978,
      emissiveIntensity: 0.12,
      roughness: 0.2,
      metalness: 0.25,
    }),
  );
  const matPorchLamp = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffca6b,
      emissiveIntensity: 0.35,
      roughness: 0.22,
    }),
  );
  const matWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.82 }));
  const matDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.86 }));
  const matHay = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4b157, roughness: 0.96 }));
  const matSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x626b75, roughness: 0.42, metalness: 0.72 }),
  );
  const matFloatRed = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc362c, roughness: 0.35 }),
  );
  const matBucketBlue = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b729c, roughness: 0.42 }),
  );
  const matBucketGreen = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x457d5e, roughness: 0.48 }),
  );
  const matLine = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xeef5f7, transparent: true, opacity: 0.72 }),
  );
  const matRipple = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f7fa,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // --- River Curve ---
  const riverCurve = new THREE.CatmullRomCurve3(
    RIVER_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.45,
  );
  const riverSamples: THREE.Vector3[] = [];
  for (let i = 0; i <= 220; i++) riverSamples.push(riverCurve.getPointAt(i / 220));
  const riverCenterAtZ = (z: number): number => {
    let best = riverSamples[0];
    let bd = Infinity;
    for (let i = 0; i < riverSamples.length; i++) {
      const d = Math.abs(riverSamples[i].z - z);
      if (d < bd) {
        bd = d;
        best = riverSamples[i];
      }
    }
    return best.x;
  };

  // --- Two-Piece Seamless Village & Forest Meadow (West & East Banks, zero overlap over river!) ---
  const buildBankShape = (isWest: boolean) => {
    const outerX = isWest ? -156 : 248;
    const zMin = -152;
    const zMax = 96;
    const shape = new THREE.Shape();
    const edgePts: [number, number][] = [];
    const bankSamples = 96;
    for (let i = 0; i <= bankSamples; i++) {
      const z = zMin + (i / bankSamples) * (zMax - zMin);
      const rx = riverCenterAtZ(z);
      edgePts.push([rx + (isWest ? -RIVER_HALF_WIDTH : RIVER_HALF_WIDTH), z]);
    }
    // Map world (x, z) into Shape (x, -z) so rotateX(-PI/2) puts it flush on XZ plane (+Y up!)
    if (isWest) {
      shape.moveTo(outerX, -zMin);
      shape.lineTo(edgePts[0][0], -edgePts[0][1]);
      for (let i = 1; i < edgePts.length; i++) {
        shape.lineTo(edgePts[i][0], -edgePts[i][1]);
      }
      shape.lineTo(outerX, -zMax);
      shape.closePath();
    } else {
      shape.moveTo(outerX, -zMax);
      for (let i = edgePts.length - 1; i >= 0; i--) {
        shape.lineTo(edgePts[i][0], -edgePts[i][1]);
      }
      shape.lineTo(outerX, -zMin);
      shape.closePath();
    }
    const geo = trackGeo(new THREE.ShapeGeometry(shape, 1));
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.06, pos.getY(i) * 0.06);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, matMeadow);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = MEADOW_Y;
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  buildBankShape(true);
  buildBankShape(false);

  // Stone bank walls descending from MEADOW_Y down to riverbed
  const bankL = new THREE.Mesh(
    trackGeo(buildOpenRibbon(riverCurve, 130, -RIVER_HALF_WIDTH - 0.22, -RIVER_HALF_WIDTH + 0.1, MEADOW_Y + 0.015, 7, RIVER_BED_Y)),
    matStone,
  );
  bankL.receiveShadow = true;
  const bankR = new THREE.Mesh(
    trackGeo(buildOpenRibbon(riverCurve, 130, RIVER_HALF_WIDTH - 0.1, RIVER_HALF_WIDTH + 0.22, MEADOW_Y + 0.015, 7, RIVER_BED_Y)),
    matStone,
  );
  bankR.receiveShadow = true;
  root.add(bankL, bankR);

  // Riverbed & animated flowing water
  const riverLen = riverCurve.getLength();
  const bedMesh = new THREE.Mesh(
    trackGeo(buildOpenRibbon(riverCurve, 140, -RIVER_HALF_WIDTH - 0.12, RIVER_HALF_WIDTH + 0.12, RIVER_BED_Y, 10)),
    matRiverBed,
  );
  bedMesh.receiveShadow = true;
  root.add(bedMesh);

  const waterMesh = new THREE.Mesh(
    trackGeo(buildOpenRibbon(riverCurve, 140, -RIVER_HALF_WIDTH, RIVER_HALF_WIDTH, RIVER_WATER_Y, riverLen / 3)),
    matWater,
  );
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  // Natural mossy boulders tucked neatly along both riverbanks (skipping bridges!)
  const isNearBridge = (z: number) =>
    Math.abs(z - opts.villageBridgeCenter.z) < opts.roadHalf + 3.0 ||
    Math.abs(z - opts.frontBridgeCenter.z) < opts.roadHalf + 3.5 ||
    Math.abs(z - -79.5) < 3.5 ||
    Math.abs(z - -21.0) < 3.5 ||
    Math.abs(z - 28.0) < 3.5;
  let rockSeed = 5501;
  const randR = () => {
    rockSeed = (rockSeed * 16807) % 2147483647;
    return (rockSeed - 1) / 2147483646;
  };
  for (let z = -96; z <= 52; z += 5.4) {
    if (isNearBridge(z)) continue;
    const rx = riverCenterAtZ(z);
    for (const side of [-1, 1]) {
      if (randR() < 0.35) continue;
      const sc = 0.65 + randR() * 0.72;
      const boulder = addBox(
        root,
        1.1 * sc,
        0.55 * sc,
        0.92 * sc,
        randR() < 0.5 ? matStone : matStoneDark,
        rx + side * (RIVER_HALF_WIDTH + 0.25 + randR() * 0.35),
        MEADOW_Y + 0.16 * sc,
        z + (randR() - 0.5) * 1.6,
        0.14 * sc,
      );
      boulder.rotation.y = randR() * Math.PI;
    }
  }

  // --- Helper: Flat Non-Overlapping Path Segment ---
  const addPathSlab = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    topY: number,
    mat: THREE.Material,
  ) => {
    const w = Math.abs(x1 - x0);
    const d = Math.abs(z1 - z0);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const geo = trackGeo(new THREE.BoxGeometry(w, topY, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, topY * 0.5, cz);
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  // --- Fully Connected Footpaths, Porches & Alleys (Zero Dead Ends!) ---
  const VILLAGE_NORTH_ASPHALT = -50.0 - opts.roadHalf; // -57.0
  const VILLAGE_SOUTH_ASPHALT = -50.0 + opts.roadHalf; // -43.0
  const NORTH_ROW_Z = -69.5;
  const SOUTH_ROW_Z = -30.5;
  const NORTH_BACK_Z = -79.5;
  const SOUTH_BACK_Z = -21.0;
  const HOUSE_XS = [-19.0, 0.0, 19.0];
  const ALLEY_XS = [-28.5, -9.5, 9.5, 28.5];

  // 1) 6 Concrete front porch walkways (flush from porch edge right onto main 14m road asphalt!)
  HOUSE_XS.forEach((hx) => {
    // North houses porch step sits near z = -69.5 + 7.35 = -62.15
    addPathSlab(hx - 1.65, -62.6, hx + 1.65, VILLAGE_NORTH_ASPHALT + 0.55, CONC_TOP_Y, matConcPath);
    // South houses porch step sits near z = -30.5 - 7.35 = -37.85
    addPathSlab(hx - 1.65, VILLAGE_SOUTH_ASPHALT - 0.55, hx + 1.65, -37.4, CONC_TOP_Y, matConcPath);
  });

  // 2) North side-alleys & outer yard dirt paths (Main Road <-> North Backyard Loop)
  ALLEY_XS.forEach((ax) => {
    addPathSlab(ax - 1.2, NORTH_BACK_Z - 1.2, ax + 1.2, VILLAGE_NORTH_ASPHALT + 0.4, DIRT_TOP_Y, matDirt);
  });
  // Rear backyard spurs connecting each North house back door to North Backyard Loop
  HOUSE_XS.forEach((hx) => {
    addPathSlab(hx - 0.95, NORTH_BACK_Z, hx + 0.95, -73.8, DIRT_TOP_Y, matDirt);
  });
  // Continuous North Backyard Loop Path (West Cow Pasture Gate -> all 3 backyards -> North Footbridge)
  const northBridgeRx = riverCenterAtZ(NORTH_BACK_Z);
  addPathSlab(-31.2, NORTH_BACK_Z - 1.2, northBridgeRx - RIVER_HALF_WIDTH + 0.15, NORTH_BACK_Z + 1.2, DIRT_TOP_Y, matDirt);
  // Short spur into cow pasture gate
  addPathSlab(-31.2 - 1.2, -81.0, -31.2 + 1.2, NORTH_BACK_Z + 1.2, DIRT_TOP_Y, matDirt);
  // Spurs to Well #1 (-14.2, -76.5), Coop #1 (+4.2, -76.5), Well #2 (+23.2, -76.5)
  addPathSlab(-15.5, -78.2, -9.5, -75.2, DIRT_TOP_Y, matDirt);
  addPathSlab(2.4, -78.4, 9.5, -75.4, DIRT_TOP_Y, matDirt);
  addPathSlab(19.0, -78.2, 24.5, -75.2, DIRT_TOP_Y, matDirt);

  // 3) East Bank Path Loop (North Footbridge -> Duck Pond -> Riverbank -> Main Road -> Fishing Pond -> South Footbridge!)
  const southBridgeRx = riverCenterAtZ(SOUTH_BACK_Z);
  const EAST_BANK_X = 43.8;
  // North footbridge landing -> East Bank Trunk -> Duck Pond rim loop
  addPathSlab(northBridgeRx + RIVER_HALF_WIDTH - 0.15, NORTH_BACK_Z - 1.2, 46.8, NORTH_BACK_Z + 1.2, DIRT_TOP_Y, matDirt);
  // East riverbank vertical trunk connecting Duck Pond -> Main Village Road -> Fishing Pond -> South Footbridge!
  addPathSlab(EAST_BANK_X - 1.15, -86.2, EAST_BANK_X + 1.15, SOUTH_BACK_Z + 1.2, DIRT_TOP_Y, matDirt);
  // Duck Pond loop (center 51.8, -78.5, rx 4.6, rz 4.4)
  addPathSlab(EAST_BANK_X, -86.2, 58.6, -84.0, DIRT_TOP_Y, matDirt);
  addPathSlab(56.6, -86.2, 58.6, -71.2, DIRT_TOP_Y, matDirt);
  addPathSlab(EAST_BANK_X, -73.4, 58.6, -71.2, DIRT_TOP_Y, matDirt);

  // South footbridge landing -> East Bank Trunk -> Fishing Pond ("KOLAM PANCING") entrance!
  addPathSlab(southBridgeRx + RIVER_HALF_WIDTH - 0.15, SOUTH_BACK_Z - 1.2, 47.0, SOUTH_BACK_Z + 1.2, DIRT_TOP_Y, matDirt);

  // Fishing Pond ("KOLAM PANCING") center & perimeter loop (connected flush with EAST_BANK_X & South Footbridge!)
  const FISH_POND_CX = 53.0;
  const FISH_POND_CZ = -25.0;
  const FISH_POND_RX = 7.6; // 15.2m wide!
  const FISH_POND_RZ = 5.6; // 11.2m deep!
  // Southern walkway along fishing pond + west dock apron + north path behind saung + east loop
  addPathSlab(EAST_BANK_X, -18.6, 62.6, -16.4, DIRT_TOP_Y, matDirt);
  addPathSlab(60.6, -37.0, 62.6, -16.4, DIRT_TOP_Y, matDirt);
  addPathSlab(EAST_BANK_X, -37.0, 62.6, -34.9, DIRT_TOP_Y, matDirt);
  // Concrete fishing dock apron leading flush onto wooden fishing dock ramp
  addPathSlab(42.65, -26.8, 45.55, -23.2, CONC_TOP_Y, matConcPath);

  // 4) South side-alleys & outer yard dirt paths (Main Road <-> South Backyard Loop)
  ALLEY_XS.forEach((ax) => {
    addPathSlab(ax - 1.2, VILLAGE_SOUTH_ASPHALT - 0.4, ax + 1.2, SOUTH_BACK_Z + 1.2, DIRT_TOP_Y, matDirt);
  });
  // Rear spurs connecting each South house back door to South Backyard Loop
  HOUSE_XS.forEach((hx) => {
    addPathSlab(hx - 0.95, -26.1, hx + 0.95, SOUTH_BACK_Z, DIRT_TOP_Y, matDirt);
  });
  // Continuous South Backyard Loop Path (West alley -> all 3 backyards -> South Footbridge -> East bank -> Fishing Pond!)
  addPathSlab(-28.5, SOUTH_BACK_Z - 1.2, southBridgeRx - RIVER_HALF_WIDTH + 0.15, SOUTH_BACK_Z + 1.2, DIRT_TOP_Y, matDirt);
  // Spurs to Well #3 (-23.2, -23.8) & Coop #2 (+4.2, -23.8)
  addPathSlab(-24.8, -25.2, -19.0, -22.2, DIRT_TOP_Y, matDirt);
  addPathSlab(2.4, -25.2, 9.5, -22.2, DIRT_TOP_Y, matDirt);

  // --- 4 Seamless Bridges Across the 7.0m Wide River ---
  const buildRoadBridge = (cx: number, cz: number, rotY: number) => {
    const bg = new THREE.Group();
    bg.name = 'JembatanJalan';
    bg.position.set(cx, 0, cz);
    bg.rotation.y = rotY;
    root.add(bg);

    const span = RIVER_HALF_WIDTH * 2 + 2.8; // 9.8m spans securely onto both stone banks
    const roadW = opts.roadHalf * 2; // 14.0m matches wide asphalt!

    // Concrete deck flush with asphalt (top at bridgeDeckY)
    addBox(bg, span, 0.3, roadW + 1.4, matStoneDark, 0, bridgeDeckY - 0.15, 0, 0.01, false);
    // Stone bridge abutment piers anchored firmly into riverbed on both ends
    for (const sx of [-1, 1]) {
      addBox(bg, 1.2, 0.48, roadW + 2.0, matStone, sx * (RIVER_HALF_WIDTH + 0.55), 0.14, 0, 0.02);
    }
    // Concrete curb parapet bases + sturdy wooden railing posts & guardrails (clear of 14m asphalt!)
    for (const sz of [-1, 1]) {
      const rz = sz * (roadW * 0.5 + 0.52);
      addBox(bg, span + 0.4, 0.32, 0.55, matConcrete, 0, 0.22, rz, 0.02);
      for (const px of [-span * 0.46, -span * 0.15, span * 0.15, span * 0.46]) {
        addBox(bg, 0.36, 1.18, 0.36, matConcrete, px, 0.78, rz, 0.02);
      }
      addBox(bg, span + 0.2, 0.18, 0.2, matWood, 0, 1.26, rz, 0.02);
      addBox(bg, span + 0.2, 0.12, 0.15, matWoodLight, 0, 0.8, rz, 0.01);
      for (const sx of [-1, 1]) {
        addBox(bg, 0.58, 1.38, 0.58, matStone, sx * (span * 0.5), 0.69, rz, 0.03);
      }
    }
    // Center dashed yellow stripes matching 14m main road across bridge deck
    addBox(bg, 2.2, 0.012, 0.34, matFlowerYellow, -2.2, bridgeDeckY + 0.008, 0, 0, false);
    addBox(bg, 2.2, 0.012, 0.34, matFlowerYellow, 2.2, bridgeDeckY + 0.008, 0, 0, false);
  };

  buildRoadBridge(opts.villageBridgeCenter.x, opts.villageBridgeCenter.z, opts.villageBridgeAngle);
  buildRoadBridge(opts.frontBridgeCenter.x, opts.frontBridgeCenter.z, opts.frontBridgeAngle);

  const buildFootbridge = (cx: number, cz: number) => {
    const fg = new THREE.Group();
    fg.name = 'JembatanKayu';
    fg.position.set(cx, 0, cz);
    root.add(fg);
    const span = RIVER_HALF_WIDTH * 2 + 1.6; // 8.6m
    const w = 2.8;

    for (const sx of [-1, 1]) {
      addBox(fg, 0.9, 0.22, w + 0.5, matStone, sx * (RIVER_HALF_WIDTH + 0.4), 0.05, 0, 0.02);
      const ramp = addBox(fg, 0.65, 0.08, w, matPlank, sx * (span * 0.5 + 0.16), 0.072, 0, 0.01, false);
      ramp.rotation.z = sx * -0.09;
    }
    for (const sz of [-0.95, 0.95]) {
      addBox(fg, span, 0.18, 0.22, matWoodDark, 0, FOOTBRIDGE_Y - 0.12, sz, 0.01);
    }
    const planks = 18;
    for (let i = 0; i < planks; i++) {
      const px = -span * 0.47 + (i / (planks - 1)) * (span * 0.94);
      addBox(fg, 0.42, 0.08, w, i % 2 === 0 ? matPlank : matWoodLight, px, FOOTBRIDGE_Y - 0.04, 0, 0.01, false);
    }
    for (const sz of [-1, 1]) {
      const rz = sz * (w * 0.5 - 0.11);
      for (const px of [-span * 0.46, -span * 0.15, span * 0.15, span * 0.46]) {
        addBox(fg, 0.15, 1.28, 0.15, matWoodDark, px, FOOTBRIDGE_Y + 0.62, rz, 0.01);
      }
      addBox(fg, span * 0.96, 0.11, 0.13, matWood, 0, FOOTBRIDGE_Y + 1.22, rz, 0.01);
      addBox(fg, span * 0.96, 0.07, 0.09, matWoodLight, 0, FOOTBRIDGE_Y + 0.66, rz, 0.01);
    }
  };
  buildFootbridge(northBridgeRx, NORTH_BACK_Z);
  buildFootbridge(southBridgeRx, SOUTH_BACK_Z);
  const FARM_BRIDGE_Z = 28.0;
  const farmBridgeRx = riverCenterAtZ(FARM_BRIDGE_Z);
  buildFootbridge(farmBridgeRx, FARM_BRIDGE_Z);

  // --- Potted Plant Helper (inside scaled house local frame) ---
  const addPottedPlant = (p: THREE.Object3D, x: number, y: number, z: number, withFlower = false) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    addCyl(g, 0.24, 0.16, 0.34, 10, matPot, 0, 0.17, 0);
    addCyl(g, 0.26, 0.24, 0.06, 10, matPot, 0, 0.34, 0);
    addBox(g, 0.42, 0.34, 0.42, matLeaf, 0, 0.5, 0, 0.09);
    addBox(g, 0.28, 0.26, 0.28, matLeafLight, 0.06, 0.72, -0.04, 0.07);
    if (withFlower) {
      addBox(g, 0.11, 0.11, 0.11, matFlower, -0.1, 0.76, 0.1, 0.03, false);
      addBox(g, 0.1, 0.1, 0.1, matFlowerYellow, 0.14, 0.66, 0.14, 0.03, false);
    }
  };

  // --- 6 Simple Indonesian Village Houses (Scaled 1.75x — Proportional to Bayu 3.3m & Mobil 10.3m!) ---
  interface HouseSpec {
    name: string;
    x: number;
    z: number;
    rotY: number;
    wallHex: number;
    wainscotHex: number;
    roofBase: string;
    roofDark: string;
    doorHex: number;
    hasBench?: boolean;
  }
  const houses: HouseSpec[] = [
    // North Row (facing +Z towards main village road z = -50)
    {
      name: 'Rumah_N1',
      x: -19.0,
      z: NORTH_ROW_Z,
      rotY: 0,
      wallHex: 0xf1e8d6,
      wainscotHex: 0xb96c52,
      roofBase: '#b85337',
      roofDark: '#75311f',
      doorHex: 0x3b6d72,
      hasBench: true,
    },
    {
      name: 'Rumah_N2',
      x: 0.0,
      z: NORTH_ROW_Z,
      rotY: 0,
      wallHex: 0xe6ece0,
      wainscotHex: 0x6c8768,
      roofBase: '#8f4632',
      roofDark: '#59291c',
      doorHex: 0x6e472b,
    },
    {
      name: 'Rumah_N3',
      x: 19.0,
      z: NORTH_ROW_Z,
      rotY: 0,
      wallHex: 0xf3e4c3,
      wainscotHex: 0x9b826b,
      roofBase: '#a94833',
      roofDark: '#692a1d',
      doorHex: 0x563925,
      hasBench: true,
    },
    // South Row (facing -Z towards main village road z = -50)
    {
      name: 'Rumah_S1',
      x: -19.0,
      z: SOUTH_ROW_Z,
      rotY: Math.PI,
      wallHex: 0xe1e8ed,
      wainscotHex: 0x6d7f8c,
      roofBase: '#9a4332',
      roofDark: '#5e271c',
      doorHex: 0x6d472b,
    },
    {
      name: 'Rumah_S2',
      x: 0.0,
      z: SOUTH_ROW_Z,
      rotY: Math.PI,
      wallHex: 0xefe3cf,
      wainscotHex: 0x9c7252,
      roofBase: '#c25b38',
      roofDark: '#783620',
      doorHex: 0x41664c,
      hasBench: true,
    },
    {
      name: 'Rumah_S3',
      x: 19.0,
      z: SOUTH_ROW_Z,
      rotY: Math.PI,
      wallHex: 0xf2eee7,
      wainscotHex: 0xb07c64,
      roofBase: '#8a5038',
      roofDark: '#522e1f',
      doorHex: 0x5f3d26,
    },
  ];

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.6, 0);
  gableShape.lineTo(2.6, 0);
  gableShape.lineTo(0, 2.25);
  gableShape.closePath();
  const gableGeo = trackGeo(
    new THREE.ExtrudeGeometry(gableShape, { depth: 6.8, bevelEnabled: false }),
  );
  gableGeo.translate(0, 0, -3.4);
  gableGeo.rotateY(Math.PI / 2);

  const buildVillageHouse = (h: HouseSpec) => {
    const hg = new THREE.Group();
    hg.name = h.name;
    hg.position.set(h.x, 0, h.z);
    hg.rotation.y = h.rotY;
    hg.scale.setScalar(HOUSE_SCALE);
    root.add(hg);

    const matWall = trackMat(new THREE.MeshStandardMaterial({ color: h.wallHex, roughness: 0.9 }));
    const matWain = trackMat(new THREE.MeshStandardMaterial({ color: h.wainscotHex, roughness: 0.92 }));
    const matRoof = trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createRoofTileTexture(h.roofBase, h.roofDark, maxAniso)),
        roughness: 0.82,
      }),
    );
    const matDoor = trackMat(new THREE.MeshStandardMaterial({ color: h.doorHex, roughness: 0.72 }));

    addBox(hg, 7.1, 0.28, 5.5, matStone, 0, 0.14, 0, 0.02);
    addBox(hg, 6.8, 3.85, 5.2, matWall, 0, 2.2, 0, 0.02);
    addBox(hg, 6.86, 1.05, 5.26, matWain, 0, 0.8, 0, 0.015);
    const gableMesh = new THREE.Mesh(gableGeo, matWall);
    gableMesh.position.set(0, 4.12, 0);
    gableMesh.castShadow = true;
    gableMesh.receiveShadow = true;
    hg.add(gableMesh);

    const roofSlopeLen = Math.hypot(2.6 + 0.72, 2.25 + 0.35);
    const roofAngle = Math.atan2(2.25, 2.6);
    for (const sz of [-1, 1]) {
      const slope = addBox(
        hg,
        7.85,
        0.18,
        roofSlopeLen + 0.25,
        matRoof,
        0,
        5.08,
        sz * 1.56,
        0.02,
      );
      slope.rotation.x = sz * roofAngle;
    }
    addBox(hg, 7.95, 0.28, 0.34, matWoodDark, 0, 6.46, 0, 0.04);
    addBox(hg, 7.9, 0.22, 0.1, matWoodDark, 0, 3.88, 3.16, 0.01);
    addBox(hg, 7.9, 0.22, 0.1, matWoodDark, 0, 3.88, -3.16, 0.01);

    for (const sx of [-1, 1]) {
      addBox(hg, 0.08, 0.52, 0.92, matWoodDark, sx * 3.42, 4.92, 0, 0.01, false);
    }

    // Front Porch ("teras")
    addBox(hg, 6.8, 0.24, 1.55, matConcrete, 0, 0.12, 3.375, 0.02);
    addBox(hg, 2.1, 0.12, 0.42, matStone, 0, 0.06, 4.2, 0.01);
    const awning = addBox(hg, 7.2, 0.12, 1.9, matRoof, 0, 3.35, 3.5, 0.02);
    awning.rotation.x = 0.22;
    for (const px of [-3.1, -1.25, 1.25, 3.1]) {
      if (Math.abs(px) > 2.5) {
        addBox(hg, 0.24, 3.0, 0.24, matWoodDark, px, 1.72, 3.98, 0.02);
        addBox(hg, 0.34, 0.38, 0.34, matStone, px, 0.42, 3.98, 0.02);
      } else {
        addBox(hg, 0.18, 2.95, 0.18, matWood, px, 1.7, 3.98, 0.015);
      }
    }
    for (const sx of [-1, 1]) {
      addBox(hg, 1.65, 0.62, 0.16, matWain, sx * 2.18, 0.55, 3.98, 0.015);
      addBox(hg, 1.74, 0.09, 0.22, matWoodDark, sx * 2.18, 0.89, 3.98, 0.01);
    }

    // Front wooden door (world ~2.03m x 4.34m -> Bayu 3.3m fits comfortably!)
    addBox(hg, 1.38, 2.65, 0.14, matWoodDark, 0, 1.6, 2.61, 0.01);
    addBox(hg, 1.16, 2.48, 0.1, matDoor, 0, 1.54, 2.65, 0.01);
    addBox(hg, 0.08, 0.08, 0.08, matHay, 0.42, 1.48, 2.72, 0.02, false);
    addBox(hg, 1.22, 0.34, 0.08, matWoodDark, 0, 3.16, 2.62, 0.01, false);
    addBox(hg, 1.04, 0.22, 0.05, matWinGlass, 0, 3.16, 2.65, 0.0, false);

    const addWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      hg.add(wg);
      addBox(wg, 1.22, 1.36, 0.12, matWoodDark, 0, 0, 0, 0.01, false);
      addBox(wg, 0.98, 1.12, 0.08, matWinGlass, 0, 0, 0.04, 0, false);
      addBox(wg, 0.06, 1.12, 0.08, matWoodDark, 0, 0, 0.06, 0, false);
      addBox(wg, 0.98, 0.06, 0.08, matWoodDark, 0, 0, 0.06, 0, false);
      addBox(wg, 0.34, 1.26, 0.06, matDoor, -0.78, 0, 0.06, 0.008, false);
      addBox(wg, 0.34, 1.26, 0.06, matDoor, 0.78, 0, 0.06, 0.008, false);
    };
    addWindow(-2.15, 2.02, 2.62, 0);
    addWindow(2.15, 2.02, 2.62, 0);
    addWindow(-1.9, 2.05, -2.62, Math.PI);
    addWindow(1.9, 2.05, -2.62, Math.PI);
    addBox(hg, 1.1, 2.35, 0.12, matWoodDark, 0, 1.45, -2.61, 0.01);
    addBox(hg, 0.92, 2.2, 0.08, matDoor, 0, 1.42, -2.65, 0.01);
    addWindow(3.42, 2.05, 0.3, Math.PI / 2);
    addWindow(-3.42, 2.05, 0.3, -Math.PI / 2);

    addBox(hg, 0.24, 0.28, 0.24, matPorchLamp, 0, 3.36, 3.22, 0.03, false);

    addPottedPlant(hg, -1.55, 0.24, 3.45, true);
    addPottedPlant(hg, 1.55, 0.24, 3.45, h.hasBench === true);

    if (h.hasBench) {
      addBox(hg, 1.3, 0.08, 0.42, matWoodLight, -2.25, 0.64, 3.05, 0.015);
      addBox(hg, 0.1, 0.4, 0.38, matWoodDark, -2.75, 0.44, 3.05, 0.01);
      addBox(hg, 0.1, 0.4, 0.38, matWoodDark, -1.75, 0.44, 3.05, 0.01);
    }
  };
  houses.forEach(buildVillageHouse);

  // --- 3 Traditional Outdoor Water Wells ("sumur timba", scaled 1.5x) ---
  const addWaterWell = (wx: number, wz: number) => {
    const wg = new THREE.Group();
    wg.name = 'SumurTimba';
    wg.position.set(wx, MEADOW_Y, wz);
    wg.scale.setScalar(1.5);
    root.add(wg);
    addCyl(wg, 1.15, 1.22, 0.06, 16, matStone, 0, 0.03, 0, 0, 0, 0, false);
    addCyl(wg, 0.72, 0.78, 0.86, 14, matConcrete, 0, 0.46, 0);
    addCyl(wg, 0.78, 0.78, 0.1, 14, matStoneDark, 0, 0.9, 0);
    addCyl(wg, 0.58, 0.58, 0.05, 14, matWellWater, 0, 0.76, 0, 0, 0, 0, false);
    for (const sx of [-0.72, 0.72]) {
      addBox(wg, 0.14, 1.75, 0.14, matWoodDark, sx, 1.38, 0, 0.01);
    }
    const rL = addBox(wg, 1.85, 0.08, 0.85, matThatch, 0, 2.42, -0.32, 0.02);
    rL.rotation.x = -0.45;
    const rR = addBox(wg, 1.85, 0.08, 0.85, matThatch, 0, 2.42, 0.32, 0.02);
    rR.rotation.x = 0.45;
    addCyl(wg, 0.08, 0.08, 1.48, 8, matWoodLight, 0, 1.65, 0, 0, 0, Math.PI / 2);
    addCyl(wg, 0.02, 0.02, 0.62, 6, matRope, 0, 1.32, 0, 0, 0, 0, false);
    addCyl(wg, 0.18, 0.14, 0.28, 10, matWood, 0, 1.0, 0);
    addCyl(wg, 0.19, 0.15, 0.3, 10, matWoodLight, 0.86, 0.21, 0.38);
    addCyl(wg, 0.16, 0.16, 0.03, 10, matWellWater, 0.86, 0.35, 0.38, 0, 0, 0, false);
  };
  addWaterWell(-14.2, -76.5);
  addWaterWell(23.2, -76.5);
  addWaterWell(-23.2, -23.8);

  // --- Animated Chickens + 2 Chicken Coops ("kandang ayam", scaled 1.5x) ---
  const chickens: { grp: THREE.Group; phase: number; baseX: number; baseZ: number; rotBase: number }[] = [];
  const addChicken = (cx: number, cz: number, colorHex: number, isRooster: boolean, phase: number) => {
    const cg = new THREE.Group();
    cg.position.set(cx, MEADOW_Y, cz);
    const sc = isRooster ? 1.65 : 1.35;
    cg.scale.setScalar(sc);
    root.add(cg);
    const matBody = trackMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 }));
    const matComb = trackMat(new THREE.MeshStandardMaterial({ color: 0xcf3229, roughness: 0.65 }));
    const matBeak = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6a825, roughness: 0.6 }));
    addBox(cg, 0.05, 0.2, 0.05, matBeak, -0.08, 0.1, 0, 0, false);
    addBox(cg, 0.05, 0.2, 0.05, matBeak, 0.08, 0.1, 0, 0, false);
    addBox(cg, 0.34, 0.28, 0.44, matBody, 0, 0.32, 0, 0.05);
    addBox(cg, 0.06, 0.18, 0.26, matBody, -0.18, 0.32, -0.02, 0.02, false);
    addBox(cg, 0.06, 0.18, 0.26, matBody, 0.18, 0.32, -0.02, 0.02, false);
    addBox(cg, 0.16, 0.24, 0.16, isRooster ? matDark : matBody, 0, 0.44, -0.26, 0.03, false);
    addBox(cg, 0.2, 0.22, 0.2, matBody, 0, 0.54, 0.18, 0.04);
    addBox(cg, 0.06, isRooster ? 0.12 : 0.07, 0.14, matComb, 0, 0.67, 0.18, 0.015, false);
    addBox(cg, 0.08, 0.06, 0.1, matBeak, 0, 0.52, 0.31, 0.01, false);
    chickens.push({ grp: cg, phase, baseX: cx, baseZ: cz, rotBase: phase * 1.4 });
  };

  const addChickenCoop = (cx: number, cz: number, rotY: number) => {
    const kg = new THREE.Group();
    kg.name = 'KandangAyam';
    kg.position.set(cx, MEADOW_Y, cz);
    kg.rotation.y = rotY;
    kg.scale.setScalar(1.55);
    root.add(kg);
    for (const sx of [-0.82, 0.82]) {
      for (const sz of [-0.62, 0.62]) {
        addBox(kg, 0.12, 1.32, 0.12, matWoodDark, sx, 0.66, sz, 0.01);
      }
    }
    addBox(kg, 1.8, 0.1, 1.4, matWoodLight, 0, 0.38, 0, 0.01);
    addBox(kg, 1.72, 0.86, 0.08, matBamboo, 0, 0.84, -0.62, 0.01);
    addBox(kg, 0.08, 0.86, 1.26, matBamboo, -0.82, 0.84, 0, 0.01);
    addBox(kg, 0.08, 0.86, 1.26, matBamboo, 0.82, 0.84, 0, 0.01);
    for (let sx = -0.66; sx <= 0.66; sx += 0.22) {
      if (Math.abs(sx) < 0.2) continue;
      addBox(kg, 0.06, 0.84, 0.06, matBamboo, sx, 0.84, 0.62, 0, false);
    }
    const rf = addBox(kg, 2.08, 0.12, 1.76, matThatch, 0, 1.42, 0, 0.02);
    rf.rotation.x = 0.22;
    const ramp = addBox(kg, 0.42, 0.05, 0.78, matWoodLight, 0, 0.2, 0.92, 0.01);
    ramp.rotation.x = 0.46;
    addBox(kg, 0.52, 0.12, 0.32, matWood, 1.25, 0.06, 0.55, 0.01);
    addBox(kg, 0.42, 0.08, 0.22, matHay, 1.25, 0.11, 0.55, 0.01, false);
  };
  addChickenCoop(4.2, -76.5, -0.3);
  addChicken(2.4, -75.0, 0xf2eee4, true, 0.4);
  addChicken(5.4, -74.6, 0xc97b42, false, 1.9);
  addChicken(6.4, -76.3, 0xe8d9be, false, 3.2);
  addChicken(3.0, -78.2, 0x8f5634, false, 4.7);

  addChickenCoop(4.2, -23.8, Math.PI + 0.25);
  addChicken(2.4, -25.2, 0xf5f2eb, false, 0.9);
  addChicken(5.6, -24.8, 0xb86635, true, 2.4);
  addChicken(3.6, -22.6, 0xd8c39c, false, 4.1);

  // --- Fenced Cow Pasture & Grazing Cattle (West side yard behind N1, scaled up!) ---
  const PX0 = -47.5;
  const PX1 = -31.2;
  const PZ0 = -89.0;
  const PZ1 = -72.0;
  const addFenceSeg = (x0: number, z0: number, x1: number, z1: number, yBase: number, height = 1.65) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const angle = Math.atan2(x1 - x0, z1 - z0);
    const fg = new THREE.Group();
    fg.position.set((x0 + x1) * 0.5, yBase, (z0 + z1) * 0.5);
    fg.rotation.y = angle;
    root.add(fg);
    const posts = Math.max(2, Math.round(len / 3.0) + 1);
    for (let i = 0; i < posts; i++) {
      const pz = -len * 0.5 + (i / (posts - 1)) * len;
      addBox(fg, 0.22, height, 0.22, matWoodDark, 0, height * 0.5, pz, 0.02);
    }
    addBox(fg, 0.12, 0.16, len, matWoodLight, 0, height * 0.8, 0, 0.01);
    addBox(fg, 0.12, 0.16, len, matWoodLight, 0, height * 0.42, 0, 0.01);
  };
  addFenceSeg(PX0, PZ0, PX1, PZ0, MEADOW_Y, 1.8);
  addFenceSeg(PX0, PZ1, PX1, PZ1, MEADOW_Y, 1.8);
  addFenceSeg(PX0, PZ0, PX0, PZ1, MEADOW_Y, 1.8);
  addFenceSeg(PX1, PZ0, PX1, -81.8, MEADOW_Y, 1.8);
  addFenceSeg(PX1, -77.2, PX1, PZ1, MEADOW_Y, 1.8);
  const gatePanel = addBox(root, 2.2, 1.35, 0.14, matWood, PX1 - 1.0, MEADOW_Y + 0.82, -81.5, 0.02);
  gatePanel.rotation.y = 0.55;

  // Water trough, hay pile & shade shed inside pasture
  addBox(root, 2.8, 0.72, 1.2, matWoodDark, -43.8, MEADOW_Y + 0.36, -74.6, 0.04);
  addBox(root, 2.45, 0.1, 0.86, matWellWater, -43.8, MEADOW_Y + 0.71, -74.6, 0.01, false);
  addBox(root, 2.8, 1.3, 2.2, matHay, -43.8, MEADOW_Y + 0.65, -85.8, 0.32);
  addBox(root, 1.8, 0.85, 1.5, matHay, -43.6, MEADOW_Y + 1.45, -85.8, 0.24);
  for (const sx of [-46.2, -41.0]) {
    for (const sz of [-87.8, -83.2]) {
      addBox(root, 0.26, 3.6, 0.26, matWoodDark, sx, MEADOW_Y + 1.8, sz, 0.015);
    }
  }
  const shedRoof = addBox(root, 6.0, 0.22, 5.2, matThatch, -43.6, MEADOW_Y + 3.7, -85.5, 0.03);
  shedRoof.rotation.x = 0.16;

  // 3 Animated Grazing Cows (scaled 1.55x proportional to 3.3m characters & big houses!)
  const cows: { headPivot: THREE.Group; tailPivot: THREE.Group; phase: number }[] = [];
  const addCow = (
    cx: number,
    cz: number,
    rotY: number,
    coatHex: number,
    spotted: boolean,
    scale: number,
    phase: number,
  ) => {
    const cg = new THREE.Group();
    cg.name = 'Sapi';
    cg.position.set(cx, MEADOW_Y, cz);
    cg.rotation.y = rotY;
    cg.scale.setScalar(scale);
    root.add(cg);

    const matCoat = trackMat(new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.92 }));
    const matMuzzle = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3b8a8, roughness: 0.85 }));
    const matHoof = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c2420, roughness: 0.88 }));

    for (const lx of [-0.36, 0.36]) {
      for (const lz of [-0.62, 0.62]) {
        addBox(cg, 0.24, 0.92, 0.26, matCoat, lx, 0.46, lz, 0.03);
        addBox(cg, 0.25, 0.14, 0.28, matHoof, lx, 0.07, lz, 0.02);
      }
    }
    addBox(cg, 1.05, 0.98, 1.92, matCoat, 0, 1.24, 0, 0.12);
    if (spotted) {
      addBox(cg, 1.09, 0.56, 0.72, matDark, 0, 1.38, 0.22, 0.06, false);
      addBox(cg, 1.08, 0.44, 0.55, matDark, 0, 1.18, -0.58, 0.05, false);
    }
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.44, 0.9);
    cg.add(headPivot);
    addBox(headPivot, 0.62, 0.58, 0.66, matCoat, 0, 0.12, 0.3, 0.08);
    addBox(headPivot, 0.54, 0.34, 0.32, matMuzzle, 0, -0.02, 0.64, 0.06);
    addBox(headPivot, 0.24, 0.14, 0.1, matCoat, -0.4, 0.28, 0.24, 0.02);
    addBox(headPivot, 0.24, 0.14, 0.1, matCoat, 0.4, 0.28, 0.24, 0.02);
    addBox(headPivot, 0.08, 0.2, 0.08, matHay, -0.22, 0.48, 0.2, 0.02);
    addBox(headPivot, 0.08, 0.2, 0.08, matHay, 0.22, 0.48, 0.2, 0.02);
    addBox(headPivot, 0.08, 0.08, 0.06, matDark, -0.26, 0.22, 0.54, 0.01, false);
    addBox(headPivot, 0.08, 0.08, 0.06, matDark, 0.26, 0.22, 0.54, 0.01, false);
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.54, -0.96);
    cg.add(tailPivot);
    addBox(tailPivot, 0.09, 0.68, 0.09, matCoat, 0, -0.34, -0.04, 0.02);
    addBox(tailPivot, 0.15, 0.22, 0.15, matDark, 0, -0.68, -0.04, 0.03);
    cows.push({ headPivot, tailPivot, phase });
  };
  addCow(-36.2, -75.8, 1.9, 0xf2efe6, true, 1.55, 0.0);
  addCow(-40.8, -80.4, 0.65, 0x9b643b, false, 1.48, 2.1);
  addCow(-35.2, -84.8, -1.2, 0xf2efe6, true, 1.05, 4.0);

  // --- Natural Duck / Koi Pond (East bank right across North Footbridge!) ---
  const POND_CX = 51.8;
  const POND_CZ = -78.5;
  const POND_RX = 4.6;
  const POND_RZ = 4.4;
  const pondShape = new THREE.Shape();
  pondShape.absellipse(0, 0, POND_RX, POND_RZ, 0, Math.PI * 2, false, 0);
  const pondMesh = new THREE.Mesh(trackGeo(new THREE.ShapeGeometry(pondShape, 28)), matWater);
  pondMesh.rotation.x = -Math.PI / 2;
  pondMesh.position.set(POND_CX, MEADOW_Y + 0.016, POND_CZ);
  pondMesh.receiveShadow = true;
  root.add(pondMesh);

  const pondBedMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(POND_RX, 28)), matRiverBed);
  pondBedMesh.rotation.x = -Math.PI / 2;
  pondBedMesh.scale.set(1, POND_RZ / POND_RX, 1);
  pondBedMesh.position.set(POND_CX, MEADOW_Y + 0.005, POND_CZ);
  root.add(pondBedMesh);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = POND_CX + Math.cos(a) * (POND_RX + 0.15);
    const rz = POND_CZ + Math.sin(a) * (POND_RZ + 0.15);
    const st = addBox(
      root,
      1.15 + (i % 3) * 0.24,
      0.34 + (i % 2) * 0.14,
      0.92,
      i % 2 === 0 ? matStone : matStoneDark,
      rx,
      MEADOW_Y + 0.16,
      rz,
      0.1,
    );
    st.rotation.y = -a;
    if (i % 4 === 0) {
      for (let r = -1; r <= 1; r++) {
        addCyl(root, 0.035, 0.055, 1.55 + Math.abs(r) * 0.25, 6, matLeaf, rx + r * 0.22, MEADOW_Y + 0.78, rz + r * 0.14, r * 0.08, 0, 0.05 * r);
      }
    }
  }
  const lilyCoords: [number, number, number][] = [
    [-2.0, -1.6, 0.68],
    [2.3, 1.4, 0.6],
    [-1.2, 2.4, 0.52],
  ];
  lilyCoords.forEach(([lx, lz, lr]) => {
    addCyl(root, lr, lr, 0.03, 10, matLeafLight, POND_CX + lx, MEADOW_Y + 0.028, POND_CZ + lz, 0, 0, 0, false);
  });

  const fishList: { grp: THREE.Group; cx: number; cz: number; rx: number; rz: number; speed: number; phase: number }[] = [];
  const matKoi = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6642b, roughness: 0.4 }));
  const matFishRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xd94336, roughness: 0.4 }));
  const matFishSilver = trackMat(new THREE.MeshStandardMaterial({ color: 0x9fb8c7, roughness: 0.35, metalness: 0.2 }));

  const addFish = (cx: number, cz: number, rx: number, rz: number, speed: number, phase: number, mat: THREE.Material, sc: number) => {
    const fg = new THREE.Group();
    fg.scale.setScalar(sc);
    root.add(fg);
    addBox(fg, 0.16, 0.08, 0.44, mat, 0, MEADOW_Y + 0.014, 0, 0.025, false);
    addBox(fg, 0.045, 0.1, 0.18, matWhite, 0, MEADOW_Y + 0.014, -0.27, 0.01, false);
    fishList.push({ grp: fg, cx, cz, rx, rz, speed, phase });
  };
  for (let i = 0; i < 3; i++) {
    addFish(POND_CX, POND_CZ, 1.6 + i * 0.8, 1.5 + i * 0.75, 0.45 + i * 0.14, i * 2.1, i === 1 ? matFlowerYellow : matKoi, 1.35);
  }

  // 4 Ducks on Duck Pond
  const swimDucks: { grp: THREE.Group; radius: number; speed: number; phase: number }[] = [];
  const bankDucks: { grp: THREE.Group; phase: number }[] = [];
  const buildDuck = (isMallard: boolean) => {
    const dg = new THREE.Group();
    dg.scale.setScalar(1.38);
    const matBody = isMallard ? matStoneDark : matWhite;
    const matHead = isMallard ? matLeaf : matWhite;
    const matBill = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8a52a, roughness: 0.55 }));
    addBox(dg, 0.32, 0.22, 0.52, matBody, 0, 0.12, 0, 0.06);
    addBox(dg, 0.2, 0.24, 0.22, matHead, 0, 0.32, 0.2, 0.05);
    addBox(dg, 0.14, 0.06, 0.16, matBill, 0, 0.28, 0.34, 0.015, false);
    addBox(dg, 0.18, 0.12, 0.14, matBody, 0, 0.22, -0.26, 0.02, false);
    root.add(dg);
    return dg;
  };
  const dSwim1 = buildDuck(true);
  swimDucks.push({ grp: dSwim1, radius: 2.35, speed: 0.34, phase: 0.4 });
  const dSwim2 = buildDuck(false);
  swimDucks.push({ grp: dSwim2, radius: 1.45, speed: -0.4, phase: 3.1 });
  const dBank1 = buildDuck(false);
  dBank1.position.set(47.2, MEADOW_Y, -74.6);
  dBank1.rotation.y = 0.7;
  bankDucks.push({ grp: dBank1, phase: 1.0 });
  const dBank2 = buildDuck(true);
  dBank2.position.set(48.8, MEADOW_Y, -73.8);
  dBank2.rotation.y = -0.35;
  bankDucks.push({ grp: dBank2, phase: 2.7 });

  // =========================================================================
  // TOKO KELONTONG CEK DAN — Near Bridge & Duck Pond (45.5, -72.0)
  // =========================================================================
  const kedaiGroup = new THREE.Group();
  kedaiGroup.name = 'TokoCekDan';
  kedaiGroup.position.set(45.5, MEADOW_Y, -72.0);
  kedaiGroup.rotation.y = -Math.PI / 2;
  root.add(kedaiGroup);

  const matStoreWall = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.88 }));
  const matStoreWain = trackMat(new THREE.MeshStandardMaterial({ color: 0x245248, roughness: 0.82 }));
  const matStoreFloor = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8dadc, roughness: 0.9 }));
  const matStoreWood = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.75 }));
  const matStoreRoof = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createRoofTileTexture('#b85337', '#75311f', maxAniso)),
      roughness: 0.82,
    }),
  );
  const matAwningTex = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createStripedAwningTexture('#c53929', '#f5efe6', maxAniso)),
      roughness: 0.72,
    }),
  );
  const matStoreSign = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createStoreSignTexture('TOKO KELONTONG CEK DAN', 'LENGKAP & MURAH', maxAniso)),
      roughness: 0.72,
    }),
  );

  addBox(kedaiGroup, 5.8, 0.28, 4.4, matStoreFloor, 0, 0.14, 0, 0.02);
  addBox(kedaiGroup, 5.4, 3.4, 3.8, matStoreWall, 0, 1.85, -0.2, 0.02);
  addBox(kedaiGroup, 5.46, 1.0, 3.86, matStoreWain, 0, 0.65, -0.2, 0.015);
  const kRoofF = addBox(kedaiGroup, 6.0, 0.18, 2.5, matStoreRoof, 0, 3.82, 0.75, 0.02);
  kRoofF.rotation.x = 0.38;
  const kRoofB = addBox(kedaiGroup, 6.0, 0.18, 2.5, matStoreRoof, 0, 3.82, -1.15, 0.02);
  kRoofB.rotation.x = -0.38;
  const kAwning = addBox(kedaiGroup, 5.6, 0.12, 1.8, matAwningTex, 0, 2.95, 2.1, 0.02);
  kAwning.rotation.x = 0.28;
  addBox(kedaiGroup, 4.2, 0.92, 0.14, matStoreSign, 0, 3.52, 2.05, 0.02);
  addBox(kedaiGroup, 4.4, 0.1, 0.32, matThatch, 0, 4.02, 2.02, 0.02);
  addBox(kedaiGroup, 0.28, 0.32, 0.28, matPorchLamp, 0, 2.75, 1.95, 0.04, false);

  // Counter & goods
  addBox(kedaiGroup, 3.8, 0.95, 0.85, matStoreWood, 0, 0.62, 1.65, 0.02);
  addBox(kedaiGroup, 3.6, 0.55, 0.72, matWinGlass, 0, 1.25, 1.65, 0.01, false);
  for (const jx of [-1.2, -0.4, 0.4, 1.2]) {
    addCyl(kedaiGroup, 0.22, 0.22, 0.45, 12, matWinGlass, jx, 1.78, 1.65, 0, 0, 0, false);
    addCyl(kedaiGroup, 0.23, 0.23, 0.08, 12, matFloatRed, jx, 2.02, 1.65, 0, 0, 0, false);
  }
  addBox(kedaiGroup, 0.95, 0.65, 0.85, matHay, -1.9, 0.45, 1.65, 0.12);
  addBox(kedaiGroup, 0.82, 0.55, 0.75, matHay, -1.9, 0.32, 0.75, 0.1);
  addBox(kedaiGroup, 0.76, 0.42, 0.54, matBucketBlue, 1.85, 0.38, 1.75, 0.02);
  addBox(kedaiGroup, 0.76, 0.42, 0.54, matBucketGreen, 1.85, 0.38, 1.15, 0.02);
  addCyl(kedaiGroup, 0.34, 0.38, 0.85, 12, matWater, 1.85, 0.62, 0.4, 0, 0, 0, false);

  // Character: Cek Dan
  const cekGroup = new THREE.Group();
  cekGroup.name = 'CekDan';
  cekGroup.position.set(0, 0, 0.75);
  kedaiGroup.add(cekGroup);
  const matCekSkin = trackMat(new THREE.MeshStandardMaterial({ color: 0xdba37e, roughness: 0.75 }));
  const matCekShirt = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7282, roughness: 0.85 }));
  const matCekPants = trackMat(new THREE.MeshStandardMaterial({ color: 0x24394a, roughness: 0.88 }));
  const matCekPeci = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.9 }));
  addBox(cekGroup, 0.65, 0.42, 0.38, matCekPants, 0, 0.75, 0, 0.03);
  addBox(cekGroup, 0.74, 0.78, 0.44, matCekShirt, 0, 1.35, 0, 0.04);
  addBox(cekGroup, 0.22, 0.35, 0.14, matWhite, 0.34, 1.62, 0.02, 0.03);
  const cHead = new THREE.Group();
  cHead.position.set(0, 1.95, 0);
  cekGroup.add(cHead);
  addBox(cHead, 0.72, 0.72, 0.72, matCekSkin, 0, 0.36, 0, 0.08);
  addBox(cHead, 0.78, 0.28, 0.78, matCekPeci, 0, 0.78, 0, 0.04);

  // Connecting path from north bridge path to Kedai Cek Dan
  addPathSlab(40.2, -76.5, 43.5, -72.0, DIRT_TOP_Y, matDirt);

  // =========================================================================
  // NEW: DEDICATED FISHING POND ("KOLAM PANCING") — SE Meadow!
  // Includes: 15.2m x 11.2m clear pond, mossy stone rim, wooden jetty dock,
  // thatched saung/fishing gazebo, benches, bait crate, fish buckets,
  // 3 fishing rods with taut lines & bobbing floats, ripple rings, 7 fish,
  // lily pads, reeds, warm hanging lantern, and "KOLAM PANCING" signboard!
  // =========================================================================
  const fpGroup = new THREE.Group();
  fpGroup.name = 'KolamPancing';
  root.add(fpGroup);

  const fpShape = new THREE.Shape();
  fpShape.absellipse(0, 0, FISH_POND_RX, FISH_POND_RZ, 0, Math.PI * 2, false, 0);
  const fpWater = new THREE.Mesh(trackGeo(new THREE.ShapeGeometry(fpShape, 36)), matPondWater);
  fpWater.rotation.x = -Math.PI / 2;
  fpWater.position.set(FISH_POND_CX, MEADOW_Y + 0.022, FISH_POND_CZ);
  fpWater.receiveShadow = true;
  fpGroup.add(fpWater);

  const fpBed = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(FISH_POND_RX + 0.1, 36)), matRiverBed);
  fpBed.rotation.x = -Math.PI / 2;
  fpBed.scale.set(1, FISH_POND_RZ / FISH_POND_RX, 1);
  fpBed.position.set(FISH_POND_CX, MEADOW_Y + 0.005, FISH_POND_CZ);
  fpGroup.add(fpBed);

  // Stone rim boulders & reeds (skipping west dock landing!)
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    const wx = FISH_POND_CX + Math.cos(a) * (FISH_POND_RX + 0.15);
    const wz = FISH_POND_CZ + Math.sin(a) * (FISH_POND_RZ + 0.15);
    // Leave clean opening on West bank for the wooden fishing jetty (a ~ PI)
    if (wx < FISH_POND_CX - FISH_POND_RX + 0.8 && Math.abs(wz - FISH_POND_CZ) < 2.2) continue;
    const st = addBox(
      fpGroup,
      1.35 + (i % 3) * 0.28,
      0.42 + (i % 2) * 0.18,
      1.05,
      i % 2 === 0 ? matStone : matStoneDark,
      wx,
      MEADOW_Y + 0.2,
      wz,
      0.12,
    );
    st.rotation.y = -a;
    if (i % 5 === 0) {
      for (let r = -1; r <= 1; r++) {
        addCyl(fpGroup, 0.04, 0.06, 1.7 + Math.abs(r) * 0.3, 6, matLeaf, wx + r * 0.26, MEADOW_Y + 0.85, wz + r * 0.15, r * 0.07, 0, 0.06 * r);
      }
    }
  }

  // Lily pads + pink/white lotus accent
  const fpLilies: [number, number, number][] = [
    [-2.8, -3.2, 0.72],
    [3.8, -2.5, 0.65],
    [4.4, 2.2, 0.78],
    [-1.4, 3.6, 0.62],
    [1.8, -3.6, 0.56],
  ];
  fpLilies.forEach(([lx, lz, lr], i) => {
    addCyl(fpGroup, lr, lr, 0.032, 12, matLeafLight, FISH_POND_CX + lx, MEADOW_Y + 0.032, FISH_POND_CZ + lz, 0, 0, 0, false);
    if (i % 2 === 0) {
      addBox(fpGroup, 0.28, 0.18, 0.28, i === 0 ? matFlower : matWhite, FISH_POND_CX + lx, MEADOW_Y + 0.12, FISH_POND_CZ + lz, 0.06, false);
    }
  });

  // 7 Swimming fish (koi, goldfish, silver tilapia) visibly gliding under water!
  addFish(FISH_POND_CX, FISH_POND_CZ, 2.6, 2.0, 0.42, 0.2, matKoi, 1.65);
  addFish(FISH_POND_CX, FISH_POND_CZ, 4.1, 3.1, -0.34, 1.4, matFlowerYellow, 1.85);
  addFish(FISH_POND_CX, FISH_POND_CZ, 5.4, 3.8, 0.28, 2.6, matFishRed, 1.5);
  addFish(FISH_POND_CX, FISH_POND_CZ, 3.3, 2.6, -0.5, 3.7, matFishSilver, 1.75);
  addFish(FISH_POND_CX, FISH_POND_CZ, 4.8, 3.5, 0.36, 4.5, matKoi, 1.45);
  addFish(FISH_POND_CX, FISH_POND_CZ, 1.9, 1.5, -0.44, 5.2, matFishSilver, 1.6);
  addFish(FISH_POND_CX, FISH_POND_CZ, 6.0, 4.1, 0.24, 0.9, matFlowerYellow, 1.7);

  // Wooden Fishing Dock / Jetty jutting out from west concrete apron onto the pond!
  const DOCK_Y = MEADOW_Y + 0.46;
  const dockGroup = new THREE.Group();
  dockGroup.position.set(FISH_POND_CX - FISH_POND_RX + 0.1, 0, FISH_POND_CZ);
  fpGroup.add(dockGroup);
  // Concrete-timber entry ramp joining CONC_TOP_Y (0.074) flush to DOCK_Y (0.50)
  const dockRamp = addBox(dockGroup, 1.4, 0.14, 3.4, matPlank, -0.65, (CONC_TOP_Y + DOCK_Y) * 0.5 - 0.04, 0, 0.02);
  dockRamp.rotation.z = 0.28;
  // Support pilings planted firmly into pond bed
  for (const px of [0.3, 2.6, 5.0]) {
    for (const pz of [-1.45, 1.45]) {
      addCyl(dockGroup, 0.16, 0.19, DOCK_Y + 0.12, 10, matWoodDark, px, (DOCK_Y + 0.12) * 0.5 - 0.06, pz);
    }
  }
  // Stringer beams & plank deck (5.4m long x 3.4m wide)
  for (const pz of [-1.35, 1.35]) {
    addBox(dockGroup, 5.4, 0.18, 0.22, matWoodDark, 2.65, DOCK_Y - 0.12, pz, 0.01);
  }
  for (let i = 0; i < 12; i++) {
    addBox(dockGroup, 0.4, 0.09, 3.5, i % 2 === 0 ? matPlank : matWoodLight, 0.2 + i * 0.45, DOCK_Y, 0, 0.01, false);
  }
  // Left & right partial side posts + hanging lantern at jetty tip
  for (const pz of [-1.55, 1.55]) {
    addBox(dockGroup, 0.16, 1.15, 0.16, matWoodDark, 0.3, DOCK_Y + 0.56, pz, 0.01);
    addBox(dockGroup, 0.16, 1.15, 0.16, matWoodDark, 2.6, DOCK_Y + 0.56, pz, 0.01);
    addBox(dockGroup, 2.4, 0.1, 0.12, matWood, 1.45, DOCK_Y + 1.08, pz, 0.01);
    // Corner lamp post at tip
    addBox(dockGroup, 0.16, 1.95, 0.16, matWoodDark, 5.0, DOCK_Y + 0.96, pz, 0.01);
    addBox(dockGroup, 0.32, 0.36, 0.32, matPorchLamp, 5.0, DOCK_Y + 1.85, pz, 0.04, false);
  }
  // Cozy wooden angler bench on the dock
  addBox(dockGroup, 0.72, 0.1, 2.2, matWoodLight, 1.5, DOCK_Y + 0.52, -0.1, 0.015);
  addBox(dockGroup, 0.56, 0.48, 0.16, matWoodDark, 1.5, DOCK_Y + 0.25, -0.95, 0.01);
  addBox(dockGroup, 0.56, 0.48, 0.16, matWoodDark, 1.5, DOCK_Y + 0.25, 0.75, 0.01);
  // Blue & green fish buckets + bait crate sitting flush on jetty deck
  addCyl(dockGroup, 0.26, 0.2, 0.44, 12, matBucketBlue, 3.8, DOCK_Y + 0.24, -1.0);
  addCyl(dockGroup, 0.22, 0.22, 0.04, 12, matWellWater, 3.8, DOCK_Y + 0.43, -1.0, 0, 0, 0, false);
  addCyl(dockGroup, 0.24, 0.19, 0.4, 12, matBucketGreen, 4.3, DOCK_Y + 0.22, 1.05);
  addBox(dockGroup, 0.76, 0.42, 0.54, matWood, 3.4, DOCK_Y + 0.23, 1.05, 0.02);

  // Thatched Fishing Gazebo / Saung ("Saung Pancing") on North Rim overlooking the pond!
  const saungGroup = new THREE.Group();
  saungGroup.position.set(FISH_POND_CX + 0.4, MEADOW_Y, FISH_POND_CZ - FISH_POND_RZ - 2.35);
  fpGroup.add(saungGroup);
  // Raised wooden platform deck + step flush to north rim path
  addBox(saungGroup, 6.2, 0.56, 3.8, matPlank, 0, 0.28, 0, 0.03);
  addBox(saungGroup, 2.2, 0.24, 0.65, matStone, 0, 0.12, -2.1, 0.02);
  // 4 sturdy bamboo/timber corner posts + pitched thatched roof
  for (const sx of [-2.75, 2.75]) {
    for (const sz of [-1.55, 1.55]) {
      addCyl(saungGroup, 0.13, 0.15, 3.45, 10, matWoodDark, sx, 2.25, sz);
    }
  }
  const sRoofF = addBox(saungGroup, 7.2, 0.2, 2.9, matThatch, 0, 4.35, 1.12, 0.03);
  sRoofF.rotation.x = 0.42;
  const sRoofB = addBox(saungGroup, 7.2, 0.2, 2.9, matThatch, 0, 4.35, -1.12, 0.03);
  sRoofB.rotation.x = -0.42;
  addBox(saungGroup, 7.3, 0.24, 0.34, matBamboo, 0, 4.96, 0, 0.04);
  // Warm saung hanging lamp
  addBox(saungGroup, 0.34, 0.38, 0.34, matPorchLamp, 0, 3.88, 0.2, 0.04, false);
  // Low tea table & angler seating benches inside saung
  addBox(saungGroup, 2.4, 0.12, 1.15, matBamboo, 0, 1.1, 0.2, 0.02);
  for (const lx of [-1.0, 1.0]) {
    addBox(saungGroup, 0.12, 0.56, 0.9, matWoodDark, lx, 0.82, 0.2, 0.01);
  }
  addBox(saungGroup, 2.6, 0.12, 0.65, matWoodLight, -1.45, 0.95, 1.35, 0.015);
  addBox(saungGroup, 2.6, 0.12, 0.65, matWoodLight, 1.45, 0.95, 1.35, 0.015);

  // "KOLAM PANCING" Wooden Signboard at the pond entrance beside the east riverbank path!
  const fpSign = new THREE.Group();
  fpSign.position.set(46.8, MEADOW_Y, -29.8);
  fpSign.rotation.y = 0.55;
  fpGroup.add(fpSign);
  addBox(fpSign, 0.22, 3.1, 0.22, matWoodDark, -1.45, 1.55, 0, 0.02);
  addBox(fpSign, 0.22, 3.1, 0.22, matWoodDark, 1.45, 1.55, 0, 0.02);
  const matFpSign = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSignTexture('KOLAM PANCING', maxAniso, '#eef4f1', '#1f4e56')),
      roughness: 0.72,
    }),
  );
  addBox(fpSign, 3.45, 0.88, 0.14, matFpSign, 0, 2.52, 0.12, 0.02);
  addBox(fpSign, 3.7, 0.12, 0.5, matThatch, 0, 3.06, 0.06, 0.02);

  // 3 Fishing Rods with taut fishing lines, bobbing red/white floats & expanding water ripples!
  const bobbers: { grp: THREE.Group; line: THREE.Line; ripple: THREE.Mesh; baseX: number; baseZ: number; phase: number; rodTop: THREE.Vector3 }[] = [];
  const addFishingRod = (
    basePos: THREE.Vector3,
    yaw: number,
    floatWorldX: number,
    floatWorldZ: number,
    phase: number,
  ) => {
    const rg = new THREE.Group();
    rg.position.copy(basePos);
    rg.rotation.y = yaw;
    fpGroup.add(rg);
    // Bamboo rod holder stake + angled flexible pole
    addCyl(rg, 0.07, 0.09, 0.56, 8, matWoodDark, 0, 0.28, 0);
    const poleLen = 4.6;
    const pitch = 0.92; // angled gracefully over water
    const pole = addCyl(rg, 0.022, 0.055, poleLen, 8, matBamboo, 0, 0.45 + Math.cos(pitch) * poleLen * 0.5, Math.sin(pitch) * poleLen * 0.5, pitch, 0, 0);
    pole.castShadow = false;
    // Small reel near grip
    addCyl(rg, 0.08, 0.08, 0.12, 10, matSteel, 0, 0.65, 0.35, 0, 0, Math.PI / 2, false);

    rg.updateMatrixWorld(true);
    const rodTop = new THREE.Vector3(0, 0.45 + Math.cos(pitch) * poleLen, Math.sin(pitch) * poleLen).applyMatrix4(rg.matrixWorld);

    // Bobber group (red top, white bottom) sitting on water surface
    const bg = new THREE.Group();
    bg.position.set(floatWorldX, MEADOW_Y + 0.04, floatWorldZ);
    fpGroup.add(bg);
    addCyl(bg, 0.085, 0.085, 0.1, 10, matWhite, 0, 0.02, 0, 0, 0, 0, false);
    addCyl(bg, 0.085, 0.065, 0.11, 10, matFloatRed, 0, 0.11, 0, 0, 0, 0, false);
    addCyl(bg, 0.015, 0.015, 0.18, 6, matFloatRed, 0, 0.22, 0, 0, 0, 0, false);

    // Fishing line connecting rod tip -> bobber top
    const lineGeo = trackGeo(new THREE.BufferGeometry().setFromPoints([rodTop, new THREE.Vector3(floatWorldX, MEADOW_Y + 0.26, floatWorldZ)]));
    const line = new THREE.Line(lineGeo, matLine);
    fpGroup.add(line);

    // Water ripple ring pulsing gently around float
    const ripple = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.18, 0.25, 20)), matRipple);
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(floatWorldX, MEADOW_Y + 0.036, floatWorldZ);
    fpGroup.add(ripple);

    bobbers.push({ grp: bg, line, ripple, baseX: floatWorldX, baseZ: floatWorldZ, phase, rodTop });
  };

  // Rod 1 & 2 on the wooden fishing dock tip; Rod 3 on the south bank facing north into pond
  addFishingRod(new THREE.Vector3(FISH_POND_CX - FISH_POND_RX + 5.05, DOCK_Y, FISH_POND_CZ - 0.55), Math.PI * 0.5 + 0.18, FISH_POND_CX + 2.1, FISH_POND_CZ - 1.2, 0.0);
  addFishingRod(new THREE.Vector3(FISH_POND_CX - FISH_POND_RX + 5.05, DOCK_Y, FISH_POND_CZ + 0.72), Math.PI * 0.5 - 0.28, FISH_POND_CX + 1.8, FISH_POND_CZ + 2.1, 2.1);
  addFishingRod(new THREE.Vector3(FISH_POND_CX + 0.6, MEADOW_Y, FISH_POND_CZ + FISH_POND_RZ + 0.45), Math.PI - 0.12, FISH_POND_CX + 0.1, FISH_POND_CZ + 1.8, 4.3);

  // =========================================================================
  // NEW: VILLAGE FOOTBALL FIELD ("LAPANGAN BOLA") — South Meadow (0, 34)!
  // Includes: 41m x 26.4m striped turf, crisp pitch lines, 2 netted goals,
  // behind-goal ball-stop nets, 4 corner flags, 2 shaded team benches,
  // 4 corner floodlights, "LAPANGAN BOLA" signboard, animated soccer ball,
  // and concrete walkway directly connected to the front road outer curb!
  // =========================================================================
  const fbGroup = new THREE.Group();
  fbGroup.name = 'LapanganBola';
  root.add(fbGroup);

  const PITCH_CX = 0.0;
  const PITCH_CZ = 34.0;
  const TURF_W = 41.0;
  const TURF_D = 26.4;
  const PITCH_Y = MEADOW_Y + 0.018;

  // Connecting concrete footpath from front straight outer asphalt edge (z = 6.95) -> football apron (z = 19.4..21.2)
  addPathSlab(-2.0, 6.95, 2.0, 19.6, CONC_TOP_Y, matConcPath);
  addPathSlab(-4.2, 19.4, 4.2, 21.1, CONC_TOP_Y, matConcPath);

  // Striped football pitch surface flush above meadow
  const matPitch = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPitchTexture(maxAniso)),
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const pitchMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(TURF_W, TURF_D)), matPitch);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.set(PITCH_CX, PITCH_Y, PITCH_CZ);
  pitchMesh.receiveShadow = true;
  fbGroup.add(pitchMesh);

  // Low timber/concrete border trim framing sidelines
  addBox(fbGroup, TURF_W + 0.4, 0.12, 0.22, matWoodDark, PITCH_CX, MEADOW_Y + 0.06, PITCH_CZ + TURF_D * 0.5 + 0.1, 0.02);
  for (const sx of [-1, 1]) {
    addBox(fbGroup, 0.22, 0.12, TURF_D + 0.2, matWoodDark, PITCH_CX + sx * (TURF_W * 0.5 + 0.1), MEADOW_Y + 0.06, PITCH_CZ, 0.02);
  }

  // Goal Net & Ball-Stop Net Materials
  const netTex = trackTex(createGoalNetTexture(maxAniso));
  const matGoalNet = trackMat(
    new THREE.MeshStandardMaterial({
      map: netTex,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      roughness: 0.8,
    }),
  );
  const stopNetTex = netTex.clone();
  stopNetTex.needsUpdate = true;
  stopNetTex.repeat.set(9, 4);
  trackTex(stopNetTex);
  const matStopNet = trackMat(
    new THREE.MeshStandardMaterial({
      map: stopNetTex,
      color: 0xcfd6dc,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      roughness: 0.85,
    }),
  );

  // Build 2 Proportional Goals (5.6m mouth width x 3.2m height x 2.0m depth)
  const GOAL_X = 19.3;
  const GOAL_HALF_W = 2.8;
  const GOAL_H = 3.2;
  const GOAL_D = 2.0;
  const buildGoal = (sideSign: -1 | 1) => {
    const gg = new THREE.Group();
    gg.position.set(PITCH_CX + sideSign * GOAL_X, MEADOW_Y, PITCH_CZ);
    gg.rotation.y = sideSign === -1 ? 0 : Math.PI;
    fbGroup.add(gg);

    // Front posts & crossbar
    for (const sz of [-GOAL_HALF_W, GOAL_HALF_W]) {
      addCyl(gg, 0.11, 0.11, GOAL_H, 10, matWhite, 0, GOAL_H * 0.5, sz);
      // Rear ground bar & vertical back posts
      addBox(gg, GOAL_D, 0.1, 0.1, matWhite, -GOAL_D * 0.5, 0.05, sz, 0.01);
      addCyl(gg, 0.075, 0.075, GOAL_H - 0.15, 8, matWhite, -GOAL_D, (GOAL_H - 0.15) * 0.5, sz);
      addBox(gg, GOAL_D, 0.09, 0.09, matWhite, -GOAL_D * 0.5, GOAL_H - 0.12, sz, 0.01);
    }
    addCyl(gg, 0.11, 0.11, GOAL_HALF_W * 2 + 0.22, 10, matWhite, 0, GOAL_H, 0, Math.PI / 2, 0, 0);
    addCyl(gg, 0.075, 0.075, GOAL_HALF_W * 2 + 0.1, 8, matWhite, -GOAL_D, GOAL_H - 0.12, 0, Math.PI / 2, 0, 0);

    // Netting panels (back, top, left, right)
    const backNet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(GOAL_HALF_W * 2, GOAL_H - 0.12)), matGoalNet);
    backNet.position.set(-GOAL_D, (GOAL_H - 0.12) * 0.5, 0);
    backNet.rotation.y = Math.PI / 2;
    gg.add(backNet);

    const topNet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(GOAL_D, GOAL_HALF_W * 2)), matGoalNet);
    topNet.position.set(-GOAL_D * 0.5, GOAL_H - 0.1, 0);
    topNet.rotation.x = Math.PI / 2;
    gg.add(topNet);

    for (const sz of [-GOAL_HALF_W, GOAL_HALF_W]) {
      const sideNet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(GOAL_D, GOAL_H - 0.12)), matGoalNet);
      sideNet.position.set(-GOAL_D * 0.5, (GOAL_H - 0.12) * 0.5, sz);
      gg.add(sideNet);
    }

    // Behind-goal ball-stop fence (x = -2.9 in goal frame -> ±22.2 world)
    const stopX = -2.9;
    const stopW = 10.8;
    const stopH = 4.2;
    for (const pz of [-stopW * 0.5, 0, stopW * 0.5]) {
      addCyl(gg, 0.08, 0.1, stopH, 8, matSteel, stopX, stopH * 0.5, pz);
    }
    addBox(gg, 0.09, 0.09, stopW, matSteel, stopX, stopH, 0, 0.01);
    const stopPanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(stopW, stopH - 0.25)), matStopNet);
    stopPanel.position.set(stopX, stopH * 0.5, 0);
    stopPanel.rotation.y = Math.PI / 2;
    gg.add(stopPanel);
  };
  buildGoal(-1);
  buildGoal(1);

  // 4 Corner Flags
  const cornerCoords: [number, number][] = [
    [-19.3, 22.0],
    [19.3, 22.0],
    [-19.3, 46.0],
    [19.3, 46.0],
  ];
  cornerCoords.forEach(([fx, fz], idx) => {
    addCyl(fbGroup, 0.045, 0.055, 1.75, 8, matWhite, fx, MEADOW_Y + 0.875, fz);
    addBox(
      fbGroup,
      0.55,
      0.36,
      0.04,
      idx % 2 === 0 ? matFloatRed : matFlowerYellow,
      fx + (fx < 0 ? 0.28 : -0.28),
      MEADOW_Y + 1.56,
      fz,
      0.01,
      false,
    );
  });

  // 2 Shaded Team Benches along North Sideline (flanking central entrance walkway)
  const buildTeamBench = (bx: number, seatMat: THREE.Material) => {
    const bg = new THREE.Group();
    bg.position.set(bx, MEADOW_Y, 19.6);
    fbGroup.add(bg);
    addBox(bg, 4.4, 0.14, 1.5, matConcrete, 0, 0.07, 0, 0.02);
    for (const sx of [-2.05, 0, 2.05]) {
      addBox(bg, 0.12, 2.05, 0.12, matSteel, sx, 1.05, -0.58, 0.01);
    }
    const canopy = addBox(bg, 4.5, 0.1, 1.55, seatMat, 0, 2.08, -0.05, 0.02);
    canopy.rotation.x = 0.14;
    addBox(bg, 4.0, 0.12, 0.56, matWoodLight, 0, 0.62, 0.05, 0.015);
    addBox(bg, 4.0, 0.48, 0.1, seatMat, 0, 0.92, -0.25, 0.015);
    for (const lx of [-1.75, 1.75]) {
      addBox(bg, 0.14, 0.5, 0.42, matSteel, lx, 0.35, 0.05, 0.01);
    }
  };
  buildTeamBench(-7.8, matBucketBlue);
  buildTeamBench(7.8, matFloatRed);

  // "LAPANGAN BOLA" Signboard beside central entrance
  const fbSign = new THREE.Group();
  fbSign.position.set(4.5, MEADOW_Y, 18.6);
  fbSign.rotation.y = 0.28;
  fbGroup.add(fbSign);
  addBox(fbSign, 0.2, 2.9, 0.2, matWoodDark, -1.45, 1.45, 0, 0.02);
  addBox(fbSign, 0.2, 2.9, 0.2, matWoodDark, 1.45, 1.45, 0, 0.02);
  const matFbSign = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSignTexture('LAPANGAN BOLA', maxAniso, '#f4f7f2', '#1d4d2c')),
      roughness: 0.72,
    }),
  );
  addBox(fbSign, 3.45, 0.88, 0.14, matFbSign, 0, 2.38, 0.12, 0.02);
  addBox(fbSign, 3.65, 0.12, 0.45, matThatch, 0, 2.9, 0.06, 0.02);

  // 4 Corner Floodlight Poles (glow smoothly when night/streetlamp mode is active)
  const matStadiumLamp = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      emissive: 0xffe4a8,
      emissiveIntensity: 0.25,
      roughness: 0.18,
    }),
  );
  const floodCoords: [number, number][] = [
    [-21.2, 20.6],
    [21.2, 20.6],
    [-21.2, 47.4],
    [21.2, 47.4],
  ];
  floodCoords.forEach(([lx, lz]) => {
    const fg = new THREE.Group();
    fg.position.set(lx, MEADOW_Y, lz);
    fg.lookAt(PITCH_CX, MEADOW_Y, PITCH_CZ);
    fbGroup.add(fg);
    addBox(fg, 0.68, 0.36, 0.68, matConcrete, 0, 0.18, 0, 0.04);
    addCyl(fg, 0.14, 0.22, 8.2, 10, matSteel, 0, 4.2, 0);
    const bar = addBox(fg, 1.55, 0.16, 0.18, matSteel, 0, 8.25, 0.18, 0.02);
    bar.rotation.x = 0.28;
    for (const hx of [-0.46, 0.46]) {
      const head = addBox(fg, 0.52, 0.38, 0.22, matSteel, hx, 8.32, 0.32, 0.03);
      head.rotation.x = 0.45;
      const lens = addBox(fg, 0.4, 0.26, 0.06, matStadiumLamp, hx, 8.26, 0.43, 0.01, false);
      lens.rotation.x = 0.45;
    }
  });

  // Animated Classic Soccer Ball on the pitch
  const BALL_R = 0.36;
  const matBall = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSoccerBallTexture(maxAniso)),
      roughness: 0.46,
      metalness: 0.04,
    }),
  );
  const soccerBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(BALL_R, 18, 14)), matBall);
  soccerBall.position.set(PITCH_CX, PITCH_Y + BALL_R, PITCH_CZ);
  soccerBall.castShadow = true;
  soccerBall.receiveShadow = true;
  fbGroup.add(soccerBall);

  // =========================================================================
  // NEW: LUXURY 2-STORY HOUSE ("RUMAH MEWAH 2 LANTAI") — SW Meadow (-43, 34)!
  // Connected via concrete driveway + walkway to front road & football pitch!
  // =========================================================================
  const luxuryHouse = buildLuxuryHouseProp(root, maxAniso, MEADOW_Y);
  luxuryHouse.root.position.set(-43.0, MEADOW_Y, 34.0);
  luxuryHouse.root.rotation.y = Math.PI;
  const addQuadApron = (x0: number, z0: number, x1: number, z1: number, zBack: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(x0, -z0);
    sh.lineTo(x1, -z1);
    sh.lineTo(x1, -zBack);
    sh.lineTo(x0, -zBack);
    sh.closePath();
    const geo = trackGeo(new THREE.ExtrudeGeometry(sh, { depth: CONC_TOP_Y, bevelEnabled: false }));
    geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * 0.25, pos.getZ(i) * 0.25);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, matConcPath);
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  // Wide concrete driveway apron hugging curved outer asphalt edge (x: -51.6..-45.8, z: 11.65/13.45..24.6)
  addQuadApron(-51.6, 11.65, -45.8, 13.45, 24.6);
  // Front pedestrian walkway centered on gate pillars (-42.45..-40.15) hugging outer asphalt edge
  addQuadApron(-42.45, 14.35, -40.15, 14.95, 24.6);
  // Cross-path linking luxury house garden walkway directly to football pitch plaza!
  addPathSlab(-41.0, 19.4, -4.0, 21.1, CONC_TOP_Y, matConcPath);

  // =========================================================================
  // NEW: AREA PERKEBUNAN ("PERKEBUNAN DESA") — SE Meadow across Farm Bridge!
  // Connected seamlessly from Lapangan Bola cross-path -> east dirt trail ->
  // South Farm Footbridge (z = 28) -> Raised Soil Beds, Orchard & Gubuk Tani!
  // =========================================================================
  const farmGroup = new THREE.Group();
  farmGroup.name = 'AreaPerkebunan';
  root.add(farmGroup);

  // Connected dirt farm paths (clear of NE floodlight & east ball-stop net!)
  addPathSlab(4.0, 18.8, 26.2, 20.4, DIRT_TOP_Y, matDirt);
  addPathSlab(24.6, 18.8, 26.4, 29.2, DIRT_TOP_Y, matDirt);
  addPathSlab(24.6, FARM_BRIDGE_Z - 1.15, farmBridgeRx - RIVER_HALF_WIDTH + 0.15, FARM_BRIDGE_Z + 1.15, DIRT_TOP_Y, matDirt);
  addPathSlab(farmBridgeRx + RIVER_HALF_WIDTH - 0.15, FARM_BRIDGE_Z - 1.15, 82.0, FARM_BRIDGE_Z + 1.15, DIRT_TOP_Y, matDirt);
  addPathSlab(65.5, 21.5, 67.6, 51.8, DIRT_TOP_Y, matDirt);
  addPathSlab(48.0, 50.2, 82.0, 52.0, DIRT_TOP_Y, matDirt);

  const matSoilBed = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f3928, roughness: 0.96 }));
  const matCropGreen = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d8a3f, roughness: 0.88 }));
  const matCropBright = trackMat(new THREE.MeshStandardMaterial({ color: 0x76ad47, roughness: 0.84 }));
  const matBanana = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6be3c, roughness: 0.65 }));

  // 6 Raised Vegetable Soil Beds ("Bedengan Sayur & Cabai", x: 50..64, z: 32..49)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const bx = 53.0 + col * 8.2;
      const bz = 34.0 + row * 6.0;
      addBox(farmGroup, 6.2, 0.24, 3.2, matWoodDark, bx, MEADOW_Y + 0.12, bz, 0.02);
      addBox(farmGroup, 5.85, 0.28, 2.85, matSoilBed, bx, MEADOW_Y + 0.15, bz, 0.02);

      // 2 neat crop rows per bed (tomato/chili + cabbage/corn stalks)
      for (const rz of [-0.65, 0.65]) {
        for (let k = -2; k <= 2; k++) {
          const cx = bx + k * 1.12;
          const cz = bz + rz;
          if ((row + col) % 2 === 0) {
            // Leafy cabbage/lettuce & chili bushes with stakes
            addBox(farmGroup, 0.56, 0.42, 0.56, k % 2 === 0 ? matCropGreen : matCropBright, cx, MEADOW_Y + 0.46, cz, 0.1);
            if (k % 2 === 1) {
              addBox(farmGroup, 0.12, 0.12, 0.12, matFloatRed, cx + 0.14, MEADOW_Y + 0.58, cz + 0.12, 0.03, false);
            }
          } else {
            // Taller corn/cassava stalks with bamboo poles
            addCyl(farmGroup, 0.04, 0.06, 1.35, 6, matCropGreen, cx, MEADOW_Y + 0.92, cz);
            addBox(farmGroup, 0.46, 0.52, 0.46, matCropBright, cx, MEADOW_Y + 1.32, cz, 0.08);
            addBox(farmGroup, 0.16, 0.34, 0.16, matBanana, cx + 0.18, MEADOW_Y + 1.05, cz, 0.04, false);
          }
        }
      }
    }
  }

  // Orchard Grove ("Kebun Buah: Pisang, Pepaya & Jeruk", x: 70..83, z: 24..49)
  const orchardCoords: [number, number, boolean][] = [
    [71.5, 24.5, true], [77.0, 24.5, false], [82.0, 24.5, true],
    [71.5, 33.0, false], [77.0, 33.0, true], [82.0, 33.0, false],
    [71.5, 40.5, true], [77.0, 40.5, false], [82.0, 40.5, true],
    [71.5, 47.2, false], [77.0, 47.2, true], [82.0, 47.2, false],
  ];
  orchardCoords.forEach(([ox, oz, isBanana], idx) => {
    const og = new THREE.Group();
    og.position.set(ox, MEADOW_Y, oz);
    og.rotation.y = idx * 0.7;
    farmGroup.add(og);
    if (isBanana) {
      addCyl(og, 0.18, 0.24, 2.5, 8, matCropGreen, 0, 1.25, 0);
      for (let f = 0; f < 5; f++) {
        const a = (f / 5) * Math.PI * 2;
        const frond = addBox(og, 0.48, 0.08, 1.85, matCropBright, Math.sin(a) * 0.85, 2.55, Math.cos(a) * 0.85, 0.02);
        frond.rotation.y = a;
        frond.rotation.x = 0.32;
      }
      addBox(og, 0.32, 0.56, 0.32, matBanana, 0.22, 2.05, 0.18, 0.06, false);
    } else {
      addCyl(og, 0.18, 0.26, 2.2, 8, matWoodDark, 0, 1.1, 0);
      addBox(og, 2.35, 1.45, 2.35, matLeaf, 0, 2.55, 0, 0.25);
      addBox(og, 1.75, 0.95, 1.75, matLeafLight, 0.15, 3.35, -0.1, 0.18);
      for (const [fx, fy, fz] of [[-0.85, 2.25, 0.75], [0.75, 2.65, -0.7], [0.4, 2.15, 0.95]]) {
        addBox(og, 0.24, 0.24, 0.24, matFlowerYellow, fx, fy, fz, 0.08, false);
      }
    }
  });

  // Gubuk Tani (Farm Harvest Hut, Wheelbarrow, Crates & Scarecrow) at North Farm Plaza (55, 23.8)
  const gubuk = new THREE.Group();
  gubuk.position.set(55.5, MEADOW_Y, 23.6);
  farmGroup.add(gubuk);
  addBox(gubuk, 5.4, 0.38, 3.6, matPlank, 0, 0.19, 0, 0.02);
  for (const sx of [-2.4, 2.4]) {
    for (const sz of [-1.5, 1.5]) {
      addCyl(gubuk, 0.12, 0.14, 3.1, 8, matWoodDark, sx, 1.9, sz);
    }
  }
  const gRoofF = addBox(gubuk, 6.4, 0.18, 2.75, matThatch, 0, 3.85, 1.05, 0.03);
  gRoofF.rotation.x = 0.4;
  const gRoofB = addBox(gubuk, 6.4, 0.18, 2.75, matThatch, 0, 3.85, -1.05, 0.03);
  gRoofB.rotation.x = -0.4;
  addBox(gubuk, 6.5, 0.2, 0.3, matBamboo, 0, 4.42, 0, 0.03);
  addBox(gubuk, 0.3, 0.34, 0.3, matPorchLamp, 0, 3.45, 0.2, 0.04, false);
  // Harvest crates inside & beside gubuk
  addBox(gubuk, 0.9, 0.55, 0.72, matWood, -1.4, 0.65, 0.4, 0.02);
  addBox(gubuk, 0.72, 0.18, 0.54, matBanana, -1.4, 0.92, 0.4, 0.04, false);
  addBox(gubuk, 0.9, 0.55, 0.72, matWood, -0.2, 0.65, 0.4, 0.02);
  addBox(gubuk, 0.72, 0.18, 0.54, matFloatRed, -0.2, 0.92, 0.4, 0.04, false);
  // Wooden wheelbarrow ("gerobak sorong") parked beside farm hut
  const wb = new THREE.Group();
  wb.position.set(60.5, MEADOW_Y, 24.4);
  wb.rotation.y = -0.45;
  farmGroup.add(wb);
  addCyl(wb, 0.32, 0.32, 0.12, 12, matDark, 0, 0.32, 0.78, 0, 0, Math.PI / 2);
  addBox(wb, 0.78, 0.42, 1.05, matWoodLight, 0, 0.62, 0.1, 0.03);
  addBox(wb, 0.64, 0.22, 0.86, matCropBright, 0, 0.86, 0.1, 0.05, false);
  for (const hx of [-0.28, 0.28]) {
    addBox(wb, 0.08, 0.08, 1.4, matWoodDark, hx, 0.54, -0.58, 0.01);
  }
  // Friendly Scarecrow ("orang-orangan sawah") guarding vegetable beds
  const scRow = new THREE.Group();
  scRow.position.set(64.2, MEADOW_Y, 41.5);
  scRow.rotation.y = -0.6;
  farmGroup.add(scRow);
  addCyl(scRow, 0.08, 0.09, 2.6, 8, matBamboo, 0, 1.3, 0);
  addBox(scRow, 1.9, 0.1, 0.1, matBamboo, 0, 1.85, 0, 0.01);
  addBox(scRow, 0.75, 0.92, 0.36, matBucketBlue, 0, 1.55, 0, 0.04);
  addBox(scRow, 0.44, 0.46, 0.44, matHay, 0, 2.25, 0, 0.08);
  addCyl(scRow, 0.35, 0.68, 0.26, 10, matThatch, 0, 2.58, 0);

  // "PERKEBUNAN DESA" Wooden Signboard at Farm Bridge Entrance
  const farmSign = new THREE.Group();
  farmSign.position.set(47.2, MEADOW_Y, 24.8);
  farmSign.rotation.y = 0.65;
  farmGroup.add(farmSign);
  addBox(farmSign, 0.2, 2.95, 0.2, matWoodDark, -1.55, 1.475, 0, 0.02);
  addBox(farmSign, 0.2, 2.95, 0.2, matWoodDark, 1.55, 1.475, 0, 0.02);
  const matFarmSign = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSignTexture('PERKEBUNAN DESA', maxAniso, '#f4f1e4', '#2e5727')),
      roughness: 0.72,
    }),
  );
  addBox(farmSign, 3.65, 0.88, 0.14, matFarmSign, 0, 2.42, 0.12, 0.02);
  addBox(farmSign, 3.85, 0.12, 0.45, matThatch, 0, 2.94, 0.06, 0.02);

  // =========================================================================
  // NEW: AREA SAWAH DESA ("TERASERING PADI & IRIGASI") — South of Pitch (x: -34..34, z: 53.5..81.5)
  // Scaled proportionally for 3.3m Bayu & connected via dirt trail (-25, z: 20.3..53.5)!
  // =========================================================================
  const sawahGroup = new THREE.Group();
  sawahGroup.name = 'AreaSawah';
  root.add(sawahGroup);

  // Connected dirt paths: from cross-path (z=20.3) south past pitch west edge to Sawah + perimeter trails
  addPathSlab(-26.2, 20.3, -23.8, 53.8, DIRT_TOP_Y, matDirt);
  addPathSlab(-34.0, 52.3, 31.8, 54.5, DIRT_TOP_Y, matDirt);
  addPathSlab(30.2, 53.5, 31.8, 81.8, DIRT_TOP_Y, matDirt);
  addPathSlab(-34.0, 80.5, 31.8, 81.9, DIRT_TOP_Y, matDirt);
  addPathSlab(-35.2, 53.5, -33.6, 81.8, DIRT_TOP_Y, matDirt);

  const matPematang = trackMat(new THREE.MeshStandardMaterial({ color: 0x765c3b, roughness: 0.96 }));
  const matMudBed = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f3f2c, roughness: 0.95 }));
  const matPadiYoung = trackMat(new THREE.MeshStandardMaterial({ color: 0x62a83c, roughness: 0.86 }));
  const matPadiYoungTip = trackMat(new THREE.MeshStandardMaterial({ color: 0x82c44d, roughness: 0.84 }));
  const matPadiRipe = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a638, roughness: 0.88 }));
  const matPadiRipeTop = trackMat(new THREE.MeshStandardMaterial({ color: 0xebca54, roughness: 0.85 }));

  // Perimeter & cross pematang bunds ("pematang sawah" 0.95m walkable earthen berms)
  const bundTopUpper = MEADOW_Y + 0.24;
  const bundTopLower = MEADOW_Y + 0.16;
  // Upper terrace outer & divider bunds (z: 55..67.5)
  addBox(sawahGroup, 63.0, bundTopUpper, 0.95, matPematang, -1.0, bundTopUpper * 0.5, 55.1, 0.04);
  addBox(sawahGroup, 63.0, bundTopUpper, 0.95, matPematang, -1.0, bundTopUpper * 0.5, 67.6, 0.04);
  addBox(sawahGroup, 63.0, bundTopLower, 0.95, matPematang, -1.0, bundTopLower * 0.5, 80.1, 0.04);
  [-32.5, -11.0, 11.0, 30.2].forEach((bx) => {
    addBox(sawahGroup, 0.95, bundTopUpper, 13.0, matPematang, bx, bundTopUpper * 0.5, 61.35, 0.04);
    addBox(sawahGroup, 0.95, bundTopLower, 13.0, matPematang, bx, bundTopLower * 0.5, 73.85, 0.04);
  });

  // 6 Terraced Rice Plots (Upper 3: lush green young rice; Lower 3: golden ripe & harvested rice)
  const plotRanges: [number, number][] = [
    [-31.8, -11.7],
    [-10.3, 10.3],
    [11.7, 29.5],
  ];
  let padiSeed = 3191;
  const randPadi = () => {
    padiSeed = (padiSeed * 16807) % 2147483647;
    return (padiSeed - 1) / 2147483646;
  };
  const riceClumpUpper: [number, number, number, number][] = [];
  const riceClumpLower: [number, number, number, number][] = [];

  plotRanges.forEach(([x0, x1], col) => {
    const pw = x1 - x0;
    const pcx = (x0 + x1) * 0.5;

    // Upper plot (water at MEADOW_Y + 0.16)
    addBox(sawahGroup, pw, 0.11, 11.6, matMudBed, pcx, MEADOW_Y + 0.055, 61.35, 0, false);
    addBox(sawahGroup, pw, 0.02, 11.6, matWater, pcx, MEADOW_Y + 0.14, 61.35, 0, false);
    for (let px = x0 + 1.05; px <= x1 - 0.95; px += 1.65) {
      for (let pz = 56.4; pz <= 66.3; pz += 1.55) {
        riceClumpUpper.push([px + (randPadi() - 0.5) * 0.28, MEADOW_Y + 0.14, pz + (randPadi() - 0.5) * 0.26, 0.85 + randPadi() * 0.3]);
      }
    }

    // Lower plot (water at MEADOW_Y + 0.07)
    addBox(sawahGroup, pw, 0.05, 11.6, matMudBed, pcx, MEADOW_Y + 0.025, 73.85, 0, false);
    addBox(sawahGroup, pw, 0.02, 11.6, matWater, pcx, MEADOW_Y + 0.065, 73.85, 0, false);
    for (let px = x0 + 1.05; px <= x1 - 0.95; px += 1.65) {
      for (let pz = 69.0; pz <= 78.8; pz += 1.55) {
        // Leave small harvested corner in East Lower Plot for sheaves & baskets
        if (col === 2 && px > 22.0 && pz > 74.5) continue;
        riceClumpLower.push([px + (randPadi() - 0.5) * 0.26, MEADOW_Y + 0.065, pz + (randPadi() - 0.5) * 0.24, 0.92 + randPadi() * 0.32]);
      }
    }
  });

  // Instanced Rice Stalk Clumps (fast zero-draw-call overhead!)
  const makeRiceInst = (
    list: [number, number, number, number][],
    baseMat: THREE.Material,
    topMat: THREE.Material,
  ) => {
    if (!list.length) return;
    const stalkGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.72, 0.46));
    const tipGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.26, 0.58));
    const instA = new THREE.InstancedMesh(stalkGeo, baseMat, list.length);
    const instB = new THREE.InstancedMesh(tipGeo, topMat, list.length);
    instA.castShadow = true;
    instA.receiveShadow = true;
    const dummy = new THREE.Object3D();
    list.forEach(([x, y, z, sc], idx) => {
      dummy.position.set(x, y + 0.36 * sc, z);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      instA.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(x, y + 0.76 * sc, z);
      dummy.updateMatrix();
      instB.setMatrixAt(idx, dummy.matrix);
    });
    instA.instanceMatrix.needsUpdate = true;
    instB.instanceMatrix.needsUpdate = true;
    sawahGroup.add(instA, instB);
  };
  makeRiceInst(riceClumpUpper, matPadiYoung, matPadiYoungTip);
  makeRiceInst(riceClumpLower, matPadiRipe, matPadiRipeTop);

  // Harvested Rice Sheaves & Woven Baskets in SE corner
  [
    [24.4, 76.2],
    [26.2, 77.1],
    [27.8, 75.8],
  ].forEach(([sx, sz]) => {
    addCyl(sawahGroup, 0.24, 0.42, 0.95, 10, matHay, sx, MEADOW_Y + 0.52, sz);
    addCyl(sawahGroup, 0.26, 0.26, 0.08, 10, matBamboo, sx, MEADOW_Y + 0.45, sz, 0, 0, 0, false);
  });
  addCyl(sawahGroup, 0.48, 0.34, 0.58, 12, matWoodLight, 23.2, MEADOW_Y + 0.34, 78.2);
  addCyl(sawahGroup, 0.44, 0.44, 0.14, 12, matPadiRipeTop, 23.2, MEADOW_Y + 0.62, 78.2, 0, 0, 0, false);

  // Stone Irrigation Canal ("Saluran Irigasi") connecting River -> Sawah + Wooden Sluice Gate & Animated Waterwheel!
  const canalStartRx = riverCenterAtZ(55.0) - RIVER_HALF_WIDTH + 0.3; // ~42.5
  const canalLen = canalStartRx - 30.2;
  const canalMidX = (canalStartRx + 30.2) * 0.5;
  addBox(sawahGroup, canalLen, 0.36, 0.28, matStone, canalMidX, MEADOW_Y + 0.18, 54.0, 0.02);
  addBox(sawahGroup, canalLen, 0.36, 0.28, matStone, canalMidX, MEADOW_Y + 0.18, 55.45, 0.02);
  addBox(sawahGroup, canalLen, 0.06, 1.25, matRiverBed, canalMidX, MEADOW_Y + 0.03, 54.72, 0, false);
  addBox(sawahGroup, canalLen, 0.04, 1.15, matWater, canalMidX, MEADOW_Y + 0.16, 54.72, 0, false);
  // Small wooden plank crossing over irrigation canal on East Sawah berm
  addBox(sawahGroup, 2.0, 0.1, 1.8, matPlank, 31.0, MEADOW_Y + 0.38, 54.72, 0.01);
  // Sluice Gate ("Pintu Air")
  const sluice = new THREE.Group();
  sluice.position.set(32.8, MEADOW_Y, 54.72);
  sawahGroup.add(sluice);
  for (const sz of [-0.72, 0.72]) {
    addBox(sluice, 0.18, 1.85, 0.18, matWoodDark, 0, 0.925, sz, 0.01);
  }
  addBox(sluice, 0.22, 0.18, 1.68, matWoodDark, 0, 1.82, 0, 0.01);
  addBox(sluice, 0.08, 0.85, 1.22, matWood, 0, 0.65, 0, 0.01);

  // Animated Rotating Wooden Waterwheel ("Kincir Air") beside river intake
  const waterwheelMount = new THREE.Group();
  waterwheelMount.position.set(canalStartRx - 0.65, MEADOW_Y, 54.72);
  sawahGroup.add(waterwheelMount);
  for (const sz of [-0.62, 0.62]) {
    addBox(waterwheelMount, 0.2, 2.1, 0.2, matWoodDark, 0, 1.05, sz, 0.01);
  }
  const waterwheel = new THREE.Group();
  waterwheel.position.set(0, 1.48, 0);
  waterwheelMount.add(waterwheel);
  addCyl(waterwheel, 0.16, 0.16, 1.45, 10, matWoodDark, 0, 0, 0, Math.PI / 2, 0, 0);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const spoke = new THREE.Group();
    spoke.rotation.z = a;
    waterwheel.add(spoke);
    addBox(spoke, 0.1, 2.95, 0.1, matWood, 0, 0, -0.38, 0.01);
    addBox(spoke, 0.1, 2.95, 0.1, matWood, 0, 0, 0.38, 0.01);
    addBox(spoke, 0.38, 0.09, 0.86, matWoodLight, 0, 1.46, 0, 0.01);
  }

  // Saung Sawah (proportional resting shelter: 4.2m x 5.8m, 3.6m headroom for 3.3m Bayu!)
  const saungSawah = new THREE.Group();
  saungSawah.position.set(-37.4, MEADOW_Y, 61.2);
  saungSawah.rotation.y = Math.PI / 2;
  sawahGroup.add(saungSawah);
  addBox(saungSawah, 5.8, 0.56, 4.2, matPlank, 0, 0.28, 0, 0.03);
  addBox(saungSawah, 1.8, 0.26, 0.72, matStone, 0, 0.13, 2.42, 0.02);
  for (const sx of [-2.6, 2.6]) {
    for (const sz of [-1.8, 1.8]) {
      addCyl(saungSawah, 0.14, 0.16, 3.85, 10, matWoodDark, sx, 2.45, sz);
    }
  }
  const ssRoofF = addBox(saungSawah, 6.8, 0.2, 2.85, matThatch, 0, 4.82, 1.12, 0.03);
  ssRoofF.rotation.x = 0.42;
  const ssRoofB = addBox(saungSawah, 6.8, 0.2, 2.85, matThatch, 0, 4.82, -1.12, 0.03);
  ssRoofB.rotation.x = -0.42;
  addBox(saungSawah, 6.9, 0.22, 0.32, matBamboo, 0, 5.42, 0, 0.03);
  addBox(saungSawah, 0.34, 0.38, 0.34, matPorchLamp, 0, 4.25, 0.2, 0.04, false);
  // Wooden bench & harvest sacks inside Saung Sawah
  addBox(saungSawah, 2.6, 0.14, 0.72, matWoodLight, -0.9, 1.06, -1.2, 0.02);
  addBox(saungSawah, 0.95, 0.65, 0.75, matHay, 1.75, 0.88, -0.9, 0.12);
  addBox(saungSawah, 0.85, 0.58, 0.7, matHay, 1.65, 0.84, 0.05, 0.1);

  // "SAWAH DESA" Signboard at entrance trail
  const sawahSign = new THREE.Group();
  sawahSign.position.set(-21.2, MEADOW_Y, 51.6);
  sawahSign.rotation.y = -0.35;
  sawahGroup.add(sawahSign);
  addBox(sawahSign, 0.2, 2.95, 0.2, matWoodDark, -1.45, 1.475, 0, 0.02);
  addBox(sawahSign, 0.2, 2.95, 0.2, matWoodDark, 1.45, 1.475, 0, 0.02);
  const matSawahSign = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSignTexture('SAWAH DESA', maxAniso, '#f4f2e6', '#3d5c25')),
      roughness: 0.72,
    }),
  );
  addBox(sawahSign, 3.45, 0.88, 0.14, matSawahSign, 0, 2.42, 0.12, 0.02);
  addBox(sawahSign, 3.65, 0.12, 0.45, matThatch, 0, 2.94, 0.06, 0.02);

  // =========================================================================
  // NEW: KAMPUNG SEBERANG (Connected across Forest Road along East z = -20)
  // =========================================================================
  const swayingClothes: { mesh: THREE.Mesh; phase: number }[] = [];
  const addClothesline = (x: number, z: number, rotY: number) => {
    const cg = new THREE.Group();
    cg.name = 'JemuranBaju';
    cg.position.set(x, MEADOW_Y, z);
    cg.rotation.y = rotY;
    cg.scale.setScalar(1.5);
    root.add(cg);
    for (const sx of [-1.4, 1.4]) {
      addCyl(cg, 0.055, 0.07, 1.85, 8, matBamboo, sx, 0.925, 0);
    }
    addBox(cg, 2.86, 0.03, 0.03, matRope, 0, 1.72, 0, 0, false);
    const shirtColors = [0xd96b43, 0x4b7ea8, 0xf2ede2, 0x5c8a66];
    shirtColors.forEach((col, i) => {
      const m = trackMat(
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, side: THREE.DoubleSide }),
      );
      const cloth = addBox(cg, 0.5, 0.62 + (i % 2) * 0.14, 0.04, m, -0.96 + i * 0.64, 1.38, 0, 0.01);
      swayingClothes.push({ mesh: cloth, phase: i * 1.15 + x });
    });
  };
  const addHedge = (x: number, z: number, w: number, d: number) => {
    addBox(root, w, 1.05, d, matLeaf, x, MEADOW_Y + 0.525, z, 0.18);
    addBox(root, w * 0.85, 0.35, d * 0.8, matLeafLight, x, MEADOW_Y + 1.1, z, 0.12, false);
  };

  const seberangGroup = new THREE.Group();
  seberangGroup.name = 'KampungSeberang';
  root.add(seberangGroup);

  const SEBERANG_XS = [176.0, 198.0];
  const seberangHouses: HouseSpec[] = [
    {
      name: 'Rumah_Seberang_N1',
      x: 176.0,
      z: -37.5,
      rotY: 0,
      wallHex: 0xf0e9d8,
      wainscotHex: 0x738a6e,
      roofBase: '#a84f34',
      roofDark: '#692d1c',
      doorHex: 0x5c3c24,
      hasBench: true,
    },
    {
      name: 'Rumah_Seberang_N2',
      x: 198.0,
      z: -37.5,
      rotY: 0,
      wallHex: 0xe8ece6,
      wainscotHex: 0x8f755a,
      roofBase: '#b85c39',
      roofDark: '#73351f',
      doorHex: 0x3b6970,
    },
    {
      name: 'Rumah_Seberang_S1',
      x: 176.0,
      z: -2.5,
      rotY: Math.PI,
      wallHex: 0xf3e6cc,
      wainscotHex: 0xb27358,
      roofBase: '#944530',
      roofDark: '#592619',
      doorHex: 0x45684e,
      hasBench: true,
    },
    {
      name: 'Rumah_Seberang_S2',
      x: 198.0,
      z: -2.5,
      rotY: Math.PI,
      wallHex: 0xe3e9ec,
      wainscotHex: 0x6b7e8a,
      roofBase: '#b35337',
      roofDark: '#6e301e',
      doorHex: 0x6b4528,
    },
  ];
  seberangHouses.forEach(buildVillageHouse);

  // Connected concrete front walkways flush onto Forest Road asphalt (z = -25..-15)
  SEBERANG_XS.forEach((hx) => {
    addPathSlab(hx - 1.65, -30.5, hx + 1.65, -24.45, CONC_TOP_Y, matConcPath);
    addPathSlab(hx - 1.65, -15.55, hx + 1.65, -9.5, CONC_TOP_Y, matConcPath);
    // Rear dirt spurs to backyard paths
    addPathSlab(hx - 0.95, -45.5, hx + 0.95, -41.8, DIRT_TOP_Y, matDirt);
    addPathSlab(hx - 0.95, 1.8, hx + 0.95, 5.5, DIRT_TOP_Y, matDirt);
    // Clipped front yard hedges flanking walkways
    addHedge(hx - 4.15, -29.2, 3.8, 0.9);
    addHedge(hx + 4.15, -29.2, 3.8, 0.9);
    addHedge(hx - 4.15, -10.8, 3.8, 0.9);
    addHedge(hx + 4.15, -10.8, 3.8, 0.9);
  });
  // Central alley + backyard dirt loops + Pos Ronda & Warung aprons
  addPathSlab(185.8, -46.0, 188.2, 6.0, DIRT_TOP_Y, matDirt);
  addPathSlab(170.0, -46.2, 206.0, -44.2, DIRT_TOP_Y, matDirt);
  addPathSlab(170.0, 4.2, 206.0, 6.2, DIRT_TOP_Y, matDirt);
  addPathSlab(164.0, -15.55, 167.8, -11.8, CONC_TOP_Y, matConcPath);
  addPathSlab(208.5, -30.2, 213.2, -25.0, CONC_TOP_Y, matConcPath);

  // Sumur Timba, Kandang Ayam & Jemuran Baju in Kampung Seberang
  addWaterWell(187.0, -45.5);
  addChickenCoop(187.0, 4.2, Math.PI);
  addChicken(185.0, 2.8, 0xf2eee4, true, 1.4);
  addChicken(189.2, 2.6, 0xc97b42, false, 3.1);
  addClothesline(201.5, 4.8, 0.12);

  // Pos Ronda ("Gardu Kampung") at entrance (165.8, -11.2, facing North toward road)
  const gardu = new THREE.Group();
  gardu.position.set(165.8, MEADOW_Y, -11.2);
  gardu.rotation.y = Math.PI;
  seberangGroup.add(gardu);
  addBox(gardu, 4.6, 0.48, 3.6, matPlank, 0, 0.24, 0, 0.03);
  for (const sx of [-2.0, 2.0]) {
    for (const sz of [-1.5, 1.5]) {
      addBox(gardu, 0.22, 3.4, 0.22, matWoodDark, sx, 2.15, sz, 0.02);
    }
  }
  const gRfF = addBox(gardu, 5.4, 0.18, 2.45, matThatch, 0, 4.3, 0.95, 0.03);
  gRfF.rotation.x = 0.42;
  const gRfB = addBox(gardu, 5.4, 0.18, 2.45, matThatch, 0, 4.3, -0.95, 0.03);
  gRfB.rotation.x = -0.42;
  addBox(gardu, 5.5, 0.2, 0.28, matWoodDark, 0, 4.84, 0, 0.02);
  addBox(gardu, 0.32, 0.36, 0.32, matPorchLamp, 0, 3.75, 0.3, 0.04, false);
  // Kentongan & sitting bench inside Pos Ronda
  addCyl(gardu, 0.16, 0.16, 1.05, 10, matBamboo, -1.65, 2.75, 1.38);
  addBox(gardu, 3.2, 0.12, 0.72, matWoodLight, 0, 0.98, -1.0, 0.02);

  // Warung Kampung facing turning plaza (211.0, -32.2)
  const warung = new THREE.Group();
  warung.position.set(211.0, MEADOW_Y, -32.2);
  seberangGroup.add(warung);
  addBox(warung, 5.6, 0.32, 4.2, matConcrete, 0, 0.16, 0, 0.02);
  const matWarungWall = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4ebd2, roughness: 0.9 }));
  const matWarungBlue = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d6d75, roughness: 0.85 }));
  addBox(warung, 5.2, 3.6, 3.6, matWarungWall, 0, 2.1, -0.1, 0.02);
  addBox(warung, 5.26, 1.0, 3.66, matWarungBlue, 0, 0.82, -0.1, 0.015);
  const wRoofF = addBox(warung, 6.2, 0.18, 2.55, matThatch, 0, 4.45, 0.9, 0.02);
  wRoofF.rotation.x = 0.4;
  const wRoofB = addBox(warung, 6.2, 0.18, 2.55, matThatch, 0, 4.45, -1.1, 0.02);
  wRoofB.rotation.x = -0.4;
  const wAwning = addBox(warung, 5.8, 0.12, 1.65, matBucketBlue, 0, 3.15, 2.25, 0.02);
  wAwning.rotation.x = 0.25;
  addBox(warung, 3.6, 0.16, 0.72, matWoodLight, 0, 1.45, 1.85, 0.02);
  for (const jx of [-1.0, -0.3, 0.4, 1.0]) {
    addCyl(warung, 0.16, 0.16, 0.36, 10, jx < 0 ? matFloatRed : matFlowerYellow, jx, 1.72, 1.85);
  }
  addBox(warung, 2.8, 0.12, 0.56, matWood, 0, 0.72, 2.65, 0.015);
  addBox(warung, 0.3, 0.34, 0.3, matPorchLamp, 0, 3.02, 2.1, 0.04, false);

  // Directional Sign at East Loop Fork ("KAMPUNG SEBERANG ->") & Welcome Sign at Kampung Seberang
  const forkSign = new THREE.Group();
  forkSign.position.set(89.5, MEADOW_Y, -31.8);
  forkSign.rotation.y = -0.78;
  seberangGroup.add(forkSign);
  addBox(forkSign, 0.2, 3.0, 0.2, matWoodDark, -1.55, 1.5, 0, 0.02);
  addBox(forkSign, 0.2, 3.0, 0.2, matWoodDark, 1.55, 1.5, 0, 0.02);
  const matForkSign = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSignTexture('KAMPUNG SEBERANG ->', maxAniso, '#f4f0e4', '#264b56')),
      roughness: 0.72,
    }),
  );
  addBox(forkSign, 3.65, 0.88, 0.14, matForkSign, 0, 2.46, 0.12, 0.02);
  addBox(forkSign, 3.85, 0.12, 0.45, matThatch, 0, 2.98, 0.06, 0.02);

  const gateSign2 = new THREE.Group();
  gateSign2.position.set(162.2, MEADOW_Y, -12.4);
  gateSign2.rotation.y = -0.68;
  seberangGroup.add(gateSign2);
  addBox(gateSign2, 0.2, 3.0, 0.2, matWoodDark, -1.55, 1.5, 0, 0.02);
  addBox(gateSign2, 0.2, 3.0, 0.2, matWoodDark, 1.55, 1.5, 0, 0.02);
  const matGate2 = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSignTexture('KAMPUNG SEBERANG', maxAniso, '#f6efe2', '#3d4c2c')),
      roughness: 0.72,
    }),
  );
  addBox(gateSign2, 3.65, 0.88, 0.14, matGate2, 0, 2.46, 0.12, 0.02);
  addBox(gateSign2, 3.85, 0.12, 0.45, matThatch, 0, 2.98, 0.06, 0.02);

  // =========================================================================
  // SURROUNDING DENSE FOREST & TALL SCENIC HILLS
  // =========================================================================
  const nature = buildNatureEnvironment(root, {
    riverCenterAtZ,
    meadowY: MEADOW_Y,
    forestRoadPoints: opts.forestRoadPoints,
  });

  // --- Environment Props: Clotheslines, Hedges, Parked Motorcycle, Village Signpost ---
  addClothesline(-4.5, -76.5, 0.15);
  addClothesline(-4.5, -23.8, -0.1);

  HOUSE_XS.forEach((hx) => {
    addHedge(hx - 4.15, -60.8, 3.8, 0.9);
    addHedge(hx + 4.15, -60.8, 3.8, 0.9);
    addHedge(hx - 4.15, -39.2, 3.8, 0.9);
    addHedge(hx + 4.15, -39.2, 3.8, 0.9);
  });

  // Parked Classic Rural Motorcycle beside S1 porch (scaled 1.45x matching Scoopy!)
  const addParkedMoto = (mx: number, mz: number, rotY: number) => {
    const mg = new THREE.Group();
    mg.name = 'MotorParkir';
    mg.position.set(mx, CONC_TOP_Y - 0.005, mz);
    mg.rotation.y = rotY;
    mg.rotation.z = -0.07;
    mg.scale.setScalar(1.45);
    root.add(mg);
    const matMotoBody = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6e78, roughness: 0.36, metalness: 0.28 }));
    const matTire = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.92 }));
    for (const wz of [-0.68, 0.68]) {
      addCyl(mg, 0.3, 0.3, 0.14, 16, matTire, 0, 0.3, wz, 0, 0, Math.PI / 2);
      addCyl(mg, 0.15, 0.15, 0.16, 12, matSteel, 0, 0.3, wz, 0, 0, Math.PI / 2);
    }
    addBox(mg, 0.38, 0.14, 0.96, matDark, 0, 0.34, 0, 0.03);
    addBox(mg, 0.44, 0.4, 0.88, matMotoBody, 0, 0.62, -0.45, 0.06);
    addBox(mg, 0.36, 0.14, 0.78, matDark, 0, 0.84, -0.42, 0.04);
    addBox(mg, 0.42, 0.62, 0.26, matMotoBody, 0, 0.72, 0.46, 0.05);
    addCyl(mg, 0.05, 0.05, 0.68, 8, matSteel, 0, 0.66, 0.62, -0.25, 0, 0);
    addBox(mg, 0.82, 0.08, 0.08, matSteel, 0, 1.06, 0.48, 0.02);
    addBox(mg, 0.16, 0.1, 0.1, matPorchLamp, 0, 1.06, 0.56, 0.02, false);
    const stand = addBox(mg, 0.05, 0.36, 0.05, matSteel, -0.18, 0.16, -0.05, 0.01);
    stand.rotation.z = 0.42;
  };
  addParkedMoto(-24.8, -38.8, 0.58);

  // Simple Village Signpost ("DESA ASRI") welcoming road users at east bridge entrance
  const sg = new THREE.Group();
  sg.name = 'PlangDesa';
  sg.position.set(27.5, MEADOW_Y, -60.5);
  sg.rotation.y = 0.35;
  sg.scale.setScalar(1.45);
  root.add(sg);
  addBox(sg, 0.16, 2.05, 0.16, matWoodDark, -0.95, 1.025, 0, 0.015);
  addBox(sg, 0.16, 2.05, 0.16, matWoodDark, 0.95, 1.025, 0, 0.015);
  const matSign = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSignTexture('DESA ASRI', maxAniso)),
      roughness: 0.78,
    }),
  );
  addBox(sg, 2.25, 0.58, 0.1, matSign, 0, 1.65, 0.08, 0.015);
  addBox(sg, 2.4, 0.08, 0.34, matThatch, 0, 2.02, 0.04, 0.02);

  // Low bamboo yard fences between village back edge & buffer green strip
  addFenceSeg(-25.8, -25.2, -25.8, -21.0, MEADOW_Y, 1.25);
  addFenceSeg(25.8, -25.2, 25.8, -21.0, MEADOW_Y, 1.25);

  // --- Shade Trees & Roadside Grass/Wildflower Tufts (Scaled proportionally & clear of everything!) ---
  const shadeTrees: [number, number, number][] = [
    [-21.5, -87.5, 2.05],
    [2.5, -88.0, 2.15],
    [22.5, -88.2, 1.95],
    [62.0, -72.5, 2.05],
    [61.5, -86.5, 2.15],
    [-51.8, -74.0, 2.2],
    [-52.0, -89.5, 2.0],
    // Between south backyard path & front road straightaway
    [-19.5, -14.8, 1.48],
    [-2.0, -14.6, 1.42],
    [15.0, -14.8, 1.52],
    // Beside fishing pond framing
    [66.2, -29.5, 1.92],
    [63.8, -14.8, 1.85],
    [-42.5, -27.0, 2.0],
    [-42.0, -14.2, 1.65],
    // Outer loop corners + Kampung Seberang framing
    [-81.5, -50.0, 2.25],
    [88.0, -40.0, 2.2],
    [-80.0, -10.0, 2.0],
    [86.5, -4.5, 2.1],
    [164.0, -34.0, 1.95],
    [224.0, -33.0, 2.05],
    [224.0, -7.0, 2.0],
  ];
  shadeTrees.forEach(([tx, tz, sc]) => {
    const tg = new THREE.Group();
    tg.position.set(tx, MEADOW_Y, tz);
    tg.scale.setScalar(sc);
    root.add(tg);
    addBox(tg, 0.56, 2.05, 0.56, matWoodDark, 0, 1.025, 0, 0.05);
    addBox(tg, 2.8, 1.45, 2.6, matLeaf, 0, 2.55, 0, 0.22);
    addBox(tg, 2.15, 1.2, 2.05, matLeafLight, 0.25, 3.5, -0.15, 0.18);
    addBox(tg, 1.45, 0.92, 1.45, matLeaf, -0.4, 4.15, 0.2, 0.14);
  });

  // Scattered wild grass & flower tufts
  const tuftCoords: [number, number][] = [
    [-31.2, -62.5], [-32.2, -69.5], [30.8, -62.8], [31.5, -72.0],
    [-31.8, -38.5], [-31.5, -27.0], [31.0, -38.8], [31.8, -26.5],
    [45.5, -62.2], [46.5, -40.5], [46.2, -14.8], [58.5, -13.8],
    [-12.5, -84.0], [9.5, -84.5], [26.8, -84.5], [-8.5, -15.8], [8.5, -15.6],
  ];
  tuftCoords.forEach(([tx, tz], i) => {
    addBox(root, 0.85, 0.44, 0.68, matLeafLight, tx, MEADOW_Y + 0.22, tz, 0.12, false);
    if (i % 2 === 0) {
      addBox(
        root,
        0.26,
        0.26,
        0.26,
        i % 4 === 0 ? matFlower : matFlowerYellow,
        tx + 0.22,
        MEADOW_Y + 0.44,
        tz - 0.14,
        0.06,
        false,
      );
    }
  });

  // --- Animation Update (called per frame while road/village visible) ---
  let windowEmissive = 0.12;
  let porchEmissive = 0.35;
  let stadiumEmissive = 0.25;

  const update = (dt: number, elapsedTime: number, lampOn: boolean) => {
    matWaterTex.offset.y -= dt * 0.26;
    waterwheel.rotation.z -= dt * 0.85;

    const k = 1 - Math.exp(-5.0 * dt);
    windowEmissive += ((lampOn ? 1.35 : 0.12) - windowEmissive) * k;
    porchEmissive += ((lampOn ? 2.1 : 0.35) - porchEmissive) * k;
    stadiumEmissive += ((lampOn ? 2.25 : 0.25) - stadiumEmissive) * k;
    matWinGlass.emissiveIntensity = windowEmissive;
    matPorchLamp.emissiveIntensity = porchEmissive;
    matStadiumLamp.emissiveIntensity = stadiumEmissive;

    // Lively soccer ball figure-eight pass & bounce across the pitch
    const bt = elapsedTime * 0.55;
    const bx = PITCH_CX + Math.sin(bt) * 11.5;
    const bz = PITCH_CZ + Math.sin(bt * 2.0) * 5.2;
    const bdx = Math.cos(bt) * 11.5 * 0.55;
    const bdz = Math.cos(bt * 2.0) * 5.2 * 1.1;
    const bounce = Math.abs(Math.sin(elapsedTime * 2.3)) * 0.42;
    soccerBall.position.set(bx, PITCH_Y + BALL_R + bounce, bz);
    soccerBall.rotation.x += (bdz * dt) / BALL_R;
    soccerBall.rotation.z -= (bdx * dt) / BALL_R;

    for (let i = 0; i < cows.length; i++) {
      const c = cows[i];
      const g = Math.sin(elapsedTime * 0.65 + c.phase);
      c.headPivot.rotation.x = 0.28 + Math.max(0, g) * 0.48;
      c.headPivot.rotation.y = Math.sin(elapsedTime * 0.4 + c.phase * 1.3) * 0.12;
      c.tailPivot.rotation.z = Math.sin(elapsedTime * 2.4 + c.phase) * 0.22;
    }

    for (let i = 0; i < swimDucks.length; i++) {
      const d = swimDucks[i];
      const a = elapsedTime * d.speed + d.phase;
      const x = POND_CX + Math.cos(a) * d.radius;
      const z = POND_CZ + Math.sin(a) * d.radius;
      d.grp.position.set(x, MEADOW_Y + 0.016 + Math.sin(elapsedTime * 2.6 + d.phase) * 0.02, z);
      d.grp.rotation.y = d.speed > 0 ? -a : -a + Math.PI;
    }
    for (let i = 0; i < bankDucks.length; i++) {
      const d = bankDucks[i];
      d.grp.rotation.z = Math.sin(elapsedTime * 2.0 + d.phase) * 0.04;
    }

    for (let i = 0; i < fishList.length; i++) {
      const f = fishList[i];
      const a = -elapsedTime * f.speed + f.phase;
      const x = f.cx + Math.cos(a) * f.rx;
      const z = f.cz + Math.sin(a) * f.rz;
      const dx = -Math.sin(a) * f.rx * -f.speed;
      const dz = Math.cos(a) * f.rz * -f.speed;
      f.grp.position.set(x, 0, z);
      f.grp.rotation.y = Math.atan2(dx, dz);
    }

    // Bobbing fishing floats & pulsing water ripples
    for (let i = 0; i < bobbers.length; i++) {
      const b = bobbers[i];
      const nibble = Math.max(0, Math.sin(elapsedTime * 0.9 + b.phase)) > 0.9 ? Math.sin(elapsedTime * 11.0) * 0.065 : 0;
      const by = MEADOW_Y + 0.04 + Math.sin(elapsedTime * 2.4 + b.phase) * 0.03 + nibble;
      b.grp.position.set(b.baseX, by, b.baseZ);
      const posAttr = b.line.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.setXYZ(1, b.baseX, by + 0.22, b.baseZ);
      posAttr.needsUpdate = true;

      const rPhase = (elapsedTime * 0.65 + b.phase * 0.37) % 1;
      b.ripple.scale.setScalar(0.85 + rPhase * 3.2);
    }

    for (let i = 0; i < chickens.length; i++) {
      const ch = chickens[i];
      const hop = Math.max(0, Math.sin(elapsedTime * 1.9 + ch.phase * 2.1));
      ch.grp.position.x = ch.baseX + Math.sin(elapsedTime * 0.45 + ch.phase) * 0.48;
      ch.grp.position.z = ch.baseZ + Math.cos(elapsedTime * 0.38 + ch.phase) * 0.38;
      ch.grp.rotation.x = hop > 0.72 ? 0.38 : 0.0;
      ch.grp.rotation.y = ch.rotBase + Math.sin(elapsedTime * 0.6 + ch.phase) * 0.65;
    }

    for (let i = 0; i < swayingClothes.length; i++) {
      const cl = swayingClothes[i];
      cl.mesh.rotation.x = Math.sin(elapsedTime * 1.85 + cl.phase) * 0.09;
    }

    luxuryHouse.update(dt, elapsedTime, lampOn);
  };

  return {
    root,
    riverCurve,
    riverCenterAtZ,
    update,
    dispose() {
      nature.dispose();
      luxuryHouse.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
