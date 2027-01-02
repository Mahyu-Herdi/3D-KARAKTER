import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {
  CharacterController,
  CharacterId,
  ExploreActorId,
  ExploreDoorPrompt,
  ExploreFishingStatus,
  ExploreLadderStatus,
  ExplorePropId,
  ExploreStance,
  ExploreStuntId,
  ExploreVehicleId,
  ExploreVehiclePrompt,
  Expression,
  Pose,
  ShipBoardingState,
  ShipCameraMode,
  ThemeMode,
  TimeOfDay,
} from './types';
import {
  EXPLORE_VEHICLES,
  isArmadaId,
  isArmadaView,
  isHorrorCharacterId,
  isHorrorView,
  isSenjataId,
  isSenjataView,
  isTaniId,
  isTaniView,
  isLokasiId,
  isLokasiView,
} from './types';
import { buildScoopyProp } from './props/scoopy/scoopyProp';
import { buildSepedaProp } from './props/sepeda/sepedaProp';
import {
  buildCampingBackpackProp,
  buildFishingBucketProp,
  buildFlexibleWorldLadder,
  buildRealisticExploreTool,
  type BuiltBucketProp,
  type BuiltLadderProp,
} from './props/explore-tools/exploreTools';
import { RIVER_FISH_SPECIES } from './world/riverFish';
import {
  clearCharacterObstacles,
  clearStudioExplorerObstacle,
  findNearestClimbableTarget,
  findNearestDoor,
  getCharacterCollisionHeight,
  getCharacterCollisionRadius,
  getNearestWaterPointForFishing,
  getPematangCenterX,
  getRiverSignedDist,
  getStudioGroundY,
  getTelagaSignedDist,
  isInsideRumahBesar,
  isOnWalkableGround,
  isPointBlockedByStudio,
  resolveCharacterPairOverlaps,
  resolveStudioMove,
  setStudioExplorerObstacle,
  syncCharacterObstacles,
  type CharacterObstacle,
  type DoorId,
} from './world/studioCollision';
import { buildHorrorGroup, type HorrorRig } from './characters/horror/horrorCharacters';
import {
  ASTRONOT_SCALE,
  ROBOT_SCALE,
  ROKET_SCALE,
  UFO_SCALE,
  buildArmadaGroup,
  type ArmadaRig,
} from './props/armada/armadaGroup';
import { buildSenjataGroup, type SenjataRig } from './props/senjata/senjataGroup';
import { buildTaniGroup, type TaniRig } from './props/tani/taniGroup';
import { buildLokasiGroup, type LokasiGroupController } from './world/lokasiGroup';
import { createProceduralSurfaceMaps } from './rendering/proceduralMaps';
import { createSkyAtmosphere } from './rendering/skyAtmosphere';
import { createColorGradingPipeline } from './rendering/colorGrading';
import {
  exportObjectToGlb,
  type GlbExportOptions,
  type GlbExportResult,
} from '../utils/exportGlb';
import { buildSmoothBayuRigParts } from './characters/bayu/buildBayu';
import { buildSmoothRismaRigParts } from './characters/risma/buildRisma';
import { buildSmoothZezenRigParts } from './characters/zezen/buildZezen';
import { normalizeCharacterRig } from './characters/shared/rigContract';
import { buildSmoothBudiRigParts } from './characters/budi/buildBudi';
import { buildSmoothCekDanRigParts } from './characters/cekdan/buildCekDan';
import { buildSmoothDekDunRigParts } from './characters/dekdun/buildDekDun';
import { buildSmoothNekDinRigParts } from './characters/nekdin/buildNekDin';
import { buildSmoothOmYekRigParts } from './characters/omyek/buildOmYek';
import { buildSmoothWaLimahRigParts } from './characters/walimah/buildWaLimah';
import {
  createCharacterCustomizerStore,
  type CustomizerColorCategory,
  type OptionalAssetSlot,
} from './characters/shared/characterCustomizer';
import {
  createSecondarySpringState,
  poseHandAndWrist,
  solveTwoBoneArmIK,
  stepSecondarySpring,
  type HandGripStyle,
  type HandRig,
  type SecondarySpringState,
  type SkirtLegPose,
} from './characters/shared/smoothHelpers';
import {
  PAIN_EXPRESSION,
  STEALTH_EXPRESSION,
  blendExpressionParams,
  computeStuntKinematics,
  createHumanMotionState,
  evaluateKineticChain,
  stepLandingSquash,
  type HumanMotionState,
  type StuntKinematicsResult,
} from './characters/shared/humanMotion';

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
    bg: 0x89bce8,
    fog: 0xaad0ee,
    floor: 0xdce6ed,
    hemiSky: 0xd8ecff,
    hemiGround: 0x7c7262,
    hemiIntensity: 0.48,
    envIntensity: 0.34,
    exposure: 0.96,
    keyColor: 0xfff6e0,
    keyIntensity: 2.35,
    fillColor: 0xa8ccf2,
    fillIntensity: 0.28,
    rimColor: 0xffffff,
    rimIntensity: 0.55,
    shadowOpacity: 0.52,
    starOpacity: 0.0,
    sunColor: 0xfff1a8,
    sunCorona: 0xffb84d,
  },
  sore: {
    bg: 0xd86b42,
    fog: 0xde8459,
    floor: 0xa6745b,
    hemiSky: 0xc87f74,
    hemiGround: 0x3b242c,
    hemiIntensity: 0.42,
    envIntensity: 0.22,
    exposure: 0.96,
    keyColor: 0xffddb3,
    keyIntensity: 1.95,
    fillColor: 0x7689b8,
    fillIntensity: 0.32,
    rimColor: 0xd8ebff,
    rimIntensity: 0.72,
    shadowOpacity: 0.58,
    starOpacity: 0.16,
    sunColor: 0xffb454,
    sunCorona: 0xff5a1f,
  },
  malam: {
    bg: 0x060d1c,
    fog: 0x0c172b,
    floor: 0x0c1320,
    hemiSky: 0x203860,
    hemiGround: 0x04070d,
    hemiIntensity: 0.19,
    envIntensity: 0.06,
    exposure: 0.92,
    keyColor: 0xa8caff,
    keyIntensity: 1.35,
    fillColor: 0x162642,
    fillIntensity: 0.09,
    rimColor: 0x8bb6f2,
    rimIntensity: 0.62,
    shadowOpacity: 0.72,
    starOpacity: 0.98,
    sunColor: 0x33190c,
    sunCorona: 0x140804,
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
  hand?: HandRig;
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
  updateGamisSkirt?: (
    walkWeight: number,
    swing: number,
    spring?: SecondarySpringState,
    crouchWeight?: number,
    elapsed?: number,
    legPose?: SkirtLegPose,
  ) => void;
  updateSarung?: (
    walkWeight: number,
    swing: number,
    spring?: SecondarySpringState,
    elapsed?: number,
    legPose?: SkirtLegPose,
  ) => void;
  updateSecondaryMotion?: (
    spring: SecondarySpringState,
    walkWeight: number,
    swing: number,
    elapsed: number,
  ) => void;
  spring?: SecondarySpringState;
  humanMotion?: HumanMotionState;
  wSprint?: number;
  wBack?: number;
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
  initialLightPreview?: boolean;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export function createCharacterScene(options: CreateCharacterSceneOptions): CharacterController {
  const {
    container,
    initialTheme,
    initialTimeOfDay = 'siang',
    initialCharacter = 'bayu',
    initialLightPreview = false,
    onContextLost,
    onContextRestored,
  } = options;
  const rawSoftwareGl = detectSoftwareGl();
  const urlParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const forceHq = urlParams?.get('hq') === '1';
  const isCleanUrl = urlParams?.get('clean') === '1';
  const forceFullQuality = forceHq || isCleanUrl;
  const isSoftwareGl = rawSoftwareGl && !forceHq;
  let lightPreviewMode = !forceFullQuality && initialLightPreview;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const maxDesktopDpr = forceHq ? 2 : 1.5;
  renderer.setPixelRatio(
    isSoftwareGl || lightPreviewMode ? 1 : Math.min(window.devicePixelRatio, maxDesktopDpr),
  );
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = lightPreviewMode ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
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
  scene.fog = new THREE.FogExp2(timePalette0.fog, 0.0022);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = timePalette0.envIntensity;
  renderer.toneMappingExposure = timePalette0.exposure;
  pmrem.dispose();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 1400);
  const colorGrading = createColorGradingPipeline(
    renderer,
    scene,
    camera,
    width,
    height,
    isSoftwareGl,
    maxDesktopDpr,
  );
  colorGrading.setLightPreview(lightPreviewMode);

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
  const taniCamPos = new THREE.Vector3(0, 11.4, 26.8);
  const taniTarget = new THREE.Vector3(0, 1.0, -0.8);
  const taniViews: Record<TaniRig['id'], [THREE.Vector3, THREE.Vector3]> = {
    cangkul: [new THREE.Vector3(1.45, 1.25, 2.35), new THREE.Vector3(0, 0.72, 0)],
    sabit: [new THREE.Vector3(1.2, 1.1, 2.1), new THREE.Vector3(0, 0.56, 0)],
    semprot: [new THREE.Vector3(1.45, 1.15, 2.2), new THREE.Vector3(0, 0.58, 0)],
    thresher: [new THREE.Vector3(2.4, 1.85, 3.6), new THREE.Vector3(0, 0.72, 0)],
    caping: [new THREE.Vector3(1.05, 0.85, 1.65), new THREE.Vector3(0, 0.25, 0)],
    traktor: [new THREE.Vector3(2.9, 1.85, 4.1), new THREE.Vector3(0, 0.68, 0)],
    transplanter: [new THREE.Vector3(3.1, 2.0, 4.4), new THREE.Vector3(0, 0.72, 0)],
    drone: [new THREE.Vector3(2.85, 1.95, 4.0), new THREE.Vector3(0, 0.82, 0)],
    controller: [new THREE.Vector3(0.72, 0.62, 1.25), new THREE.Vector3(0, 0.24, 0)],
    harvester: [new THREE.Vector3(5.6, 3.35, 7.2), new THREE.Vector3(0, 1.32, 0)],
    iot: [new THREE.Vector3(2.1, 2.05, 3.4), new THREE.Vector3(0, 1.12, 0)],
    tablet: [new THREE.Vector3(0.68, 0.58, 1.18), new THREE.Vector3(0, 0.26, 0)],
    saung: [new THREE.Vector3(4.2, 2.75, 5.8), new THREE.Vector3(0, 1.35, 0)],
    kopi: [new THREE.Vector3(0.72, 0.56, 1.15), new THREE.Vector3(0, 0.2, 0)],
    sawah_lumpur: [new THREE.Vector3(3.4, 2.35, 4.6), new THREE.Vector3(0, 0.08, 0)],
    sawah_hijau: [new THREE.Vector3(3.5, 2.4, 4.7), new THREE.Vector3(0, 0.24, 0)],
    sawah_kuning: [new THREE.Vector3(3.5, 2.45, 4.7), new THREE.Vector3(0, 0.26, 0)],
    karung: [new THREE.Vector3(2.25, 1.55, 3.25), new THREE.Vector3(0, 0.56, 0)],
    meja_makan: [new THREE.Vector3(2.9, 2.05, 4.15), new THREE.Vector3(0, 0.68, 0)],
    nasi_panas: [new THREE.Vector3(0.92, 0.68, 1.42), new THREE.Vector3(0, 0.12, 0)],
    sambal: [new THREE.Vector3(0.65, 0.52, 1.05), new THREE.Vector3(0, 0.1, 0)],
    ikan_telur: [new THREE.Vector3(0.88, 0.72, 1.28), new THREE.Vector3(0, 0.1, 0)],
    ikan_jagung_bakar: [new THREE.Vector3(1.18, 0.92, 1.88), new THREE.Vector3(0, 0.28, 0)],
  };
  const lokasiOverview: [THREE.Vector3, THREE.Vector3] = [
    new THREE.Vector3(6.2, 16.5, 38.0),
    new THREE.Vector3(8.5, 1.4, -3.2),
  ];
  const lokasiViews: Record<import('./types').LokasiId, [THREE.Vector3, THREE.Vector3]> = {
    pematang: [new THREE.Vector3(0.0, 1.55, 9.2), new THREE.Vector3(0.0, 1.35, -8.5)],
    saung_eksterior: [new THREE.Vector3(-3.8, 2.05, 6.2), new THREE.Vector3(-8.4, 1.75, -1.2)],
    rumah_desa: [new THREE.Vector3(19.6, 3.8, 17.8), new THREE.Vector3(18.2, 2.2, -1.6)],
    ruang_tamu: [new THREE.Vector3(15.8, 3.7, 5.2), new THREE.Vector3(15.8, 1.55, -2.8)],
    ruang_makan: [new THREE.Vector3(22.0, 3.05, 1.8), new THREE.Vector3(22.0, 1.35, -5.6)],
    kamar_tidur: [new THREE.Vector3(16.7, 4.15, 0.9), new THREE.Vector3(16.7, 1.15, -5.5)],
    toilet: [new THREE.Vector3(12.5, 4.35, 0.35), new THREE.Vector3(12.5, 1.1, -5.4)],
    sawah_sunset: [new THREE.Vector3(-2.8, 3.0, -4.5), new THREE.Vector3(-2.4, 1.35, -28.0)],
    pangkalan_erbea: [new THREE.Vector3(6.8, 7.2, 41.5), new THREE.Vector3(21.2, 2.2, 64.5)],
  };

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
    if (id === 'tani') return [taniCamPos, taniTarget];
    if (isTaniId(id)) return taniViews[id];
    if (id === 'lokasi') return lokasiOverview;
    if (isLokasiId(id)) return lokasiViews[id];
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
    controls.enablePan = true;
    controls.minDistance =
      shipCameraMode === 'cockpit'
        ? id === 'roket'
          ? 0.9 * ROKET_SCALE
          : id === 'robot'
            ? 1.1 * ROBOT_SCALE
            : 0.8
        : isTaniId(id)
          ? 0.55
          : isLokasiView(id)
            ? 1.1
            : 0.9;
    controls.maxDistance = 240.0;
    controls.zoomSpeed = 1.0;
    controls.enableZoom = true;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
    controls.touches.ONE = THREE.TOUCH.ROTATE;
    controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  };
  applyControlsNavMode(initialCharacter);
  controls.minPolarAngle = 0.06;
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
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.032;
  keyLight.shadow.radius = 3.5;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(timePalette0.fillColor, timePalette0.fillIntensity);
  fillLight.position.set(-5.2, 3.6, 3.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(timePalette0.rimColor, timePalette0.rimIntensity);
  rimLight.position.set(-2.5, 5.2, -5.8);
  scene.add(rimLight);

  // --- Overhead Solo-Preview Studio Lamp (keeps single-character previews crisp in Malam / dark mode) ---
  const previewLampGroup = new THREE.Group();
  previewLampGroup.name = 'SoloPreviewOverheadLamp';
  previewLampGroup.position.set(0, 4.35, 0.2);
  scene.add(previewLampGroup);

  const previewLampRimMat = new THREE.MeshStandardMaterial({
    color: 0x20252d,
    roughness: 0.38,
    metalness: 0.72,
  });
  const previewLampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ea,
    emissive: 0xffe4b3,
    emissiveIntensity: 0.4,
    roughness: 0.28,
  });
  const previewLampDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.56, 0.08, 28),
    previewLampRimMat,
  );
  previewLampGroup.add(previewLampDisc);
  const previewLampDiffuser = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 28),
    previewLampGlowMat,
  );
  previewLampDiffuser.rotation.x = Math.PI / 2;
  previewLampDiffuser.position.y = -0.042;
  previewLampGroup.add(previewLampDiffuser);
  const previewLampStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.035, 0.7, 12),
    previewLampRimMat,
  );
  previewLampStem.position.y = 0.38;
  previewLampGroup.add(previewLampStem);

  const previewHeadSpot = new THREE.SpotLight(0xfff1d6, 0.0, 24.0, Math.PI / 3.1, 0.72, 1.3);
  previewHeadSpot.position.set(0, 4.25, 0.55);
  previewHeadSpot.target.position.set(0, 1.5, 0);
  scene.add(previewHeadSpot);
  scene.add(previewHeadSpot.target);

  const previewFaceFill = new THREE.PointLight(0xffe8c2, 0.0, 14.0, 1.35);
  previewFaceFill.position.set(0.35, 3.65, 2.35);
  scene.add(previewFaceFill);

  // --- Studio Gallery Lighting Rig (Multi-point stage lamps for groups: seram, armada, senjata, tani, all) ---
  const studioGalleryLampsGroup = new THREE.Group();
  studioGalleryLampsGroup.name = 'StudioGalleryLampsRig';
  scene.add(studioGalleryLampsGroup);

  const galleryLampHousingMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.42,
    metalness: 0.82,
  });
  const galleryLampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff6e5,
    emissive: 0xffedd5,
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });

  const createGalleryFixtureMesh = (x: number, y: number, z: number, rotX: number, rotY: number) => {
    const fixtureGroup = new THREE.Group();
    fixtureGroup.position.set(x, y, z);
    fixtureGroup.rotation.x = rotX;
    fixtureGroup.rotation.y = rotY;

    // Suspension rod
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 2.8, 8),
      galleryLampHousingMat,
    );
    rod.position.y = 1.4;
    fixtureGroup.add(rod);

    // Ceiling mount plate
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12),
      galleryLampHousingMat,
    );
    plate.position.y = 2.8;
    fixtureGroup.add(plate);

    // Yoke bracket
    const yoke = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.038, 8, 16, Math.PI),
      galleryLampHousingMat,
    );
    yoke.rotation.z = Math.PI;
    yoke.position.y = 0.06;
    fixtureGroup.add(yoke);

    // Spotlight canister
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.3, 0.72, 20),
      galleryLampHousingMat,
    );
    can.rotation.x = Math.PI / 2;
    can.position.z = -0.15;
    fixtureGroup.add(can);

    // Glowing front diffuser lens
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.3, 20),
      galleryLampGlowMat,
    );
    lens.position.z = 0.22;
    fixtureGroup.add(lens);

    return fixtureGroup;
  };

  const fixtureFarLeft = createGalleryFixtureMesh(-16.5, 14.8, 7.5, 0.62, -0.12);
  const fixtureLeft = createGalleryFixtureMesh(-8.5, 11.8, 8.5, 0.58, -0.08);
  const fixtureCenter = createGalleryFixtureMesh(0.0, 13.2, 9.2, 0.55, 0.0);
  const fixtureRight = createGalleryFixtureMesh(8.5, 11.8, 8.5, 0.58, 0.08);
  const fixtureFarRight = createGalleryFixtureMesh(21.5, 17.2, 8.0, 0.65, 0.15);

  studioGalleryLampsGroup.add(fixtureFarLeft);
  studioGalleryLampsGroup.add(fixtureLeft);
  studioGalleryLampsGroup.add(fixtureCenter);
  studioGalleryLampsGroup.add(fixtureRight);
  studioGalleryLampsGroup.add(fixtureFarRight);

  // Group spotlights & floods
  const studioGalleryCenter = new THREE.SpotLight(0xfff7ed, 0.0, 110.0, Math.PI / 2.6, 0.78, 1.2);
  studioGalleryCenter.position.set(0.0, 13.5, 9.5);
  studioGalleryCenter.target.position.set(0.0, 1.8, 0.0);
  scene.add(studioGalleryCenter);
  scene.add(studioGalleryCenter.target);
  studioGalleryCenter.target.updateMatrixWorld();

  const studioGalleryLeft = new THREE.SpotLight(0xfff5ea, 0.0, 95.0, Math.PI / 2.7, 0.75, 1.2);
  studioGalleryLeft.position.set(-8.5, 12.0, 8.5);
  studioGalleryLeft.target.position.set(-7.5, 1.5, 0.5);
  scene.add(studioGalleryLeft);
  scene.add(studioGalleryLeft.target);
  studioGalleryLeft.target.updateMatrixWorld();

  const studioGalleryRight = new THREE.SpotLight(0xfff5ea, 0.0, 95.0, Math.PI / 2.7, 0.75, 1.2);
  studioGalleryRight.position.set(8.5, 12.0, 8.5);
  studioGalleryRight.target.position.set(7.5, 1.5, 0.5);
  scene.add(studioGalleryRight);
  scene.add(studioGalleryRight.target);
  studioGalleryRight.target.updateMatrixWorld();

  const studioGalleryFarLeft = new THREE.SpotLight(0xe0f2fe, 0.0, 115.0, Math.PI / 2.8, 0.75, 1.2);
  studioGalleryFarLeft.position.set(-16.5, 14.8, 7.5);
  studioGalleryFarLeft.target.position.set(-16.5, 2.0, -1.0);
  scene.add(studioGalleryFarLeft);
  scene.add(studioGalleryFarLeft.target);
  studioGalleryFarLeft.target.updateMatrixWorld();

  const studioGalleryFarRight = new THREE.SpotLight(0xffedd5, 0.0, 130.0, Math.PI / 2.8, 0.75, 1.2);
  studioGalleryFarRight.position.set(21.5, 17.2, 8.0);
  studioGalleryFarRight.target.position.set(21.5, 5.0, -3.5);
  scene.add(studioGalleryFarRight);
  scene.add(studioGalleryFarRight.target);
  studioGalleryFarRight.target.updateMatrixWorld();

  const studioGalleryFrontFill = new THREE.DirectionalLight(0xfff4e6, 0.0);
  studioGalleryFrontFill.position.set(0.0, 7.5, 20.0);
  studioGalleryFrontFill.target.position.set(0.0, 2.0, 0.0);
  scene.add(studioGalleryFrontFill);
  scene.add(studioGalleryFrontFill.target);
  studioGalleryFrontFill.target.updateMatrixWorld();

  const studioGalleryBackRim = new THREE.DirectionalLight(0xdbeafe, 0.0);
  studioGalleryBackRim.position.set(0.0, 14.0, -16.0);
  studioGalleryBackRim.target.position.set(0.0, 2.0, 0.0);
  scene.add(studioGalleryBackRim);
  scene.add(studioGalleryBackRim.target);
  studioGalleryBackRim.target.updateMatrixWorld();

  // --- Floor & Grid (Clean Matte Studio Floor with Subtle Procedural Grain) ---
  const surfaceMaps = createProceduralSurfaceMaps(maxAniso);
  const floorGeo = new THREE.CircleGeometry(900, 72);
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

  // Smooth radial glow sprite generator for realistic Sun & Moon atmospheric halos
  const makeGlowSpriteTex = (inner: string, mid: string, outer: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
    g.addColorStop(0.0, inner);
    g.addColorStop(0.28, mid);
    g.addColorStop(0.68, outer);
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return trackTex(new THREE.CanvasTexture(c));
  };

  // Detailed 512x512 procedural Full Moon surface texture (maria basins + bright craters)
  const makeMoonSurfaceTex = () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const baseGrad = ctx.createRadialGradient(220, 210, 30, 256, 256, 260);
    baseGrad.addColorStop(0.0, '#fbfdff');
    baseGrad.addColorStop(0.6, '#e5edf7');
    baseGrad.addColorStop(1.0, '#b5c6dd');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle dark lunar maria patches
    const maria: Array<[number, number, number, number, number]> = [
      [185, 195, 76, 60, 0.22],
      [285, 175, 58, 48, 0.19],
      [335, 255, 62, 70, 0.20],
      [215, 290, 52, 44, 0.16],
      [140, 270, 44, 58, 0.18],
      [295, 345, 48, 36, 0.14],
    ];
    maria.forEach(([x, y, rx, ry, a]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const mg = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
      mg.addColorStop(0, `rgba(110, 128, 152, ${a})`);
      mg.addColorStop(1, 'rgba(110, 128, 152, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Crisp lunar craters with bright rim highlights
    const craters: Array<[number, number, number]> = [
      [175, 150, 18], [310, 210, 14], [240, 255, 22], [140, 315, 16],
      [345, 315, 13], [275, 360, 20], [195, 380, 11], [375, 195, 12],
      [115, 225, 15], [290, 125, 12],
    ];
    craters.forEach(([x, y, r]) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = Math.max(1.5, r * 0.16);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(105,122,145,0.22)';
      ctx.beginPath();
      ctx.arc(x + r * 0.12, y + r * 0.12, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
    });

    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // --- Dynamic Celestial System: Matahari (Sun), Bulan (Moon), and Bintang (Stars) ---
  const sunGroup = new THREE.Group();
  sunGroup.name = 'Sun';
  scene.add(sunGroup);

  const sunCoreGeo = trackGeo(new THREE.SphereGeometry(22, 24, 24));
  const sunCoreMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfff1a8, fog: false }),
  );
  const sunCore = new THREE.Mesh(sunCoreGeo, sunCoreMat);
  sunGroup.add(sunCore);

  const sunCoronaMat = trackMat(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTex('rgba(255,244,196,0.92)', 'rgba(255,168,76,0.46)', 'rgba(255,96,28,0.12)'),
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  const sunCorona = new THREE.Sprite(sunCoronaMat);
  sunCorona.scale.set(138, 138, 1);
  sunGroup.add(sunCorona);

  const moonGroup = new THREE.Group();
  moonGroup.name = 'Moon';
  scene.add(moonGroup);

  const moonCoreGeo = trackGeo(new THREE.SphereGeometry(23, 28, 24));
  const moonCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: makeMoonSurfaceTex(),
      color: 0xf4f8ff,
      fog: false,
    }),
  );
  const moonCore = new THREE.Mesh(moonCoreGeo, moonCoreMat);
  moonCore.rotation.y = -Math.PI * 0.5;
  moonGroup.add(moonCore);

  const moonCoronaMat = trackMat(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTex('rgba(220,238,255,0.72)', 'rgba(130,178,242,0.34)', 'rgba(65,115,195,0.08)'),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  const moonCorona = new THREE.Sprite(moonCoronaMat);
  moonCorona.scale.set(132, 132, 1);
  moonGroup.add(moonCorona);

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
  const matCatchlight = trackMat(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.99, 0.97), fog: false }),
  );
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

  const customizer = createCharacterCustomizerStore(surfaceMaps);
  const customizableActors: Array<{ id: ExploreActorId; root: THREE.Object3D }> = [
    { id: 'bayu', root: bayu.root },
    { id: 'risma', root: risma.root },
    { id: 'zezen', root: zezen.root },
    { id: 'dekdun', root: dekdun.root },
    { id: 'omyek', root: omyek.root },
    { id: 'budi', root: budi.root },
    { id: 'nekdin', root: nekdin.root },
    { id: 'cekdan', root: cekdan.root },
    { id: 'walimah', root: walimah.root },
  ];
  const actorRootMap: Record<ExploreActorId, THREE.Object3D> = {
    bayu: bayu.root,
    risma: risma.root,
    zezen: zezen.root,
    dekdun: dekdun.root,
    omyek: omyek.root,
    budi: budi.root,
    nekdin: nekdin.root,
    cekdan: cekdan.root,
    walimah: walimah.root,
  };
  customizer.applySkinToAll(customizableActors);

  const scoopy = buildScoopyProp(scene, contactTex, maxAniso, palette0.shadowOpacity);
  const sepeda = buildSepedaProp(scene);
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
  const taniGroup = buildTaniGroup(scene, contactTex, maxAniso, palette0.shadowOpacity);
  const setTaniVisible = (rig: TaniRig, visible: boolean) => {
    rig.root.visible = visible;
    rig.contactShadow.visible = visible;
  };
  const hideAllTani = () => {
    taniGroup.rigs.forEach((tr) => setTaniVisible(tr, false));
  };
  const layoutTaniGroup = (snap: boolean) => {
    const spots: Record<TaniRig['id'], [number, number, number]> = {
      // Row 1 (front): Tradisional (Level Dasar)
      cangkul: [-6.4, 6.2, 0.22],
      sabit: [-3.6, 6.2, 0.14],
      semprot: [-0.8, 6.2, 0.18],
      thresher: [2.6, 6.2, -0.14],
      caping: [6.0, 6.2, 0.0],
      // Row 2: Modern (Level Upgrade)
      traktor: [-8.2, 2.0, 0.28],
      transplanter: [-4.2, 2.0, 0.22],
      drone: [0.0, 2.0, 0.0],
      controller: [3.4, 2.1, -0.12],
      harvester: [8.0, 2.0, -0.26],
      // Row 3: Smart IoT & Ending (Meja Makan)
      iot: [-7.4, -2.8, 0.16],
      tablet: [-4.6, -2.6, 0.1],
      meja_makan: [0.2, -2.9, 0.0],
      nasi_panas: [4.2, -2.6, -0.08],
      sambal: [6.1, -2.6, 0.05],
      ikan_telur: [8.0, -2.6, -0.12],
      ikan_jagung_bakar: [10.2, -2.6, -0.2],
      // Row 4 (back): Lingkungan & Pendukung
      saung: [-9.2, -8.2, 0.22],
      kopi: [-5.5, -7.2, 0.08],
      sawah_lumpur: [-1.8, -8.3, 0.0],
      sawah_hijau: [2.4, -8.3, 0.0],
      sawah_kuning: [6.6, -8.3, 0.0],
      karung: [10.4, -7.8, -0.22],
    };
    taniGroup.rigs.forEach((tr) => {
      const [tx, tz, rot] = spots[tr.id];
      setTaniVisible(tr, true);
      tr.targetX = tx;
      tr.targetZ = tz;
      tr.targetRotY = rot;
      if (snap) {
        tr.root.position.set(tx, 0, tz);
        tr.root.rotation.y = rot;
        tr.contactShadow.position.set(tx, 0.01, tz);
      }
    });
  };
  hideAllTani();
  let latestWSiang = initialTimeOfDay === 'siang' ? 1 : 0;
  let latestWSore = initialTimeOfDay === 'sore' ? 1 : 0;
  let latestWMalam = initialTimeOfDay === 'malam' ? 1 : 0;
  let lokasiGroup: LokasiGroupController | null = null;
  const studioCameraOccluders: Array<{
    mesh: THREE.Mesh;
    cx: number;
    cy: number;
    cz: number;
    maxDistSq: number;
  }> = [];
  const nearbyCameraOccluders: THREE.Mesh[] = [];
  const _occBox = new THREE.Box3();
  const _occSize = new THREE.Vector3();
  const _occCenter = new THREE.Vector3();
  const ensureLokasiBuilt = (): LokasiGroupController => {
    if (lokasiGroup) return lokasiGroup;
    const built = buildLokasiGroup(scene, maxAniso, isSoftwareGl);
    lokasiGroup = built;
    built.studio.root.updateMatrixWorld(true);
    built.studio.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
      const mat = obj.material;
      const isTransparent = Array.isArray(mat)
        ? mat.some((mm) => mm.transparent)
        : Boolean(mat && (mat as THREE.Material).transparent);
      if (isTransparent) return;
      _occBox.setFromObject(obj);
      _occBox.getSize(_occSize);
      if (
        _occBox.max.y > 0.42 &&
        _occBox.min.z > -85 &&
        _occSize.x < 60 &&
        _occSize.z < 60 &&
        (_occSize.x > 0.24 || _occSize.z > 0.24)
      ) {
        _occBox.getCenter(_occCenter);
        const halfDiag = Math.hypot(_occSize.x, _occSize.y, _occSize.z) * 0.5;
        const limit = 18.0 + halfDiag;
        studioCameraOccluders.push({
          mesh: obj,
          cx: _occCenter.x,
          cy: _occCenter.y,
          cz: _occCenter.z,
          maxDistSq: limit * limit,
        });
      }
    });
    built.studio.setAtmosphere(latestWSiang, latestWSore, latestWMalam);
    lpRescanCountdown = 0;
    return built;
  };
  const hideAllLokasi = () => {
    if (lokasiGroup) lokasiGroup.studio.root.visible = false;
  };
  const isMeshHierarchyVisible = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  };
  const rigs: CharacterRig[] = [bayu, risma, zezen, dekdun, omyek, budi, nekdin, cekdan, walimah];
  const activeCharObstacles: CharacterObstacle[] = [];
  const activeCharRigRefs: CharacterRig[] = [];
  rigs.forEach((rig) => {
    rig.spring = createSecondarySpringState();
    normalizeCharacterRig(rig);
  });

  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff7ea,
      emissiveIntensity: 0.25,
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.92,
      fog: false,
    }),
  );

  const createFluffyClouds = (): THREE.Group => {
    const cg = new THREE.Group();
    cg.name = 'FluffyClouds';
    scene.add(cg);

    const puffGeo = trackGeo(new THREE.SphereGeometry(1, 20, 14));
    const cloudConfigs = [
      // Low/mid horizon cumulus banks framing mountains and rice fields
      { x: -135, y: 28, z: -120, s: 1.75, ry: 0.35, sy: 0.85 },
      { x: -92, y: 34, z: -148, s: 1.65, ry: 1.1, sy: 0.92 },
      { x: -75, y: 36, z: -135, s: 1.5, ry: 0.2, sy: 1.0 },
      { x: -46, y: 30, z: -178, s: 2.05, ry: 0.8, sy: 0.82 },
      { x: -22, y: 44, z: -165, s: 1.85, ry: 1.4, sy: 0.95 },
      { x: 14, y: 31, z: -188, s: 2.2, ry: 0.5, sy: 0.84 },
      { x: 46, y: 38, z: -145, s: 1.65, ry: 2.1, sy: 1.0 },
      { x: 78, y: 32, z: -168, s: 1.9, ry: 1.6, sy: 0.88 },
      { x: 96, y: 42, z: -155, s: 1.4, ry: 0.9, sy: 1.0 },
      { x: 138, y: 35, z: -132, s: 1.85, ry: 2.4, sy: 0.86 },
      // Mid/high sky clouds all around so orbiting 360 stays lush and scenic
      { x: -148, y: 46, z: -42, s: 1.65, ry: 0.4, sy: 0.9 },
      { x: -95, y: 58, z: 32, s: 1.4, ry: 1.9, sy: 1.0 },
      { x: -72, y: 48, z: -64, s: 1.55, ry: 0.7, sy: 0.88 },
      { x: -34, y: 66, z: -30, s: 1.65, ry: 2.6, sy: 0.95 },
      { x: -12, y: 54, z: -92, s: 1.75, ry: 1.2, sy: 0.9 },
      { x: 24, y: 50, z: -78, s: 1.6, ry: 0.3, sy: 0.88 },
      { x: 42, y: 62, z: 76, s: 1.3, ry: 1.5, sy: 1.0 },
      { x: 76, y: 56, z: -18, s: 1.7, ry: 2.2, sy: 0.92 },
      { x: 105, y: 70, z: -55, s: 1.7, ry: 0.6, sy: 0.95 },
      { x: 146, y: 49, z: -8, s: 1.65, ry: 1.8, sy: 0.88 },
      { x: -142, y: 56, z: 86, s: 1.25, ry: 0.9, sy: 1.0 },
      { x: -84, y: 44, z: 128, s: 1.7, ry: 2.5, sy: 0.86 },
      { x: -18, y: 52, z: 142, s: 1.85, ry: 1.1, sy: 0.9 },
      { x: 16, y: 74, z: 22, s: 1.5, ry: 0.4, sy: 1.0 },
      { x: 88, y: 48, z: 124, s: 1.6, ry: 2.0, sy: 0.88 },
      { x: 158, y: 64, z: 58, s: 1.45, ry: 1.3, sy: 0.94 },
      { x: -58, y: 76, z: -98, s: 1.6, ry: 0.7, sy: 0.96 },
      { x: 54, y: 80, z: -116, s: 1.8, ry: 2.8, sy: 0.9 },
    ];

    const puffs: Array<[number, number, number, number, number, number]> = [
      [0, 0.2, 0, 7.2, 3.2, 4.6],
      [-5.2, -0.5, 0.6, 5.4, 2.5, 3.8],
      [5.4, -0.4, -0.5, 5.8, 2.6, 4.0],
      [-2.2, 2.1, -0.2, 4.4, 3.0, 3.6],
      [2.6, 1.8, 0.4, 4.1, 2.8, 3.4],
      [0.4, -0.8, 1.6, 5.2, 1.9, 3.2],
      [-8.2, -1.0, -0.2, 3.6, 1.8, 2.8],
      [8.5, -0.9, 0.4, 3.8, 1.8, 3.0],
    ];

    cloudConfigs.forEach((cfg) => {
      const cloud = new THREE.Group();
      cloud.position.set(cfg.x, cfg.y, cfg.z);
      cloud.rotation.y = cfg.ry;
      cloud.scale.set(cfg.s, cfg.s * cfg.sy, cfg.s);
      cg.add(cloud);

      puffs.forEach(([px, py, pz, sx, sy, sz]) => {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set(px, py, pz);
        puff.scale.set(sx, sy, sz);
        cloud.add(puff);
      });
    });

    return cg;
  };
  const cloudsGroup = createFluffyClouds();

  let currentShadowMode: 'small' | 'medium' | 'large' = 'small';
  const updateShadowBounds = (mode: 'small' | 'medium' | 'large') => {
    currentShadowMode = mode;
    if (mode === 'large') {
      keyLight.target.position.set(6.5, 0.8, -3.5);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 185;
      keyLight.shadow.camera.left = -38;
      keyLight.shadow.camera.right = 38;
      keyLight.shadow.camera.top = 34;
      keyLight.shadow.camera.bottom = -34;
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
  } else if (isTaniView(initialCharacter)) {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
    if (initialCharacter === 'tani') {
      layoutTaniGroup(true);
      updateShadowBounds('large');
    } else if (isTaniId(initialCharacter)) {
      const tr = taniGroup.byId[initialCharacter];
      setTaniVisible(tr, true);
      tr.root.position.set(0, 0, 0);
      tr.root.rotation.y = 0;
      tr.targetX = 0; tr.targetZ = 0; tr.targetRotY = 0;
      const isLarge =
        initialCharacter === 'harvester' ||
        initialCharacter === 'saung' ||
        initialCharacter === 'sawah_lumpur' ||
        initialCharacter === 'sawah_hijau' ||
        initialCharacter === 'sawah_kuning';
      const isSmall =
        initialCharacter === 'cangkul' ||
        initialCharacter === 'sabit' ||
        initialCharacter === 'caping' ||
        initialCharacter === 'controller' ||
        initialCharacter === 'tablet' ||
        initialCharacter === 'kopi' ||
        initialCharacter === 'nasi_panas' ||
        initialCharacter === 'sambal' ||
        initialCharacter === 'ikan_telur';
      void (initialCharacter === 'ikan_jagung_bakar');
      updateShadowBounds(isLarge ? 'large' : isSmall ? 'small' : 'medium');
    }
  } else if (isLokasiView(initialCharacter)) {
    setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
    scoopy.root.visible = false;
    ensureLokasiBuilt().studio.root.visible = true;
    floorMesh.visible = false;
    updateShadowBounds('large');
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

  // Explore Mode (Mode Jelajah Studio Desa & Sawah)
  // Human rigs are built at ~1.92x real-world meter scale (Bayu ≈ 3.38 units),
  // whereas Rumah Desa Besar, Saung, Sepeda, and rice fields are 1 unit = 1 meter.
  // Scaling humans to 0.52 makes Bayu ≈ 1.76m, Om Yek ≈ 1.86m, Risma ≈ 1.66m, Zezen ≈ 1.24m.
  const EXPLORE_HUMAN_SCALE = 0.52;
  const EXPLORE_SCOOPY_SCALE = 0.74;
  let exploreMode = false;
  let exploreActorId: ExploreActorId = 'bayu';
  let exploreVehicle: ExploreVehicleId = 'foot';
  let exploreProp: ExplorePropId = 'none';
  let exploreStance: ExploreStance = 'stand';
  let exploreJumpOffset = 0;
  let exploreJumpVel = 0;
  let exploreBaseFallVel = 0;
  let exploreGrounded = true;
  const explorePos = new THREE.Vector3(21.3, 0, 7.6);
  let exploreYaw = Math.PI; // facing the front door of Rumah Desa Besar
  const exploreInput = { x: 0, z: 0, v: 0, sprint: false, backpedal: false };
  let exploreMovingSpeed = 0;
  let exploreSteer = 0;
  let exploreAutoRoof = false;
  let exploreTargetDist = 3.25;
  let exploreCurrentDist = 3.25;
  let exploreLastAppliedDist = 3.25;
  let explorePointerDown = false;
  let exploreManualOrbitCooldown = 0;
  const exploreRaycaster = new THREE.Raycaster();
  const _camOffset = new THREE.Vector3();
  const _rayDir = new THREE.Vector3();
  const onExplorePointerDown = () => {
    explorePointerDown = true;
    if (exploreMode) {
      camTransitioning = false;
    }
  };
  const onExplorePointerMove = () => {
    if (explorePointerDown && exploreMode) {
      exploreManualOrbitCooldown = 1.65;
    }
  };
  const onExplorePointerUp = () => {
    explorePointerDown = false;
  };
  const onExploreWheel = () => {
    if (exploreMode) {
      camTransitioning = false;
      exploreManualOrbitCooldown = 1.65;
    }
  };
  renderer.domElement.addEventListener('pointerdown', onExplorePointerDown);
  renderer.domElement.addEventListener('wheel', onExploreWheel, { passive: true });
  window.addEventListener('pointermove', onExplorePointerMove);
  window.addEventListener('pointerup', onExplorePointerUp);
  window.addEventListener('pointercancel', onExplorePointerUp);
  const doorOpenState: Record<DoorId, boolean> = {
    front: true,
    bedroom: true,
    toilet: true,
  };
  let doorPromptCb: ((prompt: ExploreDoorPrompt | null) => void) | null = null;
  let vehiclePromptCb: ((prompt: ExploreVehiclePrompt | null) => void) | null = null;
  let vehicleChangeCb: ((vehicle: ExploreVehicleId) => void) | null = null;
  let fishingStatusCb: ((status: ExploreFishingStatus | null) => void) | null = null;
  let ladderStatusCb: ((status: ExploreLadderStatus | null) => void) | null = null;
  let lastDoorPromptKey = '';
  let lastVehiclePromptKey = '';
  let lastFishingStatusKey = '';
  let lastLadderStatusKey = '';
  type ExploreMountableVehicle = Exclude<ExploreVehicleId, 'foot'>;
  interface ParkedVehicleState {
    x: number;
    y: number;
    z: number;
    yaw: number;
  }
  const parkedVehicles = new Map<ExploreMountableVehicle, ParkedVehicleState>();
  let heldPropGroup: THREE.Group | null = null;
  let heldPropParent: THREE.Object3D | null = null;
  let heldPropDispose: (() => void) | null = null;
  let heldPropId: ExplorePropId = 'none';
  let heldPropIsLong = false;
  let heldPropBasePos = new THREE.Vector3();
  let heldPropBaseQuat = new THREE.Quaternion();
  const heldPropSampleCorners: THREE.Vector3[] = Array.from({ length: 8 }, () => new THREE.Vector3());
  let heldPropCornerCount = 0;
  let heldPropTiltRad = 0;
  let heldPropLiftWorldY = 0;
  const heldPropLastTiltAxis = new THREE.Vector3(1, 0, 0);
  let heldBackpackGroup: THREE.Group | null = null;
  let heldBackpackParent: THREE.Object3D | null = null;
  let heldBackpackDispose: (() => void) | null = null;
  let heldFlashGroup: THREE.Object3D | null = null;
  let heldSprayCone: THREE.Mesh | null = null;
  let heldLeftGripTarget: THREE.Object3D | null = null;
  let heldSpinPart: THREE.Object3D | null = null;
  let heldRodTipAnchor: THREE.Object3D | null = null;
  let heldRodFlexGroup: THREE.Group | null = null;
  let campingPackEquipped = false;
  const baseCameraFov = camera.fov;
  const _ikTargetWorld = new THREE.Vector3();
  const _ikTargetSpine = new THREE.Vector3();
  const _rodTipWorld = new THREE.Vector3();
  const _groundProbeWorld = new THREE.Vector3();
  const _worldUpVec = new THREE.Vector3(0, 1, 0);
  const _propCornerWorld = new THREE.Vector3();
  const _propWorstWorld = new THREE.Vector3();
  const _propPalmWorld = new THREE.Vector3();
  const _propToTip = new THREE.Vector3();
  const _propTiltAxis = new THREE.Vector3();
  const _propTiltQuatWorld = new THREE.Quaternion();
  const _propParentQuatWorld = new THREE.Quaternion();
  const _propParentQuatInv = new THREE.Quaternion();
  const _propTargetLocalQuat = new THREE.Quaternion();
  const _propLiftLocalVec = new THREE.Vector3();
  const _propParentPosWorld = new THREE.Vector3();
  const _propBoxTemp = new THREE.Box3();
  const _propSubBoxTemp = new THREE.Box3();
  let exploreToolPressed = false;
  let prevExploreToolPressed = false;
  let exploreToolSwing = 0;
  let exploreToolTimer = 0;
  let explorePickupTimer = 0;
  const EXPLORE_PICKUP_DURATION = 1.25;
  let exploreMachineWorking = false;
  let exploreStunt: ExploreStuntId = 'none';
  let exploreStuntTimer = 0;
  let exploreStuntDuration = 0;
  let exploreStuntCb: ((stunt: ExploreStuntId) => void) | null = null;
  let exploreMudSlipCooldown = 0;
  let explorePrevYawForSlip = exploreYaw;
  let exploreFallImpactPending = 0;
  const emitStuntChange = (stunt: ExploreStuntId) => {
    exploreStuntCb?.(stunt);
  };

  // Fishing gear (Timba, Pelampung, Senar Pancing)
  const fishingBucket: BuiltBucketProp = buildFishingBucketProp();
  fishingBucket.root.visible = false;
  scene.add(fishingBucket.root);
  const fishingBucketAnchor = new THREE.Vector3(21.8, 0, 7.6);
  let fishingBucketHasAnchor = false;
  let fishingPhase: ExploreFishingStatus['phase'] = 'idle';
  let fishingCastTimer = 0;
  let fishingWaitTimer = 0;
  let fishingBiteTimer = 0;
  let fishingReelTimer = 0;
  let fishingFishCount = 0;
  let fishingLastCatchName: string | null = null;
  let fishingCaughtSpeciesIdx = 0;
  let fishingReelingMesh: THREE.Group | null = null;
  const fishingBucketFishMeshes: THREE.Group[] = [];
  const fishingCastStartPos = new THREE.Vector3();
  const fishingCastTargetPos = new THREE.Vector3();
  const fishingBobberPos = new THREE.Vector3();

  const bobberGroup = new THREE.Group();
  bobberGroup.visible = false;
  const bobberTopMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 }),
  );
  bobberTopMesh.position.y = 0.016;
  const bobberBotMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 }),
  );
  bobberBotMesh.position.y = -0.012;
  const bobberPinMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
  );
  bobberPinMesh.position.y = 0.04;
  bobberGroup.add(bobberTopMesh, bobberBotMesh, bobberPinMesh);
  scene.add(bobberGroup);

  const bobberRippleMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.07, 0.11, 20),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  bobberRippleMesh.rotation.x = -Math.PI * 0.5;
  bobberRippleMesh.visible = false;
  scene.add(bobberRippleMesh);

  const fishingLineGeo = new THREE.BufferGeometry();
  const fishingLinePositions = new Float32Array(21 * 3);
  fishingLineGeo.setAttribute('position', new THREE.BufferAttribute(fishingLinePositions, 3));
  const fishingLineMat = new THREE.LineBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.85,
  });
  const fishingLine = new THREE.Line(fishingLineGeo, fishingLineMat);
  fishingLine.frustumCulled = false;
  fishingLine.visible = false;
  scene.add(fishingLine);

  // Flexible world extension ladder (Tangga) & climb state
  const worldLadder: BuiltLadderProp = buildFlexibleWorldLadder();
  worldLadder.root.visible = false;
  worldLadder.root.rotation.order = 'YXZ';
  scene.add(worldLadder.root);
  let ladderPlaced = false;
  let ladderClimbing = false;
  let ladderHeightM = 3.8;
  let ladderTiltRad = 0.28;
  let ladderYaw = 0;
  let ladderClimbT = 0;
  let ladderCooldown = 0;
  let ladderTargetLabel: string | null = null;
  const ladderBasePos = new THREE.Vector3();
  const ladderTopPos = new THREE.Vector3();
  const ladderLandPos = new THREE.Vector3();

  const dronePilotPos = new THREE.Vector3(21.3, 0, 7.6);
  let dronePilotYaw = Math.PI;
  const rigBaseHipY = new Map<ExploreActorId, number>();
  const rigStanceBlend = new Map<string, { crouch: number; prone: number; air: number }>();
  rigs.forEach((rig) => {
    rigBaseHipY.set(rig.id as ExploreActorId, rig.hipsGroup.position.y);
    rigStanceBlend.set(rig.id, { crouch: 0, prone: 0, air: 0 });
  });

  const actorRigById = (id: ExploreActorId): CharacterRig => {
    if (id === 'risma') return risma;
    if (id === 'zezen') return zezen;
    if (id === 'dekdun') return dekdun;
    if (id === 'omyek') return omyek;
    if (id === 'budi') return budi;
    if (id === 'nekdin') return nekdin;
    if (id === 'cekdan') return cekdan;
    if (id === 'walimah') return walimah;
    return bayu;
  };

  const RIG_PALM_POS: Record<ExploreActorId, [number, number, number]> = {
    bayu: [0.012, -0.472, 0.012],
    risma: [0.010, -0.392, 0.011],
    zezen: [0.009, -0.298, 0.010],
    dekdun: [0.010, -0.402, 0.011],
    omyek: [0.013, -0.486, 0.013],
    budi: [0.012, -0.464, 0.012],
    nekdin: [0.011, -0.428, 0.011],
    cekdan: [0.012, -0.472, 0.012],
    walimah: [0.011, -0.425, 0.011],
  };

  type HoldArmStyle =
    | 'none'
    | 'oneHand'
    | 'pistol'
    | 'twoHandRifle'
    | 'twoHandTool'
    | 'handlebar'
    | 'remote';

  const getHoldArmStyle = (): HoldArmStyle => {
    if (ladderClimbing) return 'none';
    if (exploreVehicle === 'traktor') return 'handlebar';
    if (exploreVehicle === 'drone') return 'remote';
    if (
      exploreVehicle !== 'foot' ||
      exploreProp === 'none' ||
      exploreProp === 'caping' ||
      exploreProp === 'tas_camping'
    ) {
      return 'none';
    }
    if (exploreProp === 'controller') return 'remote';
    if (exploreProp === 'pistol') return 'pistol';
    if (
      exploreProp === 'ak47' ||
      exploreProp === 'sniper' ||
      exploreProp === 'm14' ||
      exploreProp === 'plasma'
    ) {
      return 'twoHandRifle';
    }
    if (
      exploreProp === 'cangkul' ||
      exploreProp === 'tombak' ||
      exploreProp === 'kapak' ||
      exploreProp === 'pancing' ||
      exploreProp === 'teropong' ||
      exploreProp === 'tangga'
    ) {
      return 'twoHandTool';
    }
    return 'oneHand';
  };

  const resetFishingState = (clearCatchMeshes = false) => {
    fishingPhase = 'idle';
    fishingCastTimer = 0;
    fishingWaitTimer = 0;
    fishingBiteTimer = 0;
    fishingReelTimer = 0;
    fishingBucket.root.visible = false;
    fishingBucketHasAnchor = false;
    bobberGroup.visible = false;
    bobberRippleMesh.visible = false;
    fishingLine.visible = false;
    if (fishingReelingMesh) {
      scene.remove(fishingReelingMesh);
      fishingReelingMesh = null;
    }
    if (clearCatchMeshes) {
      while (fishingBucketFishMeshes.length > 0) {
        const m = fishingBucketFishMeshes.pop()!;
        fishingBucket.fishSlot.remove(m);
      }
      fishingFishCount = 0;
      fishingLastCatchName = null;
    }
  };

  const detachHeldProp = () => {
    if (heldPropGroup && heldPropParent) {
      heldPropParent.remove(heldPropGroup);
    }
    if (heldPropDispose) {
      heldPropDispose();
      heldPropDispose = null;
    }
    if (heldBackpackGroup && heldBackpackParent) {
      heldBackpackParent.remove(heldBackpackGroup);
    }
    if (heldBackpackDispose) {
      heldBackpackDispose();
      heldBackpackDispose = null;
    }
    heldPropGroup = null;
    heldPropParent = null;
    heldPropId = 'none';
    heldPropIsLong = false;
    heldPropCornerCount = 0;
    heldPropTiltRad = 0;
    heldPropLiftWorldY = 0;
    heldBackpackGroup = null;
    heldBackpackParent = null;
    heldFlashGroup = null;
    heldSprayCone = null;
    heldLeftGripTarget = null;
    heldSpinPart = null;
    heldRodTipAnchor = null;
    heldRodFlexGroup = null;
  };

  const attachCampingBackpackIfActive = (rig: CharacterRig, prop: ExplorePropId) => {
    if (prop === 'semprot') return;
    if (!campingPackEquipped && prop !== 'tas_camping') return;
    const builtPack = buildCampingBackpackProp();
    const packHolder = new THREE.Group();
    packHolder.name = 'ExploreCampingBackpack';
    const rigScaleMult = rig.id === 'zezen' ? 0.78 : rig.id === 'dekdun' ? 0.88 : 1.0;
    packHolder.scale.setScalar(rigScaleMult / EXPLORE_HUMAN_SCALE);
    packHolder.position.set(0, rig.rightArm.shoulderY - 0.22, -0.20);
    packHolder.add(builtPack.root);
    rig.spineGroup.add(packHolder);
    heldBackpackParent = rig.spineGroup;
    heldBackpackGroup = packHolder;
    heldBackpackDispose = builtPack.dispose;
  };

  const attachExploreProp = (rig: CharacterRig, prop: ExplorePropId) => {
    detachHeldProp();
    attachCampingBackpackIfActive(rig, prop);
    if (prop === 'none' || prop === 'tas_camping') return;

    const actorKey = rig.id as ExploreActorId;
    const [px, py, pz] = RIG_PALM_POS[actorKey] ?? RIG_PALM_POS.bayu;
    const holder = new THREE.Group();
    holder.name = `ExploreHeldProp_${prop}`;

    const cacheHeldPropBounds = (targetHolder: THREE.Group) => {
      targetHolder.updateMatrixWorld(true);
      _propBoxTemp.makeEmpty();
      const isVisibleBranch = (node: THREE.Object3D | null): boolean => {
        let cur: THREE.Object3D | null = node;
        while (cur && cur !== targetHolder) {
          if (!cur.visible || cur === heldFlashGroup || cur === heldSprayCone) return false;
          cur = cur.parent;
        }
        return true;
      };
      targetHolder.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh) || !isVisibleBranch(obj)) return;
        const geo = obj.geometry;
        if (!geo) return;
        if (!geo.boundingBox) geo.computeBoundingBox();
        if (!geo.boundingBox) return;
        _propSubBoxTemp.copy(geo.boundingBox).applyMatrix4(obj.matrixWorld);
        _propBoxTemp.union(_propSubBoxTemp);
      });
      if (_propBoxTemp.isEmpty()) {
        heldPropCornerCount = 0;
        heldPropIsLong = false;
        return;
      }
      const { min, max } = _propBoxTemp;
      const sx = max.x - min.x;
      const sy = max.y - min.y;
      const sz = max.z - min.z;
      heldPropIsLong =
        Math.max(sx, sy, sz) > 0.85 ||
        prop === 'cangkul' ||
        prop === 'tombak' ||
        prop === 'pancing' ||
        prop === 'tangga' ||
        prop === 'kapak' ||
        prop === 'gergaji' ||
        prop === 'sabit' ||
        prop === 'semprot' ||
        prop === 'ak47' ||
        prop === 'sniper' ||
        prop === 'm14' ||
        prop === 'plasma';
      heldPropSampleCorners[0].set(min.x, min.y, min.z);
      heldPropSampleCorners[1].set(max.x, min.y, min.z);
      heldPropSampleCorners[2].set(min.x, max.y, min.z);
      heldPropSampleCorners[3].set(max.x, max.y, min.z);
      heldPropSampleCorners[4].set(min.x, min.y, max.z);
      heldPropSampleCorners[5].set(max.x, min.y, max.z);
      heldPropSampleCorners[6].set(min.x, max.y, max.z);
      heldPropSampleCorners[7].set(max.x, max.y, max.z);
      heldPropCornerCount = 8;
    };

    const mountToRightHand = () => {
      cacheHeldPropBounds(holder);
      const rightHand = rig.rightArm.hand;
      if (rightHand) {
        const handScale = rightHand.wristGroup.scale.x || 1;
        holder.position.copy(rightHand.palmAnchor.position);
        holder.scale.setScalar(1 / handScale);
        rightHand.wristGroup.add(holder);
        heldPropParent = rightHand.wristGroup;
      } else {
        holder.position.set(px, py, pz);
        rig.rightArm.elbowGroup.add(holder);
        heldPropParent = rig.rightArm.elbowGroup;
      }
      heldPropId = prop;
      heldPropBasePos.copy(holder.position);
      heldPropBaseQuat.copy(holder.quaternion);
      heldPropTiltRad = 0;
      heldPropLiftWorldY = 0;
      heldPropGroup = holder;
    };

    if (prop === 'caping') {
      const src = taniGroup.byId.caping.root;
      const clone = src.clone(true);
      clone.visible = true;
      const hatScale = rig.id === 'zezen' ? 0.62 : rig.id === 'dekdun' ? 0.68 : 0.78;
      clone.scale.setScalar(hatScale);
      clone.position.set(0, rig.id === 'zezen' ? 0.56 : 0.62, 0);
      holder.add(clone);
      rig.headGroup.add(holder);
      heldPropParent = rig.headGroup;
      heldPropGroup = holder;
      return;
    }

    if (prop === 'controller') {
      const src = taniGroup.byId.controller.root;
      const bodySrc = src.children[2] ?? src;
      const clone = bodySrc.clone(true);
      clone.visible = true;
      clone.scale.setScalar(0.36);
      clone.position.set(0, 0, 0);
      clone.rotation.set(0, 0, 0);
      const orient = new THREE.Group();
      orient.position.set(0, rig.rightArm.shoulderY - 0.34, 0.42);
      orient.rotation.set(0.46, Math.PI, 0);
      orient.add(clone);

      const leftCtrlGrip = new THREE.Object3D();
      leftCtrlGrip.position.set(-0.22, 0.02, 0.02);
      orient.add(leftCtrlGrip);
      heldLeftGripTarget = leftCtrlGrip;

      holder.add(orient);
      rig.spineGroup.add(holder);
      heldPropParent = rig.spineGroup;
      heldPropGroup = holder;
      return;
    }

    if (prop === 'semprot') {
      // Backpack tank on torso
      const tankSrc = taniGroup.byId.semprot.root;
      const tankClone = tankSrc.clone(true);
      tankClone.visible = true;
      tankClone.scale.setScalar(rig.id === 'zezen' ? 0.74 : 0.92);
      // Hide stationary side-clipped wand/hose children (last 3 children of buildSemprot)
      const nCh = tankClone.children.length;
      for (let i = Math.max(0, nCh - 4); i < nCh; i++) {
        tankClone.children[i].visible = false;
      }
      const packHolder = new THREE.Group();
      packHolder.name = 'ExploreSprayerPack';
      packHolder.position.set(0, rig.id === 'zezen' ? -0.02 : 0.06, -0.26);
      packHolder.rotation.y = Math.PI;
      packHolder.add(tankClone);
      rig.spineGroup.add(packHolder);
      heldBackpackParent = rig.spineGroup;
      heldBackpackGroup = packHolder;

      // Handheld spray wand anchored cleanly in right palm pointing forward (-Y in elbow/wrist space)
      const wandMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
      const pipeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
      const nozzleMat = new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.3, metalness: 0.8 });
      const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.14, 6, 10), wandMat);
      grip.rotation.x = Math.PI * 0.5;
      holder.add(grip);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.72, 10), pipeMat);
      pipe.position.set(0, -0.38, 0.02);
      holder.add(pipe);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.012, 0.055, 12), nozzleMat);
      tip.position.set(0, -0.75, 0.01);
      tip.rotation.x = Math.PI - 0.22;
      holder.add(tip);

      const sprayCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.95, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xbfe9ff,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      sprayCone.position.set(0, -1.24, -0.09);
      sprayCone.rotation.x = Math.PI - 0.22;
      sprayCone.visible = false;
      holder.add(sprayCone);
      heldSprayCone = sprayCone;

      mountToRightHand();
      return;
    }

    if (prop === 'cangkul') {
      const src = taniGroup.byId.cangkul.root;
      const clone = src.clone(true);
      clone.visible = true;
      const inner = clone.children[0];
      if (inner) {
        inner.rotation.set(0, 0, 0);
        inner.position.set(0, 0, 0);
      }
      const s = rig.id === 'zezen' ? 1.18 : 1.42;
      clone.scale.setScalar(s);
      // Real farmer grip: shaft tilts forward-downward, iron blade faces down toward the ground
      const orient = new THREE.Group();
      orient.rotation.set(0.28, -0.05, 0.14);
      clone.rotation.set(0, Math.PI, 0);
      clone.position.set(0, -1.12 * s, 0);

      const leftGrip = new THREE.Object3D();
      leftGrip.position.set(0, 0.78, 0);
      clone.add(leftGrip);
      heldLeftGripTarget = leftGrip;

      orient.add(clone);
      holder.add(orient);
      mountToRightHand();
      return;
    }

    if (prop === 'sabit') {
      const src = taniGroup.byId.sabit.root;
      const clone = src.clone(true);
      clone.visible = true;
      const hero = clone.children[0];
      if (hero) {
        hero.rotation.set(0, 0, 0);
        hero.position.set(0, 0, 0);
      }
      const s = rig.id === 'zezen' ? 0.48 : 0.58;
      clone.scale.setScalar(s);
      // Forward saber grip: blade extends ahead with sharp concave edge facing inward (+X) for right-to-left reaping sweep
      clone.rotation.set(0, 0, Math.PI);
      clone.position.set(0, 0.18 * s, 0);
      const orient = new THREE.Group();
      orient.rotation.set(0.18, 0, 0);
      orient.add(clone);
      holder.add(orient);
      mountToRightHand();
      return;
    }

    if (
      prop === 'kapak' ||
      prop === 'palu' ||
      prop === 'obeng' ||
      prop === 'bor' ||
      prop === 'teropong' ||
      prop === 'gergaji' ||
      prop === 'lem' ||
      prop === 'lakban' ||
      prop === 'tangga' ||
      prop === 'pancing'
    ) {
      if (prop === 'tangga' && ladderPlaced) {
        // Already leaned against roof/tree in the world, hands stay free to walk & climb!
        return;
      }
      const built = buildRealisticExploreTool(prop);
      heldPropDispose = built.dispose;
      heldSpinPart = built.spinPart ?? null;
      heldRodTipAnchor = built.rodTipAnchor ?? null;
      heldRodFlexGroup = built.rodFlexGroup ?? null;
      if (built.leftGripTarget) {
        heldLeftGripTarget = built.leftGripTarget;
      }
      const orient = new THREE.Group();
      // Tool built in 1:1 world meters (+Z forward, +Y up, +X left); map +Z -> palm -Y (forward), +Y -> palm +Z (up)
      orient.rotation.set(Math.PI * 0.5, 0, 0);
      const toolMeterScale = (rig.id === 'zezen' ? 0.86 : 1.0) / EXPLORE_HUMAN_SCALE;
      orient.scale.setScalar(toolMeterScale);
      if (prop === 'tangga') {
        // Carry folded extension ladder tucked naturally at side/hip
        orient.rotation.set(Math.PI * 0.45, 0, 0.12);
        orient.position.set(-0.08, -0.04, 0.12);
      }
      orient.add(built.root);
      holder.add(orient);
      mountToRightHand();
      return;
    }

    const sr = senjataGroup.byId[prop];
    const weaponPivot = sr.root.children.find((c) => c instanceof THREE.Group);
    const clone = (weaponPivot ?? sr.root).clone(true);
    clone.visible = true;
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);

    // Find invisible muzzle-flash child group inside cloned weapon for firing effects
    clone.children.forEach((ch) => {
      if (ch instanceof THREE.Group && !ch.visible) {
        heldFlashGroup = ch;
      }
    });

    if (prop === 'tombak') {
      const s = (rig.id === 'zezen' ? 0.72 : 0.86);
      clone.scale.setScalar(s);
      clone.position.set(0, 0.42 * s, 0);

      const leftGrip = new THREE.Object3D();
      leftGrip.position.set(0, 0.36, 0);
      clone.add(leftGrip);
      heldLeftGripTarget = leftGrip;

      // Spearhead (+Y) aimed forward (-Y palm) & slightly upward (+Z palm)
      const orient = new THREE.Group();
      orient.rotation.set(Math.PI - 0.22, 0.04, -0.03);
      orient.add(clone);
      holder.add(orient);
      mountToRightHand();
      return;
    }

    const orient = new THREE.Group();
    // Proper right-handed basis (det = +1): weapon +X (barrel) -> palm -Y (forward), weapon +Y (sights) -> palm +Z (up), weapon +Z -> palm -X (outward)
    const weaponMat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(-1, 0, 0),
    );
    orient.quaternion.setFromRotationMatrix(weaponMat);

    const rigScaleMult = rig.id === 'zezen' ? 0.84 : 1.0;
    const leftGrip = new THREE.Object3D();
    let addLeftGrip = false;

    if (prop === 'pisau') {
      const s = 0.26 * rigScaleMult;
      clone.scale.setScalar(s);
      clone.position.set(0.58 * s, 0, 0);
    } else if (prop === 'pistol') {
      const s = 0.26 * rigScaleMult;
      clone.scale.setScalar(s);
      clone.position.set(0.50 * s, 0.36 * s, 0);
      leftGrip.position.set(-0.42, -0.34, 0.14);
      addLeftGrip = true;
    } else if (prop === 'ak47') {
      const s = 0.44 * rigScaleMult;
      clone.scale.setScalar(s);
      clone.position.set(0.66 * s, 0.26 * s, 0);
      leftGrip.position.set(0.58, 0.04, 0);
      addLeftGrip = true;
    } else if (prop === 'sniper') {
      const s = 0.48 * rigScaleMult;
      clone.scale.setScalar(s);
      clone.position.set(0.84 * s, 0.26 * s, 0);
      leftGrip.position.set(0.45, -0.02, 0.02);
      addLeftGrip = true;
    } else if (prop === 'm14') {
      const s = 0.53 * rigScaleMult;
      clone.scale.setScalar(s);
      clone.position.set(0.76 * s, 0.20 * s, 0);
      leftGrip.position.set(0.52, 0.02, 0.02);
      addLeftGrip = true;
    } else {
      // plasma
      const s = 0.46 * rigScaleMult;
      clone.scale.setScalar(s);
      clone.position.set(0.62 * s, 0.30 * s, 0);
      leftGrip.position.set(0.52, -0.04, 0.02);
      addLeftGrip = true;
    }

    if (addLeftGrip) {
      clone.add(leftGrip);
      heldLeftGripTarget = leftGrip;
    }

    orient.add(clone);
    holder.add(orient);
    mountToRightHand();
  };

  const restoreExploreRigsAndVehicles = (clearParked = true) => {
    detachHeldProp();
    resetFishingState(false);
    ladderPlaced = false;
    ladderClimbing = false;
    worldLadder.root.visible = false;
    if (Math.abs(camera.fov - baseCameraFov) > 0.05) {
      camera.fov = baseCameraFov;
      camera.updateProjectionMatrix();
    }
    rigs.forEach((r) => {
      if (r.root.parent !== scene) scene.add(r.root);
      r.root.scale.setScalar(1);
      r.root.rotation.x = 0;
      r.root.rotation.z = 0;
      const baseHip = rigBaseHipY.get(r.id as ExploreActorId);
      if (baseHip !== undefined) r.hipsGroup.position.y = baseHip;
      r.hipsGroup.position.x = 0;
      r.hipsGroup.position.z = 0;
      r.hipsGroup.rotation.set(0, 0, 0);
      const blend = rigStanceBlend.get(r.id);
      if (blend) {
        blend.crouch = 0;
        blend.prone = 0;
        blend.air = 0;
      }
      r.root.userData.groundLiftY = 0;
      if (r.humanMotion) {
        r.humanMotion.initialized = false;
        r.humanMotion.hipsPosX = 0;
        r.humanMotion.hipsPosZ = 0;
        r.humanMotion.squashY = 0;
        r.humanMotion.squashVel = 0;
        r.humanMotion.prevJumpY = 0;
        r.humanMotion.painWeight = 0;
        r.humanMotion.stealthFaceWeight = 0;
        r.humanMotion.surpriseFaceWeight = 0;
        r.humanMotion.happyFaceWeight = 0;
      }
    });
    sepeda.root.visible = false;
    scoopy.root.visible = false;
    scoopy.root.scale.setScalar(1);
    armadaGroup.byId.ufo.root.scale.setScalar(UFO_SCALE);
    armadaGroup.byId.roket.root.scale.setScalar(ROKET_SCALE);
    armadaGroup.byId.robot.root.scale.setScalar(ROBOT_SCALE);
    armadaGroup.roketParts?.setForceCanopyOpen(false);
    armadaGroup.roketParts?.setEngineState('auto');
    armadaGroup.robotParts?.setForceHatchOpen(false);
    (['traktor', 'transplanter', 'harvester', 'drone'] as const).forEach((tid) => {
      const tr = taniGroup.byId[tid];
      tr.root.scale.setScalar(1);
    });
    if (clearParked) {
      parkedVehicles.clear();
    }
  };

  const emitDoorPrompt = (forcePrompt?: ExploreDoorPrompt | null) => {
    if (!doorPromptCb) return;
    if (!exploreMode) {
      if (lastDoorPromptKey !== '') {
        lastDoorPromptKey = '';
        doorPromptCb(null);
      }
      return;
    }
    const isFlying =
      exploreVehicle === 'roket' || exploreVehicle === 'ufo' || exploreVehicle === 'drone';
    const nextPrompt: ExploreDoorPrompt | null =
      forcePrompt !== undefined
        ? forcePrompt
        : isFlying
          ? null
          : (() => {
              const nearest = findNearestDoor(explorePos.x, explorePos.z, 2.35);
              if (!nearest) return null;
              return {
                id: nearest.id,
                label: nearest.label,
                open: doorOpenState[nearest.id],
              };
            })();
    const key = nextPrompt ? `${nextPrompt.id}:${nextPrompt.open ? '1' : '0'}` : '';
    if (key !== lastDoorPromptKey) {
      lastDoorPromptKey = key;
      doorPromptCb(nextPrompt);
    }
  };

  const getParkedVehicleCollisionRadius = (vid: ExploreMountableVehicle): number => {
    if (vid === 'roket') return 2.55;
    if (vid === 'harvester') return 1.75;
    if (vid === 'robot') return 1.65;
    if (vid === 'ufo') return 1.55;
    if (vid === 'transplanter') return 1.05;
    if (vid === 'traktor') return 0.95;
    if (vid === 'drone') return 0.85;
    return 0.58;
  };

  const getVehicleDismountClearance = (vid: ExploreMountableVehicle): number => {
    if (vid === 'roket') return 4.6;
    if (vid === 'robot') return 3.2;
    if (vid === 'harvester') return 2.9;
    if (vid === 'ufo') return 2.7;
    if (vid === 'transplanter') return 1.9;
    if (vid === 'traktor') return 1.85;
    if (vid === 'drone') return 1.4;
    return 1.2;
  };

  const isSpotBlockedByParkedVehicles = (x: number, z: number, actorRadius: number): boolean => {
    let blocked = false;
    parkedVehicles.forEach((st, vid) => {
      if (blocked) return;
      const minDist = getParkedVehicleCollisionRadius(vid) + actorRadius;
      if (Math.hypot(x - st.x, z - st.z) < minDist) {
        blocked = true;
      }
    });
    return blocked;
  };

  const findSafeDismountSpot = (
    vid: ExploreMountableVehicle,
    vx: number,
    vz: number,
    vyaw: number,
  ): { x: number; y: number; z: number } => {
    const clearance = getVehicleDismountClearance(vid);
    const minAway = getParkedVehicleCollisionRadius(vid) + 0.55;
    const actorRadius = 0.24;
    const localAngles =
      vid === 'traktor'
        ? [Math.PI, Math.PI * 0.75, -Math.PI * 0.75, Math.PI * 0.5, -Math.PI * 0.5, 0]
        : [
            Math.PI * 0.5,
            -Math.PI * 0.5,
            Math.PI,
            Math.PI * 0.25,
            -Math.PI * 0.25,
            Math.PI * 0.75,
            -Math.PI * 0.75,
            0,
          ];
    const distScales = [1.0, 1.35, 1.75];

    for (const scale of distScales) {
      const dist = clearance * scale;
      for (const relAng of localAngles) {
        const ang = vyaw + relAng;
        const cx = vx + Math.sin(ang) * dist;
        const cz = vz + Math.cos(ang) * dist;
        if (Math.hypot(cx - vx, cz - vz) < minAway) continue;
        if (!isOnWalkableGround(cx, cz)) continue;
        if (isPointBlockedByStudio(cx, cz, actorRadius, doorOpenState, exploreActorId, getStudioGroundY(cx, cz))) continue;
        if (isSpotBlockedByParkedVehicles(cx, cz, actorRadius)) continue;
        return { x: cx, y: getStudioGroundY(cx, cz), z: cz };
      }
    }

    // Fallback if vehicle parked deep inside wet sawah: scan nearest dry pematang point outside vehicle hull
    const zOffsets = [0, clearance, -clearance, clearance * 1.6, -clearance * 1.6, clearance * 2.4, -clearance * 2.4];
    for (const dz of zOffsets) {
      const safeZ = THREE.MathUtils.clamp(vz + dz, -35.0, 10.5);
      const px = getPematangCenterX(safeZ);
      if (Math.hypot(px - vx, safeZ - vz) < minAway) continue;
      if (!isOnWalkableGround(px, safeZ)) continue;
      if (isPointBlockedByStudio(px, safeZ, actorRadius, doorOpenState, exploreActorId, getStudioGroundY(px, safeZ))) continue;
      if (isSpotBlockedByParkedVehicles(px, safeZ, actorRadius)) continue;
      return { x: px, y: getStudioGroundY(px, safeZ), z: safeZ };
    }

    // Safe village yard fallback
    return { x: 21.3, y: getStudioGroundY(21.3, 7.6), z: 7.6 };
  };

  const findNearestParkedVehicle = (): ExploreMountableVehicle | null => {
    if (!exploreMode || exploreVehicle !== 'foot' || parkedVehicles.size === 0) return null;
    let bestId: ExploreMountableVehicle | null = null;
    let bestDist = Infinity;
    parkedVehicles.forEach((st, vid) => {
      const maxRange =
        vid === 'roket'
          ? 5.4
          : vid === 'robot'
            ? 4.0
            : vid === 'harvester'
              ? 3.8
              : vid === 'ufo'
                ? 3.6
                : vid === 'transplanter'
                  ? 3.0
                  : vid === 'drone'
                    ? 2.8
                    : vid === 'traktor'
                      ? 2.6
                      : 2.35;
      const dist = Math.hypot(explorePos.x - st.x, explorePos.z - st.z);
      if (dist <= maxRange && dist < bestDist) {
        bestDist = dist;
        bestId = vid;
      }
    });
    return bestId;
  };

  const emitVehiclePrompt = () => {
    if (!vehiclePromptCb) return;
    if (!exploreMode || exploreVehicle !== 'foot') {
      if (lastVehiclePromptKey !== '') {
        lastVehiclePromptKey = '';
        vehiclePromptCb(null);
      }
      return;
    }
    const nearest = findNearestParkedVehicle();
    const label = nearest ? (EXPLORE_VEHICLES.find((v) => v.id === nearest)?.label ?? nearest) : '';
    const key = nearest ?? '';
    if (key !== lastVehiclePromptKey) {
      lastVehiclePromptKey = key;
      vehiclePromptCb(nearest ? { id: nearest, label } : null);
    }
  };

  const renderParkedExploreVehicles = (dt: number, elapsed: number) => {
    parkedVehicles.forEach((st, vid) => {
      if (vid === exploreVehicle) return;
      if (vid === 'scoopy') {
        scoopy.root.visible = true;
        scoopy.root.scale.setScalar(EXPLORE_SCOOPY_SCALE);
        scoopy.root.position.set(st.x, st.y, st.z);
        scoopy.root.rotation.y = st.yaw;
        scoopy.beamMesh.visible = currentTheme === 'dark';
      } else if (vid === 'sepeda') {
        sepeda.root.visible = true;
        sepeda.root.position.set(st.x, st.y, st.z);
        sepeda.root.rotation.y = st.yaw;
      } else if (vid === 'roket') {
        const roketRig = armadaGroup.byId.roket;
        setArmadaVisible(roketRig, true);
        roketRig.contactShadow.visible = false;
        roketRig.root.scale.setScalar(ROKET_SCALE * EXPLORE_HUMAN_SCALE);
        roketRig.root.position.set(st.x, st.y, st.z);
        roketRig.root.rotation.y = st.yaw;
        armadaGroup.roketParts?.setForceCanopyOpen(true);
        armadaGroup.roketParts?.setEngineState('off');
        roketRig.update(dt, elapsed, 'idle', currentExpression, false);
      } else if (vid === 'robot') {
        const robotRig = armadaGroup.byId.robot;
        setArmadaVisible(robotRig, true);
        robotRig.contactShadow.visible = false;
        robotRig.root.scale.setScalar(ROBOT_SCALE * EXPLORE_HUMAN_SCALE);
        robotRig.root.position.set(st.x, st.y, st.z);
        robotRig.root.rotation.y = st.yaw;
        armadaGroup.robotParts?.setForceHatchOpen(true);
        robotRig.update(dt, elapsed, 'idle', currentExpression, false);
      } else if (vid === 'ufo') {
        const ufoRig = armadaGroup.byId.ufo;
        setArmadaVisible(ufoRig, true);
        ufoRig.contactShadow.visible = false;
        ufoRig.root.scale.setScalar(0.78);
        ufoRig.root.position.set(st.x, st.y + Math.sin(elapsed * 2.0) * 0.08, st.z);
        ufoRig.root.rotation.y = st.yaw;
        ufoRig.update(dt, elapsed, 'idle', currentExpression, false);
      } else if (
        vid === 'traktor' ||
        vid === 'transplanter' ||
        vid === 'harvester' ||
        vid === 'drone'
      ) {
        const tr = taniGroup.byId[vid];
        setTaniVisible(tr, true);
        tr.contactShadow.visible = false;
        const sc =
          vid === 'transplanter' ? 1.05 : vid === 'harvester' ? 0.95 : vid === 'drone' ? 0.85 : 1.0;
        tr.root.scale.setScalar(sc);
        tr.root.position.set(st.x, st.y, st.z);
        tr.root.rotation.y = st.yaw;
        if (vid === 'drone') {
          tr.updateOperate?.(dt, elapsed, 0, false, false);
        } else {
          tr.updateOperate?.(dt, elapsed, 0, false, false);
        }
      }
    });
  };

  const snapExploreCamera = () => {
    const isFlying =
      exploreVehicle === 'roket' || exploreVehicle === 'ufo' || exploreVehicle === 'drone';
    const dist =
      exploreVehicle === 'roket'
        ? 9.2
        : exploreVehicle === 'harvester'
          ? 7.6
          : exploreVehicle === 'robot'
            ? 7.4
            : exploreVehicle === 'ufo'
              ? 7.0
              : exploreVehicle === 'drone'
                ? 5.4
                : exploreVehicle === 'transplanter'
                  ? 5.0
                  : exploreVehicle === 'traktor'
                    ? 4.6
                    : exploreVehicle === 'scoopy' || exploreVehicle === 'sepeda'
                      ? 3.8
                      : 3.25;
    const height =
      isFlying
        ? exploreVehicle === 'drone'
          ? 2.0
          : 3.25
        : exploreVehicle === 'harvester' || exploreVehicle === 'robot'
          ? 3.5
          : exploreVehicle === 'transplanter'
            ? 2.35
            : exploreVehicle === 'traktor'
              ? 2.15
              : 1.72;
    const lookY =
      isFlying
        ? explorePos.y + (exploreVehicle === 'drone' ? 0.55 : 0.9)
        : exploreVehicle === 'harvester'
          ? explorePos.y + 1.55
          : exploreVehicle === 'robot'
            ? explorePos.y + 2.2
            : explorePos.y + 1.05;
    const backX = -Math.sin(exploreYaw) * dist;
    const backZ = -Math.cos(exploreYaw) * dist;
    transitionGoalTarget.set(explorePos.x, lookY, explorePos.z);
    transitionGoalPos.set(explorePos.x + backX, explorePos.y + height, explorePos.z + backZ);
    const radialDist = Math.hypot(dist, explorePos.y + height - lookY);
    exploreTargetDist = radialDist;
    exploreCurrentDist = radialDist;
    exploreLastAppliedDist = radialDist;
    exploreManualOrbitCooldown = 0;
    camTransitioning = true;
  };

  const getFarmGroundY = (x: number, z: number) => {
    const gy = getStudioGroundY(x, z);
    if (!isOnWalkableGround(x, z)) return -0.02;
    return gy;
  };

  const syncExploreSetup = (recenterCam: boolean) => {
    restoreExploreRigsAndVehicles(false);
    hideAllHorror();
    hideAllArmada();
    hideAllSenjata();
    hideAllTani();
    ensureLokasiBuilt().studio.root.visible = true;
    floorMesh.visible = false;
    rigs.forEach((r) => setRigVisible(r, false));

    const actor = actorRigById(exploreActorId);
    const isFlying =
      exploreVehicle === 'roket' || exploreVehicle === 'ufo' || exploreVehicle === 'drone';
    const isFarmGround =
      exploreVehicle === 'traktor' ||
      exploreVehicle === 'transplanter' ||
      exploreVehicle === 'harvester';
    if (exploreVehicle !== 'foot') {
      parkedVehicles.delete(exploreVehicle);
      exploreStance = 'stand';
      exploreJumpOffset = 0;
      exploreJumpVel = 0;
      exploreBaseFallVel = 0;
      exploreGrounded = true;
    }

    if (isFlying) {
      const minFlyY = exploreVehicle === 'drone' ? 2.4 : 2.8;
      const defFlyY = exploreVehicle === 'drone' ? 3.1 : 4.2;
      if (explorePos.y < minFlyY) explorePos.y = defFlyY;
    } else if (isFarmGround) {
      explorePos.y = getFarmGroundY(explorePos.x, explorePos.z);
    } else if (!ladderClimbing) {
      explorePos.y = getStudioGroundY(explorePos.x, explorePos.z, explorePos.y);
    }

    if (exploreVehicle === 'foot') {
      setRigVisible(actor, true);
      actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
      actor.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      actor.root.rotation.y = exploreYaw;
      attachExploreProp(actor, exploreProp);
    } else if (exploreVehicle === 'scoopy') {
      scoopy.root.visible = true;
      scoopy.root.scale.setScalar(EXPLORE_SCOOPY_SCALE);
      scoopy.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      scoopy.root.rotation.y = exploreYaw;
      setRigVisible(actor, true);
      actor.contactShadow.visible = false;
      actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
      if (exploreProp === 'caping') attachExploreProp(actor, 'caping');
    } else if (exploreVehicle === 'sepeda') {
      sepeda.root.visible = true;
      sepeda.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      sepeda.root.rotation.y = exploreYaw;
      setRigVisible(actor, true);
      actor.contactShadow.visible = false;
      actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
      if (exploreProp === 'caping') attachExploreProp(actor, 'caping');
    } else if (exploreVehicle === 'traktor') {
      const tr = taniGroup.byId.traktor;
      setTaniVisible(tr, true);
      tr.contactShadow.visible = false;
      tr.root.scale.setScalar(1.0);
      tr.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      tr.root.rotation.y = exploreYaw;
      setRigVisible(actor, true);
      actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
      if (exploreProp === 'caping') attachExploreProp(actor, 'caping');
    } else if (exploreVehicle === 'transplanter') {
      const tr = taniGroup.byId.transplanter;
      setTaniVisible(tr, true);
      tr.contactShadow.visible = false;
      tr.root.scale.setScalar(1.05);
      tr.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      tr.root.rotation.y = exploreYaw;
      setRigVisible(actor, true);
      actor.contactShadow.visible = false;
      actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
      if (exploreProp === 'caping') attachExploreProp(actor, 'caping');
    } else if (exploreVehicle === 'harvester') {
      const tr = taniGroup.byId.harvester;
      setTaniVisible(tr, true);
      tr.contactShadow.visible = false;
      tr.root.scale.setScalar(0.95);
      tr.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      tr.root.rotation.y = exploreYaw;
      setRigVisible(actor, true);
      actor.contactShadow.visible = false;
      actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
    } else if (exploreVehicle === 'drone') {
      const tr = taniGroup.byId.drone;
      setTaniVisible(tr, true);
      tr.contactShadow.visible = false;
      tr.root.scale.setScalar(0.85);
      tr.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      tr.root.rotation.y = exploreYaw;
      // Pilot stands safely on ground holding Remote Drone
      setRigVisible(actor, true);
      actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
      actor.root.position.set(dronePilotPos.x, dronePilotPos.y, dronePilotPos.z);
      actor.root.rotation.y = dronePilotYaw;
      attachExploreProp(actor, 'controller');
    } else if (exploreVehicle === 'roket') {
      const roketRig = armadaGroup.byId.roket;
      setArmadaVisible(roketRig, true);
      roketRig.contactShadow.visible = false;
      roketRig.root.scale.setScalar(ROKET_SCALE * EXPLORE_HUMAN_SCALE);
      roketRig.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      roketRig.root.rotation.y = exploreYaw;
      armadaGroup.roketParts?.setForceCanopyOpen(false);
      armadaGroup.roketParts?.setEngineState('running');
      if (armadaGroup.roketParts) {
        armadaGroup.roketParts.shipPivot.add(actor.root);
        actor.root.visible = true;
        actor.contactShadow.visible = false;
        actor.root.scale.setScalar(1 / ROKET_SCALE);
        actor.root.position.set(0, 0.307, 0.46);
        actor.root.rotation.set(0, 0, 0);
      }
    } else if (exploreVehicle === 'robot') {
      const robotRig = armadaGroup.byId.robot;
      setArmadaVisible(robotRig, true);
      robotRig.contactShadow.visible = false;
      robotRig.root.scale.setScalar(ROBOT_SCALE * EXPLORE_HUMAN_SCALE);
      robotRig.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      robotRig.root.rotation.y = exploreYaw;
      armadaGroup.robotParts?.setForceHatchOpen(false);
      if (armadaGroup.robotParts) {
        armadaGroup.robotParts.spineGroup.add(actor.root);
        actor.root.visible = true;
        actor.contactShadow.visible = false;
        actor.root.scale.setScalar(1 / ROBOT_SCALE);
        actor.root.position.set(0, 0.30, 0.28);
        actor.root.rotation.set(0, 0, 0);
      }
    } else if (exploreVehicle === 'ufo') {
      const ufoRig = armadaGroup.byId.ufo;
      setArmadaVisible(ufoRig, true);
      ufoRig.contactShadow.visible = false;
      ufoRig.root.scale.setScalar(0.78);
      ufoRig.root.position.set(explorePos.x, explorePos.y, explorePos.z);
      ufoRig.root.rotation.y = exploreYaw;
    }

    renderParkedExploreVehicles(0.016, elapsedTime);

    controls.enablePan = false;
    controls.enableZoom = true;
    controls.zoomSpeed = 1.25;
    controls.minDistance = 0.65;
    controls.maxDistance = 135.0;
    controls.maxPolarAngle = Math.PI * 0.485;
    updateShadowBounds('large');
    if (recenterCam) snapExploreCamera();
    emitDoorPrompt();
    emitVehiclePrompt();
  };

  const computeLadderGeometryFromTarget = (
    target: ReturnType<typeof findNearestClimbableTarget>,
    customHeight?: number,
  ) => {
    if (target) {
      const dx = explorePos.x - target.x;
      const dz = explorePos.z - target.z;
      const d = Math.hypot(dx, dz);
      const ux = d > 0.15 ? dx / d : -Math.sin(exploreYaw);
      const uz = d > 0.15 ? dz / d : -Math.cos(exploreYaw);

      const topRadius =
        target.kind === 'roof' ? Math.max(1.4, target.radius * 0.90) : Math.max(0.55, target.radius * 0.62);
      const topX = target.x + ux * topRadius;
      const topZ = target.z + uz * topRadius;
      const surfaceTopY = getStudioGroundY(topX, topZ, target.topY + 0.5);
      const topReachY = Math.max(target.kind === 'roof' ? 2.4 : 3.2, surfaceTopY + 0.28);

      const footOutward = topRadius + 1.38;
      const baseX = target.x + ux * footOutward;
      const baseZ = target.z + uz * footOutward;
      const baseY = getStudioGroundY(baseX, baseZ, 0.2);

      const dy = Math.max(1.6, topReachY - baseY);
      const horiz = Math.hypot(topX - baseX, topZ - baseZ);
      const autoHeight = THREE.MathUtils.clamp(Math.hypot(horiz, dy) + 0.15, 1.8, 10.6);
      ladderHeightM = customHeight !== undefined ? THREE.MathUtils.clamp(customHeight, 1.8, 10.6) : autoHeight;
      ladderTiltRad = THREE.MathUtils.clamp(Math.atan2(horiz, dy), 0.16, 0.44);
      ladderYaw = Math.atan2(topX - baseX, topZ - baseZ);
      ladderTargetLabel = target.label;

      ladderBasePos.set(baseX, baseY, baseZ);
      ladderTopPos.set(
        baseX + Math.sin(ladderYaw) * Math.sin(ladderTiltRad) * ladderHeightM,
        baseY + Math.cos(ladderTiltRad) * ladderHeightM,
        baseZ + Math.cos(ladderYaw) * Math.sin(ladderTiltRad) * ladderHeightM,
      );
      if (target.kind === 'palm' && target.radius <= 1.65) {
        ladderLandPos.set(target.landX, target.landY + 0.12, target.landZ);
      } else {
        ladderLandPos.set(
          topX - ux * 0.65,
          Math.max(surfaceTopY, target.landY - 1.2) + 0.14,
          topZ - uz * 0.65,
        );
      }
    } else {
      const fwdX = Math.sin(exploreYaw);
      const fwdZ = Math.cos(exploreYaw);
      const baseX = explorePos.x + fwdX * 0.72;
      const baseZ = explorePos.z + fwdZ * 0.72;
      const baseY = getStudioGroundY(baseX, baseZ, explorePos.y);
      ladderHeightM = customHeight !== undefined ? THREE.MathUtils.clamp(customHeight, 1.8, 10.6) : ladderHeightM;
      ladderTiltRad = 0.28;
      ladderYaw = exploreYaw;
      ladderTargetLabel = 'Tangga Bebas';
      ladderBasePos.set(baseX, baseY, baseZ);
      ladderTopPos.set(
        baseX + Math.sin(ladderYaw) * Math.sin(ladderTiltRad) * ladderHeightM,
        baseY + Math.cos(ladderTiltRad) * ladderHeightM,
        baseZ + Math.cos(ladderYaw) * Math.sin(ladderTiltRad) * ladderHeightM,
      );
      const freeTopGroundY = getStudioGroundY(ladderTopPos.x, ladderTopPos.z, ladderTopPos.y + 0.4);
      ladderLandPos.set(
        ladderTopPos.x + fwdX * 0.55,
        Math.max(ladderTopPos.y - 0.15, freeTopGroundY),
        ladderTopPos.z + fwdZ * 0.55,
      );
    }

    worldLadder.setHeight(ladderHeightM);
    worldLadder.root.position.copy(ladderBasePos);
    worldLadder.root.rotation.order = 'YXZ';
    worldLadder.root.rotation.set(ladderTiltRad, ladderYaw, 0);
  };

  const emitFishingStatus = (nearWater: boolean) => {
    if (!fishingStatusCb) return;
    if (!exploreMode || exploreVehicle !== 'foot' || exploreProp !== 'pancing') {
      if (lastFishingStatusKey !== '') {
        lastFishingStatusKey = '';
        fishingStatusCb(null);
      }
      return;
    }
    const key = `${nearWater ? 1 : 0}:${fishingPhase}:${fishingFishCount}:${fishingLastCatchName ?? ''}`;
    if (key !== lastFishingStatusKey) {
      lastFishingStatusKey = key;
      fishingStatusCb({
        nearWater,
        phase: fishingPhase,
        fishCount: fishingFishCount,
        lastCatchName: fishingLastCatchName,
      });
    }
  };

  const emitLadderStatus = (nearestTarget: ReturnType<typeof findNearestClimbableTarget>) => {
    if (!ladderStatusCb) return;
    if (!exploreMode || exploreVehicle !== 'foot' || (exploreProp !== 'tangga' && !ladderPlaced && !ladderClimbing)) {
      if (lastLadderStatusKey !== '') {
        lastLadderStatusKey = '';
        ladderStatusCb(null);
      }
      return;
    }
    const label = ladderPlaced ? ladderTargetLabel : (nearestTarget?.label ?? 'Tangga Bebas');
    const hRound = Math.round(ladderHeightM * 10) / 10;
    const key = `${ladderPlaced ? 1 : 0}:${ladderClimbing ? 1 : 0}:${nearestTarget ? 1 : 0}:${label ?? ''}:${hRound}`;
    if (key !== lastLadderStatusKey) {
      lastLadderStatusKey = key;
      ladderStatusCb({
        placed: ladderPlaced,
        canPlace: true,
        climbing: ladderClimbing,
        targetLabel: label,
        heightM: hRound,
      });
    }
  };

  const _camForward = new THREE.Vector3();
  const _camRight = new THREE.Vector3();
  const _moveVec = new THREE.Vector3();
  const _worldUp = new THREE.Vector3(0, 1, 0);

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

    // Scenic celestial arc framed clearly in the -Z horizon sky above the rice fields & mountains!
    const orbitR = 380.0;
    const sunElev = Math.sin(currentCycleAngle);
    const sx = Math.cos(currentCycleAngle) * (orbitR * 0.44);
    const sy = sunElev * (orbitR * 0.56);
    const sz = -Math.sqrt(Math.max(4000, orbitR * orbitR - sx * sx - sy * sy));

    sunGroup.position.set(sx, sy, sz);
    // Frame the Full Moon visibly right above Rumah Desa & the mountain ridge in the -Z night sky!
    const moonElev = -sunElev;
    const mx = -sx * 0.65 + 68;
    const my = THREE.MathUtils.clamp(moonElev * 96 + (moonElev > 0 ? 12 : -40), -60, 108);
    const mz = -Math.sqrt(Math.max(4000, orbitR * orbitR - mx * mx - my * my));
    moonGroup.position.set(mx, my, mz);

    sunGroup.visible = sy > -24.0;
    moonGroup.visible = moonElev > -0.04;
    moonGroup.lookAt(0, 0, 0);

    // Directional key light shines from an angled elevated key position so EVERY shadow falls sharply & visibly across the ground!
    const sunDominant = sy >= -10.0;
    if (sunDominant) {
      // High crisp diagonal sunlight in Siang, long low golden-hour raking light in Sore!
      const elevNorm = THREE.MathUtils.clamp(sy / (orbitR * 0.62), 0.14, 1.0);
      const lowFactor = 1.0 - elevNorm;
      _celDir.set(
        THREE.MathUtils.lerp(0.54, -0.78, lowFactor),
        THREE.MathUtils.lerp(0.76, 0.28, lowFactor),
        THREE.MathUtils.lerp(0.42, -0.45, lowFactor),
      ).normalize();
    } else {
      // Crisp silvery-blue angled moonlight casting unmistakable blue-black night shadows!
      _celDir.set(0.52, 0.48, -0.68).normalize();
    }

    if (exploreMode) {
      keyLight.target.position.set(explorePos.x, explorePos.y + 0.8, explorePos.z);
    }
    const shadowDist = currentShadowMode === 'large' ? 78.0 : currentShadowMode === 'medium' ? 52.0 : 14.0;
    keyLight.position.copy(keyLight.target.position).addScaledVector(_celDir, shadowDist);
    keyLight.target.updateMatrixWorld();

    // Weights interpolation based on sun elevation
    const syNorm = sunElev;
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
    if (lokasiGroup) lokasiGroup.studio.setAtmosphere(wSiang, wSore, wMalam);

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
    const targetEnvIntensity =
      pDay.envIntensity * wSiang +
      pDusk.envIntensity * wSore +
      pNight.envIntensity * wMalam;
    const targetExposure =
      pDay.exposure * wSiang +
      pDusk.exposure * wSore +
      pNight.exposure * wMalam;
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
    (scene.fog as THREE.FogExp2).color.lerp(_targetFog, k);
    floorMat.color.lerp(_targetFloor, k);
    hemiLight.color.lerp(_targetHemiSky, k);
    hemiLight.groundColor.lerp(_targetHemiGround, k);
    hemiLight.intensity = damp(hemiLight.intensity, targetHemiIntensity, 6.5, dt);
    scene.environmentIntensity = damp(scene.environmentIntensity, targetEnvIntensity, 6.5, dt);
    renderer.toneMappingExposure = damp(renderer.toneMappingExposure, targetExposure, 6.5, dt);
    keyLight.color.lerp(_targetKeyColor, k);
    keyLight.intensity = damp(keyLight.intensity, targetKeyIntensity, 6.5, dt);
    fillLight.color.lerp(_targetFillColor, k);
    fillLight.intensity = damp(fillLight.intensity, targetFillIntensity, 6.5, dt);
    rimLight.color.lerp(_targetRimColor, k);
    rimLight.intensity = damp(rimLight.intensity, targetRimIntensity, 6.5, dt);

    // --- Studio Stage Lighting (Solo Previews & Wide Group Showcases) ---
    const isLokasi = isLokasiView(activeCharacter);
    const isStudioGroup =
      !exploreMode &&
      !isLokasi &&
      (activeCharacter === 'all' ||
        activeCharacter === 'seram' ||
        activeCharacter === 'armada' ||
        activeCharacter === 'senjata' ||
        activeCharacter === 'tani');

    const isSoloPreview =
      !exploreMode &&
      !isLokasi &&
      !isStudioGroup;

    if (isLokasi || exploreMode) {
      // In Lokasi or Explore Mode: strictly 0 to preserve authentic outdoor rural night ambiance
      previewLampGroup.visible = false;
      studioGalleryLampsGroup.visible = false;
      previewHeadSpot.intensity = 0.0;
      previewFaceFill.intensity = 0.0;
      previewLampGlowMat.emissiveIntensity = 0.0;
      studioGalleryCenter.intensity = 0.0;
      studioGalleryLeft.intensity = 0.0;
      studioGalleryRight.intensity = 0.0;
      studioGalleryFarLeft.intensity = 0.0;
      studioGalleryFarRight.intensity = 0.0;
      studioGalleryFrontFill.intensity = 0.0;
      studioGalleryBackRim.intensity = 0.0;
      galleryLampGlowMat.emissiveIntensity = 0.0;
    } else {
      // Solo preview overhead lamp logic
      const previewLampTargetY =
        activeCharacter === 'zezen' || activeCharacter === 'tuyul' || activeCharacter === 'suster' || activeCharacter === 'anjing'
          ? 3.15
          : activeCharacter === 'dekdun'
            ? 3.65
            : activeCharacter === 'omyek'
              ? 4.65
              : activeCharacter === 'roket' || activeCharacter === 'robot' || activeCharacter === 'ufo'
                ? 8.8
                : activeCharacter === 'maop' || activeCharacter === 'kingkong'
                  ? 5.8
                  : activeCharacter === 'saung'
                    ? 6.4
                    : activeCharacter === 'harvester' || activeCharacter === 'traktor' || activeCharacter === 'transplanter' || activeCharacter === 'sawah_lumpur' || activeCharacter === 'sawah_hijau' || activeCharacter === 'sawah_kuning'
                      ? 5.2
                      : isSenjataId(activeCharacter) || isTaniId(activeCharacter)
                        ? 3.45
                        : 4.38;
      const isBigPreview =
        activeCharacter === 'roket' ||
        activeCharacter === 'robot' ||
        activeCharacter === 'ufo' ||
        activeCharacter === 'maop' ||
        activeCharacter === 'kingkong' ||
        activeCharacter === 'harvester' ||
        activeCharacter === 'saung' ||
        activeCharacter === 'traktor' ||
        activeCharacter === 'transplanter';
      const previewNightBoost = currentTheme === 'dark' ? Math.max(wMalam, 0.88) : wMalam;
      const previewSpotTarget = isSoloPreview
        ? (isBigPreview ? 2.2 : 1.2) * (wSiang * 1.6 + wSore * 9.5 + previewNightBoost * 28.0)
        : 0.0;
      const previewFillTarget = isSoloPreview
        ? (isBigPreview ? 2.0 : 1.2) * (wSiang * 0.5 + wSore * 3.5 + previewNightBoost * 10.5)
        : 0.0;
      const previewGlowTarget = isSoloPreview
        ? wSiang * 0.35 + wSore * 1.15 + previewNightBoost * 2.6
        : 0.0;

      previewLampGroup.visible = isSoloPreview;
      previewLampGroup.position.y = damp(previewLampGroup.position.y, previewLampTargetY, 8.0, dt);
      previewHeadSpot.position.set(0, previewLampGroup.position.y - 0.1, isBigPreview ? 1.8 : 0.65);
      previewHeadSpot.distance = isBigPreview ? 36.0 : 22.0;
      previewHeadSpot.target.position.set(0, isBigPreview ? 2.4 : 1.45, 0);
      previewHeadSpot.target.updateMatrixWorld();
      previewFaceFill.position.set(0.35, previewLampGroup.position.y - 0.72, isBigPreview ? 4.8 : 2.35);
      previewFaceFill.distance = isBigPreview ? 28.0 : 14.0;
      previewHeadSpot.intensity = damp(previewHeadSpot.intensity, previewSpotTarget, 6.5, dt);
      previewFaceFill.intensity = damp(previewFaceFill.intensity, previewFillTarget, 6.5, dt);
      previewLampGlowMat.emissiveIntensity = damp(previewLampGlowMat.emissiveIntensity, previewGlowTarget, 6.5, dt);

      // Studio Gallery lighting rig logic for groups (seram, armada, senjata, tani, all)
      studioGalleryLampsGroup.visible = isStudioGroup;
      let centerTarget = 0.0;
      let leftTarget = 0.0;
      let rightTarget = 0.0;
      let farLeftTarget = 0.0;
      let farRightTarget = 0.0;
      let frontFillTarget = 0.0;
      let backRimTarget = 0.0;
      let galleryGlowTarget = 0.0;

      if (isStudioGroup) {
        const groupNightFactor = currentTheme === 'dark' ? Math.max(wMalam, 0.88) : wMalam;
        const groupBaseIntensity = wSiang * 2.8 + wSore * 9.0 + groupNightFactor * 26.0;
        const groupFillIntensity = wSiang * 0.9 + wSore * 2.6 + groupNightFactor * 6.8;
        const groupRimIntensity = wSiang * 0.8 + wSore * 3.2 + groupNightFactor * 10.5;
        galleryGlowTarget = wSiang * 0.4 + wSore * 1.25 + groupNightFactor * 3.0;

        if (activeCharacter === 'seram') {
          // Theatrical spooky showcase: high-contrast cool moonlight + spectral amber
          studioGalleryCenter.color.setHex(0xfef08a);
          studioGalleryLeft.color.setHex(0x93c5fd);
          studioGalleryRight.color.setHex(0xa5b4fc);
          studioGalleryFarLeft.color.setHex(0x7dd3fc);
          studioGalleryFarRight.color.setHex(0x93c5fd);
          studioGalleryFrontFill.color.setHex(0xe2e8f0);
          studioGalleryBackRim.color.setHex(0x60a5fa);

          centerTarget = groupBaseIntensity * 1.2;
          leftTarget = groupBaseIntensity * 1.15;
          rightTarget = groupBaseIntensity * 1.15;
          farLeftTarget = groupBaseIntensity * 0.75;
          farRightTarget = groupBaseIntensity * 0.75;
          frontFillTarget = groupFillIntensity * 1.25;
          backRimTarget = groupRimIntensity * 1.4;
        } else if (activeCharacter === 'armada') {
          // High-tech hangar aerospace lighting: neutral-white & cyan highlights for UFO, Robot, Rocket
          studioGalleryCenter.color.setHex(0xf8fafc);
          studioGalleryLeft.color.setHex(0xffedd5);
          studioGalleryRight.color.setHex(0xf1f5f9);
          studioGalleryFarLeft.color.setHex(0x38bdf8);
          studioGalleryFarRight.color.setHex(0xffedd5);
          studioGalleryFrontFill.color.setHex(0xffffff);
          studioGalleryBackRim.color.setHex(0x0ea5e9);

          centerTarget = groupBaseIntensity * 1.25;
          leftTarget = groupBaseIntensity * 1.15;
          rightTarget = groupBaseIntensity * 1.15;
          farLeftTarget = groupBaseIntensity * 1.6;  // UFO on left wing
          farRightTarget = groupBaseIntensity * 1.9; // Tall Roket on right wing
          frontFillTarget = groupFillIntensity * 1.35;
          backRimTarget = groupRimIntensity * 1.45;
        } else if (activeCharacter === 'senjata') {
          // Precision showroom lighting for firearms and blades
          studioGalleryCenter.color.setHex(0xffedd5);
          studioGalleryLeft.color.setHex(0xfff7ed);
          studioGalleryRight.color.setHex(0xfff7ed);
          studioGalleryFrontFill.color.setHex(0xffffff);
          studioGalleryBackRim.color.setHex(0xdbeafe);

          centerTarget = groupBaseIntensity * 1.15;
          leftTarget = groupBaseIntensity * 1.0;
          rightTarget = groupBaseIntensity * 1.0;
          farLeftTarget = 0.0;
          farRightTarget = 0.0;
          frontFillTarget = groupFillIntensity * 1.15;
          backRimTarget = groupRimIntensity * 1.2;
        } else if (activeCharacter === 'tani') {
          // Warm agrarian exposition hall for tools, harvesters, tractor, drone, saung
          studioGalleryCenter.color.setHex(0xfef3c7);
          studioGalleryLeft.color.setHex(0xffedd5);
          studioGalleryRight.color.setHex(0xffedd5);
          studioGalleryFarLeft.color.setHex(0xfde68a);
          studioGalleryFarRight.color.setHex(0xfde68a);
          studioGalleryFrontFill.color.setHex(0xfffbeb);
          studioGalleryBackRim.color.setHex(0xbfdbfe);

          centerTarget = groupBaseIntensity * 1.25;
          leftTarget = groupBaseIntensity * 1.15;
          rightTarget = groupBaseIntensity * 1.15;
          farLeftTarget = groupBaseIntensity * 0.95;
          farRightTarget = groupBaseIntensity * 0.95;
          frontFillTarget = groupFillIntensity * 1.25;
          backRimTarget = groupRimIntensity * 1.25;
        } else {
          // 'all': Warm group portrait floodlights
          studioGalleryCenter.color.setHex(0xfffbeb);
          studioGalleryLeft.color.setHex(0xfff1f2);
          studioGalleryRight.color.setHex(0xffedd5);
          studioGalleryFrontFill.color.setHex(0xffffff);
          studioGalleryBackRim.color.setHex(0xdbeafe);

          centerTarget = groupBaseIntensity * 1.2;
          leftTarget = groupBaseIntensity * 1.1;
          rightTarget = groupBaseIntensity * 1.1;
          farLeftTarget = 0.0;
          farRightTarget = 0.0;
          frontFillTarget = groupFillIntensity * 1.2;
          backRimTarget = groupRimIntensity * 1.25;
        }
      }

      studioGalleryCenter.intensity = damp(studioGalleryCenter.intensity, centerTarget, 6.5, dt);
      studioGalleryLeft.intensity = damp(studioGalleryLeft.intensity, leftTarget, 6.5, dt);
      studioGalleryRight.intensity = damp(studioGalleryRight.intensity, rightTarget, 6.5, dt);
      studioGalleryFarLeft.intensity = damp(studioGalleryFarLeft.intensity, farLeftTarget, 6.5, dt);
      studioGalleryFarRight.intensity = damp(studioGalleryFarRight.intensity, farRightTarget, 6.5, dt);
      studioGalleryFrontFill.intensity = damp(studioGalleryFrontFill.intensity, frontFillTarget, 6.5, dt);
      studioGalleryBackRim.intensity = damp(studioGalleryBackRim.intensity, backRimTarget, 6.5, dt);
      galleryLampGlowMat.emissiveIntensity = damp(galleryLampGlowMat.emissiveIntensity, galleryGlowTarget, 6.5, dt);
    }

    // Sun & Moon core/halo shifting
    _c1.setHex(pDay.sunColor).multiplyScalar(wSiang);
    _c2.setHex(pDusk.sunColor).multiplyScalar(wSore);
    _c3.setHex(pNight.sunColor).multiplyScalar(wMalam);
    sunCoreMat.color.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.sunCorona).multiplyScalar(wSiang);
    _c2.setHex(pDusk.sunCorona).multiplyScalar(wSore);
    _c3.setHex(pNight.sunCorona).multiplyScalar(wMalam);
    sunCoronaMat.color.copy(_c1).add(_c2).add(_c3);
    sunCoronaMat.opacity = Math.max(0.0, wSiang * 0.72 + wSore * 0.96);
    moonCoronaMat.opacity = Math.max(0.0, wSore * 0.25 + wMalam * 0.92);

    // Dynamic fluffy cumulus cloud tinting (bright white day, fiery amber-coral sunset, dark slate night)
    _c1.setHex(0xffffff).multiplyScalar(wSiang);
    _c2.setHex(0xffab6e).multiplyScalar(wSore);
    _c3.setHex(0x162238).multiplyScalar(wMalam);
    cloudMat.color.copy(_c1).add(_c2).add(_c3);
    _c1.setHex(0xf7fbff).multiplyScalar(wSiang * 0.25);
    _c2.setHex(0xe85a24).multiplyScalar(wSore * 0.52);
    _c3.setHex(0x060c1a).multiplyScalar(wMalam * 0.14);
    cloudMat.emissive.copy(_c1).add(_c2).add(_c3);
    cloudMat.opacity = Math.max(0.32, wSiang * 0.94 + wSore * 0.92 + wMalam * 0.42);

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
    taniGroup.rigs.forEach((tr) => {
      (tr.contactShadow.material as THREE.MeshBasicMaterial).opacity = damp(
        (tr.contactShadow.material as THREE.MeshBasicMaterial).opacity,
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

    const fog = scene.fog as THREE.FogExp2;
    const camDist = camera.position.distanceTo(controls.target);
    const groupView =
      activeCharacter === 'all' ||
      activeCharacter === 'seram' ||
      activeCharacter === 'armada' ||
      activeCharacter === 'senjata' ||
      activeCharacter === 'tani';
    const baseDensity = isLokasi
      ? 0.0028 + wSore * 0.0008 + wMalam * 0.0014
      : groupView
        ? 0.002 + wSore * 0.0006
        : 0.0014 + wSore * 0.0005;
    // Keep hero subjects razor sharp while softening deep horizons across long zoom-outs
    const targetDensity = camDist > 40 ? baseDensity * 0.82 : baseDensity;
    fog.density = damp(fog.density, targetDensity, 5.5, dt);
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

  const updateRig = (
    rig: CharacterRig,
    dt: number,
    rigTalking: boolean,
    seated = false,
    groundOverrideY = 0,
    poseOverride?: Pose,
    holdArmStyle: HoldArmStyle = 'none',
    exploreAction?: {
      jumpY: number;
      stance: ExploreStance;
      backpedal: boolean;
      sprint?: boolean;
      pickupProgress?: number;
      climbing?: boolean;
      climbPhase?: number;
      moveSpeed?: number;
      stunt?: ExploreStuntId;
      stuntTimer?: number;
      stuntDuration?: number;
      fallImpactImpulse?: number;
    },
  ) => {
    const t = elapsedTime + rig.phaseOffset;
    const baseHipY = rigBaseHipY.get(rig.id as ExploreActorId) ?? rig.hipsGroup.position.y;
    const hm = rig.humanMotion ?? (rig.humanMotion = createHumanMotionState(baseHipY));

    if (!seated && !exploreMode) {
      // Smooth horizontal layout shift
      rig.root.position.x = damp(rig.root.position.x, rig.targetX, 7.0, dt);
      rig.root.position.z = damp(rig.root.position.z, rig.targetZ, 7.0, dt);
      rig.root.rotation.y = damp(rig.root.rotation.y, rig.targetRotY, 7.0, dt);
    }

    // Decay expression impulses
    rig.happyImpulse = damp(rig.happyImpulse, 0, 5.0, dt);
    rig.surpriseImpulse = damp(rig.surpriseImpulse, 0, 7.0, dt);

    // Pose & stunt weights
    const effectivePose = poseOverride ?? currentPose;
    const effectiveStunt: ExploreStuntId =
      seated
        ? 'none'
        : exploreMode
          ? (exploreAction?.stunt ?? 'none')
          : effectivePose === 'sembunyi'
            ? 'sembunyi'
            : effectivePose === 'breakdance'
              ? 'breakdance'
              : 'none';
    const isBreakdanceActive = effectiveStunt === 'breakdance';
    const isStealthActive = effectiveStunt === 'sembunyi';
    const isRunPose = effectivePose === 'run' && !isBreakdanceActive && !isStealthActive;
    const hasGamis = Boolean(rig.gamisSkirtGroup);
    const hasSarung = Boolean(rig.updateSarung);

    rig.wWalk = damp(rig.wWalk, (effectivePose === 'walk' || isRunPose) && !isBreakdanceActive ? 1 : 0, 8.5, dt);
    rig.wWave = damp(rig.wWave, effectivePose === 'wave' ? 1 : 0, 7.5, dt);
    hm.wSit = damp(hm.wSit, !seated && !exploreMode && effectivePose === 'sit' ? 1 : 0, 8.5, dt);
    hm.wCrouchPose = damp(hm.wCrouchPose, !seated && !exploreMode && effectivePose === 'crouch' ? 1 : 0, 8.5, dt);
    hm.wFall = damp(hm.wFall, !seated && !exploreMode && effectivePose === 'fall' ? 1 : 0, 9.0, dt);
    hm.wPoint = damp(hm.wPoint, !seated && !exploreMode && effectivePose === 'point' ? 1 : 0, 9.0, dt);
    hm.wPunch = damp(hm.wPunch, !seated && !exploreMode && effectivePose === 'punch' ? 1 : 0, 9.5, dt);
    hm.wCoverMouth = damp(hm.wCoverMouth, !seated && !exploreMode && effectivePose === 'cover_mouth' ? 1 : 0, 9.0, dt);
    hm.wScratchHead = damp(hm.wScratchHead, !seated && !exploreMode && effectivePose === 'scratch_head' ? 1 : 0, 9.0, dt);
    hm.wFacepalm = damp(hm.wFacepalm, !seated && !exploreMode && effectivePose === 'facepalm' ? 1 : 0, 9.0, dt);
    hm.wStealth = damp(hm.wStealth, isStealthActive ? 1 : 0, 9.5, dt);
    hm.wBreakdance = damp(hm.wBreakdance, isBreakdanceActive ? 1 : 0, 8.5, dt);
    const wIdle = Math.max(
      0,
      1 -
        rig.wWalk -
        rig.wWave -
        hm.wSit -
        hm.wCrouchPose -
        hm.wFall -
        hm.wPoint -
        hm.wPunch -
        hm.wCoverMouth -
        hm.wScratchHead -
        hm.wFacepalm -
        hm.wBreakdance,
    );

    const stanceTargetCrouch = !seated && exploreAction?.stance === 'crouch' ? 1 : 0;
    const stanceTargetProne = !seated && exploreAction?.stance === 'prone' ? 1 : 0;
    const stanceTargetAir = !seated && (exploreAction?.jumpY ?? 0) > 0.04 ? 1 : 0;
    const blend = rigStanceBlend.get(rig.id) ?? { crouch: 0, prone: 0, air: 0 };
    blend.crouch = damp(blend.crouch, stanceTargetCrouch, 11.0, dt);
    blend.prone = damp(blend.prone, stanceTargetProne, 10.0, dt);
    blend.air = damp(blend.air, stanceTargetAir, 14.0, dt);
    rigStanceBlend.set(rig.id, blend);

    const targetSprint =
      !seated &&
      (isRunPose || (exploreMode && Boolean(exploreAction?.sprint) && effectivePose === 'walk')) &&
      blend.crouch < 0.25 &&
      blend.prone < 0.25 &&
      !isStealthActive &&
      !exploreAction?.backpedal
        ? 1
        : 0;
    const targetBack =
      !seated &&
      exploreMode &&
      Boolean(exploreAction?.backpedal) &&
      effectivePose === 'walk' &&
      blend.prone < 0.25
        ? 1
        : 0;
    rig.wSprint = damp(rig.wSprint ?? 0, targetSprint, 9.5, dt);
    rig.wBack = damp(rig.wBack ?? 0, targetBack, 10.0, dt);
    const wSprint = rig.wSprint;
    const wBack = rig.wBack;

    const walkRateBoost =
      blend.prone > 0.5
        ? 0.52
        : blend.crouch > 0.5 || isStealthActive
          ? 0.78
          : 1.0 + wSprint * 0.58 - wBack * 0.12;
    const walkDirSign = exploreAction?.backpedal ? -1.0 : 1.0;
    const nominalBaseRate =
      rig.id === 'zezen' ? 7.4 : rig.id === 'dekdun' ? 7.05 : rig.id === 'risma' ? 6.75 : rig.id === 'omyek' ? 5.9 : rig.id === 'walimah' ? 5.65 : 6.4;
    if (exploreMode && exploreAction?.moveSpeed !== undefined && !exploreAction?.climbing) {
      if (exploreAction.moveSpeed > 0.06) {
        const charThigh = (rig.root.userData.thighLength as number | undefined) ?? 0.52;
        const charCalf = (rig.root.userData.calfLength as number | undefined) ?? 0.50;
        const legTotalH = (charThigh + charCalf) * (rig.root.scale.y || 1);
        const strideFactor = hasSarung ? 0.38 : hasGamis ? 0.52 : 0.72;
        const naturalStrideM = Math.max(0.35, legTotalH * strideFactor * (wSprint > 0.5 ? 1.35 : 1.0));
        const syncedCadence = (exploreAction.moveSpeed / naturalStrideM) * (Math.PI * 2);
        const clampedCadence = THREE.MathUtils.clamp(syncedCadence, 2.8, 14.2);
        rig.walkPhase += dt * walkDirSign * clampedCadence;
      } else if (rig.wWalk > 0.02) {
        const targetPhase = Math.round(rig.walkPhase / Math.PI) * Math.PI;
        rig.walkPhase = damp(rig.walkPhase, targetPhase, 6.0, dt);
      }
    } else {
      const moveFade = Math.min(1, rig.wWalk * 1.4);
      if (moveFade > 0.01) {
        rig.walkPhase += dt * walkRateBoost * walkDirSign * nominalBaseRate * (0.35 + 0.65 * moveFade);
      } else {
        const targetPhase = Math.round(rig.walkPhase / Math.PI) * Math.PI;
        rig.walkPhase = damp(rig.walkPhase, targetPhase, 6.0, dt);
      }
    }
    rig.wavePhase += dt * (rig.id === 'zezen' ? 8.4 : rig.id === 'dekdun' ? 8.1 : rig.id === 'risma' ? 7.6 : rig.id === 'omyek' ? 6.6 : rig.id === 'walimah' ? 6.5 : 7.2);

    // Natural human idle breathing within 0.25 - 0.35 Hz (1.57 - 2.20 rad/s) + phase-delayed chain
    const breathRate =
      rig.id === 'zezen'
        ? 2.16
        : rig.id === 'dekdun'
          ? 2.05
          : rig.id === 'risma'
            ? 1.92
            : rig.id === 'omyek'
              ? 1.68
              : rig.id === 'walimah'
                ? 1.74
                : 1.88;
    const breathPhase = t * breathRate;
    const breath = Math.sin(breathPhase);
    const breathSpine = Math.sin(breathPhase - 0.18);
    const breathShoulder = Math.sin(breathPhase - 0.34);
    const breathArm = Math.sin(breathPhase - 0.52);
    const breathHead = Math.sin(breathPhase - 0.44);
    const breathSlow = Math.sin(t * (breathRate * 0.52));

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

    // Look-around + subtle micro eye/head movements (in trio mode, characters occasionally glance toward each other)
    rig.lookTimer -= dt;
    if (rig.lookTimer <= 0) {
      if (effectivePose === 'wave' || effectivePose === 'point') {
        rig.targetHeadYaw = THREE.MathUtils.randFloat(-0.08, 0.08);
        rig.targetHeadPitch = THREE.MathUtils.randFloat(-0.04, 0.03);
      } else if (
        effectivePose === 'fall' ||
        effectivePose === 'facepalm' ||
        effectivePose === 'cover_mouth' ||
        effectivePose === 'punch'
      ) {
        rig.targetHeadYaw = THREE.MathUtils.randFloat(-0.04, 0.04);
        rig.targetHeadPitch = THREE.MathUtils.randFloat(-0.02, 0.02);
      } else if (activeCharacter === 'all' && Math.random() < 0.45) {
        rig.targetHeadYaw =
          rig.id === 'bayu' ? 0.3 : rig.id === 'risma' ? -0.3 : Math.random() < 0.5 ? -0.26 : 0.26;
        rig.targetHeadPitch = rig.id === 'zezen' ? -0.08 : rig.id === 'dekdun' ? -0.045 : THREE.MathUtils.randFloat(-0.035, 0.05);
      } else if (Math.random() < 0.45) {
        rig.targetHeadYaw = THREE.MathUtils.randFloat(-0.035, 0.035);
        rig.targetHeadPitch = THREE.MathUtils.randFloat(-0.025, 0.02);
      } else {
        rig.targetHeadYaw = THREE.MathUtils.randFloat(-0.24, 0.24);
        rig.targetHeadPitch = THREE.MathUtils.randFloat(-0.09, 0.08);
      }
      rig.targetGazeX = THREE.MathUtils.clamp(
        rig.targetHeadYaw * 0.12 + THREE.MathUtils.randFloat(-0.011, 0.011),
        -0.04,
        0.04,
      );
      rig.targetGazeY = THREE.MathUtils.clamp(
        -rig.targetHeadPitch * 0.08 + THREE.MathUtils.randFloat(-0.006, 0.006),
        -0.026,
        0.026,
      );
      rig.lookTimer = THREE.MathUtils.randFloat(2.4, 4.6);
    }

    // While listening in trio mode, look gently toward the speaker
    let desiredYaw = rig.targetHeadYaw;
    if (activeCharacter === 'all' && isTalking && !rigTalking) {
      if (rig.id === 'bayu') desiredYaw = 0.3;
      else if (rig.id === 'risma') desiredYaw = -0.3;
      else desiredYaw = activeSpeaker === 'bayu' ? -0.3 : 0.3;
    }

    // Subtle organic eye & head micro-drift between larger glances
    const gazeMicroX = Math.sin(t * 0.67 + 0.5) * 0.0025 + Math.sin(t * 1.43 + 1.9) * 0.0015;
    const gazeMicroY = Math.sin(t * 0.53 + 1.4) * 0.0018;

    // Eyes saccade faster (~80ms lead) before head/neck smoothly follow
    rig.gazeX = damp(rig.gazeX, THREE.MathUtils.clamp(rig.targetGazeX + gazeMicroX, -0.042, 0.042), 16.0, dt);
    rig.gazeY = damp(rig.gazeY, THREE.MathUtils.clamp(rig.targetGazeY + gazeMicroY, -0.028, 0.028), 16.0, dt);
    rig.headYaw = damp(rig.headYaw, desiredYaw, 3.2, dt);
    rig.headPitch = damp(rig.headPitch, rig.targetHeadPitch, 3.2, dt);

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

    // Pre-compute stunt kinematics early so pain / surprise / stealth facial expressions sync accurately!
    const stuntRes: StuntKinematicsResult = computeStuntKinematics({
      stunt: effectiveStunt,
      timer: exploreAction?.stuntTimer ?? elapsedTime,
      duration: exploreAction?.stuntDuration ?? 0,
      elapsed: elapsedTime,
      isMoving: rig.wWalk > 0.25,
      walkPhase: rig.walkPhase,
      baseHipY,
      hasGamis,
      hasSarung,
    });
    hm.painWeight = damp(
      hm.painWeight,
      Math.min(1, (stuntRes.active ? stuntRes.painWeight : 0) + hm.wFall * 0.75),
      14.0,
      dt,
    );
    hm.stealthFaceWeight = damp(hm.stealthFaceWeight, stuntRes.active ? stuntRes.stealthWeight : 0, 12.0, dt);
    hm.surpriseFaceWeight = damp(
      hm.surpriseFaceWeight,
      Math.min(
        1,
        (stuntRes.active ? stuntRes.surpriseWeight : 0) +
          (currentExpression === 'normal' ? hm.wCoverMouth * 0.75 : 0) +
          hm.wFall * 0.25,
      ),
      16.0,
      dt,
    );
    hm.happyFaceWeight = damp(hm.happyFaceWeight, stuntRes.active ? stuntRes.happyWeight : 0, 10.0, dt);

    let exprWithStunt = targetExpr;
    if (hm.happyFaceWeight > 0.01) {
      exprWithStunt = blendExpressionParams(exprWithStunt, EXPRESSION_PRESETS.happy, hm.happyFaceWeight);
    }
    if (hm.stealthFaceWeight > 0.01) {
      exprWithStunt = blendExpressionParams(exprWithStunt, STEALTH_EXPRESSION, hm.stealthFaceWeight);
    }
    if (hm.surpriseFaceWeight > 0.01) {
      exprWithStunt = blendExpressionParams(exprWithStunt, EXPRESSION_PRESETS.surprised, hm.surpriseFaceWeight);
    }
    if (hm.painWeight > 0.01) {
      exprWithStunt = blendExpressionParams(exprWithStunt, PAIN_EXPRESSION, hm.painWeight);
    }

    (Object.keys(exprWithStunt) as (keyof ExpressionParams)[]).forEach((key) => {
      rig.faceState[key] = damp(rig.faceState[key], exprWithStunt[key], 12.0, dt);
    });

    // Eyelid downward follow-through: human upper eyelids lower smoothly when looking downward
    const gazeLidDip = rig.gazeY < 0 ? Math.min(0.22, -rig.gazeY * 5.5) : 0;
    const gazeLidRise = rig.gazeY > 0 ? Math.min(0.12, rig.gazeY * 3.0) : 0;
    const lidFinal = Math.min(1, Math.max(0.001, Math.max(rig.faceState.upperLid + gazeLidDip - gazeLidRise, rig.blinkAmount)));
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
      (currentExpression === 'normal' && hm.painWeight < 0.2
        ? rig.id === 'risma'
          ? 0.1
          : rig.id === 'zezen'
            ? 0.05
            : rig.id === 'dekdun'
              ? 0.06
              : 0
        : 0);

    // Anatomical speech mouth mechanics: maxilla/upper lip stays anchored under nose, mandible/lower lip drops along chin slope
    const mW = rig.faceState.mouthWidth * rig.talkWidthScale;
    const mH = Math.min(0.24, Math.max(0.025, rig.faceState.mouthOpen + rig.talkOpen));
    const rawOpen = Math.max(0, mH - 0.032);
    // Soft-compress extreme jaw drops so surprised/happy openings stay expressive and never gape unnaturally
    const openAmt = rawOpen > 0.075 ? 0.075 + (rawOpen - 0.075) * 0.48 : rawOpen;
    const upperLift = openAmt * 0.14;
    const lowerDrop = openAmt * 0.86;
    const isPainFace = hm.painWeight > 0.25;
    const isHappyFace = currentExpression === 'happy' || hm.happyFaceWeight > 0.25;

    const mouthFit = rig.mouthGroup.userData.mouthFit as
      | {
          baseZ: number;
          baseY: number;
          curveK: number;
          chinSlope: number;
          lipTopBaseZ: number;
          lipBotBaseZ: number;
          cavityBaseZ: number;
          tongueBaseZ: number;
          teethBaseZ: number;
          smileLiftMax: number;
        }
      | undefined;

    if (mouthFit) {
      const mW2 = mW * mW;
      const wRef2 = 0.21 * 0.21;
      const wWide = THREE.MathUtils.clamp((mW2 - wRef2) / (0.3 * 0.3 - wRef2), 0, 1);
      const wNarrow = THREE.MathUtils.clamp((wRef2 - mW2) / (wRef2 - 0.12 * 0.12), 0, 1);
      const speechSoften = 1 - Math.min(0.42, rig.talkOpen * 3.0);
      const wSmile = THREE.MathUtils.clamp(rig.faceState.cornerLift / 0.062, 0, 1) * speechSoften;
      const wFrown = THREE.MathUtils.clamp(-rig.faceState.cornerLift / 0.048, 0, 1) * speechSoften;

      const applyMorphs = (mesh: THREE.Mesh, smileScale = 1) => {
        const inf = mesh.morphTargetInfluences;
        if (!inf || inf.length < 4) return;
        inf[0] = wWide;
        inf[1] = wNarrow;
        inf[2] = wSmile * smileScale;
        inf[3] = wFrown * smileScale;
      };

      rig.mouthGroup.position.y = rig.faceState.mouthY + zezenMouthOffset;
      rig.mouthGroup.position.z = mouthFit.baseZ;

      const topY = 0.0056 + upperLift;
      const botY = -0.0064 - lowerDrop;
      const botZRecess = Math.max(-0.095, lowerDrop * mouthFit.chinSlope * 0.92);
      const topZ = mouthFit.lipTopBaseZ;
      const botZ = mouthFit.lipBotBaseZ + botZRecess;
      const cavZMid = (topZ + botZ) * 0.5 + 0.0012;
      const cavCenterY = (topY + botY) * 0.5;
      const cavSpanY = Math.max(0.015, topY - botY);
      const cavRot = Math.atan2(topZ - botZ, cavSpanY);
      const cavSlopeZ = Math.tan(cavRot);

      rig.lipTop.scale.set(mW, 1, 1);
      rig.lipTop.position.set(0, topY, topZ);
      applyMorphs(rig.lipTop, 1);

      rig.lipBottom.scale.set(mW, 1, 1);
      rig.lipBottom.position.set(0, botY, botZ);
      rig.lipBottom.rotation.x = Math.min(0.45, cavRot);
      applyMorphs(rig.lipBottom, 1);

      const cavityH = Math.max(0.003, topY - botY - 0.0035);
      rig.mouthCavity.visible = openAmt > 0.004;
      rig.mouthCavity.scale.set(Math.max(0.04, mW * 0.88), cavityH, 1);
      rig.mouthCavity.position.set(0, cavCenterY, cavZMid);
      rig.mouthCavity.rotation.x = cavRot;
      applyMorphs(rig.mouthCavity, 1);

      const teethVis = Math.max(rig.faceState.teethShow, rig.talkOpen > 0.042 ? 0.85 : 0) * (openAmt > 0.014 ? 1 : 0);
      rig.upperTeeth.visible = teethVis > 0.05;
      const teethH = Math.min(0.024, cavityH * 0.34, Math.max(0.009, openAmt * 0.34 * teethVis));
      const teethY = topY - 0.0028 - teethH * 0.48;
      rig.upperTeeth.scale.set(Math.max(0.04, mW * 0.64), teethH, 1);
      rig.upperTeeth.position.set(0, teethY, cavZMid + (teethY - cavCenterY) * cavSlopeZ + 0.0034);
      rig.upperTeeth.rotation.x = cavRot * 0.55;
      applyMorphs(rig.upperTeeth, 1);

      const tongueVis = Math.max(rig.faceState.tongueShow, rig.talkOpen > 0.058 ? 0.72 : 0) * (openAmt > 0.032 ? 1 : 0);
      rig.tongueMesh.visible = tongueVis > 0.05;
      const tongueH = Math.min(0.028, cavityH * 0.38, Math.max(0.009, openAmt * 0.36 * tongueVis));
      const tongueY = botY + 0.0028 + tongueH * 0.42;
      rig.tongueMesh.scale.set(Math.max(0.04, mW * 0.56), tongueH, 1);
      rig.tongueMesh.position.set(0, tongueY, cavZMid + (tongueY - cavCenterY) * cavSlopeZ + 0.0018);
      rig.tongueMesh.rotation.x = cavRot;
      applyMorphs(rig.tongueMesh, 0);

      const showCornerDimple = (isHappyFace || currentExpression === 'angry' || isPainFace) && rig.talkOpen < 0.04;
      const cornerOffsetX = mW * 0.478;
      const cornerOffsetZ = topZ - mouthFit.curveK * cornerOffsetX * cornerOffsetX - 0.0005;
      const cornerArcLift = (wSmile - wFrown) * mouthFit.smileLiftMax * (0.478 * 2) * (0.478 * 2);
      const cornerOffsetY = cavCenterY + cornerArcLift;
      rig.mouthCornerLeft.visible = showCornerDimple;
      rig.mouthCornerRight.visible = showCornerDimple;
      rig.mouthCornerLeft.position.set(cornerOffsetX, cornerOffsetY, cornerOffsetZ);
      rig.mouthCornerLeft.rotation.z = rig.faceState.cornerRot * 0.35;
      rig.mouthCornerLeft.scale.set(1, 1, 1);
      rig.mouthCornerRight.position.set(-cornerOffsetX, cornerOffsetY, cornerOffsetZ);
      rig.mouthCornerRight.rotation.z = -rig.faceState.cornerRot * 0.35;
      rig.mouthCornerRight.scale.set(1, 1, 1);
    } else {
      const jawDrop = (mH - 0.025) * 0.78;
      rig.mouthGroup.position.y = rig.faceState.mouthY + zezenMouthOffset - jawDrop * 0.35;
      rig.mouthCavity.scale.set(mW, mH, 1);
      rig.mouthCavity.position.y = -jawDrop * 0.35;
      rig.lipTop.scale.x = mW + 0.01;
      rig.lipTop.position.y = 0.008 + (mH - 0.025) * 0.12;
      rig.lipBottom.scale.x = mW + 0.01;
      rig.lipBottom.position.y = -mH + 0.008;

      const teethVis = Math.max(rig.faceState.teethShow, rig.talkOpen > 0.055 ? 0.85 : 0) * (mH > 0.048 ? 1 : 0);
      rig.upperTeeth.visible = teethVis > 0.05;
      rig.upperTeeth.scale.set(Math.max(0.04, mW * 0.82), Math.min(0.052, mH * 0.44 * teethVis), 1);
      rig.upperTeeth.position.y = 0.004 - rig.upperTeeth.scale.y * 0.5;

      const tongueVis = Math.max(rig.faceState.tongueShow, rig.talkOpen > 0.07 ? 0.72 : 0) * (mH > 0.075 ? 1 : 0);
      rig.tongueMesh.visible = tongueVis > 0.05;
      rig.tongueMesh.scale.set(Math.max(0.04, mW * 0.62), Math.min(0.068, mH * 0.44 * tongueVis), 1);
      rig.tongueMesh.position.y = -mH + rig.tongueMesh.scale.y * 0.5 + 0.012;

      const showCornerCurve = (isHappyFace || currentExpression === 'angry' || isPainFace) && rig.talkOpen < 0.035;
      const cornerOffsetX = Math.max(0.02, mW * 0.5 - 0.008);
      const cornerOffsetY = showCornerCurve
        ? isHappyFace && !isPainFace
          ? Math.min(0.018, mH * 0.16)
          : -Math.min(0.016, mH * 0.16)
        : 0;
      rig.mouthCornerLeft.visible = showCornerCurve;
      rig.mouthCornerRight.visible = showCornerCurve;
      rig.mouthCornerLeft.position.set(cornerOffsetX, cornerOffsetY, 0);
      rig.mouthCornerLeft.rotation.z = rig.faceState.cornerRot * 0.45;
      rig.mouthCornerLeft.scale.set(1, 1, 1);
      rig.mouthCornerRight.position.set(-cornerOffsetX, cornerOffsetY, 0);
      rig.mouthCornerRight.rotation.z = -rig.faceState.cornerRot * 0.45;
      rig.mouthCornerRight.scale.set(1, 1, 1);
    }

    const rigSpring = rig.spring ?? (rig.spring = createSecondarySpringState());
    stepSecondarySpring(
      rigSpring,
      rig.root.position.x,
      rig.root.position.y,
      rig.root.position.z,
      rig.root.rotation.y,
      dt,
    );

    if (seated) {
      // Keep passenger locked tightly to cockpit seat with subtle breathing & control grip
      rig.hipsGroup.position.x = 0;
      rig.hipsGroup.position.z = 0;
      rig.hipsGroup.rotation.set(0, 0, 0);
      rig.spineGroup.rotation.set(-0.08 - breathSpine * 0.012, 0, 0);
      rig.torsoGroup.scale.set(1 + breath * 0.007, 1 + breath * 0.011, 1 + breath * 0.016);

      rig.neckGroup.rotation.y = rig.headYaw * 0.25;
      rig.headGroup.rotation.y = rig.headYaw * 0.45;
      rig.headGroup.rotation.x = rig.headPitch + rig.faceState.headTiltX + talkNod + breathHead * 0.01;
      rig.headGroup.rotation.z = breathSlow * 0.015;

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
      rig.leftArm.shoulderGroup.position.y = rig.leftArm.shoulderY + breathShoulder * 0.011;
      rig.rightArm.shoulderGroup.position.y = rig.rightArm.shoulderY + breathShoulder * 0.011;
      poseHandAndWrist(rig.leftArm.hand, 'handlebar', dt, 0, breathArm * 0.22);
      poseHandAndWrist(rig.rightArm.hand, 'handlebar', dt, 0, breathArm * 0.22);

      rig.leftLeg.hipJoint.rotation.set(-1.48, 0, 0.04);
      rig.leftLeg.kneeJoint.rotation.set(1.42, 0, 0);
      rig.leftLeg.ankleJoint.rotation.set(-0.08, 0, 0);
      rig.rightLeg.hipJoint.rotation.set(-1.48, 0, -0.04);
      rig.rightLeg.kneeJoint.rotation.set(1.42, 0, 0);
      rig.rightLeg.ankleJoint.rotation.set(-0.08, 0, 0);
      if (rig.gamisSkirtGroup) {
        rig.gamisSkirtGroup.rotation.set(0, 0, 0);
        rig.gamisSkirtGroup.position.set(0, 0.08, 0);
        rig.gamisSkirtGroup.scale.set(1, 1, 1);
      }
      const seatedThighLen =
        (rig.root.userData.thighLength as number | undefined) ?? Math.abs(rig.leftLeg.kneeJoint.position.y);
      const seatedCalfLen =
        (rig.root.userData.calfLength as number | undefined) ?? Math.abs(rig.leftLeg.ankleJoint.position.y);
      const seatedPose: SkirtLegPose | undefined =
        rig.updateSarung || rig.updateGamisSkirt
          ? {
              lHipX: -1.48,
              lKneeX: 1.42,
              lHipZ: 0.04,
              rHipX: -1.48,
              rKneeX: 1.42,
              rHipZ: -0.04,
              crouchWeight: 0,
              airWeight: 0,
              proneWeight: 0,
              thighLen: seatedThighLen,
              calfLen: seatedCalfLen,
              hipOffsetY: rig.leftLeg.hipJoint.position.y,
            }
          : undefined;
      rig.updateGamisSkirt?.(0, 0, rigSpring, 0, elapsedTime, seatedPose);
      rig.updateSarung?.(0, 0, rigSpring, elapsedTime, seatedPose);
      rig.updateSecondaryMotion?.(rigSpring, 0, 0, elapsedTime);
      return;
    }

    // Body Kinematics
    const wCrouch = Math.max(blend.crouch, hm.wCrouchPose);
    const wSit = hm.wSit;
    const wFall = hm.wFall;
    const wPoint = hm.wPoint;
    const wPunchPose = hm.wPunch;
    const wCoverMouth = hm.wCoverMouth;
    const wScratchHead = hm.wScratchHead;
    const wFacepalm = hm.wFacepalm;
    const wProne = blend.prone;
    const wAir = blend.air;
    const stuntAlpha = stuntRes.active ? stuntRes.blendAlpha : 0;
    const wUpright = Math.max(0, 1 - wProne - wFall) * (1 - stuntAlpha * (stuntRes.floorContactMode ? 1 : 0));
    const wLegIdleStand =
      Math.max(0, 1 - wProne - wSit - wFall - wCrouch * 0.75) *
      (1 - stuntAlpha * (stuntRes.floorContactMode ? 1 : 0));
    const jumpWorldY = exploreAction?.jumpY ?? 0;
    const squashY = stepLandingSquash(hm, jumpWorldY, exploreAction?.fallImpactImpulse ?? 0, dt);
    const stuntWorldY = stuntRes.active ? stuntRes.worldYOffset * stuntAlpha : 0;
    const totalJumpWorldY = jumpWorldY + stuntWorldY;

    // Asymmetric natural human gait + phase-lagged waves for arms/head follow-through
    const swRaw = Math.sin(rig.walkPhase);
    const cwRaw = Math.cos(rig.walkPhase);
    const sw = swRaw + Math.sin(rig.walkPhase * 2) * 0.055;
    const cw = cwRaw;
    const strideAbs = Math.abs(swRaw);
    const swArm = Math.sin(rig.walkPhase - 0.24) + Math.sin((rig.walkPhase - 0.24) * 2) * 0.045;
    const swElbow = Math.sin(rig.walkPhase - 0.48);
    const swHead = Math.sin(rig.walkPhase - 0.38);
    const walkBobCurve = 0.5 - 0.5 * Math.cos(rig.walkPhase * 2);

    const happyBounce = Math.abs(Math.sin(t * 8.0)) * rig.happyImpulse * 0.14;
    const surpriseHop = rig.surpriseImpulse * 0.11;
    const carefreeBounce = rig.id === 'dekdun' ? Math.max(0, Math.sin(t * 2.55)) * 0.012 * wIdle : 0;
    const baseGroundY = groundOverrideY;
    const rigScaleY = rig.root.scale.y || 1;
    rig.root.position.y =
      baseGroundY + totalJumpWorldY + Math.max(0, happyBounce + surpriseHop + carefreeBounce) * rigScaleY;

    rig.contactShadow.position.x = rig.root.position.x;
    rig.contactShadow.position.y = baseGroundY + 0.012;
    rig.contactShadow.position.z = rig.root.position.z;
    const baseShadowScale = rig.id === 'zezen' ? 0.78 : rig.id === 'dekdun' ? 0.86 : rig.id === 'omyek' ? 1.22 : 1.0;
    const shadowScale =
      baseShadowScale *
      (rig.root.scale.x || 1) *
      Math.max(0.42, 1 - (Math.max(0, happyBounce + surpriseHop) * 0.45 + totalJumpWorldY * 0.55));
    const groundSpreadW = Math.max(
      wProne,
      wFall * 0.75,
      wSit * 0.45,
      stuntAlpha * (stuntRes.floorContactMode ? 0.8 : 0),
    );
    rig.contactShadow.scale.set(
      shadowScale * (1 + groundSpreadW * 0.35),
      shadowScale * (1 + groundSpreadW * 0.65),
      1,
    );

    const thighLen = (rig.root.userData.thighLength as number | undefined) ?? Math.abs(rig.leftLeg.kneeJoint.position.y);
    const calfLen = (rig.root.userData.calfLength as number | undefined) ?? Math.abs(rig.leftLeg.ankleJoint.position.y);
    const hipOffsetY = rig.leftLeg.hipJoint.position.y;
    const soleDrop = Math.max(0.06, baseHipY + hipOffsetY - thighLen - calfLen);
    const crouchHipX = hasSarung ? -1.1 : hasGamis ? -1.2 : -1.46;
    const crouchKneeX = hasSarung ? 1.82 : hasGamis ? 1.94 : 2.16;
    const crouchAnkX = -(crouchHipX + crouchKneeX);
    const crouchHipZ = hasSarung ? 0.14 : hasGamis ? 0.18 : 0.26;
    const sitFloorHipY = baseHipY * (hasSarung || hasGamis ? 0.18 : 0.145);
    const fallFloorHipY = Math.max(0.24, baseHipY * 0.15);
    const proneHipTarget = Math.max(0.28, baseHipY * 0.28);

    // Expressive Punch combo timing (alternating smooth left jab -> right cross)
    const punchPhase2 = (t * 1.05) % 2;
    const punchEnvL = punchPhase2 < 1 ? evaluateKineticChain(punchPhase2) : null;
    const punchEnvR = punchPhase2 >= 1 ? evaluateKineticChain(punchPhase2 - 1) : null;
    const punchPoseDriveL = punchEnvL ? Math.min(1, punchEnvL.drive * 1.25 + punchEnvL.impact * 0.35) : 0;
    const punchPoseWindL = punchEnvL ? punchEnvL.windup : 0;
    const punchPoseDriveR = punchEnvR ? Math.min(1, punchEnvR.drive * 1.25 + punchEnvR.impact * 0.35) : 0;
    const punchPoseWindR = punchEnvR ? punchEnvR.windup : 0;
    const sighWave = Math.sin(t * 1.45);

    // Contrapposto natural resting stance bias + slow dual-sine X/Z weight shifting & micro-sway
    const contrappostoSign = rig.id === 'risma' || rig.id === 'dekdun' ? -1 : 1;
    const stanceClothScale = hasSarung ? 0.55 : hasGamis ? 0.75 : 1.0;
    const idleStandWeight =
      Math.max(wIdle, wCoverMouth * 0.75, wScratchHead * 0.9, wFacepalm * 0.85, wPoint * 0.45) *
      wUpright *
      Math.max(0, 1 - wCrouch - wSit - wFall - wPunchPose);
    const contraWeight = idleStandWeight * stanceClothScale * (holdArmStyle !== 'none' ? 0.35 : 1.0);
    const idleShiftX = (Math.sin(t * 0.37) * 0.62 + Math.sin(t * 0.61 + 1.1) * 0.38) * idleStandWeight;
    const idleShiftXDelayed =
      (Math.sin(t * 0.37 - 0.36) * 0.62 + Math.sin(t * 0.61 + 1.1 - 0.36) * 0.38) * idleStandWeight;
    const idleShiftZ = (Math.sin(t * 0.29 + 0.6) * 0.6 + Math.sin(t * 0.73 + 2.1) * 0.4) * idleStandWeight;
    const idleWeightBias = contrappostoSign * 0.55 * contraWeight + idleShiftX * 0.65;
    const swayAmpX =
      rig.id === 'zezen'
        ? 0.032
        : rig.id === 'dekdun'
          ? 0.03
          : rig.id === 'risma'
            ? 0.028
            : rig.id === 'omyek'
              ? 0.02
              : 0.026;
    const swayAmpZ = rig.id === 'omyek' ? 0.008 : 0.011;
    // Lateral weight shift over stance foot: when cw > 0 left leg is planted (+X), when cw < 0 right leg is planted (-X)
    const walkLatShift = cw * (rig.id === 'risma' ? 0.044 : rig.id === 'omyek' ? 0.032 : 0.038);
    const sitIdleShift = Math.sin(t * 0.65) * 0.015;
    let targetHipsPosX =
      (contrappostoSign * 0.014 * contraWeight +
        idleShiftX * swayAmpX +
        rig.wWalk * walkLatShift +
        rig.wWave * 0.042 +
        wPoint * 0.036 +
        wPunchPose * (punchPoseDriveR * -0.022 + punchPoseDriveL * 0.018)) *
      wUpright +
      wSit * sitIdleShift;
    let targetHipsPosZ =
      (idleShiftZ * swayAmpZ +
        rig.wWalk * (Math.sin(rig.walkPhase * 2) * 0.007) +
        wPoint * 0.024 +
        wPunchPose * (punchPoseDriveR * 0.038 + punchPoseDriveL * 0.024)) *
      wUpright;
    let targetHipsRotX =
      wProne * (Math.PI * 0.47) +
      wFall * -0.82 +
      wSit * (-0.18 + breath * 0.014) +
      wCrouch * 0.12 +
      (rig.wWalk * (0.022 * strideAbs) + idleShiftZ * 0.012) * wUpright;
    let targetHipsRotY =
      (rig.wWalk * (sw * (0.13 + wSprint * 0.06)) +
        contrappostoSign * -0.018 * contraWeight +
        idleShiftX * 0.022 +
        rig.wWave * -0.1 +
        wPoint * -0.12 +
        wPunchPose * (-0.28 + punchPoseDriveL * 0.16 - punchPoseWindR * 0.12 + punchPoseDriveR * 0.34)) *
        wUpright +
      wSit * 0.14 +
      wFall * 0.28;
    let targetHipsRotZ =
      (contrappostoSign * 0.028 * contraWeight +
        idleShiftX * 0.022 +
        rig.wWalk * (cw * 0.042) +
        rig.wWave * 0.045) *
        wUpright +
      wFall * 0.34 +
      wProne * rig.wWalk * (sw * 0.06);
    if (stuntAlpha > 0.005) {
      targetHipsPosX = THREE.MathUtils.lerp(targetHipsPosX, stuntRes.hipsPosX, stuntAlpha);
      targetHipsPosZ = THREE.MathUtils.lerp(targetHipsPosZ, 0, stuntAlpha);
      targetHipsRotX = THREE.MathUtils.lerp(targetHipsRotX, stuntRes.hipsRotX, stuntAlpha);
      targetHipsRotY = THREE.MathUtils.lerp(targetHipsRotY, stuntRes.hipsRotY, stuntAlpha);
      targetHipsRotZ = THREE.MathUtils.lerp(targetHipsRotZ, stuntRes.hipsRotZ, stuntAlpha);
    }

    const hunchSpine = rig.id === 'walimah' ? 0.22 : 0;
    const hunchHead = rig.id === 'walimah' ? -0.17 : 0;
    const armIdleOffsetX = rig.id === 'walimah' ? -0.14 : -0.045;

    const smooth01 = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);
    const hasHeldPose = holdArmStyle !== 'none';
    const isGunFire =
      exploreMode &&
      exploreToolPressed &&
      (holdArmStyle === 'pistol' || holdArmStyle === 'twoHandRifle');
    const isSprayActive =
      exploreMode && exploreToolPressed && exploreProp === 'semprot' && holdArmStyle === 'oneHand';
    const isPunchMode =
      exploreMode &&
      exploreVehicle === 'foot' &&
      !hasHeldPose &&
      (exploreToolPressed || exploreToolSwing > 0.01);
    const pickupProg = exploreMode ? (exploreAction?.pickupProgress ?? 0) : 0;
    const pickReach = pickupProg > 0 ? smooth01(pickupProg, 0.02, 0.42) * (1 - smooth01(pickupProg, 0.58, 0.96)) : 0;
    const pickGrasp = pickupProg > 0 ? smooth01(pickupProg, 0.38, 0.54) * (1 - smooth01(pickupProg, 0.88, 1.0)) : 0;
    const pickCarry = pickupProg > 0 ? smooth01(pickupProg, 0.56, 0.82) * (1 - smooth01(pickupProg, 0.94, 1.0)) : 0;

    // Sharp realistic ballistic recoil impulse + controlled recovery
    const fireRate = exploreProp === 'sniper' ? 1.55 : exploreProp === 'pistol' ? 3.8 : 6.4;
    const shotPhase = isGunFire ? (elapsedTime * fireRate) % 1 : 0;
    const shotImpulse = isGunFire
      ? shotPhase < 0.18
        ? Math.sin((shotPhase / 0.18) * Math.PI * 0.5)
        : Math.pow(Math.max(0, 1 - (shotPhase - 0.18) / 0.52), 2.3)
      : 0;
    const recoilKick =
      shotImpulse * (exploreProp === 'sniper' ? 0.28 : exploreProp === 'pistol' ? 0.18 : 0.13);

    // 4-phase organic action envelopes (u = exploreToolSwing in 0..1)
    const uSwing = exploreMode ? exploreToolSwing : 0;
    const swingActive = uSwing > 0.005;
    const hoeLift =
      swingActive && exploreProp === 'cangkul'
        ? smooth01(uSwing, 0.0, 0.28) * (1 - smooth01(uSwing, 0.3, 0.44))
        : 0;
    const hoeChop =
      swingActive && exploreProp === 'cangkul'
        ? smooth01(uSwing, 0.28, 0.5) * (1 - smooth01(uSwing, 0.72, 0.98))
        : 0;
    const hoeDigPull =
      swingActive && exploreProp === 'cangkul'
        ? smooth01(uSwing, 0.52, 0.68) * (1 - smooth01(uSwing, 0.76, 0.98))
        : 0;
    const sickleBack =
      swingActive && exploreProp === 'sabit'
        ? smooth01(uSwing, 0.0, 0.26) * (1 - smooth01(uSwing, 0.28, 0.42))
        : 0;
    const sickleSweep =
      swingActive && exploreProp === 'sabit'
        ? smooth01(uSwing, 0.26, 0.52) * (1 - smooth01(uSwing, 0.68, 0.98))
        : 0;
    const knifeWind =
      swingActive && exploreProp === 'pisau'
        ? smooth01(uSwing, 0.0, 0.24) * (1 - smooth01(uSwing, 0.26, 0.38))
        : 0;
    const knifeSlash =
      swingActive && exploreProp === 'pisau'
        ? smooth01(uSwing, 0.24, 0.46) * (1 - smooth01(uSwing, 0.62, 0.96))
        : 0;
    const spearDraw =
      swingActive && exploreProp === 'tombak'
        ? smooth01(uSwing, 0.0, 0.24) * (1 - smooth01(uSwing, 0.26, 0.38))
        : 0;
    const spearThrust =
      swingActive && exploreProp === 'tombak'
        ? smooth01(uSwing, 0.24, 0.44) * (1 - smooth01(uSwing, 0.58, 0.95))
        : 0;
    const jabPulse =
      isPunchMode && swingActive
        ? smooth01(uSwing, 0.04, 0.2) * (1 - smooth01(uSwing, 0.22, 0.42))
        : 0;
    const crossPulse =
      isPunchMode && swingActive
        ? smooth01(uSwing, 0.46, 0.62) * (1 - smooth01(uSwing, 0.66, 0.94))
        : 0;
    const punchGuard = isPunchMode
      ? exploreToolPressed
        ? 1
        : smooth01(uSwing, 0.0, 0.1) * (1 - smooth01(uSwing, 0.85, 1.0))
      : 0;

    const isMeleeWorkSwing =
      exploreProp === 'kapak' ||
      exploreProp === 'palu' ||
      exploreProp === 'gergaji' ||
      exploreProp === 'obeng';
    const isClimbingNow = Boolean(exploreAction?.climbing);
    const climbPh = exploreAction?.climbPhase ?? 0;
    const isBinocularZoom =
      exploreMode && exploreProp === 'teropong' && exploreToolPressed && !isClimbingNow;

    const spraySweep = isSprayActive ? Math.sin(elapsedTime * 4.8) * 0.16 : 0;
    const toolWalkBob = rig.wWalk * Math.sin(rig.walkPhase) * 0.05;
    const workFreq = exploreProp === 'gergaji' ? 1.85 : exploreProp === 'obeng' ? 2.2 : 1.38;
    const workCycle =
      exploreMode && exploreToolPressed && isMeleeWorkSwing
        ? (elapsedTime * workFreq) % 1
        : 0;
    const workKinetic = evaluateKineticChain(workCycle);
    const workPulse =
      exploreMode && exploreToolPressed && isMeleeWorkSwing
        ? -workKinetic.windup * 0.78 + workKinetic.drive * 0.95 + workKinetic.followThrough * 0.28
        : 0;

    const accelLeanX = THREE.MathUtils.clamp(rigSpring.lagForward * 0.12, -0.08, 0.11);
    const spineHoldX =
      isClimbingNow
        ? 0.08
        : holdArmStyle === 'twoHandRifle'
          ? 0.11 - recoilKick * 0.18
          : holdArmStyle === 'pistol'
            ? 0.06 - recoilKick * 0.12
            : exploreProp === 'cangkul' && holdArmStyle === 'twoHandTool'
              ? 0.18 - hoeLift * 0.14 + hoeChop * 0.42 + hoeDigPull * 0.08
              : exploreProp === 'kapak' && holdArmStyle === 'twoHandTool'
                ? 0.12 + workPulse * 0.24
                : exploreProp === 'tombak' && holdArmStyle === 'twoHandTool'
                  ? 0.08 + spearThrust * 0.22
                  : exploreProp === 'sabit' && holdArmStyle === 'oneHand'
                    ? 0.2 + sickleSweep * 0.16
                    : exploreProp === 'pisau' && holdArmStyle === 'oneHand'
                      ? 0.08 + knifeSlash * 0.14
                      : exploreProp === 'palu' && holdArmStyle === 'oneHand'
                        ? 0.06 + Math.max(0, workPulse) * 0.16
                        : exploreProp === 'gergaji' && holdArmStyle === 'oneHand'
                          ? 0.14 + workPulse * 0.1
                          : punchGuard * 0.1 + crossPulse * 0.14 + pickReach * 0.72;
    const spineHoldY =
      isClimbingNow
        ? Math.sin(climbPh) * 0.09
        : holdArmStyle === 'twoHandRifle'
          ? -0.38
          : holdArmStyle === 'pistol'
            ? -0.08
            : exploreProp === 'cangkul' && holdArmStyle === 'twoHandTool'
              ? -0.16 - hoeLift * 0.18 + hoeChop * 0.24
              : exploreProp === 'kapak' && holdArmStyle === 'twoHandTool'
                ? -0.14 + workPulse * 0.26
                : exploreProp === 'tombak' && holdArmStyle === 'twoHandTool'
                  ? -0.26 - spearDraw * 0.22 + spearThrust * 0.36
                  : exploreProp === 'sabit' && holdArmStyle === 'oneHand'
                    ? -0.06 - sickleBack * 0.26 + sickleSweep * 0.36
                    : exploreProp === 'pisau' && holdArmStyle === 'oneHand'
                      ? -0.08 - knifeWind * 0.24 + knifeSlash * 0.34
                      : punchGuard * -0.12 - jabPulse * 0.32 + crossPulse * 0.42 - pickReach * 0.16;

    const sprintLeanX = wSprint * 0.28;
    const backUprightShiftX = -wBack * 0.085;
    const walkTwistMult = 1 + wSprint * 0.48 - wBack * 0.35;
    const landingTorsoDip = Math.max(0, -squashY) * 0.45;

    let targetSpineRotX =
      (hunchSpine +
        rig.wWalk * (0.075 + strideAbs * 0.022) +
        sprintLeanX +
        backUprightShiftX +
        accelLeanX +
        landingTorsoDip +
        wIdle * (-breathSpine * 0.015 - idleShiftZ * 0.014 - rig.surpriseImpulse * 0.12) +
        rig.wWave * -0.04 +
        wPoint * 0.09 +
        wPunchPose * (0.14 + (punchPoseDriveL + punchPoseDriveR) * 0.08) +
        wCoverMouth * (0.07 - breathSpine * 0.015) +
        wScratchHead * -0.03 +
        wFacepalm * (0.14 + sighWave * 0.025)) *
        wUpright +
      wSit * (0.04 - breathSpine * 0.015) +
      wFall * (0.48 + breath * 0.025) +
      wCrouch * (0.44 + breathSpine * 0.016) +
      wProne * -0.18 +
      wAir * 0.12 +
      spineHoldX;
    let targetSpineRotY =
      (rig.wWalk * (-sw * 0.175 * walkTwistMult) +
        contrappostoSign * 0.022 * contraWeight -
        idleShiftXDelayed * 0.026 +
        rig.wWave * 0.16 +
        wPoint * 0.24 +
        wPunchPose * (-0.18 + punchPoseDriveL * 0.24 - punchPoseWindR * 0.18 + punchPoseDriveR * 0.42) +
        wCoverMouth * -0.06 +
        wScratchHead * 0.08) *
        wUpright +
      wSit * -0.1 +
      wFall * -0.22 +
      wProne * rig.wWalk * (sw * 0.08) +
      spineHoldY;
    let targetSpineRotZ =
      (contrappostoSign * -0.024 * contraWeight -
        idleShiftXDelayed * 0.022 +
        rig.wWalk * (-cw * (0.036 + wSprint * 0.022)) -
        rigSpring.turnLag * 0.06 +
        rig.wWave * -0.075 +
        wPunchPose * (-punchPoseDriveL * 0.06 + punchPoseDriveR * 0.1) +
        wFacepalm * -0.04) *
        wUpright +
      wFall * -0.18;
    if (stuntAlpha > 0.005) {
      targetSpineRotX = THREE.MathUtils.lerp(targetSpineRotX, stuntRes.spineRotX, stuntAlpha);
      targetSpineRotY = THREE.MathUtils.lerp(targetSpineRotY, stuntRes.spineRotY, stuntAlpha);
      targetSpineRotZ = THREE.MathUtils.lerp(targetSpineRotZ, stuntRes.spineRotZ, stuntAlpha);
    }

    const bodyDamp = stuntAlpha > 0.1 || isClimbingNow ? 20.0 : 12.5;
    const neckDamp = stuntAlpha > 0.1 || isClimbingNow ? 20.0 : 8.8;
    const headDamp = stuntAlpha > 0.1 || isClimbingNow ? 20.0 : 7.2;
    if (!hm.initialized) {
      hm.hipsPosX = targetHipsPosX;
      hm.hipsPosZ = targetHipsPosZ;
      hm.hipsRotX = targetHipsRotX;
      hm.hipsRotY = targetHipsRotY;
      hm.hipsRotZ = targetHipsRotZ;
      hm.spineRotX = targetSpineRotX;
      hm.spineRotY = targetSpineRotY;
      hm.spineRotZ = targetSpineRotZ;
    } else {
      hm.hipsPosX = damp(hm.hipsPosX, targetHipsPosX, bodyDamp, dt);
      hm.hipsPosZ = damp(hm.hipsPosZ, targetHipsPosZ, bodyDamp, dt);
      hm.hipsRotX = damp(hm.hipsRotX, targetHipsRotX, bodyDamp, dt);
      hm.hipsRotY = damp(hm.hipsRotY, targetHipsRotY, bodyDamp, dt);
      hm.hipsRotZ = damp(hm.hipsRotZ, targetHipsRotZ, bodyDamp, dt);
      hm.spineRotX = damp(hm.spineRotX, targetSpineRotX, bodyDamp, dt);
      hm.spineRotY = damp(hm.spineRotY, targetSpineRotY, bodyDamp, dt);
      hm.spineRotZ = damp(hm.spineRotZ, targetSpineRotZ, bodyDamp, dt);
    }
    rig.hipsGroup.position.x = hm.hipsPosX;
    rig.hipsGroup.position.z = hm.hipsPosZ;
    rig.hipsGroup.rotation.set(hm.hipsRotX, hm.hipsRotY, hm.hipsRotZ);
    rig.spineGroup.rotation.set(hm.spineRotX, hm.spineRotY, hm.spineRotZ);
    rig.torsoGroup.scale.set(1 + breath * 0.007, 1 + breath * 0.011, 1 + breath * 0.016);

    // Distribute pitch, yaw, and tilt smoothly across neck + head with phase-lagged follow-through & subtle micro-movements
    const headAimY =
      holdArmStyle === 'twoHandRifle'
        ? 0.38
        : holdArmStyle === 'pistol'
          ? 0.08
          : exploreProp === 'tombak' && holdArmStyle === 'twoHandTool'
            ? 0.24 - spearThrust * 0.18
            : exploreProp === 'cangkul' && holdArmStyle === 'twoHandTool'
              ? 0.14
              : punchGuard * 0.1 + wBack * 0.24;
    const headAimPitch =
      isClimbingNow
        ? -0.34
        : isBinocularZoom
          ? -0.06
          : holdArmStyle === 'twoHandRifle'
            ? 0.08 - recoilKick * 0.16
            : exploreProp === 'cangkul' && holdArmStyle === 'twoHandTool'
              ? 0.14 + hoeChop * 0.24
              : exploreProp === 'sabit' && holdArmStyle === 'oneHand'
                ? 0.16
                : pickReach * 0.36 + wBack * 0.04;
    const headAimRoll = holdArmStyle === 'twoHandRifle' ? -0.14 : 0;
    const microHeadWeight = (1 - stuntAlpha) * (hasHeldPose ? 0.35 : 1.0) * wUpright;
    const headMicroYaw =
      (Math.sin(t * 0.43 + 0.4) * 0.6 + Math.sin(t * 0.89 + 1.7) * 0.4) * 0.016 * microHeadWeight;
    const headMicroPitch =
      (Math.sin(t * 0.51 + 2.0) * 0.65 + Math.sin(t * 1.07) * 0.35) * 0.011 * microHeadWeight;
    const headMicroRoll =
      (Math.sin(t * 0.34 + 1.2) * 0.6 + Math.sin(t * 0.77 + 2.6) * 0.4) * 0.013 * microHeadWeight;

    let totalHeadYaw =
      rig.headYaw * (1 - (hasHeldPose || isClimbingNow ? 0.65 : 0)) +
      headMicroYaw +
      rig.wWalk * (swHead * 0.045) * wUpright +
      rig.wWave * -0.06 +
      wPoint * -0.18 +
      wPunchPose * 0.2 +
      wCoverMouth * (0.1 + Math.sin(t * 1.2) * 0.05) +
      wScratchHead * 0.14 +
      wFacepalm * (-0.06 + Math.sin(t * 0.85) * 0.06) +
      headAimY;
    let totalHeadPitch =
      hunchHead * wUpright +
      rig.headPitch +
      headMicroPitch +
      rig.faceState.headTiltX +
      talkNod +
      wIdle * (breathHead * 0.014) +
      rig.wWalk * (Math.abs(cw) * 0.032) * wUpright +
      wCrouch * -0.34 +
      wSit * (0.04 + breathHead * 0.015) +
      wPunchPose * 0.08 +
      wCoverMouth * 0.06 +
      wScratchHead * -0.08 +
      wFacepalm * (0.28 + sighWave * 0.04) +
      wProne * -1.04 +
      headAimPitch;
    let totalHeadRoll =
      (rig.wWave * (-0.12 + Math.sin(rig.wavePhase * 0.5) * 0.04) +
        contrappostoSign * 0.014 * contraWeight +
        headMicroRoll +
        wCoverMouth * -0.07 +
        wScratchHead * (0.14 + Math.sin(t * 1.8) * 0.025) +
        wFacepalm * -0.08 +
        wIdle *
          (breathSlow *
            (rig.id === 'zezen'
              ? 0.034
              : rig.id === 'dekdun'
                ? 0.032
                : rig.id === 'risma'
                  ? 0.028
                  : rig.id === 'omyek'
                    ? 0.018
                    : rig.id === 'walimah'
                      ? 0.02
                      : 0.022)) +
        (currentExpression === 'happy' || rig.id === 'dekdun' ? Math.sin(t * 2.1) * 0.026 : 0)) *
        wUpright +
      headAimRoll;
    if (wFall > 0.005) {
      totalHeadPitch = THREE.MathUtils.lerp(totalHeadPitch, 0.24 + Math.sin(t * 2.2) * 0.04, wFall);
      totalHeadYaw = THREE.MathUtils.lerp(totalHeadYaw, -0.32 + Math.sin(t * 1.1) * 0.08, wFall);
      totalHeadRoll = THREE.MathUtils.lerp(totalHeadRoll, 0.18, wFall);
    }
    if (stuntAlpha > 0.005) {
      totalHeadPitch = THREE.MathUtils.lerp(totalHeadPitch, stuntRes.headPitch + rig.faceState.headTiltX * 0.35, stuntAlpha);
      totalHeadYaw = THREE.MathUtils.lerp(totalHeadYaw, stuntRes.headYaw, stuntAlpha);
      totalHeadRoll = THREE.MathUtils.lerp(totalHeadRoll, stuntRes.headRoll, stuntAlpha);
    }
    if (!hm.initialized) {
      hm.neckRotX = totalHeadPitch * 0.34;
      hm.neckRotY = totalHeadYaw * 0.35;
      hm.neckRotZ = totalHeadRoll * 0.34;
      hm.headRotX = totalHeadPitch * 0.66;
      hm.headRotY = totalHeadYaw * 0.65;
      hm.headRotZ = totalHeadRoll * 0.66;
    } else {
      hm.neckRotX = damp(hm.neckRotX, totalHeadPitch * 0.34, neckDamp, dt);
      hm.neckRotY = damp(hm.neckRotY, totalHeadYaw * 0.35, neckDamp, dt);
      hm.neckRotZ = damp(hm.neckRotZ, totalHeadRoll * 0.34, neckDamp, dt);
      hm.headRotX = damp(hm.headRotX, totalHeadPitch * 0.66, headDamp, dt);
      hm.headRotY = damp(hm.headRotY, totalHeadYaw * 0.65, headDamp, dt);
      hm.headRotZ = damp(hm.headRotZ, totalHeadRoll * 0.66, headDamp, dt);
    }
    rig.neckGroup.rotation.set(hm.neckRotX, hm.neckRotY, hm.neckRotZ);
    rig.headGroup.rotation.set(hm.headRotX, hm.headRotY, hm.headRotZ);

    // Arms (phase-delayed overlap + relaxed natural elbow bend at rest)
    const useLeftWave = activeCharacter === 'all' && rig.id === 'risma';
    const lTalk = rigTalking && !rig.talkPause ? Math.sin(t * 5.8) * 0.14 : 0;
    const rTalk = rigTalking && !rig.talkPause ? Math.sin(t * 5.8 + 1.4) * 0.16 : 0;
    const walkArmClearL = rig.wWalk * (0.095 + Math.max(0, -swArm) * 0.038 + wBack * 0.08);
    const walkArmClearR = rig.wWalk * (-0.095 - Math.max(0, swArm) * 0.038 - wBack * 0.08);
    const walkArmYawL = rig.wWalk * Math.max(0, -swArm) * 0.11;
    const walkArmYawR = rig.wWalk * -Math.max(0, swArm) * 0.11;
    const sprintSwingAmp = 0.66 + wSprint * 0.52 - wBack * 0.24;
    const sprintElbowBias = wSprint * -1.32 + wBack * -0.22;
    const idleArmOutL = 0.105 + contrappostoSign * 0.012 * contraWeight + breathArm * 0.024 - idleShiftXDelayed * 0.008;
    const idleArmOutR = -0.105 + contrappostoSign * 0.012 * contraWeight - breathArm * 0.024 - idleShiftXDelayed * 0.008;
    const idleElbowBaseL = -0.21 - contrappostoSign * 0.02 * contraWeight;
    const idleElbowBaseR = -0.23 + contrappostoSign * 0.02 * contraWeight;

    let lSX = 0, lSY = 0, lSZ = 0, lEX = 0, lEY = 0, lEZ = 0;
    let rSX = 0, rSY = 0, rSZ = 0, rEX = 0, rEY = 0, rEZ = 0;

    if (isClimbingNow) {
      // Alternating ladder rung climbing reach
      const cL = Math.sin(climbPh);
      const cR = -cL;
      lSX = -1.68 + cL * 0.44;
      lSY = 0.06;
      lSZ = 0.16;
      lEX = -0.82 - Math.max(0, -cL) * 0.56;
      lEZ = -0.08;
      rSX = -1.68 + cR * 0.44;
      rSY = -0.06;
      rSZ = -0.16;
      rEX = -0.82 - Math.max(0, -cR) * 0.56;
      rEZ = 0.08;
    } else if (wProne > 0.35) {
      const crawlL = rig.wWalk * sw * 0.38;
      const crawlR = rig.wWalk * -sw * 0.38;
      const isProneFirearm = holdArmStyle === 'twoHandRifle' || holdArmStyle === 'pistol';
      const isProneRemote = holdArmStyle === 'remote';
      // Torso pitches ~+1.30 rad in prone, so forearm needs ~-2.87 total to stay level forward above grass
      if (hasHeldPose && !isProneRemote) {
        const longLift = heldPropIsLong ? -0.08 : -0.04;
        lSX = isProneFirearm ? -1.58 - recoilKick * 0.35 : -1.54 + crawlL * 0.3;
        lSY = isProneFirearm ? 0.18 : 0.14;
        lSZ = isProneFirearm ? 0.18 : 0.24;
        lEX = isProneFirearm ? -1.16 : -1.08;
        lEZ = isProneFirearm ? -0.14 : -0.18;
        rSX = -1.6 + longLift - recoilKick * 0.42;
        rSY = isProneFirearm ? -0.08 : -0.12;
        rSZ = isProneFirearm ? 0.06 : -0.14;
        rEX = -1.18 + (isProneFirearm ? recoilKick * 0.25 : 0);
        rEZ = isProneFirearm ? 0.08 : 0.06;
      } else {
        lSX = -1.54 + crawlL;
        lSY = 0.14;
        lSZ = 0.32;
        lEX = -1.18 - Math.max(0, crawlL) * 0.22;
        lEZ = -0.22;
        rSX = -1.54 + crawlR;
        rSY = -0.14;
        rSZ = -0.32;
        rEX = -1.18 - Math.max(0, crawlR) * 0.22;
        rEZ = 0.22;
      }
    } else if (useLeftWave) {
      // Risma waves cheerfully with +X (viewer's right) outer arm
      const waveForearmSwayL = Math.sin(rig.wavePhase) * 0.24;
      lSX = wIdle * (armIdleOffsetX + breathArm * 0.024 - lTalk) + rig.wWalk * (-swArm * 0.66) + rig.wWave * -0.32;
      lSY = rig.wWave * -0.54 + walkArmYawL;
      lSZ = wIdle * idleArmOutL + walkArmClearL + rig.wWave * 1.35;
      lEX = wIdle * (idleElbowBaseL - Math.max(0, lTalk) * 0.8) + rig.wWalk * (-0.25 - Math.max(0, -swElbow) * 0.48) + rig.wWave * -1.62;
      lEZ = rig.wWave * (-0.12 - waveForearmSwayL);
      rSX = wIdle * (armIdleOffsetX + breathArm * 0.024 - rTalk) + rig.wWalk * (swArm * 0.66) + rig.wWave * (-0.12 - rTalk * 0.5);
      rSY = walkArmYawR;
      rSZ = wIdle * idleArmOutR + walkArmClearR + rig.wWave * -0.22;
      rEX = wIdle * (idleElbowBaseR - Math.max(0, rTalk) * 0.7) + rig.wWalk * (-0.25 - Math.max(0, swElbow) * 0.48) + rig.wWave * -0.45;
    } else if (hasHeldPose) {
      if (holdArmStyle === 'handlebar') {
        const steerLean = exploreSteer * 0.08;
        lSX = -0.78 + steerLean; lSY = 0.08; lSZ = 0.12; lEX = -0.62; lEZ = -0.06;
        rSX = -0.78 - steerLean; rSY = -0.08; rSZ = -0.12; rEX = -0.62; rEZ = 0.06;
      } else if (holdArmStyle === 'remote') {
        lSX = -0.58 + breath * 0.02; lSY = 0.32; lSZ = 0.1; lEX = -0.96; lEZ = -0.14;
        rSX = -0.58 + breath * 0.02; rSY = -0.32; rSZ = -0.1; rEX = -0.96; rEZ = 0.14;
      } else if (holdArmStyle === 'pistol') {
        lSX = -1.24 - recoilKick * 0.75 + toolWalkBob * 0.35; lSY = 0.08; lSZ = -0.06; lEX = -0.32 + recoilKick * 0.2; lEZ = -0.1;
        rSX = -1.24 - recoilKick + toolWalkBob * 0.35; rSY = 0.0; rSZ = 0.14; rEX = -0.28 + recoilKick * 0.25;
      } else if (holdArmStyle === 'twoHandRifle') {
        lSX = -0.92 - recoilKick * 0.55 + toolWalkBob * 0.3; lSY = 0.28; lSZ = 0.16; lEX = -0.78 + recoilKick * 0.2; lEZ = -0.14;
        rSX = -0.26 - recoilKick * 0.65 + toolWalkBob * 0.3; rSY = 0.06; rSZ = 0.34; rEX = -1.28 + recoilKick * 0.45;
      } else if (holdArmStyle === 'twoHandTool') {
        if (exploreProp === 'cangkul') {
          lSX = -0.82 - hoeLift * 0.95 + hoeChop * 0.45 + toolWalkBob * 0.4; lSY = 0.28; lSZ = 0.12; lEX = -0.74 - hoeLift * 0.25 + hoeChop * 0.25; lEZ = -0.12;
          rSX = -0.58 - hoeLift * 1.48 + hoeChop * 0.48 - hoeDigPull * 0.22 + toolWalkBob * 0.5; rSY = -0.06; rSZ = 0.14; rEX = -0.58 - hoeLift * 0.22 + hoeChop * 0.28 - hoeDigPull * 0.28;
        } else if (exploreProp === 'kapak') {
          const chopSwing = exploreToolPressed ? workPulse : 0;
          lSX = -0.84 - chopSwing * 0.72 + toolWalkBob * 0.3; lSY = 0.24; lSZ = 0.12; lEX = -0.72 + chopSwing * 0.28; lEZ = -0.10;
          rSX = -0.82 - chopSwing * 0.92 + toolWalkBob * 0.35; rSY = -0.04; rSZ = 0.14; rEX = -0.56 + chopSwing * 0.36;
        } else if (exploreProp === 'teropong') {
          if (isBinocularZoom) {
            lSX = -1.32; lSY = 0.26; lSZ = 0.08; lEX = -1.28; lEZ = -0.22;
            rSX = -1.34; rSY = -0.24; rSZ = -0.08; rEX = -1.30; rEZ = 0.22;
          } else {
            lSX = -0.58 + toolWalkBob * 0.25; lSY = 0.24; lSZ = 0.12; lEX = -0.86; lEZ = -0.12;
            rSX = -0.58 + toolWalkBob * 0.25; rSY = -0.22; rSZ = -0.12; rEX = -0.86; rEZ = 0.12;
          }
        } else if (exploreProp === 'pancing') {
          const castLift =
            fishingPhase === 'casting'
              ? Math.sin(Math.min(1, fishingCastTimer / 0.55) * Math.PI) * 0.92
              : fishingPhase === 'biting'
                ? 0.24 + Math.sin(elapsedTime * 14.0) * 0.12
                : fishingPhase === 'reeling'
                  ? 0.52
                  : 0;
          const reelCrank =
            fishingPhase === 'reeling' || fishingPhase === 'biting'
              ? Math.sin(elapsedTime * 13.0) * 0.18
              : 0;
          lSX = -0.74 - castLift * 0.35 + toolWalkBob * 0.2; lSY = 0.22; lSZ = 0.12; lEX = -0.82 - reelCrank; lEZ = -0.1;
          rSX = -0.78 - castLift * 0.72 + toolWalkBob * 0.25; rSY = -0.04; rSZ = 0.08; rEX = -0.64 + castLift * 0.28;
        } else if (exploreProp === 'tangga') {
          // Carrying extension ladder comfortably at side with left balance arm
          lSX = -0.45 + toolWalkBob * 0.35; lSY = 0.14; lSZ = 0.18; lEX = -0.68; lEZ = -0.08;
          rSX = -0.62 + toolWalkBob * 0.25; rSY = -0.08; rSZ = -0.12; rEX = -0.92; rEZ = 0.06;
        } else {
          // tombak two-handed spear thrust
          lSX = -0.92 + spearDraw * 0.22 - spearThrust * 0.42 + toolWalkBob * 0.35; lSY = 0.26; lSZ = 0.12; lEX = -0.68 - spearDraw * 0.25 + spearThrust * 0.5; lEZ = -0.12;
          rSX = -0.24 + spearDraw * 0.52 - spearThrust * 0.98 + toolWalkBob * 0.4; rSY = 0.04; rSZ = 0.22; rEX = -1.12 - spearDraw * 0.32 + spearThrust * 0.94;
        }
      } else {
        // oneHand (sabit, semprot wand, pisau, palu, obeng, bor, gergaji, lem, lakban)
        const airArmX = wAir * -0.52;
        const airArmZ = wAir * 0.36;
        const crouchArmX = wCrouch * -0.28;
        const semprotPump = exploreProp === 'semprot' ? Math.sin(elapsedTime * 3.6) * 0.18 : 0;
        if (exploreProp === 'sabit') {
          lSX = -0.84 + toolWalkBob * 0.4 - wSprint * sw * 0.25;
          lSY = 0.22 + walkArmYawL;
          lSZ = 0.14 + airArmZ;
          lEX = -0.54 - sickleSweep * 0.18;
          rSX = -0.68 - sickleBack * 0.14 + sickleSweep * 0.18 + toolWalkBob * 0.4;
          rSY = 0.52 - sickleBack * 0.42 + sickleSweep * 0.18;
          rSZ = -0.12 - sickleBack * 0.38 + sickleSweep * 0.58;
          rEX = -0.52 + sickleBack * 0.18 - sickleSweep * 0.32;
        } else if (exploreProp === 'pisau') {
          lSX = -0.88 + wSprint * (-sw * 0.35);
          lSY = 0.14;
          lSZ = 0.16 + airArmZ;
          lEX = -1.25;
          rSX = -0.82 - knifeWind * 0.85 + knifeSlash * 0.52 + toolWalkBob * 0.4;
          rSY = -0.12 - knifeSlash * 0.35;
          rSZ = -0.06 - knifeWind * 0.22 + knifeSlash * 0.52;
          rEX = -0.68 - knifeWind * 0.26 + knifeSlash * 0.34;
        } else if (
          exploreProp === 'palu' ||
          exploreProp === 'obeng' ||
          exploreProp === 'bor' ||
          exploreProp === 'gergaji' ||
          exploreProp === 'lem' ||
          exploreProp === 'lakban'
        ) {
          const actActive = exploreToolPressed;
          const hammerSwing = exploreProp === 'palu' && actActive ? workPulse * 0.72 : 0;
          const sawStroke = exploreProp === 'gergaji' && actActive ? workPulse * 0.42 : 0;
          const twist = exploreProp === 'obeng' && actActive ? Math.sin(elapsedTime * 14.0) * 0.24 : 0;
          const gluePush = (exploreProp === 'lem' || exploreProp === 'lakban') && actActive ? 0.24 + Math.sin(elapsedTime * 6.5) * 0.12 : 0;
          const drillBrace = exploreProp === 'bor' && actActive ? 0.18 : 0;
          lSX =
            (wIdle * (armIdleOffsetX + breathArm * 0.024 - lTalk) + rig.wWalk * (-swArm * sprintSwingAmp)) * (1 - wAir * 0.55) +
            crouchArmX +
            airArmX;
          lSY = walkArmYawL;
          lSZ = wIdle * idleArmOutL + walkArmClearL + airArmZ;
          lEX =
            wIdle * (idleElbowBaseL - Math.max(0, lTalk) * 0.8) +
            rig.wWalk * (-0.25 - Math.max(0, -swElbow) * 0.48 + sprintElbowBias) +
            wCrouch * -0.54 +
            wAir * -0.48;
          rSX = -0.82 - hammerSwing - drillBrace - gluePush + sawStroke * 0.55 + toolWalkBob * 0.35;
          rSY = -0.05 + twist;
          rSZ = -0.04;
          rEX = -0.68 + hammerSwing * 0.42 - sawStroke * 0.65 - drillBrace * 0.3;
        } else {
          // semprot
          lSX =
            (wIdle * (armIdleOffsetX + breathArm * 0.024 - lTalk) + rig.wWalk * (-swArm * sprintSwingAmp)) * (1 - wAir * 0.55) +
            crouchArmX +
            airArmX +
            semprotPump;
          lSY = walkArmYawL;
          lSZ = wIdle * idleArmOutL + walkArmClearL + airArmZ;
          lEX =
            wIdle * (idleElbowBaseL - Math.max(0, lTalk) * 0.8) +
            rig.wWalk * (-0.25 - Math.max(0, -swElbow) * 0.48 + sprintElbowBias) +
            wCrouch * -0.54 +
            wAir * -0.48 -
            Math.abs(semprotPump) * 0.4;
          rSX = (isSprayActive ? -0.88 : -0.8) + toolWalkBob;
          rSY = -0.06 + spraySweep;
          rSZ = -0.06;
          rEX = isSprayActive ? -0.62 : -0.68;
        }
      }
      // Natural posture compensation: raise held tools/weapons smoothly when crouching, sneaking, or sitting
      if (wCrouch > 0.01 || wSit > 0.01) {
        const carryLift = (wCrouch * 0.24 + wSit * 0.14) * (heldPropIsLong ? 1.25 : 0.72);
        rSX -= carryLift;
        rEX -= carryLift * 0.42;
        if (holdArmStyle === 'twoHandRifle' || holdArmStyle === 'twoHandTool' || holdArmStyle === 'pistol') {
          lSX -= carryLift * 0.85;
          lEX -= carryLift * 0.3;
        }
      }
    } else {
      const airArmX = wAir * -0.52;
      const airArmZ = wAir * 0.36;
      const crouchArmX = wCrouch * -0.96;
      lSX =
        (wIdle * (armIdleOffsetX + breathArm * 0.024 - contrappostoSign * 0.02 * contraWeight - lTalk) +
          rig.wWalk * (-swArm * sprintSwingAmp) +
          rig.wWave * (-0.14 - lTalk * 0.5)) *
          (1 - wAir * 0.55) +
        crouchArmX +
        airArmX;
      lSY = walkArmYawL + wIdle * contrappostoSign * 0.04 * contraWeight + wCrouch * -0.22;
      lSZ = wIdle * idleArmOutL + walkArmClearL + rig.wWave * 0.18 + wCrouch * 0.14 + airArmZ;
      lEX =
        wIdle * (idleElbowBaseL + breathArm * 0.018 - Math.max(0, lTalk) * 0.8) +
        rig.wWalk * (-0.25 - Math.max(0, -swElbow) * 0.48 + sprintElbowBias) +
        rig.wWave * -0.68 +
        wCrouch * -1.12 +
        wAir * -0.48;
      rSX =
        (wIdle * (armIdleOffsetX + breathArm * 0.024 + contrappostoSign * 0.02 * contraWeight - rTalk) +
          rig.wWalk * (swArm * sprintSwingAmp) +
          rig.wWave * -0.38) *
          (1 - wAir * 0.55) +
        crouchArmX +
        airArmX;
      // Natural human wave: upper arm abducted ~78 deg, elbow flexed ~95 deg upright, palm facing forward toward audience
      const waveForearmSwayR = Math.sin(rig.wavePhase) * 0.24;
      rSY = rig.wWave * 0.54 + walkArmYawR + wIdle * contrappostoSign * 0.04 * contraWeight + wCrouch * 0.22;
      rSZ =
        wIdle * idleArmOutR +
        walkArmClearR +
        rig.wWave * -1.35 +
        wCrouch * -0.14 -
        airArmZ;
      rEX =
        wIdle * (idleElbowBaseR + breathArm * 0.018 - Math.max(0, rTalk) * 0.7) +
        rig.wWalk * (-0.25 - Math.max(0, swElbow) * 0.48 + sprintElbowBias) +
        rig.wWave * -1.62 +
        wCrouch * -1.12 +
        wAir * -0.48;
      rEZ = rig.wWave * (0.12 + waveForearmSwayR);

      if (wSit > 0.01) {
        // Casual ground sit: left forearm rests across raised knee (or lap for sarung/gamis), right palm braces ground
        const sitLeftSX = hasSarung || hasGamis ? -0.78 : -1.04;
        const sitLeftEX = hasSarung || hasGamis ? -0.76 : -0.92;
        const sitIdleSway = Math.sin(t * 0.72) * 0.022;
        const sitBreathY = breathSpine * 0.018;
        lSX = THREE.MathUtils.lerp(lSX, sitLeftSX + sitBreathY, wSit);
        lSY = THREE.MathUtils.lerp(lSY, -0.14 + sitIdleSway * 0.5, wSit);
        lSZ = THREE.MathUtils.lerp(lSZ, 0.12, wSit);
        lEX = THREE.MathUtils.lerp(lEX, sitLeftEX, wSit);
        lEZ = THREE.MathUtils.lerp(lEZ, -0.12, wSit);
        rSX = THREE.MathUtils.lerp(rSX, 0.46, wSit);
        rSY = THREE.MathUtils.lerp(rSY, 0.18, wSit);
        rSZ = THREE.MathUtils.lerp(rSZ, -0.30 + sitIdleSway * 0.4, wSit);
        rEX = THREE.MathUtils.lerp(rEX, -0.16, wSit);
      }

      if (wFall > 0.01) {
        // Impact flinch & pained recovery breathing tremor
        const fallTremor = Math.sin(t * 18.0) * 0.015;
        const fallPuff = breath * 0.035;
        lSX = THREE.MathUtils.lerp(lSX, 0.22 + fallPuff, wFall);
        lSY = THREE.MathUtils.lerp(lSY, 0.18, wFall);
        lSZ = THREE.MathUtils.lerp(lSZ, 0.62 + fallTremor, wFall);
        lEX = THREE.MathUtils.lerp(lEX, -0.34, wFall);
        lEZ = THREE.MathUtils.lerp(lEZ, Math.sin(t * 2.2) * 0.05, wFall);
        rSX = THREE.MathUtils.lerp(rSX, -0.92 + fallPuff, wFall);
        rSY = THREE.MathUtils.lerp(rSY, 0.28, wFall);
        rSZ = THREE.MathUtils.lerp(rSZ, -0.18 + fallTremor, wFall);
        rEX = THREE.MathUtils.lerp(rEX, -1.26, wFall);
        rEZ = THREE.MathUtils.lerp(rEZ, -Math.sin(t * 2.2) * 0.04, wFall);
      }

      if (wPoint > 0.01) {
        // Natural posture: torso counter-balances outstretched arm
        lSX = THREE.MathUtils.lerp(lSX, 0.14 + breath * 0.015, wPoint);
        lSY = THREE.MathUtils.lerp(lSY, 0.08, wPoint);
        lSZ = THREE.MathUtils.lerp(lSZ, 0.18, wPoint);
        lEX = THREE.MathUtils.lerp(lEX, -0.42, wPoint);
        rSX = THREE.MathUtils.lerp(rSX, -1.50 + breath * 0.012, wPoint);
        rSY = THREE.MathUtils.lerp(rSY, -0.10, wPoint);
        rSZ = THREE.MathUtils.lerp(rSZ, -0.04, wPoint);
        rEX = THREE.MathUtils.lerp(rEX, -0.10, wPoint);
      }

      if (wPunchPose > 0.01) {
        const lP = THREE.MathUtils.lerp(-1.14, -1.52, punchPoseDriveL) + punchPoseWindL * 0.16;
        const lPE = THREE.MathUtils.lerp(-1.6, -0.1, punchPoseDriveL);
        const lPSZ = THREE.MathUtils.lerp(0.12, -0.18, punchPoseDriveL);
        const rP = THREE.MathUtils.lerp(-1.16, -1.58, punchPoseDriveR) + punchPoseWindR * 0.22;
        const rPE = THREE.MathUtils.lerp(-1.62, -0.08, punchPoseDriveR);
        const rPSZ = THREE.MathUtils.lerp(-0.12, 0.18, punchPoseDriveR);
        lSX = THREE.MathUtils.lerp(lSX, lP, wPunchPose);
        lSY = THREE.MathUtils.lerp(lSY, 0.18, wPunchPose);
        lSZ = THREE.MathUtils.lerp(lSZ, lPSZ, wPunchPose);
        lEX = THREE.MathUtils.lerp(lEX, lPE, wPunchPose);
        rSX = THREE.MathUtils.lerp(rSX, rP, wPunchPose);
        rSY = THREE.MathUtils.lerp(rSY, -0.18, wPunchPose);
        rSZ = THREE.MathUtils.lerp(rSZ, rPSZ, wPunchPose);
        rEX = THREE.MathUtils.lerp(rEX, rPE, wPunchPose);
      }

      if (wCoverMouth > 0.01) {
        lSX = THREE.MathUtils.lerp(lSX, -0.32 + breath * 0.02, wCoverMouth);
        lSY = THREE.MathUtils.lerp(lSY, 0.28, wCoverMouth);
        lSZ = THREE.MathUtils.lerp(lSZ, 0.12, wCoverMouth);
        lEX = THREE.MathUtils.lerp(lEX, -1.04, wCoverMouth);
        rSX = THREE.MathUtils.lerp(rSX, -1.28 + breath * 0.015, wCoverMouth);
        rSY = THREE.MathUtils.lerp(rSY, -0.25, wCoverMouth);
        rSZ = THREE.MathUtils.lerp(rSZ, -0.16, wCoverMouth);
        rEX = THREE.MathUtils.lerp(rEX, -1.45, wCoverMouth);
      }

      if (wScratchHead > 0.01) {
        const scratchItch = Math.sin(t * 7.5) * 0.06;
        lSX = THREE.MathUtils.lerp(lSX, 0.08, wScratchHead);
        lSY = THREE.MathUtils.lerp(lSY, 0.16, wScratchHead);
        lSZ = THREE.MathUtils.lerp(lSZ, 0.34, wScratchHead);
        lEX = THREE.MathUtils.lerp(lEX, -1.18, wScratchHead);
        lEZ = THREE.MathUtils.lerp(lEZ, -0.3, wScratchHead);
        rSX = THREE.MathUtils.lerp(rSX, -1.65 + scratchItch * 0.5, wScratchHead);
        rSY = THREE.MathUtils.lerp(rSY, -0.25, wScratchHead);
        rSZ = THREE.MathUtils.lerp(rSZ, -0.45 + scratchItch * 0.4, wScratchHead);
        rEX = THREE.MathUtils.lerp(rEX, -1.55 + scratchItch, wScratchHead);
      }

      if (wFacepalm > 0.01) {
        const sighSink = Math.sin(t * 1.45) * 0.035;
        lSX = THREE.MathUtils.lerp(lSX, -0.04 + breath * 0.015, wFacepalm);
        lSZ = THREE.MathUtils.lerp(lSZ, 0.12, wFacepalm);
        lEX = THREE.MathUtils.lerp(lEX, -0.28, wFacepalm);
        rSX = THREE.MathUtils.lerp(rSX, -1.35 + sighSink, wFacepalm);
        rSY = THREE.MathUtils.lerp(rSY, -0.22, wFacepalm);
        rSZ = THREE.MathUtils.lerp(rSZ, -0.12, wFacepalm);
        rEX = THREE.MathUtils.lerp(rEX, -1.48, wFacepalm);
      }

      // Unarmed Jab-Cross Punch (Explore Pukul)
      if (punchGuard > 0.01) {
        const lPunchSX = THREE.MathUtils.lerp(-1.04, -1.52, jabPulse);
        const lPunchEX = THREE.MathUtils.lerp(-1.48, -0.14, jabPulse);
        const lPunchSZ = THREE.MathUtils.lerp(0.14, -0.16, jabPulse);
        const rPunchSX = THREE.MathUtils.lerp(-1.06, -1.54, crossPulse);
        const rPunchEX = THREE.MathUtils.lerp(-1.48, -0.12, crossPulse);
        const rPunchSZ = THREE.MathUtils.lerp(-0.14, 0.18, crossPulse);
        lSX = THREE.MathUtils.lerp(lSX, lPunchSX, punchGuard);
        lSY = THREE.MathUtils.lerp(lSY, 0.12, punchGuard);
        lSZ = THREE.MathUtils.lerp(lSZ, lPunchSZ, punchGuard);
        lEX = THREE.MathUtils.lerp(lEX, lPunchEX, punchGuard);
        rSX = THREE.MathUtils.lerp(rSX, rPunchSX, punchGuard);
        rSY = THREE.MathUtils.lerp(rSY, -0.12, punchGuard);
        rSZ = THREE.MathUtils.lerp(rSZ, rPunchSZ, punchGuard);
        rEX = THREE.MathUtils.lerp(rEX, rPunchEX, punchGuard);
      }

      // Unarmed Pickup Reach (Ambil) with right arm reaching floor level & left hand bracing knee
      if (pickReach > 0.01 || pickCarry > 0.01) {
        const pArmW = Math.max(pickReach, pickCarry);
        rSX = THREE.MathUtils.lerp(rSX, -1.64 * pickReach - 0.58 * pickCarry, pArmW);
        rSY = THREE.MathUtils.lerp(rSY, -0.06, pArmW);
        rSZ = THREE.MathUtils.lerp(rSZ, -0.12 * pickReach, pArmW);
        rEX = THREE.MathUtils.lerp(rEX, -0.06 * pickReach - 0.95 * pickCarry, pArmW);
        lSX = THREE.MathUtils.lerp(lSX, -0.88, pickReach);
        lSY = THREE.MathUtils.lerp(lSY, 0.18, pickReach);
        lSZ = THREE.MathUtils.lerp(lSZ, 0.14, pickReach);
        lEX = THREE.MathUtils.lerp(lEX, -0.92, pickReach);
      }
    }

    if (stuntAlpha > 0.005) {
      lSX = THREE.MathUtils.lerp(lSX, stuntRes.lSX, stuntAlpha);
      lSY = THREE.MathUtils.lerp(lSY, stuntRes.lSY, stuntAlpha);
      lSZ = THREE.MathUtils.lerp(lSZ, stuntRes.lSZ, stuntAlpha);
      lEX = THREE.MathUtils.lerp(lEX, stuntRes.lEX, stuntAlpha);
      lEY = THREE.MathUtils.lerp(lEY, stuntRes.lEY, stuntAlpha);
      lEZ = THREE.MathUtils.lerp(lEZ, stuntRes.lEZ, stuntAlpha);
      // When holding an item during a floor stunt, keep right arm cradling it clear of the dirt
      const protectHeldR = hasHeldPose && effectiveStunt !== 'sembunyi';
      if (protectHeldR) {
        rSX = THREE.MathUtils.lerp(rSX, -1.08, stuntAlpha * 0.65);
        rSY = THREE.MathUtils.lerp(rSY, -0.08, stuntAlpha * 0.5);
        rSZ = THREE.MathUtils.lerp(rSZ, -0.22, stuntAlpha * 0.55);
        rEX = THREE.MathUtils.lerp(rEX, -0.96, stuntAlpha * 0.65);
      } else {
        rSX = THREE.MathUtils.lerp(rSX, stuntRes.rSX, stuntAlpha);
        rSY = THREE.MathUtils.lerp(rSY, stuntRes.rSY, stuntAlpha);
        rSZ = THREE.MathUtils.lerp(rSZ, stuntRes.rSZ, stuntAlpha);
        rEX = THREE.MathUtils.lerp(rEX, stuntRes.rEX, stuntAlpha);
        rEY = THREE.MathUtils.lerp(rEY, stuntRes.rEY, stuntAlpha);
        rEZ = THREE.MathUtils.lerp(rEZ, stuntRes.rEZ, stuntAlpha);
      }
    }

    const fastArm = isGunFire || swingActive || pickReach > 0.01 || stuntAlpha > 0.1;
    const armDamp = fastArm ? 24.0 : 11.5;
    const elbowDamp = fastArm ? 24.0 : 9.5;
    rig.leftArm.shoulderGroup.rotation.set(
      damp(rig.leftArm.shoulderGroup.rotation.x, lSX, armDamp, dt),
      damp(rig.leftArm.shoulderGroup.rotation.y, lSY, armDamp, dt),
      damp(rig.leftArm.shoulderGroup.rotation.z, lSZ, armDamp, dt),
    );
    rig.leftArm.elbowGroup.rotation.set(
      damp(rig.leftArm.elbowGroup.rotation.x, lEX, elbowDamp, dt),
      damp(rig.leftArm.elbowGroup.rotation.y, lEY, elbowDamp, dt),
      damp(rig.leftArm.elbowGroup.rotation.z, lEZ, elbowDamp, dt),
    );
    rig.rightArm.shoulderGroup.rotation.set(
      damp(rig.rightArm.shoulderGroup.rotation.x, rSX, armDamp, dt),
      damp(rig.rightArm.shoulderGroup.rotation.y, rSY, armDamp, dt),
      damp(rig.rightArm.shoulderGroup.rotation.z, rSZ, armDamp, dt),
    );
    rig.rightArm.elbowGroup.rotation.set(
      damp(rig.rightArm.elbowGroup.rotation.x, rEX, elbowDamp, dt),
      damp(rig.rightArm.elbowGroup.rotation.y, rEY, elbowDamp, dt),
      damp(rig.rightArm.elbowGroup.rotation.z, rEZ, elbowDamp, dt),
    );
    // Scapular elevation (Y), protraction (Z), and landing shock absorption
    const waveElevL = useLeftWave ? rig.wWave * 0.038 : 0;
    const waveElevR = !useLeftWave ? rig.wWave * 0.038 : 0;
    const climbElevL = isClimbingNow ? Math.max(0, -Math.sin(climbPh)) * 0.028 : 0;
    const climbElevR = isClimbingNow ? Math.max(0, Math.sin(climbPh)) * 0.028 : 0;
    const punchElevR = wPunchPose * (punchPoseDriveR * 0.024) + crossPulse * 0.026;
    const punchElevL = wPunchPose * (punchPoseDriveL * 0.024) + jabPulse * 0.024;
    const faceTouchElev = (wCoverMouth + wFacepalm + wScratchHead) * 0.018;
    const landingShoulderDrop = squashY * 0.12;

    rig.leftArm.shoulderGroup.position.y =
      rig.leftArm.shoulderY + breathShoulder * 0.013 + waveElevL + climbElevL + punchElevL + landingShoulderDrop;
    rig.rightArm.shoulderGroup.position.y =
      rig.rightArm.shoulderY + breathShoulder * 0.013 + waveElevR + climbElevR + punchElevR + faceTouchElev + landingShoulderDrop;

    // Scapular protraction (forward Z) during punch, point, and arm swing
    const walkShZ_L = rig.wWalk * (swArm * -0.016);
    const walkShZ_R = rig.wWalk * (swArm * 0.016);
    const punchProZ_R = wPunchPose * (punchPoseDriveR * 0.038) + crossPulse * 0.036;
    const punchProZ_L = wPunchPose * (punchPoseDriveL * 0.032) + jabPulse * 0.032;
    const pointProZ_R = wPoint * 0.022;
    rig.leftArm.shoulderGroup.position.z = walkShZ_L + punchProZ_L;
    rig.rightArm.shoulderGroup.position.z = walkShZ_R + punchProZ_R + pointProZ_R;

    // Articulated hand & finger grip styles + 2-bone IK left-arm alignment to prop handles
    const triggerPull =
      exploreMode && exploreToolPressed
        ? isGunFire
          ? shotImpulse
          : 0.85
        : 0;
    let rightHandStyle: HandGripStyle = rig.wWave > 0.45 && !useLeftWave ? 'wave' : 'relaxed';
    let leftHandStyle: HandGripStyle = rig.wWave > 0.45 && useLeftWave ? 'wave' : 'relaxed';

    if (isClimbingNow) {
      rightHandStyle = 'handlebar';
      leftHandStyle = 'handlebar';
    } else if (hasHeldPose && stuntAlpha < 0.35) {
      if (holdArmStyle === 'pistol') {
        rightHandStyle = 'pistol';
        leftHandStyle = 'twoHandSupport';
      } else if (holdArmStyle === 'twoHandRifle') {
        rightHandStyle = 'twoHandRifle';
        leftHandStyle = 'twoHandSupport';
      } else if (holdArmStyle === 'twoHandTool') {
        rightHandStyle = 'twoHandTool';
        leftHandStyle = 'twoHandTool';
      } else if (holdArmStyle === 'handlebar') {
        rightHandStyle = 'handlebar';
        leftHandStyle = 'handlebar';
      } else if (holdArmStyle === 'remote') {
        rightHandStyle = 'remote';
        leftHandStyle = 'remote';
      } else {
        rightHandStyle = 'oneHand';
      }
    } else if (stuntAlpha > 0.35 && (stuntRes.rightHandOpen || stuntRes.leftHandOpen)) {
      if (stuntRes.rightHandOpen) rightHandStyle = 'openReach';
      if (stuntRes.leftHandOpen) leftHandStyle = 'openReach';
    } else if (wPoint > 0.35) {
      rightHandStyle = 'point';
    } else if (wCoverMouth > 0.35) {
      rightHandStyle = 'coverMouth';
    } else if (wScratchHead > 0.35) {
      rightHandStyle = 'scratch';
    } else if (wFacepalm > 0.35) {
      rightHandStyle = 'facepalm';
    } else if (wFall > 0.35) {
      leftHandStyle = 'openReach';
      rightHandStyle = 'relaxed';
    } else if (wSit > 0.35) {
      rightHandStyle = 'openReach';
    } else if (punchGuard > 0.25 || wPunchPose > 0.35) {
      rightHandStyle = 'punch';
      leftHandStyle = 'punch';
    } else if (pickReach > 0.15 || pickCarry > 0.15) {
      rightHandStyle = pickGrasp > 0.5 ? 'oneHand' : 'openReach';
    } else if (wSprint > 0.45) {
      rightHandStyle = 'sprint';
      leftHandStyle = 'sprint';
    }

    const rHandSway =
      rightHandStyle === 'wave'
        ? Math.sin(rig.wavePhase - 0.6) * 0.8
        : rightHandStyle === 'scratch'
          ? t * 2.5
          : hoeChop * 0.9 - hoeLift * 0.5 + sickleSweep * 0.7 - knifeSlash * 0.8 + workKinetic.wristLag * 0.85 + recoilKick * 1.6 + breath * 0.25;
    const lHandSway =
      leftHandStyle === 'wave' ? Math.sin(rig.wavePhase - 0.6) * 0.8 : hoeChop * 0.4 + workKinetic.wristLag * 0.3 + breath * 0.25;
    poseHandAndWrist(rig.rightArm.hand, rightHandStyle, dt, triggerPull, rHandSway);
    poseHandAndWrist(rig.leftArm.hand, leftHandStyle, dt, 0, lHandSway);

    // Legs (preserve natural outward toe-out angle from rig contract)
    const clothMoveClamp = hasGamis ? 0.22 : hasSarung ? 0.14 : 0.38;
    const legSwingAmp =
      (hasGamis ? 0.32 : hasSarung ? 0.2 : 0.62) *
      (1 + wSprint * clothMoveClamp - wBack * 0.24) *
      (1 - wCrouch * 0.35) *
      (1 - wProne * 0.88);
    const kneeLiftAmp =
      (hasGamis ? 0.42 : hasSarung ? 0.28 : 0.75) *
      (1 + wSprint * (hasGamis ? 0.28 : hasSarung ? 0.18 : 0.48) - wBack * 0.32) *
      (1 - wCrouch * 0.55) *
      (1 - wProne * 0.85);
    const lToeOut = (rig.leftLeg.ankleJoint.userData.baseToeOutY as number | undefined) ?? 0.06;
    const rToeOut = (rig.rightLeg.ankleJoint.userData.baseToeOutY as number | undefined) ?? -0.06;
    const lAirHipX = hasGamis ? -0.44 : hasSarung ? -0.36 : -0.52;
    const lAirKneeX = hasGamis ? 0.76 : hasSarung ? 0.66 : 0.86;
    const rAirHipX = hasGamis ? -0.28 : hasSarung ? -0.22 : -0.34;
    const rAirKneeX = hasGamis ? 0.56 : hasSarung ? 0.46 : 0.64;

    // Athletic combat/tool stance stagger (left foot slightly forward, right braced back, knees loaded)
    const isCombatStance =
      wIdle > 0.25 &&
      wUpright > 0.5 &&
      (holdArmStyle === 'pistol' ||
        holdArmStyle === 'twoHandRifle' ||
        holdArmStyle === 'twoHandTool' ||
        punchGuard > 0.15);
    const combatStagger = isCombatStance ? wIdle * wUpright * (hasSarung ? 0.08 : 0.15) : 0;
    const actionKneeLoad =
      (hoeChop * 0.22 + spearThrust * 0.2 + crossPulse * 0.14 + pickReach * 0.76) *
      (hasSarung ? 0.62 : hasGamis ? 0.76 : 1.0);
    const actionHipBend =
      (hoeChop * -0.14 + spearThrust * -0.12 + pickReach * -0.52) *
      (hasSarung ? 0.62 : hasGamis ? 0.76 : 1.0);

    // Landing squash cushions into knee/hip flexion and ankle dorsiflexion
    const landingCushion = Math.max(0, -squashY);
    const landingKneeBend = landingCushion * (hasSarung ? 1.4 : hasGamis ? 1.6 : 2.2);
    const landingHipBend = -landingCushion * (hasSarung ? 0.7 : hasGamis ? 0.8 : 1.1);
    const landingAnkFlex = landingCushion * 0.9;
    const crouchKneeCompliance = wCrouch * (Math.sin(breathPhase) * 0.024);
    const punchPivotR = wPunchPose * (punchPoseDriveR * 0.18) + crossPulse * 0.16;

    // Contrapposto stance unlocks knees naturally (~2.5-4.8 deg = 0.044-0.084 rad); walk eases heel-strike -> flat stance -> toe-off
    const idleLeftRelax = 0.046 + Math.max(0, -idleWeightBias) * 0.042;
    const idleRightRelax = 0.046 + Math.max(0, idleWeightBias) * 0.042;
    const lStanceCushion = rig.wWalk * Math.max(0, cw) * (0.09 + wSprint * 0.14);
    const rStanceCushion = rig.wWalk * Math.max(0, -cw) * (0.09 + wSprint * 0.14);
    const walkSwingEase = sw * (1 - 0.08 * sw * sw);
    const lHeelPlant = Math.max(0, -swRaw) * Math.max(0, cwRaw);
    const lToePush = Math.max(0, swRaw) * Math.max(0, -cwRaw);
    const rHeelPlant = Math.max(0, swRaw) * Math.max(0, -cwRaw);
    const rToePush = Math.max(0, -swRaw) * Math.max(0, cwRaw);
    const contraHipZComp = -(contrappostoSign * 0.024 * contraWeight + idleShiftX * 0.018);

    const climbLegScale = hasSarung ? 0.52 : hasGamis ? 0.68 : 1.0;
    const climbLiftL = isClimbingNow ? Math.max(0, -Math.sin(climbPh)) * climbLegScale : 0;
    const climbLiftR = isClimbingNow ? Math.max(0, Math.sin(climbPh)) * climbLegScale : 0;

    const cloth = hasSarung ? 0.55 : hasGamis ? 0.72 : 1.0;
    const lSitHipX = hasSarung || hasGamis ? -1.36 : -2.32;
    const lSitKneeX = hasSarung || hasGamis ? 0.36 : 1.88;
    const lSitAnkX = hasSarung || hasGamis ? 0.32 : 0.44;
    const lSitHipZ = hasSarung || hasGamis ? 0.14 : 0.18;
    const rSitHipX = hasSarung || hasGamis ? -1.42 : -1.56;
    const rSitKneeX = hasSarung || hasGamis ? 0.24 : 0.18;
    const rSitAnkX = 0.4;
    const rSitHipZ = hasSarung || hasGamis ? -0.14 : -0.2;

    const lFallHipX = -0.78 * cloth;
    const lFallKneeX = 1.32 * cloth;
    const lFallAnkX = 0.26;
    const lFallHipZ = 0.28 * cloth;
    const rFallHipX = -0.32 * cloth;
    const rFallKneeX = 0.46 * cloth;
    const rFallAnkX = 0.42;
    const rFallHipZ = -0.16 * cloth;

    let targetLKX =
      isClimbingNow
        ? 0.42 + climbLiftL * 0.95
        : rig.wWalk * (Math.max(0, -cw * kneeLiftAmp + 0.11 + wSprint * 0.14) + lStanceCushion) * wUpright +
          wIdle * (idleLeftRelax + (isCombatStance ? 0.15 : 0)) * wLegIdleStand +
          (wCoverMouth + wScratchHead + wFacepalm) * idleLeftRelax * wLegIdleStand +
          wPoint * 0.18 +
          wPunchPose * 0.4 +
          wCrouch * (crouchKneeX + crouchKneeCompliance) +
          wSit * lSitKneeX +
          wFall * lFallKneeX +
          wProne * (0.14 + rig.wWalk * Math.max(0, sw) * 0.22) +
          wAir * lAirKneeX +
          actionKneeLoad +
          landingKneeBend;
    let targetRKX =
      isClimbingNow
        ? 0.42 + climbLiftR * 0.95
        : rig.wWalk * (Math.max(0, cw * kneeLiftAmp + 0.11 + wSprint * 0.14) + rStanceCushion) * wUpright +
          wIdle * (idleRightRelax + (isCombatStance ? 0.13 : 0)) * wLegIdleStand +
          (wCoverMouth + wScratchHead + wFacepalm) * idleRightRelax * wLegIdleStand +
          wPoint * 0.08 +
          wPunchPose * 0.34 +
          wCrouch * (crouchKneeX + crouchKneeCompliance) +
          wSit * rSitKneeX +
          wFall * rFallKneeX +
          wProne * (0.14 + rig.wWalk * Math.max(0, -sw) * 0.22) +
          wAir * rAirKneeX +
          actionKneeLoad * 0.85 +
          landingKneeBend;

    let targetLHipX =
      isClimbingNow
        ? -0.22 - climbLiftL * 0.68
        : (rig.wWalk * (walkSwingEase * legSwingAmp - wSprint * 0.12) +
            wIdle * (-idleLeftRelax * 0.48 - contrappostoSign * 0.014 * contraWeight - combatStagger) +
            (wCoverMouth + wScratchHead + wFacepalm) * (-idleLeftRelax * 0.48 - contrappostoSign * 0.014 * contraWeight) +
            wPoint * -0.14 +
            wPunchPose * -0.26 +
            rig.wWave * -0.04) *
            wLegIdleStand +
          wCrouch * crouchHipX +
          wSit * lSitHipX +
          wFall * lFallHipX +
          wProne * -0.04 +
          wAir * lAirHipX +
          actionHipBend +
          landingHipBend;
    let targetLHipZ =
      isClimbingNow
        ? 0.08
        : (wIdle * (0.022 + contraHipZComp + (isCombatStance ? 0.04 : 0)) +
            (wCoverMouth + wScratchHead + wFacepalm) * (0.024 + contraHipZComp) +
            wPoint * 0.04 +
            wPunchPose * 0.1 +
            rig.wWave * 0.06) *
            wLegIdleStand +
          wCrouch * crouchHipZ +
          wSit * lSitHipZ +
          wFall * lFallHipZ +
          wProne * 0.08;
    let targetLAnkX =
      isClimbingNow
        ? -(targetLHipX + targetLKX) + 0.12
        : (rig.wWalk *
            (-walkSwingEase * (0.18 + wSprint * 0.12) -
              lHeelPlant * 0.09 +
              lToePush * 0.11 -
              targetLKX * 0.27 +
              wBack * Math.max(0, sw) * 0.16) +
            wIdle * (-idleLeftRelax * 0.46 + idleShiftZ * 0.012) +
            wPoint * -0.04 +
            wPunchPose * -0.14) *
            wLegIdleStand +
          wCrouch * crouchAnkX +
          wSit * lSitAnkX +
          wFall * lFallAnkX +
          wProne * 0.42 -
          actionHipBend * 0.45 +
          landingAnkFlex;

    let targetRHipX =
      isClimbingNow
        ? -0.22 - climbLiftR * 0.68
        : (rig.wWalk * (-walkSwingEase * legSwingAmp - wSprint * 0.12) +
            wIdle * (-idleRightRelax * 0.48 + contrappostoSign * 0.014 * contraWeight + combatStagger) +
            (wCoverMouth + wScratchHead + wFacepalm) * (-idleRightRelax * 0.48 + contrappostoSign * 0.014 * contraWeight) +
            wPoint * 0.14 +
            wPunchPose * 0.26 +
            rig.wWave * 0.04) *
            wLegIdleStand +
          wCrouch * crouchHipX +
          wSit * rSitHipX +
          wFall * rFallHipX +
          wProne * -0.04 +
          wAir * rAirHipX +
          actionHipBend * 0.62 +
          landingHipBend;
    let targetRHipZ =
      isClimbingNow
        ? -0.08
        : (wIdle * (-0.022 + contraHipZComp - (isCombatStance ? 0.04 : 0)) +
            (wCoverMouth + wScratchHead + wFacepalm) * (-0.024 + contraHipZComp) +
            wPoint * -0.04 +
            wPunchPose * -0.12 +
            rig.wWave * -0.06) *
            wLegIdleStand +
          wCrouch * -crouchHipZ +
          wSit * rSitHipZ +
          wFall * rFallHipZ +
          wProne * -0.08;
    let targetRAnkX =
      isClimbingNow
        ? -(targetRHipX + targetRKX) + 0.12
        : (rig.wWalk *
            (walkSwingEase * (0.18 + wSprint * 0.12) -
              rHeelPlant * 0.09 +
              rToePush * 0.11 -
              targetRKX * 0.27 +
              wBack * Math.max(0, -sw) * 0.16) +
            wIdle * (-idleRightRelax * 0.46 + idleShiftZ * 0.012) +
            wPoint * -0.18 +
            wPunchPose * -0.22) *
            wLegIdleStand +
          wCrouch * crouchAnkX +
          wSit * rSitAnkX +
          wFall * rFallAnkX +
          wProne * 0.42 -
          actionHipBend * 0.3 +
          landingAnkFlex +
          punchPivotR;

    if (stuntAlpha > 0.005) {
      targetLHipX = THREE.MathUtils.lerp(targetLHipX, stuntRes.lHipX, stuntAlpha);
      targetLHipZ = THREE.MathUtils.lerp(targetLHipZ, stuntRes.lHipZ, stuntAlpha);
      targetLKX = THREE.MathUtils.lerp(targetLKX, stuntRes.lKneeX, stuntAlpha);
      targetLAnkX = THREE.MathUtils.lerp(targetLAnkX, stuntRes.lAnkX, stuntAlpha);
      targetRHipX = THREE.MathUtils.lerp(targetRHipX, stuntRes.rHipX, stuntAlpha);
      targetRHipZ = THREE.MathUtils.lerp(targetRHipZ, stuntRes.rHipZ, stuntAlpha);
      targetRKX = THREE.MathUtils.lerp(targetRKX, stuntRes.rKneeX, stuntAlpha);
      targetRAnkX = THREE.MathUtils.lerp(targetRAnkX, stuntRes.rAnkX, stuntAlpha);
    }

    const legDamp = stuntAlpha > 0.1 || isClimbingNow ? 22.0 : 15.0;
    if (!hm.initialized) {
      hm.lHipX = targetLHipX;
      hm.lHipZ = targetLHipZ;
      hm.lKneeX = targetLKX;
      hm.lAnkX = targetLAnkX;
      hm.rHipX = targetRHipX;
      hm.rHipZ = targetRHipZ;
      hm.rKneeX = targetRKX;
      hm.rAnkX = targetRAnkX;
    } else {
      hm.lHipX = damp(hm.lHipX, targetLHipX, legDamp, dt);
      hm.lHipZ = damp(hm.lHipZ, targetLHipZ, legDamp, dt);
      hm.lKneeX = damp(hm.lKneeX, targetLKX, legDamp, dt);
      hm.lAnkX = damp(hm.lAnkX, targetLAnkX, legDamp, dt);
      hm.rHipX = damp(hm.rHipX, targetRHipX, legDamp, dt);
      hm.rHipZ = damp(hm.rHipZ, targetRHipZ, legDamp, dt);
      hm.rKneeX = damp(hm.rKneeX, targetRKX, legDamp, dt);
      hm.rAnkX = damp(hm.rAnkX, targetRAnkX, legDamp, dt);
    }

    rig.leftLeg.hipJoint.rotation.set(hm.lHipX, 0, hm.lHipZ);
    rig.leftLeg.kneeJoint.rotation.set(hm.lKneeX, 0, 0);
    rig.leftLeg.ankleJoint.rotation.set(hm.lAnkX, lToeOut * (1 - wProne * 0.6), 0);

    rig.rightLeg.hipJoint.rotation.set(hm.rHipX, 0, hm.rHipZ);
    rig.rightLeg.kneeJoint.rotation.set(hm.rKneeX, 0, 0);
    rig.rightLeg.ankleJoint.rotation.set(hm.rAnkX, rToeOut * (1 - wProne * 0.6), 0);

    // Exact planted-foot ground solver: lowest shoe sole (heel vs toe) sits flush at local y = 0.000
    const toeZ = soleDrop * 1.15;
    const heelZ = -soleDrop * 0.62;
    const calcLegMinY = (hx: number, hz: number, kx: number, ax: number) => {
      const effHx = hx + hm.hipsRotX;
      const effHz = hz + hm.hipsRotZ;
      const ankleY = (-thighLen * Math.cos(effHx) - calfLen * Math.cos(effHx + kx)) * Math.cos(effHz);
      const footPitch = effHx + kx + ax;
      const cosF = Math.cos(footPitch);
      const sinF = Math.sin(footPitch);
      const heelY = -soleDrop * cosF - heelZ * sinF;
      const toeY = -soleDrop * cosF - toeZ * sinF;
      return ankleY + Math.min(heelY, toeY);
    };
    const leftSoleY = calcLegMinY(hm.lHipX, hm.lHipZ, hm.lKneeX, hm.lAnkX);
    const rightSoleY = calcLegMinY(hm.rHipX, hm.rHipZ, hm.rKneeX, hm.rAnkX);
    // In human locomotion, stance sole stays pinned flush to ground (y = 0.000).
    // Flight phase sprint bounce lifts hips (and both feet) when legs pass through max swing.
    const sprintBounceOffset = wSprint * Math.max(0, Math.abs(sw) - 0.22) * 0.048;
    const hipsGroundedY = -hipOffsetY - Math.min(leftSoleY, rightSoleY) + sprintBounceOffset;
    let targetHipY = THREE.MathUtils.lerp(hipsGroundedY, baseHipY * 0.96, wAir * 0.82);
    if (wSit > 0.001) {
      targetHipY = THREE.MathUtils.lerp(targetHipY, sitFloorHipY, wSit);
    }
    if (wFall > 0.001) {
      targetHipY = THREE.MathUtils.lerp(targetHipY, fallFloorHipY, wFall);
    }
    if (wProne > 0.001) {
      targetHipY = THREE.MathUtils.lerp(targetHipY, proneHipTarget, wProne);
    }
    if (stuntAlpha > 0.001 && stuntRes.hipsYOverride !== null) {
      targetHipY = THREE.MathUtils.lerp(targetHipY, stuntRes.hipsYOverride, stuntAlpha);
    }
    hm.hipsPosY = !hm.initialized ? targetHipY : damp(hm.hipsPosY, targetHipY, legDamp, dt);
    rig.hipsGroup.position.y = hm.hipsPosY;

    // Real-time anatomical ground-clearance clamp: prevents pelvis, back, chest, head, elbows, hands, knees, and feet from sinking into ground/slopes
    const sampleFloorAtWorld = (wx: number, wz: number): number => {
      if (!exploreMode) return baseGroundY;
      const gy = getStudioGroundY(wx, wz, baseGroundY);
      return THREE.MathUtils.clamp(gy, baseGroundY - 0.12, baseGroundY + 0.55);
    };
    const isFloorCriticalPose =
      wProne > 0.04 ||
      wSit > 0.08 ||
      wFall > 0.04 ||
      wCrouch > 0.15 ||
      (stuntAlpha > 0.04 && (stuntRes.floorContactMode || effectiveStunt === 'kepeleset' || effectiveStunt === 'jatuh_sakit' || effectiveStunt === 'breakdance'));

    let curGroundLiftY = (rig.root.userData.groundLiftY as number | undefined) ?? 0;
    if (!isClimbingNow) {
      rig.root.updateMatrixWorld(true);
      const bodyR = rig.id === 'zezen' ? 0.72 : rig.id === 'dekdun' ? 0.82 : rig.id === 'omyek' ? 1.18 : 1.0;
      const minClearancePad = isFloorCriticalPose ? 0.015 : 0.0;
      let maxPenetrationWorld = 0;

      const probeLocalPoint = (obj: THREE.Object3D, lx: number, ly: number, lz: number, localRadius: number) => {
        _groundProbeWorld.set(lx, ly, lz);
        obj.localToWorld(_groundProbeWorld);
        const surfY = sampleFloorAtWorld(_groundProbeWorld.x, _groundProbeWorld.z) + minClearancePad;
        const pen = surfY - (_groundProbeWorld.y - localRadius * rigScaleY);
        if (pen > maxPenetrationWorld) maxPenetrationWorld = pen;
      };

      // Hips / pelvis / butt / belly
      probeLocalPoint(rig.hipsGroup, 0, 0.02, 0, 0.24 * bodyR);
      probeLocalPoint(rig.hipsGroup, 0, 0.02, -0.22 * bodyR, 0.15 * bodyR);
      probeLocalPoint(rig.hipsGroup, 0, 0.14, 0.2 * bodyR, 0.15 * bodyR);
      // Spine / chest / upper back
      probeLocalPoint(rig.spineGroup, 0, 0.42 * bodyR, 0, 0.22 * bodyR);
      probeLocalPoint(rig.spineGroup, 0, 0.62 * bodyR, 0.19 * bodyR, 0.17 * bodyR);
      probeLocalPoint(rig.spineGroup, 0, 0.62 * bodyR, -0.19 * bodyR, 0.17 * bodyR);
      // Shoulders, elbows, palms
      probeLocalPoint(rig.leftArm.shoulderGroup, 0, 0, 0, 0.12 * bodyR);
      probeLocalPoint(rig.rightArm.shoulderGroup, 0, 0, 0, 0.12 * bodyR);
      probeLocalPoint(rig.leftArm.elbowGroup, 0, 0, 0, 0.095 * bodyR);
      probeLocalPoint(rig.rightArm.elbowGroup, 0, 0, 0, 0.095 * bodyR);
      if (rig.leftArm.hand) {
        probeLocalPoint(rig.leftArm.hand.palmAnchor, 0, 0, 0, 0.075 * bodyR);
      } else {
        probeLocalPoint(rig.leftArm.elbowGroup, 0, -0.45, 0, 0.075 * bodyR);
      }
      if (rig.rightArm.hand) {
        probeLocalPoint(rig.rightArm.hand.palmAnchor, 0, 0, 0, 0.075 * bodyR);
      } else {
        probeLocalPoint(rig.rightArm.elbowGroup, 0, -0.45, 0, 0.075 * bodyR);
      }
      // Head skull, chin, crown
      probeLocalPoint(rig.headGroup, 0, 0.34 * bodyR, 0, 0.34 * bodyR);
      probeLocalPoint(rig.headGroup, 0, 0.14 * bodyR, 0.24 * bodyR, 0.13 * bodyR);
      probeLocalPoint(rig.headGroup, 0, 0.62 * bodyR, 0, 0.18 * bodyR);
      // Knees, heels, toes
      probeLocalPoint(rig.leftLeg.kneeJoint, 0, 0, 0, 0.11 * bodyR);
      probeLocalPoint(rig.rightLeg.kneeJoint, 0, 0, 0, 0.11 * bodyR);
      probeLocalPoint(rig.leftLeg.ankleJoint, 0, -soleDrop, heelZ, 0.015);
      probeLocalPoint(rig.leftLeg.ankleJoint, 0, -soleDrop, toeZ, 0.015);
      probeLocalPoint(rig.rightLeg.ankleJoint, 0, -soleDrop, heelZ, 0.015);
      probeLocalPoint(rig.rightLeg.ankleJoint, 0, -soleDrop, toeZ, 0.015);

      const neededLiftLocal = maxPenetrationWorld > 0.002 ? maxPenetrationWorld / rigScaleY : 0;
      if (neededLiftLocal > curGroundLiftY) {
        curGroundLiftY = neededLiftLocal; // instant upward rescue so body never clips underground
      } else {
        curGroundLiftY = damp(curGroundLiftY, neededLiftLocal, 18.0, dt);
        if (curGroundLiftY < 0.001) curGroundLiftY = 0;
      }
      rig.root.userData.groundLiftY = curGroundLiftY;
      rig.hipsGroup.position.y = hm.hipsPosY + curGroundLiftY;
    } else {
      rig.root.userData.groundLiftY = 0;
    }

    // Automatic real-time held-prop posture & ground-clearance solver (runs BEFORE left-arm IK!)
    const isThisRigHoldingProp =
      exploreMode &&
      heldPropGroup !== null &&
      heldPropParent !== null &&
      heldPropCornerCount > 0 &&
      heldPropId !== 'caping' &&
      heldPropId !== 'controller' &&
      (heldPropParent === rig.rightArm.hand?.wristGroup || heldPropParent === rig.rightArm.elbowGroup);

    if (isThisRigHoldingProp && heldPropGroup && heldPropParent) {
      heldPropGroup.position.copy(heldPropBasePos);
      heldPropGroup.quaternion.copy(heldPropBaseQuat);
      rig.root.updateMatrixWorld(true);

      let minClearance = Infinity;
      let hasWorst = false;
      for (let i = 0; i < heldPropCornerCount; i++) {
        _propCornerWorld.copy(heldPropSampleCorners[i]).applyMatrix4(heldPropGroup.matrixWorld);
        const surfY = sampleFloorAtWorld(_propCornerWorld.x, _propCornerWorld.z) + 0.03;
        const clearance = _propCornerWorld.y - surfY;
        if (clearance < minClearance) {
          minClearance = clearance;
          _propWorstWorld.copy(_propCornerWorld);
          hasWorst = true;
        }
      }

      let targetTilt = 0;
      if (hasWorst && minClearance < 0) {
        heldPropGroup.getWorldPosition(_propPalmWorld);
        _propToTip.subVectors(_propWorstWorld, _propPalmWorld);
        _propTiltAxis.crossVectors(_propToTip, _worldUpVec);
        if (_propTiltAxis.lengthSq() > 0.0004) {
          _propTiltAxis.normalize();
          heldPropLastTiltAxis.copy(_propTiltAxis);
        } else {
          heldPropLastTiltAxis.set(Math.cos(rig.root.rotation.y), 0, -Math.sin(rig.root.rotation.y)).normalize();
        }
        const horizLen = Math.hypot(_propToTip.x, _propToTip.z);
        if (horizLen > 0.05) {
          const sinDelta = THREE.MathUtils.clamp((-minClearance + 0.01) / horizLen, 0, 0.96);
          targetTilt = Math.min(1.42, Math.asin(sinDelta) + 0.05);
        }
      }

      if (targetTilt > heldPropTiltRad) {
        heldPropTiltRad = targetTilt;
      } else {
        heldPropTiltRad = damp(heldPropTiltRad, targetTilt, 14.0, dt);
        if (heldPropTiltRad < 0.002) heldPropTiltRad = 0;
      }

      if (heldPropTiltRad > 0.002) {
        heldPropParent.getWorldQuaternion(_propParentQuatWorld);
        _propParentQuatInv.copy(_propParentQuatWorld).invert();
        _propTiltQuatWorld.setFromAxisAngle(heldPropLastTiltAxis, heldPropTiltRad);
        _propTargetLocalQuat
          .copy(_propParentQuatInv)
          .multiply(_propTiltQuatWorld)
          .multiply(_propParentQuatWorld)
          .multiply(heldPropBaseQuat);
        heldPropGroup.quaternion.copy(_propTargetLocalQuat);
        heldPropGroup.updateMatrixWorld(true);
      }

      // Residual vertical safety lift if tool base/handle still touches ground after tilting upward
      let postMinClearance = Infinity;
      for (let i = 0; i < heldPropCornerCount; i++) {
        _propCornerWorld.copy(heldPropSampleCorners[i]).applyMatrix4(heldPropGroup.matrixWorld);
        const surfY = sampleFloorAtWorld(_propCornerWorld.x, _propCornerWorld.z) + 0.028;
        const clearance = _propCornerWorld.y - surfY;
        if (clearance < postMinClearance) postMinClearance = clearance;
      }
      const neededLiftWorld = postMinClearance < 0 ? -postMinClearance : 0;
      if (neededLiftWorld > heldPropLiftWorldY) {
        heldPropLiftWorldY = neededLiftWorld;
      } else {
        heldPropLiftWorldY = damp(heldPropLiftWorldY, neededLiftWorld, 16.0, dt);
        if (heldPropLiftWorldY < 0.001) heldPropLiftWorldY = 0;
      }

      if (heldPropLiftWorldY > 0.001) {
        heldPropGroup.getWorldPosition(_propParentPosWorld);
        _propLiftLocalVec.set(_propParentPosWorld.x, _propParentPosWorld.y + heldPropLiftWorldY, _propParentPosWorld.z);
        heldPropParent.worldToLocal(_propLiftLocalVec);
        heldPropGroup.position.copy(_propLiftLocalVec);
        heldPropGroup.updateMatrixWorld(true);
      }
    }

    // Two-bone left-arm IK runs AFTER body & prop ground adjustment so left hand stays locked onto the handle
    if (
      heldLeftGripTarget &&
      hasHeldPose &&
      !isClimbingNow &&
      (stuntAlpha < 0.35 || effectiveStunt === 'sembunyi') &&
      exploreMode
    ) {
      rig.spineGroup.updateMatrixWorld(true);
      heldLeftGripTarget.getWorldPosition(_ikTargetWorld);
      _ikTargetSpine.copy(_ikTargetWorld);
      rig.spineGroup.worldToLocal(_ikTargetSpine);
      solveTwoBoneArmIK({
        shoulderGroup: rig.leftArm.shoulderGroup,
        elbowGroup: rig.leftArm.elbowGroup,
        hand: rig.leftArm.hand,
        side: 1,
        targetInSpine: _ikTargetSpine,
        dt,
        blend: 1,
      });
    }

    // Two-bone right-arm IK for face/head-contact poses (Tutup Mulut, Garuk Kepala, Raup Muka) across all character scales
    const rightFacePoseW = Math.max(wCoverMouth, wScratchHead, wFacepalm);
    if (rightFacePoseW > 0.02 && !isClimbingNow && stuntAlpha < 0.25 && !hasHeldPose) {
      rig.root.updateMatrixWorld(true);
      if (wCoverMouth >= wScratchHead && wCoverMouth >= wFacepalm) {
        _ikTargetWorld.set(0, 0.015, 0.095);
        rig.mouthGroup.localToWorld(_ikTargetWorld);
      } else if (wScratchHead >= wFacepalm) {
        _ikTargetWorld.set(-0.26, 0.56 + Math.sin(t * 7.5) * 0.025, -0.14);
        rig.headGroup.localToWorld(_ikTargetWorld);
      } else {
        const wipeShift = (Math.sin(t * 1.45) * 0.5 + 0.5) * 0.14;
        _ikTargetWorld.set(-0.04, 0.44 - wipeShift, 0.52);
        rig.headGroup.localToWorld(_ikTargetWorld);
      }
      _ikTargetSpine.copy(_ikTargetWorld);
      rig.spineGroup.worldToLocal(_ikTargetSpine);
      solveTwoBoneArmIK({
        shoulderGroup: rig.rightArm.shoulderGroup,
        elbowGroup: rig.rightArm.elbowGroup,
        hand: rig.rightArm.hand,
        side: -1,
        targetInSpine: _ikTargetSpine,
        dt,
        blend: rightFacePoseW,
      });
    }

    hm.initialized = true;

    const skirtLegPose: SkirtLegPose | undefined =
      hasGamis || hasSarung
        ? {
            lHipX: hm.lHipX,
            lKneeX: hm.lKneeX,
            lHipZ: hm.lHipZ,
            rHipX: hm.rHipX,
            rKneeX: hm.rKneeX,
            rHipZ: hm.rHipZ,
            crouchWeight: Math.max(wCrouch, wSit * 0.85),
            airWeight: wAir,
            proneWeight: wProne,
            thighLen,
            calfLen,
            hipOffsetY,
          }
        : undefined;

    if (rig.gamisSkirtGroup) {
      const skirtUprightSway = Math.max(0, 1 - Math.max(wCrouch, wProne, wSit * 0.85));
      rig.gamisSkirtGroup.position.set(0, 0.08, 0);
      rig.gamisSkirtGroup.rotation.set(
        (rig.wWalk * (Math.abs(sw) * -0.02 + 0.008) - rigSpring.lagForward * 0.035) * skirtUprightSway,
        0,
        (wIdle * (breathSlow * 0.01) + rig.wWalk * (cw * 0.024) - rigSpring.lagSide * 0.035) * skirtUprightSway,
      );
      rig.gamisSkirtGroup.scale.set(1, 1, 1);
      rig.updateGamisSkirt?.(rig.wWalk, sw, rigSpring, wCrouch, elapsedTime, skirtLegPose);
    }

    rig.updateSarung?.(rig.wWalk, sw, rigSpring, elapsedTime, skirtLegPose);
    rig.updateSecondaryMotion?.(rigSpring, rig.wWalk, sw, elapsedTime);
  };

  const applyActiveCharacter = (id: CharacterId) => {
    const changed = id !== activeCharacter;
    activeCharacter = id;
    if (!isLokasiView(id) && exploreMode) {
      exploreMode = false;
      emitDoorPrompt(null);
      emitVehiclePrompt();
    }
    restoreExploreRigsAndVehicles(true);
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
    hideAllTani();
    hideAllLokasi();
    floorMesh.visible = !isLokasiView(id);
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
    } else if (id === 'tani') {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      layoutTaniGroup(false);
      updateShadowBounds('large');
    } else if (isTaniId(id)) {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      const tr = taniGroup.byId[id];
      setTaniVisible(tr, true);
      tr.targetX = 0; tr.targetZ = 0; tr.targetRotY = 0;
      const isLarge =
        id === 'harvester' ||
        id === 'saung' ||
        id === 'sawah_lumpur' ||
        id === 'sawah_hijau' ||
        id === 'sawah_kuning';
      const isSmall =
        id === 'cangkul' ||
        id === 'sabit' ||
        id === 'caping' ||
        id === 'controller' ||
        id === 'tablet' ||
        id === 'kopi' ||
        id === 'nasi_panas' ||
        id === 'sambal' ||
        id === 'ikan_telur';
      void (id === 'ikan_jagung_bakar');
      updateShadowBounds(isLarge ? 'large' : isSmall ? 'small' : 'medium');
    } else if (isLokasiView(id)) {
      setRigVisible(bayu, false); setRigVisible(risma, false); setRigVisible(zezen, false); setRigVisible(dekdun, false); setRigVisible(omyek, false); setRigVisible(budi, false); setRigVisible(nekdin, false); setRigVisible(cekdan, false); setRigVisible(walimah, false);
      scoopy.root.visible = false;
      ensureLokasiBuilt().studio.root.visible = true;
      updateShadowBounds('large');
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

  let capturePaused = false;
  let captureCamActive = false;
  const captureCamPos = new THREE.Vector3();
  const captureCamTarget = new THREE.Vector3();
  let captureCamFov: number | null = null;
  let captureCamRollRad = 0;
  const defaultCameraFov = camera.fov;

  const advanceFrame = (dt: number, scheduleNext: boolean) => {
    if (disposed) return;
    elapsedTime += dt;

    updateThemeColors(dt);
    skyAtmosphere.update(
      elapsedTime,
      latestWSiang,
      latestWSore,
      latestWMalam,
      _celDir,
      (scene.fog as THREE.FogExp2).color,
    );

    scaleRing.visible = activeCharacter !== 'all' && !isLokasiView(activeCharacter);
    gridHelper.visible = !isLokasiView(activeCharacter);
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
      if (exploreMode) {
        exploreTargetDist = THREE.MathUtils.clamp(
          camera.position.distanceTo(controls.target),
          controls.minDistance,
          controls.maxDistance,
        );
      }
      if (
        camera.position.distanceTo(transitionGoalPos) < 0.04 &&
        controls.target.distanceTo(transitionGoalTarget) < 0.04
      ) {
        camera.position.copy(transitionGoalPos);
        controls.target.copy(transitionGoalTarget);
        camTransitioning = false;
        if (exploreMode) {
          const settledDist = THREE.MathUtils.clamp(
            camera.position.distanceTo(controls.target),
            controls.minDistance,
            controls.maxDistance,
          );
          exploreTargetDist = settledDist;
          exploreCurrentDist = settledDist;
          exploreLastAppliedDist = settledDist;
        }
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

    let didUserZoom = false;
    if (exploreMode) {
      const isFlying =
        exploreVehicle === 'roket' || exploreVehicle === 'ufo' || exploreVehicle === 'drone';
      const isFarmGround =
        exploreVehicle === 'traktor' ||
        exploreVehicle === 'transplanter' ||
        exploreVehicle === 'harvester';
      const isFoot = exploreVehicle === 'foot';
      exploreFallImpactPending = 0;
      exploreMudSlipCooldown = Math.max(0, exploreMudSlipCooldown - dt);
      if (exploreStunt !== 'none') {
        exploreStuntTimer += dt;
        if (exploreStuntDuration > 0 && exploreStuntTimer >= exploreStuntDuration) {
          exploreStunt = 'none';
          exploreStuntTimer = 0;
          exploreStuntDuration = 0;
          emitStuntChange('none');
        }
      }
      const stuntBlocksMove =
        isFoot &&
        (exploreStunt === 'kepeleset' || exploreStunt === 'jatuh_sakit' || exploreStunt === 'breakdance');
      const isBackpedaling = isFoot && exploreInput.backpedal && exploreStance !== 'prone' && !stuntBlocksMove;
      const analogMag = stuntBlocksMove ? 0 : Math.min(1, Math.hypot(exploreInput.x, exploreInput.z));
      const hasHoriz = !stuntBlocksMove && (analogMag > 0.02 || isBackpedaling);
      const hasVert = isFlying && Math.abs(exploreInput.v) > 0.01;

      const isMeleeProp =
        exploreProp === 'cangkul' ||
        exploreProp === 'sabit' ||
        exploreProp === 'tombak' ||
        exploreProp === 'pisau' ||
        exploreProp === 'none' ||
        exploreProp === 'caping';
      if (explorePickupTimer > 0 && isFoot) {
        explorePickupTimer = Math.max(0, explorePickupTimer - dt);
      }
      if (exploreToolPressed && isFoot && !stuntBlocksMove) {
        exploreToolTimer += dt;
        if (isMeleeProp) {
          const swingSpeed =
            exploreProp === 'cangkul'
              ? 1.42
              : exploreProp === 'none' || exploreProp === 'caping'
                ? 1.75
                : 1.9;
          exploreToolSwing = (exploreToolTimer * swingSpeed) % 1;
        } else {
          exploreToolSwing = damp(exploreToolSwing, 0, 12.0, dt);
        }
      } else {
        exploreToolTimer = 0;
        if (exploreToolSwing > 0.001) {
          if (isMeleeProp) {
            exploreToolSwing += dt * 1.9;
            if (exploreToolSwing >= 1) exploreToolSwing = 0;
          } else {
            exploreToolSwing = 0;
          }
        }
      }
      if (heldFlashGroup) {
        if (isFoot && exploreToolPressed && !ladderClimbing && !stuntBlocksMove) {
          const pulse = (elapsedTime * 11.5) % 1 < 0.34;
          heldFlashGroup.visible = pulse;
          heldFlashGroup.rotation.z = elapsedTime * 18.0;
          const s = pulse ? 0.85 + Math.sin(elapsedTime * 60.0) * 0.28 : 0.01;
          heldFlashGroup.scale.setScalar(s);
        } else {
          heldFlashGroup.visible = false;
        }
      }
      if (heldSprayCone) {
        if (isFoot && exploreToolPressed && exploreProp === 'semprot' && !ladderClimbing && !stuntBlocksMove) {
          heldSprayCone.visible = true;
          heldSprayCone.scale.setScalar(0.88 + Math.sin(elapsedTime * 22.0) * 0.14);
        } else {
          heldSprayCone.visible = false;
        }
      }
      if (heldSpinPart && isFoot && exploreToolPressed && exploreProp === 'bor' && !stuntBlocksMove) {
        heldSpinPart.rotation.z += dt * 38.0;
      }

      // Binocular optical zoom (Teropong)
      const wantBinocFov =
        isFoot && exploreProp === 'teropong' && exploreToolPressed && !ladderClimbing && !stuntBlocksMove ? 16 : baseCameraFov;
      if (Math.abs(camera.fov - wantBinocFov) > 0.05) {
        camera.fov = damp(camera.fov, wantBinocFov, 10.0, dt);
        camera.updateProjectionMatrix();
      }

      // Rising-edge button trigger for Fishing cast/reel & Ladder placement
      const toolJustPressed = exploreToolPressed && !prevExploreToolPressed;
      prevExploreToolPressed = exploreToolPressed;

      const sprintActive =
        !stuntBlocksMove &&
        exploreStunt !== 'sembunyi' &&
        (exploreInput.sprint || (analogMag > 0.9 && exploreStance === 'stand' && !isBackpedaling));
      let baseSpeed =
        exploreVehicle === 'foot'
          ? sprintActive
            ? 4.2
            : 2.35
          : exploreVehicle === 'sepeda'
            ? sprintActive
              ? 7.6
              : 4.8
            : exploreVehicle === 'scoopy'
              ? sprintActive
                ? 10.6
                : 6.6
              : exploreVehicle === 'traktor'
                ? sprintActive
                  ? 4.0
                  : 2.5
                : exploreVehicle === 'transplanter'
                  ? sprintActive
                    ? 5.6
                    : 3.4
                  : exploreVehicle === 'harvester'
                    ? sprintActive
                      ? 6.4
                      : 3.9
                    : exploreVehicle === 'drone'
                      ? sprintActive
                        ? 11.0
                        : 6.8
                      : exploreVehicle === 'robot'
                        ? sprintActive
                          ? 7.4
                          : 4.8
                        : sprintActive
                          ? 16.5
                          : 10.5;

      if (isFoot) {
        if (exploreStance === 'prone') baseSpeed *= 0.34;
        else if (exploreStance === 'crouch' || exploreStunt === 'sembunyi') baseSpeed *= 0.56;
        else if (isBackpedaling) baseSpeed *= 0.68;
      }
      const moveSpeed = baseSpeed * (isBackpedaling && analogMag < 0.05 ? 1 : Math.max(0.28, analogMag));

      const prevX = explorePos.x;
      const prevY = explorePos.y;
      const prevZ = explorePos.z;
      let moveLen = 0;

      const explorerRadius =
        exploreVehicle === 'foot'
          ? 0.22
          : exploreVehicle === 'sepeda' || exploreVehicle === 'scoopy'
            ? 0.42
            : exploreVehicle === 'traktor'
              ? 0.68
              : exploreVehicle === 'transplanter'
                ? 0.85
                : exploreVehicle === 'harvester'
                  ? 1.45
                  : exploreVehicle === 'robot'
                    ? 0.92
                    : 1.05;

      // Flexible World Ladder climbing & auto-latch handling
      if (ladderCooldown > 0) ladderCooldown = Math.max(0, ladderCooldown - dt);
      const nearestClimb =
        isFoot && !ladderPlaced
          ? findNearestClimbableTarget(explorePos.x, explorePos.z, 7.5)
          : null;

      if (toolJustPressed && isFoot && exploreProp === 'tangga') {
        if (ladderClimbing) {
          ladderClimbing = false;
          ladderCooldown = 0.85;
        } else if (ladderPlaced) {
          const distBot = Math.hypot(explorePos.x - ladderBasePos.x, explorePos.z - ladderBasePos.z);
          const distTop = Math.hypot(explorePos.x - ladderTopPos.x, explorePos.z - ladderTopPos.z);
          if (distBot < 1.35 && Math.abs(explorePos.y - ladderBasePos.y) < 1.4) {
            ladderClimbing = true;
            ladderClimbT = 0.08;
            exploreYaw = ladderYaw;
          } else if (distTop < 1.55 && Math.abs(explorePos.y - ladderTopPos.y) < 1.75) {
            ladderClimbing = true;
            ladderClimbT = 0.92;
            exploreYaw = ladderYaw;
          } else {
            ladderPlaced = false;
            worldLadder.root.visible = false;
            attachExploreProp(actorRigById(exploreActorId), exploreProp);
          }
        } else {
          computeLadderGeometryFromTarget(nearestClimb);
          ladderPlaced = true;
          worldLadder.root.visible = true;
          attachExploreProp(actorRigById(exploreActorId), exploreProp);
        }
      }

      if (
        isFoot &&
        ladderPlaced &&
        !ladderClimbing &&
        ladderCooldown <= 0 &&
        hasHoriz &&
        exploreInput.z < -0.25
      ) {
        const distBot = Math.hypot(explorePos.x - ladderBasePos.x, explorePos.z - ladderBasePos.z);
        const distTop = Math.hypot(explorePos.x - ladderTopPos.x, explorePos.z - ladderTopPos.z);
        if (distBot < 0.88 && Math.abs(explorePos.y - ladderBasePos.y) < 1.1) {
          ladderClimbing = true;
          ladderClimbT = 0.06;
          exploreYaw = ladderYaw;
        } else if (distTop < 1.05 && Math.abs(explorePos.y - ladderTopPos.y) < 1.45) {
          ladderClimbing = true;
          ladderClimbT = 0.92;
          exploreYaw = ladderYaw;
        }
      }

      if (ladderClimbing && (!isFoot || !ladderPlaced)) {
        ladderClimbing = false;
      }

      if (ladderClimbing) {
        camTransitioning = false;
        const climbInput = Math.abs(exploreInput.z) > 0.08 ? -exploreInput.z : 0;
        const climbSpeed = (sprintActive ? 2.65 : 1.75) / Math.max(1.8, ladderHeightM);
        ladderClimbT += climbInput * climbSpeed * dt;
        moveLen = Math.abs(climbInput) * (sprintActive ? 2.65 : 1.75);

        const sinY = Math.sin(ladderYaw);
        const cosY = Math.cos(ladderYaw);
        const sinT = Math.sin(ladderTiltRad);
        const cosT = Math.cos(ladderTiltRad);

        if (ladderClimbT >= 0.995) {
          ladderClimbing = false;
          ladderCooldown = 1.05;
          explorePos.copy(ladderLandPos);
          exploreBaseFallVel = 0;
        } else if (ladderClimbT <= 0.015 && climbInput < 0) {
          ladderClimbing = false;
          ladderCooldown = 0.95;
          explorePos.set(
            ladderBasePos.x - sinY * 0.55,
            getStudioGroundY(ladderBasePos.x - sinY * 0.55, ladderBasePos.z - cosY * 0.55, ladderBasePos.y),
            ladderBasePos.z - cosY * 0.55,
          );
          exploreBaseFallVel = 0;
        } else {
          ladderClimbT = THREE.MathUtils.clamp(ladderClimbT, 0.02, 0.99);
          const distAlong = ladderClimbT * ladderHeightM;
          const rx = ladderBasePos.x + sinY * sinT * distAlong - sinY * 0.24;
          const ry = ladderBasePos.y + cosT * distAlong - 0.14;
          const rz = ladderBasePos.z + cosY * sinT * distAlong - cosY * 0.24;
          explorePos.set(rx, Math.max(ladderBasePos.y, ry), rz);
          exploreYaw = ladderYaw;
          exploreBaseFallVel = 0;
        }
        emitDoorPrompt();
      } else if (hasHoriz) {
        camTransitioning = false;
        camera.getWorldDirection(_camForward);
        _camForward.y = 0;
        if (_camForward.lengthSq() < 0.0001) _camForward.set(0, 0, -1);
        _camForward.normalize();
        _camRight.crossVectors(_camForward, _worldUp).normalize();

        _moveVec.set(0, 0, 0);
        if (isBackpedaling && analogMag <= 0.05) {
          _moveVec.set(-Math.sin(exploreYaw), 0, -Math.cos(exploreYaw));
        } else {
          _moveVec.addScaledVector(_camForward, -exploreInput.z);
          _moveVec.addScaledVector(_camRight, exploreInput.x);
          if (isBackpedaling && _moveVec.lengthSq() > 0.0001) {
            _moveVec.negate();
          }
        }
        if (_moveVec.lengthSq() > 0.0001) {
          _moveVec.normalize();
          const tryX = explorePos.x + _moveVec.x * moveSpeed * dt;
          const tryZ = explorePos.z + _moveVec.z * moveSpeed * dt;

          const explorerCharScale = actorRigById(exploreActorId).root.scale.x || EXPLORE_HUMAN_SCALE;
          const explorerCharBaseH = getCharacterCollisionHeight(exploreActorId, explorerCharScale);
          const explorerCharHeight =
            exploreVehicle === 'foot'
              ? exploreStance === 'prone'
                ? explorerCharBaseH * 0.34
                : exploreStance === 'crouch' || exploreStunt === 'sembunyi'
                  ? explorerCharBaseH * 0.66
                  : explorerCharBaseH
              : explorerCharBaseH;
          const explorerCharPairRadius =
            exploreVehicle === 'foot'
              ? getCharacterCollisionRadius(exploreActorId, explorerCharScale)
              : explorerRadius;

          const res = resolveStudioMove(
            explorePos.x,
            explorePos.z,
            tryX,
            tryZ,
            explorerRadius,
            doorOpenState,
            isFlying,
            isFarmGround,
            explorePos.y,
            exploreActorId,
            explorerCharHeight,
            explorerCharPairRadius,
          );
          explorePos.x = res.x;
          explorePos.z = res.z;

          if (!isFlying && parkedVehicles.size > 0) {
            parkedVehicles.forEach((pst, pvid) => {
              const minClear = getParkedVehicleCollisionRadius(pvid) + explorerRadius;
              const pdx = explorePos.x - pst.x;
              const pdz = explorePos.z - pst.z;
              const pdist = Math.hypot(pdx, pdz);
              if (pdist < minClear) {
                const nx = pdist > 0.001 ? pdx / pdist : Math.cos(pst.yaw);
                const nz = pdist > 0.001 ? pdz / pdist : -Math.sin(pst.yaw);
                const pushed = resolveStudioMove(
                  explorePos.x,
                  explorePos.z,
                  pst.x + nx * minClear,
                  pst.z + nz * minClear,
                  explorerRadius,
                  doorOpenState,
                  false,
                  isFarmGround,
                  explorePos.y,
                  exploreActorId,
                  explorerCharHeight,
                  explorerCharPairRadius,
                );
                explorePos.x = pushed.x;
                explorePos.z = pushed.z;
              }
            });
          }

          if (!isBackpedaling) {
            const desiredYaw = Math.atan2(_moveVec.x, _moveVec.z);
            let diff = desiredYaw - exploreYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            exploreSteer = THREE.MathUtils.clamp(diff * 1.8, -1, 1);
            exploreYaw += diff * Math.min(1, dt * (isFlying ? 6.5 : 10.5));
          } else {
            exploreSteer = 0;
          }

          moveLen = Math.hypot(explorePos.x - prevX, explorePos.z - prevZ) / Math.max(dt, 0.001);

          if (res.blockedByDoor) {
            emitDoorPrompt({
              id: res.blockedByDoor.id,
              label: res.blockedByDoor.label,
              open: doorOpenState[res.blockedByDoor.id],
            });
          } else {
            emitDoorPrompt();
          }
        }
      } else {
        exploreSteer = damp(exploreSteer, 0, 8.0, dt);
        emitDoorPrompt();
      }

      if (!isFlying && !ladderClimbing) {
        setStudioExplorerObstacle(explorePos.x, explorePos.z, explorerRadius);
      } else {
        clearStudioExplorerObstacle();
      }

      if (hasVert) {
        exploreBaseFallVel = 0;
        camTransitioning = false;
        const vSpeed = sprintActive ? 10.5 : 6.8;
        const minY = exploreVehicle === 'drone' ? Math.max(0.25, getStudioGroundY(explorePos.x, explorePos.z)) + 0.55 : 1.8;
        explorePos.y = THREE.MathUtils.clamp(explorePos.y + exploreInput.v * vSpeed * dt, minY, 22.0);
      } else if (!isFlying && !ladderClimbing) {
        const targetGroundY = isFarmGround
          ? getFarmGroundY(explorePos.x, explorePos.z)
          : getStudioGroundY(explorePos.x, explorePos.z, explorePos.y);
        if (targetGroundY < explorePos.y - 0.12) {
          exploreBaseFallVel = Math.max(exploreBaseFallVel - 18.0 * dt, -14.0);
          explorePos.y += exploreBaseFallVel * dt;
          if (explorePos.y <= targetGroundY) {
            const landingVel = exploreBaseFallVel;
            explorePos.y = targetGroundY;
            exploreBaseFallVel = 0;
            if (isFoot && landingVel < -7.2 && exploreStunt !== 'jatuh_sakit') {
              exploreStunt = 'jatuh_sakit';
              exploreStuntTimer = 0;
              exploreStuntDuration = 2.45;
              exploreFallImpactPending = 3.2;
              emitStuntChange('jatuh_sakit');
            } else if (isFoot && landingVel < -2.6) {
              exploreFallImpactPending = Math.min(2.6, Math.abs(landingVel) * 0.35);
            }
          }
        } else {
          exploreBaseFallVel = 0;
          explorePos.y = damp(explorePos.y, targetGroundY, 16.0, dt);
        }
      }

      if (isFoot && !ladderClimbing && (!exploreGrounded || exploreJumpOffset > 0 || exploreJumpVel > 0)) {
        exploreJumpVel -= 16.5 * dt;
        exploreJumpOffset += exploreJumpVel * dt;
        if (exploreJumpOffset <= 0) {
          exploreJumpOffset = 0;
          exploreJumpVel = 0;
          exploreGrounded = true;
        }
      } else {
        exploreJumpOffset = 0;
        exploreJumpVel = 0;
        exploreGrounded = true;
      }

      exploreMovingSpeed = damp(exploreMovingSpeed, moveLen, 10.0, dt);
      const isMovingNow = exploreMovingSpeed > 0.2;

      // Auto-slip ('kepeleset') when making a sharp sprint turn on wet riverbank or mud
      let yawDeltaSlip = exploreYaw - explorePrevYawForSlip;
      while (yawDeltaSlip > Math.PI) yawDeltaSlip -= Math.PI * 2;
      while (yawDeltaSlip < -Math.PI) yawDeltaSlip += Math.PI * 2;
      explorePrevYawForSlip = exploreYaw;
      if (
        isFoot &&
        sprintActive &&
        isMovingNow &&
        exploreGrounded &&
        exploreStunt === 'none' &&
        exploreMudSlipCooldown <= 0 &&
        Math.abs(yawDeltaSlip) / Math.max(dt, 0.001) > 3.2
      ) {
        const curWetY = getStudioGroundY(explorePos.x, explorePos.z, explorePos.y);
        if (
          curWetY < -0.05 ||
          getRiverSignedDist(explorePos.x, explorePos.z) < 0.25 ||
          getTelagaSignedDist(explorePos.x, explorePos.z) < 0.15
        ) {
          exploreStunt = 'kepeleset';
          exploreStuntTimer = 0;
          exploreStuntDuration = 1.75;
          exploreMudSlipCooldown = 7.0;
          emitStuntChange('kepeleset');
        }
      }

      emitVehiclePrompt();
      emitLadderStatus(nearestClimb);

      // Auto-open ONLY the roof / upper deck of the house currently being explored (and close when leaving!)
      if (!isFlying) {
        const insideAny =
          lokasiGroup?.studio.setHouseAutoRoof?.(explorePos.x, explorePos.y, explorePos.z) ??
          (isInsideRumahBesar(explorePos.x, explorePos.z) && explorePos.y < 3.4);
        exploreAutoRoof = insideAny;
      }

      // Lock GTA target onto character center & smoothly track vertical elevation
      const stuntFocusY =
        exploreStunt === 'kepeleset'
          ? 0.58
          : exploreStunt === 'jatuh_sakit'
            ? 0.72
            : exploreStunt === 'sembunyi'
              ? 0.68
              : exploreStunt === 'breakdance'
                ? 0.78
                : null;
      const focusHeightOffset =
        isFlying
          ? exploreVehicle === 'drone'
            ? 0.55
            : 0.9
          : exploreVehicle === 'harvester'
            ? 1.55
            : exploreVehicle === 'robot'
              ? 2.2
              : isFoot
                ? (stuntFocusY ?? (exploreStance === 'prone' ? 0.36 : exploreStance === 'crouch' ? 0.70 : 1.05)) +
                  exploreJumpOffset * 0.55
                : 1.05;
      if (!camTransitioning) {
        // Measure wheel / pinch zoom delta applied by OrbitControls before updating camera or target
        const preCamDist = camera.position.distanceTo(controls.target);
        if (exploreLastAppliedDist > 0.05 && Math.abs(preCamDist - exploreLastAppliedDist) > 0.0005) {
          const zoomRatio = preCamDist / exploreLastAppliedDist;
          exploreTargetDist = THREE.MathUtils.clamp(
            exploreTargetDist * zoomRatio,
            controls.minDistance,
            controls.maxDistance,
          );
          didUserZoom = true;
        }

        const dx = explorePos.x - prevX;
        const dy = explorePos.y - prevY;
        const dz = explorePos.z - prevZ;
        if (Math.abs(dx) > 0.0001 || Math.abs(dy) > 0.0001 || Math.abs(dz) > 0.0001) {
          camera.position.x += dx;
          camera.position.y += dy;
          camera.position.z += dz;
          controls.target.x += dx;
          controls.target.y += dy;
          controls.target.z += dz;
        }
        // Guarantee character stays dead-center (prevent any OrbitControls target drift)
        controls.target.x = damp(controls.target.x, explorePos.x, 18.0, dt);
        controls.target.y = damp(controls.target.y, explorePos.y + focusHeightOffset, 12.0, dt);
        controls.target.z = damp(controls.target.z, explorePos.z, 18.0, dt);

        exploreManualOrbitCooldown = Math.max(0, exploreManualOrbitCooldown - dt);

        // Restore true unobstructed orbit radius before OrbitControls.update() so zoom stays faithful
        _camOffset.copy(camera.position).sub(controls.target);
        const curOffLen = _camOffset.length();
        if (curOffLen > 0.001) {
          _camOffset.multiplyScalar(exploreTargetDist / curOffLen);
        } else {
          _camOffset.set(-Math.sin(exploreYaw) * exploreTargetDist, 1.4, -Math.cos(exploreYaw) * exploreTargetDist);
        }

        // GTA-style third-person auto-follow behind character direction while moving
        if (hasHoriz && !ladderClimbing && !isBackpedaling && !explorePointerDown && exploreManualOrbitCooldown <= 0) {
          const moveDotCam = _moveVec.x * _camForward.x + _moveVec.z * _camForward.z;
          const allowAutoFollow =
            exploreVehicle === 'foot' ? moveDotCam > -0.45 : moveDotCam > -0.6;
          if (allowAutoFollow) {
            const curTheta = Math.atan2(_camOffset.x, _camOffset.z);
            const targetTheta = exploreYaw + Math.PI;
            let dTheta = targetTheta - curTheta;
            while (dTheta > Math.PI) dTheta -= Math.PI * 2;
            while (dTheta < -Math.PI) dTheta += Math.PI * 2;
            const followRate = exploreVehicle === 'foot' ? 2.8 : 4.2;
            const stepTheta = dTheta * (1 - Math.exp(-followRate * dt));
            const cosS = Math.cos(stepTheta);
            const sinS = Math.sin(stepTheta);
            const nx = _camOffset.x * cosS + _camOffset.z * sinS;
            const nz = -_camOffset.x * sinS + _camOffset.z * cosS;
            _camOffset.x = nx;
            _camOffset.z = nz;
          }
        }
        camera.position.copy(controls.target).add(_camOffset);
      } else {
        const dx = explorePos.x - prevX;
        const dy = explorePos.y - prevY;
        const dz = explorePos.z - prevZ;
        if (Math.abs(dx) > 0.0001 || Math.abs(dy) > 0.0001 || Math.abs(dz) > 0.0001) {
          camera.position.x += dx;
          camera.position.y += dy;
          camera.position.z += dz;
          controls.target.x += dx;
          controls.target.y += dy;
          controls.target.z += dz;
          transitionGoalPos.x += dx;
          transitionGoalPos.y += dy;
          transitionGoalPos.z += dz;
          transitionGoalTarget.x += dx;
          transitionGoalTarget.y += dy;
          transitionGoalTarget.z += dz;
        }
      }

      const actor = actorRigById(exploreActorId);
      const holdStyle = getHoldArmStyle();
      const fwdX = Math.sin(exploreYaw);
      const fwdZ = Math.cos(exploreYaw);

      renderParkedExploreVehicles(dt, elapsedTime);

      if (exploreVehicle !== 'foot') {
        if (fishingBucket.root.visible || bobberGroup.visible || fishingLine.visible) {
          resetFishingState(false);
        }
        emitFishingStatus(false);
      }

      if (exploreVehicle === 'foot') {
        actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
        actor.root.position.x = explorePos.x;
        actor.root.position.z = explorePos.z;
        actor.root.rotation.y = exploreYaw;
        const pickupProgress =
          explorePickupTimer > 0 ? 1 - explorePickupTimer / EXPLORE_PICKUP_DURATION : 0;
        updateRig(
          actor,
          dt,
          isTalking,
          false,
          explorePos.y,
          isMovingNow && !ladderClimbing && !stuntBlocksMove
            ? 'walk'
            : currentPose === 'wave' && !ladderClimbing && !stuntBlocksMove && exploreStance === 'stand'
              ? 'wave'
              : 'idle',
          holdStyle,
          {
            jumpY: exploreJumpOffset,
            stance: exploreStance,
            backpedal: isBackpedaling,
            sprint: sprintActive && isMovingNow,
            pickupProgress,
            climbing: ladderClimbing,
            climbPhase: ladderClimbT * ladderHeightM * 3.8,
            moveSpeed: exploreMovingSpeed,
            stunt: exploreStunt,
            stuntTimer: exploreStuntTimer,
            stuntDuration: exploreStuntDuration,
            fallImpactImpulse: exploreFallImpactPending,
          },
        );

        // Interactive Fishing System (Pancing + Timba + Ikan Sungai)
        if (exploreProp === 'pancing' && !ladderClimbing) {
          const waterSpot = getNearestWaterPointForFishing(explorePos.x, explorePos.z, exploreYaw, 13.5);
          if (!fishingBucketHasAnchor || fishingPhase === 'idle') {
            const bx = explorePos.x + Math.cos(exploreYaw) * 0.56;
            const bz = explorePos.z - Math.sin(exploreYaw) * 0.56;
            const by = Math.max(-0.02, getStudioGroundY(bx, bz, explorePos.y));
            fishingBucketAnchor.set(bx, by, bz);
            fishingBucketHasAnchor = true;
          }
          fishingBucket.root.visible = true;
          fishingBucket.root.position.copy(fishingBucketAnchor);
          fishingBucket.root.rotation.y = exploreYaw + 0.35;
          // Swim miniature caught fish happily inside water bucket
          for (let fi = 0; fi < fishingBucketFishMeshes.length; fi++) {
            const fm = fishingBucketFishMeshes[fi];
            const ang = elapsedTime * 2.1 + fi * 1.35;
            const rad = 0.032 + (fi % 2) * 0.022;
            fm.position.set(Math.cos(ang) * rad, (fi % 3) * 0.014 - 0.01, Math.sin(ang) * rad);
            fm.rotation.y = -ang;
          }

          if (toolJustPressed) {
            if (fishingPhase === 'idle' && waterSpot.inWater) {
              fishingPhase = 'casting';
              fishingCastTimer = 0;
              if (heldRodTipAnchor) {
                heldRodTipAnchor.getWorldPosition(fishingCastStartPos);
              } else {
                fishingCastStartPos.set(explorePos.x + fwdX * 1.5, explorePos.y + 1.3, explorePos.z + fwdZ * 1.5);
              }
              fishingCastTargetPos.set(waterSpot.x, waterSpot.y, waterSpot.z);
              fishingBobberPos.copy(fishingCastStartPos);
            } else if (fishingPhase === 'waiting') {
              fishingPhase = 'idle';
              fishingWaitTimer = 0;
            } else if (fishingPhase === 'biting') {
              fishingPhase = 'reeling';
              fishingReelTimer = 0;
              const fSys = lokasiGroup?.studio.fishSystem;
              if (fSys) {
                fishingReelingMesh = fSys.createCaughtFishMesh(fishingCaughtSpeciesIdx);
                fishingReelingMesh.position.copy(fishingBobberPos);
                scene.add(fishingReelingMesh);
              }
            }
          }

          if (heldRodTipAnchor) {
            heldRodTipAnchor.getWorldPosition(_rodTipWorld);
          } else {
            _rodTipWorld.set(explorePos.x + fwdX * 1.6, explorePos.y + 1.3, explorePos.z + fwdZ * 1.6);
          }

          let activeBait: { x: number; y: number; z: number } | null = null;
          if (fishingPhase === 'idle') {
            fishingBobberPos.set(_rodTipWorld.x, Math.max(explorePos.y + 0.25, _rodTipWorld.y - 0.28), _rodTipWorld.z);
            bobberRippleMesh.visible = false;
            if (heldRodFlexGroup) heldRodFlexGroup.rotation.x = damp(heldRodFlexGroup.rotation.x, 0.04, 8, dt);
          } else if (fishingPhase === 'casting') {
            fishingCastTimer += dt;
            const u = Math.min(1, fishingCastTimer / 0.55);
            fishingBobberPos.lerpVectors(fishingCastStartPos, fishingCastTargetPos, u);
            fishingBobberPos.y += Math.sin(u * Math.PI) * 1.45;
            bobberRippleMesh.visible = false;
            if (heldRodFlexGroup) heldRodFlexGroup.rotation.x = Math.sin(u * Math.PI) * 0.24;
            if (u >= 1) {
              fishingPhase = 'waiting';
              fishingWaitTimer = 0;
            }
          } else if (fishingPhase === 'waiting') {
            fishingWaitTimer += dt;
            fishingBobberPos.set(
              fishingCastTargetPos.x,
              fishingCastTargetPos.y + Math.sin(elapsedTime * 3.4) * 0.014,
              fishingCastTargetPos.z,
            );
            activeBait = { x: fishingBobberPos.x, y: fishingBobberPos.y, z: fishingBobberPos.z };
            bobberRippleMesh.visible = true;
            const ripS = 0.7 + ((elapsedTime * 0.85) % 1) * 1.8;
            bobberRippleMesh.position.set(fishingBobberPos.x, fishingCastTargetPos.y + 0.015, fishingBobberPos.z);
            bobberRippleMesh.scale.setScalar(ripS);
            (bobberRippleMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.55 * (1 - ((elapsedTime * 0.85) % 1)));
            if (heldRodFlexGroup) heldRodFlexGroup.rotation.x = damp(heldRodFlexGroup.rotation.x, 0.08, 8, dt);
          } else if (fishingPhase === 'biting') {
            fishingBiteTimer -= dt;
            fishingBobberPos.set(
              fishingCastTargetPos.x + Math.sin(elapsedTime * 19.0) * 0.04,
              fishingCastTargetPos.y - 0.04 + Math.sin(elapsedTime * 26.0) * 0.035,
              fishingCastTargetPos.z + Math.cos(elapsedTime * 17.0) * 0.04,
            );
            bobberRippleMesh.visible = true;
            const ripS = 0.8 + ((elapsedTime * 2.2) % 1) * 2.4;
            bobberRippleMesh.position.set(fishingBobberPos.x, fishingCastTargetPos.y + 0.018, fishingBobberPos.z);
            bobberRippleMesh.scale.setScalar(ripS);
            (bobberRippleMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.72 * (1 - ((elapsedTime * 2.2) % 1)));
            if (heldRodFlexGroup) {
              heldRodFlexGroup.rotation.x = damp(heldRodFlexGroup.rotation.x, 0.28 + Math.sin(elapsedTime * 22) * 0.08, 16, dt);
            }
            if (fishingBiteTimer <= 0) {
              fishingPhase = 'waiting';
              fishingWaitTimer = 0;
            }
          } else if (fishingPhase === 'reeling') {
            fishingReelTimer += dt;
            const u = Math.min(1, fishingReelTimer / 0.72);
            const bucketTop = new THREE.Vector3(
              fishingBucketAnchor.x,
              fishingBucketAnchor.y + 0.26,
              fishingBucketAnchor.z,
            );
            fishingBobberPos.lerpVectors(fishingCastTargetPos, bucketTop, u);
            fishingBobberPos.y += Math.sin(u * Math.PI) * 1.15;
            bobberRippleMesh.visible = false;
            if (fishingReelingMesh) {
              fishingReelingMesh.position.copy(fishingBobberPos);
              fishingReelingMesh.rotation.y += dt * 12;
              fishingReelingMesh.rotation.z = Math.sin(elapsedTime * 24) * 0.35;
            }
            if (heldRodFlexGroup) heldRodFlexGroup.rotation.x = damp(heldRodFlexGroup.rotation.x, 0.34 * (1 - u), 10, dt);
            if (u >= 1) {
              fishingPhase = 'idle';
              fishingFishCount += 1;
              const sp = RIVER_FISH_SPECIES[fishingCaughtSpeciesIdx % RIVER_FISH_SPECIES.length];
              fishingLastCatchName = sp.name;
              if (fishingReelingMesh) {
                scene.remove(fishingReelingMesh);
                if (fishingBucketFishMeshes.length < 6) {
                  fishingBucket.fishSlot.add(fishingReelingMesh);
                  fishingReelingMesh.rotation.set(0, 0, 0);
                  fishingReelingMesh.scale.multiplyScalar(0.42);
                  fishingBucketFishMeshes.push(fishingReelingMesh);
                }
                fishingReelingMesh = null;
              }
            }
          }

          if (lokasiGroup && lokasiGroup.studio.root.visible && lokasiGroup.studio.fishSystem) {
            const fishRes = lokasiGroup.studio.fishSystem.update(dt, elapsedTime, activeBait);
            lokasiGroup.studio.root.userData.fishUpdatedExternally = true;
            if (fishingPhase === 'waiting') {
              const hooked =
                (fishRes.bitingFish && fishRes.nearestBaitDist < 0.76 && fishingWaitTimer > 0.9) ||
                fishingWaitTimer > 5.2;
              if (hooked) {
                fishingPhase = 'biting';
                fishingBiteTimer = 3.2;
                if (fishRes.bitingFish) {
                  fishingCaughtSpeciesIdx = fishRes.bitingFish.speciesIdx;
                  lokasiGroup.studio.fishSystem.respawnCaughtFish(fishRes.bitingFish);
                } else {
                  fishingCaughtSpeciesIdx = Math.floor(Math.random() * RIVER_FISH_SPECIES.length);
                }
              }
            }
          }

          bobberGroup.visible = true;
          bobberGroup.position.copy(fishingBobberPos);
          fishingLine.visible = true;
          const attr = fishingLineGeo.attributes.position as THREE.BufferAttribute;
          const slack = fishingPhase === 'idle' ? 0.04 : fishingPhase === 'waiting' ? 0.14 : 0.02;
          for (let li = 0; li <= 20; li++) {
            const lt = li / 20;
            const lx = THREE.MathUtils.lerp(_rodTipWorld.x, fishingBobberPos.x, lt);
            const ly = THREE.MathUtils.lerp(_rodTipWorld.y, fishingBobberPos.y, lt) - Math.sin(lt * Math.PI) * slack;
            const lz = THREE.MathUtils.lerp(_rodTipWorld.z, fishingBobberPos.z, lt);
            attr.setXYZ(li, lx, ly, lz);
          }
          attr.needsUpdate = true;
          emitFishingStatus(waterSpot.inWater);
        } else {
          if (fishingBucket.root.visible || bobberGroup.visible || fishingLine.visible) {
            resetFishingState(false);
          }
          emitFishingStatus(false);
        }
      } else if (exploreVehicle === 'scoopy') {
        scoopy.root.scale.setScalar(EXPLORE_SCOOPY_SCALE);
        scoopy.root.position.set(explorePos.x, explorePos.y, explorePos.z);
        scoopy.root.rotation.y = exploreYaw;
        const scoopyWheelR = 0.36 * EXPLORE_SCOOPY_SCALE;
        scoopy.frontWheel.rotation.x += (exploreMovingSpeed / scoopyWheelR) * dt;
        scoopy.rearWheel.rotation.x += (exploreMovingSpeed / scoopyWheelR) * dt;
        scoopy.bodyGroup.position.y = isMovingNow
          ? Math.sin(elapsedTime * 30.0) * 0.0055
          : Math.sin(elapsedTime * 12.0) * 0.0012;
        scoopy.beamMesh.visible = currentTheme === 'dark' || isMovingNow;

        const baseHip = rigBaseHipY.get(exploreActorId) ?? 1.76;
        const rideScale = EXPLORE_HUMAN_SCALE;
        actor.root.scale.setScalar(rideScale);
        actor.root.position.set(
          explorePos.x - fwdX * (0.46 * EXPLORE_SCOOPY_SCALE),
          explorePos.y + 0.98 * EXPLORE_SCOOPY_SCALE - baseHip * rideScale + 0.04,
          explorePos.z - fwdZ * (0.46 * EXPLORE_SCOOPY_SCALE),
        );
        actor.root.rotation.y = exploreYaw;
        updateRig(actor, dt, isTalking, true, explorePos.y, 'idle', 'none');
      } else if (exploreVehicle === 'sepeda') {
        sepeda.root.position.set(explorePos.x, explorePos.y, explorePos.z);
        sepeda.root.rotation.y = exploreYaw;
        sepeda.update(exploreMovingSpeed, exploreSteer, dt);

        const baseHip = rigBaseHipY.get(exploreActorId) ?? 1.76;
        const rideScale = EXPLORE_HUMAN_SCALE;
        actor.root.scale.setScalar(rideScale);
        actor.root.position.set(
          explorePos.x - fwdX * 0.26,
          explorePos.y + 0.90 - baseHip * rideScale + 0.04,
          explorePos.z - fwdZ * 0.26,
        );
        actor.root.rotation.y = exploreYaw;
        updateRig(actor, dt, isTalking, true, explorePos.y, 'idle', 'none');
      } else if (exploreVehicle === 'traktor') {
        const tr = taniGroup.byId.traktor;
        tr.root.scale.setScalar(1.0);
        tr.root.position.set(explorePos.x, explorePos.y, explorePos.z);
        tr.root.rotation.y = exploreYaw;
        tr.updateOperate?.(dt, elapsedTime, exploreMovingSpeed, exploreMachineWorking, false);

        actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
        const opX = explorePos.x - fwdX * 1.66;
        const opZ = explorePos.z - fwdZ * 1.66;
        const opGroundY = getFarmGroundY(opX, opZ);
        actor.root.position.x = opX;
        actor.root.position.z = opZ;
        actor.root.rotation.y = exploreYaw;
        updateRig(
          actor,
          dt,
          isTalking,
          false,
          opGroundY,
          isMovingNow ? 'walk' : 'idle',
          'handlebar',
        );
      } else if (exploreVehicle === 'transplanter') {
        const tr = taniGroup.byId.transplanter;
        const tScale = 1.05;
        tr.root.scale.setScalar(tScale);
        tr.root.position.set(explorePos.x, explorePos.y, explorePos.z);
        tr.root.rotation.y = exploreYaw;
        tr.updateOperate?.(dt, elapsedTime, exploreMovingSpeed, exploreMachineWorking, false);

        const baseHip = rigBaseHipY.get(exploreActorId) ?? 1.76;
        const rideScale = EXPLORE_HUMAN_SCALE;
        actor.root.scale.setScalar(rideScale);
        actor.root.position.set(
          explorePos.x - fwdX * (0.18 * tScale),
          explorePos.y + 0.96 * tScale - baseHip * rideScale + 0.04,
          explorePos.z - fwdZ * (0.18 * tScale),
        );
        actor.root.rotation.y = exploreYaw;
        updateRig(actor, dt, isTalking, true, explorePos.y, 'idle', 'none');
      } else if (exploreVehicle === 'harvester') {
        const tr = taniGroup.byId.harvester;
        const hScale = 0.95;
        tr.root.scale.setScalar(hScale);
        tr.root.position.set(explorePos.x, explorePos.y, explorePos.z);
        tr.root.rotation.y = exploreYaw;
        tr.updateOperate?.(dt, elapsedTime, exploreMovingSpeed, exploreMachineWorking, false);

        const baseHip = rigBaseHipY.get(exploreActorId) ?? 1.76;
        const rideScale = EXPLORE_HUMAN_SCALE;
        actor.root.scale.setScalar(rideScale);
        actor.root.position.set(
          explorePos.x + fwdX * (0.35 * hScale),
          explorePos.y + 1.08 * hScale - baseHip * rideScale + 0.05,
          explorePos.z + fwdZ * (0.35 * hScale),
        );
        actor.root.rotation.y = exploreYaw;
        updateRig(actor, dt, isTalking, true, explorePos.y, 'idle', 'none');
      } else if (exploreVehicle === 'drone') {
        const tr = taniGroup.byId.drone;
        tr.root.scale.setScalar(0.85);
        tr.root.position.set(
          explorePos.x,
          explorePos.y + Math.sin(elapsedTime * 3.1) * 0.06,
          explorePos.z,
        );
        tr.root.rotation.y = exploreYaw;
        tr.root.rotation.x = isMovingNow ? 0.08 * (exploreMovingSpeed / 11.0) : 0;
        tr.updateOperate?.(dt, elapsedTime, exploreMovingSpeed, exploreMachineWorking, true);

        const lookToDroneYaw = Math.atan2(
          explorePos.x - dronePilotPos.x,
          explorePos.z - dronePilotPos.z,
        );
        dronePilotYaw = lookToDroneYaw;
        actor.root.scale.setScalar(EXPLORE_HUMAN_SCALE);
        actor.root.position.x = dronePilotPos.x;
        actor.root.position.z = dronePilotPos.z;
        actor.root.rotation.y = lookToDroneYaw;
        updateRig(actor, dt, isTalking, false, dronePilotPos.y, 'idle', 'remote');
      } else if (exploreVehicle === 'roket') {
        const roketRig = armadaGroup.byId.roket;
        roketRig.root.position.set(explorePos.x, explorePos.y, explorePos.z);
        roketRig.root.rotation.y = exploreYaw;
        roketRig.update(dt, elapsedTime, isMovingNow ? 'walk' : 'idle', currentExpression, isTalking);
        roketRig.contactShadow.visible = false;
        updateRig(actor, dt, isTalking, true, 0, 'idle', 'none');
      } else if (exploreVehicle === 'robot') {
        const robotRig = armadaGroup.byId.robot;
        robotRig.root.position.set(explorePos.x, explorePos.y, explorePos.z);
        robotRig.root.rotation.y = exploreYaw;
        robotRig.update(dt, elapsedTime, isMovingNow ? 'walk' : 'idle', currentExpression, isTalking);
        robotRig.contactShadow.visible = false;
        updateRig(actor, dt, isTalking, true, 0, 'idle', 'none');
      } else if (exploreVehicle === 'ufo') {
        const ufoRig = armadaGroup.byId.ufo;
        ufoRig.root.position.set(explorePos.x, explorePos.y + Math.sin(elapsedTime * 2.2) * 0.14, explorePos.z);
        ufoRig.root.rotation.y = exploreYaw;
        ufoRig.update(dt, elapsedTime, isMovingNow ? 'walk' : 'idle', currentExpression, isTalking);
        ufoRig.contactShadow.visible = false;
      }
    } else {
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
      taniGroup.rigs.forEach((tr) => {
        if (!tr.root.visible) return;
        tr.root.position.x = damp(tr.root.position.x, tr.targetX, 7.0, dt);
        tr.root.position.z = damp(tr.root.position.z, tr.targetZ, 7.0, dt);
        tr.root.rotation.y = damp(tr.root.rotation.y, tr.targetRotY, 7.0, dt);
        tr.contactShadow.position.x = tr.root.position.x;
        tr.contactShadow.position.z = tr.root.position.z;
        tr.update(dt, elapsedTime);
      });

      const vehicleGroundY = 0;
      if (scoopy.root.visible) {
        scoopy.root.position.x = damp(scoopy.root.position.x, scoopy.targetX, 7.0, dt);
        scoopy.root.position.y = damp(scoopy.root.position.y, vehicleGroundY, 7.0, dt);
        scoopy.root.position.z = damp(scoopy.root.position.z, scoopy.targetZ, 7.0, dt);
        scoopy.root.rotation.y = damp(scoopy.root.rotation.y, scoopy.targetRotY, 7.0, dt);
        const scoopyMoving = currentPose === 'walk' || currentPose === 'run';
        const wheelSpeed = currentPose === 'run' ? 9.5 : currentPose === 'walk' ? 6.2 : 0;
        if (wheelSpeed > 0) {
          scoopy.frontWheel.rotation.x += dt * wheelSpeed;
          scoopy.rearWheel.rotation.x += dt * wheelSpeed;
        }
        scoopy.bodyGroup.position.y = scoopyMoving
          ? Math.sin(elapsedTime * 36.0) * 0.0055
          : Math.sin(elapsedTime * 16.0) * 0.0012;
        scoopy.beamMesh.visible = currentTheme === 'dark' || scoopyMoving;
      }
    }

    // Sync all visible human characters into zero-GC collision pool & prevent pairwise clipping
    {
      let activeCount = 0;
      for (let i = 0; i < rigs.length; i++) {
        const rig = rigs[i];
        if (!rig.root.visible) continue;
        if (exploreMode && rig.id === exploreActorId) {
          const isFlyingExplore = exploreVehicle === 'roket' || exploreVehicle === 'ufo';
          if (isFlyingExplore || ladderClimbing) continue;
        }
        const scale = rig.root.scale.x || 1;
        const baseH = getCharacterCollisionHeight(rig.id, scale);
        const h =
          exploreMode && rig.id === exploreActorId && exploreVehicle === 'foot'
            ? exploreStance === 'prone'
              ? baseH * 0.34
              : exploreStance === 'crouch' || exploreStunt === 'sembunyi'
                ? baseH * 0.66
                : baseH
            : baseH;
        const r =
          exploreMode && rig.id === exploreActorId && exploreVehicle !== 'foot'
            ? exploreVehicle === 'sepeda' || exploreVehicle === 'scoopy'
              ? 0.42
              : exploreVehicle === 'traktor'
                ? 0.68
                : exploreVehicle === 'transplanter'
                  ? 0.85
                  : exploreVehicle === 'harvester'
                    ? 1.45
                    : exploreVehicle === 'robot'
                      ? 0.92
                      : getCharacterCollisionRadius(rig.id, scale)
            : getCharacterCollisionRadius(rig.id, scale);
        const cx =
          exploreMode && rig.id === exploreActorId && exploreVehicle !== 'drone'
            ? explorePos.x
            : rig.root.position.x;
        const cz =
          exploreMode && rig.id === exploreActorId && exploreVehicle !== 'drone'
            ? explorePos.z
            : rig.root.position.z;
        const cy =
          exploreMode && rig.id === exploreActorId && exploreVehicle !== 'drone'
            ? explorePos.y
            : rig.root.position.y;
        while (activeCharObstacles.length <= activeCount) {
          activeCharObstacles.push({ id: '', x: 0, y: 0, z: 0, r: 0.32, height: 1.75 });
        }
        const slot = activeCharObstacles[activeCount];
        slot.id = rig.id;
        slot.x = cx;
        slot.y = cy;
        slot.z = cz;
        slot.r = r;
        slot.height = h;
        activeCharRigRefs[activeCount] = rig;
        activeCount++;
      }
      if (!exploreMode && activeCount > 1) {
        resolveCharacterPairOverlaps(activeCharObstacles, 2, activeCount);
        for (let i = 0; i < activeCount; i++) {
          const rig = activeCharRigRefs[i];
          const slot = activeCharObstacles[i];
          rig.root.position.x = slot.x;
          rig.root.position.z = slot.z;
          rig.contactShadow.position.x = slot.x;
          rig.contactShadow.position.z = slot.z;
        }
      }

      if (activeCount > 0) {
        syncCharacterObstacles(activeCount, (idx, out) => {
          const src = activeCharObstacles[idx];
          out.id = src.id;
          out.x = src.x;
          out.y = src.y;
          out.z = src.z;
          out.r = src.r;
          out.height = src.height;
        });
      } else {
        clearCharacterObstacles();
      }
    }

    if (lokasiGroup && lokasiGroup.studio.root.visible) {
      lokasiGroup.studio.update(dt, elapsedTime);
    }

    if (captureCamActive) {
      camera.position.copy(captureCamPos);
      controls.target.copy(captureCamTarget);
      if (captureCamFov !== null && Math.abs(camera.fov - captureCamFov) > 0.01) {
        camera.fov = captureCamFov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(captureCamTarget);
      if (captureCamRollRad !== 0) {
        camera.rotateZ(captureCamRollRad);
      }
    } else {
      controls.update();

      if (exploreMode) {
        if (!camTransitioning) {
          // GTA-style solid wall/obstacle raycast occlusion pull-in (skip when zoomed out high in aerial view)
          _rayDir.copy(camera.position).sub(controls.target);
          const desiredDist = Math.max(0.45, _rayDir.length());
          _rayDir.divideScalar(desiredDist);

          let firstBlockingHit: THREE.Intersection | null = null;
          if (desiredDist < 14.0) {
            nearbyCameraOccluders.length = 0;
            const tx = controls.target.x;
            const ty = controls.target.y;
            const tz = controls.target.z;
            for (let i = 0; i < studioCameraOccluders.length; i++) {
              const o = studioCameraOccluders[i];
              const dx = o.cx - tx;
              const dy = o.cy - ty;
              const dz = o.cz - tz;
              if (dx * dx + dy * dy + dz * dz <= o.maxDistSq) {
                nearbyCameraOccluders.push(o.mesh);
              }
            }
            if (nearbyCameraOccluders.length > 0) {
              exploreRaycaster.set(controls.target, _rayDir);
              exploreRaycaster.near = 0.08;
              exploreRaycaster.far = desiredDist + 0.14;
              const hits = exploreRaycaster.intersectObjects(nearbyCameraOccluders, false);

              for (let i = 0; i < hits.length; i++) {
                if (isMeshHierarchyVisible(hits[i].object)) {
                  firstBlockingHit = hits[i];
                  break;
                }
              }
            }
          }

          const allowedDist = firstBlockingHit
            ? Math.max(0.32, Math.min(firstBlockingHit.distance - 0.34, firstBlockingHit.distance * 0.84))
            : desiredDist;

          if (allowedDist < exploreCurrentDist) {
            exploreCurrentDist = damp(exploreCurrentDist, allowedDist, 28.0, dt);
            if (firstBlockingHit && exploreCurrentDist > firstBlockingHit.distance - 0.14) {
              exploreCurrentDist = Math.max(0.3, firstBlockingHit.distance - 0.2);
            }
          } else if (!firstBlockingHit && didUserZoom) {
            exploreCurrentDist = allowedDist;
          } else {
            exploreCurrentDist = damp(exploreCurrentDist, allowedDist, 16.0, dt);
          }

          camera.position
            .copy(controls.target)
            .addScaledVector(_rayDir, Math.min(desiredDist, exploreCurrentDist));

          const camGroundY = getStudioGroundY(camera.position.x, camera.position.z, camera.position.y - 0.5);
          if (camera.position.y < camGroundY + 0.32) {
            camera.position.y = camGroundY + 0.32;
          }
        }

        exploreLastAppliedDist = camera.position.distanceTo(controls.target);
      }
    }

    if (lokasiGroup && lokasiGroup.studio.root.visible) {
      camera.updateMatrixWorld();
      lokasiGroup.studio.updateCulling?.(camera, lightPreviewMode);
    }

    // --- Mode Preview Ringan: zero-GC PointLight top-4 culling (keep visible=true so shaders never recompile!) ---
    if (lightPreviewMode || lpHadApplied) {
      if (lpRescanCountdown <= 0 || cachedPointLights.length === 0) {
        cachedPointLights.length = 0;
        scene.traverse((obj) => {
          if ((obj as THREE.PointLight).isPointLight) {
            cachedPointLights.push(obj as THREE.PointLight);
          }
        });
        lpRescanCountdown = 120;
      } else {
        lpRescanCountdown -= 1;
      }

      if (lightPreviewMode) {
        lpTopIdx[0] = lpTopIdx[1] = lpTopIdx[2] = lpTopIdx[3] = -1;
        lpTopDist[0] = lpTopDist[1] = lpTopDist[2] = lpTopDist[3] = Infinity;

        for (let i = 0; i < cachedPointLights.length; i++) {
          const pl = cachedPointLights[i];
          const prevApplied = pl.userData.__lpApplied as number | undefined;
          if (prevApplied === undefined || Math.abs(pl.intensity - prevApplied) > 1e-6) {
            pl.userData.__lpOrig = pl.intensity;
          }
          const orig = (pl.userData.__lpOrig as number) ?? 0;
          if (orig <= 0.001) continue;
          pl.getWorldPosition(_lpWorldPos);
          const dSq = _lpWorldPos.distanceToSquared(camera.position);
          if (dSq < lpTopDist[3]) {
            let slot = 3;
            while (slot > 0 && dSq < lpTopDist[slot - 1]) {
              lpTopDist[slot] = lpTopDist[slot - 1];
              lpTopIdx[slot] = lpTopIdx[slot - 1];
              slot -= 1;
            }
            lpTopDist[slot] = dSq;
            lpTopIdx[slot] = i;
          }
        }

        for (let i = 0; i < cachedPointLights.length; i++) {
          const pl = cachedPointLights[i];
          const isKeep =
            i === lpTopIdx[0] || i === lpTopIdx[1] || i === lpTopIdx[2] || i === lpTopIdx[3];
          const targetI = isKeep ? ((pl.userData.__lpOrig as number) ?? 0) : 0;
          pl.intensity = targetI;
          pl.userData.__lpApplied = targetI;
        }
        lpHadApplied = true;
      } else if (lpHadApplied) {
        for (let i = 0; i < cachedPointLights.length; i++) {
          const pl = cachedPointLights[i];
          if (pl.userData.__lpApplied !== undefined) {
            pl.intensity = (pl.userData.__lpOrig as number) ?? pl.intensity;
            pl.userData.__lpApplied = undefined;
          }
        }
        lpHadApplied = false;
      }
    }

    colorGrading.render();

    if (scheduleNext && !capturePaused) {
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }
  };

  const cachedPointLights: THREE.PointLight[] = [];
  const lpTopIdx: [number, number, number, number] = [-1, -1, -1, -1];
  const lpTopDist: [number, number, number, number] = [Infinity, Infinity, Infinity, Infinity];
  const _lpWorldPos = new THREE.Vector3();
  let lpRescanCountdown = 0;
  let lpHadApplied = false;

  const LIGHT_PREVIEW_FRAME_MS = 1000 / 30;
  let lastRenderTs = performance.now();
  let fpsWindowStart = performance.now();
  let fpsFrames = 0;
  let fpsUpdateCb: ((fps: number) => void) | null = null;

  const applyLightPreviewSettings = (enabled: boolean) => {
    const next = !forceFullQuality && enabled;
    lightPreviewMode = next;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(isSoftwareGl || next ? 1 : Math.min(window.devicePixelRatio, maxDesktopDpr));
    renderer.setSize(w, h);
    colorGrading.setLightPreview(next);

    const targetShadowSize = next ? 1024 : 2048;
    const targetShadowType = next ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    if (
      renderer.shadowMap.type !== targetShadowType ||
      keyLight.shadow.mapSize.width !== targetShadowSize
    ) {
      renderer.shadowMap.type = targetShadowType;
      keyLight.shadow.mapSize.width = targetShadowSize;
      keyLight.shadow.mapSize.height = targetShadowSize;
      if (keyLight.shadow.map) {
        keyLight.shadow.map.dispose();
        keyLight.shadow.map = null;
      }
      renderer.shadowMap.needsUpdate = true;
    }

    lpRescanCountdown = 0;
    lastRenderTs = performance.now();
    fpsWindowStart = performance.now();
    fpsFrames = 0;
  };
  applyLightPreviewSettings(lightPreviewMode);

  function tick() {
    if (disposed || capturePaused) return;
    const now = performance.now();
    if (lightPreviewMode && !isSoftwareGl) {
      const elapsedMs = now - lastRenderTs;
      if (elapsedMs < LIGHT_PREVIEW_FRAME_MS - 1.5) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastRenderTs = now - (elapsedMs % LIGHT_PREVIEW_FRAME_MS);
    } else {
      lastRenderTs = now;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    advanceFrame(dt, true);

    if (lightPreviewMode) {
      fpsFrames += 1;
      const fpsElapsed = now - fpsWindowStart;
      if (fpsElapsed >= 500) {
        fpsUpdateCb?.(Math.round((fpsFrames * 1000) / fpsElapsed));
        fpsFrames = 0;
        fpsWindowStart = now;
      }
    }
  }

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

  const controller: CharacterController = {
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
    setLightPreviewMode(enabled: boolean) {
      applyLightPreviewSettings(enabled);
    },
    onFpsUpdate(cb: ((fps: number) => void) | null) {
      fpsUpdateCb = cb;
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
    setHouseRoofOpen(open: boolean) {
      ensureLokasiBuilt().studio.setRoofOpen(open);
    },
    setPangkalanStage(stage: 0 | 1 | 2 | 3) {
      ensureLokasiBuilt().studio.setPangkalanStage?.(stage);
    },
    setHangarDoorOpen(open: boolean) {
      ensureLokasiBuilt().studio.setHangarDoorOpen?.(open);
    },
    setExploreMode(enabled: boolean, actorId: ExploreActorId) {
      const wasEnabled = exploreMode;
      exploreMode = enabled;
      exploreActorId = actorId;
      if (enabled) {
        if (!isLokasiView(activeCharacter)) {
          activeCharacter = 'lokasi';
        }
        if (!wasEnabled) {
          // Spawn smartly depending on active room/location view
          if (activeCharacter === 'pematang') {
            explorePos.set(0.0, 0.15, 3.6);
            exploreYaw = Math.PI;
          } else if (activeCharacter === 'saung_eksterior') {
            explorePos.set(-4.6, 0.14, 1.4);
            exploreYaw = -Math.PI * 0.5;
          } else if (activeCharacter === 'ruang_tamu') {
            explorePos.set(16.0, 0.31, 0.2);
            exploreYaw = 0;
          } else if (activeCharacter === 'ruang_makan') {
            explorePos.set(22.0, 0.31, -3.5);
            exploreYaw = Math.PI;
          } else if (activeCharacter === 'kamar_tidur') {
            explorePos.set(18.5, 0.31, -3.9);
            exploreYaw = 0;
          } else if (activeCharacter === 'toilet') {
            explorePos.set(12.2, 0.31, -3.9);
            exploreYaw = 0;
          } else if (activeCharacter === 'sawah_sunset') {
            explorePos.set(-0.2, 0.15, -14.0);
            exploreYaw = Math.PI;
          } else if (activeCharacter === 'pangkalan_erbea') {
            explorePos.set(21.2, 0.115, 52.5);
            exploreYaw = 0;
          } else {
            explorePos.set(21.3, 0.0, 7.6);
            exploreYaw = Math.PI;
          }
          doorOpenState.front = true;
          doorOpenState.bedroom = true;
          doorOpenState.toilet = true;
          const studioLoc = ensureLokasiBuilt().studio;
          studioLoc.setDoorOpen('front', true);
          studioLoc.setDoorOpen('bedroom', true);
          studioLoc.setDoorOpen('toilet', true);
        }
        syncExploreSetup(!wasEnabled);
      } else {
        clearStudioExplorerObstacle();
        exploreAutoRoof = false;
        exploreStance = 'stand';
        exploreJumpOffset = 0;
        exploreJumpVel = 0;
        exploreBaseFallVel = 0;
        exploreGrounded = true;
        exploreToolPressed = false;
        prevExploreToolPressed = false;
        exploreToolSwing = 0;
        exploreToolTimer = 0;
        explorePickupTimer = 0;
        exploreMachineWorking = false;
        if (exploreStunt !== 'none') {
          exploreStunt = 'none';
          exploreStuntTimer = 0;
          exploreStuntDuration = 0;
          emitStuntChange('none');
        }
        exploreFallImpactPending = 0;
        ladderClimbing = false;
        ladderPlaced = false;
        worldLadder.root.visible = false;
        resetFishingState(false);
        if (Math.abs(camera.fov - baseCameraFov) > 0.05) {
          camera.fov = baseCameraFov;
          camera.updateProjectionMatrix();
        }
        emitDoorPrompt(null);
        emitVehiclePrompt();
        emitFishingStatus(false);
        emitLadderStatus(null);
        applyActiveCharacter(activeCharacter);
      }
    },
    setExploreVehicle(vehicle: ExploreVehicleId) {
      exploreMachineWorking = false;
      if (exploreStunt !== 'none') {
        exploreStunt = 'none';
        exploreStuntTimer = 0;
        exploreStuntDuration = 0;
        emitStuntChange('none');
      }
      const prevVehicle = exploreVehicle;
      if (exploreMode && prevVehicle !== 'foot' && vehicle === 'foot') {
        if (prevVehicle === 'drone') {
          const parkY = getFarmGroundY(explorePos.x, explorePos.z);
          parkedVehicles.set('drone', {
            x: explorePos.x,
            y: parkY,
            z: explorePos.z,
            yaw: exploreYaw,
          });
          explorePos.copy(dronePilotPos);
          exploreYaw = dronePilotYaw;
        } else {
          const isFarmPrev =
            prevVehicle === 'traktor' ||
            prevVehicle === 'transplanter' ||
            prevVehicle === 'harvester';
          const parkY = isFarmPrev
            ? getFarmGroundY(explorePos.x, explorePos.z)
            : getStudioGroundY(explorePos.x, explorePos.z);
          parkedVehicles.set(prevVehicle, {
            x: explorePos.x,
            y: prevVehicle === 'ufo' ? parkY + 0.12 : parkY,
            z: explorePos.z,
            yaw: exploreYaw,
          });
          const spot = findSafeDismountSpot(prevVehicle, explorePos.x, explorePos.z, exploreYaw);
          explorePos.set(spot.x, spot.y, spot.z);
        }
        exploreStance = 'stand';
        exploreJumpOffset = 0;
        exploreJumpVel = 0;
        exploreGrounded = true;
      } else if (exploreMode && vehicle !== 'foot') {
        if (vehicle === 'drone') {
          if (prevVehicle === 'foot' && isOnWalkableGround(explorePos.x, explorePos.z)) {
            dronePilotPos.set(
              explorePos.x,
              getStudioGroundY(explorePos.x, explorePos.z),
              explorePos.z,
            );
            dronePilotYaw = exploreYaw;
          } else if (!isOnWalkableGround(dronePilotPos.x, dronePilotPos.z)) {
            dronePilotPos.set(21.3, 0, 7.6);
            dronePilotYaw = Math.PI;
          }
          const parked = parkedVehicles.get('drone');
          if (parked) {
            explorePos.set(parked.x, Math.max(parked.y + 2.8, 3.0), parked.z);
            exploreYaw = parked.yaw;
            parkedVehicles.delete('drone');
          } else {
            explorePos.set(
              dronePilotPos.x + Math.sin(dronePilotYaw) * 2.4,
              dronePilotPos.y + 3.1,
              dronePilotPos.z + Math.cos(dronePilotYaw) * 2.4,
            );
            exploreYaw = dronePilotYaw;
          }
        } else {
          const parked = parkedVehicles.get(vehicle);
          if (parked) {
            explorePos.set(parked.x, parked.y, parked.z);
            exploreYaw = parked.yaw;
            parkedVehicles.delete(vehicle);
          } else if (prevVehicle === 'drone') {
            explorePos.copy(dronePilotPos);
            exploreYaw = dronePilotYaw;
          }
        }
      }
      exploreVehicle = vehicle;
      vehicleChangeCb?.(vehicle);
      if (exploreMode) {
        syncExploreSetup(true);
      }
    },
    dismountExploreVehicle() {
      if (!exploreMode || exploreVehicle === 'foot') return;
      exploreMachineWorking = false;
      if (exploreStunt !== 'none') {
        exploreStunt = 'none';
        exploreStuntTimer = 0;
        exploreStuntDuration = 0;
        emitStuntChange('none');
      }
      const prevVid = exploreVehicle;
      if (prevVid === 'drone') {
        const parkY = getFarmGroundY(explorePos.x, explorePos.z);
        parkedVehicles.set('drone', {
          x: explorePos.x,
          y: parkY,
          z: explorePos.z,
          yaw: exploreYaw,
        });
        explorePos.copy(dronePilotPos);
        exploreYaw = dronePilotYaw;
      } else {
        const isFarmPrev =
          prevVid === 'traktor' || prevVid === 'transplanter' || prevVid === 'harvester';
        const parkY = isFarmPrev
          ? getFarmGroundY(explorePos.x, explorePos.z)
          : getStudioGroundY(explorePos.x, explorePos.z);
        parkedVehicles.set(prevVid, {
          x: explorePos.x,
          y: prevVid === 'ufo' ? parkY + 0.12 : parkY,
          z: explorePos.z,
          yaw: exploreYaw,
        });
        const spot = findSafeDismountSpot(prevVid, explorePos.x, explorePos.z, exploreYaw);
        explorePos.set(spot.x, spot.y, spot.z);
      }
      exploreStance = 'stand';
      exploreJumpOffset = 0;
      exploreJumpVel = 0;
      exploreGrounded = true;
      exploreVehicle = 'foot';
      vehicleChangeCb?.('foot');
      syncExploreSetup(true);
    },
    mountNearestExploreVehicle() {
      const nearest = findNearestParkedVehicle();
      if (!nearest) return;
      exploreMachineWorking = false;
      if (exploreStunt !== 'none') {
        exploreStunt = 'none';
        exploreStuntTimer = 0;
        exploreStuntDuration = 0;
        emitStuntChange('none');
      }
      const st = parkedVehicles.get(nearest);
      if (nearest === 'drone') {
        dronePilotPos.set(explorePos.x, getStudioGroundY(explorePos.x, explorePos.z), explorePos.z);
        dronePilotYaw = exploreYaw;
        if (st) {
          explorePos.set(st.x, Math.max(st.y + 2.8, 3.0), st.z);
          exploreYaw = st.yaw;
          parkedVehicles.delete('drone');
        }
      } else if (st) {
        explorePos.set(st.x, st.y, st.z);
        exploreYaw = st.yaw;
        parkedVehicles.delete(nearest);
      }
      exploreVehicle = nearest;
      vehicleChangeCb?.(nearest);
      syncExploreSetup(true);
    },
    setExploreProp(prop: ExplorePropId) {
      exploreProp = prop;
      exploreToolPressed = false;
      prevExploreToolPressed = false;
      exploreToolSwing = 0;
      exploreToolTimer = 0;
      if (prop !== 'pancing') {
        resetFishingState(false);
      }
      if (exploreMode) {
        const actor = actorRigById(exploreActorId);
        if (exploreVehicle === 'foot') {
          attachExploreProp(actor, prop);
        } else if (
          exploreVehicle === 'scoopy' ||
          exploreVehicle === 'sepeda' ||
          exploreVehicle === 'traktor' ||
          exploreVehicle === 'transplanter' ||
          exploreVehicle === 'harvester'
        ) {
          if (prop === 'caping' || prop === 'tas_camping') attachExploreProp(actor, prop);
          else {
            detachHeldProp();
            attachCampingBackpackIfActive(actor, prop);
          }
        }
      }
    },
    setExploreCampingPack(equipped: boolean) {
      campingPackEquipped = equipped;
      if (exploreMode) {
        const actor = actorRigById(exploreActorId);
        if (exploreVehicle === 'foot') {
          attachExploreProp(actor, exploreProp);
        } else {
          detachHeldProp();
          if (exploreProp === 'caping') attachExploreProp(actor, 'caping');
          else attachCampingBackpackIfActive(actor, exploreProp);
        }
      }
    },
    toggleExploreLadderPlace() {
      if (!exploreMode || exploreVehicle !== 'foot') return;
      const actor = actorRigById(exploreActorId);
      if (ladderClimbing) {
        ladderClimbing = false;
        ladderCooldown = 0.9;
        return;
      }
      if (ladderPlaced) {
        ladderPlaced = false;
        worldLadder.root.visible = false;
        if (exploreProp === 'tangga') attachExploreProp(actor, 'tangga');
        emitLadderStatus(findNearestClimbableTarget(explorePos.x, explorePos.z, 7.5));
      } else {
        const nearest = findNearestClimbableTarget(explorePos.x, explorePos.z, 7.5);
        computeLadderGeometryFromTarget(nearest);
        ladderPlaced = true;
        worldLadder.root.visible = true;
        if (exploreProp === 'tangga') attachExploreProp(actor, 'tangga');
        emitLadderStatus(nearest);
      }
    },
    adjustExploreLadderHeight(deltaM: number) {
      ladderHeightM = THREE.MathUtils.clamp(ladderHeightM + deltaM, 1.8, 10.6);
      worldLadder.setHeight(ladderHeightM);
      if (ladderPlaced) {
        const sinY = Math.sin(ladderYaw);
        const cosY = Math.cos(ladderYaw);
        const sinT = Math.sin(ladderTiltRad);
        const cosT = Math.cos(ladderTiltRad);
        ladderTopPos.set(
          ladderBasePos.x + sinY * sinT * ladderHeightM,
          ladderBasePos.y + cosT * ladderHeightM,
          ladderBasePos.z + cosY * sinT * ladderHeightM,
        );
        ladderLandPos.set(
          ladderTopPos.x + sinY * 0.55,
          Math.max(ladderTopPos.y - 0.15, getStudioGroundY(ladderTopPos.x + sinY * 0.55, ladderTopPos.z + cosY * 0.55, ladderTopPos.y + 0.5)),
          ladderTopPos.z + cosY * 0.55,
        );
      }
      emitLadderStatus(findNearestClimbableTarget(explorePos.x, explorePos.z, 7.5));
    },
    setExploreToolPressed(pressed: boolean) {
      exploreToolPressed = pressed;
      if (!pressed && heldFlashGroup) {
        heldFlashGroup.visible = false;
      }
      if (!pressed && heldSprayCone) {
        heldSprayCone.visible = false;
      }
    },
    setExploreMachineWorking(working: boolean) {
      exploreMachineWorking = working;
    },
    setExploreMoveInput(
      x: number,
      z: number,
      vertical = 0,
      sprint = false,
      backpedal = false,
    ) {
      exploreInput.x = x;
      exploreInput.z = z;
      exploreInput.v = vertical;
      exploreInput.sprint = sprint;
      exploreInput.backpedal = backpedal;
    },
    setExploreStance(stance: ExploreStance) {
      exploreStance = stance;
      if (stance !== 'stand' && exploreStunt !== 'none') {
        exploreStunt = 'none';
        exploreStuntTimer = 0;
        exploreStuntDuration = 0;
        emitStuntChange('none');
      }
    },
    triggerExploreJump() {
      if (!exploreMode || exploreVehicle !== 'foot') return;
      if (ladderClimbing) {
        ladderClimbing = false;
        ladderCooldown = 0.85;
        return;
      }
      if (exploreStunt === 'kepeleset' || exploreStunt === 'jatuh_sakit' || exploreStunt === 'salto') {
        return;
      }
      if (exploreStunt === 'breakdance' || exploreStunt === 'sembunyi') {
        exploreStunt = 'none';
        exploreStuntTimer = 0;
        exploreStuntDuration = 0;
        emitStuntChange('none');
      }
      if (!exploreGrounded) return;
      if (exploreStance === 'prone' || exploreStance === 'crouch') {
        exploreStance = 'stand';
      }
      exploreGrounded = false;
      exploreJumpVel = 5.45;
      exploreJumpOffset = Math.max(exploreJumpOffset, 0.04);
    },
    triggerExplorePickup() {
      if (!exploreMode || exploreVehicle !== 'foot') return;
      if (exploreStunt === 'kepeleset' || exploreStunt === 'jatuh_sakit') return;
      if (exploreStance === 'prone') exploreStance = 'stand';
      explorePickupTimer = EXPLORE_PICKUP_DURATION;
    },
    triggerExploreStunt(stunt: Exclude<ExploreStuntId, 'none'>) {
      if (!exploreMode || exploreVehicle !== 'foot' || ladderClimbing) return;
      if ((stunt === 'sembunyi' || stunt === 'breakdance') && exploreStunt === stunt) {
        exploreStunt = 'none';
        exploreStuntTimer = 0;
        exploreStuntDuration = 0;
        emitStuntChange('none');
        return;
      }
      exploreStance = 'stand';
      exploreToolPressed = false;
      explorePickupTimer = 0;
      const dur =
        stunt === 'salto'
          ? 1.08
          : stunt === 'kepeleset'
            ? 1.75
            : stunt === 'jatuh_sakit'
              ? 2.45
              : stunt === 'lempar'
                ? 0.72
                : 0;
      exploreStunt = stunt;
      exploreStuntTimer = 0;
      exploreStuntDuration = dur;
      emitStuntChange(stunt);
    },
    toggleNearestDoor() {
      if (!exploreMode) return;
      const nearest = findNearestDoor(explorePos.x, explorePos.z, 2.8);
      if (!nearest) return;
      const nextOpen = !doorOpenState[nearest.id];
      doorOpenState[nearest.id] = nextOpen;
      lokasiGroup?.studio.setDoorOpen(nearest.id, nextOpen);
      emitDoorPrompt({ id: nearest.id, label: nearest.label, open: nextOpen });
    },
    onExploreDoorPrompt(cb: (prompt: ExploreDoorPrompt | null) => void) {
      doorPromptCb = cb;
    },
    onExploreVehiclePrompt(cb: (prompt: ExploreVehiclePrompt | null) => void) {
      vehiclePromptCb = cb;
    },
    onExploreVehicleChange(cb: (vehicle: ExploreVehicleId) => void) {
      vehicleChangeCb = cb;
    },
    onExploreFishingStatus(cb: (status: ExploreFishingStatus | null) => void) {
      fishingStatusCb = cb;
    },
    onExploreLadderStatus(cb: (status: ExploreLadderStatus | null) => void) {
      ladderStatusCb = cb;
    },
    onExploreStuntChange(cb: (stunt: ExploreStuntId) => void) {
      exploreStuntCb = cb;
    },
    resetCamera() {
      if (exploreMode) {
        snapExploreCamera();
        return;
      }
      const [goalPos, goalTarget] = getDefaultCameraView(activeCharacter);
      transitionGoalPos.copy(goalPos);
      transitionGoalTarget.copy(goalTarget);
      camTransitioning = true;
    },
    getCustomizerSnapshot() {
      return customizer.getSnapshot();
    },
    getAvailableOptionalAssets(actorId: ExploreActorId) {
      return customizer.getAvailableAssets(actorRootMap[actorId]);
    },
    updateCharacterColor(
      actorId: ExploreActorId,
      category: CustomizerColorCategory,
      hex: string | null,
    ) {
      customizer.updateColor(actorId, category, hex);
      customizer.applyToRig(actorId, actorRootMap[actorId]);
    },
    updateSharedSkin(hex: string | null) {
      customizer.updateSkin(hex);
      customizer.applySkinToAll(customizableActors);
    },
    setCharacterAsset(actorId: ExploreActorId, slot: OptionalAssetSlot, value: string | null) {
      customizer.setAsset(actorId, slot, value);
      customizer.applyToRig(actorId, actorRootMap[actorId]);
    },
    randomizeCharacter(actorId: ExploreActorId) {
      const next = customizer.randomize(actorId, actorRootMap[actorId]);
      customizer.applySkinToAll(customizableActors);
      return next;
    },
    resetCharacterCustomization(actorId: ExploreActorId) {
      const next = customizer.resetCharacter(actorId);
      customizer.applySkinToAll(customizableActors);
      return next;
    },
    exportGlb(target: 'active' | 'lokasi' | string = 'active', options?: GlbExportOptions) {
      return runGlbExport(target, options);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      const captureHost = window as unknown as {
        __studioCapture?: unknown;
        exportGlb?: unknown;
      };
      if (captureHost.__studioCapture === studioCaptureApi) {
        delete captureHost.__studioCapture;
      }
      if (captureHost.exportGlb === windowExportGlb) {
        delete captureHost.exportGlb;
      }
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handleCanvasPointerDown);
      renderer.domElement.removeEventListener('pointerdown', onExplorePointerDown);
      renderer.domElement.removeEventListener('wheel', onExploreWheel);
      window.removeEventListener('pointermove', onExplorePointerMove);
      window.removeEventListener('pointerup', onExplorePointerUp);
      window.removeEventListener('pointercancel', onExplorePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      restoreExploreRigsAndVehicles();
      resetFishingState(true);
      scene.remove(fishingBucket.root);
      fishingBucket.dispose();
      scene.remove(bobberGroup);
      bobberTopMesh.geometry.dispose();
      (bobberTopMesh.material as THREE.Material).dispose();
      bobberBotMesh.geometry.dispose();
      (bobberBotMesh.material as THREE.Material).dispose();
      bobberPinMesh.geometry.dispose();
      (bobberPinMesh.material as THREE.Material).dispose();
      scene.remove(bobberRippleMesh);
      bobberRippleMesh.geometry.dispose();
      (bobberRippleMesh.material as THREE.Material).dispose();
      scene.remove(fishingLine);
      fishingLineGeo.dispose();
      fishingLineMat.dispose();
      scene.remove(worldLadder.root);
      worldLadder.dispose();
      skyAtmosphere.dispose();
      colorGrading.dispose();
      surfaceMaps.dispose();
      scoopy.dispose();
      sepeda.dispose();
      horrorGroup.dispose();
      armadaGroup.dispose();
      senjataGroup.dispose();
      taniGroup.dispose();
      lokasiGroup?.dispose();
      customizer.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      previewLampDisc.geometry.dispose();
      previewLampDiffuser.geometry.dispose();
      previewLampStem.geometry.dispose();
      previewLampRimMat.dispose();
      previewLampGlowMat.dispose();
      galleryLampHousingMat.dispose();
      galleryLampGlowMat.dispose();
      (gridHelper.geometry as THREE.BufferGeometry).dispose();
      (gridHelper.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };

  const studioCaptureApi = {
    getInfo() {
      return {
        width: renderer.domElement.width,
        height: renderer.domElement.height,
        pixelRatio: renderer.getPixelRatio(),
        isSoftwareGl,
        rawSoftwareGl,
        forceHq,
        activeCharacter,
        timeOfDay: currentTimeOfDay,
        pose: currentPose,
        expression: currentExpression,
        talking: isTalking,
        paused: capturePaused,
        cameraOverride: captureCamActive,
        cameraPos: [camera.position.x, camera.position.y, camera.position.z] as [number, number, number],
        cameraTarget: [controls.target.x, controls.target.y, controls.target.z] as [number, number, number],
        fov: camera.fov,
        exploreMode,
        exploreActorId,
        exploreVehicle,
        exploreProp,
        exploreStance,
        explorePos: [explorePos.x, explorePos.y, explorePos.z] as [number, number, number],
        exploreYaw,
        doors: { ...doorOpenState },
        pangkalan: lokasiGroup?.studio.getPangkalanState?.() ?? { stage: 3, hangarDoorOpen: false },
      };
    },
    getGroundY(x: number, z: number, curY?: number) {
      ensureLokasiBuilt();
      return getStudioGroundY(x, z, curY);
    },
    setCamera(
      pos: [number, number, number],
      target: [number, number, number],
      fov?: number,
      rollDeg = 0,
    ) {
      captureCamActive = true;
      camTransitioning = false;
      captureCamPos.set(pos[0], pos[1], pos[2]);
      captureCamTarget.set(target[0], target[1], target[2]);
      captureCamFov = typeof fov === 'number' ? fov : null;
      captureCamRollRad = THREE.MathUtils.degToRad(rollDeg);
      camera.position.copy(captureCamPos);
      controls.target.copy(captureCamTarget);
      if (captureCamFov !== null) {
        camera.fov = captureCamFov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(captureCamTarget);
      if (captureCamRollRad !== 0) {
        camera.rotateZ(captureCamRollRad);
      }
    },
    clearCameraOverride() {
      captureCamActive = false;
      captureCamFov = null;
      captureCamRollRad = 0;
      if (Math.abs(camera.fov - defaultCameraFov) > 0.01) {
        camera.fov = defaultCameraFov;
        camera.updateProjectionMatrix();
      }
    },
    setPaused(paused: boolean) {
      capturePaused = paused;
      if (paused) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      } else if (!disposed) {
        lastTs = performance.now();
        tick();
      }
    },
    stepFrame(dt = 1 / 60) {
      const safeDt = Math.min(0.05, Math.max(0.001, dt));
      advanceFrame(safeDt, false);
    },
    renderOnce() {
      if (!disposed) colorGrading.render();
    },
    setActiveCharacter: (id: CharacterId) => controller.setActiveCharacter(id),
    setTimeOfDay: (time: TimeOfDay) => controller.setTimeOfDay(time),
    setPose: (pose: Pose) => controller.setPose(pose),
    setExpression: (expr: Expression) => controller.setExpression(expr),
    setTalking: (talking: boolean) => controller.setTalking(talking),
    setHouseRoofOpen: (open: boolean) => controller.setHouseRoofOpen?.(open),
    setPangkalanStage: (stage: 0 | 1 | 2 | 3) => controller.setPangkalanStage?.(stage),
    setHangarDoorOpen: (open: boolean) => controller.setHangarDoorOpen?.(open),
    setDoorOpen(doorId: DoorId, open: boolean) {
      doorOpenState[doorId] = open;
      ensureLokasiBuilt().studio.setDoorOpen(doorId, open);
    },
    setExploreMode: (enabled: boolean, actorId: ExploreActorId) =>
      controller.setExploreMode?.(enabled, actorId),
    setExploreTransform(x: number, z: number, yawRad?: number, y?: number) {
      ensureLokasiBuilt();
      const isFlying =
        exploreVehicle === 'roket' || exploreVehicle === 'ufo' || exploreVehicle === 'drone';
      const isFarmGround =
        exploreVehicle === 'traktor' ||
        exploreVehicle === 'transplanter' ||
        exploreVehicle === 'harvester';
      const nextY =
        typeof y === 'number'
          ? y
          : isFlying
            ? Math.max(explorePos.y, exploreVehicle === 'drone' ? 3.1 : 4.2)
            : isFarmGround
              ? getFarmGroundY(x, z)
              : getStudioGroundY(x, z, explorePos.y);
      explorePos.set(x, nextY, z);
      if (typeof yawRad === 'number') {
        exploreYaw = yawRad;
      }
      exploreJumpOffset = 0;
      exploreJumpVel = 0;
      exploreBaseFallVel = 0;
      exploreFallImpactPending = 0;
      exploreGrounded = !isFlying;
      if (exploreMode) {
        syncExploreSetup(false);
      }
    },
    setExploreMoveInput: (
      x: number,
      z: number,
      vertical = 0,
      sprint = false,
      backpedal = false,
    ) => controller.setExploreMoveInput?.(x, z, vertical, sprint, backpedal),
    setExploreStance: (stance: ExploreStance) => controller.setExploreStance?.(stance),
    triggerExploreJump: () => controller.triggerExploreJump?.(),
    setExploreVehicle: (vehicle: ExploreVehicleId) => controller.setExploreVehicle?.(vehicle),
    setExploreProp: (prop: ExplorePropId) => controller.setExploreProp?.(prop),
    triggerExploreStunt: (stunt: Exclude<ExploreStuntId, 'none'>) =>
      controller.triggerExploreStunt?.(stunt),
  };
  (window as unknown as { __studioCapture?: typeof studioCaptureApi }).__studioCapture = studioCaptureApi;

  const runGlbExport = (
    target: 'active' | 'lokasi' | string | THREE.Object3D = 'active',
    options: GlbExportOptions = {},
  ): Promise<GlbExportResult> => {
    scene.updateMatrixWorld(true);

    if (target instanceof THREE.Object3D) {
      return exportObjectToGlb(target, {
        filename: options.filename || target.name || 'custom_object',
        resetRootPosition: options.resetRootPosition ?? false,
        ...options,
      });
    }

    const raw = String(target || 'active').trim();
    const key = raw.toLowerCase();

    const exportSingleId = (id: string): Promise<GlbExportResult> | null => {
      if (Object.prototype.hasOwnProperty.call(actorRootMap, id)) {
        const root = actorRootMap[id as ExploreActorId];
        return exportObjectToGlb(root, {
          filename: id,
          rootName: id,
          resetRootPosition: true,
          ...options,
        });
      }
      if (id === 'scoopy') {
        return exportObjectToGlb(scoopy.root, {
          filename: 'scoopy',
          rootName: 'scoopy',
          resetRootPosition: true,
          ...options,
        });
      }
      if (id === 'sepeda') {
        return exportObjectToGlb(sepeda.root, {
          filename: 'sepeda',
          rootName: 'sepeda',
          resetRootPosition: true,
          ...options,
        });
      }
      if (Object.prototype.hasOwnProperty.call(horrorGroup.byId, id)) {
        const rig = horrorGroup.byId[id as keyof typeof horrorGroup.byId];
        return exportObjectToGlb(rig.root, {
          filename: id,
          rootName: id,
          resetRootPosition: true,
          ...options,
        });
      }
      if (Object.prototype.hasOwnProperty.call(armadaGroup.byId, id)) {
        const rig = armadaGroup.byId[id as keyof typeof armadaGroup.byId];
        return exportObjectToGlb(rig.root, {
          filename: id,
          rootName: id,
          resetRootPosition: true,
          ...options,
        });
      }
      if (Object.prototype.hasOwnProperty.call(senjataGroup.byId, id)) {
        const rig = senjataGroup.byId[id as keyof typeof senjataGroup.byId];
        return exportObjectToGlb(rig.root, {
          filename: id,
          rootName: id,
          resetRootPosition: true,
          ...options,
        });
      }
      if (Object.prototype.hasOwnProperty.call(taniGroup.byId, id)) {
        const rig = taniGroup.byId[id as keyof typeof taniGroup.byId];
        return exportObjectToGlb(rig.root, {
          filename: id,
          rootName: id,
          resetRootPosition: true,
          ...options,
        });
      }
      return null;
    };

    if (key === 'lokasi' || isLokasiId(key as CharacterId)) {
      const lokasiName =
        key === 'lokasi'
          ? isLokasiId(activeCharacter)
            ? activeCharacter
            : 'lokasi_studio'
          : key;
      return exportObjectToGlb(ensureLokasiBuilt().studio.root, {
        filename: lokasiName,
        rootName: lokasiName,
        resetRootPosition: false,
        ...options,
      });
    }

    if (key === 'active') {
      if (isLokasiView(activeCharacter)) {
        const lokasiName = isLokasiId(activeCharacter) ? activeCharacter : 'lokasi_studio';
        return exportObjectToGlb(ensureLokasiBuilt().studio.root, {
          filename: lokasiName,
          rootName: lokasiName,
          resetRootPosition: false,
          ...options,
        });
      }
      const soloPromise = exportSingleId(activeCharacter);
      if (soloPromise) return soloPromise;

      if (activeCharacter === 'all') {
        const roots = [
          ...customizableActors.map((a) => a.root),
          scoopy.root,
        ];
        return exportObjectToGlb(roots, {
          filename: 'semua_karakter',
          rootName: 'semua_karakter',
          resetRootPosition: false,
          ...options,
        });
      }
      if (activeCharacter === 'seram') {
        return exportObjectToGlb(
          horrorGroup.rigs.map((r) => r.root),
          { filename: 'kelompok_seram', rootName: 'kelompok_seram', ...options },
        );
      }
      if (activeCharacter === 'armada') {
        return exportObjectToGlb(
          [...armadaGroup.rigs.map((r) => r.root), scoopy.root],
          { filename: 'kelompok_armada', rootName: 'kelompok_armada', ...options },
        );
      }
      if (activeCharacter === 'senjata') {
        return exportObjectToGlb(
          senjataGroup.rigs.map((r) => r.root),
          { filename: 'kelompok_senjata', rootName: 'kelompok_senjata', ...options },
        );
      }
      if (activeCharacter === 'tani') {
        return exportObjectToGlb(
          taniGroup.rigs.map((r) => r.root),
          { filename: 'aset_pertanian', rootName: 'aset_pertanian', ...options },
        );
      }
    }

    const byIdPromise = exportSingleId(key);
    if (byIdPromise) return byIdPromise;

    if (key === 'all') {
      return exportObjectToGlb(
        [...customizableActors.map((a) => a.root), scoopy.root],
        { filename: 'semua_karakter', rootName: 'semua_karakter', ...options },
      );
    }
    if (key === 'seram') {
      return exportObjectToGlb(
        horrorGroup.rigs.map((r) => r.root),
        { filename: 'kelompok_seram', rootName: 'kelompok_seram', ...options },
      );
    }
    if (key === 'armada') {
      return exportObjectToGlb(
        [...armadaGroup.rigs.map((r) => r.root), scoopy.root],
        { filename: 'kelompok_armada', rootName: 'kelompok_armada', ...options },
      );
    }
    if (key === 'senjata') {
      return exportObjectToGlb(
        senjataGroup.rigs.map((r) => r.root),
        { filename: 'kelompok_senjata', rootName: 'kelompok_senjata', ...options },
      );
    }
    if (key === 'tani') {
      return exportObjectToGlb(
        taniGroup.rigs.map((r) => r.root),
        { filename: 'aset_pertanian', rootName: 'aset_pertanian', ...options },
      );
    }

    return Promise.reject(
      new Error(
        `Target "${raw}" tidak ditemukan. Gunakan 'active', 'lokasi', nama karakter/aset (mis. 'bayu', 'scoopy', 'traktor'), atau preset lokasi (mis. 'pematang').`,
      ),
    );
  };

  const windowExportGlb = (
    target: 'active' | 'lokasi' | string | THREE.Object3D = 'active',
    options?: GlbExportOptions,
  ) => runGlbExport(target, options);

  (window as unknown as { exportGlb?: typeof windowExportGlb }).exportGlb = windowExportGlb;

  return controller;
}
