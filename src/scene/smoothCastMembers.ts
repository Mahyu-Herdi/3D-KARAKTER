import * as THREE from 'three';
import {
  buildSculptedFace,
  buildSculptedHand,
  buildSmoothEars,
  buildSmoothGlasses,
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createDomeSleeveGeometry,
  createHairCapGeometry,
  createSculptedHairLockGeometry,
  createSculptedHeadGeometry,
  createSneakerSoleShape,
  createTorsoBandGeometry,
  createTorsoLoftGeometry,
  makeHeadEvaluator,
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
      roughness: 0.72,
      metalness: 0.0,
      sheen: 0.22,
      sheenColor: new THREE.Color(hex).lerp(new THREE.Color(0xffdfd0), 0.45),
      sheenRoughness: 0.78,
      flatShading: false,
      envMapIntensity: 0.4,
    }),
  );
  const matSkinDark = opts.trackMat(
    new THREE.MeshStandardMaterial({
      color: darkHex,
      roughness: 0.74,
      metalness: 0.0,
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
  return { matSkin, matSkinDark, matBlush };
}

function createHairMat(opts: SmoothCharOptions, color: number, roughness = 0.46) {
  return opts.trackMat(
    new THREE.MeshPhysicalMaterial({
      color,
      normalMap: opts.surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.055, 0.055),
      roughness,
      metalness: 0.05,
      clearcoat: 0.16,
      clearcoatRoughness: 0.5,
      flatShading: false,
      envMapIntensity: 0.65,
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
export function buildSmoothDekDunRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, sharedFaceMats } = opts;

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xe8b896, 0xce906b, 0xf0857c);
  const matHair = createHairMat(opts, 0x1e2329, 0.5);
  const matHairFade = createHairMat(opts, 0x353e4b, 0.62);
  const matHairTip = createHairMat(opts, 0x38784e, 0.44);
  const matShirt = createSoftFabricMat(opts, 0x3da358, 'fabric');
  const matShirtDark = createSoftFabricMat(opts, 0x1e5c30, 'fabric');
  const matShirtStripe = createSoftFabricMat(opts, 0xe2f5d3, 'fabric');
  const matShorts = createSoftFabricMat(opts, 0x3c4857, 'denim');
  const matShortsDark = createSoftFabricMat(opts, 0x222b36, 'denim');
  const matSandalGreen = createSoftFabricMat(opts, 0x309e50, 'rubber');
  const matSandalSole = createSoftFabricMat(opts, 0x185228, 'rubber');
  const matSandalStrap = createSoftFabricMat(opts, 0x6ae088, 'rubber');
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x2b2019, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.68 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.58 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0xc27b6e, roughness: 0.62 }));

  // Hips at y = 1.38 (exact ground: 1.38 - 0.04 - 0.62 - 0.60 - 0.113 - 0.007 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.38, 0);
  root.add(hipsGroup);

  const pelvisGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.135, rx: 0.145, rz: 0.112, zOff: -0.008 },
        { y: -0.075, rx: 0.258, rz: 0.162, zOff: -0.012 },
        { y: 0.02, rx: 0.285, rz: 0.172, zOff: -0.008 },
        { y: 0.13, rx: 0.278, rz: 0.164, zOff: 0.004 },
      ],
      32,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matShorts);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  const waistBandGeo = trackGeo(new THREE.TorusGeometry(0.282, 0.022, 10, 32));
  waistBandGeo.rotateX(Math.PI / 2);
  waistBandGeo.scale(1.0, 1.06, 0.59);
  const waistBand = new THREE.Mesh(waistBandGeo, matShortsDark);
  waistBand.position.set(0, 0.11, 0.004);
  hipsGroup.add(waistBand);

  // Cream drawstring ties
  ([-1, 1] as const).forEach((s) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.025, 0.105, 0.174),
      new THREE.Vector3(s * 0.036, 0.055, 0.184),
      new THREE.Vector3(s * 0.042, 0.008, 0.178),
    ]);
    const cord = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(c, 12, 0.008, 8, false)), matShirtStripe);
    hipsGroup.add(cord);
  });

  // Slim youth torso
  const TORSO: readonly TorsoLevel[] = [
    [0.0, 0.278, 0.165, 2.15, 0.004],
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

  const torsoMesh = new THREE.Mesh(trackGeo(createTorsoLoftGeometry(TORSO, 36)), matShirt);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Conformal pale lime chest stripe & dark underline band
  const chestBand = new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.37, 0.46, 0.004, 36)), matShirtStripe);
  torsoGroup.add(chestBand);
  const subBand = new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.33, 0.365, 0.004, 36)), matShirtDark);
  torsoGroup.add(subBand);

  const hemRingGeo = trackGeo(new THREE.TorusGeometry(0.284, 0.015, 10, 32));
  hemRingGeo.rotateX(Math.PI / 2);
  hemRingGeo.scale(1.0, 1.0, 0.6);
  const hemRing = new THREE.Mesh(hemRingGeo, matShirtDark);
  hemRing.position.set(0, 0.018, 0.004);
  torsoGroup.add(hemRing);

  const collarGeo = trackGeo(new THREE.TorusGeometry(0.135, 0.019, 12, 32));
  collarGeo.rotateX(Math.PI / 2);
  collarGeo.scale(1.06, 1.0, 0.9);
  const collar = new THREE.Mesh(collarGeo, matShirtDark);
  collar.position.set(0, 0.668, -0.004);
  collar.rotation.x = 0.08;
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

  // Neat fade hair cap + sculpted punk mohawk locks!
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  const hairCap = new THREE.Mesh(
    trackGeo(
      createHairCapGeometry(evalDekHead, 0.36, {
        frontLineNy: 0.5,
        backLineNy: -0.28,
        thickness: 0.01,
        overEarLift: 0.55,
        crownVertexShade: false,
      }),
    ),
    matHairFade,
  );
  hairCap.castShadow = true;
  hairGroup.add(hairCap);

  // Sculpted punk mohawk crest running front-to-back with green-tinted front spikes
  const mohawkMain = new THREE.Mesh(
    trackGeo(
      createSculptedHairLockGeometry(evalDekHead, [
        { theta: 0, v: 0.16, lift: 0.032, fwd: 0.04, w: 0.056, h: 0.042 },
        { theta: 0, v: 0.45, lift: 0.085, fwd: 0.015, w: 0.064, h: 0.054 },
        { theta: 0, v: 0.85, lift: 0.095, w: 0.062, h: 0.052 },
        { theta: Math.PI, v: 0.65, lift: 0.075, w: 0.054, h: 0.044 },
        { theta: Math.PI, v: 0.25, lift: 0.035, w: 0.042, h: 0.028 },
      ]),
    ),
    matHair,
  );
  mohawkMain.castShadow = true;
  hairGroup.add(mohawkMain);

  // 4 sculpted spiky punk crest tips along top
  const spikeSpecs = [
    { z: 0.14, y: 0.40, h: 0.15, tilt: 0.42, tip: true },
    { z: 0.04, y: 0.43, h: 0.18, tilt: 0.24, tip: true },
    { z: -0.07, y: 0.42, h: 0.16, tilt: 0.06, tip: false },
    { z: -0.17, y: 0.37, h: 0.12, tilt: -0.16, tip: false },
  ];
  for (const sp of spikeSpecs) {
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.062, sp.h, 16));
    spikeGeo.scale(0.82, 1, 1.15);
    const spike = new THREE.Mesh(spikeGeo, sp.tip ? matHairTip : matHair);
    spike.position.set(0, sp.y, sp.z);
    spike.rotation.x = sp.tilt;
    spike.castShadow = true;
    hairGroup.add(spike);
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
    eyeScaleY: 0.62,
    browThickness: 0.015,
  });

  // Arms: short dome green sleeves + bare slim youth arms
  const sleeveGeo = trackGeo(createDomeSleeveGeometry(0.22, 0.095, 0.102, 0.118, 0.126, 0.095, 24));
  const sleeveHemGeo = trackGeo(new THREE.TorusGeometry(0.097, 0.011, 8, 22));
  sleeveHemGeo.rotateX(Math.PI / 2);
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
    shoulderGroup.position.set(side * 0.302, 0.54, -0.006);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, matShirt);
    sleeve.position.set(side * 0.014, -0.015, 0);
    sleeve.rotation.z = side * 0.15;
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const sHem = new THREE.Mesh(sleeveHemGeo, matShirtDark);
    sHem.position.set(side * 0.046, -0.232, 0);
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

    buildSculptedHand({ parent: elbowGroup, side, posY: -0.34, scale: 0.84, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, shoulderY: 0.54 };
  };

  // Legs: shorts + bare calves + BACKWARDS GREEN FLIP-FLOPS!
  const thighShortGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.34, rx: 0.114, rz: 0.118 },
        { y: -0.15, rx: 0.126, rz: 0.132 },
        { y: 0.04, rx: 0.128, rz: 0.134 },
        { y: 0.09, rx: 0.112, rz: 0.118 },
      ],
      22,
    ),
  );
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
  const kneeCapGeo = trackGeo(new THREE.SphereGeometry(0.08, 16, 14));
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
    hipJoint.add(thighShort);

    const shortHemGeo = trackGeo(new THREE.TorusGeometry(0.114, 0.014, 8, 22));
    shortHemGeo.rotateX(Math.PI / 2);
    const shortHem = new THREE.Mesh(shortHemGeo, matShortsDark);
    shortHem.position.y = -0.335;
    hipJoint.add(shortHem);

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
        { y: 0.19, rx: 0.388, rz: 0.214, zOff: 0.004 },
      ],
      32,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matCargo);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  const beltGeo = trackGeo(new THREE.TorusGeometry(0.396, 0.025, 10, 32));
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.0, 1.08, 0.565);
  const belt = new THREE.Mesh(beltGeo, matOvershirtDark);
  belt.position.set(0, 0.12, 0.004);
  hipsGroup.add(belt);

  const TORSO: readonly TorsoLevel[] = [
    [0.0, 0.405, 0.225, 2.28, 0.005],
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

  // Cream inner tee peeking slightly under overshirt hem
  const innerTeeHemGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.055, rx: 0.392, rz: 0.218, zOff: 0.004 },
        { y: 0.025, rx: 0.402, rz: 0.224, zOff: 0.004 },
      ],
      32,
    ),
  );
  const innerTeeHem = new THREE.Mesh(innerTeeHemGeo, matTee);
  innerTeeHem.castShadow = true;
  torsoGroup.add(innerTeeHem);

  const torsoMesh = new THREE.Mesh(trackGeo(createTorsoLoftGeometry(TORSO, 40)), matOvershirt);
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

  // Overshirt relaxed collar
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.185, 0.025, 12, 32));
  collarGeo.rotateX(Math.PI / 2);
  collarGeo.scale(1.08, 1.0, 0.9);
  const collar = new THREE.Mesh(collarGeo, matOvershirtDark);
  collar.position.set(0, 0.9, -0.004);
  collar.rotation.x = 0.09;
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
  ([-1, 1] as const).forEach((s) => {
    const lens = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 14, 10)), matSunglass);
    lens.scale.set(1.15, 0.85, 0.32);
    lens.position.set(s * 0.046, 0.835, 0.242);
    torsoGroup.add(lens);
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
  toteStrap.castShadow = true;
  torsoGroup.add(toteStrap);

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
  const toteBag = new THREE.Mesh(toteGeo, matTote);
  toteBag.position.set(0.46, 0.05, -0.06);
  toteBag.castShadow = true;
  torsoGroup.add(toteBag);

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
  for (const lk of oppaLocks) {
    const m = new THREE.Mesh(trackGeo(createSculptedHairLockGeometry(evalOppaHead, lk.samples)), lk.mat);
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

  // Drop-shoulder long overshirt sleeves + wristwatch
  const sleeveUpperGeo = trackGeo(createDomeSleeveGeometry(0.38, 0.142, 0.15, 0.184, 0.195, 0.13, 28));
  const sleeveForearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.34, rx: 0.125, rz: 0.13 },
        { y: -0.18, rx: 0.136, rz: 0.142 },
        { y: 0.04, rx: 0.14, rz: 0.146 },
      ],
      22,
    ),
  );
  const cuffRingGeo = trackGeo(new THREE.TorusGeometry(0.125, 0.018, 10, 24));
  cuffRingGeo.rotateX(Math.PI / 2);
  const wristGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.05, 0.08, 18));
  const watchBandGeo = trackGeo(new THREE.TorusGeometry(0.055, 0.009, 8, 24));
  watchBandGeo.rotateX(Math.PI / 2);

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.455, 0.72, -0.008);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveUpperGeo, matOvershirt);
    sleeve.position.set(side * 0.02, -0.025, 0);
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

    buildSculptedHand({ parent: elbowGroup, side, posY: -0.41, scale: 1.06, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, shoulderY: 0.72 };
  };

  // Wide-leg baggy khaki cargo pants & chunky retro dad sneakers
  const thighGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.88, rx: 0.155, rz: 0.16, zOff: 0.008 },
        { y: -0.5, rx: 0.19, rz: 0.198, zOff: 0.012 },
        { y: -0.1, rx: 0.198, rz: 0.205, zOff: 0.0 },
        { y: 0.1, rx: 0.16, rz: 0.168, zOff: -0.008 },
      ],
      26,
    ),
  );
  const calfGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.78, rx: 0.14, rz: 0.148, zOff: -0.004 },
        { y: -0.42, rx: 0.168, rz: 0.175, zOff: -0.01 },
        { y: 0.04, rx: 0.154, rz: 0.16, zOff: 0.006 },
      ],
      26,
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

    const ankleCuffGeo = trackGeo(new THREE.TorusGeometry(0.145, 0.024, 10, 24));
    ankleCuffGeo.rotateX(Math.PI / 2);
    const ankleCuff = new THREE.Mesh(ankleCuffGeo, matCargoDark);
    ankleCuff.position.y = -0.74;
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
// 6. BUDI (Ustad Aceh — sawo matang, kopiah hitam list emas, kemeja koko
//    kopi susu, sarung navy-hitam list emas, jam hitam, selop kulit, y = 0.000)
// =========================================================================
export function buildSmoothBudiRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, trackTex, maxAniso, sharedFaceMats } = opts;

  const sarungCanvas = document.createElement('canvas');
  sarungCanvas.width = 256;
  sarungCanvas.height = 256;
  const sc = sarungCanvas.getContext('2d');
  if (sc) {
    sc.fillStyle = '#14233e';
    sc.fillRect(0, 0, 256, 256);
    sc.fillStyle = '#121316';
    sc.fillRect(0, 0, 256, 62);
    sc.fillRect(0, 148, 256, 72);
    sc.fillStyle = '#1c3054';
    sc.fillRect(0, 62, 256, 12);
    sc.fillRect(0, 136, 256, 12);
    sc.fillRect(0, 220, 256, 10);
    for (let y = 0; y < 256; y += 4) {
      sc.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
      sc.fillRect(0, y, 256, 2);
    }
  }
  const sarungTex = trackTex(new THREE.CanvasTexture(sarungCanvas));
  sarungTex.colorSpace = THREE.SRGBColorSpace;
  sarungTex.wrapS = THREE.RepeatWrapping;
  sarungTex.wrapT = THREE.RepeatWrapping;
  sarungTex.anisotropy = maxAniso;

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xb8825a, 0x9c6b48, 0xd67c6a);
  const matHair = createHairMat(opts, 0x1c1715, 0.52);
  const matKopiah = createSoftFabricMat(opts, 0x151414, 'fabric', { roughness: 0.94, sheen: 0.28, sheenColor: new THREE.Color(0x3a3636) });
  const matGold = trackMat(new THREE.MeshStandardMaterial({ color: 0xcda145, roughness: 0.34, metalness: 0.65, envMapIntensity: 1.1 }));
  const matShirt = createSoftFabricMat(opts, 0xd8bfa3, 'fabric');
  const matShirtDark = createSoftFabricMat(opts, 0xb99d7e, 'fabric');
  const matSarung = createSoftFabricMat(opts, 0xffffff, 'fabric', { map: sarungTex });
  const matSandal = createSoftFabricMat(opts, 0x3a251b, 'rubber');
  const matSandalSole = createSoftFabricMat(opts, 0x1e1511, 'rubber');
  const matWatch = trackMat(new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.36, metalness: 0.48 }));
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x261a14, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.68 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.58 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0x965e4c, roughness: 0.68 }));

  // Hips y = 1.72 (ground: 1.72 - 0.04 - 0.80 - 0.73 - 0.141 - 0.009 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.72, 0);
  root.add(hipsGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.16, rx: 0.185, rz: 0.14, zOff: -0.008 },
          { y: -0.02, rx: 0.348, rz: 0.202, zOff: -0.014 },
          { y: 0.12, rx: 0.345, rz: 0.194, zOff: 0.002 },
          { y: 0.18, rx: 0.336, rz: 0.186, zOff: 0.004 },
        ],
        32,
      ),
    ),
    matSarung,
  );
  pelvisMesh.castShadow = true;
  hipsGroup.add(pelvisMesh);

  // Rolled sarung waist lip + gold Aceh line
  const rollGeo = trackGeo(new THREE.TorusGeometry(0.348, 0.032, 12, 36));
  rollGeo.rotateX(Math.PI / 2);
  rollGeo.scale(1.0, 1.0, 0.575);
  const roll = new THREE.Mesh(rollGeo, matSarung);
  roll.position.set(0, 0.115, 0.002);
  hipsGroup.add(roll);

  const goldWaistGeo = trackGeo(new THREE.TorusGeometry(0.354, 0.009, 8, 36));
  goldWaistGeo.rotateX(Math.PI / 2);
  goldWaistGeo.scale(1.0, 1.0, 0.575);
  const goldWaist = new THREE.Mesh(goldWaistGeo, matGold);
  goldWaist.position.set(0, 0.088, 0.002);
  hipsGroup.add(goldWaist);

  // Tailored kemeja koko torso
  const TORSO: readonly TorsoLevel[] = [
    [0.0, 0.352, 0.198, 2.22, 0.004],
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

  const torsoMesh = new THREE.Mesh(trackGeo(createTorsoLoftGeometry(TORSO, 40)), matShirt);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Gold hem border + mandarin koko collar + button placket
  const hemGeo = trackGeo(new THREE.TorusGeometry(0.356, 0.016, 10, 36));
  hemGeo.rotateX(Math.PI / 2);
  hemGeo.scale(1.0, 1.0, 0.575);
  const hem = new THREE.Mesh(hemGeo, matShirtDark);
  hem.position.set(0, 0.022, 0.004);
  torsoGroup.add(hem);

  const goldHemGeo = trackGeo(new THREE.TorusGeometry(0.362, 0.007, 8, 36));
  goldHemGeo.rotateX(Math.PI / 2);
  goldHemGeo.scale(1.0, 1.0, 0.575);
  const goldHem = new THREE.Mesh(goldHemGeo, matGold);
  goldHem.position.set(0, 0.008, 0.004);
  torsoGroup.add(goldHem);

  const mandarinCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.162, 0.168, 0.068, 28, 1, false)),
    matShirt,
  );
  mandarinCollar.scale.set(1.06, 1, 0.92);
  mandarinCollar.position.set(0, 0.825, -0.004);
  torsoGroup.add(mandarinCollar);

  const collarGold = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.168, 0.008, 8, 28)), matGold);
  collarGold.rotation.x = Math.PI / 2;
  collarGold.scale.set(1.06, 0.92, 1.0);
  collarGold.position.set(0, 0.794, -0.004);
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
  const kopiah = new THREE.Mesh(kopiahGeo, matKopiah);
  kopiah.castShadow = true;
  headGroup.add(kopiah);

  const kopiahGold = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.305, 0.01, 10, 36)), matGold);
  kopiahGold.rotation.x = Math.PI / 2;
  kopiahGold.scale.set(1.0, 1.13, 1.0);
  kopiahGold.position.set(0, 0.545, -0.012);
  headGroup.add(kopiahGold);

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

  // Long cream koko sleeves + black wristwatch
  const upperSleeveGeo = trackGeo(createDomeSleeveGeometry(0.38, 0.118, 0.125, 0.148, 0.158, 0.11, 28));
  const forearmSleeveGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.32, rx: 0.088, rz: 0.092 },
        { y: -0.14, rx: 0.104, rz: 0.108 },
        { y: 0.04, rx: 0.112, rz: 0.116 },
      ],
      22,
    ),
  );
  const cuffGeo = trackGeo(new THREE.TorusGeometry(0.09, 0.014, 8, 22));
  cuffGeo.rotateX(Math.PI / 2);
  const wristGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.042, 0.08, 18));

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.39, 0.64, -0.008);
    spineGroup.add(shoulderGroup);

    const uSleeve = new THREE.Mesh(upperSleeveGeo, matShirt);
    uSleeve.position.set(side * 0.016, -0.02, 0);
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
    cuff.position.y = -0.315;
    elbowGroup.add(cuff);

    const cuffGold = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.092, 0.006, 8, 22)), matGold);
    cuffGold.rotation.x = Math.PI / 2;
    cuffGold.position.y = -0.295;
    elbowGroup.add(cuffGold);

    const wrist = new THREE.Mesh(wristGeo, matSkinDark);
    wrist.position.y = -0.355;
    elbowGroup.add(wrist);

    if (side === 1) {
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.046, 0.008, 8, 22)), matWatch);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = -0.36;
      elbowGroup.add(strap);
      const wCase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 18)), matWatch);
      wCase.rotation.z = Math.PI / 2;
      wCase.position.set(0.046, -0.36, 0);
      elbowGroup.add(wCase);
    }

    buildSculptedHand({ parent: elbowGroup, side, posY: -0.395, scale: 0.96, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, shoulderY: 0.64 };
  };

  // Smooth articulated sarung legs + gold Aceh hem + bare ankles + leather selop
  const thighSarungGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.82, rx: 0.148, rz: 0.155 },
        { y: -0.42, rx: 0.165, rz: 0.175 },
        { y: 0.02, rx: 0.168, rz: 0.178 },
        { y: 0.1, rx: 0.14, rz: 0.148 },
      ],
      24,
    ),
  );
  const calfSarungGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.6, rx: 0.138, rz: 0.145 },
        { y: -0.3, rx: 0.144, rz: 0.152 },
        { y: 0.04, rx: 0.146, rz: 0.154 },
      ],
      24,
    ),
  );
  const ankleSkinGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.74, rx: 0.068, rz: 0.072 },
        { y: -0.56, rx: 0.074, rz: 0.078 },
      ],
      18,
    ),
  );

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.168, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thigh = new THREE.Mesh(thighSarungGeo, matSarung);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.8, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfSarungGeo, matSarung);
    calf.castShadow = true;
    kneeJoint.add(calf);

    const goldBorder = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.012, 8, 24)), matGold);
    goldBorder.rotation.x = Math.PI / 2;
    goldBorder.position.y = -0.595;
    kneeJoint.add(goldBorder);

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
  sarungCanvas.width = 256;
  sarungCanvas.height = 256;
  const sc = sarungCanvas.getContext('2d');
  if (sc) {
    sc.fillStyle = '#244038';
    sc.fillRect(0, 0, 256, 256);
    sc.fillStyle = '#182b25';
    sc.fillRect(0, 0, 256, 40);
    sc.fillRect(0, 128, 256, 36);
    sc.fillStyle = '#6c4932';
    sc.fillRect(0, 66, 256, 20);
    sc.fillRect(0, 194, 256, 22);
    sc.fillStyle = '#d4c39b';
    sc.fillRect(0, 44, 256, 6);
    sc.fillRect(0, 92, 256, 4);
    sc.fillRect(0, 168, 256, 6);
    sc.fillRect(0, 222, 256, 4);
    sc.fillStyle = 'rgba(20, 32, 28, 0.55)';
    sc.fillRect(0, 0, 32, 256);
    sc.fillRect(128, 0, 32, 256);
    sc.fillStyle = 'rgba(138, 92, 58, 0.42)';
    sc.fillRect(68, 0, 18, 256);
    sc.fillRect(196, 0, 18, 256);
    sc.fillStyle = 'rgba(222, 208, 172, 0.55)';
    sc.fillRect(38, 0, 4, 256);
    sc.fillRect(164, 0, 4, 256);
  }
  const sarungTex = trackTex(new THREE.CanvasTexture(sarungCanvas));
  sarungTex.colorSpace = THREE.SRGBColorSpace;
  sarungTex.wrapS = THREE.RepeatWrapping;
  sarungTex.wrapT = THREE.RepeatWrapping;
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
  const matSarungFold = createSoftFabricMat(opts, 0x1c312b, 'fabric');
  const matGlasses = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b201a, roughness: 0.3, metalness: 0.45 }));
  const matSandal = createSoftFabricMat(opts, 0x472e21, 'rubber');
  const matSandalSole = createSoftFabricMat(opts, 0x211712, 'rubber');
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x2c2019, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.72 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.58 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0x9e6a59, roughness: 0.68 }));

  // Hips y = 1.64 (ground: 1.64 - 0.04 - 0.76 - 0.69 - 0.141 - 0.009 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.64, 0);
  root.add(hipsGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.155, rx: 0.19, rz: 0.145, zOff: -0.006 },
          { y: -0.01, rx: 0.365, rz: 0.214, zOff: -0.01 },
          { y: 0.12, rx: 0.362, rz: 0.206, zOff: 0.006 },
          { y: 0.18, rx: 0.348, rz: 0.198, zOff: 0.008 },
        ],
        32,
      ),
    ),
    matSarung,
  );
  pelvisMesh.castShadow = true;
  hipsGroup.add(pelvisMesh);

  const roll = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.362, 0.036, 12, 36)), matSarung);
  roll.rotation.x = Math.PI / 2;
  roll.scale.set(1.0, 0.58, 1.0);
  roll.position.set(0, 0.118, 0.006);
  hipsGroup.add(roll);

  // Relaxed elder torso with slight warm belly contour & bare upper chest U-neck
  const TORSO: readonly TorsoLevel[] = [
    [0.0, 0.362, 0.206, 2.2, 0.008],
    [0.16, 0.376, 0.232, 2.12, 0.024], // warm grandpa belly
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

  const torsoMesh = new THREE.Mesh(trackGeo(createTorsoLoftGeometry(TORSO, 40)), matSinglet);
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
  torsoGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(uNeckCurve, 26, 0.014, 8, false)), matSingletTrim));

  // Bare upper-outer shoulders so sleeveless singlet reads cleanly
  const shoulderCapGeo = trackGeo(new THREE.SphereGeometry(0.118, 18, 14));
  shoulderCapGeo.scale(0.95, 1.05, 1.05);
  ([1, -1] as const).forEach((s) => {
    const cap = new THREE.Mesh(shoulderCapGeo, matSkin);
    cap.position.set(s * 0.34, 0.64, -0.006);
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

  // Bare elder arms (sleeveless!)
  const upperArmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.24, rx: 0.072, rz: 0.074 },
        { y: -0.06, rx: 0.082, rz: 0.085 },
        { y: 0.14, rx: 0.088, rz: 0.09 },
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

    buildSculptedHand({ parent: elbowGroup, side, posY: -0.36, scale: 0.94, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, shoulderY: 0.61 };
  };

  // Plaid sarung legs + bare ankles + leather selop
  const thighSarungGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.78, rx: 0.156, rz: 0.162 },
        { y: -0.38, rx: 0.174, rz: 0.182 },
        { y: 0.08, rx: 0.154, rz: 0.162 },
      ],
      24,
    ),
  );
  const calfSarungGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.56, rx: 0.145, rz: 0.152 },
        { y: -0.28, rx: 0.152, rz: 0.16 },
        { y: 0.04, rx: 0.154, rz: 0.162 },
      ],
      24,
    ),
  );
  const ankleSkinGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.7, rx: 0.066, rz: 0.07 },
        { y: -0.52, rx: 0.072, rz: 0.076 },
      ],
      18,
    ),
  );

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.175, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thigh = new THREE.Mesh(thighSarungGeo, matSarung);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.76, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfSarungGeo, matSarung);
    calf.castShadow = true;
    kneeJoint.add(calf);

    const fold = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.146, 0.012, 8, 24)), matSarungFold);
    fold.rotation.x = Math.PI / 2;
    fold.position.y = -0.555;
    kneeJoint.add(fold);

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
  const matHair = createHairMat(opts, 0x191a1f, 0.46);
  const matHairHi = createHairMat(opts, 0x2f323b, 0.42);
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
  const matCargo = createSoftFabricMat(opts, 0x1d1f24, 'denim');
  const matCargoDark = createSoftFabricMat(opts, 0x111216, 'denim');
  const matShoeWhite = createSoftFabricMat(opts, 0xf6f7f9, 'rubber');
  const matShoeTrim = createSoftFabricMat(opts, 0xd9dee5, 'rubber');
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x261d17, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.66 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.56 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0xa66e5c, roughness: 0.68 }));

  // Exact Bayu height (hips y = 1.76 -> ground: 1.76 - 0.04 - 0.82 - 0.725 - 0.163 - 0.012 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.76, 0);
  root.add(hipsGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.165, rx: 0.165, rz: 0.132, zOff: -0.01 },
          { y: -0.04, rx: 0.348, rz: 0.204, zOff: -0.02 },
          { y: 0.12, rx: 0.346, rz: 0.194, zOff: 0.002 },
          { y: 0.18, rx: 0.336, rz: 0.188, zOff: 0.006 },
        ],
        32,
      ),
    ),
    matCargo,
  );
  pelvisMesh.castShadow = true;
  hipsGroup.add(pelvisMesh);

  const waistBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.344, 0.022, 10, 32)), matCargoDark);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.scale.set(1.0, 0.57, 1.0);
  waistBand.position.set(0, 0.115, 0.004);
  hipsGroup.add(waistBand);

  const TORSO: readonly TorsoLevel[] = [
    [0.0, 0.345, 0.195, 2.25, 0.004],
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

  const torsoMesh = new THREE.Mesh(trackGeo(createTorsoLoftGeometry(TORSO, 40)), matJerseyRed);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Sporty black shoulder yoke + white trim band + conformal front/back jersey prints
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.67, 0.83, 0.003, 36)), matJerseyBlack));
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.635, 0.67, 0.0035, 36)), matJerseyWhite));
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.0, 0.05, 0.0035, 36)), matJerseyBlack));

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

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.156, 0.022, 12, 32)), matJerseyWhite);
  collar.rotation.x = Math.PI / 2 + 0.09;
  collar.scale.set(1.07, 0.92, 1.0);
  collar.position.set(0, 0.82, -0.002);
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

  // Cepak Mekar: tight faded sides/back + fluffy volumetric sculpted crown!
  const hairGroup = new THREE.Group();
  hairGroup.position.set(0, 0.36, 0);
  headGroup.add(hairGroup);

  hairGroup.add(
    new THREE.Mesh(
      trackGeo(
        createHairCapGeometry(evalCekHead, 0.36, {
          frontLineNy: 0.48,
          backLineNy: -0.26,
          thickness: 0.01,
          overEarLift: 0.56,
          crownVertexShade: false,
        }),
      ),
      matHair,
    ),
  );

  const cepakCrownGeo = trackGeo(new THREE.SphereGeometry(0.32, 32, 24));
  cepakCrownGeo.scale(0.95, 0.52, 0.98);
  const cepakCrown = new THREE.Mesh(cepakCrownGeo, matHair);
  cepakCrown.position.set(0, 0.27, -0.01);
  cepakCrown.castShadow = true;
  hairGroup.add(cepakCrown);

  const puffLocks = [
    {
      mat: matHairHi,
      samples: [
        { theta: -0.35, v: 0.62, lift: 0.055, fwd: 0.02, w: 0.064, h: 0.042 },
        { theta: 0.0, v: 0.58, lift: 0.072, fwd: 0.032, w: 0.074, h: 0.048 },
        { theta: 0.38, v: 0.62, lift: 0.055, fwd: 0.02, w: 0.062, h: 0.04 },
      ],
    },
    {
      mat: matHair,
      samples: [
        { theta: -0.55, v: 0.82, lift: 0.052, w: 0.068, h: 0.042 },
        { theta: 0.05, v: 0.84, lift: 0.068, w: 0.076, h: 0.046 },
        { theta: 0.6, v: 0.8, lift: 0.05, w: 0.066, h: 0.04 },
      ],
    },
  ];
  for (const lk of puffLocks) {
    const m = new THREE.Mesh(trackGeo(createSculptedHairLockGeometry(evalCekHead, lk.samples)), lk.mat);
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

  // Short football jersey sleeves + bare arms + white wristwatch
  const sleeveGeo = trackGeo(createDomeSleeveGeometry(0.32, 0.122, 0.13, 0.154, 0.168, 0.116, 28));
  const sleeveBandGeo = trackGeo(new THREE.TorusGeometry(0.124, 0.014, 10, 24));
  sleeveBandGeo.rotateX(Math.PI / 2);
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
    shoulderGroup.position.set(side * 0.41, 0.652, -0.008);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, matJerseyBlack);
    sleeve.position.set(side * 0.018, -0.025, 0);
    sleeve.rotation.z = side * 0.145;
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const redBand = new THREE.Mesh(sleeveBandGeo, matJerseyRed);
    redBand.position.set(side * 0.056, -0.28, 0);
    redBand.rotation.z = side * 0.145;
    shoulderGroup.add(redBand);

    const whiteBand = new THREE.Mesh(sleeveBandGeo, matJerseyWhite);
    whiteBand.position.set(side * 0.066, -0.34, 0);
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
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.05, 0.011, 8, 24)), matWatchWhite);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = -0.345;
      elbowGroup.add(strap);
      const wCase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.015, 20)), matWatchWhite);
      wCase.rotation.z = Math.PI / 2;
      wCase.position.set(0.052, -0.345, 0);
      elbowGroup.add(wCase);
      const wDial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.017, 18)), matWatchDial);
      wDial.rotation.z = Math.PI / 2;
      wDial.position.set(0.054, -0.345, 0);
      elbowGroup.add(wDial);
    }

    buildSculptedHand({ parent: elbowGroup, side, posY: -0.4, scale: 1.0, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, shoulderY: 0.65 };
  };

  // Black cargo pants + white sneakers
  const thighGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.84, rx: 0.112, rz: 0.116, zOff: 0.008 },
        { y: -0.42, rx: 0.158, rz: 0.168, zOff: 0.014 },
        { y: -0.08, rx: 0.166, rz: 0.18, zOff: 0.0 },
        { y: 0.1, rx: 0.136, rz: 0.144, zOff: -0.008 },
      ],
      24,
    ),
  );
  const calfGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.76, rx: 0.095, rz: 0.102, zOff: -0.004 },
        { y: -0.36, rx: 0.126, rz: 0.138, zOff: -0.016 },
        { y: 0.05, rx: 0.108, rz: 0.112, zOff: 0.008 },
      ],
      24,
    ),
  );
  const pktShape = new THREE.Shape();
  pktShape.moveTo(-0.075, 0.095);
  pktShape.lineTo(0.075, 0.095);
  pktShape.lineTo(0.075, -0.095);
  pktShape.lineTo(-0.075, -0.095);
  pktShape.closePath();
  const pktGeo = trackGeo(
    new THREE.ExtrudeGeometry(pktShape, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 }),
  );
  pktGeo.rotateY(Math.PI / 2);

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.168, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thigh = new THREE.Mesh(thighGeo, matCargo);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const pkt = new THREE.Mesh(pktGeo, matCargoDark);
    pkt.position.set(side * 0.148, -0.4, 0);
    hipJoint.add(pkt);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.82, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfGeo, matCargo);
    calf.castShadow = true;
    kneeJoint.add(calf);

    const cuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.102, 0.018, 10, 22)), matCargoDark);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.69;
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
  batikCanvas.width = 256;
  batikCanvas.height = 256;
  const btc = batikCanvas.getContext('2d');
  if (btc) {
    btc.fillStyle = '#462b1f';
    btc.fillRect(0, 0, 256, 256);
    btc.strokeStyle = 'rgba(196, 148, 86, 0.28)';
    btc.lineWidth = 6;
    for (let i = -256; i < 512; i += 32) {
      btc.beginPath();
      btc.moveTo(i, 0);
      btc.lineTo(i + 256, 256);
      btc.stroke();
    }
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        btc.fillStyle = '#2a1810';
        btc.beginPath();
        btc.arc(x, y, 8, 0, Math.PI * 2);
        btc.fill();
        btc.fillStyle = '#c89b5e';
        btc.beginPath();
        btc.arc(x, y, 3.2, 0, Math.PI * 2);
        btc.fill();
      }
    }
  }
  const batikTex = trackTex(new THREE.CanvasTexture(batikCanvas));
  batikTex.colorSpace = THREE.SRGBColorSpace;
  batikTex.wrapS = THREE.RepeatWrapping;
  batikTex.wrapT = THREE.RepeatWrapping;
  batikTex.anisotropy = maxAniso;

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xc89775, 0xaa7856, 0xdf8278);
  const matHairGray = createHairMat(opts, 0x9ea3a9, 0.58);
  const matHairDarkGray = createHairMat(opts, 0x676c74, 0.62);
  const matKebaya = createSoftFabricMat(opts, 0x7f3540, 'fabric');
  const matKebayaDark = createSoftFabricMat(opts, 0x5c232c, 'fabric');
  const matLace = createSoftFabricMat(opts, 0xede1ce, 'fabric');
  const matShawl = createSoftFabricMat(opts, 0xd9c29c, 'fabric');
  const matBatik = createSoftFabricMat(opts, 0xffffff, 'fabric', { map: batikTex });
  const matBatikDark = createSoftFabricMat(opts, 0x2e1b13, 'fabric');
  const matGlasses = trackMat(new THREE.MeshStandardMaterial({ color: 0x422b1f, roughness: 0.28, metalness: 0.45 }));
  const matBrass = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b65c, roughness: 0.18, metalness: 0.92, envMapIntensity: 1.3 }));
  const matSandal = createSoftFabricMat(opts, 0x472c21, 'rubber');
  const matSandalSole = createSoftFabricMat(opts, 0x241711, 'rubber');
  const matIris = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x36241b, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.05 }));
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f949a, roughness: 0.72 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x281c16, roughness: 0.58 }));
  const matLip = trackMat(new THREE.MeshStandardMaterial({ color: 0xa2665b, roughness: 0.66 }));

  // Hips y = 1.58 (ground: 1.58 - 0.04 - 0.73 - 0.66 - 0.141 - 0.009 = 0.000)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 1.58, 0);
  root.add(hipsGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.155, rx: 0.188, rz: 0.144, zOff: -0.008 },
          { y: 0.0, rx: 0.355, rz: 0.208, zOff: -0.014 },
          { y: 0.15, rx: 0.335, rz: 0.194, zOff: 0.004 },
        ],
        32,
      ),
    ),
    matBatik,
  );
  pelvisMesh.castShadow = true;
  hipsGroup.add(pelvisMesh);

  // Kebaya peplum skirt + lace trim at waist
  const peplumMesh = new THREE.Mesh(
    trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.05, rx: 0.368, rz: 0.214, zOff: 0.004 },
          { y: 0.14, rx: 0.338, rz: 0.196, zOff: 0.004 },
        ],
        32,
      ),
    ),
    matKebaya,
  );
  hipsGroup.add(peplumMesh);
  const peplumLace = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.368, 0.012, 8, 32)), matLace);
  peplumLace.rotation.x = Math.PI / 2;
  peplumLace.scale.set(1.0, 0.58, 1.0);
  peplumLace.position.set(0, -0.045, 0.004);
  hipsGroup.add(peplumLace);

  // Kebaya kutubaru torso with rounded gentle upper-back curve
  const TORSO: readonly TorsoLevel[] = [
    [0.0, 0.332, 0.19, 2.15, 0.004],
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

  const torsoMesh = new THREE.Mesh(trackGeo(createTorsoLoftGeometry(TORSO, 40)), matKebaya);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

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

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.018, 10, 30)), matKebayaDark);
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.position.set(0, 0.745, 0.012);
  torsoGroup.add(collar);

  // Draped cream selendang over left shoulder (+X side)
  const shawlPts = [
    new THREE.Vector3(0.24, 0.22, 0.224),
    new THREE.Vector3(0.25, 0.52, 0.228),
    new THREE.Vector3(0.25, 0.72, 0.0),
    new THREE.Vector3(0.23, 0.52, -0.222),
    new THREE.Vector3(0.22, 0.2, -0.205),
  ];
  const shawl = new THREE.Mesh(trackGeo(createSmoothStrapRibbon(shawlPts, 0.14, 0.022, 32)), matShawl);
  shawl.castShadow = true;
  torsoGroup.add(shawl);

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

  // 3/4 kebaya sleeves + lace cuffs + exposed wrists + gold bangle on right wrist
  const sleeveGeo = trackGeo(createDomeSleeveGeometry(0.34, 0.108, 0.114, 0.136, 0.144, 0.102, 26));
  const forearmSleeveGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.22, rx: 0.088, rz: 0.092 },
        { y: -0.1, rx: 0.098, rz: 0.102 },
        { y: 0.03, rx: 0.104, rz: 0.108 },
      ],
      20,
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

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.335, 0.6, 0.005);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, matKebaya);
    sleeve.position.set(side * 0.015, -0.02, 0);
    sleeve.rotation.z = side * 0.15;
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.068, -0.38, 0);
    shoulderGroup.add(elbowGroup);

    const fSleeve = new THREE.Mesh(forearmSleeveGeo, matKebaya);
    fSleeve.castShadow = true;
    elbowGroup.add(fSleeve);

    const cuffLace = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.013, 8, 20)), matLace);
    cuffLace.rotation.x = Math.PI / 2;
    cuffLace.position.y = -0.215;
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

    buildSculptedHand({ parent: elbowGroup, side, posY: -0.36, scale: 0.9, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, shoulderY: 0.6 };
  };

  // Kain batik sogan legs + bare ankles + leather selop
  const thighBatikGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.75, rx: 0.145, rz: 0.152 },
        { y: -0.36, rx: 0.162, rz: 0.17 },
        { y: 0.08, rx: 0.14, rz: 0.148 },
      ],
      24,
    ),
  );
  const calfBatikGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.53, rx: 0.134, rz: 0.142 },
        { y: -0.26, rx: 0.14, rz: 0.148 },
        { y: 0.04, rx: 0.144, rz: 0.152 },
      ],
      24,
    ),
  );
  const ankleSkinGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.67, rx: 0.062, rz: 0.066 },
        { y: -0.49, rx: 0.068, rz: 0.072 },
      ],
      18,
    ),
  );

  const buildLeg = (side: 1 | -1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.162, -0.04, 0);
    hipsGroup.add(hipJoint);

    const thigh = new THREE.Mesh(thighBatikGeo, matBatik);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.set(0, -0.73, 0);
    hipJoint.add(kneeJoint);

    const calf = new THREE.Mesh(calfBatikGeo, matBatik);
    calf.castShadow = true;
    kneeJoint.add(calf);

    const hem = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.136, 0.011, 8, 24)), matBatikDark);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.525;
    kneeJoint.add(hem);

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
