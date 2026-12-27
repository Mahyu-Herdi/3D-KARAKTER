import * as THREE from 'three';
import { buildCoffeeSet } from '../props/coffeeSet';
import {
  buildInstancedVegetation,
  createLightPoolTexture,
  createWaterMaterial,
  type VegetationPlacement,
} from './terrainShared';

export interface MountainUpgradeInstance {
  group: THREE.Group;
  update: (dt: number, elapsed: number, buildingGlow: number, nightFactor: number) => void;
  dispose: () => void;
}

export function buildMountainUpgrade(): MountainUpgradeInstance {
  const group = new THREE.Group();
  group.name = 'GunungVillaMewah';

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

  // Stylized Low-Poly PBR Materials
  const matRock = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c626d,
      roughness: 0.88,
      metalness: 0.06,
      flatShading: true,
    }),
  );
  const matSlopeGrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b6e44,
      roughness: 0.86,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const matVillaWhite = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf0ebe3, roughness: 0.72, metalness: 0.04 }),
  );
  const matVillaSlate = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f3642, roughness: 0.65, metalness: 0.22 }),
  );
  const matDeckWood = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8d5b3a, roughness: 0.78, metalness: 0.04 }),
  );
  const matGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x84c3d9,
      emissive: 0xffc670,
      emissiveIntensity: 0.14,
      roughness: 0.09,
      metalness: 0.45,
      transparent: true,
      opacity: 0.84,
    }),
  );
  const matWarmBulb = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d6,
      emissive: 0xffbe5e,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    }),
  );
  const matMist = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdce8f5,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const poolTex = createLightPoolTexture();
  textures.push(poolTex);
  const matPoolGlow = trackMat(
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  // 1. Sculpted Mountain Massif + Stepped Terrace Slopes
  const buildPeakMesh = (
    radius: number,
    height: number,
    radialSegs: number,
    seed: number,
    mat: THREE.Material,
  ) => {
    const geo = new THREE.ConeGeometry(radius, height, radialSegs, 5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n = 1 + Math.sin(x * 0.25 + seed) * 0.14 + Math.cos(z * 0.22 - seed) * 0.14;
      pos.setXYZ(i, x * n, y, z * n);
    }
    geo.computeVertexNormals();
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Back majestic peaks
  const mainPeak = buildPeakMesh(28, 30, 10, 0.7, matRock);
  mainPeak.position.set(0, 14.5, -18);
  group.add(mainPeak);

  const leftPeak = buildPeakMesh(22, 23, 9, 2.1, matSlopeGrass);
  leftPeak.position.set(-20, 11.0, -14);
  group.add(leftPeak);

  const rightPeak = buildPeakMesh(23, 25, 9, 3.8, matRock);
  rightPeak.position.set(21, 12.0, -15);
  group.add(rightPeak);

  // Lower foothill base skirt (leaves clean space around z = +18 for tunnel/highway in Full World)
  const baseSlope = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(28, 36, 6.2, 16)),
    matSlopeGrass,
  );
  baseSlope.position.set(0, 3.1, -2);
  baseSlope.receiveShadow = true;
  baseSlope.castShadow = true;
  group.add(baseSlope);

  // Elevated Scenic Terrace Plateau (y = 6.2)
  const terraceDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(24, 0.65, 16)),
    matDeckWood,
  );
  terraceDeck.position.set(0, 6.0, 2.2);
  terraceDeck.receiveShadow = true;
  terraceDeck.castShadow = true;
  group.add(terraceDeck);

  // Glass safety balustrade along front valley view
  const railGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(23.6, 0.95, 0.1)),
    matGlass,
  );
  railGlass.position.set(0, 6.8, 10.05);
  group.add(railGlass);

  // 2. Modern Multi-Level Glass Luxury Villa (Main Center Villa)
  const mainVilla = new THREE.Group();
  mainVilla.name = 'LuxuryMountainVilla';
  mainVilla.position.set(-4.2, 6.32, -1.6);

  // Ground floor living wing
  const v1Body = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.5, 3.6, 6.6)),
    matVillaWhite,
  );
  v1Body.position.set(0, 1.8, 0);
  v1Body.castShadow = true;
  v1Body.receiveShadow = true;
  mainVilla.add(v1Body);

  const v1Glass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, 2.7, 0.18)),
    matGlass,
  );
  v1Glass.position.set(0, 1.75, 3.35);
  mainVilla.add(v1Glass);

  // Cantilevered upper floor suite
  const v2Body = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.8, 3.2, 5.4)),
    matVillaSlate,
  );
  v2Body.position.set(1.6, 5.2, 0.6);
  v2Body.castShadow = true;
  v2Body.receiveShadow = true;
  mainVilla.add(v2Body);

  const v2Glass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.4, 2.3, 0.18)),
    matGlass,
  );
  v2Glass.position.set(1.6, 5.15, 3.35);
  mainVilla.add(v2Glass);

  // Flat overhang architectural roofs
  const roof1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.6, 0.28, 7.8)),
    matDeckWood,
  );
  roof1.position.set(0, 3.74, 0.4);
  roof1.castShadow = true;
  mainVilla.add(roof1);

  const roof2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.9, 0.28, 6.4)),
    matVillaWhite,
  );
  roof2.position.set(1.6, 6.94, 0.8);
  roof2.castShadow = true;
  mainVilla.add(roof2);

  group.add(mainVilla);

  // 2B. Upper Slope Guest Villa (Right Side)
  const guestVilla = new THREE.Group();
  guestVilla.position.set(12.2, 7.8, -5.2);
  guestVilla.rotation.y = -0.35;

  const gvPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.2, 2.2, 6.4)),
    matRock,
  );
  gvPlinth.position.y = -0.9;
  guestVilla.add(gvPlinth);

  const gvBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 3.1, 5.4)),
    matVillaWhite,
  );
  gvBody.position.y = 1.65;
  gvBody.castShadow = true;
  guestVilla.add(gvBody);

  const gvGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 2.2, 0.16)),
    matGlass,
  );
  gvGlass.position.set(0, 1.65, 2.74);
  guestVilla.add(gvGlass);

  const gvRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.1, 0.3, 6.2)),
    matVillaSlate,
  );
  gvRoof.position.y = 3.35;
  gvRoof.castShadow = true;
  guestVilla.add(gvRoof);

  group.add(guestVilla);

  // 3. Infinity Swimming Pool + Cascading Stream with Water Shader
  const waterHandle = createWaterMaterial(materials, { color: 0x2299ad, opacity: 0.86, waveScale: 0.045 });
  const poolBasin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.4, 0.45, 5.2)),
    matVillaSlate,
  );
  poolBasin.position.set(6.8, 6.18, 3.6);
  poolBasin.receiveShadow = true;
  group.add(poolBasin);

  const poolSurface = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(7.8, 4.6, 16, 12)),
    waterHandle.material,
  );
  poolSurface.rotation.x = -Math.PI / 2;
  poolSurface.position.set(6.8, 6.44, 3.6);
  group.add(poolSurface);

  // Cascading water fall spill down front slope
  const waterfall = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.6, 6.2, 8, 12)),
    waterHandle.material,
  );
  waterfall.rotation.x = -0.35;
  waterfall.position.set(6.8, 3.2, 10.6);
  group.add(waterfall);

  // Terrace Coffee Lounge Set
  const loungeCoffee = buildCoffeeSet({ includeTableAndChairs: true, cupCount: 2 });
  loungeCoffee.group.position.set(-5.5, 6.32, 6.4);
  group.add(loungeCoffee.group);

  // 4. Warm Villa Lighting (2 PointLights + emissive sconces + pools)
  const villaLights: THREE.PointLight[] = [];
  const sconceGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.2));
  const poolGlowGeo = trackGeo(new THREE.PlaneGeometry(5.5, 5.5));
  [
    [-7.5, 8.2, 2.2, true],
    [1.0, 8.2, 2.2, true],
    [12.2, 9.6, -2.4, false],
  ].forEach(([lx, ly, lz, addPt]) => {
    const sconce = new THREE.Mesh(sconceGeo, matWarmBulb);
    sconce.position.set(lx as number, ly as number, lz as number);
    group.add(sconce);

    const glow = new THREE.Mesh(poolGlowGeo, matPoolGlow);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(lx as number, 6.36, (lz as number) + 1.4);
    group.add(glow);

    if (addPt) {
      const pt = new THREE.PointLight(0xffbd6b, 0.0, 24, 1.5);
      pt.position.set(lx as number, (ly as number) - 0.3, (lz as number) + 0.8);
      group.add(pt);
      villaLights.push(pt);
    }
  });

  // 5. Valley Mist Layers (subtle low-lying drifting fog ribbons)
  const mistPlanes: THREE.Mesh[] = [];
  const mistGeo = trackGeo(new THREE.PlaneGeometry(34, 12));
  [
    [-14, 2.6, 12.5, 0.12],
    [16, 3.2, 11.5, -0.1],
    [0, 1.8, 17.5, 0.04],
  ].forEach(([mx, my, mz, rot]) => {
    const m = new THREE.Mesh(mistGeo, matMist);
    m.rotation.x = -Math.PI / 2 + 0.15;
    m.rotation.z = rot;
    m.position.set(mx, my, mz);
    group.add(m);
    mistPlanes.push(m);
  });

  // 6. Pine & Lush Instanced Mountain Forest
  const vegSpots: VegetationPlacement[] = [
    { kind: 'pine', x: -16, y: 5.5, z: 3, scale: 1.3 },
    { kind: 'pine', x: -19, y: 4.8, z: -2, scale: 1.45 },
    { kind: 'pine', x: -14, y: 6.2, z: -8, scale: 1.25 },
    { kind: 'pine', x: 17, y: 5.4, z: 2, scale: 1.35 },
    { kind: 'pine', x: 20, y: 4.6, z: -4, scale: 1.5 },
    { kind: 'pine', x: 6, y: 7.4, z: -11, scale: 1.4 },
    { kind: 'pine', x: -4, y: 7.8, z: -12, scale: 1.55 },
    { kind: 'pine', x: -24, y: 1.8, z: 8, scale: 1.2 },
    { kind: 'pine', x: 24, y: 1.6, z: 8, scale: 1.25 },
    { kind: 'lush', x: -12, y: 5.8, z: 7.2, scale: 0.95 },
    { kind: 'lush', x: 13.5, y: 5.8, z: 6.5, scale: 0.9 },
    { kind: 'lush', x: -18, y: 0.2, z: 14, scale: 1.15 },
    { kind: 'lush', x: 18, y: 0.2, z: 14, scale: 1.1 },
  ];
  buildInstancedVegetation(group, vegSpots, geometries, materials);

  return {
    group,
    update(dt: number, elapsed: number, buildingGlow: number, nightFactor: number) {
      loungeCoffee.update(dt, elapsed);
      waterHandle.update(elapsed);

      matGlass.emissiveIntensity = 0.06 + buildingGlow * 1.35;
      matWarmBulb.emissiveIntensity = 0.25 + nightFactor * 2.1;
      matPoolGlow.opacity = nightFactor * 0.42;
      villaLights.forEach((pt) => {
        pt.intensity = nightFactor * 5.0;
      });

      mistPlanes.forEach((m, i) => {
        m.position.x += Math.sin(elapsed * 0.35 + i * 2.1) * dt * 0.65;
      });
    },
    dispose() {
      loungeCoffee.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
