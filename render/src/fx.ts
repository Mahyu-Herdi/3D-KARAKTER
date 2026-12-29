import * as THREE from 'three';

const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

function dot(soft: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(soft ? 0.35 : 0.75, `rgba(255,255,255,${soft ? 0.45 : 0.9})`);
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export type Burst = { n: number; life: number; vel: [number, number, number]; spread: number; gravity: number; size: number; grow?: number; opacity?: number };

/** Partikel yang posisinya hanya bergantung pada waktu, jadi hasil render selalu sama. */
export function particles(scene: THREE.Scene, color: number, count: number, soft = true) {
  const map = dot(soft);
  const list = Array.from({ length: count }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false }));
    s.visible = false;
    scene.add(s);
    return s;
  });
  let used = 0;
  return {
    reset() { used = 0; list.forEach((s) => (s.visible = false)); },
    /** ledakan satu kali pada waktu t0, atau aliran terus bila loop=true */
    emit(t: number, t0: number, origin: THREE.Vector3, b: Burst, loop = false) {
      for (let i = 0; i < b.n && used < list.length; i++) {
        let age = t - t0 - (loop ? hash(i + 3) * b.life : 0);
        if (age < 0) continue;
        if (loop) age %= b.life;
        if (age > b.life) continue;
        const r = (k: number) => hash(i * 7 + k) * 2 - 1;
        const s = list[used++], u = age / b.life;
        s.visible = true;
        s.position.set(
          origin.x + (b.vel[0] + r(1) * b.spread) * age,
          origin.y + (b.vel[1] + r(2) * b.spread) * age - 0.5 * b.gravity * age * age,
          origin.z + (b.vel[2] + r(3) * b.spread) * age,
        );
        s.scale.setScalar(b.size * (1 + (b.grow ?? 0) * u) * (0.6 + hash(i) * 0.8));
        (s.material as THREE.SpriteMaterial).opacity = (b.opacity ?? 0.9) * (1 - u) * Math.min(1, u * 8);
      }
    },
  };
}

/** Berkas cahaya (volumetrik tiruan). */
export function godRays(scene: THREE.Scene) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d')!;
  const v = g.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, 'rgba(255,240,200,0.9)');
  v.addColorStop(1, 'rgba(255,240,200,0)');
  for (let i = 0; i < 9; i++) { g.globalAlpha = 0.25 + hash(i) * 0.4; g.fillStyle = v; g.fillRect(i * 14 + hash(i + 9) * 6, 0, 4 + hash(i + 2) * 7, 256); }
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), mat);
  scene.add(mesh);
  return { mesh, mat };
}
