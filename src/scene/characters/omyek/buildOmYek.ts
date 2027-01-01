import * as THREE from 'three';
import {
  buildSculptedFace,
  buildSculptedHand,
  buildSmoothEars,
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createDrapedTrouserGeometry,
  createHairCapGeometry,
  createSculptedHairLockGeometry,
  createSculptedHeadGeometry,
  createSphericalSleeveGeometry,
  createTailoredCollarGeometry,
  createTorsoLoftGeometry,
  createTrouserHipBlockGeometry,
  sampleTorsoLoftRing,
  makeHeadEvaluator,
  type SecondarySpringState,
  type SmoothCharOptions,
  type TorsoLevel,
} from '../shared/smoothHelpers';
import {
  createSoftFabricMat,
  createSkinMat,
  createHairMat,
  createSmoothStrapRibbon,
  buildSmoothSneaker,
  getDetailedIrisTexture,
  getNeutralMicroMap,
} from '../shared/castSharedHelpers';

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
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getDetailedIrisTexture('#422e23', '#140c08', '#83563a'),
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1517, roughness: 0.66 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x171416, roughness: 0.56 }));
  const matLip = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb27666,
      map: getNeutralMicroMap('skin', 2, 2),
      roughness: 0.54,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xdca092),
      sheenRoughness: 0.68,
    }),
  );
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
    createTrouserHipBlockGeometry(
      [
        { y: -0.175, cx: 0.19, rx: 0.194, rz: 0.2, k: 0.01, zOff: -0.002 },
        { y: -0.11, cx: 0.188, rx: 0.198, rz: 0.205, k: 0.04, zOff: -0.004 },
        { y: -0.045, cx: 0.168, rx: 0.21, rz: 0.218, k: 0.16, zOff: -0.006 },
        { y: 0.025, cx: 0.09, rx: 0.295, rz: 0.218, k: 0.3, zOff: -0.002 },
        { y: 0.085, cx: 0.024, rx: 0.354, rz: 0.208, k: 0.32, zOff: 0.002 },
        { y: 0.145, cx: 0.0, rx: 0.336, rz: 0.194, k: 0.0, zOff: 0.004 },
      ],
      64,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matCargo);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  const beltGeo = trackGeo(new THREE.TorusGeometry(0.372, 0.014, 10, 32));
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.0, 1.45, 0.57);
  const belt = new THREE.Mesh(beltGeo, matOvershirtDark);
  belt.position.set(0, 0.092, 0.002);
  hipsGroup.add(belt);

  const TORSO: readonly TorsoLevel[] = [
    [-0.06, 0.422, 0.238, 2.28, 0.003],
    [0.02, 0.428, 0.242, 2.28, 0.005],
    [0.16, 0.426, 0.24, 2.24, 0.012],
    [0.36, 0.45, 0.25, 2.18, 0.008],
    [0.56, 0.484, 0.26, 2.12, -0.002],
    [0.72, 0.478, 0.252, 2.04, -0.008],
    [0.82, 0.398, 0.224, 2.0, -0.012],
    [0.88, 0.29, 0.188, 1.96, -0.01],
    [0.92, 0.195, 0.158, 1.95, -0.006],
  ];

  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, 0.12, 0);
  hipsGroup.add(spineGroup);

  const torsoGroup = new THREE.Group();
  spineGroup.add(torsoGroup);

  // Cream inner tee tucked cleanly inside the belt/overshirt hem without clipping
  const innerTeeHemGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.02, rx: 0.365, rz: 0.205, zOff: 0.003 },
        { y: 0.015, rx: 0.388, rz: 0.218, zOff: 0.004 },
        { y: 0.05, rx: 0.395, rz: 0.222, zOff: 0.004 },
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
        foldAmp: 0.0044,
        collarDip: 0.018,
        armholeInset: 0.0,
        hemFlare: 0.0025,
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

  // Lapels + silver snap buttons conforming to chest curvature
  ([-1, 1] as const).forEach((s) => {
    const lapel = new THREE.Mesh(
      trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.036, 0.43, 0.46, true, 0.008, 6, 16, s * 0.155)),
      matOvershirtDark,
    );
    lapel.position.set(s * 0.155, 0.46, 0);
    torsoGroup.add(lapel);
  });
  for (let i = 0; i < 3; i++) {
    const sy = 0.22 + i * 0.21;
    const ring = sampleTorsoLoftRing(TORSO, sy);
    const cr = Math.max(-0.95, Math.min(0.95, -0.155 / ring.rx));
    const bz = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(cr), ring.p)), 1 / ring.p) * ring.rz;
    const snap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 10, 8)), matSilver);
    snap.scale.set(1.0, 1.0, 0.52);
    snap.position.set(-0.155, sy, ring.zOff + bz + 0.011);
    torsoGroup.add(snap);
  }

  // Chest flap pocket + patch conforming to right chest curvature
  const chestPkt = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.082, 0.075, 0.58, true, 0.009, 10, 10, 0.28)),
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
    mouthFit: { surfaceZ: 0.4922, mouthY: 0.23, curveK: 2.02, chinSlope: -0.409 },
  });

  // Drop-shoulder long overshirt sleeves (centered spherical socket + elbow ball-joint drape) & wristwatch
  const sleeveUpperGeoL = trackGeo(
    createSphericalSleeveGeometry({
      side: 1,
      length: 0.46,
      shoulderR: 0.136,
      midRx: 0.134,
      midRz: 0.138,
      endRx: 0.128,
      endRz: 0.132,
      bottomDomeR: 0.128,
      armAxisOffset: 0.022,
      foldAmp: 0.0022,
      seed: 2.1,
    }),
  );
  const sleeveUpperGeoR = trackGeo(
    createSphericalSleeveGeometry({
      side: -1,
      length: 0.46,
      shoulderR: 0.136,
      midRx: 0.134,
      midRz: 0.138,
      endRx: 0.128,
      endRz: 0.132,
      bottomDomeR: 0.128,
      armAxisOffset: 0.022,
      foldAmp: 0.0022,
      seed: 2.1,
    }),
  );
  const sleeveForearmGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.34, rx: 0.118, rz: 0.122 },
        { y: -0.17, rx: 0.126, rz: 0.13 },
        { y: 0.0, rx: 0.128, rz: 0.13 },
        { y: 0.056, rx: 0.114, rz: 0.116 },
        { y: 0.095, rx: 0.078, rz: 0.08 },
        { y: 0.118, rx: 0.032, rz: 0.034 },
      ],
      28,
      { creaseAmp: 0.0036, cuffFold: true, cuffHeight: 0.026, cuffFlare: 0.004, seed: 2.2 },
    ),
  );
  const cuffRingGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.02, rx: 0.121, rz: 0.125 },
        { y: 0.02, rx: 0.12, rz: 0.124 },
      ],
      24,
      { creaseAmp: 0.0022, cuffFold: false },
    ),
  );
  const wristGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.435, rx: 0.036, rz: 0.052 },
        { y: -0.405, rx: 0.043, rz: 0.063 },
        { y: -0.355, rx: 0.048, rz: 0.063 },
        { y: -0.295, rx: 0.06, rz: 0.07 },
      ],
      24,
    ),
  );
  const watchBandGeo = trackGeo(new THREE.TorusGeometry(0.056, 0.0085, 10, 28));
  watchBandGeo.rotateX(Math.PI / 2);
  watchBandGeo.scale(0.92, 1.25, 1.15);

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.432, 0.72, -0.008);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(side === 1 ? sleeveUpperGeoL : sleeveUpperGeoR, matOvershirt);
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.022, -0.46, 0);
    shoulderGroup.add(elbowGroup);

    const fSleeve = new THREE.Mesh(sleeveForearmGeo, matOvershirt);
    fSleeve.castShadow = true;
    elbowGroup.add(fSleeve);

    const cuff = new THREE.Mesh(cuffRingGeo, matOvershirtDark);
    cuff.position.y = -0.335;
    elbowGroup.add(cuff);

    const wrist = new THREE.Mesh(wristGeo, matSkin);
    wrist.castShadow = true;
    elbowGroup.add(wrist);

    if (side === 1) {
      const strap = new THREE.Mesh(watchBandGeo, matSilver);
      strap.position.y = -0.365;
      elbowGroup.add(strap);
      const faceDial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.015, 18)), matOvershirtDark);
      faceDial.rotation.z = Math.PI / 2;
      faceDial.position.set(0.054, -0.365, 0);
      elbowGroup.add(faceDial);
    }

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.405, scale: 1.28, trackGeo, matSkin, matSkinDark });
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

