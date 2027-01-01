import * as THREE from 'three';
import {
  buildSculptedFace,
  buildSculptedHand,
  buildSmoothEars,
  buildSmoothGlasses,
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createSculptedHairLockGeometry,
  createSculptedHeadGeometry,
  createSphericalSleeveGeometry,
  createTorsoLoftGeometry,
  makeHeadEvaluator,
  type SmoothCharOptions,
  type TorsoLevel,
} from '../shared/smoothHelpers';
import {
  createSoftFabricMat,
  createSkinMat,
  createHairMat,
  buildSelopSandal,
  getDetailedIrisTexture,
  getNeutralMicroMap,
} from '../shared/castSharedHelpers';
import {
  type SarungRingLevel,
  createSarungOuterGeometry,
  createSarungInnerGeometry,
  createSarungConformalRimGeometry,
  createSarungRollGeometry,
  subdivideSarungLevels,
  createSarungStrideUpdater,
} from '../shared/sarungHelpers';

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
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getDetailedIrisTexture('#412d21', '#140c08', '#80593c'),
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.72 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.58 }));
  const matLip = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9e6a59,
      map: getNeutralMicroMap('skin', 2, 2),
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.14,
      sheenColor: new THREE.Color(0xc99684),
      sheenRoughness: 0.7,
    }),
  );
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

  const updateSarung = createSarungStrideUpdater([sarungOuterGeo, sarungInnerGeo, sarungHemCordGeo], 0.118, -1.31, 0.085, 0.16, 1);

  // Relaxed elder torso tucked cleanly inside rolled sarung waist + warm belly contour
  const TORSO: readonly TorsoLevel[] = [
    [-0.045, 0.308, 0.172, 2.18, 0.008],
    [0.03, 0.332, 0.188, 2.18, 0.011],
    [0.16, 0.372, 0.228, 2.12, 0.022], // warm grandpa belly
    [0.36, 0.374, 0.222, 2.12, 0.014],
    [0.54, 0.368, 0.212, 2.08, 0.002],
    [0.64, 0.338, 0.194, 2.02, -0.006],
    [0.71, 0.285, 0.174, 1.98, -0.008],
    [0.76, 0.24, 0.16, 1.96, -0.008],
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
        foldAmp: 0.0042,
        collarDip: 0.018,
        armholeInset: 0.0,
      }),
    ),
    matSinglet,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Bare skin upper chest scoop + singlet U-neck trim
  const chestScoop = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.135, 0.11, 0.65, true, 0.003, 14, 10)),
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
    mouthFit: { surfaceZ: 0.4972, mouthY: 0.23, curveK: 1.74, chinSlope: -0.415 },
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

  // Bare elder arms with centered spherical deltoid socket + ball-joint elbow (sleeveless, unified axis!)
  const upperArmGeoL = trackGeo(
    createSphericalSleeveGeometry({
      side: 1,
      length: 0.43,
      shoulderR: 0.088,
      midRx: 0.08,
      midRz: 0.084,
      endRx: 0.072,
      endRz: 0.074,
      bottomDomeR: 0.072,
      armAxisOffset: 0.016,
      foldAmp: 0,
      underarmTrim: 0.02,
      seed: 0,
    }),
  );
  const upperArmGeoR = trackGeo(
    createSphericalSleeveGeometry({
      side: -1,
      length: 0.43,
      shoulderR: 0.088,
      midRx: 0.08,
      midRz: 0.084,
      endRx: 0.072,
      endRz: 0.074,
      bottomDomeR: 0.072,
      armAxisOffset: 0.016,
      foldAmp: 0,
      underarmTrim: 0.02,
      seed: 0,
    }),
  );
  const forearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.395, rx: 0.031, rz: 0.044 },
        { y: -0.36, rx: 0.0375, rz: 0.055 },
        { y: -0.305, rx: 0.044, rz: 0.058 },
        { y: -0.18, rx: 0.066, rz: 0.07, zOff: 0.002 },
        { y: -0.05, rx: 0.072, rz: 0.074 },
        { y: 0.0, rx: 0.072, rz: 0.074 },
        { y: 0.026, rx: 0.066, rz: 0.068 },
        { y: 0.049, rx: 0.046, rz: 0.048 },
        { y: 0.064, rx: 0.018, rz: 0.02 },
      ],
      28,
    ),
  );

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.348, 0.615, -0.006);
    spineGroup.add(shoulderGroup);

    const upperArm = new THREE.Mesh(side === 1 ? upperArmGeoL : upperArmGeoR, matSkin);
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.016, -0.43, 0);
    shoulderGroup.add(elbowGroup);

    const forearm = new THREE.Mesh(forearmGeo, matSkin);
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.36, scale: 1.12, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.615 };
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

