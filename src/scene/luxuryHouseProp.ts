import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export interface LuxuryHouseRig {
  root: THREE.Group;
  update: (dt: number, elapsedTime: number, lampOn: boolean) => void;
  dispose: () => void;
}

function createTravertineTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ddd4c4';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 3191;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 32;
    for (let x = -32; x < 256; x += 64) {
      const shade = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${216 + shade},${207 + shade},${192 + shade})`;
      ctx.fillRect(x + off + 1, r * rh + 1, 62, rh - 2);
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = 'rgba(130, 118, 102, 0.14)';
        ctx.fillRect(x + off + 4 + rand() * 44, r * rh + 4 + rand() * (rh - 8), 10 + rand() * 16, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function createDarkRoofTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2b313a';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 7309;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const rows = 10;
  const cols = 8;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const v = Math.floor(42 + rand() * 14);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
      ctx.fillRect(col * cw + off + 1, r * rh + 1, cw - 2, rh - 3);
      ctx.fillStyle = 'rgba(12, 16, 22, 0.35)';
      ctx.fillRect(col * cw + off, r * rh + rh - 2, cw, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function createPaverPlazaTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c8c3ba';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 4099;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const d = Math.floor((rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${202 + d},${197 + d},${188 + d})`;
      ctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

function createPoolWaterTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#36b5cc';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 991;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 65; i++) {
    ctx.strokeStyle = `rgba(215, 250, 255, ${(0.14 + rand() * 0.22).toFixed(2)})`;
    ctx.lineWidth = 2 + rand() * 2;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 10 + rand() * 24, 0, Math.PI * 1.4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildLuxuryHouseProp(
  parent: THREE.Object3D,
  maxAniso: number,
  baseY = 0,
): LuxuryHouseRig {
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
    p: THREE.Object3D,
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
      r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d),
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    p.add(mesh);
    return mesh;
  };

  const addCyl = (
    p: THREE.Object3D,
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
    p.add(mesh);
    return mesh;
  };

  const root = new THREE.Group();
  root.name = 'RumahMewah2Lantai';
  root.position.set(0, baseY, 0);
  parent.add(root);

  // --- Shared PBR Materials ---
  const matCreamWall = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.86 }));
  const matWarmWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xf9f7f2, roughness: 0.82 }));
  const matTravertine = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createTravertineTexture(maxAniso)),
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const matMarble = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.42, metalness: 0.06 }),
  );
  const matPlaza = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPaverPlazaTexture(maxAniso)),
      roughness: 0.85,
    }),
  );
  const matSlate = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x454c56, roughness: 0.84, metalness: 0.08 }),
  );
  const matCharcoal = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.48, metalness: 0.55 }),
  );
  const matRoof = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createDarkRoofTexture(maxAniso)),
      roughness: 0.72,
      metalness: 0.1,
    }),
  );
  const matTeak = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8a5836, roughness: 0.72, metalness: 0.04 }),
  );
  const matWalnut = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x57341e, roughness: 0.62, metalness: 0.05 }),
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9b061, roughness: 0.28, metalness: 0.86 }),
  );
  const matLawn = trackMat(new THREE.MeshStandardMaterial({ color: 0x5f8f4b, roughness: 0.94 }));
  const matLeaf = trackMat(new THREE.MeshStandardMaterial({ color: 0x44753a, roughness: 0.9 }));
  const matLeafLight = trackMat(new THREE.MeshStandardMaterial({ color: 0x679a50, roughness: 0.88 }));
  const matGlassRail = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9eef5,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    }),
  );
  const matWindowGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x273645,
      emissive: 0xffce82,
      emissiveIntensity: 0.14,
      roughness: 0.18,
      metalness: 0.35,
    }),
  );
  const matWarmLamp = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff6dc,
      emissive: 0xffcc70,
      emissiveIntensity: 0.38,
      roughness: 0.2,
    }),
  );
  const poolTex = trackTex(createPoolWaterTexture(maxAniso));
  const matPoolWater = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: poolTex,
      color: 0x42c2d9,
      roughness: 0.1,
      metalness: 0.04,
      transparent: true,
      opacity: 0.86,
      clearcoat: 0.95,
    }),
  );
  const matPoolTile = trackMat(new THREE.MeshStandardMaterial({ color: 0x246b82, roughness: 0.45 }));

  // --- 1) Spacious Residential Lot Slab (23.0m x 19.5m, flush y=0) ---
  addBox(root, 23.0, 0.14, 19.5, matPlaza, 0, 0.07, 0.25, 0.02, false);
  // Manicured side & front lawn strips
  addBox(root, 5.0, 0.06, 4.4, matLawn, -8.8, 0.16, 7.2, 0.02, false);
  addBox(root, 4.4, 0.06, 4.4, matLawn, 0.8, 0.16, 7.2, 0.02, false);
  addBox(root, 2.2, 0.06, 12.6, matLawn, 10.2, 0.16, -2.5, 0.02, false);
  // Carport slate driveway lane (5.8m wide — Mobil fits cleanly!)
  addBox(root, 5.8, 0.04, 14.2, matSlate, 5.7, 0.15, 2.7, 0.01, false);
  // Pedestrian stepping path from front gate (-1.1, +9.8) -> front stairs (-1.1, +4.9)
  for (let i = 0; i < 4; i++) {
    addBox(root, 2.2, 0.045, 0.95, matMarble, -1.7, 0.16, 8.8 - i * 1.15, 0.02, false);
  }

  // --- 2) Ground Floor (Lantai 1: y = 0.14 .. 4.40) ---
  // Main structural plinth & living hall (9.0m x 8.2m, front z=+2.2, back z=-6.0)
  addBox(root, 9.4, 0.24, 8.6, matSlate, -1.7, 0.26, -1.9, 0.02);
  addBox(root, 9.0, 4.05, 8.2, matCreamWall, -1.7, 2.38, -1.9, 0.03);
  // Travertine stone feature facade around front foyer
  addBox(root, 4.2, 4.05, 0.24, matTravertine, -1.7, 2.38, 2.22, 0.02);
  addBox(root, 9.08, 0.85, 8.28, matTravertine, -1.7, 0.8, -1.9, 0.02);

  // Grand Front Portico & 3 Stepped Marble Stairs (Bayu 3.3m walks right in!)
  addBox(root, 5.0, 0.28, 2.6, matMarble, -1.7, 0.28, 3.4, 0.02);
  addBox(root, 3.8, 0.16, 0.55, matMarble, -1.7, 0.22, 4.85, 0.02);
  addBox(root, 4.2, 0.1, 0.55, matSlate, -1.7, 0.15, 5.3, 0.01);

  // Double-Height Grand Marble Pillars supporting 2nd-floor balcony/canopy
  for (const px of [-3.95, 0.55]) {
    addBox(root, 0.64, 0.3, 0.64, matSlate, px, 0.55, 3.85, 0.02);
    addBox(root, 0.52, 7.6, 0.52, matTravertine, px, 4.45, 3.85, 0.02);
    // Warm sconce on inner face of pillars
    addBox(root, 0.14, 0.32, 0.16, matWarmLamp, px + (px < -1 ? 0.28 : -0.28), 2.4, 3.85, 0.02, false);
  }

  // Grand Double Walnut Front Doors (2.4m wide x 3.8m tall) + Glass Sidelights
  addBox(root, 2.85, 3.92, 0.18, matCharcoal, -1.7, 2.36, 2.26, 0.02);
  for (const dx of [-0.62, 0.62]) {
    addBox(root, 1.15, 3.74, 0.12, matWalnut, -1.7 + dx, 2.3, 2.34, 0.02);
    addBox(root, 0.22, 2.9, 0.14, matWindowGlass, -1.7 + dx * 1.1, 2.45, 2.35, 0.01, false);
    addBox(root, 0.06, 0.85, 0.08, matBrass, -1.7 + dx * 0.22, 2.05, 2.44, 0.01, false);
  }

  // Ground-Floor Panoramic Living Windows (front left & back/right sides)
  const addWindow = (
    wx: number,
    wy: number,
    wz: number,
    w: number,
    h: number,
    rotY = 0,
  ) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    root.add(wg);
    addBox(wg, w, h, 0.16, matCharcoal, 0, 0, 0, 0.02);
    addBox(wg, w - 0.22, h - 0.22, 0.1, matWindowGlass, 0, 0, 0.04, 0.01, false);
    addBox(wg, 0.08, h - 0.18, 0.12, matCharcoal, 0, 0, 0.05, 0.01);
  };
  addWindow(-5.05, 2.38, 2.22, 1.95, 2.95, 0);
  addWindow(1.65, 2.38, 2.22, 1.95, 2.95, 0);
  // West wall sliding glass doors opening to pool deck!
  addWindow(-6.2, 2.35, -0.4, 3.6, 3.3, -Math.PI / 2);
  addWindow(-6.2, 2.35, -4.0, 2.2, 2.5, -Math.PI / 2);
  // East wall window facing carport & rear windows
  addWindow(2.8, 2.4, -1.8, 2.6, 2.6, Math.PI / 2);
  addWindow(-1.7, 2.4, -6.0, 4.4, 2.6, Math.PI);

  // --- 3) Luxury Side Carport Pavilion (x: +2.8..+8.6, z: -4.8..+4.2) ---
  addBox(root, 6.2, 0.28, 9.2, matCharcoal, 5.7, 4.42, -0.3, 0.03);
  addBox(root, 5.8, 0.1, 8.8, matTeak, 5.7, 4.26, -0.3, 0.01);
  // Slender steel carport columns
  for (const cz of [-4.4, 3.8]) {
    addBox(root, 0.3, 4.2, 0.3, matCharcoal, 8.45, 2.2, cz, 0.02);
  }
  // Recessed carport warm ceiling light panels
  for (const cz of [-2.2, 1.6]) {
    addBox(root, 0.9, 0.06, 0.9, matWarmLamp, 5.7, 4.2, cz, 0.01, false);
  }

  // --- 4) Second Floor (Lantai 2: y = 4.40 .. 8.35) ---
  // Cantilevered upper floor slab extending over portico & partial carport
  addBox(root, 11.4, 0.32, 10.0, matWarmWhite, -1.1, 4.48, -0.9, 0.03);
  // Upper floor main living & master suite volume
  addBox(root, 10.8, 3.72, 8.2, matWarmWhite, -1.2, 6.5, -1.8, 0.03);
  // Accent stone band on right wing
  addBox(root, 3.4, 3.72, 8.28, matTravertine, 2.5, 6.5, -1.8, 0.02);

  // Upper Floor Wide Windows & Balcony Sliding Glass Doors
  addWindow(-2.2, 6.32, 2.32, 4.6, 2.85, 0);
  addWindow(2.5, 6.45, 2.32, 2.2, 2.35, 0);
  addWindow(-6.6, 6.45, -1.8, 3.6, 2.45, -Math.PI / 2);
  addWindow(4.2, 6.45, -1.8, 3.2, 2.45, Math.PI / 2);
  addWindow(-1.2, 6.45, -5.9, 5.2, 2.45, Math.PI);

  // Vertical Teak Wood Louver Screens (Kisi-kisi Kayu Tropis) on Lantai 2 left & right facade
  for (let i = 0; i < 6; i++) {
    addBox(root, 0.14, 3.5, 0.32, matTeak, -6.25 + i * 0.28, 6.45, 2.45, 0.01);
  }
  for (let i = 0; i < 5; i++) {
    addBox(root, 0.14, 3.5, 0.32, matTeak, 0.65 + i * 0.26, 6.45, 2.45, 0.01);
  }

  // Spacious 2nd Floor Front Balcony (z: +2.3 .. +4.1, x: -6.7 .. +4.5) with Glass Balustrade!
  const BAL_Z = 4.02;
  const glassFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 1.05, 0.06)), matGlassRail);
  glassFront.position.set(-1.1, 5.18, BAL_Z);
  root.add(glassFront);
  addBox(root, 11.0, 0.1, 0.14, matCharcoal, -1.1, 5.72, BAL_Z, 0.02);
  for (const bx of [-6.5, -3.95, 0.55, 4.35]) {
    addBox(root, 0.12, 1.12, 0.12, matCharcoal, bx, 5.18, BAL_Z, 0.01);
  }
  for (const sx of [-6.5, 4.35]) {
    const glassSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.05, 1.75)), matGlassRail);
    glassSide.position.set(sx, 5.18, 3.15);
    root.add(glassSide);
    addBox(root, 0.14, 0.1, 1.85, matCharcoal, sx, 5.72, 3.15, 0.02);
  }
  // Cozy balcony planter & lounge chair
  addBox(root, 2.2, 0.45, 0.46, matSlate, -5.1, 4.86, 3.45, 0.02);
  addBox(root, 1.9, 0.35, 0.32, matLeafLight, -5.1, 5.2, 3.45, 0.08, false);
  addBox(root, 0.95, 0.48, 0.95, matTeak, 2.3, 4.86, 3.25, 0.04);
  addBox(root, 0.8, 0.18, 0.8, matWarmWhite, 2.3, 5.14, 3.25, 0.03);

  // --- 5) Multi-Tiered Modern Tropical Roof (Atap Bertingkat) ---
  // Main roof over 2nd floor + balcony canopy (y = 8.35 .. 10.6)
  addBox(root, 12.8, 0.24, 11.4, matWarmWhite, -1.2, 8.46, -0.9, 0.02);
  addBox(root, 12.4, 0.14, 11.0, matTeak, -1.2, 8.34, -0.9, 0.01);
  // Sloped 4-sided pyramid/hip roof built crisply from stepped architectural planes
  const mainRoofCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(8.5, 2.35, 4)),
    matRoof,
  );
  mainRoofCone.position.set(-1.2, 9.68, -0.9);
  mainRoofCone.rotation.y = Math.PI / 4;
  mainRoofCone.scale.set(1.12, 1.0, 0.98);
  mainRoofCone.castShadow = true;
  mainRoofCone.receiveShadow = true;
  root.add(mainRoofCone);
  // Ridge cap accent
  addBox(root, 2.8, 0.14, 0.24, matCharcoal, -1.2, 10.82, -0.9, 0.02);

  // --- 6) Side Mini Swimming Pool & Timber Sun Deck (x: -10.5..-6.4, z: -4.5..+3.5) ---
  addBox(root, 4.6, 0.18, 8.6, matMarble, -8.5, 0.2, -0.5, 0.02);
  addBox(root, 3.8, 0.14, 7.6, matPoolTile, -8.5, 0.22, -0.5, 0.01, false);
  const poolWater = addBox(root, 3.6, 0.08, 7.4, matPoolWater, -8.5, 0.27, -0.5, 0.01, false);
  poolWater.receiveShadow = true;
  // Wooden sun deck at north/front & back end of pool + 2 loungers + umbrella
  addBox(root, 4.6, 0.12, 2.4, matTeak, -8.5, 0.2, 4.8, 0.02);
  for (const lx of [-9.4, -7.7]) {
    addBox(root, 0.82, 0.18, 1.95, matWarmWhite, lx, 0.36, 4.8, 0.03);
    const back = addBox(root, 0.82, 0.16, 0.65, matWarmWhite, lx, 0.56, 5.55, 0.03);
    back.rotation.x = 0.55;
  }
  addCyl(root, 0.04, 0.05, 2.45, 8, matCharcoal, -8.55, 1.45, 5.1);
  const umb = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.45, 0.48, 8)), matWarmWhite);
  umb.position.set(-8.55, 2.75, 5.1);
  umb.castShadow = true;
  root.add(umb);

  // --- 7) Minimalist Front Perimeter Fence & Driveway Gate (z = +9.6) ---
  const FENCE_Z = 9.65;
  const addFenceWall = (x0: number, x1: number) => {
    const w = Math.abs(x1 - x0);
    const cx = (x0 + x1) * 0.5;
    addBox(root, w, 0.65, 0.26, matTravertine, cx, 0.46, FENCE_Z, 0.02);
    for (const ry of [0.92, 1.15, 1.38]) {
      addBox(root, w, 0.07, 0.08, matCharcoal, cx, ry, FENCE_Z, 0.01);
    }
  };
  // Left wall (-11.3 .. -2.9), Middle divider (-0.4 .. +2.7), Right pillar (+8.7 .. +11.3)
  addFenceWall(-11.3, -2.9);
  addFenceWall(-0.4, 2.7);
  addFenceWall(8.7, 11.3);
  // Decorative stone gate pillars with warm lanterns
  [-11.3, -2.9, -0.4, 2.7, 8.7, 11.3].forEach((px) => {
    addBox(root, 0.48, 1.65, 0.48, matTravertine, px, 0.96, FENCE_Z, 0.02);
    addBox(root, 0.56, 0.1, 0.56, matCharcoal, px, 1.82, FENCE_Z, 0.02);
    if (px === -2.9 || px === -0.4 || px === 2.7 || px === 8.7) {
      addBox(root, 0.26, 0.26, 0.26, matWarmLamp, px, 2.0, FENCE_Z, 0.03, false);
    }
  });

  // --- 8) Ornamental Trees, Shrubs & Garden Bollard Lights ---
  const addGardenTree = (tx: number, tz: number, sc: number) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0.16, tz);
    tg.scale.setScalar(sc);
    root.add(tg);
    addCyl(tg, 0.14, 0.22, 1.8, 8, matWalnut, 0, 0.9, 0);
    addBox(tg, 1.65, 0.95, 1.65, matLeaf, 0, 2.05, 0, 0.18);
    addBox(tg, 1.15, 0.72, 1.15, matLeafLight, 0.15, 2.75, -0.1, 0.14);
  };
  addGardenTree(-10.1, 7.6, 1.15);
  addGardenTree(10.2, 6.2, 1.05);
  addGardenTree(10.2, -5.8, 1.2);
  addGardenTree(-9.6, -7.2, 1.1);

  // Neatly trimmed hedge bushes along front lawn
  [
    [-6.6, 7.8, 2.6],
    [1.1, 7.8, 2.2],
    [10.2, 1.0, 1.2],
  ].forEach(([bx, bz, bw]) => {
    addBox(root, bw, 0.62, 0.8, matLeaf, bx, 0.48, bz, 0.14);
    addBox(root, bw * 0.85, 0.24, 0.62, matLeafLight, bx, 0.82, bz, 0.1, false);
  });

  // Path & driveway bollard lights
  [
    [-2.85, 6.8],
    [-2.85, 8.5],
    [2.55, 6.8],
    [8.85, 6.8],
  ].forEach(([bx, bz]) => {
    addBox(root, 0.14, 0.65, 0.14, matCharcoal, bx, 0.48, bz, 0.01);
    addBox(root, 0.16, 0.14, 0.16, matWarmLamp, bx, 0.86, bz, 0.01, false);
  });

  let winEmissive = 0.14;
  let lampEmissive = 0.38;

  const update = (dt: number, _elapsedTime: number, lampOn: boolean) => {
    poolTex.offset.x += dt * 0.035;
    poolTex.offset.y += dt * 0.024;
    const k = 1 - Math.exp(-5.0 * dt);
    winEmissive += ((lampOn ? 1.45 : 0.14) - winEmissive) * k;
    lampEmissive += ((lampOn ? 2.25 : 0.38) - lampEmissive) * k;
    matWindowGlass.emissiveIntensity = winEmissive;
    matWarmLamp.emissiveIntensity = lampEmissive;
  };

  return {
    root,
    update,
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
