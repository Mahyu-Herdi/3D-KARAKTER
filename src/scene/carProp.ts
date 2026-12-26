import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export interface CarRig {
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  bodyGroup: THREE.Group;
  wheels: THREE.Group[];
  paintMat: THREE.MeshPhysicalMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  headSpot: THREE.PointLight;
  targetColor: THREE.Color;
  targetX: number;
  targetZ: number;
  targetRotY: number;
  setColorHex: (hex: string) => void;
  dispose: () => void;
}

function createCarPlateTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('B 1824 BZN', c.width / 2, 40);
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('11 · 29', c.width / 2, 74);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildCarProp(
  scene: THREE.Scene,
  contactTex: THREE.Texture,
  maxAniso: number,
  initialShadowOpacity: number,
  initialHex = '#b93a32',
): CarRig {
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

  // --- Materials ---
  const targetColor = new THREE.Color(initialHex);
  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: targetColor.clone(),
      roughness: 0.22,
      metalness: 0.24,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    }),
  );
  const matTrimDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x252a32, roughness: 0.84 }));
  const matTire = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.92 }));
  const matChrome = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.16, metalness: 0.92 }),
  );
  const matAlloy = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2c9d2, roughness: 0.24, metalness: 0.84 }),
  );
  const matGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x22303c,
      roughness: 0.08,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
  );
  const matAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.22,
      roughness: 0.22,
    }),
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e1,
      emissive: 0xffe4a3,
      emissiveIntensity: 0.65,
      roughness: 0.14,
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
      map: trackTex(createCarPlateTexture(maxAniso)),
      roughness: 0.45,
      metalness: 0.15,
    }),
  );
  const matCaliper = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc94c38, roughness: 0.42, metalness: 0.2 }),
  );

  // --- Root & Contact Shadow ---
  const root = new THREE.Group();
  root.name = 'MobilVoxel';
  root.scale.setScalar(2.35);
  scene.add(root);

  const shadowGeo = trackGeo(new THREE.PlaneGeometry(2.85, 5.15));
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
  contactShadow.position.y = 0.008;
  root.add(contactShadow);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'CarBody';
  root.add(bodyGroup);

  // --- 4 Wheels (radius = 0.380 -> flush on y = 0.000!) ---
  const wheels: THREE.Group[] = [];
  const wheelCoords: [number, number, boolean][] = [
    [-0.90, 1.32, true],
    [0.90, 1.32, true],
    [-0.90, -1.30, false],
    [0.90, -1.30, false],
  ];

  wheelCoords.forEach(([wx, wz, isFront]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.38, wz);
    root.add(wg);

    const sideSign = wx < 0 ? -1 : 1;
    // Fat tire (0.265 + 0.115 = 0.380 exact outer radius)
    const tireGeo = trackGeo(new THREE.TorusGeometry(0.265, 0.115, 16, 36));
    const tire = new THREE.Mesh(tireGeo, matTire);
    tire.rotation.y = Math.PI / 2;
    tire.scale.set(1, 1, 1.18);
    tire.castShadow = true;
    tire.receiveShadow = true;
    wg.add(tire);

    // Flat blocky tread band
    addCyl(wg, 0.376, 0.376, 0.18, 28, matTire, 0, 0, 0, 0, 0, Math.PI / 2);

    // Alloy rim barrel + outer lip
    addCyl(wg, 0.225, 0.225, 0.22, 24, matAlloy, 0, 0, 0, 0, 0, Math.PI / 2);
    addCyl(wg, 0.195, 0.195, 0.232, 20, matTrimDark, 0, 0, 0, 0, 0, Math.PI / 2);

    // 5 alloy spokes
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = addBox(wg, 0.045, 0.195, 0.056, matAlloy, sideSign * 0.105, 0, 0, 0.01, false);
      spoke.position.set(sideSign * 0.105, Math.cos(a) * 0.095, Math.sin(a) * 0.095);
      spoke.rotation.x = a;
    }
    // Center chrome cap
    addCyl(wg, 0.068, 0.068, 0.255, 14, matChrome, 0, 0, 0, 0, 0, Math.PI / 2);

    if (isFront) {
      addBox(bodyGroup, 0.06, 0.13, 0.09, matCaliper, wx - sideSign * 0.06, 0.44, wz - 0.15, 0.012);
    }
    wheels.push(wg);
  });

  // --- Underbody Chassis & Matte Cladding ---
  addBox(bodyGroup, 1.72, 0.16, 4.18, matTrimDark, 0, 0.34, 0.02, 0.04);
  // Sculpted side rocker skirts
  [-0.90, 0.90].forEach((x) => {
    addBox(bodyGroup, 0.14, 0.16, 1.98, matTrimDark, x, 0.34, 0.01, 0.03);
    addBox(bodyGroup, 0.155, 0.045, 1.82, matChrome, x, 0.35, 0.01, 0.01);
  });

  // Wheel arch flares (framing all 4 tires cleanly)
  wheelCoords.forEach(([wx, wz]) => {
    const s = wx < 0 ? -1 : 1;
    addBox(bodyGroup, 0.16, 0.18, 0.92, matTrimDark, s * 0.90, 0.78, wz, 0.04);
    addBox(bodyGroup, 0.16, 0.32, 0.18, matTrimDark, s * 0.90, 0.56, wz + 0.42, 0.03);
    addBox(bodyGroup, 0.16, 0.32, 0.18, matTrimDark, s * 0.90, 0.56, wz - 0.42, 0.03);
  });

  // --- Main Painted Body (live color-changing!) ---
  // Core lower body beltline (y = 0.40 .. 1.00)
  addBox(bodyGroup, 1.86, 0.62, 4.24, paintMat, 0, 0.71, 0.02, 0.12);
  // Hood sculpted slope
  const hood = addBox(bodyGroup, 1.74, 0.20, 1.32, paintMat, 0, 0.98, 1.36, 0.07);
  hood.rotation.x = 0.07;
  // Door crease & handles
  [-0.945, 0.945].forEach((x) => {
    // Upper character crease line
    addBox(bodyGroup, 0.035, 0.045, 3.30, paintMat, x, 0.87, 0.0, 0.012);
    // Front & rear chrome door handles
    addBox(bodyGroup, 0.045, 0.045, 0.20, matChrome, x, 0.89, 0.36, 0.012);
    addBox(bodyGroup, 0.045, 0.045, 0.20, matChrome, x, 0.89, -0.58, 0.012);
    // Painted side wing mirrors
    const s = x < 0 ? -1 : 1;
    addBox(bodyGroup, 0.09, 0.07, 0.12, matTrimDark, s * 0.96, 1.08, 0.68, 0.015);
    addBox(bodyGroup, 0.20, 0.14, 0.14, paintMat, s * 1.06, 1.11, 0.68, 0.04);
    addBox(bodyGroup, 0.15, 0.09, 0.03, matGlass, s * 1.06, 1.11, 0.605, 0.01, false);
  });

  // --- Greenhouse Cabin, Tinted Windows & Painted Roof ---
  // Tinted glass core block
  const cabinGlass = addBox(bodyGroup, 1.60, 0.56, 2.28, matGlass, 0, 1.27, -0.34, 0.1);
  cabinGlass.castShadow = true;
  // Sloped front windshield glass
  const windshield = addBox(bodyGroup, 1.54, 0.62, 0.12, matGlass, 0, 1.26, 0.80, 0.03);
  windshield.rotation.x = -0.54;
  // Sloped rear hatchback window
  const rearGlass = addBox(bodyGroup, 1.52, 0.54, 0.12, matGlass, 0, 1.26, -1.52, 0.03);
  rearGlass.rotation.x = 0.42;
  // Rear wiper
  addBox(bodyGroup, 0.42, 0.03, 0.03, matTrimDark, -0.14, 1.14, -1.62, 0.008);

  // Subtle matte black B-pillars on both flanks
  [-0.808, 0.808].forEach((x) => {
    addBox(bodyGroup, 0.03, 0.52, 0.11, matTrimDark, x, 1.27, -0.22, 0.008);
    // Painted A-pillars & C-pillars
    const aPil = addBox(bodyGroup, 0.09, 0.64, 0.10, paintMat, x, 1.26, 0.78, 0.025);
    aPil.rotation.x = -0.54;
    const cPil = addBox(bodyGroup, 0.12, 0.58, 0.28, paintMat, x, 1.26, -1.44, 0.035);
    cPil.rotation.x = 0.42;
  });

  // Painted Roof Panel + Roof Spoiler + Silver Rails + Shark-Fin Antenna
  addBox(bodyGroup, 1.64, 0.12, 2.18, paintMat, 0, 1.57, -0.44, 0.055);
  const spoiler = addBox(bodyGroup, 1.58, 0.08, 0.28, paintMat, 0, 1.59, -1.56, 0.03);
  spoiler.rotation.x = -0.14;
  [-0.64, 0.64].forEach((x) => {
    addBox(bodyGroup, 0.06, 0.055, 1.66, matAlloy, x, 1.655, -0.48, 0.02);
  });
  // Shark-fin antenna
  addBox(bodyGroup, 0.06, 0.13, 0.19, paintMat, 0, 1.67, -1.24, 0.02);

  // --- Front Face: Grille, Chrome Bars, Headlights, Bumper & Plate ---
  addBox(bodyGroup, 1.88, 0.28, 0.20, matTrimDark, 0, 0.44, 2.08, 0.05);
  addBox(bodyGroup, 1.18, 0.08, 0.10, matAlloy, 0, 0.34, 2.15, 0.02);
  // Upper front grille opening + chrome twin slats
  addBox(bodyGroup, 1.14, 0.22, 0.10, matTrimDark, 0, 0.72, 2.11, 0.03);
  addBox(bodyGroup, 1.04, 0.036, 0.04, matChrome, 0, 0.76, 2.16, 0.01);
  addBox(bodyGroup, 1.04, 0.036, 0.04, matChrome, 0, 0.68, 2.16, 0.01);
  // Simple emblem badge
  addCyl(bodyGroup, 0.068, 0.068, 0.04, 16, matChrome, 0, 0.72, 2.168, Math.PI / 2, 0, 0);
  // Front license plate
  addBox(bodyGroup, 0.56, 0.20, 0.035, plateMat, 0, 0.46, 2.19, 0.008, false);

  // Headlights (warm LED projector + amber turn edge) & fog lights
  [-0.68, 0.68].forEach((x) => {
    const s = x < 0 ? -1 : 1;
    addBox(bodyGroup, 0.38, 0.16, 0.12, headlightMat, x, 0.79, 2.10, 0.04, false);
    addBox(bodyGroup, 0.11, 0.12, 0.08, matAmber, x + s * 0.16, 0.79, 2.08, 0.02, false);
    // Lower fog lamps
    addCyl(bodyGroup, 0.065, 0.065, 0.05, 16, headlightMat, x + s * 0.02, 0.45, 2.17, Math.PI / 2, 0, 0, false);
  });

  // Headlight volumetric beam cones (visible in dark mode or while driving!)
  const beamGeo = trackGeo(new THREE.ConeGeometry(1.15, 3.2, 20, 1, true));
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe9b5,
      transparent: true,
      opacity: 0.04,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, 0.62, 3.68);
  beamMesh.rotation.x = Math.PI / 2 + 0.1;
  bodyGroup.add(beamMesh);

  const headSpot = new THREE.PointLight(0xffdf9e, 0.9, 13.5, 2);
  headSpot.position.set(0, 0.85, 2.55);
  bodyGroup.add(headSpot);

  // --- Rear Face: Smoked Tail Bar, Taillights, Bumper, Plate & Dual Exhaust ---
  addBox(bodyGroup, 1.88, 0.26, 0.20, matTrimDark, 0, 0.44, -2.04, 0.05);
  addBox(bodyGroup, 1.24, 0.07, 0.09, matAlloy, 0, 0.34, -2.11, 0.02);
  // Full-width dark taillight bar + glowing ruby tail lamps
  addBox(bodyGroup, 1.72, 0.16, 0.08, matTrimDark, 0, 0.84, -2.08, 0.028);
  [-0.62, 0.62].forEach((x) => {
    addBox(bodyGroup, 0.44, 0.12, 0.055, taillightMat, x, 0.84, -2.11, 0.022, false);
  });
  addBox(bodyGroup, 0.72, 0.045, 0.045, taillightMat, 0, 0.84, -2.115, 0.01, false);
  // Rear bumper reflectors
  [-0.70, 0.70].forEach((x) => {
    addBox(bodyGroup, 0.22, 0.055, 0.04, matAmber, x, 0.48, -2.14, 0.012, false);
  });
  // Rear license plate
  addBox(bodyGroup, 0.56, 0.20, 0.035, plateMat, 0, 0.61, -2.125, 0.008, false);
  // Twin chrome exhaust tips
  [-0.46, 0.46].forEach((x) => {
    addCyl(bodyGroup, 0.055, 0.055, 0.16, 14, matChrome, x, 0.32, -2.12, Math.PI / 2, 0, 0);
    addCyl(bodyGroup, 0.038, 0.038, 0.17, 12, matTrimDark, x, 0.32, -2.125, Math.PI / 2, 0, 0, false);
  });

  return {
    root,
    contactShadow,
    bodyGroup,
    wheels,
    paintMat,
    headlightMat,
    taillightMat,
    beamMesh,
    beamMat,
    headSpot,
    targetColor,
    targetX: 0,
    targetZ: 0,
    targetRotY: 0.52,
    setColorHex(hex: string) {
      targetColor.set(hex);
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
