import * as THREE from 'three';
import {
  buildSculptedFace,
  buildSculptedHand,
  buildSmoothEars,
  buildSmoothGlasses,
  computeSkirtClothDeform,
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createDomeSleeveGeometry,
  createDrapedTrouserGeometry,
  createHairCapGeometry,
  createSculptedHairLockGeometry,
  createSculptedHeadGeometry,
  createSneakerSoleShape,
  createTailoredCollarGeometry,
  createTorsoBandGeometry,
  createTorsoLoftGeometry,
  makeHeadEvaluator,
  type SecondarySpringState,
  type SkirtLegPose,
  type SmoothCharOptions,
  type TorsoLevel,
} from './smoothHelpers';

function createSoftFabricMat(
  opts: SmoothCharOptions,
  color: number,
  style: 'fabric' | 'denim' | 'rubber' = 'fabric',
  extra?: Partial<THREE.MeshPhysicalMaterialParameters>,
) {
  const mapEntry = opts.surfaceMaps[style];
  return opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color,
      normalMap: mapEntry.normalMap,
      normalScale: new THREE.Vector2(style === 'denim' ? 0.032 : 0.028, style === 'denim' ? 0.032 : 0.028),
      roughnessMap: mapEntry.roughnessMap,
      roughness: style === 'rubber' ? 0.44 : 0.88,
      metalness: 0.02,
      sheen: style === 'rubber' ? 0.0 : 0.16,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35),
      sheenRoughness: 0.84,
      flatShading: false,
      envMapIntensity: 0.44,
      ...extra,
    }),
  );
}

function createSkinMat(opts: SmoothCharOptions, hex: number, darkHex: number, blushHex: number) {
  const matSkin = opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: hex,
      normalMap: opts.surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.022, 0.022),
      roughnessMap: opts.surfaceMaps.skin.roughnessMap,
      roughness: 0.71,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(hex).lerp(new THREE.Color(0xffdfd0), 0.45),
      sheenRoughness: 0.78,
      clearcoat: 0.07,
      clearcoatRoughness: 0.62,
      flatShading: false,
      envMapIntensity: 0.39,
    }),
  );
  const matSkinDark = opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: darkHex,
      normalMap: opts.surfaceMaps.skin.normalMap,
      normalScale: new THREE.Vector2(0.018, 0.018),
      roughnessMap: opts.surfaceMaps.skin.roughnessMap,
      roughness: 0.74,
      metalness: 0.0,
      sheen: 0.12,
      sheenColor: new THREE.Color(darkHex).lerp(new THREE.Color(0xffd6c2), 0.4),
      sheenRoughness: 0.82,
      clearcoat: 0.04,
      clearcoatRoughness: 0.68,
      flatShading: false,
      envMapIntensity: 0.34,
    }),
  );
  const matBlush = opts.trackMat(
    new THREE.MeshBasicMaterial({
      color: blushHex,
      transparent: true,
      opacity: opts.blushOpacity,
      depthWrite: false,
    }),
  );
  matSkin.userData.customizerSkin = 'base';
  matSkinDark.userData.customizerSkin = 'dark';
  return { matSkin, matSkinDark, matBlush };
}

function createHairMat(opts: SmoothCharOptions, color: number, roughness = 0.84) {
  const matteRoughness = Math.max(0.8, Math.min(0.92, roughness < 0.78 ? roughness + 0.34 : roughness));
  return opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color,
      normalMap: opts.surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.055, 0.055),
      roughness: matteRoughness,
      metalness: 0.02,
      sheen: 0.12,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.18),
      sheenRoughness: 0.85,
      clearcoat: 0.04,
      clearcoatRoughness: 0.78,
      flatShading: false,
      envMapIntensity: 0.42,
    }),
  );
}

function createSmoothStrapRibbon(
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

function buildSelopSandal(opts: {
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

function buildSmoothSneaker(opts: {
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

// =========================================================================
// 4. DEK DUN (Bocah 8-10th slim, kaos hijau strip krem, celana pendek denim,
//    rambut punk mohawk hijau, sandal jepit hijau terbalik! y = 0.000)
// =========================================================================
function createDekDunFadeCapGeometry(
  evalHead: (nx: number, ny: number, nz: number, radius?: number) => [number, number, number],
  radius = 0.36,
): THREE.BufferGeometry {
  const uSegs = 64;
  const vSegs = 26;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const colSkinBlend = new THREE.Color(0x524844);
  const colFadeLow = new THREE.Color(0x313842);
  const colFadeMid = new THREE.Color(0x222830);
  const colMohawkBase = new THREE.Color(0x161b21);
  const tmp = new THREE.Color();

  for (let r = 0; r <= vSegs; r++) {
    const v = r / vSegs;
    for (let c = 0; c <= uSegs; c++) {
      const u = c / uSegs;
      const theta = u * Math.PI * 2;
      const wrapped = Math.atan2(Math.sin(theta), Math.cos(theta));
      const a = Math.abs(wrapped);

      const frontMask = 1 - THREE.MathUtils.smoothstep(a, 0.52, 1.82);
      let nyBot = THREE.MathUtils.lerp(-0.34, 0.46, frontMask);
      nyBot -= Math.exp(-Math.pow((a - 1.24) / 0.14, 2)) * 0.17;
      nyBot += Math.exp(-Math.pow((a - 1.66) / 0.24, 2)) * 0.5;
      nyBot = THREE.MathUtils.clamp(nyBot, -0.46, 0.62);

      const ny = THREE.MathUtils.lerp(nyBot, 1.0, v);
      const rHoriz = Math.sqrt(Math.max(0, 1 - ny * ny));
      const nx = Math.sin(theta) * rHoriz;
      const nz = Math.cos(theta) * rHoriz;
      const [bx, by, bz] = evalHead(nx, ny, nz, radius);

      // Sleek skin-fade sides/nape rising into a subtle cushioned central mohawk track
      const mohawkTrack = Math.exp(-Math.pow(nx / 0.24, 2)) * THREE.MathUtils.smoothstep(v, 0.15, 0.55);
      const rootBlend = THREE.MathUtils.smoothstep(v, 0.0, 0.14);
      const sideThick = THREE.MathUtils.lerp(0.004, 0.011, THREE.MathUtils.smoothstep(v, 0.05, 0.6));
      const thick = THREE.MathUtils.lerp(-0.0025, sideThick + mohawkTrack * 0.014, rootBlend);
      const len = Math.hypot(bx, by, bz) || 1;
      positions.push(bx + (bx / len) * thick, by + (by / len) * thick, bz + (bz / len) * thick);
      uvs.push(u * 2, v);

      const fadeT = THREE.MathUtils.smoothstep(v, 0.0, 0.22);
      const upperT = THREE.MathUtils.smoothstep(v, 0.2, 0.72);
      tmp.copy(colSkinBlend).lerp(colFadeLow, fadeT).lerp(colFadeMid, upperT).lerp(colMohawkBase, mohawkTrack);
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

function createMohawkTuftGeometry(opts: {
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

export function buildSmoothDekDunRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, sharedFaceMats } = opts;

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xe8b896, 0xce906b, 0xf0857c);
  const matHairVertex = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      normalMap: opts.surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.055, 0.055),
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.12,
      sheenColor: new THREE.Color(0x4a4c52),
      sheenRoughness: 0.85,
      clearcoat: 0.04,
      clearcoatRoughness: 0.78,
      flatShading: false,
      envMapIntensity: 0.42,
    }),
  );
  const matHair = createHairMat(opts, 0x1b2027, 0.48);
  const matShirt = createSoftFabricMat(opts, 0x3da358, 'fabric');
  const matShirtDark = createSoftFabricMat(opts, 0x1e5c30, 'fabric');
  const matShirtStripe = createSoftFabricMat(opts, 0xe2f5d3, 'fabric');
  const matShorts = createSoftFabricMat(opts, 0x3b4d63, 'denim');
  const matShortsDark = createSoftFabricMat(opts, 0x222e3d, 'denim');
  const matShortsInner = createSoftFabricMat(opts, 0x141a23, 'fabric', { roughness: 0.96, sheen: 0 });
  const matSandalGreen = createSoftFabricMat(opts, 0x309e50, 'rubber');
  const matSandalSole = createSoftFabricMat(opts, 0x185228, 'rubber');
  const matSandalStrap = createSoftFabricMat(opts, 0x6ae088, 'rubber');
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x2b2019, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.68 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.58 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0xc27b6e, roughness: 0.62 }));
  matHair.name = 'colorCore_hair';
  matShirt.name = 'colorCore_top';
  matShirtDark.name = 'colorCore_top_dark';
  matShorts.name = 'colorCore_bottom';
  matShortsDark.name = 'colorCore_bottom_dark';
  matSandalGreen.name = 'colorCore_shoes';
  matSandalSole.name = 'colorCore_shoes_dark';
  matSandalStrap.name = 'colorCore_accent';

  // Hips at y = 1.38 (exact ground: 1.38 - 0.04 - 0.62 - 0.60 - 0.113 - 0.007 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.38, 0);
  root.add(hipsGroup);

  // Smooth contoured denim shorts pelvis enclosing hip joints cleanly (no thigh poke-through)
  const pelvisGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.125, rx: 0.142, rz: 0.12, zOff: -0.004 },
        { y: -0.065, rx: 0.258, rz: 0.156, zOff: -0.006 },
        { y: 0.015, rx: 0.284, rz: 0.17, zOff: -0.005 },
        { y: 0.088, rx: 0.27, rz: 0.16, zOff: 0.004 },
        { y: 0.132, rx: 0.236, rz: 0.138, zOff: 0.004 },
      ],
      32,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matShorts);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  // Denim waistband positioned cleanly beneath t-shirt hem
  const waistBandGeo = trackGeo(new THREE.TorusGeometry(0.276, 0.013, 10, 32));
  waistBandGeo.rotateX(Math.PI / 2);
  waistBandGeo.scale(1.0, 1.4, 0.59);
  const waistBand = new THREE.Mesh(waistBandGeo, matShortsDark);
  waistBand.position.set(0, 0.082, 0.003);
  waistBand.castShadow = true;
  hipsGroup.add(waistBand);

  // Cream drawstring ties emerging cleanly from front center of waistband below shirt hem
  ([-1, 1] as const).forEach((s) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.018, 0.088, 0.186),
      new THREE.Vector3(s * 0.032, 0.046, 0.192),
      new THREE.Vector3(s * 0.038, -0.01, 0.178),
    ]);
    const cord = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(c, 14, 0.0075, 8, false)), matShirtStripe);
    cord.castShadow = true;
    hipsGroup.add(cord);
  });

  // Subtle curved front fly seam + front slant pocket trims
  const flyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.012, 0.072, 0.168),
    new THREE.Vector3(0.012, 0.01, 0.168),
    new THREE.Vector3(0.0, -0.035, 0.156),
  ]);
  hipsGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(flyCurve, 12, 0.0065, 8, false)), matShortsDark));

  ([-1, 1] as const).forEach((side) => {
    const pocketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.165, 0.075, 0.132),
      new THREE.Vector3(side * 0.228, 0.042, 0.098),
      new THREE.Vector3(side * 0.268, 0.0, 0.048),
    ]);
    hipsGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(pocketCurve, 12, 0.007, 8, false)), matShortsDark));
  });

  // Back denim patch pockets on pelvis
  const backPocketShape = new THREE.Shape();
  backPocketShape.moveTo(-0.062, 0.048);
  backPocketShape.lineTo(0.062, 0.048);
  backPocketShape.lineTo(0.058, -0.03);
  backPocketShape.quadraticCurveTo(0, -0.062, -0.058, -0.03);
  backPocketShape.closePath();
  const backPocketGeo = trackGeo(
    new THREE.ExtrudeGeometry(backPocketShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
  );
  backPocketGeo.translate(0, 0, -0.007);
  backPocketGeo.rotateX(0.14);
  ([-1, 1] as const).forEach((side) => {
    const bp = new THREE.Mesh(backPocketGeo, matShortsDark);
    bp.position.set(side * 0.12, 0.015, -0.153);
    bp.rotation.y = Math.PI - side * 0.28;
    hipsGroup.add(bp);
  });

  // Slim youth torso with inward lower tuck so spine tilt/twist never opens a waist gap
  const TORSO: readonly TorsoLevel[] = [
    [-0.045, 0.244, 0.144, 2.15, 0.002],
    [0.015, 0.278, 0.166, 2.15, 0.004],
    [0.14, 0.268, 0.16, 2.12, 0.008],
    [0.32, 0.288, 0.172, 2.08, 0.005],
    [0.48, 0.312, 0.182, 2.04, 0.0],
    [0.58, 0.295, 0.17, 2.0, -0.006],
    [0.65, 0.228, 0.148, 1.98, -0.008],
    [0.68, 0.142, 0.122, 1.96, -0.006],
  ];

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.1, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(
    trackGeo(
      createTorsoLoftGeometry(TORSO, 38, {
        kind: 'tee',
        foldAmp: 0.0042,
        collarDip: 0.014,
        armholeInset: 0.01,
      }),
    ),
    matShirt,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Conformal pale lime chest stripe & dark underline band
  const chestBand = new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.37, 0.46, 0.004, 36)), matShirtStripe);
  torsoGroup.add(chestBand);
  const subBand = new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.33, 0.365, 0.004, 36)), matShirtDark);
  torsoGroup.add(subBand);

  const hemRingGeo = trackGeo(createTorsoBandGeometry(TORSO, 0.008, 0.042, 0.004, 36));
  const hemRing = new THREE.Mesh(hemRingGeo, matShirtDark);
  torsoGroup.add(hemRing);

  const collarGeo = trackGeo(
    createTailoredCollarGeometry({
      style: 'crew',
      rx: 0.142,
      rz: 0.122,
      dipFront: 0.014,
      height: 0.02,
      thickness: 0.0065,
      zOff: -0.006,
    }),
  );
  const collar = new THREE.Mesh(collarGeo, matShirtDark);
  collar.position.set(0, 0.668, 0);
  torsoGroup.add(collar);

  // Chest pocket
  const pktGeo = trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.058, 0.06, 0.47, true, 0.009, 10, 8));
  const pkt = new THREE.Mesh(pktGeo, matShirtDark);
  pkt.position.set(0.145, 0.47, 0);
  torsoGroup.add(pkt);

  // Neck & Head
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.66, -0.004);
  spineGroup.add(neckGroup);

  const neckGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.04, rx: 0.11, rz: 0.1, zOff: -0.004 },
        { y: 0.06, rx: 0.088, rz: 0.088, zOff: 0.004 },
        { y: 0.14, rx: 0.082, rz: 0.084, zOff: 0.008 },
      ],
      22,
    ),
  );
  const neckMesh = new THREE.Mesh(neckGeo, matSkin);
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.08, 0.01);
  headGroup.scale.setScalar(0.72);
  neckGroup.add(headGroup);

  const evalDekHead = makeHeadEvaluator({ scaleX: 0.84, scaleY: 1.0, scaleZ: 0.95, chinTaper: 0.24, softKid: true });
  const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalDekHead, 0.36)), matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  buildSmoothEars({ headGroup, trackGeo, matSkin, matSkinDark, xPos: 0.285 });

  // Tapered skin-fade hair cap + sculpted layered green-tipped punk mohawk (zero raw cones!)
  const hairGroup = new THREE.Group();
  hairGroup.name = 'DekDunPunkMohawk';
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  const hairCap = new THREE.Mesh(trackGeo(createDekDunFadeCapGeometry(evalDekHead, 0.36)), matHairVertex);
  hairCap.castShadow = true;
  hairCap.receiveShadow = true;
  hairGroup.add(hairCap);

  // Continuous central mohawk ridge base hugging the top of the skull from forehead to nape
  const mohawkBase = new THREE.Mesh(
    trackGeo(
      createMohawkTuftGeometry({
        pts: [
          new THREE.Vector3(0, 0.165, 0.295),
          new THREE.Vector3(0, 0.278, 0.228),
          new THREE.Vector3(0, 0.368, 0.075),
          new THREE.Vector3(0, 0.376, -0.075),
          new THREE.Vector3(0, 0.305, -0.225),
          new THREE.Vector3(0, 0.145, -0.325),
          new THREE.Vector3(0, -0.04, -0.345),
        ],
        hw: 0.068,
        hd: 0.042,
        rootColor: 0x161b21,
        midColor: 0x1b2129,
        tipColor: 0x181d24,
        taperBase: 0.72,
      }),
    ),
    matHairVertex,
  );
  mohawkBase.castShadow = true;
  hairGroup.add(mohawkBase);

  // 6 overlapping sculpted spiky mohawk tufts (dark roots -> emerald-green tips on front/crown)
  const mohawkTufts = [
    // Front hairline upward quiff
    {
      pts: [
        new THREE.Vector3(0, 0.175, 0.275),
        new THREE.Vector3(0, 0.28, 0.322),
        new THREE.Vector3(0, 0.382, 0.308),
      ],
      hw: 0.044,
      hd: 0.052,
      rootColor: 0x171c22,
      midColor: 0x265439,
      tipColor: 0x45a366,
    },
    // Tall front-crown punk spike
    {
      pts: [
        new THREE.Vector3(0, 0.255, 0.21),
        new THREE.Vector3(0, 0.398, 0.215),
        new THREE.Vector3(0, 0.502, 0.19),
      ],
      hw: 0.052,
      hd: 0.064,
      rootColor: 0x171c22,
      midColor: 0x275b3c,
      tipColor: 0x47a869,
    },
    // Central peak crown spike
    {
      pts: [
        new THREE.Vector3(0, 0.315, 0.088),
        new THREE.Vector3(0, 0.448, 0.072),
        new THREE.Vector3(0, 0.532, 0.035),
      ],
      hw: 0.056,
      hd: 0.068,
      rootColor: 0x171c22,
      midColor: 0x244f36,
      tipColor: 0x3b915a,
    },
    // Mid-back crown spike
    {
      pts: [
        new THREE.Vector3(0, 0.322, -0.042),
        new THREE.Vector3(0, 0.432, -0.082),
        new THREE.Vector3(0, 0.488, -0.138),
      ],
      hw: 0.052,
      hd: 0.064,
      rootColor: 0x171c22,
      midColor: 0x1f362c,
      tipColor: 0x2d6644,
    },
    // Upper occiput back sweep
    {
      pts: [
        new THREE.Vector3(0, 0.262, -0.182),
        new THREE.Vector3(0, 0.338, -0.252),
        new THREE.Vector3(0, 0.362, -0.322),
      ],
      hw: 0.046,
      hd: 0.054,
      rootColor: 0x171c22,
      midColor: 0x1d242b,
      tipColor: 0x26323a,
    },
    // Tapered rear nape crest tail
    {
      pts: [
        new THREE.Vector3(0, 0.135, -0.28),
        new THREE.Vector3(0, 0.172, -0.352),
        new THREE.Vector3(0, 0.162, -0.412),
      ],
      hw: 0.038,
      hd: 0.045,
      rootColor: 0x171c22,
      midColor: 0x1c2229,
      tipColor: 0x222932,
    },
  ];

  const mohawkPivot = new THREE.Group();
  mohawkPivot.position.set(0, 0.24, 0);
  hairGroup.add(mohawkPivot);

  for (const tuft of mohawkTufts) {
    const mesh = new THREE.Mesh(trackGeo(createMohawkTuftGeometry(tuft)), matHairVertex);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(0, -0.24, 0);
    mohawkPivot.add(mesh);
  }

  // Flanking layered side-crest tufts + neat short temple sideburns
  ([-1, 1] as const).forEach((side) => {
    const sideCrest = new THREE.Mesh(
      trackGeo(
        createMohawkTuftGeometry({
          pts: [
            new THREE.Vector3(side * 0.042, 0.255, 0.195),
            new THREE.Vector3(side * 0.048, 0.355, 0.125),
            new THREE.Vector3(side * 0.034, 0.418, 0.055),
          ],
          hw: 0.032,
          hd: 0.042,
          rootColor: 0x171c22,
          midColor: 0x1e2829,
          tipColor: 0x2c563d,
        }),
      ),
      matHairVertex,
    );
    sideCrest.castShadow = true;
    hairGroup.add(sideCrest);

    const sideRear = new THREE.Mesh(
      trackGeo(
        createMohawkTuftGeometry({
          pts: [
            new THREE.Vector3(side * 0.04, 0.288, -0.035),
            new THREE.Vector3(side * 0.044, 0.348, -0.115),
            new THREE.Vector3(side * 0.03, 0.362, -0.2),
          ],
          hw: 0.03,
          hd: 0.038,
          rootColor: 0x171c22,
          midColor: 0x1d232b,
          tipColor: 0x232a34,
        }),
      ),
      matHairVertex,
    );
    sideRear.castShadow = true;
    hairGroup.add(sideRear);

    // Neat short boy sideburn in front of ear
    const sbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.274, 0.11, 0.088),
      new THREE.Vector3(side * 0.285, 0.065, 0.072),
      new THREE.Vector3(side * 0.282, 0.025, 0.052),
    ]);
    const sbMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(sbCurve, 10, 0.012, 8, false)), matHair);
    hairGroup.add(sbMesh);
  });

  const face = buildSculptedFace({
    headGroup,
    trackGeo,
    trackMat,
    matSkin,
    matNose: matSkinDark,
    matIris,
    matBrow,
    matLip,
    matBlush,
    matLash,
    sharedFaceMats,
    eyeScaleY: 0.62,
    browThickness: 0.015,
  });

  // Arms: short tailored green sleeves with hollow cuffs + bare slim youth arms
  const sleeveGeo = trackGeo(
    createDomeSleeveGeometry(0.215, 0.092, 0.098, 0.114, 0.122, 0.062, 24, {
      cuffFold: true,
      creaseAmp: 0.0032,
    }),
  );
  const sleeveHemGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.015, rx: 0.094, rz: 0.1 },
        { y: 0.008, rx: 0.095, rz: 0.101 },
      ],
      24,
      { creaseAmp: 0.0018, cuffFold: false },
    ),
  );
  const upperArmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.22, rx: 0.056, rz: 0.058 },
        { y: -0.08, rx: 0.062, rz: 0.066 },
        { y: 0.12, rx: 0.066, rz: 0.07 },
      ],
      18,
    ),
  );
  const forearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.34, rx: 0.04, rz: 0.036 },
        { y: -0.18, rx: 0.052, rz: 0.05 },
        { y: 0.02, rx: 0.056, rz: 0.056 },
      ],
      18,
    ),
  );
  const elbowBallGeo = trackGeo(new THREE.SphereGeometry(0.056, 14, 12));

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.296, 0.538, -0.006);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, matShirt);
    sleeve.position.set(side * 0.012, -0.012, 0);
    sleeve.rotation.z = side * 0.15;
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const sHem = new THREE.Mesh(sleeveHemGeo, matShirtDark);
    sHem.position.set(side * 0.044, -0.214, 0);
    sHem.rotation.z = side * 0.15;
    shoulderGroup.add(sHem);

    const upperArm = new THREE.Mesh(upperArmGeo, matSkin);
    upperArm.position.set(side * 0.052, -0.2, 0);
    upperArm.rotation.z = side * 0.12;
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.075, -0.41, 0);
    shoulderGroup.add(elbowGroup);

    elbowGroup.add(new THREE.Mesh(elbowBallGeo, matSkin));
    const forearm = new THREE.Mesh(forearmGeo, matSkin);
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.34, scale: 0.84, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.54 };
  };

  // Legs: contoured denim shorts + folded cuff + inner leg opening + bare calves + BACKWARDS GREEN FLIP-FLOPS!
  const thighShortGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.35, rx: 0.115, rz: 0.12 },
        { y: -0.2, rx: 0.12, rz: 0.125 },
        { y: -0.06, rx: 0.122, rz: 0.128 },
        { y: 0.02, rx: 0.118, rz: 0.124 },
        { y: 0.07, rx: 0.096, rz: 0.1 },
      ],
      24,
      { creaseAmp: 0.0038, cuffFold: true, cuffHeight: 0.024, cuffFlare: 0.004, seed: 1.5 },
    ),
  );
  const shortHemGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.014, rx: 0.117, rz: 0.122 },
        { y: 0.014, rx: 0.116, rz: 0.121 },
      ],
      24,
      { creaseAmp: 0.002, cuffFold: false },
    ),
  );
  const shortInnerGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.01, 24));
  shortInnerGeo.scale(1.0, 1.0, 1.043);

  const sideCargoShape = new THREE.Shape();
  sideCargoShape.moveTo(-0.056, 0.068);
  sideCargoShape.lineTo(0.056, 0.068);
  sideCargoShape.lineTo(0.052, -0.068);
  sideCargoShape.lineTo(-0.052, -0.068);
  sideCargoShape.closePath();
  const sideCargoGeo = trackGeo(
    new THREE.ExtrudeGeometry(sideCargoShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    }),
  );
  sideCargoGeo.translate(0, 0, -0.008);
  sideCargoGeo.rotateY(Math.PI / 2);

  const bareThighGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.62, rx: 0.078, rz: 0.082 },
        { y: -0.45, rx: 0.088, rz: 0.092 },
        { y: -0.28, rx: 0.094, rz: 0.098 },
      ],
      20,
    ),
  );
  const calfGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.62, rx: 0.062, rz: 0.066 },
        { y: -0.4, rx: 0.076, rz: 0.082 },
        { y: -0.18, rx: 0.086, rz: 0.094, zOff: -0.014 },
        { y: 0.03, rx: 0.08, rz: 0.084 },
      ],
      20,
    ),
  );
  const kneeCapGeo = trackGeo(new THREE.SphereGeometry(0.075, 16, 14));
  kneeCapGeo.scale(0.98, 1.0, 1.02);
  const sandalSoleShape = createSneakerSoleShape(0.086, -0.15, 0.24);
  const sandalSoleGeo = trackGeo(
    new THREE.ExtrudeGeometry(sandalSoleShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.007,
      bevelSegments: 2,
      curveSegments: 14,
    }),
  );
  sandalSoleGeo.rotateX(-Math.PI / 2);

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.138, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thighShort = new THREE.Mesh(thighShortGeo, matShorts);
    thighShort.castShadow = true;
    thighShort.receiveShadow = true;
    hipJoint.add(thighShort);

    const shortHem = new THREE.Mesh(shortHemGeo, matShortsDark);
    shortHem.position.y = -0.345;
    shortHem.castShadow = true;
    hipJoint.add(shortHem);

    const shortInner = new THREE.Mesh(shortInnerGeo, matShortsInner);
    shortInner.position.y = -0.346;
    hipJoint.add(shortInner);

    const sidePocket = new THREE.Mesh(sideCargoGeo, matShortsDark);
    sidePocket.position.set(side * 0.118, -0.2, 0);
    sidePocket.castShadow = true;
    hipJoint.add(sidePocket);

    const bareThigh = new THREE.Mesh(bareThighGeo, matSkin);
    bareThigh.castShadow = true;
    hipJoint.add(bareThigh);

    const kneeBall = new THREE.Mesh(kneeCapGeo, matSkin);
    kneeBall.position.set(0, -0.62, 0.006);
    hipJoint.add(kneeBall);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.62, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfGeo, matSkin);
    calf.castShadow = true;
    kneeJoint.add(calf);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.6, 0);
    ankleJoint.rotation.y = side * 0.06;
    kneeJoint.add(ankleJoint);

    // Bare foot facing forward (+Z)
    const footGeo = trackGeo(new THREE.SphereGeometry(0.088, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56));
    footGeo.scale(0.84, 0.62, 1.85);
    const foot = new THREE.Mesh(footGeo, matSkin);
    foot.position.set(0, -0.082, 0.052);
    foot.castShadow = true;
    ankleJoint.add(foot);

    const toeGeo = trackGeo(new THREE.SphereGeometry(0.02, 10, 8));
    for (let i = -2; i <= 2; i++) {
      const toe = new THREE.Mesh(toeGeo, i === 0 ? matSkin : matSkinDark);
      toe.position.set(i * 0.026, -0.078, 0.205 - Math.abs(i) * 0.01);
      ankleJoint.add(toe);
    }

    // Backwards Green Flip-Flop (rotated PI around Y so Y-strap sits at the heel!)
    const sandalGroup = new THREE.Group();
    sandalGroup.position.set(0, -0.113, -0.015);
    sandalGroup.rotation.y = Math.PI;
    ankleJoint.add(sandalGroup);

    const sole = new THREE.Mesh(sandalSoleGeo, matSandalSole);
    sole.castShadow = true;
    sole.receiveShadow = true;
    sandalGroup.add(sole);

    const topFootbed = new THREE.Mesh(sandalSoleGeo, matSandalGreen);
    topFootbed.scale.set(0.96, 0.35, 0.97);
    topFootbed.position.y = 0.024;
    sandalGroup.add(topFootbed);

    const strapL = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.072, 0.03, 0.02),
            new THREE.Vector3(-0.042, 0.075, 0.11),
            new THREE.Vector3(0, 0.082, 0.175),
          ]),
          14,
          0.013,
          8,
          false,
        ),
      ),
      matSandalStrap,
    );
    sandalGroup.add(strapL);
    const strapR = new THREE.Mesh(
      trackGeo(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.072, 0.03, 0.02),
            new THREE.Vector3(0.042, 0.075, 0.11),
            new THREE.Vector3(0, 0.082, 0.175),
          ]),
          14,
          0.013,
          8,
          false,
        ),
      ),
      matSandalStrap,
    );
    sandalGroup.add(strapR);

    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.055, 10)), matSandalStrap);
    post.position.set(0, 0.055, 0.175);
    sandalGroup.add(post);

    return { hipJoint, kneeJoint, ankleJoint };
  };

  const updateSecondaryMotion = (
    spring: SecondarySpringState,
    walkWeight: number,
    swing: number,
    elapsed: number,
  ) => {
    const stride = Math.abs(swing) * walkWeight;
    mohawkPivot.rotation.x = THREE.MathUtils.clamp(
      -spring.lagForward * 0.1 + spring.bounce * 0.24 + stride * 0.03 + Math.sin(elapsed * 2.6) * 0.006,
      -0.15,
      0.15,
    );
    mohawkPivot.rotation.z = THREE.MathUtils.clamp(-spring.lagSide * 0.12 - spring.turnLag * 0.1, -0.14, 0.14);
  };

  return {
    hipsGroup,
    spineGroup,
    torsoGroup,
    neckGroup,
    headGroup,
    ...face,
    matBlush,
    updateSecondaryMotion,
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}

// =========================================================================
// 5. OM YEK (Paman Zezen — tinggi & lebar ala Jaksel, overshirt gelap + inner tee,
//    tote bag kanvas, kalung & kacamata di kerah, rambut Oppa Korea comma-part)
// =========================================================================
export function buildSmoothOmYekRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, sharedFaceMats } = opts;

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xe5b493, 0xce9672, 0xe28378);
  const matHair = createHairMat(opts, 0x1e191c, 0.44);
  const matHairHi = createHairMat(opts, 0x322a30, 0.4);
  const matOvershirt = createSoftFabricMat(opts, 0x3b3634, 'fabric');
  const matOvershirtDark = createSoftFabricMat(opts, 0x282423, 'fabric');
  const matTee = createSoftFabricMat(opts, 0xf3ede2, 'fabric');
  const matCargo = createSoftFabricMat(opts, 0xb9aa93, 'denim');
  const matCargoDark = createSoftFabricMat(opts, 0x93846e, 'denim');
  const matTote = createSoftFabricMat(opts, 0xe8e0d0, 'fabric');
  const matToteTrim = createSoftFabricMat(opts, 0x5c4f41, 'fabric');
  const matShoeUpper = createSoftFabricMat(opts, 0xf1eee8, 'rubber');
  const matShoeAccent = createSoftFabricMat(opts, 0x3b3634, 'rubber');
  const matShoeSole = createSoftFabricMat(opts, 0xe3dfd6, 'rubber');
  const matSilver = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8d0d9, roughness: 0.24, metalness: 0.88, envMapIntensity: 1.25 }));
  const matSunglass = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x171416, roughness: 0.12, metalness: 0.3, clearcoat: 0.9, envMapIntensity: 1.3 }));
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x2c221d, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1517, roughness: 0.66 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x171416, roughness: 0.56 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0xb27666, roughness: 0.66 }));
  matHair.name = 'colorCore_hair';
  matHairHi.name = 'colorCore_hair_hi';
  matOvershirt.name = 'colorCore_top';
  matOvershirtDark.name = 'colorCore_top_dark';
  matCargo.name = 'colorCore_bottom';
  matCargoDark.name = 'colorCore_bottom_dark';
  matShoeUpper.name = 'colorCore_shoes';
  matShoeAccent.name = 'colorCore_shoes_dark';
  matTote.name = 'colorCore_accent';
  matToteTrim.name = 'colorCore_accent_dark';

  // Taller & broader than Bayu (hips y = 1.88 -> ground: 1.88 - 0.04 - 0.86 - 0.78 - 0.186 - 0.014 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.88, 0);
  root.add(hipsGroup);

  const pelvisGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.175, rx: 0.19, rz: 0.148, zOff: -0.01 },
        { y: -0.06, rx: 0.395, rz: 0.23, zOff: -0.018 },
        { y: 0.06, rx: 0.405, rz: 0.226, zOff: -0.01 },
        { y: 0.105, rx: 0.394, rz: 0.218, zOff: 0.002 },
        { y: 0.16, rx: 0.348, rz: 0.192, zOff: 0.004 },
      ],
      32,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matCargo);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  const beltGeo = trackGeo(new THREE.TorusGeometry(0.396, 0.015, 10, 32));
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.0, 1.45, 0.565);
  const belt = new THREE.Mesh(beltGeo, matOvershirtDark);
  belt.position.set(0, 0.092, 0.004);
  hipsGroup.add(belt);

  const TORSO: readonly TorsoLevel[] = [
    [-0.035, 0.356, 0.196, 2.28, 0.004],
    [0.025, 0.405, 0.225, 2.28, 0.005],
    [0.16, 0.415, 0.232, 2.24, 0.014],
    [0.36, 0.445, 0.245, 2.18, 0.008],
    [0.56, 0.482, 0.258, 2.12, -0.002],
    [0.72, 0.492, 0.252, 2.04, -0.008],
    [0.82, 0.445, 0.23, 2.0, -0.012],
    [0.88, 0.32, 0.192, 1.96, -0.01],
    [0.92, 0.195, 0.158, 1.95, -0.006],
  ];

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  // Cream inner tee tucked cleanly above the belt without intersecting it
  const innerTeeHemGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.02, rx: 0.358, rz: 0.198, zOff: 0.003 },
        { y: 0.012, rx: 0.398, rz: 0.221, zOff: 0.004 },
        { y: 0.04, rx: 0.402, rz: 0.224, zOff: 0.004 },
      ],
      32,
    ),
  );
  const innerTeeHem = new THREE.Mesh(innerTeeHemGeo, matTee);
  innerTeeHem.castShadow = true;
  torsoGroup.add(innerTeeHem);

  const torsoMesh = new THREE.Mesh(
    trackGeo(
      createTorsoLoftGeometry(TORSO, 40, {
        kind: 'shirt',
        foldAmp: 0.0048,
        collarDip: 0.018,
        armholeInset: 0.012,
      }),
    ),
    matOvershirt,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Conformal cream inner tee front placket
  const teePanel = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.13, 0.43, 0.46, true, 0.005, 14, 18)),
    matTee,
  );
  teePanel.position.set(0, 0.46, 0);
  torsoGroup.add(teePanel);

  // Lapels + silver snap buttons
  ([-1, 1] as const).forEach((s) => {
    const lapel = new THREE.Mesh(
      trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.036, 0.43, 0.46, true, 0.008, 6, 16)),
      matOvershirtDark,
    );
    lapel.position.set(s * 0.155, 0.46, 0);
    torsoGroup.add(lapel);
  });
  for (let i = 0; i < 3; i++) {
    const snap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 10, 8)), matSilver);
    snap.position.set(-0.155, 0.22 + i * 0.21, 0.258);
    torsoGroup.add(snap);
  }

  // Chest flap pocket + patch
  const chestPkt = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.082, 0.075, 0.58, true, 0.009, 10, 10)),
    matOvershirtDark,
  );
  chestPkt.position.set(0.28, 0.58, 0);
  torsoGroup.add(chestPkt);

  // Tailored open overshirt collar with splayed collar points
  const collarGeo = trackGeo(
    createTailoredCollarGeometry({
      style: 'openShirt',
      rx: 0.195,
      rz: 0.158,
      dipFront: 0.018,
      height: 0.036,
      thickness: 0.008,
      zOff: -0.006,
      slitWidth: 0.34,
    }),
  );
  const collar = new THREE.Mesh(collarGeo, matOvershirtDark);
  collar.position.set(0, 0.896, 0);
  collar.castShadow = true;
  torsoGroup.add(collar);

  // Silver chain necklace + sunglasses tucked on collar
  const chainCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0.91, -0.15),
      new THREE.Vector3(0.17, 0.9, 0.0),
      new THREE.Vector3(0.11, 0.82, 0.215),
      new THREE.Vector3(0, 0.72, 0.255),
      new THREE.Vector3(-0.11, 0.82, 0.215),
      new THREE.Vector3(-0.17, 0.9, 0.0),
    ],
    true,
  );
  torsoGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(chainCurve, 36, 0.006, 8, true)), matSilver));

  // Sunglasses tucked cleanly onto collar
  const sunglassGroup = new THREE.Group();
  sunglassGroup.name = 'OmYekSunglasses';
  sunglassGroup.userData.optionalAsset = 'glasses';
  torsoGroup.add(sunglassGroup);
  ([-1, 1] as const).forEach((s) => {
    const lens = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 14, 10)), matSunglass);
    lens.scale.set(1.15, 0.85, 0.32);
    lens.position.set(s * 0.046, 0.835, 0.242);
    sunglassGroup.add(lens);
  });

  // Ecru canvas Jaksel tote bag + smooth diagonal strap
  const strapPts = [
    new THREE.Vector3(-0.22, 0.89, 0.02),
    new THREE.Vector3(-0.08, 0.68, 0.252),
    new THREE.Vector3(0.24, 0.36, 0.248),
    new THREE.Vector3(0.49, 0.14, -0.04),
    new THREE.Vector3(0.22, 0.42, -0.258),
    new THREE.Vector3(-0.12, 0.76, -0.218),
  ];
  const toteStrap = new THREE.Mesh(trackGeo(createSmoothStrapRibbon(strapPts, 0.056, 0.016, 40)), matToteTrim);
  const toteGroup = new THREE.Group();
  toteGroup.name = 'OmYekToteBag';
  toteGroup.userData.optionalAsset = 'bag';
  torsoGroup.add(toteGroup);
  toteGroup.add(toteStrap);

  const toteShape = new THREE.Shape();
  toteShape.moveTo(-0.16, 0.17);
  toteShape.lineTo(0.16, 0.17);
  toteShape.lineTo(0.15, -0.15);
  toteShape.quadraticCurveTo(0.14, -0.19, 0.09, -0.19);
  toteShape.lineTo(-0.09, -0.19);
  toteShape.quadraticCurveTo(-0.14, -0.19, -0.15, -0.15);
  toteShape.closePath();
  const toteGeo = trackGeo(
    new THREE.ExtrudeGeometry(toteShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    }),
  );
  toteGeo.rotateY(Math.PI / 2);
  const toteBagPivot = new THREE.Group();
  toteBagPivot.position.set(0.46, 0.22, -0.04);
  toteGroup.add(toteBagPivot);

  const toteBag = new THREE.Mesh(toteGeo, matTote);
  toteBag.position.set(0, -0.17, -0.02);
  toteBag.castShadow = true;
  toteBagPivot.add(toteBag);

  // Neck & Head
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.895, -0.01);
  spineGroup.add(neckGroup);

  const neckMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.04, rx: 0.155, rz: 0.138, zOff: -0.005 },
          { y: 0.05, rx: 0.125, rz: 0.122 },
          { y: 0.15, rx: 0.11, rz: 0.11, zOff: 0.008 },
        ],
        24,
      ),
    ),
    matSkin,
  );
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.095, 0.014);
  headGroup.scale.setScalar(0.74);
  neckGroup.add(headGroup);

  const evalOppaHead = makeHeadEvaluator({ scaleX: 0.8, scaleY: 1.04, scaleZ: 0.95, jawCorner: 0.036, chinTaper: 0.3 });
  const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalOppaHead, 0.36)), matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  buildSmoothEars({ headGroup, trackGeo, matSkin, matSkinDark });

  // Thick voluminous Korean Oppa 6:4 comma-part hair!
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  hairGroup.add(
    new THREE.Mesh(
      trackGeo(
        createHairCapGeometry(evalOppaHead, 0.36, {
          frontLineNy: 0.44,
          backLineNy: -0.36,
          thickness: 0.016,
          overEarLift: 0.42,
          crownVertexShade: false,
        }),
      ),
      matHair,
    ),
  );

  const oppaLocks = [
    // Signature 6:4 comma-bang sweeping cleanly across forehead
    {
      mat: matHairHi,
      samples: [
        { theta: -0.24, v: 0.34, lift: 0.022, fwd: 0.015, w: 0.05, h: 0.03 },
        { theta: 0.04, v: 0.2, lift: 0.045, fwd: 0.048, w: 0.064, h: 0.036 },
        { theta: 0.34, v: 0.08, lift: 0.038, fwd: 0.058, down: 0.02, w: 0.052, h: 0.028 },
        { theta: 0.22, v: 0.0, lift: 0.016, fwd: 0.045, down: 0.058, w: 0.026, h: 0.016 },
      ],
    },
    // Left curtain sweep
    {
      mat: matHair,
      samples: [
        { theta: -0.3, v: 0.36, lift: 0.022, fwd: 0.016, w: 0.046, h: 0.028 },
        { theta: -0.54, v: 0.18, lift: 0.04, fwd: 0.044, w: 0.056, h: 0.032 },
        { theta: -0.74, v: 0.06, lift: 0.026, fwd: 0.034, down: 0.026, w: 0.042, h: 0.024 },
      ],
    },
    // Voluminous oppa crown
    {
      mat: matHairHi,
      samples: [
        { theta: -0.6, v: 0.72, lift: 0.038, w: 0.064, h: 0.04 },
        { theta: 0.0, v: 0.66, lift: 0.06, fwd: 0.016, w: 0.076, h: 0.044 },
        { theta: 0.65, v: 0.62, lift: 0.04, w: 0.06, h: 0.036 },
      ],
    },
    // Lush back volume
    {
      mat: matHair,
      samples: [
        { theta: 1.9, v: 0.68, lift: 0.034, w: 0.062, h: 0.036 },
        { theta: 2.8, v: 0.56, lift: 0.044, w: 0.072, h: 0.038 },
        { theta: -2.6, v: 0.52, lift: 0.038, w: 0.064, h: 0.034 },
        { theta: -1.9, v: 0.58, lift: 0.024, w: 0.052, h: 0.028 },
      ],
    },
  ];
  const bangsPivot = new THREE.Group();
  bangsPivot.position.set(0, 0.2, 0.15);
  hairGroup.add(bangsPivot);

  oppaLocks.forEach((lk, idx) => {
    const m = new THREE.Mesh(trackGeo(createSculptedHairLockGeometry(evalOppaHead, lk.samples)), lk.mat);
    m.castShadow = true;
    if (idx < 2) {
      m.position.set(0, -0.2, -0.15);
      bangsPivot.add(m);
    } else {
      hairGroup.add(m);
    }
  });

  const face = buildSculptedFace({
    headGroup,
    trackGeo,
    trackMat,
    matSkin,
    matNose: matSkinDark,
    matIris,
    matBrow,
    matLip,
    matBlush,
    matLash,
    sharedFaceMats,
  });

  // Drop-shoulder long overshirt sleeves (sleek shoulder cap + hollow cuffs) & wristwatch
  const sleeveUpperGeo = trackGeo(
    createDomeSleeveGeometry(0.38, 0.142, 0.15, 0.172, 0.184, 0.088, 28, {
      cuffFold: false,
      creaseAmp: 0.004,
    }),
  );
  const sleeveForearmGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.34, rx: 0.125, rz: 0.13 },
        { y: -0.18, rx: 0.136, rz: 0.142 },
        { y: 0.04, rx: 0.14, rz: 0.146 },
      ],
      24,
      { creaseAmp: 0.004, cuffFold: true, cuffHeight: 0.026, cuffFlare: 0.004, seed: 2.2 },
    ),
  );
  const cuffRingGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.02, rx: 0.128, rz: 0.133 },
        { y: 0.02, rx: 0.127, rz: 0.132 },
      ],
      24,
      { creaseAmp: 0.0022, cuffFold: false },
    ),
  );
  const wristGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.05, 0.08, 18));
  const watchBandGeo = trackGeo(new THREE.TorusGeometry(0.055, 0.009, 8, 24));
  watchBandGeo.rotateX(Math.PI / 2);

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.448, 0.715, -0.008);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveUpperGeo, matOvershirt);
    sleeve.position.set(side * 0.016, -0.02, 0);
    sleeve.rotation.z = side * 0.14;
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.088, -0.45, 0);
    shoulderGroup.add(elbowGroup);

    const fSleeve = new THREE.Mesh(sleeveForearmGeo, matOvershirt);
    fSleeve.castShadow = true;
    elbowGroup.add(fSleeve);

    const cuff = new THREE.Mesh(cuffRingGeo, matOvershirtDark);
    cuff.position.y = -0.335;
    elbowGroup.add(cuff);

    const wrist = new THREE.Mesh(wristGeo, matSkinDark);
    wrist.position.y = -0.365;
    elbowGroup.add(wrist);

    if (side === 1) {
      const strap = new THREE.Mesh(watchBandGeo, matSilver);
      strap.position.y = -0.365;
      elbowGroup.add(strap);
      const faceDial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.015, 18)), matOvershirtDark);
      faceDial.rotation.z = Math.PI / 2;
      faceDial.position.set(0.055, -0.365, 0);
      elbowGroup.add(faceDial);
    }

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.41, scale: 1.06, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.72 };
  };

  // Wide-leg baggy khaki cargo pants & chunky retro dad sneakers
  const thighGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.88, rx: 0.155, rz: 0.16, zOff: 0.008 },
        { y: -0.5, rx: 0.19, rz: 0.198, zOff: 0.012 },
        { y: -0.1, rx: 0.198, rz: 0.205, zOff: 0.0 },
        { y: 0.1, rx: 0.16, rz: 0.168, zOff: -0.008 },
      ],
      26,
      { creaseAmp: 0.0048, cuffFold: false, seed: 3.3 },
    ),
  );
  const calfGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.78, rx: 0.14, rz: 0.148, zOff: -0.004 },
        { y: -0.42, rx: 0.168, rz: 0.175, zOff: -0.01 },
        { y: 0.04, rx: 0.154, rz: 0.16, zOff: 0.006 },
      ],
      26,
      { creaseAmp: 0.0046, cuffFold: false, seed: 4.1 },
    ),
  );
  const cargoPktShape = new THREE.Shape();
  cargoPktShape.moveTo(-0.085, 0.11);
  cargoPktShape.lineTo(0.085, 0.11);
  cargoPktShape.lineTo(0.085, -0.11);
  cargoPktShape.lineTo(-0.085, -0.11);
  cargoPktShape.closePath();
  const cargoPktGeo = trackGeo(
    new THREE.ExtrudeGeometry(cargoPktShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 }),
  );
  cargoPktGeo.rotateY(Math.PI / 2);

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.192, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thigh = new THREE.Mesh(thighGeo, matCargo);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const cargoPkt = new THREE.Mesh(cargoPktGeo, matCargoDark);
    cargoPkt.position.set(side * 0.175, -0.42, 0);
    hipJoint.add(cargoPkt);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.86, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfGeo, matCargo);
    calf.castShadow = true;
    kneeJoint.add(calf);

    const ankleCuffGeo = trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: -0.022, rx: 0.143, rz: 0.151 },
          { y: 0.022, rx: 0.142, rz: 0.15 },
        ],
        24,
        { creaseAmp: 0.0025, cuffFold: true, cuffHeight: 0.02, cuffFlare: 0.004 },
      ),
    );
    const ankleCuff = new THREE.Mesh(ankleCuffGeo, matCargoDark);
    ankleCuff.position.y = -0.72;
    kneeJoint.add(ankleCuff);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.78, 0);
    ankleJoint.rotation.y = side * 0.065;
    kneeJoint.add(ankleJoint);

    buildSmoothSneaker({
      ankleJoint,
      trackGeo,
      matUpper: matShoeUpper,
      matSole: matShoeSole,
      matAccent: matShoeAccent,
      matLace: matTee,
      soleY: -0.186,
      soleDepth: 0.062,
      bevel: 0.014,
      scale: 1.12,
    });

    return { hipJoint, kneeJoint, ankleJoint };
  };

  const updateSecondaryMotion = (
    spring: SecondarySpringState,
    walkWeight: number,
    swing: number,
    elapsed: number,
  ) => {
    const stride = Math.abs(swing) * walkWeight;
    bangsPivot.rotation.x = THREE.MathUtils.clamp(
      spring.bounce * 0.28 + spring.lagForward * 0.09 + stride * 0.035 + Math.sin(elapsed * 2.0) * 0.008,
      -0.16,
      0.16,
    );
    bangsPivot.rotation.z = THREE.MathUtils.clamp(-spring.lagSide * 0.12 - spring.turnLag * 0.1, -0.14, 0.14);

    // Tote bag gently lags stride acceleration & torso turns
    toteBagPivot.rotation.x = THREE.MathUtils.clamp(-spring.lagForward * 0.24 - stride * 0.06, -0.24, 0.24);
    toteBagPivot.rotation.z = THREE.MathUtils.clamp(
      Math.max(-0.08, -spring.lagSide * 0.18 + spring.turnLag * 0.12 + stride * 0.04),
      -0.12,
      0.24,
    );
  };

  return {
    hipsGroup,
    spineGroup,
    torsoGroup,
    neckGroup,
    headGroup,
    ...face,
    matBlush,
    updateSecondaryMotion,
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}

interface SarungRingLevel {
  y: number;
  rx: number;
  rz: number;
  p: number;
  zOff: number;
  foldAmp: number;
  wrapStep: number;
}

function evalSarungRingPoint(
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

function createSarungOuterGeometry(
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

function createSarungInnerGeometry(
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
    positions.push(pt.x * 0.992, pt.y + 0.002, (pt.z - botZOff) * 0.992 + botZOff);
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

function createSarungConformalRimGeometry(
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

function createSarungRollGeometry(opts: {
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

function subdivideSarungLevels(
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

function createSarungStrideUpdater(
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

    for (const { pos, base, margin } of snapshots) {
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
    }
    isDeformed = energy >= 0.002;
  };
}

// =========================================================================
// 6. BUDI (Ustad Aceh — sawo matang, kopiah hitam list emas, kemeja koko
//    kopi susu, sarung songket Aceh navy-hitam list emas, jam hitam, selop, y = 0.000)
// =========================================================================
export function buildSmoothBudiRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, trackTex, maxAniso, sharedFaceMats } = opts;

  const sarungCanvas = document.createElement('canvas');
  sarungCanvas.width = 512;
  sarungCanvas.height = 512;
  const sc = sarungCanvas.getContext('2d');
  if (sc) {
    // Rich midnight navy + charcoal woven tenun base
    sc.fillStyle = '#152540';
    sc.fillRect(0, 0, 512, 512);
    sc.fillStyle = '#101218';
    sc.fillRect(0, 0, 512, 118);
    sc.fillRect(0, 260, 512, 128);
    sc.fillStyle = '#1d3257';
    sc.fillRect(0, 118, 512, 22);
    sc.fillRect(0, 238, 512, 22);
    sc.fillRect(0, 388, 512, 22);

    // Subtle vertical dark & indigo woven plaid checks
    for (let x = 0; x < 512; x += 64) {
      sc.fillStyle = x % 128 === 0 ? 'rgba(10, 12, 18, 0.34)' : 'rgba(42, 70, 116, 0.18)';
      sc.fillRect(x, 0, 22, 512);
      sc.fillStyle = 'rgba(205, 161, 69, 0.22)';
      sc.fillRect(x + 24, 0, 2, 512);
    }

    // Horizontal warm gold thin tenun accent lines
    sc.fillStyle = 'rgba(205, 161, 69, 0.32)';
    sc.fillRect(0, 138, 512, 3);
    sc.fillRect(0, 258, 512, 3);
    sc.fillRect(0, 412, 512, 4);

    // Authentic Aceh Songket lower border band (canvas bottom = hem v = 0)
    sc.fillStyle = '#0d1016';
    sc.fillRect(0, 416, 512, 96);
    sc.fillStyle = '#cfa246';
    sc.fillRect(0, 420, 512, 5);
    sc.fillRect(0, 492, 512, 6);
    sc.strokeStyle = '#cfa246';
    sc.lineWidth = 3;
    for (let x = 0; x < 512; x += 32) {
      sc.beginPath();
      sc.moveTo(x + 16, 430);
      sc.lineTo(x + 28, 456);
      sc.lineTo(x + 16, 482);
      sc.lineTo(x + 4, 456);
      sc.closePath();
      sc.stroke();
      sc.fillStyle = '#e0b860';
      sc.beginPath();
      sc.arc(x + 16, 456, 3.5, 0, Math.PI * 2);
      sc.fill();
    }

    // Fine linen warp/weft grain across entire cloth
    for (let y = 0; y < 512; y += 4) {
      sc.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)';
      sc.fillRect(0, y, 512, 2);
    }
    for (let x = 0; x < 512; x += 4) {
      sc.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.05)';
      sc.fillRect(x, 0, 2, 512);
    }
  }
  const sarungTex = trackTex(new THREE.CanvasTexture(sarungCanvas));
  sarungTex.colorSpace = THREE.SRGBColorSpace;
  sarungTex.wrapS = THREE.RepeatWrapping;
  sarungTex.wrapT = THREE.ClampToEdgeWrapping;
  sarungTex.anisotropy = maxAniso;

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xb8825a, 0x9c6b48, 0xd67c6a);
  const matHair = createHairMat(opts, 0x1c1715, 0.52);
  const matKopiah = createSoftFabricMat(opts, 0x151414, 'fabric', { roughness: 0.94, sheen: 0.28, sheenColor: new THREE.Color(0x3a3636) });
  const matGold = trackMat(new THREE.MeshStandardMaterial({ color: 0xcda145, roughness: 0.34, metalness: 0.65, envMapIntensity: 1.1 }));
  const matShirt = createSoftFabricMat(opts, 0xd8bfa3, 'fabric');
  const matShirtDark = createSoftFabricMat(opts, 0xb99d7e, 'fabric');
  const matSarung = createSoftFabricMat(opts, 0xffffff, 'fabric', { map: sarungTex });
  const matSarungInner = createSoftFabricMat(opts, 0x0b0e14, 'fabric', { roughness: 0.96, sheen: 0 });
  const matSandal = createSoftFabricMat(opts, 0x3a251b, 'rubber');
  const matSandalSole = createSoftFabricMat(opts, 0x1e1511, 'rubber');
  const matWatch = trackMat(new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.36, metalness: 0.48 }));
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x261a14, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.68 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.58 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0x965e4c, roughness: 0.68 }));
  matHair.name = 'colorCore_hair';
  matShirt.name = 'colorCore_top';
  matShirtDark.name = 'colorCore_top_dark';
  matSarung.name = 'colorCore_bottom';
  matSandal.name = 'colorCore_shoes';
  matSandalSole.name = 'colorCore_shoes_dark';
  matKopiah.name = 'colorCore_accent';

  // Hips y = 1.72 (ground: 1.72 - 0.04 - 0.80 - 0.73 - 0.141 - 0.009 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.72, 0);
  root.add(hipsGroup);

  // Subtle internal hip liner hidden cleanly beneath koko & sarung
  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.14, rx: 0.25, rz: 0.15, zOff: -0.004 },
          { y: 0.02, rx: 0.285, rz: 0.168, zOff: -0.004 },
          { y: 0.14, rx: 0.28, rz: 0.162, zOff: 0.002 },
        ],
        28,
      ),
    ),
    matSarungInner,
  );
  hipsGroup.add(pelvisMesh);

  // Single unified Acehnese Songket wrapped sarung (tucked cleanly under koko hem -> ankles)
  const BUDI_SARUNG_LEVELS: readonly SarungRingLevel[] = [
    { y: -1.39, rx: 0.342, rz: 0.242, p: 2.16, zOff: -0.006, foldAmp: 0.009, wrapStep: 0.014 },
    { y: -1.16, rx: 0.344, rz: 0.232, p: 2.18, zOff: -0.006, foldAmp: 0.008, wrapStep: 0.014 },
    { y: -0.82, rx: 0.348, rz: 0.222, p: 2.2, zOff: -0.006, foldAmp: 0.007, wrapStep: 0.014 },
    { y: -0.45, rx: 0.352, rz: 0.214, p: 2.22, zOff: -0.006, foldAmp: 0.006, wrapStep: 0.014 },
    { y: -0.1, rx: 0.35, rz: 0.206, p: 2.22, zOff: -0.004, foldAmp: 0.004, wrapStep: 0.013 },
    { y: 0.05, rx: 0.342, rz: 0.194, p: 2.22, zOff: 0.002, foldAmp: 0.002, wrapStep: 0.008 },
    { y: 0.12, rx: 0.328, rz: 0.18, p: 2.22, zOff: 0.004, foldAmp: 0.0, wrapStep: 0.0 },
    { y: 0.18, rx: 0.312, rz: 0.17, p: 2.22, zOff: 0.004, foldAmp: 0.0, wrapStep: 0.0 },
  ];

  const sarungGroup = new THREE.Group();
  sarungGroup.name = 'BudiSarung';
  hipsGroup.add(sarungGroup);

  const BUDI_SARUNG_SMOOTH = subdivideSarungLevels(BUDI_SARUNG_LEVELS);
  const sarungOuterGeo = trackGeo(createSarungOuterGeometry(BUDI_SARUNG_SMOOTH, 64));
  const sarungOuter = new THREE.Mesh(sarungOuterGeo, matSarung);
  sarungOuter.castShadow = true;
  sarungOuter.receiveShadow = true;
  sarungGroup.add(sarungOuter);

  const sarungInnerGeo = trackGeo(createSarungInnerGeometry(BUDI_SARUNG_SMOOTH, 64));
  const sarungInner = new THREE.Mesh(sarungInnerGeo, matSarungInner);
  sarungGroup.add(sarungInner);

  const sarungGoldHemGeo = trackGeo(createSarungConformalRimGeometry(BUDI_SARUNG_SMOOTH, 0, 0.022, 0.008, 1.004));
  const sarungGoldHem = new THREE.Mesh(sarungGoldHemGeo, matGold);
  sarungGroup.add(sarungGoldHem);

  const updateSarung = createSarungStrideUpdater([sarungOuterGeo, sarungInnerGeo, sarungGoldHemGeo], 0.18, -1.39, 0.02, 0.155, 1);

  // Tailored kemeja koko torso worn cleanly over upper sarung waist
  const TORSO: readonly TorsoLevel[] = [
    [-0.035, 0.326, 0.182, 2.22, 0.004],
    [0.012, 0.352, 0.198, 2.22, 0.004],
    [0.16, 0.342, 0.192, 2.2, 0.01],
    [0.38, 0.375, 0.21, 2.15, 0.004],
    [0.58, 0.415, 0.228, 2.08, -0.004],
    [0.7, 0.395, 0.214, 2.0, -0.01],
    [0.78, 0.315, 0.184, 1.96, -0.01],
    [0.82, 0.172, 0.146, 1.95, -0.008],
  ];

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(
    trackGeo(
      createTorsoLoftGeometry(TORSO, 40, {
        kind: 'shirt',
        foldAmp: 0.0044,
        collarDip: 0.008,
        armholeInset: 0.011,
      }),
    ),
    matShirt,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Tailored gold hem border + real slit mandarin koko collar + button placket
  const hemGeo = trackGeo(createTorsoBandGeometry(TORSO, 0.006, 0.04, 0.0042, 40));
  const hem = new THREE.Mesh(hemGeo, matShirtDark);
  torsoGroup.add(hem);

  const goldHemGeo = trackGeo(createTorsoBandGeometry(TORSO, 0.004, 0.016, 0.0055, 40));
  const goldHem = new THREE.Mesh(goldHemGeo, matGold);
  torsoGroup.add(goldHem);

  const mandarinCollar = new THREE.Mesh(
    trackGeo(
      createTailoredCollarGeometry({
        style: 'mandarin',
        rx: 0.172,
        rz: 0.146,
        dipFront: 0.008,
        height: 0.046,
        thickness: 0.008,
        zOff: -0.008,
        slitWidth: 0.16,
      }),
    ),
    matShirt,
  );
  mandarinCollar.position.set(0, 0.808, 0);
  mandarinCollar.castShadow = true;
  torsoGroup.add(mandarinCollar);

  const collarGold = new THREE.Mesh(
    trackGeo(
      createTailoredCollarGeometry({
        style: 'mandarin',
        rx: 0.174,
        rz: 0.148,
        dipFront: 0.008,
        height: 0.01,
        thickness: 0.0085,
        zOff: -0.008,
        slitWidth: 0.16,
      }),
    ),
    matGold,
  );
  collarGold.position.set(0, 0.806, 0);
  torsoGroup.add(collarGold);

  const placket = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.042, 0.34, 0.45, true, 0.005, 8, 14)),
    matShirtDark,
  );
  placket.position.set(0, 0.45, 0);
  torsoGroup.add(placket);

  for (let b = 0; b < 4; b++) {
    const btn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 10, 8)), matGold);
    btn.position.set(0, 0.73 - b * 0.15, 0.228);
    torsoGroup.add(btn);
  }

  // Neck & Head + Kopiah
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.8, -0.008);
  spineGroup.add(neckGroup);

  const neckMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.04, rx: 0.135, rz: 0.122 },
          { y: 0.06, rx: 0.104, rz: 0.104 },
          { y: 0.15, rx: 0.098, rz: 0.1, zOff: 0.008 },
        ],
        22,
      ),
    ),
    matSkin,
  );
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.095, 0.014);
  headGroup.scale.setScalar(0.73);
  neckGroup.add(headGroup);

  const evalBudiHead = makeHeadEvaluator({ scaleX: 0.8, scaleY: 1.04, scaleZ: 0.95, chinTaper: 0.28 });
  const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalBudiHead, 0.36)), matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  buildSmoothEars({ headGroup, trackGeo, matSkin, matSkinDark });

  // Clean short hair peeking below velvet kopiah
  const hairCap = new THREE.Mesh(
    trackGeo(
      createHairCapGeometry(evalBudiHead, 0.36, {
        frontLineNy: 0.48,
        backLineNy: -0.34,
        thickness: 0.01,
        overEarLift: 0.45,
        crownVertexShade: false,
      }),
    ),
    matHair,
  );
  hairCap.position.set(0, 0.36, 0);
  headGroup.add(hairCap);

  // Classic Indonesian / Acehnese velvet Kopiah (Peci) with subtle oval silhouette & gold trim
  const kopiahGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: 0.54, rx: 0.305, rz: 0.345, zOff: -0.012 },
        { y: 0.66, rx: 0.298, rz: 0.338, zOff: -0.014 },
        { y: 0.77, rx: 0.282, rz: 0.318, zOff: -0.016 },
        { y: 0.81, rx: 0.23, rz: 0.26, zOff: -0.016 },
      ],
      36,
    ),
  );
  const kopiahGroup = new THREE.Group();
  kopiahGroup.name = 'BudiKopiah';
  kopiahGroup.userData.optionalAsset = 'hat';
  headGroup.add(kopiahGroup);

  const kopiah = new THREE.Mesh(kopiahGeo, matKopiah);
  kopiah.castShadow = true;
  kopiahGroup.add(kopiah);

  const kopiahGold = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.305, 0.01, 10, 36)), matGold);
  kopiahGold.rotation.x = Math.PI / 2;
  kopiahGold.scale.set(1.0, 1.13, 1.0);
  kopiahGold.position.set(0, 0.545, -0.012);
  kopiahGroup.add(kopiahGold);

  const face = buildSculptedFace({
    headGroup,
    trackGeo,
    trackMat,
    matSkin,
    matNose: matSkinDark,
    matIris,
    matBrow,
    matLip,
    matBlush,
    matLash,
    sharedFaceMats,
  });

  // Long cream koko sleeves (sleek shoulder cap + folded hollow cuffs) + black wristwatch
  const upperSleeveGeo = trackGeo(
    createDomeSleeveGeometry(0.38, 0.118, 0.125, 0.144, 0.154, 0.076, 28, {
      cuffFold: false,
      creaseAmp: 0.0036,
    }),
  );
  const forearmSleeveGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.32, rx: 0.088, rz: 0.092 },
        { y: -0.14, rx: 0.104, rz: 0.108 },
        { y: 0.04, rx: 0.112, rz: 0.116 },
      ],
      24,
      { creaseAmp: 0.0035, cuffFold: true, cuffHeight: 0.024, cuffFlare: 0.0035, seed: 2.8 },
    ),
  );
  const cuffGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.014, rx: 0.092, rz: 0.096 },
        { y: 0.014, rx: 0.091, rz: 0.095 },
      ],
      24,
      { creaseAmp: 0.002, cuffFold: false },
    ),
  );
  const cuffGoldGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.005, rx: 0.093, rz: 0.097 },
        { y: 0.005, rx: 0.093, rz: 0.097 },
      ],
      24,
    ),
  );
  const wristGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.042, 0.08, 18));

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.384, 0.635, -0.008);
    spineGroup.add(shoulderGroup);

    const uSleeve = new THREE.Mesh(upperSleeveGeo, matShirt);
    uSleeve.position.set(side * 0.014, -0.018, 0);
    uSleeve.rotation.z = side * 0.14;
    uSleeve.castShadow = true;
    shoulderGroup.add(uSleeve);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.078, -0.42, 0);
    shoulderGroup.add(elbowGroup);

    const fSleeve = new THREE.Mesh(forearmSleeveGeo, matShirt);
    fSleeve.castShadow = true;
    elbowGroup.add(fSleeve);

    const cuff = new THREE.Mesh(cuffGeo, matShirtDark);
    cuff.position.y = -0.312;
    elbowGroup.add(cuff);

    const cuffGold = new THREE.Mesh(cuffGoldGeo, matGold);
    cuffGold.position.y = -0.296;
    elbowGroup.add(cuffGold);

    const wrist = new THREE.Mesh(wristGeo, matSkinDark);
    wrist.position.y = -0.355;
    elbowGroup.add(wrist);

    if (side === 1) {
      const watchGroup = new THREE.Group();
      watchGroup.name = 'BudiWatch';
      watchGroup.userData.optionalAsset = 'watch';
      elbowGroup.add(watchGroup);
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.046, 0.008, 8, 22)), matWatch);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = -0.36;
      watchGroup.add(strap);
      const wCase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 18)), matWatch);
      wCase.rotation.z = Math.PI / 2;
      wCase.position.set(0.046, -0.36, 0);
      watchGroup.add(wCase);
    }

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.395, scale: 0.96, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.64 };
  };

  // Articulated inner legs inside wrapped sarung + exposed lower shins/ankles + leather selop
  const thighInnerGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.8, rx: 0.09, rz: 0.095 },
        { y: -0.4, rx: 0.1, rz: 0.105 },
        { y: 0.05, rx: 0.102, rz: 0.108 },
      ],
      20,
    ),
  );
  const calfUpperGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.46, rx: 0.074, rz: 0.078 },
        { y: -0.2, rx: 0.084, rz: 0.088 },
        { y: 0.04, rx: 0.086, rz: 0.09 },
      ],
      18,
    ),
  );
  const ankleSkinGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.74, rx: 0.064, rz: 0.068 },
        { y: -0.42, rx: 0.074, rz: 0.078 },
      ],
      18,
    ),
  );

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.155, -0.04, 0);
    hipsGroup.add(hipJoint);

    hipJoint.add(new THREE.Mesh(thighInnerGeo, matSarungInner));

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.8, 0);
    hipJoint.add(kneeJoint);

    kneeJoint.add(new THREE.Mesh(calfUpperGeo, matSarungInner));

    const ankleSkin = new THREE.Mesh(ankleSkinGeo, matSkin);
    ankleSkin.castShadow = true;
    kneeJoint.add(ankleSkin);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.73, 0);
    ankleJoint.rotation.y = side * 0.065;
    kneeJoint.add(ankleJoint);

    buildSelopSandal({
      ankleJoint,
      side,
      trackGeo,
      matSkin,
      matSkinDark,
      matStrap: matSandal,
      matSole: matSandalSole,
      matGold,
      soleY: -0.141,
    });

    return { hipJoint, kneeJoint, ankleJoint };
  };

  return {
    hipsGroup,
    updateSarung,
    spineGroup,
    torsoGroup,
    neckGroup,
    headGroup,
    ...face,
    matBlush,
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}

// =========================================================================
// 7. NEK DIN (Kakek ramah berkacamata, rambut botak tengah + uban samping/belakang,
//    kumis tipis, singlet putih, sarung kotak-kotak hijau-coklat, selop, y = 0.000)
// =========================================================================
export function buildSmoothNekDinRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, trackTex, maxAniso, sharedFaceMats } = opts;

  const sarungCanvas = document.createElement('canvas');
  sarungCanvas.width = 512;
  sarungCanvas.height = 512;
  const sc = sarungCanvas.getContext('2d');
  if (sc) {
    // Rich classic Indonesian plaid sarung (forest green, deep pine, warm sienna & cream checks)
    sc.fillStyle = '#234138';
    sc.fillRect(0, 0, 512, 512);
    sc.fillStyle = '#162a23';
    sc.fillRect(0, 0, 512, 76);
    sc.fillRect(0, 240, 512, 72);
    sc.fillRect(0, 444, 512, 68);
    sc.fillStyle = '#6c4932';
    sc.fillRect(0, 128, 512, 42);
    sc.fillRect(0, 356, 512, 44);
    sc.fillStyle = '#d6c59d';
    sc.fillRect(0, 84, 512, 10);
    sc.fillRect(0, 180, 512, 8);
    sc.fillRect(0, 320, 512, 10);
    sc.fillRect(0, 412, 512, 8);

    // Vertical woven plaid checks (symmetrical so repeat wraps seamlessly)
    for (let x = 0; x < 512; x += 256) {
      sc.fillStyle = 'rgba(18, 30, 26, 0.56)';
      sc.fillRect(x, 0, 62, 512);
      sc.fillStyle = 'rgba(128, 84, 52, 0.44)';
      sc.fillRect(x + 128, 0, 40, 512);
      sc.fillStyle = 'rgba(222, 208, 172, 0.58)';
      sc.fillRect(x + 72, 0, 7, 512);
      sc.fillRect(x + 180, 0, 5, 512);
    }
    // Fine woven thread texture
    for (let y = 0; y < 512; y += 4) {
      sc.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      sc.fillRect(0, y, 512, 2);
    }
    for (let x = 0; x < 512; x += 4) {
      sc.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
      sc.fillRect(x, 0, 2, 512);
    }
  }
  const sarungTex = trackTex(new THREE.CanvasTexture(sarungCanvas));
  sarungTex.colorSpace = THREE.SRGBColorSpace;
  sarungTex.wrapS = THREE.RepeatWrapping;
  sarungTex.wrapT = THREE.RepeatWrapping;
  sarungTex.repeat.set(2, 1.35);
  sarungTex.anisotropy = maxAniso;

  const singletCanvas = document.createElement('canvas');
  singletCanvas.width = 128;
  singletCanvas.height = 128;
  const sgc = singletCanvas.getContext('2d');
  if (sgc) {
    sgc.fillStyle = '#f2efe8';
    sgc.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 6) {
      sgc.fillStyle = 'rgba(155, 148, 136, 0.16)';
      sgc.fillRect(x, 0, 2, 128);
    }
  }
  const singletTex = trackTex(new THREE.CanvasTexture(singletCanvas));
  singletTex.colorSpace = THREE.SRGBColorSpace;
  singletTex.wrapS = THREE.RepeatWrapping;
  singletTex.wrapT = THREE.RepeatWrapping;
  singletTex.repeat.set(3, 2);
  singletTex.anisotropy = maxAniso;

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xc08f6c, 0xa27150, 0xd98878);
  const matHairGray = createHairMat(opts, 0xa7abb0, 0.62);
  const matHairDarkGray = createHairMat(opts, 0x62666b, 0.66);
  const matSinglet = createSoftFabricMat(opts, 0xffffff, 'fabric', { map: singletTex });
  const matSingletTrim = createSoftFabricMat(opts, 0xdfdbd2, 'fabric');
  const matSarung = createSoftFabricMat(opts, 0xffffff, 'fabric', { map: sarungTex });
  const matSarungFold = createSoftFabricMat(opts, 0x1a2e28, 'fabric');
  const matSarungInner = createSoftFabricMat(opts, 0x0d1714, 'fabric', { roughness: 0.96, sheen: 0 });
  const matGlasses = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b201a, roughness: 0.3, metalness: 0.45 }));
  const matSandal = createSoftFabricMat(opts, 0x472e21, 'rubber');
  const matSandalSole = createSoftFabricMat(opts, 0x211712, 'rubber');
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x2c2019, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.72 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.58 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0x9e6a59, roughness: 0.68 }));
  matHairGray.name = 'colorCore_hair';
  matHairDarkGray.name = 'colorCore_hair_root';
  matSinglet.name = 'colorCore_top';
  matSingletTrim.name = 'colorCore_top_dark';
  matSarung.name = 'colorCore_bottom';
  matSarungFold.name = 'colorCore_bottom_fold';
  matSandal.name = 'colorCore_shoes';
  matSandalSole.name = 'colorCore_shoes_dark';
  matGlasses.name = 'colorCore_accent';

  // Hips y = 1.64 (ground: 1.64 - 0.04 - 0.76 - 0.69 - 0.141 - 0.009 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.64, 0);
  root.add(hipsGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.14, rx: 0.255, rz: 0.155, zOff: -0.004 },
          { y: 0.02, rx: 0.295, rz: 0.175, zOff: 0.0 },
          { y: 0.14, rx: 0.29, rz: 0.17, zOff: 0.006 },
        ],
        28,
      ),
    ),
    matSarungInner,
  );
  hipsGroup.add(pelvisMesh);

  // Authentic grandpa rolled plaid sarung waistband (gulungan pinggang) hugging belly cleanly
  const roll = new THREE.Mesh(
    trackGeo(
      createSarungRollGeometry({
        centerY: 0.126,
        rx: 0.362,
        rz: 0.218,
        tubeR: 0.036,
        tubeY: 0.038,
        zOff: 0.011,
        p: 2.18,
      }),
    ),
    matSarung,
  );
  roll.castShadow = true;
  roll.receiveShadow = true;
  hipsGroup.add(roll);

  // Subtle folded tuck shadow crease beneath the rolled sarung waist
  const rollUnderCrease = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.362, 0.006, 8, 40)), matSarungFold);
  rollUnderCrease.rotation.x = Math.PI / 2;
  rollUnderCrease.scale.set(1.0, 0.6, 1.4);
  rollUnderCrease.position.set(0, 0.092, 0.009);
  hipsGroup.add(rollUnderCrease);

  // Single unified wrapped plaid sarung tube from tucked waist down to bare ankles
  const NEKDIN_SARUNG_LEVELS: readonly SarungRingLevel[] = [
    { y: -1.31, rx: 0.35, rz: 0.246, p: 2.14, zOff: -0.006, foldAmp: 0.01, wrapStep: 0.015 },
    { y: -1.06, rx: 0.354, rz: 0.238, p: 2.16, zOff: -0.006, foldAmp: 0.009, wrapStep: 0.015 },
    { y: -0.74, rx: 0.358, rz: 0.23, p: 2.18, zOff: -0.006, foldAmp: 0.008, wrapStep: 0.015 },
    { y: -0.36, rx: 0.364, rz: 0.222, p: 2.2, zOff: -0.005, foldAmp: 0.006, wrapStep: 0.015 },
    { y: 0.02, rx: 0.364, rz: 0.214, p: 2.2, zOff: 0.002, foldAmp: 0.003, wrapStep: 0.012 },
    { y: 0.118, rx: 0.348, rz: 0.204, p: 2.2, zOff: 0.008, foldAmp: 0.001, wrapStep: 0.005 },
  ];

  const sarungGroup = new THREE.Group();
  sarungGroup.name = 'NekDinSarung';
  hipsGroup.add(sarungGroup);

  const NEKDIN_SARUNG_SMOOTH = subdivideSarungLevels(NEKDIN_SARUNG_LEVELS);
  const sarungOuterGeo = trackGeo(createSarungOuterGeometry(NEKDIN_SARUNG_SMOOTH, 64));
  const sarungOuter = new THREE.Mesh(sarungOuterGeo, matSarung);
  sarungOuter.castShadow = true;
  sarungOuter.receiveShadow = true;
  sarungGroup.add(sarungOuter);

  const sarungInnerGeo = trackGeo(createSarungInnerGeometry(NEKDIN_SARUNG_SMOOTH, 64));
  const sarungInner = new THREE.Mesh(sarungInnerGeo, matSarungInner);
  sarungGroup.add(sarungInner);

  const sarungHemCordGeo = trackGeo(createSarungConformalRimGeometry(NEKDIN_SARUNG_SMOOTH, 0, 0.008, 0.009, 1.003));
  const sarungHemCord = new THREE.Mesh(sarungHemCordGeo, matSarungFold);
  sarungGroup.add(sarungHemCord);

  const updateSarung = createSarungStrideUpdater([sarungOuterGeo, sarungInnerGeo, sarungHemCordGeo], 0.118, -1.31, 0.04, 0.16, 1);

  // Relaxed elder torso tucked cleanly inside rolled sarung waist + warm belly contour
  const TORSO: readonly TorsoLevel[] = [
    [-0.045, 0.308, 0.172, 2.18, 0.008],
    [0.03, 0.332, 0.188, 2.18, 0.011],
    [0.16, 0.372, 0.228, 2.12, 0.022], // warm grandpa belly
    [0.36, 0.374, 0.222, 2.12, 0.014],
    [0.54, 0.382, 0.214, 2.08, 0.002],
    [0.68, 0.352, 0.196, 2.0, -0.008],
    [0.76, 0.255, 0.162, 1.96, -0.008],
  ];

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(
    trackGeo(
      createTorsoLoftGeometry(TORSO, 40, {
        kind: 'singlet',
        foldAmp: 0.0046,
        collarDip: 0.018,
        armholeInset: 0.018,
      }),
    ),
    matSinglet,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Bare skin upper chest scoop + singlet U-neck trim
  const chestScoop = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.135, 0.11, 0.65, true, 0.004, 14, 10)),
    matSkin,
  );
  chestScoop.position.set(0, 0.65, 0);
  torsoGroup.add(chestScoop);

  const uNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.76, 0.04),
    new THREE.Vector3(-0.135, 0.62, 0.195),
    new THREE.Vector3(0, 0.545, 0.224),
    new THREE.Vector3(0.135, 0.62, 0.195),
    new THREE.Vector3(0.14, 0.76, 0.04),
  ]);
  torsoGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(uNeckCurve, 26, 0.011, 8, false)), matSingletTrim));

  // Tucked anatomical shoulder sockets so sleeveless singlet armholes flow naturally (zero protruding balls!)
  const shoulderCapGeo = trackGeo(new THREE.SphereGeometry(0.092, 18, 14));
  shoulderCapGeo.scale(0.86, 0.96, 0.96);
  ([1, -1] as const).forEach((s) => {
    const cap = new THREE.Mesh(shoulderCapGeo, matSkin);
    cap.position.set(s * 0.326, 0.622, -0.006);
    cap.castShadow = true;
    torsoGroup.add(cap);
  });

  // Neck & Head (botak tengah!)
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.74, -0.006);
  spineGroup.add(neckGroup);

  const neckMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.04, rx: 0.135, rz: 0.122 },
          { y: 0.055, rx: 0.104, rz: 0.104 },
          { y: 0.145, rx: 0.098, rz: 0.1, zOff: 0.008 },
        ],
        22,
      ),
    ),
    matSkin,
  );
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.09, 0.014);
  headGroup.scale.setScalar(0.73);
  neckGroup.add(headGroup);

  const evalElderHead = makeHeadEvaluator({ scaleX: 0.82, scaleY: 1.04, scaleZ: 0.96, cheekSlim: 0.015, chinTaper: 0.25 });
  const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalElderHead, 0.36)), matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  buildSmoothEars({ headGroup, trackGeo, matSkin, matSkinDark });

  // Botak tengah: U-shaped gray uban wreath around sides & back ONLY (top crown bald!)
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  const wreathLocks = [
    {
      mat: matHairGray,
      samples: [
        { theta: 1.25, v: 0.24, lift: 0.018, w: 0.042, h: 0.024 },
        { theta: 1.95, v: 0.28, lift: 0.028, w: 0.054, h: 0.028 },
        { theta: 2.75, v: 0.24, lift: 0.028, w: 0.058, h: 0.028 },
        { theta: -2.75, v: 0.24, lift: 0.028, w: 0.058, h: 0.028 },
        { theta: -1.95, v: 0.28, lift: 0.028, w: 0.054, h: 0.028 },
        { theta: -1.25, v: 0.24, lift: 0.018, w: 0.042, h: 0.024 },
      ],
    },
    {
      mat: matHairDarkGray,
      samples: [
        { theta: 1.65, v: 0.08, lift: 0.01, w: 0.036, h: 0.02 },
        { theta: 2.5, v: 0.06, lift: 0.014, w: 0.046, h: 0.022 },
        { theta: -2.5, v: 0.06, lift: 0.014, w: 0.046, h: 0.022 },
        { theta: -1.65, v: 0.08, lift: 0.01, w: 0.036, h: 0.02 },
      ],
    },
  ];
  for (const lk of wreathLocks) {
    const m = new THREE.Mesh(trackGeo(createSculptedHairLockGeometry(evalElderHead, lk.samples, 0.36, 0.45, -0.34, 0.22)), lk.mat);
    m.castShadow = true;
    hairGroup.add(m);
  }

  const face = buildSculptedFace({
    headGroup,
    trackGeo,
    trackMat,
    matSkin,
    matNose: matSkinDark,
    matIris,
    matBrow,
    matLip,
    matBlush,
    matLash,
    sharedFaceMats,
  });

  // Neat graying mustache + classic vintage glasses
  ([1, -1] as const).forEach((side) => {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.008, 0.298, 0.506),
      new THREE.Vector3(side * 0.065, 0.293, 0.5),
      new THREE.Vector3(side * 0.138, 0.278, 0.472),
    ]);
    face.faceGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(mCurve, 14, 0.011, 8, false)), matHairGray));
  });
  buildSmoothGlasses({ faceGroup: face.faceGroup, trackGeo, matFrame: matGlasses });

  // Bare elder arms with contoured deltoid transition (sleeveless!)
  const upperArmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.24, rx: 0.072, rz: 0.074 },
        { y: -0.06, rx: 0.082, rz: 0.085 },
        { y: 0.14, rx: 0.088, rz: 0.09 },
        { y: 0.21, rx: 0.068, rz: 0.072 },
      ],
      20,
    ),
  );
  const forearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.36, rx: 0.048, rz: 0.042 },
        { y: -0.18, rx: 0.066, rz: 0.062 },
        { y: 0.02, rx: 0.07, rz: 0.068 },
      ],
      20,
    ),
  );
  const elbowBallGeo = trackGeo(new THREE.SphereGeometry(0.07, 14, 12));

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.368, 0.61, -0.006);
    spineGroup.add(shoulderGroup);

    const upperArm = new THREE.Mesh(upperArmGeo, matSkin);
    upperArm.position.set(side * 0.032, -0.18, 0);
    upperArm.rotation.z = side * 0.12;
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.062, -0.43, 0);
    shoulderGroup.add(elbowGroup);

    elbowGroup.add(new THREE.Mesh(elbowBallGeo, matSkin));
    const forearm = new THREE.Mesh(forearmGeo, matSkin);
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.36, scale: 0.94, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.61 };
  };

  // Articulated inner legs inside wrapped plaid sarung + exposed aged lower shins/ankles + leather selop
  const thighInnerGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.76, rx: 0.092, rz: 0.096 },
        { y: -0.38, rx: 0.104, rz: 0.11 },
        { y: 0.06, rx: 0.106, rz: 0.112 },
      ],
      20,
    ),
  );
  const calfUpperGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.44, rx: 0.072, rz: 0.076 },
        { y: -0.2, rx: 0.084, rz: 0.088 },
        { y: 0.04, rx: 0.086, rz: 0.09 },
      ],
      18,
    ),
  );
  const ankleSkinGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.7, rx: 0.062, rz: 0.066 },
        { y: -0.4, rx: 0.072, rz: 0.076 },
      ],
      18,
    ),
  );

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.16, -0.04, 0);
    hipsGroup.add(hipJoint);

    hipJoint.add(new THREE.Mesh(thighInnerGeo, matSarungInner));

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.76, 0);
    hipJoint.add(kneeJoint);

    kneeJoint.add(new THREE.Mesh(calfUpperGeo, matSarungInner));

    const ankleSkin = new THREE.Mesh(ankleSkinGeo, matSkin);
    ankleSkin.castShadow = true;
    kneeJoint.add(ankleSkin);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.69, 0);
    ankleJoint.rotation.y = side * 0.065;
    kneeJoint.add(ankleJoint);

    buildSelopSandal({
      ankleJoint,
      side,
      trackGeo,
      matSkin,
      matSkinDark,
      matStrap: matSandal,
      matSole: matSandalSole,
      soleY: -0.141,
    });

    return { hipJoint, kneeJoint, ankleJoint };
  };

  return {
    hipsGroup,
    updateSarung,
    spineGroup,
    torsoGroup,
    neckGroup,
    headGroup,
    ...face,
    matBlush,
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}

function createCekDanFadeCapGeometry(
  evalHead: (nx: number, ny: number, nz: number, radius?: number) => [number, number, number],
  radius = 0.36,
): THREE.BufferGeometry {
  const uSegs = 64;
  const vSegs = 28;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const colSkinBlend = new THREE.Color(0x56463d);
  const colFadeLow = new THREE.Color(0x31343c);
  const colFadeMid = new THREE.Color(0x202229);
  const colCrown = new THREE.Color(0x16181e);
  const colCrestHi = new THREE.Color(0x2b2e37);
  const tmp = new THREE.Color();

  for (let r = 0; r <= vSegs; r++) {
    const v = r / vSegs;
    for (let c = 0; c <= uSegs; c++) {
      const u = c / uSegs;
      const theta = u * Math.PI * 2;
      const wrapped = Math.atan2(Math.sin(theta), Math.cos(theta));
      const a = Math.abs(wrapped);

      const frontMask = 1 - THREE.MathUtils.smoothstep(a, 0.52, 1.82);
      let nyBot = THREE.MathUtils.lerp(-0.3, 0.48, frontMask);
      nyBot -= Math.exp(-Math.pow((a - 1.24) / 0.14, 2)) * 0.18;
      nyBot += Math.exp(-Math.pow((a - 1.66) / 0.24, 2)) * 0.46;
      nyBot = THREE.MathUtils.clamp(nyBot, -0.44, 0.64);

      const ny = THREE.MathUtils.lerp(nyBot, 1.0, v);
      const rHoriz = Math.sqrt(Math.max(0, 1 - ny * ny));
      const nx = Math.sin(theta) * rHoriz;
      const nz = Math.cos(theta) * rHoriz;
      const [bx, by, bz] = evalHead(nx, ny, nz, radius);

      // Smooth skin-fade sides/nape rising seamlessly into a plush, textured rounded cepak-mekar dome
      const rootBlend = THREE.MathUtils.smoothstep(v, 0.0, 0.14);
      const crownVolume = THREE.MathUtils.smoothstep(v, 0.24, 0.72);
      const wave =
        (Math.sin(theta * 9 + v * 6.5) * 0.55 + Math.cos(theta * 5 - v * 5.0) * 0.45) *
        crownVolume *
        0.0055;
      const baseThick = THREE.MathUtils.lerp(0.004, 0.036, crownVolume) + wave;
      const thick = THREE.MathUtils.lerp(-0.0025, baseThick, rootBlend);
      const len = Math.hypot(bx, by, bz) || 1;
      positions.push(bx + (bx / len) * thick, by + (by / len) * thick, bz + (bz / len) * thick);
      uvs.push(u * 2, v);

      const fadeT = THREE.MathUtils.smoothstep(v, 0.0, 0.24);
      const midT = THREE.MathUtils.smoothstep(v, 0.22, 0.58);
      const crestT = THREE.MathUtils.clamp((wave / 0.0055 + 0.5) * crownVolume * 0.45, 0, 0.45);
      tmp
        .copy(colSkinBlend)
        .lerp(colFadeLow, fadeT)
        .lerp(colFadeMid, midT)
        .lerp(colCrown, crownVolume * 0.75)
        .lerp(colCrestHi, crestT);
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

// =========================================================================
// 8. CEK DAN (Tinggi se-Bayu, jersey bola merah-putih-hitam No. 10 RAMADAN,
//    celana kargo hitam, sepatu putih, jam putih, rambut cepak mekar, y = 0.000)
// =========================================================================
export function buildSmoothCekDanRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, trackTex, maxAniso, sharedFaceMats } = opts;

  const makeJerseyTex = (isBack: boolean) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#c82028';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#181a1e';
      ctx.fillRect(0, 0, 512, isBack ? 76 : 86);
      if (!isBack) {
        ctx.beginPath();
        ctx.moveTo(0, 320);
        ctx.lineTo(512, 200);
        ctx.lineTo(512, 310);
        ctx.lineTo(0, 430);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5f6f8';
        ctx.beginPath();
        ctx.moveTo(0, 290);
        ctx.lineTo(512, 170);
        ctx.lineTo(512, 212);
        ctx.lineTo(0, 332);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#181a1e';
        ctx.strokeStyle = '#f5f6f8';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(366, 134, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#d92832';
        ctx.beginPath();
        ctx.arc(366, 134, 14, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#f5f6f8';
        ctx.fillRect(0, 76, 512, 16);
        ctx.fillStyle = '#181a1e';
        ctx.fillRect(0, 446, 512, 66);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (isBack) {
        ctx.font = '800 66px "Plus Jakarta Sans", sans-serif';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#14161a';
        ctx.strokeText('RAMADAN', 256, 152);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('RAMADAN', 256, 152);
        ctx.font = '900 220px "Plus Jakarta Sans", sans-serif';
        ctx.lineWidth = 16;
        ctx.strokeText('10', 256, 316);
        ctx.fillText('10', 256, 316);
      } else {
        ctx.font = '900 132px "Plus Jakarta Sans", sans-serif';
        ctx.lineWidth = 14;
        ctx.strokeStyle = '#14161a';
        ctx.strokeText('10', 256, 280);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('10', 256, 280);
      }
    }
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xdfaa86, 0xc48a65, 0xe47e73);
  const matHairVertex = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      normalMap: opts.surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.06, 0.06),
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.12,
      sheenColor: new THREE.Color(0x484a50),
      sheenRoughness: 0.85,
      clearcoat: 0.04,
      clearcoatRoughness: 0.78,
      flatShading: false,
      envMapIntensity: 0.42,
    }),
  );
  const matHair = createHairMat(opts, 0x1a1c22, 0.48);
  const matJerseyRed = createSoftFabricMat(opts, 0xc82028, 'fabric');
  const matJerseyBlack = createSoftFabricMat(opts, 0x1a1c21, 'fabric');
  const matJerseyWhite = createSoftFabricMat(opts, 0xf4f5f7, 'fabric');
  const matFrontPrint = createSoftFabricMat(opts, 0xffffff, 'fabric', {
    map: makeJerseyTex(false),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const matBackPrint = createSoftFabricMat(opts, 0xffffff, 'fabric', {
    map: makeJerseyTex(true),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const matWatchWhite = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf7f8fa, roughness: 0.3, clearcoat: 0.3 }));
  const matWatchDial = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b222c, roughness: 0.16, metalness: 0.35 }));
  const matCargo = createSoftFabricMat(opts, 0x282b33, 'denim', {
    sheen: 0.14,
    sheenColor: new THREE.Color(0x4b505d),
    sheenRoughness: 0.86,
  });
  const matCargoDark = createSoftFabricMat(opts, 0x181a20, 'denim');
  const matShoeWhite = createSoftFabricMat(opts, 0xf6f7f9, 'rubber');
  const matShoeTrim = createSoftFabricMat(opts, 0xd9dee5, 'rubber');
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x261d17, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.66 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.56 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0xa66e5c, roughness: 0.68 }));
  matHair.name = 'colorCore_hair';
  matJerseyRed.name = 'colorCore_top';
  matJerseyBlack.name = 'colorCore_top_dark';
  matCargo.name = 'colorCore_bottom';
  matCargoDark.name = 'colorCore_bottom_dark';
  matShoeWhite.name = 'colorCore_shoes';
  matShoeTrim.name = 'colorCore_shoes_dark';
  matWatchWhite.name = 'colorCore_accent';

  // Exact Bayu height (hips y = 1.76 -> ground: 1.76 - 0.04 - 0.82 - 0.725 - 0.163 - 0.012 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.76, 0);
  root.add(hipsGroup);

  // Fuller contoured cargo pelvis enclosing top of thighs cleanly (zero hip-crease poke-through!)
  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.175, rx: 0.17, rz: 0.14, zOff: -0.008 },
          { y: -0.11, rx: 0.326, rz: 0.194, zOff: -0.012 },
          { y: -0.04, rx: 0.354, rz: 0.208, zOff: -0.016 },
          { y: 0.045, rx: 0.356, rz: 0.202, zOff: -0.008 },
          { y: 0.1, rx: 0.34, rz: 0.19, zOff: 0.002 },
          { y: 0.155, rx: 0.294, rz: 0.164, zOff: 0.004 },
        ],
        32,
      ),
    ),
    matCargo,
  );
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  const waistBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.344, 0.014, 10, 32)), matCargoDark);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.scale.set(1.0, 0.57, 1.45);
  waistBand.position.set(0, 0.094, 0.004);
  waistBand.castShadow = true;
  hipsGroup.add(waistBand);

  // Subtle curved front fly seam, slant pocket trims & back cargo welt pockets
  const flyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.014, 0.08, 0.196),
    new THREE.Vector3(0.014, 0.01, 0.196),
    new THREE.Vector3(0.0, -0.045, 0.184),
  ]);
  hipsGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(flyCurve, 12, 0.007, 8, false)), matCargoDark));

  ([-1, 1] as const).forEach((side) => {
    const pocketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.205, 0.084, 0.154),
      new THREE.Vector3(side * 0.282, 0.046, 0.114),
      new THREE.Vector3(side * 0.336, 0.0, 0.056),
    ]);
    hipsGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(pocketCurve, 12, 0.0075, 8, false)), matCargoDark));
  });

  const backFlapShape = new THREE.Shape();
  backFlapShape.moveTo(-0.072, 0.024);
  backFlapShape.lineTo(0.072, 0.024);
  backFlapShape.lineTo(0.068, -0.024);
  backFlapShape.lineTo(-0.068, -0.024);
  backFlapShape.closePath();
  const backFlapGeo = trackGeo(
    new THREE.ExtrudeGeometry(backFlapShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    }),
  );
  backFlapGeo.translate(0, 0, -0.006);
  backFlapGeo.rotateX(0.1);
  ([-1, 1] as const).forEach((side) => {
    const bf = new THREE.Mesh(backFlapGeo, matCargoDark);
    bf.position.set(side * 0.15, 0.026, -0.202);
    bf.rotation.y = Math.PI - side * 0.24;
    hipsGroup.add(bf);
  });

  const TORSO: readonly TorsoLevel[] = [
    [-0.045, 0.298, 0.166, 2.25, 0.002],
    [0.01, 0.346, 0.196, 2.25, 0.004],
    [0.16, 0.336, 0.19, 2.22, 0.011],
    [0.4, 0.38, 0.212, 2.16, 0.004],
    [0.6, 0.436, 0.236, 2.08, -0.005],
    [0.72, 0.4, 0.214, 2.0, -0.012],
    [0.8, 0.26, 0.172, 1.96, -0.01],
    [0.83, 0.168, 0.146, 1.95, -0.008],
  ];

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(
    trackGeo(
      createTorsoLoftGeometry(TORSO, 40, {
        kind: 'tee',
        foldAmp: 0.0044,
        collarDip: 0.016,
        armholeInset: 0.012,
      }),
    ),
    matJerseyRed,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Sporty black shoulder yoke + white trim band + conformal front/back jersey prints
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.67, 0.83, 0.003, 36)), matJerseyBlack));
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.635, 0.67, 0.0035, 36)), matJerseyWhite));
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.008, 0.055, 0.0035, 36)), matJerseyBlack));

  const frontPrint = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.27, 0.31, 0.41, true, 0.005, 22, 18)),
    matFrontPrint,
  );
  frontPrint.position.set(0, 0.41, 0);
  torsoGroup.add(frontPrint);

  const backPrint = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.27, 0.31, 0.41, false, 0.005, 22, 18)),
    matBackPrint,
  );
  backPrint.position.set(0, 0.41, 0);
  backPrint.rotation.y = Math.PI;
  torsoGroup.add(backPrint);

  const collar = new THREE.Mesh(
    trackGeo(
      createTailoredCollarGeometry({
        style: 'crew',
        rx: 0.168,
        rz: 0.146,
        dipFront: 0.016,
        height: 0.022,
        thickness: 0.007,
        zOff: -0.008,
      }),
    ),
    matJerseyWhite,
  );
  collar.position.set(0, 0.818, 0);
  torsoGroup.add(collar);

  // Neck & Head + Rambut Cepak Mekar
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.805, -0.01);
  spineGroup.add(neckGroup);

  const neckMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.04, rx: 0.145, rz: 0.128 },
          { y: 0.06, rx: 0.11, rz: 0.11 },
          { y: 0.165, rx: 0.098, rz: 0.1, zOff: 0.01 },
        ],
        22,
      ),
    ),
    matSkin,
  );
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.095, 0.014);
  headGroup.scale.setScalar(0.73);
  neckGroup.add(headGroup);

  const evalCekHead = makeHeadEvaluator({ scaleX: 0.8, scaleY: 1.04, scaleZ: 0.95, chinTaper: 0.28 });
  const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalCekHead, 0.36)), matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  buildSmoothEars({ headGroup, trackGeo, matSkin, matSkinDark });

  // Cepak Mekar: tapered skin-fade sides/nape + plush volumetric textured crop crown & fringe
  const hairGroup = new THREE.Group();
  hairGroup.name = 'CekDanCepakMekarHair';
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  const hairCap = new THREE.Mesh(trackGeo(createCekDanFadeCapGeometry(evalCekHead, 0.36)), matHairVertex);
  hairCap.castShadow = true;
  hairCap.receiveShadow = true;
  hairGroup.add(hairCap);

  const evalCepakPt = (theta: number, v: number, lift: number, fwd = 0, down = 0) => {
    const wrapped = Math.atan2(Math.sin(theta), Math.cos(theta));
    const a = Math.abs(wrapped);
    const frontMask = 1 - THREE.MathUtils.smoothstep(a, 0.52, 1.82);
    let nyBot = THREE.MathUtils.lerp(-0.3, 0.48, frontMask);
    nyBot -= Math.exp(-Math.pow((a - 1.24) / 0.14, 2)) * 0.18;
    nyBot += Math.exp(-Math.pow((a - 1.66) / 0.24, 2)) * 0.46;
    nyBot = THREE.MathUtils.clamp(nyBot, -0.44, 0.64);
    const ny = THREE.MathUtils.lerp(nyBot, 1.0, v);
    const rHoriz = Math.sqrt(Math.max(0, 1 - ny * ny));
    const nx = Math.sin(theta) * rHoriz;
    const nz = Math.cos(theta) * rHoriz;
    const [bx, by, bz] = evalCekHead(nx, ny, nz, 0.36);
    const len = Math.hypot(bx, by, bz) || 1;
    return new THREE.Vector3(
      bx + (bx / len) * lift,
      by + (by / len) * lift - down,
      bz + (bz / len) * lift + fwd,
    );
  };

  // Sculpted overlapping rounded "cepak mekar" tufts blooming naturally out from crown & crop fringe
  const cepakTufts = [
    // Front textured crop fringe (center, left, right)
    {
      pts: [evalCepakPt(0.02, 0.26, 0.012), evalCepakPt(0.04, 0.14, 0.044, 0.026), evalCepakPt(0.03, 0.05, 0.048, 0.044, 0.012)],
      hw: 0.056,
      hd: 0.036,
      tipColor: 0x333742,
    },
    {
      pts: [evalCepakPt(-0.36, 0.24, 0.01), evalCepakPt(-0.42, 0.12, 0.038, 0.02), evalCepakPt(-0.46, 0.04, 0.04, 0.032, 0.01)],
      hw: 0.048,
      hd: 0.032,
      tipColor: 0x2e323c,
    },
    {
      pts: [evalCepakPt(0.38, 0.24, 0.01), evalCepakPt(0.44, 0.12, 0.038, 0.02), evalCepakPt(0.48, 0.04, 0.04, 0.032, 0.01)],
      hw: 0.048,
      hd: 0.032,
      tipColor: 0x2e323c,
    },
    // Mid-front rounded "mekar" puffs
    {
      pts: [evalCepakPt(-0.14, 0.42, 0.02), evalCepakPt(-0.08, 0.48, 0.056, 0.022), evalCepakPt(0.0, 0.52, 0.068, 0.036)],
      hw: 0.064,
      hd: 0.042,
      tipColor: 0x353945,
    },
    {
      pts: [evalCepakPt(-0.56, 0.44, 0.016), evalCepakPt(-0.62, 0.5, 0.048, 0.012), evalCepakPt(-0.68, 0.54, 0.056, 0.016)],
      hw: 0.056,
      hd: 0.038,
      tipColor: 0x30343e,
    },
    {
      pts: [evalCepakPt(0.56, 0.44, 0.016), evalCepakPt(0.62, 0.5, 0.048, 0.012), evalCepakPt(0.68, 0.54, 0.056, 0.016)],
      hw: 0.056,
      hd: 0.038,
      tipColor: 0x30343e,
    },
    // Upper crown voluminous "mekar" locks fanning slightly outward & back
    {
      pts: [evalCepakPt(0.0, 0.72, 0.026), evalCepakPt(0.04, 0.84, 0.06, 0.008), evalCepakPt(0.06, 0.92, 0.068, -0.008)],
      hw: 0.068,
      hd: 0.046,
      tipColor: 0x343844,
    },
    {
      pts: [evalCepakPt(-0.74, 0.68, 0.022), evalCepakPt(-0.88, 0.76, 0.052), evalCepakPt(-1.02, 0.8, 0.056)],
      hw: 0.058,
      hd: 0.04,
      tipColor: 0x2d313b,
    },
    {
      pts: [evalCepakPt(0.74, 0.68, 0.022), evalCepakPt(0.88, 0.76, 0.052), evalCepakPt(1.02, 0.8, 0.056)],
      hw: 0.058,
      hd: 0.04,
      tipColor: 0x2d313b,
    },
    // Back crown rounded transition locks blending cleanly into upper fade
    {
      pts: [evalCepakPt(Math.PI, 0.5, 0.02), evalCepakPt(Math.PI, 0.66, 0.048), evalCepakPt(Math.PI, 0.8, 0.054)],
      hw: 0.064,
      hd: 0.042,
      tipColor: 0x2c303a,
    },
    {
      pts: [evalCepakPt(-2.4, 0.56, 0.02), evalCepakPt(-2.58, 0.68, 0.046), evalCepakPt(-2.74, 0.78, 0.052)],
      hw: 0.058,
      hd: 0.04,
      tipColor: 0x292d36,
    },
    {
      pts: [evalCepakPt(2.4, 0.56, 0.02), evalCepakPt(2.58, 0.68, 0.046), evalCepakPt(2.74, 0.78, 0.052)],
      hw: 0.058,
      hd: 0.04,
      tipColor: 0x292d36,
    },
    {
      pts: [evalCepakPt(-1.4, 0.52, 0.016), evalCepakPt(-1.52, 0.64, 0.04), evalCepakPt(-1.68, 0.74, 0.046)],
      hw: 0.052,
      hd: 0.036,
      tipColor: 0x282c35,
    },
    {
      pts: [evalCepakPt(1.4, 0.52, 0.016), evalCepakPt(1.52, 0.64, 0.04), evalCepakPt(1.68, 0.74, 0.046)],
      hw: 0.052,
      hd: 0.036,
      tipColor: 0x282c35,
    },
  ];

  for (const tSpec of cepakTufts) {
    const tuftMesh = new THREE.Mesh(
      trackGeo(
        createMohawkTuftGeometry({
          pts: tSpec.pts,
          hw: tSpec.hw,
          hd: tSpec.hd,
          rootColor: 0x16181e,
          midColor: 0x22252d,
          tipColor: tSpec.tipColor,
          taperBase: 0.86,
          tipMin: 0.34,
          segs: 16,
          ringSegs: 12,
        }),
      ),
      matHairVertex,
    );
    tuftMesh.castShadow = true;
    tuftMesh.receiveShadow = true;
    hairGroup.add(tuftMesh);
  }

  // Neat tapered temple sideburns in front of both ears
  ([-1, 1] as const).forEach((side) => {
    const sbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.268, 0.115, 0.088),
      new THREE.Vector3(side * 0.276, 0.068, 0.072),
      new THREE.Vector3(side * 0.274, 0.024, 0.052),
    ]);
    hairGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(sbCurve, 10, 0.011, 8, false)), matHair));
  });

  const face = buildSculptedFace({
    headGroup,
    trackGeo,
    trackMat,
    matSkin,
    matNose: matSkinDark,
    matIris,
    matBrow,
    matLip,
    matBlush,
    matLash,
    sharedFaceMats,
  });

  // Short football jersey sleeves (tailored shoulder cap + hollow cuffs) + bare arms + white wristwatch
  const sleeveGeo = trackGeo(
    createDomeSleeveGeometry(0.315, 0.12, 0.128, 0.148, 0.162, 0.082, 28, {
      cuffFold: true,
      creaseAmp: 0.0036,
    }),
  );
  const sleeveBandGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.015, rx: 0.124, rz: 0.132 },
        { y: 0.015, rx: 0.126, rz: 0.134 },
      ],
      28,
    ),
  );
  const upperArmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.25, rx: 0.072, rz: 0.074 },
        { y: -0.08, rx: 0.082, rz: 0.088 },
        { y: 0.14, rx: 0.08, rz: 0.084 },
      ],
      20,
    ),
  );
  const forearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.4, rx: 0.048, rz: 0.04 },
        { y: -0.2, rx: 0.068, rz: 0.064 },
        { y: 0.02, rx: 0.07, rz: 0.068 },
      ],
      20,
    ),
  );
  const elbowBallGeo = trackGeo(new THREE.SphereGeometry(0.07, 14, 12));

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.402, 0.648, -0.008);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, matJerseyBlack);
    sleeve.position.set(side * 0.014, -0.02, 0);
    sleeve.rotation.z = side * 0.145;
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const redBand = new THREE.Mesh(sleeveBandGeo, matJerseyRed);
    redBand.position.set(side * 0.052, -0.268, 0);
    redBand.rotation.z = side * 0.145;
    shoulderGroup.add(redBand);

    const whiteBand = new THREE.Mesh(sleeveBandGeo, matJerseyWhite);
    whiteBand.position.set(side * 0.06, -0.32, 0);
    whiteBand.rotation.z = side * 0.145;
    shoulderGroup.add(whiteBand);

    const upperArm = new THREE.Mesh(upperArmGeo, matSkin);
    upperArm.position.set(side * 0.072, -0.25, 0);
    upperArm.rotation.z = side * 0.11;
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.098, -0.5, 0);
    shoulderGroup.add(elbowGroup);

    elbowGroup.add(new THREE.Mesh(elbowBallGeo, matSkin));
    const forearm = new THREE.Mesh(forearmGeo, matSkin);
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    if (side === 1) {
      const watchGroup = new THREE.Group();
      watchGroup.name = 'CekDanWatch';
      watchGroup.userData.optionalAsset = 'watch';
      elbowGroup.add(watchGroup);
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.05, 0.011, 8, 24)), matWatchWhite);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = -0.345;
      watchGroup.add(strap);
      const wCase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.015, 20)), matWatchWhite);
      wCase.rotation.z = Math.PI / 2;
      wCase.position.set(0.052, -0.345, 0);
      watchGroup.add(wCase);
      const wDial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.017, 18)), matWatchDial);
      wDial.rotation.z = Math.PI / 2;
      wDial.position.set(0.054, -0.345, 0);
      watchGroup.add(wDial);
    }

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.4, scale: 1.0, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.65 };
  };

  // Black cargo pants (draped thighs & calves, smooth knee articulation, cargo pockets & folded cuffs)
  const thighGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.84, rx: 0.122, rz: 0.126, zOff: 0.008 },
        { y: -0.62, rx: 0.148, rz: 0.158, zOff: 0.012 },
        { y: -0.36, rx: 0.162, rz: 0.172, zOff: 0.014 },
        { y: -0.12, rx: 0.166, rz: 0.178, zOff: 0.0 },
        { y: 0.02, rx: 0.152, rz: 0.162, zOff: -0.006 },
        { y: 0.1, rx: 0.132, rz: 0.142, zOff: -0.008 },
      ],
      24,
      { creaseAmp: 0.0044, cuffFold: false, seed: 2.3 },
    ),
  );
  const kneeCapGeo = trackGeo(new THREE.SphereGeometry(0.118, 20, 14));
  kneeCapGeo.scale(0.99, 1.02, 1.01);

  const calfGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.775, rx: 0.094, rz: 0.102, zOff: -0.004 },
        { y: -0.68, rx: 0.102, rz: 0.108, zOff: -0.004 },
        { y: -0.46, rx: 0.12, rz: 0.13, zOff: -0.01 },
        { y: -0.24, rx: 0.13, rz: 0.144, zOff: -0.018 },
        { y: -0.06, rx: 0.126, rz: 0.134, zOff: -0.004 },
        { y: 0.0, rx: 0.12, rz: 0.124, zOff: 0.004 },
        { y: 0.055, rx: 0.106, rz: 0.11, zOff: 0.008 },
      ],
      24,
      { creaseAmp: 0.0042, cuffFold: false, seed: 3.5 },
    ),
  );
  const cuffGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.022, rx: 0.105, rz: 0.111 },
        { y: 0.022, rx: 0.104, rz: 0.11 },
      ],
      24,
      { creaseAmp: 0.0022, cuffFold: true, cuffHeight: 0.02, cuffFlare: 0.0035 },
    ),
  );

  // Centered bellows cargo pocket + beveled top pocket flap (symmetrical on both left & right thighs!)
  const pktShape = new THREE.Shape();
  pktShape.moveTo(-0.072, 0.088);
  pktShape.lineTo(0.072, 0.088);
  pktShape.lineTo(0.068, -0.088);
  pktShape.lineTo(-0.068, -0.088);
  pktShape.closePath();
  const pktGeo = trackGeo(
    new THREE.ExtrudeGeometry(pktShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.009,
      bevelSegments: 3,
    }),
  );
  pktGeo.translate(0, 0, -0.013);
  pktGeo.rotateY(Math.PI / 2);

  const pktFlapShape = new THREE.Shape();
  pktFlapShape.moveTo(-0.076, 0.028);
  pktFlapShape.lineTo(0.076, 0.028);
  pktFlapShape.lineTo(0.074, -0.024);
  pktFlapShape.lineTo(-0.074, -0.024);
  pktFlapShape.closePath();
  const pktFlapGeo = trackGeo(
    new THREE.ExtrudeGeometry(pktFlapShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }),
  );
  pktFlapGeo.translate(0, 0, -0.016);
  pktFlapGeo.rotateY(Math.PI / 2);

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.168, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thigh = new THREE.Mesh(thighGeo, matCargo);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hipJoint.add(thigh);

    const pkt = new THREE.Mesh(pktGeo, matCargoDark);
    pkt.position.set(side * 0.156, -0.39, 0.012);
    pkt.castShadow = true;
    hipJoint.add(pkt);

    const pktFlap = new THREE.Mesh(pktFlapGeo, matCargo);
    pktFlap.position.set(side * 0.16, -0.302, 0.012);
    pktFlap.castShadow = true;
    hipJoint.add(pktFlap);

    const kneeBall = new THREE.Mesh(kneeCapGeo, matCargo);
    kneeBall.position.set(0, -0.82, 0.008);
    kneeBall.castShadow = true;
    hipJoint.add(kneeBall);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.82, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfGeo, matCargo);
    calf.castShadow = true;
    calf.receiveShadow = true;
    kneeJoint.add(calf);

    const cuff = new THREE.Mesh(cuffGeo, matCargoDark);
    cuff.position.set(0, -0.68, -0.004);
    cuff.castShadow = true;
    kneeJoint.add(cuff);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.725, 0);
    ankleJoint.rotation.y = side * 0.065;
    kneeJoint.add(ankleJoint);

    buildSmoothSneaker({
      ankleJoint,
      trackGeo,
      matUpper: matShoeWhite,
      matSole: matShoeWhite,
      matAccent: matShoeTrim,
      matLace: matShoeTrim,
      soleY: -0.163,
    });

    return { hipJoint, kneeJoint, ankleJoint };
  };

  return {
    hipsGroup,
    spineGroup,
    torsoGroup,
    neckGroup,
    headGroup,
    ...face,
    matBlush,
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}

// =========================================================================
// 9. WA LIMAH (Nenek paruh baya ramah agak bungkuk, berkacamata, rambut uban
//    bersanggul tusuk konde, kebaya maroon kutubaru + selendang krem + kain batik, y = 0.000)
// =========================================================================
export function buildSmoothWaLimahRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, trackTex, maxAniso, sharedFaceMats } = opts;

  const batikCanvas = document.createElement('canvas');
  batikCanvas.width = 512;
  batikCanvas.height = 512;
  const btc = batikCanvas.getContext('2d');
  if (btc) {
    // Rich traditional Javanese Batik Sogan (deep espresso brown + warm sienna + cream parang/kawung motif)
    btc.fillStyle = '#3b2217';
    btc.fillRect(0, 0, 512, 512);

    // Subtle diagonal parang waves (64px period divides 512 cleanly for seamless wrapS!)
    btc.strokeStyle = 'rgba(202, 152, 88, 0.24)';
    btc.lineWidth = 8;
    for (let i = -512; i < 1024; i += 64) {
      btc.beginPath();
      btc.moveTo(i, 0);
      btc.lineTo(i + 512, 512);
      btc.stroke();
    }
    btc.strokeStyle = 'rgba(24, 13, 8, 0.42)';
    btc.lineWidth = 5;
    for (let i = -512; i < 1024; i += 64) {
      btc.beginPath();
      btc.moveTo(i + 20, 0);
      btc.lineTo(i + 532, 512);
      btc.stroke();
    }

    // Classic kawung floral medallions
    for (let y = 32; y < 440; y += 64) {
      for (let x = 32; x < 512; x += 64) {
        btc.fillStyle = '#24130c';
        btc.beginPath();
        btc.arc(x, y, 14, 0, Math.PI * 2);
        btc.fill();
        btc.fillStyle = '#cfa060';
        btc.beginPath();
        btc.arc(x, y, 5, 0, Math.PI * 2);
        btc.fill();
        btc.fillStyle = 'rgba(222, 184, 124, 0.48)';
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + Math.PI / 4;
          btc.beginPath();
          btc.arc(x + Math.cos(ang) * 11, y + Math.sin(ang) * 11, 2.8, 0, Math.PI * 2);
          btc.fill();
        }
      }
    }

    // Tumpal / border band near lower batik hem (canvas bottom = hem v = 0)
    btc.fillStyle = '#23130c';
    btc.fillRect(0, 444, 512, 68);
    btc.fillStyle = '#cfa060';
    btc.fillRect(0, 448, 512, 4);
    btc.fillRect(0, 496, 512, 4);
    for (let x = 0; x < 512; x += 32) {
      btc.beginPath();
      btc.moveTo(x + 16, 456);
      btc.lineTo(x + 28, 474);
      btc.lineTo(x + 16, 492);
      btc.lineTo(x + 4, 474);
      btc.closePath();
      btc.fillStyle = '#cfa060';
      btc.fill();
    }

    // Fine cotton batik weave texture
    for (let y = 0; y < 512; y += 4) {
      btc.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
      btc.fillRect(0, y, 512, 2);
    }
    for (let x = 0; x < 512; x += 4) {
      btc.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.045)';
      btc.fillRect(x, 0, 2, 512);
    }
  }
  const batikTex = trackTex(new THREE.CanvasTexture(batikCanvas));
  batikTex.colorSpace = THREE.SRGBColorSpace;
  batikTex.wrapS = THREE.RepeatWrapping;
  batikTex.wrapT = THREE.ClampToEdgeWrapping;
  batikTex.anisotropy = maxAniso;

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xc89775, 0xaa7856, 0xdf8278);
  const matHairGray = createHairMat(opts, 0x9ea3a9, 0.58);
  const matHairDarkGray = createHairMat(opts, 0x676c74, 0.62);
  const matKebaya = createSoftFabricMat(opts, 0x7f3540, 'fabric');
  const matKebayaDark = createSoftFabricMat(opts, 0x5c232c, 'fabric');
  const matLace = createSoftFabricMat(opts, 0xede1ce, 'fabric');
  const matShawl = createSoftFabricMat(opts, 0xd9c29c, 'fabric');
  const matBatik = createSoftFabricMat(opts, 0xffffff, 'fabric', { map: batikTex });
  const matBatikDark = createSoftFabricMat(opts, 0x26150e, 'fabric');
  const matBatikInner = createSoftFabricMat(opts, 0x180e0a, 'fabric', { roughness: 0.96, sheen: 0 });
  const matGlasses = trackMat(new THREE.MeshStandardMaterial({ color: 0x422b1f, roughness: 0.28, metalness: 0.45 }));
  const matBrass = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b65c, roughness: 0.18, metalness: 0.92, envMapIntensity: 1.3 }));
  const matSandal = createSoftFabricMat(opts, 0x472c21, 'rubber');
  const matSandalSole = createSoftFabricMat(opts, 0x241711, 'rubber');
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x36241b, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f949a, roughness: 0.72 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x281c16, roughness: 0.58 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0xa2665b, roughness: 0.66 }));
  matHairGray.name = 'colorCore_hair';
  matHairDarkGray.name = 'colorCore_hair_root';
  matKebaya.name = 'colorCore_top';
  matKebayaDark.name = 'colorCore_top_dark';
  matBatik.name = 'colorCore_bottom';
  matBatikDark.name = 'colorCore_bottom_dark';
  matSandal.name = 'colorCore_shoes';
  matSandalSole.name = 'colorCore_shoes_dark';
  matShawl.name = 'colorCore_accent';

  // Hips y = 1.58 (ground: 1.58 - 0.04 - 0.73 - 0.66 - 0.141 - 0.009 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.58, 0);
  root.add(hipsGroup);

  // Dark inner hip liner hidden cleanly inside batik skirt & kebaya peplum
  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.14, rx: 0.24, rz: 0.145, zOff: -0.006 },
          { y: 0.02, rx: 0.278, rz: 0.162, zOff: -0.006 },
          { y: 0.14, rx: 0.268, rz: 0.156, zOff: 0.002 },
        ],
        28,
      ),
    ),
    matBatikInner,
  );
  hipsGroup.add(pelvisMesh);

  // Single unified traditional wrapped batik sogan skirt (jarik/kain batik) from tucked waist to ankles
  const WALIMAH_BATIK_LEVELS: readonly SarungRingLevel[] = [
    { y: -1.26, rx: 0.34, rz: 0.232, p: 2.14, zOff: -0.008, foldAmp: 0.008, wrapStep: 0.015 },
    { y: -1.0, rx: 0.344, rz: 0.224, p: 2.16, zOff: -0.008, foldAmp: 0.007, wrapStep: 0.015 },
    { y: -0.7, rx: 0.348, rz: 0.216, p: 2.18, zOff: -0.008, foldAmp: 0.006, wrapStep: 0.015 },
    { y: -0.34, rx: 0.352, rz: 0.208, p: 2.18, zOff: -0.008, foldAmp: 0.004, wrapStep: 0.014 },
    { y: 0.0, rx: 0.338, rz: 0.194, p: 2.18, zOff: -0.006, foldAmp: 0.002, wrapStep: 0.011 },
    { y: 0.14, rx: 0.302, rz: 0.17, p: 2.18, zOff: 0.002, foldAmp: 0.0, wrapStep: 0.0 },
  ];

  const batikSkirtGroup = new THREE.Group();
  batikSkirtGroup.name = 'WaLimahBatikSkirt';
  hipsGroup.add(batikSkirtGroup);

  const WALIMAH_BATIK_SMOOTH = subdivideSarungLevels(WALIMAH_BATIK_LEVELS);
  const batikOuterGeo = trackGeo(createSarungOuterGeometry(WALIMAH_BATIK_SMOOTH, 64));
  const batikOuter = new THREE.Mesh(batikOuterGeo, matBatik);
  batikOuter.castShadow = true;
  batikOuter.receiveShadow = true;
  batikSkirtGroup.add(batikOuter);

  const batikInnerGeo = trackGeo(createSarungInnerGeometry(WALIMAH_BATIK_SMOOTH, 64));
  const batikInner = new THREE.Mesh(batikInnerGeo, matBatikInner);
  batikSkirtGroup.add(batikInner);

  const batikHemCordGeo = trackGeo(createSarungConformalRimGeometry(WALIMAH_BATIK_SMOOTH, 0, 0.009, 0.008, 1.003));
  const batikHemCord = new THREE.Mesh(batikHemCordGeo, matBatikDark);
  batikSkirtGroup.add(batikHemCord);

  const updateSarung = createSarungStrideUpdater([batikOuterGeo, batikInnerGeo, batikHemCordGeo], 0.14, -1.26, 0.02, 0.155, 1);

  // Kebaya kutubaru torso + flared peplum mounted TOGETHER on torsoGroup so hunched spine never breaks waist!
  const TORSO: readonly TorsoLevel[] = [
    [-0.04, 0.332, 0.19, 2.15, 0.004],
    [0.04, 0.33, 0.188, 2.15, 0.004],
    [0.18, 0.312, 0.184, 2.1, 0.012],
    [0.4, 0.348, 0.204, 2.04, 0.002],
    [0.58, 0.352, 0.206, 2.0, -0.018], // gentle rounded upper back
    [0.7, 0.305, 0.18, 1.98, -0.016],
    [0.76, 0.175, 0.145, 1.95, 0.005],
  ];

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(
    trackGeo(
      createTorsoLoftGeometry(TORSO, 40, {
        kind: 'bodice',
        foldAmp: 0.0042,
        collarDip: 0.016,
        armholeInset: 0.01,
      }),
    ),
    matKebaya,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Flared kebaya peplum skirt + contoured lace trim moving seamlessly with hunched torso over batik skirt
  const peplumMesh = new THREE.Mesh(
    trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: -0.11, rx: 0.384, rz: 0.242, zOff: 0.028 },
          { y: -0.03, rx: 0.358, rz: 0.214, zOff: 0.016 },
          { y: 0.045, rx: 0.334, rz: 0.192, zOff: 0.004 },
        ],
        36,
        { creaseAmp: 0.0045, cuffFold: true, cuffHeight: 0.018, cuffFlare: 0.004, seed: 1.9 },
      ),
    ),
    matKebaya,
  );
  peplumMesh.castShadow = true;
  peplumMesh.receiveShadow = true;
  torsoGroup.add(peplumMesh);

  const peplumLace = new THREE.Mesh(
    trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: -0.01, rx: 0.386, rz: 0.244 },
          { y: 0.01, rx: 0.382, rz: 0.24 },
        ],
        36,
        { creaseAmp: 0.0035, cuffFold: false },
      ),
    ),
    matLace,
  );
  peplumLace.position.set(0, -0.105, 0.028);
  torsoGroup.add(peplumLace);

  // Kutubaru cream lace bef + 3 gold brooches
  const bef = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.092, 0.31, 0.4, true, 0.005, 12, 14)),
    matLace,
  );
  bef.position.set(0, 0.4, 0);
  torsoGroup.add(bef);
  for (let i = 0; i < 3; i++) {
    const brooch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 12, 10)), matBrass);
    brooch.scale.set(1.0, 1.0, 0.55);
    brooch.position.set(0, 0.26 + i * 0.15, 0.214);
    torsoGroup.add(brooch);
  }

  const collar = new THREE.Mesh(
    trackGeo(
      createTailoredCollarGeometry({
        style: 'scoop',
        rx: 0.175,
        rz: 0.145,
        dipFront: 0.02,
        height: 0.02,
        thickness: 0.0065,
        zOff: 0.005,
      }),
    ),
    matKebayaDark,
  );
  collar.position.set(0, 0.742, 0);
  torsoGroup.add(collar);

  // Draped cream selendang over left shoulder (+X side)
  const shawlPts = [
    new THREE.Vector3(0.24, 0.22, 0.224),
    new THREE.Vector3(0.25, 0.52, 0.228),
    new THREE.Vector3(0.25, 0.72, 0.0),
    new THREE.Vector3(0.23, 0.52, -0.222),
    new THREE.Vector3(0.22, 0.2, -0.205),
  ];
  const shawlPivot = new THREE.Group();
  shawlPivot.name = 'WaLimahShawl';
  shawlPivot.userData.optionalAsset = 'shawl';
  shawlPivot.position.set(0.24, 0.72, 0.0);
  torsoGroup.add(shawlPivot);

  const shawl = new THREE.Mesh(trackGeo(createSmoothStrapRibbon(shawlPts, 0.14, 0.022, 32)), matShawl);
  shawl.position.set(-0.24, -0.72, 0.0);
  shawl.castShadow = true;
  shawlPivot.add(shawl);

  // Neck & Head + Sanggul / Konde
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.74, 0.02);
  spineGroup.add(neckGroup);

  const neckMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.04, rx: 0.122, rz: 0.114 },
          { y: 0.055, rx: 0.095, rz: 0.095 },
          { y: 0.14, rx: 0.09, rz: 0.092, zOff: 0.01 },
        ],
        22,
      ),
    ),
    matSkin,
  );
  neckMesh.castShadow = true;
  neckGroup.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.09, 0.016);
  headGroup.scale.setScalar(0.72);
  neckGroup.add(headGroup);

  const evalNenekHead = makeHeadEvaluator({ scaleX: 0.79, scaleY: 1.03, scaleZ: 0.94, cheekSlim: 0.02, chinTaper: 0.3 });
  const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalNenekHead, 0.36)), matSkin);
  headMesh.position.set(0, 0.36, 0);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  buildSmoothEars({ headGroup, trackGeo, matSkin, matSkinDark, earRingMat: matLace });

  // Graying hair combed neatly back + traditional round konde bun + golden tusuk konde pin
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  hairGroup.add(
    new THREE.Mesh(
      trackGeo(
        createHairCapGeometry(evalNenekHead, 0.36, {
          frontLineNy: 0.45,
          backLineNy: -0.4,
          thickness: 0.015,
          overEarLift: 0.24,
          crownVertexShade: false,
        }),
      ),
      matHairGray,
    ),
  );

  // Sculpted konde bun at back of skull
  const bunGeo = trackGeo(new THREE.SphereGeometry(0.145, 24, 18));
  bunGeo.scale(1.1, 0.95, 0.85);
  const bun = new THREE.Mesh(bunGeo, matHairDarkGray);
  bun.position.set(0, -0.02, -0.355);
  bun.castShadow = true;
  hairGroup.add(bun);

  const innerBunGeo = trackGeo(new THREE.TorusGeometry(0.105, 0.04, 12, 24));
  const innerBun = new THREE.Mesh(innerBunGeo, matHairGray);
  innerBun.position.set(0, -0.02, -0.385);
  hairGroup.add(innerBun);

  const pinShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.006, 0.34, 10)), matBrass);
  pinShaft.position.set(0, 0.03, -0.375);
  pinShaft.rotation.z = 1.15;
  hairGroup.add(pinShaft);

  const face = buildSculptedFace({
    headGroup,
    trackGeo,
    trackMat,
    matSkin,
    matNose: matSkinDark,
    matIris,
    matBrow,
    matLip,
    matBlush,
    matLash,
    sharedFaceMats,
  });
  buildSmoothGlasses({ faceGroup: face.faceGroup, trackGeo, matFrame: matGlasses, matBridge: matBrass });

  // 3/4 kebaya sleeves (sleek shoulder cap + folded hollow cuffs + flat lace trim) & gold bangle
  const sleeveGeo = trackGeo(
    createDomeSleeveGeometry(0.335, 0.108, 0.114, 0.132, 0.14, 0.072, 26, {
      cuffFold: false,
      creaseAmp: 0.0034,
    }),
  );
  const forearmSleeveGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.22, rx: 0.088, rz: 0.092 },
        { y: -0.1, rx: 0.098, rz: 0.102 },
        { y: 0.03, rx: 0.104, rz: 0.108 },
      ],
      22,
      { creaseAmp: 0.0032, cuffFold: true, cuffHeight: 0.022, cuffFlare: 0.0035, seed: 2.9 },
    ),
  );
  const forearmSkinGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.36, rx: 0.044, rz: 0.038 },
        { y: -0.2, rx: 0.058, rz: 0.056 },
      ],
      18,
    ),
  );
  const cuffLaceGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.012, rx: 0.091, rz: 0.095 },
        { y: 0.012, rx: 0.09, rz: 0.094 },
      ],
      22,
      { creaseAmp: 0.002, cuffFold: false },
    ),
  );

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.33, 0.595, 0.005);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, matKebaya);
    sleeve.position.set(side * 0.012, -0.016, 0);
    sleeve.rotation.z = side * 0.15;
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.068, -0.38, 0);
    shoulderGroup.add(elbowGroup);

    const fSleeve = new THREE.Mesh(forearmSleeveGeo, matKebaya);
    fSleeve.castShadow = true;
    elbowGroup.add(fSleeve);

    const cuffLace = new THREE.Mesh(cuffLaceGeo, matLace);
    cuffLace.position.y = -0.214;
    elbowGroup.add(cuffLace);

    const fSkin = new THREE.Mesh(forearmSkinGeo, matSkin);
    fSkin.castShadow = true;
    elbowGroup.add(fSkin);

    if (side === -1) {
      const bangle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.048, 0.008, 8, 22)), matBrass);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = -0.31;
      elbowGroup.add(bangle);
    }

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.36, scale: 0.9, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.6 };
  };

  // Articulated inner legs inside wrapped batik skirt + exposed lower ankles + leather selop
  const thighInnerGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.74, rx: 0.088, rz: 0.092 },
        { y: -0.36, rx: 0.098, rz: 0.104 },
        { y: 0.06, rx: 0.1, rz: 0.106 },
      ],
      20,
    ),
  );
  const calfUpperGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.42, rx: 0.072, rz: 0.076 },
        { y: -0.18, rx: 0.082, rz: 0.086 },
        { y: 0.04, rx: 0.084, rz: 0.088 },
      ],
      18,
    ),
  );
  const ankleSkinGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.67, rx: 0.062, rz: 0.066 },
        { y: -0.38, rx: 0.07, rz: 0.074 },
      ],
      18,
    ),
  );

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.155, -0.04, 0);
    hipsGroup.add(hipJoint);

    hipJoint.add(new THREE.Mesh(thighInnerGeo, matBatikInner));

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.73, 0);
    hipJoint.add(kneeJoint);

    kneeJoint.add(new THREE.Mesh(calfUpperGeo, matBatikInner));

    const ankleSkin = new THREE.Mesh(ankleSkinGeo, matSkin);
    ankleSkin.castShadow = true;
    kneeJoint.add(ankleSkin);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.set(0, -0.66, 0);
    ankleJoint.rotation.y = side * 0.065;
    kneeJoint.add(ankleJoint);

    buildSelopSandal({
      ankleJoint,
      side,
      trackGeo,
      matSkin,
      matSkinDark,
      matStrap: matSandal,
      matSole: matSandalSole,
      soleY: -0.141,
    });

    return { hipJoint, kneeJoint, ankleJoint };
  };

  const updateSecondaryMotion = (
    spring: SecondarySpringState,
    walkWeight: number,
    swing: number,
    elapsed: number,
  ) => {
    const stride = Math.abs(swing) * walkWeight;
    shawlPivot.rotation.x = THREE.MathUtils.clamp(
      -spring.lagForward * 0.12 - stride * 0.045 + Math.sin(elapsed * 2.1) * 0.01,
      -0.14,
      0.14,
    );
    shawlPivot.rotation.z = THREE.MathUtils.clamp(
      -spring.lagSide * 0.09 - spring.turnLag * 0.07,
      -0.1,
      0.1,
    );
    bun.position.y = -0.02 + spring.bounce * 0.018;
    innerBun.position.y = -0.02 + spring.bounce * 0.022;
  };

  return {
    hipsGroup,
    updateSarung,
    updateSecondaryMotion,
    spineGroup,
    torsoGroup,
    neckGroup,
    headGroup,
    ...face,
    matBlush,
    leftArm: buildArm(1),
    rightArm: buildArm(-1),
    leftLeg: buildLeg(1),
    rightLeg: buildLeg(-1),
  };
}
