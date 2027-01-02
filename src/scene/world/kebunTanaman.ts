import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';
import { buildMicroDetailPack, buildStoneOrEarthPbr } from '../rendering/pbrWeathering';
import { registerCircleColliders, registerSoilMounds, type CircleCollider, type SoilMoundSpec } from './studioCollision';

export interface BuiltKebunTanaman {
  root: THREE.Group;
  animate: (dt: number, elapsed: number) => void;
}

const _obj = new THREE.Object3D();
const _color = new THREE.Color();

function finalizeInstanced(im: THREE.InstancedMesh, parent: THREE.Object3D, castShadow = true) {
  im.castShadow = castShadow;
  im.receiveShadow = true;
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.computeBoundingSphere();
  if (im.boundingSphere) im.boundingSphere.radius += 2.2;
  im.frustumCulled = true;
  parent.add(im);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function registerCanvasTex(
  c: HTMLCanvasElement,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) t.repeat.set(repeatX, repeatY);
  return trackTex(t);
}

function addSignboard(
  parent: THREE.Object3D,
  title: string,
  x: number,
  y: number,
  z: number,
  ry: number,
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  signColliders?: CircleCollider[],
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  if (signColliders) {
    signColliders.push({ x, z, r: 0.45 });
  }

  // Twin wooden stakes
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.045, 1.25, 8));
  ([-0.36, 0.36] as const).forEach((px) => {
    const post = new THREE.Mesh(postGeo, m.woodDark);
    post.position.set(px, 0.52, 0);
    post.castShadow = true;
    g.add(post);
  });

  // Wood board plank
  const boardGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.38, 0.04));
  const board = new THREE.Mesh(boardGeo, m.woodFurniture);
  board.position.set(0, 0.88, 0.02);
  board.castShadow = true;
  g.add(board);

  // Clean painted text canvas
  const [canvas, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = '#4a3420';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#2b1d12';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 96);

  const tex = registerCanvasTex(canvas, trackTex);
  const textMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.86,
      metalness: 0.0,
    }),
  );
  const textMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.88, 0.32)), textMat);
  textMesh.position.set(0, 0.88, 0.042);
  g.add(textMesh);
}

// ---------------------------------------------------------------------------
// PROCEDURAL CROP TEXTURE GENERATORS (matte, organic, zero external assets)
// ---------------------------------------------------------------------------

/** Netted/striped melon rind color texture */
function buildMelonRindTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#7c9a4d';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle longitudinal shading ribs
  for (let x = 0; x < 256; x += 32) {
    const g = ctx.createLinearGradient(x, 0, x + 32, 0);
    g.addColorStop(0, 'rgba(54,76,34,0.34)');
    g.addColorStop(0.5, 'rgba(176,196,120,0.22)');
    g.addColorStop(1, 'rgba(54,76,34,0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 32, 256);
  }
  // Fine corky netting lines typical of Indonesian rockmelon/melon
  ctx.strokeStyle = 'rgba(218, 212, 178, 0.42)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 85; i++) {
    const sx = ((i * 73) % 256);
    const sy = ((i * 41) % 256);
    const ang = ((i * 29) % 100) / 100 * Math.PI * 2;
    const len = 18 + (i % 5) * 9;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(
      sx + Math.cos(ang + 0.4) * len * 0.5,
      sy + Math.sin(ang + 0.4) * len * 0.5,
      sx + Math.cos(ang) * len,
      sy + Math.sin(ang) * len,
    );
    ctx.stroke();
  }
  return registerCanvasTex(c, trackTex);
}

/** Dry fibrous straw bed mat texture */
function buildStrawTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#a88952';
  ctx.fillRect(0, 0, 256, 256);
  const cols = ['#c4a468', '#967742', '#d2b478', '#7d6234'];
  for (let i = 0; i < 260; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const a = ((i * 37) % 100) / 100 * Math.PI;
    const l = 18 + (i % 7) * 6;
    ctx.strokeStyle = cols[i % cols.length];
    ctx.lineWidth = 1.6 + (i % 3) * 0.7;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * l * 0.5, y - Math.sin(a) * l * 0.5);
    ctx.lineTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5);
    ctx.stroke();
  }
  return registerCanvasTex(c, trackTex);
}

/** Segmented purplish-green sugarcane stalk texture with pale waxy nodes */
function buildSugarcaneTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  const base = ctx.createLinearGradient(0, 0, 128, 0);
  base.addColorStop(0, '#5a3142');
  base.addColorStop(0.45, '#7c4b5c');
  base.addColorStop(0.75, '#685140');
  base.addColorStop(1, '#5a3142');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 256);
  // Subtle vertical fibers
  ctx.fillStyle = 'rgba(255,245,220,0.06)';
  for (let x = 0; x < 128; x += 6) ctx.fillRect(x, 0, 2, 256);
  // Horizontal cane nodes (ruas tebu)
  for (let y = 24; y < 256; y += 38) {
    ctx.fillStyle = 'rgba(38,20,26,0.42)';
    ctx.fillRect(0, y - 3, 128, 4);
    ctx.fillStyle = '#b9a676';
    ctx.fillRect(0, y + 1, 128, 4);
    ctx.fillStyle = 'rgba(215,208,180,0.28)';
    ctx.fillRect(0, y + 5, 128, 6);
  }
  return registerCanvasTex(c, trackTex, 1, 2);
}

/** Subtle vertical pumpkin shading & speckling texture (white-tinted so instanceColor picks orange/green!) */
function buildPumpkinTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#e5e5e5';
  ctx.fillRect(0, 0, 256, 128);
  // 10 subtle dark rib creases aligning with geometric ribs
  const ribs = 10;
  for (let r = 0; r < ribs; r++) {
    const x0 = (r / ribs) * 256;
    const w = 256 / ribs;
    const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    g.addColorStop(0, 'rgba(90,90,90,0.46)');
    g.addColorStop(0.22, 'rgba(248,248,248,0.0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    g.addColorStop(0.78, 'rgba(248,248,248,0.0)');
    g.addColorStop(1, 'rgba(90,90,90,0.46)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, w, 128);
  }
  // Organic natural speckles
  for (let i = 0; i < 160; i++) {
    const x = (i * 67) % 256;
    const y = (i * 43) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130,120,100,0.18)' : 'rgba(255,250,235,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }
  return registerCanvasTex(c, trackTex);
}

/** Kernel-textured corn cob surface with green lower husk blending into warm golden kernels */
function buildCornCobTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  // Upper kernel area
  ctx.fillStyle = '#e0a932';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 86; y += 7) {
    for (let x = 0; x < 128; x += 8) {
      const shade = ((x * 7 + y * 13) % 3);
      ctx.fillStyle = shade === 0 ? '#f0c44d' : shade === 1 ? '#d79b24' : '#e6b23a';
      ctx.beginPath();
      ctx.ellipse(x + 4, y + 3.5, 3.1, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Natural overlapping green husk wrapping lower half of cob
  const g = ctx.createLinearGradient(0, 56, 0, 128);
  g.addColorStop(0, 'rgba(92,138,54,0.0)');
  g.addColorStop(0.28, 'rgba(96,144,56,0.94)');
  g.addColorStop(1, '#4b782c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 56, 128, 72);
  // Subtle husk leaf veins
  ctx.strokeStyle = 'rgba(46,78,24,0.38)';
  ctx.lineWidth = 1.5;
  for (let x = 8; x < 128; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 62);
    ctx.lineTo(x + (x % 28 === 8 ? 3 : -3), 128);
    ctx.stroke();
  }
  return registerCanvasTex(c, trackTex);
}

/** Bumpy cucumber skin with pale blossom-end mottling */
function buildCucumberTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#2c5b24');
  g.addColorStop(0.7, '#3c6e2f');
  g.addColorStop(1, '#688c48');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i++) {
    const x = (i * 41) % 128;
    const y = (i * 61) % 128;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(155,186,105,0.28)' : 'rgba(26,52,20,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return registerCanvasTex(c, trackTex);
}

/** Sweet potato mottled earthy purplish-brown skin */
function buildUbiTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#7b3948';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 110; i++) {
    const x = (i * 59) % 128;
    const y = (i * 37) % 128;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(104,68,42,0.42)' : i % 3 === 1 ? 'rgba(156,78,94,0.3)' : 'rgba(64,34,26,0.36)';
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + (i % 4), 2.5 + (i % 3), (i * 0.4) % Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return registerCanvasTex(c, trackTex);
}

// ---------------------------------------------------------------------------
// REALISTIC ORGANIC CROP GEOMETRY BUILDERS (zero pointy cones!)
// ---------------------------------------------------------------------------

/** Long gracefully arching leaves arranged in spiral tiers around a central stalk */
function createStalkLeavesGeo(
  leafCount: number,
  yStart: number,
  yEnd: number,
  length: number,
  width: number,
  droop: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const segs = 5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const vertsPerLeaf = (segs + 1) * 2;

  for (let l = 0; l < leafCount; l++) {
    const tH = leafCount > 1 ? l / (leafCount - 1) : 0.5;
    const yBase = yStart + (yEnd - yStart) * tH;
    const yaw = l * 2.39996 + 0.3; // golden-angle spiral for natural phyllotaxis
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const len = length * (0.86 + ((l * 17) % 5) * 0.06);
    const vBase = l * vertsPerLeaf;

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const out = t * len;
      const archY = Math.sin(t * Math.PI * 0.65) * len * 0.36 - t * t * droop;
      const w = width * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI * 0.88);
      const cx = sinY * out;
      const cz = cosY * out;
      positions.push(
        cx - cosY * w, yBase + archY, cz + sinY * w,
        cx + cosY * w, yBase + archY, cz - sinY * w,
      );
      uvs.push(0, t, 1, t);
    }
    for (let i = 0; i < segs; i++) {
      const a = vBase + i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Thin branching corn tassel plumes at the crown of a corn stalk (replaces solid cone) */
function createCornTasselGeo(
  yBase: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const segs = 3;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const branches = 5;
  const vertsPer = (segs + 1) * 2;

  for (let b = 0; b < branches; b++) {
    const yaw = b === 0 ? 0 : ((b - 1) / (branches - 1)) * Math.PI * 2 + 0.25;
    const isCenter = b === 0;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const reach = isCenter ? 0.02 : 0.18;
    const h = isCenter ? 0.34 : 0.24;
    const vBase = b * vertsPer;

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const out = t * reach + (t * t) * (isCenter ? 0.02 : 0.05);
      const y = yBase + t * h - t * t * (isCenter ? 0.0 : 0.08);
      const w = 0.015 * (1 - t * 0.65);
      const cx = sinY * out;
      const cz = cosY * out;
      positions.push(cx - cosY * w, y, cz + sinY * w, cx + cosY * w, y, cz - sinY * w);
      uvs.push(0, t, 1, t);
    }
    for (let i = 0; i < segs; i++) {
      const a = vBase + i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Natural blunt-tipped oval corn cob with partial husk profile */
function createCornCobGeo(trackGeo: <T extends THREE.BufferGeometry>(g: T) => T): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.026, 0.012),
    new THREE.Vector2(0.044, 0.06),
    new THREE.Vector2(0.044, 0.14),
    new THREE.Vector2(0.036, 0.205),
    new THREE.Vector2(0.02, 0.242),
    new THREE.Vector2(0.0, 0.252),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  geo.rotateZ(-0.42);
  geo.translate(0.052, 0.88, 0.02);
  return trackGeo(geo);
}

/** Realistic broad multi-leaf creeping vine cluster for melons, pumpkins, ubi & cucumber trellises */
function createBroadLeafClusterGeo(
  leafCount: number,
  radius: number,
  leafSize: number,
  height: number,
  tiltOut: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  // Each broad leaf is a sculpted 6-vertex rounded heart/spade silhouette (soft edges, zero jagged cones)
  const vertsPerLeaf = 7;

  for (let l = 0; l < leafCount; l++) {
    const yaw = (l / leafCount) * Math.PI * 2 + (l % 2) * 0.28;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const rOff = radius * (0.35 + ((l * 29) % 7) * 0.1);
    const yOff = height * (0.65 + (l % 3) * 0.22);
    const s = leafSize * (0.85 + (l % 3) * 0.12);
    const vBase = l * vertsPerLeaf;

    // Local rounded broad leaf coordinates: (lx = lateral, ly = slight cup/tilt, lz = outward)
    const localPts: Array<[number, number, number, number, number]> = [
      [0, 0, 0, 0.5, 0.0],                                      // 0 stem base
      [-s * 0.62, s * 0.08, s * 0.35, 0.05, 0.3],               // 1 left back lobe
      [-s * 0.56, s * 0.02 - s * tiltOut * 0.4, s * 0.9, 0.12, 0.72], // 2 left mid
      [0, -s * tiltOut * 0.65, s * 1.18, 0.5, 1.0],             // 3 rounded tip
      [s * 0.56, s * 0.02 - s * tiltOut * 0.4, s * 0.9, 0.88, 0.72],  // 4 right mid
      [s * 0.62, s * 0.08, s * 0.35, 0.95, 0.3],                // 5 right back lobe
      [0, s * 0.02, s * 0.58, 0.5, 0.52],                       // 6 center vein depression
    ];

    localPts.forEach(([lx, ly, lz, u, v]) => {
      const ox = lx * cosY + (rOff + lz) * sinY;
      const oz = -lx * sinY + (rOff + lz) * cosY;
      positions.push(ox, yOff + ly, oz);
      uvs.push(u, v);
    });

    // Fan triangles around center vein (6) so leaf has natural curved shading
    indices.push(
      vBase + 6, vBase + 0, vBase + 1,
      vBase + 6, vBase + 1, vBase + 2,
      vBase + 6, vBase + 2, vBase + 3,
      vBase + 6, vBase + 3, vBase + 4,
      vBase + 6, vBase + 4, vBase + 5,
      vBase + 6, vBase + 5, vBase + 0,
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Gently curved cucumber fruit hanging naturally */
function createCucumberGeo(trackGeo: <T extends THREE.BufferGeometry>(g: T) => T): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.015, -0.075, 0.008),
    new THREE.Vector3(0.008, -0.16, 0.016),
    new THREE.Vector3(-0.008, -0.22, 0.01),
  ]);
  const geo = new THREE.TubeGeometry(curve, 10, 0.026, 8, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = Math.min(1, Math.max(0, -v.y / 0.22));
    curve.getPoint(t, center);
    // Soft blunt rounded ends
    const taper = Math.sin(Math.min(1, Math.max(0.06, t)) * Math.PI) * 0.42 + 0.62;
    v.sub(center).multiplyScalar(taper).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Open 5-petal yellow cucumber flower (replaces solid cone) */
function createPetalFlowerGeo(trackGeo: <T extends THREE.BufferGeometry>(g: T) => T): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const petals = 5;
  for (let p = 0; p < petals; p++) {
    const yaw = (p / petals) * Math.PI * 2;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const vBase = p * 4;
    const pts: Array<[number, number, number]> = [
      [0, 0, 0],
      [-0.022, 0.012, 0.028],
      [0, 0.018, 0.052],
      [0.022, 0.012, 0.028],
    ];
    pts.forEach(([lx, ly, lz]) => {
      positions.push(lx * cosY + lz * sinY, ly, -lx * sinY + lz * cosY);
    });
    indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Sculpted 10-rib flattened pumpkin/kabocha geometry (authentic vertical grooves & top dimple) */
function createRibbedPumpkinGeo(
  radius: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 24, 14);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const horiz = Math.hypot(x, z) / radius;
    // 10 rounded organic pumpkin ribs deepest along the equator
    const rib = 1.0 + Math.cos(ang * 10) * 0.085 * horiz;
    // Flatten height and dimple poles naturally
    const ny = y / radius;
    const poleDimple = Math.pow(Math.abs(ny), 3.0) * 0.14 * radius * Math.sign(ny);
    pos.setXYZ(i, x * rib * 1.18, y * 0.72 - poleDimple, z * rib * 1.18);
  }
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Curved woody pumpkin stem */
function createCurvedStemGeo(trackGeo: <T extends THREE.BufferGeometry>(g: T) => T): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.1, 0),
    new THREE.Vector3(0.014, 0.165, 0.008),
    new THREE.Vector3(0.042, 0.21, 0.016),
  ]);
  return trackGeo(new THREE.TubeGeometry(curve, 6, 0.016, 6, false));
}

/** Natural tapered sweet potato tuber half-nested in soil */
function createUbiTuberGeo(trackGeo: <T extends THREE.BufferGeometry>(g: T) => T): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -0.105),
    new THREE.Vector2(0.024, -0.078),
    new THREE.Vector2(0.042, -0.02),
    new THREE.Vector2(0.04, 0.032),
    new THREE.Vector2(0.022, 0.078),
    new THREE.Vector2(0.0, 0.102),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  geo.rotateZ(Math.PI * 0.44);
  return trackGeo(geo);
}

/** Tender young corn sprout (tunas jagung muda 18–32 cm) with stem sheath & gracefully curved ribbon leaves */
function createCornSproutGeo(
  leafCount: number,
  stemH: number,
  leafLen: number,
  leafW: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const segs = 6;

  // Tender central curved stem sheath (tapered ribbon cross-plane)
  const addBlade = (yaw: number, yStart: number, length: number, archH: number, width: number, droop: number) => {
    const vBase = positions.length / 3;
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const out = t * length;
      const y = yStart + Math.sin(t * Math.PI * 0.72) * archH - t * t * droop;
      const w = width * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.78 + 0.16) * (1 - t * 0.85);
      const cx = sinY * out;
      const cz = cosY * out;
      positions.push(cx - cosY * w, y, cz + sinY * w, cx + cosY * w, y, cz - sinY * w);
      uvs.push(0, t, 1, t);
    }
    for (let i = 0; i < segs; i++) {
      const a = vBase + i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };

  // Emerging upright central shoot leaf
  addBlade(0.3, 0.0, stemH * 1.05, stemH * 0.88, leafW * 0.65, -0.02);
  addBlade(Math.PI + 0.3, 0.02, stemH * 0.72, stemH * 0.65, leafW * 0.55, 0.01);

  for (let l = 0; l < leafCount; l++) {
    const yaw = (l / leafCount) * Math.PI * 2 + (l % 2) * 0.42;
    const yStart = 0.04 + (l / leafCount) * stemH * 0.48;
    const len = leafLen * (0.82 + (l % 3) * 0.14);
    addBlade(yaw, yStart, len, len * 0.55, leafW, len * 0.44);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Realistic wet freshly-watered tilled soil color texture with damp dark clods & moisture gradient */
function buildWetSoilTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Dark rich volcanic moist loam base
  ctx.fillStyle = '#332014';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle moist darker center vs slightly lighter damp edges along bed
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, 'rgba(96, 67, 45, 0.35)');
  grad.addColorStop(0.22, 'rgba(42, 26, 15, 0.48)');
  grad.addColorStop(0.5, 'rgba(26, 15, 9, 0.62)');
  grad.addColorStop(0.78, 'rgba(42, 26, 15, 0.48)');
  grad.addColorStop(1.0, 'rgba(96, 67, 45, 0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Organic soil clods & humus crumb speckles
  let s = 4177;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rx = 2.5 + rand() * 9;
    const ry = 2.0 + rand() * 6.5;
    const shade = rand();
    ctx.fillStyle =
      shade < 0.35
        ? 'rgba(20, 12, 7, 0.55)'
        : shade < 0.7
          ? 'rgba(61, 39, 24, 0.46)'
          : 'rgba(84, 57, 36, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny damp sand grains & quartz flecks catching low sun
  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 0.7 + rand() * 1.4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(138, 108, 78, 0.32)' : 'rgba(18, 10, 6, 0.5)';
    ctx.fillRect(x, y, r, r);
  }
  return registerCanvasTex(c, trackTex, 2.5, 1.0);
}

/** Realistic galvanized weathered zinc texture for the village watering can (gembor) */
function buildZincCanTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#8b9499';
  ctx.fillRect(0, 0, 256, 256);
  let s = 919;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  // Spangle metallic crystal pattern of real galvanized tin
  for (let i = 0; i < 180; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const w = 8 + rand() * 24;
    const h = 6 + rand() * 18;
    const v = 115 + Math.floor(rand() * 55);
    ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 7}, 0.25)`;
    ctx.fillRect(x, y, w, h);
  }
  // Bottom soil splashes & faint damp rust patina near seams
  const botGrad = ctx.createLinearGradient(0, 175, 0, 256);
  botGrad.addColorStop(0, 'rgba(78, 56, 36, 0.0)');
  botGrad.addColorStop(1, 'rgba(68, 46, 28, 0.48)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 175, 256, 81);
  // Subtle water drip streaks
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = 'rgba(210, 224, 232, 0.14)';
    ctx.fillRect(rand() * 256, rand() * 120, 2, 50 + rand() * 90);
  }
  return registerCanvasTex(c, trackTex);
}

/** Realistic brass sprinkler rose texture with dark perforated pinholes */
function buildRoseHeadTex(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#9c7e42';
  ctx.fillRect(0, 0, 128, 128);
  const cx = 64;
  const cy = 64;
  ctx.fillStyle = '#1f1910';
  for (let r = 0; r <= 42; r += 10) {
    const count = r === 0 ? 1 : Math.floor((Math.PI * 2 * r) / 10);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return registerCanvasTex(c, trackTex);
}

/** Builds a detailed traditional Indonesian zinc watering can (gembor seng) grounded on a low wooden block */
function buildWateringCanProp(
  x: number,
  z: number,
  ry: number,
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): { group: THREE.Group; nozzleWorldOffset: THREE.Vector3 } {
  const group = new THREE.Group();
  group.name = 'GemborSeng';
  group.position.set(x, 0.0, z);
  group.rotation.y = ry;

  const zincTex = buildZincCanTex(trackTex);
  const roseTex = buildRoseHeadTex(trackTex);

  const matZinc = trackMat(
    new THREE.MeshStandardMaterial({
      map: zincTex,
      roughness: 0.42,
      metalness: 0.72,
      envMapIntensity: 0.65,
    }),
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa68545,
      roughness: 0.36,
      metalness: 0.78,
      envMapIntensity: 0.75,
    }),
  );
  const matRoseFace = trackMat(
    new THREE.MeshStandardMaterial({
      map: roseTex,
      roughness: 0.5,
      metalness: 0.65,
    }),
  );

  // Low flat wooden support plank grounded flush at y = 0 so tilted watering can rests realistically
  const plankGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.045, 0.34));
  const plank = new THREE.Mesh(plankGeo, m.woodAged);
  plank.position.set(0, 0.0225, 0);
  plank.castShadow = true;
  plank.receiveShadow = true;
  group.add(plank);

  // Short cradle wedge under the rear edge so tilt looks physically supported
  const wedgeGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.075, 0.28));
  const wedge = new THREE.Mesh(wedgeGeo, m.woodDark);
  wedge.position.set(-0.14, 0.08, 0);
  wedge.castShadow = true;
  wedge.receiveShadow = true;
  group.add(wedge);

  // Tilted can pivot resting cleanly on the plank & wedge
  const canPivot = new THREE.Group();
  canPivot.position.set(-0.02, 0.22, 0);
  canPivot.rotation.z = -0.26;
  group.add(canPivot);

  // Slightly oval/tapered galvanized cylinder body
  const bodyGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.145, 0.31, 20));
  const body = new THREE.Mesh(bodyGeo, matZinc);
  body.castShadow = true;
  body.receiveShadow = true;
  canPivot.add(body);

  // Top shoulder dome rim + filling aperture lip
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.135, 0.011, 8, 22));
  rimGeo.rotateX(Math.PI / 2);
  const topRim = new THREE.Mesh(rimGeo, matZinc);
  topRim.position.y = 0.155;
  canPivot.add(topRim);

  const botRimGeo = trackGeo(new THREE.TorusGeometry(0.145, 0.012, 8, 22));
  botRimGeo.rotateX(Math.PI / 2);
  const botRim = new THREE.Mesh(botRimGeo, matZinc);
  botRim.position.y = -0.15;
  canPivot.add(botRim);

  // Partial domed top hood covering front half of opening (real gembor detail)
  const capGeo = trackGeo(new THREE.CylinderGeometry(0.125, 0.135, 0.022, 18, 1, false, -Math.PI * 0.5, Math.PI));
  const cap = new THREE.Mesh(capGeo, matZinc);
  cap.position.set(0.0, 0.15, 0);
  cap.rotation.y = Math.PI * 0.5;
  canPivot.add(cap);

  // Long tapered spout emerging near bottom front
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, -0.09, 0),
    new THREE.Vector3(0.28, -0.01, 0),
    new THREE.Vector3(0.42, 0.08, 0),
  ]);
  const spoutGeo = trackGeo(new THREE.TubeGeometry(spoutCurve, 12, 0.028, 10, false));
  const spout = new THREE.Mesh(spoutGeo, matZinc);
  spout.castShadow = true;
  canPivot.add(spout);

  // Diagonal strengthening brace strut between upper body and spout
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6));
  const strut = new THREE.Mesh(strutGeo, matZinc);
  strut.position.set(0.21, 0.045, 0);
  strut.rotation.z = Math.PI * 0.36;
  canPivot.add(strut);

  // Flared brass rose sprinkler head (kepala gembor)
  const roseBodyGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.028, 0.068, 16));
  const rose = new THREE.Mesh(roseBodyGeo, matBrass);
  rose.position.set(0.448, 0.10, 0);
  rose.rotation.z = -Math.PI * 0.32;
  rose.castShadow = true;
  canPivot.add(rose);

  const roseFaceGeo = trackGeo(new THREE.CircleGeometry(0.054, 16));
  const roseFace = new THREE.Mesh(roseFaceGeo, matRoseFace);
  roseFace.position.set(0.478, 0.118, 0);
  roseFace.rotation.y = Math.PI * 0.5;
  roseFace.rotation.z = -Math.PI * 0.32;
  canPivot.add(roseFace);

  // Arched top carry handle
  const carryCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.145, 0),
    new THREE.Vector3(-0.08, 0.30, 0),
    new THREE.Vector3(0.05, 0.31, 0),
    new THREE.Vector3(0.11, 0.155, 0),
  ]);
  const carryGeo = trackGeo(new THREE.TubeGeometry(carryCurve, 14, 0.011, 8, false));
  const carry = new THREE.Mesh(carryGeo, matZinc);
  carry.castShadow = true;
  canPivot.add(carry);

  // Rear pouring loop handle
  const rearCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.13, 0.11, 0),
    new THREE.Vector3(-0.26, 0.06, 0),
    new THREE.Vector3(-0.26, -0.07, 0),
    new THREE.Vector3(-0.14, -0.12, 0),
  ]);
  const rearGeo = trackGeo(new THREE.TubeGeometry(rearCurve, 12, 0.011, 8, false));
  const rear = new THREE.Mesh(rearGeo, matZinc);
  rear.castShadow = true;
  canPivot.add(rear);

  // Compute approximate nozzle tip in world space relative to group origin
  const nozzleLocal = new THREE.Vector3(0.49, 0.105, 0).applyAxisAngle(
    new THREE.Vector3(0, 0, 1),
    canPivot.rotation.z,
  );
  nozzleLocal.add(canPivot.position);
  const nozzleWorldOffset = nozzleLocal.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);

  return { group, nozzleWorldOffset };
}


/**
 * COMPREHENSIVE AGRICULTURAL CROPS MODULE
 * 6 realistic Indonesian village vegetable & crop plots scaled logically to ~1.75m adult characters:
 * 1. Kebun Jagung (arching leaves, husked oval cobs, branching tassels)
 * 2. Kebun Tebu (segmented purplish-green stalks, arching leaf crowns)
 * 3. Kebun Timun (bamboo A-frames clad in climbing broad leaves, curved cucumbers, 5-petal flowers)
 * 4. Kebun Melon (netted matte melons on fibrous straw beds with creeping vine leaves)
 * 5. Kebun Ubi (low creeping broad-leaf vines with half-embedded mottled tubers)
 * 6. Kebun Labu (ribbed matte orange & green pumpkins with curved woody stems & sprawling leaves)
 */
export function buildKebunTanaman(
  parent: THREE.Object3D,
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): BuiltKebunTanaman {
  const root = new THREE.Group();
  root.name = 'AreaKebunPertanianLengkap';
  parent.add(root);

  // --- Shared procedural PBR packs (matte organic surfaces, zero plastic glare!) ---
  const soilBedPbr = buildStoneOrEarthPbr('#61442e', 4, 3, 1, trackTex, {
    moss: 0.18,
    strength: 4.6,
    minRough: 0.88,
    maxRough: 0.99,
    seed: 823,
  });
  const leafMicro = buildMicroDetailPack(4, 2, 2, trackTex, {
    basePeriod: 12,
    strength: 3.0,
    normalScale: 0.45,
    minRough: 0.8,
    maxRough: 0.94,
    seed: 1231,
  });
  const rindMicro = buildMicroDetailPack(4, 2, 2, trackTex, {
    basePeriod: 14,
    strength: 3.2,
    normalScale: 0.5,
    minRough: 0.74,
    maxRough: 0.92,
    seed: 1297,
  });

  const matBedSoil = trackMat(
    new THREE.MeshStandardMaterial({
      map: soilBedPbr.map,
      normalMap: soilBedPbr.normalMap,
      normalScale: soilBedPbr.normalScale,
      roughnessMap: soilBedPbr.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.08,
    }),
  );

  // Freshly watered wet soil pack (dark glossy volcanic loam catching sky speculars!)
  const wetSoilTex = buildWetSoilTex(trackTex);
  const wetSoilPbr = buildStoneOrEarthPbr('#2f1e12', 4, 3, 1, trackTex, {
    moss: 0.08,
    strength: 5.4,
    minRough: 0.18,
    maxRough: 0.56,
    seed: 941,
  });
  const matWetSoil = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: wetSoilTex,
      normalMap: wetSoilPbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: wetSoilPbr.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.42,
    }),
  );
  const matDampSoil = trackMat(
    new THREE.MeshStandardMaterial({
      map: wetSoilTex,
      color: 0xbda38a,
      normalMap: wetSoilPbr.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.62,
      metalness: 0.0,
      envMapIntensity: 0.18,
    }),
  );
  const matFurrowWater = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x362d20,
      roughness: 0.09,
      metalness: 0.08,
      transmission: 0.0,
      transparent: true,
      opacity: 0.68,
      reflectivity: 0.85,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.78,
    }),
  );
  const matWaterDrop = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9eef8,
      roughness: 0.08,
      metalness: 0.0,
      transparent: true,
      opacity: 0.72,
      envMapIntensity: 0.85,
    }),
  );
  const matRippleRing = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe6f4fb,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const melonTex = buildMelonRindTex(trackTex);
  const strawTex = buildStrawTex(trackTex);
  const sugarcaneTex = buildSugarcaneTex(trackTex);
  const pumpkinTex = buildPumpkinTex(trackTex);
  const cornCobTex = buildCornCobTex(trackTex);
  const cucumberTex = buildCucumberTex(trackTex);
  const ubiTex = buildUbiTex(trackTex);

  // Matte organic crop materials (low envMapIntensity + subtle subsurface only on leaves)
  const matCornStalk = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x568b34,
      normalMap: leafMicro.normalMap,
      normalScale: leafMicro.normalScale,
      roughness: 0.86,
      envMapIntensity: 0.09,
    }),
  );
  const matCornLeaf = trackMat(
    m.attachSubsurface(
      new THREE.MeshStandardMaterial({
        color: 0x4f8c30,
        normalMap: leafMicro.normalMap,
        normalScale: leafMicro.normalScale,
        roughness: 0.84,
        envMapIntensity: 0.1,
        side: THREE.DoubleSide,
      }),
      0xa2d45a,
      0.22,
    ),
  );
  const matCornCob = trackMat(
    new THREE.MeshStandardMaterial({
      map: cornCobTex,
      normalMap: rindMicro.normalMap,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughness: 0.78,
      envMapIntensity: 0.09,
    }),
  );
  const matCornSilk = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b723b,
      roughness: 0.92,
      envMapIntensity: 0.06,
      side: THREE.DoubleSide,
    }),
  );
  const matCucumber = trackMat(
    new THREE.MeshStandardMaterial({
      map: cucumberTex,
      normalMap: rindMicro.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.72,
      envMapIntensity: 0.1,
    }),
  );
  const matFlowerYellow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeec945,
      roughness: 0.82,
      envMapIntensity: 0.09,
      side: THREE.DoubleSide,
    }),
  );
  const matMelonSkin = trackMat(
    new THREE.MeshStandardMaterial({
      map: melonTex,
      normalMap: rindMicro.normalMap,
      normalScale: new THREE.Vector2(0.52, 0.52),
      roughnessMap: rindMicro.roughnessMap,
      roughness: 1.0,
      envMapIntensity: 0.09,
    }),
  );
  const matStrawMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: strawTex,
      normalMap: rindMicro.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.96,
      envMapIntensity: 0.04,
    }),
  );
  const matVineLeaf = trackMat(
    m.attachSubsurface(
      new THREE.MeshStandardMaterial({
        color: 0x3f782b,
        normalMap: leafMicro.normalMap,
        normalScale: leafMicro.normalScale,
        roughness: 0.86,
        envMapIntensity: 0.1,
        side: THREE.DoubleSide,
      }),
      0x8ec752,
      0.22,
    ),
  );
  const matUbiTuber = trackMat(
    new THREE.MeshStandardMaterial({
      map: ubiTex,
      normalMap: soilBedPbr.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.92,
      envMapIntensity: 0.06,
    }),
  );
  const matTebuCane = trackMat(
    new THREE.MeshStandardMaterial({
      map: sugarcaneTex,
      normalMap: rindMicro.normalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.74,
      envMapIntensity: 0.11,
    }),
  );
  const matTebuLeaf = trackMat(
    m.attachSubsurface(
      new THREE.MeshStandardMaterial({
        color: 0x4b8731,
        normalMap: leafMicro.normalMap,
        normalScale: leafMicro.normalScale,
        roughness: 0.84,
        envMapIntensity: 0.1,
        side: THREE.DoubleSide,
      }),
      0x99d15c,
      0.22,
    ),
  );
  const matPumpkin = trackMat(
    new THREE.MeshStandardMaterial({
      map: pumpkinTex,
      color: 0xffffff,
      normalMap: rindMicro.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.78,
      envMapIntensity: 0.09,
    }),
  );
  const matWoodyStem = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c472c,
      normalMap: soilBedPbr.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.92,
      envMapIntensity: 0.06,
    }),
  );

  const moundSpecs: SoilMoundSpec[] = [];
  const signColliders: CircleCollider[] = [];

  // Helper for raised tilled soil bed mounds (supports custom wet/damp/dry soil material)
  const buildMound = (
    x: number,
    y: number,
    z: number,
    w: number,
    l: number,
    rotY = 0,
    customMat?: THREE.Material,
  ) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w * 0.5, 0);
    shape.quadraticCurveTo(-w * 0.45, 0.18, 0, 0.21);
    shape.quadraticCurveTo(w * 0.45, 0.18, w * 0.5, 0);
    shape.closePath();
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: l,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.08,
        bevelThickness: 0.06,
      }),
    );
    geo.center();
    const mesh = new THREE.Mesh(geo, customMat ?? matBedSoil);
    mesh.position.set(x, y + 0.105, z);
    mesh.rotation.y = rotY;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    root.add(mesh);
    const isRot90 = Math.abs(Math.sin(rotY)) > 0.7;
    moundSpecs.push({
      cx: x,
      cz: z,
      halfX: (isRot90 ? l : w) * 0.5 + 0.07,
      halfZ: (isRot90 ? w : l) * 0.5 + 0.07,
      w,
      baseY: y,
      peakY: y + 0.29,
    });
    return mesh;
  };

  // -----------------------------------------------------------------------
  // 1. KEBUN JAGUNG (Corn Plantation: x: 38..56, z: -8..6)
  //    3 realistic growth stages on watered soil beds:
  //    - Row 4 (z=+5.2) & Row 3 (z=+2.4): Tanah basah baru disiram + tunas muda (18–34 cm)
  //    - Row 2 (z=-0.4): Tanah lembap + jagung fase pertumbuhan (65–105 cm)
  //    - Row 1 (z=-3.2) & Row 0 (z=-6.0): Jagung dewasa berbuah (1.55–1.95 m)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN JAGUNG', 39.5, 0.0, 7.2, -0.25, m, trackGeo, trackMat, trackTex, signColliders);
  for (let r = 0; r < 5; r++) {
    const zPos = -6 + r * 2.8;
    const rowMat = r >= 3 ? matWetSoil : r === 2 ? matDampSoil : matBedSoil;
    buildMound(47.0, -0.01, zPos, 1.35, 17.5, Math.PI / 2, rowMat);
  }

  // Shallow irrigation furrow puddles sitting between watered corn rows catching sky glint
  const puddleGeo = trackGeo(new THREE.PlaneGeometry(16.8, 0.72));
  const puddleMeshes: THREE.Mesh[] = [];
  ([3.8, 1.0, -1.8] as const).forEach((pz, idx) => {
    const puddle = new THREE.Mesh(puddleGeo, matFurrowWater);
    puddle.rotation.x = -Math.PI * 0.5;
    puddle.position.set(47.0, 0.008 + idx * 0.001, pz);
    puddle.scale.set(idx === 0 ? 1.0 : idx === 1 ? 0.94 : 0.72, idx === 0 ? 1.08 : 0.85, 1);
    puddle.receiveShadow = true;
    root.add(puddle);
    puddleMeshes.push(puddle);
  });

  // Extra dark wet splashed soil oval right under the watering can rose head
  const wetSplashGeo = trackGeo(new THREE.CircleGeometry(0.95, 22));
  const wetSplash = new THREE.Mesh(wetSplashGeo, matFurrowWater);
  wetSplash.rotation.x = -Math.PI * 0.5;
  wetSplash.scale.set(1.25, 0.88, 1);
  wetSplash.position.set(41.95, 0.01, 4.18);
  root.add(wetSplash);

  // Realistic galvanized zinc watering can (gembor seng) grounded at edge of watered bed
  const gembor = buildWateringCanProp(41.4, 4.25, -0.14, m, trackGeo, trackMat, trackTex);
  root.add(gembor.group);
  signColliders.push({ x: 41.4, z: 4.25, r: 0.36 });

  const dropOriginX = 41.4 + gembor.nozzleWorldOffset.x;
  const dropOriginY = gembor.nozzleWorldOffset.y;
  const dropOriginZ = 4.25 + gembor.nozzleWorldOffset.z;

  // Animated water droplets dripping gently from the brass rose sprinkler holes onto the wet puddle
  const waterDropGeo = trackGeo(new THREE.SphereGeometry(0.011, 6, 5));
  waterDropGeo.scale(0.85, 1.85, 0.85);
  const waterDrops: Array<{ mesh: THREE.Mesh; phase: number; ox: number; oz: number; speed: number }> = [];
  for (let i = 0; i < 12; i++) {
    const drop = new THREE.Mesh(waterDropGeo, matWaterDrop);
    const ox = ((i % 4) - 1.5) * 0.022;
    const oz = (Math.floor(i / 4) - 1) * 0.022;
    drop.position.set(dropOriginX + ox, dropOriginY, dropOriginZ + oz);
    root.add(drop);
    waterDrops.push({ mesh: drop, phase: i / 12, ox, oz, speed: 1.45 + (i % 3) * 0.18 });
  }

  // Expanding concentric splash ripple rings on the wet puddle beneath the spout
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.06, 0.082, 24));
  rippleGeo.rotateX(-Math.PI * 0.5);
  const rippleRings: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  for (let i = 0; i < 3; i++) {
    const rMat = matRippleRing.clone();
    trackMat(rMat);
    const ring = new THREE.Mesh(rippleGeo, rMat);
    ring.position.set(dropOriginX + 0.05, 0.014, dropOriginZ);
    root.add(ring);
    rippleRings.push({ mesh: ring, phase: i / 3 });
  }

  // Stage 1: Tender young sprouts (18–32 cm) on freshly watered soil mounds (r=3, 4)
  const cornSproutGeo = createCornSproutGeo(4, 0.22, 0.24, 0.028, trackGeo);
  const sproutClodGeo = trackGeo(new THREE.SphereGeometry(0.11, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55));
  sproutClodGeo.scale(1.25, 0.45, 1.15);
  const matSproutLeaf = trackMat(
    m.attachSubsurface(
      new THREE.MeshStandardMaterial({
        color: 0x67b438,
        normalMap: leafMicro.normalMap,
        normalScale: leafMicro.normalScale,
        roughness: 0.72,
        envMapIntensity: 0.16,
        side: THREE.DoubleSide,
      }),
      0xb6e868,
      0.28,
    ),
  );

  // Stage 2: Growing young leafy corn stalks (65–105 cm) (r=2)
  const cornMidStalkGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.032, 0.92, 7));
  cornMidStalkGeo.translate(0, 0.46, 0);
  const cornMidLeavesGeo = createStalkLeavesGeo(5, 0.2, 0.84, 0.42, 0.046, 0.18, trackGeo);

  // Stage 3: Mature tall corn with golden cobs & silk (1.55–1.95 m) (r=0, 1)
  const cornStalkGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.044, 1.72, 7));
  cornStalkGeo.translate(0, 0.86, 0);
  const cornLeavesGeo = createStalkLeavesGeo(6, 0.36, 1.38, 0.54, 0.055, 0.22, trackGeo);
  const cornCobGeo = createCornCobGeo(trackGeo);
  const cornTasselGeo = createCornTasselGeo(1.72, trackGeo);

  const sproutPlacements: Array<[number, number, number, number]> = [];
  const midPlacements: Array<[number, number, number, number]> = [];
  const maturePlacements: Array<[number, number, number, number]> = [];

  for (let r = 0; r < 5; r++) {
    const zPos = -6 + r * 2.8;
    for (let c = 0; c < 22; c++) {
      const xPos = 39.0 + c * 0.78;
      const jx = xPos + Math.sin(r * 11 + c * 7) * 0.08;
      const jz = zPos + Math.cos(r * 7 + c * 13) * 0.1;
      const sc = 0.88 + ((c + r * 3) % 5) * 0.055;
      const ry = (((c * 43) % 100) / 100) * Math.PI * 2;
      if (r >= 3) {
        sproutPlacements.push([jx, jz, r === 4 ? sc * 0.82 : sc * 1.18, ry]);
      } else if (r === 2) {
        midPlacements.push([jx, jz, sc, ry]);
      } else {
        maturePlacements.push([jx, jz, sc, ry]);
      }
    }
  }

  // Stage 1 meshes (sprouts + wet clod collars)
  const imSprouts = new THREE.InstancedMesh(cornSproutGeo, matSproutLeaf, sproutPlacements.length);
  const imSproutClods = new THREE.InstancedMesh(sproutClodGeo, matWetSoil, sproutPlacements.length);
  sproutPlacements.forEach(([x, z, sc, ry], i) => {
    _obj.position.set(x, 0.175, z);
    _obj.rotation.set(0, ry, 0);
    _obj.scale.setScalar(1.0);
    _obj.updateMatrix();
    imSproutClods.setMatrixAt(i, _obj.matrix);

    _obj.position.set(x, 0.195, z);
    _obj.rotation.set((i % 2 === 0 ? 1 : -1) * 0.04, ry, (i % 3 === 0 ? 1 : -1) * 0.03);
    _obj.scale.set(sc, sc * 1.08, sc);
    _obj.updateMatrix();
    imSprouts.setMatrixAt(i, _obj.matrix);
    _color.setHex(i % 3 === 0 ? 0x76c43e : i % 3 === 1 ? 0x62af33 : 0x82cc49);
    imSprouts.setColorAt(i, _color);
  });
  finalizeInstanced(imSproutClods, root, false);
  finalizeInstanced(imSprouts, root, false);

  // Stage 2 meshes (mid-height growing corn)
  const imMidStalk = new THREE.InstancedMesh(cornMidStalkGeo, matCornStalk, midPlacements.length);
  const imMidLeaves = new THREE.InstancedMesh(cornMidLeavesGeo, matCornLeaf, midPlacements.length);
  midPlacements.forEach(([x, z, sc, ry], i) => {
    _obj.position.set(x, 0.16, z);
    _obj.rotation.set(i % 2 === 0 ? 0.035 : -0.035, ry, i % 3 === 0 ? 0.03 : -0.03);
    _obj.scale.set(sc, sc * (0.94 + (i % 4) * 0.09), sc);
    _obj.updateMatrix();
    imMidStalk.setMatrixAt(i, _obj.matrix);
    imMidLeaves.setMatrixAt(i, _obj.matrix);
    _color.setHex(i % 2 === 0 ? 0x5ca436 : 0x4e932e);
    imMidLeaves.setColorAt(i, _color);
  });
  finalizeInstanced(imMidStalk, root, true);
  finalizeInstanced(imMidLeaves, root, false);

  // Stage 3 meshes (mature tall corn with golden cobs & tassels)
  const imCornStalk = new THREE.InstancedMesh(cornStalkGeo, matCornStalk, maturePlacements.length);
  const imCornLeaves = new THREE.InstancedMesh(cornLeavesGeo, matCornLeaf, maturePlacements.length);
  const imCornCob = new THREE.InstancedMesh(cornCobGeo, matCornCob, maturePlacements.length);
  const imCornTassel = new THREE.InstancedMesh(cornTasselGeo, matCornSilk, maturePlacements.length);

  maturePlacements.forEach(([x, z, sc, ry], i) => {
    _obj.position.set(x, 0.16, z);
    _obj.rotation.set(i % 2 === 0 ? 0.03 : -0.03, ry, i % 3 === 0 ? 0.025 : -0.025);
    _obj.scale.set(sc, sc * 1.02, sc);
    _obj.updateMatrix();
    imCornStalk.setMatrixAt(i, _obj.matrix);
    imCornLeaves.setMatrixAt(i, _obj.matrix);
    imCornCob.setMatrixAt(i, _obj.matrix);
    imCornTassel.setMatrixAt(i, _obj.matrix);
    _color.setHex(i % 3 === 0 ? 0x5d9936 : i % 3 === 1 ? 0x4b852d : 0x6ba13e);
    imCornLeaves.setColorAt(i, _color);
  });
  finalizeInstanced(imCornStalk, root, true);
  finalizeInstanced(imCornLeaves, root, false);
  finalizeInstanced(imCornCob, root, false);
  finalizeInstanced(imCornTassel, root, false);

  // -----------------------------------------------------------------------
  // 2. KEBUN TEBU (Tall Segmented Sugarcane Stands: x: 40..60, z: -18..-9)
  //    Logical height: ~2.15–2.75 m with natural arching leaf plumes
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN TEBU', 40.5, 0.0, -8.6, 0.05, m, trackGeo, trackMat, trackTex, signColliders);
  for (let r = 0; r < 3; r++) {
    const zPos = -16.5 + r * 3.2;
    buildMound(49.5, -0.01, zPos, 1.45, 19.5, Math.PI / 2);
  }

  const tebuCaneGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.048, 2.48, 8));
  tebuCaneGeo.translate(0, 1.24, 0);
  const tebuLeafGeo = createStalkLeavesGeo(8, 1.55, 2.45, 0.92, 0.052, 0.56, trackGeo);

  const tebuPlacements: Array<[number, number, number, number]> = [];
  for (let r = 0; r < 3; r++) {
    const zPos = -16.5 + r * 3.2;
    for (let c = 0; c < 28; c++) {
      const xPos = 40.0 + c * 0.68;
      const tx = xPos + Math.sin(c * 17 + r) * 0.12;
      const tz = zPos + Math.cos(c * 13 + r * 5) * 0.15;
      const sc = 0.86 + ((c * 7) % 6) * 0.05;
      const ry = (((c * 31) % 100) / 100) * Math.PI * 2;
      tebuPlacements.push([tx, tz, sc, ry]);
    }
  }

  const imTebuCane = new THREE.InstancedMesh(tebuCaneGeo, matTebuCane, tebuPlacements.length);
  const imTebuLeaf = new THREE.InstancedMesh(tebuLeafGeo, matTebuLeaf, tebuPlacements.length);
  tebuPlacements.forEach(([x, z, sc, ry], i) => {
    _obj.position.set(x, 0.16, z);
    _obj.rotation.set(i % 2 === 0 ? 0.03 : -0.04, ry, i % 3 === 0 ? 0.035 : -0.03);
    _obj.scale.set(sc, sc, sc);
    _obj.updateMatrix();
    imTebuCane.setMatrixAt(i, _obj.matrix);
    imTebuLeaf.setMatrixAt(i, _obj.matrix);
    _color.setHex(i % 3 === 0 ? 0x528f34 : i % 3 === 1 ? 0x427c2b : 0x679d3c);
    imTebuLeaf.setColorAt(i, _color);
  });
  finalizeInstanced(imTebuCane, root, true);
  finalizeInstanced(imTebuLeaf, root, false);

  // -----------------------------------------------------------------------
  // 3. KEBUN TIMUN (Cucumber Vines on Bamboo A-Frame Trellises: x: 38..52, z: -28..-19)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN TIMUN', 38.5, 0.0, -19.2, 0.15, m, trackGeo, trackMat, trackTex, signColliders);
  for (let r = 0; r < 3; r++) {
    const zPos = -26.5 + r * 3.4;
    buildMound(45.5, -0.01, zPos, 1.25, 14.5, Math.PI / 2);
  }

  const trellisPoleGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.03, 1.72, 7));
  const cucumberFruitGeo = createCucumberGeo(trackGeo);
  const cucumberFlowerGeo = createPetalFlowerGeo(trackGeo);
  const trellisVineGeo = createBroadLeafClusterGeo(6, 0.08, 0.24, 0.05, 0.22, trackGeo);

  const trellisPoles: Array<[number, number, number, number, number]> = [];
  const cucumberHangers: Array<[number, number, number]> = [];
  const trellisVines: Array<[number, number, number, number, number]> = [];

  for (let r = 0; r < 3; r++) {
    const zPos = -26.5 + r * 3.4;
    for (let c = 0; c < 14; c++) {
      const px = 39.5 + c * 0.95;
      trellisPoles.push([px, 0.82, zPos - 0.4, 0.36, 0]);
      trellisPoles.push([px, 0.82, zPos + 0.4, -0.36, 0]);
      // Climbing broad-leaf vine clusters clinging along both sloping faces of the A-frame
      trellisVines.push([px + 0.18, 0.56, zPos - 0.36, 0.36, 0.88]);
      trellisVines.push([px - 0.12, 1.02, zPos - 0.22, 0.36, 0.82]);
      trellisVines.push([px - 0.18, 0.56, zPos + 0.36, -0.36, 0.88]);
      trellisVines.push([px + 0.14, 1.04, zPos + 0.22, -0.36, 0.82]);
      if (c % 2 === 0) {
        cucumberHangers.push([px + 0.14, 0.68, zPos - 0.28]);
        cucumberHangers.push([px - 0.14, 0.84, zPos + 0.26]);
      }
    }
    const ridge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 13.8, 8)), m.bambooPole);
    ridge.position.set(45.5, 1.5, zPos);
    ridge.rotation.z = Math.PI / 2;
    ridge.castShadow = true;
    root.add(ridge);
  }

  const imTPole = new THREE.InstancedMesh(trellisPoleGeo, m.bambooPole, trellisPoles.length);
  trellisPoles.forEach(([x, y, z, rx, rz], i) => {
    _obj.position.set(x, y, z);
    _obj.rotation.set(rx, 0, rz);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imTPole.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imTPole, root, true);

  const imTVines = new THREE.InstancedMesh(trellisVineGeo, matVineLeaf, trellisVines.length);
  trellisVines.forEach(([x, y, z, rx, sc], i) => {
    _obj.position.set(x, y, z);
    _obj.rotation.set(rx * 1.4, (i * 1.7) % (Math.PI * 2), 0);
    _obj.scale.setScalar(sc);
    _obj.updateMatrix();
    imTVines.setMatrixAt(i, _obj.matrix);
    _color.setHex(i % 3 === 0 ? 0x417e2c : i % 3 === 1 ? 0x529136 : 0x366b25);
    imTVines.setColorAt(i, _color);
  });
  finalizeInstanced(imTVines, root, false);

  const imCucumbers = new THREE.InstancedMesh(cucumberFruitGeo, matCucumber, cucumberHangers.length);
  const imCFlowers = new THREE.InstancedMesh(cucumberFlowerGeo, matFlowerYellow, cucumberHangers.length);
  cucumberHangers.forEach(([x, y, z], i) => {
    _obj.position.set(x, y, z);
    _obj.rotation.set(0.08, (i * 1.3) % Math.PI, 0);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imCucumbers.setMatrixAt(i, _obj.matrix);

    _obj.position.set(x + (i % 2 === 0 ? 0.08 : -0.08), y + 0.12, z + (i % 2 === 0 ? -0.05 : 0.05));
    _obj.rotation.set(i % 2 === 0 ? 1.15 : -1.15, (i * 1.9) % Math.PI, 0);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imCFlowers.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imCucumbers, root, false);
  finalizeInstanced(imCFlowers, root, false);

  // -----------------------------------------------------------------------
  // 4. KEBUN MELON (Netted Melons on Fibrous Straw Beds + Creeping Vines)
  //    Logical diameter: ~0.28–0.32 m
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN MELON', 38.5, 0.0, -29.2, 0.12, m, trackGeo, trackMat, trackTex, signColliders);
  for (let r = 0; r < 3; r++) {
    const zPos = -36.5 + r * 3.4;
    buildMound(45.5, -0.01, zPos, 1.45, 14.5, Math.PI / 2);
  }

  const melonGeo = trackGeo(new THREE.SphereGeometry(0.15, 14, 12));
  melonGeo.scale(1.06, 0.96, 1.06);
  const strawMatGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.036, 12));
  const groundVineGeo = createBroadLeafClusterGeo(6, 0.2, 0.26, 0.09, 0.16, trackGeo);

  const melonSpots: Array<[number, number, number, number]> = [];
  for (let r = 0; r < 3; r++) {
    const zPos = -36.5 + r * 3.4;
    for (let c = 0; c < 12; c++) {
      const mx = 39.8 + c * 1.15;
      const mz = zPos + (c % 2 === 0 ? 0.22 : -0.22);
      melonSpots.push([mx, 0.27, mz, (((c * 47) % 100) / 100) * Math.PI * 2]);
    }
  }

  const imMelons = new THREE.InstancedMesh(melonGeo, matMelonSkin, melonSpots.length);
  const imStraw = new THREE.InstancedMesh(strawMatGeo, matStrawMat, melonSpots.length);
  const imMelonVines = new THREE.InstancedMesh(groundVineGeo, matVineLeaf, melonSpots.length);
  melonSpots.forEach(([x, y, z, ry], i) => {
    _obj.position.set(x, y - 0.11, z);
    _obj.rotation.set(0, ry, 0);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imStraw.setMatrixAt(i, _obj.matrix);

    const mSc = 0.92 + (i % 3) * 0.08;
    _obj.position.set(x, y + 0.015, z);
    _obj.rotation.set(i % 2 === 0 ? 0.08 : -0.08, ry, 0);
    _obj.scale.setScalar(mSc);
    _obj.updateMatrix();
    imMelons.setMatrixAt(i, _obj.matrix);

    _obj.position.set(x + (i % 2 === 0 ? -0.24 : 0.24), y - 0.08, z + (i % 2 === 0 ? -0.14 : 0.14));
    _obj.rotation.set(0, ry + 1.1, 0);
    _obj.scale.setScalar(0.95);
    _obj.updateMatrix();
    imMelonVines.setMatrixAt(i, _obj.matrix);
    _color.setHex(i % 2 === 0 ? 0x45802e : 0x558e36);
    imMelonVines.setColorAt(i, _color);
  });
  finalizeInstanced(imStraw, root, false);
  finalizeInstanced(imMelons, root, false);
  finalizeInstanced(imMelonVines, root, false);

  // -----------------------------------------------------------------------
  // 5. KEBUN UBI (Creeping Broad-Leaf Sweet Potato Vines + Half-Nested Tubers)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN UBI', 53.5, 0.0, -19.2, -0.15, m, trackGeo, trackMat, trackTex, signColliders);
  for (let r = 0; r < 3; r++) {
    const zPos = -26.5 + r * 3.4;
    buildMound(58.5, -0.01, zPos, 1.4, 11.5, Math.PI / 2);
  }

  const ubiFoliageGeo = createBroadLeafClusterGeo(7, 0.12, 0.24, 0.14, 0.28, trackGeo);
  const ubiTuberGeo = createUbiTuberGeo(trackGeo);

  const ubiSpots: Array<[number, number, number]> = [];
  for (let r = 0; r < 3; r++) {
    const zPos = -26.5 + r * 3.4;
    for (let c = 0; c < 14; c++) {
      const ux = 54.0 + c * 0.76;
      const uz = zPos + Math.sin(c * 19) * 0.18;
      ubiSpots.push([ux, 0.19, uz]);
    }
  }

  const imUbiFoliage = new THREE.InstancedMesh(ubiFoliageGeo, matVineLeaf, ubiSpots.length);
  const imUbiTubers = new THREE.InstancedMesh(ubiTuberGeo, matUbiTuber, ubiSpots.length);
  ubiSpots.forEach(([x, y, z], i) => {
    _obj.position.set(x, y, z);
    _obj.rotation.set(0, (i * 0.9) % (Math.PI * 2), 0);
    _obj.scale.setScalar(0.92 + (i % 3) * 0.12);
    _obj.updateMatrix();
    imUbiFoliage.setMatrixAt(i, _obj.matrix);
    _color.setHex(i % 3 === 0 ? 0x3f7b2d : i % 3 === 1 ? 0x4f8d35 : 0x5d8c37);
    imUbiFoliage.setColorAt(i, _color);

    // Partially nestled into the dark mound soil (visible harvest cue, not floating)
    _obj.position.set(x + (i % 2 === 0 ? 0.14 : -0.14), y - 0.025, z + 0.1);
    _obj.rotation.set(0.18, (i * 1.5) % Math.PI, 0.1);
    _obj.scale.setScalar(0.88 + (i % 3) * 0.1);
    _obj.updateMatrix();
    imUbiTubers.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imUbiFoliage, root, false);
  finalizeInstanced(imUbiTubers, root, false);

  // -----------------------------------------------------------------------
  // 6. KEBUN LABU (Ribbed Orange & Green Pumpkins + Curved Stems + Vine Leaves)
  //    Logical diameter: ~0.36–0.46 m
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN LABU', 53.5, 0.0, -29.2, -0.15, m, trackGeo, trackMat, trackTex, signColliders);
  for (let r = 0; r < 3; r++) {
    const zPos = -36.5 + r * 3.4;
    buildMound(58.5, -0.01, zPos, 1.5, 11.5, Math.PI / 2);
  }

  const pumpkinGeo = createRibbedPumpkinGeo(0.175, trackGeo);
  const pumpkinStemGeo = createCurvedStemGeo(trackGeo);
  const pumpkinVineGeo = createBroadLeafClusterGeo(6, 0.24, 0.3, 0.12, 0.18, trackGeo);

  const pumpkinSpots: Array<[number, number, number, boolean]> = [];
  for (let r = 0; r < 3; r++) {
    const zPos = -36.5 + r * 3.4;
    for (let c = 0; c < 9; c++) {
      const px = 54.2 + c * 1.15;
      const pz = zPos + (c % 2 === 0 ? 0.24 : -0.24);
      const isOrange = (c + r) % 3 !== 0;
      pumpkinSpots.push([px, 0.25, pz, isOrange]);
    }
  }

  const imPumpkins = new THREE.InstancedMesh(pumpkinGeo, matPumpkin, pumpkinSpots.length);
  const imPumpkinStems = new THREE.InstancedMesh(pumpkinStemGeo, matWoodyStem, pumpkinSpots.length);
  const imPumpkinVines = new THREE.InstancedMesh(pumpkinVineGeo, matVineLeaf, pumpkinSpots.length);

  pumpkinSpots.forEach(([x, y, z, isOrange], i) => {
    const pSc = 0.88 + (i % 3) * 0.11;
    _obj.position.set(x, y, z);
    _obj.rotation.set(i % 2 === 0 ? 0.06 : -0.06, (i * 1.4) % Math.PI, 0);
    _obj.scale.set(pSc, pSc * (0.94 + (i % 2) * 0.12), pSc);
    _obj.updateMatrix();
    imPumpkins.setMatrixAt(i, _obj.matrix);
    imPumpkinStems.setMatrixAt(i, _obj.matrix);

    _color.setHex(isOrange ? 0xcc6b22 : 0x3b5c31);
    imPumpkins.setColorAt(i, _color);

    _obj.position.set(x + (i % 2 === 0 ? -0.22 : 0.22), y - 0.09, z + (i % 2 === 0 ? -0.16 : 0.16));
    _obj.rotation.set(0, (i * 2.1) % (Math.PI * 2), 0);
    _obj.scale.setScalar(1.0);
    _obj.updateMatrix();
    imPumpkinVines.setMatrixAt(i, _obj.matrix);
    _color.setHex(i % 2 === 0 ? 0x3e762a : 0x4e8633);
    imPumpkinVines.setColorAt(i, _color);
  });
  finalizeInstanced(imPumpkins, root, false);
  finalizeInstanced(imPumpkinStems, root, false);
  finalizeInstanced(imPumpkinVines, root, false);

  registerSoilMounds(moundSpecs);
  registerCircleColliders(signColliders);

  return {
    root,
    animate: (_dt, elapsed) => {
      // Animate falling water droplets from the brass watering can rose head
      for (let i = 0; i < waterDrops.length; i++) {
        const d = waterDrops[i];
        const t = (elapsed * d.speed + d.phase) % 1;
        const y = dropOriginY - t * t * (dropOriginY - 0.012);
        d.mesh.position.set(
          dropOriginX + d.ox + t * 0.065,
          Math.max(0.01, y),
          dropOriginZ + d.oz,
        );
        const s = t < 0.88 ? 0.75 + t * 0.35 : 0.4;
        d.mesh.scale.set(s, s * 1.15, s);
      }
      // Subtle expanding concentric water ripples in the puddle below the watering can
      for (let i = 0; i < rippleRings.length; i++) {
        const r = rippleRings[i];
        const t = (elapsed * 0.82 + r.phase) % 1;
        const scale = 0.65 + t * 3.8;
        r.mesh.scale.set(scale, 1, scale);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * (1 - t) * 0.42;
      }
      // Subtle sky shimmer modulation across shallow furrow irrigation puddles
      for (let i = 0; i < puddleMeshes.length; i++) {
        puddleMeshes[i].position.y = 0.008 + i * 0.001 + Math.sin(elapsed * 1.6 + i * 1.7) * 0.0015;
      }
    },
  };
}
