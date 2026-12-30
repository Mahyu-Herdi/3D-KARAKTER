import * as THREE from 'three';
import type { TaniMaterialSet } from './taniMaterials';
import { createSteamWispPool, type BuiltTaniProp } from './taniPropsPart1';

function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addRoundedExtrude(
  shape: THREE.Shape,
  depth: number,
  bevel: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.ExtrudeGeometry {
  const g = trackGeo(
    new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 20,
    }),
  );
  g.translate(0, 0, -depth * 0.5);
  return g;
}

// -------------------------------------------------------------------------
// 13. SAUNG SAWAH (Cozy elevated wooden/bamboo rice field hut with thatched roof)
// -------------------------------------------------------------------------
export function buildSaung(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'SaungSawah';

  // Concrete/stone footing pads grounded flush at y = 0.000
  const postCoords: Array<[number, number]> = [
    [-0.95, -0.82],
    [0.95, -0.82],
    [-0.95, 0.82],
    [0.95, 0.82],
  ];
  postCoords.forEach(([px, pz]) => {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 16)), m.ironForged, px, 0.05, pz);
    // Sturdy slightly organic rounded timber corner stilts
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.068, 0.078, 2.25, 16)), m.woodAged, px, 1.18, pz);
  });

  // Raised floor cross beams
  ([-0.82, 0.82] as const).forEach((pz) => {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.15, 14)), m.woodDark, 0, 0.72, pz, 0, 0, Math.PI / 2);
  });
  ([-0.95, 0.95] as const).forEach((px) => {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.9, 14)), m.woodDark, px, 0.72, 0, Math.PI / 2, 0, 0);
  });

  // Smooth rounded bamboo deck slats
  for (let i = -7; i <= 7; i++) {
    addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.036, 2.02, 4, 10)), m.bambooPole, 0, 0.79, i * 0.115, 0, 0, Math.PI / 2);
  }

  // Front wooden ladder steps leading cleanly down to y = 0.000
  ([-0.28, 0.28] as const).forEach((lx) => {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.04, 1.38),
      new THREE.Vector3(lx, 0.78, 0.9),
    ]);
    addMesh(root, trackGeo(new THREE.TubeGeometry(railCurve, 10, 0.032, 10, false)), m.woodWarm);
  });
  for (let s = 0; s < 3; s++) {
    const t = (s + 0.6) / 3.2;
    addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.025, 0.56, 4, 10)), m.bambooPole, 0, 0.04 + t * 0.74, 1.38 - t * 0.48, 0, 0, Math.PI / 2);
  }

  // Half-railing bamboo fence on back & sides
  const railHeight = 1.24;
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1.9, 12)), m.bambooPole, 0, railHeight, -0.82, 0, 0, Math.PI / 2);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1.64, 12)), m.bambooPole, -0.95, railHeight, 0, Math.PI / 2, 0, 0);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1.64, 12)), m.bambooPole, 0.95, railHeight, 0, Math.PI / 2, 0, 0);

  // Diagonal corner knee braces
  postCoords.forEach(([px, pz]) => {
    const dirX = px > 0 ? -1 : 1;
    const brCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 1.72, pz),
      new THREE.Vector3(px + dirX * 0.42, 2.22, pz),
    ]);
    addMesh(root, trackGeo(new THREE.TubeGeometry(brCurve, 8, 0.028, 10, false)), m.woodDark);
  });

  // Top roof beam collar
  ([-0.82, 0.82] as const).forEach((pz) => {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.25, 14)), m.woodDark, 0, 2.28, pz, 0, 0, Math.PI / 2);
  });
  ([-0.95, 0.95] as const).forEach((px) => {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.95, 14)), m.woodDark, px, 2.28, 0, Math.PI / 2, 0, 0);
  });

  // Steep pitched thatched rumbia roof with gentle organic curved eaves
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.52, -0.05);
  roofShape.quadraticCurveTo(-0.85, 0.42, 0, 1.05);
  roofShape.quadraticCurveTo(0.85, 0.42, 1.52, -0.05);
  roofShape.lineTo(1.44, -0.18);
  roofShape.quadraticCurveTo(0.75, 0.24, 0, 0.82);
  roofShape.quadraticCurveTo(-0.75, 0.24, -1.44, -0.18);
  roofShape.closePath();
  const roofGeo = addRoundedExtrude(roofShape, 2.86, 0.045, trackGeo);
  roofGeo.rotateY(Math.PI / 2);
  addMesh(root, roofGeo, m.rumbiaThatch, 0, 2.26, 0);

  // Subtle zinc ridge cap running along apex of thatched roof
  const ridgeGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 2.94, 16, 1, false, 0, Math.PI));
  ridgeGeo.rotateZ(Math.PI / 2);
  addMesh(root, ridgeGeo, m.zincTrim, 0, 3.3, 0, -Math.PI * 0.5, 0, 0);

  return { root, shadowScale: [2.4, 2.4] };
}

// -------------------------------------------------------------------------
// 14. KOPI HITAM MENGEPUL (Smooth enamel/ceramic cup + saucer + spoon + steam)
// -------------------------------------------------------------------------
export function buildKopi(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'KopiHitamMengepul';

  // Sculpted ceramic saucer grounded at y = 0.000
  const saucerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.18, 0.015),
    new THREE.Vector2(0.28, 0.052),
    new THREE.Vector2(0.29, 0.068),
    new THREE.Vector2(0.265, 0.072),
    new THREE.Vector2(0.16, 0.03),
    new THREE.Vector2(0.0, 0.025),
  ];
  addMesh(root, trackGeo(new THREE.LatheGeometry(saucerPts, 40)), m.ceramicCream);
  addMesh(root, trackGeo(new THREE.TorusGeometry(0.275, 0.005, 8, 40)), m.harvesterEmerald, 0, 0.066, 0, Math.PI / 2, 0, 0);

  // Smooth rounded classic coffee cup (LatheGeometry)
  const cupPts = [
    new THREE.Vector2(0.0, 0.026),
    new THREE.Vector2(0.105, 0.026),
    new THREE.Vector2(0.12, 0.05),
    new THREE.Vector2(0.148, 0.16),
    new THREE.Vector2(0.158, 0.275),
    new THREE.Vector2(0.146, 0.285),
    new THREE.Vector2(0.132, 0.27),
    new THREE.Vector2(0.122, 0.15),
    new THREE.Vector2(0.095, 0.05),
    new THREE.Vector2(0.0, 0.048),
  ];
  addMesh(root, trackGeo(new THREE.LatheGeometry(cupPts, 40)), m.ceramicCream);
  addMesh(root, trackGeo(new THREE.TorusGeometry(0.152, 0.006, 8, 40)), m.harvesterEmerald, 0, 0.278, 0, Math.PI / 2, 0, 0);

  // Curved ergonomic cup handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.142, 0.24, 0),
    new THREE.Vector3(0.23, 0.22, 0),
    new THREE.Vector3(0.235, 0.12, 0),
    new THREE.Vector3(0.135, 0.09, 0),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(handleCurve, 18, 0.017, 12, false)), m.ceramicCream);

  // Glossy hot black coffee surface + delicate tan crema rim ring
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.014, 36)), m.coffeeLiquid, 0, 0.238, 0);
  addMesh(root, trackGeo(new THREE.TorusGeometry(0.124, 0.009, 8, 36)), m.saltedFish, 0, 0.244, 0, Math.PI / 2, 0, 0);

  // Resting stainless teaspoon on saucer
  const spHandle = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.055, 0.2),
    new THREE.Vector3(0.08, 0.06, 0.175),
    new THREE.Vector3(0.19, 0.065, 0.155),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(spHandle, 12, 0.007, 8, false)), m.steelClean);
  const spBowl = addMesh(root, trackGeo(new THREE.SphereGeometry(0.032, 14, 10)), m.steelClean, -0.105, 0.054, 0.205);
  spBowl.scale.set(1.25, 0.25, 0.78);

  const animate = createSteamWispPool(root, m.steamSpriteTex, 7, 0.28, 0.08, 0.56, 0.14, trackMat);
  return { root, shadowScale: [0.46, 0.46], animate };
}

// -------------------------------------------------------------------------
// Helper: Organic rounded raised paddy plot frame with bunds (pematang)
// -------------------------------------------------------------------------
function buildPaddyBasePlot(
  parent: THREE.Group,
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  hasWater: boolean,
  isDry: boolean,
) {
  const outer = new THREE.Shape();
  outer.moveTo(-1.45, -1.2);
  outer.lineTo(1.45, -1.2);
  outer.quadraticCurveTo(1.56, -1.2, 1.56, -1.08);
  outer.lineTo(1.56, 1.08);
  outer.quadraticCurveTo(1.56, 1.2, 1.45, 1.2);
  outer.lineTo(-1.45, 1.2);
  outer.quadraticCurveTo(-1.56, 1.2, -1.56, 1.08);
  outer.lineTo(-1.56, -1.08);
  outer.quadraticCurveTo(-1.56, -1.2, -1.45, -1.2);

  // Low-profile rounded base earth mound grounded cleanly at y = 0.000
  addMesh(parent, addRoundedExtrude(outer, 0.07, 0.02, trackGeo), m.mudBund, 0, 0.055, 0, Math.PI / 2, 0, 0);

  // Shallow mud soil interior bed nestled gently inside the bund
  const inner = new THREE.Shape();
  inner.moveTo(-1.26, -0.96);
  inner.lineTo(1.26, -0.96);
  inner.lineTo(1.26, 0.96);
  inner.lineTo(-1.26, 0.96);
  inner.closePath();
  addMesh(parent, addRoundedExtrude(inner, 0.024, 0.01, trackGeo), isDry ? m.mudBund : m.mudSoil, 0, 0.076, 0, Math.PI / 2, 0, 0);

  // Low natural rounded grassy bund berms (pematang sawah) around perimeter
  const bundPts: Array<[THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(-1.4, 0.11, -1.1), new THREE.Vector3(1.4, 0.11, -1.1)],
    [new THREE.Vector3(-1.4, 0.11, 1.1), new THREE.Vector3(1.4, 0.11, 1.1)],
    [new THREE.Vector3(-1.42, 0.11, -1.06), new THREE.Vector3(-1.42, 0.11, 1.06)],
    [new THREE.Vector3(1.42, 0.11, -1.06), new THREE.Vector3(1.42, 0.11, 1.06)],
  ];
  bundPts.forEach(([p0, p1]) => {
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const curve = new THREE.CatmullRomCurve3([p0, new THREE.Vector3(mid.x, mid.y + 0.01, mid.z), p1]);
    const berm = addMesh(parent, trackGeo(new THREE.TubeGeometry(curve, 16, 0.145, 14, false)), m.grassBund);
    berm.scale.y = 0.44;
    berm.position.y = 0.048;
  });

  if (hasWater) {
    const w = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.62, 1.98)), m.paddyWater);
    w.rotation.x = -Math.PI / 2;
    w.position.y = 0.102;
    w.receiveShadow = true;
    parent.add(w);
  }
}

// -------------------------------------------------------------------------
// 15. SAWAH BERLUMPUR (Low-profile wet plowed muddy paddy stage, matte soil)
// -------------------------------------------------------------------------
export function buildSawahLumpur(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'SawahBerlumpur';

  buildPaddyBasePlot(root, m, trackGeo, true, false);

  // Low organic muddy plowing ridges peeking softly above shallow matte water
  for (let i = -3; i <= 3; i++) {
    const wobble = Math.sin(i * 1.7) * 0.012;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.15, 0.072 + wobble * 0.4, i * 0.24),
      new THREE.Vector3(-0.35, 0.092 - wobble * 0.5, i * 0.24 + 0.022),
      new THREE.Vector3(0.42, 0.078 + wobble * 0.6, i * 0.24 - 0.022),
      new THREE.Vector3(1.15, 0.088 - wobble * 0.3, i * 0.24),
    ]);
    const ridge = addMesh(root, trackGeo(new THREE.TubeGeometry(curve, 22, 0.074, 12, false)), m.mudSoil);
    ridge.scale.y = 0.34;
    ridge.position.y = 0.072;
  }

  return { root, shadowScale: [2.8, 2.3] };
}

function buildRiceBladeGeometry(
  height: number,
  arch: number,
  width: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const segs = 6;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = Math.sin(t * Math.PI * 0.52) * height;
    const z = t * t * arch;
    const w = width * (1 - t * 0.85);
    positions.push(-w, y, z, w, y, z);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// -------------------------------------------------------------------------
// 16. SAWAH PADI HIJAU (Rows of lush swaying emerald rice clumps)
// -------------------------------------------------------------------------
export function buildSawahHijau(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'SawahPadiHijau';

  buildPaddyBasePlot(root, m, trackGeo, true, false);

  const bladeGeo = buildRiceBladeGeometry(0.56, 0.18, 0.024, trackGeo);
  const rows = 6;
  const cols = 7;
  const bladesPerClump = 7;
  const total = rows * cols * bladesPerClump;
  const inst = new THREE.InstancedMesh(bladeGeo, m.riceStalkGreen, total);
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const baseMats: THREE.Matrix4[] = [];
  const phases: number[] = [];
  const tint = new THREE.Color();
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -1.04 + c * 0.345 + (((r * 13 + c * 7) % 5) - 2) * 0.015;
      const cz = -0.78 + r * 0.31 + (((r * 5 + c * 11) % 5) - 2) * 0.015;
      for (let b = 0; b < bladesPerClump; b++) {
        const ang = (b / bladesPerClump) * Math.PI * 2 + (r * 0.4 + c * 0.7);
        dummy.position.set(cx + Math.cos(ang) * 0.025, 0.088, cz + Math.sin(ang) * 0.025);
        dummy.rotation.set(0.08 + (b % 3) * 0.09, ang, 0);
        const sc = 0.85 + (((r * 17 + c * 23 + b * 31) % 100) / 100) * 0.32;
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
        baseMats.push(dummy.matrix.clone());
        phases.push(cx * 1.1 + cz * 0.7);
        tint.setHSL(0.28 + ((b % 3) - 1) * 0.015, 0.56, 0.38 + (b % 2) * 0.05);
        inst.setColorAt(idx, tint);
        idx++;
      }
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  const fieldPivot = new THREE.Group();
  fieldPivot.add(inst);
  root.add(fieldPivot);

  return {
    root,
    shadowScale: [2.8, 2.3],
    animate: (_dt, elapsed) => {
      fieldPivot.rotation.z = Math.sin(elapsed * 1.45) * 0.018;
      fieldPivot.rotation.x = Math.cos(elapsed * 1.15) * 0.012;
      void baseMats;
      void phases;
    },
  };
}

// -------------------------------------------------------------------------
// 17. SAWAH PADI MENGUNING (Harvest-ready golden bowing rice panicles)
// -------------------------------------------------------------------------
export function buildSawahKuning(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'SawahPadiMenguning';

  buildPaddyBasePlot(root, m, trackGeo, false, true);

  const bladeGeo = buildRiceBladeGeometry(0.62, 0.28, 0.025, trackGeo);
  const grainGeo = trackGeo(new THREE.CapsuleGeometry(0.022, 0.14, 6, 10));
  grainGeo.rotateX(Math.PI * 0.4);

  const rows = 6;
  const cols = 7;
  const perClump = 7;
  const totalBlades = rows * cols * perClump;
  const totalPanicles = rows * cols * 4;

  const instBlades = new THREE.InstancedMesh(bladeGeo, m.riceStalkGold, totalBlades);
  const instGrains = new THREE.InstancedMesh(grainGeo, m.ricePanicleGold, totalPanicles);
  instBlades.castShadow = true;
  instBlades.receiveShadow = true;
  instGrains.castShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let bIdx = 0;
  let gIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -1.04 + c * 0.345;
      const cz = -0.78 + r * 0.31;
      for (let b = 0; b < perClump; b++) {
        const ang = (b / perClump) * Math.PI * 2 + (r * 0.5 + c * 0.8);
        dummy.position.set(cx + Math.cos(ang) * 0.026, 0.088, cz + Math.sin(ang) * 0.026);
        dummy.rotation.set(0.14 + (b % 3) * 0.09, ang, 0);
        const sc = 0.86 + (((r * 19 + c * 29 + b * 17) % 100) / 100) * 0.28;
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        instBlades.setMatrixAt(bIdx, dummy.matrix);
        tint.setHSL(0.125 + ((b % 3) - 1) * 0.012, 0.72, 0.52 + (b % 2) * 0.06);
        instBlades.setColorAt(bIdx, tint);
        bIdx++;
      }
      for (let p = 0; p < 4; p++) {
        const ang = (p / 4) * Math.PI * 2 + r * 0.6;
        dummy.position.set(cx + Math.cos(ang) * 0.14, 0.548 + (p % 2) * 0.05, cz + Math.sin(ang) * 0.14);
        dummy.rotation.set(0.38, ang + Math.PI * 0.5, 0);
        dummy.scale.setScalar(0.95 + (p % 2) * 0.15);
        dummy.updateMatrix();
        instGrains.setMatrixAt(gIdx++, dummy.matrix);
      }
    }
  }
  instBlades.instanceMatrix.needsUpdate = true;
  if (instBlades.instanceColor) instBlades.instanceColor.needsUpdate = true;
  instGrains.instanceMatrix.needsUpdate = true;
  instBlades.computeBoundingSphere();
  instGrains.computeBoundingSphere();

  const fieldPivot = new THREE.Group();
  fieldPivot.add(instBlades, instGrains);
  root.add(fieldPivot);

  return {
    root,
    shadowScale: [2.8, 2.3],
    animate: (_dt, elapsed) => {
      fieldPivot.rotation.z = Math.sin(elapsed * 1.25 + 0.5) * 0.015;
    },
  };
}

// -------------------------------------------------------------------------
// 18. KARUNG GABAH PENUH (Neat stack of plump sculpted burlap rice sacks)
// -------------------------------------------------------------------------
export function buildKarung(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'KarungGabah';

  const makePlumpSack = (standing: boolean) => {
    const g = new THREE.Group();
    const sGeo = trackGeo(new THREE.SphereGeometry(0.32, 26, 18));
    if (standing) {
      sGeo.scale(0.92, 1.38, 0.78);
      addMesh(g, sGeo, m.burlapSack, 0, 0.36, 0);
      // Tied gathered sack neck & rope collar
      addMesh(g, trackGeo(new THREE.TorusGeometry(0.11, 0.024, 10, 20)), m.sackRope, 0, 0.74, 0, Math.PI / 2, 0, 0);
      addMesh(g, trackGeo(new THREE.ConeGeometry(0.16, 0.14, 18, 1, false)), m.burlapSack, 0, 0.81, 0, Math.PI, 0, 0);
    } else {
      sGeo.scale(1.32, 0.62, 0.86);
      // Flatten underside subtly so sacks stack tightly
      const pos = sGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) < -0.15) pos.setY(i, -0.165);
      }
      sGeo.computeVertexNormals();
      addMesh(g, sGeo, m.burlapSack, 0, 0.165, 0);
      // Tied end ears & rope seam
      addMesh(g, trackGeo(new THREE.TorusGeometry(0.08, 0.018, 8, 16)), m.sackRope, 0.36, 0.17, 0, 0, Math.PI / 2, 0);
      addMesh(g, trackGeo(new THREE.SphereGeometry(0.095, 14, 10)), m.burlapSack, 0.42, 0.17, 0).scale.set(0.85, 0.6, 0.9);
    }
    return g;
  };

  // Bottom row (3 plump stacked sacks grounded at y = 0.000)
  const b1 = makePlumpSack(false);
  b1.position.set(-0.36, 0, 0.02);
  b1.rotation.y = 0.08;
  const b2 = makePlumpSack(false);
  b2.position.set(0.42, 0, -0.02);
  b2.rotation.y = -0.1;
  const b3 = makePlumpSack(false);
  b3.position.set(0.02, 0, -0.46);
  b3.rotation.y = 0.02;

  // Middle row (2 sacks nestled neatly atop)
  const m1 = makePlumpSack(false);
  m1.position.set(-0.18, 0.32, -0.16);
  m1.rotation.y = -0.06;
  const m2 = makePlumpSack(false);
  m2.position.set(0.32, 0.32, -0.18);
  m2.rotation.y = 0.14;

  // One upright hero sack leaning slightly beside the stack
  const upright = makePlumpSack(true);
  upright.position.set(-0.78, 0, 0.32);
  upright.rotation.set(0.06, 0.42, -0.12);

  root.add(b1, b2, b3, m1, m2, upright);
  return { root, shadowScale: [1.65, 1.35] };
}

// -------------------------------------------------------------------------
// Food sub-builders reused standalone & arranged atop Meja Makan!
// -------------------------------------------------------------------------
function createNasiPlateGroup(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  withSteam: boolean,
): { group: THREE.Group; animate?: (dt: number, elapsed: number) => void } {
  const g = new THREE.Group();
  const platePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.145, 0.012),
    new THREE.Vector2(0.22, 0.036),
    new THREE.Vector2(0.215, 0.044),
    new THREE.Vector2(0.13, 0.022),
    new THREE.Vector2(0.0, 0.018),
  ];
  addMesh(g, trackGeo(new THREE.LatheGeometry(platePts, 36)), m.ceramicWhite);
  addMesh(g, trackGeo(new THREE.TorusGeometry(0.212, 0.004, 8, 36)), m.harvesterEmerald, 0, 0.041, 0, Math.PI / 2, 0, 0);

  // Fluffy steaming white rice dome
  const riceGeo = trackGeo(new THREE.SphereGeometry(0.125, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56));
  riceGeo.scale(1.06, 0.72, 1.04);
  addMesh(g, riceGeo, m.cookedRice, 0, 0.02, 0);

  const animate = withSteam ? createSteamWispPool(g, m.steamSpriteTex, 5, 0.14, 0.07, 0.38, 0.13, trackMat) : undefined;
  return { group: g, animate };
}

function createSambalBowlGroup(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.088, 0.025),
    new THREE.Vector2(0.105, 0.072),
    new THREE.Vector2(0.095, 0.076),
    new THREE.Vector2(0.082, 0.036),
    new THREE.Vector2(0.0, 0.024),
  ];
  addMesh(g, trackGeo(new THREE.LatheGeometry(bowlPts, 32)), m.ceramicBowl);
  // Textured glossy red chili sambal mound
  const sambalGeo = trackGeo(new THREE.SphereGeometry(0.088, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52));
  sambalGeo.scale(1.0, 0.42, 1.0);
  addMesh(g, sambalGeo, m.sambalRed, 0, 0.048, 0);
  // Tiny red chili slice accent + resting spoon
  const sp = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.015, 0.07, 0.0),
    new THREE.Vector3(0.075, 0.11, 0.02),
    new THREE.Vector3(0.125, 0.145, 0.035),
  ]);
  addMesh(g, trackGeo(new THREE.TubeGeometry(sp, 10, 0.006, 8, false)), m.steelClean);
  return g;
}

function createIkanTelurPlateGroup(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const platePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.16, 0.014),
    new THREE.Vector2(0.24, 0.036),
    new THREE.Vector2(0.232, 0.044),
    new THREE.Vector2(0.14, 0.022),
    new THREE.Vector2(0.0, 0.018),
  ];
  addMesh(g, trackGeo(new THREE.LatheGeometry(platePts, 36)), m.ceramicWhite);

  // Two crispy dried salted fish (ikan asin goreng) sculpted smoothly
  ([-0.055, 0.015] as const).forEach((fz, i) => {
    const fish = new THREE.Group();
    fish.position.set(-0.04 + i * 0.03, 0.034, fz - 0.05);
    fish.rotation.y = i === 0 ? 0.22 : -0.18;
    const fBody = addMesh(fish, trackGeo(new THREE.SphereGeometry(0.045, 16, 12)), m.saltedFish);
    fBody.scale.set(2.35, 0.34, 0.85);
    // Tail fin
    const tail = new THREE.Shape();
    tail.moveTo(0, 0);
    tail.lineTo(-0.055, 0.035);
    tail.lineTo(-0.042, 0);
    tail.lineTo(-0.055, -0.035);
    tail.closePath();
    const tg = addRoundedExtrude(tail, 0.008, 0.002, trackGeo);
    tg.rotateX(Math.PI / 2);
    addMesh(fish, tg, m.saltedFish, -0.095, 0, 0);
    g.add(fish);
  });

  // Golden wavy folded omelet (telur dadar) with scallions & crisp edges
  const omGeo = trackGeo(new THREE.SphereGeometry(0.092, 24, 14));
  omGeo.scale(1.18, 0.26, 0.82);
  addMesh(g, omGeo, m.omeletGold, 0.075, 0.036, 0.06, 0.04, 0.35, 0);

  // Fresh cucumber slices + tiny chili garnish
  for (let i = 0; i < 2; i++) {
    addMesh(g, trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 18)), m.cucumberGreen, -0.09 + i * 0.04, 0.029, 0.09, 0, 0, i * 0.14);
  }
  addMesh(g, trackGeo(new THREE.CapsuleGeometry(0.009, 0.038, 6, 8)), m.chiliAccent, 0.01, 0.032, 0.14, 0.2, 0.6, Math.PI / 2);
  return g;
}

// -------------------------------------------------------------------------
// 19. MEJA MAKAN SET (Wooden dining table + 2 chairs + full steaming ending meal!)
// -------------------------------------------------------------------------
export function buildMejaMakan(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'MejaMakanSet';

  // Beveled rounded solid-wood tabletop (table height y = 0.82)
  const topShape = new THREE.Shape();
  topShape.moveTo(-0.78, -0.44);
  topShape.lineTo(0.78, -0.44);
  topShape.quadraticCurveTo(0.86, -0.44, 0.86, -0.36);
  topShape.lineTo(0.86, 0.36);
  topShape.quadraticCurveTo(0.86, 0.44, 0.78, 0.44);
  topShape.lineTo(-0.78, 0.44);
  topShape.quadraticCurveTo(-0.86, 0.44, -0.86, 0.36);
  topShape.lineTo(-0.86, -0.36);
  topShape.quadraticCurveTo(-0.86, -0.44, -0.78, -0.44);
  addMesh(root, addRoundedExtrude(topShape, 0.06, 0.018, trackGeo), m.woodFurniture, 0, 0.8, 0, Math.PI / 2, 0, 0);

  // Subtle plank groove lines on tabletop
  for (const lz of [-0.18, 0.0, 0.18]) {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 1.66, 8)), m.woodDark, 0, 0.848, lz, 0, 0, Math.PI / 2);
  }

  // Apron rails & tapered turned wooden legs grounded flush at y = 0.000
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.03, 0.79, 16));
  const legSpots: Array<[number, number]> = [
    [-0.7, -0.32],
    [0.7, -0.32],
    [-0.7, 0.32],
    [0.7, 0.32],
  ];
  legSpots.forEach(([lx, lz]) => {
    addMesh(root, legGeo, m.woodFurniture, lx, 0.395, lz);
  });
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 10)), m.woodDark, 0, 0.71, -0.32, 0, 0, Math.PI / 2);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 10)), m.woodDark, 0, 0.71, 0.32, 0, 0, Math.PI / 2);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.64, 10)), m.woodDark, -0.7, 0.71, 0, Math.PI / 2, 0, 0);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.64, 10)), m.woodDark, 0.7, 0.71, 0, Math.PI / 2, 0, 0);

  // Two matching smooth wooden slat-back chairs facing each other along X
  const buildChair = () => {
    const ch = new THREE.Group();
    const sShape = new THREE.Shape();
    sShape.moveTo(-0.22, -0.2);
    sShape.lineTo(0.22, -0.2);
    sShape.quadraticCurveTo(0.26, -0.2, 0.26, -0.15);
    sShape.lineTo(0.26, 0.15);
    sShape.quadraticCurveTo(0.26, 0.2, 0.22, 0.2);
    sShape.lineTo(-0.22, 0.2);
    sShape.quadraticCurveTo(-0.26, 0.2, -0.26, 0.15);
    sShape.lineTo(-0.26, -0.15);
    sShape.quadraticCurveTo(-0.26, -0.2, -0.22, -0.2);
    addMesh(ch, addRoundedExtrude(sShape, 0.042, 0.012, trackGeo), m.woodFurniture, 0, 0.46, 0, Math.PI / 2, 0, 0);

    // 4 tapered chair legs (back two continue smoothly upward into backrest posts)
    const fLeg = trackGeo(new THREE.CylinderGeometry(0.026, 0.02, 0.45, 12));
    addMesh(ch, fLeg, m.woodFurniture, -0.19, 0.225, 0.15);
    addMesh(ch, fLeg, m.woodFurniture, 0.19, 0.225, 0.15);
    const bLeg = trackGeo(new THREE.CylinderGeometry(0.026, 0.022, 0.96, 12));
    addMesh(ch, bLeg, m.woodFurniture, -0.19, 0.48, -0.16, -0.06, 0, 0);
    addMesh(ch, bLeg, m.woodFurniture, 0.19, 0.48, -0.16, -0.06, 0, 0);

    // Curved backrest slats
    for (const ry of [0.68, 0.88]) {
      const slatCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.19, ry, -0.18),
        new THREE.Vector3(0, ry + 0.012, -0.21),
        new THREE.Vector3(0.19, ry, -0.18),
      ]);
      addMesh(ch, trackGeo(new THREE.TubeGeometry(slatCurve, 12, 0.024, 10, false)), m.woodWarm);
    }
    return ch;
  };

  const chL = buildChair();
  chL.position.set(-1.12, 0, 0);
  chL.rotation.y = Math.PI * 0.5;
  const chR = buildChair();
  chR.position.set(1.12, 0, 0);
  chR.rotation.y = -Math.PI * 0.5;
  root.add(chL, chR);

  // Arrange the complete warm ending meal atop tabletop (y = 0.848)
  const nasi1 = createNasiPlateGroup(m, trackGeo, trackMat, true);
  nasi1.group.position.set(-0.5, 0.848, 0.02);
  const nasi2 = createNasiPlateGroup(m, trackGeo, trackMat, true);
  nasi2.group.position.set(0.5, 0.848, -0.02);
  const sambal = createSambalBowlGroup(m, trackGeo);
  sambal.position.set(0.0, 0.848, 0.22);
  const ikanTelur = createIkanTelurPlateGroup(m, trackGeo);
  ikanTelur.position.set(0.0, 0.848, -0.12);
  root.add(nasi1.group, nasi2.group, sambal, ikanTelur);

  return {
    root,
    shadowScale: [2.4, 1.35],
    animate: (dt, elapsed) => {
      nasi1.animate?.(dt, elapsed);
      nasi2.animate?.(dt, elapsed + 0.5);
    },
  };
}

// -------------------------------------------------------------------------
// 20. NASI PANAS (Pair of isolated steaming ceramic rice plates)
// -------------------------------------------------------------------------
export function buildNasiPanas(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'NasiPutihPanas';

  const p1 = createNasiPlateGroup(m, trackGeo, trackMat, true);
  p1.group.position.set(-0.28, 0, 0.04);
  p1.group.scale.setScalar(1.3);
  const p2 = createNasiPlateGroup(m, trackGeo, trackMat, true);
  p2.group.position.set(0.28, 0, -0.04);
  p2.group.scale.setScalar(1.3);
  root.add(p1.group, p2.group);

  return {
    root,
    shadowScale: [0.95, 0.58],
    animate: (dt, elapsed) => {
      p1.animate?.(dt, elapsed);
      p2.animate?.(dt, elapsed + 0.45);
    },
  };
}

// -------------------------------------------------------------------------
// 21. SAMBAL MERAH (Small glazed ceramic bowl of chili sambal)
// -------------------------------------------------------------------------
export function buildSambal(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'SambalMerah';
  const b = createSambalBowlGroup(m, trackGeo);
  b.scale.setScalar(2.2);
  root.add(b);
  return { root, shadowScale: [0.42, 0.42] };
}

// -------------------------------------------------------------------------
// 22. IKAN ASIN & TELUR DADAR (Ceramic plate of crispy salted fish + omelet)
// -------------------------------------------------------------------------
export function buildIkanTelur(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'IkanAsinTelurDadar';
  const p = createIkanTelurPlateGroup(m, trackGeo);
  p.scale.setScalar(1.65);
  root.add(p);
  return { root, shadowScale: [0.64, 0.64] };
}

// -------------------------------------------------------------------------
// 23. IKAN & JAGUNG BAKAR BERASAP (Realistic kampung red-brick charcoal grill,
//     glowing embers, whole spiced grilled fish, roasted corn cobs right next
//     to the fish, bamboo fan, kecap glaze bowl, sparks, & billowing smoke)
// -------------------------------------------------------------------------
export interface BuiltGrillProp extends BuiltTaniProp {
  animateWithWind: (
    dt: number,
    elapsed: number,
    windX: number,
    windZ: number,
    windGust: number,
  ) => void;
}

function makeGrillCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function makeCanvasTex(
  c: HTMLCanvasElement,
  trackTex?: <T extends THREE.Texture>(t: T) => T,
  isColor = true,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) t.repeat.set(repeatX, repeatY);
  return trackTex ? trackTex(t) : t;
}

function buildSootBrickTex(trackTex?: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeGrillCanvas(256, 256);
  ctx.fillStyle = '#8b4630';
  ctx.fillRect(0, 0, 256, 256);
  let s = 313;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 320; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const r = 1.5 + rnd() * 6;
    const v = rnd();
    ctx.fillStyle =
      v < 0.35
        ? 'rgba(56, 24, 15, 0.32)'
        : v < 0.7
          ? 'rgba(158, 86, 56, 0.25)'
          : 'rgba(195, 178, 160, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Black soot gradient scorching along top edge
  const soot = ctx.createLinearGradient(0, 0, 0, 140);
  soot.addColorStop(0, 'rgba(20, 18, 16, 0.68)');
  soot.addColorStop(0.55, 'rgba(34, 28, 24, 0.26)');
  soot.addColorStop(1, 'rgba(34, 28, 24, 0)');
  ctx.fillStyle = soot;
  ctx.fillRect(0, 0, 256, 140);
  return makeCanvasTex(c, trackTex, true);
}

function buildEmberBedTex(trackTex?: <T extends THREE.Texture>(t: T) => T): {
  map: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const [cMap, ctxM] = makeGrillCanvas(256, 256);
  const [cEm, ctxE] = makeGrillCanvas(256, 256);
  ctxM.fillStyle = '#1b1817';
  ctxM.fillRect(0, 0, 256, 256);
  ctxE.fillStyle = '#050201';
  ctxE.fillRect(0, 0, 256, 256);

  let s = 887;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  // Hot radial ember core glow
  const core = ctxE.createRadialGradient(128, 128, 14, 128, 128, 120);
  core.addColorStop(0, '#ff8e1a');
  core.addColorStop(0.45, '#ff3f08');
  core.addColorStop(0.85, '#5b0e02');
  core.addColorStop(1, '#080302');
  ctxE.fillStyle = core;
  ctxE.fillRect(0, 0, 256, 256);

  // Dark charcoal chunks & ash dusting over the glowing bed
  for (let i = 0; i < 160; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const rx = 5 + rnd() * 14;
    const ry = 4 + rnd() * 10;
    const a = rnd() * Math.PI;
    const isAsh = rnd() > 0.72;
    ctxM.fillStyle = isAsh ? 'rgba(135, 130, 124, 0.55)' : 'rgba(22, 20, 20, 0.85)';
    ctxM.beginPath();
    ctxM.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    ctxM.fill();

    const dist = Math.hypot(x - 128, y - 128) / 128;
    if (rnd() < 0.62 && dist < 0.92) {
      ctxE.fillStyle = 'rgba(10, 6, 4, 0.72)';
      ctxE.beginPath();
      ctxE.ellipse(x, y, rx * 0.85, ry * 0.85, a, 0, Math.PI * 2);
      ctxE.fill();
    } else if (dist < 0.75) {
      ctxE.fillStyle = rnd() > 0.5 ? 'rgba(255, 205, 84, 0.72)' : 'rgba(255, 92, 16, 0.65)';
      ctxE.beginPath();
      ctxE.ellipse(x, y, rx * 0.42, ry * 0.35, a, 0, Math.PI * 2);
      ctxE.fill();
    }
  }
  return {
    map: makeCanvasTex(cMap, trackTex, true),
    emissive: makeCanvasTex(cEm, trackTex, true),
  };
}

function buildGrilledFishTex(trackTex?: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeGrillCanvas(512, 256);
  // Warm golden-brown turmeric & sweet soy glaze base
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, 256);
  bodyGrad.addColorStop(0, '#3a2212');
  bodyGrad.addColorStop(0.28, '#9b5822');
  bodyGrad.addColorStop(0.55, '#c88032');
  bodyGrad.addColorStop(0.82, '#8b4a1c');
  bodyGrad.addColorStop(1, '#2b190d');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle overlapping fish scale shimmer lattice
  ctx.strokeStyle = 'rgba(65, 34, 14, 0.25)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 26; col++) {
      const x = col * 20 + (row % 2) * 10;
      const y = row * 16;
      ctx.beginPath();
      ctx.arc(x, y, 10, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
    }
  }

  // Scored diagonal grill cuts (sayatan ikan) revealing flaky golden-cream cooked flesh
  for (let s = 0; s < 4; s++) {
    const sx = 155 + s * 62;
    ctx.strokeStyle = '#e7c896';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 18, 48);
    ctx.quadraticCurveTo(sx + 10, 128, sx - 12, 208);
    ctx.stroke();

    ctx.strokeStyle = '#2d180a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 18, 48);
    ctx.quadraticCurveTo(sx + 10, 128, sx - 12, 208);
    ctx.stroke();
  }

  // Crispy dark charred blister patches & grill bar marks
  for (let gx = 40; gx < 490; gx += 46) {
    ctx.fillStyle = 'rgba(20, 12, 7, 0.56)';
    ctx.fillRect(gx, 0, 10, 256);
  }
  let seed = 521;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 85; i++) {
    const x = rnd() * 512;
    const y = rnd() * 256;
    const rx = 3 + rnd() * 14;
    const ry = 2 + rnd() * 8;
    ctx.fillStyle = rnd() > 0.3 ? 'rgba(24, 14, 8, 0.58)' : 'rgba(182, 48, 22, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTex(c, trackTex, true);
}

function buildRoastedCornTex(trackTex?: <T extends THREE.Texture>(t: T) => T): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const [cMap, ctxM] = makeGrillCanvas(256, 256);
  const [cBump, ctxB] = makeGrillCanvas(256, 256);
  ctxM.fillStyle = '#5e3c14';
  ctxM.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#181818';
  ctxB.fillRect(0, 0, 256, 256);

  let s = 2311;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const cols = 14;
  const rows = 18;
  const cw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const cx = (col + 0.5 + (r % 2) * 0.25) * cw;
      const cy = (r + 0.5) * rh;
      const roast = rnd();
      // Golden buttered corn mixed with toasted amber & charred blistered kernels
      ctxM.fillStyle =
        roast < 0.48
          ? '#eab93b'
          : roast < 0.78
            ? '#c9801c'
            : roast < 0.91
              ? '#783c12'
              : '#1e120a';
      ctxM.beginPath();
      ctxM.ellipse(cx % 256, cy, cw * 0.44, rh * 0.44, 0, 0, Math.PI * 2);
      ctxM.fill();
      // Tiny buttery highlight on each golden kernel
      if (roast < 0.7) {
        ctxM.fillStyle = 'rgba(255, 240, 175, 0.38)';
        ctxM.beginPath();
        ctxM.ellipse((cx - 1.5) % 256, cy - 1.5, cw * 0.16, rh * 0.14, 0, 0, Math.PI * 2);
        ctxM.fill();
      }
      ctxB.fillStyle = '#d8d8d8';
      ctxB.beginPath();
      ctxB.ellipse(cx % 256, cy, cw * 0.42, rh * 0.42, 0, 0, Math.PI * 2);
      ctxB.fill();
    }
  }
  return {
    map: makeCanvasTex(cMap, trackTex, true),
    bump: makeCanvasTex(cBump, trackTex, false),
  };
}

function buildWovenBambooTex(trackTex?: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeGrillCanvas(256, 256);
  ctx.fillStyle = '#b99352';
  ctx.fillRect(0, 0, 256, 256);
  const step = 20;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = alt ? '#c9a35f' : '#9c783d';
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctx.strokeStyle = 'rgba(65, 42, 18, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, step, step);
    }
  }
  return makeCanvasTex(c, trackTex, true, 1, 1);
}

function buildThickSmokeSpriteTex(trackTex?: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const [c, ctx] = makeGrillCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  // Multi-lobed organic billowing cloud (zero harsh spherical circle!)
  const lobes: Array<[number, number, number, number]> = [
    [128, 128, 92, 0.34],
    [94, 118, 66, 0.28],
    [164, 134, 68, 0.26],
    [122, 88, 62, 0.24],
    [142, 162, 58, 0.22],
    [76, 146, 52, 0.2],
  ];
  for (const [lx, ly, lr, alpha] of lobes) {
    const g = ctx.createRadialGradient(lx, ly, lr * 0.08, lx, ly, lr);
    g.addColorStop(0, `rgba(222, 224, 228, ${alpha})`);
    g.addColorStop(0.52, `rgba(188, 192, 198, ${alpha * 0.58})`);
    g.addColorStop(1, 'rgba(165, 170, 176, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTex(c, trackTex, true);
}

/** Builds a sculpted thick whole grilled Indonesian fish (ikan nila/gurami) */
function createWholeFishMesh(
  fishMat: THREE.Material,
  finMat: THREE.Material,
  eyeMat: THREE.Material,
  scale: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.21, 0.005); // Snout
  bodyShape.quadraticCurveTo(-0.14, 0.072, -0.02, 0.086); // Upper dorsal curve
  bodyShape.quadraticCurveTo(0.09, 0.082, 0.165, 0.022); // Back tapering to tail
  bodyShape.lineTo(0.165, -0.018); // Tail base
  bodyShape.quadraticCurveTo(0.08, -0.072, -0.03, -0.078); // Rounded belly
  bodyShape.quadraticCurveTo(-0.14, -0.068, -0.21, 0.005); // Jaw
  bodyShape.closePath();

  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  bodyGeo.translate(0, 0, -0.017);
  // Normalize UVs onto [0,1] across body length/height so fish skin texture aligns realistically
  const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
  const uv = bodyGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + 0.22) / 0.4, (pos.getY(i) + 0.09) / 0.185);
  }
  uv.needsUpdate = true;

  const body = new THREE.Mesh(bodyGeo, fishMat);
  body.rotation.x = -Math.PI * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Fan-shaped crispy tail fin (ekor)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0.155, 0.02);
  tailShape.lineTo(0.245, 0.064);
  tailShape.quadraticCurveTo(0.222, 0.0, 0.245, -0.062);
  tailShape.lineTo(0.155, -0.018);
  tailShape.closePath();
  const tailGeo = trackGeo(new THREE.ExtrudeGeometry(tailShape, { depth: 0.005, bevelEnabled: false }));
  const tail = new THREE.Mesh(tailGeo, finMat);
  tail.rotation.x = -Math.PI * 0.5;
  tail.position.y = 0.002;
  tail.castShadow = true;
  g.add(tail);

  // Dorsal spine fin ridge
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(-0.08, 0.082);
  dorsalShape.lineTo(0.08, 0.072);
  dorsalShape.lineTo(0.06, 0.112);
  dorsalShape.lineTo(-0.065, 0.11);
  dorsalShape.closePath();
  const dorsalGeo = trackGeo(new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.004, bevelEnabled: false }));
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.rotation.x = -Math.PI * 0.5;
  dorsal.position.y = 0.002;
  g.add(dorsal);

  // Shiny dark eye facing up on grilled top side
  const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.011, 10, 8)), eyeMat);
  eye.position.set(-0.145, 0.032, -0.018);
  g.add(eye);

  g.scale.setScalar(scale);
  return g;
}

/** Builds a roasted corn cob with peeled-back papery husk handles */
function createRoastedCornCob(
  cornMat: THREE.Material,
  huskMat: THREE.Material,
  stemMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, -0.105),
    new THREE.Vector2(0.025, -0.095),
    new THREE.Vector2(0.031, -0.04),
    new THREE.Vector2(0.03, 0.05),
    new THREE.Vector2(0.022, 0.095),
    new THREE.Vector2(0.0, 0.108),
  ];
  const cobGeo = trackGeo(new THREE.LatheGeometry(pts, 16));
  const cob = new THREE.Mesh(cobGeo, cornMat);
  cob.rotation.x = Math.PI * 0.5;
  cob.castShadow = true;
  cob.receiveShadow = true;
  g.add(cob);

  // Peeled-back papery husks curled outward at rear stem handle
  const huskPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.016, 0.035),
    new THREE.Vector2(0.012, 0.085),
    new THREE.Vector2(0, 0.112),
  ];
  const huskShape = new THREE.Shape();
  huskShape.moveTo(0, 0);
  huskShape.quadraticCurveTo(0.019, 0.038, 0.011, 0.082);
  huskShape.lineTo(0, 0.116);
  huskShape.lineTo(-0.011, 0.082);
  huskShape.quadraticCurveTo(-0.019, 0.038, 0, 0);
  const huskGeo = trackGeo(new THREE.ShapeGeometry(huskShape, 6));
  void huskPts;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const leaf = new THREE.Mesh(huskGeo, huskMat);
    leaf.position.set(Math.cos(a) * 0.014, Math.sin(a) * 0.012, 0.096);
    leaf.rotation.x = Math.PI * 0.56;
    leaf.rotation.z = a - Math.PI * 0.5;
    leaf.rotateX(-0.32 - (i % 2) * 0.18);
    g.add(leaf);
  }
  const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.01, 0.045, 7)), stemMat);
  stem.rotation.x = Math.PI * 0.5;
  stem.position.z = 0.116;
  g.add(stem);

  return g;
}

export function buildIkanJagungBakar(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex?: <T extends THREE.Texture>(t: T) => T,
): BuiltGrillProp {
  const root = new THREE.Group();
  root.name = 'IkanJagungBakar';

  const brickTex = buildSootBrickTex(trackTex);
  const emberTex = buildEmberBedTex(trackTex);
  const fishTex = buildGrilledFishTex(trackTex);
  const cornTex = buildRoastedCornTex(trackTex);
  const bambooFanTex = buildWovenBambooTex(trackTex);
  const smokeTex = buildThickSmokeSpriteTex(trackTex);

  const matBrick = trackMat(
    new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.08,
    }),
  );
  const matAsh = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x55524e,
      roughness: 0.98,
      metalness: 0.0,
    }),
  );
  const matEmberBed = trackMat(
    new THREE.MeshStandardMaterial({
      map: emberTex.map,
      emissive: new THREE.Color(0xff4a0a),
      emissiveMap: emberTex.emissive,
      emissiveIntensity: 1.95,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  const matCharcoalLump = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1716,
      emissive: new THREE.Color(0xff3805),
      emissiveIntensity: 0.35,
      roughness: 0.94,
      metalness: 0.05,
    }),
  );
  const matHotLump = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26140c,
      emissive: new THREE.Color(0xff6b14),
      emissiveIntensity: 1.65,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const matGrate = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22201f,
      roughness: 0.56,
      metalness: 0.82,
      envMapIntensity: 0.45,
    }),
  );
  const matFish = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: fishTex,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.36,
    }),
  );
  const matFishFin = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2312,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  const matEye = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.14,
      metalness: 0.1,
    }),
  );
  const matCorn = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: cornTex.map,
      bumpMap: cornTex.bump,
      bumpScale: 0.012,
      roughness: 0.4,
      clearcoat: 0.26,
      clearcoatRoughness: 0.32,
      envMapIntensity: 0.3,
    }),
  );
  const matHusk = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b8042,
      roughness: 0.86,
      side: THREE.DoubleSide,
    }),
  );
  const matFan = trackMat(
    new THREE.MeshStandardMaterial({
      map: bambooFanTex,
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
  );
  const matGlazeLiquid = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x241008,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
    }),
  );

  // --- 1. Rustic Ash / Hearth Pad grounded flush at y = 0.000 ---
  const pad = addMesh(
    root,
    trackGeo(new THREE.CylinderGeometry(0.66, 0.7, 0.022, 24)),
    matAsh,
    0,
    0.011,
    0,
  );
  pad.scale.set(1.24, 1.0, 0.88);
  pad.castShadow = false;

  // --- 2. Stacked Red-Brick Brazier (Tungku Bata Merah) ---
  const brickGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.095, 0.11));
  const smallBrickGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.095, 0.11));
  // Left & Right side walls (2 courses high, x = ±0.43)
  for (let row = 0; row < 2; row++) {
    const by = 0.068 + row * 0.098;
    ([-0.42, 0.42] as const).forEach((bx) => {
      addMesh(root, brickGeo, matBrick, bx, by, -0.11, 0, Math.PI * 0.5, 0);
      addMesh(root, brickGeo, matBrick, bx, by, 0.115, 0, Math.PI * 0.5, 0);
    });
    // Back closed brick wall (z = -0.26)
    const offset = row === 0 ? 0 : 0.03;
    addMesh(root, brickGeo, matBrick, -0.24 + offset, by, -0.24, 0, 0, 0);
    addMesh(root, brickGeo, matBrick, 0.0, by, -0.24, 0, 0, 0);
    addMesh(root, brickGeo, matBrick, 0.24 - offset, by, -0.24, 0, 0, 0);
    // Partial low front side jamb bricks (leaving wide air draft opening showing live glowing coals!)
    addMesh(root, smallBrickGeo, matBrick, -0.34, by, 0.24, 0, 0, 0);
    addMesh(root, smallBrickGeo, matBrick, 0.34, by, 0.24, 0, 0, 0);
  }
  // Top thin brick soot rail slightly recessed for iron grill grate
  const topY = 0.265;

  // --- 3. Ash Base & Glowing Charcoal Ember Bed ---
  const ashMound = addMesh(
    root,
    trackGeo(new THREE.BoxGeometry(0.74, 0.055, 0.38)),
    matAsh,
    0,
    0.048,
    0,
  );
  ashMound.castShadow = false;

  const emberSheet = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.72, 0.38)),
    matEmberBed,
  );
  emberSheet.rotation.x = -Math.PI * 0.5;
  emberSheet.position.set(0, 0.082, 0.01);
  root.add(emberSheet);

  // Irregular sculpted charcoal lumps heaped naturally inside the firebox
  const lumpGeo = trackGeo(new THREE.DodecahedronGeometry(0.048, 0));
  const emberLumps: THREE.Mesh[] = [];
  for (let i = 0; i < 28; i++) {
    const lx = ((i * 37) % 100) / 100 * 0.62 - 0.31;
    const lz = ((i * 59) % 100) / 100 * 0.28 - 0.14;
    const isHot = Math.hypot(lx, lz * 1.4) < 0.24 && i % 2 === 0;
    const lump = addMesh(
      root,
      lumpGeo,
      isHot ? matHotLump : matCharcoalLump,
      lx,
      0.092 + (1 - Math.abs(lx) * 1.8) * 0.024,
      lz,
      i * 0.6,
      i * 1.1,
      i * 0.4,
    );
    lump.scale.set(0.8 + (i % 4) * 0.28, 0.48 + (i % 3) * 0.14, 0.72 + (i % 3) * 0.22);
    if (isHot) emberLumps.push(lump);
  }
  // 3 stray cold charcoal chunks on ground around the front opening
  addMesh(root, lumpGeo, matCharcoalLump, -0.22, 0.032, 0.37, 0.2, 0.8, 0.4).scale.set(0.55, 0.42, 0.5);
  addMesh(root, lumpGeo, matCharcoalLump, 0.08, 0.028, 0.41, 0.7, 0.2, 0.1).scale.set(0.42, 0.36, 0.46);
  addMesh(root, lumpGeo, matCharcoalLump, 0.28, 0.03, 0.36, 0.3, 1.4, 0.2).scale.set(0.5, 0.38, 0.45);

  // Warm flickering charcoal firelight illuminating fish undersides, corn, and brick rim
  const fireLight = new THREE.PointLight(0xff7426, 2.2, 3.8, 1.8);
  fireLight.position.set(0, 0.24, 0.06);
  root.add(fireLight);

  // --- 4. Seasoned Iron Wire Grill Grate (Panggangan Besi) ---
  const grateFrameZ = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.94, 8));
  grateFrameZ.rotateZ(Math.PI * 0.5);
  addMesh(root, grateFrameZ, matGrate, 0, topY, -0.19);
  addMesh(root, grateFrameZ, matGrate, 0, topY, 0.19);
  const grateSide = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 8));
  grateSide.rotateX(Math.PI * 0.5);
  addMesh(root, grateSide, matGrate, -0.46, topY, 0);
  addMesh(root, grateSide, matGrate, 0.46, topY, 0);
  // Bent wire handles at left & right edges
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6)), matGrate, -0.52, topY + 0.02, 0, Math.PI * 0.5, 0, 0);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6)), matGrate, 0.52, topY + 0.02, 0, Math.PI * 0.5, 0, 0);
  // Cross grill wires
  const wireGeo = trackGeo(new THREE.CylinderGeometry(0.0032, 0.0032, 0.38, 6));
  wireGeo.rotateX(Math.PI * 0.5);
  for (let i = -6; i <= 6; i++) {
    addMesh(root, wireGeo, matGrate, i * 0.068, topY - 0.002, 0);
  }

  // --- 5. Two Whole Grilled Fish (Ikan Bakar) on Left Half of Grate ---
  const fish1 = createWholeFishMesh(matFish, matFishFin, matEye, 1.0, trackGeo);
  fish1.position.set(-0.19, topY + 0.025, -0.045);
  fish1.rotation.y = 0.22;
  root.add(fish1);

  const fish2 = createWholeFishMesh(matFish, matFishFin, matEye, 0.84, trackGeo);
  fish2.position.set(-0.17, topY + 0.022, 0.095);
  fish2.rotation.y = -0.18;
  root.add(fish2);

  // --- 6. Three Roasted Corn Cobs (Jagung Bakar) Right Beside the Fish ---
  const corn1 = createRoastedCornCob(matCorn, matHusk, m.woodDark, trackGeo);
  corn1.position.set(0.11, topY + 0.032, -0.02);
  corn1.rotation.set(0.04, 0.12, 0.2);
  root.add(corn1);

  const corn2 = createRoastedCornCob(matCorn, matHusk, m.woodDark, trackGeo);
  corn2.position.set(0.21, topY + 0.032, 0.015);
  corn2.rotation.set(-0.03, -0.08, -0.35);
  root.add(corn2);

  const corn3 = createRoastedCornCob(matCorn, matHusk, m.woodDark, trackGeo);
  corn3.position.set(0.31, topY + 0.031, -0.035);
  corn3.rotation.set(0.05, 0.22, 0.15);
  root.add(corn3);

  // --- 7. Woven Bamboo Hand Fan (Kipas Bambu) leaning against right brick ---
  const fanGroup = new THREE.Group();
  fanGroup.position.set(0.55, 0.14, 0.14);
  fanGroup.rotation.set(-0.18, -0.62, -0.52);
  root.add(fanGroup);
  const fanBlade = addMesh(
    fanGroup,
    trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.009)),
    matFan,
    0,
    0.04,
    0,
  );
  fanBlade.rotation.z = Math.PI * 0.02;
  addMesh(fanGroup, trackGeo(new THREE.CylinderGeometry(0.009, 0.011, 0.34, 8)), m.bambooPole, -0.1, -0.05, 0.004, 0, 0, -0.2);

  // --- 8. Small Sweet-Soy Chili Glaze Bowl + Basting Brush on Left Side ---
  const bowlX = -0.62;
  const bowlZ = 0.16;
  const standBrick = addMesh(root, smallBrickGeo, matBrick, bowlX, 0.048, bowlZ, 0, 0.2, 0);
  standBrick.scale.set(1.25, 0.72, 1.3);
  const bowlGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.046, 0.058, 16));
  addMesh(root, bowlGeo, m.woodDark, bowlX, 0.11, bowlZ);
  const glazeTop = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.064, 16)), matGlazeLiquid);
  glazeTop.rotation.x = -Math.PI * 0.5;
  glazeTop.position.set(bowlX, 0.132, bowlZ);
  root.add(glazeTop);
  // Rustic basting brush resting diagonally on the bowl edge
  const brushHandle = addMesh(
    root,
    trackGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.18, 7)),
    m.bambooPole,
    bowlX + 0.04,
    0.16,
    bowlZ + 0.02,
    0.18,
    0.3,
    -1.08,
  );
  void brushHandle;

  // --- 9. Multi-Layered Billowing Smoke Pool ("Asap ke mana-mana") ---
  interface SmokePuff {
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    ox: number;
    oz: number;
    phase: number;
    speed: number;
    maxRise: number;
    baseScale: number;
    growScale: number;
    peakOpacity: number;
    swirlAmp: number;
    spreadMult: number;
    tint: number;
  }
  const smokePuffs: SmokePuff[] = [];
  const smokeCount = 34;
  for (let i = 0; i < smokeCount; i++) {
    const isCore = i < 16;
    const isWide = i >= 16 && i < 28;
    const tint = isCore ? 0xd9dce0 : isWide ? 0xc2c8d0 : 0xaeb6c2;
    const sMat = trackMat(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: tint,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const sp = new THREE.Sprite(sMat);
    root.add(sp);
    // Emit across fish (left) & corn (right) spread so smoke visibly rises from both
    const ox = ((i * 53) % 100) / 100 * 0.64 - 0.32;
    const oz = ((i * 71) % 100) / 100 * 0.24 - 0.12;
    smokePuffs.push({
      sprite: sp,
      mat: sMat,
      ox,
      oz,
      phase: i / smokeCount,
      speed: isCore ? 0.22 + (i % 4) * 0.028 : isWide ? 0.14 + (i % 3) * 0.02 : 0.18 + (i % 4) * 0.022,
      maxRise: isCore ? 1.55 : isWide ? 2.85 : 2.2,
      baseScale: isCore ? 0.24 : isWide ? 0.48 : 0.32,
      growScale: isCore ? 0.95 : isWide ? 2.1 : 1.45,
      peakOpacity: isCore ? 0.56 : isWide ? 0.32 : 0.24,
      swirlAmp: isCore ? 0.28 : isWide ? 0.85 : 0.55,
      spreadMult: isCore ? 0.55 : isWide ? 1.85 : 1.2,
      tint,
    });
  }

  // --- 10. Rising Orange Spark Embers ---
  const sparkGeo = trackGeo(new THREE.SphereGeometry(0.0085, 5, 4));
  const sparkMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffa638,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const sparks: Array<{ mesh: THREE.Mesh; phase: number; ox: number; oz: number; speed: number }> = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Mesh(sparkGeo, sparkMat.clone());
    trackMat(sp.material as THREE.Material);
    root.add(sp);
    sparks.push({
      mesh: sp,
      phase: i / 10,
      ox: ((i * 29) % 100) / 100 * 0.48 - 0.24,
      oz: ((i * 43) % 100) / 100 * 0.2 - 0.1,
      speed: 0.42 + (i % 4) * 0.08,
    });
  }

  const animateWithWind = (
    _dt: number,
    elapsed: number,
    windX: number,
    windZ: number,
    windGust: number,
  ) => {
    // Organic flickering charcoal ember glow & warm firelight
    const flicker =
      0.86 +
      0.14 * Math.sin(elapsed * 5.7) +
      0.08 * Math.sin(elapsed * 13.3) +
      windGust * 0.16;
    matEmberBed.emissiveIntensity = 1.65 * flicker;
    matHotLump.emissiveIntensity = 1.45 * flicker;
    fireLight.intensity = 1.95 * flicker;

    // Multi-layered billowing smoke spreading wide in the wind ("asap ke mana-mana")
    const wx = windX * (0.45 + windGust * 0.85);
    const wz = windZ * (0.45 + windGust * 0.85);
    for (let i = 0; i < smokePuffs.length; i++) {
      const p = smokePuffs[i];
      const u = (elapsed * p.speed + p.phase) % 1;
      const easeOut = 1 - Math.pow(1 - u, 1.5);
      const driftCurve = u * u * p.spreadMult;
      const swirlX = Math.sin(elapsed * 0.9 + p.phase * 14.0 + u * 4.5) * p.swirlAmp * u;
      const swirlZ = Math.cos(elapsed * 0.78 + p.phase * 11.0 + u * 3.8) * p.swirlAmp * u;

      const x = p.ox + wx * driftCurve + swirlX;
      const y = topY + 0.08 + easeOut * p.maxRise;
      const z = p.oz + wz * driftCurve + swirlZ;

      const size = p.baseScale + easeOut * p.growScale;
      p.sprite.position.set(x, y, z);
      p.sprite.scale.set(size * 1.15, size, 1);
      // Soft fade-in off grate and graceful long downwind dissipation
      const fadeIn = Math.min(1, u / 0.14);
      const fadeOut = Math.pow(1 - u, 1.45);
      p.mat.opacity = p.peakOpacity * fadeIn * fadeOut;
      p.mat.rotation = p.phase * Math.PI * 2 + u * 1.2;
    }

    // Drifting glowing orange spark embers rising through the smoke
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const u = (elapsed * s.speed + s.phase) % 1;
      const x = s.ox + wx * u * 0.9 + Math.sin(elapsed * 2.8 + i * 2.1) * 0.14 * u;
      const y = 0.16 + u * 1.45;
      const z = s.oz + wz * u * 0.9 + Math.cos(elapsed * 2.3 + i * 1.7) * 0.12 * u;
      s.mesh.position.set(x, y, z);
      const sc = (1 - u * 0.7) * 0.9;
      s.mesh.scale.setScalar(sc);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.92;
    }

    void emberLumps;
  };

  return {
    root,
    shadowScale: [1.15, 0.85],
    animate: (dt: number, elapsed: number) => {
      // Gentle cross-breeze default for gallery standalone view
      animateWithWind(dt, elapsed, 0.78, -0.36, 0.52);
    },
    animateWithWind,
  };
}

