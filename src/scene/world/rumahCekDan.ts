import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';
import { addM, createRiceBladeGeo } from './lokasiPart1';
import {
  buildDiningSet,
  buildHouseNameplate,
  buildJemuranBaju,
  buildKulkas,
  buildMesinCuci,
  buildModernBed,
  buildModernKitchenette,
  buildModernSofa,
  buildModernWcFixtures,
  buildPlayStationSetup,
  buildRoundDeckChair,
  buildSoundTower,
  buildTvConsole,
  buildWallSconce,
  createModernHomeMaterials,
  createOmYekFamilyPortraitTexture,
  type ModernHomeMaterials,
  type TrackGeo,
  type TrackMat,
  type TrackTex,
} from './commonAppliances';
import type { VillagePointLightPool } from './lightPool';
import {
  buildParkedBicycle,
  buildParkedFazzioPink,
  buildParkedNMax,
  buildParkedVario160,
} from './parkedScooters';
import {
  registerBoxColliders,
  registerSteppingStones,
  type Aabb,
} from './studioCollision';

/**
 * West edge of unripe green rice fields ("samping kiri desa / ujung sawah yg belum matang").
 * Faces SOUTH (+Z) toward the vehicle parking plaza and connecting village road.
 */
export const CEKDAN_ORIGIN = { x: -66.0, z: 7.5, deckY: 0.48, l2Y: 3.43 };

export type CekDanCutawayMode = 'none' | 'l2_roof' | 'l1_open';

export interface CekDanHouseResult {
  group: THREE.Group;
  roofGroup: THREE.Group;
  setRoofOpen: (open: boolean) => void;
  setCutaway: (mode: CekDanCutawayMode) => void;
  setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
}

/** Elevated floor sampler hook called by studioCollision.getStudioGroundY(x, z, curY) */
export function sampleCekDanHouseGroundY(x: number, z: number, curY: number): number | null {
  const lx = x - CEKDAN_ORIGIN.x;
  const lz = z - CEKDAN_ORIGIN.z;

  // 1. Lantai 2 Kamar Om Yek + Balcony + West Stair Landing (y = 3.43)
  if (
    curY >= CEKDAN_ORIGIN.l2Y - 1.1 &&
    ((lx >= -6.95 && lx <= 6.95 && lz >= -4.55 && lz <= 5.5) ||
      (lx >= -8.05 && lx <= -6.95 && lz >= -3.1 && lz <= -1.2))
  ) {
    return CEKDAN_ORIGIN.l2Y;
  }

  // 2. West Exterior Staircase ascending L1 stair apron (z=4.55, y=0.48) -> L2 landing (z=-1.55, y=3.43)
  if (lx >= -8.05 && lx <= -6.9 && lz >= -1.6 && lz <= 4.65) {
    const t = Math.max(0, Math.min(1, (4.55 - lz) / 6.1));
    const stairY = CEKDAN_ORIGIN.deckY + t * (CEKDAN_ORIGIN.l2Y - CEKDAN_ORIGIN.deckY);
    if (curY >= stairY - 1.25 || curY < 0.0 || t < 0.25) {
      return stairY;
    }
  }

  // 3. Raised L1 interior, front veranda & west stair foot apron (y = 0.48)
  if (
    (lx >= -6.95 && lx <= 6.95 && lz >= -4.6 && lz <= 6.15) ||
    (lx >= -8.05 && lx <= -6.85 && lz >= 4.2 && lz <= 6.15)
  ) {
    return CEKDAN_ORIGIN.deckY;
  }

  // 4. Wide front entry steps descending from deck (z=6.15) to front yard (z=7.4)
  if (lx >= -2.1 && lx <= 2.1 && lz > 6.15 && lz <= 7.45) {
    const t = Math.max(0, Math.min(1, 1 - (lz - 6.15) / 1.3));
    return t * CEKDAN_ORIGIN.deckY;
  }
  return null;
}

/** Returns true when a character stands inside Lantai 1 of Rumah Om Yek, Cek Dan, Dek Dun & Budi */
export function isInsideRumahCekDanL1(x: number, z: number): boolean {
  const lx = x - CEKDAN_ORIGIN.x;
  const lz = z - CEKDAN_ORIGIN.z;
  return lx >= -6.7 && lx <= 6.7 && lz >= -4.35 && lz <= 4.35;
}

/** Returns true when a character stands inside Lantai 2 (Kamar Om Yek) */
export function isInsideRumahCekDanL2(x: number, z: number): boolean {
  const lx = x - CEKDAN_ORIGIN.x;
  const lz = z - CEKDAN_ORIGIN.z;
  return lx >= -3.45 && lx <= 3.45 && lz >= -3.35 && lz <= 1.6;
}

export const isInsideRumahCekDan = isInsideRumahCekDanL1;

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
  withWarmGlow = true,
) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = ry;
  const ft = 0.065;
  addM(wg, trackGeo(new THREE.BoxGeometry(w, ft, 0.14)), mm.blackTrim, 0, h * 0.5 - ft * 0.5, 0);
  addM(wg, trackGeo(new THREE.BoxGeometry(w, ft, 0.14)), mm.blackTrim, 0, -h * 0.5 + ft * 0.5, 0);
  addM(wg, trackGeo(new THREE.BoxGeometry(ft, h, 0.14)), mm.blackTrim, -w * 0.5 + ft * 0.5, 0, 0);
  addM(wg, trackGeo(new THREE.BoxGeometry(ft, h, 0.14)), mm.blackTrim, w * 0.5 - ft * 0.5, 0, 0);
  addM(wg, trackGeo(new THREE.BoxGeometry(ft * 0.72, h, 0.1)), mm.blackTrim, 0, 0, 0);
  addM(
    wg,
    trackGeo(new THREE.PlaneGeometry(w - ft * 1.4, h - ft * 1.4)),
    withWarmGlow ? mm.windowGlowMat : mm.glassClear,
    0,
    0,
    0,
  );
  parent.add(wg);
}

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
  addM(rg, trackGeo(new THREE.PlaneGeometry(len - 0.08, height - 0.14)), mm.glassRailing, 0, height * 0.5 - 0.02, 0, 0, 0, 0, false, false);
  addM(rg, trackGeo(new THREE.BoxGeometry(len + 0.06, 0.055, 0.085)), mm.cedarPlank, 0, height, 0);
  const postCount = Math.max(2, Math.round(len / 1.5) + 1);
  for (let i = 0; i < postCount; i++) {
    const px = -len * 0.5 + (i / (postCount - 1)) * len;
    addM(rg, trackGeo(new THREE.BoxGeometry(0.048, height + 0.02, 0.048)), mm.blackTrim, px, height * 0.5, 0);
  }
  parent.add(rg);
}

/**
 * Builds Rumah Cek Dan, Dek Dun & Budi (modern charcoal + warm cedar bungalow)
 * complete with:
 *   - 3 bedrooms (Cek Dan, Dek Dun, Budi)
 *   - 1 living room (sofa, TV, twin sound towers, PlayStation + controllers)
 *   - Dining table + kitchenette + fridge
 *   - 1 WC (kloset, wastafel, mirror, washing machine)
 *   - Yard laundry rack (jemuran) & nameplate
 *   - Front parking plaza with parked bicycle, Yamaha NMax, Honda Vario 160cc & Yamaha Fazzio Pink
 */
export function buildRumahCekDan(
  m: LokasiMaterialSet,
  maxAniso: number,
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  trackTex: TrackTex,
  lightPool?: VillagePointLightPool,
): CekDanHouseResult {
  const mm = createModernHomeMaterials(maxAniso, trackMat, trackTex);
  const root = new THREE.Group();
  root.name = 'RumahCekDanKompleks';

  const warmLights: Array<{ light: { intensity: number }; base: number }> = [];
  const addWarmLight = (parent: THREE.Object3D, hex: number, base: number, dist: number, x: number, y: number, z: number) => {
    if (lightPool) {
      const vl = lightPool.register(parent, hex, base, dist, 1.45, x, y, z);
      warmLights.push({ light: vl, base });
      return;
    }
    const l = new THREE.PointLight(hex, base, dist, 1.45);
    l.position.set(x, y, z);
    parent.add(l);
    warmLights.push({ light: l, base });
  };

  // --- Gravel courtyard pad & front parking plaza ---
  const gravelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb5b1a7, roughness: 0.94, metalness: 0.02 }),
  );
  const padMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.92, metalness: 0.04 }),
  );
  addM(root, trackGeo(new THREE.PlaneGeometry(18.5, 13.8)), gravelMat, CEKDAN_ORIGIN.x, 0.008, CEKDAN_ORIGIN.z + 1.0, -Math.PI / 2, 0, 0, false, true);
  // Dedicated front parking pad right in front of the house (z: 14.8 .. 20.4)
  addM(root, trackGeo(new THREE.PlaneGeometry(12.8, 5.6)), padMat, CEKDAN_ORIGIN.x, 0.014, CEKDAN_ORIGIN.z + 10.1, -Math.PI / 2, 0, 0, false, true);
  // Subtle parking stall stripes
  const stripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe7dfd0, roughness: 0.85 }));
  ([-4.8, -1.6, 1.6, 4.8] as const).forEach((sx) => {
    addM(root, trackGeo(new THREE.BoxGeometry(0.08, 0.018, 3.6)), stripeMat, CEKDAN_ORIGIN.x + sx, 0.018, CEKDAN_ORIGIN.z + 10.1, 0, 0, 0, false, true);
  });

  // Round stepping stones linking parking pad -> front entry steps
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2beb5, roughness: 0.88 }));
  const stoneDishes: Array<{ x: number; z: number; r: number }> = [];
  for (let i = 0; i < 3; i++) {
    const sx = CEKDAN_ORIGIN.x;
    const sz = CEKDAN_ORIGIN.z + 7.9 + i * 0.92;
    addM(root, trackGeo(new THREE.CylinderGeometry(0.46, 0.5, 0.05, 14)), stoneMat, sx, 0.025, sz);
    stoneDishes.push({ x: sx, z: sz, r: 0.48 });
  }
  registerSteppingStones(stoneDishes);

  // --- House Group ---
  const house = new THREE.Group();
  house.name = 'RumahCekDanDekDunBudi';
  house.position.set(CEKDAN_ORIGIN.x, 0, CEKDAN_ORIGIN.z);
  root.add(house);

  const dY = CEKDAN_ORIGIN.deckY;
  const wallH = 2.95;

  // Raised cedar deck & stone plinth
  addM(house, trackGeo(new THREE.BoxGeometry(13.9, 0.16, 10.7)), mm.cedarDeck, 0, dY - 0.08, 0.78, 0, 0, 0, true, true);
  addM(house, trackGeo(new THREE.BoxGeometry(13.7, dY - 0.12, 10.4)), mm.concreteStone, 0, (dY - 0.12) * 0.5, 0.78, 0, 0, 0, true, true);
  addM(house, trackGeo(new THREE.BoxGeometry(13.96, 0.1, 0.09)), mm.blackTrim, 0, dY - 0.1, 6.14);

  // Wide front entry steps
  for (let i = 0; i < 3; i++) {
    addM(house, trackGeo(new THREE.BoxGeometry(4.2, 0.12, 0.38)), mm.cedarDeck, 0, dY - (i + 0.5) * (dY / 3), 6.32 + i * 0.38);
  }
  // Porch pergola posts & awning
  ([-6.3, -2.5, 2.5, 6.3] as const).forEach((px) => {
    addM(house, trackGeo(new THREE.BoxGeometry(0.15, wallH - 0.12, 0.15)), mm.cedarPlank, px, dY + (wallH - 0.12) * 0.5, 5.82);
  });
  addM(house, trackGeo(new THREE.BoxGeometry(14.1, 0.14, 1.95)), mm.charcoalRoof, 0, dY + wallH - 0.05, 5.2, 0.1, 0, 0, true, true);

  // Outdoor cozy chair on front veranda
  const porchChair = buildRoundDeckChair(mm, trackGeo);
  porchChair.position.set(-4.6, dY, 5.2);
  porchChair.rotation.y = 0.4;
  house.add(porchChair);

  // Exterior walls (wide front sliding doorway at x: -1.4..1.4 open!)
  addM(house, trackGeo(new THREE.BoxGeometry(13.6, wallH, 0.18)), mm.charcoalSiding, 0, dY + wallH * 0.5, -4.45);
  addM(house, trackGeo(new THREE.BoxGeometry(0.18, wallH, 8.9)), mm.charcoalSiding, -6.75, dY + wallH * 0.5, 0);
  addM(house, trackGeo(new THREE.BoxGeometry(0.18, wallH, 8.9)), mm.charcoalSiding, 6.75, dY + wallH * 0.5, 0);
  // Warm cedar front facade flanks + transom header over door
  addM(house, trackGeo(new THREE.BoxGeometry(5.35, wallH, 0.18)), mm.cedarPlank, -4.08, dY + wallH * 0.5, 4.45);
  addM(house, trackGeo(new THREE.BoxGeometry(5.35, wallH, 0.18)), mm.cedarPlank, 4.08, dY + wallH * 0.5, 4.45);
  addM(house, trackGeo(new THREE.BoxGeometry(2.86, 0.48, 0.18)), mm.cedarPlank, 0, dY + wallH - 0.24, 4.45);

  // Windows & exterior wall sconces
  addFramedWindow(house, mm, trackGeo, 2.4, 1.45, -4.2, dY + 1.55, 4.55, 0, true);
  addFramedWindow(house, mm, trackGeo, 2.4, 1.45, 4.2, dY + 1.55, 4.55, 0, true);
  addFramedWindow(house, mm, trackGeo, 2.0, 1.25, -4.5, dY + 1.55, -4.55, 0, true);
  addFramedWindow(house, mm, trackGeo, 2.0, 1.25, 0, dY + 1.55, -4.55, 0, true);
  addFramedWindow(house, mm, trackGeo, 2.0, 1.25, 4.5, dY + 1.55, -4.55, 0, true);
  addFramedWindow(house, mm, trackGeo, 2.2, 1.35, 6.85, dY + 1.55, 1.4, Math.PI / 2, true);
  addFramedWindow(house, mm, trackGeo, 2.2, 1.35, -6.85, dY + 1.55, 2.2, Math.PI / 2, true);
  ([-1.85, 1.85, -6.2, 6.2] as const).forEach((sx) => {
    const sc = buildWallSconce(mm, trackGeo);
    sc.position.set(sx, dY + 1.72, 4.6);
    house.add(sc);
  });

  // Interior room floor accents (tile floor for WC front-east)
  addM(house, trackGeo(new THREE.PlaneGeometry(2.7, 3.6)), mm.tileFloor, 5.32, dY + 0.015, 2.6, -Math.PI / 2, 0, 0, false, true);

  // --- Interior partition walls (wide 1.1m+ open doorways on central hallway z: -0.35..0.75!) ---
  const partH = wallH - 0.14;
  // Back 3 bedroom dividers (x = -2.25 and x = +2.25)
  addM(house, trackGeo(new THREE.BoxGeometry(0.12, partH, 4.05)), mm.plasterWarm, -2.25, dY + partH * 0.5, -2.38);
  addM(house, trackGeo(new THREE.BoxGeometry(0.12, partH, 4.05)), mm.plasterWarm, 2.25, dY + partH * 0.5, -2.38);
  // Bedroom front walls along z = -0.35 leaving generous 1.25m doorway in each room!
  addM(house, trackGeo(new THREE.BoxGeometry(2.6, partH, 0.12)), mm.plasterWarm, -5.4, dY + partH * 0.5, -0.35);
  addM(house, trackGeo(new THREE.BoxGeometry(0.8, partH, 0.12)), mm.plasterWarm, -2.65, dY + partH * 0.5, -0.35);
  addM(house, trackGeo(new THREE.BoxGeometry(2.0, partH, 0.12)), mm.plasterWarm, -0.05, dY + partH * 0.5, -0.35);
  addM(house, trackGeo(new THREE.BoxGeometry(0.8, partH, 0.12)), mm.plasterWarm, 2.65, dY + partH * 0.5, -0.35);
  addM(house, trackGeo(new THREE.BoxGeometry(2.6, partH, 0.12)), mm.plasterWarm, 5.4, dY + partH * 0.5, -0.35);
  // WC front-east divider wall at x = 3.95 leaving wide doorway at z: 0.7..1.85!
  addM(house, trackGeo(new THREE.BoxGeometry(0.12, partH, 2.55)), mm.plasterWarm, 3.95, dY + partH * 0.5, 3.12);

  // =========================================================================
  // 1. THREE BEDROOMS (Back row: Cek Dan | Dek Dun | Budi)
  // =========================================================================
  // Bedroom 1: Cek Dan (West)
  const bedCekDan = buildModernBed(mm, trackGeo, 1.56, 2.0, mm.blanketTerracotta);
  bedCekDan.position.set(-5.25, dY, -3.15);
  house.add(bedCekDan);
  addM(house, trackGeo(new THREE.BoxGeometry(0.56, 1.9, 1.2)), mm.cedarDark, -6.38, dY + 0.95, -1.65);
  addWarmLight(house, 0xffd79e, 3.0, 9, -4.5, dY + 2.25, -2.2);

  // Bedroom 2: Dek Dun (Center)
  const bedDekDun = buildModernBed(mm, trackGeo, 1.48, 1.98, mm.blanketSage);
  bedDekDun.position.set(0, dY, -3.15);
  house.add(bedDekDun);
  addM(house, trackGeo(new THREE.BoxGeometry(0.56, 1.9, 1.1)), mm.cedarDark, 1.88, dY + 0.95, -3.4);
  addWarmLight(house, 0xffd79e, 3.0, 9, 0, dY + 2.25, -2.2);

  // Bedroom 3: Budi (East)
  const bedBudi = buildModernBed(mm, trackGeo, 1.52, 2.0, mm.blanketMustard);
  bedBudi.position.set(5.1, dY, -3.15);
  house.add(bedBudi);
  addM(house, trackGeo(new THREE.BoxGeometry(0.56, 1.9, 1.2)), mm.cedarDark, 6.38, dY + 0.95, -1.65);
  addWarmLight(house, 0xffd79e, 3.0, 9, 4.5, dY + 2.25, -2.2);

  // =========================================================================
  // 2. LIVING ROOM (Front-West: Sofa + TV + Twin Sound Towers + PlayStation!)
  // =========================================================================
  addM(house, trackGeo(new THREE.PlaneGeometry(3.3, 2.2)), mm.rugMat, -4.05, dY + 0.018, 2.35, -Math.PI / 2, 0, 0, false, true);
  const sofa = buildModernSofa(mm, trackGeo, 2.25);
  sofa.position.set(-4.05, dY, 3.25);
  sofa.rotation.y = Math.PI;
  house.add(sofa);
  addM(house, trackGeo(new THREE.BoxGeometry(1.15, 0.06, 0.62)), mm.cedarDark, -4.05, dY + 0.36, 2.22);
  ([-0.46, 0.46] as const).forEach((lx) => {
    addM(house, trackGeo(new THREE.BoxGeometry(0.05, 0.36, 0.48)), mm.blackTrim, -4.05 + lx, dY + 0.18, 2.22);
  });

  // TV Console against west-center interior backing facing sofa (+Z)
  const tvConsole = buildTvConsole(mm, trackGeo, 1.65);
  tvConsole.position.set(-4.05, dY, 0.92);
  house.add(tvConsole);

  // Twin matte-black floorstanding Sound Tower speakers flanking TV!
  const spkL = buildSoundTower(mm, trackGeo, trackMat, 1.05);
  spkL.position.set(-5.25, dY, 0.92);
  house.add(spkL);
  const spkR = buildSoundTower(mm, trackGeo, trackMat, 1.05);
  spkR.position.set(-2.85, dY, 0.92);
  house.add(spkR);

  // PlayStation 5 style console + dual wireless controllers on top of TV console / coffee table!
  const psSetup = buildPlayStationSetup(mm, trackGeo, trackMat);
  psSetup.position.set(-4.62, dY + 0.48, 0.92);
  house.add(psSetup);

  // Framed 4-member family portrait: OM YEK · CEK DAN · DEK DUN · BUDI on west living room wall!
  const famTex = createOmYekFamilyPortraitTexture(trackTex);
  const famMat = trackMat(new THREE.MeshStandardMaterial({ map: famTex, roughness: 0.56 }));
  addM(house, trackGeo(new THREE.BoxGeometry(0.05, 0.88, 1.24)), mm.cedarDark, -6.62, dY + 1.72, 2.25);
  addM(house, trackGeo(new THREE.PlaneGeometry(1.14, 0.78)), famMat, -6.59, dY + 1.72, 2.25, 0, Math.PI / 2, 0);

  addWarmLight(house, 0xffe2ad, 4.4, 12, -3.9, dY + 2.35, 2.2);

  // =========================================================================
  // 3. DINING TABLE + KITCHEN + FRIDGE (Front-Center-East)
  // =========================================================================
  const dining = buildDiningSet(mm, trackGeo, 1.8, 0.88, 2);
  dining.position.set(1.35, dY, 2.15);
  house.add(dining);

  const kitchen = buildModernKitchenette(mm, trackGeo, 2.0);
  kitchen.position.set(1.45, dY, 4.02);
  kitchen.rotation.y = Math.PI;
  house.add(kitchen);

  const fridge = buildKulkas(mm, trackGeo, 0.98);
  fridge.position.set(3.25, dY, 3.92);
  fridge.rotation.y = Math.PI;
  house.add(fridge);
  addWarmLight(house, 0xffd79e, 3.8, 11, 1.6, dY + 2.35, 2.35);

  // =========================================================================
  // 4. WC / KAMAR MANDI + MESIN CUCI (Front-East)
  // =========================================================================
  const wc = buildModernWcFixtures(mm, trackGeo);
  wc.toilet.position.set(6.2, dY, 3.72);
  wc.toilet.rotation.y = -Math.PI / 2;
  house.add(wc.toilet);
  wc.vanity.position.set(5.15, dY, 4.05);
  wc.vanity.rotation.y = Math.PI;
  house.add(wc.vanity);
  const washer = buildMesinCuci(mm, trackGeo, 0.96);
  washer.position.set(6.25, dY, 1.85);
  washer.rotation.y = -Math.PI / 2;
  house.add(washer);
  addWarmLight(house, 0xeef5ff, 2.6, 8, 5.35, dY + 2.25, 2.55);

  // Potted corner foliage accents
  const leafGeo = createRiceBladeGeo(0.54, 0.09, 0.24, trackGeo);
  const addPlant = (px: number, pz: number) => {
    addM(house, trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 0.36, 12)), mm.cedarDark, px, dY + 0.18, pz);
    for (let i = 0; i < 6; i++) {
      addM(house, leafGeo, m.foliageLush, px, dY + 0.34, pz, 0.55, (i / 6) * Math.PI * 2, 0);
    }
  };
  addPlant(-2.8, 5.35);
  addPlant(2.8, 5.35);

  // --- West Exterior Staircase to Lantai 2 (Kamar Om Yek) ---
  addM(house, trackGeo(new THREE.BoxGeometry(1.22, 0.16, 1.95)), mm.cedarDeck, -7.45, dY - 0.08, 5.18, 0, 0, 0, true, true);
  const l2Y = CEKDAN_ORIGIN.l2Y;
  const stSteps = 14;
  const stRun = 6.1;
  for (let i = 0; i < stSteps; i++) {
    const t = i / (stSteps - 1);
    const sz = 4.55 - t * stRun;
    const sy = dY + t * (l2Y - dY);
    addM(house, trackGeo(new THREE.BoxGeometry(1.04, 0.07, 0.36)), mm.cedarDeck, -7.5, sy, sz);
  }
  ([-8.0, -7.0] as const).forEach((sx) => {
    const beam = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, dY - 0.06, 4.65),
      new THREE.Vector3(sx, l2Y - 0.06, -1.6),
    ]);
    addM(house, trackGeo(new THREE.TubeGeometry(beam, 8, 0.055, 8, false)), mm.blackTrim);
  });
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.0, dY + 0.92, 4.65),
    new THREE.Vector3(-8.0, l2Y + 0.92, -1.6),
  ]);
  addM(house, trackGeo(new THREE.TubeGeometry(railCurve, 8, 0.036, 8, false)), mm.cedarPlank);
  for (let p = 0; p < 5; p++) {
    const t = p / 4;
    addM(house, trackGeo(new THREE.BoxGeometry(0.045, 0.94, 0.045)), mm.blackTrim, -8.0, dY + t * (l2Y - dY) + 0.46, 4.6 - t * stRun);
  }
  // L2 west stair landing deck
  addM(house, trackGeo(new THREE.BoxGeometry(1.2, 0.16, 1.8)), mm.cedarDeck, -7.5, l2Y - 0.08, -2.2, 0, 0, 0, true, true);

  // =========================================================================
  // 4b. LANTAI 2 — KAMAR OM YEK + WRAP-AROUND BALCONY (y = 3.43)
  // =========================================================================
  const l2Group = new THREE.Group();
  l2Group.name = 'Lantai2RumahOmYek';
  house.add(l2Group);

  addM(l2Group, trackGeo(new THREE.BoxGeometry(13.9, 0.18, 9.9)), mm.cedarDeck, 0, l2Y - 0.09, 0.45, 0, 0, 0, true, true);
  addM(l2Group, trackGeo(new THREE.BoxGeometry(13.96, 0.12, 0.09)), mm.blackTrim, 0, l2Y - 0.11, 5.42);
  // Front corner support posts
  ([-6.65, 6.65] as const).forEach((cx) => {
    addM(house, trackGeo(new THREE.BoxGeometry(0.16, l2Y, 0.16)), mm.cedarDark, cx, l2Y * 0.5, 5.25);
  });

  // L2 Glass balcony railings (leaving west stair landing -3.1..-1.3 open!)
  addGlassRailingSpan(l2Group, mm, trackGeo, -6.9, 5.38, 6.9, 5.38, l2Y, 0.96);
  addGlassRailingSpan(l2Group, mm, trackGeo, 6.9, -4.4, 6.9, 5.38, l2Y, 0.96);
  addGlassRailingSpan(l2Group, mm, trackGeo, -6.9, -1.25, -6.9, 5.38, l2Y, 0.96);
  addGlassRailingSpan(l2Group, mm, trackGeo, -6.9, -4.4, -3.5, -4.4, l2Y, 0.96);
  addGlassRailingSpan(l2Group, mm, trackGeo, 3.5, -4.4, 6.9, -4.4, l2Y, 0.96);

  // Balcony lounge chairs overlooking west hills & sawah hijau
  const balChairL = buildRoundDeckChair(mm, trackGeo);
  balChairL.position.set(-4.8, l2Y, 3.6);
  balChairL.rotation.y = 0.45;
  l2Group.add(balChairL);
  const balChairR = buildRoundDeckChair(mm, trackGeo);
  balChairR.position.set(4.8, l2Y, 3.6);
  balChairR.rotation.y = -0.45;
  l2Group.add(balChairR);

  // Kamar Om Yek Enclosed Suite (7.0m × 5.0m centered at (0, l2Y, -0.9))
  const wallH2 = 2.55;
  const rW = 7.0;
  const rD = 5.0;
  const rZ = -0.9;
  addM(l2Group, trackGeo(new THREE.BoxGeometry(rW, wallH2, 0.18)), mm.charcoalSiding, 0, l2Y + wallH2 * 0.5, rZ - rD * 0.5);
  addM(l2Group, trackGeo(new THREE.BoxGeometry(0.18, wallH2 + 0.35, rD)), mm.charcoalSiding, -rW * 0.5, l2Y + (wallH2 + 0.35) * 0.5, rZ);
  addM(l2Group, trackGeo(new THREE.BoxGeometry(0.18, wallH2 + 0.35, rD)), mm.charcoalSiding, rW * 0.5, l2Y + (wallH2 + 0.35) * 0.5, rZ);
  // Warm cedar front facade with wide open 2.8m sliding glass entryway onto balcony
  addM(l2Group, trackGeo(new THREE.BoxGeometry(2.1, wallH2, 0.18)), mm.cedarPlank, -2.45, l2Y + wallH2 * 0.5, rZ + rD * 0.5);
  addM(l2Group, trackGeo(new THREE.BoxGeometry(2.1, wallH2, 0.18)), mm.cedarPlank, 2.45, l2Y + wallH2 * 0.5, rZ + rD * 0.5);
  addM(l2Group, trackGeo(new THREE.BoxGeometry(2.9, 0.42, 0.18)), mm.cedarPlank, 0, l2Y + wallH2 - 0.21, rZ + rD * 0.5);
  addFramedWindow(l2Group, mm, trackGeo, 1.4, 1.35, -2.45, l2Y + 1.45, rZ + rD * 0.5 + 0.08, 0, true);
  addFramedWindow(l2Group, mm, trackGeo, 1.4, 1.35, 2.45, l2Y + 1.45, rZ + rD * 0.5 + 0.08, 0, true);
  addFramedWindow(l2Group, mm, trackGeo, 6.2, 0.45, 0, l2Y + wallH2 + 0.22, rZ + rD * 0.5, 0, true);
  addFramedWindow(l2Group, mm, trackGeo, 2.1, 1.3, rW * 0.5 + 0.08, l2Y + 1.38, rZ + 0.2, Math.PI / 2, true);
  ([-1.8, 1.8] as const).forEach((sx) => {
    const sc = buildWallSconce(mm, trackGeo);
    sc.position.set(sx, l2Y + 1.66, rZ + rD * 0.5 + 0.14);
    l2Group.add(sc);
  });

  // Kamar Om Yek Furniture (king bed, wardrobe, work desk + chair, bedside lamp, rug)
  addM(l2Group, trackGeo(new THREE.PlaneGeometry(2.8, 2.0)), mm.rugMat, 0, l2Y + 0.018, -0.85, -Math.PI / 2, 0, 0, false, true);
  const omYekBed = buildModernBed(mm, trackGeo, 1.72, 2.05, mm.blanketSage);
  omYekBed.position.set(0, l2Y, -2.1);
  l2Group.add(omYekBed);
  // Wardrobe west wall
  addM(l2Group, trackGeo(new THREE.BoxGeometry(0.56, 1.95, 1.45)), mm.cedarDark, -3.05, l2Y + 0.98, -1.45);
  // Side desk & chair east wall
  addM(l2Group, trackGeo(new THREE.BoxGeometry(0.54, 0.055, 1.25)), mm.cedarPlank, 2.98, l2Y + 0.74, -1.45);
  addM(l2Group, trackGeo(new THREE.BoxGeometry(0.42, 0.05, 0.42)), mm.fridgeCharcoal, 2.45, l2Y + 0.44, -1.45);
  // Bedside lamp
  addM(l2Group, trackGeo(new THREE.BoxGeometry(0.44, 0.48, 0.4)), mm.cedarPlank, -1.32, l2Y + 0.24, -2.85);
  addM(l2Group, trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.2, 12)), mm.lampGlowMat, -1.32, l2Y + 0.58, -2.85);
  addWarmLight(l2Group, 0xffd79e, 4.4, 11, 0, l2Y + 2.15, -0.6);

  // Removable standing-seam sloped shed roof over Kamar Om Yek + L2 Balcony
  const roofGroup = new THREE.Group();
  roofGroup.name = 'AtapRumahCekDan';
  l2Group.add(roofGroup);
  addM(roofGroup, trackGeo(new THREE.BoxGeometry(8.4, 0.18, 6.8)), mm.charcoalRoof, 0, l2Y + wallH2 + 0.46, rZ + 0.55, -0.11, 0, 0, true, true);
  addM(roofGroup, trackGeo(new THREE.BoxGeometry(8.48, 0.24, 0.12)), mm.blackTrim, 0, l2Y + wallH2 + 0.85, rZ + 3.92);
  addM(roofGroup, trackGeo(new THREE.BoxGeometry(8.48, 0.2, 0.12)), mm.blackTrim, 0, l2Y + wallH2 + 0.06, rZ - 2.82);

  // Owner freestanding wooden nameplate in front yard
  const sign = buildHouseNameplate(
    'RUMAH OM YEK, CEK DAN, DEK DUN & BUDI',
    'KELUARGA ADIK BAYU',
    mm,
    trackGeo,
    trackMat,
    trackTex,
    { width: 2.75, height: 0.58, freestanding: true, postHeight: 1.18, darkBg: true },
  );
  sign.position.set(-4.8, 0, 7.25);
  house.add(sign);

  // Yard Tempat Jemur Baju (east side near sawah edge)
  const jemuran = buildJemuranBaju(mm, trackGeo, 0.0);
  jemuran.position.set(CEKDAN_ORIGIN.x + 8.35, 0, CEKDAN_ORIGIN.z - 0.5);
  root.add(jemuran);

  // =========================================================================
  // 5. PARKED VEHICLES IN FRONT (Sepeda, NMax, Vario 160cc, Fazzio Pink)
  // =========================================================================
  const parkY = 0.018;
  const parkZ = CEKDAN_ORIGIN.z + 10.1;

  const bike = buildParkedBicycle(trackGeo, trackMat, 0.84);
  bike.position.set(CEKDAN_ORIGIN.x - 4.75, parkY, parkZ);
  bike.rotation.y = 0.18;
  root.add(bike);

  const nmax = buildParkedNMax(trackGeo, trackMat, 0.78);
  nmax.position.set(CEKDAN_ORIGIN.x - 1.75, parkY, parkZ);
  nmax.rotation.y = 0.08;
  root.add(nmax);

  const vario = buildParkedVario160(trackGeo, trackMat, 0.78);
  vario.position.set(CEKDAN_ORIGIN.x + 1.45, parkY, parkZ);
  vario.rotation.y = -0.05;
  root.add(vario);

  const fazzio = buildParkedFazzioPink(trackGeo, trackMat, 0.78);
  fazzio.position.set(CEKDAN_ORIGIN.x + 4.45, parkY, parkZ);
  fazzio.rotation.y = -0.14;
  root.add(fazzio);

  // =========================================================================
  // 6. COLLIDERS (walls leaving front door & all interior doorways open!)
  // =========================================================================
  const colliders: Aabb[] = [];
  const addLocalBox = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    colliders.push({
      minX: CEKDAN_ORIGIN.x + minX,
      maxX: CEKDAN_ORIGIN.x + maxX,
      minZ: CEKDAN_ORIGIN.z + minZ,
      maxZ: CEKDAN_ORIGIN.z + maxZ,
    });
  };
  // Exterior walls (front door gap x: -1.4 .. +1.4 open!)
  addLocalBox(-6.85, 6.85, -4.55, -4.32);
  addLocalBox(-6.85, -6.62, -4.55, 4.55);
  addLocalBox(6.62, 6.85, -4.55, 4.55);
  addLocalBox(-6.85, -1.4, 4.32, 4.55);
  addLocalBox(1.4, 6.85, 4.32, 4.55);

  // Interior major furniture (beds, sofa, dining, fridge, washer, WC, parked vehicles, jemuran)
  addLocalBox(-6.05, -4.45, -4.18, -2.12); // Cek Dan bed
  addLocalBox(-0.78, 0.78, -4.16, -2.12); // Dek Dun bed
  addLocalBox(4.3, 5.9, -4.18, -2.12); // Budi bed
  addLocalBox(-5.2, -2.9, 2.86, 3.68); // sofa
  addLocalBox(0.45, 2.25, 1.72, 2.58); // dining table
  addLocalBox(2.85, 3.65, 3.56, 4.28); // fridge
  addLocalBox(5.9, 6.6, 1.48, 2.22); // washer
  addLocalBox(7.8, 8.9, -1.25, 0.25); // jemuran
  // Parked vehicles
  addLocalBox(-5.15, -4.35, 9.35, 10.85);
  addLocalBox(-2.15, -1.35, 9.25, 10.95);
  addLocalBox(1.05, 1.85, 9.25, 10.95);
  addLocalBox(4.05, 4.85, 9.3, 10.9);
  registerBoxColliders(colliders);

  return {
    group: root,
    roofGroup,
    setRoofOpen(open: boolean) {
      l2Group.visible = true;
      roofGroup.visible = !open;
    },
    setCutaway(mode: CekDanCutawayMode) {
      if (mode === 'l1_open') {
        l2Group.visible = false;
        roofGroup.visible = false;
      } else if (mode === 'l2_roof') {
        l2Group.visible = true;
        roofGroup.visible = false;
      } else {
        l2Group.visible = true;
        roofGroup.visible = true;
      }
    },
    setAtmosphere(wSiang: number, wSore: number, wMalam: number) {
      mm.setAtmosphere(wSiang, wSore, wMalam);
      const factor = wSiang * 0.25 + wSore * 0.85 + wMalam * 1.45;
      warmLights.forEach(({ light, base }) => {
        light.intensity = base * factor;
      });
    },
  };
}
