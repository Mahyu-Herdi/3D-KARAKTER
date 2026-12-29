import * as THREE from 'three';
import type { LokasiMaterialSet } from './lokasiMaterials';

export interface BuiltKebunTanaman {
  root: THREE.Group;
  animate: (dt: number, elapsed: number) => void;
}

const _obj = new THREE.Object3D();
const _color = new THREE.Color();

function finalizeInstanced(im: THREE.InstancedMesh, parent: THREE.Object3D, castShadow = true) {
  im.castShadow = castShadow;
  im.receiveShadow = true;
  im.frustumCulled = false;
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.computeBoundingSphere();
  parent.add(im);
}

function addSignboard(
  parent: THREE.Object3D,
  title: string,
  x: number,
  y: number,
  z: number,
  ry: number,
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);

  // Twin wooden stakes
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.045, 1.25, 8));
  ([-0.36, 0.36] as const).forEach((px) => {
    const post = new THREE.Mesh(postGeo, m.woodDark);
    post.position.set(px, 0.52, 0);
    post.castShadow = true;
    g.add(post);
  });

  // Wood board plank
  const boardGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.38, 0.04));
  const board = new THREE.Mesh(boardGeo, m.woodFurniture);
  board.position.set(0, 0.88, 0.02);
  board.castShadow = true;
  g.add(board);

  // Clean painted text canvas
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4a3420';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#2b1d12';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 96);

  const rawTex = new THREE.CanvasTexture(canvas);
  rawTex.colorSpace = THREE.SRGBColorSpace;
  const tex = trackTex(rawTex);
  const textMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.82,
      metalness: 0.0,
    }),
  );
  const textMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.88, 0.32)), textMat);
  textMesh.position.set(0, 0.88, 0.042);
  g.add(textMesh);
}

/**
 * COMPREHENSIVE AGRICULTURAL CROPS MODULE
 * Expands farming territory with dedicated, highly authentic Indonesian vegetable plantations:
 * 1. Kebun Jagung (Corn stalks, leaves, ripe cobs with silk & tassels)
 * 2. Kebun Timun (A-frame bamboo trellises, climbing vines, hanging cucumbers, yellow flowers)
 * 3. Kebun Melon (Mounded beds with creeping vines, round striped melons on straw mats)
 * 4. Kebun Ubi (Ridged sweet potato mounds with heart-shaped foliage & visible tubers, cassava)
 * 5. Kebun Tebu (Dense tall segmented sugarcane stands)
 * 6. Kebun Labu (Sprawling pumpkin vines with large ribbed orange kabocha & green squashes)
 */
export function buildKebunTanaman(
  parent: THREE.Object3D,
  m: LokasiMaterialSet,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): BuiltKebunTanaman {
  const root = new THREE.Group();
  root.name = 'AreaKebunPertanianLengkap';
  parent.add(root);

  // Common crop materials
  const matCornStalk = trackMat(new THREE.MeshStandardMaterial({ color: 0x5a9a38, roughness: 0.78, envMapIntensity: 0.1 }));
  const matCornCob = trackMat(new THREE.MeshStandardMaterial({ color: 0xf5b52e, roughness: 0.65, envMapIntensity: 0.12 }));
  const matCornSilk = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a542b, roughness: 0.88, envMapIntensity: 0.08 }));
  const matCucumber = trackMat(new THREE.MeshStandardMaterial({ color: 0x245422, roughness: 0.58, envMapIntensity: 0.12 }));
  const matFlowerYellow = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.68, envMapIntensity: 0.12 }));
  const matMelonSkin = trackMat(new THREE.MeshStandardMaterial({ color: 0x82a853, roughness: 0.72, envMapIntensity: 0.1 }));
  const matMelonStripe = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8df86, roughness: 0.75, envMapIntensity: 0.08 }));
  const matUbiLeaf = trackMat(new THREE.MeshStandardMaterial({ color: 0x3d782c, roughness: 0.82, envMapIntensity: 0.1 }));
  const matUbiTuber = trackMat(new THREE.MeshStandardMaterial({ color: 0x84324f, roughness: 0.85, envMapIntensity: 0.08 }));
  const matTebuCane = trackMat(new THREE.MeshStandardMaterial({ color: 0x763854, roughness: 0.62, envMapIntensity: 0.14 }));
  const matTebuNode = trackMat(new THREE.MeshStandardMaterial({ color: 0xa88e5b, roughness: 0.74, envMapIntensity: 0.08 }));
  const matTebuLeaf = trackMat(new THREE.MeshStandardMaterial({ color: 0x4e8c32, roughness: 0.8, envMapIntensity: 0.12 }));
  const matPumpkinOrange = trackMat(new THREE.MeshStandardMaterial({ color: 0xd96818, roughness: 0.68, envMapIntensity: 0.12 }));
  const matPumpkinGreen = trackMat(new THREE.MeshStandardMaterial({ color: 0x39582d, roughness: 0.7, envMapIntensity: 0.1 }));
  const matStrawMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9a86b, roughness: 0.94, envMapIntensity: 0.05 }));

  // Helper for raised earth bed mounds
  const buildMound = (x: number, y: number, z: number, w: number, l: number, rotY = 0) => {
    const shape = new THREE.Shape();
    shape.moveTo(-w * 0.5, 0);
    shape.quadraticCurveTo(-w * 0.45, 0.22, 0, 0.24);
    shape.quadraticCurveTo(w * 0.45, 0.22, w * 0.5, 0);
    shape.closePath();
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: l,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.08,
        bevelThickness: 0.06,
      }),
    );
    geo.center();
    const mesh = new THREE.Mesh(geo, m.yardEarth);
    mesh.position.set(x, y + 0.12, z);
    mesh.rotation.y = rotY;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    root.add(mesh);
    return mesh;
  };

  // -----------------------------------------------------------------------
  // 1. KEBUN JAGUNG (Corn Plantation: x: 38..56, z: -8..6)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN JAGUNG', 39.5, 0.0, 7.2, -0.25, m, trackGeo, trackMat, trackTex);
  for (let r = 0; r < 5; r++) {
    const zPos = -6 + r * 2.8;
    buildMound(47.0, -0.01, zPos, 1.35, 17.5, Math.PI / 2);
  }

  const cornStalkGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.068, 2.35, 7));
  cornStalkGeo.translate(0, 1.15, 0);
  const cornCobGeo = trackGeo(new THREE.ConeGeometry(0.075, 0.38, 7));
  cornCobGeo.rotateX(0.45);
  cornCobGeo.translate(0.12, 1.15, 0.08);
  const cornTasselGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.52, 6));
  cornTasselGeo.translate(0, 2.45, 0);

  const cornPlacements: Array<[number, number, number, number]> = [];
  for (let r = 0; r < 5; r++) {
    const zPos = -6 + r * 2.8;
    for (let c = 0; c < 22; c++) {
      const xPos = 39.0 + c * 0.78;
      const jx = xPos + (Math.sin(r * 11 + c * 7) * 0.08);
      const jz = zPos + (Math.cos(r * 7 + c * 13) * 0.1);
      const sc = 0.88 + ((c + r * 3) % 5) * 0.06;
      const ry = ((c * 43) % 100) / 100 * Math.PI * 2;
      cornPlacements.push([jx, jz, sc, ry]);
    }
  }

  const imCornStalk = new THREE.InstancedMesh(cornStalkGeo, matCornStalk, cornPlacements.length);
  const imCornCob = new THREE.InstancedMesh(cornCobGeo, matCornCob, cornPlacements.length);
  const imCornTassel = new THREE.InstancedMesh(cornTasselGeo, matCornSilk, cornPlacements.length);

  cornPlacements.forEach(([x, z, sc, ry], i) => {
    _obj.position.set(x, 0.18, z);
    _obj.rotation.set((i % 2 === 0 ? 0.04 : -0.04), ry, (i % 3 === 0 ? 0.03 : -0.03));
    _obj.scale.set(sc, sc * 1.05, sc);
    _obj.updateMatrix();
    imCornStalk.setMatrixAt(i, _obj.matrix);
    imCornCob.setMatrixAt(i, _obj.matrix);
    imCornTassel.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imCornStalk, root, true);
  finalizeInstanced(imCornCob, root, true);
  finalizeInstanced(imCornTassel, root, false);

  // -----------------------------------------------------------------------
  // 2. KEBUN TEBU (Tall Sugarcane Stands: x: 40..60, z: -18..-9)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN TEBU', 40.5, 0.0, -8.6, 0.05, m, trackGeo, trackMat, trackTex);
  for (let r = 0; r < 3; r++) {
    const zPos = -16.5 + r * 3.2;
    buildMound(49.5, -0.01, zPos, 1.45, 19.5, Math.PI / 2);
  }

  const tebuCaneGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.075, 3.45, 8));
  tebuCaneGeo.translate(0, 1.7, 0);
  const tebuLeafGeo = trackGeo(new THREE.ConeGeometry(0.72, 1.85, 7));
  tebuLeafGeo.scale(1.0, 1.0, 0.45);
  tebuLeafGeo.translate(0, 3.45, 0);

  const tebuPlacements: Array<[number, number, number, number]> = [];
  for (let r = 0; r < 3; r++) {
    const zPos = -16.5 + r * 3.2;
    for (let c = 0; c < 28; c++) {
      const xPos = 40.0 + c * 0.68;
      const tx = xPos + (Math.sin(c * 17 + r) * 0.12);
      const tz = zPos + (Math.cos(c * 13 + r * 5) * 0.15);
      const sc = 0.85 + ((c * 7) % 6) * 0.06;
      const ry = ((c * 31) % 100) / 100 * Math.PI * 2;
      tebuPlacements.push([tx, tz, sc, ry]);
    }
  }

  const imTebuCane = new THREE.InstancedMesh(tebuCaneGeo, matTebuCane, tebuPlacements.length);
  const imTebuLeaf = new THREE.InstancedMesh(tebuLeafGeo, matTebuLeaf, tebuPlacements.length);
  tebuPlacements.forEach(([x, z, sc, ry], i) => {
    _obj.position.set(x, 0.18, z);
    _obj.rotation.set((i % 2 === 0 ? 0.03 : -0.05), ry, (i % 3 === 0 ? 0.04 : -0.03));
    _obj.scale.set(sc, sc, sc);
    _obj.updateMatrix();
    imTebuCane.setMatrixAt(i, _obj.matrix);
    imTebuLeaf.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imTebuCane, root, true);
  finalizeInstanced(imTebuLeaf, root, false);

  // -----------------------------------------------------------------------
  // 3. KEBUN TIMUN (Cucumber Vines on Bamboo A-Frame Trellises: x: 38..52, z: -28..-19)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN TIMUN', 38.5, 0.0, -19.2, 0.15, m, trackGeo, trackMat, trackTex);
  for (let r = 0; r < 3; r++) {
    const zPos = -26.5 + r * 3.4;
    buildMound(45.5, -0.01, zPos, 1.25, 14.5, Math.PI / 2);
  }

  // Bamboo A-frame trestle unit
  const trellisPoleGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.032, 1.85, 7));
  const cucumberFruitGeo = trackGeo(new THREE.CapsuleGeometry(0.045, 0.26, 4, 8));
  cucumberFruitGeo.translate(0, -0.15, 0);
  const cucumberFlowerGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.06, 6));

  const trellisPoles: Array<[number, number, number, number, number]> = [];
  const cucumberHangers: Array<[number, number, number]> = [];

  for (let r = 0; r < 3; r++) {
    const zPos = -26.5 + r * 3.4;
    for (let c = 0; c < 14; c++) {
      const px = 39.5 + c * 0.95;
      trellisPoles.push([px, 0.9, zPos - 0.42, 0.38, 0]); // Left leaning pole
      trellisPoles.push([px, 0.9, zPos + 0.42, -0.38, 0]); // Right leaning pole
      if (c % 2 === 0) {
        cucumberHangers.push([px + 0.12, 0.65, zPos - 0.22]);
        cucumberHangers.push([px - 0.15, 0.82, zPos + 0.18]);
      }
    }
    // Horizontal ridge bamboo pole
    const ridge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 13.8, 8)), m.bambooPole);
    ridge.position.set(45.5, 1.62, zPos);
    ridge.rotation.z = Math.PI / 2;
    ridge.castShadow = true;
    root.add(ridge);
  }

  const imTPole = new THREE.InstancedMesh(trellisPoleGeo, m.bambooPole, trellisPoles.length);
  trellisPoles.forEach(([x, y, z, rx, rz], i) => {
    _obj.position.set(x, y, z);
    _obj.rotation.set(rx, 0, rz);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imTPole.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imTPole, root, true);

  const imCucumbers = new THREE.InstancedMesh(cucumberFruitGeo, matCucumber, cucumberHangers.length);
  const imCFlowers = new THREE.InstancedMesh(cucumberFlowerGeo, matFlowerYellow, cucumberHangers.length);
  cucumberHangers.forEach(([x, y, z], i) => {
    _obj.position.set(x, y, z);
    _obj.rotation.set(0.12, (i * 1.3) % Math.PI, 0);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imCucumbers.setMatrixAt(i, _obj.matrix);
    _obj.position.set(x, y + 0.16, z);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imCFlowers.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imCucumbers, root, true);
  finalizeInstanced(imCFlowers, root, false);

  // -----------------------------------------------------------------------
  // 4. KEBUN MELON (Melon Mounds on Straw Beds: x: 38..52, z: -38..-29)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN MELON', 38.5, 0.0, -29.2, 0.12, m, trackGeo, trackMat, trackTex);
  for (let r = 0; r < 3; r++) {
    const zPos = -36.5 + r * 3.4;
    buildMound(45.5, -0.01, zPos, 1.45, 14.5, Math.PI / 2);
  }

  const melonGeo = trackGeo(new THREE.SphereGeometry(0.24, 12, 10));
  melonGeo.scale(1.08, 0.98, 1.08);
  const strawMatGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.38, 0.05, 9));

  const melonSpots: Array<[number, number, number, number]> = [];
  for (let r = 0; r < 3; r++) {
    const zPos = -36.5 + r * 3.4;
    for (let c = 0; c < 12; c++) {
      const mx = 39.8 + c * 1.15;
      const mz = zPos + (c % 2 === 0 ? 0.22 : -0.22);
      melonSpots.push([mx, 0.34, mz, ((c * 47) % 100) / 100 * Math.PI * 2]);
    }
  }

  const imMelons = new THREE.InstancedMesh(melonGeo, matMelonSkin, melonSpots.length);
  const imStraw = new THREE.InstancedMesh(strawMatGeo, matStrawMat, melonSpots.length);
  melonSpots.forEach(([x, y, z, ry], i) => {
    _obj.position.set(x, y - 0.12, z);
    _obj.rotation.set(0, ry, 0);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imStraw.setMatrixAt(i, _obj.matrix);

    _obj.position.set(x, y, z);
    _obj.rotation.set((i % 2 === 0 ? 0.1 : -0.1), ry, 0);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imMelons.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imStraw, root, false);
  finalizeInstanced(imMelons, root, true);

  // -----------------------------------------------------------------------
  // 5. KEBUN UBI (Sweet Potato & Cassava: x: 53..64, z: -28..-19)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN UBI', 53.5, 0.0, -19.2, -0.15, m, trackGeo, trackMat, trackTex);
  for (let r = 0; r < 3; r++) {
    const zPos = -26.5 + r * 3.4;
    buildMound(58.5, -0.01, zPos, 1.4, 11.5, Math.PI / 2);
  }

  const ubiFoliageGeo = trackGeo(new THREE.DodecahedronGeometry(0.38, 1));
  ubiFoliageGeo.scale(1.24, 0.52, 1.24);
  const ubiTuberGeo = trackGeo(new THREE.CapsuleGeometry(0.065, 0.26, 4, 8));
  ubiTuberGeo.rotateZ(Math.PI * 0.42);

  const ubiSpots: Array<[number, number, number]> = [];
  for (let r = 0; r < 3; r++) {
    const zPos = -26.5 + r * 3.4;
    for (let c = 0; c < 14; c++) {
      const ux = 54.0 + c * 0.76;
      const uz = zPos + (Math.sin(c * 19) * 0.18);
      ubiSpots.push([ux, 0.32, uz]);
    }
  }

  const imUbiFoliage = new THREE.InstancedMesh(ubiFoliageGeo, matUbiLeaf, ubiSpots.length);
  const imUbiTubers = new THREE.InstancedMesh(ubiTuberGeo, matUbiTuber, ubiSpots.length);
  ubiSpots.forEach(([x, y, z], i) => {
    _obj.position.set(x, y, z);
    _obj.rotation.set(0, (i * 0.9) % Math.PI, 0);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imUbiFoliage.setMatrixAt(i, _obj.matrix);

    _obj.position.set(x + 0.14, y - 0.08, z + 0.08);
    _obj.rotation.set(0.2, (i * 1.5) % Math.PI, 0.4);
    _obj.scale.set(1, 1, 1);
    _obj.updateMatrix();
    imUbiTubers.setMatrixAt(i, _obj.matrix);
  });
  finalizeInstanced(imUbiFoliage, root, false);
  finalizeInstanced(imUbiTubers, root, true);

  // -----------------------------------------------------------------------
  // 6. KEBUN LABU (Large Pumpkins & Squashes: x: 53..64, z: -38..-29)
  // -----------------------------------------------------------------------
  addSignboard(root, 'KEBUN LABU', 53.5, 0.0, -29.2, -0.15, m, trackGeo, trackMat, trackTex);
  for (let r = 0; r < 3; r++) {
    const zPos = -36.5 + r * 3.4;
    buildMound(58.5, -0.01, zPos, 1.5, 11.5, Math.PI / 2);
  }

  // Ribbed pumpkin geometry
  const pumpkinGeo = trackGeo(new THREE.SphereGeometry(0.32, 14, 10));
  pumpkinGeo.scale(1.28, 0.88, 1.28);
  const pumpkinStemGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.038, 0.16, 6));
  pumpkinStemGeo.rotateZ(0.24);
  pumpkinStemGeo.translate(0, 0.32, 0);

  const pumpkinSpots: Array<[number, number, number, boolean]> = [];
  for (let r = 0; r < 3; r++) {
    const zPos = -36.5 + r * 3.4;
    for (let c = 0; c < 9; c++) {
      const px = 54.2 + c * 1.15;
      const pz = zPos + (c % 2 === 0 ? 0.28 : -0.28);
      const isOrange = (c + r) % 3 !== 0;
      pumpkinSpots.push([px, 0.34, pz, isOrange]);
    }
  }

  const imPumpkins = new THREE.InstancedMesh(pumpkinGeo, matPumpkinOrange, pumpkinSpots.length);
  const imPumpkinStems = new THREE.InstancedMesh(pumpkinStemGeo, matCornSilk, pumpkinSpots.length);

  pumpkinSpots.forEach(([x, y, z, isOrange], i) => {
    _obj.position.set(x, y, z);
    _obj.rotation.set((i % 2 === 0 ? 0.08 : -0.08), (i * 1.4) % Math.PI, 0);
    _obj.scale.set(0.95 + (i % 3) * 0.15, 0.9 + (i % 2) * 0.2, 0.95 + (i % 3) * 0.15);
    _obj.updateMatrix();
    imPumpkins.setMatrixAt(i, _obj.matrix);
    imPumpkinStems.setMatrixAt(i, _obj.matrix);

    _color.setHex(isOrange ? 0xd96818 : 0x39582d);
    imPumpkins.setColorAt(i, _color);
  });
  finalizeInstanced(imPumpkins, root, true);
  finalizeInstanced(imPumpkinStems, root, false);

  return {
    root,
    animate: (_dt, _elapsed) => {
      // Solid grounded agricultural plantation beds
    },
  };
}
