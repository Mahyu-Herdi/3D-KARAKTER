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

/** Check whether (x, z) is on a walkable dry path, bridge, Saung deck, or village ground */
export function isOnWalkableGround(x: number, z: number): boolean {
  // World outer limits (expanded to cover east ranch, animal kandang, kebun, and southern Jalan Keluar Desa pass)
  if (x < -28 || x > 56.0 || z < -39 || z > 66.5) return false;

  // Village terrace plateau (yard + grand Rumah Desa Besar + porch + extended smooth front plot)
  if (x >= 5.9 && x <= 35.8 && z >= -8.3 && z <= 28.8) return true;

  // Jalan Keluar Desa (Scenic country road exiting south through gentle hill pass)
  if (Math.abs(x - 21.2) <= 2.2 && z >= 6.0 && z <= 66.0) return true;

  // East ranch, animal kandang, and kebun pertanian zone
  if (x >= 34.0 && x <= 53.5 && z >= -4.0 && z <= 32.0) return true;

  // Bamboo footbridge connecting pematang (x ≈ 0.8) to village plateau (x = 6.2)
  if (x >= 0.4 && x <= 6.8 && z >= 2.15 && z <= 3.55) return true;

  // Main winding pematang footpath (from z = +15.8 up through golden valley to -39)
  const px = getPematangCenterX(z);
  if (Math.abs(x - px) <= 1.25) return true;

  // West stepping path to Saung Sawah
  if (x >= -7.8 && x <= -0.3 && z >= 0.4 && z <= 2.9) return true;

  // Saung Sawah raised mound & deck (local approx rotated around (-8.4, -1.2))
  const dx = x + 8.4;
  const dz = z + 1.2;
  const c = Math.cos(-0.32);
  const s = Math.sin(-0.32);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  if (Math.abs(lx) <= 2.7 && Math.abs(lz) <= 2.65) return true;
  if (Math.hypot(lx / 4.2, lz / 3.2) <= 1.0) return true;

  return false;
}

/** Returns exact floor/ground Y elevation for smooth step-climbing across bridge, porch & Saung */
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

  return 0.0;
}

/** Check if a character is currently inside Rumah Desa Besar walls */
export function isInsideRumahBesar(x: number, z: number): boolean {
  const hx = x - HX;
  const hz = z - HZ;
  return hx > -6.95 && hx < 6.95 && hz > -5.25 && hz < 5.25;
}

export function isInsidePaddyFieldBounds(x: number, z: number): boolean {
  if (x < -26.5 || x > 29.0 || z < -37.5 || z > 14.2) return false;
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
      x: Math.max(-44, Math.min(44, nextX)),
      z: Math.max(-48, Math.min(28, nextZ)),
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
