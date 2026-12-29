import * as THREE from 'three';

export type SurfaceStyle = 'fabric' | 'denim' | 'hair' | 'rubber' | 'skin' | 'floor';

export interface ProceduralSurfaceMapSet {
  fabric: { normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture; normalScale: number };
  denim: { normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture; normalScale: number };
  hair: { normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture; normalScale: number };
  rubber: { normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture; normalScale: number };
  skin: { normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture; normalScale: number };
  floor: {
    normalMap: THREE.DataTexture;
    roughnessMap: THREE.CanvasTexture;
    normalScale: number;
  };
  dispose: () => void;
}

function makeRng(seedStart: number) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * Tileable 2D value noise helper using periodic integer hashing.
 */
function periodicHash(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let n = x * 374761393 + y * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  n = n ^ (n >> 16);
  return (n >>> 0) / 4294967295;
}

function smoothNoiseTileable(u: number, v: number, period: number, seed: number): number {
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

function fbmTileable(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let value = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i++) {
    value += smoothNoiseTileable(u, v, p, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return value / norm;
}

/**
 * Converts a scalar heightfield (0..1, wrap-around tileable) into a linear
 * tangent-space RGB normal map via Sobel-like central differences.
 */
function buildNormalMapFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
  anisotropy: number,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hD = sample(x, y - 1);
      const hU = sample(x, y + 1);

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a linear roughness map CanvasTexture with subtle weathering blotches.
 */
function buildRoughnessMap(
  height: Float32Array,
  size: number,
  minRough: number,
  maxRough: number,
  seed: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const h = height[y * size + x];
      const wear = fbmTileable(u, v, 4, 3, seed);
      // Higher bumps catch slightly smoother light; low crevices stay rougher
      const rVal = minRough + (maxRough - minRough) * THREE.MathUtils.clamp((1 - h) * 0.55 + wear * 0.45, 0, 1);
      const byte = Math.round(THREE.MathUtils.clamp(rVal, 0, 1) * 255);
      const idx = (y * size + x) * 4;
      d[idx] = byte;
      d[idx + 1] = byte;
      d[idx + 2] = byte;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = anisotropy;
  return tex;
}

function buildStyleMaps(
  style: SurfaceStyle,
  anisotropy: number,
): { normalMap: THREE.DataTexture; roughnessMap: THREE.CanvasTexture; normalScale: number } {
  const size = style === 'floor' ? 256 : 128;
  const height = new Float32Array(size * size);

  if (style === 'fabric') {
    const rand = makeRng(3101);
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Woven cross-hatch + subtle natural crease fbm
        const warp = Math.sin(x * (Math.PI / 4)) * 0.5 + 0.5;
        const weft = Math.sin(y * (Math.PI / 4)) * 0.5 + 0.5;
        const checker = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
        const weave = checker ? warp * 0.65 + weft * 0.35 : weft * 0.65 + warp * 0.35;
        const fold = fbmTileable(u, v, 3, 3, 19);
        const micro = (rand() - 0.5) * 0.06;
        // Subtle stitched seam recess near border
        const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
        const seam = edge < 4 ? -0.28 : edge >= 7 && edge <= 9 && ((x + y) % 8 < 4) ? 0.14 : 0;
        height[y * size + x] = THREE.MathUtils.clamp(0.45 + (weave - 0.5) * 0.42 + (fold - 0.5) * 0.25 + micro + seam, 0, 1);
      }
    }
    return {
      normalMap: buildNormalMapFromHeight(height, size, 2.2, anisotropy),
      roughnessMap: buildRoughnessMap(height, size, 0.72, 0.96, 409, anisotropy),
      normalScale: 0.42,
    };
  }

  if (style === 'denim') {
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Diagonal twill ridges + subtle worn patches
        const diag = ((x + y) % 6) / 6;
        const twill = Math.sin(diag * Math.PI * 2) * 0.5 + 0.5;
        const grain = fbmTileable(u, v, 6, 3, 71);
        const fade = fbmTileable(u, v, 2, 2, 113);
        const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
        const seam = edge < 4 ? -0.35 : edge >= 8 && edge <= 10 ? 0.12 : 0;
        height[y * size + x] = THREE.MathUtils.clamp(0.4 + twill * 0.4 + (grain - 0.5) * 0.2 + (fade - 0.5) * 0.18 + seam, 0, 1);
      }
    }
    return {
      normalMap: buildNormalMapFromHeight(height, size, 2.8, anisotropy),
      roughnessMap: buildRoughnessMap(height, size, 0.62, 0.94, 521, anisotropy),
      normalScale: 0.54,
    };
  }

  if (style === 'hair') {
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const strand = Math.sin(x * (Math.PI / 3.2)) * 0.5 + 0.5;
        const fine = Math.sin(x * (Math.PI / 1.4) + Math.sin(v * Math.PI * 2) * 0.6) * 0.5 + 0.5;
        const variation = fbmTileable(u, v, 4, 2, 233);
        height[y * size + x] = THREE.MathUtils.clamp(strand * 0.55 + fine * 0.25 + variation * 0.2, 0, 1);
      }
    }
    return {
      normalMap: buildNormalMapFromHeight(height, size, 2.5, anisotropy),
      roughnessMap: buildRoughnessMap(height, size, 0.42, 0.78, 677, anisotropy),
      normalScale: 0.46,
    };
  }

  if (style === 'rubber') {
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const tread = Math.sin(y * (Math.PI / 4)) * 0.5 + 0.5;
        const micro = fbmTileable(u, v, 8, 3, 349);
        const scuff = fbmTileable(u, v, 3, 2, 419);
        height[y * size + x] = THREE.MathUtils.clamp(tread * 0.48 + micro * 0.34 + (scuff - 0.5) * 0.2, 0, 1);
      }
    }
    return {
      normalMap: buildNormalMapFromHeight(height, size, 2.4, anisotropy),
      roughnessMap: buildRoughnessMap(height, size, 0.36, 0.82, 811, anisotropy),
      normalScale: 0.48,
    };
  }

  if (style === 'skin') {
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const pores = fbmTileable(u, v, 10, 3, 557);
        const softness = fbmTileable(u, v, 3, 2, 601);
        height[y * size + x] = THREE.MathUtils.clamp(0.5 + (pores - 0.5) * 0.3 + (softness - 0.5) * 0.14, 0, 1);
      }
    }
    return {
      normalMap: buildNormalMapFromHeight(height, size, 0.65, anisotropy),
      roughnessMap: buildRoughnessMap(height, size, 0.46, 0.68, 919, anisotropy),
      normalScale: 0.14,
    };
  }

  // Clean subtle matte studio floor: fine mineral grain + barely-there tonal mottling
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbmTileable(u, v, 3, 3, 733);
      const micro = fbmTileable(u, v, 16, 2, 829);
      height[y * size + x] = THREE.MathUtils.clamp(0.5 + (macro - 0.5) * 0.36 + (micro - 0.5) * 0.24, 0, 1);
    }
  }
  const floorNormal = buildNormalMapFromHeight(height, size, 0.85, anisotropy);
  floorNormal.repeat.set(22, 22);
  const floorRough = buildRoughnessMap(height, size, 0.80, 0.96, 1031, anisotropy);
  floorRough.repeat.set(22, 22);
  return {
    normalMap: floorNormal,
    roughnessMap: floorRough,
    normalScale: 0.18,
  };
}

export function createProceduralSurfaceMaps(maxAniso: number): ProceduralSurfaceMapSet {
  const fabric = buildStyleMaps('fabric', maxAniso);
  const denim = buildStyleMaps('denim', maxAniso);
  const hair = buildStyleMaps('hair', maxAniso);
  const rubber = buildStyleMaps('rubber', maxAniso);
  const skin = buildStyleMaps('skin', maxAniso);
  const floor = buildStyleMaps('floor', maxAniso);

  return {
    fabric,
    denim,
    hair,
    rubber,
    skin,
    floor,
    dispose() {
      [fabric, denim, hair, rubber, skin, floor].forEach((entry) => {
        entry.normalMap.dispose();
        entry.roughnessMap.dispose();
      });
    },
  };
}
