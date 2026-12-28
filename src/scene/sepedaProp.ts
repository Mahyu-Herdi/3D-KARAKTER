import * as THREE from 'three';

export interface SepedaRig {
  root: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  crank: THREE.Group;
  handlebarPivot: THREE.Group;
  update: (speed: number, steer: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Smooth sculpted Indonesian Village Bicycle ("Sepeda Desa")
 * Matching our warm Pixar-PBR aesthetic (no blocky geometry).
 * Grounded flush at y = 0.000 facing +Z.
 */
export function buildSepedaProp(scene: THREE.Scene): SepedaRig {
  const root = new THREE.Group();
  root.name = 'SepedaDesa';
  root.visible = false;
  scene.add(root);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const matFrame = tM(new THREE.MeshPhysicalMaterial({ color: 0x2c7873, roughness: 0.28, metalness: 0.3, clearcoat: 0.65 }));
  const matChrome = tM(new THREE.MeshStandardMaterial({ color: 0xd9e2ec, roughness: 0.16, metalness: 0.92 }));
  const matRubber = tM(new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.88 }));
  const matLeather = tM(new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.62 }));
  const matWicker = tM(new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.86 }));
  const matLamp = tM(new THREE.MeshStandardMaterial({ color: 0xfff0b8, emissive: 0xffd066, emissiveIntensity: 0.9 }));

  const wheelR = 0.34;
  const makeWheel = (zPos: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(0, wheelR, zPos);
    root.add(g);

    // Tire & chrome rim
    const tire = new THREE.Mesh(tG(new THREE.TorusGeometry(wheelR - 0.025, 0.028, 12, 32)), matRubber);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    g.add(tire);

    const rim = new THREE.Mesh(tG(new THREE.TorusGeometry(wheelR - 0.048, 0.012, 8, 28)), matChrome);
    rim.rotation.y = Math.PI / 2;
    g.add(rim);

    // Hub
    const hub = new THREE.Mesh(tG(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 10)), matChrome);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);

    // 8 crisp spokes
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(tG(new THREE.CylinderGeometry(0.004, 0.004, (wheelR - 0.05) * 2, 6)), matChrome);
      sp.rotation.x = (i / 8) * Math.PI;
      g.add(sp);
    }
    return g;
  };

  const rearWheel = makeWheel(-0.56);
  const frontWheel = makeWheel(0.56);

  const addTube = (parent: THREE.Object3D, pts: Array<[number, number, number]>, r: number, mat: THREE.Material) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const mesh = new THREE.Mesh(tG(new THREE.TubeGeometry(curve, 14, r, 10, false)), mat);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Classic step-through curved steel frame
  addTube(root, [[0, 0.34, -0.56], [0, 0.36, -0.14], [0, 0.78, -0.24]], 0.022, matFrame); // seat tube
  addTube(root, [[0, 0.36, -0.14], [0, 0.48, 0.18], [0, 0.78, 0.42]], 0.024, matFrame); // curved down tube
  addTube(root, [[0, 0.62, -0.2], [0, 0.64, 0.16], [0, 0.74, 0.41]], 0.018, matFrame); // mid curve
  // Rear stays (left & right)
  ([-0.055, 0.055] as const).forEach((sx) => {
    addTube(root, [[sx, 0.34, -0.56], [sx * 0.45, 0.36, -0.14]], 0.012, matFrame);
    addTube(root, [[sx, 0.34, -0.56], [sx * 0.35, 0.7, -0.22]], 0.011, matFrame);
  });

  // Rear luggage rack
  addTube(root, [[-0.08, 0.72, -0.28], [-0.08, 0.72, -0.74], [0.08, 0.72, -0.74], [0.08, 0.72, -0.28]], 0.01, matChrome);
  ([-0.07, 0.07] as const).forEach((sx) => {
    addTube(root, [[sx, 0.36, -0.56], [sx, 0.72, -0.64]], 0.008, matChrome);
  });

  // Leather saddle + post
  addTube(root, [[0, 0.72, -0.22], [0, 0.88, -0.26]], 0.016, matChrome);
  const saddle = new THREE.Mesh(tG(new THREE.SphereGeometry(0.11, 14, 10)), matLeather);
  saddle.scale.set(0.9, 0.36, 1.35);
  saddle.position.set(0, 0.9, -0.26);
  saddle.castShadow = true;
  root.add(saddle);

  // Crank & pedals
  const crank = new THREE.Group();
  crank.position.set(0, 0.35, -0.14);
  root.add(crank);
  const sprocket = new THREE.Mesh(tG(new THREE.CylinderGeometry(0.085, 0.085, 0.016, 16)), matChrome);
  sprocket.rotation.z = Math.PI / 2;
  sprocket.position.x = 0.05;
  crank.add(sprocket);
  ([-1, 1] as const).forEach((side) => {
    const arm = new THREE.Mesh(tG(new THREE.BoxGeometry(0.016, 0.14, 0.022)), matChrome);
    arm.position.set(side * 0.075, side * 0.06, 0);
    crank.add(arm);
    const pedal = new THREE.Mesh(tG(new THREE.BoxGeometry(0.08, 0.022, 0.055)), matRubber);
    pedal.position.set(side * 0.12, side * 0.12, 0);
    crank.add(pedal);
  });

  // Steering handlebar pivot + fork + front wicker basket + lamp
  const handlebarPivot = new THREE.Group();
  handlebarPivot.position.set(0, 0.78, 0.41);
  root.add(handlebarPivot);

  addTube(handlebarPivot, [[0, -0.14, 0.04], [0, 0.24, -0.06]], 0.018, matChrome);
  ([-0.05, 0.05] as const).forEach((sx) => {
    addTube(handlebarPivot, [[sx * 0.5, -0.06, 0.02], [sx, -0.44, 0.15]], 0.013, matFrame);
  });
  // Swept cruiser handlebar + leather grips
  addTube(handlebarPivot, [[-0.27, 0.28, -0.16], [-0.14, 0.27, -0.04], [0, 0.24, -0.04], [0.14, 0.27, -0.04], [0.27, 0.28, -0.16]], 0.014, matChrome);
  ([-0.26, 0.26] as const).forEach((gx) => {
    const grip = new THREE.Mesh(tG(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 10)), matLeather);
    grip.rotation.x = Math.PI / 2;
    grip.rotation.z = gx < 0 ? 0.3 : -0.3;
    grip.position.set(gx, 0.28, -0.15);
    handlebarPivot.add(grip);
  });
  // Front wicker basket
  const basket = new THREE.Mesh(tG(new THREE.CylinderGeometry(0.15, 0.12, 0.2, 14)), matWicker);
  basket.position.set(0, 0.06, 0.18);
  basket.castShadow = true;
  handlebarPivot.add(basket);
  // Cute vintage chrome headlamp
  const lamp = new THREE.Mesh(tG(new THREE.SphereGeometry(0.042, 10, 8)), matLamp);
  lamp.position.set(0, -0.04, 0.16);
  handlebarPivot.add(lamp);

  return {
    root,
    frontWheel,
    rearWheel,
    crank,
    handlebarPivot,
    update(speed: number, steer: number, dt: number) {
      const omega = speed / wheelR;
      frontWheel.rotation.x += omega * dt;
      rearWheel.rotation.x += omega * dt;
      crank.rotation.x += omega * 0.52 * dt;
      handlebarPivot.rotation.y = THREE.MathUtils.lerp(handlebarPivot.rotation.y, steer * 0.38, Math.min(1, dt * 10));
    },
    dispose() {
      scene.remove(root);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
