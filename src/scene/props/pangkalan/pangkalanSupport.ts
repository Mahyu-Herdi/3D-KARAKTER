import * as THREE from 'three';
import type { Aabb } from '../../world/studioCollision';
import type { PangkalanMaterialSet } from './pangkalanMaterials';

export interface PangkalanSupportResult {
  lampuLandasanGroup: THREE.Group;
  materialStagingGroup: THREE.Group;
  spareMaterialGroup: THREE.Group;
  peralatanServisGroup: THREE.Group;
  rambuKeselamatanGroup: THREE.Group;
  runwayHalos: THREE.Sprite[];
  warningBeacons: Array<{ spinner: THREE.Group; halo: THREE.Sprite; phase: number }>;
  colliders: Aabb[];
}

function addM(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

export function buildPangkalanSupport(
  m: PangkalanMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
): PangkalanSupportResult {
  const runwayHalos: THREE.Sprite[] = [];
  const warningBeacons: Array<{ spinner: THREE.Group; halo: THREE.Sprite; phase: number }> = [];
  const colliders: Aabb[] = [];

  // -------------------------------------------------------------------------
  // 7. LAMPU LANDASAN DI SISI AREA PARKIR (Runway Edge & Pad Approach Lights)
  // -------------------------------------------------------------------------
  const lampuLandasanGroup = new THREE.Group();
  lampuLandasanGroup.name = 'LampuLandasanPangkalan';

  const lightBaseGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.21, 0.14, 10));
  const lightCollarGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10));
  const lightDomeGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 8));
  const lightHoodGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.018, 6, 12));

  const cyanHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: m.glowHaloTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const amberHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: m.glowHaloTex,
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  const addRunwayLight = (x: number, z: number, amber = false) => {
    addM(lampuLandasanGroup, lightBaseGeo, m.darkCore, x, 0.18, z, 0, 0, 0, true, true);
    addM(lampuLandasanGroup, lightCollarGeo, m.safetyYellow, x, 0.28, z, 0, 0, 0, true, true);
    addM(
      lampuLandasanGroup,
      lightDomeGeo,
      amber ? m.runwayLightAmber : m.runwayLightCyan,
      x,
      0.38,
      z,
      0,
      0,
      0,
      false,
      false,
    );
    addM(lampuLandasanGroup, lightHoodGeo, m.gunmetalBeam, x, 0.36, z, Math.PI / 2, 0, 0, false, false);

    const sp = new THREE.Sprite(amber ? amberHaloMat : cyanHaloMat);
    sp.position.set(x, 0.42, z);
    sp.scale.set(0.92, 0.92, 1);
    lampuLandasanGroup.add(sp);
    runwayHalos.push(sp);
  };

  // West & North & East perimeter runway edge lights + taxiway markers
  [51.4, 56.5, 61.6, 66.8, 72.4, 78.2].forEach((lz, idx) => {
    addRunwayLight(2.9, lz, idx === 0 || idx === 5);
  });
  [51.4, 61.8, 78.2].forEach((lz, idx) => {
    addRunwayLight(39.4, lz, idx === 0 || idx === 2);
  });
  // North approach threshold pairs flanking entrance & PAD-01 lane
  [8.4, 18.0, 24.4, 34.0].forEach((lx, idx) => {
    addRunwayLight(lx, 51.0, idx === 1 || idx === 2);
  });
  // Octagonal PAD-01 inset perimeter beacons (at 6.1m radius)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    addRunwayLight(13.2 + Math.cos(a) * 6.0, 59.5 + Math.sin(a) * 6.0, false);
  }

  // -------------------------------------------------------------------------
  // 10. MATERIAL PEMBANGUNAN (Balok beton, Tiang, Rangka atap, Panel dinding)
  // -------------------------------------------------------------------------
  const materialStagingGroup = new THREE.Group();
  materialStagingGroup.name = 'MaterialPembangunanUtama';

  const spareMaterialGroup = new THREE.Group();
  spareMaterialGroup.name = 'MaterialCadanganSamping';

  const palletDeckGeo = trackGeo(new THREE.BoxGeometry(1.6, 0.09, 1.35));
  const blockGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.24, 0.24));
  const girderGeo = trackGeo(new THREE.BoxGeometry(4.2, 0.22, 0.22));
  const stackPanelGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.06, 1.25));

  const buildConcretePallet = (parent: THREE.Object3D, x: number, yBase: number, z: number, ry = 0, rows = 3) => {
    const g = new THREE.Group();
    g.position.set(x, yBase, z);
    g.rotation.y = ry;
    addM(g, palletDeckGeo, m.timberPallet, 0, 0.045, 0, 0, 0, 0, true, true);
    for (let layer = 0; layer < rows; layer++) {
      for (let ix = -1; ix <= 1; ix++) {
        for (let iz = -1; iz <= 1; iz += 2) {
          addM(
            g,
            blockGeo,
            m.concreteBlock,
            ix * 0.49,
            0.21 + layer * 0.25,
            iz * 0.28,
            0,
            (layer % 2) * 0.04,
            0,
            true,
            true,
          );
        }
      }
    }
    parent.add(g);
  };

  const buildBeamBundle = (parent: THREE.Object3D, x: number, yBase: number, z: number, ry = 0) => {
    const g = new THREE.Group();
    g.position.set(x, yBase, z);
    g.rotation.y = ry;
    ([-1.5, 1.5] as const).forEach((ox) => {
      addM(g, trackGeo(new THREE.BoxGeometry(0.24, 0.14, 1.1)), m.timberPallet, ox, 0.07, 0, 0, 0, 0, true, true);
    });
    for (let layer = 0; layer < 2; layer++) {
      for (let iz = -1; iz <= 1; iz++) {
        addM(
          g,
          girderGeo,
          layer === 1 && iz === 0 ? m.safetyYellow : m.gunmetalBeam,
          0,
          0.25 + layer * 0.24,
          iz * 0.28,
          0,
          0,
          0,
          true,
          true,
        );
      }
    }
    parent.add(g);
  };

  const buildPanelStack = (parent: THREE.Object3D, x: number, yBase: number, z: number, ry = 0) => {
    const g = new THREE.Group();
    g.position.set(x, yBase, z);
    g.rotation.y = ry;
    addM(g, palletDeckGeo, m.timberPallet, 0, 0.045, 0, 0, 0, 0, true, true);
    for (let i = 0; i < 6; i++) {
      addM(
        g,
        stackPanelGeo,
        i % 2 === 0 ? m.titaniumPanel : m.chromeTrim,
        0,
        0.13 + i * 0.068,
        0,
        0,
        (i % 2) * 0.02,
        0,
        true,
        true,
      );
    }
    parent.add(g);
  };

  const buildRoofTrussRack = (parent: THREE.Object3D, x: number, yBase: number, z: number, ry = 0) => {
    const g = new THREE.Group();
    g.position.set(x, yBase, z);
    g.rotation.y = ry;
    // A-frame modular roof truss assembly leaning on wooden sleepers
    ([-0.35, 0.35] as const).forEach((oz) => {
      addM(g, trackGeo(new THREE.BoxGeometry(3.8, 0.14, 0.14)), m.gunmetalBeam, 0, 0.22, oz, 0, 0, 0, true, true);
      addM(g, trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.12)), m.gunmetalBeam, -0.92, 0.72, oz, 0, 0, 0.48, true, true);
      addM(g, trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.12)), m.gunmetalBeam, 0.92, 0.72, oz, 0, 0, -0.48, true, true);
      addM(g, trackGeo(new THREE.BoxGeometry(0.11, 0.92, 0.11)), m.safetyYellow, 0, 0.68, oz, 0, 0, 0, true, true);
    });
    parent.add(g);
  };

  // Staging stacks used on active apron during construction episodes (Stage 0-2)
  buildConcretePallet(materialStagingGroup, 7.2, 0.06, 54.0, 0.22, 3);
  buildConcretePallet(materialStagingGroup, 9.5, 0.06, 53.5, -0.14, 2);
  buildBeamBundle(materialStagingGroup, 26.5, 0.06, 55.2, 0.12);
  buildPanelStack(materialStagingGroup, 31.8, 0.06, 54.5, -0.25);
  buildRoofTrussRack(materialStagingGroup, 19.2, 0.06, 65.5, 0.08);

  // Permanent neat spare-material depot parked cleanly East of Hangar (outside runway pad, Stage 0-3!)
  buildConcretePallet(spareMaterialGroup, 42.4, 0.06, 65.2, 0.1, 3);
  buildBeamBundle(spareMaterialGroup, 42.8, 0.06, 69.8, Math.PI * 0.5);
  buildPanelStack(spareMaterialGroup, 42.6, 0.06, 74.2, 0.08);
  buildRoofTrussRack(spareMaterialGroup, 42.6, 0.06, 60.5, Math.PI * 0.5);
  colliders.push(
    { minX: 41.3, maxX: 44.0, minZ: 58.6, maxZ: 75.8, label: 'Depo Material Konstruksi' },
  );

  // -------------------------------------------------------------------------
  // 12. PERALATAN SERVIS PESAWAT (Trolley, Dongkrak, GPU Generator, Wheel Chocks)
  // -------------------------------------------------------------------------
  const peralatanServisGroup = new THREE.Group();
  peralatanServisGroup.name = 'PeralatanServisPesawat';

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10));
  wheelGeo.rotateZ(Math.PI / 2);

  // A) Rolling Tool Trolley near PAD-01 / Repair Bay (31.5, 58.4)
  {
    const trolley = new THREE.Group();
    trolley.position.set(31.5, 0.115, 58.4);
    trolley.rotation.y = -0.45;
    addM(trolley, trackGeo(new THREE.BoxGeometry(0.95, 0.78, 0.54)), m.industrialOrange, 0, 0.52, 0, 0, 0, 0, true, true);
    // Drawers
    [0.34, 0.52, 0.7].forEach((dy) => {
      addM(trolley, trackGeo(new THREE.BoxGeometry(0.84, 0.13, 0.04)), m.darkCore, 0, dy, 0.275, 0, 0, 0, false, false);
    });
    // Chrome push handle & rubber top tray
    addM(trolley, trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8)), m.chromeTrim, 0.55, 0.88, 0, Math.PI / 2, 0, 0, true, false);
    addM(trolley, trackGeo(new THREE.BoxGeometry(0.98, 0.05, 0.56)), m.darkCore, 0, 0.93, 0, 0, 0, 0, true, true);
    ([-0.38, 0.38] as const).forEach((wx) => {
      ([-0.2, 0.2] as const).forEach((wz) => {
        addM(trolley, wheelGeo, m.darkCore, wx, 0.11, wz, 0, 0, 0, true, false);
      });
    });
    peralatanServisGroup.add(trolley);
    colliders.push({ minX: 30.8, maxX: 32.2, minZ: 57.8, maxZ: 59.0, label: 'Troli Perkakas Servis' });
  }

  // B) Mobile Ground Power Unit (GPU Generator Cart + Coiled Copper Cable) at (20.2, 60.2)
  {
    const gpu = new THREE.Group();
    gpu.position.set(20.2, 0.115, 60.2);
    gpu.rotation.y = 0.52;
    addM(gpu, trackGeo(new THREE.BoxGeometry(1.45, 0.82, 0.86)), m.safetyYellow, 0, 0.56, 0, 0, 0, 0, true, true);
    addM(gpu, trackGeo(new THREE.BoxGeometry(1.52, 0.14, 0.92)), m.darkCore, 0, 0.18, 0, 0, 0, 0, true, true);
    // Top radiator louver & glowing status screen
    addM(gpu, trackGeo(new THREE.BoxGeometry(0.68, 0.06, 0.52)), m.gunmetalBeam, -0.22, 0.99, 0, 0, 0, 0, false, true);
    addM(gpu, trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.04)), m.hudScreenCyan, 0.38, 0.72, -0.44, 0, 0, 0, false, false);
    // Coiled copper power cable torus
    addM(gpu, trackGeo(new THREE.TorusGeometry(0.24, 0.045, 8, 16)), m.copperAccent, 0.76, 0.38, 0.1, 0, Math.PI / 2, 0, true, false);
    // 4 heavy wheels + tow tongue
    ([-0.55, 0.55] as const).forEach((wx) => {
      ([-0.46, 0.46] as const).forEach((wz) => {
        const w = addM(gpu, wheelGeo, m.darkCore, wx, 0.16, wz, 0, Math.PI / 2, 0, true, false);
        w.scale.set(1.35, 1.35, 1.35);
      });
    });
    peralatanServisGroup.add(gpu);
    colliders.push({ minX: 19.3, maxX: 21.1, minZ: 59.3, maxZ: 61.1, label: 'Unit Daya GPU Pesawat' });
  }

  // C) Twin Hydraulic Aircraft Jacks + Pressurized Coolant Cart inside/near Hanggar & Repair Bay
  const buildHydraulicJack = (x: number, y: number, z: number) => {
    const jack = new THREE.Group();
    jack.position.set(x, y, z);
    addM(jack, trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 0.14, 3)), m.safetyYellow, 0, 0.07, 0, 0, 0, 0, true, true);
    addM(jack, trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 10)), m.gunmetalBeam, 0, 0.58, 0, 0, 0, 0, true, true);
    addM(jack, trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 10)), m.chromeTrim, 0, 1.24, 0, 0, 0, 0, true, false);
    addM(jack, trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12)), m.darkCore, 0, 1.54, 0, 0, 0, 0, true, false);
    peralatanServisGroup.add(jack);
  };
  buildHydraulicJack(24.2, 0.13, 73.2);
  buildHydraulicJack(34.2, 0.13, 73.2);

  // Wheel chocks near PAD-01 nose stop & Hanggar interior
  const chockGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 3));
  chockGeo.rotateZ(Math.PI / 2);
  ([
    [12.3, 0.115, 55.6],
    [14.1, 0.115, 55.6],
    [28.3, 0.13, 66.2],
    [30.1, 0.13, 66.2],
  ] as const).forEach(([cx, cy, cz]) => {
    addM(peralatanServisGroup, chockGeo, m.safetyYellow, cx, cy + 0.09, cz, 0, 0, 0, true, true);
  });

  // -------------------------------------------------------------------------
  // 13. LAMPU PERINGATAN & RAMBU KESELAMATAN (Beacons, Bollards, Cones, Signs)
  // -------------------------------------------------------------------------
  const rambuKeselamatanGroup = new THREE.Group();
  rambuKeselamatanGroup.name = 'RambuDanLampuPeringatan';

  const beaconPoleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 2.2, 8));
  const beaconCapGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10));
  const addWarningBeacon = (x: number, yBase: number, z: number, phase: number) => {
    const g = new THREE.Group();
    g.position.set(x, yBase, z);
    addM(g, trackGeo(new THREE.BoxGeometry(0.42, 0.18, 0.42)), m.hazardStripe, 0, 0.09, 0, 0, 0, 0, true, true);
    addM(g, beaconPoleGeo, m.gunmetalBeam, 0, 1.25, 0, 0, 0, 0, true, true);
    addM(g, beaconCapGeo, m.beaconAmber, 0, 2.46, 0, 0, 0, 0, false, false);
    const spinner = new THREE.Group();
    spinner.position.set(0, 2.46, 0);
    addM(spinner, trackGeo(new THREE.BoxGeometry(0.28, 0.12, 0.06)), m.safetyYellow, 0, 0, 0, 0, 0, 0, false, false);
    g.add(spinner);

    const halo = new THREE.Sprite(amberHaloMat);
    halo.position.set(0, 2.48, 0);
    halo.scale.set(1.35, 1.35, 1);
    g.add(halo);

    rambuKeselamatanGroup.add(g);
    warningBeacons.push({ spinner, halo, phase });
    colliders.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25, label: 'Tiang Lampu Peringatan' });
  };

  addWarningBeacon(23.1, 0.115, 61.2, 0.0);
  addWarningBeacon(35.3, 0.115, 61.2, Math.PI * 0.5);
  addWarningBeacon(24.0, 0.06, 49.4, Math.PI);

  // Striped steel safety bollards guarding Control Tower & Repair Bay corners
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 10));
  ([
    [3.3, 68.4],
    [7.5, 68.4],
    [7.5, 72.6],
    [31.9, 53.5],
    [31.9, 60.1],
  ] as const).forEach(([bx, bz]) => {
    addM(rambuKeselamatanGroup, bollardGeo, m.hazardStripe, bx, 0.56, bz, 0, 0, 0, true, true);
    colliders.push({ minX: bx - 0.16, maxX: bx + 0.16, minZ: bz - 0.16, maxZ: bz + 0.16, label: 'Bollard Pengaman' });
  });

  // High-visibility Orange Safety Cones
  const coneBaseGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.05, 0.38));
  const coneBodyGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.16, 0.54, 10));
  const coneStripeGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.125, 0.16, 10));
  ([
    [6.6, 54.0],
    [6.6, 63.0],
    [19.8, 54.0],
    [25.6, 61.2],
    [32.8, 61.2],
  ] as const).forEach(([cx, cz]) => {
    addM(rambuKeselamatanGroup, coneBaseGeo, m.darkCore, cx, 0.14, cz, 0, 0, 0, true, true);
    addM(rambuKeselamatanGroup, coneBodyGeo, m.industrialOrange, cx, 0.43, cz, 0, 0, 0, true, true);
    addM(rambuKeselamatanGroup, coneStripeGeo, m.markingWhite, cx, 0.46, cz, 0, 0, 0, false, false);
  });

  // Safety Signboards: "ZONA LANDASAN PESAWAT" & "AWAS PINTU OTOMATIS"
  const buildSafetySignPost = (
    x: number,
    yBase: number,
    z: number,
    ry: number,
    faceMat: THREE.Material,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, yBase, z);
    g.rotation.y = ry;
    addM(g, trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 1.85, 8)), m.gunmetalBeam, 0, 0.92, 0, 0, 0, 0, true, true);
    addM(g, trackGeo(new THREE.BoxGeometry(1.16, 0.88, 0.06)), m.darkCore, 0, 1.72, 0, 0, 0, 0, true, true);
    addM(g, trackGeo(new THREE.PlaneGeometry(1.08, 0.8)), faceMat, 0, 1.72, -0.034, 0, Math.PI, 0, false, false);
    addM(g, trackGeo(new THREE.PlaneGeometry(1.08, 0.8)), faceMat, 0, 1.72, 0.034, 0, 0, 0, false, false);
    rambuKeselamatanGroup.add(g);
    colliders.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35, label: 'Rambu Keselamatan' });
  };

  buildSafetySignPost(17.8, 0.06, 49.8, 0.25, m.signSafetyZone);
  buildSafetySignPost(22.5, 0.115, 61.1, 0.0, m.signSafetyAutoDoor);

  return {
    lampuLandasanGroup,
    materialStagingGroup,
    spareMaterialGroup,
    peralatanServisGroup,
    rambuKeselamatanGroup,
    runwayHalos,
    warningBeacons,
    colliders,
  };
}
