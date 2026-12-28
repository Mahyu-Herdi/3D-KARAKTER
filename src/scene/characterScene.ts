import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {
  CharacterController,
  CharacterId,
  Expression,
  Pose,
  ShipBoardingState,
  ShipCameraMode,
  ThemeMode,
  TimeOfDay,
} from './types';
import {
  isArmadaId,
  isArmadaView,
  isHorrorCharacterId,
  isHorrorView,
  isSenjataId,
  isSenjataView,
} from './types';
import { buildScoopyProp } from './scoopyProp';
import { buildHorrorGroup, type HorrorRig } from './horrorCharacters';
import {
  ASTRONOT_SCALE,
  ROBOT_SCALE,
  ROKET_SCALE,
  UFO_SCALE,
  buildArmadaGroup,
  type ArmadaRig,
} from './armadaGroup';
import { buildSenjataGroup, type SenjataRig } from './senjataGroup';
import { createProceduralSurfaceMaps } from './proceduralMaps';
import { createSkyAtmosphere } from './skyAtmosphere';
import { createColorGradingPipeline } from './colorGrading';
import { buildSmoothBayuRigParts } from './smoothBayu';
import { buildSmoothRismaRigParts } from './smoothRisma';
import { buildSmoothZezenRigParts } from './smoothZezen';
import { normalizeCharacterRig } from './rigContract';
import {
  buildSmoothBudiRigParts,
  buildSmoothCekDanRigParts,
  buildSmoothDekDunRigParts,
  buildSmoothNekDinRigParts,
  buildSmoothOmYekRigParts,
  buildSmoothWaLimahRigParts,
} from './smoothCastMembers';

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
    floor: 0xe2e8ed,
    gridMain: 0x9aa9b4,
    gridSub: 0xcfd7de,
    hemiSky: 0xf4f9ff,
    hemiGround: 0xbdaea0,
    hemiIntensity: 1.0,
    keyColor: 0xfff5e6,
    keyIntensity: 2.35,
    fillColor: 0xc8e0f8,
    fillIntensity: 0.88,
    rimColor: 0xffffff,
    rimIntensity: 1.25,
    shadowOpacity: 0.36,
  },
  dark: {
    bg: 0x14181f,
    fog: 0x14181f,
    floor: 0x1a1f28,
    gridMain: 0x3b4858,
    gridSub: 0x242c38,
    hemiSky: 0x8db2d6,
    hemiGround: 0x28221e,
    hemiIntensity: 0.82,
    keyColor: 0xffebd0,
    keyIntensity: 2.25,
    fillColor: 0x7cb0e0,
    fillIntensity: 0.72,
    rimColor: 0xc4e4ff,
    rimIntensity: 1.55,
    shadowOpacity: 0.56,
  },
};

const TIME_PALETTES = {
  siang: {
    bg: 0x9ec8ea,
    fog: 0x9ec8ea,
    floor: 0xdde6ed,
    hemiSky: 0xe3f1ff,
    hemiGround: 0xb3a89a,
    hemiIntensity: 1.12,
    keyColor: 0xfff5e6,
    keyIntensity: 2.35,
    fillColor: 0xc9e0f8,
    fillIntensity: 0.86,
    rimColor: 0xffffff,
    rimIntensity: 1.2,
    shadowOpacity: 0.36,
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
  id: 'bayu' | 'risma' | 'zezen' | 'dekdun' | 'omyek' | 'budi' | 'nekdin' | 'cekdan' | 'walimah';
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  hipsGroup: THREE.Group;
  gamisSkirtGroup?: THREE.Group;
  updateGamisSkirt?: (walkWeight: number, swing: number) => void;
  updateSarung?: (walkWeight: number, swing: number) => void;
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
  targetY: number;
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
  const timePalette0 = TIME_PALETTES[initialTimeOfDay];
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(timePalette0.bg);
  scene.fog = new THREE.Fog(timePalette0.fog, 28, 72);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 920);
  const colorGrading = createColorGradingPipeline(
    renderer,
    scene,
    camera,
    width,
    height,
    isSoftwareGl,
  );

  const soloCamPos = new THREE.Vector3(3.15, 2.38, 6.35);
  const soloTarget = new THREE.Vector3(0, 1.48, 0);
  const zezenCamPos = new THREE.Vector3(2.55, 1.75, 5.05);
  const zezenTarget = new THREE.Vector3(0, 1.15, 0);
  const dekdunCamPos = new THREE.Vector3(2.75, 1.98, 5.5);
  const dekdunTarget = new THREE.Vector3(0, 1.32, 0);
  const omyekCamPos = new THREE.Vector3(3.65, 2.72, 7.35);
  const omyekTarget = new THREE.Vector3(0, 1.72, 0);
  const budiCamPos = new THREE.Vector3(3.15, 2.38, 6.45);
  const budiTarget = new THREE.Vector3(0, 1.50, 0);
  const scoopyCamPos = new THREE.Vector3(4.7, 2.75, 7.2);
  const scoopyTarget = new THREE.Vector3(0, 1.25, 0);
  const trioCamPos = new THREE.Vector3(-2.6, 4.3, 17.6);
  const trioTarget = new THREE.Vector3(-4.2, 1.65, 1.2);
  const seramCamPos = new THREE.Vector3(0.0, 4.6, 20.8);
  const seramTarget = new THREE.Vector3(-0.4, 2.0, 0.2);
  const pocongCamPos = new THREE.Vector3(3.1, 2.5, 6.4);
  const pocongTarget = new THREE.Vector3(0, 1.6, 0);
  const kuntilanakCamPos = new THREE.Vector3(3.2, 2.6, 6.7);
  const kuntilanakTarget = new THREE.Vector3(0, 1.65, 0);
  const zombieCamPos = new THREE.Vector3(3.15, 2.35, 6.35);
  const zombieTarget = new THREE.Vector3(0, 1.48, 0);
  const susterCamPos = new THREE.Vector3(2.85, 1.85, 5.4);
  const susterTarget = new THREE.Vector3(0, 0.72, -0.1);
  const alienCamPos = new THREE.Vector3(3.15, 2.6, 6.7);
  const alienTarget = new THREE.Vector3(0, 1.68, 0);
  const anjingCamPos = new THREE.Vector3(2.8, 1.65, 4.9);
  const anjingTarget = new THREE.Vector3(0, 0.72, 0.15);
  const kingkongCamPos = new THREE.Vector3(5.2, 3.8, 10.6);
  const kingkongTarget = new THREE.Vector3(0, 1.95, 0.1);
  const tuyulCamPos = new THREE.Vector3(2.3, 1.55, 4.4);
  const tuyulTarget = new THREE.Vector3(0, 0.88, 0);
  const maopCamPos = new THREE.Vector3(6.8, 4.4, 13.8);
  const maopTarget = new THREE.Vector3(0, 2.45, 0.15);
  const armadaCamPos = new THREE.Vector3(3.5, 16.5, 58.0);
  const armadaTarget = new THREE.Vector3(1.2, 6.2, 0.5);
  const ufoCamPos = new THREE.Vector3(4.8 * UFO_SCALE, 3.9 * UFO_SCALE, 8.2 * UFO_SCALE);
  const ufoTarget = new THREE.Vector3(0, 2.15 * UFO_SCALE, 0);
  const roketCamPos = new THREE.Vector3(7.6 * ROKET_SCALE, 4.8 * ROKET_SCALE, 12.8 * ROKET_SCALE);
  const roketTarget = new THREE.Vector3(0, 1.25 * ROKET_SCALE, -0.35 * ROKET_SCALE);
  const roketCockpitCamPos = new THREE.Vector3(1.55 * ROKET_SCALE, 2.08 * ROKET_SCALE, 2.15 * ROKET_SCALE);
  const roketCockpitTarget = new THREE.Vector3(0, 1.24 * ROKET_SCALE, -0.05 * ROKET_SCALE);
  const astronotCamPos = new THREE.Vector3(3.2 * ASTRONOT_SCALE, 2.45 * ASTRONOT_SCALE, 6.4 * ASTRONOT_SCALE);
  const astronotTarget = new THREE.Vector3(0, 1.55 * ASTRONOT_SCALE, 0);
  const robotCamPos = new THREE.Vector3(5.4 * ROBOT_SCALE, 4.5 * ROBOT_SCALE, 11.8 * ROBOT_SCALE);
  const robotTarget = new THREE.Vector3(0, 3.3 * ROBOT_SCALE, 0);
  const robotCockpitCamPos = new THREE.Vector3(1.1 * ROBOT_SCALE, 4.18 * ROBOT_SCALE, 3.05 * ROBOT_SCALE);
  const robotCockpitTarget = new THREE.Vector3(0, 3.92 * ROBOT_SCALE, 0.22 * ROBOT_SCALE);
  const senjataCamPos = new THREE.Vector3(1.2, 4.2, 16.4);
  const senjataTarget = new THREE.Vector3(0, 1.5, 0);
  const pistolCamPos = new THREE.Vector3(1.2, 1.55, 3.6);
  const pistolTarget = new THREE.Vector3(0.05, 1.05, 0);
  const ak47CamPos = new THREE.Vector3(1.8, 1.9, 5.4);
  const ak47Target = new THREE.Vector3(0.05, 1.15, 0);
  const sniperCamPos = new THREE.Vector3(2.2, 2.05, 6.8);
  const sniperTarget = new THREE.Vector3(0.1, 1.2, 0);
  const m14CamPos = new THREE.Vector3(1.9, 1.9, 5.8);
  const m14Target = new THREE.Vector3(0.1, 1.15, 0);
  const pisauCamPos = new THREE.Vector3(1.4, 1.55, 3.6);
  const pisauTarget = new THREE.Vector3(0.0, 1.05, 0);
  const tombakCamPos = new THREE.Vector3(2.6, 2.8, 7.6);
  const tombakTarget = new THREE.Vector3(0.0, 2.05, 0);
  const plasmaCamPos = new THREE.Vector3(1.8, 1.9, 5.6);
  const plasmaTarget = new THREE.Vector3(0.08, 1.15, 0);

  const getDefaultCameraView = (id: CharacterId): [THREE.Vector3, THREE.Vector3] => {
    if (id === 'all') return [trioCamPos, trioTarget];
    if (id === 'seram') return [seramCamPos, seramTarget];
    if (id === 'pocong') return [pocongCamPos, pocongTarget];
    if (id === 'kuntilanak') return [kuntilanakCamPos, kuntilanakTarget];
    if (id === 'zombie') return [zombieCamPos, zombieTarget];
    if (id === 'suster') return [susterCamPos, susterTarget];
    if (id === 'alien') return [alienCamPos, alienTarget];
    if (id === 'anjing') return [anjingCamPos, anjingTarget];
    if (id === 'kingkong') return [kingkongCamPos, kingkongTarget];
    if (id === 'tuyul') return [tuyulCamPos, tuyulTarget];
    if (id === 'maop') return [maopCamPos, maopTarget];
    if (id === 'armada') return [armadaCamPos, armadaTarget];
    if (id === 'ufo') return [ufoCamPos, ufoTarget];
    if (id === 'roket') {
      if (shipCameraMode === 'cockpit') {
        const yOff = (armadaGroupRef?.roketParts?.shipPivot.position.y ?? 0) * ROKET_SCALE;
        return [
          roketCockpitCamPos.clone().add(new THREE.Vector3(0, yOff, 0)),
          roketCockpitTarget.clone().add(new THREE.Vector3(0, yOff, 0)),
        ];
      }
      return [roketCamPos, roketTarget];
    }
    if (id === 'astronot') return [astronotCamPos, astronotTarget];
    if (id === 'robot') {
      if (shipCameraMode === 'cockpit') {
        const yOff = ((armadaGroupRef?.robotParts?.hipsGroup.position.y ?? 2.58) - 2.58) * ROBOT_SCALE;
        return [
          robotCockpitCamPos.clone().add(new THREE.Vector3(0, yOff, 0)),
          robotCockpitTarget.clone().add(new THREE.Vector3(0, yOff, 0)),
        ];
      }
      return [robotCamPos, robotTarget];
    }
    if (id === 'senjata') return [senjataCamPos, senjataTarget];
    if (id === 'pistol') return [pistolCamPos, pistolTarget];
    if (id === 'ak47') return [ak47CamPos, ak47Target];
    if (id === 'sniper') return [sniperCamPos, sniperTarget];
    if (id === 'm14') return [m14CamPos, m14Target];
    if (id === 'pisau') return [pisauCamPos, pisauTarget];
    if (id === 'tombak') return [tombakCamPos, tombakTarget];
    if (id === 'plasma') return [plasmaCamPos, plasmaTarget];
    if (id === 'zezen') return [zezenCamPos, zezenTarget];
    if (id === 'dekdun') return [dekdunCamPos, dekdunTarget];
    if (id === 'omyek') return [omyekCamPos, omyekTarget];
    if (id === 'budi') return [budiCamPos, budiTarget];
    if (id === 'nekdin') return [soloCamPos, soloTarget];
    if (id === 'cekdan') return [soloCamPos, soloTarget];
    if (id === 'walimah') return [soloCamPos, soloTarget];
    if (id === 'scoopy') return [scoopyCamPos, scoopyTarget];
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
  let shipBoarding: ShipBoardingState = 'hidden';
  let shipCameraMode: ShipCameraMode = 'exterior';
  let lastCockpitShipY = 0;
  let armadaGroupRef: ReturnType<typeof buildArmadaGroup> | null = null;
  const applyControlsNavMode = (id: CharacterId) => {
    controls.enablePan =
      id === 'all' || id === 'seram' || id === 'armada' || id === 'senjata';
    controls.minDistance =
      shipCameraMode === 'cockpit'
        ? id === 'roket'
          ? 0.9 * ROKET_SCALE
          : id === 'robot'
            ? 1.1 * ROBOT_SCALE
            : 2.6
        : 2.6;
    controls.maxDistance = 120.0;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
    controls.touches.ONE = THREE.TOUCH.ROTATE;
    controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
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
    timePalette0.hemiSky,
    timePalette0.hemiGround,
    timePalette0.hemiIntensity,
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(timePalette0.keyColor, timePalette0.keyIntensity);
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
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 2.6;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(timePalette0.fillColor, timePalette0.fillIntensity);
  fillLight.position.set(-5.2, 3.6, 3.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(timePalette0.rimColor, timePalette0.rimIntensity);
  rimLight.position.set(-2.5, 5.2, -5.8);
  scene.add(rimLight);

  // --- Floor & Grid (Clean Matte Studio Floor with Subtle Procedural Grain) ---
  const surfaceMaps = createProceduralSurfaceMaps(maxAniso);
  const floorGeo = new THREE.CircleGeometry(520, 72);
  const floorMat = new THREE.MeshStandardMaterial({
    color: timePalette0.floor,
    normalMap: surfaceMaps.floor.normalMap,
    normalScale: new THREE.Vector2(
      surfaceMaps.floor.normalScale,
      surfaceMaps.floor.normalScale,
    ),
    roughnessMap: surfaceMaps.floor.roughnessMap,
    roughness: 1.0,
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
      : initialCharacter === 'scoopy'
        ? 2.15
        : initialCharacter === 'zezen'
          ? 0.8
          : initialCharacter === 'dekdun'
            ? 0.86
            : initialCharacter === 'omyek'
              ? 1.18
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

  // --- GLSL Atmospheric Sky Dome & Lightweight Instanced Dust Motes ---
  const skyAtmosphere = createSkyAtmosphere();
  scene.add(skyAtmosphere.group);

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


  const matEyeWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.2, metalness: 0.0 }));
  const matPupil = trackMat(new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.1, metalness: 0.14 }));
  const matCatchlight = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const matMouthDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b1d22, roughness: 0.9, metalness: 0.0 }));
  const matMouthLip = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2c2c, roughness: 0.72, metalness: 0.0 }));
  const matTeeth = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.28, metalness: 0.0 }));
  const matTongue = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9666b, roughness: 0.56, metalness: 0.0 }));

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

  // Helper: stylize ERBEA Coffee Shop logo (/assets/erbea/erbea-logo.png)
  // into a crisp screen-printed voxel/animated chest graphic blended with fabric weave.
  function createStylizedErbeaLogoTexture(): THREE.CanvasTexture {
    const W = 512;
    const H = 208;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;

    const applyFabricWeaveAndEdge = () => {
      if (!ctx) return;
      const imgData = ctx.getImageData(0, 0, W, H);
      const d = imgData.data;
      for (let y = 0; y < H; y++) {
        const weaveRow = (y % 4 === 0) ? -10 : (y % 4 === 2) ? 6 : 0;
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          const a = d[i + 3];
          if (a < 80) {
            d[i + 3] = 0;
            continue;
          }
          // Crisp animated screen-print alpha edge
          d[i + 3] = 255;
          const weaveCol = ((x + y) % 6 === 0) ? -8 : 0;
          const mod = weaveRow + weaveCol;
          // Boost warm cream-beige & roasted coffee tones slightly for punchy cartoon readability
          let r = d[i];
          let g = d[i + 1];
          let b = d[i + 2];
          if (r > 130 && g > 110) {
            // Warm cream-latte letters & rocket
            r = Math.min(255, Math.round(r * 1.12 + mod));
            g = Math.min(255, Math.round(g * 1.09 + mod));
            b = Math.min(255, Math.round(b * 1.06 + mod));
          } else {
            // Rich roasted coffee bean contrast
            r = Math.min(255, Math.max(0, Math.round(r * 1.24 + mod * 0.6)));
            g = Math.min(255, Math.max(0, Math.round(g * 1.18 + mod * 0.6)));
            b = Math.min(255, Math.max(0, Math.round(b * 1.12 + mod * 0.6)));
          }
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    };

    const drawStylizedFallback = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#ddd0b4';
      ctx.font = '900 112px "Plus Jakarta Sans", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('E', 24, 88);
      // Rocket silhouette
      ctx.beginPath();
      ctx.moveTo(164, 14);
      ctx.quadraticCurveTo(204, 52, 198, 126);
      ctx.lineTo(130, 126);
      ctx.quadraticCurveTo(124, 52, 164, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(108, 108, 22, 26);
      ctx.fillRect(198, 108, 22, 26);
      // Coffee bean inside rocket
      ctx.fillStyle = '#6c422a';
      ctx.beginPath();
      ctx.ellipse(164, 78, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ddd0b4';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(160, 52);
      ctx.quadraticCurveTo(172, 78, 160, 104);
      ctx.stroke();
      ctx.fillStyle = '#ddd0b4';
      ctx.fillText('BEA', 228, 88);
      ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('COFFEE SHOP', 44, 174);
      applyFabricWeaveAndEdge();
      tex.needsUpdate = true;
    };

    drawStylizedFallback();

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!ctx) return;
      // Quantize gently onto a lower-res offscreen canvas so edges feel native to blocky voxel style
      const qW = 220;
      const qH = Math.round((img.height / img.width) * qW);
      const qCanvas = document.createElement('canvas');
      qCanvas.width = qW;
      qCanvas.height = qH;
      const qCtx = qCanvas.getContext('2d');
      if (qCtx) {
        qCtx.clearRect(0, 0, qW, qH);
        qCtx.drawImage(img, 0, 0, qW, qH);
      }

      ctx.clearRect(0, 0, W, H);
      const padX = 12;
      const drawW = W - padX * 2;
      const drawH = Math.round((qH / qW) * drawW);
      const drawY = Math.round((H - drawH) * 0.5);

      // Subtle dark animated print shadow offset beneath the stylized graphic
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = W;
      shadowCanvas.height = H;
      const sCtx = shadowCanvas.getContext('2d');
      if (sCtx) {
        sCtx.imageSmoothingEnabled = false;
        sCtx.drawImage(qCanvas, padX, drawY, drawW, drawH);
        sCtx.globalCompositeOperation = 'source-in';
        sCtx.fillStyle = '#130e0c';
        sCtx.fillRect(0, 0, W, H);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qCanvas, padX, drawY, drawW, drawH);
      applyFabricWeaveAndEdge();

      // Composite crisp dark drop-offset behind processed graphic
      const fgCanvas = document.createElement('canvas');
      fgCanvas.width = W;
      fgCanvas.height = H;
      const fCtx = fgCanvas.getContext('2d');
      if (fCtx) {
        fCtx.drawImage(canvas, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = 0.72;
        ctx.drawImage(shadowCanvas, 4, 4);
        ctx.globalAlpha = 1.0;
        ctx.drawImage(fgCanvas, 0, 0);
      }

      tex.needsUpdate = true;
    };
    img.src = '/assets/erbea/erbea-logo.png';

    return trackTex(tex);
  }

  // Helper: stylize ERBEA astronaut/rocket back artwork (/assets/erbea/erbea-astronaut.png)
  // Auto-crops margins, removes white/empty background cleanly, applies subtle voxel quantization
  // and fabric weave so the artwork is printed directly onto Bayu's espresso-charcoal shirt back.
  function createStylizedErbeaBackTexture(): THREE.CanvasTexture {
    const W = 512;
    const H = 640;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;

    const applyBackWeave = () => {
      if (!ctx) return;
      const imgData = ctx.getImageData(0, 0, W, H);
      const d = imgData.data;
      for (let y = 0; y < H; y++) {
        const weaveRow = (y % 4 === 0) ? -9 : (y % 4 === 2) ? 5 : 0;
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          const a = d[i + 3];
          if (a < 88) {
            d[i + 3] = 0;
            continue;
          }
          d[i + 3] = 255;
          const weaveCol = ((x + y) % 6 === 0) ? -7 : 0;
          const mod = weaveRow + weaveCol;
          let r = d[i];
          let g = d[i + 1];
          let b = d[i + 2];
          if (r > 130 && g > 110) {
            // Warm beige/cream outlines, text & coffee-rocket accents pop crisply on dark shirt
            r = Math.min(255, Math.round(r * 1.1 + mod));
            g = Math.min(255, Math.round(g * 1.08 + mod));
            b = Math.min(255, Math.round(b * 1.05 + mod));
          } else if (r < 52 && g < 52 && b < 52) {
            // Lift pure-black suit/rocket fill slightly so it reads as rich screen-print ink
            r = Math.min(255, Math.max(12, Math.round(r * 0.8 + 16 + mod * 0.4)));
            g = Math.min(255, Math.max(10, Math.round(g * 0.8 + 13 + mod * 0.4)));
            b = Math.min(255, Math.max(9, Math.round(b * 0.8 + 12 + mod * 0.4)));
          } else {
            r = Math.min(255, Math.max(0, Math.round(r * 1.14 + mod * 0.6)));
            g = Math.min(255, Math.max(0, Math.round(g * 1.1 + mod * 0.6)));
            b = Math.min(255, Math.max(0, Math.round(b * 1.06 + mod * 0.6)));
          }
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    };

    const drawBackFallback = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      // Stylized rocket + helmet silhouette fallback while image loads
      ctx.strokeStyle = '#c8b89b';
      ctx.lineWidth = 10;
      ctx.fillStyle = '#141110';
      ctx.beginPath();
      ctx.ellipse(256, 365, 170, 56, 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(285, 170, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ddd0b4';
      ctx.font = '900 84px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ERBEA', 256, 520);
      ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('COFFEE SHOP', 256, 582);
      applyBackWeave();
      tex.needsUpdate = true;
    };

    drawBackFallback();

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!ctx) return;
      // Scan at manageable width to strip pure-white background & auto-crop margins cleanly
      const scanW = 420;
      const scanH = Math.max(1, Math.round((img.height / img.width) * scanW));
      const sCanvas = document.createElement('canvas');
      sCanvas.width = scanW;
      sCanvas.height = scanH;
      const sCtx = sCanvas.getContext('2d');
      if (!sCtx) return;
      sCtx.clearRect(0, 0, scanW, scanH);
      sCtx.drawImage(img, 0, 0, scanW, scanH);

      const sData = sCtx.getImageData(0, 0, scanW, scanH);
      const sd = sData.data;
      let minX = scanW;
      let minY = scanH;
      let maxX = 0;
      let maxY = 0;
      for (let y = 0; y < scanH; y++) {
        for (let x = 0; x < scanW; x++) {
          const i = (y * scanW + x) * 4;
          const r = sd[i];
          const g = sd[i + 1];
          const b = sd[i + 2];
          const a = sd[i + 3];
          // Remove transparent pixels and solid near-white background cleanly
          if (a < 80 || (r > 236 && g > 236 && b > 236)) {
            sd[i + 3] = 0;
            continue;
          }
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
      sCtx.putImageData(sData, 0, 0);

      if (maxX <= minX || maxY <= minY) return;
      const padCrop = 4;
      const cx = Math.max(0, minX - padCrop);
      const cy = Math.max(0, minY - padCrop);
      const cw = Math.min(scanW - cx, maxX - minX + 1 + padCrop * 2);
      const ch = Math.min(scanH - cy, maxY - minY + 1 + padCrop * 2);

      // Gentle voxel quantization matching Bayu's front chest print
      const qW = 240;
      const qH = Math.max(1, Math.round((ch / cw) * qW));
      const qCanvas = document.createElement('canvas');
      qCanvas.width = qW;
      qCanvas.height = qH;
      const qCtx = qCanvas.getContext('2d');
      if (qCtx) {
        qCtx.clearRect(0, 0, qW, qH);
        qCtx.drawImage(sCanvas, cx, cy, cw, ch, 0, 0, qW, qH);
      }

      const margin = 14;
      const scale = Math.min((W - margin * 2) / qW, (H - margin * 2) / qH);
      const drawW = Math.round(qW * scale);
      const drawH = Math.round(qH * scale);
      const drawX = Math.round((W - drawW) * 0.5);
      const drawY = Math.round((H - drawH) * 0.5);

      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = W;
      shadowCanvas.height = H;
      const shCtx = shadowCanvas.getContext('2d');
      if (shCtx) {
        shCtx.imageSmoothingEnabled = false;
        shCtx.drawImage(qCanvas, drawX, drawY, drawW, drawH);
        shCtx.globalCompositeOperation = 'source-in';
        shCtx.fillStyle = '#120d0b';
        shCtx.fillRect(0, 0, W, H);
      }

      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qCanvas, drawX, drawY, drawW, drawH);
      applyBackWeave();

      const fgCanvas = document.createElement('canvas');
      fgCanvas.width = W;
      fgCanvas.height = H;
      const fCtx = fgCanvas.getContext('2d');
      if (fCtx) {
        fCtx.drawImage(canvas, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = 0.68;
        ctx.drawImage(shadowCanvas, 3, 3);
        ctx.globalAlpha = 1.0;
        ctx.drawImage(fgCanvas, 0, 0);
      }

      tex.needsUpdate = true;
    };
    img.src = '/assets/erbea/erbea-astronaut.png';

    return trackTex(tex);
  }

  // =========================================================================
  // KARAKTER 1: BAYU (Ayah Zezen — kaos oversize espresso-charcoal ERBEA Coffee Shop)
  // =========================================================================
  function buildBayu(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Bayu';
    scene.add(root);

    const contactShadow = makeContactShadow();

    const erbeaLogoTex = createStylizedErbeaLogoTexture();
    const erbeaBackTex = createStylizedErbeaBackTexture();

    const smoothParts = buildSmoothBayuRigParts({
      root,
      trackGeo,
      trackMat,
      surfaceMaps,
      erbeaLogoTex,
      erbeaBackTex,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: 'bayu',
      root,
      contactShadow,
      ...smoothParts,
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
      targetY: 0,
      targetZ: 0,
      targetRotY: 0.14,
    };
  }

  // =========================================================================
  // KARAKTER 2: RISMA (hijab sandstone, gamis dusty terracotta, sneakers senada)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildRisma(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Risma';
    scene.add(root);

    const contactShadow = makeContactShadow();

    const smoothParts = buildSmoothRismaRigParts({
      root,
      trackGeo,
      trackMat,
      surfaceMaps,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: 'risma',
      root,
      contactShadow,
      ...smoothParts,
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
      targetY: 0,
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

    const smoothParts = buildSmoothZezenRigParts({
      root,
      trackGeo,
      trackMat,
      surfaceMaps,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: 'zezen',
      root,
      contactShadow,
      ...smoothParts,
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
      targetY: 0,
      targetZ: 0.22,
      targetRotY: 0,
    };
  }

  // =========================================================================
  // KARAKTER 4: DEK DUN (anak 8 tahun — agak kurus, sedikit lebih tinggi dari
  // Zezen, baju hijau belang, celana pendek, rambut punk rapi, sandal hijau terbalik)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildDekDun(): CharacterRig {
    const root = new THREE.Group();
    root.name = "DekDun";
    scene.add(root);

    const contactShadow = makeContactShadow();

    const smoothParts = buildSmoothDekDunRigParts({
      root,
      trackGeo,
      trackMat,
      trackTex,
      surfaceMaps,
      maxAniso,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: "dekdun",
      root,
      contactShadow,
      ...smoothParts,
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(2.2, 4.0),
      blinkElapsed: -1,
      blinkDoublePending: false,
      blinkAmount: 0,
      lookTimer: THREE.MathUtils.randFloat(1.5, 3.0),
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
      walkPhase: Math.PI * 1.15,
      wavePhase: Math.PI * 0.85,
      phaseOffset: 4.4,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 0.12,
      targetRotY: 0,
    };
  }

  // =========================================================================
  // KARAKTER 5: OM YEK (paman Zezen — badan tegap tinggi, Jaksel overshirt
  // oversized, inner tee krem, tote bag kanvas, kacamata hitam di kerah,
  // rambut Oppa Korea comma-part, sneakers chunky)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildOmYek(): CharacterRig {
    const root = new THREE.Group();
    root.name = "OmYek";
    scene.add(root);

    const contactShadow = makeContactShadow();

    const smoothParts = buildSmoothOmYekRigParts({
      root,
      trackGeo,
      trackMat,
      trackTex,
      surfaceMaps,
      maxAniso,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: "omyek",
      root,
      contactShadow,
      ...smoothParts,
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(2.4, 4.4),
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
      walkPhase: Math.PI * 0.5,
      wavePhase: Math.PI * 0.4,
      phaseOffset: 2.3,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      targetRotY: 0,
    };
  }

  // =========================================================================
  // KARAKTER 6: BUDI (Ustad Aceh — kemeja koko latte berkancing shanghai,
  // kopiah beludru list emas, songket Aceh motif pintu Aceh, jam tangan kulit,
  // selop kulit cokelat berujung melengkung)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildBudi(): CharacterRig {
    const root = new THREE.Group();
    root.name = "Character_Budi";
    scene.add(root);

    const contactShadow = makeContactShadow();

    const smoothParts = buildSmoothBudiRigParts({
      root,
      trackGeo,
      trackMat,
      trackTex,
      surfaceMaps,
      maxAniso,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: "budi",
      root,
      contactShadow,
      ...smoothParts,
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(2.8, 4.8),
      blinkElapsed: -1,
      blinkDoublePending: false,
      blinkAmount: 0,
      lookTimer: THREE.MathUtils.randFloat(2.0, 4.0),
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
      walkPhase: 2.1,
      wavePhase: 0.7,
      phaseOffset: 4.9,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      targetRotY: 0,
    };
  }

  // =========================================================================
  // KARAKTER 7: NEK DIN (Kakek ramah bersinglet katun rajut putih tulang,
  // sarung tenun kotak-kotak klasik, kacamata baca vintage bulat, rambut uban
  // tapal kuda, kumis lebat halus, selop kulit cokelat tua)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildNekDin(): CharacterRig {
    const root = new THREE.Group();
    root.name = "Character_NekDin";
    scene.add(root);

    const contactShadow = makeContactShadow();

    const smoothParts = buildSmoothNekDinRigParts({
      root,
      trackGeo,
      trackMat,
      trackTex,
      surfaceMaps,
      maxAniso,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: "nekdin",
      root,
      contactShadow,
      ...smoothParts,
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(2.8, 5.0),
      blinkElapsed: -1,
      blinkDoublePending: false,
      blinkAmount: 0,
      lookTimer: THREE.MathUtils.randFloat(2.2, 4.2),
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
      walkPhase: 1.4,
      wavePhase: 0.9,
      phaseOffset: 5.6,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      targetRotY: 0,
    };
  }

  // =========================================================================
  // KARAKTER 8: CEK DAN (Atlet sepak bola berbadan atletis, jersey sporty merah-putih
  // no 10 RAMADAN di dada & punggung, celana cargo santai berkantung, sneakers
  // lari putih, jam tangan sporty, rambut cepak bervolume)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildCekDan(): CharacterRig {
    const root = new THREE.Group();
    root.name = "Character_CekDan";
    scene.add(root);

    const contactShadow = makeContactShadow();

    const smoothParts = buildSmoothCekDanRigParts({
      root,
      trackGeo,
      trackMat,
      trackTex,
      surfaceMaps,
      maxAniso,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: "cekdan",
      root,
      contactShadow,
      ...smoothParts,
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(2.3, 4.1),
      blinkElapsed: -1,
      blinkDoublePending: false,
      blinkAmount: 0,
      lookTimer: THREE.MathUtils.randFloat(1.7, 3.3),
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
      walkPhase: 0.7,
      wavePhase: 0.3,
      phaseOffset: 6.4,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      targetRotY: 0,
    };
  }

  // =========================================================================
  // KARAKTER 9: WA LIMAH (Nenek anggun berkebaya kutubaru maroon dengan renda
  // keemasan, kancing bros kuningan, selendang krem tersampir di pundak kiri,
  // kain jarik batik sogan solo, kacamata baca emas, rambut sanggul uban dengan
  // tusuk konde emas, selop tradisional beludru)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildWaLimah(): CharacterRig {
    const root = new THREE.Group();
    root.name = "Character_WaLimah";
    scene.add(root);

    const contactShadow = makeContactShadow();

    const smoothParts = buildSmoothWaLimahRigParts({
      root,
      trackGeo,
      trackMat,
      trackTex,
      surfaceMaps,
      maxAniso,
      blushOpacity: EXPRESSION_PRESETS.normal.blushOpacity,
      sharedFaceMats: {
        eyeWhite: matEyeWhite,
        pupil: matPupil,
        catchlight: matCatchlight,
        mouthDark: matMouthDark,
        mouthLip: matMouthLip,
        teeth: matTeeth,
        tongue: matTongue,
      },
    });

    return {
      id: "walimah",
      root,
      contactShadow,
      ...smoothParts,
      faceState: { ...EXPRESSION_PRESETS.normal },
      nextBlinkTimer: THREE.MathUtils.randFloat(2.8, 4.8),
      blinkElapsed: -1,
      blinkDoublePending: false,
      blinkAmount: 0,
      lookTimer: THREE.MathUtils.randFloat(2.1, 4.0),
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
      walkPhase: 1.9,
      wavePhase: 1.1,
      phaseOffset: 7.2,
      happyImpulse: 0,
      surpriseImpulse: 0,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      targetRotY: 0,
    };
  }


  const bayu = buildBayu();
  const risma = buildRisma();
  const zezen = buildZezen();
  const dekdun = buildDekDun();
  const omyek = buildOmYek();
  const budi = buildBudi();
  const nekdin = buildNekDin();
  const cekdan = buildCekDan();
  const walimah = buildWaLimah();
  const scoopy = buildScoopyProp(scene, contactTex, maxAniso, palette0.shadowOpacity);
  const horrorGroup = buildHorrorGroup(scene, contactTex, maxAniso, palette0.shadowOpacity, surfaceMaps);
  const setHorrorVisible = (rig: HorrorRig, visible: boolean) => {
    rig.root.visible = visible;
    rig.contactShadow.visible = visible;
  };
  const hideAllHorror = () => {
    horrorGroup.rigs.forEach((hr) => setHorrorVisible(hr, false));
  };
  const layoutHorrorGroup = (snap: boolean) => {
    const spots: Record<HorrorRig['id'], [number, number, number]> = {
      pocong: [-7.5, 1.35, 0.30],
      kuntilanak: [-5.9, -0.65, 0.24],
      kingkong: [-3.3, -1.75, 0.16],
      maop: [-0.2, -2.55, 0.0],
      suster: [-2.35, 1.95, 0.12],
      tuyul: [0.15, 2.35, 0.04],
      zombie: [2.55, 1.55, -0.12],
      alien: [3.5, -1.55, -0.18],
      anjing: [5.45, 1.75, -0.26],
    };
    horrorGroup.rigs.forEach((hr) => {
      const [tx, tz, tr] = spots[hr.id];
      setHorrorVisible(hr, true);
      hr.targetX = tx;
      hr.targetZ = tz;
      hr.targetRotY = tr;
      if (snap) {
        hr.root.position.set(tx, 0, tz);
        hr.root.rotation.y = tr;
        hr.contactShadow.position.set(tx, 0.012, tz);
      }
    });
  };
  hideAllHorror();
  const armadaGroup = buildArmadaGroup(scene, contactTex, maxAniso, palette0.shadowOpacity);
  armadaGroupRef = armadaGroup;
  const setArmadaVisible = (rig: ArmadaRig, visible: boolean) => {
    rig.root.visible = visible;
    rig.contactShadow.visible = visible;
  };
  const hideAllArmada = () => {
    armadaGroup.rigs.forEach((ar) => setArmadaVisible(ar, false));
  };
  const layoutArmadaGroup = (snap: boolean) => {
    const spots: Record<ArmadaRig['id'], [number, number, number]> = {
      ufo: [-16.5, -1.5, 0.28],
      roket: [21.5, -4.5, -0.44],
      astronot: [0.2, 6.2, -0.06],
      robot: [-0.8, -5.0, 0.06],
    };
    armadaGroup.rigs.forEach((ar) => {
      const [tx, tz, tr] = spots[ar.id];
      setArmadaVisible(ar, true);
      ar.targetX = tx;
      ar.targetZ = tz;
      ar.targetRotY = tr;
      if (snap) {
        ar.root.position.set(tx, 0, tz);
        ar.root.rotation.y = tr;
        ar.contactShadow.position.set(tx, 0.012, tz);
      }
    });
    // Include Scoopy inside Kelompok Armada showcase!
    scoopy.root.visible = true;
    scoopy.targetX = -10.2; scoopy.targetZ = 6.4; scoopy.targetRotY = 0.58;
    if (snap) {
      scoopy.root.position.set(-10.2, 0, 6.4);
      scoopy.root.rotation.y = 0.58;
    }
  };
  hideAllArmada();
  const senjataGroup = buildSenjataGroup(scene, contactTex, maxAniso, palette0.shadowOpacity);
  const setSenjataVisible = (rig: SenjataRig, visible: boolean) => {
    rig.root.visible = visible;
    rig.contactShadow.visible = visible;
  };
  const hideAllSenjata = () => {
    senjataGroup.rigs.forEach((sr) => setSenjataVisible(sr, false));
  };
  const layoutSenjataGroup = (snap: boolean) => {
    const spots: Record<SenjataRig['id'], [number, number, number]> = {
      // Back row (long rifles & polearm)
      sniper: [-4.4, -1.5, 0.08],
      tombak: [0.0, -1.8, 0.0],
      m14: [4.2, -1.45, -0.08],
      // Front row (sidearm, AK-47, plasma, combat knife)
      pistol: [-5.1, 1.5, 0.16],
      ak47: [-1.85, 1.45, 0.06],
      plasma: [2.15, 1.45, -0.06],
      pisau: [5.35, 1.55, -0.18],
    };
    senjataGroup.rigs.forEach((sr) => {
      const [tx, tz, tr] = spots[sr.id];
      setSenjataVisible(sr, true);
      sr.targetX = tx;
      sr.targetZ = tz;
      sr.targetRotY = tr;
      if (snap) {
        sr.root.position.set(tx, 0, tz);
        sr.root.rotation.y = tr;
        sr.contactShadow.position.set(tx, 0.012, tz);
      }
    });
  };
  hideAllSenjata();
  const rigs: CharacterRig[] = [bayu, risma, zezen, dekdun, omyek, budi, nekdin, cekdan, walimah];
  rigs.forEach(normalizeCharacterRig);

  const createVoxelClouds = (): THREE.Group => {
    const cg = new THREE.Group();
    cg.name = 'VoxelClouds';
    scene.add(cg);

    const matCloud = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
    });
    trackMat(matCloud);

    const cloudConfigs = [
      { x: -90, y: 56, z: 40, s: 1.3 },
      { x: -30, y: 64, z: -20, s: 1.5 },
      { x: 40, y: 60, z: 80, s: 1.2 },
      { x: 100, y: 68, z: -50, s: 1.6 },
      { x: -140, y: 54, z: 90, s: 1.1 },
      { x: 15, y: 70, z: 20, s: 1.4 },
      { x: 160, y: 62, z: 60, s: 1.3 },
      { x: -60, y: 72, z: -90, s: 1.5 },
    ];

    cloudConfigs.forEach((cfg) => {
      const cloud = new THREE.Group();
      cloud.position.set(cfg.x, cfg.y, cfg.z);
      cloud.scale.setScalar(cfg.s);
      cg.add(cloud);

      const m1 = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(10, 3.2, 7, 2, 0.4)), matCloud);
      cloud.add(m1);
      const m2 = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(7, 2.8, 6, 2, 0.4)), matCloud);
      m2.position.set(3.5, 1.2, 0.8);
      cloud.add(m2);
      const m3 = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(6, 2.4, 5, 2, 0.35)), matCloud);
      m3.position.set(-3.2, 0.8, -0.6);
      cloud.add(m3);
      const m4 = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(4.5, 2.0, 4, 2, 0.3)), matCloud);
      m4.position.set(1.0, 2.1, -0.4);
      cloud.add(m4);
    });

    return cg;
  };
  const cloudsGroup = createVoxelClouds();

  let currentShadowMode: 'small' | 'medium' | 'large' = 'small';
  const updateShadowBounds = (mode: 'small' | 'medium' | 'large') => {
    currentShadowMode = mode;
    if (mode === 'large') {
      keyLight.target.position.set(0, 6, 0);
      keyLight.shadow.camera.near = 5;
      keyLight.shadow.camera.far = 160;
      keyLight.shadow.camera.left = -48;
      keyLight.shadow.camera.right = 48;
      keyLight.shadow.camera.top = 48;
      keyLight.shadow.camera.bottom = -48;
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
    setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'risma') {
    risma.root.position.set(0, 0, 0); risma.root.rotation.y = 0; risma.targetX = 0; risma.targetZ = 0; risma.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'zezen') {
    zezen.root.position.set(0, 0, 0); zezen.root.rotation.y = 0; zezen.targetX = 0; zezen.targetZ = 0; zezen.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'dekdun') {
    dekdun.root.position.set(0, 0, 0); dekdun.root.rotation.y = 0; dekdun.targetX = 0; dekdun.targetZ = 0; dekdun.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'omyek') {
    omyek.root.position.set(0, 0, 0); omyek.root.rotation.y = 0; omyek.targetX = 0; omyek.targetZ = 0; omyek.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'budi') {
    budi.root.position.set(0, 0, 0); budi.root.rotation.y = 0; budi.targetX = 0; budi.targetZ = 0; budi.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'nekdin') {
    nekdin.root.position.set(0, 0, 0); nekdin.root.rotation.y = 0; nekdin.targetX = 0; nekdin.targetZ = 0; nekdin.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'cekdan') {
    cekdan.root.position.set(0, 0, 0); cekdan.root.rotation.y = 0; cekdan.targetX = 0; cekdan.targetZ = 0; cekdan.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'walimah') {
    walimah.root.position.set(0, 0, 0); walimah.root.rotation.y = 0; walimah.targetX = 0; walimah.targetZ = 0; walimah.targetRotY = 0;
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false);
    scoopy.root.visible = false;
  } else if (initialCharacter === 'scoopy') {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = true;
    scoopy.root.position.set(0, 0, 0); scoopy.root.rotation.y = 0.56;
    scoopy.targetX = 0; scoopy.targetZ = 0; scoopy.targetRotY = 0.56;
  } else if (isHorrorView(initialCharacter)) {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
    if (initialCharacter === 'seram') {
      layoutHorrorGroup(true);
      updateShadowBounds('medium');
    } else if (isHorrorCharacterId(initialCharacter)) {
      const hr = horrorGroup.byId[initialCharacter];
      setHorrorVisible(hr, true);
      hr.root.position.set(0, 0, 0);
      hr.root.rotation.y = 0;
      hr.targetX = 0; hr.targetZ = 0; hr.targetRotY = 0;
      updateShadowBounds('small');
    }
  } else if (isArmadaView(initialCharacter)) {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
    if (initialCharacter === 'armada') {
      layoutArmadaGroup(true);
      updateShadowBounds('medium');
    } else if (isArmadaId(initialCharacter)) {
      const ar = armadaGroup.byId[initialCharacter];
      setArmadaVisible(ar, true);
      ar.root.position.set(0, 0, 0);
      ar.root.rotation.y = 0;
      ar.targetX = 0; ar.targetZ = 0; ar.targetRotY = 0;
      updateShadowBounds('medium');
    }
  } else if (isSenjataView(initialCharacter)) {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
    if (initialCharacter === 'senjata') {
      layoutSenjataGroup(true);
      updateShadowBounds('medium');
    } else if (isSenjataId(initialCharacter)) {
      const sr = senjataGroup.byId[initialCharacter];
      setSenjataVisible(sr, true);
      sr.root.position.set(0, 0, 0);
      sr.root.rotation.y = 0;
      sr.targetX = 0; sr.targetZ = 0; sr.targetRotY = 0;
      updateShadowBounds('small');
    }
  } else {
    const gy = 0;
    bayu.root.position.set(-6.5, gy, 1.45); bayu.root.rotation.y = 0.14; bayu.targetX = -6.5; bayu.targetZ = 1.45; bayu.targetRotY = 0.14;
    zezen.root.position.set(-5.25, gy, 1.98); zezen.root.rotation.y = 0.06; zezen.targetX = -5.25; zezen.targetZ = 1.98; zezen.targetRotY = 0.06;
    budi.root.position.set(-3.95, gy, 1.30); budi.root.rotation.y = 0.04; budi.targetX = -3.95; budi.targetZ = 1.30; budi.targetRotY = 0.04;
    omyek.root.position.set(-2.55, gy, 1.25); omyek.root.rotation.y = -0.01; omyek.targetX = -2.55; omyek.targetZ = 1.25; omyek.targetRotY = -0.01;
    dekdun.root.position.set(-1.25, gy, 1.88); dekdun.root.rotation.y = -0.05; dekdun.targetX = -1.25; dekdun.targetZ = 1.88; dekdun.targetRotY = -0.05;
    risma.root.position.set(-0.05, gy, 1.45); risma.root.rotation.y = -0.14; risma.targetX = -0.05; risma.targetZ = 1.45; risma.targetRotY = -0.14;
    nekdin.root.position.set(1.25, gy, 1.40); nekdin.root.rotation.y = -0.18; nekdin.targetX = 1.25; nekdin.targetZ = 1.40; nekdin.targetRotY = -0.18;
    cekdan.root.position.set(2.55, gy, 1.48); cekdan.root.rotation.y = -0.22; cekdan.targetX = 2.55; cekdan.targetZ = 1.48; cekdan.targetRotY = -0.22;
    walimah.root.position.set(3.80, gy, 1.44); walimah.root.rotation.y = -0.25; walimah.targetX = 3.80; walimah.targetZ = 1.44; walimah.targetRotY = -0.25;
    scoopy.root.visible = true;
    scoopy.root.position.set(-8.8, gy, 1.2); scoopy.root.rotation.y = 0.72;
    scoopy.targetX = -8.8; scoopy.targetZ = 1.2; scoopy.targetRotY = 0.72;
    updateShadowBounds('medium');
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
  const speakerOrder: ('bayu' | 'zezen' | 'budi' | 'nekdin' | 'cekdan' | 'walimah' | 'omyek' | 'dekdun' | 'risma')[] = ['bayu', 'zezen', 'budi', 'nekdin', 'cekdan', 'walimah', 'omyek', 'dekdun', 'risma'];
  let activeSpeaker: 'bayu' | 'risma' | 'zezen' | 'dekdun' | 'omyek' | 'budi' | 'nekdin' | 'cekdan' | 'walimah' = 'bayu';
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
  let latestWSiang = 1;
  let latestWSore = 0;
  let latestWMalam = 0;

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

    const shadowDist = currentShadowMode === 'medium' ? 52.0 : 11.5;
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
    latestWSiang = wSiang;
    latestWSore = wSore;
    latestWMalam = wMalam;
    colorGrading.updateAtmosphere(wSiang, wSore, wMalam);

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
    horrorGroup.rigs.forEach((hr) => {
      (hr.contactShadow.material as THREE.MeshBasicMaterial).opacity = damp(
        (hr.contactShadow.material as THREE.MeshBasicMaterial).opacity,
        targetShadowOpacity,
        6.5,
        dt,
      );
    });
    armadaGroup.rigs.forEach((ar) => {
      (ar.contactShadow.material as THREE.MeshBasicMaterial).opacity = damp(
        (ar.contactShadow.material as THREE.MeshBasicMaterial).opacity,
        targetShadowOpacity,
        6.5,
        dt,
      );
    });
    senjataGroup.rigs.forEach((sr) => {
      (sr.contactShadow.material as THREE.MeshBasicMaterial).opacity = damp(
        (sr.contactShadow.material as THREE.MeshBasicMaterial).opacity,
        targetShadowOpacity,
        6.5,
        dt,
      );
    });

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

    const fog = scene.fog as THREE.Fog;
    const groupView =
      activeCharacter === 'all' ||
      activeCharacter === 'seram' ||
      activeCharacter === 'armada' ||
      activeCharacter === 'senjata';
    const targetFogNear = groupView ? 48 : 28;
    const targetFogFar = groupView ? 128 : 72;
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

  const syncShipPassengers = (snap: boolean) => {
    const roketParts = armadaGroup.roketParts;
    const robotParts = armadaGroup.robotParts;
    if (activeCharacter === 'roket' && shipBoarding === 'inside' && roketParts) {
      if (bayu.root.parent !== roketParts.shipPivot) {
        roketParts.shipPivot.add(bayu.root);
      }
      if (zezen.root.parent !== roketParts.shipPivot) {
        roketParts.shipPivot.add(zezen.root);
      }
      const roketCrewLocalScale = 1 / ROKET_SCALE;
      bayu.root.visible = true;
      bayu.contactShadow.visible = false;
      bayu.root.scale.setScalar(roketCrewLocalScale);
      bayu.root.position.set(0, 0.307, 0.46);
      bayu.root.rotation.set(0, 0, 0);

      zezen.root.visible = true;
      zezen.contactShadow.visible = false;
      zezen.root.scale.setScalar(roketCrewLocalScale);
      zezen.root.position.set(0, 0.568, -0.74);
      zezen.root.rotation.set(0, 0, 0);
      return;
    }

    if (activeCharacter === 'robot' && shipBoarding === 'inside' && robotParts) {
      if (bayu.root.parent !== scene) scene.add(bayu.root);
      if (zezen.root.parent !== scene) scene.add(zezen.root);
      bayu.root.scale.setScalar(1);
      zezen.root.scale.setScalar(1);
      setRigVisible(bayu, false);
      setRigVisible(zezen, false);

      if (dekdun.root.parent !== robotParts.spineGroup) {
        robotParts.spineGroup.add(dekdun.root);
      }
      if (omyek.root.parent !== robotParts.spineGroup) {
        robotParts.spineGroup.add(omyek.root);
      }
      const robotCrewLocalScale = 1 / ROBOT_SCALE;
      dekdun.root.visible = true;
      dekdun.contactShadow.visible = false;
      dekdun.root.scale.setScalar(robotCrewLocalScale);
      dekdun.root.position.set(-0.38, 0.33, 0.24);
      dekdun.root.rotation.set(0, 0, 0);

      omyek.root.visible = true;
      omyek.contactShadow.visible = false;
      omyek.root.scale.setScalar(robotCrewLocalScale);
      omyek.root.position.set(0.38, 0.16, 0.24);
      omyek.root.rotation.set(0, 0, 0);
      return;
    }

    if (bayu.root.parent !== scene) scene.add(bayu.root);
    if (zezen.root.parent !== scene) scene.add(zezen.root);
    if (dekdun.root.parent !== scene) scene.add(dekdun.root);
    if (omyek.root.parent !== scene) scene.add(omyek.root);
    bayu.root.scale.setScalar(1);
    zezen.root.scale.setScalar(1);
    dekdun.root.scale.setScalar(1);
    omyek.root.scale.setScalar(1);
    bayu.root.rotation.x = 0;
    bayu.root.rotation.z = 0;
    zezen.root.rotation.x = 0;
    zezen.root.rotation.z = 0;
    dekdun.root.rotation.x = 0;
    dekdun.root.rotation.z = 0;
    omyek.root.rotation.x = 0;
    omyek.root.rotation.z = 0;

    if (activeCharacter === 'roket' && shipBoarding === 'outside') {
      bayu.targetX = -4.8;
      bayu.targetZ = 6.2;
      bayu.targetRotY = 0.32;
      zezen.targetX = -3.3;
      zezen.targetZ = 6.7;
      zezen.targetRotY = 0.16;
      if (snap) {
        bayu.root.position.set(bayu.targetX, 0, bayu.targetZ);
        bayu.root.rotation.y = bayu.targetRotY;
        zezen.root.position.set(zezen.targetX, 0, zezen.targetZ);
        zezen.root.rotation.y = zezen.targetRotY;
      }
      setRigVisible(bayu, true);
      setRigVisible(zezen, true);
    } else if (activeCharacter === 'robot' && shipBoarding === 'outside') {
      dekdun.targetX = -5.2;
      dekdun.targetZ = 5.2;
      dekdun.targetRotY = 0.28;
      omyek.targetX = -3.5;
      omyek.targetZ = 5.8;
      omyek.targetRotY = 0.14;
      if (snap) {
        dekdun.root.position.set(dekdun.targetX, 0, dekdun.targetZ);
        dekdun.root.rotation.y = dekdun.targetRotY;
        omyek.root.position.set(omyek.targetX, 0, omyek.targetZ);
        omyek.root.rotation.y = omyek.targetRotY;
      }
      setRigVisible(dekdun, true);
      setRigVisible(omyek, true);
    }
  };

  const updateRig = (rig: CharacterRig, dt: number, rigTalking: boolean, seated = false) => {
    const t = elapsedTime + rig.phaseOffset;

    if (!seated) {
      // Smooth horizontal layout shift
      rig.root.position.x = damp(rig.root.position.x, rig.targetX, 7.0, dt);
      rig.root.position.z = damp(rig.root.position.z, rig.targetZ, 7.0, dt);
      rig.root.rotation.y = damp(rig.root.rotation.y, rig.targetRotY, 7.0, dt);
    }

    // Decay expression impulses
    rig.happyImpulse = damp(rig.happyImpulse, 0, 5.0, dt);
    rig.surpriseImpulse = damp(rig.surpriseImpulse, 0, 7.0, dt);

    // Pose weights
    rig.wWalk = damp(rig.wWalk, currentPose === 'walk' ? 1 : 0, 7.5, dt);
    rig.wWave = damp(rig.wWave, currentPose === 'wave' ? 1 : 0, 7.5, dt);
    const wIdle = Math.max(0, 1 - rig.wWalk - rig.wWave);

    rig.walkPhase += dt * (rig.id === 'zezen' ? 7.4 : rig.id === 'dekdun' ? 7.05 : rig.id === 'risma' ? 6.75 : rig.id === 'omyek' ? 5.9 : rig.id === 'walimah' ? 5.65 : 6.4);
    rig.wavePhase += dt * (rig.id === 'zezen' ? 8.4 : rig.id === 'dekdun' ? 8.1 : rig.id === 'risma' ? 7.6 : rig.id === 'omyek' ? 6.6 : rig.id === 'walimah' ? 6.5 : 7.2);

    const breath = Math.sin(t * (rig.id === 'zezen' ? 2.75 : rig.id === 'dekdun' ? 2.55 : rig.id === 'risma' ? 2.3 : rig.id === 'omyek' ? 1.85 : rig.id === 'walimah' ? 1.95 : 2.15));
    const breathSlow = Math.sin(t * (rig.id === 'zezen' ? 1.3 : rig.id === 'dekdun' ? 1.24 : rig.id === 'risma' ? 1.15 : rig.id === 'omyek' ? 0.92 : rig.id === 'walimah' ? 0.96 : 1.05));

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
        rig.targetHeadPitch = rig.id === 'zezen' ? -0.09 : rig.id === 'dekdun' ? -0.05 : THREE.MathUtils.randFloat(-0.04, 0.06);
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

    // Expressions (Dek Dun has an upbeat, carefree personality — never gloomy!)
    const targetExpr: ExpressionParams =
      rig.id === 'dekdun'
        ? currentExpression === 'happy'
          ? EXPRESSION_PRESETS.happy
          : currentExpression === 'surprised'
            ? {
                ...EXPRESSION_PRESETS.surprised,
                mouthWidth: 0.24,
                mouthOpen: 0.145,
                cornerLift: 0.052,
                cornerRot: 0.62,
                blushOpacity: 0.44,
              }
            : currentExpression === 'angry'
              ? {
                  // Playful cheeky grin instead of gloomy/angry frown
                  browY: 0.655,
                  browRot: 0.06,
                  browX: 0.215,
                  upperLid: 0.04,
                  lowerLid: 0.3,
                  eyeScaleY: 0.98,
                  pupilScale: 1.06,
                  mouthWidth: 0.26,
                  mouthOpen: 0.075,
                  mouthY: 0.228,
                  cornerLift: 0.055,
                  cornerRot: 0.65,
                  cornerX: 0.136,
                  teethShow: 0.9,
                  tongueShow: 0.3,
                  blushOpacity: 0.4,
                  headTiltX: -0.03,
                }
              : {
                  // Cheerful carefree default grin ("tidak pernah galau")
                  browY: 0.665,
                  browRot: 0.11,
                  browX: 0.22,
                  upperLid: 0.0,
                  lowerLid: 0.26,
                  eyeScaleY: 1.0,
                  pupilScale: 1.06,
                  mouthWidth: 0.265,
                  mouthOpen: 0.085,
                  mouthY: 0.226,
                  cornerLift: 0.056,
                  cornerRot: 0.68,
                  cornerX: 0.138,
                  teethShow: 0.85,
                  tongueShow: 0.4,
                  blushOpacity: 0.38,
                  headTiltX: -0.025,
                }
        : rig.id === 'budi' && currentExpression === 'normal'
          ? {
              // Gentle sweet Ustad smile ("orangnya manis")
              ...EXPRESSION_PRESETS.normal,
              browY: 0.65,
              browRot: 0.08,
              lowerLid: 0.14,
              mouthWidth: 0.235,
              mouthOpen: 0.052,
              cornerLift: 0.036,
              cornerRot: 0.52,
              teethShow: 0.4,
              blushOpacity: 0.28,
            }
          : EXPRESSION_PRESETS[currentExpression];
    (Object.keys(targetExpr) as (keyof ExpressionParams)[]).forEach((key) => {
      rig.faceState[key] = damp(rig.faceState[key], targetExpr[key], 10.0, dt);
    });

    const lidFinal = Math.min(1, Math.max(rig.faceState.upperLid, rig.blinkAmount));
    const lowerLidFinal = Math.max(rig.faceState.lowerLid, rig.blinkAmount * 0.12);
    rig.leftEye.upperLidPivot.scale.y = Math.max(0.001, lidFinal);
    rig.rightEye.upperLidPivot.scale.y = Math.max(0.001, lidFinal);
    rig.leftEye.lowerLidPivot.scale.y = Math.max(0.001, lowerLidFinal);
    rig.rightEye.lowerLidPivot.scale.y = Math.max(0.001, lowerLidFinal);
    const zezenEyeScale = rig.id === 'zezen' ? 0.82 : 1;
    const zezenBrowOffset = rig.id === 'zezen' ? -0.055 : 0;
    const zezenMouthOffset = rig.id === 'zezen' ? -0.015 : 0;
    rig.leftEye.eyeGroup.scale.y = rig.rightEye.eyeGroup.scale.y = rig.faceState.eyeScaleY * zezenEyeScale;

    rig.leftEye.pupilGroup.position.set(rig.gazeX, rig.gazeY, 0.015);
    rig.rightEye.pupilGroup.position.set(rig.gazeX, rig.gazeY, 0.015);
    rig.leftEye.pupilGroup.scale.set(rig.faceState.pupilScale, rig.faceState.pupilScale, 1);
    rig.rightEye.pupilGroup.scale.set(rig.faceState.pupilScale, rig.faceState.pupilScale, 1);

    const browTalkLift = rigTalking && !rig.talkPause ? Math.max(0, Math.sin(t * 5.2)) * 0.018 : 0;
    rig.leftEye.browGroup.position.set(rig.faceState.browX, rig.faceState.browY + zezenBrowOffset + browTalkLift, 0.476);
    rig.rightEye.browGroup.position.set(-rig.faceState.browX, rig.faceState.browY + zezenBrowOffset + browTalkLift, 0.476);
    rig.leftEye.browGroup.rotation.z = rig.faceState.browRot;
    rig.rightEye.browGroup.rotation.z = -rig.faceState.browRot;

    rig.matBlush.opacity =
      rig.faceState.blushOpacity +
      (currentExpression === 'normal'
        ? rig.id === 'risma'
          ? 0.1
          : rig.id === 'zezen'
            ? 0.05
            : rig.id === 'dekdun'
              ? 0.06
              : 0
        : 0);

    // Mouth
    const mW = rig.faceState.mouthWidth * rig.talkWidthScale;
    const mH = Math.min(0.24, Math.max(0.025, rig.faceState.mouthOpen + rig.talkOpen));
    rig.mouthGroup.position.y = rig.faceState.mouthY + zezenMouthOffset - rig.talkOpen * 0.14;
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

    const showCornerCurve = (currentExpression === 'happy' || currentExpression === 'angry') && rig.talkOpen < 0.035;
    const cornerOffsetX = Math.max(0.02, mW * 0.5 - 0.008);
    const cornerOffsetY = showCornerCurve ? (currentExpression === 'happy' ? Math.min(0.018, mH * 0.16) : -Math.min(0.016, mH * 0.16)) : 0;
    rig.mouthCornerLeft.visible = showCornerCurve;
    rig.mouthCornerRight.visible = showCornerCurve;
    rig.mouthCornerLeft.position.set(cornerOffsetX, cornerOffsetY, 0);
    rig.mouthCornerLeft.rotation.z = rig.faceState.cornerRot * 0.45;
    rig.mouthCornerLeft.scale.set(1, 1, 1);
    rig.mouthCornerRight.position.set(-cornerOffsetX, cornerOffsetY, 0);
    rig.mouthCornerRight.rotation.z = -rig.faceState.cornerRot * 0.45;
    rig.mouthCornerRight.scale.set(1, 1, 1);

    if (seated) {
      // Keep passenger locked tightly to cockpit seat with subtle breathing & control grip
      rig.hipsGroup.position.x = 0;
      rig.hipsGroup.rotation.set(0, 0, 0);
      rig.spineGroup.rotation.set(-0.08 + breath * 0.015, 0, 0);
      rig.torsoGroup.scale.set(1 + breath * 0.008, 1 + breath * 0.012, 1 + breath * 0.018);

      rig.neckGroup.rotation.y = rig.headYaw * 0.25;
      rig.headGroup.rotation.y = rig.headYaw * 0.45;
      rig.headGroup.rotation.x = rig.headPitch + rig.faceState.headTiltX + talkNod;
      rig.headGroup.rotation.z = breathSlow * 0.02;

      const lTalkSeat = rigTalking && !rig.talkPause ? Math.sin(t * 5.8) * 0.06 : 0;
      const rTalkSeat = rigTalking && !rig.talkPause ? Math.sin(t * 5.8 + 1.4) * 0.06 : 0;
      if (rig.id === 'bayu') {
        rig.leftArm.shoulderGroup.rotation.set(-0.78 - lTalkSeat, 0.14, 0.14);
        rig.leftArm.elbowGroup.rotation.set(-0.62, 0, -0.18);
        rig.rightArm.shoulderGroup.rotation.set(-0.78 - rTalkSeat, -0.14, -0.14);
        rig.rightArm.elbowGroup.rotation.set(-0.62, 0, 0.18);
      } else {
        rig.leftArm.shoulderGroup.rotation.set(-0.60 - lTalkSeat, 0.1, 0.18);
        rig.leftArm.elbowGroup.rotation.set(-0.72, 0, -0.12);
        rig.rightArm.shoulderGroup.rotation.set(-0.60 - rTalkSeat, -0.1, -0.18);
        rig.rightArm.elbowGroup.rotation.set(-0.72, 0, 0.12);
      }
      rig.leftArm.shoulderGroup.position.y = rig.leftArm.shoulderY + breath * 0.012;
      rig.rightArm.shoulderGroup.position.y = rig.rightArm.shoulderY + breath * 0.012;

      rig.leftLeg.hipJoint.rotation.set(-1.48, 0, 0.04);
      rig.leftLeg.kneeJoint.rotation.set(1.42, 0, 0);
      rig.leftLeg.ankleJoint.rotation.set(-0.08, 0, 0);
      rig.rightLeg.hipJoint.rotation.set(-1.48, 0, -0.04);
      rig.rightLeg.kneeJoint.rotation.set(1.42, 0, 0);
      rig.rightLeg.ankleJoint.rotation.set(-0.08, 0, 0);
      if (rig.gamisSkirtGroup) {
        rig.gamisSkirtGroup.rotation.set(-1.32, 0, 0);
        rig.gamisSkirtGroup.position.set(0, 0.05, 0.02);
        rig.gamisSkirtGroup.scale.set(1.04, 0.68, 0.84);
      }
      rig.updateGamisSkirt?.(0, 0);
      rig.updateSarung?.(0, 0);
      return;
    }

    // Body Kinematics
    const sw = Math.sin(rig.walkPhase);
    const cw = Math.cos(rig.walkPhase);
    const walkBob = Math.abs(cw) * (rig.id === 'zezen' ? 0.072 : rig.id === 'dekdun' ? 0.084 : rig.id === 'omyek' ? 0.105 : 0.095) - 0.02;
    const happyBounce = Math.abs(Math.sin(t * 8.0)) * rig.happyImpulse * 0.14;
    const surpriseHop = rig.surpriseImpulse * 0.11;
    const carefreeBounce = rig.id === 'dekdun' ? Math.max(0, Math.sin(t * 2.55)) * 0.014 * wIdle : 0;
    const rootY =
      rig.wWalk * walkBob +
      wIdle * (breath * 0.014) +
      rig.wWave * (breath * 0.02 + Math.sin(rig.wavePhase * 0.5) * 0.015) +
      happyBounce +
      surpriseHop +
      carefreeBounce;
    const baseGroundY = 0;
    rig.root.position.y = baseGroundY + Math.max(-0.02, rootY);

    rig.contactShadow.position.x = rig.root.position.x;
    rig.contactShadow.position.y = baseGroundY + 0.008;
    rig.contactShadow.position.z = rig.root.position.z;
    const baseShadowScale = rig.id === 'zezen' ? 0.78 : rig.id === 'dekdun' ? 0.86 : rig.id === 'omyek' ? 1.22 : 1.0;
    const shadowScale = baseShadowScale * (1 - Math.max(0, rootY) * 0.45);
    rig.contactShadow.scale.set(shadowScale, shadowScale, 1);

    const swayAmp = rig.id === 'zezen' ? 0.048 : rig.id === 'dekdun' ? 0.045 : rig.id === 'risma' ? 0.042 : rig.id === 'omyek' ? 0.028 : 0.035;
    rig.hipsGroup.position.x = wIdle * (breathSlow * swayAmp) + rig.wWalk * (sw * 0.025) + rig.wWave * 0.03;
    rig.hipsGroup.rotation.y = rig.wWalk * (sw * 0.14) + wIdle * (breathSlow * 0.03) + rig.wWave * -0.06;
    rig.hipsGroup.rotation.z = wIdle * (breathSlow * 0.025) + rig.wWalk * (cw * 0.045) + rig.wWave * 0.04;

    const hunchSpine = rig.id === 'walimah' ? 0.22 : 0;
    const hunchHead = rig.id === 'walimah' ? -0.17 : 0;
    const armIdleOffsetX = rig.id === 'walimah' ? -0.15 : -0.06;

    rig.spineGroup.rotation.x = hunchSpine + rig.wWalk * 0.09 + wIdle * (breath * 0.022 - rig.surpriseImpulse * 0.12) + rig.wWave * -0.03;
    rig.spineGroup.rotation.y = rig.wWalk * (-sw * 0.18) + wIdle * (-breathSlow * 0.035) + rig.wWave * 0.1;
    rig.spineGroup.rotation.z = wIdle * (-breathSlow * 0.028) + rig.wWalk * (-cw * 0.035) + rig.wWave * -0.065;
    rig.torsoGroup.scale.set(1 + breath * 0.008, 1 + breath * 0.014, 1 + breath * 0.012);

    rig.neckGroup.rotation.y = rig.headYaw * 0.35;
    rig.headGroup.rotation.y = rig.headYaw * 0.65 + rig.wWalk * (sw * 0.05) + rig.wWave * -0.05;
    rig.headGroup.rotation.x =
      hunchHead +
      rig.headPitch +
      rig.faceState.headTiltX +
      talkNod +
      wIdle * (-breath * 0.025) +
      rig.wWalk * (Math.abs(cw) * 0.04);
    rig.headGroup.rotation.z =
      rig.wWave * (-0.11 + Math.sin(rig.wavePhase * 0.5) * 0.04) +
      wIdle * (breathSlow * (rig.id === 'zezen' ? 0.06 : rig.id === 'dekdun' ? 0.055 : rig.id === 'risma' ? 0.05 : rig.id === 'omyek' ? 0.028 : rig.id === 'walimah' ? 0.03 : 0.035)) +
      (currentExpression === 'happy' || rig.id === 'dekdun' ? Math.sin(t * 2.2) * 0.04 : 0);

    // Arms
    const useLeftWave = activeCharacter === 'all' && rig.id === 'risma';
    const lTalk = rigTalking && !rig.talkPause ? Math.sin(t * 5.8) * 0.14 : 0;
    const rTalk = rigTalking && !rig.talkPause ? Math.sin(t * 5.8 + 1.4) * 0.16 : 0;

    if (useLeftWave) {
      // Risma waves cheerfully with +X (viewer's right) outer arm
      rig.leftArm.shoulderGroup.rotation.set(
        wIdle * (armIdleOffsetX + breath * 0.03 - lTalk) + rig.wWalk * (-sw * 0.68) + rig.wWave * -0.35,
        rig.wWave * -0.22,
        wIdle * (0.09 + breath * 0.032) + rig.wWalk * 0.08 + rig.wWave * (2.12 - Math.sin(rig.wavePhase) * 0.16),
      );
      rig.leftArm.elbowGroup.rotation.set(
        wIdle * (-0.16 - Math.max(0, lTalk) * 0.8) + rig.wWalk * (-0.24 - Math.max(0, -sw) * 0.52) + rig.wWave * -0.18,
        0,
        rig.wWave * (0.42 - Math.sin(rig.wavePhase - 0.5) * 0.42),
      );
      rig.rightArm.shoulderGroup.rotation.set(
        wIdle * (armIdleOffsetX + breath * 0.03 - rTalk) + rig.wWalk * (sw * 0.68) + rig.wWave * (-0.12 - rTalk * 0.5),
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
        wIdle * (armIdleOffsetX + breath * 0.03 - lTalk) + rig.wWalk * (-sw * 0.68) + rig.wWave * (-0.12 - lTalk * 0.5),
        0,
        wIdle * (0.09 + breath * 0.032) + rig.wWalk * 0.08 + rig.wWave * 0.22,
      );
      rig.leftArm.elbowGroup.rotation.set(
        wIdle * (-0.16 - Math.max(0, lTalk) * 0.8) + rig.wWalk * (-0.24 - Math.max(0, -sw) * 0.52) + rig.wWave * -0.45,
        0,
        0,
      );
      rig.rightArm.shoulderGroup.rotation.set(
        wIdle * (armIdleOffsetX + breath * 0.03 - rTalk) + rig.wWalk * (sw * 0.68) + rig.wWave * -0.35,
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
    const hasGamis = Boolean(rig.gamisSkirtGroup);
    const hasSarung = Boolean(rig.updateSarung);
    const legSwingAmp = hasGamis ? 0.32 : hasSarung ? 0.2 : 0.62;
    const kneeLiftAmp = hasGamis ? 0.42 : hasSarung ? 0.28 : 0.75;
    const lKX = rig.wWalk * Math.max(0, -cw * kneeLiftAmp + 0.12) + wIdle * 0.04;
    const rKX = rig.wWalk * Math.max(0, cw * kneeLiftAmp + 0.12) + wIdle * 0.04;

    rig.leftLeg.hipJoint.rotation.set(
      rig.wWalk * (sw * legSwingAmp) + wIdle * -0.02 + rig.wWave * -0.03,
      0,
      wIdle * 0.018 + rig.wWave * 0.05,
    );
    rig.leftLeg.kneeJoint.rotation.set(lKX, 0, 0);
    rig.leftLeg.ankleJoint.rotation.set(
      rig.wWalk * (-sw * 0.2 - lKX * 0.25) + wIdle * -0.02,
      0,
      0,
    );

    rig.rightLeg.hipJoint.rotation.set(
      rig.wWalk * (-sw * legSwingAmp) + wIdle * 0.02 + rig.wWave * 0.03,
      0,
      wIdle * -0.018 + rig.wWave * -0.05,
    );
    rig.rightLeg.kneeJoint.rotation.set(rKX, 0, 0);
    rig.rightLeg.ankleJoint.rotation.set(
      rig.wWalk * (sw * 0.2 - rKX * 0.25) + wIdle * -0.02,
      0,
      0,
    );

    if (rig.gamisSkirtGroup) {
      rig.gamisSkirtGroup.position.set(0, 0.08, 0);
      rig.gamisSkirtGroup.rotation.set(
        rig.wWalk * (Math.abs(sw) * -0.025 + 0.01),
        0,
        wIdle * (breathSlow * 0.012) + rig.wWalk * (cw * 0.028),
      );
      rig.gamisSkirtGroup.scale.set(1, 1, 1);
      rig.updateGamisSkirt?.(rig.wWalk, sw);
    }

    rig.updateSarung?.(rig.wWalk, sw);
  };

  const applyActiveCharacter = (id: CharacterId) => {
    const changed = id !== activeCharacter;
    activeCharacter = id;
    if (changed || (id !== 'roket' && id !== 'robot')) {
      shipBoarding = 'hidden';
      shipCameraMode = 'exterior';
      armadaGroup.roketParts?.setForceCanopyOpen(false);
      armadaGroup.robotParts?.setForceHatchOpen(false);
      if (id !== 'robot') {
        armadaGroup.robotParts?.setCombatMode(false);
        armadaGroup.robotParts?.setShieldActive(false);
      }
    } else if (id === 'roket') {
      armadaGroup.robotParts?.setForceHatchOpen(false);
      armadaGroup.robotParts?.setCombatMode(false);
      armadaGroup.robotParts?.setShieldActive(false);
    } else {
      armadaGroup.roketParts?.setForceCanopyOpen(false);
    }
    syncShipPassengers(true);
    hideAllHorror();
    hideAllArmada();
    hideAllSenjata();
    if (id === 'bayu') {
      setRigVisible(bayu, true); bayu.targetX = 0; bayu.targetZ = 0; bayu.targetRotY = 0;
      setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'risma') {
      setRigVisible(risma, true); risma.targetX = 0; risma.targetZ = 0; risma.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'zezen') {
      setRigVisible(zezen, true); zezen.targetX = 0; zezen.targetZ = 0; zezen.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'dekdun') {
      setRigVisible(dekdun, true); dekdun.targetX = 0; dekdun.targetZ = 0; dekdun.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'omyek') {
      setRigVisible(omyek, true); omyek.targetX = 0; omyek.targetZ = 0; omyek.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'budi') {
      setRigVisible(budi, true); budi.targetX = 0; budi.targetZ = 0; budi.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'nekdin') {
      setRigVisible(nekdin, true); nekdin.targetX = 0; nekdin.targetZ = 0; nekdin.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'cekdan') {
      setRigVisible(cekdan, true); cekdan.targetX = 0; cekdan.targetZ = 0; cekdan.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'walimah') {
      setRigVisible(walimah, true); walimah.targetX = 0; walimah.targetZ = 0; walimah.targetRotY = 0;
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false);
      scoopy.root.visible = false;
      updateShadowBounds('small');
    } else if (id === 'scoopy') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = true;
      scoopy.targetX = 0; scoopy.targetZ = 0; scoopy.targetRotY = 0.56;
      updateShadowBounds('small');
    } else if (id === 'seram') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      layoutHorrorGroup(false);
      updateShadowBounds('medium');
    } else if (isHorrorCharacterId(id)) {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      const hr = horrorGroup.byId[id];
      setHorrorVisible(hr, true);
      hr.targetX = 0; hr.targetZ = 0; hr.targetRotY = 0;
      updateShadowBounds('small');
    } else if (id === 'armada') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      layoutArmadaGroup(false);
      updateShadowBounds('large');
    } else if (isArmadaId(id)) {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      const ar = armadaGroup.byId[id];
      setArmadaVisible(ar, true);
      ar.targetX = 0; ar.targetZ = 0; ar.targetRotY = 0;
      if (id === 'roket') {
        syncShipPassengers(true);
        armadaGroup.roketParts?.setForceCanopyOpen(shipCameraMode === 'cockpit');
      } else if (id === 'robot') {
        syncShipPassengers(true);
        armadaGroup.robotParts?.setForceHatchOpen(shipCameraMode === 'cockpit');
      }
      updateShadowBounds(id === 'astronot' ? 'medium' : 'large');
    } else if (id === 'senjata') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      layoutSenjataGroup(false);
      updateShadowBounds('medium');
    } else if (isSenjataId(id)) {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      const sr = senjataGroup.byId[id];
      setSenjataVisible(sr, true);
      sr.targetX = 0; sr.targetZ = 0; sr.targetRotY = 0;
      updateShadowBounds('small');
    } else {
      setRigVisible(bayu, true); bayu.targetX = -6.5; bayu.targetZ = 1.45; bayu.targetRotY = 0.14;
      setRigVisible(zezen, true); zezen.targetX = -5.25; zezen.targetZ = 1.98; zezen.targetRotY = 0.06;
      setRigVisible(budi, true); budi.targetX = -3.95; budi.targetZ = 1.30; budi.targetRotY = 0.04;
      setRigVisible(omyek, true); omyek.targetX = -2.55; omyek.targetZ = 1.25; omyek.targetRotY = -0.01;
      setRigVisible(dekdun, true); dekdun.targetX = -1.25; dekdun.targetZ = 1.88; dekdun.targetRotY = -0.05;
      setRigVisible(risma, true); risma.targetX = -0.05; risma.targetZ = 1.45; risma.targetRotY = -0.14;
      setRigVisible(nekdin, true); nekdin.targetX = 1.25; nekdin.targetZ = 1.40; nekdin.targetRotY = -0.18;
      setRigVisible(cekdan, true); cekdan.targetX = 2.55; cekdan.targetZ = 1.48; cekdan.targetRotY = -0.22;
      setRigVisible(walimah, true); walimah.targetX = 3.80; walimah.targetZ = 1.44; walimah.targetRotY = -0.25;
      scoopy.root.visible = true;
      scoopy.targetX = -8.8; scoopy.targetZ = 1.2; scoopy.targetRotY = 0.72;
      updateShadowBounds('medium');
    }
    applyControlsNavMode(id);
    const [goalPos, goalTarget] = getDefaultCameraView(id);
    transitionGoalPos.copy(goalPos);
    transitionGoalTarget.copy(goalTarget);
    camTransitioning = true;
  };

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
    skyAtmosphere.update(
      elapsedTime,
      latestWSiang,
      latestWSore,
      latestWMalam,
      _celDir,
      (scene.fog as THREE.Fog).color,
    );

    scaleRing.visible = activeCharacter !== 'all';
    gridHelper.visible = true;
    const ringScaleTarget =
      activeCharacter === 'armada'
        ? 12.5
        : activeCharacter === 'roket'
          ? 8.2
          : activeCharacter === 'robot'
            ? 6.4
            : activeCharacter === 'ufo'
              ? 3.9
              : activeCharacter === 'astronot'
                ? ASTRONOT_SCALE
                : activeCharacter === 'scoopy'
                  ? 2.15
                  : activeCharacter === 'zezen'
                    ? 0.8
                    : activeCharacter === 'dekdun'
                      ? 0.86
                      : activeCharacter === 'omyek'
                        ? 1.18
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

    // Drifting voxel clouds in the sky
    for (let i = 0; i < cloudsGroup.children.length; i++) {
      const c = cloudsGroup.children[i];
      c.position.x += dt * 1.5;
      if (c.position.x > 220) c.position.x = -220;
    }

    // Alternating conversation turns when speaking in Semua mode or with Bayu & Zezen at ship!
    if (isTalking && activeCharacter === 'all') {
      speakerSwitchTimer -= dt;
      if (speakerSwitchTimer <= 0) {
        const idx = speakerOrder.indexOf(activeSpeaker);
        activeSpeaker = speakerOrder[(idx + 1) % speakerOrder.length];
        speakerSwitchTimer = THREE.MathUtils.randFloat(2.2, 3.4);
      }
    } else if (isTalking && activeCharacter === 'roket' && shipBoarding !== 'hidden') {
      speakerSwitchTimer -= dt;
      if (speakerSwitchTimer <= 0) {
        activeSpeaker = activeSpeaker === 'bayu' ? 'zezen' : 'bayu';
        speakerSwitchTimer = THREE.MathUtils.randFloat(2.0, 3.0);
      }
    } else if (isTalking && activeCharacter === 'robot' && shipBoarding !== 'hidden') {
      speakerSwitchTimer -= dt;
      if (speakerSwitchTimer <= 0) {
        activeSpeaker = activeSpeaker === 'dekdun' ? 'omyek' : 'dekdun';
        speakerSwitchTimer = THREE.MathUtils.randFloat(2.0, 3.0);
      }
    }

    const isRoketSeated = activeCharacter === 'roket' && shipBoarding === 'inside';
    const isRobotSeated = activeCharacter === 'robot' && shipBoarding === 'inside';
    const isRoketCrewVisible =
      activeCharacter === 'roket' && (shipBoarding === 'inside' || shipBoarding === 'outside');
    const isRobotCrewVisible =
      activeCharacter === 'robot' && (shipBoarding === 'inside' || shipBoarding === 'outside');
    const bayuTalk =
      isTalking &&
      (activeCharacter !== 'all' && !isRoketCrewVisible
        ? true
        : activeSpeaker === 'bayu');
    const rismaTalk = isTalking && (activeCharacter !== 'all' || activeSpeaker === 'risma');
    const zezenTalk =
      isTalking &&
      (activeCharacter !== 'all' && !isRoketCrewVisible
        ? true
        : activeSpeaker === 'zezen');
    const dekdunTalk =
      isTalking &&
      (activeCharacter !== 'all' && !isRobotCrewVisible
        ? true
        : activeSpeaker === 'dekdun');
    const omyekTalk =
      isTalking &&
      (activeCharacter !== 'all' && !isRobotCrewVisible
        ? true
        : activeSpeaker === 'omyek');
    const budiTalk = isTalking && (activeCharacter !== 'all' || activeSpeaker === 'budi');
    const nekdinTalk = isTalking && (activeCharacter !== 'all' || activeSpeaker === 'nekdin');
    const cekdanTalk = isTalking && (activeCharacter !== 'all' || activeSpeaker === 'cekdan');
    const walimahTalk = isTalking && (activeCharacter !== 'all' || activeSpeaker === 'walimah');

    if (bayu.root.visible) updateRig(bayu, dt, bayuTalk, isRoketSeated);
    if (risma.root.visible) updateRig(risma, dt, rismaTalk);
    if (zezen.root.visible) updateRig(zezen, dt, zezenTalk, isRoketSeated);
    if (dekdun.root.visible) updateRig(dekdun, dt, dekdunTalk, isRobotSeated);
    if (omyek.root.visible) updateRig(omyek, dt, omyekTalk, isRobotSeated);
    if (budi.root.visible) updateRig(budi, dt, budiTalk);
    if (nekdin.root.visible) updateRig(nekdin, dt, nekdinTalk);
    if (cekdan.root.visible) updateRig(cekdan, dt, cekdanTalk);
    if (walimah.root.visible) updateRig(walimah, dt, walimahTalk);

    horrorGroup.rigs.forEach((hr) => {
      if (!hr.root.visible) return;
      hr.root.position.x = damp(hr.root.position.x, hr.targetX, 7.0, dt);
      hr.root.position.z = damp(hr.root.position.z, hr.targetZ, 7.0, dt);
      hr.root.rotation.y = damp(hr.root.rotation.y, hr.targetRotY, 7.0, dt);
      hr.contactShadow.position.x = hr.root.position.x;
      hr.contactShadow.position.z = hr.root.position.z;
      hr.update(dt, elapsedTime, currentPose, currentExpression, isTalking);
    });
    armadaGroup.rigs.forEach((ar) => {
      if (!ar.root.visible) return;
      ar.root.position.x = damp(ar.root.position.x, ar.targetX, 7.0, dt);
      ar.root.position.z = damp(ar.root.position.z, ar.targetZ, 7.0, dt);
      ar.root.rotation.y = damp(ar.root.rotation.y, ar.targetRotY, 7.0, dt);
      ar.contactShadow.position.x = ar.root.position.x;
      ar.contactShadow.position.z = ar.root.position.z;
      ar.update(dt, elapsedTime, currentPose, currentExpression, isTalking);
    });
    if (activeCharacter === 'roket' && shipCameraMode === 'cockpit' && armadaGroup.roketParts) {
      const curShipY = armadaGroup.roketParts.shipPivot.position.y * ROKET_SCALE;
      const dy = curShipY - lastCockpitShipY;
      lastCockpitShipY = curShipY;
      if (Math.abs(dy) > 0.0001) {
        camera.position.y += dy;
        controls.target.y += dy;
        transitionGoalPos.y += dy;
        transitionGoalTarget.y += dy;
      }
    } else if (
      activeCharacter === 'robot' &&
      shipCameraMode === 'cockpit' &&
      armadaGroup.robotParts
    ) {
      const curHipY = armadaGroup.robotParts.hipsGroup.position.y * ROBOT_SCALE;
      const dy = curHipY - lastCockpitShipY;
      lastCockpitShipY = curHipY;
      if (Math.abs(dy) > 0.0001) {
        camera.position.y += dy;
        controls.target.y += dy;
        transitionGoalPos.y += dy;
        transitionGoalTarget.y += dy;
      }
    } else if (activeCharacter === 'robot' && armadaGroup.robotParts) {
      lastCockpitShipY = armadaGroup.robotParts.hipsGroup.position.y * ROBOT_SCALE;
    } else if (armadaGroup.roketParts) {
      lastCockpitShipY = armadaGroup.roketParts.shipPivot.position.y * ROKET_SCALE;
    }
    senjataGroup.rigs.forEach((sr) => {
      if (!sr.root.visible) return;
      sr.root.position.x = damp(sr.root.position.x, sr.targetX, 7.0, dt);
      sr.root.position.z = damp(sr.root.position.z, sr.targetZ, 7.0, dt);
      sr.root.rotation.y = damp(sr.root.rotation.y, sr.targetRotY, 7.0, dt);
      sr.contactShadow.position.x = sr.root.position.x;
      sr.contactShadow.position.z = sr.root.position.z;
      sr.update(dt, elapsedTime, currentPose, currentExpression, isTalking);
    });

    const vehicleGroundY = 0;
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

    controls.update();
    colorGrading.render();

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
    colorGrading.setSize(w, h);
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
              : activeCharacter === 'dekdun' || activeCharacter === 'robot'
                ? 'dekdun'
                : activeCharacter === 'omyek'
                  ? 'omyek'
                  : activeCharacter === 'budi'
                    ? 'budi'
                    : activeCharacter === 'nekdin'
                      ? 'nekdin'
                      : activeCharacter === 'cekdan'
                        ? 'cekdan'
                        : activeCharacter === 'walimah'
                          ? 'walimah'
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
    setShipBoarding(state: ShipBoardingState) {
      if (activeCharacter !== 'roket' && activeCharacter !== 'robot') return;
      shipBoarding = state;
      const isRobot = activeCharacter === 'robot';
      if (state === 'outside') {
        if (isRobot) {
          armadaGroup.robotParts?.setForceHatchOpen(shipCameraMode === 'cockpit');
          setRigVisible(dekdun, true);
          setRigVisible(omyek, true);
        } else {
          armadaGroup.roketParts?.setForceCanopyOpen(shipCameraMode === 'cockpit');
          setRigVisible(bayu, true);
          setRigVisible(zezen, true);
        }
      } else if (state === 'inside') {
        if (isRobot) {
          armadaGroup.robotParts?.setForceHatchOpen(shipCameraMode === 'cockpit');
        } else {
          armadaGroup.roketParts?.setForceCanopyOpen(shipCameraMode === 'cockpit');
        }
      } else {
        if (isRobot) {
          setRigVisible(dekdun, false);
          setRigVisible(omyek, false);
        } else {
          setRigVisible(bayu, false);
          setRigVisible(zezen, false);
        }
      }
      syncShipPassengers(true);
    },
    setShipCameraMode(mode: ShipCameraMode) {
      if (activeCharacter !== 'roket' && activeCharacter !== 'robot') return;
      shipCameraMode = mode;
      if (activeCharacter === 'roket') {
        armadaGroup.roketParts?.setForceCanopyOpen(mode === 'cockpit');
        lastCockpitShipY = (armadaGroup.roketParts?.shipPivot.position.y ?? 0) * ROKET_SCALE;
      } else {
        armadaGroup.robotParts?.setForceHatchOpen(mode === 'cockpit');
        lastCockpitShipY = (armadaGroup.robotParts?.hipsGroup.position.y ?? 2.58) * ROBOT_SCALE;
      }
      applyControlsNavMode(activeCharacter);
      const [goalPos, goalTarget] = getDefaultCameraView(activeCharacter);
      transitionGoalPos.copy(goalPos);
      transitionGoalTarget.copy(goalTarget);
      camTransitioning = true;
    },
    setRobotCombatMode(enabled: boolean) {
      armadaGroup.robotParts?.setCombatMode(enabled);
    },
    setRobotShieldActive(enabled: boolean) {
      armadaGroup.robotParts?.setShieldActive(enabled);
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
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handleCanvasPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      if (bayu.root.parent !== scene) scene.add(bayu.root);
      if (zezen.root.parent !== scene) scene.add(zezen.root);
      if (dekdun.root.parent !== scene) scene.add(dekdun.root);
      if (omyek.root.parent !== scene) scene.add(omyek.root);
      skyAtmosphere.dispose();
      colorGrading.dispose();
      surfaceMaps.dispose();
      scoopy.dispose();
      horrorGroup.dispose();
      armadaGroup.dispose();
      senjataGroup.dispose();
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
