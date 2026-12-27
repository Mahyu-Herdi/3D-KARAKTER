import * as THREE from 'three';

export interface GadgetsInstance {
  group: THREE.Group;
  smartphone: THREE.Group;
  laptop: THREE.Group;
  toolbox: THREE.Group;
  update: (dt: number, elapsed: number, nightFactor?: number) => void;
  dispose: () => void;
}

export function buildGadgetsSet(): GadgetsInstance {
  const group = new THREE.Group();
  group.name = 'GadgetsPropSet';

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

  const matChassisDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x202630, roughness: 0.28, metalness: 0.72 }),
  );
  const matAluminum = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2cad3, roughness: 0.24, metalness: 0.82 }),
  );
  const matPhoneScreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e5c82,
      emissive: 0x45b8f2,
      emissiveIntensity: 0.85,
      roughness: 0.1,
      metalness: 0.15,
    }),
  );
  const matLaptopScreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x163854,
      emissive: 0x58c4dd,
      emissiveIntensity: 0.75,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  const matToolboxRed = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc93b32, roughness: 0.42, metalness: 0.38 }),
  );
  const matSteelTool = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.22, metalness: 0.88 }),
  );
  const matGripYellow = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6a82e, roughness: 0.65, metalness: 0.08 }),
  );

  // 1. Smartphone
  const smartphone = new THREE.Group();
  smartphone.name = 'Smartphone';
  smartphone.position.set(-0.55, 0.02, 0.22);
  const phoneBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.016, 0.21)),
    matChassisDark,
  );
  phoneBody.castShadow = true;
  smartphone.add(phoneBody);

  const phoneScreen = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.095, 0.004, 0.185)),
    matPhoneScreen,
  );
  phoneScreen.position.y = 0.009;
  smartphone.add(phoneScreen);
  group.add(smartphone);

  // 2. Modern Laptop
  const laptop = new THREE.Group();
  laptop.name = 'Laptop';
  laptop.position.set(0, 0.015, 0);

  const laptopBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.022, 0.29)),
    matAluminum,
  );
  laptopBase.castShadow = true;
  laptopBase.receiveShadow = true;
  laptop.add(laptopBase);

  const keyboardPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.006, 0.14)),
    matChassisDark,
  );
  keyboardPad.position.set(0, 0.012, -0.02);
  laptop.add(keyboardPad);

  const trackpad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.005, 0.075)),
    matChassisDark,
  );
  trackpad.position.set(0, 0.012, 0.095);
  laptop.add(trackpad);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.011, -0.142);
  lidPivot.rotation.x = -0.35;
  laptop.add(lidPivot);

  const lidShell = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.27, 0.016)),
    matAluminum,
  );
  lidShell.position.set(0, 0.135, 0);
  lidShell.castShadow = true;
  lidPivot.add(lidShell);

  const screenPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.39, 0.24, 0.004)),
    matLaptopScreen,
  );
  screenPanel.position.set(0, 0.138, 0.009);
  lidPivot.add(screenPanel);
  group.add(laptop);

  // 3. Mechanic Toolbox + Wrench & Screwdriver
  const toolbox = new THREE.Group();
  toolbox.name = 'MechanicToolbox';
  toolbox.position.set(0.62, 0, 0.06);

  const boxBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.48, 0.22, 0.25)),
    matToolboxRed,
  );
  boxBase.position.y = 0.11;
  boxBase.castShadow = true;
  boxBase.receiveShadow = true;
  toolbox.add(boxBase);

  const boxLid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.5, 0.055, 0.265)),
    matToolboxRed,
  );
  boxLid.position.y = 0.245;
  boxLid.castShadow = true;
  toolbox.add(boxLid);

  const latchGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.04, 0.02));
  [-0.14, 0.14].forEach((lx) => {
    const latch = new THREE.Mesh(latchGeo, matSteelTool);
    latch.position.set(lx, 0.21, 0.132);
    toolbox.add(latch);
  });

  const handleBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8)),
    matChassisDark,
  );
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.315, 0);
  toolbox.add(handleBar);

  const handlePostGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.05, 0.024));
  [-0.09, 0.09].forEach((hx) => {
    const post = new THREE.Mesh(handlePostGeo, matSteelTool);
    post.position.set(hx, 0.29, 0);
    toolbox.add(post);
  });

  // Wrench resting beside toolbox
  const wrench = new THREE.Group();
  wrench.position.set(-0.3, 0.018, 0.19);
  wrench.rotation.y = 0.48;
  const wrenchShaft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.014, 0.028)),
    matSteelTool,
  );
  wrench.add(wrenchShaft);
  const wrenchHead = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 6)),
    matSteelTool,
  );
  wrenchHead.position.x = 0.125;
  wrench.add(wrenchHead);
  toolbox.add(wrench);

  // Screwdriver resting beside toolbox
  const driver = new THREE.Group();
  driver.position.set(-0.18, 0.022, 0.26);
  driver.rotation.y = -0.3;
  const driverHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.02, 0.018, 0.11, 8)),
    matGripYellow,
  );
  driverHandle.rotation.z = Math.PI / 2;
  driver.add(driverHandle);
  const driverBlade = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.13, 6)),
    matSteelTool,
  );
  driverBlade.rotation.z = Math.PI / 2;
  driverBlade.position.x = 0.12;
  driver.add(driverBlade);
  toolbox.add(driver);

  group.add(toolbox);

  return {
    group,
    smartphone,
    laptop,
    toolbox,
    update(_dt: number, elapsed: number, nightFactor = 0.5) {
      const pulse = 0.92 + Math.sin(elapsed * 2.4) * 0.08;
      const glowScale = 0.55 + nightFactor * 0.85;
      matPhoneScreen.emissiveIntensity = glowScale * pulse;
      matLaptopScreen.emissiveIntensity = (glowScale * 0.9) * pulse;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
