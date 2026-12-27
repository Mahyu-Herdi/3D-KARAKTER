import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Expression, Pose, SenjataId } from './types';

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

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    radius = 0.018,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const r = Math.min(radius, w * 0.42, h * 0.42, d * 0.42);
    const geo = trackGeo(new RoundedBoxGeometry(w, h, d, 2, r));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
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

  // Shared materials
  const makeWoodTex = (base: string, dark: string) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = dark;
      for (let y = 0; y < 128; y += 8) {
        ctx.fillRect(0, y, 128, 2 + ((y * 7) % 3));
      }
    }
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };

  const matSteel = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.34, metalness: 0.72 }));
  const matSteelLight = trackMat(new THREE.MeshStandardMaterial({ color: 0x8e99a6, roughness: 0.24, metalness: 0.85 }));
  const matGunmetal = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.44, metalness: 0.58 }));
  const matOlive = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5539, roughness: 0.68, metalness: 0.14 }));
  const matWoodAk = trackMat(new THREE.MeshStandardMaterial({ map: makeWoodTex('#995224', '#6b3413'), roughness: 0.62 }));
  const matWoodM14 = trackMat(new THREE.MeshStandardMaterial({ map: makeWoodTex('#6e4126', '#4a2915'), roughness: 0.6 }));
  const matGold = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.28, metalness: 0.76 }));
  const matCrimson = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62 }));
  const matStand = trackMat(new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.72, metalness: 0.25 }));
  const matStandTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0x525b68, roughness: 0.45, metalness: 0.5 }));
  const matFlash = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.92 }));
  const matLaser = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.75 }));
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
      emissiveIntensity: 0.45,
      roughness: 0.1,
      metalness: 0.6,
    }),
  );

  // Subtle low showroom stand grounded flush at y = 0.000
  const buildStand = (parent: THREE.Group, width: number, depth = 0.72) => {
    addBox(parent, width, 0.12, depth, matStand, 0, 0.06, 0, 0.025);
    addBox(parent, width - 0.1, 0.05, depth - 0.1, matStandTrim, 0, 0.135, 0, 0.015);
  };

  // Helper to attach simple showroom hover/fire motion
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
        pivot.rotation.y = spinOnIdle ? pivot.rotation.y + dt * 0.35 : damp(pivot.rotation.y, Math.sin(elapsed * 0.8) * 0.18, 5, dt);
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
  // 1. PISTOL (Tactical semi-auto sidearm + red laser sight)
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

    // Slide (top matte steel)
    addBox(pivot, 1.38, 0.28, 0.24, matSteel, 0.08, 0.22, 0, 0.03);
    addBox(pivot, 0.12, 0.10, 0.26, matSteelLight, -0.42, 0.22, 0, 0.015); // slide serrations accent
    addBox(pivot, 0.10, 0.08, 0.08, matPlasmaCore, -0.50, 0.38, 0, 0.01); // rear glowing iron sight
    addBox(pivot, 0.07, 0.08, 0.07, matPlasmaCore, 0.66, 0.38, 0, 0.01); // front sight
    // Frame / lower receiver
    addBox(pivot, 1.24, 0.14, 0.22, matGunmetal, 0.02, 0.04, 0, 0.02);
    // Barrel tip
    addBox(pivot, 0.24, 0.13, 0.13, matSteelLight, 0.80, 0.20, 0, 0.025);
    // Under-barrel laser module
    addBox(pivot, 0.42, 0.11, 0.18, matOlive, 0.36, -0.07, 0, 0.02);
    addBox(pivot, 0.06, 0.06, 0.06, matLaser, 0.58, -0.07, 0, 0.01);
    // Angled textured grip + magazine baseplate
    addBox(pivot, 0.36, 0.78, 0.23, matGunmetal, -0.46, -0.34, 0, 0.04, 0, 0, -0.22);
    addBox(pivot, 0.30, 0.56, 0.25, matOlive, -0.46, -0.34, 0, 0.02, 0, 0, -0.22);
    addBox(pivot, 0.38, 0.10, 0.24, matSteel, -0.56, -0.74, 0, 0.02, 0, 0, -0.22);
    // Trigger guard & trigger
    addBox(pivot, 0.36, 0.06, 0.10, matGunmetal, -0.10, -0.18, 0, 0.01);
    addBox(pivot, 0.06, 0.18, 0.09, matGunmetal, 0.06, -0.10, 0, 0.01);
    addBox(pivot, 0.05, 0.14, 0.07, matSteelLight, -0.16, -0.08, 0, 0.01, 0, 0, 0.25);

    // Muzzle flash
    const flash = new THREE.Group();
    flash.position.set(1.06, 0.20, 0);
    flash.visible = false;
    pivot.add(flash);
    const f1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.48, 8)), matFlash);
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
  // 2. AK-47 (Popor kayu, handguard kayu, magazen lengkung ikonik!)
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

    // Wooden buttstock
    addBox(pivot, 0.92, 0.34, 0.20, matWoodAk, -1.24, -0.04, 0, 0.035, 0, 0, 0.14);
    addBox(pivot, 0.08, 0.38, 0.22, matSteel, -1.70, -0.10, 0, 0.015, 0, 0, 0.14);
    // Stamped steel receiver + dust cover
    addBox(pivot, 1.12, 0.34, 0.24, matSteel, -0.26, 0.08, 0, 0.03);
    addBox(pivot, 1.04, 0.14, 0.20, matGunmetal, -0.28, 0.26, 0, 0.03);
    // Wooden pistol grip
    addBox(pivot, 0.26, 0.54, 0.20, matWoodAk, -0.66, -0.28, 0, 0.035, 0, 0, -0.24);
    // Iconic curved banana magazine!
    addBox(pivot, 0.28, 0.52, 0.20, matGunmetal, 0.12, -0.30, 0, 0.025, 0, 0, 0.18);
    addBox(pivot, 0.28, 0.42, 0.20, matSteel, 0.28, -0.66, 0, 0.025, 0, 0, 0.44);
    // Wooden upper & lower handguard
    addBox(pivot, 0.78, 0.22, 0.22, matWoodAk, 0.68, 0.08, 0, 0.03);
    addBox(pivot, 0.64, 0.14, 0.16, matWoodAk, 0.64, 0.26, 0, 0.025);
    // Long steel barrel + gas tube + front sight triangle + slant brake
    addBox(pivot, 1.24, 0.11, 0.11, matSteel, 1.32, 0.12, 0, 0.02);
    addBox(pivot, 0.54, 0.09, 0.10, matGunmetal, 1.14, 0.27, 0, 0.02);
    addBox(pivot, 0.10, 0.26, 0.08, matSteel, 1.66, 0.26, 0, 0.015);
    addBox(pivot, 0.20, 0.14, 0.14, matSteelLight, 1.94, 0.12, 0, 0.02);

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
  // 3. SNIPER (Laraskan panjang, teropong besar, bipod, warna olive taktis!)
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

    // Tactical olive stock + adjustable cheek riser
    addBox(pivot, 1.15, 0.34, 0.24, matOlive, -1.48, 0.0, 0, 0.04);
    addBox(pivot, 0.44, 0.16, 0.22, matGunmetal, -1.42, 0.22, 0, 0.03);
    addBox(pivot, 0.10, 0.40, 0.26, matGunmetal, -2.06, -0.02, 0, 0.02);
    // Heavy receiver + bolt handle
    addBox(pivot, 1.38, 0.32, 0.26, matOlive, -0.22, 0.04, 0, 0.03);
    addBox(pivot, 0.96, 0.24, 0.22, matSteel, -0.18, 0.12, 0, 0.025);
    addBox(pivot, 0.08, 0.08, 0.22, matSteelLight, -0.50, 0.14, 0.18, 0.02); // bolt knob
    // Pistol grip & detachable box mag
    addBox(pivot, 0.26, 0.50, 0.20, matGunmetal, -0.82, -0.28, 0, 0.03, 0, 0, -0.22);
    addBox(pivot, 0.42, 0.36, 0.20, matGunmetal, -0.12, -0.24, 0, 0.025);
    // Extra-long heavy fluted precision barrel + muzzle brake
    addBox(pivot, 2.08, 0.14, 0.14, matSteel, 1.38, 0.12, 0, 0.025);
    addBox(pivot, 0.38, 0.22, 0.20, matGunmetal, 2.48, 0.12, 0, 0.025);
    // Massive high-power telescopic sniper scope + tinted glass lens!
    addBox(pivot, 0.10, 0.22, 0.14, matGunmetal, -0.46, 0.34, 0, 0.015);
    addBox(pivot, 0.10, 0.22, 0.14, matGunmetal, 0.10, 0.34, 0, 0.015);
    const scopeTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.24, 12)), matGunmetal);
    scopeTube.rotation.z = Math.PI * 0.5;
    scopeTube.position.set(-0.18, 0.48, 0);
    scopeTube.castShadow = true;
    pivot.add(scopeTube);
    const scopeFront = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.11, 0.28, 12)), matSteel);
    scopeFront.rotation.z = Math.PI * 0.5;
    scopeFront.position.set(0.46, 0.48, 0);
    pivot.add(scopeFront);
    const scopeLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 12)), matScopeGlass);
    scopeLens.rotation.z = Math.PI * 0.5;
    scopeLens.position.set(0.60, 0.48, 0);
    pivot.add(scopeLens);
    // Bipod legs under forend
    addBox(pivot, 0.08, 0.54, 0.08, matSteel, 1.06, -0.26, 0.16, 0.015, 0.32, 0, -0.18);
    addBox(pivot, 0.08, 0.54, 0.08, matSteel, 1.06, -0.26, -0.16, 0.015, -0.32, 0, -0.18);

    const flash = new THREE.Group();
    flash.position.set(2.96, 0.12, 0);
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
  // 4. M14 (Battle rifle klasik dengan popor kayu panjang walnut!)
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

    // Classic full-length walnut wood stock
    addBox(pivot, 1.02, 0.32, 0.22, matWoodM14, -1.26, -0.06, 0, 0.04, 0, 0, 0.14);
    addBox(pivot, 0.09, 0.36, 0.23, matSteel, -1.78, -0.14, 0, 0.015, 0, 0, 0.14);
    addBox(pivot, 1.88, 0.26, 0.24, matWoodM14, 0.04, 0.0, 0, 0.035);
    // Steel receiver & dark upper heat-shield handguard
    addBox(pivot, 0.88, 0.22, 0.22, matSteel, -0.26, 0.18, 0, 0.025);
    addBox(pivot, 0.86, 0.14, 0.20, matGunmetal, 0.66, 0.20, 0, 0.025);
    // Straight 20-round box magazine
    addBox(pivot, 0.34, 0.44, 0.19, matGunmetal, 0.06, -0.28, 0, 0.02);
    // Long slender barrel + flash suppressor + front sight blade
    addBox(pivot, 1.18, 0.10, 0.10, matSteel, 1.48, 0.14, 0, 0.02);
    addBox(pivot, 0.26, 0.13, 0.13, matGunmetal, 2.08, 0.14, 0, 0.02);
    addBox(pivot, 0.08, 0.20, 0.07, matSteel, 1.88, 0.26, 0, 0.01);
    // Trigger guard
    addBox(pivot, 0.28, 0.12, 0.10, matSteel, -0.52, -0.18, 0, 0.015);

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
  // 5. PISAU ARMY (Combat knife bergerigi, pegangan lilit olive taktis)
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

    // Rugged matte blade + sharpened silver edge + serrated spine teeth
    addBox(pivot, 1.18, 0.28, 0.06, matSteel, 0.42, 0, 0, 0.012);
    addBox(pivot, 1.12, 0.07, 0.07, matSteelLight, 0.42, -0.12, 0, 0.008); // sharpened bottom edge
    addBox(pivot, 0.34, 0.22, 0.055, matSteelLight, 1.06, -0.02, 0, 0.01, 0, 0, -0.35); // clip point tip
    // Serrated spine notches
    for (let s = 0; s < 5; s++) {
      addBox(pivot, 0.07, 0.07, 0.065, matSteelLight, 0.0 + s * 0.14, 0.16, 0, 0.008);
    }
    // Crossguard
    addBox(pivot, 0.10, 0.48, 0.18, matGunmetal, -0.20, 0, 0, 0.018);
    // Cord-wrapped olive combat handle + heavy pommel
    addBox(pivot, 0.68, 0.24, 0.15, matOlive, -0.58, 0, 0, 0.035);
    for (let g = 0; g < 5; g++) {
      addBox(pivot, 0.06, 0.26, 0.16, matGunmetal, -0.34 - g * 0.12, 0, 0, 0.01);
    }
    addBox(pivot, 0.12, 0.28, 0.18, matSteelLight, -0.96, 0, 0, 0.02);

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
  // 6. PEDANG TOMBAK (Polearm / Guandao gagah beraksen emas & rumbai merah!)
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

    // Long hardwood shaft with steel/gold reinforcement bands
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 3.05, 10)), matWoodM14);
    shaft.position.y = -0.35;
    shaft.castShadow = true;
    pivot.add(shaft);
    addBox(pivot, 0.19, 0.18, 0.19, matGold, 0, -1.86, 0, 0.03); // bottom counter-pommel
    addBox(pivot, 0.16, 0.14, 0.16, matSteelLight, 0, -1.0, 0, 0.02);
    // Gold dragon collar near blade base
    addBox(pivot, 0.28, 0.26, 0.24, matGold, 0, 1.12, 0, 0.04);
    // Crimson royal tassel hanging beneath blade guard!
    addBox(pivot, 0.10, 0.56, 0.10, matCrimson, 0.16, 0.78, 0, 0.02, 0, 0, 0.18);
    addBox(pivot, 0.10, 0.44, 0.10, matCrimson, -0.15, 0.82, 0, 0.02, 0, 0, -0.16);
    // Massive heroic curved sword-spear blade (pedang tombak!)
    addBox(pivot, 0.34, 1.18, 0.075, matSteelLight, 0.06, 1.76, 0, 0.02, 0, 0, -0.06);
    addBox(pivot, 0.22, 0.74, 0.065, matSteel, -0.06, 1.62, 0, 0.015);
    addBox(pivot, 0.24, 0.52, 0.06, matSteelLight, 0.08, 2.40, 0, 0.015, 0, 0, 0.28);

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
  // 7. SENJATA PLASMA (Rifle futuristik dengan inti energi cyan berputar!)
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

    // Sleek armored dark titanium body & buttstock
    addBox(pivot, 0.90, 0.36, 0.28, matGunmetal, -1.16, 0.02, 0, 0.05);
    addBox(pivot, 0.14, 0.44, 0.30, matSteel, -1.62, 0.02, 0, 0.03);
    addBox(pivot, 1.24, 0.42, 0.34, matSteel, -0.18, 0.08, 0, 0.06);
    addBox(pivot, 0.46, 0.12, 0.36, matPlasmaCore, -0.18, 0.14, 0, 0.02); // glowing side plasma vents
    // Grip & energy cell magazine
    addBox(pivot, 0.26, 0.52, 0.22, matGunmetal, -0.62, -0.32, 0, 0.035, 0, 0, -0.2);
    addBox(pivot, 0.34, 0.46, 0.22, matPlasmaCore, 0.08, -0.34, 0, 0.03, 0, 0, 0.14);
    addBox(pivot, 0.38, 0.10, 0.25, matGunmetal, 0.14, -0.56, 0, 0.02, 0, 0, 0.14);
    // Transparent plasma chamber barrel with glowing core rod & twin rails!
    addBox(pivot, 1.28, 0.10, 0.18, matGunmetal, 1.06, 0.24, 0, 0.02);
    addBox(pivot, 1.28, 0.10, 0.18, matGunmetal, 1.06, -0.06, 0, 0.02);
    const core = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 1.26, 12)), matPlasmaCore);
    core.rotation.z = Math.PI * 0.5;
    core.position.set(1.06, 0.09, 0);
    pivot.add(core);
    const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 1.22, 12)), matPlasmaGlass);
    tube.rotation.z = Math.PI * 0.5;
    tube.position.set(1.06, 0.09, 0);
    pivot.add(tube);

    // Spinning glowing electromagnetic accelerator rings around barrel!
    const ringGroup = new THREE.Group();
    ringGroup.position.set(1.12, 0.09, 0);
    pivot.add(ringGroup);
    for (let i = -1; i <= 1; i++) {
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.032, 8, 16)), matPlasmaCore);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.x = i * 0.36;
      ringGroup.add(ring);
    }

    // Holographic sight on top rail
    addBox(pivot, 0.42, 0.14, 0.22, matGunmetal, -0.10, 0.36, 0, 0.02);
    addBox(pivot, 0.04, 0.18, 0.20, matPlasmaGlass, -0.10, 0.50, 0, 0.01);
    addBox(pivot, 0.05, 0.05, 0.05, matPlasmaCore, -0.10, 0.50, 0, 0.01);

    // Plasma bolt burst when firing (`wave`)
    const flash = new THREE.Group();
    flash.position.set(2.02, 0.09, 0);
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
