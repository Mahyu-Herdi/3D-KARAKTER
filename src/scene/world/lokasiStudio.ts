import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';
import {
  addM,
  buildCoconutPalm,
  buildMountainRange,
  buildRiceFieldInstanced,
  buildRiceRowFieldInstanced,
  buildTropicalTree,
  createRiceBladeGeo,
  createRiceClumpGeo,
  createRicePanicleClusterGeo,
  mtnNoise,
  mtnRidgedFbm,
  type BuiltLokasiScene,
} from './lokasiPart1';
import { buildDuckFlock, buildFlyingBirdFlock } from './lokasiWildlife';
import { buildDiverseFauna, buildMixedFlora } from './lokasiFloraFauna';
import { buildKebunTanaman } from './kebunTanaman';
import { buildRumahBesar } from './rumahBesar';
import {
  buildRumahBayuAndStudio,
  isInsideRumahBayuL1,
  isInsideRumahBayuL2,
  isInsideStudioErbea,
  sampleBayuAndStudioGroundY,
} from './rumahBayuAndStudio';
import {
  buildRumahCekDan,
  isInsideRumahCekDanL1,
  isInsideRumahCekDanL2,
  sampleCekDanHouseGroundY,
} from './rumahCekDan';
import { VillagePointLightPool } from './lightPool';
import { buildRiverFishSystem } from './riverFish';
import { buildIkanJagungBakar } from '../props/tani/taniPropsPart2';
import { buildPangkalanGroup, type PangkalanStage } from '../props/pangkalan/pangkalanGroup';
import {
  MAIN_RIVER_ANCHORS,
  NORTH_FORK_ANCHORS,
  clearDynamicStudioColliders,
  getRiverSignedDist,
  isInsideRumahBesar,
  isNearRiverOrWaterfall,
  registerBoxColliders,
  registerBundBar,
  registerCircleColliders,
  registerClimbableTargets,
  registerRockSurfaces,
  registerSawahPlots,
  registerSolidSurfaces,
  registerSteppingStones,
  registerWaterRibbon,
  setElevatedStructureSampler,
  setStudioTerrainSampler,
  type CircleCollider,
  type RockSurfaceSpec,
} from './studioCollision';

/**
 * UNIFIED 1-STUDIO ENVIRONMENT ("Studio Desa & Sawah")
 * Combines all filming locations inside one continuous, seamless 3D world
 * so users can orbit/pan/zoom freely across every set without switching scenes:
 *   1. Pematang Sawah (Center main footpath, x ≈ 0, z = +16 .. -40)
 *   2. Saung Sawah (West raised embankment, x = -8.4, z = -1.2)
 *   3. Rumah Desa Besar (East grand walk-in home, x = +17.8, z = -2.5):
 *      - Ruang Tamu (Sofa, TV, Twin Sound, Live Jam Dinding, Foto Bayu/Zezen/Risma)
 *      - Ruang Makan (Inside back-right wing overlooking live golden rice fields!)
 *      - Kamar Tidur (Bed, pillows, nightstand lamp, wardrobe)
 *      - Toilet / Kamar Mandi (Tiles, kloset, wastafel + mirror, shower, bak mandi)
 *   4. Sawah Menguning (North expansive golden ripe paddies, z = -8.5 .. -42)
 */
export function buildUnifiedLokasiStudio(
  m: LokasiMaterialSet,
  maxAniso: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  isSoftwareGl = false,
): BuiltLokasiScene {
  clearDynamicStudioColliders();
  const root = new THREE.Group();
  root.name = 'LokasiStudioTerpadu';
  const lightPool = new VillagePointLightPool(root, 6);

  // -------------------------------------------------------------------------
  // 1. CONTINUOUS TERRAIN, WET MUD BED & RIPPLED PADDY WATER
  // -------------------------------------------------------------------------
  // Continuous sculpted valley & rolling ridge terrain helper (replaces flat ground + bowl domes)
  const smoothstep01 = (edge0: number, edge1: number, val: number): number => {
    const t = Math.max(0, Math.min(1, (val - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };
  const rectDist = (x: number, z: number, x0: number, x1: number, z0: number, z1: number): number => {
    const dx = Math.max(0, Math.max(x0 - x, x - x1));
    const dz = Math.max(0, Math.max(z0 - z, z - z1));
    return Math.hypot(dx, dz);
  };

  /** Raw ground mesh elevation (strictly -0.22 inside flat valley basin, with carved natural riverbed) */
  const sampleGroundMeshY = (x: number, z: number): number => {
    const dSawah = rectDist(x, z, -59.5, 35.5, -59.5, 25.0);
    const dYard = rectDist(x, z, 3.0, 40.0, -11.5, 29.8);
    const dKebun = rectDist(x, z, 34.5, 66.5, -40.0, 29.0);
    const dRoad = rectDist(x, z, 15.8, 26.6, 25.0, 52.0);
    const dPangkalan = rectDist(x, z, -5.5, 47.5, 47.5, 86.0);
    const dBayuCompound = rectDist(x, z, 36.2, 73.0, -76.5, -39.0);
    const dCekDanCompound = rectDist(x, z, -79.0, -54.5, -4.0, 27.5);
    const dBasin = Math.min(dSawah, dYard, dKebun, dRoad, dPangkalan, dBayuCompound, dCekDanCompound);

    let baseY = -0.22;
    if (dBasin > 0.0) {
      // Gentle organic edge warp only after leaving the flat playable boundary
      const warpNoise = (mtnNoise(x * 0.028 + 1.9, z * 0.028 - 2.7) - 0.5) * 11.0;
      const edgeGuard = smoothstep01(0, 10, dBasin);
      const dOrganic = Math.max(0, dBasin + warpNoise * edgeGuard);

      // Progressive rise from valley floor into surrounding ridges (no abrupt cliffs or bowls!)
      const rise = smoothstep01(0, 32, dOrganic);
      const farRise = smoothstep01(18, 92, dOrganic);

      // Multi-octave rolling hills + natural asymmetric ridges & saddles
      const macro = mtnNoise(x * 0.017 + 3.1, z * 0.017 - 1.7);
      const mid = mtnNoise(x * 0.038 - 5.4, z * 0.038 + 2.8);
      const micro = mtnNoise(x * 0.092 + 11.2, z * 0.092 - 4.3);
      const ridge = mtnRidgedFbm(x * 0.023 + 7.2, z * 0.023 + 4.9);

      // Directional elevation weighting: taller north foothills stepping naturally into distant volcanoes
      const northWeight = smoothstep01(-48, -98, z) * 6.8;
      const flankWeight = Math.max(smoothstep01(-56, -98, x), smoothstep01(64, 104, x)) * 3.8;
      const southWeight = smoothstep01(34, 88, z) * 2.4;

      const landform = macro * 3.8 + mid * 2.2 + (micro - 0.5) * 0.65 + ridge * 6.4;
      const h = (landform * (0.48 + farRise * 0.92) + (northWeight + flankWeight + southWeight) * (0.45 + ridge * 0.55)) * rise;
      baseY = -0.22 + h;

      // Carve natural stepped gorge trench into north-center mountain slope (x ≈ 12, z = -102..-68)
      if (z < -66 && z > -104 && Math.abs(x - 12.0) < 9.5) {
        const gorgeT = smoothstep01(9.0, 2.2, Math.abs(x - 12.0)) * smoothstep01(-104, -92, z);
        const targetGorgeY = z > -74 ? 0.2 : smoothstep01(-74, -96, z) * 10.5;
        baseY = THREE.MathUtils.lerp(baseY, Math.min(baseY, targetGorgeY), gorgeT * 0.85);
      }
    }

    // Carve natural river channel & plunge pool trough cleanly beneath water surface (-0.04m)
    const rDist = getRiverSignedDist(x, z);
    if (rDist < 1.8) {
      const carve = smoothstep01(1.8, -0.35, rDist);
      return THREE.MathUtils.lerp(baseY, -0.46, carve);
    }
    return baseY;
  };

  // Single 420×420m continuous terrain mesh with organic ridges & natural slope shading (1 draw call)
  {
    const terrainGeo = trackGeo(new THREE.PlaneGeometry(420, 420, 144, 144));
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tPos.count; i++) {
      const wx = tPos.getX(i);
      const wz = tPos.getZ(i) - 16;
      tPos.setY(i, sampleGroundMeshY(wx, wz));
    }
    terrainGeo.computeVertexNormals();

    // Subtle vertex-color slope, riverbank mud & elevation tint
    const tNrm = terrainGeo.attributes.normal as THREE.BufferAttribute;
    const colors = new Float32Array(tPos.count * 3);
    const cMeadow = new THREE.Color(0xf4f7ef);
    const cSlope = new THREE.Color(0xb8c59e);
    const cEarth = new THREE.Color(0x9b9272);
    const cRidge = new THREE.Color(0x95ad96);
    const cBank = new THREE.Color(0x8c7b60);
    const cTmp = new THREE.Color();
    for (let i = 0; i < tPos.count; i++) {
      const wx = tPos.getX(i);
      const wz = tPos.getZ(i) - 16;
      const y = tPos.getY(i);
      const ny = Math.max(0, Math.min(1, tNrm.getY(i)));
      const slopeAmt = smoothstep01(0.97, 0.72, ny);
      const elevAmt = smoothstep01(0.3, 10.5, y);
      const bankAmt = smoothstep01(1.85, -0.1, getRiverSignedDist(wx, wz));
      cTmp.copy(cMeadow).lerp(cSlope, smoothstep01(0.05, 3.2, y) * 0.65);
      cTmp.lerp(cEarth, slopeAmt * 0.62);
      cTmp.lerp(cRidge, elevAmt * 0.45);
      cTmp.lerp(cBank, bankAmt * 0.78);
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const terrainMat = trackMat(m.grassField.clone());
    terrainMat.color.setHex(0xffffff);
    terrainMat.vertexColors = true;
    terrainMat.roughness = 0.94;
    terrainMat.envMapIntensity = 0.08;
    addM(root, terrainGeo, terrainMat, 0, 0, -16, 0, 0, 0, false, true);
  }

  // Reusable sculpted raised earthen dike (tanggul sawah / pematang pemisah petak)
  const buildBundBar = (x: number, z: number, len: number, rotY: number) => {
    const mudShape = new THREE.Shape();
    mudShape.moveTo(-0.65, -0.15);
    mudShape.lineTo(-0.35, 0.15);
    mudShape.lineTo(0.35, 0.15);
    mudShape.lineTo(0.65, -0.15);
    mudShape.closePath();
    const mudGeo = trackGeo(
      new THREE.ExtrudeGeometry(mudShape, {
        depth: len,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 2,
      }),
    );
    mudGeo.center();
    addM(root, mudGeo, m.mudBank, x, 0.0, z, 0, rotY, 0, true, true);

    const crestShape = new THREE.Shape();
    crestShape.moveTo(-0.32, 0);
    crestShape.lineTo(-0.24, 0.07);
    crestShape.lineTo(0.24, 0.07);
    crestShape.lineTo(0.32, 0);
    crestShape.closePath();
    const crestGeo = trackGeo(new THREE.ExtrudeGeometry(crestShape, { depth: len, bevelEnabled: false }));
    crestGeo.center();
    addM(root, crestGeo, m.grassField, x, 0.165, z, 0, rotY, 0, false, true);
    registerBundBar(x, z, len, rotY);
  };

  // Structured Expansive Terraced Rice Plots (Petak-petak Sawah Luas):
  interface SawahPlotSpec {
    id: string;
    x0: number;
    x1: number;
    z0: number;
    z1: number;
    isGold: boolean;
  }
  const sawahPlots: SawahPlotSpec[] = [
    // West Green Plots (South of terrace divider z = -8.5)
    { id: 'P_Hijau_Saung', x0: -24.0, x1: -2.0, z0: -8.0, z1: 8.0, isGold: false },
    { id: 'P_Hijau_Depan', x0: -24.0, x1: -2.0, z0: 8.0, z1: 24.0, isGold: false },
    { id: 'P_Hijau_Barat_Jauh', x0: -54.0, x1: -25.0, z0: -8.0, z1: 24.0, isGold: false },

    // North Golden Plots (Ripening rice valley)
    { id: 'P_Kuning_Utara_Barat_1', x0: -32.0, x1: -2.0, z0: -25.0, z1: -8.5, isGold: true },
    { id: 'P_Kuning_Utara_Barat_2', x0: -32.0, x1: -2.0, z0: -42.0, z1: -25.0, isGold: true },
    { id: 'P_Kuning_Timur_Belakang', x0: 2.0, x1: 34.0, z0: -25.0, z1: -8.8, isGold: true },
    { id: 'P_Kuning_Timur_Utara', x0: 2.0, x1: 34.0, z0: -42.0, z1: -25.0, isGold: true },
    { id: 'P_Kuning_Barat_Jauh', x0: -58.0, x1: -33.0, z0: -45.0, z1: -8.5, isGold: true },
    { id: 'P_Kuning_Utara_Jauh', x0: -48.0, x1: 34.0, z0: -58.0, z1: -43.0, isGold: true },
  ];

  // Build each plot with dedicated sunken mud bed and thin shallow matte water layer
  sawahPlots.forEach((p) => {
    const w = p.x1 - p.x0;
    const d = p.z1 - p.z0;
    const cx = (p.x0 + p.x1) * 0.5;
    const cz = (p.z0 + p.z1) * 0.5;

    // Sunken wet mud soil bed (deeper and smoother)
    addM(root, trackGeo(new THREE.PlaneGeometry(w, d)), m.mudBank, cx, -0.15, cz, -Math.PI / 2, 0, 0, false, true);

    // Thin shallow murky matte water
    const waterMat = p.isGold ? m.paddyWaterGold : m.paddyWaterDay;
    addM(root, trackGeo(new THREE.PlaneGeometry(w - 0.35, d - 0.35)), waterMat, cx, -0.07, cz, -Math.PI / 2, 0, 0, false, true);
  });
  registerSawahPlots(sawahPlots);

  // Raised tanggul dikes strictly outlining and structuring all expansive rice plots:
  // Major East-West Terrace Dividers (leaving clean openings for the north irrigation canal!)
  // South-west divider z = -8.2 split around canal mouth at x ≈ -3.9 (opening -5.1 .. -2.7)
  buildBundBar(-30.05, -8.2, 49.9, Math.PI / 2);
  buildBundBar(-1.85, -8.2, 1.7, Math.PI / 2);
  // Divider behind village z = -8.5 split cleanly around bridge ditch culvert at x = 3.9 (opening 2.6 .. 5.2)
  buildBundBar(1.8, -8.5, 1.6, Math.PI / 2);
  buildBundBar(20.1, -8.5, 29.8, Math.PI / 2);
  buildBundBar(-13.0, 8.0, 24, Math.PI / 2);   // Divider between green plots 1 & 2
  buildBundBar(-13.0, 24.2, 24, Math.PI / 2);  // South rim of green plot 2
  buildBundBar(-39.5, 24.2, 30, Math.PI / 2);  // South rim of far west green plot
  buildBundBar(18.0, -25.0, 34, Math.PI / 2);  // North-east mid terrace
  // North-west mid terrace z = -25.0 split around canal crossing at x ≈ -4.2 (opening -5.4 .. -3.0)
  buildBundBar(-19.2, -25.0, 27.6, Math.PI / 2);
  buildBundBar(-2.0, -25.0, 2.0, Math.PI / 2);
  buildBundBar(18.0, -42.5, 34, Math.PI / 2);  // North-east far terrace
  // North-west far terrace z = -42.5 split cleanly around primary irrigation canal x = -3.2
  buildBundBar(-18.7, -42.5, 28.6, Math.PI / 2);
  buildBundBar(-1.5, -42.5, 1.0, Math.PI / 2);
  // North perimeter tanggul z = -58.5 split cleanly around river intake canal x = -3.2
  buildBundBar(-26.7, -58.5, 44.6, Math.PI / 2);
  buildBundBar(16.5, -58.5, 37.0, Math.PI / 2);
  buildBundBar(-45.5, -45.5, 28, Math.PI / 2); // Far west gold perimeter

  // Major North-South Longitudinal Dividers (trimmed cleanly at z = -10.5..-11.4 for cross irrigation channels)
  buildBundBar(-24.5, 8.0, 32, 0);   // Boundary between mid green & far west green
  buildBundBar(-32.5, -26.5, 33, 0); // Boundary between mid gold & far west gold (leaves z=-10..-8 clear for Telaga outflow)
  buildBundBar(1.0, -25.5, 35, 0);   // Center boundary between west gold & east gold
  buildBundBar(34.5, -27.2, 31.6, 0);// East boundary separating sawah from kebun (leaves z=-11.4..-8.5 clear for east feeder)
  buildBundBar(-54.5, 8.0, 32, 0);   // Far west green flank
  buildBundBar(-58.5, -27.5, 34, 0); // Far west gold flank (leaves Telaga outflow passage to West River)

  // -------------------------------------------------------------------------
  // 2. ZONE 1 — PEMATANG SAWAH (Main Winding Footpath + Cross Connections)
  // -------------------------------------------------------------------------
  const pathWidth = 1.75;
  const pathPts = [
    new THREE.Vector3(-0.22, 0, 16),
    new THREE.Vector3(-0.06, 0, 7),
    new THREE.Vector3(0.0, 0, 0),
    new THREE.Vector3(0.24, 0, -7.5),
    new THREE.Vector3(-0.35, 0, -16),
    new THREE.Vector3(0.18, 0, -28),
    new THREE.Vector3(0.6, 0, -40),
  ];
  const pathCurve = new THREE.CatmullRomCurve3(pathPts);
  const pathSamples = 52;
  const verts: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= pathSamples; i++) {
    const t = i / pathSamples;
    const p = pathCurve.getPoint(t);
    const tan = pathCurve.getTangent(t);
    const nx = -tan.z;
    const nz = tan.x;
    const half = pathWidth * (0.5 + 0.04 * Math.sin(t * 14));
    const offsets: Array<[number, number, number]> = [
      [-half - 0.72, -0.14, 0],
      [-half - 0.12, 0.12, 0.2],
      [0, 0.15, 0.5],
      [half + 0.12, 0.12, 0.8],
      [half + 0.72, -0.14, 1],
    ];
    offsets.forEach(([o, y, u]) => {
      verts.push(p.x + nx * o, y, p.z + nz * o);
      uvs.push(u, t * 9);
    });
  }
  for (let i = 0; i < pathSamples; i++) {
    const row = i * 5;
    for (let j = 0; j < 4; j++) {
      const a = row + j;
      const b = a + 1;
      const c = a + 5;
      const d = b + 5;
      idx.push(a, b, c, b, d, c);
    }
  }
  const pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  pathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  pathGeo.setIndex(idx);
  pathGeo.computeVertexNormals();
  addM(root, trackGeo(pathGeo), m.mudPath, 0, 0, 0, 0, 0, 0, true, true);

  // Clean west stepping path connecting main pematang right up to Saung Sawah steps
  const saungWalk = [
    [-1.4, 2.25], [-2.5, 2.05], [-3.6, 1.82], [-4.7, 1.6], [-5.8, 1.38], [-6.85, 1.18],
  ];
  saungWalk.forEach(([wx, wz], wi) => {
    const st = addM(root, trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 12)), m.cobblePath, wx, 0.08, wz, 0, wi * 0.22, 0, true, true);
    st.scale.set(1.15, 1, 0.78);
  });
  registerSteppingStones(saungWalk.map(([wx, wz]) => ({ x: wx, z: wz, r: 0.5 })));

  // Clean east raised mud approach + rustic bamboo plank footbridge over drainage channel into Rumah Desa
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(3.9, 0.0, 2.85);
  root.add(bridgeGroup);
  // Subtle earthen bridge abutments anchored flush into pematang & village edge
  addM(bridgeGroup, trackGeo(new THREE.CylinderGeometry(0.85, 1.15, 0.34, 14)), m.mudBank, -2.55, -0.02, 0, 0, 0, 0, true, true);
  addM(bridgeGroup, trackGeo(new THREE.CylinderGeometry(0.85, 1.15, 0.34, 14)), m.mudBank, 2.65, -0.02, 0, 0, 0, 0, true, true);
  // Smooth river-stone side anchors lining the village edge channel
  ([-2.2, 2.2] as const).forEach((sx) => {
    ([-0.85, 0.85] as const).forEach((sz) => {
      const rock = addM(bridgeGroup, trackGeo(new THREE.SphereGeometry(0.24, 12, 10)), m.riverStone, sx, -0.02, sz, 0, 0, 0, true, true);
      rock.scale.set(1.25, 0.65, 1.0);
    });
  });
  // Twin curved bamboo bridge stringers + neat rounded bamboo deck planks
  ([-0.55, 0.55] as const).forEach((bz) => {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.65, 0.14, bz),
      new THREE.Vector3(0, 0.28, bz),
      new THREE.Vector3(2.75, 0.14, bz),
    ]);
    addM(bridgeGroup, trackGeo(new THREE.TubeGeometry(railCurve, 16, 0.068, 10, false)), m.woodDark);
  });
  for (let p = 0; p < 18; p++) {
    const t = p / 17;
    const px = THREE.MathUtils.lerp(-2.5, 2.6, t);
    const py = 0.19 + Math.sin(t * Math.PI) * 0.14;
    addM(bridgeGroup, trackGeo(new THREE.CapsuleGeometry(0.056, 1.24, 3, 8)), m.bambooPole, px, py, 0, Math.PI / 2, 0, 0, true, true);
  }
  // Low graceful bamboo handrail on the north side (keeps south camera sightline 100% open!)
  ([-2.4, -0.8, 0.8, 2.4] as const).forEach((px) => {
    const archY = 0.19 + Math.sin(((px + 2.5) / 5.1) * Math.PI) * 0.14;
    addM(bridgeGroup, trackGeo(new THREE.CylinderGeometry(0.036, 0.042, 0.86, 8)), m.bambooPole, px, archY + 0.42, -0.68);
  });
  const topHandrail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.45, 0.96, -0.68),
    new THREE.Vector3(0.05, 1.12, -0.68),
    new THREE.Vector3(2.45, 0.96, -0.68),
  ]);
  addM(bridgeGroup, trackGeo(new THREE.TubeGeometry(topHandrail, 16, 0.042, 10, false)), m.bambooPole);
  registerBoxColliders([{ minX: 1.4, maxX: 6.4, minZ: 2.08, maxZ: 2.26 }]);

  // Neat stepping stone line leading from bridge end right onto the village yard path
  const eastBridgeStones = [7.4, 8.5, 9.6, 10.7, 11.8, 12.68];
  eastBridgeStones.forEach((sx, si) => {
    const stone = addM(root, trackGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.05, 12)), m.cobblePath, sx, 0.01, 2.85 + (si % 2 === 0 ? 0.06 : -0.06), 0, si * 0.18, 0, false, true);
    stone.scale.set(1.12, 1, 0.78);
  });
  registerSteppingStones(
    eastBridgeStones.map((sx, si) => ({ x: sx, z: 2.85 + (si % 2 === 0 ? 0.06 : -0.06), r: 0.48 })),
  );

  // Bamboo irrigation spout on right side of pematang
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.9, 0.25, -3.5),
    new THREE.Vector3(1.75, 0.12, -3.35),
    new THREE.Vector3(1.25, 0.06, -3.3),
  ]);
  addM(root, trackGeo(new THREE.TubeGeometry(pipeCurve, 12, 0.065, 10, false)), m.bambooPole);

  // Subtle bamboo stakes marking the far curve
  ([-12, -20, -28] as const).forEach((sz, si) => {
    addM(
      root,
      trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 1.15, 10)),
      m.bambooPole,
      si % 2 === 0 ? -1.45 : 1.55,
      0.46,
      sz,
      0.06,
      0,
      si % 2 === 0 ? -0.1 : 0.1,
    );
  });

  // Helper to build a flat curved mud-lined irrigation canal (avoids squashed TubeGeometry sky glare!)
  const buildWaterRibbon = (pts: THREE.Vector3[], halfWidth: number, segs = 40) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const mudVerts: number[] = [];
    const mudUvs: number[] = [];
    const mudIdx: number[] = [];
    const watVerts: number[] = [];
    const watUvs: number[] = [];
    const watIdx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const nx = -tan.z;
      const nz = tan.x;
      // Mud bank profile (low recessed trough)
      const mudProf: Array<[number, number, number]> = [
        [-halfWidth - 0.55, 0.03, 0],
        [-halfWidth - 0.08, -0.14, 0.2],
        [halfWidth + 0.08, -0.14, 0.8],
        [halfWidth + 0.55, 0.03, 1],
      ];
      mudProf.forEach(([o, y, u]) => {
        mudVerts.push(p.x + nx * o, y, p.z + nz * o);
        mudUvs.push(u, t * 8);
      });
      // Flat water surface ribbon cleanly nestled inside mud banks (above grass -0.22 & sawah mud -0.10)
      watVerts.push(p.x - nx * (halfWidth + 0.04), -0.032, p.z - nz * (halfWidth + 0.04));
      watVerts.push(p.x + nx * (halfWidth + 0.04), -0.032, p.z + nz * (halfWidth + 0.04));
      watUvs.push(0, t * 8, 1, t * 8);
    }
    // Counter-clockwise winding viewed from +Y so normals point straight UP (+Y) for proper shading & visibility
    for (let i = 0; i < segs; i++) {
      const mr = i * 4;
      for (let j = 0; j < 3; j++) {
        const a = mr + j;
        mudIdx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      }
      const wr = i * 2;
      watIdx.push(wr, wr + 1, wr + 2, wr + 1, wr + 3, wr + 2);
    }
    const mudGeo = new THREE.BufferGeometry();
    mudGeo.setAttribute('position', new THREE.Float32BufferAttribute(mudVerts, 3));
    mudGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mudUvs, 2));
    mudGeo.setIndex(mudIdx);
    mudGeo.computeVertexNormals();
    addM(root, trackGeo(mudGeo), m.mudBank, 0, 0, 0, 0, 0, 0, false, true);

    const watGeo = new THREE.BufferGeometry();
    watGeo.setAttribute('position', new THREE.Float32BufferAttribute(watVerts, 3));
    watGeo.setAttribute('uv', new THREE.Float32BufferAttribute(watUvs, 2));
    watGeo.setIndex(watIdx);
    watGeo.computeVertexNormals();
    addM(root, trackGeo(watGeo), m.pondWater, 0, 0, 0, 0, 0, 0, false, true);
    registerWaterRibbon(pts, halfWidth, segs);
  };

  // Helper for stone culvert cheek walls + wooden foot-plank crossing over canal gaps in tanggul
  const buildCanalCulvert = (cx: number, cz: number, spanW: number) => {
    ([-spanW * 0.52, spanW * 0.52] as const).forEach((ox) => {
      addM(root, trackGeo(new THREE.BoxGeometry(0.32, 0.36, 1.35)), m.riverStone, cx + ox, -0.02, cz, 0, 0, 0, true, true);
    });
    for (let k = -2; k <= 2; k++) {
      addM(root, trackGeo(new THREE.BoxGeometry(spanW + 0.35, 0.08, 0.2)), m.woodDark, cx, 0.14, cz + k * 0.23, 0, 0, 0, true, true);
    }
    registerSolidSurfaces([
      {
        minX: cx - (spanW + 0.35) * 0.5,
        maxX: cx + (spanW + 0.35) * 0.5,
        minZ: cz - 0.62,
        maxZ: cz + 0.62,
        topY: 0.18,
      },
    ]);
  };

  // 1) Bridge Drainage Ditch running right UNDER bamboo bridge (x = 3.9, z = 2.85)
  //    Connected from north village irrigation junction (-9.8) all the way south into the South River!
  const bridgeCanalPts = [
    new THREE.Vector3(3.9, 0, -9.8),
    new THREE.Vector3(3.9, 0, -2.5),
    new THREE.Vector3(3.9, 0, 2.85),
    new THREE.Vector3(3.9, 0, 8.5),
    new THREE.Vector3(4.0, 0, 15.5),
    new THREE.Vector3(4.3, 0, 24.5),
    new THREE.Vector3(5.6, 0, 30.8),
    new THREE.Vector3(7.4, 0, 35.2), // Discharges directly into South River meander!
  ];
  buildWaterRibbon(bridgeCanalPts, 1.08, 42);
  const ditchRockGeo = trackGeo(new THREE.IcosahedronGeometry(0.24, 0));
  const drp = ditchRockGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < drp.count; i++) {
    const vx = drp.getX(i);
    const vy = drp.getY(i);
    const vz = drp.getZ(i);
    const cutY = Math.max(-0.14, Math.min(0.13, vy * 0.72));
    drp.setXYZ(i, vx * 1.15, cutY, vz * 1.25);
  }
  const flatDitchRockGeo = trackGeo(ditchRockGeo.toNonIndexed());
  flatDitchRockGeo.computeVertexNormals();
  ditchRockGeo.dispose();

  [-1.28, 1.28].forEach((ox) => {
    for (let z = -6.5; z <= 27.5; z += 3.4) {
      if (Math.abs(z - 2.85) < 1.8) continue;
      const st = addM(root, flatDitchRockGeo, m.riverStone, 3.95 + ox, -0.02, z, 0.08 * Math.sin(z), z * 0.73, 0, true, true);
      st.scale.set(1.0 + Math.abs(Math.sin(z)) * 0.35, 0.8, 1.1 + Math.abs(Math.cos(z)) * 0.3);
    }
  });
  buildCanalCulvert(3.9, -8.5, 2.4);

  // 2) Logical Connected Irrigation System fed by the North River Intake Weir (-3.2, -62.0):
  //    a) Primary North-Center Irrigation Canal flowing south through Golden Sawah
  const streamPts = [
    new THREE.Vector3(-3.2, 0, -62.0), // Connected directly to North River Fork weir!
    new THREE.Vector3(-3.2, 0, -58.5),
    new THREE.Vector3(-3.2, 0, -42.5),
    new THREE.Vector3(-3.2, 0, -34.0),
    new THREE.Vector3(-4.2, 0, -25.0),
    new THREE.Vector3(-2.9, 0, -16.0),
    new THREE.Vector3(-3.9, 0, -8.2),
    new THREE.Vector3(-3.9, 0, -9.4),
  ];
  buildWaterRibbon(streamPts, 0.92, 54);
  buildCanalCulvert(-3.2, -58.5, 2.3);
  buildCanalCulvert(-3.2, -42.5, 2.3);
  buildCanalCulvert(-4.2, -25.0, 2.3);
  buildCanalCulvert(-3.9, -8.2, 2.3);

  //    b) Bendungan & Pintu Air Utama (Stone check-weir & wooden sluice gate at x = -3.2, z = -61.8)
  addM(root, trackGeo(new THREE.BoxGeometry(3.6, 0.48, 0.55)), m.riverStone, -3.2, -0.08, -61.2, 0, 0.12, 0, true, true);
  ([-1.25, 1.25] as const).forEach((ox) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.085, 0.1, 1.45, 8)), m.woodDark, -3.2 + ox, 0.52, -61.2, 0, 0, 0, true, true);
  });
  registerCircleColliders([
    { x: -3.2 - 1.25, z: -61.2, r: 0.18 },
    { x: -3.2 + 1.25, z: -61.2, r: 0.18 },
  ]);
  addM(root, trackGeo(new THREE.BoxGeometry(2.75, 0.24, 0.12)), m.woodFurniture, -3.2, 0.95, -61.2, 0, 0, 0, true, true);
  addM(root, trackGeo(new THREE.BoxGeometry(2.5, 0.34, 0.08)), m.woodDark, -3.2, 0.28, -61.2, 0, 0, 0, true, true);

  //    c) Cross-feeder ditch linking Center Canal (-3.9, -9.2) under pematang to Bridge Ditch (3.9, -9.4)
  buildWaterRibbon(
    [
      new THREE.Vector3(-4.0, 0, -9.3),
      new THREE.Vector3(0.0, 0, -9.35),
      new THREE.Vector3(4.1, 0, -9.4),
    ],
    0.72,
    18,
  );
  // Subtle wooden plank culvert keeping pematang trail dry across z = -9.35
  for (let p = -1; p <= 1; p++) {
    addM(root, trackGeo(new THREE.BoxGeometry(1.85, 0.08, 0.42)), m.woodDark, 0.05, 0.13, -9.35 + p * 0.48, 0, 0, 0, true, true);
  }

  //    d) West Feeder & Drainage Canal: Center Canal -> Telaga Minum Satwa (-28,-8) -> West River (-63,-11)
  buildWaterRibbon(
    [
      new THREE.Vector3(-4.0, 0, -9.5),
      new THREE.Vector3(-13.5, 0, -9.6),
      new THREE.Vector3(-23.0, 0, -8.8),
      new THREE.Vector3(-28.0, 0, -8.0),
    ],
    0.66,
    24,
  );
  buildWaterRibbon(
    [
      new THREE.Vector3(-31.8, 0, -8.2),
      new THREE.Vector3(-44.0, 0, -9.0),
      new THREE.Vector3(-60.5, 0, -10.5),
      new THREE.Vector3(-79.6, 0, -13.8), // Drains directly back into widened West River meander!
    ],
    0.74,
    26,
  );

  //    e) East Sawah & Kebun Irrigation Branch: North-East River (35.8, -75.5) -> East Corridor -> Village Ditch
  buildWaterRibbon(
    [
      new THREE.Vector3(35.8, 0, -75.5), // Fed from widened North-East River bend!
      new THREE.Vector3(36.0, 0, -45.0),
      new THREE.Vector3(36.2, 0, -26.0),
      new THREE.Vector3(35.6, 0, -10.4),
      new THREE.Vector3(21.5, 0, -10.2),
      new THREE.Vector3(3.9, 0, -9.6), // Connects cleanly into Bridge Ditch!
    ],
    0.68,
    52,
  );

  // -------------------------------------------------------------------------
  // 2b. MOUNTAIN WATERFALL, ORGANIC PLUNGE POOL & MEANDERING RIVER AROUND VILLAGE
  // -------------------------------------------------------------------------
  // A) Central Mountain Waterfall Gorge behind Rumah Desa (x = 12.0, z = -100 .. -66)
  const wfGroup = new THREE.Group();
  wfGroup.name = 'AirTerjunGunungBelakang';
  root.add(wfGroup);

  // Fractured angular basalt/andesite rock archetypes (cleavage planes + flat bases, never rounded spheres!)
  const buildFracturedRockGeo = (opts: {
    planes: ReadonlyArray<[number, number, number, number]>;
    flatTopY?: number;
    flatBaseY?: number;
    shearX?: number;
    seed: number;
  }) => {
    const base = new THREE.IcosahedronGeometry(1.0, 1);
    const pos = base.attributes.position as THREE.BufferAttribute;
    const normPlanes = opts.planes.map(([nx, ny, nz, cut]) => {
      const len = Math.hypot(nx, ny, nz) || 1;
      return [nx / len, ny / len, nz / len, cut] as const;
    });
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      // Quantized position hash so shared vertices move identically before splitting faces
      const qx = Math.round(vx * 100);
      const qy = Math.round(vy * 100);
      const qz = Math.round(vz * 100);
      const h = Math.sin(qx * 12.9898 + qy * 78.233 + qz * 37.719 + opts.seed * 53.1) * 43758.5453;
      const jitter = 0.88 + (h - Math.floor(h)) * 0.24;
      vx *= jitter;
      vy *= jitter;
      vz *= jitter;
      // Cleavage-plane slicing for crisp natural quarry/cliff facets
      for (let p = 0; p < normPlanes.length; p++) {
        const [nx, ny, nz, cut] = normPlanes[p];
        const d = vx * nx + vy * ny + vz * nz;
        if (d > cut) {
          const excess = (d - cut) * 0.86;
          vx -= nx * excess;
          vy -= ny * excess;
          vz -= nz * excess;
        }
      }
      if (opts.flatTopY !== undefined && vy > opts.flatTopY) {
        vy = opts.flatTopY + (vy - opts.flatTopY) * 0.14;
      }
      if (opts.flatBaseY !== undefined && vy < opts.flatBaseY) {
        vy = opts.flatBaseY + (vy - opts.flatBaseY) * 0.12;
      }
      if (opts.shearX) {
        vx += vy * opts.shearX;
      }
      pos.setXYZ(i, vx, vy, vz);
    }
    const faceted = trackGeo(base.toNonIndexed());
    faceted.computeVertexNormals();
    base.dispose();
    return faceted;
  };

  const ledgeSlabGeo = buildFracturedRockGeo({
    planes: [
      [0.85, 0.25, 0.35, 0.66],
      [-0.82, 0.2, 0.4, 0.64],
      [0.15, 0.18, 0.92, 0.62],
      [-0.2, 0.28, -0.88, 0.65],
      [0.45, -0.35, -0.55, 0.68],
    ],
    flatTopY: 0.38,
    flatBaseY: -0.56,
    shearX: 0.1,
    seed: 11,
  });
  const cliffBlockGeo = buildFracturedRockGeo({
    planes: [
      [0.78, 0.42, 0.32, 0.64],
      [-0.76, 0.38, -0.25, 0.62],
      [0.24, 0.48, -0.78, 0.6],
      [-0.3, 0.32, 0.82, 0.66],
      [0.65, -0.22, -0.52, 0.68],
      [-0.62, -0.18, 0.56, 0.68],
    ],
    flatTopY: 0.58,
    flatBaseY: -0.68,
    shearX: -0.09,
    seed: 29,
  });
  const talusWedgeGeo = buildFracturedRockGeo({
    planes: [
      [0.68, 0.62, 0.18, 0.58],
      [-0.72, 0.45, 0.36, 0.6],
      [0.15, 0.52, 0.78, 0.56],
      [-0.28, 0.24, -0.85, 0.64],
      [0.75, -0.25, -0.42, 0.66],
    ],
    flatBaseY: -0.62,
    shearX: 0.15,
    seed: 47,
  });
  const riverBoulderGeo = buildFracturedRockGeo({
    planes: [
      [0.8, 0.32, 0.3, 0.62],
      [-0.76, 0.38, -0.28, 0.62],
      [0.22, 0.44, 0.76, 0.6],
      [-0.34, 0.36, -0.74, 0.62],
    ],
    flatTopY: 0.44,
    flatBaseY: -0.52,
    shearX: 0.06,
    seed: 73,
  });

  const dryRockMat = trackMat(m.riverStone.clone());
  dryRockMat.color.setHex(0xd6dad2);
  dryRockMat.flatShading = true;
  dryRockMat.roughness = 0.96;
  dryRockMat.envMapIntensity = 0.14;
  dryRockMat.needsUpdate = true;

  const wetRockMat = trackMat(m.riverStone.clone());
  wetRockMat.color.setHex(0x5a6362);
  wetRockMat.flatShading = true;
  wetRockMat.roughness = 0.38;
  wetRockMat.envMapIntensity = 0.34;
  wetRockMat.needsUpdate = true;

  const addCliffRock = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    rx: number,
    ry: number,
    rz: number,
    sx: number,
    sy: number,
    sz: number,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) => {
    const r = addM(wfGroup, geo, mat, rx, ry, rz, pitch, yaw, roll, true, true);
    r.scale.set(sx, sy, sz);
  };

  // Three stepped waterfall bedrock shelves built from overlapping flat fractured slabs
  // Shelf 1: Upper crest lip (under y ≈ 10.65 cascade launch)
  addCliffRock(ledgeSlabGeo, wetRockMat, 12.0, 9.75, -90.8, 2.75, 1.35, 2.15, 0.06, 0.08, -0.04);
  addCliffRock(cliffBlockGeo, dryRockMat, 9.65, 10.35, -91.3, 2.15, 1.7, 2.25, 0.08, 0.42, -0.14);
  addCliffRock(cliffBlockGeo, dryRockMat, 14.35, 10.25, -91.0, 2.25, 1.6, 2.2, -0.05, -0.38, 0.12);

  // Shelf 2: Mid cascade landing & launch terrace (y ≈ 5.9..6.8)
  addCliffRock(ledgeSlabGeo, wetRockMat, 11.75, 5.95, -83.1, 3.1, 1.45, 2.35, 0.05, -0.12, 0.04);
  addCliffRock(ledgeSlabGeo, dryRockMat, 9.3, 6.25, -83.5, 2.2, 1.55, 2.1, 0.09, 0.34, -0.1);
  addCliffRock(ledgeSlabGeo, dryRockMat, 14.45, 6.1, -82.8, 2.15, 1.4, 2.05, -0.04, -0.45, 0.12);
  addCliffRock(talusWedgeGeo, wetRockMat, 9.65, 7.15, -83.9, 1.25, 1.05, 1.15, 0.14, 0.65, -0.18);

  // Shelf 3: Lower cascade rocky step before plunge pool (y ≈ 2.4..3.35)
  addCliffRock(ledgeSlabGeo, wetRockMat, 11.45, 2.6, -75.0, 2.75, 1.3, 2.25, 0.04, 0.14, -0.05);
  addCliffRock(ledgeSlabGeo, wetRockMat, 13.55, 2.45, -74.6, 2.35, 1.25, 2.1, -0.06, -0.28, 0.08);
  addCliffRock(cliffBlockGeo, dryRockMat, 8.95, 2.85, -75.5, 2.1, 1.65, 2.2, 0.08, 0.52, -0.12);
  addCliffRock(cliffBlockGeo, dryRockMat, 15.45, 2.72, -74.5, 2.05, 1.55, 2.15, -0.06, -0.44, 0.1);

  // Asymmetric gorge flanking outcrops anchored into the mountain slope with interlocked wedges
  const gorgeOutcrops: Array<{ side: -1 | 1; z: number; spread: number; sc: number; tier: number; yaw: number }> = [
    { side: -1, z: -96.2, spread: 3.1, sc: 1.95, tier: 11.2, yaw: 0.4 },
    { side: 1, z: -95.4, spread: 3.3, sc: 2.05, tier: 10.9, yaw: -0.55 },
    { side: -1, z: -92.0, spread: 3.6, sc: 2.15, tier: 9.4, yaw: 1.1 },
    { side: 1, z: -89.8, spread: 3.45, sc: 2.1, tier: 8.4, yaw: -0.9 },
    { side: -1, z: -86.6, spread: 3.75, sc: 2.2, tier: 7.0, yaw: 0.72 },
    { side: 1, z: -85.1, spread: 3.9, sc: 2.25, tier: 6.3, yaw: -1.25 },
    { side: -1, z: -80.4, spread: 4.05, sc: 2.15, tier: 4.4, yaw: 0.35 },
    { side: 1, z: -79.2, spread: 3.85, sc: 2.3, tier: 3.9, yaw: -0.42 },
    { side: -1, z: -72.8, spread: 4.35, sc: 2.05, tier: 1.85, yaw: 0.85 },
    { side: 1, z: -71.9, spread: 4.5, sc: 2.15, tier: 1.65, yaw: -0.78 },
  ];
  gorgeOutcrops.forEach((o, idx) => {
    const bx = 12.0 + o.side * o.spread;
    const terrainY = sampleGroundMeshY(bx, o.z);
    const anchorY = Math.max(terrainY + 0.25, o.tier - 0.35);
    const mat = o.spread < 3.65 ? wetRockMat : dryRockMat;
    // Heavy base buttress embedded solidly into hillside
    addCliffRock(
      cliffBlockGeo,
      mat,
      bx,
      anchorY,
      o.z,
      o.sc,
      o.sc * 0.88,
      o.sc * 1.12,
      0.08 * o.side,
      o.yaw,
      -0.14 * o.side,
    );
    // Secondary wedge stacked logically onto upper/inner shoulder
    addCliffRock(
      idx % 2 === 0 ? talusWedgeGeo : ledgeSlabGeo,
      dryRockMat,
      bx + o.side * 0.65,
      anchorY + o.sc * 0.68,
      o.z - 0.45,
      o.sc * 0.64,
      o.sc * 0.56,
      o.sc * 0.72,
      0.14,
      o.yaw + 0.9,
      -0.2 * o.side,
    );
    // Lower inner splash rock wedged at foot of cliff wall
    if (idx >= 3) {
      addCliffRock(
        riverBoulderGeo,
        wetRockMat,
        bx - o.side * (o.sc * 0.58),
        Math.max(0.1, anchorY - o.sc * 0.46),
        o.z + 0.6,
        o.sc * 0.46,
        o.sc * 0.38,
        o.sc * 0.5,
        -0.08,
        o.yaw - 0.6,
        0.12 * o.side,
      );
    }
  });

  // Highland stream channel feeding the top cliff lip (y = 11.8 .. 10.6)
  {
    const topFeedGeo = trackGeo(new THREE.PlaneGeometry(3.2, 13.0, 6, 12));
    topFeedGeo.rotateX(-Math.PI / 2);
    const fp = topFeedGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fp.count; i++) {
      const lx = fp.getX(i);
      const lz = fp.getZ(i); // -6.5 (north) .. +6.5 (lip)
      const nt = (lz + 6.5) / 13.0;
      const arch = 12.6 - nt * 2.1 - lx * lx * 0.06;
      fp.setY(i, arch);
      fp.setX(i, lx + Math.sin(nt * 3.1) * 0.35);
    }
    topFeedGeo.computeVertexNormals();
    addM(wfGroup, topFeedGeo, m.waterfallFoam, 12.0, 0, -96.5, 0, 0, 0, false, true);
  }

  // Multi-tier curved waterfall curtains dropping gracefully over rock shelves into plunge pool
  const buildCascadeSheet = (
    topY: number,
    botY: number,
    topZ: number,
    botZ: number,
    topW: number,
    botW: number,
    xOff: number,
  ) => {
    const segU = 10;
    const segV = 14;
    const geo = new THREE.PlaneGeometry(1, 1, segU, segV);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5; // 0..1 across width
      const v = 0.5 - p.getY(i); // 0 top .. 1 bottom
      const width = THREE.MathUtils.lerp(topW, botW, Math.pow(v, 0.8));
      const x = xOff + (u - 0.5) * width;
      // Parabolic waterfall arc curving cleanly outward at the top lip & steeper near landing
      const y = THREE.MathUtils.lerp(topY, botY, Math.pow(v, 1.32));
      const z = THREE.MathUtils.lerp(topZ, botZ, Math.pow(v, 0.78)) + Math.sin(u * Math.PI) * 0.38;
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    trackGeo(geo);
    addM(wfGroup, geo, m.waterfallFoam, 0, 0, 0, 0, 0, 0, false, true);
  };
  buildCascadeSheet(10.65, 6.75, -90.2, -83.4, 3.2, 4.1, 12.0);
  buildCascadeSheet(6.85, 3.35, -82.4, -75.2, 4.0, 4.8, 11.75);
  buildCascadeSheet(3.45, -0.14, -74.6, -67.8, 4.6, 5.6, 12.2);

  // Frothy whitewater foam pools at landing shelves & drifting spray mist at plunge pool
  const foamRingGeo = trackGeo(new THREE.CircleGeometry(1, 18));
  foamRingGeo.rotateX(-Math.PI / 2);
  const foamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: m.mistTex,
      color: 0xeaf6f9,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  [
    [11.8, 6.8, -83.0, 2.5, 1.5],
    [12.1, 3.4, -74.9, 2.8, 1.7],
    [12.0, -0.01, -67.2, 4.4, 2.6],
  ].forEach(([fx, fy, fz, sx, sz]) => {
    const fm = addM(wfGroup, foamRingGeo, foamMat, fx, fy, fz, 0, 0, 0, false, false);
    fm.scale.set(sx, 1, sz);
  });
  const wfSpraySprites: Array<{ sp: THREE.Sprite; bx: number; by: number; bz: number; ph: number }> = [];
  const wfSprayMat = trackMat(
    new THREE.SpriteMaterial({
      map: m.mistTex,
      color: 0xeef8fa,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  for (let s = 0; s < 5; s++) {
    const sp = new THREE.Sprite(wfSprayMat);
    const bx = 10.0 + s * 1.05;
    const by = 0.85 + (s % 3) * 0.65;
    const bz = -68.4 + (s % 2) * 1.6;
    const sc = 4.2 + (s % 2) * 1.4;
    sp.scale.set(sc, sc * 0.65, 1);
    sp.position.set(bx, by, bz);
    wfGroup.add(sp);
    wfSpraySprites.push({ sp, bx, by, bz, ph: s * 1.3 });
  }

  // Organic non-circular Waterfall Plunge Pool surface + interlocking shoreline talus stacks
  {
    const plungePts: THREE.Vector2[] = [];
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2;
      const rad = 4.15 + 0.72 * Math.cos(ang * 2 + 0.5) + 0.45 * Math.sin(ang * 3 - 0.8);
      plungePts.push(new THREE.Vector2(Math.cos(ang) * (rad / 0.92), Math.sin(ang) * (rad / 1.08)));
    }
    const plungeGeo = trackGeo(new THREE.ShapeGeometry(new THREE.Shape(plungePts), 24));
    plungeGeo.rotateX(-Math.PI / 2);
    addM(root, plungeGeo, m.pondWater, 12.0, -0.036, -66.0, 0, 0, 0, false, true);

    // Interlocking talus stacks flanking the plunge pool rim (leaving east & west spillways open!)
    const poolStacks: Array<[THREE.BufferGeometry, THREE.Material, number, number, number, number, number, number, number, number, number]> = [
      // NW shoulder pile: large grounded base block + leaned wedge + water-edge cobbles
      [cliffBlockGeo, wetRockMat, 7.85, 0.14, -68.55, 1.55, 1.02, 1.42, 0.08, 0.48, -0.14],
      [talusWedgeGeo, dryRockMat, 7.35, 0.86, -69.15, 1.05, 0.78, 0.96, 0.16, 1.22, -0.22],
      [riverBoulderGeo, wetRockMat, 8.65, -0.02, -67.75, 0.82, 0.52, 0.76, -0.06, -0.4, 0.1],
      [riverBoulderGeo, wetRockMat, 7.05, 0.08, -67.45, 0.72, 0.46, 0.68, 0.12, 0.9, -0.08],
      // NE shoulder pile: broad fractured slab base + twin upper blocks + splash-edge wedges
      [ledgeSlabGeo, wetRockMat, 16.05, 0.08, -68.35, 1.68, 0.92, 1.45, -0.05, -0.62, 0.12],
      [cliffBlockGeo, dryRockMat, 16.55, 0.82, -69.05, 1.12, 0.88, 1.05, 0.12, -1.18, 0.18],
      [talusWedgeGeo, wetRockMat, 15.25, 0.46, -69.25, 0.95, 0.72, 0.88, 0.18, 0.35, 0.15],
      [riverBoulderGeo, wetRockMat, 15.15, -0.04, -67.35, 0.78, 0.48, 0.72, 0.06, 0.75, -0.09],
      [riverBoulderGeo, wetRockMat, 16.85, 0.04, -67.1, 0.68, 0.45, 0.65, -0.1, -0.8, 0.12],
      // West & East outer bank anchors just north of river spillways
      [cliffBlockGeo, wetRockMat, 7.15, 0.04, -65.4, 1.18, 0.74, 1.08, 0.05, 0.82, -0.1],
      [riverBoulderGeo, dryRockMat, 6.45, 0.16, -65.9, 0.74, 0.52, 0.72, 0.14, 0.25, -0.16],
      [ledgeSlabGeo, wetRockMat, 16.95, 0.02, -65.5, 1.24, 0.68, 1.12, -0.06, -0.95, 0.1],
      [riverBoulderGeo, dryRockMat, 17.65, 0.14, -66.05, 0.76, 0.5, 0.7, -0.12, 0.4, 0.14],
      // South spillway divider outcrop (low rocky island lip splitting east & west river branches)
      [ledgeSlabGeo, wetRockMat, 11.75, -0.1, -61.85, 1.35, 0.48, 1.05, 0.04, 0.28, -0.04],
      [talusWedgeGeo, wetRockMat, 12.65, -0.02, -62.05, 0.86, 0.46, 0.74, -0.08, -0.75, 0.08],
      [riverBoulderGeo, wetRockMat, 10.95, -0.08, -62.1, 0.66, 0.4, 0.6, 0.1, 1.15, -0.06],
    ];
    poolStacks.forEach(([geo, mat, rx, ry, rz, sx, sy, sz, px, py, pz]) => {
      addCliffRock(geo, mat, rx, ry, rz, sx, sy, sz, px, py, pz);
    });
    registerCircleColliders(
      poolStacks.map(([, , rx, , rz, sx, , sz]) => ({ x: rx, z: rz, r: Math.max(sx, sz) * 0.55 })),
    );
  }

  // B) Meandering River Circling Entire Village (Main Loop + North Fork + Natural Shore Rocks)
  const buildMeanderRiver = (anchors: ReadonlyArray<[number, number, number]>, segs: number) => {
    const pts = anchors.map(([ax, az]) => new THREE.Vector3(ax, 0, az));
    const curve = new THREE.CatmullRomCurve3(pts);
    const mudVerts: number[] = [];
    const mudUvs: number[] = [];
    const mudIdx: number[] = [];
    const watVerts: number[] = [];
    const watUvs: number[] = [];
    const watIdx: number[] = [];
    const nAnchors = anchors.length - 1;
    const sampleHalfW = (t: number) => {
      const scaled = t * nAnchors;
      const idx = Math.min(nAnchors - 1, Math.floor(scaled));
      const frac = scaled - idx;
      return THREE.MathUtils.lerp(anchors[idx][2], anchors[idx + 1][2], frac);
    };
    const totalLenEst = curve.getLength();
    const uvScale = Math.max(12, totalLenEst / 4.2);

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const nx = -tan.z;
      const nz = tan.x;
      const hw = sampleHalfW(t);
      const bankProf: Array<[number, number, number]> = [
        [-hw - 1.15, -0.04, 0],
        [-hw - 0.15, -0.42, 0.25],
        [hw + 0.15, -0.42, 0.75],
        [hw + 1.15, -0.04, 1],
      ];
      bankProf.forEach(([o, y, u]) => {
        mudVerts.push(p.x + nx * o, y, p.z + nz * o);
        mudUvs.push(u, t * uvScale);
      });
      watVerts.push(p.x - nx * (hw + 0.28), -0.038, p.z - nz * (hw + 0.28));
      watVerts.push(p.x + nx * (hw + 0.28), -0.038, p.z + nz * (hw + 0.28));
      watUvs.push(0, t * uvScale, 1, t * uvScale);
    }
    for (let i = 0; i < segs; i++) {
      const mr = i * 4;
      for (let j = 0; j < 3; j++) {
        const a = mr + j;
        mudIdx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      }
      const wr = i * 2;
      watIdx.push(wr, wr + 1, wr + 2, wr + 1, wr + 3, wr + 2);
    }
    const bedGeo = new THREE.BufferGeometry();
    bedGeo.setAttribute('position', new THREE.Float32BufferAttribute(mudVerts, 3));
    bedGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mudUvs, 2));
    bedGeo.setIndex(mudIdx);
    bedGeo.computeVertexNormals();
    addM(root, trackGeo(bedGeo), m.mudBank, 0, 0, 0, 0, 0, 0, false, true);

    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(watVerts, 3));
    wGeo.setAttribute('uv', new THREE.Float32BufferAttribute(watUvs, 2));
    wGeo.setIndex(watIdx);
    wGeo.computeVertexNormals();
    addM(root, trackGeo(wGeo), m.pondWater, 0, 0, 0, 0, 0, 0, false, true);
    return curve;
  };

  const mainRiverCurve = buildMeanderRiver(MAIN_RIVER_ANCHORS, 150);
  const northForkCurve = buildMeanderRiver(NORTH_FORK_ANCHORS, 44);

  // Natural fractured angular boulders & companion wedging stones along riverbanks (InstancedMesh = 1 draw call)
  {
    const bankRockGeo = riverBoulderGeo.clone();
    bankRockGeo.scale(0.56, 0.44, 0.52);
    trackGeo(bankRockGeo);

    const rockPlacements: Array<[number, number, number, number, number, number]> = [];
    const collectShoreRocks = (curve: THREE.CatmullRomCurve3, anchors: ReadonlyArray<[number, number, number]>, steps: number, seed: number) => {
      const nAnch = anchors.length - 1;
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const p = curve.getPoint(t);
        const tan = curve.getTangent(t);
        const nx = -tan.z;
        const nz = tan.x;
        const scaled = t * nAnch;
        const idx = Math.min(nAnch - 1, Math.floor(scaled));
        const hw = THREE.MathUtils.lerp(anchors[idx][2], anchors[idx + 1][2], scaled - idx);
        const s = seed + i * 17.3;
        const h1 = Math.sin(s) * 43758.5453;
        const u = h1 - Math.floor(h1);
        const h2 = Math.sin(s * 1.91 + 4.2) * 43758.5453;
        const v = h2 - Math.floor(h2);
        const side = i % 2 === 0 ? 1 : -1;
        const rx = p.x + nx * side * (hw + 0.28 + u * 0.6);
        const rz = p.z + nz * side * (hw + 0.28 + u * 0.6);
        // Keep clear of bridge, irrigation weir, irrigation mouths & plunge pool rim stacks
        if (Math.abs(rx - 21.2) < 3.4 && rz > 35.0 && rz < 46.0) continue;
        if (Math.hypot(rx + 3.2, rz + 62.0) < 2.4) continue;
        if (Math.hypot(rx - 7.4, rz - 35.2) < 1.8) continue;
        if (Math.hypot(rx + 63.4, rz + 11.5) < 1.8) continue;
        if (Math.hypot(rx - 12.0, rz + 66.0) < 6.4) continue;
        const sc = 0.7 + u * 0.9;
        rockPlacements.push([rx, rz, sc, u * Math.PI * 2, i, -0.06]);
        // Cluster a smaller angular companion stone wedged beside larger shore boulders
        if (i % 3 === 0) {
          const ang = v * Math.PI * 2;
          rockPlacements.push([
            rx + Math.cos(ang) * (sc * 0.42),
            rz + Math.sin(ang) * (sc * 0.42),
            sc * 0.56,
            (u + v) * Math.PI,
            i + 7,
            -0.09,
          ]);
        }
      }
    };
    collectShoreRocks(mainRiverCurve, MAIN_RIVER_ANCHORS, 130, 101);
    collectShoreRocks(northForkCurve, NORTH_FORK_ANCHORS, 38, 509);

    const imRiverRocks = new THREE.InstancedMesh(bankRockGeo, dryRockMat, rockPlacements.length);
    const rDummy = new THREE.Object3D();
    rockPlacements.forEach(([rx, rz, sc, ry, idx, baseY], i) => {
      rDummy.position.set(rx, baseY, rz);
      rDummy.rotation.set(((idx % 3) - 1) * 0.16, ry, (((idx + 1) % 3) - 1) * 0.14);
      rDummy.scale.set(sc * (0.88 + (idx % 3) * 0.18), sc * (0.78 + (idx % 2) * 0.2), sc * (0.95 + ((idx + 1) % 3) * 0.12));
      rDummy.updateMatrix();
      imRiverRocks.setMatrixAt(i, rDummy.matrix);
    });
    imRiverRocks.castShadow = true;
    imRiverRocks.receiveShadow = true;
    imRiverRocks.instanceMatrix.needsUpdate = true;
    imRiverRocks.computeBoundingSphere();
    if (imRiverRocks.boundingSphere) imRiverRocks.boundingSphere.radius += 2.2;
    imRiverRocks.frustumCulled = true;
    root.add(imRiverRocks);

    const solidRocks: CircleCollider[] = [];
    const stepRocks: RockSurfaceSpec[] = [];
    rockPlacements.forEach(([rx, rz, sc, , , baseY]) => {
      if (sc >= 1.08) {
        solidRocks.push({ x: rx, z: rz, r: 0.44 * sc });
      } else {
        stepRocks.push({ x: rx, z: rz, r: 0.52 * sc, topY: baseY + 0.22 * sc });
      }
    });
    registerCircleColliders(solidRocks);
    registerRockSurfaces(stepRocks);
  }

  // -------------------------------------------------------------------------
  // 3. ZONE 2 — SAUNG SAWAH (West Raised Embankment overlooking paddies)
  // -------------------------------------------------------------------------
  const saungZone = new THREE.Group();
  saungZone.position.set(-8.4, 0, -1.2);
  saungZone.rotation.y = 0.32;
  root.add(saungZone);

  const saungMoundShape = new THREE.Shape();
  saungMoundShape.absellipse(0, 0, 5.2, 3.85, 0, Math.PI * 2, false, 0);
  const saungMoundGeo = trackGeo(
    new THREE.ExtrudeGeometry(saungMoundShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.52,
      bevelSegments: 4,
    }),
  );
  addM(saungZone, saungMoundGeo, m.yardEarth, 0, -0.22, 0.4, Math.PI / 2, 0, 0, false, true);

  const deckW = 4.6;
  const deckD = 3.2;
  const deckY = 0.62;
  const postPositions: Array<[number, number]> = [
    [-deckW * 0.45, -deckD * 0.44],
    [deckW * 0.45, -deckD * 0.44],
    [-deckW * 0.45, deckD * 0.44],
    [deckW * 0.45, deckD * 0.44],
  ];
  postPositions.forEach(([px, pz]) => {
    const st = addM(saungZone, trackGeo(new THREE.SphereGeometry(0.24, 14, 10)), m.riverStone, px, 0.06, pz);
    st.scale.set(1.15, 0.52, 1.15);
    addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.095, 0.115, 3.05, 14)), m.woodAged, px, 1.54, pz);
  });
  {
    const cosS = Math.cos(0.32);
    const sinS = Math.sin(0.32);
    registerCircleColliders(
      postPositions.map(([px, pz]) => ({
        x: -8.4 + px * cosS + pz * sinS,
        z: -1.2 - px * sinS + pz * cosS,
        r: 0.16,
      })),
    );
  }
  ([-deckD * 0.44, deckD * 0.44] as const).forEach((pz) => {
    addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.075, 0.075, deckW + 0.3, 12)), m.woodDark, 0, deckY - 0.1, pz, 0, 0, Math.PI / 2);
  });
  ([-deckW * 0.45, deckW * 0.45] as const).forEach((px) => {
    addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.075, 0.075, deckD + 0.3, 12)), m.woodDark, px, deckY - 0.1, 0, Math.PI / 2, 0, 0);
  });
  for (let i = 0; i < 22; i++) {
    const z = -deckD * 0.46 + (i / 21) * deckD * 0.92;
    addM(saungZone, trackGeo(new THREE.CapsuleGeometry(0.052, deckW - 0.08, 3, 8)), m.bambooPole, 0, deckY, z, 0, 0, Math.PI / 2);
  }
  addM(saungZone, trackGeo(new THREE.PlaneGeometry(2.8, 1.75)), m.pandanMat, 0, deckY + 0.056, -0.15, -Math.PI / 2, 0, 0, false, true);
  addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.042, 0.042, deckW * 0.9, 10)), m.bambooPole, 0, deckY + 0.56, -deckD * 0.44, 0, 0, Math.PI / 2);
  for (let p = -3; p <= 3; p++) {
    addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8)), m.bambooPole, p * 0.62, deckY + 0.28, -deckD * 0.44);
  }
  ([-deckW * 0.45, deckW * 0.45] as const).forEach((px) => {
    addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.04, 0.04, deckD * 0.88, 10)), m.bambooPole, px, deckY + 0.56, 0, Math.PI / 2, 0, 0);
  });
  ([-0.48, 0.48] as const).forEach((lx) => {
    const rail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.02, deckD * 0.44 + 0.92),
      new THREE.Vector3(lx, deckY, deckD * 0.44 + 0.08),
    ]);
    addM(saungZone, trackGeo(new THREE.TubeGeometry(rail, 10, 0.045, 8, false)), m.woodWarm);
  });
  for (let s = 0; s < 3; s++) {
    const t = (s + 0.55) / 3.1;
    addM(saungZone, trackGeo(new THREE.CapsuleGeometry(0.036, 0.92, 3, 8)), m.bambooPole, 0, 0.04 + t * (deckY - 0.04), deckD * 0.44 + 0.92 - t * 0.84, 0, 0, Math.PI / 2);
  }
  postPositions.forEach(([px, pz]) => {
    const dirX = px > 0 ? -1 : 1;
    const br = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 2.25, pz),
      new THREE.Vector3(px + dirX * 0.55, 2.95, pz),
    ]);
    addM(saungZone, trackGeo(new THREE.TubeGeometry(br, 6, 0.038, 8, false)), m.woodDark);
  });
  ([-deckD * 0.44, deckD * 0.44] as const).forEach((pz) => {
    addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.068, 0.068, deckW + 0.45, 12)), m.woodDark, 0, 3.04, pz, 0, 0, Math.PI / 2);
  });
  ([-deckW * 0.45, deckW * 0.45] as const).forEach((px) => {
    addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.068, 0.068, deckD + 0.45, 12)), m.woodDark, px, 3.04, 0, Math.PI / 2, 0, 0);
  });

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.65, -0.15);
  roofShape.quadraticCurveTo(-1.05, 0.65, 0, 1.95);
  roofShape.quadraticCurveTo(1.05, 0.65, 2.65, -0.15);
  roofShape.lineTo(2.42, -0.28);
  roofShape.quadraticCurveTo(0.95, 0.42, 0, 1.56);
  roofShape.quadraticCurveTo(-0.95, 0.42, -2.42, -0.28);
  roofShape.closePath();
  const saungRoofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, { depth: 5.75, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3 }),
  );
  saungRoofGeo.center();
  addM(saungZone, saungRoofGeo, m.rumbiaThatch, 0, 3.85, 0, 0, Math.PI / 2, 0);
  addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 5.95, 12)), m.bambooPole, 0, 4.94, 0, 0, 0, Math.PI / 2);
  addM(saungZone, trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 5.9, 10)), m.zincTrim, 0, 5.01, 0, 0, 0, Math.PI / 2);

  const saungLantern = new THREE.Group();
  saungLantern.position.set(1.9, 2.95, 1.2);
  saungZone.add(saungLantern);
  addM(saungLantern, trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 8)), m.woodDark, 0, -0.18, 0);
  const lampShadeGeo = trackGeo(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.04, 0.08),
      new THREE.Vector2(0.14, 0.02),
      new THREE.Vector2(0.16, -0.08),
      new THREE.Vector2(0.11, -0.16),
      new THREE.Vector2(0.0, -0.16),
    ], 14),
  );
  addM(saungLantern, lampShadeGeo, m.rattanShade, 0, -0.44, 0);
  addM(saungLantern, trackGeo(new THREE.SphereGeometry(0.065, 10, 8)), m.lanternGlow, 0, -0.48, 0);
  const saungLight = lightPool.register(saungLantern, 0xffb554, 1.2, 11, 1.4, 0, -0.58, 0);

  // -------------------------------------------------------------------------
  // 4. RAISED VILLAGE TERRACE PLATEAU (East side sealing out paddy water!)
  //    Hosts the grand walk-in Rumah Desa Besar (x = +17.8, z = -2.5)
  // -------------------------------------------------------------------------
  const plateauShape = new THREE.Shape();
  plateauShape.moveTo(7.4, -8.3);
  plateauShape.lineTo(33.5, -8.3);
  plateauShape.quadraticCurveTo(35.5, -8.3, 35.5, -6.5);
  plateauShape.lineTo(35.5, 26.5);
  plateauShape.quadraticCurveTo(35.5, 28.5, 33.5, 28.5);
  plateauShape.lineTo(7.6, 28.5);
  plateauShape.quadraticCurveTo(6.2, 28.5, 6.2, 26.5);
  plateauShape.lineTo(6.2, -6.5);
  plateauShape.quadraticCurveTo(6.2, -8.3, 7.4, -8.3);
  const plateauGeo = trackGeo(
    new THREE.ExtrudeGeometry(plateauShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.55,
      bevelSegments: 3,
    }),
  );
  // Top face sits at y = -0.01 so house plinth sits flush on dry ground
  addM(root, plateauGeo, m.yardEarth, 0, -0.07, 0, Math.PI / 2, 0, 0, false, true);

  // Lush grassy lawn covering the extended front yard (elevated cleanly above plateauGeo top y = -0.01 to prevent Z-fighting)
  addM(root, trackGeo(new THREE.PlaneGeometry(28.0, 16.5)), m.grassField, 20.8, 0.004, 19.5, -Math.PI / 2, 0, 0, false, true);

  // Lush grassy border trim framing back edge & west corner of village yard
  addM(root, trackGeo(new THREE.PlaneGeometry(23.5, 3.6)), m.grassField, 18.4, 0.004, -7.2, -Math.PI / 2, 0, 0, false, true);

  // -------------------------------------------------------------------------
  // 5. ZONE 3 — GRAND WALK-IN RUMAH DESA BESAR (x = +17.8, z = -2.5)
  //    4 Real Connected Interior Rooms: Ruang Tamu, Ruang Makan, Kamar Tidur, Toilet
  // -------------------------------------------------------------------------
  const rumahBesar = buildRumahBesar(m, maxAniso, trackGeo, trackMat, trackTex, lightPool);
  rumahBesar.group.position.set(17.8, 0, -2.5);
  root.add(rumahBesar.group);

  // Modern 2-story Rumah Bayu (treehouse), giant integrated tree & Studio ERBEA north of Kebun Melon
  const bayuStudio = buildRumahBayuAndStudio(m, maxAniso, trackGeo, trackMat, trackTex, lightPool);
  root.add(bayuStudio.group);

  // Rumah Cek Dan, Dek Dun & Budi west of unripe green rice fields + parked bicycle, NMax, Vario 160 & Fazzio Pink
  const cekDanHouse = buildRumahCekDan(m, maxAniso, trackGeo, trackMat, trackTex, lightPool);
  root.add(cekDanHouse.group);

  setElevatedStructureSampler((x, z, curY) => {
    const bayuY = sampleBayuAndStudioGroundY(x, z, curY);
    if (bayuY !== null) return bayuY;
    return sampleCekDanHouseGroundY(x, z, curY);
  });

  // Connecting village road: Rumah Desa front yard -> east edge -> north past canal/kebun -> Rumah Bayu & Studio ERBEA
  {
    const bayuRoadPts: THREE.Vector3[] = [
      new THREE.Vector3(25.4, 0.02, 2.2),
      new THREE.Vector3(31.8, 0.02, 2.2),
      new THREE.Vector3(37.45, 0.025, 2.0),
      new THREE.Vector3(37.55, 0.03, -6.5),
      new THREE.Vector3(37.55, 0.03, -18.0),
      new THREE.Vector3(37.55, 0.03, -32.0),
      new THREE.Vector3(37.55, 0.03, -44.0),
      new THREE.Vector3(38.0, 0.028, -46.8),
      new THREE.Vector3(39.4, 0.022, -47.2),
    ];
    const brCurve = new THREE.CatmullRomCurve3(bayuRoadPts);
    const brSegs = 68;
    const brHalfW = 0.64;
    const brVerts: number[] = [];
    const brUvs: number[] = [];
    const brIdx: number[] = [];
    for (let i = 0; i <= brSegs; i++) {
      const t = i / brSegs;
      const pt = brCurve.getPoint(t);
      const tan = brCurve.getTangent(t);
      const nx = -tan.z;
      const nz = tan.x;
      brVerts.push(pt.x - nx * (brHalfW + 0.14), pt.y - 0.02, pt.z - nz * (brHalfW + 0.14));
      brUvs.push(0.0, t * 25);
      brVerts.push(pt.x - nx * brHalfW, pt.y, pt.z - nz * brHalfW);
      brUvs.push(0.18, t * 25);
      brVerts.push(pt.x + nx * brHalfW, pt.y, pt.z + nz * brHalfW);
      brUvs.push(0.82, t * 25);
      brVerts.push(pt.x + nx * (brHalfW + 0.14), pt.y - 0.02, pt.z + nz * (brHalfW + 0.14));
      brUvs.push(1.0, t * 25);
    }
    for (let i = 0; i < brSegs; i++) {
      const row = i * 4;
      for (let c = 0; c < 3; c++) {
        const a = row + c;
        const b = a + 1;
        const d = row + 4 + c;
        const e = d + 1;
        brIdx.push(a, b, d, b, e, d);
      }
    }
    const brGeo = trackGeo(new THREE.BufferGeometry());
    brGeo.setAttribute('position', new THREE.Float32BufferAttribute(brVerts, 3));
    brGeo.setAttribute('uv', new THREE.Float32BufferAttribute(brUvs, 2));
    brGeo.setIndex(brIdx);
    brGeo.computeVertexNormals();
    const brMesh = new THREE.Mesh(brGeo, m.cobblePath);
    brMesh.receiveShadow = true;
    root.add(brMesh);
    // Walkable curb strip keeping corridor solid and slightly dry above canal rim
    registerSolidSurfaces([
      { minX: 36.9, maxX: 38.2, minZ: -47.8, maxZ: 2.8, topY: 0.03 },
      { minX: 25.0, maxX: 38.2, minZ: 1.5, maxZ: 2.9, topY: 0.02 },
    ]);
  }

  // Connecting village road: Rumah Cek Dan front parking plaza -> south edge of sawah hijau -> main village road
  {
    const westRoadPts: THREE.Vector3[] = [
      new THREE.Vector3(-66.0, 0.022, 20.3),
      new THREE.Vector3(-66.0, 0.022, 24.4),
      new THREE.Vector3(-56.0, 0.024, 25.2),
      new THREE.Vector3(-34.0, 0.024, 25.2),
      new THREE.Vector3(-12.0, 0.024, 25.2),
      new THREE.Vector3(6.5, 0.022, 25.0),
      new THREE.Vector3(18.5, 0.022, 26.8),
    ];
    const wrCurve = new THREE.CatmullRomCurve3(westRoadPts);
    const wrSegs = 68;
    const wrHalfW = 0.72;
    const wrVerts: number[] = [];
    const wrUvs: number[] = [];
    const wrIdx: number[] = [];
    for (let i = 0; i <= wrSegs; i++) {
      const t = i / wrSegs;
      const pt = wrCurve.getPoint(t);
      const tan = wrCurve.getTangent(t);
      const nx = -tan.z;
      const nz = tan.x;
      wrVerts.push(pt.x - nx * (wrHalfW + 0.16), pt.y - 0.02, pt.z - nz * (wrHalfW + 0.16));
      wrUvs.push(0.0, t * 28);
      wrVerts.push(pt.x - nx * wrHalfW, pt.y, pt.z - nz * wrHalfW);
      wrUvs.push(0.18, t * 28);
      wrVerts.push(pt.x + nx * wrHalfW, pt.y, pt.z + nz * wrHalfW);
      wrUvs.push(0.82, t * 28);
      wrVerts.push(pt.x + nx * (wrHalfW + 0.16), pt.y - 0.02, pt.z + nz * (wrHalfW + 0.16));
      wrUvs.push(1.0, t * 28);
    }
    for (let i = 0; i < wrSegs; i++) {
      const row = i * 4;
      for (let c = 0; c < 3; c++) {
        const a = row + c;
        const b = a + 1;
        const d = row + 4 + c;
        const e = d + 1;
        wrIdx.push(a, b, d, b, e, d);
      }
    }
    const wrGeo = trackGeo(new THREE.BufferGeometry());
    wrGeo.setAttribute('position', new THREE.Float32BufferAttribute(wrVerts, 3));
    wrGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wrUvs, 2));
    wrGeo.setIndex(wrIdx);
    wrGeo.computeVertexNormals();
    const wrMesh = new THREE.Mesh(wrGeo, m.cobblePath);
    wrMesh.receiveShadow = true;
    root.add(wrMesh);
    registerSolidSurfaces([
      { minX: -67.0, maxX: 19.0, minZ: 24.4, maxZ: 26.0, topY: 0.024 },
      { minX: -67.0, maxX: -65.0, minZ: 19.8, maxZ: 25.4, topY: 0.024 },
    ]);
  }

  registerClimbableTargets([
    {
      id: 'roof_rumah_besar',
      kind: 'roof',
      label: 'Atap Rumah Desa',
      x: 17.8,
      z: -1.65,
      topY: 7.06,
      radius: 7.4,
      landX: 17.8,
      landZ: -1.65,
      landY: 7.06,
    },
    {
      id: 'roof_saung',
      kind: 'roof',
      label: 'Atap Saung Sawah',
      x: -8.4,
      z: -1.2,
      topY: 5.05,
      radius: 2.8,
      landX: -8.4,
      landZ: -1.2,
      landY: 5.05,
    },
  ]);

  // Neat stepping stone walkway curving smoothly from bridge end straight to the double front doors (21.3, 5.8)
  const yardWalkPts: Array<[number, number]> = [
    [13.4, 3.3], [14.5, 4.1], [15.5, 5.0], [16.5, 5.85], [17.7, 6.45],
    [18.9, 6.7], [20.1, 6.6], [21.0, 6.1], [21.3, 5.45],
  ];
  yardWalkPts.forEach(([sx, sz], si) => {
    const st = addM(root, trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.045, 12)), m.cobblePath, sx, 0.012, sz, 0, si * 0.25, 0, false, true);
    st.scale.set(1.12, 1, 0.78);
  });
  registerSteppingStones(yardWalkPts.map(([sx, sz]) => ({ x: sx, z: sz, r: 0.48 })));

  // Low bamboo yard fence neatly framing the west edge of the front yard
  for (let i = 0; i < 3; i++) {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.048, 0.055, 1.05, 8)), m.bambooPole, 8.2, 0.5, 5.6 + i * 1.3);
  }
  ([0.38, 0.78] as const).forEach((ry) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 3.0, 8)), m.bambooPole, 8.2, ry, 6.9, Math.PI / 2, 0, 0);
  });

  // -------------------------------------------------------------------------
  // JALAN KELUAR DESA (Scenic Country Road Exiting Village Through South Pass)
  // Connects front yard (x = 21.3, z = 6.2) straight out between the smoothed hills
  // -------------------------------------------------------------------------
  const roadWidth = 2.4;
  const roadPts: THREE.Vector3[] = [
    new THREE.Vector3(21.3, 0.02, 6.2),
    new THREE.Vector3(21.3, 0.02, 15.0),
    new THREE.Vector3(21.2, 0.024, 26.0),
    new THREE.Vector3(21.2, 0.06, 35.8),
    new THREE.Vector3(21.2, 0.74, 40.5), // Arches cleanly over the South River Bridge
    new THREE.Vector3(21.2, 0.062, 45.2),
    new THREE.Vector3(21.2, 0.062, 50.6), // Connects flush to Pangkalan ERBEA apron entrance
  ];
  const roadCurve = new THREE.CatmullRomCurve3(roadPts);
  const roadSegments = 56;
  const roadVerts: number[] = [];
  const roadUvs: number[] = [];
  const roadIndices: number[] = [];

  for (let i = 0; i <= roadSegments; i++) {
    const t = i / roadSegments;
    const pt = roadCurve.getPoint(t);
    const tan = roadCurve.getTangent(t);
    const nx = -tan.z;
    const nz = tan.x;
    const hw = roadWidth * 0.5;

    // 4 cross-section vertices: left shoulder, left edge, right edge, right shoulder
    roadVerts.push(pt.x - nx * (hw + 0.55), pt.y - 0.015, pt.z - nz * (hw + 0.55));
    roadUvs.push(0.0, t * 14);

    roadVerts.push(pt.x - nx * hw, pt.y, pt.z - nz * hw);
    roadUvs.push(0.18, t * 14);

    roadVerts.push(pt.x + nx * hw, pt.y, pt.z + nz * hw);
    roadUvs.push(0.82, t * 14);

    roadVerts.push(pt.x + nx * (hw + 0.55), pt.y - 0.015, pt.z + nz * (hw + 0.55));
    roadUvs.push(1.0, t * 14);
  }

  for (let i = 0; i < roadSegments; i++) {
    const row = i * 4;
    for (let c = 0; c < 3; c++) {
      const a = row + c;
      const b = a + 1;
      const d = row + 4 + c;
      const e = d + 1;
      roadIndices.push(a, b, d, b, e, d);
    }
  }

  const roadGeo = trackGeo(new THREE.BufferGeometry());
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(roadGeo, m.cobblePath);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // Jembatan Sungai Desa (Stone abutments, arched timber deck & side railings at x = 21.2, z = 40.5)
  {
    const sBridge = new THREE.Group();
    sBridge.name = 'JembatanSungaiDesa';
    root.add(sBridge);
    // Stone bank abutments
    ([35.7, 45.3] as const).forEach((az) => {
      addM(sBridge, trackGeo(new THREE.BoxGeometry(3.8, 0.72, 1.05)), m.riverStone, 21.2, -0.08, az, 0, 0, 0, true, true);
    });
    // Arched side timber girders & deck planks
    ([-1.65, 1.65] as const).forEach((ox) => {
      const beamPts = [
        new THREE.Vector3(21.2 + ox, 0.02, 35.8),
        new THREE.Vector3(21.2 + ox, 0.56, 38.2),
        new THREE.Vector3(21.2 + ox, 0.7, 40.5),
        new THREE.Vector3(21.2 + ox, 0.56, 42.8),
        new THREE.Vector3(21.2 + ox, 0.02, 45.2),
      ];
      addM(sBridge, trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beamPts), 16, 0.095, 8, false)), m.woodDark);
      const railPts = beamPts.map((pt) => new THREE.Vector3(pt.x, pt.y + 0.88, pt.z));
      addM(sBridge, trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 16, 0.06, 8, false)), m.woodWarm);
      [36.2, 38.3, 40.5, 42.7, 44.8].forEach((pz) => {
        const archY = 0.06 + Math.sin(((pz - 35.8) / 9.4) * Math.PI) * 0.68;
        addM(sBridge, trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.92, 8)), m.woodDark, 21.2 + ox, archY + 0.42, pz);
      });
    });
    for (let k = 0; k < 20; k++) {
      const t = k / 19;
      const pz = THREE.MathUtils.lerp(36.0, 45.0, t);
      const archY = 0.03 + Math.sin(((pz - 35.8) / 9.4) * Math.PI) * 0.68;
      addM(sBridge, trackGeo(new THREE.BoxGeometry(3.25, 0.08, 0.34)), m.woodFurniture, 21.2, archY, pz, 0, 0, 0, true, true);
    }
    registerBoxColliders([
      { minX: 21.2 - 1.75, maxX: 21.2 - 1.54, minZ: 35.8, maxZ: 45.2 },
      { minX: 21.2 + 1.54, maxX: 21.2 + 1.75, minZ: 35.8, maxZ: 45.2 },
    ]);
  }

  // Roadside Wooden Direction Signpost (x = 22.8, z = 10.5)
  const signGroup = new THREE.Group();
  signGroup.position.set(22.8, 0.0, 10.5);
  signGroup.rotation.y = -0.15;
  root.add(signGroup);
  registerCircleColliders([{ x: 22.8, z: 10.5, r: 0.18 }]);

  const signPostGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 2.3, 8));
  const signPost = new THREE.Mesh(signPostGeo, m.woodDark);
  signPost.position.set(0, 1.15, 0);
  signPost.castShadow = true;
  signGroup.add(signPost);

  // Direction plank 1 (Pointing South: JALAN KELUAR DESA / ARAH KOTA)
  const plankGeo = trackGeo(new THREE.BoxGeometry(1.2, 0.32, 0.04));
  const plank1 = new THREE.Mesh(plankGeo, m.woodFurniture);
  plank1.position.set(0.48, 1.75, 0.02);
  plank1.castShadow = true;
  signGroup.add(plank1);

  const plankCanvas1 = document.createElement('canvas');
  plankCanvas1.width = 512;
  plankCanvas1.height = 160;
  const pCtx1 = plankCanvas1.getContext('2d')!;
  pCtx1.fillStyle = '#45321f';
  pCtx1.fillRect(0, 0, 512, 160);
  pCtx1.fillStyle = '#2d1e11';
  pCtx1.fillRect(6, 6, 500, 148);
  pCtx1.fillStyle = '#f8ecd4';
  pCtx1.font = 'bold 34px sans-serif';
  pCtx1.textAlign = 'center';
  pCtx1.textBaseline = 'middle';
  pCtx1.fillText('JALAN KELUAR DESA', 256, 56);
  pCtx1.fillStyle = '#d4af37';
  pCtx1.font = 'bold 26px sans-serif';
  pCtx1.fillText('>>> ARAH KOTA >>>', 256, 108);

  const plankTex1 = trackTex(new THREE.CanvasTexture(plankCanvas1));
  plankTex1.anisotropy = maxAniso;
  const plankMat1 = trackMat(
    new THREE.MeshStandardMaterial({
      map: plankTex1,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const label1 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.16, 0.28)), plankMat1);
  label1.position.set(0.48, 1.75, 0.045);
  signGroup.add(label1);

  // Direction plank 2 (Pointing North: RUMAH DESA & SAWAH ASRI)
  const plank2 = new THREE.Mesh(plankGeo, m.woodFurniture);
  plank2.position.set(-0.48, 1.35, -0.02);
  plank2.castShadow = true;
  signGroup.add(plank2);

  const plankCanvas2 = document.createElement('canvas');
  plankCanvas2.width = 512;
  plankCanvas2.height = 160;
  const pCtx2 = plankCanvas2.getContext('2d')!;
  pCtx2.fillStyle = '#45321f';
  pCtx2.fillRect(0, 0, 512, 160);
  pCtx2.fillStyle = '#2d1e11';
  pCtx2.fillRect(6, 6, 500, 148);
  pCtx2.fillStyle = '#f8ecd4';
  pCtx2.font = 'bold 34px sans-serif';
  pCtx2.textAlign = 'center';
  pCtx2.textBaseline = 'middle';
  pCtx2.fillText('<<< RUMAH DESA', 256, 56);
  pCtx2.fillStyle = '#86efac';
  pCtx2.font = 'bold 26px sans-serif';
  pCtx2.fillText('SAWAH & KEBUN TANI', 256, 108);

  const plankTex2 = trackTex(new THREE.CanvasTexture(plankCanvas2));
  plankTex2.anisotropy = maxAniso;
  const plankMat2 = trackMat(
    new THREE.MeshStandardMaterial({
      map: plankTex2,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const label2 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.16, 0.28)), plankMat2);
  label2.position.set(-0.48, 1.35, -0.045);
  label2.rotation.y = Math.PI;
  signGroup.add(label2);

  // Roadside rustic wooden guide posts marking the road outside the river bridge
  const guidePostGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.95, 8));
  [18, 26, 34, 48, 56].forEach((gz, gidx) => {
    const gy = 0.01 + ((gz - 18) / 40) * 0.07;
    // Left marker
    const gPostL = new THREE.Mesh(guidePostGeo, m.woodDark);
    gPostL.position.set(19.65, gy + 0.45, gz);
    gPostL.castShadow = true;
    root.add(gPostL);

    // Right marker
    const gPostR = new THREE.Mesh(guidePostGeo, m.woodDark);
    const rZ = gz + (gidx % 2 === 0 ? 0.8 : -0.8);
    gPostR.position.set(22.75, gy + 0.45, rZ);
    gPostR.castShadow = true;
    root.add(gPostR);
    registerCircleColliders([
      { x: 19.65, z: gz, r: 0.14 },
      { x: 22.75, z: rZ, r: 0.14 },
    ]);
  });

  // -------------------------------------------------------------------------
  // 6. EXTERIOR YARD LAMP POSTS (Front, Left Side, Right Side, Back!)
  //    Illuminate characters clearly around Rumah Desa Besar at Sore & Malam.
  // -------------------------------------------------------------------------
  const lampPostIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.42, metalness: 0.72 }),
  );
  const lampPostCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x33302c, roughness: 0.36, metalness: 0.65 }),
  );
  const lampHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: m.bokehTex,
      color: 0xffcf80,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  // Reusable sculpted lamp post geometries (bottom-center pivot at y = 0)
  const lampBaseGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 10));
  const lampCollarGeo = trackGeo(new THREE.TorusGeometry(0.085, 0.02, 8, 16));
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.068, 2.85, 12));
  const lampGlobeGeo = trackGeo(new THREE.SphereGeometry(0.18, 16, 12));
  const lampRimGeo = trackGeo(new THREE.TorusGeometry(0.21, 0.022, 8, 18));
  const lampCapGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.2),
        new THREE.Vector2(0.05, 0.16),
        new THREE.Vector2(0.15, 0.08),
        new THREE.Vector2(0.32, -0.02),
        new THREE.Vector2(0.34, -0.05),
        new THREE.Vector2(0.24, -0.03),
      ],
      16,
    ),
  );

  const yardLampLights: Array<{ intensity: number }> = [];
  const yardLampCoords: Array<[number, number, number]> = [
    [13.8, 0.0, 7.1],    // Depan kiri (path & stepping stones)
    [23.8, 0.0, 7.1],    // Depan kanan (front door approach & steps)
    [9.2, 0.0, -1.6],    // Samping kiri (west side wall, clear of bridge & tree)
    [26.9, 0.0, -0.4],   // Samping kanan (east side wall, clear of tree)
    [14.2, 0.0, -8.15],  // Belakang kiri (north wall behind Kamar Tidur / Toilet)
    [22.6, 0.0, -8.15],  // Belakang kanan (north wall behind Ruang Makan)
  ];

  yardLampCoords.forEach(([lx, ly, lz]) => {
    const post = new THREE.Group();
    post.name = 'TiangLampuTaman';
    post.position.set(lx, ly, lz);
    root.add(post);

    // Stone footing + wrought-iron tapered pole + decorative collars
    addM(post, lampBaseGeo, m.plasterPlinth, 0, 0.14, 0, 0, 0, 0, true, true);
    addM(post, lampPoleGeo, lampPostIronMat, 0, 1.56, 0, 0, 0, 0, true, true);
    addM(post, lampCollarGeo, lampPostCapMat, 0, 0.34, 0, Math.PI / 2, 0, 0, false, false);
    addM(post, lampCollarGeo, lampPostCapMat, 0, 2.74, 0, Math.PI / 2, 0, 0, false, false);

    // Warm frosted globe + protective rim + pagoda cap
    addM(post, lampRimGeo, lampPostCapMat, 0, 2.94, 0, Math.PI / 2, 0, 0, false, false);
    addM(post, lampGlobeGeo, m.lanternGlow, 0, 3.06, 0, 0, 0, 0, false, false);
    addM(post, lampCapGeo, lampPostCapMat, 0, 3.24, 0, 0, 0, 0, false, false);

    // Soft additive halo bloom visible at Sore & Malam
    const halo = new THREE.Sprite(lampHaloMat);
    halo.scale.set(2.35, 2.35, 1);
    halo.position.set(0, 3.06, 0);
    post.add(halo);

    // Warm downward-outward yard pool illumination (pooled to avoid shader bloat)
    const pLight = lightPool.register(post, 0xffcb7a, 0.0, 18.0, 1.32, 0, 2.96, 0);
    yardLampLights.push(pLight);
  });

  // -------------------------------------------------------------------------
  // 7. UNIFIED INSTANCED RICE FIELDS (Green South/West + Golden North)
  //    Root-locked GPU wind shader — zero breathing, strictly excluded from mounds/paths/dikes!
  // -------------------------------------------------------------------------
  const isNearMainPath = (x: number, z: number, margin: number) => {
    let approxCenterX: number;
    if (z >= 0) {
      approxCenterX = THREE.MathUtils.lerp(0.0, -0.22, Math.min(1, z / 16));
    } else if (z >= -7.5) {
      approxCenterX = THREE.MathUtils.lerp(0.0, 0.24, Math.min(1, Math.abs(z) / 7.5));
    } else if (z >= -16) {
      approxCenterX = THREE.MathUtils.lerp(0.24, -0.35, Math.min(1, (Math.abs(z) - 7.5) / 8.5));
    } else {
      approxCenterX = THREE.MathUtils.lerp(-0.35, 0.6, Math.min(1, (Math.abs(z) - 16) / 24));
    }
    return Math.abs(x - approxCenterX) < pathWidth * 0.5 + margin;
  };

  const getStreamCenterX = (z: number) => {
    if (z >= -16) return THREE.MathUtils.lerp(-3.9, -2.9, Math.min(1, Math.max(0, (-8.2 - z) / 7.8)));
    if (z >= -25) return THREE.MathUtils.lerp(-2.9, -4.2, Math.min(1, (-16 - z) / 9.0));
    if (z >= -34) return THREE.MathUtils.lerp(-4.2, -3.2, Math.min(1, (-25 - z) / 9.0));
    return -3.2;
  };

  const isExcludedGreen = (x: number, z: number) => {
    if (isNearMainPath(x, z, 0.85)) return true;
    if (isNearRiverOrWaterfall(x, z, 0.9)) return true;
    // West stepping stones to Saung Sawah
    if (x > -7.6 && x < -0.5 && z > 0.35 && z < 3.05) return true;
    // Bamboo footbridge + bridge drainage ditch + east stepping stones
    if (x > 2.25 && x < 5.75 && z > -10.5 && z < 25.0) return true;
    if (x > 0.5 && x < 12.8 && Math.abs(z - 2.85) < 1.35) return true;
    // Saung embankment
    if (Math.hypot((x + 8.4) / 6.0, (z + 1.2) / 4.6) < 1.0) return true;
    // Village terrace plateau (grand walk-in Rumah Desa Besar & spacious smooth front yard)
    if (x > 5.4 && z > -9.1 && z < 29.0) return true;
    // Dedicated dense nursery bed (persemaian bibit padi) rectangle near Saung
    if (x > -18.2 && x < -12.6 && z > 3.2 && z < 7.1) return true;
    // Actual sawah bunds dividing green plots
    if (Math.abs(z + 8.2) < 0.85 || Math.abs(z - 8.0) < 0.85 || Math.abs(z - 24.2) < 0.85 || Math.abs(x + 24.5) < 0.85 || Math.abs(x + 54.5) < 0.85) return true;
    return false;
  };

  const isExcludedGold = (x: number, z: number) => {
    if (isNearMainPath(x, z, 0.92)) return true;
    if (isNearRiverOrWaterfall(x, z, 0.95)) return true;
    // Terrace divider, cross-feeder & village back irrigation edge (z = -8.2..-11.2)
    if (z > -11.3) return true;
    // Winding primary north irrigation canal from weir (-62.0) down to (-8.2)
    if (z > -62.5 && z < -7.8 && Math.abs(x - getStreamCenterX(z)) < 1.55) return true;
    // East sawah-kebun edge feeder canal (x ≈ 35.8)
    if (x > 33.8) return true;
    // Telaga Minum Satwa non-circular pond & bank clearance
    if (Math.hypot((x + 28) / 6.2, (z + 8) / 5.1) < 1.0) return true;
    // Actual north sawah bunds
    if (
      Math.abs(z + 25.0) < 0.85 ||
      Math.abs(z + 42.5) < 0.85 ||
      (Math.abs(z + 45.5) < 0.85 && x < -32.0) ||
      Math.abs(z + 58.5) < 0.85 ||
      Math.abs(x + 32.5) < 0.85 ||
      Math.abs(x - 1.0) < 0.85 ||
      Math.abs(x - 34.5) < 0.85 ||
      Math.abs(x + 58.5) < 0.85
    ) return true;
    return false;
  };

  // --- Petak Persemaian Bibit Padi (Dedicated bright spring-green seedling nursery bed near Saung) ---
  addM(root, trackGeo(new THREE.BoxGeometry(5.6, 0.14, 3.8)), m.mudBank, -15.4, -0.05, 5.15, 0, 0, 0, true, true);
  registerSolidSurfaces([{ minX: -18.2, maxX: -12.6, minZ: 3.25, maxZ: 7.05, topY: 0.02 }]);
  // Subtle low bamboo border stakes framing the seedling nursery
  ([-18.1, -12.7] as const).forEach((bx) => {
    ([3.35, 6.95] as const).forEach((bz) => {
      addM(root, trackGeo(new THREE.CylinderGeometry(0.03, 0.036, 0.38, 8)), m.bambooPole, bx, 0.14, bz);
      registerCircleColliders([{ x: bx, z: bz, r: 0.1 }]);
    });
  });
  addM(root, trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 5.5, 8)), m.bambooPole, -15.4, 0.24, 3.35, 0, 0, Math.PI / 2);
  addM(root, trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 5.5, 8)), m.bambooPole, -15.4, 0.24, 6.95, 0, 0, Math.PI / 2);
  addM(root, trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 3.7, 8)), m.bambooPole, -18.1, 0.24, 5.15, Math.PI / 2, 0, 0);
  addM(root, trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 3.7, 8)), m.bambooPole, -12.7, 0.24, 5.15, Math.PI / 2, 0, 0);

  // Delicate young nursery rice sprouts (~17–22 cm tall vs 1.75 m adult character)
  const seedlingClumpGeo = createRiceClumpGeo(5, 0.2, 0.024, 0.06, 0.03, trackGeo);
  buildRiceRowFieldInstanced(
    root,
    seedlingClumpGeo,
    m.riceStalkGreen,
    [{ x0: -17.9, x1: -12.9, z0: 3.55, z1: 6.75, spacingX: 0.36, spacingZ: 0.36, scaleRange: [0.86, 1.12] }],
    0.015,
    [0x6ed442, 0x7fe24b, 0x5cc538, 0x8be954],
    undefined,
    5,
    0.08,
    0.04,
  );

  // --- Young Green Rice Plots (Bibit Padi Tanam Baris Rapi — ~33–43 cm, below knee height) ---
  const greenClumpGeo = createRiceClumpGeo(6, 0.38, 0.034, 0.12, 0.045, trackGeo);
  buildRiceRowFieldInstanced(
    root,
    greenClumpGeo,
    m.riceStalkGreen,
    [
      { x0: -23.6, x1: -2.4, z0: -7.5, z1: 7.3, spacingX: 0.76, spacingZ: 0.76, scaleRange: [0.86, 1.12] },
      { x0: -23.6, x1: -2.4, z0: 8.6, z1: 23.5, spacingX: 0.76, spacingZ: 0.76, scaleRange: [0.86, 1.12] },
      { x0: -53.5, x1: -25.4, z0: -7.4, z1: 23.5, spacingX: 1.08, spacingZ: 1.08, scaleRange: [0.88, 1.14] },
    ],
    -0.082,
    [0x46b032, 0x57c53b, 0x3b962b, 0x6ad146],
    isExcludedGreen,
    11,
    0.16,
    0.06,
  );

  // --- Golden Ripe Rice Plots (Padi Menguning Lebat — ~49–63 cm, knee height) ---
  const goldClumpGeo = createRiceClumpGeo(7, 0.56, 0.038, 0.18, 0.05, trackGeo);
  const goldField = buildRiceRowFieldInstanced(
    root,
    goldClumpGeo,
    m.riceStalkGold,
    [
      { x0: -31.6, x1: -2.2, z0: -24.4, z1: -9.0, spacingX: 0.9, spacingZ: 0.9, scaleRange: [0.88, 1.12] },
      { x0: -31.6, x1: -2.2, z0: -41.6, z1: -25.6, spacingX: 0.96, spacingZ: 0.96, scaleRange: [0.88, 1.12] },
      { x0: 1.8, x1: 33.6, z0: -24.4, z1: -9.2, spacingX: 0.9, spacingZ: 0.9, scaleRange: [0.88, 1.12] },
      { x0: 1.8, x1: 33.6, z0: -41.6, z1: -25.6, spacingX: 0.96, spacingZ: 0.96, scaleRange: [0.88, 1.12] },
      { x0: -57.5, x1: -33.4, z0: -44.6, z1: -9.2, spacingX: 1.28, spacingZ: 1.28, scaleRange: [0.9, 1.14] },
      { x0: -47.2, x1: 33.6, z0: -57.4, z1: -43.4, spacingX: 1.34, spacingZ: 1.34, scaleRange: [0.9, 1.14] },
    ],
    -0.082,
    [0xd4ad36, 0xe4c044, 0xc2962b, 0xefd054],
    isExcludedGold,
    23,
    0.18,
    0.07,
  );

  // Slender drooping golden panicle head clusters (malai padi) crowning each ripe clump
  const panClusterGeo = createRicePanicleClusterGeo(trackGeo);
  const panColors = [0xf6cc42, 0xe8b631, 0xffdb60];
  const imPanicles = new THREE.InstancedMesh(panClusterGeo, m.ricePanicleGold, goldField.coords.length);
  imPanicles.castShadow = false;
  imPanicles.receiveShadow = true;
  imPanicles.frustumCulled = true;
  const _pDummy = new THREE.Object3D();
  const _pColor = new THREE.Color();
  goldField.coords.forEach(([px, py, pz, ry, sc], idx) => {
    _pDummy.position.set(px, py + 0.44 * sc, pz);
    _pDummy.rotation.set(0, ry, 0);
    _pDummy.scale.setScalar(sc * 0.95);
    _pDummy.updateMatrix();
    imPanicles.setMatrixAt(idx, _pDummy.matrix);
    _pColor.setHex(panColors[idx % panColors.length]);
    imPanicles.setColorAt(idx, _pColor);
  });
  imPanicles.instanceMatrix.needsUpdate = true;
  if (imPanicles.instanceColor) imPanicles.instanceColor.needsUpdate = true;
  imPanicles.computeBoundingSphere();
  if (imPanicles.boundingSphere) imPanicles.boundingSphere.radius += 2.5;
  root.add(imPanicles);

  // Soft grass tufts lining the main pematang footpath edges
  const tuftGeo = createRiceBladeGeo(0.2, 0.024, 0.08, trackGeo);
  buildRiceFieldInstanced(
    root,
    tuftGeo,
    m.grassBlade,
    420,
    [-2.4, 2.4],
    [-28, 14],
    -0.02,
    [0x538c34, 0x67a340, 0x457929],
    (x, z) => isNearMainPath(x, z, -0.18) || !isNearMainPath(x, z, 0.52),
    [0.78, 1.15],
    33,
  );

  // -------------------------------------------------------------------------
  // 8. SHARED TREES, PALMS, MOUNTAINS, SUN, BOKEH, BIRDS & DUCKS
  // -------------------------------------------------------------------------
  const palms: Array<{ crown: THREE.Group }> = [];
  const canopies: Array<{ canopy: THREE.Group; phase: number }> = [];

  let palmIdx = 0;
  let treeIdx = 0;
  const addPalm = (x: number, y: number, z: number, h: number, lx: number, lz: number) => {
    const p = buildCoconutPalm(m, trackGeo, h, lx, lz);
    p.group.position.set(x, y, z);
    root.add(p.group);
    palms.push(p);
    registerCircleColliders([{ x, z, r: 0.26 }]);
    registerClimbableTargets([
      {
        id: `palm_${palmIdx++}`,
        kind: 'palm',
        label: 'Puncak Pohon Kelapa',
        x,
        z,
        topY: y + h + 0.12,
        radius: 1.45,
        landX: x + lx,
        landZ: z + lz,
        landY: y + h + 0.12,
      },
    ]);
  };
  const addTree = (x: number, y: number, z: number, sc: number, phase = 0) => {
    const t = buildTropicalTree(m, trackGeo, sc);
    t.group.position.set(x, y, z);
    root.add(t.group);
    canopies.push({ canopy: t.canopy, phase });
    registerCircleColliders([{ x, z, r: 0.3 * sc }]);
    registerClimbableTargets([
      {
        id: `trop_tree_${treeIdx++}`,
        kind: 'tree',
        label: 'Puncak Pohon Tropis',
        x,
        z,
        topY: y + 4.55 * sc,
        radius: 2.1 * sc,
        landX: x,
        landZ: z,
        landY: y + 4.55 * sc,
      },
    ]);
  };

  // Framing Saung & West Paddies (balanced for 9:16 vertical Reels)
  addPalm(-13.2, -0.05, -0.6, 7.2, 0.85, 0.25);
  addPalm(-18.2, -0.15, -18.0, 8.6, 1.0, 0.3);
  addPalm(-22.2, -0.15, -26.0, 7.4, 0.75, -0.2);
  addTree(-15.8, -0.12, -9.2, 0.96, 0.4);
  // Framing Village House (outside the grand 14m × 10.6m footprint x: 10.8..24.8!)
  addTree(7.9, -0.02, -4.5, 1.24, 1.2);
  addTree(28.4, -0.02, -3.2, 1.32, 2.8);
  // Palms framing Ruang Makan & Kamar Tidur back windows onto golden rice
  addPalm(16.2, -0.05, -12.4, 8.2, -0.75, -0.25);
  addPalm(22.8, -0.12, -13.0, 7.8, 0.78, -0.22);
  addPalm(11.8, -0.15, -22.0, 8.4, -0.95, 0.2);
  // Framing Distant Horizon Tree Line
  addTree(-28, -0.22, -38, 1.4, 0.2);
  addTree(-19, -0.22, -41, 1.2, 0.9);
  addTree(34, -0.22, -36, 1.35, 1.8);

  // -------------------------------------------------------------------------
  // 8b. UNIFIED VALLEY HEIGHTFIELD SAMPLER (matches sculpted terrain mesh 1:1)
  // -------------------------------------------------------------------------
  // House yard, sawah, kebun, kandang & Jalan Keluar Desa stay flat and level;
  // surrounding hills follow exact FBM/ridged terrain mesh so nothing floats or sinks.
  const getTerrainOrHillY = (x: number, z: number): number => {
    // Keep front of house & spacious expanded front yard flat & smooth (clear of South River z > 29.8)
    if (x > 3.0 && x < 40.0 && z > -11.5 && z < 29.8 && getRiverSignedDist(x, z) > 1.5) {
      return -0.01;
    }
    // Jalan Keluar Desa pass: follow South River bridge approaches cleanly, or sample riverbed under bridge
    if (Math.abs(x - 21.2) < 5.8 && z >= 26.0 && z <= 51.0 && getRiverSignedDist(x, z) > 1.8) {
      return -0.01 + ((z - 26.0) / 25.0) * 0.07;
    }
    // Pangkalan Pesawat Angkasa ERBEA flat southern clearing
    if (x >= -4.5 && x <= 46.8 && z >= 48.0 && z <= 85.2 && getRiverSignedDist(x, z) > 1.8) {
      return 0.06;
    }
    // Rumah Bayu (treehouse), giant tree, Studio ERBEA & wide parking plaza north of Kebun Melon
    if (x >= 36.2 && x <= 73.0 && z >= -76.5 && z <= -38.8 && getRiverSignedDist(x, z) > 1.4) {
      return -0.01;
    }
    // Rumah Cek Dan, Dek Dun & Budi west clearing + parking pad & south connecting road
    if (x >= -79.0 && x <= -54.5 && z >= -4.0 && z <= 27.0 && getRiverSignedDist(x, z) > 1.4) {
      return -0.01;
    }
    return sampleGroundMeshY(x, z);
  };
  setStudioTerrainSampler(getTerrainOrHillY);

  // Build lush Cemara (cypress/pine) forest with ALPHA-CUT needle branch cards (no primitive solid cones!)
  const cemaraTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.19, 4.2, 7));
  cemaraTrunkGeo.translate(0, 2.0, 0);
  // Crossed vertical needle card pair tilted slightly for lush full 360-degree silhouette
  const cemaraCardGeo = trackGeo(new THREE.PlaneGeometry(3.4, 5.8));
  cemaraCardGeo.translate(0, 4.1, 0);
  const cemaraCardBGeo = trackGeo(new THREE.PlaneGeometry(3.15, 5.4));
  cemaraCardBGeo.rotateY(Math.PI / 3);
  cemaraCardBGeo.translate(0, 4.35, 0);
  const cemaraCardCGeo = trackGeo(new THREE.PlaneGeometry(2.9, 4.95));
  cemaraCardCGeo.rotateY((Math.PI * 2) / 3);
  cemaraCardCGeo.translate(0, 4.6, 0);

  const cemaraPlacements: Array<[number, number, number, number]> = [];
  // Keep Cemara as ~35-40% of the perimeter forest, blended naturally with broadleaf, acacia, blossom & bamboo!
  const cemaraZones: Array<{ x0: number; x1: number; z0: number; z1: number; count: number; seed: number }> = [
    { x0: -92, x1: 92, z0: -94, z1: -64, count: 36, seed: 101 }, // North foothills accents
    { x0: -96, x1: -64, z0: -60, z1: 38, count: 22, seed: 223 }, // West ridge mixed cemara
    { x0: 68, x1: 102, z0: -58, z1: 38, count: 22, seed: 347 },  // East ridge mixed cemara
    { x0: -62, x1: 58, z0: 34, z1: 58, count: 16, seed: 461 },   // South distant tree belt
  ];
  cemaraZones.forEach((zone) => {
    for (let i = 0; i < zone.count; i++) {
      const r1 = Math.sin((i + 1 + zone.seed) * 12.9898) * 43758.5453;
      const r2 = Math.sin((i + 1 + zone.seed) * 78.233) * 43758.5453;
      const r3 = Math.sin((i + 1 + zone.seed) * 39.425) * 43758.5453;
      const u = r1 - Math.floor(r1);
      const v = r2 - Math.floor(r2);
      const w = r3 - Math.floor(r3);
      const x = zone.x0 + u * (zone.x1 - zone.x0);
      const z = zone.z0 + v * (zone.z1 - zone.z0);
      // Keep playable village plateau, entire sawah, kebun, kandang, main pematang, Jalan Keluar Desa & Pangkalan clear
      if (x > -61 && x < 36 && z > -60 && z < 26) continue;
      if (x > 35 && x < 67 && z > -41 && z < 30) continue;
      if (x > 36 && x < 74 && z > -78 && z < -38) continue;
      if (x > 4 && x < 38 && z > -10 && z < 30) continue;
      if (Math.abs(x) < 3.6 && z > -42 && z < 20) continue;
      if (Math.abs(x - 21.2) < 4.2 && z >= 20 && z <= 68) continue;
      if (x > -6.5 && x < 48.5 && z > 46.5 && z < 86.5) continue;
      if (isNearRiverOrWaterfall(x, z, 2.1)) continue;
      const sc = 0.72 + w * 0.92;
      const ry = w * Math.PI * 2;
      cemaraPlacements.push([x, z, sc, ry]);
    }
  });

  const cCount = cemaraPlacements.length;
  const instTrunk = new THREE.InstancedMesh(cemaraTrunkGeo, m.treeTrunk, cCount);
  const instTier1 = new THREE.InstancedMesh(cemaraCardGeo, m.cemaraNeedle, cCount);
  const instTier2 = new THREE.InstancedMesh(cemaraCardBGeo, m.cemaraNeedle, cCount);
  const instTier3 = new THREE.InstancedMesh(cemaraCardCGeo, m.cemaraNeedle, cCount);
  const dummy = new THREE.Object3D();
  const cTint = new THREE.Color();
  const tierPalette = [0x8eb88a, 0x7ea87b, 0x9ec494, 0x739c70];

  cemaraPlacements.forEach(([x, z, sc, ry], idx) => {
    const baseY = getTerrainOrHillY(x, z) - 0.16;
    dummy.position.set(x, baseY, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sc * (0.88 + (idx % 3) * 0.08), sc * (1.0 + (idx % 4) * 0.08), sc * (0.88 + (idx % 3) * 0.08));
    dummy.updateMatrix();
    instTrunk.setMatrixAt(idx, dummy.matrix);
    instTier1.setMatrixAt(idx, dummy.matrix);
    instTier2.setMatrixAt(idx, dummy.matrix);
    instTier3.setMatrixAt(idx, dummy.matrix);
    cTint.setHex(tierPalette[idx % tierPalette.length]);
    instTier1.setColorAt(idx, cTint);
    cTint.setHex(tierPalette[(idx + 1) % tierPalette.length]);
    instTier2.setColorAt(idx, cTint);
    cTint.setHex(tierPalette[(idx + 2) % tierPalette.length]);
    instTier3.setColorAt(idx, cTint);
  });
  [instTrunk, instTier1, instTier2, instTier3].forEach((im) => {
    im.castShadow = false;
    im.receiveShadow = true;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    if (im.boundingSphere) im.boundingSphere.radius += 4.5;
    im.frustumCulled = true;
    root.add(im);
  });
  registerCircleColliders(cemaraPlacements.map(([x, z, sc]) => ({ x, z, r: 0.24 * sc })));
  registerClimbableTargets(
    cemaraPlacements.map(([x, z, sc], idx) => {
      const baseY = getTerrainOrHillY(x, z) - 0.16;
      const topY = baseY + 5.6 * sc * (1.0 + (idx % 4) * 0.08);
      return {
        id: `cemara_${idx}`,
        kind: 'tree' as const,
        label: 'Puncak Pohon Cemara',
        x,
        z,
        topY,
        radius: 1.45 * sc,
        landX: x,
        landZ: z,
        landY: topY,
      };
    }),
  );

  // Mixed broadleaf trees, wide acacia/beringin, blossom trees, bamboo groves, shrubs & wildflowers
  const mixedFlora = buildMixedFlora(root, m, getTerrainOrHillY, trackGeo, trackMat);

  // Complete farm plantations: corn, sugarcane, cucumber trellises, melon beds, sweet potatoes, pumpkins
  const kebunTanaman = buildKebunTanaman(root, m, trackGeo, trackMat, trackTex);

  // Pangkalan Pesawat Angkasa ERBEA on flat southern clearing past Jembatan Sungai Desa
  const pangkalan = buildPangkalanGroup(maxAniso, trackGeo, trackMat, trackTex, isSoftwareGl, lightPool);
  root.add(pangkalan.root);

  // Live kampung Ikan & Jagung Bakar station on open front-left yard of Rumah Desa Besar
  const grillStation = buildIkanJagungBakar(
    { woodDark: m.woodDark, bambooPole: m.bambooPole },
    trackGeo,
    trackMat,
    trackTex,
  );
  grillStation.root.position.set(12.0, 0.0, 5.05);
  grillStation.root.rotation.y = 0.42;
  grillStation.root.scale.setScalar(1.08);
  root.add(grillStation.root);
  registerCircleColliders([{ x: 12.0, z: 5.05, r: 0.72 }]);

  // Diverse wildlife & farm animals (sapi, kerbau, serigala, gajah, monyet, kambing, domba,
  // biri-biri, rusa, unta, singa, harimau, badak, beruang, jerapah) + barns & watering hole
  const diverseFauna = buildDiverseFauna(root, m, getTerrainOrHillY, trackGeo, trackMat, isSoftwareGl);

  // Unified distant layered volcanic mountain ranges positioned cleanly behind the north foothills
  buildMountainRange(
    root,
    -126,
    320,
    [
      [-118, 12.5],
      [-74, 18.2],
      [-32, 14.5],
      [6, 21.2],
      [42, 13.8],
      [82, 19.4],
      [122, 12.0],
    ],
    m.mountainFar,
    trackGeo,
  );
  buildMountainRange(
    root,
    -102,
    280,
    [
      [-98, 7.6],
      [-52, 11.4],
      [-12, 8.4],
      [26, 11.8],
      [70, 9.2],
      [104, 8.0],
    ],
    m.mountainMid,
    trackGeo,
  );

  // Static fake sun removed: dynamic Sun (Siang/Sore) & cratered Full Moon (Malam) live in the main sky system!

  // Floating golden bokeh dust motes gently drifting across the golden rice zone
  const moteMat = trackMat(
    new THREE.SpriteMaterial({
      map: m.bokehTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const motes: Array<{ sprite: THREE.Sprite; bx: number; by: number; bz: number; phase: number; speed: number }> = [];
  for (let i = 0; i < 30; i++) {
    const sp = new THREE.Sprite(moteMat);
    const bx = ((i * 67) % 36) - 18;
    const by = 0.7 + ((i * 31) % 28) * 0.12;
    const bz = -30 + ((i * 53) % 20);
    const sc = 0.14 + (i % 4) * 0.04;
    sp.scale.set(sc, sc, 1);
    sp.position.set(bx, by, bz);
    root.add(sp);
    motes.push({ sprite: sp, bx, by, bz, phase: i * 0.9, speed: 0.42 + (i % 4) * 0.12 });
  }

  // Low-lying drifting volumetric mist / valley haze sheets across foothills, canal & Telaga
  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: m.mistTex,
      color: 0xffead0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const mistGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const mistLayers: Array<{ mesh: THREE.Mesh; bx: number; by: number; bz: number; drift: number; phase: number }> = [];
  const mistCoords: Array<[number, number, number, number, number]> = [
    [-28, 1.1, -8, 22, 18],   // Above Telaga Minum Satwa
    [-4, 1.4, -22, 34, 22],   // Above golden irrigation canal
    [-36, 2.8, -42, 46, 26],  // North-west foothills haze
    [4, 3.2, -46, 52, 26],    // North valley mist bank
    [34, 2.9, -40, 44, 24],   // North-east foothills mist
    [-22, 1.8, -14, 28, 20],  // Mid-west valley wisp
    [16, 1.9, -18, 26, 18],   // Behind Rumah Desa
  ];
  mistCoords.forEach(([mx, my, mz, mw, mh], mi) => {
    const plane = new THREE.Mesh(mistGeo, mistMat);
    plane.position.set(mx, my, mz);
    plane.rotation.x = -Math.PI * 0.5 + (mi % 2 === 0 ? 0.12 : -0.08);
    plane.rotation.z = mi * 0.55;
    plane.scale.set(mw, mh, 1);
    root.add(plane);
    mistLayers.push({ mesh: plane, bx: mx, by: my, bz: mz, drift: 1.6 + (mi % 3) * 0.8, phase: mi * 1.3 });
  });

  // Dusk/night glowing HDR Fireflies (kunang-kunang) driving UnrealBloomPass softly
  const fireflyCount = 96;
  const fireflyBase = new Float32Array(fireflyCount * 3);
  const fireflyPos = new Float32Array(fireflyCount * 3);
  const fireflyPhase = new Float32Array(fireflyCount);
  for (let i = 0; i < fireflyCount; i++) {
    const s = 9001 + i * 17.3;
    const h1 = (Math.sin(s) * 43758.5453) % 1;
    const h2 = (Math.sin(s + 3.1) * 43758.5453) % 1;
    const h3 = (Math.sin(s + 7.7) * 43758.5453) % 1;
    const u = h1 < 0 ? h1 + 1 : h1;
    const v = h2 < 0 ? h2 + 1 : h2;
    const w = h3 < 0 ? h3 + 1 : h3;
    // Cluster around Saung, Telaga, Rumah Desa porch, and valley trees
    let fx = 0;
    let fy = 1.2;
    let fz = 0;
    if (i % 4 === 0) {
      fx = -8.4 + (u - 0.5) * 14;
      fz = -1.2 + (v - 0.5) * 12;
      fy = 0.7 + w * 2.6;
    } else if (i % 4 === 1) {
      fx = -28.0 + (u - 0.5) * 15;
      fz = -8.0 + (v - 0.5) * 14;
      fy = 0.5 + w * 2.5;
    } else if (i % 4 === 2) {
      fx = 17.8 + (u - 0.5) * 19;
      fz = 2.0 + (v - 0.5) * 14;
      fy = 0.8 + w * 3.0;
    } else {
      fx = -14 + u * 36;
      fz = -28 + v * 26;
      fy = 0.6 + w * 3.2;
    }
    fireflyBase[i * 3] = fx;
    fireflyBase[i * 3 + 1] = fy;
    fireflyBase[i * 3 + 2] = fz;
    fireflyPos[i * 3] = fx;
    fireflyPos[i * 3 + 1] = fy;
    fireflyPos[i * 3 + 2] = fz;
    fireflyPhase[i] = u * Math.PI * 2;
  }
  const fireflyGeo = trackGeo(new THREE.BufferGeometry());
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyMat = trackMat(
    new THREE.PointsMaterial({
      map: m.fireflyTex,
      color: new THREE.Color(1.45, 1.18, 0.46),
      size: 0.24,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    }),
  );
  const fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
  fireflyPoints.frustumCulled = false;
  root.add(fireflyPoints);

  // Shared graceful flock of 8 soaring white/silhouette birds sweeping across the whole studio
  const birds = buildFlyingBirdFlock(
    root,
    {
      count: 8,
      center: [4, 0, -22],
      radiusX: 28,
      radiusZ: 14,
      baseY: 12.8,
      bodyColor: 0xf8fafc,
      wingColor: 0xe2e8f0,
      beakColor: 0xf59e0b,
      scale: 0.95,
      speed: 0.2,
    },
    trackGeo,
    trackMat,
  );

  // Unified duck flock: swimming strictly inside actual water canals & waddling on village yard!
  const ducks = buildDuckFlock(
    root,
    [
      // Swimming in the ditch directly under & around the bamboo bridge (x = 3.9)
      { x: 3.9, y: -0.04, z: -2.2, radius: 0.48, speed: 0.34, phase: 0.2, isWhite: true, onWater: true, scale: 0.96 },
      { x: 3.85, y: -0.04, z: 6.4, radius: 0.52, speed: 0.3, phase: 1.8, isWhite: false, onWater: true, scale: 0.92 },
      { x: 3.95, y: -0.04, z: 9.8, radius: 0.45, speed: 0.32, phase: 3.1, isWhite: true, onWater: true, scale: 0.95 },
      // Swimming inside the north golden irrigation canal (x ≈ -3.0 .. -4.0)
      { x: -3.1, y: -0.04, z: -14.2, radius: 0.38, speed: 0.28, phase: 0.6, isWhite: true, onWater: true, scale: 0.95 },
      { x: -3.6, y: -0.04, z: -19.2, radius: 0.36, speed: 0.26, phase: 2.2, isWhite: false, onWater: true, scale: 0.9 },
      // Waddling on dry yard earth (no water ripples!)
      { x: 1.15, y: 0.0, z: 5.4, radius: 0.38, speed: 0.4, phase: 0.9, isWhite: true, onWater: false, scale: 0.85 },
      { x: 11.4, y: -0.01, z: 7.6, radius: 0.58, speed: 0.42, phase: 2.5, isWhite: false, onWater: false, scale: 0.86 },
      { x: 16.5, y: -0.01, z: 8.4, radius: 0.56, speed: 0.38, phase: 4.0, isWhite: true, onWater: false, scale: 0.88 },
    ],
    trackGeo,
    trackMat,
  );

  // Live 3D river, waterfall plunge pool & Telaga fish schools (catchable!)
  const fishSystem = buildRiverFishSystem(root);

  // Zero-GC camera frustum + distance culling ("streaming per zona" like a game)
  const cullProjScreen = new THREE.Matrix4();
  const cullFrustum = new THREE.Frustum();
  const cullCamPos = new THREE.Vector3();
  const cullSphere = new THREE.Sphere();
  const centerKebun = new THREE.Vector3(48.0, 1.5, -15.0);
  const centerGrill = new THREE.Vector3(12.0, 1.2, 5.05);
  const centerSaung = new THREE.Vector3(-8.4, 2.2, -1.2);
  const centerRumah = new THREE.Vector3(17.8, 3.0, -2.5);
  const centerBayuStudio = new THREE.Vector3(52.5, 3.2, -55.0);
  const centerCekDan = new THREE.Vector3(-66.0, 3.2, 10.5);
  const centerPangkalan = new THREE.Vector3(21.2, 2.5, 65.5);
  const centerWaterfall = new THREE.Vector3(12.0, 8.0, -82.0);
  const centerFireflies = new THREE.Vector3(0.0, 2.0, -8.0);
  const centerMotes = new THREE.Vector3(0.0, 2.2, -20.0);
  const centerDucks = new THREE.Vector3(6.0, 0.0, -2.0);
  const centerFish = new THREE.Vector3(-6.0, 0.0, -22.0);

  let kebunActive = true;
  let grillActive = true;
  let saungActive = true;
  let rumahActive = true;
  let bayuStudioActive = true;
  let cekDanActive = true;
  let pangkalanActive = true;
  let wfActive = true;
  let firefliesActive = true;
  let motesActive = true;
  let ducksActive = true;
  let fishActive = true;

  const isZoneVisible = (
    center: THREE.Vector3,
    radius: number,
    maxDist: number,
    shadowKeepMargin = 12.0,
  ): boolean => {
    const distSq = cullCamPos.distanceToSquared(center);
    if (distSq > maxDist * maxDist) return false;
    // Keep very close zones active so shadows/edges directly behind camera never pop
    if (distSq <= (radius + shadowKeepMargin) * (radius + shadowKeepMargin)) return true;
    cullSphere.set(center, radius);
    return cullFrustum.intersectsSphere(cullSphere);
  };

  root.updateMatrixWorld(true);

  return {
    root,
    fishSystem,
    updateCulling: (camera: THREE.Camera, lightPreviewMode = false) => {
      if (!camera.projectionMatrix.elements[0] || !Number.isFinite(camera.matrixWorldInverse.elements[0])) return;
      camera.getWorldPosition(cullCamPos);
      cullProjScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      cullFrustum.setFromProjectionMatrix(cullProjScreen);

      kebunActive = isZoneVisible(centerKebun, 30.0, 145.0, 16.0);
      kebunTanaman.root.visible = kebunActive;

      grillActive = isZoneVisible(centerGrill, 5.5, 82.0, 10.0);
      grillStation.root.visible = grillActive;

      saungActive = isZoneVisible(centerSaung, 9.5, 130.0, 14.0);
      saungZone.visible = saungActive;

      rumahActive = isZoneVisible(centerRumah, 16.0, 155.0, 18.0);
      rumahBesar.group.visible = rumahActive;

      bayuStudioActive = isZoneVisible(centerBayuStudio, 28.0, 170.0, 22.0);
      bayuStudio.group.visible = bayuStudioActive;

      cekDanActive = isZoneVisible(centerCekDan, 22.0, 170.0, 22.0);
      cekDanHouse.group.visible = cekDanActive;

      pangkalanActive = isZoneVisible(centerPangkalan, 34.0, 175.0, 22.0);
      pangkalan.root.visible = pangkalanActive;

      wfActive = isZoneVisible(centerWaterfall, 38.0, 210.0, 24.0);
      wfGroup.visible = wfActive;

      firefliesActive = fireflyMat.opacity > 0.01 && isZoneVisible(centerFireflies, 48.0, 115.0, 16.0);
      fireflyPoints.visible = firefliesActive;

      motesActive = isZoneVisible(centerMotes, 30.0, 105.0, 12.0);
      ducksActive = cullCamPos.distanceToSquared(centerDucks) <= 88.0 * 88.0;
      fishActive = cullCamPos.distanceToSquared(centerFish) <= 95.0 * 95.0;

      lightPool.update(camera, lightPreviewMode ? 4 : 6);
    },
    setRoofOpen: (open) => {
      rumahBesar.setRoofOpen(open);
      bayuStudio.setRoofOpen(open);
      cekDanHouse.setRoofOpen(open);
    },
    setHouseAutoRoof: (x, y, z) => {
      const inMain = isInsideRumahBesar(x, z) && y < 3.4;
      const inBayuL1 = isInsideRumahBayuL1(x, z) && y < 2.2;
      const inBayuL2 = isInsideRumahBayuL2(x, z) && y >= 2.2 && y < 5.2;
      const inStudio = isInsideStudioErbea(x, z) && y < 3.2;
      const inCekDanL1 = isInsideRumahCekDanL1(x, z) && y < 2.4;
      const inCekDanL2 = isInsideRumahCekDanL2(x, z) && y >= 2.4 && y < 6.4;

      rumahBesar.setRoofOpen(inMain);
      bayuStudio.setBayuCutaway(inBayuL1 ? 'l1_open' : inBayuL2 ? 'l2_roof' : 'none');
      bayuStudio.setStudioRoofOpen(inStudio);
      cekDanHouse.setCutaway(inCekDanL1 ? 'l1_open' : inCekDanL2 ? 'l2_roof' : 'none');

      return inMain || inBayuL1 || inBayuL2 || inStudio || inCekDanL1 || inCekDanL2;
    },
    setDoorOpen: (doorId, open) => {
      rumahBesar.setDoorOpen(doorId, open);
    },
    setPangkalanStage: (stage: PangkalanStage) => {
      pangkalan.setStage(stage);
    },
    setHangarDoorOpen: (open: boolean) => {
      pangkalan.setHangarDoorOpen(open);
    },
    getPangkalanState: () => ({
      stage: pangkalan.getStage(),
      hangarDoorOpen: pangkalan.isHangarDoorOpen(),
    }),
    setAtmosphere: (wSiang, wSore, wMalam) => {
      m.setAtmosphere(wSiang, wSore, wMalam);
      m.lanternGlow.emissiveIntensity = wSiang * 0.2 + wSore * 1.35 + wMalam * 1.95;
      m.windowGlow.emissiveIntensity = wSiang * 0.15 + wSore * 1.15 + wMalam * 1.65;
      saungLight.intensity = wSiang * 0.1 + wSore * 1.6 + wMalam * 3.2;
      const yardLightIntensity = wSiang * 0.0 + wSore * 2.2 + wMalam * 5.2;
      yardLampLights.forEach((l) => {
        l.intensity = yardLightIntensity;
      });
      lampHaloMat.opacity = wSiang * 0.0 + wSore * 0.12 + wMalam * 0.24;
      moteMat.opacity = wSiang * 0.08 + wSore * 0.22 + wMalam * 0.14;
      moteMat.color.setRGB(
        wSiang * 1.0 + wSore * 1.0 + wMalam * 0.72,
        wSiang * 0.98 + wSore * 0.78 + wMalam * 0.88,
        wSiang * 0.92 + wSore * 0.45 + wMalam * 1.0,
      );
      // Soft understated valley mist haze
      mistMat.opacity = wSiang * 0.05 + wSore * 0.12 + wMalam * 0.08;
      mistMat.color.setRGB(
        wSiang * 0.92 + wSore * 1.0 + wMalam * 0.48,
        wSiang * 0.96 + wSore * 0.80 + wMalam * 0.58,
        wSiang * 1.0 + wSore * 0.56 + wMalam * 0.85,
      );
      // Delicate night/dusk fireflies without glare
      fireflyMat.opacity = wSiang * 0.0 + wSore * 0.28 + wMalam * 0.72;
      rumahBesar.setAtmosphere(wSiang, wSore, wMalam);
      bayuStudio.setAtmosphere(wSiang, wSore, wMalam);
      cekDanHouse.setAtmosphere(wSiang, wSore, wMalam);
      pangkalan.setAtmosphere(wSiang, wSore, wMalam);
    },
    animate: (dt, elapsed) => {
      const wind = m.getWindState();
      const gustAmp = 0.55 + wind.gust * 0.65;
      palms.forEach((p, idx) => {
        const localWave = Math.sin(elapsed * 1.15 + idx * 1.15) * 0.65 + wind.wave * 0.35;
        const lean = (0.28 + localWave * 0.72) * gustAmp;
        p.crown.rotation.z = -wind.dirX * 0.048 * lean;
        p.crown.rotation.x = wind.dirZ * 0.048 * lean + Math.cos(elapsed * 0.85 + idx) * 0.014;
      });
      canopies.forEach((c) => {
        const localWave = Math.sin(elapsed * 0.92 + c.phase) * 0.6 + wind.wave * 0.4;
        const lean = (0.24 + localWave * 0.76) * gustAmp;
        c.canopy.rotation.z = -wind.dirX * 0.024 * lean;
        c.canopy.rotation.x = wind.dirZ * 0.022 * lean;
      });
      if (saungActive) {
        const lanternSwing = (0.22 + Math.sin(elapsed * 1.75) * 0.78) * gustAmp;
        saungLantern.rotation.z = -wind.dirX * 0.072 * lanternSwing;
        saungLantern.rotation.x = wind.dirZ * 0.064 * lanternSwing;
      }
      if (rumahActive) {
        rumahBesar.animate(dt, elapsed);
      }
      if (bayuStudioActive) {
        bayuStudio.animate(dt, elapsed);
      }
      if (pangkalanActive) {
        pangkalan.animate(dt, elapsed);
      }
      if (motesActive) {
        motes.forEach((mt) => {
          mt.sprite.position.x = mt.bx + Math.sin(elapsed * mt.speed + mt.phase) * 0.75 + wind.dirX * wind.gust * 0.25;
          mt.sprite.position.y = mt.by + Math.cos(elapsed * mt.speed * 0.8 + mt.phase) * 0.35;
        });
      }
      // Drift volumetric ground mist gently along global wind direction
      mistLayers.forEach((ml) => {
        const driftWave = Math.sin(elapsed * 0.11 + ml.phase) * 0.55 + 0.45 * wind.wave;
        ml.mesh.position.x = ml.bx + wind.dirX * ml.drift * (0.4 + driftWave * 0.8) + Math.sin(elapsed * 0.07 + ml.phase) * 0.45;
        ml.mesh.position.z = ml.bz + wind.dirZ * ml.drift * (0.4 + driftWave * 0.8) + Math.cos(elapsed * 0.06 + ml.phase) * 0.35;
      });
      if (wfActive) {
        wfSpraySprites.forEach((ws) => {
          ws.sp.position.x = ws.bx + Math.sin(elapsed * 0.55 + ws.ph) * 0.65;
          ws.sp.position.y = ws.by + Math.sin(elapsed * 0.85 + ws.ph) * 0.25;
          ws.sp.position.z = ws.bz + Math.cos(elapsed * 0.45 + ws.ph) * 0.45;
        });
      }
      // Animate fireflies only when visible (Sore / Malam & inside frustum)
      if (firefliesActive && fireflyMat.opacity > 0.01) {
        const attr = fireflyGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < fireflyCount; i++) {
          const ph = fireflyPhase[i];
          const t = elapsed * (0.65 + (i % 5) * 0.14) + ph;
          attr.setXYZ(
            i,
            fireflyBase[i * 3] + Math.sin(t * 0.9) * 0.9,
            fireflyBase[i * 3 + 1] + Math.sin(t * 1.35) * 0.45,
            fireflyBase[i * 3 + 2] + Math.cos(t * 0.78) * 0.85,
          );
        }
        attr.needsUpdate = true;
        const pulse = 0.82 + 0.18 * Math.sin(elapsed * 2.4);
        fireflyMat.size = 0.22 + pulse * 0.06;
      }
      mixedFlora.update(dt, elapsed);
      diverseFauna.update(dt, elapsed);
      if (kebunActive) {
        kebunTanaman.animate(dt, elapsed);
      }
      if (grillActive) {
        grillStation.animateWithWind(dt, elapsed, wind.dirX, wind.dirZ, wind.gust);
      }
      birds.update(dt, elapsed);
      if (ducksActive) {
        ducks.update(dt, elapsed);
      }
      // Fish system also accepts active baitPos when called directly by characterScene, and updates baseline swimming here when idle & near
      if (!root.userData.fishUpdatedExternally && fishActive) {
        fishSystem.update(dt, elapsed, null);
      }
      root.userData.fishUpdatedExternally = false;
    },
    dispose: () => {
      setStudioTerrainSampler(null);
      setElevatedStructureSampler(null);
      clearDynamicStudioColliders();
      diverseFauna.dispose?.();
      fishSystem.dispose();
    },
  };
}
