import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';
import { buildDuckFlock, buildFlyingBirdFlock, buildScenicSun } from './lokasiWildlife';
import type { RiverFishSystem } from './riverFish';

export interface BuiltLokasiScene {
  root: THREE.Group;
  animate: (dt: number, elapsed: number) => void;
  setRoofOpen?: (open: boolean) => void;
  setHouseAutoRoof?: (x: number, y: number, z: number) => boolean;
  setDoorOpen?: (doorId: 'front' | 'bedroom' | 'toilet', open: boolean) => void;
  setPangkalanStage?: (stage: 0 | 1 | 2 | 3) => void;
  setHangarDoorOpen?: (open: boolean) => void;
  getPangkalanState?: () => { stage: 0 | 1 | 2 | 3; hangarDoorOpen: boolean };
  setAtmosphere?: (wSiang: number, wSore: number, wMalam: number) => void;
  updateCulling?: (camera: THREE.Camera, lightPreviewMode?: boolean) => void;
  fishSystem?: RiverFishSystem;
  dispose?: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function addM(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

export function createBevelShape(
  shape: THREE.Shape,
  depth: number,
  bevelSize: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
  });
  g.center();
  return trackGeo(g);
}

/** Smooth organic curved rice blade geometry rooted at y = 0 */
export function createRiceBladeGeo(
  height: number,
  width: number,
  bend: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const segs = 5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = Math.sin(t * Math.PI * 0.5) * height;
    const z = t * t * bend;
    const w = width * (1 - t * 0.85);
    positions.push(-w, y, z, w, y, z);
    uvs.push(0, t, 1, t);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Multi-blade curved rice clump (rumpun padi) rooted strictly at y = 0 for lush aerial & close-up density */
export function createRiceClumpGeo(
  bladeCount: number,
  height: number,
  width: number,
  bend: number,
  spread: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const segs = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const vertsPerBlade = (segs + 1) * 2;

  for (let b = 0; b < bladeCount; b++) {
    const yaw = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.24;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const hScale = 0.86 + ((b * 37) % 10) * 0.028;
    const bBend = bend * (0.78 + ((b * 19) % 10) * 0.045);
    const baseOffset = spread * (0.45 + (b % 2) * 0.55);
    const vBase = b * vertsPerBlade;

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const y = Math.sin(t * Math.PI * 0.5) * height * hScale;
      const out = baseOffset + t * t * bBend;
      const w = width * (1 - t * 0.82);

      // Blade faces outward along (sinY, cosY); width runs perpendicular (cosY, -sinY)
      const cx = sinY * out;
      const cz = cosY * out;
      positions.push(
        cx - cosY * w, y, cz + sinY * w,
        cx + cosY * w, y, cz - sinY * w,
      );
      uvs.push(0, t, 1, t);
    }

    for (let i = 0; i < segs; i++) {
      const a = vBase + i * 2;
      const b1 = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b1, c, b1, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Cluster of drooping golden rice panicle heads (malai padi) crowning each ripe clump */
export function createRicePanicleClusterGeo(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const grains = 3;
  const segsY = 3;
  const sides = 5;
  let vCursor = 0;

  for (let g = 0; g < grains; g++) {
    const yaw = (g / grains) * Math.PI * 2 + 0.3;
    const ox = Math.sin(yaw) * 0.072;
    const oz = Math.cos(yaw) * 0.072;
    const droopX = Math.sin(yaw) * 0.088;
    const droopZ = Math.cos(yaw) * 0.088;
    const yBase = (g % 2) * 0.022;

    const ringVerts = sides;
    for (let r = 0; r <= segsY; r++) {
      const t = r / segsY;
      const radius = Math.sin(t * Math.PI) * 0.036 + 0.008;
      const cx = ox + droopX * t;
      const cy = yBase + 0.08 - t * 0.16;
      const cz = oz + droopZ * t;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        positions.push(cx + Math.cos(a) * radius, cy, cz + Math.sin(a) * radius);
      }
    }
    for (let r = 0; r < segsY; r++) {
      for (let s = 0; s < sides; s++) {
        const sNext = (s + 1) % sides;
        const a = vCursor + r * ringVerts + s;
        const b = vCursor + r * ringVerts + sNext;
        const c = vCursor + (r + 1) * ringVerts + s;
        const d = vCursor + (r + 1) * ringVerts + sNext;
        indices.push(a, b, c, b, d, c);
      }
    }
    vCursor += (segsY + 1) * ringVerts;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo(geo);
}

/** Deterministic ridged noise helper for jagged alpine mountain displacement */
function mtnHash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
export function mtnNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = mtnHash(ix, iy);
  const b = mtnHash(ix + 1, iy);
  const c = mtnHash(ix, iy + 1);
  const d = mtnHash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
export function mtnRidgedFbm(x: number, y: number): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    const n = mtnNoise(x * freq, y * freq);
    const ridge = 1 - Math.abs(n * 2 - 1);
    sum += ridge * ridge * amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return sum;
}

/** Sculpted 3D displaced mountain range ridge with sharp peaks & natural slope variation */
export function buildMountainRange(
  parent: THREE.Object3D,
  zPos: number,
  width: number,
  peaks: Array<[number, number]>,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Mesh {
  const segX = 112;
  const segZ = 22;
  const depth = Math.max(26, width * 0.16);
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const seed = Math.abs(zPos) * 0.13 + width * 0.017;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Smooth cross-section falloff front/back so range rises cleanly out of valley
    const zn = z / (depth * 0.5); // -1 .. +1
    const ridgeProfile = Math.max(0, 1 - zn * zn);
    const crestEnvelope = Math.pow(ridgeProfile, 0.72);

    // Soft envelope from requested artistic peaks so silhouettes remain composed
    let baseH = 0.8;
    for (let p = 0; p < peaks.length; p++) {
      const [px, py] = peaks[p];
      const distX = (x - px) / (width / Math.max(3, peaks.length) * 0.88);
      const contrib = py * Math.exp(-distX * distX * 1.15);
      if (contrib > baseH) baseH = contrib;
      else baseH += contrib * 0.18;
    }

    // Taper outer left/right flanks gently
    const xn = Math.abs(x) / (width * 0.5);
    const sideTaper = Math.max(0, 1 - Math.pow(Math.min(1, xn), 3.2));

    // Add sharp jagged ridged FBM displacement for realistic alpine cliffs & gullies
    const ridged = mtnRidgedFbm(x * 0.055 + seed, z * 0.065 + seed * 0.7);
    const detail = mtnNoise(x * 0.16 + seed * 1.4, z * 0.16) * 1.65 - 0.55;
    const h = (baseH * (0.64 + ridged * 0.72) + detail * 0.65) * crestEnvelope * sideTaper;

    // Slight jagged ridge warp along Z for natural rocky faces
    const zWarp = (mtnNoise(x * 0.08 + seed, 2.3) - 0.5) * 4.5 * crestEnvelope;
    pos.setZ(i, z + zWarp);
    pos.setY(i, Math.max(-1.6, h - 0.8));
  }
  geo.computeVertexNormals();
  trackGeo(geo);

  const mesh = addM(parent, geo, mat, 0, -0.3, zPos, 0, 0, 0, false, true);
  return mesh;
}

/** Smooth sculpted Indonesian coconut palm tree with gently curved ringed trunk & drooping fronds */
export function buildCoconutPalm(
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  height = 6.2,
  leanX = 0.65,
  leanZ = 0.25,
): { group: THREE.Group; crown: THREE.Group } {
  const group = new THREE.Group();
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.36, leanZ * 0.3),
    new THREE.Vector3(leanX * 0.85, height * 0.72, leanZ * 0.75),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = trackGeo(new THREE.TubeGeometry(trunkCurve, 18, 0.19, 12, false));
  // Taper trunk slightly towards top
  const pos = trunkGeo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = Math.min(1, Math.max(0, v.y / height));
    trunkCurve.getPoint(t, center);
    const scale = 1.25 - t * 0.58;
    v.sub(center).multiplyScalar(scale).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  trunkGeo.computeVertexNormals();
  addM(group, trunkGeo, m.palmTrunk);

  const crown = new THREE.Group();
  crown.position.set(leanX, height - 0.05, leanZ);
  group.add(crown);

  // Small cluster of coconuts
  const nutGeo = trackGeo(new THREE.SphereGeometry(0.14, 12, 10));
  for (let n = 0; n < 4; n++) {
    const a = (n / 4) * Math.PI * 2 + 0.4;
    addM(crown, nutGeo, m.woodAged, Math.cos(a) * 0.18, -0.14, Math.sin(a) * 0.18, 0, 0, 0, true, false);
  }

  // Curved palm fronds
  const frondGeo = createRiceBladeGeo(2.85, 0.34, 1.55, trackGeo);
  const frondCount = 9;
  for (let f = 0; f < frondCount; f++) {
    const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.15;
    const tilt = f % 3 === 0 ? 1.08 : f % 3 === 1 ? 1.32 : 0.85;
    const mat = f % 2 === 0 ? m.foliageLush : m.foliageWarm;
    const frond = addM(crown, frondGeo, mat, 0, 0.04, 0, tilt, yaw, 0, true, false);
    frond.rotation.order = 'YXZ';
  }
  return { group, crown };
}

/** Lush rounded tropical shade tree with multi-limb branching trunk and soft layered canopy */
export function buildTropicalTree(
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  scale = 1.0,
): { group: THREE.Group; canopy: THREE.Group } {
  const group = new THREE.Group();
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.12 * scale, 1.2 * scale, -0.08 * scale),
    new THREE.Vector3(-0.08 * scale, 2.5 * scale, 0.06 * scale),
  ]);
  addM(group, trackGeo(new THREE.TubeGeometry(trunkCurve, 12, 0.24 * scale, 12, false)), m.treeTrunk);

  const branches: Array<[number, number, number]> = [
    [-0.95, 3.6, 0.5],
    [1.0, 3.7, -0.35],
    [0.25, 4.1, 0.85],
    [-0.3, 3.9, -0.85],
  ];
  branches.forEach(([bx, by, bz]) => {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.05 * scale, 2.2 * scale, 0.04 * scale),
      new THREE.Vector3(bx * 0.55 * scale, (by - 0.5) * scale, bz * 0.55 * scale),
      new THREE.Vector3(bx * scale, by * scale, bz * scale),
    ]);
    addM(group, trackGeo(new THREE.TubeGeometry(bCurve, 8, 0.1 * scale, 10, false)), m.treeTrunk);
  });

  const canopy = new THREE.Group();
  canopy.position.set(0, 3.65 * scale, 0);
  group.add(canopy);

  // Layered alpha-cut broadleaf foliage card clusters perched naturally at branch tips & upper crown
  const cardGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const cardSpecs: Array<[number, number, number, number, number, number, number]> = [
    // [x, y, z, size, rx, ry, rz]
    [0.0, 0.72, 0.0, 2.95, 0.18, 0.0, 0.0],
    [0.0, 0.72, 0.0, 2.85, -0.15, Math.PI * 0.5, 0.08],
    [0.0, 0.88, 0.0, 2.6, 0.25, Math.PI * 0.25, -0.06],
    [-1.02, 0.16, 0.52, 2.35, 0.34, 0.55, 0.12],
    [-1.02, 0.16, 0.52, 2.2, -0.22, 0.55 + Math.PI * 0.5, -0.1],
    [1.06, 0.2, -0.34, 2.3, 0.32, -0.45, -0.1],
    [1.06, 0.2, -0.34, 2.18, -0.2, -0.45 + Math.PI * 0.5, 0.08],
    [0.28, 0.42, 0.96, 2.22, 0.36, 0.12, 0.05],
    [0.28, 0.42, 0.96, 2.1, -0.22, 0.12 + Math.PI * 0.5, -0.06],
    [-0.36, 0.34, -0.94, 2.26, 0.32, -0.2, -0.08],
    [-0.36, 0.34, -0.94, 2.12, -0.22, -0.2 + Math.PI * 0.5, 0.06],
    // Slightly tilted horizontal-ish top skirt cards so aerial/top-down views look lush & full
    [0.0, 0.95, 0.0, 3.05, -1.18, 0.4, 0.0],
    [-0.45, 0.55, 0.35, 2.45, -1.1, 1.8, 0.0],
    [0.52, 0.52, -0.28, 2.4, -1.14, -1.2, 0.0],
  ];
  cardSpecs.forEach(([cx, cy, cz, sz, rx, ry, rz]) => {
    const mesh = addM(canopy, cardGeo, m.broadleafCard, cx * scale, cy * scale, cz * scale, rx, ry, rz, true, true);
    mesh.rotation.order = 'YXZ';
    mesh.scale.set(sz * scale, sz * 0.88 * scale, 1);
  });

  return { group, canopy };
}

/** Populate an InstancedMesh field of swaying rice stalks, skipping optional exclusion rectangle */
export function buildRiceFieldInstanced(
  parent: THREE.Object3D,
  bladeGeo: THREE.BufferGeometry,
  mat: THREE.Material,
  count: number,
  areaX: [number, number],
  areaZ: [number, number],
  baseY: number,
  baseColors: number[],
  exclude?: (x: number, z: number) => boolean,
  scaleRange: [number, number] = [0.82, 1.18],
  seedOffset = 0,
): THREE.InstancedMesh {
  const validCoords: Array<[number, number, number, number, number]> = [];
  for (let i = 0; i < count; i++) {
    const r1 = Math.sin((i + 1 + seedOffset) * 12.9898) * 43758.5453;
    const r2 = Math.sin((i + 1 + seedOffset) * 78.233) * 43758.5453;
    const r3 = Math.sin((i + 1 + seedOffset) * 39.425) * 43758.5453;
    const u = r1 - Math.floor(r1);
    const v = r2 - Math.floor(r2);
    const w = r3 - Math.floor(r3);
    const x = areaX[0] + u * (areaX[1] - areaX[0]);
    const z = areaZ[0] + v * (areaZ[1] - areaZ[0]);
    if (exclude && exclude(x, z)) continue;
    const sc = scaleRange[0] + w * (scaleRange[1] - scaleRange[0]);
    const ry = w * Math.PI * 2;
    validCoords.push([x, baseY, z, ry, sc]);
  }
  const mesh = new THREE.InstancedMesh(bladeGeo, mat, validCoords.length);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;

  validCoords.forEach(([x, y, z, ry, sc], idx) => {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(0.06, ry, 0);
    _dummy.scale.set(sc, sc, sc);
    _dummy.updateMatrix();
    mesh.setMatrixAt(idx, _dummy.matrix);
    _color.setHex(baseColors[idx % baseColors.length]);
    mesh.setColorAt(idx, _color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  if (mesh.boundingSphere) mesh.boundingSphere.radius += 2.5;
  mesh.frustumCulled = true;
  parent.add(mesh);
  return mesh;
}

export interface RiceRowPlot {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  spacingX: number;
  spacingZ: number;
  scaleRange?: [number, number];
}

/** Populate an InstancedMesh in neat grid rows across explicit sawah plots (e.g. bibit padi & padi menguning) */
export function buildRiceRowFieldInstanced(
  parent: THREE.Object3D,
  bladeGeo: THREE.BufferGeometry,
  mat: THREE.Material,
  plots: RiceRowPlot[],
  baseY: number,
  baseColors: number[],
  exclude?: (x: number, z: number) => boolean,
  seedOffset = 0,
  jitterFactor = 0.16,
  tiltMax = 0.08,
): { mesh: THREE.InstancedMesh; coords: Array<[number, number, number, number, number]> } {
  const validCoords: Array<[number, number, number, number, number]> = [];
  let seq = 0;

  plots.forEach((p, pi) => {
    const padX = Math.min(0.55, p.spacingX * 0.45);
    const padZ = Math.min(0.55, p.spacingZ * 0.45);
    const sMin = p.scaleRange ? p.scaleRange[0] : 0.88;
    const sMax = p.scaleRange ? p.scaleRange[1] : 1.16;

    for (let z = p.z0 + padZ; z <= p.z1 - padZ; z += p.spacingZ) {
      for (let x = p.x0 + padX; x <= p.x1 - padX; x += p.spacingX) {
        seq++;
        const r1 = Math.sin((seq + seedOffset + pi * 17) * 12.9898) * 43758.5453;
        const r2 = Math.sin((seq + seedOffset + pi * 17) * 78.233) * 43758.5453;
        const r3 = Math.sin((seq + seedOffset + pi * 17) * 39.425) * 43758.5453;
        const u = (r1 - Math.floor(r1)) - 0.5;
        const v = (r2 - Math.floor(r2)) - 0.5;
        const w = r3 - Math.floor(r3);

        const px = x + u * p.spacingX * jitterFactor;
        const pz = z + v * p.spacingZ * jitterFactor;
        if (exclude && exclude(px, pz)) continue;

        const sc = sMin + w * (sMax - sMin);
        const ry = w * Math.PI * 2;
        validCoords.push([px, baseY, pz, ry, sc]);
      }
    }
  });

  const mesh = new THREE.InstancedMesh(bladeGeo, mat, validCoords.length);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;

  validCoords.forEach(([x, y, z, ry, sc], idx) => {
    const rTilt = Math.sin((idx + seedOffset) * 23.17) * tiltMax;
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(rTilt * 0.6, ry, rTilt * 0.4);
    _dummy.scale.set(sc, sc, sc);
    _dummy.updateMatrix();
    mesh.setMatrixAt(idx, _dummy.matrix);
    _color.setHex(baseColors[idx % baseColors.length]);
    mesh.setColorAt(idx, _color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  if (mesh.boundingSphere) mesh.boundingSphere.radius += 2.5;
  mesh.frustumCulled = true;
  parent.add(mesh);
  return { mesh, coords: validCoords };
}

// =========================================================================
// LOCATION 1: PEMATANG SAWAH (Transisi / Hook — Natural eye-level bund)
// =========================================================================
export function buildPematangSawah(
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): BuiltLokasiScene {
  const root = new THREE.Group();
  root.name = 'LokasiPematangSawah';

  // Continuous grassy distant earth base
  addM(root, trackGeo(new THREE.PlaneGeometry(360, 360)), m.grassField, 0, -0.22, -18, -Math.PI / 2, 0, 0, false, true);

  // Dark wet paddy mud soil bed clearly visible beneath calm shallow water
  addM(root, trackGeo(new THREE.PlaneGeometry(110, 82)), m.mudBank, 0, -0.15, -16, -Math.PI / 2, 0, 0, false, true);

  // Calm translucent olive-brown flooded paddy water (no mirror glare!)
  addM(root, trackGeo(new THREE.PlaneGeometry(110, 82)), m.paddyWaterDay, 0, -0.07, -16, -Math.PI / 2, 0, 0, false, true);

  // Gentle organic winding muddy footpath (pematang) raised clearly above the water at y = +0.16
  const pathWidth = 1.75;
  const pathPts = [
    new THREE.Vector3(-0.35, 0, 14),
    new THREE.Vector3(-0.08, 0, 6),
    new THREE.Vector3(0.0, 0, 0),
    new THREE.Vector3(0.28, 0, -7),
    new THREE.Vector3(-0.45, 0, -16),
    new THREE.Vector3(0.2, 0, -28),
    new THREE.Vector3(0.8, 0, -40),
  ];
  const pathCurve = new THREE.CatmullRomCurve3(pathPts);
  const pathSamples = 48;
  const verts: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];

  for (let i = 0; i <= pathSamples; i++) {
    const t = i / pathSamples;
    const p = pathCurve.getPoint(t);
    const tan = pathCurve.getTangent(t);
    const nx = -tan.z;
    const nz = tan.x;
    const half = pathWidth * (0.5 + 0.06 * Math.sin(t * 14));
    // Raised earthen bund profile: outer muddy slope dips firmly into soil bed, flat walkable top
    const offsets: Array<[number, number, number]> = [
      [-half - 0.72, -0.14, 0],
      [-half - 0.12, 0.12, 0.2],
      [0, 0.15, 0.5],
      [half + 0.12, 0.12, 0.8],
      [half + 0.72, -0.14, 1],
    ];
    offsets.forEach(([o, y, u]) => {
      verts.push(p.x + nx * o, y, p.z + nz * o);
      uvs.push(u, t * 8);
    });
  }
  for (let i = 0; i < pathSamples; i++) {
    const row = i * 5;
    for (let j = 0; j < 4; j++) {
      const a = row + j;
      const b = a + 1;
      const c = a + 5;
      const d = b + 5;
      idx.push(a, b, c, b, d, c);
    }
  }
  const pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  pathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  pathGeo.setIndex(idx);
  pathGeo.computeVertexNormals();
  addM(root, trackGeo(pathGeo), m.mudPath, 0, 0, 0, 0, 0, 0, true, true);

  // Prominent raised terraced cross-bunds (tanggul sawah) dividing the flooded rice paddies
  const buildBundBar = (x: number, z: number, len: number, rotY: number) => {
    // Lower muddy bank sitting firmly in the paddy mud bed
    const mudShape = new THREE.Shape();
    mudShape.moveTo(-0.62, -0.14);
    mudShape.lineTo(-0.32, 0.14);
    mudShape.lineTo(0.32, 0.14);
    mudShape.lineTo(0.62, -0.14);
    mudShape.closePath();
    const mudGeo = trackGeo(new THREE.ExtrudeGeometry(mudShape, { depth: len, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }));
    mudGeo.center();
    addM(root, mudGeo, m.mudBank, x, 0.0, z, 0, rotY, 0, true, true);
    // Subtle grassy crest strip along top of dike
    const crestShape = new THREE.Shape();
    crestShape.moveTo(-0.3, 0);
    crestShape.lineTo(-0.22, 0.06);
    crestShape.lineTo(0.22, 0.06);
    crestShape.lineTo(0.3, 0);
    crestShape.closePath();
    const crestGeo = trackGeo(new THREE.ExtrudeGeometry(crestShape, { depth: len, bevelEnabled: false }));
    crestGeo.center();
    addM(root, crestGeo, m.grassField, x, 0.155, z, 0, rotY, 0, false, true);
  };
  ([-5.5, -14.5, -24.5, 6.2] as const).forEach((bz) => {
    buildBundBar(0, bz, 48, Math.PI / 2);
  });
  ([-10.5, 10.5] as const).forEach((bx) => {
    buildBundBar(bx, -14, 44, 0);
  });

  // Helper to keep the walkable mud footpath clear for staging Bayu/Budi
  const isNearPath = (x: number, z: number, margin: number) => {
    const approxCenterX =
      z > 0
        ? THREE.MathUtils.lerp(0, -0.35, Math.min(1, z / 14))
        : z > -16
          ? THREE.MathUtils.lerp(0, -0.45, Math.min(1, Math.abs(z) / 16))
          : THREE.MathUtils.lerp(-0.45, 0.8, Math.min(1, (Math.abs(z) - 16) / 24));
    return Math.abs(x - approxCenterX) < pathWidth * 0.5 + margin;
  };

  // Dense lush green swaying rice stalks scaled proportionally to characters (root-locked!)
  const greenBladeGeo = createRiceBladeGeo(0.42, 0.032, 0.13, trackGeo);
  const isNearBund = (x: number, z: number) =>
    Math.abs(z + 5.5) < 0.72 ||
    Math.abs(z + 14.5) < 0.72 ||
    Math.abs(z + 24.5) < 0.72 ||
    Math.abs(z - 6.2) < 0.72 ||
    Math.abs(x + 10.5) < 0.72 ||
    Math.abs(x - 10.5) < 0.72;
  buildRiceFieldInstanced(
    root,
    greenBladeGeo,
    m.riceStalkGreen,
    2200,
    [-22, -1.0],
    [-34, 11],
    -0.08,
    [0x4ba834, 0x5cbd3e, 0x3f8f2d, 0x6ec647],
    (x, z) => isNearPath(x, z, 0.78) || isNearBund(x, z),
    [0.84, 1.12],
    1,
  );
  buildRiceFieldInstanced(
    root,
    greenBladeGeo,
    m.riceStalkGreen,
    2200,
    [1.0, 22],
    [-34, 11],
    -0.08,
    [0x4da936, 0x61be40, 0x3d8a2c, 0x71c74a],
    (x, z) => isNearPath(x, z, 0.78) || isNearBund(x, z),
    [0.84, 1.12],
    17,
  );

  // Soft grass tufts lining the sloping edges of the pematang
  const tuftGeo = createRiceBladeGeo(0.2, 0.024, 0.08, trackGeo);
  buildRiceFieldInstanced(
    root,
    tuftGeo,
    m.grassBlade,
    460,
    [-2.4, 2.4],
    [-26, 12],
    -0.02,
    [0x538c34, 0x67a340, 0x457929],
    (x, z) => isNearPath(x, z, -0.18) || !isNearPath(x, z, 0.52),
    [0.78, 1.15],
    33,
  );

  // Rustic bamboo irrigation water spout on the right bank
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.8, 0.25, -4.2),
    new THREE.Vector3(1.65, 0.12, -4.0),
    new THREE.Vector3(1.18, 0.06, -3.95),
  ]);
  addM(root, trackGeo(new THREE.TubeGeometry(pipeCurve, 12, 0.065, 10, false)), m.bambooPole);
  // Subtle stakes along far curve
  ([-12, -20, -28] as const).forEach((sz, si) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 1.15, 10)), m.bambooPole, si % 2 === 0 ? -1.45 : 1.55, 0.46, sz, 0.06, 0, si % 2 === 0 ? -0.1 : 0.1);
  });

  // Flanking tropical coconut palms framing the vista cleanly without obstructing center
  const palm1 = buildCoconutPalm(m, trackGeo, 7.2, 0.9, 0.35);
  palm1.group.position.set(-11.5, -0.2, -16);
  const palm2 = buildCoconutPalm(m, trackGeo, 6.4, -0.8, 0.2);
  palm2.group.position.set(12.2, -0.2, -21);
  const palm3 = buildCoconutPalm(m, trackGeo, 7.8, 0.55, -0.3);
  palm3.group.position.set(-16.5, -0.2, -29);
  const palm4 = buildCoconutPalm(m, trackGeo, 6.8, -0.65, -0.2);
  palm4.group.position.set(16.0, -0.2, -28);
  root.add(palm1.group, palm2.group, palm3.group, palm4.group);

  // Layered distant smooth mountain range backdrop
  buildMountainRange(
    root,
    -58,
    130,
    [
      [-36, 9.5],
      [-14, 15.2],
      [6, 11.4],
      [24, 17.6],
      [44, 10.2],
    ],
    m.mountainFar,
    trackGeo,
  );
  buildMountainRange(
    root,
    -44,
    115,
    [
      [-32, 6.2],
      [-10, 8.8],
      [12, 7.2],
      [32, 9.5],
    ],
    m.mountainMid,
    trackGeo,
  );

  // Tiny distant tree line cluster silhouette along horizon
  const distTrees = [
    [-19, -35, 1.3], [-14, -36, 1.0], [-7, -37, 1.15],
    [8, -36, 1.2], [14, -35, 1.35], [21, -34, 1.1],
  ];
  distTrees.forEach(([tx, tz, sc]) => {
    const t = buildTropicalTree(m, trackGeo, sc);
    t.group.position.set(tx, -0.25, tz);
    root.add(t.group);
  });

  const palms = [palm1, palm2, palm3, palm4];

  // Visible bright morning/midday radiant sun peeking above the mountain ridge
  buildScenicSun(root, [-28, 34, -82], 0xfff8d6, 0xffe49e, 5.2, trackGeo, trackMat, trackTex);

  // Soaring white egrets (burung sawah) gliding gracefully across the blue sky
  const birds = buildFlyingBirdFlock(
    root,
    {
      count: 6,
      center: [0, 0, -24],
      radiusX: 16,
      radiusZ: 10,
      baseY: 11.5,
      bodyColor: 0xf8fafc,
      wingColor: 0xe2e8f0,
      beakColor: 0xf59e0b,
      scale: 0.92,
      speed: 0.24,
    },
    trackGeo,
    trackMat,
  );

  // Cute Indonesian farm ducks paddling on flooded rice water + waddling on grassy side edges
  const ducks = buildDuckFlock(
    root,
    [
      { x: -3.6, y: -0.055, z: -3.5, radius: 1.05, speed: 0.36, phase: 0.2, isWhite: true, onWater: true, scale: 1.0 },
      { x: -4.4, y: -0.055, z: -4.9, radius: 0.95, speed: 0.32, phase: 1.8, isWhite: false, onWater: true, scale: 0.95 },
      { x: 4.1, y: -0.055, z: -5.8, radius: 1.15, speed: 0.3, phase: 3.1, isWhite: true, onWater: true, scale: 1.02 },
      { x: 3.4, y: -0.055, z: -2.4, radius: 0.85, speed: 0.38, phase: 4.4, isWhite: false, onWater: true, scale: 0.9 },
      { x: 1.55, y: -0.02, z: 3.2, radius: 0.45, speed: 0.42, phase: 0.7, isWhite: true, onWater: false, scale: 0.85 },
      { x: -1.6, y: -0.02, z: -1.4, radius: 0.42, speed: 0.45, phase: 2.3, isWhite: false, onWater: false, scale: 0.82 },
    ],
    trackGeo,
    trackMat,
  );

  return {
    root,
    animate: (dt, elapsed) => {
      // Rice stalks now sway strictly at their tips via GPU wind shader — roots stay planted!
      palms.forEach((p, idx) => {
        p.crown.rotation.z = Math.sin(elapsed * 0.9 + idx * 1.3) * 0.045;
        p.crown.rotation.x = Math.cos(elapsed * 0.75 + idx) * 0.025;
      });
      birds.update(dt, elapsed);
      ducks.update(dt, elapsed);
    },
  };
}

// =========================================================================
// LOCATION 2: EKSTERIOR & TERAS SAUNG SAWAH (Open deck overlooking paddies)
// =========================================================================
export function buildSaungEksterior(
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): BuiltLokasiScene {
  const root = new THREE.Group();
  root.name = 'LokasiSaungEksterior';

  // Continuous earth + dark paddy soil bed + calm translucent rice field vista behind saung
  addM(root, trackGeo(new THREE.PlaneGeometry(360, 360)), m.grassField, 0, -0.22, -14, -Math.PI / 2, 0, 0, false, true);
  addM(root, trackGeo(new THREE.PlaneGeometry(120, 90)), m.mudBank, 0, -0.15, -24, -Math.PI / 2, 0, 0, false, true);
  addM(root, trackGeo(new THREE.PlaneGeometry(120, 90)), m.paddyWaterDay, 0, -0.07, -24, -Math.PI / 2, 0, 0, false, true);

  // Raised visible rice paddy dikes (tanggul sawah) dividing the plots behind the saung
  const buildSaungBund = (x: number, z: number, len: number, rotY: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.58, -0.14);
    sh.lineTo(-0.3, 0.14);
    sh.lineTo(0.3, 0.14);
    sh.lineTo(0.58, -0.14);
    sh.closePath();
    const g = trackGeo(new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }));
    g.center();
    addM(root, g, m.mudBank, x, 0.0, z, 0, rotY, 0, true, true);
    const topSh = new THREE.Shape();
    topSh.moveTo(-0.28, 0);
    topSh.lineTo(-0.2, 0.06);
    topSh.lineTo(0.2, 0.06);
    topSh.lineTo(0.28, 0);
    topSh.closePath();
    const tg = trackGeo(new THREE.ExtrudeGeometry(topSh, { depth: len, bevelEnabled: false }));
    tg.center();
    addM(root, tg, m.grassField, x, 0.155, z, 0, rotY, 0, false, true);
  };
  ([-6.5, -15.5, -25.0] as const).forEach((bz) => buildSaungBund(0, bz, 52, Math.PI / 2));
  ([-11.5, 11.5] as const).forEach((bx) => buildSaungBund(bx, -16, 42, 0));

  // Raised packed-earth embankment under the saung (grounded cleanly y = 0.000)
  const moundShape = new THREE.Shape();
  moundShape.absellipse(0, 0, 6.2, 4.4, 0, Math.PI * 2, false, 0);
  const moundGeo = trackGeo(
    new THREE.ExtrudeGeometry(moundShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.55, bevelSegments: 4 }),
  );
  addM(root, moundGeo, m.yardEarth, 0, -0.22, 1.2, Math.PI / 2, 0, 0, false, true);

  // Cozy spacious elevated SAUNG SAWAH centered around (0, 0, 0) with clear open seating deck
  const deckW = 4.6;
  const deckD = 3.2;
  const deckY = 0.62;
  const postPositions: Array<[number, number]> = [
    [-deckW * 0.45, -deckD * 0.44],
    [deckW * 0.45, -deckD * 0.44],
    [-deckW * 0.45, deckD * 0.44],
    [deckW * 0.45, deckD * 0.44],
  ];

  // Smooth river-stone plinths & rounded timber stilts
  postPositions.forEach(([px, pz]) => {
    const stoneGeo = trackGeo(new THREE.SphereGeometry(0.24, 16, 12));
    const st = addM(root, stoneGeo, m.riverStone, px, 0.06, pz);
    st.scale.set(1.15, 0.52, 1.15);
    addM(root, trackGeo(new THREE.CylinderGeometry(0.095, 0.115, 3.05, 16)), m.woodAged, px, 1.54, pz);
  });

  // Heavy rounded cross-beams under deck
  ([-deckD * 0.44, deckD * 0.44] as const).forEach((pz) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.075, 0.075, deckW + 0.3, 14)), m.woodDark, 0, deckY - 0.1, pz, 0, 0, Math.PI / 2);
  });
  ([-deckW * 0.45, deckW * 0.45] as const).forEach((px) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.075, 0.075, deckD + 0.3, 14)), m.woodDark, px, deckY - 0.1, 0, Math.PI / 2, 0, 0);
  });

  // Smooth rounded bamboo deck slats forming a generous flat sitting floor
  const slatCount = 24;
  for (let i = 0; i < slatCount; i++) {
    const z = -deckD * 0.46 + (i / (slatCount - 1)) * deckD * 0.92;
    addM(root, trackGeo(new THREE.CapsuleGeometry(0.052, deckW - 0.08, 4, 10)), m.bambooPole, 0, deckY, z, 0, 0, Math.PI / 2);
  }

  // Flat woven pandan floor mat (tikar) resting flush on center-back deck leaving wide room for characters
  addM(root, trackGeo(new THREE.PlaneGeometry(2.8, 1.75)), m.pandanMat, 0, deckY + 0.056, -0.15, -Math.PI / 2, 0, 0, false, true);

  // Subtle woven bamboo half-wall backrest on back side (low enough to still see green rice vista!)
  addM(root, trackGeo(new THREE.CylinderGeometry(0.042, 0.042, deckW * 0.9, 12)), m.bambooPole, 0, deckY + 0.56, -deckD * 0.44, 0, 0, Math.PI / 2);
  for (let p = -3; p <= 3; p++) {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 10)), m.bambooPole, p * 0.62, deckY + 0.28, -deckD * 0.44);
  }
  // Low side bamboo armrests
  ([-deckW * 0.45, deckW * 0.45] as const).forEach((px) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.04, 0.04, deckD * 0.88, 12)), m.bambooPole, px, deckY + 0.56, 0, Math.PI / 2, 0, 0);
  });

  // Front wooden entrance step ladder seated flush on yard earth
  ([-0.48, 0.48] as const).forEach((lx) => {
    const rail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.02, deckD * 0.44 + 0.92),
      new THREE.Vector3(lx, deckY, deckD * 0.44 + 0.08),
    ]);
    addM(root, trackGeo(new THREE.TubeGeometry(rail, 10, 0.045, 10, false)), m.woodWarm);
  });
  for (let s = 0; s < 3; s++) {
    const t = (s + 0.55) / 3.1;
    addM(root, trackGeo(new THREE.CapsuleGeometry(0.036, 0.92, 4, 10)), m.bambooPole, 0, 0.04 + t * (deckY - 0.04), deckD * 0.44 + 0.92 - t * 0.84, 0, 0, Math.PI / 2);
  }

  // Corner diagonal timber knee braces supporting eaves
  postPositions.forEach(([px, pz]) => {
    const dirX = px > 0 ? -1 : 1;
    const br = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 2.25, pz),
      new THREE.Vector3(px + dirX * 0.55, 2.95, pz),
    ]);
    addM(root, trackGeo(new THREE.TubeGeometry(br, 8, 0.038, 10, false)), m.woodDark);
  });

  // Top roof beam collar frame
  ([-deckD * 0.44, deckD * 0.44] as const).forEach((pz) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.068, 0.068, deckW + 0.45, 14)), m.woodDark, 0, 3.04, pz, 0, 0, Math.PI / 2);
  });
  ([-deckW * 0.45, deckW * 0.45] as const).forEach((px) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.068, 0.068, deckD + 0.45, 14)), m.woodDark, px, 3.04, 0, Math.PI / 2, 0, 0);
  });

  // Steep organic rumbia thatched gable roof with gently flared curved eaves
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.65, -0.15);
  roofShape.quadraticCurveTo(-1.05, 0.65, 0, 1.95);
  roofShape.quadraticCurveTo(1.05, 0.65, 2.65, -0.15);
  roofShape.lineTo(2.42, -0.28);
  roofShape.quadraticCurveTo(0.95, 0.42, 0, 1.56);
  roofShape.quadraticCurveTo(-0.95, 0.42, -2.42, -0.28);
  roofShape.closePath();
  const roofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, { depth: 5.75, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3 }),
  );
  roofGeo.center();
  addM(root, roofGeo, m.rumbiaThatch, 0, 3.85, 0, 0, Math.PI / 2, 0);
  // Bamboo ridge beam cap + subtle zinc strip trim
  addM(root, trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 5.95, 14)), m.bambooPole, 0, 4.94, 0, 0, 0, Math.PI / 2);
  addM(root, trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 5.9, 10)), m.zincTrim, 0, 5.01, 0, 0, 0, Math.PI / 2);

  // Subtle bamboo woven lantern hanging on side corner (sways softly in breeze)
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(1.9, 2.95, 1.2);
  root.add(lanternPivot);
  addM(lanternPivot, trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 8)), m.woodDark, 0, -0.18, 0);
  const lampShadeGeo = trackGeo(new THREE.LatheGeometry([
    new THREE.Vector2(0.04, 0.08),
    new THREE.Vector2(0.14, 0.02),
    new THREE.Vector2(0.16, -0.08),
    new THREE.Vector2(0.11, -0.16),
    new THREE.Vector2(0.0, -0.16),
  ], 16));
  addM(lanternPivot, lampShadeGeo, m.rattanShade, 0, -0.44, 0);
  addM(lanternPivot, trackGeo(new THREE.SphereGeometry(0.065, 12, 10)), m.lanternGlow, 0, -0.48, 0);

  // Rich green rice field behind and around the saung scaled proportionally to characters
  const greenBladeGeo = createRiceBladeGeo(0.42, 0.032, 0.13, trackGeo);
  const isSaungBund = (x: number, z: number) =>
    Math.abs(z + 6.5) < 0.72 ||
    Math.abs(z + 15.5) < 0.72 ||
    Math.abs(z + 25.0) < 0.72 ||
    Math.abs(x + 11.5) < 0.72 ||
    Math.abs(x - 11.5) < 0.72;
  buildRiceFieldInstanced(
    root,
    greenBladeGeo,
    m.riceStalkGreen,
    2400,
    [-26, 26],
    [-34, -3.5],
    -0.08,
    [0x4ba834, 0x5cbd3e, 0x3f8f2d, 0x6ec647],
    isSaungBund,
    [0.84, 1.12],
    7,
  );
  buildRiceFieldInstanced(
    root,
    greenBladeGeo,
    m.riceStalkGreen,
    1100,
    [-24, 24],
    [-3.5, 8],
    -0.08,
    [0x4ba834, 0x61be40, 0x3e8d2c],
    (x, z) => Math.hypot(x / 6.8, (z - 1.0) / 4.8) < 1.0 || isSaungBund(x, z),
    [0.84, 1.1],
    19,
  );

  // Lush coconut palms and tropical shade tree framing the saung on the embankment flanks
  const palmL = buildCoconutPalm(m, trackGeo, 7.1, 0.85, 0.25);
  palmL.group.position.set(-5.8, -0.02, -0.8);
  const palmR = buildCoconutPalm(m, trackGeo, 6.2, -0.75, 0.3);
  palmR.group.position.set(6.4, -0.02, -2.5);
  const shadeL = buildTropicalTree(m, trackGeo, 0.92);
  shadeL.group.position.set(-8.6, -0.1, -6.5);
  const shadeR = buildTropicalTree(m, trackGeo, 1.05);
  shadeR.group.position.set(9.2, -0.1, -7.8);
  root.add(palmL.group, palmR.group, shadeL.group, shadeR.group);

  // Layered distant smooth hills framing the background vista
  buildMountainRange(
    root,
    -58,
    130,
    [
      [-34, 9],
      [-10, 14],
      [12, 11],
      [34, 15.5],
    ],
    m.mountainFar,
    trackGeo,
  );
  buildMountainRange(
    root,
    -44,
    115,
    [
      [-28, 5.5],
      [0, 8.2],
      [28, 6.4],
    ],
    m.mountainMid,
    trackGeo,
  );

  // Bright radiant midday sun peeking warmly over the saung horizon hills
  buildScenicSun(root, [26, 36, -86], 0xfff8d6, 0xffe296, 5.2, trackGeo, trackMat, trackTex);

  const birds = buildFlyingBirdFlock(
    root,
    {
      count: 6,
      center: [0, 0, -20],
      radiusX: 15,
      radiusZ: 9,
      baseY: 12.2,
      bodyColor: 0xf8fafc,
      wingColor: 0xe2e8f0,
      scale: 0.9,
      speed: 0.22,
    },
    trackGeo,
    trackMat,
  );

  const ducks = buildDuckFlock(
    root,
    [
      { x: -6.8, y: -0.045, z: -7.5, radius: 1.2, speed: 0.34, phase: 0.4, isWhite: true, onWater: true, scale: 0.96 },
      { x: -8.1, y: -0.045, z: -8.8, radius: 1.0, speed: 0.3, phase: 2.1, isWhite: false, onWater: true, scale: 0.9 },
      { x: 7.4, y: -0.045, z: -8.2, radius: 1.25, speed: 0.32, phase: 3.4, isWhite: true, onWater: true, scale: 0.98 },
      { x: 6.2, y: -0.045, z: -6.6, radius: 0.95, speed: 0.38, phase: 5.0, isWhite: false, onWater: true, scale: 0.92 },
    ],
    trackGeo,
    trackMat,
  );

  return {
    root,
    animate: (dt, elapsed) => {
      palmL.crown.rotation.z = Math.sin(elapsed * 0.9) * 0.045;
      palmR.crown.rotation.z = Math.sin(elapsed * 0.95 + 1.2) * 0.045;
      lanternPivot.rotation.z = Math.sin(elapsed * 1.65) * 0.07;
      birds.update(dt, elapsed);
      ducks.update(dt, elapsed);
    },
  };
}

// =========================================================================
// LOCATION 3: HALAMAN DEPAN RUMAH DESA SEDERHANA (Golden hour closing)
// =========================================================================
export function buildRumahDesa(
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): BuiltLokasiScene {
  const root = new THREE.Group();
  root.name = 'LokasiRumahDesa';

  // Continuous lush grassy rural ground + wide open clear packed-earth front yard at center
  addM(root, trackGeo(new THREE.PlaneGeometry(360, 360)), m.grassField, 0, -0.06, -10, -Math.PI / 2, 0, 0, false, true);

  const yardShape = new THREE.Shape();
  yardShape.absellipse(0, 0, 9.2, 6.8, 0, Math.PI * 2, false, 0);
  const yardGeo = trackGeo(new THREE.ShapeGeometry(yardShape, 32));
  addM(root, yardGeo, m.yardEarth, 0, -0.015, 2.2, -Math.PI / 2, 0, 0, false, true);

  // Subtle flat stepping stones leading from foreground up to porch steps (flush y = 0.004)
  [
    [0, 5.2, 0.55, 0.36],
    [0.12, 4.15, 0.58, 0.38],
    [-0.08, 3.05, 0.62, 0.38],
    [0.04, 2.0, 0.56, 0.36],
  ].forEach(([sx, sz, rx, rz]) => {
    const stone = addM(root, trackGeo(new THREE.CylinderGeometry(rx, rx * 1.04, 0.045, 16)), m.cobblePath, sx, 0.005, sz, 0, 0.15, 0, false, true);
    stone.scale.set(1, 1, rz / rx);
  });

  // House main structure set slightly behind center (`z = -3.8`) leaving generous empty yard for characters
  const house = new THREE.Group();
  house.position.set(0, 0, -3.6);
  root.add(house);

  // Raised concrete/stone porch & house plinth foundation
  const plinthShape = new THREE.Shape();
  plinthShape.moveTo(-4.8, -2.6);
  plinthShape.lineTo(4.8, -2.6);
  plinthShape.lineTo(4.8, 2.8);
  plinthShape.lineTo(-4.8, 2.8);
  plinthShape.closePath();
  addM(house, createBevelShape(plinthShape, 0.34, 0.04, trackGeo), m.plasterPlinth, 0, 0.17, 0.15, Math.PI / 2, 0, 0);

  // Two clean front porch steps
  addM(house, createBevelShape(new THREE.Shape().moveTo(-1.3, -0.35).lineTo(1.3, -0.35).lineTo(1.3, 0.35).lineTo(-1.3, 0.35), 0.16, 0.02, trackGeo), m.plasterPlinth, 0, 0.08, 3.2, Math.PI / 2, 0, 0);

  // Warm weathered cream-ochre plastered main walls
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-4.5, -2.3);
  wallShape.lineTo(4.5, -2.3);
  wallShape.lineTo(4.5, 1.35);
  wallShape.lineTo(-4.5, 1.35);
  wallShape.closePath();
  addM(house, createBevelShape(wallShape, 3.25, 0.05, trackGeo), m.plasterWarm, 0, 1.96, -0.5, Math.PI / 2, 0, 0);

  // Gable triangular upper wall ends
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.0, 0);
  gableShape.lineTo(2.0, 0);
  gableShape.lineTo(0, 1.95);
  gableShape.closePath();
  const gableGeo = createBevelShape(gableShape, 8.95, 0.03, trackGeo);
  addM(house, gableGeo, m.plasterWarm, 0, 4.18, -0.5, 0, Math.PI / 2, 0);

  // Paneled warm wooden front door with carved frame & brass handle
  addM(house, createBevelShape(new THREE.Shape().moveTo(-0.72, -1.18).lineTo(0.72, -1.18).lineTo(0.72, 1.18).lineTo(-0.72, 1.18), 0.12, 0.02, trackGeo), m.woodDark, 0, 1.54, 1.36);
  addM(house, createBevelShape(new THREE.Shape().moveTo(-0.56, -1.08).lineTo(0.56, -1.08).lineTo(0.56, 1.08).lineTo(-0.56, 1.08), 0.08, 0.02, trackGeo), m.woodWarm, 0, 1.5, 1.4);
  addM(house, trackGeo(new THREE.SphereGeometry(0.05, 12, 10)), m.zincTrim, 0.4, 1.42, 1.48);

  // Two traditional Indonesian shuttered louver windows glowing warmly inside
  ([-2.55, 2.55] as const).forEach((wx) => {
    addM(house, createBevelShape(new THREE.Shape().moveTo(-0.78, -0.78).lineTo(0.78, -0.78).lineTo(0.78, 0.78).lineTo(-0.78, 0.78), 0.14, 0.02, trackGeo), m.woodDark, wx, 1.88, 1.36);
    addM(house, trackGeo(new THREE.PlaneGeometry(1.32, 1.32)), m.windowGlow, wx, 1.88, 1.43);
    // Cross muntin bars
    addM(house, trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.36, 8)), m.woodDark, wx, 1.88, 1.45);
    addM(house, trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.36, 8)), m.woodDark, wx, 1.88, 1.45, 0, 0, Math.PI / 2);
    // Open wooden shutters flanking left/right
    ([-0.92, 0.92] as const).forEach((sx, si) => {
      addM(house, createBevelShape(new THREE.Shape().moveTo(-0.24, -0.72).lineTo(0.24, -0.72).lineTo(0.24, 0.72).lineTo(-0.24, 0.72), 0.05, 0.015, trackGeo), m.woodWarm, wx + sx, 1.88, 1.44, 0, si === 0 ? 0.28 : -0.28, 0);
    });
  });

  // Front porch (teras) wooden columns resting on stone pedestals
  ([-4.2, -1.55, 1.55, 4.2] as const).forEach((cx) => {
    const pedShape = new THREE.Shape().moveTo(-0.22, -0.22).lineTo(0.22, -0.22).lineTo(0.22, 0.22).lineTo(-0.22, 0.22);
    addM(house, createBevelShape(pedShape, 0.42, 0.03, trackGeo), m.plasterPlinth, cx, 0.54, 2.58, Math.PI / 2, 0, 0);
    addM(house, trackGeo(new THREE.CylinderGeometry(0.095, 0.11, 2.55, 16)), m.woodDark, cx, 2.02, 2.58);
  });
  // Porch top timber beam
  addM(house, trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 9.0, 14)), m.woodDark, 0, 3.25, 2.58, 0, 0, Math.PI / 2);

  // Terracotta genteng pitched gable roof spanning main house + overhanging front porch
  const roofProfile = new THREE.Shape();
  roofProfile.moveTo(-3.95, 0.0);
  roofProfile.quadraticCurveTo(-1.8, 0.9, 0, 2.25);
  roofProfile.quadraticCurveTo(1.8, 0.9, 3.95, 0.0);
  roofProfile.lineTo(3.7, -0.22);
  roofProfile.quadraticCurveTo(1.6, 0.65, 0, 1.9);
  roofProfile.quadraticCurveTo(-1.6, 0.65, -3.7, -0.22);
  roofProfile.closePath();
  const houseRoofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofProfile, { depth: 10.6, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3 }),
  );
  houseRoofGeo.center();
  addM(house, houseRoofGeo, m.terracottaRoof, 0, 4.3, 0.15, 0, Math.PI / 2, 0);
  // Curved terracotta ridge cap
  addM(house, trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 10.85, 16)), m.terracottaPot, 0, 5.45, 0.15, 0, 0, Math.PI / 2);

  // Warm hanging porch lantern right above doorway
  const porchLantern = new THREE.Group();
  porchLantern.position.set(0, 3.16, 2.28);
  house.add(porchLantern);
  addM(porchLantern, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8)), m.woodDark, 0, -0.16, 0);
  addM(porchLantern, trackGeo(new THREE.SphereGeometry(0.12, 14, 12)), m.lanternGlow, 0, -0.38, 0);
  addM(porchLantern, trackGeo(new THREE.ConeGeometry(0.22, 0.12, 16)), m.woodDark, 0, -0.28, 0);

  // Warm golden porch accent glow light (non-shadow casting for performance)
  const porchLight = new THREE.PointLight(0xffbe66, 2.6, 9, 1.5);
  porchLight.position.set(0, 2.65, 2.35);
  house.add(porchLight);

  // Terracotta flower pots on porch flanks
  ([-3.5, 3.5] as const).forEach((px) => {
    const potPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.28, 0.38),
      new THREE.Vector2(0.32, 0.44),
      new THREE.Vector2(0.26, 0.46),
      new THREE.Vector2(0.22, 0.36),
    ];
    addM(house, trackGeo(new THREE.LatheGeometry(potPts, 18)), m.terracottaPot, px, 0.34, 2.25);
    const bushGeo = trackGeo(new THREE.SphereGeometry(0.34, 14, 12));
    addM(house, bushGeo, m.foliageLush, px, 0.88, 2.25);
    addM(house, trackGeo(new THREE.SphereGeometry(0.24, 12, 10)), m.foliageWarm, px + 0.14, 1.05, 2.32);
  });

  // Rustic bamboo garden fence along the left & right flanks of the yard
  const buildFenceSegment = (startX: number, dir: number, z: number) => {
    for (let i = 0; i < 4; i++) {
      const fx = startX + dir * i * 1.4;
      addM(root, trackGeo(new THREE.CylinderGeometry(0.048, 0.055, 1.05, 10)), m.bambooPole, fx, 0.5, z);
    }
    ([0.38, 0.78] as const).forEach((ry) => {
      addM(root, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 4.6, 10)), m.bambooPole, startX + dir * 2.1, ry, z, 0, 0, Math.PI / 2);
    });
  };
  buildFenceSegment(-5.2, -1, 1.8);
  buildFenceSegment(5.2, 1, 1.8);

  // Lush shade trees framing the house on left/right so sunlight filters across the front yard
  const treeL = buildTropicalTree(m, trackGeo, 1.35);
  treeL.group.position.set(-8.2, -0.04, -1.6);
  const treeR = buildTropicalTree(m, trackGeo, 1.25);
  treeR.group.position.set(8.6, -0.04, -0.8);
  const palmBack = buildCoconutPalm(m, trackGeo, 8.6, -0.9, -0.35);
  palmBack.group.position.set(7.4, -0.04, -8.5);
  const treeBackL = buildTropicalTree(m, trackGeo, 1.45);
  treeBackL.group.position.set(-10.5, -0.04, -10.0);
  root.add(treeL.group, treeR.group, palmBack.group, treeBackL.group);

  // Distant warm evening mountain silhouette behind the house
  buildMountainRange(
    root,
    -56,
    130,
    [
      [-32, 9.5],
      [-6, 13.8],
      [18, 11.2],
      [38, 16.0],
    ],
    m.mountainWarmFar,
    trackGeo,
  );

  // Warm golden afternoon sun low behind the trees & village hills
  buildScenicSun(root, [-24, 20, -78], 0xffd782, 0xff9a44, 6.4, trackGeo, trackMat, trackTex);

  const birds = buildFlyingBirdFlock(
    root,
    {
      count: 5,
      center: [0, 0, -18],
      radiusX: 16,
      radiusZ: 9,
      baseY: 13.0,
      bodyColor: 0x3f322a,
      wingColor: 0x5c4738,
      beakColor: 0x7c4f28,
      scale: 0.88,
      speed: 0.25,
    },
    trackGeo,
    trackMat,
  );

  // Free-range farm ducks waddling near the bamboo yard fence (leaving center yard clear!)
  const ducks = buildDuckFlock(
    root,
    [
      { x: -5.4, y: -0.015, z: 3.1, radius: 0.65, speed: 0.42, phase: 0.5, isWhite: true, onWater: false, scale: 0.88 },
      { x: -6.2, y: -0.015, z: 3.7, radius: 0.55, speed: 0.46, phase: 2.2, isWhite: false, onWater: false, scale: 0.84 },
      { x: 5.5, y: -0.015, z: 2.9, radius: 0.6, speed: 0.4, phase: 3.9, isWhite: true, onWater: false, scale: 0.86 },
    ],
    trackGeo,
    trackMat,
  );

  return {
    root,
    animate: (dt, elapsed) => {
      treeL.canopy.rotation.z = Math.sin(elapsed * 0.65) * 0.018;
      treeR.canopy.rotation.z = Math.sin(elapsed * 0.72 + 1.1) * 0.018;
      palmBack.crown.rotation.z = Math.sin(elapsed * 0.9) * 0.04;
      porchLantern.rotation.z = Math.sin(elapsed * 1.4) * 0.045;
      porchLight.intensity = 2.45 + Math.sin(elapsed * 3.1) * 0.14;
      birds.update(dt, elapsed);
      ducks.update(dt, elapsed);
    },
  };
}
