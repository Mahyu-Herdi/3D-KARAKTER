import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

export type VegetationKind = 'lush' | 'coconut' | 'banana' | 'pine';

export interface VegetationPlacement {
  kind: VegetationKind;
  x: number;
  y: number;
  z: number;
  scale?: number;
  rotY?: number;
}

export interface WaterShaderHandle {
  material: THREE.MeshStandardMaterial;
  update: (elapsed: number) => void;
}

export function createLightPoolTexture(): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 220, 145, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 198, 105, 0.34)');
  grad.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(
  title: string,
  subtitle: string,
  bgHex = '#233142',
  accentHex = '#f5b952',
  textHex = '#faf5eb',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 64 : 80);

  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = '600 26px sans-serif';
    ctx.fillText(subtitle, 256, 114);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaterMaterial(
  materials: THREE.Material[],
  options: { color?: number; opacity?: number; waveScale?: number } = {},
): WaterShaderHandle {
  const { color = 0x1d8294, opacity = 0.84, waveScale = 0.085 } = options;

  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.075,
    metalness: 0.65,
    transparent: true,
    opacity,
    envMapIntensity: 1.35,
  });

  const uniforms = {
    uTime: { value: 0 },
    uWaveScale: { value: waveScale },
  };

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWaveScale = uniforms.uWaveScale;

    shader.vertexShader =
      'uniform float uTime;\nuniform float uWaveScale;\nvarying vec2 vWaterWorldXZ;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 wPos = modelMatrix * vec4(transformed, 1.0);
        float w1 = sin(wPos.x * 0.65 + uTime * 1.9) * cos(wPos.z * 0.55 + uTime * 1.4);
        float w2 = sin((wPos.x + wPos.z) * 1.1 - uTime * 2.5);
        transformed.y += (w1 * 0.65 + w2 * 0.35) * uWaveScale;
        vWaterWorldXZ = wPos.xz;
        `,
      );

    shader.fragmentShader =
      'uniform float uTime;\nvarying vec2 vWaterWorldXZ;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float ripple = sin(vWaterWorldXZ.x * 1.4 + uTime * 2.2) * cos(vWaterWorldXZ.y * 1.3 - uTime * 1.7);
        diffuseColor.rgb += vec3(0.03, 0.07, 0.08) * max(0.0, ripple);
        `,
      );
  };
  material.customProgramCacheKey = () => `stylized-water-${waveScale}`;

  materials.push(material);

  return {
    material,
    update(elapsed: number) {
      uniforms.uTime.value = elapsed;
    },
  };
}

function deformIcoGeometry(radius: number, seedOffset: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      1 +
      Math.sin(x * 2.4 + seedOffset) * 0.12 +
      Math.cos(y * 2.8 - seedOffset * 0.7) * 0.1 +
      Math.sin(z * 2.1 + seedOffset * 1.3) * 0.11;
    pos.setXYZ(i, x * n, y * n, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildLushCrownGeometry(): THREE.BufferGeometry {
  const g1 = deformIcoGeometry(1.15, 0.5);
  g1.translate(0, 3.05, 0);
  const g2 = deformIcoGeometry(0.88, 2.1);
  g2.translate(0.58, 2.55, 0.3);
  const g3 = deformIcoGeometry(0.82, 4.3);
  g3.translate(-0.52, 2.65, -0.35);
  const merged = BufferGeometryUtils.mergeGeometries([g1, g2, g3], false);
  g1.dispose();
  g2.dispose();
  g3.dispose();
  return merged;
}

function buildPineCrownGeometry(): THREE.BufferGeometry {
  const c1 = new THREE.ConeGeometry(1.25, 1.85, 7);
  c1.translate(0, 2.25, 0);
  const c2 = new THREE.ConeGeometry(1.0, 1.65, 7);
  c2.translate(0, 3.25, 0);
  const c3 = new THREE.ConeGeometry(0.7, 1.35, 7);
  c3.translate(0, 4.15, 0);
  const merged = BufferGeometryUtils.mergeGeometries([c1, c2, c3], false);
  c1.dispose();
  c2.dispose();
  c3.dispose();
  return merged;
}

function buildCoconutTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const rBot = 0.24 * (1 - t * 0.48);
    const rTop = 0.24 * (1 - (t + 1 / segs) * 0.48);
    const seg = new THREE.CylinderGeometry(rTop, rBot, 0.88, 7);
    const curveX = Math.pow(t, 1.55) * 0.95;
    seg.rotateZ(-0.08 - t * 0.22);
    seg.translate(curveX, 0.42 + i * 0.82, 0);
    parts.push(seg);
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function buildCoconutFrondsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const frondCount = 7;
  for (let i = 0; i < frondCount; i++) {
    const ang = (i / frondCount) * Math.PI * 2;
    const inner = new THREE.BoxGeometry(0.32, 0.08, 1.25);
    inner.rotateX(-0.22);
    inner.translate(0, 0.16, 0.65);

    const outer = new THREE.BoxGeometry(0.26, 0.06, 1.15);
    outer.rotateX(0.38);
    outer.translate(0, -0.02, 1.65);

    const pair = BufferGeometryUtils.mergeGeometries([inner, outer], false);
    inner.dispose();
    outer.dispose();
    pair.rotateY(ang);
    pair.translate(0.92, 5.18, 0);
    parts.push(pair);
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function buildCoconutNutsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const nut = new THREE.IcosahedronGeometry(0.16, 0);
    nut.translate(0.92 + Math.cos(a) * 0.2, 4.92, Math.sin(a) * 0.2);
    parts.push(nut);
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function buildBananaLeavesGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const leaf = new THREE.BoxGeometry(0.54, 0.05, 1.48);
    leaf.rotateX(0.26 + (i % 2) * 0.14);
    leaf.translate(0, 0.1, 0.72);
    leaf.rotateY(a);
    leaf.translate(0, 2.05, 0);
    parts.push(leaf);
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

export function buildInstancedVegetation(
  parent: THREE.Object3D,
  placements: VegetationPlacement[],
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): void {
  const byKind: Record<VegetationKind, VegetationPlacement[]> = {
    lush: [],
    coconut: [],
    banana: [],
    pine: [],
  };
  placements.forEach((p) => byKind[p.kind].push(p));

  const dummy = new THREE.Object3D();

  // Shared materials
  const matBark = new THREE.MeshStandardMaterial({
    color: 0x6b4a33,
    roughness: 0.9,
    metalness: 0.02,
    flatShading: true,
  });
  const matLushLeaf = new THREE.MeshStandardMaterial({
    color: 0x458b3c,
    roughness: 0.84,
    metalness: 0.02,
    flatShading: true,
  });
  const matPineLeaf = new THREE.MeshStandardMaterial({
    color: 0x2b5e40,
    roughness: 0.86,
    metalness: 0.02,
    flatShading: true,
  });
  const matPalmTrunk = new THREE.MeshStandardMaterial({
    color: 0x7d5a3c,
    roughness: 0.88,
    flatShading: true,
  });
  const matPalmLeaf = new THREE.MeshStandardMaterial({
    color: 0x4b993e,
    roughness: 0.78,
    flatShading: true,
  });
  const matNut = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.82,
    flatShading: true,
  });
  const matBananaTrunk = new THREE.MeshStandardMaterial({
    color: 0x699c3c,
    roughness: 0.82,
    flatShading: true,
  });
  const matBananaLeaf = new THREE.MeshStandardMaterial({
    color: 0x5cb342,
    roughness: 0.76,
    flatShading: true,
  });
  materials.push(
    matBark,
    matLushLeaf,
    matPineLeaf,
    matPalmTrunk,
    matPalmLeaf,
    matNut,
    matBananaTrunk,
    matBananaLeaf,
  );

  // 1. Lush Trees
  if (byKind.lush.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7);
    trunkGeo.translate(0, 1.1, 0);
    const crownGeo = buildLushCrownGeometry();
    geometries.push(trunkGeo, crownGeo);

    const trunks = new THREE.InstancedMesh(trunkGeo, matBark, byKind.lush.length);
    const crowns = new THREE.InstancedMesh(crownGeo, matLushLeaf, byKind.lush.length);
    trunks.castShadow = true;
    trunks.receiveShadow = true;
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    const shade = new THREE.Color();
    byKind.lush.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY ?? idx * 1.1, 0);
      dummy.scale.setScalar(p.scale ?? 1);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      crowns.setMatrixAt(idx, dummy.matrix);
      shade.setHex(idx % 3 === 0 ? 0x4b9441 : idx % 3 === 1 ? 0x3e8037 : 0x55a147);
      crowns.setColorAt(idx, shade);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    parent.add(trunks, crowns);
  }

  // 2. Pine Trees
  if (byKind.pine.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 1.9, 6);
    trunkGeo.translate(0, 0.95, 0);
    const crownGeo = buildPineCrownGeometry();
    geometries.push(trunkGeo, crownGeo);

    const trunks = new THREE.InstancedMesh(trunkGeo, matBark, byKind.pine.length);
    const crowns = new THREE.InstancedMesh(crownGeo, matPineLeaf, byKind.pine.length);
    trunks.castShadow = true;
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    byKind.pine.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY ?? idx * 0.85, 0);
      dummy.scale.setScalar(p.scale ?? 1);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      crowns.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    parent.add(trunks, crowns);
  }

  // 3. Coconut Trees
  if (byKind.coconut.length > 0) {
    const trunkGeo = buildCoconutTrunkGeometry();
    const frondsGeo = buildCoconutFrondsGeometry();
    const nutsGeo = buildCoconutNutsGeometry();
    geometries.push(trunkGeo, frondsGeo, nutsGeo);

    const trunks = new THREE.InstancedMesh(trunkGeo, matPalmTrunk, byKind.coconut.length);
    const fronds = new THREE.InstancedMesh(frondsGeo, matPalmLeaf, byKind.coconut.length);
    const nuts = new THREE.InstancedMesh(nutsGeo, matNut, byKind.coconut.length);
    trunks.castShadow = true;
    fronds.castShadow = true;
    fronds.receiveShadow = true;

    byKind.coconut.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY ?? idx * 1.4, 0);
      dummy.scale.setScalar(p.scale ?? 1);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      fronds.setMatrixAt(idx, dummy.matrix);
      nuts.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    fronds.instanceMatrix.needsUpdate = true;
    nuts.instanceMatrix.needsUpdate = true;
    parent.add(trunks, fronds, nuts);
  }

  // 4. Banana Trees
  if (byKind.banana.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.17, 2.05, 7);
    trunkGeo.translate(0, 1.02, 0);
    const leavesGeo = buildBananaLeavesGeometry();
    geometries.push(trunkGeo, leavesGeo);

    const trunks = new THREE.InstancedMesh(trunkGeo, matBananaTrunk, byKind.banana.length);
    const leaves = new THREE.InstancedMesh(leavesGeo, matBananaLeaf, byKind.banana.length);
    trunks.castShadow = true;
    leaves.castShadow = true;

    byKind.banana.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY ?? idx * 1.9, 0);
      dummy.scale.setScalar(p.scale ?? 1);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      leaves.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    parent.add(trunks, leaves);
  }
}

export interface MountainHorizonHandle {
  group: THREE.Group;
  updateAtmosphere: (fogColor: THREE.Color) => void;
}

export function createMountainHorizon(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): MountainHorizonHandle {
  const group = new THREE.Group();
  group.name = 'MountainSilhouetteRings';

  const rings: {
    mesh: THREE.Mesh;
    mat: THREE.MeshLambertMaterial;
    baseColor: THREE.Color;
    fogBlend: number;
  }[] = [];

  const ringSpecs = [
    { radius: 230, baseH: 38, amp: 18, color: 0x264434, fogBlend: 0.12, phase: 0.0 },
    { radius: 300, baseH: 52, amp: 24, color: 0x2e4a5c, fogBlend: 0.36, phase: 1.7 },
    { radius: 370, baseH: 68, amp: 30, color: 0x4b5c82, fogBlend: 0.62, phase: 3.1 },
  ];

  ringSpecs.forEach((spec, idx) => {
    const geo = new THREE.CylinderGeometry(spec.radius, spec.radius + 14, spec.baseH, 96, 5, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const normY = (y + spec.baseH * 0.5) / spec.baseH;
      const angle = Math.atan2(z, x);
      const wave =
        Math.sin(angle * (5 + idx) + spec.phase) * 0.5 +
        Math.sin(angle * (11 + idx * 2) - spec.phase * 1.4) * 0.32 +
        Math.cos(angle * 19 + spec.phase * 0.8) * 0.18;
      const sculptedY = normY * (spec.baseH + wave * spec.amp) - 2;
      pos.setY(i, sculptedY);
    }
    geo.computeVertexNormals();
    geometries.push(geo);

    const baseColor = new THREE.Color(spec.color);
    const mat = new THREE.MeshLambertMaterial({
      color: baseColor.clone(),
      side: THREE.DoubleSide,
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    rings.push({ mesh, mat, baseColor, fogBlend: spec.fogBlend });
  });

  // Low rolling distant foothills (flattened dark SphereGeometry for parallax)
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x2a4536 });
  materials.push(hillMat);
  const hillGeo = new THREE.SphereGeometry(28, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  geometries.push(hillGeo);

  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + 0.18;
    const dist = 160 + (i % 3) * 20;
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.position.set(Math.cos(angle) * dist, -1.2, Math.sin(angle) * dist);
    hill.scale.set(1.25 + (i % 3) * 0.35, 0.32 + (i % 2) * 0.12, 0.95 + (i % 4) * 0.2);
    hill.rotation.y = angle;
    group.add(hill);
  }

  return {
    group,
    updateAtmosphere(fogColor: THREE.Color) {
      rings.forEach((r) => {
        r.mat.color.copy(r.baseColor).lerp(fogColor, r.fogBlend);
      });
    },
  };
}
