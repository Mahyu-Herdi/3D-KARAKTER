import * as THREE from 'three';
import type { ProceduralSurfaceMapSet } from '../../rendering/proceduralMaps';
import {
  buildSculptedHand,
  computeSkirtClothDeform,
  createDrapedTrouserGeometry,
  createTorsoBandGeometry,
  createTorsoLoftGeometry,
  type SecondarySpringState,
  type SkirtLegPose,
} from '../shared/smoothHelpers';
import {
  getDetailedIrisTexture,
  getNeutralMicroMap,
  getSoftBlushAlphaMap,
} from '../shared/castSharedHelpers';

export interface SmoothRismaOptions {
  root: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  surfaceMaps: ProceduralSurfaceMapSet;
  blushOpacity: number;
  sharedFaceMats: {
    eyeWhite: THREE.Material;
    pupil: THREE.Material;
    catchlight: THREE.Material;
    mouthDark: THREE.Material;
    mouthLip: THREE.Material;
    teeth: THREE.Material;
    tongue: THREE.Material;
  };
}

/**
 * Evaluates a point on Risma's structured feminine adult skull
 * (unscaled height ~0.72, width ~0.55, depth ~0.65).
 */
function evalFemaleHeadPoint(nx: number, ny: number, nz: number, radius = 0.35): [number, number, number] {
  let x = nx * radius;
  let y = ny * radius;
  let z = nz * radius;

  // Graceful oval feminine cranium proportions
  x *= 0.78;
  y *= 1.03;
  z *= 0.93;

  // Soft tapered feminine cheeks & delicate jawline/chin
  if (ny < 0.08 && ny > -0.45) {
    const cheekSlim = Math.exp(-Math.pow((ny + 0.16) / 0.22, 2)) * (nz > -0.1 ? 1 : 0.4);
    x *= 1 - cheekSlim * 0.024;
  }
  if (ny < 0.05) {
    const tLow = THREE.MathUtils.clamp((0.05 - ny) / 1.05, 0, 1);
    const jawCorner = Math.exp(-Math.pow((ny + 0.48) / 0.18, 2)) * (nz > -0.2 ? 1 : 0.35);
    x *= 1 + jawCorner * 0.024 - Math.pow(tLow, 1.32) * 0.34;
    if (ny < -0.76 && nz > 0.0) {
      y += (ny + 0.76) * 0.036;
      z += 0.016 * Math.max(0, 1 - Math.abs(nx) * 1.25);
    }
    if (nz > 0.15) {
      z += Math.exp(-Math.pow((ny + 0.72) / 0.22, 2)) * Math.exp(-Math.pow(nx / 0.42, 2)) * 0.018;
    }
  }

  // Gentle feminine brow arch & soft eye-socket recess
  if (nz > 0.3) {
    const brow = Math.exp(-Math.pow((ny - 0.18) / 0.14, 2)) * Math.exp(-Math.pow(nx / 0.65, 2));
    z += brow * 0.011;
    const facePlane = Math.exp(-Math.pow((ny + 0.08) / 0.5, 2)) * Math.exp(-Math.pow(nx / 0.72, 2));
    z -= facePlane * 0.007;
    const lEye = Math.exp(-Math.pow((nx - 0.34) / 0.2, 2)) * Math.exp(-Math.pow((ny - 0.02) / 0.15, 2));
    const rEye = Math.exp(-Math.pow((nx + 0.34) / 0.2, 2)) * Math.exp(-Math.pow((ny - 0.02) / 0.15, 2));
    z -= (lEye + rEye) * 0.011;
  }

  // Subtle temple taper
  if (Math.abs(nx) > 0.65 && ny > -0.25 && ny < 0.55) {
    x *= 0.97;
  }

  // Smooth crown rounding
  if (ny > 0.55) {
    const tTop = (ny - 0.55) / 0.45;
    z -= tTop * 0.01;
  }

  return [x, y, z];
}

function createFemaleHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.35, 48, 36);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / 0.35;
    const ny = pos.getY(i) / 0.35;
    const nz = pos.getZ(i) / 0.35;
    const [x, y, z] = evalFemaleHeadPoint(nx, ny, nz, 0.35);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth face-opening angular boundary for Risma's hijab & ciput:
 * leaves forehead up to ny~0.59, cheekbones, and chin completely clear of fabric clipping.
 */
function evalHijabOpeningAlpha(phi: number): number {
  const ca = Math.cos(phi);
  const sa = Math.sin(phi);
  if (sa >= 0) {
    return 0.64 + 0.22 * ca * ca; // 0.64 at forehead crown -> 0.86 at temples
  }
  return 0.86 + 0.19 * sa * sa; // 0.86 at temples/cheeks -> 1.05 neatly under chin
}

/**
 * Snug inner ciput / underscarf hugging the forehead hairline and temples cleanly.
 */
function createHijabCiputGeometry(): THREE.BufferGeometry {
  const uSegs = 48;
  const vSegs = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= vSegs; r++) {
    const t = r / vSegs;
    const v = t;
    for (let s = 0; s <= uSegs; s++) {
      const u = s / uSegs;
      const phi = u * Math.PI * 2;
      const a0 = evalHijabOpeningAlpha(phi);
      const alpha = THREE.MathUtils.lerp(a0, 2.05, t);
      const nx = Math.sin(alpha) * Math.cos(phi);
      const ny = Math.sin(alpha) * Math.sin(phi);
      const nz = Math.cos(alpha);
      const [hx, hy, hz] = evalFemaleHeadPoint(nx, ny, nz, 0.35);
      const len = Math.hypot(hx, hy, hz) || 1;
      const lift = THREE.MathUtils.lerp(0.0055, 0.0095, Math.min(1, t * 2.5));
      positions.push(hx + (hx / len) * lift, hy + (hy / len) * lift, hz + (hz / len) * lift);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < vSegs; r++) {
    for (let s = 0; s < uSegs; s++) {
      const a = r * (uSegs + 1) + s;
      const b = a + 1;
      const c = a + uSegs + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Outer sculpted sandstone hijab hood wrapping smoothly around the ciput,
 * with a softly rolled front arch, natural back bun volume, and neat under-chin wimple tuck.
 */
function createHijabHoodGeometry(): THREE.BufferGeometry {
  const uSegs = 48;
  const vSegs = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= vSegs; r++) {
    const t = r / vSegs;
    for (let s = 0; s <= uSegs; s++) {
      const u = s / uSegs;
      const phi = u * Math.PI * 2;
      const sa = Math.sin(phi);
      const ca = Math.cos(phi);

      const setback = sa >= 0 ? 0.085 - 0.03 * ca * ca : 0.055 - 0.02 * sa * sa;
      const a0 = evalHijabOpeningAlpha(phi) + setback;
      const alpha = THREE.MathUtils.lerp(a0, Math.PI, t);
      const nx = Math.sin(alpha) * ca;
      const ny = Math.sin(alpha) * sa;
      const nz = Math.cos(alpha);
      const [hx, hy, hz] = evalFemaleHeadPoint(nx, ny, nz, 0.35);
      const len = Math.hypot(hx, hy, hz) || 1;

      const frontRoll = Math.sin(Math.min(1, t / 0.14) * Math.PI * 0.5);
      const bun =
        nz < -0.2
          ? Math.exp(-Math.pow((ny - 0.05) / 0.44, 2)) *
            Math.exp(-Math.pow(nx / 0.62, 2)) *
            Math.pow(Math.max(0, -nz), 1.2) *
            0.068
          : 0;
      const crownSoft = ny > 0.35 ? Math.sin(((ny - 0.35) / 0.65) * Math.PI) * 0.01 : 0;
      const lift = 0.008 + frontRoll * 0.02 + bun + crownSoft;

      const chinDrop =
        ny < -0.68 && nz > -0.15
          ? Math.pow((-0.68 - ny) / 0.32, 1.1) * Math.exp(-Math.pow(nx / 0.72, 2)) * 0.052
          : 0;

      positions.push(
        hx + (hx / len) * lift,
        hy + (hy / len) * lift - chinDrop,
        hz + (hz / len) * lift,
      );
      uvs.push(u, t);
    }
  }

  for (let r = 0; r < vSegs; r++) {
    for (let s = 0; s < uSegs; s++) {
      const a = r * (uSegs + 1) + s;
      const b = a + 1;
      const c = a + uSegs + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rolled hijab frame arch & graceful asymmetric under-chin wrap fold.
 */
function createHijabRimFrameGeometry(isOuterFold: boolean): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const phi = isOuterFold
      ? THREE.MathUtils.lerp(-Math.PI * 0.12, -Math.PI * 0.92, u)
      : u * Math.PI * 2;
    const sa = Math.sin(phi);
    const ca = Math.cos(phi);
    const setback = sa >= 0 ? 0.088 - 0.03 * ca * ca : 0.058 - 0.02 * sa * sa;
    const alpha = evalHijabOpeningAlpha(phi) + setback + (isOuterFold ? 0.05 : 0);
    const nx = Math.sin(alpha) * ca;
    const ny = Math.sin(alpha) * sa;
    const nz = Math.cos(alpha);
    const [hx, hy, hz] = evalFemaleHeadPoint(nx, ny, nz, 0.35);
    const len = Math.hypot(hx, hy, hz) || 1;
    const lift = isOuterFold ? 0.026 : 0.017;
    const chinDrop = isOuterFold && ny < -0.65 ? Math.sin(u * Math.PI) * 0.032 : 0;
    pts.push(
      new THREE.Vector3(
        hx + (hx / len) * lift,
        hy + (hy / len) * lift - chinDrop,
        hz + (hz / len) * lift,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts, !isOuterFold);
  return new THREE.TubeGeometry(curve, isOuterFold ? 32 : 48, isOuterFold ? 0.018 : 0.012, 12, !isOuterFold);
}

/**
 * Feminine gamis upper bodice loft flowing seamlessly into the full-length A-line skirt.
 */
const RISMA_GAMIS_BODICE_LEVELS = [
  // [y, halfWidth, halfDepth, superPower, zSpineOffset]
  [-0.14, 0.304, 0.198, 2.2, -0.005], // overlaps smoothly over upper A-line skirt flare
  [-0.04, 0.284, 0.184, 2.22, 0.002], // gentle gather below waist seam
  [0.08, 0.258, 0.168, 2.22, 0.01], // natural feminine empire/waist curve
  [0.24, 0.272, 0.176, 2.2, 0.009], // lower ribcage
  [0.41, 0.296, 0.188, 2.12, 0.002], // mid torso
  [0.53, 0.31, 0.194, 2.06, -0.003], // natural chest contour
  [0.62, 0.312, 0.186, 2.0, -0.008], // upper chest / smooth shoulder merge
  [0.685, 0.286, 0.17, 1.98, -0.01], // soft sloped feminine shoulder
  [0.735, 0.23, 0.15, 1.96, -0.009], // collar slope
  [0.77, 0.148, 0.132, 1.95, -0.006], // covered neckline opening
] as const;

function evalBodiceRingPoint(r: number, a: number): { x: number; y: number; z: number } {
  const [y, rx, rz, p, zOff] = RISMA_GAMIS_BODICE_LEVELS[r];
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx;
  const z = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rz;

  const chest =
    z > 0 && y > 0.38 && y < 0.72
      ? Math.sin(((y - 0.38) / 0.34) * Math.PI) * 0.016 * Math.pow(sa, 2)
      : 0;
  const backCurve =
    z < 0 && y > 0.4 && y < 0.74
      ? Math.sin(((y - 0.4) / 0.34) * Math.PI) * 0.008 * Math.pow(sa, 2)
      : 0;

  return { x, y, z: z + zOff + chest - backCurve };
}

function evalBodiceSurfaceZ(targetX: number, targetY: number, isFront: boolean): number {
  const maxRow = RISMA_GAMIS_BODICE_LEVELS.length - 1;
  const clampedY = THREE.MathUtils.clamp(
    targetY,
    RISMA_GAMIS_BODICE_LEVELS[0][0],
    RISMA_GAMIS_BODICE_LEVELS[maxRow][0],
  );
  let r = 0;
  while (r < maxRow - 1 && RISMA_GAMIS_BODICE_LEVELS[r + 1][0] < clampedY) {
    r++;
  }
  const y0 = RISMA_GAMIS_BODICE_LEVELS[r][0];
  const y1 = RISMA_GAMIS_BODICE_LEVELS[r + 1][0];
  const t = y1 > y0 ? (clampedY - y0) / (y1 - y0) : 0;

  let lo = isFront ? 0 : Math.PI;
  let hi = isFront ? Math.PI : Math.PI * 2;
  for (let iter = 0; iter < 16; iter++) {
    const mid = (lo + hi) * 0.5;
    const p0 = evalBodiceRingPoint(r, mid);
    const p1 = evalBodiceRingPoint(r + 1, mid);
    const curX = p0.x + (p1.x - p0.x) * t;
    if (isFront) {
      if (curX > targetX) lo = mid;
      else hi = mid;
    } else {
      if (curX < targetX) lo = mid;
      else hi = mid;
    }
  }
  const finalA = (lo + hi) * 0.5;
  const p0 = evalBodiceRingPoint(r, finalA);
  const p1 = evalBodiceRingPoint(r + 1, finalA);
  return p0.z + (p1.z - p0.z) * t;
}

function createGamisBodiceGeometry(): THREE.BufferGeometry {
  return createTorsoLoftGeometry(RISMA_GAMIS_BODICE_LEVELS, 48, {
    kind: 'bodice',
    foldAmp: 0.0038,
    collarDip: 0.012,
    armholeInset: 0.011,
  });
}

/**
 * Conformal bodice panel mesh (for Risma's cream front placket and trim piping).
 */
function createBodicePanelGeometry(
  width: number,
  height: number,
  centerX: number,
  centerY: number,
  isFront: boolean,
  offset: number,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 16, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const wx = centerX + pos.getX(i);
    const wy = centerY + pos.getY(i);
    const wz = evalBodiceSurfaceZ(wx, wy, isFront);
    pos.setXYZ(i, wx, wy, wz);
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) + nrm.getX(i) * offset,
      pos.getY(i) + nrm.getY(i) * offset,
      pos.getZ(i) + nrm.getZ(i) * offset,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Full-length flowing A-line gamis skirt (pivoted at waist y = 0.08 in hipsGroup -> extends smoothly to ankles y = -1.49).
 */
const GAMIS_SKIRT_LEVELS = [
  // [y (relative to gamisSkirtGroup at hips y=0.08), rx, rz, superPower, zOff, pleatAmp]
  [-1.49, 0.458, 0.344, 2.08, -0.008, 0.018], // ankle-length hem clearing sneakers cleanly
  [-1.24, 0.436, 0.322, 2.1, -0.007, 0.016],
  [-0.96, 0.408, 0.296, 2.12, -0.006, 0.013],
  [-0.68, 0.376, 0.268, 2.14, -0.006, 0.01], // gentle knee flare
  [-0.4, 0.342, 0.238, 2.16, -0.005, 0.007], // mid-thigh drape
  [-0.18, 0.308, 0.208, 2.18, -0.002, 0.004], // upper hip curve
  [-0.04, 0.276, 0.184, 2.2, 0.002, 0.0015], // gathered gently below waist
  [0.06, 0.266, 0.176, 2.22, 0.004, 0.0], // tucked cleanly inside bodice waist
] as const;

function evalSkirtRingPoint(r: number, a: number): { x: number; y: number; z: number } {
  const [y, rx, rz, p, zOff, pleatAmp] = GAMIS_SKIRT_LEVELS[r];
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const baseX = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx;
  const baseZ = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rz;

  // Soft vertical flowing gamis folds (gradually deeper toward ankle hem)
  const fold =
    pleatAmp *
    (Math.cos(a * 6 + 0.15) * 0.65 + Math.sin(a * 4 - 0.3) * 0.35);

  return {
    x: baseX + ca * fold,
    y,
    z: baseZ + sa * fold + zOff,
  };
}

function createGamisSkirtGeometry(): THREE.BufferGeometry {
  const segs = 48;
  const rows = GAMIS_SKIRT_LEVELS.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const pt = evalSkirtRingPoint(r, u * Math.PI * 2);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = a + segs + 1;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  // Dark inner fabric return lip so low angles show real skirt thickness & shadow, never hollow backfaces
  const innerScale = 0.88;
  const innerStart = positions.length / 3;
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    const pt = evalSkirtRingPoint(0, u * Math.PI * 2);
    positions.push(pt.x * innerScale, pt.y + 0.14, (pt.z - GAMIS_SKIRT_LEVELS[0][4]) * innerScale + GAMIS_SKIRT_LEVELS[0][4]);
    uvs.push(u, 0.04);
  }
  for (let s = 0; s < segs; s++) {
    const a = s;
    const b = s + 1;
    const c = innerStart + s;
    const d = c + 1;
    indices.push(a, d, b, a, c, d);
  }
  const botCenterIdx = positions.length / 3;
  positions.push(0, GAMIS_SKIRT_LEVELS[0][0] + 0.18, GAMIS_SKIRT_LEVELS[0][4]);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) {
    indices.push(botCenterIdx, innerStart + s, innerStart + s + 1);
  }

  const topStart = (rows - 1) * (segs + 1);
  const topCenterIdx = positions.length / 3;
  positions.push(0, GAMIS_SKIRT_LEVELS[rows - 1][0], GAMIS_SKIRT_LEVELS[rows - 1][4]);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) {
    indices.push(topCenterIdx, topStart + s + 1, topStart + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createGamisSkirtHemRimGeometry(): THREE.BufferGeometry {
  const segs = 48;
  const pts: THREE.Vector3[] = [];
  for (let s = 0; s < segs; s++) {
    const a = (s / segs) * Math.PI * 2;
    const pt = evalSkirtRingPoint(0, a);
    pts.push(new THREE.Vector3(pt.x * 1.002, pt.y + 0.008, pt.z));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 64, 0.011, 12, true);
}

function createGamisSkirtStrideUpdater(
  geometries: THREE.BufferGeometry[],
): (
  walkWeight: number,
  swing: number,
  spring?: SecondarySpringState,
  crouchWeight?: number,
  elapsed?: number,
  legPose?: SkirtLegPose,
) => void {
  const topLockedY = -0.04;
  const botY = -1.49;
  const height = topLockedY - botY;
  const snapshots = geometries.map((geo) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    return {
      pos,
      base: Float32Array.from(pos.array as Float32Array),
    };
  });
  let isDeformed = false;

  return (
    walkWeight: number,
    swing: number,
    spring?: SecondarySpringState,
    crouchWeight = 0,
    elapsed = 0,
    legPose?: SkirtLegPose,
  ) => {
    const lagFwd = spring?.lagForward ?? 0;
    const lagSide = spring?.lagSide ?? 0;
    const turnLag = spring?.turnLag ?? 0;
    const bounce = spring?.bounce ?? 0;
    const poseEnergy = legPose
      ? Math.abs(legPose.lHipX) +
        Math.abs(legPose.rHipX) +
        Math.abs(legPose.lKneeX) +
        Math.abs(legPose.rKneeX) +
        Math.abs(legPose.lHipZ) +
        Math.abs(legPose.rHipZ) +
        legPose.crouchWeight +
        legPose.airWeight +
        legPose.proneWeight
      : 0;
    const motionEnergy =
      walkWeight +
      Math.abs(lagFwd) +
      Math.abs(lagSide) +
      Math.abs(turnLag) +
      Math.abs(bounce) +
      crouchWeight +
      poseEnergy;
    if (motionEnergy < 0.002 && !isDeformed) return;

    const activeWalk = walkWeight < 0.002 ? 0 : walkWeight;
    const absSwing = Math.abs(swing);
    const airWeight = legPose?.airWeight ?? 0;
    const zExpand = activeWalk * (0.24 + absSwing * 0.16) + Math.abs(lagFwd) * 0.12;
    const xExpand = activeWalk * 0.035 + Math.abs(turnLag) * 0.09 + Math.abs(lagSide) * 0.08;
    const inertiaZ = -lagFwd * 0.13;
    const inertiaX = -lagSide * 0.12 + turnLag * 0.06;

    for (const { pos, base } of snapshots) {
      const arr = pos.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = base[i];
        const by = base[i + 1];
        const bz = base[i + 2];
        const t = THREE.MathUtils.clamp((topLockedY - by) / height, 0, 1);
        const drape = Math.pow(t, 1.25);
        const sideFactor = THREE.MathUtils.clamp(bx / 0.22, -1, 1);
        const legPushZ = -sideFactor * swing;
        const ang = Math.atan2(bz, bx);
        const pleatRipple =
          Math.sin(ang * 5.0 + elapsed * 3.1 - activeWalk * 1.4) *
          (0.007 + Math.min(0.014, (Math.abs(lagFwd) + Math.abs(lagSide)) * 0.028));
        const deformed = legPose
          ? computeSkirtClothDeform({
              bx,
              byHips: by + 0.08,
              bz,
              pose: legPose,
              waistPinY: 0.02,
              legHalfX: 0.145,
              extraKneePush: 0.052,
            })
          : { x: bx, y: by + 0.08, z: bz, poseBlend: 0 };
        const walkPushAtten = 1 - deformed.poseBlend;
        const airFlare = airWeight * 0.095 * drape;
        const airFlutter = airWeight * Math.sin(ang * 5.0 + elapsed * 7.2) * 0.011 * drape;
        const liftY =
          drape *
          (activeWalk * walkPushAtten * 0.018 +
            (Math.abs(lagFwd) + Math.abs(turnLag)) * 0.022 +
            airWeight * 0.028 -
            bounce * 0.055);
        arr[i] =
          deformed.x * (1 + drape * (xExpand + airFlare * 0.5)) +
          drape * (inertiaX + Math.cos(ang) * pleatRipple) +
          Math.cos(ang) * airFlutter;
        arr[i + 1] = deformed.y - 0.08 + liftY;
        arr[i + 2] =
          deformed.z * (1 + drape * (zExpand * walkPushAtten + airFlare)) +
          drape * (activeWalk * walkPushAtten * (legPushZ * 0.11) + inertiaZ + Math.sin(ang) * pleatRipple) +
          Math.sin(ang) * airFlutter;
      }
      pos.needsUpdate = true;
    }
    isDeformed = motionEnergy >= 0.002;
  };
}

/**
 * Modest sculpted hijab shawl/cape drape resting seamlessly over Risma's shoulders, upper chest, and back
 * while staying clear of arm swing paths.
 */
function createHijabShawlGeometry(isSecondaryFold = false): THREE.BufferGeometry {
  const segs = 48;
  const rows = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);

      const frontFactor = Math.max(0, sa);
      const backFactor = Math.max(0, -sa);
      const sideFactor = Math.pow(Math.abs(ca), 1.4);

      const bottomY = isSecondaryFold
        ? 0.42 + sideFactor * 0.17 + backFactor * 0.04 + frontFactor * (Math.abs(ca) * 0.08 - 0.06)
        : 0.36 + sideFactor * 0.22 - frontFactor * (1 - Math.abs(ca) * 0.7) * 0.04 - backFactor * 0.02;
      const topY = 0.778;
      const y = THREE.MathUtils.lerp(bottomY, topY, t);

      const rxTop = isSecondaryFold ? 0.165 : 0.16;
      const rzTop = isSecondaryFold ? 0.146 : 0.144;
      const rxMid = isSecondaryFold ? 0.305 : 0.322;
      const rzMid = isSecondaryFold ? 0.214 : 0.222;
      const rxBot = isSecondaryFold ? 0.23 : 0.272;
      const rzBot = isSecondaryFold ? 0.205 : 0.218;

      const bell = Math.sin(t * Math.PI);
      const rx = THREE.MathUtils.lerp(rxBot, rxTop, t) + bell * (rxMid - (rxBot + rxTop) * 0.5);
      const rz = THREE.MathUtils.lerp(rzBot, rzTop, t) + bell * (rzMid - (rzBot + rzTop) * 0.5);

      const x = Math.sign(ca) * Math.pow(Math.abs(ca), 0.96) * rx;
      const z =
        Math.sign(sa) * Math.pow(Math.abs(sa), 0.96) * rz +
        (isSecondaryFold ? 0.012 * frontFactor - 0.008 * backFactor : 0.004) -
        0.004;

      positions.push(x, y, z);
      uvs.push(u, t);
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = a + segs + 1;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Contoured limb/garment loft with front/back Z bias.
 */
function createContouredLimbGeometry(
  rings: Array<{ y: number; rx: number; rz: number; zOff?: number; xOff?: number }>,
  segs = 32,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rows = rings.length;

  for (let r = 0; r < rows; r++) {
    const { y, rx, rz, zOff = 0, xOff = 0 } = rings[r];
    const v = r / (rows - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      positions.push(xOff + Math.cos(a) * rx, y, zOff + Math.sin(a) * rz);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = a + segs + 1;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const botIdx = positions.length / 3;
  positions.push(rings[0].xOff ?? 0, rings[0].y, rings[0].zOff ?? 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) {
    indices.push(botIdx, s, s + 1);
  }

  const topStart = (rows - 1) * (segs + 1);
  const topIdx = positions.length / 3;
  positions.push(rings[rows - 1].xOff ?? 0, rings[rows - 1].y, rings[rows - 1].zOff ?? 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) {
    indices.push(topIdx, topStart + s + 1, topStart + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Seamless rounded dome-shouldered long gamis sleeve curving smoothly into the bodice shoulder.
 */
function createDomeSleeveGeometry(
  side: 1 | -1,
  length: number,
  openRx: number,
  openRz: number,
  shoulderRx: number,
  shoulderRz: number,
  domeHeight: number,
  segs = 36,
): THREE.BufferGeometry {
  const effDome = Math.min(domeHeight, Math.max(shoulderRx, shoulderRz) * 0.46);
  const rings: Array<{ y: number; rx: number; rz: number; xShift: number; tBody: number }> = [];
  const bodySteps = 10;
  for (let i = 0; i <= bodySteps; i++) {
    const t = i / bodySteps;
    const ease = t * t * (3 - 2 * t);
    const drapeBelly = Math.sin(t * Math.PI) * 0.0042;
    rings.push({
      y: THREE.MathUtils.lerp(-length, 0, t),
      rx: THREE.MathUtils.lerp(openRx, shoulderRx, ease) + drapeBelly,
      rz: THREE.MathUtils.lerp(openRz, shoulderRz, ease) + drapeBelly,
      xShift: -side * Math.pow(t, 1.4) * 0.016,
      tBody: t,
    });
  }
  const domeSteps = 10;
  for (let i = 1; i <= domeSteps; i++) {
    const t = i / domeSteps;
    const a = t * (Math.PI * 0.495);
    const radScale = Math.pow(Math.cos(a), 0.72);
    rings.push({
      y: Math.pow(Math.sin(a), 1.12) * effDome,
      rx: Math.max(0.008, radScale * shoulderRx),
      rz: Math.max(0.008, radScale * shoulderRz),
      xShift: -side * (0.016 + Math.pow(t, 0.9) * 0.052),
      tBody: 1,
    });
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r < rings.length; r++) {
    const { y, rx, rz, xShift, tBody } = rings[r];
    const v = r / (rings.length - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const ang = u * Math.PI * 2;
      const foldMask = tBody < 0.98 ? Math.sin(Math.max(0.08, tBody) * Math.PI) * (0.45 + 0.55 * (1 - tBody)) : 0;
      const fold = (Math.sin(ang * 3) * 0.0022 + Math.cos(ang * 5 - tBody * 1.6) * 0.001) * foldMask;
      positions.push(Math.cos(ang) * (rx + fold) + xShift, y, Math.sin(ang) * (rz + fold));
      uvs.push(u, v);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = a + segs + 1;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }
  const botCenter = positions.length / 3;
  positions.push(rings[0].xShift, rings[0].y, 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) {
    indices.push(botCenter, s, s + 1);
  }
  const lastRow = (rings.length - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(rings[rings.length - 1].xShift, effDome, 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) {
    indices.push(topCenter, lastRow + s + 1, lastRow + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createFemaleNoseGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, -0.056),
    new THREE.Vector2(0.037, -0.045),
    new THREE.Vector2(0.032, -0.012),
    new THREE.Vector2(0.02, 0.046),
    new THREE.Vector2(0.015, 0.098),
    new THREE.Vector2(0.007, 0.116),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(0.84, 1.0, 1.06);
  geo.rotateX(-0.18);
  geo.computeVertexNormals();
  return geo;
}

function createFeminineBrowGeometry(side: 1 | -1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-side * 0.105, -0.006, 0.022),
    new THREE.Vector3(-side * 0.02, 0.015, 0.008),
    new THREE.Vector3(side * 0.058, 0.018, -0.024),
    new THREE.Vector3(side * 0.12, -0.006, -0.076),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.014, 10, false);
}

function createUpperLashGeometry(side: 1 | -1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-side * 0.088, 0.005, 0.01),
    new THREE.Vector3(-side * 0.032, 0.042, 0.018),
    new THREE.Vector3(side * 0.034, 0.042, 0.018),
    new THREE.Vector3(side * 0.094, 0.012, 0.008),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.0082, 10, false);
}

function createCurvedLipGeometry(isTop: boolean): THREE.BufferGeometry {
  const segs = 32;
  const radialSegs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = u - 0.5;
    const taper = Math.pow(Math.max(0.06, Math.sin(u * Math.PI)), 0.72);
    const ry = (isTop ? 0.011 : 0.014) * taper;
    const rz = (isTop ? 0.014 : 0.017) * taper;
    const cy = isTop
      ? -Math.pow(Math.abs(x) * 2, 2) * 0.005 - Math.exp(-Math.pow(x / 0.14, 2)) * 0.0025
      : Math.pow(Math.abs(x) * 2, 2) * 0.006;
    const cz = -x * x * 0.065;
    for (let j = 0; j <= radialSegs; j++) {
      const phi = (j / radialSegs) * Math.PI * 2;
      positions.push(x, cy + Math.sin(phi) * ry, cz + Math.cos(phi) * rz);
      uvs.push(u, j / radialSegs);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = a + 1;
      const c = a + radialSegs + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createWomanSneakerSoleShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.125);
  s.bezierCurveTo(0.072, 0.125, 0.1, 0.065, 0.095, -0.02);
  s.bezierCurveTo(0.092, -0.095, 0.104, -0.175, 0.094, -0.245);
  s.bezierCurveTo(0.082, -0.315, 0.044, -0.34, 0, -0.34);
  s.bezierCurveTo(-0.044, -0.34, -0.082, -0.315, -0.094, -0.245);
  s.bezierCurveTo(-0.104, -0.175, -0.092, -0.095, -0.095, -0.02);
  s.bezierCurveTo(-0.1, 0.065, -0.072, 0.125, 0, 0.125);
  s.closePath();
  return s;
}

export function buildSmoothRismaRigParts(opts: SmoothRismaOptions) {
  const { root, trackGeo, trackMat, surfaceMaps, blushOpacity, sharedFaceMats } = opts;

  // =========================================================================
  // WARM DUSTY TERRACOTTA GAMIS + SANDSTONE HIJAB PBR MATERIALS (ZERO GREEN)
  // =========================================================================
  const skinMicroMap = getNeutralMicroMap('skin', 2, 2);
  const cottonMicroMap = getNeutralMicroMap('cotton', 3, 3);

  const matSkin = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6b99d,
      map: skinMicroMap,
      normalMap: surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.09, 0.09),
      roughnessMap: surfaceMaps.skin.roughnessMap,
      roughness: 0.76,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(0xffd7c2),
      sheenRoughness: 0.8,
      clearcoat: 0.015,
      clearcoatRoughness: 0.78,
      flatShading: false,
      envMapIntensity: 0.36,
    }),
  );
  const matSkinDark = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc99677,
      map: skinMicroMap,
      normalMap: surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.08, 0.08),
      roughnessMap: surfaceMaps.skin.roughnessMap,
      roughness: 0.79,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xf2bfa4),
      sheenRoughness: 0.84,
      clearcoat: 0.01,
      clearcoatRoughness: 0.82,
      flatShading: false,
      envMapIntensity: 0.32,
    }),
  );
  const matHijab = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdfd1bf,
      map: cottonMicroMap,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.26,
      sheenColor: new THREE.Color(0xf4eadb),
      sheenRoughness: 0.84,
      flatShading: false,
      envMapIntensity: 0.38,
    }),
  );
  const matHijabInner = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb09880,
      map: cottonMicroMap,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xd5c1ac),
      sheenRoughness: 0.86,
      flatShading: false,
      envMapIntensity: 0.34,
    }),
  );
  const matHijabFold = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc5b29b,
      map: cottonMicroMap,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.2, 0.2),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(0xe6d6c3),
      sheenRoughness: 0.84,
      flatShading: false,
      envMapIntensity: 0.36,
    }),
  );
  // Warm Dusty Terracotta / Rose Clay Gamis (100% free of green)
  const matGamis = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9b5b53,
      map: cottonMicroMap,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.3,
      sheenColor: new THREE.Color(0xc98a81),
      sheenRoughness: 0.84,
      flatShading: false,
      envMapIntensity: 0.38,
    }),
  );
  const matGamisDark = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6b3a34,
      map: cottonMicroMap,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.2,
      sheenColor: new THREE.Color(0x9a645c),
      sheenRoughness: 0.86,
      flatShading: false,
      envMapIntensity: 0.34,
    }),
  );
  const matKnit = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8f2e8,
      map: cottonMicroMap,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(0xffffff),
      sheenRoughness: 0.84,
      flatShading: false,
      envMapIntensity: 0.38,
    }),
  );
  const matInnerLeg = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x463835,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: false,
    }),
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6b65c,
      roughness: 0.18,
      metalness: 0.92,
      flatShading: false,
      envMapIntensity: 1.35,
    }),
  );
  const matShoeUpper = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc8a98d, // Warm sandstone suede-leather matching hijab (no green)
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.72,
      metalness: 0.0,
      sheen: 0.18,
      sheenColor: new THREE.Color(0xe6cfb8),
      sheenRoughness: 0.8,
      clearcoat: 0.04,
      clearcoatRoughness: 0.65,
      flatShading: false,
      envMapIntensity: 0.45,
    }),
  );
  const matShoeSole = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf2efe9,
      normalMap: surfaceMaps.rubber.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: surfaceMaps.rubber.roughnessMap,
      roughness: 0.74,
      metalness: 0.0,
      flatShading: false,
      envMapIntensity: 0.42,
    }),
  );
  const matNose = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6a284,
      map: skinMicroMap,
      normalMap: surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.08, 0.08),
      roughnessMap: surfaceMaps.skin.roughnessMap,
      roughness: 0.77,
      metalness: 0.0,
      sheen: 0.18,
      sheenColor: new THREE.Color(0xf5ccb5),
      sheenRoughness: 0.82,
      flatShading: false,
      envMapIntensity: 0.34,
    }),
  );
  // Customizer tags (ADD, DON'T BREAK: zero visual change until customized)
  matSkin.userData.customizerSkin = 'base';
  matSkinDark.userData.customizerSkin = 'dark';
  matHijab.name = 'colorCore_hair';
  matHijabFold.name = 'colorCore_hair_fold';
  matHijabInner.name = 'colorCore_hair_root';
  matGamis.name = 'colorCore_top';
  matGamisDark.name = 'colorCore_top_dark';
  matInnerLeg.name = 'colorCore_bottom';
  matShoeUpper.name = 'colorCore_shoes';
  matKnit.name = 'colorCore_accent';
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getDetailedIrisTexture('#5f3b26', '#190e09', '#ab7240'),
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      flatShading: false,
    }),
  );
  const matEyeGloss = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfaf7f2,
      roughness: 0.12,
      metalness: 0.0,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      flatShading: false,
    }),
  );
  const matPupilGloss = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0e12,
      roughness: 0.05,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      flatShading: false,
    }),
  );
  const matLash = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a120e,
      roughness: 0.54,
      metalness: 0.04,
      flatShading: false,
    }),
  );
  const matBrow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a1c17,
      roughness: 0.68,
      metalness: 0.04,
      flatShading: false,
    }),
  );
  const matFemaleLip = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc97b74,
      map: skinMicroMap,
      roughness: 0.44,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(0xf0aba5),
      sheenRoughness: 0.6,
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
      flatShading: false,
      envMapIntensity: 0.44,
    }),
  );
  const matBlush = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xeb847e,
      alphaMap: getSoftBlushAlphaMap(),
      transparent: true,
      opacity: Math.min(0.68, blushOpacity + 0.16),
      depthWrite: false,
    }),
  );

  // =========================================================================
  // 1. HIPS & FULL-LENGTH FLOWING A-LINE GAMIS SKIRT (world y = 1.66 -> ankle hem y = 0.25)
  // =========================================================================
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.66, 0);
  root.add(hipsGroup);

  // Sleek internal pelvis liner under the gamis (prevents any silhouette gap during motion)
  const pelvisGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.14, rx: 0.24, rz: 0.16, zOff: -0.004 },
        { y: 0.0, rx: 0.262, rz: 0.172, zOff: -0.004 },
        { y: 0.12, rx: 0.252, rz: 0.164, zOff: 0.002 },
      ],
      32,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matGamisDark);
  hipsGroup.add(pelvisMesh);

  // Flowing pleated A-line gamis skirt articulated smoothly during walk & cockpit seated poses
  const gamisSkirtGroup = new THREE.Group();
  gamisSkirtGroup.name = 'GamisSkirt';
  gamisSkirtGroup.position.set(0, 0.08, 0);
  hipsGroup.add(gamisSkirtGroup);

  const gamisSkirtGeo = trackGeo(createGamisSkirtGeometry());
  const gamisSkirtMesh = new THREE.Mesh(gamisSkirtGeo, matGamis);
  gamisSkirtMesh.castShadow = true;
  gamisSkirtMesh.receiveShadow = true;
  gamisSkirtGroup.add(gamisSkirtMesh);

  const skirtHemRimGeo = trackGeo(createGamisSkirtHemRimGeometry());
  const skirtHemRimMesh = new THREE.Mesh(skirtHemRimGeo, matGamisDark);
  skirtHemRimMesh.castShadow = true;
  gamisSkirtGroup.add(skirtHemRimMesh);

  const updateGamisSkirt = createGamisSkirtStrideUpdater([gamisSkirtGeo, skirtHemRimGeo]);

  // =========================================================================
  // 2. SEAMLESS GAMIS BODICE (NO SATCHEL, NO BULKY BELT) & HIJAB SHAWL
  // =========================================================================
  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  const torsoGeo = trackGeo(createGamisBodiceGeometry());
  const torsoMesh = new THREE.Mesh(torsoGeo, matGamis);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Contoured gathered waist sash band + delicate fabric tie
  const waistSeamGeo = trackGeo(createTorsoBandGeometry(RISMA_GAMIS_BODICE_LEVELS, 0.03, 0.06, 0.005, 44, { kind: 'bodice', foldAmp: 0.0042 }));
  const waistSeamMesh = new THREE.Mesh(waistSeamGeo, matGamisDark);
  waistSeamMesh.castShadow = true;
  torsoGroup.add(waistSeamMesh);

  const tieKnotGeo = trackGeo(new THREE.SphereGeometry(0.018, 16, 12));
  tieKnotGeo.scale(1.25, 0.85, 0.72);
  const tieKnot = new THREE.Mesh(tieKnotGeo, matGamisDark);
  tieKnot.position.set(-0.075, 0.042, evalBodiceSurfaceZ(-0.075, 0.042, true) + 0.01);
  torsoGroup.add(tieKnot);

  const tieRibbonGeo = trackGeo(new THREE.CapsuleGeometry(0.0085, 0.09, 8, 12));
  const tieL = new THREE.Mesh(tieRibbonGeo, matGamisDark);
  tieL.position.set(-0.092, -0.015, evalBodiceSurfaceZ(-0.092, -0.015, true) + 0.01);
  tieL.rotation.set(-0.14, 0, -0.14);
  torsoGroup.add(tieL);

  const tieR = new THREE.Mesh(tieRibbonGeo, matGamisDark);
  tieR.position.set(-0.058, -0.02, evalBodiceSurfaceZ(-0.058, -0.02, true) + 0.01);
  tieR.rotation.set(-0.16, 0, 0.1);
  torsoGroup.add(tieR);

  // Cream center placket + dark terracotta piping + 3 subtle brass buttons
  const placketMesh = new THREE.Mesh(
    trackGeo(createBodicePanelGeometry(0.125, 0.5, 0, 0.29, true, 0.0035)),
    matKnit,
  );
  placketMesh.receiveShadow = true;
  torsoGroup.add(placketMesh);

  ([-1, 1] as const).forEach((side) => {
    const trimStrip = new THREE.Mesh(
      trackGeo(createBodicePanelGeometry(0.03, 0.5, side * 0.076, 0.29, true, 0.0045)),
      matGamisDark,
    );
    torsoGroup.add(trimStrip);
  });

  const btnGeo = trackGeo(new THREE.SphereGeometry(0.013, 14, 12));
  btnGeo.scale(1.0, 1.0, 0.45);
  for (let i = 0; i < 3; i++) {
    const by = 0.12 + i * 0.13;
    const bz = evalBodiceSurfaceZ(-0.076, by, true) + 0.0065;
    const btn = new THREE.Mesh(btnGeo, matBrass);
    btn.position.set(-0.076, by, bz);
    torsoGroup.add(btn);
  }

  // Seamless contoured hijab shoulder & chest shawl drape (staying neatly clear of arms!)
  const hijabShawlMesh = new THREE.Mesh(trackGeo(createHijabShawlGeometry(false)), matHijab);
  hijabShawlMesh.castShadow = true;
  hijabShawlMesh.receiveShadow = true;
  torsoGroup.add(hijabShawlMesh);

  const hijabShawlFoldMesh = new THREE.Mesh(trackGeo(createHijabShawlGeometry(true)), matHijabFold);
  hijabShawlFoldMesh.castShadow = true;
  hijabShawlFoldMesh.receiveShadow = true;
  torsoGroup.add(hijabShawlFoldMesh);

  // Subtle golden brass hijab brooch pin on front left chest
  const broochGeo = trackGeo(new THREE.SphereGeometry(0.022, 16, 14));
  broochGeo.scale(1.15, 1.0, 0.45);
  const brooch = new THREE.Mesh(broochGeo, matBrass);
  brooch.position.set(-0.142, 0.54, 0.198);
  brooch.rotation.y = -0.35;
  torsoGroup.add(brooch);

  // =========================================================================
  // 3. COVERED HIJAB NECK, PROPORTIONED HEAD (0.70x) & LAYERED SANDSTONE HIJAB
  // =========================================================================
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.765, -0.006);
  spineGroup.add(neckGroup);

  const neckCollarGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.08, rx: 0.148, rz: 0.132, zOff: -0.004 },
        { y: 0.04, rx: 0.124, rz: 0.118, zOff: 0.002 },
        { y: 0.15, rx: 0.114, rz: 0.112, zOff: 0.01 },
      ],
      32,
    ),
  );
  const neckCollar = new THREE.Mesh(neckCollarGeo, matHijabInner);
  neckCollar.castShadow = true;
  neckCollar.receiveShadow = true;
  neckGroup.add(neckCollar);

  const neckWrapGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.04, rx: 0.158, rz: 0.142, zOff: -0.004 },
        { y: 0.07, rx: 0.134, rz: 0.128, zOff: 0.004 },
        { y: 0.135, rx: 0.125, rz: 0.12, zOff: 0.01 },
      ],
      32,
    ),
  );
  const neckWrap = new THREE.Mesh(neckWrapGeo, matHijab);
  neckWrap.castShadow = true;
  neckGroup.add(neckWrap);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.085, 0.012);
  headGroup.scale.setScalar(0.7);
  neckGroup.add(headGroup);

  const headGeo = trackGeo(createFemaleHeadGeometry());
  const headMesh = new THREE.Mesh(headGeo, matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Layered neat parametric hijab wrapping smoothly around clean oval face opening
  const hijabGroup = new THREE.Group();
  hijabGroup.name = 'SandstoneHijab';
  hijabGroup.position.set(0, 0.36, 0);
  headGroup.add(hijabGroup);

  const ciputMesh = new THREE.Mesh(trackGeo(createHijabCiputGeometry()), matHijabInner);
  ciputMesh.castShadow = true;
  ciputMesh.receiveShadow = true;
  hijabGroup.add(ciputMesh);

  const hijabHoodMesh = new THREE.Mesh(trackGeo(createHijabHoodGeometry()), matHijab);
  hijabHoodMesh.castShadow = true;
  hijabHoodMesh.receiveShadow = true;
  hijabGroup.add(hijabHoodMesh);

  const hijabRimMesh = new THREE.Mesh(trackGeo(createHijabRimFrameGeometry(false)), matHijab);
  hijabRimMesh.castShadow = true;
  hijabGroup.add(hijabRimMesh);

  const hijabChinFoldMesh = new THREE.Mesh(trackGeo(createHijabRimFrameGeometry(true)), matHijabFold);
  hijabChinFoldMesh.castShadow = true;
  hijabGroup.add(hijabChinFoldMesh);

  // =========================================================================
  // 4. STANDARD RULE-OF-FIFTHS FEMININE FACE
  // =========================================================================
  const faceAnchor = new THREE.Group();
  faceAnchor.name = 'FaceAnchor';
  faceAnchor.position.set(0, 0.02, -0.012);
  faceAnchor.scale.set(0.64, 0.72, 0.64);
  headGroup.add(faceAnchor);

  const faceGroup = new THREE.Group();
  faceGroup.name = 'Face';
  faceAnchor.add(faceGroup);

  const eyeWhiteGeo = trackGeo(new THREE.SphereGeometry(0.084, 32, 24));
  eyeWhiteGeo.scale(1.12, 0.58, 0.46);
  const irisGeo = trackGeo(new THREE.SphereGeometry(0.043, 32, 24));
  irisGeo.scale(0.95, 0.96, 0.34);
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.024, 24, 18));
  pupilGeo.scale(0.95, 0.96, 0.34);
  const catchGeo = trackGeo(new THREE.SphereGeometry(0.011, 16, 12));
  catchGeo.scale(1.0, 1.0, 0.45);
  const catchSmallGeo = trackGeo(new THREE.SphereGeometry(0.0055, 12, 10));
  catchSmallGeo.scale(1.0, 1.0, 0.45);
  const lidGeo = trackGeo(new THREE.SphereGeometry(0.088, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52));
  lidGeo.scale(1.12, 1.12, 0.5);

  const buildEye = (side: 1 | -1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = side === 1 ? 'LeftEye' : 'RightEye';
    eyeGroup.position.set(side * 0.168, 0.475, 0.474);
    eyeGroup.rotation.y = side * 0.035;
    faceGroup.add(eyeGroup);

    const white = new THREE.Mesh(eyeWhiteGeo, matEyeGloss);
    white.position.z = -0.022;
    eyeGroup.add(white);

    const pupilGroup = new THREE.Group();
    pupilGroup.position.set(0, 0, 0.015);
    eyeGroup.add(pupilGroup);
    pupilGroup.add(new THREE.Mesh(irisGeo, matIris));
    const pupil = new THREE.Mesh(pupilGeo, matPupilGloss);
    pupil.position.z = 0.01;
    pupilGroup.add(pupil);
    const catchlight = new THREE.Mesh(catchGeo, sharedFaceMats.catchlight);
    catchlight.position.set(-0.012, 0.014, 0.018);
    pupilGroup.add(catchlight);
    const catchSmall = new THREE.Mesh(catchSmallGeo, sharedFaceMats.catchlight);
    catchSmall.position.set(0.011, -0.01, 0.017);
    pupilGroup.add(catchSmall);

    const lash = new THREE.Mesh(trackGeo(createUpperLashGeometry(side)), matLash);
    eyeGroup.add(lash);

    const upperLidPivot = new THREE.Group();
    upperLidPivot.position.set(0, 0.048, -0.008);
    eyeGroup.add(upperLidPivot);
    const upperLid = new THREE.Mesh(lidGeo, matSkin);
    upperLid.rotation.x = Math.PI;
    upperLidPivot.add(upperLid);
    upperLidPivot.scale.y = 0.05;

    const lowerLidPivot = new THREE.Group();
    lowerLidPivot.position.set(0, -0.048, -0.008);
    eyeGroup.add(lowerLidPivot);
    lowerLidPivot.add(new THREE.Mesh(lidGeo, matSkin));
    lowerLidPivot.scale.y = 0.001;

    const browGroup = new THREE.Group();
    browGroup.name = side === 1 ? 'LeftBrow' : 'RightBrow';
    browGroup.position.set(side * 0.215, 0.64, 0.476);
    faceGroup.add(browGroup);
    const browMesh = new THREE.Mesh(trackGeo(createFeminineBrowGeometry(side)), matBrow);
    browMesh.position.set(-side * 0.044, -0.072, 0.044);
    browGroup.add(browMesh);

    return { eyeGroup, pupilGroup, upperLidPivot, lowerLidPivot, browGroup };
  };

  const leftEye = buildEye(1);
  const rightEye = buildEye(-1);

  const nose = new THREE.Mesh(trackGeo(createFemaleNoseGeometry()), matNose);
  nose.scale.set(0.96, 1.0, 1.36);
  nose.position.set(0, 0.402, 0.514);
  nose.castShadow = true;
  faceGroup.add(nose);

  const blushGeo = trackGeo(new THREE.SphereGeometry(0.048, 16, 12));
  blushGeo.scale(1.08, 0.46, 0.14);
  const blushL = new THREE.Mesh(blushGeo, matBlush);
  blushL.position.set(0.242, 0.34, 0.432);
  blushL.rotation.y = 0.38;
  faceGroup.add(blushL);
  const blushR = new THREE.Mesh(blushGeo, matBlush);
  blushR.position.set(-0.242, 0.34, 0.432);
  blushR.rotation.y = -0.38;
  faceGroup.add(blushR);

  const mouthGroup = new THREE.Group();
  mouthGroup.name = 'Mouth';
  mouthGroup.position.set(0, 0.23, 0.476);
  faceGroup.add(mouthGroup);

  const cavityGeo = trackGeo(new THREE.CylinderGeometry(0.49, 0.49, 0.055, 28));
  cavityGeo.rotateX(Math.PI / 2);
  const mouthCavity = new THREE.Mesh(cavityGeo, sharedFaceMats.mouthDark);
  mouthCavity.position.z = -0.018;
  mouthCavity.scale.set(0.21, 0.032, 1);
  mouthGroup.add(mouthCavity);

  const teethGeo = trackGeo(new THREE.CapsuleGeometry(0.32, 0.34, 8, 16));
  teethGeo.rotateZ(Math.PI / 2);
  teethGeo.scale(1, 0.85, 0.025);
  const upperTeeth = new THREE.Mesh(teethGeo, sharedFaceMats.teeth);
  upperTeeth.position.z = 0.014;
  mouthGroup.add(upperTeeth);

  const tongueGeo = trackGeo(new THREE.SphereGeometry(0.42, 18, 12));
  tongueGeo.scale(1, 0.82, 0.028);
  const tongueMesh = new THREE.Mesh(tongueGeo, sharedFaceMats.tongue);
  tongueMesh.position.z = 0.012;
  mouthGroup.add(tongueMesh);

  const lipTop = new THREE.Mesh(trackGeo(createCurvedLipGeometry(true)), matFemaleLip);
  lipTop.position.set(0, 0.018, 0.004);
  mouthGroup.add(lipTop);

  const lipBottom = new THREE.Mesh(trackGeo(createCurvedLipGeometry(false)), matFemaleLip);
  lipBottom.position.set(0, -0.018, 0.004);
  mouthGroup.add(lipBottom);

  const cornerGeo = trackGeo(new THREE.SphereGeometry(0.011, 12, 10));
  cornerGeo.scale(1.0, 0.72, 1.1);
  const mouthCornerLeft = new THREE.Group();
  mouthGroup.add(mouthCornerLeft);
  const cL = new THREE.Mesh(cornerGeo, matFemaleLip);
  cL.position.z = 0.002;
  mouthCornerLeft.add(cL);

  const mouthCornerRight = new THREE.Group();
  mouthGroup.add(mouthCornerRight);
  const cR = new THREE.Mesh(cornerGeo, matFemaleLip);
  cR.position.z = 0.002;
  mouthCornerRight.add(cR);

  // =========================================================================
  // 5. TAILORED LONG GAMIS SLEEVES (HOLLOW CUFFS, NO SEGMENTED RINGS) & HANDS
  // =========================================================================
  const upperSleeveGeoL = trackGeo(createDomeSleeveGeometry(1, 0.285, 0.072, 0.076, 0.086, 0.094, 0.068, 36));
  const upperSleeveGeoR = trackGeo(createDomeSleeveGeometry(-1, 0.285, 0.072, 0.076, 0.086, 0.094, 0.068, 36));
  const elbowBandGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.025, rx: 0.073, rz: 0.077 },
        { y: 0.025, rx: 0.074, rz: 0.078 },
      ],
      28,
      { creaseAmp: 0.0022, cuffFold: false },
    ),
  );

  const forearmSleeveGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.31, rx: 0.063, rz: 0.067 },
        { y: -0.15, rx: 0.068, rz: 0.072 },
        { y: 0.0, rx: 0.072, rz: 0.076 },
        { y: 0.032, rx: 0.068, rz: 0.072 },
      ],
      32,
      { creaseAmp: 0.0032, cuffFold: true, cuffHeight: 0.024, cuffFlare: 0.004, seed: 3.1 },
    ),
  );
  const wristCuffGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.014, rx: 0.067, rz: 0.071 },
        { y: 0.014, rx: 0.066, rz: 0.07 },
      ],
      28,
      { creaseAmp: 0.0018, cuffFold: false },
    ),
  );
  const wristTrimGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.006, rx: 0.068, rz: 0.072 },
        { y: 0.006, rx: 0.067, rz: 0.071 },
      ],
      28,
    ),
  );

  // Sculpted slender feminine palm + 4 tapered fingers + thumb
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.036, 0.0);
  palmShape.quadraticCurveTo(-0.045, -0.048, -0.042, -0.09);
  palmShape.quadraticCurveTo(-0.034, -0.104, 0.0, -0.104);
  palmShape.quadraticCurveTo(0.036, -0.102, 0.042, -0.084);
  palmShape.quadraticCurveTo(0.045, -0.042, 0.036, 0.0);
  palmShape.closePath();
  const palmGeo = trackGeo(
    new THREE.ExtrudeGeometry(palmShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 4,
      curveSegments: 18,
    }),
  );
  palmGeo.translate(0, 0, -0.013);
  palmGeo.rotateY(Math.PI / 2);

  const fIndexGeo = trackGeo(new THREE.CapsuleGeometry(0.01, 0.062, 8, 12));
  const fMidGeo = trackGeo(new THREE.CapsuleGeometry(0.0105, 0.07, 8, 12));
  const fRingGeo = trackGeo(new THREE.CapsuleGeometry(0.0098, 0.064, 8, 12));
  const fPinkyGeo = trackGeo(new THREE.CapsuleGeometry(0.0086, 0.05, 8, 12));
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.0126, 0.05, 8, 12));

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.295, 0.625, -0.006);
    spineGroup.add(shoulderGroup);

    const upperSleeve = new THREE.Mesh(side === 1 ? upperSleeveGeoL : upperSleeveGeoR, matGamis);
    upperSleeve.position.set(0, -0.015, 0);
    upperSleeve.rotation.z = side * 0.145;
    upperSleeve.castShadow = true;
    upperSleeve.receiveShadow = true;
    shoulderGroup.add(upperSleeve);

    const elbowBand = new THREE.Mesh(elbowBandGeo, matGamisDark);
    elbowBand.position.set(side * 0.041, -0.296, 0);
    elbowBand.rotation.z = side * 0.145;
    shoulderGroup.add(elbowBand);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.046, -0.32, 0);
    shoulderGroup.add(elbowGroup);

    const forearmSleeve = new THREE.Mesh(forearmSleeveGeo, matGamis);
    forearmSleeve.castShadow = true;
    forearmSleeve.receiveShadow = true;
    elbowGroup.add(forearmSleeve);

    const cuff = new THREE.Mesh(wristCuffGeo, matGamisDark);
    cuff.position.set(0, -0.295, 0);
    cuff.castShadow = true;
    elbowGroup.add(cuff);

    const creamTrim = new THREE.Mesh(wristTrimGeo, matKnit);
    creamTrim.position.set(0, -0.312, 0);
    elbowGroup.add(creamTrim);

    const hand = buildSculptedHand({
      parent: elbowGroup,
      side,
      posY: -0.325,
      scale: 0.88,
      trackGeo,
      matSkin,
      matSkinDark,
    });

    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.625 };
  };

  // =========================================================================
  // 6. SLEEK INNER LEGS & SANDSTONE/TERRACOTTA SNEAKERS (y = 0.000!)
  // =========================================================================
  const thighGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.8, rx: 0.088, rz: 0.092, zOff: 0.004 },
        { y: -0.74, rx: 0.098, rz: 0.102, zOff: 0.004 },
        { y: -0.45, rx: 0.112, rz: 0.116, zOff: 0.004 },
        { y: -0.12, rx: 0.122, rz: 0.128, zOff: 0.0 },
        { y: 0.08, rx: 0.114, rz: 0.118, zOff: -0.004 },
      ],
      32,
    ),
  );
  const kneeCapGeo = trackGeo(new THREE.SphereGeometry(0.091, 24, 18));
  kneeCapGeo.scale(0.98, 1.02, 1.0);

  const calfGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.73, rx: 0.072, rz: 0.078, zOff: -0.004 },
        { y: -0.62, rx: 0.078, rz: 0.084, zOff: -0.004 },
        { y: -0.34, rx: 0.088, rz: 0.092, zOff: -0.006 },
        { y: -0.06, rx: 0.094, rz: 0.098, zOff: 0.002 },
        { y: 0.055, rx: 0.088, rz: 0.092, zOff: 0.004 },
      ],
      32,
    ),
  );

  const soleGeo = trackGeo(
    new THREE.ExtrudeGeometry(createWomanSneakerSoleShape(), {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 22,
    }),
  );
  soleGeo.rotateX(-Math.PI / 2);

  const shoeUpperGeo = trackGeo(new THREE.SphereGeometry(0.108, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.54));
  shoeUpperGeo.scale(0.94, 0.9, 1.92);
  const toeCapGeo = trackGeo(new THREE.SphereGeometry(0.098, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52));
  toeCapGeo.scale(0.94, 0.58, 1.02);
  const heelCapGeo = trackGeo(new THREE.SphereGeometry(0.096, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5));
  heelCapGeo.scale(0.95, 0.64, 0.94);
  const shoeTongueGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.036, 8, 14));
  shoeTongueGeo.scale(1.1, 0.85, 0.36);
  const laceStrapGeo = trackGeo(new THREE.CapsuleGeometry(0.0078, 0.084, 8, 14));
  laceStrapGeo.rotateZ(Math.PI / 2);

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.145, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thigh = new THREE.Mesh(thighGeo, matInnerLeg);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hipJoint.add(thigh);

    const kneeBall = new THREE.Mesh(kneeCapGeo, matInnerLeg);
    kneeBall.position.set(0, -0.78, 0.004);
    kneeBall.castShadow = true;
    hipJoint.add(kneeBall);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.78, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfGeo, matInnerLeg);
    calf.castShadow = true;
    calf.receiveShadow = true;
    kneeJoint.add(calf);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.69, 0);
    ankleJoint.rotation.y = side * 0.05;
    kneeJoint.add(ankleJoint);

    // Exact ground contact math: 1.66 - 0.04 - 0.78 - 0.69 - 0.138 - 0.012 = 0.000!
    const sole = new THREE.Mesh(soleGeo, matShoeSole);
    sole.position.set(0, -0.138, 0.015);
    sole.castShadow = true;
    sole.receiveShadow = true;
    ankleJoint.add(sole);

    const upper = new THREE.Mesh(shoeUpperGeo, matShoeUpper);
    upper.position.set(0, -0.094, 0.05);
    upper.castShadow = true;
    upper.receiveShadow = true;
    ankleJoint.add(upper);

    const toeCap = new THREE.Mesh(toeCapGeo, matShoeSole);
    toeCap.position.set(0, -0.092, 0.195);
    toeCap.castShadow = true;
    ankleJoint.add(toeCap);

    const heel = new THREE.Mesh(heelCapGeo, matGamis);
    heel.position.set(0, -0.088, -0.075);
    heel.castShadow = true;
    ankleJoint.add(heel);

    const tongue = new THREE.Mesh(shoeTongueGeo, matShoeUpper);
    tongue.position.set(0, 0.008, 0.082);
    tongue.rotation.x = -0.35;
    ankleJoint.add(tongue);

    const lace1 = new THREE.Mesh(laceStrapGeo, matKnit);
    lace1.position.set(0, -0.004, 0.145);
    lace1.scale.x = 0.92;
    lace1.rotation.x = 0.18;
    ankleJoint.add(lace1);

    const lace2 = new THREE.Mesh(laceStrapGeo, matKnit);
    lace2.position.set(0, 0.006, 0.11);
    lace2.rotation.x = 0.12;
    ankleJoint.add(lace2);

    const lace3 = new THREE.Mesh(laceStrapGeo, matKnit);
    lace3.position.set(0, 0.014, 0.075);
    lace3.rotation.x = 0.06;
    ankleJoint.add(lace3);

    return { hipJoint, kneeJoint, ankleJoint };
  };

  const updateSecondaryMotion = (
    spring: SecondarySpringState,
    walkWeight: number,
    swing: number,
    elapsed: number,
  ) => {
    const stride = Math.abs(swing) * walkWeight;
    tieL.rotation.x = -0.14 - spring.lagForward * 0.22 - stride * 0.08 + Math.sin(elapsed * 2.4) * 0.018;
    tieL.rotation.z = -0.14 - spring.lagSide * 0.22 - spring.turnLag * 0.14;
    tieR.rotation.x = -0.16 - spring.lagForward * 0.26 - stride * 0.1 + Math.sin(elapsed * 2.4 + 0.6) * 0.02;
    tieR.rotation.z = 0.1 - spring.lagSide * 0.22 - spring.turnLag * 0.14;

    hijabShawlMesh.rotation.x = THREE.MathUtils.clamp(-spring.lagForward * 0.045 - spring.bounce * 0.06, -0.05, 0.05);
    hijabShawlMesh.rotation.z = THREE.MathUtils.clamp(-spring.lagSide * 0.045 - spring.turnLag * 0.03, -0.045, 0.045);
    hijabShawlFoldMesh.rotation.x = hijabShawlMesh.rotation.x * 1.18 + Math.sin(elapsed * 2.0) * 0.006;
    hijabShawlFoldMesh.rotation.z = hijabShawlMesh.rotation.z * 1.18;
  };

  return {
    hipsGroup,
    gamisSkirtGroup,
    updateGamisSkirt,
    updateSecondaryMotion,
    spineGroup,
    torsoGroup,
    neckGroup,
    headGroup,
    leftEye,
    rightEye,
    mouthGroup,
    mouthCavity,
    upperTeeth,
    tongueMesh,
    lipTop,
    lipBottom,
    mouthCornerLeft,
    mouthCornerRight,
    matBlush,
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}
