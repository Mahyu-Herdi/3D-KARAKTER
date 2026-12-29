import * as THREE from 'three';
import {
  buildBambooWeavePbr,
  buildBarkPbr,
  buildCeramicTilePbr,
  buildGentengPbr,
  buildGrassPbr,
  buildMicroDetailPack,
  buildMudPbr,
  buildPlasterPbr,
  buildStoneOrEarthPbr,
  buildThatchPbr,
  buildWaterRippleNormal,
  buildWoodPbr,
} from '../rendering/pbrWeathering';

export interface LokasiMaterialSet {
  mudPath: THREE.MeshStandardMaterial;
  mudBank: THREE.MeshStandardMaterial;
  grassField: THREE.MeshStandardMaterial;
  grassBlade: THREE.MeshStandardMaterial;
  paddyWaterDay: THREE.MeshStandardMaterial;
  paddyWaterGold: THREE.MeshStandardMaterial;
  riceStalkGreen: THREE.MeshStandardMaterial;
  riceStalkGold: THREE.MeshStandardMaterial;
  ricePanicleGold: THREE.MeshStandardMaterial;
  mountainFar: THREE.MeshStandardMaterial;
  mountainMid: THREE.MeshStandardMaterial;
  mountainWarmFar: THREE.MeshStandardMaterial;
  mountainWarmMid: THREE.MeshStandardMaterial;
  woodAged: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodFurniture: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  bambooPole: THREE.MeshStandardMaterial;
  bambooWoven: THREE.MeshStandardMaterial;
  rumbiaThatch: THREE.MeshStandardMaterial;
  zincTrim: THREE.MeshStandardMaterial;
  pandanMat: THREE.MeshStandardMaterial;
  riverStone: THREE.MeshStandardMaterial;
  yardEarth: THREE.MeshStandardMaterial;
  cobblePath: THREE.MeshStandardMaterial;
  plasterWarm: THREE.MeshStandardMaterial;
  plasterInterior: THREE.MeshStandardMaterial;
  plasterPlinth: THREE.MeshStandardMaterial;
  terracottaRoof: THREE.MeshStandardMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
  floorTile: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  palmTrunk: THREE.MeshStandardMaterial;
  foliageLush: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageWarm: THREE.MeshStandardMaterial;
  cemaraNeedle: THREE.MeshStandardMaterial;
  broadleafCard: THREE.MeshStandardMaterial;
  broadleafTintCard: THREE.MeshStandardMaterial;
  bambooLeafCard: THREE.MeshStandardMaterial;
  bambooCulm: THREE.MeshStandardMaterial;
  shrubCard: THREE.MeshStandardMaterial;
  waterfallFoam: THREE.MeshStandardMaterial;
  pondWater: THREE.MeshPhysicalMaterial;
  ceramicCream: THREE.MeshPhysicalMaterial;
  rattanShade: THREE.MeshStandardMaterial;
  paintingCanvas: THREE.MeshStandardMaterial;
  sunbeamTex: THREE.CanvasTexture;
  bokehTex: THREE.CanvasTexture;
  mistTex: THREE.CanvasTexture;
  fireflyTex: THREE.CanvasTexture;
  attachSubsurface: (mat: THREE.MeshStandardMaterial, tintHex: number, strength?: number) => THREE.MeshStandardMaterial;
  attachFoliageWind: (
    mat: THREE.MeshStandardMaterial,
    opts?: FoliageWindOptions,
  ) => THREE.MeshStandardMaterial;
  getWindState: () => GlobalWindState;
  setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
  updateWind: (elapsed: number) => void;
  dispose: () => void;
}

export interface GlobalWindState {
  dirX: number;
  dirZ: number;
  gust: number;
  wave: number;
  elapsed: number;
}

export interface FoliageWindOptions {
  yStart?: number;
  yHeight?: number;
  swayScale?: number;
  flutterScale?: number;
  freqScale?: number;
  phaseSpatial?: number;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function makeColorTex(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const t = trackTex(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (repeatX !== 1 || repeatY !== 1) t.repeat.set(repeatX, repeatY);
  return t;
}

export function createLokasiMaterials(maxAniso: number): LokasiMaterialSet {
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  // Shared global wind uniforms & synchronized JS state (zero per-frame GC)
  const windTime = { value: 0 };
  const windDirUniform = { value: new THREE.Vector2(0.86, 0.51).normalize() };
  const windGustUniform = { value: 0.72 };
  const windState: GlobalWindState = {
    dirX: 0.86,
    dirZ: 0.51,
    gust: 0.72,
    wave: 0.0,
    elapsed: 0.0,
  };
  const sunDirUniform = { value: new THREE.Vector3(-0.55, 0.38, -0.74).normalize() };
  const sssStrengthUniform = { value: 0.45 };
  const mtnAtmoUniform = { value: new THREE.Vector3(1.0, 0.0, 0.0) }; // (wSiang, wSore, wMalam)

  const attachSubsurface = (
    mat: THREE.MeshStandardMaterial,
    tintHex: number,
    strength = 0.42,
  ): THREE.MeshStandardMaterial => {
    const tint = new THREE.Color(tintHex);
    const prevCompile = mat.onBeforeCompile;
    const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = () => `${prevKey}|sss-${tintHex.toString(16)}-${strength.toFixed(2)}`;
    mat.onBeforeCompile = (shader, renderer) => {
      if (prevCompile) prevCompile(shader, renderer);
      shader.uniforms.uSssSunDir = sunDirUniform;
      shader.uniforms.uSssStrength = sssStrengthUniform;
      shader.uniforms.uSssColor = { value: tint };
      shader.uniforms.uSssLocal = { value: strength };
      if (!shader.vertexShader.includes('varying vec3 vSssWorldPos;')) {
        shader.vertexShader =
          `varying vec3 vSssWorldPos;\nvarying vec3 vSssWorldNormal;\n` +
          shader.vertexShader.replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>
  vec4 _swp = modelMatrix * vec4(transformed, 1.0);
  mat3 _snm = mat3(modelMatrix);
  #ifdef USE_INSTANCING
    _swp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
    _snm = mat3(modelMatrix) * mat3(instanceMatrix);
  #endif
  vSssWorldPos = _swp.xyz;
  vSssWorldNormal = normalize(_snm * objectNormal);`,
          );
      }
      shader.fragmentShader =
        `uniform vec3 uSssSunDir;\nuniform float uSssStrength;\nuniform vec3 uSssColor;\nuniform float uSssLocal;\nvarying vec3 vSssWorldPos;\nvarying vec3 vSssWorldNormal;\n` +
        shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `
          vec3 _sssView = normalize(cameraPosition - vSssWorldPos);
          float _sssBack = pow(clamp(dot(_sssView, -uSssSunDir), 0.0, 1.0), 4.5);
          float _sssRim = pow(1.0 - abs(dot(_sssView, normalize(vSssWorldNormal))), 2.6) * 0.12;
          float _sssMask = (_sssBack * 0.45 + _sssRim * 0.15) * uSssStrength * uSssLocal;
          gl_FragColor.rgb += uSssColor * _sssMask;
          #include <dithering_fragment>
          `,
        );
    };
    return mat;
  };

  /**
   * Root-locked global wind sway shader for trees, cemara, bamboo, shrubs, flowers & grass.
   * Composes cleanly with attachSubsurface (both orders) while keeping roots strictly pinned.
   */
  const attachFoliageWind = (
    mat: THREE.MeshStandardMaterial,
    opts: FoliageWindOptions = {},
  ): THREE.MeshStandardMaterial => {
    const yStart = opts.yStart ?? 0.05;
    const yHeight = Math.max(0.1, opts.yHeight ?? 1.0);
    const swayScale = opts.swayScale ?? 0.12;
    const flutterScale = opts.flutterScale ?? 0.018;
    const freqScale = opts.freqScale ?? 1.0;
    const phaseSpatial = opts.phaseSpatial ?? 0.14;

    const prevCompile = mat.onBeforeCompile;
    const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = () =>
      `${prevKey}|fwind-${yStart.toFixed(2)}-${yHeight.toFixed(2)}-${swayScale.toFixed(3)}-${flutterScale.toFixed(3)}-${freqScale.toFixed(2)}`;
    mat.onBeforeCompile = (shader, renderer) => {
      if (prevCompile) prevCompile(shader, renderer);
      shader.uniforms.uWindTime = windTime;
      shader.uniforms.uWindDir = windDirUniform;
      shader.uniforms.uWindGust = windGustUniform;
      if (!shader.vertexShader.includes('uniform vec2 uWindDir;')) {
        shader.vertexShader =
          `uniform float uWindTime;\nuniform vec2 uWindDir;\nuniform float uWindGust;\n` +
          shader.vertexShader;
      } else if (!shader.vertexShader.includes('uniform float uWindTime;')) {
        shader.vertexShader = `uniform float uWindTime;\n` + shader.vertexShader;
      }
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
          #include <begin_vertex>
          vec4 _fwInstRoot = vec4(0.0, 0.0, 0.0, 1.0);
          #ifdef USE_INSTANCING
            _fwInstRoot = instanceMatrix * _fwInstRoot;
          #endif
          vec4 _fwWorldRoot = modelMatrix * _fwInstRoot;
          float _fwNormH = clamp((transformed.y - ${yStart.toFixed(3)}) / ${yHeight.toFixed(3)}, 0.0, 1.0);
          float _fwRootLock = _fwNormH * _fwNormH;
          float _fwProj = dot(_fwWorldRoot.xz, uWindDir);
          float _fwCross = _fwWorldRoot.x * uWindDir.y - _fwWorldRoot.z * uWindDir.x;
          float _fwWave = sin(uWindTime * ${(1.28 * freqScale).toFixed(3)} - _fwProj * ${phaseSpatial.toFixed(3)} + _fwCross * 0.07) * 0.62
                        + sin(uWindTime * ${(2.18 * freqScale).toFixed(3)} - _fwProj * ${(phaseSpatial * 1.85).toFixed(3)}) * 0.38;
          float _fwBend = (0.28 + 0.72 * _fwWave) * uWindGust * ${swayScale.toFixed(4)} * _fwRootLock;
          float _fwCrossDrift = sin(uWindTime * ${(1.55 * freqScale).toFixed(3)} + _fwCross * 0.21) * uWindGust * ${(swayScale * 0.24).toFixed(4)} * _fwRootLock;
          float _fwFlutter = sin(uWindTime * ${(4.8 * freqScale).toFixed(3)} + transformed.x * 3.7 + transformed.z * 3.1 + _fwProj * 0.9) * (0.45 + 0.55 * uWindGust) * ${flutterScale.toFixed(4)} * _fwNormH;
          // Apply lateral wind bend in local space respecting instance rotation
          vec2 _fwWorldOffset = uWindDir * _fwBend + vec2(-uWindDir.y, uWindDir.x) * _fwCrossDrift;
          mat2 _fwInvRot = mat2(modelMatrix[0].xz, modelMatrix[2].xz);
          #ifdef USE_INSTANCING
            mat3 _fwM = mat3(modelMatrix) * mat3(instanceMatrix);
            _fwInvRot = mat2(_fwM[0].xz, _fwM[2].xz);
          #endif
          float _fwDet = _fwInvRot[0][0] * _fwInvRot[1][1] - _fwInvRot[0][1] * _fwInvRot[1][0];
          vec2 _fwLocalOffset = abs(_fwDet) > 0.0001
            ? vec2(
                (_fwInvRot[1][1] * _fwWorldOffset.x - _fwInvRot[1][0] * _fwWorldOffset.y) / _fwDet,
                (-_fwInvRot[0][1] * _fwWorldOffset.x + _fwInvRot[0][0] * _fwWorldOffset.y) / _fwDet
              )
            : _fwWorldOffset;
          transformed.x += _fwLocalOffset.x + _fwFlutter;
          transformed.z += _fwLocalOffset.y + _fwFlutter * 0.65;
          transformed.y -= abs(_fwBend) * 0.08 * _fwRootLock;
        `,
      );
    };
    return mat;
  };

  /** Height + slope procedural rock, alpine moss, and high-peak snow shader for mountains */
  const attachMountainShader = (
    mat: THREE.MeshStandardMaterial,
    mossHex: number,
    rockHex: number,
    peakHex: number,
    snowStartY: number,
    snowEndY: number,
  ): THREE.MeshStandardMaterial => {
    const cMoss = new THREE.Color(mossHex);
    const cRock = new THREE.Color(rockHex);
    const cPeak = new THREE.Color(peakHex);
    mat.customProgramCacheKey = () =>
      `mtn-tri-${mossHex.toString(16)}-${rockHex.toString(16)}-${snowStartY.toFixed(1)}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uMtnMoss = { value: cMoss };
      shader.uniforms.uMtnRock = { value: cRock };
      shader.uniforms.uMtnPeak = { value: cPeak };
      shader.uniforms.uMtnSnowRange = { value: new THREE.Vector2(snowStartY, snowEndY) };
      shader.uniforms.uMtnAtmo = mtnAtmoUniform;
      shader.vertexShader =
        `varying vec3 vMtnWorldPos;\nvarying vec3 vMtnWorldNormal;\n` +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>\n  vMtnWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vMtnWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
        );
      shader.fragmentShader =
        `uniform vec3 uMtnMoss;\nuniform vec3 uMtnRock;\nuniform vec3 uMtnPeak;\nuniform vec2 uMtnSnowRange;\nuniform vec3 uMtnAtmo;\nvarying vec3 vMtnWorldPos;\nvarying vec3 vMtnWorldNormal;\n` +
        `float _mHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n` +
        `float _mNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(_mHash(i), _mHash(i+vec2(1.0,0.0)), f.x), mix(_mHash(i+vec2(0.0,1.0)), _mHash(i+vec2(1.0,1.0)), f.x), f.y); }\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec3 _mn = normalize(vMtnWorldNormal);
          float _mStrata = _mNoise(vec2(vMtnWorldPos.x * 0.08, vMtnWorldPos.y * 0.35 + vMtnWorldPos.z * 0.05));
          float _mDetail = _mNoise(vMtnWorldPos.xz * 0.14 + vec2(vMtnWorldPos.y * 0.18));
          float _mSlope = clamp(abs(_mn.y), 0.0, 1.0);
          float _mRockMask = smoothstep(0.68, 0.30, _mSlope + (_mDetail - 0.5) * 0.2);
          float _mAltRock = smoothstep(6.5, 13.5, vMtnWorldPos.y + (_mStrata - 0.5) * 3.5);
          vec3 _mCol = mix(uMtnMoss * (0.82 + _mDetail * 0.32), uMtnRock * (0.76 + _mStrata * 0.42), max(_mRockMask, _mAltRock * 0.72));
          float _mSnow = smoothstep(uMtnSnowRange.x, uMtnSnowRange.y, vMtnWorldPos.y + (_mDetail - 0.5) * 2.8) * smoothstep(0.28, 0.68, _mSlope);
          _mCol = mix(_mCol, uMtnPeak, _mSnow * 0.85);
          // Warm golden-hour slope tinting + crisp cool night mountain mood
          vec3 _mTint = vec3(1.0) * uMtnAtmo.x + vec3(1.16, 0.88, 0.74) * uMtnAtmo.y + vec3(0.54, 0.64, 0.88) * uMtnAtmo.z;
          diffuseColor.rgb = _mCol * _mTint;
          `,
        );
    };
    return mat;
  };

  /**
   * World-space multi-scale turf & brown soil breakup shader.
   * Eliminates tiled repetition across wide ground planes while preserving
   * albedo blade detail, normal relief, roughness maps, and terrain vertex colors.
   */
  const attachGroundBreakupShader = (
    mat: THREE.MeshStandardMaterial,
    mode: 'grass' | 'earth' | 'mud',
  ): THREE.MeshStandardMaterial => {
    const prevCompile = mat.onBeforeCompile;
    const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = () => `${prevKey}|gnd-break-${mode}`;
    mat.onBeforeCompile = (shader, renderer) => {
      if (prevCompile) prevCompile(shader, renderer);
      if (!shader.vertexShader.includes('varying vec3 vGndWorldPos;')) {
        shader.vertexShader =
          `varying vec3 vGndWorldPos;\n` +
          shader.vertexShader.replace(
            '#include <worldpos_vertex>',
            `#include <worldpos_vertex>\n  vGndWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
          );
      }
      if (!shader.fragmentShader.includes('varying vec3 vGndWorldPos;')) {
        shader.fragmentShader =
          `varying vec3 vGndWorldPos;\n` +
          `float _gHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n` +
          `float _gNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(_gHash(i), _gHash(i+vec2(1.0,0.0)), f.x), mix(_gHash(i+vec2(0.0,1.0)), _gHash(i+vec2(1.0,1.0)), f.x), f.y); }\n` +
          `float _gFbm(vec2 p){ return _gNoise(p) * 0.55 + _gNoise(p * 2.13 + vec2(11.7, 5.3)) * 0.30 + _gNoise(p * 4.41 + vec2(3.1, 19.4)) * 0.15; }\n` +
          shader.fragmentShader;
      }
      const colorBody =
        mode === 'grass'
          ? `
          #include <color_fragment>
          vec2 _gwz = vGndWorldPos.xz;
          float _gMacro = _gFbm(_gwz * 0.055);
          float _gMed = _gFbm(_gwz * 0.18 + vec2(7.3, 14.1));
          float _gFine = _gNoise(_gwz * 0.58 + vec2(21.4, 3.8));
          // Rich lush green vs warm sunlit dry turf vs organic exposed brown soil
          vec3 _gLush = diffuseColor.rgb * vec3(0.84, 1.04, 0.78);
          vec3 _gDry = diffuseColor.rgb * vec3(1.16, 1.00, 0.68);
          float _gDryMask = smoothstep(0.48, 0.78, _gMacro * 0.65 + _gMed * 0.35);
          vec3 _gOut = mix(_gLush, _gDry, _gDryMask * 0.68);
          float _gDirtNoise = _gMed * 0.62 + _gFine * 0.38;
          float _gDirtMask = smoothstep(0.60, 0.80, _gDirtNoise) * (0.55 + 0.45 * _gDryMask);
          vec3 _gSoilCol = vec3(0.165, 0.095, 0.044) * (0.76 + _gFine * 0.48);
          _gOut = mix(_gOut, _gSoilCol, _gDirtMask * 0.72);
          float _gShade = 0.86 + _gFbm(_gwz * 0.11 + vec2(31.2, 8.6)) * 0.28;
          diffuseColor.rgb = _gOut * _gShade;
          `
          : mode === 'earth'
            ? `
          #include <color_fragment>
          vec2 _gwz = vGndWorldPos.xz;
          float _gMacro = _gFbm(_gwz * 0.09 + vec2(4.2, 9.5));
          float _gMed = _gFbm(_gwz * 0.29 + vec2(15.3, 2.7));
          float _gFine = _gNoise(_gwz * 0.82 + vec2(8.1, 17.6));
          // Warm packed brown earth with subtle darker damp spots & grassy edge wisps
          vec3 _gDarkEarth = diffuseColor.rgb * vec3(0.76, 0.72, 0.68);
          vec3 _gWarmEarth = diffuseColor.rgb * vec3(1.12, 1.00, 0.86);
          vec3 _gOut = mix(_gDarkEarth, _gWarmEarth, smoothstep(0.32, 0.72, _gMacro));
          float _gGrassWisp = smoothstep(0.58, 0.82, _gMed * 0.65 + _gFine * 0.35);
          vec3 _gMossCol = vec3(0.09, 0.145, 0.036) * (0.80 + _gFine * 0.40);
          _gOut = mix(_gOut, _gMossCol, _gGrassWisp * 0.42);
          diffuseColor.rgb = _gOut * (0.90 + _gFine * 0.18);
          `
            : `
          #include <color_fragment>
          vec2 _gwz = vGndWorldPos.xz;
          float _gMacro = _gFbm(_gwz * 0.12 + vec2(12.1, 3.4));
          float _gMed = _gFbm(_gwz * 0.36 + vec2(5.7, 22.3));
          float _gFine = _gNoise(_gwz * 0.95);
          float _gDamp = smoothstep(0.62, 0.30, _gMacro);
          vec3 _gOut = diffuseColor.rgb * mix(1.08, 0.74, _gDamp);
          float _gGrassWisp = smoothstep(0.56, 0.80, _gMed * 0.6 + _gFine * 0.4);
          vec3 _gMossCol = vec3(0.075, 0.13, 0.032) * (0.82 + _gFine * 0.36);
          _gOut = mix(_gOut, _gMossCol, _gGrassWisp * 0.38);
          diffuseColor.rgb = _gOut;
          `;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', colorBody);
      if (mode === 'grass') {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor + _gDirtMask * 0.08, 0.78, 1.0);`,
        );
      }
    };
    return mat;
  };

  /** Root-to-tip shading for instanced 3D grass blades so roots nestle into soil naturally */
  const attachBladeGradient = (mat: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
    const prevCompile = mat.onBeforeCompile;
    const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = () => `${prevKey}|blade-grad-v1`;
    mat.onBeforeCompile = (shader, renderer) => {
      if (prevCompile) prevCompile(shader, renderer);
      if (!shader.vertexShader.includes('varying float vBladeH;')) {
        shader.vertexShader =
          `varying float vBladeH;\n` +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>\n  vBladeH = clamp(position.y / 0.24, 0.0, 1.0);`,
          );
      }
      if (!shader.fragmentShader.includes('varying float vBladeH;')) {
        shader.fragmentShader = `varying float vBladeH;\n` + shader.fragmentShader;
      }
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n  vec3 _bRoot = diffuseColor.rgb * vec3(0.46, 0.50, 0.34);\n  vec3 _bTip = diffuseColor.rgb * vec3(1.16, 1.12, 0.78);\n  diffuseColor.rgb = mix(_bRoot, _bTip, smoothstep(0.0, 0.95, vBladeH));`,
      );
    };
    return mat;
  };

  const attachRiceWind = (mat: THREE.MeshStandardMaterial, swayScale: number, isTipOnly = false) => {
    const prevCompile = mat.onBeforeCompile;
    const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.customProgramCacheKey = () =>
      `${prevKey}|${isTipOnly ? 'lokasi-rice-wind-tip' : 'lokasi-rice-wind-blade'}`;
    mat.onBeforeCompile = (shader, renderer) => {
      if (prevCompile) prevCompile(shader, renderer);
      shader.uniforms.uWindTime = windTime;
      shader.uniforms.uWindDir = windDirUniform;
      shader.uniforms.uWindGust = windGustUniform;
      if (!shader.vertexShader.includes('uniform vec2 uWindDir;')) {
        shader.vertexShader =
          `uniform float uWindTime;\nuniform vec2 uWindDir;\nuniform float uWindGust;\n` +
          shader.vertexShader;
      }
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        isTipOnly
          ? `
            #include <begin_vertex>
            vec4 _wInst = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              _wInst = instanceMatrix * _wInst;
            #endif
            vec4 _wWorld = modelMatrix * _wInst;
            float _wProj = dot(_wWorld.xz, uWindDir);
            float _gust = (sin(uWindTime * 1.45 - _wProj * 0.24) * 0.65
                        + sin(uWindTime * 2.35 - _wProj * 0.48 + _wWorld.z * 0.16) * 0.35) * uWindGust;
            transformed.x += (_gust * uWindDir.x + 0.16 * uWindGust * uWindDir.x) * ${swayScale.toFixed(3)};
            transformed.z += (_gust * uWindDir.y + 0.16 * uWindGust * uWindDir.y) * ${swayScale.toFixed(3)};
          `
          : `
            #include <begin_vertex>
            vec4 _wInst = vec4(0.0, 0.0, 0.0, 1.0);
            #ifdef USE_INSTANCING
              _wInst = instanceMatrix * _wInst;
            #endif
            vec4 _wWorld = modelMatrix * _wInst;
            float _hFactor = clamp(transformed.y / 0.8, 0.0, 1.0);
            _hFactor = _hFactor * _hFactor;
            float _wProj = dot(_wWorld.xz, uWindDir);
            float _gust = (sin(uWindTime * 1.45 - _wProj * 0.24) * 0.65
                        + sin(uWindTime * 2.35 - _wProj * 0.48 + _wWorld.z * 0.16) * 0.35) * uWindGust;
            transformed.x += (_gust * uWindDir.x + 0.16 * uWindGust * uWindDir.x) * ${swayScale.toFixed(3)} * _hFactor;
            transformed.z += (_gust * uWindDir.y + 0.16 * uWindGust * uWindDir.y) * ${swayScale.toFixed(3)} * _hFactor;
          `,
      );
    };
    return mat;
  };

  // --- Weathered Procedural PBR Packs (normal + roughness + moss/damp staining) ---
  const mudPathPbr = buildMudPbr(maxAniso, 2, 10, trackTex, { dark: false, mossAmount: 0.34, seed: 101 });
  const mudBankPbr = buildMudPbr(maxAniso, 3, 6, trackTex, { dark: true, mossAmount: 0.44, seed: 149 });
  const grassPbr = buildGrassPbr(maxAniso, 24, 24, trackTex, 211);
  const waterRippleTex = buildWaterRippleNormal(maxAniso, 10, 10, trackTex, 1201);
  const waterRippleTexB = buildWaterRippleNormal(maxAniso, 6, 6, trackTex, 1553);

  const woodAgedPbr = buildWoodPbr('#7e5738', '#4a2f1a', maxAniso, 1, 1, trackTex, { moss: true, seed: 307 });
  const woodWarmPbr = buildWoodPbr('#9c683d', '#673e1f', maxAniso, 1, 1, trackTex, { seed: 331 });
  const woodDarkPbr = buildWoodPbr('#553720', '#2e1b0d', maxAniso, 1, 1, trackTex, { moss: true, seed: 353 });
  const woodFurnPbr = buildWoodPbr('#8b572d', '#583316', maxAniso, 1, 1, trackTex, { seed: 379 });
  const woodPlankPbr = buildWoodPbr('#9b6c44', '#663f20', maxAniso, 2, 1, trackTex, { planks: true, moss: true, seed: 397 });

  const thatchPbr = buildThatchPbr(maxAniso, 3, 2, trackTex, 409);
  const bambooWeavePbr = buildBambooWeavePbr(maxAniso, 2, 2, trackTex, 809);
  const plasterWarmPbr = buildPlasterPbr('#e8d5b3', maxAniso, 2, 1, trackTex, { mossBottom: true, seed: 503 });
  const plasterIntPbr = buildPlasterPbr('#f1eadf', maxAniso, 2, 1, trackTex, { mossBottom: false, seed: 523 });
  const plinthPbr = buildStoneOrEarthPbr('#7a7368', maxAniso, 4, 1, trackTex, { moss: 0.55, strength: 4.5, seed: 547 });
  const gentengPbr = buildGentengPbr(maxAniso, 4, 2, trackTex, 617);
  const tileFloorPbr = buildCeramicTilePbr(maxAniso, 4, 4, trackTex, 701);
  const yardEarthPbr = buildStoneOrEarthPbr('#946f48', maxAniso, 8, 8, trackTex, { moss: 0.30, strength: 4.4, seed: 911, earthDetail: true });
  const riverStonePbr = buildStoneOrEarthPbr('#6e716d', maxAniso, 2, 2, trackTex, { moss: 0.48, strength: 5.0, minRough: 0.72, maxRough: 0.96, seed: 947 });
  const cobblePbr = buildStoneOrEarthPbr('#9b9286', maxAniso, 2, 2, trackTex, { moss: 0.4, strength: 4.6, minRough: 0.74, maxRough: 0.95, seed: 971 });

  const treeBarkPbr = buildBarkPbr('#694f37', maxAniso, 1, 2, trackTex, 1013);
  const palmBarkPbr = buildBarkPbr('#8b7152', maxAniso, 1, 3, trackTex, 1039);

  const foliageMicro = buildMicroDetailPack(maxAniso, 3, 3, trackTex, {
    basePeriod: 12,
    strength: 3.6,
    normalScale: 0.65,
    minRough: 0.76,
    maxRough: 0.96,
    seed: 1103,
  });
  const mountainMicro = buildMicroDetailPack(maxAniso, 6, 3, trackTex, {
    basePeriod: 8,
    strength: 4.0,
    normalScale: 0.55,
    minRough: 0.9,
    maxRough: 1.0,
    seed: 1151,
  });
  const terracottaMicro = buildMicroDetailPack(maxAniso, 2, 2, trackTex, {
    basePeriod: 14,
    strength: 2.8,
    normalScale: 0.45,
    minRough: 0.76,
    maxRough: 0.94,
    seed: 1187,
  });

  // Pandan woven mat (clean graphic trim lines)
  const pandanTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#d3b87e';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? '#dec58e' : '#c6a76c';
      ctx.fillRect(0, y, 256, 6);
    }
    ctx.fillStyle = '#9e3e2d';
    ctx.fillRect(0, 12, 256, 10);
    ctx.fillRect(0, 234, 256, 10);
    ctx.fillStyle = '#2d6b47';
    ctx.fillRect(0, 26, 256, 6);
    ctx.fillRect(0, 224, 256, 6);
    return makeColorTex(c, maxAniso, trackTex, 1, 1);
  })();

  // Minimalist framed Indonesian rice field wall painting
  const paintingTex = (() => {
    const [c, ctx] = makeCanvas(256, 192);
    const sky = ctx.createLinearGradient(0, 0, 0, 110);
    sky.addColorStop(0, '#6ba4cf');
    sky.addColorStop(1, '#f4d9a6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#e7a948';
    ctx.beginPath();
    ctx.arc(185, 68, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e7368';
    ctx.beginPath();
    ctx.moveTo(0, 118);
    ctx.quadraticCurveTo(65, 54, 130, 108);
    ctx.quadraticCurveTo(195, 60, 256, 112);
    ctx.lineTo(256, 192);
    ctx.lineTo(0, 192);
    ctx.fill();
    ctx.fillStyle = '#6da342';
    ctx.fillRect(0, 122, 256, 70);
    ctx.fillStyle = '#b9933c';
    ctx.beginPath();
    ctx.moveTo(0, 145);
    ctx.quadraticCurveTo(128, 125, 256, 155);
    ctx.lineTo(256, 192);
    ctx.lineTo(0, 192);
    ctx.fill();
    return makeColorTex(c, maxAniso, trackTex);
  })();

  // Soft golden sunbeam gradient
  const sunbeamTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(255, 232, 168, 0.55)');
    g.addColorStop(0.5, 'rgba(255, 220, 142, 0.22)');
    g.addColorStop(1, 'rgba(255, 210, 120, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return makeColorTex(c, maxAniso, trackTex);
  })();

  // Warm drifting dusk mote / bokeh texture
  const bokehTex = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(255, 240, 185, 1.0)');
    g.addColorStop(0.4, 'rgba(255, 206, 118, 0.55)');
    g.addColorStop(1, 'rgba(255, 186, 90, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return makeColorTex(c, maxAniso, trackTex);
  })();

  // Soft volumetric ground-mist cloud wisp texture
  const mistTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    const puffs = [
      [128, 128, 108, 0.34],
      [78, 134, 72, 0.24],
      [176, 120, 76, 0.26],
      [112, 92, 64, 0.18],
      [154, 156, 62, 0.20],
    ];
    puffs.forEach(([px, py, rad, alpha]) => {
      const g = ctx.createRadialGradient(px, py, 6, px, py, rad);
      g.addColorStop(0, `rgba(255, 246, 228, ${alpha})`);
      g.addColorStop(0.55, `rgba(255, 238, 212, ${alpha * 0.45})`);
      g.addColorStop(1, 'rgba(255, 238, 212, 0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    });
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  })();

  // Crisp glowing firefly sprite texture for dusk/night bloom
  const fireflyTex = (() => {
    const [c, ctx] = makeCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 255, 230, 1.0)');
    g.addColorStop(0.28, 'rgba(255, 218, 92, 0.85)');
    g.addColorStop(0.6, 'rgba(255, 174, 48, 0.24)');
    g.addColorStop(1, 'rgba(255, 150, 20, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  // Procedural alpha-cut conifer / cemara pine branch card texture (replaces primitive cones!)
  const cemaraCardTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    // Subtle central woody twig stem
    ctx.strokeStyle = '#3b2c1e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 250);
    ctx.lineTo(128, 22);
    ctx.stroke();

    // Draw layered radial conifer boughs with crisp needle fringes
    const needleCols = ['#1e4421', '#28572a', '#316a31', '#3f7b3a', '#4f8d42'];
    for (let row = 0; row < 15; row++) {
      const t = row / 14; // 0 = bottom wide, 1 = tip narrow
      const y = 236 - t * 204;
      const spread = (1 - t * 0.84) * 108 + 10;
      const sideCount = row === 14 ? 1 : 2;
      for (let side = 0; side < sideCount; side++) {
        const dir = sideCount === 1 ? 0 : side === 0 ? -1 : 1;
        const tipX = 128 + dir * spread;
        const tipY = y - 16 - (row % 3) * 4;
        // Main twig arm
        ctx.strokeStyle = '#263a21';
        ctx.lineWidth = 2.2 * (1 - t * 0.45);
        ctx.beginPath();
        ctx.moveTo(128, y);
        ctx.quadraticCurveTo(128 + dir * spread * 0.5, y - 4, tipX, tipY);
        ctx.stroke();

        // Crisp jagged needles radiating off each arm
        const needles = 14 + Math.floor((1 - t) * 14);
        for (let n = 0; n < needles; n++) {
          const nt = n / Math.max(1, needles - 1);
          const nx = 128 + dir * spread * nt;
          const ny = y + (tipY - y) * nt;
          const nLen = (16 + (n % 3) * 7) * (1 - nt * 0.35) * (1 - t * 0.25);
          const angBase = dir === 0 ? -Math.PI * 0.5 : dir < 0 ? Math.PI : 0;
          const col = needleCols[(row + n) % needleCols.length];
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + Math.cos(angBase + 0.55) * nLen, ny + Math.sin(angBase + 0.55) * nLen - 6);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + Math.cos(angBase - 0.55) * nLen, ny + Math.sin(angBase - 0.55) * nLen - 8);
          ctx.stroke();
          if (n % 2 === 0) {
            ctx.strokeStyle = needleCols[(row + n + 2) % needleCols.length];
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(nx, ny);
            ctx.lineTo(nx + (dir * 0.4 + Math.sin(n * 2.7) * 0.45) * nLen, ny - nLen * 0.9);
            ctx.stroke();
          }
        }
      }
    }
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  })();

  // Procedural neutral-luminance alpha-cut broadleaf cluster card (supports rich instance tinting & blossoms)
  const broadleafCardTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    // Fine branching twigs from bottom center
    ctx.strokeStyle = '#5f5a4f';
    ctx.lineCap = 'round';
    const twigs: Array<[number, number, number, number, number, number, number]> = [
      [128, 232, 128, 152, 128, 64, 4.2],
      [128, 184, 92, 146, 56, 114, 2.8],
      [128, 174, 166, 138, 200, 108, 2.8],
      [128, 126, 98, 92, 76, 56, 2.2],
      [128, 122, 162, 88, 182, 52, 2.2],
    ];
    twigs.forEach(([x0, y0, cx, cy, x1, y1, w]) => {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
    });
    // Layered oval pointed leaves with airy gaps inside an irregular rounded canopy crown
    const shades = ['#929b8d', '#a9b3a3', '#bcc6b6', '#d0d9ca', '#e3ebe0', '#eef4ec'];
    for (let i = 0; i < 168; i++) {
      const s1 = Math.sin(i * 19.37 + 1.1) * 43758.5453;
      const s2 = Math.sin(i * 41.91 + 2.7) * 43758.5453;
      const s3 = Math.sin(i * 73.13 + 5.3) * 43758.5453;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const w = s3 - Math.floor(s3);
      const ang = u * Math.PI * 2;
      const rad = Math.sqrt(v) * 96;
      const lx = 128 + Math.cos(ang) * rad * 1.04;
      const ly = 124 + Math.sin(ang) * rad * 0.88 - (1 - v) * 8;
      // Leave delicate edge gaps & slightly lower fill around twig base
      if (ly > 224 || (Math.abs(lx - 128) < 12 && ly > 194)) continue;
      const leafAng = Math.atan2(ly - 165, lx - 128) + (w - 0.5) * 1.4;
      const rx = 10 + w * 9;
      const ry = 5.5 + (1 - w) * 4.2;
      const depthIdx = Math.min(shades.length - 1, Math.floor((1 - (ly / 256) * 0.55) * 3.5 + (i % 3)));
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(leafAng);
      ctx.fillStyle = shades[depthIdx];
      ctx.beginPath();
      ctx.moveTo(-rx, 0);
      ctx.quadraticCurveTo(0, -ry * 1.15, rx, 0);
      ctx.quadraticCurveTo(0, ry * 1.15, -rx, 0);
      ctx.closePath();
      ctx.fill();
      // Subtle midrib line
      ctx.strokeStyle = 'rgba(72,78,66,0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.78, 0);
      ctx.lineTo(rx * 0.78, 0);
      ctx.stroke();
      ctx.restore();
    }
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  })();

  // Procedural alpha-cut feathery drooping bamboo leaf spray card
  const bambooSprayCardTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    // Slender arching bamboo twig and side branchlets
    ctx.strokeStyle = '#6c7157';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(128, 224);
    ctx.quadraticCurveTo(122, 132, 136, 36);
    ctx.stroke();

    const branches: Array<[number, number, number, number]> = [
      [126, 178, 48, 128],
      [128, 166, 206, 118],
      [126, 126, 44, 82],
      [130, 118, 212, 74],
      [131, 78, 76, 38],
      [133, 74, 186, 36],
    ];
    const leafShades = ['#8e9c84', '#a6b59b', '#bfd0b2', '#d4e2c7', '#e7f0dd'];
    branches.forEach(([x0, y0, x1, y1], bi) => {
      ctx.strokeStyle = '#6d7358';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 12, x1, y1);
      ctx.stroke();

      // Fan of long narrow lance-shaped drooping bamboo leaves at branch mid/tip
      const sideDir = x1 < x0 ? -1 : 1;
      for (let k = 0; k < 10; k++) {
        const kt = 0.25 + (k / 9) * 0.75;
        const bx = x0 + (x1 - x0) * kt;
        const by = y0 + (y1 - y0) * kt - Math.sin(kt * Math.PI) * 10;
        const leafLen = 28 + ((bi + k) % 4) * 10;
        const leafW = 4.2 + ((k % 3) * 1.1);
        const spreadAng =
          sideDir < 0
            ? Math.PI * 0.62 + (k - 4.5) * 0.14
            : Math.PI * 0.38 - (k - 4.5) * 0.14;
        const droop = 0.35 + (k % 3) * 0.12;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(spreadAng - Math.PI * 0.5 + sideDir * droop * 0.35);
        ctx.fillStyle = leafShades[(bi + k) % leafShades.length];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-leafW, leafLen * 0.42, 0, leafLen);
        ctx.quadraticCurveTo(leafW, leafLen * 0.42, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(72,82,60,0.24)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, 3);
        ctx.lineTo(0, leafLen * 0.86);
        ctx.stroke();
        ctx.restore();
      }
    });
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  })();

  // Procedural segmented bamboo culm texture with natural fibers & pale waxy internode rings
  const bambooCulmTex = (() => {
    const [c, ctx] = makeCanvas(128, 256);
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0.0, '#c8d1b5');
    grad.addColorStop(0.35, '#edf2e0');
    grad.addColorStop(0.7, '#d8dfc6');
    grad.addColorStop(1.0, '#b9c4a6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    // Fine longitudinal vascular fibers
    for (let x = 0; x < 128; x += 2) {
      const a = 0.04 + (Math.sin(x * 1.9) * 0.5 + 0.5) * 0.08;
      ctx.fillStyle = x % 4 === 0 ? `rgba(60,72,42,${a})` : `rgba(255,255,240,${a * 0.7})`;
      ctx.fillRect(x, 0, 1, 256);
    }
    // Crisp waxy horizontal nodes (ruas bambu)
    const nodes = [24, 72, 120, 168, 216];
    nodes.forEach((ny) => {
      ctx.fillStyle = 'rgba(72, 82, 46, 0.52)';
      ctx.fillRect(0, ny - 3, 128, 3);
      ctx.fillStyle = 'rgba(232, 236, 206, 0.85)';
      ctx.fillRect(0, ny, 128, 3);
      ctx.fillStyle = 'rgba(84, 96, 54, 0.36)';
      ctx.fillRect(0, ny + 3, 128, 3);
    });
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 1.5);
    t.anisotropy = maxAniso;
    return t;
  })();

  // Procedural low twiggy shrub card texture (ragged rounded organic bush sprig)
  const shrubCardTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    // Small woody stems rising from ground edge (y = 248)
    ctx.strokeStyle = '#534535';
    ctx.lineCap = 'round';
    [
      [128, 250, 74, 150],
      [128, 250, 112, 110],
      [128, 250, 148, 112],
      [128, 250, 186, 152],
    ].forEach(([x0, y0, x1, y1]) => {
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    });
    const shades = ['#828d7e', '#99a594', '#b1beaa', '#c9d5c2', '#dfe8da'];
    for (let i = 0; i < 185; i++) {
      const s1 = Math.sin(i * 15.7 + 3.2) * 43758.5453;
      const s2 = Math.sin(i * 37.3 + 7.4) * 43758.5453;
      const s3 = Math.sin(i * 61.9 + 1.8) * 43758.5453;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const w = s3 - Math.floor(s3);
      // Fan densely along lower dome with natural ragged silhouette edges
      const ang = Math.PI + u * Math.PI;
      const maxR = 88 + Math.sin(u * Math.PI * 5) * 14 + Math.cos(u * Math.PI * 3) * 10;
      const rad = Math.sqrt(v) * maxR;
      const lx = 128 + Math.cos(ang) * rad * 1.18;
      const ly = 240 + Math.sin(ang) * rad * 1.38;
      if (lx < 14 || lx > 242 || ly < 22 || ly > 248) continue;
      const rx = 8.5 + w * 7.5;
      const ry = 5.5 + (1 - w) * 4.5;
      const shadeIdx = Math.min(shades.length - 1, Math.floor((1 - (ly / 256) * 0.6) * 3.8 + (i % 2)));
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang + (w - 0.5) * 1.2);
      ctx.fillStyle = shades[shadeIdx];
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  })();

  // Procedural animated whitewater cascade texture for mountain waterfall & weir spillways
  const waterfallStreamTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    const baseGrad = ctx.createLinearGradient(0, 0, 256, 0);
    baseGrad.addColorStop(0.0, 'rgba(130, 185, 200, 0.72)');
    baseGrad.addColorStop(0.2, 'rgba(205, 232, 238, 0.92)');
    baseGrad.addColorStop(0.5, 'rgba(232, 245, 248, 0.96)');
    baseGrad.addColorStop(0.8, 'rgba(200, 228, 235, 0.9)');
    baseGrad.addColorStop(1.0, 'rgba(130, 185, 200, 0.72)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 256, 256);

    // Vertical turbulent water ribbons & frothy whitewater droplets
    for (let i = 0; i < 140; i++) {
      const s1 = Math.sin(i * 23.17 + 4.1) * 43758.5453;
      const s2 = Math.sin(i * 51.43 + 1.9) * 43758.5453;
      const s3 = Math.sin(i * 87.11 + 6.7) * 43758.5453;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const w = s3 - Math.floor(s3);
      const sx = 12 + u * 232;
      const sy = v * 256;
      const len = 36 + w * 64;
      const width = 2.0 + (1 - w) * 4.2;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.48)' : 'rgba(145,198,210,0.34)';
      // Wrap vertically for seamless UV scroll
      ctx.fillRect(sx, sy, width, len);
      if (sy + len > 256) ctx.fillRect(sx, sy - 256, width, len);
    }
    const t = trackTex(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 2.2);
    t.anisotropy = maxAniso;
    return t;
  })();

  return {
    mudPath: trackMat(
      attachGroundBreakupShader(
        new THREE.MeshStandardMaterial({
          map: mudPathPbr.map,
          normalMap: mudPathPbr.normalMap,
          normalScale: mudPathPbr.normalScale,
          roughnessMap: mudPathPbr.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
          envMapIntensity: 0.05,
        }),
        'mud',
      ),
    ),
    mudBank: trackMat(
      attachGroundBreakupShader(
        new THREE.MeshStandardMaterial({
          map: mudBankPbr.map,
          normalMap: mudBankPbr.normalMap,
          normalScale: mudBankPbr.normalScale,
          roughnessMap: mudBankPbr.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
          envMapIntensity: 0.05,
        }),
        'mud',
      ),
    ),
    grassField: trackMat(
      attachGroundBreakupShader(
        new THREE.MeshStandardMaterial({
          map: grassPbr.map,
          normalMap: grassPbr.normalMap,
          normalScale: grassPbr.normalScale,
          roughnessMap: grassPbr.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
          envMapIntensity: 0.08,
        }),
        'grass',
      ),
    ),
    grassBlade: trackMat(
      attachBladeGradient(
        attachFoliageWind(
          attachSubsurface(
            new THREE.MeshStandardMaterial({ color: 0x568d34, roughness: 0.88, envMapIntensity: 0.14, side: THREE.DoubleSide }),
            0xa8d45c,
            0.34,
          ),
          { yStart: 0.01, yHeight: 0.28, swayScale: 0.055, flutterScale: 0.010, freqScale: 1.35, phaseSpatial: 0.25 },
        ),
      ),
    ),
    paddyWaterDay: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3d4936,
        normalMap: waterRippleTex,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.94,
        metalness: 0.0,
        transparent: true,
        opacity: 0.36,
        envMapIntensity: 0.02,
      }),
    ),
    paddyWaterGold: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x584732,
        normalMap: waterRippleTex,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.92,
        metalness: 0.0,
        transparent: true,
        opacity: 0.38,
        envMapIntensity: 0.02,
      }),
    ),
    riceStalkGreen: trackMat(
      attachSubsurface(
        attachRiceWind(new THREE.MeshStandardMaterial({ color: 0x4aa336, roughness: 0.82, envMapIntensity: 0.2, side: THREE.DoubleSide }), 0.095),
        0xb7ea65,
        0.42,
      ),
    ),
    riceStalkGold: trackMat(
      attachSubsurface(
        attachRiceWind(new THREE.MeshStandardMaterial({ color: 0xd0ac3d, roughness: 0.84, envMapIntensity: 0.2, side: THREE.DoubleSide }), 0.105),
        0xffdb78,
        0.44,
      ),
    ),
    ricePanicleGold: trackMat(
      attachRiceWind(new THREE.MeshStandardMaterial({ color: 0xf0c243, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.22 }), 0.09, true),
    ),
    mountainFar: trackMat(
      attachMountainShader(
        new THREE.MeshStandardMaterial({
          color: 0x6f96aa,
          normalMap: mountainMicro.normalMap,
          normalScale: mountainMicro.normalScale,
          roughnessMap: mountainMicro.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
        }),
        0x486e5c,
        0x5a6570,
        0xeaf1f7,
        13.2,
        18.2,
      ),
    ),
    mountainMid: trackMat(
      attachMountainShader(
        new THREE.MeshStandardMaterial({
          color: 0x527d58,
          normalMap: mountainMicro.normalMap,
          normalScale: mountainMicro.normalScale,
          roughnessMap: mountainMicro.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
        }),
        0x3d6e41,
        0x5b584f,
        0xcbd5cf,
        9.4,
        13.8,
      ),
    ),
    mountainWarmFar: trackMat(
      attachMountainShader(
        new THREE.MeshStandardMaterial({
          color: 0x8f6f76,
          normalMap: mountainMicro.normalMap,
          normalScale: mountainMicro.normalScale,
          roughnessMap: mountainMicro.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
        }),
        0x586245,
        0x6e5c54,
        0xf7e3d4,
        12.5,
        16.8,
      ),
    ),
    mountainWarmMid: trackMat(
      attachMountainShader(
        new THREE.MeshStandardMaterial({
          color: 0x715a4a,
          normalMap: mountainMicro.normalMap,
          normalScale: mountainMicro.normalScale,
          roughnessMap: mountainMicro.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
        }),
        0x4b633c,
        0x63554a,
        0xead8c8,
        9.2,
        12.8,
      ),
    ),
    woodAged: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodAgedPbr.map,
        normalMap: woodAgedPbr.normalMap,
        normalScale: woodAgedPbr.normalScale,
        roughnessMap: woodAgedPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.22,
      }),
    ),
    woodWarm: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodWarmPbr.map,
        normalMap: woodWarmPbr.normalMap,
        normalScale: woodWarmPbr.normalScale,
        roughnessMap: woodWarmPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.24,
      }),
    ),
    woodDark: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodDarkPbr.map,
        normalMap: woodDarkPbr.normalMap,
        normalScale: woodDarkPbr.normalScale,
        roughnessMap: woodDarkPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.22,
      }),
    ),
    woodFurniture: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodFurnPbr.map,
        normalMap: woodFurnPbr.normalMap,
        normalScale: woodFurnPbr.normalScale,
        roughnessMap: woodFurnPbr.roughnessMap,
        roughness: 0.86,
        envMapIntensity: 0.28,
      }),
    ),
    woodPlank: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodPlankPbr.map,
        normalMap: woodPlankPbr.normalMap,
        normalScale: woodPlankPbr.normalScale,
        roughnessMap: woodPlankPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.24,
      }),
    ),
    bambooPole: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbba060,
        normalMap: woodWarmPbr.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.66,
        envMapIntensity: 0.25,
      }),
    ),
    bambooWoven: trackMat(
      new THREE.MeshStandardMaterial({
        map: bambooWeavePbr.map,
        normalMap: bambooWeavePbr.normalMap,
        normalScale: bambooWeavePbr.normalScale,
        roughnessMap: bambooWeavePbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.2,
      }),
    ),
    rumbiaThatch: trackMat(
      new THREE.MeshStandardMaterial({
        map: thatchPbr.map,
        normalMap: thatchPbr.normalMap,
        normalScale: thatchPbr.normalScale,
        roughnessMap: thatchPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.14,
        side: THREE.DoubleSide,
      }),
    ),
    zincTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8f99a3,
        normalMap: terracottaMicro.normalMap,
        normalScale: new THREE.Vector2(0.18, 0.18),
        roughness: 0.38,
        metalness: 0.72,
      }),
    ),
    pandanMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pandanTex,
        normalMap: bambooWeavePbr.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: 0.92,
        envMapIntensity: 0.16,
      }),
    ),
    riverStone: trackMat(
      new THREE.MeshStandardMaterial({
        map: riverStonePbr.map,
        normalMap: riverStonePbr.normalMap,
        normalScale: riverStonePbr.normalScale,
        roughnessMap: riverStonePbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.18,
      }),
    ),
    yardEarth: trackMat(
      attachGroundBreakupShader(
        new THREE.MeshStandardMaterial({
          map: yardEarthPbr.map,
          normalMap: yardEarthPbr.normalMap,
          normalScale: yardEarthPbr.normalScale,
          roughnessMap: yardEarthPbr.roughnessMap,
          roughness: 1.0,
          metalness: 0.0,
          envMapIntensity: 0.08,
        }),
        'earth',
      ),
    ),
    cobblePath: trackMat(
      new THREE.MeshStandardMaterial({
        map: cobblePbr.map,
        normalMap: cobblePbr.normalMap,
        normalScale: cobblePbr.normalScale,
        roughnessMap: cobblePbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.18,
      }),
    ),
    plasterWarm: trackMat(
      new THREE.MeshStandardMaterial({
        map: plasterWarmPbr.map,
        normalMap: plasterWarmPbr.normalMap,
        normalScale: plasterWarmPbr.normalScale,
        roughnessMap: plasterWarmPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.18,
      }),
    ),
    plasterInterior: trackMat(
      new THREE.MeshStandardMaterial({
        map: plasterIntPbr.map,
        normalMap: plasterIntPbr.normalMap,
        normalScale: plasterIntPbr.normalScale,
        roughnessMap: plasterIntPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.2,
      }),
    ),
    plasterPlinth: trackMat(
      new THREE.MeshStandardMaterial({
        map: plinthPbr.map,
        normalMap: plinthPbr.normalMap,
        normalScale: plinthPbr.normalScale,
        roughnessMap: plinthPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.14,
      }),
    ),
    terracottaRoof: trackMat(
      new THREE.MeshStandardMaterial({
        map: gentengPbr.map,
        normalMap: gentengPbr.normalMap,
        normalScale: gentengPbr.normalScale,
        roughnessMap: gentengPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.22,
      }),
    ),
    terracottaPot: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb15534,
        normalMap: terracottaMicro.normalMap,
        normalScale: terracottaMicro.normalScale,
        roughnessMap: terracottaMicro.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.2,
      }),
    ),
    floorTile: trackMat(
      new THREE.MeshStandardMaterial({
        map: tileFloorPbr.map,
        normalMap: tileFloorPbr.normalMap,
        normalScale: tileFloorPbr.normalScale,
        roughnessMap: tileFloorPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.2,
      }),
    ),
    windowGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd58a,
        emissive: 0xffa838,
        emissiveIntensity: 0.25,
        roughness: 0.25,
      }),
    ),
    lanternGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe4ad,
        emissive: 0xffae42,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    ),
    treeTrunk: trackMat(
      new THREE.MeshStandardMaterial({
        map: treeBarkPbr.map,
        normalMap: treeBarkPbr.normalMap,
        normalScale: treeBarkPbr.normalScale,
        roughnessMap: treeBarkPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.15,
      }),
    ),
    palmTrunk: trackMat(
      new THREE.MeshStandardMaterial({
        map: palmBarkPbr.map,
        normalMap: palmBarkPbr.normalMap,
        normalScale: palmBarkPbr.normalScale,
        roughnessMap: palmBarkPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.16,
      }),
    ),
    foliageLush: trackMat(
      attachSubsurface(
        new THREE.MeshStandardMaterial({
          color: 0x3f7d32,
          normalMap: foliageMicro.normalMap,
          normalScale: foliageMicro.normalScale,
          roughnessMap: foliageMicro.roughnessMap,
          roughness: 1.0,
          envMapIntensity: 0.18,
          side: THREE.DoubleSide,
        }),
        0x8fd64c,
        0.34,
      ),
    ),
    foliageDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a5e25,
        normalMap: foliageMicro.normalMap,
        normalScale: foliageMicro.normalScale,
        roughnessMap: foliageMicro.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.16,
      }),
    ),
    foliageWarm: trackMat(
      attachSubsurface(
        new THREE.MeshStandardMaterial({
          color: 0x5c8a32,
          normalMap: foliageMicro.normalMap,
          normalScale: foliageMicro.normalScale,
          roughnessMap: foliageMicro.roughnessMap,
          roughness: 1.0,
          envMapIntensity: 0.18,
          side: THREE.DoubleSide,
        }),
        0xcce05e,
        0.36,
      ),
    ),
    cemaraNeedle: trackMat(
      attachFoliageWind(
        attachSubsurface(
          new THREE.MeshStandardMaterial({
            map: cemaraCardTex,
            alphaTest: 0.44,
            side: THREE.DoubleSide,
            roughness: 0.86,
            metalness: 0.0,
            envMapIntensity: 0.16,
          }),
          0x79b84c,
          0.34,
        ),
        { yStart: 1.2, yHeight: 5.5, swayScale: 0.22, flutterScale: 0.042, freqScale: 0.92, phaseSpatial: 0.11 },
      ),
    ),
    broadleafCard: trackMat(
      attachFoliageWind(
        attachSubsurface(
          new THREE.MeshStandardMaterial({
            color: 0x458531,
            map: broadleafCardTex,
            alphaTest: 0.42,
            side: THREE.DoubleSide,
            roughness: 0.86,
            metalness: 0.0,
            envMapIntensity: 0.14,
          }),
          0x8cc94e,
          0.26,
        ),
        { yStart: -0.8, yHeight: 1.8, swayScale: 0.032, flutterScale: 0.024, freqScale: 1.35, phaseSpatial: 0.18 },
      ),
    ),
    broadleafTintCard: trackMat(
      attachFoliageWind(
        attachSubsurface(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: broadleafCardTex,
            alphaTest: 0.42,
            side: THREE.DoubleSide,
            roughness: 0.86,
            metalness: 0.0,
            envMapIntensity: 0.14,
          }),
          0xb8d98c,
          0.22,
        ),
        { yStart: 2.0, yHeight: 3.6, swayScale: 0.16, flutterScale: 0.034, freqScale: 0.95, phaseSpatial: 0.12 },
      ),
    ),
    bambooLeafCard: trackMat(
      attachFoliageWind(
        attachSubsurface(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: bambooSprayCardTex,
            alphaTest: 0.4,
            side: THREE.DoubleSide,
            roughness: 0.84,
            metalness: 0.0,
            envMapIntensity: 0.14,
          }),
          0x9fd856,
          0.28,
        ),
        { yStart: 0.15, yHeight: 5.6, swayScale: 0.32, flutterScale: 0.028, freqScale: 0.88, phaseSpatial: 0.14 },
      ),
    ),
    bambooCulm: trackMat(
      attachFoliageWind(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: bambooCulmTex,
          roughness: 0.64,
          metalness: 0.0,
          envMapIntensity: 0.14,
        }),
        { yStart: 0.15, yHeight: 5.6, swayScale: 0.32, flutterScale: 0.0, freqScale: 0.88, phaseSpatial: 0.14 },
      ),
    ),
    shrubCard: trackMat(
      attachFoliageWind(
        attachSubsurface(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: shrubCardTex,
            alphaTest: 0.42,
            side: THREE.DoubleSide,
            roughness: 0.89,
            metalness: 0.0,
            envMapIntensity: 0.1,
          }),
          0x94cf56,
          0.22,
        ),
        { yStart: 0.04, yHeight: 0.84, swayScale: 0.068, flutterScale: 0.018, freqScale: 1.25, phaseSpatial: 0.22 },
      ),
    ),
    waterfallFoam: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6f3f6,
        map: waterfallStreamTex,
        normalMap: waterRippleTexB,
        normalScale: new THREE.Vector2(0.35, 0.35),
        transparent: true,
        opacity: 0.9,
        roughness: 0.34,
        metalness: 0.02,
        envMapIntensity: 0.28,
        side: THREE.DoubleSide,
      }),
    ),
    pondWater: trackMat(
      (() => {
        const wMat = new THREE.MeshPhysicalMaterial({
          color: 0x3b7f8d,
          normalMap: waterRippleTexB,
          normalScale: new THREE.Vector2(0.45, 0.45),
          roughness: 0.22,
          metalness: 0.04,
          transparent: true,
          opacity: 0.84,
          envMapIntensity: 0.44,
          clearcoat: 0.36,
          clearcoatRoughness: 0.24,
          side: THREE.DoubleSide,
        });
        wMat.customProgramCacheKey = () => 'pond-dual-ripple-water';
        wMat.onBeforeCompile = (shader) => {
          shader.uniforms.uWaterTime = windTime;
          shader.uniforms.uRippleTex2 = { value: waterRippleTex };
          shader.fragmentShader =
            `uniform float uWaterTime;\nuniform sampler2D uRippleTex2;\n` +
            shader.fragmentShader.replace(
              '#include <normal_fragment_maps>',
              `
              #include <normal_fragment_maps>
              vec3 _rn2 = texture2D(uRippleTex2, vNormalMapUv * 1.45 + vec2(-uWaterTime * 0.032, uWaterTime * 0.024)).xyz * 2.0 - 1.0;
              normal = normalize(mix(normal, normalize(normal + vec3(_rn2.xy * 0.28, 0.0)), 0.55));
              `,
            );
        };
        return wMat;
      })(),
    ),
    ceramicCream: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4eee2, roughness: 0.28, clearcoat: 0.45 })),
    rattanShade: trackMat(
      new THREE.MeshStandardMaterial({
        map: bambooWeavePbr.map,
        normalMap: bambooWeavePbr.normalMap,
        normalScale: bambooWeavePbr.normalScale,
        roughnessMap: bambooWeavePbr.roughnessMap,
        roughness: 1.0,
        side: THREE.DoubleSide,
      }),
    ),
    paintingCanvas: trackMat(new THREE.MeshStandardMaterial({ map: paintingTex, roughness: 0.82 })),
    sunbeamTex,
    bokehTex,
    mistTex,
    fireflyTex,
    attachSubsurface,
    attachFoliageWind,
    getWindState() {
      return windState;
    },
    setAtmosphere(wSiang: number, wSore: number, wMalam: number) {
      mtnAtmoUniform.value.set(wSiang, wSore, wMalam);
      // Subtle backlit subsurface translucency — crisp foliage with zero neon glow
      sssStrengthUniform.value = wSiang * 0.12 + wSore * 0.26 + wMalam * 0.02;
      sunDirUniform.value
        .set(-0.55 * wSiang - 0.72 * wSore + 0.35 * wMalam, 0.52 * wSiang + 0.22 * wSore + 0.65 * wMalam, -0.65 * wSiang - 0.65 * wSore - 0.66 * wMalam)
        .normalize();
    },
    updateWind(elapsed: number) {
      windTime.value = elapsed;
      const angle = 0.53 + Math.sin(elapsed * 0.13) * 0.22 + Math.cos(elapsed * 0.07) * 0.12;
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      const swell = 0.58 + 0.26 * Math.sin(elapsed * 0.41) + 0.16 * Math.sin(elapsed * 0.89 + 1.3);
      const surge = Math.pow(Math.max(0, Math.sin(elapsed * 0.26 + 0.6)), 3.0) * 0.62;
      const gust = swell + surge;
      const wave = Math.sin(elapsed * 1.28) * 0.62 + Math.sin(elapsed * 2.18) * 0.38;

      windDirUniform.value.set(dx, dz);
      windGustUniform.value = gust;
      windState.dirX = dx;
      windState.dirZ = dz;
      windState.gust = gust;
      windState.wave = wave;
      windState.elapsed = elapsed;

      waterRippleTex.offset.set(elapsed * 0.018, elapsed * 0.011);
      waterRippleTexB.offset.set(-elapsed * 0.024, elapsed * 0.019);
      waterfallStreamTex.offset.y = elapsed * 1.15;
    },

    dispose() {
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
