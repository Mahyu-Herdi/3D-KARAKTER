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
  [41.0, -64.8, 2.45],  // Gentle north S-bend
  [58.0, -53.5, 2.35],  // Sweeping behind east kebun
  [71.5, -43.5, 2.2],   // NE outer bend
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
  [-63.0, 22.4, 2.2],   // Turning north past far-west sawah
  [-66.8, 5.5, 2.4],    // West meander
  [-62.4, -14.0, 2.1],  // Inward west bend & Telaga drain confluence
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

let terrainSampler: ((x: number, z: number) => number) | null = null;

/** Registers unified world ground/hill elevation sampler so free-roam feet follow slopes seamlessly */
export function setStudioTerrainSampler(fn: ((x: number, z: number) => number) | null): void {
  terrainSampler = fn;
}

/** Allow free-roam exploration across the full 420×420m world (walls, doors & furniture remain solid) */
export function isOnWalkableGround(x: number, z: number): boolean {
  return Math.abs(x) <= 205 && Math.abs(z + 16) <= 205;
}

/** Returns exact floor/ground Y elevation for smooth step-climbing across bridge, porch, Saung & hills */
export function getStudioGroundY(x: number, z: number): number {
  // Rumah Desa Besar raised dry floor (local x ∈ [-7.4, 7.4], z ∈ [-5.7, 7.4])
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

  // East bamboo footbridge arch (x = 1.4 .. 6.5, z = 2.15 .. 3.55)
  if (x >= 1.25 && x <= 6.65 && z >= 2.0 && z <= 3.7) {
    const t = Math.max(0, Math.min(1, (x - 1.4) / 5.1));
    return 0.19 + Math.sin(t * Math.PI) * 0.14;
  }

  // Saung Sawah raised deck & front steps
  const dx = x + 8.4;
  const dz = z + 1.2;
  const c = Math.cos(-0.32);
  const s = Math.sin(-0.32);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  if (Math.abs(lx) <= 2.35 && Math.abs(lz) <= 1.65) {
    return 0.67; // Bamboo deck surface
  }
  // Saung front stairs (local x ∈ [-0.65, 0.65], lz ∈ [1.65, 2.55])
  if (Math.abs(lx) <= 0.72 && lz > 1.65 && lz <= 2.55) {
    const t = 1 - (lz - 1.65) / 0.9;
    return Math.max(0.05, t * 0.67);
  }
  if (Math.hypot(lx / 4.2, lz / 3.2) <= 1.0) {
    return 0.06;
  }

  // Village terrace plateau dry ground (level at y = 0.0 across entire smooth front yard)
  if (x >= 5.9 && x <= 35.8 && z >= -8.3 && z <= 28.8) {
    return 0.0;
  }

  // South River Bridge on Jalan Keluar Desa (x ≈ 21.2, z = 35.8 .. 45.2)
  if (Math.abs(x - 21.2) <= 2.35 && z >= 35.8 && z <= 45.2) {
    const t = (z - 35.8) / 9.4;
    return 0.06 + Math.sin(t * Math.PI) * 0.68;
  }

  // Jalan Keluar Desa gentle grade climbing out of the village
  if (Math.abs(x - 21.2) <= 2.4 && z >= 26.0 && z <= 66.0) {
    return ((z - 26.0) / 40.0) * 0.08;
  }

  // West stepping path to Saung
  if (x >= -7.8 && x <= -0.3 && z >= 0.4 && z <= 2.9) {
    return 0.14;
  }

  // Main pematang footpath
  if (Math.abs(x - getPematangCenterX(z)) <= 1.35) {
    return 0.15;
  }

  if (terrainSampler) {
    return terrainSampler(x, z);
  }
  return 0.0;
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

/**
 * Resolves circle-vs-AABB collision against walls, furniture, closed doors,
 * and walkable path edges (when not flying!).
 * Slides smoothly along walls so controls never snag or jitter.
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
): { x: number; z: number; blockedByDoor: DoorMeta | null } {
  if (isFlying) {
    return {
      x: Math.max(-205, Math.min(205, nextX)),
      z: Math.max(-221, Math.min(189, nextZ)),
      blockedByDoor: null,
    };
  }

  const activeBoxes: Aabb[] = [...STATIC_COLLIDERS];
  const closedDoors: DoorMeta[] = [];
  STUDIO_DOORS.forEach((d) => {
    if (!doorOpen[d.id]) {
      activeBoxes.push(d.collider);
      closedDoors.push(d);
    }
  });

  const canStepOn = (px: number, pz: number) =>
    isOnWalkableGround(px, pz) || (allowPaddyField && isInsidePaddyFieldBounds(px, pz));

  // Check if moving violates a closed door first (for friendly prompt!)
  let blockedByDoor: DoorMeta | null = null;
  const hitsBox = (px: number, pz: number, b: Aabb) =>
    px + radius > b.minX && px - radius < b.maxX && pz + radius > b.minZ && pz - radius < b.maxZ;

  // Resolve X axis then Z axis for silky-smooth wall sliding
  let outX = nextX;
  let outZ = curZ;

  if (!canStepOn(outX, outZ)) {
    outX = curX;
  } else {
    for (const d of closedDoors) {
      if (hitsBox(outX, outZ, d.collider)) {
        outX = curX;
        blockedByDoor = d;
        break;
      }
    }
    if (outX !== curX) {
      for (const b of activeBoxes) {
        if (hitsBox(outX, outZ, b)) {
          outX = curX;
          break;
        }
      }
    }
  }

  const tryZ = nextZ;
  if (!canStepOn(outX, tryZ)) {
    outZ = curZ;
  } else {
    let blockedZ = false;
    for (const d of closedDoors) {
      if (hitsBox(outX, tryZ, d.collider)) {
        blockedZ = true;
        blockedByDoor = d;
        break;
      }
    }
    if (!blockedZ) {
      for (const b of activeBoxes) {
        if (hitsBox(outX, tryZ, b)) {
          blockedZ = true;
          break;
        }
      }
    }
    outZ = blockedZ ? curZ : tryZ;
  }

  return { x: outX, z: outZ, blockedByDoor };
}

/** Returns true when a circle around (x, z) overlaps a solid wall, furniture, or closed door */
export function isPointBlockedByStudio(
  x: number,
  z: number,
  radius: number,
  doorOpen: Record<DoorId, boolean>,
): boolean {
  const hitsBox = (b: Aabb) =>
    x + radius > b.minX && x - radius < b.maxX && z + radius > b.minZ && z - radius < b.maxZ;
  for (const d of STUDIO_DOORS) {
    if (!doorOpen[d.id] && hitsBox(d.collider)) return true;
  }
  for (const b of STATIC_COLLIDERS) {
    if (hitsBox(b)) return true;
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
