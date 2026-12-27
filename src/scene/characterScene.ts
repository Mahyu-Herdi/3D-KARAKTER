import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type {
  CharacterController,
  CharacterId,
  EnvironmentPreset,
  Expression,
  Pose,
  ShipBoardingState,
  ShipCameraMode,
  ThemeMode,
  TimeOfDay,
} from './types';
import { buildSkyBodies } from '../environments/skyBodies';
import { createMountainHorizon } from '../environments/terrainShared';
import { buildVillageEnvironment } from '../environments/village';
import { buildCityEnvironment } from '../environments/city';
import { buildMountainUpgrade } from '../environments/mountainUpgrade';
import { buildWorldConnector } from '../environments/worldConnector';
import { buildSolarSystem } from '../props/planets';
import { buildWeaponsFxSet } from '../props/weaponsFx';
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
    bg: 0x8ec3f0,
    fog: 0xb3d6f5,
    floor: 0x4b7f40,
    hemiSky: 0xe3f1ff,
    hemiGround: 0x82946a,
    hemiIntensity: 1.08,
    keyColor: 0xfff5e3,
    keyIntensity: 2.35,
    fillColor: 0xc9e0f8,
    fillIntensity: 0.85,
    rimColor: 0xffffff,
    rimIntensity: 1.15,
    shadowOpacity: 0.36,
    starOpacity: 0.0,
    sunColor: 0xffe259,
    sunCorona: 0xff9922,
    fogNear: 90,
    fogFar: 520,
    bloomStrength: 0.18,
    buildingGlow: 0.04,
  },
  sore: {
    bg: 0xdf9064,
    fog: 0xebb07c,
    floor: 0x466d3c,
    hemiSky: 0xfca87c,
    hemiGround: 0x5c3c2e,
    hemiIntensity: 0.94,
    keyColor: 0xff9347,
    keyIntensity: 2.15,
    fillColor: 0x7b5c8a,
    fillIntensity: 0.65,
    rimColor: 0xffd099,
    rimIntensity: 1.25,
    shadowOpacity: 0.42,
    starOpacity: 0.14,
    sunColor: 0xff8038,
    sunCorona: 0xdb4218,
    fogNear: 60,
    fogFar: 440,
    bloomStrength: 0.32,
    buildingGlow: 0.55,
  },
  malam: {
    bg: 0x0d1529,
    fog: 0x15223d,
    floor: 0x1d2b28,
    hemiSky: 0x263d61,
    hemiGround: 0x0e141c,
    hemiIntensity: 0.52,
    keyColor: 0x9ec4eb,
    keyIntensity: 0.88,
    fillColor: 0x1c2b42,
    fillIntensity: 0.38,
    rimColor: 0x6290bf,
    rimIntensity: 0.78,
    shadowOpacity: 0.56,
    starOpacity: 0.92,
    sunColor: 0x442211,
    sunCorona: 0x221105,
    fogNear: 50,
    fogFar: 420,
    bloomStrength: 0.62,
    buildingGlow: 1.0,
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

type VoxelSurfaceStyle = 'fabric' | 'denim' | 'skin' | 'hair' | 'rubber';

function createVoxelFabricTexture(
  baseHex: string,
  variance: number,
  size: number,
  anisotropy: number,
  seedStart: number,
  style: VoxelSurfaceStyle = 'fabric',
): THREE.CanvasTexture {
  const texSize = Math.max(128, size);
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  const base = new THREE.Color(baseHex);
  const r0 = Math.round(base.r * 255);
  const g0 = Math.round(base.g * 255);
  const b0 = Math.round(base.b * 255);

  const cell = style === 'skin' ? 16 : 8;
  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Base subtle voxel tonal blocks
  const effVar = style === 'skin' ? Math.min(4, variance) : variance * 1.45;
  for (let y = 0; y < texSize; y += cell) {
    for (let x = 0; x < texSize; x += cell) {
      let d = (rand() - 0.5) * effVar * 2;
      if (style === 'fabric') {
        // Subtle woven cross-hatch contrast
        const weave = ((x / cell + y / cell) % 2 === 0 ? 1 : -1) * 4.2;
        d += weave;
      } else if (style === 'denim') {
        // Diagonal twill weave typical of jeans/shorts/overalls
        const twill = ((Math.floor(x / 4) + Math.floor(y / 4)) % 3 === 0 ? 7.5 : -4.0);
        d += twill;
      } else if (style === 'hair') {
        // Vertical brushed hair strand streaks
        const strand = ((Math.floor(x / 8) % 2 === 0) ? 7.5 : -6.5);
        d = strand + (rand() - 0.5) * 6;
      } else if (style === 'rubber') {
        // Molded shoe/sandal grip texture
        const grip = ((Math.floor(y / 8) % 2 === 0) ? 5.0 : -5.0);
        d += grip;
      }
      const r = THREE.MathUtils.clamp(Math.round(r0 + d), 0, 255);
      const g = THREE.MathUtils.clamp(Math.round(g0 + d), 0, 255);
      const b = THREE.MathUtils.clamp(Math.round(b0 + d), 0, 255);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, cell, cell);
    }
  }

  // Crisp subtle panel seam shading & stitched edge around each garment block
  if (style === 'fabric' || style === 'denim') {
    const shade = style === 'denim' ? 'rgba(10, 18, 28, 0.24)' : 'rgba(15, 22, 30, 0.16)';
    ctx.strokeStyle = shade;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, texSize - 6, texSize - 6);

    const stitch = style === 'denim' ? 'rgba(235, 225, 195, 0.28)' : 'rgba(255, 255, 255, 0.14)';
    ctx.strokeStyle = stitch;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(10, 10, texSize - 20, texSize - 20);
    ctx.setLineDash([]);
  } else if (style === 'skin') {
    // Very faint warm edge vignette for crisp limb separation
    ctx.strokeStyle = 'rgba(130, 68, 42, 0.12)';
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, texSize - 5, texSize - 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = style === 'skin' ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = anisotropy;
  return tex;
}

function createVoxelBumpTexture(
  style: VoxelSurfaceStyle,
  anisotropy: number,
  size = 128,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (style === 'fabric') {
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        const v = (x / 8 + y / 8) % 2 === 0 ? 156 : 108;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 8, 8);
      }
    }
    ctx.strokeStyle = '#4a4a4a';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);
  } else if (style === 'denim') {
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const v = (Math.floor(x / 4) + Math.floor(y / 4)) % 3 === 0 ? 185 : 95;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, size - 5, size - 5);
  } else if (style === 'hair') {
    for (let x = 0; x < size; x += 8) {
      const v = (x / 8) % 2 === 0 ? 185 : 90;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 8, size);
    }
  } else if (style === 'rubber') {
    for (let y = 0; y < size; y += 8) {
      const v = (y / 8) % 2 === 0 ? 180 : 88;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 8);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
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
  initialEnvironment?: EnvironmentPreset;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

const SaturationShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.06 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      float luma = dot(texel.rgb, vec3(0.2126, 0.7152, 0.0722));
      vec3 saturated = mix(vec3(luma), texel.rgb, uSaturation);
      gl_FragColor = vec4(max(vec3(0.0), saturated), texel.a);
    }
  `,
};

export function createCharacterScene(options: CreateCharacterSceneOptions): CharacterController {
  const {
    container,
    initialTheme,
    initialTimeOfDay = 'siang',
    initialCharacter = 'bayu',
    initialEnvironment = 'full',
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
  renderer.toneMappingExposure = 1.06;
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
  scene.fog = new THREE.Fog(timePalette0.fog, timePalette0.fogNear, timePalette0.fogFar);

  // Build Sky-Dome PMREM Environment Maps (IBL per atmosphere mode + studio RoomEnvironment)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const buildSkyPmrem = (zenithHex: number, horizonHex: number) => {
    const miniScene = new THREE.Scene();
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZ: { value: new THREE.Color(zenithHex) },
        uH: { value: new THREE.Color(horizonHex) },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uZ; uniform vec3 uH; varying vec3 vDir; void main(){ float f = pow(1.0 - clamp(vDir.y, 0.0, 1.0), 1.6); gl_FragColor = vec4(mix(uZ, uH, f), 1.0); }`,
    });
    const domeGeo = new THREE.SphereGeometry(20, 16, 12);
    miniScene.add(new THREE.Mesh(domeGeo, domeMat));
    const tex = pmrem.fromScene(miniScene, 0.04).texture;
    domeGeo.dispose();
    domeMat.dispose();
    return tex;
  };
  const skyEnvSiang = buildSkyPmrem(0x3f87d6, 0xbfdcfa);
  const skyEnvSore = buildSkyPmrem(0x4a5d9c, 0xffae66);
  const skyEnvMalam = buildSkyPmrem(0x060b1c, 0x1b2b4a);
  scene.environment =
    initialEnvironment === 'studio'
      ? envTex
      : initialTimeOfDay === 'malam'
        ? skyEnvMalam
        : initialTimeOfDay === 'sore'
          ? skyEnvSore
          : skyEnvSiang;
  pmrem.dispose();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 1600);

  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  if (!isSoftwareGl) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      timePalette0.bloomStrength,
      0.46,
      0.82,
    );
    composer.addPass(bloomPass);
    composer.addPass(new ShaderPass(SaturationShader));
    composer.addPass(new OutputPass());
  }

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
  let currentEnvPreset: EnvironmentPreset = initialEnvironment;
  const applyControlsNavMode = (id: CharacterId) => {
    controls.enablePan =
      currentEnvPreset !== 'studio' ||
      id === 'all' ||
      id === 'seram' ||
      id === 'armada' ||
      id === 'senjata';
    controls.minDistance =
      shipCameraMode === 'cockpit'
        ? id === 'roket'
          ? 0.9 * ROKET_SCALE
          : id === 'robot'
            ? 1.1 * ROBOT_SCALE
            : 2.6
        : 2.6;
    controls.maxDistance = currentEnvPreset === 'space' ? 480.0 : currentEnvPreset === 'studio' ? 120.0 : 420.0;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
    controls.touches.ONE = THREE.TOUCH.ROTATE;
    controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  };
  applyControlsNavMode(initialCharacter);
  controls.minPolarAngle = 0.12;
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

  // --- Floor & Grid ---
  const floorGeo = new THREE.CircleGeometry(520, 72);
  const floorMat = new THREE.MeshStandardMaterial({
    color: timePalette0.floor,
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
  const textures: THREE.Texture[] = [
    envTex,
    skyEnvSiang,
    skyEnvSore,
    skyEnvMalam,
    contactTex,
  ];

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

  // --- Stylized Low-Poly PBR Sky Bodies, Horizon Mountains & Modular Worlds ---
  const skyBodies = buildSkyBodies();
  scene.add(skyBodies.group);

  const mountainHorizon = createMountainHorizon(geometries, materials);
  scene.add(mountainHorizon.group);

  const worldContainer = new THREE.Group();
  worldContainer.name = 'WorldContainer';
  scene.add(worldContainer);

  const villageEnv = buildVillageEnvironment();
  const cityEnv = buildCityEnvironment();
  const mountainEnv = buildMountainUpgrade();
  const worldConnector = buildWorldConnector();
  const solarSystem = buildSolarSystem();
  const weaponsFx = buildWeaponsFxSet();
  weaponsFx.group.position.set(6.5, 0.2, -3.5);
  weaponsFx.group.scale.setScalar(0.85);

  worldContainer.add(
    villageEnv.group,
    cityEnv.group,
    mountainEnv.group,
    worldConnector.group,
    weaponsFx.group,
  );
  scene.add(solarSystem.group);

  // Small lunar/orbital platform pad when inspecting characters in Outer Space
  const spacePadGeo = trackGeo(new THREE.CylinderGeometry(7.2, 8.0, 0.3, 18));
  const spacePadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b485c,
      roughness: 0.84,
      metalness: 0.22,
      flatShading: true,
    }),
  );
  const spacePadMesh = new THREE.Mesh(spacePadGeo, spacePadMat);
  spacePadMesh.position.set(0, -0.15, 0);
  spacePadMesh.receiveShadow = true;
  scene.add(spacePadMesh);

  let spaceOrbitEnabled = true;

  const syncEnvironmentLayout = (preset: EnvironmentPreset, snapCamera = false) => {
    currentEnvPreset = preset;
    const isSpace = preset === 'space';
    const isStudio = preset === 'studio';

    floorMesh.visible = !isSpace;
    spacePadMesh.visible = isSpace;
    mountainHorizon.group.visible = !isSpace && !isStudio;
    solarSystem.group.visible = isSpace;
    solarSystem.group.position.set(0, 6, -56);

    if (preset === 'full') {
      worldContainer.visible = true;
      worldContainer.position.set(0, -0.19, -22);
      worldConnector.group.visible = true;
      villageEnv.group.visible = true;
      villageEnv.group.position.set(-62, 0, 34);
      cityEnv.group.visible = true;
      cityEnv.group.position.set(66, 0, 30);
      mountainEnv.group.visible = true;
      mountainEnv.group.position.set(0, 0, -40);
      weaponsFx.group.visible = true;
    } else if (preset === 'village') {
      worldContainer.visible = true;
      worldContainer.position.set(0, 0, 0);
      worldConnector.group.visible = false;
      cityEnv.group.visible = false;
      mountainEnv.group.visible = false;
      villageEnv.group.visible = true;
      villageEnv.group.position.set(0, 0, -4.5);
      weaponsFx.group.visible = false;
    } else if (preset === 'city') {
      worldContainer.visible = true;
      worldContainer.position.set(0, 0, 0);
      worldConnector.group.visible = false;
      villageEnv.group.visible = false;
      mountainEnv.group.visible = false;
      cityEnv.group.visible = true;
      cityEnv.group.position.set(0, -0.02, -6);
      weaponsFx.group.visible = false;
    } else if (preset === 'mountain') {
      worldContainer.visible = true;
      worldContainer.position.set(0, 0, 0);
      worldConnector.group.visible = false;
      villageEnv.group.visible = false;
      cityEnv.group.visible = false;
      mountainEnv.group.visible = true;
      mountainEnv.group.position.set(0, -6.325, -4.5);
      weaponsFx.group.visible = false;
    } else {
      worldContainer.visible = false;
      worldConnector.group.visible = false;
      villageEnv.group.visible = false;
      cityEnv.group.visible = false;
      mountainEnv.group.visible = false;
      weaponsFx.group.visible = false;
    }

    if (snapCamera) {
      if (preset === 'full') {
        transitionGoalPos.set(14, 34, 96);
        transitionGoalTarget.set(0, 5, -20);
      } else if (preset === 'village') {
        transitionGoalPos.set(6.5, 4.6, 15.8);
        transitionGoalTarget.set(0, 2.0, -3.5);
      } else if (preset === 'city') {
        transitionGoalPos.set(12.5, 11.5, 29.0);
        transitionGoalTarget.set(0, 6.2, -10.0);
      } else if (preset === 'mountain') {
        transitionGoalPos.set(14.5, 8.8, 22.5);
        transitionGoalTarget.set(0, 2.4, -4.2);
      } else if (preset === 'space') {
        transitionGoalPos.set(0, 32, 92);
        transitionGoalTarget.set(0, 4, -52);
      }
      camTransitioning = true;
    }
  };


  const bumpFabric = trackTex(createVoxelBumpTexture('fabric', maxAniso));
  const bumpDenim = trackTex(createVoxelBumpTexture('denim', maxAniso));
  const bumpHair = trackTex(createVoxelBumpTexture('hair', maxAniso));
  const bumpRubber = trackTex(createVoxelBumpTexture('rubber', maxAniso));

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

  const matEyeWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.2, metalness: 0.0 }));
  const matPupil = trackMat(new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.1, metalness: 0.14 }));
  const matCatchlight = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const matMouthDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b1d22, roughness: 0.9, metalness: 0.0 }));
  const matMouthLip = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2c2c, roughness: 0.72, metalness: 0.0 }));
  const matTeeth = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.28, metalness: 0.0 }));
  const matTongue = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9666b, roughness: 0.56, metalness: 0.0 }));
  const matBrass = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3b360, roughness: 0.18, metalness: 0.92, envMapIntensity: 1.3 }));
  const matZipper = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8d0d9, roughness: 0.26, metalness: 0.85 }));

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

    // Compact flush mouth corner caps (never sticking out as stray side dashes)
    const mouthCornerLeft = new THREE.Group();
    mouthGroup.add(mouthCornerLeft);
    addBox(mouthCornerLeft, 0.026, 0.024, 0.032, matMouthLip, 0, 0, 0.006, 0.006, false);

    const mouthCornerRight = new THREE.Group();
    mouthGroup.add(mouthCornerRight);
    addBox(mouthCornerRight, 0.026, 0.024, 0.032, matMouthLip, 0, 0, 0.006, 0.006, false);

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

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e8b896', 4, 128, maxAniso, 1337, 'skin')), roughness: 0.56, envMapIntensity: 0.65 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xd19570, roughness: 0.62, envMapIntensity: 0.55 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3c2920', 8, 128, maxAniso, 1771, 'hair')), bumpMap: bumpHair, bumpScale: 0.018, roughness: 0.64 }));
    const matHairHi = trackMat(new THREE.MeshStandardMaterial({ color: 0x563b2d, roughness: 0.60 }));
    const matTee = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#272221', 7, 128, maxAniso, 2113, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.016, roughness: 0.88, envMapIntensity: 0.5 }));
    const matTeeDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1615, bumpMap: bumpFabric, bumpScale: 0.012, roughness: 0.92 }));
    const matErbeaBeige = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6c7ab, roughness: 0.8 }));
    const erbeaLogoTex = createStylizedErbeaLogoTexture();
    const matErbeaPrint = trackMat(
      new THREE.MeshStandardMaterial({
        map: erbeaLogoTex,
        bumpMap: bumpFabric,
        bumpScale: 0.01,
        roughness: 0.84,
        metalness: 0.0,
        transparent: true,
        alphaTest: 0.15,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const erbeaBackTex = createStylizedErbeaBackTexture();
    const matErbeaBackPrint = trackMat(
      new THREE.MeshStandardMaterial({
        map: erbeaBackTex,
        bumpMap: bumpFabric,
        bumpScale: 0.01,
        roughness: 0.84,
        metalness: 0.0,
        transparent: true,
        alphaTest: 0.15,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const matPants = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#36404d', 7, 128, maxAniso, 4127, 'denim')), bumpMap: bumpDenim, bumpScale: 0.022, roughness: 0.76 }));
    const matPantsDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.84 }));
    const matShoeSole = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f2efe8', 4, 128, maxAniso, 4519, 'rubber')), bumpMap: bumpRubber, bumpScale: 0.016, roughness: 0.44 }));
    const matShoeUpper = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#2c6e7a', 6, 128, maxAniso, 4801, 'fabric')), roughness: 0.42 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b5059, roughness: 0.14, metalness: 0.1 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c1d16, roughness: 0.8 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xe67e73, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity, depthWrite: false }));

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.12, 0);
    root.add(hipsGroup);
    addBox(hipsGroup, 0.88, 0.24, 0.50, matPants, 0, 0.04, 0, 0.03, true);
    addBox(hipsGroup, 0.91, 0.085, 0.53, matPantsDark, 0, 0.11, 0, 0.015, true);
    addBox(hipsGroup, 0.16, 0.11, 0.04, matBrass, 0, 0.11, 0.275, 0.012);
    addBox(hipsGroup, 0.08, 0.055, 0.05, matPantsDark, 0, 0.11, 0.278);
    // Back trouser pockets
    addBox(hipsGroup, 0.22, 0.14, 0.032, matPantsDark, -0.21, 0.035, -0.254, 0.008);
    addBox(hipsGroup, 0.22, 0.14, 0.032, matPantsDark, 0.21, 0.035, -0.254, 0.008);

    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.16, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);
    // Boxy heavyweight oversized t-shirt (drops loosely over hips!)
    addBox(torsoGroup, 1.08, 0.92, 0.60, matTee, 0, 0.43, 0, 0.062, true);
    // Thick oversized bottom hem rib + subtle side vent trims
    addBox(torsoGroup, 1.10, 0.075, 0.62, matTeeDark, 0, 0.005, 0, 0.022, true);
    addBox(torsoGroup, 0.04, 0.14, 0.045, matErbeaBeige, -0.538, 0.04, 0.26, 0.006);
    // Heavyweight ribbed crewneck collar
    addBox(torsoGroup, 0.46, 0.075, 0.42, matTeeDark, 0, 0.885, 0.02, 0.024, true);
    // Subtle drop-shoulder top seam & back yoke stitch (lifted slightly for back graphic)
    addBox(torsoGroup, 0.24, 0.036, 0.52, matTeeDark, -0.39, 0.885, 0, 0.008);
    addBox(torsoGroup, 0.24, 0.036, 0.52, matTeeDark, 0.39, 0.885, 0, 0.008);
    addBox(torsoGroup, 0.92, 0.026, 0.03, matTeeDark, 0, 0.775, -0.298, 0.006);
    // Subtle woven brand tab at lower hem (coffee-beige accent)
    addBox(torsoGroup, 0.11, 0.048, 0.034, matErbeaBeige, 0.38, 0.06, 0.30, 0.006);

    // Front chest screen-printed stylized ERBEA Coffee Shop logo (standard centered size)
    const logoGeo = trackGeo(new THREE.PlaneGeometry(0.56, 0.228));
    const logoMesh = new THREE.Mesh(logoGeo, matErbeaPrint);
    logoMesh.position.set(0, 0.56, 0.303);
    logoMesh.castShadow = false;
    logoMesh.receiveShadow = true;
    torsoGroup.add(logoMesh);

    // Back oversized screen-printed stylized ERBEA astronaut & rocket graphic
    const backLogoGeo = trackGeo(new THREE.PlaneGeometry(0.50, 0.625));
    const backLogoMesh = new THREE.Mesh(backLogoGeo, matErbeaBackPrint);
    backLogoMesh.position.set(0, 0.425, -0.303);
    backLogoMesh.rotation.y = Math.PI;
    backLogoMesh.castShadow = false;
    backLogoMesh.receiveShadow = true;
    torsoGroup.add(backLogoMesh);

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.89, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.34, 0.20, 0.34, matSkinDark, 0, 0.08, 0, 0.03, true);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.15, 0);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.08, true);
    addBox(headGroup, 0.11, 0.22, 0.14, matSkin, 0.50, 0.43, -0.02, 0.025, true);
    addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, 0.535, 0.43, -0.01, 0.01);
    addBox(headGroup, 0.11, 0.22, 0.14, matSkin, -0.50, 0.43, -0.02, 0.025, true);
    addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, -0.535, 0.43, -0.01, 0.01);

    // Bayu's layered short hair
    addBox(headGroup, 1.04, 0.23, 0.98, matHair, 0, 0.92, -0.02, 0.045, true);
    addBox(headGroup, 0.84, 0.13, 0.82, matHairHi, -0.05, 1.02, -0.03, 0.035);
    addBox(headGroup, 0.28, 0.12, 0.26, matHairHi, 0.16, 1.07, 0.10, 0.025);
    addBox(headGroup, 0.52, 0.13, 0.16, matHair, -0.22, 0.845, 0.42, 0.025);
    addBox(headGroup, 0.36, 0.11, 0.16, matHairHi, 0.22, 0.865, 0.42, 0.022);
    addBox(headGroup, 0.16, 0.11, 0.14, matHair, -0.43, 0.76, 0.40, 0.02);
    addBox(headGroup, 1.02, 0.68, 0.20, matHair, 0, 0.57, -0.42, 0.035, true);
    addBox(headGroup, 0.88, 0.16, 0.18, matHairHi, 0, 0.21, -0.41, 0.025);
    addBox(headGroup, 0.12, 0.40, 0.56, matHair, 0.47, 0.64, -0.18, 0.025);
    addBox(headGroup, 0.12, 0.40, 0.56, matHair, -0.47, 0.64, -0.18, 0.025);
    addBox(headGroup, 0.09, 0.22, 0.18, matHair, 0.47, 0.57, 0.18, 0.02);
    addBox(headGroup, 0.09, 0.22, 0.18, matHair, -0.47, 0.57, 0.18, 0.02);

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    // Bayu's neat Spanish pencil mustache (thin, symmetrical, tapered & pointed at ends)
    const mustacheGroup = new THREE.Group();
    mustacheGroup.name = 'PencilMustache';
    headGroup.add(mustacheGroup);
    const mustacheTipGeo = trackGeo(new THREE.ConeGeometry(0.011, 0.068, 6));
    for (const side of [1, -1] as const) {
      // Inner sleek pencil stroke (subtle clean center gap under nose philtrum)
      const segInner = addBox(mustacheGroup, 0.068, 0.02, 0.024, matBrow, side * 0.046, 0.314, 0.478, 0.006, false);
      segInner.rotation.z = -side * 0.1;
      // Mid taper sweep following upper lip arch
      const segMid = addBox(mustacheGroup, 0.068, 0.016, 0.022, matBrow, side * 0.102, 0.304, 0.474, 0.005, false);
      segMid.rotation.z = -side * 0.24;
      // Pointed outward tip (gentle refined Spanish pencil lift)
      const tip = new THREE.Mesh(mustacheTipGeo, matBrow);
      tip.position.set(side * 0.158, 0.296, 0.468);
      tip.rotation.z = -side * (Math.PI * 0.5 - 0.18);
      tip.scale.set(0.85, 1.0, 0.9);
      tip.castShadow = false;
      tip.receiveShadow = true;
      mustacheGroup.add(tip);
    }

    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.71, 0.78, 0);
      spineGroup.add(shoulderGroup);
      // Wide boxy drop-shoulder oversized half-sleeve + stitched cuff hem
      addBox(shoulderGroup, 0.38, 0.38, 0.40, matTee, 0, -0.15, 0, 0.048, true);
      addBox(shoulderGroup, 0.398, 0.06, 0.418, matTeeDark, 0, -0.32, 0, 0.014, true);
      if (side === 1) {
        // Subtle coffee-beige woven sleeve tag
        addBox(shoulderGroup, 0.04, 0.055, 0.09, matErbeaBeige, 0.195, -0.295, 0.08, 0.006);
      }
      // Upper arm skin emerging cleanly from oversized sleeve
      addBox(shoulderGroup, 0.265, 0.11, 0.265, matSkin, 0, -0.365, 0, 0.028, true);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.39, 0);
      shoulderGroup.add(elbowGroup);
      // Bare forearm + wrist shading band + sculpted hand + thumb + knuckle line
      addBox(elbowGroup, 0.255, 0.32, 0.255, matSkin, 0, -0.15, 0, 0.036, true);
      addBox(elbowGroup, 0.23, 0.05, 0.23, matSkinDark, 0, -0.34, 0, 0.012);
      addBox(elbowGroup, 0.255, 0.22, 0.255, matSkin, 0, -0.435, 0, 0.038, true);
      addBox(elbowGroup, 0.09, 0.13, 0.095, matSkinDark, -side * 0.132, -0.405, 0.085, 0.02, true);
      addBox(elbowGroup, 0.19, 0.028, 0.035, matSkinDark, 0, -0.49, 0.125, 0.008);
      return { shoulderGroup, elbowGroup, shoulderY: 0.78 };
    };

    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.22, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.36, 0.50, 0.38, matPants, 0, -0.25, 0, 0.038, true);
      addBox(hipJoint, 0.058, 0.22, 0.24, matPantsDark, side * 0.185, -0.26, 0, 0.015);
      // Distinct thigh-to-knee joint seam band
      addBox(hipJoint, 0.375, 0.055, 0.395, matPantsDark, 0, -0.465, 0, 0.012);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.50, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.335, 0.42, 0.355, matPants, 0, -0.21, 0, 0.035, true);
      // Folded trouser ankle cuff
      addBox(kneeJoint, 0.37, 0.085, 0.39, matPantsDark, 0, -0.378, 0, 0.018, true);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.42, 0);
      kneeJoint.add(ankleJoint);
      addBox(ankleJoint, 0.34, 0.125, 0.47, matShoeUpper, 0, -0.055, 0.045, 0.028, true);
      addBox(ankleJoint, 0.355, 0.075, 0.12, matErbeaBeige, 0, -0.045, -0.145, 0.015);
      addBox(ankleJoint, 0.348, 0.08, 0.16, matShoeSole, 0, -0.078, 0.24, 0.02);
      // Crisp double sneaker lace bars + tongue
      addBox(ankleJoint, 0.18, 0.028, 0.18, matShoeSole, 0, 0.012, 0.11, 0.008);
      addBox(ankleJoint, 0.20, 0.022, 0.04, matErbeaBeige, 0, 0.026, 0.145, 0.006);
      addBox(ankleJoint, 0.20, 0.022, 0.04, matErbeaBeige, 0, 0.026, 0.08, 0.006);
      addBox(ankleJoint, 0.375, 0.07, 0.54, matShoeSole, 0, -0.145, 0.065, 0.018, true);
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
      targetY: 0,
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

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#edc3a5', 4, 128, maxAniso, 5113, 'skin')), roughness: 0.56, envMapIntensity: 0.65 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xd49f7b, roughness: 0.62, envMapIntensity: 0.55 }));
    const matHijab = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#dfd1bf', 6, 128, maxAniso, 5779, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.016, roughness: 0.88 }));
    const matHijabInner = trackMat(new THREE.MeshStandardMaterial({ color: 0xb09880, roughness: 0.9 }));
    const matHijabFold = trackMat(new THREE.MeshStandardMaterial({ color: 0xc5b29b, roughness: 0.9 }));
    const matCardigan = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#4e7560', 8, 128, maxAniso, 6199, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.02, roughness: 0.82 }));
    const matCardiganDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x304a3b, roughness: 0.86 }));
    const matKnit = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f8f2e8', 4, 128, maxAniso, 6673, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.012, roughness: 0.88 }));
    const matOchre = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#de9f3b', 7, 128, maxAniso, 7127, 'denim')), bumpMap: bumpDenim, bumpScale: 0.016, roughness: 0.66 }));
    const matOchreDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xa26d1c, roughness: 0.76 }));
    const matSkirt = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#5e5048', 7, 128, maxAniso, 8231, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.02, roughness: 0.84 }));
    const matSkirtDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b312c, roughness: 0.9 }));
    const matShoeSole = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f2efe9', 4, 128, maxAniso, 8539, 'rubber')), bumpMap: bumpRubber, bumpScale: 0.016, roughness: 0.44 }));
    const matShoeUpper = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#4e7560', 6, 128, maxAniso, 8821, 'fabric')), roughness: 0.42 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3c2e, roughness: 0.14, metalness: 0.1 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a1c17, roughness: 0.8 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xeb847e, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity, depthWrite: false }));

    // Hips (world y = 1.06)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.06, 0);
    root.add(hipsGroup);

    // Modest A-line waist & hip skirt flare
    addBox(hipsGroup, 0.90, 0.28, 0.52, matSkirt, 0, 0.02, 0, 0.032, true);
    addBox(hipsGroup, 1.00, 0.42, 0.62, matSkirt, 0, -0.06, 0, 0.04, true);
    addBox(hipsGroup, 1.02, 0.065, 0.64, matSkirtDark, 0, -0.25, 0, 0.015, true);
    // Subtle vertical skirt pleat accents front & back
    addBox(hipsGroup, 0.04, 0.36, 0.025, matSkirtDark, -0.22, -0.06, 0.312, 0.006);
    addBox(hipsGroup, 0.04, 0.36, 0.025, matSkirtDark, 0.22, -0.06, 0.312, 0.006);
    addBox(hipsGroup, 0.04, 0.36, 0.025, matSkirtDark, 0, -0.06, -0.312, 0.006);
    // Waist belt + brass clasp
    addBox(hipsGroup, 0.92, 0.075, 0.54, matOchreDark, 0, 0.125, 0, 0.015, true);
    addBox(hipsGroup, 0.13, 0.09, 0.04, matBrass, 0, 0.125, 0.278, 0.01);

    // --- Spine & Torso ---
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.16, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);

    // Modest long sage tunic (covers torso and extends gently past waist)
    addBox(torsoGroup, 0.90, 0.88, 0.52, matCardigan, 0, 0.40, 0, 0.055, true);
    addBox(torsoGroup, 0.94, 0.14, 0.56, matCardiganDark, 0, -0.04, 0, 0.03, true);
    // Subtle cream inner placket + brass buttons
    addBox(torsoGroup, 0.26, 0.78, 0.048, matKnit, 0, 0.40, 0.246, 0.012);
    addBox(torsoGroup, 0.068, 0.76, 0.054, matCardiganDark, 0.155, 0.39, 0.248, 0.01);
    addBox(torsoGroup, 0.068, 0.76, 0.054, matCardiganDark, -0.155, 0.39, 0.248, 0.01);
    for (let i = 0; i < 3; i++) {
      addBox(torsoGroup, 0.05, 0.05, 0.032, matBrass, -0.155, 0.12 + i * 0.18, 0.28, 0.008);
    }
    // Modest tunic front pockets with crisp ochre trim flap
    addBox(torsoGroup, 0.17, 0.14, 0.036, matCardiganDark, -0.29, 0.20, 0.26, 0.008);
    addBox(torsoGroup, 0.17, 0.14, 0.036, matCardiganDark, 0.29, 0.20, 0.26, 0.008);
    addBox(torsoGroup, 0.18, 0.028, 0.04, matOchre, -0.29, 0.262, 0.264, 0.005);
    addBox(torsoGroup, 0.18, 0.028, 0.04, matOchre, 0.29, 0.262, 0.264, 0.005);
    // Back neat pleat detail
    addBox(torsoGroup, 0.30, 0.06, 0.04, matCardiganDark, 0, 0.10, -0.26, 0.01);

    // Hijab shoulder & chest drape (sits smoothly on torso so it stays put when head turns!)
    addBox(torsoGroup, 0.98, 0.22, 0.62, matHijab, 0, 0.80, 0.02, 0.06, true);
    addBox(torsoGroup, 0.80, 0.34, 0.13, matHijab, 0, 0.64, 0.27, 0.05, true);
    addBox(torsoGroup, 0.64, 0.28, 0.11, matHijabFold, 0, 0.46, 0.275, 0.045, true);
    // Subtle brass hijab brooch pin
    addBox(torsoGroup, 0.08, 0.08, 0.04, matBrass, -0.20, 0.65, 0.342, 0.018);
    // Back flowing hijab shawl drape
    addBox(torsoGroup, 0.92, 0.48, 0.18, matHijab, 0, 0.58, -0.27, 0.055, true);
    addBox(torsoGroup, 0.74, 0.24, 0.14, matHijabFold, 0, 0.32, -0.265, 0.04, true);

    // Crossbody ochre satchel strap (under drape on tunic) + mini side bag at hip (+X)
    const strap = addBox(torsoGroup, 0.072, 0.90, 0.54, matOchreDark, 0.05, 0.36, 0, 0.012);
    strap.rotation.z = -0.58;
    const bagGroup = new THREE.Group();
    bagGroup.name = 'Satchel';
    bagGroup.position.set(0.51, -0.02, 0.04);
    torsoGroup.add(bagGroup);
    addBox(bagGroup, 0.18, 0.28, 0.34, matOchre, 0, 0, 0, 0.032, true);
    addBox(bagGroup, 0.20, 0.11, 0.36, matOchreDark, 0, 0.09, 0, 0.024, true);
    addBox(bagGroup, 0.04, 0.07, 0.08, matBrass, 0.098, 0.04, 0, 0.008);

    // --- Neck (fully covered inside hijab fabric) & Head ---
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.85, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.38, 0.21, 0.38, matHijabInner, 0, 0.08, 0, 0.04, true);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.14, 0);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.085, true);

    // Layered neat voxel hijab wrapping head cleanly around face opening
    addBox(headGroup, 1.06, 0.22, 1.00, matHijab, 0, 0.92, -0.02, 0.055, true);
    addBox(headGroup, 0.94, 0.075, 0.14, matHijabInner, 0, 0.815, 0.415, 0.02);
    addBox(headGroup, 1.04, 0.11, 0.18, matHijab, 0, 0.875, 0.435, 0.032, true);
    addBox(headGroup, 0.145, 0.96, 0.96, matHijab, 0.495, 0.46, -0.02, 0.045, true);
    addBox(headGroup, 0.145, 0.96, 0.96, matHijab, -0.495, 0.46, -0.02, 0.045, true);
    addBox(headGroup, 0.095, 0.82, 0.14, matHijabFold, 0.448, 0.42, 0.418, 0.025);
    addBox(headGroup, 0.095, 0.82, 0.14, matHijabFold, -0.448, 0.42, 0.418, 0.025);
    addBox(headGroup, 0.94, 0.16, 0.46, matHijab, 0, -0.02, 0.24, 0.04, true);
    addBox(headGroup, 1.08, 1.00, 0.26, matHijab, 0, 0.48, -0.44, 0.055, true);
    addBox(headGroup, 0.58, 0.40, 0.18, matHijabFold, 0, 0.56, -0.56, 0.06, true);

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    // Long modest sleeves right down to the wrists
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.61, 0.74, 0);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.30, 0.42, 0.32, matCardigan, 0, -0.16, 0, 0.042, true);
      addBox(shoulderGroup, 0.315, 0.055, 0.335, matCardiganDark, 0, -0.325, 0, 0.012);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.36, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.28, 0.33, 0.30, matCardigan, 0, -0.155, 0, 0.036, true);
      addBox(elbowGroup, 0.30, 0.075, 0.32, matCardiganDark, 0, -0.30, 0, 0.015, true);
      addBox(elbowGroup, 0.305, 0.028, 0.325, matOchre, 0, -0.332, 0, 0.008);
      addBox(elbowGroup, 0.23, 0.22, 0.23, matSkin, 0, -0.425, 0, 0.036, true);
      addBox(elbowGroup, 0.082, 0.12, 0.085, matSkinDark, -side * 0.118, -0.395, 0.078, 0.018, true);
      addBox(elbowGroup, 0.17, 0.025, 0.032, matSkinDark, 0, -0.48, 0.112, 0.006);
      return { shoulderGroup, elbowGroup, shoulderY: 0.74 };
    };

    // Full ankle-length modest culottes/trousers matched to skirt (zero bare leg skin!)
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.21, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.38, 0.48, 0.40, matSkirt, 0, -0.24, 0, 0.038, true);
      addBox(hipJoint, 0.392, 0.048, 0.412, matSkirtDark, 0, -0.44, 0, 0.012);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.46, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.37, 0.40, 0.39, matSkirt, 0, -0.20, 0, 0.035, true);
      addBox(kneeJoint, 0.39, 0.07, 0.41, matSkirtDark, 0, -0.37, 0, 0.016, true);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.40, 0);
      kneeJoint.add(ankleJoint);
      addBox(ankleJoint, 0.32, 0.12, 0.44, matShoeUpper, 0, -0.055, 0.04, 0.026, true);
      addBox(ankleJoint, 0.33, 0.065, 0.11, matOchre, 0, -0.045, -0.13, 0.014);
      addBox(ankleJoint, 0.325, 0.075, 0.15, matShoeSole, 0, -0.078, 0.225, 0.02);
      addBox(ankleJoint, 0.17, 0.025, 0.17, matShoeSole, 0, 0.012, 0.10, 0.008);
      addBox(ankleJoint, 0.19, 0.02, 0.036, matKnit, 0, 0.025, 0.128, 0.005);
      addBox(ankleJoint, 0.19, 0.02, 0.036, matKnit, 0, 0.025, 0.072, 0.005);
      addBox(ankleJoint, 0.355, 0.07, 0.51, matShoeSole, 0, -0.145, 0.06, 0.018, true);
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

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e5b48f', 4, 128, maxAniso, 9103, 'skin')), roughness: 0.54, envMapIntensity: 0.65 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9936d, roughness: 0.62, envMapIntensity: 0.55 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#1e1917', 8, 128, maxAniso, 9311, 'hair')), bumpMap: bumpHair, bumpScale: 0.016, roughness: 0.66 }));
    const matHairHi = trackMat(new THREE.MeshStandardMaterial({ color: 0x382f2b, roughness: 0.60 }));
    const matCap = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#284361', 7, 128, maxAniso, 9521, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.018, roughness: 0.78 }));
    const matCoral = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e3624a', 6, 128, maxAniso, 9719, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.015, roughness: 0.76 }));
    const matTee = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#eab040', 7, 128, maxAniso, 9901, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.016, roughness: 0.88 }));
    const matCream = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f8f3ea', 4, 128, maxAniso, 9973, 'fabric')), roughness: 0.88 }));
    const matDenim = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3c6696', 8, 128, maxAniso, 10111, 'denim')), bumpMap: bumpDenim, bumpScale: 0.024, roughness: 0.72 }));
    const matDenimDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x223d5e, roughness: 0.8 }));
    const matBag = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#7db3c4', 7, 128, maxAniso, 10303, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.018, roughness: 0.78 }));
    const matSock = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f6f5f0', 4, 128, maxAniso, 10529, 'fabric')), roughness: 0.88 }));
    const matShoeSole = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f2efe9', 4, 128, maxAniso, 10711, 'rubber')), bumpMap: bumpRubber, bumpScale: 0.016, roughness: 0.44 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.14, metalness: 0.08 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x3d3028, roughness: 0.82 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xe68478, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity + 0.04, depthWrite: false }));

    // Hips (world y = 0.72)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 0.72, 0);
    root.add(hipsGroup);

    // Denim overall shorts waist & hip block
    addBox(hipsGroup, 0.74, 0.22, 0.44, matDenim, 0, 0.04, 0, 0.032, true);
    addBox(hipsGroup, 0.76, 0.055, 0.46, matDenimDark, 0, 0.125, 0, 0.015, true);
    addBox(hipsGroup, 0.20, 0.14, 0.032, matDenimDark, 0.16, 0.03, -0.225, 0.008);
    addBox(hipsGroup, 0.20, 0.14, 0.032, matDenimDark, -0.16, 0.03, -0.225, 0.008);

    // --- Spine & Torso (world y = 0.84) ---
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.12, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);

    // Warm mustard striped kid t-shirt (local y = 0..0.60 -> world 0.84..1.44)
    addBox(torsoGroup, 0.78, 0.60, 0.44, matTee, 0, 0.30, 0, 0.05, true);
    addBox(torsoGroup, 0.80, 0.095, 0.455, matCream, 0, 0.36, 0, 0.018);
    addBox(torsoGroup, 0.80, 0.065, 0.455, matCoral, 0, 0.48, 0, 0.014);
    // Crisp coral t-shirt collar rib
    addBox(torsoGroup, 0.40, 0.048, 0.34, matCoral, 0, 0.598, 0.01, 0.014);
    // Denim overall front bib + pocket + brass buttons + stitch trim
    addBox(torsoGroup, 0.50, 0.40, 0.058, matDenim, 0, 0.21, 0.215, 0.018, true);
    addBox(torsoGroup, 0.515, 0.032, 0.062, matDenimDark, 0, 0.395, 0.216, 0.006);
    addBox(torsoGroup, 0.26, 0.17, 0.036, matDenimDark, 0, 0.19, 0.244, 0.01);
    addBox(torsoGroup, 0.27, 0.025, 0.038, matCream, 0, 0.265, 0.248, 0.005);
    addBox(torsoGroup, 0.06, 0.06, 0.032, matCoral, 0, 0.27, 0.252, 0.012);
    // Shoulder straps (front, top, back)
    addBox(torsoGroup, 0.105, 0.24, 0.052, matDenim, -0.20, 0.49, 0.212, 0.01, true);
    addBox(torsoGroup, 0.105, 0.24, 0.052, matDenim, 0.20, 0.49, 0.212, 0.01, true);
    addBox(torsoGroup, 0.105, 0.048, 0.49, matDenimDark, -0.20, 0.602, 0, 0.01);
    addBox(torsoGroup, 0.105, 0.048, 0.49, matDenimDark, 0.20, 0.602, 0, 0.01);
    addBox(torsoGroup, 0.105, 0.54, 0.048, matDenim, -0.18, 0.31, -0.218, 0.01, true);
    addBox(torsoGroup, 0.105, 0.54, 0.048, matDenim, 0.18, 0.31, -0.218, 0.01, true);
    // Brass dungaree buttons
    addBox(torsoGroup, 0.068, 0.068, 0.034, matBrass, -0.20, 0.375, 0.246, 0.012);
    addBox(torsoGroup, 0.068, 0.068, 0.034, matBrass, 0.20, 0.375, 0.246, 0.012);

    // Mini preschool backpack (sky blue + mustard flap + coral zipper tab)
    const bag = new THREE.Group();
    bag.name = 'MiniBackpack';
    bag.position.set(0, 0.29, -0.32);
    torsoGroup.add(bag);
    addBox(bag, 0.50, 0.44, 0.20, matBag, 0, 0, 0, 0.04, true);
    addBox(bag, 0.52, 0.14, 0.22, matTee, 0, 0.15, -0.008, 0.032, true);
    addBox(bag, 0.36, 0.16, 0.06, matCream, 0, -0.08, -0.115, 0.02, true);
    addBox(bag, 0.08, 0.06, 0.035, matCoral, 0, 0.075, -0.12, 0.01);
    addBox(bag, 0.08, 0.20, 0.13, matDenimDark, 0.265, -0.06, 0, 0.02, true);
    addBox(bag, 0.065, 0.08, 0.065, matCoral, 0.265, 0.06, 0, 0.015);

    // --- Neck & Scaled Child Head (proportionally bigger head = classic 5-year-old!) ---
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.60, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.26, 0.16, 0.26, matSkinDark, 0, 0.06, 0, 0.025, true);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.08, 0);
    headGroup.scale.setScalar(0.88);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.09, true);
    addBox(headGroup, 0.12, 0.22, 0.14, matSkin, 0.50, 0.43, -0.02, 0.03, true);
    addBox(headGroup, 0.045, 0.11, 0.065, matSkinDark, 0.535, 0.43, -0.01, 0.01);
    addBox(headGroup, 0.12, 0.22, 0.14, matSkin, -0.50, 0.43, -0.02, 0.03, true);
    addBox(headGroup, 0.045, 0.11, 0.065, matSkinDark, -0.535, 0.43, -0.01, 0.01);

    // Hair peeking cleanly beneath backwards cap
    addBox(headGroup, 1.03, 0.20, 0.96, matHair, 0, 0.89, -0.02, 0.04, true);
    addBox(headGroup, 0.40, 0.11, 0.15, matHair, -0.18, 0.83, 0.425, 0.024);
    addBox(headGroup, 0.30, 0.10, 0.15, matHairHi, 0.20, 0.845, 0.425, 0.022);
    addBox(headGroup, 0.14, 0.10, 0.13, matHairHi, -0.43, 0.77, 0.40, 0.02);
    addBox(headGroup, 0.98, 0.50, 0.18, matHair, 0, 0.56, -0.42, 0.03, true);
    addBox(headGroup, 0.11, 0.34, 0.50, matHair, 0.47, 0.62, -0.16, 0.02);
    addBox(headGroup, 0.11, 0.34, 0.50, matHair, -0.47, 0.62, -0.16, 0.02);

    // Playful backwards navy & coral baseball cap
    addBox(headGroup, 1.06, 0.24, 1.00, matCap, 0, 0.98, -0.02, 0.065, true);
    addBox(headGroup, 0.16, 0.075, 0.16, matCoral, 0, 1.11, -0.02, 0.022);
    addBox(headGroup, 0.98, 0.07, 0.12, matCoral, 0, 0.895, 0.455, 0.018);
    addBox(headGroup, 0.32, 0.05, 0.04, matCream, 0, 0.895, 0.515, 0.01);
    const brim = addBox(headGroup, 0.78, 0.06, 0.42, matCoral, 0, 0.86, -0.62, 0.02, true);
    brim.rotation.x = 0.09;

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    // Sweet clean toddler face proportions (soft dark almond eyes, fine brows, cute button nose, normal smooth cheeks)
    face.leftEye.eyeGroup.scale.set(1.06, 0.72, 1);
    face.rightEye.eyeGroup.scale.set(1.06, 0.72, 1);
    face.leftEye.eyeGroup.position.y = 0.44;
    face.rightEye.eyeGroup.position.y = 0.44;
    face.leftEye.browGroup.scale.set(0.86, 0.52, 0.8);
    face.rightEye.browGroup.scale.set(0.86, 0.52, 0.8);
    face.leftEye.browGroup.position.y = 0.58;
    face.rightEye.browGroup.position.y = 0.58;
    face.mouthGroup.position.y = 0.215;
    addBox(headGroup, 0.145, 0.088, 0.078, matSkin, 0, 0.34, 0.472, 0.03, false);

    // Short energetic kid arms (short sleeves + forearms + small hands)
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.52, 0.50, 0);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.26, 0.22, 0.28, matTee, 0, -0.09, 0, 0.038, true);
      addBox(shoulderGroup, 0.28, 0.05, 0.30, matCoral, 0, -0.18, 0, 0.012, true);
      addBox(shoulderGroup, 0.21, 0.10, 0.21, matSkin, 0, -0.22, 0, 0.025, true);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.24, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.20, 0.22, 0.20, matSkin, 0, -0.11, 0, 0.028, true);
      addBox(elbowGroup, 0.19, 0.04, 0.19, matSkinDark, 0, -0.20, 0, 0.01);
      addBox(elbowGroup, 0.22, 0.18, 0.22, matSkin, 0, -0.27, 0, 0.034, true);
      addBox(elbowGroup, 0.075, 0.10, 0.08, matSkinDark, -side * 0.112, -0.245, 0.07, 0.016, true);
      addBox(elbowGroup, 0.16, 0.024, 0.03, matSkinDark, 0, -0.32, 0.105, 0.006);
      return { shoulderGroup, elbowGroup, shoulderY: 0.50 };
    };

    // Short legs: denim shorts + bare knees + white socks w/ coral stripe + velcro sneakers
    // Exact grounding: 0.72 - 0.02 - 0.30 - 0.26 - 0.112 - 0.028 = 0.000
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.19, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.30, 0.24, 0.32, matDenim, 0, -0.12, 0, 0.034, true);
      addBox(hipJoint, 0.32, 0.055, 0.34, matDenimDark, 0, -0.22, 0, 0.012, true);
      addBox(hipJoint, 0.245, 0.11, 0.255, matSkin, 0, -0.275, 0, 0.026, true);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.30, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.235, 0.14, 0.245, matSkin, 0, -0.07, 0, 0.026, true);
      addBox(kneeJoint, 0.26, 0.14, 0.27, matSock, 0, -0.19, 0, 0.022, true);
      addBox(kneeJoint, 0.272, 0.034, 0.282, matCoral, 0, -0.145, 0, 0.008);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.26, 0);
      kneeJoint.add(ankleJoint);
      addBox(ankleJoint, 0.28, 0.105, 0.39, matCap, 0, -0.042, 0.04, 0.024, true);
      // Crisp double velcro sneaker straps
      addBox(ankleJoint, 0.298, 0.032, 0.065, matCoral, 0, -0.014, 0.095, 0.008);
      addBox(ankleJoint, 0.298, 0.032, 0.065, matCream, 0, -0.014, 0.015, 0.008);
      addBox(ankleJoint, 0.285, 0.065, 0.13, matShoeSole, 0, -0.06, 0.205, 0.018);
      addBox(ankleJoint, 0.31, 0.056, 0.44, matShoeSole, 0, -0.112, 0.055, 0.016, true);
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
      targetY: 0,
      targetZ: 0.22,
      targetRotY: 0,
    };
  }

  // =========================================================================
  // KARAKTER 4: DEK DUN (anak 8 tahun — agak kurus, sedikit lebih tinggi dari
  // Zezen, baju hijau, celana pendek, rambut punk rapi, sandal hijau terbalik,
  // ekspresi selalu ceria & tidak pernah galau)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildDekDun(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'DekDun';
    scene.add(root);

    const contactShadow = makeContactShadow();

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e8b896', 4, 128, maxAniso, 11113, 'skin')), roughness: 0.54, envMapIntensity: 0.65 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xce906b, roughness: 0.62, envMapIntensity: 0.55 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#1e2329', 8, 128, maxAniso, 11317, 'hair')), bumpMap: bumpHair, bumpScale: 0.018, roughness: 0.62 }));
    const matHairFade = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.74 }));
    const matHairTip = trackMat(new THREE.MeshStandardMaterial({ color: 0x38664b, roughness: 0.56 }));
    const matShirt = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3da358', 8, 128, maxAniso, 11519, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.018, roughness: 0.86 }));
    const matShirtDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e5c30, roughness: 0.88 }));
    const matShirtStripe = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e2f5d3', 4, 128, maxAniso, 11617, 'fabric')), roughness: 0.88 }));
    const matShorts = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3c4857', 8, 128, maxAniso, 11717, 'denim')), bumpMap: bumpDenim, bumpScale: 0.024, roughness: 0.72 }));
    const matShortsDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x222b36, roughness: 0.82 }));
    const matSandalGreen = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#309e50', 6, 128, maxAniso, 11903, 'rubber')), bumpMap: bumpRubber, bumpScale: 0.018, roughness: 0.40 }));
    const matSandalSole = trackMat(new THREE.MeshStandardMaterial({ color: 0x185228, roughness: 0.48 }));
    const matSandalStrap = trackMat(new THREE.MeshStandardMaterial({ color: 0x6ae088, roughness: 0.36 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b2019, roughness: 0.14, metalness: 0.1 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.8 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xf0857c, transparent: true, opacity: 0.38, depthWrite: false }));

    // Hips (world y = 0.88 — taller than Zezen 0.72, shorter than adult Bayu 1.30)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 0.88, 0);
    root.add(hipsGroup);

    // Slim casual shorts waist & hip block
    addBox(hipsGroup, 0.64, 0.22, 0.38, matShorts, 0, 0.04, 0, 0.03, true);
    addBox(hipsGroup, 0.665, 0.055, 0.405, matShortsDark, 0, 0.125, 0, 0.014, true);
    // Drawstring tie in pale lime at front waist
    addBox(hipsGroup, 0.024, 0.11, 0.028, matShirtStripe, -0.04, 0.085, 0.198, 0.006);
    addBox(hipsGroup, 0.024, 0.10, 0.028, matShirtStripe, 0.04, 0.09, 0.198, 0.006);
    addBox(hipsGroup, 0.18, 0.13, 0.03, matShortsDark, -0.15, 0.03, -0.196, 0.008);
    addBox(hipsGroup, 0.18, 0.13, 0.03, matShortsDark, 0.15, 0.03, -0.196, 0.008);
    addBox(hipsGroup, 0.045, 0.08, 0.032, matShirtDark, -0.18, 0.125, 0.198, 0.008);
    addBox(hipsGroup, 0.045, 0.08, 0.032, matShirtDark, 0.18, 0.125, 0.198, 0.008);

    // --- Spine & Slim Torso (world y = 1.00 .. 1.68) ---
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.12, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);

    // Green t-shirt (agak kurus: width 0.68, depth 0.38)
    addBox(torsoGroup, 0.68, 0.68, 0.38, matShirt, 0, 0.34, 0, 0.045, true);
    addBox(torsoGroup, 0.705, 0.058, 0.40, matShirtDark, 0, 0.045, 0, 0.012, true);
    addBox(torsoGroup, 0.37, 0.058, 0.31, matShirtDark, 0, 0.675, 0.01, 0.014, true);
    // Clean pale lime-cream chest stripe, raglan shoulder seams & pocket accent
    addBox(torsoGroup, 0.705, 0.095, 0.402, matShirtStripe, 0, 0.42, 0, 0.016);
    addBox(torsoGroup, 0.705, 0.038, 0.402, matShirtDark, 0, 0.36, 0, 0.008);
    addBox(torsoGroup, 0.14, 0.035, 0.36, matShirtStripe, -0.25, 0.678, 0, 0.008);
    addBox(torsoGroup, 0.14, 0.035, 0.36, matShirtStripe, 0.25, 0.678, 0, 0.008);
    addBox(torsoGroup, 0.155, 0.14, 0.032, matShirtDark, 0.19, 0.47, 0.196, 0.008);
    addBox(torsoGroup, 0.155, 0.032, 0.036, matShirtStripe, 0.19, 0.535, 0.198, 0.006);
    // Subtle back yoke seam on shirt
    addBox(torsoGroup, 0.62, 0.036, 0.03, matShirtDark, 0, 0.56, -0.192, 0.006);

    // --- Neck & Head (world head base y = 1.76, scale 0.84 -> head top 2.55) ---
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.68, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.22, 0.16, 0.22, matSkinDark, 0, 0.06, 0, 0.024, true);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.08, 0);
    headGroup.scale.setScalar(0.84);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.94, 0.94, 0.88, matSkin, 0, 0.47, 0, 0.09, true);
    addBox(headGroup, 0.11, 0.22, 0.14, matSkin, 0.49, 0.44, -0.02, 0.03, true);
    addBox(headGroup, 0.04, 0.11, 0.06, matSkinDark, 0.525, 0.44, -0.01, 0.01);
    addBox(headGroup, 0.11, 0.22, 0.14, matSkin, -0.49, 0.44, -0.02, 0.03, true);
    addBox(headGroup, 0.04, 0.11, 0.06, matSkinDark, -0.525, 0.44, -0.01, 0.01);

    // Neat Punk Hair: clean tapered faded sides + crisp sculpted mohawk crest!
    addBox(headGroup, 0.98, 0.14, 0.92, matHairFade, 0, 0.885, -0.02, 0.035, true);
    addBox(headGroup, 0.075, 0.30, 0.58, matHairFade, 0.465, 0.69, -0.10, 0.018);
    addBox(headGroup, 0.075, 0.30, 0.58, matHairFade, -0.465, 0.69, -0.10, 0.018);
    addBox(headGroup, 0.035, 0.028, 0.40, matSkinDark, 0.492, 0.71, -0.06, 0.005);
    addBox(headGroup, 0.035, 0.028, 0.40, matSkinDark, -0.492, 0.71, -0.06, 0.005);
    addBox(headGroup, 0.92, 0.42, 0.14, matHairFade, 0, 0.64, -0.415, 0.03, true);
    addBox(headGroup, 0.56, 0.22, 0.12, matHair, 0, 0.78, -0.445, 0.024);

    addBox(headGroup, 0.34, 0.14, 0.94, matHair, 0, 0.98, -0.01, 0.038, true);
    const punkSpikes: { z: number; y: number; h: number; w: number; d: number; tilt: number; tip?: boolean }[] = [
      { z: 0.36, y: 1.11, h: 0.24, w: 0.24, d: 0.17, tilt: 0.36, tip: true },
      { z: 0.18, y: 1.15, h: 0.29, w: 0.26, d: 0.18, tilt: 0.24, tip: true },
      { z: -0.01, y: 1.14, h: 0.27, w: 0.25, d: 0.18, tilt: 0.12 },
      { z: -0.20, y: 1.10, h: 0.22, w: 0.23, d: 0.17, tilt: -0.02 },
      { z: -0.37, y: 1.04, h: 0.16, w: 0.20, d: 0.15, tilt: -0.18 },
    ];
    punkSpikes.forEach((sp) => {
      const spikeGroup = new THREE.Group();
      spikeGroup.position.set(0, sp.y - 0.06, sp.z);
      spikeGroup.rotation.x = sp.tilt;
      headGroup.add(spikeGroup);
      addBox(spikeGroup, sp.w, sp.h, sp.d, matHair, 0, 0.06, 0, 0.032, true);
      if (sp.tip) {
        addBox(spikeGroup, sp.w * 0.72, 0.08, sp.d * 0.72, matHairTip, 0, 0.06 + sp.h * 0.42, 0.008, 0.018);
      }
    });
    addBox(headGroup, 0.28, 0.065, 0.12, matHair, 0, 0.90, 0.425, 0.018);

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    // Slim 8-year-old arms (short green sleeves + slim bare forearms + hands)
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.46, 0.57, 0);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.23, 0.23, 0.25, matShirt, 0, -0.09, 0, 0.034, true);
      addBox(shoulderGroup, 0.25, 0.048, 0.27, matShirtDark, 0, -0.19, 0, 0.012, true);
      addBox(shoulderGroup, 0.255, 0.022, 0.274, matShirtStripe, 0, -0.155, 0, 0.006);
      addBox(shoulderGroup, 0.175, 0.14, 0.175, matSkin, 0, -0.25, 0, 0.022, true);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.30, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.165, 0.26, 0.165, matSkin, 0, -0.13, 0, 0.025, true);
      addBox(elbowGroup, 0.16, 0.036, 0.16, matSkinDark, 0, -0.235, 0, 0.009);
      addBox(elbowGroup, 0.19, 0.18, 0.19, matSkin, 0, -0.31, 0, 0.032, true);
      addBox(elbowGroup, 0.065, 0.09, 0.072, matSkinDark, -side * 0.096, -0.285, 0.06, 0.014, true);
      addBox(elbowGroup, 0.14, 0.022, 0.028, matSkinDark, 0, -0.355, 0.092, 0.006);
      return { shoulderGroup, elbowGroup, shoulderY: 0.57 };
    };

    // Slim legs with shorts + bare legs + BACKWARDS GREEN SANDALS (sandal terbalik!)
    // Exact grounding: 0.88 - 0.02 - 0.36 - 0.36 - 0.114 - 0.026 = 0.000
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.175, -0.02, 0);
      hipsGroup.add(hipJoint);
      // Short pants leg with sporty side stripe
      addBox(hipJoint, 0.26, 0.27, 0.28, matShorts, 0, -0.135, 0, 0.032, true);
      addBox(hipJoint, 0.28, 0.055, 0.30, matShortsDark, 0, -0.245, 0, 0.012, true);
      addBox(hipJoint, 0.038, 0.13, 0.16, matShortsDark, side * 0.135, -0.145, 0, 0.008);
      addBox(hipJoint, 0.022, 0.24, 0.042, matShirtStripe, side * 0.134, -0.13, 0.04, 0.005);
      // Slim bare lower thigh
      addBox(hipJoint, 0.195, 0.13, 0.205, matSkin, 0, -0.32, 0, 0.024, true);

      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.36, 0);
      hipJoint.add(kneeJoint);
      // Slim bare shin / calf + subtle knee crease shade
      addBox(kneeJoint, 0.185, 0.36, 0.195, matSkin, 0, -0.18, 0, 0.024, true);
      addBox(kneeJoint, 0.14, 0.045, 0.032, matSkinDark, 0, -0.03, 0.095, 0.008);

      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.36, 0);
      kneeJoint.add(ankleJoint);

      // Bare foot facing forward (+Z) with distinct visible toes
      addBox(ankleJoint, 0.21, 0.09, 0.34, matSkin, 0, -0.045, 0.05, 0.022, true);
      addBox(ankleJoint, 0.195, 0.052, 0.075, matSkinDark, 0, -0.062, 0.23, 0.016);
      addBox(ankleJoint, 0.045, 0.042, 0.055, matSkin, -0.06, -0.065, 0.248, 0.01);
      addBox(ankleJoint, 0.045, 0.042, 0.055, matSkin, 0.0, -0.065, 0.252, 0.01);
      addBox(ankleJoint, 0.045, 0.042, 0.055, matSkin, 0.06, -0.065, 0.246, 0.01);

      // BACKWARDS GREEN SANDAL (sandal jepit hijau dipakai TERBALIK!)
      addBox(ankleJoint, 0.26, 0.052, 0.44, matSandalSole, 0, -0.114, -0.065, 0.014, true);
      addBox(ankleJoint, 0.252, 0.022, 0.425, matSandalGreen, 0, -0.090, -0.065, 0.008);
      addBox(ankleJoint, 0.22, 0.048, 0.08, matSandalGreen, 0, -0.105, -0.265, 0.014, true);
      const strapL = addBox(ankleJoint, 0.048, 0.036, 0.21, matSandalStrap, -0.052, -0.038, -0.135, 0.01, true);
      strapL.rotation.y = 0.46;
      strapL.rotation.x = -0.28;
      const strapR = addBox(ankleJoint, 0.048, 0.036, 0.21, matSandalStrap, 0.052, -0.038, -0.135, 0.01, true);
      strapR.rotation.y = -0.46;
      strapR.rotation.x = -0.28;
      addBox(ankleJoint, 0.042, 0.074, 0.042, matSandalStrap, 0, -0.058, -0.222, 0.01);
      addBox(ankleJoint, 0.242, 0.016, 0.058, matSandalStrap, 0, -0.082, 0.118, 0.004);

      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'dekdun',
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
      faceState: {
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
      },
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
  // KARAKTER 5: OM YEK (paman Zezen — badan gede lebih tinggi & lebar dari Bayu,
  // pakaian oversize ala anak Jaksel, rambut tebal oppa Korea comma-part ganteng)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildOmYek(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Character_OmYek';
    scene.add(root);

    const contactShadow = new THREE.Mesh(
      contactGeo,
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactTex,
          transparent: true,
          opacity: palette0.shadowOpacity,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      ),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.008;
    scene.add(contactShadow);

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e5b493', 4, 128, maxAniso, 15101, 'skin')), roughness: 0.54, envMapIntensity: 0.65 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xce9672, roughness: 0.6 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#1e191c', 7, 128, maxAniso, 15313, 'hair')), bumpMap: bumpHair, bumpScale: 0.015, roughness: 0.58, envMapIntensity: 0.82 }));
    const matHairHi = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#322a30', 6, 128, maxAniso, 15427, 'hair')), bumpMap: bumpHair, bumpScale: 0.012, roughness: 0.54, envMapIntensity: 0.85 }));
    const matOvershirt = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3b3634', 8, 128, maxAniso, 15601, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.012, roughness: 0.86, envMapIntensity: 0.55 }));
    const matOvershirtDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x282423, bumpMap: bumpFabric, bumpScale: 0.01, roughness: 0.9 }));
    const matTee = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f3ede2', 5, 128, maxAniso, 15791, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.008, roughness: 0.84, envMapIntensity: 0.6 }));
    const matCargo = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#b9aa93', 7, 128, maxAniso, 15919, 'denim')), bumpMap: bumpDenim, bumpScale: 0.014, roughness: 0.78, envMapIntensity: 0.58 }));
    const matCargoDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x93846e, bumpMap: bumpDenim, bumpScale: 0.012, roughness: 0.84 }));
    const matTote = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#e8e0d0', 6, 128, maxAniso, 16111, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.01, roughness: 0.88 }));
    const matToteTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4f41, roughness: 0.82 }));
    const matShoeUpper = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f1eee8', 4, 128, maxAniso, 16301, 'rubber')), bumpMap: bumpRubber, bumpScale: 0.008, roughness: 0.44, envMapIntensity: 0.82 }));
    const matShoeAccent = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3634, roughness: 0.52 }));
    const matShoeSole = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3dfd6, bumpMap: bumpRubber, bumpScale: 0.012, roughness: 0.42, envMapIntensity: 0.8 }));
    const matShoeGum = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f6747, roughness: 0.66 }));
    const matSunglass = trackMat(new THREE.MeshStandardMaterial({ color: 0x171416, roughness: 0.14, metalness: 0.35, envMapIntensity: 1.3 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c221d, roughness: 0.14, metalness: 0.1, envMapIntensity: 1.25 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1517, roughness: 0.72 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xe28378, transparent: true, opacity: 0.18, depthWrite: false }));

    // --- Hips (y = 1.24 -> exact grounding math: -0.02 - 0.56 - 0.48 - 0.145 - 0.035 = -1.240) ---
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.24, 0);
    root.add(hipsGroup);
    addBox(hipsGroup, 1.06, 0.26, 0.58, matCargo, 0, 0.04, 0, 0.034);
    addBox(hipsGroup, 1.09, 0.088, 0.61, matOvershirtDark, 0, 0.125, 0, 0.015);
    addBox(hipsGroup, 0.17, 0.105, 0.042, matZipper, 0, 0.125, 0.312, 0.012);
    addBox(hipsGroup, 0.085, 0.055, 0.052, matOvershirtDark, 0, 0.125, 0.315);
    // Back baggy cargo trouser pockets
    addBox(hipsGroup, 0.28, 0.19, 0.036, matCargoDark, -0.25, 0.03, -0.295, 0.008);
    addBox(hipsGroup, 0.28, 0.19, 0.036, matCargoDark, 0.25, 0.03, -0.295, 0.008);

    // --- Spine & Broad Oversized Jaksel Torso ---
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.18, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);

    // Heavyweight cream oversized tee peeking out beneath bottom hem
    addBox(torsoGroup, 1.14, 0.12, 0.62, matTee, 0, -0.025, 0, 0.028);

    // Boxy oversized espresso-charcoal overshirt / work jacket (clearly wider & taller than Bayu)
    addBox(torsoGroup, 1.18, 0.94, 0.64, matOvershirt, 0, 0.47, 0, 0.062);
    addBox(torsoGroup, 1.20, 0.085, 0.66, matOvershirtDark, 0, 0.05, 0, 0.024);

    // Front heavyweight cream inner tee panel + crisp ribbed crewneck collar
    addBox(torsoGroup, 0.36, 0.90, 0.058, matTee, 0, 0.48, 0.302, 0.014);
    addBox(torsoGroup, 0.42, 0.06, 0.066, matTee, 0, 0.90, 0.304, 0.012);
    // Overshirt lapel / open placket + brushed silver snap buttons
    addBox(torsoGroup, 0.085, 0.90, 0.062, matOvershirtDark, 0.215, 0.48, 0.306, 0.01);
    addBox(torsoGroup, 0.085, 0.90, 0.062, matOvershirtDark, -0.215, 0.48, 0.306, 0.01);
    for (let i = 0; i < 3; i++) {
      addBox(torsoGroup, 0.042, 0.042, 0.032, matZipper, -0.215, 0.22 + i * 0.23, 0.338, 0.008);
    }

    // Drop-shoulder yoke seams + back horizontal pleat yoke
    addBox(torsoGroup, 0.22, 0.042, 0.56, matOvershirtDark, -0.45, 0.935, 0, 0.01);
    addBox(torsoGroup, 0.22, 0.042, 0.56, matOvershirtDark, 0.45, 0.935, 0, 0.01);
    addBox(torsoGroup, 1.06, 0.048, 0.038, matOvershirtDark, 0, 0.78, -0.322, 0.008);

    // Oversized boxy chest flap pockets + woven Jaksel streetwear patch
    addBox(torsoGroup, 0.23, 0.20, 0.04, matOvershirtDark, 0.39, 0.62, 0.318, 0.01);
    addBox(torsoGroup, 0.24, 0.055, 0.046, matOvershirt, 0.39, 0.70, 0.322, 0.008);
    addBox(torsoGroup, 0.035, 0.035, 0.025, matZipper, 0.39, 0.685, 0.346, 0.006);
    addBox(torsoGroup, 0.14, 0.06, 0.03, matTee, -0.39, 0.68, 0.324, 0.006);
    // Side lower welt pockets
    addBox(torsoGroup, 0.22, 0.17, 0.036, matOvershirtDark, -0.39, 0.25, 0.318, 0.008);
    addBox(torsoGroup, 0.22, 0.17, 0.036, matOvershirtDark, 0.39, 0.25, 0.318, 0.008);

    // Subtle brushed silver chain necklace on cream tee
    const chainL = addBox(torsoGroup, 0.022, 0.24, 0.022, matZipper, -0.075, 0.76, 0.336, 0.005);
    chainL.rotation.z = 0.42;
    const chainR = addBox(torsoGroup, 0.022, 0.24, 0.022, matZipper, 0.075, 0.76, 0.336, 0.005);
    chainR.rotation.z = -0.42;
    addBox(torsoGroup, 0.06, 0.075, 0.024, matZipper, 0, 0.635, 0.34, 0.006);

    // Classic Jaksel touch: sunglasses tucked neatly onto the collar!
    addBox(torsoGroup, 0.095, 0.075, 0.034, matSunglass, -0.062, 0.855, 0.348, 0.01);
    addBox(torsoGroup, 0.095, 0.075, 0.034, matSunglass, 0.062, 0.855, 0.348, 0.01);
    addBox(torsoGroup, 0.045, 0.02, 0.032, matZipper, 0, 0.87, 0.352, 0.005);

    // Relaxed collar band around neck
    addBox(torsoGroup, 0.68, 0.11, 0.56, matOvershirtDark, 0, 0.935, -0.01, 0.03);

    // Canvas ecru Jaksel tote bag slung casually behind right hip / shoulder
    const toteStrap = addBox(torsoGroup, 0.095, 1.02, 0.66, matToteTrim, 0.05, 0.44, 0, 0.012);
    toteStrap.rotation.z = -0.56;
    const toteGroup = new THREE.Group();
    toteGroup.name = 'CanvasToteBag';
    toteGroup.position.set(0.66, 0.06, -0.08);
    torsoGroup.add(toteGroup);
    addBox(toteGroup, 0.18, 0.44, 0.44, matTote, 0, 0, 0, 0.028);
    addBox(toteGroup, 0.19, 0.12, 0.45, matToteTrim, 0, -0.17, 0, 0.02);
    addBox(toteGroup, 0.02, 0.12, 0.22, matOvershirt, 0.095, 0.02, 0, 0.005);

    // --- Neck & Handsome Head ---
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.96, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.38, 0.21, 0.38, matSkinDark, 0, 0.09, 0, 0.034);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.16, 0);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.98, 0.96, 0.92, matSkin, 0, 0.48, 0, 0.082);
    // Clean sculpted ears
    addBox(headGroup, 0.11, 0.23, 0.14, matSkin, 0.51, 0.44, -0.02, 0.026);
    addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, 0.545, 0.44, -0.01, 0.01);
    addBox(headGroup, 0.11, 0.23, 0.14, matSkin, -0.51, 0.44, -0.02, 0.026);
    addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, -0.545, 0.44, -0.01, 0.01);

    // Thick voluminous Korean Oppa Hair (two-block 6:4 comma-part layered style!)
    // High voluminous rounded crown
    addBox(headGroup, 1.09, 0.27, 1.03, matHair, 0, 0.95, -0.02, 0.065);
    addBox(headGroup, 0.96, 0.18, 0.92, matHairHi, -0.06, 1.07, -0.01, 0.055);
    addBox(headGroup, 0.52, 0.14, 0.58, matHair, -0.22, 1.13, 0.12, 0.042);
    addBox(headGroup, 0.36, 0.13, 0.50, matHairHi, 0.26, 1.11, 0.10, 0.04);

    // Swept 6:4 comma-part bangs framing the forehead handsomely without hiding eyes/brows
    const bangLeft = addBox(headGroup, 0.46, 0.18, 0.21, matHair, -0.26, 0.87, 0.435, 0.04);
    bangLeft.rotation.z = 0.16;
    const commaCurl = addBox(headGroup, 0.20, 0.18, 0.19, matHairHi, -0.10, 0.815, 0.462, 0.036);
    commaCurl.rotation.z = -0.34;
    const bangRight = addBox(headGroup, 0.38, 0.16, 0.20, matHairHi, 0.28, 0.885, 0.432, 0.036);
    bangRight.rotation.z = -0.18;
    const sideFringeL = addBox(headGroup, 0.16, 0.26, 0.18, matHair, -0.455, 0.76, 0.39, 0.03);
    sideFringeL.rotation.z = -0.08;
    const sideFringeR = addBox(headGroup, 0.16, 0.23, 0.18, matHair, 0.455, 0.78, 0.39, 0.03);
    sideFringeR.rotation.z = 0.08;

    // Fluffy thick two-block sides & tapered voluminous back
    addBox(headGroup, 0.15, 0.50, 0.62, matHair, 0.495, 0.68, -0.14, 0.035);
    addBox(headGroup, 0.15, 0.50, 0.62, matHair, -0.495, 0.68, -0.14, 0.035);
    addBox(headGroup, 0.10, 0.24, 0.20, matHairHi, 0.49, 0.58, 0.19, 0.024);
    addBox(headGroup, 0.10, 0.24, 0.20, matHairHi, -0.49, 0.58, 0.19, 0.024);
    addBox(headGroup, 1.07, 0.76, 0.24, matHair, 0, 0.59, -0.43, 0.048);
    addBox(headGroup, 0.94, 0.20, 0.21, matHairHi, 0, 0.20, -0.42, 0.035);

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    // --- Drop-Shoulder Oversized Arms (left wrist wears crisp silver watch!) ---
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.77, 0.82, 0);
      spineGroup.add(shoulderGroup);
      // Wide boxy oversized upper sleeve
      addBox(shoulderGroup, 0.40, 0.46, 0.42, matOvershirt, 0, -0.18, 0, 0.052);
      addBox(shoulderGroup, 0.42, 0.052, 0.44, matOvershirtDark, 0, -0.02, 0, 0.012);
      addBox(shoulderGroup, 0.415, 0.068, 0.435, matOvershirtDark, 0, -0.34, 0, 0.014);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.39, 0);
      shoulderGroup.add(elbowGroup);
      // Relaxed boxy forearm sleeve + rolled cuff
      addBox(elbowGroup, 0.36, 0.34, 0.38, matOvershirt, 0, -0.16, 0, 0.044);
      addBox(elbowGroup, 0.385, 0.088, 0.405, matOvershirtDark, 0, -0.315, 0, 0.018);
      // Wrist & wristwatch on left wrist (side === 1)
      addBox(elbowGroup, 0.245, 0.065, 0.245, matSkinDark, 0, -0.37, 0, 0.012);
      if (side === 1) {
        addBox(elbowGroup, 0.272, 0.048, 0.272, matZipper, 0, -0.375, 0, 0.01);
        addBox(elbowGroup, 0.085, 0.068, 0.05, matOvershirtDark, 0.09, -0.375, 0.125, 0.008);
      }
      // Broad sculpted hands & thumb
      addBox(elbowGroup, 0.285, 0.24, 0.28, matSkin, 0, -0.475, 0, 0.042);
      addBox(elbowGroup, 0.10, 0.14, 0.105, matSkinDark, -side * 0.148, -0.445, 0.092, 0.022);
      addBox(elbowGroup, 0.21, 0.03, 0.038, matSkinDark, 0, -0.535, 0.138, 0.008);
      return { shoulderGroup, elbowGroup, shoulderY: 0.82 };
    };

    // --- Wide-Leg Baggy Khaki Cargo Pants & Chunky Retro Dad Sneakers ---
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.27, -0.02, 0);
      hipsGroup.add(hipJoint);
      // Wide baggy upper thigh + oversized side cargo pocket flap
      addBox(hipJoint, 0.44, 0.56, 0.46, matCargo, 0, -0.28, 0, 0.045);
      addBox(hipJoint, 0.072, 0.25, 0.28, matCargoDark, side * 0.228, -0.28, 0, 0.018);
      addBox(hipJoint, 0.08, 0.06, 0.295, matCargo, side * 0.232, -0.17, 0, 0.012);
      addBox(hipJoint, 0.455, 0.058, 0.475, matCargoDark, 0, -0.52, 0, 0.014);

      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.56, 0);
      hipJoint.add(kneeJoint);
      // Wide relaxed lower trouser leg + cuffed hem
      addBox(kneeJoint, 0.42, 0.48, 0.44, matCargo, 0, -0.24, 0, 0.042);
      addBox(kneeJoint, 0.445, 0.09, 0.465, matCargoDark, 0, -0.432, 0, 0.02);

      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.48, 0);
      kneeJoint.add(ankleJoint);
      // Chunky retro Jaksel dad sneakers (exact ground contact y = -0.145 - 0.035 = -0.180)
      addBox(ankleJoint, 0.39, 0.135, 0.54, matShoeUpper, 0, -0.052, 0.05, 0.032);
      addBox(ankleJoint, 0.405, 0.082, 0.14, matShoeAccent, 0, -0.042, -0.165, 0.018);
      addBox(ankleJoint, 0.395, 0.085, 0.17, matShoeSole, 0, -0.075, 0.275, 0.022);
      addBox(ankleJoint, 0.20, 0.032, 0.20, matShoeAccent, 0, 0.018, 0.125, 0.008);
      addBox(ankleJoint, 0.22, 0.024, 0.044, matTee, 0, 0.034, 0.16, 0.006);
      addBox(ankleJoint, 0.22, 0.024, 0.044, matTee, 0, 0.034, 0.09, 0.006);
      addBox(ankleJoint, 0.43, 0.07, 0.62, matShoeSole, 0, -0.145, 0.068, 0.02);
      addBox(ankleJoint, 0.432, 0.02, 0.60, matShoeGum, 0, -0.17, 0.068, 0.006);
      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'omyek',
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
      faceState: {
        ...EXPRESSION_PRESETS.normal,
        browY: 0.645,
        browRot: 0.06,
        cornerLift: 0.032,
        cornerRot: 0.48,
        blushOpacity: 0.18,
      },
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
  // KARAKTER 6: BUDI (Paman Zezen, adik Bayu, abang Om Yek — Ustad Aceh:
  // kulit sawo matang kecoklatan, kopiah hitam, kemeja koko putih gading,
  // ridak/syal hijau-emas khas kiyai, sarung songket Aceh, tanpa kumis, manis)
  // =========================================================================
  function buildBudi(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Character_Budi';
    scene.add(root);

    const contactShadow = makeContactShadow();

    // Clean black & dark navy blue sarung texture (no plaid/checkered grid)
    const sarungCanvas = document.createElement('canvas');
    sarungCanvas.width = 256;
    sarungCanvas.height = 256;
    const sc = sarungCanvas.getContext('2d');
    if (sc) {
      // Deep dark navy blue base
      sc.fillStyle = '#14233e';
      sc.fillRect(0, 0, 256, 256);
      // Smooth deep black woven bands (non-checkered, calm dignified sarung)
      sc.fillStyle = '#121316';
      sc.fillRect(0, 0, 256, 62);
      sc.fillRect(0, 148, 256, 72);
      // Subtle tonal navy transition strips
      sc.fillStyle = '#1c3054';
      sc.fillRect(0, 62, 256, 12);
      sc.fillRect(0, 136, 256, 12);
      sc.fillRect(0, 220, 256, 10);
      // Very subtle woven horizontal thread sheen
      for (let y = 0; y < 256; y += 4) {
        sc.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
        sc.fillRect(0, y, 256, 2);
      }
    }
    const sarungTex = trackTex(new THREE.CanvasTexture(sarungCanvas));
    sarungTex.colorSpace = THREE.SRGBColorSpace;
    sarungTex.wrapS = THREE.RepeatWrapping;
    sarungTex.wrapT = THREE.RepeatWrapping;
    sarungTex.repeat.set(1, 1);
    sarungTex.anisotropy = maxAniso;

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#b8825a', 4, 128, maxAniso, 17107, 'skin')), roughness: 0.56, envMapIntensity: 0.65 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c6b48, roughness: 0.64, envMapIntensity: 0.55 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#1c1715', 8, 128, maxAniso, 17321, 'hair')), bumpMap: bumpHair, bumpScale: 0.016, roughness: 0.68 }));
    const matKopiah = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#151414', 6, 128, maxAniso, 17519, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.014, roughness: 0.92 }));
    const matKopiahTop = trackMat(new THREE.MeshStandardMaterial({ color: 0x222020, roughness: 0.88 }));
    const matGold = trackMat(new THREE.MeshStandardMaterial({ color: 0xcda145, roughness: 0.44, metalness: 0.52 }));
    const matShirt = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#d8bfa3', 6, 128, maxAniso, 17747, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.016, roughness: 0.82 }));
    const matShirtDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xb99d7e, roughness: 0.88 }));
    const matWatchStrap = trackMat(new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.56, metalness: 0.14 }));
    const matWatchCase = trackMat(new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.28, metalness: 0.58 }));
    const matWatchDial = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2228, roughness: 0.16, metalness: 0.28 }));
    const matWatchMark = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.35, metalness: 0.45 }));
    const matSarung = trackMat(new THREE.MeshStandardMaterial({ map: sarungTex, bumpMap: bumpFabric, bumpScale: 0.02, roughness: 0.82 }));
    const matSandal = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#3a251b', 5, 128, maxAniso, 18121, 'rubber')), roughness: 0.54 }));
    const matSandalSole = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1511, bumpMap: bumpRubber, bumpScale: 0.014, roughness: 0.65 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.14, metalness: 0.08 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.82 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xd67c6a, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity + 0.04, depthWrite: false }));

    // Hips with neat folded Acehnese sarung waistband (world y = 1.10)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.10, 0);
    root.add(hipsGroup);
    addBox(hipsGroup, 0.90, 0.27, 0.52, matSarung, 0, 0.02, 0, 0.036, true);
    // Crisp rolled sarung top fold + gold Aceh trim line
    addBox(hipsGroup, 0.94, 0.095, 0.56, matSarung, 0, 0.115, 0, 0.024, true);
    addBox(hipsGroup, 0.955, 0.028, 0.572, matGold, 0, 0.08, 0, 0.008);
    // Neat front sarung overlap fold pleat
    addBox(hipsGroup, 0.14, 0.26, 0.04, matSarung, 0.06, 0.015, 0.265, 0.01);

    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.16, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);
    // Tailored cream kopi susu kemeja koko / shirt
    addBox(torsoGroup, 0.98, 0.90, 0.54, matShirt, 0, 0.43, 0, 0.052, true);
    // Bottom shirt hem with subtle Aceh gold thread border
    addBox(torsoGroup, 1.00, 0.065, 0.56, matShirtDark, 0, 0.005, 0, 0.018, true);
    addBox(torsoGroup, 1.01, 0.024, 0.568, matGold, 0, -0.012, 0, 0.006);
    // Upright mandarin koko collar + center button placket + gold/pearl buttons
    addBox(torsoGroup, 0.44, 0.085, 0.40, matShirt, 0, 0.89, 0.015, 0.022, true);
    addBox(torsoGroup, 0.455, 0.022, 0.415, matGold, 0, 0.858, 0.015, 0.006);
    addBox(torsoGroup, 0.10, 0.72, 0.026, matShirtDark, 0, 0.50, 0.272, 0.006);
    for (let bi = 0; bi < 4; bi++) {
      addBox(torsoGroup, 0.036, 0.036, 0.022, matGold, 0, 0.78 - bi * 0.16, 0.285, 0.008);
    }
    // Neat chest pocket
    addBox(torsoGroup, 0.18, 0.15, 0.024, matShirtDark, 0.23, 0.54, 0.274, 0.008);
    addBox(torsoGroup, 0.19, 0.02, 0.026, matGold, 0.23, 0.615, 0.278, 0.005);

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.89, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.32, 0.19, 0.32, matSkinDark, 0, 0.08, 0, 0.03, true);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.15, 0);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.94, 0.92, 0.88, matSkin, 0, 0.46, 0, 0.08, true);
    addBox(headGroup, 0.11, 0.21, 0.14, matSkin, 0.49, 0.43, -0.02, 0.025, true);
    addBox(headGroup, 0.04, 0.11, 0.065, matSkinDark, 0.525, 0.43, -0.01, 0.01);
    addBox(headGroup, 0.11, 0.21, 0.14, matSkin, -0.49, 0.43, -0.02, 0.025, true);
    addBox(headGroup, 0.04, 0.11, 0.065, matSkinDark, -0.525, 0.43, -0.01, 0.01);

    // Clean short black hair peeking neatly beneath the kopiah
    addBox(headGroup, 0.96, 0.48, 0.16, matHair, 0, 0.54, -0.405, 0.03, true);
    addBox(headGroup, 0.095, 0.28, 0.44, matHair, 0.455, 0.62, -0.15, 0.02);
    addBox(headGroup, 0.095, 0.28, 0.44, matHair, -0.455, 0.62, -0.15, 0.02);
    addBox(headGroup, 0.065, 0.18, 0.14, matHair, 0.455, 0.56, 0.16, 0.015);
    addBox(headGroup, 0.065, 0.18, 0.14, matHair, -0.455, 0.56, 0.16, 0.015);

    // Classic Indonesian / Acehnese black velvet Kopiah (Songkok / Peci) with subtle gold rim
    addBox(headGroup, 1.01, 0.35, 0.95, matKopiah, 0, 0.975, -0.015, 0.04, true);
    addBox(headGroup, 0.84, 0.032, 0.78, matKopiahTop, 0, 1.15, -0.015, 0.012);
    addBox(headGroup, 1.022, 0.032, 0.962, matGold, 0, 0.818, -0.015, 0.008);

    // Clean-shaven sweet welcoming face (no mustache, no beard)
    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);
    addBox(headGroup, 0.118, 0.088, 0.072, matSkin, 0, 0.365, 0.47, 0.024, false);

    // Tailored long cream kopi susu shirt sleeves with clean folded cuffs + black wristwatch on left wrist
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.65, 0.77, 0);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.32, 0.38, 0.34, matShirt, 0, -0.15, 0, 0.04, true);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.36, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.30, 0.30, 0.32, matShirt, 0, -0.13, 0, 0.036, true);
      addBox(elbowGroup, 0.315, 0.06, 0.335, matShirtDark, 0, -0.285, 0, 0.015, true);
      addBox(elbowGroup, 0.325, 0.018, 0.342, matGold, 0, -0.268, 0, 0.005);
      // Exposed wrist skin peeking below cuff
      addBox(elbowGroup, 0.22, 0.08, 0.22, matSkinDark, 0, -0.335, 0, 0.012);
      // Sleek black wristwatch on left wrist (side === 1)
      if (side === 1) {
        addBox(elbowGroup, 0.258, 0.044, 0.258, matWatchStrap, 0, -0.342, 0, 0.01);
        addBox(elbowGroup, 0.042, 0.074, 0.086, matWatchCase, 0.128, -0.342, 0, 0.009);
        addBox(elbowGroup, 0.012, 0.056, 0.068, matWatchDial, 0.146, -0.342, 0, 0.004);
        addBox(elbowGroup, 0.006, 0.022, 0.006, matWatchMark, 0.153, -0.334, 0.004, 0.001);
        addBox(elbowGroup, 0.006, 0.006, 0.022, matWatchMark, 0.153, -0.342, -0.008, 0.001);
        addBox(elbowGroup, 0.018, 0.02, 0.016, matWatchCase, 0.132, -0.342, 0.048, 0.004);
      }
      // Warm brown sculpted hand + thumb
      addBox(elbowGroup, 0.245, 0.20, 0.245, matSkin, 0, -0.445, 0, 0.038, true);
      addBox(elbowGroup, 0.085, 0.12, 0.09, matSkinDark, -side * 0.125, -0.415, 0.08, 0.02, true);
      addBox(elbowGroup, 0.18, 0.025, 0.032, matSkinDark, 0, -0.495, 0.12, 0.008);
      return { shoulderGroup, elbowGroup, shoulderY: 0.77 };
    };

    // Articulated sarung legs with Aceh gold hem border + bare ankles + dark leather selop sandals
    // Exact grounding: 1.10 - 0.02 - 0.49 - 0.41 - 0.145 - 0.035 = 0.000
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.21, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.41, 0.50, 0.43, matSarung, 0, -0.245, 0, 0.034, true);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.49, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.395, 0.34, 0.415, matSarung, 0, -0.17, 0, 0.03, true);
      // Crisp woven gold Aceh sarung bottom hem border
      addBox(kneeJoint, 0.408, 0.048, 0.428, matGold, 0, -0.32, 0, 0.01);
      // Bare warm brown ankle peeking cleanly below sarung hem
      addBox(kneeJoint, 0.26, 0.095, 0.27, matSkin, 0, -0.375, 0, 0.024, true);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.41, 0);
      kneeJoint.add(ankleJoint);
      // Bare foot base inside classic dark brown leather selop sandal
      addBox(ankleJoint, 0.28, 0.085, 0.41, matSkin, 0, -0.068, 0.045, 0.024, true);
      addBox(ankleJoint, 0.325, 0.065, 0.22, matSandal, 0, -0.058, 0.10, 0.018, true);
      addBox(ankleJoint, 0.335, 0.028, 0.045, matGold, 0, -0.025, 0.08, 0.008);
      addBox(ankleJoint, 0.34, 0.07, 0.50, matSandalSole, 0, -0.145, 0.06, 0.016, true);
      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'budi',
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
  // KARAKTER 7: NEK DIN (Pria tua ramah berkain sarung kotak-kotak,
  // baju singlet putih katun rajut, kacamata klasik, rambut botak tengah
  // dengan rambut uban abu-abu di samping & belakang, kumis tipis rapi,
  // sandal selop kulit cokelat — exact grounding y = 0.000)
  // =========================================================================
  function buildNekDin(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Character_NekDin';
    scene.add(root);

    const contactShadow = makeContactShadow();

    // Classic Indonesian woven plaid sarung (hijau tua, cokelat tanah, krem & hitam)
    const sarungCanvas = document.createElement('canvas');
    sarungCanvas.width = 256;
    sarungCanvas.height = 256;
    const sc = sarungCanvas.getContext('2d');
    if (sc) {
      sc.fillStyle = '#244038';
      sc.fillRect(0, 0, 256, 256);
      // Horizontal plaid bands
      sc.fillStyle = '#182b25';
      sc.fillRect(0, 0, 256, 40);
      sc.fillRect(0, 128, 256, 36);
      sc.fillStyle = '#6c4932';
      sc.fillRect(0, 66, 256, 20);
      sc.fillRect(0, 194, 256, 22);
      sc.fillStyle = '#d4c39b';
      sc.fillRect(0, 44, 256, 6);
      sc.fillRect(0, 92, 256, 4);
      sc.fillRect(0, 168, 256, 6);
      sc.fillRect(0, 222, 256, 4);
      // Vertical plaid bands
      sc.fillStyle = 'rgba(20, 32, 28, 0.55)';
      sc.fillRect(0, 0, 32, 256);
      sc.fillRect(128, 0, 32, 256);
      sc.fillStyle = 'rgba(138, 92, 58, 0.42)';
      sc.fillRect(68, 0, 18, 256);
      sc.fillRect(196, 0, 18, 256);
      sc.fillStyle = 'rgba(222, 208, 172, 0.55)';
      sc.fillRect(38, 0, 4, 256);
      sc.fillRect(164, 0, 4, 256);
      // Subtle woven thread grain
      for (let y = 0; y < 256; y += 4) {
        sc.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
        sc.fillRect(0, y, 256, 2);
      }
    }
    const sarungTex = trackTex(new THREE.CanvasTexture(sarungCanvas));
    sarungTex.colorSpace = THREE.SRGBColorSpace;
    sarungTex.wrapS = THREE.RepeatWrapping;
    sarungTex.wrapT = THREE.RepeatWrapping;
    sarungTex.anisotropy = maxAniso;

    // White ribbed cotton singlet texture
    const singletCanvas = document.createElement('canvas');
    singletCanvas.width = 128;
    singletCanvas.height = 128;
    const sgc = singletCanvas.getContext('2d');
    if (sgc) {
      sgc.fillStyle = '#f2efe8';
      sgc.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 6) {
        sgc.fillStyle = 'rgba(155, 148, 136, 0.16)';
        sgc.fillRect(x, 0, 2, 128);
        sgc.fillStyle = 'rgba(255, 255, 255, 0.25)';
        sgc.fillRect(x + 2, 0, 1, 128);
      }
    }
    const singletTex = trackTex(new THREE.CanvasTexture(singletCanvas));
    singletTex.colorSpace = THREE.SRGBColorSpace;
    singletTex.wrapS = THREE.RepeatWrapping;
    singletTex.wrapT = THREE.RepeatWrapping;
    singletTex.repeat.set(2, 2);
    singletTex.anisotropy = maxAniso;

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#c08f6c', 4, 128, maxAniso, 19121, 'skin')), roughness: 0.62, envMapIntensity: 0.55 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xa27150, roughness: 0.68, envMapIntensity: 0.5 }));
    const matBaldHighlight = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99a78, roughness: 0.48, envMapIntensity: 0.72 }));
    const matHairGray = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#a7abb0', 8, 128, maxAniso, 19333, 'hair')), bumpMap: bumpHair, bumpScale: 0.015, roughness: 0.78 }));
    const matHairDarkGray = trackMat(new THREE.MeshStandardMaterial({ color: 0x62666b, roughness: 0.82 }));
    const matSinglet = trackMat(new THREE.MeshStandardMaterial({ map: singletTex, bumpMap: bumpFabric, bumpScale: 0.016, roughness: 0.86 }));
    const matSingletTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xdfdbd2, roughness: 0.9 }));
    const matSarung = trackMat(new THREE.MeshStandardMaterial({ map: sarungTex, bumpMap: bumpFabric, bumpScale: 0.022, roughness: 0.86 }));
    const matSarungFold = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c312b, roughness: 0.88 }));
    const matGlasses = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b201a, roughness: 0.34, metalness: 0.38 }));
    const matSandal = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#472e21', 5, 128, maxAniso, 19571, 'rubber')), roughness: 0.62 }));
    const matSandalSole = trackMat(new THREE.MeshStandardMaterial({ color: 0x211712, bumpMap: bumpRubber, bumpScale: 0.014, roughness: 0.72 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c2019, roughness: 0.16, metalness: 0.06 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.82 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xd98878, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity, depthWrite: false }));

    // Hips with traditional rolled plaid sarung waistband (world y = 1.04)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.04, 0);
    root.add(hipsGroup);
    addBox(hipsGroup, 0.94, 0.28, 0.56, matSarung, 0, 0.02, 0, 0.04, true);
    // Thick rolled top lip of sarung wrapped around waist
    addBox(hipsGroup, 0.99, 0.11, 0.61, matSarung, 0, 0.125, 0, 0.03, true);
    addBox(hipsGroup, 1.00, 0.025, 0.62, matSarungFold, 0, 0.072, 0, 0.008);
    // Front pleated overlap fold of sarung
    addBox(hipsGroup, 0.18, 0.27, 0.045, matSarung, 0.08, 0.01, 0.285, 0.012);

    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.17, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);
    // Gentle relaxed grandpa torso wearing white ribbed singlet
    addBox(torsoGroup, 0.96, 0.84, 0.56, matSinglet, 0, 0.39, 0.015, 0.056, true);
    // Slight warm belly contour (natural elder silhouette)
    addBox(torsoGroup, 0.88, 0.42, 0.11, matSinglet, 0, 0.22, 0.275, 0.052, true);
    // Bare upper chest scoop inside white singlet U-neck
    addBox(torsoGroup, 0.44, 0.22, 0.04, matSkin, 0, 0.72, 0.278, 0.012);
    // Clean singlet neck trim & shoulder straps wrapping front-to-back
    addBox(torsoGroup, 0.48, 0.038, 0.048, matSingletTrim, 0, 0.61, 0.282, 0.01);
    for (const side of [1, -1] as const) {
      addBox(torsoGroup, 0.19, 0.14, 0.54, matSinglet, side * 0.33, 0.79, 0.015, 0.032, true);
      addBox(torsoGroup, 0.205, 0.032, 0.555, matSingletTrim, side * 0.33, 0.85, 0.015, 0.008);
      // Exposed bare shoulder skin rounding cleanly at arm edges
      addBox(torsoGroup, 0.13, 0.16, 0.34, matSkin, side * 0.49, 0.76, 0.0, 0.034, true);
    }

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.85, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.33, 0.20, 0.33, matSkinDark, 0, 0.07, 0, 0.03, true);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.14, 0);
    neckGroup.add(headGroup);
    // Main elderly head block with slightly warmer shiny crown (botak tengah!)
    addBox(headGroup, 0.94, 0.92, 0.88, matSkin, 0, 0.46, 0, 0.095, true);
    // Subtle smooth rounded bald crown dome on top center (explicit botak tengah!)
    addBox(headGroup, 0.72, 0.08, 0.66, matBaldHighlight, 0, 0.925, 0.02, 0.04, true);
    // Subtle gentle forehead worry/smile lines
    addBox(headGroup, 0.44, 0.014, 0.012, matSkinDark, 0, 0.76, 0.443, 0.003, false);
    addBox(headGroup, 0.34, 0.012, 0.012, matSkinDark, 0, 0.72, 0.443, 0.003, false);

    // Ears
    for (const side of [1, -1] as const) {
      addBox(headGroup, 0.115, 0.22, 0.145, matSkin, side * 0.49, 0.43, -0.02, 0.028, true);
      addBox(headGroup, 0.045, 0.115, 0.068, matSkinDark, side * 0.53, 0.43, -0.01, 0.01);
    }

    // Rambut botak tengah: uban abu-abu hanya di samping kiri/kanan dan belakang!
    addBox(headGroup, 0.96, 0.44, 0.20, matHairGray, 0, 0.54, -0.395, 0.04, true);
    addBox(headGroup, 0.92, 0.14, 0.18, matHairDarkGray, 0, 0.32, -0.39, 0.03, true);
    for (const side of [1, -1] as const) {
      // Side graying hair wreath below bald crown
      addBox(headGroup, 0.115, 0.27, 0.56, matHairGray, side * 0.47, 0.62, -0.11, 0.032, true);
      addBox(headGroup, 0.095, 0.16, 0.24, matHairDarkGray, side * 0.47, 0.51, 0.11, 0.022, true);
      // Soft receding temple tuft near ear front
      addBox(headGroup, 0.075, 0.20, 0.14, matHairGray, side * 0.465, 0.54, 0.21, 0.018, true);
    }

    // Expressive warm grandfather face + neat thin graying mustache + nose
    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);
    addBox(headGroup, 0.135, 0.098, 0.082, matSkin, 0, 0.365, 0.472, 0.028, false);
    // Neat graying mustache sitting cleanly ABOVE mouth (y = 0.295, clear of mouth talking!)
    addBox(headGroup, 0.28, 0.042, 0.032, matHairGray, 0, 0.295, 0.462, 0.012, false);
    addBox(headGroup, 0.09, 0.038, 0.028, matHairDarkGray, 0.13, 0.288, 0.456, 0.01, false);
    addBox(headGroup, 0.09, 0.038, 0.028, matHairDarkGray, -0.13, 0.288, 0.456, 0.01, false);

    // Classic vintage dark tortoise/wire glasses framing eyes cleanly without clipping
    const frameZ = 0.502;
    for (const side of [1, -1] as const) {
      const cx = side * 0.215;
      const cy = 0.475;
      addBox(headGroup, 0.30, 0.026, 0.024, matGlasses, cx, cy + 0.135, frameZ, 0.006, false);
      addBox(headGroup, 0.30, 0.026, 0.024, matGlasses, cx, cy - 0.135, frameZ, 0.006, false);
      addBox(headGroup, 0.026, 0.296, 0.024, matGlasses, cx + side * 0.14, cy, frameZ, 0.006, false);
      addBox(headGroup, 0.026, 0.296, 0.024, matGlasses, cx - side * 0.14, cy, frameZ, 0.006, false);
      // Side temple arm reaching smoothly back to ear
      addBox(headGroup, 0.145, 0.022, 0.022, matGlasses, side * 0.425, cy + 0.035, frameZ - 0.004, 0.004, false);
      addBox(headGroup, 0.022, 0.022, 0.54, matGlasses, side * 0.49, cy + 0.035, 0.23, 0.004, false);
    }
    addBox(headGroup, 0.15, 0.026, 0.024, matGlasses, 0, 0.488, frameZ + 0.004, 0.005, false);

    // Bare arms (matching sleeveless white singlet!)
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.62, 0.72, 0);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.28, 0.34, 0.29, matSkin, 0, -0.14, 0, 0.044, true);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.32, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.255, 0.30, 0.265, matSkin, 0, -0.14, 0, 0.04, true);
      addBox(elbowGroup, 0.23, 0.075, 0.23, matSkinDark, 0, -0.31, 0, 0.015);
      addBox(elbowGroup, 0.24, 0.195, 0.24, matSkin, 0, -0.42, 0, 0.038, true);
      addBox(elbowGroup, 0.082, 0.115, 0.088, matSkinDark, -side * 0.12, -0.39, 0.075, 0.02, true);
      return { shoulderGroup, elbowGroup, shoulderY: 0.72 };
    };

    // Articulated plaid sarung legs + bare ankles + dark brown leather selop sandals
    // Exact grounding: 1.04 - 0.02 - 0.46 - 0.38 - 0.145 - 0.035 = 0.000
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.21, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.43, 0.48, 0.45, matSarung, 0, -0.235, 0, 0.036, true);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.46, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.415, 0.32, 0.435, matSarung, 0, -0.16, 0, 0.032, true);
      addBox(kneeJoint, 0.425, 0.04, 0.445, matSarungFold, 0, -0.30, 0, 0.01);
      // Bare warm skin ankles peeking below sarung hem
      addBox(kneeJoint, 0.255, 0.09, 0.265, matSkin, 0, -0.35, 0, 0.022, true);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.38, 0);
      kneeJoint.add(ankleJoint);
      addBox(ankleJoint, 0.28, 0.082, 0.40, matSkin, 0, -0.068, 0.045, 0.024, true);
      addBox(ankleJoint, 0.325, 0.062, 0.21, matSandal, 0, -0.056, 0.10, 0.018, true);
      addBox(ankleJoint, 0.34, 0.07, 0.50, matSandalSole, 0, -0.145, 0.06, 0.016, true);
      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'nekdin',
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
      faceState: {
        ...EXPRESSION_PRESETS.normal,
        browY: 0.642,
        browRot: 0.05,
        cornerLift: 0.026,
        cornerRot: 0.42,
        blushOpacity: 0.18,
      },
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
  // KARAKTER 8: CEK DAN (Tinggi se-Bayu, jersey bola merah-putih-hitam no 10 RAMADAN)
  // =========================================================================
  function buildCekDan(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Character_CekDan';
    scene.add(root);

    const contactShadow = makeContactShadow();

    // Jersey depan: merah-putih-hitam dengan strip geometris sporty & nomor 10 di dada
    const jerseyFrontCanvas = document.createElement('canvas');
    jerseyFrontCanvas.width = 512;
    jerseyFrontCanvas.height = 512;
    const jfc = jerseyFrontCanvas.getContext('2d');
    if (jfc) {
      jfc.fillStyle = '#c82028';
      jfc.fillRect(0, 0, 512, 512);
      // Panel bahu hitam & garis chevron putih-hitam dinamis
      jfc.fillStyle = '#181a1e';
      jfc.fillRect(0, 0, 512, 86);
      jfc.beginPath();
      jfc.moveTo(0, 320);
      jfc.lineTo(512, 200);
      jfc.lineTo(512, 310);
      jfc.lineTo(0, 430);
      jfc.closePath();
      jfc.fill();
      jfc.fillStyle = '#f5f6f8';
      jfc.beginPath();
      jfc.moveTo(0, 290);
      jfc.lineTo(512, 170);
      jfc.lineTo(512, 212);
      jfc.lineTo(0, 332);
      jfc.closePath();
      jfc.fill();
      // List sisi putih
      jfc.fillStyle = '#f5f6f8';
      jfc.fillRect(0, 0, 24, 512);
      jfc.fillRect(488, 0, 24, 512);
      // Emblem klub kecil di dada kiri (kanan pemirsa)
      jfc.fillStyle = '#181a1e';
      jfc.strokeStyle = '#f5f6f8';
      jfc.lineWidth = 6;
      jfc.beginPath();
      jfc.arc(366, 134, 28, 0, Math.PI * 2);
      jfc.fill();
      jfc.stroke();
      jfc.fillStyle = '#d92832';
      jfc.beginPath();
      jfc.arc(366, 134, 14, 0, Math.PI * 2);
      jfc.fill();
      // Nomor dada 10 tegas
      jfc.textAlign = 'center';
      jfc.textBaseline = 'middle';
      jfc.font = '900 132px "Plus Jakarta Sans", sans-serif';
      jfc.lineWidth = 14;
      jfc.strokeStyle = '#14161a';
      jfc.strokeText('10', 256, 280);
      jfc.fillStyle = '#ffffff';
      jfc.fillText('10', 256, 280);
    }
    const jerseyFrontTex = trackTex(new THREE.CanvasTexture(jerseyFrontCanvas));
    jerseyFrontTex.colorSpace = THREE.SRGBColorSpace;
    jerseyFrontTex.anisotropy = maxAniso;

    // Jersey punggung: merah-putih-hitam + nama RAMADAN + nomor besar 10
    const jerseyBackCanvas = document.createElement('canvas');
    jerseyBackCanvas.width = 512;
    jerseyBackCanvas.height = 512;
    const jbc = jerseyBackCanvas.getContext('2d');
    if (jbc) {
      jbc.fillStyle = '#c82028';
      jbc.fillRect(0, 0, 512, 512);
      jbc.fillStyle = '#181a1e';
      jbc.fillRect(0, 0, 512, 76);
      jbc.fillStyle = '#f5f6f8';
      jbc.fillRect(0, 76, 512, 16);
      // List sisi putih
      jbc.fillRect(0, 0, 24, 512);
      jbc.fillRect(488, 0, 24, 512);
      // Aksen hitam bawah punggung
      jbc.fillStyle = '#181a1e';
      jbc.fillRect(0, 446, 512, 66);
      // Nama punggung RAMADAN
      jbc.textAlign = 'center';
      jbc.textBaseline = 'middle';
      jbc.font = '800 66px "Plus Jakarta Sans", sans-serif';
      jbc.lineWidth = 10;
      jbc.strokeStyle = '#14161a';
      jbc.strokeText('RAMADAN', 256, 152);
      jbc.fillStyle = '#ffffff';
      jbc.fillText('RAMADAN', 256, 152);
      // Nomor punggung besar 10
      jbc.font = '900 220px "Plus Jakarta Sans", sans-serif';
      jbc.lineWidth = 16;
      jbc.strokeStyle = '#14161a';
      jbc.strokeText('10', 256, 316);
      jbc.fillStyle = '#ffffff';
      jbc.fillText('10', 256, 316);
    }
    const jerseyBackTex = trackTex(new THREE.CanvasTexture(jerseyBackCanvas));
    jerseyBackTex.colorSpace = THREE.SRGBColorSpace;
    jerseyBackTex.anisotropy = maxAniso;

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#dfaa86', 4, 128, maxAniso, 21101, 'skin')), roughness: 0.56, envMapIntensity: 0.65 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xc48a65, roughness: 0.62, envMapIntensity: 0.55 }));
    const matHair = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#191a1f', 8, 128, maxAniso, 21317, 'hair')), bumpMap: bumpHair, bumpScale: 0.018, roughness: 0.66 }));
    const matHairHi = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f323b, roughness: 0.62 }));
    const matJerseyRed = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#c82028', 6, 128, maxAniso, 21503, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.015, roughness: 0.78 }));
    const matJerseyBlack = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#1a1c21', 5, 128, maxAniso, 21611, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.014, roughness: 0.82 }));
    const matJerseyWhite = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f4f5f7', 3, 128, maxAniso, 21737, 'fabric')), roughness: 0.82 }));
    const matJerseyFrontPrint = trackMat(new THREE.MeshStandardMaterial({ map: jerseyFrontTex, bumpMap: bumpFabric, bumpScale: 0.01, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const matJerseyBackPrint = trackMat(new THREE.MeshStandardMaterial({ map: jerseyBackTex, bumpMap: bumpFabric, bumpScale: 0.01, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const matWatchWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.32, metalness: 0.08 }));
    const matWatchDial = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b222c, roughness: 0.18, metalness: 0.35 }));
    const matCargo = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#1d1f24', 6, 128, maxAniso, 21911, 'denim')), bumpMap: bumpDenim, bumpScale: 0.022, roughness: 0.80 }));
    const matCargoDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.86 }));
    const matShoeWhite = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#f6f7f9', 3, 128, maxAniso, 22103, 'rubber')), bumpMap: bumpRubber, bumpScale: 0.012, roughness: 0.42 }));
    const matShoeTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9dee5, roughness: 0.48 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.14, metalness: 0.1 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.8 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xe47e73, transparent: true, opacity: EXPRESSION_PRESETS.normal.blushOpacity, depthWrite: false }));

    // Tinggi persis se-Bayu (hipsGroup.y = 1.12)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.12, 0);
    root.add(hipsGroup);
    addBox(hipsGroup, 0.88, 0.24, 0.50, matCargo, 0, 0.04, 0, 0.03, true);
    addBox(hipsGroup, 0.91, 0.085, 0.53, matCargoDark, 0, 0.11, 0, 0.015, true);
    addBox(hipsGroup, 0.14, 0.10, 0.04, matShoeTrim, 0, 0.11, 0.275, 0.01);
    addBox(hipsGroup, 0.07, 0.055, 0.05, matCargoDark, 0, 0.11, 0.278);
    // Back pockets celana kargo hitam
    addBox(hipsGroup, 0.22, 0.14, 0.032, matCargoDark, -0.21, 0.035, -0.254, 0.008);
    addBox(hipsGroup, 0.22, 0.14, 0.032, matCargoDark, 0.21, 0.035, -0.254, 0.008);

    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.16, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);
    // Jersey bola atletis merah-putih-hitam
    addBox(torsoGroup, 1.00, 0.90, 0.56, matJerseyRed, 0, 0.44, 0, 0.055, true);
    // Panel bahu hitam + list putih
    addBox(torsoGroup, 1.01, 0.15, 0.575, matJerseyBlack, 0, 0.82, 0, 0.035, true);
    addBox(torsoGroup, 1.015, 0.042, 0.582, matJerseyWhite, 0, 0.735, 0, 0.012);
    // Kelim bawah jersey hitam-putih
    addBox(torsoGroup, 1.015, 0.068, 0.578, matJerseyBlack, 0, 0.02, 0, 0.018, true);
    // Kerah V/crew sporty hitam-putih-merah
    addBox(torsoGroup, 0.44, 0.075, 0.40, matJerseyBlack, 0, 0.895, 0.02, 0.022, true);
    addBox(torsoGroup, 0.36, 0.035, 0.34, matJerseyWhite, 0, 0.915, 0.03, 0.012);

    // Panel grafis depan (merah-putih-hitam + nomor 10)
    const frontGeo = trackGeo(new THREE.PlaneGeometry(0.90, 0.82));
    const frontMesh = new THREE.Mesh(frontGeo, matJerseyFrontPrint);
    frontMesh.position.set(0, 0.445, 0.283);
    frontMesh.castShadow = false;
    frontMesh.receiveShadow = true;
    torsoGroup.add(frontMesh);

    // Panel grafis belakang (RAMADAN + 10 besar)
    const backGeo = trackGeo(new THREE.PlaneGeometry(0.90, 0.82));
    const backMesh = new THREE.Mesh(backGeo, matJerseyBackPrint);
    backMesh.position.set(0, 0.445, -0.283);
    backMesh.rotation.y = Math.PI;
    backMesh.castShadow = false;
    backMesh.receiveShadow = true;
    torsoGroup.add(backMesh);

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.89, 0);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.34, 0.20, 0.34, matSkinDark, 0, 0.08, 0, 0.03, true);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.15, 0);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.96, 0.94, 0.90, matSkin, 0, 0.47, 0, 0.08, true);
    addBox(headGroup, 0.11, 0.22, 0.14, matSkin, 0.50, 0.43, -0.02, 0.025, true);
    addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, 0.535, 0.43, -0.01, 0.01);
    addBox(headGroup, 0.11, 0.22, 0.14, matSkin, -0.50, 0.43, -0.02, 0.025, true);
    addBox(headGroup, 0.04, 0.12, 0.07, matSkinDark, -0.535, 0.43, -0.01, 0.01);

    // Rambut cepak mekar: samping & belakang pendek rapi (cepak), atas mengembang mekar bervolume
    addBox(headGroup, 1.06, 0.22, 0.96, matHair, 0, 0.94, -0.01, 0.045, true);
    // Mahkota mekar melebar & bertekstur di atas kepala
    addBox(headGroup, 1.12, 0.17, 0.88, matHair, 0, 1.05, -0.02, 0.04, true);
    addBox(headGroup, 0.92, 0.13, 0.72, matHairHi, 0, 1.13, -0.01, 0.035, true);
    addBox(headGroup, 0.36, 0.10, 0.34, matHairHi, -0.24, 1.15, 0.12, 0.025);
    addBox(headGroup, 0.36, 0.10, 0.34, matHair, 0.24, 1.15, 0.08, 0.025);
    // Poni cepak pendek mekar di dahi (aman tidak menutupi alis/mata)
    addBox(headGroup, 0.88, 0.11, 0.16, matHair, 0, 0.87, 0.42, 0.022);
    // Sisi cepak pendek tipis dekat telinga & tengkuk
    addBox(headGroup, 0.98, 0.50, 0.14, matHair, 0, 0.64, -0.43, 0.03, true);
    addBox(headGroup, 0.075, 0.28, 0.48, matHair, 0.47, 0.70, -0.16, 0.018);
    addBox(headGroup, 0.075, 0.28, 0.48, matHair, -0.47, 0.70, -0.16, 0.018);

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);

    // Lengan jersey bola merah-putih-hitam + jam tangan putih di pergelangan kiri
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.67, 0.78, 0);
      spineGroup.add(shoulderGroup);
      // Lengan jersey hitam-merah + ban ujung putih-hitam
      addBox(shoulderGroup, 0.33, 0.33, 0.35, matJerseyBlack, 0, -0.12, 0, 0.042, true);
      addBox(shoulderGroup, 0.34, 0.16, 0.36, matJerseyRed, 0, -0.22, 0, 0.035, true);
      addBox(shoulderGroup, 0.348, 0.045, 0.368, matJerseyWhite, 0, -0.30, 0, 0.012);
      addBox(shoulderGroup, 0.265, 0.11, 0.265, matSkin, 0, -0.365, 0, 0.028, true);

      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.39, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.255, 0.32, 0.255, matSkin, 0, -0.15, 0, 0.036, true);
      // Jam tangan putih di pergelangan tangan kiri (side === 1)
      if (side === 1) {
        addBox(elbowGroup, 0.278, 0.068, 0.278, matWatchWhite, 0, -0.305, 0, 0.014, true);
        addBox(elbowGroup, 0.045, 0.11, 0.115, matWatchWhite, 0.145, -0.305, 0, 0.012, true);
        addBox(elbowGroup, 0.022, 0.082, 0.088, matWatchDial, 0.162, -0.305, 0, 0.005, false);
        addBox(elbowGroup, 0.025, 0.024, 0.024, matWatchWhite, 0.152, -0.305, 0.065, 0.004, false);
      } else {
        addBox(elbowGroup, 0.23, 0.05, 0.23, matSkinDark, 0, -0.34, 0, 0.012);
      }
      addBox(elbowGroup, 0.255, 0.22, 0.255, matSkin, 0, -0.435, 0, 0.038, true);
      addBox(elbowGroup, 0.09, 0.13, 0.095, matSkinDark, -side * 0.132, -0.405, 0.085, 0.02, true);
      addBox(elbowGroup, 0.19, 0.028, 0.035, matSkinDark, 0, -0.49, 0.125, 0.008);
      return { shoulderGroup, elbowGroup, shoulderY: 0.78 };
    };

    // Celana kargo hitam dengan kantong samping + sepatu putih bersih (grounding y = 0.000)
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.22, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.37, 0.50, 0.39, matCargo, 0, -0.25, 0, 0.038, true);
      // Kantong kargo besar di sisi paha kiri & kanan + tutup flap kantong
      addBox(hipJoint, 0.085, 0.24, 0.27, matCargo, side * 0.195, -0.27, 0, 0.018, true);
      addBox(hipJoint, 0.092, 0.055, 0.28, matCargoDark, side * 0.198, -0.17, 0, 0.01);
      addBox(hipJoint, 0.38, 0.05, 0.40, matCargoDark, 0, -0.465, 0, 0.012);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.50, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.345, 0.42, 0.365, matCargo, 0, -0.21, 0, 0.035, true);
      // Ujung celana kargo hitam di atas sepatu
      addBox(kneeJoint, 0.365, 0.075, 0.385, matCargoDark, 0, -0.378, 0, 0.016, true);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.42, 0);
      kneeJoint.add(ankleJoint);
      // Sepatu putih bersih
      addBox(ankleJoint, 0.34, 0.125, 0.47, matShoeWhite, 0, -0.055, 0.045, 0.028, true);
      addBox(ankleJoint, 0.355, 0.075, 0.12, matShoeTrim, 0, -0.045, -0.145, 0.015);
      addBox(ankleJoint, 0.348, 0.08, 0.16, matShoeWhite, 0, -0.078, 0.24, 0.02);
      addBox(ankleJoint, 0.18, 0.028, 0.18, matShoeWhite, 0, 0.012, 0.11, 0.008);
      addBox(ankleJoint, 0.20, 0.022, 0.04, matShoeTrim, 0, 0.026, 0.145, 0.006);
      addBox(ankleJoint, 0.20, 0.022, 0.04, matShoeTrim, 0, 0.026, 0.08, 0.006);
      addBox(ankleJoint, 0.375, 0.07, 0.54, matShoeWhite, 0, -0.145, 0.065, 0.018, true);
      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'cekdan',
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
  // KARAKTER 9: WA LIMAH (nenek paruh baya perempuan agak bungkuk, berkacamata,
  // kebaya maroon, selendang krem, kain batik sogan, rambut uban bersanggul)
  // Grounded flush at y = 0.000
  // =========================================================================
  function buildWaLimah(): CharacterRig {
    const root = new THREE.Group();
    root.name = 'Character_WaLimah';
    scene.add(root);

    const contactShadow = makeContactShadow();

    // Batik sogan tradisional coklat-emas untuk kain jarik panjang
    const batikCanvas = document.createElement('canvas');
    batikCanvas.width = 256;
    batikCanvas.height = 256;
    const btc = batikCanvas.getContext('2d');
    if (btc) {
      btc.fillStyle = '#462b1f';
      btc.fillRect(0, 0, 256, 256);
      // Garis diagonal parang lembut
      btc.strokeStyle = 'rgba(196, 148, 86, 0.28)';
      btc.lineWidth = 6;
      for (let i = -256; i < 512; i += 32) {
        btc.beginPath();
        btc.moveTo(i, 0);
        btc.lineTo(i + 256, 256);
        btc.stroke();
      }
      // Motif ceplok bunga & titik cecek batik
      for (let y = 16; y < 256; y += 32) {
        for (let x = 16; x < 256; x += 32) {
          btc.fillStyle = '#2a1810';
          btc.beginPath();
          btc.arc(x, y, 8, 0, Math.PI * 2);
          btc.fill();
          btc.fillStyle = '#c89b5e';
          btc.beginPath();
          btc.arc(x, y, 3.2, 0, Math.PI * 2);
          btc.fill();
          btc.fillStyle = 'rgba(230, 198, 142, 0.55)';
          for (let a = 0; a < 4; a++) {
            const ang = (a * Math.PI) / 2;
            btc.fillRect(x + Math.cos(ang) * 7 - 1.5, y + Math.sin(ang) * 7 - 1.5, 3, 3);
          }
        }
      }
    }
    const batikTex = trackTex(new THREE.CanvasTexture(batikCanvas));
    batikTex.colorSpace = THREE.SRGBColorSpace;
    batikTex.wrapS = THREE.RepeatWrapping;
    batikTex.wrapT = THREE.RepeatWrapping;
    batikTex.anisotropy = maxAniso;

    const matSkin = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#c89775', 4, 128, maxAniso, 23101, 'skin')), roughness: 0.60, envMapIntensity: 0.56 }));
    const matSkinDark = trackMat(new THREE.MeshStandardMaterial({ color: 0xaa7856, roughness: 0.66, envMapIntensity: 0.5 }));
    const matHairGray = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#9ea3a9', 8, 128, maxAniso, 23311, 'hair')), bumpMap: bumpHair, bumpScale: 0.015, roughness: 0.76 }));
    const matHairDarkGray = trackMat(new THREE.MeshStandardMaterial({ color: 0x676c74, roughness: 0.80 }));
    const matKebaya = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#7f3540', 7, 128, maxAniso, 23503, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.016, roughness: 0.84 }));
    const matKebayaDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c232c, roughness: 0.88 }));
    const matLace = trackMat(new THREE.MeshStandardMaterial({ color: 0xede1ce, roughness: 0.86 }));
    const matShawl = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#d9c29c', 6, 128, maxAniso, 23719, 'fabric')), bumpMap: bumpFabric, bumpScale: 0.014, roughness: 0.86 }));
    const matShawlTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xb99d72, roughness: 0.88 }));
    const matBatik = trackMat(new THREE.MeshStandardMaterial({ map: batikTex, bumpMap: bumpFabric, bumpScale: 0.018, roughness: 0.85 }));
    const matBatikDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x2e1b13, roughness: 0.88 }));
    const matGlasses = trackMat(new THREE.MeshStandardMaterial({ color: 0x422b1f, roughness: 0.32, metalness: 0.42 }));
    const matSandal = trackMat(new THREE.MeshStandardMaterial({ map: trackTex(createVoxelFabricTexture('#472c21', 5, 128, maxAniso, 23909, 'rubber')), roughness: 0.60 }));
    const matSandalSole = trackMat(new THREE.MeshStandardMaterial({ color: 0x241711, bumpMap: bumpRubber, bumpScale: 0.014, roughness: 0.72 }));
    const matIris = trackMat(new THREE.MeshStandardMaterial({ color: 0x36241b, roughness: 0.16, metalness: 0.08 }));
    const matBrow = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f949a, roughness: 0.82 }));
    const matBlush = trackMat(new THREE.MeshBasicMaterial({ color: 0xdf8278, transparent: true, opacity: 0.24, depthWrite: false }));

    // Pinggul (y = 1.01 -> grounding: 1.01 - 0.02 - 0.45 - 0.36 - 0.145 - 0.035 = 0.000)
    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 1.01, 0);
    root.add(hipsGroup);
    addBox(hipsGroup, 0.94, 0.26, 0.56, matBatik, 0, 0.02, 0, 0.038, true);
    addBox(hipsGroup, 0.98, 0.10, 0.59, matKebayaDark, 0, 0.11, 0, 0.025, true);
    // Wiru / lipatan depan kain batik
    addBox(hipsGroup, 0.19, 0.26, 0.045, matBatikDark, 0.05, 0.0, 0.285, 0.012);

    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.15, 0);
    hipsGroup.add(spineGroup);

    const torsoGroup = new THREE.Group();
    spineGroup.add(torsoGroup);
    // Kebaya nenek paruh baya + kontur punggung agak membungkuk alami
    addBox(torsoGroup, 0.92, 0.80, 0.52, matKebaya, 0, 0.39, 0.02, 0.054, true);
    // Punggung atas sedikit membulat (memperkuat postur agak bungkuk)
    addBox(torsoGroup, 0.84, 0.36, 0.15, matKebaya, 0, 0.57, -0.225, 0.055, true);
    // Bawah kebaya melebar lembut (kutubaru / peplum kebaya)
    addBox(torsoGroup, 0.98, 0.16, 0.58, matKebaya, 0, 0.01, 0.02, 0.035, true);
    addBox(torsoGroup, 0.99, 0.035, 0.59, matLace, 0, -0.06, 0.02, 0.008);
    // Bef / panel renda krem kebaya kutubaru + bros emas
    addBox(torsoGroup, 0.24, 0.68, 0.048, matLace, 0, 0.41, 0.274, 0.014);
    addBox(torsoGroup, 0.06, 0.66, 0.052, matKebayaDark, 0.145, 0.40, 0.274, 0.01);
    addBox(torsoGroup, 0.06, 0.66, 0.052, matKebayaDark, -0.145, 0.40, 0.274, 0.01);
    for (let i = 0; i < 3; i++) {
      addBox(torsoGroup, 0.052, 0.052, 0.03, matBrass, 0, 0.26 + i * 0.16, 0.30, 0.01);
    }
    // Kerah kebaya rapi mengelilingi leher
    addBox(torsoGroup, 0.48, 0.075, 0.38, matKebayaDark, 0, 0.78, 0.03, 0.02);

    // Selendang krem lembut tersampir di bahu kiri ke samping pinggang
    addBox(torsoGroup, 0.21, 0.10, 0.58, matShawl, 0.33, 0.79, 0.01, 0.026, true);
    const shawlFront = addBox(torsoGroup, 0.17, 0.64, 0.05, matShawl, 0.28, 0.44, 0.295, 0.016, true);
    shawlFront.rotation.z = -0.16;
    const shawlBack = addBox(torsoGroup, 0.19, 0.54, 0.06, matShawl, 0.27, 0.48, -0.28, 0.016, true);
    shawlBack.rotation.z = -0.12;
    addBox(torsoGroup, 0.17, 0.05, 0.055, matShawlTrim, 0.33, 0.12, 0.298, 0.008);

    // Leher condong sedikit ke depan mengikuti bungkuk halus
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.81, 0.05);
    spineGroup.add(neckGroup);
    addBox(neckGroup, 0.31, 0.19, 0.31, matSkinDark, 0, 0.07, 0, 0.03, true);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.13, 0.02);
    neckGroup.add(headGroup);
    addBox(headGroup, 0.92, 0.90, 0.86, matSkin, 0, 0.45, 0, 0.09, true);
    // Kerut dahi halus & garis pipi nenek ramah
    addBox(headGroup, 0.40, 0.012, 0.012, matSkinDark, 0, 0.74, 0.433, 0.003, false);
    addBox(headGroup, 0.30, 0.011, 0.012, matSkinDark, 0, 0.70, 0.433, 0.003, false);

    // Telinga & anting mutiara kecil sederhana
    for (const side of [1, -1] as const) {
      addBox(headGroup, 0.11, 0.21, 0.14, matSkin, side * 0.48, 0.42, -0.02, 0.026, true);
      addBox(headGroup, 0.04, 0.11, 0.065, matSkinDark, side * 0.515, 0.42, -0.01, 0.01);
      addBox(headGroup, 0.042, 0.042, 0.042, matLace, side * 0.485, 0.30, 0.01, 0.012);
    }

    // Rambut uban abu-abu nenek disisir rapi ke belakang + konde/sanggul tradisional
    addBox(headGroup, 0.98, 0.21, 0.92, matHairGray, 0, 0.89, -0.03, 0.055, true);
    addBox(headGroup, 0.45, 0.11, 0.22, matHairGray, -0.24, 0.835, 0.34, 0.032, true);
    addBox(headGroup, 0.45, 0.11, 0.22, matHairDarkGray, 0.24, 0.835, 0.34, 0.032, true);
    // Sisi rambut uban di atas telinga
    addBox(headGroup, 0.11, 0.44, 0.62, matHairGray, 0.46, 0.63, -0.10, 0.032, true);
    addBox(headGroup, 0.11, 0.44, 0.62, matHairGray, -0.46, 0.63, -0.10, 0.032, true);
    addBox(headGroup, 0.08, 0.22, 0.18, matHairDarkGray, 0.455, 0.56, 0.19, 0.02, true);
    addBox(headGroup, 0.08, 0.22, 0.18, matHairDarkGray, -0.455, 0.56, 0.19, 0.02, true);
    // Rambut belakang & konde sanggul bulat di belakang kepala
    addBox(headGroup, 0.96, 0.68, 0.22, matHairGray, 0, 0.55, -0.40, 0.045, true);
    addBox(headGroup, 0.44, 0.38, 0.26, matHairDarkGray, 0, 0.46, -0.52, 0.085, true);
    addBox(headGroup, 0.32, 0.28, 0.16, matHairGray, 0, 0.47, -0.60, 0.06, true);
    // Tusuk konde emas kecil di sanggul
    const pin = addBox(headGroup, 0.46, 0.024, 0.024, matBrass, 0, 0.54, -0.55, 0.006);
    pin.rotation.z = 0.32;

    const face = buildFace(headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush);
    addBox(headGroup, 0.125, 0.09, 0.075, matSkin, 0, 0.365, 0.468, 0.025, false);

    // Kacamata nenek klasik bingkai cokelat-emas hangat (aman di depan mata, tidak menabrak kelopak)
    const frameZ = 0.502;
    for (const side of [1, -1] as const) {
      const cx = side * 0.215;
      const cy = 0.475;
      addBox(headGroup, 0.295, 0.026, 0.024, matGlasses, cx, cy + 0.132, frameZ, 0.007, false);
      addBox(headGroup, 0.295, 0.026, 0.024, matGlasses, cx, cy - 0.132, frameZ, 0.007, false);
      addBox(headGroup, 0.026, 0.288, 0.024, matGlasses, cx + side * 0.136, cy, frameZ, 0.007, false);
      addBox(headGroup, 0.026, 0.288, 0.024, matGlasses, cx - side * 0.136, cy, frameZ, 0.007, false);
      addBox(headGroup, 0.135, 0.022, 0.022, matGlasses, side * 0.415, cy + 0.032, frameZ - 0.004, 0.004, false);
      addBox(headGroup, 0.022, 0.022, 0.52, matGlasses, side * 0.48, cy + 0.032, 0.23, 0.004, false);
    }
    addBox(headGroup, 0.145, 0.026, 0.024, matBrass, 0, 0.488, frameZ + 0.004, 0.005, false);

    // Lengan kebaya 3/4 + pergelangan kulit hangat & gelang emas tipis
    const buildArm = (side: 1 | -1): ArmRig => {
      const shoulderGroup = new THREE.Group();
      shoulderGroup.position.set(side * 0.59, 0.69, 0.02);
      spineGroup.add(shoulderGroup);
      addBox(shoulderGroup, 0.29, 0.36, 0.31, matKebaya, 0, -0.15, 0, 0.042, true);
      const elbowGroup = new THREE.Group();
      elbowGroup.position.set(0, -0.32, 0);
      shoulderGroup.add(elbowGroup);
      addBox(elbowGroup, 0.265, 0.24, 0.28, matKebaya, 0, -0.11, 0, 0.034, true);
      addBox(elbowGroup, 0.278, 0.045, 0.292, matLace, 0, -0.22, 0, 0.01);
      addBox(elbowGroup, 0.215, 0.10, 0.215, matSkin, 0, -0.285, 0, 0.022, true);
      if (side === -1) {
        addBox(elbowGroup, 0.235, 0.032, 0.235, matBrass, 0, -0.315, 0, 0.008);
      }
      addBox(elbowGroup, 0.225, 0.19, 0.225, matSkin, 0, -0.40, 0, 0.036, true);
      addBox(elbowGroup, 0.078, 0.11, 0.082, matSkinDark, -side * 0.115, -0.375, 0.072, 0.018, true);
      return { shoulderGroup, elbowGroup, shoulderY: 0.69 };
    };

    // Kaki kain batik panjang + selop ibu-ibu (grounding exact y = 0.000)
    const buildLeg = (side: 1 | -1): LegRig => {
      const hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.20, -0.02, 0);
      hipsGroup.add(hipJoint);
      addBox(hipJoint, 0.41, 0.47, 0.43, matBatik, 0, -0.23, 0, 0.036, true);
      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.45, 0);
      hipJoint.add(kneeJoint);
      addBox(kneeJoint, 0.40, 0.30, 0.42, matBatik, 0, -0.15, 0, 0.032, true);
      addBox(kneeJoint, 0.41, 0.038, 0.43, matBatikDark, 0, -0.28, 0, 0.01);
      addBox(kneeJoint, 0.245, 0.085, 0.255, matSkin, 0, -0.33, 0, 0.022, true);
      const ankleJoint = new THREE.Group();
      ankleJoint.position.set(0, -0.36, 0);
      kneeJoint.add(ankleJoint);
      addBox(ankleJoint, 0.27, 0.08, 0.39, matSkin, 0, -0.068, 0.045, 0.024, true);
      addBox(ankleJoint, 0.315, 0.06, 0.21, matSandal, 0, -0.056, 0.10, 0.018, true);
      addBox(ankleJoint, 0.33, 0.07, 0.48, matSandalSole, 0, -0.145, 0.06, 0.016, true);
      return { hipJoint, kneeJoint, ankleJoint };
    };

    return {
      id: 'walimah',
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
      faceState: {
        ...EXPRESSION_PRESETS.normal,
        browY: 0.642,
        browRot: 0.05,
        cornerLift: 0.028,
        cornerRot: 0.45,
        blushOpacity: 0.24,
      },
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
  const horrorGroup = buildHorrorGroup(scene, contactTex, maxAniso, palette0.shadowOpacity);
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

  syncEnvironmentLayout(initialEnvironment, false);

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
        ? Math.PI * 0.922
        : Math.PI * 0.5;
  let targetCycleAngle = currentCycleAngle;
  let currentBuildingGlow = timePalette0.buildingGlow;
  let currentNightFactor = currentTimeOfDay === 'malam' ? 1 : currentTimeOfDay === 'sore' ? 0.35 : 0;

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
  const _sunDir = new THREE.Vector3();

  const updateThemeColors = (dt: number) => {
    if (autoCycle) {
      currentCycleAngle = (currentCycleAngle + dt * ((Math.PI * 2) / 80.0)) % (Math.PI * 2);
    } else {
      let diff = targetCycleAngle - currentCycleAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      currentCycleAngle += diff * (1 - Math.exp(-4.5 * dt));
    }

    const orbitR = 395.0;
    const sx = Math.cos(currentCycleAngle) * orbitR;
    const sy = Math.sin(currentCycleAngle) * orbitR;
    const sz =
      Math.sin(currentCycleAngle) * (orbitR * 0.28) +
      Math.cos(currentCycleAngle) * (orbitR * 0.15);
    _sunDir.set(sx, sy, sz).normalize();

    const sunDominant = sy >= -12.0;
    const celX = sunDominant ? sx : -sx;
    const celY = Math.max(sunDominant ? sy : -sy, 14.0);
    const celZ = sunDominant ? sz : -sz;
    _celDir.set(celX, celY, celZ).normalize();

    const shadowDist = currentShadowMode === 'medium' ? 52.0 : 12.5;
    keyLight.position.copy(keyLight.target.position).addScaledVector(_celDir, shadowDist);
    keyLight.target.updateMatrixWorld();

    const syNorm = sy / orbitR;
    let wSiang = 0;
    let wSore = 0;
    let wMalam = 0;

    if (syNorm > 0.24) {
      wSore = THREE.MathUtils.clamp((0.68 - syNorm) / 0.44, 0, 1);
      wSiang = 1 - wSore;
      wMalam = 0;
    } else if (syNorm >= -0.14) {
      const t = (syNorm - -0.14) / (0.24 - -0.14);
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
    const isSpace = currentEnvPreset === 'space';
    const isStudio = currentEnvPreset === 'studio';

    skyBodies.update(dt, elapsedTime, {
      wSiang,
      wSore,
      wMalam,
      sunDir: _sunDir,
      sunElevationSin: syNorm,
      isSpaceMode: isSpace,
    });

    // Sync PMREM IBL cleanly to dominant sky state (or studio RoomEnvironment)
    const desiredEnv = isStudio
      ? envTex
      : wMalam >= wSore && wMalam >= wSiang
        ? skyEnvMalam
        : wSore >= wSiang
          ? skyEnvSore
          : skyEnvSiang;
    if (scene.environment !== desiredEnv) {
      scene.environment = desiredEnv;
    }

    _c1.setHex(pDay.bg).multiplyScalar(wSiang);
    _c2.setHex(pDusk.bg).multiplyScalar(wSore);
    _c3.setHex(pNight.bg).multiplyScalar(wMalam);
    _targetBg.copy(_c1).add(_c2).add(_c3);

    _c1.setHex(pDay.fog).multiplyScalar(wSiang);
    _c2.setHex(pDusk.fog).multiplyScalar(wSore);
    _c3.setHex(pNight.fog).multiplyScalar(wMalam);
    _targetFog.copy(_c1).add(_c2).add(_c3);
    if (isSpace) {
      _targetBg.setHex(0x050914);
      _targetFog.setHex(0x050914);
    }

    if (isStudio) {
      const studioFloor = currentTheme === 'dark' ? 0x1a1f28 : 0xe2e8ed;
      _targetFloor.setHex(studioFloor);
    } else {
      _c1.setHex(pDay.floor).multiplyScalar(wSiang);
      _c2.setHex(pDusk.floor).multiplyScalar(wSore);
      _c3.setHex(pNight.floor).multiplyScalar(wMalam);
      _targetFloor.copy(_c1).add(_c2).add(_c3);
    }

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
    const targetBuildingGlow =
      pDay.buildingGlow * wSiang +
      pDusk.buildingGlow * wSore +
      pNight.buildingGlow * wMalam;
    const targetBloomStrength = isSpace
      ? 0.65
      : pDay.bloomStrength * wSiang +
        pDusk.bloomStrength * wSore +
        pNight.bloomStrength * wMalam;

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

    currentBuildingGlow = damp(currentBuildingGlow, targetBuildingGlow, 5.5, dt);
    currentNightFactor = damp(currentNightFactor, wMalam + wSore * 0.35, 5.5, dt);

    if (bloomPass) {
      bloomPass.strength = damp(bloomPass.strength, targetBloomStrength, 5.5, dt);
    }

    mountainHorizon.updateAtmosphere((scene.fog as THREE.Fog).color);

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
    const targetFogNear = isSpace
      ? 360
      : isStudio
        ? 48
        : pDay.fogNear * wSiang + pDusk.fogNear * wSore + pNight.fogNear * wMalam;
    const targetFogFar = isSpace
      ? 1400
      : isStudio
        ? 145
        : pDay.fogFar * wSiang + pDusk.fogFar * wSore + pNight.fogFar * wMalam;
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
      dekdun.root.position.set(-0.38, 0.49, 0.24);
      dekdun.root.rotation.set(0, 0, 0);

      omyek.root.visible = true;
      omyek.contactShadow.visible = false;
      omyek.root.scale.setScalar(robotCrewLocalScale);
      omyek.root.position.set(0.38, 0.365, 0.24);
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
    const zezenEyeScale = rig.id === 'zezen' ? 0.74 : 1;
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
    rig.torsoGroup.scale.set(1 + breath * 0.01, 1 + breath * 0.016, 1 + breath * 0.024);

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
    const lKX = rig.wWalk * Math.max(0, -cw * 0.75 + 0.12) + wIdle * 0.04;
    const rKX = rig.wWalk * Math.max(0, cw * 0.75 + 0.12) + wIdle * 0.04;

    rig.leftLeg.hipJoint.rotation.set(
      rig.wWalk * (sw * 0.62) + wIdle * -0.02 + rig.wWave * -0.03,
      0,
      wIdle * 0.018 + rig.wWave * 0.05,
    );
    rig.leftLeg.kneeJoint.rotation.set(lKX, 0, 0);
    rig.leftLeg.ankleJoint.rotation.set(
      rig.wWalk * (-sw * 0.25 - lKX * 0.25) + wIdle * -0.02,
      0,
      0,
    );

    rig.rightLeg.hipJoint.rotation.set(
      rig.wWalk * (-sw * 0.62) + wIdle * 0.02 + rig.wWave * 0.03,
      0,
      wIdle * -0.018 + rig.wWave * -0.05,
    );
    rig.rightLeg.kneeJoint.rotation.set(rKX, 0, 0);
    rig.rightLeg.ankleJoint.rotation.set(
      rig.wWalk * (sw * 0.25 - rKX * 0.25) + wIdle * -0.02,
      0,
      0,
    );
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

    scaleRing.visible = currentEnvPreset === 'studio' && activeCharacter !== 'all';
    gridHelper.visible = currentEnvPreset === 'studio';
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

    // Update visible modular environments, vehicles, train & solar system
    if (villageEnv.group.visible) {
      villageEnv.update(dt, elapsedTime, currentBuildingGlow, currentNightFactor);
    }
    if (cityEnv.group.visible) {
      cityEnv.update(dt, elapsedTime, currentBuildingGlow, currentNightFactor);
    }
    if (mountainEnv.group.visible) {
      mountainEnv.update(dt, elapsedTime, currentBuildingGlow, currentNightFactor);
    }
    if (worldConnector.group.visible) {
      worldConnector.update(dt, elapsedTime, currentNightFactor);
    }
    if (weaponsFx.group.visible) {
      weaponsFx.update(dt, elapsedTime);
    }
    if (solarSystem.group.visible) {
      solarSystem.update(dt, elapsedTime, spaceOrbitEnabled);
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
    if (!isSoftwareGl && composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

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
    if (composer) {
      composer.setSize(w, h);
    }
    if (bloomPass) {
      bloomPass.resolution.set(w, h);
    }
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
      else if (time === 'sore') targetCycleAngle = Math.PI * 0.922;
      else targetCycleAngle = Math.PI * 1.5;
    },
    setAutoCycle(auto: boolean) {
      autoCycle = auto;
    },
    setEnvironmentPreset(preset: EnvironmentPreset) {
      syncEnvironmentLayout(preset, true);
      applyControlsNavMode(activeCharacter);
      if (preset === 'studio') {
        const [goalPos, goalTarget] = getDefaultCameraView(activeCharacter);
        transitionGoalPos.copy(goalPos);
        transitionGoalTarget.copy(goalTarget);
        camTransitioning = true;
      }
    },
    setSpaceOrbitEnabled(enabled: boolean) {
      spaceOrbitEnabled = enabled;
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
      scoopy.dispose();
      horrorGroup.dispose();
      armadaGroup.dispose();
      senjataGroup.dispose();
      skyBodies.dispose();
      villageEnv.dispose();
      cityEnv.dispose();
      mountainEnv.dispose();
      worldConnector.dispose();
      solarSystem.dispose();
      weaponsFx.dispose();
      composer?.dispose();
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
