import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {
  CameraFocusId,
  CameraNavMode,
  CharacterController,
  CharacterId,
  Expression,
  Pose,
  ThemeMode,
  TimeOfDay,
} from './types';
import { buildScoopyProp } from './scoopyProp';
import { buildCarProp } from './carProp';
import { buildRoadProp } from './roadProp';
import { buildLuxuryHouseProp } from './luxuryHouseProp';

interface ExpressionParams {
  browY: number;
  browRot: number;
  browX: number;
  upperLid: number;
  lowerLid: number;
  eyeScaleY: number;
  pupilScale: number;
  mouthWidth: number;
  mouthOpen: number;
  mouthY: number;
  cornerLift: number;
  cornerRot: number;
  cornerX: number;
  teethShow: number;
  tongueShow: number;
  blushOpacity: number;
  headTiltX: number;
}

const EXPRESSION_PRESETS: Record<Expression, ExpressionParams> = {
  normal: {
    browY: 0.64,
    browRot: 0.04,
    browX: 0.215,
    upperLid: 0.06,
    lowerLid: 0.0,
    eyeScaleY: 1.0,
    pupilScale: 1.0,
    mouthWidth: 0.21,
    mouthOpen: 0.032,
    mouthY: 0.23,
    cornerLift: 0.015,
    cornerRot: 0.35,
    cornerX: 0.115,
    teethShow: 0.0,
    tongueShow: 0.0,
    blushOpacity: 0.22,
    headTiltX: 0.0,
  },
  happy: {
    browY: 0.675,
    browRot: 0.12,
    browX: 0.22,
    upperLid: 0.0,
    lowerLid: 0.42,
    eyeScaleY: 0.96,
    pupilScale: 1.08,
    mouthWidth: 0.28,
    mouthOpen: 0.125,
    mouthY: 0.225,
    cornerLift: 0.062,
    cornerRot: 0.72,
    cornerX: 0.145,
    teethShow: 1.0,
    tongueShow: 0.85,
    blushOpacity: 0.58,
    headTiltX: -0.04,
  },
  angry: {
    browY: 0.595,
    browRot: -0.38,
    browX: 0.195,
    upperLid: 0.34,
    lowerLid: 0.14,
    eyeScaleY: 0.88,
    pupilScale: 0.86,
    mouthWidth: 0.23,
    mouthOpen: 0.055,
    mouthY: 0.215,
    cornerLift: -0.048,
    cornerRot: -0.68,
    cornerX: 0.12,
    teethShow: 0.75,
    tongueShow: 0.0,
    blushOpacity: 0.0,
    headTiltX: 0.07,
  },
  surprised: {
    browY: 0.705,
    browRot: 0.16,
    browX: 0.22,
    upperLid: 0.0,
    lowerLid: 0.0,
    eyeScaleY: 1.18,
    pupilScale: 0.72,
    mouthWidth: 0.135,
    mouthOpen: 0.19,
    mouthY: 0.215,
    cornerLift: 0.0,
    cornerRot: 0.0,
    cornerX: 0.072,
    teethShow: 0.25,
    tongueShow: 0.65,
    blushOpacity: 0.14,
    headTiltX: -0.08,
  },
};

const THEME_PALETTES = {
  light: {
    bg: 0xeaeff2,
    fog: 0xeaeff2,
    floor: 0xe4e9ed,
    gridMain: 0x9aa9b4,
    gridSub: 0xcfd7de,
    hemiSky: 0xeef5fc,
    hemiGround: 0xc9bdae,
    hemiIntensity: 1.05,
    keyColor: 0xfff3e0,
    keyIntensity: 2.15,
    fillColor: 0xcfe2f5,
    fillIntensity: 0.75,
    rimColor: 0xffffff,
    rimIntensity: 0.85,
    shadowOpacity: 0.34,
  },
  dark: {
    bg: 0x14181f,
    fog: 0x14181f,
    floor: 0x1a1f28,
    gridMain: 0x3b4858,
    gridSub: 0x242c38,
    hemiSky: 0x7ea0c4,
    hemiGround: 0x241f1c,
    hemiIntensity: 0.68,
    keyColor: 0xffe6c4,
    keyIntensity: 2.0,
    fillColor: 0x6ea0cf,
    fillIntensity: 0.55,
    rimColor: 0xaad4e6,
    rimIntensity: 1.15,
    shadowOpacity: 0.55,
  },
};

const TIME_PALETTES = {
  siang: {
    bg: 0x9ec8ea,
    fog: 0x9ec8ea,
    floor: 0xdde6ed,
    hemiSky: 0xdcecfc,
    hemiGround: 0xb5ab9e,
    hemiIntensity: 1.15,
    keyColor: 0xfff3e0,
    keyIntensity: 2.2,
    fillColor: 0xcfe2f5,
    fillIntensity: 0.75,
    rimColor: 0xffffff,
    rimIntensity: 0.85,
    shadowOpacity: 0.34,
    starOpacity: 0.0,
    sunColor: 0xffe259,
    sunCorona: 0xff9922,
  },
  sore: {
    bg: 0xd46f4d,
    fog: 0xd46f4d,
    floor: 0xc49d8e,
    hemiSky: 0xfca57c,
    hemiGround: 0x5e382b,
    hemiIntensity: 0.95,
    keyColor: 0xff8838,
    keyIntensity: 2.1,
    fillColor: 0x8a4f6e,
    fillIntensity: 0.65,
    rimColor: 0xffd099,
    rimIntensity: 1.25,
    shadowOpacity: 0.42,
    starOpacity: 0.12,
    sunColor: 0xff6b2b,
    sunCorona: 0xdb3612,
  },
  malam: {
    bg: 0x0c121c,
    fog: 0x0c121c,
    floor: 0x141822,
    hemiSky: 0x243954,
    hemiGround: 0x0e1218,
    hemiIntensity: 0.48,
    keyColor: 0x9bc2e8,
    keyIntensity: 0.85,
    fillColor: 0x1b293d,
    fillIntensity: 0.35,
    rimColor: 0x5e8bb5,
    rimIntensity: 0.75,
    shadowOpacity: 0.58,
    starOpacity: 0.92,
    sunColor: 0x442211,
    sunCorona: 0x221105,
  },
};


interface EyeRig {
  eyeGroup: THREE.Group;
  pupilGroup: THREE.Group;
  upperLidPivot: THREE.Group;
  lowerLidPivot: THREE.Group;
  browGroup: THREE.Group;
}

interface ArmRig {
  shoulderGroup: THREE.Group;
  elbowGroup: THREE.Group;
  shoulderY: number;
}

interface LegRig {
  hipJoint: THREE.Group;
  kneeJoint: THREE.Group;
  ankleJoint: THREE.Group;
}

interface CharacterRig {
  id: 'bayu' | 'risma' | 'zezen';
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  hipsGroup: THREE.Group;
  spineGroup: THREE.Group;
  torsoGroup: THREE.Group;
  neckGroup: THREE.Group;
  headGroup: THREE.Group;
  leftEye: EyeRig;
  rightEye: EyeRig;
  matBlush: THREE.MeshBasicMaterial;
  mouthGroup: THREE.Group;
  mouthCavity: THREE.Mesh;
  upperTeeth: THREE.Mesh;
  tongueMesh: THREE.Mesh;
  lipTop: THREE.Mesh;
  lipBottom: THREE.Mesh;
  mouthCornerLeft: THREE.Group;
  mouthCornerRight: THREE.Group;
  leftArm: ArmRig;
  rightArm: ArmRig;
  leftLeg: LegRig;
  rightLeg: LegRig;
  // Independent per-character animation state
  faceState: ExpressionParams;
  nextBlinkTimer: number;
  blinkElapsed: number;
  blinkDoublePending: boolean;
  blinkAmount: number;
  lookTimer: number;
  targetHeadYaw: number;
  targetHeadPitch: number;
  targetGazeX: number;
  targetGazeY: number;
  headYaw: number;
  headPitch: number;
  gazeX: number;
  gazeY: number;
  talkBurstTimer: number;
  talkPause: boolean;
  talkOpen: number;
  talkWidthScale: number;
  wWalk: number;
  wWave: number;
  walkPhase: number;
  wavePhase: number;
  phaseOffset: number;
  happyImpulse: number;
  surpriseImpulse: number;
  targetX: number;
  targetZ: number;
  targetRotY: number;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createVoxelFabricTexture(
  baseHex: string,
  variance: number,
  size: number,
  anisotropy: number,
  seedStart: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const base = new THREE.Color(baseHex);
  const r0 = Math.round(base.r * 255);
  const g0 = Math.round(base.g * 255);
  const b0 = Math.round(base.b * 255);

  const cell = 8;
  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const d = (rand() - 0.5) * variance * 2;
      const r = THREE.MathUtils.clamp(Math.round(r0 + d), 0, 255);
      const g = THREE.MathUtils.clamp(Math.round(g0 + d), 0, 255);
      const b = THREE.MathUtils.clamp(Math.round(b0 + d), 0, 255);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, cell, cell);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = anisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(12, 18, 24, 0.85)');
  grad.addColorStop(0.5, 'rgba(12, 18, 24, 0.35)');
  grad.addColorStop(1, 'rgba(12, 18, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface CreateCharacterSceneOptions {
  container: HTMLElement;
  initialTheme: ThemeMode;
  initialTimeOfDay?: TimeOfDay;
  initialCharacter?: CharacterId;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export function createCharacterScene(options: CreateCharacterSceneOptions): CharacterController {
  const {
    container,
    initialTheme,
    initialTimeOfDay = 'siang',
    initialCharacter = 'bayu',
    onContextLost,
    onContextRestored,
  } = options;
  const isSoftwareGl = detectSoftwareGl();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    onContextLost?.();
  };
  const handleContextRestored = () => {
    onContextRestored?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const palette0 = THEME_PALETTES[initialTheme];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette0.bg);
  scene.fog = new THREE.Fog(palette0.fog, 28, 72);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 920);

  const soloCamPos = new THREE.Vector3(3.15, 2.38, 6.35);
  const soloTarget = new THREE.Vector3(0, 1.48, 0);
  const zezenCamPos = new THREE.Vector3(2.55, 1.75, 5.05);
  const zezenTarget = new THREE.Vector3(0, 1.15, 0);
  const scoopyCamPos = new THREE.Vector3(4.7, 2.75, 7.2);
  const scoopyTarget = new THREE.Vector3(0, 1.25, 0);
  const carCamPos = new THREE.Vector3(10.8, 5.1, 14.2);
  const carTarget = new THREE.Vector3(0, 1.88, 0);
  const roadCamPos = new THREE.Vector3(-8.0, 68.0, 96.0);
  const roadTarget = new THREE.Vector3(10.0, 2.5, -42.0);
  const rumahCamPos = new THREE.Vector3(17.5, 10.2, 26.5);
  const rumahTarget = new THREE.Vector3(-0.5, 4.1, 0.2);
  const trioCamPos = new THREE.Vector3(6.8, 5.2, 22.0);
  const trioTarget = new THREE.Vector3(0.0, 1.8, -0.8);

  const FOCUS_PRESETS: Record<
    CameraFocusId,
    { pos: [number, number, number]; target: [number, number, number] }
  > = {
    desa: { pos: [-8.0, 68.0, 96.0], target: [10.0, 2.5, -42.0] },
    lapangan: { pos: [22.0, 26.0, 66.0], target: [0.0, 1.5, 34.0] },
    rumahMewah: { pos: [-16.0, 19.0, 56.0], target: [-43.0, 5.5, 34.0] },
    sawah: { pos: [-18.0, 26.0, 108.0], target: [2.0, 1.8, 66.0] },
    kampung: { pos: [-42.0, 24.0, -18.0], target: [2.0, 3.2, -50.0] },
    kampung2: { pos: [128.0, 32.0, 22.0], target: [188.0, 2.5, -20.0] },
    kolam: { pos: [32.0, 18.5, -2.0], target: [53.0, 1.5, -25.0] },
    perkebunan: { pos: [40.0, 21.0, 66.0], target: [64.0, 2.0, 37.0] },
    bukit: { pos: [-65.0, 74.0, 138.0], target: [0.0, 14.0, -88.0] },
    kedai: { pos: [38.0, 15.0, -56.0], target: [45.5, 2.2, -72.0] },
  };

  const getDefaultCameraView = (id: CharacterId): [THREE.Vector3, THREE.Vector3] => {
    if (id === 'all') return [trioCamPos, trioTarget];
    if (id === 'zezen') return [zezenCamPos, zezenTarget];
    if (id === 'scoopy') return [scoopyCamPos, scoopyTarget];
    if (id === 'mobil') return [carCamPos, carTarget];
    if (id === 'jalan') return [roadCamPos, roadTarget];
    if (id === 'rumah') return [rumahCamPos, rumahTarget];
    return [soloCamPos, soloTarget];
  };

  const [initCamPos, initTarget] = getDefaultCameraView(initialCharacter);
  const transitionGoalPos = initCamPos.clone();
  const transitionGoalTarget = initTarget.clone();
  camera.position.copy(initCamPos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(initTarget);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.065;
  controls.screenSpacePanning = false;
  let currentNavMode: CameraNavMode = 'orbit';
  const applyControlsNavMode = (id: CharacterId) => {
    const isWide = id === 'jalan' || id === 'all';
    controls.enablePan = isWide || id === 'rumah';
    controls.minDistance = isWide ? 4.2 : 2.6;
    controls.maxDistance = isWide ? 380.0 : id === 'rumah' ? 90.0 : 80.0;
    if (isWide && currentNavMode === 'pan') {
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
      controls.touches.ONE = THREE.TOUCH.PAN;
      controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    } else {
      controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
      controls.touches.ONE = THREE.TOUCH.ROTATE;
      controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
    }
  };
  applyControlsNavMode(initialCharacter);
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.update();

  renderer.domElement.tabIndex = 0;
  renderer.domElement.classList.add('outline-none');
  const handleCanvasPointerDown = () => {
    if (document.activeElement !== renderer.domElement) {
      renderer.domElement.focus({ preventScroll: true });
    }
  };
  renderer.domElement.addEventListener('pointerdown', handleCanvasPointerDown);

  renderer.setSize(width, height);

  // --- Studio Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight(
    palette0.hemiSky,
    palette0.hemiGround,
    palette0.hemiIntensity,
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(palette0.keyColor, palette0.keyIntensity);
  keyLight.position.set(4.8, 7.8, 5.4);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 42;
  keyLight.shadow.camera.left = -12.5;
  keyLight.shadow.camera.right = 12.5;
  keyLight.shadow.camera.top = 10.5;
  keyLight.shadow.camera.bottom = -8.0;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 3;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(palette0.fillColor, palette0.fillIntensity);
  fillLight.position.set(-5.2, 3.6, 3.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(palette0.rimColor, palette0.rimIntensity);
  rimLight.position.set(-2.5, 5.2, -5.8);
  scene.add(rimLight);

  // --- Floor & Grid ---
  const floorGeo = new THREE.CircleGeometry(520, 72);
  const floorMat = new THREE.MeshStandardMaterial({
    color: palette0.floor,
    roughness: 0.94,
    metalness: 0.0,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  let gridHelper = new THREE.GridHelper(76, 76, palette0.gridMain, palette0.gridSub);
  gridHelper.position.y = 0.004;
  (gridHelper.material as THREE.Material).transparent = true;
  (gridHelper.material as THREE.Material).opacity = 0.72;
  scene.add(gridHelper);

  const ringGeo = new THREE.RingGeometry(1.18, 1.22, 56);
  const ringMat = new THREE.MeshBasicMaterial({
    color: palette0.gridMain,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const scaleRing = new THREE.Mesh(ringGeo, ringMat);
  scaleRing.rotation.x = -Math.PI / 2;
  scaleRing.position.y = 0.006;
  scaleRing.scale.setScalar(
    initialCharacter === 'all'
      ? 6.4
      : initialCharacter === 'mobil'
        ? 5.4
        : initialCharacter === 'scoopy'
          ? 2.15
          : initialCharacter === 'zezen'
            ? 0.8
            : 1.0,
  );
  scene.add(scaleRing);

  const contactTex = createContactShadowTexture();
  const contactGeo = new THREE.PlaneGeometry(2.05, 1.75);

  const geometries: THREE.BufferGeometry[] = [floorGeo, ringGeo, contactGeo];
  const materials: THREE.Material[] = [floorMat, ringMat];
  const textures: THREE.Texture[] = [envTex, contactTex];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // --- Dynamic Celestial System: Matahari (Sun), Bulan (Moon), and Bintang (Stars) ---
  const sunGroup = new THREE.Group();
  sunGroup.name = 'Sun';
  scene.add(sunGroup);

  const sunCoreGeo = trackGeo(new THREE.SphereGeometry(20, 20, 20));
  const sunCoreMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffe259, fog: false }),
  );
  const sunCore = new THREE.Mesh(sunCoreGeo, sunCoreMat);
  sunGroup.add(sunCore);

  const sunCoronaGeo = trackGeo(new THREE.SphereGeometry(32, 20, 20));
  const sunCoronaMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff9426,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      fog: false,
    }),
  );
  const sunCorona = new THREE.Mesh(sunCoronaGeo, sunCoronaMat);
  sunGroup.add(sunCorona);

  const moonGroup = new THREE.Group();
  moonGroup.name = 'Moon';
  scene.add(moonGroup);

  const moonCoreGeo = trackGeo(new THREE.SphereGeometry(15, 20, 20));
  const moonCoreMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe8f1fa, fog: false }),
  );
  const moonCore = new THREE.Mesh(moonCoreGeo, moonCoreMat);
  moonGroup.add(moonCore);

  const moonCoronaGeo = trackGeo(new THREE.SphereGeometry(24, 20, 20));
  const moonCoronaMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x82b9e6,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      fog: false,
    }),
  );
  const moonCorona = new THREE.Mesh(moonCoronaGeo, moonCoronaMat);
  moonGroup.add(moonCorona);

  const matCrater = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xb0c7db, fog: false }),
  );
  const crater1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.0, 3.0, 0.4, 10)), matCrater);
  crater1.position.set(3.5, 3.2, 14.5);
  crater1.rotation.x = Math.PI / 2;
  moonGroup.add(crater1);

  const crater2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 0.4, 10)), matCrater);
  crater2.position.set(-4.2, -2.1, 14.2);
  crater2.rotation.x = Math.PI / 2;
  moonGroup.add(crater2);

  const crater3 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 10)), matCrater);
  crater3.position.set(-1.2, 5.0, 14.0);
  crater3.rotation.x = Math.PI / 2;
  moonGroup.add(crater3);

  // 420 stars particle system across celestial sky dome
  const starCount = 420;
  const starPositions = new Float32Array(starCount * 3);
  let starSeed = 54321;
  const starRand = () => {
    starSeed = (starSeed * 16807) % 2147483647;
    return (starSeed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    const az = starRand() * Math.PI * 2;
    const el = 0.08 + starRand() * (Math.PI * 0.46);
    const sr = 370 + starRand() * 90;
    starPositions[i * 3] = Math.cos(az) * Math.cos(el) * sr;
    starPositions[i * 3 + 1] = Math.sin(el) * sr;
    starPositions[i * 3 + 2] = Math.sin(az) * Math.cos(el) * sr;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      size: 2.6,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      fog: false,
      depthWrite: false,
      sizeAttenuation: false,
    }),
  );
  const starsMesh = new THREE.Points(starGeo, starMat);
  starsMesh.visible = false;
  scene.add(starsMesh);


  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    radius = 0,
    castShadow = true,
  ): THREE.Mesh => {
    const geo =
      radius > 0
        ? trackGeo(new RoundedBoxGeometry(w, h, d, 3, radius))
        : trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const matEyeWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.22, metalness: 0.0 }));
  const matPupil = trackMat(new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.12, metalness: 0.12 }));
  const matCatchlight = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const matMouthDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b1d22, roughness: 0.9, metalness: 0.0 }));
  const matMouthLip = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2c2c, roughness: 0.78, metalness: 0.0 }));
  const matTeeth = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.32, metalness: 0.0 }));
  const matTongue = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9666b, roughness: 0.62, metalness: 0.0 }));
  const matBrass = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a85b, roughness: 0.24, metalness: 0.88 }));

  function buildFace(
    headGroup: THREE.Group,
    matSkin: THREE.Material,
    matSkinDark: THREE.Material,
    matIris: THREE.Material,
    matBrow: THREE.Material,
    matBlush: THREE.MeshBasicMaterial,
  ) {
    const faceGroup = new THREE.Group();
    faceGroup.name = 'Face';
    headGroup.add(faceGroup);

    const buildEye = (side: 1 | -1): EyeRig => {
      const eyeGroup = new THREE.Group();
      eyeGroup.name = side === 1 ? 'LeftEye' : 'RightEye';
      eyeGroup.position.set(side * 0.215, 0.475, 0.453);
      faceGroup.add(eyeGroup);

      addBox(eyeGroup, 0.215, 0.205, 0.02, matEyeWhite, 0, 0, 0, 0.008, false);

      const pupilGroup = new THREE.Group();
      pupilGroup.position.set(0, 0, 0.015);
      eyeGroup.add(pupilGroup);
      addBox(pupilGroup, 0.12, 0.135, 0.016, matIris, 0, 0, 0, 0.004, false);
      addBox(pupilGroup, 0.072, 0.088, 0.02, matPupil, 0, 0, 0.004, 0.003, false);
      addBox(pupilGroup, 0.036, 0.036, 0.022, matCatchlight, -0.026, 0.036, 0.008, 0.0, false);

      const upperLidPivot = new THREE.Group();
      upperLidPivot.position.set(0, 0.105, 0.029);
      eyeGroup.add(upperLidPivot);
      addBox(upperLidPivot, 0.23, 0.215, 0.024, matSkin, 0, -0.1075, 0, 0.006, false);
      upperLidPivot.scale.y = 0.05;

      const lowerLidPivot = new THREE.Group();
      lowerLidPivot.position.set(0, -0.105, 0.029);
      eyeGroup.add(lowerLidPivot);
      addBox(lowerLidPivot, 0.23, 0.19, 0.024, matSkin, 0, 0.095, 0, 0.006, false);
      lowerLidPivot.scale.y = 0.001;

      const browGroup = new THREE.Group();
      browGroup.name = side === 1 ? 'LeftBrow' : 'RightBrow';
      browGroup.position.set(side * 0.215, 0.64, 0.476);
      faceGroup.add(browGroup);
      addBox(browGroup, 0.245, 0.068, 0.05, matBrow, 0, 0, 0, 0.015, false);

      return { eyeGroup, pupilGroup, upperLidPivot, lowerLidPivot, browGroup };
    };

    const leftEye = buildEye(1);
    const rightEye = buildEye(-1);

    // Nose & blush
    addBox(faceGroup, 0.11, 0.085, 0.07, matSkinDark, 0, 0.365, 0.472, 0.02, false);
    addBox(faceGroup, 0.135, 0.068, 0.014, matBlush, 0.325, 0.325, 0.452, 0.005, false);
    addBox(faceGroup, 0.135, 0.068, 0.014, matBlush, -0.325, 0.325, 0.452, 0.005, false);

    // Articulated 3D mouth
    const mouthGroup = new THREE.Group();
    mouthGroup.name = 'Mouth';
    mouthGroup.position.set(0, 0.23, 0.457);
    faceGroup.add(mouthGroup);

    const mouthCavity = addBox(mouthGroup, 1, 1, 0.028, matMouthDark, 0, 0, 0, 0.0, false);
    mouthCavity.scale.set(0.21, 0.032, 1);

    const upperTeeth = addBox(mouthGroup, 1, 1, 0.024, matTeeth, 0, 0, 0.01, 0.0, false);
    const tongueMesh = addBox(mouthGroup, 1, 1, 0.024, matTongue, 0, 0, 0.009, 0.0, false);
    const lipTop = addBox(mouthGroup, 1, 0.026, 0.036, matMouthLip, 0, 0.02, 0.006, 0.0, false);
    const lipBottom = addBox(mouthGroup, 1, 0.026, 0.036, matMouthLip, 0, -0.02, 0.006, 0.0, false);

    const mouthCornerLeft = new THREE.Group();
    mouthGroup.add(mouthCornerLeft);
    addBox(mouthCornerLeft, 0.08, 0.034, 0.034, matMouthLip, 0.03, 0, 0.006, 0.008, false);

    const mouthCornerRight = new THREE.Group();
    mouthGroup.add(mouthCornerRight);
    addBox(mouthCornerRight, 0.08, 0.034, 0.034, matMouthLip, -0.03, 0, 0.006, 0.008, false);

    return {
      leftEye,
      rightEye,
      mouthGroup,
      mouthCavity,
      upperTeeth,
      tongueMesh,
      lipTop,
      lipBottom,
      mouthCornerLeft,
      mouthCornerRight,
    };
  }

  function makeContactShadow() {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: palette0.shadowOpacity,
        depthWrite: false,
      }),
    );
    const mesh = new THREE.Mesh(contactGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.008;
    scene.add(mesh);
    return mesh;
  }

  // =========================================================================
  // KARAKTER 1: BAYU (preserved structure, teal utility jacket & backpack)
  // =========================================================================
  function buildBayu(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Bayu';
    scene.add(root);

    const contactShadow = makeContactShadow();

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e8b896', 5, 64, maxAniso, 1337)), roughness: 0.72 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xd49a76, roughness: 0.76 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3c2920', 8, 64, maxAniso, 1771)), roughness: 0.86 }));
    const matHairHi = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3428, roughness: 0.82 }));
    const matJacket = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#2c6e7a', 8, 64, maxAniso, 2113)), roughness: 0.82 }));
    const matJacketDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x225660, roughness: 0.86 }));
    const matShirt = trackMat(new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.88 }));
    const matScarf = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#d96b43', 7, 64, maxAniso, 3119)), roughness: 0.78 }));
    const matScarfDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xb85230, roughness: 0.84 }));
    const matPants = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#343c47', 6, 64, maxAniso, 4127)), roughness: 0.86 }));
    const matPantsDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x272d36, roughness: 0.9 }));
    const matShoeSole = trackMat(new THREE.MeshStandardMaterial({ color: 0xebe8e1, roughness: 0.62 }));
    const matShoeUpper = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c6e7a, roughness: 0.72 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b5059, roughness: 0.16, metalness: 0.08 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c1d16, roughness: 0.85 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xe67e73, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity, depthWrite: false }));

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.12, 0);
    root.add(hipsGroup);
    addBox(hipsGroup, 0.88, 0.24, 0.50, matPants, 0, 0.04, 0, 0.03);
    addBox(hipsGroup, 0.91, 0.085, 0.53, matPantsDark, 0, 0.11, 0, 0.015);
    addBox(hipsGroup, 0.16, 0.11, 0.04, matBrass, 0, 0.11, 0.275, 0.012);
    addBox(hipsGroup, 0.08, 0.055, 0.05, matPantsDark, 0, 0.11, 0.278);

    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.16, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);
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

    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.45, -0.39);
    torsoGroup.add(packGroup);
    addBox(packGroup, 0.68, 0.60, 0.26, matScarfDark, 0, 0, 0, 0.045);
    addBox(packGroup, 0.70, 0.19, 0.28, matScarf, 0, 0.22, -0.01, 0.035);
    addBox(packGroup, 0.52, 0.24, 0.08, matScarf, 0, -0.12, -0.145, 0.025);
    addBox(packGroup, 0.075, 0.10, 0.04, matBrass, -0.18, 0.11, -0.145, 0.01);
    addBox(packGroup, 0.075, 0.10, 0.04, matBrass, 0.18, 0.11, -0.145, 0.01);
    addBox(torsoGroup, 0.10, 0.05, 0.60, matScarfDark, -0.31, 0.895, -0.02, 0.012);
    addBox(torsoGroup, 0.10, 0.05, 0.60, matScarfDark, 0.31, 0.895, -0.02, 0.012);
    addBox(torsoGroup, 0.10, 0.62, 0.04, matScarfDark, -0.31, 0.58, 0.275, 0.01);
    addBox(torsoGroup, 0.10, 0.62, 0.04, matScarfDark, 0.31, 0.58, 0.275, 0.01);

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.89, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.34, 0.20, 0.34, matSkinDark, 0, 0.08, 0, 0.03);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.15, 0);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.08);
    addBox(headGroup, 0.11, 0.22, 0.14, matSkin, 0.50, 0.43, -0.02, 0.025);
    addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, 0.535, 0.43, -0.01, 0.01);
    addBox(headGroup, 0.11, 0.22, 0.14, matSkin, -0.50, 0.43, -0.02, 0.025);
    addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, -0.535, 0.43, -0.01, 0.01);

    // Bayu's layered short hair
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

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.655, 0.77, 0);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.34, 0.44, 0.36, matJacket, 0, -0.17, 0, 0.045);
      addBox(shoulderGroup, 0.355, 0.06, 0.375, matJacketDark, 0, -0.32, 0, 0.01);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.38, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.305, 0.33, 0.325, matJacket, 0, -0.155, 0, 0.038);
      addBox(elbowGroup, 0.325, 0.075, 0.345, matShirt, 0, -0.31, 0, 0.015);
      addBox(elbowGroup, 0.255, 0.23, 0.255, matSkin, 0, -0.44, 0, 0.038);
      addBox(elbowGroup, 0.09, 0.13, 0.095, matSkinDark, -side * 0.13, -0.41, 0.085, 0.02);
      return { shoulderGroup, elbowGroup, shoulderY: 0.77 };
    };

    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.22, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.36, 0.50, 0.38, matPants, 0, -0.25, 0, 0.038);
      addBox(hipJoint, 0.055, 0.20, 0.24, matPantsDark, side * 0.185, -0.26, 0, 0.015);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.50, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.335, 0.42, 0.355, matPants, 0, -0.21, 0, 0.035);
      addBox(kneeJoint, 0.36, 0.08, 0.38, matPantsDark, 0, -0.38, 0, 0.018);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.42, 0);
      kneeJoint.add(ankleJoint);
      addBox(ankleJoint, 0.34, 0.125, 0.47, matShoeUpper, 0, -0.055, 0.045, 0.028);
      addBox(ankleJoint, 0.35, 0.075, 0.12, matScarf, 0, -0.045, -0.14, 0.015);
      addBox(ankleJoint, 0.345, 0.08, 0.16, matShoeSole, 0, -0.078, 0.24, 0.02);
      addBox(ankleJoint, 0.18, 0.028, 0.18, matShoeSole, 0, 0.012, 0.11, 0.008);
      addBox(ankleJoint, 0.375, 0.07, 0.54, matShoeSole, 0, -0.145, 0.065, 0.018);
      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'bayu',
      root,
      contactShadow,
      hipsGroup,
      spineGroup,
      torsoGroup,
      neckGroup,
      headGroup,
      ...face,
      matBlush,
      leftArm: buildArm(1),
      rightArm: buildArm(-1),
      leftLeg: buildLeg(1),
      rightLeg: buildLeg(-1),
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(2.4, 4.0),
      blinkElapsed: -1,
      blinkDoublePending: false,
      blinkAmount: 0,
      lookTimer: THREE.MathUtils.randFloat(1.6, 3.2),
      targetHeadYaw: 0,
      targetHeadPitch: 0,
      targetGazeX: 0,
      targetGazeY: 0,
      headYaw: 0,
      headPitch: 0,
      gazeX: 0,
      gazeY: 0,
      talkBurstTimer: 0,
      talkPause: false,
      talkOpen: 0,
      talkWidthScale: 1,
      wWalk: 0,
      wWave: 0,
      walkPhase: 0,
      wavePhase: 0,
      phaseOffset: 0,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: -1.18,
      targetZ: 0,
      targetRotY: 0.14,
    };
  }

  // =========================================================================
  // KARAKTER 2: RISMA (hijab sandstone, tunik sage panjang, rok/kulot sopan)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildRisma(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Risma';
    scene.add(root);

    const contactShadow = makeContactShadow();

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#edc3a5', 5, 64, maxAniso, 5113)), roughness: 0.72 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a785, roughness: 0.76 }));
    const matHijab = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#d8cab8', 6, 64, maxAniso, 5779)), roughness: 0.9 }));
    const matHijabInner = trackMat(new THREE.MeshStandardMaterial({ color: 0xbda994, roughness: 0.92 }));
    const matHijabFold = trackMat(new THREE.MeshStandardMaterial({ color: 0xcab9a4, roughness: 0.91 }));
    const matCardigan = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#4e705c', 8, 64, maxAniso, 6199)), roughness: 0.84 }));
    const matCardiganDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b5646, roughness: 0.88 }));
    const matKnit = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f0e6, roughness: 0.9 }));
    const matOchre = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#d69a3a', 7, 64, maxAniso, 7127)), roughness: 0.76 }));
    const matOchreDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xb17b24, roughness: 0.82 }));
    const matSkirt = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#5a4e47', 6, 64, maxAniso, 8231)), roughness: 0.88 }));
    const matSkirtDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x453b35, roughness: 0.92 }));
    const matShoeSole = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.6 }));
    const matShoeUpper = trackMat(new THREE.MeshStandardMaterial({ color: 0x4e705c, roughness: 0.74 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3c2e, roughness: 0.16, metalness: 0.08 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a1c17, roughness: 0.85 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xeb847e, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity, depthWrite: false }));

    // Hips (world y = 1.06)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.06, 0);
    root.add(hipsGroup);

    // Modest A-line waist & hip skirt flare
    addBox(hipsGroup, 0.90, 0.28, 0.52, matSkirt, 0, 0.02, 0, 0.032);
    addBox(hipsGroup, 1.00, 0.42, 0.62, matSkirt, 0, -0.06, 0, 0.04);
    addBox(hipsGroup, 1.02, 0.06, 0.64, matSkirtDark, 0, -0.25, 0, 0.015);
    // Waist belt + brass clasp
    addBox(hipsGroup, 0.92, 0.075, 0.54, matOchreDark, 0, 0.125, 0, 0.015);
    addBox(hipsGroup, 0.13, 0.09, 0.04, matBrass, 0, 0.125, 0.278, 0.01);

    // --- Spine & Torso ---
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.16, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);

    // Modest long sage tunic (covers torso and extends gently past waist)
    addBox(torsoGroup, 0.90, 0.88, 0.52, matCardigan, 0, 0.40, 0, 0.055);
    addBox(torsoGroup, 0.94, 0.14, 0.56, matCardiganDark, 0, -0.04, 0, 0.03);
    // Subtle cream inner placket + brass buttons
    addBox(torsoGroup, 0.26, 0.78, 0.048, matKnit, 0, 0.40, 0.246, 0.012);
    addBox(torsoGroup, 0.065, 0.76, 0.052, matCardiganDark, 0.155, 0.39, 0.248, 0.01);
    addBox(torsoGroup, 0.065, 0.76, 0.052, matCardiganDark, -0.155, 0.39, 0.248, 0.01);
    for (let i = 0; i < 3; i++) {
      addBox(torsoGroup, 0.046, 0.046, 0.03, matBrass, -0.155, 0.12 + i * 0.18, 0.278, 0.008);
    }
    // Modest tunic front pockets
    addBox(torsoGroup, 0.17, 0.14, 0.035, matCardiganDark, -0.29, 0.20, 0.26, 0.008);
    addBox(torsoGroup, 0.17, 0.14, 0.035, matCardiganDark, 0.29, 0.20, 0.26, 0.008);
    // Back neat pleat detail
    addBox(torsoGroup, 0.30, 0.06, 0.04, matCardiganDark, 0, 0.10, -0.26, 0.01);

    // Hijab shoulder & chest drape (sits smoothly on torso so it stays put when head turns!)
    addBox(torsoGroup, 0.98, 0.22, 0.62, matHijab, 0, 0.80, 0.02, 0.06);
    addBox(torsoGroup, 0.80, 0.34, 0.13, matHijab, 0, 0.64, 0.27, 0.05);
    addBox(torsoGroup, 0.64, 0.28, 0.11, matHijabFold, 0, 0.46, 0.275, 0.045);
    // Subtle brass hijab brooch pin
    addBox(torsoGroup, 0.08, 0.08, 0.04, matBrass, -0.20, 0.65, 0.342, 0.018);
    // Back flowing hijab shawl drape
    addBox(torsoGroup, 0.92, 0.48, 0.18, matHijab, 0, 0.58, -0.27, 0.055);
    addBox(torsoGroup, 0.74, 0.24, 0.14, matHijabFold, 0, 0.32, -0.265, 0.04);

    // Crossbody ochre satchel strap (under drape on tunic) + mini side bag at hip (+X)
    const strap = addBox(torsoGroup, 0.07, 0.90, 0.54, matOchreDark, 0.05, 0.36, 0, 0.012);
    strap.rotation.z = -0.58;
    const bagGroup = new THREE.Group();
    bagGroup.name = 'Satchel';
    bagGroup.position.set(0.51, -0.02, 0.04);
    torsoGroup.add(bagGroup);
    addBox(bagGroup, 0.18, 0.28, 0.34, matOchre, 0, 0, 0, 0.032);
    addBox(bagGroup, 0.20, 0.11, 0.36, matOchreDark, 0, 0.09, 0, 0.024);
    addBox(bagGroup, 0.04, 0.07, 0.08, matBrass, 0.098, 0.04, 0, 0.008);

    // --- Neck (fully covered inside hijab fabric) & Head ---
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.85, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.38, 0.21, 0.38, matHijabInner, 0, 0.08, 0, 0.04);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.14, 0);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.085);

    // Layered neat voxel hijab wrapping head cleanly around face opening
    // Top crown hood
    addBox(headGroup, 1.06, 0.22, 1.00, matHijab, 0, 0.92, -0.02, 0.055);
    // Soft underscarf / ciput band (bottom y=0.778, cleanly above surprised brows at 0.74!)
    addBox(headGroup, 0.94, 0.075, 0.14, matHijabInner, 0, 0.815, 0.415, 0.02);
    // Front layered hijab arch fold framing forehead
    addBox(headGroup, 1.04, 0.11, 0.18, matHijab, 0, 0.875, 0.435, 0.032);
    // Side panels completely covering ears & temples
    addBox(headGroup, 0.145, 0.96, 0.96, matHijab, 0.495, 0.46, -0.02, 0.045);
    addBox(headGroup, 0.145, 0.96, 0.96, matHijab, -0.495, 0.46, -0.02, 0.045);
    // Delicate face-framing inner folds along cheeks (leaving x = -0.40..0.40 fully open)
    addBox(headGroup, 0.095, 0.82, 0.14, matHijabFold, 0.448, 0.42, 0.418, 0.025);
    addBox(headGroup, 0.095, 0.82, 0.14, matHijabFold, -0.448, 0.42, 0.418, 0.025);
    // Chin / under-jaw wrap neatly covering neck from front
    addBox(headGroup, 0.94, 0.16, 0.46, matHijab, 0, -0.02, 0.24, 0.04);
    // Back hijab dome + subtle soft inner bun volume
    addBox(headGroup, 1.08, 1.00, 0.26, matHijab, 0, 0.48, -0.44, 0.055);
    addBox(headGroup, 0.58, 0.40, 0.18, matHijabFold, 0, 0.56, -0.56, 0.06);

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    // Long modest sleeves right down to the wrists
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.61, 0.74, 0);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.30, 0.42, 0.32, matCardigan, 0, -0.16, 0, 0.042);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.36, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.28, 0.33, 0.30, matCardigan, 0, -0.155, 0, 0.036);
      addBox(elbowGroup, 0.295, 0.075, 0.315, matCardiganDark, 0, -0.30, 0, 0.015);
      addBox(elbowGroup, 0.23, 0.22, 0.23, matSkin, 0, -0.425, 0, 0.036);
      addBox(elbowGroup, 0.082, 0.12, 0.085, matSkinDark, -side * 0.118, -0.395, 0.078, 0.018);
      return { shoulderGroup, elbowGroup, shoulderY: 0.74 };
    };

    // Full ankle-length modest culottes/trousers matched to skirt (zero bare leg skin!)
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.21, -0.02, 0);
      hipsGroup.add(hipJoint);
      // Wide upper culotte (local y = 0 .. -0.46 -> world 1.04 .. 0.58)
      addBox(hipJoint, 0.38, 0.48, 0.40, matSkirt, 0, -0.24, 0, 0.038);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.46, 0);
      hipJoint.add(kneeJoint);
      // Full-length modest lower culotte covering down to ankle (local y = 0 .. -0.40 -> world 0.58 .. 0.18)
      addBox(kneeJoint, 0.37, 0.40, 0.39, matSkirt, 0, -0.20, 0, 0.035);
      addBox(kneeJoint, 0.39, 0.07, 0.41, matSkirtDark, 0, -0.37, 0, 0.016);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.40, 0);
      kneeJoint.add(ankleJoint);
      // Covered canvas sneaker upper + ochre accent
      addBox(ankleJoint, 0.32, 0.12, 0.44, matShoeUpper, 0, -0.055, 0.04, 0.026);
      addBox(ankleJoint, 0.33, 0.065, 0.11, matOchre, 0, -0.045, -0.13, 0.014);
      addBox(ankleJoint, 0.325, 0.075, 0.15, matShoeSole, 0, -0.078, 0.225, 0.02);
      addBox(ankleJoint, 0.17, 0.025, 0.17, matShoeSole, 0, 0.012, 0.10, 0.008);
      // Sole bottom EXACTLY at y = -0.180 -> world y = 0.000
      addBox(ankleJoint, 0.355, 0.07, 0.51, matShoeSole, 0, -0.145, 0.06, 0.018);
      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'risma',
      root,
      contactShadow,
      hipsGroup,
      spineGroup,
      torsoGroup,
      neckGroup,
      headGroup,
      ...face,
      matBlush,
      leftArm: buildArm(1),
      rightArm: buildArm(-1),
      leftLeg: buildLeg(1),
      rightLeg: buildLeg(-1),
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(3.0, 4.8),
      blinkElapsed: -1,
      blinkDoublePending: false,
      blinkAmount: 0,
      lookTimer: THREE.MathUtils.randFloat(2.0, 3.8),
      targetHeadYaw: 0,
      targetHeadPitch: 0,
      targetGazeX: 0,
      targetGazeY: 0,
      headYaw: 0,
      headPitch: 0,
      gazeX: 0,
      gazeY: 0,
      talkBurstTimer: 0,
      talkPause: false,
      talkOpen: 0,
      talkWidthScale: 1,
      wWalk: 0,
      wWave: 0,
      walkPhase: Math.PI * 0.35,
      wavePhase: Math.PI * 0.6,
      phaseOffset: 1.8,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: 1.18,
      targetZ: 0,
      targetRotY: -0.14,
    };
  }

  // =========================================================================
  // KARAKTER 3: ZEZEN (anak kecil 5 tahun — topi terbalik, overall denim,
  // kaos mustard garis, tas TK mungil, sepatu velcro)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildZezen(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Zezen';
    scene.add(root);

    const contactShadow = makeContactShadow();

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f0c2a0', 5, 64, maxAniso, 9103)), roughness: 0.7 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xdba37e, roughness: 0.75 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3b261c', 8, 64, maxAniso, 9311)), roughness: 0.86 }));
    const matHairHi = trackMat(new THREE.MeshStandardMaterial({ color: 0x523627, roughness: 0.82 }));
    const matCap = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#28405c', 7, 64, maxAniso, 9521)), roughness: 0.8 }));
    const matCoral = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#de5e47', 6, 64, maxAniso, 9719)), roughness: 0.76 }));
    const matTee = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e3a93d', 7, 64, maxAniso, 9901)), roughness: 0.86 }));
    const matCream = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.9 }));
    const matDenim = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3b6290', 8, 64, maxAniso, 10111)), roughness: 0.84 }));
    const matDenimDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c4b70, roughness: 0.88 }));
    const matBag = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#7db3c4', 7, 64, maxAniso, 10303)), roughness: 0.8 }));
    const matSock = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f3ef, roughness: 0.88 }));
    const matShoeSole = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.6 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.14, metalness: 0.08 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c1b13, roughness: 0.85 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xef857a, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity + 0.08, depthWrite: false }));

    // Hips (world y = 0.72)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 0.72, 0);
    root.add(hipsGroup);

    // Denim overall shorts waist & hip block
    addBox(hipsGroup, 0.74, 0.22, 0.44, matDenim, 0, 0.04, 0, 0.032);
    addBox(hipsGroup, 0.76, 0.055, 0.46, matDenimDark, 0, 0.125, 0, 0.015);
    // Cute tiny back pocket on shorts
    addBox(hipsGroup, 0.20, 0.14, 0.03, matDenimDark, 0.16, 0.03, -0.225, 0.008);

    // --- Spine & Torso (world y = 0.84) ---
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.12, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);

    // Warm mustard striped kid t-shirt (local y = 0..0.60 -> world 0.84..1.44)
    addBox(torsoGroup, 0.78, 0.60, 0.44, matTee, 0, 0.30, 0, 0.05);
    addBox(torsoGroup, 0.80, 0.095, 0.455, matCream, 0, 0.36, 0, 0.018);
    addBox(torsoGroup, 0.80, 0.065, 0.455, matCoral, 0, 0.48, 0, 0.014);
    // Denim overall front bib + pocket + brass buttons
    addBox(torsoGroup, 0.50, 0.40, 0.055, matDenim, 0, 0.21, 0.215, 0.018);
    addBox(torsoGroup, 0.26, 0.17, 0.035, matDenimDark, 0, 0.19, 0.242, 0.01);
    addBox(torsoGroup, 0.06, 0.06, 0.03, matCoral, 0, 0.27, 0.246, 0.012);
    // Shoulder straps (front, top, back)
    addBox(torsoGroup, 0.10, 0.24, 0.05, matDenim, -0.20, 0.49, 0.212, 0.01);
    addBox(torsoGroup, 0.10, 0.24, 0.05, matDenim, 0.20, 0.49, 0.212, 0.01);
    addBox(torsoGroup, 0.10, 0.048, 0.49, matDenimDark, -0.20, 0.602, 0, 0.01);
    addBox(torsoGroup, 0.10, 0.048, 0.49, matDenimDark, 0.20, 0.602, 0, 0.01);
    addBox(torsoGroup, 0.10, 0.54, 0.045, matDenim, -0.18, 0.31, -0.218, 0.01);
    addBox(torsoGroup, 0.10, 0.54, 0.045, matDenim, 0.18, 0.31, -0.218, 0.01);
    // Brass dungaree buttons
    addBox(torsoGroup, 0.065, 0.065, 0.032, matBrass, -0.20, 0.375, 0.244, 0.012);
    addBox(torsoGroup, 0.065, 0.065, 0.032, matBrass, 0.20, 0.375, 0.244, 0.012);

    // Mini preschool backpack (sky blue + mustard flap + coral zipper tab)
    const bag = new THREE.Group();
    bag.name = 'MiniBackpack';
    bag.position.set(0, 0.29, -0.32);
    torsoGroup.add(bag);
    addBox(bag, 0.50, 0.44, 0.20, matBag, 0, 0, 0, 0.04);
    addBox(bag, 0.52, 0.14, 0.22, matTee, 0, 0.15, -0.008, 0.032);
    addBox(bag, 0.36, 0.16, 0.06, matCream, 0, -0.08, -0.115, 0.02);
    addBox(bag, 0.08, 0.06, 0.035, matCoral, 0, 0.075, -0.12, 0.01);
    // Tiny side water bottle pocket
    addBox(bag, 0.08, 0.20, 0.13, matDenimDark, 0.265, -0.06, 0, 0.02);
    addBox(bag, 0.065, 0.08, 0.065, matCoral, 0.265, 0.06, 0, 0.015);

    // --- Neck & Scaled Child Head (proportionally bigger head = classic 5-year-old!) ---
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.60, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.26, 0.16, 0.26, matSkinDark, 0, 0.06, 0, 0.025);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.08, 0);
    headGroup.scale.setScalar(0.88);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.09);
    // Cute round ears
    addBox(headGroup, 0.12, 0.22, 0.14, matSkin, 0.50, 0.43, -0.02, 0.03);
    addBox(headGroup, 0.045, 0.11, 0.065, matSkinDark, 0.535, 0.43, -0.01, 0.01);
    addBox(headGroup, 0.12, 0.22, 0.14, matSkin, -0.50, 0.43, -0.02, 0.03);
    addBox(headGroup, 0.045, 0.11, 0.065, matSkinDark, -0.535, 0.43, -0.01, 0.01);

    // Hair peeking cleanly beneath backwards cap (front tufts stay >= 0.785, well above surprised brows 0.705)
    addBox(headGroup, 1.03, 0.20, 0.96, matHair, 0, 0.89, -0.02, 0.04);
    addBox(headGroup, 0.40, 0.11, 0.15, matHair, -0.18, 0.83, 0.425, 0.024);
    addBox(headGroup, 0.30, 0.10, 0.15, matHairHi, 0.20, 0.845, 0.425, 0.022);
    addBox(headGroup, 0.14, 0.10, 0.13, matHairHi, -0.43, 0.77, 0.40, 0.02);
    addBox(headGroup, 0.98, 0.50, 0.18, matHair, 0, 0.56, -0.42, 0.03);
    addBox(headGroup, 0.11, 0.34, 0.50, matHair, 0.47, 0.62, -0.16, 0.02);
    addBox(headGroup, 0.11, 0.34, 0.50, matHair, -0.47, 0.62, -0.16, 0.02);

    // Playful backwards navy & coral baseball cap
    addBox(headGroup, 1.06, 0.24, 1.00, matCap, 0, 0.98, -0.02, 0.065);
    // Coral top crown button
    addBox(headGroup, 0.16, 0.075, 0.16, matCoral, 0, 1.11, -0.02, 0.022);
    // Contrast front band + white strap tab (signature backwards cap look!)
    addBox(headGroup, 0.98, 0.07, 0.12, matCoral, 0, 0.895, 0.455, 0.018);
    addBox(headGroup, 0.32, 0.05, 0.04, matCream, 0, 0.895, 0.515, 0.01);
    // Backwards visor/brim pointing behind (-Z)
    const brim = addBox(headGroup, 0.78, 0.06, 0.42, matCoral, 0, 0.86, -0.62, 0.02);
    brim.rotation.x = 0.09;

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    // Short energetic kid arms (short sleeves + forearms + small hands)
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.52, 0.50, 0);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.26, 0.22, 0.28, matTee, 0, -0.09, 0, 0.038);
      addBox(shoulderGroup, 0.275, 0.05, 0.295, matCoral, 0, -0.18, 0, 0.01);
      addBox(shoulderGroup, 0.21, 0.10, 0.21, matSkin, 0, -0.22, 0, 0.025);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.24, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.20, 0.22, 0.20, matSkin, 0, -0.11, 0, 0.028);
      addBox(elbowGroup, 0.22, 0.18, 0.22, matSkin, 0, -0.27, 0, 0.034);
      addBox(elbowGroup, 0.075, 0.10, 0.08, matSkinDark, -side * 0.112, -0.245, 0.07, 0.016);
      return { shoulderGroup, elbowGroup, shoulderY: 0.50 };
    };

    // Short legs: denim shorts + bare knees + white socks w/ coral stripe + velcro sneakers
    // Exact grounding: 0.72 - 0.02 - 0.30 - 0.26 - 0.112 - 0.028 = 0.000
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.19, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.30, 0.24, 0.32, matDenim, 0, -0.12, 0, 0.034);
      addBox(hipJoint, 0.315, 0.05, 0.335, matDenimDark, 0, -0.22, 0, 0.012);
      addBox(hipJoint, 0.245, 0.11, 0.255, matSkin, 0, -0.275, 0, 0.026);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.30, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.235, 0.14, 0.245, matSkin, 0, -0.07, 0, 0.026);
      addBox(kneeJoint, 0.255, 0.14, 0.265, matSock, 0, -0.19, 0, 0.022);
      addBox(kneeJoint, 0.265, 0.032, 0.275, matCoral, 0, -0.145, 0, 0.008);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.26, 0);
      kneeJoint.add(ankleJoint);
      addBox(ankleJoint, 0.28, 0.105, 0.39, matCap, 0, -0.042, 0.04, 0.024);
      addBox(ankleJoint, 0.295, 0.036, 0.12, matCoral, 0, -0.015, 0.06, 0.01);
      addBox(ankleJoint, 0.285, 0.065, 0.13, matShoeSole, 0, -0.06, 0.205, 0.018);
      // Sole bottom EXACTLY at y = -0.140 -> world y = 0.000
      addBox(ankleJoint, 0.31, 0.056, 0.44, matShoeSole, 0, -0.112, 0.055, 0.016);
      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'zezen',
      root,
      contactShadow,
      hipsGroup,
      spineGroup,
      torsoGroup,
      neckGroup,
      headGroup,
      ...face,
      matBlush,
      leftArm: buildArm(1),
      rightArm: buildArm(-1),
      leftLeg: buildLeg(1),
      rightLeg: buildLeg(-1),
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(2.4, 4.2),
      blinkElapsed: -1,
      blinkDoublePending: false,
      blinkAmount: 0,
      lookTimer: THREE.MathUtils.randFloat(1.6, 3.2),
      targetHeadYaw: 0,
      targetHeadPitch: 0,
      targetGazeX: 0,
      targetGazeY: 0,
      headYaw: 0,
      headPitch: 0,
      gazeX: 0,
      gazeY: 0,
      talkBurstTimer: 0,
      talkPause: false,
      talkOpen: 0,
      talkWidthScale: 1,
      wWalk: 0,
      wWave: 0,
      walkPhase: Math.PI * 0.7,
      wavePhase: Math.PI * 0.25,
      phaseOffset: 3.1,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: 0,
      targetZ: 0.22,
      targetRotY: 0,
    };
  }

  const bayu = buildBayu();
  const risma = buildRisma();
  const zezen = buildZezen();
  const scoopy = buildScoopyProp(scene, contactTex, maxAniso, palette0.shadowOpacity);
  const car = buildCarProp(scene, contactTex, maxAniso, palette0.shadowOpacity, '#b93a32');
  const road = buildRoadProp(scene, maxAniso, palette0.shadowOpacity);
  const luxuryHouse = buildLuxuryHouseProp(scene, maxAniso, 0);
  const rigs: CharacterRig[] = [bayu, risma, zezen];

  let currentShadowMode: 'small' | 'medium' | 'wide' = 'small';
  const updateShadowBounds = (mode: 'small' | 'medium' | 'wide') => {
    currentShadowMode = mode;
    if (mode === 'wide') {
      keyLight.target.position.set(28, 0, -15);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 360;
      keyLight.shadow.camera.left = -135;
      keyLight.shadow.camera.right = 175;
      keyLight.shadow.camera.top = 120;
      keyLight.shadow.camera.bottom = -125;
    } else if (mode === 'medium') {
      keyLight.target.position.set(0, 3, 0);
      keyLight.shadow.camera.near = 5;
      keyLight.shadow.camera.far = 110;
      keyLight.shadow.camera.left = -24;
      keyLight.shadow.camera.right = 24;
      keyLight.shadow.camera.top = 24;
      keyLight.shadow.camera.bottom = -24;
    } else {
      keyLight.target.position.set(0, 0, 0);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 42;
      keyLight.shadow.camera.left = -12.5;
      keyLight.shadow.camera.right = 12.5;
      keyLight.shadow.camera.top = 10.5;
      keyLight.shadow.camera.bottom = -8.0;
    }
    keyLight.target.updateMatrixWorld();
    keyLight.shadow.camera.updateProjectionMatrix();
  };

  // Set initial positions cleanly
  const setRigVisible = (rig: CharacterRig, visible: boolean) => {
    rig.root.visible = visible;
    rig.contactShadow.visible = visible;
  };
  if (initialCharacter === 'bayu') {
    bayu.root.position.set(0, 0, 0); bayu.root.rotation.y = 0; bayu.targetX = 0; bayu.targetZ = 0; bayu.targetRotY = 0;
    setRigVisible(risma, false); setRigVisible(zezen, false);
    scoopy.root.visible = false;
    car.root.visible = false;
    road.root.visible = false;
    luxuryHouse.root.visible = false;
  } else if (initialCharacter === 'risma') {
    risma.root.position.set(0, 0, 0); risma.root.rotation.y = 0; risma.targetX = 0; risma.targetZ = 0; risma.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(zezen, false);
    scoopy.root.visible = false;
    car.root.visible = false;
    road.root.visible = false;
    luxuryHouse.root.visible = false;
  } else if (initialCharacter === 'zezen') {
    zezen.root.position.set(0, 0, 0); zezen.root.rotation.y = 0; zezen.targetX = 0; zezen.targetZ = 0; zezen.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(risma, false);
    scoopy.root.visible = false;
    car.root.visible = false;
    road.root.visible = false;
    luxuryHouse.root.visible = false;
  } else if (initialCharacter === 'scoopy') {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false);
    scoopy.root.visible = true;
    scoopy.root.position.set(0, 0, 0); scoopy.root.rotation.y = 0.56;
    scoopy.targetX = 0; scoopy.targetZ = 0; scoopy.targetRotY = 0.56;
    car.root.visible = false;
    road.root.visible = false;
    luxuryHouse.root.visible = false;
  } else if (initialCharacter === 'mobil') {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false);
    scoopy.root.visible = false;
    car.root.visible = true;
    car.root.position.set(0, 0, 0); car.root.rotation.y = 0.52;
    car.targetX = 0; car.targetZ = 0; car.targetRotY = 0.52;
    road.root.visible = false;
    luxuryHouse.root.visible = false;
  } else if (initialCharacter === 'jalan') {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false);
    scoopy.root.visible = false;
    car.root.visible = false;
    road.root.visible = true;
    luxuryHouse.root.visible = false;
    updateShadowBounds('wide');
  } else if (initialCharacter === 'rumah') {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false);
    scoopy.root.visible = false;
    car.root.visible = false;
    road.root.visible = false;
    luxuryHouse.root.visible = true;
    updateShadowBounds('medium');
  } else {
    const gy = road.roadTopY;
    bayu.root.position.set(-5.4, gy, 1.5); bayu.root.rotation.y = 0.14; bayu.targetX = -5.4; bayu.targetZ = 1.5; bayu.targetRotY = 0.14;
    zezen.root.position.set(-4.0, gy, 1.85); zezen.root.rotation.y = 0; zezen.targetX = -4.0; zezen.targetZ = 1.85; zezen.targetRotY = 0;
    risma.root.position.set(-2.6, gy, 1.5); risma.root.rotation.y = -0.14; risma.targetX = -2.6; risma.targetZ = 1.5; risma.targetRotY = -0.14;
    scoopy.root.visible = true;
    scoopy.root.position.set(-7.9, gy, 1.2); scoopy.root.rotation.y = 0.72;
    scoopy.targetX = -7.9; scoopy.targetZ = 1.2; scoopy.targetRotY = 0.72;
    car.root.visible = true;
    car.root.position.set(4.6, gy, -1.25); car.root.rotation.y = 1.54;
    car.targetX = 4.6; car.targetZ = -1.25; car.targetRotY = 1.54;
    road.root.visible = true;
    luxuryHouse.root.visible = false;
    updateShadowBounds('wide');
  }

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // =========================================================================
  // STATE & PROCEDURAL ANIMATION LOOP
  // =========================================================================
  let activeCharacter: CharacterId = initialCharacter;
  let currentExpression: Expression = 'normal';
  let currentPose: Pose = 'idle';
  let isTalking = false;
  let currentTheme: ThemeMode = initialTheme;
  let elapsedTime = 0;
  let camTransitioning = false;
  const speakerOrder: ('bayu' | 'zezen' | 'risma')[] = ['bayu', 'zezen', 'risma'];
  let activeSpeaker: 'bayu' | 'risma' | 'zezen' = 'bayu';
  let speakerSwitchTimer = 2.6;

  const damp = THREE.MathUtils.damp;

  const onControlsStart = () => {
    camTransitioning = false;
  };
  controls.addEventListener('start', onControlsStart);

  let currentTimeOfDay: TimeOfDay = initialTimeOfDay || 'siang';
  let autoCycle = false;
  let currentCycleAngle =
    currentTimeOfDay === 'malam'
      ? Math.PI * 1.5
      : currentTimeOfDay === 'sore'
        ? Math.PI * 0.92
        : Math.PI * 0.5;
  let targetCycleAngle = currentCycleAngle;

  const _c1 = new THREE.Color();
  const _c2 = new THREE.Color();
  const _c3 = new THREE.Color();
  const _targetBg = new THREE.Color();
  const _targetFog = new THREE.Color();
  const _targetFloor = new THREE.Color();
  const _targetHemiSky = new THREE.Color();
  const _targetHemiGround = new THREE.Color();
  const _targetKeyColor = new THREE.Color();
  const _targetFillColor = new THREE.Color();
  const _targetRimColor = new THREE.Color();
  const _celDir = new THREE.Vector3();

  const updateThemeColors = (dt: number) => {
    // Dynamic Orbit Arc calculation
    if (autoCycle) {
      currentCycleAngle = (currentCycleAngle + dt * ((Math.PI * 2) / 80.0)) % (Math.PI * 2);
    } else {
      let diff = targetCycleAngle - currentCycleAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      currentCycleAngle += diff * (1 - Math.exp(-4.5 * dt));
    }

    const orbitR = 380.0;
    const sx = Math.cos(currentCycleAngle) * orbitR;
    const sy = Math.sin(currentCycleAngle) * orbitR;
    const sz =
      Math.sin(currentCycleAngle) * (orbitR * 0.28) +
      Math.cos(currentCycleAngle) * (orbitR * 0.15);

    sunGroup.position.set(sx, sy, sz);
    moonGroup.position.set(-sx, -sy, -sz);

    sunGroup.visible = sy > -35.0;
    moonGroup.visible = -sy > -35.0;
    moonGroup.lookAt(0, 0, 0);

    // DirectionalLight follows Sun during day/sunset and Moon during night
    const sunDominant = sy >= -12.0;
    const celX = sunDominant ? sx : -sx;
    const celY = Math.max(sunDominant ? sy : -sy, 14.0);
    const celZ = sunDominant ? sz : -sz;
    _celDir.set(celX, celY, celZ).normalize();

    const shadowDist =
      currentShadowMode === 'wide'
        ? 155.0
        : currentShadowMode === 'medium'
          ? 52.0
          : 11.5;
    keyLight.position.copy(keyLight.target.position).addScaledVector(_celDir, shadowDist);
    keyLight.target.updateMatrixWorld();

    // Weights interpolation based on sun elevation
    const syNorm = sy / orbitR;
    let wSiang = 0;
    let wSore = 0;
    let wMalam = 0;

    if (syNorm > 0.22) {
      wSore = THREE.MathUtils.clamp((0.68 - syNorm) / 0.46, 0, 1);
      wSiang = 1 - wSore;
      wMalam = 0;
    } else if (syNorm >= -0.16) {
      const t = (syNorm - -0.16) / (0.22 - -0.16);
      wSore = t;
      wMalam = 1 - t;
      wSiang = 0;
    } else {
      wMalam = 1;
      wSiang = 0;
      wSore = 0;
    }

    const pDay = TIME_PALETTES.siang;
    const pDusk = TIME_PALETTES.sore;
    const pNight = TIME_PALETTES.malam;

    _c1.setHex(pDay.bg).multiplyScalar(wSiang);
    _c2.setHex(pDusk.bg).multiplyScalar(wSore);
    _c3.setHex(pNight.bg).multiplyScalar(wMalam);
    _targetBg.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.fog).multiplyScalar(wSiang);
    _c2.setHex(pDusk.fog).multiplyScalar(wSore);
    _c3.setHex(pNight.fog).multiplyScalar(wMalam);
    _targetFog.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.floor).multiplyScalar(wSiang);
    _c2.setHex(pDusk.floor).multiplyScalar(wSore);
    _c3.setHex(pNight.floor).multiplyScalar(wMalam);
    _targetFloor.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.hemiSky).multiplyScalar(wSiang);
    _c2.setHex(pDusk.hemiSky).multiplyScalar(wSore);
    _c3.setHex(pNight.hemiSky).multiplyScalar(wMalam);
    _targetHemiSky.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.hemiGround).multiplyScalar(wSiang);
    _c2.setHex(pDusk.hemiGround).multiplyScalar(wSore);
    _c3.setHex(pNight.hemiGround).multiplyScalar(wMalam);
    _targetHemiGround.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.keyColor).multiplyScalar(wSiang);
    _c2.setHex(pDusk.keyColor).multiplyScalar(wSore);
    _c3.setHex(pNight.keyColor).multiplyScalar(wMalam);
    _targetKeyColor.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.fillColor).multiplyScalar(wSiang);
    _c2.setHex(pDusk.fillColor).multiplyScalar(wSore);
    _c3.setHex(pNight.fillColor).multiplyScalar(wMalam);
    _targetFillColor.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.rimColor).multiplyScalar(wSiang);
    _c2.setHex(pDusk.rimColor).multiplyScalar(wSore);
    _c3.setHex(pNight.rimColor).multiplyScalar(wMalam);
    _targetRimColor.copy(_c1).add(_c2).add(_c3);

    const targetHemiIntensity =
      pDay.hemiIntensity * wSiang +
      pDusk.hemiIntensity * wSore +
      pNight.hemiIntensity * wMalam;
    const targetKeyIntensity =
      pDay.keyIntensity * wSiang +
      pDusk.keyIntensity * wSore +
      pNight.keyIntensity * wMalam;
    const targetFillIntensity =
      pDay.fillIntensity * wSiang +
      pDusk.fillIntensity * wSore +
      pNight.fillIntensity * wMalam;
    const targetRimIntensity =
      pDay.rimIntensity * wSiang +
      pDusk.rimIntensity * wSore +
      pNight.rimIntensity * wMalam;
    const targetShadowOpacity =
      pDay.shadowOpacity * wSiang +
      pDusk.shadowOpacity * wSore +
      pNight.shadowOpacity * wMalam;
    const targetStarOpacity =
      pDay.starOpacity * wSiang +
      pDusk.starOpacity * wSore +
      pNight.starOpacity * wMalam;

    const k = 1 - Math.exp(-6.5 * dt);
    (scene.background as THREE.Color).lerp(_targetBg, k);
    (scene.fog as THREE.Fog).color.lerp(_targetFog, k);
    floorMat.color.lerp(_targetFloor, k);
    hemiLight.color.lerp(_targetHemiSky, k);
    hemiLight.groundColor.lerp(_targetHemiGround, k);
    hemiLight.intensity = damp(hemiLight.intensity, targetHemiIntensity, 6.5, dt);
    keyLight.color.lerp(_targetKeyColor, k);
    keyLight.intensity = damp(keyLight.intensity, targetKeyIntensity, 6.5, dt);
    fillLight.color.lerp(_targetFillColor, k);
    fillLight.intensity = damp(fillLight.intensity, targetFillIntensity, 6.5, dt);
    rimLight.color.lerp(_targetRimColor, k);
    rimLight.intensity = damp(rimLight.intensity, targetRimIntensity, 6.5, dt);

    // Sun corona / core color shifting
    _c1.setHex(pDay.sunColor).multiplyScalar(wSiang);
    _c2.setHex(pDusk.sunColor).multiplyScalar(wSore);
    _c3.setHex(pNight.sunColor).multiplyScalar(wMalam);
    sunCoreMat.color.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.sunCorona).multiplyScalar(wSiang);
    _c2.setHex(pDusk.sunCorona).multiplyScalar(wSore);
    _c3.setHex(pNight.sunCorona).multiplyScalar(wMalam);
    sunCoronaMat.color.copy(_c1).add(_c2).add(_c3);

    // Stars particle system fade in/out
    starMat.opacity = damp(starMat.opacity, targetStarOpacity, 4.0, dt);
    starsMesh.visible = starMat.opacity > 0.01;

    rigs.forEach((rig) => {
      (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = damp(
        (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity,
        targetShadowOpacity,
        6.5,
        dt,
      );
    });
    (scoopy.contactShadow.material as THREE.MeshBasicMaterial).opacity = damp(
      (scoopy.contactShadow.material as THREE.MeshBasicMaterial).opacity,
      targetShadowOpacity,
      6.5,
      dt,
    );
    (car.contactShadow.material as THREE.MeshBasicMaterial).opacity = damp(
      (car.contactShadow.material as THREE.MeshBasicMaterial).opacity,
      targetShadowOpacity,
      6.5,
      dt,
    );

    const isNight = wMalam > 0.38 || currentTheme === 'dark';
    const lampOn = isNight || currentPose === 'walk';

    scoopy.headlightMat.emissiveIntensity = damp(
      scoopy.headlightMat.emissiveIntensity,
      lampOn ? 1.85 : 0.65,
      6.0,
      dt,
    );
    scoopy.taillightMat.emissiveIntensity = damp(
      scoopy.taillightMat.emissiveIntensity,
      lampOn ? 1.65 : 0.65,
      6.0,
      dt,
    );
    scoopy.beamMat.opacity = damp(scoopy.beamMat.opacity, lampOn ? 0.14 : 0.035, 6.0, dt);
    scoopy.headSpot.intensity = damp(scoopy.headSpot.intensity, lampOn ? 2.4 : 0.55, 6.0, dt);

    car.headlightMat.emissiveIntensity = damp(
      car.headlightMat.emissiveIntensity,
      lampOn ? 1.85 : 0.65,
      6.0,
      dt,
    );
    car.taillightMat.emissiveIntensity = damp(
      car.taillightMat.emissiveIntensity,
      lampOn ? 1.65 : 0.65,
      6.0,
      dt,
    );
    car.beamMat.opacity = damp(car.beamMat.opacity, lampOn ? 0.14 : 0.035, 6.0, dt);
    car.headSpot.intensity = damp(car.headSpot.intensity, lampOn ? 2.4 : 0.55, 6.0, dt);

    road.lampMat.emissiveIntensity = damp(
      road.lampMat.emissiveIntensity,
      lampOn ? 2.1 : 0.45,
      5.5,
      dt,
    );
    road.glowMat.opacity = damp(road.glowMat.opacity, lampOn ? 0.14 : 0.0, 5.5, dt);
    const targetLampLight = lampOn ? 18.0 : 0.0;
    road.lampLights.forEach((pl) => {
      pl.intensity = damp(pl.intensity, targetLampLight, 5.5, dt);
    });

    const fog = scene.fog as THREE.Fog;
    const wideView = activeCharacter === 'jalan' || activeCharacter === 'all';
    const targetFogNear = wideView ? 260 : activeCharacter === 'rumah' ? 65 : 28;
    const targetFogFar = wideView ? 680 : activeCharacter === 'rumah' ? 165 : 72;
    fog.near = damp(fog.near, targetFogNear, 4.5, dt);
    fog.far = damp(fog.far, targetFogFar, 4.5, dt);
  };

  const rebuildGridForTheme = (theme: ThemeMode) => {
    const p = THEME_PALETTES[theme];
    scene.remove(gridHelper);
    (gridHelper.geometry as THREE.BufferGeometry).dispose();
    (gridHelper.material as THREE.Material).dispose();
    gridHelper = new THREE.GridHelper(76, 76, p.gridMain, p.gridSub);
    gridHelper.position.y = 0.004;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = theme === 'light' ? 0.72 : 0.65;
    scene.add(gridHelper);
    ringMat.color.setHex(p.gridMain);
  };

  const updateRig = (rig: CharacterRig, dt: number, rigTalking: boolean) => {
    const t = elapsedTime + rig.phaseOffset;

    // Smooth horizontal layout shift
    rig.root.position.x = damp(rig.root.position.x, rig.targetX, 7.0, dt);
    rig.root.position.z = damp(rig.root.position.z, rig.targetZ, 7.0, dt);
    rig.root.rotation.y = damp(rig.root.rotation.y, rig.targetRotY, 7.0, dt);

    // Decay expression impulses
    rig.happyImpulse = damp(rig.happyImpulse, 0, 5.0, dt);
    rig.surpriseImpulse = damp(rig.surpriseImpulse, 0, 7.0, dt);

    // Pose weights
    rig.wWalk = damp(rig.wWalk, currentPose === 'walk' ? 1 : 0, 7.5, dt);
    rig.wWave = damp(rig.wWave, currentPose === 'wave' ? 1 : 0, 7.5, dt);
    const wIdle = Math.max(0, 1 - rig.wWalk - rig.wWave);

    rig.walkPhase += dt * (rig.id === 'zezen' ? 7.4 : rig.id === 'risma' ? 6.75 : 6.4);
    rig.wavePhase += dt * (rig.id === 'zezen' ? 8.4 : rig.id === 'risma' ? 7.6 : 7.2);

    const breath = Math.sin(t * (rig.id === 'zezen' ? 2.75 : rig.id === 'risma' ? 2.3 : 2.15));
    const breathSlow = Math.sin(t * (rig.id === 'zezen' ? 1.3 : rig.id === 'risma' ? 1.15 : 1.05));

    // Automatic Blink (3 - 5s random)
    rig.nextBlinkTimer -= dt;
    if (rig.nextBlinkTimer <= 0 && rig.blinkElapsed < 0) {
      rig.blinkElapsed = 0;
      rig.blinkDoublePending = Math.random() < 0.2;
      rig.nextBlinkTimer = THREE.MathUtils.randFloat(3.0, 5.0);
    }
    if (rig.blinkElapsed >= 0) {
      rig.blinkElapsed += dt;
      const closeDur = 0.065;
      const holdDur = 0.03;
      const openDur = 0.095;
      if (rig.blinkElapsed < closeDur) {
        rig.blinkAmount = rig.blinkElapsed / closeDur;
      } else if (rig.blinkElapsed < closeDur + holdDur) {
        rig.blinkAmount = 1;
      } else if (rig.blinkElapsed < closeDur + holdDur + openDur) {
        rig.blinkAmount = 1 - (rig.blinkElapsed - closeDur - holdDur) / openDur;
      } else {
        rig.blinkAmount = 0;
        rig.blinkElapsed = -1;
        if (rig.blinkDoublePending) {
          rig.blinkDoublePending = false;
          rig.nextBlinkTimer = 0.14;
        }
      }
    } else {
      rig.blinkAmount = 0;
    }

    // Look-around (in trio mode, characters occasionally glance toward each other!)
    rig.lookTimer -= dt;
    if (rig.lookTimer <= 0) {
      if (currentPose === 'wave') {
        rig.targetHeadYaw = THREE.MathUtils.randFloat(-0.14, 0.14);
        rig.targetHeadPitch = THREE.MathUtils.randFloat(-0.06, 0.04);
      } else if (activeCharacter === 'all' && Math.random() < 0.45) {
        rig.targetHeadYaw =
          rig.id === 'bayu' ? 0.34 : rig.id === 'risma' ? -0.34 : Math.random() < 0.5 ? -0.3 : 0.3;
        rig.targetHeadPitch = rig.id === 'zezen' ? -0.09 : THREE.MathUtils.randFloat(-0.04, 0.06);
      } else if (Math.random() < 0.4) {
        rig.targetHeadYaw = 0;
        rig.targetHeadPitch = 0;
      } else {
        rig.targetHeadYaw = THREE.MathUtils.randFloat(-0.34, 0.34);
        rig.targetHeadPitch = THREE.MathUtils.randFloat(-0.12, 0.1);
      }
      rig.targetGazeX = THREE.MathUtils.clamp(
        rig.targetHeadYaw * 0.12 + THREE.MathUtils.randFloat(-0.012, 0.012),
        -0.042,
        0.042,
      );
      rig.targetGazeY = THREE.MathUtils.clamp(-rig.targetHeadPitch * 0.08, -0.028, 0.028);
      rig.lookTimer = THREE.MathUtils.randFloat(2.0, 4.2);
    }

    // While listening in trio mode, look gently toward the speaker
    let desiredYaw = rig.targetHeadYaw;
    if (activeCharacter === 'all' && isTalking && !rigTalking) {
      if (rig.id === 'bayu') desiredYaw = 0.32;
      else if (rig.id === 'risma') desiredYaw = -0.32;
      else desiredYaw = activeSpeaker === 'bayu' ? -0.32 : 0.32;
    }

    rig.gazeX = damp(rig.gazeX, rig.targetGazeX, 11.0, dt);
    rig.gazeY = damp(rig.gazeY, rig.targetGazeY, 11.0, dt);
    rig.headYaw = damp(rig.headYaw, desiredYaw, 3.6, dt);
    rig.headPitch = damp(rig.headPitch, rig.targetHeadPitch, 3.6, dt);

    // Lip-Sync
    let talkNod = 0;
    if (rigTalking) {
      rig.talkBurstTimer -= dt;
      if (rig.talkBurstTimer <= 0) {
        rig.talkPause = !rig.talkPause && Math.random() < 0.25;
        rig.talkBurstTimer = rig.talkPause
          ? THREE.MathUtils.randFloat(0.18, 0.35)
          : THREE.MathUtils.randFloat(0.55, 1.4);
      }
      if (!rig.talkPause) {
        const env = Math.max(
          0,
          Math.sin(t * 15.2) * 0.55 + Math.sin(t * 9.7 + 1.3) * 0.35 + Math.sin(t * 23.1 + 0.6) * 0.25,
        );
        rig.talkOpen = damp(rig.talkOpen, 0.03 + env * 0.155, 18.0, dt);
        rig.talkWidthScale = damp(rig.talkWidthScale, 0.88 + Math.sin(t * 7.4) * 0.2, 14.0, dt);
        talkNod = Math.sin(t * 6.5) * 0.035 + Math.sin(t * 11.0) * 0.015;
      } else {
        rig.talkOpen = damp(rig.talkOpen, 0.012, 14.0, dt);
        rig.talkWidthScale = damp(rig.talkWidthScale, 1.0, 10.0, dt);
      }
    } else {
      rig.talkOpen = damp(rig.talkOpen, 0, 12.0, dt);
      rig.talkWidthScale = damp(rig.talkWidthScale, 1.0, 10.0, dt);
    }

    // Expressions
    const targetExpr = EXPRESSION_PRESETS[currentExpression];
    (Object.keys(targetExpr) as (keyof ExpressionParams)[]).forEach((key) => {
      rig.faceState[key] = damp(rig.faceState[key], targetExpr[key], 10.0, dt);
    });

    const lidFinal = Math.min(1, Math.max(rig.faceState.upperLid, rig.blinkAmount));
    const lowerLidFinal = Math.max(rig.faceState.lowerLid, rig.blinkAmount * 0.12);
    rig.leftEye.upperLidPivot.scale.y = Math.max(0.001, lidFinal);
    rig.rightEye.upperLidPivot.scale.y = Math.max(0.001, lidFinal);
    rig.leftEye.lowerLidPivot.scale.y = Math.max(0.001, lowerLidFinal);
    rig.rightEye.lowerLidPivot.scale.y = Math.max(0.001, lowerLidFinal);
    rig.leftEye.eyeGroup.scale.y = rig.rightEye.eyeGroup.scale.y = rig.faceState.eyeScaleY;

    rig.leftEye.pupilGroup.position.set(rig.gazeX, rig.gazeY, 0.015);
    rig.rightEye.pupilGroup.position.set(rig.gazeX, rig.gazeY, 0.015);
    rig.leftEye.pupilGroup.scale.set(rig.faceState.pupilScale, rig.faceState.pupilScale, 1);
    rig.rightEye.pupilGroup.scale.set(rig.faceState.pupilScale, rig.faceState.pupilScale, 1);

    const browTalkLift = rigTalking && !rig.talkPause ? Math.max(0, Math.sin(t * 5.2)) * 0.018 : 0;
    rig.leftEye.browGroup.position.set(rig.faceState.browX, rig.faceState.browY + browTalkLift, 0.476);
    rig.rightEye.browGroup.position.set(-rig.faceState.browX, rig.faceState.browY + browTalkLift, 0.476);
    rig.leftEye.browGroup.rotation.z = rig.faceState.browRot;
    rig.rightEye.browGroup.rotation.z = -rig.faceState.browRot;

    rig.matBlush.opacity =
      rig.faceState.blushOpacity +
      (currentExpression === 'normal'
        ? rig.id === 'risma'
          ? 0.1
          : rig.id === 'zezen'
            ? 0.08
            : 0
        : 0);

    // Mouth
    const mW = rig.faceState.mouthWidth * rig.talkWidthScale;
    const mH = Math.min(0.24, Math.max(0.025, rig.faceState.mouthOpen + rig.talkOpen));
    rig.mouthGroup.position.y = rig.faceState.mouthY - rig.talkOpen * 0.14;
    rig.mouthCavity.scale.set(mW, mH, 1);
    rig.lipTop.scale.x = mW + 0.01;
    rig.lipTop.position.y = mH * 0.5 + 0.006;
    rig.lipBottom.scale.x = mW + 0.01;
    rig.lipBottom.position.y = -mH * 0.5 - 0.006;

    const teethVis = Math.max(rig.faceState.teethShow, rig.talkOpen > 0.055 ? 0.85 : 0) * (mH > 0.048 ? 1 : 0);
    rig.upperTeeth.visible = teethVis > 0.05;
    rig.upperTeeth.scale.set(Math.max(0.04, mW * 0.82), Math.min(0.052, mH * 0.44 * teethVis), 1);
    rig.upperTeeth.position.y = mH * 0.5 - rig.upperTeeth.scale.y * 0.5 - 0.004;

    const tongueVis = Math.max(rig.faceState.tongueShow, rig.talkOpen > 0.07 ? 0.72 : 0) * (mH > 0.075 ? 1 : 0);
    rig.tongueMesh.visible = tongueVis > 0.05;
    rig.tongueMesh.scale.set(Math.max(0.04, mW * 0.62), Math.min(0.068, mH * 0.44 * tongueVis), 1);
    rig.tongueMesh.position.y = -mH * 0.5 + rig.tongueMesh.scale.y * 0.5 + 0.005;

    const cornerScale = currentExpression === 'surprised' && rig.talkOpen < 0.03 ? 0.25 : 1.0;
    const cornerY = rig.faceState.cornerLift * (1 - Math.min(0.5, rig.talkOpen * 2.5));
    rig.mouthCornerLeft.position.set(rig.faceState.cornerX * rig.talkWidthScale * 0.96, cornerY, 0);
    rig.mouthCornerLeft.rotation.z = rig.faceState.cornerRot;
    rig.mouthCornerLeft.scale.set(cornerScale, 1, 1);
    rig.mouthCornerRight.position.set(-rig.faceState.cornerX * rig.talkWidthScale * 0.96, cornerY, 0);
    rig.mouthCornerRight.rotation.z = -rig.faceState.cornerRot;
    rig.mouthCornerRight.scale.set(cornerScale, 1, 1);

    // Body Kinematics
    const sw = Math.sin(rig.walkPhase);
    const cw = Math.cos(rig.walkPhase);
    const walkBob = Math.abs(cw) * (rig.id === 'zezen' ? 0.072 : 0.095) - 0.02;
    const happyBounce = Math.abs(Math.sin(t * 8.0)) * rig.happyImpulse * 0.14;
    const surpriseHop = rig.surpriseImpulse * 0.11;
    const rootY =
      rig.wWalk * walkBob +
      wIdle * (breath * 0.014) +
      rig.wWave * (breath * 0.02 + Math.sin(rig.wavePhase * 0.5) * 0.015) +
      happyBounce +
      surpriseHop;
    const baseGroundY = activeCharacter === 'all' ? road.roadTopY : 0;
    rig.root.position.y = baseGroundY + Math.max(-0.02, rootY);

    rig.contactShadow.position.x = rig.root.position.x;
    rig.contactShadow.position.y = baseGroundY + 0.008;
    rig.contactShadow.position.z = rig.root.position.z;
    const baseShadowScale = rig.id === 'zezen' ? 0.78 : 1.0;
    const shadowScale = baseShadowScale * (1 - Math.max(0, rootY) * 0.45);
    rig.contactShadow.scale.set(shadowScale, shadowScale, 1);

    const swayAmp = rig.id === 'zezen' ? 0.048 : rig.id === 'risma' ? 0.042 : 0.035;
    rig.hipsGroup.position.x = wIdle * (breathSlow * swayAmp) + rig.wWalk * (sw * 0.025) + rig.wWave * 0.03;
    rig.hipsGroup.rotation.y = rig.wWalk * (sw * 0.14) + wIdle * (breathSlow * 0.03) + rig.wWave * -0.06;
    rig.hipsGroup.rotation.z = wIdle * (breathSlow * 0.025) + rig.wWalk * (cw * 0.045) + rig.wWave * 0.04;

    rig.spineGroup.rotation.x = rig.wWalk * 0.09 + wIdle * (breath * 0.022 - rig.surpriseImpulse * 0.12) + rig.wWave * -0.03;
    rig.spineGroup.rotation.y = rig.wWalk * (-sw * 0.18) + wIdle * (-breathSlow * 0.035) + rig.wWave * 0.1;
    rig.spineGroup.rotation.z = wIdle * (-breathSlow * 0.028) + rig.wWalk * (-cw * 0.035) + rig.wWave * -0.065;
    rig.torsoGroup.scale.set(1 + breath * 0.01, 1 + breath * 0.016, 1 + breath * 0.024);

    rig.neckGroup.rotation.y = rig.headYaw * 0.35;
    rig.headGroup.rotation.y = rig.headYaw * 0.65 + rig.wWalk * (sw * 0.05) + rig.wWave * -0.05;
    rig.headGroup.rotation.x =
      rig.headPitch +
      rig.faceState.headTiltX +
      talkNod +
      wIdle * (-breath * 0.025) +
      rig.wWalk * (Math.abs(cw) * 0.04);
    rig.headGroup.rotation.z =
      rig.wWave * (-0.11 + Math.sin(rig.wavePhase * 0.5) * 0.04) +
      wIdle * (breathSlow * (rig.id === 'zezen' ? 0.06 : rig.id === 'risma' ? 0.05 : 0.035)) +
      (currentExpression === 'happy' ? Math.sin(t * 2.2) * 0.04 : 0);

    // Arms (Risma waves with her left outer hand when Semua so hands never collide!)
    const useLeftWave = activeCharacter === 'all' && rig.id === 'risma';
    const lTalk = rigTalking && !rig.talkPause ? Math.sin(t * 5.8) * 0.14 : 0;
    const rTalk = rigTalking && !rig.talkPause ? Math.sin(t * 5.8 + 1.4) * 0.16 : 0;

    if (useLeftWave) {
      // Risma waves cheerfully with +X (viewer's right) outer arm
      rig.leftArm.shoulderGroup.rotation.set(
        wIdle * (-0.06 + breath * 0.03 - lTalk) + rig.wWalk * (-sw * 0.68) + rig.wWave * -0.35,
        rig.wWave * -0.22,
        wIdle * (0.09 + breath * 0.032) + rig.wWalk * 0.08 + rig.wWave * (2.12 - Math.sin(rig.wavePhase) * 0.16),
      );
      rig.leftArm.elbowGroup.rotation.set(
        wIdle * (-0.16 - Math.max(0, lTalk) * 0.8) + rig.wWalk * (-0.24 - Math.max(0, -sw) * 0.52) + rig.wWave * -0.18,
        0,
        rig.wWave * (0.42 - Math.sin(rig.wavePhase - 0.5) * 0.42),
      );
      rig.rightArm.shoulderGroup.rotation.set(
        wIdle * (-0.06 + breath * 0.03 - rTalk) + rig.wWalk * (sw * 0.68) + rig.wWave * (-0.12 - rTalk * 0.5),
        0,
        wIdle * (-0.09 - breath * 0.032) + rig.wWalk * -0.08 + rig.wWave * -0.22,
      );
      rig.rightArm.elbowGroup.rotation.set(
        wIdle * (-0.16 - Math.max(0, rTalk) * 0.7) + rig.wWalk * (-0.24 - Math.max(0, sw) * 0.52) + rig.wWave * -0.45,
        0,
        0,
      );
    } else {
      rig.leftArm.shoulderGroup.rotation.set(
        wIdle * (-0.06 + breath * 0.03 - lTalk) + rig.wWalk * (-sw * 0.68) + rig.wWave * (-0.12 - lTalk * 0.5),
        0,
        wIdle * (0.09 + breath * 0.032) + rig.wWalk * 0.08 + rig.wWave * 0.22,
      );
      rig.leftArm.elbowGroup.rotation.set(
        wIdle * (-0.16 - Math.max(0, lTalk) * 0.8) + rig.wWalk * (-0.24 - Math.max(0, -sw) * 0.52) + rig.wWave * -0.45,
        0,
        0,
      );
      rig.rightArm.shoulderGroup.rotation.set(
        wIdle * (-0.06 + breath * 0.03 - rTalk) + rig.wWalk * (sw * 0.68) + rig.wWave * -0.35,
        rig.wWave * 0.22,
        wIdle * (-0.09 - breath * 0.032) + rig.wWalk * -0.08 + rig.wWave * (-2.12 + Math.sin(rig.wavePhase) * 0.16),
      );
      rig.rightArm.elbowGroup.rotation.set(
        wIdle * (-0.16 - Math.max(0, rTalk) * 0.7) + rig.wWalk * (-0.24 - Math.max(0, sw) * 0.52) + rig.wWave * -0.18,
        0,
        rig.wWave * (-0.42 + Math.sin(rig.wavePhase - 0.5) * 0.42),
      );
    }
    rig.leftArm.shoulderGroup.position.y = rig.leftArm.shoulderY + breath * 0.018;
    rig.rightArm.shoulderGroup.position.y = rig.rightArm.shoulderY + breath * 0.018;

    // Legs
    const lKX = rig.wWalk * Math.max(0, -cw * 0.75 + 0.12) + wIdle * 0.04;
    const rKX = rig.wWalk * Math.max(0, cw * 0.75 + 0.12) + wIdle * 0.04;
    rig.leftLeg.hipJoint.rotation.set(rig.wWalk * (sw * 0.62) + wIdle * -0.02 + rig.wWave * -0.03, 0, wIdle * 0.018 + rig.wWave * 0.05);
    rig.leftLeg.kneeJoint.rotation.set(lKX, 0, 0);
    rig.leftLeg.ankleJoint.rotation.set(rig.wWalk * (-sw * 0.25 - lKX * 0.25) + wIdle * -0.02, 0, 0);

    rig.rightLeg.hipJoint.rotation.set(rig.wWalk * (-sw * 0.62) + wIdle * 0.02 + rig.wWave * 0.03, 0, wIdle * -0.018 + rig.wWave * -0.05);
    rig.rightLeg.kneeJoint.rotation.set(rKX, 0, 0);
    rig.rightLeg.ankleJoint.rotation.set(rig.wWalk * (sw * 0.25 - rKX * 0.25) + wIdle * -0.02, 0, 0);
  };

  const applyActiveCharacter = (id: CharacterId) => {
    activeCharacter = id;
    if (id === 'bayu') {
      setRigVisible(bayu, true); bayu.targetX = 0; bayu.targetZ = 0; bayu.targetRotY = 0;
      setRigVisible(risma, false); setRigVisible(zezen, false);
      scoopy.root.visible = false;
      car.root.visible = false;
      road.root.visible = false;
      luxuryHouse.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'risma') {
      setRigVisible(risma, true); risma.targetX = 0; risma.targetZ = 0; risma.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(zezen, false);
      scoopy.root.visible = false;
      car.root.visible = false;
      road.root.visible = false;
      luxuryHouse.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'zezen') {
      setRigVisible(zezen, true); zezen.targetX = 0; zezen.targetZ = 0; zezen.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(risma, false);
      scoopy.root.visible = false;
      car.root.visible = false;
      road.root.visible = false;
      luxuryHouse.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'scoopy') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false);
      scoopy.root.visible = true;
      scoopy.targetX = 0; scoopy.targetZ = 0; scoopy.targetRotY = 0.56;
      car.root.visible = false;
      road.root.visible = false;
      luxuryHouse.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'mobil') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false);
      scoopy.root.visible = false;
      car.root.visible = true;
      car.targetX = 0; car.targetZ = 0; car.targetRotY = 0.52;
      road.root.visible = false;
      luxuryHouse.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'jalan') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false);
      scoopy.root.visible = false;
      car.root.visible = false;
      road.root.visible = true;
      luxuryHouse.root.visible = false;
      updateShadowBounds('wide');
    } else if (id === 'rumah') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false);
      scoopy.root.visible = false;
      car.root.visible = false;
      road.root.visible = false;
      luxuryHouse.root.visible = true;
      updateShadowBounds('medium');
    } else {
      setRigVisible(bayu, true); bayu.targetX = -5.4; bayu.targetZ = 1.5; bayu.targetRotY = 0.14;
      setRigVisible(zezen, true); zezen.targetX = -4.0; zezen.targetZ = 1.85; zezen.targetRotY = 0;
      setRigVisible(risma, true); risma.targetX = -2.6; risma.targetZ = 1.5; risma.targetRotY = -0.14;
      scoopy.root.visible = true;
      scoopy.targetX = -7.9; scoopy.targetZ = 1.2; scoopy.targetRotY = 0.72;
      car.root.visible = true;
      car.targetX = 4.6; car.targetZ = -1.25; car.targetRotY = 1.54;
      road.root.visible = true;
      luxuryHouse.root.visible = false;
      updateShadowBounds('wide');
    }
    applyControlsNavMode(id);
    const [goalPos, goalTarget] = getDefaultCameraView(id);
    transitionGoalPos.copy(goalPos);
    transitionGoalTarget.copy(goalTarget);
    camTransitioning = true;
  };

  // --- Free-roam Keyboard Glide (WASD / Arrow / Q / E + Shift) in Jalan/Semua ---
  const keysDown = new Set<string>();
  const _flyFwd = new THREE.Vector3();
  const _flyRight = new THREE.Vector3();
  const _flyMove = new THREE.Vector3();
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    keysDown.add(e.key.toLowerCase());
  };
  const handleKeyUp = (e: KeyboardEvent) => {
    keysDown.delete(e.key.toLowerCase());
  };
  const handleWindowBlur = () => {
    keysDown.clear();
  };
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleWindowBlur);

  let disposed = false;
  let frameId = 0;
  let lastTs = performance.now();

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  };

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    elapsedTime += dt;

    updateThemeColors(dt);

    scaleRing.visible = activeCharacter !== 'jalan' && activeCharacter !== 'all' && activeCharacter !== 'rumah';
    gridHelper.visible = activeCharacter !== 'jalan' && activeCharacter !== 'all' && activeCharacter !== 'rumah';
    const ringScaleTarget =
      activeCharacter === 'mobil'
        ? 5.4
        : activeCharacter === 'scoopy'
          ? 2.15
          : activeCharacter === 'zezen'
            ? 0.8
            : 1.0;
    const nextRingScale = damp(scaleRing.scale.x, ringScaleTarget, 6.0, dt);
    scaleRing.scale.setScalar(nextRingScale);

    if (camTransitioning) {
      camera.position.x = damp(camera.position.x, transitionGoalPos.x, 6.0, dt);
      camera.position.y = damp(camera.position.y, transitionGoalPos.y, 6.0, dt);
      camera.position.z = damp(camera.position.z, transitionGoalPos.z, 6.0, dt);
      controls.target.x = damp(controls.target.x, transitionGoalTarget.x, 6.0, dt);
      controls.target.y = damp(controls.target.y, transitionGoalTarget.y, 6.0, dt);
      controls.target.z = damp(controls.target.z, transitionGoalTarget.z, 6.0, dt);
      if (
        camera.position.distanceTo(transitionGoalPos) < 0.04 &&
        controls.target.distanceTo(transitionGoalTarget) < 0.04
      ) {
        camera.position.copy(transitionGoalPos);
        controls.target.copy(transitionGoalTarget);
        camTransitioning = false;
      }
    }

    if (activeCharacter === 'jalan' || activeCharacter === 'all') {
      const fwdInput =
        (keysDown.has('w') || keysDown.has('arrowup') ? 1 : 0) -
        (keysDown.has('s') || keysDown.has('arrowdown') ? 1 : 0);
      const rightInput =
        (keysDown.has('d') || keysDown.has('arrowright') ? 1 : 0) -
        (keysDown.has('a') || keysDown.has('arrowleft') ? 1 : 0);
      const upInput = (keysDown.has('e') ? 1 : 0) - (keysDown.has('q') ? 1 : 0);

      if (fwdInput !== 0 || rightInput !== 0 || upInput !== 0) {
        camTransitioning = false;
        _flyFwd.subVectors(controls.target, camera.position);
        _flyFwd.y = 0;
        if (_flyFwd.lengthSq() > 1e-6) _flyFwd.normalize();
        else _flyFwd.set(0, 0, -1);
        _flyRight.set(-_flyFwd.z, 0, _flyFwd.x);

        const speed = keysDown.has('shift') ? 68.0 : 34.0;
        _flyMove.set(0, 0, 0);
        if (fwdInput !== 0) _flyMove.addScaledVector(_flyFwd, fwdInput);
        if (rightInput !== 0) _flyMove.addScaledVector(_flyRight, rightInput);
        if (_flyMove.lengthSq() > 1e-6) _flyMove.normalize().multiplyScalar(speed * dt);
        _flyMove.y = upInput * speed * 0.65 * dt;

        camera.position.add(_flyMove);
        controls.target.add(_flyMove);
      }

      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -185, 275);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -185, 185);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.5, 95);
      camera.position.y = Math.max(1.5, Math.min(185, camera.position.y));
    }

    // Alternating conversation turns when speaking in Semua mode!
    if (isTalking && activeCharacter === 'all') {
      speakerSwitchTimer -= dt;
      if (speakerSwitchTimer <= 0) {
        const idx = speakerOrder.indexOf(activeSpeaker);
        activeSpeaker = speakerOrder[(idx + 1) % speakerOrder.length];
        speakerSwitchTimer = THREE.MathUtils.randFloat(2.2, 3.4);
      }
    }

    const bayuTalk = isTalking && (activeCharacter !== 'all' || activeSpeaker === 'bayu');
    const rismaTalk = isTalking && (activeCharacter !== 'all' || activeSpeaker === 'risma');
    const zezenTalk = isTalking && (activeCharacter !== 'all' || activeSpeaker === 'zezen');

    if (bayu.root.visible) updateRig(bayu, dt, bayuTalk);
    if (risma.root.visible) updateRig(risma, dt, rismaTalk);
    if (zezen.root.visible) updateRig(zezen, dt, zezenTalk);

    const vehicleGroundY = activeCharacter === 'all' ? road.roadTopY : 0;
    if (scoopy.root.visible) {
      scoopy.root.position.x = damp(scoopy.root.position.x, scoopy.targetX, 7.0, dt);
      scoopy.root.position.y = damp(scoopy.root.position.y, vehicleGroundY, 7.0, dt);
      scoopy.root.position.z = damp(scoopy.root.position.z, scoopy.targetZ, 7.0, dt);
      scoopy.root.rotation.y = damp(scoopy.root.rotation.y, scoopy.targetRotY, 7.0, dt);
      const wheelSpeed = currentPose === 'walk' ? 6.2 : 0;
      if (wheelSpeed > 0) {
        scoopy.frontWheel.rotation.x += dt * wheelSpeed;
        scoopy.rearWheel.rotation.x += dt * wheelSpeed;
      }
      scoopy.bodyGroup.position.y =
        currentPose === 'walk'
          ? Math.sin(elapsedTime * 36.0) * 0.0055
          : Math.sin(elapsedTime * 16.0) * 0.0012;
      scoopy.beamMesh.visible = currentTheme === 'dark' || currentPose === 'walk';
    }

    if (car.root.visible) {
      car.paintMat.color.lerp(car.targetColor, 1 - Math.exp(-6.5 * dt));
      car.root.position.x = damp(car.root.position.x, car.targetX, 7.0, dt);
      car.root.position.y = damp(car.root.position.y, vehicleGroundY, 7.0, dt);
      car.root.position.z = damp(car.root.position.z, car.targetZ, 7.0, dt);
      car.root.rotation.y = damp(car.root.rotation.y, car.targetRotY, 7.0, dt);
      const carWheelSpeed = currentPose === 'walk' ? 5.8 : 0;
      if (carWheelSpeed > 0) {
        car.wheels.forEach((w) => {
          w.rotation.x += dt * carWheelSpeed;
        });
      }
      car.bodyGroup.position.y =
        currentPose === 'walk'
          ? Math.sin(elapsedTime * 34.0) * 0.006
          : Math.sin(elapsedTime * 14.0) * 0.0014;
      car.beamMesh.visible = currentTheme === 'dark' || currentPose === 'walk';
    }

    if (road.root.visible) {
      road.update(dt, elapsedTime, currentTheme === 'dark' || currentPose === 'walk');
    }
    if (luxuryHouse.root.visible) {
      luxuryHouse.update(dt, elapsedTime, currentTheme === 'dark' || currentPose === 'walk');
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  tick();

  const handleResize = () => {
    if (disposed) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', handleResize);
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);

  return {
    setActiveCharacter: applyActiveCharacter,
    setExpression(expr: Expression) {
      currentExpression = expr;
      rigs.forEach((rig) => {
        if (expr === 'happy') rig.happyImpulse = 1.0;
        if (expr === 'surprised') rig.surpriseImpulse = 1.0;
        if (expr === 'angry') {
          rig.targetHeadYaw = 0;
          rig.targetHeadPitch = 0.04;
        }
      });
    },
    setPose(pose: Pose) {
      currentPose = pose;
    },
    setTalking(talking: boolean) {
      isTalking = talking;
      if (talking) {
        activeSpeaker =
          activeCharacter === 'risma'
            ? 'risma'
            : activeCharacter === 'zezen'
              ? 'zezen'
              : 'bayu';
        speakerSwitchTimer = 2.6;
        rigs.forEach((rig) => {
          rig.talkPause = false;
          rig.talkBurstTimer = 0.8;
        });
      }
    },
    setTheme(theme: ThemeMode) {
      if (currentTheme === theme) return;
      currentTheme = theme;
      rebuildGridForTheme(theme);
    },
    setTimeOfDay(time: TimeOfDay) {
      currentTimeOfDay = time;
      autoCycle = false;
      if (time === 'siang') targetCycleAngle = Math.PI * 0.5;
      else if (time === 'sore') targetCycleAngle = Math.PI * 0.92;
      else targetCycleAngle = Math.PI * 1.5;
    },
    setAutoCycle(auto: boolean) {
      autoCycle = auto;
    },
    setCarColor(hex: string) {
      car.setColorHex(hex);
      if (!car.root.visible) {
        car.paintMat.color.copy(car.targetColor);
      }
    },
    focusArea(focus: CameraFocusId) {
      const preset = FOCUS_PRESETS[focus];
      if (!preset) return;
      transitionGoalPos.set(preset.pos[0], preset.pos[1], preset.pos[2]);
      transitionGoalTarget.set(preset.target[0], preset.target[1], preset.target[2]);
      camTransitioning = true;
    },
    setNavMode(mode: CameraNavMode) {
      currentNavMode = mode;
      applyControlsNavMode(activeCharacter);
    },
    resetCamera() {
      const [goalPos, goalTarget] = getDefaultCameraView(activeCharacter);
      transitionGoalPos.copy(goalPos);
      transitionGoalTarget.copy(goalTarget);
      camTransitioning = true;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handleCanvasPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scoopy.dispose();
      car.dispose();
      road.dispose();
      luxuryHouse.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      (gridHelper.geometry as THREE.BufferGeometry).dispose();
      (gridHelper.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
