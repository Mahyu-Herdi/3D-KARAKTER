import * as THREE from 'three';

export interface SkyBodiesInstance {
  group: THREE.Group;
  skyMesh: THREE.Mesh;
  sunGroup: THREE.Group;
  moonGroup: THREE.Group;
  starsMesh: THREE.Points;
  milkyWayMesh: THREE.Points;
  cloudsGroup: THREE.Group;
  skyUniforms: {
    uZenithColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uMoonDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uCloudAmount: { value: number };
    uStarAmount: { value: number };
    uSpaceMode: { value: number };
    uTime: { value: number };
  };
  update: (
    dt: number,
    elapsed: number,
    params: {
      wSiang: number;
      wSore: number;
      wMalam: number;
      sunDir: THREE.Vector3;
      sunElevationSin: number;
      isSpaceMode: boolean;
    },
  ) => void;
  dispose: () => void;
}

export function buildSkyBodies(): SkyBodiesInstance {
  const group = new THREE.Group();
  group.name = 'SkyBodiesSystem';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Custom GLSL Sky Dome
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color(0x3f87d6) },
    uHorizonColor: { value: new THREE.Color(0xbfdcfa) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() },
    uMoonDir: { value: new THREE.Vector3(-0.4, -0.8, -0.4).normalize() },
    uSunColor: { value: new THREE.Color(0xfff0b8) },
    uCloudAmount: { value: 0.72 },
    uStarAmount: { value: 0.0 },
    uSpaceMode: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uMoonDir;
        uniform vec3 uSunColor;
        uniform float uCloudAmount;
        uniform float uStarAmount;
        uniform float uSpaceMode;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.04;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          float horizonFactor = pow(1.0 - h, 1.85);
          vec3 sky = mix(uZenithColor, uHorizonColor, horizonFactor);

          // Deep outer space blend
          vec3 spaceBg = mix(vec3(0.015, 0.025, 0.065), vec3(0.045, 0.065, 0.14), pow(1.0 - abs(dir.y), 2.5));
          sky = mix(sky, spaceBg, uSpaceMode);

          // Sun disc & warm atmospheric halo (suppressed in space mode)
          float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
          float sunHalo = pow(sunDot, 10.0) * 0.35 + pow(sunDot, 90.0) * 0.65;
          float sunDisc = smoothstep(0.9965, 0.9992, sunDot);
          sky += uSunColor * (sunHalo + sunDisc * 1.1) * (1.0 - uSpaceMode);

          // Moon glow
          float moonDot = max(0.0, dot(dir, normalize(uMoonDir)));
          float moonHalo = pow(moonDot, 28.0) * 0.22;
          sky += vec3(0.55, 0.74, 0.96) * moonHalo * uStarAmount * (1.0 - uSpaceMode);

          // Procedural soft clouds in sky dome
          if (dir.y > 0.04 && uCloudAmount > 0.01 && uSpaceMode < 0.95) {
            vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.35 + vec2(uTime * 0.014, uTime * 0.006);
            float c = fbm(cloudUv);
            float cloudMask = smoothstep(0.52, 0.78, c) * smoothstep(0.04, 0.25, dir.y);
            vec3 cloudCol = mix(vec3(0.98, 0.99, 1.0), uHorizonColor * 1.08, 0.28);
            sky = mix(sky, cloudCol, cloudMask * uCloudAmount * 0.52 * (1.0 - uSpaceMode));
          }

          // Subtle twinkling background shader stars at night or in space
          float starVis = max(uStarAmount, uSpaceMode);
          if (starVis > 0.02) {
            vec2 starUv = vec2(atan(dir.z, dir.x) * 36.0, asin(clamp(dir.y, -1.0, 1.0)) * 36.0);
            vec2 cell = floor(starUv);
            float rnd = hash(cell);
            if (rnd > 0.982) {
              float d = length(fract(starUv) - 0.5);
              float twinkle = 0.65 + 0.35 * sin(uTime * (2.2 + rnd * 4.0) + rnd * 30.0);
              float starPoint = smoothstep(0.24, 0.02, d) * twinkle * smoothstep(-0.1, 0.25, dir.y + uSpaceMode);
              sky += vec3(0.88, 0.94, 1.0) * starPoint * starVis * 0.85;
            }
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    }),
  );

  const skyMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(475, 32, 20)), skyMat);
  skyMesh.name = 'ProceduralSkyDome';
  group.add(skyMesh);

  // 2. 3D Sun Group
  const sunGroup = new THREE.Group();
  sunGroup.name = 'Sun';
  const sunCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffe46b, fog: false }));
  const sunCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(18, 20, 16)), sunCoreMat);
  sunGroup.add(sunCore);

  const sunCoronaMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffa033,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  const sunCorona = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(28, 20, 16)), sunCoronaMat);
  sunGroup.add(sunCorona);
  group.add(sunGroup);

  // 3. 3D Cratered Moon Group
  const moonGroup = new THREE.Group();
  moonGroup.name = 'Moon';
  const moonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xedf4fc, fog: false }));
  const moonCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(13.5, 20, 16)), moonMat);
  moonGroup.add(moonCore);

  const moonHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x86b9ea,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  moonGroup.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(21, 18, 14)), moonHaloMat));

  const craterMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xb6cbe0, fog: false }));
  const craterCoords: [number, number, number, number][] = [
    [3.2, 2.8, 13.1, 2.7],
    [-3.8, -1.9, 12.9, 2.0],
    [-1.1, 4.6, 12.7, 1.5],
    [2.6, -4.1, 12.6, 1.3],
  ];
  craterCoords.forEach(([cx, cy, cz, r]) => {
    const c = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, 0.4, 10)), craterMat);
    c.position.set(cx, cy, cz);
    c.rotation.x = Math.PI / 2;
    moonGroup.add(c);
  });
  group.add(moonGroup);

  // 4. Twinkling 3D Starfield + Subtle Milky Way Band
  let seed = 54321;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const starCount = 720;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const az = rand() * Math.PI * 2;
    const el = -0.35 + rand() * (Math.PI * 0.85);
    const sr = 385 + rand() * 75;
    starPos[i * 3] = Math.cos(az) * Math.cos(el) * sr;
    starPos[i * 3 + 1] = Math.sin(el) * sr;
    starPos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * sr;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      size: 2.3,
      color: 0xf4f8ff,
      transparent: true,
      opacity: 0.0,
      fog: false,
      depthWrite: false,
      sizeAttenuation: false,
    }),
  );
  const starsMesh = new THREE.Points(starGeo, starMat);
  group.add(starsMesh);

  // Milky Way diagonal stardust band
  const mwCount = 520;
  const mwPos = new Float32Array(mwCount * 3);
  for (let i = 0; i < mwCount; i++) {
    const a = rand() * Math.PI * 2;
    const spread = (rand() - 0.5) * 0.24;
    const r = 415 + rand() * 35;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * Math.sin(0.65) * r + spread * 140;
    const z = Math.sin(a) * Math.cos(0.65) * r;
    mwPos[i * 3] = x;
    mwPos[i * 3 + 1] = y;
    mwPos[i * 3 + 2] = z;
  }
  const mwGeo = trackGeo(new THREE.BufferGeometry());
  mwGeo.setAttribute('position', new THREE.BufferAttribute(mwPos, 3));
  const mwMat = trackMat(
    new THREE.PointsMaterial({
      size: 1.7,
      color: 0x9ebef5,
      transparent: true,
      opacity: 0.0,
      fog: false,
      depthWrite: false,
      sizeAttenuation: false,
    }),
  );
  const milkyWayMesh = new THREE.Points(mwGeo, mwMat);
  group.add(milkyWayMesh);

  // 5. Drifting Low-Poly 3D Clouds
  const cloudsGroup = new THREE.Group();
  cloudsGroup.name = 'LowPolyClouds';
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
      transparent: true,
      opacity: 0.85,
    }),
  );
  const puffGeo = trackGeo(new THREE.IcosahedronGeometry(3.4, 1));
  const cloudSpots = [
    [-110, 62, 35, 1.4],
    [-40, 72, -30, 1.6],
    [45, 65, 85, 1.25],
    [115, 74, -55, 1.55],
    [-150, 58, 95, 1.15],
    [20, 76, 25, 1.45],
    [165, 66, 65, 1.35],
    [-68, 78, -98, 1.5],
  ];
  cloudSpots.forEach(([cx, cy, cz, s]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(s);
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    p1.scale.set(1.6, 0.72, 1.1);
    cg.add(p1);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.position.set(3.2, 0.8, 0.6);
    p2.scale.set(1.1, 0.65, 0.9);
    cg.add(p2);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.position.set(-3.0, 0.5, -0.4);
    p3.scale.set(1.0, 0.6, 0.85);
    cg.add(p3);
    cloudsGroup.add(cg);
  });
  group.add(cloudsGroup);

  const cDayZ = new THREE.Color(0x3f87d6);
  const cDayH = new THREE.Color(0xbfdcfa);
  const cGoldZ = new THREE.Color(0x4a5d9c);
  const cGoldH = new THREE.Color(0xffae66);
  const cNightZ = new THREE.Color(0x060b1c);
  const cNightH = new THREE.Color(0x1b2b4a);

  const sunDayCol = new THREE.Color(0xfff1ba);
  const sunGoldCol = new THREE.Color(0xff9c42);
  const sunNightCol = new THREE.Color(0x7ca2d6);

  const coronaDayCol = new THREE.Color(0xff9c38);
  const coronaGoldCol = new THREE.Color(0xff5e24);
  const coronaNightCol = new THREE.Color(0x5275a8);

  const blendThreeColors = (
    out: THREE.Color,
    c1: THREE.Color,
    w1: number,
    c2: THREE.Color,
    w2: number,
    c3: THREE.Color,
    w3: number,
  ) => {
    out.setRGB(
      c1.r * w1 + c2.r * w2 + c3.r * w3,
      c1.g * w1 + c2.g * w2 + c3.g * w3,
      c1.b * w1 + c2.b * w2 + c3.b * w3,
    );
  };

  return {
    group,
    skyMesh,
    sunGroup,
    moonGroup,
    starsMesh,
    milkyWayMesh,
    cloudsGroup,
    skyUniforms,
    update(dt: number, elapsed: number, params) {
      const { wSiang, wSore, wMalam, sunDir, sunElevationSin, isSpaceMode } = params;

      skyUniforms.uTime.value = elapsed;
      skyUniforms.uSunDir.value.copy(sunDir).normalize();
      skyUniforms.uMoonDir.value.copy(sunDir).negate().normalize();
      skyUniforms.uSpaceMode.value = THREE.MathUtils.lerp(
        skyUniforms.uSpaceMode.value,
        isSpaceMode ? 1 : 0,
        1 - Math.exp(-5 * dt),
      );

      blendThreeColors(skyUniforms.uZenithColor.value, cDayZ, wSiang, cGoldZ, wSore, cNightZ, wMalam);
      blendThreeColors(skyUniforms.uHorizonColor.value, cDayH, wSiang, cGoldH, wSore, cNightH, wMalam);
      blendThreeColors(skyUniforms.uSunColor.value, sunDayCol, wSiang, sunGoldCol, wSore, sunNightCol, wMalam);

      const targetCloudAmt = wSiang * 0.85 + wSore * 0.72 + wMalam * 0.16;
      skyUniforms.uCloudAmount.value = targetCloudAmt;
      skyUniforms.uStarAmount.value = Math.max(wMalam, wSore * 0.18);

      // Position sun & moon along celestial orbit
      const orbitR = 395;
      sunGroup.position.copy(sunDir).multiplyScalar(orbitR);
      moonGroup.position.copy(sunDir).multiplyScalar(-orbitR);

      sunGroup.visible = !isSpaceMode && sunElevationSin > -0.12;
      moonGroup.visible = !isSpaceMode && -sunElevationSin > -0.12;
      moonGroup.lookAt(0, 0, 0);

      sunCoreMat.color.copy(skyUniforms.uSunColor.value);
      blendThreeColors(sunCoronaMat.color, coronaDayCol, wSiang, coronaGoldCol, wSore, coronaNightCol, wMalam);

      // Starfield twinkle & visibility
      const starOp = isSpaceMode ? 0.95 : wMalam * 0.92 + wSore * 0.14;
      const twinkle = 0.88 + Math.sin(elapsed * 2.4) * 0.12;
      starMat.opacity = starOp * twinkle;
      starsMesh.visible = starMat.opacity > 0.015;
      starsMesh.rotation.y += dt * 0.004;

      mwMat.opacity = isSpaceMode ? 0.42 : wMalam * 0.24;
      milkyWayMesh.visible = mwMat.opacity > 0.015;
      milkyWayMesh.rotation.y += dt * 0.004;

      // Drifting 3D clouds
      cloudsGroup.visible = !isSpaceMode;
      cloudMat.opacity = isSpaceMode ? 0 : 0.22 + (wSiang * 0.68 + wSore * 0.56);
      cloudMat.color
        .setHex(0xffffff)
        .lerp(new THREE.Color(0xffb885), wSore * 0.55)
        .lerp(new THREE.Color(0x2a3b59), wMalam * 0.72);
      for (let i = 0; i < cloudsGroup.children.length; i++) {
        const c = cloudsGroup.children[i];
        c.position.x += dt * 1.4;
        if (c.position.x > 220) c.position.x = -220;
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
