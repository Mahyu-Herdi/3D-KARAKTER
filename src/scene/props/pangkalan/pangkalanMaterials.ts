import * as THREE from 'three';
import {
  buildMicroDetailPack,
  buildStoneOrEarthPbr,
  buildWoodPbr,
} from '../../rendering/pbrWeathering';

export interface PangkalanMaterialSet {
  /** Compacted flat dirt clearing */
  compactedEarth: THREE.MeshStandardMaterial;
  /** Weathered reinforced concrete apron/runway */
  concretePad: THREE.MeshStandardMaterial;
  /** Darker concrete trim / foundation blocks */
  concreteBlock: THREE.MeshStandardMaterial;
  /** Hangar titanium steel cladding (matches ERBEA spacecraft) */
  titaniumPanel: THREE.MeshStandardMaterial;
  /** Brushed light chrome trim */
  chromeTrim: THREE.MeshStandardMaterial;
  /** Heavy dark gunmetal structural beams & trusses */
  gunmetalBeam: THREE.MeshStandardMaterial;
  /** Deep matte charcoal machinery / chocks / rubber */
  darkCore: THREE.MeshStandardMaterial;
  /** ERBEA safety yellow (matches Pesawat ERBEA yellow accent) */
  safetyYellow: THREE.MeshStandardMaterial;
  /** Warm copper piping / cables */
  copperAccent: THREE.MeshStandardMaterial;
  /** Industrial orange tool carts & cones */
  industrialOrange: THREE.MeshStandardMaterial;
  /** Crisp timber pallet & crates */
  timberPallet: THREE.MeshStandardMaterial;
  /** Diagonal black-yellow hazard chevron stripes */
  hazardStripe: THREE.MeshStandardMaterial;
  /** Anti-glare tinted glass for Control Tower observation deck */
  towerGlass: THREE.MeshPhysicalMaterial;
  /** Main monument sign face: PANGKALAN ERBEA */
  signPangkalanErbea: THREE.MeshStandardMaterial;
  /** Illuminated hangar fascia banner: HANGGAR ERBEA-01 */
  signHanggarBanner: THREE.MeshStandardMaterial;
  /** Safety & warning signboards */
  signSafetyZone: THREE.MeshStandardMaterial;
  signSafetyAutoDoor: THREE.MeshStandardMaterial;
  /** Painted crisp runway/apron marking materials (anti-z-fighting polygonOffset) */
  markingYellow: THREE.MeshStandardMaterial;
  markingWhite: THREE.MeshStandardMaterial;
  markingCyan: THREE.MeshStandardMaterial;
  /** Translucent hangar skylight panels */
  skylightGlass: THREE.MeshStandardMaterial;
  /** Emissive dynamic materials updated by atmosphere & animation */
  runwayLightCyan: THREE.MeshStandardMaterial;
  runwayLightAmber: THREE.MeshStandardMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  beaconAmber: THREE.MeshStandardMaterial;
  hudScreenCyan: THREE.MeshStandardMaterial;
  hangarBayLight: THREE.MeshStandardMaterial;
  /** Reusable soft glow sprite texture for runway/beacon halos */
  glowHaloTex: THREE.CanvasTexture;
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
  aniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  rx = 1,
  ry = 1,
): THREE.CanvasTexture {
  const tex = trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (rx !== 1 || ry !== 1) tex.repeat.set(rx, ry);
  return tex;
}

function buildConcreteTexture(
  aniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#8e959c';
  ctx.fillRect(0, 0, size, size);

  // Subtle aggregate & poured concrete blotches
  for (let i = 0; i < 1600; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * size;
    const y = ((Math.sin(i * 78.233) * 29483.135) % 1 + 1) % 1 * size;
    const r = 1.2 + (i % 5) * 0.9;
    const v = i % 3 === 0 ? 156 : i % 3 === 1 ? 128 : 142;
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expansion slab grid seams
  ctx.strokeStyle = 'rgba(54, 60, 68, 0.55)';
  ctx.lineWidth = 3;
  const step = 128;
  for (let p = 0; p < size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180, 188, 196, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p + 3, 0);
    ctx.lineTo(p + 3, size);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(54, 60, 68, 0.55)';
    ctx.lineWidth = 3;
  }

  return makeColorTex(c, aniso, trackTex, 8, 6);
}

function buildCorrugatedPanelTexture(
  aniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#bcc6d0';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 16) {
    const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0.0, 'rgba(24, 30, 38, 0.22)');
    grad.addColorStop(0.35, 'rgba(240, 246, 252, 0.22)');
    grad.addColorStop(0.75, 'rgba(165, 176, 188, 0.08)');
    grad.addColorStop(1.0, 'rgba(24, 30, 38, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 16, size);
  }
  ctx.strokeStyle = 'rgba(42, 50, 60, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(size, 128);
  ctx.stroke();

  return makeColorTex(c, aniso, trackTex, 6, 3);
}

function buildHazardStripeTexture(
  aniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#181c24';
  for (let x = -size; x < size * 2; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 24 - size, size);
    ctx.lineTo(x - size, size);
    ctx.closePath();
    ctx.fill();
  }
  return makeColorTex(c, aniso, trackTex, 4, 1);
}

function buildPangkalanSignTexture(
  aniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  title: string,
  subtitle: string,
  accentHex: string,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 320;
  const [c, ctx] = makeCanvas(w, h);

  // Dark gunmetal brushed plate
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#18202c');
  bg.addColorStop(0.5, '#1e293b');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Metallic frame & hazard corner accents
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Emblem wings left
  ctx.save();
  ctx.translate(105, h * 0.5);
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(54, 18);
  ctx.lineTo(18, 12);
  ctx.lineTo(0, 44);
  ctx.lineTo(-18, 12);
  ctx.lineTo(-54, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, -6, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp main typography
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 84px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(title, 195, h * 0.41);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, 198, h * 0.72);

  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

function buildSafetySignTexture(
  aniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  header: string,
  bodyLine1: string,
  bodyLine2: string,
  headerBg: string,
): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const [c, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = headerBg;
  ctx.fillRect(16, 16, w - 32, 92);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.fillStyle = headerBg === '#eab308' ? '#111827' : '#ffffff';
  ctx.font = '900 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(header, w / 2, 64);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(bodyLine1, w / 2, 200);
  ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(bodyLine2, w / 2, 272);

  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

function buildGlowHaloTexture(trackTex: <T extends THREE.Texture>(t: T) => T): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.28, 'rgba(255, 255, 255, 0.55)');
  g.addColorStop(0.65, 'rgba(255, 255, 255, 0.14)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPangkalanMaterials(
  aniso: number,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
): PangkalanMaterialSet {
  const earthPbr = buildStoneOrEarthPbr('#8f7a5c', aniso, 7, 5, trackTex, {
    moss: 0.12,
    strength: 1.8,
    minRough: 0.86,
    maxRough: 0.98,
    seed: 617,
    earthDetail: true,
  });
  const concreteNoise = buildMicroDetailPack(aniso, 8, 6, trackTex, {
    basePeriod: 12,
    strength: 1.5,
    normalScale: 0.35,
    minRough: 0.72,
    maxRough: 0.92,
    seed: 409,
  });
  const metalNoise = buildMicroDetailPack(aniso, 4, 4, trackTex, {
    basePeriod: 10,
    strength: 0.9,
    normalScale: 0.22,
    minRough: 0.24,
    maxRough: 0.42,
    seed: 733,
  });
  const woodPbr = buildWoodPbr('#b68952', '#7d562d', aniso, 2, 2, trackTex, {
    planks: true,
    dusty: true,
    seed: 311,
  });

  const concreteTex = buildConcreteTexture(aniso, trackTex);
  const panelTex = buildCorrugatedPanelTexture(aniso, trackTex);
  const hazardTex = buildHazardStripeTexture(aniso, trackTex);

  const compactedEarth = trackMat(
    new THREE.MeshStandardMaterial({
      map: earthPbr.map,
      normalMap: earthPbr.normalMap,
      normalScale: earthPbr.normalScale,
      roughnessMap: earthPbr.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );

  const concretePad = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex,
      normalMap: concreteNoise.normalMap,
      normalScale: concreteNoise.normalScale,
      roughnessMap: concreteNoise.roughnessMap,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );

  const concreteBlock = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      normalMap: concreteNoise.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: concreteNoise.roughnessMap,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const titaniumPanel = trackMat(
    new THREE.MeshStandardMaterial({
      map: panelTex,
      color: 0xc2cad4,
      normalMap: metalNoise.normalMap,
      normalScale: metalNoise.normalScale,
      roughness: 0.30,
      metalness: 0.68,
    }),
  );

  const chromeTrim = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe4eaf1,
      roughness: 0.16,
      metalness: 0.84,
    }),
  );

  const gunmetalBeam = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b434f,
      normalMap: metalNoise.normalMap,
      normalScale: metalNoise.normalScale,
      roughness: 0.42,
      metalness: 0.58,
    }),
  );

  const darkCore = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1f26,
      roughness: 0.68,
      metalness: 0.25,
    }),
  );

  const safetyYellow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.36,
      metalness: 0.22,
    }),
  );

  const copperAccent = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc25e18,
      roughness: 0.30,
      metalness: 0.72,
    }),
  );

  const industrialOrange = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.40,
      metalness: 0.18,
    }),
  );

  const timberPallet = trackMat(
    new THREE.MeshStandardMaterial({
      map: woodPbr.map,
      normalMap: woodPbr.normalMap,
      normalScale: woodPbr.normalScale,
      roughnessMap: woodPbr.roughnessMap,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );

  const hazardStripe = trackMat(
    new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.48,
      metalness: 0.14,
    }),
  );

  const towerGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa5d8ff,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const signPangkalanErbea = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildPangkalanSignTexture(
        aniso,
        trackTex,
        'PANGKALAN ERBEA',
        'SECTOR 01 · HANGGAR & LANDASAN PESAWAT',
        '#eab308',
      ),
      roughness: 0.34,
      metalness: 0.35,
      emissive: 0x0f172a,
      emissiveIntensity: 0.25,
    }),
  );

  const signHanggarBanner = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildPangkalanSignTexture(
        aniso,
        trackTex,
        'HANGGAR ERBEA-01',
        'PINTU OTOMATIS · AREA SERVIS PESAWAT',
        '#38bdf8',
      ),
      roughness: 0.32,
      metalness: 0.4,
      emissive: 0x082f49,
      emissiveIntensity: 0.35,
    }),
  );

  const signSafetyZone = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildSafetySignTexture(
        aniso,
        trackTex,
        'PERINGATAN',
        'ZONA LANDASAN PESAWAT',
        'JAGA JARAK AMAN SAAT PENDARATAN',
        '#eab308',
      ),
      roughness: 0.42,
      metalness: 0.12,
    }),
  );

  const signSafetyAutoDoor = trackMat(
    new THREE.MeshStandardMaterial({
      map: buildSafetySignTexture(
        aniso,
        trackTex,
        'KESELAMATAN',
        'AWAS PINTU OTOMATIS',
        'WAJIB HELM & SEPATU PENGAMAN',
        '#dc2626',
      ),
      roughness: 0.42,
      metalness: 0.12,
    }),
  );

  const makeMarkMat = (color: number) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.56,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      }),
    );

  const markingYellow = makeMarkMat(0xfacc15);
  const markingWhite = makeMarkMat(0xf1f5f9);
  const markingCyan = makeMarkMat(0x38bdf8);

  const skylightGlass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.18,
      metalness: 0.1,
      transparent: true,
      opacity: 0.72,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.12,
    }),
  );

  const runwayLightCyan = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );

  const runwayLightAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );

  const beaconRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf87171,
      emissive: 0xef4444,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );

  const beaconAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );

  const hudScreenCyan = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const hangarBayLight = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const glowHaloTex = buildGlowHaloTexture(trackTex);

  return {
    compactedEarth,
    concretePad,
    concreteBlock,
    titaniumPanel,
    chromeTrim,
    gunmetalBeam,
    darkCore,
    safetyYellow,
    copperAccent,
    industrialOrange,
    timberPallet,
    hazardStripe,
    towerGlass,
    signPangkalanErbea,
    signHanggarBanner,
    signSafetyZone,
    signSafetyAutoDoor,
    markingYellow,
    markingWhite,
    markingCyan,
    skylightGlass,
    runwayLightCyan,
    runwayLightAmber,
    beaconRed,
    beaconAmber,
    hudScreenCyan,
    hangarBayLight,
    glowHaloTex,
  };
}
