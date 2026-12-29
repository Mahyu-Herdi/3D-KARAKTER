import * as THREE from 'three';
import type { ProceduralSurfaceMapSet } from './proceduralMaps';

export interface LimbRing {
  y: number;
  rx: number;
  rz: number;
  xOff?: number;
  zOff?: number;
}

export type TorsoLevel = readonly [
  y: number,
  halfWidth: number,
  halfDepth: number,
  superPower: number,
  zSpineOffset: number,
];

export interface SharedFaceMats {
  eyeWhite: THREE.Material;
  pupil: THREE.Material;
  catchlight: THREE.Material;
  mouthDark: THREE.Material;
  mouthLip: THREE.Material;
  teeth: THREE.Material;
  tongue: THREE.Material;
}

export interface SmoothCharOptions {
  root: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  surfaceMaps: ProceduralSurfaceMapSet;
  maxAniso: number;
  blushOpacity: number;
  sharedFaceMats: SharedFaceMats;
}

export type HeadEvalFn = (nx: number, ny: number, nz: number, radius?: number) => [number, number, number];

export interface HeadSculptParams {
  radius?: number;
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  cheekSlim?: number;
  jawCorner?: number;
  chinTaper?: number;
  browRidge?: number;
  softKid?: boolean;
}

export function makeHeadEvaluator(params: HeadSculptParams = {}): HeadEvalFn {
  const {
    radius = 0.36,
    scaleX = 0.8,
    scaleY = 1.04,
    scaleZ = 0.95,
    cheekSlim = 0.034,
    jawCorner = 0.04,
    chinTaper = 0.28,
    browRidge = 0.015,
    softKid = false,
  } = params;

  return (nx: number, ny: number, nz: number, r = radius): [number, number, number] => {
    let x = nx * r * scaleX;
    let y = ny * r * scaleY;
    let z = nz * r * scaleZ;

    if (!softKid && ny < 0.08 && ny > -0.45 && cheekSlim > 0) {
      const cs = Math.exp(-Math.pow((ny + 0.16) / 0.2, 2)) * (nz > -0.1 ? 1 : 0.4);
      x *= 1 - cs * cheekSlim;
    }

    if (ny < 0.06) {
      const tLow = THREE.MathUtils.clamp((0.06 - ny) / 1.06, 0, 1);
      if (softKid) {
        const sc = Math.exp(-Math.pow((ny + 0.16) / 0.28, 2)) * (nz > -0.1 ? 1 : 0.35);
        x *= 1 + sc * 0.024 - Math.pow(tLow, 1.5) * chinTaper;
      } else {
        const jc = Math.exp(-Math.pow((ny + 0.48) / 0.18, 2)) * (nz > -0.2 ? 1 : 0.35);
        x *= 1 + jc * jawCorner - Math.pow(tLow, 1.35) * chinTaper;
      }
      if (ny < -0.76 && nz > 0) {
        y += (ny + 0.76) * 0.04;
        z += 0.018 * Math.max(0, 1 - Math.abs(nx) * 1.22);
      }
      if (!softKid && nz > 0.15) {
        z += Math.exp(-Math.pow((ny + 0.72) / 0.22, 2)) * Math.exp(-Math.pow(nx / 0.44, 2)) * 0.02;
      }
    }

    if (nz > 0.3) {
      if (browRidge > 0) {
        const brow = Math.exp(-Math.pow((ny - 0.18) / 0.14, 2)) * Math.exp(-Math.pow(nx / 0.68, 2));
        z += brow * browRidge;
      }
      const facePlane = Math.exp(-Math.pow((ny + 0.08) / 0.5, 2)) * Math.exp(-Math.pow(nx / 0.72, 2));
      z -= facePlane * 0.008;
      const lEye = Math.exp(-Math.pow((nx - 0.34) / 0.2, 2)) * Math.exp(-Math.pow((ny - 0.02) / 0.15, 2));
      const rEye = Math.exp(-Math.pow((nx + 0.34) / 0.2, 2)) * Math.exp(-Math.pow((ny - 0.02) / 0.15, 2));
      z -= (lEye + rEye) * 0.012;
    }

    if (Math.abs(nx) > 0.65 && ny > -0.25 && ny < 0.55) {
      x *= 0.965;
    }

    if (ny > 0.55) {
      const tTop = (ny - 0.55) / 0.45;
      z -= tTop * 0.011;
    }

    return [x, y, z];
  };
}

export function createSculptedHeadGeometry(
  evalHead: HeadEvalFn,
  radius = 0.36,
  widthSegments = 44,
  heightSegments = 34,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / radius;
    const ny = pos.getY(i) / radius;
    const nz = pos.getZ(i) / radius;
    const [x, y, z] = evalHead(nx, ny, nz, radius);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createContouredLimbGeometry(rings: LimbRing[], segs = 28): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rows = rings.length;

  for (let r = 0; r < rows; r++) {
    const { y, rx, rz, xOff = 0, zOff = 0 } = rings[r];
    const v = r / (rows - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      positions.push(Math.cos(a) * rx + xOff, y, Math.sin(a) * rz + zOff);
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

  const botCenter = positions.length / 3;
  positions.push(rings[0].xOff ?? 0, rings[0].y, rings[0].zOff ?? 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) {
    indices.push(botCenter, s, s + 1);
  }

  const topStart = (rows - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(rings[rows - 1].xOff ?? 0, rings[rows - 1].y, rings[rows - 1].zOff ?? 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) {
    indices.push(topCenter, topStart + s + 1, topStart + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function sampleTorsoLoftRing(levels: readonly TorsoLevel[], y: number) {
  if (y <= levels[0][0]) {
    const [, rx, rz, p, zOff] = levels[0];
    return { rx, rz, p, zOff };
  }
  for (let i = 0; i < levels.length - 1; i++) {
    const a = levels[i];
    const b = levels[i + 1];
    if (y <= b[0]) {
      const t = (y - a[0]) / (b[0] - a[0]);
      return {
        rx: THREE.MathUtils.lerp(a[1], b[1], t),
        rz: THREE.MathUtils.lerp(a[2], b[2], t),
        p: THREE.MathUtils.lerp(a[3], b[3], t),
        zOff: THREE.MathUtils.lerp(a[4], b[4], t),
      };
    }
  }
  const [, rx, rz, p, zOff] = levels[levels.length - 1];
  return { rx, rz, p, zOff };
}

export function evalTorsoLoftPoint(
  levels: readonly TorsoLevel[],
  y: number,
  angle: number,
  inflate = 0,
): [number, number, number] {
  const { rx, rz, p, zOff } = sampleTorsoLoftRing(levels, y);
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * (rx + inflate);
  const z = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * (rz + inflate);
  return [x, y, z + zOff];
}

export function createTorsoLoftGeometry(levels: readonly TorsoLevel[], segs = 40): THREE.BufferGeometry {
  const rows = levels.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const [y, rx, rz, p, zOff] = levels[r];
    const v = r / (rows - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx;
      const z = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rz + zOff;
      positions.push(x, y, z);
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

  const botCenter = positions.length / 3;
  positions.push(0, levels[0][0], levels[0][4]);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) {
    indices.push(botCenter, s, s + 1);
  }

  const topStart = (rows - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(0, levels[rows - 1][0], levels[rows - 1][4]);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) {
    indices.push(topCenter, topStart + s + 1, topStart + s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createTorsoBandGeometry(
  levels: readonly TorsoLevel[],
  yMin: number,
  yMax: number,
  inflate = 0.004,
  segs = 36,
): THREE.BufferGeometry {
  const rows = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const [px, py, pz] = evalTorsoLoftPoint(levels, y, a, inflate);
      positions.push(px, py, pz);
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

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createConformalTorsoPanelGeometry(
  levels: readonly TorsoLevel[],
  halfW: number,
  halfH: number,
  centerY: number,
  isFront: boolean,
  offsetOut = 0.004,
  cols = 22,
  rows = 18,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const localY = (v - 0.5) * halfH * 2;
    const worldY = centerY + localY;
    const { rx, rz, p, zOff } = sampleTorsoLoftRing(levels, worldY);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const targetX = (u - 0.5) * halfW * 2;
      const clampedRatio = THREE.MathUtils.clamp(targetX / rx, -0.96, 0.96);
      const xSign = isFront ? 1 : -1;
      const x = targetX * xSign;
      const baseZ = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(clampedRatio), p)), 1 / p) * rz;
      const surfZ = isFront ? zOff + baseZ : -(zOff - baseZ);
      const nx = Math.sign(x) * Math.pow(Math.abs(clampedRatio), p - 1) * 0.45;
      const nz = 1.0;
      const nLen = Math.hypot(nx, nz) || 1;
      positions.push(x + (nx / nLen) * offsetOut, localY, surfZ + (nz / nLen) * offsetOut);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const cIdx = a + cols + 1;
      const d = cIdx + 1;
      indices.push(a, b, d, a, d, cIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createDomeSleeveGeometry(
  length: number,
  openRx: number,
  openRz: number,
  shoulderRx: number,
  shoulderRz: number,
  domeHeight: number,
  segs = 28,
): THREE.BufferGeometry {
  const rings: Array<{ y: number; rx: number; rz: number }> = [];
  const bodySteps = 6;
  for (let i = 0; i <= bodySteps; i++) {
    const t = i / bodySteps;
    const ease = Math.sin(t * Math.PI * 0.5);
    rings.push({
      y: THREE.MathUtils.lerp(-length, 0, t),
      rx: THREE.MathUtils.lerp(openRx, shoulderRx, ease),
      rz: THREE.MathUtils.lerp(openRz, shoulderRz, ease),
    });
  }
  const domeSteps = 10;
  for (let i = 1; i <= domeSteps; i++) {
    const t = i / domeSteps;
    const a = t * (Math.PI * 0.495);
    rings.push({
      y: Math.sin(a) * domeHeight,
      rx: Math.max(0.008, Math.cos(a) * shoulderRx),
      rz: Math.max(0.008, Math.cos(a) * shoulderRz),
    });
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let r = 0; r < rings.length; r++) {
    const { y, rx, rz } = rings[r];
    const v = r / (rings.length - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const ang = u * Math.PI * 2;
      positions.push(Math.cos(ang) * rx, y, Math.sin(ang) * rz);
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
  positions.push(0, rings[0].y, 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) indices.push(botCenter, s, s + 1);

  const lastRow = (rings.length - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(0, domeHeight, 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) indices.push(topCenter, lastRow + s + 1, lastRow + s);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createHairCapGeometry(
  evalHead: HeadEvalFn,
  radius = 0.36,
  opts?: {
    frontLineNy?: number;
    backLineNy?: number;
    thickness?: number;
    overEarLift?: number;
    partOffset?: number;
    crownVertexShade?: boolean;
  },
): THREE.BufferGeometry {
  const {
    frontLineNy = 0.45,
    backLineNy = -0.34,
    thickness = 0.012,
    overEarLift = 0.48,
    partOffset = -0.22,
    crownVertexShade = true,
  } = opts ?? {};
  const uSegs = 56;
  const vSegs = 22;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= vSegs; r++) {
    const v = r / vSegs;
    for (let c = 0; c <= uSegs; c++) {
      const u = c / uSegs;
      const theta = u * Math.PI * 2;
      const wrapped = Math.atan2(Math.sin(theta), Math.cos(theta));
      const a = Math.abs(wrapped);

      const frontMask = 1 - THREE.MathUtils.smoothstep(a, 0.55, 1.85);
      let nyBot = THREE.MathUtils.lerp(backLineNy, frontLineNy, frontMask);
      nyBot -= Math.exp(-Math.pow((a - 1.24) / 0.14, 2)) * 0.22;
      nyBot += Math.exp(-Math.pow((a - 1.66) / 0.24, 2)) * overEarLift;
      nyBot = THREE.MathUtils.clamp(nyBot, -0.58, 0.68);

      const ny = THREE.MathUtils.lerp(nyBot, 1.0, v);
      const rHoriz = Math.sqrt(Math.max(0, 1 - ny * ny));
      const nx = Math.sin(theta) * rHoriz;
      const nz = Math.cos(theta) * rHoriz;
      const [bx, by, bz] = evalHead(nx, ny, nz, radius);

      const rootBlend = THREE.MathUtils.smoothstep(v, 0.0, 0.18);
      const thick = THREE.MathUtils.lerp(-0.0025, thickness, rootBlend);
      const len = Math.hypot(bx, by, bz) || 1;
      positions.push(bx + (bx / len) * thick, by + (by / len) * thick, bz + (bz / len) * thick);
      uvs.push(u * 2, v);

      if (crownVertexShade) {
        const shade = THREE.MathUtils.lerp(0.62, 1.0, Math.pow(v, 0.62));
        const partLine = Math.exp(-Math.pow((wrapped - partOffset) / 0.16, 2)) * (1 - v) * 0.35;
        const sheen = Math.exp(-Math.pow((v - 0.68) / 0.2, 2)) * (nz > 0 ? 0.14 : 0.06);
        const sVal = THREE.MathUtils.clamp(shade - partLine + sheen, 0.45, 1.05);
        colors.push(0.11 * sVal, 0.075 * sVal, 0.06 * sVal);
      }
    }
  }

  for (let r = 0; r < vSegs; r++) {
    for (let c = 0; c < uSegs; c++) {
      const a = r * (uSegs + 1) + c;
      const b = a + 1;
      const cIdx = a + uSegs + 1;
      const d = cIdx + 1;
      indices.push(a, b, d, a, d, cIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (crownVertexShade) {
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface HairLockSample {
  theta: number;
  v: number;
  lift: number;
  fwd?: number;
  down?: number;
  w: number;
  h: number;
}

export function createSculptedHairLockGeometry(
  evalHead: HeadEvalFn,
  samples: HairLockSample[],
  radius = 0.36,
  frontLineNy = 0.45,
  backLineNy = -0.34,
  overEarLift = 0.48,
): THREE.BufferGeometry {
  const curvePts: THREE.Vector3[] = [];
  const halfWidths: number[] = [];
  const halfHeights: number[] = [];

  for (const s of samples) {
    const wrapped = Math.atan2(Math.sin(s.theta), Math.cos(s.theta));
    const a = Math.abs(wrapped);
    const frontMask = 1 - THREE.MathUtils.smoothstep(a, 0.55, 1.85);
    let nyBot = THREE.MathUtils.lerp(backLineNy, frontLineNy, frontMask);
    nyBot -= Math.exp(-Math.pow((a - 1.24) / 0.14, 2)) * 0.22;
    nyBot += Math.exp(-Math.pow((a - 1.66) / 0.24, 2)) * overEarLift;
    nyBot = THREE.MathUtils.clamp(nyBot, -0.58, 0.68);

    const ny = THREE.MathUtils.lerp(nyBot, 1.0, s.v);
    const rHoriz = Math.sqrt(Math.max(0, 1 - ny * ny));
    const nx = Math.sin(s.theta) * rHoriz;
    const nz = Math.cos(s.theta) * rHoriz;
    const [bx, by, bz] = evalHead(nx, ny, nz, radius);
    const len = Math.hypot(bx, by, bz) || 1;
    curvePts.push(
      new THREE.Vector3(
        bx + (bx / len) * s.lift,
        by + (by / len) * s.lift - (s.down ?? 0),
        bz + (bz / len) * s.lift + (s.fwd ?? 0),
      ),
    );
    halfWidths.push(s.w);
    halfHeights.push(s.h);
  }

  const curve = new THREE.CatmullRomCurve3(curvePts);
  const segs = 24;
  const ringSegs = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const frames = curve.computeFrenetFrames(segs, false);

  const interp = (arr: number[], t: number) => {
    const f = t * (arr.length - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(arr.length - 1, i0 + 1);
    return THREE.MathUtils.lerp(arr[i0], arr[i1], f - i0);
  };

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const radialOut = pt.clone().normalize();
    const T = frames.tangents[i];
    const sideDir = new THREE.Vector3().crossVectors(T, radialOut);
    if (sideDir.lengthSq() < 1e-6) sideDir.set(1, 0, 0);
    else sideDir.normalize();
    const outDir = new THREE.Vector3().crossVectors(sideDir, T).normalize();

    const endTaper = Math.sin(Math.PI * THREE.MathUtils.clamp(t, 0.04, 0.96));
    const hw = interp(halfWidths, t) * (0.28 + 0.72 * Math.pow(endTaper, 0.55));
    const hh = interp(halfHeights, t) * (0.28 + 0.72 * Math.pow(endTaper, 0.55));

    for (let j = 0; j <= ringSegs; j++) {
      const ang = (j / ringSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const px = pt.x + sideDir.x * ca * hw + outDir.x * sa * hh;
      const py = pt.y + sideDir.y * ca * hw + outDir.y * sa * hh;
      const pz = pt.z + sideDir.z * ca * hw + outDir.z * sa * hh;
      positions.push(px, py, pz);
      uvs.push(t, j / ringSegs);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * (ringSegs + 1) + j;
      const b = a + 1;
      const c = a + ringSegs + 1;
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

export function createCurvedLipGeometry(isTop: boolean): THREE.BufferGeometry {
  const segs = 28;
  const radialSegs = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = u - 0.5;
    const taper = Math.pow(Math.max(0.06, Math.sin(u * Math.PI)), 0.75);
    const ry = (isTop ? 0.011 : 0.014) * taper;
    const rz = (isTop ? 0.015 : 0.018) * taper;
    const cy = isTop
      ? -Math.pow(Math.abs(x) * 2, 2) * 0.007 - Math.exp(-Math.pow(x / 0.14, 2)) * 0.003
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

export function buildSculptedFace(opts: {
  headGroup: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  matSkin: THREE.Material;
  matNose: THREE.Material;
  matIris: THREE.Material;
  matBrow: THREE.Material;
  matLip: THREE.Material;
  matBlush: THREE.MeshBasicMaterial;
  matLash: THREE.Material;
  sharedFaceMats: SharedFaceMats;
  eyeScaleY?: number;
  browThickness?: number;
  noseScale?: [number, number, number];
  faceScale?: [number, number, number];
  facePos?: [number, number, number];
}) {
  const {
    headGroup,
    trackGeo,
    trackMat,
    matSkin,
    matNose,
    matIris,
    matBrow,
    matLip,
    matBlush,
    matLash,
    sharedFaceMats,
    eyeScaleY = 0.56,
    browThickness = 0.017,
    noseScale = [0.96, 1.04, 1.38],
    faceScale = [0.64, 0.72, 0.64],
    facePos = [0, 0.02, -0.012],
  } = opts;

  const faceAnchor = new THREE.Group();
  faceAnchor.name = 'FaceAnchor';
  faceAnchor.position.set(...facePos);
  faceAnchor.scale.set(...faceScale);
  headGroup.add(faceAnchor);

  const faceGroup = new THREE.Group();
  faceGroup.name = 'Face';
  faceAnchor.add(faceGroup);

  const matEyeGloss = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8f5ef,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    }),
  );
  const matPupilGloss = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c0f14,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );

  const eyeWhiteGeo = trackGeo(new THREE.SphereGeometry(0.082, 24, 18));
  eyeWhiteGeo.scale(1.12, eyeScaleY, 0.46);
  const irisGeo = trackGeo(new THREE.SphereGeometry(0.041, 22, 16));
  irisGeo.scale(0.95, 0.96, 0.34);
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.023, 18, 14));
  pupilGeo.scale(0.95, 0.96, 0.34);
  const catchGeo = trackGeo(new THREE.SphereGeometry(0.0095, 10, 10));
  catchGeo.scale(1.0, 1.0, 0.45);
  const catchSmallGeo = trackGeo(new THREE.SphereGeometry(0.0048, 8, 8));
  catchSmallGeo.scale(1.0, 1.0, 0.45);
  const lidGeo = trackGeo(new THREE.SphereGeometry(0.086, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52));
  lidGeo.scale(1.12, 1.12, 0.5);

  const buildEye = (side: 1 | -1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = side === 1 ? 'LeftEye' : 'RightEye';
    eyeGroup.position.set(side * 0.168, 0.475, 0.478);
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
    catchlight.position.set(-0.012, 0.013, 0.018);
    pupilGroup.add(catchlight);
    const catchSmall = new THREE.Mesh(catchSmallGeo, sharedFaceMats.catchlight);
    catchSmall.position.set(0.011, -0.01, 0.017);
    pupilGroup.add(catchSmall);

    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.088, 0.006, 0.01),
      new THREE.Vector3(-side * 0.032, 0.04, 0.018),
      new THREE.Vector3(side * 0.032, 0.04, 0.018),
      new THREE.Vector3(side * 0.09, 0.008, 0.008),
    ]);
    const lash = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(lashCurve, 20, 0.0078, 8, false)), matLash);
    eyeGroup.add(lash);

    const upperLidPivot = new THREE.Group();
    upperLidPivot.position.set(0, 0.047, -0.008);
    eyeGroup.add(upperLidPivot);
    const upperLid = new THREE.Mesh(lidGeo, matSkin);
    upperLid.rotation.x = Math.PI;
    upperLidPivot.add(upperLid);
    upperLidPivot.scale.y = 0.05;

    const lowerLidPivot = new THREE.Group();
    lowerLidPivot.position.set(0, -0.047, -0.008);
    eyeGroup.add(lowerLidPivot);
    lowerLidPivot.add(new THREE.Mesh(lidGeo, matSkin));
    lowerLidPivot.scale.y = 0.001;

    const browGroup = new THREE.Group();
    browGroup.name = side === 1 ? 'LeftBrow' : 'RightBrow';
    browGroup.position.set(side * 0.215, 0.64, 0.476);
    faceGroup.add(browGroup);
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.115, -0.004, 0.022),
      new THREE.Vector3(-side * 0.022, 0.014, 0.008),
      new THREE.Vector3(side * 0.062, 0.016, -0.026),
      new THREE.Vector3(side * 0.132, -0.006, -0.086),
    ]);
    const browMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(browCurve, 20, browThickness, 10, false)), matBrow);
    browMesh.position.set(-side * 0.044, -0.072, 0.052);
    browGroup.add(browMesh);

    return { eyeGroup, pupilGroup, upperLidPivot, lowerLidPivot, browGroup };
  };

  const leftEye = buildEye(1);
  const rightEye = buildEye(-1);

  const nosePts = [
    new THREE.Vector2(0.01, -0.062),
    new THREE.Vector2(0.039, -0.05),
    new THREE.Vector2(0.034, -0.016),
    new THREE.Vector2(0.022, 0.045),
    new THREE.Vector2(0.018, 0.105),
    new THREE.Vector2(0.008, 0.125),
  ];
  const noseGeo = trackGeo(new THREE.LatheGeometry(nosePts, 24));
  noseGeo.scale(0.88, 1.06, 1.12);
  noseGeo.rotateX(-0.18);
  noseGeo.computeVertexNormals();
  const nose = new THREE.Mesh(noseGeo, matNose);
  nose.scale.set(...noseScale);
  nose.position.set(0, 0.408, 0.526);
  nose.castShadow = true;
  faceGroup.add(nose);

  const blushGeo = trackGeo(new THREE.SphereGeometry(0.044, 14, 10));
  blushGeo.scale(1.12, 0.45, 0.14);
  const blushL = new THREE.Mesh(blushGeo, matBlush);
  blushL.position.set(0.245, 0.345, 0.44);
  blushL.rotation.y = 0.38;
  faceGroup.add(blushL);
  const blushR = new THREE.Mesh(blushGeo, matBlush);
  blushR.position.set(-0.245, 0.345, 0.44);
  blushR.rotation.y = -0.38;
  faceGroup.add(blushR);

  const mouthGroup = new THREE.Group();
  mouthGroup.name = 'Mouth';
  mouthGroup.position.set(0, 0.23, 0.486);
  faceGroup.add(mouthGroup);

  const cavityGeo = trackGeo(new THREE.CylinderGeometry(0.49, 0.49, 0.055, 24));
  cavityGeo.rotateX(Math.PI / 2);
  const mouthCavity = new THREE.Mesh(cavityGeo, sharedFaceMats.mouthDark);
  mouthCavity.position.z = -0.018;
  mouthCavity.scale.set(0.21, 0.032, 1);
  mouthGroup.add(mouthCavity);

  const teethGeo = trackGeo(new THREE.CapsuleGeometry(0.32, 0.34, 6, 12));
  teethGeo.rotateZ(Math.PI / 2);
  teethGeo.scale(1, 0.85, 0.025);
  const upperTeeth = new THREE.Mesh(teethGeo, sharedFaceMats.teeth);
  upperTeeth.position.z = 0.014;
  mouthGroup.add(upperTeeth);

  const tongueGeo = trackGeo(new THREE.SphereGeometry(0.42, 14, 10));
  tongueGeo.scale(1, 0.82, 0.028);
  const tongueMesh = new THREE.Mesh(tongueGeo, sharedFaceMats.tongue);
  tongueMesh.position.z = 0.012;
  mouthGroup.add(tongueMesh);

  const lipTop = new THREE.Mesh(trackGeo(createCurvedLipGeometry(true)), matLip);
  lipTop.position.set(0, 0.018, 0.004);
  mouthGroup.add(lipTop);

  const lipBottom = new THREE.Mesh(trackGeo(createCurvedLipGeometry(false)), matLip);
  lipBottom.position.set(0, -0.018, 0.004);
  mouthGroup.add(lipBottom);

  const cornerGeo = trackGeo(new THREE.SphereGeometry(0.011, 10, 10));
  cornerGeo.scale(1.0, 0.72, 1.1);
  const mouthCornerLeft = new THREE.Group();
  mouthGroup.add(mouthCornerLeft);
  const cL = new THREE.Mesh(cornerGeo, matLip);
  cL.position.z = 0.002;
  mouthCornerLeft.add(cL);

  const mouthCornerRight = new THREE.Group();
  mouthGroup.add(mouthCornerRight);
  const cR = new THREE.Mesh(cornerGeo, matLip);
  cR.position.z = 0.002;
  mouthCornerRight.add(cR);

  return {
    faceGroup,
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
  };
}

export function buildSculptedHand(opts: {
  parent: THREE.Object3D;
  side: 1 | -1;
  posY: number;
  scale?: number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  matSkin: THREE.Material;
  matSkinDark: THREE.Material;
}) {
  const { parent, side, posY, scale = 1, trackGeo, matSkin, matSkinDark } = opts;

  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.042, 0.0);
  palmShape.quadraticCurveTo(-0.052, -0.055, -0.05, -0.102);
  palmShape.quadraticCurveTo(-0.042, -0.116, 0.0, -0.116);
  palmShape.quadraticCurveTo(0.046, -0.114, 0.05, -0.094);
  palmShape.quadraticCurveTo(0.052, -0.045, 0.042, 0.0);
  palmShape.closePath();

  const palmGeo = trackGeo(
    new THREE.ExtrudeGeometry(palmShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
    }),
  );
  palmGeo.translate(0, 0, -0.016);
  palmGeo.rotateY(Math.PI / 2);

  const handGroup = new THREE.Group();
  handGroup.position.set(-side * 0.004 * scale, posY, 0.008 * scale);
  handGroup.rotation.y = side * -0.26;
  handGroup.scale.setScalar(scale);
  parent.add(handGroup);

  const palm = new THREE.Mesh(palmGeo, matSkin);
  palm.castShadow = true;
  handGroup.add(palm);

  const fingers = [
    { r: 0.0125, len: 0.064, z: 0.036, y: -0.146, curl: 0.14 },
    { r: 0.013, len: 0.074, z: 0.012, y: -0.154, curl: 0.18 },
    { r: 0.0122, len: 0.068, z: -0.013, y: -0.148, curl: 0.22 },
    { r: 0.0108, len: 0.052, z: -0.036, y: -0.134, curl: 0.25 },
  ];
  for (const f of fingers) {
    const fMesh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(f.r, f.len, 6, 10)), matSkin);
    fMesh.position.set(-side * 0.01, f.y, f.z);
    fMesh.rotation.z = side * -f.curl;
    fMesh.castShadow = true;
    handGroup.add(fMesh);
  }

  const thumb = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0165, 0.058, 8, 12)), matSkinDark);
  thumb.position.set(-side * 0.016, -0.072, 0.064);
  thumb.rotation.set(0.55, 0, side * -0.18);
  thumb.castShadow = true;
  handGroup.add(thumb);
}

export function createSneakerSoleShape(halfW = 0.095, heelZ = -0.16, toeZ = 0.27): THREE.Shape {
  const s = new THREE.Shape();
  const midZ = (heelZ + toeZ) * 0.5;
  s.moveTo(-halfW, heelZ * -0.68);
  s.quadraticCurveTo(-halfW * 1.08, -midZ, -halfW * 1.15, -toeZ * 0.42);
  s.quadraticCurveTo(-halfW * 1.12, -toeZ * 0.95, 0, -toeZ);
  s.quadraticCurveTo(halfW * 1.12, -toeZ * 0.95, halfW * 1.15, -toeZ * 0.42);
  s.quadraticCurveTo(halfW * 1.08, -midZ, halfW, heelZ * -0.68);
  s.quadraticCurveTo(halfW * 0.92, -heelZ, 0, -heelZ);
  s.quadraticCurveTo(-halfW * 0.92, -heelZ, -halfW, heelZ * -0.68);
  return s;
}

export function buildSmoothGlasses(opts: {
  faceGroup: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  matFrame: THREE.Material;
  matBridge?: THREE.Material;
  frameZ?: number;
}) {
  const { faceGroup, trackGeo, matFrame, matBridge = matFrame, frameZ = 0.545 } = opts;
  const gGroup = new THREE.Group();
  gGroup.name = 'Glasses';
  gGroup.userData.optionalAsset = 'glasses';
  faceGroup.add(gGroup);

  const rimGeo = trackGeo(new THREE.TorusGeometry(0.115, 0.012, 10, 28));
  rimGeo.scale(1.12, 0.92, 0.72);

  ([1, -1] as const).forEach((side) => {
    const cx = side * 0.172;
    const cy = 0.475;
    const rim = new THREE.Mesh(rimGeo, matFrame);
    rim.position.set(cx, cy, frameZ);
    gGroup.add(rim);

    // Temple bar back toward ear
    const templeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx + side * 0.125, cy + 0.018, frameZ),
      new THREE.Vector3(side * 0.42, cy + 0.018, frameZ - 0.12),
      new THREE.Vector3(side * 0.46, cy - 0.02, 0.05),
    ]);
    const temple = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(templeCurve, 14, 0.009, 8, false)), matFrame);
    gGroup.add(temple);
  });

  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.05, 0.488, frameZ),
    new THREE.Vector3(0, 0.502, frameZ + 0.006),
    new THREE.Vector3(0.05, 0.488, frameZ),
  ]);
  const bridge = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(bridgeCurve, 12, 0.01, 8, false)), matBridge);
  gGroup.add(bridge);
}

export function buildSmoothEars(opts: {
  headGroup: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  matSkin: THREE.Material;
  matSkinDark: THREE.Material;
  xPos?: number;
  yPos?: number;
  earRingMat?: THREE.Material;
}) {
  const { headGroup, trackGeo, matSkin, matSkinDark, xPos = 0.275, yPos = 0.362, earRingMat } = opts;
  const earGeo = trackGeo(new THREE.SphereGeometry(0.076, 16, 14));
  earGeo.scale(0.54, 1.12, 0.78);
  const earInnerGeo = trackGeo(new THREE.SphereGeometry(0.042, 12, 10));
  earInnerGeo.scale(0.42, 0.9, 0.62);
  const pearlGeo = earRingMat ? trackGeo(new THREE.SphereGeometry(0.022, 14, 12)) : null;

  ([1, -1] as const).forEach((side) => {
    const ear = new THREE.Mesh(earGeo, matSkin);
    ear.position.set(side * xPos, yPos, -0.025);
    ear.rotation.z = side * -0.08;
    ear.castShadow = true;
    headGroup.add(ear);

    const inner = new THREE.Mesh(earInnerGeo, matSkinDark);
    inner.position.set(side * (xPos + 0.016), yPos, -0.015);
    headGroup.add(inner);

    if (pearlGeo && earRingMat) {
      const pearl = new THREE.Mesh(pearlGeo, earRingMat);
      pearl.position.set(side * (xPos + 0.005), yPos - 0.078, -0.01);
      headGroup.add(pearl);
    }
  });
}
