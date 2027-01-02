import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';
import {
  addM,
  buildTropicalTree,
  createBevelShape,
  createRiceBladeGeo,
} from './lokasiPart1';
import {
  buildCameraTripodAndSoftbox,
  buildHouseNameplate,
  buildJemuranBaju,
  buildKulkas,
  buildMesinCuci,
  buildModernBed,
  buildModernKitchenette,
  buildModernSofa,
  buildModernWcFixtures,
  buildPcSetupAndDesk,
  buildRoundDeckChair,
  buildTvConsole,
  buildWallSconce,
  createBayuFamilyPortraitTexture,
  createModernHomeMaterials,
  type ModernHomeMaterials,
  type TrackGeo,
  type TrackMat,
  type TrackTex,
} from './commonAppliances';
import type { VillagePointLightPool } from './lightPool';
import {
  registerBoxColliders,
  registerCircleColliders,
  registerClimbableTargets,
  registerSteppingStones,
  type Aabb,
} from './studioCollision';

export const BAYU_ORIGIN = { x: 46.5, z: -64.5, deckY: 0.62, l2Y: 3.22 };
export const GIANT_TREE_POS = { x: 52.3, z: -62.5 };
export const STUDIO_ORIGIN = { x: 57.5, z: -61.5, deckY: 0.42 };

export type BayuCutawayMode = 'none' | 'l2_roof' | 'l1_open';

export interface BayuAndStudioResult {
  group: THREE.Group;
  bayuRoofGroup: THREE.Group;
  studioRoofGroup: THREE.Group;
  setRoofOpen: (open: boolean) => void;
  setBayuCutaway: (mode: BayuCutawayMode) => void;
  setStudioRoofOpen: (open: boolean) => void;
  setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
  animate: (dt: number, elapsed: number) => void;
}

export function isInsideRumahBayuL1(x: number, z: number): boolean {
  const bx = x - BAYU_ORIGIN.x;
  const bz = z - BAYU_ORIGIN.z;
  return bx >= -4.15 && bx <= 4.15 && bz >= -2.95 && bz <= 2.35;
}

export function isInsideRumahBayuL2(x: number, z: number): boolean {
  const bx = x - BAYU_ORIGIN.x;
  const bz = z - BAYU_ORIGIN.z;
  return bx >= -3.1 && bx <= 3.1 && bz >= -2.5 && bz <= 1.55;
}

export function isInsideStudioErbea(x: number, z: number): boolean {
  const sx = x - STUDIO_ORIGIN.x;
  const sz = z - STUDIO_ORIGIN.z;
  return sx >= -3.25 && sx <= 3.25 && sz >= -2.65 && sz <= 2.65;
}

/** Elevated floor sampler hook called by studioCollision.getStudioGroundY(x, z, curY) */
export function sampleBayuAndStudioGroundY(x: number, z: number, curY: number): number | null {
  // --- A. Rumah Bayu ---
  const bx = x - BAYU_ORIGIN.x;
  const bz = z - BAYU_ORIGIN.z;

  // 1. Lantai 2 Kamar Risma + Wrap-Around Balcony (y = 3.22)
  if (
    curY >= BAYU_ORIGIN.l2Y - 1.1 &&
    ((bx >= -4.45 && bx <= 5.95 && bz >= -2.95 && bz <= 3.85) ||
      (bx >= -5.5 && bx <= -4.4 && bz >= -2.95 && bz <= -1.4))
  ) {
    // Exclude tiny cutout circle around the giant tree trunk
    if (Math.hypot(x - GIANT_TREE_POS.x, z - GIANT_TREE_POS.z) > 0.72) {
      return BAYU_ORIGIN.l2Y;
    }
  }

  // 2. West Exterior Staircase ascending L1 deck (z=3.6, y=0.62) -> L2 landing (z=-1.6, y=3.22)
  if (bx >= -5.55 && bx <= -4.4 && bz >= -1.6 && bz <= 3.7) {
    const t = Math.max(0, Math.min(1, (3.6 - bz) / 5.2));
    const stairY = BAYU_ORIGIN.deckY + t * (BAYU_ORIGIN.l2Y - BAYU_ORIGIN.deckY);
    if (curY >= stairY - 1.25 || curY < 0.0 || t < 0.25) {
      return stairY;
    }
  }

  // 3. Lantai 1 Deck & Interior (y = 0.62)
  if (bx >= -4.45 && bx <= 4.45 && bz >= -3.25 && bz <= 4.85) {
    return BAYU_ORIGIN.deckY;
  }

  // 4. Lantai 1 Front Stairs descending deck (z=4.85, y=0.62) -> yard (z=6.15, y=0.0)
  if (bx >= 1.3 && bx <= 3.7 && bz > 4.85 && bz <= 6.2) {
    const t = Math.max(0, Math.min(1, 1 - (bz - 4.85) / 1.35));
    return t * BAYU_ORIGIN.deckY;
  }

  // --- B. Studio ERBEA ---
  const sx = x - STUDIO_ORIGIN.x;
  const sz = z - STUDIO_ORIGIN.z;

  // 1. Studio Deck & Interior (y = 0.42)
  if (sx >= -3.55 && sx <= 3.55 && sz >= -2.95 && sz <= 4.25) {
    return STUDIO_ORIGIN.deckY;
  }

  // 2. Wide Front Cedar Steps (download (2) aesthetic!)
  if (sx >= -2.1 && sx <= 2.1 && sz > 4.25 && sz <= 5.35) {
    const t = Math.max(0, Math.min(1, 1 - (sz - 4.25) / 1.1));
    return t * STUDIO_ORIGIN.deckY;
  }

  return null;
}

/** Framed dark aluminum window pane with optional warm glow backing */
function addFramedWindow(
  parent: THREE.Object3D,
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  ry = 0,
  addMullion = true,
  withWarmGlow = true,
) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = ry;
  const t = 0.06;
  const d = 0.14;
  addM(wg, trackGeo(new THREE.BoxGeometry(w, t, d)), mm.blackTrim, 0, h * 0.5, 0);
  addM(wg, trackGeo(new THREE.BoxGeometry(w, t, d)), mm.blackTrim, 0, -h * 0.5, 0);
  addM(wg, trackGeo(new THREE.BoxGeometry(t, h, d)), mm.blackTrim, -w * 0.5, 0, 0);
  addM(wg, trackGeo(new THREE.BoxGeometry(t, h, d)), mm.blackTrim, w * 0.5, 0, 0);
  if (addMullion && w > 0.9) {
    addM(wg, trackGeo(new THREE.BoxGeometry(0.04, h - t, 0.08)), mm.blackTrim, 0, 0, 0);
  }
  addM(wg, trackGeo(new THREE.PlaneGeometry(w - t, h - t)), mm.glassClear, 0, 0, 0, 0, 0, 0, false, false);
  if (withWarmGlow) {
    addM(wg, trackGeo(new THREE.PlaneGeometry(w - t - 0.02, h - t - 0.02)), mm.windowGlowMat, 0, 0, -0.03, 0, 0, 0, false, false);
  }
  parent.add(wg);
}

/** Framed glass balcony balustrade with warm cedar top handrail (images (10) signature!) */
function addGlassRailingSpan(
  parent: THREE.Object3D,
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  baseY: number,
  height = 0.95,
) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const cx = (x1 + x2) * 0.5;
  const cz = (z1 + z2) * 0.5;
  const ry = Math.atan2(dx, dz) - Math.PI / 2;

  const rg = new THREE.Group();
  rg.position.set(cx, baseY, cz);
  rg.rotation.y = ry;
  // Glass sheet
  addM(rg, trackGeo(new THREE.PlaneGeometry(len - 0.08, height - 0.14)), mm.glassRailing, 0, height * 0.5 - 0.02, 0, 0, 0, 0, false, false);
  // Warm cedar top handrail
  addM(rg, trackGeo(new THREE.BoxGeometry(len + 0.06, 0.055, 0.085)), mm.cedarPlank, 0, height, 0);
  // Slim matte-black posts at ends & midpoints
  const postCount = Math.max(2, Math.round(len / 1.45) + 1);
  for (let i = 0; i < postCount; i++) {
    const px = -len * 0.5 + (i / (postCount - 1)) * len;
    addM(rg, trackGeo(new THREE.BoxGeometry(0.048, height + 0.02, 0.048)), mm.blackTrim, px, height * 0.5, 0);
  }
  parent.add(rg);
}

/** White river-stone + mulch garden bed border with lush ferns & low shrubs (images (10) + download (2)) */
function addLandscapedPlanterBed(
  parent: THREE.Object3D,
  mm: ModernHomeMaterials,
  m: LokasiMaterialSet,
  trackGeo: TrackGeo,
  cx: number,
  cz: number,
  w: number,
  d: number,
  leafGeo: THREE.BufferGeometry,
) {
  const bed = new THREE.Group();
  bed.position.set(cx, 0, cz);
  // Dark mulch pad
  addM(bed, trackGeo(new THREE.BoxGeometry(w, 0.07, d)), mm.mulchMat, 0, 0.02, 0, 0, 0, 0, false, true);
  // White river-stone curb stones around perimeter
  const stoneGeo = trackGeo(new THREE.DodecahedronGeometry(0.11, 0));
  const step = 0.24;
  const nx = Math.max(2, Math.floor(w / step));
  for (let i = 0; i <= nx; i++) {
    const sx = -w * 0.5 + (i / nx) * w;
    [-d * 0.5, d * 0.5].forEach((sz) => {
      const st = addM(bed, stoneGeo, mm.pebbleBedMat, sx, 0.055, sz, i * 0.4, i * 0.8, 0, true, true);
      st.scale.set(1.15, 0.72, 0.92);
    });
  }
  const nz = Math.max(2, Math.floor(d / step));
  for (let i = 1; i < nz; i++) {
    const sz = -d * 0.5 + (i / nz) * d;
    [-w * 0.5, w * 0.5].forEach((sx) => {
      const st = addM(bed, stoneGeo, mm.pebbleBedMat, sx, 0.055, sz, i * 0.3, i * 1.1, 0, true, true);
      st.scale.set(0.95, 0.72, 1.15);
    });
  }
  // Fern & low shrub tufts
  const tuftCount = Math.max(2, Math.floor((w * d) / 0.85));
  for (let i = 0; i < tuftCount; i++) {
    const tx = -w * 0.38 + ((i * 0.71) % 1) * (w * 0.76);
    const tz = -d * 0.3 + ((i * 0.43 + 0.25) % 1) * (d * 0.6);
    for (let l = 0; l < 5; l++) {
      const lf = addM(
        bed,
        leafGeo,
        l % 2 === 0 ? m.foliageLush : m.foliageWarm,
        tx,
        0.04,
        tz,
        0.52 + (i % 2) * 0.14,
        (l / 5) * Math.PI * 2 + i * 0.6,
        0,
        true,
        true,
      );
      lf.rotation.order = 'YXZ';
      lf.scale.setScalar(0.55 + (i % 3) * 0.14);
    }
  }
  parent.add(bed);
}

/** Potted tropical plant accent for decks & balconies */
function addPottedPlant(
  parent: THREE.Object3D,
  m: LokasiMaterialSet,
  mm: ModernHomeMaterials,
  trackGeo: TrackGeo,
  leafGeo: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  scale = 1,
) {
  const p = new THREE.Group();
  p.position.set(x, y, z);
  p.scale.setScalar(scale);
  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.2, 0.34),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.14, 0.33),
    new THREE.Vector2(0, 0.33),
  ];
  addM(p, trackGeo(new THREE.LatheGeometry(potPts, 12)), mm.fridgeCharcoal, 0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const lf = addM(p, leafGeo, i % 2 === 0 ? m.foliageLush : m.foliageWarm, 0, 0.31, 0, 0.44, (i / 6) * Math.PI * 2, 0);
    lf.rotation.order = 'YXZ';
    lf.scale.setScalar(0.68);
  }
  parent.add(p);
}

const GIANT_TREE_SCALE = 1.85;

/** Reuse the village's built-in tropical tree so bark and broadleaf canopy textures match 100% */
function buildGiantTree(
  m: LokasiMaterialSet,
  trackGeo: TrackGeo,
): { group: THREE.Group; canopy: THREE.Group } {
  const tree = buildTropicalTree(m, trackGeo, GIANT_TREE_SCALE);
  tree.group.name = 'PohonBesarRumahBayu';
  tree.group.position.set(GIANT_TREE_POS.x, -0.02, GIANT_TREE_POS.z);
  return tree;
}

export function buildRumahBayuAndStudio(
  m: LokasiMaterialSet,
  maxAniso: number,
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  trackTex: TrackTex,
  lightPool?: VillagePointLightPool,
): BayuAndStudioResult {
  const mm = createModernHomeMaterials(maxAniso, trackMat, trackTex);
  const root = new THREE.Group();
  root.name = 'RumahBayuDanStudioERBEA';
  const leafGeo = createRiceBladeGeo(0.76, 0.13, 0.34, trackGeo);

  const colliders: Aabb[] = [];
  const addLocalBox = (ox: number, oz: number, x1: number, x2: number, z1: number, z2: number) => {
    colliders.push({
      minX: ox + Math.min(x1, x2),
      maxX: ox + Math.max(x1, x2),
      minZ: oz + Math.min(z1, z2),
      maxZ: oz + Math.max(z1, z2),
    });
  };

  // Light collection for atmosphere modulation (pooled to keep shader light count minimal)
  const warmLights: Array<{ light: { intensity: number }; base: number }> = [];
  const addWarmLight = (parent: THREE.Object3D, color: number, intensity: number, dist: number, x: number, y: number, z: number) => {
    if (lightPool) {
      const vl = lightPool.register(parent, color, intensity, dist, 1.4, x, y, z);
      warmLights.push({ light: vl, base: intensity });
      return vl;
    }
    const l = new THREE.PointLight(color, intensity, dist, 1.4);
    l.position.set(x, y, z);
    parent.add(l);
    warmLights.push({ light: l, base: intensity });
    return l;
  };

  // =========================================================================
  // 1. SHARED COURTYARD, WIDE PARKING PLAZA (MOBIL/KAPAL/PESAWAT) & LANDSCAPING
  // =========================================================================
  // Gravel apron beneath Rumah Bayu, giant tree & Studio ERBEA
  addM(root, trackGeo(new THREE.BoxGeometry(22.4, 0.04, 14.0)), mm.pebbleBedMat, 51.6, -0.015, -62.6, 0, 0, 0, false, true);

  // Spacious flat parking plaza between the houses and Kebun Melon/Labu (~28m x 15m)
  const parkX = 53.0;
  const parkZ = -47.2;
  const parkW = 28.0;
  const parkD = 15.0;
  addM(root, trackGeo(new THREE.BoxGeometry(parkW, 0.045, parkD)), mm.concreteStone, parkX, -0.008, parkZ, 0, 0, 0, false, true);
  // Subtle gravel rim shoulders on north, east & south edges (leaving west road entrance wide open!)
  addM(root, trackGeo(new THREE.BoxGeometry(parkW + 0.6, 0.04, 0.55)), mm.cedarDark, parkX, 0.015, parkZ - parkD * 0.5 - 0.12);
  addM(root, trackGeo(new THREE.BoxGeometry(0.55, 0.04, parkD + 0.6)), mm.cedarDark, parkX + parkW * 0.5 + 0.12, 0.015, parkZ);
  addM(root, trackGeo(new THREE.BoxGeometry(parkW + 0.6, 0.04, 0.55)), mm.cedarDark, parkX, 0.015, parkZ + parkD * 0.5 + 0.12);

  // Clean muted warm-white bay divider strips (3 wide car bays + 1 oversized boat/aircraft bay on east)
  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.78, metalness: 0.0 }),
  );
  ([43.6, 48.2, 52.8, 57.4] as const).forEach((bx) => {
    addM(root, trackGeo(new THREE.BoxGeometry(0.14, 0.01, 6.2)), stripeMat, bx, 0.018, parkZ - 3.6, 0, 0, 0, false, true);
  });
  // Extra-wide bay outline on east side for large vehicle / boat / aircraft
  addM(root, trackGeo(new THREE.BoxGeometry(8.2, 0.01, 0.14)), stripeMat, 61.9, 0.018, parkZ + 3.4, 0, 0, 0, false, true);
  addM(root, trackGeo(new THREE.BoxGeometry(0.14, 0.01, 9.6)), stripeMat, 66.0, 0.018, parkZ - 1.3, 0, 0, 0, false, true);

  // Round stepping stone walkways linking parking plaza -> Rumah Bayu stairs -> giant tree -> Studio ERBEA steps
  const pavers: Array<[number, number]> = [
    [49.0, -55.3], [49.0, -56.6], [49.0, -57.8],
    [51.2, -56.0], [52.8, -56.0], [54.4, -56.0], [56.0, -55.9], [57.5, -55.7],
    // Short stepping path straight south from parking plaza to Kebun Melon signboard!
    [45.6, -39.2], [45.4, -38.1],
  ];
  pavers.forEach(([px, pz], idx) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.42, 0.45, 0.055, 14)), mm.concreteStone, px, 0.012, pz, 0, idx * 0.25, 0, false, true);
  });
  registerSteppingStones(pavers.map(([x, z]) => ({ x, z, r: 0.46 })));

  // Accent boulders framing house lawn & parking entrance
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.48, 1));
  ([
    [41.2, 0.14, -58.8, 1.3, 0.62, 1.0],
    [51.8, 0.18, -59.2, 1.45, 0.72, 1.1],
    [61.6, 0.16, -59.2, 1.15, 0.58, 0.9],
    [39.8, 0.15, -40.2, 1.15, 0.55, 0.88],
  ] as const).forEach(([rx, ry, rz, sx, sy, sz], i) => {
    const r = addM(root, rockGeo, m.riverStone, rx, ry, rz, 0.2 * i, i * 1.1, 0.1);
    r.scale.set(sx, sy, sz);
  });

  // Warm outdoor bollard garden lamps lining house yard & parking corners
  ([
    [44.8, -57.2],
    [51.0, -57.6],
    [55.0, -56.4],
    [59.8, -56.4],
    [39.4, -53.8],
    [39.4, -40.6],
    [66.4, -53.8],
    [66.4, -40.6],
  ] as const).forEach(([lx, lz]) => {
    addM(root, trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.62, 10)), mm.blackTrim, lx, 0.31, lz);
    addM(root, trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.12, 10)), mm.sconceGlowMat, lx, 0.64, lz);
    addM(root, trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 10)), mm.blackTrim, lx, 0.71, lz);
  });

  // =========================================================================
  // 2. RUMAH BAYU — MODERN 2-STORY CHARCOAL & CEDAR TREEHOUSE
  //    Center: (45.0, 0, -47.2), faces SOUTH (+Z) toward Kebun Melon
  // =========================================================================
  const bayu = new THREE.Group();
  bayu.name = 'RumahBayu';
  bayu.position.set(BAYU_ORIGIN.x, 0, BAYU_ORIGIN.z);
  root.add(bayu);

  const dY = BAYU_ORIGIN.deckY;
  const l2Y = BAYU_ORIGIN.l2Y;
  const wallH1 = l2Y - dY; // 2.6 m ceiling height L1

  // Elevated cedar deck foundation & structural stilt posts (images (10) & (9))
  addM(bayu, trackGeo(new THREE.BoxGeometry(8.9, 0.18, 8.1)), mm.cedarDeck, 0, dY - 0.09, 0.8, 0, 0, 0, true, true);
  // Subtle dark perimeter fascia beam
  addM(bayu, trackGeo(new THREE.BoxGeometry(8.96, 0.12, 0.08)), mm.cedarDark, 0, dY - 0.12, 4.86);
  addM(bayu, trackGeo(new THREE.BoxGeometry(0.08, 0.12, 8.16)), mm.cedarDark, -4.46, dY - 0.12, 0.8);
  addM(bayu, trackGeo(new THREE.BoxGeometry(0.08, 0.12, 8.16)), mm.cedarDark, 4.46, dY - 0.12, 0.8);
  ([-4.2, -1.4, 1.4, 4.2] as const).forEach((px) => {
    ([-3.0, 0.8, 4.6] as const).forEach((pz) => {
      addM(bayu, trackGeo(new THREE.BoxGeometry(0.18, dY, 0.18)), mm.cedarDark, px, dY * 0.5 - 0.08, pz);
    });
  });

  // L1 Front Steps descending from porch deck (z=4.85) to yard (z=6.15)
  const stepCount1 = 4;
  for (let i = 0; i < stepCount1; i++) {
    const sy = dY - (i + 0.5) * (dY / stepCount1);
    const sz = 4.98 + i * 0.3;
    addM(bayu, trackGeo(new THREE.BoxGeometry(2.2, 0.08, 0.32)), mm.cedarDeck, 2.5, sy, sz);
  }
  // Stair stringers
  ([-1.05, 1.05] as const).forEach((ox) => {
    const stCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.5 + ox, dY - 0.1, 4.82),
      new THREE.Vector3(2.5 + ox, 0.02, 6.08),
    ]);
    addM(bayu, trackGeo(new THREE.TubeGeometry(stCurve, 4, 0.05, 8, false)), mm.cedarDark);
  });

  // White-stone & fern border bed wrapping front-left deck edge (images (10) signature!)
  addLandscapedPlanterBed(bayu, mm, m, trackGeo, -1.5, 5.35, 5.2, 0.96, leafGeo);

  // L1 Glass balustrade across front porch (leaving step opening at x=1.4..3.6) + vertical cedar privacy screen!
  addGlassRailingSpan(bayu, mm, trackGeo, -4.35, 4.78, 1.35, 4.78, dY, 0.92);
  addGlassRailingSpan(bayu, mm, trackGeo, 3.65, 4.78, 4.38, 4.78, dY, 0.92);
  addGlassRailingSpan(bayu, mm, trackGeo, 4.38, 2.4, 4.38, 4.78, dY, 0.92);
  // Signature vertical cedar slat privacy screen/pergola flanking front-right porch (images (10)!)
  for (let i = 0; i < 10; i++) {
    addM(bayu, trackGeo(new THREE.BoxGeometry(0.055, wallH1, 0.12)), mm.cedarPlank, 3.8 + i * 0.05, dY + wallH1 * 0.5, 2.5 + i * 0.22);
  }
  addM(bayu, trackGeo(new THREE.BoxGeometry(0.95, 0.1, 2.45)), mm.blackTrim, 4.02, dY + wallH1 + 0.02, 3.6);
  // Deck lounge chairs on L1 veranda
  const deckChair1 = buildRoundDeckChair(mm, trackGeo);
  deckChair1.position.set(-2.9, dY, 3.6);
  deckChair1.rotation.y = 0.4;
  bayu.add(deckChair1);
  addPottedPlant(bayu, m, mm, trackGeo, leafGeo, -0.4, dY, 4.25, 1.0);
  addPottedPlant(bayu, m, mm, trackGeo, leafGeo, 1.05, dY, 4.25, 0.85);

  // --- Lantai 1 Exterior Walls (lower cedar wainscot + upper charcoal board-and-batten!) ---
  const addSplitWall = (w: number, h: number, x: number, z: number, ry = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, dY, z);
    wg.rotation.y = ry;
    const lowerH = 0.88;
    const upperH = h - lowerH;
    addM(wg, trackGeo(new THREE.BoxGeometry(w, lowerH, 0.18)), mm.cedarPlank, 0, lowerH * 0.5, 0);
    addM(wg, trackGeo(new THREE.BoxGeometry(w, upperH, 0.18)), mm.charcoalSiding, 0, lowerH + upperH * 0.5, 0);
    // Crisp dark horizontal transition trim
    addM(wg, trackGeo(new THREE.BoxGeometry(w + 0.03, 0.045, 0.22)), mm.blackTrim, 0, lowerH, 0);
    bayu.add(wg);
  };
  addSplitWall(8.4, wallH1, 0, -3.0, 0); // North back wall
  addSplitWall(5.4, wallH1, -4.2, -0.3, Math.PI / 2); // West wall
  addSplitWall(5.4, wallH1, 4.2, -0.3, Math.PI / 2); // East wall
  // South front wall with wide sliding glass door opening (x: -2.4 .. +0.2) + large kitchen window
  addSplitWall(1.8, wallH1, -3.3, 2.4, 0);
  addSplitWall(4.0, wallH1, 2.2, 2.4, 0);
  // Wide black-framed glass sliding door spanning opening (-2.4 .. +0.2)
  addFramedWindow(bayu, mm, trackGeo, 2.6, 2.15, -1.1, dY + 1.1, 2.4, 0, true, false);
  // Transom header above front door
  addM(bayu, trackGeo(new THREE.BoxGeometry(2.68, 0.42, 0.18)), mm.charcoalSiding, -1.1, dY + 2.38, 2.4);
  // Large kitchen front window & living west window
  addFramedWindow(bayu, mm, trackGeo, 1.9, 1.25, 2.15, dY + 1.48, 2.49, 0, true, true);
  addFramedWindow(bayu, mm, trackGeo, 2.0, 1.32, -4.29, dY + 1.48, 1.0, Math.PI / 2, true, true);
  // Back windows (WC frosted-feel + Zezen bedroom)
  addFramedWindow(bayu, mm, trackGeo, 1.6, 1.15, -1.8, dY + 1.5, -3.09, 0, true, true);
  addFramedWindow(bayu, mm, trackGeo, 0.85, 0.55, 2.5, dY + 1.95, -3.09, 0, false, true);

  // Exterior up/down sconces (hqdefault & download (2))
  ([-3.9, 0.4, 3.6] as const).forEach((sx) => {
    const sc = buildWallSconce(mm, trackGeo);
    sc.position.set(sx, dY + 1.68, 2.54);
    bayu.add(sc);
  });

  // L1 Interior floor accents (bathroom tile patch in WC north-east corner)
  addM(bayu, trackGeo(new THREE.PlaneGeometry(3.1, 2.5)), mm.tileFloor, 2.55, dY + 0.015, -1.7, -Math.PI / 2, 0, 0, false, true);
  // L1 Interior partition walls (leaving wide walkable doorways into Zezen room & WC!)
  addM(bayu, trackGeo(new THREE.BoxGeometry(4.35, wallH1 - 0.1, 0.12)), mm.plasterWarm, -1.92, dY + wallH1 * 0.5, -0.35); // behind living TV (wide gap x:0.25..1.15)
  addM(bayu, trackGeo(new THREE.BoxGeometry(2.0, wallH1 - 0.1, 0.12)), mm.plasterWarm, 3.1, dY + wallH1 * 0.5, -0.35); // WC front wall (door gap x:1.1..2.1)
  addM(bayu, trackGeo(new THREE.BoxGeometry(0.12, wallH1 - 0.1, 2.55)), mm.plasterWarm, 1.0, dY + wallH1 * 0.5, -1.65); // Zezen | WC divider

  // --- Lantai 1 Rooms & Mandatory Furniture ---
  // 1) Ruang Tamu (front-west)
  addM(bayu, trackGeo(new THREE.PlaneGeometry(2.3, 1.6)), mm.rugMat, -2.05, dY + 0.02, 1.1, -Math.PI / 2, 0, 0, false, true);
  const bayuSofa = buildModernSofa(mm, trackGeo, 1.72);
  bayuSofa.position.set(-2.35, dY, 1.62);
  bayuSofa.rotation.y = Math.PI;
  bayu.add(bayuSofa);
  addM(bayu, createBevelShape(new THREE.Shape().moveTo(-0.48, -0.26).lineTo(0.48, -0.26).lineTo(0.48, 0.26).lineTo(-0.48, 0.26), 0.06, 0.015, trackGeo), mm.cedarDark, -2.35, dY + 0.34, 0.86, Math.PI / 2, 0, 0);
  const bayuTv = buildTvConsole(mm, trackGeo, 1.48);
  bayuTv.position.set(-2.35, dY, -0.02);
  bayu.add(bayuTv);
  // Hero family portrait: BAYU · ZEZEN · RISMA hanging above TV in Rumah Bayu!
  const bayuPortraitTex = createBayuFamilyPortraitTexture(trackTex);
  const bayuPortraitMat = trackMat(new THREE.MeshStandardMaterial({ map: bayuPortraitTex, roughness: 0.56 }));
  addM(bayu, trackGeo(new THREE.BoxGeometry(1.16, 0.82, 0.05)), mm.cedarDark, -2.35, dY + 1.68, -0.24);
  addM(bayu, trackGeo(new THREE.PlaneGeometry(1.06, 0.72)), bayuPortraitMat, -2.35, dY + 1.68, -0.212);
  // Rumah Bayu front nameplate
  const bayuSign = buildHouseNameplate(
    'RUMAH BAYU',
    'BAYU · ZEZEN · RISMA',
    mm,
    trackGeo,
    trackMat,
    trackTex,
    { width: 2.05, height: 0.5, freestanding: true, postHeight: 1.12, darkBg: true },
  );
  bayuSign.position.set(-3.1, 0, 5.85);
  bayu.add(bayuSign);
  addWarmLight(bayu, 0xffdca2, 4.0, 10, -2.1, dY + 2.25, 1.2);

  // 2) Dapur & Makan (front-east)
  const bayuKitchen = buildModernKitchenette(mm, trackGeo, 2.0);
  bayuKitchen.position.set(2.9, dY, 0.2);
  bayu.add(bayuKitchen);
  const bayuFridge = buildKulkas(mm, trackGeo, 0.96);
  bayuFridge.position.set(3.55, dY, 1.68);
  bayuFridge.rotation.y = -Math.PI / 2;
  bayu.add(bayuFridge);
  // Compact dining table + 2 chairs
  const dtX = 1.6;
  const dtZ = 1.35;
  addM(bayu, trackGeo(new THREE.BoxGeometry(1.05, 0.055, 0.68)), mm.cedarPlank, dtX, dY + 0.72, dtZ);
  ([[-0.44, -0.26], [0.44, -0.26], [-0.44, 0.26], [0.44, 0.26]] as const).forEach(([lx, lz]) => {
    addM(bayu, trackGeo(new THREE.CylinderGeometry(0.024, 0.018, 0.7, 8)), mm.blackTrim, dtX + lx, dY + 0.35, dtZ + lz);
  });
  ([-0.42, 0.42] as const).forEach((cz) => {
    addM(bayu, trackGeo(new THREE.BoxGeometry(0.38, 0.045, 0.38)), mm.cedarDark, dtX, dY + 0.43, dtZ + cz);
  });
  addWarmLight(bayu, 0xffd592, 3.6, 9, 2.1, dY + 2.25, 1.15);

  // 3) WC + Mesin Cuci (back-east)
  const bayuWc = buildModernWcFixtures(mm, trackGeo);
  bayuWc.toilet.position.set(3.5, dY, -2.25);
  bayuWc.toilet.rotation.y = -Math.PI / 2;
  bayu.add(bayuWc.toilet);
  bayuWc.vanity.position.set(2.55, dY, -2.55);
  bayu.add(bayuWc.vanity);
  const bayuWasher = buildMesinCuci(mm, trackGeo, 0.96);
  bayuWasher.position.set(1.5, dY, -2.55);
  bayu.add(bayuWasher);
  addWarmLight(bayu, 0xeef5ff, 2.4, 6.5, 2.55, dY + 2.2, -1.7);

  // 4) Kamar Zezen (back-west)
  const zezenBed = buildModernBed(mm, trackGeo, 1.24, 1.9, mm.blanketMustard);
  zezenBed.position.set(-3.1, dY, -1.85);
  bayu.add(zezenBed);
  addM(bayu, trackGeo(new THREE.BoxGeometry(0.92, 0.05, 0.52)), mm.cedarPlank, -0.85, dY + 0.7, -2.55);
  ([-0.4, 0.4] as const).forEach((lx) => {
    addM(bayu, trackGeo(new THREE.BoxGeometry(0.036, 0.7, 0.42)), mm.blackTrim, -0.85 + lx, dY + 0.35, -2.55);
  });
  addM(bayu, trackGeo(new THREE.BoxGeometry(0.4, 0.045, 0.4)), mm.fridgeCharcoal, -0.85, dY + 0.42, -2.02);
  addWarmLight(bayu, 0xffd79e, 2.8, 7.5, -1.8, dY + 2.15, -1.75);

  // --- West Exterior Staircase to Lantai 2 (walkable!) ---
  const stRun = 5.2;
  const stSteps = 13;
  for (let i = 0; i < stSteps; i++) {
    const t = i / (stSteps - 1);
    const sz = 3.6 - t * stRun;
    const sy = dY + t * (l2Y - dY);
    addM(bayu, trackGeo(new THREE.BoxGeometry(0.98, 0.07, 0.34)), mm.cedarDeck, -4.95, sy, sz);
  }
  ([-5.42, -4.48] as const).forEach((sx) => {
    const beam = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, dY - 0.06, 3.72),
      new THREE.Vector3(sx, l2Y - 0.06, -1.6),
    ]);
    addM(bayu, trackGeo(new THREE.TubeGeometry(beam, 8, 0.055, 8, false)), mm.blackTrim);
  });
  // West stair outer handrail
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.42, dY + 0.9, 3.72),
    new THREE.Vector3(-5.42, l2Y + 0.9, -1.6),
  ]);
  addM(bayu, trackGeo(new THREE.TubeGeometry(railCurve, 8, 0.036, 8, false)), mm.cedarPlank);
  for (let p = 0; p < 5; p++) {
    const t = p / 4;
    addM(bayu, trackGeo(new THREE.BoxGeometry(0.045, 0.92, 0.045)), mm.blackTrim, -5.42, dY + t * (l2Y - dY) + 0.45, 3.7 - t * stRun);
  }
  // Small L2 stair landing deck at west-north edge
  addM(bayu, trackGeo(new THREE.BoxGeometry(1.15, 0.16, 1.48)), mm.cedarDeck, -4.95, l2Y - 0.08, -2.2, 0, 0, 0, true, true);

  // --- Lantai 2: Kamar Risma + Wrap-Around Treehouse Balcony (y = 3.22) ---
  const bayuL2Group = new THREE.Group();
  bayuL2Group.name = 'Lantai2RumahBayu';
  bayu.add(bayuL2Group);
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(10.35, 0.18, 6.75)), mm.cedarDeck, 0.72, l2Y - 0.09, 0.45, 0, 0, 0, true, true);
  // Dark steel edge fascia framing L2 cantilevered balcony
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(10.42, 0.12, 0.09)), mm.blackTrim, 0.72, l2Y - 0.11, 3.84);
  // Support columns under east cantilevered balcony reaching down toward the lawn
  ([5.55, 4.4] as const).forEach((cx) => {
    addM(bayu, trackGeo(new THREE.BoxGeometry(0.16, l2Y, 0.16)), mm.cedarDark, cx, l2Y * 0.5 - 0.05, 3.55);
  });
  // L2 Glass Balustrade with cedar handrail wrapping front, east, & west balcony!
  addGlassRailingSpan(bayuL2Group, mm, trackGeo, -4.42, 3.76, 5.82, 3.76, l2Y, 0.96);
  addGlassRailingSpan(bayuL2Group, mm, trackGeo, 5.82, -2.85, 5.82, 3.76, l2Y, 0.96);
  addGlassRailingSpan(bayuL2Group, mm, trackGeo, -4.42, -1.35, -4.42, 3.76, l2Y, 0.96);
  addGlassRailingSpan(bayuL2Group, mm, trackGeo, 3.2, -2.85, 5.82, -2.85, l2Y, 0.96);

  // Balcony lounge chair, small table & plants beside giant tree!
  const bChair = buildRoundDeckChair(mm, trackGeo);
  bChair.position.set(4.15, l2Y, 2.35);
  bChair.rotation.y = -0.65;
  bayuL2Group.add(bChair);
  addM(bayuL2Group, trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.44, 12)), mm.cedarDark, 4.95, l2Y + 0.22, 1.55);
  addPottedPlant(bayuL2Group, m, mm, trackGeo, leafGeo, -3.55, l2Y, 3.1, 0.95);
  addPottedPlant(bayuL2Group, m, mm, trackGeo, leafGeo, 1.9, l2Y, 3.2, 0.85);
  // Subtle wooden collar framing giant tree trunk edge on east balcony
  addM(bayuL2Group, trackGeo(new THREE.TorusGeometry(0.76, 0.055, 8, 20)), mm.cedarDark, GIANT_TREE_POS.x - BAYU_ORIGIN.x, l2Y + 0.04, GIANT_TREE_POS.z - BAYU_ORIGIN.z, Math.PI / 2, 0, 0);

  // L2 Enclosed Kamar Risma Walls (vertical charcoal siding + warm cedar front accent!)
  const wallH2 = 2.45;
  const rW = 6.4;
  const rD = 4.2;
  const rZ = -0.5;
  // Back north wall
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(rW, wallH2, 0.18)), mm.charcoalSiding, 0, l2Y + wallH2 * 0.5, rZ - rD * 0.5);
  // West & east side walls (leaving clerestory top lift sloped front->back!)
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(0.18, wallH2 + 0.35, rD)), mm.charcoalSiding, -rW * 0.5, l2Y + (wallH2 + 0.35) * 0.5, rZ);
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(0.18, wallH2 + 0.35, rD)), mm.charcoalSiding, rW * 0.5, l2Y + (wallH2 + 0.35) * 0.5, rZ);
  // Front cedar facade flanks + wide glass sliding door opening onto balcony
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(1.75, wallH2, 0.18)), mm.cedarPlank, -2.35, l2Y + wallH2 * 0.5, rZ + rD * 0.5);
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(1.75, wallH2, 0.18)), mm.cedarPlank, 2.35, l2Y + wallH2 * 0.5, rZ + rD * 0.5);
  addFramedWindow(bayuL2Group, mm, trackGeo, 2.95, 2.15, 0, l2Y + 1.1, rZ + rD * 0.5, 0, true, false);
  // Signature clerestory transom window band right under high front shed eaves (images (10)!)
  addFramedWindow(bayuL2Group, mm, trackGeo, 5.9, 0.48, 0, l2Y + wallH2 + 0.25, rZ + rD * 0.5, 0, true, true);
  // East panoramic tree-view window
  addFramedWindow(bayuL2Group, mm, trackGeo, 2.0, 1.35, rW * 0.5 + 0.09, l2Y + 1.32, rZ + 0.2, Math.PI / 2, true, true);
  // Front sconces on Kamar Risma
  ([-2.1, 2.1] as const).forEach((sx) => {
    const sc = buildWallSconce(mm, trackGeo);
    sc.position.set(sx, l2Y + 1.62, rZ + rD * 0.5 + 0.14);
    bayuL2Group.add(sc);
  });

  // Kamar Risma Furniture (queen bed, wardrobe, vanity + mirror, soft rug, warm lamp)
  addM(bayuL2Group, trackGeo(new THREE.PlaneGeometry(2.6, 1.9)), mm.rugMat, 0, l2Y + 0.018, -0.55, -Math.PI / 2, 0, 0, false, true);
  const rismaBed = buildModernBed(mm, trackGeo, 1.64, 2.02, mm.blanketTerracotta);
  rismaBed.position.set(0, l2Y, -1.25);
  bayuL2Group.add(rismaBed);
  // Wardrobe west wall
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(0.54, 1.95, 1.32)), mm.cedarDark, -2.72, l2Y + 0.98, -0.85);
  // Vanity desk & round mirror east wall
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(0.46, 0.05, 0.98)), mm.cedarPlank, 2.7, l2Y + 0.72, -1.35);
  addM(bayuL2Group, trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.028, 18)), mm.blackTrim, 2.9, l2Y + 1.32, -1.35, 0, Math.PI / 2, Math.PI / 2);
  addM(bayuL2Group, trackGeo(new THREE.CircleGeometry(0.25, 18)), mm.mirror, 2.88, l2Y + 1.32, -1.35, 0, -Math.PI / 2, 0);
  // Bedside lamp & warm room glow
  addM(bayuL2Group, trackGeo(new THREE.BoxGeometry(0.42, 0.48, 0.38)), mm.cedarPlank, -1.25, l2Y + 0.24, -1.98);
  addM(bayuL2Group, trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.2, 12)), mm.lampGlowMat, -1.25, l2Y + 0.58, -1.98);
  addWarmLight(bayuL2Group, 0xffd79e, 4.4, 11, 0, l2Y + 2.1, -0.2);

  // Removable Sloped Standing-Seam Shed Roof over Kamar Risma + Balcony (images (10) signature!)
  const bayuRoofGroup = new THREE.Group();
  bayuRoofGroup.name = 'AtapRumahBayu';
  bayuL2Group.add(bayuRoofGroup);
  const roofSlab = addM(bayuRoofGroup, trackGeo(new THREE.BoxGeometry(7.6, 0.18, 6.2)), mm.charcoalRoof, 0, l2Y + wallH2 + 0.46, rZ + 0.45, -0.14, 0, 0, true, true);
  roofSlab.receiveShadow = true;
  // Crisp thick matte-black fascia edge
  addM(bayuRoofGroup, trackGeo(new THREE.BoxGeometry(7.68, 0.24, 0.12)), mm.blackTrim, 0, l2Y + wallH2 + 0.88, rZ + 3.5);
  addM(bayuRoofGroup, trackGeo(new THREE.BoxGeometry(7.68, 0.2, 0.12)), mm.blackTrim, 0, l2Y + wallH2 + 0.04, rZ - 2.62);

  // Rumah Bayu Yard: Tempat Jemur Baju (south-west lawn!)
  const bayuJemuran = buildJemuranBaju(mm, trackGeo, 0.12);
  bayuJemuran.position.set(42.6, 0, -57.2);
  root.add(bayuJemuran);

  // =========================================================================
  // 3. GIANT INTEGRATED TROPICAL TREE
  // =========================================================================
  const giantTree = buildGiantTree(m, trackGeo);
  root.add(giantTree.group);
  registerCircleColliders([{ x: GIANT_TREE_POS.x, z: GIANT_TREE_POS.z, r: 0.3 * GIANT_TREE_SCALE }]);
  registerClimbableTargets([
    {
      id: 'tree_rumah_bayu',
      kind: 'tree',
      label: 'Pohon Besar Rumah Bayu',
      x: GIANT_TREE_POS.x,
      z: GIANT_TREE_POS.z,
      topY: -0.02 + 4.55 * GIANT_TREE_SCALE,
      radius: 2.1 * GIANT_TREE_SCALE,
      landX: GIANT_TREE_POS.x,
      landZ: GIANT_TREE_POS.z,
      landY: -0.02 + 4.55 * GIANT_TREE_SCALE,
    },
  ]);

  // =========================================================================
  // 4. STUDIO ERBEA — MODERN CREATIVE TINY HOUSE (Fusion of all 5 refs!)
  //    Center: (55.8, 0, -44.2), faces SOUTH (+Z) toward Kebun & courtyard
  // =========================================================================
  const studio = new THREE.Group();
  studio.name = 'StudioERBEA';
  studio.position.set(STUDIO_ORIGIN.x, 0, STUDIO_ORIGIN.z);
  root.add(studio);

  const sdY = STUDIO_ORIGIN.deckY;
  const sWallH = 2.68;

  // Low wide cedar deck + broad front steps (download (2)!)
  addM(studio, trackGeo(new THREE.BoxGeometry(7.1, 0.16, 7.2)), mm.cedarDeck, 0, sdY - 0.08, 0.65, 0, 0, 0, true, true);
  addM(studio, trackGeo(new THREE.BoxGeometry(7.16, 0.1, 0.08)), mm.cedarDark, 0, sdY - 0.1, 4.26);
  for (let i = 0; i < 3; i++) {
    addM(studio, trackGeo(new THREE.BoxGeometry(4.2, 0.1, 0.34)), mm.cedarDeck, 0, sdY - (i + 0.5) * (sdY / 3), 4.42 + i * 0.32);
  }
  // White-stone & fern beds framing the wide steps (download (2) + images (10))
  addLandscapedPlanterBed(studio, mm, m, trackGeo, -2.8, 4.55, 1.5, 0.85, leafGeo);
  addLandscapedPlanterBed(studio, mm, m, trackGeo, 2.8, 4.55, 1.5, 0.85, leafGeo);

  // Veranda slim cedar pergola posts & standing-seam awning (il_1080xN!)
  ([-3.25, 0.0, 3.25] as const).forEach((px) => {
    addM(studio, trackGeo(new THREE.BoxGeometry(0.14, sWallH - 0.25, 0.14)), mm.cedarPlank, px, sdY + (sWallH - 0.25) * 0.5, 3.95);
  });
  addM(studio, trackGeo(new THREE.BoxGeometry(7.15, 0.12, 1.65)), mm.charcoalRoof, 0, sdY + sWallH - 0.18, 3.45, 0.12, 0, 0);

  // Exterior walls: matte-black vertical siding sides/back + WARM CEDAR front feature wall (il_1080xN!)
  addM(studio, trackGeo(new THREE.BoxGeometry(6.6, sWallH, 0.18)), mm.charcoalSiding, 0, sdY + sWallH * 0.5, -2.7);
  addM(studio, trackGeo(new THREE.BoxGeometry(0.18, sWallH, 5.4)), mm.charcoalSiding, -3.3, sdY + sWallH * 0.5, 0);
  addM(studio, trackGeo(new THREE.BoxGeometry(0.18, sWallH, 5.4)), mm.charcoalSiding, 3.3, sdY + sWallH * 0.5, 0);
  // Warm cedar front wall with big glass sliding door (center) & large PC studio window (left)
  addM(studio, trackGeo(new THREE.BoxGeometry(2.15, sWallH, 0.18)), mm.cedarPlank, -2.22, sdY + sWallH * 0.5, 2.7);
  addM(studio, trackGeo(new THREE.BoxGeometry(2.15, sWallH, 0.18)), mm.cedarPlank, 2.22, sdY + sWallH * 0.5, 2.7);
  addFramedWindow(studio, mm, trackGeo, 2.32, 2.22, 0, sdY + 1.12, 2.7, 0, true, false);
  addM(studio, trackGeo(new THREE.BoxGeometry(2.4, 0.44, 0.18)), mm.cedarPlank, 0, sdY + 2.46, 2.7);
  addFramedWindow(studio, mm, trackGeo, 1.5, 1.25, -2.22, sdY + 1.48, 2.79, 0, true, true);
  addFramedWindow(studio, mm, trackGeo, 1.5, 1.25, 2.22, sdY + 1.48, 2.79, 0, true, true);
  // Side windows looking toward the giant tree
  addFramedWindow(studio, mm, trackGeo, 1.6, 1.15, -3.39, sdY + 1.45, 0.8, Math.PI / 2, true, true);
  // Exterior up/down matte-black sconces (download (2) + hqdefault!)
  ([-1.25, 1.25, 3.1] as const).forEach((sx) => {
    const sc = buildWallSconce(mm, trackGeo);
    sc.position.set(sx, sdY + 1.72, 2.84);
    studio.add(sc);
  });

  // Interior subtle WC tile floor & wooden slat divider separating bed nook (Japandi feel!)
  addM(studio, trackGeo(new THREE.PlaneGeometry(1.9, 2.15)), mm.tileFloor, 2.25, sdY + 0.015, -1.55, -Math.PI / 2, 0, 0, false, true);
  // Vertical wooden slat privacy divider separating Kasur from Desk
  for (let i = 0; i < 6; i++) {
    addM(studio, trackGeo(new THREE.BoxGeometry(0.055, sWallH - 0.15, 0.12)), mm.cedarDark, -1.18, sdY + (sWallH - 0.15) * 0.5, -0.55 - i * 0.24);
  }
  // WC partition wall (leaving open entrance facing south)
  addM(studio, trackGeo(new THREE.BoxGeometry(0.12, sWallH - 0.1, 2.15)), mm.plasterWarm, 1.32, sdY + (sWallH - 0.1) * 0.5, -1.55);
  addM(studio, trackGeo(new THREE.BoxGeometry(1.05, sWallH - 0.1, 0.12)), mm.plasterWarm, 2.75, sdY + (sWallH - 0.1) * 0.5, -0.45);

  // --- Studio ERBEA Interior Items (ALL required items included!) ---
  // 1) Meja kerja & PC komputer (front-west by window)
  const pcDesk = buildPcSetupAndDesk(mm, trackGeo);
  pcDesk.position.set(-2.15, sdY, 1.25);
  pcDesk.rotation.y = Math.PI / 2;
  studio.add(pcDesk);
  // 2) Tripod kamera + kamera & softbox (center-west aimed toward sofa backdrop!)
  const camRig = buildCameraTripodAndSoftbox(mm, trackGeo);
  camRig.position.set(0.35, sdY, 1.15);
  camRig.rotation.y = Math.PI * 0.52;
  studio.add(camRig);
  // 3) Sofa (front-east facing camera/TV!)
  addM(studio, trackGeo(new THREE.PlaneGeometry(1.85, 1.35)), mm.rugMat, 2.15, sdY + 0.018, 1.25, -Math.PI / 2, 0, 0, false, true);
  const studioSofa = buildModernSofa(mm, trackGeo, 1.56);
  studioSofa.position.set(2.38, sdY, 1.22);
  studioSofa.rotation.y = -Math.PI / 2;
  studio.add(studioSofa);
  // 4) TV console (facing sofa cleanly near front-center right)
  const studioTv = buildTvConsole(mm, trackGeo, 1.22);
  studioTv.position.set(1.22, sdY, 2.38);
  studioTv.rotation.y = Math.PI;
  studio.add(studioTv);
  // 5) Kasur (back-west cozy nook)
  const studioBed = buildModernBed(mm, trackGeo, 1.36, 1.92, mm.blanketSage);
  studioBed.position.set(-2.25, sdY, -1.55);
  studio.add(studioBed);
  // 6) Dapur mungil + Kulkas (back-center)
  const studioKitchen = buildModernKitchenette(mm, trackGeo, 1.5);
  studioKitchen.position.set(0.05, sdY, -2.25);
  studio.add(studioKitchen);
  const studioFridge = buildKulkas(mm, trackGeo, 0.88);
  studioFridge.position.set(-0.92, sdY, -2.25);
  studio.add(studioFridge);
  // 7) WC (kloset, wastafel, mirror) + Mesin Cuci (back-east)
  const studioWc = buildModernWcFixtures(mm, trackGeo);
  studioWc.toilet.position.set(2.85, sdY, -2.05);
  studioWc.toilet.rotation.y = -Math.PI / 2;
  studio.add(studioWc.toilet);
  studioWc.vanity.position.set(1.98, sdY, -2.35);
  studio.add(studioWc.vanity);
  const studioWasher = buildMesinCuci(mm, trackGeo, 0.92);
  studioWasher.position.set(2.82, sdY, -1.0);
  studioWasher.rotation.y = -Math.PI / 2;
  studio.add(studioWasher);

  // Studio ERBEA warm creator interior light
  addWarmLight(studio, 0xffdfb0, 4.5, 11, 0, sdY + 2.2, 0.35);

  // Deck potted plant accent & hanging warm lantern
  addPottedPlant(studio, m, mm, trackGeo, leafGeo, -2.6, sdY, 3.6, 0.9);
  addPottedPlant(studio, m, mm, trackGeo, leafGeo, 2.6, sdY, 3.6, 0.9);

  // Removable Asymmetric Gable/Clerestory Roof (il_1080xN + images (10)!)
  const studioRoofGroup = new THREE.Group();
  studioRoofGroup.name = 'AtapStudioERBEA';
  studio.add(studioRoofGroup);
  addM(studioRoofGroup, trackGeo(new THREE.BoxGeometry(7.35, 0.16, 6.2)), mm.charcoalRoof, 0, sdY + sWallH + 0.32, 0, -0.1, 0, 0, true, true);
  // Crisp matte-black fascia rim
  addM(studioRoofGroup, trackGeo(new THREE.BoxGeometry(7.42, 0.22, 0.1)), mm.blackTrim, 0, sdY + sWallH + 0.62, 3.06);
  // Triangular/sloped clerestory glass strip under high front roof edge
  addFramedWindow(studioRoofGroup, mm, trackGeo, 5.2, 0.42, 0, sdY + sWallH + 0.22, 2.7, 0, true, true);

  // Studio ERBEA owner nameplate: Studio ERBEA · Milik Bayu
  const studioSign = buildHouseNameplate(
    'STUDIO ERBEA',
    'MILIK BAYU',
    mm,
    trackGeo,
    trackMat,
    trackTex,
    { width: 1.95, height: 0.48, freestanding: true, postHeight: 1.12, darkBg: true },
  );
  studioSign.position.set(2.9, 0, 5.15);
  studio.add(studioSign);

  // Studio ERBEA Yard: Tempat Jemur Baju
  const studioJemuran = buildJemuranBaju(mm, trackGeo, -0.18);
  studioJemuran.position.set(61.5, 0, -58.0);
  root.add(studioJemuran);

  // =========================================================================
  // 5. REGISTER STATIC WALL, FURNITURE & LAUNDRY RACK COLLIDERS
  // =========================================================================
  // Rumah Bayu exterior L1 walls (leaving front sliding door -2.4..0.2 open!)
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, -4.35, 4.35, -3.15, -2.85);
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, -4.35, -4.05, -3.15, 2.55);
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, 4.05, 4.35, -3.15, 2.55);
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, -4.35, -2.4, 2.25, 2.55);
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, 0.2, 4.35, 2.25, 2.55);
  // Rumah Bayu major furniture
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, -3.25, -1.45, 1.25, 2.02); // sofa
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, 1.9, 3.9, -0.12, 0.52); // kitchen
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, 3.18, 3.92, 1.28, 2.06); // fridge
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, 1.15, 1.85, -2.88, -2.22); // washer
  addLocalBox(BAYU_ORIGIN.x, BAYU_ORIGIN.z, -3.75, -2.45, -2.82, -0.88); // Zezen bed
  // Rumah Bayu jemuran
  colliders.push({ minX: 41.6, maxX: 43.6, minZ: -57.7, maxZ: -56.7 });

  // Studio ERBEA exterior walls (leaving front sliding door -1.16..1.16 open!)
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, -3.45, 3.45, -2.85, -2.55);
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, -3.45, -3.15, -2.85, 2.85);
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, 3.15, 3.45, -2.85, 2.85);
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, -3.45, -1.16, 2.55, 2.85);
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, 1.16, 3.45, 2.55, 2.85);
  // Studio ERBEA major furniture
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, -2.55, -1.72, 0.42, 2.08); // PC desk
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, 1.98, 2.8, 0.44, 2.0); // sofa
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, -2.96, -1.52, -2.55, -0.58); // bed
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, -1.28, -0.56, -2.58, -1.9); // fridge
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, -0.7, 0.82, -2.58, -1.9); // kitchen
  addLocalBox(STUDIO_ORIGIN.x, STUDIO_ORIGIN.z, 2.48, 3.15, -1.35, -0.65); // washer
  // Studio ERBEA jemuran
  colliders.push({ minX: 60.5, maxX: 62.5, minZ: -58.5, maxZ: -57.5 });

  registerBoxColliders(colliders);

  return {
    group: root,
    bayuRoofGroup,
    studioRoofGroup,
    setRoofOpen(open: boolean) {
      bayuL2Group.visible = true;
      bayuRoofGroup.visible = !open;
      studioRoofGroup.visible = !open;
    },
    setBayuCutaway(mode: BayuCutawayMode) {
      if (mode === 'l1_open') {
        bayuL2Group.visible = false;
        bayuRoofGroup.visible = false;
      } else if (mode === 'l2_roof') {
        bayuL2Group.visible = true;
        bayuRoofGroup.visible = false;
      } else {
        bayuL2Group.visible = true;
        bayuRoofGroup.visible = true;
      }
    },
    setStudioRoofOpen(open: boolean) {
      studioRoofGroup.visible = !open;
    },
    setAtmosphere(wSiang: number, wSore: number, wMalam: number) {
      mm.setAtmosphere(wSiang, wSore, wMalam);
      const factor = wSiang * 0.25 + wSore * 0.85 + wMalam * 1.4;
      warmLights.forEach(({ light, base }) => {
        light.intensity = base * factor;
      });
    },
    animate(_dt: number, elapsed: number) {
      // Gentle breeze sway on giant tree crown
      giantTree.canopy.rotation.z = Math.sin(elapsed * 0.65) * 0.018;
      giantTree.canopy.rotation.x = Math.cos(elapsed * 0.52) * 0.014;
    },
  };
}
