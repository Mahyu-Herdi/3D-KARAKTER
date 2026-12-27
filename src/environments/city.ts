import * as THREE from 'three';
import {
  buildInstancedVegetation,
  createLightPoolTexture,
  createSignTexture,
  createWaterMaterial,
  type VegetationPlacement,
} from './terrainShared';

export interface CityEnvironmentInstance {
  group: THREE.Group;
  update: (dt: number, elapsed: number, buildingGlow: number, nightFactor: number) => void;
  dispose: () => void;
}

export function buildCityEnvironment(): CityEnvironmentInstance {
  const group = new THREE.Group();
  group.name = 'KotaModernEnvironment';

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

  const matAsphalt = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.88, metalness: 0.04 }),
  );
  const matSidewalk = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9fa6b2, roughness: 0.84, metalness: 0.04 }),
  );
  const matMark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.65, metalness: 0.02 }),
  );
  const matParkGrass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b8a48, roughness: 0.88, metalness: 0.0 }),
  );
  const matTowerA = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c6d82, roughness: 0.72, metalness: 0.16 }),
  );
  const matTowerB = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.76, metalness: 0.06 }),
  );
  const matTowerC = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4757, roughness: 0.64, metalness: 0.24 }),
  );
  const matWindowEmissive = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffebb8,
      emissive: 0xffbd59,
      emissiveIntensity: 0.12,
      roughness: 0.14,
      metalness: 0.35,
    }),
  );
  const matPole = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x252b33, roughness: 0.36, metalness: 0.8 }),
  );
  const matLampBulb = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5dc,
      emissive: 0xffcc6b,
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

  // City Base Pad + Marked Asphalt Avenue
  const cityBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(64, 0.24, 56)),
    matSidewalk,
  );
  cityBase.position.y = -0.11;
  cityBase.receiveShadow = true;
  group.add(cityBase);

  const avenueZ = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.5, 0.06, 56)),
    matAsphalt,
  );
  avenueZ.position.set(0, 0.02, 0);
  avenueZ.receiveShadow = true;
  group.add(avenueZ);

  const avenueX = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(64, 0.06, 10.5)),
    matAsphalt,
  );
  avenueX.position.set(0, 0.022, 12);
  avenueX.receiveShadow = true;
  group.add(avenueX);

  // Road dashed markings
  const dashGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.02, 2.2));
  for (let z = -24; z <= 24; z += 5) {
    const dash = new THREE.Mesh(dashGeo, matMark);
    dash.position.set(0, 0.055, z);
    group.add(dash);
  }
  const dashXGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.02, 0.28));
  for (let x = -28; x <= 28; x += 5) {
    if (Math.abs(x) < 6) continue;
    const dash = new THREE.Mesh(dashXGeo, matMark);
    dash.position.set(x, 0.056, 12);
    group.add(dash);
  }

  // Modular Skyscrapers with varied height & automatic warm night-emissive windows
  const addTower = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    wallMat: THREE.Material,
    floors: number,
  ) => {
    const tower = new THREE.Group();
    tower.position.set(x, 0, z);

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    tower.add(body);

    const crown = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.72, 1.4, d * 0.72)),
      matPole,
    );
    crown.position.y = h + 0.7;
    crown.castShadow = true;
    tower.add(crown);

    // Horizontal emissive window bands per floor
    const bandGeo = trackGeo(new THREE.BoxGeometry(w + 0.12, 0.65, d + 0.12));
    const step = (h - 2.4) / floors;
    for (let f = 0; f < floors; f++) {
      const band = new THREE.Mesh(bandGeo, matWindowEmissive);
      band.position.y = 2.2 + f * step;
      tower.add(band);
    }

    group.add(tower);
  };

  addTower(-14, -14, 9.5, 24, 9.0, matTowerA, 7);
  addTower(-24, -4, 8.2, 17, 8.5, matTowerB, 5);
  addTower(-13, 0, 7.6, 14, 7.4, matTowerC, 4);
  addTower(14, -14, 10.0, 29, 9.2, matTowerC, 9);
  addTower(25, -5, 8.5, 20, 8.2, matTowerA, 6);
  addTower(13.5, 1.0, 7.8, 15, 7.6, matTowerB, 5);
  addTower(-22, 22, 9.0, 16, 8.0, matTowerA, 5);
  addTower(22, 22, 8.8, 18, 8.2, matTowerB, 6);

  // Rooftop Signage
  const signTex1 = createSignTexture('ERBEA TOWER', 'PUSAT KREATIF 3D', '#172336', '#46b5d1', '#f7fafc');
  const signTex2 = createSignTexture('METRO PLAZA', 'KOTA MODERN', '#2b1e28', '#ff9d42', '#fff7eb');
  textures.push(signTex1, signTex2);

  const signMat1 = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex1,
      emissiveMap: signTex1,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
  );
  const signMat2 = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex2,
      emissiveMap: signTex2,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
  );

  const billboard1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 2.2, 0.28)), signMat1);
  billboard1.position.set(14, 30.8, -10.5);
  group.add(billboard1);

  const billboard2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 2.0, 0.28)), signMat2);
  billboard2.position.set(-14, 25.6, -10.2);
  group.add(billboard2);

  // City Pocket Park + Fountain Pool
  const parkPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.5, 0.14, 9.5)),
    matParkGrass,
  );
  parkPad.position.set(0, 0.08, 22.5);
  parkPad.receiveShadow = true;
  group.add(parkPad);

  const fountainHandle = createWaterMaterial(materials, { color: 0x2496a8, opacity: 0.86, waveScale: 0.05 });
  const fountainBasin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.6, 2.8, 0.45, 16)),
    matSidewalk,
  );
  fountainBasin.position.set(0, 0.3, 22.5);
  group.add(fountainBasin);

  const fountainWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.35, 16)),
    fountainHandle.material,
  );
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.set(0, 0.54, 22.5);
  group.add(fountainWater);

  // Streetlamps along boulevard
  const lampLights: THREE.PointLight[] = [];
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 4.6, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.1, 0.1));
  const bulbGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.14, 0.25));
  const poolGeo = trackGeo(new THREE.PlaneGeometry(6.5, 6.5));

  const lampSpots: [number, number, number, boolean][] = [
    [-6.6, -12, 1, false],
    [6.6, -12, -1, true],
    [-6.6, 2, 1, true],
    [6.6, 2, -1, false],
    [-6.6, 18, 1, false],
    [6.6, 18, -1, false],
  ];

  lampSpots.forEach(([lx, lz, dir, addPt]) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const post = new THREE.Mesh(postGeo, matPole);
    post.position.y = 2.3;
    post.castShadow = true;
    lamp.add(post);

    const arm = new THREE.Mesh(armGeo, matPole);
    arm.position.set(dir * 0.5, 4.55, 0);
    lamp.add(arm);

    const bulb = new THREE.Mesh(bulbGeo, matLampBulb);
    bulb.position.set(dir * 0.92, 4.46, 0);
    lamp.add(bulb);

    const pool = new THREE.Mesh(poolGeo, matLampPool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(dir * 0.9, 0.06, 0);
    lamp.add(pool);

    if (addPt) {
      const pt = new THREE.PointLight(0xffcb78, 0.0, 22, 1.5);
      pt.position.set(dir * 0.9, 4.1, 0);
      lamp.add(pt);
      lampLights.push(pt);
    }

    group.add(lamp);
  });

  // Pocket Park & Boulevard Trees
  const vegSpots: VegetationPlacement[] = [
    { kind: 'lush', x: -4.2, y: 0.14, z: 19.2, scale: 0.9 },
    { kind: 'lush', x: 4.2, y: 0.14, z: 19.2, scale: 0.9 },
    { kind: 'lush', x: -4.2, y: 0.14, z: 25.5, scale: 0.85 },
    { kind: 'lush', x: 4.2, y: 0.14, z: 25.5, scale: 0.95 },
    { kind: 'coconut', x: -8.5, y: 0, z: -20, scale: 0.95 },
    { kind: 'coconut', x: 8.5, y: 0, z: -20, scale: 0.95 },
  ];
  buildInstancedVegetation(group, vegSpots, geometries, materials);

  return {
    group,
    update(_dt: number, elapsed: number, buildingGlow: number, nightFactor: number) {
      fountainHandle.update(elapsed);
      matWindowEmissive.emissiveIntensity = 0.05 + buildingGlow * 1.55;
      signMat1.emissiveIntensity = 0.22 + buildingGlow * 1.05;
      signMat2.emissiveIntensity = 0.22 + buildingGlow * 1.05;
      matLampBulb.emissiveIntensity = 0.2 + nightFactor * 2.2;
      matLampPool.opacity = nightFactor * 0.45;
      lampLights.forEach((pt) => {
        pt.intensity = nightFactor * 5.2;
      });
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
