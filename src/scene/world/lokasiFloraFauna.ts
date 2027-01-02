import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { LokasiMaterialSet } from './lokasiMaterials';
import {
  getRiverSignedDist,
  getStudioGroundY,
  getTelagaSignedDist,
  isNearRiverOrWaterfall,
  pushCircleOutOfStaticObstacles,
  registerBoxColliders,
  registerCircleColliders,
  registerClimbableTargets,
  registerSolidSurfaces,
  syncAnimalObstacles,
} from './studioCollision';

export type TerrainSampler = (x: number, z: number) => number;

export interface FloraFaunaAnimator {
  update: (dt: number, elapsed: number) => void;
  dispose?: () => void;
}

const _obj = new THREE.Object3D();
const _wingObj = new THREE.Object3D();
const _color = new THREE.Color();

/** Deterministic pseudo-random [0, 1) */
function hash01(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Shared exclusion check keeping main footpath, house footprint, saung & bridge unobstructed */
function isClearForFlora(x: number, z: number, allowYardEdge = false): boolean {
  // Keep main pematang walking path clear
  if (Math.abs(x) < 2.5 && z > -42 && z < 18) return false;
  // Keep Saung Sawah structure & stepping path clear
  if (x > -11.8 && x < -4.2 && z > -3.8 && z < 3.4) return false;
  // Keep bamboo bridge & east stepping stones clear
  if (x > 0.4 && x < 13.8 && z > 1.4 && z < 4.4) return false;
  // Keep Rumah Desa Besar interior & entire extended smooth front yard plot clear
  if (x > 9.4 && x < 26.8 && z > -8.6 && z < 6.4) return false;
  if (!allowYardEdge && x > 5.5 && x < 36.5 && z > -9.2 && z < 29.0) return false;
  // Keep Jalan Keluar Desa country road corridor clear of obstructive trees and bushes
  if (Math.abs(x - 21.2) < 3.2 && z >= 6.0 && z <= 68.0) return false;
  // Keep Pangkalan Pesawat Angkasa ERBEA south clearing completely unobstructed
  if (x > -6.5 && x < 48.5 && z > 46.5 && z < 86.5) return false;
  // Keep Rumah Bayu (treehouse), giant tree, Studio ERBEA compound, parking plaza & connecting road clear
  if (x > 36.2 && x < 74.0 && z > -78.0 && z < -38.5) return false;
  if (x > 36.4 && x < 38.8 && z > -48.5 && z < 4.0) return false;
  // Keep Rumah Om Yek, Cek Dan, Dek Dun & Budi compound, front parking pad & south connecting path clear
  if (x > -77.5 && x < -54.5 && z > -2.5 && z < 23.0) return false;
  if (x > -70.0 && x < 10.0 && z > 23.8 && z < 26.8) return false;
  // Keep meandering river, waterfall plunge pool & gorge cliff unobstructed
  if (isNearRiverOrWaterfall(x, z, 1.35)) return false;
  return true;
}

/** Keep open farmable valley plots mostly free of tall trees (allow bushes/flowers near borders) */
function isTallTreeAllowed(x: number, z: number): boolean {
  if (!isClearForFlora(x, z, false)) return false;
  // Keep expansive sawah plots open for clear sightlines
  if (x > -61 && x < 36 && z > -60 && z < 26) return false;
  // Keep all 6 kebun pertanian & animal kandang zones open
  if (x > 35 && x < 67 && z > -41 && z < 30) return false;
  // Keep Rumah Bayu, Studio ERBEA & parking plaza open for curated landscaping
  if (x > 36 && x < 74 && z > -78 && z < -38) return false;
  // Keep Rumah Cek Dan, Dek Dun & Budi west clearing open for clear sightlines
  if (x > -78 && x < -54 && z > -2 && z < 26) return false;
  return true;
}

function finalizeInstanced(
  im: THREE.InstancedMesh,
  parent: THREE.Object3D,
  castShadow = false,
  enableFrustumCull = true,
) {
  im.castShadow = castShadow;
  im.receiveShadow = true;
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.computeBoundingSphere();
  if (im.boundingSphere) im.boundingSphere.radius += enableFrustumCull ? 4.0 : 0;
  im.frustumCulled = enableFrustumCull;
  parent.add(im);
}

/**
 * MIXED FLORA:
 * Replaces pure-cemara perimeter with varied broadleaf tropical trees,
 * wide beringin/acacia shade trees, extra coconut palms, bamboo groves,
 * layered shrubs/bushes, and abundant colorful wildflower clusters.
 * Uses InstancedMesh so draw calls stay low and frame rate stays silky.
 */
export function buildMixedFlora(
  parent: THREE.Object3D,
  m: LokasiMaterialSet,
  getTerrainY: TerrainSampler,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
): FloraFaunaAnimator {
  const root = new THREE.Group();
  root.name = 'FloraCampuran';
  parent.add(root);

  const zones: Array<{ x0: number; x1: number; z0: number; z1: number; seed: number }> = [
    { x0: -92, x1: 92, z0: -94, z1: -63, seed: 11 }, // North foothills
    { x0: -96, x1: -63, z0: -60, z1: 36, seed: 29 }, // West ridge
    { x0: 68, x1: 102, z0: -58, z1: 36, seed: 47 },  // East ridge
    { x0: -62, x1: 58, z0: 33, z1: 56, seed: 71 },   // South hills & tree belt
  ];

  // UV-preserving geometry merger (supports both alpha-cut foliage cards and solid flower/branch geometry)
  const mergeParts = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    let totalVerts = 0;
    const normParts = parts.map((g) => (g.index ? g.toNonIndexed() : g));
    const hasAllUv = normParts.every((g) => Boolean(g.attributes.uv));
    normParts.forEach((g) => {
      totalVerts += g.attributes.position.count;
    });
    const pos = new Float32Array(totalVerts * 3);
    const nrm = new Float32Array(totalVerts * 3);
    const uv = hasAllUv ? new Float32Array(totalVerts * 2) : null;
    let offset = 0;
    normParts.forEach((g) => {
      g.computeVertexNormals();
      const pAttr = g.attributes.position as THREE.BufferAttribute;
      const nAttr = g.attributes.normal as THREE.BufferAttribute;
      pos.set(pAttr.array as Float32Array, offset * 3);
      nrm.set(nAttr.array as Float32Array, offset * 3);
      if (uv && g.attributes.uv) {
        const uvAttr = g.attributes.uv as THREE.BufferAttribute;
        uv.set(uvAttr.array as Float32Array, offset * 2);
      }
      offset += pAttr.count;
      g.dispose();
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return trackGeo(out);
  };

  const makeCard = (
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
    return g;
  };

  const makeLimb = (pts: Array<[number, number, number]>, r: number, segs = 7, radSegs = 6): THREE.BufferGeometry => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    return new THREE.TubeGeometry(curve, segs, r, radSegs, false);
  };

  // -----------------------------------------------------------------------
  // 1. BROADLEAF TROPICAL TREES (Forked curved trunk + alpha-cut leaf cards)
  // -----------------------------------------------------------------------
  const broadTrunkGeo = mergeParts([
    makeLimb([[0, 0, 0], [0.12, 1.1, -0.06], [-0.06, 2.35, 0.05]], 0.22, 8, 7),
    makeLimb([[-0.04, 2.1, 0.03], [-0.62, 2.85, 0.34], [-1.12, 3.45, 0.56]], 0.095, 6, 6),
    makeLimb([[-0.02, 2.18, 0.02], [0.64, 2.92, -0.26], [1.18, 3.55, -0.42]], 0.09, 6, 6),
    makeLimb([[-0.04, 2.25, 0.03], [0.18, 3.05, 0.58], [0.34, 3.72, 1.02]], 0.082, 6, 6),
  ]);
  const broadCrownMainGeo = mergeParts([
    makeCard(3.15, 2.75, 0.0, 4.15, 0.0, 0.14, 0.0, 0.0),
    makeCard(3.05, 2.65, 0.0, 4.18, 0.0, -0.14, Math.PI * 0.5, 0.06),
    makeCard(2.85, 2.55, 0.0, 4.25, 0.0, 0.2, Math.PI * 0.25, -0.05),
    makeCard(3.2, 2.95, 0.0, 4.38, 0.0, -1.16, 0.35, 0.0),
    makeCard(2.45, 2.15, -1.08, 3.62, 0.54, 0.28, 0.52, 0.08),
    makeCard(2.35, 2.08, -1.08, 3.62, 0.54, -0.22, 0.52 + Math.PI * 0.5, -0.08),
  ]);
  const broadCrownSideGeo = mergeParts([
    makeCard(2.45, 2.15, 1.15, 3.68, -0.42, 0.26, -0.48, -0.08),
    makeCard(2.35, 2.08, 1.15, 3.68, -0.42, -0.2, -0.48 + Math.PI * 0.5, 0.06),
    makeCard(2.35, 2.08, 0.32, 3.85, 0.94, 0.3, 0.15, 0.04),
    makeCard(2.25, 2.0, 0.32, 3.85, 0.94, -0.22, 0.15 + Math.PI * 0.5, -0.05),
    makeCard(2.6, 2.35, 0.6, 4.0, -0.15, -1.14, -1.1, 0.0),
    makeCard(2.55, 2.3, -0.58, 3.92, 0.38, -1.12, 1.6, 0.0),
  ]);

  const broadSpots: Array<[number, number, number, number]> = [];
  zones.forEach((zone, zi) => {
    const target = zi === 0 ? 34 : 20;
    for (let i = 0; i < target; i++) {
      const s = zone.seed * 100 + i * 7.13;
      const x = zone.x0 + hash01(s) * (zone.x1 - zone.x0);
      const z = zone.z0 + hash01(s + 3.1) * (zone.z1 - zone.z0);
      if (!isTallTreeAllowed(x, z)) continue;
      broadSpots.push([x, z, 0.78 + hash01(s + 6.4) * 0.72, hash01(s + 9.2) * Math.PI * 2]);
    }
  });

  const broadPalette = [0x3b7a2c, 0x4d8c34, 0x2f6829, 0x629639, 0x568330, 0x729138];
  const bN = broadSpots.length;
  const imBTrunk = new THREE.InstancedMesh(broadTrunkGeo, m.treeTrunk, bN);
  const imBMain = new THREE.InstancedMesh(broadCrownMainGeo, m.broadleafTintCard, bN);
  const imBSide = new THREE.InstancedMesh(broadCrownSideGeo, m.broadleafTintCard, bN);

  broadSpots.forEach(([x, z, sc, ry], i) => {
    const y = getTerrainY(x, z) - 0.18;
    _obj.position.set(x, y, z);
    _obj.rotation.set(0, ry, 0);
    _obj.scale.set(sc * (0.9 + (i % 3) * 0.1), sc * (0.92 + (i % 4) * 0.08), sc * (0.9 + (i % 3) * 0.1));
    _obj.updateMatrix();
    imBTrunk.setMatrixAt(i, _obj.matrix);
    imBMain.setMatrixAt(i, _obj.matrix);
    imBSide.setMatrixAt(i, _obj.matrix);
    _color.setHex(broadPalette[i % broadPalette.length]);
    imBMain.setColorAt(i, _color);
    _color.setHex(broadPalette[(i + 2) % broadPalette.length]);
    imBSide.setColorAt(i, _color);
  });
  [imBTrunk, imBMain, imBSide].forEach((im) => finalizeInstanced(im, root, false));
  registerCircleColliders(broadSpots.map(([x, z, sc]) => ({ x, z, r: 0.28 * sc })));
  registerClimbableTargets(
    broadSpots.map(([x, z, sc], i) => {
      const topY = getTerrainY(x, z) - 0.18 + 4.35 * sc * (0.92 + (i % 4) * 0.08);
      return {
        id: `broad_${i}`,
        kind: 'tree' as const,
        label: 'Pohon Rindang',
        x,
        z,
        topY,
        radius: 1.95 * sc,
        landX: x,
        landZ: z,
        landY: topY,
      };
    }),
  );

  // -----------------------------------------------------------------------
  // 2. WIDE UMBRELLA / ACACIA / BERINGIN TREES (Spreading limbs + flat canopy cards)
  // -----------------------------------------------------------------------
  const acaTrunkGeo = mergeParts([
    makeLimb([[0, 0, 0], [0.08, 1.4, 0.04], [-0.04, 2.75, -0.05]], 0.21, 8, 7),
    makeLimb([[-0.03, 2.55, -0.04], [-1.1, 3.35, 0.45], [-2.05, 3.72, 0.72]], 0.09, 6, 6),
    makeLimb([[-0.02, 2.6, -0.02], [1.18, 3.4, -0.35], [2.15, 3.78, -0.58]], 0.09, 6, 6),
    makeLimb([[0.0, 2.65, 0.02], [0.22, 3.42, 1.15], [0.35, 3.8, 1.98]], 0.082, 6, 6),
    makeLimb([[-0.04, 2.62, -0.04], [-0.28, 3.38, -1.08], [-0.46, 3.76, -1.88]], 0.082, 6, 6),
  ]);
  const acaCapGeo = mergeParts([
    makeCard(4.3, 3.65, 0.0, 4.08, 0.0, -1.28, 0.15, 0.0),
    makeCard(3.6, 3.05, -1.65, 3.92, 0.58, -1.24, 0.75, 0.06),
    makeCard(3.6, 3.05, 1.72, 3.95, -0.45, -1.26, -0.6, -0.05),
    makeCard(3.35, 2.85, 0.3, 3.98, 1.52, -1.22, 1.9, 0.04),
    makeCard(3.35, 2.85, -0.35, 3.94, -1.46, -1.22, -1.8, -0.04),
    // Side skirt cards so low-angle silhouettes look wide & feathery instead of wafer-thin
    makeCard(4.1, 1.75, 0.0, 3.95, 0.0, 0.12, 0.2, 0.0),
    makeCard(4.0, 1.75, 0.0, 3.95, 0.0, -0.1, Math.PI * 0.5 + 0.2, 0.0),
  ]);

  const acaSpots: Array<[number, number, number, number]> = [];
  zones.forEach((zone, zi) => {
    const target = zi === 0 ? 18 : 11;
    for (let i = 0; i < target; i++) {
      const s = zone.seed * 170 + i * 11.3;
      const x = zone.x0 + hash01(s) * (zone.x1 - zone.x0);
      const z = zone.z0 + hash01(s + 2.7) * (zone.z1 - zone.z0);
      if (!isTallTreeAllowed(x, z)) continue;
      acaSpots.push([x, z, 0.8 + hash01(s + 5.9) * 0.65, hash01(s + 8.3) * Math.PI * 2]);
    }
  });
  const acaPalette = [0x4c7a31, 0x5d8b35, 0x6f963a, 0x3f6e2d];
  const imATrunk = new THREE.InstancedMesh(acaTrunkGeo, m.treeTrunk, acaSpots.length);
  const imACap = new THREE.InstancedMesh(acaCapGeo, m.broadleafTintCard, acaSpots.length);
  acaSpots.forEach(([x, z, sc, ry], i) => {
    const y = getTerrainY(x, z) - 0.18;
    _obj.position.set(x, y, z);
    _obj.rotation.set((hash01(i + 4) - 0.5) * 0.05, ry, (hash01(i + 9) - 0.5) * 0.05);
    _obj.scale.set(sc, sc * (0.88 + (i % 3) * 0.12), sc);
    _obj.updateMatrix();
    imATrunk.setMatrixAt(i, _obj.matrix);
    imACap.setMatrixAt(i, _obj.matrix);
    _color.setHex(acaPalette[i % acaPalette.length]);
    imACap.setColorAt(i, _color);
  });
  [imATrunk, imACap].forEach((im) => finalizeInstanced(im, root, false));
  registerCircleColliders(acaSpots.map(([x, z, sc]) => ({ x, z, r: 0.28 * sc })));
  registerClimbableTargets(
    acaSpots.map(([x, z, sc], i) => {
      const topY = getTerrainY(x, z) - 0.18 + 4.08 * sc * (0.88 + (i % 3) * 0.12);
      return {
        id: `acacia_${i}`,
        kind: 'tree' as const,
        label: 'Pohon Beringin',
        x,
        z,
        topY,
        radius: 2.55 * sc,
        landX: x,
        landZ: z,
        landY: topY,
      };
    }),
  );

  // -----------------------------------------------------------------------
  // 3. DISTANT GOLDEN-BLOSSOM / TABEBUYA TREES (Layered alpha-cut blossom cards)
  // -----------------------------------------------------------------------
  const blossomSpots: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 24; i++) {
    const zone = zones[i % zones.length];
    const s = 900 + i * 17.7;
    const x = zone.x0 + hash01(s) * (zone.x1 - zone.x0);
    const z = zone.z0 + hash01(s + 4.4) * (zone.z1 - zone.z0);
    if (!isTallTreeAllowed(x, z)) continue;
    blossomSpots.push([x, z, 0.72 + hash01(s + 7.1) * 0.45, hash01(s + 1.9) * Math.PI * 2]);
  }
  const blossomPalette = [0xf2b5c4, 0xf6c95b, 0xeb8d5a, 0xe8d97c];
  const imBlTrunk = new THREE.InstancedMesh(broadTrunkGeo, m.treeTrunk, blossomSpots.length);
  const imBlMain = new THREE.InstancedMesh(broadCrownMainGeo, m.broadleafTintCard, blossomSpots.length);
  const imBlSide = new THREE.InstancedMesh(broadCrownSideGeo, m.broadleafTintCard, blossomSpots.length);
  blossomSpots.forEach(([x, z, sc, ry], i) => {
    const y = getTerrainY(x, z) - 0.16;
    _obj.position.set(x, y, z);
    _obj.rotation.set(0, ry, 0);
    _obj.scale.setScalar(sc);
    _obj.updateMatrix();
    imBlTrunk.setMatrixAt(i, _obj.matrix);
    imBlMain.setMatrixAt(i, _obj.matrix);
    imBlSide.setMatrixAt(i, _obj.matrix);
    _color.setHex(blossomPalette[i % blossomPalette.length]);
    imBlMain.setColorAt(i, _color);
    _color.setHex(blossomPalette[(i + 1) % blossomPalette.length]);
    imBlSide.setColorAt(i, _color);
  });
  [imBlTrunk, imBlMain, imBlSide].forEach((im) => finalizeInstanced(im, root, false));
  registerCircleColliders(blossomSpots.map(([x, z, sc]) => ({ x, z, r: 0.26 * sc })));
  registerClimbableTargets(
    blossomSpots.map(([x, z, sc], i) => {
      const topY = getTerrainY(x, z) - 0.16 + 4.35 * sc;
      return {
        id: `blossom_${i}`,
        kind: 'tree' as const,
        label: 'Pohon Tabebuya',
        x,
        z,
        topY,
        radius: 1.9 * sc,
        landX: x,
        landZ: z,
        landY: topY,
      };
    }),
  );

  // -----------------------------------------------------------------------
  // 4. BAMBOO GROVES (Arched segmented culms + feathery drooping leaf sprays!)
  // -----------------------------------------------------------------------
  const bambooCulmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 1.8, 0.02),
    new THREE.Vector3(0.32, 3.6, 0.05),
    new THREE.Vector3(0.76, 5.15, 0.08),
    new THREE.Vector3(1.18, 5.75, 0.06),
  ]);
  const bambooCulmGeo = trackGeo(new THREE.TubeGeometry(bambooCulmCurve, 12, 0.062, 7, false));
  // Taper culm smoothly from grounded base to slender arching tip
  {
    const bp = bambooCulmGeo.attributes.position as THREE.BufferAttribute;
    const ctr = new THREE.Vector3();
    const vv = new THREE.Vector3();
    for (let i = 0; i < bp.count; i++) {
      vv.fromBufferAttribute(bp, i);
      const t = Math.min(1, Math.max(0, vv.y / 5.75));
      bambooCulmCurve.getPoint(t, ctr);
      const s = 1.24 - t * 0.62;
      vv.sub(ctr).multiplyScalar(s).add(ctr);
      bp.setXYZ(i, vv.x, vv.y, vv.z);
    }
    bambooCulmGeo.computeVertexNormals();
  }
  // Layered feathery bamboo spray cards attached along upper arching nodes
  const bambooLeafGeo = mergeParts([
    makeCard(1.75, 1.75, 0.34, 3.55, 0.05, 0.18, 0.25, -0.25),
    makeCard(1.65, 1.65, 0.42, 3.85, -0.02, -0.16, Math.PI * 0.55, 0.22),
    makeCard(1.95, 1.9, 0.72, 4.72, 0.08, 0.24, -0.15, -0.35),
    makeCard(1.85, 1.85, 0.78, 4.88, -0.04, -0.2, Math.PI * 0.45, 0.28),
    makeCard(2.05, 1.95, 1.15, 5.55, 0.06, 0.38, 0.0, -0.52),
    makeCard(1.9, 1.85, 1.2, 5.62, 0.04, -0.82, 0.65, -0.18),
  ]);

  const groveCenters: Array<[number, number, number]> = [
    [-16.5, 4.5, 11],
    [-24.0, -12.0, 14],
    [-33.5, -24.0, 15],
    [-34.0, 10.5, 12],
    [29.5, -14.5, 13],
    [35.0, -2.5, 12],
    [36.5, 14.0, 11],
    [20.5, -39.0, 14],
    [-12.5, -43.5, 14],
    [6.5, -46.0, 13],
    [-26.5, 27.5, 11],
    [14.5, 28.0, 11],
    [31.5, -32.0, 12],
    [-43.0, -4.0, 13],
  ];

  const culms: Array<[number, number, number, number, number, number]> = [];
  groveCenters.forEach(([gx, gz, cnt], gi) => {
    for (let k = 0; k < cnt; k++) {
      const s = 400 + gi * 31 + k * 7.7;
      const a = hash01(s) * Math.PI * 2;
      const r = 0.22 + hash01(s + 2.3) * 1.95;
      const x = gx + Math.cos(a) * r;
      const z = gz + Math.sin(a) * r;
      const hSc = 0.78 + hash01(s + 5.1) * 0.56;
      // Rotate arch outward from clump center for authentic swaying bamboo fountain silhouette
      const outYaw = Math.atan2(-(z - gz), x - gx) + (hash01(s + 6.9) - 0.5) * 0.65;
      const tiltX = (hash01(s + 8.1) - 0.5) * 0.08;
      const tiltZ = (hash01(s + 11.4) - 0.5) * 0.08;
      culms.push([x, z, hSc, outYaw, tiltX, tiltZ]);
    }
  });

  const culmPalette = [0x6f8f37, 0x809f42, 0x5d7d2e, 0x90a84a];
  const leafPalette = [0x4c8a32, 0x5ea03a, 0x3f792a, 0x70ad42];
  const imCulm = new THREE.InstancedMesh(bambooCulmGeo, m.bambooCulm, culms.length);
  const imBLeaf = new THREE.InstancedMesh(bambooLeafGeo, m.bambooLeafCard, culms.length);
  culms.forEach(([x, z, sc, ry, tx, tz], i) => {
    const y = getTerrainY(x, z) - 0.14;
    _obj.position.set(x, y, z);
    _obj.rotation.set(tx, ry, tz);
    _obj.scale.set(0.88 + (i % 3) * 0.1, sc, 0.88 + (i % 3) * 0.1);
    _obj.updateMatrix();
    imCulm.setMatrixAt(i, _obj.matrix);
    imBLeaf.setMatrixAt(i, _obj.matrix);
    _color.setHex(culmPalette[i % culmPalette.length]);
    imCulm.setColorAt(i, _color);
    _color.setHex(leafPalette[i % leafPalette.length]);
    imBLeaf.setColorAt(i, _color);
  });
  finalizeInstanced(imCulm, root, false);
  finalizeInstanced(imBLeaf, root, false);
  registerCircleColliders(culms.map(([x, z]) => ({ x, z, r: 0.14 })));

  // -----------------------------------------------------------------------
  // 5. SEMAK-SEMAK (Low ragged alpha-cut twiggy bush clusters — zero spheres!)
  // -----------------------------------------------------------------------
  const shrubMainGeo = mergeParts([
    makeCard(1.48, 0.92, 0.0, 0.42, 0.0, 0.12, 0.0, 0.0),
    makeCard(1.42, 0.88, 0.0, 0.4, 0.0, -0.14, Math.PI * 0.34, 0.04),
    makeCard(1.38, 0.86, 0.0, 0.4, 0.0, 0.16, Math.PI * 0.68, -0.04),
    makeCard(1.22, 0.82, 0.25, 0.36, 0.16, -0.22, Math.PI * 0.18, 0.05),
    makeCard(1.16, 0.78, -0.24, 0.34, -0.18, 0.24, -Math.PI * 0.28, -0.05),
  ]);

  const shrubSpots: Array<[number, number, number, number]> = [];
  // Scattered along village edge, embankment, dikes, and around hillsides
  for (let i = 0; i < 260; i++) {
    const s = 1200 + i * 13.3;
    let x: number;
    let z: number;
    if (i < 50) {
      // Framing yard borders & Saung mound edges
      const side = i % 2 === 0 ? -1 : 1;
      x = side < 0 ? -14 + hash01(s) * 9 : 6.4 + hash01(s) * 23;
      z = side < 0 ? -6 + hash01(s + 3) * 14 : (i % 4 < 2 ? -8.6 : 11.4) + (hash01(s + 3) - 0.5) * 1.8;
    } else if (i < 130) {
      // Outer field borders & mid valley ridges
      const a = hash01(s) * Math.PI * 2;
      const r = 28 + hash01(s + 2.2) * 34;
      x = Math.cos(a) * r;
      z = -12 + Math.sin(a) * r * 0.85;
    } else {
      // Hill slopes
      const zone = zones[i % zones.length];
      x = zone.x0 + hash01(s) * (zone.x1 - zone.x0);
      z = zone.z0 + hash01(s + 4.8) * (zone.z1 - zone.z0);
    }
    if (!isClearForFlora(x, z, true)) continue;
    // Don't sit in the middle of Rumah Desa house or main footpath
    if (x > 9.4 && x < 26.8 && z > -8.6 && z < 6.4) continue;
    shrubSpots.push([x, z, 0.65 + hash01(s + 7.2) * 1.05, hash01(s + 9.9) * Math.PI * 2]);
  }

  const shrubPalette = [0x3b762b, 0x4b8a34, 0x2f6324, 0x5c963b, 0x467930];
  const imShrub = new THREE.InstancedMesh(shrubMainGeo, m.shrubCard, shrubSpots.length);
  shrubSpots.forEach(([x, z, sc, ry], i) => {
    const y = getTerrainY(x, z) - 0.04;
    _obj.position.set(x, y, z);
    _obj.rotation.set(0, ry, 0);
    _obj.scale.set(sc * (0.92 + (i % 3) * 0.1), sc * (0.85 + (i % 2) * 0.18), sc * (0.92 + (i % 3) * 0.1));
    _obj.updateMatrix();
    imShrub.setMatrixAt(i, _obj.matrix);
    _color.setHex(shrubPalette[i % shrubPalette.length]);
    imShrub.setColorAt(i, _color);
  });
  finalizeInstanced(imShrub, root, false);

  // -----------------------------------------------------------------------
  // 6. BUNGA-BUNGA (6-petal Wildflowers + Stacked Lupine/Lavender Florets)
  //    Logical scale vs 1.75m character: daisy ~18–26cm, lupine ~28–42cm
  // -----------------------------------------------------------------------

  // Daisy stem + 2 small basal leaves
  const stemParts: THREE.BufferGeometry[] = [];
  const mainStem = new THREE.CylinderGeometry(0.0055, 0.0085, 0.21, 5);
  mainStem.translate(0, 0.105, 0);
  stemParts.push(mainStem);
  ([0.6, 3.7] as const).forEach((yaw) => {
    const lf = new THREE.PlaneGeometry(0.028, 0.075, 1, 2);
    const lp = lf.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < lp.count; i++) {
      const ly = lp.getY(i) + 0.0375;
      const t = ly / 0.075;
      lp.setY(i, ly * 0.55);
      lp.setZ(i, t * 0.068);
      lp.setX(i, lp.getX(i) * (Math.sin(t * Math.PI) * 0.85 + 0.18));
    }
    lf.rotateY(yaw);
    lf.translate(0, 0.025, 0);
    stemParts.push(lf);
  });
  const stemGeo = mergeParts(stemParts);

  // 6 slightly cupped rounded petals fanning naturally (diameter ~7.5–9 cm)
  const petalPositions: number[] = [];
  const petalIndices: number[] = [];
  const petalCount = 6;
  for (let p = 0; p < petalCount; p++) {
    const yaw = (p / petalCount) * Math.PI * 2 + (p % 2) * 0.08;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const vBase = p * 5;
    const pts: Array<[number, number, number]> = [
      [0, 0, 0.008],          // inner base
      [-0.012, 0.004, 0.024], // left mid
      [-0.009, 0.007, 0.038], // left rounded tip
      [0.009, 0.007, 0.038],  // right rounded tip
      [0.012, 0.004, 0.024],  // right mid
    ];
    pts.forEach(([lx, ly, lz]) => {
      petalPositions.push(lx * cosY + lz * sinY, 0.21 + ly, -lx * sinY + lz * cosY);
    });
    petalIndices.push(vBase, vBase + 1, vBase + 4, vBase + 1, vBase + 2, vBase + 3, vBase + 1, vBase + 3, vBase + 4);
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.Float32BufferAttribute(petalPositions, 3));
  petalGeo.setIndex(petalIndices);
  petalGeo.computeVertexNormals();
  trackGeo(petalGeo);

  // Warm golden pistil center dome
  const centerGeo = trackGeo(new THREE.SphereGeometry(0.014, 7, 5));
  centerGeo.scale(1.0, 0.52, 1.0);
  centerGeo.translate(0, 0.213, 0);

  // Lupine/lavender slender stem + 2 basal leaves
  const lStemParts: THREE.BufferGeometry[] = [];
  const lMainStem = new THREE.CylinderGeometry(0.006, 0.0095, 0.31, 5);
  lMainStem.translate(0, 0.155, 0);
  lStemParts.push(lMainStem);
  ([0.2, 3.3] as const).forEach((yaw) => {
    const lf = new THREE.PlaneGeometry(0.024, 0.095, 1, 2);
    const lp = lf.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < lp.count; i++) {
      const ly = lp.getY(i) + 0.0475;
      const t = ly / 0.095;
      lp.setY(i, ly * 0.68);
      lp.setZ(i, t * 0.068);
      lp.setX(i, lp.getX(i) * (Math.sin(t * Math.PI) * 0.8 + 0.2));
    }
    lf.rotateY(yaw);
    lf.translate(0, 0.02, 0);
    lStemParts.push(lf);
  });
  const lupineStemGeo = mergeParts(lStemParts);

  // Natural spiraling cluster of rounded florets (replaces pointy ConeGeometry!)
  const floretParts: THREE.BufferGeometry[] = [];
  const floretCount = 14;
  for (let f = 0; f < floretCount; f++) {
    const t = f / (floretCount - 1);
    const y = 0.155 + t * 0.175;
    const ang = f * 2.39996;
    const spread = (1 - t * 0.72) * 0.026;
    const r = (1 - t * 0.42) * 0.021 + 0.006;
    const fl = new THREE.SphereGeometry(r, 6, 4);
    fl.scale(1.15, 0.85, 1.15);
    fl.translate(Math.cos(ang) * spread, y, Math.sin(ang) * spread);
    floretParts.push(fl);
  }
  const lupineSpikeGeo = mergeParts(floretParts);

  const flowerWindOpts = {
    yStart: 0.01,
    yHeight: 0.28,
    swayScale: 0.042,
    flutterScale: 0.005,
    freqScale: 1.25,
    phaseSpatial: 0.22,
  };
  const stemMat = trackMat(
    m.attachFoliageWind(
      new THREE.MeshStandardMaterial({
        color: 0x3f782b,
        roughness: 0.9,
        envMapIntensity: 0.08,
        side: THREE.DoubleSide,
      }),
      flowerWindOpts,
    ),
  );
  const centerMat = trackMat(
    m.attachFoliageWind(
      new THREE.MeshStandardMaterial({
        color: 0xd9a226,
        roughness: 0.88,
        envMapIntensity: 0.08,
      }),
      flowerWindOpts,
    ),
  );
  const petalMat = trackMat(
    m.attachFoliageWind(
      m.attachSubsurface(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.84,
          envMapIntensity: 0.08,
          side: THREE.DoubleSide,
        }),
        0xffd8ea,
        0.24,
      ),
      flowerWindOpts,
    ),
  );
  const lupineMat = trackMat(
    m.attachFoliageWind(
      m.attachSubsurface(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.86,
          envMapIntensity: 0.08,
        }),
        0xf2d0ff,
        0.24,
      ),
      flowerWindOpts,
    ),
  );

  const flowerSpots: Array<[number, number, number, number, number]> = [];
  const flowerColors = [
    0xe69a28, // marigold
    0xd14b46, // red hibiscus
    0xe883ae, // soft pink cosmos
    0xecd24d, // buttercup yellow
    0xf4f1ea, // warm white daisy
    0xb484e6, // lavender
    0xe58640, // warm zinnia
  ];
  const lupineColors = [
    0xb858c8, // soft violet
    0xde84ad, // blush pink
    0x8a52c4, // muted purple
    0x6e73cf, // lavender blue
    0xdcb43e, // golden spike
    0xefeae0, // cream white
  ];

  // Hand-curated scenic flower patches along pematang edges, Saung, yard borders, and meadows
  const flowerBeds: Array<[number, number, number, number]> = [
    [-1.4, 8.5, 1.1, 28],
    [1.4, 7.2, 1.1, 28],
    [-1.5, -2.5, 0.9, 22],
    [1.5, -4.5, 0.9, 22],
    [-7.5, 2.8, 2.2, 34],
    [-11.8, -0.5, 2.0, 30],
    [36.8, 14.5, 2.4, 36],
    [36.8, 24.0, 2.4, 36],
    [18.2, 29.6, 2.5, 38],
    [12.5, -7.8, 2.4, 28],
    [24.0, -7.8, 2.4, 28],
    [-26.0, 6.0, 6.5, 64],
    [-34.0, -14.0, 7.5, 68],
    [-28.0, -14.0, 5.5, 44], // Banks of Telaga Minum Satwa
    [36.0, 4.0, 6.5, 58],
    [35.0, -20.0, 7.5, 60],
    [-18.0, 32.0, 7.5, 60],
    [16.0, 32.0, 7.5, 60],
    [-4.0, -45.0, 9.0, 70],
    [22.0, -44.0, 8.5, 62],
  ];
  const lupineSpots: Array<[number, number, number, number, number]> = [];
  flowerBeds.forEach(([bx, bz, rad, cnt], bi) => {
    const bedHue = bi % flowerColors.length;
    for (let k = 0; k < cnt; k++) {
      const s = 2200 + bi * 53 + k * 9.7;
      const a = hash01(s) * Math.PI * 2;
      const r = Math.sqrt(hash01(s + 1.8)) * rad;
      const x = bx + Math.cos(a) * r;
      const z = bz + Math.sin(a) * r;
      if (Math.abs(x) < 1.05 && z > -40 && z < 16) continue;
      // Keep bamboo bridge & drainage ditch corridor clear of flowers
      if (x > 1.7 && x < 6.1 && z > -9.2 && z < 15.8) continue;
      // Keep north irrigation canal clear of flowers
      if (x > -5.8 && x < -1.4 && z > -43.0 && z < -7.5) continue;
      if (x > 10.4 && x < 25.8 && z > -7.8 && z < 5.6) continue;
      // Skip center of Telaga Minum Satwa pond and river water channels
      if (Math.hypot((x + 28) / 5.4, (z + 8) / 4.4) < 1.0) continue;
      if (isNearRiverOrWaterfall(x, z, 0.9)) continue;
      const sc = 0.85 + hash01(s + 4.1) * 0.39;
      const cIdx = k % 3 === 0 ? bedHue : (bedHue + (k % 3)) % flowerColors.length;
      if (k % 3 === 0) {
        lupineSpots.push([x, z, 0.84 + hash01(s + 6.2) * 0.38, a, (bi + k) % lupineColors.length]);
      } else {
        flowerSpots.push([x, z, sc, a, cIdx]);
      }
    }
  });

  const imFStem = new THREE.InstancedMesh(stemGeo, stemMat, flowerSpots.length);
  const imFPetal = new THREE.InstancedMesh(petalGeo, petalMat, flowerSpots.length);
  const imFCenter = new THREE.InstancedMesh(centerGeo, centerMat, flowerSpots.length);
  flowerSpots.forEach(([x, z, sc, ry, cIdx], i) => {
    const y = getTerrainY(x, z) - 0.01;
    _obj.position.set(x, y, z);
    _obj.rotation.set((hash01(i + 5) - 0.5) * 0.14, ry, (hash01(i + 8) - 0.5) * 0.14);
    _obj.scale.setScalar(sc);
    _obj.updateMatrix();
    imFStem.setMatrixAt(i, _obj.matrix);
    imFPetal.setMatrixAt(i, _obj.matrix);
    imFCenter.setMatrixAt(i, _obj.matrix);
    _color.setHex(flowerColors[cIdx]);
    imFPetal.setColorAt(i, _color);
  });
  finalizeInstanced(imFStem, root, false);
  finalizeInstanced(imFPetal, root, false);
  finalizeInstanced(imFCenter, root, false);

  const imLStem = new THREE.InstancedMesh(lupineStemGeo, stemMat, lupineSpots.length);
  const imLSpike = new THREE.InstancedMesh(lupineSpikeGeo, lupineMat, lupineSpots.length);
  lupineSpots.forEach(([x, z, sc, ry, cIdx], i) => {
    const y = getTerrainY(x, z) - 0.01;
    _obj.position.set(x, y, z);
    _obj.rotation.set((hash01(i + 12) - 0.5) * 0.12, ry, (hash01(i + 19) - 0.5) * 0.12);
    _obj.scale.setScalar(sc);
    _obj.updateMatrix();
    imLStem.setMatrixAt(i, _obj.matrix);
    imLSpike.setMatrixAt(i, _obj.matrix);
    _color.setHex(lupineColors[cIdx]);
    imLSpike.setColorAt(i, _color);
  });
  finalizeInstanced(imLStem, root, false);
  finalizeInstanced(imLSpike, root, false);

  // -----------------------------------------------------------------------
  // 7. SLENDER MEADOW GRASS TUFTS (5 curved tapering blades per clump!)
  //    Logical ankle-to-low-calf height: ~12–22 cm vs 1.75 m adult character
  // -----------------------------------------------------------------------
  const meadowPositions: number[] = [];
  const meadowIndices: number[] = [];
  const bladeCount = 5;
  const segs = 3;
  const vertsPerBlade = (segs + 1) * 2;
  for (let b = 0; b < bladeCount; b++) {
    const yaw = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.28;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const h = 0.14 + (b % 3) * 0.028;
    const bend = 0.045 + (b % 2) * 0.028;
    const baseOff = 0.014 + (b % 2) * 0.012;
    const baseIdx = b * vertsPerBlade;
    for (let seg = 0; seg <= segs; seg++) {
      const t = seg / segs;
      const y = Math.sin(t * Math.PI * 0.52) * h;
      const out = baseOff + t * t * bend;
      const w = 0.011 * (1 - t * 0.88);
      const cx = sinY * out;
      const cz = cosY * out;
      meadowPositions.push(
        cx - cosY * w, y, cz + sinY * w,
        cx + cosY * w, y, cz - sinY * w,
      );
    }
    for (let seg = 0; seg < segs; seg++) {
      const a = baseIdx + seg * 2;
      meadowIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const meadowGeo = new THREE.BufferGeometry();
  meadowGeo.setAttribute('position', new THREE.Float32BufferAttribute(meadowPositions, 3));
  meadowGeo.setIndex(meadowIndices);
  meadowGeo.computeVertexNormals();
  trackGeo(meadowGeo);

  const meadowSpots: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 1800; i++) {
    const s = 4100 + i * 11.7;
    let x: number;
    let z: number;
    if (i < 420) {
      // Grass around Saung embankment & Telaga pond bank
      const bank = i % 2 === 0;
      const a = hash01(s) * Math.PI * 2;
      const rad = bank ? 4.8 + hash01(s + 2.1) * 5.2 : 3.4 + hash01(s + 2.1) * 5.0;
      x = (bank ? -28.0 : -8.4) + Math.cos(a) * rad;
      z = (bank ? -8.0 : -1.2) + Math.sin(a) * rad;
    } else if (i < 1100) {
      // Sweeping meadow ring around village borders & hill bases
      const a = hash01(s) * Math.PI * 2;
      const r = 24 + hash01(s + 3.2) * 34;
      x = Math.cos(a) * r;
      z = -6 + Math.sin(a) * r * 0.85;
    } else {
      // North foothills & south slopes
      const zone = zones[i % zones.length];
      x = zone.x0 + hash01(s) * (zone.x1 - zone.x0);
      z = zone.z0 + hash01(s + 4.9) * (zone.z1 - zone.z0);
    }
    if (!isClearForFlora(x, z, true)) continue;
    if (Math.hypot((x + 28) / 5.2, (z + 8) / 4.2) < 1.0) continue; // Keep Telaga water clear
    if (isNearRiverOrWaterfall(x, z, 0.75)) continue;
    if (x > 1.8 && x < 6.0 && z > -9.2 && z < 15.8) continue; // Keep bridge & ditch clear
    if (x > -5.8 && x < -1.4 && z > -43.0 && z < -7.5) continue; // Keep north canal clear
    if (x > 5.8 && x < 36.2 && z > -8.6 && z < 28.5) continue; // Keep smooth front yard clean
    // Skip flooded rice paddy interiors to avoid floating grass in mud plots
    if (x > -24 && x < -2 && z > -8 && z < 24 && Math.hypot(x + 8.4, z + 1.2) > 5.4) continue;
    if (x > -32 && x < 34 && z > -42 && z < -8.6 && Math.hypot(x + 28, z + 8) > 9.5) continue;
    meadowSpots.push([x, z, 0.82 + hash01(s + 6.4) * 0.4, hash01(s + 8.1) * Math.PI * 2]);
  }
  const grassPalette = [0x4c8a2c, 0x5ea034, 0x6eaf3c, 0x3f7827, 0x7cb544];
  const imMeadow = new THREE.InstancedMesh(meadowGeo, m.grassBlade, meadowSpots.length);
  meadowSpots.forEach(([x, z, sc, ry], i) => {
    const y = getTerrainY(x, z) - 0.02;
    _obj.position.set(x, y, z);
    _obj.rotation.set((hash01(i + 2) - 0.5) * 0.12, ry, (hash01(i + 7) - 0.5) * 0.12);
    _obj.scale.set(sc * 1.08, sc, sc * 1.08);
    _obj.updateMatrix();
    imMeadow.setMatrixAt(i, _obj.matrix);
    _color.setHex(grassPalette[i % grassPalette.length]);
    imMeadow.setColorAt(i, _color);
  });
  finalizeInstanced(imMeadow, root, false);

  // -----------------------------------------------------------------------
  // 8. DAUN JATUH & KELOPAK BUNGA (InstancedMesh, 1 draw call, zero-GC loop)
  //    Spawns beneath tree/bamboo canopies, spirals on global wind, rests briefly
  // -----------------------------------------------------------------------
  const leafPositions: number[] = [];
  const leafIndices: number[] = [];
  // Gently cupped 6-triangle curved leaf blade (folded along midrib + arched tip)
  const leafVerts: Array<[number, number, number]> = [
    [0.0, 0.0, -0.06],       // 0 base petiole
    [-0.026, 0.006, -0.015], // 1 left lower
    [0.0, -0.002, -0.012],   // 2 midrib lower
    [0.026, 0.006, -0.015],  // 3 right lower
    [-0.022, 0.010, 0.028],  // 4 left upper
    [0.0, 0.003, 0.032],     // 5 midrib upper
    [0.022, 0.010, 0.028],   // 6 right upper
    [0.0, -0.008, 0.068],    // 7 tapered tip
  ];
  leafVerts.forEach(([vx, vy, vz]) => leafPositions.push(vx, vy, vz));
  leafIndices.push(
    0, 1, 2,  0, 2, 3,
    1, 4, 5,  1, 5, 2,
    2, 5, 6,  2, 6, 3,
    4, 7, 5,  5, 7, 6,
  );
  const fallingLeafGeo = new THREE.BufferGeometry();
  fallingLeafGeo.setAttribute('position', new THREE.Float32BufferAttribute(leafPositions, 3));
  fallingLeafGeo.setIndex(leafIndices);
  fallingLeafGeo.computeVertexNormals();
  trackGeo(fallingLeafGeo);

  const fallingLeafMat = trackMat(
    m.attachSubsurface(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.0,
        side: THREE.DoubleSide,
        envMapIntensity: 0.12,
      }),
      0xd8e882,
      0.24,
    ),
  );

  interface CanopyEmitter {
    x: number;
    z: number;
    rad: number;
    minY: number;
    maxY: number;
    isBlossom: boolean;
  }
  const emitters: CanopyEmitter[] = [];
  // Village & Saung framing trees (close to camera for immediate scenic atmosphere)
  emitters.push(
    { x: 7.9, z: -4.5, rad: 2.3, minY: 3.1, maxY: 4.8, isBlossom: false },
    { x: 28.4, z: -3.2, rad: 2.4, minY: 3.2, maxY: 5.0, isBlossom: false },
    { x: -15.8, z: -9.2, rad: 2.1, minY: 2.8, maxY: 4.4, isBlossom: false },
    { x: -16.5, z: 4.5, rad: 2.0, minY: 3.2, maxY: 5.4, isBlossom: false },
  );
  for (let i = 0; i < broadSpots.length; i += 2) {
    const [bx, bz, sc] = broadSpots[i];
    emitters.push({ x: bx, z: bz, rad: 1.9 * sc, minY: 2.7 * sc, maxY: 4.5 * sc, isBlossom: false });
  }
  for (let i = 0; i < acaSpots.length; i += 2) {
    const [ax, az, sc] = acaSpots[i];
    emitters.push({ x: ax, z: az, rad: 2.5 * sc, minY: 3.1 * sc, maxY: 4.2 * sc, isBlossom: false });
  }
  blossomSpots.forEach(([px, pz, sc]) => {
    emitters.push({ x: px, z: pz, rad: 2.0 * sc, minY: 2.8 * sc, maxY: 4.4 * sc, isBlossom: true });
  });
  groveCenters.forEach(([gx, gz]) => {
    emitters.push({ x: gx, z: gz, rad: 2.2, minY: 3.3, maxY: 5.4, isBlossom: false });
  });

  const leafCount = 144;
  const imLeaves = new THREE.InstancedMesh(fallingLeafGeo, fallingLeafMat, leafCount);
  const fallingLeafPalette = [0x5b9436, 0x6ea63f, 0xd4ae3d, 0xc79130, 0x9c6b39, 0x7a4f28];
  const petalPalette = [0xf2b5c4, 0xf6c95b, 0xeb8d5a, 0xf4ebd0];

  const lfSpawnX = new Float32Array(leafCount);
  const lfSpawnY = new Float32Array(leafCount);
  const lfSpawnZ = new Float32Array(leafCount);
  const lfX = new Float32Array(leafCount);
  const lfY = new Float32Array(leafCount);
  const lfZ = new Float32Array(leafCount);
  const lfGroundY = new Float32Array(leafCount);
  const lfFallSpeed = new Float32Array(leafCount);
  const lfPhase = new Float32Array(leafCount);
  const lfSpin = new Float32Array(leafCount);
  const lfRestTimer = new Float32Array(leafCount);
  const lfState = new Uint8Array(leafCount); // 0 = falling, 1 = resting on ground
  const lfScaleX = new Float32Array(leafCount);
  const lfScaleZ = new Float32Array(leafCount);

  for (let i = 0; i < leafCount; i++) {
    const s = 6100 + i * 19.7;
    const em = emitters[i % emitters.length];
    const ang = hash01(s) * Math.PI * 2;
    const rad = Math.sqrt(hash01(s + 2.1)) * em.rad;
    const sx = em.x + Math.cos(ang) * rad;
    const sz = em.z + Math.sin(ang) * rad;
    const sy = getTerrainY(sx, sz) + em.minY + hash01(s + 4.3) * (em.maxY - em.minY);
    const gy = getTerrainY(sx, sz) + 0.014;

    lfSpawnX[i] = sx;
    lfSpawnY[i] = sy;
    lfSpawnZ[i] = sz;
    const initProgress = hash01(s + 6.7);
    lfX[i] = sx;
    lfZ[i] = sz;
    lfY[i] = gy + initProgress * Math.max(0.5, sy - gy);
    lfGroundY[i] = gy;
    lfFallSpeed[i] = 0.42 + hash01(s + 8.9) * 0.36;
    lfPhase[i] = hash01(s + 11.1) * Math.PI * 2;
    lfSpin[i] = (hash01(s + 13.3) - 0.5) * 3.4;
    lfRestTimer[i] = 0;
    lfState[i] = 0;

    const sc = 0.85 + hash01(s + 15.5) * 0.72;
    if (em.isBlossom) {
      lfScaleX[i] = sc * 1.25;
      lfScaleZ[i] = sc * 0.82;
      _color.setHex(petalPalette[i % petalPalette.length]);
    } else {
      lfScaleX[i] = sc;
      lfScaleZ[i] = sc * 1.12;
      _color.setHex(fallingLeafPalette[i % fallingLeafPalette.length]);
    }
    imLeaves.setColorAt(i, _color);
    _obj.position.set(lfX[i], lfY[i], lfZ[i]);
    _obj.rotation.set(0.3, lfPhase[i], 0.2);
    _obj.scale.set(lfScaleX[i], sc, lfScaleZ[i]);
    _obj.updateMatrix();
    imLeaves.setMatrixAt(i, _obj.matrix);
  }
  finalizeInstanced(imLeaves, root, false, false);

  // -----------------------------------------------------------------------
  // 9. RANTING PATAH ALAMI & RANTING KERING JATUH SAAT ANGIN KENCANG
  //    Organic forked broken twig geometry (NOT a plain cylinder)
  // -----------------------------------------------------------------------
  const makeTaperedTwigLimb = (
    pts: Array<[number, number, number]>,
    rBase: number,
    rTip: number,
    segs = 6,
  ): THREE.BufferGeometry => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const g = new THREE.TubeGeometry(curve, segs, rBase, 5, false);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const ctr = new THREE.Vector3();
    const vv = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      vv.fromBufferAttribute(pos, i);
      const t = Math.min(1, Math.max(0, Math.floor(i / 6) / segs));
      curve.getPoint(t, ctr);
      const taper = 1.0 - t * (1.0 - rTip / Math.max(0.001, rBase));
      // Rough splintered/jagged break right at the tip vertices
      const jag = t > 0.88 ? 0.68 + ((i % 3) * 0.22) : 1.0;
      vv.sub(ctr).multiplyScalar(taper * jag).add(ctr);
      pos.setXYZ(i, vv.x, vv.y, vv.z);
    }
    g.computeVertexNormals();
    return g;
  };

  // Asymmetric 3-fork organic broken twig resting naturally near y = 0.014
  const brokenTwigGeo = mergeParts([
    makeTaperedTwigLimb(
      [[-0.22, 0.012, -0.02], [-0.07, 0.022, 0.015], [0.09, 0.016, -0.01], [0.24, 0.024, 0.025]],
      0.017,
      0.0085,
      7,
    ),
    makeTaperedTwigLimb(
      [[-0.03, 0.018, 0.008], [0.05, 0.032, 0.075], [0.13, 0.044, 0.135]],
      0.0105,
      0.0045,
      5,
    ),
    makeTaperedTwigLimb(
      [[0.07, 0.016, -0.008], [0.13, 0.028, -0.068], [0.18, 0.020, -0.105]],
      0.0085,
      0.0038,
      4,
    ),
  ]);

  const twigMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: m.treeTrunk.map,
      normalMap: m.treeTrunk.normalMap,
      normalScale: m.treeTrunk.normalScale,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.08,
    }),
  );

  const isGroundTwigAllowed = (x: number, z: number): boolean => {
    if (!isClearForFlora(x, z, false)) return false;
    // Keep extended smooth front yard of Rumah Desa completely clean
    if (x > 3.0 && x < 40.0 && z > -11.5 && z < 36.0) return false;
    // Keep Jalan Keluar Desa clear
    if (Math.abs(x - 21.2) < 3.6 && z >= 6.0 && z <= 68.0) return false;
    // Keep river channel & Telaga water clear
    if (isNearRiverOrWaterfall(x, z, 1.45)) return false;
    if (Math.hypot((x + 28) / 5.4, (z + 8) / 4.4) < 1.0) return false;
    // Skip flooded rice paddy interiors
    if (x > -58 && x < 6 && z > -7.5 && z < 24 && Math.hypot(x + 8.4, z + 1.2) > 5.4) return false;
    if (x > -56 && x < 34 && z > -58 && z < -8.8) return false;
    return true;
  };

  const groundTwigs: Array<[number, number, number, number, number]> = [];
  const tryPushTwig = (x: number, z: number, seed: number) => {
    if (!isGroundTwigAllowed(x, z)) return;
    const sc = 0.72 + hash01(seed + 4.2) * 0.68;
    const ry = hash01(seed + 6.9) * Math.PI * 2;
    const cIdx = Math.floor(hash01(seed + 9.1) * 4);
    groundTwigs.push([x, z, sc, ry, cIdx]);
  };

  // Beneath tree canopies (including village framing trees & forest trees)
  [
    [7.9, -4.5],
    [28.4, -3.2],
    [-15.8, -9.2],
  ].forEach(([tx, tz], ti) => {
    for (let k = 0; k < 6; k++) {
      const s = 7000 + ti * 31 + k * 7.3;
      const a = hash01(s) * Math.PI * 2;
      const r = 0.55 + hash01(s + 1.9) * 2.1;
      tryPushTwig(tx + Math.cos(a) * r, tz + Math.sin(a) * r, s);
    }
  });
  for (let i = 0; i < broadSpots.length; i++) {
    const [bx, bz, sc] = broadSpots[i];
    for (let k = 0; k < 2; k++) {
      const s = 7300 + i * 17 + k * 5.9;
      const a = hash01(s) * Math.PI * 2;
      const r = (0.6 + hash01(s + 2.3) * 1.9) * sc;
      tryPushTwig(bx + Math.cos(a) * r, bz + Math.sin(a) * r, s);
    }
  }
  for (let i = 0; i < acaSpots.length; i++) {
    const [ax, az, sc] = acaSpots[i];
    for (let k = 0; k < 2; k++) {
      const s = 7600 + i * 19 + k * 6.1;
      const a = hash01(s) * Math.PI * 2;
      const r = (0.7 + hash01(s + 2.7) * 2.2) * sc;
      tryPushTwig(ax + Math.cos(a) * r, az + Math.sin(a) * r, s);
    }
  }
  // Along bamboo grove outer borders
  groveCenters.forEach(([gx, gz], gi) => {
    for (let k = 0; k < 4; k++) {
      const s = 7900 + gi * 23 + k * 8.3;
      const a = hash01(s) * Math.PI * 2;
      const r = 1.4 + hash01(s + 1.5) * 1.8;
      tryPushTwig(gx + Math.cos(a) * r, gz + Math.sin(a) * r, s);
    }
  });
  // Near shrub edges & dry riverbanks
  for (let i = 0; i < shrubSpots.length; i += 3) {
    const [sx, sz] = shrubSpots[i];
    const s = 8200 + i * 11.7;
    const a = hash01(s) * Math.PI * 2;
    const r = 0.45 + hash01(s + 2.9) * 0.85;
    tryPushTwig(sx + Math.cos(a) * r, sz + Math.sin(a) * r, s);
  }
  for (let i = 0; i < 120; i++) {
    const s = 8600 + i * 13.9;
    const x = -56 + hash01(s) * 118;
    const z = -54 + hash01(s + 3.1) * 102;
    if (isNearRiverOrWaterfall(x, z, 2.7) && !isNearRiverOrWaterfall(x, z, 1.55)) {
      tryPushTwig(x, z, s);
    }
  }

  const twigPalette = [0x6e553b, 0x5c4631, 0x82684c, 0x4f3d2b];
  const imGroundTwigs = new THREE.InstancedMesh(brokenTwigGeo, twigMat, Math.max(1, groundTwigs.length));
  groundTwigs.forEach(([x, z, sc, ry, cIdx], i) => {
    const y = getTerrainY(x, z) + 0.008;
    _obj.position.set(x, y, z);
    _obj.rotation.set((hash01(i + 3) - 0.5) * 0.1, ry, (hash01(i + 9) - 0.5) * 0.1);
    _obj.scale.set(sc, sc * 0.9, sc);
    _obj.updateMatrix();
    imGroundTwigs.setMatrixAt(i, _obj.matrix);
    _color.setHex(twigPalette[cIdx % twigPalette.length]);
    imGroundTwigs.setColorAt(i, _color);
  });
  finalizeInstanced(imGroundTwigs, root, false);

  // Occasional small dry twigs detaching during strong gusts & landing on ground
  const gustTwigCount = 16;
  const imGustTwigs = new THREE.InstancedMesh(brokenTwigGeo, twigMat, gustTwigCount);
  const gtSpawnX = new Float32Array(gustTwigCount);
  const gtSpawnY = new Float32Array(gustTwigCount);
  const gtSpawnZ = new Float32Array(gustTwigCount);
  const gtX = new Float32Array(gustTwigCount);
  const gtY = new Float32Array(gustTwigCount);
  const gtZ = new Float32Array(gustTwigCount);
  const gtVelY = new Float32Array(gustTwigCount);
  const gtGroundY = new Float32Array(gustTwigCount);
  const gtTimer = new Float32Array(gustTwigCount);
  const gtRotY = new Float32Array(gustTwigCount);
  const gtScale = new Float32Array(gustTwigCount);
  const gtState = new Uint8Array(gustTwigCount); // 0 = waiting for gust, 1 = falling, 2 = landed

  const gustSources: Array<[number, number, number]> = [
    [7.9, 3.8, -4.5],
    [28.4, 4.0, -3.2],
    [-15.8, 3.5, -9.2],
    [-16.5, 4.2, 4.5],
    ...broadSpots.slice(0, 6).map(([bx, bz, sc]): [number, number, number] => [bx, 3.6 * sc, bz]),
    ...acaSpots.slice(0, 6).map(([ax, az, sc]): [number, number, number] => [ax, 3.5 * sc, az]),
  ];

  for (let i = 0; i < gustTwigCount; i++) {
    const s = 9200 + i * 29.3;
    const [sx0, sy0, sz0] = gustSources[i % gustSources.length];
    const ang = hash01(s) * Math.PI * 2;
    const r = 0.7 + hash01(s + 2.1) * 1.4;
    const sx = sx0 + Math.cos(ang) * r;
    const sz = sz0 + Math.sin(ang) * r;
    const gy = getTerrainY(sx, sz) + 0.009;
    gtSpawnX[i] = sx;
    gtSpawnY[i] = gy + sy0;
    gtSpawnZ[i] = sz;
    gtX[i] = sx;
    gtY[i] = gy;
    gtZ[i] = sz;
    gtGroundY[i] = gy;
    gtVelY[i] = 0;
    gtTimer[i] = 1.5 + hash01(s + 4.7) * 8.0;
    gtRotY[i] = hash01(s + 6.3) * Math.PI * 2;
    gtScale[i] = 0.58 + hash01(s + 8.1) * 0.32;
    gtState[i] = 2; // start settled naturally on ground until a strong gust snaps one loose

    _color.setHex(twigPalette[(i + 1) % twigPalette.length]);
    imGustTwigs.setColorAt(i, _color);
    _obj.position.set(gtX[i], gtY[i], gtZ[i]);
    _obj.rotation.set(0.04, gtRotY[i], -0.03);
    _obj.scale.setScalar(gtScale[i]);
    _obj.updateMatrix();
    imGustTwigs.setMatrixAt(i, _obj.matrix);
  }
  finalizeInstanced(imGustTwigs, root, false, false);

  return {
    update: (dt, elapsed) => {
      const stepDt = Math.min(Math.max(dt, 0.001), 0.05);
      const wind = m.getWindState();

      // Animate falling leaves & petals along global wind wave + spiral flutter
      for (let i = 0; i < leafCount; i++) {
        const ph = lfPhase[i];
        if (lfState[i] === 0) {
          const flutter = Math.sin(elapsed * 2.5 + ph);
          const curl = Math.cos(elapsed * 1.95 + ph * 1.3);
          const windPush = 0.38 + wind.gust * 0.72;
          lfX[i] += (wind.dirX * windPush + flutter * 0.42) * stepDt;
          lfZ[i] += (wind.dirZ * windPush + curl * 0.38) * stepDt;
          lfY[i] -= lfFallSpeed[i] * (0.82 + 0.28 * Math.abs(flutter)) * stepDt;

          const gy = lfGroundY[i];
          if (lfY[i] <= gy) {
            lfY[i] = gy;
            lfState[i] = 1;
            lfRestTimer[i] = 2.6 + (i % 5) * 0.7;
            _obj.rotation.set(0.06, ph + elapsed * lfSpin[i] * 0.15, -0.05);
          } else {
            _obj.rotation.set(
              Math.sin(elapsed * 2.7 + ph) * 0.85,
              ph + elapsed * lfSpin[i],
              Math.cos(elapsed * 2.2 + ph) * 0.72,
            );
          }
          _obj.position.set(lfX[i], lfY[i], lfZ[i]);
          _obj.scale.set(lfScaleX[i], lfScaleX[i], lfScaleZ[i]);
          _obj.updateMatrix();
          imLeaves.setMatrixAt(i, _obj.matrix);
        } else {
          lfRestTimer[i] -= stepDt;
          if (lfRestTimer[i] <= 0) {
            lfState[i] = 0;
            lfX[i] = lfSpawnX[i] + Math.sin(elapsed + ph) * 0.35;
            lfZ[i] = lfSpawnZ[i] + Math.cos(elapsed + ph) * 0.35;
            lfY[i] = lfSpawnY[i];
            lfGroundY[i] = getTerrainY(lfX[i], lfZ[i]) + 0.014;
          }
        }
      }
      imLeaves.instanceMatrix.needsUpdate = true;

      // Animate occasional small dry twigs snapping off during strong gusts
      let twigDirty = false;
      for (let i = 0; i < gustTwigCount; i++) {
        if (gtState[i] === 1) {
          gtVelY[i] -= 5.8 * stepDt;
          gtX[i] += wind.dirX * wind.gust * 0.52 * stepDt;
          gtZ[i] += wind.dirZ * wind.gust * 0.52 * stepDt;
          gtY[i] += gtVelY[i] * stepDt;

          const gy = gtGroundY[i];
          if (gtY[i] <= gy) {
            gtY[i] = gy;
            gtVelY[i] = 0;
            gtState[i] = 2;
            gtTimer[i] = 6.5 + (i % 4) * 2.2;
            _obj.rotation.set(0.04, gtRotY[i], -0.03);
          } else {
            _obj.rotation.set(
              Math.sin(elapsed * 5.2 + i) * 1.1,
              gtRotY[i] + elapsed * 2.4,
              Math.cos(elapsed * 4.5 + i) * 0.9,
            );
          }
          _obj.position.set(gtX[i], gtY[i], gtZ[i]);
          _obj.scale.setScalar(gtScale[i]);
          _obj.updateMatrix();
          imGustTwigs.setMatrixAt(i, _obj.matrix);
          twigDirty = true;
        } else if (gtState[i] === 2) {
          gtTimer[i] -= stepDt;
          if (gtTimer[i] <= 0) {
            gtState[i] = 0;
          }
        } else if (wind.gust > 1.04) {
          // Strong gust triggers one waiting twig at a time
          gtState[i] = 1;
          gtX[i] = gtSpawnX[i];
          gtY[i] = gtSpawnY[i];
          gtZ[i] = gtSpawnZ[i];
          gtGroundY[i] = getTerrainY(gtX[i], gtZ[i]) + 0.009;
          gtVelY[i] = -0.35;
          gtTimer[i] = 0;
        }
      }
      if (twigDirty) {
        imGustTwigs.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// ===========================================================================
// DIVERSE SCULPTED FAUNA + HUGE INSTANCED BIRD FLOCKS
// ===========================================================================

interface AnimalRig {
  root: THREE.Group;
  headPivot: THREE.Group;
  tailPivot?: THREE.Group;
  legs: THREE.Group[];
  baseX: number;
  baseZ: number;
  baseY: number;
  baseRotY: number;
  curX: number;
  curZ: number;
  curYaw: number;
  radius: number;
  isWaterWallow: boolean;
  phase: number;
  wanderRadius: number;
  speed: number;
  grazeStyle: 'graze' | 'alert' | 'prowl' | 'tall';
}

function makeMat(
  color: number,
  roughness: number,
  trackMat: <T extends THREE.Material>(m: T) => T,
  envMapIntensity = 0.12,
): THREE.MeshStandardMaterial {
  return trackMat(new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity }));
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Shared quadruped leg builder pivoting at hip/shoulder */
function buildLeg(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  length: number,
  rTop: number,
  rBot: number,
  coatMat: THREE.Material,
  hoofMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const piv = new THREE.Group();
  piv.position.set(x, y, z);
  parent.add(piv);
  addPart(piv, trackGeo(new THREE.CylinderGeometry(rTop, rBot, length * 0.88, 8)), coatMat, 0, -length * 0.44, 0);
  addPart(piv, trackGeo(new THREE.CylinderGeometry(rBot * 1.05, rBot * 1.15, length * 0.16, 8)), hoofMat, 0, -length * 0.92, 0.01);
  return piv;
}

function createTail(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  len: number,
  r: number,
  mat: THREE.Material,
  tuftMat: THREE.Material | null,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  curlUp = false,
): THREE.Group {
  const piv = new THREE.Group();
  piv.position.set(x, y, z);
  parent.add(piv);
  if (curlUp) {
    addPart(piv, trackGeo(new THREE.CapsuleGeometry(r, len * 0.7, 3, 7)), mat, 0, len * 0.35, -len * 0.2, -0.7, 0, 0);
  } else {
    addPart(piv, trackGeo(new THREE.CylinderGeometry(r * 0.85, r * 0.55, len, 7)), mat, 0, -len * 0.48, -0.05, 0.18, 0, 0);
    if (tuftMat) {
      addPart(piv, trackGeo(new THREE.SphereGeometry(r * 2.1, 8, 6)), tuftMat, 0, -len * 0.96, -0.14, 0, 0, 0, 0.9, 1.35, 0.9);
    }
  }
  return piv;
}

type SpeciesId =
  | 'sapi'
  | 'kerbau'
  | 'kambing'
  | 'domba'
  | 'biri_biri'
  | 'rusa'
  | 'unta'
  | 'singa'
  | 'harimau'
  | 'badak'
  | 'beruang'
  | 'jerapah'
  | 'serigala'
  | 'gajah'
  | 'monyet';

function createAnimal(
  species: SpeciesId,
  variant: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): AnimalRig {
  const root = new THREE.Group();
  root.name = `Satwa_${species}`;
  const headPivot = new THREE.Group();
  const legs: THREE.Group[] = [];
  let tailPivot: THREE.Group | undefined;
  let grazeStyle: AnimalRig['grazeStyle'] = 'graze';

  const darkEye = makeMat(0x16161a, 0.22, trackMat, 0.2);
  const hoofDark = makeMat(0x28231e, 0.72, trackMat, 0.1);
  const hornIvory = makeMat(0xc9b99b, 0.62, trackMat, 0.14);
  const hornDark = makeMat(0x3a342e, 0.66, trackMat, 0.12);

  if (species === 'sapi') {
    const base = makeMat(variant % 2 === 0 ? 0xf2ede2 : 0x9c5b32, 0.86, trackMat);
    const patch = makeMat(variant % 2 === 0 ? 0x26211e : 0xefe8da, 0.88, trackMat);
    const snout = makeMat(0xd99b8e, 0.72, trackMat);
    // Body + chest + rump
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.46, 1.05, 6, 12)), base, 0, 1.05, 0, Math.PI / 2, 0, 0, 0.96, 1.0, 0.96);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), patch, 0.28, 1.14, 0.15, 0, 0, 0, 0.72, 0.85, 1.1);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), patch, -0.26, 1.02, -0.35, 0, 0, 0, 0.72, 0.82, 0.95);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.16, 8, 7)), snout, 0, 0.66, -0.25, 0, 0, 0, 0.95, 0.75, 1.0); // udder
    // Legs
    legs.push(
      buildLeg(root, -0.25, 0.72, 0.56, 0.72, 0.095, 0.068, base, hoofDark, trackGeo),
      buildLeg(root, 0.25, 0.72, 0.56, 0.72, 0.095, 0.068, base, hoofDark, trackGeo),
      buildLeg(root, -0.25, 0.72, -0.56, 0.72, 0.105, 0.07, base, hoofDark, trackGeo),
      buildLeg(root, 0.25, 0.72, -0.56, 0.72, 0.105, 0.07, base, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 1.24, -0.92, 0.68, 0.028, base, patch, trackGeo);
    // Head
    headPivot.position.set(0, 1.18, 0.76);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.2, 0.28, 0.44, 10)), base, 0, 0.04, 0.16, Math.PI * 0.34, 0, 0);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.24, 12, 10)), base, 0, 0.14, 0.42, 0, 0, 0, 0.92, 0.95, 1.18);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.15, 10, 8)), snout, 0, 0.02, 0.66, 0, 0, 0, 1.12, 0.78, 0.9);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.028, 8, 6)), darkEye, s * 0.16, 0.2, 0.52);
      addPart(headPivot, trackGeo(new THREE.CapsuleGeometry(0.042, 0.16, 3, 6)), patch, s * 0.26, 0.22, 0.34, 0, 0, s * 1.18);
      addPart(headPivot, trackGeo(new THREE.ConeGeometry(0.036, 0.22, 7)), hornIvory, s * 0.16, 0.34, 0.34, -0.25, 0, -s * 0.62);
    });
  } else if (species === 'kerbau') {
    const hide = makeMat(variant % 2 === 0 ? 0x3b3d42 : 0x4b4440, 0.9, trackMat, 0.08);
    const mudTrim = makeMat(0x5a4c3b, 0.95, trackMat, 0.05);
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.52, 1.02, 6, 12)), hide, 0, 1.0, 0, Math.PI / 2, 0, 0, 1.08, 0.96, 1.0);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.42, 10, 8)), mudTrim, 0, 0.78, 0, 0, 0, 0, 1.12, 0.58, 1.65);
    legs.push(
      buildLeg(root, -0.32, 0.66, 0.52, 0.66, 0.12, 0.09, hide, hoofDark, trackGeo),
      buildLeg(root, 0.32, 0.66, 0.52, 0.66, 0.12, 0.09, hide, hoofDark, trackGeo),
      buildLeg(root, -0.32, 0.66, -0.54, 0.66, 0.13, 0.092, hide, hoofDark, trackGeo),
      buildLeg(root, 0.32, 0.66, -0.54, 0.66, 0.13, 0.092, hide, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 1.18, -0.94, 0.62, 0.032, hide, hornDark, trackGeo);
    headPivot.position.set(0, 1.1, 0.76);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.24, 0.33, 0.42, 10)), hide, 0, 0.02, 0.15, Math.PI * 0.38, 0, 0);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.27, 12, 10)), hide, 0, 0.06, 0.42, 0, 0, 0, 0.96, 0.88, 1.24);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), hornDark, 0, -0.04, 0.68, 0, 0, 0, 1.15, 0.74, 0.82);
    // Iconic wide swept crescent buffalo horns
    ([-1, 1] as const).forEach((s) => {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.14, 0.2, 0.3),
        new THREE.Vector3(s * 0.48, 0.26, 0.18),
        new THREE.Vector3(s * 0.64, 0.42, -0.02),
        new THREE.Vector3(s * 0.48, 0.56, -0.14),
      ]);
      addPart(headPivot, trackGeo(new THREE.TubeGeometry(hCurve, 12, 0.052, 8, false)), hornDark);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.03, 7, 6)), darkEye, s * 0.18, 0.12, 0.54);
      addPart(headPivot, trackGeo(new THREE.CapsuleGeometry(0.04, 0.16, 3, 6)), hide, s * 0.28, 0.08, 0.28, 0, 0, s * 1.25);
    });
  } else if (species === 'kambing') {
    const coat = makeMat(variant % 2 === 0 ? 0xf2e9dc : 0x7a5438, 0.88, trackMat);
    const accent = makeMat(variant % 2 === 0 ? 0x5c3f2b : 0x3b2a20, 0.9, trackMat);
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.24, 0.52, 5, 10)), coat, 0, 0.64, 0, Math.PI / 2, 0, 0, 0.92, 1.0, 0.98);
    legs.push(
      buildLeg(root, -0.14, 0.48, 0.28, 0.48, 0.048, 0.032, coat, hoofDark, trackGeo),
      buildLeg(root, 0.14, 0.48, 0.28, 0.48, 0.048, 0.032, coat, hoofDark, trackGeo),
      buildLeg(root, -0.14, 0.48, -0.28, 0.48, 0.054, 0.034, coat, hoofDark, trackGeo),
      buildLeg(root, 0.14, 0.48, -0.28, 0.48, 0.054, 0.034, coat, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 0.74, -0.44, 0.22, 0.028, accent, null, trackGeo, true);
    headPivot.position.set(0, 0.72, 0.36);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.095, 0.14, 0.32, 8)), coat, 0, 0.14, 0.1, 0.42, 0, 0);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.135, 10, 8)), coat, 0, 0.28, 0.22, 0, 0, 0, 0.88, 0.92, 1.28);
    addPart(headPivot, trackGeo(new THREE.ConeGeometry(0.032, 0.14, 6)), accent, 0, 0.14, 0.34, Math.PI, 0, 0); // beard
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.02, 6, 6)), darkEye, s * 0.09, 0.32, 0.28);
      addPart(headPivot, trackGeo(new THREE.CapsuleGeometry(0.024, 0.11, 2, 5)), accent, s * 0.15, 0.3, 0.16, 0, 0, s * 1.15);
      addPart(headPivot, trackGeo(new THREE.ConeGeometry(0.026, 0.2, 6)), hornDark, s * 0.06, 0.44, 0.15, -0.58, 0, -s * 0.22);
    });
  } else if (species === 'domba') {
    const wool = makeMat(variant % 2 === 0 ? 0xf6f1e6 : 0xe9e1cf, 0.96, trackMat, 0.08);
    const face = makeMat(0x2d2926, 0.84, trackMat);
    // Fluffy overlapping wool cloud torso
    addPart(root, trackGeo(new THREE.SphereGeometry(0.36, 12, 10)), wool, 0, 0.68, 0, 0, 0, 0, 1.05, 0.92, 1.32);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), wool, -0.2, 0.72, 0.12);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), wool, 0.2, 0.7, -0.1);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.26, 10, 8)), wool, 0, 0.84, -0.04, 0, 0, 0, 1.08, 0.74, 1.25);
    legs.push(
      buildLeg(root, -0.16, 0.48, 0.26, 0.48, 0.048, 0.036, face, hoofDark, trackGeo),
      buildLeg(root, 0.16, 0.48, 0.26, 0.48, 0.048, 0.036, face, hoofDark, trackGeo),
      buildLeg(root, -0.16, 0.48, -0.26, 0.48, 0.052, 0.036, face, hoofDark, trackGeo),
      buildLeg(root, 0.16, 0.48, -0.26, 0.48, 0.052, 0.036, face, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 0.72, -0.46, 0.22, 0.068, wool, null, trackGeo);
    headPivot.position.set(0, 0.74, 0.38);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), face, 0, 0.14, 0.18, 0, 0, 0, 0.88, 0.92, 1.28);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.12, 9, 8)), wool, 0, 0.26, 0.12, 0, 0, 0, 1.12, 0.7, 1.05); // top fluff
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.02, 6, 6)), darkEye, s * 0.088, 0.17, 0.26);
      addPart(headPivot, trackGeo(new THREE.CapsuleGeometry(0.025, 0.1, 2, 5)), face, s * 0.15, 0.16, 0.12, 0, 0, s * 1.25);
    });
  } else if (species === 'biri_biri') {
    // Stocky golden-cream ram (biri-biri) with iconic spiral curled horns!
    const fleece = makeMat(variant % 2 === 0 ? 0xe8dcc2 : 0xd9cab0, 0.96, trackMat, 0.08);
    const muzzle = makeMat(0x5b4b3c, 0.86, trackMat);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.42, 12, 10)), fleece, 0, 0.72, 0, 0, 0, 0, 1.1, 0.96, 1.38);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), fleece, 0, 0.82, 0.34, 0, 0, 0, 1.08, 0.92, 0.92); // thick wool collar
    addPart(root, trackGeo(new THREE.SphereGeometry(0.3, 10, 8)), fleece, -0.24, 0.74, -0.14);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.3, 10, 8)), fleece, 0.24, 0.74, -0.14);
    legs.push(
      buildLeg(root, -0.18, 0.5, 0.3, 0.5, 0.056, 0.04, muzzle, hoofDark, trackGeo),
      buildLeg(root, 0.18, 0.5, 0.3, 0.5, 0.056, 0.04, muzzle, hoofDark, trackGeo),
      buildLeg(root, -0.18, 0.5, -0.3, 0.5, 0.06, 0.04, muzzle, hoofDark, trackGeo),
      buildLeg(root, 0.18, 0.5, -0.3, 0.5, 0.06, 0.04, muzzle, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 0.74, -0.54, 0.24, 0.075, fleece, null, trackGeo);
    headPivot.position.set(0, 0.82, 0.48);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), muzzle, 0, 0.14, 0.18, 0, 0, 0, 0.9, 0.92, 1.28);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.14, 9, 8)), fleece, 0, 0.28, 0.1, 0, 0, 0, 1.15, 0.75, 1.0);
    // Bold spiral ram horns
    ([-1, 1] as const).forEach((s) => {
      const curl = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.08, 0.26, 0.12),
        new THREE.Vector3(s * 0.22, 0.32, 0.02),
        new THREE.Vector3(s * 0.28, 0.16, -0.02),
        new THREE.Vector3(s * 0.26, 0.06, 0.14),
      ]);
      addPart(headPivot, trackGeo(new THREE.TubeGeometry(curl, 12, 0.042, 7, false)), hornIvory);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.022, 6, 6)), darkEye, s * 0.1, 0.18, 0.28);
    });
  } else if (species === 'rusa') {
    grazeStyle = 'alert';
    const fawn = makeMat(variant % 2 === 0 ? 0xa36c3e : 0x8d5b34, 0.84, trackMat);
    const belly = makeMat(0xefe4d0, 0.88, trackMat);
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.28, 0.82, 6, 12)), fawn, 0, 0.98, 0, Math.PI / 2, 0, 0, 0.86, 0.94, 0.98);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.2, 8, 7)), belly, 0, 0.95, -0.58, 0, 0, 0, 0.9, 0.82, 0.6); // white rump
    legs.push(
      buildLeg(root, -0.15, 0.84, 0.42, 0.84, 0.052, 0.03, fawn, hoofDark, trackGeo),
      buildLeg(root, 0.15, 0.84, 0.42, 0.84, 0.052, 0.03, fawn, hoofDark, trackGeo),
      buildLeg(root, -0.16, 0.84, -0.44, 0.84, 0.06, 0.032, fawn, hoofDark, trackGeo),
      buildLeg(root, 0.16, 0.84, -0.44, 0.84, 0.06, 0.032, fawn, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 1.08, -0.64, 0.2, 0.034, belly, null, trackGeo, true);
    headPivot.position.set(0, 1.08, 0.48);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.095, 0.15, 0.56, 9)), fawn, 0, 0.28, 0.1, 0.24, 0, 0);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), fawn, 0, 0.56, 0.26, 0, 0, 0, 0.85, 0.88, 1.38);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.05, 7, 6)), darkEye, 0, 0.54, 0.44);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.022, 6, 6)), darkEye, s * 0.095, 0.6, 0.3);
      addPart(headPivot, trackGeo(new THREE.CapsuleGeometry(0.028, 0.14, 2, 5)), fawn, s * 0.15, 0.68, 0.16, -0.2, 0, s * 0.85);
      // Branching antlers on stags (variant 0, 2)
      if (variant % 2 === 0) {
        addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.014, 0.024, 0.44, 6)), hornIvory, s * 0.11, 0.84, 0.14, -0.22, 0, -s * 0.36);
        addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.01, 0.016, 0.22, 5)), hornIvory, s * 0.2, 0.92, 0.2, 0.35, 0, -s * 0.72);
        addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.01, 0.014, 0.2, 5)), hornIvory, s * 0.18, 0.98, 0.08, -0.45, 0, -s * 0.18);
      }
    });
  } else if (species === 'unta') {
    grazeStyle = 'tall';
    const sand = makeMat(variant % 2 === 0 ? 0xc9a06b : 0xb88b58, 0.9, trackMat);
    const darkFur = makeMat(0x82603c, 0.92, trackMat);
    // Tall camel torso + twin curved humps
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.42, 1.08, 6, 12)), sand, 0, 1.56, 0, Math.PI / 2, 0, 0, 0.88, 1.0, 1.0);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.32, 11, 9)), darkFur, 0, 2.02, 0.28, 0, 0, 0, 0.85, 1.15, 0.95); // front hump
    addPart(root, trackGeo(new THREE.SphereGeometry(0.3, 11, 9)), darkFur, 0, 1.98, -0.34, 0, 0, 0, 0.85, 1.1, 0.95); // rear hump
    legs.push(
      buildLeg(root, -0.24, 1.32, 0.54, 1.32, 0.088, 0.056, sand, hoofDark, trackGeo),
      buildLeg(root, 0.24, 1.32, 0.54, 1.32, 0.088, 0.056, sand, hoofDark, trackGeo),
      buildLeg(root, -0.24, 1.32, -0.58, 1.32, 0.092, 0.058, sand, hoofDark, trackGeo),
      buildLeg(root, 0.24, 1.32, -0.58, 1.32, 0.092, 0.058, sand, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 1.58, -0.92, 0.58, 0.028, sand, darkFur, trackGeo);
    headPivot.position.set(0, 1.62, 0.72);
    root.add(headPivot);
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.18, 0.34),
      new THREE.Vector3(0, 0.42, 0.62),
      new THREE.Vector3(0, 0.78, 0.68),
    ]);
    addPart(headPivot, trackGeo(new THREE.TubeGeometry(neckCurve, 12, 0.14, 9, false)), sand);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), sand, 0, 0.84, 0.82, 0, 0, 0, 0.82, 0.84, 1.48);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.11, 8, 7)), darkFur, 0, 0.8, 1.06, 0, 0, 0, 0.9, 0.8, 0.95);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.026, 6, 6)), darkEye, s * 0.12, 0.9, 0.88);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.045, 7, 6)), darkFur, s * 0.12, 0.98, 0.72);
    });
  } else if (species === 'singa') {
    grazeStyle = 'prowl';
    const tawny = makeMat(0xc9964e, 0.84, trackMat);
    const mane = makeMat(variant === 0 ? 0x5c3618 : 0x7a4a1e, 0.94, trackMat, 0.08);
    const cream = makeMat(0xe8d7b2, 0.86, trackMat);
    const isMale = variant % 2 === 0;
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.32, 0.92, 6, 12)), tawny, 0, 0.76, 0, Math.PI / 2, 0, 0, 0.92, 0.96, 1.0);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), cream, 0, 0.62, 0.04, 0, 0, 0, 0.86, 0.56, 1.5);
    legs.push(
      buildLeg(root, -0.2, 0.58, 0.44, 0.58, 0.086, 0.068, tawny, tawny, trackGeo),
      buildLeg(root, 0.2, 0.58, 0.44, 0.58, 0.086, 0.068, tawny, tawny, trackGeo),
      buildLeg(root, -0.2, 0.58, -0.46, 0.58, 0.095, 0.07, tawny, tawny, trackGeo),
      buildLeg(root, 0.2, 0.58, -0.46, 0.58, 0.095, 0.07, tawny, tawny, trackGeo),
    );
    tailPivot = createTail(root, 0, 0.84, -0.76, 0.68, 0.024, tawny, mane, trackGeo);
    headPivot.position.set(0, 0.88, 0.56);
    root.add(headPivot);
    if (isMale) {
      addPart(headPivot, trackGeo(new THREE.DodecahedronGeometry(0.34, 1)), mane, 0, 0.14, 0.18, 0, 0, 0, 1.02, 1.06, 0.95);
    }
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.2, 12, 10)), tawny, 0, 0.16, 0.36, 0, 0, 0, 0.98, 0.94, 1.08);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.11, 9, 8)), cream, 0, 0.1, 0.54, 0, 0, 0, 1.05, 0.78, 0.95);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.042, 7, 6)), darkEye, 0, 0.15, 0.63);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.026, 6, 6)), darkEye, s * 0.11, 0.22, 0.48);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.055, 7, 6)), tawny, s * 0.16, 0.32, 0.28);
    });
  } else if (species === 'harimau') {
    grazeStyle = 'prowl';
    const orange = makeMat(0xd47626, 0.84, trackMat);
    const stripe = makeMat(0x1f1c19, 0.9, trackMat);
    const white = makeMat(0xf4efe4, 0.86, trackMat);
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.31, 0.96, 6, 12)), orange, 0, 0.74, 0, Math.PI / 2, 0, 0, 0.92, 0.94, 1.0);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.23, 10, 8)), white, 0, 0.58, 0.04, 0, 0, 0, 0.85, 0.55, 1.55);
    // Bold signature tiger stripes wrapping torso
    [-0.4, -0.2, 0.0, 0.2, 0.4].forEach((sz) => {
      addPart(root, trackGeo(new THREE.TorusGeometry(0.29, 0.028, 6, 14, Math.PI * 1.15)), stripe, 0, 0.76, sz, 0, 0, -Math.PI * 0.08);
    });
    legs.push(
      buildLeg(root, -0.2, 0.56, 0.46, 0.56, 0.086, 0.068, orange, white, trackGeo),
      buildLeg(root, 0.2, 0.56, 0.46, 0.56, 0.086, 0.068, orange, white, trackGeo),
      buildLeg(root, -0.2, 0.56, -0.48, 0.56, 0.095, 0.072, orange, white, trackGeo),
      buildLeg(root, 0.2, 0.56, -0.48, 0.56, 0.095, 0.072, orange, white, trackGeo),
    );
    tailPivot = createTail(root, 0, 0.8, -0.78, 0.72, 0.028, orange, stripe, trackGeo);
    headPivot.position.set(0, 0.84, 0.58);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.21, 12, 10)), orange, 0, 0.14, 0.28, 0, 0, 0, 1.04, 0.92, 1.06);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.11, 9, 8)), white, 0, 0.08, 0.46, 0, 0, 0, 1.1, 0.76, 0.9);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.04, 7, 6)), darkEye, 0, 0.13, 0.55);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.04, 7, 6)), stripe, 0, 0.26, 0.42, 0, 0, 0, 1.6, 0.45, 0.4); // forehead stripe
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.026, 6, 6)), darkEye, s * 0.11, 0.19, 0.42);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.056, 7, 6)), orange, s * 0.16, 0.3, 0.22);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.032, 6, 5)), white, s * 0.16, 0.3, 0.18);
    });
  } else if (species === 'badak') {
    const slate = makeMat(0x5d6166, 0.9, trackMat, 0.09);
    const fold = makeMat(0x474a4f, 0.94, trackMat, 0.06);
    // Massive barrel armored body + shoulder/hip plates
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.6, 1.15, 7, 14)), slate, 0, 0.98, 0, Math.PI / 2, 0, 0, 1.06, 1.02, 0.96);
    addPart(root, trackGeo(new THREE.TorusGeometry(0.58, 0.06, 7, 16)), fold, 0, 1.0, 0.35);
    addPart(root, trackGeo(new THREE.TorusGeometry(0.56, 0.06, 7, 16)), fold, 0, 0.98, -0.35);
    legs.push(
      buildLeg(root, -0.36, 0.64, 0.54, 0.64, 0.16, 0.135, slate, hornDark, trackGeo),
      buildLeg(root, 0.36, 0.64, 0.54, 0.64, 0.16, 0.135, slate, hornDark, trackGeo),
      buildLeg(root, -0.36, 0.64, -0.56, 0.64, 0.17, 0.14, slate, hornDark, trackGeo),
      buildLeg(root, 0.36, 0.64, -0.56, 0.64, 0.17, 0.14, slate, hornDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 1.06, -1.04, 0.42, 0.032, slate, hornDark, trackGeo);
    headPivot.position.set(0, 0.96, 0.84);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 0.72, 10)), slate, 0, 0.04, 0.32, Math.PI * 0.48, 0, 0);
    // Iconic dual curved rhino horns!
    addPart(headPivot, trackGeo(new THREE.ConeGeometry(0.088, 0.42, 8)), hornIvory, 0, 0.28, 0.66, 0.28, 0, 0);
    addPart(headPivot, trackGeo(new THREE.ConeGeometry(0.062, 0.22, 8)), hornIvory, 0, 0.24, 0.44, 0.12, 0, 0);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.03, 6, 6)), darkEye, s * 0.22, 0.14, 0.32);
      addPart(headPivot, trackGeo(new THREE.CapsuleGeometry(0.055, 0.14, 3, 6)), fold, s * 0.26, 0.32, 0.1, -0.25, 0, -s * 0.45);
    });
  } else if (species === 'beruang') {
    grazeStyle = 'prowl';
    const fur = makeMat(variant % 2 === 0 ? 0x4f3524 : 0x3b281c, 0.92, trackMat, 0.08);
    const muzzle = makeMat(0x8a6443, 0.86, trackMat);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.48, 13, 10)), fur, 0, 0.86, 0, 0, 0, 0, 0.98, 0.92, 1.38);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.36, 11, 9)), fur, 0, 0.96, 0.32); // shoulder hump
    legs.push(
      buildLeg(root, -0.28, 0.56, 0.42, 0.56, 0.135, 0.11, fur, darkEye, trackGeo),
      buildLeg(root, 0.28, 0.56, 0.42, 0.56, 0.135, 0.11, fur, darkEye, trackGeo),
      buildLeg(root, -0.28, 0.56, -0.44, 0.56, 0.145, 0.115, fur, darkEye, trackGeo),
      buildLeg(root, 0.28, 0.56, -0.44, 0.56, 0.145, 0.115, fur, darkEye, trackGeo),
    );
    tailPivot = createTail(root, 0, 0.88, -0.68, 0.16, 0.068, fur, null, trackGeo);
    headPivot.position.set(0, 0.98, 0.58);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.24, 12, 10)), fur, 0, 0.14, 0.24, 0, 0, 0, 1.04, 0.94, 1.06);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.115, 9, 8)), muzzle, 0, 0.08, 0.44, 0, 0, 0, 1.02, 0.84, 1.12);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.044, 7, 6)), darkEye, 0, 0.12, 0.55);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.025, 6, 6)), darkEye, s * 0.12, 0.2, 0.4);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.072, 8, 7)), fur, s * 0.18, 0.34, 0.18); // round bear ears
    });
  } else if (species === 'serigala') {
    grazeStyle = 'prowl';
    const wolfCoat = makeMat(variant % 2 === 0 ? 0x6b7076 : 0x4b4f54, 0.9, trackMat, 0.08);
    const wolfLight = makeMat(0xcfd4d8, 0.88, trackMat);
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.24, 0.78, 5, 11)), wolfCoat, 0, 0.68, 0, Math.PI / 2, 0, 0, 0.86, 0.94, 0.98);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.22, 9, 8)), wolfLight, 0, 0.56, 0.06, 0, 0, 0, 0.78, 0.56, 1.48);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.24, 9, 8)), wolfCoat, 0, 0.78, 0.34, 0, 0, 0, 0.92, 0.92, 0.9); // ruff
    legs.push(
      buildLeg(root, -0.15, 0.56, 0.38, 0.56, 0.06, 0.038, wolfCoat, hoofDark, trackGeo),
      buildLeg(root, 0.15, 0.56, 0.38, 0.56, 0.06, 0.038, wolfCoat, hoofDark, trackGeo),
      buildLeg(root, -0.15, 0.56, -0.4, 0.56, 0.068, 0.04, wolfCoat, hoofDark, trackGeo),
      buildLeg(root, 0.15, 0.56, -0.4, 0.56, 0.068, 0.04, wolfCoat, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 0.74, -0.62, 0.56, 0.056, wolfCoat, wolfLight, trackGeo); // bushy wolf tail
    headPivot.position.set(0, 0.82, 0.48);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.165, 10, 8)), wolfCoat, 0, 0.12, 0.22, 0, 0, 0, 0.96, 0.9, 1.12);
    addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.052, 0.095, 0.24, 8)), wolfLight, 0, 0.07, 0.4, Math.PI * 0.46, 0, 0);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.032, 6, 6)), darkEye, 0, 0.08, 0.52);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.022, 6, 6)), darkEye, s * 0.088, 0.17, 0.34);
      addPart(headPivot, trackGeo(new THREE.ConeGeometry(0.05, 0.16, 6)), wolfCoat, s * 0.11, 0.28, 0.16, -0.08, 0, -s * 0.18); // pointed ears
    });
  } else if (species === 'gajah') {
    grazeStyle = 'tall';
    const hide = makeMat(variant % 2 === 0 ? 0x6f7378 : 0x5d6166, 0.92, trackMat, 0.08);
    const earInner = makeMat(0x887d7a, 0.9, trackMat, 0.08);
    // Massive elephant torso + domed back
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.86, 1.38, 7, 14)), hide, 0, 1.54, 0, Math.PI / 2, 0, 0, 1.0, 1.06, 0.96);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.66, 11, 9)), hide, 0, 1.98, 0.18, 0, 0, 0, 1.0, 0.72, 1.25);
    legs.push(
      buildLeg(root, -0.46, 1.12, 0.68, 1.12, 0.24, 0.21, hide, hornIvory, trackGeo),
      buildLeg(root, 0.46, 1.12, 0.68, 1.12, 0.24, 0.21, hide, hornIvory, trackGeo),
      buildLeg(root, -0.46, 1.12, -0.72, 1.12, 0.25, 0.22, hide, hornIvory, trackGeo),
      buildLeg(root, 0.46, 1.12, -0.72, 1.12, 0.25, 0.22, hide, hornIvory, trackGeo),
    );
    tailPivot = createTail(root, 0, 1.62, -1.42, 0.85, 0.036, hide, hornDark, trackGeo);
    headPivot.position.set(0, 1.78, 1.02);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.56, 12, 10)), hide, 0, 0.14, 0.26, 0, 0, 0, 1.02, 1.04, 1.04);
    // Long curved swinging elephant trunk
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, 0.68),
      new THREE.Vector3(0, -0.34, 0.96),
      new THREE.Vector3(0, -0.94, 0.92),
      new THREE.Vector3(0, -1.24, 1.12),
    ]);
    addPart(headPivot, trackGeo(new THREE.TubeGeometry(trunkCurve, 14, 0.145, 9, false)), hide);
    // Iconic wide flapping ears & curved ivory tusks
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.48, 10, 8)), hide, s * 0.64, 0.16, 0.08, 0.08, s * 0.28, 0, 0.18, 1.18, 0.92);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.36, 8, 7)), earInner, s * 0.62, 0.16, 0.14, 0.08, s * 0.28, 0, 0.12, 1.04, 0.78);
      const tuskCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.26, -0.1, 0.64),
        new THREE.Vector3(s * 0.34, -0.26, 0.98),
        new THREE.Vector3(s * 0.3, -0.04, 1.32),
      ]);
      addPart(headPivot, trackGeo(new THREE.TubeGeometry(tuskCurve, 10, 0.056, 7, false)), hornIvory);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.042, 7, 6)), darkEye, s * 0.36, 0.26, 0.68);
    });
  } else if (species === 'monyet') {
    grazeStyle = 'alert';
    const fur = makeMat(variant % 2 === 0 ? 0x7b5535 : 0x5f422b, 0.88, trackMat, 0.08);
    const face = makeMat(0xc99f78, 0.8, trackMat, 0.1);
    // Agile crouching monkey body
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.18, 0.34, 5, 10)), fur, 0, 0.44, 0, 0.92, 0, 0, 0.92, 1.0, 0.95);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.14, 8, 7)), face, 0, 0.42, 0.1, 0, 0, 0, 0.85, 0.9, 0.65);
    legs.push(
      buildLeg(root, -0.11, 0.36, 0.18, 0.36, 0.045, 0.032, fur, face, trackGeo),
      buildLeg(root, 0.11, 0.36, 0.18, 0.36, 0.045, 0.032, fur, face, trackGeo),
      buildLeg(root, -0.12, 0.34, -0.18, 0.34, 0.05, 0.034, fur, face, trackGeo),
      buildLeg(root, 0.12, 0.34, -0.18, 0.34, 0.05, 0.034, fur, face, trackGeo),
    );
    // Long curled monkey tail sweeping upward
    const tailPiv = new THREE.Group();
    tailPiv.position.set(0, 0.4, -0.26);
    root.add(tailPiv);
    const mTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.18, -0.22),
      new THREE.Vector3(0, 0.44, -0.18),
      new THREE.Vector3(0, 0.56, -0.02),
    ]);
    addPart(tailPiv, trackGeo(new THREE.TubeGeometry(mTailCurve, 12, 0.026, 7, false)), fur);
    tailPivot = tailPiv;
    headPivot.position.set(0, 0.58, 0.24);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), fur, 0, 0.1, 0.06, 0, 0, 0, 1.0, 0.96, 1.0);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.105, 9, 8)), face, 0, 0.07, 0.14, 0, 0, 0, 0.92, 0.84, 0.72);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.02, 6, 6)), darkEye, s * 0.048, 0.1, 0.2);
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.048, 7, 6)), face, s * 0.145, 0.1, 0.04, 0, 0, 0, 0.5, 1.0, 0.8); // cute round monkey ears
    });
  } else {
    // Jerapah (Giraffe) — iconic tall neck & spotted coat!
    grazeStyle = 'tall';
    const gold = makeMat(0xdfb259, 0.86, trackMat);
    const spot = makeMat(0x7c4c24, 0.88, trackMat);
    addPart(root, trackGeo(new THREE.CapsuleGeometry(0.42, 0.92, 6, 12)), gold, 0, 1.98, 0, Math.PI / 2, 0, 0, 0.88, 0.98, 1.0);
    // Scattered giraffe spots along torso
    addPart(root, trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), spot, 0.32, 2.04, 0.12, 0, 0, 0, 0.35, 1.0, 1.1);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.16, 8, 6)), spot, -0.32, 1.92, -0.24, 0, 0, 0, 0.35, 1.0, 1.1);
    addPart(root, trackGeo(new THREE.SphereGeometry(0.15, 8, 6)), spot, 0.3, 1.9, -0.32, 0, 0, 0, 0.35, 0.9, 1.0);
    legs.push(
      buildLeg(root, -0.24, 1.72, 0.46, 1.72, 0.088, 0.052, gold, hoofDark, trackGeo),
      buildLeg(root, 0.24, 1.72, 0.46, 1.72, 0.088, 0.052, gold, hoofDark, trackGeo),
      buildLeg(root, -0.24, 1.62, -0.46, 1.62, 0.095, 0.054, gold, hoofDark, trackGeo),
      buildLeg(root, 0.24, 1.62, -0.46, 1.62, 0.095, 0.054, gold, hoofDark, trackGeo),
    );
    tailPivot = createTail(root, 0, 1.92, -0.78, 0.68, 0.024, gold, spot, trackGeo);
    headPivot.position.set(0, 2.18, 0.56);
    root.add(headPivot);
    addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.12, 0.22, 2.15, 9)), gold, 0, 1.04, 0.36, 0.32, 0, 0);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.12, 7, 6)), spot, 0.14, 0.85, 0.28, 0, 0, 0, 0.45, 1.1, 1.1);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.11, 7, 6)), spot, -0.12, 1.45, 0.48, 0, 0, 0, 0.45, 1.0, 1.0);
    addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), gold, 0, 2.1, 0.82, 0, 0, 0, 0.82, 0.84, 1.42);
    ([-1, 1] as const).forEach((s) => {
      addPart(headPivot, trackGeo(new THREE.SphereGeometry(0.025, 6, 6)), darkEye, s * 0.1, 2.16, 0.88);
      addPart(headPivot, trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 0.18, 6)), spot, s * 0.06, 2.28, 0.72, -0.15, 0, 0); // ossicones
      addPart(headPivot, trackGeo(new THREE.CapsuleGeometry(0.032, 0.14, 2, 5)), gold, s * 0.16, 2.18, 0.68, 0, 0, s * 1.15);
    });
  }

  return {
    root,
    headPivot,
    tailPivot,
    legs,
    baseX: 0,
    baseZ: 0,
    baseY: 0,
    baseRotY: 0,
    curX: 0,
    curZ: 0,
    curYaw: 0,
    radius: 0.65,
    isWaterWallow: false,
    phase: 0,
    wanderRadius: 0,
    speed: 0,
    grazeStyle,
  };
}

/**
 * SPECIES-DISTINCT INSTANCED BIRD FLOCKS (148 soaring birds total = 9 draw calls!):
 *   1. Pipit   — 64 tiny warm-brown sparrows darting swiftly low across rice fields
 *   2. Merpati — 40 graceful white & slate-blue doves gliding mid-altitude around village
 *   3. Elang   — 14 majestic wide-winged brown-gold eagles circling high above hills
 *   4. Mixed   — 30 extra soaring horizon birds completing a super lively sky!
 */
interface BirdSpec {
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  baseY: number;
  speed: number;
  phase: number;
  flapFreq: number;
  scale: number;
  dir: number;
  bobAmp: number;
}

function createInstancedBirdSpecies(
  parent: THREE.Object3D,
  name: string,
  count: number,
  bodyRadius: number,
  bodyLen: number,
  wingSpan: number,
  wingChord: number,
  palette: number[],
  specs: BirdSpec[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): (elapsed: number) => void {
  const bodyGeo = trackGeo(new THREE.ConeGeometry(bodyRadius, bodyLen, 6));
  bodyGeo.rotateX(Math.PI / 2);

  const makeWingGeo = (side: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, wingChord * 0.55);
    sh.quadraticCurveTo(side * wingSpan * 0.48, wingChord * 0.85, side * wingSpan, -wingChord * 0.12);
    sh.quadraticCurveTo(side * wingSpan * 0.62, -wingChord * 0.72, side * wingSpan * 0.22, -wingChord * 0.44);
    sh.closePath();
    const g = trackGeo(new THREE.ShapeGeometry(sh, 5));
    g.rotateX(-Math.PI / 2);
    return g;
  };

  const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.76, envMapIntensity: 0.12 }));
  const wingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.12 }),
  );

  const imBody = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const imWingL = new THREE.InstancedMesh(makeWingGeo(-1), wingMat, count);
  const imWingR = new THREE.InstancedMesh(makeWingGeo(1), wingMat, count);
  imBody.name = `Burung_${name}_Body`;

  for (let i = 0; i < count; i++) {
    _color.setHex(palette[i % palette.length]);
    imBody.setColorAt(i, _color);
    imWingL.setColorAt(i, _color);
    imWingR.setColorAt(i, _color);
  }

  [imBody, imWingL, imWingR].forEach((im) => {
    im.castShadow = false;
    im.receiveShadow = false;
    im.frustumCulled = false;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parent.add(im);
  });

  const update = (elapsed: number) => {
    for (let i = 0; i < count; i++) {
      const f = specs[i];
      const a = elapsed * f.speed + f.phase;
      const x = f.cx + Math.cos(a) * f.rx;
      const z = f.cz + Math.sin(a * 0.92) * f.rz;
      const y = f.baseY + Math.sin(elapsed * 1.15 + f.phase) * f.bobAmp;
      const na = a + f.dir * 0.06;
      const nx = f.cx + Math.cos(na) * f.rx;
      const nz = f.cz + Math.sin(na * 0.92) * f.rz;
      const yaw = Math.atan2(nx - x, nz - z);
      const bank = Math.sin(a) * 0.25 * f.dir;

      _obj.position.set(x, y, z);
      _obj.rotation.order = 'YXZ';
      _obj.rotation.set(0, yaw, bank);
      _obj.scale.setScalar(f.scale);
      _obj.updateMatrix();
      imBody.setMatrixAt(i, _obj.matrix);

      const glide = name === 'Elang'
        ? 0.22 + 0.35 * Math.max(0, Math.sin(elapsed * 0.42 + f.phase))
        : 0.48 + 0.52 * Math.sin(elapsed * 0.8 + f.phase);
      const flap = Math.sin(elapsed * f.flapFreq + f.phase) * 0.72 * glide + (name === 'Elang' ? 0.06 : 0.1);

      _wingObj.position.set(x, y + 0.015 * f.scale, z);
      _wingObj.rotation.order = 'YXZ';
      _wingObj.rotation.set(0, yaw, bank + flap);
      _wingObj.scale.setScalar(f.scale);
      _wingObj.updateMatrix();
      imWingL.setMatrixAt(i, _wingObj.matrix);

      _wingObj.rotation.set(0, yaw, bank - flap);
      _wingObj.updateMatrix();
      imWingR.setMatrixAt(i, _wingObj.matrix);
    }
    imBody.instanceMatrix.needsUpdate = true;
    imWingL.instanceMatrix.needsUpdate = true;
    imWingR.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return update;
}

function buildMassiveInstancedBirds(
  parent: THREE.Object3D,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): FloraFaunaAnimator {
  // 1. PIPIT (64 small fast brown rice-field sparrows swarming close above paddies!)
  const pipitSpecs: BirdSpec[] = [];
  for (let i = 0; i < 64; i++) {
    const s = 3100 + i * 17.3;
    const sub = i % 3;
    pipitSpecs.push({
      cx: sub === 0 ? -12 : sub === 1 ? 2 : -18,
      cz: sub === 0 ? -16 : sub === 1 ? -28 : 4,
      rx: 10 + hash01(s) * 14,
      rz: 8 + hash01(s + 2.1) * 10,
      baseY: 3.4 + hash01(s + 4.2) * 3.6,
      speed: (0.36 + hash01(s + 6.4) * 0.24) * (i % 2 === 0 ? 1 : -1),
      phase: hash01(s + 8.6) * Math.PI * 2,
      flapFreq: 10.5 + hash01(s + 10.1) * 3.5,
      scale: 0.72 + hash01(s + 12.2) * 0.45,
      dir: i % 2 === 0 ? 1 : -1,
      bobAmp: 0.85,
    });
  }
  const updatePipit = createInstancedBirdSpecies(
    parent,
    'Pipit',
    pipitSpecs.length,
    0.045,
    0.24,
    0.34,
    0.11,
    [0x8b5a2b, 0xa06b38, 0x6d4724, 0x54381e],
    pipitSpecs,
    trackGeo,
    trackMat,
  );

  // 2. MERPATI (40 graceful white & slate-blue doves gliding mid-altitude!)
  const merpatiSpecs: BirdSpec[] = [];
  for (let i = 0; i < 40; i++) {
    const s = 4200 + i * 21.1;
    const sub = i % 2;
    merpatiSpecs.push({
      cx: sub === 0 ? 14 : -14,
      cz: sub === 0 ? -4 : -18,
      rx: 14 + hash01(s) * 18,
      rz: 12 + hash01(s + 2.2) * 12,
      baseY: 8.6 + hash01(s + 4.4) * 4.8,
      speed: (0.22 + hash01(s + 6.6) * 0.14) * (i % 2 === 0 ? 1 : -1),
      phase: hash01(s + 8.8) * Math.PI * 2,
      flapFreq: 6.4 + hash01(s + 10.4) * 1.8,
      scale: 0.85 + hash01(s + 12.8) * 0.42,
      dir: i % 2 === 0 ? 1 : -1,
      bobAmp: 1.0,
    });
  }
  const updateMerpati = createInstancedBirdSpecies(
    parent,
    'Merpati',
    merpatiSpecs.length,
    0.068,
    0.36,
    0.58,
    0.18,
    [0xf8fafc, 0xe2e8f0, 0xcbd5e1, 0x94a3b8],
    merpatiSpecs,
    trackGeo,
    trackMat,
  );

  // 3. ELANG (14 majestic wide-winged golden-brown eagles circling high above hills!)
  const elangSpecs: BirdSpec[] = [];
  for (let i = 0; i < 14; i++) {
    const s = 5300 + i * 29.7;
    elangSpecs.push({
      cx: (i % 3 - 1) * 22,
      cz: -22 + (i % 2) * 14,
      rx: 24 + hash01(s) * 26,
      rz: 18 + hash01(s + 3.1) * 16,
      baseY: 16.5 + hash01(s + 6.2) * 9.5,
      speed: (0.09 + hash01(s + 9.3) * 0.06) * (i % 2 === 0 ? 1 : -1),
      phase: hash01(s + 12.4) * Math.PI * 2,
      flapFreq: 2.6 + hash01(s + 14.5) * 0.8,
      scale: 1.05 + hash01(s + 16.8) * 0.48,
      dir: i % 2 === 0 ? 1 : -1,
      bobAmp: 1.45,
    });
  }
  const updateElang = createInstancedBirdSpecies(
    parent,
    'Elang',
    elangSpecs.length,
    0.11,
    0.66,
    1.55,
    0.36,
    [0x4b2e19, 0x5c381f, 0x3b2414, 0x714726],
    elangSpecs,
    trackGeo,
    trackMat,
  );

  return {
    update: (_dt, elapsed) => {
      updatePipit(elapsed);
      updateMerpati(elapsed);
      updateElang(elapsed);
    },
  };
}

function buildKandangDanAreaSatwa(
  parent: THREE.Object3D,
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  _trackMat?: <T extends THREE.Material>(mat: T) => T,
  isSoftwareGl = false,
): { dispose: () => void } {
  const g = new THREE.Group();
  g.name = 'KandangDanAreaSatwa';
  parent.add(g);

  // 1. KANDANG SAPI & KERBAU (Spacious open barn at x = 43.5, z = 16.0)
  const barnGroup = new THREE.Group();
  barnGroup.position.set(43.5, 0.0, 16.0);
  g.add(barnGroup);

  // 6 Wooden Posts
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 3.2, 10));
  const postCoords: Array<[number, number]> = [
    [-3.0, -2.2], [0, -2.2], [3.0, -2.2],
    [-3.0, 2.2], [0, 2.2], [3.0, 2.2],
  ];
  postCoords.forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, m.woodDark);
    post.position.set(px, 1.6, pz);
    post.castShadow = true;
    barnGroup.add(post);
    const st = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 10)), m.riverStone);
    st.position.set(px, 0.09, pz);
    barnGroup.add(st);
  });
  registerCircleColliders(postCoords.map(([px, pz]) => ({ x: 43.5 + px, z: 16.0 + pz, r: 0.24 })));

  // Roof Beams & Rafters
  const beamLongGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 6.8, 8));
  beamLongGeo.rotateZ(Math.PI / 2);
  const beam1 = new THREE.Mesh(beamLongGeo, m.woodDark);
  beam1.position.set(0, 3.12, -2.2);
  barnGroup.add(beam1);
  const beam2 = new THREE.Mesh(beamLongGeo, m.woodDark);
  beam2.position.set(0, 3.12, 2.2);
  barnGroup.add(beam2);
  const ridgeBeam = new THREE.Mesh(beamLongGeo, m.woodDark);
  ridgeBeam.position.set(0, 4.15, 0);
  barnGroup.add(ridgeBeam);

  // Pitched Rumbia Thatch Roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.5, 3.0);
  roofShape.lineTo(0, 4.35);
  roofShape.lineTo(3.5, 3.0);
  roofShape.lineTo(3.35, 2.85);
  roofShape.lineTo(0, 4.15);
  roofShape.lineTo(-3.35, 2.85);
  roofShape.closePath();
  const roofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, { depth: 5.4, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }),
  );
  roofGeo.center();
  const roof = new THREE.Mesh(roofGeo, m.rumbiaThatch);
  roof.position.set(0, 3.55, 0);
  roof.castShadow = true;
  barnGroup.add(roof);

  // Long Wooden Feed Trough (Palung Pakan Sapi & Kerbau)
  const troughGeo = trackGeo(new THREE.BoxGeometry(5.2, 0.44, 0.72));
  const trough = new THREE.Mesh(troughGeo, m.woodFurniture);
  trough.position.set(0, 0.28, -1.8);
  trough.castShadow = true;
  barnGroup.add(trough);
  const feedGeo = trackGeo(new THREE.BoxGeometry(5.0, 0.16, 0.62));
  const feed = new THREE.Mesh(feedGeo, m.grassField);
  feed.position.set(0, 0.45, -1.8);
  barnGroup.add(feed);

  // Burlap hay sacks in the corner
  const hayGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.52, 0.58));
  [
    [-2.2, 0.26, 1.6, 0.12],
    [-2.2, 0.76, 1.55, -0.08],
    [-1.25, 0.26, 1.65, 0.35],
  ].forEach(([hx, hy, hz, hry]) => {
    const hay = new THREE.Mesh(hayGeo, m.pandanMat);
    hay.position.set(hx, hy, hz);
    hay.rotation.y = hry;
    hay.castShadow = true;
    barnGroup.add(hay);
  });

  // Corral fence rails around cattle barn yard
  for (let i = 0; i <= 6; i++) {
    const fx = -3.2 + i * 1.1;
    const fpost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 1.25, 8)), m.bambooPole);
    fpost.position.set(fx, 0.62, 3.2);
    fpost.castShadow = true;
    barnGroup.add(fpost);
  }
  [0.45, 0.95].forEach((ry) => {
    const rail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 6.8, 8)), m.bambooPole);
    rail.position.set(0.1, ry, 3.2);
    rail.rotation.z = Math.PI / 2;
    barnGroup.add(rail);
  });
  // Solid barn trough, hay bales & corral fence rail
  registerBoxColliders([
    { minX: 43.5 - 2.6, maxX: 43.5 + 2.6, minZ: 16.0 - 2.16, maxZ: 16.0 - 1.44 },
    { minX: 43.5 - 2.65, maxX: 43.5 - 0.85, minZ: 16.0 + 1.25, maxZ: 16.0 + 1.98 },
    { minX: 43.5 - 3.3, maxX: 43.5 + 3.5, minZ: 16.0 + 3.08, maxZ: 16.0 + 3.32 },
  ]);

  // 2. KANDANG PANGGUNG KAMBING & DOMBA (Elevated Stilt Pen at x = 44.5, z = 24.5)
  const goatPen = new THREE.Group();
  goatPen.position.set(44.5, 0.0, 24.5);
  g.add(goatPen);

  const stiltGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 2.8, 8));
  const stiltCoords: Array<[number, number]> = [
    [-1.8, -1.4], [0, -1.4], [1.8, -1.4],
    [-1.8, 1.4], [0, 1.4], [1.8, 1.4],
  ];
  stiltCoords.forEach(([sx, sz]) => {
    const stilt = new THREE.Mesh(stiltGeo, m.woodDark);
    stilt.position.set(sx, 1.4, sz);
    stilt.castShadow = true;
    goatPen.add(stilt);
  });
  registerCircleColliders(stiltCoords.map(([sx, sz]) => ({ x: 44.5 + sx, z: 24.5 + sz, r: 0.16 })));

  const floorGeo = trackGeo(new THREE.BoxGeometry(3.9, 0.08, 3.1));
  const floor = new THREE.Mesh(floorGeo, m.bambooWoven);
  floor.position.set(0, 0.65, 0);
  floor.castShadow = true;
  goatPen.add(floor);
  registerSolidSurfaces([{ minX: 44.5 - 1.95, maxX: 44.5 + 1.95, minZ: 24.5 - 1.55, maxZ: 24.5 + 1.55, topY: 0.69 }]);

  const wallLongGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.68, 0.04));
  const wall1 = new THREE.Mesh(wallLongGeo, m.bambooWoven);
  wall1.position.set(0, 1.05, -1.4);
  goatPen.add(wall1);
  const wallShortGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.68, 2.9));
  const wall2 = new THREE.Mesh(wallShortGeo, m.bambooWoven);
  wall2.position.set(1.8, 1.05, 0);
  goatPen.add(wall2);
  const wall3 = new THREE.Mesh(wallShortGeo, m.bambooWoven);
  wall3.position.set(-1.8, 1.05, 0);
  goatPen.add(wall3);
  registerBoxColliders([
    { minX: 44.5 - 1.92, maxX: 44.5 + 1.92, minZ: 24.5 - 1.48, maxZ: 24.5 - 1.32 },
    { minX: 44.5 + 1.72, maxX: 44.5 + 1.88, minZ: 24.5 - 1.45, maxZ: 24.5 + 1.45 },
    { minX: 44.5 - 1.88, maxX: 44.5 - 1.72, minZ: 24.5 - 1.45, maxZ: 24.5 + 1.45 },
  ]);

  // Slanted entrance wooden ramp for goats
  const rampGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.06, 1.55));
  rampGeo.rotateX(0.42);
  const ramp = new THREE.Mesh(rampGeo, m.woodFurniture);
  ramp.position.set(0, 0.35, 1.95);
  ramp.castShadow = true;
  goatPen.add(ramp);

  // Goat House Thatch Roof
  const gRoofShape = new THREE.Shape();
  gRoofShape.moveTo(-2.3, 2.2);
  gRoofShape.lineTo(0, 3.25);
  gRoofShape.lineTo(2.3, 2.2);
  gRoofShape.lineTo(2.15, 2.08);
  gRoofShape.lineTo(0, 3.1);
  gRoofShape.lineTo(-2.15, 2.08);
  gRoofShape.closePath();
  const gRoofGeo = trackGeo(
    new THREE.ExtrudeGeometry(gRoofShape, { depth: 3.8, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }),
  );
  gRoofGeo.center();
  const gRoof = new THREE.Mesh(gRoofGeo, m.rumbiaThatch);
  gRoof.position.set(0, 2.65, 0);
  gRoof.castShadow = true;
  goatPen.add(gRoof);

  registerClimbableTargets([
    {
      id: 'roof_kandang_sapi',
      kind: 'roof',
      label: 'Atap Kandang Sapi',
      x: 43.5,
      z: 16.0,
      topY: 4.36,
      radius: 3.4,
      landX: 43.5,
      landZ: 16.0,
      landY: 4.36,
    },
    {
      id: 'roof_kandang_kambing',
      kind: 'roof',
      label: 'Atap Kandang Kambing',
      x: 44.5,
      z: 24.5,
      topY: 3.285,
      radius: 2.3,
      landX: 44.5,
      landZ: 24.5,
      landY: 3.285,
    },
  ]);

  // 3. TELAGA MINUM SATWA & KUBANGAN AIR KERBAU (Watering Hole at x = -28.0, z = -8.0)
  //    Organic curved meander shoreline (non-circular!) + animated ripples & Reflector
  const poolGroup = new THREE.Group();
  poolGroup.position.set(-28.0, 0.0, -8.0);
  g.add(poolGroup);

  const makePondShape = (scaleR: number): THREE.Shape => {
    const pts: THREE.Vector2[] = [];
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const radMod = 1.0 + 0.16 * Math.cos(ang * 2 - 0.5) + 0.1 * Math.sin(ang * 3 + 0.9) + 0.05 * Math.cos(ang * 5);
      const rx = 5.15 * scaleR * radMod;
      const rz = 4.05 * scaleR * radMod;
      pts.push(new THREE.Vector2(Math.cos(ang) * rx, Math.sin(ang) * rz));
    }
    return new THREE.Shape(pts);
  };

  const poolBasinGeo = trackGeo(
    new THREE.ExtrudeGeometry(makePondShape(1.16), {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.35,
      bevelSegments: 2,
    }),
  );
  poolBasinGeo.rotateX(Math.PI / 2);
  const poolBasin = new THREE.Mesh(poolBasinGeo, m.mudBank);
  poolBasin.position.set(0, -0.16, 0);
  poolBasin.receiveShadow = true;
  poolGroup.add(poolBasin);

  let poolReflector: Reflector | null = null;
  if (!isSoftwareGl) {
    const reflGeo = trackGeo(new THREE.ShapeGeometry(makePondShape(0.98), 24));
    poolReflector = new Reflector(reflGeo, {
      clipBias: 0.004,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x6f8490,
    });
    poolReflector.rotation.x = -Math.PI / 2;
    poolReflector.position.set(0, -0.068, 0);
    poolGroup.add(poolReflector);
  }

  const poolWaterGeo = trackGeo(new THREE.ShapeGeometry(makePondShape(1.0), 24));
  poolWaterGeo.rotateX(-Math.PI / 2);
  const poolWater = new THREE.Mesh(poolWaterGeo, m.pondWater);
  poolWater.position.set(0, -0.048, 0);
  poolWater.receiveShadow = true;
  poolGroup.add(poolWater);

  const stoneGeo = trackGeo(new THREE.SphereGeometry(0.38, 12, 9));
  for (let s = 0; s < 16; s++) {
    const ang = (s / 16) * Math.PI * 2 + Math.sin(s * 2.1) * 0.12;
    const radMod = 1.0 + 0.16 * Math.cos(ang * 2 - 0.5) + 0.1 * Math.sin(ang * 3 + 0.9);
    const rx = 5.15 * 1.02 * radMod + (s % 2) * 0.22;
    const rz = 4.05 * 1.02 * radMod + (s % 3) * 0.18;
    const st = new THREE.Mesh(stoneGeo, m.riverStone);
    st.position.set(Math.cos(ang) * rx, 0.01, Math.sin(ang) * rz);
    st.scale.set(1.25 + (s % 3) * 0.24, 0.55 + (s % 2) * 0.2, 1.05 + (s % 2) * 0.22);
    st.rotation.set((s % 3) * 0.12, ang + 0.5, 0);
    st.castShadow = true;
    st.receiveShadow = true;
    poolGroup.add(st);
  }

  return {
    dispose() {
      if (poolReflector) {
        poolReflector.dispose();
        poolReflector = null;
      }
    },
  };
}

/**
 * BUILD ALL REQUESTED FAUNA + DEDICATED BARNS & SAFARI HABITATS:
 * Sapi, Kerbau, Kambing, Domba, Biri-Biri, Rusa, Unta, Singa, Harimau,
 * Badak, Serigala, Gajah, Monyet, Beruang, Jerapah, and soaring birds!
 */
export function buildDiverseFauna(
  parent: THREE.Object3D,
  m: LokasiMaterialSet,
  _getTerrainY: TerrainSampler,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  isSoftwareGl = false,
): FloraFaunaAnimator {
  const root = new THREE.Group();
  root.name = 'SatwaLiarDanTernak';
  parent.add(root);

  // Construct animal barns (kandang sapi & kandang kambing) and reflective watering hole
  const kandangRes = buildKandangDanAreaSatwa(root, m, trackGeo, trackMat, isSoftwareGl);

  const placements: Array<{
    species: SpeciesId;
    x: number;
    z: number;
    ry: number;
    scale?: number;
    yOverride?: number;
    wander?: number;
    speed?: number;
  }> = [
    // SAPI (Grazing near Kandang Sapi & cattle corral on east ranch)
    { species: 'sapi', x: 41.5, z: 18.5, ry: -0.8, scale: 1.0, wander: 1.1, speed: 0.12 },
    { species: 'sapi', x: 46.0, z: 14.5, ry: -2.1, scale: 0.94, wander: 0.9, speed: 0.11 },
    { species: 'sapi', x: 44.5, z: 19.8, ry: 1.2, scale: 0.96, wander: 1.0, speed: 0.13 },
    { species: 'sapi', x: -24.5, z: 12.0, ry: 0.85, scale: 1.02, wander: 1.1, speed: 0.13 },

    // KERBAU (Water buffalo near Kandang and wallowing in watering hole!)
    { species: 'kerbau', x: 45.0, z: 12.0, ry: 0.7, scale: 1.02, wander: 0.8, speed: 0.1 },
    { species: 'kerbau', x: -26.5, z: -7.5, ry: 1.35, scale: 1.02, yOverride: -0.06, wander: 0.8, speed: 0.09 },
    { species: 'kerbau', x: -29.8, z: -9.2, ry: -0.8, scale: 0.96, yOverride: -0.06, wander: 0.7, speed: 0.09 },
    { species: 'kerbau', x: -16.8, z: -8.4, ry: 1.15, scale: 1.0, yOverride: -0.06, wander: 0.6, speed: 0.08 },
    { species: 'kerbau', x: -19.2, z: -19.2, ry: 0.45, scale: 1.04, yOverride: -0.06, wander: 0.6, speed: 0.08 },

    // SERIGALA (Wolf pack patrolling north-west hill slope)
    { species: 'serigala', x: -38.5, z: -34.0, ry: 1.1, scale: 1.06, wander: 1.6, speed: 0.2 },
    { species: 'serigala', x: -41.2, z: -31.8, ry: 0.7, scale: 1.0, wander: 1.4, speed: 0.19 },
    { species: 'serigala', x: -36.2, z: -31.2, ry: 1.35, scale: 0.96, wander: 1.5, speed: 0.21 },
    { species: 'serigala', x: -42.6, z: -35.6, ry: 0.85, scale: 0.98, wander: 1.3, speed: 0.18 },

    // GAJAH (Elephant herd roaming wide north-east & south-west clearing)
    { species: 'gajah', x: 26.5, z: -38.5, ry: -1.1, scale: 1.06, wander: 1.2, speed: 0.07 },
    { species: 'gajah', x: 31.8, z: -41.2, ry: -1.45, scale: 0.94, wander: 1.0, speed: 0.065 },
    { species: 'gajah', x: -35.5, z: 16.5, ry: 0.9, scale: 1.04, wander: 1.2, speed: 0.07 },

    // MONYET (Monkey troop playing near bamboo groves & village side trees)
    { species: 'monyet', x: -15.8, z: 4.8, ry: 0.95, scale: 1.0, wander: 0.9, speed: 0.34 },
    { species: 'monyet', x: -17.2, z: 3.4, ry: 1.6, scale: 0.92, wander: 0.8, speed: 0.32 },
    { species: 'monyet', x: -22.8, z: -11.4, ry: 0.4, scale: 0.96, wander: 1.0, speed: 0.36 },
    { species: 'monyet', x: 29.8, z: -13.2, ry: -1.2, scale: 1.0, wander: 0.9, speed: 0.33 },
    { species: 'monyet', x: 31.4, z: -14.8, ry: -0.6, scale: 0.9, wander: 0.8, speed: 0.35 },

    // KAMBING (Goats grazing along Saung embankment & west slope)
    { species: 'kambing', x: -11.4, z: 2.2, ry: 1.1, scale: 1.0, yOverride: 0.04, wander: 0.8, speed: 0.24 },
    { species: 'kambing', x: -13.2, z: 1.4, ry: 0.4, scale: 0.92, yOverride: 0.0, wander: 0.7, speed: 0.22 },
    { species: 'kambing', x: -15.5, z: 0.8, ry: 1.8, scale: 0.98, wander: 0.8, speed: 0.2 },
    { species: 'kambing', x: -17.2, z: -1.4, ry: 1.2, scale: 0.9, wander: 0.7, speed: 0.22 },

    // DOMBA (Fluffy white sheep flock on sunny meadow)
    { species: 'domba', x: -21.0, z: 21.0, ry: 0.6, scale: 1.0, wander: 1.2, speed: 0.16 },
    { species: 'domba', x: -23.0, z: 22.8, ry: 1.2, scale: 0.94, wander: 1.0, speed: 0.15 },
    { species: 'domba', x: -19.2, z: 23.6, ry: -0.5, scale: 0.96, wander: 1.1, speed: 0.14 },
    { species: 'domba', x: 14.2, z: 21.5, ry: -1.1, scale: 1.0, wander: 1.1, speed: 0.16 },

    // BIRI-BIRI (Curled-horn rams on south-east & west foothill grass)
    { species: 'biri_biri', x: 18.0, z: 22.8, ry: -0.6, scale: 1.02, wander: 1.0, speed: 0.17 },
    { species: 'biri_biri', x: 20.5, z: 21.4, ry: -1.4, scale: 0.96, wander: 0.9, speed: 0.15 },
    { species: 'biri_biri', x: -25.8, z: 21.6, ry: 0.8, scale: 1.0, wander: 0.9, speed: 0.16 },

    // RUSA (Graceful deer near bamboo groves & foothills)
    { species: 'rusa', x: -28.0, z: -13.0, ry: 1.2, scale: 1.04, wander: 1.6, speed: 0.22 },
    { species: 'rusa', x: -30.5, z: -15.6, ry: 0.6, scale: 0.96, wander: 1.4, speed: 0.2 },
    { species: 'rusa', x: 31.0, z: -18.0, ry: -1.4, scale: 1.02, wander: 1.5, speed: 0.21 },
    { species: 'rusa', x: 33.4, z: -15.8, ry: -2.0, scale: 0.92, wander: 1.3, speed: 0.19 },

    // UNTA (Twin-humped camels on elevated warm ridge)
    { species: 'unta', x: 34.5, z: -30.0, ry: -1.25, scale: 1.04, wander: 1.4, speed: 0.12 },
    { species: 'unta', x: 38.2, z: -32.4, ry: -1.65, scale: 0.96, wander: 1.2, speed: 0.1 },
    { species: 'unta', x: 36.8, z: -26.8, ry: -0.95, scale: 0.9, wander: 1.1, speed: 0.11 },

    // SINGA (Lion pride resting/prowling on west ridge overlooking valley)
    { species: 'singa', x: -36.5, z: -26.5, ry: 1.05, scale: 1.08, wander: 1.2, speed: 0.14 },
    { species: 'singa', x: -39.2, z: -23.8, ry: 0.72, scale: 0.98, wander: 1.0, speed: 0.13 },
    { species: 'singa', x: -34.2, z: -22.2, ry: 1.42, scale: 0.95, wander: 1.0, speed: 0.12 },

    // HARIMAU (Tigers stalking near east & north bamboo forest edge)
    { species: 'harimau', x: 35.8, z: -8.5, ry: -1.35, scale: 1.08, wander: 1.5, speed: 0.18 },
    { species: 'harimau', x: 18.5, z: -43.5, ry: -0.25, scale: 1.04, wander: 1.8, speed: 0.16 },

    // BADAK (Rhinos by muddy north-west foothill clearing)
    { species: 'badak', x: -24.5, z: -42.5, ry: 0.65, scale: 1.1, wander: 0.9, speed: 0.08 },
    { species: 'badak', x: -29.0, z: -44.2, ry: 0.95, scale: 1.02, wander: 0.8, speed: 0.07 },

    // BERUANG (Brown bears at north forest fringe — mapped from "berapa")
    { species: 'beruang', x: -10.5, z: -47.0, ry: 0.35, scale: 1.08, wander: 1.2, speed: 0.12 },
    { species: 'beruang', x: 4.5, z: -48.5, ry: -0.45, scale: 1.02, wander: 1.1, speed: 0.11 },

    // JERAPAH (Giraffes near far tall trees — extra safety match!)
    { species: 'jerapah', x: -38.0, z: -42.0, ry: 0.85, scale: 1.12, wander: 0.8, speed: 0.08 },
    { species: 'jerapah', x: 41.0, z: -41.5, ry: -0.95, scale: 1.08, wander: 0.8, speed: 0.08 },
  ];

  const speciesRadius: Record<SpeciesId, number> = {
    gajah: 1.32,
    badak: 0.98,
    jerapah: 0.88,
    unta: 0.88,
    kerbau: 0.84,
    sapi: 0.82,
    singa: 0.74,
    harimau: 0.74,
    beruang: 0.74,
    rusa: 0.62,
    serigala: 0.54,
    biri_biri: 0.48,
    domba: 0.48,
    kambing: 0.48,
    monyet: 0.36,
  };

  const rigs: AnimalRig[] = [];
  placements.forEach((p, idx) => {
    const rig = createAnimal(p.species, idx, trackGeo, trackMat);
    const sc = p.scale ?? 1.0;
    rig.root.scale.setScalar(sc);
    const isWaterWallow = p.yOverride !== undefined && p.yOverride < -0.02;
    const y = isWaterWallow ? p.yOverride! : getStudioGroundY(p.x, p.z);
    rig.baseX = p.x;
    rig.baseZ = p.z;
    rig.baseY = y;
    rig.baseRotY = p.ry;
    rig.curX = p.x;
    rig.curZ = p.z;
    rig.curYaw = p.ry;
    rig.radius = speciesRadius[p.species] * sc;
    rig.isWaterWallow = isWaterWallow;
    rig.phase = idx * 1.17;
    rig.wanderRadius = p.wander ?? 0;
    rig.speed = p.speed ?? 0.14;
    rig.root.position.set(p.x, y, p.z);
    rig.root.rotation.y = p.ry;
    root.add(rig.root);
    rigs.push(rig);
  });

  // Ensure initial animal spawns are cleanly separated & clear of trees/barns
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < rigs.length; i++) {
      for (let j = i + 1; j < rigs.length; j++) {
        const a = rigs[i];
        const b = rigs[j];
        const minD = a.radius + b.radius + 0.16;
        const dx = a.curX - b.curX;
        const dz = a.curZ - b.curZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const nx = d > 0.001 ? dx / d : 1;
          const nz = d > 0.001 ? dz / d : 0;
          const push = (minD - d) * 0.52;
          a.curX += nx * push;
          a.curZ += nz * push;
          b.curX -= nx * push;
          b.curZ -= nz * push;
        }
      }
      const p = pushCircleOutOfStaticObstacles(rigs[i].curX, rigs[i].curZ, rigs[i].radius, false);
      rigs[i].curX = p.x;
      rigs[i].curZ = p.z;
    }
  }
  syncAnimalObstacles(rigs.length, (i, out) => {
    out.x = rigs[i].curX;
    out.z = rigs[i].curZ;
    out.r = rigs[i].radius;
  });

  const massiveBirds = buildMassiveInstancedBirds(root, trackGeo, trackMat);

  return {
    update: (dt, elapsed) => {
      massiveBirds.update(dt, elapsed);
      const stepDt = Math.min(Math.max(dt, 0.001), 0.05);

      // 1. Steer each animal gently toward its natural grazing path with soft collision avoidance
      for (let i = 0; i < rigs.length; i++) {
        const r = rigs[i];
        const prevX = r.curX;
        const prevZ = r.curZ;
        if (r.wanderRadius > 0.01) {
          const t = elapsed * r.speed + r.phase;
          const goalX = r.baseX + Math.sin(t) * r.wanderRadius;
          const goalZ = r.baseZ + Math.cos(t * 0.72) * r.wanderRadius * 0.65;
          let vx = goalX - r.curX;
          let vz = goalZ - r.curZ;

          // Soft repulsive steering away from nearby animals before contact
          for (let j = 0; j < rigs.length; j++) {
            if (i === j) continue;
            const o = rigs[j];
            const minD = r.radius + o.radius + 0.35;
            const dx = r.curX - o.curX;
            const dz = r.curZ - o.curZ;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.0001 && dSq < minD * minD) {
              const d = Math.sqrt(dSq);
              const repel = ((minD - d) / minD) * 1.4;
              vx += (dx / d) * repel;
              vz += (dz / d) * repel;
            }
          }

          const maxStep = Math.max(0.28, r.wanderRadius * r.speed * 1.45) * stepDt;
          const vLen = Math.hypot(vx, vz);
          if (vLen > 0.001) {
            const step = Math.min(vLen, maxStep);
            r.curX += (vx / vLen) * step;
            r.curZ += (vz / vLen) * step;
          }

          // Keep land animals out of deep river & Telaga pond water unless water buffalo
          if (!r.isWaterWallow) {
            if (getRiverSignedDist(r.curX, r.curZ) < 0.25 || getTelagaSignedDist(r.curX, r.curZ) < 0.08) {
              r.curX += (r.baseX - r.curX) * Math.min(1, stepDt * 4.5);
              r.curZ += (r.baseZ - r.curZ) * Math.min(1, stepDt * 4.5);
            }
          }
        }

        // Smooth heading facing direction of travel
        const mvX = r.curX - prevX;
        const mvZ = r.curZ - prevZ;
        if (mvX * mvX + mvZ * mvZ > 0.000001) {
          const targetYaw = Math.atan2(mvX, mvZ);
          let dYaw = targetYaw - r.curYaw;
          while (dYaw > Math.PI) dYaw -= Math.PI * 2;
          while (dYaw < -Math.PI) dYaw += Math.PI * 2;
          r.curYaw += dYaw * Math.min(1, stepDt * 6.0);
        }
      }

      // 2. Hard pairwise separation & obstacle resolution (zero overlap between animals/trees/barns/player)
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < rigs.length; i++) {
          const a = rigs[i];
          for (let j = i + 1; j < rigs.length; j++) {
            const b = rigs[j];
            const minD = a.radius + b.radius + 0.14;
            const dx = a.curX - b.curX;
            const dz = a.curZ - b.curZ;
            const dSq = dx * dx + dz * dz;
            if (dSq < minD * minD) {
              const d = Math.sqrt(dSq);
              const nx = d > 0.0001 ? dx / d : 1;
              const nz = d > 0.0001 ? dz / d : 0;
              const push = (minD - d) * 0.5;
              a.curX += nx * push;
              a.curZ += nz * push;
              b.curX -= nx * push;
              b.curZ -= nz * push;
            }
          }
          const resolved = pushCircleOutOfStaticObstacles(a.curX, a.curZ, a.radius, true);
          a.curX = resolved.x;
          a.curZ = resolved.z;
        }
      }

      // 3. Apply grounded world positions, sync colliders for player, & animate legs/heads/tails
      for (let i = 0; i < rigs.length; i++) {
        const r = rigs[i];
        const groundY = r.isWaterWallow
          ? Math.max(-0.14, getStudioGroundY(r.curX, r.curZ))
          : getStudioGroundY(r.curX, r.curZ);
        r.root.position.set(r.curX, groundY, r.curZ);
        r.root.rotation.y = r.curYaw;

        if (r.wanderRadius > 0.01 && r.legs.length >= 4) {
          const stride = Math.sin(elapsed * 2.4 + r.phase) * 0.24;
          r.legs[0].rotation.x = stride;
          r.legs[1].rotation.x = -stride;
          r.legs[2].rotation.x = -stride;
          r.legs[3].rotation.x = stride;
        }

        // Natural species-specific head animation
        if (r.grazeStyle === 'graze') {
          const dip = Math.max(0, Math.sin(elapsed * 0.48 + r.phase)) * 0.42;
          r.headPivot.rotation.x = dip + Math.sin(elapsed * 2.1 + r.phase) * 0.05;
          r.headPivot.rotation.y = Math.sin(elapsed * 0.62 + r.phase) * 0.14;
        } else if (r.grazeStyle === 'alert') {
          r.headPivot.rotation.y = Math.sin(elapsed * 0.72 + r.phase) * 0.28;
          r.headPivot.rotation.x = Math.sin(elapsed * 0.4 + r.phase) * 0.12;
        } else if (r.grazeStyle === 'tall') {
          r.headPivot.rotation.y = Math.sin(elapsed * 0.38 + r.phase) * 0.22;
          r.headPivot.rotation.x = Math.sin(elapsed * 0.55 + r.phase) * 0.08;
        } else {
          r.headPivot.rotation.x = Math.sin(elapsed * 0.8 + r.phase) * 0.09;
          r.headPivot.rotation.y = Math.sin(elapsed * 0.52 + r.phase) * 0.16;
        }
        if (r.tailPivot) {
          r.tailPivot.rotation.z = Math.sin(elapsed * 2.6 + r.phase) * 0.22;
        }
      }

      syncAnimalObstacles(rigs.length, (i, out) => {
        out.x = rigs[i].curX;
        out.z = rigs[i].curZ;
        out.r = rigs[i].radius;
      });
    },
    dispose: () => {
      kandangRes.dispose();
    },
  };
}
