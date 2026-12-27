import * as THREE from 'three';
import { buildCoffeeSet } from '../props/coffeeSet';
import { buildGadgetsSet } from '../props/gadgets';
import {
  buildInstancedVegetation,
  createLightPoolTexture,
  createSignTexture,
  createWaterMaterial,
  type VegetationPlacement,
} from './terrainShared';

export interface VillageEnvironmentInstance {
  group: THREE.Group;
  update: (dt: number, elapsed: number, buildingGlow: number, nightFactor: number) => void;
  dispose: () => void;
}

export function buildVillageEnvironment(): VillageEnvironmentInstance {
  const group = new THREE.Group();
  group.name = 'DesaAsriEnvironment';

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

  // Shared PBR Materials
  const matGrassPatch = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4f8a42, roughness: 0.9, metalness: 0.0 }),
  );
  const matDirtPath = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb6956c, roughness: 0.92, metalness: 0.0 }),
  );
  const matStone = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x858a8f, roughness: 0.86, metalness: 0.04 }),
  );
  const matWoodWall = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb07c4f, roughness: 0.82, metalness: 0.02 }),
  );
  const matPlasterWall = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.78, metalness: 0.02 }),
  );
  const matRoofTile = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb54b35, roughness: 0.76, metalness: 0.05 }),
  );
  const matRoofWood = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b452e, roughness: 0.84, metalness: 0.03 }),
  );
  const matTrimDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4a3325, roughness: 0.82, metalness: 0.05 }),
  );
  const matLampPost = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.4, metalness: 0.75 }),
  );
  const matWindowEmissive = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xffb347,
      emissiveIntensity: 0.12,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );
  const matLampBulb = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffc663,
      emissiveIntensity: 0.3,
      roughness: 0.12,
    }),
  );

  const poolTex = createLightPoolTexture();
  textures.push(poolTex);
  const matLampPool = trackMat(
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  // Village Base Meadow Mound + Dirt/Stone Pathways
  const meadow = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(36, 38, 0.35, 32)),
    matGrassPatch,
  );
  meadow.position.y = -0.15;
  meadow.receiveShadow = true;
  group.add(meadow);

  // Cross pathways + central plaza pad
  const pathMain = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.2, 0.06, 52)),
    matDirtPath,
  );
  pathMain.position.set(0, 0.025, 2);
  pathMain.receiveShadow = true;
  group.add(pathMain);

  const pathCross = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(46, 0.06, 4.8)),
    matDirtPath,
  );
  pathCross.position.set(0, 0.025, 2);
  pathCross.receiveShadow = true;
  group.add(pathCross);

  // Stone plaza circle around character stage
  const plaza = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.8, 7.1, 0.08, 24)),
    matStone,
  );
  plaza.position.set(0, 0.03, 3.6);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Stone stepping stones
  const stepGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.74, 0.09, 7));
  for (let i = -4; i <= 4; i++) {
    const step = new THREE.Mesh(stepGeo, matStone);
    step.position.set(i * 2.1, 0.04, 11.2 + (i % 2) * 0.45);
    step.receiveShadow = true;
    group.add(step);
  }

  // Helper: Modular Village House
  const addHouse = (
    x: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    d: number,
    wallMat: THREE.Material,
    roofMat: THREE.Material,
  ) => {
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    house.rotation.y = rotY;

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.8, 0.35, d + 1.4)),
      matStone,
    );
    plinth.position.set(0, 0.175, 0.45);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    house.add(plinth);

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
    body.position.set(0, 0.35 + h * 0.5, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    // Pitched prism/cone roof
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.78, 4)),
      roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.max(w, d) + 0.12, 1, d / Math.max(w, d) + 0.12);
    roof.position.set(0, 0.35 + h + h * 0.36, 0);
    roof.castShadow = true;
    house.add(roof);

    // Front door & warm windows
    const door = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 1.85, 0.12)),
      matTrimDark,
    );
    door.position.set(0, 0.35 + 0.925, d * 0.5 + 0.02);
    house.add(door);

    const winGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.82, 0.12));
    [-w * 0.28, w * 0.28].forEach((wx) => {
      const winF = new THREE.Mesh(winGeo, matWindowEmissive);
      winF.position.set(wx, 0.35 + h * 0.55, d * 0.5 + 0.02);
      house.add(winF);

      const winB = new THREE.Mesh(winGeo, matWindowEmissive);
      winB.position.set(wx, 0.35 + h * 0.55, -d * 0.5 - 0.02);
      house.add(winB);
    });

    // Front porch posts & wooden fence
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, h * 0.72, 6));
    [-w * 0.42, w * 0.42].forEach((px) => {
      const post = new THREE.Mesh(postGeo, matTrimDark);
      post.position.set(px, 0.35 + h * 0.36, d * 0.5 + 0.85);
      post.castShadow = true;
      house.add(post);
    });

    const awning = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.4, 0.14, 1.35)),
      roofMat,
    );
    awning.rotation.x = 0.22;
    awning.position.set(0, 0.35 + h * 0.74, d * 0.5 + 0.62);
    awning.castShadow = true;
    house.add(awning);

    group.add(house);
  };

  addHouse(-12.5, -9.5, 0.32, 5.4, 3.2, 4.6, matPlasterWall, matRoofTile);
  addHouse(13.5, -8.5, -0.38, 5.8, 3.4, 4.8, matWoodWall, matRoofWood);
  addHouse(-14.5, 11.5, 1.15, 5.0, 3.0, 4.2, matWoodWall, matRoofTile);
  addHouse(15.2, 10.5, -1.25, 5.2, 3.1, 4.4, matPlasterWall, matRoofWood);

  // Cozy Warkop / Hangout Cafe behind the plaza
  const warkop = new THREE.Group();
  warkop.name = 'WarkopDesa';
  warkop.position.set(0, 0, -7.8);

  const wkFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.6, 0.28, 6.4)),
    matStone,
  );
  wkFloor.position.y = 0.14;
  wkFloor.receiveShadow = true;
  warkop.add(wkFloor);

  const wkWallBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.0, 3.2, 2.4)),
    matWoodWall,
  );
  wkWallBack.position.set(0, 1.88, -1.6);
  wkWallBack.castShadow = true;
  wkWallBack.receiveShadow = true;
  warkop.add(wkWallBack);

  const wkCounter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 1.05, 0.85)),
    matTrimDark,
  );
  wkCounter.position.set(0, 0.8, -0.15);
  wkCounter.castShadow = true;
  warkop.add(wkCounter);

  const wkWindow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 1.15, 0.14)),
    matWindowEmissive,
  );
  wkWindow.position.set(0, 2.25, -0.38);
  warkop.add(wkWindow);

  const wkRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.2, 0.26, 7.2)),
    matRoofTile,
  );
  wkRoof.position.set(0, 3.72, 0.15);
  wkRoof.rotation.x = 0.12;
  wkRoof.castShadow = true;
  warkop.add(wkRoof);

  [-4.2, 4.2].forEach((px) => {
    const pillar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 3.4, 8)),
      matTrimDark,
    );
    pillar.position.set(px, 1.98, 2.65);
    pillar.castShadow = true;
    warkop.add(pillar);
  });

  // Warkop Signboard (CanvasTexture)
  const signTex = createSignTexture('WARKOP ERBEA', 'KOPI & TONGKRONGAN DESA', '#2c221c', '#f5b84c', '#fff6e6');
  textures.push(signTex);
  const signMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.25,
      roughness: 0.4,
    }),
  );
  const signBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 1.25, 0.16)),
    signMat,
  );
  signBoard.position.set(0, 4.55, 2.45);
  warkop.add(signBoard);

  // Add CoffeeSet & Gadgets on Warkop terrace tables
  const coffeeSet1 = buildCoffeeSet({ includeTableAndChairs: true, cupCount: 3 });
  coffeeSet1.group.position.set(-2.2, 0.28, 1.75);
  warkop.add(coffeeSet1.group);

  const coffeeSet2 = buildCoffeeSet({ includeTableAndChairs: true, cupCount: 2 });
  coffeeSet2.group.position.set(2.2, 0.28, 1.75);
  warkop.add(coffeeSet2.group);

  const gadgets = buildGadgetsSet();
  gadgets.group.position.set(0, 1.33, -0.15);
  gadgets.group.scale.setScalar(0.82);
  warkop.add(gadgets.group);

  group.add(warkop);

  // Small Pond with Animated Water Ripple Shader
  const waterHandle = createWaterMaterial(materials, { color: 0x1e8496, opacity: 0.85, waveScale: 0.06 });
  const pondWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(4.2, 24)),
    waterHandle.material,
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(-9.5, 0.08, 1.5);
  group.add(pondWater);

  const pondRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(4.25, 0.28, 6, 20)),
    matStone,
  );
  pondRim.rotation.x = Math.PI / 2;
  pondRim.position.set(-9.5, 0.06, 1.5);
  group.add(pondRim);

  // Park Benches
  const addBench = (bx: number, bz: number, rotY: number) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rotY;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.1, 0.56)), matWoodWall);
    seat.position.y = 0.48;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.44, 0.09)), matWoodWall);
    back.position.set(0, 0.78, -0.24);
    back.rotation.x = -0.14;
    back.castShadow = true;
    bench.add(back);
    [-0.78, 0.78].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.48, 0.52)), matLampPost);
      leg.position.set(lx, 0.24, 0);
      bench.add(leg);
    });
    group.add(bench);
  };
  addBench(-5.6, 6.2, 0.62);
  addBench(5.8, 6.4, -0.58);

  // Warm Streetlamps (PointLights on primary pair + additive ground pools on all)
  const lampLights: THREE.PointLight[] = [];
  const lampSpots: [number, number, boolean][] = [
    [-4.8, 0.2, true],
    [4.8, 0.2, true],
    [-4.6, 10.2, false],
    [4.6, 10.2, false],
    [10.2, -1.8, false],
  ];
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 3.8, 8));
  const bulbGeo = trackGeo(new THREE.IcosahedronGeometry(0.24, 1));
  const poolGeo = trackGeo(new THREE.PlaneGeometry(5.8, 5.8));

  lampSpots.forEach(([lx, lz, addPointLight]) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const post = new THREE.Mesh(postGeo, matLampPost);
    post.position.y = 1.9;
    post.castShadow = true;
    lamp.add(post);

    const bulb = new THREE.Mesh(bulbGeo, matLampBulb);
    bulb.position.y = 3.92;
    lamp.add(bulb);

    const pool = new THREE.Mesh(poolGeo, matLampPool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.06;
    lamp.add(pool);

    if (addPointLight) {
      const pt = new THREE.PointLight(0xffbe6b, 0.0, 18, 1.6);
      pt.position.y = 3.7;
      lamp.add(pt);
      lampLights.push(pt);
    }
    group.add(lamp);
  });

  // Instanced Village Vegetation (Lush, Coconut, Banana)
  const vegSpots: VegetationPlacement[] = [
    { kind: 'lush', x: -18, y: 0, z: -4, scale: 1.15 },
    { kind: 'lush', x: -20, y: 0, z: 6, scale: 1.0 },
    { kind: 'lush', x: 18, y: 0, z: -3, scale: 1.2 },
    { kind: 'lush', x: 20, y: 0, z: 5, scale: 0.95 },
    { kind: 'lush', x: -7, y: 0, z: -15, scale: 1.1 },
    { kind: 'lush', x: 8, y: 0, z: -16, scale: 1.25 },
    { kind: 'lush', x: -11, y: 0, z: 18, scale: 1.05 },
    { kind: 'lush', x: 11, y: 0, z: 18, scale: 1.1 },
    { kind: 'coconut', x: -13.5, y: 0, z: 3.5, scale: 0.95, rotY: 0.4 },
    { kind: 'coconut', x: 10.5, y: 0, z: 4.2, scale: 1.05, rotY: -1.1 },
    { kind: 'coconut', x: -5.5, y: 0, z: -12.5, scale: 1.0, rotY: 1.9 },
    { kind: 'coconut', x: 7.5, y: 0, z: 14.5, scale: 0.92, rotY: 2.5 },
    { kind: 'banana', x: -8.5, y: 0, z: -5.5, scale: 1.0 },
    { kind: 'banana', x: -15.5, y: 0, z: -13.0, scale: 0.9 },
    { kind: 'banana', x: 9.2, y: 0, z: -11.5, scale: 1.05 },
    { kind: 'banana', x: 14.8, y: 0, z: 15.8, scale: 0.95 },
  ];
  buildInstancedVegetation(group, vegSpots, geometries, materials);

  return {
    group,
    update(dt: number, elapsed: number, buildingGlow: number, nightFactor: number) {
      coffeeSet1.update(dt, elapsed);
      coffeeSet2.update(dt, elapsed);
      gadgets.update(dt, elapsed, nightFactor);
      waterHandle.update(elapsed);

      matWindowEmissive.emissiveIntensity = 0.06 + buildingGlow * 1.45;
      signMat.emissiveIntensity = 0.15 + buildingGlow * 0.95;
      matLampBulb.emissiveIntensity = 0.18 + nightFactor * 2.1;
      matLampPool.opacity = nightFactor * 0.48;
      lampLights.forEach((pt) => {
        pt.intensity = nightFactor * 4.5;
      });
    },
    dispose() {
      coffeeSet1.dispose();
      coffeeSet2.dispose();
      gadgets.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
