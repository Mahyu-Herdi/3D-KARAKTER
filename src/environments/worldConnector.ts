import * as THREE from 'three';
import {
  buildCarVehicle,
  buildMotorVehicle,
  buildTrainAssembly,
  buildTruckVehicle,
} from '../props/vehicles';
import {
  createSignTexture,
  createWaterMaterial,
} from './terrainShared';

export interface WorldConnectorInstance {
  group: THREE.Group;
  update: (dt: number, elapsed: number, nightFactor: number) => void;
  dispose: () => void;
}

function buildCurveRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  samples: number,
  width: number,
  yOffset = 0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = curve.getPointAt(t);
    curve.getTangentAt(t, tangent).normalize();
    side.crossVectors(up, tangent).normalize();

    const half = width * 0.5;
    positions.push(
      pt.x - side.x * half,
      pt.y + yOffset,
      pt.z - side.z * half,
      pt.x + side.x * half,
      pt.y + yOffset,
      pt.z + side.z * half,
    );
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, t * 20, 1, t * 20);

    if (i < samples) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function buildWorldConnector(): WorldConnectorInstance {
  const group = new THREE.Group();
  group.name = 'WorldConnectorNetwork';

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

  const matAsphalt = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b303a, roughness: 0.88, metalness: 0.04 }),
  );
  const matSidewalk = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa2ad, roughness: 0.84, metalness: 0.04 }),
  );
  const matGuardrail = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.42, metalness: 0.72 }),
  );
  const matMark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f4ee, roughness: 0.65 }),
  );
  const matStone = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x616770, roughness: 0.88, flatShading: true }),
  );
  const matTieWood = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.88, metalness: 0.02 }),
  );
  const matRailSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9da7b5, roughness: 0.28, metalness: 0.84 }),
  );
  const matWarmLamp = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0c8,
      emissive: 0xffb952,
      emissiveIntensity: 0.8,
      roughness: 0.14,
    }),
  );
  const matStationWall = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2d6c5, roughness: 0.78 }),
  );
  const matStationRoof = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b5875, roughness: 0.7, metalness: 0.2 }),
  );

  // 1. Scenic Central Overlook Plaza for characters in Full World View
  const plazaPad = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(8.5, 9.2, 0.22, 24)),
    matSidewalk,
  );
  plazaPad.position.set(0, 0.08, 22);
  plazaPad.receiveShadow = true;
  group.add(plazaPad);

  // 2. Winding River passing beneath the Aesthetic Arch Bridge
  const riverWater = createWaterMaterial(materials, { color: 0x1c7d91, opacity: 0.84, waveScale: 0.065 });
  const riverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-42, 0, -32),
    new THREE.Vector3(-34, 0, -4),
    new THREE.Vector3(-36, 0, 24),
    new THREE.Vector3(-28, 0, 54),
    new THREE.Vector3(-18, 0, 84),
  ]);
  const riverMesh = new THREE.Mesh(
    trackGeo(buildCurveRibbonGeometry(riverCurve, 44, 13.5, 0.09)),
    riverWater.material,
  );
  group.add(riverMesh);

  // 3. Main Highway Curve (Kota -> Gunung Slope -> Arch Bridge -> Desa)
  const highwayCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(64, 0.12, 34),
      new THREE.Vector3(44, 0.12, 10),
      new THREE.Vector3(24, 1.8, -14),
      new THREE.Vector3(0, 2.4, -18),
      new THREE.Vector3(-22, 1.6, -4),
      new THREE.Vector3(-34, 2.9, 14), // Apex over the curved arch bridge!
      new THREE.Vector3(-46, 0.9, 26),
      new THREE.Vector3(-60, 0.12, 32),
    ],
    false,
    'catmullrom',
    0.45,
  );

  // Sidewalk bed + Asphalt deck
  const roadBed = new THREE.Mesh(
    trackGeo(buildCurveRibbonGeometry(highwayCurve, 96, 8.2, -0.02)),
    matSidewalk,
  );
  roadBed.receiveShadow = true;
  group.add(roadBed);

  const roadSurface = new THREE.Mesh(
    trackGeo(buildCurveRibbonGeometry(highwayCurve, 96, 6.4, 0.04)),
    matAsphalt,
  );
  roadSurface.receiveShadow = true;
  group.add(roadSurface);

  // White dashed center markings + guardrail posts + streetlamps along highway
  const upVec = new THREE.Vector3(0, 1, 0);
  const tangentVec = new THREE.Vector3();
  const sideVec = new THREE.Vector3();

  const dashGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.03, 1.9));
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 6));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 7));
  const bulbGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.14, 0.22));

  for (let i = 1; i < 42; i++) {
    const t = i / 42;
    const pt = highwayCurve.getPointAt(t);
    highwayCurve.getTangentAt(t, tangentVec).normalize();
    sideVec.crossVectors(upVec, tangentVec).normalize();

    const yaw = Math.atan2(tangentVec.x, tangentVec.z);

    // Center white dash
    const dash = new THREE.Mesh(dashGeo, matMark);
    dash.position.set(pt.x, pt.y + 0.06, pt.z);
    dash.rotation.y = yaw;
    group.add(dash);

    // Guardrails on elevated slope / bridge sections
    if (pt.y > 0.6) {
      [-3.7, 3.7].forEach((offset) => {
        const post = new THREE.Mesh(postGeo, matGuardrail);
        post.position.set(pt.x + sideVec.x * offset, pt.y + 0.36, pt.z + sideVec.z * offset);
        group.add(post);
      });
    }

    // Highway streetlamps every 4th step
    if (i % 4 === 0) {
      const sideSign = (i / 4) % 2 === 0 ? 1 : -1;
      const lx = pt.x + sideVec.x * 3.85 * sideSign;
      const lz = pt.z + sideVec.z * 3.85 * sideSign;
      const pole = new THREE.Mesh(poleGeo, matGuardrail);
      pole.position.set(lx, pt.y + 2.1, lz);
      group.add(pole);

      const bulb = new THREE.Mesh(bulbGeo, matWarmLamp);
      bulb.position.set(lx - sideVec.x * 0.45 * sideSign, pt.y + 4.15, lz - sideVec.z * 0.45 * sideSign);
      bulb.rotation.y = yaw;
      group.add(bulb);
    }
  }

  // 4. Aesthetic Arch Bridge Span over River (around t ~ 0.625, near (-34, 2.9, 14))
  const bridgeCenter = highwayCurve.getPointAt(0.625);
  const bridgeTan = highwayCurve.getTangentAt(0.625).normalize();
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(bridgeCenter.x, 0, bridgeCenter.z);
  bridgeGroup.rotation.y = Math.atan2(bridgeTan.x, bridgeTan.z);

  // Twin graceful parabolic arches + pillars
  const archSpan = 16;
  const archCount = 11;
  const archSegGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.45, 1.8));
  const pierGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.6, 3.2, 8));

  [-3.8, 3.8].forEach((sideX) => {
    for (let a = 0; a < archCount; a++) {
      const f = (a / (archCount - 1)) * 2 - 1;
      const z = f * (archSpan * 0.5);
      const y = 3.2 + (1 - f * f) * 3.6;
      const seg = new THREE.Mesh(archSegGeo, matMark);
      seg.position.set(sideX, y, z);
      seg.rotation.x = Math.atan(-2 * f * 3.6 / (archSpan * 0.5));
      seg.castShadow = true;
      bridgeGroup.add(seg);
    }
  });

  [-6.8, 6.8].forEach((pz) => {
    [-3.5, 3.5].forEach((px) => {
      const pier = new THREE.Mesh(pierGeo, matStone);
      pier.position.set(px, 1.3, pz);
      pier.castShadow = true;
      bridgeGroup.add(pier);
    });
  });
  group.add(bridgeGroup);

  // 5. Railway Circuit + Mountain Stone Tunnel + Small City Station
  const railCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(56, 0.25, 16), // City station
      new THREE.Vector3(38, 0.45, -8),
      new THREE.Vector3(16, 1.4, -22), // Tunnel east entrance
      new THREE.Vector3(0, 1.4, -24), // Inside mountain stone tunnel
      new THREE.Vector3(-16, 1.4, -22), // Tunnel west exit
      new THREE.Vector3(-38, 0.45, -2),
      new THREE.Vector3(-54, 0.25, 20), // Village pass
      new THREE.Vector3(-42, 0.25, 58),
      new THREE.Vector3(0, 0.25, 62),
      new THREE.Vector3(48, 0.25, 52),
    ],
    true,
    'catmullrom',
    0.5,
  );

  // Gravel ballast bed + Twin steel rails + Wooden sleepers
  const ballast = new THREE.Mesh(
    trackGeo(buildCurveRibbonGeometry(railCurve, 140, 3.4, -0.05)),
    matStone,
  );
  ballast.receiveShadow = true;
  group.add(ballast);

  const railLeftPts: THREE.Vector3[] = [];
  const railRightPts: THREE.Vector3[] = [];
  const sleeperGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.12, 0.32));

  const railSteps = 160;
  for (let i = 0; i < railSteps; i++) {
    const t = i / railSteps;
    const pt = railCurve.getPointAt(t);
    railCurve.getTangentAt(t, tangentVec).normalize();
    sideVec.crossVectors(upVec, tangentVec).normalize();

    railLeftPts.push(new THREE.Vector3(pt.x - sideVec.x * 0.78, pt.y + 0.14, pt.z - sideVec.z * 0.78));
    railRightPts.push(new THREE.Vector3(pt.x + sideVec.x * 0.78, pt.y + 0.14, pt.z + sideVec.z * 0.78));

    if (i % 2 === 0) {
      const sleeper = new THREE.Mesh(sleeperGeo, matTieWood);
      sleeper.position.set(pt.x, pt.y + 0.04, pt.z);
      sleeper.rotation.y = Math.atan2(tangentVec.x, tangentVec.z);
      group.add(sleeper);
    }
  }

  const railLeftCurve = new THREE.CatmullRomCurve3(railLeftPts, true);
  const railRightCurve = new THREE.CatmullRomCurve3(railRightPts, true);
  group.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(railLeftCurve, 140, 0.075, 5, true)), matRailSteel),
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(railRightCurve, 140, 0.075, 5, true)), matRailSteel),
  );

  // Small City Train Station
  const station = new THREE.Group();
  station.position.set(53.5, 0.12, 16);
  station.rotation.y = -0.55;

  const stPlatform = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.65, 11)), matSidewalk);
  stPlatform.position.set(-3.4, 0.32, 0);
  stPlatform.receiveShadow = true;
  station.add(stPlatform);

  const stBuilding = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 3.2, 7.6)), matStationWall);
  stBuilding.position.set(-4.2, 2.2, 0);
  stBuilding.castShadow = true;
  station.add(stBuilding);

  const stRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.28, 11.4)), matStationRoof);
  stRoof.position.set(-3.2, 3.9, 0);
  stRoof.castShadow = true;
  station.add(stRoof);

  const stSignTex = createSignTexture('STASIUN KOTA', 'JALUR KERETA GUNUNG', '#1c2a3a', '#f2b84b', '#ffffff');
  textures.push(stSignTex);
  const stSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stSignTex,
      emissiveMap: stSignTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.3,
    }),
  );
  const stSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.0, 4.4)), stSignMat);
  stSign.position.set(-0.6, 4.55, 0);
  station.add(stSign);
  group.add(station);

  // Mountain Stone Tunnel (wraps around rail near x: -16..16, z: -24, y: 1.4)
  const tunnelGroup = new THREE.Group();
  tunnelGroup.name = 'MountainRailTunnel';

  const tunnelLights: THREE.PointLight[] = [];
  const tArchGeo = trackGeo(new THREE.CylinderGeometry(4.2, 4.6, 3.4, 8, 1, false, 0, Math.PI));
  const tWallLampGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.32, 0.45));

  for (let i = 0; i < 11; i++) {
    const tFrac = i / 10;
    const tVal = 0.22 + tFrac * 0.14;
    const pt = railCurve.getPointAt(tVal);
    railCurve.getTangentAt(tVal, tangentVec).normalize();

    const arch = new THREE.Mesh(tArchGeo, matStone);
    arch.position.set(pt.x, pt.y + 0.2, pt.z);
    arch.rotation.order = 'YXZ';
    arch.rotation.y = Math.atan2(tangentVec.x, tangentVec.z);
    arch.rotation.z = Math.PI / 2;
    arch.rotation.x = Math.PI / 2;
    arch.castShadow = true;
    tunnelGroup.add(arch);

    // Warm yellow wall lamps inside tunnel
    if (i % 2 === 1) {
      sideVec.crossVectors(upVec, tangentVec).normalize();
      const lampMesh = new THREE.Mesh(tWallLampGeo, matWarmLamp);
      lampMesh.position.set(pt.x + sideVec.x * 2.35, pt.y + 2.45, pt.z + sideVec.z * 2.35);
      lampMesh.rotation.y = Math.atan2(tangentVec.x, tangentVec.z);
      tunnelGroup.add(lampMesh);
    }
  }

  // 2 warm interior tunnel PointLights so train glows warmly passing through!
  [-7, 7].forEach((tx) => {
    const pt = new THREE.PointLight(0xffbe5e, 3.8, 22, 1.5);
    pt.position.set(tx, 3.8, -23.5);
    tunnelGroup.add(pt);
    tunnelLights.push(pt);
  });

  group.add(tunnelGroup);

  // 6. Automated Looping Vehicles (Train + Road Traffic)
  const train = buildTrainAssembly({ carriageCount: 3 });
  group.add(train.locomotive, ...train.carriages);

  const carSuv = buildCarVehicle({ variant: 'suv', bodyColor: 0x3a6f91 });
  const carSedan = buildCarVehicle({ variant: 'sedan', bodyColor: 0xc94a38 });
  const motorMatic = buildMotorVehicle({ style: 'matic', bodyColor: 0xe38444 });
  const motorClassic = buildMotorVehicle({ style: 'classic', bodyColor: 0x2f6959 });
  const pickup = buildTruckVehicle({ bodyColor: 0x417a6b });
  group.add(carSuv.group, carSedan.group, motorMatic.group, motorClassic.group, pickup.group);

  interface RoadAgent {
    vehicle: ReturnType<typeof buildCarVehicle> | ReturnType<typeof buildMotorVehicle> | ReturnType<typeof buildTruckVehicle>;
    t: number;
    speed: number;
    dir: 1 | -1;
    laneOffset: number;
  }

  const roadAgents: RoadAgent[] = [
    { vehicle: carSuv, t: 0.1, speed: 0.055, dir: 1, laneOffset: 1.45 },
    { vehicle: motorMatic, t: 0.48, speed: 0.068, dir: 1, laneOffset: 1.55 },
    { vehicle: pickup, t: 0.82, speed: 0.048, dir: 1, laneOffset: 1.45 },
    { vehicle: carSedan, t: 0.9, speed: 0.058, dir: -1, laneOffset: -1.45 },
    { vehicle: motorClassic, t: 0.35, speed: 0.065, dir: -1, laneOffset: -1.55 },
  ];

  let trainProgress = 0.04;
  const _pt = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  const _look = new THREE.Vector3();

  return {
    group,
    update(dt: number, _elapsed: number, nightFactor: number) {
      riverWater.update(_elapsed);

      matWarmLamp.emissiveIntensity = 0.45 + nightFactor * 1.9;
      stSignMat.emissiveIntensity = 0.25 + nightFactor * 0.95;
      tunnelLights.forEach((pt) => {
        pt.intensity = 2.6 + nightFactor * 2.8;
      });

      // Advance Train continuously along closed circuit
      trainProgress = (trainProgress + dt * 0.036) % 1;
      const inTunnel = trainProgress >= 0.21 && trainProgress <= 0.37 ? 1 : 0;
      train.update(nightFactor, inTunnel);

      const placeTrainUnit = (unit: THREE.Object3D, tVal: number) => {
        const wrapped = ((tVal % 1) + 1) % 1;
        railCurve.getPointAt(wrapped, _pt);
        railCurve.getTangentAt(wrapped, _tan).normalize();
        unit.position.set(_pt.x, _pt.y + 0.12, _pt.z);
        _look.copy(unit.position).add(_tan);
        unit.lookAt(_look);
      };

      placeTrainUnit(train.locomotive, trainProgress);
      train.carriages.forEach((car, idx) => {
        placeTrainUnit(car, trainProgress - (idx + 1) * 0.0255);
      });

      // Advance 2-way road traffic along Highway Curve
      roadAgents.forEach((ag) => {
        ag.t += dt * ag.speed * ag.dir;
        if (ag.t > 1) ag.t = 0;
        if (ag.t < 0) ag.t = 1;

        highwayCurve.getPointAt(ag.t, _pt);
        highwayCurve.getTangentAt(ag.t, _tan).normalize();
        sideVec.crossVectors(upVec, _tan).normalize();

        ag.vehicle.group.position.set(
          _pt.x + sideVec.x * ag.laneOffset,
          _pt.y + 0.05,
          _pt.z + sideVec.z * ag.laneOffset,
        );
        _look.copy(ag.vehicle.group.position).addScaledVector(_tan, ag.dir);
        ag.vehicle.group.lookAt(_look);
        ag.vehicle.update(nightFactor, dt * 6.5 * ag.dir);
      });
    },
    dispose() {
      train.dispose();
      carSuv.dispose();
      carSedan.dispose();
      motorMatic.dispose();
      motorClassic.dispose();
      pickup.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
