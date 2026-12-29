import * as THREE from 'three';
import {
  computeSkirtClothDeform,
  type SecondarySpringState,
  type SkirtLegPose,
} from './smoothHelpers';

export interface SarungRingLevel {
  y: number;
  rx: number;
  rz: number;
  p: number;
  zOff: number;
  foldAmp: number;
  wrapStep: number;
}

export function evalSarungRingPoint(
  levels: readonly SarungRingLevel[],
  r: number,
  a: number,
  overlapAngle = Math.PI * 0.5 + 0.18,
): { x: number; y: number; z: number } {
  const { y, rx, rz, p, zOff, foldAmp, wrapStep } = levels[r];
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const baseX = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx;
  const baseZ = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rz + zOff;

  // Real front overlapping wrap step (right flap folds neatly over left side)
  const d = Math.atan2(Math.sin(a - overlapAngle), Math.cos(a - overlapAngle));
  const approach = THREE.MathUtils.smoothstep(d, -0.56, -0.015);
  const drop = 1 - THREE.MathUtils.smoothstep(d, -0.015, 0.095);
  const overlapBump = wrapStep * approach * drop;
  const drapeWave = foldAmp * (Math.cos(a * 5 - 0.35) * 0.55 + Math.sin(a * 3 + 0.8) * 0.45);
  const radOffset = overlapBump + drapeWave;

  return {
    x: baseX + ca * radOffset,
    y,
    z: baseZ + sa * radOffset,
  };
}

export function createSarungOuterGeometry(
  levels: readonly SarungRingLevel[],
  segs = 64,
  overlapAngle = Math.PI * 0.5 + 0.18,
): THREE.BufferGeometry {
  const rows = levels.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const pt = evalSarungRingPoint(levels, r, u * Math.PI * 2, overlapAngle);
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

  // Cap top tucked inside waist so there is no gap from above
  const topStart = (rows - 1) * (segs + 1);
  const topCenterIdx = positions.length / 3;
  positions.push(0, levels[rows - 1].y, levels[rows - 1].zOff);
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

export function createSarungInnerGeometry(
  levels: readonly SarungRingLevel[],
  segs = 64,
  overlapAngle = Math.PI * 0.5 + 0.18,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const botZOff = levels[0].zOff;
  const botY = levels[0].y;
  const innerScale = 0.86;

  // Row 0: bottom hem rim slightly inset to avoid z-fighting outer cloth
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    const pt = evalSarungRingPoint(levels, 0, u * Math.PI * 2, overlapAngle);
    positions.push(pt.x * 0.982, pt.y + 0.006, (pt.z - botZOff) * 0.982 + botZOff);
    uvs.push(u, 0);
  }
  // Row 1: inner tucked fabric sleeve rising cleanly into shadow cavity
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    const pt = evalSarungRingPoint(levels, 0, u * Math.PI * 2, overlapAngle);
    positions.push(pt.x * innerScale, pt.y + 0.17, (pt.z - botZOff) * innerScale + botZOff);
    uvs.push(u, 1);
  }

  // Winding points inward/downward so low viewing angles see shadowed cloth interior
  for (let s = 0; s < segs; s++) {
    const a = s;
    const b = s + 1;
    const c = segs + 1 + s;
    const d = c + 1;
    indices.push(a, b, d, a, d, c);
  }

  const ceilingIdx = positions.length / 3;
  positions.push(0, botY + 0.21, botZOff);
  uvs.push(0.5, 1);
  const innerStart = segs + 1;
  for (let s = 0; s < segs; s++) {
    indices.push(ceilingIdx, innerStart + s, innerStart + s + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createSarungConformalRimGeometry(
  levels: readonly SarungRingLevel[],
  ringIdx: number,
  yOffset: number,
  tubeRadius: number,
  radialScale = 1.003,
  overlapAngle = Math.PI * 0.5 + 0.18,
): THREE.BufferGeometry {
  const segs = 64;
  const zOff = levels[ringIdx].zOff;
  const pts: THREE.Vector3[] = [];
  for (let s = 0; s < segs; s++) {
    const a = (s / segs) * Math.PI * 2;
    const pt = evalSarungRingPoint(levels, ringIdx, a, overlapAngle);
    pts.push(new THREE.Vector3(pt.x * radialScale, pt.y + yOffset, (pt.z - zOff) * radialScale + zOff));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 72, tubeRadius, 10, true);
}

export function createSarungRollGeometry(opts: {
  centerY: number;
  rx: number;
  rz: number;
  tubeR: number;
  tubeY: number;
  zOff: number;
  p?: number;
  overlapAngle?: number;
  uSegs?: number;
  vSegs?: number;
}): THREE.BufferGeometry {
  const {
    centerY,
    rx,
    rz,
    tubeR,
    tubeY,
    zOff,
    p = 2.18,
    overlapAngle = Math.PI * 0.5 + 0.2,
    uSegs = 64,
    vSegs = 16,
  } = opts;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= vSegs; j++) {
    const v = j / vSegs;
    const phi = v * Math.PI * 2;
    const cPhi = Math.cos(phi);
    const sPhi = Math.sin(phi);
    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const baseX = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * rx;
      const baseZ = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p) * rz + zOff;

      // Natural rolled fabric gather & thicker front overlap tuck
      const d = Math.atan2(Math.sin(a - overlapAngle), Math.cos(a - overlapAngle));
      const tuckBulge = Math.exp(-Math.pow(d / 0.34, 2)) * 0.0085;
      const gather = Math.cos(a * 12) * 0.0028 + Math.sin(a * 7 + 0.4) * 0.0022;
      const rLocal = tubeR + tuckBulge + gather * Math.max(0.25, cPhi * 0.5 + 0.5);
      const yLocal = tubeY + tuckBulge * 0.6;

      positions.push(baseX + ca * cPhi * rLocal, centerY + sPhi * yLocal, baseZ + sa * cPhi * rLocal);
      uvs.push(u, v * 0.28);
    }
  }

  for (let j = 0; j < vSegs; j++) {
    for (let i = 0; i < uSegs; i++) {
      const a = j * (uSegs + 1) + i;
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

export function subdivideSarungLevels(
  levels: readonly SarungRingLevel[],
): SarungRingLevel[] {
  const out: SarungRingLevel[] = [];
  for (let i = 0; i < levels.length; i++) {
    const a = levels[i];
    out.push(a);
    if (i < levels.length - 1) {
      const b = levels[i + 1];
      out.push({
        y: (a.y + b.y) * 0.5,
        rx: (a.rx + b.rx) * 0.5,
        rz: (a.rz + b.rz) * 0.5,
        p: (a.p + b.p) * 0.5,
        zOff: (a.zOff + b.zOff) * 0.5,
        foldAmp: (a.foldAmp + b.foldAmp) * 0.5,
        wrapStep: (a.wrapStep + b.wrapStep) * 0.5,
      });
    }
  }
  return out;
}

export function createSarungStrideUpdater(
  geometries: THREE.BufferGeometry[],
  topY: number,
  botY: number,
  waistPinY = 0.02,
  legHalfX = 0.155,
  innerGeoIndex = 1,
): (
  walkWeight: number,
  swing: number,
  spring?: SecondarySpringState,
  elapsed?: number,
  legPose?: SkirtLegPose,
) => void {
  const height = Math.max(0.1, topY - botY);
  const snapshots = geometries.map((geo, idx) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    return {
      geo,
      pos,
      base: Float32Array.from(pos.array as Float32Array),
      margin: idx === innerGeoIndex ? 0.004 : 0.026,
    };
  });
  let isDeformed = false;

  return (
    walkWeight: number,
    swing: number,
    spring?: SecondarySpringState,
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
    const energy =
      walkWeight + Math.abs(lagFwd) + Math.abs(lagSide) + Math.abs(turnLag) + Math.abs(bounce) + poseEnergy;
    if (energy < 0.002 && !isDeformed) return;

    const activeWalk = walkWeight < 0.002 ? 0 : walkWeight;
    const absSwing = Math.abs(swing);
    const airWeight = legPose?.airWeight ?? 0;
    const zExpand = activeWalk * (0.2 + absSwing * 0.14) + Math.abs(lagFwd) * 0.11;
    const xExpand = activeWalk * 0.03 + Math.abs(turnLag) * 0.075 + Math.abs(lagSide) * 0.07;
    const inertiaZ = -lagFwd * 0.11;
    const inertiaX = -lagSide * 0.1 + turnLag * 0.05;

    for (const { geo, pos, base, margin } of snapshots) {
      const arr = pos.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = base[i];
        const by = base[i + 1];
        const bz = base[i + 2];
        const t = THREE.MathUtils.clamp((topY - by) / height, 0, 1);
        const drape = Math.pow(t, 1.32);
        const sideFactor = THREE.MathUtils.clamp(bx / 0.21, -1, 1);
        // leftLeg (+X) goes -Z when swing > 0; rightLeg (-X) goes +Z
        const legPushZ = -sideFactor * swing;
        const ang = Math.atan2(bz, bx);
        const foldRipple =
          Math.sin(ang * 4.0 + elapsed * 2.8) *
          (0.004 + Math.min(0.011, (Math.abs(lagFwd) + Math.abs(lagSide)) * 0.022));
        const deformed = legPose
          ? computeSkirtClothDeform({
              bx,
              byHips: by,
              bz,
              pose: legPose,
              waistPinY,
              legHalfX,
              extraKneePush: 0.056,
              depthPadScale: 0.58,
              capsuleMargin: margin,
            })
          : { x: bx, y: by, z: bz, poseBlend: 0 };
        const walkPushAtten = 1 - deformed.poseBlend;
        const airFlare = airWeight * 0.08 * drape;
        const airFlutter = airWeight * Math.sin(ang * 4.0 + elapsed * 6.8) * 0.009 * drape;
        const liftY =
          drape * (activeWalk * walkPushAtten * 0.014 + Math.abs(lagFwd) * 0.018 + airWeight * 0.022 - bounce * 0.045);
        arr[i] =
          deformed.x * (1 + drape * (xExpand + airFlare * 0.45)) +
          drape * (inertiaX + Math.cos(ang) * foldRipple) +
          Math.cos(ang) * airFlutter;
        arr[i + 1] = deformed.y + liftY;
        arr[i + 2] =
          deformed.z * (1 + drape * (zExpand * walkPushAtten + airFlare)) +
          drape * (activeWalk * walkPushAtten * (legPushZ * 0.105) + inertiaZ + Math.sin(ang) * foldRipple) +
          Math.sin(ang) * airFlutter;
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
    isDeformed = energy >= 0.002;
  };
}

