import * as THREE from 'three';
import {
  buildSculptedFace,
  buildSculptedHand,
  buildSmoothEars,
  buildSmoothGlasses,
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createDrapedTrouserGeometry,
  createSphericalSleeveGeometry,
  createHairCapGeometry,
  createSculptedHeadGeometry,
  createTailoredCollarGeometry,
  createTorsoLoftGeometry,
  evalTorsoLoftPoint,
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
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getDetailedIrisTexture('#493022', '#160d08', '#8c5d3a'),
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f949a, roughness: 0.72 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x281c16, roughness: 0.58 }));
  const matLip = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa2665b,
      map: getNeutralMicroMap('skin', 2, 2),
      roughness: 0.54,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xcf9287),
      sheenRoughness: 0.68,
    }),
  );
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

  const updateSarung = createSarungStrideUpdater([batikOuterGeo, batikInnerGeo, batikHemCordGeo], 0.14, -1.26, 0.06, 0.155, 1);

  // Kebaya kutubaru torso + flared peplum mounted TOGETHER on torsoGroup so hunched spine never breaks waist!
  const TORSO: readonly TorsoLevel[] = [
    [-0.04, 0.332, 0.19, 2.15, 0.004],
    [0.04, 0.33, 0.188, 2.15, 0.004],
    [0.18, 0.312, 0.184, 2.1, 0.012],
    [0.4, 0.348, 0.204, 2.04, 0.002],
    [0.58, 0.354, 0.208, 2.0, -0.018], // gentle rounded upper back
    [0.7, 0.308, 0.184, 1.98, -0.016],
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
        armholeInset: 0.0,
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
          { y: -0.015, rx: 0.392, rz: 0.25 },
          { y: 0.015, rx: 0.388, rz: 0.246 },
        ],
        36,
        { creaseAmp: 0.0045, cuffFold: false, seed: 1.9 },
      ),
    ),
    matLace,
  );
  peplumLace.position.set(0, -0.108, 0.028);
  torsoGroup.add(peplumLace);

  // Kutubaru cream lace bef + 3 gold brooches seated cleanly on chest contour
  const bef = new THREE.Mesh(
    trackGeo(createConformalTorsoPanelGeometry(TORSO, 0.092, 0.31, 0.4, true, 0.005, 12, 14)),
    matLace,
  );
  bef.position.set(0, 0.4, 0);
  torsoGroup.add(bef);
  for (let i = 0; i < 3; i++) {
    const by = 0.26 + i * 0.15;
    const bz = evalTorsoLoftPoint(TORSO, by, Math.PI / 2, 0.009)[2];
    const brooch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 12, 10)), matBrass);
    brooch.scale.set(1.0, 1.0, 0.45);
    brooch.position.set(0, by, bz);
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
    mouthFit: { surfaceZ: 0.4872, mouthY: 0.23, curveK: 1.99, chinSlope: -0.439, fullness: 0.98 },
  });
  buildSmoothGlasses({ faceGroup: face.faceGroup, trackGeo, matFrame: matGlasses, matBridge: matBrass });

  // 3/4 kebaya sleeves (centered spherical shoulder & elbow dome + contoured wrist) & gold bangle
  const sleeveGeoL = trackGeo(
    createSphericalSleeveGeometry({
      side: 1,
      length: 0.38,
      shoulderR: 0.106,
      midRx: 0.102,
      midRz: 0.106,
      endRx: 0.096,
      endRz: 0.1,
      bottomDomeR: 0.096,
      armAxisOffset: 0.016,
      foldAmp: 0.0018,
      seed: 2.3,
    }),
  );
  const sleeveGeoR = trackGeo(
    createSphericalSleeveGeometry({
      side: -1,
      length: 0.38,
      shoulderR: 0.106,
      midRx: 0.102,
      midRz: 0.106,
      endRx: 0.096,
      endRz: 0.1,
      bottomDomeR: 0.096,
      armAxisOffset: 0.016,
      foldAmp: 0.0018,
      seed: 2.3,
    }),
  );
  const forearmSleeveGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.22, rx: 0.088, rz: 0.092 },
        { y: -0.1, rx: 0.094, rz: 0.098 },
        { y: 0.0, rx: 0.096, rz: 0.098 },
        { y: 0.036, rx: 0.088, rz: 0.09 },
        { y: 0.068, rx: 0.066, rz: 0.068 },
        { y: 0.088, rx: 0.024, rz: 0.026 },
      ],
      24,
      { creaseAmp: 0.0032, cuffFold: true, cuffHeight: 0.022, cuffFlare: 0.0035, seed: 2.9 },
    ),
  );
  const forearmSkinGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.39, rx: 0.029, rz: 0.042 },
        { y: -0.36, rx: 0.0342, rz: 0.05 },
        { y: -0.29, rx: 0.046, rz: 0.056 },
        { y: -0.19, rx: 0.062, rz: 0.066 },
      ],
      24,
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
    shoulderGroup.position.set(side * 0.326, 0.6, 0.002);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(side === 1 ? sleeveGeoL : sleeveGeoR, matKebaya);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    shoulderGroup.add(sleeve);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.016, -0.38, 0);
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
      const bangle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.047, 0.0075, 10, 26)), matBrass);
      bangle.rotation.x = Math.PI / 2;
      bangle.scale.set(0.92, 1.0, 1.15);
      bangle.position.y = -0.31;
      elbowGroup.add(bangle);
    }

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.36, scale: 1.02, trackGeo, matSkin, matSkinDark });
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

