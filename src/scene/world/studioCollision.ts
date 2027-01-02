export type DoorId = 'front' | 'bedroom' | 'toilet';

export interface Aabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export interface DoorMeta {
  id: DoorId;
  label: string;
  centerX: number;
  centerZ: number;
  collider: Aabb;
}

/** House origin in unified Studio Desa & Sawah world coordinates */
const HX = 17.8;
const HZ = -2.5;
const toW = (lx: number, lz: number): [number, number] => [HX + lx, HZ + lz];

const wallBox = (lx1: number, lx2: number, lz1: number, lz2: number): Aabb => {
  const [x1, z1] = toW(Math.min(lx1, lx2), Math.min(lz1, lz2));
  const [x2, z2] = toW(Math.max(lx1, lx2), Math.max(lz1, lz2));
  return { minX: x1, maxX: x2, minZ: z1, maxZ: z2 };
};

/** Interactive doors in Rumah Desa Besar — block passage when closed! */
export const STUDIO_DOORS: DoorMeta[] = [
  {
    id: 'front',
    label: 'Pintu Utama',
    centerX: HX + 3.5,
    centerZ: HZ + 5.3,
    collider: wallBox(2.2, 4.8, 5.05, 5.55),
  },
  {
    id: 'bedroom',
    label: 'Pintu Kamar Tidur',
    centerX: HX + 0.7,
    centerZ: HZ - 0.5,
    collider: wallBox(0.2, 1.2, -0.7, -0.3),
  },
  {
    id: 'toilet',
    label: 'Pintu Toilet',
    centerX: HX - 6.0,
    centerZ: HZ - 0.5,
    collider: wallBox(-6.5, -5.5, -0.7, -0.3),
  },
];

/** Exact solid walls, partitions, furniture, porch posts & village fence AABBs */
const STATIC_COLLIDERS: Aabb[] = [
  // --- Rumah Desa Besar Exterior Walls ---
  wallBox(-7.15, 7.15, -5.45, -5.15), // North back wall
  wallBox(-7.15, -6.85, -5.45, 5.45), // West wall
  wallBox(6.85, 7.15, -5.45, 5.45), // East wall
  wallBox(-7.15, 2.2, 5.15, 5.45), // South wall (left of front door)
  wallBox(4.8, 7.15, 5.15, 5.45), // South wall (right of front door)

  // --- Interior Partitions (leaving real doors & Ruang Makan wide arch open!) ---
  wallBox(-7.0, -6.5, -0.65, -0.35), // West of Toilet door
  wallBox(-5.5, 0.2, -0.65, -0.35), // TV Showcase wall
  wallBox(1.2, 1.8, -0.65, -0.35), // Pillar between Kamar Tidur & Arch
  wallBox(5.6, 7.0, -0.65, -0.35), // East of Ruang Makan arch
  wallBox(-3.75, -3.45, -5.3, -0.5), // Toilet | Kamar Tidur wall
  wallBox(1.25, 1.55, -5.3, -0.5), // Kamar Tidur | Ruang Makan wall

  // --- Interior Furniture (prevents clipping right through sofa/table/bed/kloset) ---
  wallBox(-3.8, -1.1, 2.9, 3.85), // Living sofa
  wallBox(-3.18, -1.72, 1.48, 2.22), // Coffee table
  wallBox(-5.52, -4.58, 1.78, 2.72), // Armchair
  wallBox(-4.62, -1.48, -0.45, 0.22), // TV credenza + twin sound towers
  wallBox(3.26, 5.14, -3.38, -2.42), // Dining table
  wallBox(1.62, 2.26, -3.96, -2.24), // Dining sideboard
  wallBox(-2.22, -0.28, -4.68, -2.55), // Double bed
  wallBox(-2.98, -2.32, -4.64, -4.08), // Nightstand
  wallBox(0.55, 1.25, -4.3, -2.7), // Wardrobe
  wallBox(-6.62, -5.72, -3.52, -2.78), // Kloset duduk
  wallBox(-4.68, -3.98, -2.98, -2.12), // Wastafel
  wallBox(-6.78, -5.72, -4.98, -4.12), // Bak mandi

  // --- Front Porch Pillars & Bench ---
  wallBox(-6.72, -6.28, 6.68, 7.12),
  wallBox(-2.42, -1.98, 6.68, 7.12),
  wallBox(1.98, 2.42, 6.68, 7.12),
  wallBox(6.28, 6.72, 6.68, 7.12),
  wallBox(-5.2, -3.5, 5.92, 6.48), // Porch bench

  // --- Low Bamboo Yard Fence (x = 8.2, z = 5.4..8.4) ---
  { minX: 7.95, maxX: 8.45, minZ: 5.4, maxZ: 8.4 },

  // --- Exterior Yard Lamp Posts (front, sides, back of Rumah Desa Besar) ---
  { minX: 13.55, maxX: 14.05, minZ: 6.85, maxZ: 7.35 },
  { minX: 23.55, maxX: 24.05, minZ: 6.85, maxZ: 7.35 },
  { minX: 8.95, maxX: 9.45, minZ: -1.85, maxZ: -1.35 },
  { minX: 26.65, maxX: 27.15, minZ: -0.65, maxZ: -0.15 },
  { minX: 13.95, maxX: 14.45, minZ: -8.4, maxZ: -7.9 },
  { minX: 22.35, maxX: 22.85, minZ: -8.4, maxZ: -7.9 },

  // --- Rumah Desa Besar Added Appliances (Kulkas, Mesin Cuci, Tempat Jemur Baju) ---
  wallBox(5.92, 6.72, -5.06, -4.3), // Kulkas (Ruang Makan NE corner)
  wallBox(-4.52, -3.84, -1.68, -0.96), // Mesin Cuci (Toilet east wall)
  wallBox(8.8, 10.8, -4.3, -3.3), // Tempat Jemur Baju (east-back yard)
];

/** Center X of main winding Pematang footpath as a function of Z */
export function getPematangCenterX(z: number): number {
  if (z >= 0) {
    return THREE_LERP(0.0, -0.22, Math.min(1, z / 16));
  }
  if (z >= -7.5) {
    return THREE_LERP(0.0, 0.24, Math.min(1, Math.abs(z) / 7.5));
  }
  if (z >= -16) {
    return THREE_LERP(0.24, -0.35, Math.min(1, (Math.abs(z) - 7.5) / 8.5));
  }
  return THREE_LERP(-0.35, 0.6, Math.min(1, (Math.abs(z) - 16) / 24));
}

function THREE_LERP(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

/** Meandering river & north fork anchors [x, z, halfWidth] wrapping logically from waterfall around the entire village */
export const MAIN_RIVER_ANCHORS: ReadonlyArray<[number, number, number]> = [
  [12.0, -65.5, 2.85],  // Waterfall plunge pool outflow
  [25.0, -61.8, 2.25],  // NE bend behind sawah
  [41.0, -82.0, 2.45],  // Wide north S-bend behind Rumah Bayu estate
  [66.0, -76.0, 2.35],  // Sweeping behind Studio ERBEA & parking plaza
  [80.0, -56.0, 2.2],   // NE outer bend
  [75.5, -26.0, 2.4],   // Outer meander east of kebun
  [70.2, -10.5, 2.05],  // Inward meander east of kebun
  [75.8, 7.5, 2.35],    // Outer meander east of Kebun Jagung
  [69.5, 23.0, 2.25],   // Winding east of kandang
  [58.5, 35.5, 2.45],   // SE turn westward
  [42.5, 42.2, 2.55],   // Wide southern meander
  [30.5, 37.8, 2.15],   // Approach curve to village road bridge
  [21.2, 40.5, 2.25],   // Under Jembatan Jalan Keluar Desa
  [10.0, 35.5, 2.35],   // South of village yard & irrigation outfall
  [-7.5, 31.4, 2.15],   // South of sawah hijau
  [-27.5, 35.5, 2.55],  // Wide SW meander
  [-48.5, 30.2, 2.35],  // SW bend
  [-81.5, 25.0, 2.3],   // Wide west bend behind Rumah Cek Dan parking plaza
  [-85.0, 7.0, 2.4],    // West meander clear of Rumah Cek Dan, Dek Dun & Budi
  [-80.0, -14.0, 2.2],  // Inward west bend & Telaga drain confluence
  [-67.2, -33.0, 2.45], // Outer west bend
  [-62.5, -51.5, 2.25], // Approaching NW confluence
  [-54.0, -62.5, 2.55], // NW confluence with north fork
  [-71.5, -68.5, 2.75], // Downstream outflow
  [-92.0, -73.0, 2.9],
  [-118.0, -82.0, 3.1], // Disappearing into western valley hills
];

export const NORTH_FORK_ANCHORS: ReadonlyArray<[number, number, number]> = [
  [12.0, -65.5, 2.1],   // Waterfall plunge pool west spillway
  [3.0, -61.8, 1.85],   // Flowing toward irrigation weir
  [-3.2, -62.0, 1.9],   // Bendungan Pintu Air Irigasi Utara
  [-12.5, -65.0, 2.05], // Meander north of sawah menguning
  [-27.5, -61.6, 1.8],  // Winding near north tanggul
  [-41.5, -64.4, 2.0],  // NW S-bend
  [-54.0, -62.5, 2.15], // Rejoining main river outflow
];

interface RiverSeg {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  aw: number;
  bw: number;
  abx: number;
  abz: number;
  lenSq: number;
}

function sampleCatmullSegs(anchors: ReadonlyArray<[number, number, number]>, stepsPerSpan = 8): RiverSeg[] {
  const pts: Array<[number, number, number]> = [];
  const n = anchors.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = anchors[Math.max(0, i - 1)];
    const p1 = anchors[i];
    const p2 = anchors[i + 1];
    const p3 = anchors[Math.min(n - 1, i + 2)];
    for (let s = 0; s < (i === n - 2 ? stepsPerSpan + 1 : stepsPerSpan); s++) {
      const t = s / stepsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const cm = (v0: number, v1: number, v2: number, v3: number) =>
        0.5 * (2 * v1 + (-v0 + v2) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 + (-v0 + 3 * v1 - 3 * v2 + v3) * t3);
      pts.push([cm(p0[0], p1[0], p2[0], p3[0]), cm(p0[1], p1[1], p2[1], p3[1]), THREE_LERP(p1[2], p2[2], t)]);
    }
  }
  const segs: RiverSeg[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, aw] = pts[i];
    const [bx, bz, bw] = pts[i + 1];
    const abx = bx - ax;
    const abz = bz - az;
    segs.push({ ax, az, bx, bz, aw, bw, abx, abz, lenSq: abx * abx + abz * abz || 1 });
  }
  return segs;
}

const RIVER_SEGS: RiverSeg[] = [...sampleCatmullSegs(MAIN_RIVER_ANCHORS, 6), ...sampleCatmullSegs(NORTH_FORK_ANCHORS, 6)];

/** Returns shortest signed distance to river channel / waterfall plunge pool (< 0 means inside water surface) */
export function getRiverSignedDist(x: number, z: number): number {
  let minSigned = Infinity;
  for (let i = 0; i < RIVER_SEGS.length; i++) {
    const seg = RIVER_SEGS[i];
    let t = ((x - seg.ax) * seg.abx + (z - seg.az) * seg.abz) / seg.lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const cx = seg.ax + seg.abx * t;
    const cz = seg.az + seg.abz * t;
    const hw = seg.aw + (seg.bw - seg.aw) * t;
    const signed = Math.hypot(x - cx, z - cz) - hw;
    if (signed < minSigned) minSigned = signed;
  }

  // Organic non-circular Waterfall Plunge Pool (Lubuk Air Terjun) centered around (12.0, -66.0)
  const pdx = x - 12.0;
  const pdz = z + 66.0;
  const pang = Math.atan2(pdz, pdx);
  const poolRad = 4.1 + 0.72 * Math.cos(pang * 2 + 0.5) + 0.45 * Math.sin(pang * 3 - 0.8);
  const poolSigned = Math.hypot(pdx * 0.92, pdz * 1.08) - poolRad;
  if (poolSigned < minSigned) minSigned = poolSigned;

  return minSigned;
}

/** True if point sits on river bed, plunge pool, or north-center waterfall gorge cliff */
export function isNearRiverOrWaterfall(x: number, z: number, extraMargin = 0): boolean {
  if (getRiverSignedDist(x, z) < extraMargin) return true;
  if (x > 6.5 - extraMargin && x < 17.5 + extraMargin && z > -104.0 - extraMargin && z < -64.5 + extraMargin) {
    return true;
  }
  return false;
}

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

export interface CharacterObstacle {
  id: string;
  x: number;
  y: number;
  z: number;
  r: number;
  height: number;
}

export interface SoilMoundSpec {
  cx: number;
  cz: number;
  halfX: number;
  halfZ: number;
  w: number;
  baseY: number;
  peakY: number;
}

export interface BundBarSpec {
  cx: number;
  cz: number;
  halfLen: number;
  rotY: number; // 0 (N-S along Z) or Math.PI / 2 (E-W along X)
}

export interface SolidSurfaceBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

export interface WaterRibbonSpec {
  segs: Array<{ ax: number; az: number; bx: number; bz: number; abx: number; abz: number; lenSq: number }>;
  halfWidth: number;
}

export interface SawahPlotBounds {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface RockSurfaceSpec {
  x: number;
  z: number;
  r: number;
  topY: number;
}

export interface ClimbableTarget {
  id: string;
  kind: 'roof' | 'tree' | 'palm';
  label: string;
  x: number;
  z: number;
  /** Top walkable Y height at crown/edge */
  topY: number;
  /** Horizontal radius of crown or roof edge reach */
  radius: number;
  /** Optimal X/Z on top to step onto after climbing */
  landX: number;
  landZ: number;
  landY: number;
}

const DYNAMIC_BOX_COLLIDERS: Aabb[] = [];
const DYNAMIC_CIRCLE_COLLIDERS: CircleCollider[] = [];
const SOIL_MOUNDS: SoilMoundSpec[] = [];
const BUND_BARS: BundBarSpec[] = [];
const SOLID_SURFACES: SolidSurfaceBox[] = [];
const WATER_RIBBONS: WaterRibbonSpec[] = [];
const SAWAH_PLOTS: SawahPlotBounds[] = [];
const ROCK_SURFACES: RockSurfaceSpec[] = [];
const STEPPING_STONES: CircleCollider[] = [];
const CLIMBABLE_TARGETS: ClimbableTarget[] = [];
interface PangkalanBoxEntry {
  aabb: Aabb;
  minStage: 0 | 1 | 2 | 3;
  isDoor?: boolean;
}
const PANGKALAN_BOX_COLLIDERS: PangkalanBoxEntry[] = [];
let pangkalanStageState: 0 | 1 | 2 | 3 = 3;
let hangarDoorOpenState = false;

// Live explorer, character & animal circle buffers (zero-GC per frame)
let explorerObstacle: CircleCollider | null = null;
let animalObstacles: CircleCollider[] = [];
let animalObstacleCount = 0;
let characterObstacles: CharacterObstacle[] = [];
let characterObstacleCount = 0;

/** Clears all dynamically registered studio colliders & surface shapes on rebuild/dispose */
export function clearDynamicStudioColliders(): void {
  DYNAMIC_BOX_COLLIDERS.length = 0;
  DYNAMIC_CIRCLE_COLLIDERS.length = 0;
  SOIL_MOUNDS.length = 0;
  BUND_BARS.length = 0;
  SOLID_SURFACES.length = 0;
  WATER_RIBBONS.length = 0;
  SAWAH_PLOTS.length = 0;
  ROCK_SURFACES.length = 0;
  STEPPING_STONES.length = 0;
  CLIMBABLE_TARGETS.length = 0;
  PANGKALAN_BOX_COLLIDERS.length = 0;
  pangkalanStageState = 3;
  hangarDoorOpenState = false;
  explorerObstacle = null;
  animalObstacleCount = 0;
  characterObstacleCount = 0;
}

export function setPangkalanBoxColliders(
  items: ReadonlyArray<{ aabb: Aabb; minStage: 0 | 1 | 2 | 3; isDoor?: boolean }>,
): void {
  PANGKALAN_BOX_COLLIDERS.length = 0;
  for (let i = 0; i < items.length; i++) {
    PANGKALAN_BOX_COLLIDERS.push(items[i]);
  }
}

export function setPangkalanCollisionState(stage: 0 | 1 | 2 | 3, hangarDoorOpen: boolean): void {
  pangkalanStageState = stage;
  hangarDoorOpenState = hangarDoorOpen;
}

export function registerClimbableTargets(items: ReadonlyArray<ClimbableTarget>): void {
  for (let i = 0; i < items.length; i++) {
    CLIMBABLE_TARGETS.push(items[i]);
  }
}

export function findNearestClimbableTarget(x: number, z: number, maxDist = 7.5): ClimbableTarget | null {
  let best: ClimbableTarget | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < CLIMBABLE_TARGETS.length; i++) {
    const t = CLIMBABLE_TARGETS[i];
    const edgeDist = Math.max(0, Math.hypot(x - t.x, z - t.z) - t.radius * 0.55);
    if (edgeDist <= maxDist && edgeDist < bestScore) {
      bestScore = edgeDist;
      best = t;
    }
  }
  return best;
}

export function getClimbableTargets(): ReadonlyArray<ClimbableTarget> {
  return CLIMBABLE_TARGETS;
}

export function registerCircleColliders(items: ReadonlyArray<CircleCollider>): void {
  for (let i = 0; i < items.length; i++) {
    DYNAMIC_CIRCLE_COLLIDERS.push(items[i]);
  }
}

export function registerBoxColliders(items: ReadonlyArray<Aabb>): void {
  for (let i = 0; i < items.length; i++) {
    DYNAMIC_BOX_COLLIDERS.push(items[i]);
  }
}

export function registerSoilMounds(items: ReadonlyArray<SoilMoundSpec>): void {
  for (let i = 0; i < items.length; i++) {
    SOIL_MOUNDS.push(items[i]);
  }
}

export function registerBundBar(cx: number, cz: number, len: number, rotY: number): void {
  BUND_BARS.push({ cx, cz, halfLen: len * 0.5, rotY });
}

export function registerSolidSurfaces(items: ReadonlyArray<SolidSurfaceBox>): void {
  for (let i = 0; i < items.length; i++) {
    SOLID_SURFACES.push(items[i]);
  }
}

export function registerRockSurfaces(items: ReadonlyArray<RockSurfaceSpec>): void {
  for (let i = 0; i < items.length; i++) {
    ROCK_SURFACES.push(items[i]);
  }
}

export function registerSteppingStones(items: ReadonlyArray<CircleCollider>): void {
  for (let i = 0; i < items.length; i++) {
    STEPPING_STONES.push(items[i]);
  }
}

export function registerWaterRibbon(pts: ReadonlyArray<{ x: number; z: number }>, halfWidth: number, segsCount = 24): void {
  if (pts.length < 2) return;
  const n = pts.length;
  const sampled: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const steps = Math.max(4, Math.round(segsCount / Math.max(1, n - 1)));
    for (let s = 0; s < (i === n - 2 ? steps + 1 : steps); s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const cm = (v0: number, v1: number, v2: number, v3: number) =>
        0.5 * (2 * v1 + (-v0 + v2) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 + (-v0 + 3 * v1 - 3 * v2 + v3) * t3);
      sampled.push({ x: cm(p0.x, p1.x, p2.x, p3.x), z: cm(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  const segs: WaterRibbonSpec['segs'] = [];
  for (let i = 0; i < sampled.length - 1; i++) {
    const a = sampled[i];
    const b = sampled[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    segs.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, abx, abz, lenSq: abx * abx + abz * abz || 1 });
  }
  WATER_RIBBONS.push({ segs, halfWidth });
}

export function registerSawahPlots(plots: ReadonlyArray<SawahPlotBounds>): void {
  for (let i = 0; i < plots.length; i++) {
    SAWAH_PLOTS.push(plots[i]);
  }
}

export function setStudioExplorerObstacle(x: number, z: number, r: number): void {
  if (!explorerObstacle) explorerObstacle = { x, z, r };
  else {
    explorerObstacle.x = x;
    explorerObstacle.z = z;
    explorerObstacle.r = r;
  }
}

export function clearStudioExplorerObstacle(): void {
  explorerObstacle = null;
}

export function getStudioExplorerObstacle(): Readonly<CircleCollider> | null {
  return explorerObstacle;
}

export function syncAnimalObstacles(count: number, writeAt: (i: number, out: CircleCollider) => void): void {
  while (animalObstacles.length < count) {
    animalObstacles.push({ x: 0, z: 0, r: 0.5 });
  }
  animalObstacleCount = count;
  for (let i = 0; i < count; i++) {
    writeAt(i, animalObstacles[i]);
  }
}

const BASE_CHARACTER_COLLISION_RADII: Record<string, number> = {
  zezen: 0.5,
  dekdun: 0.52,
  risma: 0.58,
  walimah: 0.58,
  nekdin: 0.6,
  bayu: 0.62,
  budi: 0.63,
  cekdan: 0.62,
  omyek: 0.69,
};

const BASE_CHARACTER_HEIGHTS: Record<string, number> = {
  zezen: 2.38,
  dekdun: 2.55,
  risma: 3.18,
  walimah: 3.05,
  nekdin: 3.18,
  bayu: 3.38,
  budi: 3.36,
  cekdan: 3.32,
  omyek: 3.58,
};

/** Returns shoulder/torso collision radius scaled to current Three.js root scale */
export function getCharacterCollisionRadius(id: string, scale = 0.52): number {
  return (BASE_CHARACTER_COLLISION_RADII[id] ?? 0.62) * scale;
}

/** Returns standing character height scaled to current Three.js root scale */
export function getCharacterCollisionHeight(id: string, scale = 0.52): number {
  return (BASE_CHARACTER_HEIGHTS[id] ?? 3.32) * scale;
}

/** Syncs all currently visible character cylinders into a pooled zero-GC buffer */
export function syncCharacterObstacles(count: number, writeAt: (i: number, out: CharacterObstacle) => void): void {
  while (characterObstacles.length < count) {
    characterObstacles.push({ id: '', x: 0, y: 0, z: 0, r: 0.32, height: 1.75 });
  }
  characterObstacleCount = count;
  for (let i = 0; i < count; i++) {
    writeAt(i, characterObstacles[i]);
  }
}

export function clearCharacterObstacles(): void {
  characterObstacleCount = 0;
}

/** 50%-50% pairwise push-out helper for multiple moving characters/NPCs sharing the same world */
export function resolveCharacterPairOverlaps(
  entities: ReadonlyArray<{ id: string; x: number; y: number; z: number; r: number; height: number }>,
  passes = 2,
  count = entities.length,
): void {
  const n = Math.min(entities.length, count);
  if (n < 2) return;
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < n; i++) {
      const a = entities[i];
      for (let j = i + 1; j < n; j++) {
        const b = entities[j];
        if (a.id === b.id) continue;
        if (a.y >= b.y + b.height - 0.12 || a.y + a.height <= b.y + 0.12) continue;
        const minDist = a.r + b.r;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dSq = dx * dx + dz * dz;
        if (dSq >= minDist * minDist) continue;
        const d = Math.sqrt(dSq);
        const nx = d > 0.0001 ? dx / d : 1;
        const nz = d > 0.0001 ? dz / d : 0;
        const halfPush = (minDist - d) * 0.5;
        a.x -= nx * halfPush;
        a.z -= nz * halfPush;
        b.x += nx * halfPush;
        b.z += nz * halfPush;
      }
    }
  }
}

let terrainSampler: ((x: number, z: number) => number) | null = null;
let elevatedStructureSampler: ((x: number, z: number, curY: number) => number | null) | null = null;

/** Registers unified world ground/hill elevation sampler so free-roam feet follow slopes seamlessly */
export function setStudioTerrainSampler(fn: ((x: number, z: number) => number) | null): void {
  terrainSampler = fn;
}

/** Registers elevated multi-story deck/stair floor sampler (e.g. Rumah Bayu L1/L2, Studio ERBEA deck) */
export function setElevatedStructureSampler(
  fn: ((x: number, z: number, curY: number) => number | null) | null,
): void {
  elevatedStructureSampler = fn;
}

/** Allow free-roam exploration across the full 420×420m world (walls, doors & furniture remain solid) */
export function isOnWalkableGround(x: number, z: number): boolean {
  return Math.abs(x) <= 205 && Math.abs(z + 16) <= 205;
}

/** Signed distance to Telaga Minum Satwa (-28, -8); < 0 means inside pond shoreline */
export function getTelagaSignedDist(x: number, z: number): number {
  const dx = x + 28.0;
  const dz = z + 8.0;
  const ang = Math.atan2(dz, dx);
  const radMod = 1.0 + 0.16 * Math.cos(ang * 2 - 0.5) + 0.1 * Math.sin(ang * 3 + 0.9) + 0.05 * Math.cos(ang * 5);
  const rx = 5.15 * radMod;
  const rz = 4.05 * radMod;
  return Math.hypot(dx / rx, dz / rz) - 1.0;
}

function isInsideWaterRibbon(x: number, z: number, margin = 0.06): boolean {
  for (let r = 0; r < WATER_RIBBONS.length; r++) {
    const rib = WATER_RIBBONS[r];
    const hw = rib.halfWidth + margin;
    const hwSq = hw * hw;
    const segs = rib.segs;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      let t = ((x - seg.ax) * seg.abx + (z - seg.az) * seg.abz) / seg.lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const cx = seg.ax + seg.abx * t;
      const cz = seg.az + seg.abz * t;
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz <= hwSq) return true;
    }
  }
  return false;
}

function sampleSolidDeckOrMoundY(x: number, z: number, baseFallbackY: number): number | null {
  let bestY: number | null = null;

  // 1. Registered raised solid surfaces (culvert wooden planks, nursery bed, goat pen stilt deck)
  for (let i = 0; i < SOLID_SURFACES.length; i++) {
    const s = SOLID_SURFACES[i];
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      if (bestY === null || s.topY > bestY) bestY = s.topY;
    }
  }

  // 2. Kandang Kambing slanted entrance ramp (world x: 44.05..44.95, z: 25.70..27.18)
  if (x >= 44.02 && x <= 44.98 && z >= 25.7 && z <= 27.18) {
    const t = Math.max(0, Math.min(1, (27.18 - z) / (27.18 - 25.7)));
    const rampY = baseFallbackY + t * (0.69 - baseFallbackY);
    if (bestY === null || rampY > bestY) bestY = rampY;
  }

  // 3. Kebun Pertanian raised soil mounds (smooth curved climbable crest up to +0.28m)
  for (let i = 0; i < SOIL_MOUNDS.length; i++) {
    const m = SOIL_MOUNDS[i];
    const adx = Math.abs(x - m.cx);
    const adz = Math.abs(z - m.cz);
    if (adx <= m.halfX + 0.14 && adz <= m.halfZ + 0.14) {
      const endFactor = adx <= m.halfX ? 1.0 : Math.max(0, 1.0 - (adx - m.halfX) / 0.14);
      const u = Math.min(1, adz / (m.halfZ + 0.14));
      const profile = Math.pow(Math.max(0, 1 - u * u), 0.72);
      const moundY = baseFallbackY + (m.peakY - baseFallbackY) * profile * endFactor;
      if (bestY === null || moundY > bestY) bestY = moundY;
    }
  }

  // 4. Tanggul sawah earthen dikes (buildBundBar crest y = 0.235)
  for (let i = 0; i < BUND_BARS.length; i++) {
    const b = BUND_BARS[i];
    const isEW = Math.abs(b.rotY) > 0.75;
    const along = isEW ? Math.abs(x - b.cx) : Math.abs(z - b.cz);
    const across = isEW ? Math.abs(z - b.cz) : Math.abs(x - b.cx);
    if (along <= b.halfLen + 0.08 && across <= 0.68) {
      let dikeY: number;
      if (across <= 0.26) {
        dikeY = 0.235;
      } else if (across <= 0.36) {
        dikeY = THREE_LERP(0.235, 0.185, (across - 0.26) / 0.1);
      } else {
        dikeY = THREE_LERP(0.185, -0.15, (across - 0.36) / 0.32);
      }
      if (bestY === null || dikeY > bestY) bestY = dikeY;
    }
  }

  // 5. Stepping stone discs (dry surface top = 0.16 on Saung walk, 0.035 on yard walk)
  for (let i = 0; i < STEPPING_STONES.length; i++) {
    const st = STEPPING_STONES[i];
    const dx = x - st.x;
    const dz = z - st.z;
    if (dx * dx + dz * dz <= st.r * st.r) {
      const topY = st.x < 0 ? 0.16 : 0.036;
      if (bestY === null || topY > bestY) bestY = topY;
    }
  }

  // 6. Climbable riverbank stones (low stones lift feet cleanly onto stone top)
  for (let i = 0; i < ROCK_SURFACES.length; i++) {
    const rk = ROCK_SURFACES[i];
    const dx = x - rk.x;
    const dz = z - rk.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= rk.r * rk.r) {
      const frac = 1 - Math.sqrt(dSq) / rk.r;
      const rY = baseFallbackY + (rk.topY - baseFallbackY) * Math.sqrt(Math.max(0, frac));
      if (bestY === null || rY > bestY) bestY = rY;
    }
  }

  return bestY;
}

/**
 * Samples walkable height on top of building roofs (Rumah Desa, Saung, Kandang)
 * and tree crowns when the character is high enough to stand on top of them.
 */
function sampleElevatedRoofOrCanopyY(x: number, z: number, curY: number): number | null {
  if (curY < 1.9) return null;
  let bestY: number | null = null;

  // A. Rumah Desa Besar curved terracotta roof (HX = 17.8, HZ = -2.5, roof Z center = -1.65)
  const rhx = x - HX;
  const rhz = z - (HZ + 0.85);
  if (Math.abs(rhx) <= 7.85 && Math.abs(rhz) <= 7.25) {
    // Bezier curve along rhz: x(t) = 6.4 t + 0.8 t^2 = |rhz|
    const az = Math.min(7.2, Math.abs(rhz));
    const t = (-6.4 + Math.sqrt(40.96 + 3.2 * az)) / 1.6;
    const omt = 1 - t;
    const roofY = 3.9 + omt * omt * 3.05 + 2 * omt * t * 1.35 - t * t * 0.1 + 0.11;
    if (curY >= roofY - 1.35 && (bestY === null || roofY > bestY)) {
      bestY = roofY;
    }
  }

  // B. Saung Sawah curved rumbia thatch roof (center -8.4, -1.2, rotY = 0.32)
  {
    const sdx = x + 8.4;
    const sdz = z + 1.2;
    const cs = Math.cos(-0.32);
    const sn = Math.sin(-0.32);
    const slx = sdx * cs - sdz * sn;
    const slz = sdx * sn + sdz * cs;
    if (Math.abs(slx) <= 2.95 && Math.abs(slz) <= 2.68) {
      const az = Math.min(2.65, Math.abs(slz));
      const t = (-2.1 + Math.sqrt(4.41 + 2.2 * az)) / 1.1;
      const omt = 1 - t;
      const roofY = 3.015 + omt * omt * 1.95 + 2 * omt * t * 0.65 - t * t * 0.15 + 0.09;
      if (curY >= roofY - 1.3 && (bestY === null || roofY > bestY)) {
        bestY = roofY;
      }
    }
  }

  // C. Kandang Sapi pitched thatch roof (43.5, 16.0)
  if (Math.abs(x - 43.5) <= 3.55 && Math.abs(z - 16.0) <= 2.75) {
    const u = Math.min(1, Math.abs(x - 43.5) / 3.5);
    const roofY = 4.36 - u * 1.35;
    if (curY >= roofY - 1.3 && (bestY === null || roofY > bestY)) {
      bestY = roofY;
    }
  }

  // D. Kandang Kambing pitched thatch roof (44.5, 24.5)
  if (Math.abs(x - 44.5) <= 2.35 && Math.abs(z - 24.5) <= 1.95) {
    const u = Math.min(1, Math.abs(x - 44.5) / 2.3);
    const roofY = 3.285 - u * 1.05;
    if (curY >= roofY - 1.25 && (bestY === null || roofY > bestY)) {
      bestY = roofY;
    }
  }

  // D2. Pangkalan ERBEA Hangar pitched roof (29.2, 70.0) & Control Tower observation deck roof (5.4, 70.5)
  if (pangkalanStageState >= 3) {
    if (Math.abs(x - 29.2) <= 7.55 && Math.abs(z - 70.0) <= 7.55) {
      const u = Math.min(1, Math.abs(x - 29.2) / 7.35);
      const roofY = 6.72 - u * 1.45;
      if (curY >= roofY - 1.35 && (bestY === null || roofY > bestY)) {
        bestY = roofY;
      }
    }
    if (Math.abs(x - 5.4) <= 2.05 && Math.abs(z - 70.5) <= 2.05) {
      const roofY = 9.42;
      if (curY >= roofY - 1.35 && (bestY === null || roofY > bestY)) {
        bestY = roofY;
      }
    }
  }

  // E. Climbable Tree & Palm Crowns
  for (let i = 0; i < CLIMBABLE_TARGETS.length; i++) {
    const ct = CLIMBABLE_TARGETS[i];
    if (ct.kind === 'roof') continue;
    const dx = x - ct.landX;
    const dz = z - ct.landZ;
    const r = ct.radius;
    const dSq = dx * dx + dz * dz;
    if (dSq <= r * r) {
      const frac = Math.min(1, dSq / (r * r));
      const domeY = ct.landY - frac * 0.34;
      if (curY >= domeY - 1.35 && (bestY === null || domeY > bestY)) {
        bestY = domeY;
      }
    }
  }

  return bestY;
}

/** Returns exact floor/ground Y elevation for smooth step-climbing on solids & dropping into water beds */
export function getStudioGroundY(x: number, z: number, curY = -999): number {
  const elevatedY = sampleElevatedRoofOrCanopyY(x, z, curY);
  if (elevatedY !== null) {
    return elevatedY;
  }

  // 0. Elevated decks & stairs of Rumah Bayu (2-story) & Studio ERBEA
  if (elevatedStructureSampler) {
    const structY = elevatedStructureSampler(x, z, curY);
    if (structY !== null) {
      return structY;
    }
  }

  // 1. Rumah Desa Besar raised dry floor (local x ∈ [-7.4, 7.4], z ∈ [-5.7, 7.4])
  const hx = x - HX;
  const hz = z - HZ;
  if (hx >= -7.45 && hx <= 7.45 && hz >= -5.75 && hz <= 7.35) {
    return 0.31;
  }
  // Smooth front porch step ramp (local z = 7.35 .. 8.05 around door x = +3.5)
  if (hx >= 1.5 && hx <= 5.5 && hz > 7.35 && hz <= 8.15) {
    const t = 1 - (hz - 7.35) / 0.8;
    return Math.max(0, t * 0.31);
  }

  // 2. East bamboo footbridge arch over ditch (x = 1.4 .. 6.5, z = 2.15 .. 3.55)
  if (x >= 1.35 && x <= 6.55 && z >= 2.15 && z <= 3.55) {
    const t = Math.max(0, Math.min(1, (x - 1.4) / 5.1));
    return 0.19 + Math.sin(t * Math.PI) * 0.14;
  }

  // 3. South River Bridge deck on Jalan Keluar Desa (exact plank width ±1.68, z = 35.8 .. 45.2)
  if (Math.abs(x - 21.2) <= 1.68 && z >= 35.8 && z <= 45.2) {
    const t = (z - 35.8) / 9.4;
    return 0.06 + Math.sin(t * Math.PI) * 0.68;
  }

  // 4. Saung Sawah raised deck, front stairs & dry mound
  const dx = x + 8.4;
  const dz = z + 1.2;
  const c = Math.cos(-0.32);
  const s = Math.sin(-0.32);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  if (Math.abs(lx) <= 2.35 && Math.abs(lz) <= 1.65) {
    return 0.67; // Bamboo deck surface
  }
  if (Math.abs(lx) <= 0.72 && lz > 1.65 && lz <= 2.55) {
    const t = 1 - (lz - 1.65) / 0.9;
    return Math.max(0.05, t * 0.67);
  }
  if (Math.hypot(lx / 4.2, lz / 3.2) <= 1.0) {
    return 0.06;
  }

  // 5. Main pematang footpath (always elevated above adjacent sawah water & cross-culvert)
  if (Math.abs(x - getPematangCenterX(z)) <= 1.22 && z >= -40.5 && z <= 16.5) {
    return 0.15;
  }

  // Base terrain elevation underneath
  const rawTerrainY = terrainSampler ? terrainSampler(x, z) : -0.22;

  // 6. Check raised solid structures: culverts, kebun mounds, tanggul dikes, kandang panggung/ramp, stepping stones, shore stones
  const solidTop = sampleSolidDeckOrMoundY(x, z, rawTerrainY);
  if (solidTop !== null) {
    return solidTop;
  }

  // 7. River & Waterfall Plunge Pool water bed (stepping off bridge/bank drops straight into -0.44 water bed!)
  const rDist = getRiverSignedDist(x, z);
  if (rDist < 0.35) {
    const carve = Math.max(0, Math.min(1, (0.35 - rDist) / 0.9));
    return THREE_LERP(Math.min(rawTerrainY, -0.06), -0.44, carve);
  }

  // 8. Telaga Minum Satwa pond bed (submerged beneath -0.048 water surface)
  if (getTelagaSignedDist(x, z) < 0.02) {
    return -0.18;
  }

  // 9. Irrigation canals & bridge drainage ditch water bed (submerged beneath -0.032 water surface)
  if (isInsideWaterRibbon(x, z, 0.06)) {
    return -0.14;
  }

  // 10. Village terrace plateau dry ground (outside river & canals)
  if (x >= 5.9 && x <= 35.8 && z >= -8.3 && z <= 28.8) {
    return 0.0;
  }

  // 10b. Pangkalan ERBEA Clearing, Concrete Apron & Hangar Interior Floor
  if (x >= -4.2 && x <= 46.5 && z >= 46.8 && z <= 85.0 && getRiverSignedDist(x, z) > 1.8) {
    if (pangkalanStageState >= 2) {
      if (x >= 21.9 && x <= 36.5 && z >= 62.7 && z <= 77.4) {
        return 0.13;
      }
      if (x >= 22.8 && x <= 35.6 && z >= 61.9 && z < 62.7) {
        const t = (z - 61.9) / 0.8;
        return THREE_LERP(0.115, 0.13, t);
      }
    }
    if (pangkalanStageState >= 1) {
      if (x >= 2.2 && x <= 40.2 && z >= 50.5 && z <= 79.5) {
        return 0.115;
      }
      if (x >= 18.8 && x <= 23.6 && z >= 47.6 && z < 50.5) {
        const t = (z - 47.6) / 2.9;
        return THREE_LERP(0.06, 0.115, t);
      }
    }
    if ((x >= -4.0 && x <= 46.4 && z >= 48.2 && z <= 84.8) || (x >= 17.5 && x <= 24.9 && z >= 46.8 && z < 48.2)) {
      return 0.06;
    }
  }

  // 11. Jalan Keluar Desa dry road approaches (outside river crossing)
  if (Math.abs(x - 21.2) <= 1.85 && z >= 26.0 && z <= 50.8) {
    return THREE_LERP(0.0, 0.062, (z - 26.0) / 24.8);
  }

  // 12. Flooded rice paddy plots (feet step onto mud bed at -0.15 beneath -0.07 paddy water)
  for (let i = 0; i < SAWAH_PLOTS.length; i++) {
    const p = SAWAH_PLOTS[i];
    if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) {
      return -0.15;
    }
  }

  return rawTerrainY;
}

/** Check if a character is currently inside Rumah Desa Besar walls */
export function isInsideRumahBesar(x: number, z: number): boolean {
  const hx = x - HX;
  const hz = z - HZ;
  return hx > -6.95 && hx < 6.95 && hz > -5.25 && hz < 5.25;
}

export function isInsidePaddyFieldBounds(x: number, z: number): boolean {
  if (Math.abs(x) > 205 || Math.abs(z + 16) > 205) return false;
  // Prevent driving farming machinery up onto Saung deck/mound
  const dx = x + 8.4;
  const dz = z + 1.2;
  const c = Math.cos(-0.32);
  const s = Math.sin(-0.32);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  if (Math.hypot(lx / 3.4, lz / 2.9) <= 1.0) return false;
  return true;
}

function hitsBox2d(px: number, pz: number, radius: number, b: Aabb): boolean {
  return px + radius > b.minX && px - radius < b.maxX && pz + radius > b.minZ && pz - radius < b.maxZ;
}

/** Pushes an entity circle out of static trees/posts/boulders/walls (used by animals & player) */
export function pushCircleOutOfStaticObstacles(
  x: number,
  z: number,
  radius: number,
  includeExplorer = false,
): { x: number; z: number } {
  let ox = x;
  let oz = z;

  // Dynamic tree/palm/bamboo/boulder/post circle colliders
  for (let i = 0; i < DYNAMIC_CIRCLE_COLLIDERS.length; i++) {
    const c = DYNAMIC_CIRCLE_COLLIDERS[i];
    const minDist = radius + c.r;
    const dx = ox - c.x;
    const dz = oz - c.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist) {
      const d = Math.sqrt(dSq);
      if (d > 0.0001) {
        const push = minDist - d;
        ox += (dx / d) * push;
        oz += (dz / d) * push;
      } else {
        ox += minDist;
      }
    }
  }

  // Dynamic barn walls/troughs/fences & static house boxes
  const pushFromBox = (b: Aabb) => {
    const cx = Math.max(b.minX, Math.min(ox, b.maxX));
    const cz = Math.max(b.minZ, Math.min(oz, b.maxZ));
    const dx = ox - cx;
    const dz = oz - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < radius * radius) {
      if (dSq > 0.000001) {
        const d = Math.sqrt(dSq);
        const push = radius - d;
        ox += (dx / d) * push;
        oz += (dz / d) * push;
      } else {
        // Inside AABB: push out toward nearest face
        const dL = Math.abs(ox - b.minX);
        const dR = Math.abs(b.maxX - ox);
        const dT = Math.abs(oz - b.minZ);
        const dB = Math.abs(b.maxZ - oz);
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) ox = b.minX - radius;
        else if (m === dR) ox = b.maxX + radius;
        else if (m === dT) oz = b.minZ - radius;
        else oz = b.maxZ + radius;
      }
    }
  };

  for (let i = 0; i < DYNAMIC_BOX_COLLIDERS.length; i++) {
    pushFromBox(DYNAMIC_BOX_COLLIDERS[i]);
  }
  for (let i = 0; i < STATIC_COLLIDERS.length; i++) {
    pushFromBox(STATIC_COLLIDERS[i]);
  }
  for (let i = 0; i < PANGKALAN_BOX_COLLIDERS.length; i++) {
    const pb = PANGKALAN_BOX_COLLIDERS[i];
    if (pangkalanStageState >= pb.minStage && (!pb.isDoor || !hangarDoorOpenState)) {
      pushFromBox(pb.aabb);
    }
  }

  if (includeExplorer && explorerObstacle) {
    const minDist = radius + explorerObstacle.r;
    const dx = ox - explorerObstacle.x;
    const dz = oz - explorerObstacle.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist) {
      const d = Math.sqrt(dSq);
      if (d > 0.0001) {
        const push = minDist - d;
        ox += (dx / d) * push;
        oz += (dz / d) * push;
      } else {
        ox += minDist;
      }
    }
  }

  if (includeExplorer && characterObstacleCount > 0) {
    for (let i = 0; i < characterObstacleCount; i++) {
      const c = characterObstacles[i];
      if (c.y > 1.2) continue;
      const minDist = radius + c.r;
      const dx = ox - c.x;
      const dz = oz - c.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          const push = minDist - d;
          ox += (dx / d) * push;
          oz += (dz / d) * push;
        } else {
          ox += minDist;
        }
      }
    }
  }

  return { x: ox, z: oz };
}

/**
 * Resolves circle-vs-AABB & circle-vs-tree/rock/animal collision against walls, furniture,
 * closed doors, trees, palms, bamboo, barn walls, and live animals.
 * Slides smoothly along walls and curves cleanly around cylindrical trunks without snagging.
 */
export function resolveStudioMove(
  curX: number,
  curZ: number,
  nextX: number,
  nextZ: number,
  radius: number,
  doorOpen: Record<DoorId, boolean>,
  isFlying: boolean,
  allowPaddyField = false,
  curY = 0,
  excludeCharacterId?: string,
  characterHeight = 1.75,
  characterPairRadius?: number,
): { x: number; z: number; blockedByDoor: DoorMeta | null } {
  if (isFlying) {
    return {
      x: Math.max(-205, Math.min(205, nextX)),
      z: Math.max(-221, Math.min(189, nextZ)),
      blockedByDoor: null,
    };
  }

  // When standing on top of roofs or high tree canopies (>= 2.8m), ignore ground-level walls/furniture/trunks underneath
  if (curY >= 2.8) {
    return {
      x: Math.max(-205, Math.min(205, nextX)),
      z: Math.max(-221, Math.min(189, nextZ)),
      blockedByDoor: null,
    };
  }

  const canStepOn = (px: number, pz: number) =>
    isOnWalkableGround(px, pz) || (allowPaddyField && isInsidePaddyFieldBounds(px, pz));

  let blockedByDoor: DoorMeta | null = null;

  const isBlockedBoxes = (px: number, pz: number): boolean => {
    for (let i = 0; i < STUDIO_DOORS.length; i++) {
      const d = STUDIO_DOORS[i];
      if (!doorOpen[d.id] && hitsBox2d(px, pz, radius, d.collider)) {
        blockedByDoor = d;
        return true;
      }
    }
    for (let i = 0; i < STATIC_COLLIDERS.length; i++) {
      if (hitsBox2d(px, pz, radius, STATIC_COLLIDERS[i])) return true;
    }
    for (let i = 0; i < DYNAMIC_BOX_COLLIDERS.length; i++) {
      if (hitsBox2d(px, pz, radius, DYNAMIC_BOX_COLLIDERS[i])) return true;
    }
    for (let i = 0; i < PANGKALAN_BOX_COLLIDERS.length; i++) {
      const pb = PANGKALAN_BOX_COLLIDERS[i];
      if (pangkalanStageState >= pb.minStage && (!pb.isDoor || !hangarDoorOpenState) && hitsBox2d(px, pz, radius, pb.aabb)) {
        return true;
      }
    }
    return false;
  };

  // Resolve X axis then Z axis against solid boxes/doors for crisp wall sliding
  let outX = nextX;
  let outZ = curZ;

  if (!canStepOn(outX, outZ) || isBlockedBoxes(outX, outZ)) {
    outX = curX;
  }

  if (canStepOn(outX, nextZ) && !isBlockedBoxes(outX, nextZ)) {
    outZ = nextZ;
  }

  // Smooth tangential push out of cylindrical tree trunks, palms, bamboo, rocks & animals
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < DYNAMIC_CIRCLE_COLLIDERS.length; i++) {
      const c = DYNAMIC_CIRCLE_COLLIDERS[i];
      const minDist = radius + c.r;
      const dx = outX - c.x;
      const dz = outZ - c.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          outX = c.x + (dx / d) * minDist;
          outZ = c.z + (dz / d) * minDist;
        } else {
          outX = curX;
          outZ = curZ;
        }
      }
    }
    for (let i = 0; i < animalObstacleCount; i++) {
      const a = animalObstacles[i];
      const minDist = radius + a.r;
      const dx = outX - a.x;
      const dz = outZ - a.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          outX = a.x + (dx / d) * minDist;
          outZ = a.z + (dz / d) * minDist;
        }
      }
    }
    const pairRad = characterPairRadius ?? radius;
    for (let i = 0; i < characterObstacleCount; i++) {
      const c = characterObstacles[i];
      if (excludeCharacterId && c.id === excludeCharacterId) continue;
      if (curY >= c.y + c.height - 0.12 || curY + characterHeight <= c.y + 0.12) continue;
      const minDist = pairRad + c.r;
      const dx = outX - c.x;
      const dz = outZ - c.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          outX = c.x + (dx / d) * minDist;
          outZ = c.z + (dz / d) * minDist;
        } else {
          outX = curX;
          outZ = curZ;
        }
      }
    }
  }

  // Re-verify circle push didn't nudge inside a wall/door box
  if (!canStepOn(outX, outZ) || isBlockedBoxes(outX, outZ)) {
    if (canStepOn(outX, curZ) && !isBlockedBoxes(outX, curZ)) {
      outZ = curZ;
    } else if (canStepOn(curX, outZ) && !isBlockedBoxes(curX, outZ)) {
      outX = curX;
    } else {
      outX = curX;
      outZ = curZ;
    }
  }

  return { x: outX, z: outZ, blockedByDoor };
}

/** Finds best spot on river/plunge-pool/Telaga water surface ahead of fisher (or nearest water within 13m) */
export function getNearestWaterPointForFishing(
  x: number,
  z: number,
  yaw: number,
  maxDist = 13.5,
): { x: number; y: number; z: number; inWater: boolean } {
  const dirX = Math.sin(yaw);
  const dirZ = Math.cos(yaw);

  // 1. Ray-march directly in facing direction (3.0m .. 11.5m) to land naturally where user casts
  for (let d = 3.0; d <= 11.5; d += 0.6) {
    const px = x + dirX * d;
    const pz = z + dirZ * d;
    if (getRiverSignedDist(px, pz) < -0.25) {
      return { x: px, y: -0.038, z: pz, inWater: true };
    }
    if (getTelagaSignedDist(px, pz) < -0.15) {
      return { x: px, y: -0.048, z: pz, inWater: true };
    }
  }

  // 2. Otherwise search radial samples around player to snap onto nearby river/Telaga water
  let bestX = x + dirX * 5.2;
  let bestZ = z + dirZ * 5.2;
  let bestY = -0.038;
  let bestDist = Infinity;

  for (let a = 0; a < 16; a++) {
    const ang = yaw + (a / 16) * Math.PI * 2;
    const ca = Math.sin(ang);
    const cz = Math.cos(ang);
    for (let r = 2.5; r <= maxDist; r += 1.2) {
      const px = x + ca * r;
      const pz = z + cz * r;
      if (getRiverSignedDist(px, pz) < -0.3) {
        if (r < bestDist) {
          bestDist = r;
          bestX = px;
          bestZ = pz;
          bestY = -0.038;
        }
        break;
      }
      if (getTelagaSignedDist(px, pz) < -0.2) {
        if (r < bestDist) {
          bestDist = r;
          bestX = px;
          bestZ = pz;
          bestY = -0.048;
        }
        break;
      }
    }
  }

  return { x: bestX, y: bestY, z: bestZ, inWater: bestDist < Infinity };
}

/** Returns true when a circle around (x, z) overlaps a solid wall, furniture, or closed door */
export function isPointBlockedByStudio(
  x: number,
  z: number,
  radius: number,
  doorOpen: Record<DoorId, boolean>,
  excludeCharacterId?: string,
  curY = 0,
  characterHeight = 1.75,
): boolean {
  for (let i = 0; i < STUDIO_DOORS.length; i++) {
    const d = STUDIO_DOORS[i];
    if (!doorOpen[d.id] && hitsBox2d(x, z, radius, d.collider)) return true;
  }
  for (let i = 0; i < STATIC_COLLIDERS.length; i++) {
    if (hitsBox2d(x, z, radius, STATIC_COLLIDERS[i])) return true;
  }
  for (let i = 0; i < DYNAMIC_BOX_COLLIDERS.length; i++) {
    if (hitsBox2d(x, z, radius, DYNAMIC_BOX_COLLIDERS[i])) return true;
  }
  for (let i = 0; i < PANGKALAN_BOX_COLLIDERS.length; i++) {
    const pb = PANGKALAN_BOX_COLLIDERS[i];
    if (pangkalanStageState >= pb.minStage && (!pb.isDoor || !hangarDoorOpenState) && hitsBox2d(x, z, radius, pb.aabb)) {
      return true;
    }
  }
  for (let i = 0; i < DYNAMIC_CIRCLE_COLLIDERS.length; i++) {
    const c = DYNAMIC_CIRCLE_COLLIDERS[i];
    const minDist = radius + c.r;
    const dx = x - c.x;
    const dz = z - c.z;
    if (dx * dx + dz * dz < minDist * minDist) return true;
  }
  for (let i = 0; i < characterObstacleCount; i++) {
    const c = characterObstacles[i];
    if (excludeCharacterId && c.id === excludeCharacterId) continue;
    if (curY >= c.y + c.height - 0.12 || curY + characterHeight <= c.y + 0.12) continue;
    const minDist = radius + c.r;
    const dx = x - c.x;
    const dz = z - c.z;
    if (dx * dx + dz * dz < minDist * minDist) return true;
  }
  return false;
}

/** Returns nearest interactive door within reach distance (1.85m) */
export function findNearestDoor(x: number, z: number, maxDist = 2.0): DoorMeta | null {
  let best: DoorMeta | null = null;
  let bestDist = maxDist;
  for (const d of STUDIO_DOORS) {
    const dist = Math.hypot(x - d.centerX, z - d.centerZ);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}
