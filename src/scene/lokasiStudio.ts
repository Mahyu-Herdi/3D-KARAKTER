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
import { setStudioTerrainSampler } from './studioCollision';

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
  const root = new THREE.Group();
  root.name = 'LokasiStudioTerpadu';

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

  /** Raw ground mesh elevation (strictly -0.22 inside flat valley basin so sawah/kebun/yard never clip) */
  const sampleGroundMeshY = (x: number, z: number): number => {
    const dSawah = rectDist(x, z, -59.5, 35.5, -59.5, 25.0);
    const dYard = rectDist(x, z, 3.0, 40.0, -11.5, 36.0);
    const dKebun = rectDist(x, z, 34.5, 66.5, -40.0, 29.0);
    const dRoad = rectDist(x, z, 15.2, 27.2, 25.0, 74.0);
    const dBasin = Math.min(dSawah, dYard, dKebun, dRoad);
    if (dBasin <= 0.0) return -0.22;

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
    return -0.22 + h;
  };

  // Single 420×420m continuous terrain mesh with organic ridges & natural slope shading (1 draw call)
  {
    const terrainGeo = trackGeo(new THREE.PlaneGeometry(420, 420, 128, 128));
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < tPos.count; i++) {
      const wx = tPos.getX(i);
      const wz = tPos.getZ(i) - 16;
      tPos.setY(i, sampleGroundMeshY(wx, wz));
    }
    terrainGeo.computeVertexNormals();

    // Subtle vertex-color slope & elevation tint (flat meadow, earthy steep cuts, cool higher ridges)
    const tNrm = terrainGeo.attributes.normal as THREE.BufferAttribute;
    const colors = new Float32Array(tPos.count * 3);
    const cMeadow = new THREE.Color(0xf4f7ef);
    const cSlope = new THREE.Color(0xb8c59e);
    const cEarth = new THREE.Color(0x9b9272);
    const cRidge = new THREE.Color(0x95ad96);
    const cTmp = new THREE.Color();
    for (let i = 0; i < tPos.count; i++) {
      const y = tPos.getY(i);
      const ny = Math.max(0, Math.min(1, tNrm.getY(i)));
      const slopeAmt = smoothstep01(0.97, 0.72, ny);
      const elevAmt = smoothstep01(0.3, 10.5, y);
      cTmp.copy(cMeadow).lerp(cSlope, smoothstep01(0.05, 3.2, y) * 0.65);
      cTmp.lerp(cEarth, slopeAmt * 0.62);
      cTmp.lerp(cRidge, elevAmt * 0.45);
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
  buildBundBar(-17.0, -42.5, 32, Math.PI / 2); // North-west far terrace
  buildBundBar(-7.0, -58.5, 84, Math.PI / 2);  // North perimeter tanggul
  buildBundBar(-45.5, -45.5, 28, Math.PI / 2); // Far west gold perimeter

  // Major North-South Longitudinal Dividers
  buildBundBar(-24.5, 8.0, 32, 0);   // Boundary between mid green & far west green
  buildBundBar(-32.5, -25.5, 35, 0); // Boundary between mid gold & far west gold
  buildBundBar(1.0, -25.5, 35, 0);   // Center boundary between west gold & east gold
  buildBundBar(34.5, -25.5, 35, 0);  // East boundary separating sawah from kebun pertanian
  buildBundBar(-54.5, 8.0, 32, 0);   // Far west green flank
  buildBundBar(-58.5, -26.5, 36, 0); // Far west gold flank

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

  // Neat stepping stone line leading from bridge end right onto the village yard path
  [7.4, 8.5, 9.6, 10.7, 11.8, 12.68].forEach((sx, si) => {
    const stone = addM(root, trackGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.05, 12)), m.cobblePath, sx, 0.01, 2.85 + (si % 2 === 0 ? 0.06 : -0.06), 0, si * 0.18, 0, false, true);
    stone.scale.set(1.12, 1, 0.78);
  });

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
  };

  // Helper for stone culvert cheek walls + wooden foot-plank crossing over canal gaps in tanggul
  const buildCanalCulvert = (cx: number, cz: number, spanW: number) => {
    ([-spanW * 0.52, spanW * 0.52] as const).forEach((ox) => {
      addM(root, trackGeo(new THREE.BoxGeometry(0.32, 0.36, 1.35)), m.riverStone, cx + ox, -0.02, cz, 0, 0, 0, true, true);
    });
    for (let k = -2; k <= 2; k++) {
      addM(root, trackGeo(new THREE.BoxGeometry(spanW + 0.35, 0.08, 0.2)), m.woodDark, cx, 0.14, cz + k * 0.23, 0, 0, 0, true, true);
    }
  };

  // 1) Bridge Drainage Ditch running right UNDER the bamboo bridge (x = 3.9, z = 2.85)!
  const bridgeCanalPts = [
    new THREE.Vector3(3.9, 0, 14.5),
    new THREE.Vector3(3.9, 0, 8.2),
    new THREE.Vector3(3.9, 0, 2.85),
    new THREE.Vector3(3.9, 0, -2.5),
    new THREE.Vector3(3.9, 0, -9.1),
  ];
  buildWaterRibbon(bridgeCanalPts, 1.15, 28);
  // Neat rounded stone edging capping the south end & lining the bridge ditch banks
  for (let s = 0; s < 5; s++) {
    const a = (s / 4) * Math.PI;
    const rx = 3.9 + Math.cos(a) * 1.3;
    const rz = 14.5 + Math.sin(a) * 0.65;
    const st = addM(root, trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), m.riverStone, rx, -0.01, rz, 0, s * 0.4, 0, true, true);
    st.scale.set(1.3, 0.62, 1.0);
  }
  [-1.35, 1.35].forEach((ox) => {
    for (let z = -6.5; z <= 12.5; z += 3.2) {
      if (Math.abs(z - 2.85) < 1.6) continue;
      const st = addM(root, trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), m.riverStone, 3.9 + ox, -0.02, z, 0, z * 0.3, 0, true, true);
      st.scale.set(1.15, 0.58, 1.4);
    }
  });
  // Culvert stone headwall where bridge ditch meets the north terrace divider behind the house
  buildCanalCulvert(3.9, -8.5, 2.4);

  // 2) Gentle winding golden irrigation canal down the north golden paddies (cleanly aligned with tanggul gaps!)
  const streamPts = [
    new THREE.Vector3(-3.9, 0, -8.2),
    new THREE.Vector3(-2.9, 0, -16.0),
    new THREE.Vector3(-4.2, 0, -25.0),
    new THREE.Vector3(-3.2, 0, -34.0),
    new THREE.Vector3(-3.2, 0, -42.2),
  ];
  buildWaterRibbon(streamPts, 0.92, 42);
  buildCanalCulvert(-3.9, -8.2, 2.3);
  buildCanalCulvert(-4.2, -25.0, 2.3);
  // Neat stone & bamboo sluice headwall sealing the north end (no open floating box tip!)
  addM(root, trackGeo(new THREE.BoxGeometry(2.8, 0.42, 0.45)), m.riverStone, -3.2, 0.02, -42.4, 0, 0, 0, true, true);
  ([-1.05, 1.05] as const).forEach((ox) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.055, 0.062, 1.15, 8)), m.bambooPole, -3.2 + ox, 0.42, -42.4, 0, 0, 0, true, true);
  });
  addM(root, trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 2.35, 8)), m.bambooPole, -3.2, 0.85, -42.4, 0, 0, Math.PI / 2, true, true);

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
  const saungLight = new THREE.PointLight(0xffb554, 1.2, 11, 1.4);
  saungLight.position.set(0, -0.58, 0);
  saungLantern.add(saungLight);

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
  const rumahBesar = buildRumahBesar(m, maxAniso, trackGeo, trackMat, trackTex);
  rumahBesar.group.position.set(17.8, 0, -2.5);
  root.add(rumahBesar.group);

  // Neat stepping stone walkway curving smoothly from bridge end straight to the double front doors (21.3, 5.8)
  const yardWalkPts: Array<[number, number]> = [
    [13.4, 3.3], [14.5, 4.1], [15.5, 5.0], [16.5, 5.85], [17.7, 6.45],
    [18.9, 6.7], [20.1, 6.6], [21.0, 6.1], [21.3, 5.45],
  ];
  yardWalkPts.forEach(([sx, sz], si) => {
    const st = addM(root, trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.045, 12)), m.cobblePath, sx, 0.012, sz, 0, si * 0.25, 0, false, true);
    st.scale.set(1.12, 1, 0.78);
  });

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
    new THREE.Vector3(21.3, 0.02, 14.0),
    new THREE.Vector3(21.2, 0.024, 24.0),
    new THREE.Vector3(21.1, 0.036, 34.0),
    new THREE.Vector3(21.1, 0.052, 44.0),
    new THREE.Vector3(21.2, 0.072, 54.0),
    new THREE.Vector3(21.3, 0.092, 65.0),
  ];
  const roadCurve = new THREE.CatmullRomCurve3(roadPts);
  const roadSegments = 40;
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

  // Roadside Wooden Direction Signpost (x = 22.8, z = 10.5)
  const signGroup = new THREE.Group();
  signGroup.position.set(22.8, 0.0, 10.5);
  signGroup.rotation.y = -0.15;
  root.add(signGroup);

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

  // Roadside rustic wooden guide posts marking the road through the pass
  const guidePostGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.95, 8));
  [18, 26, 34, 42, 50, 58].forEach((gz, gidx) => {
    const gy = 0.01 + ((gz - 18) / 40) * 0.07;
    // Left marker
    const gPostL = new THREE.Mesh(guidePostGeo, m.woodDark);
    gPostL.position.set(19.65, gy + 0.45, gz);
    gPostL.castShadow = true;
    root.add(gPostL);

    // Right marker
    const gPostR = new THREE.Mesh(guidePostGeo, m.woodDark);
    gPostR.position.set(22.75, gy + 0.45, gz + (gidx % 2 === 0 ? 0.8 : -0.8));
    gPostR.castShadow = true;
    root.add(gPostR);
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

  const yardLampLights: THREE.PointLight[] = [];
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
    addM(post, lampCollarGeo, lampPostCapMat, 0, 0.34, 0, Math.PI / 2, 0, 0);
    addM(post, lampCollarGeo, lampPostCapMat, 0, 2.74, 0, Math.PI / 2, 0, 0);

    // Warm frosted globe + protective rim + pagoda cap
    addM(post, lampRimGeo, lampPostCapMat, 0, 2.94, 0, Math.PI / 2, 0, 0);
    addM(post, lampGlobeGeo, m.lanternGlow, 0, 3.06, 0, 0, 0, 0, false, false);
    addM(post, lampCapGeo, lampPostCapMat, 0, 3.24, 0, 0, 0, 0, true, false);

    // Soft additive halo bloom visible at Sore & Malam
    const halo = new THREE.Sprite(lampHaloMat);
    halo.scale.set(2.35, 2.35, 1);
    halo.position.set(0, 3.06, 0);
    post.add(halo);

    // Warm downward-outward yard pool illumination (no shadow cost)
    const pLight = new THREE.PointLight(0xffcb7a, 0.0, 18.0, 1.32);
    pLight.position.set(0, 2.96, 0);
    post.add(pLight);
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
    // West stepping stones to Saung Sawah
    if (x > -7.6 && x < -0.5 && z > 0.35 && z < 3.05) return true;
    // Bamboo footbridge + bridge drainage ditch + east stepping stones
    if (x > 2.25 && x < 5.55 && z > -9.3 && z < 15.3) return true;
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
    // Terrace divider & village back edge
    if (z > -9.2) return true;
    // Winding north irrigation canal (matches streamPts directly)
    if (z > -42.8 && z < -7.8 && Math.abs(x - getStreamCenterX(z)) < 1.55) return true;
    // Telaga Minum Satwa water pond & bank clearance
    if (Math.hypot(x + 28, z + 8) < 5.6) return true;
    // Actual north sawah bunds
    if (
      Math.abs(z + 25.0) < 0.85 ||
      Math.abs(z + 42.5) < 0.85 ||
      Math.abs(z + 45.5) < 0.85 && x < -32.0 ||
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
  // Subtle low bamboo border stakes framing the seedling nursery
  ([-18.1, -12.7] as const).forEach((bx) => {
    ([3.35, 6.95] as const).forEach((bz) => {
      addM(root, trackGeo(new THREE.CylinderGeometry(0.03, 0.036, 0.38, 8)), m.bambooPole, bx, 0.14, bz);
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
  imPanicles.frustumCulled = false;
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

  const addPalm = (x: number, y: number, z: number, h: number, lx: number, lz: number) => {
    const p = buildCoconutPalm(m, trackGeo, h, lx, lz);
    p.group.position.set(x, y, z);
    root.add(p.group);
    palms.push(p);
  };
  const addTree = (x: number, y: number, z: number, sc: number, phase = 0) => {
    const t = buildTropicalTree(m, trackGeo, sc);
    t.group.position.set(x, y, z);
    root.add(t.group);
    canopies.push({ canopy: t.canopy, phase });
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
    // Keep front of house & spacious expanded front yard completely flat & smooth
    if (x > 3.0 && x < 40.0 && z > -11.5 && z < 36.0) {
      return -0.01;
    }
    // Jalan Keluar Desa pass: smooth gentle grade exiting the valley through the southern hill pass
    if (Math.abs(x - 21.2) < 5.8 && z >= 26.0 && z <= 70.0) {
      return -0.01 + ((z - 26.0) / 44.0) * 0.08;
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
      // Keep playable village plateau, entire sawah, kebun, kandang, main pematang, and Jalan Keluar Desa clear
      if (x > -61 && x < 36 && z > -60 && z < 26) continue;
      if (x > 35 && x < 67 && z > -41 && z < 30) continue;
      if (x > 4 && x < 38 && z > -10 && z < 30) continue;
      if (Math.abs(x) < 3.6 && z > -42 && z < 20) continue;
      if (Math.abs(x - 21.2) < 4.2 && z >= 20 && z <= 68) continue;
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
    im.frustumCulled = false;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    root.add(im);
  });

  // Mixed broadleaf trees, wide acacia/beringin, blossom trees, bamboo groves, shrubs & wildflowers
  const mixedFlora = buildMixedFlora(root, m, getTerrainOrHillY, trackGeo, trackMat);

  // Complete farm plantations: corn, sugarcane, cucumber trellises, melon beds, sweet potatoes, pumpkins
  const kebunTanaman = buildKebunTanaman(root, m, trackGeo, trackMat, trackTex);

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

  return {
    root,
    setRoofOpen: (open) => {
      rumahBesar.setRoofOpen(open);
    },
    setDoorOpen: (doorId, open) => {
      rumahBesar.setDoorOpen(doorId, open);
    },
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
    },
    animate: (dt, elapsed) => {
      palms.forEach((p, idx) => {
        p.crown.rotation.z = Math.sin(elapsed * 0.88 + idx * 1.15) * 0.042;
        p.crown.rotation.x = Math.cos(elapsed * 0.72 + idx) * 0.022;
      });
      canopies.forEach((c) => {
        c.canopy.rotation.z = Math.sin(elapsed * 0.62 + c.phase) * 0.018;
      });
      saungLantern.rotation.z = Math.sin(elapsed * 1.65) * 0.065;
      rumahBesar.animate(dt, elapsed);
      motes.forEach((mt) => {
        mt.sprite.position.x = mt.bx + Math.sin(elapsed * mt.speed + mt.phase) * 0.75;
        mt.sprite.position.y = mt.by + Math.cos(elapsed * mt.speed * 0.8 + mt.phase) * 0.35;
      });
      // Drift volumetric ground mist gently across the valley
      mistLayers.forEach((ml) => {
        ml.mesh.position.x = ml.bx + Math.sin(elapsed * 0.08 + ml.phase) * ml.drift;
        ml.mesh.position.z = ml.bz + Math.cos(elapsed * 0.06 + ml.phase) * ml.drift * 0.6;
      });
      // Animate fireflies only when visible (Sore / Malam)
      if (fireflyMat.opacity > 0.01) {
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
      kebunTanaman.animate(dt, elapsed);
      birds.update(dt, elapsed);
      ducks.update(dt, elapsed);
    },
    dispose: () => {
      setStudioTerrainSampler(null);
      diverseFauna.dispose?.();
    },
  };
}
