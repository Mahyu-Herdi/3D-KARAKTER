import * as THREE from 'three';
import type { Aabb } from '../../world/studioCollision';
import type { PangkalanMaterialSet } from './pangkalanMaterials';
import type { VillagePointLightPool } from '../../world/lightPool';

export interface PangkalanStructuresResult {
  tanahLapangGroup: THREE.Group;
  constructionStakesGroup: THREE.Group;
  landasanGroup: THREE.Group;
  hanggarFrameGroup: THREE.Group;
  hanggarShellGroup: THREE.Group;
  hanggarDoorsGroup: THREE.Group;
  towerFrameGroup: THREE.Group;
  towerDeckGroup: THREE.Group;
  repairFrameGroup: THREE.Group;
  repairEquipGroup: THREE.Group;
  papanNamaGroup: THREE.Group;
  doorLeft: THREE.Group;
  doorRight: THREE.Group;
  doorGateLightMat: THREE.MeshStandardMaterial;
  radarDish: THREE.Group;
  beaconBulb: THREE.Mesh;
  beaconHalo: THREE.Sprite;
  hangarWorkLight: { intensity: number } | null;
  repairWorkLight: { intensity: number } | null;
  towerDeskLight: { intensity: number } | null;
  staticColliders: Aabb[];
  hangarDoorCollider: Aabb;
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

function addBeamBetween(
  parent: THREE.Object3D,
  geoUnit: THREE.BufferGeometry,
  mat: THREE.Material,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  thickness: number,
  castShadow = true,
) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.001) return;
  const mesh = new THREE.Mesh(geoUnit, mat);
  mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  mesh.scale.set(thickness, len, thickness);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(dx / len, dy / len, dz / len),
  );
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

export function buildPangkalanStructures(
  m: PangkalanMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  isSoftwareGl: boolean,
  lightPool?: VillagePointLightPool,
): PangkalanStructuresResult {
  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 10));

  // -------------------------------------------------------------------------
  // 1. TANAH LAPANG DATAR (50m × 36m, x: -3.8..46.2, z: 48.5..84.5, top y = 0.06)
  // -------------------------------------------------------------------------
  const tanahLapangGroup = new THREE.Group();
  tanahLapangGroup.name = 'PangkalanTanahLapang';

  const earthPadGeo = trackGeo(new THREE.BoxGeometry(50.0, 0.24, 36.0));
  addPart(tanahLapangGroup, earthPadGeo, m.compactedEarth, 21.2, -0.06, 66.5, 0, 0, 0, false, true);

  // Tapered earth approach skirt bridging Jalan Keluar Desa (z = 46.8..48.8)
  const earthApronGeo = trackGeo(new THREE.BoxGeometry(8.2, 0.20, 2.6));
  addPart(tanahLapangGroup, earthApronGeo, m.compactedEarth, 21.2, -0.04, 47.7, 0, 0, 0, false, true);

  // Low graded gravel edge strips bordering the dirt pad
  const gravelBermGeoNS = trackGeo(new THREE.BoxGeometry(50.6, 0.14, 0.75));
  addPart(tanahLapangGroup, gravelBermGeoNS, m.concreteBlock, 21.2, 0.0, 48.35, 0, 0, 0, false, true);
  addPart(tanahLapangGroup, gravelBermGeoNS, m.concreteBlock, 21.2, 0.0, 84.65, 0, 0, 0, false, true);
  const gravelBermGeoEW = trackGeo(new THREE.BoxGeometry(0.75, 0.14, 36.6));
  addPart(tanahLapangGroup, gravelBermGeoEW, m.concreteBlock, -3.95, 0.0, 66.5, 0, 0, 0, false, true);
  addPart(tanahLapangGroup, gravelBermGeoEW, m.concreteBlock, 46.35, 0.0, 66.5, 0, 0, 0, false, true);

  // Construction survey stakes & layout string (Stage 0-1)
  const constructionStakesGroup = new THREE.Group();
  constructionStakesGroup.name = 'PatokUkurKonstruksi';
  const stakeGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.75, 8));
  const stakeCapGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.14, 8));
  const stakeCoords: Array<[number, number]> = [
    [2.2, 50.5],
    [13.2, 50.5],
    [24.0, 50.5],
    [40.2, 50.5],
    [40.2, 62.8],
    [40.2, 79.5],
    [24.0, 79.5],
    [2.2, 79.5],
    [2.2, 62.8],
    [22.1, 62.8],
    [36.3, 62.8],
    [36.3, 77.2],
    [22.1, 77.2],
  ];
  stakeCoords.forEach(([sx, sz]) => {
    addPart(constructionStakesGroup, stakeGeo, m.timberPallet, sx, 0.36, sz, 0, 0, 0, true, false);
    addPart(constructionStakesGroup, stakeCapGeo, m.industrialOrange, sx, 0.67, sz, 0, 0, 0, false, false);
  });
  // Layout string outlining main apron (2.2..40.2, 50.5..79.5)
  const ropeCorners: Array<[number, number, number, number]> = [
    [2.2, 50.5, 40.2, 50.5],
    [40.2, 50.5, 40.2, 79.5],
    [40.2, 79.5, 2.2, 79.5],
    [2.2, 79.5, 2.2, 50.5],
  ];
  ropeCorners.forEach(([x1, z1, x2, z2]) => {
    addBeamBetween(constructionStakesGroup, unitCyl, m.safetyYellow, x1, 0.56, z1, x2, 0.56, z2, 0.018, false);
  });

  // -------------------------------------------------------------------------
  // 2. LANDASAN BETON & MARKA PARKIR (38m × 29m, x: 2.2..40.2, z: 50.5..79.5, top y = 0.115)
  // -------------------------------------------------------------------------
  const landasanGroup = new THREE.Group();
  landasanGroup.name = 'PangkalanLandasanBeton';

  // Main reinforced concrete slab
  const slabGeo = trackGeo(new THREE.BoxGeometry(38.0, 0.16, 29.0));
  addPart(landasanGroup, slabGeo, m.concretePad, 21.2, 0.035, 65.0, 0, 0, 0, false, true);

  // Beveled perimeter apron foundation trim
  const skirtNS = trackGeo(new THREE.BoxGeometry(38.5, 0.10, 0.35));
  addPart(landasanGroup, skirtNS, m.concreteBlock, 21.2, 0.02, 50.45, 0, 0, 0, false, true);
  addPart(landasanGroup, skirtNS, m.concreteBlock, 21.2, 0.02, 79.55, 0, 0, 0, false, true);
  const skirtEW = trackGeo(new THREE.BoxGeometry(0.35, 0.10, 29.5));
  addPart(landasanGroup, skirtEW, m.concreteBlock, 2.15, 0.02, 65.0, 0, 0, 0, false, true);
  addPart(landasanGroup, skirtEW, m.concreteBlock, 40.25, 0.02, 65.0, 0, 0, 0, false, true);

  // Concrete connector ramp from Jalan Keluar Desa (x = 18.8..23.6, z = 47.7..50.6)
  const entryRampGeo = trackGeo(new THREE.BoxGeometry(4.8, 0.12, 3.0));
  addPart(landasanGroup, entryRampGeo, m.concretePad, 21.2, 0.04, 49.1, -0.018, 0, 0, false, true);

  // Smooth concrete hangar threshold apron ramp (x = 22.8..35.6, z = 61.9..62.9, y 0.115 -> 0.13)
  const hangarThresholdGeo = trackGeo(new THREE.BoxGeometry(12.8, 0.03, 1.05));
  addPart(landasanGroup, hangarThresholdGeo, m.concreteBlock, 29.2, 0.108, 62.38, -0.015, 0, 0, false, true);

  // --- Marka Parkir Pesawat (y = 0.118, anti-z-fighting polygonOffset) ---
  const markY = 0.118;
  const addMarkPlane = (w: number, d: number, mat: THREE.Material, x: number, z: number, ry = 0) => {
    const g = trackGeo(new THREE.PlaneGeometry(w, d));
    const mesh = addPart(landasanGroup, g, mat, x, markY, z, -Math.PI / 2, 0, ry, false, true);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = ry;
    mesh.rotation.x = -Math.PI / 2;
  };

  // Yellow safety border around entire apron
  addMarkPlane(36.8, 0.22, m.markingYellow, 21.2, 51.1);
  addMarkPlane(36.8, 0.22, m.markingYellow, 21.2, 78.9);
  addMarkPlane(0.22, 28.0, m.markingYellow, 2.8, 65.0);
  addMarkPlane(0.22, 28.0, m.markingYellow, 39.6, 65.0);

  // Outdoor Circular Landing Pad: ERBEA PAD-01 at (13.2, 59.5), radius 5.4m
  const padX = 13.2;
  const padZ = 59.5;
  const outerRingGeo = trackGeo(new THREE.RingGeometry(5.05, 5.45, 48));
  addPart(landasanGroup, outerRingGeo, m.markingYellow, padX, markY, padZ, -Math.PI / 2, 0, 0, false, true);
  const innerRingGeo = trackGeo(new THREE.RingGeometry(3.45, 3.68, 48));
  addPart(landasanGroup, innerRingGeo, m.markingCyan, padX, markY, padZ, -Math.PI / 2, 0, 0, false, true);

  // Pad cardinal alignment ticks
  ([0, Math.PI * 0.5, Math.PI, Math.PI * 1.5] as const).forEach((ang) => {
    const tx = padX + Math.sin(ang) * 4.35;
    const tz = padZ + Math.cos(ang) * 4.35;
    addMarkPlane(0.32, 1.15, m.markingWhite, tx, tz, ang);
  });

  // Pad Center "H" / ERBEA Wing Emblem
  addMarkPlane(0.36, 2.75, m.markingWhite, padX - 0.95, padZ);
  addMarkPlane(0.36, 2.75, m.markingWhite, padX + 0.95, padZ);
  addMarkPlane(2.26, 0.38, m.markingWhite, padX, padZ);
  // Nose-gear stop bar (North side of pad)
  addMarkPlane(2.2, 0.28, m.markingYellow, padX, padZ - 4.25);

  // Lead-in taxi centerline from North entrance toward Pad-01 & Hanggar Gate
  for (let i = 0; i < 6; i++) {
    addMarkPlane(0.24, 0.9, m.markingYellow, 13.2, 51.9 + i * 1.45);
  }
  // Hangar gate approach centerline (x = 29.2, z = 53.4 .. 61.5)
  for (let i = 0; i < 6; i++) {
    addMarkPlane(0.26, 0.95, m.markingYellow, 29.2, 53.4 + i * 1.4);
  }
  // Cross-taxiway dashed line linking Pad-01 to Hangar lane
  for (let i = 0; i < 7; i++) {
    addMarkPlane(1.1, 0.22, m.markingCyan, 19.6 + i * 1.55, 55.8);
  }
  // Hazard striped zone right before Hangar automatic gate
  const gateHazardGeo = trackGeo(new THREE.PlaneGeometry(11.4, 0.72));
  addPart(landasanGroup, gateHazardGeo, m.hazardStripe, 29.2, markY, 61.95, -Math.PI / 2, 0, 0, false, true);

  // -------------------------------------------------------------------------
  // 3. HANGGAR PESAWAT BESAR (Center x = 29.2, z = 70.0; 14.2m W × 14.4m D)
  // -------------------------------------------------------------------------
  const hanggarFrameGroup = new THREE.Group();
  hanggarFrameGroup.name = 'HanggarFrameRangka';

  const hCX = 29.2;
  const hZ0 = 62.8;
  const hZ1 = 77.2;
  const hX0 = 22.1;
  const hX1 = 36.3;
  const eaveY = 5.2;
  const ridgeY = 6.65;
  const bayZs = [62.8, 66.4, 70.0, 73.6, 77.2];

  // Hangar interior smooth slab (walkable y = 0.13)
  const hangarFloorGeo = trackGeo(new THREE.BoxGeometry(14.6, 0.12, 14.7));
  addPart(hanggarFrameGroup, hangarFloorGeo, m.concretePad, hCX, 0.07, 70.0, 0, 0, 0, false, true);

  // Interior Hangar Floor Markings (y = 0.132)
  const hMarkY = 0.132;
  const addHMark = (w: number, d: number, mat: THREE.Material, x: number, z: number) => {
    const g = trackGeo(new THREE.PlaneGeometry(w, d));
    addPart(hanggarFrameGroup, g, mat, x, hMarkY, z, -Math.PI / 2, 0, 0, false, true);
  };
  addHMark(0.26, 11.4, m.markingYellow, hCX, 70.2);
  addHMark(2.6, 0.28, m.markingYellow, hCX, 65.4);
  addHMark(0.22, 12.2, m.markingCyan, hX0 + 1.35, 70.2);
  addHMark(0.22, 12.2, m.markingCyan, hX1 - 1.35, 70.2);

  // Heavy H-columns + baseplates + arched Warren roof trusses
  const basePlateGeo = trackGeo(new THREE.BoxGeometry(0.54, 0.12, 0.54));
  const colGeo = trackGeo(new THREE.BoxGeometry(0.32, eaveY, 0.32));

  bayZs.forEach((bz, bi) => {
    ([hX0, hX1] as const).forEach((bx) => {
      addPart(hanggarFrameGroup, basePlateGeo, m.darkCore, bx, 0.17, bz, 0, 0, 0, true, true);
      addPart(hanggarFrameGroup, colGeo, m.gunmetalBeam, bx, 0.12 + eaveY * 0.5, bz, 0, 0, 0, true, true);
    });

    // Cross bracing between side columns (skip front gate portal & west service doorway)
    if (bi < bayZs.length - 1) {
      const nextZ = bayZs[bi + 1];
      ([hX0, hX1] as const).forEach((bx) => {
        if (!(bx === hX0 && bi === 1)) {
          addBeamBetween(hanggarFrameGroup, unitBox, m.gunmetalBeam, bx, 1.3, bz, bx, 4.9, nextZ, 0.075);
          addBeamBetween(hanggarFrameGroup, unitBox, m.gunmetalBeam, bx, 4.9, bz, bx, 1.3, nextZ, 0.075);
        }
      });
    }

    // Arched Warren roof truss at this bay
    addBeamBetween(hanggarFrameGroup, unitBox, m.gunmetalBeam, hX0, eaveY, bz, hCX, ridgeY, bz, 0.18);
    addBeamBetween(hanggarFrameGroup, unitBox, m.gunmetalBeam, hCX, ridgeY, bz, hX1, eaveY, bz, 0.18);
    addBeamBetween(hanggarFrameGroup, unitBox, m.gunmetalBeam, hX0, eaveY - 0.55, bz, hX1, eaveY - 0.55, bz, 0.11);
    // Truss web struts
    const trussXs = [hX0 + 2.2, hX0 + 4.4, hCX, hX1 - 4.4, hX1 - 2.2];
    trussXs.forEach((tx) => {
      const frac = 1 - Math.abs(tx - hCX) / (hCX - hX0);
      const topY = THREE.MathUtils.lerp(eaveY, ridgeY, frac);
      addBeamBetween(hanggarFrameGroup, unitBox, m.gunmetalBeam, tx, eaveY - 0.55, bz, tx, topY, bz, 0.085);
    });
  });

  // Longitudinal eave beams & roof purlins
  ([hX0, hX1] as const).forEach((bx) => {
    addBeamBetween(hanggarFrameGroup, unitBox, m.gunmetalBeam, bx, eaveY, hZ0, bx, eaveY, hZ1, 0.24);
  });
  [-5.2, -2.6, 0, 2.6, 5.2].forEach((ox) => {
    const frac = 1 - Math.abs(ox) / (hCX - hX0);
    const py = THREE.MathUtils.lerp(eaveY, ridgeY, frac);
    addBeamBetween(hanggarFrameGroup, unitBox, m.gunmetalBeam, hCX + ox, py, hZ0 - 0.25, hCX + ox, py, hZ1 + 0.25, 0.11);
  });

  // Back wall frame columns
  [hCX - 3.6, hCX, hCX + 3.6].forEach((cx) => {
    addPart(hanggarFrameGroup, colGeo, m.gunmetalBeam, cx, 0.12 + eaveY * 0.5, hZ1, 0, 0, 0, true, true);
  });

  // Door portal frame & extended wide sliding rail beam (x: 18.2..40.2, y = 4.78, z = 62.55)
  addPart(hanggarFrameGroup, colGeo, m.gunmetalBeam, 23.85, 0.12 + eaveY * 0.5, hZ0, 0, 0, 0, true, true);
  addPart(hanggarFrameGroup, colGeo, m.gunmetalBeam, 34.55, 0.12 + eaveY * 0.5, hZ0, 0, 0, 0, true, true);
  const railBeamGeo = trackGeo(new THREE.BoxGeometry(22.2, 0.26, 0.34));
  addPart(hanggarFrameGroup, railBeamGeo, m.gunmetalBeam, hCX, 4.78, 62.54, 0, 0, 0, true, true);
  // Outboard rail support brackets (x = 18.4 and 40.0)
  ([18.45, 39.95] as const).forEach((rx) => {
    addPart(
      hanggarFrameGroup,
      trackGeo(new THREE.BoxGeometry(0.24, 4.78, 0.24)),
      m.gunmetalBeam,
      rx,
      2.45,
      62.54,
      0,
      0,
      0,
      true,
      true,
    );
    addPart(hanggarFrameGroup, basePlateGeo, m.darkCore, rx, 0.16, 62.54, 0, 0, 0, true, true);
  });
  // Embedded floor door guide track
  addPart(
    hanggarFrameGroup,
    trackGeo(new THREE.BoxGeometry(21.4, 0.03, 0.14)),
    m.darkCore,
    hCX,
    0.125,
    62.54,
    0,
    0,
    0,
    false,
    true,
  );

  // High-bay interior hangar fixtures (6 units)
  const bayFixtureGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.14, 0.42));
  const bayGlowGeo = trackGeo(new THREE.PlaneGeometry(1.02, 0.3));
  ([-3.1, 3.1] as const).forEach((ox) => {
    [66.2, 70.0, 73.8].forEach((fz) => {
      addPart(hanggarFrameGroup, bayFixtureGeo, m.darkCore, hCX + ox, 4.64, fz, 0, 0, 0, false, false);
      addPart(hanggarFrameGroup, bayGlowGeo, m.hangarBayLight, hCX + ox, 4.565, fz, Math.PI / 2, 0, 0, false, false);
    });
  });

  // --- Hanggar Cladding Shell & Banner (Stage 3) ---
  const hanggarShellGroup = new THREE.Group();
  hanggarShellGroup.name = 'HanggarDindingAtap';

  // Side walls with gunmetal dado base + corrugated titanium panels + west service door opening
  // East solid wall (x = 36.36)
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.14, 1.15, 14.5)), m.gunmetalBeam, hX1 + 0.08, 0.68, 70.0, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.12, 3.95, 14.5)), m.titaniumPanel, hX1 + 0.08, 3.22, 70.0, 0, 0, 0, true, true);

  // West wall split cleanly around personnel side door (z = 68.4..69.6)
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.14, 5.1, 5.6)), m.titaniumPanel, hX0 - 0.08, 2.66, 65.6, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.14, 5.1, 7.6)), m.titaniumPanel, hX0 - 0.08, 2.66, 73.4, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.14, 2.75, 1.25)), m.titaniumPanel, hX0 - 0.08, 3.84, 69.0, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.18, 2.4, 1.22)), m.chromeTrim, hX0 - 0.08, 1.32, 69.0, 0, 0, 0, true, true);
  // West dado accent stripe
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.16, 0.16, 14.5)), m.safetyYellow, hX0 - 0.09, 1.25, 70.0, 0, 0, 0, false, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.16, 0.16, 14.5)), m.safetyYellow, hX1 + 0.09, 1.25, 70.0, 0, 0, 0, false, true);

  // Back wall + ventilation louvers
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(14.3, 1.2, 0.14)), m.gunmetalBeam, hCX, 0.7, hZ1 + 0.08, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(14.3, 3.9, 0.12)), m.titaniumPanel, hCX, 3.25, hZ1 + 0.08, 0, 0, 0, true, true);
  // Back gable triangle fill
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-7.2, 0);
  gableShape.lineTo(7.2, 0);
  gableShape.lineTo(0, 1.48);
  gableShape.closePath();
  const gableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.12, bevelEnabled: false }));
  addPart(hanggarShellGroup, gableGeo, m.titaniumPanel, hCX, eaveY, hZ1 + 0.02, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, gableGeo, m.titaniumPanel, hCX, eaveY, hZ0 - 0.14, 0, 0, 0, true, true);

  // Louver vents on back wall
  ([-4.2, 4.2] as const).forEach((vx) => {
    addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(2.4, 1.25, 0.18)), m.darkCore, hCX + vx, 3.65, hZ1 + 0.12, 0, 0, 0, true, true);
  });

  // Front portal wing cladding (leaving wide 10.6m × 4.6m door opening)
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(1.85, 5.05, 0.18)), m.titaniumPanel, 22.95, 2.64, hZ0, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(1.85, 5.05, 0.18)), m.titaniumPanel, 35.45, 2.64, hZ0, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(10.8, 0.56, 0.22)), m.gunmetalBeam, hCX, 4.96, hZ0, 0, 0, 0, true, true);

  // Sloped titanium roof panels + translucent skylight bands
  const slopeRun = 7.35;
  const slopeRise = ridgeY - eaveY;
  const slopeAngle = Math.atan2(slopeRise, slopeRun);
  const slopeLen = Math.hypot(slopeRun, slopeRise) + 0.45;
  const roofPanelGeo = trackGeo(new THREE.BoxGeometry(slopeLen, 0.10, 15.1));
  // Left & Right main slopes
  addPart(hanggarShellGroup, roofPanelGeo, m.titaniumPanel, hCX - 3.7, (eaveY + ridgeY) * 0.5 + 0.04, 70.0, 0, 0, slopeAngle, true, true);
  addPart(hanggarShellGroup, roofPanelGeo, m.titaniumPanel, hCX + 3.7, (eaveY + ridgeY) * 0.5 + 0.04, 70.0, 0, 0, -slopeAngle, true, true);
  // Central ridge cap
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.62, 0.14, 15.2)), m.chromeTrim, hCX, ridgeY + 0.06, 70.0, 0, 0, 0, true, true);
  // Skylight strips
  const skylightGeo = trackGeo(new THREE.BoxGeometry(1.35, 0.12, 12.6));
  addPart(hanggarShellGroup, skylightGeo, m.skylightGlass, hCX - 2.35, ridgeY - 0.36, 70.0, 0, 0, slopeAngle, false, true);
  addPart(hanggarShellGroup, skylightGeo, m.skylightGlass, hCX + 2.35, ridgeY - 0.36, 70.0, 0, 0, -slopeAngle, false, true);

  // Front fascia banner: HANGGAR ERBEA-01
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(7.9, 1.15, 0.22)), m.darkCore, hCX, 5.65, 62.58, 0, 0, 0, true, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.PlaneGeometry(7.5, 0.96)), m.signHanggarBanner, hCX, 5.65, 62.46, 0, Math.PI, 0, false, false);
  // Side caution vertical chevrons beside gate
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.32, 4.5, 0.08)), m.hazardStripe, 23.72, 2.4, 62.66, 0, 0, 0, false, true);
  addPart(hanggarShellGroup, trackGeo(new THREE.BoxGeometry(0.32, 4.5, 0.08)), m.hazardStripe, 34.68, 2.4, 62.66, 0, 0, 0, false, true);

  // --- 4 & 11. PINTU HANGGAR OTOMATIS GANDA (Animated Sliding Blast Doors) ---
  const hanggarDoorsGroup = new THREE.Group();
  hanggarDoorsGroup.name = 'PintuOtomatisHanggar';

  const doorGateLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const buildDoorLeaf = (name: string, isLeft: boolean): THREE.Group => {
    const leaf = new THREE.Group();
    leaf.name = name;
    // Main 5.45m W × 4.52m H × 0.22m D door leaf
    addPart(leaf, trackGeo(new THREE.BoxGeometry(5.42, 4.52, 0.18)), m.titaniumPanel, 0, 2.38, 0, 0, 0, 0, true, true);
    // Steel structural perimeter frame
    addPart(leaf, trackGeo(new THREE.BoxGeometry(5.48, 0.18, 0.24)), m.gunmetalBeam, 0, 4.6, 0, 0, 0, 0, true, true);
    addPart(leaf, trackGeo(new THREE.BoxGeometry(5.48, 0.42, 0.23)), m.hazardStripe, 0, 0.32, 0, 0, 0, 0, true, true);
    const edgeX = isLeft ? 2.66 : -2.66;
    addPart(leaf, trackGeo(new THREE.BoxGeometry(0.16, 4.55, 0.24)), m.safetyYellow, edgeX, 2.38, 0, 0, 0, 0, true, true);
    // Horizontal reinforcement ribs
    [1.45, 2.45, 3.45].forEach((ry) => {
      addPart(leaf, trackGeo(new THREE.BoxGeometry(5.1, 0.1, 0.22)), m.gunmetalBeam, 0, ry, 0, 0, 0, 0, true, true);
    });
    // Observation glass slit windows
    ([-1.35, 1.35] as const).forEach((wx) => {
      addPart(leaf, trackGeo(new THREE.BoxGeometry(1.15, 0.56, 0.22)), m.towerGlass, wx, 2.95, 0, 0, 0, 0, false, false);
    });
    // Overhead rail roller bogies
    ([-1.8, 1.8] as const).forEach((rx) => {
      addPart(leaf, trackGeo(new THREE.BoxGeometry(0.45, 0.26, 0.3)), m.darkCore, rx, 4.74, 0, 0, 0, 0, true, true);
    });
    return leaf;
  };

  const doorLeft = buildDoorLeaf('PintuHanggarKiri', true);
  doorLeft.position.set(26.49, 0, 62.54);
  hanggarDoorsGroup.add(doorLeft);

  const doorRight = buildDoorLeaf('PintuHanggarKanan', false);
  doorRight.position.set(31.91, 0, 62.54);
  hanggarDoorsGroup.add(doorRight);

  // Automatic gate proximity sensors & gate status beacons
  ([23.4, 35.0] as const).forEach((sx) => {
    addPart(hanggarDoorsGroup, trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 10)), m.safetyYellow, sx, 0.74, 62.05, 0, 0, 0, true, true);
    addPart(hanggarDoorsGroup, trackGeo(new THREE.BoxGeometry(0.18, 0.22, 0.18)), m.darkCore, sx, 1.38, 62.05, 0, 0, 0, true, true);
    addPart(hanggarDoorsGroup, trackGeo(new THREE.SphereGeometry(0.07, 10, 8)), doorGateLightMat, sx, 1.54, 62.05, 0, 0, 0, false, false);
  });
  // Overhead ultrasonic gate sensor dome
  addPart(hanggarDoorsGroup, trackGeo(new THREE.BoxGeometry(0.65, 0.18, 0.26)), m.darkCore, hCX, 4.92, 62.28, 0, 0, 0, true, true);
  addPart(hanggarDoorsGroup, trackGeo(new THREE.BoxGeometry(0.28, 0.08, 0.12)), doorGateLightMat, hCX, 4.92, 62.14, 0, 0, 0, false, false);

  // -------------------------------------------------------------------------
  // 6. MENARA PENGAWAS DENGAN RUANG KACA (Center x = 5.4, z = 70.5)
  // -------------------------------------------------------------------------
  const towerFrameGroup = new THREE.Group();
  towerFrameGroup.name = 'MenaraPengawasRangka';
  towerFrameGroup.position.set(5.4, 0, 70.5);

  const towerDeckGroup = new THREE.Group();
  towerDeckGroup.name = 'MenaraPengawasRuangKaca';
  towerDeckGroup.position.set(5.4, 0, 70.5);

  // Concrete base pedestal
  addPart(towerFrameGroup, trackGeo(new THREE.BoxGeometry(3.2, 0.42, 3.2)), m.concreteBlock, 0, 0.22, 0, 0, 0, 0, true, true);
  addPart(towerFrameGroup, trackGeo(new THREE.BoxGeometry(3.35, 0.12, 3.35)), m.hazardStripe, 0, 0.15, 0, 0, 0, 0, false, true);

  // 4-leg tapered gunmetal steel lattice shaft rising to deck y = 6.75m
  const legBot = 1.18;
  const legTop = 0.88;
  const deckY = 6.75;
  const legCorners: Array<[number, number]> = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  legCorners.forEach(([sx, sz]) => {
    addBeamBetween(towerFrameGroup, unitBox, m.gunmetalBeam, sx * legBot, 0.4, sz * legBot, sx * legTop, deckY, sz * legTop, 0.18);
  });
  // Horizontal & diagonal X-bracing tiers (3 levels)
  const tiers = [0.4, 2.5, 4.6, deckY];
  for (let ti = 0; ti < tiers.length - 1; ti++) {
    const y0 = tiers[ti];
    const y1 = tiers[ti + 1];
    const f0 = (y0 - 0.4) / (deckY - 0.4);
    const f1 = (y1 - 0.4) / (deckY - 0.4);
    const r0 = THREE.MathUtils.lerp(legBot, legTop, f0);
    const r1 = THREE.MathUtils.lerp(legBot, legTop, f1);
    for (let ci = 0; ci < 4; ci++) {
      const [ax, az] = legCorners[ci];
      const [bx, bz] = legCorners[(ci + 1) % 4];
      addBeamBetween(towerFrameGroup, unitBox, m.gunmetalBeam, ax * r1, y1, az * r1, bx * r1, y1, bz * r1, 0.1);
      addBeamBetween(towerFrameGroup, unitBox, m.gunmetalBeam, ax * r0, y0, az * r0, bx * r1, y1, bz * r1, 0.065);
      addBeamBetween(towerFrameGroup, unitBox, m.gunmetalBeam, bx * r0, y0, bz * r0, ax * r1, y1, az * r1, 0.065);
    }
  }

  // External yellow steel safety ladder on North side (-Z) facing apron
  ([-0.24, 0.24] as const).forEach((lx) => {
    addBeamBetween(towerFrameGroup, unitCyl, m.safetyYellow, lx, 0.2, -1.26, lx, deckY + 0.35, -1.26, 0.055);
  });
  for (let ry = 0.55; ry <= deckY + 0.1; ry += 0.38) {
    addBeamBetween(towerFrameGroup, unitCyl, m.chromeTrim, -0.24, ry, -1.26, 0.24, ry, -1.26, 0.032);
  }

  // Observation Deck Platform + Perimeter Safety Railings (Stage 3)
  addPart(towerDeckGroup, trackGeo(new THREE.BoxGeometry(4.1, 0.26, 4.1)), m.gunmetalBeam, 0, deckY, 0, 0, 0, 0, true, true);
  const railH = 0.92;
  const railOff = 1.96;
  ([
    [-railOff, -railOff, railOff, -railOff],
    [railOff, -railOff, railOff, railOff],
    [railOff, railOff, -railOff, railOff],
    [-railOff, railOff, -railOff, -railOff],
  ] as const).forEach(([x1, z1, x2, z2]) => {
    addBeamBetween(towerDeckGroup, unitCyl, m.safetyYellow, x1, deckY + railH, z1, x2, deckY + railH, z2, 0.045);
    addBeamBetween(towerDeckGroup, unitCyl, m.gunmetalBeam, x1, deckY + railH * 0.5, z1, x2, deckY + railH * 0.5, z2, 0.032);
  });
  legCorners.forEach(([sx, sz]) => {
    addPart(towerDeckGroup, trackGeo(new THREE.BoxGeometry(0.08, railH, 0.08)), m.safetyYellow, sx * railOff, deckY + railH * 0.5, sz * railOff, 0, 0, 0, true, true);
  });

  // Flared Observation Glass Cabin (floor 6.88 -> ceiling 9.05)
  const cabFloorY = deckY + 0.14;
  const cabHeight = 2.18;
  // Lower opaque titanium sill waist
  addPart(towerDeckGroup, trackGeo(new THREE.BoxGeometry(2.95, 0.72, 2.95)), m.titaniumPanel, 0, cabFloorY + 0.36, 0, 0, 0, 0, true, true);
  // Corner angled steel mullions
  legCorners.forEach(([sx, sz]) => {
    addBeamBetween(towerDeckGroup, unitBox, m.gunmetalBeam, sx * 1.44, cabFloorY + 0.68, sz * 1.44, sx * 1.68, cabFloorY + cabHeight, sz * 1.68, 0.12);
  });
  // 4 outward-tilted anti-glare glass panes
  const glassPaneGeo = trackGeo(new THREE.PlaneGeometry(3.02, 1.46));
  const tilt = 0.15;
  addPart(towerDeckGroup, glassPaneGeo, m.towerGlass, 0, cabFloorY + 1.42, -1.55, -tilt, Math.PI, 0, false, false);
  addPart(towerDeckGroup, glassPaneGeo, m.towerGlass, 0, cabFloorY + 1.42, 1.55, -tilt, 0, 0, false, false);
  addPart(towerDeckGroup, glassPaneGeo, m.towerGlass, 1.55, cabFloorY + 1.42, 0, -tilt, Math.PI / 2, 0, false, false);
  addPart(towerDeckGroup, glassPaneGeo, m.towerGlass, -1.55, cabFloorY + 1.42, 0, -tilt, -Math.PI / 2, 0, false, false);

  // Inside Glass Deck: Curved Control Console + Glowing Radar HUD Screens + Operator Chair
  addPart(towerDeckGroup, trackGeo(new THREE.BoxGeometry(1.75, 0.68, 0.62)), m.darkCore, 0, cabFloorY + 0.36, -0.78, 0, 0, 0, true, true);
  ([-0.48, 0, 0.48] as const).forEach((mx, idx) => {
    const mon = addPart(towerDeckGroup, trackGeo(new THREE.BoxGeometry(0.42, 0.3, 0.05)), m.darkCore, mx, cabFloorY + 0.88, -0.82, -0.22, (idx - 1) * -0.18, 0, false, false);
    mon.add(new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.36, 0.24)), m.hudScreenCyan));
    mon.children[mon.children.length - 1].position.z = 0.028;
  });
  addPart(towerDeckGroup, trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12)), m.industrialOrange, 0, cabFloorY + 0.46, 0.12, 0, 0, 0, false, true);
  addPart(towerDeckGroup, trackGeo(new THREE.BoxGeometry(0.42, 0.48, 0.08)), m.industrialOrange, 0, cabFloorY + 0.72, 0.32, 0, 0, 0, false, true);

  // Tower Roof Cap & Aviation Mast
  const roofY = cabFloorY + cabHeight;
  addPart(towerDeckGroup, trackGeo(new THREE.BoxGeometry(3.85, 0.24, 3.85)), m.gunmetalBeam, 0, roofY + 0.12, 0, 0, 0, 0, true, true);
  addPart(towerDeckGroup, trackGeo(new THREE.BoxGeometry(3.55, 0.12, 3.55)), m.chromeTrim, 0, roofY + 0.28, 0, 0, 0, 0, true, true);

  // Rotating Radar Dish assembly
  const radarDish = new THREE.Group();
  radarDish.name = 'RadarMenara';
  radarDish.position.set(0.65, roofY + 0.35, -0.45);
  addPart(radarDish, trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.68, 10)), m.gunmetalBeam, 0, 0.34, 0, 0, 0, 0, true, true);
  addPart(radarDish, trackGeo(new THREE.BoxGeometry(1.45, 0.36, 0.12)), m.chromeTrim, 0, 0.74, 0, 0.18, 0, 0, true, true);
  addPart(radarDish, trackGeo(new THREE.BoxGeometry(1.48, 0.08, 0.14)), m.safetyYellow, 0, 0.94, 0, 0.18, 0, 0, false, false);
  towerDeckGroup.add(radarDish);

  // Aviation Mast & Blinking Red Beacon
  addPart(towerDeckGroup, trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 1.95, 8)), m.chromeTrim, -0.65, roofY + 1.25, 0.5, 0, 0, 0, true, false);
  const beaconBulb = addPart(towerDeckGroup, trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), m.beaconRed, -0.65, roofY + 2.28, 0.5, 0, 0, 0, false, false);
  const beaconHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: m.glowHaloTex,
      color: 0xff4d4d,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const beaconHalo = new THREE.Sprite(beaconHaloMat);
  beaconHalo.scale.set(1.65, 1.65, 1);
  beaconHalo.position.set(-0.65, roofY + 2.28, 0.5);
  towerDeckGroup.add(beaconHalo);

  // -------------------------------------------------------------------------
  // 8. RUANG PERBAIKAN PESAWAT (Center x = 36.0, z = 56.8, 7.2m × 6.0m)
  // -------------------------------------------------------------------------
  const repairFrameGroup = new THREE.Group();
  repairFrameGroup.name = 'RuangPerbaikanRangka';
  repairFrameGroup.position.set(36.0, 0, 56.8);

  const repairEquipGroup = new THREE.Group();
  repairEquipGroup.name = 'RuangPerbaikanPeralatan';
  repairEquipGroup.position.set(36.0, 0, 56.8);

  // Slightly raised workpad slab (y = 0.125)
  addPart(repairFrameGroup, trackGeo(new THREE.BoxGeometry(7.2, 0.08, 6.0)), m.concreteBlock, 0, 0.085, 0, 0, 0, 0, false, true);
  // Four corner posts + roof truss canopy (facing West -X toward PAD-01)
  const rCols: Array<[number, number, number]> = [
    [-3.35, -2.75, 4.1],
    [-3.35, 2.75, 4.1],
    [3.35, -2.75, 3.65],
    [3.35, 2.75, 3.65],
  ];
  rCols.forEach(([rx, rz, rh]) => {
    addPart(repairFrameGroup, trackGeo(new THREE.BoxGeometry(0.24, rh, 0.24)), m.gunmetalBeam, rx, 0.12 + rh * 0.5, rz, 0, 0, 0, true, true);
  });
  addBeamBetween(repairFrameGroup, unitBox, m.gunmetalBeam, -3.45, 4.1, -2.75, 3.45, 3.65, -2.75, 0.18);
  addBeamBetween(repairFrameGroup, unitBox, m.gunmetalBeam, -3.45, 4.1, 2.75, 3.45, 3.65, 2.75, 0.18);
  addBeamBetween(repairFrameGroup, unitBox, m.gunmetalBeam, -3.45, 4.1, 0, 3.45, 3.65, 0, 0.14);

  // Yellow Overhead Gantry Hoist Beam + Chain Block
  addPart(repairFrameGroup, trackGeo(new THREE.BoxGeometry(0.22, 0.28, 5.8)), m.safetyYellow, -1.1, 3.68, 0, 0, 0, 0, true, true);
  addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(0.46, 0.36, 0.42)), m.industrialOrange, -1.1, 3.45, 0.35, 0, 0, 0, true, true);
  addPart(repairEquipGroup, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8)), m.chromeTrim, -1.1, 2.65, 0.35, 0, 0, 0, true, false);
  addPart(repairEquipGroup, trackGeo(new THREE.TorusGeometry(0.11, 0.03, 8, 14, Math.PI * 1.4)), m.safetyYellow, -1.1, 1.95, 0.35, 0, 0, Math.PI * 0.8, true, false);

  // Sloped titanium roof + back East shielding wall (Stage 3)
  addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(7.5, 0.1, 6.4)), m.titaniumPanel, 0, 3.96, 0, 0, 0, -0.068, true, true);
  addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(0.14, 3.55, 5.6)), m.titaniumPanel, 3.38, 1.88, 0, 0, 0, 0, true, true);
  addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(0.16, 0.16, 5.6)), m.hazardStripe, 3.32, 0.45, 0, 0, 0, 0, false, true);

  // Steel Repair Workbench + Diagnostic Screen + Parts Shelf + Pressurized Tanks
  addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(1.15, 0.88, 3.2)), m.gunmetalBeam, 2.55, 0.56, -0.95, 0, 0, 0, true, true);
  addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(1.22, 0.08, 3.28)), m.timberPallet, 2.55, 1.02, -0.95, 0, 0, 0, true, true);
  // Diagnostic telemetry screen on bench
  const diagBox = addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(0.12, 0.58, 0.92)), m.darkCore, 2.75, 1.42, -1.55, 0, -0.25, 0, true, false);
  const diagFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.8, 0.48)), m.hudScreenCyan);
  diagFace.rotation.y = -Math.PI / 2;
  diagFace.position.x = -0.065;
  diagBox.add(diagFace);
  // Parts shelf on South-East corner
  addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(0.85, 2.1, 1.55)), m.gunmetalBeam, 2.68, 1.18, 1.75, 0, 0, 0, true, true);
  [0.65, 1.3, 1.95].forEach((sy) => {
    addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(0.75, 0.28, 0.42)), m.industrialOrange, 2.65, sy, 1.4, 0, 0, 0, true, true);
    addPart(repairEquipGroup, trackGeo(new THREE.BoxGeometry(0.75, 0.24, 0.42)), m.safetyYellow, 2.65, sy, 2.05, 0, 0, 0, true, true);
  });
  // Pressurized gas/fuel cylinders
  ([-1.8, -1.35] as const).forEach((cz, idx) => {
    addPart(
      repairEquipGroup,
      trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 1.45, 12)),
      idx === 0 ? m.copperAccent : m.industrialOrange,
      2.65,
      0.86,
      2.48 + (cz + 1.8) * 0.8,
      0,
      0,
      0,
      true,
      true,
    );
  });

  // -------------------------------------------------------------------------
  // 9. PAPAN NAMA MONUMEN: "PANGKALAN ERBEA" (at x = 14.2, z = 49.4)
  // -------------------------------------------------------------------------
  const papanNamaGroup = new THREE.Group();
  papanNamaGroup.name = 'PapanNamaPangkalanErbea';
  papanNamaGroup.position.set(14.2, 0, 49.4);
  papanNamaGroup.rotation.y = 0.28; // Angled welcoming incoming view from bridge!

  // Concrete pedestal base
  addPart(papanNamaGroup, trackGeo(new THREE.BoxGeometry(4.2, 0.56, 0.95)), m.concreteBlock, 0, 0.28, 0, 0, 0, 0, true, true);
  addPart(papanNamaGroup, trackGeo(new THREE.BoxGeometry(4.32, 0.12, 1.05)), m.hazardStripe, 0, 0.16, 0, 0, 0, 0, false, true);
  // Twin steel pylons + diagonal copper braces
  ([-1.65, 1.65] as const).forEach((px) => {
    addPart(papanNamaGroup, trackGeo(new THREE.BoxGeometry(0.24, 2.75, 0.28)), m.gunmetalBeam, px, 1.65, 0, 0, 0, 0, true, true);
    addPart(papanNamaGroup, trackGeo(new THREE.BoxGeometry(0.08, 2.8, 0.32)), m.chromeTrim, px, 1.65, 0, 0, 0, 0, false, true);
  });
  // Main sign cabinet + front & back faces reading PANGKALAN ERBEA
  addPart(papanNamaGroup, trackGeo(new THREE.BoxGeometry(3.92, 1.28, 0.24)), m.darkCore, 0, 2.38, 0, 0, 0, 0, true, true);
  addPart(papanNamaGroup, trackGeo(new THREE.PlaneGeometry(3.72, 1.12)), m.signPangkalanErbea, 0, 2.38, -0.125, 0, Math.PI, 0, false, false);
  addPart(papanNamaGroup, trackGeo(new THREE.PlaneGeometry(3.72, 1.12)), m.signPangkalanErbea, 0, 2.38, 0.125, 0, 0, 0, false, false);
  // Top canopy light bar
  addPart(papanNamaGroup, trackGeo(new THREE.BoxGeometry(4.08, 0.1, 0.48)), m.gunmetalBeam, 0, 3.06, 0, 0, 0, 0, true, true);
  addPart(papanNamaGroup, trackGeo(new THREE.BoxGeometry(3.6, 0.05, 0.1)), m.runwayLightCyan, 0, 2.99, -0.18, 0, 0, 0, false, false);

  // -------------------------------------------------------------------------
  // POINT LIGHTS (Clean budget: <= 3 local point lights, disabled in SoftwareGL)
  // -------------------------------------------------------------------------
  let hangarWorkLight: { intensity: number } | null = null;
  let repairWorkLight: { intensity: number } | null = null;
  let towerDeskLight: { intensity: number } | null = null;
  if (!isSoftwareGl) {
    if (lightPool) {
      hangarWorkLight = lightPool.register(hanggarFrameGroup, 0xe0f2fe, 0.4, 24, 1.6, hCX, 4.35, 70.0);
      repairWorkLight = lightPool.register(repairEquipGroup, 0xfef3c7, 0.3, 14, 1.8, 0, 3.3, 0);
      towerDeskLight = lightPool.register(towerDeckGroup, 0x7dd3fc, 0.25, 10, 1.8, 0, cabFloorY + 1.65, -0.2);
    } else {
      const hwl = new THREE.PointLight(0xe0f2fe, 0.4, 24, 1.6);
      hwl.position.set(hCX, 4.35, 70.0);
      hanggarFrameGroup.add(hwl);
      hangarWorkLight = hwl;

      const rwl = new THREE.PointLight(0xfef3c7, 0.3, 14, 1.8);
      rwl.position.set(0, 3.3, 0);
      repairEquipGroup.add(rwl);
      repairWorkLight = rwl;

      const tdl = new THREE.PointLight(0x7dd3fc, 0.25, 10, 1.8);
      tdl.position.set(0, cabFloorY + 1.65, -0.2);
      towerDeckGroup.add(tdl);
      towerDeskLight = tdl;
    }
  }

  // -------------------------------------------------------------------------
  // COLLIDERS (Exact AABBs matching built walls & structures)
  // -------------------------------------------------------------------------
  const staticColliders: Aabb[] = [
    // Hangar East Wall
    { minX: 36.1, maxX: 36.65, minZ: 62.65, maxZ: 77.45, label: 'Dinding Timur Hanggar' },
    // Hangar Back Wall
    { minX: 21.9, maxX: 36.55, minZ: 77.0, maxZ: 77.55, label: 'Dinding Belakang Hanggar' },
    // Hangar West Wall (leaving z = 68.3..69.7 open for side personnel door)
    { minX: 21.85, maxX: 22.35, minZ: 62.65, maxZ: 68.3, label: 'Dinding Barat Hanggar (Depan)' },
    { minX: 21.85, maxX: 22.35, minZ: 69.7, maxZ: 77.45, label: 'Dinding Barat Hanggar (Belakang)' },
    // Hangar Front Portal Wing Walls (leaving 23.9..34.5 wide open for blast gate!)
    { minX: 21.9, maxX: 23.9, minZ: 62.45, maxZ: 63.05, label: 'Sayap Gerbang Kiri Hanggar' },
    { minX: 34.5, maxX: 36.5, minZ: 62.45, maxZ: 63.05, label: 'Sayap Gerbang Kanan Hanggar' },
    // Outboard rail posts
    { minX: 18.2, maxX: 18.7, minZ: 62.3, maxZ: 62.8, label: 'Tiang Rel Hanggar Kiri' },
    { minX: 39.7, maxX: 40.2, minZ: 62.3, maxZ: 62.8, label: 'Tiang Rel Hanggar Kanan' },
    // Menara Pengawas base pedestal (5.4, 70.5)
    { minX: 3.7, maxX: 7.1, minZ: 68.8, maxZ: 72.2, label: 'Menara Pengawas' },
    // Ruang Perbaikan back wall & workbench (36.0, 56.8)
    { minX: 39.15, maxX: 39.65, minZ: 53.9, maxZ: 59.7, label: 'Dinding Ruang Perbaikan' },
    { minX: 37.95, maxX: 39.15, minZ: 54.2, maxZ: 59.4, label: 'Meja Kerja & Rak Perbaikan' },
    { minX: 32.45, maxX: 32.9, minZ: 53.85, maxZ: 54.3, label: 'Tiang Depan Perbaikan Utara' },
    { minX: 32.45, maxX: 32.9, minZ: 59.3, maxZ: 59.75, label: 'Tiang Depan Perbaikan Selatan' },
    // Papan Nama PANGKALAN ERBEA monument (14.2, 49.4)
    { minX: 12.1, maxX: 16.3, minZ: 48.55, maxZ: 50.25, label: 'Papan Nama PANGKALAN ERBEA' },
  ];

  const hangarDoorCollider: Aabb = {
    minX: 23.9,
    maxX: 34.5,
    minZ: 62.35,
    maxZ: 62.75,
    label: 'Pintu Otomatis Hanggar ERBEA',
  };

  return {
    tanahLapangGroup,
    constructionStakesGroup,
    landasanGroup,
    hanggarFrameGroup,
    hanggarShellGroup,
    hanggarDoorsGroup,
    towerFrameGroup,
    towerDeckGroup,
    repairFrameGroup,
    repairEquipGroup,
    papanNamaGroup,
    doorLeft,
    doorRight,
    doorGateLightMat,
    radarDish,
    beaconBulb,
    beaconHalo,
    hangarWorkLight,
    repairWorkLight,
    towerDeskLight,
    staticColliders,
    hangarDoorCollider,
  };
}
