import * as THREE from 'three';
import type { ProceduralSurfaceMapSet } from '../../rendering/proceduralMaps';
import {
  buildSculptedHand,
  createDomeSleeveGeometry,
  createDrapedTrouserGeometry,
  createTailoredCollarGeometry,
  createTorsoBandGeometry,
  createTorsoLoftGeometry,
  type SecondarySpringState,
} from '../shared/smoothHelpers';
import {
  getDetailedIrisTexture,
  getNeutralMicroMap,
  getSoftBlushAlphaMap,
} from '../shared/castSharedHelpers';

export interface SmoothBayuOptions {
  root: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  surfaceMaps: ProceduralSurfaceMapSet;
  erbeaLogoTex: THREE.Texture;
  erbeaBackTex: THREE.Texture;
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
 * Single source of truth evaluating a point on the structured adult male skull
 * (unscaled height ~0.75, width ~0.58, depth ~0.68).
 */
function evalAdultHeadPoint(nx: number, ny: number, nz: number, radius = 0.36): [number, number, number] {
  let x = nx * radius;
  let y = ny * radius;
  let z = nz * radius;

  // Lean sculpted masculine cranium proportions
  x *= 0.8;
  y *= 1.04;
  z *= 0.95;

  // Flat refined mid-cheeks + crisp jawline & balanced chin
  if (ny < 0.08 && ny > -0.45) {
    const cheekSlim = Math.exp(-Math.pow((ny + 0.16) / 0.2, 2)) * (nz > -0.1 ? 1 : 0.4);
    x *= 1 - cheekSlim * 0.036;
  }
  if (ny < 0.05) {
    const tLow = THREE.MathUtils.clamp((0.05 - ny) / 1.05, 0, 1);
    const jawCorner = Math.exp(-Math.pow((ny + 0.48) / 0.18, 2)) * (nz > -0.2 ? 1 : 0.35);
    x *= 1 + jawCorner * 0.044 - Math.pow(tLow, 1.35) * 0.29;
    if (ny < -0.76 && nz > 0.0) {
      y += (ny + 0.76) * 0.042;
      z += 0.02 * Math.max(0, 1 - Math.abs(nx) * 1.25);
    }
    if (nz > 0.15) {
      z += Math.exp(-Math.pow((ny + 0.72) / 0.22, 2)) * Math.exp(-Math.pow(nx / 0.44, 2)) * 0.024;
    }
  }

  // Subtle masculine brow ridge & gentle eye-socket recess
  if (nz > 0.3) {
    const brow = Math.exp(-Math.pow((ny - 0.18) / 0.14, 2)) * Math.exp(-Math.pow(nx / 0.68, 2));
    z += brow * 0.017;
    const facePlane = Math.exp(-Math.pow((ny + 0.08) / 0.5, 2)) * Math.exp(-Math.pow(nx / 0.72, 2));
    z -= facePlane * 0.008;
    const lEye = Math.exp(-Math.pow((nx - 0.34) / 0.2, 2)) * Math.exp(-Math.pow((ny - 0.02) / 0.15, 2));
    const rEye = Math.exp(-Math.pow((nx + 0.34) / 0.2, 2)) * Math.exp(-Math.pow((ny - 0.02) / 0.15, 2));
    z -= (lEye + rEye) * 0.012;
  }

  // Flat athletic temples/sides
  if (Math.abs(nx) > 0.65 && ny > -0.25 && ny < 0.55) {
    x *= 0.96;
  }

  // Crisp crown rounding
  if (ny > 0.55) {
    const tTop = (ny - 0.55) / 0.45;
    z -= tTop * 0.012;
  }

  return [x, y, z];
}

function createAdultHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.36, 40, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / 0.36;
    const ny = pos.getY(i) / 0.36;
    const nz = pos.getZ(i) / 0.36;
    const [x, y, z] = evalAdultHeadPoint(nx, ny, nz, 0.36);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Natural athletic male torso loft with true V-taper (trim waist -> broad chest/shoulders),
 * subtle human S-curve posture (lumbar curve in, thoracic curve out), pec contour, and trapezius slope.
 */
const ATHLETIC_TORSO_LEVELS = [
  // [y, halfWidth, halfDepth, superPower, zSpineOffset]
  // True organic oval exponents (p ~ 1.94..2.05) eliminate boxy squircle waist & shoulder corners!
  [-0.068, 0.326, 0.184, 2.02, 0.002], // tucked deeply inside pelvis so tilt/twist never opens a gap
  [-0.015, 0.346, 0.195, 2.04, 0.003], // smooth overlap wrapping belt top edge (zero shelf!)
  [0.01, 0.348, 0.197, 2.05, 0.004], // clean relaxed hem clearing belt smoothly
  [0.14, 0.336, 0.19, 2.05, 0.011], // subtle lower waist taper (lumbar curve)
  [0.3, 0.354, 0.201, 2.04, 0.008], // mid abdomen
  [0.39, 0.378, 0.212, 2.02, 0.005], // smooth transition into lower chest/back
  [0.48, 0.402, 0.223, 2.0, 0.001], // lower ribcage expanding into lats
  [0.54, 0.42, 0.23, 1.98, -0.002], // mid chest / mid upper back
  [0.6, 0.436, 0.235, 1.96, -0.005], // smooth organic chest fullness
  [0.665, 0.43, 0.228, 1.95, -0.009], // gentle rounded upper chest / shoulder curve
  [0.725, 0.398, 0.212, 1.94, -0.012], // softly sloped shoulder dome
  [0.775, 0.328, 0.191, 1.94, -0.012], // smooth trapezius slope
  [0.81, 0.236, 0.167, 1.94, -0.01], // curving into collar base
  [0.83, 0.168, 0.146, 1.94, -0.008], // natural crewneck opening
] as const;

function evalTorsoRingPoint(r: number, a: number): { x: number; y: number; z: number } {
  const [y, rx, rz, p, zOff] = ATHLETIC_TORSO_LEVELS[r];
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx;
  const z = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rz;

  // Subtle anatomical chest (pec) fullness & soft mid-back shoulder-blade fullness
  const chest =
    z > 0 && y > 0.42 && y < 0.82
      ? Math.sin(((y - 0.42) / 0.4) * Math.PI) * 0.018 * Math.pow(sa, 2)
      : 0;
  const scapulae =
    z < 0 && y > 0.48 && y < 0.82
      ? Math.sin(((y - 0.48) / 0.34) * Math.PI) * 0.012 * Math.pow(Math.abs(ca), 0.7) * Math.pow(sa, 2)
      : 0;

  return { x, y, z: z + zOff + chest - scapulae };
}

function createAthleticTorsoGeometry(): THREE.BufferGeometry {
  return createTorsoLoftGeometry(ATHLETIC_TORSO_LEVELS, 48, {
    kind: 'tee',
    foldAmp: 0.0038,
    collarDip: 0.017,
    armholeInset: 0.004,
    hemFlare: 0.0025,
  });
}

/**
 * Open-ended elliptical cuff/hem band with zero flat disc end-caps.
 */
function createOpenBandGeometry(
  yBot: number,
  yTop: number,
  rxBot: number,
  rzBot: number,
  rxTop: number,
  rzTop: number,
  segs = 32,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < 2; r++) {
    const y = r === 0 ? yBot : yTop;
    const rx = r === 0 ? rxBot : rxTop;
    const rz = r === 0 ? rzBot : rzTop;
    const v = r;
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      positions.push(Math.cos(a) * rx, y, Math.sin(a) * rz);
      uvs.push(u, v);
    }
  }

  for (let s = 0; s < segs; s++) {
    const a = s;
    const b = a + 1;
    const c = a + segs + 1;
    const d = c + 1;
    indices.push(a, d, b, a, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Single continuous tailored trouser hip block transitioning smoothly from one
 * crisp waistband oval into two figure-8 leg openings (zero intersecting brief/kolor seam).
 */
function createTrouserHipBlockGeometry(
  levels: Array<{ y: number; cx: number; rx: number; rz: number; k: number; zOff: number }>,
  segs = 64,
): THREE.BufferGeometry {
  const smin = (a: number, b: number, k: number) => {
    if (k <= 1e-6) return Math.min(a, b);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };

  const evalSdf = (
    x: number,
    z: number,
    cx: number,
    rx: number,
    rz: number,
    k: number,
  ) => {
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

/**
 * Evaluates the exact torso surface Z at world (x, y) by matching the loft mesh interpolation.
 */
function evalTorsoSurfaceZ(targetX: number, targetY: number, isFront: boolean): number {
  const maxRow = ATHLETIC_TORSO_LEVELS.length - 1;
  const clampedY = THREE.MathUtils.clamp(
    targetY,
    ATHLETIC_TORSO_LEVELS[0][0],
    ATHLETIC_TORSO_LEVELS[maxRow][0],
  );
  let r = 0;
  while (r < maxRow - 1 && ATHLETIC_TORSO_LEVELS[r + 1][0] < clampedY) {
    r++;
  }
  const y0 = ATHLETIC_TORSO_LEVELS[r][0];
  const y1 = ATHLETIC_TORSO_LEVELS[r + 1][0];
  const t = y1 > y0 ? (clampedY - y0) / (y1 - y0) : 0;

  let lo = isFront ? 0 : Math.PI;
  let hi = isFront ? Math.PI : Math.PI * 2;
  for (let iter = 0; iter < 16; iter++) {
    const mid = (lo + hi) * 0.5;
    const p0 = evalTorsoRingPoint(r, mid);
    const p1 = evalTorsoRingPoint(r + 1, mid);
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
  const p0 = evalTorsoRingPoint(r, finalA);
  const p1 = evalTorsoRingPoint(r + 1, finalA);
  return p0.z + (p1.z - p0.z) * t;
}

/**
 * Generates a 2D-conformal print plane wrapped directly over Bayu's exact torso loft
 * along both X and Y, pushed slightly outward along its normals so zero edges float or sink.
 */
function createTorsoConformalPrintGeometry(
  width: number,
  height: number,
  centerY: number,
  isFront: boolean,
  offset = 0.0032,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 28, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const wx = isFront ? lx : -lx;
    const wy = centerY + ly;
    const wz = evalTorsoSurfaceZ(wx, wy, isFront);
    pos.setZ(i, isFront ? wz : -wz);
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
 * Anatomical contoured limb geometry with front/back Z bias (e.g., thigh quadriceps,
 * calf gastrocnemius, or tapered forearm muscle bellies).
 */
function createContouredLimbGeometry(
  rings: Array<{ y: number; rx: number; rz: number; zOff?: number; xOff?: number }>,
  segs = 24,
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

/**
 * Clean sculpted adult sneaker sole shape (aligned to +Z forward after rotateX(-PI/2)).
 */
function createAdultSneakerSoleShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.106, 0.135);
  s.quadraticCurveTo(-0.112, -0.02, -0.122, -0.145);
  s.quadraticCurveTo(-0.118, -0.325, 0, -0.338);
  s.quadraticCurveTo(0.118, -0.325, 0.122, -0.145);
  s.quadraticCurveTo(0.112, -0.02, 0.106, 0.135);
  s.quadraticCurveTo(0.098, 0.212, 0, 0.212);
  s.quadraticCurveTo(-0.098, 0.212, -0.106, 0.135);
  return s;
}

/**
 * Crisp adult male two-block undercut hairline height around azimuth theta
 * (0 = front forehead, ±1.24 = sideburns, ±1.66 = ear arch, PI = nape).
 */
function evalHairlineNy(theta: number): number {
  const wrapped = Math.atan2(Math.sin(theta), Math.cos(theta));
  const a = Math.abs(wrapped);
  const frontMask = 1 - THREE.MathUtils.smoothstep(a, 0.55, 1.95);
  let ny = THREE.MathUtils.lerp(-0.44, 0.5, frontMask);

  // Clean masculine temple framing
  ny += Math.exp(-Math.pow((a - 0.62) / 0.22, 2)) * 0.055;
  // Tapered sideburn right in front of the ear
  ny -= Math.exp(-Math.pow((a - 1.24) / 0.16, 2)) * 0.19;
  // Tight crisp arch over the ear rim
  ny += Math.exp(-Math.pow((a - 1.66) / 0.24, 2)) * 0.61;
  // Gentle center widow's-peak curve
  ny -= Math.exp(-Math.pow(a / 0.28, 2)) * 0.02;

  return THREE.MathUtils.clamp(ny, -0.46, 0.62);
}

/**
 * Evaluates a point on the tapered two-block under-cap (clean close fade on sides & nape,
 * fuller base cushion on top crown so the layered comma-hair locks sit seamlessly with volume).
 */
function evalHairSurfacePoint(
  theta: number,
  v: number,
): { pos: [number, number, number]; partGroove: number; crest: number; thickness: number } {
  const nyBot = evalHairlineNy(theta);
  const ny = THREE.MathUtils.lerp(nyBot, 1.0, v);
  const rHoriz = Math.sqrt(Math.max(0, 1 - ny * ny));
  const nx = Math.sin(theta) * rHoriz;
  const nz = Math.cos(theta) * rHoriz;

  const [bx, by, bz] = evalAdultHeadPoint(nx, ny, nz, 0.36);

  const rootBlend = THREE.MathUtils.smoothstep(v, 0.0, 0.12);
  const topFactor = THREE.MathUtils.smoothstep(ny, 0.28, 0.72);
  const sideFactor = Math.abs(nx) * (1 - topFactor);

  // Subtle off-center part favoring stylish 6:4 / 7:3 Jakarta two-block comma split
  const partNx = -0.24 - (nz - 0.1) * 0.06;
  const dPart = nx - partNx;
  const partActive = THREE.MathUtils.smoothstep(nz, -0.15, 0.18) * THREE.MathUtils.smoothstep(ny, 0.42, 0.6);
  const partGroove = Math.exp(-Math.pow(dPart / 0.04, 2)) * partActive;

  // Voluminous two-block crown shelf (distinct step from clean tapered sides)
  const backVolume = THREE.MathUtils.smoothstep(nz, -0.85, -0.15) * topFactor * 0.024;
  const rightOfPart = THREE.MathUtils.smoothstep(dPart, -0.02, 0.12);
  const sweptCrown = topFactor * THREE.MathUtils.lerp(0.042, 0.068, rightOfPart) + backVolume;

  // Crisp buzzed fade sides/nape
  const fadeBase = 0.01 + 0.014 * THREE.MathUtils.smoothstep(ny, -0.22, 0.4) - sideFactor * 0.004;
  const strandCoord = nz * 14 + nx * 6;
  const ridge = Math.sin(strandCoord) * 0.0022 * topFactor * (1 - partGroove) * rootBlend;
  const crest = THREE.MathUtils.clamp((Math.sin(strandCoord) + 1) * 0.5, 0, 1) * topFactor;

  const targetThickness = fadeBase + sweptCrown + ridge - partGroove * 0.024;
  const thickness = THREE.MathUtils.lerp(-0.003, Math.max(0.006, targetThickness), rootBlend);

  const len = Math.hypot(bx, by, bz) || 1;
  return {
    pos: [bx + (bx / len) * thickness, by + (by / len) * thickness, bz + (bz / len) * thickness],
    partGroove,
    crest,
    thickness,
  };
}

function createSidePartHairCapGeometry(): THREE.BufferGeometry {
  const uSegs = 64;
  const vSegs = 30;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const colSkinFade = new THREE.Color(0x4a3428);
  const colFadeDark = new THREE.Color(0x231914);
  const colEspresso = new THREE.Color(0x1b120e);
  const colHighlight = new THREE.Color(0x36261d);
  const colPartScalp = new THREE.Color(0x4a3529);
  const tmp = new THREE.Color();

  for (let r = 0; r <= vSegs; r++) {
    const v = r / vSegs;
    for (let c = 0; c <= uSegs; c++) {
      const u = c / uSegs;
      const theta = u * Math.PI * 2;
      const { pos, partGroove, crest, thickness } = evalHairSurfacePoint(theta, v);
      positions.push(pos[0], pos[1], pos[2]);
      uvs.push(u * 2, v);

      const fadeT = THREE.MathUtils.smoothstep(v, 0.0, 0.14);
      const densityT = THREE.MathUtils.smoothstep(thickness, 0.008, 0.055);
      tmp.copy(colSkinFade).lerp(colFadeDark, fadeT).lerp(colEspresso, densityT);
      tmp.lerp(colHighlight, crest * 0.25);
      if (partGroove > 0.01) {
        tmp.lerp(colPartScalp, Math.pow(partGroove, 1.8) * 0.35);
      }
      colors.push(tmp.r, tmp.g, tmp.b);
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
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculpted curved hair lock / ribbon strand in exact hair-cap coordinates
 * with controllable width, thickness, and tip taper for rich layered two-block volume.
 */
function createSculptedHairLockGeometry(
  samples: Array<{ theta: number; v: number; lift: number; fwd?: number; down?: number; w: number; h: number }>,
): THREE.BufferGeometry {
  const pts = samples.map(({ theta, v, lift, fwd = 0, down = 0 }) => {
    const { pos } = evalHairSurfacePoint(theta, v);
    const len = Math.hypot(pos[0], pos[1], pos[2]) || 1;
    return new THREE.Vector3(
      pos[0] + (pos[0] / len) * lift,
      pos[1] + (pos[1] / len) * lift - down,
      pos[2] + (pos[2] / len) * lift + fwd,
    );
  });

  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 22;
  const radialSegs = 10;
  const frames = curve.computeFrenetFrames(segs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    // Interpolate width/thickness smoothly along lock length with sharp feathered tip
    const fIdx = t * (samples.length - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(samples.length - 1, i0 + 1);
    const f = fIdx - i0;
    const baseW = THREE.MathUtils.lerp(samples[i0].w, samples[i1].w, f);
    const baseH = THREE.MathUtils.lerp(samples[i0].h, samples[i1].h, f);
    // Full mid-body tapering cleanly into feathered pointed ends
    const taper = Math.pow(Math.max(0.03, Math.sin(Math.pow(t, 0.8) * Math.PI)), 0.55);
    const rx = baseW * taper;
    const ry = baseH * taper;

    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const phi = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(phi);
      const sin = Math.sin(phi);
      positions.push(
        p.x + (cos * N.x * rx + sin * B.x * ry),
        p.y + (cos * N.y * rx + sin * B.y * ry),
        p.z + (cos * N.z * rx + sin * B.z * ry),
      );
      uvs.push(t, j / radialSegs);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = a + 1;
      const c = a + radialSegs + 1;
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
 * Straight sculpted adult male nose bridge spanning cleanly from glabella between eyes to refined tip.
 */
function createAdultNoseGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.011, -0.068),
    new THREE.Vector2(0.044, -0.056), // crisp nostril base width
    new THREE.Vector2(0.036, -0.014), // defined rounded tip
    new THREE.Vector2(0.023, 0.055), // straight slim bridge
    new THREE.Vector2(0.018, 0.112), // glabella meeting inner brows smoothly
    new THREE.Vector2(0.008, 0.132),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.scale(0.88, 1.06, 1.12);
  geo.rotateX(-0.18);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clean smooth curved adult male eyebrow matching Zezen's crisp TubeGeometry style.
 */
function createTaperedBrowGeometry(side: 1 | -1): THREE.BufferGeometry {
  // Exact skull-hugging curve matching Zezen's crisp TubeGeometry style across Bayu's brow ridge
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-side * 0.115, -0.004, 0.022),
    new THREE.Vector3(-side * 0.022, 0.014, 0.008),
    new THREE.Vector3(side * 0.062, 0.016, -0.026),
    new THREE.Vector3(side * 0.132, -0.006, -0.086),
  ]);
  return new THREE.TubeGeometry(curve, 16, 0.019, 8, false);
}

/**
 * Crisp dark upper lashline framing the calm almond eye.
 */
function createUpperLashGeometry(side: 1 | -1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-side * 0.088, 0.006, 0.01),
    new THREE.Vector3(-side * 0.032, 0.04, 0.018),
    new THREE.Vector3(side * 0.032, 0.04, 0.018),
    new THREE.Vector3(side * 0.09, 0.008, 0.008),
  ]);
  return new THREE.TubeGeometry(curve, 16, 0.0078, 8, false);
}

/**
 * Sleek, tapered, face-hugging curved adult male lip (width 1.0 to match updateRig scale.x).
 */
function createCurvedLipGeometry(isTop: boolean): THREE.BufferGeometry {
  const segs = 24;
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
      ? -Math.pow(Math.abs(x) * 2, 2) * 0.008 - Math.exp(-Math.pow(x / 0.14, 2)) * 0.003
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

export function buildSmoothBayuRigParts(opts: SmoothBayuOptions) {
  const {
    root,
    trackGeo,
    trackMat,
    surfaceMaps,
    erbeaLogoTex,
    erbeaBackTex,
    blushOpacity,
    sharedFaceMats,
  } = opts;

  // =========================================================================
  // CLEAN SATIN/MATTE PBR MATERIALS
  // =========================================================================
  const skinMicroMap = getNeutralMicroMap('skin', 2, 2);
  const cottonMicroMap = getNeutralMicroMap('cotton', 3, 3);
  const denimMicroMap = getNeutralMicroMap('denim', 3, 3);
  const hairMicroMap = getNeutralMicroMap('hair', 3, 2);

  const matSkin = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdda47d,
      map: skinMicroMap,
      normalMap: surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.095, 0.095),
      roughnessMap: surfaceMaps.skin.roughnessMap,
      roughness: 0.77,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(0xf6ccb0),
      sheenRoughness: 0.8,
      clearcoat: 0.015,
      clearcoatRoughness: 0.78,
      envMapIntensity: 0.36,
    }),
  );
  const matSkinDark = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc2855e,
      map: skinMicroMap,
      normalMap: surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.085, 0.085),
      roughnessMap: surfaceMaps.skin.roughnessMap,
      roughness: 0.8,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xe8b594),
      sheenRoughness: 0.84,
      clearcoat: 0.01,
      clearcoatRoughness: 0.82,
      envMapIntensity: 0.32,
    }),
  );
  // Multi-tone espresso hair materials with strand micro-variation & matte light roll-off
  const matHairCap = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: hairMicroMap,
      normalMap: surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughnessMap: surfaceMaps.hair.roughnessMap,
      roughness: 0.8,
      metalness: 0.0,
      sheen: 0.24,
      sheenColor: new THREE.Color(0x524036),
      sheenRoughness: 0.82,
      clearcoat: 0.02,
      clearcoatRoughness: 0.78,
      envMapIntensity: 0.4,
    }),
  );
  const matHairLockDark = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1a110d,
      map: hairMicroMap,
      normalMap: surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.3, 0.3),
      roughnessMap: surfaceMaps.hair.roughnessMap,
      roughness: 0.84,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(0x463228),
      sheenRoughness: 0.84,
      clearcoat: 0.02,
      clearcoatRoughness: 0.8,
      envMapIntensity: 0.38,
    }),
  );
  const matHairLock = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x261913,
      map: hairMicroMap,
      normalMap: surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: surfaceMaps.hair.roughnessMap,
      roughness: 0.79,
      metalness: 0.0,
      sheen: 0.26,
      sheenColor: new THREE.Color(0x5c4336),
      sheenRoughness: 0.82,
      clearcoat: 0.02,
      clearcoatRoughness: 0.78,
      envMapIntensity: 0.4,
    }),
  );
  const matHairLockHi = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x35241b,
      map: hairMicroMap,
      normalMap: surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: surfaceMaps.hair.roughnessMap,
      roughness: 0.76,
      metalness: 0.0,
      sheen: 0.28,
      sheenColor: new THREE.Color(0x6e5141),
      sheenRoughness: 0.8,
      clearcoat: 0.02,
      clearcoatRoughness: 0.76,
      envMapIntensity: 0.42,
    }),
  );
  const matTee = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x232021,
      map: cottonMicroMap,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.24,
      sheenColor: new THREE.Color(0x4a4344),
      sheenRoughness: 0.86,
      envMapIntensity: 0.38,
    }),
  );
  const matTeeDark = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x151211,
      map: cottonMicroMap,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0x3a3435),
      sheenRoughness: 0.88,
      envMapIntensity: 0.34,
    }),
  );
  const matErbeaBeige = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9c9ad,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const matErbeaPrint = trackMat(
    new THREE.MeshStandardMaterial({
      map: erbeaLogoTex,
      roughness: 0.74,
      metalness: 0.02,
      transparent: true,
      alphaTest: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const matErbeaBackPrint = trackMat(
    new THREE.MeshStandardMaterial({
      map: erbeaBackTex,
      roughness: 0.74,
      metalness: 0.02,
      transparent: true,
      alphaTest: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const matPants = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e2127,
      map: denimMicroMap,
      normalMap: surfaceMaps.denim.normalMap,
      normalScale: new THREE.Vector2(0.46, 0.46),
      roughnessMap: surfaceMaps.denim.roughnessMap,
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.3,
      sheenColor: new THREE.Color(0x525866),
      sheenRoughness: 0.78,
      envMapIntensity: 0.42,
    }),
  );
  const matPantsDark = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x14171c,
      map: denimMicroMap,
      normalMap: surfaceMaps.denim.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: surfaceMaps.denim.roughnessMap,
      roughness: 0.86,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(0x3a3f4a),
      sheenRoughness: 0.82,
      envMapIntensity: 0.38,
    }),
  );
  const matBeltLeather = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x462d1e,
      roughness: 0.56,
      metalness: 0.06,
      envMapIntensity: 0.52,
    }),
  );
  const matNecklaceBrown = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c3620,
      roughness: 0.68,
      metalness: 0.06,
      envMapIntensity: 0.48,
    }),
  );
  const matWatchGreen = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d5c40,
      roughness: 0.42,
      metalness: 0.08,
      clearcoat: 0.18,
      clearcoatRoughness: 0.38,
      envMapIntensity: 0.65,
    }),
  );
  const matWatchDial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x144f36,
      roughness: 0.12,
      metalness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.1,
    }),
  );
  const matWatchSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2c8ce,
      roughness: 0.24,
      metalness: 0.85,
      envMapIntensity: 1.25,
    }),
  );
  const matWatchHand = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2efe8,
      roughness: 0.35,
      metalness: 0.1,
    }),
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6b65c,
      roughness: 0.18,
      metalness: 0.92,
      envMapIntensity: 1.35,
    }),
  );
  const matShoeUpper = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x246a78,
      normalMap: surfaceMaps.rubber.normalMap,
      normalScale: new THREE.Vector2(0.12, 0.12),
      roughnessMap: surfaceMaps.rubber.roughnessMap,
      roughness: 0.56,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.48,
      envMapIntensity: 0.6,
    }),
  );
  const matShoeSole = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xebe8e0,
      normalMap: surfaceMaps.rubber.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughnessMap: surfaceMaps.rubber.roughnessMap,
      roughness: 0.72,
      metalness: 0.0,
      clearcoat: 0.02,
      clearcoatRoughness: 0.72,
      envMapIntensity: 0.42,
    }),
  );
  const matNose = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcf936c,
      map: skinMicroMap,
      normalMap: surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.085, 0.085),
      roughnessMap: surfaceMaps.skin.roughnessMap,
      roughness: 0.78,
      metalness: 0.0,
      sheen: 0.18,
      sheenColor: new THREE.Color(0xf0c2a4),
      sheenRoughness: 0.82,
      envMapIntensity: 0.34,
    }),
  );
  // Customizer tags (ADD, DON'T BREAK: zero visual change until customized)
  matSkin.userData.customizerSkin = 'base';
  matSkinDark.userData.customizerSkin = 'dark';
  matHairLockDark.name = 'colorCore_hair_root';
  matHairLock.name = 'colorCore_hair';
  matHairLockHi.name = 'colorCore_hair_hi';
  matTee.name = 'colorCore_top';
  matTeeDark.name = 'colorCore_top_dark';
  matPants.name = 'colorCore_bottom';
  matPantsDark.name = 'colorCore_bottom_dark';
  matShoeUpper.name = 'colorCore_shoes';
  matWatchGreen.name = 'colorCore_accent';
  matNecklaceBrown.name = 'colorCore_accent_dark';
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getDetailedIrisTexture('#4c301c', '#160d08', '#966133'),
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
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
  const matLash = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a120e,
      roughness: 0.58,
      metalness: 0.04,
    }),
  );
  const matBrow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x231610,
      roughness: 0.66,
      metalness: 0.04,
    }),
  );
  const matBlush = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd48f7c,
      alphaMap: getSoftBlushAlphaMap(),
      transparent: true,
      opacity: Math.min(0.28, blushOpacity * 0.2),
      depthWrite: false,
    }),
  );
  const matMaleLip = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa66e5c,
      map: skinMicroMap,
      roughness: 0.54,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xd19885),
      sheenRoughness: 0.68,
      envMapIntensity: 0.42,
    }),
  );

  // =========================================================================
  // 1. REALISTIC ADULT PELVIS / HIPS (y = 1.76 -> ~51% leg ratio, ~6.5 heads tall!)
  // =========================================================================
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.76, 0);
  root.add(hipsGroup);

  const pelvisGeo = trackGeo(
    createTrouserHipBlockGeometry(
      [
        { y: -0.135, cx: 0.166, rx: 0.166, rz: 0.164, k: 0.03, zOff: 0.0 }, // tucked inside wide cargo thighs
        { y: -0.105, cx: 0.164, rx: 0.183, rz: 0.182, k: 0.09, zOff: -0.002 }, // clean wide twin-leg opening
        { y: -0.055, cx: 0.128, rx: 0.22, rz: 0.18, k: 0.24, zOff: -0.004 }, // smooth baggy figure-8 rise
        { y: -0.01, cx: 0.068, rx: 0.278, rz: 0.178, k: 0.34, zOff: -0.003 }, // relaxed denim fly & seat
        { y: 0.05, cx: 0.0, rx: 0.346, rz: 0.19, k: 0.0, zOff: -0.002 }, // full straight hip line
        { y: 0.11, cx: 0.0, rx: 0.334, rz: 0.185, k: 0.0, zOff: 0.001 }, // snug waistband under belt
        { y: 0.16, cx: 0.0, rx: 0.314, rz: 0.172, k: 0.0, zOff: 0.003 }, // tucked inside torso hem
      ],
      64,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matPants);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  // Subtle vertical denim fly seam placket below the leather belt
  const flySeamGeo = trackGeo(new THREE.CapsuleGeometry(0.009, 0.072, 4, 8));
  flySeamGeo.scale(1.15, 1.0, 0.48);
  const flySeam = new THREE.Mesh(flySeamGeo, matPantsDark);
  flySeam.position.set(0, 0.024, 0.187);
  flySeam.rotation.x = -0.03;
  hipsGroup.add(flySeam);

  const beltGeo = trackGeo(new THREE.TorusGeometry(0.336, 0.014, 14, 44));
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.0, 1.45, 0.562);
  const beltMesh = new THREE.Mesh(beltGeo, matBeltLeather);
  beltMesh.position.set(0, 0.092, -0.001);
  beltMesh.castShadow = true;
  hipsGroup.add(beltMesh);

  // Gently curved beveled brushed brass buckle wrapping flush onto the leather belt
  const buckleShape = new THREE.Shape();
  const bw = 0.052;
  const bh = 0.034;
  const br = 0.01;
  buckleShape.moveTo(-bw + br, -bh);
  buckleShape.lineTo(bw - br, -bh);
  buckleShape.quadraticCurveTo(bw, -bh, bw, -bh + br);
  buckleShape.lineTo(bw, bh - br);
  buckleShape.quadraticCurveTo(bw, bh, bw - br, bh);
  buckleShape.lineTo(-bw + br, bh);
  buckleShape.quadraticCurveTo(-bw, bh, -bw, bh - br);
  buckleShape.lineTo(-bw, -bh + br);
  buckleShape.quadraticCurveTo(-bw, -bh, -bw + br, -bh);
  const buckleGeo = trackGeo(
    new THREE.ExtrudeGeometry(buckleShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 8,
    }),
  );
  const bucklePos = buckleGeo.attributes.position;
  for (let i = 0; i < bucklePos.count; i++) {
    const bx = bucklePos.getX(i);
    bucklePos.setZ(i, bucklePos.getZ(i) - bx * bx * 1.45);
  }
  buckleGeo.computeVertexNormals();
  const buckleMesh = new THREE.Mesh(buckleGeo, matBrass);
  buckleMesh.position.set(0, 0.092, 0.199);
  buckleMesh.castShadow = true;
  hipsGroup.add(buckleMesh);

  // =========================================================================
  // 2. ATHLETIC V-TAPER ERBEA TEE + BROWN CORD NECKLACE
  // =========================================================================
  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  const torsoGeo = trackGeo(createAthleticTorsoGeometry());
  const torsoMesh = new THREE.Mesh(torsoGeo, matTee);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Crisp flat-woven ribbed hem band clearing top of leather belt & buckle cleanly
  const hemGeo = trackGeo(
    createTorsoBandGeometry(ATHLETIC_TORSO_LEVELS, 0.006, 0.044, 0.0038, 48, {
      kind: 'tee',
      foldAmp: 0.0038,
      hemFlare: 0.0025,
    }),
  );
  const hemMesh = new THREE.Mesh(hemGeo, matTeeDark);
  hemMesh.castShadow = true;
  torsoGroup.add(hemMesh);

  // Tailored flat-ribbed crewneck collar following natural collarbone dip
  const collarGeo = trackGeo(
    createTailoredCollarGeometry({
      style: 'crew',
      rx: 0.168,
      rz: 0.146,
      dipFront: 0.017,
      height: 0.022,
      thickness: 0.007,
      zOff: -0.008,
    }),
  );
  const collarMesh = new THREE.Mesh(collarGeo, matTeeDark);
  collarMesh.position.set(0, 0.818, 0);
  collarMesh.castShadow = true;
  torsoGroup.add(collarMesh);

  // Subtle beige hem tab
  const tabGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.044, 6, 10));
  tabGeo.rotateZ(Math.PI / 2);
  tabGeo.scale(1.0, 1.0, 0.45);
  const hemTab = new THREE.Mesh(tabGeo, matErbeaBeige);
  hemTab.position.set(0.24, 0.042, 0.194);
  hemTab.rotation.y = 0.35;
  torsoGroup.add(hemTab);

  // Front ERBEA Coffee Shop Logo (exact 2D conformal wrap over chest & ribcage contour)
  const logoGeo = trackGeo(createTorsoConformalPrintGeometry(0.43, 0.18, 0.54, true, 0.0032));
  const logoMesh = new THREE.Mesh(logoGeo, matErbeaPrint);
  logoMesh.position.set(0, 0.54, 0);
  logoMesh.receiveShadow = true;
  torsoGroup.add(logoMesh);

  // Back ERBEA Astronaut & Rocket Graphic (exact 2D conformal wrap over lumbar & shoulder blades)
  const backLogoGeo = trackGeo(createTorsoConformalPrintGeometry(0.39, 0.48, 0.42, false, 0.0032));
  const backLogoMesh = new THREE.Mesh(backLogoGeo, matErbeaBackPrint);
  backLogoMesh.position.set(0, 0.42, 0);
  backLogoMesh.rotation.y = Math.PI;
  backLogoMesh.receiveShadow = true;
  torsoGroup.add(backLogoMesh);

  // Brown leather cord necklace + wooden pendant sitting cleanly outside torso above ERBEA logo
  const necklaceGroup = new THREE.Group();
  necklaceGroup.name = 'BrownNecklace';
  necklaceGroup.userData.optionalAsset = 'necklace';
  const neckCordCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0.832, -0.155),
      new THREE.Vector3(0.162, 0.826, -0.01),
      new THREE.Vector3(0.125, 0.782, 0.194),
      new THREE.Vector3(0.064, 0.736, 0.228),
      new THREE.Vector3(0, 0.708, 0.246),
      new THREE.Vector3(-0.064, 0.736, 0.228),
      new THREE.Vector3(-0.125, 0.782, 0.194),
      new THREE.Vector3(-0.162, 0.826, -0.01),
    ],
    true,
  );
  const neckCordGeo = trackGeo(new THREE.TubeGeometry(neckCordCurve, 40, 0.008, 8, true));
  const neckCord = new THREE.Mesh(neckCordGeo, matNecklaceBrown);
  neckCord.castShadow = true;
  necklaceGroup.add(neckCord);

  const jumpRingGeo = trackGeo(new THREE.TorusGeometry(0.01, 0.0028, 8, 16));
  const jumpRing = new THREE.Mesh(jumpRingGeo, matBrass);
  jumpRing.position.set(0, 0.7, 0.249);
  necklaceGroup.add(jumpRing);

  const pendantGeo = trackGeo(new THREE.CapsuleGeometry(0.013, 0.023, 6, 12));
  pendantGeo.scale(0.95, 0.9, 0.52);
  const pendant = new THREE.Mesh(pendantGeo, matNecklaceBrown);
  pendant.position.set(0, 0.678, 0.252);
  pendant.castShadow = true;
  necklaceGroup.add(pendant);
  torsoGroup.add(necklaceGroup);

  // =========================================================================
  // 3. REALISTIC NECK, ADULT PROPORTIONED HEAD (0.73x) & LAYERED TWO-BLOCK COMMA HAIR
  // =========================================================================
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.805, -0.01);
  spineGroup.add(neckGroup);

  const neckGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.04, rx: 0.145, rz: 0.128, zOff: -0.005 }, // trapezius base flare
        { y: 0.04, rx: 0.114, rz: 0.112, zOff: 0.0 },
        { y: 0.11, rx: 0.102, rz: 0.104, zOff: 0.006 }, // clean relaxed neck length
        { y: 0.165, rx: 0.098, rz: 0.1, zOff: 0.01 },
      ],
      22,
    ),
  );
  const neckMesh = new THREE.Mesh(neckGeo, matSkin);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.095, 0.014);
  // Crisp realistic ~6.5-head adult male scale (head height ~0.54 vs total ~3.38)
  headGroup.scale.setScalar(0.73);
  neckGroup.add(headGroup);

  const headGeo = trackGeo(createAdultHeadGeometry());
  const headMesh = new THREE.Mesh(headGeo, matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Clean proportioned adult ears fused neatly into sides of skull
  const earGeo = trackGeo(new THREE.SphereGeometry(0.076, 16, 14));
  earGeo.scale(0.54, 1.12, 0.78);
  const earInnerGeo = trackGeo(new THREE.SphereGeometry(0.042, 12, 10));
  earInnerGeo.scale(0.42, 0.9, 0.62);
  ([1, -1] as const).forEach((side) => {
    const ear = new THREE.Mesh(earGeo, matSkin);
    ear.position.set(side * 0.27, 0.362, -0.025);
    ear.rotation.z = side * -0.08;
    ear.castShadow = true;
    headGroup.add(ear);

    const inner = new THREE.Mesh(earInnerGeo, matSkinDark);
    inner.position.set(side * 0.287, 0.362, -0.015);
    headGroup.add(inner);
  });

  // ---- STYLISH TEXTURED TWO-BLOCK / COMMA HAIR (Jakarta young-adult silhouette!) ----
  const hairGroup = new THREE.Group();
  hairGroup.name = 'TwoBlockCommaHair';
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  // 1) Tapered two-block undercut base cap hugging skull tightly at fade & nape
  const hairCapGeo = trackGeo(createSidePartHairCapGeometry());
  const hairCap = new THREE.Mesh(hairCapGeo, matHairCap);
  hairCap.castShadow = true;
  hairCap.receiveShadow = true;
  hairGroup.add(hairCap);

  // 2) Voluminous layered crown + signature comma bangs + textured back sweeps
  const hairLocks: Array<{
    mat: THREE.Material;
    samples: Array<{ theta: number; v: number; lift: number; fwd?: number; down?: number; w: number; h: number }>;
  }> = [
    // Signature main right-side COMMA BANGS (curves up from part, forward, then tucks delicately inward above brow)
    {
      mat: matHairLockHi,
      samples: [
        { theta: -0.22, v: 0.34, lift: 0.016, fwd: 0.012, w: 0.044, h: 0.026 },
        { theta: 0.02, v: 0.22, lift: 0.036, fwd: 0.044, w: 0.056, h: 0.032 },
        { theta: 0.28, v: 0.11, lift: 0.032, fwd: 0.056, down: 0.018, w: 0.048, h: 0.026 },
        { theta: 0.22, v: 0.02, lift: 0.018, fwd: 0.048, down: 0.052, w: 0.032, h: 0.018 },
        { theta: 0.08, v: 0.0, lift: 0.008, fwd: 0.036, down: 0.068, w: 0.018, h: 0.011 },
      ],
    },
    // Secondary softer inner comma strand layered right beside main sweep
    {
      mat: matHairLock,
      samples: [
        { theta: -0.18, v: 0.42, lift: 0.026, fwd: 0.008, w: 0.046, h: 0.026 },
        { theta: 0.12, v: 0.28, lift: 0.042, fwd: 0.036, w: 0.058, h: 0.032 },
        { theta: 0.44, v: 0.16, lift: 0.032, fwd: 0.042, down: 0.012, w: 0.046, h: 0.024 },
        { theta: 0.56, v: 0.08, lift: 0.016, fwd: 0.028, down: 0.038, w: 0.028, h: 0.016 },
      ],
    },
    // Outer temple feathered sweep (right side / viewer's right)
    {
      mat: matHairLockDark,
      samples: [
        { theta: 0.04, v: 0.48, lift: 0.024, w: 0.048, h: 0.028 },
        { theta: 0.42, v: 0.36, lift: 0.034, fwd: 0.014, w: 0.058, h: 0.03 },
        { theta: 0.78, v: 0.28, lift: 0.028, fwd: 0.01, down: 0.014, w: 0.048, h: 0.024 },
        { theta: 1.06, v: 0.24, lift: 0.01, down: 0.034, w: 0.026, h: 0.014 },
      ],
    },
    // Left-side curtain fringe (smaller side of 6:4 split, framing temple cleanly above brow)
    {
      mat: matHairLock,
      samples: [
        { theta: -0.28, v: 0.36, lift: 0.018, fwd: 0.014, w: 0.042, h: 0.024 },
        { theta: -0.48, v: 0.2, lift: 0.034, fwd: 0.042, w: 0.052, h: 0.028 },
        { theta: -0.68, v: 0.08, lift: 0.026, fwd: 0.038, down: 0.022, w: 0.04, h: 0.022 },
        { theta: -0.6, v: 0.0, lift: 0.01, fwd: 0.028, down: 0.05, w: 0.02, h: 0.012 },
      ],
    },
    // Left upper side-sweep layering volume
    {
      mat: matHairLockDark,
      samples: [
        { theta: -0.34, v: 0.52, lift: 0.024, w: 0.048, h: 0.028 },
        { theta: -0.72, v: 0.38, lift: 0.032, fwd: 0.012, w: 0.056, h: 0.028 },
        { theta: -1.04, v: 0.28, lift: 0.02, down: 0.018, w: 0.042, h: 0.022 },
        { theta: -1.2, v: 0.22, lift: 0.006, down: 0.036, w: 0.024, h: 0.014 },
      ],
    },
    // Top volume crest lock 1 (gives modern tall airy crown silhouette!)
    {
      mat: matHairLockHi,
      samples: [
        { theta: -0.45, v: 0.72, lift: 0.028, w: 0.052, h: 0.032 },
        { theta: -0.1, v: 0.62, lift: 0.048, fwd: 0.012, w: 0.068, h: 0.038 },
        { theta: 0.34, v: 0.56, lift: 0.046, fwd: 0.018, w: 0.064, h: 0.036 },
        { theta: 0.85, v: 0.52, lift: 0.026, w: 0.048, h: 0.026 },
      ],
    },
    // Top volume crest lock 2 (mid-crown lift)
    {
      mat: matHairLock,
      samples: [
        { theta: -1.35, v: 0.78, lift: 0.024, w: 0.052, h: 0.03 },
        { theta: -0.65, v: 0.74, lift: 0.044, w: 0.066, h: 0.036 },
        { theta: 0.12, v: 0.72, lift: 0.048, w: 0.068, h: 0.036 },
        { theta: 0.92, v: 0.68, lift: 0.034, w: 0.056, h: 0.03 },
        { theta: 1.48, v: 0.58, lift: 0.016, w: 0.038, h: 0.022 },
      ],
    },
    // Right-side textured layered over-ear volume (tucked flush against fade cap)
    {
      mat: matHairLock,
      samples: [
        { theta: 0.62, v: 0.64, lift: 0.012, w: 0.046, h: 0.022 },
        { theta: 1.08, v: 0.52, lift: 0.01, w: 0.048, h: 0.02 },
        { theta: 1.48, v: 0.44, lift: 0.004, down: 0.008, w: 0.036, h: 0.016 },
        { theta: 1.82, v: 0.38, lift: -0.004, down: 0.016, w: 0.022, h: 0.012 },
      ],
    },
    // Left-side textured layered over-ear volume (tucked flush against fade cap)
    {
      mat: matHairLock,
      samples: [
        { theta: -0.68, v: 0.64, lift: 0.012, w: 0.044, h: 0.022 },
        { theta: -1.12, v: 0.54, lift: 0.009, w: 0.046, h: 0.02 },
        { theta: -1.5, v: 0.46, lift: 0.004, down: 0.008, w: 0.036, h: 0.016 },
        { theta: -1.84, v: 0.4, lift: -0.004, down: 0.016, w: 0.022, h: 0.012 },
      ],
    },
    // Back-crown layered volume (so profile and rear views look sculpted & stylish!)
    {
      mat: matHairLockDark,
      samples: [
        { theta: 2.05, v: 0.72, lift: 0.026, w: 0.054, h: 0.03 },
        { theta: 2.65, v: 0.64, lift: 0.04, w: 0.068, h: 0.034 },
        { theta: -2.85, v: 0.56, lift: 0.034, w: 0.06, h: 0.03 },
        { theta: -2.25, v: 0.5, lift: 0.016, down: 0.016, w: 0.042, h: 0.022 },
      ],
    },
    {
      mat: matHairLockHi,
      samples: [
        { theta: 1.75, v: 0.64, lift: 0.022, w: 0.048, h: 0.026 },
        { theta: 2.38, v: 0.54, lift: 0.036, w: 0.058, h: 0.03 },
        { theta: 2.98, v: 0.46, lift: 0.028, down: 0.01, w: 0.05, h: 0.026 },
        { theta: -2.92, v: 0.42, lift: 0.014, down: 0.02, w: 0.032, h: 0.018 },
      ],
    },
    {
      mat: matHairLock,
      samples: [
        { theta: -1.8, v: 0.64, lift: 0.022, w: 0.048, h: 0.026 },
        { theta: -2.36, v: 0.52, lift: 0.034, w: 0.056, h: 0.028 },
        { theta: -2.95, v: 0.44, lift: 0.024, down: 0.012, w: 0.046, h: 0.024 },
        { theta: 2.82, v: 0.36, lift: 0.01, down: 0.022, w: 0.03, h: 0.016 },
      ],
    },
  ];

  const bangsPivot = new THREE.Group();
  bangsPivot.position.set(0, 0.22, 0.14);
  hairGroup.add(bangsPivot);

  hairLocks.forEach((lock, idx) => {
    const lockGeo = trackGeo(createSculptedHairLockGeometry(lock.samples));
    const lockMesh = new THREE.Mesh(lockGeo, lock.mat);
    lockMesh.castShadow = true;
    lockMesh.receiveShadow = true;
    if (idx < 4) {
      lockMesh.position.set(0, -0.22, -0.14);
      bangsPivot.add(lockMesh);
    } else {
      hairGroup.add(lockMesh);
    }
  });

  // =========================================================================
  // 4. STANDARD RULE-OF-FIFTHS FACE (parallel focused eyes, zero juling!)
  // =========================================================================
  const faceAnchor = new THREE.Group();
  faceAnchor.name = 'FaceAnchor';
  faceAnchor.position.set(0, 0.02, -0.012);
  faceAnchor.scale.set(0.64, 0.72, 0.64);
  headGroup.add(faceAnchor);

  const faceGroup = new THREE.Group();
  faceGroup.name = 'Face';
  faceAnchor.add(faceGroup);

  // Calibrated standard human eye size & spacing (parallel forward gaze, zero outward flare!)
  const eyeWhiteGeo = trackGeo(new THREE.SphereGeometry(0.082, 22, 16));
  eyeWhiteGeo.scale(1.12, 0.55, 0.46);
  const irisGeo = trackGeo(new THREE.SphereGeometry(0.041, 20, 14));
  irisGeo.scale(0.95, 0.96, 0.34);
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.023, 16, 14));
  pupilGeo.scale(0.95, 0.96, 0.34);
  const catchGeo = trackGeo(new THREE.SphereGeometry(0.0095, 10, 10));
  catchGeo.scale(1.0, 1.0, 0.45);
  const catchSmallGeo = trackGeo(new THREE.SphereGeometry(0.0048, 8, 8));
  catchSmallGeo.scale(1.0, 1.0, 0.45);
  const lidGeo = trackGeo(new THREE.SphereGeometry(0.086, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52));
  lidGeo.scale(1.12, 1.12, 0.5);

  const buildEye = (side: 1 | -1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = side === 1 ? 'LeftEye' : 'RightEye';
    // Rule-of-fifths spacing: center-to-center 0.336, nearly parallel forward rotation (0.035 rad)!
    eyeGroup.position.set(side * 0.168, 0.475, 0.478);
    eyeGroup.rotation.y = side * 0.035;
    faceGroup.add(eyeGroup);

    // Tight sclera offset (-0.022) so iris/pupil hug surface with zero wall-eyed parallax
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

    const lashGeo = trackGeo(createUpperLashGeometry(side));
    const lash = new THREE.Mesh(lashGeo, matLash);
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
    const lowerLid = new THREE.Mesh(lidGeo, matSkin);
    lowerLidPivot.add(lowerLid);
    lowerLidPivot.scale.y = 0.001;

    const browGroup = new THREE.Group();
    browGroup.name = side === 1 ? 'LeftBrow' : 'RightBrow';
    // Base aligns cleanly with updateRig's forced (±0.215, 0.64, 0.476); child offset aligns brow tightly over eye
    browGroup.position.set(side * 0.215, 0.64, 0.476);
    faceGroup.add(browGroup);
    const browGeo = trackGeo(createTaperedBrowGeometry(side));
    const browMesh = new THREE.Mesh(browGeo, matBrow);
    browMesh.position.set(-side * 0.044, -0.072, 0.052);
    browGroup.add(browMesh);

    return { eyeGroup, pupilGroup, upperLidPivot, lowerLidPivot, browGroup };
  };

  const leftEye = buildEye(1);
  const rightEye = buildEye(-1);

  // Straight sculpted nose bridge bridging cleanly right between the inner eye corners
  const noseGeo = trackGeo(createAdultNoseGeometry());
  const nose = new THREE.Mesh(noseGeo, matNose);
  nose.scale.set(0.98, 1.06, 1.44);
  nose.position.set(0, 0.408, 0.526);
  nose.castShadow = true;
  faceGroup.add(nose);

  // Ultra-subtle cheek warmth
  const blushGeo = trackGeo(new THREE.SphereGeometry(0.04, 12, 10));
  blushGeo.scale(1.05, 0.42, 0.14);
  const blushL = new THREE.Mesh(blushGeo, matBlush);
  blushL.position.set(0.245, 0.345, 0.44);
  blushL.rotation.y = 0.38;
  faceGroup.add(blushL);
  const blushR = new THREE.Mesh(blushGeo, matBlush);
  blushR.position.set(-0.245, 0.345, 0.44);
  blushR.rotation.y = -0.38;
  faceGroup.add(blushR);

  // Articulated mouth (aligns smoothly with updateRig's mouthY = 0.23)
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

  const lipTopGeo = trackGeo(createCurvedLipGeometry(true));
  const lipTop = new THREE.Mesh(lipTopGeo, matMaleLip);
  lipTop.position.set(0, 0.018, 0.004);
  mouthGroup.add(lipTop);

  const lipBottomGeo = trackGeo(createCurvedLipGeometry(false));
  const lipBottom = new THREE.Mesh(lipBottomGeo, matMaleLip);
  lipBottom.position.set(0, -0.018, 0.004);
  mouthGroup.add(lipBottom);

  const cornerGeo = trackGeo(new THREE.SphereGeometry(0.011, 10, 10));
  cornerGeo.scale(1.0, 0.72, 1.1);
  const mouthCornerLeft = new THREE.Group();
  mouthGroup.add(mouthCornerLeft);
  const cL = new THREE.Mesh(cornerGeo, matMaleLip);
  cL.position.z = 0.002;
  mouthCornerLeft.add(cL);

  const mouthCornerRight = new THREE.Group();
  mouthGroup.add(mouthCornerRight);
  const cR = new THREE.Mesh(cornerGeo, matMaleLip);
  cR.position.z = 0.002;
  mouthCornerRight.add(cR);

  // Groomed thin mustache hugging smoothly onto upper-lip philtrum skin
  const mustacheGroup = new THREE.Group();
  mustacheGroup.name = 'PencilMustache';
  mustacheGroup.userData.optionalAsset = 'mustache';
  faceGroup.add(mustacheGroup);
  ([1, -1] as const).forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.008, 0.296, 0.506),
      new THREE.Vector3(side * 0.06, 0.293, 0.502),
      new THREE.Vector3(side * 0.11, 0.281, 0.486),
      new THREE.Vector3(side * 0.148, 0.274, 0.465),
    ]);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 14, 0.0088, 8, false));
    mustacheGroup.add(new THREE.Mesh(tubeGeo, matBrow));
  });

  // =========================================================================
  // 5. ANATOMICAL ARMS, SCULPTED FINGERS & GREEN WRISTWATCH
  // =========================================================================
  // Single unified arm axis so shoulder, sleeve, cuff, upper arm, and elbow never kink or gap
  const ARM_TILT = 0.14;
  const ELBOW_DIST = 0.5;
  const SHOULDER_Y = 0.654;

  // Tailored t-shirt sleeve with wide soft deltoid dome blending smoothly into torso slope
  const sleeveGeo = trackGeo(
    createDomeSleeveGeometry(0.35, 0.118, 0.128, 0.158, 0.172, 0.092, 32, {
      cuffFold: true,
      creaseAmp: 0.0032,
    }),
  );
  // Open-ended sleeve cuff rib (zero flat cap disc visible inside sleeve!)
  const sleeveHemGeo = trackGeo(
    createOpenBandGeometry(-0.018, 0.012, 0.124, 0.134, 0.127, 0.137, 32),
  );

  // Tapered muscular upper arm overlapping deep inside sleeve & elbow with rounded ends
  const upperArmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.295, rx: 0.046, rz: 0.048 }, // rounded tuck inside elbow pivot
        { y: -0.268, rx: 0.068, rz: 0.07 },
        { y: -0.238, rx: 0.072, rz: 0.074 }, // elbow junction match
        { y: -0.1, rx: 0.083, rz: 0.088, zOff: 0.004 }, // subtle bicep swell
        { y: 0.06, rx: 0.088, rz: 0.092, zOff: 0.0 },
        { y: 0.21, rx: 0.082, rz: 0.086 }, // deep inside sleeve so armpit never opens
        { y: 0.265, rx: 0.056, rz: 0.06 },
      ],
      28,
    ),
  );
  const elbowCapGeo = trackGeo(new THREE.SphereGeometry(0.072, 24, 18));
  elbowCapGeo.scale(1.0, 1.08, 1.03);

  // Anatomical forearm overlapping smoothly up into elbow pivot -> sleek oval wrist
  const forearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.4, rx: 0.048, rz: 0.04 }, // slim realistic oval wrist
        { y: -0.28, rx: 0.056, rz: 0.048 },
        { y: -0.14, rx: 0.07, rz: 0.066, zOff: 0.004 }, // forearm muscle belly
        { y: -0.02, rx: 0.072, rz: 0.072 }, // smooth elbow match
        { y: 0.025, rx: 0.068, rz: 0.07 },
        { y: 0.062, rx: 0.046, rz: 0.048 }, // rounded tuck inside elbow pivot
      ],
      28,
    ),
  );

  // Sculpted hand palm + individual relaxed tapered fingers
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

  const fingerGeoIndex = trackGeo(new THREE.CapsuleGeometry(0.0125, 0.064, 6, 10));
  const fingerGeoMid = trackGeo(new THREE.CapsuleGeometry(0.013, 0.074, 6, 10));
  const fingerGeoRing = trackGeo(new THREE.CapsuleGeometry(0.0122, 0.068, 6, 10));
  const fingerGeoPinky = trackGeo(new THREE.CapsuleGeometry(0.0108, 0.052, 6, 10));
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.0165, 0.058, 8, 12));

  // Green wristwatch snugly fitted flush onto Bayu's left wrist (rx=0.0517, rz=0.0437 at y=-0.345)
  const watchStrapGeo = trackGeo(new THREE.TorusGeometry(0.049, 0.0085, 10, 28));
  watchStrapGeo.rotateX(Math.PI / 2);
  watchStrapGeo.scale(1.06, 1.32, 0.91);
  const watchCaseGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.038, 0.015, 22));
  const watchDialGeo = trackGeo(new THREE.CylinderGeometry(0.0295, 0.0295, 0.017, 22));
  const watchCrownGeo = trackGeo(new THREE.CylinderGeometry(0.0065, 0.0065, 0.011, 10));
  const watchHandHGeo = trackGeo(new THREE.BoxGeometry(0.0038, 0.0032, 0.016));
  const watchHandMGeo = trackGeo(new THREE.BoxGeometry(0.003, 0.0032, 0.023));

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    // Seated cleanly inside upper torso slope so deltoid dome merges smoothly into trapezius/chest
    shoulderGroup.position.set(side * 0.392, SHOULDER_Y, -0.008);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, matTee);
    sleeve.position.set(0, -0.006, 0);
    sleeve.rotation.z = side * ARM_TILT;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    shoulderGroup.add(sleeve);

    // Child of sleeve so cuff rib stays perfectly coaxial at all angles
    const sHem = new THREE.Mesh(sleeveHemGeo, matTeeDark);
    sHem.position.set(0, -0.336, 0);
    sleeve.add(sHem);

    if (side === 1) {
      const sTag = new THREE.Mesh(tabGeo, matErbeaBeige);
      sTag.position.set(0.123, -0.33, 0.048);
      sTag.rotation.y = Math.PI * 0.4;
      sTag.scale.setScalar(0.74);
      sleeve.add(sTag);
    }

    const upperArm = new THREE.Mesh(upperArmGeo, matSkin);
    const armMidDist = 0.25;
    upperArm.position.set(
      side * Math.sin(ARM_TILT) * armMidDist,
      -Math.cos(ARM_TILT) * armMidDist,
      0,
    );
    upperArm.rotation.z = side * ARM_TILT;
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(
      side * Math.sin(ARM_TILT) * ELBOW_DIST,
      -Math.cos(ARM_TILT) * ELBOW_DIST,
      0,
    );
    shoulderGroup.add(elbowGroup);

    const eBall = new THREE.Mesh(elbowCapGeo, matSkin);
    elbowGroup.add(eBall);

    const forearm = new THREE.Mesh(forearmGeo, matSkin);
    forearm.castShadow = true;
    forearm.receiveShadow = true;
    elbowGroup.add(forearm);

    if (side === 1) {
      const watchGroup = new THREE.Group();
      watchGroup.name = 'GreenWristwatch';
      watchGroup.userData.optionalAsset = 'watch';
      watchGroup.position.set(0, -0.345, 0);
      const strap = new THREE.Mesh(watchStrapGeo, matWatchGreen);
      strap.castShadow = true;
      watchGroup.add(strap);

      const faceGroup = new THREE.Group();
      faceGroup.position.set(0.055, 0, 0.002);
      faceGroup.rotation.z = -Math.PI / 2;
      const wCase = new THREE.Mesh(watchCaseGeo, matWatchSteel);
      wCase.castShadow = true;
      faceGroup.add(wCase);
      const wDial = new THREE.Mesh(watchDialGeo, matWatchDial);
      wDial.position.y = 0.001;
      faceGroup.add(wDial);
      const wCrown = new THREE.Mesh(watchCrownGeo, matBrass);
      wCrown.rotation.z = Math.PI / 2;
      wCrown.position.set(0, 0, -0.04);
      faceGroup.add(wCrown);
      const handH = new THREE.Mesh(watchHandHGeo, matWatchHand);
      handH.position.set(-0.004, 0.01, 0.005);
      handH.rotation.y = 0.6;
      faceGroup.add(handH);
      const handM = new THREE.Mesh(watchHandMGeo, matWatchHand);
      handM.position.set(0.005, 0.01, -0.003);
      handM.rotation.y = -0.7;
      faceGroup.add(handM);

      watchGroup.add(faceGroup);
      elbowGroup.add(watchGroup);
    }

    const hand = buildSculptedHand({
      parent: elbowGroup,
      side,
      posY: -0.4,
      scale: 1.0,
      trackGeo,
      matSkin,
      matSkinDark,
    });

    return { shoulderGroup, elbowGroup, hand, shoulderY: SHOULDER_Y };
  };

  // =========================================================================
  // 6. ANATOMICAL ADULT LEGS, WIDE BLACK CARGO JEANS & SNEAKERS (y = 0.000!)
  // =========================================================================
  const thighGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.9, rx: 0.118, rz: 0.122, zOff: 0.004 }, // deep rounded tuck inside knee joint
        { y: -0.86, rx: 0.15, rz: 0.155, zOff: 0.006 },
        { y: -0.82, rx: 0.164, rz: 0.17, zOff: 0.006 }, // exact wide knee seam match
        { y: -0.7, rx: 0.172, rz: 0.18, zOff: 0.008 }, // wide straight denim leg
        { y: -0.5, rx: 0.18, rz: 0.188, zOff: 0.009 }, // relaxed baggy cargo thigh
        { y: -0.3, rx: 0.184, rz: 0.192, zOff: 0.006 },
        { y: -0.14, rx: 0.182, rz: 0.19, zOff: 0.001 }, // flows straight down from figure-8 hip block
        { y: -0.06, rx: 0.178, rz: 0.182, zOff: -0.001 }, // exact flush match inside hip block opening
        { y: 0.02, rx: 0.158, rz: 0.164, zOff: -0.001 }, // recessed inside hip block (zero V-seam!)
        { y: 0.08, rx: 0.132, rz: 0.136, zOff: 0.0 },
      ],
      32,
      { creaseAmp: 0.0042, cuffFold: false, seed: 1.4 },
    ),
  );
  const kneeCapGeo = trackGeo(new THREE.SphereGeometry(0.164, 28, 20));
  kneeCapGeo.scale(1.0, 0.96, 1.03);

  // Articulated denim knee seam band mounted on the lower thigh so knee bends cleanly
  const kneeSeamBandGeo = trackGeo(
    createOpenBandGeometry(-0.742, -0.714, 0.172, 0.18, 0.174, 0.182, 32),
  );

  // Oversized beveled bellows cargo pocket + pleat strip + flap + steel snap studs
  const cargoPktShape = new THREE.Shape();
  cargoPktShape.moveTo(-0.086, 0.106);
  cargoPktShape.lineTo(0.086, 0.106);
  cargoPktShape.lineTo(0.082, -0.106);
  cargoPktShape.lineTo(-0.082, -0.106);
  cargoPktShape.closePath();
  const cargoPktGeo = trackGeo(
    new THREE.ExtrudeGeometry(cargoPktShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
    }),
  );
  cargoPktGeo.translate(0, 0, -0.018);
  cargoPktGeo.rotateY(Math.PI / 2);

  const cargoPleatGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.194, 0.028));

  const cargoFlapShape = new THREE.Shape();
  cargoFlapShape.moveTo(-0.092, 0.034);
  cargoFlapShape.lineTo(0.092, 0.034);
  cargoFlapShape.lineTo(0.089, -0.03);
  cargoFlapShape.lineTo(-0.089, -0.03);
  cargoFlapShape.closePath();
  const cargoFlapGeo = trackGeo(
    new THREE.ExtrudeGeometry(cargoFlapShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.009,
      bevelSegments: 2,
    }),
  );
  cargoFlapGeo.translate(0, 0, -0.021);
  cargoFlapGeo.rotateY(Math.PI / 2);

  const cargoStudGeo = trackGeo(new THREE.SphereGeometry(0.01, 10, 8));
  cargoStudGeo.scale(0.55, 1.0, 1.0);

  const calfGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.755, rx: 0.112, rz: 0.118, zOff: 0.01 }, // tucked cleanly behind sneaker collar
        { y: -0.68, rx: 0.144, rz: 0.154, zOff: 0.01 }, // wide baggy denim hem over shoe collar
        { y: -0.56, rx: 0.166, rz: 0.176, zOff: 0.004 }, // subtle denim stack above ankle
        { y: -0.38, rx: 0.168, rz: 0.18, zOff: -0.004 }, // straight wide cargo shaft
        { y: -0.18, rx: 0.168, rz: 0.178, zOff: -0.004 },
        { y: -0.06, rx: 0.166, rz: 0.174, zOff: 0.002 },
        { y: 0.0, rx: 0.164, rz: 0.17, zOff: 0.006 }, // exact wide knee seam match
        { y: 0.045, rx: 0.148, rz: 0.154, zOff: 0.006 },
        { y: 0.085, rx: 0.118, rz: 0.122, zOff: 0.004 }, // deep rounded tuck inside thigh
      ],
      32,
      { creaseAmp: 0.0042, cuffFold: false, seed: 2.7 },
    ),
  );
  const cuffGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.026, rx: 0.147, rz: 0.157, zOff: 0 },
        { y: 0.024, rx: 0.149, rz: 0.159, zOff: 0 },
      ],
      32,
      { creaseAmp: 0.0028, cuffFold: true, cuffHeight: 0.022, cuffFlare: 0.004 },
    ),
  );

  const soleShape = createAdultSneakerSoleShape();
  const soleGeo = trackGeo(
    new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 14,
    }),
  );
  soleGeo.rotateX(-Math.PI / 2);

  const upperGeo = trackGeo(new THREE.SphereGeometry(0.124, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54));
  upperGeo.scale(0.94, 0.9, 1.98);
  const toeCapGeo = trackGeo(new THREE.SphereGeometry(0.114, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52));
  toeCapGeo.scale(0.94, 0.58, 1.04);
  // Rounded rear heel counter dome (zero flat pie-slice edges sticking out!)
  const heelCounterGeo = trackGeo(
    new THREE.SphereGeometry(0.11, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
  );
  heelCounterGeo.scale(0.95, 0.64, 0.94);
  const shoeTongueGeo = trackGeo(new THREE.CapsuleGeometry(0.044, 0.042, 6, 12));
  shoeTongueGeo.scale(1.12, 0.85, 0.36);
  const laceStrapGeo = trackGeo(new THREE.CapsuleGeometry(0.0085, 0.096, 6, 10));
  laceStrapGeo.rotateZ(Math.PI / 2);

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.168, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thigh = new THREE.Mesh(thighGeo, matPants);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hipJoint.add(thigh);

    // Subtle articulated denim knee seam band
    const kneeBand = new THREE.Mesh(kneeSeamBandGeo, matPantsDark);
    kneeBand.position.set(0, 0, 0.008);
    kneeBand.castShadow = true;
    hipJoint.add(kneeBand);

    // Oversized outer cargo bellows pocket, center pleat, flap, and brushed steel snaps
    const cargoPkt = new THREE.Mesh(cargoPktGeo, matPantsDark);
    cargoPkt.position.set(side * 0.174, -0.445, 0.008);
    cargoPkt.castShadow = true;
    cargoPkt.receiveShadow = true;
    hipJoint.add(cargoPkt);

    const cargoPleat = new THREE.Mesh(cargoPleatGeo, matPants);
    cargoPleat.position.set(side * 0.203, -0.448, 0.008);
    cargoPleat.castShadow = true;
    hipJoint.add(cargoPleat);

    const cargoFlap = new THREE.Mesh(cargoFlapGeo, matPants);
    cargoFlap.position.set(side * 0.179, -0.33, 0.008);
    cargoFlap.castShadow = true;
    cargoFlap.receiveShadow = true;
    hipJoint.add(cargoFlap);

    for (const zOff of [-0.056, 0.056]) {
      const stud = new THREE.Mesh(cargoStudGeo, matWatchSteel);
      stud.position.set(side * 0.209, -0.34, 0.008 + zOff);
      hipJoint.add(stud);
    }

    const kneeBall = new THREE.Mesh(kneeCapGeo, matPants);
    kneeBall.position.set(0, -0.82, 0.006);
    kneeBall.castShadow = true;
    hipJoint.add(kneeBall);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.82, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfGeo, matPants);
    calf.castShadow = true;
    calf.receiveShadow = true;
    kneeJoint.add(calf);

    const ankleCuff = new THREE.Mesh(cuffGeo, matPantsDark);
    ankleCuff.position.set(0, -0.682, 0.01);
    ankleCuff.castShadow = true;
    kneeJoint.add(ankleCuff);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.725, 0);
    // Natural relaxed outward toe-out angle
    ankleJoint.rotation.y = side * 0.065;
    kneeJoint.add(ankleJoint);

    // Exact ground contact math: 1.76 - 0.04 - 0.82 - 0.725 - 0.163 - 0.012 = 0.000!
    const sole = new THREE.Mesh(soleGeo, matShoeSole);
    sole.position.set(0, -0.163, 0.015);
    sole.castShadow = true;
    sole.receiveShadow = true;
    ankleJoint.add(sole);

    const upper = new THREE.Mesh(upperGeo, matShoeUpper);
    upper.position.set(0, -0.112, 0.055);
    upper.castShadow = true;
    upper.receiveShadow = true;
    ankleJoint.add(upper);

    const toeCap = new THREE.Mesh(toeCapGeo, matShoeSole);
    toeCap.position.set(0, -0.108, 0.225);
    toeCap.castShadow = true;
    ankleJoint.add(toeCap);

    const heel = new THREE.Mesh(heelCounterGeo, matErbeaBeige);
    heel.position.set(0, -0.105, -0.088);
    heel.castShadow = true;
    ankleJoint.add(heel);

    // Subtle padded sneaker tongue + 3 neat laces flush along instep
    const tongue = new THREE.Mesh(shoeTongueGeo, matShoeUpper);
    tongue.position.set(0, 0.005, 0.092);
    tongue.rotation.x = -0.35;
    ankleJoint.add(tongue);

    const lace1 = new THREE.Mesh(laceStrapGeo, matErbeaBeige);
    lace1.position.set(0, -0.006, 0.165);
    lace1.scale.x = 0.92;
    lace1.rotation.x = 0.18;
    ankleJoint.add(lace1);

    const lace2 = new THREE.Mesh(laceStrapGeo, matErbeaBeige);
    lace2.position.set(0, 0.006, 0.125);
    lace2.rotation.x = 0.12;
    ankleJoint.add(lace2);

    const lace3 = new THREE.Mesh(laceStrapGeo, matErbeaBeige);
    lace3.position.set(0, 0.014, 0.085);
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
    const stridePulse = Math.abs(swing) * walkWeight;
    bangsPivot.rotation.x = THREE.MathUtils.clamp(
      spring.bounce * 0.28 + spring.lagForward * 0.08 + stridePulse * 0.035 + Math.sin(elapsed * 2.1) * 0.008,
      -0.16,
      0.16,
    );
    bangsPivot.rotation.z = THREE.MathUtils.clamp(
      -spring.lagSide * 0.12 - spring.turnLag * 0.1,
      -0.14,
      0.14,
    );
    pendant.position.y = 0.678 + Math.max(-0.008, spring.bounce * 0.025 + stridePulse * 0.006);
    pendant.rotation.x = THREE.MathUtils.clamp(spring.lagForward * 0.18 + stridePulse * 0.06, -0.25, 0.25);
    pendant.rotation.z = THREE.MathUtils.clamp(-spring.lagSide * 0.22 - spring.turnLag * 0.14, -0.28, 0.28);
  };

  return {
    hipsGroup,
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
    updateSecondaryMotion,
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}
