import * as THREE from 'three';
import {
  MAIN_RIVER_ANCHORS,
  NORTH_FORK_ANCHORS,
  getRiverSignedDist,
  getTelagaSignedDist,
} from './studioCollision';

export interface FishSpeciesInfo {
  name: string;
  bodyHex: number;
  bellyHex: number;
  finHex: number;
  lengthM: number;
  weightRange: [number, number];
}

export const RIVER_FISH_SPECIES: FishSpeciesInfo[] = [
  { name: 'Ikan Nila Merah', bodyHex: 0xeb5e28, bellyHex: 0xfdc5a1, finHex: 0xf59e0b, lengthM: 0.34, weightRange: [0.6, 1.4] },
  { name: 'Ikan Mas', bodyHex: 0xd97706, bellyHex: 0xfde68a, finHex: 0xfbbf24, lengthM: 0.42, weightRange: [0.9, 2.2] },
  { name: 'Ikan Tawes', bodyHex: 0x94a3b8, bellyHex: 0xe2e8f0, finHex: 0x64748b, lengthM: 0.30, weightRange: [0.4, 1.1] },
  { name: 'Ikan Lele', bodyHex: 0x334155, bellyHex: 0x94a3b8, finHex: 0x1e293b, lengthM: 0.44, weightRange: [0.7, 1.9] },
  { name: 'Ikan Gabus', bodyHex: 0x4d5e3c, bellyHex: 0xd6d3c4, finHex: 0x36452b, lengthM: 0.48, weightRange: [0.8, 2.4] },
];

export interface RiverFishActor {
  root: THREE.Group;
  tailPivot: THREE.Group;
  finL: THREE.Mesh;
  finR: THREE.Mesh;
  speciesIdx: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  phase: number;
  homeX: number;
  homeZ: number;
  isTelaga: boolean;
  caughtTimer: number;
}

export interface RiverFishSystem {
  root: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    baitPos: { x: number; y: number; z: number } | null,
  ) => { nearestBaitDist: number; bitingFish: RiverFishActor | null };
  respawnCaughtFish: (fish: RiverFishActor) => void;
  createCaughtFishMesh: (speciesIdx: number) => THREE.Group;
  dispose: () => void;
}

function buildSculptedFishMesh(
  species: FishSpeciesInfo,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  scaleMult = 1.0,
): { root: THREE.Group; tailPivot: THREE.Group; finL: THREE.Mesh; finR: THREE.Mesh } {
  const root = new THREE.Group();
  const s = (species.lengthM / 0.36) * scaleMult;
  root.scale.setScalar(s);

  const matBody = trackMat(
    new THREE.MeshStandardMaterial({
      color: species.bodyHex,
      roughness: 0.28,
      metalness: 0.24,
    }),
  );
  const matBelly = trackMat(
    new THREE.MeshStandardMaterial({
      color: species.bellyHex,
      roughness: 0.32,
      metalness: 0.16,
    }),
  );
  const matFin = trackMat(
    new THREE.MeshStandardMaterial({
      color: species.finHex,
      roughness: 0.42,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    }),
  );
  const matEye = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 }));

  // Streamlined LatheGeometry fuselage (nose +Z, tail -Z), laterally compressed
  const pts = [
    new THREE.Vector2(0.0, -0.18),
    new THREE.Vector2(0.018, -0.14),
    new THREE.Vector2(0.048, -0.04),
    new THREE.Vector2(0.056, 0.04),
    new THREE.Vector2(0.044, 0.12),
    new THREE.Vector2(0.018, 0.165),
    new THREE.Vector2(0.0, 0.18),
  ];
  const bodyGeo = trackGeo(new THREE.LatheGeometry(pts, 14));
  bodyGeo.rotateX(Math.PI * 0.5);
  bodyGeo.scale(0.56, 1.05, 1.0);
  const body = new THREE.Mesh(bodyGeo, matBody);
  body.castShadow = true;
  root.add(body);

  // Lighter belly keel accent
  const bellyGeo = trackGeo(new THREE.SphereGeometry(0.045, 10, 8));
  bellyGeo.scale(0.48, 0.52, 2.5);
  const belly = new THREE.Mesh(bellyGeo, matBelly);
  belly.position.set(0, -0.022, 0.01);
  root.add(belly);

  // Twin eyes near snout
  ([-1, 1] as const).forEach((side) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0085, 8, 6)), matEye);
    eye.position.set(side * 0.021, 0.012, 0.128);
    root.add(eye);
  });

  // Dorsal crest fin
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(-0.08, 0);
  dorsalShape.quadraticCurveTo(-0.01, 0.055, 0.06, 0.02);
  dorsalShape.lineTo(0.07, 0);
  dorsalShape.closePath();
  const dorsalGeo = trackGeo(new THREE.ShapeGeometry(dorsalShape, 6));
  dorsalGeo.rotateY(Math.PI * 0.5);
  const dorsal = new THREE.Mesh(dorsalGeo, matFin);
  dorsal.position.set(0, 0.048, -0.01);
  root.add(dorsal);

  // Pectoral side fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.lineTo(-0.05, -0.015);
  pecShape.quadraticCurveTo(-0.03, -0.04, 0.005, -0.02);
  pecShape.closePath();
  const pecGeo = trackGeo(new THREE.ShapeGeometry(pecShape, 5));
  const finL = new THREE.Mesh(pecGeo, matFin);
  finL.position.set(0.026, -0.012, 0.06);
  finL.rotation.set(0.25, -0.5, 0.2);
  root.add(finL);
  const finR = new THREE.Mesh(pecGeo, matFin);
  finR.scale.x = -1;
  finR.position.set(-0.026, -0.012, 0.06);
  finR.rotation.set(0.25, 0.5, -0.2);
  root.add(finR);

  // Forked caudal tail fin on swishing pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.175);
  root.add(tailPivot);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(-0.075, 0.055);
  tailShape.quadraticCurveTo(-0.045, 0, -0.075, -0.055);
  tailShape.closePath();
  const tailGeo = trackGeo(new THREE.ShapeGeometry(tailShape, 6));
  tailGeo.rotateY(Math.PI * 0.5);
  const tail = new THREE.Mesh(tailGeo, matFin);
  tailPivot.add(tail);

  return { root, tailPivot, finL, finR };
}

/** Spawns animated 3D fish schools along river bends, waterfall plunge pool & Telaga */
export function buildRiverFishSystem(parent: THREE.Object3D): RiverFishSystem {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = 'IkanSungai3D';
  parent.add(root);

  const riverCurve = new THREE.CatmullRomCurve3(
    MAIN_RIVER_ANCHORS.slice(0, -3).map(([ax, az]) => new THREE.Vector3(ax, 0, az)),
  );
  const forkCurve = new THREE.CatmullRomCurve3(
    NORTH_FORK_ANCHORS.map(([ax, az]) => new THREE.Vector3(ax, 0, az)),
  );

  const actors: RiverFishActor[] = [];
  const spawnFish = (x: number, z: number, yaw: number, speciesIdx: number, isTelaga = false) => {
    const sp = RIVER_FISH_SPECIES[speciesIdx % RIVER_FISH_SPECIES.length];
    const built = buildSculptedFishMesh(sp, trackGeo, trackMat, 1.0);
    const y = isTelaga ? -0.12 : -0.21;
    built.root.position.set(x, y, z);
    built.root.rotation.y = yaw;
    root.add(built.root);
    actors.push({
      root: built.root,
      tailPivot: built.tailPivot,
      finL: built.finL,
      finR: built.finR,
      speciesIdx: speciesIdx % RIVER_FISH_SPECIES.length,
      x,
      y,
      z,
      yaw,
      speed: 0.42 + (actors.length % 5) * 0.08,
      phase: actors.length * 1.17,
      homeX: x,
      homeZ: z,
      isTelaga,
      caughtTimer: 0,
    });
  };

  // Distribute 24 fish evenly along main river (with rich clusters near bridge & plunge pool!)
  for (let i = 0; i < 24; i++) {
    const t = 0.02 + (i / 24) * 0.94;
    const pt = riverCurve.getPoint(t);
    const tan = riverCurve.getTangent(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const lateral = ((i % 3) - 1) * 0.42;
    const nx = -tan.z;
    const nz = tan.x;
    spawnFish(pt.x + nx * lateral, pt.z + nz * lateral, yaw, i);
  }

  // Extra school right around South River Bridge (21.2, 40.5) and Waterfall Plunge Pool (12, -65.5)
  spawnFish(20.6, 39.2, 0.3, 0);
  spawnFish(22.1, 41.0, -2.5, 1);
  spawnFish(19.4, 39.8, 1.1, 3);
  spawnFish(11.4, -64.8, 0.8, 1);
  spawnFish(13.1, -66.2, -1.6, 4);

  // North fork & Telaga Minum Satwa (-28, -8)
  for (let i = 0; i < 5; i++) {
    const t = 0.14 + (i / 5) * 0.72;
    const pt = forkCurve.getPoint(t);
    const tan = forkCurve.getTangent(t);
    spawnFish(pt.x, pt.z, Math.atan2(tan.x, tan.z), i + 2);
  }
  spawnFish(-27.2, -7.8, 0.4, 0, true);
  spawnFish(-29.1, -8.6, 2.2, 1, true);
  spawnFish(-28.4, -6.9, -1.1, 2, true);

  return {
    root,
    update: (dt, elapsed, baitPos) => {
      const cdt = Math.min(dt, 0.05);
      let nearestBaitDist = Infinity;
      let bitingFish: RiverFishActor | null = null;

      for (let i = 0; i < actors.length; i++) {
        const f = actors[i];
        if (f.caughtTimer > 0) {
          f.caughtTimer -= cdt;
          if (f.caughtTimer <= 0) {
            f.x = f.homeX;
            f.z = f.homeZ;
            f.root.visible = true;
          }
          continue;
        }

        let targetYaw = f.yaw + Math.sin(elapsed * 0.65 + f.phase) * 0.65 * cdt;
        let moveSpd = f.speed;
        let attracted = false;

        if (baitPos) {
          const dxB = baitPos.x - f.x;
          const dzB = baitPos.z - f.z;
          const dB = Math.hypot(dxB, dzB);
          if (dB < 8.5) {
            attracted = true;
            targetYaw = Math.atan2(dxB, dzB);
            moveSpd = dB > 0.35 ? f.speed * 1.95 : 0.12;
            if (dB < nearestBaitDist) {
              nearestBaitDist = dB;
              bitingFish = f;
            }
          }
        }

        // Keep inside river / Telaga boundaries cleanly
        const margin = f.isTelaga ? getTelagaSignedDist(f.x, f.z) + 0.18 : getRiverSignedDist(f.x, f.z) + 0.45;
        if (margin > 0) {
          // Gently steer back toward home anchor when approaching bank
          const dxH = f.homeX - f.x;
          const dzH = f.homeZ - f.z;
          targetYaw = Math.atan2(dxH, dzH);
        }

        let diff = targetYaw - f.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        f.yaw += diff * Math.min(1, cdt * (attracted ? 5.2 : 2.6));

        const nx = f.x + Math.sin(f.yaw) * moveSpd * cdt;
        const nz = f.z + Math.cos(f.yaw) * moveSpd * cdt;
        const nextAllowed = f.isTelaga
          ? getTelagaSignedDist(nx, nz) < -0.14
          : getRiverSignedDist(nx, nz) < -0.35;
        if (nextAllowed) {
          f.x = nx;
          f.z = nz;
        } else {
          f.yaw += Math.PI * 0.65;
        }

        const baseDepth = f.isTelaga ? -0.12 : -0.21;
        f.y = baseDepth + Math.sin(elapsed * 2.1 + f.phase) * 0.025;
        f.root.position.set(f.x, f.y, f.z);
        f.root.rotation.y = f.yaw;

        const tailFreq = 8.0 + moveSpd * 7.5;
        f.tailPivot.rotation.y = Math.sin(elapsed * tailFreq + f.phase) * 0.42;
        f.finL.rotation.y = -0.5 + Math.sin(elapsed * 5.5 + f.phase) * 0.22;
        f.finR.rotation.y = 0.5 - Math.sin(elapsed * 5.5 + f.phase) * 0.22;
      }

      return { nearestBaitDist, bitingFish };
    },
    respawnCaughtFish: (fish) => {
      fish.caughtTimer = 8.0;
      fish.root.visible = false;
    },
    createCaughtFishMesh: (speciesIdx) => {
      const sp = RIVER_FISH_SPECIES[speciesIdx % RIVER_FISH_SPECIES.length];
      return buildSculptedFishMesh(sp, trackGeo, trackMat, 0.52).root;
    },
    dispose: () => {
      parent.remove(root);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
