import * as THREE from 'three';

export interface BuiltToolProp {
  root: THREE.Group;
  leftGripTarget?: THREE.Object3D;
  spinPart?: THREE.Object3D;
  rodTipAnchor?: THREE.Object3D;
  rodFlexGroup?: THREE.Group;
  dispose: () => void;
}

export interface BuiltBucketProp {
  root: THREE.Group;
  waterMesh: THREE.Mesh;
  fishSlot: THREE.Group;
  dispose: () => void;
}

export interface BuiltLadderProp {
  root: THREE.Group;
  setHeight: (heightM: number) => void;
  dispose: () => void;
}

/** Shared helper collecting geometries/materials/textures for clean disposal */
function createPropTracker() {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };
  const add = (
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
    const mesh = new THREE.Mesh(trackGeo(geo), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };
  return { trackGeo, trackMat, trackTex, add, dispose };
}

function makeWoodGrainTex(
  trackTex: <T extends THREE.Texture>(t: T) => T,
  base = '#9a6638',
  dark = '#6e431f',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 64, 128);
    ctx.fillStyle = dark;
    for (let x = 0; x < 64; x += 5) {
      ctx.globalAlpha = 0.28 + ((x * 7) % 4) * 0.1;
      ctx.fillRect(x, 0, 1 + (x % 2), 128);
    }
  }
  const t = trackTex(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Builds realistic 1:1 world-meter tool props with grip centered at (0, 0, 0):
 *   +Z = Forward (aim/tip direction), +Y = Up, +X = Left.
 */
export function buildRealisticExploreTool(
  kind:
    | 'kapak'
    | 'palu'
    | 'obeng'
    | 'bor'
    | 'teropong'
    | 'gergaji'
    | 'lem'
    | 'lakban'
    | 'tangga'
    | 'pancing',
): BuiltToolProp {
  const { trackGeo, trackMat, trackTex, add, dispose } = createPropTracker();
  const root = new THREE.Group();
  root.name = `Tool_${kind}`;

  const matWood = trackMat(
    new THREE.MeshStandardMaterial({
      map: makeWoodGrainTex(trackTex),
      roughness: 0.64,
    }),
  );
  const matSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.34, metalness: 0.84 }),
  );
  const matChrome = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.18, metalness: 0.94 }),
  );
  const matRubber = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.84, metalness: 0.05 }),
  );

  let leftGripTarget: THREE.Object3D | undefined;
  let spinPart: THREE.Object3D | undefined;
  let rodTipAnchor: THREE.Object3D | undefined;
  let rodFlexGroup: THREE.Group | undefined;

  if (kind === 'kapak') {
    // Real-world felling/camp axe (~0.72 m length): ergonomic S-curved hickory shaft + forged wedge head
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.14, 0),
      new THREE.Vector3(0, 0.0, 0.01),
      new THREE.Vector3(0, 0.24, -0.012),
      new THREE.Vector3(0, 0.48, 0.01),
      new THREE.Vector3(0, 0.58, 0.015),
    ]);
    const shaftGeo = new THREE.TubeGeometry(shaftCurve, 18, 0.017, 10, false);
    const shaft = add(root, shaftGeo, matWood);
    shaft.scale.set(0.82, 1, 1.35);

    // Flared fawn-foot grip pommel at bottom
    add(root, new THREE.CylinderGeometry(0.018, 0.026, 0.06, 10), matWood, 0, -0.15, -0.004, 0.15, 0, 0);

    // Forged carbon-steel head (+Z forward cutting edge, -Z blunt poll)
    const headShape = new THREE.Shape();
    headShape.moveTo(-0.03, -0.028);
    headShape.lineTo(0.04, -0.022);
    headShape.quadraticCurveTo(0.11, -0.045, 0.155, -0.058);
    headShape.quadraticCurveTo(0.168, 0, 0.155, 0.058);
    headShape.quadraticCurveTo(0.11, 0.045, 0.04, 0.022);
    headShape.lineTo(-0.03, 0.028);
    headShape.closePath();
    const headGeo = new THREE.ExtrudeGeometry(headShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    headGeo.translate(0, 0, -0.013);
    headGeo.rotateY(-Math.PI * 0.5); // shape +X -> +Z forward
    add(root, headGeo, matSteel, 0, 0.53, 0.015);

    // Polished sharpened bevel edge at front (+Z)
    add(root, new THREE.BoxGeometry(0.008, 0.114, 0.026), matChrome, 0, 0.53, 0.162);

    const lg = new THREE.Object3D();
    lg.position.set(0, 0.24, 0);
    root.add(lg);
    leftGripTarget = lg;
  } else if (kind === 'palu') {
    // Real-world claw hammer (~0.33 m total): contoured rubberized handle + forged steel head
    add(root, new THREE.CylinderGeometry(0.014, 0.016, 0.30, 12), matWood, 0, 0.10, 0);
    add(root, new THREE.CylinderGeometry(0.0185, 0.0195, 0.145, 12), matRubber, 0, 0.01, 0);
    const collar = trackMat(new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.5 }));
    add(root, new THREE.CylinderGeometry(0.019, 0.019, 0.02, 12), collar, 0, 0.085, 0);

    // Hammer neck + cylindrical bell face (+Z) + curved nail-pulling claw (-Z)
    add(root, new THREE.BoxGeometry(0.032, 0.034, 0.056), matSteel, 0, 0.255, 0);
    add(root, new THREE.CylinderGeometry(0.017, 0.015, 0.055, 14), matChrome, 0, 0.255, 0.048, Math.PI * 0.5, 0, 0);
    const clawShape = new THREE.Shape();
    clawShape.moveTo(0, 0.016);
    clawShape.quadraticCurveTo(-0.038, 0.014, -0.068, -0.026);
    clawShape.lineTo(-0.055, -0.034);
    clawShape.quadraticCurveTo(-0.030, -0.002, 0, -0.006);
    clawShape.closePath();
    const clawGeo = new THREE.ExtrudeGeometry(clawShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
    });
    clawGeo.translate(0, 0, -0.014);
    clawGeo.rotateY(-Math.PI * 0.5);
    add(root, clawGeo, matSteel, 0, 0.255, -0.022);
  } else if (kind === 'obeng') {
    // Real-world Phillips screwdriver (~0.24 m total): fluted ergonomic grip + chrome-vanadium shank
    const matHandle = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.08 }),
    );
    const matYellow = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 }),
    );
    // Fluted handle along Z (-0.05 .. +0.06)
    const pts = [
      new THREE.Vector2(0, -0.062),
      new THREE.Vector2(0.013, -0.058),
      new THREE.Vector2(0.017, -0.03),
      new THREE.Vector2(0.013, 0.01),
      new THREE.Vector2(0.0175, 0.042),
      new THREE.Vector2(0.012, 0.058),
      new THREE.Vector2(0, 0.060),
    ];
    const hGeo = new THREE.LatheGeometry(pts, 12);
    hGeo.rotateX(Math.PI * 0.5);
    add(root, hGeo, matHandle, 0, 0, 0);
    add(root, new THREE.CylinderGeometry(0.017, 0.017, 0.022, 12), matYellow, 0, 0, 0.042, Math.PI * 0.5, 0, 0);
    // Chrome shaft extending forward (+Z) + hardened magnetic tip
    add(root, new THREE.CylinderGeometry(0.0036, 0.0036, 0.135, 10), matChrome, 0, 0, 0.125, Math.PI * 0.5, 0, 0);
    add(root, new THREE.ConeGeometry(0.0038, 0.016, 8), matSteel, 0, 0, 0.198, Math.PI * 0.5, 0, 0);
  } else if (kind === 'bor') {
    // Real-world cordless power drill (~0.22 m long, ~0.23 m high)
    const matBody = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.46, metalness: 0.12 }),
    );
    const matAccent = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 }),
    );
    // Ergonomic grip (origin at grip center) + lithium battery pack at base
    add(root, new THREE.CylinderGeometry(0.021, 0.023, 0.12, 12), matRubber, 0, 0.0, 0, 0.22, 0, 0);
    add(root, new THREE.BoxGeometry(0.064, 0.042, 0.095), matRubber, 0, -0.078, -0.018);
    add(root, new THREE.BoxGeometry(0.066, 0.012, 0.097), matAccent, 0, -0.056, -0.018);
    // Trigger switch
    add(root, new THREE.BoxGeometry(0.014, 0.026, 0.024), matAccent, 0, 0.042, 0.026);
    // Motor barrel housing (+Z forward) + vents
    add(root, new THREE.CylinderGeometry(0.032, 0.034, 0.145, 16), matBody, 0, 0.095, 0.025, Math.PI * 0.5, 0, 0);
    add(root, new THREE.CylinderGeometry(0.026, 0.032, 0.028, 16), matRubber, 0, 0.095, 0.108, Math.PI * 0.5, 0, 0);
    // Rotating chuck + spiral drill bit
    const spinGrp = new THREE.Group();
    spinGrp.position.set(0, 0.095, 0.12);
    root.add(spinGrp);
    add(spinGrp, new THREE.CylinderGeometry(0.022, 0.025, 0.042, 14), matSteel, 0, 0, 0.02, Math.PI * 0.5, 0, 0);
    add(spinGrp, new THREE.CylinderGeometry(0.012, 0.02, 0.016, 12), matChrome, 0, 0, 0.048, Math.PI * 0.5, 0, 0);
    add(spinGrp, new THREE.CylinderGeometry(0.0045, 0.0045, 0.088, 10), matChrome, 0, 0, 0.095, Math.PI * 0.5, 0, 0);
    // Subtle spiral flute collars for visible rotation
    for (let f = 0; f < 3; f++) {
      add(spinGrp, new THREE.BoxGeometry(0.011, 0.003, 0.014), matSteel, 0, 0, 0.068 + f * 0.022, 0, 0, f * 0.9);
    }
    spinPart = spinGrp;
  } else if (kind === 'teropong') {
    // Real-world tactical/birding binoculars (~0.17 m wide x 0.16 m long)
    const matLens = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.35,
        roughness: 0.08,
        metalness: 0.85,
      }),
    );
    ([-0.042, 0.042] as const).forEach((ox) => {
      // Eyepiece + prism housing + objective barrel (+Z forward)
      add(root, new THREE.CylinderGeometry(0.017, 0.017, 0.036, 14), matRubber, ox, 0, -0.055, Math.PI * 0.5, 0, 0);
      add(root, new THREE.CylinderGeometry(0.024, 0.021, 0.068, 14), matRubber, ox, 0, -0.008, Math.PI * 0.5, 0, 0);
      add(root, new THREE.CylinderGeometry(0.028, 0.024, 0.062, 16), matSteel, ox, 0, 0.052, Math.PI * 0.5, 0, 0);
      add(root, new THREE.CylinderGeometry(0.024, 0.024, 0.008, 16), matLens, ox, 0, 0.082, Math.PI * 0.5, 0, 0);
      add(root, new THREE.CylinderGeometry(0.014, 0.014, 0.008, 14), matLens, ox, 0, -0.072, Math.PI * 0.5, 0, 0);
    });
    // Center hinge bridge + knurled focus wheel
    add(root, new THREE.BoxGeometry(0.068, 0.020, 0.042), matSteel, 0, 0, 0.012);
    add(root, new THREE.CylinderGeometry(0.013, 0.013, 0.034, 14), matChrome, 0, 0.016, 0.002, Math.PI * 0.5, 0, 0);

    const lg = new THREE.Object3D();
    lg.position.set(0.046, 0, 0.02);
    root.add(lg);
    leftGripTarget = lg;
  } else if (kind === 'gergaji') {
    // Real-world carpenter handsaw (~0.54 m length): D-handle + tapered spring-steel toothed blade
    const matPlastic = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 }),
    );
    const matBrass = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.28, metalness: 0.82 }),
    );
    // D-handle frame around origin (0,0,0)
    add(root, new THREE.CylinderGeometry(0.016, 0.016, 0.115, 10), matRubber, 0, 0, -0.01);
    add(root, new THREE.BoxGeometry(0.026, 0.028, 0.095), matPlastic, 0, 0.062, 0.024);
    add(root, new THREE.BoxGeometry(0.026, 0.028, 0.095), matPlastic, 0, -0.062, 0.024);
    add(root, new THREE.BoxGeometry(0.028, 0.148, 0.038), matPlastic, 0, 0, 0.065);
    // 3 brass mounting rivets
    [-0.042, 0.0, 0.042].forEach((ry) => {
      add(root, new THREE.CylinderGeometry(0.007, 0.007, 0.032, 10), matBrass, 0, ry, 0.072, 0, 0, Math.PI * 0.5);
    });
    // Tapered steel saw blade extending forward (+Z)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.072, 0.068);
    bladeShape.lineTo(0.51, 0.028);
    bladeShape.lineTo(0.51, -0.022);
    bladeShape.lineTo(0.072, -0.065);
    bladeShape.closePath();
    const bGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.003, bevelEnabled: false });
    bGeo.translate(0, 0, -0.0015);
    bGeo.rotateY(-Math.PI * 0.5);
    add(root, bGeo, matChrome, 0, 0, 0);
    // Visible serrated saw teeth along bottom edge
    for (let t = 0; t < 24; t++) {
      const zt = 0.088 + t * 0.0175;
      const frac = (zt - 0.072) / 0.438;
      const yt = THREE.MathUtils.lerp(-0.068, -0.025, frac);
      add(root, new THREE.ConeGeometry(0.0045, 0.011, 3), matSteel, 0, yt, zt, Math.PI, 0, 0);
    }
  } else if (kind === 'lem') {
    // Real-world multi-purpose PVA / wood glue bottle (~0.175 m tall)
    const matBottle = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.44 }));
    const matLabel = trackMat(new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.52 }));
    const matCap = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
    add(root, new THREE.CylinderGeometry(0.028, 0.031, 0.115, 16), matBottle, 0, 0.005, 0);
    add(root, new THREE.CylinderGeometry(0.0295, 0.0305, 0.065, 16), matLabel, 0, 0.002, 0);
    add(root, new THREE.CylinderGeometry(0.015, 0.028, 0.022, 16), matBottle, 0, 0.072, 0);
    add(root, new THREE.CylinderGeometry(0.015, 0.016, 0.016, 14), matCap, 0, 0.088, 0);
    add(root, new THREE.ConeGeometry(0.009, 0.036, 12), matCap, 0, 0.112, 0);
  } else if (kind === 'lakban') {
    // Real-world packing / duct tape roll (11.5 cm OD, 5 cm width, hollow cardboard core)
    const matTape = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc29864, roughness: 0.24, metalness: 0.06 }),
    );
    const matCore = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5332, roughness: 0.85 }));
    const tapeShape = new THREE.Shape();
    tapeShape.absarc(0, 0, 0.058, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.038, 0, Math.PI * 2, true);
    tapeShape.holes.push(hole);
    const tGeo = new THREE.ExtrudeGeometry(tapeShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0015,
      bevelSegments: 1,
    });
    tGeo.translate(0, 0, -0.024);
    tGeo.rotateY(Math.PI * 0.5); // hole axis along X so hand grips through/across rim naturally
    add(root, tGeo, matTape, 0, 0.026, 0.018);

    const coreShape = new THREE.Shape();
    coreShape.absarc(0, 0, 0.039, 0, Math.PI * 2, false);
    const coreHole = new THREE.Path();
    coreHole.absarc(0, 0, 0.034, 0, Math.PI * 2, true);
    coreShape.holes.push(coreHole);
    const cGeo = new THREE.ExtrudeGeometry(coreShape, { depth: 0.050, bevelEnabled: false });
    cGeo.translate(0, 0, -0.025);
    cGeo.rotateY(Math.PI * 0.5);
    add(root, cGeo, matCore, 0, 0.026, 0.018);

    // Loose peeled tape flap extending slightly forward
    add(root, new THREE.BoxGeometry(0.048, 0.002, 0.046), matTape, 0, 0.072, 0.052, 0.42, 0, 0);
  } else if (kind === 'tangga') {
    // Compact carried extension ladder (~1.85m folded aluminum ladder held under/with arm)
    const matAlu = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 }),
    );
    ([-0.19, 0.19] as const).forEach((rx) => {
      add(root, new THREE.BoxGeometry(0.028, 0.055, 1.85), matAlu, rx, 0.04, 0.22);
      add(root, new THREE.BoxGeometry(0.034, 0.06, 0.04), matRubber, rx, 0.04, -0.70);
      add(root, new THREE.BoxGeometry(0.034, 0.06, 0.04), matRubber, rx, 0.04, 1.14);
    });
    for (let z = -0.56; z <= 1.02; z += 0.26) {
      add(root, new THREE.CylinderGeometry(0.013, 0.013, 0.36, 10), matAlu, 0, 0.04, z, 0, 0, Math.PI * 0.5);
    }
  } else {
    // pancing: Realistic 2.15 m Carbon Spinning Fishing Rod + Spinning Reel + Guides + Flex Tip
    const matCork = trackMat(
      new THREE.MeshStandardMaterial({ map: makeWoodGrainTex(trackTex, '#c59d6d', '#9e7448'), roughness: 0.82 }),
    );
    const matBlank = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.45 }),
    );
    const matBlueMetal = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.82 }),
    );
    // Cork handle (-0.28 .. +0.16 along Z) + reel seat
    add(root, new THREE.CylinderGeometry(0.014, 0.015, 0.44, 12), matCork, 0, 0, -0.04, Math.PI * 0.5, 0, 0);
    add(root, new THREE.CylinderGeometry(0.016, 0.016, 0.09, 12), matRubber, 0, 0, 0.06, Math.PI * 0.5, 0, 0);

    // Spinning reel mounted beneath rod grip
    add(root, new THREE.BoxGeometry(0.016, 0.045, 0.022), matSteel, 0, -0.028, 0.06);
    add(root, new THREE.BoxGeometry(0.036, 0.052, 0.068), matSteel, 0, -0.062, 0.05);
    add(root, new THREE.CylinderGeometry(0.024, 0.024, 0.042, 14), matBlueMetal, 0, -0.056, 0.098, Math.PI * 0.5, 0, 0);
    // Reel crank arm + knob on right side
    add(root, new THREE.BoxGeometry(0.026, 0.009, 0.009), matChrome, -0.028, -0.065, 0.042);
    add(root, new THREE.BoxGeometry(0.009, 0.038, 0.009), matChrome, -0.040, -0.082, 0.042);
    add(root, new THREE.CylinderGeometry(0.008, 0.008, 0.022, 10), matRubber, -0.046, -0.10, 0.042, 0, 0, Math.PI * 0.5);

    // Lower rod shaft (0.18 .. 1.05 m)
    add(root, new THREE.CylinderGeometry(0.0075, 0.011, 0.90, 12), matBlank, 0, 0, 0.62, Math.PI * 0.5, 0, 0);
    // Ceramic line guides along lower shaft
    [0.42, 0.74, 1.02].forEach((gz, gi) => {
      const r = 0.016 - gi * 0.003;
      add(root, new THREE.TorusGeometry(r, 0.0022, 6, 12), matChrome, 0, -r - 0.006, gz);
    });

    // Flexible upper rod tip group (1.06 .. 1.95 m -> total ~2.15 m rod!)
    const flexGrp = new THREE.Group();
    flexGrp.position.set(0, 0, 1.06);
    root.add(flexGrp);
    add(flexGrp, new THREE.CylinderGeometry(0.0028, 0.0074, 0.90, 10), matBlank, 0, 0, 0.45, Math.PI * 0.5, 0, 0);
    [0.26, 0.54, 0.86].forEach((gz, gi) => {
      const r = 0.008 - gi * 0.0016;
      add(flexGrp, new THREE.TorusGeometry(r, 0.0016, 6, 10), matChrome, 0, -r - 0.003, gz);
    });
    const tipAnchor = new THREE.Object3D();
    tipAnchor.position.set(0, -0.006, 0.90);
    flexGrp.add(tipAnchor);
    rodFlexGroup = flexGrp;
    rodTipAnchor = tipAnchor;

    const lg = new THREE.Object3D();
    lg.position.set(0, 0, 0.24);
    root.add(lg);
    leftGripTarget = lg;
  }

  return { root, leftGripTarget, spinPart, rodTipAnchor, rodFlexGroup, dispose };
}

/** Realistic 60L Camping Backpack worn on character's spine (world meters, scaled to rig on mount) */
export function buildCampingBackpackProp(): { root: THREE.Group; dispose: () => void } {
  const { trackMat, add, dispose } = createPropTracker();
  const root = new THREE.Group();
  root.name = 'TasCamping60L';

  const matPackMain = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f5233, roughness: 0.78 }));
  const matPackTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xc26d2d, roughness: 0.72 }));
  const matStrap = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.82 }));
  const matMatras = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.75 }));
  const matBuckle = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.7 }));
  const matBottle = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 }));

  // Main upright pack body (~0.56 m tall x 0.33 m wide x 0.21 m deep, back panel at z = 0)
  add(root, new THREE.BoxGeometry(0.32, 0.48, 0.19), matPackMain, 0, 0.04, -0.105);
  // Top drawstring hood / lid flap
  add(root, new THREE.BoxGeometry(0.33, 0.11, 0.21), matPackTrim, 0, 0.30, -0.11);
  // Twin compression straps + buckles on back
  ([-0.085, 0.085] as const).forEach((sx) => {
    add(root, new THREE.BoxGeometry(0.022, 0.34, 0.014), matStrap, sx, 0.15, -0.205);
    add(root, new THREE.BoxGeometry(0.028, 0.026, 0.018), matBuckle, sx, 0.14, -0.21);
  });
  // Rear zippered gear pouch
  add(root, new THREE.BoxGeometry(0.24, 0.22, 0.055), matPackTrim, 0, -0.02, -0.215);
  // Side mesh pockets + stainless canteen bottle
  add(root, new THREE.BoxGeometry(0.045, 0.18, 0.11), matStrap, -0.175, -0.08, -0.10);
  add(root, new THREE.BoxGeometry(0.045, 0.18, 0.11), matStrap, 0.175, -0.08, -0.10);
  add(root, new THREE.CylinderGeometry(0.036, 0.036, 0.19, 12), matBottle, -0.185, -0.01, -0.10);
  // Rolled sleeping mat strapped cleanly across top
  add(root, new THREE.CylinderGeometry(0.068, 0.068, 0.38, 14), matMatras, 0, 0.40, -0.11, 0, 0, Math.PI * 0.5);
  // Padded shoulder straps wrapping forward (+Z toward character chest)
  ([-0.105, 0.105] as const).forEach((sx) => {
    add(root, new THREE.BoxGeometry(0.052, 0.36, 0.025), matStrap, sx, 0.08, 0.005);
    add(root, new THREE.BoxGeometry(0.048, 0.032, 0.12), matStrap, sx, 0.25, 0.055);
  });

  return { root, dispose };
}

/** Realistic Fishing Bucket (Timba Pancing ~0.28 m tall) that holds caught fish */
export function buildFishingBucketProp(): BuiltBucketProp {
  const { trackGeo, trackMat, add, dispose } = createPropTracker();
  const root = new THREE.Group();
  root.name = 'TimbaPancing';

  const matPlastic = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.44, side: THREE.DoubleSide }),
  );
  const matRim = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.38 }));
  const matWire = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 }));
  const matWater = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      roughness: 0.12,
      metalness: 0.15,
    }),
  );

  // Hollow tapered bucket shell via LatheGeometry (ground flush at y = 0)
  const pts = [
    new THREE.Vector2(0.0, 0.004),
    new THREE.Vector2(0.105, 0.004),
    new THREE.Vector2(0.132, 0.265),
    new THREE.Vector2(0.140, 0.275),
    new THREE.Vector2(0.126, 0.275),
    new THREE.Vector2(0.098, 0.012),
    new THREE.Vector2(0.0, 0.012),
  ];
  add(root, new THREE.LatheGeometry(pts, 18), matPlastic);
  add(root, new THREE.TorusGeometry(0.135, 0.009, 8, 22), matRim, 0, 0.275, 0, Math.PI * 0.5, 0, 0);

  // Curved steel wire bail handle arched to the side
  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.138, 0.26, 0),
    new THREE.Vector3(-0.12, 0.39, 0.08),
    new THREE.Vector3(0, 0.42, 0.10),
    new THREE.Vector3(0.12, 0.39, 0.08),
    new THREE.Vector3(0.138, 0.26, 0),
  ]);
  add(root, new THREE.TubeGeometry(bailCurve, 16, 0.004, 6, false), matWire);

  const waterMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.118, 18)), matWater);
  waterMesh.rotation.x = -Math.PI * 0.5;
  waterMesh.position.y = 0.18;
  root.add(waterMesh);

  const fishSlot = new THREE.Group();
  fishSlot.position.y = 0.13;
  root.add(fishSlot);

  return { root, waterMesh, fishSlot, dispose };
}

/** Flexible World Extension Ladder (2.0 m to 10.5 m real-world aluminum ladder) */
export function buildFlexibleWorldLadder(): BuiltLadderProp {
  const { trackMat, add, dispose } = createPropTracker();
  const root = new THREE.Group();
  root.name = 'TanggaEkstensiDunia';

  const matAlu = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.26, metalness: 0.88 }));
  const matAluDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.78 }));
  const matRubber = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 }));

  // Pivot origin at bottom center between rubber feet (y = 0)
  // Base section rails (unit height 1.0 scaled along Y)
  const leftRail = add(root, new THREE.BoxGeometry(0.034, 1.0, 0.068), matAlu, -0.21, 0.5, 0);
  const rightRail = add(root, new THREE.BoxGeometry(0.034, 1.0, 0.068), matAlu, 0.21, 0.5, 0);
  // Rubber foot pads & top wall bumpers
  add(root, new THREE.BoxGeometry(0.056, 0.045, 0.092), matRubber, -0.21, 0.02, 0);
  add(root, new THREE.BoxGeometry(0.056, 0.045, 0.092), matRubber, 0.21, 0.02, 0);
  const topLeftCap = add(root, new THREE.BoxGeometry(0.048, 0.05, 0.085), matRubber, -0.21, 2.0, 0);
  const topRightCap = add(root, new THREE.BoxGeometry(0.048, 0.05, 0.085), matRubber, 0.21, 2.0, 0);

  // Locking sleeve collars mid-ladder
  const lockLeft = add(root, new THREE.BoxGeometry(0.046, 0.14, 0.082), matAluDark, -0.21, 1.2, 0);
  const lockRight = add(root, new THREE.BoxGeometry(0.046, 0.14, 0.082), matAluDark, 0.21, 1.2, 0);

  // Pre-build 38 non-slip aluminum rungs (up to 10.64 m @ 0.28 m spacing)
  const rungs: THREE.Mesh[] = [];
  for (let i = 0; i < 38; i++) {
    const rung = add(
      root,
      new THREE.CylinderGeometry(0.014, 0.014, 0.40, 10),
      matAlu,
      0,
      0.28 + i * 0.28,
      0,
      0,
      0,
      Math.PI * 0.5,
    );
    rungs.push(rung);
  }

  const setHeight = (heightM: number) => {
    const h = THREE.MathUtils.clamp(heightM, 1.8, 10.6);
    leftRail.scale.y = h;
    leftRail.position.y = h * 0.5;
    rightRail.scale.y = h;
    rightRail.position.y = h * 0.5;
    topLeftCap.position.y = h;
    topRightCap.position.y = h;
    lockLeft.position.y = Math.min(h * 0.55, 2.2);
    lockRight.position.y = Math.min(h * 0.55, 2.2);
    for (let i = 0; i < rungs.length; i++) {
      const y = 0.28 + i * 0.28;
      rungs[i].visible = y <= h - 0.12;
    }
  };

  setHeight(3.8);
  return { root, setHeight, dispose };
}
