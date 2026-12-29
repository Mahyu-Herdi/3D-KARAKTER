import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Expression, Pose, SenjataId } from '../../types';

export interface SenjataRig {
  id: SenjataId;
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  targetX: number;
  targetZ: number;
  targetRotY: number;
  update: (
    dt: number,
    elapsed: number,
    pose: Pose,
    expr: Expression,
    talking: boolean,
  ) => void;
}

export interface SenjataGroupController {
  rigs: SenjataRig[];
  byId: Record<SenjataId, SenjataRig>;
  dispose: () => void;
}

export function buildSenjataGroup(
  scene: THREE.Scene,
  contactTex: THREE.Texture,
  maxAniso: number,
  initialShadowOpacity: number,
): SenjataGroupController {
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposablesTex.push(t);
    return t;
  };

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    radius = 0.016,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const r = Math.min(radius, w * 0.42, h * 0.42, d * 0.42);
    const geo = trackGeo(new RoundedBoxGeometry(w, h, d, 2, r));
    return addMesh(parent, geo, mat, x, y, z, rx, ry, rz);
  };

  const addCylX = (
    parent: THREE.Object3D,
    rTop: number,
    rBot: number,
    len: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    radialSegs = 16,
  ) => {
    const geo = trackGeo(new THREE.CylinderGeometry(rTop, rBot, len, radialSegs));
    return addMesh(parent, geo, mat, x, y, z, 0, 0, -Math.PI * 0.5);
  };

  const addExtrudeZ = (
    parent: THREE.Object3D,
    shape: THREE.Shape,
    depth: number,
    bevel: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
      }),
    );
    geo.translate(0, 0, -depth * 0.5);
    return addMesh(parent, geo, mat, x, y, z, rx, ry, rz);
  };

  const makeShadow = (sx: number, sz: number) => {
    const m = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: initialShadowOpacity,
        depthWrite: false,
      }),
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.0, 2.0)), m);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.y = 0.012;
    mesh.scale.set(sx, sz, 1);
    scene.add(mesh);
    return mesh;
  };

  const damp = THREE.MathUtils.damp;

  // Procedural Wood & Grip Stipple Textures
  const makeWoodTex = (base: string, dark: string) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = dark;
      for (let y = 0; y < 128; y += 6) {
        ctx.globalAlpha = 0.35 + ((y * 13) % 5) * 0.08;
        ctx.fillRect(0, y, 128, 1 + ((y * 7) % 2));
      }
      ctx.globalAlpha = 1;
    }
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };

  const makePolymerGripTex = (base: string, dot: string) => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = dot;
      for (let y = 2; y < 64; y += 4) {
        for (let x = (y % 8 === 2 ? 2 : 4); x < 64; x += 4) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 3);
    t.anisotropy = maxAniso;
    return t;
  };

  const matSteel = trackMat(new THREE.MeshStandardMaterial({ color: 0x262c35, roughness: 0.32, metalness: 0.84 }));
  const matSteelDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.42, metalness: 0.78 }));
  const matSteelLight = trackMat(new THREE.MeshStandardMaterial({ color: 0xa4b0be, roughness: 0.2, metalness: 0.92 }));
  const matChrome = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d8e0, roughness: 0.14, metalness: 0.95 }));
  const matPolymer = trackMat(
    new THREE.MeshStandardMaterial({
      map: makePolymerGripTex('#1e2228', '#111418'),
      roughness: 0.78,
      metalness: 0.08,
    }),
  );
  const matOlive = trackMat(new THREE.MeshStandardMaterial({ color: 0x455034, roughness: 0.68, metalness: 0.12 }));
  const matWoodAk = trackMat(new THREE.MeshStandardMaterial({ map: makeWoodTex('#8c471e', '#59290d'), roughness: 0.56 }));
  const matWoodM14 = trackMat(new THREE.MeshStandardMaterial({ map: makeWoodTex('#633920', '#3d2110'), roughness: 0.54 }));
  const matGold = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.25, metalness: 0.84 }));
  const matCrimson = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 }));
  const matStand = trackMat(new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.72, metalness: 0.25 }));
  const matStandTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0x525b68, roughness: 0.45, metalness: 0.5 }));
  const matFlash = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.92 }));
  const matLaser = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.85 }));
  const matFiberGreen = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.1, roughness: 0.2 }),
  );
  const matPlasmaCore = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x52f2ff,
      emissive: 0x0ec6f5,
      emissiveIntensity: 1.8,
      roughness: 0.12,
    }),
  );
  const matPlasmaGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7ef7ff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.08,
    }),
  );
  const matScopeGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.75,
    }),
  );

  // Subtle low showroom stand grounded flush at y = 0.000
  const buildStand = (parent: THREE.Group, width: number, depth = 0.72) => {
    addBox(parent, width, 0.12, depth, matStand, 0, 0.06, 0, 0.025);
    addBox(parent, width - 0.1, 0.05, depth - 0.1, matStandTrim, 0, 0.135, 0, 0.015);
  };

  const attachWeaponMotion = (
    pivot: THREE.Group,
    baseY: number,
    flashMesh: THREE.Object3D | null,
    plasmaRing?: THREE.Object3D | null,
    spinOnIdle = false,
  ) => {
    return (dt: number, elapsed: number, pose: Pose) => {
      const hover = baseY + Math.sin(elapsed * 2.2) * 0.06;
      pivot.position.y = damp(pivot.position.y, hover, 6, dt);
      if (pose === 'walk') {
        pivot.rotation.y += dt * 1.4;
        pivot.rotation.z = damp(pivot.rotation.z, 0.12, 6, dt);
      } else if (pose === 'wave') {
        pivot.rotation.y = damp(pivot.rotation.y, 0, 6, dt);
        const recoil = Math.sin(elapsed * 24) > 0.72 ? -0.09 : 0;
        pivot.position.x = damp(pivot.position.x, recoil, 18, dt);
        pivot.rotation.z = damp(pivot.rotation.z, Math.sin(elapsed * 24) > 0.72 ? 0.08 : 0, 18, dt);
      } else {
        pivot.position.x = damp(pivot.position.x, 0, 8, dt);
        pivot.rotation.z = damp(pivot.rotation.z, 0.04 * Math.sin(elapsed * 1.4), 6, dt);
        pivot.rotation.y = spinOnIdle
          ? pivot.rotation.y + dt * 0.35
          : damp(pivot.rotation.y, Math.sin(elapsed * 0.8) * 0.18, 5, dt);
      }
      if (flashMesh) {
        const firing = pose === 'wave' && Math.sin(elapsed * 26) > 0.35;
        flashMesh.visible = firing;
        if (firing) {
          const fs = 0.85 + Math.abs(Math.sin(elapsed * 40)) * 0.55;
          flashMesh.scale.set(fs, fs, fs);
        }
      }
      if (plasmaRing) {
        plasmaRing.rotation.x += dt * (pose === 'wave' ? 9.0 : 2.2);
      }
    };
  };

  // =========================================================================
  // 1. PISTOL (Realistic tactical semi-auto 9mm sidearm)
  // =========================================================================
  function buildPistol(): SenjataRig {
    const root = new THREE.Group();
    root.name = 'Senjata_Pistol';
    scene.add(root);
    const contactShadow = makeShadow(1.0, 0.65);
    buildStand(root, 1.45, 0.66);

    const pivot = new THREE.Group();
    pivot.position.set(0, 1.15, 0);
    root.add(pivot);

    // Contoured polymer lower frame + ergonomic beaver-tail & textured grip
    const frameShape = new THREE.Shape();
    frameShape.moveTo(-0.66, 0.12);
    frameShape.lineTo(0.76, 0.12);
    frameShape.lineTo(0.74, -0.02);
    frameShape.lineTo(0.24, -0.02);
    frameShape.lineTo(0.18, -0.22);
    frameShape.lineTo(-0.14, -0.22);
    frameShape.lineTo(-0.24, -0.06);
    frameShape.lineTo(-0.40, -0.74);
    frameShape.lineTo(-0.74, -0.70);
    frameShape.lineTo(-0.56, -0.02);
    frameShape.lineTo(-0.68, 0.06);
    frameShape.closePath();
    addExtrudeZ(pivot, frameShape, 0.18, 0.016, matPolymer, 0, 0, 0);

    // Hollowed trigger guard & curved metal trigger
    addBox(pivot, 0.30, 0.04, 0.08, matPolymer, -0.06, -0.22, 0, 0.01);
    addBox(pivot, 0.045, 0.20, 0.08, matPolymer, 0.10, -0.12, 0, 0.01);
    addBox(pivot, 0.045, 0.14, 0.05, matSteelLight, -0.14, -0.10, 0, 0.008, 0, 0, 0.28);

    // Magazine baseplate + stipple wrap
    addBox(pivot, 0.36, 0.075, 0.20, matSteelDark, -0.58, -0.74, 0, 0.014, 0, 0, -0.18);
    addBox(pivot, 0.24, 0.44, 0.215, matPolymer, -0.52, -0.38, 0, 0.02, 0, 0, -0.21);

    // Beveled forged steel slide + ejection port + serrations
    const slideShape = new THREE.Shape();
    slideShape.moveTo(-0.66, 0.13);
    slideShape.lineTo(0.80, 0.13);
    slideShape.lineTo(0.80, 0.32);
    slideShape.lineTo(0.72, 0.36);
    slideShape.lineTo(-0.58, 0.36);
    slideShape.lineTo(-0.66, 0.30);
    slideShape.closePath();
    addExtrudeZ(pivot, slideShape, 0.19, 0.018, matSteel, 0, 0, 0);

    // Recessed ejection port & extractor accent
    addBox(pivot, 0.30, 0.09, 0.15, matChrome, 0.14, 0.31, -0.03, 0.008);
    for (let i = 0; i < 6; i++) {
      addBox(pivot, 0.025, 0.15, 0.23, matSteelDark, -0.54 + i * 0.046, 0.24, 0, 0.004);
    }
    // 3-dot tactical fiber-optic iron sights
    addBox(pivot, 0.08, 0.06, 0.12, matSteelDark, -0.54, 0.39, 0, 0.008);
    addBox(pivot, 0.03, 0.035, 0.03, matFiberGreen, -0.55, 0.40, 0.035, 0.004);
    addBox(pivot, 0.03, 0.035, 0.03, matFiberGreen, -0.55, 0.40, -0.035, 0.004);
    addBox(pivot, 0.07, 0.065, 0.04, matSteelDark, 0.68, 0.39, 0, 0.008);
    addBox(pivot, 0.035, 0.035, 0.035, matFiberGreen, 0.68, 0.41, 0, 0.004);

    // Cylindrical rifled barrel + crowned muzzle tip
    addCylX(pivot, 0.058, 0.058, 0.24, matChrome, 0.80, 0.24, 0, 16);
    addCylX(pivot, 0.042, 0.042, 0.06, matSteelDark, 0.91, 0.24, 0, 14);
    // Recoil spring guide rod beneath barrel
    addCylX(pivot, 0.036, 0.036, 0.18, matSteelLight, 0.76, 0.10, 0, 12);

    // Under-barrel tactical weapon light / red laser module
    addBox(pivot, 0.38, 0.12, 0.16, matSteelDark, 0.42, -0.07, 0, 0.02);
    addCylX(pivot, 0.055, 0.055, 0.12, matSteel, 0.60, -0.07, 0, 12);
    addCylX(pivot, 0.038, 0.038, 0.02, matLaser, 0.66, -0.07, 0, 12);

    // Muzzle flash (hidden except while firing)
    const flash = new THREE.Group();
    flash.position.set(1.12, 0.24, 0);
    flash.visible = false;
    pivot.add(flash);
    const f1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.46, 8)), matFlash);
    f1.rotation.z = -Math.PI * 0.5;
    flash.add(f1);

    const motion = attachWeaponMotion(pivot, 1.15, flash);
    return {
      id: 'pistol',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update: (dt, elapsed, pose) => motion(dt, elapsed, pose),
    };
  }

  // =========================================================================
  // 2. AK-47 (Stamped receiver, contoured hardwood stock & ribbed curved mag)
  // =========================================================================
  function buildAk47(): SenjataRig {
    const root = new THREE.Group();
    root.name = 'Senjata_AK47';
    scene.add(root);
    const contactShadow = makeShadow(1.65, 0.68);
    buildStand(root, 2.7, 0.72);

    const pivot = new THREE.Group();
    pivot.position.set(0, 1.25, 0);
    root.add(pivot);

    // Contoured hardwood AKM buttstock + steel buttplate
    const stockShape = new THREE.Shape();
    stockShape.moveTo(-0.78, 0.16);
    stockShape.lineTo(-1.72, -0.02);
    stockShape.lineTo(-1.76, -0.36);
    stockShape.lineTo(-0.82, -0.04);
    stockShape.closePath();
    addExtrudeZ(pivot, stockShape, 0.13, 0.022, matWoodAk, 0, 0, 0);
    addBox(pivot, 0.06, 0.36, 0.17, matSteelDark, -1.75, -0.19, 0, 0.012, 0, 0, -0.1);

    // Stamped steel receiver + beveled ribbed dust cover + bolt handle
    addBox(pivot, 1.06, 0.24, 0.20, matSteel, -0.26, 0.06, 0, 0.018);
    addBox(pivot, 0.98, 0.14, 0.17, matSteelDark, -0.30, 0.22, 0, 0.025);
    for (let r = 0; r < 4; r++) {
      addBox(pivot, 0.03, 0.03, 0.18, matSteelLight, -0.62 + r * 0.14, 0.29, 0, 0.005);
    }
    // Side fire selector & charging handle knob
    addBox(pivot, 0.34, 0.045, 0.03, matSteelLight, -0.34, 0.12, -0.11, 0.006, 0, 0, -0.08);
    addCylX(pivot, 0.026, 0.026, 0.09, matSteelLight, -0.12, 0.15, -0.14, 10);

    // Angled wooden/bakelite pistol grip + trigger guard
    addBox(pivot, 0.20, 0.48, 0.15, matWoodAk, -0.66, -0.26, 0, 0.028, 0, 0, -0.26);
    addBox(pivot, 0.22, 0.03, 0.07, matSteelDark, -0.44, -0.14, 0, 0.006);
    addBox(pivot, 0.04, 0.12, 0.05, matSteelLight, -0.48, -0.08, 0, 0.005, 0, 0, 0.26);

    // Authentic curved banana magazine (ExtrudeGeometry arc + side reinforcing ribs)
    const magShape = new THREE.Shape();
    magShape.moveTo(-0.04, -0.04);
    magShape.lineTo(0.22, -0.04);
    magShape.quadraticCurveTo(0.28, -0.48, 0.48, -0.86);
    magShape.lineTo(0.24, -0.94);
    magShape.quadraticCurveTo(0.06, -0.50, -0.04, -0.04);
    magShape.closePath();
    addExtrudeZ(pivot, magShape, 0.14, 0.012, matSteelDark, 0.06, 0, 0);
    addBox(pivot, 0.25, 0.04, 0.165, matSteelLight, 0.40, -0.89, 0, 0.008, 0, 0, 0.42);

    // Sculpted upper & lower wooden handguards + steel retainer ferrule
    addCylX(pivot, 0.09, 0.10, 0.72, matWoodAk, 0.64, 0.08, 0, 14);
    addCylX(pivot, 0.065, 0.065, 0.62, matWoodAk, 0.62, 0.23, 0, 12);
    addBox(pivot, 0.07, 0.22, 0.17, matSteelDark, 1.00, 0.14, 0, 0.01);

    // Cylindrical barrel, gas block, gas piston tube, cleaning rod & slant brake
    addCylX(pivot, 0.048, 0.052, 1.02, matSteel, 1.46, 0.12, 0, 16);
    addCylX(pivot, 0.042, 0.042, 0.36, matSteelDark, 1.12, 0.23, 0, 12);
    // Angled 45-degree gas block
    addBox(pivot, 0.11, 0.18, 0.08, matSteelDark, 1.28, 0.17, 0, 0.01, 0, 0, -0.45);
    // Under-barrel steel cleaning rod
    addCylX(pivot, 0.015, 0.015, 0.92, matSteelLight, 1.38, 0.03, 0, 8);
    // Hooded front sight tower
    addBox(pivot, 0.09, 0.24, 0.07, matSteelDark, 1.72, 0.23, 0, 0.008);
    addBox(pivot, 0.07, 0.07, 0.08, matSteel, 1.72, 0.34, 0, 0.006);
    // Iconic 45-degree slant muzzle brake
    addCylX(pivot, 0.058, 0.054, 0.16, matSteelLight, 1.98, 0.12, 0, 14);

    const flash = new THREE.Group();
    flash.position.set(2.26, 0.12, 0);
    flash.visible = false;
    pivot.add(flash);
    const f1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.68, 8)), matFlash);
    f1.rotation.z = -Math.PI * 0.5;
    flash.add(f1);

    const motion = attachWeaponMotion(pivot, 1.25, flash);
    return {
      id: 'ak47',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update: (dt, elapsed, pose) => motion(dt, elapsed, pose),
    };
  }

  // =========================================================================
  // 3. SNIPER (Precision L96/AWM bolt-action chassis, scope & folding bipod)
  // =========================================================================
  function buildSniper(): SenjataRig {
    const root = new THREE.Group();
    root.name = 'Senjata_Sniper';
    scene.add(root);
    const contactShadow = makeShadow(2.2, 0.72);
    buildStand(root, 3.6, 0.76);

    const pivot = new THREE.Group();
    pivot.position.set(0, 1.28, 0);
    root.add(pivot);

    // Ergonomic olive-drab thumbhole polymer chassis + adjustable cheek rest + rubber buttpad
    const chassisShape = new THREE.Shape();
    chassisShape.moveTo(-2.02, 0.14);
    chassisShape.lineTo(0.86, 0.12);
    chassisShape.lineTo(0.88, -0.06);
    chassisShape.lineTo(-0.56, -0.08);
    chassisShape.lineTo(-0.74, -0.46);
    chassisShape.lineTo(-0.98, -0.44);
    chassisShape.lineTo(-0.92, -0.10);
    chassisShape.lineTo(-1.38, -0.26);
    chassisShape.lineTo(-2.02, -0.26);
    chassisShape.closePath();
    addExtrudeZ(pivot, chassisShape, 0.18, 0.02, matOlive, 0, 0, 0);

    addBox(pivot, 0.42, 0.13, 0.18, matPolymer, -1.52, 0.22, 0, 0.025); // adjustable cheek rest
    addBox(pivot, 0.08, 0.42, 0.21, matPolymer, -2.06, -0.06, 0, 0.02); // rubber buttpad
    addBox(pivot, 0.18, 0.44, 0.15, matPolymer, -0.84, -0.26, 0, 0.02, 0, 0, -0.2);

    // Fluted cylindrical steel action receiver + bolt + spherical bolt knob
    addCylX(pivot, 0.11, 0.11, 0.94, matSteel, -0.22, 0.15, 0, 18);
    addBox(pivot, 0.24, 0.10, 0.13, matChrome, -0.28, 0.18, -0.06, 0.01); // exposed bolt
    addCylX(pivot, 0.018, 0.018, 0.16, matSteelLight, -0.52, 0.12, 0.12, 8);
    addMesh(pivot, trackGeo(new THREE.SphereGeometry(0.052, 12, 10)), matPolymer, -0.52, 0.06, 0.20);

    // Detachable 10-round steel box magazine
    addBox(pivot, 0.36, 0.30, 0.14, matSteelDark, -0.14, -0.20, 0, 0.014);

    // Heavy free-floating precision cylindrical barrel + 3-chamber slotted muzzle brake
    addCylX(pivot, 0.052, 0.068, 2.02, matSteel, 1.34, 0.15, 0, 18);
    addBox(pivot, 0.34, 0.16, 0.15, matSteelDark, 2.46, 0.15, 0, 0.018);
    for (let b = 0; b < 3; b++) {
      addBox(pivot, 0.05, 0.17, 0.17, matSteelLight, 2.34 + b * 0.10, 0.15, 0, 0.005);
    }

    // Picatinny rail + dual scope rings + multi-stage telescopic sniper scope with coated optics
    addBox(pivot, 0.86, 0.06, 0.12, matSteelDark, -0.22, 0.27, 0, 0.008);
    addCylX(pivot, 0.115, 0.115, 0.09, matSteelDark, -0.44, 0.45, 0, 14);
    addCylX(pivot, 0.115, 0.115, 0.09, matSteelDark, 0.04, 0.45, 0, 14);
    addBox(pivot, 0.07, 0.14, 0.10, matSteelDark, -0.44, 0.34, 0, 0.008);
    addBox(pivot, 0.07, 0.14, 0.10, matSteelDark, 0.04, 0.34, 0, 0.008);

    // Main scope tube + ocular bell + objective bell + turrets + glass lenses
    addCylX(pivot, 0.078, 0.078, 0.96, matSteelDark, -0.18, 0.45, 0, 18);
    addCylX(pivot, 0.115, 0.082, 0.26, matSteel, -0.74, 0.45, 0, 18); // ocular bell
    addCylX(pivot, 0.082, 0.145, 0.34, matSteel, 0.44, 0.45, 0, 18); // objective bell + sunshade
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.128, 0.128, 0.03, 18)), matScopeGlass, 0.60, 0.45, 0, 0, 0, Math.PI * 0.5);
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.025, 16)), matScopeGlass, -0.86, 0.45, 0, 0, 0, Math.PI * 0.5);
    // Elevation & windage adjustment turrets
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.09, 12)), matSteelLight, -0.20, 0.55, 0);
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12)), matSteelLight, -0.20, 0.45, 0.10, Math.PI * 0.5, 0, 0);

    // Folding Harris-style steel bipod under forend
    addBox(pivot, 0.16, 0.10, 0.16, matSteelDark, 0.84, -0.09, 0, 0.015);
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.028, 0.024, 0.52, 10)), matSteelLight, 0.88, -0.32, 0.16, 0.26, 0, -0.15);
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.028, 0.024, 0.52, 10)), matSteelLight, 0.88, -0.32, -0.16, -0.26, 0, -0.15);
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.04, 0.042, 0.06, 10)), matPolymer, 0.94, -0.55, 0.23, 0.26, 0, -0.15);
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.04, 0.042, 0.06, 10)), matPolymer, 0.94, -0.55, -0.23, -0.26, 0, -0.15);

    const flash = new THREE.Group();
    flash.position.set(2.92, 0.15, 0);
    flash.visible = false;
    pivot.add(flash);
    const f1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.92, 8)), matFlash);
    f1.rotation.z = -Math.PI * 0.5;
    flash.add(f1);

    const motion = attachWeaponMotion(pivot, 1.28, flash);
    return {
      id: 'sniper',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update: (dt, elapsed, pose) => motion(dt, elapsed, pose),
    };
  }

  // =========================================================================
  // 4. M14 (Classic full-walnut battle rifle with slotted flash hider)
  // =========================================================================
  function buildM14(): SenjataRig {
    const root = new THREE.Group();
    root.name = 'Senjata_M14';
    scene.add(root);
    const contactShadow = makeShadow(1.85, 0.68);
    buildStand(root, 3.0, 0.72);

    const pivot = new THREE.Group();
    pivot.position.set(0, 1.22, 0);
    root.add(pivot);

    // Sculpted single-piece walnut stock with curved pistol-grip wrist
    const walnutShape = new THREE.Shape();
    walnutShape.moveTo(-1.80, 0.04);
    walnutShape.lineTo(-0.82, 0.10);
    walnutShape.lineTo(0.92, 0.12);
    walnutShape.lineTo(0.92, -0.06);
    walnutShape.lineTo(-0.46, -0.08);
    walnutShape.quadraticCurveTo(-0.62, -0.16, -0.72, -0.34);
    walnutShape.lineTo(-0.92, -0.28);
    walnutShape.quadraticCurveTo(-1.00, -0.16, -1.78, -0.34);
    walnutShape.closePath();
    addExtrudeZ(pivot, walnutShape, 0.16, 0.022, matWoodM14, 0, 0, 0);
    addBox(pivot, 0.07, 0.39, 0.19, matSteelDark, -1.80, -0.15, 0, 0.012);

    // Ribbed fiberglass upper handguard & open-top steel receiver
    addBox(pivot, 0.82, 0.16, 0.18, matSteel, -0.26, 0.15, 0, 0.018);
    addCylX(pivot, 0.085, 0.09, 0.82, matPolymer, 0.56, 0.16, 0, 12);
    addBox(pivot, 0.28, 0.07, 0.07, matChrome, -0.14, 0.22, -0.06, 0.008); // operating rod & bolt
    addBox(pivot, 0.09, 0.10, 0.12, matSteelDark, -0.60, 0.25, 0, 0.01); // rear peep sight

    // Straight 20-round steel box magazine + trigger bow
    addBox(pivot, 0.32, 0.44, 0.15, matSteelDark, 0.06, -0.26, 0, 0.015);
    addBox(pivot, 0.24, 0.03, 0.07, matSteelDark, -0.46, -0.16, 0, 0.006);

    // Cylindrical barrel, gas cylinder underneath, front sight wings & slotted flash suppressor
    addCylX(pivot, 0.044, 0.048, 1.24, matSteel, 1.48, 0.14, 0, 16);
    addCylX(pivot, 0.036, 0.036, 0.42, matSteelDark, 1.26, 0.06, 0, 12);
    addBox(pivot, 0.07, 0.18, 0.08, matSteelDark, 1.88, 0.23, 0, 0.006);
    addCylX(pivot, 0.058, 0.048, 0.24, matSteelLight, 2.12, 0.14, 0, 14);

    const flash = new THREE.Group();
    flash.position.set(2.42, 0.14, 0);
    flash.visible = false;
    pivot.add(flash);
    const f1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.72, 8)), matFlash);
    f1.rotation.z = -Math.PI * 0.5;
    flash.add(f1);

    const motion = attachWeaponMotion(pivot, 1.22, flash);
    return {
      id: 'm14',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update: (dt, elapsed, pose) => motion(dt, elapsed, pose),
    };
  }

  // =========================================================================
  // 5. PISAU ARMY (Beveled clip-point tactical combat knife)
  // =========================================================================
  function buildPisau(): SenjataRig {
    const root = new THREE.Group();
    root.name = 'Senjata_Pisau';
    scene.add(root);
    const contactShadow = makeShadow(1.05, 0.65);
    buildStand(root, 1.5, 0.66);

    const pivot = new THREE.Group();
    pivot.position.set(0, 1.15, 0);
    pivot.rotation.z = 0.24;
    root.add(pivot);

    // Clip-point beveled steel blade
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.16, -0.13);
    bladeShape.lineTo(0.84, -0.13);
    bladeShape.quadraticCurveTo(1.12, -0.09, 1.24, 0.03);
    bladeShape.lineTo(0.90, 0.13);
    bladeShape.lineTo(-0.16, 0.13);
    bladeShape.closePath();
    addExtrudeZ(pivot, bladeShape, 0.028, 0.012, matSteelLight, 0, 0, 0);
    // Fuller blood groove & dark spine coating
    addBox(pivot, 0.96, 0.11, 0.042, matSteel, 0.36, 0.06, 0, 0.008);
    // Serrated dorsal spine teeth
    for (let s = 0; s < 6; s++) {
      addBox(pivot, 0.05, 0.055, 0.04, matSteelLight, -0.04 + s * 0.10, 0.145, 0, 0.004, 0, 0, 0.45);
    }
    // Contoured steel crossguard
    addBox(pivot, 0.09, 0.44, 0.16, matSteelDark, -0.20, 0, 0, 0.02);
    // Stacked cylindrical rubberized combat handle + steel pommel
    addCylX(pivot, 0.115, 0.105, 0.68, matOlive, -0.58, 0, 0, 16);
    for (let g = 0; g < 6; g++) {
      addCylX(pivot, 0.125, 0.125, 0.04, matPolymer, -0.32 - g * 0.10, 0, 0, 16);
    }
    addCylX(pivot, 0.135, 0.12, 0.10, matSteelLight, -0.95, 0, 0, 16);

    const motion = attachWeaponMotion(pivot, 1.15, null, null, true);
    return {
      id: 'pisau',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update: (dt, elapsed, pose) => motion(dt, elapsed, pose),
    };
  }

  // =========================================================================
  // 6. PEDANG TOMBAK (Guandao polearm with beveled curved blade & brass collar)
  // =========================================================================
  function buildTombak(): SenjataRig {
    const root = new THREE.Group();
    root.name = 'Senjata_Tombak';
    scene.add(root);
    const contactShadow = makeShadow(1.15, 0.8);
    buildStand(root, 1.55, 0.78);

    const pivot = new THREE.Group();
    pivot.position.set(0, 2.08, 0);
    pivot.rotation.z = -0.18;
    root.add(pivot);

    // Tapered hardwood pole + brass collar ferrules + steel butt spike
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.062, 0.068, 3.05, 14)), matWoodM14, 0, -0.35, 0);
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.082, 0.075, 0.16, 14)), matGold, 0, -1.86, 0);
    addMesh(pivot, trackGeo(new THREE.ConeGeometry(0.065, 0.22, 12)), matSteelLight, 0, -2.04, 0, Math.PI, 0, 0);
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 14)), matSteelLight, 0, -0.96, 0);

    // Sculpted gold collar guard + crimson silk tassel
    addMesh(pivot, trackGeo(new THREE.CylinderGeometry(0.14, 0.10, 0.28, 14)), matGold, 0, 1.14, 0);
    addMesh(pivot, trackGeo(new THREE.ConeGeometry(0.07, 0.56, 10)), matCrimson, 0.14, 0.78, 0, 0, 0, 0.18);
    addMesh(pivot, trackGeo(new THREE.ConeGeometry(0.065, 0.46, 10)), matCrimson, -0.13, 0.82, 0, 0, 0, -0.16);

    // Beveled curved Guandao steel blade
    const guandaoShape = new THREE.Shape();
    guandaoShape.moveTo(-0.07, 1.24);
    guandaoShape.lineTo(0.12, 1.24);
    guandaoShape.quadraticCurveTo(0.26, 1.72, 0.20, 2.28);
    guandaoShape.lineTo(0.04, 2.66);
    guandaoShape.lineTo(-0.10, 2.18);
    guandaoShape.lineTo(-0.07, 1.24);
    guandaoShape.closePath();
    addExtrudeZ(pivot, guandaoShape, 0.04, 0.014, matSteelLight, 0, 0, 0);
    addBox(pivot, 0.10, 0.92, 0.058, matSteel, -0.02, 1.74, 0, 0.01);

    const motion = attachWeaponMotion(pivot, 2.08, null, null, true);
    return {
      id: 'tombak',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update: (dt, elapsed, pose) => motion(dt, elapsed, pose),
    };
  }

  // =========================================================================
  // 7. SENJATA PLASMA (Industrial sci-fi energy carbine)
  // =========================================================================
  function buildPlasma(): SenjataRig {
    const root = new THREE.Group();
    root.name = 'Senjata_Plasma';
    scene.add(root);
    const contactShadow = makeShadow(1.75, 0.74);
    buildStand(root, 2.85, 0.76);

    const pivot = new THREE.Group();
    pivot.position.set(0, 1.26, 0);
    root.add(pivot);

    // Beveled titanium chassis + stock
    addBox(pivot, 0.88, 0.34, 0.24, matSteelDark, -1.14, 0.02, 0, 0.04);
    addBox(pivot, 0.12, 0.42, 0.26, matPolymer, -1.60, 0.02, 0, 0.025);
    addBox(pivot, 1.22, 0.38, 0.28, matSteel, -0.18, 0.08, 0, 0.045);
    addBox(pivot, 0.48, 0.09, 0.30, matPlasmaCore, -0.18, 0.14, 0, 0.015);
    addBox(pivot, 0.22, 0.48, 0.18, matPolymer, -0.62, -0.30, 0, 0.025, 0, 0, -0.22);
    addBox(pivot, 0.30, 0.44, 0.18, matPlasmaCore, 0.08, -0.32, 0, 0.02, 0, 0, 0.14);
    addBox(pivot, 0.34, 0.08, 0.21, matSteelDark, 0.14, -0.53, 0, 0.015, 0, 0, 0.14);

    // Containment core + glass sleeve + twin guide rails + spinning coils
    addBox(pivot, 1.24, 0.085, 0.16, matSteelDark, 1.04, 0.24, 0, 0.015);
    addBox(pivot, 1.24, 0.085, 0.16, matSteelDark, 1.04, -0.06, 0, 0.015);
    addCylX(pivot, 0.075, 0.075, 1.24, matPlasmaCore, 1.04, 0.09, 0, 14);
    addCylX(pivot, 0.135, 0.135, 1.18, matPlasmaGlass, 1.04, 0.09, 0, 14);

    const ringGroup = new THREE.Group();
    ringGroup.position.set(1.10, 0.09, 0);
    pivot.add(ringGroup);
    for (let i = -1; i <= 1; i++) {
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.028, 8, 18)), matPlasmaCore);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.x = i * 0.36;
      ringGroup.add(ring);
    }

    // Holographic sight
    addBox(pivot, 0.40, 0.12, 0.19, matSteelDark, -0.10, 0.34, 0, 0.015);
    addBox(pivot, 0.04, 0.17, 0.18, matPlasmaGlass, -0.10, 0.48, 0, 0.008);
    addBox(pivot, 0.04, 0.04, 0.04, matPlasmaCore, -0.10, 0.48, 0, 0.008);

    const flash = new THREE.Group();
    flash.position.set(1.98, 0.09, 0);
    flash.visible = false;
    pivot.add(flash);
    const f1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), matPlasmaCore);
    f1.scale.set(1.8, 0.85, 0.85);
    flash.add(f1);

    const motion = attachWeaponMotion(pivot, 1.26, flash, ringGroup);
    return {
      id: 'plasma',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update: (dt, elapsed, pose) => motion(dt, elapsed, pose),
    };
  }

  const pistol = buildPistol();
  const ak47 = buildAk47();
  const sniper = buildSniper();
  const m14 = buildM14();
  const pisau = buildPisau();
  const tombak = buildTombak();
  const plasma = buildPlasma();

  const rigs: SenjataRig[] = [pistol, ak47, sniper, m14, pisau, tombak, plasma];
  const byId: Record<SenjataId, SenjataRig> = {
    pistol,
    ak47,
    sniper,
    m14,
    pisau,
    tombak,
    plasma,
  };

  return {
    rigs,
    byId,
    dispose() {
      rigs.forEach((r) => {
        scene.remove(r.root);
        scene.remove(r.contactShadow);
      });
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      disposablesTex.forEach((t) => t.dispose());
    },
  };
}
