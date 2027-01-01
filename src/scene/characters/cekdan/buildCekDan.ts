import * as THREE from 'three';
import {
  buildSculptedFace,
  buildSculptedHand,
  buildSmoothEars,
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createDrapedTrouserGeometry,
  createSculptedHeadGeometry,
  createSphericalSleeveGeometry,
  createTailoredCollarGeometry,
  createTorsoBandGeometry,
  createTorsoLoftGeometry,
  createTrouserHipBlockGeometry,
  makeHeadEvaluator,
  type SmoothCharOptions,
  type TorsoLevel,
} from '../shared/smoothHelpers';
import {
  createMohawkTuftGeometry,
  createSoftFabricMat,
  createSkinMat,
  createHairMat,
  buildSmoothSneaker,
  getDetailedIrisTexture,
  getNeutralMicroMap,
} from '../shared/castSharedHelpers';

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
      map: getNeutralMicroMap('hair', 3, 2),
      normalMap: opts.surfaceMaps.hair.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: opts.surfaceMaps.hair.roughnessMap,
      roughness: 0.78,
      metalness: 0.0,
      sheen: 0.28,
      sheenColor: new THREE.Color(0x484a50),
      sheenRoughness: 0.82,
      clearcoat: 0.02,
      clearcoatRoughness: 0.78,
      flatShading: false,
      envMapIntensity: 0.4,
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
  const matIris = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getDetailedIrisTexture('#452c1e', '#140c08', '#865838'),
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.66 }));
  const matLash = trackMat(new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.56 }));
  const matLip = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa66e5c,
      map: getNeutralMicroMap('skin', 2, 2),
      roughness: 0.54,
      metalness: 0.0,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xd19885),
      sheenRoughness: 0.68,
    }),
  );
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

  // Seamless figure-8 cargo hip block enclosing top of thighs cleanly (zero hip-crease poke-through!)
  const pelvisMesh = new THREE.Mesh(
    trackGeo(
      createTrouserHipBlockGeometry(
        [
          { y: -0.175, cx: 0.168, rx: 0.172, rz: 0.178, k: 0.01, zOff: -0.001 },
          { y: -0.115, cx: 0.165, rx: 0.176, rz: 0.184, k: 0.04, zOff: -0.004 },
          { y: -0.055, cx: 0.15, rx: 0.188, rz: 0.198, k: 0.14, zOff: -0.006 },
          { y: 0.025, cx: 0.082, rx: 0.274, rz: 0.204, k: 0.28, zOff: -0.002 },
          { y: 0.085, cx: 0.022, rx: 0.328, rz: 0.196, k: 0.3, zOff: 0.002 },
          { y: 0.145, cx: 0.0, rx: 0.312, rz: 0.184, k: 0.0, zOff: 0.004 },
        ],
        64,
      ),
    ),
    matCargo,
  );
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hipsGroup.add(pelvisMesh);

  const waistBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.322, 0.014, 10, 32)), matCargoDark);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.scale.set(1.0, 0.61, 1.45);
  waistBand.position.set(0, 0.094, 0.002);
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
    [-0.06, 0.352, 0.198, 2.24, 0.002],
    [0.01, 0.368, 0.208, 2.24, 0.004],
    [0.16, 0.348, 0.196, 2.22, 0.011],
    [0.4, 0.386, 0.214, 2.16, 0.004],
    [0.58, 0.434, 0.236, 2.08, -0.004],
    [0.66, 0.415, 0.224, 2.04, -0.008],
    [0.74, 0.348, 0.198, 2.0, -0.01],
    [0.8, 0.246, 0.17, 1.96, -0.01],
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
        foldAmp: 0.0038,
        collarDip: 0.016,
        armholeInset: 0.0,
        hemFlare: 0.0025,
      }),
    ),
    matJerseyRed,
  );
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Sporty black shoulder yoke + white trim band + conformal front/back jersey prints
  const jerseyOpts = { kind: 'tee' as const, foldAmp: 0.0038, armholeInset: 0.0 };
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.67, 0.83, 0.0046, 36, jerseyOpts)), matJerseyBlack));
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, 0.635, 0.67, 0.005, 36, jerseyOpts)), matJerseyWhite));
  torsoGroup.add(new THREE.Mesh(trackGeo(createTorsoBandGeometry(TORSO, -0.01, 0.055, 0.0046, 36, jerseyOpts)), matJerseyBlack));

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
    mouthFit: { surfaceZ: 0.4922, mouthY: 0.23, curveK: 1.87, chinSlope: -0.409 },
  });

  // Short football jersey sleeves (centered true spherical socket + unified arm axis) + bare arms + wristwatch
  const sleeveGeoL = trackGeo(
    createSphericalSleeveGeometry({
      side: 1,
      length: 0.32,
      shoulderR: 0.118,
      midRx: 0.11,
      midRz: 0.114,
      endRx: 0.104,
      endRz: 0.108,
      armAxisOffset: 0.02,
      cuffFold: true,
      foldAmp: 0.002,
      seed: 1.4,
    }),
  );
  const sleeveGeoR = trackGeo(
    createSphericalSleeveGeometry({
      side: -1,
      length: 0.32,
      shoulderR: 0.118,
      midRx: 0.11,
      midRz: 0.114,
      endRx: 0.104,
      endRz: 0.108,
      armAxisOffset: 0.02,
      cuffFold: true,
      foldAmp: 0.002,
      seed: 1.4,
    }),
  );
  const sleeveBandGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.015, rx: 0.107, rz: 0.111 },
        { y: 0.015, rx: 0.108, rz: 0.112 },
      ],
      28,
    ),
  );
  const upperArmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.318, rx: 0.019, rz: 0.021 },
        { y: -0.304, rx: 0.05, rz: 0.052 },
        { y: -0.28, rx: 0.072, rz: 0.074 },
        { y: -0.25, rx: 0.078, rz: 0.08 },
        { y: -0.17, rx: 0.082, rz: 0.085 },
        { y: -0.06, rx: 0.084, rz: 0.088, zOff: 0.002 },
        { y: 0.05, rx: 0.08, rz: 0.084 },
        { y: 0.13, rx: 0.068, rz: 0.072 },
      ],
      28,
    ),
  );
  const forearmGeo = trackGeo(
    createContouredLimbGeometry(
      [
        { y: -0.44, rx: 0.035, rz: 0.049 },
        { y: -0.4, rx: 0.041, rz: 0.06 },
        { y: -0.345, rx: 0.046, rz: 0.06 },
        { y: -0.22, rx: 0.069, rz: 0.075, zOff: 0.002 },
        { y: -0.06, rx: 0.078, rz: 0.081 },
        { y: 0.0, rx: 0.078, rz: 0.08 },
        { y: 0.03, rx: 0.072, rz: 0.074 },
        { y: 0.054, rx: 0.05, rz: 0.052 },
        { y: 0.068, rx: 0.019, rz: 0.021 },
      ],
      28,
    ),
  );

  const buildArm = (side: 1 | -1) => {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.382, 0.65, -0.008);
    spineGroup.add(shoulderGroup);

    const sleeve = new THREE.Mesh(side === 1 ? sleeveGeoL : sleeveGeoR, matJerseyBlack);
    sleeve.castShadow = true;
    shoulderGroup.add(sleeve);

    const redBand = new THREE.Mesh(sleeveBandGeo, matJerseyRed);
    redBand.position.set(side * 0.019, -0.258, 0);
    shoulderGroup.add(redBand);

    const whiteBand = new THREE.Mesh(sleeveBandGeo, matJerseyWhite);
    whiteBand.position.set(side * 0.02, -0.3, 0);
    shoulderGroup.add(whiteBand);

    const upperArm = new THREE.Mesh(upperArmGeo, matSkin);
    upperArm.position.set(side * 0.02, -0.25, 0);
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.set(side * 0.02, -0.5, 0);
    shoulderGroup.add(elbowGroup);

    const forearm = new THREE.Mesh(forearmGeo, matSkin);
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    if (side === 1) {
      const watchGroup = new THREE.Group();
      watchGroup.name = 'CekDanWatch';
      watchGroup.userData.optionalAsset = 'watch';
      elbowGroup.add(watchGroup);
      const strap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.053, 0.0085, 10, 28)), matWatchWhite);
      strap.rotation.x = Math.PI / 2;
      strap.scale.set(0.93, 1.28, 1.15);
      strap.position.y = -0.345;
      watchGroup.add(strap);
      const wCase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.015, 20)), matWatchWhite);
      wCase.rotation.z = Math.PI / 2;
      wCase.position.set(0.053, -0.345, 0);
      watchGroup.add(wCase);
      const wDial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.017, 18)), matWatchDial);
      wDial.rotation.z = Math.PI / 2;
      wDial.position.set(0.055, -0.345, 0);
      watchGroup.add(wDial);
    }

    const hand = buildSculptedHand({ parent: elbowGroup, side, posY: -0.4, scale: 1.22, trackGeo, matSkin, matSkinDark });
    return { shoulderGroup, elbowGroup, hand, shoulderY: 0.65 };
  };

  // Fuller Bayu-scale black cargo pants (draped thighs & calves, smooth knee articulation, cargo pockets & folded cuffs)
  const thighGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.87, rx: 0.145, rz: 0.15, zOff: 0.004 },
        { y: -0.82, rx: 0.165, rz: 0.171, zOff: 0.006 },
        { y: -0.62, rx: 0.174, rz: 0.18, zOff: 0.008 },
        { y: -0.36, rx: 0.18, rz: 0.188, zOff: 0.006 },
        { y: -0.12, rx: 0.178, rz: 0.185, zOff: 0.0 },
        { y: -0.02, rx: 0.174, rz: 0.18, zOff: -0.002 },
        { y: 0.06, rx: 0.152, rz: 0.158, zOff: -0.002 },
      ],
      28,
      { creaseAmp: 0.0036, cuffFold: false, seed: 2.3 },
    ),
  );
  const kneeCapGeo = trackGeo(new THREE.SphereGeometry(0.158, 22, 16));
  kneeCapGeo.scale(1.0, 0.96, 1.02);

  const calfGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.775, rx: 0.126, rz: 0.132, zOff: -0.003 },
        { y: -0.68, rx: 0.138, rz: 0.144, zOff: -0.004 },
        { y: -0.46, rx: 0.154, rz: 0.162, zOff: -0.008 },
        { y: -0.24, rx: 0.158, rz: 0.168, zOff: -0.014 },
        { y: -0.06, rx: 0.156, rz: 0.162, zOff: -0.002 },
        { y: 0.0, rx: 0.154, rz: 0.158, zOff: 0.004 },
        { y: 0.055, rx: 0.134, rz: 0.138, zOff: 0.006 },
      ],
      28,
      { creaseAmp: 0.0034, cuffFold: false, seed: 3.5 },
    ),
  );
  const cuffGeo = trackGeo(
    createDrapedTrouserGeometry(
      [
        { y: -0.022, rx: 0.134, rz: 0.14 },
        { y: 0.022, rx: 0.133, rz: 0.139 },
      ],
      24,
      { creaseAmp: 0.002, cuffFold: true, cuffHeight: 0.02, cuffFlare: 0.0035 },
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
    pkt.position.set(side * 0.17, -0.39, 0.01);
    pkt.castShadow = true;
    hipJoint.add(pkt);

    const pktFlap = new THREE.Mesh(pktFlapGeo, matCargo);
    pktFlap.position.set(side * 0.174, -0.302, 0.01);
    pktFlap.castShadow = true;
    hipJoint.add(pktFlap);

    const kneeBall = new THREE.Mesh(kneeCapGeo, matCargo);
    kneeBall.position.set(0, -0.82, 0.006);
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
    cuff.position.set(0, -0.68, -0.003);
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

