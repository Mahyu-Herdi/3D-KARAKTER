import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export interface ColorGradingPipeline {
  render: () => void;
  setSize: (width: number, height: number) => void;
  setLightPreview: (enabled: boolean) => void;
  updateAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
  dispose: () => void;
}

const FilmicColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uContrast: { value: 1.08 },
    uSaturation: { value: 1.06 },
    uVibrance: { value: 0.14 },
    uClarity: { value: 0.18 },
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uGamma: { value: new THREE.Vector3(1, 1, 1) },
    uGain: { value: new THREE.Vector3(1, 1, 1) },
    uWhiteBalance: { value: new THREE.Vector3(1, 1, 1) },
    uShadowTint: { value: new THREE.Vector3(0, 0, 0) },
    uMidtoneTint: { value: new THREE.Vector3(0, 0, 0) },
    uHighlightTint: { value: new THREE.Vector3(0, 0, 0) },
    uVignette: { value: 0.14 },
    uDither: { value: 0.0035 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexelSize;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVibrance;
    uniform float uClarity;
    uniform vec3 uLift;
    uniform vec3 uGamma;
    uniform vec3 uGain;
    uniform vec3 uWhiteBalance;
    uniform vec3 uShadowTint;
    uniform vec3 uMidtoneTint;
    uniform vec3 uHighlightTint;
    uniform float uVignette;
    uniform float uDither;
    varying vec2 vUv;

    float ditherNoise(vec2 uv) {
      return fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    }

    // Smooth filmic S-curve preserving deep shadow detail (soft toe) and bright highlight roll-off (shoulder)
    vec3 filmicSCurve(vec3 x, float strength) {
      vec3 c = clamp(x, 0.0, 1.0);
      // Hermite S-curve blended with gentle shoulder compression
      vec3 s = c * c * (3.0 - 2.0 * c);
      vec3 curve = mix(c, s, strength);
      // Subtle toe lift & highlight roll-off so neither blacks crush nor sunlit leaves clip
      curve = curve / (0.94 + 0.06 * curve);
      return clamp(curve, 0.0, 1.0);
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // 1. Subtle 4-tap micro-clarity / local contrast sharpening (zero haloing)
      vec3 blur = 0.25 * (
        texture2D(tDiffuse, vUv + vec2(uTexelSize.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv - vec2(uTexelSize.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv + vec2(0.0, uTexelSize.y)).rgb +
        texture2D(tDiffuse, vUv - vec2(0.0, uTexelSize.y)).rgb
      );
      vec3 microDetail = clamp(col - blur, vec3(-0.075), vec3(0.075));
      col = clamp(col + microDetail * uClarity, 0.0, 1.0);

      // 2. Natural white balance adjustment
      col = clamp(col * uWhiteBalance, 0.0, 1.0);

      // 3. Lift-Gamma-Gain grading (preserves darks & smooth midtone depth)
      col = clamp(col * uGain + uLift * (1.0 - col), 0.0, 1.0);
      col = pow(max(col, vec3(0.0001)), 1.0 / max(uGamma, vec3(0.5)));

      // 4. Filmic S-curve contrast (smooth toe + shoulder roll-off)
      col = filmicSCurve(col, clamp((uContrast - 1.0) * 1.85, 0.0, 0.55));

      // 5. Real-world atmospheric 3-way split-tone (Shadows / Midtones / Highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadowMask = 1.0 - smoothstep(0.05, 0.44, luma);
      float highlightMask = smoothstep(0.52, 0.94, luma);
      float midMask = clamp(1.0 - shadowMask - highlightMask, 0.0, 1.0);
      col += uShadowTint * shadowMask;
      col += uMidtoneTint * midMask;
      col += uHighlightTint * highlightMask;
      col = clamp(col, 0.0, 1.0);

      // 6. Skin-safe vibrance + balanced saturation
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float satLevel = maxC - minC;
      // Protect warm skin-hue range from over-saturation
      float skinGuard = 1.0 - 0.55 * smoothstep(0.02, 0.25, col.r - col.b) * smoothstep(0.25, 0.75, luma);
      float vibAmt = uVibrance * (1.0 - satLevel) * skinGuard;
      float gradedLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(gradedLuma), col, uSaturation + vibAmt);

      // 7. Subtle optical lens vignette
      vec2 centered = vUv - 0.5;
      float dist = dot(centered, centered);
      col *= 1.0 - smoothstep(0.20, 0.82, dist) * uVignette;

      // 8. Ultra-fine dithering prevents banding in smooth sky gradients
      col += ditherNoise(vUv * 512.0) * uDither;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), texel.a);
    }
  `,
};

/**
 * Pure filmic color grading pipeline (NO bloom / NO glare) with S-curve,
 * Lift-Gamma-Gain, 3-way atmospheric split-toning, natural white balance,
 * and lightweight micro-clarity. Software WebGL safely bypasses post-processing.
 */
export function createColorGradingPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  isSoftwareGl: boolean,
  maxPixelRatio = 1.5,
): ColorGradingPipeline {
  if (isSoftwareGl) {
    return {
      render() {
        renderer.render(scene, camera);
      },
      setSize() {
        // Handled by renderer.setSize
      },
      setLightPreview() {
        // Software WebGL already bypasses post-processing
      },
      updateAtmosphere() {
        // No-op on software WebGL fallback
      },
      dispose() {
        // No GPU render targets allocated
      },
    };
  }

  let lightPreview = false;
  let lastWidth = width;
  let lastHeight = height;

  const dpr = Math.min(window.devicePixelRatio, maxPixelRatio);
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(dpr);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const gradingPass = new ShaderPass(FilmicColorGradingShader);
  gradingPass.renderToScreen = true;
  gradingPass.uniforms.uTexelSize.value.set(1 / Math.max(1, width * dpr), 1 / Math.max(1, height * dpr));
  composer.addPass(gradingPass);

  // Real-world atmospheric presets: Siang (crisp cool shadows + neutral warm sun),
  // Sore (amber golden hour + soft violet-blue shadows), Malam (calm deep blue + warm lamp accents)
  const liftDay = new THREE.Vector3(0.004, 0.006, 0.010);
  const liftSore = new THREE.Vector3(0.010, 0.004, 0.016);
  const liftNight = new THREE.Vector3(0.004, 0.008, 0.022);

  const gammaDay = new THREE.Vector3(1.01, 1.01, 1.00);
  const gammaSore = new THREE.Vector3(1.03, 0.99, 0.95);
  const gammaNight = new THREE.Vector3(0.96, 0.99, 1.05);

  const gainDay = new THREE.Vector3(1.01, 1.00, 0.985);
  const gainSore = new THREE.Vector3(1.06, 0.99, 0.91);
  const gainNight = new THREE.Vector3(0.92, 0.96, 1.06);

  const wbDay = new THREE.Vector3(1.008, 1.002, 0.990);
  const wbSore = new THREE.Vector3(1.045, 0.996, 0.945);
  const wbNight = new THREE.Vector3(0.935, 0.975, 1.055);

  const shadowDay = new THREE.Vector3(-0.012, 0.002, 0.022);
  const shadowSore = new THREE.Vector3(0.015, -0.012, 0.038);
  const shadowNight = new THREE.Vector3(-0.026, -0.008, 0.044);

  const midDay = new THREE.Vector3(0.003, 0.005, -0.003);
  const midSore = new THREE.Vector3(0.024, 0.008, -0.016);
  const midNight = new THREE.Vector3(-0.014, -0.004, 0.022);

  const hiDay = new THREE.Vector3(0.018, 0.010, -0.008);
  const hiSore = new THREE.Vector3(0.075, 0.030, -0.034);
  const hiNight = new THREE.Vector3(0.032, 0.016, -0.010);

  const _tmpVec = new THREE.Vector3();
  const blendVec3 = (
    target: THREE.Vector3,
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    wA: number,
    wB: number,
    wC: number,
  ) => {
    _tmpVec.set(0, 0, 0).addScaledVector(a, wA).addScaledVector(b, wB).addScaledVector(c, wC);
    target.copy(_tmpVec);
  };

  const applySizing = (w: number, h: number) => {
    lastWidth = w;
    lastHeight = h;
    const ratio = lightPreview ? 1 : Math.min(window.devicePixelRatio, maxPixelRatio);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    gradingPass.uniforms.uTexelSize.value.set(1 / Math.max(1, w * ratio), 1 / Math.max(1, h * ratio));
  };

  return {
    render() {
      if (lightPreview) {
        // Bypass EffectComposer & extra color-grading pass; renderer outputs ACESFilmic + sRGB accurately
        renderer.render(scene, camera);
        return;
      }
      composer.render();
    },
    setSize(w: number, h: number) {
      applySizing(w, h);
    },
    setLightPreview(enabled: boolean) {
      lightPreview = enabled;
      if (enabled) {
        gradingPass.enabled = false;
        gradingPass.renderToScreen = false;
        outputPass.renderToScreen = true;
      } else {
        outputPass.renderToScreen = false;
        gradingPass.enabled = true;
        gradingPass.renderToScreen = true;
      }
      applySizing(lastWidth, lastHeight);
    },
    updateAtmosphere(wSiang: number, wSore: number, wMalam: number) {
      const u = gradingPass.uniforms;
      u.uContrast.value = wSiang * 1.12 + wSore * 1.18 + wMalam * 1.20;
      u.uSaturation.value = wSiang * 1.07 + wSore * 1.14 + wMalam * 0.93;
      u.uVibrance.value = wSiang * 0.16 + wSore * 0.20 + wMalam * 0.10;
      u.uClarity.value = wSiang * 0.20 + wSore * 0.18 + wMalam * 0.14;
      u.uVignette.value = wSiang * 0.10 + wSore * 0.18 + wMalam * 0.24;

      blendVec3(u.uLift.value, liftDay, liftSore, liftNight, wSiang, wSore, wMalam);
      blendVec3(u.uGamma.value, gammaDay, gammaSore, gammaNight, wSiang, wSore, wMalam);
      blendVec3(u.uGain.value, gainDay, gainSore, gainNight, wSiang, wSore, wMalam);
      blendVec3(u.uWhiteBalance.value, wbDay, wbSore, wbNight, wSiang, wSore, wMalam);
      blendVec3(u.uShadowTint.value, shadowDay, shadowSore, shadowNight, wSiang, wSore, wMalam);
      blendVec3(u.uMidtoneTint.value, midDay, midSore, midNight, wSiang, wSore, wMalam);
      blendVec3(u.uHighlightTint.value, hiDay, hiSore, hiNight, wSiang, wSore, wMalam);
    },
    dispose() {
      outputPass.dispose();
      composer.dispose();
    },
  };
}
