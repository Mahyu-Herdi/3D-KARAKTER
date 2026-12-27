import * as THREE from 'three';

export interface VehicleInstance {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  update: (nightFactor: number, wheelSpinDelta?: number) => void;
  dispose: () => void;
}

export interface CarOptions {
  variant?: 'suv' | 'sedan';
  bodyColor?: number;
}

export interface MotorOptions {
  style?: 'classic' | 'matic';
  bodyColor?: number;
}

export interface TruckOptions {
  bodyColor?: number;
  cargoColor?: number;
}

export interface TrainOptions {
  carriageCount?: number;
  locoColor?: number;
  carriageColor?: number;
}

function createHeadlightPoolTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 244, 210, 0.9)');
  grad.addColorStop(0.5, 'rgba(255, 232, 165, 0.35)');
  grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCarVehicle(options: CarOptions = {}): VehicleInstance {
  const { variant = 'suv', bodyColor = variant === 'suv' ? 0x3b6e8c : 0xc94d3b } = options;

  const group = new THREE.Group();
  group.name = variant === 'suv' ? 'VehicleSUV' : 'VehicleSedan';
  const wheels: THREE.Object3D[] = [];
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

  const matPaint = trackMat(
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.28, metalness: 0.45 }),
  );
  const matGlass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d2b3a, roughness: 0.1, metalness: 0.6 }),
  );
  const matTrim = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.72, metalness: 0.2 }),
  );
  const matTire = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.88, metalness: 0.05 }),
  );
  const matRim = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.24, metalness: 0.85 }),
  );
  const matHeadlight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3cf,
      emissive: 0xffe49e,
      emissiveIntensity: 0.15,
      roughness: 0.15,
    }),
  );
  const matTaillight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9362e,
      emissive: 0xff2b1f,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    }),
  );
  const matBeam = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff0c2,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const bodyLen = variant === 'suv' ? 4.15 : 4.05;
  const bodyW = 1.78;
  const lowerH = variant === 'suv' ? 0.64 : 0.54;
  const cabinLen = variant === 'suv' ? 2.45 : 1.95;
  const cabinH = variant === 'suv' ? 0.56 : 0.48;
  const groundY = variant === 'suv' ? 0.38 : 0.3;

  // Lower body
  const chassis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(bodyW, lowerH, bodyLen)),
    matPaint,
  );
  chassis.position.set(0, groundY + lowerH * 0.5, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Cabin
  const cabin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(bodyW - 0.18, cabinH, cabinLen)),
    matPaint,
  );
  cabin.position.set(0, groundY + lowerH + cabinH * 0.5 - 0.02, variant === 'suv' ? -0.25 : -0.15);
  cabin.castShadow = true;
  group.add(cabin);

  // Windows band
  const windband = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(bodyW - 0.14, cabinH * 0.72, cabinLen + 0.04)),
    matGlass,
  );
  windband.position.copy(cabin.position);
  group.add(windband);

  // Bumpers
  const bumperGeo = trackGeo(new THREE.BoxGeometry(bodyW + 0.05, 0.2, 0.14));
  const frontBumper = new THREE.Mesh(bumperGeo, matTrim);
  frontBumper.position.set(0, groundY + 0.12, bodyLen * 0.5 + 0.03);
  group.add(frontBumper);
  const rearBumper = new THREE.Mesh(bumperGeo, matTrim);
  rearBumper.position.set(0, groundY + 0.12, -bodyLen * 0.5 - 0.03);
  group.add(rearBumper);

  // Headlights + Taillights + Beam cones
  const lampGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.13, 0.06));
  const beamGeo = trackGeo(new THREE.ConeGeometry(0.95, 5.2, 10, 1, true));
  [-0.58, 0.58].forEach((lx) => {
    const hl = new THREE.Mesh(lampGeo, matHeadlight);
    hl.position.set(lx, groundY + lowerH * 0.56, bodyLen * 0.5 + 0.02);
    group.add(hl);

    const beam = new THREE.Mesh(beamGeo, matBeam);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(lx, groundY + lowerH * 0.48, bodyLen * 0.5 + 2.65);
    group.add(beam);

    const tl = new THREE.Mesh(lampGeo, matTaillight);
    tl.position.set(lx, groundY + lowerH * 0.56, -bodyLen * 0.5 - 0.02);
    group.add(tl);
  });

  // 4 Wheels
  const wheelR = variant === 'suv' ? 0.36 : 0.31;
  const tireGeo = trackGeo(new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 12));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, 0.26, 8));

  const wheelSpots: [number, number][] = [
    [-bodyW * 0.5 - 0.02, bodyLen * 0.31],
    [bodyW * 0.5 + 0.02, bodyLen * 0.31],
    [-bodyW * 0.5 - 0.02, -bodyLen * 0.31],
    [bodyW * 0.5 + 0.02, -bodyLen * 0.31],
  ];

  wheelSpots.forEach(([wx, wz]) => {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, wheelR, wz);
    const tire = new THREE.Mesh(tireGeo, matTire);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wPivot.add(tire);
    const rim = new THREE.Mesh(rimGeo, matRim);
    rim.rotation.z = Math.PI / 2;
    wPivot.add(rim);
    group.add(wPivot);
    wheels.push(wPivot);
  });

  return {
    group,
    wheels,
    update(nightFactor: number, wheelSpinDelta = 0) {
      const f = THREE.MathUtils.clamp(nightFactor, 0, 1);
      matHeadlight.emissiveIntensity = 0.12 + f * 2.1;
      matTaillight.emissiveIntensity = 0.14 + f * 1.7;
      matBeam.opacity = f > 0.2 ? (f - 0.2) * 0.16 : 0;
      if (wheelSpinDelta !== 0) {
        for (let i = 0; i < wheels.length; i++) {
          wheels[i].rotation.x += wheelSpinDelta;
        }
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function buildMotorVehicle(options: MotorOptions = {}): VehicleInstance {
  const { style = 'matic', bodyColor = style === 'matic' ? 0xe07845 : 0x2f685a } = options;

  const group = new THREE.Group();
  group.name = style === 'matic' ? 'VehicleMotorMatic' : 'VehicleMotorClassic';
  const wheels: THREE.Object3D[] = [];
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

  const matPaint = trackMat(
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.3, metalness: 0.4 }),
  );
  const matSeat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2b22, roughness: 0.8, metalness: 0.05 }),
  );
  const matChrome = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.2, metalness: 0.88 }),
  );
  const matTire = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.88, metalness: 0.05 }),
  );
  const matHeadlight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d0,
      emissive: 0xffe49e,
      emissiveIntensity: 0.15,
      roughness: 0.15,
    }),
  );
  const matTaillight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9362e,
      emissive: 0xff2b1f,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    }),
  );

  // Frame / Body
  const rearBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.34, 0.92)),
    matPaint,
  );
  rearBody.position.set(0, 0.56, -0.22);
  rearBody.castShadow = true;
  group.add(rearBody);

  const seat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.12, 0.72)),
    matSeat,
  );
  seat.position.set(0, 0.78, -0.18);
  seat.castShadow = true;
  group.add(seat);

  const frontShield = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 0.62, 0.22)),
    matPaint,
  );
  frontShield.position.set(0, 0.64, 0.56);
  frontShield.rotation.x = -0.2;
  frontShield.castShadow = true;
  group.add(frontShield);

  const handlebar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8)),
    matChrome,
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.02, 0.48);
  group.add(handlebar);

  const headLamp = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.1, 10)),
    matHeadlight,
  );
  headLamp.rotation.x = Math.PI / 2;
  headLamp.position.set(0, 0.92, 0.64);
  group.add(headLamp);

  const tailLamp = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.07, 0.05)),
    matTaillight,
  );
  tailLamp.position.set(0, 0.66, -0.7);
  group.add(tailLamp);

  const wheelR = style === 'matic' ? 0.26 : 0.3;
  const tireGeo = trackGeo(new THREE.CylinderGeometry(wheelR, wheelR, 0.14, 12));
  [0.64, -0.58].forEach((wz) => {
    const wPivot = new THREE.Group();
    wPivot.position.set(0, wheelR, wz);
    const tire = new THREE.Mesh(tireGeo, matTire);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wPivot.add(tire);
    group.add(wPivot);
    wheels.push(wPivot);
  });

  return {
    group,
    wheels,
    update(nightFactor: number, wheelSpinDelta = 0) {
      const f = THREE.MathUtils.clamp(nightFactor, 0, 1);
      matHeadlight.emissiveIntensity = 0.15 + f * 2.0;
      matTaillight.emissiveIntensity = 0.15 + f * 1.6;
      if (wheelSpinDelta !== 0) {
        wheels.forEach((w) => {
          w.rotation.x += wheelSpinDelta;
        });
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function buildTruckVehicle(options: TruckOptions = {}): VehicleInstance {
  const { bodyColor = 0x3f7a6d, cargoColor = 0xe6dfd3 } = options;

  const group = new THREE.Group();
  group.name = 'VehiclePickupTruck';
  const wheels: THREE.Object3D[] = [];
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

  const matPaint = trackMat(
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.36, metalness: 0.35 }),
  );
  const matCargo = trackMat(
    new THREE.MeshStandardMaterial({ color: cargoColor, roughness: 0.65, metalness: 0.1 }),
  );
  const matGlass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x203142, roughness: 0.12, metalness: 0.55 }),
  );
  const matTire = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.88, metalness: 0.06 }),
  );
  const matHeadlight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d0,
      emissive: 0xffe49e,
      emissiveIntensity: 0.15,
      roughness: 0.15,
    }),
  );
  const matTaillight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9362e,
      emissive: 0xff2b1f,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    }),
  );

  // Cab
  const cabLower = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.9, 0.72, 1.85)),
    matPaint,
  );
  cabLower.position.set(0, 0.74, 1.15);
  cabLower.castShadow = true;
  group.add(cabLower);

  const cabTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.76, 0.66, 1.25)),
    matPaint,
  );
  cabTop.position.set(0, 1.42, 0.92);
  cabTop.castShadow = true;
  group.add(cabTop);

  const cabGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.8, 0.45, 1.28)),
    matGlass,
  );
  cabGlass.position.set(0, 1.42, 0.94);
  group.add(cabGlass);

  // Rear pickup bed
  const bedBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.92, 0.52, 2.3)),
    matPaint,
  );
  bedBase.position.set(0, 0.64, -1.0);
  bedBase.castShadow = true;
  group.add(bedBase);

  // Cargo box / crates in bed
  const crate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.5, 0.65, 1.7)),
    matCargo,
  );
  crate.position.set(0, 1.15, -1.0);
  crate.castShadow = true;
  group.add(crate);

  const lampGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.06));
  [-0.64, 0.64].forEach((lx) => {
    const hl = new THREE.Mesh(lampGeo, matHeadlight);
    hl.position.set(lx, 0.75, 2.1);
    group.add(hl);
    const tl = new THREE.Mesh(lampGeo, matTaillight);
    tl.position.set(lx, 0.65, -2.18);
    group.add(tl);
  });

  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.39, 0.39, 0.26, 12));
  [
    [-0.96, 1.25],
    [0.96, 1.25],
    [-0.96, -1.2],
    [0.96, -1.2],
  ].forEach(([wx, wz]) => {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, 0.39, wz);
    const tire = new THREE.Mesh(tireGeo, matTire);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wPivot.add(tire);
    group.add(wPivot);
    wheels.push(wPivot);
  });

  return {
    group,
    wheels,
    update(nightFactor: number, wheelSpinDelta = 0) {
      const f = THREE.MathUtils.clamp(nightFactor, 0, 1);
      matHeadlight.emissiveIntensity = 0.15 + f * 2.0;
      matTaillight.emissiveIntensity = 0.15 + f * 1.7;
      if (wheelSpinDelta !== 0) {
        wheels.forEach((w) => {
          w.rotation.x += wheelSpinDelta;
        });
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export interface TrainAssembly {
  locomotive: THREE.Group;
  carriages: THREE.Group[];
  update: (nightFactor: number, tunnelFactor?: number) => void;
  dispose: () => void;
}

export function buildTrainAssembly(options: TrainOptions = {}): TrainAssembly {
  const { carriageCount = 3, locoColor = 0xc94234, carriageColor = 0x2f5f7c } = options;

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

  const matLoco = trackMat(
    new THREE.MeshStandardMaterial({ color: locoColor, roughness: 0.36, metalness: 0.42 }),
  );
  const matCarriage = trackMat(
    new THREE.MeshStandardMaterial({ color: carriageColor, roughness: 0.42, metalness: 0.25 }),
  );
  const matStripe = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4cf76, roughness: 0.4, metalness: 0.2 }),
  );
  const matIron = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.48, metalness: 0.72 }),
  );
  const matRoof = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x454d59, roughness: 0.65, metalness: 0.3 }),
  );
  const matWindowGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xffb84d,
      emissiveIntensity: 0.12,
      roughness: 0.12,
      metalness: 0.2,
    }),
  );
  const matHeadlamp = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe99d,
      emissiveIntensity: 0.4,
      roughness: 0.1,
    }),
  );
  const matBeam = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff0be,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const matGroundPool = trackMat(
    new THREE.MeshBasicMaterial({
      map: createHeadlightPoolTexture(),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  // Locomotive (+Z is forward)
  const locomotive = new THREE.Group();
  locomotive.name = 'TrainLocomotive';

  const baseFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.3, 0.45, 7.6)),
    matIron,
  );
  baseFrame.position.set(0, 0.68, 0);
  baseFrame.castShadow = true;
  locomotive.add(baseFrame);

  // Cowcatcher
  const plow = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.15, 1.1, 4)),
    matIron,
  );
  plow.rotation.x = Math.PI / 2;
  plow.rotation.y = Math.PI / 4;
  plow.position.set(0, 0.56, 4.15);
  locomotive.add(plow);

  // Boiler / Nose
  const boiler = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 4.6, 12)),
    matLoco,
  );
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 1.75, 1.25);
  boiler.castShadow = true;
  locomotive.add(boiler);

  // Funnel
  const stack = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.95, 10)),
    matIron,
  );
  stack.position.set(0, 2.85, 2.65);
  stack.castShadow = true;
  locomotive.add(stack);

  // Cab
  const cab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.35, 1.95, 2.65)),
    matLoco,
  );
  cab.position.set(0, 1.88, -2.25);
  cab.castShadow = true;
  locomotive.add(cab);

  const cabRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.55, 0.18, 2.9)),
    matRoof,
  );
  cabRoof.position.set(0, 2.92, -2.25);
  locomotive.add(cabRoof);

  // Cab windows
  const cabWin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 0.65, 1.3)),
    matWindowGlow,
  );
  cabWin.position.set(0, 2.2, -2.15);
  locomotive.add(cabWin);

  // Front Headlight + Searchlight cone + ground light pool
  const lampHousing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.3, 0.34, 0.35, 10)),
    matIron,
  );
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 2.1, 3.65);
  locomotive.add(lampHousing);

  const lampLens = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10)),
    matHeadlamp,
  );
  lampLens.rotation.x = Math.PI / 2;
  lampLens.position.set(0, 2.1, 3.84);
  locomotive.add(lampLens);

  const beamCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.1, 11.5, 12, 1, true)),
    matBeam,
  );
  beamCone.rotation.x = -Math.PI / 2 + 0.12;
  beamCone.position.set(0, 1.55, 9.4);
  locomotive.add(beamCone);

  const poolPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.5, 8.5)),
    matGroundPool,
  );
  poolPlane.rotation.x = -Math.PI / 2;
  poolPlane.position.set(0, 0.14, 7.2);
  locomotive.add(poolPlane);

  // Bogie wheels
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.18, 10));
  [-2.6, -1.3, 0.5, 1.9, 3.0].forEach((wz) => {
    [-1.08, 1.08].forEach((wx) => {
      const w = new THREE.Mesh(wheelGeo, matIron);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.4, wz);
      locomotive.add(w);
    });
  });

  // Passenger Carriages
  const carriages: THREE.Group[] = [];
  const cBodyGeo = trackGeo(new THREE.BoxGeometry(2.28, 1.85, 6.8));
  const cRoofGeo = trackGeo(new THREE.BoxGeometry(2.38, 0.22, 6.95));
  const cStripeGeo = trackGeo(new THREE.BoxGeometry(2.31, 0.16, 6.82));
  const cWinGeo = trackGeo(new THREE.BoxGeometry(2.33, 0.62, 0.92));

  for (let i = 0; i < carriageCount; i++) {
    const car = new THREE.Group();
    car.name = `TrainCarriage_${i + 1}`;

    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.22, 0.36, 7.1)),
      matIron,
    );
    frame.position.set(0, 0.62, 0);
    frame.castShadow = true;
    car.add(frame);

    const body = new THREE.Mesh(cBodyGeo, matCarriage);
    body.position.set(0, 1.72, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    car.add(body);

    const stripe = new THREE.Mesh(cStripeGeo, matStripe);
    stripe.position.set(0, 1.12, 0);
    car.add(stripe);

    const roof = new THREE.Mesh(cRoofGeo, matRoof);
    roof.position.set(0, 2.75, 0);
    car.add(roof);

    // 4 warm glowing passenger windows along sides
    [-2.1, -0.7, 0.7, 2.1].forEach((wz) => {
      const win = new THREE.Mesh(cWinGeo, matWindowGlow);
      win.position.set(0, 1.88, wz);
      car.add(win);
    });

    [-2.4, -1.4, 1.4, 2.4].forEach((wz) => {
      [-1.06, 1.06].forEach((wx) => {
        const w = new THREE.Mesh(wheelGeo, matIron);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.4, wz);
        car.add(w);
      });
    });

    carriages.push(car);
  }

  return {
    locomotive,
    carriages,
    update(nightFactor: number, tunnelFactor = 0) {
      const glow = Math.max(THREE.MathUtils.clamp(nightFactor, 0, 1), tunnelFactor);
      matWindowGlow.emissiveIntensity = 0.08 + glow * 1.75;
      matHeadlamp.emissiveIntensity = 0.4 + glow * 2.1;
      matBeam.opacity = 0.03 + glow * 0.22;
      matGroundPool.opacity = glow * 0.55;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
