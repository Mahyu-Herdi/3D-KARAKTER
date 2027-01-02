import * as THREE from 'three';
import { createMiniatureVillaCast } from './scene/miniatureVillaRigFactory';
import { createMiniatureVillaSet } from './scene/miniatureVillaSet';
import { sampleVillaState } from './scene/villaSequence';

export interface ZezenVillaRenderer {
  renderFrame(frame: number, fps?: number): void;
  dispose(): void;
}

interface PoseArm {
  shoulderGroup: THREE.Group;
  elbowGroup: THREE.Group;
  hand?: { wristGroup: THREE.Group };
}
interface CharacterPoseParts {
  leftArm?: PoseArm;
  rightArm?: PoseArm;
  headGroup?: THREE.Group;
  hipsGroup?: THREE.Group;
}
interface EulerBase { x: number; y: number; z: number }

function createDuck(): THREE.Group {
  const duck = new THREE.Group();
  duck.name = 'FinalRevealDuck';
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4d34f, roughness: 0.72 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe8792f, roughness: 0.62 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x171717 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), bodyMat);
  body.scale.set(1.15, 0.82, 0.9);
  body.position.y = 0.28;
  duck.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), bodyMat);
  head.position.set(0.19, 0.52, 0.02);
  duck.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 12), beakMat);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.38, 0.48, 0.02);
  duck.add(beak);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), eyeMat);
  eye.position.set(0.26, 0.57, 0.17);
  duck.add(eye);
  const wing = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), bodyMat);
  wing.scale.set(0.42, 0.72, 0.95);
  wing.position.set(-0.02, 0.34, 0.22);
  duck.add(wing);
  return duck;
}

/**
 * Standalone deterministic renderer. Use renderFrame(frame, 30) for exact
 * frame capture; the app's existing interactive character viewer is untouched.
 */
export async function createZezenVillaRenderer(canvas: HTMLCanvasElement): Promise<ZezenVillaRenderer> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.setSize(1080, 1920, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd7e1e8);
  const camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.05, 100);
  camera.position.set(0.2, 2.1, 7.8);

  const hemi = new THREE.HemisphereLight(0xe9f4ff, 0x534333, 1.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe2bd, 3.1);
  key.position.set(-4, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9ac8ed, 1.2);
  fill.position.set(5, 4, -4);
  scene.add(fill);

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x777d80, roughness: 0.96 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  scene.add(floor);

  const textureLoader = new THREE.TextureLoader();
  const [logoTexture, backTexture] = await Promise.all([
    textureLoader.loadAsync('/assets/erbea/erbea-logo.png'),
    textureLoader.loadAsync('/assets/erbea/erbea-astronaut.png'),
  ]);
  logoTexture.colorSpace = THREE.SRGBColorSpace;
  backTexture.colorSpace = THREE.SRGBColorSpace;

  const cast = createMiniatureVillaCast({
    erbeaLogoTex: logoTexture,
    erbeaBackTex: backTexture,
    maxAniso: renderer.capabilities.getMaxAnisotropy(),
  });
  cast.group.scale.setScalar(0.46);
  scene.add(cast.group);

  const villa = createMiniatureVillaSet();
  scene.add(villa.group);

  const duck = createDuck();
  duck.scale.setScalar(0.42);
  duck.position.set(1.85, 0, 2.25);
  duck.visible = false;
  scene.add(duck);

  const lookTarget = new THREE.Vector3(0, 1.05, 0);
  const cameraFrom = new THREE.Vector3(0.15, 1.7, 5.8);
  const cameraTo = new THREE.Vector3(5.7, 5.2, 9.5);
  const temp = new THREE.Vector3();
  const basePositions = Object.values(cast.characters).map((character) => ({
    id: character.id,
    root: character.root,
    x: character.root.position.x,
    z: character.root.position.z,
    parts: character.parts as CharacterPoseParts,
  }));
  const armBases = new Map<THREE.Group, EulerBase>();
  for (const character of basePositions) {
    for (const arm of [character.parts.leftArm, character.parts.rightArm]) {
      if (!arm) continue;
      armBases.set(arm.shoulderGroup, { x: arm.shoulderGroup.rotation.x, y: arm.shoulderGroup.rotation.y, z: arm.shoulderGroup.rotation.z });
      armBases.set(arm.elbowGroup, { x: arm.elbowGroup.rotation.x, y: arm.elbowGroup.rotation.y, z: arm.elbowGroup.rotation.z });
      if (arm.hand) armBases.set(arm.hand.wristGroup, { x: arm.hand.wristGroup.rotation.x, y: arm.hand.wristGroup.rotation.y, z: arm.hand.wristGroup.rotation.z });
    }
  }
  const pulse = (time: number, start: number, end: number): number => {
    const fadeIn = THREE.MathUtils.smoothstep(time, start, start + 0.65);
    const fadeOut = 1 - THREE.MathUtils.smoothstep(time, end - 0.65, end);
    return Math.min(fadeIn, fadeOut);
  };
  const poseArm = (arm: PoseArm | undefined, weight: number, lift: number, bend: number): void => {
    if (!arm) return;
    const shoulder = armBases.get(arm.shoulderGroup);
    const elbow = armBases.get(arm.elbowGroup);
    if (shoulder) {
      arm.shoulderGroup.rotation.x = shoulder.x - lift * weight;
      arm.shoulderGroup.rotation.y = shoulder.y;
      arm.shoulderGroup.rotation.z = shoulder.z + bend * weight;
    }
    if (elbow) {
      arm.elbowGroup.rotation.x = elbow.x - 0.24 * weight;
      arm.elbowGroup.rotation.y = elbow.y;
      arm.elbowGroup.rotation.z = elbow.z - bend * 0.45 * weight;
    }
  };

  const renderFrame = (frame: number, fps = 30): void => {
    const state = sampleVillaState(frame, fps);
    villa.update(state);

    // Small idle movement keeps the cast alive without changing original rig pivots.
    for (let i = 0; i < basePositions.length; i++) {
      const item = basePositions[i];
      const phase = state.t * 2.2 + i * 1.7;
      item.root.position.y = 0.012 + Math.sin(phase) * 0.012;
      item.root.position.x = item.x;
      item.root.position.z = item.z;
      const p = item.parts;
      const bayuWork = Math.max(pulse(state.t, 1.4, 3.2), pulse(state.t, 5.1, 8.8), pulse(state.t, 18.1, 22.6), pulse(state.t, 49.8, 52.2), pulse(state.t, 63.4, 64.8));
      const budiWork = Math.max(pulse(state.t, 2.5, 5.0), pulse(state.t, 12.8, 15.8), pulse(state.t, 31.8, 36.8));
      const zezenCurious = Math.max(pulse(state.t, 15.8, 18.1), pulse(state.t, 35.8, 38.5), pulse(state.t, 52.5, 55.0));
      const dekWork = Math.max(pulse(state.t, 27.8, 30.8), pulse(state.t, 44.1, 49.2), pulse(state.t, 59.4, 62.8));
      if (item.id === 'bayu') {
        poseArm(p.leftArm, bayuWork, 0.82, -0.2);
        poseArm(p.rightArm, bayuWork, 0.62, 0.18);
      } else if (item.id === 'budi') {
        poseArm(p.leftArm, budiWork, 0.58, -0.18);
        poseArm(p.rightArm, budiWork, 0.72, 0.2);
      } else if (item.id === 'zezen') {
        poseArm(p.rightArm, zezenCurious, 0.88, -0.28);
        poseArm(p.leftArm, zezenCurious * 0.55, 0.48, 0.16);
      } else {
        poseArm(p.leftArm, dekWork, 0.74, -0.18);
        poseArm(p.rightArm, dekWork, 0.58, 0.2);
      }
    }

    const reveal = THREE.MathUtils.smoothstep(state.pullBack, 0, 1);
    temp.copy(cameraFrom).lerp(cameraTo, reveal);
    const orbit = state.scene === 5 ? Math.sin(state.sceneProgress * Math.PI * 2) * 0.42 : 0;
    temp.x += orbit;
    camera.position.copy(temp);
    lookTarget.set(0, THREE.MathUtils.lerp(1.0, 1.05, reveal), 0);
    camera.lookAt(lookTarget);

    const warm = state.led;
    scene.background = new THREE.Color(0xd7e1e8).lerp(new THREE.Color(0x17263d), warm * 0.28);
    key.intensity = THREE.MathUtils.lerp(3.1, 1.2, warm);
    fill.intensity = THREE.MathUtils.lerp(1.2, 0.55, warm);
    duck.visible = state.duckReveal > 0.01;
    duck.position.x = THREE.MathUtils.lerp(2.65, 1.85, state.duckReveal);
    duck.position.z = THREE.MathUtils.lerp(2.8, 2.25, state.duckReveal);
    duck.rotation.y = -0.25 + Math.sin(state.t * 3.2) * 0.06;
    renderer.render(scene, camera);
  };

  renderFrame(0, 30);

  return {
    renderFrame,
    dispose() {
      cast.dispose();
      villa.dispose();
      logoTexture.dispose();
      backTexture.dispose();
      renderer.dispose();
    },
  };
}
