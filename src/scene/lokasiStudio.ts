import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';
import {
  addM,
  buildCoconutPalm,
  buildMountainRange,
  buildRiceFieldInstanced,
  buildTropicalTree,
  createBevelShape,
  createRiceBladeGeo,
  type BuiltLokasiScene,
} from './lokasiPart1';
import { buildDuckFlock, buildFlyingBirdFlock } from './lokasiWildlife';
import { buildDiverseFauna, buildMixedFlora } from './lokasiFloraFauna';
import { buildKebunTanaman } from './kebunTanaman';
import { buildRumahBesar } from './rumahBesar';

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
): BuiltLokasiScene {
  const root = new THREE.Group();
  root.name = 'LokasiStudioTerpadu';

  // -------------------------------------------------------------------------
  // 1. CONTINUOUS TERRAIN, WET MUD BED & RIPPLED PADDY WATER
  // -------------------------------------------------------------------------
  // Vast outer grassy horizon plane
  addM(root, trackGeo(new THREE.PlaneGeometry(420, 420)), m.grassField, 0, -0.22, -16, -Math.PI / 2, 0, 0, false, true);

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
  // Major East-West Terrace Dividers
  buildBundBar(-28.0, -8.2, 54, Math.PI / 2);  // Divider between green & gold
  buildBundBar(18.0, -8.5, 34, Math.PI / 2);   // Divider behind village
  buildBundBar(-13.0, 8.0, 24, Math.PI / 2);   // Divider between green plots 1 & 2
  buildBundBar(-13.0, 24.2, 24, Math.PI / 2);  // South rim of green plot 2
  buildBundBar(-39.5, 24.2, 30, Math.PI / 2);  // South rim of far west green plot
  buildBundBar(18.0, -25.0, 34, Math.PI / 2);  // North-east mid terrace
  buildBundBar(-17.0, -25.0, 32, Math.PI / 2); // North-west mid terrace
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
      idx.push(a, c, b, b, c, d);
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

  // Gentle winding golden irrigation canal down the north golden paddies
  const streamPts = [
    new THREE.Vector3(-4.0, -0.03, -8.2),
    new THREE.Vector3(-2.4, -0.03, -16),
    new THREE.Vector3(-4.6, -0.03, -27),
    new THREE.Vector3(-2.6, -0.03, -40),
  ];
  const streamCurve = new THREE.CatmullRomCurve3(streamPts);
  const streamGeo = trackGeo(new THREE.TubeGeometry(streamCurve, 36, 0.95, 8, false));
  const streamMesh = addM(root, streamGeo, m.paddyWaterGold, 0, -0.064, 0, 0, 0, 0, false, true);
  streamMesh.scale.set(1, 0.022, 1);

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

  // Lush grassy lawn covering the extended front yard so it is smooth, green, flat, and spacious
  addM(root, trackGeo(new THREE.PlaneGeometry(28.0, 16.5)), m.grassField, 20.8, -0.005, 19.5, -Math.PI / 2, 0, 0, false, true);

  // Lush grassy border trim framing back edge & west corner of village yard
  addM(root, trackGeo(new THREE.PlaneGeometry(23.5, 3.6)), m.grassField, 18.4, -0.002, -7.2, -Math.PI / 2, 0, 0, false, true);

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
    const st = addM(root, trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.045, 12)), m.cobblePath, sx, 0.006, sz, 0, si * 0.25, 0, false, true);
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
    new THREE.Vector3(21.3, 0.008, 6.2),
    new THREE.Vector3(21.3, 0.008, 14.0),
    new THREE.Vector3(21.2, 0.012, 24.0),
    new THREE.Vector3(21.1, 0.024, 34.0),
    new THREE.Vector3(21.1, 0.042, 44.0),
    new THREE.Vector3(21.2, 0.062, 54.0),
    new THREE.Vector3(21.3, 0.082, 65.0),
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
    if (z >= -16) return THREE.MathUtils.lerp(-4.0, -2.4, Math.min(1, Math.max(0, (-8.2 - z) / 7.8)));
    if (z >= -27) return THREE.MathUtils.lerp(-2.4, -4.6, Math.min(1, (-16 - z) / 11));
    return THREE.MathUtils.lerp(-4.6, -2.6, Math.min(1, (-27 - z) / 13));
  };

  const isExcludedGreen = (x: number, z: number) => {
    if (isNearMainPath(x, z, 0.78)) return true;
    // West stepping stones to Saung Sawah
    if (x > -7.6 && x < -0.5 && z > 0.35 && z < 3.05) return true;
    // Bamboo footbridge + east stepping stones to Rumah Desa
    if (x > 0.5 && x < 12.8 && Math.abs(z - 2.85) < 1.25) return true;
    // Saung embankment
    if (Math.hypot((x + 8.4) / 6.0, (z + 1.2) / 4.6) < 1.0) return true;
    // Village terrace plateau (grand walk-in Rumah Desa Besar & spacious smooth front yard)
    if (x > 5.4 && z > -9.1 && z < 29.0) return true;
    // Terraced dikes
    if (Math.abs(z + 8.0) < 0.76 || Math.abs(z - 6.2) < 0.76 || Math.abs(x + 21.5) < 0.76) return true;
    return false;
  };

  const isExcludedGold = (x: number, z: number) => {
    if (isNearMainPath(x, z, 0.82)) return true;
    // Terrace divider & village back edge
    if (z > -9.1) return true;
    // Winding canal stream (matches streamPts directly)
    if (Math.abs(x - getStreamCenterX(z)) < 1.45) return true;
    // Cross dikes
    if (
      Math.abs(z + 18.5) < 0.76 ||
      Math.abs(z + 29.0) < 0.76 ||
      Math.abs(x + 15.5) < 0.76 ||
      Math.abs(x - 11.0) < 0.76
    ) return true;
    return false;
  };

  const greenBladeGeo = createRiceBladeGeo(0.76, 0.052, 0.24, trackGeo);
  buildRiceFieldInstanced(
    root,
    greenBladeGeo,
    m.riceStalkGreen,
    4600,
    [-58, 8],
    [-7.6, 28],
    -0.08,
    [0x4ba834, 0x5cbd3e, 0x3f8f2d, 0x6ec647],
    isExcludedGreen,
    [0.82, 1.24],
    1,
  );

  // Golden ripe rice stalks sweeping across the entire north valley (including behind Ruang Makan window!)
  const goldStalkGeo = createRiceBladeGeo(0.84, 0.052, 0.3, trackGeo);
  buildRiceFieldInstanced(
    root,
    goldStalkGeo,
    m.riceStalkGold,
    6000,
    [-64, 64],
    [-56, -8.5],
    -0.08,
    [0xcba637, 0xd9b842, 0xb88f2d, 0xe8c74b],
    isExcludedGold,
    [0.84, 1.28],
    3,
  );

  const panGeo = trackGeo(new THREE.SphereGeometry(0.055, 6, 5));
  panGeo.scale(0.85, 2.2, 0.85);
  buildRiceFieldInstanced(
    root,
    panGeo,
    m.ricePanicleGold,
    2400,
    [-58, 56],
    [-48, -9.2],
    0.66,
    [0xf4ca44, 0xe5b232, 0xffd75e],
    isExcludedGold,
    [0.82, 1.22],
    3,
  );

  // Soft grass tufts lining the main pematang footpath edges
  const tuftGeo = createRiceBladeGeo(0.32, 0.036, 0.12, trackGeo);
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
    [0.75, 1.25],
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
  // 8b. ROLLING GREEN HILLS & INSTANCED HAMPARAN POHON CEMARA (CYPRESS GROVES)
  // -------------------------------------------------------------------------
  const hillSpecs: Array<{ x: number; z: number; rx: number; ry: number; rz: number; far?: boolean }> = [
    // North valley foothills stepping toward the mountain range
    { x: -58, z: -56, rx: 28, ry: 7.4, rz: 18, far: true },
    { x: -30, z: -58, rx: 24, ry: 6.2, rz: 16, far: true },
    { x: -4, z: -61, rx: 26, ry: 6.8, rz: 17, far: true },
    { x: 26, z: -59, rx: 27, ry: 7.2, rz: 18, far: true },
    { x: 56, z: -54, rx: 28, ry: 7.8, rz: 19, far: true },
    // West flank gentle green hills behind Saung Sawah
    { x: -52, z: -26, rx: 20, ry: 5.4, rz: 22 },
    { x: -54, z: 4, rx: 19, ry: 4.6, rz: 20 },
    { x: -48, z: 28, rx: 22, ry: 5.0, rz: 18 },
    // East flank hills framing beyond Rumah Desa Besar (set comfortably back so the front & side stay wide and smooth)
    { x: 58, z: -24, rx: 20, ry: 5.8, rz: 20 },
    { x: 60, z: 8, rx: 20, ry: 4.8, rz: 19 },
    { x: 58, z: 36, rx: 20, ry: 5.2, rz: 18 },
    // Distant south rolling hills framing the valley, with a smooth, gentle saddle pass right in front of the house at x ≈ 21.2
    { x: -28, z: 54, rx: 25, ry: 5.4, rz: 18 },
    { x: 2, z: 56, rx: 16, ry: 4.6, rz: 18 },  // Gentle west-south hill terminating well before the pass
    { x: 42, z: 56, rx: 17, ry: 4.8, rz: 18 }, // Gentle east-south hill starting well after the pass
  ];
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56));
  hillSpecs.forEach((h) => {
    const mesh = addM(
      root,
      hillGeo,
      h.far ? m.mountainMid : m.grassField,
      h.x,
      -0.38,
      h.z,
      0,
      0,
      0,
      false,
      true,
    );
    mesh.scale.set(h.rx, h.ry, h.rz);
  });

  // Ground + hill elevation sampler — front yard of house & Jalan Keluar Desa pass are kept completely smooth and level
  const getTerrainOrHillY = (x: number, z: number): number => {
    // Keep front of house & spacious expanded front yard completely flat & smooth
    if (x > 3.0 && x < 40.0 && z > -11.5 && z < 36.0) {
      return -0.01;
    }
    // Jalan Keluar Desa pass: smooth gentle grade exiting the valley through the southern hill saddle
    if (Math.abs(x - 21.2) < 5.8 && z >= 26.0 && z <= 68.0) {
      return -0.01 + ((z - 26.0) / 42.0) * 0.08;
    }
    let bestY = -0.22;
    for (let i = 0; i < hillSpecs.length; i++) {
      const h = hillSpecs[i];
      const dx = (x - h.x) / h.rx;
      const dz = (z - h.z) / h.rz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 0.92) {
        const surfaceY = -0.38 + h.ry * Math.sqrt(Math.max(0, 1 - d2));
        if (surfaceY > bestY) bestY = surfaceY;
      }
    }
    // Smooth transition buffer around front yard boundary to prevent abrupt cliffs
    if (x > 3.5 && x < 38.5 && z > -10.5 && z < 31.0) {
      if (Math.abs(x - 21.2) < 5.8 && z >= 26.0) {
        return -0.01 + ((z - 26.0) / 42.0) * 0.08;
      }
      const dX = Math.max(0, Math.max(5.5 - x, x - 36.5));
      const dZ = Math.max(0, Math.max(-8.5 - z, z - 29.0));
      const dist = Math.hypot(dX, dZ);
      if (dist < 2.0) {
        const factor = dist / 2.0;
        return THREE.MathUtils.lerp(-0.01, bestY, factor);
      }
    }
    return bestY;
  };

  // Build lush layered Cemara (cypress/pine) forest with only 4 InstancedMesh draw calls
  const cemaraTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.2, 2.2, 7));
  cemaraTrunkGeo.translate(0, 1.0, 0);
  const cemaraTier1Geo = trackGeo(new THREE.ConeGeometry(1.42, 3.2, 9));
  cemaraTier1Geo.translate(0, 2.95, 0);
  const cemaraTier2Geo = trackGeo(new THREE.ConeGeometry(1.08, 2.75, 9));
  cemaraTier2Geo.translate(0, 4.45, 0);
  const cemaraTier3Geo = trackGeo(new THREE.ConeGeometry(0.7, 2.15, 9));
  cemaraTier3Geo.translate(0, 5.75, 0);

  const cemaraPlacements: Array<[number, number, number, number]> = [];
  // Keep Cemara as ~35-40% of the perimeter forest, blended naturally with broadleaf, acacia, blossom & bamboo!
  const cemaraZones: Array<{ x0: number; x1: number; z0: number; z1: number; count: number; seed: number }> = [
    { x0: -68, x1: 68, z0: -62, z1: -44, count: 28, seed: 101 }, // North foothills accents
    { x0: -66, x1: -32, z0: -44, z1: 26, count: 16, seed: 223 }, // West ridge mixed cemara
    { x0: 35, x1: 68, z0: -44, z1: 24, count: 16, seed: 347 },   // East ridge mixed cemara
    { x0: -52, x1: 48, z0: 27, z1: 48, count: 12, seed: 461 },   // South distant tree belt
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
      // Keep playable village plateau, entire spacious front yard, main pematang, camera approach, and Jalan Keluar Desa clear
      if (x > 4 && x < 38 && z > -10 && z < 30) continue;
      if (Math.abs(x) < 3.6 && z > -42 && z < 20) continue;
      if (Math.abs(x - 21.2) < 3.8 && z >= 20 && z <= 68) continue;
      const sc = 0.72 + w * 0.88;
      const ry = w * Math.PI * 2;
      cemaraPlacements.push([x, z, sc, ry]);
    }
  });

  const cCount = cemaraPlacements.length;
  const instTrunk = new THREE.InstancedMesh(cemaraTrunkGeo, m.treeTrunk, cCount);
  const instTier1 = new THREE.InstancedMesh(cemaraTier1Geo, m.foliageDark, cCount);
  const instTier2 = new THREE.InstancedMesh(cemaraTier2Geo, m.foliageLush, cCount);
  const instTier3 = new THREE.InstancedMesh(cemaraTier3Geo, m.foliageDark, cCount);
  const dummy = new THREE.Object3D();
  const cTint = new THREE.Color();
  const tierPalette = [0x265429, 0x2f6331, 0x1f4723, 0x3a6f35];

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
  const diverseFauna = buildDiverseFauna(root, m, getTerrainOrHillY, trackGeo, trackMat);

  // Unified distant layered volcanic mountain ranges spanning full studio horizon
  buildMountainRange(
    root,
    -74,
    240,
    [
      [-92, 11.5],
      [-56, 17.0],
      [-24, 13.5],
      [6, 19.6],
      [34, 12.8],
      [62, 18.2],
      [94, 11.0],
    ],
    m.mountainFar,
    trackGeo,
  );
  buildMountainRange(
    root,
    -55,
    210,
    [
      [-80, 6.8],
      [-40, 10.2],
      [-8, 7.6],
      [22, 10.8],
      [58, 8.4],
      [84, 7.2],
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

  // Unified duck flock: paddling in green paddies, golden canal, & waddling in village yard!
  const ducks = buildDuckFlock(
    root,
    [
      { x: -3.6, y: -0.055, z: -2.8, radius: 1.05, speed: 0.34, phase: 0.2, isWhite: true, onWater: true, scale: 1.0 },
      { x: -4.4, y: -0.055, z: -4.6, radius: 0.95, speed: 0.3, phase: 1.8, isWhite: false, onWater: true, scale: 0.94 },
      { x: 3.6, y: -0.055, z: -3.6, radius: 1.0, speed: 0.32, phase: 3.1, isWhite: true, onWater: true, scale: 0.98 },
      { x: -3.4, y: -0.045, z: -13.5, radius: 0.65, speed: 0.28, phase: 0.6, isWhite: true, onWater: true, scale: 0.96 },
      { x: -4.0, y: -0.045, z: -17.2, radius: 0.6, speed: 0.26, phase: 2.2, isWhite: false, onWater: true, scale: 0.92 },
      { x: 1.5, y: -0.02, z: 5.2, radius: 0.45, speed: 0.4, phase: 0.9, isWhite: true, onWater: false, scale: 0.85 },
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
      m.lanternGlow.emissiveIntensity = wSiang * 0.45 + wSore * 2.2 + wMalam * 3.8;
      saungLight.intensity = wSiang * 0.15 + wSore * 2.8 + wMalam * 5.2;
      const yardLightIntensity = wSiang * 0.0 + wSore * 4.6 + wMalam * 11.5;
      yardLampLights.forEach((l) => {
        l.intensity = yardLightIntensity;
      });
      lampHaloMat.opacity = wSiang * 0.0 + wSore * 0.36 + wMalam * 0.72;
      moteMat.opacity = wSiang * 0.22 + wSore * 0.56 + wMalam * 0.34;
      moteMat.color.setRGB(
        wSiang * 1.0 + wSore * 1.0 + wMalam * 0.72,
        wSiang * 0.98 + wSore * 0.78 + wMalam * 0.88,
        wSiang * 0.92 + wSore * 0.45 + wMalam * 1.0,
      );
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
      mixedFlora.update(dt, elapsed);
      diverseFauna.update(dt, elapsed);
      kebunTanaman.animate(dt, elapsed);
      birds.update(dt, elapsed);
      ducks.update(dt, elapsed);
    },
  };
}
