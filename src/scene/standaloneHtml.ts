import { CAR_COLORS, type SoloCharacterId } from './types';

function buildBayuSnippet(): string {
  return `
      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#e8b896',5,64,maxAniso,1337), roughness: 0.72 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xd49a76, roughness: 0.76 });
      const matHair = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3c2920',8,64,maxAniso,1771), roughness: 0.86 });
      const matHairHi = new THREE.MeshStandardMaterial({ color: 0x4b3428, roughness: 0.82 });
      const matJacket = new THREE.MeshStandardMaterial({ map: createVoxelTex('#2c6e7a',8,64,maxAniso,2113), roughness: 0.82 });
      const matJacketDark = new THREE.MeshStandardMaterial({ color: 0x225660, roughness: 0.86 });
      const matShirt = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.88 });
      const matScarf = new THREE.MeshStandardMaterial({ map: createVoxelTex('#d96b43',7,64,maxAniso,3119), roughness: 0.78 });
      const matScarfDark = new THREE.MeshStandardMaterial({ color: 0xb85230, roughness: 0.84 });
      const matPants = new THREE.MeshStandardMaterial({ map: createVoxelTex('#343c47',6,64,maxAniso,4127), roughness: 0.86 });
      const matPantsDark = new THREE.MeshStandardMaterial({ color: 0x272d36, roughness: 0.9 });
      const matShoeSole = new THREE.MeshStandardMaterial({ color: 0xebe8e1, roughness: 0.62 });
      const matShoeUpper = new THREE.MeshStandardMaterial({ color: 0x2c6e7a, roughness: 0.72 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x2b5059, roughness: 0.16, metalness: 0.08 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x2c1d16, roughness: 0.85 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xe67e73, transparent: true, opacity: 0.22, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.12, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.88, 0.24, 0.50, matPants, 0, 0.04, 0, 0.03);
      addBox(hipsGroup, 0.91, 0.085, 0.53, matPantsDark, 0, 0.11, 0, 0.015);
      addBox(hipsGroup, 0.16, 0.11, 0.04, matBrass, 0, 0.11, 0.275, 0.012);
      addBox(hipsGroup, 0.08, 0.055, 0.05, matPantsDark, 0, 0.11, 0.278);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.16, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 0.96, 0.88, 0.56, matJacket, 0, 0.44, 0, 0.055);
      addBox(torsoGroup, 0.98, 0.09, 0.58, matJacketDark, 0, 0.045, 0, 0.025);
      addBox(torsoGroup, 0.25, 0.82, 0.05, matShirt, 0, 0.45, 0.265, 0.012);
      addBox(torsoGroup, 0.07, 0.82, 0.055, matJacketDark, 0.155, 0.45, 0.268, 0.01);
      addBox(torsoGroup, 0.07, 0.82, 0.055, matJacketDark, -0.155, 0.45, 0.268, 0.01);
      addBox(torsoGroup, 0.04, 0.08, 0.03, matBrass, 0.135, 0.65, 0.295, 0.006);
      addBox(torsoGroup, 0.19, 0.15, 0.035, matJacketDark, 0.30, 0.58, 0.28, 0.008);
      addBox(torsoGroup, 0.20, 0.04, 0.04, matBrass, 0.30, 0.64, 0.285, 0.005);
      addBox(torsoGroup, 0.20, 0.16, 0.035, matJacketDark, -0.30, 0.25, 0.28, 0.008);
      addBox(torsoGroup, 0.20, 0.16, 0.035, matJacketDark, 0.30, 0.25, 0.28, 0.008);
      addBox(torsoGroup, 0.66, 0.15, 0.54, matScarf, 0, 0.87, 0.01, 0.04);
      addBox(torsoGroup, 0.19, 0.30, 0.06, matScarf, -0.18, 0.72, 0.295, 0.018);
      addBox(torsoGroup, 0.19, 0.05, 0.065, matScarfDark, -0.18, 0.58, 0.298, 0.008);

      const pack = new THREE.Group(); pack.position.set(0, 0.45, -0.39); torsoGroup.add(pack);
      addBox(pack, 0.68, 0.60, 0.26, matScarfDark, 0, 0, 0, 0.045);
      addBox(pack, 0.70, 0.19, 0.28, matScarf, 0, 0.22, -0.01, 0.035);
      addBox(pack, 0.52, 0.24, 0.08, matScarf, 0, -0.12, -0.145, 0.025);
      addBox(pack, 0.075, 0.10, 0.04, matBrass, -0.18, 0.11, -0.145, 0.01);
      addBox(pack, 0.075, 0.10, 0.04, matBrass, 0.18, 0.11, -0.145, 0.01);
      addBox(torsoGroup, 0.10, 0.05, 0.60, matScarfDark, -0.31, 0.895, -0.02, 0.012);
      addBox(torsoGroup, 0.10, 0.05, 0.60, matScarfDark, 0.31, 0.895, -0.02, 0.012);
      addBox(torsoGroup, 0.10, 0.62, 0.04, matScarfDark, -0.31, 0.58, 0.275, 0.01);
      addBox(torsoGroup, 0.10, 0.62, 0.04, matScarfDark, 0.31, 0.58, 0.275, 0.01);

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.89, 0); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.34, 0.20, 0.34, matSkinDark, 0, 0.08, 0, 0.03);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.15, 0); neckGroup.add(headGroup);
      addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.08);
      addBox(headGroup, 0.11, 0.22, 0.14, matSkin, 0.50, 0.43, -0.02, 0.025);
      addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, 0.535, 0.43, -0.01, 0.01);
      addBox(headGroup, 0.11, 0.22, 0.14, matSkin, -0.50, 0.43, -0.02, 0.025);
      addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, -0.535, 0.43, -0.01, 0.01);

      addBox(headGroup, 1.04, 0.23, 0.98, matHair, 0, 0.92, -0.02, 0.045);
      addBox(headGroup, 0.84, 0.13, 0.82, matHairHi, -0.05, 1.02, -0.03, 0.035);
      addBox(headGroup, 0.28, 0.12, 0.26, matHairHi, 0.16, 1.07, 0.10, 0.025);
      addBox(headGroup, 0.52, 0.13, 0.16, matHair, -0.22, 0.845, 0.42, 0.025);
      addBox(headGroup, 0.36, 0.11, 0.16, matHairHi, 0.22, 0.865, 0.42, 0.022);
      addBox(headGroup, 0.16, 0.11, 0.14, matHair, -0.43, 0.76, 0.40, 0.02);
      addBox(headGroup, 1.02, 0.68, 0.20, matHair, 0, 0.57, -0.42, 0.035);
      addBox(headGroup, 0.88, 0.16, 0.18, matHairHi, 0, 0.21, -0.41, 0.025);
      addBox(headGroup, 0.12, 0.40, 0.56, matHair, 0.47, 0.64, -0.18, 0.025);
      addBox(headGroup, 0.12, 0.40, 0.56, matHair, -0.47, 0.64, -0.18, 0.025);
      addBox(headGroup, 0.09, 0.22, 0.18, matHair, 0.47, 0.57, 0.18, 0.02);
      addBox(headGroup, 0.09, 0.22, 0.18, matHair, -0.47, 0.57, 0.18, 0.02);

      const shoulderY = 0.77;
      const swayAmp = 0.035;
      const blushBoost = 0;
      const walkSpeed = 6.4;
      const waveSpeed = 7.2;
      const breathSpeed = 2.15;
      const breathSlowSpeed = 1.05;
      const headTiltIdle = 0.035;

      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side*0.655, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.34, 0.44, 0.36, matJacket, 0, -0.17, 0, 0.045);
        addBox(sg, 0.355, 0.06, 0.375, matJacketDark, 0, -0.32, 0, 0.01);
        const eg = new THREE.Group(); eg.position.set(0, -0.38, 0); sg.add(eg);
        addBox(eg, 0.305, 0.33, 0.325, matJacket, 0, -0.155, 0, 0.038);
        addBox(eg, 0.325, 0.075, 0.345, matShirt, 0, -0.31, 0, 0.015);
        addBox(eg, 0.255, 0.23, 0.255, matSkin, 0, -0.44, 0, 0.038);
        addBox(eg, 0.09, 0.13, 0.095, matSkinDark, -side*0.13, -0.41, 0.085, 0.02);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side*0.22, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.36, 0.50, 0.38, matPants, 0, -0.25, 0, 0.038);
        addBox(hj, 0.055, 0.20, 0.24, matPantsDark, side*0.185, -0.26, 0, 0.015);
        const kj = new THREE.Group(); kj.position.set(0, -0.50, 0); hj.add(kj);
        addBox(kj, 0.335, 0.42, 0.355, matPants, 0, -0.21, 0, 0.035);
        addBox(kj, 0.36, 0.08, 0.38, matPantsDark, 0, -0.38, 0, 0.018);
        const aj = new THREE.Group(); aj.position.set(0, -0.42, 0); kj.add(aj);
        addBox(aj, 0.34, 0.125, 0.47, matShoeUpper, 0, -0.055, 0.045, 0.028);
        addBox(aj, 0.35, 0.075, 0.12, matScarf, 0, -0.045, -0.14, 0.015);
        addBox(aj, 0.345, 0.08, 0.16, matShoeSole, 0, -0.078, 0.24, 0.02);
        addBox(aj, 0.18, 0.028, 0.18, matShoeSole, 0, 0.012, 0.11, 0.008);
        addBox(aj, 0.375, 0.07, 0.54, matShoeSole, 0, -0.145, 0.065, 0.018);
        return { hipJoint: hj, kneeJoint: kj, ankleJoint: aj };
      }
  `;
}

function buildRismaSnippet(): string {
  return `
      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#edc3a5',5,64,maxAniso,5113), roughness: 0.72 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xd9a785, roughness: 0.76 });
      const matHijab = new THREE.MeshStandardMaterial({ map: createVoxelTex('#d8cab8',6,64,maxAniso,5779), roughness: 0.9 });
      const matHijabInner = new THREE.MeshStandardMaterial({ color: 0xbda994, roughness: 0.92 });
      const matHijabFold = new THREE.MeshStandardMaterial({ color: 0xcab9a4, roughness: 0.91 });
      const matCard = new THREE.MeshStandardMaterial({ map: createVoxelTex('#4e705c',8,64,maxAniso,6199), roughness: 0.84 });
      const matCardDark = new THREE.MeshStandardMaterial({ color: 0x3b5646, roughness: 0.88 });
      const matKnit = new THREE.MeshStandardMaterial({ color: 0xf6f0e6, roughness: 0.9 });
      const matOchre = new THREE.MeshStandardMaterial({ map: createVoxelTex('#d69a3a',7,64,maxAniso,7127), roughness: 0.76 });
      const matOchreDark = new THREE.MeshStandardMaterial({ color: 0xb17b24, roughness: 0.82 });
      const matSkirt = new THREE.MeshStandardMaterial({ map: createVoxelTex('#5a4e47',6,64,maxAniso,8231), roughness: 0.88 });
      const matSkirtDark = new THREE.MeshStandardMaterial({ color: 0x453b35, roughness: 0.92 });
      const matShoeSole = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.6 });
      const matShoeUpper = new THREE.MeshStandardMaterial({ color: 0x4e705c, roughness: 0.74 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x5c3c2e, roughness: 0.16, metalness: 0.08 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x3a1c17, roughness: 0.85 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xeb847e, transparent: true, opacity: 0.32, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.06, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.90, 0.28, 0.52, matSkirt, 0, 0.02, 0, 0.032);
      addBox(hipsGroup, 1.00, 0.42, 0.62, matSkirt, 0, -0.06, 0, 0.04);
      addBox(hipsGroup, 1.02, 0.06, 0.64, matSkirtDark, 0, -0.25, 0, 0.015);
      addBox(hipsGroup, 0.92, 0.075, 0.54, matOchreDark, 0, 0.125, 0, 0.015);
      addBox(hipsGroup, 0.13, 0.09, 0.04, matBrass, 0, 0.125, 0.278, 0.01);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.16, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 0.90, 0.88, 0.52, matCard, 0, 0.40, 0, 0.055);
      addBox(torsoGroup, 0.94, 0.14, 0.56, matCardDark, 0, -0.04, 0, 0.03);
      addBox(torsoGroup, 0.26, 0.78, 0.048, matKnit, 0, 0.40, 0.246, 0.012);
      addBox(torsoGroup, 0.065, 0.76, 0.052, matCardDark, 0.155, 0.39, 0.248, 0.01);
      addBox(torsoGroup, 0.065, 0.76, 0.052, matCardDark, -0.155, 0.39, 0.248, 0.01);
      for (let i = 0; i < 3; i++) addBox(torsoGroup, 0.046, 0.046, 0.03, matBrass, -0.155, 0.12 + i * 0.18, 0.278, 0.008);
      addBox(torsoGroup, 0.17, 0.14, 0.035, matCardDark, -0.29, 0.20, 0.26, 0.008);
      addBox(torsoGroup, 0.17, 0.14, 0.035, matCardDark, 0.29, 0.20, 0.26, 0.008);
      addBox(torsoGroup, 0.30, 0.06, 0.04, matCardDark, 0, 0.10, -0.26, 0.01);

      addBox(torsoGroup, 0.98, 0.22, 0.62, matHijab, 0, 0.80, 0.02, 0.06);
      addBox(torsoGroup, 0.80, 0.34, 0.13, matHijab, 0, 0.64, 0.27, 0.05);
      addBox(torsoGroup, 0.64, 0.28, 0.11, matHijabFold, 0, 0.46, 0.275, 0.045);
      addBox(torsoGroup, 0.08, 0.08, 0.04, matBrass, -0.20, 0.65, 0.342, 0.018);
      addBox(torsoGroup, 0.92, 0.48, 0.18, matHijab, 0, 0.58, -0.27, 0.055);
      addBox(torsoGroup, 0.74, 0.24, 0.14, matHijabFold, 0, 0.32, -0.265, 0.04);

      const strap = addBox(torsoGroup, 0.07, 0.90, 0.54, matOchreDark, 0.05, 0.36, 0, 0.012); strap.rotation.z = -0.58;
      const bag = new THREE.Group(); bag.position.set(0.51, -0.02, 0.04); torsoGroup.add(bag);
      addBox(bag, 0.18, 0.28, 0.34, matOchre, 0, 0, 0, 0.032);
      addBox(bag, 0.20, 0.11, 0.36, matOchreDark, 0, 0.09, 0, 0.024);
      addBox(bag, 0.04, 0.07, 0.08, matBrass, 0.098, 0.04, 0, 0.008);

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.85, 0); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.38, 0.21, 0.38, matHijabInner, 0, 0.08, 0, 0.04);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.14, 0); neckGroup.add(headGroup);
      addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.085);

      addBox(headGroup, 1.06, 0.22, 1.00, matHijab, 0, 0.92, -0.02, 0.055);
      addBox(headGroup, 0.94, 0.075, 0.14, matHijabInner, 0, 0.815, 0.415, 0.02);
      addBox(headGroup, 1.04, 0.11, 0.18, matHijab, 0, 0.875, 0.435, 0.032);
      addBox(headGroup, 0.145, 0.96, 0.96, matHijab, 0.495, 0.46, -0.02, 0.045);
      addBox(headGroup, 0.145, 0.96, 0.96, matHijab, -0.495, 0.46, -0.02, 0.045);
      addBox(headGroup, 0.095, 0.82, 0.14, matHijabFold, 0.448, 0.42, 0.418, 0.025);
      addBox(headGroup, 0.095, 0.82, 0.14, matHijabFold, -0.448, 0.42, 0.418, 0.025);
      addBox(headGroup, 0.94, 0.16, 0.46, matHijab, 0, -0.02, 0.24, 0.04);
      addBox(headGroup, 1.08, 1.00, 0.26, matHijab, 0, 0.48, -0.44, 0.055);
      addBox(headGroup, 0.58, 0.40, 0.18, matHijabFold, 0, 0.56, -0.56, 0.06);

      const shoulderY = 0.74;
      const swayAmp = 0.042;
      const blushBoost = 0.1;
      const walkSpeed = 6.75;
      const waveSpeed = 7.6;
      const breathSpeed = 2.3;
      const breathSlowSpeed = 1.15;
      const headTiltIdle = 0.05;

      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side*0.61, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.30, 0.42, 0.32, matCard, 0, -0.16, 0, 0.042);
        const eg = new THREE.Group(); eg.position.set(0, -0.36, 0); sg.add(eg);
        addBox(eg, 0.28, 0.33, 0.30, matCard, 0, -0.155, 0, 0.036);
        addBox(eg, 0.295, 0.075, 0.315, matCardDark, 0, -0.30, 0, 0.015);
        addBox(eg, 0.23, 0.22, 0.23, matSkin, 0, -0.425, 0, 0.036);
        addBox(eg, 0.082, 0.12, 0.085, matSkinDark, -side*0.118, -0.395, 0.078, 0.018);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side*0.21, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.38, 0.48, 0.40, matSkirt, 0, -0.24, 0, 0.038);
        const kj = new THREE.Group(); kj.position.set(0, -0.46, 0); hj.add(kj);
        addBox(kj, 0.37, 0.40, 0.39, matSkirt, 0, -0.20, 0, 0.035);
        addBox(kj, 0.39, 0.07, 0.41, matSkirtDark, 0, -0.37, 0, 0.016);
        const aj = new THREE.Group(); aj.position.set(0, -0.40, 0); kj.add(aj);
        addBox(aj, 0.32, 0.12, 0.44, matShoeUpper, 0, -0.055, 0.04, 0.026);
        addBox(aj, 0.33, 0.065, 0.11, matOchre, 0, -0.045, -0.13, 0.014);
        addBox(aj, 0.325, 0.075, 0.15, matShoeSole, 0, -0.078, 0.225, 0.02);
        addBox(aj, 0.17, 0.025, 0.17, matShoeSole, 0, 0.012, 0.10, 0.008);
        addBox(aj, 0.355, 0.07, 0.51, matShoeSole, 0, -0.145, 0.06, 0.018);
        return { hipJoint: hj, kneeJoint: kj, ankleJoint: aj };
      }
  `;
}

function buildZezenSnippet(): string {
  return `
      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#f0c2a0',5,64,maxAniso,9103), roughness: 0.7 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xdba37e, roughness: 0.75 });
      const matHair = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3b261c',8,64,maxAniso,9311), roughness: 0.86 });
      const matHairHi = new THREE.MeshStandardMaterial({ color: 0x523627, roughness: 0.82 });
      const matCap = new THREE.MeshStandardMaterial({ map: createVoxelTex('#28405c',7,64,maxAniso,9521), roughness: 0.8 });
      const matCoral = new THREE.MeshStandardMaterial({ map: createVoxelTex('#de5e47',6,64,maxAniso,9719), roughness: 0.76 });
      const matTee = new THREE.MeshStandardMaterial({ map: createVoxelTex('#e3a93d',7,64,maxAniso,9901), roughness: 0.86 });
      const matCream = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.9 });
      const matDenim = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3b6290',8,64,maxAniso,10111), roughness: 0.84 });
      const matDenimDark = new THREE.MeshStandardMaterial({ color: 0x2c4b70, roughness: 0.88 });
      const matBag = new THREE.MeshStandardMaterial({ map: createVoxelTex('#7db3c4',7,64,maxAniso,10303), roughness: 0.8 });
      const matSock = new THREE.MeshStandardMaterial({ color: 0xf4f3ef, roughness: 0.88 });
      const matShoeSole = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.6 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.14, metalness: 0.08 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x2c1b13, roughness: 0.85 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xef857a, transparent: true, opacity: 0.30, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 0.72, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.74, 0.22, 0.44, matDenim, 0, 0.04, 0, 0.032);
      addBox(hipsGroup, 0.76, 0.055, 0.46, matDenimDark, 0, 0.125, 0, 0.015);
      addBox(hipsGroup, 0.20, 0.14, 0.03, matDenimDark, 0.16, 0.03, -0.225, 0.008);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.12, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 0.78, 0.60, 0.44, matTee, 0, 0.30, 0, 0.05);
      addBox(torsoGroup, 0.80, 0.095, 0.455, matCream, 0, 0.36, 0, 0.018);
      addBox(torsoGroup, 0.80, 0.065, 0.455, matCoral, 0, 0.48, 0, 0.014);
      addBox(torsoGroup, 0.50, 0.40, 0.055, matDenim, 0, 0.21, 0.215, 0.018);
      addBox(torsoGroup, 0.26, 0.17, 0.035, matDenimDark, 0, 0.19, 0.242, 0.01);
      addBox(torsoGroup, 0.06, 0.06, 0.03, matCoral, 0, 0.27, 0.246, 0.012);
      addBox(torsoGroup, 0.10, 0.24, 0.05, matDenim, -0.20, 0.49, 0.212, 0.01);
      addBox(torsoGroup, 0.10, 0.24, 0.05, matDenim, 0.20, 0.49, 0.212, 0.01);
      addBox(torsoGroup, 0.10, 0.048, 0.49, matDenimDark, -0.20, 0.602, 0, 0.01);
      addBox(torsoGroup, 0.10, 0.048, 0.49, matDenimDark, 0.20, 0.602, 0, 0.01);
      addBox(torsoGroup, 0.10, 0.54, 0.045, matDenim, -0.18, 0.31, -0.218, 0.01);
      addBox(torsoGroup, 0.10, 0.54, 0.045, matDenim, 0.18, 0.31, -0.218, 0.01);
      addBox(torsoGroup, 0.065, 0.065, 0.032, matBrass, -0.20, 0.375, 0.244, 0.012);
      addBox(torsoGroup, 0.065, 0.065, 0.032, matBrass, 0.20, 0.375, 0.244, 0.012);

      const bag = new THREE.Group(); bag.position.set(0, 0.29, -0.32); torsoGroup.add(bag);
      addBox(bag, 0.50, 0.44, 0.20, matBag, 0, 0, 0, 0.04);
      addBox(bag, 0.52, 0.14, 0.22, matTee, 0, 0.15, -0.008, 0.032);
      addBox(bag, 0.36, 0.16, 0.06, matCream, 0, -0.08, -0.115, 0.02);
      addBox(bag, 0.08, 0.06, 0.035, matCoral, 0, 0.075, -0.12, 0.01);
      addBox(bag, 0.08, 0.20, 0.13, matDenimDark, 0.265, -0.06, 0, 0.02);
      addBox(bag, 0.065, 0.08, 0.065, matCoral, 0.265, 0.06, 0, 0.015);

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.60, 0); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.26, 0.16, 0.26, matSkinDark, 0, 0.06, 0, 0.025);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.08, 0); headGroup.scale.setScalar(0.88); neckGroup.add(headGroup);
      addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.09);
      addBox(headGroup, 0.12, 0.22, 0.14, matSkin, 0.50, 0.43, -0.02, 0.03);
      addBox(headGroup, 0.045, 0.11, 0.065, matSkinDark, 0.535, 0.43, -0.01, 0.01);
      addBox(headGroup, 0.12, 0.22, 0.14, matSkin, -0.50, 0.43, -0.02, 0.03);
      addBox(headGroup, 0.045, 0.11, 0.065, matSkinDark, -0.535, 0.43, -0.01, 0.01);

      addBox(headGroup, 1.03, 0.20, 0.96, matHair, 0, 0.89, -0.02, 0.04);
      addBox(headGroup, 0.40, 0.11, 0.15, matHair, -0.18, 0.83, 0.425, 0.024);
      addBox(headGroup, 0.30, 0.10, 0.15, matHairHi, 0.20, 0.845, 0.425, 0.022);
      addBox(headGroup, 0.14, 0.10, 0.13, matHairHi, -0.43, 0.77, 0.40, 0.02);
      addBox(headGroup, 0.98, 0.50, 0.18, matHair, 0, 0.56, -0.42, 0.03);
      addBox(headGroup, 0.11, 0.34, 0.50, matHair, 0.47, 0.62, -0.16, 0.02);
      addBox(headGroup, 0.11, 0.34, 0.50, matHair, -0.47, 0.62, -0.16, 0.02);

      addBox(headGroup, 1.06, 0.24, 1.00, matCap, 0, 0.98, -0.02, 0.065);
      addBox(headGroup, 0.16, 0.075, 0.16, matCoral, 0, 1.11, -0.02, 0.022);
      addBox(headGroup, 0.98, 0.07, 0.12, matCoral, 0, 0.895, 0.455, 0.018);
      addBox(headGroup, 0.32, 0.05, 0.04, matCream, 0, 0.895, 0.515, 0.01);
      const brim = addBox(headGroup, 0.78, 0.06, 0.42, matCoral, 0, 0.86, -0.62, 0.02); brim.rotation.x = 0.09;

      const shoulderY = 0.50;
      const swayAmp = 0.048;
      const blushBoost = 0.08;
      const walkSpeed = 7.4;
      const waveSpeed = 8.4;
      const breathSpeed = 2.75;
      const breathSlowSpeed = 1.3;
      const headTiltIdle = 0.06;

      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side*0.52, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.26, 0.22, 0.28, matTee, 0, -0.09, 0, 0.038);
        addBox(sg, 0.275, 0.05, 0.295, matCoral, 0, -0.18, 0, 0.01);
        addBox(sg, 0.21, 0.10, 0.21, matSkin, 0, -0.22, 0, 0.025);
        const eg = new THREE.Group(); eg.position.set(0, -0.24, 0); sg.add(eg);
        addBox(eg, 0.20, 0.22, 0.20, matSkin, 0, -0.11, 0, 0.028);
        addBox(eg, 0.22, 0.18, 0.22, matSkin, 0, -0.27, 0, 0.034);
        addBox(eg, 0.075, 0.10, 0.08, matSkinDark, -side*0.112, -0.245, 0.07, 0.016);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side*0.19, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.30, 0.24, 0.32, matDenim, 0, -0.12, 0, 0.034);
        addBox(hj, 0.315, 0.05, 0.335, matDenimDark, 0, -0.22, 0, 0.012);
        addBox(hj, 0.245, 0.11, 0.255, matSkin, 0, -0.275, 0, 0.026);
        const kj = new THREE.Group(); kj.position.set(0, -0.30, 0); hj.add(kj);
        addBox(kj, 0.235, 0.14, 0.245, matSkin, 0, -0.07, 0, 0.026);
        addBox(kj, 0.255, 0.14, 0.265, matSock, 0, -0.19, 0, 0.022);
        addBox(kj, 0.265, 0.032, 0.275, matCoral, 0, -0.145, 0, 0.008);
        const aj = new THREE.Group(); aj.position.set(0, -0.26, 0); kj.add(aj);
        addBox(aj, 0.28, 0.105, 0.39, matCap, 0, -0.042, 0.04, 0.024);
        addBox(aj, 0.295, 0.036, 0.12, matCoral, 0, -0.015, 0.06, 0.01);
        addBox(aj, 0.285, 0.065, 0.13, matShoeSole, 0, -0.06, 0.205, 0.018);
        addBox(aj, 0.31, 0.056, 0.44, matShoeSole, 0, -0.112, 0.055, 0.016);
        return { hipJoint: hj, kneeJoint: kj, ankleJoint: aj };
      }
  `;
}

function buildDekDunSnippet(): string {
  return `
      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#e8b896',5,64,maxAniso,11113), roughness: 0.72 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xd19874, roughness: 0.76 });
      const matHair = new THREE.MeshStandardMaterial({ map: createVoxelTex('#1e2329',7,64,maxAniso,11317), roughness: 0.82 });
      const matHairFade = new THREE.MeshStandardMaterial({ color: 0x343c47, roughness: 0.88 });
      const matHairTip = new THREE.MeshStandardMaterial({ color: 0x2f4e3c, roughness: 0.76 });
      const matShirt = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3a9c54',7,64,maxAniso,11519), roughness: 0.84 });
      const matShirtDark = new THREE.MeshStandardMaterial({ color: 0x256b38, roughness: 0.86 });
      const matShirtStripe = new THREE.MeshStandardMaterial({ color: 0xdbf0cb, roughness: 0.88 });
      const matShorts = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3b4654',7,64,maxAniso,11717), roughness: 0.86 });
      const matShortsDark = new THREE.MeshStandardMaterial({ color: 0x2a333e, roughness: 0.9 });
      const matSandalGreen = new THREE.MeshStandardMaterial({ map: createVoxelTex('#2c8f49',6,64,maxAniso,11903), roughness: 0.56 });
      const matSandalSole = new THREE.MeshStandardMaterial({ color: 0x1d6130, roughness: 0.68 });
      const matSandalStrap = new THREE.MeshStandardMaterial({ color: 0x62d47e, roughness: 0.48 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x2b2019, roughness: 0.14, metalness: 0.1 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.84 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xf0857c, transparent: true, opacity: 0.38, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 0.88, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.64, 0.22, 0.38, matShorts, 0, 0.04, 0, 0.03);
      addBox(hipsGroup, 0.66, 0.055, 0.40, matShortsDark, 0, 0.125, 0, 0.014);
      addBox(hipsGroup, 0.18, 0.13, 0.028, matShortsDark, -0.15, 0.03, -0.196, 0.008);
      addBox(hipsGroup, 0.18, 0.13, 0.028, matShortsDark, 0.15, 0.03, -0.196, 0.008);
      addBox(hipsGroup, 0.045, 0.08, 0.032, matShirtDark, -0.18, 0.125, 0.198, 0.008);
      addBox(hipsGroup, 0.045, 0.08, 0.032, matShirtDark, 0.18, 0.125, 0.198, 0.008);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.12, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 0.68, 0.68, 0.38, matShirt, 0, 0.34, 0, 0.045);
      addBox(torsoGroup, 0.70, 0.055, 0.395, matShirtDark, 0, 0.045, 0, 0.012);
      addBox(torsoGroup, 0.36, 0.055, 0.30, matShirtDark, 0, 0.675, 0.01, 0.014);
      addBox(torsoGroup, 0.70, 0.095, 0.398, matShirtStripe, 0, 0.42, 0, 0.016);
      addBox(torsoGroup, 0.70, 0.038, 0.398, matShirtDark, 0, 0.36, 0, 0.008);
      addBox(torsoGroup, 0.15, 0.14, 0.03, matShirtDark, 0.19, 0.47, 0.196, 0.008);
      addBox(torsoGroup, 0.15, 0.032, 0.034, matShirtStripe, 0.19, 0.535, 0.198, 0.006);

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.68, 0); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.22, 0.16, 0.22, matSkinDark, 0, 0.06, 0, 0.024);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.08, 0); headGroup.scale.setScalar(0.84); neckGroup.add(headGroup);
      addBox(headGroup, 0.94, 0.94, 0.88, matSkin, 0, 0.47, 0, 0.09);
      addBox(headGroup, 0.11, 0.22, 0.14, matSkin, 0.49, 0.44, -0.02, 0.03);
      addBox(headGroup, 0.04, 0.11, 0.06, matSkinDark, 0.525, 0.44, -0.01, 0.01);
      addBox(headGroup, 0.11, 0.22, 0.14, matSkin, -0.49, 0.44, -0.02, 0.03);
      addBox(headGroup, 0.04, 0.11, 0.06, matSkinDark, -0.525, 0.44, -0.01, 0.01);

      addBox(headGroup, 0.98, 0.14, 0.92, matHairFade, 0, 0.885, -0.02, 0.035);
      addBox(headGroup, 0.075, 0.30, 0.58, matHairFade, 0.465, 0.69, -0.10, 0.018);
      addBox(headGroup, 0.075, 0.30, 0.58, matHairFade, -0.465, 0.69, -0.10, 0.018);
      addBox(headGroup, 0.035, 0.028, 0.40, matSkinDark, 0.492, 0.71, -0.06, 0.005);
      addBox(headGroup, 0.035, 0.028, 0.40, matSkinDark, -0.492, 0.71, -0.06, 0.005);
      addBox(headGroup, 0.92, 0.42, 0.14, matHairFade, 0, 0.64, -0.415, 0.03);
      addBox(headGroup, 0.56, 0.22, 0.12, matHair, 0, 0.78, -0.445, 0.024);

      addBox(headGroup, 0.34, 0.14, 0.94, matHair, 0, 0.98, -0.01, 0.038);
      const punkSpikes = [
        { z: 0.36, y: 1.11, h: 0.24, w: 0.24, d: 0.17, tilt: 0.36, tip: true },
        { z: 0.18, y: 1.15, h: 0.29, w: 0.26, d: 0.18, tilt: 0.24, tip: true },
        { z: -0.01, y: 1.14, h: 0.27, w: 0.25, d: 0.18, tilt: 0.12 },
        { z: -0.20, y: 1.10, h: 0.22, w: 0.23, d: 0.17, tilt: -0.02 },
        { z: -0.37, y: 1.04, h: 0.16, w: 0.20, d: 0.15, tilt: -0.18 },
      ];
      punkSpikes.forEach(sp => {
        const sg = new THREE.Group(); sg.position.set(0, sp.y - 0.06, sp.z); sg.rotation.x = sp.tilt; headGroup.add(sg);
        addBox(sg, sp.w, sp.h, sp.d, matHair, 0, 0.06, 0, 0.032);
        if (sp.tip) addBox(sg, sp.w * 0.72, 0.08, sp.d * 0.72, matHairTip, 0, 0.06 + sp.h * 0.42, 0.008, 0.018);
      });
      addBox(headGroup, 0.28, 0.065, 0.12, matHair, 0, 0.90, 0.425, 0.018);

      const shoulderY = 0.57;
      const swayAmp = 0.045;
      const blushBoost = 0.06;
      const walkSpeed = 7.05;
      const waveSpeed = 8.1;
      const breathSpeed = 2.55;
      const breathSlowSpeed = 1.24;
      const headTiltIdle = 0.055;

      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side*0.46, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.23, 0.23, 0.25, matShirt, 0, -0.09, 0, 0.034);
        addBox(sg, 0.245, 0.048, 0.265, matShirtDark, 0, -0.19, 0, 0.01);
        addBox(sg, 0.175, 0.14, 0.175, matSkin, 0, -0.25, 0, 0.022);
        const eg = new THREE.Group(); eg.position.set(0, -0.30, 0); sg.add(eg);
        addBox(eg, 0.165, 0.26, 0.165, matSkin, 0, -0.13, 0, 0.025);
        addBox(eg, 0.19, 0.18, 0.19, matSkin, 0, -0.31, 0, 0.032);
        addBox(eg, 0.065, 0.09, 0.072, matSkinDark, -side*0.096, -0.285, 0.06, 0.014);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side*0.175, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.26, 0.27, 0.28, matShorts, 0, -0.135, 0, 0.032);
        addBox(hj, 0.275, 0.052, 0.295, matShortsDark, 0, -0.245, 0, 0.012);
        addBox(hj, 0.038, 0.13, 0.16, matShortsDark, side*0.135, -0.145, 0, 0.008);
        addBox(hj, 0.195, 0.13, 0.205, matSkin, 0, -0.32, 0, 0.024);
        const kj = new THREE.Group(); kj.position.set(0, -0.36, 0); hj.add(kj);
        addBox(kj, 0.185, 0.36, 0.195, matSkin, 0, -0.18, 0, 0.024);
        const aj = new THREE.Group(); aj.position.set(0, -0.36, 0); kj.add(aj);
        addBox(aj, 0.21, 0.09, 0.34, matSkin, 0, -0.045, 0.05, 0.022);
        addBox(aj, 0.195, 0.052, 0.075, matSkinDark, 0, -0.062, 0.23, 0.016);
        addBox(aj, 0.045, 0.042, 0.055, matSkin, -0.06, -0.065, 0.248, 0.01);
        addBox(aj, 0.045, 0.042, 0.055, matSkin, 0.0, -0.065, 0.252, 0.01);
        addBox(aj, 0.045, 0.042, 0.055, matSkin, 0.06, -0.065, 0.246, 0.01);
        addBox(aj, 0.26, 0.052, 0.44, matSandalSole, 0, -0.114, -0.065, 0.014);
        addBox(aj, 0.252, 0.022, 0.425, matSandalGreen, 0, -0.090, -0.065, 0.008);
        addBox(aj, 0.22, 0.048, 0.08, matSandalGreen, 0, -0.105, -0.265, 0.014);
        const strapL = addBox(aj, 0.044, 0.032, 0.21, matSandalStrap, -0.052, -0.038, -0.135, 0.01); strapL.rotation.y = 0.46; strapL.rotation.x = -0.28;
        const strapR = addBox(aj, 0.044, 0.032, 0.21, matSandalStrap, 0.052, -0.038, -0.135, 0.01); strapR.rotation.y = -0.46; strapR.rotation.x = -0.28;
        addBox(aj, 0.036, 0.072, 0.036, matSandalStrap, 0, -0.058, -0.222, 0.01);
        addBox(aj, 0.24, 0.014, 0.055, matSandalStrap, 0, -0.082, 0.118, 0.004);
        return { hipJoint: hj, kneeJoint: kj, ankleJoint: aj };
      }
  `;
}

function buildOmYekSnippet(): string {
  return `
      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#e5b493',4,128,maxAniso,15101), roughness: 0.54 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xce9672, roughness: 0.6 });
      const matHair = new THREE.MeshStandardMaterial({ map: createVoxelTex('#1e191c',7,128,maxAniso,15313), roughness: 0.58 });
      const matHairHi = new THREE.MeshStandardMaterial({ map: createVoxelTex('#322a30',6,128,maxAniso,15427), roughness: 0.54 });
      const matOvershirt = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3b3634',8,128,maxAniso,15601), roughness: 0.86 });
      const matOvershirtDark = new THREE.MeshStandardMaterial({ color: 0x282423, roughness: 0.9 });
      const matTee = new THREE.MeshStandardMaterial({ map: createVoxelTex('#f3ede2',5,128,maxAniso,15791), roughness: 0.84 });
      const matCargo = new THREE.MeshStandardMaterial({ map: createVoxelTex('#b9aa93',7,128,maxAniso,15919), roughness: 0.78 });
      const matCargoDark = new THREE.MeshStandardMaterial({ color: 0x93846e, roughness: 0.84 });
      const matTote = new THREE.MeshStandardMaterial({ map: createVoxelTex('#e8e0d0',6,128,maxAniso,16111), roughness: 0.88 });
      const matToteTrim = new THREE.MeshStandardMaterial({ color: 0x5c4f41, roughness: 0.82 });
      const matSilver = new THREE.MeshStandardMaterial({ color: 0xc8d0d9, roughness: 0.26, metalness: 0.85 });
      const matSunglass = new THREE.MeshStandardMaterial({ color: 0x171416, roughness: 0.14, metalness: 0.35 });
      const matShoeUpper = new THREE.MeshStandardMaterial({ map: createVoxelTex('#f1eee8',4,128,maxAniso,16301), roughness: 0.44 });
      const matShoeAccent = new THREE.MeshStandardMaterial({ color: 0x3b3634, roughness: 0.52 });
      const matShoeSole = new THREE.MeshStandardMaterial({ color: 0xe3dfd6, roughness: 0.42 });
      const matShoeGum = new THREE.MeshStandardMaterial({ color: 0x8f6747, roughness: 0.66 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x2c221d, roughness: 0.14, metalness: 0.1 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x1a1517, roughness: 0.72 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xe28378, transparent: true, opacity: 0.18, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.24, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 1.06, 0.26, 0.58, matCargo, 0, 0.04, 0, 0.034);
      addBox(hipsGroup, 1.09, 0.088, 0.61, matOvershirtDark, 0, 0.125, 0, 0.015);
      addBox(hipsGroup, 0.17, 0.105, 0.042, matSilver, 0, 0.125, 0.312, 0.012);
      addBox(hipsGroup, 0.085, 0.055, 0.052, matOvershirtDark, 0, 0.125, 0.315);
      addBox(hipsGroup, 0.28, 0.19, 0.036, matCargoDark, -0.25, 0.03, -0.295, 0.008);
      addBox(hipsGroup, 0.28, 0.19, 0.036, matCargoDark, 0.25, 0.03, -0.295, 0.008);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.18, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 1.14, 0.12, 0.62, matTee, 0, -0.025, 0, 0.028);
      addBox(torsoGroup, 1.18, 0.94, 0.64, matOvershirt, 0, 0.47, 0, 0.062);
      addBox(torsoGroup, 1.20, 0.085, 0.66, matOvershirtDark, 0, 0.05, 0, 0.024);
      addBox(torsoGroup, 0.36, 0.90, 0.058, matTee, 0, 0.48, 0.302, 0.014);
      addBox(torsoGroup, 0.42, 0.06, 0.066, matTee, 0, 0.90, 0.304, 0.012);
      addBox(torsoGroup, 0.085, 0.90, 0.062, matOvershirtDark, 0.215, 0.48, 0.306, 0.01);
      addBox(torsoGroup, 0.085, 0.90, 0.062, matOvershirtDark, -0.215, 0.48, 0.306, 0.01);
      for (let i = 0; i < 3; i++) addBox(torsoGroup, 0.042, 0.042, 0.032, matSilver, -0.215, 0.22 + i * 0.23, 0.338, 0.008);
      addBox(torsoGroup, 0.22, 0.042, 0.56, matOvershirtDark, -0.45, 0.935, 0, 0.01);
      addBox(torsoGroup, 0.22, 0.042, 0.56, matOvershirtDark, 0.45, 0.935, 0, 0.01);
      addBox(torsoGroup, 1.06, 0.048, 0.038, matOvershirtDark, 0, 0.78, -0.322, 0.008);
      addBox(torsoGroup, 0.23, 0.20, 0.04, matOvershirtDark, 0.39, 0.62, 0.318, 0.01);
      addBox(torsoGroup, 0.24, 0.055, 0.046, matOvershirt, 0.39, 0.70, 0.322, 0.008);
      addBox(torsoGroup, 0.035, 0.035, 0.025, matSilver, 0.39, 0.685, 0.346, 0.006);
      addBox(torsoGroup, 0.14, 0.06, 0.03, matTee, -0.39, 0.68, 0.324, 0.006);
      addBox(torsoGroup, 0.22, 0.17, 0.036, matOvershirtDark, -0.39, 0.25, 0.318, 0.008);
      addBox(torsoGroup, 0.22, 0.17, 0.036, matOvershirtDark, 0.39, 0.25, 0.318, 0.008);
      const chainL = addBox(torsoGroup, 0.022, 0.24, 0.022, matSilver, -0.075, 0.76, 0.336, 0.005); chainL.rotation.z = 0.42;
      const chainR = addBox(torsoGroup, 0.022, 0.24, 0.022, matSilver, 0.075, 0.76, 0.336, 0.005); chainR.rotation.z = -0.42;
      addBox(torsoGroup, 0.06, 0.075, 0.024, matSilver, 0, 0.635, 0.34, 0.006);
      addBox(torsoGroup, 0.095, 0.075, 0.034, matSunglass, -0.062, 0.855, 0.348, 0.01);
      addBox(torsoGroup, 0.095, 0.075, 0.034, matSunglass, 0.062, 0.855, 0.348, 0.01);
      addBox(torsoGroup, 0.045, 0.02, 0.032, matSilver, 0, 0.87, 0.352, 0.005);
      addBox(torsoGroup, 0.68, 0.11, 0.56, matOvershirtDark, 0, 0.935, -0.01, 0.03);
      const toteStrap = addBox(torsoGroup, 0.095, 1.02, 0.66, matToteTrim, 0.05, 0.44, 0, 0.012); toteStrap.rotation.z = -0.56;
      const toteGroup = new THREE.Group(); toteGroup.position.set(0.66, 0.06, -0.08); torsoGroup.add(toteGroup);
      addBox(toteGroup, 0.18, 0.44, 0.44, matTote, 0, 0, 0, 0.028);
      addBox(toteGroup, 0.19, 0.12, 0.45, matToteTrim, 0, -0.17, 0, 0.02);
      addBox(toteGroup, 0.02, 0.12, 0.22, matOvershirt, 0.095, 0.02, 0, 0.005);

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.96, 0); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.38, 0.21, 0.38, matSkinDark, 0, 0.09, 0, 0.034);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.16, 0); neckGroup.add(headGroup);
      addBox(headGroup, 0.98, 0.96, 0.92, matSkin, 0, 0.48, 0, 0.082);
      addBox(headGroup, 0.11, 0.23, 0.14, matSkin, 0.51, 0.44, -0.02, 0.026);
      addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, 0.545, 0.44, -0.01, 0.01);
      addBox(headGroup, 0.11, 0.23, 0.14, matSkin, -0.51, 0.44, -0.02, 0.026);
      addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, -0.545, 0.44, -0.01, 0.01);

      addBox(headGroup, 1.09, 0.27, 1.03, matHair, 0, 0.95, -0.02, 0.065);
      addBox(headGroup, 0.96, 0.18, 0.92, matHairHi, -0.06, 1.07, -0.01, 0.055);
      addBox(headGroup, 0.52, 0.14, 0.58, matHair, -0.22, 1.13, 0.12, 0.042);
      addBox(headGroup, 0.36, 0.13, 0.50, matHairHi, 0.26, 1.11, 0.10, 0.04);
      const bangLeft = addBox(headGroup, 0.46, 0.18, 0.21, matHair, -0.26, 0.87, 0.435, 0.04); bangLeft.rotation.z = 0.16;
      const commaCurl = addBox(headGroup, 0.20, 0.18, 0.19, matHairHi, -0.10, 0.815, 0.462, 0.036); commaCurl.rotation.z = -0.34;
      const bangRight = addBox(headGroup, 0.38, 0.16, 0.20, matHairHi, 0.28, 0.885, 0.432, 0.036); bangRight.rotation.z = -0.18;
      const sideFringeL = addBox(headGroup, 0.16, 0.26, 0.18, matHair, -0.455, 0.76, 0.39, 0.03); sideFringeL.rotation.z = -0.08;
      const sideFringeR = addBox(headGroup, 0.16, 0.23, 0.18, matHair, 0.455, 0.78, 0.39, 0.03); sideFringeR.rotation.z = 0.08;
      addBox(headGroup, 0.15, 0.50, 0.62, matHair, 0.495, 0.68, -0.14, 0.035);
      addBox(headGroup, 0.15, 0.50, 0.62, matHair, -0.495, 0.68, -0.14, 0.035);
      addBox(headGroup, 0.10, 0.24, 0.20, matHairHi, 0.49, 0.58, 0.19, 0.024);
      addBox(headGroup, 0.10, 0.24, 0.20, matHairHi, -0.49, 0.58, 0.19, 0.024);
      addBox(headGroup, 1.07, 0.76, 0.24, matHair, 0, 0.59, -0.43, 0.048);
      addBox(headGroup, 0.94, 0.20, 0.21, matHairHi, 0, 0.20, -0.42, 0.035);

      const shoulderY = 0.82;
      const swayAmp = 0.028;
      const blushBoost = 0;
      const walkSpeed = 5.9;
      const waveSpeed = 6.6;
      const breathSpeed = 1.85;
      const breathSlowSpeed = 0.92;
      const headTiltIdle = 0.028;

      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side*0.77, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.40, 0.46, 0.42, matOvershirt, 0, -0.18, 0, 0.052);
        addBox(sg, 0.42, 0.052, 0.44, matOvershirtDark, 0, -0.02, 0, 0.012);
        addBox(sg, 0.415, 0.068, 0.435, matOvershirtDark, 0, -0.34, 0, 0.014);
        const eg = new THREE.Group(); eg.position.set(0, -0.39, 0); sg.add(eg);
        addBox(eg, 0.36, 0.34, 0.38, matOvershirt, 0, -0.16, 0, 0.044);
        addBox(eg, 0.385, 0.088, 0.405, matOvershirtDark, 0, -0.315, 0, 0.018);
        addBox(eg, 0.245, 0.065, 0.245, matSkinDark, 0, -0.37, 0, 0.012);
        if (side === 1) {
          addBox(eg, 0.272, 0.048, 0.272, matSilver, 0, -0.375, 0, 0.01);
          addBox(eg, 0.085, 0.068, 0.05, matOvershirtDark, 0.09, -0.375, 0.125, 0.008);
        }
        addBox(eg, 0.285, 0.24, 0.28, matSkin, 0, -0.475, 0, 0.042);
        addBox(eg, 0.10, 0.14, 0.105, matSkinDark, -side*0.148, -0.445, 0.092, 0.022);
        addBox(eg, 0.21, 0.03, 0.038, matSkinDark, 0, -0.535, 0.138, 0.008);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side*0.27, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.44, 0.56, 0.46, matCargo, 0, -0.28, 0, 0.045);
        addBox(hj, 0.072, 0.25, 0.28, matCargoDark, side*0.228, -0.28, 0, 0.018);
        addBox(hj, 0.08, 0.06, 0.295, matCargo, side*0.232, -0.17, 0, 0.012);
        addBox(hj, 0.455, 0.058, 0.475, matCargoDark, 0, -0.52, 0, 0.014);
        const kj = new THREE.Group(); kj.position.set(0, -0.56, 0); hj.add(kj);
        addBox(kj, 0.42, 0.48, 0.44, matCargo, 0, -0.24, 0, 0.042);
        addBox(kj, 0.445, 0.09, 0.465, matCargoDark, 0, -0.432, 0, 0.02);
        const aj = new THREE.Group(); aj.position.set(0, -0.48, 0); kj.add(aj);
        addBox(aj, 0.39, 0.135, 0.54, matShoeUpper, 0, -0.052, 0.05, 0.032);
        addBox(aj, 0.405, 0.082, 0.14, matShoeAccent, 0, -0.042, -0.165, 0.018);
        addBox(aj, 0.395, 0.085, 0.17, matShoeSole, 0, -0.075, 0.275, 0.022);
        addBox(aj, 0.20, 0.032, 0.20, matShoeAccent, 0, 0.018, 0.125, 0.008);
        addBox(aj, 0.22, 0.024, 0.044, matTee, 0, 0.034, 0.16, 0.006);
        addBox(aj, 0.22, 0.024, 0.044, matTee, 0, 0.034, 0.09, 0.006);
        addBox(aj, 0.43, 0.07, 0.62, matShoeSole, 0, -0.145, 0.068, 0.02);
        addBox(aj, 0.432, 0.02, 0.60, matShoeGum, 0, -0.17, 0.068, 0.006);
        return { hipJoint: hj, kneeJoint: kj, ankleJoint: aj };
      }
  `;
}

export function buildCharacterHtml(target: SoloCharacterId): string {
  const displayName =
    target === 'bayu'
      ? 'Bayu'
      : target === 'risma'
        ? 'Risma'
        : target === 'zezen'
          ? 'Zezen'
          : target === 'dekdun'
            ? 'Dek Dun'
            : 'Om Yek';
  const charCode =
    target === 'bayu'
      ? buildBayuSnippet()
      : target === 'risma'
        ? buildRismaSnippet()
        : target === 'zezen'
          ? buildZezenSnippet()
          : target === 'dekdun'
            ? buildDekDunSnippet()
            : buildOmYekSnippet();
  const isKid = target === 'zezen';
  const isDekDun = target === 'dekdun';
  const isOmYek = target === 'omyek';
  const camPosLit = isKid ? '2.55, 1.75, 5.05' : isDekDun ? '2.75, 1.98, 5.5' : isOmYek ? '3.65, 2.72, 7.35' : '3.15, 2.38, 6.35';
  const camTargetLit = isKid ? '0, 1.15, 0' : isDekDun ? '0, 1.32, 0' : isOmYek ? '0, 1.72, 0' : '0, 1.48, 0';
  const walkBobAmp = isKid ? '0.072' : isDekDun ? '0.084' : isOmYek ? '0.105' : '0.095';
  const baseShadowScale = isKid ? '0.78' : isDekDun ? '0.86' : isOmYek ? '1.22' : '1.0';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${displayName} — Karakter Voxel 3D</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #eaeff2;
      --surface: #ffffff;
      --surface-muted: #f1f4f6;
      --border: rgba(15, 23, 42, 0.12);
      --text: #0f172a;
      --text-muted: #52616e;
      --accent: #2c6e7a;
      --accent-text: #ffffff;
      --shadow: 0 10px 30px rgba(15, 23, 42, 0.1);
    }
    html.dark {
      --bg: #14181f;
      --surface: #1c222c;
      --surface-muted: #262e3a;
      --border: rgba(255, 255, 255, 0.12);
      --text: #f1f5f9;
      --text-muted: #9aa7b6;
      --accent: #4c9aa8;
      --accent-text: #0e1419;
      --shadow: 0 12px 34px rgba(0, 0, 0, 0.42);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
      background: var(--bg); color: var(--text);
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
    }
    #app { position: fixed; inset: 0; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }

    /* Top navigation bar */
    .topbar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 30;
      background: var(--surface); border-bottom: 1px solid var(--border);
      padding-top: env(safe-area-inset-top);
    }
    .topbar-inner {
      height: 48px; max-width: 1440px; margin: 0 auto; padding: 0 12px;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .topbar h1 {
      margin: 0; font-size: 14px; font-weight: 700; letter-spacing: -0.02em;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .top-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .icon-btn {
      width: 36px; height: 36px; border-radius: 10px;
      border: 1px solid var(--border); background: var(--surface-muted); color: var(--text);
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0;
    }
    .hint {
      display: none; position: fixed; left: 20px; top: calc(56px + 12px + env(safe-area-inset-top));
      z-index: 10; pointer-events: none; margin: 0; font-size: 11px; color: var(--text-muted);
    }

    /* Shared control primitives */
    .seg {
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px;
      padding: 3px; background: var(--surface-muted); border-radius: 10px;
    }
    .seg.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .btn {
      appearance: none; border: 0; background: transparent; color: var(--text-muted);
      font-family: inherit; font-size: 12px; font-weight: 500; height: 34px;
      padding: 0 8px; border-radius: 8px; cursor: pointer; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis;
    }
    .btn:hover { color: var(--text); }
    .btn.active { background: var(--accent); color: var(--accent-text); font-weight: 600; }
    .talk-btn {
      appearance: none; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text);
      font-family: inherit; font-size: 12px; font-weight: 600; height: 38px; padding: 0 12px;
      border-radius: 10px; cursor: pointer; white-space: nowrap; flex-shrink: 0;
    }
    .talk-btn.active { background: #d96b43; border-color: #d96b43; color: #ffffff; }
    .toggle-btn {
      appearance: none; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text);
      font-family: inherit; font-size: 12px; font-weight: 600; height: 38px; padding: 0 12px;
      border-radius: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
      white-space: nowrap; flex-shrink: 0;
    }
    .divider { display: none; width: 1px; height: 24px; background: var(--border); flex-shrink: 0; }
    .group-label { font-size: 11px; font-weight: 600; color: var(--text-muted); margin-bottom: 6px; }
    .sheet-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .sheet-title { font-size: 12px; font-weight: 600; color: var(--text); }

    /* Mobile (< 720px): slim bottom bar + expandable sheet */
    .mobile-bar {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 25;
      background: var(--surface); border-top: 1px solid var(--border);
      padding-bottom: env(safe-area-inset-bottom);
    }
    .mobile-bar-inner {
      height: 54px; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .panel {
      display: none; position: fixed; left: 12px; right: 12px;
      bottom: calc(62px + env(safe-area-inset-bottom)); z-index: 24;
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 16px; padding: 12px; box-shadow: var(--shadow);
    }
    .panel.mobile-open { display: block; }
    .panel-body { display: flex; flex-direction: column; gap: 12px; }
    .desktop-actions { display: none; }
    .expand-pill { display: none; }

    /* Desktop (>= 720px): single-row centered floating dock */
    @media (min-width: 720px) {
      .topbar-inner { height: 56px; padding: 0 20px; }
      .topbar h1 { font-size: 16px; }
      .hint { display: block; }
      .mobile-bar { display: none; }
      .sheet-head, .group-label { display: none; }
      .panel {
        display: block; left: 50%; right: auto; bottom: 16px;
        transform: translateX(-50%); width: auto; max-width: calc(100vw - 32px);
        padding: 8px 12px; border-radius: 16px;
      }
      .panel.collapsed { display: none; }
      .panel-body {
        flex-direction: row; align-items: center; gap: 10px;
      }
      .seg { display: flex; align-items: center; }
      .btn { height: 32px; padding: 0 10px; }
      .divider { display: block; }
      .desktop-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
      .expand-pill {
        position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 24;
        appearance: none; border: 1px solid var(--border); background: var(--surface); color: var(--text);
        font-family: inherit; font-size: 12px; font-weight: 500; height: 36px; padding: 0 14px;
        border-radius: 999px; cursor: pointer; box-shadow: var(--shadow);
        align-items: center; gap: 6px;
      }
      .expand-pill.show { display: inline-flex; }
    }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.170.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <div id="app"></div>

  <header class="topbar">
    <div class="topbar-inner">
      <h1>${displayName}</h1>
      <div class="top-actions">
        <button class="icon-btn" id="themeBtn" title="Ganti Tema" aria-label="Ganti Tema">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
        </button>
        <button class="icon-btn" id="resetBtn" title="Reset Kamera" aria-label="Reset Kamera">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
      </div>
    </div>
  </header>

  <p class="hint">Geser untuk putar &middot; gulir untuk zoom &middot; tekan H untuk kontrol</p>

  <button class="expand-pill" id="expandPill" type="button" aria-label="Tampilkan Kontrol">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
    <span>Tampilkan Kontrol</span>
  </button>

  <aside class="panel" id="panel" aria-label="Kontrol ${displayName}">
    <div class="sheet-head">
      <span class="sheet-title">Ekspresi &amp; Pose</span>
      <button class="icon-btn" id="sheetCloseBtn" style="width:28px;height:28px;border:0;background:transparent;" aria-label="Tutup panel">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    </div>
    <div class="panel-body">
      <div>
        <div class="group-label">Ekspresi</div>
        <div class="seg" id="exprGroup">
          <button class="btn active" data-expr="normal">Normal</button>
          <button class="btn" data-expr="happy">Senang</button>
          <button class="btn" data-expr="angry">Marah</button>
          <button class="btn" data-expr="surprised">Kaget</button>
        </div>
      </div>
      <div class="divider" aria-hidden="true"></div>
      <div>
        <div class="group-label">Pose</div>
        <div class="seg three" id="poseGroup">
          <button class="btn active" data-pose="idle">Idle</button>
          <button class="btn" data-pose="walk">Jalan</button>
          <button class="btn" data-pose="wave">Melambai</button>
        </div>
      </div>
      <div class="divider" aria-hidden="true"></div>
      <div class="desktop-actions">
        <button class="talk-btn" id="talkBtnDesktop" type="button">Lip-Sync: Mati</button>
        <button class="icon-btn" id="collapseBtn" type="button" title="Sembunyikan Kontrol (H)" aria-label="Sembunyikan Kontrol" style="border:0;background:transparent;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
      </div>
    </div>
  </aside>

  <nav class="mobile-bar" aria-label="Navigasi bawah ${displayName}">
    <div class="mobile-bar-inner">
      <button class="talk-btn" id="talkBtn" type="button" style="flex:1;">Lip-Sync: Mati</button>
      <button class="toggle-btn" id="mobileToggleBtn" type="button" aria-expanded="false">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></svg>
        <span>Kontrol</span>
      </button>
    </div>
  </nav>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
    import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

    const EXPRESSION_PRESETS = {
      normal:    { browY: 0.64,  browRot: 0.04,  browX: 0.215, upperLid: 0.06, lowerLid: 0.0,  eyeScaleY: 1.0,  pupilScale: 1.0,  mouthWidth: 0.21,  mouthOpen: 0.032, mouthY: 0.23,  cornerLift: 0.015,  cornerRot: 0.35,  cornerX: 0.115, teethShow: 0.0,  tongueShow: 0.0,  blushOpacity: 0.22, headTiltX: 0.0 },
      happy:     { browY: 0.675, browRot: 0.12,  browX: 0.22,  upperLid: 0.0,  lowerLid: 0.42, eyeScaleY: 0.96, pupilScale: 1.08, mouthWidth: 0.28,  mouthOpen: 0.125, mouthY: 0.225, cornerLift: 0.062,  cornerRot: 0.72,  cornerX: 0.145, teethShow: 1.0,  tongueShow: 0.85, blushOpacity: 0.58, headTiltX: -0.04 },
      angry:     { browY: 0.595, browRot: -0.38, browX: 0.195, upperLid: 0.34, lowerLid: 0.14, eyeScaleY: 0.88, pupilScale: 0.86, mouthWidth: 0.23,  mouthOpen: 0.055, mouthY: 0.215, cornerLift: -0.048, cornerRot: -0.68, cornerX: 0.12,  teethShow: 0.75, tongueShow: 0.0,  blushOpacity: 0.0,  headTiltX: 0.07 },
      surprised: { browY: 0.705, browRot: 0.16,  browX: 0.22,  upperLid: 0.0,  lowerLid: 0.0,  eyeScaleY: 1.18, pupilScale: 0.72, mouthWidth: 0.135, mouthOpen: 0.19,  mouthY: 0.215, cornerLift: 0.0,    cornerRot: 0.0,   cornerX: 0.072, teethShow: 0.25, tongueShow: 0.65, blushOpacity: 0.14, headTiltX: -0.08 },
    };

    const THEMES = {
      light: { bg: 0xeaeff2, fog: 0xeaeff2, floor: 0xe2e8ed, gridMain: 0x9aa9b4, gridSub: 0xcfd7de, hemiSky: 0xf4f9ff, hemiGnd: 0xbdaea0, hemiInt: 1.0, keyCol: 0xfff5e6, keyInt: 2.35, fillCol: 0xc8e0f8, fillInt: 0.88, rimCol: 0xffffff, rimInt: 1.25, shOp: 0.36 },
      dark:  { bg: 0x14181f, fog: 0x14181f, floor: 0x1a1f28, gridMain: 0x3b4858, gridSub: 0x242c38, hemiSky: 0x8db2d6, hemiGnd: 0x28221e, hemiInt: 0.82, keyCol: 0xffebd0, keyInt: 2.25, fillCol: 0x7cb0e0, fillInt: 0.72, rimCol: 0xc4e4ff, rimInt: 1.55, shOp: 0.56 },
    };

    function createVoxelTex(hex, variance, size, aniso, seedStart) {
      const sz = Math.max(128, size);
      const c = document.createElement('canvas'); c.width = c.height = sz;
      const ctx = c.getContext('2d'); const col = new THREE.Color(hex);
      const r0 = Math.round(col.r*255), g0 = Math.round(col.g*255), b0 = Math.round(col.b*255);
      let s = seedStart; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      const cell = 8;
      for (let y = 0; y < sz; y += cell) for (let x = 0; x < sz; x += cell) {
        const d = (rand() - 0.5) * variance * 1.9 + ((((x / cell) + (y / cell)) & 1) ? 2.5 : -2.5);
        ctx.fillStyle = \`rgb(\${THREE.MathUtils.clamp(Math.round(r0+d),0,255)},\${THREE.MathUtils.clamp(Math.round(g0+d),0,255)},\${THREE.MathUtils.clamp(Math.round(b0+d),0,255)})\`;
        ctx.fillRect(x, y, cell, cell);
      }
      ctx.strokeStyle = 'rgba(20, 26, 36, 0.14)'; ctx.lineWidth = Math.max(2, Math.round(sz * 0.025));
      ctx.strokeRect(ctx.lineWidth * 0.5, ctx.lineWidth * 0.5, sz - ctx.lineWidth, sz - ctx.lineWidth);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
      const inset = Math.round(sz * 0.07); ctx.strokeRect(inset, inset, sz - inset * 2, sz - inset * 2); ctx.setLineDash([]);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = aniso; return tex;
    }

    function createShadowTex() {
      const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(s/2, s/2, s*0.08, s/2, s/2, s*0.48);
      g.addColorStop(0, 'rgba(12,18,24,0.85)'); g.addColorStop(0.5, 'rgba(12,18,24,0.35)'); g.addColorStop(1, 'rgba(12,18,24,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let currentTheme = 'light';
    const pal0 = THEMES[currentTheme];
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(pal0.bg);
    scene.fog = new THREE.Fog(pal0.fog, 14, 34);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 80);
    const defaultPos = new THREE.Vector3(${camPosLit});
    const defaultTarget = new THREE.Vector3(${camTargetLit});
    camera.position.copy(defaultPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget); controls.enableDamping = true; controls.dampingFactor = 0.065;
    controls.enablePan = false; controls.minDistance = 2.6; controls.maxDistance = 12;
    controls.minPolarAngle = 0.18; controls.maxPolarAngle = Math.PI * 0.495; controls.update();

    const hemi = new THREE.HemisphereLight(pal0.hemiSky, pal0.hemiGnd, pal0.hemiInt); scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(pal0.keyCol, pal0.keyInt);
    keyLight.position.set(4.8, 7.6, 5.2); keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -4.2; keyLight.shadow.camera.right = 4.2; keyLight.shadow.camera.top = 5; keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.0004; keyLight.shadow.normalBias = 0.02; keyLight.shadow.radius = 2.6; scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(pal0.fillCol, pal0.fillInt); fillLight.position.set(-5, 3.6, 3.2); scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(pal0.rimCol, pal0.rimInt); rimLight.position.set(-2.5, 5.2, -5.5); scene.add(rimLight);

    const floorMat = new THREE.MeshStandardMaterial({ color: pal0.floor, roughness: 0.94 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(28, 64), floorMat); floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
    let grid = new THREE.GridHelper(24, 24, pal0.gridMain, pal0.gridSub); grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = 0.72; scene.add(grid);
    const ringMat = new THREE.MeshBasicMaterial({ color: pal0.gridMain, transparent: true, opacity: 0.28, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.22, 48), ringMat); ring.rotation.x = -Math.PI/2; ring.position.y = 0.006; scene.add(ring);
    const contactMat = new THREE.MeshBasicMaterial({ map: createShadowTex(), transparent: true, opacity: pal0.shOp, depthWrite: false });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.75), contactMat); contactShadow.rotation.x = -Math.PI/2; contactShadow.position.y = 0.008; scene.add(contactShadow);

    const matEyeWhite = new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.22 });
    const matPupil = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.12, metalness: 0.12 });
    const matCatchlight = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const matMouthDark = new THREE.MeshStandardMaterial({ color: 0x3b1d22, roughness: 0.9 });
    const matMouthLip = new THREE.MeshStandardMaterial({ color: 0x5c2c2c, roughness: 0.78 });
    const matTeeth = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.32 });
    const matTongue = new THREE.MeshStandardMaterial({ color: 0xd9666b, roughness: 0.62 });
    const matBrass = new THREE.MeshStandardMaterial({ color: 0xd9a85b, roughness: 0.24, metalness: 0.88 });

    function addBox(parent, w, h, d, mat, x=0, y=0, z=0, r=0, cast=true) {
      const m = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
    }

    const characterRoot = new THREE.Group();
    characterRoot.name = '${displayName}';
    scene.add(characterRoot);
    ${charCode}

    const faceGroup = new THREE.Group(); headGroup.add(faceGroup);
    function buildEye(side) {
      const eyeGroup = new THREE.Group(); eyeGroup.position.set(side * 0.215, 0.475, 0.453); faceGroup.add(eyeGroup);
      addBox(eyeGroup, 0.215, 0.205, 0.02, matEyeWhite, 0, 0, 0, 0.008, false);
      const pupilGroup = new THREE.Group(); pupilGroup.position.set(0, 0, 0.015); eyeGroup.add(pupilGroup);
      addBox(pupilGroup, 0.12, 0.135, 0.016, matIris, 0, 0, 0, 0.004, false);
      addBox(pupilGroup, 0.072, 0.088, 0.02, matPupil, 0, 0, 0.004, 0.003, false);
      addBox(pupilGroup, 0.036, 0.036, 0.022, matCatchlight, -0.026, 0.036, 0.008, 0, false);
      const upperLidPivot = new THREE.Group(); upperLidPivot.position.set(0, 0.105, 0.029); eyeGroup.add(upperLidPivot);
      addBox(upperLidPivot, 0.23, 0.215, 0.024, matSkin, 0, -0.1075, 0, 0.006, false); upperLidPivot.scale.y = 0.05;
      const lowerLidPivot = new THREE.Group(); lowerLidPivot.position.set(0, -0.105, 0.029); eyeGroup.add(lowerLidPivot);
      addBox(lowerLidPivot, 0.23, 0.19, 0.024, matSkin, 0, 0.095, 0, 0.006, false); lowerLidPivot.scale.y = 0.001;
      const browGroup = new THREE.Group(); browGroup.position.set(side * 0.215, 0.64, 0.476); faceGroup.add(browGroup);
      addBox(browGroup, 0.245, 0.068, 0.05, matBrow, 0, 0, 0, 0.015, false);
      return { eyeGroup, pupilGroup, upperLidPivot, lowerLidPivot, browGroup };
    }
    const leftEye = buildEye(1), rightEye = buildEye(-1);
    addBox(faceGroup, 0.11, 0.085, 0.07, matSkinDark, 0, 0.365, 0.472, 0.02, false);
    addBox(faceGroup, 0.135, 0.068, 0.014, matBlush, 0.325, 0.325, 0.452, 0.005, false);
    addBox(faceGroup, 0.135, 0.068, 0.014, matBlush, -0.325, 0.325, 0.452, 0.005, false);
    const mouthGroup = new THREE.Group(); mouthGroup.position.set(0, 0.23, 0.457); faceGroup.add(mouthGroup);
    const mouthCavity = addBox(mouthGroup, 1, 1, 0.028, matMouthDark, 0, 0, 0, 0, false); mouthCavity.scale.set(0.21, 0.032, 1);
    const upperTeeth = addBox(mouthGroup, 1, 1, 0.024, matTeeth, 0, 0, 0.01, 0, false);
    const tongueMesh = addBox(mouthGroup, 1, 1, 0.024, matTongue, 0, 0, 0.009, 0, false);
    const lipTop = addBox(mouthGroup, 1, 0.026, 0.036, matMouthLip, 0, 0.02, 0.006, 0, false);
    const lipBottom = addBox(mouthGroup, 1, 0.026, 0.036, matMouthLip, 0, -0.02, 0.006, 0, false);
    const mouthCornerLeft = new THREE.Group(); mouthGroup.add(mouthCornerLeft);
    addBox(mouthCornerLeft, 0.08, 0.034, 0.034, matMouthLip, 0.03, 0, 0.006, 0.008, false);
    const mouthCornerRight = new THREE.Group(); mouthGroup.add(mouthCornerRight);
    addBox(mouthCornerRight, 0.08, 0.034, 0.034, matMouthLip, -0.03, 0, 0.006, 0.008, false);

    const leftArm = buildArm(1), rightArm = buildArm(-1);
    const leftLeg = buildLeg(1), rightLeg = buildLeg(-1);

    let currentExpr = 'normal', currentPose = 'idle', isTalking = false, camResetting = false;
    const isDekDun = ${isDekDun ? 'true' : 'false'};
    const DEKDUN_NORMAL = { browY: 0.665, browRot: 0.11, browX: 0.22, upperLid: 0.0, lowerLid: 0.26, eyeScaleY: 1.0, pupilScale: 1.06, mouthWidth: 0.265, mouthOpen: 0.085, mouthY: 0.226, cornerLift: 0.056, cornerRot: 0.68, cornerX: 0.138, teethShow: 0.85, tongueShow: 0.4, blushOpacity: 0.38, headTiltX: -0.025 };
    const DEKDUN_ANGRY = { browY: 0.655, browRot: 0.06, browX: 0.215, upperLid: 0.04, lowerLid: 0.3, eyeScaleY: 0.98, pupilScale: 1.06, mouthWidth: 0.26, mouthOpen: 0.075, mouthY: 0.228, cornerLift: 0.055, cornerRot: 0.65, cornerX: 0.136, teethShow: 0.9, tongueShow: 0.3, blushOpacity: 0.4, headTiltX: -0.03 };
    const DEKDUN_SURPRISED = { ...EXPRESSION_PRESETS.surprised, mouthWidth: 0.24, mouthOpen: 0.145, cornerLift: 0.052, cornerRot: 0.62, blushOpacity: 0.44 };
    const faceState = { ...(isDekDun ? DEKDUN_NORMAL : EXPRESSION_PRESETS.normal) };
    let nextBlink = THREE.MathUtils.randFloat(2.5, 4.2), blinkT = -1, doubleBlink = false, blinkAmt = 0;
    let lookT = THREE.MathUtils.randFloat(1.8, 3.6), tYaw = 0, tPitch = 0, tGX = 0, tGY = 0, yaw = 0, pitch = 0, gx = 0, gy = 0;
    let talkTimer = 0, talkPause = false, talkOpen = 0, talkW = 1;
    let wWalk = 0, wWave = 0, walkPhase = 0, wavePhase = 0, elapsed = 0, happyImp = 0, surpImp = 0;
    const damp = THREE.MathUtils.damp;
    controls.addEventListener('start', () => { camResetting = false; });

    document.querySelectorAll('#exprGroup .btn').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('#exprGroup .btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); currentExpr = b.dataset.expr;
      if (currentExpr === 'happy') happyImp = 1;
      if (currentExpr === 'surprised') surpImp = 1;
      if (currentExpr === 'angry') { tYaw = 0; tPitch = 0.04; }
    }));
    document.querySelectorAll('#poseGroup .btn').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('#poseGroup .btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); currentPose = b.dataset.pose;
    }));
    const talkBtns = [document.getElementById('talkBtn'), document.getElementById('talkBtnDesktop')];
    const toggleTalk = () => {
      isTalking = !isTalking;
      talkBtns.forEach(btn => {
        btn.classList.toggle('active', isTalking);
        btn.textContent = isTalking ? 'Lip-Sync: Aktif' : 'Lip-Sync: Mati';
      });
      if (isTalking) { talkPause = false; talkTimer = 0.8; }
    };
    talkBtns.forEach(btn => btn.addEventListener('click', toggleTalk));
    document.getElementById('resetBtn').addEventListener('click', () => { camResetting = true; });
    document.getElementById('themeBtn').addEventListener('click', () => {
      currentTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.classList.toggle('dark', currentTheme === 'dark');
      const p = THEMES[currentTheme]; scene.remove(grid); grid.geometry.dispose(); grid.material.dispose();
      grid = new THREE.GridHelper(24, 24, p.gridMain, p.gridSub); grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = currentTheme === 'light' ? 0.72 : 0.65; scene.add(grid);
      ringMat.color.setHex(p.gridMain);
    });
    const panelEl = document.getElementById('panel');
    const expandPill = document.getElementById('expandPill');
    const mobileToggleBtn = document.getElementById('mobileToggleBtn');
    const setDesktopCollapsed = (next) => {
      panelEl.classList.toggle('collapsed', next);
      expandPill.classList.toggle('show', next);
    };
    document.getElementById('collapseBtn').addEventListener('click', () => setDesktopCollapsed(true));
    expandPill.addEventListener('click', () => setDesktopCollapsed(false));
    const setMobileOpen = (next) => {
      panelEl.classList.toggle('mobile-open', next);
      mobileToggleBtn.setAttribute('aria-expanded', String(next));
    };
    mobileToggleBtn.addEventListener('click', () => setMobileOpen(!panelEl.classList.contains('mobile-open')));
    document.getElementById('sheetCloseBtn').addEventListener('click', () => setMobileOpen(false));
    window.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() === 'h') setDesktopCollapsed(!panelEl.classList.contains('collapsed'));
      if (e.key === 'Escape') setMobileOpen(false);
    });

    let last = performance.now();
    const tmpC = new THREE.Color();
    function animate() {
      requestAnimationFrame(animate);
      const now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; elapsed += dt;
      const p = THEMES[currentTheme], tk = 1 - Math.exp(-6.5 * dt);
      scene.background.lerp(tmpC.setHex(p.bg), tk); scene.fog.color.lerp(tmpC.setHex(p.fog), tk);
      floorMat.color.lerp(tmpC.setHex(p.floor), tk); hemi.color.lerp(tmpC.setHex(p.hemiSky), tk);
      hemi.groundColor.lerp(tmpC.setHex(p.hemiGnd), tk); hemi.intensity = damp(hemi.intensity, p.hemiInt, 6.5, dt);
      keyLight.color.lerp(tmpC.setHex(p.keyCol), tk); keyLight.intensity = damp(keyLight.intensity, p.keyInt, 6.5, dt);
      fillLight.color.lerp(tmpC.setHex(p.fillCol), tk); fillLight.intensity = damp(fillLight.intensity, p.fillInt, 6.5, dt);
      rimLight.color.lerp(tmpC.setHex(p.rimCol), tk); rimLight.intensity = damp(rimLight.intensity, p.rimInt, 6.5, dt);
      contactMat.opacity = damp(contactMat.opacity, p.shOp, 6.5, dt);

      if (camResetting) {
        camera.position.lerp(defaultPos, tk); controls.target.lerp(defaultTarget, tk);
        if (camera.position.distanceTo(defaultPos) < 0.015) { camera.position.copy(defaultPos); controls.target.copy(defaultTarget); camResetting = false; }
      }

      happyImp = damp(happyImp, 0, 5, dt); surpImp = damp(surpImp, 0, 7, dt);
      wWalk = damp(wWalk, currentPose === 'walk' ? 1 : 0, 7.5, dt);
      wWave = damp(wWave, currentPose === 'wave' ? 1 : 0, 7.5, dt);
      const wIdle = Math.max(0, 1 - wWalk - wWave);
      walkPhase += dt * walkSpeed; wavePhase += dt * waveSpeed;
      const breath = Math.sin(elapsed * breathSpeed), breathSlow = Math.sin(elapsed * breathSlowSpeed);

      nextBlink -= dt;
      if (nextBlink <= 0 && blinkT < 0) { blinkT = 0; doubleBlink = Math.random() < 0.2; nextBlink = THREE.MathUtils.randFloat(3, 5); }
      if (blinkT >= 0) {
        blinkT += dt;
        if (blinkT < 0.065) blinkAmt = blinkT / 0.065;
        else if (blinkT < 0.095) blinkAmt = 1;
        else if (blinkT < 0.19) blinkAmt = 1 - (blinkT - 0.095) / 0.095;
        else { blinkAmt = 0; blinkT = -1; if (doubleBlink) { doubleBlink = false; nextBlink = 0.14; } }
      } else blinkAmt = 0;

      lookT -= dt;
      if (lookT <= 0) {
        if (currentPose === 'wave') { tYaw = THREE.MathUtils.randFloat(-0.14, 0.14); tPitch = THREE.MathUtils.randFloat(-0.06, 0.04); }
        else if (Math.random() < 0.4) { tYaw = 0; tPitch = 0; }
        else { tYaw = THREE.MathUtils.randFloat(-0.34, 0.34); tPitch = THREE.MathUtils.randFloat(-0.12, 0.1); }
        tGX = THREE.MathUtils.clamp(tYaw * 0.12 + THREE.MathUtils.randFloat(-0.012, 0.012), -0.042, 0.042);
        tGY = THREE.MathUtils.clamp(-tPitch * 0.08, -0.028, 0.028);
        lookT = THREE.MathUtils.randFloat(2, 4.2);
      }
      gx = damp(gx, tGX, 11, dt); gy = damp(gy, tGY, 11, dt);
      yaw = damp(yaw, tYaw, 3.6, dt); pitch = damp(pitch, tPitch, 3.6, dt);

      let talkNod = 0;
      if (isTalking) {
        talkTimer -= dt;
        if (talkTimer <= 0) { talkPause = !talkPause && Math.random() < 0.25; talkTimer = talkPause ? THREE.MathUtils.randFloat(0.18, 0.35) : THREE.MathUtils.randFloat(0.55, 1.4); }
        if (!talkPause) {
          const env = Math.max(0, Math.sin(elapsed*15.2)*0.55 + Math.sin(elapsed*9.7+1.3)*0.35 + Math.sin(elapsed*23.1+0.6)*0.25);
          talkOpen = damp(talkOpen, 0.03 + env*0.155, 18, dt);
          talkW = damp(talkW, 0.88 + Math.sin(elapsed*7.4)*0.2, 14, dt);
          talkNod = Math.sin(elapsed*6.5)*0.035 + Math.sin(elapsed*11)*0.015;
        } else { talkOpen = damp(talkOpen, 0.012, 14, dt); talkW = damp(talkW, 1, 10, dt); }
      } else { talkOpen = damp(talkOpen, 0, 12, dt); talkW = damp(talkW, 1, 10, dt); }

      const tgt = isDekDun
        ? (currentExpr === 'happy' ? EXPRESSION_PRESETS.happy : currentExpr === 'surprised' ? DEKDUN_SURPRISED : currentExpr === 'angry' ? DEKDUN_ANGRY : DEKDUN_NORMAL)
        : EXPRESSION_PRESETS[currentExpr];
      for (const k in tgt) faceState[k] = damp(faceState[k], tgt[k], 10, dt);
      const lid = Math.min(1, Math.max(faceState.upperLid, blinkAmt));
      const lLid = Math.max(faceState.lowerLid, blinkAmt * 0.12);
      leftEye.upperLidPivot.scale.y = rightEye.upperLidPivot.scale.y = Math.max(0.001, lid);
      leftEye.lowerLidPivot.scale.y = rightEye.lowerLidPivot.scale.y = Math.max(0.001, lLid);
      leftEye.eyeGroup.scale.y = rightEye.eyeGroup.scale.y = faceState.eyeScaleY;
      leftEye.pupilGroup.position.set(gx, gy, 0.015); rightEye.pupilGroup.position.set(gx, gy, 0.015);
      leftEye.pupilGroup.scale.set(faceState.pupilScale, faceState.pupilScale, 1); rightEye.pupilGroup.scale.set(faceState.pupilScale, faceState.pupilScale, 1);
      const bLift = isTalking && !talkPause ? Math.max(0, Math.sin(elapsed*5.2))*0.018 : 0;
      leftEye.browGroup.position.set(faceState.browX, faceState.browY + bLift, 0.476);
      rightEye.browGroup.position.set(-faceState.browX, faceState.browY + bLift, 0.476);
      leftEye.browGroup.rotation.z = faceState.browRot; rightEye.browGroup.rotation.z = -faceState.browRot;
      matBlush.opacity = faceState.blushOpacity + (currentExpr === 'normal' ? blushBoost : 0);

      const mW = faceState.mouthWidth * talkW, mH = Math.min(0.24, Math.max(0.025, faceState.mouthOpen + talkOpen));
      mouthGroup.position.y = faceState.mouthY - talkOpen * 0.14;
      mouthCavity.scale.set(mW, mH, 1);
      lipTop.scale.x = mW + 0.01; lipTop.position.y = mH*0.5 + 0.006;
      lipBottom.scale.x = mW + 0.01; lipBottom.position.y = -mH*0.5 - 0.006;
      const tVis = Math.max(faceState.teethShow, talkOpen > 0.055 ? 0.85 : 0) * (mH > 0.048 ? 1 : 0);
      upperTeeth.visible = tVis > 0.05; upperTeeth.scale.set(Math.max(0.04, mW*0.82), Math.min(0.052, mH*0.44*tVis), 1); upperTeeth.position.y = mH*0.5 - upperTeeth.scale.y*0.5 - 0.004;
      const gVis = Math.max(faceState.tongueShow, talkOpen > 0.07 ? 0.72 : 0) * (mH > 0.075 ? 1 : 0);
      tongueMesh.visible = gVis > 0.05; tongueMesh.scale.set(Math.max(0.04, mW*0.62), Math.min(0.068, mH*0.44*gVis), 1); tongueMesh.position.y = -mH*0.5 + tongueMesh.scale.y*0.5 + 0.005;
      const cScale = currentExpr === 'surprised' && talkOpen < 0.03 ? 0.25 : 1;
      const cY = faceState.cornerLift * (1 - Math.min(0.5, talkOpen*2.5));
      mouthCornerLeft.position.set(faceState.cornerX*talkW*0.96, cY, 0); mouthCornerLeft.rotation.z = faceState.cornerRot; mouthCornerLeft.scale.set(cScale, 1, 1);
      mouthCornerRight.position.set(-faceState.cornerX*talkW*0.96, cY, 0); mouthCornerRight.rotation.z = -faceState.cornerRot; mouthCornerRight.scale.set(cScale, 1, 1);

      const sw = Math.sin(walkPhase), cw = Math.cos(walkPhase);
      const carefreeBounce = isDekDun ? Math.max(0, Math.sin(elapsed * 2.55)) * 0.014 * wIdle : 0;
      const rootY = Math.max(-0.02, wWalk*(Math.abs(cw)*${walkBobAmp} - 0.02) + wIdle*(breath*0.014) + carefreeBounce + wWave*(breath*0.02 + Math.sin(wavePhase*0.5)*0.015) + Math.abs(Math.sin(elapsed*8))*happyImp*0.14 + surpImp*0.11);
      characterRoot.position.y = rootY;
      const ss = ${baseShadowScale} * (1 - Math.max(0, rootY)*0.45); contactShadow.scale.set(ss, ss, 1);

      hipsGroup.position.x = wIdle*(breathSlow*swayAmp) + wWalk*(sw*0.025) + wWave*0.03;
      hipsGroup.rotation.y = wWalk*(sw*0.14) + wIdle*(breathSlow*0.03) + wWave*-0.06;
      hipsGroup.rotation.z = wIdle*(breathSlow*0.025) + wWalk*(cw*0.045) + wWave*0.04;
      spineGroup.rotation.x = wWalk*0.09 + wIdle*(breath*0.022 - surpImp*0.12) + wWave*-0.03;
      spineGroup.rotation.y = wWalk*(-sw*0.18) + wIdle*(-breathSlow*0.035) + wWave*0.1;
      spineGroup.rotation.z = wIdle*(-breathSlow*0.028) + wWalk*(-cw*0.035) + wWave*-0.065;
      torsoGroup.scale.set(1 + breath*0.01, 1 + breath*0.016, 1 + breath*0.024);

      neckGroup.rotation.y = yaw*0.35;
      headGroup.rotation.y = yaw*0.65 + wWalk*(sw*0.05) + wWave*-0.05;
      headGroup.rotation.x = pitch + faceState.headTiltX + talkNod + wIdle*(-breath*0.025) + wWalk*(Math.abs(cw)*0.04);
      headGroup.rotation.z = wWave*(-0.11 + Math.sin(wavePhase*0.5)*0.04) + wIdle*(breathSlow*headTiltIdle) + (currentExpr === 'happy' || isDekDun ? Math.sin(elapsed*2.2)*0.04 : 0);

      const lg = isTalking && !talkPause ? Math.sin(elapsed*5.8)*0.14 : 0, rg = isTalking && !talkPause ? Math.sin(elapsed*5.8+1.4)*0.16 : 0;
      leftArm.shoulderGroup.rotation.set(wIdle*(-0.06+breath*0.03-lg)+wWalk*(-sw*0.68)+wWave*(-0.12-lg*0.5), 0, wIdle*(0.09+breath*0.032)+wWalk*0.08+wWave*0.22);
      leftArm.elbowGroup.rotation.set(wIdle*(-0.16-Math.max(0,lg)*0.8)+wWalk*(-0.24-Math.max(0,-sw)*0.52)+wWave*-0.45, 0, 0);
      rightArm.shoulderGroup.rotation.set(wIdle*(-0.06+breath*0.03-rg)+wWalk*(sw*0.68)+wWave*-0.35, wWave*0.22, wIdle*(-0.09-breath*0.032)+wWalk*-0.08+wWave*(-2.12+Math.sin(wavePhase)*0.16));
      rightArm.elbowGroup.rotation.set(wIdle*(-0.16-Math.max(0,rg)*0.7)+wWalk*(-0.24-Math.max(0,sw)*0.52)+wWave*-0.18, 0, wWave*(-0.42+Math.sin(wavePhase-0.5)*0.42));
      leftArm.shoulderGroup.position.y = shoulderY + breath*0.018;
      rightArm.shoulderGroup.position.y = shoulderY + breath*0.018;

      const lKX = wWalk*Math.max(0,-cw*0.75+0.12)+wIdle*0.04, rKX = wWalk*Math.max(0,cw*0.75+0.12)+wIdle*0.04;
      leftLeg.hipJoint.rotation.set(wWalk*(sw*0.62)+wIdle*-0.02+wWave*-0.03, 0, wIdle*0.018+wWave*0.05);
      leftLeg.kneeJoint.rotation.set(lKX, 0, 0); leftLeg.ankleJoint.rotation.set(wWalk*(-sw*0.25-lKX*0.25)+wIdle*-0.02, 0, 0);
      rightLeg.hipJoint.rotation.set(wWalk*(-sw*0.62)+wIdle*0.02+wWave*0.03, 0, wIdle*-0.018+wWave*-0.05);
      rightLeg.kneeJoint.rotation.set(rKX, 0, 0); rightLeg.ankleJoint.rotation.set(wWalk*(sw*0.25-rKX*0.25)+wIdle*-0.02, 0, 0);

      controls.update(); renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  </script>
</body>
</html>
`;
}

export function buildScoopyHtml(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Motor Scoopy — Properti Voxel 3D</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #eaeff2; --surface: #ffffff; --surface-muted: #f1f4f6;
      --border: rgba(15, 23, 42, 0.12); --text: #0f172a; --text-muted: #52616e;
      --accent: #c94c38; --accent-text: #ffffff; --shadow: 0 10px 30px rgba(15, 23, 42, 0.1);
    }
    html.dark {
      --bg: #14181f; --surface: #1c222c; --surface-muted: #262e3a;
      --border: rgba(255, 255, 255, 0.12); --text: #f1f5f9; --text-muted: #9aa7b6;
      --accent: #de634e; --accent-text: #ffffff; --shadow: 0 12px 34px rgba(0, 0, 0, 0.42);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: var(--bg); color: var(--text); font-family: "Plus Jakarta Sans", system-ui, sans-serif; }
    #app { position: fixed; inset: 0; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }
    .topbar { position: fixed; top: 0; left: 0; right: 0; z-index: 30; background: var(--surface); border-bottom: 1px solid var(--border); padding-top: env(safe-area-inset-top); }
    .topbar-inner { height: 48px; max-width: 1440px; margin: 0 auto; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .topbar h1 { margin: 0; font-size: 14px; font-weight: 700; letter-spacing: -0.02em; }
    .top-actions { display: flex; gap: 6px; }
    .icon-btn { width: 36px; height: 36px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
    .dock { position: fixed; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 20; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 8px 10px; box-shadow: var(--shadow); display: flex; align-items: center; gap: 8px; }
    .btn { appearance: none; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); font-family: inherit; font-size: 12px; font-weight: 600; height: 38px; padding: 0 14px; border-radius: 10px; cursor: pointer; white-space: nowrap; }
    .btn.active { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
    @media (min-width: 720px) { .topbar-inner { height: 56px; padding: 0 20px; } .topbar h1 { font-size: 16px; } }
  </style>
  <script type="importmap">
    { "imports": { "three": "https://unpkg.com/three@0.170.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/" } }
  </script>
</head>
<body>
  <div id="app"></div>
  <header class="topbar">
    <div class="topbar-inner">
      <h1>Motor Scoopy</h1>
      <div class="top-actions">
        <button class="icon-btn" id="themeBtn" title="Ganti Tema" aria-label="Ganti Tema">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
        </button>
        <button class="icon-btn" id="resetBtn" title="Reset Kamera" aria-label="Reset Kamera">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
      </div>
    </div>
  </header>
  <div class="dock">
    <button class="btn" id="runBtn" type="button">Roda: Parkir</button>
    <button class="btn" id="lampBtn" type="button">Lampu: Otomatis</button>
  </div>
  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
    import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

    const THEMES = {
      light: { bg: 0xeaeff2, fog: 0xeaeff2, floor: 0xe4e9ed, gridMain: 0x9aa9b4, gridSub: 0xcfd7de, hemiSky: 0xeef5fc, hemiGnd: 0xc9bdae, hemiInt: 1.05, keyCol: 0xfff3e0, keyInt: 2.15, fillCol: 0xcfe2f5, fillInt: 0.75, rimCol: 0xffffff, rimInt: 0.85, shOp: 0.34 },
      dark:  { bg: 0x14181f, fog: 0x14181f, floor: 0x1a1f28, gridMain: 0x3b4858, gridSub: 0x242c38, hemiSky: 0x7ea0c4, hemiGnd: 0x241f1c, hemiInt: 0.68, keyCol: 0xffe6c4, keyInt: 2.0,  fillCol: 0x6ea0cf, fillInt: 0.55, rimCol: 0xaad4e6, rimInt: 1.15, shOp: 0.55 },
    };

    function createShadowTex() {
      const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(s/2, s/2, s*0.08, s/2, s/2, s*0.48);
      g.addColorStop(0, 'rgba(12,18,24,0.85)'); g.addColorStop(0.5, 'rgba(12,18,24,0.35)'); g.addColorStop(1, 'rgba(12,18,24,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    function createPlateTex(aniso) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 112;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#181c22'; ctx.fillRect(0,0,256,112);
      ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 6; ctx.strokeRect(8,8,240,96);
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('B 4412 ZN', 128, 48);
      ctx.font = '600 20px monospace'; ctx.fillStyle = '#cbd5e1'; ctx.fillText('08 · 29', 128, 86);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
    }
    function createSpeedoTex(aniso) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 160;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#f2ece0'; ctx.fillRect(0,0,256,160);
      ctx.beginPath(); ctx.arc(128,92,66,0,Math.PI*2); ctx.fillStyle = '#1f2937'; ctx.fill(); ctx.lineWidth=6; ctx.strokeStyle='#cbd5e1'; ctx.stroke();
      for (let i=0;i<=10;i++) { const a=Math.PI*0.78+(i/10)*Math.PI*1.44; ctx.beginPath(); ctx.moveTo(128+Math.cos(a)*44,92+Math.sin(a)*44); ctx.lineTo(128+Math.cos(a)*56,92+Math.sin(a)*56); ctx.strokeStyle=i>=8?'#de5e47':'#e2e8f0'; ctx.lineWidth=3; ctx.stroke(); }
      const na=Math.PI*0.92; ctx.beginPath(); ctx.moveTo(128,92); ctx.lineTo(128+Math.cos(na)*48,92+Math.sin(na)*48); ctx.strokeStyle='#f97316'; ctx.lineWidth=4; ctx.stroke();
      ctx.fillStyle='#385c4e'; ctx.fillRect(98,114,60,22); ctx.fillStyle='#dcfce7'; ctx.font='600 13px monospace'; ctx.textAlign='center'; ctx.fillText('1284 km',128,129);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(renderer.domElement);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let currentTheme = 'light', pal0 = THEMES.light;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(pal0.bg); scene.fog = new THREE.Fog(pal0.fog, 18, 42);
    const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 80);
    const defaultPos = new THREE.Vector3(4.7, 2.75, 7.2), defaultTarget = new THREE.Vector3(0, 1.25, 0);
    camera.position.copy(defaultPos);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget); controls.enableDamping = true; controls.dampingFactor = 0.065; controls.enablePan = false;
    controls.minDistance = 2.8; controls.maxDistance = 16; controls.maxPolarAngle = Math.PI * 0.495; controls.update();

    const hemi = new THREE.HemisphereLight(pal0.hemiSky, pal0.hemiGnd, pal0.hemiInt); scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(pal0.keyCol, pal0.keyInt);
    keyLight.position.set(4.8, 7.6, 5.2); keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -6; keyLight.shadow.camera.right = 6; keyLight.shadow.camera.top = 5.5; keyLight.shadow.camera.bottom = -3;
    keyLight.shadow.bias = -0.0005; keyLight.shadow.normalBias = 0.025; scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(pal0.fillCol, pal0.fillInt); fillLight.position.set(-5, 3.6, 3.2); scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(pal0.rimCol, pal0.rimInt); rimLight.position.set(-2.5, 5.2, -5.5); scene.add(rimLight);

    const floorMat = new THREE.MeshStandardMaterial({ color: pal0.floor, roughness: 0.94 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(32, 64), floorMat); floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
    let grid = new THREE.GridHelper(28, 28, pal0.gridMain, pal0.gridSub); grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = 0.72; scene.add(grid);

    const matCream = new THREE.MeshPhysicalMaterial({ color: 0xf1ece1, roughness: 0.24, metalness: 0.04, clearcoat: 0.85, clearcoatRoughness: 0.14 });
    const matCoral = new THREE.MeshPhysicalMaterial({ color: 0xc94c38, roughness: 0.26, metalness: 0.05, clearcoat: 0.78, clearcoatRoughness: 0.16 });
    const matLeather = new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.68 });
    const matLeatherDark = new THREE.MeshStandardMaterial({ color: 0x674124, roughness: 0.76 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.84 });
    const matTire = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.92 });
    const matChrome = new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.16, metalness: 0.92 });
    const matAlloy = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.28, metalness: 0.82 });
    const matGlass = new THREE.MeshStandardMaterial({ color: 0xbdd7e8, roughness: 0.08, metalness: 0.95 });
    const matAmber = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.22 });
    const headlightMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xffe4a3, emissiveIntensity: 0.65, roughness: 0.14 });
    const taillightMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xb91c1c, emissiveIntensity: 0.65, roughness: 0.2 });
    const plateMat = new THREE.MeshStandardMaterial({ map: createPlateTex(maxAniso), roughness: 0.45, metalness: 0.15 });
    const speedoMat = new THREE.MeshStandardMaterial({ map: createSpeedoTex(maxAniso), roughness: 0.35 });

    const addBox = (p,w,h,d,m,x=0,y=0,z=0,r=0,cast=true) => { const o=new THREE.Mesh(r>0?new RoundedBoxGeometry(w,h,d,3,r):new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); o.castShadow=cast; o.receiveShadow=true; p.add(o); return o; };
    const addCyl = (p,rt,rb,h,s,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,cast=true) => { const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,s),m); o.position.set(x,y,z); o.rotation.set(rx,ry,rz); o.castShadow=cast; o.receiveShadow=true; p.add(o); return o; };

    const root = new THREE.Group(); root.rotation.y = 0.56; root.scale.setScalar(1.45); scene.add(root);
    const contactMat = new THREE.MeshBasicMaterial({ map: createShadowTex(), transparent: true, opacity: pal0.shOp, depthWrite: false });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 3.05), contactMat); shadow.rotation.x = -Math.PI/2; shadow.position.y = 0.009; root.add(shadow);
    const bodyGroup = new THREE.Group(); root.add(bodyGroup);

    function buildWheel(zPos, isFront) {
      const wg = new THREE.Group(); wg.position.set(0, 0.36, zPos); root.add(wg);
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.105, 16, 36), matTire); t.rotation.y = Math.PI/2; t.scale.set(1,1,1.04); t.castShadow = true; t.receiveShadow = true; wg.add(t);
      addCyl(wg, 0.356, 0.356, 0.08, 28, matTire, 0,0,0, 0,0,Math.PI/2);
      addCyl(wg, 0.205, 0.205, 0.13, 24, matAlloy, 0,0,0, 0,0,Math.PI/2);
      addCyl(wg, 0.175, 0.175, 0.142, 20, matDark, 0,0,0, 0,0,Math.PI/2);
      for (let i=0;i<5;i++) { const a=(i/5)*Math.PI*2; const sp=addBox(wg,0.16,0.185,0.048,matAlloy,0,0,0,0.008,false); sp.position.set(0,Math.cos(a)*0.092,Math.sin(a)*0.092); sp.rotation.x=a; }
      addCyl(wg, 0.072, 0.072, 0.20, 16, matDark, 0,0,0, 0,0,Math.PI/2);
      addCyl(wg, 0.04, 0.04, 0.245, 12, matChrome, 0,0,0, 0,0,Math.PI/2);
      if (isFront) addCyl(wg, 0.145, 0.145, 0.016, 20, matChrome, -0.095,0,0, 0,0,Math.PI/2,false);
      return wg;
    }
    const frontWheel = buildWheel(0.86, true), rearWheel = buildWheel(-0.82, false);

    [-0.145, 0.145].forEach(x => { addCyl(bodyGroup,0.036,0.036,0.56,12,matDark,x,0.60,0.77,-0.27,0,0); addCyl(bodyGroup,0.025,0.025,0.26,10,matChrome,x,0.86,0.70,-0.27,0,0); });
    addBox(bodyGroup,0.055,0.10,0.08,matCoral,-0.11,0.44,0.76,0.012);
    const ff = addBox(bodyGroup,0.30,0.13,0.58,matCream,0,0.76,0.88,0.055); ff.rotation.x=0.08;
    const ft = addBox(bodyGroup,0.29,0.18,0.14,matCream,0,0.65,0.61,0.04); ft.rotation.x=-0.35;
    addBox(bodyGroup,0.12,0.045,0.38,matCoral,0,0.818,0.88,0.014);
    const apL = addBox(bodyGroup,0.62,0.66,0.36,matCream,0,0.76,0.58,0.075); apL.rotation.x=-0.24;
    const apU = addBox(bodyGroup,0.58,0.50,0.34,matCream,0,1.13,0.50,0.075); apU.rotation.x=-0.26;
    const sb = addBox(bodyGroup,0.54,0.86,0.12,matDark,0,0.88,0.37,0.03); sb.rotation.x=-0.24;
    addBox(bodyGroup,0.44,0.22,0.06,matDark,0,0.84,0.32,0.02); addBox(bodyGroup,0.07,0.08,0.06,matCoral,0,1.00,0.33,0.015);
    const tie = addBox(bodyGroup,0.18,0.28,0.06,matCoral,0,1.14,0.69,0.018); tie.rotation.x=-0.26;

    const hl = new THREE.Group(); hl.position.set(0,0.96,0.775); hl.rotation.x=-0.14; bodyGroup.add(hl);
    addCyl(hl,0.195,0.21,0.13,24,matCream,0,0,-0.02,Math.PI/2,0,0);
    const bz = new THREE.Mesh(new THREE.TorusGeometry(0.165,0.024,12,28),matChrome); bz.position.set(0,0,0.04); hl.add(bz);
    addCyl(hl,0.155,0.155,0.045,24,headlightMat,0,0,0.035,Math.PI/2,0,0,false);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9b5, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.75,2.35,20,1,true), beamMat); beam.position.set(0,0.80,1.98); beam.rotation.x=Math.PI/2+0.14; bodyGroup.add(beam);
    const headSpot = new THREE.PointLight(0xffdf9e, 0.9, 7.5, 2); headSpot.position.set(0,0.95,1.15); bodyGroup.add(headSpot);
    [-0.25,0.25].forEach(x => { const b=addBox(bodyGroup,0.095,0.16,0.06,matAmber,x,0.96,0.72,0.022,false); b.rotation.x=-0.24; });

    addBox(bodyGroup,0.56,0.10,0.90,matDark,0,0.36,0.06,0.028);
    for (let i=-2;i<=2;i++) addBox(bodyGroup,0.045,0.018,0.62,matAlloy,i*0.1,0.415,0.04,0.004,false);
    [-0.29,0.29].forEach(x => { addBox(bodyGroup,0.08,0.13,0.92,matCream,x,0.34,0.06,0.028); addBox(bodyGroup,0.09,0.042,0.74,matCoral,x,0.34,0.05,0.01); });
    const fp = addBox(bodyGroup,0.56,0.46,0.48,matCream,0,0.64,-0.22,0.075); fp.rotation.x=0.08;
    addBox(bodyGroup,0.72,0.48,0.88,matCream,0,0.69,-0.66,0.115);
    const tc = addBox(bodyGroup,0.60,0.26,0.48,matCream,0,0.82,-0.84,0.085); tc.rotation.x=-0.18;
    [-0.36,0.36].forEach(x => { const st=addBox(bodyGroup,0.055,0.22,0.62,matCoral,x,0.70,-0.66,0.028); st.rotation.x=-0.06; addBox(bodyGroup,0.062,0.045,0.34,matChrome,x,0.71,-0.64,0.01); });
    const mg = addBox(bodyGroup,0.30,0.34,0.14,matDark,0,0.46,-1.16,0.032); mg.rotation.x=0.28;
    const pl = addBox(bodyGroup,0.30,0.14,0.028,plateMat,0,0.48,-1.24,0.006,false); pl.rotation.x=0.28;
    addCyl(bodyGroup,0.125,0.135,0.08,20,matChrome,0,0.74,-1.11,Math.PI/2,0,0);
    addCyl(bodyGroup,0.105,0.105,0.05,20,taillightMat,0,0.74,-1.135,Math.PI/2,0,0,false);
    [-0.22,0.22].forEach(x => addBox(bodyGroup,0.10,0.08,0.05,matAmber,x,0.72,-1.10,0.018,false));

    addBox(bodyGroup,0.46,0.13,0.86,matLeather,0,0.96,-0.52,0.058);
    addBox(bodyGroup,0.49,0.065,0.44,matLeatherDark,0,0.94,-0.34,0.028);
    addBox(bodyGroup,0.48,0.06,0.40,matLeather,0,0.985,-0.74,0.026);
    addBox(bodyGroup,0.495,0.022,0.04,matLeatherDark,0,0.99,-0.53,0.006);
    [-0.26,0.26].forEach(x => addCyl(bodyGroup,0.024,0.024,0.34,10,matChrome,x,0.98,-0.96,Math.PI/2-0.16,0,0));
    addCyl(bodyGroup,0.024,0.024,0.54,10,matChrome,0,0.955,-1.12,0,0,Math.PI/2);

    addCyl(bodyGroup,0.065,0.08,0.28,12,matCream,0,1.32,0.44,-0.22,0,0);
    addBox(bodyGroup,0.38,0.18,0.28,matCream,0,1.44,0.41,0.065);
    const sp = addBox(bodyGroup,0.26,0.15,0.03,speedoMat,0,1.48,0.295,0.012,false); sp.rotation.x=-0.38;
    [-1,1].forEach(s => {
      addCyl(bodyGroup,0.026,0.026,0.26,10,matChrome,s*0.26,1.43,0.38,0,s*0.22,Math.PI/2);
      addCyl(bodyGroup,0.034,0.034,0.16,10,matDark,s*0.40,1.43,0.35,0,s*0.22,Math.PI/2);
      addBox(bodyGroup,0.13,0.018,0.022,matChrome,s*0.38,1.41,0.425,0.005);
      addCyl(bodyGroup,0.012,0.012,0.26,8,matChrome,s*0.29,1.56,0.38,0,0,-s*0.24);
      addCyl(bodyGroup,0.095,0.095,0.032,18,matChrome,s*0.33,1.69,0.38,Math.PI/2,0,s*0.18);
      addCyl(bodyGroup,0.078,0.078,0.038,18,matGlass,s*0.33,1.69,0.378,Math.PI/2,0,s*0.18,false);
    });
    addBox(bodyGroup,0.16,0.22,0.62,matDark,0.19,0.36,-0.58,0.04);
    addCyl(bodyGroup,0.10,0.10,0.175,16,matAlloy,0.19,0.36,-0.82,0,0,Math.PI/2);
    addCyl(bodyGroup,0.085,0.085,0.175,16,matAlloy,0.19,0.36,-0.34,0,0,Math.PI/2);
    addBox(bodyGroup,0.06,0.03,0.16,matChrome,0.29,0.39,-0.44,0.006);
    addCyl(bodyGroup,0.082,0.095,0.64,14,matDark,-0.25,0.34,-0.78,Math.PI/2-0.12,0,0);
    const hs = addBox(bodyGroup,0.03,0.115,0.42,matChrome,-0.335,0.35,-0.78,0.014); hs.rotation.x=-0.12;
    addCyl(bodyGroup,0.032,0.032,0.34,8,matAlloy,-0.22,0.27,-0.40,Math.PI/2+0.16,0,0);
    [-0.31,0.31].forEach(x => addBox(bodyGroup,0.08,0.04,0.14,matAlloy,x,0.44,-0.34,0.01));
    [-0.18,0.18].forEach(x => addCyl(bodyGroup,0.018,0.022,0.31,8,matDark,x,0.15,-0.18,0.12,0,0));
    addBox(bodyGroup,0.40,0.026,0.06,matDark,0,0.013,-0.16,0.006);

    let running = false, lampForce = false, camReset = false, elapsed = 0, last = performance.now();
    const runBtn = document.getElementById('runBtn'), lampBtn = document.getElementById('lampBtn');
    runBtn.addEventListener('click', () => { running = !running; runBtn.classList.toggle('active', running); runBtn.textContent = running ? 'Roda: Jalan' : 'Roda: Parkir'; });
    lampBtn.addEventListener('click', () => { lampForce = !lampForce; lampBtn.classList.toggle('active', lampForce); lampBtn.textContent = lampForce ? 'Lampu: Nyala' : 'Lampu: Otomatis'; });
    document.getElementById('resetBtn').addEventListener('click', () => { camReset = true; });
    document.getElementById('themeBtn').addEventListener('click', () => {
      currentTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.classList.toggle('dark', currentTheme === 'dark');
      const p = THEMES[currentTheme]; scene.remove(grid); grid.geometry.dispose(); grid.material.dispose();
      grid = new THREE.GridHelper(28, 28, p.gridMain, p.gridSub); grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = currentTheme === 'light' ? 0.72 : 0.65; scene.add(grid);
    });
    controls.addEventListener('start', () => { camReset = false; });

    const tmpC = new THREE.Color(), damp = THREE.MathUtils.damp;
    function animate() {
      requestAnimationFrame(animate);
      const now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; elapsed += dt;
      const p = THEMES[currentTheme], tk = 1 - Math.exp(-6.5 * dt);
      scene.background.lerp(tmpC.setHex(p.bg), tk); scene.fog.color.lerp(tmpC.setHex(p.fog), tk);
      floorMat.color.lerp(tmpC.setHex(p.floor), tk); hemi.color.lerp(tmpC.setHex(p.hemiSky), tk); hemi.groundColor.lerp(tmpC.setHex(p.hemiGnd), tk);
      hemi.intensity = damp(hemi.intensity, p.hemiInt, 6.5, dt); keyLight.intensity = damp(keyLight.intensity, p.keyInt, 6.5, dt);
      contactMat.opacity = damp(contactMat.opacity, p.shOp, 6.5, dt);
      const lit = lampForce || currentTheme === 'dark' || running;
      headlightMat.emissiveIntensity = damp(headlightMat.emissiveIntensity, lit ? 1.85 : 0.65, 6, dt);
      taillightMat.emissiveIntensity = damp(taillightMat.emissiveIntensity, lit ? 1.65 : 0.65, 6, dt);
      beam.visible = lit; beamMat.opacity = damp(beamMat.opacity, currentTheme === 'dark' || lampForce ? 0.14 : 0.04, 6, dt);
      headSpot.intensity = damp(headSpot.intensity, lit ? 2.2 : 0.5, 6, dt);
      if (running) { frontWheel.rotation.x += dt * 6.2; rearWheel.rotation.x += dt * 6.2; }
      bodyGroup.position.y = running ? Math.sin(elapsed * 36) * 0.0055 : Math.sin(elapsed * 16) * 0.0012;
      if (camReset) { camera.position.lerp(defaultPos, tk); controls.target.lerp(defaultTarget, tk); if (camera.position.distanceTo(defaultPos) < 0.015) { camera.position.copy(defaultPos); controls.target.copy(defaultTarget); camReset = false; } }
      controls.update(); renderer.render(scene, camera);
    }
    animate();
    window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
  </script>
</body>
</html>`;
}

export function buildCarHtml(): string {
  const swatchesJson = JSON.stringify(CAR_COLORS);
  const swatchButtons = CAR_COLORS.map(
    (c, idx) =>
      `<button class="swatch${idx === 0 ? ' active' : ''}" type="button" data-hex="${c.hex}" data-label="${c.label}" aria-label="Warna ${c.label}" title="${c.label}" style="background:${c.hex}"></button>`,
  ).join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Mobil Voxel 3D — Ganti Warna</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #eaeff2; --surface: #ffffff; --surface-muted: #f1f4f6;
      --border: rgba(15, 23, 42, 0.12); --text: #0f172a; --text-muted: #52616e;
      --accent: #d96b43; --accent-text: #ffffff; --ring: #0f172a; --shadow: 0 10px 30px rgba(15, 23, 42, 0.1);
    }
    html.dark {
      --bg: #14181f; --surface: #1c222c; --surface-muted: #262e3a;
      --border: rgba(255, 255, 255, 0.12); --text: #f1f5f9; --text-muted: #9aa7b6;
      --accent: #d96b43; --accent-text: #ffffff; --ring: #ffffff; --shadow: 0 12px 34px rgba(0, 0, 0, 0.42);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: var(--bg); color: var(--text); font-family: "Plus Jakarta Sans", system-ui, sans-serif; }
    #app { position: fixed; inset: 0; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }
    .topbar { position: fixed; top: 0; left: 0; right: 0; z-index: 30; background: var(--surface); border-bottom: 1px solid var(--border); padding-top: env(safe-area-inset-top); }
    .topbar-inner { height: 48px; max-width: 1440px; margin: 0 auto; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .topbar h1 { margin: 0; font-size: 14px; font-weight: 700; letter-spacing: -0.02em; }
    .top-actions { display: flex; gap: 6px; }
    .icon-btn { width: 36px; height: 36px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
    .dock-wrap { position: fixed; left: 0; right: 0; bottom: max(14px, env(safe-area-inset-bottom)); z-index: 20; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 0 12px; pointer-events: none; }
    .dock { pointer-events: auto; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 8px 12px; box-shadow: var(--shadow); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center; }
    .swatch-bar { pointer-events: auto; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 8px 12px; box-shadow: var(--shadow); display: flex; align-items: center; gap: 10px; }
    .swatch-label { font-size: 12px; font-weight: 500; color: var(--text-muted); white-space: nowrap; }
    .swatch-name { font-size: 12px; font-weight: 600; color: var(--text); white-space: nowrap; min-width: 88px; }
    .swatches { display: flex; align-items: center; gap: 8px; }
    .swatch { width: 26px; height: 26px; border-radius: 999px; border: 1px solid rgba(15, 23, 42, 0.22); cursor: pointer; padding: 0; transition: box-shadow 0.15s ease; }
    html.dark .swatch { border-color: rgba(255, 255, 255, 0.28); }
    .swatch.active { border-color: var(--ring); box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--accent); }
    .divider { width: 1px; height: 18px; background: var(--border); }
    .btn { appearance: none; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); font-family: inherit; font-size: 12px; font-weight: 600; height: 36px; padding: 0 14px; border-radius: 10px; cursor: pointer; white-space: nowrap; }
    .btn.active { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
    @media (max-width: 480px) { .swatch-name, .divider { display: none; } }
    @media (min-width: 720px) { .topbar-inner { height: 56px; padding: 0 20px; } .topbar h1 { font-size: 16px; } }
  </style>
  <script type="importmap">
    { "imports": { "three": "https://unpkg.com/three@0.170.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/" } }
  </script>
</head>
<body>
  <div id="app"></div>
  <header class="topbar">
    <div class="topbar-inner">
      <h1>Mobil Voxel</h1>
      <div class="top-actions">
        <button class="icon-btn" id="themeBtn" title="Ganti Tema" aria-label="Ganti Tema">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
        </button>
        <button class="icon-btn" id="resetBtn" title="Reset Kamera" aria-label="Reset Kamera">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
      </div>
    </div>
  </header>
  <div class="dock-wrap">
    <div class="swatch-bar" role="group" aria-label="Pilih warna cat mobil">
      <span class="swatch-label">Warna</span>
      <div class="swatches" id="swatchList">${swatchButtons}</div>
      <div class="divider"></div>
      <span class="swatch-name" id="colorName">${CAR_COLORS[0].label}</span>
    </div>
    <div class="dock">
      <button class="btn" id="runBtn" type="button">Roda: Parkir</button>
      <button class="btn" id="lampBtn" type="button">Lampu: Otomatis</button>
    </div>
  </div>
  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
    import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

    const PALETTE = ${swatchesJson};
    const THEMES = {
      light: { bg: 0xeaeff2, fog: 0xeaeff2, floor: 0xe4e9ed, gridMain: 0x9aa9b4, gridSub: 0xcfd7de, hemiSky: 0xeef5fc, hemiGnd: 0xc9bdae, hemiInt: 1.05, keyCol: 0xfff3e0, keyInt: 2.15, fillCol: 0xcfe2f5, fillInt: 0.75, rimCol: 0xffffff, rimInt: 0.85, shOp: 0.34 },
      dark:  { bg: 0x14181f, fog: 0x14181f, floor: 0x1a1f28, gridMain: 0x3b4858, gridSub: 0x242c38, hemiSky: 0x7ea0c4, hemiGnd: 0x241f1c, hemiInt: 0.68, keyCol: 0xffe6c4, keyInt: 2.0,  fillCol: 0x6ea0cf, fillInt: 0.55, rimCol: 0xaad4e6, rimInt: 1.15, shOp: 0.55 },
    };

    function createShadowTex() {
      const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(s/2, s/2, s*0.08, s/2, s/2, s*0.48);
      g.addColorStop(0, 'rgba(12,18,24,0.85)'); g.addColorStop(0.5, 'rgba(12,18,24,0.35)'); g.addColorStop(1, 'rgba(12,18,24,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    function createPlateTex(aniso) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 96;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#181c22'; ctx.fillRect(0,0,256,96);
      ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 6; ctx.strokeRect(8,8,240,80);
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 38px "Plus Jakarta Sans", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('B 1824 BZN', 128, 40);
      ctx.font = '600 18px "JetBrains Mono", monospace'; ctx.fillStyle = '#cbd5e1'; ctx.fillText('11 · 29', 128, 74);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(renderer.domElement);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let currentTheme = 'light', pal0 = THEMES.light;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(pal0.bg); scene.fog = new THREE.Fog(pal0.fog, 28, 72);
    const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 80);
    const defaultPos = new THREE.Vector3(10.8, 5.1, 14.2), defaultTarget = new THREE.Vector3(0, 1.88, 0);
    camera.position.copy(defaultPos);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget); controls.enableDamping = true; controls.dampingFactor = 0.065; controls.enablePan = false;
    controls.minDistance = 6.0; controls.maxDistance = 30.0; controls.minPolarAngle = 0.18; controls.maxPolarAngle = Math.PI * 0.495; controls.update();

    const hemi = new THREE.HemisphereLight(pal0.hemiSky, pal0.hemiGnd, pal0.hemiInt); scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(pal0.keyCol, pal0.keyInt);
    keyLight.position.set(8.2, 12.5, 9.0); keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -12.5; keyLight.shadow.camera.right = 12.5; keyLight.shadow.camera.top = 10.5; keyLight.shadow.camera.bottom = -8.0;
    keyLight.shadow.bias = -0.0005; keyLight.shadow.normalBias = 0.025; scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(pal0.fillCol, pal0.fillInt); fillLight.position.set(-5.2, 3.6, 3.2); scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(pal0.rimCol, pal0.rimInt); rimLight.position.set(-2.5, 5.2, -5.8); scene.add(rimLight);

    const floorMat = new THREE.MeshStandardMaterial({ color: pal0.floor, roughness: 0.94 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(58, 64), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    let grid = new THREE.GridHelper(52, 52, pal0.gridMain, pal0.gridSub); grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = 0.72; scene.add(grid);

    const addBox = (p, w, h, d, mat, x=0, y=0, z=0, r=0, cs=true) => {
      const m = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = cs; m.receiveShadow = true; p.add(m); return m;
    };
    const addCyl = (p, rt, rb, h, seg, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0, cs=true) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = cs; m.receiveShadow = true; p.add(m); return m;
    };

    const targetColor = new THREE.Color(PALETTE[0].hex);
    const paintMat = new THREE.MeshPhysicalMaterial({ color: targetColor.clone(), roughness: 0.22, metalness: 0.24, clearcoat: 0.92, clearcoatRoughness: 0.1 });
    const matTrimDark = new THREE.MeshStandardMaterial({ color: 0x252a32, roughness: 0.84 });
    const matTire = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.92 });
    const matChrome = new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.16, metalness: 0.92 });
    const matAlloy = new THREE.MeshStandardMaterial({ color: 0xc2c9d2, roughness: 0.24, metalness: 0.84 });
    const matGlass = new THREE.MeshPhysicalMaterial({ color: 0x22303c, roughness: 0.08, metalness: 0.35, clearcoat: 1.0, clearcoatRoughness: 0.05 });
    const matAmber = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.22, roughness: 0.22 });
    const headlightMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xffe4a3, emissiveIntensity: 0.65, roughness: 0.14 });
    const taillightMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xb91c1c, emissiveIntensity: 0.65, roughness: 0.2 });
    const plateMat = new THREE.MeshStandardMaterial({ map: createPlateTex(maxAniso), roughness: 0.45, metalness: 0.15 });
    const matCaliper = new THREE.MeshStandardMaterial({ color: 0xc94c38, roughness: 0.42, metalness: 0.2 });

    const root = new THREE.Group(); root.rotation.y = 0.52; root.scale.setScalar(2.35); scene.add(root);
    const contactMat = new THREE.MeshBasicMaterial({ map: createShadowTex(), transparent: true, opacity: pal0.shOp, depthWrite: false });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 5.15), contactMat);
    contactShadow.rotation.x = -Math.PI / 2; contactShadow.position.y = 0.008; root.add(contactShadow);
    const bodyGroup = new THREE.Group(); root.add(bodyGroup);

    const wheels = [];
    const wheelCoords = [[-0.90, 1.32, true], [0.90, 1.32, true], [-0.90, -1.30, false], [0.90, -1.30, false]];
    wheelCoords.forEach(([wx, wz, isFront]) => {
      const wg = new THREE.Group(); wg.position.set(wx, 0.38, wz); root.add(wg);
      const s = wx < 0 ? -1 : 1;
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.115, 16, 36), matTire);
      tire.rotation.y = Math.PI / 2; tire.scale.set(1, 1, 1.18); tire.castShadow = true; tire.receiveShadow = true; wg.add(tire);
      addCyl(wg, 0.376, 0.376, 0.18, 28, matTire, 0, 0, 0, 0, 0, Math.PI / 2);
      addCyl(wg, 0.225, 0.225, 0.22, 24, matAlloy, 0, 0, 0, 0, 0, Math.PI / 2);
      addCyl(wg, 0.195, 0.195, 0.232, 20, matTrimDark, 0, 0, 0, 0, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sp = addBox(wg, 0.045, 0.195, 0.056, matAlloy, s * 0.105, Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0.01, false);
        sp.rotation.x = a;
      }
      addCyl(wg, 0.068, 0.068, 0.255, 14, matChrome, 0, 0, 0, 0, 0, Math.PI / 2);
      if (isFront) addBox(bodyGroup, 0.06, 0.13, 0.09, matCaliper, wx - s * 0.06, 0.44, wz - 0.15, 0.012);
      wheels.push(wg);
    });

    addBox(bodyGroup, 1.72, 0.16, 4.18, matTrimDark, 0, 0.34, 0.02, 0.04);
    [-0.90, 0.90].forEach((x) => {
      addBox(bodyGroup, 0.14, 0.16, 1.98, matTrimDark, x, 0.34, 0.01, 0.03);
      addBox(bodyGroup, 0.155, 0.045, 1.82, matChrome, x, 0.35, 0.01, 0.01);
    });
    wheelCoords.forEach(([wx, wz]) => {
      const s = wx < 0 ? -1 : 1;
      addBox(bodyGroup, 0.16, 0.18, 0.92, matTrimDark, s * 0.90, 0.78, wz, 0.04);
      addBox(bodyGroup, 0.16, 0.32, 0.18, matTrimDark, s * 0.90, 0.56, wz + 0.42, 0.03);
      addBox(bodyGroup, 0.16, 0.32, 0.18, matTrimDark, s * 0.90, 0.56, wz - 0.42, 0.03);
    });

    addBox(bodyGroup, 1.86, 0.62, 4.24, paintMat, 0, 0.71, 0.02, 0.12);
    const hood = addBox(bodyGroup, 1.74, 0.20, 1.32, paintMat, 0, 0.98, 1.36, 0.07); hood.rotation.x = 0.07;
    [-0.945, 0.945].forEach((x) => {
      const s = x < 0 ? -1 : 1;
      addBox(bodyGroup, 0.035, 0.045, 3.30, paintMat, x, 0.87, 0.0, 0.012);
      addBox(bodyGroup, 0.045, 0.045, 0.20, matChrome, x, 0.89, 0.36, 0.012);
      addBox(bodyGroup, 0.045, 0.045, 0.20, matChrome, x, 0.89, -0.58, 0.012);
      addBox(bodyGroup, 0.09, 0.07, 0.12, matTrimDark, s * 0.96, 1.08, 0.68, 0.015);
      addBox(bodyGroup, 0.20, 0.14, 0.14, paintMat, s * 1.06, 1.11, 0.68, 0.04);
      addBox(bodyGroup, 0.15, 0.09, 0.03, matGlass, s * 1.06, 1.11, 0.605, 0.01, false);
    });

    addBox(bodyGroup, 1.60, 0.56, 2.28, matGlass, 0, 1.27, -0.34, 0.1);
    const ws = addBox(bodyGroup, 1.54, 0.62, 0.12, matGlass, 0, 1.26, 0.80, 0.03); ws.rotation.x = -0.54;
    const rg = addBox(bodyGroup, 1.52, 0.54, 0.12, matGlass, 0, 1.26, -1.52, 0.03); rg.rotation.x = 0.42;
    addBox(bodyGroup, 0.42, 0.03, 0.03, matTrimDark, -0.14, 1.14, -1.62, 0.008);
    [-0.808, 0.808].forEach((x) => {
      addBox(bodyGroup, 0.03, 0.52, 0.11, matTrimDark, x, 1.27, -0.22, 0.008);
      const a = addBox(bodyGroup, 0.09, 0.64, 0.10, paintMat, x, 1.26, 0.78, 0.025); a.rotation.x = -0.54;
      const c = addBox(bodyGroup, 0.12, 0.58, 0.28, paintMat, x, 1.26, -1.44, 0.035); c.rotation.x = 0.42;
    });
    addBox(bodyGroup, 1.64, 0.12, 2.18, paintMat, 0, 1.57, -0.44, 0.055);
    const sp = addBox(bodyGroup, 1.58, 0.08, 0.28, paintMat, 0, 1.59, -1.56, 0.03); sp.rotation.x = -0.14;
    [-0.64, 0.64].forEach((x) => addBox(bodyGroup, 0.06, 0.055, 1.66, matAlloy, x, 1.655, -0.48, 0.02));
    addBox(bodyGroup, 0.06, 0.13, 0.19, paintMat, 0, 1.67, -1.24, 0.02);

    addBox(bodyGroup, 1.88, 0.28, 0.20, matTrimDark, 0, 0.44, 2.08, 0.05);
    addBox(bodyGroup, 1.18, 0.08, 0.10, matAlloy, 0, 0.34, 2.15, 0.02);
    addBox(bodyGroup, 1.14, 0.22, 0.10, matTrimDark, 0, 0.72, 2.11, 0.03);
    addBox(bodyGroup, 1.04, 0.036, 0.04, matChrome, 0, 0.76, 2.16, 0.01);
    addBox(bodyGroup, 1.04, 0.036, 0.04, matChrome, 0, 0.68, 2.16, 0.01);
    addCyl(bodyGroup, 0.068, 0.068, 0.04, 16, matChrome, 0, 0.72, 2.168, Math.PI / 2, 0, 0);
    addBox(bodyGroup, 0.56, 0.20, 0.035, plateMat, 0, 0.46, 2.19, 0.008, false);
    [-0.68, 0.68].forEach((x) => {
      const s = x < 0 ? -1 : 1;
      addBox(bodyGroup, 0.38, 0.16, 0.12, headlightMat, x, 0.79, 2.10, 0.04, false);
      addBox(bodyGroup, 0.11, 0.12, 0.08, matAmber, x + s * 0.16, 0.79, 2.08, 0.02, false);
      addCyl(bodyGroup, 0.065, 0.065, 0.05, 16, headlightMat, x + s * 0.02, 0.45, 2.17, Math.PI / 2, 0, 0, false);
    });

    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9b5, transparent: true, opacity: 0.04, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.2, 20, 1, true), beamMat);
    beam.position.set(0, 0.62, 3.68); beam.rotation.x = Math.PI / 2 + 0.1; bodyGroup.add(beam);
    const headSpot = new THREE.PointLight(0xffdf9e, 0.9, 13.5, 2); headSpot.position.set(0, 0.85, 2.55); bodyGroup.add(headSpot);

    addBox(bodyGroup, 1.88, 0.26, 0.20, matTrimDark, 0, 0.44, -2.04, 0.05);
    addBox(bodyGroup, 1.24, 0.07, 0.09, matAlloy, 0, 0.34, -2.11, 0.02);
    addBox(bodyGroup, 1.72, 0.16, 0.08, matTrimDark, 0, 0.84, -2.08, 0.028);
    [-0.62, 0.62].forEach((x) => addBox(bodyGroup, 0.44, 0.12, 0.055, taillightMat, x, 0.84, -2.11, 0.022, false));
    addBox(bodyGroup, 0.72, 0.045, 0.045, taillightMat, 0, 0.84, -2.115, 0.01, false);
    [-0.70, 0.70].forEach((x) => addBox(bodyGroup, 0.22, 0.055, 0.04, matAmber, x, 0.48, -2.14, 0.012, false));
    addBox(bodyGroup, 0.56, 0.20, 0.035, plateMat, 0, 0.61, -2.125, 0.008, false);
    [-0.46, 0.46].forEach((x) => {
      addCyl(bodyGroup, 0.055, 0.055, 0.16, 14, matChrome, x, 0.32, -2.12, Math.PI / 2, 0, 0);
      addCyl(bodyGroup, 0.038, 0.038, 0.17, 12, matTrimDark, x, 0.32, -2.125, Math.PI / 2, 0, 0, false);
    });

    let running = false, lampForce = false, camReset = false, elapsed = 0, last = performance.now();
    const runBtn = document.getElementById('runBtn'), lampBtn = document.getElementById('lampBtn'), colorName = document.getElementById('colorName');
    const swatchBtns = Array.from(document.querySelectorAll('.swatch'));
    swatchBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        targetColor.set(btn.dataset.hex);
        colorName.textContent = btn.dataset.label;
        swatchBtns.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    runBtn.addEventListener('click', () => { running = !running; runBtn.classList.toggle('active', running); runBtn.textContent = running ? 'Roda: Jalan' : 'Roda: Parkir'; });
    lampBtn.addEventListener('click', () => { lampForce = !lampForce; lampBtn.classList.toggle('active', lampForce); lampBtn.textContent = lampForce ? 'Lampu: Nyala' : 'Lampu: Otomatis'; });
    document.getElementById('resetBtn').addEventListener('click', () => { camReset = true; });
    document.getElementById('themeBtn').addEventListener('click', () => {
      currentTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.classList.toggle('dark', currentTheme === 'dark');
      const p = THEMES[currentTheme]; scene.remove(grid); grid.geometry.dispose(); grid.material.dispose();
      grid = new THREE.GridHelper(52, 52, p.gridMain, p.gridSub); grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = currentTheme === 'light' ? 0.72 : 0.65; scene.add(grid);
    });
    controls.addEventListener('start', () => { camReset = false; });

    const tmpC = new THREE.Color(), damp = THREE.MathUtils.damp;
    function animate() {
      requestAnimationFrame(animate);
      const now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; elapsed += dt;
      const p = THEMES[currentTheme], tk = 1 - Math.exp(-6.5 * dt);
      paintMat.color.lerp(targetColor, tk);
      scene.background.lerp(tmpC.setHex(p.bg), tk); scene.fog.color.lerp(tmpC.setHex(p.fog), tk);
      floorMat.color.lerp(tmpC.setHex(p.floor), tk); hemi.color.lerp(tmpC.setHex(p.hemiSky), tk); hemi.groundColor.lerp(tmpC.setHex(p.hemiGnd), tk);
      hemi.intensity = damp(hemi.intensity, p.hemiInt, 6.5, dt); keyLight.intensity = damp(keyLight.intensity, p.keyInt, 6.5, dt);
      contactMat.opacity = damp(contactMat.opacity, p.shOp, 6.5, dt);
      const lit = lampForce || currentTheme === 'dark' || running;
      headlightMat.emissiveIntensity = damp(headlightMat.emissiveIntensity, lit ? 1.85 : 0.65, 6, dt);
      taillightMat.emissiveIntensity = damp(taillightMat.emissiveIntensity, lit ? 1.65 : 0.65, 6, dt);
      beam.visible = lit; beamMat.opacity = damp(beamMat.opacity, currentTheme === 'dark' || lampForce ? 0.14 : 0.04, 6, dt);
      headSpot.intensity = damp(headSpot.intensity, lit ? 2.4 : 0.55, 6, dt);
      if (running) { wheels.forEach((w) => { w.rotation.x += dt * 5.8; }); }
      bodyGroup.position.y = running ? Math.sin(elapsed * 34) * 0.006 : Math.sin(elapsed * 14) * 0.0014;
      if (camReset) { camera.position.lerp(defaultPos, tk); controls.target.lerp(defaultTarget, tk); if (camera.position.distanceTo(defaultPos) < 0.015) { camera.position.copy(defaultPos); controls.target.copy(defaultTarget); camReset = false; } }
      controls.update(); renderer.render(scene, camera);
    }
    animate();
    window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
  </script>
</body>
</html>`;
}

const LUXURY_HOUSE_BUILDER_JS = `
    function buildLuxuryHouseInline(parent, aniso, baseY) {
      const randM = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      const mkTex = (fn, repX=1, repY=1) => {
        const c = document.createElement('canvas'); c.width = c.height = 256; fn(c.getContext('2d'));
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        if (repX !== 1 || repY !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY); }
        t.anisotropy = aniso; return t;
      };
      const texTrav = mkTex((ctx) => {
        ctx.fillStyle = '#ddd4c4'; ctx.fillRect(0,0,256,256); const r = randM(3191);
        for (let row=0; row<8; row++) { const off=(row%2)*32; for (let x=-32; x<256; x+=64) { const sh=((r()-0.5)*18)|0; ctx.fillStyle='rgb('+(216+sh)+','+(207+sh)+','+(192+sh)+')'; ctx.fillRect(x+off+1,row*32+1,62,30); } }
      }, 2, 2);
      const texDarkR = mkTex((ctx) => {
        ctx.fillStyle = '#2b313a'; ctx.fillRect(0,0,256,256); const r = randM(7309);
        for (let row=0; row<10; row++) { const off=(row%2)*16; for (let col=-1; col<=8; col++) { const v=(42+r()*14)|0; ctx.fillStyle='rgb('+v+','+(v+5)+','+(v+12)+')'; ctx.fillRect(col*32+off+1,row*25.6+1,30,22.6); } }
      }, 4, 3);
      const texPlaza = mkTex((ctx) => {
        ctx.fillStyle = '#c8c3ba'; ctx.fillRect(0,0,256,256); const r = randM(4099);
        for (let y=0; y<256; y+=64) for (let x=0; x<256; x+=64) { const d=((r()-0.5)*14)|0; ctx.fillStyle='rgb('+(202+d)+','+(197+d)+','+(188+d)+')'; ctx.fillRect(x+2,y+2,60,60); }
      }, 5, 4);
      const texPool = mkTex((ctx) => {
        ctx.fillStyle = '#36b5cc'; ctx.fillRect(0,0,256,256); const r = randM(991);
        for (let i=0; i<65; i++) { ctx.strokeStyle='rgba(215,250,255,'+(0.14+r()*0.22).toFixed(2)+')'; ctx.lineWidth=2+r()*2; ctx.beginPath(); ctx.arc(r()*256,r()*256,10+r()*24,0,Math.PI*1.4); ctx.stroke(); }
      }, 2, 3);
      const addB = (p,w,h,d,m,x=0,y=0,z=0,r=0,cs=true) => { const o = new THREE.Mesh(r>0?new RoundedBoxGeometry(w,h,d,2,r):new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); o.castShadow=cs; o.receiveShadow=true; p.add(o); return o; };
      const addC = (p,rt,rb,h,seg,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,cs=true) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m); o.position.set(x,y,z); o.rotation.set(rx,ry,rz); o.castShadow=cs; o.receiveShadow=true; p.add(o); return o; };
      const g = new THREE.Group(); g.position.set(0, baseY, 0); parent.add(g);
      const mCream = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.86 });
      const mWhite = new THREE.MeshStandardMaterial({ color: 0xf9f7f2, roughness: 0.82 });
      const mTrav = new THREE.MeshStandardMaterial({ map: texTrav, roughness: 0.78, metalness: 0.04 });
      const mMarble = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.42, metalness: 0.06 });
      const mPlaza = new THREE.MeshStandardMaterial({ map: texPlaza, roughness: 0.85 });
      const mSlate = new THREE.MeshStandardMaterial({ color: 0x454c56, roughness: 0.84, metalness: 0.08 });
      const mChar = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.48, metalness: 0.55 });
      const mRoof = new THREE.MeshStandardMaterial({ map: texDarkR, roughness: 0.72, metalness: 0.1 });
      const mTeak = new THREE.MeshStandardMaterial({ color: 0x8a5836, roughness: 0.72 });
      const mWalnut = new THREE.MeshStandardMaterial({ color: 0x57341e, roughness: 0.62 });
      const mBrass = new THREE.MeshStandardMaterial({ color: 0xd9b061, roughness: 0.28, metalness: 0.86 });
      const mLawn = new THREE.MeshStandardMaterial({ color: 0x5f8f4b, roughness: 0.94 });
      const mLeaf = new THREE.MeshStandardMaterial({ color: 0x44753a, roughness: 0.9 });
      const mLeafL = new THREE.MeshStandardMaterial({ color: 0x679a50, roughness: 0.88 });
      const mGlass = new THREE.MeshPhysicalMaterial({ color: 0xd9eef5, transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide });
      const mWin = new THREE.MeshStandardMaterial({ color: 0x273645, emissive: 0xffce82, emissiveIntensity: 0.14, roughness: 0.18, metalness: 0.35 });
      const mLamp = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffcc70, emissiveIntensity: 0.38, roughness: 0.2 });
      const mPool = new THREE.MeshPhysicalMaterial({ map: texPool, color: 0x42c2d9, roughness: 0.1, transparent: true, opacity: 0.86, clearcoat: 0.95 });
      const mPoolT = new THREE.MeshStandardMaterial({ color: 0x246b82, roughness: 0.45 });

      addB(g,23,0.14,19.5,mPlaza,0,0.07,0.25,0.02,false);
      addB(g,5,0.06,4.4,mLawn,-8.8,0.16,7.2,0.02,false); addB(g,4.4,0.06,4.4,mLawn,0.8,0.16,7.2,0.02,false); addB(g,2.2,0.06,12.6,mLawn,10.2,0.16,-2.5,0.02,false);
      addB(g,5.8,0.04,14.2,mSlate,5.7,0.15,2.7,0.01,false);
      for (let i=0; i<4; i++) addB(g,2.2,0.045,0.95,mMarble,-1.7,0.16,8.8-i*1.15,0.02,false);
      addB(g,9.4,0.24,8.6,mSlate,-1.7,0.26,-1.9,0.02); addB(g,9,4.05,8.2,mCream,-1.7,2.38,-1.9,0.03);
      addB(g,4.2,4.05,0.24,mTrav,-1.7,2.38,2.22,0.02); addB(g,9.08,0.85,8.28,mTrav,-1.7,0.8,-1.9,0.02);
      addB(g,5,0.28,2.6,mMarble,-1.7,0.28,3.4,0.02); addB(g,3.8,0.16,0.55,mMarble,-1.7,0.22,4.85,0.02); addB(g,4.2,0.1,0.55,mSlate,-1.7,0.15,5.3,0.01);
      [-3.95,0.55].forEach((px) => { addB(g,0.64,0.3,0.64,mSlate,px,0.55,3.85,0.02); addB(g,0.52,7.6,0.52,mTrav,px,4.45,3.85,0.02); addB(g,0.14,0.32,0.16,mLamp,px+(px<-1?0.28:-0.28),2.4,3.85,0.02,false); });
      addB(g,2.85,3.92,0.18,mChar,-1.7,2.36,2.26,0.02);
      [-0.62,0.62].forEach((dx) => { addB(g,1.15,3.74,0.12,mWalnut,-1.7+dx,2.3,2.34,0.02); addB(g,0.22,2.9,0.14,mWin,-1.7+dx*1.1,2.45,2.35,0.01,false); addB(g,0.06,0.85,0.08,mBrass,-1.7+dx*0.22,2.05,2.44,0.01,false); });
      const addWin = (wx,wy,wz,w,h,ry=0) => { const wg=new THREE.Group(); wg.position.set(wx,wy,wz); wg.rotation.y=ry; g.add(wg); addB(wg,w,h,0.16,mChar,0,0,0,0.02); addB(wg,w-0.22,h-0.22,0.1,mWin,0,0,0.04,0.01,false); addB(wg,0.08,h-0.18,0.12,mChar,0,0,0.05,0.01); };
      addWin(-5.05,2.38,2.22,1.95,2.95); addWin(1.65,2.38,2.22,1.95,2.95); addWin(-6.2,2.35,-0.4,3.6,3.3,-Math.PI/2); addWin(-6.2,2.35,-4,2.2,2.5,-Math.PI/2); addWin(2.8,2.4,-1.8,2.6,2.6,Math.PI/2); addWin(-1.7,2.4,-6,4.4,2.6,Math.PI);
      addB(g,6.2,0.28,9.2,mChar,5.7,4.42,-0.3,0.03); addB(g,5.8,0.1,8.8,mTeak,5.7,4.26,-0.3,0.01);
      [-4.4,3.8].forEach((cz) => addB(g,0.3,4.2,0.3,mChar,8.45,2.2,cz,0.02));
      [-2.2,1.6].forEach((cz) => addB(g,0.9,0.06,0.9,mLamp,5.7,4.2,cz,0.01,false));
      addB(g,11.4,0.32,10,mWhite,-1.1,4.48,-0.9,0.03); addB(g,10.8,3.72,8.2,mWhite,-1.2,6.5,-1.8,0.03); addB(g,3.4,3.72,8.28,mTrav,2.5,6.5,-1.8,0.02);
      addWin(-2.2,6.32,2.32,4.6,2.85); addWin(2.5,6.45,2.32,2.2,2.35); addWin(-6.6,6.45,-1.8,3.6,2.45,-Math.PI/2); addWin(4.2,6.45,-1.8,3.2,2.45,Math.PI/2); addWin(-1.2,6.45,-5.9,5.2,2.45,Math.PI);
      for (let i=0; i<6; i++) addB(g,0.14,3.5,0.32,mTeak,-6.25+i*0.28,6.45,2.45,0.01);
      for (let i=0; i<5; i++) addB(g,0.14,3.5,0.32,mTeak,0.65+i*0.26,6.45,2.45,0.01);
      const gf = new THREE.Mesh(new THREE.BoxGeometry(10.8,1.05,0.06), mGlass); gf.position.set(-1.1,5.18,4.02); g.add(gf);
      addB(g,11,0.1,0.14,mChar,-1.1,5.72,4.02,0.02);
      [-6.5,-3.95,0.55,4.35].forEach((bx) => addB(g,0.12,1.12,0.12,mChar,bx,5.18,4.02,0.01));
      [-6.5,4.35].forEach((sx) => { const gs=new THREE.Mesh(new THREE.BoxGeometry(0.06,1.05,1.75), mGlass); gs.position.set(sx,5.18,3.15); g.add(gs); addB(g,0.14,0.1,1.85,mChar,sx,5.72,3.15,0.02); });
      addB(g,2.2,0.45,0.46,mSlate,-5.1,4.86,3.45,0.02); addB(g,1.9,0.35,0.32,mLeafL,-5.1,5.2,3.45,0.08,false);
      addB(g,0.95,0.48,0.95,mTeak,2.3,4.86,3.25,0.04); addB(g,0.8,0.18,0.8,mWhite,2.3,5.14,3.25,0.03);
      addB(g,12.8,0.24,11.4,mWhite,-1.2,8.46,-0.9,0.02); addB(g,12.4,0.14,11,mTeak,-1.2,8.34,-0.9,0.01);
      const rc = new THREE.Mesh(new THREE.ConeGeometry(8.5,2.35,4), mRoof); rc.position.set(-1.2,9.68,-0.9); rc.rotation.y=Math.PI/4; rc.scale.set(1.12,1,0.98); rc.castShadow=rc.receiveShadow=true; g.add(rc);
      addB(g,2.8,0.14,0.24,mChar,-1.2,10.82,-0.9,0.02);
      addB(g,4.6,0.18,8.6,mMarble,-8.5,0.2,-0.5,0.02); addB(g,3.8,0.14,7.6,mPoolT,-8.5,0.22,-0.5,0.01,false); addB(g,3.6,0.08,7.4,mPool,-8.5,0.27,-0.5,0.01,false);
      addB(g,4.6,0.12,2.4,mTeak,-8.5,0.2,4.8,0.02);
      [-9.4,-7.7].forEach((lx) => { addB(g,0.82,0.18,1.95,mWhite,lx,0.36,4.8,0.03); addB(g,0.82,0.16,0.65,mWhite,lx,0.56,5.55,0.03).rotation.x=0.55; });
      addC(g,0.04,0.05,2.45,8,mChar,-8.55,1.45,5.1);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.45,0.48,8), mWhite); um.position.set(-8.55,2.75,5.1); um.castShadow=true; g.add(um);
      [[-11.3,-2.9],[-0.4,2.7],[8.7,11.3]].forEach(([x0,x1]) => { const w=Math.abs(x1-x0), cx=(x0+x1)*0.5; addB(g,w,0.65,0.26,mTrav,cx,0.46,9.65,0.02); [0.92,1.15,1.38].forEach((ry)=>addB(g,w,0.07,0.08,mChar,cx,ry,9.65,0.01)); });
      [-11.3,-2.9,-0.4,2.7,8.7,11.3].forEach((px) => { addB(g,0.48,1.65,0.48,mTrav,px,0.96,9.65,0.02); addB(g,0.56,0.1,0.56,mChar,px,1.82,9.65,0.02); if (px===-2.9||px===-0.4||px===2.7||px===8.7) addB(g,0.26,0.26,0.26,mLamp,px,2,9.65,0.03,false); });
      [[-10.1,7.6,1.15],[10.2,6.2,1.05],[10.2,-5.8,1.2],[-9.6,-7.2,1.1]].forEach(([tx,tz,sc]) => { const tg=new THREE.Group(); tg.position.set(tx,0.16,tz); tg.scale.setScalar(sc); g.add(tg); addC(tg,0.14,0.22,1.8,8,mWalnut,0,0.9,0); addB(tg,1.65,0.95,1.65,mLeaf,0,2.05,0,0.18); addB(tg,1.15,0.72,1.15,mLeafL,0.15,2.75,-0.1,0.14); });
      [[-6.6,7.8,2.6],[1.1,7.8,2.2],[10.2,1,1.2]].forEach(([bx,bz,bw]) => { addB(g,bw,0.62,0.8,mLeaf,bx,0.48,bz,0.14); addB(g,bw*0.85,0.24,0.62,mLeafL,bx,0.82,bz,0.1,false); });
      [[-2.85,6.8],[-2.85,8.5],[2.55,6.8],[8.85,6.8]].forEach(([bx,bz]) => { addB(g,0.14,0.65,0.14,mChar,bx,0.48,bz,0.01); addB(g,0.16,0.14,0.16,mLamp,bx,0.86,bz,0.01,false); });
      let wE=0.14, lE=0.38;
      return {
        root: g,
        update(dt, lit) {
          texPool.offset.x += dt*0.035; texPool.offset.y += dt*0.024;
          const k = 1 - Math.exp(-5*dt);
          wE += ((lit?1.45:0.14) - wE)*k; lE += ((lit?2.25:0.38) - lE)*k;
          mWin.emissiveIntensity = wE; mLamp.emissiveIntensity = lE;
        },
      };
    }`;

export function buildRoadHtml(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Jalan Berliku &amp; Desa Kampung 3D</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #eaeff2; --surface: #ffffff; --surface-muted: #f1f4f6;
      --border: rgba(15, 23, 42, 0.12); --text: #0f172a; --text-muted: #52616e;
      --accent: #d96b43; --accent-text: #ffffff; --shadow: 0 10px 30px rgba(15, 23, 42, 0.1);
    }
    html.dark {
      --bg: #14181f; --surface: #1c222c; --surface-muted: #262e3a;
      --border: rgba(255, 255, 255, 0.12); --text: #f1f5f9; --text-muted: #9aa7b6;
      --accent: #d96b43; --accent-text: #ffffff; --shadow: 0 12px 34px rgba(0, 0, 0, 0.42);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: var(--bg); color: var(--text); font-family: "Plus Jakarta Sans", system-ui, sans-serif; }
    #app { position: fixed; inset: 0; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }
    .topbar { position: fixed; top: 0; left: 0; right: 0; z-index: 30; background: var(--surface); border-bottom: 1px solid var(--border); padding-top: env(safe-area-inset-top); }
    .topbar-inner { height: 48px; max-width: 1440px; margin: 0 auto; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .topbar h1 { margin: 0; font-size: 14px; font-weight: 700; letter-spacing: -0.02em; }
    .top-actions { display: flex; gap: 6px; }
    .icon-btn { width: 36px; height: 36px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
    .dock { position: fixed; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 20; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 8px 12px; box-shadow: var(--shadow); display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px; max-width: calc(100vw - 24px); }
    .btn { appearance: none; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); font-family: inherit; font-size: 12px; font-weight: 600; height: 34px; padding: 0 11px; border-radius: 10px; cursor: pointer; white-space: nowrap; }
    .btn.active { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
    .dock-sep { width: 1px; height: 22px; background: var(--border); margin: 0 2px; }
    @media (min-width: 720px) { .topbar-inner { height: 56px; padding: 0 20px; } .topbar h1 { font-size: 16px; } }
  </style>
  <script type="importmap">
    { "imports": { "three": "https://unpkg.com/three@0.170.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/" } }
  </script>
</head>
<body>
  <div id="app"></div>
  <header class="topbar">
    <div class="topbar-inner">
      <h1>Jalan &amp; Desa Kampung</h1>
      <div class="top-actions">
        <button class="icon-btn" id="themeBtn" title="Ganti Tema" aria-label="Ganti Tema">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
        </button>
        <button class="icon-btn" id="resetBtn" title="Reset Kamera" aria-label="Reset Kamera">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
      </div>
    </div>
  </header>
  <div class="dock">
    <button class="btn" id="navBtn" type="button">Mode: Putar</button>
    <div class="dock-sep" aria-hidden="true"></div>
    <button class="btn active" data-focus="desa" type="button">Desa</button>
    <button class="btn" data-focus="lapangan" type="button">Lapangan</button>
    <button class="btn" data-focus="rumahMewah" type="button">Rumah Mewah</button>
    <button class="btn" data-focus="sawah" type="button">Sawah</button>
    <button class="btn" data-focus="kampung" type="button">Kampung</button>
    <button class="btn" data-focus="kampung2" type="button">Kampung 2</button>
    <button class="btn" data-focus="kolam" type="button">Kolam</button>
    <button class="btn" data-focus="perkebunan" type="button">Perkebunan</button>
    <button class="btn" data-focus="bukit" type="button">Bukit</button>
    <button class="btn" data-focus="kedai" type="button">Kedai Cek Dan</button>
    <div class="dock-sep" aria-hidden="true"></div>
    <button class="btn active" id="timeSiang" type="button">Siang</button>
    <button class="btn" id="timeSore" type="button">Sore</button>
    <button class="btn" id="timeMalam" type="button">Malam</button>
    <button class="btn active" id="timeAuto" type="button">Auto: Nyala</button>
    <div class="dock-sep" aria-hidden="true"></div>
    <button class="btn" id="lampBtn" type="button">Lampu: Otomatis</button>
  </div>
  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
    import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

    const ROAD_HALF = 7.0, CURB_WIDTH = 0.85, SHOULDER_WIDTH = 2.6;
    const ROAD_TOP_Y = 0.06, CURB_TOP_Y = 0.24, SHOULDER_TOP_Y = 0.14, POLE_COUNT = 16;
    const MEADOW_Y = 0.04, RIVER_BED_Y = 0.01, RIVER_WATER_Y = 0.028, RIVER_HALF = 3.5;
    const DIRT_TOP_Y = 0.068, CONC_TOP_Y = 0.074, BRIDGE_DECK_Y = ROAD_TOP_Y + 0.004, FOOTBRIDGE_Y = 0.11;
    const HOUSE_SCALE = 1.75;

    const TIME_PALS = {
      siang: {
        light: { bg: 0x98c9f5, fog: 0xa6d4fa, floor: 0xe4e9ed, hemiSky: 0xf4f9ff, hemiGnd: 0xc8bcad, hemiInt: 1.08, keyCol: 0xfffaea, keyInt: 2.35, fillCol: 0xd8e8f8, fillInt: 0.8, rimCol: 0xffffff, rimInt: 0.9, starOpacity: 0.0, sunEmissive: 0xffdf78, sunScale: 1.0, moonEmissive: 0x223344, moonScale: 0.0, sunArc: 0.28 },
        dark:  { bg: 0x1a2636, fog: 0x1f2e42, floor: 0x202936, hemiSky: 0x8ab2dc, hemiGnd: 0x24201c, hemiInt: 0.72, keyCol: 0xffeccb, keyInt: 1.9, fillCol: 0x6e9ecb, fillInt: 0.55, rimCol: 0xaad4e6, rimInt: 1.1, starOpacity: 0.0, sunEmissive: 0xffc85e, sunScale: 0.9, moonEmissive: 0x334455, moonScale: 0.0, sunArc: 0.28 }
      },
      sore: {
        light: { bg: 0xe07f4a, fog: 0xe58b58, floor: 0xd8c2af, hemiSky: 0xffcaa2, hemiGnd: 0x8a5438, hemiInt: 0.88, keyCol: 0xff9c55, keyInt: 2.1, fillCol: 0x8e5e78, fillInt: 0.65, rimCol: 0xffcf99, rimInt: 1.15, starOpacity: 0.18, sunEmissive: 0xff7033, sunScale: 1.22, moonEmissive: 0x889bb0, moonScale: 0.6, sunArc: 0.06 },
        dark:  { bg: 0x2c1724, fog: 0x361c2c, floor: 0x261a22, hemiSky: 0xbf6755, hemiGnd: 0x24121a, hemiInt: 0.58, keyCol: 0xff7d44, keyInt: 1.7, fillCol: 0x58304f, fillInt: 0.45, rimCol: 0xff9e6b, rimInt: 1.25, starOpacity: 0.32, sunEmissive: 0xff5522, sunScale: 1.15, moonEmissive: 0x889bb0, moonScale: 0.7, sunArc: 0.06 }
      },
      malam: {
        light: { bg: 0x09101d, fog: 0x0c1524, floor: 0x141b24, hemiSky: 0x2b4263, hemiGnd: 0x11161d, hemiInt: 0.46, keyCol: 0x9fc5f8, keyInt: 1.35, fillCol: 0x1b283c, fillInt: 0.38, rimCol: 0x86abdd, rimInt: 0.85, starOpacity: 0.92, sunEmissive: 0x000000, sunScale: 0.0, moonEmissive: 0xdfe8f7, moonScale: 1.15, sunArc: 0.78 },
        dark:  { bg: 0x050a12, fog: 0x070c17, floor: 0x0d121b, hemiSky: 0x1e3352, hemiGnd: 0x0a0d14, hemiInt: 0.36, keyCol: 0x8cb6ef, keyInt: 1.15, fillCol: 0x142033, fillInt: 0.28, rimCol: 0x6e95cb, rimInt: 0.95, starOpacity: 1.0, sunEmissive: 0x000000, sunScale: 0.0, moonEmissive: 0xcfdcf5, moonScale: 1.15, sunArc: 0.78 }
      }
    };

    const mkRand = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    function createAsphaltTex(aniso, totalLen) {
      const w = 512, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#333942'; ctx.fillRect(0, 0, w, h);
      const rand = mkRand(48271);
      for (let i = 0; i < 6500; i++) { const x = (rand() * w) | 0, y = (rand() * h) | 0, sz = rand() < 0.7 ? 2 : 4, v = (42 + rand() * 34) | 0; ctx.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 7) + ')'; ctx.fillRect(x, y, sz, sz); }
      ctx.fillStyle = 'rgba(20,24,30,0.26)'; ctx.fillRect(w * 0.16, 0, w * 0.18, h); ctx.fillRect(w * 0.66, 0, w * 0.18, h);
      ctx.fillStyle = '#e8eaed'; ctx.fillRect(14, 0, 12, h); ctx.fillRect(w - 26, 0, 12, h);
      ctx.fillStyle = '#e8b339'; ctx.fillRect(w / 2 - 7, 32, 14, 192); ctx.fillRect(w / 2 - 7, 288, 14, 192);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1, Math.max(1, Math.round(totalLen / 16.0))); t.anisotropy = aniso; return t;
    }
    function createCurbTex(aniso) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256; const ctx = c.getContext('2d');
      ctx.fillStyle = '#d4d8dd'; ctx.fillRect(0, 0, 128, 128); ctx.fillStyle = '#2d333b'; ctx.fillRect(0, 128, 128, 128);
      ctx.fillStyle = 'rgba(15,23,42,0.25)'; ctx.fillRect(0, 125, 128, 6);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 64); t.anisotropy = aniso; return t;
    }
    function createHazardTex(aniso) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128; const ctx = c.getContext('2d');
      ctx.fillStyle = '#e6b332'; ctx.fillRect(0, 0, 128, 128); ctx.fillStyle = '#1b2028';
      for (let i = -128; i < 256; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 16, 0); ctx.lineTo(i - 48, 128); ctx.lineTo(i - 64, 128); ctx.closePath(); ctx.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
    }
    function createRoofTex(baseHex, darkHex, aniso) {
      const c = document.createElement('canvas'); c.width = c.height = 256; const ctx = c.getContext('2d');
      ctx.fillStyle = darkHex; ctx.fillRect(0, 0, 256, 256);
      const rows = 8, cols = 10, rh = 256 / rows, cw = 256 / cols, rand = mkRand(1013), b = new THREE.Color(baseHex);
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const sh = 0.88 + rand() * 0.22;
          ctx.fillStyle = 'rgb(' + Math.min(255, (b.r * 255 * sh) | 0) + ',' + Math.min(255, (b.g * 255 * sh) | 0) + ',' + Math.min(255, (b.b * 255 * sh) | 0) + ')';
          const x = col * cw + off, y = r * rh; ctx.fillRect(x + 1, y + 1, cw - 2, rh - 5);
          ctx.fillStyle = 'rgba(255,245,230,0.12)'; ctx.fillRect(x + 3, y + 2, cw - 6, 4);
          ctx.fillStyle = 'rgba(20,10,5,0.28)'; ctx.fillRect(x, y + rh - 4, cw, 4);
        }
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.anisotropy = aniso; return t;
    }
    function createFlatTex(base, seed, count, spread, aniso, rep = 2) {
      const c = document.createElement('canvas'); c.width = c.height = 256; const ctx = c.getContext('2d');
      ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256); const bc = new THREE.Color(base), rand = mkRand(seed);
      for (let i = 0; i < count; i++) {
        const d = ((rand() - 0.5) * spread) | 0;
        ctx.fillStyle = 'rgb(' + Math.max(0, Math.min(255, ((bc.r * 255) | 0) + d)) + ',' + Math.max(0, Math.min(255, ((bc.g * 255) | 0) + d)) + ',' + Math.max(0, Math.min(255, ((bc.b * 255) | 0) + d)) + ')';
        const s = rand() < 0.7 ? 4 : 8; ctx.fillRect((rand() * 256) | 0, (rand() * 256) | 0, s, s);
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = aniso; return t;
    }
    function createWaterTex(aniso) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 512; const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0, '#3a8490'); g.addColorStop(0.5, '#4ba0ad'); g.addColorStop(1, '#3a8490');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512); const rand = mkRand(4423);
      for (let i = 0; i < 65; i++) {
        const x = 18 + rand() * 220, y = rand() * 512, len = 26 + rand() * 58;
        ctx.fillStyle = 'rgba(225,248,255,' + (0.14 + rand() * 0.22).toFixed(2) + ')';
        ctx.fillRect(x, y, 3 + rand() * 5, len); if (y + len > 512) ctx.fillRect(x, y - 512, 3 + rand() * 5, len);
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 8); t.anisotropy = aniso; return t;
    }
    function createSignTex(text, aniso, bg='#f5efe3', fg='#2d3b2e') {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128; const ctx = c.getContext('2d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128); ctx.strokeStyle = '#5c402a'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, 496, 112);
      ctx.fillStyle = fg; ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 256, 66);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
    }
    function createPitchTex(aniso) {
      const w = 1024, h = 640, c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 === 0 ? '#4d8a42' : '#58984c'; ctx.fillRect(i * (w / 12), 0, w / 12 + 1, h); }
      const rand = mkRand(8831);
      for (let i = 0; i < 4000; i++) { ctx.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(20,45,18,0.05)'; ctx.fillRect(rand() * w, rand() * h, 4, 4); }
      const mx = 30, my = 28, pw = w - mx * 2, ph = h - my * 2, cy = h * 0.5;
      ctx.strokeStyle = '#f4f7f2'; ctx.fillStyle = '#f4f7f2'; ctx.lineWidth = 7;
      ctx.strokeRect(mx, my, pw, ph); ctx.beginPath(); ctx.moveTo(w * 0.5, my); ctx.lineTo(w * 0.5, h - my); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.5, cy, 88, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(w * 0.5, cy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeRect(mx, cy - 140, 148, 280); ctx.strokeRect(mx, cy - 74, 58, 148); ctx.beginPath(); ctx.arc(mx + 104, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(mx + 104, cy, 74, -0.92, 0.92); ctx.stroke();
      ctx.strokeRect(w - mx - 148, cy - 140, 148, 280); ctx.strokeRect(w - mx - 58, cy - 74, 58, 148); ctx.beginPath(); ctx.arc(w - mx - 104, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(w - mx - 104, cy, 74, Math.PI - 0.92, Math.PI + 0.92); ctx.stroke();
      [[mx,my,0,Math.PI*0.5],[w-mx,my,Math.PI*0.5,Math.PI],[w-mx,h-my,Math.PI,Math.PI*1.5],[mx,h-my,Math.PI*1.5,Math.PI*2]].forEach(([x,y,a0,a1]) => { ctx.beginPath(); ctx.arc(x, y, 22, a0, a1); ctx.stroke(); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
    }
    function createNetTex(aniso, rx = 5, ry = 3) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d');
      ctx.strokeStyle = 'rgba(242,246,250,0.85)'; ctx.lineWidth = 4;
      for (let i = 0; i <= 128; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = aniso; return t;
    }
    function createBallTex(aniso) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128; const ctx = c.getContext('2d');
      ctx.fillStyle = '#f4f5f7'; ctx.fillRect(0, 0, 256, 128); ctx.fillStyle = '#1c2128';
      [[32,32,13],[96,32,13],[160,32,13],[224,32,13],[64,96,13],[128,96,13],[192,96,13],[0,96,13],[256,96,13],[128,64,11],[256,64,11],[0,64,11]].forEach(([x,y,r]) => {
        ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; if (k === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
    }
    function buildRibbon(curve, segments, w0, w1, yBot, yTop, uvLen, closed, skipFn) {
      const pos = [], uvs = [], idx = [], up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), pt = new THREE.Vector3(), mid = new THREE.Vector3(), tan = new THREE.Vector3();
      const total = curve.getLength();
      const quad = (a, b, c, d, ua, va, ub, vb) => { const k = pos.length / 3; pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z); uvs.push(ua, va, ub, va, ua, vb, ub, vb); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
      for (let i = 0; i < segments; i++) {
        const uA = i / segments, uB = (i + 1) / segments;
        if (skipFn) { curve.getPointAt((uA + uB) * 0.5, mid); if (skipFn(mid)) continue; }
        const vA = (uA * total) / uvLen, vB = (uB * total) / uvLen;
        curve.getPointAt(closed ? uA % 1 : uA, pt); curve.getTangentAt(closed ? uA % 1 : uA, tan).normalize(); side.crossVectors(tan, up).normalize();
        const a0t = pt.clone().addScaledVector(side, w0).setY(yTop), a1t = pt.clone().addScaledVector(side, w1).setY(yTop);
        const a0b = a0t.clone().setY(yBot), a1b = a1t.clone().setY(yBot);
        curve.getPointAt(closed ? uB % 1 : uB, pt); curve.getTangentAt(closed ? uB % 1 : uB, tan).normalize(); side.crossVectors(tan, up).normalize();
        const b0t = pt.clone().addScaledVector(side, w0).setY(yTop), b1t = pt.clone().addScaledVector(side, w1).setY(yTop);
        const b0b = b0t.clone().setY(yBot), b1b = b1t.clone().setY(yBot);
        quad(a0t, a1t, b0t, b1t, 0, vA, 1, vB);
        if (yBot !== yTop) { quad(a0b, a0t, b0b, b0t, 0, vA, 0.35, vB); quad(a1t, a1b, b1t, b1b, 0, vA, 0.35, vB); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(renderer.domElement);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let currentTheme = 'light', currentTime = 'siang', autoCycle = true, timeProgress = 0.28, targetProgress = 0.28;
    let pal0 = TIME_PALS[currentTime][currentTheme];
    const scene = new THREE.Scene(); scene.background = new THREE.Color(pal0.bg); scene.fog = new THREE.Fog(pal0.fog, 260, 680);
    const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 920);
    const defaultPos = new THREE.Vector3(-8.0, 68.0, 96.0), defaultTarget = new THREE.Vector3(10.0, 2.5, -42.0);
    const goalPos = defaultPos.clone(), goalTarget = defaultTarget.clone();
    camera.position.copy(defaultPos);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget); controls.enableDamping = true; controls.dampingFactor = 0.065; controls.enablePan = true; controls.screenSpacePanning = false;
    controls.minDistance = 4.2; controls.maxDistance = 380.0; controls.minPolarAngle = 0.14; controls.maxPolarAngle = Math.PI * 0.495; controls.update();

    const hemi = new THREE.HemisphereLight(pal0.hemiSky, pal0.hemiGnd, pal0.hemiInt); scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(pal0.keyCol, pal0.keyInt);
    keyLight.position.set(75, 108, 82); keyLight.target.position.set(28, 0, -15); keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10; keyLight.shadow.camera.far = 360;
    keyLight.shadow.camera.left = -135; keyLight.shadow.camera.right = 175; keyLight.shadow.camera.top = 120; keyLight.shadow.camera.bottom = -125;
    keyLight.shadow.bias = -0.0005; keyLight.shadow.normalBias = 0.03; scene.add(keyLight); scene.add(keyLight.target);
    const fillLight = new THREE.DirectionalLight(pal0.fillCol, pal0.fillInt); fillLight.position.set(-28, 20, 22); scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(pal0.rimCol, pal0.rimInt); rimLight.position.set(-14, 24, -40); scene.add(rimLight);

    const floorMat = new THREE.MeshStandardMaterial({ color: pal0.floor, roughness: 0.94 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(520, 72), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    const sunGroup = new THREE.Group();
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff6cf, fog: false });
    const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(7.5, 24, 20), sunMat);
    sunGroup.add(sunMesh);
    const sunHaloMat = new THREE.MeshBasicMaterial({ color: 0xff9922, transparent: true, opacity: 0.32, depthWrite: false, fog: false });
    const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(14.0, 24, 20), sunHaloMat);
    sunGroup.add(sunHalo);
    scene.add(sunGroup);

    const moonGroup = new THREE.Group();
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xeef5fc, fog: false });
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(6.2, 24, 20), moonMat);
    moonGroup.add(moonMesh);
    const moonHaloMat = new THREE.MeshBasicMaterial({ color: 0x7da4d9, transparent: true, opacity: 0.26, depthWrite: false, fog: false });
    const moonHalo = new THREE.Mesh(new THREE.SphereGeometry(11.8, 24, 20), moonHaloMat);
    moonGroup.add(moonHalo);
    const craterMat = new THREE.MeshBasicMaterial({ color: 0xa9bdd6, fog: false });
    [[-2.2, 1.2, 5.0, 1.3], [1.8, -1.5, 4.8, 1.1], [0.6, 2.2, 4.9, 0.9]].forEach(([cx, cy, cz, cr]) => {
      const cMesh = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 10), craterMat);
      cMesh.position.set(cx, cy, cz); moonGroup.add(cMesh);
    });
    scene.add(moonGroup);

    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    const sRand = mkRand(77319);
    for (let i = 0; i < 420; i++) {
      const th = sRand() * Math.PI * 2;
      const ph = Math.acos(sRand() * 0.92 + 0.08);
      const r = 320 + sRand() * 40;
      starPos.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    const starsMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.8, transparent: true, opacity: 0.0, depthWrite: false, sizeAttenuation: false, fog: false });
    const starsMesh = new THREE.Points(starGeo, starsMat);
    scene.add(starsMesh);

    const addBox = (p, w, h, d, m, x=0, y=0, z=0, r=0, cs=true) => {
      const o = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z); o.castShadow = cs; o.receiveShadow = true; p.add(o); return o;
    };
    const addCyl = (p, rt, rb, h, seg, m, x=0, y=0, z=0, rx=0, ry=0, rz=0, cs=true) => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
      o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = cs; o.receiveShadow = true; p.add(o); return o;
    };

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-34,0,9), new THREE.Vector3(-14,0,0), new THREE.Vector3(14,0,0), new THREE.Vector3(34,0,9),
      new THREE.Vector3(74,0,-6), new THREE.Vector3(76,0,-40), new THREE.Vector3(46,0,-50), new THREE.Vector3(16,0,-50),
      new THREE.Vector3(-16,0,-50), new THREE.Vector3(-46,0,-50), new THREE.Vector3(-70,0,-40), new THREE.Vector3(-68,0,-6),
    ], true, 'catmullrom', 0.45);
    const totalLen = curve.getLength();

    const findClosest = (tx, tz, zf) => {
      let bu = 0, bd = Infinity;
      for (let i = 0; i < 800; i++) { const u = i / 800, p = curve.getPointAt(u); if (!zf(p.z)) continue; const d = Math.hypot(p.x - tx, p.z - tz); if (d < bd) { bd = d; bu = u; } }
      const c = curve.getPointAt(bu), t = curve.getTangentAt(bu).normalize();
      return { u: bu, c, ang: Math.atan2(-t.z, t.x) };
    };
    const vBridge = findClosest(35.2, -50.0, (z) => z < -42);
    const fBridge = findClosest(35.0, 9.0, (z) => z > 2);

    const riverCurve = new THREE.CatmullRomCurve3([
      [42,-108],[39.8,-94],[37.8,-79.5],[36.2,-64],[35.2,-50],[36.2,-35],[36.4,-21],[35.8,-6],[35,9],[36.8,25],[42.5,44],[49,66]
    ].map(([x,z]) => new THREE.Vector3(x,0,z)), false, 'catmullrom', 0.45);
    const riverSamples = []; for (let i = 0; i <= 220; i++) riverSamples.push(riverCurve.getPointAt(i / 220));
    const riverCenterAtZ = (z) => { let b = riverSamples[0], bd = Infinity; for (let i = 0; i < riverSamples.length; i++) { const d = Math.abs(riverSamples[i].z - z); if (d < bd) { bd = d; b = riverSamples[i]; } } return b.x; };

    const waterTex = createWaterTex(maxAniso);
    const matMeadow = new THREE.MeshStandardMaterial({ map: createFlatTex('#6f9658', 9187, 3200, 28, maxAniso, 14), roughness: 0.96 });
    const matDirt = new THREE.MeshStandardMaterial({ map: createFlatTex('#b99b76', 7919, 1800, 32, maxAniso, 2), roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const matConcPath = new THREE.MeshStandardMaterial({ map: createFlatTex('#c9cdd0', 3571, 1400, 26, maxAniso, 2), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const matWater = new THREE.MeshPhysicalMaterial({ map: waterTex, color: 0x5cb3bd, roughness: 0.14, transparent: true, opacity: 0.84, clearcoat: 0.85, side: THREE.DoubleSide });
    const matPondW = new THREE.MeshPhysicalMaterial({ color: 0x3b8f9c, roughness: 0.12, metalness: 0.08, transparent: true, opacity: 0.8, clearcoat: 0.92, side: THREE.DoubleSide });
    const matBed = new THREE.MeshStandardMaterial({ map: createFlatTex('#4e5248', 6151, 900, 48, maxAniso, 4), roughness: 0.98 });
    const matAsphalt = new THREE.MeshStandardMaterial({ map: createAsphaltTex(maxAniso, totalLen), roughness: 0.9, metalness: 0.04 });
    const matCurb = new THREE.MeshStandardMaterial({ map: createCurbTex(maxAniso), roughness: 0.85 });
    const matGrass = new THREE.MeshStandardMaterial({ color: 0x628b52, roughness: 0.95 });
    const matLeaf = new THREE.MeshStandardMaterial({ color: 0x4f7c42, roughness: 0.94 });
    const matLeafL = new THREE.MeshStandardMaterial({ color: 0x6c9c52, roughness: 0.92 });
    const matStone = new THREE.MeshStandardMaterial({ color: 0x7c8287, roughness: 0.92 });
    const matStoneD = new THREE.MeshStandardMaterial({ color: 0x5c6266, roughness: 0.94 });
    const matConc = new THREE.MeshStandardMaterial({ color: 0xb6bcc2, roughness: 0.86 });
    const matConcD = new THREE.MeshStandardMaterial({ color: 0x68707a, roughness: 0.9 });
    const matWood = new THREE.MeshStandardMaterial({ color: 0x7d5636, roughness: 0.88 });
    const matWoodL = new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.86 });
    const matWoodD = new THREE.MeshStandardMaterial({ color: 0x543824, roughness: 0.9 });
    const matBamboo = new THREE.MeshStandardMaterial({ color: 0xc2aa68, roughness: 0.82 });
    const matThatch = new THREE.MeshStandardMaterial({ color: 0x9b8250, roughness: 0.96 });
    const matPot = new THREE.MeshStandardMaterial({ color: 0xb85f3e, roughness: 0.86 });
    const matHay = new THREE.MeshStandardMaterial({ color: 0xd4b157, roughness: 0.96 });
    const matRope = new THREE.MeshStandardMaterial({ color: 0xc2aa7c, roughness: 0.96 });
    const matSteel = new THREE.MeshStandardMaterial({ color: 0x424a54, roughness: 0.45, metalness: 0.72 });
    const matIns = new THREE.MeshStandardMaterial({ color: 0xe6ebef, roughness: 0.28, metalness: 0.12 });
    const matCable = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.78 });
    const matHazard = new THREE.MeshStandardMaterial({ map: createHazardTex(maxAniso), roughness: 0.72 });
    const matRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xb91c1c, emissiveIntensity: 0.25, roughness: 0.3 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.78 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.86 });
    const matFlower = new THREE.MeshStandardMaterial({ color: 0xd96152, roughness: 0.72 });
    const matYellow = new THREE.MeshStandardMaterial({ color: 0xe3b341, roughness: 0.72 });
    const matWellW = new THREE.MeshPhysicalMaterial({ color: 0x264b57, roughness: 0.12, clearcoat: 0.9 });
    const matWin = new THREE.MeshStandardMaterial({ color: 0x283644, emissive: 0xffc978, emissiveIntensity: 0.12, roughness: 0.2, metalness: 0.25 });
    const matPorchL = new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffca6b, emissiveIntensity: 0.35, roughness: 0.22 });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffd17a, emissiveIntensity: 0.55, roughness: 0.18 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe2a1, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
    const matLine = new THREE.MeshBasicMaterial({ color: 0xeef5f7, transparent: true, opacity: 0.72 });
    const matRipple = new THREE.MeshBasicMaterial({ color: 0xe0f7fa, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });

    const root = new THREE.Group(); scene.add(root);

    // Two-piece expanded village meadow separated along river
    const buildBank = (isWest) => {
      const ox = isWest ? -156 : 248, s = new THREE.Shape(), ep = [];
      for (let i = 0; i <= 96; i++) { const z = -152 + (i / 96) * 248; ep.push([riverCenterAtZ(z) + (isWest ? -RIVER_HALF : RIVER_HALF), z]); }
      if (isWest) { s.moveTo(ox, 152); ep.forEach(([x,z]) => s.lineTo(x, -z)); s.lineTo(ox, -96); }
      else { s.moveTo(ox, -96); for (let i = ep.length - 1; i >= 0; i--) s.lineTo(ep[i][0], -ep[i][1]); s.lineTo(ox, 152); }
      s.closePath(); const g = new THREE.ShapeGeometry(s, 1); const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.06, p.getY(i) * 0.06);
      const m = new THREE.Mesh(g, matMeadow); m.rotation.x = -Math.PI / 2; m.position.y = MEADOW_Y; m.receiveShadow = true; root.add(m);
    };
    buildBank(true); buildBank(false);
    root.add(new THREE.Mesh(buildRibbon(riverCurve, 130, -RIVER_HALF-0.22, -RIVER_HALF+0.1, RIVER_BED_Y, MEADOW_Y+0.015, 7, false), matStone));
    root.add(new THREE.Mesh(buildRibbon(riverCurve, 130, RIVER_HALF-0.1, RIVER_HALF+0.22, RIVER_BED_Y, MEADOW_Y+0.015, 7, false), matStone));
    const bedM = new THREE.Mesh(buildRibbon(riverCurve, 140, -RIVER_HALF-0.12, RIVER_HALF+0.12, RIVER_BED_Y, RIVER_BED_Y, 10, false), matBed); bedM.receiveShadow = true; root.add(bedM);
    const watM = new THREE.Mesh(buildRibbon(riverCurve, 140, -RIVER_HALF, RIVER_HALF, RIVER_WATER_Y, RIVER_WATER_Y, riverCurve.getLength()/3, false), matWater); watM.receiveShadow = true; root.add(watM);

    const isBridge = (p) => (p.z < -42 && Math.abs(p.x - vBridge.c.x) < 4.9) || (p.z > 2 && Math.abs(p.x - fBridge.c.x) < 4.9);
    const isApron = (p) => isBridge(p) || (p.z < -42 && ([-19,0,19].some((hx) => Math.abs(p.x - hx) < 2.1) || [-28.5,-9.5,9.5,28.5,43.8].some((ax) => Math.abs(p.x - ax) < 1.65)));
    const isOuterApron = (p) => isApron(p) || (p.z > -4 && p.z < 5 && Math.abs(p.x) < 2.25) || (p.z > 2 && p.z < 12 && ((p.x > -49.6 && p.x < -43.2) || (p.x > -41.5 && p.x < -38.7))) || (p.x > 70 && p.z > -30.5 && p.z < -17.6);
    const seg = 360;
    const roadMesh = new THREE.Mesh(buildRibbon(curve, seg, -ROAD_HALF, ROAD_HALF, 0, ROAD_TOP_Y, totalLen, true), matAsphalt); roadMesh.receiveShadow = true; root.add(roadMesh);
    const ic = new THREE.Mesh(buildRibbon(curve, seg, -ROAD_HALF-CURB_WIDTH, -ROAD_HALF, 0, CURB_TOP_Y, totalLen, true, isApron), matCurb); ic.receiveShadow = ic.castShadow = true; root.add(ic);
    const oc = new THREE.Mesh(buildRibbon(curve, seg, ROAD_HALF, ROAD_HALF+CURB_WIDTH, 0, CURB_TOP_Y, totalLen, true, isOuterApron), matCurb); oc.receiveShadow = oc.castShadow = true; root.add(oc);
    root.add(new THREE.Mesh(buildRibbon(curve, seg, -ROAD_HALF-CURB_WIDTH-SHOULDER_WIDTH, -ROAD_HALF-CURB_WIDTH, 0, SHOULDER_TOP_Y, 14, true, isApron), matGrass));
    root.add(new THREE.Mesh(buildRibbon(curve, seg, ROAD_HALF+CURB_WIDTH, ROAD_HALF+CURB_WIDTH+SHOULDER_WIDTH, 0, SHOULDER_TOP_Y, 14, true, isOuterApron), matGrass));

    // Branching Forest Road -> Kampung Seberang + Turning Plaza
    const FOREST_HALF = 5.0, FOREST_CURB = 0.65, FOREST_SH = 1.8;
    const forestCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(82.5,0,-24.05), new THREE.Vector3(89,0,-24), new THREE.Vector3(106,0,-17),
      new THREE.Vector3(126,0,-29), new THREE.Vector3(146,0,-22), new THREE.Vector3(166,0,-20), new THREE.Vector3(212,0,-20)
    ], false, 'catmullrom', 0.45);
    const forestLen = forestCurve.getLength(), forestPts = [];
    for (let i = 0; i <= 90; i++) forestPts.push(forestCurve.getPointAt(i / 90));
    const matFAsph = new THREE.MeshStandardMaterial({ map: createAsphaltTex(maxAniso, forestLen), roughness: 0.9, metalness: 0.04 });
    const skipFN = (p) => p.x < 86.4 || p.x > 206.5 || [176,198].some((hx) => Math.abs(p.x-hx) < 2.1) || Math.abs(p.x-187) < 1.65;
    const skipFS = (p) => skipFN(p) || (p.x > 163.5 && p.x < 168.5);
    const fRoadM = new THREE.Mesh(buildRibbon(forestCurve, 150, -FOREST_HALF, FOREST_HALF, 0, ROAD_TOP_Y - 0.002, forestLen, false), matFAsph); fRoadM.receiveShadow = true; root.add(fRoadM);
    const fcN = new THREE.Mesh(buildRibbon(forestCurve, 150, -FOREST_HALF-FOREST_CURB, -FOREST_HALF, 0, CURB_TOP_Y, forestLen, false, skipFN), matCurb); fcN.receiveShadow = fcN.castShadow = true; root.add(fcN);
    const fcS = new THREE.Mesh(buildRibbon(forestCurve, 150, FOREST_HALF, FOREST_HALF+FOREST_CURB, 0, CURB_TOP_Y, forestLen, false, skipFS), matCurb); fcS.receiveShadow = fcS.castShadow = true; root.add(fcS);
    root.add(new THREE.Mesh(buildRibbon(forestCurve, 150, -FOREST_HALF-FOREST_CURB-FOREST_SH, -FOREST_HALF-FOREST_CURB, 0, SHOULDER_TOP_Y, 14, false, skipFN), matGrass));
    root.add(new THREE.Mesh(buildRibbon(forestCurve, 150, FOREST_HALF+FOREST_CURB, FOREST_HALF+FOREST_CURB+FOREST_SH, 0, SHOULDER_TOP_Y, 14, false, skipFS), matGrass));
    addCyl(root, 9.2, 9.4, 0.22, 32, matConc, 213.5, 0.04, -20, 0,0,0, false);
    addCyl(root, 8.5, 8.5, ROAD_TOP_Y+0.002, 32, new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.92 }), 213.5, (ROAD_TOP_Y+0.002)*0.5, -20, 0,0,0, false);
    addCyl(root, 2.2, 2.35, 0.26, 20, matCurb, 213.5, 0.13, -20); addCyl(root, 1.75, 1.75, 0.3, 18, matGrass, 213.5, 0.15, -20, 0,0,0, false);

    // Connected Paths & Alleys
    const addPath = (x0,z0,x1,z1,topY,m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1-x0), topY, Math.abs(z1-z0)), m); o.position.set((x0+x1)*0.5, topY*0.5, (z0+z1)*0.5); o.receiveShadow = true; root.add(o); };
    const nBRx = riverCenterAtZ(-79.5), sBRx = riverCenterAtZ(-21.0);
    [-19,0,19].forEach((hx) => { addPath(hx-1.65,-62.6,hx+1.65,-56.45,CONC_TOP_Y,matConcPath); addPath(hx-1.65,-43.55,hx+1.65,-37.4,CONC_TOP_Y,matConcPath); addPath(hx-0.95,-79.5,hx+0.95,-73.8,DIRT_TOP_Y,matDirt); addPath(hx-0.95,-26.1,hx+0.95,-21,DIRT_TOP_Y,matDirt); });
    [-28.5,-9.5,9.5,28.5].forEach((ax) => { addPath(ax-1.2,-80.7,ax+1.2,-56.6,DIRT_TOP_Y,matDirt); addPath(ax-1.2,-43.4,ax+1.2,-19.8,DIRT_TOP_Y,matDirt); });
    addPath(-31.2,-80.7,nBRx-RIVER_HALF+0.15,-78.3,DIRT_TOP_Y,matDirt); addPath(-32.4,-81,-30,-78.3,DIRT_TOP_Y,matDirt);
    addPath(-15.5,-78.2,-9.5,-75.2,DIRT_TOP_Y,matDirt); addPath(2.4,-78.4,9.5,-75.4,DIRT_TOP_Y,matDirt); addPath(19,-78.2,24.5,-75.2,DIRT_TOP_Y,matDirt);
    addPath(nBRx+RIVER_HALF-0.15,-80.7,46.8,-78.3,DIRT_TOP_Y,matDirt); addPath(42.65,-86.2,44.95,-19.8,DIRT_TOP_Y,matDirt);
    addPath(43.8,-86.2,58.6,-84,DIRT_TOP_Y,matDirt); addPath(56.6,-86.2,58.6,-71.2,DIRT_TOP_Y,matDirt); addPath(43.8,-73.4,58.6,-71.2,DIRT_TOP_Y,matDirt);
    addPath(-28.5,-22.2,sBRx-RIVER_HALF+0.15,-19.8,DIRT_TOP_Y,matDirt); addPath(sBRx+RIVER_HALF-0.15,-22.2,47,-19.8,DIRT_TOP_Y,matDirt);
    addPath(43.8,-18.6,62.6,-16.4,DIRT_TOP_Y,matDirt); addPath(60.6,-37.0,62.6,-16.4,DIRT_TOP_Y,matDirt); addPath(43.8,-37.0,62.6,-34.9,DIRT_TOP_Y,matDirt);
    addPath(42.65,-26.8,45.55,-23.2,CONC_TOP_Y,matConcPath);
    addPath(-24.8,-25.2,-19,-22.2,DIRT_TOP_Y,matDirt); addPath(2.4,-25.2,9.5,-22.2,DIRT_TOP_Y,matDirt);

    // 4 Seamless Bridges
    const buildRoadBridge = (cx, cz, ry) => {
      const bg = new THREE.Group(); bg.position.set(cx, 0, cz); bg.rotation.y = ry; root.add(bg);
      const span = RIVER_HALF * 2 + 2.8, rw = ROAD_HALF * 2;
      addBox(bg, span, 0.3, rw + 1.4, matStoneD, 0, BRIDGE_DECK_Y - 0.15, 0, 0.01, false);
      [-1, 1].forEach((sx) => addBox(bg, 1.2, 0.48, rw + 2.0, matStone, sx * (RIVER_HALF + 0.55), 0.14, 0, 0.02));
      [-1, 1].forEach((sz) => { const rz = sz * (rw * 0.5 + 0.52); addBox(bg, span + 0.4, 0.32, 0.55, matConc, 0, 0.22, rz, 0.02); [-span*0.46,-span*0.15,span*0.15,span*0.46].forEach((px) => addBox(bg, 0.36, 1.18, 0.36, matConc, px, 0.78, rz, 0.02)); addBox(bg, span + 0.2, 0.18, 0.2, matWood, 0, 1.26, rz, 0.02); addBox(bg, span + 0.2, 0.12, 0.15, matWoodL, 0, 0.8, rz, 0.01); [-1, 1].forEach((sx) => addBox(bg, 0.58, 1.38, 0.58, matStone, sx * span * 0.5, 0.69, rz, 0.03)); });
      addBox(bg, 2.2, 0.012, 0.34, matYellow, -2.2, BRIDGE_DECK_Y + 0.008, 0, 0, false); addBox(bg, 2.2, 0.012, 0.34, matYellow, 2.2, BRIDGE_DECK_Y + 0.008, 0, 0, false);
    };
    buildRoadBridge(vBridge.c.x, vBridge.c.z, vBridge.ang); buildRoadBridge(fBridge.c.x, fBridge.c.z, fBridge.ang);
    const buildFootbridge = (cx, cz) => {
      const fg = new THREE.Group(); fg.position.set(cx, 0, cz); root.add(fg); const span = RIVER_HALF * 2 + 1.6, w = 2.8;
      [-1, 1].forEach((sx) => { addBox(fg, 0.9, 0.22, w + 0.5, matStone, sx * (RIVER_HALF + 0.4), 0.05, 0, 0.02); const r = addBox(fg, 0.65, 0.08, w, matWoodL, sx * (span * 0.5 + 0.16), 0.072, 0, 0.01, false); r.rotation.z = sx * -0.09; });
      [-0.95, 0.95].forEach((sz) => addBox(fg, span, 0.18, 0.22, matWoodD, 0, FOOTBRIDGE_Y - 0.12, sz, 0.01));
      for (let i = 0; i < 18; i++) addBox(fg, 0.42, 0.08, w, i % 2 === 0 ? matWood : matWoodL, -span*0.47 + (i/17)*span*0.94, FOOTBRIDGE_Y - 0.04, 0, 0.01, false);
      [-1, 1].forEach((sz) => { const rz = sz * (w * 0.5 - 0.11); [-span*0.46,-span*0.15,span*0.15,span*0.46].forEach((px) => addBox(fg, 0.15, 1.28, 0.15, matWoodD, px, FOOTBRIDGE_Y + 0.62, rz, 0.01)); addBox(fg, span*0.96, 0.11, 0.13, matWood, 0, FOOTBRIDGE_Y + 1.22, rz, 0.01); addBox(fg, span*0.96, 0.07, 0.09, matWoodL, 0, FOOTBRIDGE_Y + 0.66, rz, 0.01); });
    };
    buildFootbridge(nBRx, -79.5); buildFootbridge(sBRx, -21.0);
    const FARM_BRIDGE_Z = 28.0, farmBRx = riverCenterAtZ(FARM_BRIDGE_Z);
    buildFootbridge(farmBRx, FARM_BRIDGE_Z);

    // 6 Indonesian Village Houses (1.75x Scale — proportional to 3.3m characters & 10.3m Mobil!)
    const gs = new THREE.Shape(); gs.moveTo(-2.6, 0); gs.lineTo(2.6, 0); gs.lineTo(0, 2.25); gs.closePath();
    const gGeo = new THREE.ExtrudeGeometry(gs, { depth: 6.8, bevelEnabled: false }); gGeo.translate(0, 0, -3.4); gGeo.rotateY(Math.PI / 2);
    const addPot = (p, x, y, z, fl) => { const g = new THREE.Group(); g.position.set(x,y,z); p.add(g); addCyl(g, 0.24, 0.16, 0.34, 10, matPot, 0, 0.17, 0); addBox(g, 0.42, 0.34, 0.42, matLeaf, 0, 0.5, 0, 0.09); addBox(g, 0.28, 0.26, 0.28, matLeafL, 0.06, 0.72, -0.04, 0.07); if (fl) addBox(g, 0.11, 0.11, 0.11, matFlower, -0.1, 0.76, 0.1, 0.03, false); };
    const buildVHouse = ([hx,hz,ry,wc,wnc,rb,rd,dc,bench]) => {
      const hg = new THREE.Group(); hg.position.set(hx, 0, hz); hg.rotation.y = ry; hg.scale.setScalar(HOUSE_SCALE); root.add(hg);
      const mw = new THREE.MeshStandardMaterial({ color: wc, roughness: 0.9 });
      const mwn = new THREE.MeshStandardMaterial({ color: wnc, roughness: 0.92 });
      const mrf = new THREE.MeshStandardMaterial({ map: createRoofTex(rb, rd, maxAniso), roughness: 0.82 });
      const md = new THREE.MeshStandardMaterial({ color: dc, roughness: 0.72 });
      addBox(hg, 7.1, 0.28, 5.5, matStone, 0, 0.14, 0, 0.02); addBox(hg, 6.8, 3.85, 5.2, mw, 0, 2.2, 0, 0.02); addBox(hg, 6.86, 1.05, 5.26, mwn, 0, 0.8, 0, 0.015);
      const gb = new THREE.Mesh(gGeo, mw); gb.position.set(0, 4.12, 0); gb.castShadow = gb.receiveShadow = true; hg.add(gb);
      const sl = Math.hypot(3.32, 2.6) + 0.25, ang = Math.atan2(2.25, 2.6);
      [-1, 1].forEach((sz) => { const rf = addBox(hg, 7.85, 0.18, sl, mrf, 0, 5.08, sz * 1.56, 0.02); rf.rotation.x = sz * ang; addBox(hg, 7.9, 0.22, 0.1, matWoodD, 0, 3.88, sz * 3.16, 0.01); });
      addBox(hg, 7.95, 0.28, 0.34, matWoodD, 0, 6.46, 0, 0.04);
      addBox(hg, 6.8, 0.24, 1.55, matConc, 0, 0.12, 3.375, 0.02); addBox(hg, 2.1, 0.12, 0.42, matStone, 0, 0.06, 4.2, 0.01);
      const aw = addBox(hg, 7.2, 0.12, 1.9, mrf, 0, 3.35, 3.5, 0.02); aw.rotation.x = 0.22;
      [-3.1,-1.25,1.25,3.1].forEach((px) => addBox(hg, 0.22, 3, 0.22, Math.abs(px) > 2.5 ? matWoodD : matWood, px, 1.72, 3.98, 0.02));
      [-1, 1].forEach((sx) => { addBox(hg, 1.65, 0.62, 0.16, mwn, sx * 2.18, 0.55, 3.98, 0.015); addBox(hg, 1.74, 0.09, 0.22, matWoodD, sx * 2.18, 0.89, 3.98, 0.01); });
      addBox(hg, 1.38, 2.65, 0.14, matWoodD, 0, 1.6, 2.61, 0.01); addBox(hg, 1.16, 2.48, 0.1, md, 0, 1.54, 2.65, 0.01);
      addBox(hg, 1.1, 2.35, 0.12, matWoodD, 0, 1.45, -2.61, 0.01); addBox(hg, 0.92, 2.2, 0.08, md, 0, 1.42, -2.65, 0.01);
      [[-2.15,2.02,2.62,0],[2.15,2.02,2.62,0],[-1.9,2.05,-2.62,Math.PI],[1.9,2.05,-2.62,Math.PI],[3.42,2.05,0.3,Math.PI/2],[-3.42,2.05,0.3,-Math.PI/2]].forEach(([wx,wy,wz,wr]) => {
        const wg = new THREE.Group(); wg.position.set(wx,wy,wz); wg.rotation.y = wr; hg.add(wg);
        addBox(wg, 1.22, 1.36, 0.12, matWoodD, 0,0,0, 0.01, false); addBox(wg, 0.98, 1.12, 0.08, matWin, 0,0,0.04, 0, false);
        addBox(wg, 0.34, 1.26, 0.06, md, -0.78,0,0.06, 0, false); addBox(wg, 0.34, 1.26, 0.06, md, 0.78,0,0.06, 0, false);
      });
      addBox(hg, 0.24, 0.28, 0.24, matPorchL, 0, 3.36, 3.22, 0.03, false);
      addPot(hg, -1.55, 0.24, 3.45, true); addPot(hg, 1.55, 0.24, 3.45, bench);
      if (bench) addBox(hg, 1.3, 0.08, 0.42, matWoodL, -2.25, 0.64, 3.05, 0.015);
    };
    [
      [-19,-69.5,0,0xf1e8d6,0xb96c52,'#b85337','#75311f',0x3b6d72,true],
      [0,-69.5,0,0xe6ece0,0x6c8768,'#8f4632','#59291c',0x6e472b,false],
      [19,-69.5,0,0xf3e4c3,0x9b826b,'#a94833','#692a1d',0x563925,true],
      [-19,-30.5,Math.PI,0xe1e8ed,0x6d7f8c,'#9a4332','#5e271c',0x6d472b,false],
      [0,-30.5,Math.PI,0xefe3cf,0x9c7252,'#c25b38','#783620',0x41664c,true],
      [19,-30.5,Math.PI,0xf2eee7,0xb07c64,'#8a5038','#522e1f',0x5f3d26,false],
    ].forEach(buildVHouse);

    // 4 Water Wells (1.5x)
    const addWell = (wx, wz) => {
      const wg = new THREE.Group(); wg.position.set(wx, MEADOW_Y, wz); wg.scale.setScalar(1.5); root.add(wg);
      addCyl(wg, 1.15, 1.22, 0.06, 16, matStone, 0, 0.03, 0, 0,0,0, false);
      addCyl(wg, 0.72, 0.78, 0.86, 14, matConc, 0, 0.46, 0); addCyl(wg, 0.78, 0.78, 0.1, 14, matStoneD, 0, 0.9, 0);
      addCyl(wg, 0.58, 0.58, 0.05, 14, matWellW, 0, 0.76, 0, 0,0,0, false);
      [-0.72, 0.72].forEach((sx) => addBox(wg, 0.14, 1.75, 0.14, matWoodD, sx, 1.38, 0, 0.01));
      const rL = addBox(wg, 1.85, 0.08, 0.85, matThatch, 0, 2.42, -0.32, 0.02); rL.rotation.x = -0.45;
      const rR = addBox(wg, 1.85, 0.08, 0.85, matThatch, 0, 2.42, 0.32, 0.02); rR.rotation.x = 0.45;
      addCyl(wg, 0.08, 0.08, 1.48, 8, matWoodL, 0, 1.65, 0, 0,0,Math.PI/2);
      addCyl(wg, 0.02, 0.02, 0.62, 6, matRope, 0, 1.32, 0, 0,0,0, false);
      addCyl(wg, 0.18, 0.14, 0.28, 10, matWood, 0, 1.0, 0); addCyl(wg, 0.19, 0.15, 0.3, 10, matWoodL, 0.86, 0.21, 0.38);
    };
    [[-14.2,-76.5],[23.2,-76.5],[-23.2,-23.8]].forEach(([wx,wz]) => addWell(wx, wz));

    // 2 Chicken Coops + 7 Chickens
    const chickens = [];
    const addCoop = (cx, cz, ry) => {
      const kg = new THREE.Group(); kg.position.set(cx, MEADOW_Y, cz); kg.rotation.y = ry; kg.scale.setScalar(1.55); root.add(kg);
      [-0.82, 0.82].forEach((sx) => [-0.62, 0.62].forEach((sz) => addBox(kg, 0.12, 1.32, 0.12, matWoodD, sx, 0.66, sz, 0.01)));
      addBox(kg, 1.8, 0.1, 1.4, matWoodL, 0, 0.38, 0, 0.01); addBox(kg, 1.72, 0.86, 0.08, matBamboo, 0, 0.84, -0.62, 0.01);
      addBox(kg, 0.08, 0.86, 1.26, matBamboo, -0.82, 0.84, 0, 0.01); addBox(kg, 0.08, 0.86, 1.26, matBamboo, 0.82, 0.84, 0, 0.01);
      const rf = addBox(kg, 2.08, 0.12, 1.76, matThatch, 0, 1.42, 0, 0.02); rf.rotation.x = 0.22;
      const rp = addBox(kg, 0.42, 0.05, 0.78, matWoodL, 0, 0.2, 0.92, 0.01); rp.rotation.x = 0.46;
    };
    const addChicken = (x, z, col, sc, ph) => {
      const cg = new THREE.Group(); cg.position.set(x, MEADOW_Y, z); cg.scale.setScalar(sc); root.add(cg);
      const mb = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 });
      addBox(cg, 0.34, 0.28, 0.44, mb, 0, 0.32, 0, 0.05); addBox(cg, 0.2, 0.22, 0.2, mb, 0, 0.54, 0.18, 0.04);
      addBox(cg, 0.06, 0.1, 0.12, matRed, 0, 0.67, 0.18, 0.01, false); addBox(cg, 0.08, 0.06, 0.1, matYellow, 0, 0.52, 0.31, 0.01, false);
      chickens.push({ g: cg, bx: x, bz: z, ph });
    };
    addCoop(4.2, -76.5, -0.3); addChicken(2.4,-75,0xf2eee4,1.65,0.4); addChicken(5.4,-74.6,0xc97b42,1.35,1.9); addChicken(6.4,-76.3,0xe8d9be,1.35,3.2); addChicken(3,-78.2,0x8f5634,1.35,4.7);
    addCoop(4.2, -23.8, Math.PI+0.25); addChicken(2.4,-25.2,0xf5f2eb,1.35,0.9); addChicken(5.6,-24.8,0xb86635,1.65,2.4); addChicken(3.6,-22.6,0xd8c39c,1.35,4.1);

    // Cow Pasture & 3 Grazing Cattle (1.55x)
    const addFence = (x0,z0,x1,z1,h=1.8) => {
      const len = Math.hypot(x1-x0,z1-z0), fg = new THREE.Group(); fg.position.set((x0+x1)*0.5, MEADOW_Y, (z0+z1)*0.5); fg.rotation.y = Math.atan2(x1-x0,z1-z0); root.add(fg);
      const n = Math.max(2, Math.round(len/3.0)+1); for (let i = 0; i < n; i++) addBox(fg, 0.22, h, 0.22, matWoodD, 0, h*0.5, -len*0.5+(i/(n-1))*len, 0.02);
      addBox(fg, 0.12, 0.16, len, matWoodL, 0, h*0.8, 0, 0.01); addBox(fg, 0.12, 0.16, len, matWoodL, 0, h*0.42, 0, 0.01);
    };
    addFence(-47.5,-89,-31.2,-89); addFence(-47.5,-72,-31.2,-72); addFence(-47.5,-89,-47.5,-72); addFence(-31.2,-89,-31.2,-81.8); addFence(-31.2,-77.2,-31.2,-72);
    addBox(root, 2.8, 0.72, 1.2, matWoodD, -43.8, MEADOW_Y+0.36, -74.6, 0.04); addBox(root, 2.8, 1.3, 2.2, matHay, -43.8, MEADOW_Y+0.65, -85.8, 0.32);
    const cows = [];
    [[-36.2,-75.8,1.9,0xf2efe6,true,1.55,0],[-40.8,-80.4,0.65,0x9b643b,false,1.48,2.1],[-35.2,-84.8,-1.2,0xf2efe6,true,1.05,4]].forEach(([x,z,ry,col,sp,sc,ph]) => {
      const cg = new THREE.Group(); cg.position.set(x, MEADOW_Y, z); cg.rotation.y = ry; cg.scale.setScalar(sc); root.add(cg);
      const mc = new THREE.MeshStandardMaterial({ color: col, roughness: 0.92 });
      [-0.36,0.36].forEach((lx) => [-0.62,0.62].forEach((lz) => addBox(cg, 0.24, 0.96, 0.26, mc, lx, 0.48, lz, 0.03)));
      addBox(cg, 1.05, 0.98, 1.92, mc, 0, 1.24, 0, 0.12);
      if (sp) addBox(cg, 1.09, 0.56, 0.72, matDark, 0, 1.38, 0.22, 0.06, false);
      const hp = new THREE.Group(); hp.position.set(0, 1.44, 0.9); cg.add(hp);
      addBox(hp, 0.62, 0.58, 0.66, mc, 0, 0.12, 0.3, 0.08); addBox(hp, 0.54, 0.34, 0.32, new THREE.MeshStandardMaterial({ color: 0xe3b8a8, roughness: 0.85 }), 0, -0.02, 0.64, 0.06);
      const tp = new THREE.Group(); tp.position.set(0, 1.54, -0.96); cg.add(tp); addBox(tp, 0.09, 0.68, 0.09, mc, 0, -0.34, -0.04, 0.02);
      cows.push({ hp, tp, ph });
    });

    // Duck / Koi Pond (NE Bank)
    const PCX = 51.8, PCZ = -78.5, ps = new THREE.Shape(); ps.absellipse(0,0,4.6,4.4,0,Math.PI*2,false,0);
    const pm = new THREE.Mesh(new THREE.ShapeGeometry(ps, 28), matWater); pm.rotation.x = -Math.PI / 2; pm.position.set(PCX, MEADOW_Y+0.016, PCZ); root.add(pm);
    for (let i = 0; i < 24; i++) { const a = (i/24)*Math.PI*2; addBox(root, 1.15, 0.36, 0.92, i%2===0?matStone:matStoneD, PCX+Math.cos(a)*4.75, MEADOW_Y+0.16, PCZ+Math.sin(a)*4.55, 0.1).rotation.y = -a; }
    const swimDucks = [], fishList = [];
    const mkDuck = (mal) => { const d = new THREE.Group(); d.scale.setScalar(1.38); const mb = mal?matStoneD:matWhite, mh = mal?matLeaf:matWhite; addBox(d,0.32,0.22,0.52,mb,0,0.12,0,0.06); addBox(d,0.2,0.24,0.22,mh,0,0.32,0.2,0.05); addBox(d,0.14,0.06,0.16,matYellow,0,0.28,0.34,0.015,false); root.add(d); return d; };
    swimDucks.push({ g: mkDuck(true), r: 2.35, sp: 0.34, ph: 0.4 }); swimDucks.push({ g: mkDuck(false), r: 1.45, sp: -0.4, ph: 3.1 });
    mkDuck(false).position.set(47.2, MEADOW_Y, -74.6); mkDuck(true).position.set(48.8, MEADOW_Y, -73.8);
    const addFish = (cx,cz,rx,rz,sp,ph,m,sc) => { const f = new THREE.Group(); f.scale.setScalar(sc); addBox(f,0.16,0.08,0.44,m,0,MEADOW_Y+0.014,0,0.025,false); addBox(f,0.045,0.1,0.18,matWhite,0,MEADOW_Y+0.014,-0.27,0.01,false); root.add(f); fishList.push({ g:f, cx, cz, rx, rz, sp, ph }); };
    for (let i = 0; i < 3; i++) addFish(PCX, PCZ, 1.6+i*0.8, 1.5+i*0.75, 0.45+i*0.14, i*2.1, i===1?matYellow:matFlower, 1.35);

    // NEW: Kolam Pancing (Fishing Pond with Jetty, Saung, 7 Fish, & 3 Bobbing Rods!)
    const FPX = 53.0, FPZ = -25.0, FPRX = 7.6, FPRZ = 5.6, DOCK_Y = MEADOW_Y + 0.46;
    const fps = new THREE.Shape(); fps.absellipse(0,0,FPRX,FPRZ,0,Math.PI*2,false,0);
    const fpm = new THREE.Mesh(new THREE.ShapeGeometry(fps, 36), matPondW); fpm.rotation.x = -Math.PI / 2; fpm.position.set(FPX, MEADOW_Y+0.022, FPZ); root.add(fpm);
    const fpBed = new THREE.Mesh(new THREE.CircleGeometry(FPRX+0.1, 36), matBed); fpBed.rotation.x = -Math.PI / 2; fpBed.scale.set(1, FPRZ/FPRX, 1); fpBed.position.set(FPX, MEADOW_Y+0.005, FPZ); root.add(fpBed);
    for (let i = 0; i < 34; i++) { const a = (i/34)*Math.PI*2, wx = FPX+Math.cos(a)*(FPRX+0.15), wz = FPZ+Math.sin(a)*(FPRZ+0.15); if (wx < FPX-FPRX+0.8 && Math.abs(wz-FPZ) < 2.2) continue; addBox(root, 1.35, 0.42, 1.05, i%2===0?matStone:matStoneD, wx, MEADOW_Y+0.2, wz, 0.12).rotation.y = -a; }
    const matKoi = new THREE.MeshStandardMaterial({ color: 0xe6642b, roughness: 0.4 }), matSilv = new THREE.MeshStandardMaterial({ color: 0x9fb8c7, roughness: 0.35 });
    [[2.6,2,0.42,0.2,matKoi,1.65],[4.1,3.1,-0.34,1.4,matYellow,1.85],[5.4,3.8,0.28,2.6,matRed,1.5],[3.3,2.6,-0.5,3.7,matSilv,1.75],[4.8,3.5,0.36,4.5,matKoi,1.45]].forEach(([rx,rz,sp,ph,m,sc]) => addFish(FPX,FPZ,rx,rz,sp,ph,m,sc));
    const dk = new THREE.Group(); dk.position.set(FPX-FPRX+0.1, 0, FPZ); root.add(dk);
    addBox(dk, 1.4, 0.14, 3.4, matWoodL, -0.65, (CONC_TOP_Y+DOCK_Y)*0.5-0.04, 0, 0.02).rotation.z = 0.28;
    [0.3,2.6,5].forEach((px) => [-1.45,1.45].forEach((pz) => addCyl(dk, 0.16, 0.19, DOCK_Y+0.12, 10, matWoodD, px, (DOCK_Y+0.12)*0.5-0.06, pz)));
    for (let i = 0; i < 12; i++) addBox(dk, 0.4, 0.09, 3.5, i%2===0?matWood:matWoodL, 0.2+i*0.45, DOCK_Y, 0, 0.01, false);
    [-1.55,1.55].forEach((pz) => { addBox(dk, 0.16, 1.95, 0.16, matWoodD, 5, DOCK_Y+0.96, pz, 0.01); addBox(dk, 0.32, 0.36, 0.32, matPorchL, 5, DOCK_Y+1.85, pz, 0.04, false); });
    addBox(dk, 0.72, 0.1, 2.2, matWoodL, 1.5, DOCK_Y+0.52, -0.1, 0.015);
    addCyl(dk, 0.26, 0.2, 0.44, 12, new THREE.MeshStandardMaterial({color:0x3b729c,roughness:0.42}), 3.8, DOCK_Y+0.24, -1.0);
    const sa = new THREE.Group(); sa.position.set(FPX+0.4, MEADOW_Y, FPZ-FPRZ-2.35); root.add(sa);
    addBox(sa, 6.2, 0.56, 3.8, matWood, 0, 0.28, 0, 0.03);
    [-2.75,2.75].forEach((sx) => [-1.55,1.55].forEach((sz) => addCyl(sa, 0.13, 0.15, 3.45, 10, matWoodD, sx, 2.25, sz)));
    addBox(sa, 7.2, 0.2, 2.9, matThatch, 0, 4.35, 1.12, 0.03).rotation.x = 0.42;
    addBox(sa, 7.2, 0.2, 2.9, matThatch, 0, 4.35, -1.12, 0.03).rotation.x = -0.42;
    addBox(sa, 0.34, 0.38, 0.34, matPorchL, 0, 3.88, 0.2, 0.04, false);
    const fpsg = new THREE.Group(); fpsg.position.set(46.8, MEADOW_Y, -29.8); fpsg.rotation.y = 0.55; root.add(fpsg);
    [-1.45,1.45].forEach((sx) => addBox(fpsg, 0.22, 3.1, 0.22, matWoodD, sx, 1.55, 0, 0.02));
    addBox(fpsg, 3.45, 0.88, 0.14, new THREE.MeshStandardMaterial({ map: createSignTex('KOLAM PANCING', maxAniso, '#eef4f1', '#1f4e56'), roughness: 0.72 }), 0, 2.52, 0.12, 0.02);
    const bobbers = [];
    const addRod = (bp, yaw, fx, fz, ph) => {
      const rg = new THREE.Group(); rg.position.copy(bp); rg.rotation.y = yaw; root.add(rg);
      const pitch = 0.92, plen = 4.6;
      addCyl(rg, 0.022, 0.055, plen, 8, matBamboo, 0, 0.45+Math.cos(pitch)*plen*0.5, Math.sin(pitch)*plen*0.5, pitch, 0, 0, false);
      rg.updateMatrixWorld(true);
      const top = new THREE.Vector3(0, 0.45+Math.cos(pitch)*plen, Math.sin(pitch)*plen).applyMatrix4(rg.matrixWorld);
      const bg = new THREE.Group(); bg.position.set(fx, MEADOW_Y+0.04, fz); root.add(bg);
      addCyl(bg, 0.085, 0.085, 0.1, 10, matWhite, 0, 0.02, 0, 0,0,0, false); addCyl(bg, 0.085, 0.065, 0.11, 10, matRed, 0, 0.11, 0, 0,0,0, false);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([top, new THREE.Vector3(fx, MEADOW_Y+0.26, fz)]), matLine); root.add(line);
      const ripple = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.25, 20), matRipple); ripple.rotation.x = -Math.PI/2; ripple.position.set(fx, MEADOW_Y+0.036, fz); root.add(ripple);
      bobbers.push({ g: bg, line, ripple, fx, fz, ph });
    };
    addRod(new THREE.Vector3(FPX-FPRX+5.05, DOCK_Y, FPZ-0.55), Math.PI*0.5+0.18, FPX+2.1, FPZ-1.2, 0);
    addRod(new THREE.Vector3(FPX-FPRX+5.05, DOCK_Y, FPZ+0.72), Math.PI*0.5-0.28, FPX+1.8, FPZ+2.1, 2.1);
    addRod(new THREE.Vector3(FPX+0.6, MEADOW_Y, FPZ+FPRZ+0.45), Math.PI-0.12, FPX+0.1, FPZ+1.8, 4.3);

    // Village Football Field ("LAPANGAN BOLA") — South Meadow (0, 34)
    const PITCH_CX = 0, PITCH_CZ = 34, TURF_W = 41, TURF_D = 26.4, PITCH_Y = MEADOW_Y + 0.018;
    addPath(-2, 6.95, 2, 19.6, CONC_TOP_Y, matConcPath); addPath(-4.2, 19.4, 4.2, 21.1, CONC_TOP_Y, matConcPath);
    const pitchM = new THREE.Mesh(new THREE.PlaneGeometry(TURF_W, TURF_D), new THREE.MeshStandardMaterial({ map: createPitchTex(maxAniso), roughness: 0.92 }));
    pitchM.rotation.x = -Math.PI/2; pitchM.position.set(PITCH_CX, PITCH_Y, PITCH_CZ); pitchM.receiveShadow = true; root.add(pitchM);
    addBox(root, TURF_W+0.4, 0.12, 0.22, matWoodD, PITCH_CX, MEADOW_Y+0.06, PITCH_CZ+TURF_D*0.5+0.1, 0.02);
    [-1,1].forEach((sx) => addBox(root, 0.22, 0.12, TURF_D+0.2, matWoodD, PITCH_CX+sx*(TURF_W*0.5+0.1), MEADOW_Y+0.06, PITCH_CZ, 0.02));
    const matGNet = new THREE.MeshStandardMaterial({ map: createNetTex(maxAniso, 5, 3), transparent: true, alphaTest: 0.15, side: THREE.DoubleSide, roughness: 0.8 });
    const matSNet = new THREE.MeshStandardMaterial({ map: createNetTex(maxAniso, 9, 4), color: 0xcfd6dc, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide, roughness: 0.85 });
    [-1,1].forEach((ss) => {
      const gg = new THREE.Group(); gg.position.set(PITCH_CX+ss*19.3, MEADOW_Y, PITCH_CZ); gg.rotation.y = ss === -1 ? 0 : Math.PI; root.add(gg);
      [-2.8,2.8].forEach((sz) => { addCyl(gg, 0.11, 0.11, 3.2, 10, matWhite, 0, 1.6, sz); addBox(gg, 2, 0.1, 0.1, matWhite, -1, 0.05, sz, 0.01); addCyl(gg, 0.075, 0.075, 3.05, 8, matWhite, -2, 1.525, sz); addBox(gg, 2, 0.09, 0.09, matWhite, -1, 3.08, sz, 0.01); });
      addCyl(gg, 0.11, 0.11, 5.82, 10, matWhite, 0, 3.2, 0, Math.PI/2, 0, 0); addCyl(gg, 0.075, 0.075, 5.7, 8, matWhite, -2, 3.08, 0, Math.PI/2, 0, 0);
      const bn = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.08), matGNet); bn.position.set(-2, 1.54, 0); bn.rotation.y = Math.PI/2; gg.add(bn);
      const tn = new THREE.Mesh(new THREE.PlaneGeometry(2, 5.6), matGNet); tn.position.set(-1, 3.1, 0); tn.rotation.x = Math.PI/2; gg.add(tn);
      [-2.8,2.8].forEach((sz) => { const sn = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.08), matGNet); sn.position.set(-1, 1.54, sz); gg.add(sn); });
      [-5.4,0,5.4].forEach((pz) => addCyl(gg, 0.08, 0.1, 4.2, 8, matSteel, -2.9, 2.1, pz));
      addBox(gg, 0.09, 0.09, 10.8, matSteel, -2.9, 4.2, 0, 0.01);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 3.95), matSNet); sp.position.set(-2.9, 2.1, 0); sp.rotation.y = Math.PI/2; gg.add(sp);
    });
    [[-19.3,22],[19.3,22],[-19.3,46],[19.3,46]].forEach(([fx,fz], i) => { addCyl(root, 0.045, 0.055, 1.75, 8, matWhite, fx, MEADOW_Y+0.875, fz); addBox(root, 0.55, 0.36, 0.04, i%2===0 ? matRed : matYellow, fx+(fx<0?0.28:-0.28), MEADOW_Y+1.56, fz, 0.01, false); });
    const matBenchB = new THREE.MeshStandardMaterial({ color: 0x3b729c, roughness: 0.42 });
    [[-7.8,matBenchB],[7.8,matRed]].forEach(([bx,sm]) => {
      const bg = new THREE.Group(); bg.position.set(bx, MEADOW_Y, 19.6); root.add(bg);
      addBox(bg, 4.4, 0.14, 1.5, matConc, 0, 0.07, 0, 0.02); [-2.05,0,2.05].forEach((sx) => addBox(bg, 0.12, 2.05, 0.12, matSteel, sx, 1.05, -0.58, 0.01));
      addBox(bg, 4.5, 0.1, 1.55, sm, 0, 2.08, -0.05, 0.02).rotation.x = 0.14; addBox(bg, 4, 0.12, 0.56, matWoodL, 0, 0.62, 0.05, 0.015); addBox(bg, 4, 0.48, 0.1, sm, 0, 0.92, -0.25, 0.015);
    });
    const fbsg = new THREE.Group(); fbsg.position.set(4.5, MEADOW_Y, 18.6); fbsg.rotation.y = 0.28; root.add(fbsg);
    [-1.45,1.45].forEach((sx) => addBox(fbsg, 0.2, 2.9, 0.2, matWoodD, sx, 1.45, 0, 0.02));
    addBox(fbsg, 3.45, 0.88, 0.14, new THREE.MeshStandardMaterial({ map: createSignTex('LAPANGAN BOLA', maxAniso, '#f4f7f2', '#1d4d2c'), roughness: 0.72 }), 0, 2.38, 0.12, 0.02);
    const matStadL = new THREE.MeshStandardMaterial({ color: 0xf7fbff, emissive: 0xffe4a8, emissiveIntensity: 0.25, roughness: 0.18 });
    [[-21.2,20.6],[21.2,20.6],[-21.2,47.4],[21.2,47.4]].forEach(([lx,lz]) => {
      const fg = new THREE.Group(); fg.position.set(lx, MEADOW_Y, lz); fg.lookAt(PITCH_CX, MEADOW_Y, PITCH_CZ); root.add(fg);
      addBox(fg, 0.68, 0.36, 0.68, matConc, 0, 0.18, 0, 0.04); addCyl(fg, 0.14, 0.22, 8.2, 10, matSteel, 0, 4.2, 0); addBox(fg, 1.55, 0.16, 0.18, matSteel, 0, 8.25, 0.18, 0.02).rotation.x = 0.28;
      [-0.46,0.46].forEach((hx) => { addBox(fg, 0.52, 0.38, 0.22, matSteel, hx, 8.32, 0.32, 0.03).rotation.x = 0.45; addBox(fg, 0.4, 0.26, 0.06, matStadL, hx, 8.26, 0.43, 0.01, false).rotation.x = 0.45; });
    });
    const BALL_R = 0.36, soccerBall = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 18, 14), new THREE.MeshStandardMaterial({ map: createBallTex(maxAniso), roughness: 0.46, metalness: 0.04 }));
    soccerBall.position.set(PITCH_CX, PITCH_Y + BALL_R, PITCH_CZ); soccerBall.castShadow = soccerBall.receiveShadow = true; root.add(soccerBall);

    // Luxury 2-Story House ("Rumah Mewah") at SW Plot (-43, 34) + connected driveway & walkway
${LUXURY_HOUSE_BUILDER_JS}
    const luxHouse = buildLuxuryHouseInline(root, maxAniso, MEADOW_Y);
    luxHouse.root.position.set(-43, MEADOW_Y, 34); luxHouse.root.rotation.y = Math.PI;
    const addQuadApron = (x0, z0, x1, z1, zBack) => {
      const sh = new THREE.Shape(); sh.moveTo(x0, -z0); sh.lineTo(x1, -z1); sh.lineTo(x1, -zBack); sh.lineTo(x0, -zBack); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: CONC_TOP_Y, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      const pos = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 0.25, pos.getZ(i) * 0.25);
      uv.needsUpdate = true; const m = new THREE.Mesh(g, matConcPath); m.receiveShadow = true; root.add(m);
    };
    addQuadApron(-51.6, 11.65, -45.8, 13.45, 24.6);
    addQuadApron(-42.45, 14.35, -40.15, 14.95, 24.6);
    addPath(-41.0, 19.4, -4.0, 21.1, CONC_TOP_Y, matConcPath);

    // Area Perkebunan ("PERKEBUNAN DESA") — SE Meadow across South Farm Footbridge
    addPath(4.0, 18.8, 26.2, 20.4, DIRT_TOP_Y, matDirt);
    addPath(24.6, 18.8, 26.4, 29.2, DIRT_TOP_Y, matDirt);
    addPath(24.6, FARM_BRIDGE_Z - 1.15, farmBRx - RIVER_HALF + 0.15, FARM_BRIDGE_Z + 1.15, DIRT_TOP_Y, matDirt);
    addPath(farmBRx + RIVER_HALF - 0.15, FARM_BRIDGE_Z - 1.15, 82.0, FARM_BRIDGE_Z + 1.15, DIRT_TOP_Y, matDirt);
    addPath(65.5, 21.5, 67.6, 51.8, DIRT_TOP_Y, matDirt);
    addPath(48.0, 50.2, 82.0, 52.0, DIRT_TOP_Y, matDirt);
    const matSoilBed = new THREE.MeshStandardMaterial({ color: 0x4f3928, roughness: 0.96 });
    const matCropG = new THREE.MeshStandardMaterial({ color: 0x4d8a3f, roughness: 0.88 });
    const matCropB = new THREE.MeshStandardMaterial({ color: 0x76ad47, roughness: 0.84 });
    const matBanana = new THREE.MeshStandardMaterial({ color: 0xe6be3c, roughness: 0.65 });
    for (let r = 0; r < 3; r++) for (let col = 0; col < 2; col++) {
      const bx = 53.0 + col * 8.2, bz = 34.0 + r * 6.0;
      addBox(root, 6.2, 0.24, 3.2, matWoodD, bx, MEADOW_Y + 0.12, bz, 0.02);
      addBox(root, 5.85, 0.28, 2.85, matSoilBed, bx, MEADOW_Y + 0.15, bz, 0.02);
      [-0.65, 0.65].forEach((rz) => { for (let k = -2; k <= 2; k++) { const cx = bx + k * 1.12, cz = bz + rz;
        if ((r + col) % 2 === 0) { addBox(root, 0.56, 0.42, 0.56, k % 2 === 0 ? matCropG : matCropB, cx, MEADOW_Y + 0.46, cz, 0.1); if (k % 2 === 1) addBox(root, 0.12, 0.12, 0.12, matRed, cx + 0.14, MEADOW_Y + 0.58, cz + 0.12, 0.03, false); }
        else { addCyl(root, 0.04, 0.06, 1.35, 6, matCropG, cx, MEADOW_Y + 0.92, cz); addBox(root, 0.46, 0.52, 0.46, matCropB, cx, MEADOW_Y + 1.32, cz, 0.08); addBox(root, 0.16, 0.34, 0.16, matBanana, cx + 0.18, MEADOW_Y + 1.05, cz, 0.04, false); }
      } });
    }
    [[71.5,24.5,1],[77,24.5,0],[82,24.5,1],[71.5,33,0],[77,33,1],[82,33,0],[71.5,40.5,1],[77,40.5,0],[82,40.5,1],[71.5,47.2,0],[77,47.2,1],[82,47.2,0]].forEach(([ox, oz, ban], idx) => {
      const og = new THREE.Group(); og.position.set(ox, MEADOW_Y, oz); og.rotation.y = idx * 0.7; root.add(og);
      if (ban) { addCyl(og, 0.18, 0.24, 2.5, 8, matCropG, 0, 1.25, 0); for (let f = 0; f < 5; f++) { const a = (f/5)*Math.PI*2, fr = addBox(og, 0.48, 0.08, 1.85, matCropB, Math.sin(a)*0.85, 2.55, Math.cos(a)*0.85, 0.02); fr.rotation.y = a; fr.rotation.x = 0.32; } addBox(og, 0.32, 0.56, 0.32, matBanana, 0.22, 2.05, 0.18, 0.06, false); }
      else { addCyl(og, 0.18, 0.26, 2.2, 8, matWoodD, 0, 1.1, 0); addBox(og, 2.35, 1.45, 2.35, matLeaf, 0, 2.55, 0, 0.25); addBox(og, 1.75, 0.95, 1.75, matLeafL, 0.15, 3.35, -0.1, 0.18); [[-0.85,2.25,0.75],[0.75,2.65,-0.7],[0.4,2.15,0.95]].forEach(([fx,fy,fz]) => addBox(og, 0.24, 0.24, 0.24, matYellow, fx, fy, fz, 0.08, false)); }
    });
    const gub = new THREE.Group(); gub.position.set(55.5, MEADOW_Y, 23.6); root.add(gub);
    addBox(gub, 5.4, 0.38, 3.6, matWoodL, 0, 0.19, 0, 0.02); [-2.4,2.4].forEach((sx) => [-1.5,1.5].forEach((sz) => addCyl(gub, 0.12, 0.14, 3.1, 8, matWoodD, sx, 1.9, sz)));
    addBox(gub, 6.4, 0.18, 2.75, matThatch, 0, 3.85, 1.05, 0.03).rotation.x = 0.4; addBox(gub, 6.4, 0.18, 2.75, matThatch, 0, 3.85, -1.05, 0.03).rotation.x = -0.4;
    addBox(gub, 6.5, 0.2, 0.3, matBamboo, 0, 4.42, 0, 0.03); addBox(gub, 0.3, 0.34, 0.3, matPorchL, 0, 3.45, 0.2, 0.04, false);
    addBox(gub, 0.9, 0.55, 0.72, matWood, -1.4, 0.65, 0.4, 0.02); addBox(gub, 0.72, 0.18, 0.54, matBanana, -1.4, 0.92, 0.4, 0.04, false);
    addBox(gub, 0.9, 0.55, 0.72, matWood, -0.2, 0.65, 0.4, 0.02); addBox(gub, 0.72, 0.18, 0.54, matRed, -0.2, 0.92, 0.4, 0.04, false);
    const wb = new THREE.Group(); wb.position.set(60.5, MEADOW_Y, 24.4); wb.rotation.y = -0.45; root.add(wb);
    addCyl(wb, 0.32, 0.32, 0.12, 12, matDark, 0, 0.32, 0.78, 0, 0, Math.PI / 2); addBox(wb, 0.78, 0.42, 1.05, matWoodL, 0, 0.62, 0.1, 0.03); addBox(wb, 0.64, 0.22, 0.86, matCropB, 0, 0.86, 0.1, 0.05, false);
    [-0.28, 0.28].forEach((hx) => addBox(wb, 0.08, 0.08, 1.4, matWoodD, hx, 0.54, -0.58, 0.01));
    const scr = new THREE.Group(); scr.position.set(64.2, MEADOW_Y, 41.5); scr.rotation.y = -0.6; root.add(scr);
    addCyl(scr, 0.08, 0.09, 2.6, 8, matBamboo, 0, 1.3, 0); addBox(scr, 1.9, 0.1, 0.1, matBamboo, 0, 1.85, 0, 0.01);
    addBox(scr, 0.75, 0.92, 0.36, matBenchB, 0, 1.55, 0, 0.04); addBox(scr, 0.44, 0.46, 0.44, matHay, 0, 2.25, 0, 0.08); addCyl(scr, 0.35, 0.68, 0.26, 10, matThatch, 0, 2.58, 0);
    const fsg = new THREE.Group(); fsg.position.set(47.2, MEADOW_Y, 24.8); fsg.rotation.y = 0.65; root.add(fsg);
    [-1.55, 1.55].forEach((sx) => addBox(fsg, 0.2, 2.95, 0.2, matWoodD, sx, 1.475, 0, 0.02));
    addBox(fsg, 3.65, 0.88, 0.14, new THREE.MeshStandardMaterial({ map: createSignTex('PERKEBUNAN DESA', maxAniso, '#f4f1e4', '#2e5727'), roughness: 0.72 }), 0, 2.42, 0.12, 0.02);
    addBox(fsg, 3.85, 0.12, 0.45, matThatch, 0, 2.94, 0.06, 0.02);

    // Area Sawah Desa ("SAWAH DESA") + Irigasi + Kincir Air + Saung Sawah
    addPath(-26.2, 20.3, -23.8, 53.8, DIRT_TOP_Y, matDirt);
    addPath(-34, 52.3, 31.8, 54.5, DIRT_TOP_Y, matDirt); addPath(30.2, 53.5, 31.8, 81.8, DIRT_TOP_Y, matDirt);
    addPath(-34, 80.5, 31.8, 81.9, DIRT_TOP_Y, matDirt); addPath(-35.2, 53.5, -33.6, 81.8, DIRT_TOP_Y, matDirt);
    const matPem = new THREE.MeshStandardMaterial({ color: 0x765c3b, roughness: 0.96 });
    const matMud = new THREE.MeshStandardMaterial({ color: 0x4f3f2c, roughness: 0.95 });
    const matPadiY = new THREE.MeshStandardMaterial({ color: 0x62a83c, roughness: 0.86 });
    const matPadiYT = new THREE.MeshStandardMaterial({ color: 0x82c44d, roughness: 0.84 });
    const matPadiR = new THREE.MeshStandardMaterial({ color: 0xd4a638, roughness: 0.88 });
    const matPadiRT = new THREE.MeshStandardMaterial({ color: 0xebca54, roughness: 0.85 });
    addBox(root, 63, MEADOW_Y+0.24, 0.95, matPem, -1, (MEADOW_Y+0.24)*0.5, 55.1, 0.04);
    addBox(root, 63, MEADOW_Y+0.24, 0.95, matPem, -1, (MEADOW_Y+0.24)*0.5, 67.6, 0.04);
    addBox(root, 63, MEADOW_Y+0.16, 0.95, matPem, -1, (MEADOW_Y+0.16)*0.5, 80.1, 0.04);
    [-32.5,-11,11,30.2].forEach((bx) => { addBox(root, 0.95, MEADOW_Y+0.24, 13, matPem, bx, (MEADOW_Y+0.24)*0.5, 61.35, 0.04); addBox(root, 0.95, MEADOW_Y+0.16, 13, matPem, bx, (MEADOW_Y+0.16)*0.5, 73.85, 0.04); });
    const pRand = mkRand(3191), riceU = [], riceL = [];
    [[-31.8,-11.7],[-10.3,10.3],[11.7,29.5]].forEach(([x0,x1], col) => {
      const pw = x1 - x0, pcx = (x0 + x1) * 0.5;
      addBox(root, pw, 0.11, 11.6, matMud, pcx, MEADOW_Y+0.055, 61.35, 0, false); addBox(root, pw, 0.02, 11.6, matWater, pcx, MEADOW_Y+0.14, 61.35, 0, false);
      for (let px = x0+1.05; px <= x1-0.95; px += 1.65) for (let pz = 56.4; pz <= 66.3; pz += 1.55) riceU.push([px+(pRand()-0.5)*0.28, MEADOW_Y+0.14, pz+(pRand()-0.5)*0.26, 0.85+pRand()*0.3]);
      addBox(root, pw, 0.05, 11.6, matMud, pcx, MEADOW_Y+0.025, 73.85, 0, false); addBox(root, pw, 0.02, 11.6, matWater, pcx, MEADOW_Y+0.065, 73.85, 0, false);
      for (let px = x0+1.05; px <= x1-0.95; px += 1.65) for (let pz = 69; pz <= 78.8; pz += 1.55) { if (col===2 && px>22 && pz>74.5) continue; riceL.push([px+(pRand()-0.5)*0.26, MEADOW_Y+0.065, pz+(pRand()-0.5)*0.24, 0.92+pRand()*0.32]); }
    });
    const dum = new THREE.Object3D(), colTmp = new THREE.Color();
    const mkRice = (arr, mA, mB) => {
      if (!arr.length) return;
      const iA = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.72, 0.46), mA, arr.length), iB = new THREE.InstancedMesh(new THREE.BoxGeometry(0.58, 0.26, 0.58), mB, arr.length);
      iA.castShadow = iA.receiveShadow = true;
      arr.forEach(([x,y,z,sc], idx) => { dum.position.set(x, y+0.36*sc, z); dum.rotation.set(0, idx*0.7, 0); dum.scale.set(sc,sc,sc); dum.updateMatrix(); iA.setMatrixAt(idx, dum.matrix); dum.position.set(x, y+0.76*sc, z); dum.updateMatrix(); iB.setMatrixAt(idx, dum.matrix); });
      root.add(iA, iB);
    };
    mkRice(riceU, matPadiY, matPadiYT); mkRice(riceL, matPadiR, matPadiRT);
    [[24.4,76.2],[26.2,77.1],[27.8,75.8]].forEach(([sx,sz]) => addCyl(root, 0.24, 0.42, 0.95, 10, matHay, sx, MEADOW_Y+0.52, sz));
    addCyl(root, 0.48, 0.34, 0.58, 12, matWoodL, 23.2, MEADOW_Y+0.34, 78.2);
    const canalRx = riverCenterAtZ(55) - RIVER_HALF + 0.3, cLen = canalRx - 30.2, cMid = (canalRx + 30.2) * 0.5;
    addBox(root, cLen, 0.36, 0.28, matStone, cMid, MEADOW_Y+0.18, 54, 0.02); addBox(root, cLen, 0.36, 0.28, matStone, cMid, MEADOW_Y+0.18, 55.45, 0.02);
    addBox(root, cLen, 0.04, 1.15, matWater, cMid, MEADOW_Y+0.16, 54.72, 0, false); addBox(root, 2, 0.1, 1.8, matWoodL, 31, MEADOW_Y+0.38, 54.72, 0.01);
    const slg = new THREE.Group(); slg.position.set(32.8, MEADOW_Y, 54.72); root.add(slg);
    [-0.72,0.72].forEach((sz) => addBox(slg, 0.18, 1.85, 0.18, matWoodD, 0, 0.925, sz, 0.01)); addBox(slg, 0.22, 0.18, 1.68, matWoodD, 0, 1.82, 0, 0.01); addBox(slg, 0.08, 0.85, 1.22, matWood, 0, 0.65, 0, 0.01);
    const wwm = new THREE.Group(); wwm.position.set(canalRx - 0.65, MEADOW_Y, 54.72); root.add(wwm);
    [-0.62,0.62].forEach((sz) => addBox(wwm, 0.2, 2.1, 0.2, matWoodD, 0, 1.05, sz, 0.01));
    const waterwheel = new THREE.Group(); waterwheel.position.set(0, 1.48, 0); wwm.add(waterwheel);
    addCyl(waterwheel, 0.16, 0.16, 1.45, 10, matWoodD, 0,0,0, Math.PI/2,0,0);
    for (let p = 0; p < 8; p++) { const sp = new THREE.Group(); sp.rotation.z = (p/8)*Math.PI*2; waterwheel.add(sp); addBox(sp, 0.1, 2.95, 0.1, matWood, 0,0,-0.38, 0.01); addBox(sp, 0.1, 2.95, 0.1, matWood, 0,0,0.38, 0.01); addBox(sp, 0.38, 0.09, 0.86, matWoodL, 0, 1.46, 0, 0.01); }
    const ssaw = new THREE.Group(); ssaw.position.set(-37.4, MEADOW_Y, 61.2); ssaw.rotation.y = Math.PI/2; root.add(ssaw);
    addBox(ssaw, 5.8, 0.56, 4.2, matWoodL, 0, 0.28, 0, 0.03); [-2.6,2.6].forEach((sx) => [-1.8,1.8].forEach((sz) => addCyl(ssaw, 0.14, 0.16, 3.85, 10, matWoodD, sx, 2.45, sz)));
    addBox(ssaw, 6.8, 0.2, 2.85, matThatch, 0, 4.82, 1.12, 0.03).rotation.x = 0.42; addBox(ssaw, 6.8, 0.2, 2.85, matThatch, 0, 4.82, -1.12, 0.03).rotation.x = -0.42;
    addBox(ssaw, 6.9, 0.22, 0.32, matBamboo, 0, 5.42, 0, 0.03); addBox(ssaw, 0.34, 0.38, 0.34, matPorchL, 0, 4.25, 0.2, 0.04, false);
    const swSign = new THREE.Group(); swSign.position.set(-21.2, MEADOW_Y, 51.6); swSign.rotation.y = -0.35; root.add(swSign);
    [-1.45,1.45].forEach((sx) => addBox(swSign, 0.2, 2.95, 0.2, matWoodD, sx, 1.475, 0, 0.02));
    addBox(swSign, 3.45, 0.88, 0.14, new THREE.MeshStandardMaterial({ map: createSignTex('SAWAH DESA', maxAniso, '#f4f2e6', '#3d5c25'), roughness: 0.72 }), 0, 2.42, 0.12, 0.02);

    // Kampung Seberang (East of Forest Road z = -20)
    const clothes = [];
    const addClothes = (x, z, ry) => {
      const cg = new THREE.Group(); cg.position.set(x, MEADOW_Y, z); cg.rotation.y = ry; cg.scale.setScalar(1.5); root.add(cg);
      [-1.4,1.4].forEach((sx) => addCyl(cg, 0.055, 0.07, 1.85, 8, matBamboo, sx, 0.925, 0)); addBox(cg, 2.86, 0.03, 0.03, matRope, 0, 1.72, 0, 0, false);
      [0xd96b43,0x4b7ea8,0xf2ede2,0x5c8a66].forEach((c,i) => clothes.push({ m: addBox(cg, 0.5, 0.65, 0.04, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }), -0.96+i*0.64, 1.38, 0, 0.01), ph: i*1.1+x }));
    };
    [[176,-37.5,0,0xf0e9d8,0x738a6e,'#a84f34','#692d1c',0x5c3c24,true],[198,-37.5,0,0xe8ece6,0x8f755a,'#b85c39','#73351f',0x3b6970,false],[176,-2.5,Math.PI,0xf3e6cc,0xb27358,'#944530','#592619',0x45684e,true],[198,-2.5,Math.PI,0xe3e9ec,0x6b7e8a,'#b35337','#6e301e',0x6b4528,false]].forEach(buildVHouse);
    [176,198].forEach((hx) => { addPath(hx-1.65,-30.5,hx+1.65,-24.45,CONC_TOP_Y,matConcPath); addPath(hx-1.65,-15.55,hx+1.65,-9.5,CONC_TOP_Y,matConcPath); addPath(hx-0.95,-45.5,hx+0.95,-41.8,DIRT_TOP_Y,matDirt); addPath(hx-0.95,1.8,hx+0.95,5.5,DIRT_TOP_Y,matDirt); [hx-4.15,hx+4.15].forEach((x) => { addBox(root, 3.8, 1.05, 0.9, matLeaf, x, MEADOW_Y+0.525, -29.2, 0.18); addBox(root, 3.8, 1.05, 0.9, matLeaf, x, MEADOW_Y+0.525, -10.8, 0.18); }); });
    addPath(185.8,-46,188.2,6,DIRT_TOP_Y,matDirt); addPath(170,-46.2,206,-44.2,DIRT_TOP_Y,matDirt); addPath(170,4.2,206,6.2,DIRT_TOP_Y,matDirt);
    addPath(164,-15.55,167.8,-11.8,CONC_TOP_Y,matConcPath); addPath(208.5,-30.2,213.2,-25,CONC_TOP_Y,matConcPath);
    addWell(187,-45.5); addCoop(187,4.2,Math.PI); addChicken(185,2.8,0xf2eee4,1.65,1.4); addChicken(189.2,2.6,0xc97b42,1.35,3.1); addClothes(201.5,4.8,0.12);
    const grd = new THREE.Group(); grd.position.set(165.8, MEADOW_Y, -11.2); grd.rotation.y = Math.PI; root.add(grd);
    addBox(grd, 4.6, 0.48, 3.6, matWoodL, 0, 0.24, 0, 0.03); [-2,2].forEach((sx) => [-1.5,1.5].forEach((sz) => addBox(grd, 0.22, 3.4, 0.22, matWoodD, sx, 2.15, sz, 0.02)));
    addBox(grd, 5.4, 0.18, 2.45, matThatch, 0, 4.3, 0.95, 0.03).rotation.x = 0.42; addBox(grd, 5.4, 0.18, 2.45, matThatch, 0, 4.3, -0.95, 0.03).rotation.x = -0.42;
    addBox(grd, 0.32, 0.36, 0.32, matPorchL, 0, 3.75, 0.3, 0.04, false); addCyl(grd, 0.16, 0.16, 1.05, 10, matBamboo, -1.65, 2.75, 1.38); addBox(grd, 3.2, 0.12, 0.72, matWoodL, 0, 0.98, -1, 0.02);
    const wrg = new THREE.Group(); wrg.position.set(211, MEADOW_Y, -32.2); root.add(wrg);
    addBox(wrg, 5.6, 0.32, 4.2, matConc, 0, 0.16, 0, 0.02); addBox(wrg, 5.2, 3.6, 3.6, new THREE.MeshStandardMaterial({ color: 0xf4ebd2, roughness: 0.9 }), 0, 2.1, -0.1, 0.02);
    addBox(wrg, 5.26, 1, 3.66, new THREE.MeshStandardMaterial({ color: 0x2d6d75, roughness: 0.85 }), 0, 0.82, -0.1, 0.015);
    addBox(wrg, 6.2, 0.18, 2.55, matThatch, 0, 4.45, 0.9, 0.02).rotation.x = 0.4; addBox(wrg, 6.2, 0.18, 2.55, matThatch, 0, 4.45, -1.1, 0.02).rotation.x = -0.4;
    addBox(wrg, 5.8, 0.12, 1.65, matBenchB, 0, 3.15, 2.25, 0.02).rotation.x = 0.25; addBox(wrg, 3.6, 0.16, 0.72, matWoodL, 0, 1.45, 1.85, 0.02);
    addBox(wrg, 2.8, 0.12, 0.56, matWood, 0, 0.72, 2.65, 0.015); addBox(wrg, 0.3, 0.34, 0.3, matPorchL, 0, 3.02, 2.1, 0.04, false);
    [[89.5,-31.8,-0.78,'KAMPUNG SEBERANG ->','#f4f0e4','#264b56'],[162.2,-12.4,-0.68,'KAMPUNG SEBERANG','#f6efe2','#3d4c2c']].forEach(([sx,sz,ry,txt,bg,fg]) => {
      const sgn = new THREE.Group(); sgn.position.set(sx, MEADOW_Y, sz); sgn.rotation.y = ry; root.add(sgn);
      [-1.55,1.55].forEach((px) => addBox(sgn, 0.2, 3, 0.2, matWoodD, px, 1.5, 0, 0.02));
      addBox(sgn, 3.65, 0.88, 0.14, new THREE.MeshStandardMaterial({ map: createSignTex(txt, maxAniso, bg, fg), roughness: 0.72 }), 0, 2.46, 0.12, 0.02);
    });

    // Tall Multi-Tiered Hills & Dense Surrounding Forest (InstancedMesh)
    const nRand = mkRand(73856093);
    const matHillR = new THREE.MeshStandardMaterial({ color: 0x676f75, roughness: 0.95 }), matHillS = new THREE.MeshStandardMaterial({ color: 0x527d46, roughness: 0.94 });
    const matHillG = new THREE.MeshStandardMaterial({ color: 0x618d4e, roughness: 0.92 }), matHillP = new THREE.MeshStandardMaterial({ color: 0x769f5c, roughness: 0.9 });
    const hillSpecs = [
      [-165,-178,48,40,46,0.25,5],[-102,-186,56,44,58,-0.18,6],[-32,-194,62,48,68,0.14,6],[42,-190,58,44,62,-0.22,6],[112,-182,52,42,54,0.3,5],[174,-170,48,38,44,-0.15,5],
      [-68,-148,32,24,28,0.4,4],[8,-152,36,24,31,-0.35,4],[96,-146,30,24,27,0.2,4],
      [-184,-118,44,46,52,0.15,5],[-190,-48,46,52,56,-0.22,6],[-180,22,40,42,42,0.32,5],[-156,86,34,32,26,-0.28,4],
      [202,-124,46,46,52,-0.2,5],[274,-38,48,54,64,0.24,6],[266,36,44,46,48,-0.14,5],[186,102,38,34,30,0.35,4]
    ];
    hillSpecs.forEach(([hx, hz, rx, rz, h, ry, tiers]) => {
      const hg = new THREE.Group(); hg.position.set(hx, 0, hz); hg.rotation.y = ry; root.add(hg);
      let yc = 0;
      for (let t = 0; t < tiers; t++) {
        const sc = 1 - (t / tiers) * 0.68, th = (h / tiers) * (t === 0 ? 1.15 : t === tiers - 1 ? 0.95 : 1), w = rx * 2 * sc, d = rz * 2 * sc, ox = (nRand() - 0.5) * rx * 0.14, oz = (nRand() - 0.5) * rz * 0.14;
        const tm = t === 0 ? matHillR : t < tiers - 2 ? matHillS : t === tiers - 2 ? matHillG : matHillP;
        addBox(hg, w, th, d, tm, ox, yc + th * 0.5, oz); if (t === 0) addBox(hg, w + 0.6, 0.85, d + 0.6, matHillS, ox, yc + th - 0.3, oz, 0, false);
        yc += th * 0.92;
      }
      addCyl(hg, rx * 0.18, rx * 0.34, h * 0.45, 6, matHillR, rx * 0.38, h * 0.22, rz * 0.22);
    });
    const inCore = (x, z) =>
      (x > -90 && x < 94 && z > -96 && z < 59) ||
      (x > -42 && x < 54 && z >= 52 && z <= 88) ||
      (x > 156 && x < 230 && z > -52 && z < 12) ||
      (z > -125 && z < 84 && Math.abs(x - riverCenterAtZ(Math.max(-108, Math.min(66, z)))) < 8.5) ||
      (z >= 58 && z < 118 && Math.abs(x) < 56) ||
      forestPts.some((p) => (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < 125);
    const inHill = (x, z) => hillSpecs.some(([hx, hz, rx, rz]) => Math.abs(x - hx) / rx < 0.92 && Math.abs(z - hz) / rz < 0.92);
    const broadT = [], pineT = [], shrubs = [], rocks = [], placedXY = [];
    const bTints = [0x3b6e35, 0x457d3d, 0x528b44, 0x356430, 0x5d944c], pTints = [0x2a5332, 0x315f38, 0x3b6b3e, 0x24492b], rTints = [0x6f767d, 0x5c636a, 0x7e848a];
    [[-148,164,-144,-97,125,0.45],[-146,-91,-98,74,95,0.35],[95,156,-98,-28,58,0.38],[95,156,-14,76,60,0.35],[156,238,-98,-52,48,0.4],[156,238,12,78,52,0.35],[228,248,-66,22,42,0.4],[-136,-62,59,92,38,0.25],[62,142,59,92,40,0.25]].forEach(([x0,x1,z0,z1,cnt,pr]) => {
      let pl = 0, tr = 0; while (pl < cnt && tr < cnt * 6) { tr++; const x = x0 + nRand() * (x1 - x0), z = z0 + nRand() * (z1 - z0);
        if (inCore(x, z) || inHill(x, z) || placedXY.some(([px, pz]) => (px - x) * (px - x) + (pz - z) * (pz - z) < 27)) continue;
        placedXY.push([x, z]); pl++; const sc = 1.45 + nRand() * 0.95, yaw = nRand() * Math.PI * 2;
        if (nRand() < pr) pineT.push({ x, y: MEADOW_Y, z, sx: sc, sy: sc, sz: sc, yaw, tint: pTints[(nRand() * pTints.length) | 0] });
        else broadT.push({ x, y: MEADOW_Y, z, sx: sc, sy: sc, sz: sc, yaw, tint: bTints[(nRand() * bTints.length) | 0] });
      }
    });
    for (let i = 0; i < 290; i++) { const x = -146 + nRand() * 392, z = -144 + nRand() * 236; if (!inCore(x, z) && !inHill(x, z)) { const sc = 0.9 + nRand() * 1.1; shrubs.push({ x, y: MEADOW_Y, z, sx: sc, sy: sc, sz: sc, yaw: nRand() * Math.PI, tint: bTints[(nRand() * bTints.length) | 0] }); } }
    for (let i = 0; i < 96; i++) { const x = -148 + nRand() * 396, z = -146 + nRand() * 234; if (!inCore(x, z) && !inHill(x, z)) { const s = 0.9 + nRand() * 1.6; rocks.push({ x, y: MEADOW_Y, z, sx: s * (0.9 + nRand() * 0.5), sy: s * (0.55 + nRand() * 0.4), sz: s * (0.9 + nRand() * 0.5), yaw: nRand() * Math.PI, tint: rTints[(nRand() * rTints.length) | 0] }); } }
    const mkInst = (geo, mat, arr, yOff, cs = true, tint = true) => {
      if (!arr.length) return; const m = new THREE.InstancedMesh(geo, mat, arr.length); m.castShadow = cs; m.receiveShadow = true;
      for (let i = 0; i < arr.length; i++) { const it = arr[i]; dum.position.set(it.x, it.y + yOff * it.sy, it.z); dum.rotation.set(0, it.yaw, 0); dum.scale.set(it.sx, it.sy, it.sz); dum.updateMatrix(); m.setMatrixAt(i, dum.matrix); if (tint && it.tint !== undefined) m.setColorAt(i, colTmp.setHex(it.tint)); }
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); root.add(m);
    };
    const matFL = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    mkInst(new THREE.BoxGeometry(0.62, 2.5, 0.62), matWoodD, broadT, 1.25, true, false);
    mkInst(new THREE.BoxGeometry(2.9, 1.45, 2.7), matFL, broadT, 2.95, true, true);
    mkInst(new THREE.BoxGeometry(2.2, 1.15, 2.1), matFL, broadT, 3.95, true, true);
    mkInst(new THREE.BoxGeometry(1.35, 0.85, 1.35), matFL, broadT, 4.72, false, true);
    mkInst(new THREE.CylinderGeometry(0.22, 0.34, 2.8, 7), matWoodD, pineT, 1.4, true, false);
    mkInst(new THREE.ConeGeometry(1.75, 2.4, 7), matFL, pineT, 3.1, true, true);
    mkInst(new THREE.ConeGeometry(1.35, 2.1, 7), matFL, pineT, 4.35, true, true);
    mkInst(new THREE.ConeGeometry(0.92, 1.75, 7), matFL, pineT, 5.45, false, true);
    mkInst(new THREE.BoxGeometry(1.45, 0.82, 1.35), matFL, shrubs, 0.41, false, true);
    mkInst(new THREE.DodecahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 }), rocks, 0.36, true, true);

    // Clotheslines, Hedges, Parked Moto & Village Signpost
    addClothes(-4.5, -76.5, 0.15); addClothes(-4.5, -23.8, -0.1);
    [-19,0,19].forEach((hx) => { [hx-4.15,hx+4.15].forEach((x) => { addBox(root, 3.8, 1.05, 0.9, matLeaf, x, MEADOW_Y+0.525, -60.8, 0.18); addBox(root, 3.8, 1.05, 0.9, matLeaf, x, MEADOW_Y+0.525, -39.2, 0.18); }); });
    const mg = new THREE.Group(); mg.position.set(-24.8, CONC_TOP_Y-0.005, -38.8); mg.rotation.set(0,0.58,-0.07); mg.scale.setScalar(1.45); root.add(mg);
    [-0.68,0.68].forEach((wz) => addCyl(mg,0.3,0.3,0.14,14,matDark,0,0.3,wz,0,0,Math.PI/2));
    addBox(mg,0.44,0.4,0.88,new THREE.MeshStandardMaterial({color:0x3b6e78,roughness:0.36}),0,0.62,-0.45,0.06); addBox(mg,0.82,0.08,0.08,matSteel,0,1.06,0.48,0.02);
    const sg = new THREE.Group(); sg.position.set(27.5, MEADOW_Y, -60.5); sg.rotation.y = 0.35; sg.scale.setScalar(1.45); root.add(sg);
    [-0.95,0.95].forEach((sx) => addBox(sg, 0.16, 2.05, 0.16, matWoodD, sx, 1.025, 0, 0.015));
    addBox(sg, 2.25, 0.58, 0.1, new THREE.MeshStandardMaterial({ map: createSignTex('DESA ASRI', maxAniso), roughness: 0.78 }), 0, 1.65, 0.08, 0.015);

    // Shade Trees
    [[-21.5,-87.5,2.05],[2.5,-88,2.15],[22.5,-88.2,1.95],[62,-72.5,2.05],[61.5,-86.5,2.15],[-51.8,-74,2.2],[-52,-89.5,2],[-19.5,-14.8,1.48],[-2,-14.6,1.42],[15,-14.8,1.52],[66.2,-29.5,1.92],[63.8,-14.8,1.85],[-42.5,-27,2],[-42,-14.2,1.65],[-81.5,-50,2.25],[88,-40,2.2],[-80,-10,2],[86.5,-4.5,2.1],[164,-34,1.95],[224,-33,2.05],[224,-7,2]].forEach(([x,z,sc]) => {
      const tg = new THREE.Group(); tg.position.set(x, MEADOW_Y, z); tg.scale.setScalar(sc); root.add(tg);
      addBox(tg, 0.56, 2.05, 0.56, matWoodD, 0, 1.025, 0, 0.05); addBox(tg, 2.8, 1.45, 2.6, matLeaf, 0, 2.55, 0, 0.22); addBox(tg, 2.15, 1.2, 2.05, matLeafL, 0.25, 3.5, -0.15, 0.18);
    });

    // 16 Main Loop Poles + 6 Forest Road Poles + Connected Overhead Cables
    const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), pt = new THREE.Vector3(), tan = new THREE.Vector3();
    const findVU = (tx) => findClosest(tx, -50.0, (z) => z < -42).u;
    const poleUs = [0.01,0.068,0.128,0.184,0.268,0.328,0.388,0.452,findVU(49.5),findVU(25.8),findVU(6.6),findVU(-6.6),findVU(-25.8),findVU(-49.5),0.822,0.896];
    const poleOffset = ROAD_HALF + CURB_WIDTH + 1.25, anchors = [[],[],[]], fAnchors = [[],[],[]], lampLights = [], coneGeo = new THREE.ConeGeometry(4.2, 8.6, 16, 1, true);
    const mkPole = (px, pz, lx, lz, anc, hasL) => {
      const pg = new THREE.Group(); pg.position.set(px, SHOULDER_TOP_Y, pz); pg.lookAt(lx, SHOULDER_TOP_Y, lz); root.add(pg);
      addBox(pg, 0.96, 0.48, 0.96, matConcD, 0, 0.24, 0, 0.05); addCyl(pg, 0.28, 0.36, 11.0, 10, matConc, 0, 5.6, 0); addCyl(pg, 0.34, 0.36, 1.05, 10, matHazard, 0, 1.95, 0);
      addBox(pg, 0.18, 0.24, 2.95, matSteel, 0, 10.35, 0, 0.02); pg.updateMatrixWorld(true);
      [-1.22, 0, 1.22].forEach((iz, k) => { addCyl(pg, 0.085, 0.11, 0.32, 8, matIns, 0, 10.62, iz); anc[k].push(new THREE.Vector3(0, 10.76, iz).applyMatrix4(pg.matrixWorld)); });
      addBox(pg, 0.14, 0.14, 2.25, matSteel, 0, 8.75, 1.12, 0.02); addBox(pg, 0.62, 0.22, 0.96, matSteel, 0, 9.18, 3.15, 0.04); addBox(pg, 0.48, 0.08, 0.76, lampMat, 0, 9.06, 3.15, 0.02, false);
      const cone = new THREE.Mesh(coneGeo, glowMat); cone.position.set(0, 4.75, 3.15); pg.add(cone);
      if (hasL) { const pl = new THREE.PointLight(0xffd38a, 0, 26, 1.6); pl.position.set(0, 8.5, 3.15); pg.add(pl); lampLights.push(pl); }
    };
    for (let i = 0; i < POLE_COUNT; i++) {
      curve.getPointAt(poleUs[i], pt); curve.getTangentAt(poleUs[i], tan).normalize(); side.crossVectors(tan, up).normalize();
      const px = pt.x + side.x * poleOffset, pz = pt.z + side.z * poleOffset;
      mkPole(px, pz, px - side.x * 6, pz - side.z * 6, anchors, i % 2 === 0);
    }
    const fOff = FOREST_HALF + FOREST_CURB + 1.05;
    [0.14,0.3,0.46,0.62,0.78,0.94].forEach((u, i) => {
      forestCurve.getPointAt(u, pt); forestCurve.getTangentAt(u, tan).normalize(); side.crossVectors(tan, up).normalize();
      const px = pt.x - side.x * fOff, pz = pt.z - side.z * fOff;
      mkPole(px, pz, px + side.x * 6, pz + side.z * 6, fAnchors, i % 2 === 0);
    });
    const mkWire = (a, b) => { const sag = Math.min(1.55, a.distanceTo(b) * 0.052); const q1 = a.clone().lerp(b, 0.25), m = a.clone().lerp(b, 0.5), q2 = a.clone().lerp(b, 0.75); q1.y -= sag * 0.74; m.y -= sag; q2.y -= sag * 0.74; root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a,q1,m,q2,b]), 14, 0.055, 6, false), matCable)); };
    anchors.forEach((arr, wi) => { for (let i = 0; i < arr.length; i++) mkWire(arr[i], arr[(i + 1) % arr.length]); mkWire(arr[5], fAnchors[wi][0]); for (let i = 0; i < fAnchors[wi].length - 1; i++) mkWire(fAnchors[wi][i], fAnchors[wi][i + 1]); });

    const FOCUS_PRESETS = {
      desa:       { pos: [-8.0, 68.0, 96.0],  target: [10.0, 2.5, -42.0] },
      lapangan:   { pos: [22.0, 26.0, 66.0],  target: [0.0, 1.5, 34.0] },
      rumahMewah: { pos: [-16.0, 19.0, 56.0], target: [-43.0, 5.5, 34.0] },
      sawah:      { pos: [-18.0, 26.0, 108.0], target: [2.0, 1.8, 66.0] },
      kampung:    { pos: [-42.0, 24.0, -18.0], target: [2.0, 3.2, -50.0] },
      kampung2:   { pos: [128.0, 32.0, 22.0], target: [188.0, 2.5, -20.0] },
      kolam:      { pos: [32.0, 18.5, -2.0],  target: [53.0, 1.5, -25.0] },
      perkebunan: { pos: [40.0, 21.0, 66.0],  target: [64.0, 2.0, 37.0] },
      bukit:      { pos: [-65.0, 74.0, 138.0], target: [0.0, 14.0, -88.0] },
      kedai:      { pos: [38.0, 15.0, -56.0],  target: [45.5, 2.2, -72.0] },
    };
    let lampForce = false, panMode = false, camTransition = false, elapsed = 0, last = performance.now();
    const lampBtn = document.getElementById('lampBtn'), navBtn = document.getElementById('navBtn');
    const focusBtns = Array.from(document.querySelectorAll('[data-focus]'));
    const applyNav = () => {
      if (panMode) { controls.mouseButtons.LEFT = THREE.MOUSE.PAN; controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE; controls.touches.ONE = THREE.TOUCH.PAN; controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE; }
      else { controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE; controls.mouseButtons.RIGHT = THREE.MOUSE.PAN; controls.touches.ONE = THREE.TOUCH.ROTATE; controls.touches.TWO = THREE.TOUCH.DOLLY_PAN; }
      navBtn.classList.toggle('active', panMode); navBtn.textContent = panMode ? 'Mode: Geser' : 'Mode: Putar';
    };
    navBtn.addEventListener('click', () => { panMode = !panMode; applyNav(); });
    const setFocus = (id) => {
      const pr = FOCUS_PRESETS[id] || FOCUS_PRESETS.desa;
      goalPos.set(pr.pos[0], pr.pos[1], pr.pos[2]); goalTarget.set(pr.target[0], pr.target[1], pr.target[2]); camTransition = true;
      focusBtns.forEach((b) => b.classList.toggle('active', b.dataset.focus === id));
    };
    focusBtns.forEach((b) => b.addEventListener('click', () => setFocus(b.dataset.focus)));
    lampBtn.addEventListener('click', () => { lampForce = !lampForce; lampBtn.classList.toggle('active', lampForce); lampBtn.textContent = lampForce ? 'Lampu: Nyala' : 'Lampu: Otomatis'; });
    const timeSiangBtn = document.getElementById('timeSiang');
    const timeSoreBtn = document.getElementById('timeSore');
    const timeMalamBtn = document.getElementById('timeMalam');
    const timeAutoBtn = document.getElementById('timeAuto');
    const updateTimeUI = () => {
      timeSiangBtn.classList.toggle('active', currentTime === 'siang');
      timeSoreBtn.classList.toggle('active', currentTime === 'sore');
      timeMalamBtn.classList.toggle('active', currentTime === 'malam');
      timeAutoBtn.classList.toggle('active', autoCycle);
      timeAutoBtn.textContent = autoCycle ? 'Auto: Nyala' : 'Auto: Mati';
    };
    timeSiangBtn.addEventListener('click', () => { autoCycle = false; currentTime = 'siang'; targetProgress = 0.28; updateTimeUI(); });
    timeSoreBtn.addEventListener('click', () => { autoCycle = false; currentTime = 'sore'; targetProgress = 0.06; updateTimeUI(); });
    timeMalamBtn.addEventListener('click', () => { autoCycle = false; currentTime = 'malam'; targetProgress = 0.78; updateTimeUI(); });
    timeAutoBtn.addEventListener('click', () => { autoCycle = !autoCycle; updateTimeUI(); });
    document.getElementById('resetBtn').addEventListener('click', () => setFocus('desa'));
    document.getElementById('themeBtn').addEventListener('click', () => { currentTheme = currentTheme === 'light' ? 'dark' : 'light'; document.documentElement.classList.toggle('dark', currentTheme === 'dark'); });
    controls.addEventListener('start', () => { camTransition = false; });

    renderer.domElement.tabIndex = 0; renderer.domElement.style.outline = 'none';
    renderer.domElement.addEventListener('pointerdown', () => renderer.domElement.focus({ preventScroll: true }));
    const keys = new Set(), flyF = new THREE.Vector3(), flyR = new THREE.Vector3(), flyM = new THREE.Vector3();
    window.addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
    window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => keys.clear());

    const tmpC = new THREE.Color(), damp = THREE.MathUtils.damp;
    function animate() {
      requestAnimationFrame(animate);
      const now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; elapsed += dt;
      if (autoCycle) {
        timeProgress = (timeProgress + dt / 60) % 1.0;
        if (timeProgress >= 0.18 && timeProgress < 0.92) {
          currentTime = 'siang';
        } else if ((timeProgress >= 0.02 && timeProgress < 0.18) || (timeProgress >= 0.92 && timeProgress < 0.98)) {
          currentTime = 'sore';
        } else {
          currentTime = 'malam';
        }
        updateTimeUI();
      } else {
        let diff = targetProgress - timeProgress;
        while (diff > 0.5) diff -= 1.0;
        while (diff < -0.5) diff += 1.0;
        timeProgress = (timeProgress + diff * Math.min(1.0, 4.0 * dt) + 1.0) % 1.0;
      }

      const orbitAng = timeProgress * Math.PI * 2;
      const cosA = Math.cos(orbitAng), sinA = Math.sin(orbitAng);
      const celDirX = cosA, celDirY = sinA, celDirZ = Math.sin(orbitAng * 0.5) * 0.35;
      const cLen = Math.hypot(celDirX, celDirY, celDirZ) || 1;
      const ndx = celDirX / cLen, ndy = celDirY / cLen, ndz = celDirZ / cLen;

      const celRadius = 240;
      const cx = controls.target.x, cy = controls.target.y, cz = controls.target.z;
      sunGroup.position.set(cx + ndx * celRadius, cy + Math.max(-40, ndy * celRadius), cz + ndz * celRadius);
      moonGroup.position.set(cx - ndx * celRadius, cy + Math.max(-40, -ndy * celRadius), cz - ndz * celRadius);

      const activeSun = ndy > -0.05;
      const lx = activeSun ? ndx : -ndx;
      const ly = Math.max(0.22, activeSun ? ndy : -ndy);
      const lz = activeSun ? ndz : -ndz;
      const lLen = Math.hypot(lx, ly, lz) || 1;
      const shDist = 155;
      keyLight.position.set(keyLight.target.position.x + (lx / lLen) * shDist, keyLight.target.position.y + (ly / lLen) * shDist, keyLight.target.position.z + (lz / lLen) * shDist);

      let wSiang = 0, wSore = 0, wMalam = 0;
      if (timeProgress >= 0.20 && timeProgress <= 0.88) {
        wSiang = 1.0;
      } else if (timeProgress > 0.88 && timeProgress < 0.98) {
        const u = (timeProgress - 0.88) / 0.10;
        wSiang = 1 - u; wMalam = u;
      } else if (timeProgress >= 0.98 || timeProgress <= 0.02) {
        wMalam = 1.0;
      } else if (timeProgress > 0.02 && timeProgress < 0.12) {
        const u = (timeProgress - 0.02) / 0.10;
        wMalam = 1 - u; wSore = u;
      } else if (timeProgress >= 0.12 && timeProgress <= 0.14) {
        wSore = 1.0;
      } else {
        const u = (timeProgress - 0.14) / 0.06;
        wSore = 1 - u; wSiang = u;
      }

      const pS = TIME_PALS.siang[currentTheme], pD = TIME_PALS.sore[currentTheme], pN = TIME_PALS.malam[currentTheme];
      const mixCol = (cA, cB, cC) => tmpC.setHex(cA).multiplyScalar(wSiang).add(new THREE.Color(cB).multiplyScalar(wSore)).add(new THREE.Color(cC).multiplyScalar(wMalam));
      const mixNum = (nA, nB, nC) => nA * wSiang + nB * wSore + nC * wMalam;

      const tk = 1 - Math.exp(-6.5 * dt);
      scene.background.lerp(mixCol(pS.bg, pD.bg, pN.bg), tk);
      scene.fog.color.lerp(mixCol(pS.fog, pD.fog, pN.fog), tk);
      floorMat.color.lerp(mixCol(pS.floor, pD.floor, pN.floor), tk);
      hemi.color.lerp(mixCol(pS.hemiSky, pD.hemiSky, pN.hemiSky), tk);
      hemi.groundColor.lerp(mixCol(pS.hemiGnd, pD.hemiGnd, pN.hemiGnd), tk);
      hemi.intensity = damp(hemi.intensity, mixNum(pS.hemiInt, pD.hemiInt, pN.hemiInt), 6.5, dt);

      keyLight.color.lerp(mixCol(pS.keyCol, pD.keyCol, pN.keyCol), tk);
      keyLight.intensity = damp(keyLight.intensity, mixNum(pS.keyInt, pD.keyInt, pN.keyInt), 6.5, dt);
      fillLight.color.lerp(mixCol(pS.fillCol, pD.fillCol, pN.fillCol), tk);
      fillLight.intensity = damp(fillLight.intensity, mixNum(pS.fillInt, pD.fillInt, pN.fillInt), 6.5, dt);
      rimLight.color.lerp(mixCol(pS.rimCol, pD.rimCol, pN.rimCol), tk);
      rimLight.intensity = damp(rimLight.intensity, mixNum(pS.rimInt, pD.rimInt, pN.rimInt), 6.5, dt);

      starsMat.opacity = damp(starsMat.opacity, mixNum(pS.starOpacity, pD.starOpacity, pN.starOpacity), 4.5, dt);
      const sunS = THREE.MathUtils.clamp(mixNum(pS.sunScale, pD.sunScale, pN.sunScale) * Math.max(0, ndy + 0.15) * 1.05, 0.001, 1.4);
      sunGroup.scale.setScalar(sunS);
      const moonS = THREE.MathUtils.clamp(mixNum(pS.moonScale, pD.moonScale, pN.moonScale) * Math.max(0, -ndy + 0.15) * 1.05, 0.001, 1.4);
      moonGroup.scale.setScalar(moonS);

      const nightFactor = wMalam + wSore * 0.45;
      const lit = lampForce || nightFactor > 0.45;
      lampMat.emissiveIntensity = damp(lampMat.emissiveIntensity, lit ? 2.1 : 0.45, 5.5, dt);
      matWin.emissiveIntensity = damp(matWin.emissiveIntensity, lit ? 1.35 : 0.12, 5.5, dt);
      matPorchL.emissiveIntensity = damp(matPorchL.emissiveIntensity, lit ? 2.1 : 0.35, 5.5, dt);
      matStadL.emissiveIntensity = damp(matStadL.emissiveIntensity, lit ? 2.25 : 0.25, 5.5, dt);
      glowMat.opacity = damp(glowMat.opacity, lit ? (currentTheme === 'dark' ? 0.14 : 0.06) : 0.0, 5.5, dt);
      const tl = lit ? (currentTheme === 'dark' ? 18 : 6) : 0; lampLights.forEach((pl) => { pl.intensity = damp(pl.intensity, tl, 5.5, dt); });
      waterTex.offset.y -= dt * 0.26;
      waterwheel.rotation.z -= dt * 0.85;
      luxHouse.update(dt, lit);
      const bt = elapsed * 0.55, bx = PITCH_CX + Math.sin(bt) * 11.5, bz = PITCH_CZ + Math.sin(bt * 2) * 5.2, bdx = Math.cos(bt) * 11.5 * 0.55, bdz = Math.cos(bt * 2) * 5.2 * 1.1;
      soccerBall.position.set(bx, PITCH_Y + BALL_R + Math.abs(Math.sin(elapsed * 2.3)) * 0.42, bz); soccerBall.rotation.x += (bdz * dt) / BALL_R; soccerBall.rotation.z -= (bdx * dt) / BALL_R;
      cows.forEach((c) => { c.hp.rotation.x = 0.28 + Math.max(0, Math.sin(elapsed * 0.65 + c.ph)) * 0.48; c.tp.rotation.z = Math.sin(elapsed * 2.4 + c.ph) * 0.22; });
      swimDucks.forEach((d) => { const a = elapsed * d.sp + d.ph; d.g.position.set(PCX + Math.cos(a) * d.r, MEADOW_Y + 0.016 + Math.sin(elapsed * 2.6 + d.ph) * 0.02, PCZ + Math.sin(a) * d.r); d.g.rotation.y = d.sp > 0 ? -a : -a + Math.PI; });
      fishList.forEach((f) => { const a = -elapsed * f.sp + f.ph; const x = f.cx + Math.cos(a) * f.rx, z = f.cz + Math.sin(a) * f.rz; const dx = -Math.sin(a) * f.rx * -f.sp, dz = Math.cos(a) * f.rz * -f.sp; f.g.position.set(x, 0, z); f.g.rotation.y = Math.atan2(dx, dz); });
      bobbers.forEach((b) => { const nib = Math.max(0, Math.sin(elapsed * 0.9 + b.ph)) > 0.9 ? Math.sin(elapsed * 11) * 0.065 : 0; const by = MEADOW_Y + 0.04 + Math.sin(elapsed * 2.4 + b.ph) * 0.03 + nib; b.g.position.set(b.fx, by, b.fz); const pa = b.line.geometry.getAttribute('position'); pa.setXYZ(1, b.fx, by + 0.22, b.fz); pa.needsUpdate = true; b.ripple.scale.setScalar(0.85 + ((elapsed * 0.65 + b.ph * 0.37) % 1) * 3.2); });
      chickens.forEach((c) => { c.g.position.x = c.bx + Math.sin(elapsed * 0.45 + c.ph) * 0.48; c.g.position.z = c.bz + Math.cos(elapsed * 0.38 + c.ph) * 0.38; c.g.rotation.x = Math.sin(elapsed * 1.9 + c.ph * 2.1) > 0.72 ? 0.38 : 0; });
      clothes.forEach((c) => { c.m.rotation.x = Math.sin(elapsed * 1.85 + c.ph) * 0.09; });
      if (camTransition) { camera.position.lerp(goalPos, tk); controls.target.lerp(goalTarget, tk); if (camera.position.distanceTo(goalPos) < 0.04 && controls.target.distanceTo(goalTarget) < 0.04) { camera.position.copy(goalPos); controls.target.copy(goalTarget); camTransition = false; } }
      const fwd = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      const rgt = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const upi = (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0);
      if (fwd || rgt || upi) {
        camTransition = false; flyF.subVectors(controls.target, camera.position); flyF.y = 0; if (flyF.lengthSq() > 1e-6) flyF.normalize(); else flyF.set(0, 0, -1); flyR.set(-flyF.z, 0, flyF.x);
        const spd = keys.has('shift') ? 68 : 34; flyM.set(0, 0, 0); if (fwd) flyM.addScaledVector(flyF, fwd); if (rgt) flyM.addScaledVector(flyR, rgt); if (flyM.lengthSq() > 1e-6) flyM.normalize().multiplyScalar(spd * dt); flyM.y = upi * spd * 0.65 * dt;
        camera.position.add(flyM); controls.target.add(flyM);
      }
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -185, 275); controls.target.z = THREE.MathUtils.clamp(controls.target.z, -185, 185); controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.5, 95); camera.position.y = Math.max(1.5, Math.min(185, camera.position.y));
      controls.update(); renderer.render(scene, camera);
    }
    animate();
    window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
  </script>
</body>
</html>`;
}

export function buildRumahHtml(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Rumah Mewah 2 Lantai 3D</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root { --bg: #eaeff2; --surface: #ffffff; --surface-muted: #f1f4f6; --border: rgba(15,23,42,0.12); --text: #0f172a; --accent: #d96b43; --shadow: 0 10px 30px rgba(15,23,42,0.1); }
    html.dark { --bg: #14181f; --surface: #1c222c; --surface-muted: #262e3a; --border: rgba(255,255,255,0.12); --text: #f1f5f9; --shadow: 0 12px 34px rgba(0,0,0,0.42); }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: var(--bg); color: var(--text); font-family: "Plus Jakarta Sans", system-ui, sans-serif; }
    #app { position: fixed; inset: 0; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }
    .topbar { position: fixed; top: 0; left: 0; right: 0; z-index: 30; background: var(--surface); border-bottom: 1px solid var(--border); padding-top: env(safe-area-inset-top); }
    .topbar-inner { height: 48px; max-width: 1440px; margin: 0 auto; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .topbar h1 { margin: 0; font-size: 14px; font-weight: 700; letter-spacing: -0.02em; }
    .top-actions { display: flex; gap: 6px; }
    .icon-btn { width: 36px; height: 36px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
    .dock { position: fixed; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 20; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 8px 12px; box-shadow: var(--shadow); display: flex; align-items: center; gap: 8px; }
    .btn { appearance: none; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); font-family: inherit; font-size: 12px; font-weight: 600; height: 36px; padding: 0 14px; border-radius: 10px; cursor: pointer; white-space: nowrap; }
    .btn.active { background: var(--accent); border-color: var(--accent); color: #ffffff; }
    @media (min-width: 720px) { .topbar-inner { height: 56px; padding: 0 20px; } .topbar h1 { font-size: 16px; } }
  </style>
  <script type="importmap">
    { "imports": { "three": "https://unpkg.com/three@0.170.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/" } }
  </script>
</head>
<body>
  <div id="app"></div>
  <header class="topbar">
    <div class="topbar-inner">
      <h1>Rumah Mewah 2 Lantai</h1>
      <div class="top-actions">
        <button class="icon-btn" id="themeBtn" title="Ganti Tema" aria-label="Ganti Tema">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
        </button>
        <button class="icon-btn" id="resetBtn" title="Reset Kamera" aria-label="Reset Kamera">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
      </div>
    </div>
  </header>
  <div class="dock"><button class="btn" id="lampBtn" type="button">Lampu: Otomatis</button></div>
  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
    import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

    const TIME_PALS = {
      siang: {
        light: { bg: 0x98c9f5, fog: 0xa6d4fa, floor: 0xe4e9ed, hemiSky: 0xf4f9ff, hemiGnd: 0xc8bcad, hemiInt: 1.08, keyCol: 0xfffaea, keyInt: 2.35, fillCol: 0xd8e8f8, fillInt: 0.8, rimCol: 0xffffff, rimInt: 0.9, starOpacity: 0.0, sunEmissive: 0xffdf78, sunScale: 1.0, moonEmissive: 0x223344, moonScale: 0.0, sunArc: 0.28 },
        dark:  { bg: 0x1a2636, fog: 0x1f2e42, floor: 0x202936, hemiSky: 0x8ab2dc, hemiGnd: 0x24201c, hemiInt: 0.72, keyCol: 0xffeccb, keyInt: 1.9, fillCol: 0x6e9ecb, fillInt: 0.55, rimCol: 0xaad4e6, rimInt: 1.1, starOpacity: 0.0, sunEmissive: 0xffc85e, sunScale: 0.9, moonEmissive: 0x334455, moonScale: 0.0, sunArc: 0.28 }
      },
      sore: {
        light: { bg: 0xe07f4a, fog: 0xe58b58, floor: 0xd8c2af, hemiSky: 0xffcaa2, hemiGnd: 0x8a5438, hemiInt: 0.88, keyCol: 0xff9c55, keyInt: 2.1, fillCol: 0x8e5e78, fillInt: 0.65, rimCol: 0xffcf99, rimInt: 1.15, starOpacity: 0.18, sunEmissive: 0xff7033, sunScale: 1.22, moonEmissive: 0x889bb0, moonScale: 0.6, sunArc: 0.06 },
        dark:  { bg: 0x2c1724, fog: 0x361c2c, floor: 0x261a22, hemiSky: 0xbf6755, hemiGnd: 0x24121a, hemiInt: 0.58, keyCol: 0xff7d44, keyInt: 1.7, fillCol: 0x58304f, fillInt: 0.45, rimCol: 0xff9e6b, rimInt: 1.25, starOpacity: 0.32, sunEmissive: 0xff5522, sunScale: 1.15, moonEmissive: 0x889bb0, moonScale: 0.7, sunArc: 0.06 }
      },
      malam: {
        light: { bg: 0x09101d, fog: 0x0c1524, floor: 0x141b24, hemiSky: 0x2b4263, hemiGnd: 0x11161d, hemiInt: 0.46, keyCol: 0x9fc5f8, keyInt: 1.35, fillCol: 0x1b283c, fillInt: 0.38, rimCol: 0x86abdd, rimInt: 0.85, starOpacity: 0.92, sunEmissive: 0x000000, sunScale: 0.0, moonEmissive: 0xdfe8f7, moonScale: 1.15, sunArc: 0.78 },
        dark:  { bg: 0x050a12, fog: 0x070c17, floor: 0x0d121b, hemiSky: 0x1e3352, hemiGnd: 0x0a0d14, hemiInt: 0.36, keyCol: 0x8cb6ef, keyInt: 1.15, fillCol: 0x142033, fillInt: 0.28, rimCol: 0x6e95cb, rimInt: 0.95, starOpacity: 1.0, sunEmissive: 0x000000, sunScale: 0.0, moonEmissive: 0xcfdcf5, moonScale: 1.15, sunArc: 0.78 }
      }
    };
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(renderer.domElement);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let currentTheme = 'light', pal0 = THEMES.light;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(pal0.bg); scene.fog = new THREE.Fog(pal0.fog, 65, 165);
    const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 260);
    const defaultPos = new THREE.Vector3(17.5, 10.2, 26.5), defaultTarget = new THREE.Vector3(-0.5, 4.1, 0.2);
    camera.position.copy(defaultPos);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget); controls.enableDamping = true; controls.dampingFactor = 0.065; controls.enablePan = false;
    controls.minDistance = 8.0; controls.maxDistance = 68.0; controls.minPolarAngle = 0.18; controls.maxPolarAngle = Math.PI * 0.49; controls.update();

    const hemi = new THREE.HemisphereLight(pal0.hemiSky, pal0.hemiGnd, pal0.hemiInt); scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(pal0.keyCol, pal0.keyInt);
    keyLight.position.set(22, 34, 24); keyLight.target.position.set(0, 3, 0); keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 5; keyLight.shadow.camera.far = 110;
    keyLight.shadow.camera.left = -24; keyLight.shadow.camera.right = 24; keyLight.shadow.camera.top = 24; keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005; keyLight.shadow.normalBias = 0.025; scene.add(keyLight); scene.add(keyLight.target);
    const fillLight = new THREE.DirectionalLight(pal0.fillCol, pal0.fillInt); fillLight.position.set(-14, 12, 10); scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(pal0.rimCol, pal0.rimInt); rimLight.position.set(-10, 16, -22); scene.add(rimLight);

    const floorMat = new THREE.MeshStandardMaterial({ color: pal0.floor, roughness: 0.94 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(110, 64), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
${LUXURY_HOUSE_BUILDER_JS}
    const luxHouse = buildLuxuryHouseInline(scene, maxAniso, 0);

    let lampForce = false, camReset = false, last = performance.now();
    const lampBtn = document.getElementById('lampBtn');
    lampBtn.addEventListener('click', () => { lampForce = !lampForce; lampBtn.classList.toggle('active', lampForce); lampBtn.textContent = lampForce ? 'Lampu: Nyala' : 'Lampu: Otomatis'; });
    document.getElementById('resetBtn').addEventListener('click', () => { camReset = true; });
    document.getElementById('themeBtn').addEventListener('click', () => { currentTheme = currentTheme === 'light' ? 'dark' : 'light'; document.documentElement.classList.toggle('dark', currentTheme === 'dark'); });
    controls.addEventListener('start', () => { camReset = false; });

    const tmpC = new THREE.Color(), damp = THREE.MathUtils.damp;
    function animate() {
      requestAnimationFrame(animate);
      const now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
      const p = THEMES[currentTheme], tk = 1 - Math.exp(-6.5 * dt);
      scene.background.lerp(tmpC.setHex(p.bg), tk); scene.fog.color.lerp(tmpC.setHex(p.fog), tk);
      floorMat.color.lerp(tmpC.setHex(p.floor), tk); hemi.color.lerp(tmpC.setHex(p.hemiSky), tk); hemi.groundColor.lerp(tmpC.setHex(p.hemiGnd), tk);
      hemi.intensity = damp(hemi.intensity, p.hemiInt, 6.5, dt); keyLight.intensity = damp(keyLight.intensity, p.keyInt, 6.5, dt);
      luxHouse.update(dt, lampForce || currentTheme === 'dark');
      if (camReset) { camera.position.lerp(defaultPos, tk); controls.target.lerp(defaultTarget, tk); if (camera.position.distanceTo(defaultPos) < 0.02) { camera.position.copy(defaultPos); controls.target.copy(defaultTarget); camReset = false; } }
      controls.update(); renderer.render(scene, camera);
    }
    animate();
    window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
  </script>
</body>
</html>`;
}

export function downloadCharacterHtml(target: SoloCharacterId): string {
  const filename =
    target === 'bayu'
      ? 'bayu-3d.html'
      : target === 'risma'
        ? 'risma-3d.html'
        : target === 'zezen'
          ? 'zezen-3d.html'
          : target === 'dekdun'
            ? 'dekdun-3d.html'
            : target === 'omyek'
              ? 'om-yek-3d.html'
              : target === 'scoopy'
                ? 'motor-scoopy-3d.html'
                : target === 'mobil'
                  ? 'mobil-3d.html'
                  : target === 'jalan'
                    ? 'jalan-3d.html'
                    : 'rumah-mewah-3d.html';
  const html =
    target === 'scoopy'
      ? buildScoopyHtml()
      : target === 'mobil'
        ? buildCarHtml()
        : target === 'jalan'
          ? buildRoadHtml()
          : target === 'rumah'
            ? buildRumahHtml()
            : buildCharacterHtml(target);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
