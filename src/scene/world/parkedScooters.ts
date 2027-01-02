import * as THREE from 'three';
import { addM, createBevelShape } from './lokasiPart1';
import type { TrackGeo, TrackMat } from './commonAppliances';

function roundedShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rad = Math.min(r, hw, hh);
  return new THREE.Shape()
    .moveTo(-hw + rad, -hh)
    .lineTo(hw - rad, -hh)
    .quadraticCurveTo(hw, -hh, hw, -hh + rad)
    .lineTo(hw, hh - rad)
    .quadraticCurveTo(hw, hh, hw - rad, hh)
    .lineTo(-hw + rad, hh)
    .quadraticCurveTo(-hw, hh, -hw, hh - rad)
    .lineTo(-hw, -hh + rad)
    .quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
}

interface ScooterPalette {
  body: THREE.Material;
  accent: THREE.Material;
  seat: THREE.Material;
  rubber: THREE.Material;
  rim: THREE.Material;
  chrome: THREE.Material;
  darkPlastic: THREE.Material;
  headlight: THREE.Material;
  taillight: THREE.Material;
  glass?: THREE.Material;
}

function makeWheel(
  parent: THREE.Object3D,
  trackGeo: TrackGeo,
  pal: ScooterPalette,
  r: number,
  tube: number,
  z: number,
  spokes = 6,
) {
  const wg = new THREE.Group();
  wg.position.set(0, r + tube * 0.9, z);
  parent.add(wg);

  addM(wg, trackGeo(new THREE.TorusGeometry(r, tube, 12, 26)), pal.rubber, 0, 0, 0, 0, Math.PI / 2, 0, true, false);
  addM(wg, trackGeo(new THREE.TorusGeometry(r - tube * 0.72, tube * 0.34, 8, 22)), pal.rim, 0, 0, 0, 0, Math.PI / 2, 0, false, false);
  addM(wg, trackGeo(new THREE.CylinderGeometry(tube * 1.15, tube * 1.15, tube * 2.1, 12)), pal.rim, 0, 0, 0, 0, 0, Math.PI / 2);

  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    addM(
      wg,
      trackGeo(new THREE.BoxGeometry(0.022, r * 1.5, 0.032)),
      pal.rim,
      0,
      0,
      0,
      a,
      0,
      0,
      false,
      false,
    );
  }
  // Front brake disc on right wheel hub
  if (z > 0) {
    addM(wg, trackGeo(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.012, 16)), pal.chrome, 0.068, 0, 0, 0, 0, Math.PI / 2, false, false);
  }
}

function addKickstandAndExhaust(parent: THREE.Object3D, trackGeo: TrackGeo, pal: ScooterPalette, rearZ: number) {
  // Subtle left side kickstand grounded flush at y = 0
  addM(parent, trackGeo(new THREE.CylinderGeometry(0.012, 0.01, 0.28, 6)), pal.darkPlastic, -0.17, 0.12, -0.05, 0, 0, -0.52, false, false);
  // Muffler / exhaust on right rear side
  addM(parent, trackGeo(new THREE.CylinderGeometry(0.052, 0.062, 0.54, 12)), pal.darkPlastic, 0.18, 0.28, rearZ + 0.06, Math.PI / 2 - 0.2, 0, 0, true, false);
  addM(parent, trackGeo(new THREE.CylinderGeometry(0.032, 0.04, 0.06, 10)), pal.chrome, 0.18, 0.34, rearZ - 0.21, Math.PI / 2 - 0.2, 0, 0, false, false);
}

function addHandlebarsAndMirrors(
  parent: THREE.Object3D,
  trackGeo: TrackGeo,
  pal: ScooterPalette,
  y: number,
  z: number,
  roundMirror = false,
) {
  // Handlebar tube & grips
  addM(parent, trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 10)), pal.darkPlastic, 0, y, z, 0, 0, Math.PI / 2);
  ([-0.31, 0.31] as const).forEach((gx) => {
    addM(parent, trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 10)), pal.rubber, gx, y, z, 0, 0, Math.PI / 2);
  });
  // Mirrors
  ([-0.24, 0.24] as const).forEach((mx) => {
    const sign = Math.sign(mx);
    addM(parent, trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6)), pal.chrome, mx, y + 0.11, z - 0.01, 0, 0, -sign * 0.22);
    if (roundMirror) {
      addM(parent, trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 14)), pal.chrome, mx + sign * 0.045, y + 0.21, z - 0.01, Math.PI / 2, 0, 0);
    } else {
      addM(parent, createBevelShape(roundedShape(0.11, 0.065, 0.022), 0.02, 0.005, trackGeo), pal.darkPlastic, mx + sign * 0.05, y + 0.21, z - 0.01);
    }
  });
}

function makeCommonParts(trackMat: TrackMat) {
  return {
    rubber: trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.9 })),
    chrome: trackMat(new THREE.MeshStandardMaterial({ color: 0xd9e2ec, roughness: 0.18, metalness: 0.9 })),
    darkPlastic: trackMat(new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.72, metalness: 0.15 })),
    headlight: trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1c9, emissiveIntensity: 0.55, roughness: 0.12 })),
    taillight: trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0xdc2626, emissiveIntensity: 0.55, roughness: 0.2 })),
    glass: trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1f2937, roughness: 0.08, transmission: 0.55, transparent: true, opacity: 0.65 })),
  };
}

/**
 * 1. Yamaha NMax (Maxi Scooter) — matte gunmetal charcoal, tall smoked windshield,
 * stepped touring dual seat, twin rear shocks, chunky tires. Rooted at y = 0 facing +Z.
 */
export function buildParkedNMax(trackGeo: TrackGeo, trackMat: TrackMat, scale = 0.78): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Motor_NMax';
  const common = makeCommonParts(trackMat);
  const pal: ScooterPalette = {
    ...common,
    body: trackMat(new THREE.MeshPhysicalMaterial({ color: 0x3b4450, roughness: 0.42, metalness: 0.42, clearcoat: 0.35 })),
    accent: trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.3, metalness: 0.72 })),
    seat: trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2328, roughness: 0.82 })),
    rim: trackMat(new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.38, metalness: 0.55 })),
  };

  makeWheel(g, trackGeo, pal, 0.23, 0.075, 0.76, 6);
  makeWheel(g, trackGeo, pal, 0.23, 0.082, -0.68, 6);

  // Twin rear shock absorbers (maxi scooter signature)
  ([-0.145, 0.145] as const).forEach((sx) => {
    addM(g, trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8)), pal.accent, sx, 0.48, -0.58, 0.28, 0, 0);
  });

  // Front fork + sculpted fender
  ([-0.095, 0.095] as const).forEach((fx) => {
    addM(g, trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.62, 8)), pal.darkPlastic, fx, 0.56, 0.67, -0.26, 0, 0);
  });
  addM(g, createBevelShape(roundedShape(0.22, 0.38, 0.08), 0.12, 0.02, trackGeo), pal.body, 0, 0.54, 0.78, Math.PI / 2 - 0.18, 0, 0);

  // Wide maxi floorboard tunnel + body fairing
  addM(g, createBevelShape(roundedShape(0.36, 0.82, 0.08), 0.16, 0.02, trackGeo), pal.darkPlastic, 0, 0.34, 0.06, Math.PI / 2, 0, 0);
  // Central backbone fuel tunnel (signature NMax!)
  addM(g, createBevelShape(roundedShape(0.18, 0.58, 0.06), 0.2, 0.025, trackGeo), pal.body, 0, 0.48, 0.14, Math.PI / 2, 0, 0);

  // Muscular wide rear body side pods
  addM(g, createBevelShape(roundedShape(0.42, 0.88, 0.12), 0.28, 0.04, trackGeo), pal.body, 0, 0.62, -0.44, Math.PI / 2 + 0.08, 0, 0);
  addM(g, createBevelShape(roundedShape(0.44, 0.3, 0.05), 0.045, 0.015, trackGeo), pal.accent, 0, 0.66, -0.34, Math.PI / 2, 0, 0);

  // Broad front maxi fairing nose + dual LED brow headlights
  addM(g, createBevelShape(roundedShape(0.44, 0.62, 0.12), 0.36, 0.045, trackGeo), pal.body, 0, 0.82, 0.54, 0.3, 0, 0);
  ([-0.12, 0.12] as const).forEach((hx) => {
    addM(g, trackGeo(new THREE.BoxGeometry(0.14, 0.055, 0.06)), pal.headlight, hx, 0.88, 0.77, 0.22, 0, 0);
  });
  // Tall smoked touring windshield (NMax signature!)
  addM(g, createBevelShape(roundedShape(0.32, 0.44, 0.09), 0.02, 0.008, trackGeo), pal.glass ?? pal.darkPlastic, 0, 1.24, 0.54, -0.42, 0, 0);

  // Stepped wide touring dual seat
  addM(g, createBevelShape(roundedShape(0.32, 0.56, 0.1), 0.11, 0.03, trackGeo), pal.seat, 0, 0.79, -0.18, Math.PI / 2, 0, 0);
  addM(g, createBevelShape(roundedShape(0.31, 0.42, 0.1), 0.13, 0.03, trackGeo), pal.seat, 0, 0.87, -0.54, Math.PI / 2, 0, 0);
  // Taillight & rear grab bar
  addM(g, trackGeo(new THREE.BoxGeometry(0.28, 0.065, 0.06)), pal.taillight, 0, 0.77, -0.88);
  addM(g, trackGeo(new THREE.TorusGeometry(0.18, 0.022, 8, 16, Math.PI)), pal.accent, 0, 0.86, -0.78, Math.PI / 2, 0, Math.PI);

  addHandlebarsAndMirrors(g, trackGeo, pal, 1.07, 0.42, false);
  addKickstandAndExhaust(g, trackGeo, pal, -0.68);

  g.scale.setScalar(scale);
  g.rotation.y = 0;
  return g;
}

/**
 * 2. Honda Vario 160cc — sporty matte black body with crisp crimson-red accents,
 * flat deck, aggressive sharp front fairing, slim seat, single rear shock feel.
 */
export function buildParkedVario160(trackGeo: TrackGeo, trackMat: TrackMat, scale = 0.78): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Motor_Vario160';
  const common = makeCommonParts(trackMat);
  const pal: ScooterPalette = {
    ...common,
    body: trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1e2228, roughness: 0.36, metalness: 0.3, clearcoat: 0.5 })),
    accent: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xc22b2b, roughness: 0.28, metalness: 0.25, clearcoat: 0.65 })),
    seat: trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.8 })),
    rim: trackMat(new THREE.MeshStandardMaterial({ color: 0x70583e, roughness: 0.34, metalness: 0.68 })), // sporty burnt-bronze rims
  };

  makeWheel(g, trackGeo, pal, 0.24, 0.068, 0.74, 8);
  makeWheel(g, trackGeo, pal, 0.24, 0.074, -0.66, 8);

  // Front fork & sharp fender
  ([-0.088, 0.088] as const).forEach((fx) => {
    addM(g, trackGeo(new THREE.CylinderGeometry(0.02, 0.023, 0.62, 8)), pal.darkPlastic, fx, 0.57, 0.65, -0.27, 0, 0);
  });
  addM(g, createBevelShape(roundedShape(0.2, 0.36, 0.06), 0.1, 0.02, trackGeo), pal.accent, 0, 0.56, 0.76, Math.PI / 2 - 0.2, 0, 0);

  // Signature Vario flat footboard
  addM(g, createBevelShape(roundedShape(0.32, 0.66, 0.06), 0.11, 0.02, trackGeo), pal.darkPlastic, 0, 0.32, 0.08, Math.PI / 2, 0, 0);

  // Sharp angular side body with red racing decal strip
  addM(g, createBevelShape(roundedShape(0.36, 0.84, 0.08), 0.26, 0.03, trackGeo), pal.body, 0, 0.63, -0.4, Math.PI / 2 + 0.12, 0, 0);
  ([-0.19, 0.19] as const).forEach((sx) => {
    addM(g, trackGeo(new THREE.BoxGeometry(0.02, 0.085, 0.54)), pal.accent, sx, 0.69, -0.42, -0.18, 0, 0);
  });

  // Aggressive angled front fairing + sleek dual LED headlights + red nose accent
  addM(g, createBevelShape(roundedShape(0.38, 0.58, 0.07), 0.32, 0.035, trackGeo), pal.body, 0, 0.83, 0.52, 0.36, 0, 0);
  addM(g, createBevelShape(roundedShape(0.26, 0.24, 0.05), 0.05, 0.01, trackGeo), pal.accent, 0, 0.9, 0.69, 0.36, 0, 0);
  ([-0.1, 0.1] as const).forEach((hx) => {
    addM(g, trackGeo(new THREE.BoxGeometry(0.11, 0.045, 0.055)), pal.headlight, hx, 0.77, 0.76, 0.28, -hx * 1.4, 0);
  });

  // Compact headlight visor/cowl on handlebars
  addM(g, createBevelShape(roundedShape(0.28, 0.15, 0.04), 0.12, 0.02, trackGeo), pal.body, 0, 1.07, 0.44);

  // Sporty tapered seat
  addM(g, createBevelShape(roundedShape(0.28, 0.76, 0.09), 0.11, 0.025, trackGeo), pal.seat, 0, 0.82, -0.34, Math.PI / 2 + 0.04, 0, 0);
  // Sharp LED tail & rear grab horn
  addM(g, trackGeo(new THREE.BoxGeometry(0.22, 0.055, 0.05)), pal.taillight, 0, 0.82, -0.84);
  addM(g, trackGeo(new THREE.TorusGeometry(0.145, 0.018, 8, 14, Math.PI)), pal.darkPlastic, 0, 0.88, -0.75, Math.PI / 2, 0, Math.PI);

  addHandlebarsAndMirrors(g, trackGeo, pal, 1.06, 0.41, false);
  addKickstandAndExhaust(g, trackGeo, pal, -0.66);

  g.scale.setScalar(scale);
  return g;
}

/**
 * 3. Yamaha Fazzio Pink ("Vazio pink") — retro-modern boxy-rounded scooter in glossy pastel pink,
 * oval/round LED headlamp, warm cream/caramel seat, chrome round mirrors.
 */
export function buildParkedFazzioPink(trackGeo: TrackGeo, trackMat: TrackMat, scale = 0.78): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Motor_FazzioPink';
  const common = makeCommonParts(trackMat);
  const pal: ScooterPalette = {
    ...common,
    body: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4a6bd, roughness: 0.22, metalness: 0.08, clearcoat: 0.82, clearcoatRoughness: 0.12 })),
    accent: trackMat(new THREE.MeshStandardMaterial({ color: 0xf8f3eb, roughness: 0.42 })),
    seat: trackMat(new THREE.MeshStandardMaterial({ color: 0x7a4e32, roughness: 0.72 })),
    rim: trackMat(new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.42, metalness: 0.35 })),
  };

  makeWheel(g, trackGeo, pal, 0.2, 0.068, 0.68, 6);
  makeWheel(g, trackGeo, pal, 0.2, 0.072, -0.62, 6);

  // Retro front fork & rounded pink fender
  ([-0.082, 0.082] as const).forEach((fx) => {
    addM(g, trackGeo(new THREE.CylinderGeometry(0.019, 0.022, 0.56, 8)), pal.darkPlastic, fx, 0.5, 0.59, -0.24, 0, 0);
  });
  addM(g, createBevelShape(roundedShape(0.22, 0.34, 0.1), 0.12, 0.025, trackGeo), pal.body, 0, 0.49, 0.68, Math.PI / 2 - 0.12, 0, 0);

  // Flat compact floorboard
  addM(g, createBevelShape(roundedShape(0.32, 0.62, 0.08), 0.11, 0.02, trackGeo), pal.darkPlastic, 0, 0.3, 0.05, Math.PI / 2, 0, 0);

  // Fazzio signature rounded-box pastel pink rear hull + cream emblem strip
  addM(g, createBevelShape(roundedShape(0.4, 0.78, 0.14), 0.3, 0.05, trackGeo), pal.body, 0, 0.6, -0.36, Math.PI / 2, 0, 0);
  ([-0.205, 0.205] as const).forEach((sx) => {
    addM(g, createBevelShape(roundedShape(0.32, 0.09, 0.04), 0.015, 0.005, trackGeo), pal.accent, sx, 0.62, -0.34, 0, Math.PI / 2, 0);
  });

  // Upright retro-modern front apron with vertical oval grille badge
  addM(g, createBevelShape(roundedShape(0.36, 0.58, 0.12), 0.24, 0.045, trackGeo), pal.body, 0, 0.78, 0.45, 0.16, 0, 0);
  addM(g, createBevelShape(roundedShape(0.11, 0.22, 0.05), 0.04, 0.01, trackGeo), pal.accent, 0, 0.78, 0.58, 0.16, 0, 0);

  // Signature Fazzio handlebar oval headlamp cowl with chrome bezel
  addM(g, createBevelShape(roundedShape(0.28, 0.16, 0.07), 0.14, 0.025, trackGeo), pal.body, 0, 1.06, 0.38);
  addM(g, trackGeo(new THREE.TorusGeometry(0.068, 0.012, 8, 18)), pal.chrome, 0, 1.06, 0.46);
  addM(g, trackGeo(new THREE.CircleGeometry(0.064, 16)), pal.headlight, 0, 1.06, 0.455);

  // Warm caramel-brown retro flat seat
  addM(g, createBevelShape(roundedShape(0.32, 0.7, 0.12), 0.12, 0.032, trackGeo), pal.seat, 0, 0.8, -0.31, Math.PI / 2, 0, 0);
  // Oval retro taillight & chrome rear rack bar
  addM(g, createBevelShape(roundedShape(0.18, 0.08, 0.035), 0.04, 0.01, trackGeo), pal.taillight, 0, 0.68, -0.77);
  addM(g, trackGeo(new THREE.TorusGeometry(0.16, 0.016, 8, 16, Math.PI)), pal.chrome, 0, 0.82, -0.68, Math.PI / 2, 0, Math.PI);

  addHandlebarsAndMirrors(g, trackGeo, pal, 1.04, 0.35, true);
  addKickstandAndExhaust(g, trackGeo, pal, -0.62);

  g.scale.setScalar(scale);
  return g;
}

/**
 * 4. Parked Village Bicycle matching buildSepedaProp palette (teal frame, chrome rims, leather saddle, wicker basket).
 * Rooted flush at y = 0 facing +Z.
 */
export function buildParkedBicycle(trackGeo: TrackGeo, trackMat: TrackMat, scale = 0.84): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Sepeda_Parkir';

  const matFrame = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x2c7873, roughness: 0.28, metalness: 0.3, clearcoat: 0.65 }));
  const matChrome = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9e2ec, roughness: 0.16, metalness: 0.92 }));
  const matRubber = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.88 }));
  const matLeather = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.62 }));
  const matWicker = trackMat(new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.86 }));

  const wheelR = 0.34;
  ([0.52, -0.52] as const).forEach((zPos) => {
    const wg = new THREE.Group();
    wg.position.set(0, wheelR, zPos);
    addM(wg, trackGeo(new THREE.TorusGeometry(wheelR - 0.025, 0.028, 10, 26)), matRubber, 0, 0, 0, 0, Math.PI / 2, 0, true, false);
    addM(wg, trackGeo(new THREE.TorusGeometry(wheelR - 0.048, 0.012, 8, 22)), matChrome, 0, 0, 0, 0, Math.PI / 2, 0, false, false);
    addM(wg, trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.09, 10)), matChrome, 0, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      addM(wg, trackGeo(new THREE.CylinderGeometry(0.004, 0.004, (wheelR - 0.05) * 2, 6)), matChrome, 0, 0, 0, (i / 6) * Math.PI, 0, 0, false, false);
    }
    g.add(wg);
  });

  // Tubular steel frame (no blocky boxes!)
  const tube = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
    const curve = new THREE.LineCurve3(a, b);
    addM(g, trackGeo(new THREE.TubeGeometry(curve, 2, r, 8, false)), mat);
  };
  const bb = new THREE.Vector3(0, 0.3, -0.05);
  const seatTop = new THREE.Vector3(0, 0.78, -0.22);
  const headTop = new THREE.Vector3(0, 0.8, 0.36);
  const headBot = new THREE.Vector3(0, 0.62, 0.42);
  const rearHub = new THREE.Vector3(0, wheelR, -0.52);
  const frontHub = new THREE.Vector3(0, wheelR, 0.52);

  tube(bb, seatTop, 0.019, matFrame);
  tube(bb, headBot, 0.019, matFrame);
  tube(seatTop, headTop, 0.017, matFrame);
  tube(headBot, headTop, 0.022, matFrame);
  tube(rearHub, bb, 0.014, matFrame);
  tube(rearHub, seatTop, 0.013, matFrame);
  tube(headBot, frontHub, 0.015, matFrame);

  // Saddle & swept handlebars
  addM(g, createBevelShape(roundedShape(0.14, 0.24, 0.06), 0.045, 0.012, trackGeo), matLeather, 0, 0.86, -0.22, Math.PI / 2, 0, 0);
  addM(g, trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8)), matChrome, 0, 0.84, 0.35);
  addM(g, trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.54, 8)), matChrome, 0, 0.92, 0.33, 0, 0, Math.PI / 2);
  ([-0.24, 0.24] as const).forEach((gx) => {
    addM(g, trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8)), matLeather, gx, 0.92, 0.33, 0, 0, Math.PI / 2);
  });

  // Front wicker basket (classic village touch)
  addM(g, trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.2, 12)), matWicker, 0, 0.77, 0.5);
  // Subtle kickstand
  addM(g, trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6)), matChrome, -0.11, 0.16, -0.12, 0, 0, -0.42);

  g.scale.setScalar(scale);
  return g;
}
