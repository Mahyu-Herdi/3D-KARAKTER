import * as THREE from 'three';
import type { ProceduralSurfaceMapSet } from '../../rendering/proceduralMaps';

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
  garmentOpts?: TorsoGarmentOptions,
): [number, number, number] {
  const { rx, rz, p, zOff } = sampleTorsoLoftRing(levels, y);
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const absCa = Math.abs(ca);
  let x = Math.sign(ca) * Math.pow(absCa, 2 / p) * rx;
  let z = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rz;

  if (garmentOpts && garmentOpts.kind !== 'bare') {
    const kind = garmentOpts.kind ?? 'tee';
    const foldAmp =
      garmentOpts.foldAmp ??
      (kind === 'shroud' ? 0.011 : kind === 'gown' ? 0.008 : kind === 'bodice' ? 0.0042 : 0.0048);
    const armholeInset =
      garmentOpts.armholeInset ??
      (kind === 'shroud' ? 0 : kind === 'singlet' ? 0.016 : 0.011);
    const y0 = levels[0][0];
    const yTop = levels[levels.length - 1][0];
    const v = THREE.MathUtils.clamp((y - y0) / Math.max(0.01, yTop - y0), 0, 1);

    if (armholeInset > 0 && v > 0.56 && v < 0.92) {
      const armV = Math.sin(((v - 0.56) / 0.36) * Math.PI);
      const sideMask = Math.pow(absCa, 2.3);
      x *= 1 - (armholeInset / Math.max(0.12, rx)) * armV * sideMask;
    }

    const chestProtect =
      absCa < 0.68 && Math.abs(sa) > 0.42 && v > 0.24 && v < 0.78 ? 0.22 : 1.0;
    const sideWeight = 0.35 + 0.65 * Math.pow(absCa, 1.3);
    const waistCrease =
      Math.sin(v * 20 + absCa * 5.2) *
      Math.sin(THREE.MathUtils.clamp(v, 0.05, 0.92) * Math.PI) *
      foldAmp *
      sideWeight *
      chestProtect;
    const vertDrape =
      kind === 'shroud' || kind === 'gown'
        ? Math.sin(angle * 9 + v * 4.5) * foldAmp * (1.15 - v * 0.65)
        : Math.sin(angle * 6 - v * 6.0) * foldAmp * 0.48 * (1 - v * 0.5) * chestProtect;

    const rawDelta = waistCrease + vertDrape;
    const delta = chestProtect < 0.5 ? Math.min(0.0012, rawDelta) : rawDelta;
    const flare = v < 0.05 && garmentOpts.hemFlare ? garmentOpts.hemFlare * (1 - v / 0.05) : 0;

    const rHoriz = Math.hypot(x, z) || 1;
    x += (x / rHoriz) * (delta + flare);
    z += (z / rHoriz) * (delta + flare);
  }

  const rHoriz = Math.hypot(x, z) || 1;
  x += (x / rHoriz) * inflate;
  z += (z / rHoriz) * inflate;

  return [x, y, z + zOff];
}

export interface TorsoGarmentOptions {
  kind?: 'tee' | 'shirt' | 'bodice' | 'singlet' | 'shroud' | 'gown' | 'bare';
  foldAmp?: number;
  collarDip?: number;
  armholeInset?: number;
  hemLip?: boolean;
  hemFlare?: number;
}

export function createTorsoLoftGeometry(
  levels: readonly TorsoLevel[],
  segs = 40,
  garmentOpts?: TorsoGarmentOptions,
): THREE.BufferGeometry {
  const kind = garmentOpts?.kind ?? 'tee';
  const isBare = kind === 'bare';
  const foldAmp = isBare
    ? 0
    : (garmentOpts?.foldAmp ??
      (kind === 'shroud' ? 0.011 : kind === 'gown' ? 0.008 : kind === 'bodice' ? 0.0042 : 0.0048));
  const collarDip = isBare
    ? 0
    : (garmentOpts?.collarDip ??
      (kind === 'singlet' ? 0.024 : kind === 'shroud' ? 0 : kind === 'gown' ? 0.016 : 0.014));
  const armholeInset = isBare
    ? 0
    : (garmentOpts?.armholeInset ?? (kind === 'shroud' ? 0 : kind === 'singlet' ? 0.016 : 0.011));
  const hemLip = !isBare && (garmentOpts?.hemLip ?? false);
  const hemFlare = isBare ? 0 : (garmentOpts?.hemFlare ?? (hemLip ? 0.011 : 0.003));

  const rows = levels.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushRing = (
    yBase: number,
    rxBase: number,
    rzBase: number,
    p: number,
    zOff: number,
    v: number,
    ringIdx: number,
    radialScale = 1,
    yShift = 0,
  ) => {
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const absCa = Math.abs(ca);

      let x = Math.sign(ca) * Math.pow(absCa, 2 / p) * rxBase * radialScale;
      let z = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rzBase * radialScale;
      let y = yBase + yShift;

      if (!isBare) {
        // Natural front clavicle & subtle back neck dip on top neckline rings
        if (collarDip > 0 && ringIdx >= rows - 2) {
          const w = ringIdx === rows - 1 ? 1.0 : 0.42;
          const frontNeck = Math.pow(Math.max(0, sa), 1.45);
          const backNeck = Math.pow(Math.max(0, -sa), 1.7) * 0.24;
          y -= collarDip * w * (frontNeck + backNeck);
        }

        // Subtle armhole seam hollow so sleeves tuck smoothly into the torso
        if (armholeInset > 0 && v > 0.56 && v < 0.92) {
          const armV = Math.sin(((v - 0.56) / 0.36) * Math.PI);
          const sideMask = Math.pow(absCa, 2.3);
          x *= 1 - (armholeInset / Math.max(0.12, rxBase)) * armV * sideMask;
        }

        // Soft garment drape & tension creases (biased inward on mid-chest/back so prints stay clear)
        const chestProtect =
          absCa < 0.68 && Math.abs(sa) > 0.42 && v > 0.24 && v < 0.78 ? 0.22 : 1.0;
        const sideWeight = 0.35 + 0.65 * Math.pow(absCa, 1.3);
        const waistCrease =
          Math.sin(v * 20 + absCa * 5.2) *
          Math.sin(THREE.MathUtils.clamp(v, 0.05, 0.92) * Math.PI) *
          foldAmp *
          sideWeight *
          chestProtect;
        const vertDrape =
          kind === 'shroud' || kind === 'gown'
            ? Math.sin(a * 9 + v * 4.5) * foldAmp * (1.15 - v * 0.65)
            : Math.sin(a * 6 - v * 6.0) * foldAmp * 0.48 * (1 - v * 0.5) * chestProtect;

        // Keep mid-chest/back creases strictly non-protruding so conformal logos never z-fight
        const rawDelta = waistCrease + vertDrape;
        const delta = chestProtect < 0.5 ? Math.min(0.0012, rawDelta) : rawDelta;
        const flare = ringIdx === 0 && hemFlare > 0 ? hemFlare : 0;

        const rHoriz = Math.hypot(x, z) || 1;
        x += (x / rHoriz) * (delta + flare);
        z += (z / rHoriz) * (delta + flare);
      }

      positions.push(x, y, z + zOff);
      uvs.push(u, v);
    }
  };

  let ringCount = 0;
  if (hemLip) {
    // Folded underside return lip at bottom hem (real cloth thickness instead of fat torus ring)
    const [y0, rx0, rz0, p0, zOff0] = levels[0];
    pushRing(y0, rx0, rz0, p0, zOff0, 0, 0, 0.87, 0.014);
    ringCount++;
    pushRing(y0, rx0, rz0, p0, zOff0, 0, 0, 0.985, -0.003);
    ringCount++;
  }

  for (let r = 0; r < rows; r++) {
    const [y, rx, rz, p, zOff] = levels[r];
    const v = r / (rows - 1);
    pushRing(y, rx, rz, p, zOff, v, r);
    ringCount++;
  }

  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = a + segs + 1;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const botCenter = positions.length / 3;
  const botY = hemLip ? levels[0][0] + 0.014 : levels[0][0];
  positions.push(0, botY, levels[0][4]);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) {
    indices.push(botCenter, s, s + 1);
  }

  const topStart = (ringCount - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(0, levels[rows - 1][0] - collarDip * 0.45, levels[rows - 1][4]);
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
  inflate = 0.0048,
  segs = 36,
  garmentOpts?: TorsoGarmentOptions,
): THREE.BufferGeometry {
  const rows = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const gOpts = garmentOpts ?? { kind: 'tee' };

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const [px, py, pz] = evalTorsoLoftPoint(levels, y, a, inflate, gOpts);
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
  centerX = 0,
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
      const localX = (u - 0.5) * halfW * 2;
      const worldX = centerX + localX * (isFront ? 1 : -1);
      const clampedRatio = THREE.MathUtils.clamp(worldX / rx, -0.96, 0.96);
      const baseZ = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(clampedRatio), p)), 1 / p) * rz;
      const surfZ = isFront ? zOff + baseZ : -(zOff - baseZ);
      const nx = Math.sign(worldX) * Math.pow(Math.abs(clampedRatio), p - 1) * 0.45;
      const nz = 1.0;
      const nLen = Math.hypot(nx, nz) || 1;
      const finalX = (centerX === 0 ? worldX : localX * (isFront ? 1 : -1)) + (nx / nLen) * offsetOut;
      const finalZ = surfZ + (nz / nLen) * offsetOut;
      positions.push(finalX, localY, finalZ);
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

export interface TailoredSleeveOptions {
  cuffFold?: boolean;
  creaseAmp?: number;
  jagged?: boolean;
  seed?: number;
}

export function createDomeSleeveGeometry(
  length: number,
  openRx: number,
  openRz: number,
  shoulderRx: number,
  shoulderRz: number,
  domeHeight: number,
  segs = 28,
  opts?: TailoredSleeveOptions,
): THREE.BufferGeometry {
  const cuffFold = opts?.cuffFold ?? true;
  const creaseAmp = opts?.creaseAmp ?? 0.0036;
  const jagged = opts?.jagged ?? false;
  const seed = opts?.seed ?? 1.3;

  // Soft relaxed shoulder cap (prevents puffed football-pad shoulders)
  const effDome = Math.min(domeHeight, Math.max(shoulderRx, shoulderRz) * 0.42);

  const rings: Array<{ y: number; rx: number; rz: number; tBody: number; isCuffFold?: boolean }> = [];

  if (cuffFold) {
    const innerDepth = Math.min(0.024, length * 0.24);
    rings.push({ y: -length + innerDepth, rx: openRx * 0.72, rz: openRz * 0.72, tBody: 0, isCuffFold: true });
    rings.push({ y: -length - 0.0025, rx: openRx * 0.96, rz: openRz * 0.96, tBody: 0, isCuffFold: true });
    rings.push({ y: -length - 0.001, rx: openRx + 0.0025, rz: openRz + 0.0025, tBody: 0 });
  }

  const bodySteps = 10;
  for (let i = 0; i <= bodySteps; i++) {
    const t = i / bodySteps;
    // Smooth relaxed gravity drape: hangs softly from rounded shoulder into gentle open cuff
    const ease = t * t * (3 - 2 * t);
    const drapeBelly = Math.sin(t * Math.PI) * Math.min(0.0075, openRx * 0.05);
    const cuffRelax = Math.exp(-t * 4.6) * 0.0042;
    rings.push({
      y: THREE.MathUtils.lerp(-length, 0, t),
      rx: THREE.MathUtils.lerp(openRx, shoulderRx, ease) + drapeBelly + cuffRelax,
      rz: THREE.MathUtils.lerp(openRz, shoulderRz, ease) + drapeBelly + cuffRelax,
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
      rx: Math.max(0.007, radScale * shoulderRx),
      rz: Math.max(0.007, radScale * shoulderRz),
      tBody: 1,
    });
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rings.length; r++) {
    const { y, rx, rz, tBody, isCuffFold } = rings[r];
    const v = r / (rings.length - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);

      let fold = 0;
      let yWarp = 0;
      if (!isCuffFold && tBody < 0.98) {
        const foldMask = Math.sin(Math.max(0.06, tBody) * Math.PI) * (0.45 + 0.55 * (1 - tBody));
        fold =
          (Math.sin(ang * 3 + seed) * 0.65 +
            Math.cos(ang * 5 - tBody * 1.6) * 0.35) *
          creaseAmp *
          foldMask;
      }
      if (jagged && tBody < 0.25) {
        const jagMask = 1 - tBody / 0.25;
        yWarp =
          (Math.sin(ang * 5 + seed) * 0.014 + Math.cos(ang * 9 - seed * 1.7) * 0.009) * jagMask;
        fold += Math.sin(ang * 6 + seed) * 0.004 * jagMask;
      }

      positions.push(ca * (rx + fold), y + yWarp, sa * (rz + fold));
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
  positions.push(0, effDome, 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) indices.push(topCenter, lastRow + s + 1, lastRow + s);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface SphericalSleeveOptions {
  side: 1 | -1;
  length: number;
  shoulderR: number;
  midRx: number;
  midRz: number;
  endRx: number;
  endRz: number;
  armAxisOffset?: number;
  cuffFold?: boolean;
  bottomDomeR?: number;
  foldAmp?: number;
  underarmTrim?: number;
  hemTilt?: number;
  jagged?: boolean;
  segs?: number;
  seed?: number;
}

/**
 * Natural centered spherical-socket sleeve matching Bayu's anatomy:
 * - Equator centered at y = 0 (shoulderGroup origin) with true spherical dome up to +0.96*R
 *   so raising/waving the arm never opens a shoulder notch.
 * - Smoothly shifts sleeve centerline to armAxisOffset so sleeve, upperArm, elbowGroup,
 *   and forearm share one unbroken kinematic axis (rotation.z = 0).
 * - Supports either open turned cuff (short/3Q sleeves) or bottom spherical elbow dome (long sleeves).
 */
export function createSphericalSleeveGeometry(opts: SphericalSleeveOptions): THREE.BufferGeometry {
  const {
    side,
    length,
    shoulderR,
    midRx,
    midRz,
    endRx,
    endRz,
    armAxisOffset = 0,
    cuffFold = !opts.bottomDomeR,
    bottomDomeR = 0,
    foldAmp = 0.0018,
    underarmTrim = 0.045,
    hemTilt = cuffFold ? 0.01 : 0,
    jagged = false,
    segs = 36,
    seed = 1.1,
  } = opts;

  const profile: Array<{
    y: number;
    rx: number;
    rz: number;
    xShift: number;
    foldAmp: number;
    hemOut?: number;
    isCap?: boolean;
    tBody: number;
  }> = [];

  if (bottomDomeR > 0) {
    // Centered bottom sphere cap around elbowGroup (y = -length)
    profile.push(
      { y: -length - bottomDomeR * 0.95, rx: bottomDomeR * 0.25, rz: bottomDomeR * 0.25, xShift: armAxisOffset, foldAmp: 0, isCap: true, tBody: 0 },
      { y: -length - bottomDomeR * 0.82, rx: bottomDomeR * 0.57, rz: bottomDomeR * 0.57, xShift: armAxisOffset, foldAmp: 0, isCap: true, tBody: 0 },
      { y: -length - bottomDomeR * 0.56, rx: bottomDomeR * 0.83, rz: bottomDomeR * 0.83, xShift: armAxisOffset, foldAmp: 0, isCap: true, tBody: 0 },
      { y: -length - bottomDomeR * 0.27, rx: bottomDomeR * 0.96, rz: bottomDomeR * 0.96, xShift: armAxisOffset, foldAmp: 0, isCap: true, tBody: 0 },
      { y: -length, rx: bottomDomeR, rz: bottomDomeR, xShift: armAxisOffset, foldAmp: foldAmp * 0.3, tBody: 0.02 },
    );
  } else if (cuffFold) {
    const innerDepth = Math.min(0.027, length * 0.14);
    profile.push(
      { y: -length + innerDepth, rx: endRx * 0.85, rz: endRz * 0.85, xShift: armAxisOffset, foldAmp: 0, isCap: true, tBody: 0 },
      { y: -length - 0.0025, rx: endRx * 0.97, rz: endRz * 0.97, xShift: armAxisOffset, foldAmp: foldAmp * 0.8, tBody: 0 },
      { y: -length + 0.001, rx: endRx + 0.0015, rz: endRz + 0.0015, xShift: armAxisOffset, foldAmp, hemOut: 0.001, tBody: 0.02 },
    );
  }

  // Body rings from lower end up to shoulder equator (y = 0)
  const steps = 6;
  const effEndRx = bottomDomeR > 0 ? Math.max(endRx, bottomDomeR) : endRx;
  const effEndRz = bottomDomeR > 0 ? Math.max(endRz, bottomDomeR) : endRz;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps; // 0 at bottom, 1 at shoulder equator y = 0
    const y = THREE.MathUtils.lerp(-length, 0, t);
    // Smooth two-segment interpolation: end -> mid (at t=0.45) -> shoulder
    let rx: number;
    let rz: number;
    if (t < 0.48) {
      const k = t / 0.48;
      const e = k * k * (3 - 2 * k);
      rx = THREE.MathUtils.lerp(effEndRx, midRx, e);
      rz = THREE.MathUtils.lerp(effEndRz, midRz, e);
    } else {
      const k = (t - 0.48) / 0.52;
      const e = k * k * (3 - 2 * k);
      rx = THREE.MathUtils.lerp(midRx, shoulderR, e);
      rz = THREE.MathUtils.lerp(midRz, shoulderR, e);
    }
    const shiftEase = 1 - Math.pow(t, 1.55);
    const localFold = t > 0.92 ? 0 : foldAmp * Math.sin(t * Math.PI * 0.92);
    profile.push({
      y,
      rx,
      rz,
      xShift: armAxisOffset * shiftEase,
      foldAmp: localFold,
      tBody: t,
    });
  }

  // True centered spherical shoulder cap above y = 0
  profile.push(
    { y: shoulderR * 0.27, rx: shoulderR * 0.963, rz: shoulderR * 0.963, xShift: 0, foldAmp: 0, isCap: true, tBody: 1 },
    { y: shoulderR * 0.56, rx: shoulderR * 0.827, rz: shoulderR * 0.827, xShift: 0, foldAmp: 0, isCap: true, tBody: 1 },
    { y: shoulderR * 0.82, rx: shoulderR * 0.573, rz: shoulderR * 0.573, xShift: 0, foldAmp: 0, isCap: true, tBody: 1 },
    { y: shoulderR * 0.96, rx: shoulderR * 0.264, rz: shoulderR * 0.264, xShift: 0, foldAmp: 0, isCap: true, tBody: 1 },
  );

  const rows = profile.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const { y, rx, rz, xShift, foldAmp: fAmp, hemOut = 0, isCap = false, tBody } = profile[r];
    const v = r / (rows - 1);
    const cuffTiltMask = hemTilt > 0 && !isCap ? THREE.MathUtils.clamp((-y - length * 0.45) / (length * 0.55), 0, 1) : 0;
    const underarmTrimWeight = !isCap ? THREE.MathUtils.clamp(-y / Math.max(0.12, length * 0.55), 0, 1) : 0;

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const isOuter = ca * side > 0;
      const trim = isOuter ? 1.0 : 1.0 - underarmTrim * underarmTrimWeight;
      const crease =
        fAmp > 0
          ? (Math.sin(a * 3 + side * 0.9 + seed) * 0.65 + Math.cos(a * 5 - 1.1) * 0.35) * fAmp
          : 0;
      let hemSlopeY = isOuter ? cuffTiltMask * Math.abs(ca) * hemTilt : 0;
      let jagCrease = 0;
      if (jagged && !isCap && tBody < 0.26) {
        const jagMask = 1 - tBody / 0.26;
        hemSlopeY += (Math.sin(a * 5 + seed) * 0.012 + Math.cos(a * 9 - seed * 1.7) * 0.008) * jagMask;
        jagCrease = Math.sin(a * 6 + seed) * 0.003 * jagMask;
      }
      const px = side * xShift + ca * (rx * trim + hemOut + crease + jagCrease);
      const pz = sa * (rz + hemOut + (crease + jagCrease) * 0.85);
      positions.push(px, y + hemSlopeY, pz);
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
  const first = profile[0];
  positions.push(side * first.xShift, first.y - (bottomDomeR > 0 ? bottomDomeR * 0.025 : 0), 0);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) indices.push(botCenter, s, s + 1);

  const topStart = (rows - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  const last = profile[rows - 1];
  positions.push(side * last.xShift, last.y + shoulderR * 0.036, 0);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) indices.push(topCenter, topStart + s + 1, topStart + s);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface TailoredCollarOptions {
  style: 'crew' | 'mandarin' | 'openShirt' | 'scoop' | 'vneck';
  rx: number;
  rz: number;
  dipFront?: number;
  height?: number;
  thickness?: number;
  zOff?: number;
  segs?: number;
  slitWidth?: number;
}

/**
 * Contoured woven collar / neckline trim (flat/folded cloth cross-section, zero donut torus rings).
 */
export function createTailoredCollarGeometry(opts: TailoredCollarOptions): THREE.BufferGeometry {
  const {
    style,
    rx,
    rz,
    dipFront = style === 'vneck' ? 0.055 : style === 'scoop' ? 0.024 : 0.016,
    height = style === 'mandarin' ? 0.042 : style === 'openShirt' ? 0.036 : 0.022,
    thickness = style === 'mandarin' ? 0.008 : 0.007,
    zOff = -0.006,
    segs = 44,
    slitWidth = style === 'mandarin' ? 0.16 : style === 'openShirt' ? 0.34 : 0,
  } = opts;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Cross-section profile points (dr, dy) around the collar ribbon
  // 5 points from inner-bottom -> outer-bottom -> outer-top -> rounded crest -> inner-top -> inner-bottom
  const buildSection = (ang: number): Array<[number, number]> => {
    const frontAng = Math.atan2(Math.cos(ang), Math.sin(ang)); // 0 at +Z front
    const absFront = Math.abs(frontAng);
    const frontMask = Math.max(0, Math.sin(ang));

    if (style === 'openShirt') {
      // Standing collar band at back/sides, folding outward into shirt collar points near front
      const flap = THREE.MathUtils.smoothstep(frontMask, 0.08, 0.85);
      const flareOut = flap * 0.028;
      const pointDrop = THREE.MathUtils.smoothstep(absFront, slitWidth, slitWidth + 0.55);
      const flapDrop = (1 - pointDrop * 0.45) * flap * 0.026;
      return [
        [-thickness * 0.35, 0],
        [thickness * 0.55, 0],
        [thickness * 0.75 + flareOut, height * 0.85 - flapDrop],
        [thickness * 0.25 + flareOut * 0.7, height - flapDrop * 0.8],
        [-thickness * 0.35, height * 0.75],
        [-thickness * 0.35, 0],
      ];
    }

    return [
      [-thickness * 0.35, 0],
      [thickness * 0.65, 0],
      [thickness * 0.72, height * 0.55],
      [thickness * 0.15, height],
      [-thickness * 0.35, height * 0.65],
      [-thickness * 0.35, 0],
    ];
  };

  // Start & end angles (skip front slit when mandarin/openShirt)
  const startA = Math.PI * 0.5 + slitWidth;
  const sweep = Math.PI * 2 - slitWidth * 2;
  const profLen = 6;

  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    const ang = startA + u * sweep;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const frontMask = Math.max(0, sa);
    const backMask = Math.max(0, -sa);

    const vFactor =
      style === 'vneck'
        ? Math.pow(frontMask, 2.2)
        : Math.pow(frontMask, 1.45);
    const yBase = -dipFront * vFactor - dipFront * 0.2 * Math.pow(backMask, 1.7);

    // Taper ends smoothly at front opening slit
    const edgeDist = Math.min(u, 1 - u);
    const endTaper = slitWidth > 0 ? THREE.MathUtils.smoothstep(edgeDist, 0, 0.08) * 0.85 + 0.15 : 1;
    const sec = buildSection(ang);

    for (let p = 0; p < profLen; p++) {
      const [dr, dy] = sec[p];
      const rX = rx + dr * endTaper;
      const rZ = rz + dr * endTaper;
      positions.push(ca * rX, yBase + dy * (0.4 + 0.6 * endTaper), sa * rZ + zOff);
      uvs.push(u, p / (profLen - 1));
    }
  }

  for (let s = 0; s < segs; s++) {
    for (let p = 0; p < profLen - 1; p++) {
      const a = s * profLen + p;
      const b = a + profLen;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  // Cap open ends when there is a front slit
  if (slitWidth > 0) {
    const capEnd = (baseIdx: number, reverse: boolean) => {
      let cx = 0;
      let cy = 0;
      let cz = 0;
      for (let p = 0; p < profLen - 1; p++) {
        cx += positions[(baseIdx + p) * 3];
        cy += positions[(baseIdx + p) * 3 + 1];
        cz += positions[(baseIdx + p) * 3 + 2];
      }
      const n = profLen - 1;
      const cIdx = positions.length / 3;
      positions.push(cx / n, cy / n, cz / n);
      uvs.push(0.5, 0.5);
      for (let p = 0; p < n; p++) {
        const i0 = baseIdx + p;
        const i1 = baseIdx + ((p + 1) % n);
        if (reverse) indices.push(cIdx, i0, i1);
        else indices.push(cIdx, i1, i0);
      }
    };
    capEnd(0, true);
    capEnd(segs * profLen, false);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface DrapedTrouserOptions {
  creaseAmp?: number;
  cuffFold?: boolean;
  cuffHeight?: number;
  cuffFlare?: number;
  jaggedBottom?: boolean;
  seed?: number;
}

/**
 * Tailored trouser / shorts leg mesh with subtle knee/thigh fabric folds and an integrated hollow cuff hem.
 */
export function createDrapedTrouserGeometry(
  rings: LimbRing[],
  segs = 28,
  opts?: DrapedTrouserOptions,
): THREE.BufferGeometry {
  const creaseAmp = opts?.creaseAmp ?? 0.0038;
  const cuffFold = opts?.cuffFold ?? true;
  const cuffHeight = opts?.cuffHeight ?? 0.028;
  const cuffFlare = opts?.cuffFlare ?? 0.0032;
  const jaggedBottom = opts?.jaggedBottom ?? false;
  const seed = opts?.seed ?? 2.1;

  const builtRings: Array<{
    y: number;
    rx: number;
    rz: number;
    xOff: number;
    zOff: number;
    v: number;
    isFold: boolean;
  }> = [];

  const bot = rings[0];
  if (cuffFold) {
    builtRings.push({
      y: bot.y + cuffHeight,
      rx: bot.rx * 0.72,
      rz: bot.rz * 0.72,
      xOff: bot.xOff ?? 0,
      zOff: bot.zOff ?? 0,
      v: 0,
      isFold: true,
    });
    builtRings.push({
      y: bot.y - 0.003,
      rx: bot.rx * 0.96,
      rz: bot.rz * 0.96,
      xOff: bot.xOff ?? 0,
      zOff: bot.zOff ?? 0,
      v: 0,
      isFold: true,
    });
    builtRings.push({
      y: bot.y - 0.001,
      rx: bot.rx + cuffFlare,
      rz: bot.rz + cuffFlare,
      xOff: bot.xOff ?? 0,
      zOff: bot.zOff ?? 0,
      v: 0,
      isFold: false,
    });
  }

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const v = r / Math.max(1, rings.length - 1);
    const flare = r === 0 ? cuffFlare * 0.65 : 0;
    builtRings.push({
      y: ring.y,
      rx: ring.rx + flare,
      rz: ring.rz + flare,
      xOff: ring.xOff ?? 0,
      zOff: ring.zOff ?? 0,
      v,
      isFold: false,
    });
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < builtRings.length; r++) {
    const { y, rx, rz, xOff, zOff, v, isFold } = builtRings[r];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);

      let fold = 0;
      let yWarp = 0;
      if (!isFold) {
        const endFade = Math.sin(THREE.MathUtils.clamp(v, 0.05, 0.95) * Math.PI);
        fold =
          (Math.sin(ang * 3 + v * 6.5 + seed) * 0.6 +
            Math.cos(ang * 5 - v * 9.0) * 0.4) *
          creaseAmp *
          endFade;
        if (jaggedBottom && v < 0.28) {
          const jMask = 1 - v / 0.28;
          yWarp = (Math.sin(ang * 5 + seed) * 0.018 + Math.cos(ang * 8 - seed) * 0.011) * jMask;
          fold += Math.sin(ang * 6 + seed) * 0.0045 * jMask;
        }
      }

      positions.push(ca * (rx + fold) + xOff, y + yWarp, sa * (rz + fold) + zOff);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < builtRings.length - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = a + segs + 1;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  const botCenter = positions.length / 3;
  positions.push(builtRings[0].xOff, builtRings[0].y, builtRings[0].zOff);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) indices.push(botCenter, s, s + 1);

  const lastRow = (builtRings.length - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  const top = builtRings[builtRings.length - 1];
  positions.push(top.xOff, top.y, top.zOff);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) indices.push(topCenter, lastRow + s + 1, lastRow + s);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Single continuous tailored trouser / shorts hip block transitioning smoothly from one
 * crisp waistband oval into two figure-8 leg openings (zero intersecting brief/kolor seam).
 */
export function createTrouserHipBlockGeometry(
  levels: Array<{ y: number; cx: number; rx: number; rz: number; k: number; zOff: number }>,
  segs = 64,
): THREE.BufferGeometry {
  const smin = (a: number, b: number, k: number) => {
    if (k <= 1e-6) return Math.min(a, b);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };

  const evalSdf = (x: number, z: number, cx: number, rx: number, rz: number, k: number) => {
    if (cx <= 1e-5) {
      return Math.hypot(x / rx, z / rz) - 1;
    }
    const dL = Math.hypot((x + cx) / rx, z / rz) - 1;
    const dR = Math.hypot((x - cx) / rx, z / rz) - 1;
    return smin(dL, dR, k);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rows = levels.length;

  for (let r = 0; r < rows; r++) {
    const { y, cx, rx, rz, k, zOff } = levels[r];
    const v = r / (rows - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);

      let lo = 0;
      let hi = cx + rx + rz + 0.2;
      for (let iter = 0; iter < 18; iter++) {
        const mid = (lo + hi) * 0.5;
        if (evalSdf(ca * mid, sa * mid, cx, rx, rz, k) < 0) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      const rad = (lo + hi) * 0.5;
      positions.push(ca * rad, y, sa * rad + zOff);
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
  positions.push(0, levels[0].y, levels[0].zOff);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) indices.push(botCenter, s, s + 1);

  const topStart = (rows - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(0, levels[rows - 1].y, levels[rows - 1].zOff);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) indices.push(topCenter, topStart + s + 1, topStart + s);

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

export interface MouthFitParams {
  /** Exact face-local Z of the head skin surface at (0, mouthY). */
  surfaceZ: number;
  /** Neutral face-local Y of the mouth center. */
  mouthY?: number;
  /** Quadratic horizontal skull curvature coefficient: dz = -curveK * X^2. */
  curveK: number;
  /** Lower-face vertical slope dz/dy below mouthY (negative since chin recedes). */
  chinSlope: number;
  /** Optional lip thickness multiplier (default 1.0). */
  fullness?: number;
  /** Optional corner smile arc lift multiplier (default 1.0). */
  smileArc?: number;
}

export interface MouthFitUserData {
  baseZ: number;
  baseY: number;
  surfaceZ: number;
  curveK: number;
  chinSlope: number;
  lipTopBaseZ: number;
  lipBotBaseZ: number;
  cavityBaseZ: number;
  tongueBaseZ: number;
  teethBaseZ: number;
  smileLiftMax: number;
}

const MOUTH_REF_WIDTH = 0.21;
const MOUTH_WIDE_WIDTH = 0.3;
const MOUTH_NARROW_WIDTH = 0.12;
const MOUTH_SMILE_LIFT_MAX = 0.022;

function mouthCornerArcY(ax: number): number {
  return ax * ax * MOUTH_SMILE_LIFT_MAX;
}

function attachMouthMorphs(
  geo: THREE.BufferGeometry,
  basePositions: number[],
  xs: number[],
  curveK: number,
  smileMult: number,
  xScale = 1.0,
): void {
  const n = basePositions.length;
  const deltaWide = new Float32Array(n);
  const deltaNarrow = new Float32Array(n);
  const deltaSmile = new Float32Array(n);
  const deltaFrown = new Float32Array(n);

  const wRef2 = MOUTH_REF_WIDTH * MOUTH_REF_WIDTH;
  const wWide2 = MOUTH_WIDE_WIDTH * MOUTH_WIDE_WIDTH;
  const wNarrow2 = MOUTH_NARROW_WIDTH * MOUTH_NARROW_WIDTH;
  const xScale2 = xScale * xScale;

  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const ax = Math.min(1, Math.abs(x) * 2);
    const x2 = x * x * xScale2;
    const vi = i * 3;
    deltaWide[vi + 2] = -(wWide2 - wRef2) * curveK * x2;
    deltaNarrow[vi + 2] = (wRef2 - wNarrow2) * curveK * x2;
    const lift = mouthCornerArcY(ax) * smileMult;
    deltaSmile[vi + 1] = lift;
    deltaFrown[vi + 1] = -lift;
  }

  geo.morphAttributes.position = [
    new THREE.Float32BufferAttribute(deltaWide, 3),
    new THREE.Float32BufferAttribute(deltaNarrow, 3),
    new THREE.Float32BufferAttribute(deltaSmile, 3),
    new THREE.Float32BufferAttribute(deltaFrown, 3),
  ];
  geo.morphTargetsRelative = true;
}

let cachedMouthInteriorMats: {
  cavity: THREE.MeshStandardMaterial;
  teeth: THREE.MeshStandardMaterial;
  tongue: THREE.MeshStandardMaterial;
} | null = null;

function createSRGBCanvasTexture(
  sizeW: number,
  sizeH: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = sizeW;
  canvas.height = sizeH;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, sizeW, sizeH);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function getMouthInteriorMats() {
  if (cachedMouthInteriorMats) return cachedMouthInteriorMats;

  // Deep throat shadow cavity texture (dark burgundy center, soft warm inner-lip rim & upper shadow)
  const cavityTex = createSRGBCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#20080d';
    ctx.fillRect(0, 0, w, h);

    const rad = ctx.createRadialGradient(w * 0.5, h * 0.56, w * 0.06, w * 0.5, h * 0.52, w * 0.56);
    rad.addColorStop(0, '#140408');
    rad.addColorStop(0.52, '#2d0d13');
    rad.addColorStop(0.85, '#4a1920');
    rad.addColorStop(1, '#5d242a');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    const topAO = ctx.createLinearGradient(0, 0, 0, h * 0.42);
    topAO.addColorStop(0, 'rgba(10, 2, 4, 0.72)');
    topAO.addColorStop(1, 'rgba(10, 2, 4, 0.0)');
    ctx.fillStyle = topAO;
    ctx.fillRect(0, 0, w, h * 0.42);
  });

  // Subtle curved ivory upper-tooth arch with gum shadow, individual rounded teeth & side falloff into darkness
  const teethTex = createSRGBCanvasTexture(192, 96, (ctx, w, h) => {
    ctx.fillStyle = '#260b10';
    ctx.fillRect(0, 0, w, h);

    // Subtle soft gum shadow line at very top
    const gumGrad = ctx.createLinearGradient(0, 0, 0, h * 0.34);
    gumGrad.addColorStop(0, '#542127');
    gumGrad.addColorStop(0.65, '#8e4a4e');
    gumGrad.addColorStop(1, '#c48f8c');
    ctx.fillStyle = gumGrad;
    ctx.fillRect(0, 0, w, h * 0.34);

    // 6 clean stylized rounded upper teeth (slightly wider central incisors)
    const spans: [number, number, number][] = [
      [0.05, 0.19, 0.78],
      [0.195, 0.335, 0.86],
      [0.34, 0.495, 0.96],
      [0.505, 0.66, 0.96],
      [0.665, 0.805, 0.86],
      [0.81, 0.95, 0.78],
    ];
    for (const [u0, u1, hFrac] of spans) {
      const x = u0 * w;
      const tw = (u1 - u0) * w;
      const th = h * hFrac * 0.88;
      const y = h * 0.12;
      const r = Math.min(tw * 0.3, h * 0.18);

      const tg = ctx.createLinearGradient(x, y, x, y + th);
      tg.addColorStop(0, '#bfb2a4');
      tg.addColorStop(0.28, '#e8dfd1');
      tg.addColorStop(0.75, '#f0e9dc');
      tg.addColorStop(1, '#d9cfc0');
      ctx.fillStyle = tg;

      ctx.beginPath();
      ctx.moveTo(x + 1, y);
      ctx.lineTo(x + tw - 1, y);
      ctx.lineTo(x + tw - 1, y + th - r);
      ctx.quadraticCurveTo(x + tw - 1, y + th, x + tw - r, y + th);
      ctx.lineTo(x + r, y + th);
      ctx.quadraticCurveTo(x + 1, y + th, x + 1, y + th - r);
      ctx.closePath();
      ctx.fill();
    }

    // Smooth upper overhang shadow cast by the upper lip onto teeth
    const lipShadow = ctx.createLinearGradient(0, 0, 0, h * 0.44);
    lipShadow.addColorStop(0, 'rgba(20, 6, 9, 0.72)');
    lipShadow.addColorStop(0.5, 'rgba(20, 6, 9, 0.24)');
    lipShadow.addColorStop(1, 'rgba(20, 6, 9, 0.0)');
    ctx.fillStyle = lipShadow;
    ctx.fillRect(0, 0, w, h * 0.44);

    // Side shadow vignette so teeth recede naturally inside dark mouth corners
    const sideL = ctx.createLinearGradient(0, 0, w * 0.28, 0);
    sideL.addColorStop(0, 'rgba(32, 8, 13, 0.95)');
    sideL.addColorStop(0.55, 'rgba(32, 8, 13, 0.35)');
    sideL.addColorStop(1, 'rgba(32, 8, 13, 0.0)');
    ctx.fillStyle = sideL;
    ctx.fillRect(0, 0, w * 0.28, h);

    const sideR = ctx.createLinearGradient(w * 0.72, 0, w, 0);
    sideR.addColorStop(0, 'rgba(32, 8, 13, 0.0)');
    sideR.addColorStop(0.45, 'rgba(32, 8, 13, 0.35)');
    sideR.addColorStop(1, 'rgba(32, 8, 13, 0.95)');
    ctx.fillStyle = sideR;
    ctx.fillRect(w * 0.72, 0, w * 0.28, h);
  });

  // Soft shaded rounded tongue blending into deep mouth shadow around its perimeter
  const tongueTex = createSRGBCanvasTexture(128, 96, (ctx, w, h) => {
    ctx.fillStyle = '#24090e';
    ctx.fillRect(0, 0, w, h);

    const rad = ctx.createRadialGradient(w * 0.5, h * 0.54, w * 0.04, w * 0.5, h * 0.6, w * 0.48);
    rad.addColorStop(0, '#c86c70');
    rad.addColorStop(0.42, '#a74c51');
    rad.addColorStop(0.75, '#68242a');
    rad.addColorStop(1, '#24090e');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // Subtle soft central tongue groove (median sulcus)
    const groove = ctx.createLinearGradient(w * 0.45, 0, w * 0.55, 0);
    groove.addColorStop(0, 'rgba(72, 20, 26, 0.0)');
    groove.addColorStop(0.5, 'rgba(72, 20, 26, 0.34)');
    groove.addColorStop(1, 'rgba(72, 20, 26, 0.0)');
    ctx.fillStyle = groove;
    ctx.fillRect(w * 0.45, h * 0.14, w * 0.1, h * 0.62);

    // Gentle moist specular highlight across rounded tongue tip
    const sheen = ctx.createRadialGradient(w * 0.48, h * 0.38, 1, w * 0.5, h * 0.4, w * 0.18);
    sheen.addColorStop(0, 'rgba(255, 210, 210, 0.28)');
    sheen.addColorStop(1, 'rgba(255, 210, 210, 0.0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  });

  cachedMouthInteriorMats = {
    cavity: new THREE.MeshStandardMaterial({
      map: cavityTex,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.12,
    }),
    teeth: new THREE.MeshStandardMaterial({
      map: teethTex,
      roughness: 0.36,
      metalness: 0.0,
      envMapIntensity: 0.32,
    }),
    tongue: new THREE.MeshStandardMaterial({
      map: tongueTex,
      roughness: 0.56,
      metalness: 0.0,
      envMapIntensity: 0.28,
    }),
  };
  return cachedMouthInteriorMats;
}

/**
 * Anatomically sculpted curved lip (width 1.0, outward-facing normals) with GPU morph targets:
 *   [0] wide-mouth horizontal curvature
 *   [1] narrow-mouth horizontal curvature
 *   [2] smile corner lift
 *   [3] frown corner drop
 */
export function createCurvedLipGeometry(
  isTop: boolean,
  opts: { curveK?: number; fullness?: number; smileArc?: number } = {},
): THREE.BufferGeometry {
  const { curveK = 1.92, fullness = 1.0, smileArc = 1.0 } = opts;
  const segs = 32;
  const radialSegs = 12;
  const positions: number[] = [];
  const xs: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const wRef2 = MOUTH_REF_WIDTH * MOUTH_REF_WIDTH;

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = u - 0.5;
    const ax = Math.abs(x) * 2; // 0 center -> 1 corner
    const taper = Math.pow(Math.max(0.0, Math.sin(u * Math.PI)), 0.78);
    const centerFull = isTop
      ? 1.0 + 0.08 * Math.exp(-Math.pow((ax - 0.22) / 0.2, 2))
      : 1.0 + 0.16 * Math.exp(-Math.pow(ax / 0.52, 2));
    const ry = Math.max(0.0009, (isTop ? 0.0076 : 0.009) * fullness * centerFull * taper);
    const rz = Math.max(0.0014, (isTop ? 0.0112 : 0.0124) * fullness * taper);
    const cupid = isTop
      ? Math.exp(-Math.pow((ax - 0.24) / 0.16, 2)) * 0.0018 - Math.exp(-Math.pow(ax / 0.11, 2)) * 0.0011
      : -Math.exp(-Math.pow(ax / 0.48, 2)) * 0.0008;
    const cz = -curveK * wRef2 * x * x;

    for (let j = 0; j <= radialSegs; j++) {
      const phi = (j / radialSegs) * Math.PI * 2;
      const sp = Math.sin(phi);
      const cp = Math.cos(phi);
      // Flatten the rear side slightly so lips blend smoothly into the face skin with zero seam gap
      const zScale = cp < 0 ? 0.65 : 1.0;
      // Gently shape the inner lip-line slightly flatter while keeping outer contour plush
      const isOuter = isTop ? sp > 0 : sp < 0;
      const yScale = isOuter ? 1.0 : 0.82;
      const y = cupid * (isOuter ? 1.0 : 0.35) + sp * ry * yScale;
      const z = cz + cp * rz * zScale;
      positions.push(x, y, z);
      xs.push(x);
      uvs.push(u, j / radialSegs);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = a + 1;
      const c = a + radialSegs + 1;
      const d = c + 1;
      // Outward-facing CCW winding so front (+Z) faces are properly lit and never backface-culled
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  attachMouthMorphs(geo, positions, xs, curveK, smileArc, 1.0);
  return geo;
}

/**
 * Curved inner-mouth opening shell facing +Z (width 1.0, height 1.0) matching skull curvature.
 */
function createCurvedMouthCavityGeometry(curveK: number, smileArc: number, xScale = 0.88): THREE.BufferGeometry {
  const xSegs = 20;
  const ySegs = 6;
  const positions: number[] = [];
  const xs: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const wEff2 = MOUTH_REF_WIDTH * xScale * (MOUTH_REF_WIDTH * xScale);

  for (let ix = 0; ix <= xSegs; ix++) {
    const u = ix / xSegs;
    const x = u - 0.5;
    const ax = Math.min(1, Math.abs(x) * 2);
    const halfH = 0.5 * Math.pow(Math.max(0.0, 1 - ax * ax), 0.55);
    const cz = -curveK * wEff2 * x * x;
    for (let iy = 0; iy <= ySegs; iy++) {
      const v = iy / ySegs;
      const t = v * 2 - 1;
      const y = t * halfH;
      positions.push(x, y, cz);
      xs.push(x);
      uvs.push(u, v);
    }
  }

  for (let ix = 0; ix < xSegs; ix++) {
    for (let iy = 0; iy < ySegs; iy++) {
      const a = ix * (ySegs + 1) + iy;
      const b = a + 1;
      const c = a + ySegs + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  attachMouthMorphs(geo, positions, xs, curveK, smileArc * 0.82, xScale);
  return geo;
}

/**
 * Curved upper-teeth arch facing +Z (width 1.0, height 1.0) tucked neatly behind the upper lip.
 */
function createCurvedTeethArchGeometry(curveK: number, smileArc: number, xScale = 0.64): THREE.BufferGeometry {
  const xSegs = 22;
  const ySegs = 5;
  const positions: number[] = [];
  const xs: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const wEff2 = MOUTH_REF_WIDTH * xScale * (MOUTH_REF_WIDTH * xScale);

  for (let ix = 0; ix <= xSegs; ix++) {
    const u = ix / xSegs;
    const x = u - 0.5;
    const ax = Math.min(1, Math.abs(x) * 2);
    // Gently arched bottom silhouette so teeth fit organically inside the upper oval mouth
    const topY = 0.5;
    const botY = -0.5 + ax * ax * 0.24;
    const cz = -curveK * wEff2 * x * x;
    for (let iy = 0; iy <= ySegs; iy++) {
      const v = iy / ySegs;
      const y = THREE.MathUtils.lerp(botY, topY, v);
      const t = v * 2 - 1;
      const bulge = Math.sqrt(Math.max(0, 1 - t * t)) * 0.0022 * (1 - ax * 0.45);
      positions.push(x, y, cz + bulge);
      xs.push(x);
      uvs.push(u, v);
    }
  }

  for (let ix = 0; ix < xSegs; ix++) {
    for (let iy = 0; iy < ySegs; iy++) {
      const a = ix * (ySegs + 1) + iy;
      const b = a + 1;
      const c = a + ySegs + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Teeth stay nearly horizontal when smiling (only subtle arch alignment)
  attachMouthMorphs(geo, positions, xs, curveK, smileArc * 0.18, xScale);
  return geo;
}

/**
 * Curved rounded tongue cushion facing +Z (width 1.0, height 1.0) sitting low inside the mouth.
 */
function createCurvedTongueGeometry(curveK: number, xScale = 0.56): THREE.BufferGeometry {
  const xSegs = 16;
  const ySegs = 6;
  const positions: number[] = [];
  const xs: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const wEff2 = MOUTH_REF_WIDTH * xScale * (MOUTH_REF_WIDTH * xScale);

  for (let ix = 0; ix <= xSegs; ix++) {
    const u = ix / xSegs;
    const x = u - 0.5;
    const ax = Math.min(1, Math.abs(x) * 2);
    const halfH = 0.5 * Math.pow(Math.max(0.0, 1 - ax * ax), 0.7);
    const cz = -curveK * wEff2 * x * x;
    for (let iy = 0; iy <= ySegs; iy++) {
      const v = iy / ySegs;
      const t = v * 2 - 1;
      const dome = Math.sqrt(Math.max(0, 1 - t * t)) * Math.sqrt(Math.max(0, 1 - ax * ax)) * 0.0042;
      positions.push(x, t * halfH, cz + dome);
      xs.push(x);
      uvs.push(u, v);
    }
  }

  for (let ix = 0; ix < xSegs; ix++) {
    for (let iy = 0; iy < ySegs; iy++) {
      const a = ix * (ySegs + 1) + iy;
      const b = a + 1;
      const c = a + ySegs + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Tongue stays level inside the lower mouth instead of bending up at corners
  attachMouthMorphs(geo, positions, xs, curveK, 0.0, xScale);
  return geo;
}

/**
 * Shared articulated mouth builder that hugs the exact head surface contour and layers
 * cavity -> tongue -> upper teeth -> lips cleanly with zero Z-fighting or protrusion.
 */
export function buildArticulatedMouth(opts: {
  faceGroup: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  matLip: THREE.Material;
  sharedFaceMats: SharedFaceMats;
  fit: MouthFitParams;
}) {
  const { faceGroup, trackGeo, matLip, fit } = opts;
  const mouthY = fit.mouthY ?? 0.23;
  const baseZ = fit.surfaceZ - 0.003; // tuck rear lip seam 0.003 into skin
  const curveK = fit.curveK;
  const fullness = fit.fullness ?? 1.0;
  const smileArc = fit.smileArc ?? 1.0;
  const interiorMats = getMouthInteriorMats();

  const lipTopBaseZ = 0.0032;
  const lipBotBaseZ = 0.0024;
  const cavityBaseZ = 0.0042;
  const tongueBaseZ = 0.0062;
  const teethBaseZ = 0.008;

  const mouthGroup = new THREE.Group();
  mouthGroup.name = 'Mouth';
  mouthGroup.position.set(0, mouthY, baseZ);
  const fitData: MouthFitUserData = {
    baseZ,
    baseY: mouthY,
    surfaceZ: fit.surfaceZ,
    curveK,
    chinSlope: fit.chinSlope,
    lipTopBaseZ,
    lipBotBaseZ,
    cavityBaseZ,
    tongueBaseZ,
    teethBaseZ,
    smileLiftMax: MOUTH_SMILE_LIFT_MAX * smileArc,
  };
  mouthGroup.userData.mouthFit = fitData;
  faceGroup.add(mouthGroup);

  const mouthCavity = new THREE.Mesh(
    trackGeo(createCurvedMouthCavityGeometry(curveK, smileArc, 0.88)),
    interiorMats.cavity,
  );
  mouthCavity.position.set(0, -0.0004, cavityBaseZ);
  mouthCavity.scale.set(0.185, 0.004, 1);
  mouthCavity.visible = false;
  mouthGroup.add(mouthCavity);

  const tongueMesh = new THREE.Mesh(
    trackGeo(createCurvedTongueGeometry(curveK, 0.56)),
    interiorMats.tongue,
  );
  tongueMesh.position.set(0, -0.015, tongueBaseZ);
  tongueMesh.scale.set(0.118, 0.01, 1);
  tongueMesh.visible = false;
  mouthGroup.add(tongueMesh);

  const upperTeeth = new THREE.Mesh(
    trackGeo(createCurvedTeethArchGeometry(curveK, smileArc, 0.64)),
    interiorMats.teeth,
  );
  upperTeeth.position.set(0, -0.002, teethBaseZ);
  upperTeeth.scale.set(0.134, 0.01, 1);
  upperTeeth.visible = false;
  mouthGroup.add(upperTeeth);

  const lipTop = new THREE.Mesh(
    trackGeo(createCurvedLipGeometry(true, { curveK, fullness, smileArc })),
    matLip,
  );
  lipTop.position.set(0, 0.0056, lipTopBaseZ);
  lipTop.scale.set(MOUTH_REF_WIDTH, 1, 1);
  mouthGroup.add(lipTop);

  const lipBottom = new THREE.Mesh(
    trackGeo(createCurvedLipGeometry(false, { curveK, fullness, smileArc })),
    matLip,
  );
  lipBottom.position.set(0, -0.0064, lipBotBaseZ);
  lipBottom.scale.set(MOUTH_REF_WIDTH, 1, 1);
  mouthGroup.add(lipBottom);

  const cornerGeo = trackGeo(new THREE.SphereGeometry(0.0046, 10, 8));
  cornerGeo.scale(1.1, 0.72, 0.8);
  const mouthCornerLeft = new THREE.Group();
  mouthCornerLeft.visible = false;
  mouthGroup.add(mouthCornerLeft);
  mouthCornerLeft.add(new THREE.Mesh(cornerGeo, matLip));

  const mouthCornerRight = new THREE.Group();
  mouthCornerRight.visible = false;
  mouthGroup.add(mouthCornerRight);
  mouthCornerRight.add(new THREE.Mesh(cornerGeo, matLip));

  return {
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
  mouthFit?: MouthFitParams;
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
    mouthFit = { surfaceZ: 0.4922, mouthY: 0.23, curveK: 1.9, chinSlope: -0.41 },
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

  const mouth = buildArticulatedMouth({
    faceGroup,
    trackGeo,
    matLip,
    sharedFaceMats,
    fit: mouthFit,
  });

  return {
    faceGroup,
    leftEye,
    rightEye,
    ...mouth,
  };
}

export interface FingerRig {
  proximal: THREE.Group;
  distal: THREE.Group;
  baseCurl: number;
}

export interface ThumbRig {
  base: THREE.Group;
  distal: THREE.Group;
  restRotX: number;
  restRotY: number;
  restRotZ: number;
}

export interface HandRig {
  wristGroup: THREE.Group;
  palmAnchor: THREE.Group;
  side: 1 | -1;
  fingers: FingerRig[];
  thumb: ThumbRig;
}

export type HandGripStyle =
  | 'relaxed'
  | 'sprint'
  | 'wave'
  | 'point'
  | 'coverMouth'
  | 'scratch'
  | 'facepalm'
  | 'oneHand'
  | 'pistol'
  | 'twoHandRifle'
  | 'twoHandSupport'
  | 'twoHandTool'
  | 'handlebar'
  | 'remote'
  | 'punch'
  | 'openReach';

export interface SecondarySpringState {
  initialized: boolean;
  prevX: number;
  prevZ: number;
  prevRotY: number;
  prevY: number;
  velForward: number;
  velSide: number;
  velTurn: number;
  velVert: number;
  lagForward: number;
  lagForwardVel: number;
  lagSide: number;
  lagSideVel: number;
  turnLag: number;
  turnLagVel: number;
  bounce: number;
  bounceVel: number;
}

export function createSecondarySpringState(): SecondarySpringState {
  return {
    initialized: false,
    prevX: 0,
    prevZ: 0,
    prevRotY: 0,
    prevY: 0,
    velForward: 0,
    velSide: 0,
    velTurn: 0,
    velVert: 0,
    lagForward: 0,
    lagForwardVel: 0,
    lagSide: 0,
    lagSideVel: 0,
    turnLag: 0,
    turnLagVel: 0,
    bounce: 0,
    bounceVel: 0,
  };
}

function stepSpring(pos: number, vel: number, target: number, stiffness: number, damping: number, dt: number): [number, number] {
  const force = (target - pos) * stiffness - vel * damping;
  const nextVel = vel + force * dt;
  const nextPos = pos + nextVel * dt;
  return [THREE.MathUtils.clamp(nextPos, -1.6, 1.6), THREE.MathUtils.clamp(nextVel, -12, 12)];
}

export function stepSecondarySpring(
  st: SecondarySpringState,
  x: number,
  y: number,
  z: number,
  rotY: number,
  dt: number,
): void {
  const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
  if (!st.initialized) {
    st.initialized = true;
    st.prevX = x;
    st.prevY = y;
    st.prevZ = z;
    st.prevRotY = rotY;
    return;
  }

  const dx = x - st.prevX;
  const dy = y - st.prevY;
  const dz = z - st.prevZ;
  let dRot = rotY - st.prevRotY;
  while (dRot > Math.PI) dRot -= Math.PI * 2;
  while (dRot < -Math.PI) dRot += Math.PI * 2;

  st.prevX = x;
  st.prevY = y;
  st.prevZ = z;
  st.prevRotY = rotY;

  const worldVx = dx / safeDt;
  const worldVz = dz / safeDt;
  const worldVy = dy / safeDt;
  const yawRate = dRot / safeDt;

  // Project horizontal world velocity into character local forward (+Z) and lateral (+X) axes
  const sY = Math.sin(rotY);
  const cY = Math.cos(rotY);
  const rawForward = worldVx * sY + worldVz * cY;
  const rawSide = worldVx * cY - worldVz * sY;

  const blend = 1 - Math.exp(-12 * safeDt);
  st.velForward = THREE.MathUtils.lerp(st.velForward, THREE.MathUtils.clamp(rawForward, -6, 6), blend);
  st.velSide = THREE.MathUtils.lerp(st.velSide, THREE.MathUtils.clamp(rawSide, -6, 6), blend);
  st.velTurn = THREE.MathUtils.lerp(st.velTurn, THREE.MathUtils.clamp(yawRate, -8, 8), blend);
  st.velVert = THREE.MathUtils.lerp(st.velVert, THREE.MathUtils.clamp(worldVy, -6, 6), blend);

  // Underdamped spring-damper responses for realistic cloth & hair lag/settle
  [st.lagForward, st.lagForwardVel] = stepSpring(st.lagForward, st.lagForwardVel, THREE.MathUtils.clamp(st.velForward * 0.22, -0.85, 0.85), 54, 7.2, safeDt);
  [st.lagSide, st.lagSideVel] = stepSpring(st.lagSide, st.lagSideVel, THREE.MathUtils.clamp(st.velSide * 0.24, -0.85, 0.85), 52, 7.0, safeDt);
  [st.turnLag, st.turnLagVel] = stepSpring(st.turnLag, st.turnLagVel, THREE.MathUtils.clamp(st.velTurn * 0.16, -0.75, 0.75), 48, 6.8, safeDt);
  [st.bounce, st.bounceVel] = stepSpring(st.bounce, st.bounceVel, THREE.MathUtils.clamp(-st.velVert * 0.09, -0.45, 0.45), 76, 8.2, safeDt);
}

export interface SkirtLegPose {
  lHipX: number;
  lKneeX: number;
  lHipZ: number;
  rHipX: number;
  rKneeX: number;
  rHipZ: number;
  crouchWeight: number;
  airWeight: number;
  proneWeight: number;
  thighLen: number;
  calfLen: number;
  hipOffsetY?: number;
}

const evalBentLegFrame = (
  hx: number,
  kx: number,
  hz: number,
  d: number,
  hipX: number,
  hipOffsetY: number,
  thighLen: number,
  calfLen: number,
) => {
  const cHz = Math.cos(hz);
  const sHz = Math.sin(hz);
  const cHx = Math.cos(hx);
  const sHx = Math.sin(hx);
  const kBlend = THREE.MathUtils.smoothstep(d, thighLen - 0.14, thighLen + 0.14);
  const pitch = hx + kx * kBlend;
  if (d <= thighLen) {
    // Exact Three.js XYZ Euler: R_x(hx) * R_z(hz) * (0, -d, 0)
    return {
      x: hipX + d * sHz,
      y: hipOffsetY - d * cHz * cHx,
      z: -d * cHz * sHx,
      pitch,
    };
  }
  const kneeX = hipX + thighLen * sHz;
  const kneeY = hipOffsetY - thighLen * cHz * cHx;
  const kneeZ = -thighLen * cHz * sHx;
  const dCalf = Math.min(calfLen + 0.12, d - thighLen);
  const cKx = Math.cos(kx);
  const sKx = Math.sin(kx);
  // Exact Three.js XYZ Euler: R_x(hx) * R_z(hz) * R_x(kx) * (0, -dCalf, 0)
  const y2 = -dCalf * cKx * cHz;
  const z2 = -dCalf * sKx;
  return {
    x: kneeX + dCalf * cKx * sHz,
    y: kneeY + y2 * cHx - z2 * sHx,
    z: kneeZ + y2 * sHx + z2 * cHx,
    pitch,
  };
};

const pushPointOutsideCapsule = (
  pt: { x: number; y: number; z: number },
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  radA: number,
  radB: number,
  fallbackDirX: number,
  fallbackDirY: number,
  fallbackDirZ: number,
) => {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const lenSq = abx * abx + aby * aby + abz * abz;
  const t =
    lenSq > 1e-6
      ? THREE.MathUtils.clamp(((pt.x - ax) * abx + (pt.y - ay) * aby + (pt.z - az) * abz) / lenSq, 0, 1)
      : 0;
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const cz = az + abz * t;
  const req = THREE.MathUtils.lerp(radA, radB, t);
  let dx = pt.x - cx;
  let dy = pt.y - cy;
  let dz = pt.z - cz;
  let dist = Math.hypot(dx, dy, dz);
  if (dist < req) {
    if (dist < 0.002) {
      dx = fallbackDirX;
      dy = fallbackDirY;
      dz = fallbackDirZ;
      dist = Math.hypot(dx, dy, dz) || 1;
    }
    const scale = req / dist;
    pt.x = cx + dx * scale;
    pt.y = cy + dy * scale;
    pt.z = cz + dz * scale;
  }
};

/**
 * Computes realistic 3D cloth vertex displacement (in hipsGroup space) for sarung, batik jarik,
 * and long gamis skirts so bent thighs, knees, and calves stay cleanly wrapped during walk,
 * sprint, fall, slip, crouch, jump, prone, breakdance, and seated poses without legs poking through.
 */
export function computeSkirtClothDeform(opts: {
  bx: number;
  byHips: number;
  bz: number;
  pose: SkirtLegPose;
  waistPinY?: number;
  legHalfX?: number;
  extraKneePush?: number;
  depthPadScale?: number;
  capsuleMargin?: number;
  thighRad?: number;
  kneeRad?: number;
  calfRad?: number;
  offsetX?: number;
  offsetY?: number;
  offsetZ?: number;
}): { x: number; y: number; z: number; poseBlend: number } {
  const {
    bx,
    byHips,
    bz,
    pose,
    waistPinY = 0.06,
    legHalfX = 0.155,
    extraKneePush = 0.056,
    depthPadScale = 0.56,
    capsuleMargin = 0.026,
    thighRad = 0.114,
    kneeRad = 0.098,
    calfRad = 0.084,
    offsetX = 0,
    offsetY = 0,
    offsetZ = 0,
  } = opts;

  const hipOffsetY = pose.hipOffsetY ?? -0.04;
  const maxSwing = Math.max(Math.abs(pose.lHipX), Math.abs(pose.rHipX));
  const maxKnee = Math.max(0, pose.lKneeX, pose.rKneeX);
  const maxSplay = Math.max(Math.abs(pose.lHipZ), Math.abs(pose.rHipZ));
  const rawPoseBlend = Math.max(
    THREE.MathUtils.smoothstep(pose.crouchWeight + pose.airWeight + pose.proneWeight, 0.0, 0.08),
    THREE.MathUtils.smoothstep(maxSwing, 0.045, 0.16),
    THREE.MathUtils.smoothstep(maxKnee, 0.085, 0.24),
    THREE.MathUtils.smoothstep(maxSplay, 0.045, 0.12),
  );
  const poseBlend = THREE.MathUtils.clamp(rawPoseBlend, 0, 1);

  // Keep upper waist/roll seam locked while releasing smoothly over hip crease
  const pinMask = THREE.MathUtils.smoothstep(-byHips, -waistPinY, -waistPinY + 0.085);
  if (pinMask < 0.001) {
    return { x: bx, y: byHips, z: bz, poseBlend };
  }

  const dHip = Math.max(0, hipOffsetY - byHips);
  const lPt = evalBentLegFrame(
    pose.lHipX,
    pose.lKneeX,
    pose.lHipZ,
    dHip,
    legHalfX,
    hipOffsetY,
    pose.thighLen,
    pose.calfLen,
  );
  const rPt = evalBentLegFrame(
    pose.rHipX,
    pose.rKneeX,
    pose.rHipZ,
    dHip,
    -legHalfX,
    hipOffsetY,
    pose.thighLen,
    pose.calfLen,
  );

  let outX = bx + offsetX * pinMask;
  let outY = byHips + offsetY * pinMask;
  let outZ = bz + offsetZ * pinMask;
  let fallPitch = 0;

  if (poseBlend >= 0.002) {
    const leftWeight = 0.5 + 0.5 * THREE.MathUtils.clamp(bx / legHalfX, -1, 1);
    const frontWeight = THREE.MathUtils.smoothstep(bz, -0.05, 0.06);
    const centerMask = Math.exp(-Math.pow(bx / (legHalfX * 1.22), 2));

    const zSide = THREE.MathUtils.lerp(rPt.z, lPt.z, leftWeight);
    const ySide = THREE.MathUtils.lerp(rPt.y, lPt.y, leftWeight);
    const pitchSide = THREE.MathUtils.lerp(rPt.pitch, lPt.pitch, leftWeight);

    const lMoreFwd = lPt.z >= rPt.z;
    const zFrontEnv = lMoreFwd ? lPt.z : rPt.z;
    const yFrontEnv = lMoreFwd ? lPt.y : rPt.y;
    const pitchFrontEnv = lMoreFwd ? lPt.pitch : rPt.pitch;
    const lMoreBack = lPt.z <= rPt.z;
    const zBackEnv = lMoreBack ? lPt.z : rPt.z;
    const yBackEnv = lMoreBack ? lPt.y : rPt.y;
    const pitchBackEnv = lMoreBack ? lPt.pitch : rPt.pitch;

    const zFrontTarget = THREE.MathUtils.lerp(zSide, zFrontEnv, 0.92 * centerMask);
    const zBackTarget = THREE.MathUtils.lerp(zSide, zBackEnv, 0.92 * centerMask);
    const yFrontTarget = THREE.MathUtils.lerp(ySide, yFrontEnv, 0.88 * centerMask);
    const yBackTarget = THREE.MathUtils.lerp(ySide, yBackEnv, 0.88 * centerMask);
    const pFrontTarget = THREE.MathUtils.lerp(pitchSide, pitchFrontEnv, 0.88 * centerMask);
    const pBackTarget = THREE.MathUtils.lerp(pitchSide, pitchBackEnv, 0.88 * centerMask);

    const zCenterTarget = THREE.MathUtils.lerp(zBackTarget, zFrontTarget, frontWeight);
    const yCenterTarget = THREE.MathUtils.lerp(yBackTarget, yFrontTarget, frontWeight);
    const pitchTarget = THREE.MathUtils.lerp(pBackTarget, pFrontTarget, frontWeight);
    fallPitch = pitchTarget;

    // Preserve ring cross-section thickness by rotating (Y, Z) around the local bent leg axis
    const aboveHipBias = Math.max(0, byHips - hipOffsetY);
    const cP = Math.cos(pitchTarget);
    const sP = Math.sin(pitchTarget);
    const absBend = Math.min(1, Math.abs(pitchTarget) / 1.35);

    const thighRegion =
      THREE.MathUtils.smoothstep(dHip, 0.04, 0.22) *
      (1 - THREE.MathUtils.smoothstep(dHip, pose.thighLen + 0.14, pose.thighLen + 0.44));
    const maxThighTilt = Math.min(1.22, Math.max(Math.abs(pose.lHipX), Math.abs(pose.rHipX)));
    const depthScale = 1 + Math.min(0.28, (1 / Math.max(0.5, Math.cos(maxThighTilt)) - 1) * depthPadScale) * thighRegion;

    const kneeMask = Math.exp(-Math.pow((dHip - pose.thighLen) / 0.26, 2));
    const kneePush = THREE.MathUtils.clamp(maxKnee / 1.35, 0, 1.2) * extraKneePush * kneeMask * frontWeight;

    // Lateral spread follows actual 3D leg X spread
    const legOuterSpan = Math.max(Math.abs(lPt.x), Math.abs(rPt.x)) - legHalfX;
    const spreadRatio = THREE.MathUtils.clamp(legOuterSpan / Math.max(0.14, legHalfX * 2), 0, 1.05);
    const xScale = 1 + spreadRatio * 1.18 + THREE.MathUtils.clamp(maxKnee / 1.35, 0, 1.15) * 0.08 * kneeMask;
    const ang = Math.atan2(bz, bx);
    const crouchGather =
      pose.crouchWeight *
      Math.sin(ang * 6 + dHip * 8.5) *
      0.005 *
      THREE.MathUtils.smoothstep(dHip, 0.08, 0.35);

    const bzScaled = bz * depthScale;
    const rotY = -bzScaled * sP + aboveHipBias * cP;
    const rotZ = bzScaled * cP + kneePush * cP + aboveHipBias * sP;
    const extraKneeLift = kneePush * -sP * 0.55;

    const w = poseBlend * pinMask;
    const targetX = bx * xScale + Math.cos(ang) * crouchGather + offsetX * pinMask;
    const targetY = yCenterTarget + rotY + extraKneeLift + offsetY * pinMask * (1 - absBend * 0.45);
    const targetZ = zCenterTarget + rotZ + Math.sin(ang) * crouchGather + offsetZ * pinMask;

    outX = THREE.MathUtils.lerp(outX, targetX, w);
    outY = THREE.MathUtils.lerp(outY, targetY, w);
    outZ = THREE.MathUtils.lerp(outZ, targetZ, w);
  }

  // Exact 3D dual-leg capsule containment (runs AFTER poseBlend & secondary offsets so
  // swinging thighs, knees, and calves can NEVER pierce through the cloth in any pose)
  const containMask = THREE.MathUtils.smoothstep(-byHips, -waistPinY + 0.012, -waistPinY + 0.075);
  if (containMask > 0.002) {
    const lHip0 = { x: legHalfX, y: hipOffsetY, z: 0 };
    const lKnee = evalBentLegFrame(pose.lHipX, pose.lKneeX, pose.lHipZ, pose.thighLen, legHalfX, hipOffsetY, pose.thighLen, pose.calfLen);
    const lAnk = evalBentLegFrame(
      pose.lHipX,
      pose.lKneeX,
      pose.lHipZ,
      pose.thighLen + pose.calfLen * 0.94,
      legHalfX,
      hipOffsetY,
      pose.thighLen,
      pose.calfLen,
    );
    const rHip0 = { x: -legHalfX, y: hipOffsetY, z: 0 };
    const rKnee = evalBentLegFrame(pose.rHipX, pose.rKneeX, pose.rHipZ, pose.thighLen, -legHalfX, hipOffsetY, pose.thighLen, pose.calfLen);
    const rAnk = evalBentLegFrame(
      pose.rHipX,
      pose.rKneeX,
      pose.rHipZ,
      pose.thighLen + pose.calfLen * 0.94,
      -legHalfX,
      hipOffsetY,
      pose.thighLen,
      pose.calfLen,
    );

    const fbY = -bz * Math.sin(fallPitch);
    const fbZ = bz * Math.cos(fallPitch);
    const clampedPt = { x: outX, y: outY, z: outZ };
    const rT = thighRad + capsuleMargin;
    const rK = kneeRad + capsuleMargin;
    const rC = calfRad + capsuleMargin;

    pushPointOutsideCapsule(clampedPt, lHip0.x, lHip0.y, lHip0.z, lKnee.x, lKnee.y, lKnee.z, rT, rK, bx, fbY, fbZ);
    pushPointOutsideCapsule(clampedPt, lKnee.x, lKnee.y, lKnee.z, lAnk.x, lAnk.y, lAnk.z, rK, rC, bx, fbY, fbZ);
    pushPointOutsideCapsule(clampedPt, rHip0.x, rHip0.y, rHip0.z, rKnee.x, rKnee.y, rKnee.z, rT, rK, bx, fbY, fbZ);
    pushPointOutsideCapsule(clampedPt, rKnee.x, rKnee.y, rKnee.z, rAnk.x, rAnk.y, rAnk.z, rK, rC, bx, fbY, fbZ);

    outX = THREE.MathUtils.lerp(outX, clampedPt.x, containMask);
    outY = THREE.MathUtils.lerp(outY, clampedPt.y, containMask);
    outZ = THREE.MathUtils.lerp(outZ, clampedPt.z, containMask);
  }

  return {
    x: outX,
    y: outY,
    z: outZ,
    poseBlend,
  };
}

function createOrganicPalmGeometry(side: 1 | -1): THREE.BufferGeometry {
  const levels = [
    { y: -0.114, rx: 0.013, rz: 0.04, zOff: 0.002 },
    { y: -0.104, rx: 0.0185, rz: 0.051, zOff: 0.002 },
    { y: -0.088, rx: 0.022, rz: 0.0545, zOff: 0.003 },
    { y: -0.06, rx: 0.0255, rz: 0.0555, zOff: 0.004 },
    { y: -0.032, rx: 0.029, rz: 0.053, zOff: 0.003 },
    { y: -0.01, rx: 0.032, rz: 0.0505, zOff: 0.001 },
    { y: 0.0, rx: 0.0335, rz: 0.049, zOff: 0.0 },
    { y: 0.026, rx: 0.026, rz: 0.041, zOff: 0.0 },
  ];
  const segs = 32;
  const rows = levels.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const { y, rx, rz, zOff } = levels[r];
    const v = r / (rows - 1);
    const palmMask = THREE.MathUtils.clamp((0.0 - y) / 0.1, 0, 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const p = y < -0.025 ? 2.35 : 2.05;
      let px = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx;
      const pz = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rz + zOff;

      const isInner = px * -side > 0;
      const midYMask = Math.sin(Math.pow(THREE.MathUtils.clamp((-y - 0.02) / 0.088, 0, 1), 0.9) * Math.PI);
      const midZMask = Math.exp(-Math.pow((pz - 0.002) / 0.034, 2));
      if (isInner) {
        px += side * midYMask * midZMask * 0.0048;
      } else {
        px += side * midYMask * midZMask * 0.0028;
      }

      if (isInner && sa > 0.05) {
        const thenarY = Math.exp(-Math.pow((y + 0.044) / 0.03, 2));
        const thenarZ = Math.exp(-Math.pow((pz - 0.034) / 0.022, 2));
        px -= side * thenarY * thenarZ * 0.011 * palmMask;
      }

      let py = y;
      if (y < -0.075) {
        const archMask = THREE.MathUtils.clamp((-y - 0.075) / 0.039, 0, 1);
        const knuckleArch = Math.pow((pz - 0.01) / 0.052, 2) * 0.013;
        py += knuckleArch * archMask;
      }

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

  const botCenter = positions.length / 3;
  positions.push(0, levels[0].y + 0.003, levels[0].zOff);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) indices.push(botCenter, s, s + 1);

  const lastRow = (rows - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(0, levels[rows - 1].y, levels[rows - 1].zOff);
  uvs.push(0.5, 1);
  for (let s = 0; s < segs; s++) indices.push(topCenter, lastRow + s + 1, lastRow + s);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildSculptedHand(opts: {
  parent: THREE.Object3D;
  side: 1 | -1;
  posY: number;
  scale?: number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  matSkin: THREE.Material;
  matSkinDark?: THREE.Material;
}): HandRig {
  const { parent, side, posY, scale = 1, trackGeo, matSkin } = opts;

  const wristGroup = new THREE.Group();
  wristGroup.position.set(0, posY, 0);
  wristGroup.rotation.y = side * -0.18;
  wristGroup.scale.setScalar(scale);
  parent.add(wristGroup);

  const palm = new THREE.Mesh(trackGeo(createOrganicPalmGeometry(side)), matSkin);
  palm.castShadow = true;
  palm.receiveShadow = true;
  wristGroup.add(palm);

  const palmAnchor = new THREE.Group();
  palmAnchor.position.set(-side * 0.032, -0.068, 0.012);
  wristGroup.add(palmAnchor);

  const fingerSpecs = [
    { r: 0.0114, pLen: 0.043, dLen: 0.036, z: 0.035, y: -0.104, curl: 0.22 },
    { r: 0.012, pLen: 0.048, dLen: 0.04, z: 0.011, y: -0.109, curl: 0.28 },
    { r: 0.0112, pLen: 0.045, dLen: 0.037, z: -0.013, y: -0.105, curl: 0.34 },
    { r: 0.0098, pLen: 0.035, dLen: 0.03, z: -0.035, y: -0.097, curl: 0.4 },
  ];

  const fingers: FingerRig[] = [];
  for (const f of fingerSpecs) {
    const proximal = new THREE.Group();
    proximal.position.set(0, f.y, f.z);
    proximal.rotation.z = side * -f.curl;
    wristGroup.add(proximal);

    const pGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -f.pLen - f.r * 0.55, rx: f.r * 0.68, rz: f.r * 0.7 },
          { y: -f.pLen, rx: f.r * 0.94, rz: f.r * 0.96 },
          { y: -f.pLen * 0.56, rx: f.r * 0.93, rz: f.r * 0.95 },
          { y: -f.pLen * 0.16, rx: f.r * 1.04, rz: f.r * 1.05 },
          { y: 0.004, rx: f.r * 0.98, rz: f.r * 1.02 },
          { y: 0.018, rx: f.r * 0.72, rz: f.r * 0.74 },
        ],
        18,
      ),
    );
    const pSeg = new THREE.Mesh(pGeo, matSkin);
    pSeg.castShadow = true;
    pSeg.receiveShadow = true;
    proximal.add(pSeg);

    const distal = new THREE.Group();
    distal.position.set(0, -f.pLen, 0);
    distal.rotation.z = side * -(f.curl * 0.9);
    proximal.add(distal);

    const dGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -f.dLen * 1.05, rx: f.r * 0.26, rz: f.r * 0.32 },
          { y: -f.dLen * 0.98, rx: f.r * 0.56, rz: f.r * 0.66 },
          { y: -f.dLen * 0.8, rx: f.r * 0.76, rz: f.r * 0.84 },
          { y: -f.dLen * 0.44, rx: f.r * 0.87, rz: f.r * 0.9 },
          { y: 0, rx: f.r * 0.94, rz: f.r * 0.96 },
          { y: f.r * 0.58, rx: f.r * 0.68, rz: f.r * 0.7 },
        ],
        18,
      ),
    );
    const dSeg = new THREE.Mesh(dGeo, matSkin);
    dSeg.castShadow = true;
    dSeg.receiveShadow = true;
    distal.add(dSeg);

    fingers.push({ proximal, distal, baseCurl: f.curl });
  }

  const thumbBase = new THREE.Group();
  const restRotX = 0.5;
  const restRotY = side * 0.14;
  const restRotZ = side * -0.18;
  thumbBase.position.set(-side * 0.011, -0.044, 0.04);
  thumbBase.rotation.set(restRotX, restRotY, restRotZ);
  wristGroup.add(thumbBase);

  const tProxGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.048, rx: 0.01, rz: 0.0108 },
        { y: -0.038, rx: 0.0138, rz: 0.0146 },
        { y: -0.018, rx: 0.0155, rz: 0.0168 },
        { y: 0.004, rx: 0.0168, rz: 0.0188 },
        { y: 0.02, rx: 0.013, rz: 0.0145 },
      ],
      18,
    ),
  );
  const tProx = new THREE.Mesh(tProxGeo, matSkin);
  tProx.castShadow = true;
  tProx.receiveShadow = true;
  thumbBase.add(tProx);

  const thumbDistal = new THREE.Group();
  thumbDistal.position.set(0, -0.038, 0);
  thumbDistal.rotation.z = side * -0.22;
  thumbBase.add(thumbDistal);

  const tDistGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.041, rx: 0.0042, rz: 0.0056 },
        { y: -0.036, rx: 0.0086, rz: 0.0104 },
        { y: -0.024, rx: 0.0116, rz: 0.0132 },
        { y: -0.008, rx: 0.013, rz: 0.0142 },
        { y: 0, rx: 0.0138, rz: 0.0146 },
        { y: 0.01, rx: 0.01, rz: 0.0108 },
      ],
      18,
    ),
  );
  const tDist = new THREE.Mesh(tDistGeo, matSkin);
  tDist.castShadow = true;
  tDist.receiveShadow = true;
  thumbDistal.add(tDist);

  return {
    wristGroup,
    palmAnchor,
    side,
    fingers,
    thumb: { base: thumbBase, distal: thumbDistal, restRotX, restRotY, restRotZ },
  };
}

export function poseHandAndWrist(
  hand: HandRig | undefined,
  style: HandGripStyle,
  dt: number,
  triggerPull = 0,
  sway = 0,
): void {
  if (!hand) return;
  const s = hand.side;
  const k = 1 - Math.exp(-18 * Math.min(dt, 0.05));

  let wristX = sway * 0.06;
  let wristY = s * -0.18;
  let wristZ = s * (0.04 + sway * 0.05);

  let c0 = hand.fingers[0]?.baseCurl ?? 0.14;
  let c1 = hand.fingers[1]?.baseCurl ?? 0.19;
  let c2 = hand.fingers[2]?.baseCurl ?? 0.24;
  let c3 = hand.fingers[3]?.baseCurl ?? 0.3;
  let dMult = 0.9;
  let tRotX = hand.thumb.restRotX;
  let tRotY = hand.thumb.restRotY;
  let tCurl = 0.18;
  let tDist = 0.22;

  if (style === 'wave') {
    wristX = -0.04;
    wristY = s * 0.24;
    wristZ = s * (0.08 + Math.sin(sway * 1.6) * 0.28);
    c0 = 0.04 + Math.sin(sway * 1.6) * 0.03;
    c1 = 0.06 + Math.sin(sway * 1.6 - 0.2) * 0.04;
    c2 = 0.08 + Math.sin(sway * 1.6 - 0.4) * 0.04;
    c3 = 0.10 + Math.sin(sway * 1.6 - 0.6) * 0.04;
    dMult = 0.55;
    tRotX = 0.32;
    tRotY = s * 0.12;
    tCurl = 0.08;
    tDist = 0.1;
  } else if (style === 'oneHand') {
    wristX = -0.1 + sway * 0.08;
    wristY = s * -0.06;
    wristZ = s * -0.06;
    c0 = 1.06;
    c1 = 1.14;
    c2 = 1.18;
    c3 = 1.22;
    dMult = 1.06;
    tRotX = 0.24;
    tRotY = s * 0.48;
    tCurl = 0.74;
    tDist = 0.58;
  } else if (style === 'pistol') {
    wristX = -0.04 + sway * 0.14;
    wristY = s * -0.02;
    wristZ = s * -0.04;
    c0 = 0.54 + triggerPull * 0.46;
    c1 = 1.12;
    c2 = 1.18;
    c3 = 1.22;
    dMult = 1.05;
    tRotX = 0.28;
    tRotY = s * 0.42;
    tCurl = 0.58;
    tDist = 0.36;
  } else if (style === 'twoHandRifle') {
    wristX = -0.04 + sway * 0.1;
    wristY = s * -0.02;
    wristZ = s * -0.03;
    c0 = 0.5 + triggerPull * 0.48;
    c1 = 1.1;
    c2 = 1.16;
    c3 = 1.2;
    dMult = 1.05;
    tRotX = 0.26;
    tRotY = s * 0.44;
    tCurl = 0.64;
    tDist = 0.44;
  } else if (style === 'twoHandSupport') {
    // Support hand cradling rifle handguard or hoe shaft cleanly from beneath/side
    wristX = 0.14 + sway * 0.06;
    wristY = s * 0.08;
    wristZ = s * -0.24;
    c0 = 0.88;
    c1 = 0.96;
    c2 = 1.02;
    c3 = 1.08;
    dMult = 0.98;
    tRotX = 0.22;
    tRotY = s * 0.32;
    tCurl = 0.56;
    tDist = 0.38;
  } else if (style === 'twoHandTool') {
    wristX = -0.12 + sway * 0.08;
    wristY = s * -0.05;
    wristZ = s * -0.08;
    c0 = 1.1;
    c1 = 1.16;
    c2 = 1.2;
    c3 = 1.24;
    dMult = 1.08;
    tRotX = 0.2;
    tRotY = s * 0.52;
    tCurl = 0.8;
    tDist = 0.64;
  } else if (style === 'handlebar') {
    wristX = -0.18;
    wristY = s * -0.1;
    wristZ = s * -0.22;
    c0 = 1.02;
    c1 = 1.06;
    c2 = 1.1;
    c3 = 1.14;
    dMult = 1.02;
    tRotX = 0.26;
    tRotY = s * 0.46;
    tCurl = 0.68;
    tDist = 0.52;
  } else if (style === 'remote') {
    wristX = -0.08;
    wristY = s * -0.12;
    wristZ = s * -0.18;
    c0 = 0.48 + triggerPull * 0.25;
    c1 = 0.96;
    c2 = 1.04;
    c3 = 1.1;
    dMult = 0.98;
    tRotX = 0.14;
    tRotY = s * 0.24;
    tCurl = 0.38 + sway * 0.14;
    tDist = 0.3;
  } else if (style === 'punch') {
    wristX = 0.02;
    wristY = s * -0.04;
    wristZ = s * -0.04;
    c0 = 1.34;
    c1 = 1.38;
    c2 = 1.40;
    c3 = 1.40;
    dMult = 1.18;
    tRotX = 0.18;
    tRotY = s * 0.64;
    tCurl = 0.94;
    tDist = 0.86;
  } else if (style === 'sprint') {
    wristX = -0.06 + sway * 0.14;
    wristY = s * -0.18;
    wristZ = s * (-0.02 + sway * 0.04);
    c0 = 0.44;
    c1 = 0.56;
    c2 = 0.66;
    c3 = 0.74;
    dMult = 0.85;
    tRotX = 0.36;
    tRotY = s * 0.24;
    tCurl = 0.34;
    tDist = 0.26;
  } else if (style === 'point') {
    wristX = -0.06;
    wristY = s * -0.06;
    wristZ = s * 0.04;
    c0 = 0.02;
    c1 = 1.24;
    c2 = 1.28;
    c3 = 1.32;
    dMult = 1.08;
    tRotX = 0.2;
    tRotY = s * 0.45;
    tCurl = 0.72;
    tDist = 0.6;
  } else if (style === 'coverMouth') {
    wristX = -0.1 + sway * 0.04;
    wristY = s * -0.95;
    wristZ = s * 0.08;
    c0 = 0.22;
    c1 = 0.28;
    c2 = 0.34;
    c3 = 0.4;
    dMult = 0.75;
    tRotX = 0.36;
    tRotY = s * 0.12;
    tCurl = 0.2;
    tDist = 0.22;
  } else if (style === 'scratch') {
    const sc = Math.sin(sway * 3.2) * 0.24;
    wristX = -0.16 + sc * 0.22;
    wristY = s * -0.82;
    wristZ = s * (0.14 + sc * 0.08);
    c0 = 0.62 + sc * 0.5;
    c1 = 0.68 - sc * 0.4;
    c2 = 0.72 + sc * 0.5;
    c3 = 0.76 - sc * 0.4;
    dMult = 0.96;
    tRotX = 0.32;
    tRotY = s * 0.24;
    tCurl = 0.36;
    tDist = 0.34;
  } else if (style === 'facepalm') {
    wristX = -0.08 + sway * 0.05;
    wristY = s * -0.92;
    wristZ = s * 0.06;
    c0 = 0.16;
    c1 = 0.2;
    c2 = 0.24;
    c3 = 0.28;
    dMult = 0.72;
    tRotX = 0.34;
    tRotY = s * 0.1;
    tCurl = 0.16;
    tDist = 0.18;
  } else if (style === 'openReach') {
    wristX = 0.22;
    wristY = s * 0.18;
    wristZ = s * -0.08;
    c0 = 0.10;
    c1 = 0.12;
    c2 = 0.14;
    c3 = 0.16;
    dMult = 0.68;
    tRotX = 0.38;
    tRotY = s * 0.14;
    tCurl = 0.12;
    tDist = 0.14;
  }

  hand.wristGroup.rotation.x = THREE.MathUtils.lerp(hand.wristGroup.rotation.x, wristX, k);
  hand.wristGroup.rotation.y = THREE.MathUtils.lerp(hand.wristGroup.rotation.y, wristY, k);
  hand.wristGroup.rotation.z = THREE.MathUtils.lerp(hand.wristGroup.rotation.z, wristZ, k);

  const curls = [c0, c1, c2, c3];
  for (let i = 0; i < hand.fingers.length; i++) {
    const f = hand.fingers[i];
    const c = curls[i] ?? f.baseCurl;
    const pTarget = s * -c;
    const dTarget = s * -(c * dMult);
    f.proximal.rotation.z = THREE.MathUtils.lerp(f.proximal.rotation.z, pTarget, k);
    f.distal.rotation.z = THREE.MathUtils.lerp(f.distal.rotation.z, dTarget, k);
  }

  hand.thumb.base.rotation.x = THREE.MathUtils.lerp(hand.thumb.base.rotation.x, tRotX, k);
  hand.thumb.base.rotation.y = THREE.MathUtils.lerp(hand.thumb.base.rotation.y, tRotY, k);
  hand.thumb.base.rotation.z = THREE.MathUtils.lerp(hand.thumb.base.rotation.z, s * -tCurl, k);
  hand.thumb.distal.rotation.z = THREE.MathUtils.lerp(hand.thumb.distal.rotation.z, s * -tDist, k);
}

const _ikShoulderPos = new THREE.Vector3();
const _ikU0Hat = new THREE.Vector3();
const _ikP0Hat = new THREE.Vector3();
const _ikDelta = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikPerp = new THREE.Vector3();
const _ikElbowDir = new THREE.Vector3();
const _ikElbowPos = new THREE.Vector3();
const _ikForearmDir = new THREE.Vector3();
const _ikCurX = new THREE.Vector3();
const _ikDesiredX = new THREE.Vector3();
const _ikCross = new THREE.Vector3();
const _ikQAlign = new THREE.Quaternion();
const _ikQTwist = new THREE.Quaternion();
const _ikQShoulder = new THREE.Quaternion();
const _ikQElbow = new THREE.Quaternion();
const _ikEulerS = new THREE.Euler(0, 0, 0, 'XYZ');
const _ikEulerE = new THREE.Euler(0, 0, 0, 'XYZ');
const _ikLocalX = new THREE.Vector3(1, 0, 0);

/**
 * Analytic 2-bone arm IK solver operating strictly in `spineGroup` local space.
 * Aligns `hand.palmAnchor` (or wrist fallback) onto `targetInSpine` with natural downward/outward elbow pole.
 */
export function solveTwoBoneArmIK(opts: {
  shoulderGroup: THREE.Group;
  elbowGroup: THREE.Group;
  hand?: HandRig;
  side: 1 | -1;
  targetInSpine: THREE.Vector3;
  dt: number;
  blend?: number;
}): void {
  const { shoulderGroup, elbowGroup, hand, side, targetInSpine, dt, blend = 1 } = opts;
  if (blend <= 0.001) return;

  _ikShoulderPos.copy(shoulderGroup.position);
  _ikU0Hat.copy(elbowGroup.position);
  const upperLen = _ikU0Hat.length();
  if (upperLen < 0.05) return;
  _ikU0Hat.divideScalar(upperLen);

  if (hand) {
    // Compute rest palm offset in elbow local space
    _ikP0Hat.copy(hand.palmAnchor.position).multiplyScalar(hand.wristGroup.scale.x || 1);
    _ikP0Hat.applyAxisAngle(_ikLocalX, 0);
    // Apply wrist rest Y rotation
    const wy = hand.wristGroup.rotation.y;
    const cw = Math.cos(wy);
    const sw = Math.sin(wy);
    const px = _ikP0Hat.x * cw + _ikP0Hat.z * sw;
    const pz = -_ikP0Hat.x * sw + _ikP0Hat.z * cw;
    _ikP0Hat.set(px, _ikP0Hat.y, pz).add(hand.wristGroup.position);
  } else {
    _ikP0Hat.set(0, -upperLen * 0.9, 0.01);
  }
  const lowerLen = _ikP0Hat.length();
  if (lowerLen < 0.05) return;
  _ikP0Hat.divideScalar(lowerLen);

  _ikDelta.copy(targetInSpine).sub(_ikShoulderPos);
  const rawDist = _ikDelta.length();
  if (rawDist < 0.05) return;
  const minReach = Math.abs(upperLen - lowerLen) + 0.04;
  const maxReach = (upperLen + lowerLen) * 0.985;
  const dist = THREE.MathUtils.clamp(rawDist, minReach, maxReach);
  _ikDir.copy(_ikDelta).divideScalar(rawDist);

  const cosAlpha = THREE.MathUtils.clamp(
    (upperLen * upperLen + dist * dist - lowerLen * lowerLen) / (2 * upperLen * dist),
    -1,
    1,
  );
  const alpha = Math.acos(cosAlpha);

  // Natural anatomical elbow pole: downward, slightly outward, and slightly backward
  _ikPole.set(side * 0.42, -0.84, -0.34).normalize();
  _ikPerp.copy(_ikPole).addScaledVector(_ikDir, -_ikPole.dot(_ikDir));
  if (_ikPerp.lengthSq() < 1e-5) {
    _ikPerp.set(side, -0.2, 0);
  }
  _ikPerp.normalize();

  _ikElbowDir
    .copy(_ikDir)
    .multiplyScalar(Math.cos(alpha))
    .addScaledVector(_ikPerp, Math.sin(alpha))
    .normalize();
  _ikElbowPos.copy(_ikShoulderPos).addScaledVector(_ikElbowDir, upperLen);
  _ikForearmDir.copy(_ikDir).multiplyScalar(dist).add(_ikShoulderPos).sub(_ikElbowPos).normalize();

  _ikQAlign.setFromUnitVectors(_ikU0Hat, _ikElbowDir);
  _ikCurX.copy(_ikLocalX).applyQuaternion(_ikQAlign);
  _ikCurX.addScaledVector(_ikElbowDir, -_ikCurX.dot(_ikElbowDir));
  if (_ikCurX.lengthSq() > 1e-5) _ikCurX.normalize();

  _ikDesiredX.copy(_ikForearmDir).cross(_ikElbowDir);
  if (_ikDesiredX.lengthSq() > 1e-5) {
    _ikDesiredX.normalize();
    const cosT = THREE.MathUtils.clamp(_ikCurX.dot(_ikDesiredX), -1, 1);
    _ikCross.copy(_ikCurX).cross(_ikDesiredX);
    const sinT = _ikCross.dot(_ikElbowDir);
    const twist = Math.atan2(sinT, cosT);
    _ikQTwist.setFromAxisAngle(_ikElbowDir, twist);
    _ikQShoulder.multiplyQuaternions(_ikQTwist, _ikQAlign);
  } else {
    _ikQShoulder.copy(_ikQAlign);
  }

  // Transform desired forearm direction into shoulder-local space to solve elbow joint cleanly
  _ikForearmDir.applyQuaternion(_ikQAlign.copy(_ikQShoulder).invert()).normalize();
  _ikQElbow.setFromUnitVectors(_ikP0Hat, _ikForearmDir);

  _ikEulerS.setFromQuaternion(_ikQShoulder, 'XYZ');
  _ikEulerE.setFromQuaternion(_ikQElbow, 'XYZ');

  const k = blend * (1 - Math.exp(-22 * Math.min(dt, 0.05)));
  shoulderGroup.rotation.x = THREE.MathUtils.lerp(shoulderGroup.rotation.x, _ikEulerS.x, k);
  shoulderGroup.rotation.y = THREE.MathUtils.lerp(shoulderGroup.rotation.y, _ikEulerS.y, k);
  shoulderGroup.rotation.z = THREE.MathUtils.lerp(shoulderGroup.rotation.z, _ikEulerS.z, k);
  elbowGroup.rotation.x = THREE.MathUtils.lerp(elbowGroup.rotation.x, _ikEulerE.x, k);
  elbowGroup.rotation.y = THREE.MathUtils.lerp(elbowGroup.rotation.y, _ikEulerE.y, k);
  elbowGroup.rotation.z = THREE.MathUtils.lerp(elbowGroup.rotation.z, _ikEulerE.z, k);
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
