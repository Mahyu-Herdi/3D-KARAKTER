import * as THREE from 'three';
import { createSneakerSoleShape, type SmoothCharOptions } from './smoothHelpers';

export function createSoftFabricMat(
  opts: SmoothCharOptions,
  color: number,
  style: 'fabric' | 'denim' | 'rubber' = 'fabric',
  extra?: Partial<THREE.MeshPhysicalMaterialParameters>,
) {
  const mapEntry = opts.surfaceMaps[style];
  const normalStrength = style === 'denim' ? 0.3 : style === 'rubber' ? 0.18 : 0.2;
  const microMap =
    style !== 'rubber' && !extra?.map
      ? getNeutralMicroMap(style === 'denim' ? 'denim' : 'cotton', 3, 3)
      : undefined;
  return opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color,
      ...(microMap ? { map: microMap } : {}),
      normalMap: mapEntry.normalMap,
      normalScale: new THREE.Vector2(normalStrength, normalStrength),
      roughnessMap: mapEntry.roughnessMap,
      roughness: style === 'rubber' ? 0.72 : 0.9,
      metalness: 0.0,
      sheen: style === 'rubber' ? 0.0 : style === 'denim' ? 0.18 : 0.2,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.3),
      sheenRoughness: 0.86,
      flatShading: false,
      envMapIntensity: style === 'rubber' ? 0.42 : 0.38,
      ...extra,
    }),
  );
}

export function createSkinMat(opts: SmoothCharOptions, hex: number, darkHex: number, blushHex: number) {
  const skinMicroMap = getNeutralMicroMap('skin', 2, 2);
  const matSkin = opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: hex,
      map: skinMicroMap,
      normalMap: opts.surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.095, 0.095),
      roughnessMap: opts.surfaceMaps.skin.roughnessMap,
      roughness: 0.77,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(hex).lerp(new THREE.Color(0xffdfd0), 0.45),
      sheenRoughness: 0.8,
      clearcoat: 0.015,
      clearcoatRoughness: 0.78,
      flatShading: false,
      envMapIntensity: 0.36,
    }),
  );
  const matSkinDark = opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: darkHex,
      map: skinMicroMap,
      normalMap: opts.surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.085, 0.085),
      roughnessMap: opts.surfaceMaps.skin.roughnessMap,
      roughness: 0.8,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(darkHex).lerp(new THREE.Color(0xffd6c2), 0.4),
      sheenRoughness: 0.84,
      clearcoat: 0.01,
      clearcoatRoughness: 0.82,
      flatShading: false,
      envMapIntensity: 0.32,
    }),
  );
  const matBlush = opts.trackMat(
    new THREE.MeshBasicMaterial({
      color: blushHex,
      alphaMap: getSoftBlushAlphaMap(),
      transparent: true,
      opacity: Math.min(0.66, opts.blushOpacity + 0.16),
      depthWrite: false,
    }),
  );
  matSkin.userData.customizerSkin = 'base';
  matSkinDark.userData.customizerSkin = 'dark';
  return { matSkin, matSkinDark, matBlush };
}

export function createHairMat(opts: SmoothCharOptions, color: number, roughness = 0.84) {
  const hairMicroMap = getNeutralMicroMap('hair', 3, 2);
  const matteRoughness = Math.max(0.76, Math.min(0.9, roughness < 0.78 ? roughness + 0.3 : roughness));
  return opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color,
      map: hairMicroMap,
      normalMap: opts.surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap: opts.surfaceMaps.hair.roughnessMap,
      roughness: matteRoughness,
      metalness: 0.0,
      sheen: 0.24,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.18),
      sheenRoughness: 0.82,
      clearcoat: 0.02,
      clearcoatRoughness: 0.78,
      flatShading: false,
      envMapIntensity: 0.4,
    }),
  );
}

export function createSmoothStrapRibbon(
  pts: THREE.Vector3[],
  width: number,
  thickness: number,
  segs = 32,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const radialSegs = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const out = new THREE.Vector3(p.x, 0, p.z);
    if (out.lengthSq() < 0.0001) out.copy(up);
    else out.normalize();
    const across = new THREE.Vector3().crossVectors(tangent, out);
    if (across.lengthSq() < 0.0001) across.set(1, 0, 0);
    else across.normalize();
    const normal = new THREE.Vector3().crossVectors(across, tangent).normalize();

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      positions.push(
        p.x + across.x * ca * (width * 0.5) + normal.x * sa * (thickness * 0.5),
        p.y + across.y * ca * (width * 0.5) + normal.y * sa * (thickness * 0.5),
        p.z + across.z * ca * (width * 0.5) + normal.z * sa * (thickness * 0.5),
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

export function buildSelopSandal(opts: {
  ankleJoint: THREE.Group;
  side: 1 | -1;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  matSkin: THREE.Material;
  matSkinDark: THREE.Material;
  matStrap: THREE.Material;
  matSole: THREE.Material;
  matGold?: THREE.Material;
  soleY?: number;
}) {
  const { ankleJoint, side, trackGeo, matSkin, matSkinDark, matStrap, matSole, matGold, soleY = -0.141 } = opts;

  const soleShape = createSneakerSoleShape(0.088, -0.145, 0.25);
  const soleGeo = trackGeo(
    new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.009,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  soleGeo.rotateX(-Math.PI / 2);
  const sole = new THREE.Mesh(soleGeo, matSole);
  sole.position.set(0, soleY, 0.01);
  sole.castShadow = true;
  sole.receiveShadow = true;
  ankleJoint.add(sole);

  // Bare foot inside open selop sandal
  const footGeo = trackGeo(new THREE.SphereGeometry(0.095, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56));
  footGeo.scale(0.84, 0.62, 1.85);
  const foot = new THREE.Mesh(footGeo, matSkin);
  foot.position.set(0, soleY + 0.032, 0.055);
  foot.castShadow = true;
  ankleJoint.add(foot);

  // Subtle sculpted toes
  const toeGeo = trackGeo(new THREE.SphereGeometry(0.022, 12, 10));
  toeGeo.scale(0.9, 0.65, 1.2);
  for (let i = -2; i <= 2; i++) {
    const toe = new THREE.Mesh(toeGeo, i === 0 ? matSkin : matSkinDark);
    toe.position.set((i * 0.028) - side * 0.005, soleY + 0.036, 0.218 - Math.abs(i) * 0.012);
    ankleJoint.add(toe);
  }

  // Smooth leather selop vamp hood across forefoot
  const vampGeo = trackGeo(new THREE.SphereGeometry(0.102, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.5));
  vampGeo.scale(0.92, 0.72, 1.05);
  const vamp = new THREE.Mesh(vampGeo, matStrap);
  vamp.position.set(0, soleY + 0.035, 0.085);
  vamp.castShadow = true;
  ankleJoint.add(vamp);

  if (matGold) {
    const trimGeo = trackGeo(new THREE.TorusGeometry(0.094, 0.008, 8, 24, Math.PI));
    trimGeo.scale(0.96, 0.72, 1.0);
    const trim = new THREE.Mesh(trimGeo, matGold);
    trim.position.set(0, soleY + 0.04, 0.045);
    ankleJoint.add(trim);
  }
}

export function buildSmoothSneaker(opts: {
  ankleJoint: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  matUpper: THREE.Material;
  matSole: THREE.Material;
  matAccent: THREE.Material;
  matLace: THREE.Material;
  soleY: number;
  soleDepth?: number;
  bevel?: number;
  scale?: number;
}) {
  const {
    ankleJoint,
    trackGeo,
    matUpper,
    matSole,
    matAccent,
    matLace,
    soleY,
    soleDepth = 0.052,
    bevel = 0.012,
    scale = 1.0,
  } = opts;

  const soleShape = createSneakerSoleShape(0.096, -0.155, 0.27);
  const soleGeo = trackGeo(
    new THREE.ExtrudeGeometry(soleShape, {
      depth: soleDepth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  soleGeo.rotateX(-Math.PI / 2);
  soleGeo.scale(scale, 1, scale);
  const sole = new THREE.Mesh(soleGeo, matSole);
  sole.position.set(0, soleY, 0.015 * scale);
  sole.castShadow = true;
  sole.receiveShadow = true;
  ankleJoint.add(sole);

  const upperGeo = trackGeo(new THREE.SphereGeometry(0.124, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54));
  upperGeo.scale(0.94 * scale, 0.9, 1.98 * scale);
  const upper = new THREE.Mesh(upperGeo, matUpper);
  upper.position.set(0, soleY + 0.05, 0.055 * scale);
  upper.castShadow = true;
  upper.receiveShadow = true;
  ankleJoint.add(upper);

  const toeGeo = trackGeo(new THREE.SphereGeometry(0.114, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52));
  toeGeo.scale(0.94 * scale, 0.58, 1.04 * scale);
  const toeCap = new THREE.Mesh(toeGeo, matSole);
  toeCap.position.set(0, soleY + 0.054, 0.225 * scale);
  toeCap.castShadow = true;
  ankleJoint.add(toeCap);

  const heelGeo = trackGeo(new THREE.SphereGeometry(0.11, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  heelGeo.scale(0.95 * scale, 0.64, 0.94 * scale);
  const heel = new THREE.Mesh(heelGeo, matAccent);
  heel.position.set(0, soleY + 0.057, -0.088 * scale);
  heel.castShadow = true;
  ankleJoint.add(heel);

  const tongueGeo = trackGeo(new THREE.CapsuleGeometry(0.044 * scale, 0.042 * scale, 6, 12));
  tongueGeo.scale(1.12, 0.85, 0.36);
  const tongue = new THREE.Mesh(tongueGeo, matUpper);
  tongue.position.set(0, soleY + 0.165, 0.092 * scale);
  tongue.rotation.x = -0.35;
  ankleJoint.add(tongue);

  const laceGeo = trackGeo(new THREE.CapsuleGeometry(0.0085 * scale, 0.096 * scale, 6, 10));
  laceGeo.rotateZ(Math.PI / 2);
  [0.165, 0.125, 0.085].forEach((zOff, idx) => {
    const lace = new THREE.Mesh(laceGeo, matLace);
    lace.position.set(0, soleY + 0.155 + idx * 0.01, zOff * scale);
    lace.rotation.x = 0.18 - idx * 0.06;
    ankleJoint.add(lace);
  });
}

export function createMohawkTuftGeometry(opts: {
  pts: THREE.Vector3[];
  hw: number;
  hd: number;
  rootColor: number;
  midColor: number;
  tipColor: number;
  taperBase?: number;
  tipMin?: number;
  segs?: number;
  ringSegs?: number;
}): THREE.BufferGeometry {
  const {
    pts,
    hw,
    hd,
    rootColor,
    midColor,
    tipColor,
    taperBase = 0.88,
    tipMin = 0.035,
    segs = 20,
    ringSegs = 12,
  } = opts;
  const curve = new THREE.CatmullRomCurve3(pts);
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const cRoot = new THREE.Color(rootColor);
  const cMid = new THREE.Color(midColor);
  const cTip = new THREE.Color(tipColor);
  const tmp = new THREE.Color();
  const refRight = new THREE.Vector3(1, 0, 0);

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const T = curve.getTangent(t).normalize();

    const sideDir = refRight.clone().addScaledVector(T, -refRight.dot(T));
    if (sideDir.lengthSq() < 1e-6) sideDir.set(1, 0, 0);
    else sideDir.normalize();
    const spineDir = new THREE.Vector3().crossVectors(T, sideDir).normalize();

    // Full root-to-mid body tapering smoothly to a styled spike or soft rounded crop tip
    const bodyTaper =
      t < 0.25
        ? THREE.MathUtils.lerp(taperBase, 1.0, THREE.MathUtils.smoothstep(t, 0.0, 0.25))
        : Math.pow(Math.max(tipMin, 1.0 - Math.pow((t - 0.25) / 0.75, 1.35)), 0.72);
    const rx = hw * bodyTaper;
    const rz = hd * bodyTaper;

    if (t < 0.55) {
      tmp.copy(cRoot).lerp(cMid, THREE.MathUtils.smoothstep(t, 0.2, 0.55));
    } else {
      tmp.copy(cMid).lerp(cTip, THREE.MathUtils.smoothstep(t, 0.55, 0.94));
    }

    for (let j = 0; j <= ringSegs; j++) {
      const ang = (j / ringSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Slight sculpted ridge almond profile (sharper side edges, fuller spine)
      const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 1.15) * rx;
      const sz = Math.sign(sa) * Math.pow(Math.abs(sa), 0.9) * rz;
      positions.push(
        pt.x + sideDir.x * sx + spineDir.x * sz,
        pt.y + sideDir.y * sx + spineDir.y * sz,
        pt.z + sideDir.z * sx + spineDir.z * sz,
      );
      colors.push(tmp.r, tmp.g, tmp.b);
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

  // Cap the tip cleanly
  const tipPt = curve.getPoint(1);
  const tipTan = curve.getTangent(1).normalize();
  const tipCenterIdx = positions.length / 3;
  positions.push(tipPt.x + tipTan.x * 0.006, tipPt.y + tipTan.y * 0.006, tipPt.z + tipTan.z * 0.006);
  colors.push(cTip.r, cTip.g, cTip.b);
  uvs.push(1, 0.5);
  const lastRow = segs * (ringSegs + 1);
  for (let j = 0; j < ringSegs; j++) {
    indices.push(lastRow + j, lastRow + j + 1, tipCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const microMapCache = new Map<string, THREE.CanvasTexture>();

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates a neutral-bright tileable albedo micro-variation texture (0.82..1.0)
 * so multiplying by material.color breaks up flat plastic/clay shading while
 * preserving exact user-selected customizer colors.
 */
export function getNeutralMicroMap(
  kind: 'skin' | 'cotton' | 'denim' | 'hair',
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const key = `${kind}:${repeatX}:${repeatY}`;
  const cached = microMapCache.get(key);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let val = 1.0;
      let rTint = 1.0;
      let gTint = 1.0;
      let bTint = 1.0;

      if (kind === 'skin') {
        // Subtle warm/cool subcutaneous mottling + delicate micro-pores
        const macro =
          Math.sin(u * Math.PI * 2 * 2 + Math.cos(v * Math.PI * 2 * 2) * 0.9) * 0.5 + 0.5;
        const pore = hash2d(x, y, 11);
        const warmSpot =
          Math.sin(u * Math.PI * 2 * 3 + 1.2) * Math.sin(v * Math.PI * 2 * 3 + 0.7) * 0.5 + 0.5;
        val = 0.91 + macro * 0.055 + (pore - 0.5) * 0.045;
        rTint = 1.0;
        gTint = 0.97 + warmSpot * 0.025;
        bTint = 0.94 + warmSpot * 0.035;
      } else if (kind === 'cotton') {
        // Fine jersey slub + soft cross-weave brightness break-up
        const warp = Math.sin(x * (Math.PI / 2.6)) * 0.5 + 0.5;
        const weft = Math.sin(y * (Math.PI / 2.8)) * 0.5 + 0.5;
        const slub = Math.sin(y * 0.35 + hash2d(0, Math.floor(y / 2), 23) * 6.28) * 0.5 + 0.5;
        const grain = (hash2d(x, y, 31) - 0.5) * 0.055;
        val = 0.85 + (warp * 0.45 + weft * 0.55) * 0.08 + slub * 0.045 + grain;
      } else if (kind === 'denim') {
        // Authentic diagonal twill ridges + gentle washed slub fade
        const twill = Math.sin(((x + y) % 6) / 6 * Math.PI * 2) * 0.5 + 0.5;
        const wash =
          Math.sin(u * Math.PI * 2 * 2 + Math.sin(v * Math.PI * 2 * 3) * 0.7) * 0.5 + 0.5;
        const speck = (hash2d(x, y, 47) - 0.5) * 0.075;
        val = 0.78 + twill * 0.13 + wash * 0.08 + speck;
      } else {
        // Directional hair strand streaks breaking solid helmet highlights
        const strand = Math.sin(x * (Math.PI / 1.8) + Math.sin(v * Math.PI * 2) * 0.8) * 0.5 + 0.5;
        const cluster = Math.sin(x * (Math.PI / 6.5) + 0.6) * 0.5 + 0.5;
        const fine = (hash2d(x, Math.floor(y / 3), 59) - 0.5) * 0.07;
        val = 0.72 + strand * 0.17 + cluster * 0.1 + fine;
      }

      const idx = (y * size + x) * 4;
      d[idx] = Math.round(THREE.MathUtils.clamp(val * rTint, 0, 1) * 255);
      d[idx + 1] = Math.round(THREE.MathUtils.clamp(val * gTint, 0, 1) * 255);
      d[idx + 2] = Math.round(THREE.MathUtils.clamp(val * bTint, 0, 1) * 255);
      d[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  microMapCache.set(key, tex);
  return tex;
}

const irisMapCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates an equirectangular iris texture mapped natively onto Three.js SphereGeometry
 * facing +Z: dark limbal outer ring, warm radial iris fibers, and soft upper-lid shade.
 */
export function getDetailedIrisTexture(
  baseHex = '#5b3922',
  rimHex = '#1a110b',
  glowHex = '#9e6839',
): THREE.CanvasTexture {
  const key = `${baseHex}:${rimHex}:${glowHex}`;
  const cached = irisMapCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;

  const cBase = new THREE.Color(baseHex);
  const cRim = new THREE.Color(rimHex);
  const cGlow = new THREE.Color(glowHex);
  const cTmp = new THREE.Color();

  for (let py = 0; py < h; py++) {
    const v = 1 - py / (h - 1);
    const theta = (1 - v) * Math.PI;
    const sinT = Math.sin(theta);
    const ny = Math.cos(theta);
    for (let px = 0; px < w; px++) {
      const u = px / (w - 1);
      const phi = u * Math.PI * 2;
      const nx = -Math.cos(phi) * sinT;
      const nz = Math.sin(phi) * sinT;

      if (nz <= 0) {
        cTmp.copy(cRim);
      } else {
        const rad = THREE.MathUtils.clamp(Math.hypot(nx, ny), 0, 1);
        const ang = Math.atan2(ny, nx);
        const fiber =
          Math.sin(ang * 42 + Math.sin(rad * 14) * 0.7) * 0.5 +
          0.5 +
          (Math.sin(ang * 88 + rad * 9) * 0.5 + 0.5) * 0.35;
        const fNorm = fiber / 1.35;

        // Inner amber glow ring around pupil -> warm brown mid iris -> crisp dark limbal ring
        const innerMix = 1 - THREE.MathUtils.smoothstep(rad, 0.25, 0.62);
        const limbalMix = THREE.MathUtils.smoothstep(rad, 0.74, 0.96);
        cTmp.copy(cBase).lerp(cGlow, innerMix * (0.48 + fNorm * 0.34));
        cTmp.multiplyScalar(0.84 + fNorm * 0.26);
        cTmp.lerp(cRim, limbalMix);

        // Soft upper eyelid ambient occlusion shadow for recessed natural depth
        if (ny > 0.15) {
          cTmp.multiplyScalar(THREE.MathUtils.lerp(1.0, 0.58, THREE.MathUtils.smoothstep(ny, 0.15, 0.85)));
        }
      }

      const idx = (py * w + px) * 4;
      d[idx] = Math.round(THREE.MathUtils.clamp(cTmp.r, 0, 1) * 255);
      d[idx + 1] = Math.round(THREE.MathUtils.clamp(cTmp.g, 0, 1) * 255);
      d[idx + 2] = Math.round(THREE.MathUtils.clamp(cTmp.b, 0, 1) * 255);
      d[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  irisMapCache.set(key, tex);
  return tex;
}

let cachedBlushAlpha: THREE.CanvasTexture | null = null;

/**
 * Generates a soft Gaussian-like equirectangular alpha map for flattened SphereGeometry
 * blush meshes facing +Z so cheek warmth blends organically with zero sticker edge.
 */
export function getSoftBlushAlphaMap(): THREE.CanvasTexture {
  if (cachedBlushAlpha) return cachedBlushAlpha;

  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let py = 0; py < h; py++) {
    const v = 1 - py / (h - 1);
    const theta = (1 - v) * Math.PI;
    const sinT = Math.sin(theta);
    const ny = Math.cos(theta);
    for (let px = 0; px < w; px++) {
      const u = px / (w - 1);
      const phi = u * Math.PI * 2;
      const nx = -Math.cos(phi) * sinT;
      const nz = Math.sin(phi) * sinT;

      const rad = nz > 0 ? Math.hypot(nx, ny) : 1;
      const alpha = Math.pow(Math.max(0, 1 - THREE.MathUtils.smoothstep(rad, 0.0, 0.92)), 1.65);
      const byte = Math.round(alpha * 255);
      const idx = (py * w + px) * 4;
      d[idx] = byte;
      d[idx + 1] = byte;
      d[idx + 2] = byte;
      d[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  cachedBlushAlpha = tex;
  return tex;
}



