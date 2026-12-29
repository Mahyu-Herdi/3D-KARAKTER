import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ArmadaId, Expression, Pose } from '../../types';

export const UFO_SCALE = 1.85;
export const ROKET_SCALE = 2.15;
export const ASTRONOT_SCALE = 1.12;
export const ROBOT_SCALE = 2.7;

export interface ArmadaRig {
  id: ArmadaId;
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  targetX: number;
  targetZ: number;
  targetRotY: number;
  update: (
    dt: number,
    elapsed: number,
    pose: Pose,
    expr: Expression,
    talking: boolean,
  ) => void;
}

export interface ArmadaGroupController {
  rigs: ArmadaRig[];
  byId: Record<ArmadaId, ArmadaRig>;
  roketParts?: {
    shipPivot: THREE.Group;
    setForceCanopyOpen: (open: boolean) => void;
    setEngineState: (state: 'auto' | 'running' | 'off') => void;
  };
  robotParts?: {
    spineGroup: THREE.Group;
    hipsGroup: THREE.Group;
    setForceHatchOpen: (open: boolean) => void;
    setCombatMode: (enabled: boolean) => void;
    setShieldActive: (enabled: boolean) => void;
  };
  dispose: () => void;
}

type ErbeaBadgeStyle = 'rocket' | 'astronaut' | 'robot' | 'ufo';

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacing: number,
) {
  let totalWidth = 0;
  for (let i = 0; i < text.length; i++) {
    totalWidth += ctx.measureText(text[i]).width;
    if (i < text.length - 1) totalWidth += letterSpacing;
  }
  let x = centerX - totalWidth * 0.5;
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], x, y);
    x += ctx.measureText(text[i]).width + letterSpacing;
  }
}

/**
 * Generates custom typographic "ERBEA INDUSTRI" emblems styled uniquely
 * for each Armada asset (no external image logo).
 */
function makeErbeaIndustriTexture(
  style: ErbeaBadgeStyle,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = style === 'ufo' ? 128 : 224;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textBaseline = 'middle';

    if (style === 'rocket') {
      // Rounded brushed-titanium ERBEA plate with amber-gold stripe (clean alpha corners)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(6, 6, 500, 212, 34);
      ctx.clip();

      ctx.fillStyle = '#252b34';
      ctx.fillRect(0, 0, 512, 224);

      ctx.strokeStyle = '#9aa5b4';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(10, 10, 492, 204, 30);
      ctx.stroke();

      // Amber-gold trim stripe
      ctx.fillStyle = '#eab308';
      ctx.fillRect(32, 124, 448, 9);

      ctx.fillStyle = '#eef2f6';
      ctx.font = '900 88px "Arial Black", "Helvetica Neue", Arial, sans-serif';
      drawSpacedText(ctx, 'ERBEA', 256, 78, 10);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 40px "Helvetica Neue", Arial, sans-serif';
      drawSpacedText(ctx, 'INDUSTRI', 256, 174, 14);
      ctx.restore();
    } else if (style === 'astronaut') {
      // Official NASA-inspired dark navy embroidered mission patch with gold border
      ctx.fillStyle = '#101c31';
      ctx.fillRect(0, 0, 512, 224);

      ctx.strokeStyle = '#e5b94c';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 492, 204);
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, 464, 176);

      // Tiny orbital chevron accent
      ctx.fillStyle = '#c2382b';
      ctx.fillRect(36, 114, 440, 8);

      ctx.fillStyle = '#f8f6f0';
      ctx.font = '800 84px Impact, "Arial Narrow", "Trebuchet MS", sans-serif';
      drawSpacedText(ctx, 'ERBEA', 256, 76, 10);

      ctx.fillStyle = '#f2ca5c';
      ctx.font = '700 42px "Trebuchet MS", "Arial Narrow", sans-serif';
      drawSpacedText(ctx, 'INDUSTRI', 256, 160, 10);
    } else if (style === 'robot') {
      // Heavy industrial mecha slanted armor plate with cyan/gold chamfer accents
      ctx.fillStyle = '#121720';
      ctx.fillRect(0, 0, 512, 224);

      // Glowing cyan & gold tech border frame
      ctx.strokeStyle = '#4df4ff';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 496, 208);

      // Corner hazard gold triangles
      ctx.fillStyle = '#e6b43c';
      ctx.fillRect(16, 16, 44, 14);
      ctx.fillRect(452, 16, 44, 14);
      ctx.fillRect(16, 194, 44, 14);
      ctx.fillRect(452, 194, 44, 14);

      // Bold slanted mecha display typography
      ctx.save();
      ctx.transform(1, 0, -0.18, 1, 22, 0);
      ctx.fillStyle = '#eef6ff';
      ctx.font = '900 94px "Arial Black", Impact, sans-serif';
      drawSpacedText(ctx, 'ERBEA', 248, 84, 8);
      ctx.restore();

      ctx.fillStyle = '#4df4ff';
      ctx.font = '800 42px "Courier New", monospace';
      drawSpacedText(ctx, 'INDUSTRI', 256, 166, 10);
    } else {
      // Alien-futuristic sci-fi monospace plate for UFO hull
      ctx.fillStyle = 'rgba(18, 28, 36, 0.88)';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#5cffc8';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, 500, 116);

      ctx.fillStyle = '#6dffce';
      ctx.font = '700 42px "Courier New", Consolas, monospace';
      drawSpacedText(ctx, 'ERBEA INDUSTRI', 256, 64, 3);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;
  return texture;
}

export function buildArmadaGroup(
  scene: THREE.Scene,
  contactTex: THREE.Texture,
  maxAniso: number,
  initialShadowOpacity: number,
): ArmadaGroupController {
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposablesTex.push(t);
    return t;
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    radius = 0.03,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const r = Math.min(radius, w * 0.42, h * 0.42, d * 0.42);
    const geo = trackGeo(new RoundedBoxGeometry(w, h, d, 2, r));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addCyl = (
    parent: THREE.Object3D,
    rt: number,
    rb: number,
    h: number,
    seg: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    castShadow = true,
  ) => {
    const geo = trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const makeShadow = (sx: number, sz: number) => {
    const m = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: initialShadowOpacity,
        depthWrite: false,
      }),
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.0, 2.0)), m);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.y = 0.012;
    mesh.scale.set(sx, sz, 1);
    scene.add(mesh);
    return mesh;
  };

  const damp = THREE.MathUtils.damp;

  // Bespoke typographic "ERBEA INDUSTRI" emblems for each Armada asset
  const rocketTex = trackTex(makeErbeaIndustriTexture('rocket', maxAniso));
  const suitTex = trackTex(makeErbeaIndustriTexture('astronaut', maxAniso));
  const robotTex = trackTex(makeErbeaIndustriTexture('robot', maxAniso));
  const ufoTex = trackTex(makeErbeaIndustriTexture('ufo', maxAniso));

  const matRocketLogo = trackMat(
    new THREE.MeshStandardMaterial({
      map: rocketTex,
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.42,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const matSuitLogo = trackMat(
    new THREE.MeshStandardMaterial({
      map: suitTex,
      roughness: 0.46,
    }),
  );
  const matRobotLogo = trackMat(
    new THREE.MeshStandardMaterial({
      map: robotTex,
      roughness: 0.34,
      metalness: 0.25,
    }),
  );
  const matUfoLogo = trackMat(
    new THREE.MeshStandardMaterial({
      map: ufoTex,
      emissive: 0x168062,
      emissiveIntensity: 0.42,
      transparent: true,
      roughness: 0.24,
      metalness: 0.3,
    }),
  );

  // =========================================================================
  // 1. UFO (Piring terbang metalik futuristik + kubah kaca + sinar traktor)
  // =========================================================================
  function buildUfo(): ArmadaRig {
    const root = new THREE.Group();
    root.name = 'Armada_UFO';
    root.scale.setScalar(UFO_SCALE);
    scene.add(root);
    const contactShadow = makeShadow(2.4 * UFO_SCALE, 2.4 * UFO_SCALE);

    const matHull = trackMat(new THREE.MeshStandardMaterial({ color: 0xb7c2cb, roughness: 0.28, metalness: 0.72 }));
    const matHullDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4652, roughness: 0.36, metalness: 0.65 }));
    const matTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.42, metalness: 0.5 }));
    const matDome = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x57ffd1,
        emissive: 0x168068,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.46,
        roughness: 0.08,
        metalness: 0.2,
      }),
    );
    const matAlienPilot = trackMat(new THREE.MeshStandardMaterial({ color: 0x5e7d52, roughness: 0.5 }));
    const matAlienEye = trackMat(new THREE.MeshStandardMaterial({ color: 0x050806, roughness: 0.1, metalness: 0.5 }));
    const matGlowCyan = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4df9ff,
        emissive: 0x14d4df,
        emissiveIntensity: 1.5,
        roughness: 0.18,
      }),
    );
    const matGlowGreen = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x76ff58,
        emissive: 0x37d81c,
        emissiveIntensity: 1.45,
        roughness: 0.2,
      }),
    );

    const saucerPivot = new THREE.Group();
    saucerPivot.position.set(0, 2.25, 0);
    root.add(saucerPivot);

    // Main metallic saucer disc (layered beveled cylinder)
    const lowerHull = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.35, 1.35, 0.46, 16)), matHullDark);
    lowerHull.position.y = -0.18;
    lowerHull.castShadow = true;
    lowerHull.receiveShadow = true;
    saucerPivot.add(lowerHull);

    const upperHull = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.22, 2.48, 0.44, 16)), matHull);
    upperHull.position.y = 0.24;
    upperHull.castShadow = true;
    upperHull.receiveShadow = true;
    saucerPivot.add(upperHull);

    const rimBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.56, 2.56, 0.14, 16)), matTrim);
    rimBand.position.y = 0.03;
    rimBand.castShadow = true;
    saucerPivot.add(rimBand);

    // Subtle sci-fi "ERBEA INDUSTRI" nameplate angled along front & rear hull slope
    const ufoPlateGeo = trackGeo(new THREE.PlaneGeometry(1.18, 0.30));
    const ufoPlateF = new THREE.Mesh(ufoPlateGeo, matUfoLogo);
    ufoPlateF.position.set(0, 0.29, 1.88);
    ufoPlateF.rotation.x = -1.24;
    saucerPivot.add(ufoPlateF);
    const ufoPlateB = new THREE.Mesh(ufoPlateGeo, matUfoLogo);
    ufoPlateB.position.set(0, 0.29, -1.88);
    ufoPlateB.rotation.set(1.24, Math.PI, 0);
    saucerPivot.add(ufoPlateB);

    // Spinning perimeter glowing UFO beacon lights
    const ringLights = new THREE.Group();
    saucerPivot.add(ringLights);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bulb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 0.14, 0.22)),
        i % 2 === 0 ? matGlowCyan : matGlowGreen,
      );
      bulb.position.set(Math.cos(a) * 2.48, 0.03, Math.sin(a) * 2.48);
      bulb.rotation.y = -a;
      ringLights.add(bulb);
    }

    // Bottom central core thruster + landing pad emitter ring
    const emitterRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.72, 0.22, 12)), matGlowGreen);
    emitterRing.position.y = -0.45;
    saucerPivot.add(emitterRing);

    // Glass dome canopy + cute/eerie little alien piloting inside!
    const domeGeo = trackGeo(new THREE.SphereGeometry(1.06, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52));
    const dome = new THREE.Mesh(domeGeo, matDome);
    dome.position.y = 0.42;
    saucerPivot.add(dome);

    const pilot = new THREE.Group();
    pilot.position.set(0, 0.44, 0);
    saucerPivot.add(pilot);
    addBox(pilot, 0.42, 0.34, 0.34, matAlienPilot, 0, 0.16, 0, 0.08);
    addBox(pilot, 0.52, 0.46, 0.50, matAlienPilot, 0, 0.52, 0, 0.12);
    addBox(pilot, 0.16, 0.19, 0.06, matAlienEye, -0.13, 0.50, 0.24, 0.03);
    addBox(pilot, 0.16, 0.19, 0.06, matAlienEye, 0.13, 0.50, 0.24, 0.03);

    // Translucent alien abduction tractor beam cone
    const matBeam = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x57ff89,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.70, 1.95, 2.25, 16, 1, true)), matBeam);
    beam.position.y = -1.52;
    saucerPivot.add(beam);

    return {
      id: 'ufo',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose) {
        const hover = (pose === 'walk' ? 2.85 : 2.25) + Math.sin(elapsed * 2.1) * 0.18;
        saucerPivot.position.y = damp(saucerPivot.position.y, hover, 6, dt);
        saucerPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.045;
        saucerPivot.rotation.x = pose === 'walk' ? 0.14 : Math.cos(elapsed * 1.1) * 0.03;
        ringLights.rotation.y += dt * (pose === 'walk' ? 3.2 : 1.1);
        pilot.rotation.y = Math.sin(elapsed * 1.3) * 0.35;

        const beamOn = pose === 'walk' || pose === 'wave';
        beam.visible = true;
        matBeam.opacity = damp(
          matBeam.opacity,
          beamOn ? 0.22 + Math.sin(elapsed * 7) * 0.06 : 0.07 + Math.sin(elapsed * 3) * 0.02,
          6,
          dt,
        );
        const s = Math.max(1.4, 2.4 - (hover - 2.25) * 0.45) * UFO_SCALE;
        contactShadow.scale.set(s, s, 1);
      },
    };
  }

  // =========================================================================
  // 2. PESAWAT ANGKASA ERBEA (Skala 1:1 Muat Bayu & Zezen!)
  // =========================================================================
  function buildRoket(): {
    rig: ArmadaRig;
    shipPivot: THREE.Group;
    setForceCanopyOpen: (open: boolean) => void;
    setEngineState: (state: 'auto' | 'running' | 'off') => void;
  } {
    const root = new THREE.Group();
    root.name = 'Armada_Pesawat_Angkasa_ERBEA';
    root.scale.setScalar(ROKET_SCALE);
    scene.add(root);
    const contactShadow = makeShadow(4.2 * ROKET_SCALE, 3.6 * ROKET_SCALE);
    let forceCanopyOpen = false;
    let engineState: 'auto' | 'running' | 'off' = 'auto';

    const matTitanium = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc2cad4, roughness: 0.22, metalness: 0.72 }),
    );
    const matChrome = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe4eaf1, roughness: 0.14, metalness: 0.84 }),
    );
    const matGunmetal = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b434f, roughness: 0.42, metalness: 0.56 }),
    );
    const matDarkCore = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.55, metalness: 0.38 }),
    );
    const matYellow = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.34, metalness: 0.24 }),
    );
    const matCopper = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc25e18, roughness: 0.30, metalness: 0.72 }),
    );
    const matSeat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.78, metalness: 0.08 }),
    );
    const matSeatTrim = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x525a66, roughness: 0.62, metalness: 0.22 }),
    );
    const matCanopyGlass = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        emissive: 0x0f172a,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.30,
        roughness: 0.05,
        metalness: 0.26,
        depthWrite: false,
      }),
    );
    const matHud = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      }),
    );
    const matLaserGreen = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        emissive: 0x22c55e,
        emissiveIntensity: 0.85,
        roughness: 0.16,
      }),
    );
    const matIonRing = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.15,
        roughness: 0.14,
      }),
    );
    const matFlameOuter = trackMat(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 }),
    );
    const matFlameCore = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.96 }),
    );

    const shipPivot = new THREE.Group();
    root.add(shipPivot);

    // ---- RETRACTABLE TRI-LANDING GEAR (Flush at y = 0) ----
    const gearGroup = new THREE.Group();
    shipPivot.add(gearGroup);
    const gearSpots: [number, number, number][] = [
      [0, 2.35, 0.14],
      [-0.95, -0.78, -0.10],
      [0.95, -0.78, -0.10],
    ];
    for (const [gx, gz, tiltX] of gearSpots) {
      addCyl(gearGroup, 0.065, 0.085, 0.56, 10, matGunmetal, gx, 0.30, gz, tiltX);
      addBox(gearGroup, 0.32, 0.07, 0.48, matDarkCore, gx, 0.035, gz + tiltX * 0.2, 0.025);
    }

    // ---- 1. CONTINUOUS SCULPTED ROUNDED OVAL FUSELAGE (Nose -> Cockpit Cradle -> Tail!) ----
    // Smooth teardrop-oval cross-sections ("bulat melonjong") from z = +3.96 to z = -5.20
    type FuselageStation = {
      z: number;
      yc: number;
      rx: number;
      ryTop: number;
      ryBot: number;
      innerRx: number;
    };

    const noseStations: FuselageStation[] = [
      { z: 3.96, yc: 0.86, rx: 0.02, ryTop: 0.02, ryBot: 0.02, innerRx: 0 },
      { z: 3.84, yc: 0.86, rx: 0.14, ryTop: 0.11, ryBot: 0.12, innerRx: 0 },
      { z: 3.6, yc: 0.865, rx: 0.3, ryTop: 0.19, ryBot: 0.22, innerRx: 0 },
      { z: 3.22, yc: 0.87, rx: 0.48, ryTop: 0.24, ryBot: 0.29, innerRx: 0 },
      { z: 2.72, yc: 0.875, rx: 0.66, ryTop: 0.285, ryBot: 0.345, innerRx: 0 },
      { z: 2.44, yc: 0.878, rx: 0.74, ryTop: 0.3, ryBot: 0.368, innerRx: 0 },
      { z: 2.15, yc: 0.88, rx: 0.81, ryTop: 0.31, ryBot: 0.385, innerRx: 0 },
      { z: 1.62, yc: 0.885, rx: 0.9, ryTop: 0.31, ryBot: 0.405, innerRx: 0 },
      { z: 1.26, yc: 0.89, rx: 0.93, ryTop: 0.29, ryBot: 0.415, innerRx: 0.66 },
    ];

    const cockpitStations: FuselageStation[] = [
      { z: 1.26, yc: 0.89, rx: 0.93, ryTop: 0.29, ryBot: 0.415, innerRx: 0.66 },
      { z: 0.92, yc: 0.885, rx: 0.955, ryTop: 0.295, ryBot: 0.425, innerRx: 0.66 },
      { z: 0.48, yc: 0.88, rx: 0.96, ryTop: 0.3, ryBot: 0.43, innerRx: 0.66 },
      { z: -0.16, yc: 0.88, rx: 0.91, ryTop: 0.29, ryBot: 0.415, innerRx: 0.62 },
      { z: -0.78, yc: 0.885, rx: 0.82, ryTop: 0.275, ryBot: 0.395, innerRx: 0.56 },
      { z: -1.36, yc: 0.89, rx: 0.72, ryTop: 0.27, ryBot: 0.37, innerRx: 0.52 },
    ];

    const tailStations: FuselageStation[] = [
      { z: -1.36, yc: 0.89, rx: 0.72, ryTop: 0.27, ryBot: 0.37, innerRx: 0.52 },
      { z: -1.78, yc: 0.895, rx: 0.62, ryTop: 0.265, ryBot: 0.34, innerRx: 0 },
      { z: -2.4, yc: 0.905, rx: 0.46, ryTop: 0.24, ryBot: 0.285, innerRx: 0 },
      { z: -3.2, yc: 0.92, rx: 0.29, ryTop: 0.195, ryBot: 0.21, innerRx: 0 },
      { z: -4.15, yc: 0.935, rx: 0.145, ryTop: 0.12, ryBot: 0.125, innerRx: 0 },
      { z: -4.85, yc: 0.945, rx: 0.06, ryTop: 0.055, ryBot: 0.055, innerRx: 0 },
      { z: -5.2, yc: 0.95, rx: 0.015, ryTop: 0.015, ryBot: 0.015, innerRx: 0 },
    ];

    // Closed 360-degree oval fuselage loft (for nose cone & tail stinger)
    const createClosedOvalLoft = (stations: FuselageStation[], segs = 36, capFront = true, capBack = true) => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      const rows = stations.length;

      for (let r = 0; r < rows; r++) {
        const st = stations[r];
        const v = r / Math.max(1, rows - 1);
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const ang = u * Math.PI * 2;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const x = ca * st.rx;
          const ry = sa >= 0 ? st.ryTop : st.ryBot;
          const y = st.yc + sa * ry;
          positions.push(x, y, st.z);
          uvs.push(u, v);
        }
      }

      for (let r = 0; r < rows - 1; r++) {
        for (let s = 0; s < segs; s++) {
          const a = r * (segs + 1) + s;
          const b = a + 1;
          const c = a + segs + 1;
          const d = c + 1;
          indices.push(a, d, b, a, c, d);
        }
      }

      if (capFront) {
        const cIdx = positions.length / 3;
        positions.push(0, stations[0].yc, stations[0].z);
        uvs.push(0.5, 0);
        for (let s = 0; s < segs; s++) {
          indices.push(cIdx, s + 1, s);
        }
      }
      if (capBack) {
        const last = (rows - 1) * (segs + 1);
        const cIdx = positions.length / 3;
        positions.push(0, stations[rows - 1].yc, stations[rows - 1].z);
        uvs.push(0.5, 1);
        for (let s = 0; s < segs; s++) {
          indices.push(cIdx, last + s, last + s + 1);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    // Thick U-shaped rounded cradle hull around the open tandem cockpit bay
    const createCockpitCradleGeometry = (stations: FuselageStation[]) => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      const rows = stations.length;
      const floorY = 0.64;

      const buildProfile = (st: FuselageStation): Array<[number, number]> => {
        const pts: Array<[number, number]> = [];
        const rimY = st.yc + st.ryTop;
        const innerX = st.innerRx;
        const outerX = st.rx;
        const midRimX = (innerX + outerX) * 0.52;

        // 1. Right inner wall -> rounded right gunwale lip
        pts.push([innerX, floorY]);
        pts.push([innerX, rimY - 0.08]);
        pts.push([innerX + 0.03, rimY]);
        pts.push([midRimX, rimY + 0.012]);

        // 2. Smooth rounded outer flank + elliptical belly from right (0) -> bottom (-PI/2) -> left (-PI)
        const flankSteps = 22;
        for (let i = 0; i <= flankSteps; i++) {
          const t = i / flankSteps;
          const ang = THREE.MathUtils.lerp(0.18, -Math.PI - 0.18, t);
          const x = Math.cos(ang) * outerX;
          const sa = Math.sin(ang);
          const ry = sa >= 0 ? st.ryTop : st.ryBot;
          const y = st.yc + sa * ry;
          pts.push([x, y]);
        }

        // 3. Rounded left gunwale lip -> left inner wall
        pts.push([-midRimX, rimY + 0.012]);
        pts.push([-innerX - 0.03, rimY]);
        pts.push([-innerX, rimY - 0.08]);
        pts.push([-innerX, floorY]);
        return pts;
      };

      const profLen = buildProfile(stations[0]).length;
      for (let r = 0; r < rows; r++) {
        const st = stations[r];
        const prof = buildProfile(st);
        const v = r / (rows - 1);
        for (let s = 0; s < profLen; s++) {
          positions.push(prof[s][0], prof[s][1], st.z);
          uvs.push(s / (profLen - 1), v);
        }
      }

      for (let r = 0; r < rows - 1; r++) {
        for (let s = 0; s < profLen - 1; s++) {
          const a = r * profLen + s;
          const b = a + 1;
          const c = a + profLen;
          const d = c + 1;
          indices.push(a, d, b, a, c, d);
        }
      }

      // Close front (+Z) & rear (-Z) U-ring cross-sections cleanly
      const frontBase = positions.length / 3;
      const fProf = buildProfile(stations[0]);
      for (const [px, py] of fProf) {
        positions.push(px, py, stations[0].z);
        uvs.push(0.5, 0);
      }
      positions.push(0, floorY, stations[0].z);
      uvs.push(0.5, 0);
      const fAnchor = frontBase + fProf.length;
      for (let s = 0; s < fProf.length - 1; s++) {
        indices.push(fAnchor, frontBase + s, frontBase + s + 1);
      }

      const backBase = positions.length / 3;
      const bProf = buildProfile(stations[rows - 1]);
      for (const [px, py] of bProf) {
        positions.push(px, py, stations[rows - 1].z);
        uvs.push(0.5, 1);
      }
      positions.push(0, floorY, stations[rows - 1].z);
      uvs.push(0.5, 1);
      const bAnchor = backBase + bProf.length;
      for (let s = 0; s < bProf.length - 1; s++) {
        indices.push(bAnchor, backBase + s + 1, backBase + s);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const noseFuseMesh = new THREE.Mesh(trackGeo(createClosedOvalLoft(noseStations, 38, true, true)), matChrome);
    noseFuseMesh.castShadow = true;
    noseFuseMesh.receiveShadow = true;
    shipPivot.add(noseFuseMesh);

    const cradleHullMesh = new THREE.Mesh(trackGeo(createCockpitCradleGeometry(cockpitStations)), matTitanium);
    cradleHullMesh.castShadow = true;
    cradleHullMesh.receiveShadow = true;
    shipPivot.add(cradleHullMesh);

    // Rounded belly underpan keel smoothing the fuselage underside (top y=0.62, strictly below cockpit floor!)
    const bellyKeelGeo = trackGeo(new THREE.SphereGeometry(0.62, 24, 14));
    bellyKeelGeo.scale(1.12, 0.225, 3.55);
    const bellyKeelMesh = new THREE.Mesh(bellyKeelGeo, matGunmetal);
    bellyKeelMesh.position.set(0, 0.48, 0.12);
    bellyKeelMesh.castShadow = true;
    bellyKeelMesh.receiveShadow = true;
    shipPivot.add(bellyKeelMesh);

    // Dark interior cockpit floor tub so tandem seats sit cleanly inside
    addBox(shipPivot, 1.24, 0.04, 2.58, matDarkCore, 0, 0.65, -0.05, 0.015);

    // ---- 2. SMOOTH SWEPT CURVED DELTA WINGS & AERODYNAMIC SIDE STRAKES ----
    for (const side of [-1, 1]) {
      const wingSide = new THREE.Shape();
      // Embedded cleanly inside the curved oval flank (x = ±0.72) with smooth curved leading/trailing edges
      wingSide.moveTo(side * 0.72, -1.42);
      wingSide.quadraticCurveTo(side * 1.18, -1.65, side * 1.75, -1.36);
      wingSide.quadraticCurveTo(side * 2.75, -0.92, side * 3.32, -0.66);
      wingSide.quadraticCurveTo(side * 3.52, -0.1, side * 3.3, 0.48);
      wingSide.quadraticCurveTo(side * 2.35, 0.84, side * 1.1, 0.96);
      wingSide.quadraticCurveTo(side * 0.72, 1.12, side * 0.58, 1.32);
      wingSide.lineTo(side * 0.58, 0.16);
      wingSide.lineTo(side * 0.72, -1.42);

      const wingGeo = trackGeo(
        new THREE.ExtrudeGeometry(wingSide, {
          depth: 0.18,
          bevelEnabled: true,
          bevelThickness: 0.065,
          bevelSize: 0.07,
          bevelSegments: 4,
          curveSegments: 20,
        }),
      );
      const wingMesh = new THREE.Mesh(wingGeo, matTitanium);
      wingMesh.rotation.x = -Math.PI * 0.5;
      wingMesh.position.y = 0.72;
      wingMesh.castShadow = true;
      wingMesh.receiveShadow = true;
      shipPivot.add(wingMesh);

      // Streamlined curved side-intake fairings hugging the rounded fuselage waist
      const intakePodGeo = trackGeo(new THREE.CapsuleGeometry(0.16, 1.45, 8, 16));
      intakePodGeo.rotateX(Math.PI * 0.5);
      intakePodGeo.scale(0.86, 0.76, 1.0);
      const intakePod = new THREE.Mesh(intakePodGeo, matChrome);
      intakePod.position.set(side * 0.88, 0.86, 0.08);
      intakePod.rotation.y = side * -0.05;
      intakePod.castShadow = true;
      shipPivot.add(intakePod);

      // Dark interior cockpit side consoles/armrests
      addBox(shipPivot, 0.09, 0.2, 1.18, matDarkCore, side * 0.61, 0.88, 0.54, 0.02);

      // Swept wing dark radiator louvers (6 angled ribs)
      for (let li = 0; li < 6; li++) {
        const lx = side * (1.32 + li * 0.3);
        const lz = 0.84 - li * 0.12;
        addBox(shipPivot, 0.14, 0.06, 0.58, matDarkCore, lx, 0.94, lz, 0.02, 0, -side * 0.28, 0);
      }

      // Smooth rounded amber-yellow fuselage & wing leading-edge trim
      const sideTrimGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 1.48, 6, 12));
      sideTrimGeo.rotateX(Math.PI * 0.5);
      const sideTrim = new THREE.Mesh(sideTrimGeo, matYellow);
      sideTrim.position.set(side * 1.005, 0.87, 0.08);
      sideTrim.rotation.y = side * -0.05;
      shipPivot.add(sideTrim);

      const wingTrimGeo = trackGeo(new THREE.CapsuleGeometry(0.032, 1.12, 6, 12));
      wingTrimGeo.rotateZ(Math.PI * 0.5);
      const wingTrim = new THREE.Mesh(wingTrimGeo, matYellow);
      wingTrim.position.set(side * 2.1, 0.91, 1.02);
      wingTrim.rotation.y = side * -0.36;
      shipPivot.add(wingTrim);
    }

    // ---- 3. ROUNDED NOSE DETAIL, RADAR GRILL & TWIN PULSE CANNONS (+Z) ----
    // Circular dorsal radiator grill + intake ribs hugging curved nose top
    addCyl(shipPivot, 0.28, 0.33, 0.1, 18, matGunmetal, 0, 1.165, 1.98);
    addCyl(shipPivot, 0.19, 0.19, 0.11, 16, matDarkCore, 0, 1.175, 1.98, 0, 0, 0, false);
    for (let i = 0; i < 4; i++) {
      addBox(shipPivot, 0.6 - i * 0.04, 0.05, 0.07, matDarkCore, 0, 1.16, 1.42 + i * 0.12, 0.02);
    }

    // ERBEA INDUSTRI titanium plate wrapped 1:1 onto the exact oval nose loft surface
    const evalNoseSurfaceY = (targetX: number, targetZ: number): number => {
      let idx = 0;
      while (idx < noseStations.length - 2 && noseStations[idx + 1].z > targetZ) {
        idx++;
      }
      const s0 = noseStations[idx];
      const s1 = noseStations[idx + 1];
      const t = s0.z !== s1.z ? THREE.MathUtils.clamp((s0.z - targetZ) / (s0.z - s1.z), 0, 1) : 0;
      const yc = THREE.MathUtils.lerp(s0.yc, s1.yc, t);
      const rx = THREE.MathUtils.lerp(s0.rx, s1.rx, t);
      const ryTop = THREE.MathUtils.lerp(s0.ryTop, s1.ryTop, t);
      const ratio = Math.min(0.95, Math.abs(targetX) / Math.max(0.05, rx));
      return yc + Math.sqrt(Math.max(0, 1 - ratio * ratio)) * ryTop;
    };

    const badgeCenterZ = 2.6;
    const badgeGeo = trackGeo(new THREE.PlaneGeometry(0.7, 0.3, 24, 12));
    const bPos = badgeGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const wx = bPos.getX(i);
      const wz = badgeCenterZ - bPos.getY(i);
      const wy = evalNoseSurfaceY(wx, wz);
      bPos.setXYZ(i, wx, wy, wz);
    }
    badgeGeo.computeVertexNormals();
    const bNrm = badgeGeo.attributes.normal;
    for (let i = 0; i < bPos.count; i++) {
      bPos.setXYZ(
        i,
        bPos.getX(i) + bNrm.getX(i) * 0.0045,
        bPos.getY(i) + bNrm.getY(i) * 0.0045,
        bPos.getZ(i) + bNrm.getZ(i) * 0.0045,
      );
    }
    badgeGeo.computeVertexNormals();
    const badgeMesh = new THREE.Mesh(badgeGeo, matRocketLogo);
    shipPivot.add(badgeMesh);

    // Twin forward pulse cannons + glowing green muzzle crystals tucked on rounded nose flanks
    for (const side of [-1, 1]) {
      addCyl(shipPivot, 0.072, 0.095, 0.72, 12, matGunmetal, side * 0.56, 1.05, 2.04, Math.PI * 0.5 + 0.05);
      addCyl(shipPivot, 0.046, 0.062, 1.38, 12, matDarkCore, side * 0.56, 1.0, 2.86, Math.PI * 0.5 + 0.05);
      addCyl(shipPivot, 0.07, 0.07, 0.14, 12, matChrome, side * 0.56, 0.98, 3.22, Math.PI * 0.5 + 0.05);
      addCyl(shipPivot, 0.038, 0.038, 0.14, 10, matLaserGreen, side * 0.56, 0.96, 3.6, Math.PI * 0.5 + 0.05, 0, 0, false);
    }

    // ---- 4. SEAMLESS TAPERED OVAL TAIL FUSELAGE & SWEPT DORSAL FIN (-Z) ----
    const tailFuseMesh = new THREE.Mesh(trackGeo(createClosedOvalLoft(tailStations, 36, true, true)), matChrome);
    tailFuseMesh.castShadow = true;
    tailFuseMesh.receiveShadow = true;
    shipPivot.add(tailFuseMesh);

    // Smooth curved swept vertical stabilizer fin (no boxy rectangles!)
    const tailFinShape = new THREE.Shape();
    tailFinShape.moveTo(0, 0);
    tailFinShape.quadraticCurveTo(0.45, 0.12, 1.15, 0.06);
    tailFinShape.quadraticCurveTo(1.38, 0.32, 1.46, 0.54);
    tailFinShape.quadraticCurveTo(1.06, 0.56, 0.62, 0.32);
    tailFinShape.quadraticCurveTo(0.24, 0.16, 0, 0);
    const tailFinGeo = trackGeo(
      new THREE.ExtrudeGeometry(tailFinShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 3,
        curveSegments: 14,
      }),
    );
    const tailFinMesh = new THREE.Mesh(tailFinGeo, matTitanium);
    tailFinMesh.rotation.y = Math.PI * 0.5;
    tailFinMesh.position.set(-0.025, 1.02, -3.05);
    tailFinMesh.castShadow = true;
    shipPivot.add(tailFinMesh);

    // ---- 5. REAL 1:1 BAYU & ZEZEN TANDEM COCKPIT SEATS ----
    // Center bulkhead dividing front Bayu cockpit & rear Zezen pod
    addBox(shipPivot, 1.24, 0.44, 0.16, matGunmetal, 0, 0.92, -0.16, 0.04);

    // SEAT 1 (FRONT — SIZED 1:1 FOR BAYU: width 1.08, head 0.96!) at z = +0.52
    addBox(shipPivot, 0.92, 0.12, 0.72, matSeat, 0, 0.73, 0.52, 0.04);
    addBox(shipPivot, 0.88, 0.64, 0.14, matSeat, 0, 1.06, 0.12, 0.04, -0.16, 0, 0);
    addBox(shipPivot, 0.52, 0.24, 0.14, matSeatTrim, 0, 1.44, 0.04, 0.04, -0.08, 0, 0);
    // Side bolsters hugging Bayu's waist/shoulders
    for (const side of [-1, 1]) {
      addBox(shipPivot, 0.10, 0.42, 0.56, matSeatTrim, side * 0.46, 0.94, 0.42, 0.03);
      // Twin flight yokes placed cleanly in front of Bayu's arms
      addBox(shipPivot, 0.06, 0.24, 0.06, matDarkCore, side * 0.30, 0.94, 0.98, 0.015, -0.22, 0, 0);
      addBox(shipPivot, 0.11, 0.07, 0.09, matGunmetal, side * 0.30, 1.05, 0.95, 0.015);
    }
    // Wraparound pilot dashboard & glowing cyan HUD console at z = +1.14
    addBox(shipPivot, 1.12, 0.24, 0.22, matDarkCore, 0, 1.04, 1.14, 0.03);
    addBox(shipPivot, 0.68, 0.11, 0.04, matHud, 0, 1.10, 1.02, 0.01, -0.38, 0, 0);

    // SEAT 2 (REAR — SIZED 1:1 FOR ZEZEN: width 0.78, head 0.85 + backpack!) at z = -0.78
    addCyl(shipPivot, 0.46, 0.42, 0.18, 18, matGunmetal, 0, 0.74, -0.78);
    addCyl(shipPivot, 0.38, 0.38, 0.10, 18, matSeat, 0, 0.82, -0.78, 0, 0, 0, false);
    addBox(shipPivot, 0.62, 0.44, 0.12, matSeat, 0, 1.02, -1.12, 0.04, -0.14, 0, 0);
    addBox(shipPivot, 0.38, 0.18, 0.12, matSeatTrim, 0, 1.28, -1.17, 0.03);
    // Co-pilot glowing console on dividing bulkhead in front of Zezen
    addBox(shipPivot, 0.46, 0.10, 0.06, matHud, 0, 1.08, -0.26, 0.015);

    // FRONT SCULPTED TEARDROP CANOPY (High headroom up to y = 2.04 for Bayu!)
    const frontCanopyPivot = new THREE.Group();
    frontCanopyPivot.position.set(0, 1.18, 1.24);
    shipPivot.add(frontCanopyPivot);

    const canopyGlassGeo = trackGeo(
      new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    );
    const canopyGlass = new THREE.Mesh(canopyGlassGeo, matCanopyGlass);
    canopyGlass.scale.set(0.98, 1.22, 1.18); // peak ~1.18 + 0.83 = 2.01 (Bayu fits!)
    canopyGlass.position.set(0, 0.02, -0.72);
    frontCanopyPivot.add(canopyGlass);

    const canopyArch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.64, 0.048, 8, 20, Math.PI)),
      matChrome,
    );
    canopyArch.position.set(0, 0.02, -0.70);
    canopyArch.scale.set(1.02, 1.22, 1);
    frontCanopyPivot.add(canopyArch);
    const canopyRearArch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.60, 0.052, 8, 20, Math.PI)),
      matGunmetal,
    );
    canopyRearArch.position.set(0, 0.02, -1.36);
    canopyRearArch.scale.set(0.98, 1.08, 1);
    frontCanopyPivot.add(canopyRearArch);
    for (const side of [-1, 1]) {
      addBox(frontCanopyPivot, 0.07, 0.07, 1.44, matChrome, side * 0.64, 0.03, -0.72, 0.02);
    }

    // REAR BUBBLE DOME POD (High headroom up to y = 1.92 for Zezen!)
    const rearDomePivot = new THREE.Group();
    rearDomePivot.position.set(0, 1.16, -1.34);
    shipPivot.add(rearDomePivot);
    const domeRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.56, 0.055, 10, 24)),
      matChrome,
    );
    domeRing.rotation.x = Math.PI * 0.5;
    domeRing.position.set(0, 0.02, 0.56);
    rearDomePivot.add(domeRing);

    const bubbleGeo = trackGeo(
      new THREE.SphereGeometry(0.55, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    );
    const bubbleMesh = new THREE.Mesh(bubbleGeo, matCanopyGlass);
    bubbleMesh.scale.set(1.0, 1.32, 1.0); // peak ~1.16 + 0.73 = 1.89 (Zezen fits!)
    bubbleMesh.position.set(0, 0.03, 0.56);
    rearDomePivot.add(bubbleMesh);

    const domeRib = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.55, 0.032, 8, 20, Math.PI)),
      matGunmetal,
    );
    domeRib.rotation.y = Math.PI * 0.5;
    domeRib.scale.set(1.0, 1.32, 1.0);
    domeRib.position.set(0, 0.03, 0.56);
    rearDomePivot.add(domeRib);

    // ---- 6. TWIN MASSIVE OUTBOARD J-TYPE ENGINES (LatheGeometry!) ----
    const frontCowlPoints = [
      new THREE.Vector2(0.65, 1.00),
      new THREE.Vector2(0.76, 1.50),
      new THREE.Vector2(0.75, 2.08),
      new THREE.Vector2(0.66, 2.42),
      new THREE.Vector2(0.54, 2.42),
      new THREE.Vector2(0.49, 2.05),
      new THREE.Vector2(0.34, 1.44),
      new THREE.Vector2(0.02, 1.38),
    ];
    const frontCowlGeo = trackGeo(new THREE.LatheGeometry(frontCowlPoints, 28));

    const rearConePoints = [
      new THREE.Vector2(0.02, -4.15),
      new THREE.Vector2(0.075, -3.15),
      new THREE.Vector2(0.15, -2.02),
      new THREE.Vector2(0.29, -1.48),
      new THREE.Vector2(0.48, -1.08),
      new THREE.Vector2(0.64, -0.60),
      new THREE.Vector2(0.66, -0.22),
    ];
    const rearConeGeo = trackGeo(new THREE.LatheGeometry(rearConePoints, 24));

    const exhaustFlames: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const engX = side * 3.56;
      const engY = 0.94;

      const frontCowl = new THREE.Mesh(frontCowlGeo, matChrome);
      frontCowl.rotation.x = Math.PI * 0.5;
      frontCowl.position.set(engX, engY, 0.20);
      frontCowl.castShadow = true;
      frontCowl.receiveShadow = true;
      shipPivot.add(frontCowl);

      // Recessed turbine backplate, 12-blade fan & chrome spinner cone
      addCyl(shipPivot, 0.49, 0.49, 0.08, 20, matDarkCore, engX, engY, 1.72, Math.PI * 0.5, 0, 0, false);
      addCyl(shipPivot, 0.05, 0.18, 0.34, 12, matChrome, engX, engY, 1.92, Math.PI * 0.5, 0, 0, false);
      for (let bi = 0; bi < 6; bi++) {
        addBox(shipPivot, 0.92, 0.045, 0.055, matGunmetal, engX, engY, 1.78, 0.01, 0, 0, bi * (Math.PI / 6));
      }

      // Exposed mid-engine mechanical core (cooling fins + copper turbo pipes)
      addCyl(shipPivot, 0.46, 0.46, 1.48, 20, matDarkCore, engX, engY, 0.48, Math.PI * 0.5);
      for (let ri = 0; ri < 5; ri++) {
        addCyl(shipPivot, 0.60, 0.60, 0.09, 20, matGunmetal, engX, engY, 1.02 - ri * 0.28, Math.PI * 0.5);
      }
      addCyl(shipPivot, 0.075, 0.075, 1.28, 10, matCopper, engX + side * 0.50, engY + 0.11, 0.48, Math.PI * 0.5);
      addCyl(shipPivot, 0.06, 0.06, 1.28, 10, matCopper, engX + side * 0.47, engY - 0.14, 0.48, Math.PI * 0.5);
      addBox(shipPivot, 0.16, 0.20, 1.32, matTitanium, engX - side * 0.52, engY + 0.28, 0.48, 0.025);
      addBox(shipPivot, 0.30, 0.16, 0.24, matYellow, engX - side * 0.42, engY + 0.48, 1.02, 0.025);

      // Rear sculpted exhaust cone & long tail needle spike
      const rearCone = new THREE.Mesh(rearConeGeo, matTitanium);
      rearCone.rotation.x = Math.PI * 0.5;
      rearCone.position.set(engX, engY, 0.0);
      rearCone.castShadow = true;
      shipPivot.add(rearCone);

      const ionCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.30, 0.062, 10, 22)), matIonRing);
      ionCollar.position.set(engX, engY, -1.46);
      shipPivot.add(ionCollar);

      // Dynamic cyan-blue ion exhaust flame plume
      const flame = new THREE.Group();
      flame.position.set(engX, engY, -1.52);
      shipPivot.add(flame);
      const fOuter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.34, 2.1, 12)), matFlameOuter);
      fOuter.rotation.x = -Math.PI * 0.5;
      fOuter.position.z = -1.05;
      flame.add(fOuter);
      const fCore = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.17, 1.3, 10)), matFlameCore);
      fCore.rotation.x = -Math.PI * 0.5;
      fCore.position.z = -0.65;
      flame.add(fCore);
      exhaustFlames.push(flame);
    }

    const rig: ArmadaRig = {
      id: 'roket',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose) {
        const flying = pose === 'walk';
        const engineOn =
          engineState === 'running' ? true : engineState === 'off' ? false : flying || pose === 'idle';
        const openCockpit = forceCanopyOpen || pose === 'wave';

        const targetY =
          engineState === 'off'
            ? 0.02
            : flying
              ? engineState === 'running'
                ? 0.28 + Math.sin(elapsed * 2.4) * 0.08
                : 1.75 + Math.sin(elapsed * 2.4) * 0.16
              : engineState === 'running'
                ? 0.16 + Math.sin(elapsed * 2.2) * 0.06
                : openCockpit
                  ? 0.02
                  : 0.03 + Math.sin(elapsed * 1.8) * 0.015;
        shipPivot.position.y = damp(shipPivot.position.y, targetY, 6, dt);

        const targetRoll = flying ? Math.sin(elapsed * 1.4) * (engineState === 'running' ? 0.07 : 0.14) : 0;
        const targetPitch = flying ? (engineState === 'running' ? -0.04 : -0.06 + Math.cos(elapsed * 1.9) * 0.04) : 0;
        shipPivot.rotation.z = damp(shipPivot.rotation.z, targetRoll, 5, dt);
        shipPivot.rotation.x = damp(shipPivot.rotation.x, targetPitch, 5, dt);

        const retractGear = flying || engineState === 'running';
        const gearScale = retractGear ? 0.05 : 1.0;
        gearGroup.scale.y = damp(gearGroup.scale.y, gearScale, 8, dt);
        gearGroup.visible = gearGroup.scale.y > 0.12;

        // Open both tandem canopies (front teardrop + rear bubble dome) on 'wave' or forceCanopyOpen
        frontCanopyPivot.rotation.x = damp(frontCanopyPivot.rotation.x, openCockpit ? 0.84 : 0, 7, dt);
        rearDomePivot.rotation.x = damp(rearDomePivot.rotation.x, openCockpit ? -0.86 : 0, 7, dt);

        const fLen = flying
          ? 1.24 + Math.sin(elapsed * 28) * 0.25
          : engineState === 'running'
            ? 0.82 + Math.sin(elapsed * 24) * 0.16
            : 0.26 + Math.sin(elapsed * 10) * 0.05;
        const fRad = flying ? 1.08 : engineState === 'running' ? 0.86 : 0.50;
        for (const f of exhaustFlames) {
          f.visible = engineOn;
          f.scale.set(fRad, fRad, fLen);
        }
        matIonRing.emissiveIntensity =
          engineState === 'off'
            ? 0.18
            : flying || engineState === 'running'
              ? 1.65 + Math.sin(elapsed * 18) * 0.35
              : 0.72;
        matLaserGreen.emissiveIntensity =
          engineState === 'off'
            ? 0.22
            : flying || engineState === 'running'
              ? 1.4 + Math.sin(elapsed * 14) * 0.35
              : 0.72;
        matHud.emissiveIntensity =
          engineState === 'off' ? 0.15 : openCockpit ? 1.2 + Math.sin(elapsed * 6) * 0.25 : 0.85;

        const shadowScale = Math.max(0.66, 1.0 - targetY * 0.16);
        contactShadow.scale.set(4.2 * ROKET_SCALE * shadowScale, 3.6 * ROKET_SCALE * shadowScale, 1);
      },
    };

    return {
      rig,
      shipPivot,
      setForceCanopyOpen(open: boolean) {
        forceCanopyOpen = open;
      },
      setEngineState(state: 'auto' | 'running' | 'off') {
        engineState = state;
      },
    };
  }

  // =========================================================================
  // 3. BAJU ASTRONOT (Space suit putih dengan helm kaca emas & badge ERBEA!)
  // =========================================================================
  function buildAstronot(): ArmadaRig {
    const root = new THREE.Group();
    root.name = 'Armada_Astronot';
    root.scale.setScalar(ASTRONOT_SCALE);
    scene.add(root);
    const contactShadow = makeShadow(1.05 * ASTRONOT_SCALE, 1.05 * ASTRONOT_SCALE);

    const matSuit = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0eee9, roughness: 0.58, metalness: 0.08 }));
    const matSuitShade = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0ccc3, roughness: 0.68 }));
    const matAccentRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2382b, roughness: 0.48 }));
    const matAccentBlue = trackMat(new THREE.MeshStandardMaterial({ color: 0x204d8c, roughness: 0.48 }));
    const matGoldVisor = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf2ba38,
        roughness: 0.08,
        metalness: 0.92,
      }),
    );
    const matBoot = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.65 }));

    const suitPivot = new THREE.Group();
    root.add(suitPivot);

    // Chunky pressurized moon legs grounded flush at y = 0
    const buildLeg = (side: 1 | -1) => {
      const lj = new THREE.Group();
      lj.position.set(side * 0.26, 1.08, 0);
      suitPivot.add(lj);
      addBox(lj, 0.42, 0.56, 0.44, matSuit, 0, -0.26, 0, 0.08);
      addBox(lj, 0.44, 0.12, 0.46, matAccentRed, 0, -0.52, 0, 0.03);
      addBox(lj, 0.40, 0.38, 0.42, matSuit, 0, -0.76, 0, 0.07);
      // Chunky moon boot sole resting flush at y = 0 (1.08 - 1.08 = 0)
      addBox(lj, 0.44, 0.20, 0.58, matBoot, 0, -0.98, 0.06, 0.05);
      return lj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Bulky pressurized chest suit + life-support control chest box + ERBEA patch
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.08, 0);
    suitPivot.add(torsoGroup);
    addBox(torsoGroup, 1.08, 1.02, 0.68, matSuit, 0, 0.51, 0, 0.12);
    // Waist blue mission ring
    addBox(torsoGroup, 1.10, 0.12, 0.70, matAccentBlue, 0, 0.04, 0, 0.03);
    // Front DCM chest control unit with buttons
    addBox(torsoGroup, 0.44, 0.34, 0.14, matSuitShade, 0, 0.50, 0.36, 0.03);
    addBox(torsoGroup, 0.10, 0.08, 0.04, matAccentRed, -0.11, 0.54, 0.43, 0.01);
    addBox(torsoGroup, 0.10, 0.08, 0.04, matAccentBlue, 0.02, 0.54, 0.43, 0.01);
    addBox(torsoGroup, 0.14, 0.06, 0.04, matGoldVisor, 0.13, 0.54, 0.43, 0.01);
    // ERBEA Mission Chest Patch above DCM box
    const chestLogo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.18)), matSuitLogo);
    chestLogo.position.set(0, 0.78, 0.345);
    torsoGroup.add(chestLogo);

    // Heavy PLSS life-support backpack + oxygen antenna
    addBox(torsoGroup, 0.88, 1.14, 0.46, matSuitShade, 0, 0.58, -0.52, 0.09);
    addBox(torsoGroup, 0.72, 0.24, 0.12, matAccentRed, 0, 1.02, -0.74, 0.03);
    addBox(torsoGroup, 0.05, 0.72, 0.05, matBoot, -0.30, 1.38, -0.56, 0.015);

    // Helmet neck locking ring & large pressurized round helmet with reflective gold visor!
    const neckRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.40, 0.42, 0.10, 12)), matAccentRed);
    neckRing.position.set(0, 1.06, 0);
    torsoGroup.add(neckRing);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.12, 0);
    torsoGroup.add(headGroup);
    addBox(headGroup, 0.96, 0.94, 0.94, matSuit, 0, 0.47, 0, 0.22);
    // Reflective curved gold sun visor
    addBox(headGroup, 0.78, 0.56, 0.24, matGoldVisor, 0, 0.48, 0.39, 0.14);
    // Side helmet lights
    addBox(headGroup, 0.10, 0.16, 0.16, matBoot, -0.50, 0.52, 0.06, 0.02);
    addBox(headGroup, 0.10, 0.16, 0.16, matBoot, 0.50, 0.52, 0.06, 0.02);

    // Padded astronaut arms + gloves
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 0.72, 0.88, 0);
      torsoGroup.add(sg);
      addBox(sg, 0.36, 0.48, 0.38, matSuit, 0, -0.20, 0, 0.08);
      addBox(sg, 0.38, 0.10, 0.40, matAccentRed, 0, -0.42, 0, 0.03);
      addBox(sg, 0.34, 0.34, 0.36, matSuit, 0, -0.62, 0, 0.07);
      // Heavy blue astronaut glove
      addBox(sg, 0.32, 0.24, 0.32, matAccentBlue, 0, -0.88, 0, 0.07);
      return sg;
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    return {
      id: 'astronot',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose) {
        if (pose === 'walk') {
          // Low-gravity moon bounce walk!
          const w = elapsed * 4.2;
          suitPivot.position.y = damp(suitPivot.position.y, Math.abs(Math.sin(w)) * 0.26, 8, dt);
          legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.52, 9, dt);
          legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.52, 9, dt);
          armL.rotation.x = damp(armL.rotation.x, -Math.sin(w) * 0.42, 8, dt);
          armR.rotation.x = damp(armR.rotation.x, Math.sin(w) * 0.42, 8, dt);
          armL.rotation.z = damp(armL.rotation.z, 0.16, 8, dt);
        } else if (pose === 'wave') {
          suitPivot.position.y = damp(suitPivot.position.y, 0.22 + Math.sin(elapsed * 2.4) * 0.08, 6, dt);
          legL.rotation.x = damp(legL.rotation.x, 0.08, 6, dt);
          legR.rotation.x = damp(legR.rotation.x, -0.08, 6, dt);
          armL.rotation.x = damp(armL.rotation.x, -1.75, 8, dt);
          armL.rotation.z = damp(armL.rotation.z, 0.45 + Math.sin(elapsed * 6.5) * 0.25, 10, dt);
          armR.rotation.x = damp(armR.rotation.x, -0.1, 6, dt);
        } else {
          suitPivot.position.y = damp(suitPivot.position.y, 0.0, 6, dt);
          legL.rotation.x = damp(legL.rotation.x, 0, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
          armL.rotation.x = damp(armL.rotation.x, Math.sin(elapsed * 1.5) * 0.04, 6, dt);
          armL.rotation.z = damp(armL.rotation.z, 0.14, 6, dt);
          armR.rotation.x = damp(armR.rotation.x, -Math.sin(elapsed * 1.5) * 0.04, 6, dt);
          armR.rotation.z = damp(armR.rotation.z, -0.14, 6, dt);
        }
        headGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.16;
      },
    };
  }

  // =========================================================================
  // 4. ROBOT TEMPUR ERBEA (Super Mecha Lengkap dengan Kokpit Kosong Taktis)
  // =========================================================================
  function buildRobotTempur(): {
    rig: ArmadaRig;
    spineGroup: THREE.Group;
    hipsGroup: THREE.Group;
    setForceHatchOpen: (open: boolean) => void;
    setCombatMode: (enabled: boolean) => void;
    setShieldActive: (enabled: boolean) => void;
  } {
    const root = new THREE.Group();
    root.name = 'Armada_RobotTempur';
    root.scale.setScalar(ROBOT_SCALE);
    scene.add(root);
    const contactShadow = makeShadow(3.15 * ROBOT_SCALE, 2.55 * ROBOT_SCALE);

    const matRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xc82328, roughness: 0.28, metalness: 0.38 }));
    const matBlue = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e4a9a, roughness: 0.30, metalness: 0.42 }));
    const matWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xedece8, roughness: 0.34, metalness: 0.28 }));
    const matSilver = trackMat(new THREE.MeshStandardMaterial({ color: 0xb4bec9, roughness: 0.22, metalness: 0.78 }));
    const matGold = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8b63e, roughness: 0.22, metalness: 0.76 }));
    const matDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.42, metalness: 0.58 }));
    const matSeat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262e3a, roughness: 0.70, metalness: 0.22 }));
    const matCyanGlow = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x52f6ff,
        emissive: 0x0cc8e8,
        emissiveIntensity: 1.55,
        roughness: 0.14,
      }),
    );
    const matAmberGlow = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffa63b,
        emissive: 0xd96808,
        emissiveIntensity: 1.15,
        roughness: 0.22,
      }),
    );
    const matGlass = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7ae8ff,
        transparent: true,
        opacity: 0.26,
        roughness: 0.08,
        metalness: 0.25,
      }),
    );
    const matShieldField = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x46e8ff,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.24,
        roughness: 0.08,
        metalness: 0.12,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const matShieldEdge = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9cf7ff,
        emissive: 0x16d4f5,
        emissiveIntensity: 1.75,
        transparent: true,
        opacity: 0.88,
        roughness: 0.1,
      }),
    );

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 2.58, 0);
    root.add(hipsGroup);

    // Armored pelvis & layered waist skirt plates
    addBox(hipsGroup, 2.16, 0.56, 1.28, matDark, 0, 0.02, 0, 0.08);
    addBox(hipsGroup, 0.86, 0.52, 0.22, matGold, 0, 0.02, 0.66, 0.05);
    addBox(hipsGroup, 0.42, 0.24, 0.10, matCyanGlow, 0, 0.04, 0.75, 0.03);
    // Front & side armored hip skirts
    [-1, 1].forEach((side) => {
      addBox(hipsGroup, 0.70, 0.52, 0.16, matWhite, side * 0.78, -0.08, 0.64, 0.05, -0.14, 0, side * -0.06);
      addBox(hipsGroup, 0.56, 0.12, 0.18, matGold, side * 0.78, -0.28, 0.66, 0.03, -0.14, 0, side * -0.06);
      addBox(hipsGroup, 0.22, 0.66, 0.94, matRed, side * 1.16, -0.10, 0, 0.06, 0, 0, side * 0.14);
      addBox(hipsGroup, 0.18, 0.16, 0.62, matSilver, side * 1.24, -0.24, 0, 0.03, 0, 0, side * 0.14);
    });
    addBox(hipsGroup, 1.56, 0.44, 0.18, matDark, 0, -0.06, -0.68, 0.05, 0.16, 0, 0);

    // Massive heroic Megazord armored legs grounded flush at y = 0 (2.58 - 0.20 - 2.38 = 0)
    const buildLeg = (side: 1 | -1) => {
      const lj = new THREE.Group();
      lj.position.set(side * 0.76, -0.20, 0);
      hipsGroup.add(lj);

      // Inner mechanical thigh frame + heavy outer armor + hydraulic thigh piston
      addBox(lj, 0.68, 1.04, 0.70, matDark, 0, -0.46, 0, 0.06);
      addBox(lj, 0.86, 0.96, 0.88, matWhite, 0, -0.44, 0.02, 0.10);
      addBox(lj, 0.22, 0.64, 0.52, matRed, side * 0.44, -0.46, 0, 0.05);
      addCyl(lj, 0.075, 0.09, 0.72, 10, matSilver, side * 0.46, -0.48, -0.28);

      // Heavy knee armor guard crest + glowing knee sensor slit
      addBox(lj, 0.76, 0.44, 0.30, matGold, 0, -0.96, 0.48, 0.06);
      addBox(lj, 0.44, 0.12, 0.10, matCyanGlow, 0, -0.96, 0.62, 0.02);
      addCyl(lj, 0.22, 0.22, 0.94, 12, matDark, 0, -0.98, 0, 0, 0, Math.PI * 0.5);

      // Chunky lower shin armor (left leg blue, right leg red) + front intakes + calf thrusters
      const shinMat = side === 1 ? matBlue : matRed;
      addBox(lj, 1.06, 1.06, 1.08, shinMat, 0, -1.52, 0.02, 0.10);
      addBox(lj, 0.62, 0.68, 0.18, matWhite, 0, -1.50, 0.54, 0.05);
      addBox(lj, 0.38, 0.30, 0.08, matDark, 0, -1.48, 0.61, 0.02);
      // Calf rear vernier thrusters + ankle collar
      addBox(lj, 0.48, 0.44, 0.32, matDark, 0, -1.44, -0.60, 0.06, 0.22, 0, 0);
      addCyl(lj, 0.11, 0.15, 0.22, 10, matSilver, side * -0.13, -1.68, -0.68, 0.24, 0, 0);
      addCyl(lj, 0.11, 0.15, 0.22, 10, matSilver, side * 0.13, -1.68, -0.68, 0.24, 0, 0);
      addBox(lj, 1.10, 0.20, 1.12, matSilver, 0, -1.90, 0.02, 0.04);
      addCyl(lj, 0.07, 0.07, 0.42, 8, matGold, side * 0.48, -1.98, 0.22);

      // Giant heavy grounded 3-part mecha foot resting flush at y = 0 (-0.20 - 2.38 = -2.58)
      addBox(lj, 1.16, 0.38, 1.54, matDark, 0, -2.19, 0.22, 0.07);
      addBox(lj, 0.96, 0.26, 0.56, matGold, 0, -2.23, 0.88, 0.05);
      addBox(lj, 0.52, 0.14, 0.26, matCyanGlow, 0, -2.15, 0.68, 0.03);
      addBox(lj, 0.78, 0.24, 0.34, matSilver, 0, -2.22, -0.52, 0.04);
      return lj;
    };
    const legL = buildLeg(1);
    const legR = buildLeg(-1);

    // Abdominal hydraulic core + broad armored torso
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 0.30, 0);
    hipsGroup.add(spineGroup);

    // Waist mechanical core & twin abdominal hydraulic pistons
    addBox(spineGroup, 1.54, 0.38, 1.02, matDark, 0, 0.10, -0.04, 0.06);
    addCyl(spineGroup, 0.08, 0.09, 0.42, 8, matSilver, -0.62, 0.12, 0.42);
    addCyl(spineGroup, 0.08, 0.09, 0.42, 8, matSilver, 0.62, 0.12, 0.42);

    // Rear/side/bottom/top armored shell framing the EMPTY spacious cockpit bay!
    addBox(spineGroup, 2.84, 2.08, 0.76, matRed, 0, 1.14, -0.44, 0.14); // Rear wall
    addBox(spineGroup, 0.58, 2.08, 1.16, matRed, -1.14, 1.14, 0.22, 0.10); // Left chest wall
    addBox(spineGroup, 0.58, 2.08, 1.16, matRed, 1.14, 1.14, 0.22, 0.10); // Right chest wall
    addBox(spineGroup, 2.84, 0.42, 1.32, matGold, 0, 0.34, 0.28, 0.08); // Cockpit floor rim
    addBox(spineGroup, 2.84, 0.42, 1.28, matRed, 0, 2.02, 0.26, 0.08); // Upper chest collar
    // Angled chest armor intake vents + collar shoulder guards + winged gold chevrons
    [-1, 1].forEach((side) => {
      addBox(spineGroup, 0.42, 0.56, 0.22, matDark, side * 1.16, 1.12, 0.78, 0.04);
      addBox(spineGroup, 0.32, 0.10, 0.16, matGold, side * 1.16, 1.24, 0.86, 0.02);
      addBox(spineGroup, 0.32, 0.10, 0.16, matGold, side * 1.16, 1.04, 0.86, 0.02);
      addBox(spineGroup, 0.54, 0.32, 0.14, matGold, side * 1.16, 1.72, 0.80, 0.03, 0, 0, side * -0.34);
      addBox(spineGroup, 0.36, 0.34, 0.58, matWhite, side * 0.72, 2.26, 0.04, 0.06, 0, 0, side * 0.14);
    });

    // === EMPTY TACTICAL MECHA COCKPIT INTERIOR (2 Empty Seats, Levers, HUD & Core) ===
    // Cockpit deck floor & back reactor core panel
    addBox(spineGroup, 1.68, 0.14, 0.82, matDark, 0, 0.58, 0.30, 0.03);
    addBox(spineGroup, 1.56, 1.08, 0.12, matDark, 0, 1.18, -0.04, 0.03);
    addCyl(spineGroup, 0.24, 0.24, 0.12, 16, matSilver, 0, 1.24, 0.02, Math.PI * 0.5, 0, 0);
    addCyl(spineGroup, 0.15, 0.15, 0.14, 16, matCyanGlow, 0, 1.24, 0.03, Math.PI * 0.5, 0, 0, false);

    // Two empty tactical pilot bucket seats side-by-side!
    [-0.38, 0.38].forEach((sx) => {
      const seat = new THREE.Group();
      seat.position.set(sx, 0.65, 0.22);
      spineGroup.add(seat);
      // Seat rail & cushion
      addBox(seat, 0.44, 0.12, 0.42, matSeat, 0, 0.08, 0.02, 0.03);
      // Angled ergonomic backrest + bolsters
      addBox(seat, 0.42, 0.66, 0.12, matSeat, 0, 0.42, -0.14, 0.03, -0.12, 0, 0);
      addBox(seat, 0.10, 0.48, 0.16, matDark, -0.20, 0.36, -0.08, 0.02, -0.12, 0, 0);
      addBox(seat, 0.10, 0.48, 0.16, matDark, 0.20, 0.36, -0.08, 0.02, -0.12, 0, 0);
      // Red/gold tactical headrest & headrest pad
      addBox(seat, 0.28, 0.20, 0.12, matRed, 0, 0.78, -0.16, 0.03);
      addBox(seat, 0.18, 0.08, 0.06, matGold, 0, 0.84, -0.11, 0.015);
      // Armrest + flight control joystick
      addBox(seat, 0.08, 0.07, 0.32, matDark, 0.22, 0.22, 0.04, 0.015);
      addCyl(seat, 0.025, 0.035, 0.20, 8, matSilver, 0.22, 0.32, 0.16, 0.24, 0, 0);
      addBox(seat, 0.06, 0.05, 0.06, matRed, 0.22, 0.42, 0.19, 0.015);
    });

    // Front pilot dashboard & glowing triple HUD telemetry screens
    addBox(spineGroup, 1.54, 0.24, 0.26, matDark, 0, 0.72, 0.64, 0.03, -0.28, 0, 0);
    addBox(spineGroup, 0.56, 0.18, 0.06, matCyanGlow, 0, 0.84, 0.64, 0.015, -0.35, 0, 0);
    addBox(spineGroup, 0.36, 0.14, 0.05, matCyanGlow, -0.52, 0.82, 0.62, 0.015, -0.35, 0.18, 0);
    addBox(spineGroup, 0.36, 0.14, 0.05, matCyanGlow, 0.52, 0.82, 0.62, 0.015, -0.35, -0.18, 0);
    addBox(spineGroup, 0.90, 0.05, 0.05, matAmberGlow, 0, 0.72, 0.74, 0.01);

    // === WINGED COMBAT JETPACK + 4 ACTIVE THRUSTER NOZZLES ===
    const jetpack = new THREE.Group();
    jetpack.position.set(0, 1.24, -0.98);
    spineGroup.add(jetpack);
    addBox(jetpack, 1.96, 1.54, 0.58, matDark, 0, 0, 0, 0.09);
    addBox(jetpack, 0.78, 0.86, 0.22, matSilver, 0, 0.10, -0.24, 0.05);
    addCyl(jetpack, 0.24, 0.24, 0.18, 14, matCyanGlow, 0, 0.10, -0.30, Math.PI * 0.5, 0, 0, false);

    // Twin main thrusters + twin outer boost nozzles
    [-0.60, 0.60].forEach((tx) => {
      addBox(jetpack, 0.54, 0.92, 0.44, matSilver, tx, -0.12, -0.22, 0.06);
      addCyl(jetpack, 0.22, 0.28, 0.30, 12, matDark, tx, -0.66, -0.22);
    });
    const thrusterL = addCyl(jetpack, 0.18, 0.06, 0.62, 10, matCyanGlow, -0.60, -1.04, -0.22, 0, 0, 0, false);
    const thrusterR = addCyl(jetpack, 0.18, 0.06, 0.62, 10, matCyanGlow, 0.60, -1.04, -0.22, 0, 0, 0, false);
    const thrusterOutL = addCyl(jetpack, 0.12, 0.04, 0.44, 10, matAmberGlow, -1.04, -0.78, -0.16, 0, 0, -0.18, false);
    const thrusterOutR = addCyl(jetpack, 0.12, 0.04, 0.44, 10, matAmberGlow, 1.04, -0.78, -0.16, 0, 0, 0.18, false);

    // Swept Mecha Flight Wings (articulated!)
    const buildWing = (side: 1 | -1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.94, 0.48, -0.14);
      jetpack.add(wg);
      // Wing root hinge
      addBox(wg, 0.44, 0.38, 0.26, matDark, side * 0.16, 0, 0, 0.04);
      // Primary swept wing blade
      addBox(wg, 1.92, 0.62, 0.12, matRed, side * 1.10, 0.34, -0.06, 0.04, 0, side * -0.16, side * 0.28);
      addBox(wg, 1.66, 0.18, 0.14, matGold, side * 1.02, 0.60, -0.05, 0.02, 0, side * -0.16, side * 0.28);
      // Secondary lower wing feather + cyan energy trim
      addBox(wg, 1.38, 0.42, 0.10, matBlue, side * 0.90, -0.16, -0.04, 0.03, 0, side * -0.14, side * 0.12);
      addBox(wg, 1.10, 0.10, 0.12, matCyanGlow, side * 1.18, 0.42, -0.02, 0.02, 0, side * -0.16, side * 0.28);
      return wg;
    };
    const wingL = buildWing(1);
    const wingR = buildWing(-1);

    // Hinged crystal-cyan glass cockpit hatch (flips wide open on wave!)
    const hatchPivot = new THREE.Group();
    hatchPivot.position.set(0, 1.82, 0.84);
    spineGroup.add(hatchPivot);
    const hatchGlass = addBox(hatchPivot, 1.72, 1.30, 0.10, matGlass, 0, -0.65, 0, 0.04);
    hatchGlass.castShadow = false;
    addBox(hatchPivot, 1.78, 0.10, 0.15, matGold, 0, -0.02, 0.02, 0.02);
    addBox(hatchPivot, 1.78, 0.10, 0.15, matGold, 0, -1.28, 0.02, 0.02);
    addBox(hatchPivot, 0.10, 1.26, 0.14, matDark, -0.84, -0.65, 0.02, 0.02);
    addBox(hatchPivot, 0.10, 1.26, 0.14, matDark, 0.84, -0.65, 0.02, 0.02);
    const hatchLogo = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.27)), matRobotLogo);
    hatchLogo.position.set(0, -1.28, 0.11);
    hatchPivot.add(hatchLogo);

    // Heroic Mecha Head + Double V-Fin Golden Crest + Sensor Antennas + Glowing Visor!
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.32, 0.06);
    spineGroup.add(headGroup);
    addCyl(headGroup, 0.26, 0.30, 0.26, 12, matDark, 0, 0.04, 0);
    addBox(headGroup, 1.10, 0.98, 1.06, matWhite, 0, 0.56, 0, 0.12);
    addBox(headGroup, 1.18, 0.46, 0.78, matRed, 0, 0.86, -0.10, 0.08);
    // Double-tiered iconic V-fin gold crest horns!
    addBox(headGroup, 0.88, 0.18, 0.14, matGold, -0.50, 1.22, 0.36, 0.03, 0, 0, -0.46);
    addBox(headGroup, 0.88, 0.18, 0.14, matGold, 0.50, 1.22, 0.36, 0.03, 0, 0, 0.46);
    addBox(headGroup, 0.50, 0.12, 0.12, matGold, -0.30, 1.32, 0.30, 0.02, 0, 0, -0.68);
    addBox(headGroup, 0.50, 0.12, 0.12, matGold, 0.30, 1.32, 0.30, 0.02, 0, 0, 0.68);
    addBox(headGroup, 0.28, 0.28, 0.22, matGold, 0, 1.04, 0.48, 0.04);
    addBox(headGroup, 0.14, 0.14, 0.08, matCyanGlow, 0, 1.06, 0.58, 0.02);
    // Twin side ear sensor antennas + vulcan cheek vents
    [-1, 1].forEach((side) => {
      addBox(headGroup, 0.14, 0.40, 0.38, matDark, side * 0.60, 0.56, 0, 0.03);
      addCyl(headGroup, 0.03, 0.045, 0.52, 8, matSilver, side * 0.62, 0.96, -0.04, -0.14, 0, side * -0.08);
      addBox(headGroup, 0.08, 0.08, 0.08, matAmberGlow, side * 0.64, 1.22, -0.08, 0.02);
    });
    // Glowing sharp visor eyes & silver battle faceplate
    addBox(headGroup, 0.84, 0.24, 0.16, matCyanGlow, 0, 0.64, 0.50, 0.04);
    addBox(headGroup, 0.72, 0.26, 0.20, matSilver, 0, 0.30, 0.50, 0.04);
    addBox(headGroup, 0.42, 0.05, 0.06, matDark, 0, 0.26, 0.60, 0.01);

    // Massive Shoulder Missile Pods + Armored Arms + Power Sword (R) + Aegis & Energy Shield (L)!
    let energyShieldGroup: THREE.Group | null = null;
    let energyShieldInnerRing: THREE.Mesh | null = null;
    const buildArm = (side: 1 | -1) => {
      const sg = new THREE.Group();
      sg.position.set(side * 1.80, 1.84, 0);
      spineGroup.add(sg);

      // Giant layered shoulder pauldron
      addBox(sg, 1.02, 0.82, 1.08, side === 1 ? matBlue : matRed, 0, 0.18, 0, 0.12);
      addBox(sg, 1.06, 0.18, 1.12, matGold, 0, 0.48, 0, 0.04);
      addBox(sg, 0.28, 0.46, 0.72, matWhite, side * 0.48, 0.16, 0, 0.06, 0, 0, side * -0.22);

      // Top-mounted Twin Shoulder Missile Pod!
      const pod = new THREE.Group();
      pod.position.set(side * 0.08, 0.72, -0.04);
      sg.add(pod);
      addBox(pod, 0.68, 0.44, 0.66, matDark, 0, 0, 0, 0.05);
      addBox(pod, 0.72, 0.10, 0.68, matSilver, 0, 0.22, 0, 0.02);
      [-0.18, 0.18].forEach((mx) => {
        [-0.10, 0.10].forEach((my) => {
          addCyl(pod, 0.07, 0.07, 0.12, 10, matRed, mx, my, 0.34, Math.PI * 0.5, 0, 0);
        });
      });

      // Upper arm + bicep piston
      addBox(sg, 0.68, 0.86, 0.72, matSilver, 0, -0.58, 0, 0.08);
      addCyl(sg, 0.07, 0.07, 0.66, 8, matGold, side * 0.34, -0.58, -0.18);

      const eg = new THREE.Group();
      eg.position.set(0, -1.04, 0);
      sg.add(eg);
      // Massive armored forearm gauntlet + fist
      addBox(eg, 0.84, 0.98, 0.86, side === 1 ? matRed : matBlue, 0, -0.44, 0.04, 0.10);
      addBox(eg, 0.88, 0.16, 0.88, matSilver, 0, -0.80, 0.04, 0.03);
      addBox(eg, 0.66, 0.48, 0.66, matDark, 0, -1.06, 0.04, 0.08);

      if (side === -1) {
        // Giant glowing HYPER POWER SWORD held in right fist!
        const sword = new THREE.Group();
        sword.position.set(0, -1.08, 0.44);
        sword.rotation.x = Math.PI * 0.38;
        eg.add(sword);
        addBox(sword, 0.18, 0.72, 0.18, matGold, 0, -0.18, 0, 0.03);
        addBox(sword, 0.86, 0.22, 0.26, matGold, 0, 0.22, 0, 0.04);
        addBox(sword, 0.22, 0.20, 0.28, matCyanGlow, 0, 0.22, 0, 0.03);
        addBox(sword, 0.34, 2.58, 0.10, matSilver, 0, 1.58, 0, 0.02);
        addBox(sword, 0.16, 2.36, 0.13, matCyanGlow, 0, 1.52, 0, 0.02);
      } else {
        // Twin-barrel Forearm Plasma Pulse Cannon mounted along outer wrist!
        const kanonPulsa = new THREE.Group();
        kanonPulsa.position.set(0.32, -0.48, 0.46);
        eg.add(kanonPulsa);
        addBox(kanonPulsa, 0.30, 0.36, 0.74, matDark, 0, 0, 0, 0.04);
        [-0.08, 0.08].forEach((bx) => {
          addCyl(kanonPulsa, 0.06, 0.07, 0.64, 10, matSilver, bx, 0, 0.56, Math.PI * 0.5, 0, 0);
          addCyl(kanonPulsa, 0.045, 0.045, 0.12, 10, matCyanGlow, bx, 0, 0.88, Math.PI * 0.5, 0, 0, false);
        });

        // Upgraded Tactical Aegis Mecha Shield (physical layered armor + holographic energy barrier!)
        const shieldGroup = new THREE.Group();
        shieldGroup.position.set(0.56, -0.44, 0.06);
        eg.add(shieldGroup);
        addBox(shieldGroup, 0.20, 2.02, 1.38, matBlue, 0, 0, 0, 0.08);
        addBox(shieldGroup, 0.22, 0.42, 1.14, matRed, 0.01, 1.06, 0, 0.06);
        addBox(shieldGroup, 0.22, 0.46, 0.92, matRed, 0.01, -1.08, 0, 0.06);
        addBox(shieldGroup, 0.24, 1.48, 0.92, matWhite, 0.03, 0, 0, 0.05);
        addBox(shieldGroup, 0.27, 1.92, 0.14, matGold, 0.05, 0, 0, 0.03);
        addBox(shieldGroup, 0.27, 0.16, 1.24, matGold, 0.05, 0.04, 0, 0.03);
        addBox(shieldGroup, 0.22, 0.18, 0.30, matSilver, 0.02, 0.86, 0.60, 0.03);
        addBox(shieldGroup, 0.22, 0.18, 0.30, matSilver, 0.02, 0.86, -0.60, 0.03);
        addBox(shieldGroup, 0.22, 0.18, 0.30, matSilver, 0.02, -0.86, 0.56, 0.03);
        addBox(shieldGroup, 0.22, 0.18, 0.30, matSilver, 0.02, -0.86, -0.56, 0.03);
        addCyl(shieldGroup, 0.30, 0.34, 0.12, 6, matDark, 0.14, 0.04, 0, 0, 0, Math.PI * 0.5);
        addCyl(shieldGroup, 0.20, 0.20, 0.14, 6, matCyanGlow, 0.17, 0.04, 0, 0, 0, Math.PI * 0.5, false);

        // Toggleable holographic cyan hexagonal energy shield barrier
        energyShieldGroup = new THREE.Group();
        energyShieldGroup.position.set(0.30, 0.04, 0);
        energyShieldGroup.visible = false;
        energyShieldGroup.scale.setScalar(0.01);
        shieldGroup.add(energyShieldGroup);

        const fieldBarrier = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(1.56, 1.56, 0.06, 6)),
          matShieldField,
        );
        fieldBarrier.rotation.z = Math.PI * 0.5;
        fieldBarrier.castShadow = false;
        energyShieldGroup.add(fieldBarrier);

        const outerHexRing = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(1.56, 0.055, 8, 6)),
          matShieldEdge,
        );
        outerHexRing.rotation.y = Math.PI * 0.5;
        outerHexRing.castShadow = false;
        energyShieldGroup.add(outerHexRing);

        energyShieldInnerRing = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.98, 0.032, 8, 6)),
          matShieldEdge,
        );
        energyShieldInnerRing.rotation.y = Math.PI * 0.5;
        energyShieldInnerRing.position.x = 0.04;
        energyShieldInnerRing.castShadow = false;
        energyShieldGroup.add(energyShieldInnerRing);

        for (let si = 0; si < 3; si++) {
          const spoke = addBox(
            energyShieldGroup,
            0.03,
            0.04,
            3.02,
            matShieldEdge,
            0.03,
            0,
            0,
            0.01,
            (si * Math.PI) / 3,
            0,
            0,
          );
          spoke.castShadow = false;
        }
      }
      return { sg, eg };
    };
    const armL = buildArm(1);
    const armR = buildArm(-1);

    let forceHatchOpen = false;
    let combatMode = false;
    let shieldActive = false;
    const rig: ArmadaRig = {
      id: 'robot',
      root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update(dt, elapsed, pose) {
        const t = elapsed;
        const hatchOpen = forceHatchOpen || pose === 'wave';
        hatchPivot.rotation.x = damp(hatchPivot.rotation.x, hatchOpen ? -1.85 : 0, 6.5, dt);

        // Animate toggleable holographic energy shield element
        if (energyShieldGroup) {
          const targetShieldScale = shieldActive ? 1 + Math.sin(t * 5.2) * 0.025 : 0.001;
          const nextScale = damp(energyShieldGroup.scale.x, targetShieldScale, 10, dt);
          energyShieldGroup.scale.setScalar(nextScale);
          energyShieldGroup.visible = nextScale > 0.04;
          if (energyShieldInnerRing && shieldActive) {
            energyShieldInnerRing.rotation.x += dt * 0.85;
          }
        }
        matShieldEdge.emissiveIntensity = shieldActive ? 1.65 + Math.sin(t * 6.5) * 0.35 : 0.5;
        matShieldField.opacity = shieldActive ? 0.24 + Math.sin(t * 4.5) * 0.05 : 0;

        // Keep cockpit camera unobstructed when user opens 'Lihat Dalam'
        const guardHold = shieldActive && !forceHatchOpen;

        if (combatMode && pose === 'walk') {
          const w = t * 4.0;
          hipsGroup.position.y = damp(hipsGroup.position.y, 2.48 + Math.abs(Math.sin(w)) * 0.14, 9, dt);
          legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.44, 9, dt);
          legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.44, 9, dt);
          legL.rotation.z = damp(legL.rotation.z, 0.10, 8, dt);
          legR.rotation.z = damp(legR.rotation.z, -0.10, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.14, 8, dt);
          spineGroup.rotation.y = damp(spineGroup.rotation.y, Math.sin(w) * 0.12 - 0.16, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.05, 8, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.92 - Math.sin(w) * 0.34, 8, dt);
          armR.sg.rotation.y = damp(armR.sg.rotation.y, -0.24, 8, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.26, 8, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.42, 8, dt);
          armR.eg.rotation.y = damp(armR.eg.rotation.y, 0.18, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, forceHatchOpen ? -0.35 : -0.78, 8, dt);
          armL.sg.rotation.y = damp(armL.sg.rotation.y, forceHatchOpen ? -0.22 : -0.82, 8, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, forceHatchOpen ? 0.28 : 0.20, 8, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.62, 8, dt);
          armL.eg.rotation.y = damp(armL.eg.rotation.y, forceHatchOpen ? 0 : -0.20, 8, dt);
          wingL.rotation.y = damp(wingL.rotation.y, 0.48, 7, dt);
          wingR.rotation.y = damp(wingR.rotation.y, -0.48, 7, dt);
          thrusterL.scale.y = 1.38 + Math.abs(Math.sin(t * 28)) * 0.42;
          thrusterR.scale.y = thrusterL.scale.y;
          thrusterOutL.scale.y = thrusterL.scale.y * 0.96;
          thrusterOutR.scale.y = thrusterOutL.scale.y;
        } else if (combatMode && pose === 'wave') {
          hipsGroup.position.y = damp(hipsGroup.position.y, 2.50, 8, dt);
          legL.rotation.x = damp(legL.rotation.x, -0.14, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0.16, 8, dt);
          legL.rotation.z = damp(legL.rotation.z, 0.12, 8, dt);
          legR.rotation.z = damp(legR.rotation.z, -0.12, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, -0.04, 8, dt);
          spineGroup.rotation.y = damp(spineGroup.rotation.y, -0.12, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, 0, 8, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -2.18, 8, dt);
          armR.sg.rotation.y = damp(armR.sg.rotation.y, -0.12, 8, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.26, 8, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.18, 8, dt);
          armR.eg.rotation.y = damp(armR.eg.rotation.y, 0.08, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, forceHatchOpen ? -0.35 : -0.74, 8, dt);
          armL.sg.rotation.y = damp(armL.sg.rotation.y, forceHatchOpen ? -0.20 : -0.72, 8, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, forceHatchOpen ? 0.28 : 0.22, 8, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.68, 8, dt);
          armL.eg.rotation.y = damp(armL.eg.rotation.y, 0, 8, dt);
          wingL.rotation.y = damp(wingL.rotation.y, 0.54, 6, dt);
          wingR.rotation.y = damp(wingR.rotation.y, -0.54, 6, dt);
          thrusterL.scale.y = 1.16 + Math.sin(t * 20) * 0.18;
          thrusterR.scale.y = thrusterL.scale.y;
          thrusterOutL.scale.y = 1.04;
          thrusterOutR.scale.y = 1.04;
        } else if (combatMode) {
          // Periodic heroic sword slash cycle!
          const cycle = t % 2.8;
          const isWindup = cycle > 1.35 && cycle <= 1.95;
          const isSlash = cycle > 1.95 && cycle <= 2.42;

          hipsGroup.position.y = damp(hipsGroup.position.y, 2.495 + Math.sin(t * 2.8) * 0.035, 8, dt);
          legL.rotation.x = damp(legL.rotation.x, -0.18, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0.20, 8, dt);
          legL.rotation.z = damp(legL.rotation.z, 0.12, 8, dt);
          legR.rotation.z = damp(legR.rotation.z, -0.12, 8, dt);

          const twistTarget = isWindup ? -0.34 : isSlash ? 0.22 : -0.18 + Math.sin(t * 2.2) * 0.05;
          spineGroup.rotation.x = damp(spineGroup.rotation.x, isSlash ? 0.16 : 0.10, 9, dt);
          spineGroup.rotation.y = damp(spineGroup.rotation.y, twistTarget, 10, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, isSlash ? -0.05 : 0.02, 8, dt);

          const rSgX = isWindup ? -1.82 : isSlash ? -0.46 : -0.94 + Math.sin(t * 2.8) * 0.05;
          const rSgY = isWindup ? 0.24 : isSlash ? -0.48 : -0.18;
          const rSgZ = isWindup ? -0.42 : isSlash ? -0.12 : -0.26;
          const rEgX = isWindup ? -0.68 : isSlash ? -0.26 : -0.48;
          armR.sg.rotation.x = damp(armR.sg.rotation.x, rSgX, isSlash ? 15 : 9, dt);
          armR.sg.rotation.y = damp(armR.sg.rotation.y, rSgY, isSlash ? 15 : 9, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, rSgZ, isSlash ? 15 : 9, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, rEgX, isSlash ? 15 : 9, dt);
          armR.eg.rotation.y = damp(armR.eg.rotation.y, isSlash ? -0.24 : 0.12, 10, dt);

          armL.sg.rotation.x = damp(
            armL.sg.rotation.x,
            forceHatchOpen ? -0.34 : guardHold ? -0.84 : -0.70,
            9,
            dt,
          );
          armL.sg.rotation.y = damp(
            armL.sg.rotation.y,
            forceHatchOpen ? -0.20 : guardHold ? -0.94 : -0.76,
            9,
            dt,
          );
          armL.sg.rotation.z = damp(armL.sg.rotation.z, forceHatchOpen ? 0.28 : 0.20, 9, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, guardHold ? -0.66 : -0.58, 9, dt);
          armL.eg.rotation.y = damp(armL.eg.rotation.y, forceHatchOpen ? 0 : -0.24, 9, dt);

          wingL.rotation.y = damp(wingL.rotation.y, 0.46 + (isSlash ? 0.14 : 0), 7, dt);
          wingR.rotation.y = damp(wingR.rotation.y, -0.46 - (isSlash ? 0.14 : 0), 7, dt);
          thrusterL.scale.y = (isSlash ? 1.38 : 1.02) + Math.sin(t * 22) * 0.14;
          thrusterR.scale.y = thrusterL.scale.y;
          thrusterOutL.scale.y = thrusterL.scale.y * 0.88;
          thrusterOutR.scale.y = thrusterOutL.scale.y;
        } else if (pose === 'walk') {
          const w = t * 3.2;
          hipsGroup.position.y = damp(hipsGroup.position.y, 2.58 + Math.abs(Math.sin(w)) * 0.12, 9, dt);
          legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.38, 9, dt);
          legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.38, 9, dt);
          legL.rotation.z = damp(legL.rotation.z, 0, 8, dt);
          legR.rotation.z = damp(legR.rotation.z, 0, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0, 8, dt);
          spineGroup.rotation.y = damp(spineGroup.rotation.y, 0, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.04, 8, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.42 - Math.sin(w) * 0.28, 8, dt);
          armR.sg.rotation.y = damp(armR.sg.rotation.y, 0, 8, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, 0, 8, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.35, 8, dt);
          armR.eg.rotation.y = damp(armR.eg.rotation.y, 0, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, guardHold ? -0.78 : -0.28 + Math.sin(w) * 0.28, 8, dt);
          armL.sg.rotation.y = damp(armL.sg.rotation.y, guardHold ? -0.82 : 0, 8, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, guardHold ? 0.18 : 0, 8, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, guardHold ? -0.66 : -0.46, 8, dt);
          armL.eg.rotation.y = damp(armL.eg.rotation.y, guardHold ? -0.18 : 0, 8, dt);
          wingL.rotation.y = damp(wingL.rotation.y, 0.24, 6, dt);
          wingR.rotation.y = damp(wingR.rotation.y, -0.24, 6, dt);
          thrusterL.scale.y = 1.15 + Math.abs(Math.sin(t * 24)) * 0.40;
          thrusterR.scale.y = thrusterL.scale.y;
          thrusterOutL.scale.y = thrusterL.scale.y * 0.95;
          thrusterOutR.scale.y = thrusterOutL.scale.y;
        } else if (pose === 'wave') {
          hipsGroup.position.y = damp(hipsGroup.position.y, 2.58, 8, dt);
          legL.rotation.x = damp(legL.rotation.x, 0, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
          legL.rotation.z = damp(legL.rotation.z, 0, 8, dt);
          legR.rotation.z = damp(legR.rotation.z, 0, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0, 8, dt);
          spineGroup.rotation.y = damp(spineGroup.rotation.y, 0, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, 0, 8, dt);
          // Heroic victory sword raise + open tactical cockpit + flared flight wings!
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -2.05, 8, dt);
          armR.sg.rotation.y = damp(armR.sg.rotation.y, 0, 8, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, 0, 8, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.22, 8, dt);
          armR.eg.rotation.y = damp(armR.eg.rotation.y, 0, 8, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, guardHold ? -0.76 : -0.58, 8, dt);
          armL.sg.rotation.y = damp(armL.sg.rotation.y, guardHold ? -0.68 : 0, 8, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, guardHold ? 0.16 : 0, 8, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.78, 8, dt);
          armL.eg.rotation.y = damp(armL.eg.rotation.y, guardHold ? -0.14 : 0, 8, dt);
          wingL.rotation.y = damp(wingL.rotation.y, 0.42, 6, dt);
          wingR.rotation.y = damp(wingR.rotation.y, -0.42, 6, dt);
          thrusterL.scale.y = 0.85 + Math.sin(t * 16) * 0.12;
          thrusterR.scale.y = thrusterL.scale.y;
          thrusterOutL.scale.y = 0.82;
          thrusterOutR.scale.y = 0.82;
        } else {
          hipsGroup.position.y = damp(hipsGroup.position.y, 2.58 + Math.sin(t * 1.9) * 0.04, 7, dt);
          legL.rotation.x = damp(legL.rotation.x, 0, 8, dt);
          legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
          legL.rotation.z = damp(legL.rotation.z, 0, 8, dt);
          legR.rotation.z = damp(legR.rotation.z, 0, 8, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, 0, 8, dt);
          spineGroup.rotation.y = damp(spineGroup.rotation.y, 0, 8, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, 0, 8, dt);
          armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.22 + Math.sin(t * 1.8) * 0.04, 7, dt);
          armR.sg.rotation.y = damp(armR.sg.rotation.y, 0, 7, dt);
          armR.sg.rotation.z = damp(armR.sg.rotation.z, 0, 7, dt);
          armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.35, 7, dt);
          armR.eg.rotation.y = damp(armR.eg.rotation.y, 0, 7, dt);
          armL.sg.rotation.x = damp(armL.sg.rotation.x, guardHold ? -0.78 : -0.20 - Math.sin(t * 1.8) * 0.04, 7, dt);
          armL.sg.rotation.y = damp(armL.sg.rotation.y, guardHold ? -0.84 : 0, 7, dt);
          armL.sg.rotation.z = damp(armL.sg.rotation.z, guardHold ? 0.18 : 0, 7, dt);
          armL.eg.rotation.x = damp(armL.eg.rotation.x, guardHold ? -0.68 : -0.45, 7, dt);
          armL.eg.rotation.y = damp(armL.eg.rotation.y, guardHold ? -0.20 : 0, 7, dt);
          wingL.rotation.y = damp(wingL.rotation.y, 0.08 + Math.sin(t * 1.4) * 0.03, 5, dt);
          wingR.rotation.y = damp(wingR.rotation.y, -0.08 - Math.sin(t * 1.4) * 0.03, 5, dt);
          thrusterL.scale.y = 0.58 + Math.sin(t * 12) * 0.10;
          thrusterR.scale.y = thrusterL.scale.y;
          thrusterOutL.scale.y = 0.45 + Math.sin(t * 12) * 0.08;
          thrusterOutR.scale.y = thrusterOutL.scale.y;
        }

        headGroup.rotation.y = combatMode
          ? damp(headGroup.rotation.y, -spineGroup.rotation.y * 0.85 + Math.sin(t * 1.4) * 0.06, 9, dt)
          : damp(headGroup.rotation.y, Math.sin(t * 0.9) * 0.14, 7, dt);
      },
    };
    return {
      rig,
      spineGroup,
      hipsGroup,
      setForceHatchOpen(open: boolean) {
        forceHatchOpen = open;
      },
      setCombatMode(enabled: boolean) {
        combatMode = enabled;
      },
      setShieldActive(enabled: boolean) {
        shieldActive = enabled;
      },
    };
  }

  const ufo = buildUfo();
  const roketBuilt = buildRoket();
  const roket = roketBuilt.rig;
  const astronot = buildAstronot();
  const robotBuilt = buildRobotTempur();
  const robot = robotBuilt.rig;

  const rigs: ArmadaRig[] = [ufo, roket, astronot, robot];
  const byId: Record<ArmadaId, ArmadaRig> = {
    ufo,
    roket,
    astronot,
    robot,
  };

  return {
    rigs,
    byId,
    roketParts: {
      shipPivot: roketBuilt.shipPivot,
      setForceCanopyOpen: roketBuilt.setForceCanopyOpen,
      setEngineState: roketBuilt.setEngineState,
    },
    robotParts: {
      spineGroup: robotBuilt.spineGroup,
      hipsGroup: robotBuilt.hipsGroup,
      setForceHatchOpen: robotBuilt.setForceHatchOpen,
      setCombatMode: robotBuilt.setCombatMode,
      setShieldActive: robotBuilt.setShieldActive,
    },
    dispose() {
      rigs.forEach((r) => {
        scene.remove(r.root);
        scene.remove(r.contactShadow);
      });
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      disposablesTex.forEach((t) => t.dispose());
    },
  };
}
