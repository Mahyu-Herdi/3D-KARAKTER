import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';
import { buildDuckFlock, buildFlyingBirdFlock, buildScenicSun } from './lokasiWildlife';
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

// =========================================================================
// LOCATION 4: INTERIOR RUANG MAKAN RUMAH DESA (Warm ending / twist set)
// Open front wall stage layout so OrbitControls never clips a wall!
// Center hero: simple wooden dining table + TWO EMPTY chairs ready for Budi & Bayu
// =========================================================================
export function buildRuangMakan(
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
): BuiltLokasiScene {
  const root = new THREE.Group();
  root.name = 'LokasiRuangMakan';

  const roomW = 8.4;
  const roomD = 6.6;
  const wallH = 3.6;

  // Clean cream-terracotta ceramic tile floor grounded flush at y = 0.000
  addM(root, trackGeo(new THREE.PlaneGeometry(roomW, roomD)), m.floorTile, 0, 0, 0, -Math.PI / 2, 0, 0, false, true);

  // Subtle exterior grass & sunlit paddy field visible through the open back window!
  const extGroup = new THREE.Group();
  extGroup.position.set(0, -0.35, -roomD * 0.5 - 6.0);
  root.add(extGroup);
  addM(extGroup, trackGeo(new THREE.PlaneGeometry(46, 30)), m.grassField, 0, 0, -8, -Math.PI / 2, 0, 0, false, false);
  const extRiceBlade = createRiceBladeGeo(0.75, 0.055, 0.2, trackGeo);
  buildRiceFieldInstanced(
    extGroup,
    extRiceBlade,
    m.riceStalkGreen,
    420,
    [-12, 12],
    [-4, 4],
    0.02,
    [0x59b23c, 0x76c949, 0x459430],
    undefined,
    [0.85, 1.2],
    13,
  );
  const extTree = buildTropicalTree(m, trackGeo, 0.95);
  extTree.group.position.set(-2.6, 0, -5.8);
  const extPalm = buildCoconutPalm(m, trackGeo, 5.8, -0.6, 0.2);
  extPalm.group.position.set(3.2, 0, -7.2);
  extGroup.add(extTree.group, extPalm.group);

  // Back wall split smoothly around large open double window (window center x=0, w=2.7, y=1.1..2.75)
  const buildWallPanel = (w: number, h: number, x: number, y: number, z: number, ry = 0, isPlaster = true) => {
    const s = new THREE.Shape();
    s.moveTo(-w * 0.5, -h * 0.5);
    s.lineTo(w * 0.5, -h * 0.5);
    s.lineTo(w * 0.5, h * 0.5);
    s.lineTo(-w * 0.5, h * 0.5);
    s.closePath();
    addM(root, createBevelShape(s, 0.16, 0.015, trackGeo), isPlaster ? m.plasterInterior : m.woodPlank, x, y, z, 0, ry, 0, true, true);
  };

  // Back wall segments around open window
  const backZ = -roomD * 0.5;
  const winW = 2.65;
  const sideW = (roomW - winW) * 0.5;
  buildWallPanel(sideW, wallH, -(winW * 0.5 + sideW * 0.5), wallH * 0.5, backZ);
  buildWallPanel(sideW, wallH, winW * 0.5 + sideW * 0.5, wallH * 0.5, backZ);
  // Wall below & above window
  buildWallPanel(winW, 1.12, 0, 0.56, backZ);
  buildWallPanel(winW, wallH - 2.72, 0, 2.72 + (wallH - 2.72) * 0.5, backZ);

  // Side walls (left & right)
  buildWallPanel(roomD, wallH, -roomW * 0.5, wallH * 0.5, 0, Math.PI / 2);
  buildWallPanel(roomD, wallH, roomW * 0.5, wallH * 0.5, 0, Math.PI / 2);

  // Warm wooden wainscoting paneling along lower half of back & side walls + timber baseboards
  const wainsH = 1.04;
  buildWallPanel(sideW - 0.02, wainsH, -(winW * 0.5 + sideW * 0.5), wainsH * 0.5, backZ + 0.1, 0, false);
  buildWallPanel(sideW - 0.02, wainsH, winW * 0.5 + sideW * 0.5, wainsH * 0.5, backZ + 0.1, 0, false);
  buildWallPanel(winW, wainsH, 0, wainsH * 0.5, backZ + 0.1, 0, false);
  buildWallPanel(roomD - 0.16, wainsH, -roomW * 0.5 + 0.1, wainsH * 0.5, 0, Math.PI / 2, false);
  buildWallPanel(roomD - 0.16, wainsH, roomW * 0.5 - 0.1, wainsH * 0.5, 0, Math.PI / 2, false);

  // Wainscoting cap rail & dark timber ceiling beams
  addM(root, trackGeo(new THREE.CylinderGeometry(0.04, 0.04, roomW, 12)), m.woodDark, 0, wainsH + 0.04, backZ + 0.16, 0, 0, Math.PI / 2);
  ([-roomW * 0.5 + 0.16, roomW * 0.5 - 0.16] as const).forEach((rx) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.04, 0.04, roomD, 12)), m.woodDark, rx, wainsH + 0.04, 0, Math.PI / 2, 0, 0);
  });

  // Warm wooden ceiling planks & exposed rafters
  addM(root, trackGeo(new THREE.PlaneGeometry(roomW + 0.2, roomD + 0.2)), m.woodPlank, 0, wallH, 0, Math.PI / 2, 0, 0, false, false);
  ([-2.6, 0, 2.6] as const).forEach((bx) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.09, 0.09, roomD, 12)), m.woodDark, bx, wallH - 0.09, 0, Math.PI / 2, 0, 0);
  });

  // Open wooden window frame & swung-open shutters letting golden afternoon light pour in
  addM(root, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, winW + 0.24, 12)), m.woodDark, 0, 1.12, backZ + 0.08, 0, 0, Math.PI / 2);
  addM(root, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, winW + 0.24, 12)), m.woodDark, 0, 2.72, backZ + 0.08, 0, 0, Math.PI / 2);
  ([-winW * 0.5, winW * 0.5] as const).forEach((wx) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.66, 12)), m.woodDark, wx, 1.92, backZ + 0.08);
  });
  // Swung-open side window leaves
  ([-1, 1] as const).forEach((side) => {
    const leaf = new THREE.Group();
    leaf.position.set(side * winW * 0.5, 1.92, backZ + 0.14);
    leaf.rotation.y = side * -1.15;
    root.add(leaf);
    const lShape = new THREE.Shape().moveTo(0, -0.76).lineTo(side * 0.85, -0.76).lineTo(side * 0.85, 0.76).lineTo(0, 0.76);
    addM(leaf, createBevelShape(lShape, 0.06, 0.015, trackGeo), m.woodWarm, side * 0.42, 0, 0);
  });

  // Soft volumetric golden afternoon sunbeam streaming diagonally from open window toward the floor/table
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: m.sunbeamTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
  );
  const beamGeo = trackGeo(new THREE.PlaneGeometry(2.85, 4.4));
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  beam1.position.set(0.15, 1.45, backZ + 1.85);
  beam1.rotation.set(-0.68, 0.12, 0);
  root.add(beam1);

  const beam2 = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 3.8)), beamMat);
  beam2.position.set(-0.2, 1.35, backZ + 1.7);
  beam2.rotation.set(-0.65, -0.25, 0.15);
  root.add(beam2);

  // Subtle warm wooden sideboard cabinet against the left wall
  const cab = new THREE.Group();
  cab.position.set(-roomW * 0.5 + 0.52, 0, -0.7);
  cab.rotation.y = Math.PI / 2;
  root.add(cab);
  const cabShape = new THREE.Shape().moveTo(-0.92, -0.34).lineTo(0.92, -0.34).lineTo(0.92, 0.34).lineTo(-0.92, 0.34);
  addM(cab, createBevelShape(cabShape, 0.84, 0.025, trackGeo), m.woodFurniture, 0, 0.46, 0, Math.PI / 2, 0, 0);
  // Top slab
  const cTopShape = new THREE.Shape().moveTo(-0.98, -0.38).lineTo(0.98, -0.38).lineTo(0.98, 0.38).lineTo(-0.98, 0.38);
  addM(cab, createBevelShape(cTopShape, 0.05, 0.015, trackGeo), m.woodDark, 0, 0.9, 0, Math.PI / 2, 0, 0);
  // Simple ceramic teapot + stack of bowls on sideboard
  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.09, 0),
    new THREE.Vector2(0.14, 0.1),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.07, 0.26),
    new THREE.Vector2(0, 0.29),
  ];
  addM(cab, trackGeo(new THREE.LatheGeometry(potPts, 18)), m.ceramicCream, -0.35, 0.93, 0.04);
  for (let b = 0; b < 3; b++) {
    const bPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.07, 0),
      new THREE.Vector2(0.13, 0.07),
      new THREE.Vector2(0.115, 0.07),
      new THREE.Vector2(0.05, 0.015),
    ];
    addM(cab, trackGeo(new THREE.LatheGeometry(bPts, 16)), m.ceramicCream, 0.32, 0.93 + b * 0.042, 0.02);
  }

  // Framed minimalist Indonesian rice field painting on the right wall
  const frame = new THREE.Group();
  frame.position.set(roomW * 0.5 - 0.14, 1.98, -0.6);
  frame.rotation.y = -Math.PI / 2;
  root.add(frame);
  addM(frame, createBevelShape(new THREE.Shape().moveTo(-0.68, -0.52).lineTo(0.68, -0.52).lineTo(0.68, 0.52).lineTo(-0.68, 0.52), 0.06, 0.015, trackGeo), m.woodDark, 0, 0, 0);
  addM(frame, trackGeo(new THREE.PlaneGeometry(1.18, 0.88)), m.paintingCanvas, 0, 0, 0.036);

  // Corner terracotta potted indoor plant next to the back right wall
  const plantPotPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.32, 0.48),
    new THREE.Vector2(0.24, 0.48),
  ];
  addM(root, trackGeo(new THREE.LatheGeometry(plantPotPts, 18)), m.terracottaPot, 3.15, 0, -2.35);
  const leafGeo = createRiceBladeGeo(0.75, 0.11, 0.32, trackGeo);
  for (let l = 0; l < 7; l++) {
    const yaw = (l / 7) * Math.PI * 2;
    const lf = addM(root, leafGeo, l % 2 === 0 ? m.foliageLush : m.foliageWarm, 3.15, 0.42, -2.35, 0.42, yaw, 0);
    lf.rotation.order = 'YXZ';
  }

  // Warm hanging woven rattan pendant lamp directly above center dining table
  const pendant = new THREE.Group();
  pendant.position.set(0, wallH - 0.05, 0.1);
  root.add(pendant);
  addM(pendant, trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 8)), m.woodDark, 0, -0.52, 0);
  const shadePts = [
    new THREE.Vector2(0.08, 0.14),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.36, -0.18),
    new THREE.Vector2(0.34, -0.2),
    new THREE.Vector2(0.2, 0.0),
    new THREE.Vector2(0.06, 0.12),
  ];
  addM(pendant, trackGeo(new THREE.LatheGeometry(shadePts, 24)), m.rattanShade, 0, -1.12, 0);
  addM(pendant, trackGeo(new THREE.SphereGeometry(0.085, 14, 12)), m.lanternGlow, 0, -1.18, 0);

  // Soft warm dining room ceiling light
  const lampLight = new THREE.PointLight(0xffcb78, 4.2, 11, 1.4);
  lampLight.position.set(0, 2.3, 0.1);
  root.add(lampLight);

  // =========================================================================
  // CENTER STAGE: Simple wooden dining table + TWO EMPTY chairs for Budi & Bayu
  // =========================================================================
  const table = new THREE.Group();
  table.position.set(0, 0, 0.1);
  root.add(table);

  // Rounded beveled solid wood tabletop (table height = 0.80 m)
  const topShape = new THREE.Shape();
  topShape.moveTo(-0.82, -0.46);
  topShape.lineTo(0.82, -0.46);
  topShape.quadraticCurveTo(0.92, -0.46, 0.92, -0.36);
  topShape.lineTo(0.92, 0.36);
  topShape.quadraticCurveTo(0.92, 0.46, 0.82, 0.46);
  topShape.lineTo(-0.82, 0.46);
  topShape.quadraticCurveTo(-0.92, 0.46, -0.92, 0.36);
  topShape.lineTo(-0.92, -0.36);
  topShape.quadraticCurveTo(-0.92, -0.46, -0.82, -0.46);
  addM(table, createBevelShape(topShape, 0.06, 0.02, trackGeo), m.woodFurniture, 0, 0.78, 0, Math.PI / 2, 0, 0);
  // Subtle apron skirts beneath tabletop
  addM(table, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.48, 10)), m.woodDark, 0, 0.71, -0.34, 0, 0, Math.PI / 2);
  addM(table, trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.48, 10)), m.woodDark, 0, 0.71, 0.34, 0, 0, Math.PI / 2);

  // Four tapered turned wooden table legs resting flush on y = 0.000
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.032, 0.76, 12));
  ([
    [-0.72, -0.32],
    [0.72, -0.32],
    [-0.72, 0.32],
    [0.72, 0.32],
  ] as const).forEach(([lx, lz]) => {
    addM(table, legGeo, m.woodDark, lx, 0.38, lz);
  });

  // Two clean EMPTY sculpted wooden dining chairs facing inward (left & right for Budi and Bayu)
  const buildEmptyChair = (x: number, rotY: number) => {
    const ch = new THREE.Group();
    ch.position.set(x, 0, 0.1);
    ch.rotation.y = rotY;
    root.add(ch);

    const seatShape = new THREE.Shape();
    seatShape.moveTo(-0.22, -0.22);
    seatShape.lineTo(0.22, -0.22);
    seatShape.quadraticCurveTo(0.27, -0.22, 0.27, -0.17);
    seatShape.lineTo(0.27, 0.17);
    seatShape.quadraticCurveTo(0.27, 0.22, 0.22, 0.22);
    seatShape.lineTo(-0.22, 0.22);
    seatShape.quadraticCurveTo(-0.27, 0.22, -0.27, 0.17);
    seatShape.lineTo(-0.27, -0.17);
    seatShape.quadraticCurveTo(-0.27, -0.22, -0.22, -0.22);
    addM(ch, createBevelShape(seatShape, 0.045, 0.015, trackGeo), m.woodFurniture, 0, 0.45, 0, Math.PI / 2, 0, 0);

    const cLegGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.02, 0.44, 10));
    ([
      [-0.2, -0.17],
      [0.2, -0.17],
      [-0.2, 0.17],
      [0.2, 0.17],
    ] as const).forEach(([lx, lz]) => {
      addM(ch, cLegGeo, m.woodDark, lx, 0.22, lz);
    });

    // Gently angled chair backrest
    ([-0.2, 0.2] as const).forEach((bx) => {
      const postCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, 0.45, -0.17),
        new THREE.Vector3(bx, 0.72, -0.21),
        new THREE.Vector3(bx, 0.96, -0.24),
      ]);
      addM(ch, trackGeo(new THREE.TubeGeometry(postCurve, 8, 0.024, 10, false)), m.woodDark);
    });
    ([0.68, 0.88] as const).forEach((by, bi) => {
      addM(ch, trackGeo(new THREE.CapsuleGeometry(0.025, 0.36, 4, 8)), m.woodWarm, 0, by, -0.2 - bi * 0.028, 0, 0, Math.PI / 2);
    });
  };

  buildEmptyChair(-1.26, Math.PI / 2);
  buildEmptyChair(1.26, -Math.PI / 2);

  return {
    root,
    animate: (_dt, elapsed) => {
      extPalm.crown.rotation.z = Math.sin(elapsed * 0.9) * 0.04;
      pendant.rotation.z = Math.sin(elapsed * 0.85) * 0.015;
      lampLight.intensity = 4.05 + Math.sin(elapsed * 2.2) * 0.15;
      beamMat.opacity = 0.31 + Math.sin(elapsed * 0.9) * 0.03;
    },
  };
}

// =========================================================================
// LOCATION 5: WIDE SHOT SAWAH MENGUNING GOLDEN HOUR (Peaceful B-Roll)
// =========================================================================
export function buildSawahSunset(
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): BuiltLokasiScene {
  const root = new THREE.Group();
  root.name = 'LokasiSawahSunset';

  // Vast earthy ground & dark wet paddy mud soil bed under calm golden water
  addM(root, trackGeo(new THREE.PlaneGeometry(380, 380)), m.mudBank, 0, -0.22, -16, -Math.PI / 2, 0, 0, false, true);
  addM(root, trackGeo(new THREE.PlaneGeometry(140, 110)), m.mudBank, 0, -0.15, -20, -Math.PI / 2, 0, 0, false, true);
  addM(root, trackGeo(new THREE.PlaneGeometry(140, 110)), m.paddyWaterGold, 0, -0.07, -20, -Math.PI / 2, 0, 0, false, true);

  // Winding calm irrigation stream through the golden paddies
  const streamPts = [
    new THREE.Vector3(-1.2, -0.03, 16),
    new THREE.Vector3(0.4, -0.03, 6),
    new THREE.Vector3(-0.9, -0.03, -6),
    new THREE.Vector3(1.8, -0.03, -20),
    new THREE.Vector3(-1.5, -0.03, -38),
  ];
  const streamCurve = new THREE.CatmullRomCurve3(streamPts);
  const streamGeo = trackGeo(new THREE.TubeGeometry(streamCurve, 48, 0.95, 8, false));
  const streamMesh = addM(root, streamGeo, m.paddyWaterGold, 0, -0.064, 0, 0, 0, 0, false, true);
  streamMesh.scale.set(1, 0.022, 1);

  // Prominent raised curved foreground earthen bund ridge (tanggul utama) at y = +0.15
  const bundPts = [
    new THREE.Vector3(-22, 0.08, 4.2),
    new THREE.Vector3(-8, 0.08, 1.8),
    new THREE.Vector3(0, 0.08, 1.4),
    new THREE.Vector3(8, 0.08, 2.2),
    new THREE.Vector3(24, 0.08, 5.2),
  ];
  const bundCurve = new THREE.CatmullRomCurve3(bundPts);
  const bundGeo = trackGeo(new THREE.TubeGeometry(bundCurve, 40, 0.85, 10, false));
  const bund = addM(root, bundGeo, m.mudPath, 0, -0.01, 0, 0, 0, 0, true, true);
  bund.scale.set(1, 0.28, 1.35);

  // Clear raised terraced cross & side dikes (tanggul sawah) slicing through the golden fields
  const buildGoldBund = (x: number, z: number, len: number, rotY: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.56, -0.14);
    sh.lineTo(-0.28, 0.14);
    sh.lineTo(0.28, 0.14);
    sh.lineTo(0.56, -0.14);
    sh.closePath();
    const g = trackGeo(new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }));
    g.center();
    addM(root, g, m.mudBank, x, 0.0, z, 0, rotY, 0, true, true);
    const topSh = new THREE.Shape();
    topSh.moveTo(-0.26, 0);
    topSh.lineTo(-0.18, 0.055);
    topSh.lineTo(0.18, 0.055);
    topSh.lineTo(0.26, 0);
    topSh.closePath();
    const tg = trackGeo(new THREE.ExtrudeGeometry(topSh, { depth: len, bevelEnabled: false }));
    tg.center();
    addM(root, tg, m.grassField, x, 0.155, z, 0, rotY, 0, false, true);
  };
  ([-8.0, -18.5, -29.0] as const).forEach((bz) => buildGoldBund(0, bz, 62, Math.PI / 2));
  ([-12.5, 12.5] as const).forEach((bx) => buildGoldBund(bx, -16, 48, 0));

  // Exclude stream, foreground bund clearing, and raised dikes from golden rice stalks
  const isClearArea = (x: number, z: number) => {
    const bundZ = 1.4 + (Math.abs(x) / 22) * 3.0;
    if (Math.abs(z - bundZ) < 1.35) return true;
    const streamX = Math.sin(z * 0.12) * 1.4;
    if (Math.abs(x - streamX) < 1.35 && z > -26 && z < 14) return true;
    if (
      Math.abs(z + 8.0) < 0.72 ||
      Math.abs(z + 18.5) < 0.72 ||
      Math.abs(z + 29.0) < 0.72 ||
      Math.abs(x + 12.5) < 0.72 ||
      Math.abs(x - 12.5) < 0.72
    ) return true;
    return false;
  };

  // Thousands of sweeping golden ripe rice stalks rooted firmly at -0.08 (sway via GPU wind shader!)
  const stalkGeo = createRiceBladeGeo(0.84, 0.052, 0.3, trackGeo);
  buildRiceFieldInstanced(
    root,
    stalkGeo,
    m.riceStalkGold,
    3800,
    [-34, 34],
    [-42, 12],
    -0.08,
    [0xcba637, 0xd9b842, 0xb88f2d, 0xe8c74b],
    isClearArea,
    [0.84, 1.28],
    3,
  );

  // Golden rice panicle tips matching the wind shader seamlessly
  const panGeo = trackGeo(new THREE.SphereGeometry(0.055, 6, 5));
  panGeo.scale(0.85, 2.2, 0.85);
  buildRiceFieldInstanced(
    root,
    panGeo,
    m.ricePanicleGold,
    1800,
    [-28, 28],
    [-32, 10],
    0.66,
    [0xf4ca44, 0xe5b232, 0xffd75e],
    isClearArea,
    [0.82, 1.22],
    3,
  );

  // Towering silhouetted coconut palms on far left & right framing the golden horizon
  const palmL1 = buildCoconutPalm(m, trackGeo, 9.2, 1.2, 0.25);
  palmL1.group.position.set(-15.5, -0.15, -14);
  const palmL2 = buildCoconutPalm(m, trackGeo, 7.6, 0.85, -0.2);
  palmL2.group.position.set(-19.5, -0.15, -22);
  const palmR1 = buildCoconutPalm(m, trackGeo, 8.8, -1.1, 0.2);
  palmR1.group.position.set(16.2, -0.15, -16);
  const palmR2 = buildCoconutPalm(m, trackGeo, 7.4, -0.75, -0.2);
  palmR2.group.position.set(20.5, -0.15, -25);
  root.add(palmL1.group, palmL2.group, palmR1.group, palmR2.group);

  // Layered warm dusk volcanic mountain range silhouettes
  buildMountainRange(
    root,
    -68,
    155,
    [
      [-48, 11.5],
      [-22, 18.4],
      [-4, 13.0],
      [16, 20.2],
      [42, 12.8],
      [58, 9.5],
    ],
    m.mountainWarmFar,
    trackGeo,
  );
  buildMountainRange(
    root,
    -50,
    135,
    [
      [-38, 6.8],
      [-12, 10.2],
      [12, 8.4],
      [38, 10.8],
    ],
    m.mountainWarmMid,
    trackGeo,
  );

  // Subtle floating golden sunlit bokeh dust motes drifting across the calm golden hour vista
  const moteMat = trackMat(
    new THREE.SpriteMaterial({
      map: m.bokehTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const motes: Array<{ sprite: THREE.Sprite; bx: number; by: number; bz: number; phase: number; speed: number }> = [];
  for (let i = 0; i < 36; i++) {
    const sp = new THREE.Sprite(moteMat);
    const bx = ((i * 73) % 28) - 14;
    const by = 0.65 + ((i * 37) % 32) * 0.12;
    const bz = -20 + ((i * 59) % 28);
    const sc = 0.14 + (i % 5) * 0.04;
    sp.scale.set(sc, sc, 1);
    sp.position.set(bx, by, bz);
    root.add(sp);
    motes.push({
      sprite: sp,
      bx,
      by,
      bz,
      phase: i * 0.85,
      speed: 0.45 + (i % 4) * 0.15,
    });
  }

  const palms = [palmL1, palmL2, palmR1, palmR2];

  // Dramatic warm golden sunset sun hovering right above the mountain horizon
  buildScenicSun(root, [2.5, 19.5, -88], 0xffe49c, 0xff8d3a, 8.2, trackGeo, trackMat, trackTex);

  // Graceful flock of 7 silhouetted birds soaring right across the golden sunset sky
  const birds = buildFlyingBirdFlock(
    root,
    {
      count: 7,
      center: [0, 0, -26],
      radiusX: 20,
      radiusZ: 11,
      baseY: 11.2,
      bodyColor: 0x3b261c,
      wingColor: 0x4f3325,
      beakColor: 0x7a4822,
      scale: 0.96,
      speed: 0.2,
    },
    trackGeo,
    trackMat,
  );

  // Serene flock of ducks paddling slowly down the golden reflective irrigation canal
  const ducks = buildDuckFlock(
    root,
    [
      { x: 0.1, y: -0.045, z: -2.2, radius: 0.55, speed: 0.3, phase: 0.1, isWhite: true, onWater: true, scale: 0.98 },
      { x: -0.45, y: -0.045, z: -4.2, radius: 0.5, speed: 0.28, phase: 1.4, isWhite: false, onWater: true, scale: 0.92 },
      { x: 0.35, y: -0.045, z: -8.5, radius: 0.65, speed: 0.26, phase: 2.8, isWhite: true, onWater: true, scale: 0.95 },
      { x: -0.3, y: -0.045, z: -11.2, radius: 0.6, speed: 0.25, phase: 4.3, isWhite: false, onWater: true, scale: 0.9 },
    ],
    trackGeo,
    trackMat,
  );

  return {
    root,
    animate: (dt, elapsed) => {
      palms.forEach((p, idx) => {
        p.crown.rotation.z = Math.sin(elapsed * 0.78 + idx * 1.1) * 0.04;
      });
      motes.forEach((mt) => {
        mt.sprite.position.x = mt.bx + Math.sin(elapsed * mt.speed + mt.phase) * 0.75;
        mt.sprite.position.y = mt.by + Math.cos(elapsed * mt.speed * 0.8 + mt.phase) * 0.35;
      });
      birds.update(dt, elapsed);
      ducks.update(dt, elapsed);
    },
  };
}
