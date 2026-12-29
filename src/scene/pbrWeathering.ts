import * as THREE from 'three';

export interface PbrTexturePack {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  normalScale: THREE.Vector2;
}

export interface PbrNormalRoughPack {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  normalScale: THREE.Vector2;
}

function periodicHash(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function valueNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = periodicHash(ix, iy, period, seed);
  const n10 = periodicHash(ix + 1, iy, period, seed);
  const n01 = periodicHash(ix, iy + 1, period, seed);
  const n11 = periodicHash(ix + 1, iy + 1, period, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

export function fbmTile(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(u, v, p, seed + i * 37) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex: string | number): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function buildNormalDataTex(
  height: Float32Array,
  size: number,
  strength: number,
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  // Sobel 3x3 gradient filter for smooth, artifact-free normal mapping
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);

      const dx = (tl + 2 * l + bl - (tr + 2 * r + br)) * 0.25 * strength;
      const dy = (tl + 2 * t + tr - (bl + 2 * b + br)) * 0.25 * strength;
      const dz = 1.0;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = track(new THREE.DataTexture(data, size, size, THREE.RGBAFormat));
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = aniso;
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return tex;
}

function buildRoughDataTex(
  rough: Float32Array,
  size: number,
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const b = Math.round(clamp01(rough[i]) * 255);
    const idx = i * 4;
    data[idx] = b;
    data[idx + 1] = b;
    data[idx + 2] = b;
    data[idx + 3] = 255;
  }
  const tex = track(new THREE.DataTexture(data, size, size, THREE.RGBAFormat));
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = aniso;
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return tex;
}

function buildColorTexFromCanvas(
  canvas: HTMLCanvasElement,
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = aniso;
  tex.repeat.set(rx, ry);
  return tex;
}

/**
 * Generates weathered mud footpath / wet soil with pebble relief, moss edges,
 * damp streaks, and matched normal + roughness maps.
 */
export function buildMudPbr(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  options?: { dark?: boolean; mossAmount?: number; seed?: number },
): PbrTexturePack {
  const size = 256;
  const seed = options?.seed ?? 101;
  const dark = options?.dark ?? false;
  const mossAmt = options?.mossAmount ?? 0.24;

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  const baseCol = dark ? [72, 50, 32] : [110, 82, 56];
  const wetCol = dark ? [44, 30, 19] : [68, 49, 32];
  const dryCol = dark ? [104, 78, 52] : [142, 112, 78];
  const mossCol = [74, 102, 46];

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbmTile(u, v, 3, 4, seed);
      const lumps = fbmTile(u, v, 7, 3, seed + 17);
      const grit = fbmTile(u, v, 20, 2, seed + 43);
      const rut = Math.sin(u * Math.PI * 2 * 2 + macro * 2.2) * 0.5 + 0.5;
      const mossNoise = fbmTile(u, v, 5, 3, seed + 89);

      const h = clamp01(macro * 0.38 + lumps * 0.36 + grit * 0.16 + rut * 0.1);
      const i = y * size + x;
      height[i] = h;

      const dampMask = smoothstep(0.55, 0.28, h);
      const dryMask = smoothstep(0.58, 0.85, h);
      const mossMask = mossAmt * smoothstep(0.62, 0.86, mossNoise) * (0.4 + 0.6 * dampMask);

      let r = lerp(baseCol[0], wetCol[0], dampMask * 0.85);
      let g = lerp(baseCol[1], wetCol[1], dampMask * 0.85);
      let b = lerp(baseCol[2], wetCol[2], dampMask * 0.85);

      r = lerp(r, dryCol[0], dryMask * 0.65);
      g = lerp(g, dryCol[1], dryMask * 0.65);
      b = lerp(b, dryCol[2], dryMask * 0.65);

      r = lerp(r, mossCol[0], mossMask);
      g = lerp(g, mossCol[1], mossMask);
      b = lerp(b, mossCol[2], mossMask);

      // Subtle small pebbles catch light specks
      const pebble = grit > 0.84 ? (grit - 0.84) * 4 : 0;
      r = lerp(r, 148, pebble * 0.4);
      g = lerp(g, 132, pebble * 0.4);
      b = lerp(b, 114, pebble * 0.4);

      const idx = i * 4;
      px[idx] = Math.round(r);
      px[idx + 1] = Math.round(g);
      px[idx + 2] = Math.round(b);
      px[idx + 3] = 255;

      // Matte earthy damp soil (never glossy or mirror-like)
      rough[i] = clamp01(lerp(0.98, 0.86, dampMask) - pebble * 0.04);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, dark ? 5.2 : 4.6, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(dark ? 1.0 : 0.88, dark ? 1.0 : 0.88),
  };
}

/**
 * Generates lush natural grass turf with organic clumping, clover patches,
 * subtle exposed soil weathering, and crisp normal/roughness variation.
 */
export function buildGrassPbr(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  seed = 211,
): PbrTexturePack {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const patch = fbmTile(u, v, 3, 4, seed);
      const clump = fbmTile(u, v, 10, 3, seed + 23);
      const blade = fbmTile(u, v, 28, 2, seed + 59);
      const dirtPatch = smoothstep(0.76, 0.92, fbmTile(u, v, 4, 3, seed + 97));

      const h = clamp01(clump * 0.4 + blade * 0.48 + patch * 0.12 - dirtPatch * 0.25);
      const i = y * size + x;
      height[i] = h;

      // Base rich green -> sunlit warm tip -> shaded olive trough -> dirt speckle
      let r = lerp(54, 108, patch);
      let g = lerp(88, 152, patch);
      let b = lerp(38, 66, patch);

      r = lerp(r * 0.72, r * 1.18, blade);
      g = lerp(g * 0.75, g * 1.16, blade);
      b = lerp(b * 0.78, b * 1.08, blade);

      r = lerp(r, 114, dirtPatch * 0.65);
      g = lerp(g, 90, dirtPatch * 0.65);
      b = lerp(b, 60, dirtPatch * 0.65);

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      rough[i] = lerp(0.97, 0.80, blade * 0.7 + patch * 0.3);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 3.8, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.75, 0.75),
  };
}

/**
 * Generates weathered wood (planks or timber beams) with knots, fiber relief,
 * subtle moss/damp darkening in plank seams, and matched normal + roughness maps.
 */
export function buildWoodPbr(
  baseHex: string,
  darkHex: string,
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  options?: { planks?: boolean; dusty?: boolean; moss?: boolean; seed?: number },
): PbrTexturePack {
  const size = 256;
  const seed = options?.seed ?? 307;
  const planks = options?.planks ?? false;
  const dusty = options?.dusty ?? false;
  const moss = options?.moss ?? false;

  const base = hexToRgb(baseHex);
  const dark = hexToRgb(darkHex);

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const plankId = planks ? Math.floor(v * 6) : 0;
    const plankLocalV = planks ? (v * 6) % 1 : v;
    const plankSeam = planks ? 1 - smoothstep(0.0, 0.05, Math.min(plankLocalV, 1 - plankLocalV)) : 0;
    const plankShift = planks ? (periodicHash(plankId, 3, 16, seed) - 0.5) * 0.22 : 0;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = fbmTile(u, v + plankId * 0.13, 3, 3, seed + plankId * 11) * 0.18;
      const fiber = Math.sin((v * 24 + warp * 14 + plankId * 2.1) * Math.PI * 2) * 0.5 + 0.5;
      const microFiber = fbmTile(u * 0.5, v * 4.0, 6, 3, seed + 53);
      const weather = fbmTile(u, v, 3, 3, seed + 91);

      const h = clamp01(0.45 + (fiber - 0.5) * 0.28 + (microFiber - 0.5) * 0.25 - plankSeam * 0.65);
      const i = y * size + x;
      height[i] = h;

      const grainMix = clamp01(fiber * 0.55 + microFiber * 0.45);
      let r = lerp(dark[0], base[0], grainMix) * (1 + plankShift);
      let g = lerp(dark[1], base[1], grainMix) * (1 + plankShift);
      let b = lerp(dark[2], base[2], grainMix) * (1 + plankShift);

      // Aged grime / weathering blotches
      const grime = smoothstep(0.52, 0.85, weather) * 0.28;
      r *= 1 - grime * 0.45;
      g *= 1 - grime * 0.42;
      b *= 1 - grime * 0.36;

      // Dark plank gap crevice
      r = lerp(r, 34, plankSeam * 0.78);
      g = lerp(g, 22, plankSeam * 0.78);
      b = lerp(b, 14, plankSeam * 0.78);

      if (dusty) {
        const dMask = smoothstep(0.56, 0.86, fbmTile(u, v, 5, 3, seed + 131)) * 0.36;
        r = lerp(r, 198, dMask);
        g = lerp(g, 180, dMask);
        b = lerp(b, 148, dMask);
      }

      if (moss) {
        const mMask =
          smoothstep(0.58, 0.84, fbmTile(u, v, 4, 3, seed + 173)) * (0.22 + plankSeam * 0.55);
        r = lerp(r, 78, mMask);
        g = lerp(g, 108, mMask);
        b = lerp(b, 50, mMask);
      }

      const idx = i * 4;
      px[idx] = Math.min(255, Math.max(0, Math.round(r)));
      px[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      px[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      px[idx + 3] = 255;

      rough[i] = lerp(0.92, 0.62, grainMix) + plankSeam * 0.14 + (dusty ? 0.12 : 0);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 4.0, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.72, 0.72),
  };
}

/**
 * Generates weathered rumbia palm thatch with horizontal layered overlap,
 * fibrous straw normal relief, and damp mossy shadow bands.
 */
export function buildThatchPbr(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  seed = 409,
): PbrTexturePack {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const tier = Math.floor(v * 5);
    const tv = (v * 5) % 1;
    const overhang = smoothstep(0.0, 0.14, tv);

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const sway = (fbmTile(u, v, 4, 2, seed) - 0.5) * 0.08;
      const straw = fbmTile(u * 2.5 + sway, v * 0.35 + tier * 0.2, 16, 3, seed + tier * 13);
      const moss = smoothstep(0.64, 0.88, fbmTile(u, v, 4, 3, seed + 71)) * (1 - tv * 0.65);

      const h = clamp01(straw * 0.65 + overhang * 0.35);
      const i = y * size + x;
      height[i] = h;

      let r = lerp(82, 166, straw) * (0.58 + 0.42 * overhang);
      let g = lerp(64, 134, straw) * (0.58 + 0.42 * overhang);
      let b = lerp(38, 86, straw) * (0.58 + 0.42 * overhang);

      r = lerp(r, 72, moss * 0.55);
      g = lerp(g, 98, moss * 0.55);
      b = lerp(b, 48, moss * 0.55);

      const idx = i * 4;
      px[idx] = Math.round(r);
      px[idx + 1] = Math.round(g);
      px[idx + 2] = Math.round(b);
      px[idx + 3] = 255;

      rough[i] = lerp(0.98, 0.84, straw);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 5.2, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.95, 0.95),
  };
}

/**
 * Generates weathered Indonesian village plaster wall with trowel stipple,
 * rain drip streaks, lower mossy damp staining, and tonal aging.
 */
export function buildPlasterPbr(
  baseHex: string,
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  options?: { mossBottom?: boolean; seed?: number },
): PbrTexturePack {
  const size = 256;
  const seed = options?.seed ?? 503;
  const mossBottom = options?.mossBottom ?? false;
  const base = hexToRgb(baseHex);

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const mottle = fbmTile(u, v, 3, 4, seed);
      const stipple = fbmTile(u, v, 18, 3, seed + 29);
      const streak = fbmTile(u * 2.0, v * 0.4, 8, 3, seed + 61);
      const crack = smoothstep(0.495, 0.505, Math.abs(fbmTile(u, v, 5, 3, seed + 83) - 0.5) + 0.5);

      const h = clamp01(0.5 + (mottle - 0.5) * 0.24 + (stipple - 0.5) * 0.34 - (1 - crack) * 0.08);
      const i = y * size + x;
      height[i] = h;

      let r = base[0] * lerp(0.86, 1.07, mottle);
      let g = base[1] * lerp(0.85, 1.06, mottle);
      let b = base[2] * lerp(0.82, 1.04, mottle);

      // Faint vertical rain weathering
      const stain = smoothstep(0.55, 0.9, streak) * 0.16;
      r *= 1 - stain;
      g *= 1 - stain * 0.92;
      b *= 1 - stain * 1.05;

      // Subtle rising damp + green moss near wall bottom edge
      if (mossBottom) {
        const dampHeight = smoothstep(0.58, 1.0, v) * (0.4 + 0.6 * mottle);
        r = lerp(r, 108, dampHeight * 0.48);
        g = lerp(g, 114, dampHeight * 0.42);
        b = lerp(b, 86, dampHeight * 0.46);
        const mossPatch = smoothstep(0.7, 1.0, v) * smoothstep(0.48, 0.78, fbmTile(u, v, 6, 3, seed + 127));
        r = lerp(r, 78, mossPatch * 0.6);
        g = lerp(g, 104, mossPatch * 0.6);
        b = lerp(b, 56, mossPatch * 0.6);
      }

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      rough[i] = lerp(0.96, 0.84, stipple * 0.6 + mottle * 0.4);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 2.8, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.56, 0.56),
  };
}

/**
 * Generates scalloped Indonesian terracotta genteng roof tiles with deep
 * overlap shadows, moss/lichen weathering, and crisp normal curvature.
 */
export function buildGentengPbr(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  seed = 617,
): PbrTexturePack {
  const size = 256;
  const cols = 8;
  const rows = 8;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(v * rows);
    const rv = (v * rows) % 1;
    const stagger = (row % 2) * 0.5;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const colF = u * cols + stagger;
      const col = Math.floor(colF);
      const cu = colF % 1;

      // Arched clay barrel profile
      const arch = Math.sin(cu * Math.PI);
      const edgeGap = smoothstep(0.0, 0.08, Math.min(cu, 1 - cu));
      const stepLip = smoothstep(0.0, 0.14, rv);
      const tileTone = periodicHash(col, row, 16, seed);
      const grime = fbmTile(u, v, 5, 3, seed + 31);
      const moss = smoothstep(0.60, 0.84, fbmTile(u, v, 6, 3, seed + 77)) * (1 - arch * 0.55);

      const h = clamp01(arch * 0.62 * edgeGap + stepLip * 0.38 + (grime - 0.5) * 0.08);
      const i = y * size + x;
      height[i] = h;

      let r = lerp(138, 186, tileTone) * (0.62 + 0.38 * stepLip);
      let g = lerp(58, 86, tileTone) * (0.62 + 0.38 * stepLip);
      let b = lerp(34, 52, tileTone) * (0.62 + 0.38 * stepLip);

      // Dark crevice between tiles
      r = lerp(52, r, edgeGap);
      g = lerp(24, g, edgeGap);
      b = lerp(16, b, edgeGap);

      // Soot & moss weathering
      const soot = smoothstep(0.55, 0.88, grime) * 0.32;
      r *= 1 - soot * 0.6;
      g *= 1 - soot * 0.58;
      b *= 1 - soot * 0.5;

      r = lerp(r, 76, moss * 0.58);
      g = lerp(g, 98, moss * 0.58);
      b = lerp(b, 50, moss * 0.58);

      const idx = i * 4;
      px[idx] = Math.round(r);
      px[idx + 1] = Math.round(g);
      px[idx + 2] = Math.round(b);
      px[idx + 3] = 255;

      rough[i] = lerp(0.92, 0.68, arch * 0.6) + moss * 0.14;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 5.0, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.88, 0.88),
  };
}

/**
 * Generates warm Indonesian ceramic floor tiles with recessed matte grout,
 * subtle worn foot-traffic sheen variation, and zero mirror glare.
 */
export function buildCeramicTilePbr(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  seed = 701,
): PbrTexturePack {
  const size = 256;
  const cells = 4;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(v * cells);
    const rv = (v * cells) % 1;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const col = Math.floor(u * cells);
      const cu = (u * cells) % 1;

      const edge = Math.min(cu, 1 - cu, rv, 1 - rv);
      const groutMask = 1 - smoothstep(0.015, 0.042, edge);
      const alt = (row + col) % 2 === 0;
      const tileVar = fbmTile(u, v, 5, 3, seed);
      const wear = fbmTile(u, v, 3, 2, seed + 47);

      const h = clamp01(0.86 - groutMask * 0.65 + (tileVar - 0.5) * 0.08);
      const i = y * size + x;
      height[i] = h;

      let r = (alt ? 228 : 216) * lerp(0.93, 1.04, tileVar);
      let g = (alt ? 214 : 199) * lerp(0.93, 1.04, tileVar);
      let b = (alt ? 192 : 176) * lerp(0.93, 1.04, tileVar);

      // Matte grout tint
      r = lerp(r, 148, groutMask);
      g = lerp(g, 136, groutMask);
      b = lerp(b, 120, groutMask);

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      // Satin-matte worn ceramic (never mirror-like)
      rough[i] = groutMask > 0.2 ? 0.96 : lerp(0.56, 0.78, wear * 0.65 + tileVar * 0.35);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 3.6, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.58, 0.58),
  };
}

/**
 * Generates woven bamboo basketry with strong warp/weft normal depth.
 */
export function buildBambooWeavePbr(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  seed = 809,
): PbrTexturePack {
  const size = 256;
  const strips = 16;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const ryIdx = Math.floor(v * strips);
    const rv = (v * strips) % 1;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const rxIdx = Math.floor(u * strips);
      const ru = (u * strips) % 1;
      const even = (rxIdx + ryIdx) % 2 === 0;
      const arch = even ? Math.sin(ru * Math.PI) : Math.sin(rv * Math.PI);
      const cross = even ? Math.sin(rv * Math.PI) : Math.sin(ru * Math.PI);
      const age = fbmTile(u, v, 4, 3, seed);
      const h = clamp01(arch * 0.68 + cross * 0.28 + (age - 0.5) * 0.08);
      const i = y * size + x;
      height[i] = h;

      const shade = lerp(0.68, 1.08, h) * lerp(0.9, 1.08, age);
      const r = (even ? 216 : 186) * shade;
      const g = (even ? 186 : 150) * shade;
      const b = (even ? 124 : 96) * shade;

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      rough[i] = lerp(0.94, 0.72, h);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 4.6, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.84, 0.84),
  };
}

/**
 * Generates weathered packed earth / cobblestone courtyard with fine gravel
 * and subtle leaf/moss weathering.
 */
export function buildStoneOrEarthPbr(
  baseHex: string,
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  options?: { moss?: number; strength?: number; minRough?: number; maxRough?: number; seed?: number },
): PbrTexturePack {
  const size = 256;
  const seed = options?.seed ?? 911;
  const mossAmt = options?.moss ?? 0.28;
  const minR = options?.minRough ?? 0.80;
  const maxR = options?.maxRough ?? 0.97;
  const base = hexToRgb(baseHex);

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbmTile(u, v, 3, 4, seed);
      const med = fbmTile(u, v, 9, 3, seed + 29);
      const fine = fbmTile(u, v, 24, 2, seed + 61);
      const moss = smoothstep(0.62, 0.88, fbmTile(u, v, 5, 3, seed + 109)) * mossAmt;

      const h = clamp01(macro * 0.35 + med * 0.4 + fine * 0.25);
      const i = y * size + x;
      height[i] = h;

      let r = base[0] * lerp(0.72, 1.18, h);
      let g = base[1] * lerp(0.72, 1.16, h);
      let b = base[2] * lerp(0.72, 1.14, h);

      r = lerp(r, 76, moss);
      g = lerp(g, 102, moss);
      b = lerp(b, 54, moss);

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      rough[i] = lerp(maxR, minR, h);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, options?.strength ?? 4.2, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.8, 0.8),
  };
}

/**
 * Generates deep fissured weathered tree bark with mossy streaks.
 */
export function buildBarkPbr(
  baseHex: string,
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  seed = 1013,
): PbrTexturePack {
  const size = 256;
  const base = hexToRgb(baseHex);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const ridge = fbmTile(u * 3.0, v * 0.6, 5, 4, seed);
      const fissure = Math.abs(Math.sin((u * 10 + ridge * 1.4) * Math.PI));
      const moss = smoothstep(0.66, 0.9, fbmTile(u, v, 4, 3, seed + 55)) * 0.48;
      const h = clamp01(fissure * 0.62 + ridge * 0.38);
      const i = y * size + x;
      height[i] = h;

      let r = base[0] * lerp(0.54, 1.18, h);
      let g = base[1] * lerp(0.52, 1.15, h);
      let b = base[2] * lerp(0.50, 1.10, h);

      r = lerp(r, 68, moss);
      g = lerp(g, 98, moss);
      b = lerp(b, 48, moss);

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      rough[i] = lerp(0.98, 0.84, h);
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 5.4, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.95, 0.95),
  };
}

/**
 * Generates seamless tileable water capillary ripple normal map so shallow
 * rice-field water catches organic broken sunlight instead of flat mirror glare.
 */
export function buildWaterRippleNormal(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  seed = 1201,
): THREE.DataTexture {
  const size = 256;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const w1 = fbmTile(u, v, 4, 3, seed);
      const w2 = fbmTile(u, v, 10, 2, seed + 41);
      const waveA = Math.sin((u * 3 + v * 1.5 + w1 * 0.45) * Math.PI * 2) * 0.5 + 0.5;
      const waveB = Math.sin((u * 2 - v * 4 + w2 * 0.35) * Math.PI * 2) * 0.5 + 0.5;
      height[y * size + x] = clamp01(waveA * 0.35 + waveB * 0.25 + w1 * 0.25 + w2 * 0.15);
    }
  }
  return buildNormalDataTex(height, size, 2.4, aniso, rx, ry, track);
}

/**
 * Reusable normal + roughness micro-detail pack for foliage canopies,
 * burlap sacks, wrought iron, or distant mountain rock relief.
 */
export function buildMicroDetailPack(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  options: {
    basePeriod: number;
    strength: number;
    normalScale: number;
    minRough: number;
    maxRough: number;
    seed: number;
  },
): PbrNormalRoughPack {
  const size = 128;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const h = fbmTile(u, v, options.basePeriod, 3, options.seed);
      const i = y * size + x;
      height[i] = h;
      rough[i] = lerp(options.maxRough, options.minRough, h);
    }
  }

  return {
    normalMap: buildNormalDataTex(height, size, options.strength, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(options.normalScale, options.normalScale),
  };
}
