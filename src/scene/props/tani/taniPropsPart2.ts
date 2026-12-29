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
