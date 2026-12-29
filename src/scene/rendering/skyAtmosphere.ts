import * as THREE from 'three';

export interface SkyAtmosphereInstance {
  group: THREE.Group;
  update: (
    elapsed: number,
    wSiang: number,
    wSore: number,
    wMalam: number,
    sunDir: THREE.Vector3,
    horizonFogColor: THREE.Color,
  ) => void;
  dispose: () => void;
}

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlowColor;
  uniform float uSunGlowStrength;
  uniform float uCloudOpacity;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += noise2(p) * a;
      p = p * 2.07 + vec2(3.1, -1.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = clamp(dir.y, -0.25, 1.0);

    // Smooth atmospheric vertical gradient (horizon matches scene.fog color)
    float tLow = smoothstep(-0.04, 0.28, elev);
    float tHigh = smoothstep(0.22, 0.92, elev);
    vec3 col = mix(uHorizonColor, uMidColor, tLow);
    col = mix(col, uZenithColor, tHigh);

    // Subtle atmospheric scattering halo near sun/moon direction
    float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
    float horizonFactor = 1.0 - smoothstep(0.0, 0.72, max(elev, 0.0));
    float glow = pow(sunAmt, 6.0) * 0.42 + pow(sunAmt, 42.0) * 0.28;
    col += uSunGlowColor * glow * uSunGlowStrength * (0.55 + 0.45 * horizonFactor);

    // Soft wispy high-altitude procedural clouds above the horizon
    if (elev > 0.02 && uCloudOpacity > 0.005) {
      vec2 cloudUv = dir.xz / (elev + 0.22) * 1.15 + vec2(uTime * 0.006, uTime * 0.002);
      float c = fbm(cloudUv);
      float cloudMask = smoothstep(0.50, 0.80, c) * smoothstep(0.02, 0.24, elev) * (1.0 - smoothstep(0.75, 1.0, elev));
      vec3 cloudCol = mix(uHorizonColor * 1.08, vec3(1.0, 0.97, 0.93), 0.55);
      cloudCol = mix(cloudCol, uSunGlowColor, pow(sunAmt, 3.0) * 0.28 * uSunGlowStrength);
      col = mix(col, cloudCol, cloudMask * uCloudOpacity);
    }

    // Subtle horizon band grounding (just below eye line blends cleanly into fog)
    if (elev < 0.0) {
      col = mix(uHorizonColor, col, smoothstep(-0.18, 0.0, elev));
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface DustMote {
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  ampY: number;
  ampX: number;
  scale: number;
}

export function createSkyAtmosphere(): SkyAtmosphereInstance {
  const group = new THREE.Group();
  group.name = 'SkyAtmosphere';

  const skyGeo = new THREE.SphereGeometry(760, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenithColor: { value: new THREE.Color(0x3a7bc8) },
      uMidColor: { value: new THREE.Color(0x7fb4e6) },
      uHorizonColor: { value: new THREE.Color(0x9ec8ea) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.4).normalize() },
      uSunGlowColor: { value: new THREE.Color(0xffe6b3) },
      uSunGlowStrength: { value: 0.42 },
      uCloudOpacity: { value: 0.24 },
      uTime: { value: 0 },
    },
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.renderOrder = -10;
  group.add(skyMesh);

  // Subtle InstancedMesh floating dust motes catching light around the character stage
  const dustCount = 140;
  const dustGeo = new THREE.SphereGeometry(0.028, 6, 6);
  const dustMat = new THREE.MeshBasicMaterial({
    color: 0xfff7e6,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustInst.frustumCulled = false;

  const dustMotes: DustMote[] = [];
  let seed = 88421;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < dustCount; i++) {
    dustMotes.push({
      baseX: (rand() - 0.5) * 30,
      baseY: 0.35 + rand() * 8.2,
      baseZ: (rand() - 0.5) * 26,
      phase: rand() * Math.PI * 2,
      speed: 0.28 + rand() * 0.42,
      ampY: 0.22 + rand() * 0.55,
      ampX: 0.18 + rand() * 0.45,
      scale: 0.55 + rand() * 0.95,
    });
  }
  group.add(dustInst);

  // Pre-allocated color & matrix helpers (zero GC inside tick loop)
  const zenithDay = new THREE.Color(0x2869be);
  const zenithSore = new THREE.Color(0x242e5c);
  const zenithNight = new THREE.Color(0x02050d);

  const midDay = new THREE.Color(0x69aae6);
  const midSore = new THREE.Color(0xa64e5a);
  const midNight = new THREE.Color(0x071226);

  const glowDay = new THREE.Color(0xfff1c4);
  const glowSore = new THREE.Color(0xff8433);
  const glowNight = new THREE.Color(0x88b4ef);

  const dustDay = new THREE.Color(0xffffff);
  const dustSore = new THREE.Color(0xffba75);
  const dustNight = new THREE.Color(0x7ba4dc);

  const _c1 = new THREE.Color();
  const _c2 = new THREE.Color();
  const _c3 = new THREE.Color();
  const _dummy = new THREE.Object3D();

  return {
    group,
    update(elapsed, wSiang, wSore, wMalam, sunDir, horizonFogColor) {
      const u = skyMat.uniforms;
      u.uTime.value = elapsed;
      u.uSunDir.value.copy(sunDir);

      // Keep sky horizon matched cleanly to scene.fog.color
      u.uHorizonColor.value.copy(horizonFogColor);

      _c1.copy(zenithDay).multiplyScalar(wSiang);
      _c2.copy(zenithSore).multiplyScalar(wSore);
      _c3.copy(zenithNight).multiplyScalar(wMalam);
      u.uZenithColor.value.copy(_c1).add(_c2).add(_c3);

      _c1.copy(midDay).multiplyScalar(wSiang);
      _c2.copy(midSore).multiplyScalar(wSore);
      _c3.copy(midNight).multiplyScalar(wMalam);
      u.uMidColor.value.copy(_c1).add(_c2).add(_c3);

      _c1.copy(glowDay).multiplyScalar(wSiang);
      _c2.copy(glowSore).multiplyScalar(wSore);
      _c3.copy(glowNight).multiplyScalar(wMalam);
      u.uSunGlowColor.value.copy(_c1).add(_c2).add(_c3);

      // Strong golden-hour scattering & gentle cool moonlight halo
      u.uSunGlowStrength.value = wSiang * 0.44 + wSore * 0.95 + wMalam * 0.36;
      u.uCloudOpacity.value = wSiang * 0.28 + wSore * 0.38 + wMalam * 0.12;

      // Update floating instanced dust motes
      _c1.copy(dustDay).multiplyScalar(wSiang);
      _c2.copy(dustSore).multiplyScalar(wSore);
      _c3.copy(dustNight).multiplyScalar(wMalam);
      dustMat.color.copy(_c1).add(_c2).add(_c3);
      dustMat.opacity = wSiang * 0.14 + wSore * 0.32 + wMalam * 0.18;

      for (let i = 0; i < dustCount; i++) {
        const m = dustMotes[i];
        const t = elapsed * m.speed + m.phase;
        _dummy.position.set(
          m.baseX + Math.sin(t * 0.7) * m.ampX,
          m.baseY + Math.cos(t * 0.9) * m.ampY,
          m.baseZ + Math.sin(t * 0.5 + 1.3) * m.ampX,
        );
        const pulse = m.scale * (0.85 + 0.15 * Math.sin(t * 1.4));
        _dummy.scale.setScalar(pulse);
        _dummy.updateMatrix();
        dustInst.setMatrixAt(i, _dummy.matrix);
      }
      dustInst.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
    },
  };
}
