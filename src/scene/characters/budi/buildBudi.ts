import * as THREE from 'three';
import {
  buildSculptedFace,
  buildSculptedHand,
  buildSmoothEars,
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createDrapedTrouserGeometry,
  createHairCapGeometry,
  createSculptedHeadGeometry,
  createSphericalSleeveGeometry,
  createTailoredCollarGeometry,
  createTorsoBandGeometry,
  createTorsoLoftGeometry,
  evalTorsoLoftPoint,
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
  subdivideSarungLevels,
  createSarungStrideUpdater,
} from '../shared/sarungHelpers';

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
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getDetailedIrisTexture('#3e271a', '#130b07', '#7f5134'),
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.68 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.58 }));
  const matLip = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x965e4c,
      map: getNeutralMicroMap('skin', 2, 2),
      roughness: 0.54,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xc58875),
      sheenRoughness: 0.68,
    }),
  );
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

  const updateSarung = createSarungStrideUpdater([sarungOuterGeo, sarungInnerGeo, sarungGoldHemGeo], 0.18, -1.39, 0.075, 0.155, 1);

  // Tailored kemeja koko torso worn cleanly over upper sarung waist
  const TORSO: readonly TorsoLevel[] = [
    [-0.055, 0.368, 0.21, 2.22, 0.004],
    [0.015, 0.376, 0.216, 2.22, 0.004],
    [0.16, 0.354, 0.198, 2.2, 0.01],
    [0.38, 0.382, 0.214, 2.15, 0.004],
    [0.58, 0.415, 0.228, 2.08, -0.004],
    [0.64, 0.406, 0.224, 2.04, -0.008],
    [0.72, 0.342, 0.198, 2.0, -0.01],
    [0.78, 0.256, 0.174, 1.96, -0.01],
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
        foldAmp: 0.004,
        collarDip: 0.008,
        armholeInset: 0.0,
        hemFlare: 0.0025,
      }),
    ),
    matShirt,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Tailored gold hem border + real slit mandarin koko collar + button placket
  const hemGeo = trackGeo(createTorsoBandGeometry(TORSO, -0.012, 0.036, 0.0042, 40, { kind: 'shirt', foldAmp: 0.004, armholeInset: 0.0 }));
  const hem = new THREE.Mesh(hemGeo, matShirtDark);
  torsoGroup.add(hem);

  const goldHemGeo = trackGeo(createTorsoBandGeometry(TORSO, -0.014, 0.008, 0.0055, 40, { kind: 'shirt', foldAmp: 0.004, armholeInset: 0.0 }));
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
    const by = 0.73 - b * 0.15;
    const bz = evalTorsoLoftPoint(TORSO, by, Math.PI / 2, 0.008)[2];
    const btn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.013, 12, 10)), matGold);
    btn.scale.set(1.0, 1.0, 0.5);
    btn.position.set(0, by, bz);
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
    mouthFit: { surfaceZ: 0.4922, mouthY: 0.23, curveK: 1.87, chinSlope: -0.409 },
  });

  // Long cream koko sleeves (centered spherical socket + cloth ball-joint elbows) + black wristwatch
  const upperSleeveGeoL = trackGeo(
    createSphericalSleeveGeometry({
      side: 1,
      length: 0.42,
      shoulderR: 0.118,
      midRx: 0.114,
      midRz: 0.118,
      endRx: 0.108,
      endRz: 0.112,
      bottomDomeR: 0.108,
      armAxisOffset: 0.018,
      foldAmp: 0.002,
      seed: 2.5,
    }),
  );
  const upperSleeveGeoR = trackGeo(
    createSphericalSleeveGeometry({
      side: -1,
      length: 0.42,
      shoulderR: 0.118,
      midRx: 0.114,
      midRz: 0.118,
      endRx: 0.108,
      endRz: 0.112,
      bottomDomeR: 0.108,
      armAxisOffset: 0.018,
      foldAmp: 0.002,
      seed: 2.5,
    }),
  );
  const forearmSleeveGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.32, rx: 0.092, rz: 0.096 },
        { y: -0.15, rx: 0.104, rz: 0.108 },
        { y: 0.0, rx: 0.108, rz: 0.11 },
        { y: 0.042, rx: 0.098, rz: 0.1 },
        { y: 0.075, rx: 0.072, rz: 0.074 },
        { y: 0.098, rx: 0.028, rz: 0.03 },
      ],
      28,
      { creaseAmp: 0.0032, cuffFold: true, cuffHeight: 0.024, cuffFlare: 0.0035, seed: 2.8 },
    ),
  );
  const cuffGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.014, rx: 0.096, rz: 0.1 },
        { y: 0.014, rx: 0.095, rz: 0.099 },
      ],
      24,
      { creaseAmp: 0.002, cuffFold: false },
    ),
  );
  const cuffGoldGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.005, rx: 0.097, rz: 0.101 },
        { y: 0.005, rx: 0.097, rz: 0.101 },
      ],
      24,
    ),
  );
  const wristGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.425, rx: 0.034, rz: 0.048 },
        { y: -0.395, rx: 0.0402, rz: 0.0588 },
        { y: -0.35, rx: 0.045, rz: 0.059 },
        { y: -0.285, rx: 0.058, rz: 0.066 },
      ],
      24,
    ),
  );

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.372, 0.64, -0.008);
    spineGroup.add(shoulderGroup);

    const uSleeve = new THREE.Mesh(side === 1 ? upperSleeveGeoL : upperSleeveGeoR, matShirt);
    uSleeve.castShadow = true;
    shoulderGroup.add(uSleeve);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.018, -0.42, 0);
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

    const wrist = new THREE.Mesh(wristGeo, matSkin);
    wrist.castShadow = true;
    elbowGroup.add(wrist);

    if (side === 1) {
      const watchGroup = new THREE.Group();
      watchGroup.name = 'BudiWatch';
      watchGroup.userData.optionalAsset = 'watch';
      elbowGroup.add(watchGroup);
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.052, 0.0075, 10, 26)), matWatch);
      strap.rotation.x = Math.PI / 2;
      strap.scale.set(0.92, 1.24, 1.15);
      strap.position.y = -0.355;
      watchGroup.add(strap);
      const wCase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 18)), matWatch);
      wCase.rotation.z = Math.PI / 2;
      wCase.position.set(0.05, -0.355, 0);
      watchGroup.add(wCase);
    }

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.395, scale: 1.2, trackGeo, matSkin, matSkinDark });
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

