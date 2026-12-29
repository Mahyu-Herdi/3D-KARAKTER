import * as THREE from 'three';
import type { ProceduralSurfaceMapSet } from './proceduralMaps';

export interface SmoothZezenOptions {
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
 * Evaluates a point on Zezen's softer, sweeter 5-year-old child head
 * (rounder forehead & soft balanced cheeks, slightly tapered chin — zero boxy corners).
 */
function evalChildHeadPoint(nx: number, ny: number, nz: number, radius = 0.36): [number, number, number] {
  let x = nx * radius;
  let y = ny * radius;
  let z = nz * radius;

  // Cute softly balanced kid skull proportions (rounder than adult male, not balloon-wide)
  x *= 0.87;
  y *= 0.99;
  z *= 0.96;

  // Gentle soft toddler cheeks & smooth rounded chin (no harsh adult jaw corners)
  if (ny < 0.08) {
    const tLow = THREE.MathUtils.clamp((0.08 - ny) / 1.08, 0, 1);
    const softCheek = Math.exp(-Math.pow((ny + 0.16) / 0.28, 2)) * (nz > -0.1 ? 1 : 0.35);
    x *= 1 + softCheek * 0.025 - Math.pow(tLow, 1.55) * 0.22;
    if (ny < -0.78 && nz > 0) {
      y += (ny + 0.78) * 0.036;
      z += 0.014 * Math.max(0, 1 - Math.abs(nx) * 1.2);
    }
  }

  // Soft brow plane & subtle gentle socket recess so eyes sit flush
  if (nz > 0.3) {
    const lEye = Math.exp(-Math.pow((nx - 0.34) / 0.2, 2)) * Math.exp(-Math.pow((ny - 0.01) / 0.16, 2));
    const rEye = Math.exp(-Math.pow((nx + 0.34) / 0.2, 2)) * Math.exp(-Math.pow((ny - 0.01) / 0.16, 2));
    z -= (lEye + rEye) * 0.01;
  }

  // Smooth temples
  if (Math.abs(nx) > 0.68 && ny > -0.2 && ny < 0.55) {
    x *= 0.97;
  }

  return [x, y, z];
}

function createChildHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.36, 44, 36);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / 0.36;
    const ny = pos.getY(i) / 0.36;
    const nz = pos.getZ(i) / 0.36;
    const [x, y, z] = evalChildHeadPoint(nx, ny, nz, 0.36);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Parametric kid hair cap evaluated directly on evalChildHeadPoint() so the hairline stays
 * high above the forehead/brows, arches cleanly around ears, tapers at nape, and never leaks onto cheeks.
 */
function createChildHairCapGeometry(): THREE.BufferGeometry {
  const uSegs = 56;
  const vSegs = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= vSegs; r++) {
    const v = r / vSegs;
    for (let c = 0; c <= uSegs; c++) {
      const u = c / uSegs;
      const theta = u * Math.PI * 2;
      const wrapped = Math.atan2(Math.sin(theta), Math.cos(theta));
      const a = Math.abs(wrapped);

      // Front forehead high (0.52) transitioning cleanly to back nape (-0.42)
      const frontMask = 1 - THREE.MathUtils.smoothstep(a, 0.65, 1.95);
      let nyBot = THREE.MathUtils.lerp(-0.42, 0.52, frontMask);
      // Small sideburn tuck right in front of the ear (well above cheeks!)
      nyBot -= Math.exp(-Math.pow((a - 1.24) / 0.16, 2)) * 0.16;
      // Clean arch over the top rim of each ear
      nyBot += Math.exp(-Math.pow((a - 1.66) / 0.24, 2)) * 0.52;
      nyBot = THREE.MathUtils.clamp(nyBot, -0.45, 0.62);

      const ny = THREE.MathUtils.lerp(nyBot, 1.0, v);
      const rHoriz = Math.sqrt(Math.max(0, 1 - ny * ny));
      const nx = Math.sin(theta) * rHoriz;
      const nz = Math.cos(theta) * rHoriz;
      const [bx, by, bz] = evalChildHeadPoint(nx, ny, nz, 0.36);

      // Flush embed at hairline edge tapering smoothly to subtle volume under cap
      const rootBlend = THREE.MathUtils.smoothstep(v, 0.0, 0.16);
      const thickness = THREE.MathUtils.lerp(-0.003, 0.015, rootBlend);
      const len = Math.hypot(bx, by, bz) || 1;
      positions.push(
        bx + (bx / len) * thickness,
        by + (by / len) * thickness,
        bz + (bz / len) * thickness,
      );
      uvs.push(u * 2, v);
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
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Evaluates a point on Zezen's smooth organic oval kid torso surface
 * (so tee stripes, dungaree bib, and shoulder straps hug the body seamlessly!).
 */
const TORSO_LEVELS = [
  // [y, halfWidth, halfDepth, superPower, zOff]
  [-0.05, 0.258, 0.152, 2.08, 0.002], // tucked inside denim shorts pelvis
  [0.0, 0.288, 0.17, 2.08, 0.004], // snug hip/shorts waist
  [0.12, 0.286, 0.176, 2.05, 0.01], // gentle kid tummy curve
  [0.26, 0.298, 0.184, 2.02, 0.008],
  [0.4, 0.322, 0.192, 2.0, 0.002], // rounded chest expanding softly
  [0.5, 0.32, 0.184, 1.98, -0.004], // smooth rounded upper chest / armhole
  [0.57, 0.268, 0.162, 1.96, -0.008], // soft curved kid shoulder slope
  [0.615, 0.196, 0.14, 1.95, -0.006], // curving into collar
  [0.64, 0.142, 0.124, 1.95, -0.004], // crisp crewneck opening
] as const;

function sampleTorsoRing(y: number): { rx: number; rz: number; p: number; zOff: number } {
  if (y <= TORSO_LEVELS[0][0]) {
    const [, rx, rz, p, zOff] = TORSO_LEVELS[0];
    return { rx, rz, p, zOff };
  }
  for (let i = 0; i < TORSO_LEVELS.length - 1; i++) {
    const a = TORSO_LEVELS[i];
    const b = TORSO_LEVELS[i + 1];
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
  const [, rx, rz, p, zOff] = TORSO_LEVELS[TORSO_LEVELS.length - 1];
  return { rx, rz, p, zOff };
}

function evalTorsoPoint(y: number, angle: number, inflate = 0): [number, number, number] {
  const { rx, rz, p, zOff } = sampleTorsoRing(y);
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * (rx + inflate);
  const z = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * (rz + inflate);
  return [x, y, z + zOff];
}

function createChildTorsoGeometry(): THREE.BufferGeometry {
  const segs = 36;
  const rows = TORSO_LEVELS.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const [y] = TORSO_LEVELS[r];
    const v = r / (rows - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const [px, py, pz] = evalTorsoPoint(y, a, 0);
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
  positions.push(0, TORSO_LEVELS[0][0], TORSO_LEVELS[0][4]);
  uvs.push(0.5, 0);
  for (let s = 0; s < segs; s++) {
    indices.push(botCenter, s, s + 1);
  }

  const topStart = (rows - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(0, TORSO_LEVELS[rows - 1][0], TORSO_LEVELS[rows - 1][4]);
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
 * Generates a snug wrap-around fabric band hugging the torso surface cleanly (for shirt stripes!).
 */
function createTorsoBandGeometry(yMin: number, yMax: number, inflate = 0.004): THREE.BufferGeometry {
  const segs = 36;
  const rows = 3;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = u * Math.PI * 2;
      const [px, py, pz] = evalTorsoPoint(y, a, inflate);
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

/**
 * Curved denim overall front bib panel hugging Zezen's smooth torso contour.
 */
function createCurvedBibGeometry(
  halfWidth: number,
  yMin: number,
  yMax: number,
  inflate = 0.016,
  thickness = 0.022,
): THREE.BufferGeometry {
  const uSegs = 16;
  const vSegs = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Front outer surface + inner back surface for crisp solid edge
  for (let layer = 0; layer < 2; layer++) {
    const inf = layer === 0 ? inflate : inflate - thickness;
    for (let r = 0; r <= vSegs; r++) {
      const v = r / vSegs;
      const y = THREE.MathUtils.lerp(yMin, yMax, v);
      const { rx, rz, p, zOff } = sampleTorsoRing(y);
      for (let c = 0; c <= uSegs; c++) {
        const u = c / uSegs;
        const x = THREE.MathUtils.lerp(-halfWidth, halfWidth, u);
        const ratio = Math.min(0.95, Math.abs(x) / (rx + inf));
        const z = Math.pow(Math.max(0, 1 - Math.pow(ratio, p)), 1 / p) * (rz + inf) + zOff;
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
  }

  const stride = (vSegs + 1) * (uSegs + 1);
  // Front face (+Z)
  for (let r = 0; r < vSegs; r++) {
    for (let c = 0; c < uSegs; c++) {
      const a = r * (uSegs + 1) + c;
      const b = a + 1;
      const d = a + uSegs + 2;
      const e = a + uSegs + 1;
      indices.push(a, b, d, a, d, e);
    }
  }
  // Back face (-Z)
  for (let r = 0; r < vSegs; r++) {
    for (let c = 0; c < uSegs; c++) {
      const a = stride + r * (uSegs + 1) + c;
      const b = a + 1;
      const d = a + uSegs + 2;
      const e = a + uSegs + 1;
      indices.push(a, d, b, a, e, d);
    }
  }
  // Stitch top, bottom, left, right edges
  for (let c = 0; c < uSegs; c++) {
    // Bottom
    const b0 = c;
    const b1 = c + 1;
    const b2 = stride + c;
    const b3 = stride + c + 1;
    indices.push(b0, b2, b3, b0, b3, b1);
    // Top
    const t0 = vSegs * (uSegs + 1) + c;
    const t1 = t0 + 1;
    const t2 = stride + t0;
    const t3 = stride + t1;
    indices.push(t0, t1, t3, t0, t3, t2);
  }
  for (let r = 0; r < vSegs; r++) {
    // Left
    const l0 = r * (uSegs + 1);
    const l1 = (r + 1) * (uSegs + 1);
    const l2 = stride + l0;
    const l3 = stride + l1;
    indices.push(l0, l1, l3, l0, l3, l2);
    // Right
    const r0 = r * (uSegs + 1) + uSegs;
    const r1 = (r + 1) * (uSegs + 1) + uSegs;
    const r2 = stride + r0;
    const r3 = stride + r1;
    indices.push(r0, r3, r1, r0, r2, r3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved flattened ribbon strap hugging over Zezen's sloped shoulders from front bib to back waist.
 */
function createStrapRibbonGeometry(pts: THREE.Vector3[], width = 0.068, thick = 0.02): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 28;
  const radialSegs = 8;
  const frames = curve.computeFrenetFrames(segs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Align wide axis gently toward world X so strap lies flat against torso/shoulder!
    const xAxis = new THREE.Vector3(1, 0, 0);
    const tan = curve.getTangentAt(t);
    const flatW = xAxis.clone().addScaledVector(tan, -xAxis.dot(tan)).normalize();
    const flatH = new THREE.Vector3().crossVectors(tan, flatW).normalize();
    if (flatW.lengthSq() < 0.01) {
      flatW.copy(N);
      flatH.copy(B);
    }

    for (let j = 0; j <= radialSegs; j++) {
      const phi = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(phi);
      const sin = Math.sin(phi);
      const sx = Math.sign(cos) * Math.pow(Math.abs(cos), 0.55) * (width * 0.5);
      const sy = Math.sign(sin) * Math.pow(Math.abs(sin), 0.55) * (thick * 0.5);
      positions.push(
        p.x + flatW.x * sx + flatH.x * sy,
        p.y + flatW.y * sx + flatH.y * sy,
        p.z + flatW.z * sx + flatH.z * sy,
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
 * Anatomical contoured limb geometry with front/back Z bias.
 */
function createContouredLimbGeometry(
  rings: Array<{ y: number; rx: number; rz: number; zOff?: number; xOff?: number }>,
  segs = 22,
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
 * Seamless rounded dome-topped kid t-shirt sleeve (zero flat lid / zero tin-can corners!).
 */
function createDomeSleeveGeometry(
  length: number,
  openRx: number,
  openRz: number,
  shoulderRx: number,
  shoulderRz: number,
  domeHeight: number,
  segs = 26,
): THREE.BufferGeometry {
  const rings: Array<{ y: number; rx: number; rz: number }> = [];
  const bodySteps = 4;
  for (let i = 0; i <= bodySteps; i++) {
    const t = i / bodySteps;
    const ease = Math.sin(t * Math.PI * 0.5);
    rings.push({
      y: THREE.MathUtils.lerp(-length, 0, t),
      rx: THREE.MathUtils.lerp(openRx, shoulderRx, ease),
      rz: THREE.MathUtils.lerp(openRz, shoulderRz, ease),
    });
  }
  const domeSteps = 8;
  for (let i = 1; i <= domeSteps; i++) {
    const a = (i / domeSteps) * (Math.PI * 0.495);
    rings.push({
      y: Math.sin(a) * domeHeight,
      rx: Math.max(0.006, Math.cos(a) * shoulderRx),
      rz: Math.max(0.006, Math.cos(a) * shoulderRz),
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
  for (let s = 0; s < segs; s++) {
    indices.push(botCenter, s, s + 1);
  }
  const lastRow = (rings.length - 1) * (segs + 1);
  const topCenter = positions.length / 3;
  positions.push(0, domeHeight, 0);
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

/**
 * Playful curved hair lock peeking smoothly beneath Zezen's backwards baseball cap.
 */
function createHairLockGeometry(pts: THREE.Vector3[], w = 0.036, h = 0.022): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 16;
  const radialSegs = 8;
  const frames = curve.computeFrenetFrames(segs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const taper = Math.pow(Math.max(0.05, Math.sin(Math.pow(t, 0.85) * Math.PI)), 0.55);
    const rx = w * taper;
    const ry = h * taper;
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
 * Cute rounded button nose for 5-year-old boy.
 */
function createKidNoseGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, -0.042),
    new THREE.Vector2(0.042, -0.032),
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.022, 0.045),
    new THREE.Vector2(0.008, 0.068),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(0.95, 0.96, 1.05);
  geo.rotateX(-0.22);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Soft tapered kid eyebrow.
 */
function createKidBrowGeometry(side: 1 | -1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-side * 0.11, -0.004, 0.01),
    new THREE.Vector3(-side * 0.02, 0.013, 0.008),
    new THREE.Vector3(side * 0.06, 0.016, -0.004),
    new THREE.Vector3(side * 0.128, -0.006, -0.02),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.017, 10, false);
}

/**
 * Soft dark upper lashline framing Zezen's bright expressive kid eyes.
 */
function createUpperLashGeometry(side: 1 | -1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-side * 0.092, 0.006, 0.01),
    new THREE.Vector3(-side * 0.034, 0.046, 0.018),
    new THREE.Vector3(side * 0.034, 0.046, 0.018),
    new THREE.Vector3(side * 0.094, 0.008, 0.008),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.0085, 10, false);
}

/**
 * Tapered curved kid lip (width 1.0 to match updateRig scale.x).
 */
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
    const ry = (isTop ? 0.012 : 0.015) * taper;
    const rz = (isTop ? 0.016 : 0.019) * taper;
    const cy = isTop
      ? -Math.pow(Math.abs(x) * 2, 2) * 0.006 - Math.exp(-Math.pow(x / 0.14, 2)) * 0.002
      : Math.pow(Math.abs(x) * 2, 2) * 0.007;
    const cz = -x * x * 0.062;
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

/**
 * Clean kid sneaker sole shape (aligned to +Z forward after rotateX(-PI/2)).
 */
function createKidSneakerSoleShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.095, 0.115);
  s.quadraticCurveTo(-0.102, -0.015, -0.11, -0.11);
  s.quadraticCurveTo(-0.106, -0.255, 0, -0.268);
  s.quadraticCurveTo(0.106, -0.255, 0.11, -0.11);
  s.quadraticCurveTo(0.102, -0.015, 0.095, 0.115);
  s.quadraticCurveTo(0.088, 0.175, 0, 0.175);
  s.quadraticCurveTo(-0.088, 0.175, -0.095, 0.115);
  return s;
}

/**
 * Curved backwards baseball cap brim shape.
 */
function createCurvedBrimGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.24, 0.0);
  shape.quadraticCurveTo(-0.26, -0.18, -0.19, -0.34);
  shape.quadraticCurveTo(0, -0.42, 0.19, -0.34);
  shape.quadraticCurveTo(0.26, -0.18, 0.24, 0.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.rotateX(Math.PI / 2);

  // Subtle authentic baseball cap arch across width + slight downward curve toward tip
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const arch = -x * x * 1.15;
    const droop = -Math.max(0, -z) * 0.08;
    pos.setY(i, pos.getY(i) + arch + droop);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildSmoothZezenRigParts(opts: SmoothZezenOptions) {
  const { root, trackGeo, trackMat, surfaceMaps, blushOpacity, sharedFaceMats } = opts;

  // =========================================================================
  // CLEAN SATIN/MATTE PBR MATERIALS (preserving Zezen's exact palette!)
  // =========================================================================
  const matSkin = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe5b48f,
      normalMap: surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.02, 0.02),
      roughnessMap: surfaceMaps.skin.roughnessMap,
      roughness: 0.7,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xffd7bd),
      sheenRoughness: 0.78,
      clearcoat: 0.07,
      clearcoatRoughness: 0.62,
      flatShading: false,
      envMapIntensity: 0.38,
    }),
  );
  const matSkinDark = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc9936d,
      normalMap: surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.018, 0.018),
      roughnessMap: surfaceMaps.skin.roughnessMap,
      roughness: 0.73,
      metalness: 0.0,
      sheen: 0.12,
      sheenColor: new THREE.Color(0xf0c2a4),
      sheenRoughness: 0.82,
      clearcoat: 0.04,
      clearcoatRoughness: 0.68,
      envMapIntensity: 0.34,
    }),
  );
  const matHair = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e1917,
      normalMap: surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.055, 0.055),
      roughness: 0.85,
      metalness: 0.02,
      sheen: 0.12,
      sheenColor: new THREE.Color(0x4a3f3a),
      sheenRoughness: 0.85,
      clearcoat: 0.04,
      clearcoatRoughness: 0.78,
      envMapIntensity: 0.42,
    }),
  );
  const matHairHi = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x352b26,
      normalMap: surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.055, 0.055),
      roughness: 0.82,
      metalness: 0.02,
      sheen: 0.14,
      sheenColor: new THREE.Color(0x63534b),
      sheenRoughness: 0.84,
      clearcoat: 0.05,
      clearcoatRoughness: 0.75,
      envMapIntensity: 0.46,
    }),
  );
  const matCap = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x284361,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.032, 0.032),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.16,
      sheenColor: new THREE.Color(0x4a6f96),
      sheenRoughness: 0.85,
      envMapIntensity: 0.46,
    }),
  );
  const matCoral = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe3624a,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.028, 0.028),
      roughness: 0.8,
      metalness: 0.02,
      sheen: 0.12,
      sheenColor: new THREE.Color(0xf28d79),
      sheenRoughness: 0.85,
      envMapIntensity: 0.45,
    }),
  );
  const matTee = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xeab040,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.028, 0.028),
      roughnessMap: surfaceMaps.fabric.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xf8cf73),
      sheenRoughness: 0.85,
      envMapIntensity: 0.44,
    }),
  );
  const matCream = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8f3ea,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const matDenim = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3c6696,
      normalMap: surfaceMaps.denim.normalMap,
      normalScale: new THREE.Vector2(0.036, 0.036),
      roughnessMap: surfaceMaps.denim.roughnessMap,
      roughness: 0.9,
      metalness: 0.02,
      sheen: 0.12,
      sheenColor: new THREE.Color(0x6390c4),
      sheenRoughness: 0.88,
      envMapIntensity: 0.42,
    }),
  );
  const matDenimDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x223d5e,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const matBag = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7db3c4,
      normalMap: surfaceMaps.fabric.normalMap,
      normalScale: new THREE.Vector2(0.032, 0.032),
      roughness: 0.82,
      metalness: 0.02,
      sheen: 0.14,
      sheenColor: new THREE.Color(0xa6d1de),
      sheenRoughness: 0.85,
      envMapIntensity: 0.48,
    }),
  );
  const matSock = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6f5f0,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  const matShoeSole = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf2efe9,
      normalMap: surfaceMaps.rubber.normalMap,
      normalScale: new THREE.Vector2(0.038, 0.038),
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.08,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.52,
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
  // Customizer tags (ADD, DON'T BREAK: zero visual change until customized)
  matSkin.userData.customizerSkin = 'base';
  matSkinDark.userData.customizerSkin = 'dark';
  matHair.name = 'colorCore_hair';
  matHairHi.name = 'colorCore_hair_hi';
  matTee.name = 'colorCore_top';
  matDenim.name = 'colorCore_bottom';
  matDenimDark.name = 'colorCore_bottom_dark';
  matCap.name = 'colorCore_shoes';
  matBag.name = 'colorCore_accent';
  matCoral.name = 'colorCore_accent_dark';
  const matNose = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdca47d,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.36,
    }),
  );
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x261a14,
      roughness: 0.1,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );
  const matEyeGloss = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfaf7f2,
      roughness: 0.12,
      metalness: 0.0,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    }),
  );
  const matPupilGloss = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0e12,
      roughness: 0.05,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const matLash = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a120e,
      roughness: 0.56,
      metalness: 0.04,
    }),
  );
  const matBrow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2c2019,
      roughness: 0.66,
      metalness: 0.04,
    }),
  );
  const matKidLip = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc97f72,
      roughness: 0.62,
      metalness: 0.0,
      envMapIntensity: 0.45,
    }),
  );
  const matBlush = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe68478,
      transparent: true,
      opacity: blushOpacity + 0.03,
      depthWrite: false,
    }),
  );

  // =========================================================================
  // 1. SMOOTH DENIM OVERALL SHORTS PELVIS (world y = 1.06 -> ~4.8 heads tall kid!)
  // =========================================================================
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.06, 0);
  root.add(hipsGroup);

  const pelvisGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.14, rx: 0.14, rz: 0.11, zOff: -0.01 }, // soft rounded bottom tuck (smooth denim-to-thigh seam)
        { y: -0.095, rx: 0.258, rz: 0.166, zOff: -0.01 },
        { y: -0.02, rx: 0.3, rz: 0.186, zOff: -0.014 },
        { y: 0.07, rx: 0.298, rz: 0.182, zOff: -0.004 },
        { y: 0.115, rx: 0.284, rz: 0.17, zOff: 0.004 },
        { y: 0.15, rx: 0.248, rz: 0.148, zOff: 0.004 },
      ],
      28,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matDenim);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  // Crisp dark denim waistband ring
  const waistBandGeo = trackGeo(new THREE.TorusGeometry(0.294, 0.02, 10, 32));
  waistBandGeo.rotateX(Math.PI / 2);
  waistBandGeo.scale(1.0, 1.06, 0.608);
  const waistBand = new THREE.Mesh(waistBandGeo, matDenimDark);
  waistBand.position.set(0, 0.106, 0.004);
  waistBand.castShadow = true;
  hipsGroup.add(waistBand);

  // Cute rounded back dungaree pockets
  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(-0.072, 0.055);
  pocketShape.lineTo(0.072, 0.055);
  pocketShape.lineTo(0.068, -0.032);
  pocketShape.quadraticCurveTo(0, -0.072, -0.068, -0.032);
  pocketShape.closePath();
  const backPocketGeo = trackGeo(
    new THREE.ExtrudeGeometry(pocketShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
  );
  ([1, -1] as const).forEach((side) => {
    const pkt = new THREE.Mesh(backPocketGeo, matDenimDark);
    pkt.position.set(side * 0.128, 0.03, -0.186);
    pkt.rotation.y = Math.PI + side * 0.22;
    hipsGroup.add(pkt);
  });

  // =========================================================================
  // 2. ORGANIC STRIPED MUSTARD TEE, DENIM BIB, CURVED STRAPS & MINI BACKPACK
  // =========================================================================
  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  const torsoGeo = trackGeo(createChildTorsoGeometry());
  const torsoMesh = new THREE.Mesh(torsoGeo, matTee);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Hug-fitted cream & coral chest stripes
  const creamStripeGeo = trackGeo(createTorsoBandGeometry(0.285, 0.365, 0.004));
  const creamStripe = new THREE.Mesh(creamStripeGeo, matCream);
  creamStripe.receiveShadow = true;
  torsoGroup.add(creamStripe);

  const coralStripeGeo = trackGeo(createTorsoBandGeometry(0.415, 0.47, 0.004));
  const coralStripe = new THREE.Mesh(coralStripeGeo, matCoral);
  coralStripe.receiveShadow = true;
  torsoGroup.add(coralStripe);

  // Crisp coral ribbed crewneck collar
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.136, 0.02, 12, 32));
  collarGeo.rotateX(Math.PI / 2);
  collarGeo.scale(1.06, 1.0, 0.9);
  const collarMesh = new THREE.Mesh(collarGeo, matCoral);
  collarMesh.position.set(0, 0.628, 0.0);
  collarMesh.rotation.x = 0.09;
  collarMesh.castShadow = true;
  torsoGroup.add(collarMesh);

  // Smooth curved denim overall front bib tucked cleanly behind waistband
  const bibGeo = trackGeo(createCurvedBibGeometry(0.195, -0.03, 0.39, 0.018, 0.022));
  const bibMesh = new THREE.Mesh(bibGeo, matDenim);
  bibMesh.castShadow = true;
  bibMesh.receiveShadow = true;
  torsoGroup.add(bibMesh);

  // Top dark-denim trim along bib edge
  const bibTrimGeo = trackGeo(createCurvedBibGeometry(0.198, 0.368, 0.396, 0.025, 0.016));
  const bibTrim = new THREE.Mesh(bibTrimGeo, matDenimDark);
  torsoGroup.add(bibTrim);

  // Front bib patch pocket + cream trim + coral button
  const frontPocketGeo = trackGeo(createCurvedBibGeometry(0.095, 0.14, 0.275, 0.033, 0.014));
  const frontPocket = new THREE.Mesh(frontPocketGeo, matDenimDark);
  torsoGroup.add(frontPocket);

  const frontPocketTrimGeo = trackGeo(createCurvedBibGeometry(0.098, 0.26, 0.28, 0.036, 0.01));
  const frontPocketTrim = new THREE.Mesh(frontPocketTrimGeo, matCream);
  torsoGroup.add(frontPocketTrim);

  const coralTabGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 14));
  coralTabGeo.rotateX(Math.PI / 2);
  const coralTab = new THREE.Mesh(coralTabGeo, matCoral);
  coralTab.position.set(0, 0.272, 0.228);
  torsoGroup.add(coralTab);

  // Curved denim dungaree shoulder straps + gleaming brass buttons
  const buttonGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 18));
  buttonGeo.rotateX(Math.PI / 2);
  ([1, -1] as const).forEach((side) => {
    const strapPts = [
      new THREE.Vector3(side * 0.148, 0.36, 0.192),
      new THREE.Vector3(side * 0.162, 0.495, 0.175),
      new THREE.Vector3(side * 0.162, 0.618, 0.02),
      new THREE.Vector3(side * 0.156, 0.525, -0.155),
      new THREE.Vector3(side * 0.135, 0.29, -0.192),
      new THREE.Vector3(side * 0.122, -0.025, -0.165),
    ];
    const strapGeo = trackGeo(createStrapRibbonGeometry(strapPts, 0.064, 0.02));
    const strap = new THREE.Mesh(strapGeo, matDenim);
    strap.castShadow = true;
    strap.receiveShadow = true;
    torsoGroup.add(strap);

    const btn = new THREE.Mesh(buttonGeo, matBrass);
    btn.position.set(side * 0.148, 0.362, 0.205);
    btn.rotation.y = side * 0.36;
    btn.castShadow = true;
    torsoGroup.add(btn);
  });

  // Rounded sky-blue Mini Preschool Backpack (mustard flap + cream pocket + coral tab)
  const bag = new THREE.Group();
  bag.name = 'MiniBackpack';
  bag.userData.optionalAsset = 'bag';
  bag.position.set(0, 0.285, -0.255);
  torsoGroup.add(bag);

  const bagBodyShape = new THREE.Shape();
  bagBodyShape.moveTo(-0.19, -0.14);
  bagBodyShape.lineTo(-0.19, 0.11);
  bagBodyShape.quadraticCurveTo(-0.19, 0.2, 0, 0.2);
  bagBodyShape.quadraticCurveTo(0.19, 0.2, 0.19, 0.11);
  bagBodyShape.lineTo(0.19, -0.14);
  bagBodyShape.quadraticCurveTo(0.19, -0.2, 0.12, -0.2);
  bagBodyShape.lineTo(-0.12, -0.2);
  bagBodyShape.quadraticCurveTo(-0.19, -0.2, -0.19, -0.14);
  const bagBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(bagBodyShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.024,
      bevelSegments: 4,
    }),
  );
  bagBodyGeo.translate(0, 0, -0.065);
  const bagBody = new THREE.Mesh(bagBodyGeo, matBag);
  bagBody.castShadow = true;
  bagBody.receiveShadow = true;
  bag.add(bagBody);

  // Mustard curved top flap
  const flapGeo = trackGeo(new THREE.SphereGeometry(0.195, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56));
  flapGeo.scale(1.06, 0.58, 0.56);
  const flap = new THREE.Mesh(flapGeo, matTee);
  flap.position.set(0, 0.105, -0.01);
  flap.castShadow = true;
  bag.add(flap);

  // Cream front zip pocket
  const zipPocketGeo = trackGeo(new THREE.SphereGeometry(0.125, 18, 12));
  zipPocketGeo.scale(1.18, 0.62, 0.28);
  const zipPocket = new THREE.Mesh(zipPocketGeo, matCream);
  zipPocket.position.set(0, -0.068, -0.09);
  bag.add(zipPocket);

  // Coral zipper pull tab
  const zipTabGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.036, 6, 10));
  zipTabGeo.rotateZ(Math.PI / 2);
  const zipTab = new THREE.Mesh(zipTabGeo, matCoral);
  zipTab.position.set(0, 0.065, -0.105);
  bag.add(zipTab);

  // Side bottle pocket (dark denim + coral cap rim)
  const bottlePocketGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.04, 0.15, 14));
  const bottlePocket = new THREE.Mesh(bottlePocketGeo, matDenimDark);
  bottlePocket.position.set(0.215, -0.065, 0);
  bag.add(bottlePocket);
  const bottleCapGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.045, 14));
  const bottleCap = new THREE.Mesh(bottleCapGeo, matCoral);
  bottleCap.position.set(0.215, 0.025, 0);
  bag.add(bottleCap);

  // Top carry loop
  const loopGeo = trackGeo(new THREE.TorusGeometry(0.045, 0.01, 8, 16, Math.PI));
  const loop = new THREE.Mesh(loopGeo, matDenimDark);
  loop.position.set(0, 0.205, 0.015);
  bag.add(loop);

  // =========================================================================
  // 3. SOFT KID NECK, CHILD PROPORTIONED HEAD (0.68x), HAIR & BACKWARDS CAP
  // =========================================================================
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.625, -0.004);
  spineGroup.add(neckGroup);

  const neckGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.04, rx: 0.118, rz: 0.108, zOff: -0.004 },
        { y: 0.045, rx: 0.094, rz: 0.094, zOff: 0.002 },
        { y: 0.125, rx: 0.088, rz: 0.09, zOff: 0.006 },
      ],
      20,
    ),
  );
  const neckMesh = new THREE.Mesh(neckGeo, matSkin);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.068, 0.01);
  // Classic adorable 5-year-old boy proportion (~4.8x head height vs total ~2.38!)
  headGroup.scale.setScalar(0.68);
  neckGroup.add(headGroup);

  const headGeo = trackGeo(createChildHeadGeometry());
  const headMesh = new THREE.Mesh(headGeo, matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Cute proportioned kid ears
  const earGeo = trackGeo(new THREE.SphereGeometry(0.082, 16, 14));
  earGeo.scale(0.55, 1.08, 0.78);
  const earInnerGeo = trackGeo(new THREE.SphereGeometry(0.045, 12, 10));
  earInnerGeo.scale(0.42, 0.88, 0.62);
  ([1, -1] as const).forEach((side) => {
    const ear = new THREE.Mesh(earGeo, matSkin);
    ear.position.set(side * 0.295, 0.352, -0.025);
    ear.rotation.z = side * -0.1;
    ear.castShadow = true;
    headGroup.add(ear);

    const inner = new THREE.Mesh(earInnerGeo, matSkinDark);
    inner.position.set(side * 0.312, 0.352, -0.015);
    headGroup.add(inner);
  });

  // ---- PLAYFUL TEXTURED KID HAIR PEEKING UNDER BACKWARDS CAP ----
  const hairGroup = new THREE.Group();
  hairGroup.name = 'KidCapHair';
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  // Skull-hugging parametric hair cap (high clear forehead, clean ear arch, zero cheek bleed)
  const hairCapGeo = trackGeo(createChildHairCapGeometry());
  const hairBack = new THREE.Mesh(hairCapGeo, matHair);
  hairBack.castShadow = true;
  hairBack.receiveShadow = true;
  hairGroup.add(hairBack);

  // Playful spiky/soft front bangs peeking neatly under the backwards cap band!
  const hairLocks = [
    {
      mat: matHair,
      w: 0.044,
      h: 0.026,
      pts: [
        new THREE.Vector3(-0.08, 0.24, 0.21),
        new THREE.Vector3(-0.12, 0.21, 0.295),
        new THREE.Vector3(-0.18, 0.165, 0.328),
      ],
    },
    {
      mat: matHairHi,
      w: 0.042,
      h: 0.024,
      pts: [
        new THREE.Vector3(0.02, 0.245, 0.22),
        new THREE.Vector3(0.06, 0.215, 0.305),
        new THREE.Vector3(0.11, 0.17, 0.335),
      ],
    },
    {
      mat: matHair,
      w: 0.036,
      h: 0.022,
      pts: [
        new THREE.Vector3(0.12, 0.23, 0.2),
        new THREE.Vector3(0.18, 0.19, 0.275),
        new THREE.Vector3(0.225, 0.14, 0.29),
      ],
    },
    {
      mat: matHairHi,
      w: 0.034,
      h: 0.02,
      pts: [
        new THREE.Vector3(-0.16, 0.225, 0.185),
        new THREE.Vector3(-0.22, 0.18, 0.255),
        new THREE.Vector3(-0.255, 0.125, 0.258),
      ],
    },
    // Neat short temple sideburns right in front of both ears (clear of cheeks)
    {
      mat: matHair,
      w: 0.024,
      h: 0.015,
      pts: [
        new THREE.Vector3(0.268, 0.16, 0.085),
        new THREE.Vector3(0.282, 0.11, 0.068),
        new THREE.Vector3(0.278, 0.065, 0.045),
      ],
    },
    {
      mat: matHair,
      w: 0.024,
      h: 0.015,
      pts: [
        new THREE.Vector3(-0.268, 0.16, 0.085),
        new THREE.Vector3(-0.282, 0.11, 0.068),
        new THREE.Vector3(-0.278, 0.065, 0.045),
      ],
    },
  ];
  for (const lock of hairLocks) {
    const mesh = new THREE.Mesh(trackGeo(createHairLockGeometry(lock.pts, lock.w, lock.h)), lock.mat);
    mesh.castShadow = true;
    hairGroup.add(mesh);
  }

  // ---- PLAYFUL BACKWARDS NAVY & CORAL BASEBALL CAP ----
  const capGroup = new THREE.Group();
  capGroup.name = 'BackwardsCap';
  capGroup.userData.optionalAsset = 'hat';
  capGroup.position.set(0, 0.14, -0.018);
  capGroup.rotation.x = -0.14;
  hairGroup.add(capGroup);

  const capDomeGeo = trackGeo(new THREE.SphereGeometry(0.352, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56));
  capDomeGeo.scale(0.95, 0.9, 1.04);
  const capDome = new THREE.Mesh(capDomeGeo, matCap);
  capDome.castShadow = true;
  capDome.receiveShadow = true;
  capGroup.add(capDome);

  // Cute coral top button
  const capBtnGeo = trackGeo(new THREE.SphereGeometry(0.044, 14, 10));
  capBtnGeo.scale(1.0, 0.55, 1.0);
  const capBtn = new THREE.Mesh(capBtnGeo, matCoral);
  capBtn.position.set(0, 0.312, 0);
  capGroup.add(capBtn);

  // Snug coral lower rim band + cream front adjuster strap (backwards snapback!)
  const capBandGeo = trackGeo(new THREE.TorusGeometry(0.326, 0.024, 10, 32));
  capBandGeo.rotateX(Math.PI / 2);
  capBandGeo.scale(0.98, 1.0, 1.06);
  const capBand = new THREE.Mesh(capBandGeo, matCoral);
  capBand.position.set(0, 0.025, 0);
  capBand.castShadow = true;
  capGroup.add(capBand);

  const adjusterGeo = trackGeo(new THREE.CapsuleGeometry(0.02, 0.12, 6, 10));
  adjusterGeo.rotateZ(Math.PI / 2);
  const adjuster = new THREE.Mesh(adjusterGeo, matCream);
  adjuster.position.set(0, 0.042, 0.342);
  capGroup.add(adjuster);

  // Curved coral brim pointing backward!
  const brimGeo = trackGeo(createCurvedBrimGeometry());
  const brim = new THREE.Mesh(brimGeo, matCoral);
  brim.position.set(0, 0.04, -0.26);
  brim.rotation.x = 0.08;
  brim.castShadow = true;
  brim.receiveShadow = true;
  capGroup.add(brim);

  // =========================================================================
  // 4. SWEET PROPORTIONED 5-YEAR-OLD FACE (parallel focused eyes, zero juling!)
  // =========================================================================
  const faceAnchor = new THREE.Group();
  faceAnchor.name = 'FaceAnchor';
  faceAnchor.position.set(0, 0.03, -0.008);
  faceAnchor.scale.set(0.68, 0.72, 0.68);
  headGroup.add(faceAnchor);

  const faceGroup = new THREE.Group();
  faceGroup.name = 'Face';
  faceAnchor.add(faceGroup);

  const eyeWhiteGeo = trackGeo(new THREE.SphereGeometry(0.086, 22, 16));
  eyeWhiteGeo.scale(1.12, 0.68, 0.48);
  const irisGeo = trackGeo(new THREE.SphereGeometry(0.046, 20, 14));
  irisGeo.scale(0.95, 0.98, 0.34);
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.026, 16, 14));
  pupilGeo.scale(0.95, 0.98, 0.34);
  const catchGeo = trackGeo(new THREE.SphereGeometry(0.0115, 10, 10));
  catchGeo.scale(1.0, 1.0, 0.45);
  const catchSmallGeo = trackGeo(new THREE.SphereGeometry(0.0058, 8, 8));
  catchSmallGeo.scale(1.0, 1.0, 0.45);
  const lidGeo = trackGeo(new THREE.SphereGeometry(0.09, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52));
  lidGeo.scale(1.12, 1.15, 0.52);

  const buildEye = (side: 1 | -1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = side === 1 ? 'LeftEye' : 'RightEye';
    // Rule-of-fifths parallel spacing (zero wall-eyed flare!)
    eyeGroup.position.set(side * 0.168, 0.452, 0.466);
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
    catchlight.position.set(-0.013, 0.016, 0.019);
    pupilGroup.add(catchlight);
    const catchSmall = new THREE.Mesh(catchSmallGeo, sharedFaceMats.catchlight);
    catchSmall.position.set(0.012, -0.012, 0.018);
    pupilGroup.add(catchSmall);

    const lashGeo = trackGeo(createUpperLashGeometry(side));
    eyeGroup.add(new THREE.Mesh(lashGeo, matLash));

    const upperLidPivot = new THREE.Group();
    upperLidPivot.position.set(0, 0.056, -0.008);
    eyeGroup.add(upperLidPivot);
    const upperLid = new THREE.Mesh(lidGeo, matSkin);
    upperLid.rotation.x = Math.PI;
    upperLidPivot.add(upperLid);
    upperLidPivot.scale.y = 0.05;

    const lowerLidPivot = new THREE.Group();
    lowerLidPivot.position.set(0, -0.056, -0.008);
    eyeGroup.add(lowerLidPivot);
    lowerLidPivot.add(new THREE.Mesh(lidGeo, matSkin));
    lowerLidPivot.scale.y = 0.001;

    // Matches updateRig's forced (±0.215, 0.64 + zezenBrowOffset(-0.055) = 0.585)
    const browGroup = new THREE.Group();
    browGroup.name = side === 1 ? 'LeftBrow' : 'RightBrow';
    browGroup.position.set(side * 0.215, 0.585, 0.476);
    faceGroup.add(browGroup);
    const browMesh = new THREE.Mesh(trackGeo(createKidBrowGeometry(side)), matBrow);
    browMesh.position.set(-side * 0.044, -0.018, -0.012);
    browGroup.add(browMesh);

    return { eyeGroup, pupilGroup, upperLidPivot, lowerLidPivot, browGroup };
  };

  const leftEye = buildEye(1);
  const rightEye = buildEye(-1);

  // Cute rounded kid button nose right between inner eye corners
  const nose = new THREE.Mesh(trackGeo(createKidNoseGeometry()), matNose);
  nose.scale.set(0.95, 0.96, 1.25);
  nose.position.set(0, 0.365, 0.512);
  nose.castShadow = true;
  faceGroup.add(nose);

  // Soft healthy toddler cheek warmth
  const blushGeo = trackGeo(new THREE.SphereGeometry(0.056, 12, 10));
  blushGeo.scale(1.12, 0.5, 0.14);
  const blushL = new THREE.Mesh(blushGeo, matBlush);
  blushL.position.set(0.258, 0.312, 0.425);
  blushL.rotation.y = 0.4;
  faceGroup.add(blushL);
  const blushR = new THREE.Mesh(blushGeo, matBlush);
  blushR.position.set(-0.258, 0.312, 0.425);
  blushR.rotation.y = -0.4;
  faceGroup.add(blushR);

  // Articulated mouth (aligns cleanly with updateRig's mouthY + zezenMouthOffset = 0.215)
  const mouthGroup = new THREE.Group();
  mouthGroup.name = 'Mouth';
  mouthGroup.position.set(0, 0.215, 0.472);
  faceGroup.add(mouthGroup);

  const cavityGeo = trackGeo(new THREE.CylinderGeometry(0.49, 0.49, 0.055, 22));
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

  const lipTop = new THREE.Mesh(trackGeo(createCurvedLipGeometry(true)), matKidLip);
  lipTop.position.set(0, 0.018, 0.004);
  mouthGroup.add(lipTop);

  const lipBottom = new THREE.Mesh(trackGeo(createCurvedLipGeometry(false)), matKidLip);
  lipBottom.position.set(0, -0.018, 0.004);
  mouthGroup.add(lipBottom);

  const cornerGeo = trackGeo(new THREE.SphereGeometry(0.011, 10, 10));
  cornerGeo.scale(1.0, 0.72, 1.1);
  const mouthCornerLeft = new THREE.Group();
  mouthGroup.add(mouthCornerLeft);
  const cL = new THREE.Mesh(cornerGeo, matKidLip);
  cL.position.z = 0.002;
  mouthCornerLeft.add(cL);

  const mouthCornerRight = new THREE.Group();
  mouthGroup.add(mouthCornerRight);
  const cR = new THREE.Mesh(cornerGeo, matKidLip);
  cR.position.z = 0.002;
  mouthCornerRight.add(cR);

  // =========================================================================
  // 5. SEAMLESS ROUNDED KID SHOULDERS, ARMS & LITTLE SCULPTED FINGERS
  // =========================================================================
  // Seamless dome-shouldered kid t-shirt sleeve (zero flat lid / zero tin-can corners!)
  const sleeveGeo = trackGeo(createDomeSleeveGeometry(0.22, 0.094, 0.1, 0.114, 0.126, 0.088, 26));
  const sleeveHemGeo = trackGeo(new THREE.TorusGeometry(0.096, 0.014, 10, 22));
  sleeveHemGeo.rotateX(Math.PI / 2);
  sleeveHemGeo.scale(1.0, 1.0, 1.06);

  const upperArmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.14, rx: 0.058, rz: 0.06 },
        { y: -0.02, rx: 0.066, rz: 0.068 },
        { y: 0.1, rx: 0.068, rz: 0.072 },
      ],
      18,
    ),
  );
  const elbowCapGeo = trackGeo(new THREE.SphereGeometry(0.058, 12, 10));
  const forearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.24, rx: 0.04, rz: 0.036 }, // cute slim wrist
        { y: -0.12, rx: 0.054, rz: 0.052 },
        { y: 0.0, rx: 0.058, rz: 0.056 },
      ],
      18,
    ),
  );

  // Cute sculpted kid palm + 4 curled little fingers + thumb
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.036, 0.0);
  palmShape.quadraticCurveTo(-0.044, -0.04, -0.042, -0.076);
  palmShape.quadraticCurveTo(-0.034, -0.088, 0.0, -0.088);
  palmShape.quadraticCurveTo(0.036, -0.086, 0.042, -0.07);
  palmShape.quadraticCurveTo(0.044, -0.035, 0.036, 0.0);
  palmShape.closePath();
  const palmGeo = trackGeo(
    new THREE.ExtrudeGeometry(palmShape, {
      depth: 0.027,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    }),
  );
  palmGeo.translate(0, 0, -0.0135);
  palmGeo.rotateY(Math.PI / 2);

  const fIndexGeo = trackGeo(new THREE.CapsuleGeometry(0.0102, 0.044, 6, 8));
  const fMidGeo = trackGeo(new THREE.CapsuleGeometry(0.0108, 0.05, 6, 8));
  const fRingGeo = trackGeo(new THREE.CapsuleGeometry(0.01, 0.046, 6, 8));
  const fPinkyGeo = trackGeo(new THREE.CapsuleGeometry(0.009, 0.036, 6, 8));
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.0132, 0.04, 6, 10));

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.286, 0.488, -0.004);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, matTee);
    sleeve.position.set(side * 0.012, -0.014, 0);
    sleeve.rotation.z = side * 0.15;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    shoulderGroup.add(sleeve);

    const sHem = new THREE.Mesh(sleeveHemGeo, matCoral);
    sHem.position.set(side * 0.045, -0.231, 0);
    sHem.rotation.z = side * 0.15;
    shoulderGroup.add(sHem);

    const upperArm = new THREE.Mesh(upperArmGeo, matSkin);
    upperArm.position.set(side * 0.056, -0.18, 0);
    upperArm.rotation.z = side * 0.12;
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.075, -0.32, 0);
    shoulderGroup.add(elbowGroup);

    elbowGroup.add(new THREE.Mesh(elbowCapGeo, matSkin));

    const forearm = new THREE.Mesh(forearmGeo, matSkin);
    forearm.castShadow = true;
    forearm.receiveShadow = true;
    elbowGroup.add(forearm);

    const handGroup = new THREE.Group();
    handGroup.position.set(-side * 0.003, -0.24, 0.006);
    handGroup.rotation.y = side * -0.24;
    elbowGroup.add(handGroup);

    const palm = new THREE.Mesh(palmGeo, matSkin);
    palm.castShadow = true;
    handGroup.add(palm);

    const fingers = [
      { geo: fIndexGeo, z: 0.028, y: -0.106, curl: 0.15 },
      { geo: fMidGeo, z: 0.009, y: -0.112, curl: 0.19 },
      { geo: fRingGeo, z: -0.01, y: -0.108, curl: 0.22 },
      { geo: fPinkyGeo, z: -0.028, y: -0.098, curl: 0.26 },
    ];
    for (const f of fingers) {
      const mesh = new THREE.Mesh(f.geo, matSkin);
      mesh.position.set(-side * 0.008, f.y, f.z);
      mesh.rotation.z = side * -f.curl;
      mesh.castShadow = true;
      handGroup.add(mesh);
    }

    const thumb = new THREE.Mesh(thumbGeo, matSkinDark);
    thumb.position.set(-side * 0.012, -0.056, 0.05);
    thumb.rotation.set(0.55, 0, side * -0.18);
    thumb.castShadow = true;
    handGroup.add(thumb);

    return { shoulderGroup, elbowGroup, shoulderY: 0.488 };
  };

  // =========================================================================
  // 6. DENIM SHORTS, BARE KNEES, CREW SOCKS & DOUBLE-VELCRO SNEAKERS (y = 0.000!)
  // =========================================================================
  const shortsLegGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.34, rx: 0.126, rz: 0.132 },
        { y: -0.16, rx: 0.142, rz: 0.148, zOff: 0.004 },
        { y: 0.02, rx: 0.146, rz: 0.152 },
      ],
      22,
    ),
  );
  const shortsCuffGeo = trackGeo(new THREE.TorusGeometry(0.13, 0.018, 10, 22));
  shortsCuffGeo.rotateX(Math.PI / 2);
  shortsCuffGeo.scale(1.0, 1.0, 1.05);

  const upperBareLegGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.5, rx: 0.078, rz: 0.082, zOff: 0.004 }, // tucked smoothly inside knee cap
        { y: -0.45, rx: 0.09, rz: 0.094, zOff: 0.006 },
        { y: -0.32, rx: 0.104, rz: 0.11, zOff: 0.004 },
      ],
      20,
    ),
  );
  const kneeCapGeo = trackGeo(new THREE.SphereGeometry(0.088, 16, 12));
  kneeCapGeo.scale(1.01, 1.05, 1.07);

  const lowerBareLegGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.22, rx: 0.078, rz: 0.082, zOff: -0.004 },
        { y: -0.1, rx: 0.092, rz: 0.1, zOff: -0.012 }, // soft kid calf
        { y: 0.0, rx: 0.087, rz: 0.091, zOff: 0.003 },
        { y: 0.04, rx: 0.076, rz: 0.08, zOff: 0.005 }, // tucked cleanly inside knee ball
      ],
      20,
    ),
  );
  const sockGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.47, rx: 0.074, rz: 0.08, zOff: -0.004 }, // tucked cleanly inside sneaker collar
        { y: -0.34, rx: 0.08, rz: 0.085, zOff: -0.004 },
        { y: -0.21, rx: 0.088, rz: 0.092, zOff: -0.004 },
      ],
      20,
    ),
  );
  const sockStripeGeo = trackGeo(new THREE.TorusGeometry(0.088, 0.01, 8, 22));
  sockStripeGeo.rotateX(Math.PI / 2);
  sockStripeGeo.scale(1.0, 1.0, 1.04);

  const soleGeo = trackGeo(
    new THREE.ExtrudeGeometry(createKidSneakerSoleShape(), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 14,
    }),
  );
  soleGeo.rotateX(-Math.PI / 2);

  const shoeUpperGeo = trackGeo(new THREE.SphereGeometry(0.106, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54));
  shoeUpperGeo.scale(0.95, 0.88, 1.82);
  const shoeToeGeo = trackGeo(new THREE.SphereGeometry(0.098, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52));
  shoeToeGeo.scale(0.94, 0.58, 0.96);
  const shoeHeelGeo = trackGeo(new THREE.SphereGeometry(0.096, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  shoeHeelGeo.scale(0.94, 0.62, 0.9);
  const shoeTongueGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.032, 6, 10));
  shoeTongueGeo.scale(1.1, 0.8, 0.36);
  const velcroStrapGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.14, 6, 10));
  velcroStrapGeo.rotateZ(Math.PI / 2);

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.142, -0.02, 0);
    hipsGroup.add(hipJoint);

    const sLeg = new THREE.Mesh(shortsLegGeo, matDenim);
    sLeg.castShadow = true;
    sLeg.receiveShadow = true;
    hipJoint.add(sLeg);

    const sCuff = new THREE.Mesh(shortsCuffGeo, matDenimDark);
    sCuff.position.set(0, -0.33, 0);
    sCuff.castShadow = true;
    hipJoint.add(sCuff);

    const bareThigh = new THREE.Mesh(upperBareLegGeo, matSkin);
    bareThigh.castShadow = true;
    hipJoint.add(bareThigh);

    const kneeBall = new THREE.Mesh(kneeCapGeo, matSkin);
    kneeBall.position.set(0, -0.48, 0.004);
    kneeBall.castShadow = true;
    hipJoint.add(kneeBall);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.48, 0);
    hipJoint.add(kneeJoint);

    const bareCalf = new THREE.Mesh(lowerBareLegGeo, matSkin);
    bareCalf.castShadow = true;
    bareCalf.receiveShadow = true;
    kneeJoint.add(bareCalf);

    const sock = new THREE.Mesh(sockGeo, matSock);
    sock.castShadow = true;
    sock.receiveShadow = true;
    kneeJoint.add(sock);

    const sockStripe = new THREE.Mesh(sockStripeGeo, matCoral);
    sockStripe.position.set(0, -0.23, -0.004);
    kneeJoint.add(sockStripe);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.44, 0);
    ankleJoint.rotation.y = side * 0.06;
    kneeJoint.add(ankleJoint);

    // Exact ground contact math: 1.06 - 0.02 - 0.48 - 0.44 - 0.110 - 0.010 = 0.000!
    const sole = new THREE.Mesh(soleGeo, matShoeSole);
    sole.position.set(0, -0.11, 0.02);
    sole.castShadow = true;
    sole.receiveShadow = true;
    ankleJoint.add(sole);

    const upper = new THREE.Mesh(shoeUpperGeo, matCap);
    upper.position.set(0, -0.072, 0.05);
    upper.castShadow = true;
    upper.receiveShadow = true;
    ankleJoint.add(upper);

    const toeCap = new THREE.Mesh(shoeToeGeo, matShoeSole);
    toeCap.position.set(0, -0.068, 0.185);
    toeCap.castShadow = true;
    ankleJoint.add(toeCap);

    const heelCap = new THREE.Mesh(shoeHeelGeo, matCoral);
    heelCap.position.set(0, -0.068, -0.066);
    heelCap.castShadow = true;
    ankleJoint.add(heelCap);

    // Padded sneaker tongue behind double velcro straps (coral front, cream back)
    const tongue = new THREE.Mesh(shoeTongueGeo, matCap);
    tongue.position.set(0, 0.018, 0.068);
    tongue.rotation.x = -0.34;
    ankleJoint.add(tongue);

    const strap1 = new THREE.Mesh(velcroStrapGeo, matCoral);
    strap1.position.set(0, 0.006, 0.11);
    strap1.scale.set(0.95, 0.85, 1.3);
    ankleJoint.add(strap1);

    const strap2 = new THREE.Mesh(velcroStrapGeo, matCream);
    strap2.position.set(0, 0.016, 0.045);
    strap2.scale.set(0.98, 0.85, 1.3);
    ankleJoint.add(strap2);

    return { hipJoint, kneeJoint, ankleJoint };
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
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}
