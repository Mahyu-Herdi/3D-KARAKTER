import * as THREE from 'three';

export type PlanetName =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export interface PlanetModule {
  name: PlanetName;
  label: string;
  pivot: THREE.Group;
  bodyGroup: THREE.Group;
  orbitRadius: number;
  orbitSpeed: number;
  spinSpeed: number;
  orbitAngle: number;
  update: (dt: number, elapsed: number, enableOrbit?: boolean) => void;
  dispose: () => void;
}

export interface SolarSystemInstance {
  group: THREE.Group;
  sunMesh: THREE.Mesh;
  planets: PlanetModule[];
  update: (dt: number, elapsed: number, enableOrbit?: boolean) => void;
  dispose: () => void;
}

function createBandedSphericalMesh(
  radius: number,
  bandColors: number[],
  roughness: number,
  metalness: number,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  flat = false,
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, 28, 20);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const yNorm = (pos.getY(i) / radius + 1) * 0.5;
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const swirl = Math.sin(x * 1.4 + z * 1.1) * 0.04;
    const idxFloat = THREE.MathUtils.clamp((yNorm + swirl) * (bandColors.length - 1), 0, bandColors.length - 1);
    const idx0 = Math.floor(idxFloat);
    const idx1 = Math.min(bandColors.length - 1, idx0 + 1);
    const frac = idxFloat - idx0;

    tmpColor.setHex(bandColors[idx0]).lerp(new THREE.Color(bandColors[idx1]), frac);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometries.push(geo);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness,
    metalness,
    flatShading: flat,
  });
  materials.push(mat);

  return new THREE.Mesh(geo, mat);
}

export function createPlanetModule(
  name: PlanetName,
  options: { orbitRadius?: number; orbitSpeed?: number; initialAngle?: number } = {},
): PlanetModule {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const pivot = new THREE.Group();
  const bodyGroup = new THREE.Group();
  pivot.add(bodyGroup);

  let label = '';
  let spinSpeed = 0.25;
  let orbitRadius = options.orbitRadius ?? 0;
  let orbitSpeed = options.orbitSpeed ?? 0;
  let orbitAngle = options.initialAngle ?? 0;

  let cloudLayer: THREE.Group | null = null;

  if (name === 'mercury') {
    label = 'Merkurius';
    spinSpeed = 0.16;
    orbitRadius = options.orbitRadius ?? 18;
    orbitSpeed = options.orbitSpeed ?? 0.28;
    const mesh = createBandedSphericalMesh(
      1.4,
      [0x6d6b68, 0x8d8983, 0xa8a39b, 0x7b7873],
      0.9,
      0.08,
      geometries,
      materials,
      true,
    );
    bodyGroup.add(mesh);

    // Crater bumps
    const craterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x625e59, roughness: 0.92 }));
    const craterGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 7));
    [
      [0.85, 0.6, 0.9],
      [-0.75, -0.45, 1.05],
      [0.2, 1.15, -0.68],
    ].forEach(([cx, cy, cz]) => {
      const c = new THREE.Mesh(craterGeo, craterMat);
      c.position.set(cx, cy, cz);
      c.lookAt(cx * 2, cy * 2, cz * 2);
      c.rotateX(Math.PI / 2);
      bodyGroup.add(c);
    });
  } else if (name === 'venus') {
    label = 'Venus';
    spinSpeed = -0.1;
    orbitRadius = options.orbitRadius ?? 25;
    orbitSpeed = options.orbitSpeed ?? 0.21;
    const mesh = createBandedSphericalMesh(
      2.1,
      [0xc74b24, 0xeb8434, 0xffb357, 0xd65e29],
      0.72,
      0.08,
      geometries,
      materials,
    );
    (mesh.material as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x8a280a);
    (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.28;
    bodyGroup.add(mesh);
  } else if (name === 'earth') {
    label = 'Bumi';
    spinSpeed = 0.34;
    orbitRadius = options.orbitRadius ?? 34;
    orbitSpeed = options.orbitSpeed ?? 0.16;

    // Ocean core
    const oceanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d6fb8,
        roughness: 0.18,
        metalness: 0.42,
      }),
    );
    const ocean = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.4, 28, 22)), oceanMat);
    bodyGroup.add(ocean);

    // Stylized Low-Poly Continents & Ice Caps
    const landMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4b9944, roughness: 0.82, flatShading: true }),
    );
    const iceMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf0f6fc, roughness: 0.45, flatShading: true }),
    );
    const contGeo = trackGeo(new THREE.IcosahedronGeometry(0.75, 1));
    const contSpots: [number, number, number, number, number, number][] = [
      [1.75, 0.55, 1.15, 1.1, 0.75, 0.9],
      [-1.55, 0.4, 1.45, 1.25, 0.85, 0.8],
      [-0.3, -0.75, 2.05, 0.95, 0.7, 0.75],
      [0.6, 0.35, -2.05, 1.15, 0.8, 0.85],
    ];
    contSpots.forEach(([x, y, z, sx, sy, sz]) => {
      const c = new THREE.Mesh(contGeo, landMat);
      c.position.set(x, y, z);
      c.scale.set(sx, sy, sz);
      bodyGroup.add(c);
    });

    const poleGeo = trackGeo(new THREE.ConeGeometry(1.05, 0.42, 12));
    const northPole = new THREE.Mesh(poleGeo, iceMat);
    northPole.position.y = 2.26;
    bodyGroup.add(northPole);
    const southPole = new THREE.Mesh(poleGeo, iceMat);
    southPole.rotation.x = Math.PI;
    southPole.position.y = -2.26;
    bodyGroup.add(southPole);

    // Rotating low-poly cloud puffs around Earth
    cloudLayer = new THREE.Group();
    const cloudMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        transparent: true,
        opacity: 0.84,
      }),
    );
    const puffGeo = trackGeo(new THREE.IcosahedronGeometry(0.32, 0));
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const lat = ((i % 3) - 1) * 0.48;
      const r = 2.66;
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(
        Math.cos(ang) * Math.cos(lat) * r,
        Math.sin(lat) * r,
        Math.sin(ang) * Math.cos(lat) * r,
      );
      puff.scale.set(1.5, 0.55, 1.1);
      puff.lookAt(0, 0, 0);
      cloudLayer.add(puff);
    }
    bodyGroup.add(cloudLayer);
  } else if (name === 'mars') {
    label = 'Mars';
    spinSpeed = 0.3;
    orbitRadius = options.orbitRadius ?? 43;
    orbitSpeed = options.orbitSpeed ?? 0.13;
    const mesh = createBandedSphericalMesh(
      1.75,
      [0x9e3b24, 0xc45130, 0xd66b3c, 0x8c301c],
      0.86,
      0.06,
      geometries,
      materials,
      true,
    );
    bodyGroup.add(mesh);
  } else if (name === 'jupiter') {
    label = 'Jupiter';
    spinSpeed = 0.48;
    orbitRadius = options.orbitRadius ?? 57;
    orbitSpeed = options.orbitSpeed ?? 0.085;
    const mesh = createBandedSphericalMesh(
      4.5,
      [0xb5865e, 0xe8d5b7, 0xc47d51, 0xf2dfc2, 0x9c6244, 0xdcb98f],
      0.66,
      0.06,
      geometries,
      materials,
    );
    bodyGroup.add(mesh);
  } else if (name === 'saturn') {
    label = 'Saturnus';
    spinSpeed = 0.42;
    orbitRadius = options.orbitRadius ?? 74;
    orbitSpeed = options.orbitSpeed ?? 0.062;
    const mesh = createBandedSphericalMesh(
      3.7,
      [0xd1b37c, 0xebd7aa, 0xc9a36a, 0xf2e1bc, 0xb89159],
      0.68,
      0.08,
      geometries,
      materials,
    );
    bodyGroup.add(mesh);

    // Multi-layered iconic rings
    const ringSpecs: [number, number, number, number][] = [
      [4.7, 5.7, 0xd8c39b, 0.85],
      [5.85, 7.15, 0xc5a87a, 0.72],
      [7.35, 8.2, 0xe5d3ad, 0.55],
    ];
    ringSpecs.forEach(([inner, outer, colorHex, alpha]) => {
      const rGeo = trackGeo(new THREE.RingGeometry(inner, outer, 48));
      const rMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: colorHex,
          roughness: 0.55,
          metalness: 0.12,
          transparent: true,
          opacity: alpha,
          side: THREE.DoubleSide,
        }),
      );
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.rotation.x = Math.PI / 2 - 0.36;
      ring.rotation.y = 0.18;
      bodyGroup.add(ring);
    });
  } else if (name === 'uranus') {
    label = 'Uranus';
    spinSpeed = 0.32;
    orbitRadius = options.orbitRadius ?? 90;
    orbitSpeed = options.orbitSpeed ?? 0.045;
    const mesh = createBandedSphericalMesh(
      2.65,
      [0x8ed6e3, 0xaee6ef, 0x77c2d4, 0xb8ecf2],
      0.48,
      0.14,
      geometries,
      materials,
    );
    bodyGroup.add(mesh);

    // Tilted ice ring
    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(3.55, 4.15, 40)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xc2eef5,
          roughness: 0.4,
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
        }),
      ),
    );
    ring.rotation.y = 0.35;
    ring.rotation.x = 0.25;
    bodyGroup.add(ring);
  } else {
    label = 'Neptunus';
    spinSpeed = 0.36;
    orbitRadius = options.orbitRadius ?? 104;
    orbitSpeed = options.orbitSpeed ?? 0.034;
    const mesh = createBandedSphericalMesh(
      2.55,
      [0x1d479c, 0x2c63c9, 0x4586e6, 0x1a3b82],
      0.38,
      0.18,
      geometries,
      materials,
    );
    bodyGroup.add(mesh);
  }

  pivot.name = `Planet_${label}`;
  bodyGroup.position.set(Math.cos(orbitAngle) * orbitRadius, 0, Math.sin(orbitAngle) * orbitRadius);

  return {
    name,
    label,
    pivot,
    bodyGroup,
    orbitRadius,
    orbitSpeed,
    spinSpeed,
    orbitAngle,
    update(dt: number, _elapsed: number, enableOrbit = true) {
      bodyGroup.rotation.y += dt * spinSpeed;
      if (cloudLayer) {
        cloudLayer.rotation.y += dt * 0.14;
      }
      if (enableOrbit && orbitRadius > 0) {
        orbitAngle += dt * orbitSpeed;
        bodyGroup.position.set(
          Math.cos(orbitAngle) * orbitRadius,
          0,
          Math.sin(orbitAngle) * orbitRadius,
        );
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function buildSolarSystem(): SolarSystemInstance {
  const group = new THREE.Group();
  group.name = 'SolarSystem';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Glowing Solar Core at center
  const sunMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd257,
      emissive: 0xff9d1f,
      emissiveIntensity: 2.2,
      roughness: 0.3,
    }),
  );
  const sunMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(8.5, 28, 22)), sunMat);
  group.add(sunMesh);

  const coronaMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff9924,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const coronaMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(10.6, 24, 18)), coronaMat);
  group.add(coronaMesh);

  const sunLight = new THREE.PointLight(0xffe09c, 2.8, 320, 0.35);
  group.add(sunLight);

  const defs: { name: PlanetName; r: number; speed: number; angle: number }[] = [
    { name: 'mercury', r: 17, speed: 0.34, angle: 0.4 },
    { name: 'venus', r: 24, speed: 0.24, angle: 1.8 },
    { name: 'earth', r: 33, speed: 0.17, angle: 0.9 },
    { name: 'mars', r: 42, speed: 0.13, angle: 2.7 },
    { name: 'jupiter', r: 56, speed: 0.08, angle: -0.6 },
    { name: 'saturn', r: 74, speed: 0.056, angle: 1.25 },
    { name: 'uranus', r: 90, speed: 0.042, angle: -2.1 },
    { name: 'neptune', r: 104, speed: 0.032, angle: 0.15 },
  ];

  const orbitMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x4b6a94,
      transparent: true,
      opacity: 0.28,
    }),
  );

  const planets: PlanetModule[] = [];

  defs.forEach((d) => {
    const p = createPlanetModule(d.name, {
      orbitRadius: d.r,
      orbitSpeed: d.speed,
      initialAngle: d.angle,
    });
    planets.push(p);
    group.add(p.pivot);

    // Thin orbital ring path
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 96; s++) {
      const a = (s / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * d.r, 0, Math.sin(a) * d.r));
    }
    const orbitGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts));
    group.add(new THREE.LineLoop(orbitGeo, orbitMat));
  });

  return {
    group,
    sunMesh,
    planets,
    update(dt: number, elapsed: number, enableOrbit = true) {
      sunMesh.rotation.y += dt * 0.08;
      coronaMesh.scale.setScalar(1 + Math.sin(elapsed * 2.1) * 0.03);
      for (let i = 0; i < planets.length; i++) {
        planets[i].update(dt, elapsed, enableOrbit);
      }
    },
    dispose() {
      planets.forEach((p) => p.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
