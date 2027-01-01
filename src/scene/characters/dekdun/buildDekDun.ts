import * as THREE from 'three';
import {
  buildSculptedFace,
  buildSculptedHand,
  buildSmoothEars,
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createDrapedTrouserGeometry,
  createSculptedHeadGeometry,
  createSneakerSoleShape,
  createSphericalSleeveGeometry,
  createTailoredCollarGeometry,
  createTorsoBandGeometry,
  createTorsoLoftGeometry,
  createTrouserHipBlockGeometry,
  makeHeadEvaluator,
  type SecondarySpringState,
  type SmoothCharOptions,
  type TorsoLevel,
} from '../shared/smoothHelpers';
import {
  createMohawkTuftGeometry,
  createSoftFabricMat,
  createSkinMat,
  createHairMat,
  getDetailedIrisTexture,
  getNeutralMicroMap,
} from '../shared/castSharedHelpers';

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

export function buildSmoothDekDunRigParts(opts: SmoothCharOptions) {
  const { root, trackGeo, trackMat, sharedFaceMats } = opts;

  const skinMicroMap = getNeutralMicroMap('skin', 2, 2);
  const cottonMicroMap = getNeutralMicroMap('cotton', 3, 3);
  const denimMicroMap = getNeutralMicroMap('denim', 3, 3);
  const hairMicroMap = getNeutralMicroMap('hair', 3, 2);

  const { matSkin, matSkinDark, matBlush } = createSkinMat(opts, 0xe8b896, 0xce906b, 0xf0857c);

  const matHairVertex = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: hairMicroMap,
      normalMap: opts.surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: opts.surfaceMaps.hair.roughnessMap,
      roughness: 0.78,
      metalness: 0.02,
      sheen: 0.28,
      sheenColor: new THREE.Color(0x697c68),
      sheenRoughness: 0.62,
      clearcoat: 0.02,
      clearcoatRoughness: 0.68,
      flatShading: false,
      envMapIntensity: 0.46,
    }),
  );
  const matHair = createHairMat(opts, 0x1b2027, 0.48);
  matHair.map = hairMicroMap;
  matHair.roughnessMap = opts.surfaceMaps.hair.roughnessMap;
  matHair.normalScale.set(0.28, 0.28);
  matHair.sheen = 0.24;
  matHair.sheenRoughness = 0.66;
  matHair.clearcoat = 0.02;
  matHair.needsUpdate = true;

  const matShirt = createSoftFabricMat(opts, 0x3da358, 'fabric', {
    map: cottonMicroMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.22,
  });
  const matShirtDark = createSoftFabricMat(opts, 0x1e5c30, 'fabric', {
    map: cottonMicroMap,
    normalScale: new THREE.Vector2(0.2, 0.2),
    roughness: 0.9,
    metalness: 0.0,
  });
  const matShirtStripe = createSoftFabricMat(opts, 0xe2f5d3, 'fabric', {
    map: cottonMicroMap,
    normalScale: new THREE.Vector2(0.2, 0.2),
    roughnessMap: opts.surfaceMaps.fabric.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
  });
  const matShorts = createSoftFabricMat(opts, 0x3b4d63, 'denim', {
    map: denimMicroMap,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughness: 0.92,
    metalness: 0.01,
    sheen: 0.2,
  });
  const matShortsDark = createSoftFabricMat(opts, 0x222e3d, 'denim', {
    map: denimMicroMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 0.9,
    metalness: 0.01,
  });
  const matShortsInner = createSoftFabricMat(opts, 0x141a23, 'fabric', { roughness: 0.96, sheen: 0 });
  const matSandalGreen = createSoftFabricMat(opts, 0x309e50, 'rubber', {
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.72,
    metalness: 0.0,
  });
  const matSandalSole = createSoftFabricMat(opts, 0x185228, 'rubber', {
    normalScale: new THREE.Vector2(0.2, 0.2),
    roughness: 0.76,
    metalness: 0.0,
  });
  const matSandalStrap = createSoftFabricMat(opts, 0x6ae088, 'rubber', {
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughness: 0.68,
    metalness: 0.0,
  });
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getDetailedIrisTexture('#54341e', '#170f09', '#9b6434'),
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.72 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.62 }));
  const matLip = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc27b6e,
      map: skinMicroMap,
      roughness: 0.52,
      metalness: 0.0,
      sheen: 0.18,
      sheenColor: new THREE.Color(0xeba89d),
    }),
  );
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

  // Smooth figure-8 denim shorts pelvis enclosing hip joints cleanly (no thigh poke-through)
  const pelvisGeo = trackGeo(
    createTrouserHipBlockGeometry(
      [
        { y: -0.125, cx: 0.138, rx: 0.126, rz: 0.132, k: 0.01, zOff: -0.001 },
        { y: -0.075, cx: 0.136, rx: 0.132, rz: 0.138, k: 0.035, zOff: -0.003 },
        { y: -0.025, cx: 0.122, rx: 0.146, rz: 0.152, k: 0.12, zOff: -0.004 },
        { y: 0.03, cx: 0.062, rx: 0.22, rz: 0.162, k: 0.24, zOff: -0.001 },
        { y: 0.082, cx: 0.014, rx: 0.26, rz: 0.16, k: 0.25, zOff: 0.002 },
        { y: 0.125, cx: 0.0, rx: 0.246, rz: 0.148, k: 0.0, zOff: 0.004 },
      ],
      64,
    ),
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, matShorts);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  // Denim waistband positioned cleanly beneath t-shirt hem
  const waistBandGeo = trackGeo(new THREE.TorusGeometry(0.264, 0.0125, 10, 32));
  waistBandGeo.rotateX(Math.PI / 2);
  waistBandGeo.scale(1.0, 1.4, 0.61);
  const waistBand = new THREE.Mesh(waistBandGeo, matShortsDark);
  waistBand.position.set(0, 0.082, 0.002);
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
    [-0.045, 0.228, 0.136, 2.15, 0.002],
    [0.015, 0.268, 0.158, 2.15, 0.004],
    [0.14, 0.268, 0.16, 2.12, 0.008],
    [0.32, 0.292, 0.174, 2.08, 0.005],
    [0.48, 0.312, 0.184, 2.04, 0.0],
    [0.55, 0.302, 0.176, 2.0, -0.006],
    [0.615, 0.246, 0.158, 1.98, -0.008],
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
        foldAmp: 0.0036,
        collarDip: 0.014,
        armholeInset: 0.0,
      }),
    ),
    matShirt,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Conformal pale lime chest stripe & dark underline band
  const teeOpts = { kind: 'tee' as const, foldAmp: 0.0036, armholeInset: 0.0 };
  const chestBand = new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.37, 0.46, 0.0048, 36, teeOpts)), matShirtStripe);
  torsoGroup.add(chestBand);
  const subBand = new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.33, 0.365, 0.0052, 36, teeOpts)), matShirtDark);
  torsoGroup.add(subBand);

  const hemRingGeo = trackGeo(createTorsoBandGeometry(TORSO, 0.012, 0.042, 0.0048, 36, teeOpts));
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
    mouthFit: { surfaceZ: 0.4809, mouthY: 0.23, curveK: 1.54, chinSlope: -0.689, fullness: 0.96, smileArc: 1.08 },
  });

  // Arms: spherical-socket green sleeves + unified arm axis + ball-joint bare youth elbows
  const sleeveGeoL = trackGeo(
    createSphericalSleeveGeometry({
      side: 1,
      length: 0.215,
      shoulderR: 0.094,
      midRx: 0.088,
      midRz: 0.092,
      endRx: 0.084,
      endRz: 0.088,
      armAxisOffset: 0.014,
      cuffFold: true,
      foldAmp: 0.0018,
      seed: 1.7,
    }),
  );
  const sleeveGeoR = trackGeo(
    createSphericalSleeveGeometry({
      side: -1,
      length: 0.215,
      shoulderR: 0.094,
      midRx: 0.088,
      midRz: 0.092,
      endRx: 0.084,
      endRz: 0.088,
      armAxisOffset: 0.014,
      cuffFold: true,
      foldAmp: 0.0018,
      seed: 1.7,
    }),
  );
  const sleeveHemGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.015, rx: 0.086, rz: 0.09 },
        { y: 0.008, rx: 0.087, rz: 0.091 },
      ],
      24,
      { creaseAmp: 0.0018, cuffFold: false },
    ),
  );
  const upperArmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.26, rx: 0.016, rz: 0.018 },
        { y: -0.246, rx: 0.04, rz: 0.042 },
        { y: -0.228, rx: 0.056, rz: 0.058 },
        { y: -0.205, rx: 0.06, rz: 0.062 },
        { y: -0.1, rx: 0.064, rz: 0.068 },
        { y: 0.02, rx: 0.066, rz: 0.07 },
        { y: 0.11, rx: 0.058, rz: 0.062 },
      ],
      26,
    ),
  );
  const forearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.375, rx: 0.026, rz: 0.038 },
        { y: -0.34, rx: 0.032, rz: 0.047 },
        { y: -0.285, rx: 0.039, rz: 0.049 },
        { y: -0.15, rx: 0.056, rz: 0.06, zOff: 0.002 },
        { y: -0.04, rx: 0.06, rz: 0.062 },
        { y: 0.0, rx: 0.06, rz: 0.062 },
        { y: 0.024, rx: 0.055, rz: 0.057 },
        { y: 0.043, rx: 0.039, rz: 0.041 },
        { y: 0.054, rx: 0.016, rz: 0.018 },
      ],
      26,
    ),
  );

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.29, 0.54, -0.006);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(side === 1 ? sleeveGeoL : sleeveGeoR, matShirt);
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const sHem = new THREE.Mesh(sleeveHemGeo, matShirtDark);
    sHem.position.set(side * 0.014, -0.212, 0);
    shoulderGroup.add(sHem);

    const upperArm = new THREE.Mesh(upperArmGeo, matSkin);
    upperArm.position.set(side * 0.016, -0.205, 0);
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.016, -0.41, 0);
    shoulderGroup.add(elbowGroup);

    const forearm = new THREE.Mesh(forearmGeo, matSkin);
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.34, scale: 0.96, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.54 };
  };

  // Legs: contoured denim shorts + folded cuff + inner leg opening + bare calves + BACKWARDS GREEN FLIP-FLOPS!
  const thighShortGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.35, rx: 0.118, rz: 0.123 },
        { y: -0.2, rx: 0.122, rz: 0.128 },
        { y: -0.06, rx: 0.125, rz: 0.13 },
        { y: 0.02, rx: 0.124, rz: 0.13 },
        { y: 0.065, rx: 0.106, rz: 0.112 },
      ],
      24,
      { creaseAmp: 0.0036, cuffFold: true, cuffHeight: 0.024, cuffFlare: 0.004, seed: 1.5 },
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

