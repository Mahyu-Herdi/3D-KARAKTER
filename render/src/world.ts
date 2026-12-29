import * as THREE from 'three';
import { createLokasiMaterials } from '../../src/scene/lokasiMaterials';
import { buildUnifiedLokasiStudio } from '../../src/scene/lokasiStudio';
import { buildTaniGroup } from '../../src/scene/taniGroup';
import { buildDuckFlock } from '../../src/scene/lokasiWildlife';

const keep = <T,>(x: T): T => x;

/** Area kosong tempat adegan: padi/semak instanced di dalamnya disembunyikan. [x0,x1,z0,z1] */
const CLEAR: [number, number, number, number][] = [
  [-7.4, -2.4, 11.6, 17.4],  // lumpur Budi
  [-14, -3.4, 17.6, 22.6],   // jalur traktor
  [-16, -2.4, -20.5, -15],   // sabit
  [2.4, 16, -21, -9.3],      // harvester
];

export function buildWorld(scene: THREE.Scene, maxAniso: number) {
  const studio = buildUnifiedLokasiStudio(createLokasiMaterials(maxAniso), maxAniso, keep, keep, keep);
  scene.add(studio.root);
  studio.setRoofOpen?.(false);
  studio.setDoorOpen?.('front', true);
  scene.updateMatrixWorld(true);

  const m = new THREE.Matrix4(), v = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  studio.root.traverse((o: any) => {
    if (!o.isInstancedMesh) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      v.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
      if (v.y < 1.6 && CLEAR.some(([a, b, c, d]) => v.x > a && v.x < b && v.z > c && v.z < d)) o.setMatrixAt(i, zero);
    }
    o.instanceMatrix.needsUpdate = true;
  });

  const blank = new THREE.Texture();
  const tani = buildTaniGroup(scene, blank, maxAniso, 0);
  for (const r of tani.rigs) { r.root.visible = false; r.contactShadow.visible = false; }

  // bebek khusus adegan: satu induk per ekor supaya jalurnya bisa diatur
  const ducks = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group();
    scene.add(g);
    const flock = buildDuckFlock(g, [{ x: 0, y: 0, z: 0, radius: 0, speed: 0, phase: i * 1.3, onWater: false, isWhite: i % 2 === 0, scale: 0.9 }], keep, keep);
    const feet: THREE.Object3D[] = [];
    g.traverse((o: any) => { if (o.isMesh && Math.abs(Math.abs(o.position.x) - 0.065) < 1e-3 && o.position.y < 0.07) feet.push(o); });
    const rest = feet.map((f) => f.position.z);
    return {
      group: g,
      put(t: number, dt: number, x: number, y: number, z: number, ry: number, walking = true) {
        g.visible = true;
        g.position.set(x, y, z);
        g.rotation.y = ry;
        flock.update(dt, t);
        feet.forEach((f, k) => { f.position.z = rest[k] + (walking ? Math.sin(t * 5.2 + i * 1.3 + (f.position.x > 0 ? 0 : Math.PI)) * 0.045 : 0); });
      },
    };
  });
  return { studio, tani, ducks };
}
export type World = ReturnType<typeof buildWorld>;
