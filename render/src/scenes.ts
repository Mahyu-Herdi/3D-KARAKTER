import * as THREE from 'three';
import T from '../timeline.json';
import type { Actor } from './cast';
import { HUMAN } from './cast';
import type { World } from './world';
import type { particles } from './fx';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const bump = (t: number, a: number, b: number) => ease((t - a) / 0.25) * ease((b - t) / 0.3);
const mix3 = (a: THREE.Vector3, b: THREE.Vector3, k: number) => a.clone().lerp(b, k);

export interface Shot {
  cam: THREE.Vector3; look: THREE.Vector3; fov: number;
  shake?: number; focus?: number; aperture?: number;
  grade: 'siang' | 'emas' | 'sore';
}
export interface Ctx {
  t: number; dt: number; u: number; end: number; start: number;
  w: World; bayu: Actor; budi: Actor; scene: THREE.Scene;
  dust: ReturnType<typeof particles>; mud: ReturnType<typeof particles>;
  mist: ReturnType<typeof particles>; steam: ReturnType<typeof particles>;
  talk: (who: 'bayu' | 'budi') => number;
  extra: ReturnType<typeof makeExtras>;
}

/** Benda pendukung yang belum ada di repo, plus prop repo yang dipegang karakter. */
export function makeExtras(scene: THREE.Scene, w: World, bayu: Actor, budi: Actor) {
  const rig = 1 / HUMAN;
  const std = (c: number, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

  const hoe = new THREE.Group();
  const hoeProp = w.tani.byId.cangkul.root;
  hoe.add(hoeProp);
  budi.root.add(hoe);

  const tank = w.tani.byId.semprot.root;
  budi.root.add(tank);
  const sickle = w.tani.byId.sabit.root;
  budi.parts.rightArm.elbowGroup.add(sickle);

  const tabletRoot = w.tani.byId.tablet.root;
  const tab = tabletRoot.children.find((c) => Math.abs(c.position.y - 0.56) < 0.01) as THREE.Object3D;
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 560; screenCanvas.height = 350;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  tab.traverse((o: any) => {
    if (o.isMesh && o.geometry.type === 'PlaneGeometry') {
      o.material = new THREE.MeshBasicMaterial({ map: screenTex, color: new THREE.Color(1.35, 1.35, 1.35) });
    }
  });
  bayu.root.add(tab);

  const spoon = () => {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 0.8, roughness: 0.3 });
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8), m);
    h.rotation.x = Math.PI / 2; h.position.z = 0.14;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), m);
    bowl.scale.set(1, 0.35, 1.3); bowl.position.z = 0.33;
    const rice = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), std(0xf8f6ee, 0.9));
    rice.position.set(0, 0.025, 0.33); rice.scale.y = 0.6;
    g.add(h, bowl, rice);
    g.position.set(0, -0.5, 0.04);
    return g;
  };
  const bayuSpoon = spoon(); bayu.parts.rightArm.elbowGroup.add(bayuSpoon);

  const fish = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), std(0xb98a4a, 0.55));
  body.scale.set(0.35, 0.6, 1.6);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.11, 4), std(0x9a6d34, 0.6));
  tail.rotation.x = Math.PI / 2; tail.position.z = -0.2; tail.scale.x = 0.25;
  fish.add(body, tail);
  fish.position.set(0, -0.55, 0.08);
  budi.parts.rightArm.elbowGroup.add(fish);

  // rumpun padi yang disabit satu per satu
  const clumpMat = std(0xd9b23c, 0.8);
  const blade = new THREE.CylinderGeometry(0.004, 0.014, 0.7, 4);
  blade.translate(0, 0.35, 0);
  const clumps = Array.from({ length: 7 }, (_, i) => {
    const g = new THREE.Group();
    for (let k = 0; k < 26; k++) {
      const b = new THREE.Mesh(blade, clumpMat);
      b.position.set(Math.sin(k * 2.4) * 0.14 * (k / 26), 0, Math.cos(k * 2.4) * 0.14 * (k / 26));
      b.rotation.set(Math.sin(k * 3.1) * 0.22, 0, Math.cos(k * 1.7) * 0.22);
      g.add(b);
    }
    g.position.set(-8.9 + i * 0.36, -0.1, -16.75 + (i % 2) * 0.18);
    scene.add(g);
    return g;
  });

  const sensors = [[-3.6, -12], [3.4, -13.5], [-6.5, -19], [5.5, -22], [-2.6, -27]].map(([x, z]) => {
    const s = w.tani.byId.iot.root.clone(true);
    s.position.set(x, -0.1, z);
    s.scale.setScalar(1.15);
    scene.add(s);
    return s;
  });

  const thresher = w.tani.byId.thresher.root, transplanter = w.tani.byId.transplanter.root;
  const traktor = w.tani.byId.traktor.root, drone = w.tani.byId.drone.root, harvester = w.tani.byId.harvester.root;
  const coffee = w.tani.byId.kopi.root, sack = w.tani.byId.karung.root;
  const nasi = w.tani.byId.nasi_panas.root, sambal = w.tani.byId.sambal.root, lauk = w.tani.byId.ikan_telur.root;
  const all = [hoeProp, tank, sickle, tab, bayuSpoon, fish, thresher, transplanter, traktor, drone, harvester, coffee, sack, nasi, sambal, lauk, ...clumps, ...sensors];

  return {
    hoe, hoeProp, tank, sickle, tab, bayuSpoon, fish, clumps, sensors, thresher, transplanter, traktor, drone, harvester, coffee, sack, nasi, sambal, lauk, screenCanvas, screenTex, rig,
    hideAll() { all.forEach((o) => (o.visible = false)); w.ducks.forEach((d) => (d.group.visible = false)); },
    show(o: THREE.Object3D, x: number, y: number, z: number, s = 1, ry = 0) {
      o.visible = true; o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(0, ry, 0);
      return o;
    },
    /** cangkul: theta 0 = menggantung lurus, negatif = terayun ke depan */
    holdHoe(x: number, y: number, z: number, theta: number) {
      hoe.position.set(x, y, z);
      hoe.rotation.set(theta, 0, 0);
      hoeProp.visible = true;
      hoeProp.scale.setScalar(rig);
      hoeProp.position.set(0, -1.2 * rig, 0);
    },
    drawScreen(t: number) {
      const g = screenCanvas.getContext('2d')!;
      const page = T.swipes.filter((s) => t > s + 0.25).length;
      const slide = T.swipes.reduce((a, s) => (t > s && t < s + 0.5 ? 1 - ease((t - s) / 0.5) : a), 0) * 560;
      g.fillStyle = '#07231c'; g.fillRect(0, 0, 560, 350);
      g.save(); g.translate(slide, 0);
      g.fillStyle = '#c9ffe4'; g.font = 'bold 34px Arial';
      g.fillText(['KELEMBAPAN TANAH', 'PANTAUAN HAMA', 'PERKIRAAN PANEN', 'KELEMBAPAN TANAH'][page % 4], 28, 52);
      g.lineWidth = 8; g.strokeStyle = ['#38f29a', '#ffd04a', '#5ad1ff', '#38f29a'][page % 4];
      g.beginPath();
      for (let i = 0; i <= 20; i++) {
        const y = 215 - Math.sin(i * 0.55 + page * 2 + t * 1.2) * 45 - i * 3;
        i ? g.lineTo(28 + i * 25, y) : g.moveTo(28, y);
      }
      g.stroke();
      for (let i = 0; i < 8; i++) { g.fillStyle = '#2bbf7d'; const h = 30 + Math.abs(Math.sin(i + page + t * 0.7)) * 55; g.fillRect(30 + i * 64, 335 - h, 42, h); }
      g.restore();
      screenTex.needsUpdate = true;
    },
  };
}

const talking = (c: Ctx, who: 'bayu' | 'budi') => c.talk(who);

/* ------------------------------------------------------------------ 1A hook (layar terbelah) */
export function hookBudi(c: Ctx): Shot {
  const { t, u, extra, budi, w } = c;
  const wipe = bump((t % 3.2), 0.9, 2.5);
  budi.pose({ x: -4.8, y: -0.1, z: 14.5, ry: 0.15, tired: 1, smile: 0, lean: 0.12, breathe: 2.2,
    lArm: [lerp(0.1, 2.35, wipe), lerp(0.1, 0.2, wipe) + Math.sin(t * 9) * 0.05 * wipe, lerp(0.3, 1.9, wipe)],
    rArm: [0.5, 0.15, 1.9], head: [Math.sin(t * 0.9) * 0.15, 0.18, 0.05], mouth: 0.25 + Math.sin(t * 4.6) * 0.2 }, t);
  extra.holdHoe(-0.45, 2.45, 0.15, 2.25);
  w.ducks[0].put(t, c.dt, -6.4 + t * 0.28, -0.08, 15.3, Math.PI / 2);
  return { cam: mix3(V(-4.4, 1.35, 19), V(-4.6, 1.3, 17.6), ease(u)), look: V(-4.8, 0.95, 14.5), fov: 27, grade: 'siang' };
}
export function hookBayu(c: Ctx): Shot {
  const { t, u, extra, bayu, w } = c;
  const nod = Math.max(0, Math.sin(t * 2.6)) * 0.16;
  bayu.pose({ x: -0.05, y: 0.15, z: 10, ry: -0.1, smile: 0.75, lArm: [-0.05, 0.12, 0.5], rArm: [0.35, 0.1, 1.35], head: [0.05, nod, -0.03] }, t);
  extra.tab.visible = true; extra.tab.position.set(-0.5, 1.95, 0.45); extra.tab.rotation.set(-0.9, Math.PI, 0); extra.tab.scale.setScalar(0.5);
  extra.drawScreen(t);
  w.ducks[1].put(t, c.dt, 0.6, 0.15, 8.4 + t * 0.12, 0);
  return { cam: mix3(V(0.5, 1.45, 14.6), V(0.25, 1.35, 13.2), ease(u)), look: V(-0.05, 1.05, 10), fov: 27, grade: 'siang' };
}

/* ------------------------------------------------------------------ 2A cangkul */
function cangkul(c: Ctx): Shot {
  const { t, u, extra, budi, mud } = c;
  const pos = V(-4.8, -0.1, 14.5);
  const hits: number[] = T.hoeHits;
  let swing = 0.35; // 0 = turun, 1 = terangkat
  for (const h of hits) if (t > h - 0.9 && t <= h + 0.35) swing = t < h - 0.25 ? ease((t - h + 0.9) / 0.65) : t < h ? 1 - ease((t - h + 0.25) / 0.25) : 0;
  const ache = bump(t, 11.15, 13.4);
  const theta = lerp(-0.65, -2.7, swing);
  budi.pose({ x: pos.x, y: pos.y, z: pos.z, ry: -0.35, tired: 0.7 + ache * 0.3, wince: ache, smile: 0,
    lean: lerp(0.5, -0.05, swing) * (1 - ache) + 0.38 * ache, twist: ache * 0.12,
    lArm: ache > 0.3 ? [-0.55, 0.35, 1.7] : [lerp(0.8, 2.5, swing), -0.18, lerp(0.35, 0.8, swing)],
    rArm: ache > 0.3 ? [-0.55, 0.35, 1.7] : [lerp(0.8, 2.5, swing), -0.18, lerp(0.35, 0.8, swing)],
    lLeg: [-0.28, 0.3], rLeg: [0.25, 0.12],
    head: [ache * 0.2, ache * -0.55 + (1 - ache) * 0.15, ache * 0.12], mouth: talking(c, 'budi') }, t);
  if (ache > 0.3) extra.holdHoe(0.75, 1.25, 0.45, 2.9);
  else extra.holdHoe(0, lerp(1.7, 3.0, swing), 0.7, theta);
  const tip = V(pos.x - 0.35, -0.05, pos.z + 0.85);
  for (const h of hits) mud.emit(t, h, tip, { n: 70, life: 0.85, vel: [0, 2.3, 0.4], spread: 1.1, gravity: 7, size: 0.1 });
  const hand = ease((t - 11.0) / 1.0);
  return { cam: mix3(V(-6.4, 0.45, 18.2), V(-5.6, 1.35, 17.0), hand).add(V(u * 0.3, 0, 0)), look: V(-4.8, lerp(0.75, 1.15, hand), 14.6), fov: lerp(38, 30, hand), shake: hand * 0.035, grade: 'siang' };
}

/* ------------------------------------------------------------------ 3A traktor & mesin tanam */
function traktor(c: Ctx): Shot {
  const { t, u, extra, bayu, mud } = c;
  const x = lerp(-11.2, -6.4, u);
  extra.show(extra.traktor, x, -0.1, 20.4, 1, Math.PI / 2);
  extra.show(extra.transplanter, lerp(-12.6, -7.2, u), -0.1, 18.2, 1, Math.PI / 2);
  const glance = bump(t, c.start + 1.6, c.start + 3.4);
  bayu.pose({ x: x - 1.75, y: -0.1, z: 20.4, ry: Math.PI / 2, walk: 0.55, phase: t * 5, smile: 0.7, lean: 0.1,
    lArm: [0.75, 0.02, 0.55], rArm: [0.75, 0.02, 0.55], head: [-glance * 0.95, 0, glance * -0.08] }, t);
  mud.emit(t, c.start, V(x - 0.7, 0, 20.4), { n: 45, life: 0.6, vel: [-0.9, 1.0, 0], spread: 0.6, gravity: 4, size: 0.08 }, true);
  return { cam: V(x + 0.7, 1.05, 27.2), look: V(x - 0.7, 0.85, 19.6), fov: 33, grade: 'siang' };
}

/* ------------------------------------------------------------------ 4A semprot manual */
function semprot(c: Ctx): Shot {
  const { t, u, extra, budi, w, mud, mist } = c;
  const slip = T.slip;
  const before = Math.min(t, slip) - c.start;
  const z = 3.6 + before * 0.42 + Math.max(0, t - slip - 2.2) * 0.25;
  const s = bump(t, slip, slip + 1.9);
  const flail = Math.sin((t - slip) * 13) * s;
  const pumping = Math.sin(t * 6);
  budi.pose({ x: 0.04 - s * 0.18, y: 0.15 - s * 0.06, z, ry: 0, walk: (1 - s) * 0.55, phase: before * 4.5, tired: 0.6, wince: s * 0.7, smile: 0,
    lean: 0.16 - s * 0.3, twist: flail * 0.12,
    lArm: s > 0.2 ? [0.4 + flail * 0.6, 1.3, 0.3] : [0.5, 0.12, 1.1],
    rArm: s > 0.2 ? [0.3 - flail * 0.6, 1.2, 0.4] : [0.35 + pumping * 0.28, 0.2, 1.35 + pumping * 0.3],
    lLeg: s > 0.2 ? [-0.6 + flail * 0.5, 0.7] : undefined,
    head: [s * 0.3 * Math.sin(t * 5), 0.2 + s * 0.15, s * -0.14], surprise: bump(t, slip, slip + 0.6), mouth: talking(c, 'budi') }, t);
  extra.tank.visible = true; extra.tank.position.set(0, 1.62, -0.56); extra.tank.rotation.set(0.12 - s * 0.2, 0, 0); extra.tank.scale.setScalar(1.45);
  mist.emit(t, c.start, V(0.45, 0.85, z + 0.55), { n: 36, life: 0.8, vel: [0.25, -0.15, 1.0], spread: 0.35, gravity: 0.6, size: 0.12, grow: 2.2, opacity: 0.4 }, true);
  mud.emit(t, slip, V(0.45, 0.18, z), { n: 40, life: 0.7, vel: [0.7, 1.6, 0], spread: 0.8, gravity: 6, size: 0.09 });
  w.ducks[2].put(t, c.dt, -0.45, 0.15, 7.7, lerp(0.2, Math.PI + 0.25, ease((t - slip) / 0.45)), false);
  return { cam: V(1.25, lerp(2.0, 1.5, ease(u)), lerp(10.6, 9.6, u)), look: V(0, lerp(1.15, 0.7, ease((t - slip) / 1.2)), z + 0.6), fov: 34, shake: 0.012 + s * 0.05, grade: 'siang' };
}

/* ------------------------------------------------------------------ 5A saung, kopi, drone */
function drone(c: Ctx): Shot {
  const { t, u, extra, bayu, mist, steam } = c;
  const local = t - c.start;
  const sip = bump(local, 1.1, 2.9);
  const seat = V(-7.34, 0.22, 0.08);
  const dp = V(-7.6 + Math.sin(local * 0.55) * 2.6, 2.5 + Math.sin(local * 1.7) * 0.12, 6.2 - local * 0.25);
  const say = talking(c, 'bayu');
  bayu.pose({ x: seat.x, y: seat.y, z: seat.z, ry: 0.32, sit: true, smile: 0.7, lean: -0.08,
    rArm: [lerp(0.65, 1.35, sip), -sip * 0.2, lerp(0.9, 1.75, sip)], lArm: [0.25, 0.25, 0.5],
    lLeg: [-1.5, 1.5], head: [0, sip * -0.12, 0], lookAt: local > 3.6 && say < 0.05 ? dp : undefined, mouth: say, squint: sip * 0.6 }, t);
  const hand = local > 0.5 && local < 3.6;
  if (hand) { bayu.parts.rightArm.elbowGroup.add(extra.coffee); extra.show(extra.coffee, 0, -0.52, 0.1, 0.75); extra.coffee.rotation.x = lerp(1.55, 2.5, sip); }
  else { c.scene.add(extra.coffee); extra.show(extra.coffee, -6.75, 0.68, 0.25, 0.55); }
  const cup = hand ? extra.coffee.getWorldPosition(V(0, 0, 0)) : V(-6.75, 0.72, 0.25);
  steam.emit(t, c.start, cup.add(V(0, 0.08, 0)), { n: 14, life: 1.5, vel: [0.02, 0.28, 0], spread: 0.05, gravity: 0, size: 0.07, grow: 2.5, opacity: 0.55 }, true);
  extra.show(extra.drone, dp.x, dp.y, dp.z, 1.15, Math.sin(local * 0.55) * 0.3);
  extra.drone.rotation.z = -Math.cos(local * 0.55) * 0.14;
  mist.emit(t, c.start, dp.clone().add(V(0, -0.15, 0)), { n: 150, life: 1.3, vel: [0, -1.5, 0], spread: 0.75, gravity: 0.3, size: 0.14, grow: 3.5, opacity: 0.3 }, true);
  const k = ease((local - 3.4) / 2.6);
  return { cam: mix3(V(-5.6, 1.55, 4.2).lerp(V(-5.9, 1.5, 3.5), u), V(-4.4, 3.5, -0.4), k), look: mix3(V(-7.35, 1.15, 0.1), dp.clone().add(V(0, -0.7, 0)), k), fov: lerp(30, 46, k), grade: 'siang' };
}

/* ------------------------------------------------------------------ 6A sabit */
function sabit(c: Ctx): Shot {
  const { t, u, extra, budi, dust } = c;
  const { from, every } = T.sickle;
  const beat = Math.max(0, t - from) / every;
  const n = Math.min(6, Math.floor(beat));
  const f = beat % 1;
  const cut = f < 0.45 ? ease(f / 0.45) : 1 - ease((f - 0.45) / 0.55);
  const wipe = bump(t, c.start + 3.0, c.start + 4.4);
  const x = -8.9 + Math.min(6, beat) * 0.36;
  extra.clumps.forEach((g, i) => { g.visible = true; const done = t > from + (i + 0.4) * every; g.scale.set(1, done ? 0.2 : 1, 1); g.rotation.z = !done && i === n ? Math.sin(t * 14) * 0.05 * cut : Math.sin(t * 1.8 + i) * 0.05; });
  budi.pose({ x: x + 0.1, y: -0.1, z: -17.5, ry: 0, tired: 0.8, smile: 0, breathe: 2,
    lean: lerp(0.75, 0.15, wipe), lLeg: [-0.55, 0.8], rLeg: [-0.3, 0.6],
    rArm: [lerp(0.7, 1.15, cut), lerp(0.35, -0.3, cut), lerp(0.2, 0.7, cut)],
    lArm: wipe > 0.2 ? [1.6, 0.3, 2.35 + Math.sin(t * 9) * 0.12] : [1.0, -0.15, 0.4],
    head: [wipe * -0.35, lerp(0.05, -0.25, wipe), wipe * 0.18], mouth: 0.18 + Math.sin(t * 5) * 0.14 }, t);
  extra.sickle.visible = true; extra.sickle.position.set(0, -0.5, 0.05); extra.sickle.rotation.set(1.5, 0, 0); extra.sickle.scale.setScalar(1.5);
  extra.show(extra.thresher, -10.4, -0.1, -18.6, 1, 0.5);
  dust.emit(t, c.start, V(-10.2, 0.8, -18.3), { n: 90, life: 2.2, vel: [0.8, 0.35, 0.3], spread: 0.55, gravity: 0.25, size: 0.07, opacity: 0.8 }, true);
  for (let i = 0; i < 7; i++) dust.emit(t, from + (i + 0.4) * every, V(-8.9 + i * 0.36, 0.25, -16.7), { n: 18, life: 0.8, vel: [0, 0.9, 0.2], spread: 0.7, gravity: 2, size: 0.06 });
  const a = lerp(-0.75, 0.45, ease(u));
  return { cam: V(x + Math.sin(a) * 4.6, 1.75, -17.3 + Math.cos(a) * 4.6), look: V(x, 0.75, -17.2), fov: 38, shake: 0.01, grade: 'emas' };
}

/* ------------------------------------------------------------------ 7A combine harvester */
function harvester(c: Ctx): Shot {
  const { t, u, extra, bayu, dust } = c;
  const local = t - c.start;
  const hx = lerp(11.8, 7.4, u);
  extra.show(extra.harvester, hx, -0.1, -17.6, 1, -Math.PI / 2);
  const pat = bump(t, T.sackPat - 0.7, T.sackPat + 0.8);
  const tap = Math.max(0, Math.sin((t - T.sackPat) * 9)) * pat;
  bayu.pose({ x: 4.25, y: -0.1, z: -14.2, ry: lerp(0.15, 0.9, pat), smile: 1, lean: pat * 0.28,
    lArm: pat > 0.2 ? [0.55 + tap * 0.18, 0.25, 0.35] : [0.55, -0.35, 2.05],
    rArm: pat > 0.2 ? [-0.1, 0.1, 0.4] : [0.45, -0.35, 2.15],
    head: [0, pat * 0.25 + Math.sin(local * 2.4) * 0.04, -0.05] }, t);
  extra.show(extra.sack, 5.15, -0.1, -14.0, 1.1, -0.3);
  dust.emit(t, c.start, V(hx - 2.0, 0.7, -17.4), { n: 170, life: 2.0, vel: [1.5, 0.8, 0.5], spread: 1.0, gravity: 0.5, size: 0.11, opacity: 0.75 }, true);
  const k = ease((local - 1.2) / 4.5);
  return { cam: mix3(V(3.4, 0.55, -10.6), V(2.6, 2.0, -7.0), k), look: mix3(V(5.2, 1.35, -15), V(6.6, 1.1, -16.5), k), fov: lerp(40, 46, k), grade: 'emas' };
}

/* ------------------------------------------------------------------ 8A IoT */
function iot(c: Ctx): Shot {
  const { t, extra, bayu } = c;
  const local = t - c.start;
  const swipe = T.swipes.reduce((a, s) => Math.max(a, bump(t, s - 0.2, s + 0.45)), 0);
  const sx = T.swipes.reduce((a, s) => (t > s - 0.1 && t < s + 0.45 ? ease((t - s + 0.1) / 0.45) : a), 0);
  bayu.pose({ x: 0.2, y: 0.15, z: -7.8, ry: Math.PI, smile: 0.8,
    lArm: [0.75, -0.12, 1.5], rArm: [0.85 + swipe * 0.12, -0.28 + sx * 0.3 * swipe, 1.45 - swipe * 0.15],
    head: [0, local < 5 ? 0.28 : 0.02, 0] }, t);
  extra.tab.visible = true; extra.tab.position.set(0.02, 2.02, 0.66); extra.tab.rotation.set(-0.75, Math.PI, 0); extra.tab.scale.setScalar(0.62);
  extra.drawScreen(t);
  extra.sensors.forEach((s) => (s.visible = true));
  const rack = ease((local - 4.6) / 1.4);
  const back = ease((local - 6.2) / 4.5);
  const cam = mix3(V(0.62, 1.78, -6.55), V(2.4, 3.6, -3.2), back);
  const tabletAt = V(0.19, 1.2, -8.12), field = V(-0.5, 0.2, -16);
  const look = mix3(tabletAt, field, rack);
  return { cam, look, fov: lerp(34, 46, back), focus: lerp(cam.distanceTo(tabletAt), cam.distanceTo(field), rack), aperture: 0.0035 * (1 - back), grade: 'emas' };
}

/* ------------------------------------------------------------------ 9A rumah golden hour */
function rumah(c: Ctx): Shot {
  const { t, u, w } = c;
  for (let i = 0; i < 5; i++) w.ducks[i].put(t, c.dt, 14.6 + (t - c.start) * 0.75 - i * 0.62, -0.01, 9.6 + Math.sin(t * 1.4 - i) * 0.08, Math.PI / 2);
  const k = ease((u - 0.25) / 0.75);
  return { cam: mix3(V(13.5, 3.4, 23), V(20.2, 1.7, 8.0), k), look: mix3(V(17.8, 1.7, 1), V(21.6, 1.5, 0), k), fov: lerp(46, 34, k), grade: 'sore' };
}

/* ------------------------------------------------------------------ 10A makan bersama */
function makan(c: Ctx): Shot {
  const { t, extra, bayu, budi, w, steam } = c;
  const local = t - c.start;
  const show = bump(t, 68.0, 71.3);
  const laugh = Math.max(bump(t, 70.4, 71.6), bump(t, 75.3, 77.4));
  const eatB = Math.max(bump(t, 68.3, 69.7), bump(t, 72.2, 73.6), bump(t, 74.9, 76.2));
  const eatU = Math.max(bump(t, 72.6, 73.8), bump(t, 75.6, 76.8));
  const chew = (on: number) => on * Math.max(0, Math.sin(t * 11)) * 0.25;
  const budiSay = talking(c, 'budi'), bayuSay = talking(c, 'bayu');
  budi.pose({ x: 20.72, y: 0.3, z: -5.4, ry: 1.2, sit: true, smile: 1, squint: laugh, lean: 0.06 + eatU * 0.12 - laugh * 0.1,
    rArm: show > 0.2 ? [1.5 + Math.sin(t * 7) * 0.08, -0.05, 0.85] : [0.55 + eatU * 0.75, -0.15 * eatU, 1.15 + eatU * 0.85],
    lArm: [0.75, 0.05, 0.75], head: [-0.15, laugh * -0.18, Math.sin(t * 12) * 0.05 * laugh],
    lookAt: show > 0.2 && budiSay < 0.05 ? V(21.3, 1.5, -5.2) : V(23.28, 1.5, -5.4), mouth: Math.max(budiSay, chew(eatU), laugh * (0.5 + 0.3 * Math.sin(t * 13))) }, t);
  const nod = bump(t, 69.3, 71.0) * Math.max(0, Math.sin(t * 6)) * 0.2;
  bayu.pose({ x: 23.28, y: 0.3, z: -5.4, ry: -1.2, sit: true, smile: 1, squint: laugh, lean: 0.06 + eatB * 0.14,
    rArm: [0.55 + eatB * 0.75, -0.18 * eatB, 1.15 + eatB * 0.9], lArm: [0.75, 0.05, 0.75],
    head: [0.15, nod - laugh * 0.15, Math.sin(t * 11) * 0.04 * laugh],
    lookAt: V(20.72, 1.5, -5.4), mouth: Math.max(bayuSay, chew(eatB), laugh * (0.4 + 0.3 * Math.sin(t * 14))) }, t);
  extra.bayuSpoon.visible = true;
  extra.fish.visible = show > 0.05; extra.fish.scale.setScalar(1.2);
  extra.show(extra.nasi, 22.0, 1.12, -5.3, 0.62);
  extra.show(extra.sambal, 22.0, 1.12, -5.05, 0.38);
  extra.show(extra.lauk, 22.0, 1.12, -5.58, 0.55);
  for (const x of [21.55, 22.45]) steam.emit(t, c.start, V(x, 1.2, -5.3), { n: 12, life: 1.6, vel: [0, 0.3, 0], spread: 0.06, gravity: 0, size: 0.09, grow: 2.4, opacity: 0.45 }, true);
  for (let i = 3; i < 6; i++) w.ducks[i].group.visible = false;
  const warm = { grade: 'sore' as const };
  if (t > 69.75 && t < 71.0) { const k = (t - 69.75) / 1.25; return { cam: V(22.05 - k * 0.15, 2.15 - k * 0.15, -3.85 - k * 0.1), look: V(22.0, 1.12, -5.3), fov: 30, focus: 1.8, aperture: 0.004, ...warm }; }
  const k = ease(local / 9.5);
  return { cam: V(lerp(22.5, 21.9, k), lerp(2.3, 2.0, k), lerp(-0.6, -1.5, ease((local - 3.6) / 5))), look: V(22.0, 1.3, -5.4), fov: lerp(52, 56, k), shake: 0.006, ...warm };
}

export const SHOTS: Record<string, (c: Ctx) => Shot> = { cangkul, traktor, semprot, drone, sabit, harvester, iot, rumah, makan };
