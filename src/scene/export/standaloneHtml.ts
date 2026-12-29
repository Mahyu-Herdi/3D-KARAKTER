import {
  isArmadaId,
  isHorrorCharacterId,
  isSenjataId,
  type DownloadableHtmlId,
  type SoloCharacterId,
} from '../types';
import { buildArmadaHtml, buildSenjataHtml, buildSeramHtml } from './groupStandaloneHtml';

function buildBayuSnippet(): string {
  return `
      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#e8b896',4,128,maxAniso,1337), roughness: 0.56 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xd19570, roughness: 0.62 });
      const matHair = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3c2920',8,128,maxAniso,1771), roughness: 0.64 });
      const matHairHi = new THREE.MeshStandardMaterial({ color: 0x563b2d, roughness: 0.60 });
      const matTee = new THREE.MeshStandardMaterial({ map: createVoxelTex('#272221',7,128,maxAniso,2113), roughness: 0.88 });
      const matTeeDark = new THREE.MeshStandardMaterial({ color: 0x1a1615, roughness: 0.92 });
      const matErbeaBeige = new THREE.MeshStandardMaterial({ color: 0xd6c7ab, roughness: 0.8 });
      const erbeaCanvas = document.createElement('canvas'); erbeaCanvas.width = 512; erbeaCanvas.height = 208;
      const ectx = erbeaCanvas.getContext('2d');
      ectx.fillStyle = '#ddd0b4'; ectx.font = '900 112px "Plus Jakarta Sans", sans-serif'; ectx.textBaseline = 'middle';
      ectx.fillText('E', 24, 88);
      ectx.beginPath(); ectx.moveTo(164, 14); ectx.quadraticCurveTo(204, 52, 198, 126); ectx.lineTo(130, 126); ectx.quadraticCurveTo(124, 52, 164, 14); ectx.closePath(); ectx.fill();
      ectx.fillRect(108, 108, 22, 26); ectx.fillRect(198, 108, 22, 26);
      ectx.fillStyle = '#6c422a'; ectx.beginPath(); ectx.ellipse(164, 78, 22, 30, 0, 0, Math.PI * 2); ectx.fill();
      ectx.strokeStyle = '#ddd0b4'; ectx.lineWidth = 5; ectx.beginPath(); ectx.moveTo(160, 52); ectx.quadraticCurveTo(172, 78, 160, 104); ectx.stroke();
      ectx.fillStyle = '#ddd0b4'; ectx.fillText('BEA', 228, 88); ectx.font = '700 32px "Plus Jakarta Sans", sans-serif'; ectx.fillText('COFFEE SHOP', 44, 174);
      const erbeaTex = new THREE.CanvasTexture(erbeaCanvas); erbeaTex.colorSpace = THREE.SRGBColorSpace; erbeaTex.anisotropy = maxAniso;
      const matErbeaPrint = new THREE.MeshStandardMaterial({ map: erbeaTex, roughness: 0.84, transparent: true, alphaTest: 0.15, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const backCanvas = document.createElement('canvas'); backCanvas.width = 512; backCanvas.height = 640;
      const bctx = backCanvas.getContext('2d');
      bctx.strokeStyle = '#c8b89b'; bctx.lineWidth = 10; bctx.fillStyle = '#141110';
      bctx.beginPath(); bctx.ellipse(256, 365, 175, 58, 0.22, 0, Math.PI * 2); bctx.fill(); bctx.stroke();
      bctx.beginPath(); bctx.arc(285, 170, 74, 0, Math.PI * 2); bctx.fill(); bctx.stroke();
      bctx.fillStyle = '#b9a68e'; bctx.beginPath(); bctx.arc(280, 168, 44, 0, Math.PI * 2); bctx.fill();
      bctx.fillStyle = '#ddd0b4'; bctx.font = '700 20px "Plus Jakarta Sans", sans-serif'; bctx.textAlign = 'center'; bctx.fillText('TIDUR MELANJUTKAN MIMPI', 256, 466);
      bctx.font = '900 84px "Plus Jakarta Sans", sans-serif'; bctx.fillText('ERBEA', 256, 535);
      bctx.font = '700 28px "Plus Jakarta Sans", sans-serif'; bctx.fillText('COFFEE SHOP', 256, 594);
      const backTex = new THREE.CanvasTexture(backCanvas); backTex.colorSpace = THREE.SRGBColorSpace; backTex.anisotropy = maxAniso;
      const matErbeaBackPrint = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.84, transparent: true, alphaTest: 0.15, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const matPants = new THREE.MeshStandardMaterial({ map: createVoxelTex('#36404d',7,128,maxAniso,4127), roughness: 0.76 });
      const matPantsDark = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.84 });
      const matShoeSole = new THREE.MeshStandardMaterial({ map: createVoxelTex('#f2efe8',4,128,maxAniso,4519), roughness: 0.44 });
      const matShoeUpper = new THREE.MeshStandardMaterial({ map: createVoxelTex('#2c6e7a',6,128,maxAniso,4801), roughness: 0.42 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x2b5059, roughness: 0.14, metalness: 0.1 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x2c1d16, roughness: 0.8 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xe67e73, transparent: true, opacity: 0.22, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.12, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.88, 0.24, 0.50, matPants, 0, 0.04, 0, 0.03);
      addBox(hipsGroup, 0.91, 0.085, 0.53, matPantsDark, 0, 0.11, 0, 0.015);
      addBox(hipsGroup, 0.16, 0.11, 0.04, matBrass, 0, 0.11, 0.275, 0.012);
      addBox(hipsGroup, 0.08, 0.055, 0.05, matPantsDark, 0, 0.11, 0.278);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.16, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 1.08, 0.92, 0.60, matTee, 0, 0.43, 0, 0.062);
      addBox(torsoGroup, 1.10, 0.075, 0.62, matTeeDark, 0, 0.005, 0, 0.022);
      addBox(torsoGroup, 0.04, 0.14, 0.045, matErbeaBeige, -0.538, 0.04, 0.26, 0.006);
      addBox(torsoGroup, 0.46, 0.075, 0.42, matTeeDark, 0, 0.885, 0.02, 0.024);
      addBox(torsoGroup, 0.24, 0.036, 0.52, matTeeDark, -0.39, 0.885, 0, 0.008);
      addBox(torsoGroup, 0.24, 0.036, 0.52, matTeeDark, 0.39, 0.885, 0, 0.008);
      addBox(torsoGroup, 0.92, 0.026, 0.03, matTeeDark, 0, 0.775, -0.298, 0.006);
      addBox(torsoGroup, 0.11, 0.048, 0.034, matErbeaBeige, 0.38, 0.06, 0.30, 0.006);
      const logoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.228), matErbeaPrint);
      logoMesh.position.set(0, 0.56, 0.303); torsoGroup.add(logoMesh);
      const backLogoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.625), matErbeaBackPrint);
      backLogoMesh.position.set(0, 0.425, -0.303); backLogoMesh.rotation.y = Math.PI; torsoGroup.add(backLogoMesh);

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
      const mustacheTipGeo = new THREE.ConeGeometry(0.011, 0.068, 6);
      for (const side of [1, -1]) {
        const segIn = addBox(headGroup, 0.068, 0.02, 0.024, matBrow, side*0.046, 0.314, 0.478, 0.006, false); segIn.rotation.z = -side*0.1;
        const segMd = addBox(headGroup, 0.068, 0.016, 0.022, matBrow, side*0.102, 0.304, 0.474, 0.005, false); segMd.rotation.z = -side*0.24;
        const tip = new THREE.Mesh(mustacheTipGeo, matBrow); tip.position.set(side*0.158, 0.296, 0.468); tip.rotation.z = -side*(Math.PI*0.5 - 0.18); tip.scale.set(0.85, 1, 0.9); headGroup.add(tip);
      }

      const shoulderY = 0.78;
      const swayAmp = 0.035;
      const blushBoost = 0;
      const walkSpeed = 6.4;
      const waveSpeed = 7.2;
      const breathSpeed = 2.15;
      const breathSlowSpeed = 1.05;
      const headTiltIdle = 0.035;

      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side*0.71, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.38, 0.38, 0.40, matTee, 0, -0.15, 0, 0.048);
        addBox(sg, 0.398, 0.06, 0.418, matTeeDark, 0, -0.32, 0, 0.014);
        if (side === 1) addBox(sg, 0.04, 0.055, 0.09, matErbeaBeige, 0.195, -0.295, 0.08, 0.006);
        addBox(sg, 0.265, 0.11, 0.265, matSkin, 0, -0.365, 0, 0.028);
        const eg = new THREE.Group(); eg.position.set(0, -0.39, 0); sg.add(eg);
        addBox(eg, 0.255, 0.32, 0.255, matSkin, 0, -0.15, 0, 0.036);
        addBox(eg, 0.23, 0.05, 0.23, matSkinDark, 0, -0.34, 0, 0.012);
        addBox(eg, 0.255, 0.22, 0.255, matSkin, 0, -0.435, 0, 0.038);
        addBox(eg, 0.09, 0.13, 0.095, matSkinDark, -side*0.132, -0.405, 0.085, 0.02);
        addBox(eg, 0.19, 0.028, 0.035, matSkinDark, 0, -0.49, 0.125, 0.008);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side*0.22, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.36, 0.50, 0.38, matPants, 0, -0.25, 0, 0.038);
        addBox(hj, 0.058, 0.22, 0.24, matPantsDark, side*0.185, -0.26, 0, 0.015);
        const kj = new THREE.Group(); kj.position.set(0, -0.50, 0); hj.add(kj);
        addBox(kj, 0.335, 0.42, 0.355, matPants, 0, -0.21, 0, 0.035);
        addBox(kj, 0.37, 0.085, 0.39, matPantsDark, 0, -0.378, 0, 0.018);
        const aj = new THREE.Group(); aj.position.set(0, -0.42, 0); kj.add(aj);
        addBox(aj, 0.34, 0.125, 0.47, matShoeUpper, 0, -0.055, 0.045, 0.028);
        addBox(aj, 0.355, 0.075, 0.12, matErbeaBeige, 0, -0.045, -0.145, 0.015);
        addBox(aj, 0.348, 0.08, 0.16, matShoeSole, 0, -0.078, 0.24, 0.02);
        addBox(aj, 0.18, 0.028, 0.18, matShoeSole, 0, 0.012, 0.11, 0.008);
        addBox(aj, 0.20, 0.022, 0.04, matErbeaBeige, 0, 0.026, 0.145, 0.006);
        addBox(aj, 0.20, 0.022, 0.04, matErbeaBeige, 0, 0.026, 0.08, 0.006);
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
      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#e5b48f',5,64,maxAniso,9103), roughness: 0.7 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xc9936d, roughness: 0.75 });
      const matHair = new THREE.MeshStandardMaterial({ map: createVoxelTex('#1e1917',8,64,maxAniso,9311), roughness: 0.86 });
      const matHairHi = new THREE.MeshStandardMaterial({ color: 0x382f2b, roughness: 0.82 });
      const matCap = new THREE.MeshStandardMaterial({ map: createVoxelTex('#28405c',7,64,maxAniso,9521), roughness: 0.8 });
      const matCoral = new THREE.MeshStandardMaterial({ map: createVoxelTex('#de5e47',6,64,maxAniso,9719), roughness: 0.76 });
      const matTee = new THREE.MeshStandardMaterial({ map: createVoxelTex('#e3a93d',7,64,maxAniso,9901), roughness: 0.86 });
      const matCream = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.9 });
      const matDenim = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3b6290',8,64,maxAniso,10111), roughness: 0.84 });
      const matDenimDark = new THREE.MeshStandardMaterial({ color: 0x2c4b70, roughness: 0.88 });
      const matBag = new THREE.MeshStandardMaterial({ map: createVoxelTex('#7db3c4',7,64,maxAniso,10303), roughness: 0.8 });
      const matSock = new THREE.MeshStandardMaterial({ color: 0xf4f3ef, roughness: 0.88 });
      const matShoeSole = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.6 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.14, metalness: 0.08 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x3d3028, roughness: 0.85 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xe68478, transparent: true, opacity: 0.27, depthWrite: false });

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
      addBox(headGroup, 0.145, 0.088, 0.078, matSkin, 0, 0.34, 0.472, 0.03, false);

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

function buildBudiSnippet(): string {
  return `
      const sarungCanvas = document.createElement('canvas'); sarungCanvas.width = 256; sarungCanvas.height = 256;
      const sc = sarungCanvas.getContext('2d');
      sc.fillStyle = '#14233e'; sc.fillRect(0, 0, 256, 256);
      sc.fillStyle = '#121316'; sc.fillRect(0, 0, 256, 62); sc.fillRect(0, 148, 256, 72);
      sc.fillStyle = '#1c3054'; sc.fillRect(0, 62, 256, 12); sc.fillRect(0, 136, 256, 12); sc.fillRect(0, 220, 256, 10);
      for (let y = 0; y < 256; y += 4) { sc.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)'; sc.fillRect(0, y, 256, 2); }
      const sarungTex = new THREE.CanvasTexture(sarungCanvas); sarungTex.colorSpace = THREE.SRGBColorSpace; sarungTex.wrapS = sarungTex.wrapT = THREE.RepeatWrapping; sarungTex.repeat.set(1, 1); sarungTex.anisotropy = maxAniso;

      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#b8825a',4,128,maxAniso,17107), roughness: 0.56 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0x9c6b48, roughness: 0.64 });
      const matHair = new THREE.MeshStandardMaterial({ map: createVoxelTex('#1c1715',8,128,maxAniso,17321), roughness: 0.68 });
      const matKopiah = new THREE.MeshStandardMaterial({ map: createVoxelTex('#151414',6,128,maxAniso,17519), roughness: 0.92 });
      const matKopiahTop = new THREE.MeshStandardMaterial({ color: 0x222020, roughness: 0.88 });
      const matGold = new THREE.MeshStandardMaterial({ color: 0xcda145, roughness: 0.44, metalness: 0.52 });
      const matShirt = new THREE.MeshStandardMaterial({ map: createVoxelTex('#d8bfa3',6,128,maxAniso,17747), roughness: 0.82 });
      const matShirtDark = new THREE.MeshStandardMaterial({ color: 0xb99d7e, roughness: 0.88 });
      const matWatchStrap = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.56, metalness: 0.14 });
      const matWatchCase = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.28, metalness: 0.58 });
      const matWatchDial = new THREE.MeshStandardMaterial({ color: 0x1f2228, roughness: 0.16, metalness: 0.28 });
      const matWatchMark = new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.35, metalness: 0.45 });
      const matSarung = new THREE.MeshStandardMaterial({ map: sarungTex, roughness: 0.82 });
      const matSandal = new THREE.MeshStandardMaterial({ map: createVoxelTex('#3a251b',5,128,maxAniso,18121), roughness: 0.54 });
      const matSandalSole = new THREE.MeshStandardMaterial({ color: 0x1e1511, roughness: 0.65 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.14, metalness: 0.08 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.82 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xd67c6a, transparent: true, opacity: 0.28, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.10, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.90, 0.27, 0.52, matSarung, 0, 0.02, 0, 0.036);
      addBox(hipsGroup, 0.94, 0.095, 0.56, matSarung, 0, 0.115, 0, 0.024);
      addBox(hipsGroup, 0.955, 0.028, 0.572, matGold, 0, 0.08, 0, 0.008);
      addBox(hipsGroup, 0.14, 0.26, 0.04, matSarung, 0.06, 0.015, 0.265, 0.01);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.16, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 0.98, 0.90, 0.54, matShirt, 0, 0.43, 0, 0.052);
      addBox(torsoGroup, 1.00, 0.065, 0.56, matShirtDark, 0, 0.005, 0, 0.018);
      addBox(torsoGroup, 1.01, 0.024, 0.568, matGold, 0, -0.012, 0, 0.006);
      addBox(torsoGroup, 0.44, 0.085, 0.40, matShirt, 0, 0.89, 0.015, 0.022);
      addBox(torsoGroup, 0.455, 0.022, 0.415, matGold, 0, 0.858, 0.015, 0.006);
      addBox(torsoGroup, 0.10, 0.72, 0.026, matShirtDark, 0, 0.50, 0.272, 0.006);
      for (let bi = 0; bi < 4; bi++) addBox(torsoGroup, 0.036, 0.036, 0.022, matGold, 0, 0.78 - bi*0.16, 0.285, 0.008);
      addBox(torsoGroup, 0.18, 0.15, 0.024, matShirtDark, 0.23, 0.54, 0.274, 0.008);
      addBox(torsoGroup, 0.19, 0.02, 0.026, matGold, 0.23, 0.615, 0.278, 0.005);

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.89, 0); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.32, 0.19, 0.32, matSkinDark, 0, 0.08, 0, 0.03);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.15, 0); neckGroup.add(headGroup);
      addBox(headGroup, 0.94, 0.92, 0.88, matSkin, 0, 0.46, 0, 0.08);
      addBox(headGroup, 0.11, 0.21, 0.14, matSkin, 0.49, 0.43, -0.02, 0.025);
      addBox(headGroup, 0.04, 0.11, 0.065, matSkinDark, 0.525, 0.43, -0.01, 0.01);
      addBox(headGroup, 0.11, 0.21, 0.14, matSkin, -0.49, 0.43, -0.02, 0.025);
      addBox(headGroup, 0.04, 0.11, 0.065, matSkinDark, -0.525, 0.43, -0.01, 0.01);
      addBox(headGroup, 0.96, 0.48, 0.16, matHair, 0, 0.54, -0.405, 0.03);
      addBox(headGroup, 0.095, 0.28, 0.44, matHair, 0.455, 0.62, -0.15, 0.02);
      addBox(headGroup, 0.095, 0.28, 0.44, matHair, -0.455, 0.62, -0.15, 0.02);
      addBox(headGroup, 0.065, 0.18, 0.14, matHair, 0.455, 0.56, 0.16, 0.015);
      addBox(headGroup, 0.065, 0.18, 0.14, matHair, -0.455, 0.56, 0.16, 0.015);
      addBox(headGroup, 1.01, 0.35, 0.95, matKopiah, 0, 0.975, -0.015, 0.04);
      addBox(headGroup, 0.84, 0.032, 0.78, matKopiahTop, 0, 1.15, -0.015, 0.012);
      addBox(headGroup, 1.022, 0.032, 0.962, matGold, 0, 0.818, -0.015, 0.008);
      addBox(headGroup, 0.118, 0.088, 0.072, matSkin, 0, 0.365, 0.47, 0.024, false);

      const shoulderY = 0.77, swayAmp = 0.035, blushBoost = 0.04, walkSpeed = 6.4, waveSpeed = 7.2, breathSpeed = 2.15, breathSlowSpeed = 1.05, headTiltIdle = 0.035;
      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side*0.65, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.32, 0.38, 0.34, matShirt, 0, -0.15, 0, 0.04);
        const eg = new THREE.Group(); eg.position.set(0, -0.36, 0); sg.add(eg);
        addBox(eg, 0.30, 0.30, 0.32, matShirt, 0, -0.13, 0, 0.036);
        addBox(eg, 0.315, 0.06, 0.335, matShirtDark, 0, -0.285, 0, 0.015);
        addBox(eg, 0.325, 0.018, 0.342, matGold, 0, -0.268, 0, 0.005);
        addBox(eg, 0.22, 0.08, 0.22, matSkinDark, 0, -0.335, 0, 0.012);
        if (side === 1) {
          addBox(eg, 0.258, 0.044, 0.258, matWatchStrap, 0, -0.342, 0, 0.01);
          addBox(eg, 0.042, 0.074, 0.086, matWatchCase, 0.128, -0.342, 0, 0.009);
          addBox(eg, 0.012, 0.056, 0.068, matWatchDial, 0.146, -0.342, 0, 0.004);
          addBox(eg, 0.006, 0.022, 0.006, matWatchMark, 0.153, -0.334, 0.004, 0.001);
          addBox(eg, 0.006, 0.006, 0.022, matWatchMark, 0.153, -0.342, -0.008, 0.001);
          addBox(eg, 0.018, 0.02, 0.016, matWatchCase, 0.132, -0.342, 0.048, 0.004);
        }
        addBox(eg, 0.245, 0.20, 0.245, matSkin, 0, -0.445, 0, 0.038);
        addBox(eg, 0.085, 0.12, 0.09, matSkinDark, -side*0.125, -0.415, 0.08, 0.02);
        addBox(eg, 0.18, 0.025, 0.032, matSkinDark, 0, -0.495, 0.12, 0.008);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side*0.21, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.41, 0.50, 0.43, matSarung, 0, -0.245, 0, 0.034);
        const kj = new THREE.Group(); kj.position.set(0, -0.49, 0); hj.add(kj);
        addBox(kj, 0.395, 0.34, 0.415, matSarung, 0, -0.17, 0, 0.03);
        addBox(kj, 0.408, 0.048, 0.428, matGold, 0, -0.32, 0, 0.01);
        addBox(kj, 0.26, 0.095, 0.27, matSkin, 0, -0.375, 0, 0.024);
        const aj = new THREE.Group(); aj.position.set(0, -0.41, 0); kj.add(aj);
        addBox(aj, 0.28, 0.085, 0.41, matSkin, 0, -0.068, 0.045, 0.024);
        addBox(aj, 0.325, 0.065, 0.22, matSandal, 0, -0.058, 0.10, 0.018);
        addBox(aj, 0.335, 0.028, 0.045, matGold, 0, -0.025, 0.08, 0.008);
        addBox(aj, 0.34, 0.07, 0.50, matSandalSole, 0, -0.145, 0.06, 0.016);
        return { hipJoint: hj, kneeJoint: kj, ankleJoint: aj };
      }
  `;
}

function buildNekDinSnippet(): string {
  return `
      const sarungCanvas = document.createElement('canvas'); sarungCanvas.width = 256; sarungCanvas.height = 256;
      const sc = sarungCanvas.getContext('2d');
      sc.fillStyle = '#244038'; sc.fillRect(0, 0, 256, 256);
      sc.fillStyle = '#182b25'; sc.fillRect(0, 0, 256, 40); sc.fillRect(0, 128, 256, 36);
      sc.fillStyle = '#6c4932'; sc.fillRect(0, 66, 256, 20); sc.fillRect(0, 194, 256, 22);
      sc.fillStyle = '#d4c39b'; sc.fillRect(0, 44, 256, 6); sc.fillRect(0, 92, 256, 4); sc.fillRect(0, 168, 256, 6); sc.fillRect(0, 222, 256, 4);
      sc.fillStyle = 'rgba(20, 32, 28, 0.55)'; sc.fillRect(0, 0, 32, 256); sc.fillRect(128, 0, 32, 256);
      sc.fillStyle = 'rgba(138, 92, 58, 0.42)'; sc.fillRect(68, 0, 18, 256); sc.fillRect(196, 0, 18, 256);
      sc.fillStyle = 'rgba(222, 208, 172, 0.55)'; sc.fillRect(38, 0, 4, 256); sc.fillRect(164, 0, 4, 256);
      for (let y = 0; y < 256; y += 4) { sc.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)'; sc.fillRect(0, y, 256, 2); }
      const sarungTex = new THREE.CanvasTexture(sarungCanvas); sarungTex.colorSpace = THREE.SRGBColorSpace; sarungTex.wrapS = sarungTex.wrapT = THREE.RepeatWrapping; sarungTex.anisotropy = maxAniso;

      const singletCanvas = document.createElement('canvas'); singletCanvas.width = 128; singletCanvas.height = 128;
      const sgc = singletCanvas.getContext('2d');
      sgc.fillStyle = '#f2efe8'; sgc.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 6) { sgc.fillStyle = 'rgba(155,148,136,0.16)'; sgc.fillRect(x, 0, 2, 128); sgc.fillStyle = 'rgba(255,255,255,0.25)'; sgc.fillRect(x + 2, 0, 1, 128); }
      const singletTex = new THREE.CanvasTexture(singletCanvas); singletTex.colorSpace = THREE.SRGBColorSpace; singletTex.wrapS = singletTex.wrapT = THREE.RepeatWrapping; singletTex.repeat.set(2, 2); singletTex.anisotropy = maxAniso;

      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#c08f6c',4,128,maxAniso,19121), roughness: 0.62 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xa27150, roughness: 0.68 });
      const matBaldHighlight = new THREE.MeshStandardMaterial({ color: 0xc99a78, roughness: 0.48 });
      const matHairGray = new THREE.MeshStandardMaterial({ map: createVoxelTex('#a7abb0',8,128,maxAniso,19333), roughness: 0.78 });
      const matHairDarkGray = new THREE.MeshStandardMaterial({ color: 0x62666b, roughness: 0.82 });
      const matSinglet = new THREE.MeshStandardMaterial({ map: singletTex, roughness: 0.86 });
      const matSingletTrim = new THREE.MeshStandardMaterial({ color: 0xdfdbd2, roughness: 0.9 });
      const matSarung = new THREE.MeshStandardMaterial({ map: sarungTex, roughness: 0.86 });
      const matSarungFold = new THREE.MeshStandardMaterial({ color: 0x1c312b, roughness: 0.88 });
      const matGlasses = new THREE.MeshStandardMaterial({ color: 0x2b201a, roughness: 0.34, metalness: 0.38 });
      const matSandal = new THREE.MeshStandardMaterial({ map: createVoxelTex('#472e21',5,128,maxAniso,19571), roughness: 0.62 });
      const matSandalSole = new THREE.MeshStandardMaterial({ color: 0x211712, roughness: 0.72 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x2c2019, roughness: 0.16, metalness: 0.06 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.82 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xd98878, transparent: true, opacity: 0.18, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.04, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.94, 0.28, 0.56, matSarung, 0, 0.02, 0, 0.04);
      addBox(hipsGroup, 0.99, 0.11, 0.61, matSarung, 0, 0.125, 0, 0.03);
      addBox(hipsGroup, 1.00, 0.025, 0.62, matSarungFold, 0, 0.072, 0, 0.008);
      addBox(hipsGroup, 0.18, 0.27, 0.045, matSarung, 0.08, 0.01, 0.285, 0.012);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.17, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 0.96, 0.84, 0.56, matSinglet, 0, 0.39, 0.015, 0.056);
      addBox(torsoGroup, 0.88, 0.42, 0.11, matSinglet, 0, 0.22, 0.275, 0.052);
      addBox(torsoGroup, 0.44, 0.22, 0.04, matSkin, 0, 0.72, 0.278, 0.012);
      addBox(torsoGroup, 0.48, 0.038, 0.048, matSingletTrim, 0, 0.61, 0.282, 0.01);
      for (const side of [1, -1]) {
        addBox(torsoGroup, 0.19, 0.14, 0.54, matSinglet, side * 0.33, 0.79, 0.015, 0.032);
        addBox(torsoGroup, 0.205, 0.032, 0.555, matSingletTrim, side * 0.33, 0.85, 0.015, 0.008);
        addBox(torsoGroup, 0.13, 0.16, 0.34, matSkin, side * 0.49, 0.76, 0.0, 0.034);
      }

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.85, 0); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.33, 0.20, 0.33, matSkinDark, 0, 0.07, 0, 0.03);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.14, 0); neckGroup.add(headGroup);
      addBox(headGroup, 0.94, 0.92, 0.88, matSkin, 0, 0.46, 0, 0.095);
      addBox(headGroup, 0.72, 0.08, 0.66, matBaldHighlight, 0, 0.925, 0.02, 0.04);
      addBox(headGroup, 0.44, 0.014, 0.012, matSkinDark, 0, 0.76, 0.443, 0.003, false);
      addBox(headGroup, 0.34, 0.012, 0.012, matSkinDark, 0, 0.72, 0.443, 0.003, false);
      for (const side of [1, -1]) {
        addBox(headGroup, 0.115, 0.22, 0.145, matSkin, side * 0.49, 0.43, -0.02, 0.028);
        addBox(headGroup, 0.045, 0.115, 0.068, matSkinDark, side * 0.53, 0.43, -0.01, 0.01);
        addBox(headGroup, 0.115, 0.27, 0.56, matHairGray, side * 0.47, 0.62, -0.11, 0.032);
        addBox(headGroup, 0.095, 0.16, 0.24, matHairDarkGray, side * 0.47, 0.51, 0.11, 0.022);
        addBox(headGroup, 0.075, 0.20, 0.14, matHairGray, side * 0.465, 0.54, 0.21, 0.018);
      }
      addBox(headGroup, 0.96, 0.44, 0.20, matHairGray, 0, 0.54, -0.395, 0.04);
      addBox(headGroup, 0.92, 0.14, 0.18, matHairDarkGray, 0, 0.32, -0.39, 0.03);
      addBox(headGroup, 0.135, 0.098, 0.082, matSkin, 0, 0.365, 0.472, 0.028, false);
      addBox(headGroup, 0.28, 0.042, 0.032, matHairGray, 0, 0.295, 0.462, 0.012, false);
      addBox(headGroup, 0.09, 0.038, 0.028, matHairDarkGray, 0.13, 0.288, 0.456, 0.01, false);
      addBox(headGroup, 0.09, 0.038, 0.028, matHairDarkGray, -0.13, 0.288, 0.456, 0.01, false);
      const frameZ = 0.502;
      for (const side of [1, -1]) {
        const cx = side * 0.215, cy = 0.475;
        addBox(headGroup, 0.30, 0.026, 0.024, matGlasses, cx, cy + 0.135, frameZ, 0.006, false);
        addBox(headGroup, 0.30, 0.026, 0.024, matGlasses, cx, cy - 0.135, frameZ, 0.006, false);
        addBox(headGroup, 0.026, 0.296, 0.024, matGlasses, cx + side * 0.14, cy, frameZ, 0.006, false);
        addBox(headGroup, 0.026, 0.296, 0.024, matGlasses, cx - side * 0.14, cy, frameZ, 0.006, false);
        addBox(headGroup, 0.145, 0.022, 0.022, matGlasses, side * 0.425, cy + 0.035, frameZ - 0.004, 0.004, false);
        addBox(headGroup, 0.022, 0.022, 0.54, matGlasses, side * 0.49, cy + 0.035, 0.23, 0.004, false);
      }
      addBox(headGroup, 0.15, 0.026, 0.024, matGlasses, 0, 0.488, frameZ + 0.004, 0.005, false);

      const shoulderY = 0.72, swayAmp = 0.028, blushBoost = 0.0, walkSpeed = 5.75, waveSpeed = 6.6, breathSpeed = 1.9, breathSlowSpeed = 0.96, headTiltIdle = 0.032;
      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side * 0.62, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.28, 0.34, 0.29, matSkin, 0, -0.14, 0, 0.044);
        const eg = new THREE.Group(); eg.position.set(0, -0.32, 0); sg.add(eg);
        addBox(eg, 0.255, 0.30, 0.265, matSkin, 0, -0.14, 0, 0.04);
        addBox(eg, 0.23, 0.075, 0.23, matSkinDark, 0, -0.31, 0, 0.015);
        addBox(eg, 0.24, 0.195, 0.24, matSkin, 0, -0.42, 0, 0.038);
        addBox(eg, 0.082, 0.115, 0.088, matSkinDark, -side * 0.12, -0.39, 0.075, 0.02);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side * 0.21, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.43, 0.48, 0.45, matSarung, 0, -0.235, 0, 0.036);
        const kj = new THREE.Group(); kj.position.set(0, -0.46, 0); hj.add(kj);
        addBox(kj, 0.415, 0.32, 0.435, matSarung, 0, -0.16, 0, 0.032);
        addBox(kj, 0.425, 0.04, 0.445, matSarungFold, 0, -0.30, 0, 0.01);
        addBox(kj, 0.255, 0.09, 0.265, matSkin, 0, -0.35, 0, 0.022);
        const aj = new THREE.Group(); aj.position.set(0, -0.38, 0); kj.add(aj);
        addBox(aj, 0.28, 0.082, 0.40, matSkin, 0, -0.068, 0.045, 0.024);
        addBox(aj, 0.325, 0.062, 0.21, matSandal, 0, -0.056, 0.10, 0.018);
        addBox(aj, 0.34, 0.07, 0.50, matSandalSole, 0, -0.145, 0.06, 0.016);
        return { hipJoint: hj, kneeJoint: kj, ankleJoint: aj };
      }
  `;
}

function buildCekDanSnippet(): string {
  return `
      const jerseyFrontCanvas = document.createElement('canvas'); jerseyFrontCanvas.width = 512; jerseyFrontCanvas.height = 512;
      const jfc = jerseyFrontCanvas.getContext('2d');
      jfc.fillStyle = '#c82028'; jfc.fillRect(0, 0, 512, 512);
      jfc.fillStyle = '#181a1e'; jfc.fillRect(0, 0, 512, 86);
      jfc.beginPath(); jfc.moveTo(0, 320); jfc.lineTo(512, 200); jfc.lineTo(512, 310); jfc.lineTo(0, 430); jfc.closePath(); jfc.fill();
      jfc.fillStyle = '#f5f6f8';
      jfc.beginPath(); jfc.moveTo(0, 290); jfc.lineTo(512, 170); jfc.lineTo(512, 212); jfc.lineTo(0, 332); jfc.closePath(); jfc.fill();
      jfc.fillRect(0, 0, 24, 512); jfc.fillRect(488, 0, 24, 512);
      jfc.fillStyle = '#181a1e'; jfc.strokeStyle = '#f5f6f8'; jfc.lineWidth = 6;
      jfc.beginPath(); jfc.arc(366, 134, 28, 0, Math.PI * 2); jfc.fill(); jfc.stroke();
      jfc.fillStyle = '#d92832'; jfc.beginPath(); jfc.arc(366, 134, 14, 0, Math.PI * 2); jfc.fill();
      jfc.textAlign = 'center'; jfc.textBaseline = 'middle';
      jfc.font = '900 132px "Plus Jakarta Sans", sans-serif';
      jfc.lineWidth = 14; jfc.strokeStyle = '#14161a'; jfc.strokeText('10', 256, 280);
      jfc.fillStyle = '#ffffff'; jfc.fillText('10', 256, 280);
      const jerseyFrontTex = new THREE.CanvasTexture(jerseyFrontCanvas); jerseyFrontTex.colorSpace = THREE.SRGBColorSpace; jerseyFrontTex.anisotropy = maxAniso;

      const jerseyBackCanvas = document.createElement('canvas'); jerseyBackCanvas.width = 512; jerseyBackCanvas.height = 512;
      const jbc = jerseyBackCanvas.getContext('2d');
      jbc.fillStyle = '#c82028'; jbc.fillRect(0, 0, 512, 512);
      jbc.fillStyle = '#181a1e'; jbc.fillRect(0, 0, 512, 76);
      jbc.fillStyle = '#f5f6f8'; jbc.fillRect(0, 76, 512, 16);
      jbc.fillRect(0, 0, 24, 512); jbc.fillRect(488, 0, 24, 512);
      jbc.fillStyle = '#181a1e'; jbc.fillRect(0, 446, 512, 66);
      jbc.textAlign = 'center'; jbc.textBaseline = 'middle';
      jbc.font = '800 66px "Plus Jakarta Sans", sans-serif';
      jbc.lineWidth = 10; jbc.strokeStyle = '#14161a'; jbc.strokeText('RAMADAN', 256, 152);
      jbc.fillStyle = '#ffffff'; jbc.fillText('RAMADAN', 256, 152);
      jbc.font = '900 220px "Plus Jakarta Sans", sans-serif';
      jbc.lineWidth = 16; jbc.strokeStyle = '#14161a'; jbc.strokeText('10', 256, 316);
      jbc.fillStyle = '#ffffff'; jbc.fillText('10', 256, 316);
      const jerseyBackTex = new THREE.CanvasTexture(jerseyBackCanvas); jerseyBackTex.colorSpace = THREE.SRGBColorSpace; jerseyBackTex.anisotropy = maxAniso;

      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#dfaa86',4,128,maxAniso,21101), roughness: 0.56 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xc48a65, roughness: 0.62 });
      const matHair = new THREE.MeshStandardMaterial({ map: createVoxelTex('#191a1f',8,128,maxAniso,21317), roughness: 0.66 });
      const matHairHi = new THREE.MeshStandardMaterial({ color: 0x2f323b, roughness: 0.62 });
      const matJerseyRed = new THREE.MeshStandardMaterial({ map: createVoxelTex('#c82028',6,128,maxAniso,21503), roughness: 0.78 });
      const matJerseyBlack = new THREE.MeshStandardMaterial({ map: createVoxelTex('#1a1c21',5,128,maxAniso,21611), roughness: 0.82 });
      const matJerseyWhite = new THREE.MeshStandardMaterial({ map: createVoxelTex('#f4f5f7',3,128,maxAniso,21737), roughness: 0.82 });
      const matJerseyFrontPrint = new THREE.MeshStandardMaterial({ map: jerseyFrontTex, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const matJerseyBackPrint = new THREE.MeshStandardMaterial({ map: jerseyBackTex, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const matWatchWhite = new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.32, metalness: 0.08 });
      const matWatchDial = new THREE.MeshStandardMaterial({ color: 0x1b222c, roughness: 0.18, metalness: 0.35 });
      const matCargo = new THREE.MeshStandardMaterial({ map: createVoxelTex('#1d1f24',6,128,maxAniso,21911), roughness: 0.80 });
      const matCargoDark = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.86 });
      const matShoeWhite = new THREE.MeshStandardMaterial({ map: createVoxelTex('#f6f7f9',3,128,maxAniso,22103), roughness: 0.42 });
      const matShoeTrim = new THREE.MeshStandardMaterial({ color: 0xd9dee5, roughness: 0.48 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.14, metalness: 0.1 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.8 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xe47e73, transparent: true, opacity: 0.22, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.12, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.88, 0.24, 0.50, matCargo, 0, 0.04, 0, 0.03);
      addBox(hipsGroup, 0.91, 0.085, 0.53, matCargoDark, 0, 0.11, 0, 0.015);
      addBox(hipsGroup, 0.14, 0.10, 0.04, matShoeTrim, 0, 0.11, 0.275, 0.01);
      addBox(hipsGroup, 0.07, 0.055, 0.05, matCargoDark, 0, 0.11, 0.278);
      addBox(hipsGroup, 0.22, 0.14, 0.032, matCargoDark, -0.21, 0.035, -0.254, 0.008);
      addBox(hipsGroup, 0.22, 0.14, 0.032, matCargoDark, 0.21, 0.035, -0.254, 0.008);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.16, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 1.00, 0.90, 0.56, matJerseyRed, 0, 0.44, 0, 0.055);
      addBox(torsoGroup, 1.01, 0.15, 0.575, matJerseyBlack, 0, 0.82, 0, 0.035);
      addBox(torsoGroup, 1.015, 0.042, 0.582, matJerseyWhite, 0, 0.735, 0, 0.012);
      addBox(torsoGroup, 1.015, 0.068, 0.578, matJerseyBlack, 0, 0.02, 0, 0.018);
      addBox(torsoGroup, 0.44, 0.075, 0.40, matJerseyBlack, 0, 0.895, 0.02, 0.022);
      addBox(torsoGroup, 0.36, 0.035, 0.34, matJerseyWhite, 0, 0.915, 0.03, 0.012);
      const frontMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 0.82), matJerseyFrontPrint);
      frontMesh.position.set(0, 0.445, 0.283); frontMesh.receiveShadow = true; torsoGroup.add(frontMesh);
      const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 0.82), matJerseyBackPrint);
      backMesh.position.set(0, 0.445, -0.283); backMesh.rotation.y = Math.PI; backMesh.receiveShadow = true; torsoGroup.add(backMesh);

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.89, 0); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.34, 0.20, 0.34, matSkinDark, 0, 0.08, 0, 0.03);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.15, 0); neckGroup.add(headGroup);
      addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.08);
      addBox(headGroup, 0.11, 0.22, 0.14, matSkin, 0.50, 0.43, -0.02, 0.025);
      addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, 0.535, 0.43, -0.01, 0.01);
      addBox(headGroup, 0.11, 0.22, 0.14, matSkin, -0.50, 0.43, -0.02, 0.025);
      addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, -0.535, 0.43, -0.01, 0.01);

      addBox(headGroup, 1.06, 0.22, 0.96, matHair, 0, 0.94, -0.01, 0.045);
      addBox(headGroup, 1.12, 0.17, 0.88, matHair, 0, 1.05, -0.02, 0.04);
      addBox(headGroup, 0.92, 0.13, 0.72, matHairHi, 0, 1.13, -0.01, 0.035);
      addBox(headGroup, 0.36, 0.10, 0.34, matHairHi, -0.24, 1.15, 0.12, 0.025);
      addBox(headGroup, 0.36, 0.10, 0.34, matHair, 0.24, 1.15, 0.08, 0.025);
      addBox(headGroup, 0.88, 0.11, 0.16, matHair, 0, 0.87, 0.42, 0.022);
      addBox(headGroup, 0.98, 0.50, 0.14, matHair, 0, 0.64, -0.43, 0.03);
      addBox(headGroup, 0.075, 0.28, 0.48, matHair, 0.47, 0.70, -0.16, 0.018);
      addBox(headGroup, 0.075, 0.28, 0.48, matHair, -0.47, 0.70, -0.16, 0.018);

      const shoulderY = 0.78, swayAmp = 0.035, blushBoost = 0, walkSpeed = 6.4, waveSpeed = 7.2, breathSpeed = 2.15, breathSlowSpeed = 1.05, headTiltIdle = 0.035;
      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side*0.67, shoulderY, 0); spineGroup.add(sg);
        addBox(sg, 0.33, 0.33, 0.35, matJerseyBlack, 0, -0.12, 0, 0.042);
        addBox(sg, 0.34, 0.16, 0.36, matJerseyRed, 0, -0.22, 0, 0.035);
        addBox(sg, 0.348, 0.045, 0.368, matJerseyWhite, 0, -0.30, 0, 0.012);
        addBox(sg, 0.265, 0.11, 0.265, matSkin, 0, -0.365, 0, 0.028);
        const eg = new THREE.Group(); eg.position.set(0, -0.39, 0); sg.add(eg);
        addBox(eg, 0.255, 0.32, 0.255, matSkin, 0, -0.15, 0, 0.036);
        if (side === 1) {
          addBox(eg, 0.278, 0.068, 0.278, matWatchWhite, 0, -0.305, 0, 0.014);
          addBox(eg, 0.045, 0.11, 0.115, matWatchWhite, 0.145, -0.305, 0, 0.012);
          addBox(eg, 0.022, 0.082, 0.088, matWatchDial, 0.162, -0.305, 0, 0.005, false);
          addBox(eg, 0.025, 0.024, 0.024, matWatchWhite, 0.152, -0.305, 0.065, 0.004, false);
        } else {
          addBox(eg, 0.23, 0.05, 0.23, matSkinDark, 0, -0.34, 0, 0.012);
        }
        addBox(eg, 0.255, 0.22, 0.255, matSkin, 0, -0.435, 0, 0.038);
        addBox(eg, 0.09, 0.13, 0.095, matSkinDark, -side*0.132, -0.405, 0.085, 0.02);
        addBox(eg, 0.19, 0.028, 0.035, matSkinDark, 0, -0.49, 0.125, 0.008);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side*0.22, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.37, 0.50, 0.39, matCargo, 0, -0.25, 0, 0.038);
        addBox(hj, 0.085, 0.24, 0.27, matCargo, side*0.195, -0.27, 0, 0.018);
        addBox(hj, 0.092, 0.055, 0.28, matCargoDark, side*0.198, -0.17, 0, 0.01);
        addBox(hj, 0.38, 0.05, 0.40, matCargoDark, 0, -0.465, 0, 0.012);
        const kj = new THREE.Group(); kj.position.set(0, -0.50, 0); hj.add(kj);
        addBox(kj, 0.345, 0.42, 0.365, matCargo, 0, -0.21, 0, 0.035);
        addBox(kj, 0.365, 0.075, 0.385, matCargoDark, 0, -0.378, 0, 0.016);
        const aj = new THREE.Group(); aj.position.set(0, -0.42, 0); kj.add(aj);
        addBox(aj, 0.34, 0.125, 0.47, matShoeWhite, 0, -0.055, 0.045, 0.028);
        addBox(aj, 0.355, 0.075, 0.12, matShoeTrim, 0, -0.045, -0.145, 0.015);
        addBox(aj, 0.348, 0.08, 0.16, matShoeWhite, 0, -0.078, 0.24, 0.02);
        addBox(aj, 0.18, 0.028, 0.18, matShoeWhite, 0, 0.012, 0.11, 0.008);
        addBox(aj, 0.20, 0.022, 0.04, matShoeTrim, 0, 0.026, 0.145, 0.006);
        addBox(aj, 0.20, 0.022, 0.04, matShoeTrim, 0, 0.026, 0.08, 0.006);
        addBox(aj, 0.375, 0.07, 0.54, matShoeWhite, 0, -0.145, 0.065, 0.018);
        return { hipJoint: hj, kneeJoint: kj, ankleJoint: aj };
      }
  `;
}

function buildWaLimahSnippet(): string {
  return `
      const batikCanvas = document.createElement('canvas'); batikCanvas.width = 256; batikCanvas.height = 256;
      const btc = batikCanvas.getContext('2d');
      btc.fillStyle = '#462b1f'; btc.fillRect(0, 0, 256, 256);
      btc.strokeStyle = 'rgba(196, 148, 86, 0.28)'; btc.lineWidth = 6;
      for (let i = -256; i < 512; i += 32) { btc.beginPath(); btc.moveTo(i, 0); btc.lineTo(i + 256, 256); btc.stroke(); }
      for (let y = 16; y < 256; y += 32) {
        for (let x = 16; x < 256; x += 32) {
          btc.fillStyle = '#2a1810'; btc.beginPath(); btc.arc(x, y, 8, 0, Math.PI * 2); btc.fill();
          btc.fillStyle = '#c89b5e'; btc.beginPath(); btc.arc(x, y, 3.2, 0, Math.PI * 2); btc.fill();
          btc.fillStyle = 'rgba(230, 198, 142, 0.55)';
          for (let a = 0; a < 4; a++) { const ang = (a * Math.PI) / 2; btc.fillRect(x + Math.cos(ang)*7 - 1.5, y + Math.sin(ang)*7 - 1.5, 3, 3); }
        }
      }
      const batikTex = new THREE.CanvasTexture(batikCanvas); batikTex.colorSpace = THREE.SRGBColorSpace; batikTex.wrapS = batikTex.wrapT = THREE.RepeatWrapping; batikTex.anisotropy = maxAniso;

      const matSkin = new THREE.MeshStandardMaterial({ map: createVoxelTex('#c89775',4,128,maxAniso,23101), roughness: 0.60 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0xaa7856, roughness: 0.66 });
      const matHairGray = new THREE.MeshStandardMaterial({ map: createVoxelTex('#9ea3a9',8,128,maxAniso,23311), roughness: 0.76 });
      const matHairDarkGray = new THREE.MeshStandardMaterial({ color: 0x676c74, roughness: 0.80 });
      const matKebaya = new THREE.MeshStandardMaterial({ map: createVoxelTex('#7f3540',7,128,maxAniso,23503), roughness: 0.84 });
      const matKebayaDark = new THREE.MeshStandardMaterial({ color: 0x5c232c, roughness: 0.88 });
      const matLace = new THREE.MeshStandardMaterial({ color: 0xede1ce, roughness: 0.86 });
      const matShawl = new THREE.MeshStandardMaterial({ map: createVoxelTex('#d9c29c',6,128,maxAniso,23719), roughness: 0.86 });
      const matShawlTrim = new THREE.MeshStandardMaterial({ color: 0xb99d72, roughness: 0.88 });
      const matBatik = new THREE.MeshStandardMaterial({ map: batikTex, roughness: 0.85 });
      const matBatikDark = new THREE.MeshStandardMaterial({ color: 0x2e1b13, roughness: 0.88 });
      const matGlasses = new THREE.MeshStandardMaterial({ color: 0x422b1f, roughness: 0.32, metalness: 0.42 });
      const matSandal = new THREE.MeshStandardMaterial({ map: createVoxelTex('#472c21',5,128,maxAniso,23909), roughness: 0.60 });
      const matSandalSole = new THREE.MeshStandardMaterial({ color: 0x241711, roughness: 0.72 });
      const matIris = new THREE.MeshStandardMaterial({ color: 0x36241b, roughness: 0.16, metalness: 0.08 });
      const matBrow = new THREE.MeshStandardMaterial({ color: 0x8f949a, roughness: 0.82 });
      const matBlush = new THREE.MeshBasicMaterial({ color: 0xdf8278, transparent: true, opacity: 0.24, depthWrite: false });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.01, 0); characterRoot.add(hipsGroup);
      addBox(hipsGroup, 0.94, 0.26, 0.56, matBatik, 0, 0.02, 0, 0.038);
      addBox(hipsGroup, 0.98, 0.10, 0.59, matKebayaDark, 0, 0.11, 0, 0.025);
      addBox(hipsGroup, 0.19, 0.26, 0.045, matBatikDark, 0.05, 0.0, 0.285, 0.012);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.15, 0); hipsGroup.add(spineGroup);
      const torsoGroup = new THREE.Group(); spineGroup.add(torsoGroup);
      addBox(torsoGroup, 0.92, 0.80, 0.52, matKebaya, 0, 0.39, 0.02, 0.054);
      addBox(torsoGroup, 0.84, 0.36, 0.15, matKebaya, 0, 0.57, -0.225, 0.055);
      addBox(torsoGroup, 0.98, 0.16, 0.58, matKebaya, 0, 0.01, 0.02, 0.035);
      addBox(torsoGroup, 0.99, 0.035, 0.59, matLace, 0, -0.06, 0.02, 0.008);
      addBox(torsoGroup, 0.24, 0.68, 0.048, matLace, 0, 0.41, 0.274, 0.014);
      addBox(torsoGroup, 0.06, 0.66, 0.052, matKebayaDark, 0.145, 0.40, 0.274, 0.01);
      addBox(torsoGroup, 0.06, 0.66, 0.052, matKebayaDark, -0.145, 0.40, 0.274, 0.01);
      for (let i = 0; i < 3; i++) addBox(torsoGroup, 0.052, 0.052, 0.03, matBrass, 0, 0.26 + i * 0.16, 0.30, 0.01);
      addBox(torsoGroup, 0.48, 0.075, 0.38, matKebayaDark, 0, 0.78, 0.03, 0.02);

      addBox(torsoGroup, 0.21, 0.10, 0.58, matShawl, 0.33, 0.79, 0.01, 0.026);
      const shawlFront = addBox(torsoGroup, 0.17, 0.64, 0.05, matShawl, 0.28, 0.44, 0.295, 0.016); shawlFront.rotation.z = -0.16;
      const shawlBack = addBox(torsoGroup, 0.19, 0.54, 0.06, matShawl, 0.27, 0.48, -0.28, 0.016); shawlBack.rotation.z = -0.12;
      addBox(torsoGroup, 0.17, 0.05, 0.055, matShawlTrim, 0.33, 0.12, 0.298, 0.008);

      const neckGroup = new THREE.Group(); neckGroup.position.set(0, 0.81, 0.05); spineGroup.add(neckGroup);
      addBox(neckGroup, 0.31, 0.19, 0.31, matSkinDark, 0, 0.07, 0, 0.03);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.13, 0.02); neckGroup.add(headGroup);
      addBox(headGroup, 0.92, 0.90, 0.86, matSkin, 0, 0.45, 0, 0.09);
      addBox(headGroup, 0.40, 0.012, 0.012, matSkinDark, 0, 0.74, 0.433, 0.003, false);
      addBox(headGroup, 0.30, 0.011, 0.012, matSkinDark, 0, 0.70, 0.433, 0.003, false);
      for (const side of [1, -1]) {
        addBox(headGroup, 0.11, 0.21, 0.14, matSkin, side * 0.48, 0.42, -0.02, 0.026);
        addBox(headGroup, 0.04, 0.11, 0.065, matSkinDark, side * 0.515, 0.42, -0.01, 0.01);
        addBox(headGroup, 0.042, 0.042, 0.042, matLace, side * 0.485, 0.30, 0.01, 0.012);
      }
      addBox(headGroup, 0.98, 0.21, 0.92, matHairGray, 0, 0.89, -0.03, 0.055);
      addBox(headGroup, 0.45, 0.11, 0.22, matHairGray, -0.24, 0.835, 0.34, 0.032);
      addBox(headGroup, 0.45, 0.11, 0.22, matHairDarkGray, 0.24, 0.835, 0.34, 0.032);
      addBox(headGroup, 0.11, 0.44, 0.62, matHairGray, 0.46, 0.63, -0.10, 0.032);
      addBox(headGroup, 0.11, 0.44, 0.62, matHairGray, -0.46, 0.63, -0.10, 0.032);
      addBox(headGroup, 0.08, 0.22, 0.18, matHairDarkGray, 0.455, 0.56, 0.19, 0.02);
      addBox(headGroup, 0.08, 0.22, 0.18, matHairDarkGray, -0.455, 0.56, 0.19, 0.02);
      addBox(headGroup, 0.96, 0.68, 0.22, matHairGray, 0, 0.55, -0.40, 0.045);
      addBox(headGroup, 0.44, 0.38, 0.26, matHairDarkGray, 0, 0.46, -0.52, 0.085);
      addBox(headGroup, 0.32, 0.28, 0.16, matHairGray, 0, 0.47, -0.60, 0.06);
      const pin = addBox(headGroup, 0.46, 0.024, 0.024, matBrass, 0, 0.54, -0.55, 0.006); pin.rotation.z = 0.32;
      addBox(headGroup, 0.125, 0.09, 0.075, matSkin, 0, 0.365, 0.468, 0.025, false);

      const frameZ = 0.502;
      for (const side of [1, -1]) {
        const cx = side * 0.215, cy = 0.475;
        addBox(headGroup, 0.295, 0.026, 0.024, matGlasses, cx, cy + 0.132, frameZ, 0.007, false);
        addBox(headGroup, 0.295, 0.026, 0.024, matGlasses, cx, cy - 0.132, frameZ, 0.007, false);
        addBox(headGroup, 0.026, 0.288, 0.024, matGlasses, cx + side * 0.136, cy, frameZ, 0.007, false);
        addBox(headGroup, 0.026, 0.288, 0.024, matGlasses, cx - side * 0.136, cy, frameZ, 0.007, false);
        addBox(headGroup, 0.135, 0.022, 0.022, matGlasses, side * 0.415, cy + 0.032, frameZ - 0.004, 0.004, false);
        addBox(headGroup, 0.022, 0.022, 0.52, matGlasses, side * 0.48, cy + 0.032, 0.23, 0.004, false);
      }
      addBox(headGroup, 0.145, 0.026, 0.024, matBrass, 0, 0.488, frameZ + 0.004, 0.005, false);

      const shoulderY = 0.69, swayAmp = 0.028, blushBoost = 0.0, walkSpeed = 5.65, waveSpeed = 6.5, breathSpeed = 1.95, breathSlowSpeed = 0.96, headTiltIdle = 0.03;
      function buildArm(side) {
        const sg = new THREE.Group(); sg.position.set(side * 0.59, shoulderY, 0.02); spineGroup.add(sg);
        addBox(sg, 0.29, 0.36, 0.31, matKebaya, 0, -0.15, 0, 0.042);
        const eg = new THREE.Group(); eg.position.set(0, -0.32, 0); sg.add(eg);
        addBox(eg, 0.265, 0.24, 0.28, matKebaya, 0, -0.11, 0, 0.034);
        addBox(eg, 0.278, 0.045, 0.292, matLace, 0, -0.22, 0, 0.01);
        addBox(eg, 0.215, 0.10, 0.215, matSkin, 0, -0.285, 0, 0.022);
        if (side === -1) addBox(eg, 0.235, 0.032, 0.235, matBrass, 0, -0.315, 0, 0.008);
        addBox(eg, 0.225, 0.19, 0.225, matSkin, 0, -0.40, 0, 0.036);
        addBox(eg, 0.078, 0.11, 0.082, matSkinDark, -side * 0.115, -0.375, 0.072, 0.018);
        return { shoulderGroup: sg, elbowGroup: eg };
      }
      function buildLeg(side) {
        const hj = new THREE.Group(); hj.position.set(side * 0.20, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.41, 0.47, 0.43, matBatik, 0, -0.23, 0, 0.036);
        const kj = new THREE.Group(); kj.position.set(0, -0.45, 0); hj.add(kj);
        addBox(kj, 0.40, 0.30, 0.42, matBatik, 0, -0.15, 0, 0.032);
        addBox(kj, 0.41, 0.038, 0.43, matBatikDark, 0, -0.28, 0, 0.01);
        addBox(kj, 0.245, 0.085, 0.255, matSkin, 0, -0.33, 0, 0.022);
        const aj = new THREE.Group(); aj.position.set(0, -0.36, 0); kj.add(aj);
        addBox(aj, 0.27, 0.08, 0.39, matSkin, 0, -0.068, 0.045, 0.024);
        addBox(aj, 0.315, 0.06, 0.21, matSandal, 0, -0.056, 0.10, 0.018);
        addBox(aj, 0.33, 0.07, 0.48, matSandalSole, 0, -0.145, 0.06, 0.016);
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
            : target === 'omyek'
              ? 'Om Yek'
              : target === 'budi'
                ? 'Ustad Budi'
                : target === 'nekdin'
                  ? 'Nek Din'
                  : target === 'cekdan'
                    ? 'Cek Dan'
                    : 'Wa Limah';
  const charCode =
    target === 'bayu'
      ? buildBayuSnippet()
      : target === 'risma'
        ? buildRismaSnippet()
        : target === 'zezen'
          ? buildZezenSnippet()
          : target === 'dekdun'
            ? buildDekDunSnippet()
            : target === 'omyek'
              ? buildOmYekSnippet()
              : target === 'budi'
                ? buildBudiSnippet()
                : target === 'nekdin'
                  ? buildNekDinSnippet()
                  : target === 'cekdan'
                    ? buildCekDanSnippet()
                    : buildWaLimahSnippet();
  const isKid = target === 'zezen';
  const isDekDun = target === 'dekdun';
  const isOmYek = target === 'omyek';
  const isBudi = target === 'budi';
  const isWaLimah = target === 'walimah';
  const camPosLit = isKid ? '2.55, 1.75, 5.05' : isDekDun ? '2.75, 1.98, 5.5' : isOmYek ? '3.65, 2.72, 7.35' : '3.15, 2.38, 6.45';
  const camTargetLit = isKid ? '0, 1.15, 0' : isDekDun ? '0, 1.32, 0' : isOmYek ? '0, 1.72, 0' : '0, 1.50, 0';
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
    addBox(mouthCornerLeft, 0.026, 0.024, 0.032, matMouthLip, 0, 0, 0.006, 0.006, false);
    const mouthCornerRight = new THREE.Group(); mouthGroup.add(mouthCornerRight);
    addBox(mouthCornerRight, 0.026, 0.024, 0.032, matMouthLip, 0, 0, 0.006, 0.006, false);

    const leftArm = buildArm(1), rightArm = buildArm(-1);
    const leftLeg = buildLeg(1), rightLeg = buildLeg(-1);

    let currentExpr = 'normal', currentPose = 'idle', isTalking = false, camResetting = false;
    const isDekDun = ${isDekDun ? 'true' : 'false'};
    const isBudi = ${isBudi ? 'true' : 'false'};
    const isWaLimah = ${isWaLimah ? 'true' : 'false'};
    const BUDI_NORMAL = { ...EXPRESSION_PRESETS.normal, browY: 0.65, browRot: 0.08, lowerLid: 0.14, mouthWidth: 0.235, mouthOpen: 0.052, cornerLift: 0.036, cornerRot: 0.52, teethShow: 0.4, blushOpacity: 0.28 };
    const isZezen = ${isKid ? 'true' : 'false'};
    if (isZezen) {
      leftEye.eyeGroup.scale.x = rightEye.eyeGroup.scale.x = 1.06;
      leftEye.eyeGroup.position.y = rightEye.eyeGroup.position.y = 0.44;
      leftEye.browGroup.scale.set(0.86, 0.52, 0.8);
      rightEye.browGroup.scale.set(0.86, 0.52, 0.8);
    }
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
        : isBudi && currentExpr === 'normal'
          ? BUDI_NORMAL
          : EXPRESSION_PRESETS[currentExpr];
      for (const k in tgt) faceState[k] = damp(faceState[k], tgt[k], 10, dt);
      const lid = Math.min(1, Math.max(faceState.upperLid, blinkAmt));
      const lLid = Math.max(faceState.lowerLid, blinkAmt * 0.12);
      leftEye.upperLidPivot.scale.y = rightEye.upperLidPivot.scale.y = Math.max(0.001, lid);
      leftEye.lowerLidPivot.scale.y = rightEye.lowerLidPivot.scale.y = Math.max(0.001, lLid);
      const zEyeS = isZezen ? 0.74 : 1, zBrowO = isZezen ? -0.055 : 0, zMouthO = isZezen ? -0.015 : 0;
      leftEye.eyeGroup.scale.y = rightEye.eyeGroup.scale.y = faceState.eyeScaleY * zEyeS;
      leftEye.pupilGroup.position.set(gx, gy, 0.015); rightEye.pupilGroup.position.set(gx, gy, 0.015);
      leftEye.pupilGroup.scale.set(faceState.pupilScale, faceState.pupilScale, 1); rightEye.pupilGroup.scale.set(faceState.pupilScale, faceState.pupilScale, 1);
      const bLift = isTalking && !talkPause ? Math.max(0, Math.sin(elapsed*5.2))*0.018 : 0;
      leftEye.browGroup.position.set(faceState.browX, faceState.browY + zBrowO + bLift, 0.476);
      rightEye.browGroup.position.set(-faceState.browX, faceState.browY + zBrowO + bLift, 0.476);
      leftEye.browGroup.rotation.z = faceState.browRot; rightEye.browGroup.rotation.z = -faceState.browRot;
      matBlush.opacity = faceState.blushOpacity + (currentExpr === 'normal' ? (isZezen ? 0.05 : blushBoost) : 0);

      const mW = faceState.mouthWidth * talkW, mH = Math.min(0.24, Math.max(0.025, faceState.mouthOpen + talkOpen));
      mouthGroup.position.y = faceState.mouthY + zMouthO - talkOpen * 0.14;
      mouthCavity.scale.set(mW, mH, 1);
      lipTop.scale.x = mW + 0.01; lipTop.position.y = mH*0.5 + 0.006;
      lipBottom.scale.x = mW + 0.01; lipBottom.position.y = -mH*0.5 - 0.006;
      const tVis = Math.max(faceState.teethShow, talkOpen > 0.055 ? 0.85 : 0) * (mH > 0.048 ? 1 : 0);
      upperTeeth.visible = tVis > 0.05; upperTeeth.scale.set(Math.max(0.04, mW*0.82), Math.min(0.052, mH*0.44*tVis), 1); upperTeeth.position.y = mH*0.5 - upperTeeth.scale.y*0.5 - 0.004;
      const gVis = Math.max(faceState.tongueShow, talkOpen > 0.07 ? 0.72 : 0) * (mH > 0.075 ? 1 : 0);
      tongueMesh.visible = gVis > 0.05; tongueMesh.scale.set(Math.max(0.04, mW*0.62), Math.min(0.068, mH*0.44*gVis), 1); tongueMesh.position.y = -mH*0.5 + tongueMesh.scale.y*0.5 + 0.005;
      const showCC = (currentExpr === 'happy' || currentExpr === 'angry') && talkOpen < 0.035;
      const cOX = Math.max(0.02, mW * 0.5 - 0.008);
      const cOY = showCC ? (currentExpr === 'happy' ? Math.min(0.018, mH * 0.16) : -Math.min(0.016, mH * 0.16)) : 0;
      mouthCornerLeft.visible = mouthCornerRight.visible = showCC;
      mouthCornerLeft.position.set(cOX, cOY, 0); mouthCornerLeft.rotation.z = faceState.cornerRot * 0.45; mouthCornerLeft.scale.set(1, 1, 1);
      mouthCornerRight.position.set(-cOX, cOY, 0); mouthCornerRight.rotation.z = -faceState.cornerRot * 0.45; mouthCornerRight.scale.set(1, 1, 1);

      const sw = Math.sin(walkPhase), cw = Math.cos(walkPhase);
      const carefreeBounce = isDekDun ? Math.max(0, Math.sin(elapsed * 2.55)) * 0.014 * wIdle : 0;
      const rootY = Math.max(-0.02, wWalk*(Math.abs(cw)*${walkBobAmp} - 0.02) + wIdle*(breath*0.014) + carefreeBounce + wWave*(breath*0.02 + Math.sin(wavePhase*0.5)*0.015) + Math.abs(Math.sin(elapsed*8))*happyImp*0.14 + surpImp*0.11);
      characterRoot.position.y = rootY;
      const ss = ${baseShadowScale} * (1 - Math.max(0, rootY)*0.45); contactShadow.scale.set(ss, ss, 1);

      const hunchSpine = isWaLimah ? 0.22 : 0;
      const hunchHead = isWaLimah ? -0.17 : 0;
      const armIdleOffsetX = isWaLimah ? -0.15 : -0.06;

      hipsGroup.position.x = wIdle*(breathSlow*swayAmp) + wWalk*(sw*0.025) + wWave*0.03;
      hipsGroup.rotation.y = wWalk*(sw*0.14) + wIdle*(breathSlow*0.03) + wWave*-0.06;
      hipsGroup.rotation.z = wIdle*(breathSlow*0.025) + wWalk*(cw*0.045) + wWave*0.04;
      spineGroup.rotation.x = hunchSpine + wWalk*0.09 + wIdle*(breath*0.022 - surpImp*0.12) + wWave*-0.03;
      spineGroup.rotation.y = wWalk*(-sw*0.18) + wIdle*(-breathSlow*0.035) + wWave*0.1;
      spineGroup.rotation.z = wIdle*(-breathSlow*0.028) + wWalk*(-cw*0.035) + wWave*-0.065;
      torsoGroup.scale.set(1 + breath*0.01, 1 + breath*0.016, 1 + breath*0.024);

      neckGroup.rotation.y = yaw*0.35;
      headGroup.rotation.y = yaw*0.65 + wWalk*(sw*0.05) + wWave*-0.05;
      headGroup.rotation.x = hunchHead + pitch + faceState.headTiltX + talkNod + wIdle*(-breath*0.025) + wWalk*(Math.abs(cw)*0.04);
      headGroup.rotation.z = wWave*(-0.11 + Math.sin(wavePhase*0.5)*0.04) + wIdle*(breathSlow*headTiltIdle) + (currentExpr === 'happy' || isDekDun ? Math.sin(elapsed*2.2)*0.04 : 0);

      const lg = isTalking && !talkPause ? Math.sin(elapsed*5.8)*0.14 : 0, rg = isTalking && !talkPause ? Math.sin(elapsed*5.8+1.4)*0.16 : 0;
      leftArm.shoulderGroup.rotation.set(wIdle*(armIdleOffsetX+breath*0.03-lg)+wWalk*(-sw*0.68)+wWave*(-0.12-lg*0.5), 0, wIdle*(0.09+breath*0.032)+wWalk*0.08+wWave*0.22);
      leftArm.elbowGroup.rotation.set(wIdle*(-0.16-Math.max(0,lg)*0.8)+wWalk*(-0.24-Math.max(0,-sw)*0.52)+wWave*-0.45, 0, 0);
      rightArm.shoulderGroup.rotation.set(wIdle*(armIdleOffsetX+breath*0.03-rg)+wWalk*(sw*0.68)+wWave*-0.35, wWave*0.22, wIdle*(-0.09-breath*0.032)+wWalk*-0.08+wWave*(-2.12+Math.sin(wavePhase)*0.16));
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

const DOWNLOAD_FILENAMES: Record<DownloadableHtmlId, string> = {
  bayu: 'bayu-3d.html',
  risma: 'risma-3d.html',
  zezen: 'zezen-3d.html',
  dekdun: 'dekdun-3d.html',
  omyek: 'om-yek-3d.html',
  budi: 'budi-3d.html',
  nekdin: 'nek-din-3d.html',
  cekdan: 'cek-dan-3d.html',
  walimah: 'wa-limah-3d.html',
  scoopy: 'motor-scoopy-3d.html',
  seram: 'kelompok-seram-3d.html',
  pocong: 'pocong-3d.html',
  kuntilanak: 'kuntilanak-3d.html',
  zombie: 'zombie-3d.html',
  suster: 'suster-ngesot-3d.html',
  alien: 'alien-3d.html',
  anjing: 'anjing-gila-3d.html',
  kingkong: 'kingkong-gila-3d.html',
  tuyul: 'tuyul-3d.html',
  maop: 'maop-3d.html',
  armada: 'kelompok-armada-3d.html',
  ufo: 'ufo-3d.html',
  roket: 'pesawat-angkasa-erbea-3d.html',
  astronot: 'baju-astronot-3d.html',
  robot: 'robot-tempur-3d.html',
  senjata: 'kelompok-senjata-3d.html',
  pistol: 'pistol-3d.html',
  ak47: 'ak47-3d.html',
  sniper: 'sniper-3d.html',
  m14: 'm14-3d.html',
  pisau: 'pisau-army-3d.html',
  tombak: 'pedang-tombak-3d.html',
  plasma: 'senjata-plasma-3d.html',
};

export function downloadCharacterHtml(target: DownloadableHtmlId): string {
  const filename = DOWNLOAD_FILENAMES[target];
  let html: string;
  if (target === 'scoopy') {
    html = buildScoopyHtml();
  } else if (target === 'seram' || isHorrorCharacterId(target)) {
    html = buildSeramHtml(target);
  } else if (target === 'armada' || isArmadaId(target)) {
    html = buildArmadaHtml(
      target,
      target === 'roket'
        ? {
            firstKind: 'bayu',
            firstSnippet: buildBayuSnippet(),
            secondKind: 'zezen',
            secondSnippet: buildZezenSnippet(),
          }
        : target === 'robot'
          ? {
              firstKind: 'dekdun',
              firstSnippet: buildDekDunSnippet(),
              secondKind: 'omyek',
              secondSnippet: buildOmYekSnippet(),
            }
          : undefined,
    );
  } else if (target === 'senjata' || isSenjataId(target)) {
    html = buildSenjataHtml(target);
  } else {
    html = buildCharacterHtml(target);
  }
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
