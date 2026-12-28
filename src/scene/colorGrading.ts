import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export interface ColorGradingPipeline {
  render: () => void;
  setSize: (width: number, height: number) => void;
  updateAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
  dispose: () => void;
}

const FilmicColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.04 },
    uSaturation: { value: 1.05 },
    uShadowTint: { value: new THREE.Vector3(0, 0, 0) },
    uHighlightTint: { value: new THREE.Vector3(0, 0, 0) },
    uVignette: { value: 0.12 },
    uDither: { value: 0.004 },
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
    uniform float uContrast;
    uniform float uSaturation;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uVignette;
    uniform float uDither;
    varying vec2 vUv;

    float ditherNoise(vec2 uv) {
      return fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // Balanced saturation preserving skin tones
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Gentle camera S-curve contrast around mid-grey (no clipping / no glare)
      col = (col - 0.5) * uContrast + 0.5;
      col = clamp(col, 0.0, 1.0);

      // Subtle cinematic split-tone (cool shadows, warm highlights)
      float shadowMask = pow(1.0 - luma, 2.2);
      float highlightMask = pow(luma, 2.0);
      col += uShadowTint * shadowMask;
      col += uHighlightTint * highlightMask;

      // Subtle optical lens vignette
      vec2 centered = vUv - 0.5;
      float dist = dot(centered, centered);
      col *= 1.0 - smoothstep(0.18, 0.80, dist) * uVignette;

      // Ultra-fine dithering prevents banding in smooth sky gradients
      col += ditherNoise(vUv * 512.0) * uDither;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), texel.a);
    }
  `,
};

/**
 * Pure filmic color grading pipeline (NO bloom / NO glare) so characters
 * keep crisp colors and natural highlights under siang, sore, and malam.
 */
export function createColorGradingPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  isSoftwareGl: boolean,
): ColorGradingPipeline {
  if (isSoftwareGl) {
    return {
      render() {
        renderer.render(scene, camera);
      },
      setSize() {
        // Handled by renderer.setSize
      },
      updateAtmosphere() {
        // No-op on software WebGL fallback
      },
      dispose() {
        // No GPU render targets allocated
      },
    };
  }

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const gradingPass = new ShaderPass(FilmicColorGradingShader);
  gradingPass.renderToScreen = true;
  composer.addPass(gradingPass);

  const shadowDay = new THREE.Vector3(-0.008, 0.002, 0.016);
  const shadowSore = new THREE.Vector3(0.016, -0.010, 0.036);
  const shadowNight = new THREE.Vector3(-0.026, -0.004, 0.048);

  const hiDay = new THREE.Vector3(0.012, 0.006, -0.004);
  const hiSore = new THREE.Vector3(0.072, 0.026, -0.032);
  const hiNight = new THREE.Vector3(-0.010, 0.008, 0.034);

  const _tmpShadow = new THREE.Vector3();
  const _tmpHi = new THREE.Vector3();

  return {
    render() {
      composer.render();
    },
    setSize(w: number, h: number) {
      composer.setSize(w, h);
    },
    updateAtmosphere(wSiang: number, wSore: number, wMalam: number) {
      const u = gradingPass.uniforms;
      u.uContrast.value = wSiang * 1.07 + wSore * 1.13 + wMalam * 1.15;
      u.uSaturation.value = wSiang * 1.09 + wSore * 1.18 + wMalam * 0.92;
      u.uVignette.value = wSiang * 0.11 + wSore * 0.20 + wMalam * 0.28;

      _tmpShadow
        .set(0, 0, 0)
        .addScaledVector(shadowDay, wSiang)
        .addScaledVector(shadowSore, wSore)
        .addScaledVector(shadowNight, wMalam);
      u.uShadowTint.value.copy(_tmpShadow);

      _tmpHi
        .set(0, 0, 0)
        .addScaledVector(hiDay, wSiang)
        .addScaledVector(hiSore, wSore)
        .addScaledVector(hiNight, wMalam);
      u.uHighlightTint.value.copy(_tmpHi);
    },
    dispose() {
      outputPass.dispose();
      composer.dispose();
    },
  };
}
