import * as THREE from 'three';
import { buildSmoothBayuRigParts } from '../../src/scene/smoothBayu';
import { buildSmoothBudiRigParts } from '../../src/scene/smoothCastMembers';
import { createProceduralSurfaceMaps } from '../../src/scene/proceduralMaps';

export const HUMAN = 0.52; // skala yang sama dengan mode jelajah studio
export const HIP = 1.76;

const keep = <T,>(x: T): T => x;

function printTexture(img: HTMLImageElement, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const k = Math.min(w / img.width, h / img.height);
  c.getContext('2d')!.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Latar hitam pada gambar astronot dibuat transparan. */
function keyOutBlack(t: THREE.CanvasTexture) {
  const c = t.image as HTMLCanvasElement;
  const g = c.getContext('2d')!;
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i] + d.data[i + 1] + d.data[i + 2] < 36) d.data[i + 3] = 0;
  g.putImageData(d, 0, 0);
  t.needsUpdate = true;
  return t;
}

export interface Pose {
  x: number; y: number; z: number; ry: number;
  sit?: boolean; walk?: number; phase?: number;
  lean?: number; twist?: number;
  lArm?: [number, number, number]; // [angkat ke depan, buka ke samping, tekuk siku]
  rArm?: [number, number, number];
  lLeg?: [number, number]; // [paha, lutut]
  rLeg?: [number, number];
  head?: [number, number, number]; // [yaw, pitch, roll]
  lookAt?: THREE.Vector3;
  smile?: number; tired?: number; squint?: number; wince?: number; surprise?: number;
  mouth?: number; breathe?: number;
}

export type Actor = ReturnType<typeof makeActor>;

function makeActor(root: THREE.Group, parts: any, seed: number) {
  root.scale.setScalar(HUMAN);
  const base = {
    hips: parts.hipsGroup.position.clone(),
    mouth: parts.mouthGroup.position.clone(),
    lBrow: parts.leftEye.browGroup.position.clone(),
    rBrow: parts.rightEye.browGroup.position.clone(),
  };
  root.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; } });

  return {
    root, parts, seed,
    pose(p: Pose, t: number) {
      const br = Math.sin(t * (p.breathe ?? 1) * 2.1 + seed);
      const tired = p.tired ?? 0, wince = p.wince ?? 0, smile = p.smile ?? 0.3;
      root.visible = true;
      root.position.set(p.x, p.y + (p.sit ? -0.345 : 0), p.z);
      root.rotation.set(0, p.ry, 0);
      const w = p.walk ?? 0, ph = p.phase ?? 0, sw = Math.sin(ph) * w;

      parts.hipsGroup.position.copy(base.hips);
      parts.hipsGroup.position.y += Math.abs(Math.cos(ph)) * 0.06 * w;
      parts.hipsGroup.position.x += Math.sin(t * 0.9 + seed) * 0.012;
      parts.spineGroup.rotation.set((p.lean ?? 0) + br * 0.012 * (1 + tired * 2), (p.twist ?? 0) + sw * 0.06, Math.sin(t * 0.7 + seed) * 0.012);
      parts.torsoGroup.scale.set(1 + br * 0.008, 1 + br * (0.012 + tired * 0.02), 1 + br * 0.02);

      const arm = (a: any, side: number, v: [number, number, number] | undefined, swing: number) => {
        const [fwd, out, bend] = v ?? [swing, 0.06, 0.18];
        a.shoulderGroup.rotation.set(-fwd + br * 0.015, 0, side * (out + br * 0.012));
        a.shoulderGroup.position.y = (a.shoulderY ?? 0.65) + br * (0.008 + tired * 0.025);
        a.elbowGroup.rotation.set(-bend, 0, 0);
      };
      arm(parts.leftArm, 1, p.lArm, -sw * 0.5);
      arm(parts.rightArm, -1, p.rArm, sw * 0.5);

      const leg = (l: any, v: [number, number] | undefined, s: number) => {
        const [thigh, knee] = p.sit ? [-1.5, 1.5] : v ?? [-s * 0.55, Math.max(0, s) * 0.7];
        l.hipJoint.rotation.x = thigh;
        l.kneeJoint.rotation.x = knee;
        l.ankleJoint.rotation.x = p.sit ? 0 : -(thigh + knee) * 0.6;
      };
      leg(parts.leftLeg, p.lLeg, sw);
      leg(parts.rightLeg, p.rLeg, -sw);
      parts.updateSarung?.(p.sit ? 0 : w, sw);

      // kepala: menoleh ke objek atau mengikuti nilai manual, plus gerak halus
      let [yaw, pitch, roll] = p.head ?? [0, 0, 0];
      if (p.lookAt) {
        const d = p.lookAt.clone().sub(new THREE.Vector3(p.x, p.y + 1.35, p.z));
        let rel = Math.atan2(d.x, d.z) - p.ry;
        rel = Math.atan2(Math.sin(rel), Math.cos(rel));
        yaw += THREE.MathUtils.clamp(rel, -0.9, 0.9);
        pitch += THREE.MathUtils.clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.5, 0.5);
      }
      yaw += Math.sin(t * 0.83 + seed * 3) * 0.06;
      pitch += Math.sin(t * 1.31 + seed) * 0.025;
      const mouth = p.mouth ?? 0;
      parts.neckGroup.rotation.set(pitch * 0.35, yaw * 0.4, 0);
      parts.headGroup.rotation.set(pitch * 0.65 + mouth * 0.05 * Math.sin(t * 9), yaw * 0.6, roll + mouth * 0.03 * Math.sin(t * 5));

      // kedip
      const cyc = (t + seed * 1.7) % (3.1 + (seed % 3) * 0.4);
      const blink = cyc < 0.18 ? Math.sin((cyc / 0.18) * Math.PI) : 0;
      const upper = Math.min(1, Math.max(blink, 0.05 + tired * 0.35 + wince * 0.75 + (p.squint ?? 0) * 0.5));
      const lower = Math.max(0.001, blink * 0.12 + smile * 0.2 + wince * 0.4);
      for (const [eye, side, bb] of [[parts.leftEye, 1, base.lBrow], [parts.rightEye, -1, base.rBrow]] as const) {
        eye.upperLidPivot.scale.y = Math.max(0.001, upper);
        eye.lowerLidPivot.scale.y = lower;
        eye.pupilGroup.position.set(Math.sin(t * 0.6 + seed) * 0.012 + yaw * 0.025, -pitch * 0.02, 0.015);
        eye.browGroup.position.set(bb.x, bb.y - wince * 0.05 + (p.surprise ?? 0) * 0.07 + mouth * 0.015, bb.z);
        eye.browGroup.rotation.z = side * (tired * 0.22 - wince * 0.35 + 0.02);
      }
      parts.matBlush.opacity = 0.15 + smile * 0.25;

      const mW = 0.2 + smile * 0.07 - wince * 0.02;
      const mH = THREE.MathUtils.clamp(0.028 + mouth * 0.14 + wince * 0.05 + (p.surprise ?? 0) * 0.08 + tired * 0.03 * Math.max(0, br), 0.025, 0.2);
      parts.mouthGroup.position.y = base.mouth.y - mouth * 0.012;
      parts.mouthCavity.scale.set(mW, mH, 1);
      parts.lipTop.scale.x = parts.lipBottom.scale.x = mW + 0.01;
      parts.lipTop.position.y = mH * 0.5 + 0.006;
      parts.lipBottom.position.y = -mH * 0.5 - 0.006;
      parts.upperTeeth.visible = mH > 0.048;
      parts.upperTeeth.scale.set(mW * 0.82, Math.min(0.052, mH * 0.4), 1);
      parts.upperTeeth.position.y = mH * 0.5 - parts.upperTeeth.scale.y * 0.5 - 0.004;
      parts.tongueMesh.visible = mH > 0.08;
      parts.tongueMesh.scale.set(mW * 0.62, Math.min(0.068, mH * 0.4), 1);
      parts.tongueMesh.position.y = -mH * 0.5 + parts.tongueMesh.scale.y * 0.5 + 0.005;
      const corner = smile > 0.45 && mouth < 0.15;
      parts.mouthCornerLeft.visible = parts.mouthCornerRight.visible = corner;
      parts.mouthCornerLeft.position.set(mW * 0.5 + 0.012, smile * 0.02, 0);
      parts.mouthCornerRight.position.set(-mW * 0.5 - 0.012, smile * 0.02, 0);
    },
  };
}

export function buildCast(scene: THREE.Scene, maxAniso: number, logo: HTMLImageElement, astro: HTMLImageElement) {
  const std = (color: number, roughness: number) => new THREE.MeshStandardMaterial({ color, roughness });
  const sharedFaceMats = {
    eyeWhite: std(0xfafaf8, 0.2), pupil: std(0x11151b, 0.1), catchlight: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    mouthDark: std(0x3b1d22, 0.9), mouthLip: std(0x5c2c2c, 0.72), teeth: std(0xf7f5ef, 0.28), tongue: std(0xd9666b, 0.56),
  };
  const surfaceMaps = createProceduralSurfaceMaps(maxAniso);
  const common = { trackGeo: keep, trackMat: keep, trackTex: keep, surfaceMaps, maxAniso, blushOpacity: 0.2, sharedFaceMats };

  const bayuRoot = new THREE.Group(), budiRoot = new THREE.Group();
  scene.add(bayuRoot, budiRoot);
  const bayu = buildSmoothBayuRigParts({
    ...common, root: bayuRoot,
    erbeaLogoTex: printTexture(logo, 512, 208), erbeaBackTex: keyOutBlack(printTexture(astro, 512, 640)),
  });
  const budi = buildSmoothBudiRigParts({ ...common, root: budiRoot });
  return { bayu: makeActor(bayuRoot, bayu, 1.3), budi: makeActor(budiRoot, budi, 4.1) };
}
