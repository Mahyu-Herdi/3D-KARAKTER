import * as THREE from 'three';
import type { ProceduralSurfaceMapSet } from '../../rendering/proceduralMaps';
import {
  createConformalTorsoPanelGeometry,
  createContouredLimbGeometry,
  createDomeSleeveGeometry,
  createDrapedTrouserGeometry,
  createHairCapGeometry,
  createSculptedHairLockGeometry,
  createSculptedHeadGeometry,
  createTailoredCollarGeometry,
  createTorsoLoftGeometry,
  makeHeadEvaluator,
  type LimbRing,
  type TorsoLevel,
} from '../shared/smoothHelpers';
import { getNeutralMicroMap } from '../shared/castSharedHelpers';
import type { Expression, HorrorCharacterId, Pose } from '../../types';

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
 * Generates smooth organic weathered textures for horror characters
 * (mud gradients, blood splatters, decay mottling, soft fur strands, cloth weave).
 */
function makeGrimeTexture(
  baseHex: string,
  stainColors: string[],
  maxAniso: number,
  seed: number,
  options?: {
    size?: number;
    blotchCount?: number;
    bottomMud?: boolean;
    dripColor?: string;
    stripes?: 'fur' | 'cloth' | 'skin';
  },
): THREE.CanvasTexture {
  const size = options?.size ?? 256;
  const blotchCount = options?.blotchCount ?? 46;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeRng(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Soft organic mottling
    for (let i = 0; i < 64; i++) {
      const mx = rng() * size;
      const my = rng() * size;
      const mr = size * (0.06 + rng() * 0.16);
      const light = rng() > 0.5;
      const g = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      g.addColorStop(0, light ? 'rgba(255,248,225,0.06)' : 'rgba(12,10,8,0.09)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine material grain
    if (options?.stripes === 'fur') {
      for (let i = 0; i < 240; i++) {
        const fx = rng() * size;
        const fy = rng() * size;
        const fh = 10 + rng() * 28;
        ctx.strokeStyle =
          rng() > 0.45
            ? 'rgba(0,0,0,0.22)'
            : stainColors[Math.floor(rng() * stainColors.length)] || 'rgba(70,50,35,0.22)';
        ctx.lineWidth = 1.2 + rng() * 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(fx + (rng() - 0.5) * 6, fy + fh * 0.5, fx + (rng() - 0.5) * 4, fy + fh);
        ctx.stroke();
      }
    } else if (options?.stripes === 'cloth') {
      ctx.strokeStyle = 'rgba(0,0,0,0.04)';
      ctx.lineWidth = 1;
      for (let y = 0; y < size; y += 3) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
    }

    // Dirty organic blotches & rotting patches
    for (let i = 0; i < blotchCount; i++) {
      const bx = rng() * size;
      const by = rng() * size;
      const r = 8 + rng() * (size * 0.16);
      const col = stainColors[Math.floor(rng() * stainColors.length)];
      const grad = ctx.createRadialGradient(bx, by, 1, bx, by, r);
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mud creeping smoothly up from bottom hem
    if (options?.bottomMud) {
      const grad = ctx.createLinearGradient(0, size * 0.44, 0, size);
      grad.addColorStop(0, 'rgba(42,32,22,0)');
      grad.addColorStop(0.65, 'rgba(46,34,21,0.48)');
      grad.addColorStop(1, 'rgba(28,20,13,0.86)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, size * 0.44, size, size * 0.56);
    }

    // Organic curved blood/slime drips from top
    if (options?.dripColor) {
      ctx.fillStyle = options.dripColor;
      ctx.strokeStyle = options.dripColor;
      ctx.lineCap = 'round';
      const drips = 8 + Math.floor(rng() * 6);
      for (let i = 0; i < drips; i++) {
        const dx = rng() * size;
        const dw = 2 + rng() * 4.5;
        const dh = 14 + rng() * (size * 0.34);
        ctx.lineWidth = dw;
        ctx.beginPath();
        ctx.moveTo(dx, 0);
        ctx.quadraticCurveTo(dx + (rng() - 0.5) * 6, dh * 0.6, dx, dh);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(dx, dh, dw * 0.72, 0, Math.PI * 2);
        ctx.fill();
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
  surfaceMaps: ProceduralSurfaceMapSet,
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

  const makeSurfaceMat = (
    opts: {
      map?: THREE.Texture;
      color?: number;
      roughness?: number;
      style?: 'fabric' | 'skin' | 'hair' | 'rubber';
      sheen?: number;
      sheenColor?: number;
      clearcoat?: number;
    },
  ) => {
    const style = opts.style ?? 'fabric';
    const entry = surfaceMaps[style];
    const scale = style === 'hair' ? 0.28 : style === 'skin' ? 0.11 : style === 'rubber' ? 0.18 : 0.22;
    const resolvedMap =
      opts.map ??
      (style !== 'rubber'
        ? getNeutralMicroMap(style === 'fabric' ? 'cotton' : style, style === 'skin' ? 2 : 3, style === 'hair' ? 2 : 3)
        : undefined);
    return trackMat(
      new THREE.MeshPhysicalMaterial({
        ...(resolvedMap ? { map: resolvedMap } : {}),
        color: opts.color ?? 0xffffff,
        normalMap: entry.normalMap,
        normalScale: new THREE.Vector2(scale, scale),
        roughnessMap: entry.roughnessMap,
        roughness: opts.roughness ?? (style === 'rubber' ? 0.72 : 0.9),
        metalness: 0.0,
        sheen: opts.sheen ?? (style === 'rubber' ? 0 : style === 'hair' ? 0.2 : 0.16),
        sheenColor: new THREE.Color(opts.sheenColor ?? (opts.color ?? 0xd8d8d8)),
        sheenRoughness: 0.86,
        clearcoat: opts.clearcoat ?? 0,
        clearcoatRoughness: 0.55,
        flatShading: false,
        envMapIntensity: 0.36,
      }),
    );
  };

  const damp = THREE.MathUtils.damp;

  // Shared creepy smooth materials
  const matVoidBlack = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x090808, roughness: 0.94, flatShading: false }),
  );
  const matBloodDark = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x4f0e0e,
      roughness: 0.38,
      clearcoat: 0.72,
      clearcoatRoughness: 0.25,
      flatShading: false,
    }),
  );
  const matBloodFresh = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7d1414,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.96,
      clearcoatRoughness: 0.12,
      flatShading: false,
    }),
  );
  const matBone = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd0c6a5,
      roughness: 0.56,
      clearcoat: 0.18,
      flatShading: false,
    }),
  );
  const matGlowRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2d24,
      emissive: 0xdd1810,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      flatShading: false,
    }),
  );
  const matGlowYellow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6e07a,
      emissive: 0x998c1e,
      emissiveIntensity: 1.05,
      roughness: 0.22,
      flatShading: false,
    }),
  );
  const matGlowGreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x75ff52,
      emissive: 0x40cc22,
      emissiveIntensity: 1.2,
      roughness: 0.2,
      flatShading: false,
    }),
  );
  const matGlowAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff6f1c,
      emissive: 0xc94206,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      flatShading: false,
    }),
  );

  // Helper: smooth curved bone fang / horn / claw
  const addCurvedFang = (
    parent: THREE.Object3D,
    basePos: [number, number, number],
    midOffset: [number, number, number],
    tipOffset: [number, number, number],
    radiusBase: number,
    mat: THREE.Material,
  ) => {
    const p0 = new THREE.Vector3(...basePos);
    const p1 = p0.clone().add(new THREE.Vector3(...midOffset));
    const p2 = p0.clone().add(new THREE.Vector3(...tipOffset));
    const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const segs = 14;
    const radSegs = 10;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const frames = curve.computeFrenetFrames(segs, false);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = curve.getPoint(t);
      const r = radiusBase * Math.pow(Math.max(0.02, 1 - t), 0.78);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radSegs; j++) {
        const a = (j / radSegs) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const nx = ca * N.x + sa * B.x;
        const ny = ca * N.y + sa * B.y;
        const nz = ca * N.z + sa * B.z;
        positions.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
        normals.push(nx, ny, nz);
        uvs.push(j / radSegs, t);
      }
    }
    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < radSegs; j++) {
        const a = i * (radSegs + 1) + j;
        const b = a + 1;
        const c = a + radSegs + 1;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Helper: gathered kafan shroud geometry with pinch pleats around rope bindings
  const createPinchedShroudGeometry = (
    rings: LimbRing[],
    pinchYs: number[],
    segs = 36,
    seed = 1.1,
  ): THREE.BufferGeometry => {
    const geo = createDrapedTrouserGeometry(rings, segs, {
      creaseAmp: 0.0085,
      cuffFold: false,
      cuffFlare: 0,
      seed,
    });
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const rHoriz = Math.hypot(x, z);
      if (rHoriz < 0.005) continue;
      const ang = Math.atan2(z, x);
      let pleat = 0;
      for (const py of pinchYs) {
        const dy = y - py;
        const w = Math.exp(-(dy * dy) / 0.018);
        pleat += Math.cos(ang * 9 + seed + dy * 4) * 0.012 * w;
      }
      const nx = x / rHoriz;
      const nz = z / rHoriz;
      pos.setXYZ(i, x + nx * pleat, y, z + nz * pleat);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // Helper: braided rope ring + center knot for Pocong
  const addRopeBinding = (
    parent: THREE.Object3D,
    y: number,
    rx: number,
    rz: number,
    knotZ: number,
    mat: THREE.Material,
  ) => {
    [-0.012, 0.012].forEach((dy, idx) => {
      const ringGeo = trackGeo(new THREE.TorusGeometry(rx, 0.017, 10, 32));
      ringGeo.rotateX(Math.PI / 2);
      ringGeo.scale(1, 1, rz / rx);
      const ring = new THREE.Mesh(ringGeo, mat);
      ring.position.set(0, y + dy, 0);
      ring.rotation.z = idx === 0 ? 0.025 : -0.022;
      ring.castShadow = true;
      parent.add(ring);
    });

    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 14, 10)), mat);
    knot.scale.set(1.15, 0.82, 0.85);
    knot.position.set(0, y, knotZ);
    parent.add(knot);

    ([-1, 1] as const).forEach((s) => {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, y, knotZ),
        new THREE.Vector3(s * 0.072, y - 0.042, knotZ + 0.028),
        new THREE.Vector3(s * 0.105, y - 0.105, knotZ + 0.008),
      ]);
      const tail = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(c, 10, 0.014, 8, false)), mat);
      parent.add(tail);
    });
  };

  // =========================================================================
  // 1. POCONG (Kain kafan lembut berlumpur tanah kuburan, tali pocong, kapas)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildPocong(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Pocong';
    scene.add(root);
    const contactShadow = makeShadow(0.88, 0.88);

    const kafanTex = trackTex(
      makeGrimeTexture(
        '#c8c1a7',
        ['rgba(78,63,43,0.48)', 'rgba(54,48,36,0.42)', 'rgba(92,82,58,0.4)'],
        maxAniso,
        9101,
        { blotchCount: 48, bottomMud: true, stripes: 'cloth' },
      ),
    );
    const kafanFaceTex = trackTex(
      makeGrimeTexture('#8b9082', ['rgba(48,44,36,0.52)', 'rgba(66,42,32,0.42)'], maxAniso, 9109, {
        blotchCount: 32,
        stripes: 'skin',
      }),
    );
    const matKafan = makeSurfaceMat({ map: kafanTex, roughness: 0.92, style: 'fabric', sheen: 0.18 });
    const matKafanDark = makeSurfaceMat({ color: 0x7f755d, roughness: 0.95, style: 'fabric' });
    const matRope = makeSurfaceMat({ color: 0x5c4f3b, roughness: 0.96, style: 'fabric' });
    const matFace = makeSurfaceMat({ map: kafanFaceTex, roughness: 0.78, style: 'skin' });
    const matCotton = makeSurfaceMat({ color: 0xded9ca, roughness: 0.95, style: 'fabric' });

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Lower bound legs wrapped tightly in pinched & pleated kafan silhouette (grounded flush at y = 0)
    const lowerShroudGeo = trackGeo(
      createPinchedShroudGeometry(
        [
          { y: 0.0, rx: 0.31, rz: 0.23 },
          { y: 0.11, rx: 0.35, rz: 0.25 },
          { y: 0.22, rx: 0.27, rz: 0.2 }, // ankle tie pinch
          { y: 0.46, rx: 0.38, rz: 0.26 },
          { y: 0.72, rx: 0.3, rz: 0.21 }, // knee tie pinch
          { y: 0.88, rx: 0.41, rz: 0.27 },
        ],
        [0.22, 0.72],
        38,
        1.4,
      ),
    );
    const lowerShroud = new THREE.Mesh(lowerShroudGeo, matKafan);
    lowerShroud.castShadow = true;
    lowerShroud.receiveShadow = true;
    bodyPivot.add(lowerShroud);

    // Mud-caked ankle & knee rope bindings
    addRopeBinding(bodyPivot, 0.22, 0.272, 0.202, 0.208, matRope);
    addRopeBinding(bodyPivot, 0.72, 0.302, 0.212, 0.218, matRope);

    // Upper wrapped torso (arms bound tightly inside cocoon with gathered folds)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.88, 0);
    bodyPivot.add(torsoGroup);

    const upperShroudGeo = trackGeo(
      createPinchedShroudGeometry(
        [
          { y: 0.0, rx: 0.41, rz: 0.27 },
          { y: 0.1, rx: 0.36, rz: 0.24 }, // waist rope pinch
          { y: 0.42, rx: 0.51, rz: 0.3 }, // bound elbows bulging slightly
          { y: 0.76, rx: 0.48, rz: 0.28 },
          { y: 0.96, rx: 0.27, rz: 0.21 }, // neck pinch
          { y: 1.04, rx: 0.28, rz: 0.22 },
        ],
        [0.1, 0.96],
        38,
        2.7,
      ),
    );
    const upperShroud = new THREE.Mesh(upperShroudGeo, matKafan);
    upperShroud.castShadow = true;
    upperShroud.receiveShadow = true;
    torsoGroup.add(upperShroud);

    addRopeBinding(torsoGroup, 0.1, 0.362, 0.242, 0.248, matRope);
    addRopeBinding(torsoGroup, 0.97, 0.272, 0.212, 0.218, matRope);

    // Head cocooned tightly inside dirty creased kafan
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.02, 0);
    torsoGroup.add(headGroup);

    const hoodGeo = trackGeo(new THREE.SphereGeometry(0.47, 36, 28));
    hoodGeo.scale(0.96, 1.05, 0.94);
    const hoodPos = hoodGeo.attributes.position;
    for (let i = 0; i < hoodPos.count; i++) {
      const hx = hoodPos.getX(i);
      const hy = hoodPos.getY(i);
      const hz = hoodPos.getZ(i);
      if (hy > 0.15) {
        const ang = Math.atan2(hz, hx);
        const topW = THREE.MathUtils.smoothstep(hy, 0.15, 0.46);
        const pleat = Math.cos(ang * 8 + hy * 4) * 0.011 * topW;
        const rh = Math.hypot(hx, hz) || 1;
        hoodPos.setXYZ(i, hx + (hx / rh) * pleat, hy, hz + (hz / rh) * pleat);
      }
    }
    hoodGeo.computeVertexNormals();
    const hood = new THREE.Mesh(hoodGeo, matKafan);
    hood.position.set(0, 0.46, -0.02);
    hood.castShadow = true;
    hood.receiveShadow = true;
    headGroup.add(hood);

    // Sculpted sunken face exposed through kafan opening
    const evalPocongFace = makeHeadEvaluator({ scaleX: 0.84, scaleY: 1.02, scaleZ: 0.92, chinTaper: 0.32 });
    const faceGeo = trackGeo(createSculptedHeadGeometry(evalPocongFace, 0.39, 32, 24));
    const faceMesh = new THREE.Mesh(faceGeo, matFace);
    faceMesh.position.set(0, 0.44, 0.1);
    faceMesh.castShadow = true;
    headGroup.add(faceMesh);

    // Deep hollow black eye sockets + tiny eerie glowing pinpricks
    ([-1, 1] as const).forEach((s) => {
      const socket = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 18, 14)), matVoidBlack);
      socket.scale.set(1.0, 1.06, 0.48);
      socket.position.set(s * 0.14, 0.49, 0.415);
      headGroup.add(socket);

      const glow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 12, 10)), matGlowYellow);
      glow.position.set(s * 0.14, 0.485, 0.455);
      headGroup.add(glow);
    });

    // Hollow nasal cavity + cotton nostril plugs (kapas pocong)
    const noseHollow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 14, 10)), matVoidBlack);
    noseHollow.scale.set(0.95, 1.15, 0.5);
    noseHollow.position.set(0, 0.36, 0.44);
    headGroup.add(noseHollow);

    ([-1, 1] as const).forEach((s) => {
      const cotton = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.024, 0.032, 6, 10)), matCotton);
      cotton.position.set(s * 0.044, 0.325, 0.458);
      cotton.rotation.set(0.35, 0, s * -0.25);
      headGroup.add(cotton);
    });

    // Grim rotting open mouth
    const mouth = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.045, 0.16, 8, 12)), matVoidBlack);
    mouth.rotation.z = Math.PI / 2;
    mouth.scale.set(1, 1, 0.55);
    mouth.position.set(0, 0.21, 0.425);
    headGroup.add(mouth);

    // Top tied kafan knot + bunched fluted cloth tuft (gathered fabric instead of toy cones)
    addRopeBinding(headGroup, 0.92, 0.21, 0.2, 0.2, matRope);

    const makeTuftGeo = (h: number, rTop: number, seed: number) =>
      trackGeo(
        createDrapedTrouserGeometry(
          [
            { y: 0.0, rx: 0.075, rz: 0.068 },
            { y: h * 0.32, rx: rTop * 0.85, rz: rTop * 0.62, zOff: -0.01 },
            { y: h * 0.72, rx: rTop, rz: rTop * 0.7, zOff: -0.025 },
            { y: h, rx: rTop * 0.68, rz: rTop * 0.45, zOff: -0.045 },
          ],
          22,
          { creaseAmp: 0.022, cuffFold: false, jaggedBottom: false, seed },
        ),
      );

    const tuftL = new THREE.Mesh(makeTuftGeo(0.34, 0.135, 1.3), matKafan);
    tuftL.position.set(-0.07, 0.91, -0.01);
    tuftL.rotation.z = 0.24;
    tuftL.castShadow = true;
    headGroup.add(tuftL);

    const tuftR = new THREE.Mesh(makeTuftGeo(0.38, 0.128, 3.7), matKafan);
    tuftR.position.set(0.075, 0.91, 0.01);
    tuftR.rotation.z = -0.22;
    tuftR.castShadow = true;
    headGroup.add(tuftR);

    const tuftBack = new THREE.Mesh(makeTuftGeo(0.28, 0.115, 5.4), matKafanDark);
    tuftBack.position.set(0, 0.9, -0.06);
    tuftBack.rotation.x = -0.3;
    headGroup.add(tuftBack);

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

        const twitch = Math.sin(elapsed * 13.0) > 0.92 ? 0.16 : 0;
        headGroup.rotation.z = damp(
          headGroup.rotation.z,
          (expr === 'angry' ? -0.14 : expr === 'surprised' ? 0.12 : 0.05) + twitch,
          14,
          dt,
        );
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(elapsed * 1.1) * 0.16, 6, dt);
        const talkH = talking
          ? 0.9 + Math.abs(Math.sin(elapsed * 14)) * 1.4
          : expr === 'surprised'
            ? 1.8
            : expr === 'angry'
              ? 1.35
              : 1.0;
        mouth.scale.x = damp(mouth.scale.x, talkH, 16, dt); // mouth rotated Z = PI/2 so local X = world Y

        const sScale = Math.max(0.58, 0.88 - hopY * 0.42);
        contactShadow.scale.set(sScale, sScale, 1);
      },
    };
  }

  // =========================================================================
  // 2. KUNTILANAK (Gaun putih dekil melayang, rambut panjang kusut, cakar)
  // =========================================================================
  function buildKuntilanak(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Kuntilanak';
    scene.add(root);
    const contactShadow = makeShadow(0.95, 0.95);

    const dressTex = trackTex(
      makeGrimeTexture(
        '#cbc9c0',
        ['rgba(58,48,38,0.5)', 'rgba(84,18,18,0.42)', 'rgba(42,38,32,0.45)'],
        maxAniso,
        9203,
        { blotchCount: 50, bottomMud: true, dripColor: 'rgba(80,14,14,0.38)', stripes: 'cloth' },
      ),
    );
    const hairTex = trackTex(
      makeGrimeTexture('#111011', ['rgba(30,26,24,0.6)', 'rgba(8,7,8,0.75)'], maxAniso, 9221, {
        blotchCount: 24,
        stripes: 'fur',
      }),
    );
    const skinTex = trackTex(
      makeGrimeTexture('#b4bcc0', ['rgba(56,60,64,0.42)', 'rgba(86,28,28,0.28)'], maxAniso, 9239, {
        blotchCount: 26,
        stripes: 'skin',
      }),
    );
    const matDress = makeSurfaceMat({ map: dressTex, roughness: 0.9, style: 'fabric', sheen: 0.16 });
    const matDressMud = makeSurfaceMat({ color: 0x4b4238, roughness: 0.95, style: 'fabric' });
    const matHair = makeSurfaceMat({ map: hairTex, roughness: 0.68, style: 'hair', sheen: 0.08 });
    const matSkin = makeSurfaceMat({ map: skinTex, roughness: 0.68, style: 'skin', sheen: 0.18 });

    const floatPivot = new THREE.Group();
    root.add(floatPivot);

    // Long flowing tattered gown with deep vertical drapery folds hovering above ground
    const skirtGeo = trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: 0.16, rx: 0.58, rz: 0.4 },
          { y: 0.34, rx: 0.54, rz: 0.36 },
          { y: 0.58, rx: 0.48, rz: 0.32 },
          { y: 0.92, rx: 0.42, rz: 0.27 },
          { y: 1.32, rx: 0.34, rz: 0.22 },
        ],
        40,
        { creaseAmp: 0.015, cuffFold: false, jaggedBottom: true, seed: 4.1 },
      ),
    );
    const skirt = new THREE.Mesh(skirtGeo, matDress);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    floatPivot.add(skirt);

    // Layered muddy tattered underskirt & swaying cloth strips around hem
    const innerTatterGeo = trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: 0.09, rx: 0.55, rz: 0.37 },
          { y: 0.28, rx: 0.51, rz: 0.34 },
          { y: 0.46, rx: 0.46, rz: 0.31 },
        ],
        34,
        { creaseAmp: 0.019, cuffFold: false, jaggedBottom: true, seed: 9.7 },
      ),
    );
    const innerTatter = new THREE.Mesh(innerTatterGeo, matDressMud);
    innerTatter.castShadow = true;
    floatPivot.add(innerTatter);

    // Slender haunted torso with draped gown folds & scoop neckline
    const KUNTI_TORSO: readonly TorsoLevel[] = [
      [0.0, 0.34, 0.21, 2.2, 0],
      [0.24, 0.31, 0.19, 2.15, 0.01],
      [0.52, 0.38, 0.22, 2.1, 0.005],
      [0.74, 0.39, 0.21, 2.05, -0.005],
      [0.84, 0.24, 0.15, 2.0, -0.008],
      [0.88, 0.14, 0.12, 1.98, -0.005],
    ];
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.3, 0);
    floatPivot.add(torsoGroup);

    const torsoMesh = new THREE.Mesh(
      trackGeo(
        createTorsoLoftGeometry(KUNTI_TORSO, 36, {
          kind: 'gown',
          foldAmp: 0.0085,
          collarDip: 0.02,
          hemLip: false,
        }),
      ),
      matDress,
    );
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    torsoGroup.add(torsoMesh);

    const kuntiCollar = new THREE.Mesh(
      trackGeo(
        createTailoredCollarGeometry({
          style: 'scoop',
          rx: 0.148,
          rz: 0.125,
          dipFront: 0.028,
          height: 0.018,
          thickness: 0.006,
          zOff: -0.005,
        }),
      ),
      matDressMud,
    );
    kuntiCollar.position.y = 0.87;
    torsoGroup.add(kuntiCollar);

    // Conformal chest blood stains adhering cleanly to torso curvature
    const stain1 = new THREE.Mesh(
      trackGeo(createConformalTorsoPanelGeometry(KUNTI_TORSO, 0.14, 0.18, 0.46, true, 0.005, 12, 12, -0.08)),
      matBloodDark,
    );
    stain1.position.set(-0.08, 0.46, 0);
    torsoGroup.add(stain1);

    const stain2 = new THREE.Mesh(
      trackGeo(createConformalTorsoPanelGeometry(KUNTI_TORSO, 0.08, 0.11, 0.28, true, 0.006, 8, 8, 0.11)),
      matBloodFresh,
    );
    stain2.position.set(0.11, 0.28, 0);
    torsoGroup.add(stain2);

    // Slender neck
    const neckMesh = new THREE.Mesh(
      trackGeo(
        createContouredLimbGeometry(
          [
            { y: 0.84, rx: 0.125, rz: 0.11 },
            { y: 0.96, rx: 0.105, rz: 0.1 },
            { y: 1.06, rx: 0.105, rz: 0.1 },
          ],
          20,
        ),
      ),
      matSkin,
    );
    neckMesh.castShadow = true;
    torsoGroup.add(neckMesh);

    // Head with eerie sculpted face & cascading tangled black hair
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.02, 0);
    torsoGroup.add(headGroup);

    const evalKuntiHead = makeHeadEvaluator({ scaleX: 0.8, scaleY: 1.05, scaleZ: 0.92, chinTaper: 0.34 });
    const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalKuntiHead, 0.39, 36, 28)), matSkin);
    headMesh.position.set(0, 0.43, 0);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    // Hollow dark circles & glowing crimson eyes
    ([-1, 1] as const).forEach((s) => {
      const socket = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 18, 14)), matVoidBlack);
      socket.scale.set(1.06, 0.95, 0.45);
      socket.position.set(s * 0.145, 0.46, 0.325);
      headGroup.add(socket);

      const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 14, 10)), matGlowRed);
      iris.scale.set(1.1, 0.85, 0.7);
      iris.position.set(s * 0.145, 0.46, 0.358);
      headGroup.add(iris);
    });

    // Creepy bloody wide smile
    const mouth = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.042, 0.22, 8, 14)), matVoidBlack);
    mouth.rotation.z = Math.PI / 2;
    mouth.scale.set(1, 1, 0.55);
    mouth.position.set(0, 0.22, 0.325);
    headGroup.add(mouth);

    addCurvedFang(headGroup, [-0.12, 0.19, 0.335], [-0.01, -0.07, 0.01], [-0.02, -0.14, 0], 0.022, matBloodDark);
    addCurvedFang(headGroup, [0.11, 0.2, 0.335], [0.01, -0.06, 0.01], [0.01, -0.11, 0], 0.018, matBloodFresh);

    // Tangled black hair cap + flowing waist-length back sheet + stray locks
    const hairGroup = new THREE.Group();
    hairGroup.position.set(0, 0.43, 0);
    headGroup.add(hairGroup);

    const hairCap = new THREE.Mesh(
      trackGeo(
        createHairCapGeometry(evalKuntiHead, 0.39, {
          frontLineNy: 0.48,
          backLineNy: -0.45,
          thickness: 0.022,
          overEarLift: 0.08,
          crownVertexShade: false,
        }),
      ),
      matHair,
    );
    hairCap.castShadow = true;
    hairGroup.add(hairCap);

    // Cascading long hair curtain behind her back
    const backCurtainGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -1.65, rx: 0.48, rz: 0.09, zOff: -0.34 },
          { y: -1.05, rx: 0.5, rz: 0.11, zOff: -0.36 },
          { y: -0.45, rx: 0.47, rz: 0.12, zOff: -0.35 },
          { y: 0.15, rx: 0.42, rz: 0.14, zOff: -0.3 },
        ],
        28,
      ),
    );
    const backCurtain = new THREE.Mesh(backCurtainGeo, matHair);
    backCurtain.castShadow = true;
    hairGroup.add(backCurtain);

    // Messy stray locks framing & crossing her face
    const faceLocks = [
      [
        new THREE.Vector3(-0.3, 0.24, 0.16),
        new THREE.Vector3(-0.33, 0.02, 0.28),
        new THREE.Vector3(-0.31, -0.34, 0.27),
        new THREE.Vector3(-0.26, -0.64, 0.22),
      ],
      [
        new THREE.Vector3(0.3, 0.26, 0.16),
        new THREE.Vector3(0.34, 0.04, 0.27),
        new THREE.Vector3(0.31, -0.28, 0.26),
        new THREE.Vector3(0.28, -0.58, 0.21),
      ],
      [
        new THREE.Vector3(-0.08, 0.34, 0.24),
        new THREE.Vector3(-0.05, 0.18, 0.36),
        new THREE.Vector3(-0.02, -0.02, 0.365),
      ],
    ];
    for (const pts of faceLocks) {
      const lockMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.036, 8, false)),
        matHair,
      );
      lockMesh.castShadow = true;
      hairGroup.add(lockMesh);
    }

    // Thin bony outstretched pale arms with draped frayed sleeves & dark claws
    const sleeveGeo = trackGeo(
      createDomeSleeveGeometry(0.46, 0.105, 0.11, 0.125, 0.13, 0.08, 26, {
        cuffFold: false,
        creaseAmp: 0.0055,
        jagged: true,
        seed: 4.2,
      }),
    );
    const forearmGeo = trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: -0.38, rx: 0.072, rz: 0.068 },
          { y: -0.18, rx: 0.086, rz: 0.082 },
          { y: 0.02, rx: 0.098, rz: 0.098 },
        ],
        22,
        { creaseAmp: 0.0042, cuffFold: false, jaggedBottom: true, seed: 2.3 },
      ),
    );
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.42, 0.72, 0);
      torsoGroup.add(sg);

      const sleeve = new THREE.Mesh(sleeveGeo, matDress);
      sleeve.rotation.z = side * 0.1;
      sleeve.castShadow = true;
      sg.add(sleeve);

      const forearm = new THREE.Mesh(forearmGeo, matDressMud);
      forearm.position.set(side * 0.04, -0.42, 0);
      forearm.castShadow = true;
      sg.add(forearm);

      const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 16, 12)), matSkin);
      hand.scale.set(0.85, 1.35, 0.65);
      hand.position.set(side * 0.04, -0.84, 0.01);
      sg.add(hand);

      for (let f = -1; f <= 1; f++) {
        addCurvedFang(
          sg,
          [side * 0.04 + f * 0.038, -0.92, 0.02],
          [f * 0.01, -0.08, 0.04],
          [f * 0.015, -0.16, 0.07],
          0.015,
          matVoidBlack,
        );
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

        const targetArmX =
          pose === 'walk' ? -1.25 : pose === 'wave' ? -1.55 : -0.82 + Math.sin(elapsed * 1.7) * 0.1;
        armL.rotation.x = damp(armL.rotation.x, targetArmX + (pose === 'wave' ? Math.sin(elapsed * 6) * 0.2 : 0), 7, dt);
        armR.rotation.x = damp(armR.rotation.x, pose === 'wave' ? -0.45 : targetArmX, 7, dt);
        armL.rotation.z = damp(armL.rotation.z, pose === 'wave' ? 0.35 + Math.sin(elapsed * 7) * 0.25 : 0.08, 7, dt);

        const jerk = Math.sin(elapsed * 11.3) > 0.93 ? -0.34 : 0.24;
        headGroup.rotation.z = damp(headGroup.rotation.z, jerk + Math.sin(elapsed * 1.4) * 0.08, 12, dt);
        headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(elapsed * 0.9) * 0.14, 6, dt);
        mouth.scale.x = damp(
          mouth.scale.x,
          talking ? 1.0 + Math.abs(Math.sin(elapsed * 12)) * 1.6 : expr === 'angry' ? 1.6 : 1.0,
          14,
          dt,
        );

        const sc = Math.max(0.6, 0.95 - hover * 0.45);
        contactShadow.scale.set(sc, sc, 1);
      },
    };
  }

  // =========================================================================
  // 3. ZOMBIE (Busuk hijau kotor, tulang rusuk terbuka, mata melotot, rahang lepas)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildZombie(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Zombie';
    scene.add(root);
    const contactShadow = makeShadow(1.0, 1.0);

    const skinTex = trackTex(
      makeGrimeTexture(
        '#5f784c',
        ['rgba(40,48,30,0.58)', 'rgba(88,20,20,0.36)', 'rgba(30,24,18,0.5)'],
        maxAniso,
        9301,
        { blotchCount: 48, stripes: 'skin' },
      ),
    );
    const shirtTex = trackTex(
      makeGrimeTexture('#6a6c60', ['rgba(42,36,28,0.55)', 'rgba(92,16,16,0.52)'], maxAniso, 9311, {
        blotchCount: 44,
        dripColor: 'rgba(82,12,12,0.48)',
        stripes: 'cloth',
      }),
    );
    const pantsTex = trackTex(
      makeGrimeTexture('#323638', ['rgba(52,38,24,0.55)', 'rgba(72,14,14,0.32)'], maxAniso, 9323, {
        blotchCount: 40,
        bottomMud: true,
        stripes: 'cloth',
      }),
    );
    const matSkin = makeSurfaceMat({ map: skinTex, roughness: 0.76, style: 'skin', sheen: 0.14 });
    const matSkinDark = makeSurfaceMat({ color: 0x3f5233, roughness: 0.84, style: 'skin' });
    const matShirt = makeSurfaceMat({ map: shirtTex, roughness: 0.9, style: 'fabric' });
    const matPants = makeSurfaceMat({ map: pantsTex, roughness: 0.9, style: 'fabric' });
    const matHair = makeSurfaceMat({ color: 0x26211c, roughness: 0.82, style: 'hair' });
    const matMilky = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0xdadccb, roughness: 0.18, clearcoat: 0.8, flatShading: false }),
    );

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.06, 0);
    root.add(hipsGroup);

    const pelvisMesh = new THREE.Mesh(
      trackGeo(
        createDrapedTrouserGeometry(
          [
            { y: -0.12, rx: 0.24, rz: 0.18 },
            { y: 0.02, rx: 0.42, rz: 0.24 },
            { y: 0.14, rx: 0.41, rz: 0.23 },
          ],
          32,
          { creaseAmp: 0.005, cuffFold: false, seed: 1.9 },
        ),
      ),
      matPants,
    );
    pelvisMesh.castShadow = true;
    hipsGroup.add(pelvisMesh);

    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.14, 0);
    hipsGroup.add(spineGroup);

    const ZOMBIE_TORSO: readonly TorsoLevel[] = [
      [0.0, 0.41, 0.23, 2.2, 0.0],
      [0.24, 0.39, 0.22, 2.15, 0.01],
      [0.52, 0.46, 0.25, 2.1, 0.01],
      [0.76, 0.47, 0.24, 2.05, -0.005],
      [0.88, 0.28, 0.17, 2.0, -0.01],
      [0.92, 0.15, 0.13, 1.98, -0.008],
    ];
    const torsoMesh = new THREE.Mesh(
      trackGeo(
        createTorsoLoftGeometry(ZOMBIE_TORSO, 36, {
          kind: 'shirt',
          foldAmp: 0.0072,
          collarDip: 0.02,
          hemLip: false,
        }),
      ),
      matShirt,
    );
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    spineGroup.add(torsoMesh);

    const zombieCollar = new THREE.Mesh(
      trackGeo(
        createTailoredCollarGeometry({
          style: 'openShirt',
          rx: 0.158,
          rz: 0.136,
          height: 0.032,
          dipFront: 0.022,
          thickness: 0.0075,
          zOff: -0.008,
        }),
      ),
      matShirt,
    );
    zombieCollar.position.y = 0.905;
    spineGroup.add(zombieCollar);

    // Exposed bloody chest wound conforming to torn torso curvature
    const wound = new THREE.Mesh(
      trackGeo(createConformalTorsoPanelGeometry(ZOMBIE_TORSO, 0.14, 0.14, 0.5, true, 0.006, 12, 12, 0.08)),
      matBloodDark,
    );
    wound.position.set(0.08, 0.5, 0);
    spineGroup.add(wound);

    [0.56, 0.46].forEach((ry) => {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, ry, 0.255),
        new THREE.Vector3(0.08, ry + 0.015, 0.275),
        new THREE.Vector3(0.2, ry - 0.01, 0.245),
      ]);
      const rib = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(ribCurve, 12, 0.024, 8, false)), matBone);
      rib.castShadow = true;
      spineGroup.add(rib);
    });

    // Ragged untucked shirt hem draped over waist
    const tornShirtHem = new THREE.Mesh(
      trackGeo(
        createDrapedTrouserGeometry(
          [
            { y: -0.14, rx: 0.43, rz: 0.25 },
            { y: -0.05, rx: 0.42, rz: 0.245 },
            { y: 0.04, rx: 0.415, rz: 0.235 },
          ],
          36,
          { creaseAmp: 0.012, cuffFold: false, jaggedBottom: true, seed: 6.8 },
        ),
      ),
      matShirt,
    );
    tornShirtHem.castShadow = true;
    spineGroup.add(tornShirtHem);

    // Neck
    const neckMesh = new THREE.Mesh(
      trackGeo(
        createContouredLimbGeometry(
          [
            { y: 0.88, rx: 0.14, rz: 0.125 },
            { y: 1.0, rx: 0.125, rz: 0.118, zOff: 0.02 },
          ],
          18,
        ),
      ),
      matSkinDark,
    );
    spineGroup.add(neckMesh);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.96, 0.06);
    spineGroup.add(headGroup);

    const evalZombieHead = makeHeadEvaluator({ scaleX: 0.86, scaleY: 1.02, scaleZ: 0.96, jawCorner: 0.03, chinTaper: 0.25 });
    const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalZombieHead, 0.43, 36, 28)), matSkin);
    headMesh.position.set(0, 0.45, 0);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    // Patchy messy hair cap + stray locks
    const hairGroup = new THREE.Group();
    hairGroup.position.set(0, 0.45, 0);
    headGroup.add(hairGroup);
    const zHairCap = new THREE.Mesh(
      trackGeo(
        createHairCapGeometry(evalZombieHead, 0.43, {
          frontLineNy: 0.56,
          backLineNy: -0.25,
          thickness: 0.014,
          overEarLift: 0.45,
          crownVertexShade: false,
        }),
      ),
      matHair,
    );
    hairGroup.add(zHairCap);
    const lock = new THREE.Mesh(
      trackGeo(
        createSculptedHairLockGeometry(evalZombieHead, [
          { theta: 0.3, v: 0.72, lift: 0.03, w: 0.055, h: 0.03 },
          { theta: 0.15, v: 0.42, lift: 0.04, fwd: 0.03, w: 0.045, h: 0.025 },
          { theta: 0.06, v: 0.22, lift: 0.018, fwd: 0.035, down: 0.04, w: 0.024, h: 0.016 },
        ]),
      ),
      matHair,
    );
    hairGroup.add(lock);

    // Uneven bulging creepy eyes: left milky blind eye, right glowing yellow!
    const sockL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 16, 12)), matVoidBlack);
    sockL.scale.set(1.0, 0.9, 0.45);
    sockL.position.set(-0.16, 0.5, 0.36);
    headGroup.add(sockL);
    const eyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.078, 16, 12)), matMilky);
    eyeL.position.set(-0.16, 0.5, 0.385);
    headGroup.add(eyeL);

    const sockR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 16, 12)), matVoidBlack);
    sockR.scale.set(1.0, 0.85, 0.45);
    sockR.position.set(0.16, 0.47, 0.36);
    headGroup.add(sockR);
    const eyeR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 14, 10)), matGlowYellow);
    eyeR.position.set(0.16, 0.47, 0.39);
    headGroup.add(eyeR);

    // Gaping crooked hinged jaw with jagged bone teeth & blood smear
    const jaw = new THREE.Group();
    jaw.position.set(0, 0.23, 0.3);
    headGroup.add(jaw);

    const jawBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 20, 14)), matSkinDark);
    jawBody.scale.set(1.08, 0.58, 0.72);
    jawBody.position.set(0, -0.05, 0.03);
    jaw.add(jawBody);

    const maw = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 18, 12)), matVoidBlack);
    maw.scale.set(1.18, 0.65, 0.55);
    maw.position.set(0, 0.0, 0.08);
    jaw.add(maw);

    [
      [-0.1, 0.04],
      [0.02, 0.04],
      [0.12, -0.05],
    ].forEach(([tx, ty]) => {
      const tooth = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.026, 0.068, 10)), matBone);
      tooth.position.set(tx, ty, 0.145);
      tooth.rotation.x = ty > 0 ? Math.PI : 0;
      jaw.add(tooth);
    });
    const smear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 12, 10)), matBloodFresh);
    smear.scale.set(1.0, 1.35, 0.35);
    smear.position.set(-0.13, -0.09, 0.145);
    jaw.add(smear);

    // Arms with torn frayed sleeves & bloody grabbing hands
    const sleeveGeo = trackGeo(
      createDomeSleeveGeometry(0.32, 0.13, 0.14, 0.155, 0.155, 0.09, 24, {
        cuffFold: false,
        creaseAmp: 0.0065,
        jagged: true,
        seed: 7.4,
      }),
    );
    const forearmGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.36, rx: 0.095, rz: 0.095 },
          { y: -0.18, rx: 0.115, rz: 0.118 },
          { y: 0.04, rx: 0.125, rz: 0.128 },
        ],
        20,
      ),
    );
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.5, 0.76, 0.02);
      spineGroup.add(sg);
      const sleeve = new THREE.Mesh(sleeveGeo, matShirt);
      sleeve.rotation.z = side * 0.12;
      sleeve.castShadow = true;
      sg.add(sleeve);

      const forearm = new THREE.Mesh(forearmGeo, matSkin);
      forearm.position.set(side * 0.04, -0.36, 0);
      forearm.castShadow = true;
      sg.add(forearm);

      const hand = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.115, 16, 12)),
        side === 1 ? matBloodDark : matSkinDark,
      );
      hand.scale.set(0.95, 1.28, 0.72);
      hand.position.set(side * 0.04, -0.78, 0.02);
      hand.castShadow = true;
      sg.add(hand);
      return sg;
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    // Legs: left trouser full creased cloth, right trouser torn jagged revealing rotting shin
    const fullLegGeo = trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: -0.82, rx: 0.145, rz: 0.15 },
          { y: -0.58, rx: 0.162, rz: 0.17 },
          { y: -0.4, rx: 0.17, rz: 0.178 },
          { y: -0.22, rx: 0.18, rz: 0.188 },
          { y: -0.05, rx: 0.185, rz: 0.195 },
        ],
        26,
        { creaseAmp: 0.006, cuffFold: true, jaggedBottom: true, seed: 3.1 },
      ),
    );
    const tornThighGeo = trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: -0.48, rx: 0.165, rz: 0.172 },
          { y: -0.25, rx: 0.18, rz: 0.188 },
          { y: -0.05, rx: 0.185, rz: 0.195 },
        ],
        26,
        { creaseAmp: 0.006, cuffFold: false, jaggedBottom: true, seed: 5.7 },
      ),
    );
    const bareShinGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.82, rx: 0.115, rz: 0.12 },
          { y: -0.58, rx: 0.142, rz: 0.148 },
          { y: -0.4, rx: 0.132, rz: 0.138 },
        ],
        20,
      ),
    );
    const buildLeg = (side: 1 | -1) => {
      const hj = new THREE.Group();
      hj.position.set(side * 0.22, -0.02, 0);
      hipsGroup.add(hj);

      if (side === -1) {
        const thigh = new THREE.Mesh(tornThighGeo, matPants);
        thigh.castShadow = true;
        hj.add(thigh);
        const shin = new THREE.Mesh(bareShinGeo, matSkin);
        shin.castShadow = true;
        hj.add(shin);
      } else {
        const leg = new THREE.Mesh(fullLegGeo, matPants);
        leg.castShadow = true;
        hj.add(leg);
      }

      // Bare bruised foot resting flush at world y = 0 (1.06 - 0.02 - 1.04 = 0)
      const footGeo = trackGeo(new THREE.SphereGeometry(0.145, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56));
      footGeo.scale(1.05, 0.72, 1.85);
      const foot = new THREE.Mesh(footGeo, matSkinDark);
      foot.position.set(0, -0.96, 0.06);
      foot.castShadow = true;
      hj.add(foot);

      const sole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.145, 0.08, 18)), matSkinDark);
      sole.scale.set(1.05, 1, 1.75);
      sole.position.set(0, -1.0, 0.06);
      hj.add(sole);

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
        blotchCount: 48,
        bottomMud: true,
        dripColor: 'rgba(92,14,14,0.45)',
        stripes: 'cloth',
      }),
    );
    const skinTex = trackTex(
      makeGrimeTexture('#afb5b2', ['rgba(58,52,54,0.48)', 'rgba(98,20,20,0.34)'], maxAniso, 9419, {
        blotchCount: 30,
        stripes: 'skin',
      }),
    );
    const hairTex = trackTex(makeGrimeTexture('#161313', ['rgba(32,26,24,0.6)'], maxAniso, 9431, { stripes: 'fur' }));
    const matScrub = makeSurfaceMat({ map: scrubTex, roughness: 0.9, style: 'fabric', sheen: 0.14 });
    const matSkin = makeSurfaceMat({ map: skinTex, roughness: 0.7, style: 'skin', sheen: 0.16 });
    const matHair = makeSurfaceMat({ map: hairTex, roughness: 0.74, style: 'hair' });

    const crawlPivot = new THREE.Group();
    root.add(crawlPivot);

    // Dragging creased uniform skirt & sprawled rear legs flat on the ground
    const rearSkirtGeo = trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: -0.46, rx: 0.49, rz: 0.23 },
          { y: -0.22, rx: 0.47, rz: 0.22 },
          { y: 0.04, rx: 0.43, rz: 0.2 },
          { y: 0.28, rx: 0.39, rz: 0.19 },
          { y: 0.45, rx: 0.36, rz: 0.18 },
        ],
        32,
        { creaseAmp: 0.011, cuffFold: false, jaggedBottom: true, seed: 8.2 },
      ),
    );
    rearSkirtGeo.rotateX(Math.PI / 2);
    const skirtRear = new THREE.Mesh(rearSkirtGeo, matScrub);
    skirtRear.position.set(0, 0.2, -0.58);
    skirtRear.rotation.x = 0.08;
    skirtRear.castShadow = true;
    skirtRear.receiveShadow = true;
    crawlPivot.add(skirtRear);

    // Dragging bare legs & muddy bloodied heels
    const dragLegGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.32, rx: 0.11, rz: 0.1 },
          { y: 0.0, rx: 0.135, rz: 0.12 },
          { y: 0.32, rx: 0.145, rz: 0.13 },
        ],
        20,
      ),
    );
    dragLegGeo.rotateX(Math.PI / 2);
    (
      [
        { x: -0.24, ry: 0.14, z: -1.12 },
        { x: 0.22, ry: -0.18, z: -1.06 },
      ] as const
    ).forEach((dl) => {
      const leg = new THREE.Mesh(dragLegGeo, matSkin);
      leg.position.set(dl.x, 0.14, dl.z);
      leg.rotation.y = dl.ry;
      leg.castShadow = true;
      crawlPivot.add(leg);

      const heel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 14, 10)), matBloodDark);
      heel.scale.set(0.9, 0.85, 1.35);
      heel.position.set(dl.x * 1.25, 0.13, dl.z - 0.32);
      crawlPivot.add(heel);
    });

    // Hunched tailored scrub torso with V-neck collar
    const SUSTER_TORSO: readonly TorsoLevel[] = [
      [0.0, 0.38, 0.21, 2.2, 0],
      [0.24, 0.36, 0.2, 2.15, 0.01],
      [0.52, 0.42, 0.22, 2.1, 0.005],
      [0.7, 0.36, 0.19, 2.04, -0.008],
      [0.78, 0.15, 0.13, 2.0, -0.005],
    ];
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.42, -0.04);
    crawlPivot.add(torsoGroup);

    const torsoTilt = new THREE.Group();
    torsoTilt.rotation.x = 0.24;
    torsoGroup.add(torsoTilt);

    const torsoMesh = new THREE.Mesh(
      trackGeo(
        createTorsoLoftGeometry(SUSTER_TORSO, 34, {
          kind: 'shirt',
          foldAmp: 0.005,
          collarDip: 0.022,
          hemLip: false,
        }),
      ),
      matScrub,
    );
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    torsoTilt.add(torsoMesh);

    const susterCollar = new THREE.Mesh(
      trackGeo(
        createTailoredCollarGeometry({
          style: 'vneck',
          rx: 0.16,
          rz: 0.135,
          dipFront: 0.048,
          height: 0.02,
          thickness: 0.0065,
          zOff: -0.005,
        }),
      ),
      matScrub,
    );
    susterCollar.position.y = 0.76;
    torsoTilt.add(susterCollar);

    // Bloody nurse cross emblem on chest
    const crossV = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.036, 0.18, 6, 10)), matBloodFresh);
    crossV.position.set(0.04, 0.46, 0.235);
    torsoTilt.add(crossV);
    const crossH = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.036, 0.18, 6, 10)), matBloodFresh);
    crossH.rotation.z = Math.PI / 2;
    crossH.position.set(0.04, 0.46, 0.235);
    torsoTilt.add(crossH);

    // Haunting head + tilted nurse cap + messy dark hair
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78, 0.2);
    torsoGroup.add(headGroup);

    const evalSusterHead = makeHeadEvaluator({ scaleX: 0.82, scaleY: 1.0, scaleZ: 0.94, chinTaper: 0.3 });
    const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalSusterHead, 0.38, 34, 26)), matSkin);
    headMesh.position.set(0, 0.4, 0);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    const hairGroup = new THREE.Group();
    hairGroup.position.set(0, 0.4, 0);
    headGroup.add(hairGroup);
    hairGroup.add(
      new THREE.Mesh(
        trackGeo(
          createHairCapGeometry(evalSusterHead, 0.38, {
            frontLineNy: 0.46,
            backLineNy: -0.42,
            thickness: 0.02,
            overEarLift: 0.1,
            crownVertexShade: false,
          }),
        ),
        matHair,
      ),
    );
    const backHair = new THREE.Mesh(
      trackGeo(
        createContouredLimbGeometry(
          [
            { y: -0.65, rx: 0.42, rz: 0.1, zOff: -0.3 },
            { y: 0.12, rx: 0.38, rz: 0.12, zOff: -0.28 },
          ],
          24,
        ),
      ),
      matHair,
    );
    hairGroup.add(backHair);

    ([-1, 1] as const).forEach((s) => {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.28, 0.22, 0.15),
        new THREE.Vector3(s * 0.33, -0.02, 0.25),
        new THREE.Vector3(s * 0.28, -0.36, 0.22),
      ]);
      hairGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(c, 14, 0.038, 8, false)), matHair));
    });

    // Tilted nurse cap
    const cap = new THREE.Group();
    cap.position.set(0.08, 0.82, -0.04);
    cap.rotation.z = -0.16;
    headGroup.add(cap);
    const capShape = new THREE.Shape();
    capShape.moveTo(-0.28, 0);
    capShape.quadraticCurveTo(-0.26, 0.22, 0, 0.24);
    capShape.quadraticCurveTo(0.26, 0.22, 0.28, 0);
    capShape.closePath();
    const capGeo = trackGeo(
      new THREE.ExtrudeGeometry(capShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }),
    );
    capGeo.translate(0, 0, -0.09);
    const capMesh = new THREE.Mesh(capGeo, matScrub);
    capMesh.castShadow = true;
    cap.add(capMesh);

    const capCV = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.022, 0.09, 6, 8)), matBloodFresh);
    capCV.position.set(0, 0.12, 0.115);
    cap.add(capCV);
    const capCH = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.022, 0.09, 6, 8)), matBloodFresh);
    capCH.rotation.z = Math.PI / 2;
    capCH.position.set(0, 0.12, 0.115);
    cap.add(capCH);

    // Dark eye sockets + glowing pale-red eyes
    ([-1, 1] as const).forEach((s) => {
      const socket = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 16, 12)), matVoidBlack);
      socket.scale.set(1.05, 0.95, 0.45);
      socket.position.set(s * 0.15, 0.42, 0.32);
      headGroup.add(socket);

      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 12, 10)), matGlowRed);
      eye.position.set(s * 0.15, 0.42, 0.352);
      headGroup.add(eye);
    });

    const mouth = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.038, 0.18, 8, 12)), matVoidBlack);
    mouth.rotation.z = Math.PI / 2;
    mouth.scale.set(1, 1, 0.55);
    mouth.position.set(0, 0.2, 0.315);
    headGroup.add(mouth);
    addCurvedFang(headGroup, [0.11, 0.18, 0.32], [0.01, -0.07, 0.01], [0.02, -0.15, 0], 0.018, matBloodFresh);

    // Reaching arms dragging along floor with tailored scrub sleeves
    const susterSleeveGeo = trackGeo(
      createDomeSleeveGeometry(0.46, 0.1, 0.105, 0.12, 0.125, 0.08, 24, {
        cuffFold: true,
        creaseAmp: 0.0048,
        seed: 2.9,
      }),
    );
    const susterForearmGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.44, rx: 0.072, rz: 0.072 },
          { y: -0.22, rx: 0.088, rz: 0.09 },
          { y: 0.02, rx: 0.098, rz: 0.1 },
        ],
        18,
      ),
    );
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.42, 0.64, 0.18);
      torsoGroup.add(sg);

      const sleeve = new THREE.Mesh(susterSleeveGeo, matScrub);
      sleeve.rotation.z = side * 0.12;
      sleeve.castShadow = true;
      sg.add(sleeve);

      const forearm = new THREE.Mesh(susterForearmGeo, matSkin);
      forearm.position.set(side * 0.05, -0.44, 0);
      forearm.castShadow = true;
      sg.add(forearm);

      const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 16, 12)), matBloodDark);
      hand.scale.set(0.95, 0.62, 1.35);
      hand.position.set(side * 0.05, -0.92, 0.05);
      hand.castShadow = true;
      sg.add(hand);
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
        headGroup.rotation.z = damp(
          headGroup.rotation.z,
          -0.22 + (Math.sin(elapsed * 9.5) > 0.9 ? 0.34 : 0),
          12,
          dt,
        );
        mouth.scale.x = damp(
          mouth.scale.x,
          talking ? 1.0 + Math.abs(Math.sin(elapsed * 12)) * 1.5 : expr === 'angry' ? 1.5 : 1.0,
          14,
          dt,
        );
      },
    };
  }

  // =========================================================================
  // 5. ALIEN (Kepala lonjong besar organik, mata almond hitam berkilau hijau)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildAlien(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Alien';
    scene.add(root);
    const contactShadow = makeShadow(0.92, 0.92);

    const skinTex = trackTex(
      makeGrimeTexture(
        '#5d6e58',
        ['rgba(36,44,32,0.52)', 'rgba(84,104,70,0.42)', 'rgba(28,32,26,0.48)'],
        maxAniso,
        9511,
        { blotchCount: 44, stripes: 'skin' },
      ),
    );
    const matSkin = makeSurfaceMat({ map: skinTex, roughness: 0.36, style: 'skin', clearcoat: 0.35, sheen: 0.08 });
    const matSkinDark = makeSurfaceMat({ color: 0x3b4837, roughness: 0.48, style: 'skin', clearcoat: 0.25 });
    const matAlienEye = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x050906,
        emissive: 0x0e2a0a,
        emissiveIntensity: 0.55,
        roughness: 0.04,
        metalness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        flatShading: false,
      }),
    );

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Tall spindly legs grounded flush at y = 0
    const alienLegGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -1.12, rx: 0.072, rz: 0.076 },
          { y: -0.82, rx: 0.092, rz: 0.1 },
          { y: -0.58, rx: 0.086, rz: 0.09 },
          { y: -0.25, rx: 0.112, rz: 0.12 },
          { y: 0.0, rx: 0.118, rz: 0.125 },
        ],
        24,
      ),
    );
    const buildLeg = (side: 1 | -1) => {
      const hj = new THREE.Group();
      hj.position.set(side * 0.2, 1.18, 0);
      bodyPivot.add(hj);

      const leg = new THREE.Mesh(alienLegGeo, matSkin);
      leg.castShadow = true;
      hj.add(leg);

      // Splayed 3-toed webbed alien foot resting at y = -1.18 -> world y = 0.000
      const footBase = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 16, 12)), matSkinDark);
      footBase.scale.set(1.15, 0.45, 1.55);
      footBase.position.set(0, -1.13, 0.02);
      hj.add(footBase);

      [-0.08, 0, 0.08].forEach((tx, idx) => {
        const toe = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.03, 0.2, 6, 10)), matSkinDark);
        toe.rotation.x = Math.PI / 2;
        toe.rotation.z = -tx * 2.2;
        toe.position.set(tx * 1.15, -1.15, 0.18 + (idx === 1 ? 0.04 : 0));
        toe.castShadow = true;
        hj.add(toe);
      });
      return hj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Gaunt contoured torso + glowing green bio-nodes + slender neck
    const ALIEN_TORSO: readonly TorsoLevel[] = [
      [0.0, 0.28, 0.16, 2.2, 0],
      [0.24, 0.22, 0.14, 2.15, 0.01],
      [0.54, 0.31, 0.18, 2.1, 0.008],
      [0.78, 0.33, 0.18, 2.05, -0.005],
      [0.88, 0.19, 0.14, 2.0, -0.008],
      [0.92, 0.11, 0.1, 1.98, -0.005],
    ];
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 1.16, 0);
    bodyPivot.add(spineGroup);

    const torsoMesh = new THREE.Mesh(
      trackGeo(createTorsoLoftGeometry(ALIEN_TORSO, 32, { kind: 'bare' })),
      matSkin,
    );
    torsoMesh.castShadow = true;
    spineGroup.add(torsoMesh);

    [-0.12, 0.12].forEach((nx) => {
      const node = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 12, 10)), matGlowGreen);
      node.scale.set(0.8, 1.35, 0.55);
      node.position.set(nx, 0.62, 0.175);
      spineGroup.add(node);
    });
    const centerNode = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.046, 12, 10)), matGlowGreen);
    centerNode.scale.set(1.1, 0.9, 0.55);
    centerNode.position.set(0, 0.44, 0.165);
    spineGroup.add(centerNode);

    const neckMesh = new THREE.Mesh(
      trackGeo(
        createContouredLimbGeometry(
          [
            { y: 0.88, rx: 0.105, rz: 0.1 },
            { y: 1.12, rx: 0.09, rz: 0.092, zOff: 0.03 },
          ],
          20,
        ),
      ),
      matSkinDark,
    );
    neckMesh.castShadow = true;
    spineGroup.add(neckMesh);

    // Classic bulbous elongated alien cranium!
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.06, 0.04);
    spineGroup.add(headGroup);

    const alienSkullGeo = trackGeo(new THREE.SphereGeometry(0.46, 40, 32));
    const sp = alienSkullGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      let x = sp.getX(i);
      let y = sp.getY(i);
      let z = sp.getZ(i);
      const ny = y / 0.46;
      const nz = z / 0.46;
      // Narrow sharp alien chin, sweeping bulbous upper/rear cranium!
      if (ny < 0.1) {
        const taper = THREE.MathUtils.clamp((0.1 - ny) / 1.1, 0, 1);
        x *= 0.88 - taper * 0.46;
        z *= 0.95 - taper * 0.34;
        y *= 0.96;
      } else {
        const dome = THREE.MathUtils.smoothstep(ny, 0.1, 0.9);
        x *= 0.92 + dome * 0.24;
        z *= 1.02 + dome * 0.36;
        y *= 1.16;
        if (nz < 0) z -= dome * 0.16;
      }
      sp.setXYZ(i, x, y, z);
    }
    alienSkullGeo.computeVertexNormals();
    const skullMesh = new THREE.Mesh(alienSkullGeo, matSkin);
    skullMesh.position.set(0, 0.48, -0.02);
    skullMesh.castShadow = true;
    headGroup.add(skullMesh);

    // Giant tilted glossy black almond eyes + toxic green reflection
    ([-1, 1] as const).forEach((s) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 24, 18)), matAlienEye);
      eye.scale.set(0.76, 1.14, 0.44);
      eye.position.set(s * 0.22, 0.46, 0.335);
      eye.rotation.set(-0.08, s * 0.32, s * 0.28);
      headGroup.add(eye);

      const glint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 12, 10)), matGlowGreen);
      glint.position.set(s * 0.2, 0.51, 0.415);
      headGroup.add(glint);
    });

    // Nostril slits & thin eerie slit mouth
    ([-1, 1] as const).forEach((s) => {
      const nos = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.012, 0.036, 4, 8)), matVoidBlack);
      nos.position.set(s * 0.045, 0.24, 0.375);
      nos.rotation.z = s * 0.25;
      headGroup.add(nos);
    });
    const mouth = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.016, 0.19, 6, 12)), matVoidBlack);
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(0, 0.12, 0.345);
    headGroup.add(mouth);

    // Extremely long spindly 3-fingered arms
    const alienArmGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -1.12, rx: 0.052, rz: 0.054 },
          { y: -0.64, rx: 0.07, rz: 0.074 },
          { y: -0.32, rx: 0.078, rz: 0.082 },
          { y: 0.0, rx: 0.085, rz: 0.09 },
        ],
        20,
      ),
    );
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.35, 0.76, 0);
      spineGroup.add(sg);

      const armMesh = new THREE.Mesh(alienArmGeo, matSkin);
      armMesh.castShadow = true;
      sg.add(armMesh);

      const palm = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 14, 10)), matSkinDark);
      palm.scale.set(0.95, 1.25, 0.7);
      palm.position.set(0, -1.14, 0.01);
      sg.add(palm);

      for (let f = -1; f <= 1; f++) {
        const finger = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.018, 0.19, 6, 10)), matSkin);
        finger.position.set(f * 0.044, -1.27, 0.02);
        finger.rotation.z = -f * 0.16;
        sg.add(finger);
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
        mouth.scale.x = damp(
          mouth.scale.x,
          talking ? 1.0 + Math.abs(Math.sin(elapsed * 15)) * 2.2 : expr === 'surprised' ? 2.4 : 1.0,
          14,
          dt,
        );
      },
    };
  }

  // =========================================================================
  // 6. ANJING GILA (4 kaki, tulang rusuk kelihatan, koreng, mulut berbusa!)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildAnjing(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_Anjing';
    scene.add(root);
    const contactShadow = makeShadow(1.18, 1.45);

    const furTex = trackTex(
      makeGrimeTexture(
        '#322923',
        ['rgba(78,42,36,0.48)', 'rgba(18,16,14,0.65)', 'rgba(96,22,22,0.34)'],
        maxAniso,
        9601,
        { blotchCount: 46, stripes: 'fur' },
      ),
    );
    const matFur = makeSurfaceMat({ map: furTex, roughness: 0.9, style: 'hair', sheen: 0.16 });
    const matFurDark = makeSurfaceMat({ color: 0x1d1714, roughness: 0.94, style: 'hair' });
    const matSore = makeSurfaceMat({ color: 0x6b2824, roughness: 0.65, style: 'skin', clearcoat: 0.45 });
    const matFoam = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0xe9eae2, roughness: 0.35, clearcoat: 0.6, flatShading: false }),
    );

    const bodyPivot = new THREE.Group();
    bodyPivot.position.set(0, 0.78, 0);
    root.add(bodyPivot);

    // Sculpted starving canine torso along Z (deep ribcage narrowing into gaunt waist)
    const canineBodyGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.66, rx: 0.21, rz: 0.19, zOff: -0.02 }, // rump
          { y: -0.34, rx: 0.21, rz: 0.18, zOff: -0.04 }, // narrow tucked waist
          { y: 0.08, rx: 0.28, rz: 0.26, zOff: 0.02 }, // ribcage
          { y: 0.48, rx: 0.32, rz: 0.29, zOff: 0.05 }, // chest
          { y: 0.66, rx: 0.22, rz: 0.22, zOff: 0.12 }, // neck base
        ],
        32,
      ),
    );
    canineBodyGeo.rotateX(Math.PI / 2);
    const canineBody = new THREE.Mesh(canineBodyGeo, matFur);
    canineBody.castShadow = true;
    canineBody.receiveShadow = true;
    bodyPivot.add(canineBody);

    // Protruding starving rib ridges & raw sore patch
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.285, 0.022, 8, 24)), matFurDark);
      rib.scale.set(1.06, 0.94, 1);
      rib.position.set(0, 0.04 - r * 0.015, 0.02 + r * 0.14);
      bodyPivot.add(rib);
    }
    const sorePatch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 14, 10)), matSore);
    sorePatch.scale.set(0.35, 0.72, 1.1);
    sorePatch.position.set(0.21, 0.06, -0.2);
    bodyPivot.add(sorePatch);

    // Jagged dorsal fur tufts along spine
    for (let s = 0; s < 5; s++) {
      const tuft = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.068, 0.22, 10)), matFurDark);
      tuft.position.set(0, 0.36 - s * 0.02, 0.42 - s * 0.22);
      tuft.rotation.x = -0.32;
      bodyPivot.add(tuft);
    }

    // Crooked mangy curved tail
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, -0.64),
      new THREE.Vector3(0.02, 0.14, -0.88),
      new THREE.Vector3(-0.02, 0.28, -1.06),
    ]);
    const tail = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(tailCurve, 14, 0.046, 10, false)), matFurDark);
    tail.castShadow = true;
    bodyPivot.add(tail);

    // Fierce snarling head + tapered snout + crooked ears + foamy lower jaw
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.22, 0.72);
    bodyPivot.add(headGroup);

    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 28, 22)), matFur);
    skull.scale.set(1.04, 0.92, 1.05);
    skull.position.set(0, 0.12, 0.12);
    skull.castShadow = true;
    headGroup.add(skull);

    // Tapered upper snout
    const snoutGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: 0.0, rx: 0.18, rz: 0.12 },
          { y: 0.26, rx: 0.14, rz: 0.095 },
          { y: 0.44, rx: 0.1, rz: 0.07 },
        ],
        22,
      ),
    );
    snoutGeo.rotateX(Math.PI / 2);
    const snout = new THREE.Mesh(snoutGeo, matFurDark);
    snout.position.set(0, 0.08, 0.3);
    snout.castShadow = true;
    headGroup.add(snout);

    const noseTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 14, 10)), matVoidBlack);
    noseTip.scale.set(1.15, 0.85, 0.9);
    noseTip.position.set(0, 0.12, 0.74);
    headGroup.add(noseTip);

    // Sharp upper fangs
    addCurvedFang(headGroup, [-0.1, 0.02, 0.66], [0, -0.06, 0.01], [0, -0.12, 0], 0.026, matBone);
    addCurvedFang(headGroup, [0.1, 0.02, 0.66], [0, -0.06, 0.01], [0, -0.12, 0], 0.026, matBone);

    // Glowing crazed amber-red eyes
    ([-1, 1] as const).forEach((s) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 14, 10)), matGlowAmber);
      eye.scale.set(1.15, 0.82, 0.7);
      eye.position.set(s * 0.155, 0.22, 0.34);
      headGroup.add(eye);
    });

    // Torn ragged pointed ears
    const earL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.085, 0.28, 12)), matFurDark);
    earL.scale.set(1, 1, 0.52);
    earL.position.set(-0.2, 0.42, 0.08);
    earL.rotation.set(0.14, 0, 0.26);
    headGroup.add(earL);

    const earR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.22, 12)), matSore);
    earR.scale.set(1, 1, 0.52);
    earR.position.set(0.22, 0.38, 0.08);
    earR.rotation.set(0.22, 0, -0.45);
    headGroup.add(earR);

    // Hinged lower jaw dripping thick white rabies foam!
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.03, 0.3);
    headGroup.add(jaw);

    const lowerJawMesh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.085, 0.28, 8, 14)), matBloodDark);
    lowerJawMesh.rotation.x = Math.PI / 2;
    lowerJawMesh.scale.set(1.35, 1, 0.65);
    lowerJawMesh.position.set(0, -0.03, 0.22);
    jaw.add(lowerJawMesh);

    const tongue = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.045, 0.16, 6, 10)), matBloodFresh);
    tongue.rotation.x = Math.PI / 2;
    tongue.scale.set(1.2, 1, 0.5);
    tongue.position.set(0, 0.02, 0.28);
    jaw.add(tongue);

    // Bubbly rabid white foam cluster around muzzle
    [
      [-0.13, 0.0, 0.35, 0.055],
      [0.12, -0.04, 0.33, 0.052],
      [-0.06, -0.09, 0.37, 0.046],
      [0.05, -0.02, 0.39, 0.038],
      [-0.1, -0.05, 0.3, 0.038],
    ].forEach(([fx, fy, fz, fr]) => {
      const blob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(fr, 12, 10)), matFoam);
      blob.position.set(fx, fy, fz);
      jaw.add(blob);
    });

    // 4 contoured gnarled muddy legs grounded flush at y = 0 (0.78 - 0.10 - 0.68 = 0)
    const dogLegGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.62, rx: 0.068, rz: 0.072 },
          { y: -0.32, rx: 0.084, rz: 0.092 },
          { y: 0.0, rx: 0.1, rz: 0.108 },
        ],
        18,
      ),
    );
    const buildLeg = (sx: 1 | -1, sz: number) => {
      const lj = new THREE.Group();
      lj.position.set(sx * 0.23, -0.1, sz);
      bodyPivot.add(lj);

      const legMesh = new THREE.Mesh(dogLegGeo, matFur);
      legMesh.castShadow = true;
      lj.add(legMesh);

      const paw = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.098, 14, 10)), matFurDark);
      paw.scale.set(1.05, 0.6, 1.45);
      paw.position.set(0, -0.62, 0.04);
      paw.castShadow = true;
      lj.add(paw);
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
  // 7. MONSTER MONYET KINGKONG GILA (Raksasa berotot organik, taring besar!)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildKingKong(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Horror_KingKong';
    scene.add(root);
    const contactShadow = makeShadow(2.0, 1.75);

    const furTex = trackTex(
      makeGrimeTexture(
        '#26201c',
        ['rgba(12,10,8,0.68)', 'rgba(66,46,32,0.48)', 'rgba(84,18,18,0.22)'],
        maxAniso,
        9703,
        { blotchCount: 54, bottomMud: true, stripes: 'fur' },
      ),
    );
    const chestTex = trackTex(
      makeGrimeTexture('#3e3530', ['rgba(20,16,14,0.52)', 'rgba(98,20,20,0.34)'], maxAniso, 9719, {
        blotchCount: 32,
        stripes: 'skin',
      }),
    );
    const matFur = makeSurfaceMat({ map: furTex, roughness: 0.9, style: 'hair', sheen: 0.14 });
    const matFurDark = makeSurfaceMat({ color: 0x151210, roughness: 0.94, style: 'hair' });
    const matChest = makeSurfaceMat({ map: chestTex, roughness: 0.78, style: 'skin', sheen: 0.18 });
    const matScar = makeSurfaceMat({ color: 0x802320, roughness: 0.56, style: 'skin', clearcoat: 0.4 });

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.02, 0);
    root.add(hipsGroup);

    const pelvis = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.76, 28, 20)), matFur);
    pelvis.scale.set(1.18, 0.56, 0.78);
    pelvis.position.set(0, 0.04, -0.02);
    hipsGroup.add(pelvis);

    // Massive stout ape legs planted wide flush at y = 0 (1.02 - 0.10 - 0.92 = 0)
    const kongLegGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.78, rx: 0.25, rz: 0.26 },
          { y: -0.45, rx: 0.31, rz: 0.32 },
          { y: -0.1, rx: 0.35, rz: 0.36 },
        ],
        26,
      ),
    );
    const buildLeg = (side: 1 | -1) => {
      const lj = new THREE.Group();
      lj.position.set(side * 0.56, -0.1, -0.04);
      hipsGroup.add(lj);

      const leg = new THREE.Mesh(kongLegGeo, matFur);
      leg.castShadow = true;
      lj.add(leg);

      const foot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)), matFurDark);
      foot.scale.set(0.95, 0.65, 1.32);
      foot.position.set(0, -0.92, 0.14);
      foot.castShadow = true;
      lj.add(foot);
      return lj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Colossal broad barrel torso hunched forward
    const KONG_TORSO: readonly TorsoLevel[] = [
      [0.0, 0.76, 0.5, 2.2, -0.04],
      [0.42, 0.88, 0.56, 2.15, 0.04],
      [0.88, 1.02, 0.64, 2.1, 0.08],
      [1.36, 1.12, 0.62, 2.04, 0.06],
      [1.64, 0.78, 0.52, 2.0, -0.02],
      [1.72, 0.42, 0.36, 1.98, 0.02],
    ];
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.08, -0.06);
    hipsGroup.add(spineGroup);

    const torsoMesh = new THREE.Mesh(
      trackGeo(createTorsoLoftGeometry(KONG_TORSO, 36, { kind: 'bare' })),
      matFur,
    );
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    spineGroup.add(torsoMesh);

    // Shaggy bulging gorilla trap hump
    const hump = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.74, 26, 18)), matFurDark);
    hump.scale.set(1.42, 0.68, 0.92);
    hump.position.set(0, 1.54, -0.04);
    hump.castShadow = true;
    spineGroup.add(hump);

    // Bare scarred leathery dark chest plate + curved battle scars
    const chestPlate = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 24, 18)), matChest);
    chestPlate.scale.set(1.08, 0.92, 0.34);
    chestPlate.position.set(0, 0.98, 0.54);
    spineGroup.add(chestPlate);

    addCurvedFang(spineGroup, [-0.14, 0.6, 0.74], [0.06, 0.32, 0.04], [0.34, 0.68, -0.06], 0.045, matScar);
    addCurvedFang(spineGroup, [-0.32, 0.84, 0.72], [0.06, 0.16, 0.02], [0.16, 0.32, -0.04], 0.036, matScar);

    // Terrifying snarling ape head + heavy brow ridge + fiery eyes + huge tusks
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.68, 0.34);
    spineGroup.add(headGroup);

    const evalKongHead = makeHeadEvaluator({ scaleX: 1.0, scaleY: 0.96, scaleZ: 0.96, jawCorner: 0.06, chinTaper: 0.16 });
    const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalKongHead, 0.58, 36, 28)), matFur);
    headMesh.position.set(0, 0.46, 0);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    const crest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 20, 16)), matFurDark);
    crest.scale.set(0.95, 0.65, 1.05);
    crest.position.set(0, 0.92, -0.08);
    headGroup.add(crest);

    const brow = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.11, 0.76, 8, 16)), matFurDark);
    brow.rotation.z = Math.PI / 2;
    brow.position.set(0, 0.68, 0.46);
    headGroup.add(brow);

    addCurvedFang(headGroup, [0.22, 0.34, 0.54], [0.04, 0.22, 0.02], [0.1, 0.44, -0.04], 0.032, matScar);

    ([-1, 1] as const).forEach((s) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 14, 10)), matGlowAmber);
      eye.scale.set(1.15, 0.85, 0.6);
      eye.position.set(s * 0.24, 0.54, 0.5);
      headGroup.add(eye);
    });

    // Flared ape snout & roaring maw
    const snout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 22, 16)), matChest);
    snout.scale.set(1.12, 0.62, 0.76);
    snout.position.set(0, 0.3, 0.46);
    headGroup.add(snout);

    ([-1, 1] as const).forEach((s) => {
      const nos = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 12, 10)), matVoidBlack);
      nos.scale.set(1.1, 0.78, 0.6);
      nos.position.set(s * 0.12, 0.35, 0.7);
      headGroup.add(nos);
    });

    const jaw = new THREE.Group();
    jaw.position.set(0, 0.14, 0.4);
    headGroup.add(jaw);

    const jawMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 22, 16)), matBloodDark);
    jawMesh.scale.set(1.1, 0.62, 0.8);
    jawMesh.position.set(0, -0.08, 0.16);
    jaw.add(jawMesh);

    ([-1, 1] as const).forEach((s) => {
      addCurvedFang(jaw, [s * 0.22, 0.04, 0.28], [s * 0.02, 0.12, 0.04], [s * 0.03, 0.24, 0.02], 0.052, matBone);
      addCurvedFang(jaw, [s * 0.2, -0.08, 0.28], [0, -0.08, 0.02], [0, -0.16, 0], 0.042, matBone);
    });

    // Colossal knuckle-dragging giant arms
    const kongUpperArmGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.94, rx: 0.29, rz: 0.3 },
          { y: -0.45, rx: 0.36, rz: 0.38 },
          { y: 0.08, rx: 0.38, rz: 0.4 },
        ],
        24,
      ),
    );
    const kongForearmGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.98, rx: 0.32, rz: 0.34 },
          { y: -0.48, rx: 0.4, rz: 0.42 },
          { y: 0.04, rx: 0.34, rz: 0.36 },
        ],
        24,
      ),
    );
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 1.15, 1.38, 0.06);
      spineGroup.add(sg);

      const upper = new THREE.Mesh(kongUpperArmGeo, matFur);
      upper.castShadow = true;
      sg.add(upper);

      const eg = new THREE.Group();
      eg.position.set(0, -0.92, 0.04);
      sg.add(eg);

      const forearm = new THREE.Mesh(kongForearmGeo, matFurDark);
      forearm.castShadow = true;
      eg.add(forearm);

      const fist = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.4, 22, 16)), matChest);
      fist.scale.set(1.02, 0.88, 1.05);
      fist.position.set(0, -1.1, 0.06);
      fist.castShadow = true;
      eg.add(fist);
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
          hipsGroup.position.y = damp(hipsGroup.position.y, 1.02 + Math.abs(Math.sin(w)) * 0.1, 10, dt);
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
  // 8. TUYUL (Anak bayi hantu kecil halus, lebih mungil dari Zezen)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildTuyul(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Seram_Tuyul';
    scene.add(root);
    const contactShadow = makeShadow(0.68, 0.68);

    const matSkin = makeSurfaceMat({
      map: trackTex(
        makeGrimeTexture('#b8c3b1', ['rgba(94,104,88,0.34)', 'rgba(66,76,62,0.28)'], maxAniso, 9801, {
          blotchCount: 30,
          stripes: 'skin',
        }),
      ),
      roughness: 0.68,
      style: 'skin',
      sheen: 0.2,
    });
    const matSkinDark = makeSurfaceMat({ color: 0x8e9987, roughness: 0.74, style: 'skin' });
    const matDiaper = makeSurfaceMat({
      map: trackTex(
        makeGrimeTexture('#dad3c2', ['rgba(108,96,76,0.32)', 'rgba(78,70,56,0.24)'], maxAniso, 9811, {
          blotchCount: 28,
          stripes: 'cloth',
        }),
      ),
      roughness: 0.88,
      style: 'fabric',
    });
    const matDiaperBand = makeSurfaceMat({ color: 0x8a8373, roughness: 0.9, style: 'fabric' });
    const matEyeWhite = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0xd9e0d5, roughness: 0.22, clearcoat: 0.7, flatShading: false }),
    );
    const matHair = makeSurfaceMat({ color: 0x202220, roughness: 0.86, style: 'hair' });

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 0.46, 0);
    root.add(hipsGroup);

    // Chubby short baby legs resting flush at y = 0 (0.46 - 0.46 = 0)
    const tuyulLegGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.38, rx: 0.085, rz: 0.088 },
          { y: -0.2, rx: 0.105, rz: 0.11 },
          { y: 0.0, rx: 0.118, rz: 0.122 },
        ],
        20,
      ),
    );
    const buildLeg = (side: 1 | -1) => {
      const lj = new THREE.Group();
      lj.position.set(side * 0.155, 0.0, 0);
      hipsGroup.add(lj);

      const leg = new THREE.Mesh(tuyulLegGeo, matSkin);
      leg.castShadow = true;
      lj.add(leg);

      const foot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), matSkin);
      foot.scale.set(0.95, 0.72, 1.45);
      foot.position.set(0, -0.46, 0.055);
      foot.castShadow = true;
      lj.add(foot);
      return lj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Contoured sagging pleated cloth diaper + flat woven waist band
    const diaperMesh = new THREE.Mesh(
      trackGeo(
        createDrapedTrouserGeometry(
          [
            { y: -0.06, rx: 0.2, rz: 0.16 },
            { y: 0.04, rx: 0.28, rz: 0.215 },
            { y: 0.12, rx: 0.285, rz: 0.22 },
            { y: 0.17, rx: 0.27, rz: 0.21 },
          ],
          30,
          { creaseAmp: 0.0085, cuffFold: false, seed: 6.1 },
        ),
      ),
      matDiaper,
    );
    diaperMesh.castShadow = true;
    hipsGroup.add(diaperMesh);

    const bandGeo = trackGeo(
      createDrapedTrouserGeometry(
        [
          { y: -0.015, rx: 0.278, rz: 0.218 },
          { y: 0.018, rx: 0.274, rz: 0.214 },
        ],
        28,
        { creaseAmp: 0.003, cuffFold: false, seed: 1.5 },
      ),
    );
    const band = new THREE.Mesh(bandGeo, matDiaperBand);
    band.position.y = 0.155;
    hipsGroup.add(band);

    // Plump little bare baby torso
    const TUYUL_TORSO: readonly TorsoLevel[] = [
      [0.0, 0.26, 0.2, 2.15, 0.01],
      [0.14, 0.27, 0.22, 2.1, 0.03], // round baby belly
      [0.32, 0.24, 0.18, 2.05, 0.005],
      [0.42, 0.14, 0.12, 2.0, 0],
    ];
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.16, 0);
    hipsGroup.add(spineGroup);

    const torsoMesh = new THREE.Mesh(
      trackGeo(createTorsoLoftGeometry(TUYUL_TORSO, 30, { kind: 'bare' })),
      matSkin,
    );
    torsoMesh.castShadow = true;
    spineGroup.add(torsoMesh);

    const navel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 10, 8)), matSkinDark);
    navel.scale.set(1, 0.85, 0.5);
    navel.position.set(0, 0.13, 0.245);
    spineGroup.add(navel);

    // Stubby baby arms
    const tuyulUpperGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.22, rx: 0.068, rz: 0.068 },
          { y: 0.0, rx: 0.082, rz: 0.082 },
        ],
        16,
      ),
    );
    const tuyulForeGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -0.18, rx: 0.058, rz: 0.058 },
          { y: 0.0, rx: 0.068, rz: 0.068 },
        ],
        16,
      ),
    );
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.28, 0.34, 0.02);
      spineGroup.add(sg);

      const upper = new THREE.Mesh(tuyulUpperGeo, matSkin);
      upper.castShadow = true;
      sg.add(upper);

      const eg = new THREE.Group();
      eg.position.set(0, -0.22, 0);
      sg.add(eg);

      const fore = new THREE.Mesh(tuyulForeGeo, matSkinDark);
      fore.castShadow = true;
      eg.add(fore);

      const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 14, 10)), matSkin);
      hand.position.set(0, -0.21, 0.015);
      eg.add(hand);
      return { sg, eg };
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    // Oversized bald baby head (total height ~1.80)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.42, 0.02);
    spineGroup.add(headGroup);

    const evalTuyulHead = makeHeadEvaluator({ scaleX: 0.94, scaleY: 0.98, scaleZ: 0.96, chinTaper: 0.24, softKid: true });
    const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalTuyulHead, 0.41, 36, 28)), matSkin);
    headMesh.position.set(0, 0.38, 0);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    // Pointy little elfin ears
    ([-1, 1] as const).forEach((s) => {
      const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.072, 0.2, 12)), matSkinDark);
      ear.scale.set(0.6, 1, 0.95);
      ear.position.set(s * 0.41, 0.36, 0);
      ear.rotation.z = s * -1.15;
      headGroup.add(ear);
    });

    // Wispy stray baby hairs on crown
    [
      [
        new THREE.Vector3(-0.04, 0.76, 0.03),
        new THREE.Vector3(-0.07, 0.85, 0.05),
        new THREE.Vector3(-0.11, 0.88, 0.06),
      ],
      [
        new THREE.Vector3(0.05, 0.75, -0.02),
        new THREE.Vector3(0.08, 0.83, -0.01),
        new THREE.Vector3(0.12, 0.84, 0.01),
      ],
    ].forEach((pts) => {
      headGroup.add(
        new THREE.Mesh(trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.014, 6, false)), matHair),
      );
    });

    // Huge eerie eyes + tiny glowing yellow pinpoint pupils
    [-0.165, 0.165].forEach((ex) => {
      const socket = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 18, 14)), matVoidBlack);
      socket.scale.set(1.04, 1.0, 0.5);
      socket.position.set(ex, 0.39, 0.335);
      headGroup.add(socket);

      const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088, 16, 12)), matEyeWhite);
      sclera.scale.set(1.0, 1.0, 0.55);
      sclera.position.set(ex, 0.39, 0.355);
      headGroup.add(sclera);

      const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 14, 10)), matVoidBlack);
      iris.scale.set(1.0, 1.0, 0.6);
      iris.position.set(ex, 0.385, 0.375);
      headGroup.add(iris);

      const pinpoint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 10, 8)), matGlowYellow);
      pinpoint.position.set(ex, 0.39, 0.395);
      headGroup.add(pinpoint);
    });

    // Tiny button nose & mischievous fanged grin
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 12, 10)), matSkinDark);
    nose.scale.set(1.15, 0.72, 0.9);
    nose.position.set(0, 0.27, 0.375);
    headGroup.add(nose);

    const mouth = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.045, 0.22, 8, 12)), matVoidBlack);
    mouth.rotation.z = Math.PI / 2;
    mouth.scale.set(1, 1, 0.55);
    mouth.position.set(0, 0.17, 0.34);
    headGroup.add(mouth);

    [-0.09, 0.09].forEach((fx) => {
      const fang = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.024, 0.068, 10)), matBone);
      fang.rotation.x = Math.PI;
      fang.position.set(fx, 0.18, 0.375);
      headGroup.add(fang);
    });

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
        headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 2.1) * 0.1, 8, dt);
        mouth.scale.x = damp(
          mouth.scale.x,
          talking ? 1.2 + Math.abs(Math.sin(t * 15)) * 1.1 : expr === 'surprised' ? 1.9 : expr === 'angry' ? 1.4 : 1.0,
          14,
          dt,
        );
      },
    };
  }

  // =========================================================================
  // 9. MAOP (Makhluk raksasa seram halus, bahu lebar, mata gede menyala, bertaring)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildMaop(): HorrorRig {
    const root = new THREE.Group();
    root.name = 'Seram_Maop';
    scene.add(root);
    const contactShadow = makeShadow(2.45, 2.05);

    const matHide = makeSurfaceMat({
      map: trackTex(
        makeGrimeTexture(
          '#2d242a',
          ['rgba(14,10,12,0.68)', 'rgba(72,40,46,0.42)', 'rgba(84,18,18,0.22)'],
          maxAniso,
          9901,
          { blotchCount: 56, bottomMud: true, stripes: 'fur' },
        ),
      ),
      roughness: 0.86,
      style: 'hair',
      sheen: 0.14,
    });
    const matHideDark = makeSurfaceMat({ color: 0x191318, roughness: 0.92, style: 'hair' });
    const matChest = makeSurfaceMat({ color: 0x4b353c, roughness: 0.8, style: 'skin' });
    const matLoin = makeSurfaceMat({ color: 0x221b18, roughness: 0.94, style: 'fabric' });
    const matEyeBig = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff4224,
        emissive: 0xd91f0b,
        emissiveIntensity: 2.15,
        roughness: 0.1,
        flatShading: false,
      }),
    );
    const matEyeCore = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff07a,
        emissive: 0xffbe1f,
        emissiveIntensity: 2.4,
        roughness: 0.08,
        flatShading: false,
      }),
    );
    const matMaw = trackMat(new THREE.MeshStandardMaterial({ color: 0x0d0608, roughness: 0.94, flatShading: false }));

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.48, 0);
    root.add(hipsGroup);

    // Massive contoured clawed legs grounded flush at y = 0 (1.48 - 1.48 = 0)
    const maopLegGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -1.24, rx: 0.3, rz: 0.32 },
          { y: -0.92, rx: 0.37, rz: 0.38 },
          { y: -0.64, rx: 0.32, rz: 0.34 },
          { y: -0.28, rx: 0.38, rz: 0.4 },
          { y: 0.0, rx: 0.38, rz: 0.4 },
        ],
        28,
      ),
    );
    const buildLeg = (side: 1 | -1) => {
      const lj = new THREE.Group();
      lj.position.set(side * 0.72, -0.06, 0);
      hipsGroup.add(lj);

      const leg = new THREE.Mesh(maopLegGeo, matHide);
      leg.castShadow = true;
      lj.add(leg);

      const kneePad = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 12)), matHideDark);
      kneePad.scale.set(1.0, 0.85, 0.72);
      kneePad.position.set(0, -0.64, 0.3);
      lj.add(kneePad);

      const foot = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.46, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        matHideDark,
      );
      foot.scale.set(0.92, 0.64, 1.32);
      foot.position.set(0, -1.42, 0.18);
      foot.castShadow = true;
      lj.add(foot);

      [-0.22, 0, 0.22].forEach((cx) => {
        addCurvedFang(lj, [cx, -1.33, 0.68], [0, -0.02, 0.14], [0, -0.06, 0.28], 0.06, matBone);
      });
      return lj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Tattered contoured heavy coarse loincloth wrap + draped front/back cloth panels
    const loinWrap = new THREE.Mesh(
      trackGeo(
        createDrapedTrouserGeometry(
          [
            { y: -0.24, rx: 0.96, rz: 0.56 },
            { y: -0.04, rx: 0.97, rz: 0.57 },
            { y: 0.14, rx: 0.98, rz: 0.58 },
          ],
          34,
          { creaseAmp: 0.015, cuffFold: false, jaggedBottom: true, seed: 9.4 },
        ),
      ),
      matHideDark,
    );
    hipsGroup.add(loinWrap);

    const makeLoinPanelGeo = (w: number, h: number, seed: number) => {
      const g = trackGeo(
        createDrapedTrouserGeometry(
          [
            { y: -h, rx: w * 0.62, rz: 0.14 },
            { y: -h * 0.5, rx: w * 0.85, rz: 0.15 },
            { y: 0.0, rx: w, rz: 0.14 },
          ],
          24,
          { creaseAmp: 0.018, cuffFold: false, jaggedBottom: true, seed },
        ),
      );
      g.scale(1, 1, 0.45);
      return g;
    };
    const loinFlapF = new THREE.Mesh(makeLoinPanelGeo(0.56, 0.58, 3.2), matLoin);
    loinFlapF.position.set(0, 0.08, 0.54);
    loinFlapF.rotation.x = -0.08;
    loinFlapF.castShadow = true;
    hipsGroup.add(loinFlapF);

    const loinFlapB = new THREE.Mesh(makeLoinPanelGeo(0.54, 0.54, 7.6), matLoin);
    loinFlapB.position.set(0, 0.08, -0.54);
    loinFlapB.rotation.x = 0.08;
    loinFlapB.castShadow = true;
    hipsGroup.add(loinFlapB);

    // Towering hunched bare hide torso with dorsal bone spikes
    const MAOP_TORSO: readonly TorsoLevel[] = [
      [0.0, 0.94, 0.58, 2.2, -0.04],
      [0.48, 1.06, 0.66, 2.15, 0.03],
      [1.04, 1.24, 0.74, 2.1, 0.06],
      [1.56, 1.32, 0.72, 2.04, 0.04],
      [1.86, 0.92, 0.6, 2.0, -0.04],
      [1.96, 0.48, 0.42, 1.98, 0.02],
    ];
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.12, -0.06);
    hipsGroup.add(spineGroup);

    const torsoMesh = new THREE.Mesh(
      trackGeo(createTorsoLoftGeometry(MAOP_TORSO, 38, { kind: 'bare' })),
      matHide,
    );
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    spineGroup.add(torsoMesh);

    const chestPlate = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.84, 24, 18)), matChest);
    chestPlate.scale.set(1.06, 0.78, 0.36);
    chestPlate.position.set(0, 1.18, 0.56);
    spineGroup.add(chestPlate);

    const backHump = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.86, 24, 18)), matHideDark);
    backHump.scale.set(1.18, 0.72, 0.78);
    backHump.position.set(0, 1.78, -0.26);
    spineGroup.add(backHump);

    for (let si = 0; si < 4; si++) {
      addCurvedFang(
        spineGroup,
        [0, 1.9 - si * 0.34, -0.68],
        [0, 0.14, -0.22],
        [0, 0.32 - si * 0.04, -0.42],
        0.13 - si * 0.014,
        matBone,
      );
    }

    // Long terrifying clawed arms
    const maopUpperGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -1.24, rx: 0.32, rz: 0.33 },
          { y: -0.6, rx: 0.39, rz: 0.4 },
          { y: 0.06, rx: 0.42, rz: 0.43 },
        ],
        24,
      ),
    );
    const maopForeGeo = trackGeo(
      createContouredLimbGeometry(
        [
          { y: -1.24, rx: 0.34, rz: 0.36 },
          { y: -0.6, rx: 0.42, rz: 0.44 },
          { y: 0.04, rx: 0.36, rz: 0.38 },
        ],
        24,
      ),
    );
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 1.42, 1.58, 0.08);
      spineGroup.add(sg);

      const deltoid = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.48, 22, 16)), matHideDark);
      deltoid.scale.set(1.0, 0.92, 0.96);
      deltoid.position.set(0, 0.12, 0);
      deltoid.castShadow = true;
      sg.add(deltoid);

      addCurvedFang(sg, [side * 0.24, 0.46, 0], [side * 0.14, 0.2, 0], [side * 0.32, 0.34, -0.04], 0.11, matBone);

      const upper = new THREE.Mesh(maopUpperGeo, matHide);
      upper.castShadow = true;
      sg.add(upper);

      const eg = new THREE.Group();
      eg.position.set(0, -1.26, 0);
      sg.add(eg);

      const forearm = new THREE.Mesh(maopForeGeo, matHideDark);
      forearm.castShadow = true;
      eg.add(forearm);

      const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 20, 14)), matHide);
      hand.scale.set(1.0, 0.85, 1.05);
      hand.position.set(0, -1.32, 0.08);
      hand.castShadow = true;
      eg.add(hand);

      [-0.22, 0, 0.22].forEach((cx) => {
        addCurvedFang(eg, [cx, -1.46, 0.18], [0, -0.22, 0.14], [0, -0.44, 0.2], 0.055, matBone);
      });
      return { sg, eg };
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    // Huge scary head (total height ~4.95 units!) with GIANT glowing eyes & MASSIVE curved fangs
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.02, 0.42);
    spineGroup.add(headGroup);

    const evalMaopHead = makeHeadEvaluator({ scaleX: 1.02, scaleY: 0.94, scaleZ: 0.98, jawCorner: 0.07, chinTaper: 0.18 });
    const headMesh = new THREE.Mesh(trackGeo(createSculptedHeadGeometry(evalMaopHead, 0.72, 38, 30)), matHide);
    headMesh.position.set(0, 0.62, 0);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    const crest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.56, 20, 16)), matHideDark);
    crest.scale.set(0.95, 0.6, 0.9);
    crest.position.set(0, 1.18, -0.08);
    headGroup.add(crest);

    // Sweeping curved side horns
    ([-1, 1] as const).forEach((s) => {
      addCurvedFang(headGroup, [s * 0.56, 0.98, 0.02], [s * 0.28, 0.32, 0.06], [s * 0.42, 0.74, 0.12], 0.14, matBone);
    });

    // Heavy angry brow ridge
    const brow = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.13, 0.98, 8, 16)), matHideDark);
    brow.rotation.z = Math.PI / 2;
    brow.position.set(0, 0.94, 0.58);
    headGroup.add(brow);

    // GIANT glowing scary eyes
    [-0.34, 0.34].forEach((ex) => {
      const socket = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 20, 16)), matVoidBlack);
      socket.scale.set(1.04, 0.96, 0.5);
      socket.position.set(ex, 0.72, 0.56);
      headGroup.add(socket);

      const glow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 18, 14)), matEyeBig);
      glow.scale.set(1.0, 0.92, 0.58);
      glow.position.set(ex, 0.72, 0.61);
      headGroup.add(glow);

      const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.092, 14, 10)), matEyeCore);
      core.scale.set(1, 1, 0.65);
      core.position.set(ex, 0.72, 0.68);
      headGroup.add(core);
    });

    // Upper mouth cavity & MASSIVE downward-curving upper fangs
    const maw = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 20, 14)), matMaw);
    maw.scale.set(1.18, 0.42, 0.55);
    maw.position.set(0, 0.32, 0.5);
    headGroup.add(maw);

    addCurvedFang(headGroup, [-0.32, 0.34, 0.66], [-0.02, -0.22, 0.08], [-0.04, -0.44, 0.04], 0.078, matBone);
    addCurvedFang(headGroup, [0.32, 0.34, 0.66], [0.02, -0.22, 0.08], [0.04, -0.44, 0.04], 0.078, matBone);
    [-0.17, 0, 0.17].forEach((tx) => {
      const tooth = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.052, 0.18, 10)), matBone);
      tooth.rotation.x = Math.PI;
      tooth.position.set(tx, 0.32, 0.69);
      headGroup.add(tooth);
    });

    // Articulated heavy lower jaw with MASSIVE upward curved tusks
    const jaw = new THREE.Group();
    jaw.position.set(0, 0.24, 0.38);
    headGroup.add(jaw);

    const jawMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.48, 22, 16)), matHideDark);
    jawMesh.scale.set(1.15, 0.46, 0.85);
    jawMesh.position.set(0, -0.12, 0.22);
    jaw.add(jawMesh);

    addCurvedFang(jaw, [-0.36, -0.02, 0.48], [-0.02, 0.2, 0.04], [-0.06, 0.42, -0.02], 0.068, matBone);
    addCurvedFang(jaw, [0.36, -0.02, 0.48], [0.02, 0.2, 0.04], [0.06, 0.42, -0.02], 0.068, matBone);
    [-0.18, 0, 0.18].forEach((tx) => {
      const tooth = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.048, 0.15, 10)), matBone);
      tooth.position.set(tx, 0.08, 0.5);
      jaw.add(tooth);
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
          spineGroup.rotation.x = damp(spineGroup.rotation.x, -0.1 + Math.sin(t * 5) * 0.04, 8, dt);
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
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.2, 6, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.2, 6, dt);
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
