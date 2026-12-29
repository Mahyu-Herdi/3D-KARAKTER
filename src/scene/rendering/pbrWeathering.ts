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

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawWrapped(
  size: number,
  margin: number,
  x: number,
  y: number,
  draw: (ox: number, oy: number) => void,
) {
  const oxs = x < margin ? [0, size] : x > size - margin ? [0, -size] : [0];
  const oys = y < margin ? [0, size] : y > size - margin ? [0, -size] : [0];
  for (let i = 0; i < oxs.length; i++) {
    for (let j = 0; j < oys.length; j++) {
      draw(x + oxs[i], y + oys[j]);
    }
  }
}

function makeOffscreenCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

/**
 * Generates weathered mud footpath / organic brown soil with clods, varied pebbles,
 * hairline cracks, twigs, grassy-moss edge wisps, and matched normal + roughness maps.
 */
export function buildMudPbr(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  options?: { dark?: boolean; mossAmount?: number; seed?: number },
): PbrTexturePack {
  const size = 512;
  const seed = options?.seed ?? 101;
  const dark = options?.dark ?? false;
  const mossAmt = options?.mossAmount ?? 0.24;
  const rng = mulberry32(seed * 7919 + 17);

  const [c, ctx] = makeOffscreenCanvas(size);
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const [hc, hctx] = makeOffscreenCanvas(size);
  const himg = hctx.createImageData(size, size);
  const hpx = himg.data;
  const baseRough = new Float32Array(size * size);
  const mossMaskArr = new Float32Array(size * size);

  // Warm rich Indonesian brown earth (never greyish clay or glossy plastic)
  const baseCol = dark ? [76, 51, 31] : [116, 82, 50];
  const wetCol = dark ? [46, 30, 18] : [74, 49, 29];
  const dryCol = dark ? [112, 80, 50] : [152, 114, 74];
  const warmSubCol = dark ? [94, 58, 34] : [132, 86, 50];
  const mossCol = [68, 98, 39];

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbmTile(u, v, 3, 4, seed);
      const mid = fbmTile(u, v, 7, 3, seed + 17);
      const clumps = fbmTile(u, v, 14, 3, seed + 29);
      const grit = fbmTile(u, v, 32, 2, seed + 43);
      const warp = (macro - 0.5) * 2.8 + (mid - 0.5) * 1.1;
      const rut = Math.sin(u * Math.PI * 2 * 2 + warp) * 0.5 + 0.5;
      const mossNoise = fbmTile(u, v, 5, 4, seed + 89);

      const h = clamp01(macro * 0.30 + mid * 0.24 + clumps * 0.24 + grit * 0.14 + rut * 0.08);
      const i = y * size + x;

      const dampMask = smoothstep(0.56, 0.26, h);
      const dryMask = smoothstep(0.58, 0.86, h);
      const warmMask = smoothstep(0.45, 0.78, mid) * (1 - dampMask * 0.6);
      const mossMask = mossAmt * smoothstep(0.56, 0.84, mossNoise) * (0.35 + 0.65 * dampMask);
      mossMaskArr[i] = mossMask;

      let r = lerp(baseCol[0], wetCol[0], dampMask * 0.82);
      let g = lerp(baseCol[1], wetCol[1], dampMask * 0.82);
      let b = lerp(baseCol[2], wetCol[2], dampMask * 0.82);

      r = lerp(r, warmSubCol[0], warmMask * 0.42);
      g = lerp(g, warmSubCol[1], warmMask * 0.42);
      b = lerp(b, warmSubCol[2], warmMask * 0.42);

      r = lerp(r, dryCol[0], dryMask * 0.62);
      g = lerp(g, dryCol[1], dryMask * 0.62);
      b = lerp(b, dryCol[2], dryMask * 0.62);

      // Soft moss tint undercoat
      r = lerp(r, mossCol[0], mossMask * 0.75);
      g = lerp(g, mossCol[1], mossMask * 0.75);
      b = lerp(b, mossCol[2], mossMask * 0.75);

      // Fine mineral sand flecks
      const sand = grit > 0.78 ? (grit - 0.78) * 3.2 : 0;
      r = lerp(r, dryCol[0] + 22, sand * 0.28);
      g = lerp(g, dryCol[1] + 18, sand * 0.28);
      b = lerp(b, dryCol[2] + 12, sand * 0.28);

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      const hb = Math.round(h * 210);
      hpx[idx] = hb;
      hpx[idx + 1] = hb;
      hpx[idx + 2] = hb;
      hpx[idx + 3] = 255;

      // Matte earthy damp soil (never glossy or mirror-like)
      baseRough[i] = clamp01(lerp(0.98, 0.87, dampMask) - sand * 0.03);
    }
  }
  ctx.putImageData(img, 0, 0);
  hctx.putImageData(himg, 0, 0);

  // Subtle organic soil cracks in drier regions
  ctx.lineCap = 'round';
  hctx.lineCap = 'round';
  for (let k = 0; k < 42; k++) {
    let cx = rng() * size;
    let cy = rng() * size;
    let ang = rng() * Math.PI * 2;
    const segs = 3 + Math.floor(rng() * 4);
    const pts: Array<[number, number]> = [[cx, cy]];
    for (let s = 0; s < segs; s++) {
      ang += (rng() - 0.5) * 1.1;
      const step = 6 + rng() * 14;
      cx += Math.cos(ang) * step;
      cy += Math.sin(ang) * step;
      pts.push([cx, cy]);
    }
    const sx = ((pts[0][0] % size) + size) % size;
    const sy = ((pts[0][1] % size) + size) % size;
    const lw = 0.7 + rng() * 1.1;
    drawWrapped(size, 64, sx, sy, (ox, oy) => {
      const dx = ox - sx;
      const dy = oy - sy;
      ctx.beginPath();
      ctx.strokeStyle = dark ? 'rgba(28, 17, 10, 0.36)' : 'rgba(48, 31, 18, 0.30)';
      ctx.lineWidth = lw;
      hctx.beginPath();
      hctx.strokeStyle = 'rgba(22, 22, 22, 0.48)';
      hctx.lineWidth = lw + 0.8;
      for (let s = 0; s < pts.length; s++) {
        const pxp = pts[s][0] + dx - (pts[0][0] - sx);
        const pyp = pts[s][1] + dy - (pts[0][1] - sy);
        if (s === 0) {
          ctx.moveTo(pxp, pyp);
          hctx.moveTo(pxp, pyp);
        } else {
          ctx.lineTo(pxp, pyp);
          hctx.lineTo(pxp, pyp);
        }
      }
      ctx.stroke();
      hctx.stroke();
    });
  }

  // Organic soil clods & rounded dirt crumbs
  for (let k = 0; k < 520; k++) {
    const x = rng() * size;
    const y = rng() * size;
    const rxC = 2.0 + rng() * 5.8;
    const ryC = rxC * (0.58 + rng() * 0.45);
    const rot = rng() * Math.PI * 2;
    const shade = rng();
    const cr = Math.round(lerp(dark ? 44 : 68, dark ? 116 : 154, shade));
    const cg = Math.round(lerp(dark ? 28 : 46, dark ? 84 : 114, shade));
    const cb = Math.round(lerp(dark ? 17 : 28, dark ? 52 : 72, shade));
    const alpha = 0.24 + rng() * 0.36;
    drawWrapped(size, 10, x, y, (ox, oy) => {
      // Soft dark rim (contact shadow)
      ctx.save();
      ctx.translate(ox + 0.8, oy + 1.0);
      ctx.rotate(rot);
      ctx.fillStyle = dark ? 'rgba(24, 15, 9, 0.28)' : 'rgba(42, 26, 14, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rxC * 1.05, ryC * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rxC, ryC, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      hctx.save();
      hctx.translate(ox, oy);
      hctx.rotate(rot);
      const hv = Math.round(150 + shade * 85);
      hctx.fillStyle = `rgba(${hv},${hv},${hv},0.35)`;
      hctx.beginPath();
      hctx.ellipse(0, 0, rxC, ryC, 0, 0, Math.PI * 2);
      hctx.fill();
      hctx.restore();
    });
  }

  // Varied small gravel & river pebbles embedded in soil
  const pebbleTones = [
    [138, 126, 108],
    [118, 106, 90],
    [154, 136, 114],
    [102, 92, 78],
    [146, 108, 82],
  ];
  for (let k = 0; k < 210; k++) {
    const x = rng() * size;
    const y = rng() * size;
    const r1 = 1.2 + rng() * 3.4;
    const r2 = r1 * (0.55 + rng() * 0.42);
    const rot = rng() * Math.PI * 2;
    const tone = pebbleTones[Math.floor(rng() * pebbleTones.length)];
    const lift = 0.85 + rng() * 0.30;
    const pr = Math.min(255, Math.round(tone[0] * lift));
    const pg = Math.min(255, Math.round(tone[1] * lift));
    const pb = Math.min(255, Math.round(tone[2] * lift));
    drawWrapped(size, 8, x, y, (ox, oy) => {
      ctx.save();
      ctx.translate(ox + 0.6, oy + 0.8);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(28, 18, 10, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 0, r1 * 1.1, r2 * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(${pr},${pg},${pb},0.84)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, r1, r2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(235, 222, 200, 0.22)';
      ctx.beginPath();
      ctx.ellipse(-r1 * 0.22, -r2 * 0.22, r1 * 0.45, r2 * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      hctx.save();
      hctx.translate(ox, oy);
      hctx.rotate(rot);
      hctx.fillStyle = 'rgba(245,245,245,0.62)';
      hctx.beginPath();
      hctx.ellipse(0, 0, r1, r2, 0, 0, Math.PI * 2);
      hctx.fill();
      hctx.restore();
    });
  }

  // Fine twigs, dry root fibers & dead grass wisps pressed into brown earth
  for (let k = 0; k < 280; k++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 5 + rng() * 14;
    const ang = rng() * Math.PI * 2;
    const bend = (rng() - 0.5) * 4.5;
    const isLight = rng() > 0.45;
    drawWrapped(size, 20, x, y, (ox, oy) => {
      const ex = ox + Math.cos(ang) * len;
      const ey = oy + Math.sin(ang) * len;
      const mx = (ox + ex) * 0.5 - Math.sin(ang) * bend;
      const my = (oy + ey) * 0.5 + Math.cos(ang) * bend;
      ctx.strokeStyle = isLight ? 'rgba(156, 128, 76, 0.52)' : 'rgba(66, 44, 24, 0.58)';
      ctx.lineWidth = 0.7 + rng() * 0.8;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();

      hctx.strokeStyle = 'rgba(220,220,220,0.28)';
      hctx.lineWidth = 1.0;
      hctx.beginPath();
      hctx.moveTo(ox, oy);
      hctx.quadraticCurveTo(mx, my, ex, ey);
      hctx.stroke();
    });
  }

  // Scattered organic grass/moss tufts where moss mask is active (tanah berumput tipis)
  for (let k = 0; k < Math.round(950 * (0.4 + mossAmt * 1.8)); k++) {
    const x = rng() * size;
    const y = rng() * size;
    const xi = Math.min(size - 1, Math.floor(x));
    const yi = Math.min(size - 1, Math.floor(y));
    const mVal = mossMaskArr[yi * size + xi];
    if (mVal < 0.08 && rng() > 0.14) continue;
    const len = 3.5 + rng() * 7.5;
    const ang = rng() * Math.PI * 2;
    const bend = (rng() - 0.5) * 3.0;
    const gv = Math.round(86 + rng() * 58);
    const rv = Math.round(48 + rng() * 38);
    const bv = Math.round(28 + rng() * 22);
    drawWrapped(size, 12, x, y, (ox, oy) => {
      const ex = ox + Math.cos(ang) * len;
      const ey = oy + Math.sin(ang) * len;
      const mx = (ox + ex) * 0.5 - Math.sin(ang) * bend;
      const my = (oy + ey) * 0.5 + Math.cos(ang) * bend;
      ctx.strokeStyle = `rgba(${rv},${gv},${bv},${(0.45 + mVal * 0.6).toFixed(2)})`;
      ctx.lineWidth = 0.8 + rng() * 0.7;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();

      hctx.strokeStyle = 'rgba(218,218,218,0.34)';
      hctx.lineWidth = 1.0;
      hctx.beginPath();
      hctx.moveTo(ox, oy);
      hctx.quadraticCurveTo(mx, my, ex, ey);
      hctx.stroke();
    });
  }

  const hData = hctx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const hv = hData[i * 4] / 255;
    height[i] = hv;
    rough[i] = clamp01(baseRough[i] + (hv - 0.5) * 0.04);
  }

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, dark ? 5.6 : 4.8, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(dark ? 1.05 : 0.92, dark ? 1.05 : 0.92),
  };
}

/**
 * Generates realistic tropical meadow turf with brown earthy under-soil,
 * thousands of layered directional grass blades, dry thatch stems, clover specks,
 * scattered dry leaves, and crisp height-derived normal/roughness maps.
 */
export function buildGrassPbr(
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  seed = 211,
): PbrTexturePack {
  const size = 512;
  const rng = mulberry32(seed * 6151 + 31);

  const [c, ctx] = makeOffscreenCanvas(size);
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const [hc, hctx] = makeOffscreenCanvas(size);
  const himg = hctx.createImageData(size, size);
  const hpx = himg.data;
  const dirtMaskArr = new Float32Array(size * size);
  const dryMaskArr = new Float32Array(size * size);
  const baseRough = new Float32Array(size * size);

  // Layer 0: rich earthy soil troughs + organic mossy turf undercoat
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const patch = fbmTile(u, v, 3, 4, seed);
      const clump = fbmTile(u, v, 8, 3, seed + 23);
      const fine = fbmTile(u, v, 24, 2, seed + 59);
      const dirtN = fbmTile(u, v, 4, 3, seed + 97);
      const dryN = fbmTile(u, v, 5, 3, seed + 131);

      const dirtPatch = smoothstep(0.57, 0.80, dirtN) * (0.45 + 0.55 * smoothstep(0.65, 0.28, clump));
      const dryPatch = smoothstep(0.58, 0.84, dryN);
      const i = y * size + x;
      dirtMaskArr[i] = dirtPatch;
      dryMaskArr[i] = dryPatch;

      // Deep shaded moss-earth base (never neon uniform green)
      let r = lerp(42, 76, patch);
      let g = lerp(66, 108, patch);
      let b = lerp(26, 44, patch);

      // Subtle warm dry olive pockets
      r = lerp(r, 98, dryPatch * 0.45);
      g = lerp(g, 96, dryPatch * 0.45);
      b = lerp(b, 42, dryPatch * 0.45);

      // Warm brown soil under-base peeking between tufts
      const sr = lerp(74, 124, fine);
      const sg = lerp(52, 88, fine);
      const sb = lerp(31, 52, fine);
      r = lerp(r, sr, 0.26 + dirtPatch * 0.72);
      g = lerp(g, sg, 0.26 + dirtPatch * 0.72);
      b = lerp(b, sb, 0.26 + dirtPatch * 0.72);

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      const hBase = clamp01(clump * 0.40 + fine * 0.30 + patch * 0.16 - dirtPatch * 0.36);
      const hb = Math.round(hBase * 110);
      hpx[idx] = hb;
      hpx[idx + 1] = hb;
      hpx[idx + 2] = hb;
      hpx[idx + 3] = 255;

      baseRough[i] = lerp(0.97, 0.88, clump * (1 - dirtPatch));
    }
  }
  ctx.putImageData(img, 0, 0);
  hctx.putImageData(himg, 0, 0);

  // Subtle exposed soil crumbs & tiny pebbles in dirt patches
  for (let k = 0; k < 260; k++) {
    const x = rng() * size;
    const y = rng() * size;
    const xi = Math.min(size - 1, Math.floor(x));
    const yi = Math.min(size - 1, Math.floor(y));
    const dVal = dirtMaskArr[yi * size + xi];
    if (dVal < 0.18 && rng() > 0.2) continue;
    const rad = 1.0 + rng() * 3.0;
    const isStone = rng() > 0.72;
    const col = isStone
      ? `rgba(${Math.round(126 + rng() * 30)},${Math.round(112 + rng() * 26)},${Math.round(92 + rng() * 22)},0.75)`
      : `rgba(${Math.round(76 + rng() * 48)},${Math.round(54 + rng() * 34)},${Math.round(32 + rng() * 20)},0.68)`;
    drawWrapped(size, 8, x, y, (ox, oy) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(ox, oy, rad, rad * (0.6 + rng() * 0.45), rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      hctx.fillStyle = 'rgba(130,130,130,0.4)';
      hctx.beginPath();
      hctx.arc(ox, oy, rad, 0, Math.PI * 2);
      hctx.fill();
    });
  }

  // Layer 1 & 2: Thousands of curved, tapered directional grass blades
  const bladePasses = [
    { count: 3200, minL: 5, maxL: 12, width: 1.55, shadeMin: 0.62, shadeMax: 0.90, hVal: 145 },
    { count: 3400, minL: 6, maxL: 15, width: 1.15, shadeMin: 0.85, shadeMax: 1.18, hVal: 220 },
  ];

  ctx.lineCap = 'round';
  hctx.lineCap = 'round';

  for (let pIdx = 0; pIdx < bladePasses.length; pIdx++) {
    const pass = bladePasses[pIdx];
    for (let k = 0; k < pass.count; k++) {
      const x = rng() * size;
      const y = rng() * size;
      const xi = Math.min(size - 1, Math.floor(x));
      const yi = Math.min(size - 1, Math.floor(y));
      const dVal = dirtMaskArr[yi * size + xi];
      const dryVal = dryMaskArr[yi * size + xi];
      // Leave organic bare soil gaps where dirt patches peak
      if (dVal > 0.56 && rng() < (dVal - 0.35) * 1.18) continue;

      const len = pass.minL + rng() * (pass.maxL - pass.minL);
      const ang = rng() * Math.PI * 2;
      const bend = (rng() - 0.5) * len * 0.55;
      const shade = lerp(pass.shadeMin, pass.shadeMax, rng());
      const dryStraw = rng() < 0.14 + dryVal * 0.28;

      let rRoot: number;
      let gRoot: number;
      let bRoot: number;
      let rTip: number;
      let gTip: number;
      let bTip: number;

      if (dryStraw) {
        // Sun-baked olive-straw / warm golden thatch
        rRoot = Math.round(92 * shade);
        gRoot = Math.round(78 * shade);
        bRoot = Math.round(38 * shade);
        rTip = Math.round(162 * shade);
        gTip = Math.round(138 * shade);
        bTip = Math.round(68 * shade);
      } else {
        // Realistic tropical kampung turf (muted emerald/olive, never synthetic neon)
        const hueShift = (rng() - 0.5) * 18;
        rRoot = Math.round((44 + hueShift * 0.4) * shade);
        gRoot = Math.round((74 + hueShift * 0.6) * shade);
        bRoot = Math.round((24 + hueShift * 0.15) * shade);
        rTip = Math.round((92 + hueShift * 0.8 + dryVal * 26) * shade);
        gTip = Math.round((134 + hueShift * 0.9 - dryVal * 6) * shade);
        bTip = Math.round((42 + hueShift * 0.25) * shade);
      }

      const bw = pass.width * (0.78 + rng() * 0.48);
      drawWrapped(size, 18, x, y, (ox, oy) => {
        const ex = ox + Math.cos(ang) * len;
        const ey = oy + Math.sin(ang) * len;
        const mx = (ox + ex) * 0.5 - Math.sin(ang) * bend;
        const my = (oy + ey) * 0.5 + Math.cos(ang) * bend;

        const grad = ctx.createLinearGradient(ox, oy, ex, ey);
        grad.addColorStop(0, `rgb(${Math.max(18, rRoot)},${Math.max(26, gRoot)},${Math.max(12, bRoot)})`);
        grad.addColorStop(1, `rgb(${Math.min(220, rTip)},${Math.min(228, gTip)},${Math.min(125, bTip)})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = bw;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.stroke();

        // Stamp height rising from root to tip for crisp blade normals
        const hgrad = hctx.createLinearGradient(ox, oy, ex, ey);
        hgrad.addColorStop(0, `rgba(${Math.round(pass.hVal * 0.55)},${Math.round(pass.hVal * 0.55)},${Math.round(pass.hVal * 0.55)},0.55)`);
        hgrad.addColorStop(1, `rgba(${pass.hVal},${pass.hVal},${pass.hVal},0.78)`);
        hctx.strokeStyle = hgrad;
        hctx.lineWidth = bw * 1.1;
        hctx.beginPath();
        hctx.moveTo(ox, oy);
        hctx.quadraticCurveTo(mx, my, ex, ey);
        hctx.stroke();
      });
    }
  }

  // Layer 3: Small fallen dry leaves & clover cluster specks for believable ground life
  for (let k = 0; k < 120; k++) {
    const x = rng() * size;
    const y = rng() * size;
    const isClover = rng() > 0.48;
    drawWrapped(size, 10, x, y, (ox, oy) => {
      if (isClover) {
        const cr = Math.round(64 + rng() * 24);
        const cg = Math.round(112 + rng() * 28);
        const cb = Math.round(38 + rng() * 14);
        ctx.fillStyle = `rgba(${cr},${cg},${cb},0.85)`;
        const r = 1.3 + rng() * 1.4;
        const baseA = rng() * Math.PI * 2;
        for (let l = 0; l < 3; l++) {
          const la = baseA + (l * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(ox + Math.cos(la) * r * 1.05, oy + Math.sin(la) * r * 1.05, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const rot = rng() * Math.PI * 2;
        const lw = 2.6 + rng() * 3.8;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.fillStyle = `rgba(${Math.round(116 + rng() * 38)},${Math.round(78 + rng() * 26)},${Math.round(36 + rng() * 18)},0.82)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, lw, lw * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      hctx.fillStyle = 'rgba(242,242,242,0.45)';
      hctx.beginPath();
      hctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
      hctx.fill();
    });
  }

  const hData = hctx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const hv = hData[i * 4] / 255;
    height[i] = hv;
    const dVal = dirtMaskArr[i];
    // Soil troughs stay ultra matte; blade tips slightly catch soft skylight
    rough[i] = clamp01(lerp(baseRough[i], 0.83, hv * (1 - dVal * 0.7)) + dVal * 0.05);
  }

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, 4.8, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(0.95, 0.95),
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
 * Generates weathered packed brown earth or stone/cobblestone with fine gravel,
 * organic soil clods (when earthDetail is true), and subtle leaf/moss weathering.
 */
export function buildStoneOrEarthPbr(
  baseHex: string,
  aniso: number,
  rx: number,
  ry: number,
  track: <T extends THREE.Texture>(t: T) => T,
  options?: { moss?: number; strength?: number; minRough?: number; maxRough?: number; seed?: number; earthDetail?: boolean },
): PbrTexturePack {
  const earthDetail = options?.earthDetail ?? false;
  const size = earthDetail ? 512 : 256;
  const seed = options?.seed ?? 911;
  const mossAmt = options?.moss ?? 0.28;
  const minR = options?.minRough ?? 0.82;
  const maxR = options?.maxRough ?? 0.98;
  const base = hexToRgb(baseHex);

  const [c, ctx] = makeOffscreenCanvas(size);
  const img = ctx.createImageData(size, size);
  const px = img.data;
  const [hc, hctx] = makeOffscreenCanvas(size);
  const himg = hctx.createImageData(size, size);
  const hpx = himg.data;
  const baseRough = new Float32Array(size * size);
  const mossArr = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = fbmTile(u, v, 3, 4, seed);
      const med = fbmTile(u, v, 9, 3, seed + 29);
      const fine = fbmTile(u, v, earthDetail ? 32 : 24, 2, seed + 61);
      const moss = smoothstep(0.58, 0.86, fbmTile(u, v, 5, 3, seed + 109)) * mossAmt;

      const h = clamp01(macro * 0.34 + med * 0.38 + fine * 0.28);
      const i = y * size + x;
      mossArr[i] = moss;

      let r = base[0] * lerp(earthDetail ? 0.66 : 0.72, earthDetail ? 1.18 : 1.18, h);
      let g = base[1] * lerp(earthDetail ? 0.64 : 0.72, earthDetail ? 1.14 : 1.16, h);
      let b = base[2] * lerp(earthDetail ? 0.60 : 0.72, earthDetail ? 1.08 : 1.14, h);

      // Subtle warm organic brown variation for packed yard earth
      if (earthDetail) {
        const warm = smoothstep(0.45, 0.82, med);
        r = lerp(r, r * 1.08 + 8, warm * 0.28);
        g = lerp(g, g * 0.96, warm * 0.22);
        b = lerp(b, b * 0.84, warm * 0.26);
      }

      r = lerp(r, 70, moss * 0.85);
      g = lerp(g, 98, moss * 0.85);
      b = lerp(b, 46, moss * 0.85);

      const idx = i * 4;
      px[idx] = Math.min(255, Math.round(r));
      px[idx + 1] = Math.min(255, Math.round(g));
      px[idx + 2] = Math.min(255, Math.round(b));
      px[idx + 3] = 255;

      const hb = Math.round(h * 205);
      hpx[idx] = hb;
      hpx[idx + 1] = hb;
      hpx[idx + 2] = hb;
      hpx[idx + 3] = 255;

      baseRough[i] = lerp(maxR, minR, h);
    }
  }
  ctx.putImageData(img, 0, 0);
  hctx.putImageData(himg, 0, 0);

  if (earthDetail) {
    const rng = mulberry32(seed * 4099 + 11);
    // Packed soil clods & tamped dusty patches
    for (let k = 0; k < 420; k++) {
      const x = rng() * size;
      const y = rng() * size;
      const rxC = 2.2 + rng() * 6.5;
      const ryC = rxC * (0.55 + rng() * 0.45);
      const rot = rng() * Math.PI * 2;
      const s = 0.72 + rng() * 0.48;
      drawWrapped(size, 12, x, y, (ox, oy) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.fillStyle = `rgba(${Math.min(255, Math.round(base[0] * s))},${Math.min(255, Math.round(base[1] * s))},${Math.min(255, Math.round(base[2] * s))},0.32)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rxC, ryC, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        hctx.save();
        hctx.translate(ox, oy);
        hctx.rotate(rot);
        const hv = Math.round(135 + rng() * 90);
        hctx.fillStyle = `rgba(${hv},${hv},${hv},0.30)`;
        hctx.beginPath();
        hctx.ellipse(0, 0, rxC, ryC, 0, 0, Math.PI * 2);
        hctx.fill();
        hctx.restore();
      });
    }
    // Fine gravel flecks
    for (let k = 0; k < 340; k++) {
      const x = rng() * size;
      const y = rng() * size;
      const rad = 1.0 + rng() * 2.8;
      const tone = 112 + Math.round(rng() * 62);
      drawWrapped(size, 6, x, y, (ox, oy) => {
        ctx.fillStyle = `rgba(${tone},${Math.round(tone * 0.91)},${Math.round(tone * 0.78)},0.74)`;
        ctx.beginPath();
        ctx.ellipse(ox, oy, rad, rad * (0.65 + rng() * 0.35), rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
        hctx.fillStyle = 'rgba(240,240,240,0.55)';
        hctx.beginPath();
        hctx.arc(ox, oy, rad, 0, Math.PI * 2);
        hctx.fill();
      });
    }
    // Scattered dry straw, fallen brown leaf flecks & subtle yard grass wisps
    for (let k = 0; k < 580; k++) {
      const x = rng() * size;
      const y = rng() * size;
      const xi = Math.min(size - 1, Math.floor(x));
      const yi = Math.min(size - 1, Math.floor(y));
      const mVal = mossArr[yi * size + xi];
      const isGrass = mVal > 0.08 && rng() < 0.72;
      const len = 3.5 + rng() * 8.5;
      const ang = rng() * Math.PI * 2;
      drawWrapped(size, 14, x, y, (ox, oy) => {
        const ex = ox + Math.cos(ang) * len;
        const ey = oy + Math.sin(ang) * len;
        ctx.strokeStyle = isGrass
          ? `rgba(${Math.round(58 + rng() * 34)},${Math.round(92 + rng() * 44)},${Math.round(30 + rng() * 20)},0.68)`
          : `rgba(${Math.round(138 + rng() * 30)},${Math.round(108 + rng() * 26)},${Math.round(62 + rng() * 20)},0.48)`;
        ctx.lineWidth = isGrass ? 0.95 : 0.75;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      });
    }
    for (let k = 0; k < 48; k++) {
      const x = rng() * size;
      const y = rng() * size;
      const rot = rng() * Math.PI * 2;
      const lw = 2.4 + rng() * 3.6;
      drawWrapped(size, 8, x, y, (ox, oy) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.fillStyle = `rgba(${Math.round(108 + rng() * 36)},${Math.round(70 + rng() * 24)},${Math.round(34 + rng() * 16)},0.78)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, lw, lw * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
  }

  const hData = hctx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const hv = hData[i * 4] / 255;
    height[i] = hv;
    rough[i] = clamp01(baseRough[i] + (hv - 0.5) * 0.04);
  }

  return {
    map: buildColorTexFromCanvas(c, aniso, rx, ry, track),
    normalMap: buildNormalDataTex(height, size, options?.strength ?? 4.2, aniso, rx, ry, track),
    roughnessMap: buildRoughDataTex(rough, size, aniso, rx, ry, track),
    normalScale: new THREE.Vector2(earthDetail ? 0.92 : 0.8, earthDetail ? 0.92 : 0.8),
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
