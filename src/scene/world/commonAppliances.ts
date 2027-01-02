import * as THREE from 'three';
import { addM as _addM, createBevelShape } from './lokasiPart1';

const addM = (
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  castShadow = false,
  receiveShadow = true,
): THREE.Mesh => _addM(parent, geo, mat, x, y, z, rx, ry, rz, castShadow, receiveShadow);

export type TrackGeo = <T extends THREE.BufferGeometry>(g: T) => T;
export type TrackMat = <T extends THREE.Material>(m: T) => T;
export type TrackTex = <T extends THREE.Texture>(t: T) => T;

export interface ModernHomeMaterials {
  charcoalSiding: THREE.MeshStandardMaterial;
  charcoalRoof: THREE.MeshStandardMaterial;
  blackTrim: THREE.MeshStandardMaterial;
  cedarPlank: THREE.MeshStandardMaterial;
  cedarDeck: THREE.MeshStandardMaterial;
  cedarDark: THREE.MeshStandardMaterial;
  plasterWarm: THREE.MeshStandardMaterial;
  concreteStone: THREE.MeshStandardMaterial;
  tileFloor: THREE.MeshStandardMaterial;
  glassClear: THREE.MeshStandardMaterial;
  glassRailing: THREE.MeshStandardMaterial;
  windowGlowMat: THREE.MeshStandardMaterial;
  sconceGlowMat: THREE.MeshStandardMaterial;
  lampGlowMat: THREE.MeshStandardMaterial;
  linenOat: THREE.MeshStandardMaterial;
  linenWhite: THREE.MeshStandardMaterial;
  blanketSage: THREE.MeshStandardMaterial;
  blanketTerracotta: THREE.MeshStandardMaterial;
  blanketMustard: THREE.MeshStandardMaterial;
  stainless: THREE.MeshStandardMaterial;
  fridgeCharcoal: THREE.MeshStandardMaterial;
  washerWhite: THREE.MeshStandardMaterial;
  washerDrumMat: THREE.MeshStandardMaterial;
  porcelain: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  mirror: THREE.MeshStandardMaterial;
  tvScreenMat: THREE.MeshStandardMaterial;
  pcScreenMainMat: THREE.MeshStandardMaterial;
  pcScreenSideMat: THREE.MeshStandardMaterial;
  cameraLensGlass: THREE.MeshStandardMaterial;
  softboxGlowMat: THREE.MeshStandardMaterial;
  pebbleBedMat: THREE.MeshStandardMaterial;
  mulchMat: THREE.MeshStandardMaterial;
  rugMat: THREE.MeshStandardMaterial;
  clothColors: THREE.MeshStandardMaterial[];
  setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rad = Math.min(r, hw * 0.85, hh * 0.85);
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

/** Procedural vertical charcoal board-and-batten steel/wood siding matching reference images */
function createVerticalSidingTex(
  baseHex: string,
  grooveHex: string,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  trackTex: TrackTex,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#a0a0a0';
  bctx.fillRect(0, 0, 512, 512);

  const slats = 16;
  const sw = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const x = i * sw;
    const toneShift = ((i * 37) % 9) - 4;
    ctx.fillStyle = `rgba(${toneShift > 0 ? 255 : 0},${toneShift > 0 ? 255 : 0},${toneShift > 0 ? 255 : 0},${Math.abs(toneShift) * 0.012})`;
    ctx.fillRect(x, 0, sw, 512);

    // Recessed vertical groove shadow
    ctx.fillStyle = grooveHex;
    ctx.fillRect(x, 0, 4, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x + 4, 0, 2, 512);

    // Batten rib bump
    bctx.fillStyle = '#383838';
    bctx.fillRect(x, 0, 4, 512);
    bctx.fillStyle = '#e4e4e4';
    bctx.fillRect(x + 12, 0, 6, 512);

    // Subtle vertical wood/metal brushing grain
    for (let g = 0; g < 18; g++) {
      const gx = x + ((g * 19 + i * 7) % (sw - 4)) + 2;
      ctx.fillStyle = g % 2 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.032)';
      ctx.fillRect(gx, 0, 1, 512);
    }
  }

  const map = trackTex(new THREE.CanvasTexture(c));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAniso);

  const bumpMap = trackTex(new THREE.CanvasTexture(bc));
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = Math.min(8, maxAniso);
  return { map, bumpMap };
}

/** Procedural warm cedar horizontal planks (wainscot, front facade, decks) */
function createCedarPlankTex(
  repeatX: number,
  repeatY: number,
  baseLight: string,
  baseDark: string,
  maxAniso: number,
  trackTex: TrackTex,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseLight;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, 512, 512);

  const rows = 10;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const gr = ctx.createLinearGradient(0, y, 0, y + rh);
    gr.addColorStop(0, r % 2 === 0 ? baseLight : baseDark);
    gr.addColorStop(0.55, r % 3 === 0 ? baseDark : baseLight);
    gr.addColorStop(1, baseDark);
    ctx.fillStyle = gr;
    ctx.fillRect(0, y, 512, rh);

    // Subtle organic wood fibers
    for (let s = 0; s < 16; s++) {
      const sy = y + ((s * 17 + r * 11) % (rh - 5)) + 2;
      ctx.strokeStyle = s % 2 === 0 ? 'rgba(65,34,14,0.14)' : 'rgba(255,220,175,0.10)';
      ctx.lineWidth = 1.2 + (s % 2) * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(170, sy + Math.sin(r + s) * 4, 340, sy - Math.cos(r + s) * 4, 512, sy);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(42,22,10,0.45)';
    ctx.fillRect(0, y, 512, 2.5);
    bctx.fillStyle = '#3c3c3c';
    bctx.fillRect(0, y, 512, 3);
  }

  const map = trackTex(new THREE.CanvasTexture(c));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAniso);

  const bumpMap = trackTex(new THREE.CanvasTexture(bc));
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = Math.min(8, maxAniso);
  return { map, bumpMap };
}

/** Procedural pebble & mulch texture for landscaped borders */
function createPebbleTex(maxAniso: number, trackTex: TrackTex): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#8b8780';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const px = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const py = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const x = Math.abs(px) * 256;
    const y = Math.abs(py) * 256;
    const r = 3.5 + (i % 5) * 1.6;
    const v = 135 + ((i * 29) % 85);
    ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.78, (i * 1.1) % Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = trackTex(new THREE.CanvasTexture(c));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(4, maxAniso);
  return t;
}

/** Scenic warm village/mountain TV broadcast canvas texture */
function createTvScreenTex(trackTex: TrackTex): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 288);
  const g = ctx.createLinearGradient(0, 0, 0, 288);
  g.addColorStop(0, '#3a78a8');
  g.addColorStop(0.5, '#e8b97c');
  g.addColorStop(0.75, '#7c9a4d');
  g.addColorStop(1, '#3b5728');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 288);
  // Distant hills
  ctx.fillStyle = '#48685c';
  ctx.beginPath();
  ctx.moveTo(0, 170);
  ctx.quadraticCurveTo(130, 100, 250, 152);
  ctx.quadraticCurveTo(380, 92, 512, 146);
  ctx.lineTo(512, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();
  // Warm golden terrace sun
  ctx.fillStyle = 'rgba(255,244,198,0.92)';
  ctx.beginPath();
  ctx.arc(256, 112, 34, 0, Math.PI * 2);
  ctx.fill();
  // Subtle broadcast lower third bar
  ctx.fillStyle = 'rgba(20,24,28,0.72)';
  ctx.fillRect(28, 226, 260, 38);
  ctx.fillStyle = '#e5a94e';
  ctx.fillRect(28, 226, 6, 38);
  ctx.fillStyle = '#f5f2ea';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('DESA ERBEA TV', 46, 251);
  const t = trackTex(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Studio ERBEA PC editing screen textures (clean warm creative workspace UI) */
function createPcScreenTex(isMain: boolean, trackTex: TrackTex): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 288);
  ctx.fillStyle = '#1c2128';
  ctx.fillRect(0, 0, 512, 288);
  ctx.fillStyle = '#262d36';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillStyle = '#d89b48';
  ctx.fillRect(14, 8, 92, 10);
  if (isMain) {
    // 3D viewport + video timeline
    const vg = ctx.createLinearGradient(88, 36, 408, 198);
    vg.addColorStop(0, '#305c7a');
    vg.addColorStop(1, '#557d4d');
    ctx.fillStyle = vg;
    ctx.fillRect(88, 36, 324, 156);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.strokeRect(88, 36, 324, 156);
    // Sidebar inspector
    ctx.fillStyle = '#232a32';
    ctx.fillRect(420, 36, 84, 156);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3e4a59' : '#d89b48';
      ctx.fillRect(430, 50 + i * 20, 62, 8);
    }
    // Left layers list
    ctx.fillStyle = '#232a32';
    ctx.fillRect(8, 36, 72, 156);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#485566';
      ctx.fillRect(16, 48 + i * 24, 54, 10);
    }
    // Editing timeline
    ctx.fillStyle = '#14181e';
    ctx.fillRect(8, 200, 496, 78);
    ctx.fillStyle = '#4e9178';
    ctx.fillRect(24, 214, 180, 16);
    ctx.fillRect(214, 214, 140, 16);
    ctx.fillStyle = '#c98842';
    ctx.fillRect(62, 238, 260, 14);
    ctx.fillStyle = '#6c8ba8';
    ctx.fillRect(120, 258, 210, 12);
    ctx.fillStyle = '#f2d084';
    ctx.fillRect(198, 202, 2, 74);
  } else {
    // Audio waveform & script monitor
    ctx.fillStyle = '#232a32';
    ctx.fillRect(16, 40, 232, 232);
    ctx.fillStyle = '#232a32';
    ctx.fillRect(264, 40, 232, 232);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i === 0 ? '#e5aa52' : '#7b8794';
      ctx.fillRect(32, 60 + i * 20, 140 + ((i * 37) % 58), 7);
    }
    ctx.strokeStyle = '#68a68e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x < 200; x += 6) {
      const y = 156 + Math.sin(x * 0.14) * (18 + (x % 30));
      if (x === 0) ctx.moveTo(280 + x, y);
      else ctx.lineTo(280 + x, y);
    }
    ctx.stroke();
  }
  const t = trackTex(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Front-loader washer glass drum texture */
function createWasherDrumTex(trackTex: TrackTex): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  g.addColorStop(0, '#182026');
  g.addColorStop(0.55, '#3b4a56');
  g.addColorStop(0.82, '#627382');
  g.addColorStop(1, '#1d242a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(200,220,235,0.22)';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * 68, 128 + Math.sin(a) * 68, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = trackTex(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Neutral warm interior woven rug texture */
function createModernRugTex(trackTex: TrackTex): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#ddd3c4';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(92,78,64,0.32)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 220, 220);
  ctx.strokeStyle = 'rgba(138,116,92,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(28, 36 + i * 17);
    ctx.lineTo(228, 36 + i * 17);
    ctx.stroke();
  }
  const t = trackTex(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createModernHomeMaterials(
  maxAniso: number,
  trackMat: TrackMat,
  trackTex: TrackTex,
): ModernHomeMaterials {
  const siding = createVerticalSidingTex('#30363e', '#1a1e24', 2.4, 1.0, maxAniso, trackTex);
  const roofSiding = createVerticalSidingTex('#262c33', '#15191e', 3.4, 1.8, maxAniso, trackTex);
  const cedarWall = createCedarPlankTex(2.2, 1.6, '#b97e4a', '#956034', maxAniso, trackTex);
  const cedarDeckTex = createCedarPlankTex(2.6, 2.2, '#a9703f', '#835129', maxAniso, trackTex);
  const pebbleTex = createPebbleTex(maxAniso, trackTex);
  const tvTex = createTvScreenTex(trackTex);
  const pcMainTex = createPcScreenTex(true, trackTex);
  const pcSideTex = createPcScreenTex(false, trackTex);
  const drumTex = createWasherDrumTex(trackTex);
  const rugTex = createModernRugTex(trackTex);

  const windowGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffefc9,
      emissive: 0xffc97a,
      emissiveIntensity: 0.14,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const sconceGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffc46b,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    }),
  );

  const lampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff1cc,
      emissive: 0xffc970,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    }),
  );

  const tvScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tvTex,
      emissive: 0xffffff,
      emissiveMap: tvTex,
      emissiveIntensity: 0.42,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const pcScreenMainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pcMainTex,
      emissive: 0xffffff,
      emissiveMap: pcMainTex,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.1,
    }),
  );

  const pcScreenSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pcSideTex,
      emissive: 0xffffff,
      emissiveMap: pcSideTex,
      emissiveIntensity: 0.52,
      roughness: 0.22,
      metalness: 0.1,
    }),
  );

  const softboxGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8ec,
      emissive: 0xffe4b8,
      emissiveIntensity: 0.68,
      roughness: 0.4,
      side: THREE.DoubleSide,
    }),
  );

  return {
    charcoalSiding: trackMat(
      new THREE.MeshStandardMaterial({
        map: siding.map,
        bumpMap: siding.bumpMap,
        bumpScale: 0.032,
        roughness: 0.62,
        metalness: 0.22,
      }),
    ),
    charcoalRoof: trackMat(
      new THREE.MeshStandardMaterial({
        map: roofSiding.map,
        bumpMap: roofSiding.bumpMap,
        bumpScale: 0.04,
        roughness: 0.46,
        metalness: 0.42,
      }),
    ),
    blackTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d2126,
        roughness: 0.38,
        metalness: 0.58,
      }),
    ),
    cedarPlank: trackMat(
      new THREE.MeshStandardMaterial({
        map: cedarWall.map,
        bumpMap: cedarWall.bumpMap,
        bumpScale: 0.025,
        roughness: 0.68,
        metalness: 0.02,
      }),
    ),
    cedarDeck: trackMat(
      new THREE.MeshStandardMaterial({
        map: cedarDeckTex.map,
        bumpMap: cedarDeckTex.bumpMap,
        bumpScale: 0.028,
        roughness: 0.72,
        metalness: 0.02,
      }),
    ),
    cedarDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c3c24,
        roughness: 0.74,
        metalness: 0.02,
      }),
    ),
    plasterWarm: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xede5d7,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    concreteStone: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9b9892,
        roughness: 0.88,
        metalness: 0.02,
      }),
    ),
    tileFloor: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd8d3ca,
        roughness: 0.42,
        metalness: 0.06,
      }),
    ),
    glassClear: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbe0eb,
        roughness: 0.08,
        metalness: 0.14,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
    glassRailing: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd8ebf2,
        roughness: 0.1,
        metalness: 0.12,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
    windowGlowMat,
    sconceGlowMat,
    lampGlowMat,
    linenOat: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd8ccb8, roughness: 0.92, metalness: 0.0 }),
    ),
    linenWhite: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.9, metalness: 0.0 }),
    ),
    blanketSage: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6f8473, roughness: 0.92, metalness: 0.0 }),
    ),
    blanketTerracotta: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb6715b, roughness: 0.92, metalness: 0.0 }),
    ),
    blanketMustard: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc39246, roughness: 0.92, metalness: 0.0 }),
    ),
    stainless: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb7bdc2, roughness: 0.3, metalness: 0.82 }),
    ),
    fridgeCharcoal: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b4149, roughness: 0.36, metalness: 0.58 }),
    ),
    washerWhite: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeaeae6, roughness: 0.32, metalness: 0.15 }),
    ),
    washerDrumMat: trackMat(
      new THREE.MeshStandardMaterial({ map: drumTex, roughness: 0.18, metalness: 0.65 }),
    ),
    porcelain: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.18, metalness: 0.04 }),
    ),
    chrome: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd0d6dc, roughness: 0.18, metalness: 0.9 }),
    ),
    mirror: trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcad6dc, roughness: 0.06, metalness: 0.92 }),
    ),
    tvScreenMat,
    pcScreenMainMat,
    pcScreenSideMat,
    cameraLensGlass: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x162430, roughness: 0.08, metalness: 0.85 }),
    ),
    softboxGlowMat,
    pebbleBedMat: trackMat(
      new THREE.MeshStandardMaterial({ map: pebbleTex, roughness: 0.92, metalness: 0.0 }),
    ),
    mulchMat: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4f3b2a, roughness: 0.98, metalness: 0.0 }),
    ),
    rugMat: trackMat(
      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94, metalness: 0.0 }),
    ),
    clothColors: [
      trackMat(new THREE.MeshStandardMaterial({ color: 0xd9cbb4, roughness: 0.92, side: THREE.DoubleSide })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x4b6a7a, roughness: 0.92, side: THREE.DoubleSide })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xb8755d, roughness: 0.92, side: THREE.DoubleSide })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x6f8470, roughness: 0.92, side: THREE.DoubleSide })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xbe9a52, roughness: 0.92, side: THREE.DoubleSide })),
    ],
    setAtmosphere(wSiang: number, wSore: number, wMalam: number) {
      windowGlowMat.emissiveIntensity = wSiang * 0.08 + wSore * 0.9 + wMalam * 1.65;
      windowGlowMat.opacity = wSiang * 0.16 + wSore * 0.36 + wMalam * 0.48;
      sconceGlowMat.emissiveIntensity = wSiang * 0.15 + wSore * 1.65 + wMalam * 2.4;
      lampGlowMat.emissiveIntensity = wSiang * 0.35 + wSore * 1.35 + wMalam * 2.1;
      softboxGlowMat.emissiveIntensity = wSiang * 0.45 + wSore * 0.95 + wMalam * 1.35;
      tvScreenMat.emissiveIntensity = wSiang * 0.32 + wSore * 0.56 + wMalam * 0.78;
      pcScreenMainMat.emissiveIntensity = wSiang * 0.45 + wSore * 0.65 + wMalam * 0.85;
      pcScreenSideMat.emissiveIntensity = wSiang * 0.42 + wSore * 0.62 + wMalam * 0.8;
    },
  };
}

/** Tall 2-door satin-charcoal modern refrigerator (kulkas) rooted at y = 0, facing +Z */
export function buildKulkas(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  // Feet
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 8));
  ([[-0.3, -0.26], [0.3, -0.26], [-0.3, 0.26], [0.3, 0.26]] as const).forEach(([fx, fz]) => {
    addM(g, footGeo, mm.blackTrim, fx, 0.02, fz);
  });
  // Main insulated body
  addM(g, createBevelShape(roundedRectShape(0.74, 0.62, 0.03), 1.72, 0.02, trackGeo), mm.fridgeCharcoal, 0, 0.92, -0.02, Math.PI / 2, 0, 0);
  // Upper fridge door & lower freezer door
  addM(g, createBevelShape(roundedRectShape(0.7, 1.06, 0.025), 0.06, 0.014, trackGeo), mm.stainless, 0, 1.24, 0.32);
  addM(g, createBevelShape(roundedRectShape(0.7, 0.58, 0.025), 0.06, 0.014, trackGeo), mm.stainless, 0, 0.38, 0.32);
  // Door gap seam
  addM(g, trackGeo(new THREE.BoxGeometry(0.72, 0.022, 0.08)), mm.blackTrim, 0, 0.69, 0.32);
  // Ice/water dispenser inset
  addM(g, trackGeo(new THREE.BoxGeometry(0.18, 0.26, 0.03)), mm.blackTrim, -0.14, 1.2, 0.355);
  // Slim vertical handles
  addM(g, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8)), mm.blackTrim, 0.27, 1.15, 0.38);
  addM(g, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8)), mm.blackTrim, 0.27, 0.48, 0.38);
  return g;
}

/** Modern front-loading washing machine (mesin cuci) rooted at y = 0, facing +Z */
export function buildMesinCuci(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  // Cabinet body
  addM(g, createBevelShape(roundedRectShape(0.62, 0.6, 0.03), 0.84, 0.018, trackGeo), mm.washerWhite, 0, 0.43, 0, Math.PI / 2, 0, 0);
  // Control panel fascia
  addM(g, trackGeo(new THREE.BoxGeometry(0.58, 0.14, 0.03)), mm.fridgeCharcoal, 0, 0.76, 0.305);
  // Detergent drawer
  addM(g, trackGeo(new THREE.BoxGeometry(0.16, 0.09, 0.035)), mm.washerWhite, -0.18, 0.76, 0.312);
  // Rotary dial & subtle LED strip
  addM(g, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 14)), mm.chrome, 0.02, 0.76, 0.328, Math.PI / 2, 0, 0);
  addM(g, trackGeo(new THREE.BoxGeometry(0.14, 0.04, 0.02)), mm.pcScreenSideMat, 0.18, 0.76, 0.318);
  // Porthole outer ring + glass drum face
  addM(g, trackGeo(new THREE.TorusGeometry(0.195, 0.028, 10, 24)), mm.blackTrim, 0, 0.41, 0.315);
  addM(g, trackGeo(new THREE.CircleGeometry(0.182, 22)), mm.washerDrumMat, 0, 0.41, 0.322);
  return g;
}

/** Modern low cedar TV console + slim flat-screen TV rooted at y = 0, facing +Z */
export function buildTvConsole(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  width = 1.48,
): THREE.Group {
  const g = new THREE.Group();
  // Slim tapered legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.014, 0.18, 8));
  ([[-width * 0.42, -0.15], [width * 0.42, -0.15], [-width * 0.42, 0.15], [width * 0.42, 0.15]] as const).forEach(([lx, lz]) => {
    addM(g, legGeo, mm.blackTrim, lx, 0.09, lz);
  });
  // Console body
  addM(g, createBevelShape(roundedRectShape(width, 0.4, 0.03), 0.34, 0.015, trackGeo), mm.cedarPlank, 0, 0.34, 0, Math.PI / 2, 0, 0);
  // Center divider dark trim
  addM(g, trackGeo(new THREE.BoxGeometry(width * 0.94, 0.22, 0.02)), mm.blackTrim, 0, 0.34, 0.205);
  // Minimalist TV stand & panel
  const tvW = Math.min(1.22, width * 0.84);
  const tvH = tvW * 0.56;
  addM(g, trackGeo(new THREE.BoxGeometry(0.28, 0.024, 0.16)), mm.blackTrim, 0, 0.54, 0);
  addM(g, trackGeo(new THREE.BoxGeometry(0.06, 0.14, 0.04)), mm.blackTrim, 0, 0.6, -0.02);
  addM(g, trackGeo(new THREE.BoxGeometry(tvW, tvH, 0.045)), mm.blackTrim, 0, 0.67 + tvH * 0.5, -0.01);
  addM(g, trackGeo(new THREE.PlaneGeometry(tvW - 0.06, tvH - 0.06)), mm.tvScreenMat, 0, 0.67 + tvH * 0.5, 0.016);
  // Compact soundbar
  addM(g, trackGeo(new THREE.BoxGeometry(0.56, 0.048, 0.065)), mm.blackTrim, 0, 0.555, 0.11);
  return g;
}

/** Modern foldable steel & cedar drying rack (tempat jemur baju) with draped cloth sheets, rooted at y = 0 */
export function buildJemuranBaju(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  rotY = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = rotY;
  const rackW = 1.68;
  const legH = 1.38;
  // A-frame matte black legs on left & right
  ([-rackW * 0.5, rackW * 0.5] as const).forEach((sx) => {
    const legA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.01, -0.34),
      new THREE.Vector3(sx, legH, 0),
      new THREE.Vector3(sx, 0.01, 0.34),
    ]);
    addM(g, trackGeo(new THREE.TubeGeometry(legA, 8, 0.018, 8, false)), mm.blackTrim);
    // Stabilizer crossbar
    addM(g, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 8)), mm.blackTrim, sx, 0.52, 0, Math.PI / 2, 0, 0);
  });
  // Top cedar bar + two lower stainless drying rods
  addM(g, trackGeo(new THREE.CylinderGeometry(0.022, 0.022, rackW + 0.18, 10)), mm.cedarPlank, 0, legH, 0, 0, 0, Math.PI / 2);
  ([-0.14, 0.14] as const).forEach((rz) => {
    addM(g, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, rackW, 8)), mm.stainless, 0, 1.12, rz, 0, 0, Math.PI / 2);
  });

  // Draped folded garments/towels with subtle organic sway curve
  const buildGarmentGeo = (w: number, drop: number, flare: number) => {
    const segY = 5;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let side = 0; side < 2; side++) {
      const zSign = side === 0 ? 1 : -1;
      for (let i = 0; i <= segY; i++) {
        const t = i / segY;
        const y = legH - t * drop;
        const z = zSign * (0.028 + Math.sin(t * Math.PI * 0.65) * 0.045 + t * flare);
        const hw = w * 0.5 * (1 + t * 0.05);
        pos.push(-hw, y, z, hw, y, z);
        uv.push(0, t, 1, t);
      }
      const base = side * (segY + 1) * 2;
      for (let i = 0; i < segY; i++) {
        const a = base + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return trackGeo(geo);
  };

  const garments: Array<[number, number, number, number, number]> = [
    [-0.56, 0.32, 0.58, 0.04, 0],
    [-0.18, 0.36, 0.66, 0.02, 1],
    [0.24, 0.34, 0.54, 0.05, 2],
    [0.6, 0.28, 0.62, 0.03, 3],
  ];
  garments.forEach(([gx, gw, drop, flare, ci]) => {
    const geo = buildGarmentGeo(gw, drop, flare);
    addM(g, geo, mm.clothColors[ci % mm.clothColors.length], gx, 0, 0, 0, 0, 0, true, true);
    // Wooden hanger bar clip accent
    addM(g, trackGeo(new THREE.BoxGeometry(0.025, 0.045, 0.068)), mm.cedarDark, gx, legH + 0.015, 0);
  });

  // Woven laundry basket sitting beside the rack
  const basketPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.22, 0.34),
    new THREE.Vector2(0.17, 0.03),
    new THREE.Vector2(0, 0.03),
  ];
  addM(g, trackGeo(new THREE.LatheGeometry(basketPts, 14)), mm.cedarPlank, -rackW * 0.5 - 0.32, 0, 0.08);
  return g;
}

/** Cozy modern linen 2-seater sofa with throw pillows rooted at y = 0, facing +Z */
export function buildModernSofa(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  width = 1.68,
): THREE.Group {
  const g = new THREE.Group();
  // Legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.018, 0.16, 8));
  ([[-width * 0.44, -0.32], [width * 0.44, -0.32], [-width * 0.44, 0.32], [width * 0.44, 0.32]] as const).forEach(([lx, lz]) => {
    addM(g, legGeo, mm.cedarDark, lx, 0.08, lz);
  });
  // Base deck + seat cushions
  addM(g, createBevelShape(roundedRectShape(width, 0.78, 0.05), 0.14, 0.02, trackGeo), mm.cedarDark, 0, 0.21, 0, Math.PI / 2, 0, 0);
  addM(g, createBevelShape(roundedRectShape(width - 0.22, 0.7, 0.06), 0.16, 0.03, trackGeo), mm.linenOat, 0, 0.36, 0.03, Math.PI / 2, 0, 0);
  // Backrest & arms
  addM(g, createBevelShape(roundedRectShape(width - 0.18, 0.48, 0.06), 0.18, 0.03, trackGeo), mm.linenOat, 0, 0.62, -0.28, -0.1, 0, 0);
  ([-width * 0.5 + 0.09, width * 0.5 - 0.09] as const).forEach((ax) => {
    addM(g, createBevelShape(roundedRectShape(0.16, 0.76, 0.05), 0.38, 0.025, trackGeo), mm.linenOat, ax, 0.44, 0, Math.PI / 2, 0, 0);
  });
  // Throw pillows
  const pilGeo = trackGeo(new THREE.SphereGeometry(0.16, 10, 8));
  const p1 = addM(g, pilGeo, mm.blanketSage, -width * 0.32, 0.58, -0.16, 0.15, 0.3, 0.15);
  p1.scale.set(1.05, 1.0, 0.45);
  const p2 = addM(g, pilGeo, mm.blanketTerracotta, width * 0.32, 0.58, -0.16, 0.15, -0.28, -0.15);
  p2.scale.set(1.05, 1.0, 0.45);
  return g;
}

/** Platform cedar bed frame + headboard + crisp mattress + folded blanket + fluffy pillows, rooted at y = 0, facing +Z */
export function buildModernBed(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  width = 1.48,
  length = 1.98,
  blanketMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const bl = blanketMat ?? mm.blanketSage;
  // Cedar platform + slatted headboard
  addM(g, createBevelShape(roundedRectShape(width + 0.12, length + 0.12, 0.05), 0.18, 0.02, trackGeo), mm.cedarPlank, 0, 0.11, 0, Math.PI / 2, 0, 0);
  addM(g, createBevelShape(roundedRectShape(width + 0.16, 0.92, 0.05), 0.07, 0.018, trackGeo), mm.cedarDark, 0, 0.52, -length * 0.5 - 0.05);
  // Mattress
  addM(g, createBevelShape(roundedRectShape(width - 0.04, length - 0.04, 0.07), 0.18, 0.028, trackGeo), mm.linenWhite, 0, 0.3, 0, Math.PI / 2, 0, 0);
  // Folded blanket covering lower 60%
  addM(g, createBevelShape(roundedRectShape(width + 0.02, length * 0.58, 0.06), 0.21, 0.032, trackGeo), bl, 0, 0.32, length * 0.2, Math.PI / 2, 0, 0);
  // Fluffy pillows
  const count = width > 1.3 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const px = count === 2 ? (i === 0 ? -width * 0.24 : width * 0.24) : 0;
    const p = addM(g, trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), mm.linenOat, px, 0.44, -length * 0.34);
    p.scale.set(1.32, 0.44, 0.72);
  }
  return g;
}

/** Studio ERBEA PC desk, dual monitors, PC tower, keyboard, mouse & ergonomic chair, rooted at y = 0, facing +Z (user sits on +Z side) */
export function buildPcSetupAndDesk(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
): THREE.Group {
  const g = new THREE.Group();
  const deskW = 1.66;
  const deskD = 0.74;
  // Cedar desktop + matte black steel loop legs
  addM(g, createBevelShape(roundedRectShape(deskW, deskD, 0.035), 0.05, 0.015, trackGeo), mm.cedarPlank, 0, 0.74, 0, Math.PI / 2, 0, 0);
  ([-deskW * 0.44, deskW * 0.44] as const).forEach((lx) => {
    addM(g, trackGeo(new THREE.BoxGeometry(0.04, 0.72, deskD * 0.82)), mm.blackTrim, lx, 0.36, 0);
  });
  // Desk mat, keyboard & mouse
  addM(g, trackGeo(new THREE.BoxGeometry(0.76, 0.01, 0.3)), mm.fridgeCharcoal, -0.06, 0.77, 0.14);
  addM(g, trackGeo(new THREE.BoxGeometry(0.36, 0.018, 0.12)), mm.blackTrim, -0.1, 0.785, 0.13);
  addM(g, trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), mm.blackTrim, 0.2, 0.782, 0.14).scale.set(0.85, 0.55, 1.35);

  // Dual monitors angled neatly toward creator
  addM(g, trackGeo(new THREE.BoxGeometry(0.18, 0.02, 0.14)), mm.blackTrim, -0.1, 0.775, -0.18);
  addM(g, trackGeo(new THREE.BoxGeometry(0.036, 0.22, 0.03)), mm.blackTrim, -0.1, 0.89, -0.2);
  addM(g, trackGeo(new THREE.BoxGeometry(0.68, 0.38, 0.028)), mm.blackTrim, -0.1, 1.07, -0.17);
  addM(g, trackGeo(new THREE.PlaneGeometry(0.64, 0.34)), mm.pcScreenMainMat, -0.1, 1.07, -0.153);

  const sideMon = new THREE.Group();
  sideMon.position.set(0.45, 1.07, -0.1);
  sideMon.rotation.y = -0.34;
  addM(sideMon, trackGeo(new THREE.BoxGeometry(0.032, 0.22, 0.028)), mm.blackTrim, 0, -0.18, -0.02);
  addM(sideMon, trackGeo(new THREE.BoxGeometry(0.42, 0.36, 0.028)), mm.blackTrim, 0, 0, 0);
  addM(sideMon, trackGeo(new THREE.PlaneGeometry(0.38, 0.32)), mm.pcScreenSideMat, 0, 0, 0.017);
  g.add(sideMon);

  // Compact minimalist PC tower on left corner
  addM(g, createBevelShape(roundedRectShape(0.22, 0.44, 0.02), 0.42, 0.012, trackGeo), mm.blackTrim, -0.66, 0.99, -0.06, Math.PI / 2, 0, 0);
  addM(g, trackGeo(new THREE.PlaneGeometry(0.36, 0.38)), mm.glassClear, -0.548, 0.99, -0.06, 0, Math.PI / 2, 0);
  addM(g, trackGeo(new THREE.TorusGeometry(0.065, 0.01, 6, 16)), mm.lampGlowMat, -0.62, 1.04, 0.152);

  // Warm task desk lamp
  addM(g, trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.02, 10)), mm.cedarDark, -0.46, 0.775, 0.16);
  addM(g, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8)), mm.blackTrim, -0.46, 0.93, 0.14, 0.25, 0, 0);
  addM(g, trackGeo(new THREE.ConeGeometry(0.08, 0.1, 10, 1, true)), mm.blackTrim, -0.46, 1.08, 0.19, 0.35, 0, 0);
  addM(g, trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), mm.lampGlowMat, -0.46, 1.05, 0.19);

  // Ergonomic studio chair tucked in front (+Z)
  const chair = new THREE.Group();
  chair.position.set(-0.08, 0, 0.56);
  // 5-star caster base
  addM(chair, trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.32, 8)), mm.blackTrim, 0, 0.2, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    addM(chair, trackGeo(new THREE.BoxGeometry(0.032, 0.028, 0.26)), mm.blackTrim, Math.sin(a) * 0.13, 0.055, Math.cos(a) * 0.13, 0, a, 0);
  }
  addM(chair, createBevelShape(roundedRectShape(0.48, 0.46, 0.06), 0.07, 0.02, trackGeo), mm.fridgeCharcoal, 0, 0.44, 0, Math.PI / 2, 0, 0);
  addM(chair, createBevelShape(roundedRectShape(0.44, 0.54, 0.06), 0.055, 0.018, trackGeo), mm.fridgeCharcoal, 0, 0.78, 0.21, 0.12, 0, 0);
  g.add(chair);
  return g;
}

/** Studio tripod with mirrorless camera & lens hood + softbox light stand, rooted at y = 0 */
export function buildCameraTripodAndSoftbox(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
): THREE.Group {
  const g = new THREE.Group();
  // Camera tripod
  const tripod = new THREE.Group();
  const apexY = 1.24;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(a) * 0.05, apexY - 0.04, Math.cos(a) * 0.05),
      new THREE.Vector3(Math.sin(a) * 0.4, 0.01, Math.cos(a) * 0.4),
    ]);
    addM(tripod, trackGeo(new THREE.TubeGeometry(legCurve, 4, 0.015, 8, false)), mm.blackTrim);
    addM(tripod, trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 8)), mm.fridgeCharcoal, Math.sin(a) * 0.4, 0.012, Math.cos(a) * 0.4);
  }
  addM(tripod, trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 10)), mm.blackTrim, 0, apexY + 0.08, 0);
  // Camera body facing +Z (or rotated by caller)
  addM(tripod, createBevelShape(roundedRectShape(0.16, 0.1, 0.016), 0.09, 0.008, trackGeo), mm.blackTrim, 0, apexY + 0.23, 0);
  // EVF hump
  addM(tripod, trackGeo(new THREE.BoxGeometry(0.058, 0.036, 0.068)), mm.blackTrim, 0, apexY + 0.29, -0.01);
  // Cylindrical lens barrel + glass front element + hood
  addM(tripod, trackGeo(new THREE.CylinderGeometry(0.042, 0.04, 0.12, 14)), mm.fridgeCharcoal, 0, apexY + 0.23, 0.095, Math.PI / 2, 0, 0);
  addM(tripod, trackGeo(new THREE.CircleGeometry(0.036, 14)), mm.cameraLensGlass, 0, apexY + 0.23, 0.158);
  addM(tripod, trackGeo(new THREE.TorusGeometry(0.042, 0.006, 6, 14)), mm.chrome, 0, apexY + 0.23, 0.142);
  // Flip-out preview screen
  addM(tripod, trackGeo(new THREE.PlaneGeometry(0.085, 0.056)), mm.tvScreenMat, -0.115, apexY + 0.23, -0.015, 0, Math.PI, 0);
  g.add(tripod);

  // Softbox key light stand positioned slightly right/back
  const sb = new THREE.Group();
  sb.position.set(0.62, 0, -0.22);
  sb.rotation.y = -0.4;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const lCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0),
      new THREE.Vector3(Math.sin(a) * 0.34, 0.01, Math.cos(a) * 0.34),
    ]);
    addM(sb, trackGeo(new THREE.TubeGeometry(lCurve, 3, 0.011, 6, false)), mm.blackTrim);
  }
  addM(sb, trackGeo(new THREE.CylinderGeometry(0.014, 0.018, 1.48, 8)), mm.blackTrim, 0, 1.06, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.76, 0.05);
  head.rotation.x = 0.22;
  addM(head, trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.18)), mm.blackTrim, 0, 0, -0.09);
  addM(head, trackGeo(new THREE.PlaneGeometry(0.42, 0.3)), mm.softboxGlowMat, 0, 0, 0.004);
  sb.add(head);
  g.add(sb);
  return g;
}

/** Compact modern linear kitchenette (cabinets, stone counter, sink, faucet, cooktop), rooted at y = 0, facing +Z */
export function buildModernKitchenette(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  width = 1.9,
): THREE.Group {
  const g = new THREE.Group();
  // Base cabinet
  addM(g, createBevelShape(roundedRectShape(width, 0.58, 0.02), 0.82, 0.012, trackGeo), mm.cedarPlank, 0, 0.42, 0, Math.PI / 2, 0, 0);
  // Crisp stone countertop
  addM(g, createBevelShape(roundedRectShape(width + 0.06, 0.64, 0.02), 0.06, 0.01, trackGeo), mm.plasterWarm, 0, 0.86, 0, Math.PI / 2, 0, 0);
  // Handleless matte-black shadow strip
  addM(g, trackGeo(new THREE.BoxGeometry(width - 0.06, 0.03, 0.02)), mm.blackTrim, 0, 0.78, 0.295);
  // Sink basin + gooseneck faucet
  const sinkX = -width * 0.24;
  addM(g, trackGeo(new THREE.BoxGeometry(0.46, 0.025, 0.36)), mm.stainless, sinkX, 0.895, 0);
  addM(g, trackGeo(new THREE.BoxGeometry(0.38, 0.028, 0.28)), mm.fridgeCharcoal, sinkX, 0.897, 0);
  const fCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sinkX, 0.9, -0.18),
    new THREE.Vector3(sinkX, 1.18, -0.18),
    new THREE.Vector3(sinkX, 1.24, -0.06),
    new THREE.Vector3(sinkX, 1.12, -0.01),
  ]);
  addM(g, trackGeo(new THREE.TubeGeometry(fCurve, 10, 0.014, 8, false)), mm.chrome);
  // 2-burner glass induction cooktop
  const stoveX = width * 0.24;
  addM(g, trackGeo(new THREE.BoxGeometry(0.56, 0.018, 0.42)), mm.blackTrim, stoveX, 0.9, 0);
  ([-0.14, 0.14] as const).forEach((bx) => {
    addM(g, trackGeo(new THREE.TorusGeometry(0.085, 0.008, 6, 18)), mm.chrome, stoveX + bx, 0.912, 0, Math.PI / 2, 0, 0);
  });
  // Upper floating cedar shelf + mugs
  addM(g, createBevelShape(roundedRectShape(width * 0.85, 0.22, 0.02), 0.045, 0.008, trackGeo), mm.cedarDark, 0, 1.62, -0.18, Math.PI / 2, 0, 0);
  ([-0.32, -0.18, 0.22] as const).forEach((mx, i) => {
    addM(g, trackGeo(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 10)), i === 1 ? mm.blanketTerracotta : mm.porcelain, mx, 1.69, -0.16);
  });
  return g;
}

/** Modern WC bathroom fixture set (kloset duduk + cedar floating vanity sink + mirror), rooted at y = 0, facing +Z */
export function buildModernWcFixtures(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
): { toilet: THREE.Group; vanity: THREE.Group } {
  const toilet = new THREE.Group();
  addM(toilet, createBevelShape(roundedRectShape(0.4, 0.42, 0.05), 0.2, 0.015, trackGeo), mm.porcelain, 0, 0.56, -0.2);
  addM(toilet, trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.035, 10)), mm.chrome, 0, 0.78, -0.2);
  addM(toilet, trackGeo(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 14)), mm.porcelain, 0, 0.18, 0.05);
  addM(toilet, trackGeo(new THREE.CylinderGeometry(0.22, 0.17, 0.12, 16)), mm.porcelain, 0, 0.39, 0.09).scale.set(0.88, 1, 1.15);
  addM(toilet, trackGeo(new THREE.TorusGeometry(0.175, 0.03, 8, 18)), mm.porcelain, 0, 0.45, 0.09, Math.PI / 2, 0, 0);

  const vanity = new THREE.Group();
  addM(vanity, createBevelShape(roundedRectShape(0.68, 0.44, 0.03), 0.42, 0.015, trackGeo), mm.cedarPlank, 0, 0.56, 0, Math.PI / 2, 0, 0);
  addM(vanity, createBevelShape(roundedRectShape(0.72, 0.48, 0.03), 0.055, 0.012, trackGeo), mm.porcelain, 0, 0.8, 0, Math.PI / 2, 0, 0);
  addM(vanity, trackGeo(new THREE.CylinderGeometry(0.15, 0.12, 0.09, 14)), mm.porcelain, 0, 0.85, 0.02);
  addM(vanity, trackGeo(new THREE.CylinderGeometry(0.015, 0.016, 0.22, 8)), mm.chrome, 0, 0.94, -0.14);
  addM(vanity, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 8)), mm.chrome, 0, 1.03, -0.09, Math.PI / 2, 0, 0);
  addM(vanity, trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20)), mm.blackTrim, 0, 1.5, -0.2, Math.PI / 2, 0, 0);
  addM(vanity, trackGeo(new THREE.CircleGeometry(0.27, 20)), mm.mirror, 0, 1.5, -0.182);
  return { toilet, vanity };
}

/** Architectural up/down matte-black wall sconce (signature element from reference images!) */
export function buildWallSconce(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
): THREE.Group {
  const g = new THREE.Group();
  addM(g, trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.1)), mm.blackTrim, 0, 0, 0);
  addM(g, trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 10)), mm.sconceGlowMat, 0, 0.125, 0.015);
  addM(g, trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 10)), mm.sconceGlowMat, 0, -0.125, 0.015);
  return g;
}

/** Woven rattan round deck chair (inspired by il_1080xN) */
export function buildRoundDeckChair(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
): THREE.Group {
  const g = new THREE.Group();
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.015, 0.42, 8));
  ([[-0.22, -0.2], [0.22, -0.2], [-0.24, 0.2], [0.24, 0.2]] as const).forEach(([lx, lz]) => {
    addM(g, legGeo, mm.cedarDark, lx, 0.21, lz, lz * 0.25, 0, -lx * 0.25);
  });
  addM(g, trackGeo(new THREE.TorusGeometry(0.42, 0.042, 10, 22)), mm.cedarPlank, 0, 0.66, -0.05, -0.45, 0, 0);
  addM(g, trackGeo(new THREE.SphereGeometry(0.36, 14, 10)), mm.fridgeCharcoal, 0, 0.61, 0.02, -0.45, 0, 0).scale.set(1.06, 0.34, 1.02);
  addM(g, trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), mm.linenOat, 0, 0.68, -0.12).scale.set(1.2, 0.85, 0.45);
  return g;
}

// =============================================================================
// SHARED FAMILY PORTRAITS, HOUSE NAMEPLATES & ENTERTAINMENT / DINING PROPS
// =============================================================================

function drawStylizedFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  isFemale = false,
  withGlasses = false,
) {
  ctx.fillStyle = 'rgba(220, 118, 96, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx - 28 * scale, cy + 12 * scale, 12 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 28 * scale, cy + 12 * scale, 12 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  [-19, 19].forEach((ox) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx + ox * scale, cy - 2 * scale, 9.5 * scale, 10.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#231915';
    ctx.beginPath();
    ctx.ellipse(cx + ox * scale, cy - 1 * scale, 5.8 * scale, 7.2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + (ox - 2.2) * scale, cy - 4 * scale, 2.3 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = withGlasses ? '#5e554f' : '#2b1b14';
    ctx.lineWidth = (isFemale ? 3.0 : 3.6) * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + (ox - 10) * scale, cy - 17 * scale);
    ctx.quadraticCurveTo(cx + ox * scale, cy - 21 * scale, cx + (ox + 10) * scale, cy - 17 * scale);
    ctx.stroke();
  });

  if (withGlasses) {
    ctx.strokeStyle = '#332924';
    ctx.lineWidth = 3.2 * scale;
    ctx.strokeRect(cx - 33 * scale, cy - 13 * scale, 27 * scale, 20 * scale);
    ctx.strokeRect(cx + 6 * scale, cy - 13 * scale, 27 * scale, 20 * scale);
    ctx.beginPath();
    ctx.moveTo(cx - 6 * scale, cy - 4 * scale);
    ctx.lineTo(cx + 6 * scale, cy - 4 * scale);
    ctx.stroke();
  }

  ctx.strokeStyle = '#b45c4c';
  ctx.lineWidth = 3.4 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 16 * scale, cy + 20 * scale);
  ctx.quadraticCurveTo(cx, cy + 31 * scale, cx + 16 * scale, cy + 20 * scale);
  ctx.stroke();
}

function paintPortraitBackdrop(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, '#6aa0c8');
  sky.addColorStop(0.58, '#f0cfa0');
  sky.addColorStop(1, '#f8e1a6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 768, 540);

  const sunG = ctx.createRadialGradient(384, 195, 16, 384, 195, 180);
  sunG.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
  sunG.addColorStop(0.45, 'rgba(255, 216, 130, 0.45)');
  sunG.addColorStop(1, 'rgba(255, 195, 100, 0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, 768, 380);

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

  ctx.strokeStyle = 'rgba(255, 248, 232, 0.85)';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 754, 526);
}

/** Framed portrait of Nek Din & Wa Limah for Rumah Utama Desa */
export function createNekDinWaLimahPortraitTexture(trackTex: TrackTex): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 540);
  paintPortraitBackdrop(ctx);

  // NEK DIN (Left — cream singlet/koko vest, glasses, checkered sarung shoulder drape)
  ctx.fillStyle = '#e7dfd0';
  ctx.beginPath();
  ctx.ellipse(278, 438, 108, 118, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(386, 540);
  ctx.lineTo(170, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3b4a43';
  ctx.fillRect(245, 360, 66, 180);
  ctx.fillStyle = '#e7dfd0';
  ctx.fillRect(262, 360, 32, 180);
  ctx.fillStyle = '#d89d76';
  ctx.fillRect(256, 268, 44, 54);
  ctx.fillStyle = '#e2aa84';
  ctx.beginPath();
  ctx.ellipse(278, 224, 62, 68, 0, 0, Math.PI * 2);
  ctx.fill();
  // Silver short hair & warm smile
  ctx.fillStyle = '#cbc6be';
  ctx.beginPath();
  ctx.ellipse(278, 182, 60, 28, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  drawStylizedFace(ctx, 278, 226, 0.98, false, true);

  // WA LIMAH (Right — maroon kebaya, sanggul konde, gold brooch)
  ctx.fillStyle = '#732933';
  ctx.beginPath();
  ctx.ellipse(498, 442, 106, 112, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(604, 540);
  ctx.lineTo(392, 540);
  ctx.closePath();
  ctx.fill();
  // Gold selendang accent
  ctx.fillStyle = '#c8a35a';
  ctx.beginPath();
  ctx.moveTo(468, 344);
  ctx.lineTo(526, 344);
  ctx.lineTo(506, 428);
  ctx.lineTo(486, 428);
  ctx.closePath();
  ctx.fill();
  // Hair bun (sanggul) behind head
  ctx.fillStyle = '#3b3735';
  ctx.beginPath();
  ctx.arc(544, 212, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dfb08c';
  ctx.fillRect(478, 276, 40, 48);
  ctx.fillStyle = '#e6b793';
  ctx.beginPath();
  ctx.ellipse(498, 232, 58, 64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#534f4b';
  ctx.beginPath();
  ctx.ellipse(498, 190, 56, 26, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  drawStylizedFace(ctx, 498, 236, 0.94, true, false);

  ctx.fillStyle = 'rgba(34, 24, 18, 0.58)';
  ctx.fillRect(190, 486, 388, 36);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NEK DIN  ·  WA LIMAH', 384, 504);

  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Framed portrait of Bayu, Zezen & Risma for Rumah Bayu living room */
export function createBayuFamilyPortraitTexture(trackTex: TrackTex): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 540);
  paintPortraitBackdrop(ctx);

  // BAYU (Left)
  ctx.fillStyle = '#d4cab8';
  ctx.beginPath();
  ctx.ellipse(230, 430, 108, 128, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(338, 540);
  ctx.lineTo(122, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d69972';
  ctx.fillRect(208, 248, 44, 58);
  ctx.fillStyle = '#e5b08a';
  ctx.beginPath();
  ctx.ellipse(230, 206, 62, 70, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e1917';
  ctx.beginPath();
  ctx.ellipse(230, 152, 64, 34, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  drawStylizedFace(ctx, 230, 208, 1.0, false);

  // RISMA (Right)
  ctx.fillStyle = '#b97866';
  ctx.beginPath();
  ctx.ellipse(542, 438, 108, 118, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(650, 540);
  ctx.lineTo(434, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#cfbca6';
  ctx.beginPath();
  ctx.ellipse(542, 238, 86, 98, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0c7a5';
  ctx.beginPath();
  ctx.ellipse(542, 236, 58, 64, 0, 0, Math.PI * 2);
  ctx.fill();
  drawStylizedFace(ctx, 542, 238, 0.94, true);

  // ZEZEN (Center foreground)
  ctx.fillStyle = '#d99e26';
  ctx.beginPath();
  ctx.ellipse(384, 466, 86, 88, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(470, 540);
  ctx.lineTo(298, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#324d73';
  ctx.fillRect(322, 444, 124, 96);
  ctx.fillStyle = '#ecc09a';
  ctx.beginPath();
  ctx.ellipse(384, 322, 54, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e3624a';
  ctx.beginPath();
  ctx.ellipse(438, 286, 26, 9, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#284361';
  ctx.beginPath();
  ctx.ellipse(384, 280, 56, 36, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  drawStylizedFace(ctx, 384, 324, 0.9, false);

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

/** Framed portrait of Om Yek, Cek Dan, Dek Dun & Budi (Keluarga Adik Bayu) */
export function createOmYekFamilyPortraitTexture(trackTex: TrackTex): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(768, 540);
  paintPortraitBackdrop(ctx);

  // 1. OM YEK (Far Left — warm olive/khaki overshirt, beard hint)
  ctx.fillStyle = '#4c5f4e';
  ctx.beginPath();
  ctx.ellipse(148, 434, 88, 122, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(236, 540);
  ctx.lineTo(60, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8dfd0';
  ctx.fillRect(130, 340, 36, 200);
  ctx.fillStyle = '#d39770';
  ctx.fillRect(128, 250, 40, 54);
  ctx.fillStyle = '#dfaa83';
  ctx.beginPath();
  ctx.ellipse(148, 210, 54, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#201a17';
  ctx.beginPath();
  ctx.ellipse(148, 162, 56, 30, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  drawStylizedFace(ctx, 148, 212, 0.88, false);

  // 2. CEK DAN (Mid-Left — sporty crimson jersey, fade hair)
  ctx.fillStyle = '#b93832';
  ctx.beginPath();
  ctx.ellipse(310, 438, 84, 118, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(394, 540);
  ctx.lineTo(226, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#22262e';
  ctx.fillRect(292, 346, 36, 24);
  ctx.fillStyle = '#d89d76';
  ctx.fillRect(290, 260, 40, 50);
  ctx.fillStyle = '#e4ae88';
  ctx.beginPath();
  ctx.ellipse(310, 220, 52, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b1716';
  ctx.beginPath();
  ctx.ellipse(310, 174, 50, 26, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  drawStylizedFace(ctx, 310, 222, 0.84, false);

  // 3. BUDI (Far Right — white koko shirt + dark kopiah)
  ctx.fillStyle = '#f2ede3';
  ctx.beginPath();
  ctx.ellipse(618, 438, 84, 118, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(702, 540);
  ctx.lineTo(534, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#334d68';
  ctx.fillRect(606, 350, 24, 190);
  ctx.fillStyle = '#d99e78';
  ctx.fillRect(598, 260, 40, 50);
  ctx.fillStyle = '#e6b18b';
  ctx.beginPath();
  ctx.ellipse(618, 220, 52, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  // Black kopiah cap
  ctx.fillStyle = '#1d1f24';
  ctx.fillRect(574, 148, 88, 36);
  drawStylizedFace(ctx, 618, 224, 0.84, false);

  // 4. DEK DUN (Center-Right foreground — green striped tee)
  ctx.fillStyle = '#3b8c58';
  ctx.beginPath();
  ctx.ellipse(466, 470, 74, 86, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(540, 540);
  ctx.lineTo(392, 540);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(410, 428, 112, 11);
  ctx.fillRect(402, 462, 128, 11);
  ctx.fillStyle = '#eab993';
  ctx.beginPath();
  ctx.ellipse(466, 314, 48, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#201a17';
  ctx.beginPath();
  ctx.ellipse(466, 274, 48, 22, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  drawStylizedFace(ctx, 466, 316, 0.8, false);

  ctx.fillStyle = 'rgba(34, 24, 18, 0.58)';
  ctx.fillRect(140, 486, 488, 36);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OM YEK  ·  CEK DAN  ·  DEK DUN  ·  BUDI', 384, 504);

  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Architectural cedar/charcoal wooden house nameplate sign (wall-mounted or freestanding on posts) */
export function buildHouseNameplate(
  title: string,
  subtitle: string,
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  trackTex: TrackTex,
  opts?: { width?: number; height?: number; freestanding?: boolean; postHeight?: number; darkBg?: boolean },
): THREE.Group {
  const width = opts?.width ?? 1.85;
  const height = opts?.height ?? 0.52;
  const darkBg = opts?.darkBg ?? true;
  const [c, ctx] = makeCanvas(768, 220);

  ctx.fillStyle = darkBg ? '#1e2228' : '#efe3cc';
  ctx.fillRect(0, 0, 768, 220);
  ctx.strokeStyle = darkBg ? '#c89b63' : '#5e432d';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 740, 192);
  ctx.strokeStyle = darkBg ? 'rgba(200,155,99,0.45)' : 'rgba(94,67,45,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, 716, 168);

  ctx.fillStyle = darkBg ? '#f4e7cf' : '#261e18';
  const titleFontSize = title.length > 30 ? 31 : title.length > 24 ? 36 : 44;
  ctx.font = `700 ${titleFontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, subtitle ? 92 : 112, 690);

  if (subtitle) {
    ctx.fillStyle = darkBg ? '#d6b07a' : '#6c4f37';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, 384, 148, 690);
  }

  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const g = new THREE.Group();
  const boardY = opts?.freestanding ? (opts.postHeight ?? 1.25) : 0;

  if (opts?.freestanding) {
    const postH = boardY + height * 0.42;
    ([-width * 0.38, width * 0.38] as const).forEach((px) => {
      addM(g, trackGeo(new THREE.BoxGeometry(0.085, postH, 0.085)), mm.blackTrim, px, postH * 0.5, 0);
      addM(g, trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.14)), mm.cedarDark, px, 0.04, 0);
    });
  }

  addM(g, trackGeo(new THREE.BoxGeometry(width + 0.08, height + 0.08, 0.06)), mm.cedarDark, 0, boardY, 0);
  const faceMat = trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.08 }));
  addM(g, trackGeo(new THREE.PlaneGeometry(width, height)), faceMat, 0, boardY, 0.033);
  if (opts?.freestanding) {
    addM(g, trackGeo(new THREE.PlaneGeometry(width, height)), faceMat, 0, boardY, -0.033, 0, Math.PI, 0);
  }
  return g;
}

/** PlayStation 5 style vertical console + dual wireless controllers, rooted at y = 0 */
export function buildPlayStationSetup(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  trackMat: TrackMat,
): THREE.Group {
  const g = new THREE.Group();
  const matPsWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f3f7, roughness: 0.35, metalness: 0.08 }));
  const matPsGlow = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 1.35, roughness: 0.25 }),
  );
  // Vertical stand & sleek black core
  addM(g, trackGeo(new THREE.CylinderGeometry(0.075, 0.082, 0.02, 16)), mm.blackTrim, 0, 0.01, 0);
  addM(g, trackGeo(new THREE.BoxGeometry(0.068, 0.36, 0.22)), mm.blackTrim, 0, 0.19, 0);
  // Dual white sculpted side shells
  addM(g, trackGeo(new THREE.BoxGeometry(0.018, 0.38, 0.245)), matPsWhite, -0.042, 0.2, 0.005, 0, 0, 0.04);
  addM(g, trackGeo(new THREE.BoxGeometry(0.018, 0.38, 0.245)), matPsWhite, 0.042, 0.2, 0.005, 0, 0, -0.04);
  // Signature subtle blue power accent strips
  addM(g, trackGeo(new THREE.BoxGeometry(0.008, 0.2, 0.012)), matPsGlow, -0.032, 0.24, 0.112);
  addM(g, trackGeo(new THREE.BoxGeometry(0.008, 0.2, 0.012)), matPsGlow, 0.032, 0.24, 0.112);

  // Dual wireless controllers resting beside console
  ([0.16, 0.31] as const).forEach((cx, idx) => {
    const pad = new THREE.Group();
    pad.position.set(cx, 0.024, 0.05 + idx * 0.03);
    pad.rotation.y = idx === 0 ? -0.25 : 0.32;
    addM(pad, trackGeo(new THREE.BoxGeometry(0.115, 0.028, 0.065)), matPsWhite, 0, 0, 0);
    addM(pad, trackGeo(new THREE.BoxGeometry(0.036, 0.028, 0.052)), mm.blackTrim, 0, 0.004, 0.006);
    addM(pad, trackGeo(new THREE.BoxGeometry(0.028, 0.026, 0.068)), matPsWhite, -0.052, -0.002, 0.028, 0, 0.22, 0);
    addM(pad, trackGeo(new THREE.BoxGeometry(0.028, 0.026, 0.068)), matPsWhite, 0.052, -0.002, 0.028, 0, -0.22, 0);
    g.add(pad);
  });
  return g;
}

/** Matte-black floorstanding sound tower speaker, rooted at y = 0, facing +Z */
export function buildSoundTower(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  height = 1.02,
): THREE.Group {
  const g = new THREE.Group();
  const matRing = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.42, metalness: 0.65 }));
  addM(g, trackGeo(new THREE.BoxGeometry(0.32, 0.035, 0.3)), mm.blackTrim, 0, 0.0175, 0);
  addM(g, trackGeo(new THREE.BoxGeometry(0.25, height, 0.24)), mm.fridgeCharcoal, 0, 0.035 + height * 0.5, 0, 0, 0, 0, true, true);
  // 3 stacked driver cones (tweeter + mid + woofer)
  [
    { y: height * 0.82, r: 0.042 },
    { y: height * 0.56, r: 0.072 },
    { y: height * 0.27, r: 0.085 },
  ].forEach(({ y, r }) => {
    addM(g, trackGeo(new THREE.TorusGeometry(r, 0.011, 8, 18)), matRing, 0, 0.035 + y, 0.124);
    addM(g, trackGeo(new THREE.CylinderGeometry(r * 0.88, r * 0.5, 0.026, 16)), mm.blackTrim, 0, 0.035 + y, 0.116, Math.PI / 2, 0, 0);
  });
  return g;
}

/** Modern cedar dining table + chairs (4 or 6 seats), rooted at y = 0 */
export function buildDiningSet(
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  length = 1.85,
  depth = 0.92,
  seatsPerSide = 2,
): THREE.Group {
  const g = new THREE.Group();
  const topY = 0.75;
  addM(g, createBevelShape(roundedRectShape(length, depth, 0.06), 0.055, 0.015, trackGeo), mm.cedarPlank, 0, topY, 0, Math.PI / 2, 0, 0, true, true);
  const lx = length * 0.5 - 0.14;
  const lz = depth * 0.5 - 0.12;
  ([[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]] as const).forEach(([x, z]) => {
    addM(g, trackGeo(new THREE.BoxGeometry(0.055, topY, 0.055)), mm.blackTrim, x, topY * 0.5, z);
  });
  // Subtle ceramic centerpiece bowl
  addM(g, trackGeo(new THREE.CylinderGeometry(0.14, 0.09, 0.06, 14)), mm.porcelain, 0, topY + 0.055, 0);

  const buildChair = (x: number, z: number, ry: number) => {
    const ch = new THREE.Group();
    ch.position.set(x, 0, z);
    ch.rotation.y = ry;
    addM(ch, createBevelShape(roundedRectShape(0.42, 0.42, 0.04), 0.045, 0.01, trackGeo), mm.cedarDark, 0, 0.45, 0, Math.PI / 2, 0, 0);
    addM(ch, createBevelShape(roundedRectShape(0.42, 0.38, 0.04), 0.04, 0.01, trackGeo), mm.cedarPlank, 0, 0.74, -0.19);
    ([[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]] as const).forEach(([cx, cz]) => {
      addM(ch, trackGeo(new THREE.CylinderGeometry(0.02, 0.016, 0.44, 8)), mm.blackTrim, cx, 0.22, cz);
    });
    g.add(ch);
  };

  for (let i = 0; i < seatsPerSide; i++) {
    const ox = seatsPerSide === 1 ? 0 : -((seatsPerSide - 1) * 0.58) / 2 + i * 0.58;
    buildChair(ox, depth * 0.5 + 0.28, Math.PI);
    buildChair(ox, -depth * 0.5 - 0.28, 0);
  }
  return g;
}

