import * as THREE from 'three';

export interface CoffeeSetOptions {
  includeTableAndChairs?: boolean;
  cupCount?: number;
}

export interface CoffeeSetInstance {
  group: THREE.Group;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

interface SteamPuff {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

export function buildCoffeeSet(options: CoffeeSetOptions = {}): CoffeeSetInstance {
  const { includeTableAndChairs = true, cupCount = 2 } = options;

  const group = new THREE.Group();
  group.name = 'CoffeeSetProp';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const steamPuffs: SteamPuff[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const matWoodDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6f472d, roughness: 0.84, metalness: 0.04 }),
  );
  const matWoodWarm = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b6844, roughness: 0.8, metalness: 0.04 }),
  );
  const matMetalLeg = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.32, metalness: 0.82 }),
  );
  const matCeramic = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.28, metalness: 0.05 }),
  );
  const matCeramicAccent = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc9623f, roughness: 0.35, metalness: 0.05 }),
  );
  const matCoffee = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.14, metalness: 0.1 }),
  );
  const matGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9eef5,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.72,
    }),
  );
  const matSnack = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.76, metalness: 0.02 }),
  );
  const matSteam = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf5f7fa,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );

  const tableHeight = includeTableAndChairs ? 0.74 : 0;

  if (includeTableAndChairs) {
    // Round wooden hangout table
    const tableTopGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 12));
    const tableTop = new THREE.Mesh(tableTopGeo, matWoodWarm);
    tableTop.position.y = tableHeight - 0.03;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    group.add(tableTop);

    const rimGeo = trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 0.025, 12, 1, true));
    const rim = new THREE.Mesh(rimGeo, matWoodDark);
    rim.position.y = tableHeight - 0.04;
    group.add(rim);

    const stemGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.075, tableHeight - 0.06, 8));
    const stem = new THREE.Mesh(stemGeo, matMetalLeg);
    stem.position.y = (tableHeight - 0.06) * 0.5;
    stem.castShadow = true;
    group.add(stem);

    const baseGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.05, 8));
    const base = new THREE.Mesh(baseGeo, matMetalLeg);
    base.position.y = 0.025;
    base.receiveShadow = true;
    group.add(base);

    // 2 wooden stools / chairs around the table
    const chairAngles = [-0.85, 2.25];
    const seatGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.05, 0.42));
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.022, 0.44, 6));
    const backPostGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.42, 0.04));
    const backRestGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.04));

    chairAngles.forEach((ang) => {
      const chair = new THREE.Group();
      const dist = 0.96;
      chair.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      chair.rotation.y = -ang - Math.PI / 2;

      const seat = new THREE.Mesh(seatGeo, matWoodWarm);
      seat.position.y = 0.45;
      seat.castShadow = true;
      seat.receiveShadow = true;
      chair.add(seat);

      const legOffsets = [
        [-0.16, -0.16],
        [0.16, -0.16],
        [-0.16, 0.16],
        [0.16, 0.16],
      ];
      legOffsets.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, matWoodDark);
        leg.position.set(lx, 0.22, lz);
        leg.castShadow = true;
        chair.add(leg);
      });

      const postL = new THREE.Mesh(backPostGeo, matWoodDark);
      postL.position.set(-0.18, 0.67, -0.18);
      chair.add(postL);

      const postR = new THREE.Mesh(backPostGeo, matWoodDark);
      postR.position.set(0.18, 0.67, -0.18);
      chair.add(postR);

      const backRest = new THREE.Mesh(backRestGeo, matWoodWarm);
      backRest.position.set(0, 0.8, -0.18);
      backRest.castShadow = true;
      chair.add(backRest);

      group.add(chair);
    });
  }

  // Coffee cups + saucers + rising steam
  const cupOuterGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.052, 0.11, 10));
  const liquidGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.015, 10));
  const handleGeo = trackGeo(new THREE.TorusGeometry(0.036, 0.011, 6, 10, Math.PI));
  const saucerGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.082, 0.018, 10));
  const puffGeo = trackGeo(new THREE.IcosahedronGeometry(0.028, 0));

  const cupOffsets: [number, number][] = [
    [-0.22, 0.15],
    [0.2, 0.18],
    [-0.1, -0.25],
  ];

  for (let i = 0; i < Math.min(cupCount, cupOffsets.length); i++) {
    const [cx, cz] = cupOffsets[i];
    const cupGroup = new THREE.Group();
    cupGroup.position.set(cx, tableHeight, cz);

    const saucer = new THREE.Mesh(saucerGeo, matCeramic);
    saucer.position.y = 0.009;
    saucer.castShadow = true;
    cupGroup.add(saucer);

    const cupMesh = new THREE.Mesh(cupOuterGeo, i % 2 === 0 ? matCeramic : matCeramicAccent);
    cupMesh.position.y = 0.07;
    cupMesh.castShadow = true;
    cupGroup.add(cupMesh);

    const liquid = new THREE.Mesh(liquidGeo, matCoffee);
    liquid.position.y = 0.115;
    cupGroup.add(liquid);

    const handle = new THREE.Mesh(handleGeo, i % 2 === 0 ? matCeramic : matCeramicAccent);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.068, 0.072, 0);
    cupGroup.add(handle);

    // 3 rising steam puffs per cup
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(puffGeo, matSteam.clone());
      materials.push(puff.material);
      const bx = cx;
      const by = tableHeight + 0.15;
      const bz = cz;
      puff.position.set(bx, by, bz);
      group.add(puff);
      steamPuffs.push({
        mesh: puff,
        baseX: bx,
        baseY: by,
        baseZ: bz,
        phase: i * 1.1 + s * 0.34,
        speed: 0.42 + s * 0.08,
      });
    }

    group.add(cupGroup);
  }

  // Kettle / carafe + bottle
  const potBodyGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.105, 0.2, 10));
  const potLidGeo = trackGeo(new THREE.ConeGeometry(0.075, 0.045, 10));
  const potGroup = new THREE.Group();
  potGroup.position.set(-0.24, tableHeight, -0.14);

  const potBody = new THREE.Mesh(potBodyGeo, matMetalLeg);
  potBody.position.y = 0.1;
  potBody.castShadow = true;
  potGroup.add(potBody);

  const potLid = new THREE.Mesh(potLidGeo, matCeramicAccent);
  potLid.position.y = 0.22;
  potGroup.add(potLid);
  group.add(potGroup);

  const bottleGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 0.24, 8));
  const bottleNeckGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.036, 0.07, 8));
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(0.28, tableHeight, -0.12);
  const bottleBody = new THREE.Mesh(bottleGeo, matGlass);
  bottleBody.position.y = 0.12;
  bottleGroup.add(bottleBody);
  const bottleNeck = new THREE.Mesh(bottleNeckGeo, matGlass);
  bottleNeck.position.y = 0.27;
  bottleGroup.add(bottleNeck);
  group.add(bottleGroup);

  // Plate with snacks (pisang goreng / pastries)
  const plateGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.12, 0.02, 12));
  const plate = new THREE.Mesh(plateGeo, matCeramic);
  plate.position.set(0.02, tableHeight + 0.01, -0.02);
  plate.castShadow = true;
  group.add(plate);

  const snackGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.038, 0.045));
  const snackOffsets: [number, number, number, number][] = [
    [-0.03, 0.035, 0.02, 0.35],
    [0.04, 0.035, -0.02, -0.45],
    [0.0, 0.062, 0.0, 0.8],
  ];
  snackOffsets.forEach(([sx, sy, sz, rot]) => {
    const snack = new THREE.Mesh(snackGeo, matSnack);
    snack.position.set(0.02 + sx, tableHeight + sy, -0.02 + sz);
    snack.rotation.y = rot;
    snack.castShadow = true;
    group.add(snack);
  });

  return {
    group,
    update(_dt: number, elapsed: number) {
      for (let i = 0; i < steamPuffs.length; i++) {
        const p = steamPuffs[i];
        const cycle = (elapsed * p.speed + p.phase) % 1;
        p.mesh.position.y = p.baseY + cycle * 0.26;
        p.mesh.position.x = p.baseX + Math.sin(elapsed * 2.2 + p.phase * 5) * 0.022 * cycle;
        p.mesh.position.z = p.baseZ + Math.cos(elapsed * 1.9 + p.phase * 4) * 0.018 * cycle;
        const s = 0.65 + cycle * 1.25;
        p.mesh.scale.setScalar(s);
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(cycle * Math.PI) * 0.28;
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
