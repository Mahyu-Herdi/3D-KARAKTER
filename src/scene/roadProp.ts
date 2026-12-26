import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildVillageCluster } from './villageCluster';

export interface RoadRig {
  root: THREE.Group;
  lampMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshBasicMaterial;
  lampLights: THREE.PointLight[];
  roadTopY: number;
  update: (dt: number, elapsedTime: number, lampOn: boolean) => void;
  dispose: () => void;
}

const ROAD_HALF = 7.0; // 14.0m total asphalt width (7m per lane — two 4.42m Mobil pass easily!)
const CURB_WIDTH = 0.85;
const SHOULDER_WIDTH = 2.6;
const ROAD_TOP_Y = 0.06;
const CURB_TOP_Y = 0.24;
const SHOULDER_TOP_Y = 0.14;
const POLE_COUNT = 16;

function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#333942';
  ctx.fillRect(0, 0, w, h);

  let seed = 48271;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const sz = rand() < 0.7 ? 2 : 4;
    const v = Math.floor(42 + rand() * 34);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    ctx.fillRect(x, y, sz, sz);
  }

  ctx.fillStyle = 'rgba(20, 24, 30, 0.26)';
  ctx.fillRect(w * 0.16, 0, w * 0.18, h);
  ctx.fillRect(w * 0.66, 0, w * 0.18, h);

  ctx.fillStyle = '#e8eaed';
  ctx.fillRect(14, 0, 12, h);
  ctx.fillRect(w - 26, 0, 12, h);

  ctx.fillStyle = '#e8b339';
  ctx.fillRect(w / 2 - 7, 32, 14, 192);
  ctx.fillRect(w / 2 - 7, 288, 14, 192);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.anisotropy = maxAniso;
  return tex;
}

function createCurbTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d4d8dd';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#2d333b';
  ctx.fillRect(0, 128, 128, 128);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(0, 125, 128, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 64);
  tex.anisotropy = maxAniso;
  return tex;
}

function createHazardBandTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e6b332';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#1b2028';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 48, 128);
    ctx.lineTo(i - 64, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildExtrudedRibbon(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  w0: number,
  w1: number,
  yBot: number,
  yTop: number,
  uvRepeatLen: number,
  includeWalls: boolean,
  skipSegment?: (pt: THREE.Vector3) => boolean,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const midPt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const totalLen = curve.getLength();

  const pushQuad = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    d: THREE.Vector3,
    ua: number,
    va: number,
    ub: number,
    vb: number,
  ) => {
    const base = positions.length / 3;
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
    uvs.push(ua, va, ub, va, ua, vb, ub, vb);
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  };

  for (let i = 0; i < segments; i++) {
    const uA = i / segments;
    const uB = (i + 1) / segments;
    if (skipSegment) {
      curve.getPointAt((uA + uB) * 0.5, midPt);
      if (skipSegment(midPt)) continue;
    }

    const vA = (uA * totalLen) / uvRepeatLen;
    const vB = (uB * totalLen) / uvRepeatLen;

    curve.getPointAt(uA % 1, pt);
    curve.getTangentAt(uA % 1, tan).normalize();
    side.crossVectors(tan, up).normalize();
    const pA0Top = pt.clone().addScaledVector(side, w0).setY(yTop);
    const pA1Top = pt.clone().addScaledVector(side, w1).setY(yTop);
    const pA0Bot = pA0Top.clone().setY(yBot);
    const pA1Bot = pA1Top.clone().setY(yBot);

    curve.getPointAt(uB % 1, pt);
    curve.getTangentAt(uB % 1, tan).normalize();
    side.crossVectors(tan, up).normalize();
    const pB0Top = pt.clone().addScaledVector(side, w0).setY(yTop);
    const pB1Top = pt.clone().addScaledVector(side, w1).setY(yTop);
    const pB0Bot = pB0Top.clone().setY(yBot);
    const pB1Bot = pB1Top.clone().setY(yBot);

    pushQuad(pA0Top, pA1Top, pB0Top, pB1Top, 0, vA, 1, vB);

    if (includeWalls) {
      pushQuad(pA0Bot, pA0Top, pB0Bot, pB0Top, 0, vA, 0.35, vB);
      pushQuad(pA1Top, pA1Bot, pB1Top, pB1Bot, 0, vA, 0.35, vB);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildRoadProp(
  scene: THREE.Scene,
  maxAniso: number,
  _initialShadowOpacity: number,
): RoadRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    r = 0,
    castShadow = true,
  ) => {
    const geo = trackGeo(
      r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d),
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addCyl = (
    parent: THREE.Object3D,
    rt: number,
    rb: number,
    h: number,
    seg: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    castShadow = true,
  ) => {
    const geo = trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // --- Wide Continuous Loop (14m Asphalt!) ---
  // Front straight at z = 0 preserves Bayu, Risma, Zezen, Scoopy & Mobil in Semua!
  // Middle village corridor runs dead-flat along z = -50.0.
  const controlPoints = [
    new THREE.Vector3(-34.0, 0, 9.0),
    new THREE.Vector3(-14.0, 0, 0.0),
    new THREE.Vector3(14.0, 0, 0.0),
    new THREE.Vector3(34.0, 0, 9.0),
    new THREE.Vector3(74.0, 0, -6.0),
    new THREE.Vector3(76.0, 0, -40.0),
    new THREE.Vector3(46.0, 0, -50.0),
    new THREE.Vector3(16.0, 0, -50.0),
    new THREE.Vector3(-16.0, 0, -50.0),
    new THREE.Vector3(-46.0, 0, -50.0),
    new THREE.Vector3(-70.0, 0, -40.0),
    new THREE.Vector3(-68.0, 0, -6.0),
  ];
  const curve = new THREE.CatmullRomCurve3(controlPoints, true, 'catmullrom', 0.45);

  const root = new THREE.Group();
  root.name = 'JalanDanTiangListrik';
  scene.add(root);

  // Locate exact road curve centers & tangents for both river bridges so they align flush!
  const findClosestOnRoad = (targetX: number, targetZ: number, zFilter: (z: number) => boolean) => {
    let bestU = 0;
    let bestD = Infinity;
    for (let i = 0; i < 800; i++) {
      const u = i / 800;
      const p = curve.getPointAt(u);
      if (!zFilter(p.z)) continue;
      const d = Math.hypot(p.x - targetX, p.z - targetZ);
      if (d < bestD) {
        bestD = d;
        bestU = u;
      }
    }
    const center = curve.getPointAt(bestU);
    const tangent = curve.getTangentAt(bestU).normalize();
    const angle = Math.atan2(-tangent.z, tangent.x);
    return { u: bestU, center, angle };
  };

  const villageBridge = findClosestOnRoad(35.2, -50.0, (z) => z < -42);
  const frontBridge = findClosestOnRoad(35.0, 9.0, (z) => z > 2);

  // --- Branching Forest Road ("Jalan Hutan -> Kampung Seberang", 10.0m Asphalt) ---
  // Starts inside main loop asphalt at east straight (u=0.36 -> 78.96, -24.05), winding through East Forest to Kampung Seberang turning plaza!
  const FOREST_HALF = 5.0; // 10.0m wide -> two 4.42m Mobil pass safely
  const FOREST_CURB = 0.65;
  const FOREST_SHOULDER = 1.8;
  const forestControlPoints = [
    new THREE.Vector3(82.5, 0, -24.05),
    new THREE.Vector3(89.0, 0, -24.0),
    new THREE.Vector3(106.0, 0, -17.0),
    new THREE.Vector3(126.0, 0, -29.0),
    new THREE.Vector3(146.0, 0, -22.0),
    new THREE.Vector3(166.0, 0, -20.0),
    new THREE.Vector3(212.0, 0, -20.0),
  ];
  const forestCurve = new THREE.CatmullRomCurve3(forestControlPoints, false, 'catmullrom', 0.45);
  const forestRoadPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 90; i++) {
    forestRoadPoints.push(forestCurve.getPointAt(i / 90));
  }

  // --- Build Scaled Rural Indonesian Village Cluster + River + Sawah + Kampung Seberang ---
  const village = buildVillageCluster(root, {
    maxAniso,
    roadTopY: ROAD_TOP_Y,
    roadCurve: curve,
    roadHalf: ROAD_HALF,
    villageBridgeCenter: villageBridge.center,
    villageBridgeAngle: villageBridge.angle,
    frontBridgeCenter: frontBridge.center,
    frontBridgeAngle: frontBridge.angle,
    forestRoadPoints,
  });

  // --- Materials ---
  const asphaltTex = trackTex(createAsphaltTexture(maxAniso));
  const totalLen = curve.getLength();
  asphaltTex.repeat.set(1, Math.max(1, Math.round(totalLen / 16.0)));
  const matAsphalt = trackMat(
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.9,
      metalness: 0.04,
    }),
  );

  const forestLen = forestCurve.getLength();
  const forestAsphaltTex = trackTex(createAsphaltTexture(maxAniso));
  forestAsphaltTex.repeat.set(1, Math.max(1, Math.round(forestLen / 16.0)));
  const matForestAsphalt = trackMat(
    new THREE.MeshStandardMaterial({
      map: forestAsphaltTex,
      roughness: 0.9,
      metalness: 0.04,
    }),
  );
  const matPlazaAsphalt = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x333942,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );

  const curbTex = trackTex(createCurbTexture(maxAniso));
  const matCurb = trackMat(
    new THREE.MeshStandardMaterial({
      map: curbTex,
      roughness: 0.85,
      metalness: 0.02,
    }),
  );
  const matGrass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x628b52, roughness: 0.95, metalness: 0.0 }),
  );
  const matConcrete = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.88, metalness: 0.08 }),
  );
  const matConcreteDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x68707a, roughness: 0.9, metalness: 0.1 }),
  );
  const matSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x424a54, roughness: 0.45, metalness: 0.72 }),
  );
  const matInsulator = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6ebef, roughness: 0.28, metalness: 0.12 }),
  );
  const matCable = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.78, metalness: 0.15 }),
  );
  const matHazard = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createHazardBandTexture(maxAniso)),
      roughness: 0.72,
    }),
  );
  const matReflectorRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    }),
  );
  const matWhite = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.72 }),
  );
  const lampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffd17a,
      emissiveIntensity: 0.55,
      roughness: 0.18,
    }),
  );
  const glowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe2a1,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // --- Curb & Shoulder Cutout Rules (Seamless aprons for all wide village paths, bridges & forest road branch!) ---
  const isVillageApron = (p: THREE.Vector3) => {
    if (p.z < -42) {
      if (Math.abs(p.x - villageBridge.center.x) < 5.0) return true;
      // 6 front house concrete walkways
      if ([-19.0, 0.0, 19.0].some((hx) => Math.abs(p.x - hx) < 2.1)) return true;
      // 4 side alleys + east riverbank trunk path landing
      if ([-28.5, -9.5, 9.5, 28.5, 43.8].some((ax) => Math.abs(p.x - ax) < 1.65)) return true;
    }
    if (p.z > 2 && Math.abs(p.x - frontBridge.center.x) < 5.0) return true;
    return false;
  };
  const isOuterApron = (p: THREE.Vector3) =>
    isVillageApron(p) ||
    (p.z > -4 && p.z < 5 && Math.abs(p.x) < 2.25) ||
    (p.z > 2 && p.z < 12 && ((p.x > -49.6 && p.x < -43.2) || (p.x > -41.5 && p.x < -38.7))) ||
    (p.x > 70.0 && p.z > -30.5 && p.z < -17.6);

  // --- Continuous Seamless Winding Road Ribbons ---
  const SEGMENTS = 360;
  const asphaltGeo = trackGeo(
    buildExtrudedRibbon(curve, SEGMENTS, -ROAD_HALF, ROAD_HALF, 0.0, ROAD_TOP_Y, totalLen, true),
  );
  const asphaltMesh = new THREE.Mesh(asphaltGeo, matAsphalt);
  asphaltMesh.receiveShadow = true;
  root.add(asphaltMesh);

  const innerCurbGeo = trackGeo(
    buildExtrudedRibbon(
      curve,
      SEGMENTS,
      -ROAD_HALF - CURB_WIDTH,
      -ROAD_HALF,
      0.0,
      CURB_TOP_Y,
      totalLen,
      true,
      isVillageApron,
    ),
  );
  const outerCurbGeo = trackGeo(
    buildExtrudedRibbon(
      curve,
      SEGMENTS,
      ROAD_HALF,
      ROAD_HALF + CURB_WIDTH,
      0.0,
      CURB_TOP_Y,
      totalLen,
      true,
      isOuterApron,
    ),
  );
  const innerCurb = new THREE.Mesh(innerCurbGeo, matCurb);
  innerCurb.receiveShadow = true;
  innerCurb.castShadow = true;
  const outerCurb = new THREE.Mesh(outerCurbGeo, matCurb);
  outerCurb.receiveShadow = true;
  outerCurb.castShadow = true;
  root.add(innerCurb, outerCurb);

  const innerShoulderGeo = trackGeo(
    buildExtrudedRibbon(
      curve,
      SEGMENTS,
      -ROAD_HALF - CURB_WIDTH - SHOULDER_WIDTH,
      -ROAD_HALF - CURB_WIDTH,
      0.0,
      SHOULDER_TOP_Y,
      14,
      true,
      isVillageApron,
    ),
  );
  const outerShoulderGeo = trackGeo(
    buildExtrudedRibbon(
      curve,
      SEGMENTS,
      ROAD_HALF + CURB_WIDTH,
      ROAD_HALF + CURB_WIDTH + SHOULDER_WIDTH,
      0.0,
      SHOULDER_TOP_Y,
      14,
      true,
      isOuterApron,
    ),
  );
  const innerShoulder = new THREE.Mesh(innerShoulderGeo, matGrass);
  innerShoulder.receiveShadow = true;
  const outerShoulder = new THREE.Mesh(outerShoulderGeo, matGrass);
  outerShoulder.receiveShadow = true;
  root.add(innerShoulder, outerShoulder);

  // --- Forest Road Asphalt, Curbs, Shoulders & Turning Plaza at Kampung Seberang ---
  const FOREST_SEG = 150;
  const skipForestNorth = (p: THREE.Vector3) =>
    p.x < 86.4 ||
    p.x > 206.5 ||
    [176.0, 198.0].some((hx) => Math.abs(p.x - hx) < 2.1) ||
    Math.abs(p.x - 187.0) < 1.65;
  const skipForestSouth = (p: THREE.Vector3) =>
    p.x < 86.4 ||
    p.x > 206.5 ||
    [176.0, 198.0].some((hx) => Math.abs(p.x - hx) < 2.1) ||
    Math.abs(p.x - 187.0) < 1.65 ||
    (p.x > 163.5 && p.x < 168.5);

  const forestAsphaltGeo = trackGeo(
    buildExtrudedRibbon(
      forestCurve,
      FOREST_SEG,
      -FOREST_HALF,
      FOREST_HALF,
      0.0,
      ROAD_TOP_Y - 0.002,
      forestLen,
      true,
    ),
  );
  const forestAsphaltMesh = new THREE.Mesh(forestAsphaltGeo, matForestAsphalt);
  forestAsphaltMesh.receiveShadow = true;
  root.add(forestAsphaltMesh);

  const forestCurbN = new THREE.Mesh(
    trackGeo(
      buildExtrudedRibbon(
        forestCurve,
        FOREST_SEG,
        -FOREST_HALF - FOREST_CURB,
        -FOREST_HALF,
        0.0,
        CURB_TOP_Y,
        forestLen,
        true,
        skipForestNorth,
      ),
    ),
    matCurb,
  );
  forestCurbN.receiveShadow = true;
  forestCurbN.castShadow = true;
  const forestCurbS = new THREE.Mesh(
    trackGeo(
      buildExtrudedRibbon(
        forestCurve,
        FOREST_SEG,
        FOREST_HALF,
        FOREST_HALF + FOREST_CURB,
        0.0,
        CURB_TOP_Y,
        forestLen,
        true,
        skipForestSouth,
      ),
    ),
    matCurb,
  );
  forestCurbS.receiveShadow = true;
  forestCurbS.castShadow = true;
  root.add(forestCurbN, forestCurbS);

  const forestShoulderN = new THREE.Mesh(
    trackGeo(
      buildExtrudedRibbon(
        forestCurve,
        FOREST_SEG,
        -FOREST_HALF - FOREST_CURB - FOREST_SHOULDER,
        -FOREST_HALF - FOREST_CURB,
        0.0,
        SHOULDER_TOP_Y,
        14,
        true,
        skipForestNorth,
      ),
    ),
    matGrass,
  );
  forestShoulderN.receiveShadow = true;
  const forestShoulderS = new THREE.Mesh(
    trackGeo(
      buildExtrudedRibbon(
        forestCurve,
        FOREST_SEG,
        FOREST_HALF + FOREST_CURB,
        FOREST_HALF + FOREST_CURB + FOREST_SHOULDER,
        0.0,
        SHOULDER_TOP_Y,
        14,
        true,
        skipForestSouth,
      ),
    ),
    matGrass,
  );
  forestShoulderS.receiveShadow = true;
  root.add(forestShoulderN, forestShoulderS);

  // Turning Plaza at end of Forest Road inside Kampung Seberang (center 213.5, -20.0)
  const plazaRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(9.2, 9.4, 0.22, 32)),
    matConcrete,
  );
  plazaRim.position.set(213.5, 0.04, -20.0);
  plazaRim.receiveShadow = true;
  const plazaAsphalt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(8.5, 8.5, ROAD_TOP_Y + 0.002, 32)),
    matPlazaAsphalt,
  );
  plazaAsphalt.position.set(213.5, (ROAD_TOP_Y + 0.002) * 0.5, -20.0);
  plazaAsphalt.receiveShadow = true;
  const plazaIsland = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.2, 2.35, 0.26, 20)),
    matCurb,
  );
  plazaIsland.position.set(213.5, 0.13, -20.0);
  plazaIsland.receiveShadow = true;
  plazaIsland.castShadow = true;
  const plazaGreen = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 0.3, 18)),
    matGrass,
  );
  plazaGreen.position.set(213.5, 0.15, -20.0);
  plazaGreen.receiveShadow = true;
  root.add(plazaRim, plazaAsphalt, plazaIsland, plazaGreen);

  // --- Zebra Crossings (Front Straight + Village Corridor N2 <-> S2) ---
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();

  const frontZebra = findClosestOnRoad(-1.0, 0.0, (z) => z > -6 && z < 6);
  curve.getPointAt(frontZebra.u, pt);
  curve.getTangentAt(frontZebra.u, tan).normalize();
  const zebraGroup = new THREE.Group();
  zebraGroup.position.set(pt.x, ROAD_TOP_Y + 0.008, pt.z);
  zebraGroup.rotation.y = Math.atan2(tan.x, tan.z);
  root.add(zebraGroup);
  for (let s = -6; s <= 6; s++) {
    addBox(zebraGroup, 0.62, 0.012, 3.2, matWhite, s * 1.0, 0, 0, 0, false);
  }

  const villageZebra = findClosestOnRoad(0.0, -50.0, (z) => z < -42);
  curve.getPointAt(villageZebra.u, pt);
  curve.getTangentAt(villageZebra.u, tan).normalize();
  const vZebra = new THREE.Group();
  vZebra.position.set(pt.x, ROAD_TOP_Y + 0.008, pt.z);
  vZebra.rotation.y = Math.atan2(tan.x, tan.z);
  root.add(vZebra);
  for (let s = -6; s <= 6; s++) {
    addBox(vZebra, 0.62, 0.012, 3.0, matWhite, s * 1.0, 0, 0, 0, false);
  }

  // --- Connected Utility & Streetlamp Poles (16 Main Loop + 6 Forest Road Poles) ---
  const findVillageU = (targetX: number) => findClosestOnRoad(targetX, -50.0, (z) => z < -42).u;
  const poleUs = [
    0.01,
    0.068,
    0.128,
    0.184,
    0.268,
    0.328,
    0.388,
    0.452,
    findVillageU(49.5),  // East of riverbank trunk & main bridge
    findVillageU(25.8),  // Clear of N3 walkway, alley & bridge
    findVillageU(6.6),   // Beside Alley 2-3 edge
    findVillageU(-6.6),  // Beside Alley 1-2 edge
    findVillageU(-25.8), // Clear of N1 walkway & alley
    findVillageU(-49.5),
    0.822,
    0.896,
  ];
  const poleOffset = ROAD_HALF + CURB_WIDTH + 1.25;
  const insulatorAnchors: THREE.Vector3[][] = [[], [], []];
  const lampLights: THREE.PointLight[] = [];
  const lampConeGeo = trackGeo(new THREE.ConeGeometry(4.2, 8.6, 16, 1, true));

  const buildStreetPole = (
    name: string,
    px: number,
    pz: number,
    lookAtX: number,
    lookAtZ: number,
    anchorOut: THREE.Vector3[][],
    addLight: boolean,
  ) => {
    const poleGroup = new THREE.Group();
    poleGroup.name = name;
    poleGroup.position.set(px, SHOULDER_TOP_Y, pz);
    poleGroup.lookAt(lookAtX, SHOULDER_TOP_Y, lookAtZ);
    root.add(poleGroup);

    addBox(poleGroup, 0.96, 0.48, 0.96, matConcreteDark, 0, 0.24, 0, 0.05);
    addCyl(poleGroup, 0.28, 0.36, 11.0, 10, matConcrete, 0, 5.6, 0);
    addCyl(poleGroup, 0.34, 0.36, 1.05, 10, matHazard, 0, 1.95, 0);

    addBox(poleGroup, 0.18, 0.24, 2.95, matSteel, 0, 10.35, 0, 0.02);
    const braceL = addBox(poleGroup, 0.09, 0.09, 1.08, matSteel, 0, 10.0, -0.62, 0.01);
    braceL.rotation.x = 0.62;
    const braceR = addBox(poleGroup, 0.09, 0.09, 1.08, matSteel, 0, 10.0, 0.62, 0.01);
    braceR.rotation.x = -0.62;

    poleGroup.updateMatrixWorld(true);
    const insZOffsets = [-1.22, 0.0, 1.22];
    insZOffsets.forEach((iz, wireIdx) => {
      addCyl(poleGroup, 0.085, 0.11, 0.32, 8, matInsulator, 0, 10.62, iz);
      addCyl(poleGroup, 0.125, 0.125, 0.07, 8, matInsulator, 0, 10.56, iz);
      const anchorWorld = new THREE.Vector3(0, 10.76, iz).applyMatrix4(poleGroup.matrixWorld);
      anchorOut[wireIdx].push(anchorWorld);
    });

    addBox(poleGroup, 0.14, 0.14, 2.25, matSteel, 0, 8.75, 1.12, 0.02);
    const strut = addBox(poleGroup, 0.085, 0.085, 1.38, matSteel, 0, 8.32, 0.66, 0.01);
    strut.rotation.x = -0.56;
    const lampArm = addBox(poleGroup, 0.14, 0.14, 1.25, matSteel, 0, 9.02, 2.65, 0.02);
    lampArm.rotation.x = -0.35;
    addBox(poleGroup, 0.62, 0.22, 0.96, matSteel, 0, 9.18, 3.15, 0.04);
    addBox(poleGroup, 0.48, 0.08, 0.76, lampMat, 0, 9.06, 3.15, 0.02, false);

    const cone = new THREE.Mesh(lampConeGeo, glowMat);
    cone.position.set(0, 4.75, 3.15);
    poleGroup.add(cone);

    if (addLight) {
      const pl = new THREE.PointLight(0xffd38a, 0.0, 26.0, 1.6);
      pl.position.set(0, 8.5, 3.15);
      poleGroup.add(pl);
      lampLights.push(pl);
    }
  };

  for (let i = 0; i < POLE_COUNT; i++) {
    const u = poleUs[i];
    curve.getPointAt(u, pt);
    curve.getTangentAt(u, tan).normalize();
    side.crossVectors(tan, up).normalize();
    const px = pt.x + side.x * poleOffset;
    const pz = pt.z + side.z * poleOffset;
    buildStreetPole(`TiangListrik_${i + 1}`, px, pz, px - side.x * 6, pz - side.z * 6, insulatorAnchors, i % 2 === 0);
  }

  const forestPoleUs = [0.14, 0.30, 0.46, 0.62, 0.78, 0.94];
  const forestPoleOffset = FOREST_HALF + FOREST_CURB + 1.05;
  const forestAnchors: THREE.Vector3[][] = [[], [], []];
  for (let i = 0; i < forestPoleUs.length; i++) {
    const u = forestPoleUs[i];
    forestCurve.getPointAt(u, pt);
    forestCurve.getTangentAt(u, tan).normalize();
    side.crossVectors(tan, up).normalize();
    // Place on North (-side) shoulder facing South (+side) across the 10m forest road
    const px = pt.x - side.x * forestPoleOffset;
    const pz = pt.z - side.z * forestPoleOffset;
    buildStreetPole(
      `TiangJalanHutan_${i + 1}`,
      px,
      pz,
      px + side.x * 6,
      pz + side.z * 6,
      forestAnchors,
      i % 2 === 0,
    );
  }

  const connectWireSpan = (pA: THREE.Vector3, pB: THREE.Vector3) => {
    const dist = pA.distanceTo(pB);
    const sag = Math.min(1.55, dist * 0.052);
    const q1 = pA.clone().lerp(pB, 0.25);
    const mid = pA.clone().lerp(pB, 0.5);
    const q2 = pA.clone().lerp(pB, 0.75);
    q1.y -= sag * 0.74;
    mid.y -= sag;
    q2.y -= sag * 0.74;
    const wireCurve = new THREE.CatmullRomCurve3([pA, q1, mid, q2, pB]);
    const wireGeo = trackGeo(new THREE.TubeGeometry(wireCurve, 14, 0.055, 6, false));
    const wireMesh = new THREE.Mesh(wireGeo, matCable);
    wireMesh.castShadow = true;
    root.add(wireMesh);
  };

  // --- Continuous Sagging Overhead Cables Connecting ALL 16 Loop Poles + Forest Branch ---
  insulatorAnchors.forEach((anchors, wireIdx) => {
    for (let i = 0; i < anchors.length; i++) {
      connectWireSpan(anchors[i], anchors[(i + 1) % anchors.length]);
    }
    // Tap overhead power cleanly from East Loop Pole 6 (index 5) into Forest Road Pole 1
    const fArr = forestAnchors[wireIdx];
    connectWireSpan(anchors[5], fArr[0]);
    for (let i = 0; i < fArr.length - 1; i++) {
      connectWireSpan(fArr[i], fArr[i + 1]);
    }
  });

  // --- Roadside Safety Bollards ("patok jalan") ---
  const bollardCount = 38;
  for (let i = 0; i < bollardCount; i++) {
    const u = i / bollardCount;
    if (Math.abs(u - frontZebra.u) < 0.025 || Math.abs(u - villageZebra.u) < 0.025) continue;
    curve.getPointAt(u, pt);
    if (isVillageApron(pt)) continue;
    curve.getTangentAt(u, tan).normalize();
    side.crossVectors(tan, up).normalize();

    const bx = pt.x - side.x * (ROAD_HALF + CURB_WIDTH + 0.5);
    const bz = pt.z - side.z * (ROAD_HALF + CURB_WIDTH + 0.5);
    const post = new THREE.Group();
    post.position.set(bx, SHOULDER_TOP_Y, bz);
    root.add(post);
    addBox(post, 0.28, 0.96, 0.28, matWhite, 0, 0.48, 0, 0.025);
    addBox(post, 0.3, 0.2, 0.3, matReflectorRed, 0, 0.76, 0, 0.015, false);
  }

  for (let i = 0; i < 10; i++) {
    const u = 0.1 + (i / 9) * 0.52;
    forestCurve.getPointAt(u, pt);
    forestCurve.getTangentAt(u, tan).normalize();
    side.crossVectors(tan, up).normalize();
    const bx = pt.x + side.x * (FOREST_HALF + FOREST_CURB + 0.42);
    const bz = pt.z + side.z * (FOREST_HALF + FOREST_CURB + 0.42);
    const post = new THREE.Group();
    post.position.set(bx, SHOULDER_TOP_Y, bz);
    root.add(post);
    addBox(post, 0.26, 0.9, 0.26, matWhite, 0, 0.45, 0, 0.025);
    addBox(post, 0.28, 0.18, 0.28, matReflectorRed, 0, 0.72, 0, 0.015, false);
  }

  return {
    root,
    lampMat,
    glowMat,
    lampLights,
    roadTopY: ROAD_TOP_Y,
    update(dt: number, elapsedTime: number, lampOn: boolean) {
      village.update(dt, elapsedTime, lampOn);
      const targetEmissive = lampOn ? 2.8 : 0.0;
      const targetGlow = lampOn ? 0.38 : 0.0;
      const targetLight = lampOn ? 1.85 : 0.0;
      lampMat.emissiveIntensity = THREE.MathUtils.damp(lampMat.emissiveIntensity, targetEmissive, 5.0, dt);
      glowMat.opacity = THREE.MathUtils.damp(glowMat.opacity, targetGlow, 5.0, dt);
      for (let i = 0; i < lampLights.length; i++) {
        lampLights[i].intensity = THREE.MathUtils.damp(lampLights[i].intensity, targetLight, 5.0, dt);
      }
    },
    dispose() {
      village.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
