import * as THREE from 'three';

export interface WildlifeAnimator {
  update: (dt: number, elapsed: number) => void;
}

/** Smooth sculpted flying bird (white egret / swallow style) with animated flapping curved wings */
function createSculptedBird(
  bodyMat: THREE.Material,
  beakMat: THREE.Material,
  wingMat: THREE.Material,
  scale: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): { root: THREE.Group; wingL: THREE.Group; wingR: THREE.Group } {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Tapered organic teardrop fuselage
  const bodyPts = [
    new THREE.Vector2(0, -0.34),
    new THREE.Vector2(0.06, -0.22),
    new THREE.Vector2(0.088, -0.04),
    new THREE.Vector2(0.072, 0.14),
    new THREE.Vector2(0.036, 0.28),
    new THREE.Vector2(0, 0.32),
  ];
  const bodyGeo = trackGeo(new THREE.LatheGeometry(bodyPts, 12));
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  root.add(body);

  // Slender neck + head + pointed beak
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 10, 8)), bodyMat);
  head.position.set(0, 0.03, 0.33);
  root.add(head);

  const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.018, 0.12, 8)), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.025, 0.42);
  root.add(beak);

  // Graceful fanned tail feathers
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(-0.1, -0.22);
  tailShape.quadraticCurveTo(0, -0.26, 0.1, -0.22);
  tailShape.closePath();
  const tailGeo = trackGeo(new THREE.ShapeGeometry(tailShape, 8));
  tailGeo.rotateX(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, wingMat);
  tail.position.set(0, 0.01, -0.24);
  root.add(tail);

  // Sculpted curved arched wings (left & right hinged pivots)
  const makeWing = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.05, 0.025, 0.06);
    root.add(pivot);

    const wShape = new THREE.Shape();
    wShape.moveTo(0, 0.1);
    wShape.quadraticCurveTo(side * 0.28, 0.14, side * 0.68, -0.02);
    wShape.quadraticCurveTo(side * 0.48, -0.18, side * 0.22, -0.12);
    wShape.quadraticCurveTo(side * 0.1, -0.1, 0, -0.08);
    wShape.closePath();
    const wGeo = trackGeo(new THREE.ExtrudeGeometry(wShape, { depth: 0.018, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }));
    wGeo.rotateX(-Math.PI / 2);
    const wing = new THREE.Mesh(wGeo, wingMat);
    wing.position.y = -0.009;
    pivot.add(wing);
    return pivot;
  };

  return { root, wingL: makeWing(-1), wingR: makeWing(1) };
}

/** Flock of flying birds soaring gracefully across wide scenic arcs */
export function buildFlyingBirdFlock(
  parent: THREE.Object3D,
  options: {
    count: number;
    center: [number, number, number];
    radiusX: number;
    radiusZ: number;
    baseY: number;
    bodyColor: number;
    wingColor: number;
    beakColor?: number;
    scale?: number;
    speed?: number;
  },
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): WildlifeAnimator {
  const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: options.bodyColor, roughness: 0.72 }));
  const wingMat = trackMat(new THREE.MeshStandardMaterial({ color: options.wingColor, roughness: 0.68, side: THREE.DoubleSide }));
  const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: options.beakColor ?? 0xd97706, roughness: 0.5 }));

  const flock: Array<{
    bird: ReturnType<typeof createSculptedBird>;
    phase: number;
    rx: number;
    rz: number;
    yOff: number;
    speed: number;
    flapFreq: number;
  }> = [];

  for (let i = 0; i < options.count; i++) {
    const sc = (options.scale ?? 1.0) * (0.82 + ((i * 37) % 10) * 0.04);
    const bird = createSculptedBird(bodyMat, beakMat, wingMat, sc, trackGeo);
    parent.add(bird.root);
    flock.push({
      bird,
      phase: (i / options.count) * Math.PI * 2 + i * 0.25,
      rx: options.radiusX * (0.72 + ((i * 19) % 7) * 0.08),
      rz: options.radiusZ * (0.72 + ((i * 29) % 7) * 0.08),
      yOff: ((i * 13) % 5) * 0.85,
      speed: (options.speed ?? 0.22) * (0.88 + (i % 3) * 0.1),
      flapFreq: 4.8 + (i % 4) * 0.55,
    });
  }

  return {
    update: (_dt, elapsed) => {
      flock.forEach((f) => {
        const a = elapsed * f.speed + f.phase;
        const x = options.center[0] + Math.cos(a) * f.rx;
        const z = options.center[2] + Math.sin(a * 0.88) * f.rz;
        const y = options.baseY + f.yOff + Math.sin(elapsed * 1.15 + f.phase) * 0.65;

        const nextA = a + 0.06;
        const nx = options.center[0] + Math.cos(nextA) * f.rx;
        const nz = options.center[2] + Math.sin(nextA * 0.88) * f.rz;

        f.bird.root.position.set(x, y, z);
        f.bird.root.rotation.order = 'YXZ';
        f.bird.root.rotation.y = Math.atan2(nx - x, nz - z);
        f.bird.root.rotation.z = Math.sin(a) * 0.24;

        // Graceful alternating soaring & flapping wing rhythm
        const glide = 0.55 + 0.45 * Math.sin(elapsed * 0.65 + f.phase);
        const flap = Math.sin(elapsed * f.flapFreq + f.phase) * 0.68 * glide + 0.1;
        f.bird.wingL.rotation.z = flap;
        f.bird.wingR.rotation.z = -flap;
      });
    },
  };
}

/** Cute smooth sculpted Indonesian farm duck (bebek sawah) */
function createSculptedDuck(
  featherMat: THREE.Material,
  accentMat: THREE.Material,
  billMat: THREE.Material,
  eyeMat: THREE.Material,
  showFeet: boolean,
  scale: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): { root: THREE.Group; headPivot: THREE.Group } {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Plump smooth rounded oval duck body
  const bodyPts = [
    new THREE.Vector2(0, -0.26),
    new THREE.Vector2(0.11, -0.18),
    new THREE.Vector2(0.16, -0.02),
    new THREE.Vector2(0.15, 0.12),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0, 0.26),
  ];
  const bodyGeo = trackGeo(new THREE.LatheGeometry(bodyPts, 16));
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, featherMat);
  body.position.set(0, showFeet ? 0.19 : 0.05, 0);
  body.scale.set(0.95, 0.8, 1.08);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Upturned fluffy tail tip
  const tailGeo = trackGeo(new THREE.ConeGeometry(0.068, 0.15, 10));
  const tail = new THREE.Mesh(tailGeo, accentMat);
  tail.position.set(0, (showFeet ? 0.19 : 0.05) + 0.08, -0.26);
  tail.rotation.x = -0.82;
  root.add(tail);

  // Folded side wings
  ([-1, 1] as const).forEach((s) => {
    const wGeo = trackGeo(new THREE.SphereGeometry(0.115, 12, 10));
    const w = new THREE.Mesh(wGeo, accentMat);
    w.scale.set(0.45, 0.72, 1.48);
    w.position.set(s * 0.135, (showFeet ? 0.19 : 0.05) + 0.02, -0.02);
    w.rotation.z = s * -0.12;
    root.add(w);
  });

  // Curved neck + head pivot (bobbing gently while swimming or walking!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, (showFeet ? 0.19 : 0.05) + 0.07, 0.18);
  root.add(headPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.12, 0.045),
    new THREE.Vector3(0, 0.24, 0.02),
  ]);
  const neck = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(neckCurve, 10, 0.058, 10, false)), featherMat);
  neck.castShadow = true;
  headPivot.add(neck);

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082, 14, 12)), featherMat);
  head.scale.set(0.95, 0.92, 1.08);
  head.position.set(0, 0.265, 0.028);
  head.castShadow = true;
  headPivot.add(head);

  // Cute flat orange duck bill
  const billGeo = trackGeo(new THREE.SphereGeometry(0.052, 12, 8));
  const bill = new THREE.Mesh(billGeo, billMat);
  bill.scale.set(0.9, 0.36, 1.42);
  bill.position.set(0, 0.245, 0.125);
  headPivot.add(bill);

  // Glossy dark bead eyes
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.014, 8, 8));
  ([-0.06, 0.06] as const).forEach((ex) => {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(ex, 0.285, 0.078);
    headPivot.add(e);
  });

  // Webbed orange feet for walking ducks on grass/bund
  if (showFeet) {
    ([-0.065, 0.065] as const).forEach((fx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 8)), billMat);
      leg.position.set(fx, 0.055, 0);
      root.add(leg);
      const foot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 6)), billMat);
      foot.scale.set(0.92, 0.24, 1.38);
      foot.position.set(fx, 0.01, 0.03);
      root.add(foot);
    });
  }

  return { root, headPivot };
}

export interface DuckSpot {
  x: number;
  y: number;
  z: number;
  radius: number;
  speed: number;
  phase: number;
  isWhite?: boolean;
  onWater?: boolean;
  scale?: number;
}

/** Flock of paddling/waddling Indonesian ducks with subtle expanding water ripples */
export function buildDuckFlock(
  parent: THREE.Object3D,
  spots: DuckSpot[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): WildlifeAnimator {
  const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.78 }));
  const whiteAccent = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8deca, roughness: 0.8 }));
  const brownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f6b46, roughness: 0.82 }));
  const brownAccent = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c422a, roughness: 0.84 }));
  const billMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea7e1f, roughness: 0.48 }));
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.18 }));
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.22, 0.28, 24));
  rippleGeo.rotateX(-Math.PI / 2);

  const items = spots.map((s) => {
    const duck = createSculptedDuck(
      s.isWhite ? whiteMat : brownMat,
      s.isWhite ? whiteAccent : brownAccent,
      billMat,
      eyeMat,
      !s.onWater,
      s.scale ?? 1.0,
      trackGeo,
    );
    parent.add(duck.root);

    let rippleMesh: THREE.Mesh | null = null;
    let rippleMat: THREE.MeshBasicMaterial | null = null;
    if (s.onWater) {
      rippleMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        }),
      );
      rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
      rippleMesh.position.set(s.x, s.y + 0.006, s.z);
      parent.add(rippleMesh);
    }

    return { spec: s, duck, rippleMesh, rippleMat };
  });

  return {
    update: (_dt, elapsed) => {
      items.forEach(({ spec, duck, rippleMesh, rippleMat }) => {
        const a = elapsed * spec.speed + spec.phase;
        const x = spec.x + Math.cos(a) * spec.radius;
        const z = spec.z + Math.sin(a * 0.9) * spec.radius * 0.8;
        const nx = spec.x + Math.cos(a + 0.08) * spec.radius;
        const nz = spec.z + Math.sin((a + 0.08) * 0.9) * spec.radius * 0.8;

        const bob = spec.onWater
          ? Math.sin(elapsed * 2.4 + spec.phase) * 0.015
          : Math.abs(Math.sin(elapsed * 5.2 + spec.phase)) * 0.025;

        duck.root.position.set(x, spec.y + bob, z);
        duck.root.rotation.y = Math.atan2(nx - x, nz - z);
        duck.root.rotation.z = spec.onWater
          ? Math.sin(elapsed * 1.9 + spec.phase) * 0.04
          : Math.sin(elapsed * 5.2 + spec.phase) * 0.095;
        duck.headPivot.rotation.x = Math.sin(elapsed * 2.6 + spec.phase) * 0.14;

        if (rippleMesh && rippleMat) {
          const rProg = (elapsed * 0.55 + spec.phase) % 1;
          rippleMesh.position.set(x, spec.y + 0.008, z);
          rippleMesh.scale.setScalar(0.85 + rProg * 1.85);
          rippleMat.opacity = (1 - rProg) * 0.28;
        }
      });
    },
  };
}

/** Radiant glowing visible sun disk + soft atmospheric halo rings for scenic backdrops */
export function buildScenicSun(
  parent: THREE.Object3D,
  position: [number, number, number],
  sunColor: number,
  haloColor: number,
  radius: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex?: <T extends THREE.Texture>(t: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(position[0], position[1], position[2]);
  parent.add(g);

  const coreMat = trackMat(new THREE.MeshBasicMaterial({ color: sunColor }));
  const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(radius, 28, 20)), coreMat);
  g.add(core);

  const makeGlowSprite = (sc: number, op: number, hex: number) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    const col = new THREE.Color(hex);
    const r = Math.round(col.r * 255);
    const gr = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    grad.addColorStop(0, `rgba(${r},${gr},${b},1.0)`);
    grad.addColorStop(0.32, `rgba(${r},${gr},${b},0.55)`);
    grad.addColorStop(0.68, `rgba(${r},${gr},${b},0.16)`);
    grad.addColorStop(1, `rgba(${r},${gr},${b},0.0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const rawTex = new THREE.CanvasTexture(c);
    rawTex.colorSpace = THREE.SRGBColorSpace;
    const tex = trackTex ? trackTex(rawTex) : rawTex;
    const spMat = trackMat(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: op,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const sp = new THREE.Sprite(spMat);
    sp.scale.set(sc, sc, 1);
    g.add(sp);
  };

  makeGlowSprite(radius * 4.8, 0.72, haloColor);
  makeGlowSprite(radius * 9.2, 0.35, haloColor);

  return g;
}
