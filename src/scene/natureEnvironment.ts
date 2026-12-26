import * as THREE from 'three';

export interface NatureRig {
  root: THREE.Group;
  dispose: () => void;
}

export interface NatureOptions {
  riverCenterAtZ: (z: number) => number;
  meadowY: number;
  forestRoadPoints?: THREE.Vector3[];
}

function createBarkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5c402c';
  ctx.fillRect(0, 0, 64, 128);
  let seed = 4129;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(32,20,12,0.34)' : 'rgba(130,96,68,0.22)';
    ctx.fillRect(rand() * 60, rand() * 120, 3 + rand() * 4, 12 + rand() * 24);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildNatureEnvironment(
  parent: THREE.Object3D,
  opts: NatureOptions,
): NatureRig {
  const { riverCenterAtZ, meadowY, forestRoadPoints = [] } = opts;
  const root = new THREE.Group();
  root.name = 'HutanDanPerbukitan';
  parent.add(root);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  let seed = 73856093;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // --- Shared PBR Materials ---
  const barkTex = trackTex(createBarkTexture());
  const matBark = trackMat(
    new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92, metalness: 0.0 }),
  );
  const matLeafBroad = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 }),
  );
  const matLeafPine = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.0 }),
  );
  const matShrub = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 }),
  );
  const matBoulder = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0.04 }),
  );

  // Hill Materials (layered natural strata)
  const matHillRock = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x676f75, roughness: 0.95, metalness: 0.03 }),
  );
  const matHillSlope = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x527d46, roughness: 0.94, metalness: 0.0 }),
  );
  const matHillGrass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x618d4e, roughness: 0.92, metalness: 0.0 }),
  );
  const matHillPeak = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x769f5c, roughness: 0.9, metalness: 0.0 }),
  );

  // =========================================================================
  // 1. TALL MULTI-TIERED HILLS ("BUKIT-BUKIT TINGGI") — North, West & East
  // =========================================================================
  interface HillSpec {
    x: number;
    z: number;
    rx: number;
    rz: number;
    h: number;
    rotY: number;
    tiers: number;
  }

  const hillSpecs: HillSpec[] = [
    // Northern mountain range backdrop (high dramatic peaks 36m..68m!)
    { x: -165, z: -178, rx: 48, rz: 40, h: 46, rotY: 0.25, tiers: 5 },
    { x: -102, z: -186, rx: 56, rz: 44, h: 58, rotY: -0.18, tiers: 6 },
    { x: -32, z: -194, rx: 62, rz: 48, h: 68, rotY: 0.14, tiers: 6 },
    { x: 42, z: -190, rx: 58, rz: 44, h: 62, rotY: -0.22, tiers: 6 },
    { x: 112, z: -182, rx: 52, rz: 42, h: 54, rotY: 0.3, tiers: 5 },
    { x: 174, z: -170, rx: 48, rz: 38, h: 44, rotY: -0.15, tiers: 5 },
    // Mid-height foothill ridges along North forest edge
    { x: -68, z: -148, rx: 32, rz: 24, h: 28, rotY: 0.4, tiers: 4 },
    { x: 8, z: -152, rx: 36, rz: 24, h: 31, rotY: -0.35, tiers: 4 },
    { x: 96, z: -146, rx: 30, rz: 24, h: 27, rotY: 0.2, tiers: 4 },

    // Western tall hills
    { x: -184, z: -118, rx: 44, rz: 46, h: 52, rotY: 0.15, tiers: 5 },
    { x: -190, z: -48, rx: 46, rz: 52, h: 56, rotY: -0.22, tiers: 6 },
    { x: -180, z: 22, rx: 40, rz: 42, h: 42, rotY: 0.32, tiers: 5 },
    { x: -156, z: 86, rx: 34, rz: 32, h: 26, rotY: -0.28, tiers: 4 },

    // Eastern tall hills (shifted east to frame Kampung Seberang valley cleanly)
    { x: 202, z: -124, rx: 46, rz: 46, h: 52, rotY: -0.2, tiers: 5 },
    { x: 274, z: -38, rx: 48, rz: 54, h: 64, rotY: 0.24, tiers: 6 },
    { x: 266, z: 36, rx: 44, rz: 46, h: 48, rotY: -0.14, tiers: 5 },
    { x: 186, z: 102, rx: 38, rz: 34, h: 30, rotY: 0.35, tiers: 4 },
  ];

  // Helper returning subtle surface height of foothills for placing hillside trees
  const foothills: { x: number; z: number; rx: number; rz: number; h: number }[] = [];

  hillSpecs.forEach((hs) => {
    const hg = new THREE.Group();
    hg.position.set(hs.x, 0, hs.z);
    hg.rotation.y = hs.rotY;
    root.add(hg);

    foothills.push({ x: hs.x, z: hs.z, rx: hs.rx, rz: hs.rz, h: hs.h });

    let yCursor = 0;
    for (let t = 0; t < hs.tiers; t++) {
      const f = t / hs.tiers;
      const tierScale = 1 - f * 0.68;
      const tierH = (hs.h / hs.tiers) * (t === 0 ? 1.15 : t === hs.tiers - 1 ? 0.95 : 1.0);
      const w = hs.rx * 2 * tierScale;
      const d = hs.rz * 2 * tierScale;
      const ox = (rand() - 0.5) * hs.rx * 0.14;
      const oz = (rand() - 0.5) * hs.rz * 0.14;

      const tierGeo = trackGeo(new THREE.BoxGeometry(w, tierH, d));
      const tierMat =
        t === 0
          ? matHillRock
          : t < hs.tiers - 2
            ? matHillSlope
            : t === hs.tiers - 2
              ? matHillGrass
              : matHillPeak;
      const tierMesh = new THREE.Mesh(tierGeo, tierMat);
      tierMesh.position.set(ox, yCursor + tierH * 0.5, oz);
      tierMesh.castShadow = true;
      tierMesh.receiveShadow = true;
      hg.add(tierMesh);

      // Grass rim cap over the lowest rocky cliff tier so transition looks natural
      if (t === 0) {
        const capGeo = trackGeo(new THREE.BoxGeometry(w + 0.6, 0.85, d + 0.6));
        const capMesh = new THREE.Mesh(capGeo, matHillSlope);
        capMesh.position.set(ox, yCursor + tierH - 0.3, oz);
        capMesh.receiveShadow = true;
        hg.add(capMesh);
      }

      yCursor += tierH * 0.92;
    }

    // Subtle rocky crag accent on high hill flanks
    const cragGeo = trackGeo(new THREE.CylinderGeometry(hs.rx * 0.18, hs.rx * 0.34, hs.h * 0.45, 6));
    const crag = new THREE.Mesh(cragGeo, matHillRock);
    crag.position.set(hs.rx * 0.38, hs.h * 0.22, hs.rz * 0.22);
    crag.castShadow = true;
    crag.receiveShadow = true;
    hg.add(crag);
  });

  // =========================================================================
  // 2. DENSE PERIPHERAL FOREST ("HUTAN LEBAT PINGGIRAN PERKAMPUNGAN")
  // =========================================================================
  interface TreePlacement {
    x: number;
    y: number;
    z: number;
    sc: number;
    yaw: number;
    tint: number;
  }

  const broadTrees: TreePlacement[] = [];
  const pineTrees: TreePlacement[] = [];
  const shrubs: { x: number; y: number; z: number; sc: number; yaw: number; tint: number }[] = [];
  const boulders: { x: number; y: number; z: number; sx: number; sy: number; sz: number; yaw: number; tint: number }[] = [];

  const isInsideCorePlayable = (x: number, z: number): boolean => {
    // Keep road, 6 village houses, ponds, river, football pitch, luxury house & plantation 100% clear!
    if (x > -90 && x < 94 && z > -96 && z < 59) return true;
    // Keep South Sawah terraces & irrigation canal clear
    if (x > -42 && x < 54 && z >= 52 && z <= 88) return true;
    // Keep Kampung Seberang clearing (x: 156..230, z: -52..12) clear
    if (x > 156 && x < 230 && z > -52 && z < 12) return true;
    // Keep winding Forest Road corridor clear so forest crowds right up to the road without blocking it
    for (let i = 0; i < forestRoadPoints.length; i++) {
      const fp = forestRoadPoints[i];
      const dx = x - fp.x;
      const dz = z - fp.z;
      if (dx * dx + dz * dz < 11.2 * 11.2) return true;
    }
    // Also keep river corridor clear out to edge of map
    const rx = riverCenterAtZ(THREE.MathUtils.clamp(z, -108, 66));
    if (z > -125 && z < 84 && Math.abs(x - rx) < 8.5) return true;
    // Keep main south viewing corridor gently open in the near-south so initial camera never gets blocked
    if (z >= 82 && z < 122 && Math.abs(x) < 54) return true;
    return false;
  };

  const getHillTopUnder = (x: number, z: number): number => {
    // Allow some trees on lower hill benches if inside base radius, else skip tall steep cores
    for (let i = 0; i < foothills.length; i++) {
      const h = foothills[i];
      const dx = Math.abs(x - h.x) / h.rx;
      const dz = Math.abs(z - h.z) / h.rz;
      if (dx < 0.92 && dz < 0.92) return -1; // inside steep hill body
    }
    return meadowY;
  };

  // Generate dense forest scatter across outer north, west, east & SW/SE flanks
  const zones: { x0: number; x1: number; z0: number; z1: number; count: number; pineRatio: number }[] = [
    // Deep North Forest (dense canopy behind village & cow pasture)
    { x0: -148, x1: 164, z0: -144, z1: -97, count: 125, pineRatio: 0.45 },
    // West Forest Belt (behind west road loop & west of luxury house)
    { x0: -146, x1: -91, z0: -98, z1: 72, count: 95, pineRatio: 0.35 },
    // East Forest Belt flanking winding Forest Road (thick canopy north & south of the road!)
    { x0: 93, x1: 158, z0: -98, z1: 72, count: 110, pineRatio: 0.4 },
    // Forest wings framing Kampung Seberang (north, south & behind east edge)
    { x0: 156, x1: 236, z0: -102, z1: -53, count: 55, pineRatio: 0.42 },
    { x0: 156, x1: 232, z0: 13, z1: 74, count: 55, pineRatio: 0.36 },
    { x0: 229, x1: 246, z0: -56, z1: 16, count: 24, pineRatio: 0.45 },
    // South-West & South-East Forest Wings (flanking Sawah cleanly)
    { x0: -136, x1: -56, z0: 59, z1: 94, count: 40, pineRatio: 0.25 },
    { x0: 58, x1: 138, z0: 59, z1: 94, count: 40, pineRatio: 0.25 },
  ];

  const placedXY: [number, number][] = [];
  const tooClose = (x: number, z: number, minD: number) => {
    for (let i = 0; i < placedXY.length; i++) {
      const dx = placedXY[i][0] - x;
      const dz = placedXY[i][1] - z;
      if (dx * dx + dz * dz < minD * minD) return true;
    }
    return false;
  };

  const broadTints = [0x3b6e35, 0x457d3d, 0x528b44, 0x356430, 0x5d944c];
  const pineTints = [0x2a5332, 0x315f38, 0x3b6b3e, 0x24492b];

  zones.forEach((zSpec) => {
    let placed = 0;
    let tries = 0;
    while (placed < zSpec.count && tries < zSpec.count * 6) {
      tries++;
      const x = zSpec.x0 + rand() * (zSpec.x1 - zSpec.x0);
      const z = zSpec.z0 + rand() * (zSpec.z1 - zSpec.z0);
      if (isInsideCorePlayable(x, z)) continue;
      if (getHillTopUnder(x, z) < 0) continue;
      if (tooClose(x, z, 5.2)) continue;

      placedXY.push([x, z]);
      placed++;
      const sc = 1.45 + rand() * 0.95; // tall 7m–12m forest trees proportional to 1.75x village!
      const yaw = rand() * Math.PI * 2;
      if (rand() < zSpec.pineRatio) {
        pineTrees.push({
          x,
          y: meadowY,
          z,
          sc,
          yaw,
          tint: pineTints[Math.floor(rand() * pineTints.length)],
        });
      } else {
        broadTrees.push({
          x,
          y: meadowY,
          z,
          sc,
          yaw,
          tint: broadTints[Math.floor(rand() * broadTints.length)],
        });
      }
    }
  });

  // Forest undergrowth shrubs & mossy forest boulders
  for (let i = 0; i < 290; i++) {
    const x = -146 + rand() * 390;
    const z = -144 + rand() * 238;
    if (isInsideCorePlayable(x, z)) continue;
    if (getHillTopUnder(x, z) < 0) continue;
    shrubs.push({
      x,
      y: meadowY,
      z,
      sc: 0.9 + rand() * 1.1,
      yaw: rand() * Math.PI,
      tint: broadTints[Math.floor(rand() * broadTints.length)],
    });
  }
  const rockTints = [0x6f767d, 0x5c636a, 0x7e848a];
  for (let i = 0; i < 96; i++) {
    const x = -148 + rand() * 392;
    const z = -146 + rand() * 238;
    if (isInsideCorePlayable(x, z)) continue;
    if (getHillTopUnder(x, z) < 0) continue;
    const s = 0.9 + rand() * 1.6;
    boulders.push({
      x,
      y: meadowY,
      z,
      sx: s * (0.9 + rand() * 0.5),
      sy: s * (0.55 + rand() * 0.4),
      sz: s * (0.9 + rand() * 0.5),
      yaw: rand() * Math.PI,
      tint: rockTints[Math.floor(rand() * rockTints.length)],
    });
  }

  // Helper to configure InstancedMesh cleanly with computeBoundingSphere
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  const buildInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    items: { x: number; y: number; z: number; sx: number; sy: number; sz: number; yaw: number; tint?: number }[],
    yOffsetLocal: number,
    castShadow = true,
  ) => {
    if (items.length === 0) return;
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.x, it.y + yOffsetLocal * it.sy, it.z);
      dummy.rotation.set(0, it.yaw, 0);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (it.tint !== undefined) {
        mesh.setColorAt(i, cTmp.setHex(it.tint));
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
  };

  // --- Broadleaf Forest Trees (3-tier composite silhouette per tree via InstancedMesh!) ---
  const broadItems = broadTrees.map((t) => ({ ...t, sx: t.sc, sy: t.sc, sz: t.sc }));
  const broadTrunkGeo = trackGeo(new THREE.BoxGeometry(0.62, 2.5, 0.62));
  const broadCrown1Geo = trackGeo(new THREE.BoxGeometry(2.9, 1.45, 2.7));
  const broadCrown2Geo = trackGeo(new THREE.BoxGeometry(2.2, 1.15, 2.1));
  const broadCrown3Geo = trackGeo(new THREE.BoxGeometry(1.35, 0.85, 1.35));

  buildInstanced(broadTrunkGeo, matBark, broadItems.map((t) => ({ ...t, tint: undefined })), 1.25, true);
  buildInstanced(broadCrown1Geo, matLeafBroad, broadItems, 2.95, true);
  buildInstanced(broadCrown2Geo, matLeafBroad, broadItems, 3.95, true);
  buildInstanced(broadCrown3Geo, matLeafBroad, broadItems, 4.72, false);

  // --- Tall Pine / Conifer Forest Trees (Trunk + 3 tapered canopy tiers) ---
  const pineItems = pineTrees.map((t) => ({ ...t, sx: t.sc, sy: t.sc, sz: t.sc }));
  const pineTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 2.8, 7));
  const pineTier1Geo = trackGeo(new THREE.ConeGeometry(1.75, 2.4, 7));
  const pineTier2Geo = trackGeo(new THREE.ConeGeometry(1.35, 2.1, 7));
  const pineTier3Geo = trackGeo(new THREE.ConeGeometry(0.92, 1.75, 7));

  buildInstanced(pineTrunkGeo, matBark, pineItems.map((t) => ({ ...t, tint: undefined })), 1.4, true);
  buildInstanced(pineTier1Geo, matLeafPine, pineItems, 3.1, true);
  buildInstanced(pineTier2Geo, matLeafPine, pineItems, 4.35, true);
  buildInstanced(pineTier3Geo, matLeafPine, pineItems, 5.45, false);

  // --- Dense Forest Undergrowth Shrubs & Mossy Boulders ---
  const shrubItems = shrubs.map((s) => ({ ...s, sx: s.sc, sy: s.sc, sz: s.sc }));
  const shrubGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.82, 1.35));
  buildInstanced(shrubGeo, matShrub, shrubItems, 0.41, false);

  const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.85, 0));
  buildInstanced(boulderGeo, matBoulder, boulders, 0.36, true);

  return {
    root,
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
