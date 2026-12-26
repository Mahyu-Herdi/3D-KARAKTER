import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export interface ScoopyRig {
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  bodyGroup: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  headSpot: THREE.PointLight;
  targetX: number;
  targetZ: number;
  targetRotY: number;
  dispose: () => void;
}

function createPlateTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 112;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('B 4412 ZN', c.width / 2, 48);
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('08 · 29', c.width / 2, 86);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSpeedoTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2ece0';
  ctx.fillRect(0, 0, c.width, c.height);
  // Dial face
  ctx.beginPath();
  ctx.arc(128, 92, 66, 0, Math.PI * 2);
  ctx.fillStyle = '#1f2937';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();
  // Ticks
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 44, 92 + Math.sin(a) * 44);
    ctx.lineTo(128 + Math.cos(a) * 56, 92 + Math.sin(a) * 56);
    ctx.strokeStyle = i >= 8 ? '#de5e47' : '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Needle
  const na = Math.PI * 0.92;
  ctx.beginPath();
  ctx.moveTo(128, 92);
  ctx.lineTo(128 + Math.cos(na) * 48, 92 + Math.sin(na) * 48);
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 92, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  // Small LCD box
  ctx.fillStyle = '#385c4e';
  ctx.fillRect(98, 114, 60, 22);
  ctx.fillStyle = '#dcfce7';
  ctx.font = '600 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('1284 km', 128, 129);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildScoopyProp(
  scene: THREE.Scene,
  contactTex: THREE.Texture,
  maxAniso: number,
  initialShadowOpacity: number,
): ScoopyRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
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
    r = 0,
    castShadow = true,
  ) => {
    const geo = trackGeo(
      r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d),
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addCyl = (
    parent: THREE.Object3D,
    rt: number,
    rb: number,
    h: number,
    seg: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    castShadow = true,
  ) => {
    const geo = trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // --- Materials (distinct gloss cream / coral vs matte tire / chrome / leather) ---
  const matCream = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1ece1,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    }),
  );
  const matCoral = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc94c38,
      roughness: 0.26,
      metalness: 0.05,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16,
    }),
  );
  const matLeather = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.68 }));
  const matLeatherDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x674124, roughness: 0.76 }));
  const matMatteDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.84 }));
  const matTire = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.92 }));
  const matChrome = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.16, metalness: 0.92 }),
  );
  const matAlloy = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.28, metalness: 0.82 }),
  );
  const matMirrorGlass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbdd7e8, roughness: 0.08, metalness: 0.95 }),
  );
  const matAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.25,
      roughness: 0.22,
    }),
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e1,
      emissive: 0xffe4a3,
      emissiveIntensity: 0.65,
      roughness: 0.14,
      metalness: 0.08,
    }),
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  const plateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPlateTexture(maxAniso)),
      roughness: 0.45,
      metalness: 0.15,
    }),
  );
  const speedoMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createSpeedoTexture(maxAniso)),
      roughness: 0.35,
    }),
  );

  // --- Root & Contact Shadow ---
  const root = new THREE.Group();
  root.name = 'MotorScoopy';
  root.scale.setScalar(1.45);
  scene.add(root);

  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.75, 3.05));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: initialShadowOpacity,
      depthWrite: false,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.009;
  root.add(contactShadow);

  // Body group carries gentle idle engine vibration when running
  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'ScoopyBody';
  root.add(bodyGroup);

  // --- Wheel Builder (balloon 12" tire, outer radius = 0.36 -> flush at y = 0.000!) ---
  const buildWheel = (zPos: number, isFront: boolean): THREE.Group => {
    const wg = new THREE.Group();
    wg.name = isFront ? 'FrontWheel' : 'RearWheel';
    wg.position.set(0, 0.36, zPos);
    root.add(wg);

    // Fat retro balloon tire (torus outer radius = 0.255 + 0.105 = 0.360)
    const tireGeo = trackGeo(new THREE.TorusGeometry(0.255, 0.105, 16, 36));
    const tire = new THREE.Mesh(tireGeo, matTire);
    tire.rotation.y = Math.PI / 2;
    tire.scale.set(1, 1, 1.04);
    tire.castShadow = true;
    tire.receiveShadow = true;
    wg.add(tire);

    // Subtle matte center tread band to reinforce blocky/clean feel
    addCyl(wg, 0.356, 0.356, 0.08, 28, matTire, 0, 0, 0, 0, 0, Math.PI / 2);

    // Outer silver alloy rim
    addCyl(wg, 0.205, 0.205, 0.13, 24, matAlloy, 0, 0, 0, 0, 0, Math.PI / 2);
    // Inner dark recessed barrel
    addCyl(wg, 0.175, 0.175, 0.142, 20, matMatteDark, 0, 0, 0, 0, 0, Math.PI / 2);

    // 5-spoke classic star rim
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = addBox(wg, 0.16, 0.185, 0.048, matAlloy, 0, 0, 0, 0.008, false);
      spoke.position.set(0, Math.cos(a) * 0.092, Math.sin(a) * 0.092);
      spoke.rotation.x = a;
    }

    // Center hub + chrome axle cap
    addCyl(wg, 0.072, 0.072, 0.20, 16, matMatteDark, 0, 0, 0, 0, 0, Math.PI / 2);
    addCyl(wg, 0.04, 0.04, 0.245, 12, matChrome, 0, 0, 0, 0, 0, Math.PI / 2);

    // Front brake disc rotor & coral caliper
    if (isFront) {
      addCyl(wg, 0.145, 0.145, 0.016, 20, matChrome, -0.095, 0, 0, 0, 0, Math.PI / 2, false);
    }
    return wg;
  };

  const frontWheel = buildWheel(0.86, true);
  const rearWheel = buildWheel(-0.82, false);

  // --- Front Fork & Rounded Cream Fender ---
  [-0.145, 0.145].forEach((x) => {
    const fork = addCyl(bodyGroup, 0.036, 0.036, 0.56, 12, matMatteDark, x, 0.60, 0.77, -0.27, 0, 0);
    fork.castShadow = true;
    addCyl(bodyGroup, 0.025, 0.025, 0.26, 10, matChrome, x, 0.86, 0.70, -0.27, 0, 0);
  });
  // Brake caliper accent
  addBox(bodyGroup, 0.055, 0.10, 0.08, matCoral, -0.11, 0.44, 0.76, 0.012);

  // Iconic rounded front fender hugging front tire
  const frontFender = addBox(bodyGroup, 0.30, 0.13, 0.58, matCream, 0, 0.76, 0.88, 0.055);
  frontFender.rotation.x = 0.08;
  const fenderTail = addBox(bodyGroup, 0.29, 0.18, 0.14, matCream, 0, 0.65, 0.61, 0.04);
  fenderTail.rotation.x = -0.35;
  addBox(bodyGroup, 0.12, 0.045, 0.38, matCoral, 0, 0.818, 0.88, 0.014);

  // --- Front Apron / Iconic Retro Leg Shield ---
  const apronLower = addBox(bodyGroup, 0.62, 0.66, 0.36, matCream, 0, 0.76, 0.58, 0.075);
  apronLower.rotation.x = -0.24;
  const apronUpper = addBox(bodyGroup, 0.58, 0.50, 0.34, matCream, 0, 1.13, 0.50, 0.075);
  apronUpper.rotation.x = -0.26;
  // Dark inner leg-shield backing facing rider
  const shieldBack = addBox(bodyGroup, 0.54, 0.86, 0.12, matMatteDark, 0, 0.88, 0.37, 0.03);
  shieldBack.rotation.x = -0.24;
  // Subtle front inner pocket + coral bag hook
  addBox(bodyGroup, 0.44, 0.22, 0.06, matMatteDark, 0, 0.84, 0.32, 0.02);
  addBox(bodyGroup, 0.07, 0.08, 0.06, matCoral, 0, 1.00, 0.33, 0.015);
  // Coral vertical tie strip on front nose
  const tie = addBox(bodyGroup, 0.18, 0.28, 0.06, matCoral, 0, 1.14, 0.69, 0.018);
  tie.rotation.x = -0.26;

  // --- Signature Scoopy Oval/Round Projector Headlight Pod ---
  const hlGroup = new THREE.Group();
  hlGroup.position.set(0, 0.96, 0.775);
  hlGroup.rotation.x = -0.14;
  bodyGroup.add(hlGroup);
  // Cream housing pod
  addCyl(hlGroup, 0.195, 0.21, 0.13, 24, matCream, 0, 0, -0.02, Math.PI / 2, 0, 0);
  // Chrome bezel ring
  const bezelGeo = trackGeo(new THREE.TorusGeometry(0.165, 0.024, 12, 28));
  const bezel = new THREE.Mesh(bezelGeo, matChrome);
  bezel.position.set(0, 0, 0.04);
  hlGroup.add(bezel);
  // Glowing LED lens
  addCyl(hlGroup, 0.155, 0.155, 0.045, 24, headlightMat, 0, 0, 0.035, Math.PI / 2, 0, 0, false);

  // Soft headlight glow cone (intensity adjusts cleanly in Light/Dark mode)
  const beamGeo = trackGeo(new THREE.ConeGeometry(0.75, 2.35, 20, 1, true));
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe9b5,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, 0.80, 1.98);
  beamMesh.rotation.x = Math.PI / 2 + 0.14;
  bodyGroup.add(beamMesh);

  const headSpot = new THREE.PointLight(0xffdf9e, 0.9, 7.5, 2);
  headSpot.position.set(0, 0.95, 1.15);
  bodyGroup.add(headSpot);

  // Front integrated amber turn signals on cheeks
  [-0.25, 0.25].forEach((x) => {
    const blinker = addBox(bodyGroup, 0.095, 0.16, 0.06, matAmber, x, 0.96, 0.72, 0.022, false);
    blinker.rotation.x = -0.24;
  });

  // --- Step-Through Flat Floorboard & Side Skirts ---
  addBox(bodyGroup, 0.56, 0.10, 0.90, matMatteDark, 0, 0.36, 0.06, 0.028);
  // Anti-slip rubber deck ribs
  for (let i = -2; i <= 2; i++) {
    addBox(bodyGroup, 0.045, 0.018, 0.62, matAlloy, i * 0.1, 0.415, 0.04, 0.004, false);
  }
  // Cream side fairing skirts running along bottom edge
  [-0.29, 0.29].forEach((x) => {
    addBox(bodyGroup, 0.08, 0.13, 0.92, matCream, x, 0.34, 0.06, 0.028);
    addBox(bodyGroup, 0.09, 0.042, 0.74, matCoral, x, 0.34, 0.05, 0.01);
  });

  // --- Curved Retro "Egg-Shaped" Rear Body Pod ---
  // Front sloped seat pedestal
  const frontPod = addBox(bodyGroup, 0.56, 0.46, 0.48, matCream, 0, 0.64, -0.22, 0.075);
  frontPod.rotation.x = 0.08;
  // Main rounded Scoopy rear pod
  addBox(bodyGroup, 0.72, 0.48, 0.88, matCream, 0, 0.69, -0.66, 0.115);
  // Upper sculpted tail fairing
  const tailCap = addBox(bodyGroup, 0.60, 0.26, 0.48, matCream, 0, 0.82, -0.84, 0.085);
  tailCap.rotation.x = -0.18;
  // Signature Coral retro side panels & emblem stripe on both flanks
  [-0.36, 0.36].forEach((x) => {
    const stripe = addBox(bodyGroup, 0.055, 0.22, 0.62, matCoral, x, 0.70, -0.66, 0.028);
    stripe.rotation.x = -0.06;
    addBox(bodyGroup, 0.062, 0.045, 0.34, matChrome, x, 0.71, -0.64, 0.01);
  });

  // --- Rear Mudguard, License Plate & Iconic Glowing Taillight ---
  const mudguard = addBox(bodyGroup, 0.30, 0.34, 0.14, matMatteDark, 0, 0.46, -1.16, 0.032);
  mudguard.rotation.x = 0.28;
  const plate = addBox(bodyGroup, 0.30, 0.14, 0.028, plateMat, 0, 0.48, -1.24, 0.006, false);
  plate.rotation.x = 0.28;

  // Classic round ruby taillight pod + rear blinkers
  addCyl(bodyGroup, 0.125, 0.135, 0.08, 20, matChrome, 0, 0.74, -1.11, Math.PI / 2, 0, 0);
  addCyl(bodyGroup, 0.105, 0.105, 0.05, 20, taillightMat, 0, 0.74, -1.135, Math.PI / 2, 0, 0, false);
  [-0.22, 0.22].forEach((x) => {
    addBox(bodyGroup, 0.10, 0.08, 0.05, matAmber, x, 0.72, -1.10, 0.018, false);
  });

  // --- Rounded Dual-Tone Tan Cognac Leather Seat ---
  addBox(bodyGroup, 0.46, 0.13, 0.86, matLeather, 0, 0.96, -0.52, 0.058);
  addBox(bodyGroup, 0.49, 0.065, 0.44, matLeatherDark, 0, 0.94, -0.34, 0.028);
  addBox(bodyGroup, 0.48, 0.06, 0.40, matLeather, 0, 0.985, -0.74, 0.026);
  // Subtle leather bolster stitching seam
  addBox(bodyGroup, 0.495, 0.022, 0.04, matLeatherDark, 0, 0.99, -0.53, 0.006);

  // --- Chrome U-Shaped Rear Grab Rail ---
  [-0.26, 0.26].forEach((x) => {
    addCyl(bodyGroup, 0.024, 0.024, 0.34, 10, matChrome, x, 0.98, -0.96, Math.PI / 2 - 0.16, 0, 0);
  });
  addCyl(bodyGroup, 0.024, 0.024, 0.54, 10, matChrome, 0, 0.955, -1.12, 0, 0, Math.PI / 2);

  // --- Steering Column, Handlebar Cowl, Speedometer & Iconic Round Mirrors ---
  addCyl(bodyGroup, 0.065, 0.08, 0.28, 12, matCream, 0, 1.32, 0.44, -0.22, 0, 0);
  addBox(bodyGroup, 0.38, 0.18, 0.28, matCream, 0, 1.44, 0.41, 0.065);
  // Speedometer face angled towards rider (-Z)
  const speedo = addBox(bodyGroup, 0.26, 0.15, 0.03, speedoMat, 0, 1.48, 0.295, 0.012, false);
  speedo.rotation.x = -0.38;
  // Chrome handlebar tubes + rubber grips + brake levers
  [-1, 1].forEach((side) => {
    const bar = addCyl(
      bodyGroup,
      0.026,
      0.026,
      0.26,
      10,
      matChrome,
      side * 0.26,
      1.43,
      0.38,
      0,
      side * 0.22,
      Math.PI / 2,
    );
    bar.castShadow = true;
    const grip = addCyl(
      bodyGroup,
      0.034,
      0.034,
      0.16,
      10,
      matMatteDark,
      side * 0.40,
      1.43,
      0.35,
      0,
      side * 0.22,
      Math.PI / 2,
    );
    grip.castShadow = true;
    // Brake lever
    addBox(bodyGroup, 0.13, 0.018, 0.022, matChrome, side * 0.38, 1.41, 0.425, 0.005);
    // Iconic round chrome mirror stalks + circular mirror heads
    const stalk = addCyl(
      bodyGroup,
      0.012,
      0.012,
      0.26,
      8,
      matChrome,
      side * 0.29,
      1.56,
      0.38,
      0,
      0,
      -side * 0.24,
    );
    stalk.castShadow = true;
    addCyl(
      bodyGroup,
      0.095,
      0.095,
      0.032,
      18,
      matChrome,
      side * 0.33,
      1.69,
      0.38,
      Math.PI / 2,
      0,
      side * 0.18,
    );
    addCyl(
      bodyGroup,
      0.078,
      0.078,
      0.038,
      18,
      matMirrorGlass,
      side * 0.33,
      1.69,
      0.378,
      Math.PI / 2,
      0,
      side * 0.18,
      false,
    );
  });

  // --- Mechanical Details: CVT Box (+X), Exhaust Muffler (-X), Footpegs & Stand ---
  // Left CVT cover
  addBox(bodyGroup, 0.16, 0.22, 0.62, matMatteDark, 0.19, 0.36, -0.58, 0.04);
  addCyl(bodyGroup, 0.10, 0.10, 0.175, 16, matAlloy, 0.19, 0.36, -0.82, 0, 0, Math.PI / 2);
  addCyl(bodyGroup, 0.085, 0.085, 0.175, 16, matAlloy, 0.19, 0.36, -0.34, 0, 0, Math.PI / 2);
  // Kick-starter lever
  addBox(bodyGroup, 0.06, 0.03, 0.16, matChrome, 0.29, 0.39, -0.44, 0.006);

  // Right exhaust muffler + brushed chrome heat shield
  const exhaust = addCyl(bodyGroup, 0.082, 0.095, 0.64, 14, matMatteDark, -0.25, 0.34, -0.78, Math.PI / 2 - 0.12, 0, 0);
  exhaust.castShadow = true;
  const heatShield = addBox(bodyGroup, 0.03, 0.115, 0.42, matChrome, -0.335, 0.35, -0.78, 0.014);
  heatShield.rotation.x = -0.12;
  // Exhaust header pipe
  addCyl(bodyGroup, 0.032, 0.032, 0.34, 8, matAlloy, -0.22, 0.27, -0.40, Math.PI / 2 + 0.16, 0, 0);

  // Folded passenger footpegs
  [-0.31, 0.31].forEach((x) => {
    addBox(bodyGroup, 0.08, 0.04, 0.14, matAlloy, x, 0.44, -0.34, 0.01);
  });

  // Grounded sleek center/side stand legs touching y = 0.000
  [-0.18, 0.18].forEach((x) => {
    const leg = addCyl(bodyGroup, 0.018, 0.022, 0.31, 8, matMatteDark, x, 0.15, -0.18, 0.12, 0, 0);
    leg.castShadow = true;
  });
  addBox(bodyGroup, 0.40, 0.026, 0.06, matMatteDark, 0, 0.013, -0.16, 0.006);

  return {
    root,
    contactShadow,
    bodyGroup,
    frontWheel,
    rearWheel,
    headlightMat,
    taillightMat,
    beamMesh,
    beamMat,
    headSpot,
    targetX: 0,
    targetZ: -1.25,
    targetRotY: 0.48,
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
