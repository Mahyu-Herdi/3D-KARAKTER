import * as THREE from 'three';
import type { TaniMaterialSet } from './taniMaterials';

export interface TaniRigAnimateFn {
  (dt: number, elapsed: number): void;
}

export interface TaniRigOperateFn {
  (dt: number, elapsed: number, speed: number, active: boolean, flying?: boolean): void;
}

export interface BuiltTaniProp {
  root: THREE.Group;
  shadowScale: [number, number];
  animate?: TaniRigAnimateFn;
  updateOperate?: TaniRigOperateFn;
}

function makeShadowMesh(
  geo: THREE.PlaneGeometry,
  tex: THREE.Texture,
  opacity: number,
  sx: number,
  sz: number,
  trackMat: <T extends THREE.Material>(m: T) => T,
): THREE.Mesh {
  const mat = trackMat(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.position.y = 0.01;
  mesh.scale.set(sx, sz, 1);
  return mesh;
}

export function createSteamWispPool(
  parent: THREE.Object3D,
  steamTex: THREE.CanvasTexture,
  count: number,
  baseY: number,
  radiusSpread: number,
  heightTravel: number,
  baseScale: number,
  trackMat: <T extends THREE.Material>(m: T) => T,
): TaniRigAnimateFn {
  const wisps: Array<{ sprite: THREE.Sprite; mat: THREE.SpriteMaterial; phase: number; ox: number; oz: number }> = [];
  for (let i = 0; i < count; i++) {
    const mat = trackMat(
      new THREE.SpriteMaterial({
        map: steamTex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }),
    );
    const sp = new THREE.Sprite(mat);
    const ang = (i / count) * Math.PI * 2;
    const rad = radiusSpread * (0.28 + ((i * 37) % 100) / 140);
    const ox = Math.cos(ang) * rad;
    const oz = Math.sin(ang) * rad;
    sp.position.set(ox, baseY, oz);
    sp.scale.setScalar(baseScale);
    parent.add(sp);
    wisps.push({ sprite: sp, mat, phase: i / count, ox, oz });
  }
  return (_dt, elapsed) => {
    for (let i = 0; i < wisps.length; i++) {
      const w = wisps[i];
      const t = (elapsed * 0.36 + w.phase) % 1;
      const swayX = Math.sin(elapsed * 1.4 + w.phase * Math.PI * 2) * radiusSpread * 0.6;
      const swayZ = Math.cos(elapsed * 1.1 + w.phase * Math.PI * 2) * radiusSpread * 0.45;
      w.sprite.position.set(w.ox + swayX * t, baseY + t * heightTravel, w.oz + swayZ * t);
      const s = baseScale * (0.72 + t * 1.35);
      w.sprite.scale.set(s, s * 1.25, 1);
      w.mat.opacity = Math.sin(t * Math.PI) * 0.42;
    }
  };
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

// -------------------------------------------------------------------------
// 1. CANGKUL (Smooth sculpted hardwood handle + curved forged soil-dusted blade)
// -------------------------------------------------------------------------
export function buildCangkul(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'Cangkul';

  // Slightly arched organic hardwood shaft leaning gracefully on display
  const assembly = new THREE.Group();
  assembly.position.set(0, 0.0, 0);
  root.add(assembly);

  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.09, -0.02),
    new THREE.Vector3(0, 0.55, -0.015),
    new THREE.Vector3(0, 1.05, 0.005),
    new THREE.Vector3(0, 1.48, -0.012),
  ]);
  const shaft = addMesh(assembly, trackGeo(new THREE.TubeGeometry(shaftCurve, 24, 0.028, 16, false)), m.woodWarm);
  shaft.scale.set(0.95, 1, 1.08);

  // Turned rounded end knob
  addMesh(assembly, trackGeo(new THREE.SphereGeometry(0.032, 16, 12)), m.woodDark, 0, 1.485, -0.012);

  // Subtle carved grip rings near top handle
  for (let i = 0; i < 3; i++) {
    const ring = addMesh(assembly, trackGeo(new THREE.TorusGeometry(0.029, 0.004, 8, 20)), m.woodDark, 0, 1.24 + i * 0.06, -0.005);
    ring.rotation.x = Math.PI / 2;
  }

  // Iron socket collar (doran ring) wrapping shaft base + wooden wedge pin
  const collarPts = [
    new THREE.Vector2(0.038, -0.06),
    new THREE.Vector2(0.044, -0.02),
    new THREE.Vector2(0.043, 0.05),
    new THREE.Vector2(0.035, 0.085),
  ];
  const collarGeo = trackGeo(new THREE.LatheGeometry(collarPts, 24));
  collarGeo.scale(0.95, 1.0, 1.25);
  addMesh(assembly, collarGeo, m.ironForged, 0, 0.125, -0.01);
  // Securing wooden wedge + rivet
  const wedge = addMesh(assembly, trackGeo(new THREE.CapsuleGeometry(0.011, 0.055, 6, 10)), m.woodDark, 0, 0.065, -0.022, 0.35, 0, 0);
  wedge.scale.set(1.2, 1, 0.7);
  addMesh(assembly, trackGeo(new THREE.SphereGeometry(0.008, 10, 8)), m.steelBlade, 0.038, 0.12, -0.01);
  addMesh(assembly, trackGeo(new THREE.SphereGeometry(0.008, 10, 8)), m.steelBlade, -0.038, 0.12, -0.01);

  // Curved forged iron neck + slightly dished hoe blade resting cleanly on y = 0.000
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.075, 0.14);
  bladeShape.quadraticCurveTo(0, 0.155, 0.075, 0.14);
  bladeShape.quadraticCurveTo(0.115, 0.02, 0.132, -0.14);
  bladeShape.quadraticCurveTo(0.12, -0.17, 0.0, -0.178);
  bladeShape.quadraticCurveTo(-0.12, -0.17, -0.132, -0.14);
  bladeShape.quadraticCurveTo(-0.115, 0.02, -0.075, 0.14);

  const bladeGeo = addRoundedExtrude(bladeShape, 0.016, 0.004, trackGeo);
  // Bend blade gracefully along Y for authentic forged concavity
  const pos = bladeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const lz = pos.getZ(i);
    const curveZ = Math.pow((ly - 0.12) * 1.4, 2) * 0.24 - lx * lx * 0.65;
    pos.setZ(i, lz + curveZ);
  }
  bladeGeo.computeVertexNormals();
  // Blade angle ~76 degrees from vertical handle so cutting edge plants squarely at y = 0
  const bladePivot = new THREE.Group();
  bladePivot.position.set(0, 0.125, 0.028);
  bladePivot.rotation.x = 0.34;
  assembly.add(bladePivot);
  addMesh(bladePivot, bladeGeo, m.ironDirt, 0, -0.08, 0.14, -1.24, 0, 0);

  // Subtle reinforcing spine rib down center of forged blade
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.01),
    new THREE.Vector3(0, -0.045, 0.12),
    new THREE.Vector3(0, -0.09, 0.24),
  ]);
  addMesh(bladePivot, trackGeo(new THREE.TubeGeometry(ribCurve, 12, 0.01, 8, false)), m.ironForged);

  // Tilt the entire cangkul slightly back onto a clean hero silhouette resting on blade edge + shaft tip
  assembly.rotation.x = -0.16;
  assembly.position.set(0, 0.02, 0.0);
  // Guarantee grounded lowest vertex at y = 0.000
  const box = new THREE.Box3().setFromObject(assembly);
  assembly.position.y -= box.min.y;

  return { root, shadowScale: [0.55, 0.48] };
}

// -------------------------------------------------------------------------
// 2. SABIT PADI (Sculpted crescent steel blade + brass ferrule + turned wood handle)
// -------------------------------------------------------------------------
export function buildSabit(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'SabitPadi';

  const hero = new THREE.Group();
  root.add(hero);

  // Turned ergonomic wooden handle (LatheGeometry)
  const handlePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.032, 0.015),
    new THREE.Vector2(0.04, 0.07),
    new THREE.Vector2(0.033, 0.16),
    new THREE.Vector2(0.038, 0.25),
    new THREE.Vector2(0.031, 0.31),
    new THREE.Vector2(0.026, 0.34),
  ];
  addMesh(hero, trackGeo(new THREE.LatheGeometry(handlePts, 24)), m.woodWarm);

  // Brass ferrule collar + end rivet ring
  const ferrulePts = [
    new THREE.Vector2(0.033, 0.315),
    new THREE.Vector2(0.035, 0.365),
    new THREE.Vector2(0.029, 0.39),
  ];
  addMesh(hero, trackGeo(new THREE.LatheGeometry(ferrulePts, 24)), m.brass);
  const pommelRing = addMesh(hero, trackGeo(new THREE.TorusGeometry(0.024, 0.006, 8, 20)), m.brass, 0, 0.02, 0);
  pommelRing.rotation.x = Math.PI / 2;

  // Forged neck tang rising out of ferrule
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.38, 0),
    new THREE.Vector3(0.012, 0.45, 0),
    new THREE.Vector3(0.048, 0.51, 0),
  ]);
  addMesh(hero, trackGeo(new THREE.TubeGeometry(neckCurve, 14, 0.014, 12, false)), m.ironForged);

  // Sweeping traditional crescent sickle blade
  const sickleShape = new THREE.Shape();
  sickleShape.moveTo(0.04, 0.5);
  // Outer curved spine
  sickleShape.bezierCurveTo(0.24, 0.58, 0.38, 0.72, 0.34, 0.94);
  sickleShape.bezierCurveTo(0.3, 1.12, 0.1, 1.24, -0.18, 1.22);
  // Sharp curved point
  sickleShape.quadraticCurveTo(-0.24, 1.21, -0.26, 1.18);
  // Inner concave cutting edge back to neck
  sickleShape.bezierCurveTo(0.02, 1.15, 0.21, 1.05, 0.24, 0.88);
  sickleShape.bezierCurveTo(0.27, 0.72, 0.16, 0.6, 0.02, 0.53);
  sickleShape.closePath();

  const bladeGeo = addRoundedExtrude(sickleShape, 0.012, 0.003, trackGeo);
  // Subtle chisel bevel taper toward inner cutting edge
  addMesh(hero, bladeGeo, m.steelBlade);

  // Subtle decorative spine ridge along outer curve
  const spineRidge = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.045, 0.515, 0),
    new THREE.Vector3(0.23, 0.62, 0),
    new THREE.Vector3(0.328, 0.84, 0),
    new THREE.Vector3(0.255, 1.08, 0),
    new THREE.Vector3(0.04, 1.2, 0),
  ]);
  addMesh(hero, trackGeo(new THREE.TubeGeometry(spineRidge, 24, 0.0085, 10, false)), m.ironForged);

  // Stand upright at a crisp heroic angle resting cleanly on base
  hero.scale.setScalar(1.2);
  hero.rotation.z = -0.12;
  const box = new THREE.Box3().setFromObject(hero);
  hero.position.y -= box.min.y;

  return { root, shadowScale: [0.46, 0.34] };
}

// -------------------------------------------------------------------------
// 3. TANGKI SEMPROT MANUAL GENDONG (Curved molded backpack tank + hose + brass wand)
// -------------------------------------------------------------------------
export function buildSemprot(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'TangkiSemprot';

  // Sculpted smooth rounded backpack tank using extruded stadium profile
  const tankShape = new THREE.Shape();
  const w = 0.24;
  const h = 0.36;
  tankShape.moveTo(-w + 0.08, -h);
  tankShape.lineTo(w - 0.08, -h);
  tankShape.quadraticCurveTo(w, -h, w, -h + 0.08);
  tankShape.lineTo(w, h - 0.09);
  tankShape.quadraticCurveTo(w, h, w - 0.09, h);
  tankShape.lineTo(-w + 0.09, h);
  tankShape.quadraticCurveTo(-w, h, -w, h - 0.09);
  tankShape.lineTo(-w, -h + 0.08);
  tankShape.quadraticCurveTo(-w, -h, -w + 0.08, -h);

  const tankGeo = trackGeo(
    new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.036,
      bevelSegments: 5,
      curveSegments: 20,
    }),
  );
  tankGeo.translate(0, 0, -0.12);
  addMesh(root, tankGeo, m.sprayerBlue, 0, 0.45, 0);

  // Molded horizontal structural ribs
  for (const ry of [0.24, 0.44, 0.64]) {
    const rib = addMesh(root, trackGeo(new THREE.TorusGeometry(0.255, 0.011, 8, 36)), m.sprayerBlue, 0, ry, 0, Math.PI / 2, 0, 0);
    rib.scale.set(1.06, 0.64, 1.0);
  }

  // Molded dark base skirt sitting flush on y = 0.000
  const baseGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.265, 0.09, 32));
  baseGeo.scale(1.1, 1.0, 0.66);
  addMesh(root, baseGeo, m.darkChassis, 0, 0.045, 0);

  // Top fill cap (orange) + pressure gauge dome
  const capPts = [
    new THREE.Vector2(0.085, 0),
    new THREE.Vector2(0.092, 0.045),
    new THREE.Vector2(0.08, 0.075),
    new THREE.Vector2(0.035, 0.082),
    new THREE.Vector2(0.0, 0.082),
  ];
  addMesh(root, trackGeo(new THREE.LatheGeometry(capPts, 24)), m.sprayerOrange, -0.06, 0.85, 0.0);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.055, 20)), m.plasticRugged, 0.13, 0.865, 0.02);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20)), m.modernWhite, 0.13, 0.896, 0.02);

  // Back ergonomic padding cushion & curved shoulder straps
  const padGeo = addRoundedExtrude(
    (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.17, -0.25);
      s.quadraticCurveTo(0, -0.27, 0.17, -0.25);
      s.lineTo(0.17, 0.24);
      s.quadraticCurveTo(0, 0.27, -0.17, 0.24);
      s.closePath();
      return s;
    })(),
    0.032,
    0.014,
    trackGeo,
  );
  addMesh(root, padGeo, m.plasticRugged, 0, 0.44, -0.17);

  ([-1, 1] as const).forEach((s) => {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.14, 0.72, -0.16),
      new THREE.Vector3(s * 0.15, 0.62, -0.29),
      new THREE.Vector3(s * 0.14, 0.36, -0.32),
      new THREE.Vector3(s * 0.14, 0.12, -0.21),
      new THREE.Vector3(s * 0.15, 0.09, -0.14),
    ]);
    const strap = addMesh(root, trackGeo(new THREE.TubeGeometry(strapCurve, 22, 0.022, 10, false)), m.sprayerOrange);
    strap.scale.set(1.45, 1, 0.5);
  });

  // Side manual pump lever (animate subtle pumping!)
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.28, 0.16, -0.02);
  root.add(leverPivot);
  addMesh(leverPivot, trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 16)), m.darkChassis, 0, 0, 0, 0, 0, Math.PI / 2);
  const rodCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0, 0),
    new THREE.Vector3(0.11, 0.08, 0.14),
    new THREE.Vector3(0.11, 0.06, 0.38),
  ]);
  addMesh(leverPivot, trackGeo(new THREE.TubeGeometry(rodCurve, 18, 0.013, 10, false)), m.steelClean);
  addMesh(leverPivot, trackGeo(new THREE.CapsuleGeometry(0.022, 0.13, 8, 12)), m.sprayerOrange, 0.11, 0.06, 0.44, Math.PI / 2, 0, 0);

  // Braided curved rubber hose leading to spray wand & brass nozzle
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.18, 0.08),
    new THREE.Vector3(-0.36, 0.12, 0.19),
    new THREE.Vector3(-0.39, 0.32, 0.25),
    new THREE.Vector3(-0.34, 0.52, 0.18),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(hoseCurve, 28, 0.013, 10, false)), m.rubberBlack);

  // Wand + trigger grip + brass conical spray nozzle clipped beside tank
  addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.022, 0.16, 8, 12)), m.sprayerOrange, -0.34, 0.59, 0.18);
  const wandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.68, 0.18),
    new THREE.Vector3(-0.34, 0.96, 0.2),
    new THREE.Vector3(-0.3, 1.12, 0.27),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(wandCurve, 16, 0.01, 10, false)), m.steelBlade);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.024, 0.012, 0.05, 16)), m.brass, -0.295, 1.135, 0.29, 0.72, 0, -0.3);

  return {
    root,
    shadowScale: [0.68, 0.58],
    animate: (_dt, elapsed) => {
      leverPivot.rotation.x = Math.sin(elapsed * 2.1) * 0.14;
    },
  };
}

// -------------------------------------------------------------------------
// 4. PERONTOK PADI PEDAL (Traditional slatted wood pedal thresher, slightly dusty)
// -------------------------------------------------------------------------
export function buildThresher(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'PerontokPadiPedal';

  // Turned sturdy wooden A-frame legs (ground flush at y = 0.000)
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.042, 0.88, 14));
  ([-0.52, 0.52] as const).forEach((x) => {
    addMesh(root, legGeo, m.woodDusty, x, 0.43, -0.3, 0.18, 0, 0);
    addMesh(root, legGeo, m.woodDusty, x, 0.43, 0.3, -0.18, 0, 0);
    // Horizontal cross rail
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 12)), m.woodAged, x, 0.26, 0, Math.PI / 2, 0, 0);
  });
  // Longitudinal tie beams
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.12, 12)), m.woodAged, 0, 0.26, -0.31, 0, 0, Math.PI / 2);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.12, 12)), m.woodAged, 0, 0.26, 0.26, 0, 0, Math.PI / 2);

  // Smooth rounded wooden side walls enclosing drum
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-0.34, 0);
  wallShape.lineTo(0.34, 0);
  wallShape.lineTo(0.34, 0.38);
  wallShape.quadraticCurveTo(0.32, 0.66, 0, 0.68);
  wallShape.quadraticCurveTo(-0.32, 0.66, -0.34, 0.38);
  wallShape.closePath();
  const wallGeo = addRoundedExtrude(wallShape, 0.048, 0.014, trackGeo);
  wallGeo.rotateY(Math.PI / 2);
  addMesh(root, wallGeo, m.woodDusty, -0.5, 0.56, 0);
  addMesh(root, wallGeo, m.woodDusty, 0.5, 0.56, 0);

  // Slatted curved rear hood shield (to catch flying paddy grains)
  const hoodGeo = trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.98, 28, 1, true, Math.PI * 0.65, Math.PI * 0.95));
  hoodGeo.rotateZ(Math.PI / 2);
  const hoodMat = m.woodDusty.clone();
  hoodMat.side = THREE.DoubleSide;
  const hood = addMesh(root, hoodGeo, hoodMat, 0, 0.88, -0.02);
  hood.rotation.x = 0.08;

  // Curved metal trim edges on hood
  ([-0.49, 0.49] as const).forEach((x) => {
    const rim = addMesh(root, trackGeo(new THREE.TorusGeometry(0.352, 0.014, 8, 28, Math.PI * 0.95)), m.ironForged, x, 0.88, -0.02);
    rim.rotation.set(0, Math.PI / 2, Math.PI * 0.65);
  });

  // Lower sloped dust/grain collection apron
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-0.48, -0.22);
  apronShape.lineTo(0.48, -0.22);
  apronShape.lineTo(0.48, 0.22);
  apronShape.lineTo(-0.48, 0.22);
  apronShape.closePath();
  addMesh(root, addRoundedExtrude(apronShape, 0.03, 0.008, trackGeo), m.woodAged, 0, 0.62, -0.08, -1.32, 0, 0);

  // Rotating spiked threshing drum
  const drumPivot = new THREE.Group();
  drumPivot.position.set(0, 0.92, 0.02);
  root.add(drumPivot);

  const drumGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.92, 24));
  drumGeo.rotateZ(Math.PI / 2);
  addMesh(drumPivot, drumGeo, m.woodWarm);

  // Iron end flanges + steel axle
  const axle = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1.24, 16));
  axle.rotateZ(Math.PI / 2);
  addMesh(drumPivot, axle, m.ironForged);
  ([-0.44, 0.44] as const).forEach((x) => {
    const flange = addMesh(drumPivot, trackGeo(new THREE.TorusGeometry(0.242, 0.016, 10, 28)), m.ironForged, x, 0, 0, 0, Math.PI / 2, 0);
    flange.castShadow = true;
  });

  // Curved iron wire-loop threshing teeth arranged cleanly around drum
  const toothGeo = trackGeo(new THREE.TorusGeometry(0.038, 0.007, 8, 12, Math.PI));
  for (let row = 0; row < 8; row++) {
    const ang = (row / 8) * Math.PI * 2;
    for (let col = 0; col < 7; col++) {
      const tx = -0.36 + col * 0.12 + (row % 2) * 0.04;
      if (tx > 0.38) continue;
      const tooth = new THREE.Mesh(toothGeo, m.steelBlade);
      tooth.position.set(tx, Math.cos(ang) * 0.24, Math.sin(ang) * 0.24);
      tooth.rotation.x = ang - Math.PI * 0.5;
      tooth.rotation.z = Math.PI * 0.5;
      drumPivot.add(tooth);
    }
  }

  // Foot pedal treadle bar + side crank link
  const pedalPivot = new THREE.Group();
  pedalPivot.position.set(0, 0.16, -0.3);
  root.add(pedalPivot);
  const pedalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.38, 0, 0.72),
    new THREE.Vector3(0.0, 0, 0.74),
    new THREE.Vector3(0.38, 0, 0.72),
  ]);
  addMesh(pedalPivot, trackGeo(new THREE.TubeGeometry(pedalCurve, 18, 0.026, 10, false)), m.woodWarm);
  addMesh(pedalPivot, trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.76, 10)), m.ironForged, -0.36, 0, 0.36, Math.PI / 2, 0, 0);
  addMesh(pedalPivot, trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.76, 10)), m.ironForged, 0.36, 0, 0.36, Math.PI / 2, 0, 0);

  // Connecting rod on right side (+X)
  const linkRod = addMesh(root, trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 10)), m.ironForged, 0.58, 0.54, 0.04, 0.08, 0, 0);
  const crankArm = addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.018, 0.14, 6, 10)), m.ironForged, 0.58, 0.92, 0.02, Math.PI / 2, 0, 0);

  const box = new THREE.Box3().setFromObject(root);
  root.position.y = 0;
  if (box.min.y !== 0) {
    // Keep pivot grounded flush
    root.children.forEach((ch) => {
      ch.position.y -= box.min.y;
    });
  }

  return {
    root,
    shadowScale: [1.35, 0.95],
    animate: (dt, elapsed) => {
      drumPivot.rotation.x += dt * 2.4;
      const p = Math.sin(elapsed * 2.4);
      pedalPivot.rotation.x = p * 0.16;
      linkRod.position.y = 0.54 - box.min.y + p * 0.06;
      crankArm.rotation.x = elapsed * 2.4;
    },
  };
}

// -------------------------------------------------------------------------
// 5. CAPING BAMBU (Smooth woven conical farmer hat + inner ring + red tie cord)
// -------------------------------------------------------------------------
export function buildCaping(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'CapingBambu';

  const conePts = [
    new THREE.Vector2(0.0, 0.38),
    new THREE.Vector2(0.06, 0.33),
    new THREE.Vector2(0.18, 0.24),
    new THREE.Vector2(0.32, 0.13),
    new THREE.Vector2(0.46, 0.045),
    new THREE.Vector2(0.56, 0.014),
  ];
  const hatGeo = trackGeo(new THREE.LatheGeometry(conePts, 48));
  addMesh(root, hatGeo, m.bambooWoven);

  // Dark braided bamboo rim binding
  const rim = addMesh(root, trackGeo(new THREE.TorusGeometry(0.56, 0.016, 12, 48)), m.woodAged, 0, 0.016, 0, Math.PI / 2, 0, 0);
  rim.castShadow = true;

  // Apex woven cap tip
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.036, 16, 12)), m.woodAged, 0, 0.375, 0);

  // Radial split-bamboo rib seams under/on hat
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.37, 0),
      new THREE.Vector3(Math.cos(a) * 0.27, 0.175, Math.sin(a) * 0.27),
      new THREE.Vector3(Math.cos(a) * 0.55, 0.02, Math.sin(a) * 0.55),
    ]);
    addMesh(root, trackGeo(new THREE.TubeGeometry(ribCurve, 14, 0.006, 8, false)), m.bambooPole);
  }

  // Inner bamboo head ring (kopiah)
  addMesh(root, trackGeo(new THREE.TorusGeometry(0.21, 0.014, 10, 32)), m.bambooPole, 0, 0.09, 0, Math.PI / 2, 0, 0);

  // Soft curved chin tie cord resting neatly under rim
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, 0.09, 0),
    new THREE.Vector3(-0.14, 0.03, 0.24),
    new THREE.Vector3(0, 0.016, 0.34),
    new THREE.Vector3(0.14, 0.03, 0.24),
    new THREE.Vector3(0.2, 0.09, 0),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(cordCurve, 22, 0.007, 8, false)), m.redCord);

  return { root, shadowScale: [0.85, 0.85] };
}

// -------------------------------------------------------------------------
// 6. TRAKTOR TANGAN MODERN (Walk-behind hand tractor with chevron wheels & rotary tiller)
// -------------------------------------------------------------------------
export function buildTraktor(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'TraktorTangan';

  // Sculpted chunky chevron rubber drive wheels (grounded y = 0.000 at radius = 0.42)
  const wheelR = 0.42;
  const wheelPivotL = new THREE.Group();
  wheelPivotL.position.set(-0.56, wheelR, 0.32);
  const wheelPivotR = new THREE.Group();
  wheelPivotR.position.set(0.56, wheelR, 0.32);
  root.add(wheelPivotL, wheelPivotR);

  [wheelPivotL, wheelPivotR].forEach((wp) => {
    const tire = addMesh(wp, trackGeo(new THREE.TorusGeometry(0.32, 0.1, 16, 36)), m.rubberTire, 0, 0, 0, 0, Math.PI / 2, 0);
    tire.castShadow = true;
    const rim = addMesh(wp, trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.11, 24)), m.modernWhite, 0, 0, 0, 0, 0, Math.PI / 2);
    rim.castShadow = true;
    addMesh(wp, trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.15, 16)), m.darkChassis, 0, 0, 0, 0, 0, Math.PI / 2);
    for (let b = 0; b < 6; b++) {
      const ba = (b / 6) * Math.PI * 2;
      addMesh(wp, trackGeo(new THREE.SphereGeometry(0.018, 10, 8)), m.steelBlade, 0.07, Math.cos(ba) * 0.15, Math.sin(ba) * 0.15);
      addMesh(wp, trackGeo(new THREE.SphereGeometry(0.018, 10, 8)), m.steelBlade, -0.07, Math.cos(ba) * 0.15, Math.sin(ba) * 0.15);
    }
  });

  // Heavy cast-iron axle & curved gearbox body
  const axleGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.18, 18));
  axleGeo.rotateZ(Math.PI / 2);
  addMesh(root, axleGeo, m.darkChassis, 0, wheelR, 0.32);

  // Main sleek red hood & diesel engine cowl
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.56, 0);
  hoodShape.lineTo(0.68, 0);
  hoodShape.quadraticCurveTo(0.84, 0.02, 0.84, 0.22);
  hoodShape.quadraticCurveTo(0.82, 0.44, 0.62, 0.48);
  hoodShape.lineTo(-0.42, 0.5);
  hoodShape.quadraticCurveTo(-0.58, 0.48, -0.58, 0.3);
  hoodShape.closePath();
  const hoodGeo = addRoundedExtrude(hoodShape, 0.44, 0.036, trackGeo);
  hoodGeo.rotateY(Math.PI / 2);
  addMesh(root, hoodGeo, m.tractorRed, 0, 0.46, 0.42);

  // Side engine cooling fins (layered metallic plates)
  for (let i = 0; i < 6; i++) {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 20)), m.aluminum, 0.27, 0.72, 0.58 - i * 0.035, Math.PI / 2, 0, 0);
  }
  // Fuel tank dome & cap
  addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.13, 0.22, 10, 20)), m.tractorRed, -0.05, 0.99, 0.62, Math.PI / 2, 0, 0);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.045, 16)), m.darkChassis, -0.05, 1.13, 0.68);

  // Exposed belt flywheel & belt guard cover on left side
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 24)), m.darkChassis, -0.29, 0.68, 0.66, 0, 0, Math.PI / 2);
  const beltGuardPts = [
    new THREE.Vector3(-0.29, 0.68, 0.66),
    new THREE.Vector3(-0.29, 0.52, 0.3),
  ];
  addMesh(root, trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beltGuardPts), 12, 0.065, 12, false)), m.harvesterAccent);

  // Curved vertical exhaust pipe muffler
  const exhCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.88, 0.78),
    new THREE.Vector3(0.29, 1.05, 0.8),
    new THREE.Vector3(0.29, 1.32, 0.77),
    new THREE.Vector3(0.32, 1.39, 0.7),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(exhCurve, 18, 0.024, 12, false)), m.darkChassis);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.18, 16)), m.ironForged, 0.29, 1.18, 0.79);

  // Front LED headlamp bezel
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 0.09, 20)), m.darkChassis, 0, 0.74, 1.27, Math.PI / 2, 0, 0);
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.068, 16, 12)), m.ledWhite, 0, 0.74, 1.3, 0, 0, 0);

  // Rear curved fenders + smooth rotary tiller housing
  const fenderGeo = trackGeo(new THREE.CylinderGeometry(0.49, 0.49, 0.22, 24, 1, true, -Math.PI * 0.1, Math.PI * 0.75));
  fenderGeo.rotateZ(Math.PI / 2);
  const fenderMat = m.tractorRed.clone();
  fenderMat.side = THREE.DoubleSide;
  addMesh(root, fenderGeo, fenderMat, -0.56, wheelR, 0.32, -0.6, 0, 0);
  addMesh(root, fenderGeo, fenderMat, 0.56, wheelR, 0.32, -0.6, 0, 0);

  // Rear rotary tiller hood & curved tilling blades
  const tillerHoodGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 24, 1, true, Math.PI * 0.5, Math.PI * 0.85));
  tillerHoodGeo.rotateZ(Math.PI / 2);
  const tillerMat = m.tractorRed.clone();
  tillerMat.side = THREE.DoubleSide;
  addMesh(root, tillerHoodGeo, tillerMat, 0, 0.32, -0.45);
  const tillerShaft = new THREE.Group();
  tillerShaft.position.set(0, 0.26, -0.45);
  root.add(tillerShaft);
  addMesh(tillerShaft, trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.9, 14)), m.darkChassis, 0, 0, 0, 0, 0, Math.PI / 2);
  for (let i = -3; i <= 3; i++) {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + i * 0.5;
      addMesh(
        tillerShaft,
        trackGeo(new THREE.CapsuleGeometry(0.012, 0.16, 4, 8)),
        m.steelBlade,
        i * 0.12,
        Math.cos(a) * 0.12,
        Math.sin(a) * 0.12,
        a,
        0,
        0.2,
      );
    }
  }

  // Twin sweeping ergonomic steering handlebars + grips & levers
  ([-1, 1] as const).forEach((s) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.18, 0.62, 0.1),
      new THREE.Vector3(s * 0.24, 0.84, -0.48),
      new THREE.Vector3(s * 0.38, 1.0, -1.04),
      new THREE.Vector3(s * 0.44, 1.03, -1.26),
    ]);
    addMesh(root, trackGeo(new THREE.TubeGeometry(hCurve, 26, 0.024, 12, false)), m.darkChassis);
    addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.032, 0.16, 8, 12)), m.rubberBlack, s * 0.45, 1.035, -1.32, Math.PI / 2, 0, 0);
    // Clutch lever
    addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.01, 0.12, 6, 8)), m.steelBlade, s * 0.4, 1.01, -1.25, Math.PI / 2, 0, 0);
  });
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 12)), m.darkChassis, 0, 0.96, -0.94, 0, 0, Math.PI / 2);

  return {
    root,
    shadowScale: [1.65, 2.25],
    animate: (dt) => {
      tillerShaft.rotation.x += dt * 1.9;
    },
    updateOperate: (dt, _elapsed, speed, active) => {
      const wheelSpin = (speed / wheelR) * dt;
      wheelPivotL.rotation.x += wheelSpin;
      wheelPivotR.rotation.x += wheelSpin;
      tillerShaft.rotation.x += dt * (active ? 11.5 : Math.abs(speed) * 2.4 + 0.5);
    },
  };
}

// -------------------------------------------------------------------------
// 7. RICE TRANSPLANTER (Bright green/white sleek automated seedling planter)
// -------------------------------------------------------------------------
export function buildTransplanter(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'RiceTransplanter';

  // Floating twin pontoon skids resting cleanly at y = 0.000
  ([-0.46, 0.46] as const).forEach((x) => {
    const skidShape = new THREE.Shape();
    skidShape.moveTo(-0.8, 0.08);
    skidShape.lineTo(0.68, 0.08);
    skidShape.quadraticCurveTo(0.92, 0.1, 0.98, 0.24);
    skidShape.quadraticCurveTo(0.9, 0.28, 0.65, 0.2);
    skidShape.lineTo(-0.76, 0.2);
    skidShape.quadraticCurveTo(-0.86, 0.16, -0.8, 0.08);
    const sg = addRoundedExtrude(skidShape, 0.26, 0.025, trackGeo);
    sg.rotateY(Math.PI / 2);
    addMesh(root, sg, m.modernWhite, x, -0.055, 0);
  });
  // Center guide pontoon
  addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.08, 1.35, 8, 16)), m.modernWhite, 0, 0.08, -0.05, Math.PI / 2, 0, 0);

  // Narrow treaded paddy wheels (4 wheels grounded at y = 0.000)
  const wR = 0.34;
  const wCoords: Array<[number, number]> = [
    [-0.7, 0.56],
    [0.7, 0.56],
    [-0.76, -0.52],
    [0.76, -0.52],
  ];
  const wheelPivots: THREE.Group[] = [];
  wCoords.forEach(([wx, wz]) => {
    const wp = new THREE.Group();
    wp.position.set(wx, wR, wz);
    root.add(wp);
    addMesh(wp, trackGeo(new THREE.TorusGeometry(0.26, 0.08, 12, 32)), m.rubberTire, 0, 0, 0, 0, Math.PI / 2, 0);
    addMesh(wp, trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 20)), m.transplanterGreen, 0, 0, 0, 0, 0, Math.PI / 2);
    addMesh(wp, trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.13, 12)), m.darkChassis, 0, 0, 0, 0, 0, Math.PI / 2);
    wheelPivots.push(wp);
  });

  // Main sleek green/white body deck + front engine hood
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.68, 0);
  bodyShape.lineTo(0.84, 0);
  bodyShape.quadraticCurveTo(1.0, 0.02, 1.0, 0.22);
  bodyShape.quadraticCurveTo(0.92, 0.42, 0.65, 0.46);
  bodyShape.lineTo(-0.48, 0.46);
  bodyShape.quadraticCurveTo(-0.7, 0.44, -0.7, 0.24);
  bodyShape.closePath();
  const bodyGeo = addRoundedExtrude(bodyShape, 0.96, 0.04, trackGeo);
  bodyGeo.rotateY(Math.PI / 2);
  addMesh(root, bodyGeo, m.transplanterGreen, 0, 0.36, 0.25);

  // White top trim cowl + front headlights
  addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.24, 0.48, 10, 20)), m.modernWhite, 0, 0.84, 0.56, Math.PI / 2, 0, 0);
  ([-0.26, 0.26] as const).forEach((hx) => {
    addMesh(root, trackGeo(new THREE.SphereGeometry(0.055, 14, 10)), m.ledWhite, hx, 0.72, 1.24);
  });

  // Sculpted operator console & steering wheel
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.055, 0.07, 0.56, 16)), m.darkChassis, 0, 1.05, 0.22, -0.22, 0, 0);
  addMesh(root, trackGeo(new THREE.TorusGeometry(0.16, 0.02, 10, 24)), m.rubberBlack, 0, 1.32, 0.14, 0.95, 0, 0);
  // Contoured operator seat (no human character!)
  addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.15, 0.16, 8, 16)), m.darkChassis, 0, 0.96, -0.18, 0, 0, Math.PI / 2);
  addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.13, 0.18, 8, 14)), m.darkChassis, 0, 1.18, -0.34, -0.2, 0, Math.PI / 2);

  // Slanted stainless steel multi-lane seedling tray rack with lush green rice seedling mats
  const trayRack = new THREE.Group();
  trayRack.position.set(0, 0.98, -0.78);
  trayRack.rotation.x = 0.64;
  root.add(trayRack);

  const trayShape = new THREE.Shape();
  trayShape.moveTo(-0.92, -0.45);
  trayShape.lineTo(0.92, -0.45);
  trayShape.lineTo(0.92, 0.45);
  trayShape.lineTo(-0.92, 0.45);
  trayShape.closePath();
  addMesh(trayRack, addRoundedExtrude(trayShape, 0.036, 0.012, trackGeo), m.steelClean);

  // 4 lanes of lush green seedling turf mats + stainless lane dividers
  for (let i = 0; i < 4; i++) {
    const lx = -0.66 + i * 0.44;
    const matShape = new THREE.Shape();
    matShape.moveTo(-0.18, -0.38);
    matShape.lineTo(0.18, -0.38);
    matShape.lineTo(0.18, 0.38);
    matShape.lineTo(-0.18, 0.38);
    matShape.closePath();
    addMesh(trayRack, addRoundedExtrude(matShape, 0.052, 0.012, trackGeo), m.riceStalkGreen, lx, 0, 0.04);
    if (i < 3) {
      addMesh(trayRack, trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 10)), m.steelBlade, lx + 0.22, 0, 0.05);
    }
  }

  // Rear planting arm linkages (smooth oscillating animation!)
  const armPivots: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(-0.66 + i * 0.44, 0.54, -0.82);
    root.add(pivot);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.14, -0.18),
      new THREE.Vector3(0, -0.36, -0.1),
    ]);
    addMesh(pivot, trackGeo(new THREE.TubeGeometry(armCurve, 12, 0.022, 10, false)), m.modernWhite);
    addMesh(pivot, trackGeo(new THREE.ConeGeometry(0.022, 0.14, 12)), m.steelBlade, 0, -0.41, -0.09, Math.PI - 0.18, 0, 0);
    armPivots.push(pivot);
  }

  return {
    root,
    shadowScale: [1.95, 2.3],
    animate: (_dt, elapsed) => {
      for (let i = 0; i < armPivots.length; i++) {
        armPivots[i].rotation.x = Math.sin(elapsed * 3.8 + i * 0.8) * 0.24;
      }
    },
    updateOperate: (dt, elapsed, speed, active) => {
      const wheelSpin = (speed / wR) * dt;
      for (let i = 0; i < wheelPivots.length; i++) {
        wheelPivots[i].rotation.x += wheelSpin;
      }
      const amp = active ? 0.42 : Math.abs(speed) > 0.2 ? 0.22 : 0.04;
      const rate = active ? 8.6 : 3.8;
      for (let i = 0; i < armPivots.length; i++) {
        armPivots[i].rotation.x = Math.sin(elapsed * rate + i * 0.8) * amp;
      }
    },
  };
}

// -------------------------------------------------------------------------
// 8. DRONE PERTANIAN BESAR (Large agricultural hexacopter spraying drone)
// -------------------------------------------------------------------------
export function buildDrone(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'DronePertanian';

  // Wide curved carbon landing skids (grounded cleanly at y = 0.000)
  ([-0.58, 0.58] as const).forEach((x) => {
    const skid = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0.036, -0.78),
      new THREE.Vector3(x, 0.036, 0.78),
    ]);
    addMesh(root, trackGeo(new THREE.TubeGeometry(skid, 14, 0.032, 12, false)), m.carbonFiber);
    addMesh(root, trackGeo(new THREE.SphereGeometry(0.036, 12, 10)), m.droneOrange, x, 0.036, -0.78);
    addMesh(root, trackGeo(new THREE.SphereGeometry(0.036, 12, 10)), m.droneOrange, x, 0.036, 0.78);

    // Angled carbon struts up to chassis
    ([-0.38, 0.38] as const).forEach((z) => {
      const strut = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0.04, z),
        new THREE.Vector3(x * 0.62, 0.48, z * 0.82),
        new THREE.Vector3(x * 0.42, 0.76, z * 0.62),
      ]);
      addMesh(root, trackGeo(new THREE.TubeGeometry(strut, 14, 0.024, 10, false)), m.carbonFiber);
    });
  });

  // Large translucent chemical spray tank suspended beneath body
  const tankGeo = trackGeo(new THREE.SphereGeometry(0.42, 32, 22));
  tankGeo.scale(1.08, 0.78, 1.32);
  addMesh(root, tankGeo, m.tankTranslucent, 0, 0.5, 0);
  // Subtle tinted liquid meniscus inside tank
  const liqGeo = trackGeo(new THREE.SphereGeometry(0.37, 24, 16));
  liqGeo.scale(1.06, 0.48, 1.28);
  const liqMat = m.sprayerBlue.clone();
  liqMat.transparent = true;
  liqMat.opacity = 0.58;
  addMesh(root, liqGeo, liqMat, 0, 0.42, 0);
  // Tank orange cap neck on top/back
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 0.08, 20)), m.droneOrange, 0, 0.82, -0.18);

  // Dual curved spray booms & precision atomizing nozzles
  ([-0.75, 0.75] as const).forEach((x) => {
    const boomCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x * 0.45, 0.46, 0),
      new THREE.Vector3(x, 0.24, 0),
      new THREE.Vector3(x * 1.32, 0.24, 0),
    ]);
    addMesh(root, trackGeo(new THREE.TubeGeometry(boomCurve, 14, 0.018, 10, false)), m.aluminum);
    for (const nz of [-0.14, 0.14]) {
      addMesh(root, trackGeo(new THREE.CylinderGeometry(0.02, 0.036, 0.075, 14)), m.brass, x * 1.25, 0.19, nz);
    }
  });

  // Sleek sculpted aerodynamic central drone canopy
  const coreGeo = trackGeo(new THREE.SphereGeometry(0.5, 32, 20));
  coreGeo.scale(1.0, 0.36, 1.22);
  addMesh(root, coreGeo, m.carbonFiber, 0, 0.86, 0);

  const canopyGeo = trackGeo(new THREE.SphereGeometry(0.42, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.55));
  canopyGeo.scale(0.95, 0.44, 1.15);
  addMesh(root, canopyGeo, m.droneOrange, 0, 0.94, 0.04);

  // Front radar sensor eye + white headlight dome + RTK GPS mast
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.11, 20, 14)), m.darkChassis, 0, 0.84, 0.56);
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.065, 16, 12)), m.glassTinted, 0, 0.84, 0.63);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.014, 0.016, 0.24, 10)), m.aluminum, 0, 1.18, -0.22);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.065, 0.055, 0.036, 20)), m.modernWhite, 0, 1.3, -0.22);
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.018, 10, 8)), m.ledGreen, 0, 1.325, -0.22);

  // 6 angled carbon arms + brushless motors + spinning dual blades (Hexacopter!)
  const rotorGroups: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const tx = Math.cos(a) * 1.16;
    const tz = Math.sin(a) * 1.16;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.34, 0.86, Math.sin(a) * 0.34),
      new THREE.Vector3(tx * 0.72, 0.91, tz * 0.72),
      new THREE.Vector3(tx, 0.97, tz),
    ]);
    addMesh(root, trackGeo(new THREE.TubeGeometry(armCurve, 14, 0.032, 12, false)), m.carbonFiber);

    // Motor pod + LED ring under motor
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.075, 0.068, 0.09, 20)), m.darkChassis, tx, 1.0, tz);
    addMesh(root, trackGeo(new THREE.TorusGeometry(0.062, 0.008, 8, 18)), i < 3 ? m.ledGreen : m.ledAmber, tx, 0.955, tz, Math.PI / 2, 0, 0);

    const rPivot = new THREE.Group();
    rPivot.position.set(tx, 1.058, tz);
    rPivot.rotation.y = i * 0.7;
    root.add(rPivot);
    addMesh(rPivot, trackGeo(new THREE.SphereGeometry(0.036, 12, 10)), m.droneOrange);
    // Smooth tapered aerodynamic rotor blades
    ([-1, 1] as const).forEach((dir) => {
      const bGeo = trackGeo(new THREE.SphereGeometry(0.28, 16, 8));
      bGeo.scale(1.0, 0.045, 0.14);
      addMesh(rPivot, bGeo, m.carbonFiber, dir * 0.27, 0.0, 0);
    });
    rotorGroups.push(rPivot);
  }

  // Agricultural atomized spray mist plumes under the 4 brass nozzles (activated in Explore!)
  const sprayGroup = new THREE.Group();
  sprayGroup.visible = false;
  root.add(sprayGroup);
  const sprayMat = new THREE.MeshBasicMaterial({
    color: 0xbfe9ff,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sprayPlumes: THREE.Mesh[] = [];
  const sprayGeo = trackGeo(new THREE.ConeGeometry(0.46, 1.55, 14, 1, true));
  ([-0.75, 0.75] as const).forEach((x) => {
    for (const nz of [-0.14, 0.14]) {
      const plume = new THREE.Mesh(sprayGeo, sprayMat);
      plume.position.set(x * 1.25, -0.58, nz);
      sprayGroup.add(plume);
      sprayPlumes.push(plume);
    }
  });

  return {
    root,
    shadowScale: [2.25, 2.25],
    animate: (dt) => {
      sprayGroup.visible = false;
      for (let i = 0; i < rotorGroups.length; i++) {
        rotorGroups[i].rotation.y += dt * (i % 2 === 0 ? 11.5 : -11.5);
      }
    },
    updateOperate: (dt, elapsed, speed, active, flying = true) => {
      const rotorSpin = flying ? 26.0 + Math.abs(speed) * 1.4 : active ? 16.0 : 4.2;
      for (let i = 0; i < rotorGroups.length; i++) {
        rotorGroups[i].rotation.y += dt * (i % 2 === 0 ? rotorSpin : -rotorSpin);
      }
      sprayGroup.visible = active;
      if (active) {
        sprayMat.opacity = 0.28 + Math.sin(elapsed * 14.0) * 0.1;
        for (let i = 0; i < sprayPlumes.length; i++) {
          const pulse = 0.92 + Math.sin(elapsed * 16.0 + i * 1.4) * 0.14;
          sprayPlumes[i].scale.set(pulse, 1.0 + Math.cos(elapsed * 12.0 + i) * 0.12, pulse);
        }
      }
    },
  };
}

// -------------------------------------------------------------------------
// 9. REMOTE CONTROL DRONE (Smart controller with crisp live OLED telemetry screen)
// -------------------------------------------------------------------------
export function buildController(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'RemoteDrone';

  // Sleek display stand holding controller upright at clean studio presentation angle
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.04, 32)), m.darkChassis, 0, 0.02, 0);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.045, 0.06, 0.22, 16)), m.aluminum, 0, 0.13, -0.08, 0.25, 0, 0);

  const body = new THREE.Group();
  body.position.set(0, 0.48, 0.04);
  body.rotation.x = -0.32;
  root.add(body);

  // Smooth rounded ergonomic gamepad body
  const shellShape = new THREE.Shape();
  shellShape.moveTo(-0.46, -0.22);
  shellShape.quadraticCurveTo(0, -0.28, 0.46, -0.22);
  shellShape.quadraticCurveTo(0.64, -0.2, 0.64, 0.04);
  shellShape.quadraticCurveTo(0.62, 0.26, 0.42, 0.28);
  shellShape.lineTo(-0.42, 0.28);
  shellShape.quadraticCurveTo(-0.62, 0.26, -0.64, 0.04);
  shellShape.quadraticCurveTo(-0.64, -0.2, -0.46, -0.22);
  addMesh(body, addRoundedExtrude(shellShape, 0.11, 0.04, trackGeo), m.plasticRugged);

  // Safety orange contoured side rubber grips
  ([-0.55, 0.55] as const).forEach((x) => {
    addMesh(body, trackGeo(new THREE.CapsuleGeometry(0.09, 0.24, 10, 18)), m.droneOrange, x, -0.02, -0.015, 0, 0, x > 0 ? -0.18 : 0.18);
  });

  // Crisp glowing OLED telemetry screen recessed neatly on front face
  addMesh(body, trackGeo(new THREE.PlaneGeometry(0.62, 0.39)), m.droneScreen, 0, 0.04, 0.098);

  // Twin precision aluminum thumbstick gimbals
  ([-0.42, 0.42] as const).forEach((x) => {
    addMesh(body, trackGeo(new THREE.TorusGeometry(0.068, 0.012, 10, 24)), m.darkChassis, x, -0.01, 0.095);
    addMesh(body, trackGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.09, 14)), m.aluminum, x, -0.01, 0.125, Math.PI / 2, 0, 0);
    addMesh(body, trackGeo(new THREE.CylinderGeometry(0.036, 0.028, 0.022, 20)), m.droneOrange, x, -0.01, 0.17, Math.PI / 2, 0, 0);
  });

  // Small tactile flight mode buttons & status LED
  ([-0.14, 0.0, 0.14] as const).forEach((bx, idx) => {
    addMesh(body, trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.02, 16)), idx === 1 ? m.ledGreen : m.aluminum, bx, -0.2, 0.096, Math.PI / 2, 0, 0);
  });

  // Angled dual folding antennas on top
  ([-0.28, 0.28] as const).forEach((ax) => {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax, 0.29, -0.02),
      new THREE.Vector3(ax * 1.15, 0.48, -0.08),
      new THREE.Vector3(ax * 1.25, 0.62, -0.14),
    ]);
    addMesh(body, trackGeo(new THREE.TubeGeometry(antCurve, 12, 0.018, 10, false)), m.rubberBlack);
    addMesh(body, trackGeo(new THREE.SphereGeometry(0.02, 10, 8)), m.droneOrange, ax * 1.25, 0.62, -0.14);
  });

  // Top shoulder spray dial roller
  addMesh(body, trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 14)), m.aluminum, -0.34, 0.31, 0.02, 0, 0, Math.PI / 2);
  addMesh(body, trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 14)), m.aluminum, 0.34, 0.31, 0.02, 0, 0, Math.PI / 2);

  return { root, shadowScale: [0.85, 0.62] };
}

// -------------------------------------------------------------------------
// 10. COMBINE HARVESTER FUTURISTIK (Sleek pearl-white/emerald tracked harvester)
// -------------------------------------------------------------------------
export function buildHarvester(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'CombineHarvester';

  // Wide heavy rubber crawler tracks grounded at y = 0.000
  ([-0.82, 0.82] as const).forEach((x) => {
    const trackShape = new THREE.Shape();
    trackShape.moveTo(-1.12, 0.0);
    trackShape.lineTo(1.12, 0.0);
    trackShape.absarc(1.12, 0.32, 0.32, -Math.PI / 2, Math.PI / 2, false);
    trackShape.lineTo(-1.12, 0.64);
    trackShape.absarc(-1.12, 0.32, 0.32, Math.PI / 2, -Math.PI / 2, false);
    const tg = addRoundedExtrude(trackShape, 0.44, 0.025, trackGeo);
    tg.rotateY(Math.PI / 2);
    addMesh(root, tg, m.rubberTire, x, 0.025, -0.15);

    // Metallic track rollers & drive sprockets
    for (let z = -1.1; z <= 1.1; z += 0.55) {
      addMesh(root, trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 18)), m.darkChassis, x, 0.34, z - 0.15, 0, 0, Math.PI / 2);
    }
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.51, 20)), m.harvesterAccent, x, 0.34, 0.96, 0, 0, Math.PI / 2);
  });

  // Undercarriage structural frame
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 1.65, 16)), m.darkChassis, 0, 0.42, 0.2, 0, 0, Math.PI / 2);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 1.65, 16)), m.darkChassis, 0, 0.42, -0.75, 0, 0, Math.PI / 2);

  // Rear main engine bay & grain tank hopper hull (situated cleanly behind operator)
  const rearHullGeo = trackGeo(new THREE.BoxGeometry(1.42, 1.34, 1.40));
  addMesh(root, rearHullGeo, m.modernWhite, 0, 1.29, -0.75);
  // Emerald accent aero panels on rear hull sides
  const rearSideGeo = trackGeo(new THREE.BoxGeometry(1.54, 0.62, 1.32));
  addMesh(root, rearSideGeo, m.harvesterEmerald, 0, 1.08, -0.75);

  // Dedicated open operator driving deck floor platform
  const deckGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.08, 1.08));
  addMesh(root, deckGeo, m.darkChassis, 0, 0.82, 0.48);

  // Low aerodynamic front bulkhead cowl under the windshield (lowered so entire driver torso is visible!)
  const noseGeo = trackGeo(new THREE.BoxGeometry(1.42, 0.28, 0.26));
  addMesh(root, noseGeo, m.modernWhite, 0, 0.84, 1.02);
  const noseTrimGeo = trackGeo(new THREE.BoxGeometry(1.44, 0.06, 0.28));
  addMesh(root, noseTrimGeo, m.harvesterEmerald, 0, 0.98, 1.02);

  // Ergonomic cushioned operator seat with pedestal
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.08, 0.10, 0.20, 16)), m.darkChassis, 0, 0.94, 0.35);
  addMesh(root, trackGeo(new THREE.BoxGeometry(0.46, 0.10, 0.40)), m.darkChassis, 0, 1.08, 0.35);
  addMesh(root, trackGeo(new THREE.BoxGeometry(0.38, 0.02, 0.32)), m.harvesterEmerald, 0, 1.135, 0.35);
  addMesh(root, trackGeo(new THREE.BoxGeometry(0.44, 0.44, 0.08)), m.darkChassis, 0, 1.36, 0.18, -0.12, 0, 0);
  addMesh(root, trackGeo(new THREE.BoxGeometry(0.24, 0.12, 0.08)), m.harvesterEmerald, 0, 1.62, 0.15, -0.12, 0, 0);
  ([-0.25, 0.25] as const).forEach((ax) => {
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.024, 0.22, 6, 10));
    armGeo.rotateX(Math.PI / 2);
    addMesh(root, armGeo, m.darkChassis, ax, 1.22, 0.33);
  });

  // Operator steering console binnacle & controls
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.05, 0.07, 0.46, 16)), m.darkChassis, 0, 1.04, 0.72, -0.25, 0, 0);
  addMesh(root, trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.22)), m.darkChassis, 0, 1.20, 0.70, -0.25, 0, 0);
  addMesh(root, trackGeo(new THREE.PlaneGeometry(0.20, 0.10)), m.droneScreen, 0, 1.26, 0.62, -0.65, 0, 0);
  addMesh(root, trackGeo(new THREE.TorusGeometry(0.15, 0.016, 10, 24)), m.rubberBlack, 0, 1.28, 0.64, 0.95, 0, 0);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 12)), m.aluminum, 0, 1.28, 0.64, 0.95, 0, 0);
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.022, 10, 8)), m.harvesterAccent, -0.10, 1.36, 0.60);
  // Propulsion joystick & pedals
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.026, 0.036, 0.10, 12)), m.darkChassis, 0.24, 1.14, 0.48);
  const joyStick = trackGeo(new THREE.CapsuleGeometry(0.014, 0.12, 6, 10));
  joyStick.rotateX(0.22);
  addMesh(root, joyStick, m.harvesterAccent, 0.24, 1.22, 0.50);
  ([-0.12, 0.12] as const).forEach((px) => {
    addMesh(root, trackGeo(new THREE.BoxGeometry(0.08, 0.02, 0.12)), m.rubberBlack, px, 0.87, 0.68, 0.35, 0, 0);
  });

  // Left-side boarding steps & safety grab rail
  for (let step = 0; step < 2; step++) {
    const sy = 0.46 + step * 0.20;
    addMesh(root, trackGeo(new THREE.BoxGeometry(0.24, 0.024, 0.16)), m.darkChassis, -0.74, sy, 0.36 - step * 0.04);
  }
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.76, 0.46, 0.46),
    new THREE.Vector3(-0.76, 1.05, 0.46),
    new THREE.Vector3(-0.76, 1.35, 0.20),
    new THREE.Vector3(-0.76, 1.18, -0.05),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(railCurve, 16, 0.016, 10, false)), m.harvesterEmerald);

  // 4 structural ROPS pillars
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.045, 1.74, 0.045));
  addMesh(root, pillarGeo, m.darkChassis, -0.58, 1.75, 0.92, -0.05, 0, 0.04);
  addMesh(root, pillarGeo, m.darkChassis, 0.58, 1.75, 0.92, -0.05, 0, -0.04);
  addMesh(root, pillarGeo, m.darkChassis, -0.58, 1.77, -0.04, 0.04, 0, 0.04);
  addMesh(root, pillarGeo, m.darkChassis, 0.58, 1.77, -0.04, 0.04, 0, -0.04);

  // Panoramic clear windshield (crystal clear visibility for the entire driver body)
  const windGeo = trackGeo(new THREE.BoxGeometry(1.12, 1.62, 0.018));
  addMesh(root, windGeo, m.cabGlassClear, 0, 1.80, 0.94, -0.05, 0, 0);
  ([-0.59, 0.59] as const).forEach((wx) => {
    const sideWindGeo = trackGeo(new THREE.BoxGeometry(0.014, 1.58, 0.94));
    addMesh(root, sideWindGeo, m.cabGlassClear, wx, 1.78, 0.45);
  });

  // Modern white cab roof canopy with sun visor overhang & LED lights
  const roofCanopyGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.12, 1.28));
  addMesh(root, roofCanopyGeo, m.modernWhite, 0, 2.64, 0.48);
  const browGeo = trackGeo(new THREE.BoxGeometry(1.38, 0.08, 0.16));
  addMesh(root, browGeo, m.harvesterEmerald, 0, 2.68, 1.10, 0.18, 0, 0);
  addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.032, 0.78, 8, 12)), m.ledWhite, 0, 2.64, 1.14, 0, 0, Math.PI / 2);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.055, 0.07, 0.14, 18)), m.ledAmber, 0, 2.80, 0.42);

  // Side rearview mirrors
  ([-0.68, 0.68] as const).forEach((mx) => {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 8)), m.darkChassis, mx, 2.15, 0.96, 0, 0, mx > 0 ? -Math.PI / 3 : Math.PI / 3);
    addMesh(root, trackGeo(new THREE.BoxGeometry(0.04, 0.16, 0.08)), m.darkChassis, mx > 0 ? mx + 0.08 : mx - 0.08, 2.15, 1.00);
    addMesh(root, trackGeo(new THREE.PlaneGeometry(0.07, 0.14)), m.modernWhite, mx > 0 ? mx + 0.06 : mx - 0.06, 2.15, 0.96, 0, Math.PI, 0);
  });

  // Side engine exhaust & top grain tank hopper dome
  addMesh(root, trackGeo(new THREE.CapsuleGeometry(0.06, 0.45, 8, 12)), m.darkChassis, -0.58, 2.28, -0.82);
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.64, 24, 16)), m.harvesterEmerald, 0, 2.06, -0.68).scale.set(1.06, 0.46, 1.15);

  // Long sweeping articulated unloading auger spout extending gracefully along side-rear
  const augerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.45, 2.08, -0.75),
    new THREE.Vector3(0.88, 2.52, -0.82),
    new THREE.Vector3(1.52, 2.66, -1.55),
    new THREE.Vector3(1.62, 2.42, -1.78),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(augerCurve, 26, 0.125, 16, false)), m.harvesterEmerald);
  addMesh(root, trackGeo(new THREE.ConeGeometry(0.14, 0.22, 18)), m.harvesterAccent, 1.62, 2.34, -1.8, Math.PI, 0, 0);

  // Front angled feeder house leading down under deck to wide futuristic cutterbar header
  const feederCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.70, 0.88),
    new THREE.Vector3(0, 0.46, 1.62),
  ]);
  const feeder = addMesh(root, trackGeo(new THREE.TubeGeometry(feederCurve, 12, 0.24, 16, false)), m.darkChassis);
  feeder.scale.set(1.45, 0.85, 1.0);

  // Wide sleek cutterbar header trough + side crop dividers
  const headerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.38, 0.42, 1.88),
    new THREE.Vector3(1.38, 0.42, 1.88),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(headerCurve, 16, 0.24, 18, false)), m.harvesterEmerald);
  ([-1.42, 1.42] as const).forEach((hx) => {
    const divShape = new THREE.Shape();
    divShape.moveTo(-0.32, 0);
    divShape.lineTo(0.42, 0);
    divShape.quadraticCurveTo(0.68, 0.08, 0.68, 0.18);
    divShape.lineTo(0.1, 0.56);
    divShape.lineTo(-0.32, 0.56);
    divShape.closePath();
    const dg = addRoundedExtrude(divShape, 0.075, 0.02, trackGeo);
    dg.rotateY(Math.PI / 2);
    addMesh(root, dg, m.harvesterAccent, hx, 0.18, 2.02);
  });

  // Rotating front pickup reel (6 sleek curved tine bars!)
  const reelPivot = new THREE.Group();
  reelPivot.position.set(0, 0.74, 2.15);
  root.add(reelPivot);
  addMesh(reelPivot, trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.86, 14)), m.darkChassis, 0, 0, 0, 0, 0, Math.PI / 2);
  ([-1.28, 0, 1.28] as const).forEach((rx) => {
    addMesh(reelPivot, trackGeo(new THREE.TorusGeometry(0.32, 0.016, 8, 24)), m.modernWhite, rx, 0, 0, 0, Math.PI / 2, 0);
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bar = addMesh(
      reelPivot,
      trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 2.74, 10)),
      m.harvesterAccent,
      0,
      Math.cos(a) * 0.32,
      Math.sin(a) * 0.32,
      0,
      0,
      Math.PI / 2,
    );
    bar.castShadow = true;
  }

  return {
    root,
    shadowScale: [3.2, 4.4],
    animate: (dt) => {
      reelPivot.rotation.x += dt * 1.4;
    },
    updateOperate: (dt, _elapsed, speed, active) => {
      reelPivot.rotation.x += dt * (active ? 6.8 : Math.abs(speed) * 1.6 + 0.45);
    },
  };
}

// -------------------------------------------------------------------------
// 11. TIANG SENSOR IOT PERTANIAN (Sleek aluminum mast + mini solar + green pulsing LED)
// -------------------------------------------------------------------------
export function buildIoTSensor(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'SensorIoT';

  // Sculpted rugged soil base pad & probe cable loop grounded cleanly at y = 0.000
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 28)), m.mudSoil, 0, 0.03, 0);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 24)), m.darkChassis, 0, 0.08, 0);
  // Secondary soil moisture probe implanted nearby
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 14)), m.harvesterEmerald, 0.16, 0.12, 0.1);
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, 0.22, 0.1),
    new THREE.Vector3(0.18, 0.42, 0.06),
    new THREE.Vector3(0.03, 0.72, 0.02),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(cableCurve, 14, 0.009, 8, false)), m.rubberBlack);

  // Sleek brushed aluminum cylindrical mast pole
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 1.56, 20)), m.aluminum, 0, 0.86, 0);
  addMesh(root, trackGeo(new THREE.TorusGeometry(0.044, 0.008, 8, 20)), m.darkChassis, 0, 0.65, 0, Math.PI / 2, 0, 0);

  // Weather-shielded louvered sensor dome housing (stacked smooth disks)
  for (let i = 0; i < 4; i++) {
    addMesh(root, trackGeo(new THREE.CylinderGeometry(0.11, 0.125, 0.032, 24)), m.modernWhite, 0, 0.88 + i * 0.045, 0.06);
  }
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.088, 20, 12)), m.modernWhite, 0, 1.06, 0.06).scale.set(1, 0.55, 1);

  // Sleek electronics enclosure + glowing pulsing green status LED
  const boxShape = new THREE.Shape();
  boxShape.moveTo(-0.14, -0.14);
  boxShape.lineTo(0.14, -0.14);
  boxShape.quadraticCurveTo(0.18, -0.14, 0.18, -0.1);
  boxShape.lineTo(0.18, 0.1);
  boxShape.quadraticCurveTo(0.18, 0.14, 0.14, 0.14);
  boxShape.lineTo(-0.14, 0.14);
  boxShape.quadraticCurveTo(-0.18, 0.14, -0.18, 0.1);
  boxShape.lineTo(-0.18, -0.1);
  boxShape.quadraticCurveTo(-0.18, -0.14, -0.14, -0.14);
  addMesh(root, addRoundedExtrude(boxShape, 0.12, 0.025, trackGeo), m.modernWhite, 0, 1.24, 0.07);

  // Glowing green LED indicator ring + lens
  const ledMat = m.ledGreen.clone();
  const ledOrb = addMesh(root, trackGeo(new THREE.SphereGeometry(0.032, 16, 12)), ledMat, 0.09, 1.29, 0.15);
  addMesh(root, trackGeo(new THREE.TorusGeometry(0.038, 0.007, 8, 18)), m.darkChassis, 0.09, 1.29, 0.142);

  // Tilted mini monocrystalline solar panel on aluminum bracket
  const solarGroup = new THREE.Group();
  solarGroup.position.set(0, 1.62, 0.02);
  solarGroup.rotation.x = 0.45;
  root.add(solarGroup);
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-0.34, -0.24);
  frameShape.lineTo(0.34, -0.24);
  frameShape.lineTo(0.34, 0.24);
  frameShape.lineTo(-0.34, 0.24);
  frameShape.closePath();
  addMesh(solarGroup, addRoundedExtrude(frameShape, 0.028, 0.012, trackGeo), m.aluminum);
  addMesh(solarGroup, trackGeo(new THREE.PlaneGeometry(0.62, 0.42)), m.solarPanel, 0, 0, 0.028);

  // Dual antennas (tall omni LoRa antenna + GPS puck)
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.012, 0.018, 0.42, 12)), m.darkChassis, -0.16, 1.54, -0.05);
  addMesh(root, trackGeo(new THREE.SphereGeometry(0.02, 10, 8)), ledMat, -0.16, 1.76, -0.05);
  addMesh(root, trackGeo(new THREE.CylinderGeometry(0.01, 0.014, 0.28, 12)), m.aluminum, 0.18, 1.44, -0.04);

  return {
    root,
    shadowScale: [0.68, 0.68],
    animate: (_dt, elapsed) => {
      const pulse = 1.2 + (Math.sin(elapsed * 3.2) * 0.5 + 0.5) * 1.4;
      ledMat.emissiveIntensity = pulse;
      ledOrb.scale.setScalar(0.95 + Math.sin(elapsed * 3.2) * 0.08);
    },
  };
}

// -------------------------------------------------------------------------
// 12. TABLET ANALITIK PERTANIAN (Modern sleek tablet on aluminum studio stand)
// -------------------------------------------------------------------------
export function buildTablet(
  m: TaniMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): BuiltTaniProp {
  const root = new THREE.Group();
  root.name = 'TabletAnalitik';

  // Brushed aluminum angled desktop cradle stand grounded at y = 0.000
  const baseShape = new THREE.Shape();
  baseShape.moveTo(-0.34, -0.22);
  baseShape.lineTo(0.34, -0.22);
  baseShape.quadraticCurveTo(0.4, -0.22, 0.4, -0.16);
  baseShape.lineTo(0.4, 0.16);
  baseShape.quadraticCurveTo(0.4, 0.22, 0.34, 0.22);
  baseShape.lineTo(-0.34, 0.22);
  baseShape.quadraticCurveTo(-0.4, 0.22, -0.4, 0.16);
  baseShape.lineTo(-0.4, -0.16);
  baseShape.quadraticCurveTo(-0.4, -0.22, -0.34, -0.22);
  addMesh(root, addRoundedExtrude(baseShape, 0.032, 0.012, trackGeo), m.aluminum, 0, 0.028, 0, Math.PI / 2, 0, 0);

  // Curved back support neck
  const standCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, -0.12),
    new THREE.Vector3(0, 0.28, -0.16),
    new THREE.Vector3(0, 0.46, -0.06),
  ]);
  addMesh(root, trackGeo(new THREE.TubeGeometry(standCurve, 16, 0.04, 14, false)), m.aluminum);

  // Sleek thin-bezel ruggedized smart tablet angled toward camera
  const tab = new THREE.Group();
  tab.position.set(0, 0.56, 0.04);
  tab.rotation.x = -0.26;
  root.add(tab);

  const tabShape = new THREE.Shape();
  tabShape.moveTo(-0.56, -0.38);
  tabShape.lineTo(0.56, -0.38);
  tabShape.quadraticCurveTo(0.62, -0.38, 0.62, -0.32);
  tabShape.lineTo(0.62, 0.32);
  tabShape.quadraticCurveTo(0.62, 0.38, 0.56, 0.38);
  tabShape.lineTo(-0.56, 0.38);
  tabShape.quadraticCurveTo(-0.62, 0.38, -0.62, 0.32);
  tabShape.lineTo(-0.62, -0.32);
  tabShape.quadraticCurveTo(-0.62, -0.38, -0.56, -0.38);
  addMesh(tab, addRoundedExtrude(tabShape, 0.044, 0.018, trackGeo), m.darkChassis);

  // Emerald slim protective corner trim
  addMesh(tab, trackGeo(new THREE.TorusGeometry(0.032, 0.008, 8, 16)), m.harvesterEmerald, 0, 0.34, 0.035);

  // Crisp glowing analytics dashboard display
  addMesh(tab, trackGeo(new THREE.PlaneGeometry(1.12, 0.7)), m.tabletScreen, 0, 0, 0.042);

  // Subtle front selfie camera dot
  addMesh(tab, trackGeo(new THREE.SphereGeometry(0.011, 10, 8)), m.steelBlade, 0, 0.365, 0.041);

  return { root, shadowScale: [0.95, 0.62] };
}

export { makeShadowMesh };
