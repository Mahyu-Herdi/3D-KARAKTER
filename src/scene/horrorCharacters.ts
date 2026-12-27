import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Expression, HorrorCharacterId, Pose } from './types';

export interface HorrorRig {
  id: HorrorCharacterId;
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  baseShadowScaleX: number;
  baseShadowScaleZ: number;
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

export interface HorrorGroupController {
  rigs: HorrorRig[];
  byId: Record<HorrorCharacterId, HorrorRig>;
  setShadowOpacity: (opacity: number) => void;
  dispose: () => void;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates grimy, stained, dirty voxel textures for horror characters
 * (mud streaks, blood splatters, decay mottling, matted fur, mold).
 */
function makeGrimeTexture(
  baseHex: string,
  stainColors: string[],
  maxAniso: number,
  seed: number,
  options?: {
    size?: number;
    grid?: number;
    blotchCount?: number;
    bottomMud?: boolean;
    dripColor?: string;
    stripes?: 'fur' | 'cloth' | 'skin';
  },
): THREE.CanvasTexture {
  const size = options?.size ?? 128;
  const grid = options?.grid ?? 8;
  const blotchCount = options?.blotchCount ?? 36;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    const step = Math.max(2, Math.floor(size / grid));
    // Subtle noisy voxel variation
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const d = (rng() - 0.5) * 0.24;
        ctx.fillStyle = d > 0 ? `rgba(255,248,225,${d * 0.35})` : `rgba(12,10,8,${-d * 0.55})`;
        ctx.fillRect(x, y, step, step);
      }
    }

    // Texture grain
    if (options?.stripes === 'fur') {
      for (let i = 0; i < 95; i++) {
        const fx = Math.floor(rng() * size);
        const fy = Math.floor(rng() * size);
        const fh = 8 + Math.floor(rng() * 20);
        const fw = 2 + Math.floor(rng() * 3);
        ctx.fillStyle =
          rng() > 0.45
            ? 'rgba(0,0,0,0.28)'
            : stainColors[Math.floor(rng() * stainColors.length)] || 'rgba(70,50,35,0.28)';
        ctx.fillRect(fx, fy, fw, fh);
      }
    } else if (options?.stripes === 'cloth') {
      for (let y = 0; y < size; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,250,235,0.03)';
        ctx.fillRect(0, y, size, 2);
      }
    }

    // Dirty blotches & rotting patches
    for (let i = 0; i < blotchCount; i++) {
      const bx = rng() * size;
      const by = rng() * size;
      const r = 4 + rng() * (size * 0.14);
      const col = stainColors[Math.floor(rng() * stainColors.length)];
      const grad = ctx.createRadialGradient(bx, by, 1, bx, by, r);
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mud creeping up from bottom hem
    if (options?.bottomMud) {
      const grad = ctx.createLinearGradient(0, size * 0.48, 0, size);
      grad.addColorStop(0, 'rgba(42,32,22,0)');
      grad.addColorStop(0.65, 'rgba(46,34,21,0.52)');
      grad.addColorStop(1, 'rgba(28,20,13,0.88)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, size * 0.48, size, size * 0.52);
    }

    // Dried blood / slime / mud drips from top
    if (options?.dripColor) {
      ctx.fillStyle = options.dripColor;
      const drips = 6 + Math.floor(rng() * 5);
      for (let i = 0; i < drips; i++) {
        const dx = rng() * size;
        const dw = 2 + rng() * 5;
        const dh = 10 + rng() * (size * 0.36);
        ctx.fillRect(dx, 0, dw, dh);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildHorrorGroup(
  scene: THREE.Scene,
  contactTex: THREE.Texture,
  maxAniso: number,
  initialShadowOpacity: number,
): HorrorGroupController {
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];
  const shadowMats: THREE.MeshBasicMaterial[] = [];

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
    radius = 0.025,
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
    shadowMats.push(m);
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.0, 2.0)), m);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.y = 0.012;
    mesh.scale.set(sx, sz, 1);
    scene.add(mesh);
    return mesh;
  };

  const damp = THREE.MathUtils.damp;

  // Shared creepy materials
  const matVoidBlack = trackMat(new THREE.MeshStandardMaterial({ color: 0x0a0909, roughness: 0.96 }));
  const matBloodDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f0e0e, roughness: 0.42 }));
  const matBloodFresh = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a1616, roughness: 0.28, metalness: 0.08 }));
  const matBone = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0c6a5, roughness: 0.65 }));
  const matGlowRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2d24,
      emissive: 0xdd1810,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  const matGlowYellow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6e07a,
      emissive: 0x998c1e,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    }),
  );
  const matGlowGreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x75ff52,
      emissive: 0x40cc22,
      emissiveIntensity: 1.15,
      roughness: 0.24,
    }),
  );
  const matGlowAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff6f1c,
      emissive: 0xc94206,
      emissiveIntensity: 1.35,
      roughness: 0.22,
    }),
  );

  // =========================================================================
  // 1. POCONG (Kain kafan dekil berlumpur tanah kuburan, tali pocong, wajah pucat)
  // =========================================================================
  function buildPocong(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Pocong';
    scene.add(root);
    const contactShadow = makeShadow(0.88, 0.88);

    const kafanTex = trackTex(
      makeGrimeTexture('#c8c1a7', ['rgba(78,63,43,0.48)', 'rgba(54,48,36,0.42)', 'rgba(92,82,58,0.4)'], maxAniso, 9101, {
        blotchCount: 44,
        bottomMud: true,
        stripes: 'cloth',
      }),
    );
    const kafanFaceTex = trackTex(
      makeGrimeTexture('#8b9082', ['rgba(48,44,36,0.52)', 'rgba(66,42,32,0.42)'], maxAniso, 9109, {
        blotchCount: 28,
        stripes: 'skin',
      }),
    );
    const matKafan = trackMat(new THREE.MeshStandardMaterial({ map: kafanTex, roughness: 0.94 }));
    const matKafanDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x7f755d, roughness: 0.96 }));
    const matRope = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4f3b, roughness: 0.98 }));
    const matFace = trackMat(new THREE.MeshStandardMaterial({ map: kafanFaceTex, roughness: 0.82 }));
    const matCotton = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9d3c3, roughness: 0.96 }));

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Lower bound legs block (grounded at y = 0)
    addBox(bodyPivot, 0.72, 0.88, 0.48, matKafan, 0, 0.44, 0, 0.08);
    // Mud-caked ankle band & tight rope tie
    addBox(bodyPivot, 0.74, 0.14, 0.50, matKafanDark, 0, 0.12, 0, 0.04);
    addBox(bodyPivot, 0.66, 0.08, 0.44, matRope, 0, 0.23, 0, 0.025);
    addBox(bodyPivot, 0.22, 0.09, 0.08, matRope, 0, 0.23, 0.24, 0.02);
    // Knee rope tie + slight pinched silhouette
    addBox(bodyPivot, 0.68, 0.08, 0.46, matRope, 0, 0.72, 0, 0.025);
    addBox(bodyPivot, 0.20, 0.08, 0.08, matRope, 0, 0.72, 0.25, 0.02);

    // Upper wrapped torso (arms tightly bound inside shroud)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.88, 0);
    bodyPivot.add(torsoGroup);
    addBox(torsoGroup, 0.96, 0.96, 0.56, matKafan, 0, 0.48, 0, 0.1);
    // Mud stains across chest & front creases
    addBox(torsoGroup, 0.46, 0.26, 0.04, matKafanDark, -0.16, 0.34, 0.275, 0.02);
    addBox(torsoGroup, 0.36, 0.20, 0.04, matKafanDark, 0.22, 0.68, 0.27, 0.02);
    // Waist rope tie
    addBox(torsoGroup, 0.86, 0.09, 0.50, matRope, 0, 0.10, 0, 0.025);
    addBox(torsoGroup, 0.24, 0.09, 0.09, matRope, 0, 0.10, 0.27, 0.02);
    // Neck tie rope
    addBox(torsoGroup, 0.64, 0.10, 0.52, matRope, 0, 0.98, 0, 0.03);
    addBox(torsoGroup, 0.18, 0.10, 0.09, matRope, 0, 0.98, 0.28, 0.02);

    // Head tightly cocooned inside dirty kafan
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.04, 0);
    torsoGroup.add(headGroup);
    addBox(headGroup, 0.92, 0.92, 0.88, matKafan, 0, 0.46, 0, 0.12);
    // Exposed rotting pale sunken face opening
    addBox(headGroup, 0.66, 0.64, 0.12, matFace, 0, 0.42, 0.40, 0.04);
    // Deep hollow black eye sockets + tiny eerie glowing pinprick pupils
    addBox(headGroup, 0.19, 0.20, 0.06, matVoidBlack, -0.15, 0.49, 0.445, 0.02);
    addBox(headGroup, 0.19, 0.20, 0.06, matVoidBlack, 0.15, 0.49, 0.445, 0.02);
    addBox(headGroup, 0.052, 0.052, 0.04, matGlowYellow, -0.15, 0.48, 0.47, 0.01);
    addBox(headGroup, 0.052, 0.052, 0.04, matGlowYellow, 0.15, 0.48, 0.47, 0.01);
    // Hollow nose + dirty cotton nostril plugs (kapas pocong!)
    addBox(headGroup, 0.11, 0.11, 0.06, matVoidBlack, 0, 0.36, 0.45, 0.015);
    addBox(headGroup, 0.055, 0.055, 0.06, matCotton, -0.05, 0.32, 0.465, 0.015);
    addBox(headGroup, 0.055, 0.055, 0.06, matCotton, 0.05, 0.32, 0.465, 0.015);
    // Grim rotting open mouth
    const mouth = addBox(headGroup, 0.26, 0.09, 0.06, matVoidBlack, 0, 0.20, 0.45, 0.015);
    // Top tied kafan knot (classic pocong tuft / bunched cloth ears!)
    addBox(headGroup, 0.46, 0.11, 0.44, matRope, 0, 0.94, 0, 0.03);
    addBox(headGroup, 0.26, 0.34, 0.26, matKafan, -0.12, 1.12, 0, 0.06, 0, 0, 0.18);
    addBox(headGroup, 0.26, 0.36, 0.26, matKafan, 0.12, 1.13, 0, 0.06, 0, 0, -0.16);
    addBox(headGroup, 0.22, 0.24, 0.22, matKafanDark, 0, 1.09, -0.08, 0.05);

    return {
      id: 'pocong',
      root,
      contactShadow,
      baseShadowScaleX: 0.88,
      baseShadowScaleZ: 0.88,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        let hopY = 0;
        let tiltX = 0.04;
        let tiltZ = Math.sin(elapsed * 1.4) * 0.04;
        if (pose === 'walk') {
          const cycle = elapsed * 4.4;
          hopY = Math.pow(Math.abs(Math.sin(cycle)), 0.72) * 0.56;
          tiltX = 0.16 * Math.sin(cycle);
          tiltZ = Math.sin(cycle * 0.5) * 0.08;
        } else if (pose === 'wave') {
          const cycle = elapsed * 6.8;
          hopY = Math.abs(Math.sin(cycle)) * 0.28;
          tiltX = 0.22 + Math.sin(cycle * 2) * 0.08;
          tiltZ = Math.sin(elapsed * 8.5) * 0.14;
        }
        bodyPivot.position.y = damp(bodyPivot.position.y, hopY, 12, dt);
        bodyPivot.rotation.x = damp(bodyPivot.rotation.x, tiltX, 9, dt);
        bodyPivot.rotation.z = damp(bodyPivot.rotation.z, tiltZ, 8, dt);

        // Creepy subtle head twitch
        const twitch = Math.sin(elapsed * 13.0) > 0.92 ? 0.16 : 0;
        headGroup.rotation.z = damp(
          headGroup.rotation.z,
          (expr === 'angry' ? -0.14 : expr === 'surprised' ? 0.12 : 0.05) + twitch,
          14,
          dt,
        );
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(elapsed * 1.1) * 0.16, 6, dt);
        const talkH = talking ? 0.9 + Math.abs(Math.sin(elapsed * 14)) * 1.4 : expr === 'surprised' ? 1.8 : expr === 'angry' ? 1.35 : 1.0;
        mouth.scale.y = damp(mouth.scale.y, talkH, 16, dt);

        const sScale = Math.max(0.58, 0.88 - hopY * 0.42);
        contactShadow.scale.set(sScale, sScale, 1);
      },
    };
  }

  // =========================================================================
  // 2. KUNTILANAK (Gaun putih dekil robek berdarah, rambut panjang kusut, melayang)
  // =========================================================================
  function buildKuntilanak(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Kuntilanak';
    scene.add(root);
    const contactShadow = makeShadow(0.95, 0.95);

    const dressTex = trackTex(
      makeGrimeTexture('#cbc9c0', ['rgba(58,48,38,0.5)', 'rgba(84,18,18,0.42)', 'rgba(42,38,32,0.45)'], maxAniso, 9203, {
        blotchCount: 48,
        bottomMud: true,
        dripColor: 'rgba(80,14,14,0.38)',
        stripes: 'cloth',
      }),
    );
    const hairTex = trackTex(
      makeGrimeTexture('#111011', ['rgba(30,26,24,0.6)', 'rgba(8,7,8,0.75)'], maxAniso, 9221, {
        blotchCount: 22,
        stripes: 'fur',
      }),
    );
    const skinTex = trackTex(
      makeGrimeTexture('#b4bcc0', ['rgba(56,60,64,0.42)', 'rgba(86,28,28,0.28)'], maxAniso, 9239, {
        blotchCount: 24,
        stripes: 'skin',
      }),
    );
    const matDress = trackMat(new THREE.MeshStandardMaterial({ map: dressTex, roughness: 0.92 }));
    const matDressMud = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.96 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.78 }));
    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.65 }));

    const floatPivot = new THREE.Group();
    root.add(floatPivot);

    // Long tattered gown skirt hovering just above ground
    addBox(floatPivot, 0.96, 1.05, 0.56, matDress, 0, 0.78, 0, 0.06);
    // Jagged filthy dangling hem strips around bottom
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const hx = Math.cos(ang) * 0.36;
      const hz = Math.sin(ang) * 0.22;
      addBox(floatPivot, 0.26, 0.32 + (i % 2) * 0.14, 0.12, i % 2 === 0 ? matDressMud : matDress, hx, 0.24, hz, 0.02);
    }

    // Upper torso with bloody stains
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.30, 0);
    floatPivot.add(torsoGroup);
    addBox(torsoGroup, 0.84, 0.86, 0.46, matDress, 0, 0.43, 0, 0.06);
    addBox(torsoGroup, 0.34, 0.38, 0.03, matBloodDark, -0.10, 0.44, 0.228, 0.01);
    addBox(torsoGroup, 0.16, 0.22, 0.03, matBloodFresh, 0.12, 0.26, 0.228, 0.01);
    // Neck
    addBox(torsoGroup, 0.24, 0.22, 0.24, matSkin, 0, 0.92, 0, 0.03);

    // Head with eerie face & massive tangled black hair
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.02, 0);
    torsoGroup.add(headGroup);
    addBox(headGroup, 0.84, 0.86, 0.78, matSkin, 0, 0.43, 0, 0.09);
    // Hollow dark circles & glowing crimson eyes
    addBox(headGroup, 0.24, 0.22, 0.05, matVoidBlack, -0.18, 0.46, 0.38, 0.02);
    addBox(headGroup, 0.24, 0.22, 0.05, matVoidBlack, 0.18, 0.46, 0.38, 0.02);
    addBox(headGroup, 0.085, 0.065, 0.04, matGlowRed, -0.18, 0.46, 0.405, 0.01);
    addBox(headGroup, 0.085, 0.065, 0.04, matGlowRed, 0.18, 0.46, 0.405, 0.01);
    // Creepy bloody wide smile / maw
    const mouth = addBox(headGroup, 0.32, 0.11, 0.05, matVoidBlack, 0, 0.20, 0.38, 0.015);
    addBox(headGroup, 0.06, 0.14, 0.04, matBloodDark, -0.14, 0.14, 0.39, 0.01);
    addBox(headGroup, 0.05, 0.10, 0.04, matBloodFresh, 0.13, 0.16, 0.39, 0.01);

    // Massive tangled black hair curtain: crown + hanging front bangs + waist-length back sheet
    addBox(headGroup, 0.94, 0.22, 0.86, matHair, 0, 0.80, -0.02, 0.05);
    // Back curtain cascading far down her back!
    addBox(headGroup, 0.98, 2.08, 0.22, matHair, 0, -0.22, -0.40, 0.05);
    addBox(headGroup, 0.26, 1.55, 0.34, matHair, -0.44, 0.02, -0.16, 0.04);
    addBox(headGroup, 0.26, 1.48, 0.34, matHair, 0.44, 0.06, -0.16, 0.04);
    // Messy black hair strands draping over sides of her face
    addBox(headGroup, 0.15, 0.78, 0.16, matHair, -0.34, 0.34, 0.34, 0.02, 0, 0, 0.08);
    addBox(headGroup, 0.14, 0.70, 0.16, matHair, 0.35, 0.38, 0.34, 0.02, 0, 0, -0.06);
    addBox(headGroup, 0.10, 0.44, 0.10, matHair, -0.05, 0.56, 0.405, 0.015, 0, 0, 0.14);

    // Thin bony outstretched pale arms with dark claws
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.55, 0.74, 0);
      torsoGroup.add(sg);
      addBox(sg, 0.22, 0.74, 0.24, matDress, 0, -0.32, 0, 0.04);
      // Tattered sleeve tip
      addBox(sg, 0.26, 0.20, 0.28, matDressMud, 0, -0.62, 0, 0.02);
      // Bony hand + dark claws
      addBox(sg, 0.17, 0.22, 0.17, matSkin, 0, -0.78, 0, 0.03);
      for (let f = -1; f <= 1; f++) {
        addBox(sg, 0.035, 0.14, 0.04, matVoidBlack, f * 0.055, -0.92, 0.03, 0.008);
      }
      return sg;
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    return {
      id: 'kuntilanak',
      root,
      contactShadow,
      baseShadowScaleX: 0.95,
      baseShadowScaleZ: 0.95,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        const hover = 0.22 + Math.sin(elapsed * 1.9) * 0.14;
        floatPivot.position.y = damp(floatPivot.position.y, hover, 6, dt);
        floatPivot.rotation.x = damp(floatPivot.rotation.x, pose === 'walk' ? 0.22 : 0.06, 6, dt);
        floatPivot.rotation.z = damp(floatPivot.rotation.z, Math.sin(elapsed * 1.1) * 0.05, 6, dt);

        const targetArmX = pose === 'walk' ? -1.25 : pose === 'wave' ? -1.55 : -0.82 + Math.sin(elapsed * 1.7) * 0.1;
        armL.rotation.x = damp(armL.rotation.x, targetArmX + (pose === 'wave' ? Math.sin(elapsed * 6) * 0.2 : 0), 7, dt);
        armR.rotation.x = damp(armR.rotation.x, pose === 'wave' ? -0.45 : targetArmX, 7, dt);
        armL.rotation.z = damp(armL.rotation.z, pose === 'wave' ? 0.35 + Math.sin(elapsed * 7) * 0.25 : 0.08, 7, dt);

        const jerk = Math.sin(elapsed * 11.3) > 0.93 ? -0.34 : 0.24;
        headGroup.rotation.z = damp(headGroup.rotation.z, jerk + Math.sin(elapsed * 1.4) * 0.08, 12, dt);
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(elapsed * 0.9) * 0.14, 6, dt);
        mouth.scale.y = damp(mouth.scale.y, talking ? 1.0 + Math.abs(Math.sin(elapsed * 12)) * 1.6 : expr === 'angry' ? 1.6 : 1.0, 14, dt);

        const sc = Math.max(0.6, 0.95 - hover * 0.45);
        contactShadow.scale.set(sc, sc, 1);
      },
    };
  }

  // =========================================================================
  // 3. ZOMBIE (Busuk hijau kotor, baju robek berdarah, mata melotot, tangan menjulur)
  // =========================================================================
  function buildZombie(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Zombie';
    scene.add(root);
    const contactShadow = makeShadow(1.0, 1.0);

    const skinTex = trackTex(
      makeGrimeTexture('#5f784c', ['rgba(40,48,30,0.58)', 'rgba(88,20,20,0.36)', 'rgba(30,24,18,0.5)'], maxAniso, 9301, {
        blotchCount: 44,
        stripes: 'skin',
      }),
    );
    const shirtTex = trackTex(
      makeGrimeTexture('#6a6c60', ['rgba(42,36,28,0.55)', 'rgba(92,16,16,0.52)'], maxAniso, 9311, {
        blotchCount: 40,
        dripColor: 'rgba(82,12,12,0.48)',
        stripes: 'cloth',
      }),
    );
    const pantsTex = trackTex(
      makeGrimeTexture('#323638', ['rgba(52,38,24,0.55)', 'rgba(72,14,14,0.32)'], maxAniso, 9323, {
        blotchCount: 36,
        bottomMud: true,
        stripes: 'cloth',
      }),
    );
    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.78 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f5233, roughness: 0.86 }));
    const matShirt = trackMat(new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.92 }));
    const matPants = trackMat(new THREE.MeshStandardMaterial({ map: pantsTex, roughness: 0.92 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.9 }));
    const matMilky = trackMat(new THREE.MeshStandardMaterial({ color: 0xdadccb, roughness: 0.25 }));

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.06, 0);
    root.add(hipsGroup);
    addBox(hipsGroup, 0.88, 0.28, 0.50, matPants, 0, 0.02, 0, 0.04);

    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.14, 0);
    hipsGroup.add(spineGroup);
    addBox(spineGroup, 0.98, 0.90, 0.56, matShirt, 0, 0.45, 0, 0.06);
    // Exposed bloody chest wound + bone ribs peeking through torn shirt!
    addBox(spineGroup, 0.36, 0.28, 0.04, matBloodDark, 0.08, 0.50, 0.275, 0.015);
    addBox(spineGroup, 0.24, 0.05, 0.045, matBone, 0.08, 0.55, 0.285, 0.01);
    addBox(spineGroup, 0.24, 0.05, 0.045, matBone, 0.08, 0.45, 0.285, 0.01);
    // Jagged torn shirt hem strips
    addBox(spineGroup, 0.26, 0.14, 0.06, matShirt, -0.30, -0.02, 0.26, 0.015);
    addBox(spineGroup, 0.22, 0.16, 0.06, matShirt, 0.24, -0.03, 0.26, 0.015);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.96, 0.06);
    spineGroup.add(headGroup);
    addBox(headGroup, 0.92, 0.90, 0.88, matSkin, 0, 0.45, 0, 0.07);
    // Patchy messy hair tufts
    addBox(headGroup, 0.86, 0.16, 0.78, matHair, -0.04, 0.88, -0.06, 0.03);
    addBox(headGroup, 0.34, 0.22, 0.24, matHair, 0.28, 0.72, -0.34, 0.02);
    // Uneven bulging creepy eyes: one milky blind eye, one glowing yellow!
    addBox(headGroup, 0.22, 0.18, 0.05, matVoidBlack, -0.19, 0.50, 0.43, 0.02);
    addBox(headGroup, 0.14, 0.12, 0.05, matMilky, -0.19, 0.50, 0.45, 0.02);
    addBox(headGroup, 0.20, 0.16, 0.05, matVoidBlack, 0.20, 0.47, 0.43, 0.02);
    addBox(headGroup, 0.09, 0.09, 0.05, matGlowYellow, 0.20, 0.47, 0.455, 0.01);
    // Gaping crooked jaw with jagged teeth + blood smear
    const jaw = new THREE.Group();
    jaw.position.set(0, 0.22, 0.38);
    headGroup.add(jaw);
    addBox(jaw, 0.42, 0.18, 0.12, matVoidBlack, 0, -0.02, 0.04, 0.02);
    addBox(jaw, 0.06, 0.06, 0.04, matBone, -0.12, 0.04, 0.10, 0.01);
    addBox(jaw, 0.06, 0.06, 0.04, matBone, 0.02, 0.04, 0.10, 0.01);
    addBox(jaw, 0.06, 0.06, 0.04, matBone, 0.14, -0.06, 0.10, 0.01);
    addBox(jaw, 0.14, 0.14, 0.04, matBloodFresh, -0.15, -0.10, 0.10, 0.01);

    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.64, 0.78, 0.02);
      spineGroup.add(sg);
      addBox(sg, 0.32, 0.36, 0.34, matShirt, 0, -0.14, 0, 0.04);
      addBox(sg, 0.27, 0.42, 0.28, matSkin, 0, -0.46, 0, 0.035);
      // Bloody grabbing hand
      addBox(sg, 0.25, 0.22, 0.24, side === 1 ? matBloodDark : matSkinDark, 0, -0.74, 0, 0.03);
      return sg;
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    const buildLeg = (side: 1 | -1) => {
      const hj = new THREE.Group();
      hj.position.set(side * 0.23, -0.02, 0);
      hipsGroup.add(hj);
      // Torn pant leg on right side exposing rotting green shin!
      addBox(hj, 0.38, side === -1 ? 0.48 : 0.78, 0.40, matPants, 0, side === -1 ? -0.24 : -0.39, 0, 0.035);
      if (side === -1) {
        addBox(hj, 0.30, 0.34, 0.32, matSkin, 0, -0.62, 0, 0.03);
      }
      // Bare dirty bruised zombie foot resting flush at y = 0 (1.06 - 0.02 - 1.04 = 0)
      addBox(hj, 0.34, 0.18, 0.48, matSkinDark, 0, -0.95, 0.05, 0.025);
      return hj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    return {
      id: 'zombie',
      root,
      contactShadow,
      baseShadowScaleX: 1.0,
      baseShadowScaleZ: 1.0,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        const t = elapsed;
        let bob = Math.sin(t * 2.2) * 0.025;
        let sway = Math.sin(t * 1.4) * 0.06;
        let lLeg = 0;
        let rLeg = 0;
        if (pose === 'walk') {
          const w = t * 3.8;
          lLeg = Math.sin(w) * 0.48;
          rLeg = -Math.sin(w) * 0.32;
          bob = Math.abs(Math.sin(w)) * 0.07;
          sway = Math.sin(w) * 0.12;
        }
        hipsGroup.position.y = damp(hipsGroup.position.y, 1.06 + bob, 9, dt);
        spineGroup.rotation.x = damp(spineGroup.rotation.x, pose === 'walk' ? 0.24 : 0.14, 7, dt);
        spineGroup.rotation.z = damp(spineGroup.rotation.z, sway, 7, dt);
        legL.rotation.x = damp(legL.rotation.x, lLeg, 10, dt);
        legR.rotation.x = damp(legR.rotation.x, rLeg, 10, dt);

        armL.rotation.x = damp(
          armL.rotation.x,
          pose === 'wave' ? -2.0 + Math.sin(t * 9) * 0.45 : -1.35 + Math.sin(t * 2.6) * 0.12,
          8,
          dt,
        );
        armR.rotation.x = damp(armR.rotation.x, -1.18 + Math.cos(t * 2.1) * 0.14, 8, dt);

        headGroup.rotation.z = damp(headGroup.rotation.z, -0.14 + Math.sin(t * 1.8) * 0.08, 7, dt);
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 0.9) * 0.22, 6, dt);
        jaw.rotation.x = damp(
          jaw.rotation.x,
          talking ? 0.25 + Math.abs(Math.sin(t * 14)) * 0.32 : expr === 'angry' ? 0.35 : 0.14,
          14,
          dt,
        );
      },
    };
  }

  // =========================================================================
  // 4. SUSTER NGESOT (Merangkak rendah di tanah, seragam suster dekil berdarah)
  // =========================================================================
  function buildSuster(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Suster';
    scene.add(root);
    const contactShadow = makeShadow(1.3, 1.45);

    const scrubTex = trackTex(
      makeGrimeTexture('#c5c3b6', ['rgba(58,48,36,0.52)', 'rgba(104,16,16,0.55)'], maxAniso, 9403, {
        blotchCount: 46,
        bottomMud: true,
        dripColor: 'rgba(92,14,14,0.45)',
        stripes: 'cloth',
      }),
    );
    const skinTex = trackTex(
      makeGrimeTexture('#afb5b2', ['rgba(58,52,54,0.48)', 'rgba(98,20,20,0.34)'], maxAniso, 9419, {
        blotchCount: 28,
        stripes: 'skin',
      }),
    );
    const hairTex = trackTex(makeGrimeTexture('#161313', ['rgba(32,26,24,0.6)'], maxAniso, 9431, { stripes: 'fur' }));
    const matScrub = trackMat(new THREE.MeshStandardMaterial({ map: scrubTex, roughness: 0.92 }));
    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.72 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.8 }));

    const crawlPivot = new THREE.Group();
    crawlPivot.position.set(0, 0, 0);
    root.add(crawlPivot);

    // Dragging legs sprawled awkwardly flat behind her on the ground (ngesot!)
    const skirtRear = addBox(crawlPivot, 0.92, 0.42, 0.96, matScrub, 0, 0.21, -0.58, 0.08, 0.08, 0, 0);
    addBox(skirtRear, 0.28, 0.22, 0.62, matSkin, -0.26, -0.06, -0.56, 0.04, 0, 0.14, 0);
    addBox(skirtRear, 0.28, 0.22, 0.56, matSkin, 0.24, -0.06, -0.50, 0.04, 0, -0.18, 0);
    // Muddy barefoot heels
    addBox(skirtRear, 0.24, 0.20, 0.28, matBloodDark, -0.32, -0.05, -0.88, 0.03);
    addBox(skirtRear, 0.24, 0.20, 0.26, matBloodDark, 0.30, -0.05, -0.78, 0.03);

    // Upper torso hunched low right above the ground
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.42, -0.04);
    crawlPivot.add(torsoGroup);
    addBox(torsoGroup, 0.86, 0.76, 0.48, matScrub, 0, 0.38, 0.08, 0.06, 0.24, 0, 0);
    // Bloody nurse cross emblem on chest
    addBox(torsoGroup, 0.08, 0.24, 0.04, matBloodFresh, 0.04, 0.46, 0.33, 0.01, 0.24, 0, 0);
    addBox(torsoGroup, 0.24, 0.08, 0.04, matBloodFresh, 0.04, 0.46, 0.33, 0.01, 0.24, 0, 0);

    // Pale bruised haunting head + crooked bloodstained nurse cap
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78, 0.20);
    torsoGroup.add(headGroup);
    addBox(headGroup, 0.82, 0.80, 0.76, matSkin, 0, 0.40, 0, 0.08);
    // Messy dark hair falling around face
    addBox(headGroup, 0.90, 0.20, 0.84, matHair, 0, 0.74, -0.04, 0.04);
    addBox(headGroup, 0.88, 0.95, 0.22, matHair, 0, 0.22, -0.34, 0.04);
    addBox(headGroup, 0.14, 0.66, 0.16, matHair, -0.36, 0.30, 0.30, 0.02, 0, 0, 0.12);
    addBox(headGroup, 0.14, 0.62, 0.16, matHair, 0.36, 0.32, 0.30, 0.02, 0, 0, -0.10);
    // Tilted dirty nurse cap with dark red cross
    const cap = new THREE.Group();
    cap.position.set(0.08, 0.86, -0.04);
    cap.rotation.z = -0.16;
    headGroup.add(cap);
    addBox(cap, 0.62, 0.24, 0.26, matScrub, 0, 0.08, 0, 0.03);
    addBox(cap, 0.06, 0.14, 0.04, matBloodFresh, 0, 0.09, 0.14, 0.006);
    addBox(cap, 0.14, 0.06, 0.04, matBloodFresh, 0, 0.09, 0.14, 0.006);
    // Hollow dark circles + creepy glowing pale-red eyes
    addBox(headGroup, 0.22, 0.20, 0.05, matVoidBlack, -0.17, 0.42, 0.37, 0.02);
    addBox(headGroup, 0.22, 0.20, 0.05, matVoidBlack, 0.17, 0.42, 0.37, 0.02);
    addBox(headGroup, 0.07, 0.06, 0.04, matGlowRed, -0.17, 0.42, 0.395, 0.01);
    addBox(headGroup, 0.07, 0.06, 0.04, matGlowRed, 0.17, 0.42, 0.395, 0.01);
    // Bloody mouth corner
    const mouth = addBox(headGroup, 0.26, 0.09, 0.05, matVoidBlack, 0, 0.19, 0.37, 0.015);
    addBox(headGroup, 0.06, 0.18, 0.04, matBloodFresh, 0.12, 0.10, 0.38, 0.01);

    // Reaching arms planted down low dragging herself along the floor
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.54, 0.64, 0.18);
      torsoGroup.add(sg);
      addBox(sg, 0.24, 0.56, 0.24, matScrub, 0, -0.26, 0, 0.035);
      addBox(sg, 0.20, 0.46, 0.20, matSkin, 0, -0.68, 0, 0.03);
      addBox(sg, 0.22, 0.12, 0.28, matBloodDark, 0, -0.92, 0.06, 0.025);
      return sg;
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    return {
      id: 'suster',
      root,
      contactShadow,
      baseShadowScaleX: 1.3,
      baseShadowScaleZ: 1.45,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        if (pose === 'walk') {
          const c = elapsed * 4.2;
          const pull = Math.max(0, Math.sin(c));
          crawlPivot.position.z = damp(crawlPivot.position.z, pull * 0.24, 9, dt);
          crawlPivot.rotation.z = damp(crawlPivot.rotation.z, Math.sin(c) * 0.06, 8, dt);
          armL.rotation.x = damp(armL.rotation.x, -1.25 + Math.sin(c) * 0.55, 10, dt);
          armR.rotation.x = damp(armR.rotation.x, -1.25 - Math.sin(c) * 0.55, 10, dt);
        } else if (pose === 'wave') {
          crawlPivot.position.z = damp(crawlPivot.position.z, 0, 6, dt);
          armL.rotation.x = damp(armL.rotation.x, -2.05, 8, dt);
          armL.rotation.z = damp(armL.rotation.z, 0.25 + Math.sin(elapsed * 7.5) * 0.28, 10, dt);
          armR.rotation.x = damp(armR.rotation.x, -0.65, 7, dt);
        } else {
          crawlPivot.position.z = damp(crawlPivot.position.z, 0, 6, dt);
          crawlPivot.rotation.z = damp(crawlPivot.rotation.z, Math.sin(elapsed * 1.4) * 0.03, 6, dt);
          armL.rotation.x = damp(armL.rotation.x, -0.82 + Math.sin(elapsed * 1.8) * 0.08, 6, dt);
          armL.rotation.z = damp(armL.rotation.z, 0.08, 6, dt);
          armR.rotation.x = damp(armR.rotation.x, -0.78 + Math.cos(elapsed * 1.6) * 0.08, 6, dt);
        }
        torsoGroup.rotation.x = damp(torsoGroup.rotation.x, 0.16 + Math.sin(elapsed * 2.2) * 0.03, 6, dt);
        headGroup.rotation.x = damp(headGroup.rotation.x, -0.26, 6, dt);
        headGroup.rotation.z = damp(headGroup.rotation.z, -0.22 + (Math.sin(elapsed * 9.5) > 0.9 ? 0.34 : 0), 12, dt);
        mouth.scale.y = damp(mouth.scale.y, talking ? 1.0 + Math.abs(Math.sin(elapsed * 12)) * 1.5 : expr === 'angry' ? 1.5 : 1.0, 14, dt);
      },
    };
  }

  // =========================================================================
  // 5. ALIEN (Kepala lonjong besar, mata hitam raksasa berkilau hijau, kurus menyeramkan)
  // =========================================================================
  function buildAlien(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Alien';
    scene.add(root);
    const contactShadow = makeShadow(0.92, 0.92);

    const skinTex = trackTex(
      makeGrimeTexture('#5d6e58', ['rgba(36,44,32,0.52)', 'rgba(84,104,70,0.42)', 'rgba(28,32,26,0.48)'], maxAniso, 9511, {
        blotchCount: 44,
        stripes: 'skin',
      }),
    );
    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.42, metalness: 0.14 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4837, roughness: 0.56 }));
    const matAlienEye = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x050906,
        emissive: 0x0e2a0a,
        emissiveIntensity: 0.55,
        roughness: 0.08,
        metalness: 0.35,
      }),
    );

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Tall spindly legs grounded at y = 0
    const buildLeg = (side: 1 | -1) => {
      const hj = new THREE.Group();
      hj.position.set(side * 0.21, 1.18, 0);
      bodyPivot.add(hj);
      addBox(hj, 0.24, 0.62, 0.26, matSkin, 0, -0.31, 0, 0.05);
      addBox(hj, 0.19, 0.52, 0.21, matSkinDark, 0, -0.84, 0, 0.04);
      // Wide splayed 3-toed alien foot
      addBox(hj, 0.28, 0.10, 0.46, matSkinDark, 0, -1.13, 0.08, 0.03);
      return hj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Narrow gaunt torso with visible eerie ribs & bio-glow nodes
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 1.16, 0);
    bodyPivot.add(spineGroup);
    addBox(spineGroup, 0.62, 0.88, 0.38, matSkin, 0, 0.44, 0, 0.09);
    // Faint glowing green alien chest markings
    addBox(spineGroup, 0.07, 0.14, 0.03, matGlowGreen, -0.14, 0.62, 0.19, 0.01);
    addBox(spineGroup, 0.07, 0.14, 0.03, matGlowGreen, 0.14, 0.62, 0.19, 0.01);
    addBox(spineGroup, 0.10, 0.08, 0.03, matGlowGreen, 0, 0.44, 0.19, 0.01);
    // Bony neck
    addBox(spineGroup, 0.22, 0.28, 0.22, matSkinDark, 0, 0.96, 0.02, 0.04);

    // Huge elongated creepy alien cranium!
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.06, 0.04);
    spineGroup.add(headGroup);
    addBox(headGroup, 0.84, 0.82, 0.86, matSkin, 0, 0.44, 0.02, 0.18);
    // Giant bulbous rear skull elongation
    addBox(headGroup, 1.06, 0.68, 1.06, matSkin, 0, 0.68, -0.18, 0.24, -0.22, 0, 0);
    // Massive tilted pitch-black almond eyes + tiny toxic green inner reflection!
    addBox(headGroup, 0.34, 0.42, 0.12, matAlienEye, -0.25, 0.44, 0.43, 0.06, 0, -0.18, -0.22);
    addBox(headGroup, 0.34, 0.42, 0.12, matAlienEye, 0.25, 0.44, 0.43, 0.06, 0, 0.18, 0.22);
    addBox(headGroup, 0.075, 0.075, 0.04, matGlowGreen, -0.22, 0.48, 0.495, 0.02);
    addBox(headGroup, 0.075, 0.075, 0.04, matGlowGreen, 0.22, 0.48, 0.495, 0.02);
    // Nostril slits & thin eerie slit mouth
    addBox(headGroup, 0.035, 0.06, 0.04, matVoidBlack, -0.05, 0.25, 0.45, 0.01);
    addBox(headGroup, 0.035, 0.06, 0.04, matVoidBlack, 0.05, 0.25, 0.45, 0.01);
    const mouth = addBox(headGroup, 0.26, 0.045, 0.05, matVoidBlack, 0, 0.12, 0.44, 0.01);

    // Extremely long spindly 3-fingered arms
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.44, 0.80, 0);
      spineGroup.add(sg);
      addBox(sg, 0.18, 0.62, 0.20, matSkin, 0, -0.30, 0, 0.04);
      addBox(sg, 0.15, 0.62, 0.17, matSkinDark, 0, -0.88, 0, 0.035);
      // 3 long creepy alien fingers
      for (let f = -1; f <= 1; f++) {
        addBox(sg, 0.045, 0.22, 0.05, matSkin, f * 0.055, -1.25, 0.02, 0.012);
      }
      return sg;
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    return {
      id: 'alien',
      root,
      contactShadow,
      baseShadowScaleX: 0.92,
      baseShadowScaleZ: 0.92,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        const hover = pose === 'walk' ? 0 : 0.08 + Math.sin(elapsed * 2.1) * 0.06;
        bodyPivot.position.y = damp(bodyPivot.position.y, hover, 6, dt);
        if (pose === 'walk') {
          const w = elapsed * 4.5;
          legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.56, 9, dt);
          legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.56, 9, dt);
          armL.rotation.x = damp(armL.rotation.x, -Math.sin(w) * 0.35 - 0.15, 8, dt);
          armR.rotation.x = damp(armR.rotation.x, Math.sin(w) * 0.35 - 0.15, 8, dt);
          armL.rotation.z = damp(armL.rotation.z, 0.12, 8, dt);
        } else if (pose === 'wave') {
          legL.rotation.x = damp(legL.rotation.x, 0, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
          armL.rotation.x = damp(armL.rotation.x, -1.65, 8, dt);
          armL.rotation.z = damp(armL.rotation.z, 0.42 + Math.sin(elapsed * 5.2) * 0.25, 8, dt);
          armR.rotation.x = damp(armR.rotation.x, 0, 8, dt);
        } else {
          legL.rotation.x = damp(legL.rotation.x, 0, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
          armL.rotation.x = damp(armL.rotation.x, -0.06 + Math.sin(elapsed * 1.4) * 0.05, 6, dt);
          armL.rotation.z = damp(armL.rotation.z, 0.08, 6, dt);
          armR.rotation.x = damp(armR.rotation.x, -0.06 - Math.sin(elapsed * 1.4) * 0.05, 6, dt);
          armR.rotation.z = damp(armR.rotation.z, -0.08, 6, dt);
        }
        headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(elapsed * 1.0) * 0.16, 6, dt);
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(elapsed * 1.7) * 0.22, 6, dt);
        mouth.scale.y = damp(mouth.scale.y, talking ? 1.0 + Math.abs(Math.sin(elapsed * 15)) * 2.2 : expr === 'surprised' ? 2.4 : 1.0, 14, dt);
      },
    };
  }

  // =========================================================================
  // 6. ANJING GILA (4 kaki, bulu kotor korengan, tulang rusuk kelihatan, mulut berbusa!)
  // =========================================================================
  function buildAnjing(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Anjing';
    scene.add(root);
    const contactShadow = makeShadow(1.18, 1.45);

    const furTex = trackTex(
      makeGrimeTexture('#322923', ['rgba(78,42,36,0.48)', 'rgba(18,16,14,0.65)', 'rgba(96,22,22,0.34)'], maxAniso, 9601, {
        blotchCount: 44,
        stripes: 'fur',
      }),
    );
    const matFur = trackMat(new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.94 }));
    const matFurDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d1714, roughness: 0.96 }));
    const matSore = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b2824, roughness: 0.72 }));
    const matFoam = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9eae2, roughness: 0.45 }));

    const bodyPivot = new THREE.Group();
    bodyPivot.position.set(0, 0.78, 0);
    root.add(bodyPivot);

    // Starving hunched torso (ribcage + narrow belly + spiky spine tufts)
    addBox(bodyPivot, 0.62, 0.56, 0.78, matFur, 0, 0.08, 0.24, 0.08);
    addBox(bodyPivot, 0.48, 0.42, 0.64, matFurDark, 0, 0.02, -0.34, 0.07);
    // Protruding starving rib ridges & raw sore patch
    for (let r = 0; r < 3; r++) {
      addBox(bodyPivot, 0.67, 0.055, 0.07, matFurDark, 0, 0.12 - r * 0.02, 0.04 + r * 0.16, 0.015);
    }
    addBox(bodyPivot, 0.08, 0.16, 0.22, matSore, 0.30, 0.14, -0.18, 0.02);
    // Spiky jagged spine fur ridge
    for (let s = 0; s < 5; s++) {
      addBox(bodyPivot, 0.12, 0.18, 0.14, matFurDark, 0, 0.40 - s * 0.02, 0.42 - s * 0.22, 0.02);
    }

    // Crooked mangy tail
    const tail = addBox(bodyPivot, 0.11, 0.11, 0.56, matFurDark, 0, 0.16, -0.82, 0.03, 0.36, 0, 0);

    // Fierce snarling head + bloody jaws dripping foamy white rabid saliva!
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.22, 0.72);
    bodyPivot.add(headGroup);
    addBox(headGroup, 0.56, 0.50, 0.52, matFur, 0, 0.12, 0.12, 0.07);
    // Long upper snout
    addBox(headGroup, 0.36, 0.22, 0.46, matFurDark, 0, 0.08, 0.52, 0.04);
    addBox(headGroup, 0.14, 0.10, 0.08, matVoidBlack, 0, 0.14, 0.75, 0.02);
    // Upper sharp yellowed fangs
    addBox(headGroup, 0.05, 0.11, 0.05, matBone, -0.11, -0.05, 0.68, 0.01);
    addBox(headGroup, 0.05, 0.11, 0.05, matBone, 0.11, -0.05, 0.68, 0.01);
    // Glowing crazed amber-red eyes
    addBox(headGroup, 0.12, 0.09, 0.05, matGlowAmber, -0.16, 0.24, 0.38, 0.015);
    addBox(headGroup, 0.12, 0.09, 0.05, matGlowAmber, 0.16, 0.24, 0.38, 0.015);
    // Torn ragged pointed ears (left ear torn crooked!)
    addBox(headGroup, 0.14, 0.28, 0.12, matFurDark, -0.22, 0.44, 0.08, 0.02, 0.12, 0, 0.26);
    addBox(headGroup, 0.14, 0.22, 0.12, matSore, 0.23, 0.40, 0.08, 0.02, 0.22, 0, -0.45);
    // Hinged lower jaw dripping thick white rabies foam!
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.04, 0.30);
    headGroup.add(jaw);
    addBox(jaw, 0.32, 0.11, 0.42, matBloodDark, 0, -0.04, 0.20, 0.025);
    addBox(jaw, 0.12, 0.08, 0.22, matBloodFresh, 0, 0.02, 0.28, 0.02);
    // Rabid white foam blobs around mouth!
    addBox(jaw, 0.11, 0.08, 0.10, matFoam, -0.15, 0.0, 0.36, 0.03);
    addBox(jaw, 0.10, 0.13, 0.09, matFoam, 0.14, -0.05, 0.34, 0.03);
    addBox(jaw, 0.08, 0.16, 0.08, matFoam, -0.06, -0.10, 0.38, 0.025);

    // 4 gnarled muddy legs grounded flush at y = 0 (0.78 - 0.10 - 0.68 = 0)
    const buildLeg = (sx: 1 | -1, sz: number) => {
      const lj = new THREE.Group();
      lj.position.set(sx * 0.26, -0.10, sz);
      bodyPivot.add(lj);
      addBox(lj, 0.18, 0.58, 0.20, matFur, 0, -0.29, 0, 0.035);
      addBox(lj, 0.22, 0.12, 0.28, matFurDark, 0, -0.62, 0.04, 0.03);
      return lj;
    };
    const fl = buildLeg(1, 0.46);
    const fr = buildLeg(-1, 0.46);
    const bl = buildLeg(1, -0.46);
    const br = buildLeg(-1, -0.46);

    return {
      id: 'anjing',
      root,
      contactShadow,
      baseShadowScaleX: 1.18,
      baseShadowScaleZ: 1.45,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        const t = elapsed;
        if (pose === 'walk') {
          const g = t * 8.2;
          fl.rotation.x = damp(fl.rotation.x, Math.sin(g) * 0.62, 12, dt);
          br.rotation.x = damp(br.rotation.x, Math.sin(g) * 0.62, 12, dt);
          fr.rotation.x = damp(fr.rotation.x, -Math.sin(g) * 0.62, 12, dt);
          bl.rotation.x = damp(bl.rotation.x, -Math.sin(g) * 0.62, 12, dt);
          bodyPivot.position.y = damp(bodyPivot.position.y, 0.78 + Math.abs(Math.sin(g)) * 0.08, 12, dt);
          bodyPivot.rotation.x = damp(bodyPivot.rotation.x, Math.cos(g) * 0.08, 10, dt);
        } else if (pose === 'wave') {
          fl.rotation.x = damp(fl.rotation.x, -1.1 + Math.sin(t * 10) * 0.35, 12, dt);
          fr.rotation.x = damp(fr.rotation.x, -0.6, 10, dt);
          bl.rotation.x = damp(bl.rotation.x, 0.25, 10, dt);
          br.rotation.x = damp(br.rotation.x, 0.25, 10, dt);
          bodyPivot.rotation.x = damp(bodyPivot.rotation.x, -0.26, 8, dt);
          bodyPivot.position.y = damp(bodyPivot.position.y, 0.86, 8, dt);
        } else {
          fl.rotation.x = damp(fl.rotation.x, 0, 8, dt);
          fr.rotation.x = damp(fr.rotation.x, 0, 8, dt);
          bl.rotation.x = damp(bl.rotation.x, 0, 8, dt);
          br.rotation.x = damp(br.rotation.x, 0, 8, dt);
          bodyPivot.position.y = damp(bodyPivot.position.y, 0.78 + Math.sin(t * 5.2) * 0.02, 8, dt);
          bodyPivot.rotation.x = damp(bodyPivot.rotation.x, 0.04, 8, dt);
        }
        const pant = Math.sin(t * (talking ? 16 : 9)) * 0.16;
        jaw.rotation.x = damp(jaw.rotation.x, (expr === 'angry' ? 0.44 : 0.28) + Math.abs(pant), 14, dt);
        headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 11) * 0.05, 10, dt);
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 1.9) * 0.18, 6, dt);
        tail.rotation.y = Math.sin(t * 9.5) * 0.28;
      },
    };
  }

  // =========================================================================
  // 7. MONSTER MONYET KINGKONG GILA (Raksasa berotot, bulu hitam kotor, taring besar!)
  // =========================================================================
  function buildKingKong(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_KingKong';
    scene.add(root);
    const contactShadow = makeShadow(2.0, 1.75);

    const furTex = trackTex(
      makeGrimeTexture('#26201c', ['rgba(12,10,8,0.68)', 'rgba(66,46,32,0.48)', 'rgba(84,18,18,0.22)'], maxAniso, 9703, {
        blotchCount: 52,
        bottomMud: true,
        stripes: 'fur',
      }),
    );
    const chestTex = trackTex(
      makeGrimeTexture('#3e3530', ['rgba(20,16,14,0.52)', 'rgba(98,20,20,0.34)'], maxAniso, 9719, {
        blotchCount: 30,
        stripes: 'skin',
      }),
    );
    const matFur = trackMat(new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.94 }));
    const matFurDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.96 }));
    const matChest = trackMat(new THREE.MeshStandardMaterial({ map: chestTex, roughness: 0.84 }));
    const matScar = trackMat(new THREE.MeshStandardMaterial({ color: 0x802320, roughness: 0.65 }));

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.02, 0);
    root.add(hipsGroup);

    // Massive stout legs planted wide flush at y = 0 (1.02 - 0.10 - 0.92 = 0)
    const buildLeg = (side: 1 | -1) => {
      const lj = new THREE.Group();
      lj.position.set(side * 0.56, -0.10, -0.04);
      hipsGroup.add(lj);
      addBox(lj, 0.64, 0.72, 0.66, matFur, 0, -0.36, 0, 0.11);
      addBox(lj, 0.70, 0.24, 0.86, matFurDark, 0, -0.80, 0.12, 0.06);
      return lj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Colossal broad barrel torso hunched menacingly forward!
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.08, -0.06);
    hipsGroup.add(spineGroup);
    addBox(spineGroup, 1.98, 1.62, 1.18, matFur, 0, 0.84, 0.08, 0.22);
    // Shaggy bulging gorilla shoulders / hump
    addBox(spineGroup, 2.26, 0.72, 1.16, matFurDark, 0, 1.48, 0.02, 0.22);
    // Bare scarred leathery dark chest plate + huge diagonal battle scar!
    addBox(spineGroup, 1.24, 0.98, 0.16, matChest, 0, 0.86, 0.62, 0.09);
    addBox(spineGroup, 0.10, 0.88, 0.05, matScar, 0.12, 0.86, 0.71, 0.02, 0, 0, -0.52);
    addBox(spineGroup, 0.08, 0.44, 0.05, matScar, -0.22, 0.96, 0.71, 0.02, 0, 0, 0.42);

    // Terrifying snarling ape head + heavy brow ridge + fiery eyes + huge tusks!
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.68, 0.34);
    spineGroup.add(headGroup);
    addBox(headGroup, 1.18, 1.06, 1.06, matFur, 0, 0.46, 0, 0.16);
    // Heavy angry sloping gorilla crest & thick brow ridge
    addBox(headGroup, 0.94, 0.34, 0.86, matFurDark, 0, 0.98, -0.08, 0.14);
    addBox(headGroup, 1.06, 0.24, 0.30, matFurDark, 0, 0.68, 0.48, 0.05);
    // Scar across left eye
    addBox(headGroup, 0.07, 0.48, 0.05, matScar, 0.26, 0.56, 0.54, 0.01, 0, 0, -0.22);
    // Fiery crazed orange-red eyes
    addBox(headGroup, 0.18, 0.13, 0.06, matGlowAmber, -0.26, 0.54, 0.53, 0.02);
    addBox(headGroup, 0.18, 0.13, 0.06, matGlowAmber, 0.26, 0.54, 0.53, 0.02);
    // Wide flared ape snout & roaring maw with massive ivory tusks!
    addBox(headGroup, 0.76, 0.30, 0.34, matChest, 0, 0.30, 0.48, 0.07);
    addBox(headGroup, 0.14, 0.09, 0.06, matVoidBlack, -0.14, 0.35, 0.64, 0.02);
    addBox(headGroup, 0.14, 0.09, 0.06, matVoidBlack, 0.14, 0.35, 0.64, 0.02);
    const jaw = new THREE.Group();
    jaw.position.set(0, 0.14, 0.40);
    headGroup.add(jaw);
    addBox(jaw, 0.74, 0.34, 0.34, matBloodDark, 0, -0.08, 0.14, 0.05);
    // Huge sharp tusks/fangs!
    addBox(jaw, 0.10, 0.24, 0.10, matBone, -0.24, 0.06, 0.28, 0.02);
    addBox(jaw, 0.10, 0.24, 0.10, matBone, 0.24, 0.06, 0.28, 0.02);
    addBox(jaw, 0.08, 0.16, 0.08, matBone, -0.22, -0.14, 0.28, 0.02);
    addBox(jaw, 0.08, 0.16, 0.08, matBone, 0.22, -0.14, 0.28, 0.02);

    // Colossal knuckle-dragging giant arms!
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 1.24, 1.38, 0.06);
      spineGroup.add(sg);
      addBox(sg, 0.68, 1.05, 0.70, matFur, 0, -0.44, 0, 0.12);
      const eg = new THREE.Group();
      eg.position.set(0, -0.92, 0.04);
      sg.add(eg);
      addBox(eg, 0.76, 1.02, 0.78, matFurDark, 0, -0.44, 0, 0.12);
      // Giant bloody muddy smashing fists
      addBox(eg, 0.80, 0.56, 0.78, matChest, 0, -1.06, 0.04, 0.11);
      return { sg, eg };
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    return {
      id: 'kingkong',
      root,
      contactShadow,
      baseShadowScaleX: 2.0,
      baseShadowScaleZ: 1.75,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        const t = elapsed;
        if (pose === 'wave') {
          // Classic ferocious chest-pounding rage!
          const beat = t * 9.5;
          spineGroup.rotation.x = damp(spineGroup.rotation.x, -0.12, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -1.15, 10, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -1.15, 10, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, -0.58 + Math.sin(beat) * 0.25, 14, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, 0.58 + Math.sin(beat) * 0.25, 14, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.85, 12, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.85, 12, dt);
          jaw.rotation.x = damp(jaw.rotation.x, 0.45 + Math.abs(Math.sin(t * 7)) * 0.16, 12, dt);
        } else if (pose === 'walk') {
          const w = t * 3.4;
          hipsGroup.position.y = damp(hipsGroup.position.y, 1.02 + Math.abs(Math.sin(w)) * 0.10, 10, dt);
          legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.44, 10, dt);
          legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.44, 10, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.24, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.09, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.25 - Math.sin(w) * 0.45, 9, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.25 + Math.sin(w) * 0.45, 9, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.14, 9, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.14, 9, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.12, 9, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.12, 9, dt);
          jaw.rotation.x = damp(jaw.rotation.x, talking ? 0.38 : expr === 'angry' ? 0.42 : 0.18, 12, dt);
        } else {
          hipsGroup.position.y = damp(hipsGroup.position.y, 1.02 + Math.sin(t * 2.0) * 0.035, 8, dt);
          legL.rotation.x = damp(legL.rotation.x, 0, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.16 + Math.sin(t * 1.9) * 0.04, 6, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(t * 1.2) * 0.04, 6, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.18 + Math.sin(t * 1.6) * 0.06, 6, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.18 - Math.sin(t * 1.6) * 0.06, 6, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.18, 6, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.18, 6, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.12, 6, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.12, 6, dt);
          jaw.rotation.x = damp(
            jaw.rotation.x,
            talking ? 0.25 + Math.abs(Math.sin(t * 11)) * 0.32 : expr === 'angry' ? 0.42 : 0.12,
            12,
            dt,
          );
        }
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 0.9) * 0.18, 6, dt);
        headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 1.5) * 0.05, 6, dt);
      },
    };
  }

  // =========================================================================
  // 8. TUYUL (Anak bayi hantu kecil, lebih mungil dari Zezen)
  // =========================================================================
  function buildTuyul(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Seram_Tuyul';
    scene.add(root);
    const contactShadow = makeShadow(0.68, 0.68);

    const matSkin = trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(
          makeGrimeTexture('#b8c3b1', ['rgba(94,104,88,0.34)', 'rgba(66,76,62,0.28)'], maxAniso, 9801, {
            blotchCount: 28,
            stripes: 'skin',
          }),
        ),
        roughness: 0.72,
      }),
    );
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x8e9987, roughness: 0.78 }));
    const matDiaper = trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(
          makeGrimeTexture('#dad3c2', ['rgba(108,96,76,0.32)', 'rgba(78,70,56,0.24)'], maxAniso, 9811, {
            blotchCount: 26,
            stripes: 'cloth',
          }),
        ),
        roughness: 0.9,
      }),
    );
    const matDiaperBand = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a8373, roughness: 0.92 }));
    const matEyeWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9e0d5, roughness: 0.35 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ color: 0x202220, roughness: 0.95 }));

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 0.46, 0);
    root.add(hipsGroup);

    // Chubby short baby legs resting flush at y = 0 (0.46 - 0.46 = 0)
    const buildLeg = (side: 1 | -1) => {
      const lj = new THREE.Group();
      lj.position.set(side * 0.16, 0.0, 0);
      hipsGroup.add(lj);
      addBox(lj, 0.22, 0.22, 0.22, matSkin, 0, -0.11, 0, 0.06);
      addBox(lj, 0.19, 0.18, 0.19, matSkinDark, 0, -0.29, 0.01, 0.05);
      addBox(lj, 0.21, 0.10, 0.30, matSkin, 0, -0.41, 0.06, 0.04);
      return lj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Diaper / worn white baby shorts
    addBox(hipsGroup, 0.56, 0.24, 0.44, matDiaper, 0, 0.06, 0, 0.07);
    addBox(hipsGroup, 0.58, 0.06, 0.46, matDiaperBand, 0, 0.16, 0, 0.02);

    // Plump little baby torso
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.16, 0);
    hipsGroup.add(spineGroup);
    addBox(spineGroup, 0.52, 0.46, 0.38, matSkin, 0, 0.21, 0.02, 0.09);
    addBox(spineGroup, 0.42, 0.24, 0.16, matSkin, 0, 0.14, 0.18, 0.06); // baby belly
    addBox(spineGroup, 0.07, 0.06, 0.04, matSkinDark, 0, 0.12, 0.26, 0.015); // belly button

    // Stubby little baby arms
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.33, 0.34, 0.02);
      spineGroup.add(sg);
      addBox(sg, 0.16, 0.24, 0.16, matSkin, 0, -0.10, 0, 0.05);
      const eg = new THREE.Group();
      eg.position.set(0, -0.22, 0);
      sg.add(eg);
      addBox(eg, 0.14, 0.20, 0.14, matSkinDark, 0, -0.09, 0.01, 0.045);
      addBox(eg, 0.15, 0.12, 0.15, matSkin, 0, -0.21, 0.02, 0.04);
      return { sg, eg };
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    // Oversized bald baby head (height total: 0.46 + 0.16 + 0.42 + 0.76 = 1.80, smaller than Zezen ~2.5)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.42, 0.02);
    spineGroup.add(headGroup);
    addBox(headGroup, 0.80, 0.76, 0.76, matSkin, 0, 0.38, 0, 0.16);
    // Pointy little ears
    addBox(headGroup, 0.10, 0.20, 0.14, matSkinDark, -0.43, 0.34, 0, 0.03, 0, 0, 0.28);
    addBox(headGroup, 0.10, 0.20, 0.14, matSkinDark, 0.43, 0.34, 0, 0.03, 0, 0, -0.28);
    // Few wispy stray baby hairs
    addBox(headGroup, 0.06, 0.14, 0.06, matHair, -0.05, 0.79, 0.04, 0.02, 0, 0, 0.22);
    addBox(headGroup, 0.05, 0.11, 0.05, matHair, 0.06, 0.78, -0.02, 0.02, 0, 0, -0.28);
    // Huge eerie eyes + tiny glowing yellow pinpoint pupils
    [-0.19, 0.19].forEach((ex) => {
      addBox(headGroup, 0.25, 0.24, 0.06, matVoidBlack, ex, 0.39, 0.36, 0.03);
      addBox(headGroup, 0.19, 0.19, 0.05, matEyeWhite, ex, 0.39, 0.38, 0.025);
      addBox(headGroup, 0.13, 0.13, 0.05, matVoidBlack, ex, 0.38, 0.395, 0.02);
      addBox(headGroup, 0.05, 0.05, 0.04, matGlowYellow, ex, 0.39, 0.415, 0.01);
    });
    // Tiny nose & mischievous fanged grin
    addBox(headGroup, 0.09, 0.06, 0.05, matSkinDark, 0, 0.27, 0.38, 0.02);
    const mouth = addBox(headGroup, 0.34, 0.11, 0.06, matVoidBlack, 0, 0.16, 0.36, 0.02);
    addBox(headGroup, 0.055, 0.075, 0.04, matBone, -0.10, 0.18, 0.39, 0.01);
    addBox(headGroup, 0.055, 0.075, 0.04, matBone, 0.10, 0.18, 0.39, 0.01);

    return {
      id: 'tuyul',
      root,
      contactShadow,
      baseShadowScaleX: 0.68,
      baseShadowScaleZ: 0.68,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        const t = elapsed;
        if (pose === 'walk') {
          const w = t * 8.2;
          hipsGroup.position.y = damp(hipsGroup.position.y, 0.46 + Math.abs(Math.sin(w)) * 0.09, 12, dt);
          legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.68, 14, dt);
          legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.68, 14, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.26, 10, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.12, 10, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.65 - Math.sin(w) * 0.45, 12, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.65 + Math.sin(w) * 0.45, 12, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.35, 10, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.35, 10, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.45, 10, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.45, 10, dt);
        } else if (pose === 'wave') {
          const g = t * 7.5;
          hipsGroup.position.y = damp(hipsGroup.position.y, 0.44 + Math.abs(Math.sin(g)) * 0.06, 10, dt);
          legL.rotation.x = damp(legL.rotation.x, -0.18, 10, dt);
          legR.rotation.x = damp(legR.rotation.x, 0.18, 10, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.16, 10, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(g) * 0.14, 10, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -1.55 + Math.sin(g) * 0.28, 12, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -1.55 - Math.sin(g) * 0.28, 12, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.28, 10, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.28, 10, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.32, 10, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.32, 10, dt);
        } else {
          hipsGroup.position.y = damp(hipsGroup.position.y, 0.45 + Math.sin(t * 2.8) * 0.025, 8, dt);
          legL.rotation.x = damp(legL.rotation.x, -0.08, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0.08, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.14 + Math.sin(t * 2.2) * 0.04, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(t * 1.9) * 0.05, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.38 + Math.sin(t * 2.5) * 0.08, 8, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.38 - Math.sin(t * 2.5) * 0.08, 8, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.22, 8, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.22, 8, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.58, 8, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.58, 8, dt);
        }
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 1.65) * 0.34, 8, dt);
        headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 2.1) * 0.10, 8, dt);
        mouth.scale.y = damp(
          mouth.scale.y,
          talking ? 1.2 + Math.abs(Math.sin(t * 15)) * 1.1 : expr === 'surprised' ? 1.9 : expr === 'angry' ? 1.4 : 1.0,
          14,
          dt,
        );
      },
    };
  }

  // =========================================================================
  // 9. MAOP (Makhluk besar seram, bahu lebar, mata gede menyala, bertaring)
  // =========================================================================
  function buildMaop(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Seram_Maop';
    scene.add(root);
    const contactShadow = makeShadow(2.45, 2.05);

    const matHide = trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(
          makeGrimeTexture(
            '#2d242a',
            ['rgba(14,10,12,0.68)', 'rgba(72,40,46,0.42)', 'rgba(84,18,18,0.22)'],
            maxAniso,
            9901,
            { blotchCount: 52, bottomMud: true, stripes: 'fur' },
          ),
        ),
        roughness: 0.9,
      }),
    );
    const matHideDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x191318, roughness: 0.95 }));
    const matChest = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b353c, roughness: 0.84 }));
    const matLoin = trackMat(new THREE.MeshStandardMaterial({ color: 0x221b18, roughness: 0.96 }));
    const matEyeBig = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff4224,
        emissive: 0xd91f0b,
        emissiveIntensity: 2.15,
        roughness: 0.12,
      }),
    );
    const matEyeCore = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff07a,
        emissive: 0xffbe1f,
        emissiveIntensity: 2.4,
        roughness: 0.1,
      }),
    );
    const matMaw = trackMat(new THREE.MeshStandardMaterial({ color: 0x0d0608, roughness: 0.95 }));

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.48, 0);
    root.add(hipsGroup);

    // Massive monstrous legs grounded flush at y = 0 (1.48 - 1.48 = 0)
    const buildLeg = (side: 1 | -1) => {
      const lj = new THREE.Group();
      lj.position.set(side * 0.72, -0.06, 0);
      hipsGroup.add(lj);
      addBox(lj, 0.70, 0.84, 0.74, matHide, 0, -0.34, 0, 0.11);
      addBox(lj, 0.42, 0.24, 0.22, matHideDark, 0, -0.68, 0.34, 0.05);
      addBox(lj, 0.74, 0.68, 0.76, matHideDark, 0, -0.94, 0.02, 0.10);
      // Giant clawed feet resting flush at y = 0 (-0.06 - 1.42 = -1.48)
      addBox(lj, 0.84, 0.30, 1.12, matHide, 0, -1.27, 0.20, 0.07);
      [-0.24, 0, 0.24].forEach((cx) => {
        addBox(lj, 0.12, 0.14, 0.26, matBone, cx, -1.33, 0.82, 0.02, 0.24, 0, 0);
      });
      return lj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Tattered dark loincloth
    addBox(hipsGroup, 1.98, 0.56, 1.18, matHideDark, 0, 0.04, 0, 0.1);
    addBox(hipsGroup, 1.38, 0.62, 0.24, matLoin, 0, -0.18, 0.58, 0.04);
    addBox(hipsGroup, 1.28, 0.54, 0.22, matLoin, 0, -0.16, -0.58, 0.04);

    // Towering hulking hunched torso
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.12, -0.06);
    hipsGroup.add(spineGroup);
    addBox(spineGroup, 2.46, 1.88, 1.42, matHide, 0, 0.98, 0, 0.2);
    addBox(spineGroup, 1.84, 1.12, 0.38, matChest, 0, 1.16, 0.62, 0.12);
    // Hump & dorsal bone spikes
    addBox(spineGroup, 2.02, 0.82, 0.94, matHideDark, 0, 1.86, -0.34, 0.16);
    for (let si = 0; si < 4; si++) {
      addBox(
        spineGroup,
        0.22,
        0.38 - si * 0.04,
        0.26,
        matBone,
        0,
        1.98 - si * 0.36,
        -0.78 - (si === 0 ? 0.02 : 0),
        0.04,
        -0.45,
        0,
        0,
      );
    }

    // Long terrifying clawed arms
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 1.56, 1.62, 0.08);
      spineGroup.add(sg);
      addBox(sg, 0.94, 0.84, 0.92, matHideDark, 0, 0.12, 0, 0.16);
      addBox(sg, 0.22, 0.34, 0.22, matBone, side * 0.36, 0.56, 0, 0.04, 0, 0, side * -0.45);
      addBox(sg, 0.78, 1.18, 0.78, matHide, 0, -0.68, 0, 0.12);
      const eg = new THREE.Group();
      eg.position.set(0, -1.26, 0);
      sg.add(eg);
      addBox(eg, 0.86, 1.26, 0.86, matHideDark, 0, -0.58, 0.06, 0.13);
      addBox(eg, 0.78, 0.56, 0.74, matHide, 0, -1.30, 0.10, 0.11);
      [-0.22, 0, 0.22].forEach((cx) => {
        addBox(eg, 0.11, 0.42, 0.14, matBone, cx, -1.66, 0.28, 0.02, 0.38, 0, 0);
      });
      return { sg, eg };
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    // Huge scary head (total height ~4.95 units!) with GIANT glowing eyes & MASSIVE fangs
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.02, 0.42);
    spineGroup.add(headGroup);
    addBox(headGroup, 1.44, 1.24, 1.24, matHide, 0, 0.62, 0, 0.18);
    // Jagged dark skull crest & side horns
    addBox(headGroup, 1.16, 0.42, 0.94, matHideDark, 0, 1.24, -0.10, 0.12);
    addBox(headGroup, 0.24, 0.64, 0.24, matBone, -0.68, 1.22, 0.02, 0.05, 0.12, 0, 0.48);
    addBox(headGroup, 0.24, 0.64, 0.24, matBone, 0.68, 1.22, 0.02, 0.05, 0.12, 0, -0.48);
    // Heavy angry brow ridge
    addBox(headGroup, 1.38, 0.24, 0.34, matHideDark, 0, 0.98, 0.56, 0.06);

    // GIANT glowing scary eyes
    [-0.36, 0.36].forEach((ex) => {
      addBox(headGroup, 0.44, 0.40, 0.12, matVoidBlack, ex, 0.72, 0.58, 0.06);
      addBox(headGroup, 0.36, 0.32, 0.12, matEyeBig, ex, 0.72, 0.62, 0.05);
      addBox(headGroup, 0.17, 0.17, 0.08, matEyeCore, ex, 0.72, 0.67, 0.03);
    });

    // Upper mouth cavity & MASSIVE downward-curving upper fangs
    addBox(headGroup, 1.04, 0.30, 0.46, matMaw, 0, 0.32, 0.50, 0.05);
    addBox(headGroup, 0.15, 0.48, 0.15, matBone, -0.34, 0.16, 0.72, 0.03, 0.14, 0, 0.06);
    addBox(headGroup, 0.15, 0.48, 0.15, matBone, 0.34, 0.16, 0.72, 0.03, 0.14, 0, -0.06);
    [-0.18, 0, 0.18].forEach((tx) => {
      addBox(headGroup, 0.10, 0.18, 0.09, matBone, tx, 0.32, 0.70, 0.02);
    });

    // Articulated heavy lower jaw with MASSIVE upward tusks
    const jaw = new THREE.Group();
    jaw.position.set(0, 0.24, 0.38);
    headGroup.add(jaw);
    addBox(jaw, 1.12, 0.36, 0.76, matHideDark, 0, -0.14, 0.24, 0.07);
    addBox(jaw, 0.13, 0.38, 0.13, matBone, -0.38, 0.14, 0.54, 0.025, -0.12, 0, -0.08);
    addBox(jaw, 0.13, 0.38, 0.13, matBone, 0.38, 0.14, 0.54, 0.025, -0.12, 0, 0.08);
    [-0.20, 0, 0.20].forEach((tx) => {
      addBox(jaw, 0.09, 0.15, 0.08, matBone, tx, 0.08, 0.52, 0.02);
    });

    return {
      id: 'maop',
      root,
      contactShadow,
      baseShadowScaleX: 2.45,
      baseShadowScaleZ: 2.05,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose, expr, talking) {
        const t = elapsed;
        if (pose === 'wave') {
          hipsGroup.position.y = damp(hipsGroup.position.y, 1.44, 8, dt);
          legL.rotation.x = damp(legL.rotation.x, -0.16, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0.16, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, -0.10 + Math.sin(t * 5) * 0.04, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(t * 6) * 0.04, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -2.05 + Math.sin(t * 6) * 0.14, 10, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -2.05 - Math.sin(t * 6) * 0.14, 10, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.42, 10, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.42, 10, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.52, 10, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.52, 10, dt);
          jaw.rotation.x = damp(jaw.rotation.x, 0.56 + Math.abs(Math.sin(t * 7)) * 0.16, 12, dt);
        } else if (pose === 'walk') {
          const w = t * 2.9;
          hipsGroup.position.y = damp(hipsGroup.position.y, 1.48 + Math.abs(Math.sin(w)) * 0.14, 9, dt);
          legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.42, 9, dt);
          legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.42, 9, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.24, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.09, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.32 - Math.sin(w) * 0.42, 8, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.32 + Math.sin(w) * 0.42, 8, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.18, 8, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.18, 8, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.22, 8, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.22, 8, dt);
          jaw.rotation.x = damp(jaw.rotation.x, talking ? 0.42 : expr === 'angry' ? 0.48 : 0.22, 12, dt);
        } else {
          hipsGroup.position.y = damp(hipsGroup.position.y, 1.48 + Math.sin(t * 1.7) * 0.045, 7, dt);
          legL.rotation.x = damp(legL.rotation.x, 0, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.16 + Math.sin(t * 1.6) * 0.04, 6, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(t * 1.1) * 0.04, 6, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.24 + Math.sin(t * 1.5) * 0.07, 6, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.24 - Math.sin(t * 1.5) * 0.07, 6, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.22, 6, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.22, 6, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.20, 6, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.20, 6, dt);
          jaw.rotation.x = damp(
            jaw.rotation.x,
            talking ? 0.28 + Math.abs(Math.sin(t * 10)) * 0.34 : expr === 'angry' ? 0.48 : 0.18 + Math.sin(t * 1.7) * 0.06,
            12,
            dt,
          );
        }
        matEyeBig.emissiveIntensity = 1.9 + Math.sin(t * 3.8) * 0.35;
        matEyeCore.emissiveIntensity = 2.2 + Math.sin(t * 4.5) * 0.35;
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 0.8) * 0.18, 6, dt);
        headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 1.3) * 0.05, 6, dt);
      },
    };
  }

  const pocong = buildPocong();
  const kuntilanak = buildKuntilanak();
  const zombie = buildZombie();
  const suster = buildSuster();
  const alien = buildAlien();
  const anjing = buildAnjing();
  const kingkong = buildKingKong();
  const tuyul = buildTuyul();
  const maop = buildMaop();

  const rigs: HorrorRig[] = [
    pocong,
    kuntilanak,
    zombie,
    suster,
    alien,
    anjing,
    kingkong,
    tuyul,
    maop,
  ];
  const byId: Record<HorrorCharacterId, HorrorRig> = {
    pocong,
    kuntilanak,
    zombie,
    suster,
    alien,
    anjing,
    kingkong,
    tuyul,
    maop,
  };

  return {
    rigs,
    byId,
    setShadowOpacity(opacity: number) {
      shadowMats.forEach((m) => {
        m.opacity = opacity;
      });
    },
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
