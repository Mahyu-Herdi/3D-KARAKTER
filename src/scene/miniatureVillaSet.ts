import * as THREE from 'three';
import type { VillaState } from './villaSequence';

export interface MiniatureVillaSet {
  group: THREE.Group;
  update(state: VillaState): void;
  dispose(): void;
}

/**
 * Procedural miniature-villa set. Geometry is deliberately isolated from the
 * character rigs so lighting, camera and animation can be tuned independently.
 */
export function createMiniatureVillaSet(): MiniatureVillaSet {
  const group = new THREE.Group();
  group.name = 'ZezenMiniatureVillaSet';
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  const mat = (color: number, roughness = 0.72, metalness = 0): THREE.MeshStandardMaterial => {
    const value = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    materials.add(value);
    return value;
  };
  const box = (
    name: string,
    size: [number, number, number],
    position: [number, number, number],
    material: THREE.Material,
    parent: THREE.Group = group,
  ): THREE.Mesh => {
    const geometry = new THREE.BoxGeometry(...size);
    geometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const plywood = mat(0x9a7048);
  const plywoodEdge = mat(0x6e4b2e);
  const whitePaint = mat(0xf0eee7, 0.58);
  const paintOverlay = mat(0xf0eee7, 0.58);
  const darkTrim = mat(0x252a30, 0.42);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x9ed9e8, roughness: 0.12, metalness: 0.08, transparent: true, opacity: 0.42,
    transmission: 0.35, thickness: 0.04,
  });
  materials.add(glass);
  const roofMat = mat(0x343941, 0.48);
  const grassMat = mat(0x397a42, 0.95);
  const stoneMat = mat(0xb9b8b0, 0.92);
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x168bd0, roughness: 0.16, metalness: 0.08,
    transparent: true, opacity: 0.82, clearcoat: 1, clearcoatRoughness: 0.08,
  });
  materials.add(poolMat);
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xffd38a, emissive: 0xffa43b, emissiveIntensity: 0,
    roughness: 0.32, metalness: 0.05,
  });
  materials.add(ledMat);

  // Ground board and four first-floor walls.
  box('BaseBoard', [3.8, 0.12, 2.9], [0, 0.06, 0], plywoodEdge);
  const wallY = 0.88;
  const wallHeight = 1.55;
  const wallFront = box('FrontWall', [3.15, wallHeight, 0.12], [0, wallY, 1.12], plywood);
  const wallBack = box('BackWall', [3.15, wallHeight, 0.12], [0, wallY, -1.12], plywood);
  const wallLeft = box('LeftWall', [0.12, wallHeight, 2.12], [-1.515, wallY, 0], plywood);
  const wallRight = box('RightWall', [0.12, wallHeight, 2.12], [1.515, wallY, 0], plywood);
  const wallMeshes = [wallFront, wallBack, wallLeft, wallRight];

  // Front glazing and door trim.
  box('FrontDoorFrame', [0.58, 1.18, 0.045], [-0.82, 0.68, 1.19], darkTrim);
  box('FrontDoorGlass', [0.49, 1.08, 0.018], [-0.82, 0.68, 1.218], glass);
  box('WindowFrame', [0.92, 0.72, 0.05], [0.58, 1.05, 1.19], darkTrim);
  box('WindowGlass', [0.82, 0.62, 0.018], [0.58, 1.05, 1.222], glass);

  // Sloped roof: two broad panels with dark fascia.
  const roofLeft = box('RoofLeftSlope', [1.78, 0.12, 2.55], [-0.79, 1.82, 0], roofMat);
  roofLeft.rotation.z = -0.24;
  const roofRight = box('RoofRightSlope', [1.78, 0.12, 2.55], [0.79, 1.82, 0], roofMat);
  roofRight.rotation.z = 0.24;
  const roofRidge = box('RoofRidge', [0.12, 0.14, 2.62], [0, 2.02, 0], darkTrim);
  const roofMeshes = [roofLeft, roofRight, roofRidge];

  // Upper floor, balcony and railings begin hidden and rise in the sequence.
  const upper = new THREE.Group();
  upper.name = 'UpperFloorAssembly';
  group.add(upper);
  box('UpperFloorDeck', [2.72, 0.12, 1.68], [0, 2.2, -0.15], whitePaint, upper);
  box('UpperBackWall', [2.72, 0.92, 0.1], [0, 2.72, -0.92], whitePaint, upper);
  box('UpperLeftWall', [0.1, 0.92, 1.55], [-1.31, 2.72, -0.15], whitePaint, upper);
  box('UpperRightWall', [0.1, 0.92, 1.55], [1.31, 2.72, -0.15], whitePaint, upper);
  box('BalconyDeck', [2.85, 0.09, 0.68], [0, 2.2, 1.0], plywoodEdge, upper);
  box('BalconyRailFront', [2.85, 0.06, 0.06], [0, 2.62, 1.3], darkTrim, upper);
  for (let i = 0; i < 9; i++) {
    box(`BalconyBaluster_${i}`, [0.045, 0.42, 0.045], [-1.32 + i * 0.33, 2.41, 1.3], darkTrim, upper);
  }

  // Yard, stepping stones and a shallow blue pool.
  const yard = new THREE.Group();
  yard.name = 'GardenAssembly';
  group.add(yard);
  const grassLawn = box('GrassLawn', [3.7, 0.045, 1.25], [0, 0.145, 2.0], grassMat, yard);
  const steppingStones: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    steppingStones.push(box(`SteppingStone_${i}`, [0.42, 0.06, 0.3], [-1.25 + i * 0.56, 0.2, 2.0], stoneMat, yard));
  }
  const pool = box('SwimmingPoolWater', [1.62, 0.07, 0.78], [0.82, 0.2, -1.95], poolMat, yard);
  const poolRim = box('PoolRim', [1.78, 0.12, 0.94], [0.82, 0.17, -1.95], whitePaint, yard);
  poolRim.position.y = 0.16;
  pool.position.y = 0.24;

  // Warm LED strips tucked under roof edge and balcony fascia.
  const ledStripA = box('WarmLED_Roof', [2.4, 0.025, 0.035], [0, 1.66, 1.0], ledMat);
  const ledStripB = box('WarmLED_Balcony', [2.35, 0.025, 0.035], [0, 2.13, 1.31], ledMat);

  // White finish layers cover the plywood walls without destroying the raw-wood stage.
  const paintLayers = [
    box('PaintFront', [3.16, wallHeight, 0.012], [0, wallY, 1.19], paintOverlay),
    box('PaintBack', [3.16, wallHeight, 0.012], [0, wallY, -1.19], paintOverlay),
    box('PaintLeft', [0.012, wallHeight, 2.12], [-1.58, wallY, 0], paintOverlay),
    box('PaintRight', [0.012, wallHeight, 2.12], [1.58, wallY, 0], paintOverlay),
  ];

  // A few clean facade details make the miniature read clearly in macro shots.
  box('LowerCanopy', [1.25, 0.08, 0.5], [0.95, 1.57, 1.28], darkTrim);
  box('CanopySupportL', [0.06, 0.46, 0.06], [0.42, 1.34, 1.48], darkTrim);
  box('CanopySupportR', [0.06, 0.46, 0.06], [1.48, 1.34, 1.48], darkTrim);

  upper.scale.y = 0.001;
  upper.position.y = -2.2;
  wallMeshes.forEach((wall) => { wall.scale.y = 0.001; });
  roofMeshes.forEach((roof) => { roof.visible = false; });
  yard.visible = false;
  pool.visible = false;
  poolRim.visible = false;
  steppingStones.forEach((stone) => { stone.visible = false; });
  grassLawn.visible = false;
  paintLayers.forEach((layer) => { layer.visible = false; });
  ledStripA.visible = false;
  ledStripB.visible = false;

  const update = (state: VillaState): void => {
    const wallT = THREE.MathUtils.clamp(state.t / 9.545, 0, 1);
    wallMeshes.forEach((wall) => { wall.scale.y = Math.max(0.001, wallT); });
    const roofT = THREE.MathUtils.clamp((state.t - 9.545) / 13.762, 0, 1);
    roofMeshes.forEach((roof) => { roof.visible = roofT > 0.01; roof.scale.y = Math.max(0.001, roofT); });
    const upperT = THREE.MathUtils.clamp(state.upperFloor, 0, 1);
    upper.scale.y = Math.max(0.001, upperT);
    upper.position.y = -2.2 * (1 - upperT);
    const paintT = THREE.MathUtils.clamp(state.paint, 0, 1);
    paintLayers.forEach((layer) => {
      layer.visible = paintT > 0.01;
      (layer.material as THREE.MeshStandardMaterial).opacity = paintT;
      (layer.material as THREE.MeshStandardMaterial).transparent = paintT < 0.999;
    });
    const gardenT = THREE.MathUtils.clamp(state.grass, 0, 1);
    yard.visible = gardenT > 0.01 || state.pool > 0.01;
    grassLawn.visible = gardenT > 0.01;
    (grassLawn.material as THREE.MeshStandardMaterial).opacity = gardenT;
    (grassLawn.material as THREE.MeshStandardMaterial).transparent = gardenT < 0.999;
    steppingStones.forEach((stone) => { stone.visible = gardenT > 0.35; });
    const poolT = THREE.MathUtils.clamp(state.pool, 0, 1);
    pool.scale.set(1, Math.max(0.001, poolT), 1);
    pool.visible = poolT > 0.01;
    poolRim.visible = poolT > 0.01;
    const ledT = THREE.MathUtils.clamp(state.led, 0, 1);
    ledStripA.visible = ledT > 0.01;
    ledStripB.visible = ledT > 0.01;
    ledMat.emissiveIntensity = 3.2 * ledT;
    const reveal = THREE.MathUtils.clamp(state.pullBack, 0, 1);
    group.userData.revealScale = THREE.MathUtils.lerp(1.02, 1, reveal);
  };

  return {
    group,
    update,
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
    },
  };
}
