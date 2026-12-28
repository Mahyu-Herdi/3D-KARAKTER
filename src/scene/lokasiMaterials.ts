import * as THREE from 'three';
import {
  buildBambooWeavePbr,
  buildBarkPbr,
  buildCeramicTilePbr,
  buildGentengPbr,
  buildGrassPbr,
  buildMicroDetailPack,
  buildMudPbr,
  buildPlasterPbr,
  buildStoneOrEarthPbr,
  buildThatchPbr,
  buildWaterRippleNormal,
  buildWoodPbr,
} from './pbrWeathering';

export interface LokasiMaterialSet {
  mudPath: THREE.MeshStandardMaterial;
  mudBank: THREE.MeshStandardMaterial;
  grassField: THREE.MeshStandardMaterial;
  grassBlade: THREE.MeshStandardMaterial;
  paddyWaterDay: THREE.MeshPhysicalMaterial;
  paddyWaterGold: THREE.MeshPhysicalMaterial;
  riceStalkGreen: THREE.MeshStandardMaterial;
  riceStalkGold: THREE.MeshStandardMaterial;
  ricePanicleGold: THREE.MeshStandardMaterial;
  mountainFar: THREE.MeshStandardMaterial;
  mountainMid: THREE.MeshStandardMaterial;
  mountainWarmFar: THREE.MeshStandardMaterial;
  mountainWarmMid: THREE.MeshStandardMaterial;
  woodAged: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodFurniture: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  bambooPole: THREE.MeshStandardMaterial;
  bambooWoven: THREE.MeshStandardMaterial;
  rumbiaThatch: THREE.MeshStandardMaterial;
  zincTrim: THREE.MeshStandardMaterial;
  pandanMat: THREE.MeshStandardMaterial;
  riverStone: THREE.MeshStandardMaterial;
  yardEarth: THREE.MeshStandardMaterial;
  cobblePath: THREE.MeshStandardMaterial;
  plasterWarm: THREE.MeshStandardMaterial;
  plasterInterior: THREE.MeshStandardMaterial;
  plasterPlinth: THREE.MeshStandardMaterial;
  terracottaRoof: THREE.MeshStandardMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
  floorTile: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  palmTrunk: THREE.MeshStandardMaterial;
  foliageLush: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageWarm: THREE.MeshStandardMaterial;
  ceramicCream: THREE.MeshPhysicalMaterial;
  rattanShade: THREE.MeshStandardMaterial;
  paintingCanvas: THREE.MeshStandardMaterial;
  sunbeamTex: THREE.CanvasTexture;
  bokehTex: THREE.CanvasTexture;
  updateWind: (elapsed: number) => void;
  dispose: () => void;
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
  maxAniso: number,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const t = trackTex(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (repeatX !== 1 || repeatY !== 1) t.repeat.set(repeatX, repeatY);
  return t;
}

export function createLokasiMaterials(maxAniso: number): LokasiMaterialSet {
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  // Shared wind time uniform for root-locked GPU rice sway (zero whole-mesh breathing!)
  const windTime = { value: 0 };
  const attachRiceWind = (mat: THREE.MeshStandardMaterial, swayScale: number, isTipOnly = false) => {
    mat.customProgramCacheKey = () => (isTipOnly ? 'lokasi-rice-wind-tip' : 'lokasi-rice-wind-blade');
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTime;
      shader.vertexShader =
        `uniform float uWindTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          isTipOnly
            ? `
              #include <begin_vertex>
              vec4 _wInst = vec4(transformed, 1.0);
              #ifdef USE_INSTANCING
                _wInst = instanceMatrix * _wInst;
              #endif
              vec4 _wWorld = modelMatrix * _wInst;
              float _gust = sin(uWindTime * 1.45 + _wWorld.x * 0.28 + _wWorld.z * 0.22) * 0.65
                          + sin(uWindTime * 2.3 + _wWorld.x * 0.55 - _wWorld.z * 0.35) * 0.35;
              transformed.x += _gust * ${swayScale.toFixed(3)};
              transformed.z += _gust * ${(swayScale * 0.45).toFixed(3)};
            `
            : `
              #include <begin_vertex>
              vec4 _wInst = vec4(0.0, 0.0, 0.0, 1.0);
              #ifdef USE_INSTANCING
                _wInst = instanceMatrix * _wInst;
              #endif
              vec4 _wWorld = modelMatrix * _wInst;
              float _hFactor = clamp(transformed.y / 0.8, 0.0, 1.0);
              _hFactor = _hFactor * _hFactor;
              float _gust = sin(uWindTime * 1.45 + _wWorld.x * 0.28 + _wWorld.z * 0.22) * 0.65
                          + sin(uWindTime * 2.3 + _wWorld.x * 0.55 - _wWorld.z * 0.35) * 0.35;
              transformed.x += _gust * ${swayScale.toFixed(3)} * _hFactor;
              transformed.z += _gust * ${(swayScale * 0.45).toFixed(3)} * _hFactor;
            `,
        );
    };
    return mat;
  };

  // --- Weathered Procedural PBR Packs (normal + roughness + moss/damp staining) ---
  const mudPathPbr = buildMudPbr(maxAniso, 2, 10, trackTex, { dark: false, mossAmount: 0.32, seed: 101 });
  const mudBankPbr = buildMudPbr(maxAniso, 3, 6, trackTex, { dark: true, mossAmount: 0.42, seed: 149 });
  const grassPbr = buildGrassPbr(maxAniso, 14, 14, trackTex, 211);
  const waterRippleTex = buildWaterRippleNormal(maxAniso, 10, 10, trackTex, 1201);

  const woodAgedPbr = buildWoodPbr('#7e5738', '#4a2f1a', maxAniso, 1, 1, trackTex, { moss: true, seed: 307 });
  const woodWarmPbr = buildWoodPbr('#9c683d', '#673e1f', maxAniso, 1, 1, trackTex, { seed: 331 });
  const woodDarkPbr = buildWoodPbr('#553720', '#2e1b0d', maxAniso, 1, 1, trackTex, { moss: true, seed: 353 });
  const woodFurnPbr = buildWoodPbr('#8b572d', '#583316', maxAniso, 1, 1, trackTex, { seed: 379 });
  const woodPlankPbr = buildWoodPbr('#9b6c44', '#663f20', maxAniso, 2, 1, trackTex, { planks: true, moss: true, seed: 397 });

  const thatchPbr = buildThatchPbr(maxAniso, 3, 2, trackTex, 409);
  const bambooWeavePbr = buildBambooWeavePbr(maxAniso, 2, 2, trackTex, 809);
  const plasterWarmPbr = buildPlasterPbr('#e8d5b3', maxAniso, 2, 1, trackTex, { mossBottom: true, seed: 503 });
  const plasterIntPbr = buildPlasterPbr('#f1eadf', maxAniso, 2, 1, trackTex, { mossBottom: false, seed: 523 });
  const plinthPbr = buildStoneOrEarthPbr('#7a7368', maxAniso, 4, 1, trackTex, { moss: 0.55, strength: 4.5, seed: 547 });
  const gentengPbr = buildGentengPbr(maxAniso, 4, 2, trackTex, 617);
  const tileFloorPbr = buildCeramicTilePbr(maxAniso, 4, 4, trackTex, 701);
  const yardEarthPbr = buildStoneOrEarthPbr('#9c7c57', maxAniso, 6, 6, trackTex, { moss: 0.25, strength: 3.8, seed: 911 });
  const riverStonePbr = buildStoneOrEarthPbr('#6e716d', maxAniso, 2, 2, trackTex, { moss: 0.48, strength: 5.0, minRough: 0.72, maxRough: 0.96, seed: 947 });
  const cobblePbr = buildStoneOrEarthPbr('#9b9286', maxAniso, 2, 2, trackTex, { moss: 0.4, strength: 4.6, minRough: 0.74, maxRough: 0.95, seed: 971 });

  const treeBarkPbr = buildBarkPbr('#694f37', maxAniso, 1, 2, trackTex, 1013);
  const palmBarkPbr = buildBarkPbr('#8b7152', maxAniso, 1, 3, trackTex, 1039);

  const foliageMicro = buildMicroDetailPack(maxAniso, 3, 3, trackTex, {
    basePeriod: 12,
    strength: 3.6,
    normalScale: 0.65,
    minRough: 0.76,
    maxRough: 0.96,
    seed: 1103,
  });
  const mountainMicro = buildMicroDetailPack(maxAniso, 6, 3, trackTex, {
    basePeriod: 8,
    strength: 4.0,
    normalScale: 0.55,
    minRough: 0.9,
    maxRough: 1.0,
    seed: 1151,
  });
  const terracottaMicro = buildMicroDetailPack(maxAniso, 2, 2, trackTex, {
    basePeriod: 14,
    strength: 2.8,
    normalScale: 0.45,
    minRough: 0.76,
    maxRough: 0.94,
    seed: 1187,
  });

  // Pandan woven mat (clean graphic trim lines)
  const pandanTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#d3b87e';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? '#dec58e' : '#c6a76c';
      ctx.fillRect(0, y, 256, 6);
    }
    ctx.fillStyle = '#9e3e2d';
    ctx.fillRect(0, 12, 256, 10);
    ctx.fillRect(0, 234, 256, 10);
    ctx.fillStyle = '#2d6b47';
    ctx.fillRect(0, 26, 256, 6);
    ctx.fillRect(0, 224, 256, 6);
    return makeColorTex(c, maxAniso, trackTex, 1, 1);
  })();

  // Minimalist framed Indonesian rice field wall painting
  const paintingTex = (() => {
    const [c, ctx] = makeCanvas(256, 192);
    const sky = ctx.createLinearGradient(0, 0, 0, 110);
    sky.addColorStop(0, '#6ba4cf');
    sky.addColorStop(1, '#f4d9a6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#e7a948';
    ctx.beginPath();
    ctx.arc(185, 68, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e7368';
    ctx.beginPath();
    ctx.moveTo(0, 118);
    ctx.quadraticCurveTo(65, 54, 130, 108);
    ctx.quadraticCurveTo(195, 60, 256, 112);
    ctx.lineTo(256, 192);
    ctx.lineTo(0, 192);
    ctx.fill();
    ctx.fillStyle = '#6da342';
    ctx.fillRect(0, 122, 256, 70);
    ctx.fillStyle = '#b9933c';
    ctx.beginPath();
    ctx.moveTo(0, 145);
    ctx.quadraticCurveTo(128, 125, 256, 155);
    ctx.lineTo(256, 192);
    ctx.lineTo(0, 192);
    ctx.fill();
    return makeColorTex(c, maxAniso, trackTex);
  })();

  // Soft golden sunbeam gradient
  const sunbeamTex = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, 'rgba(255, 232, 168, 0.55)');
    g.addColorStop(0.5, 'rgba(255, 220, 142, 0.22)');
    g.addColorStop(1, 'rgba(255, 210, 120, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return makeColorTex(c, maxAniso, trackTex);
  })();

  // Warm drifting dusk mote / bokeh texture
  const bokehTex = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(255, 240, 185, 1.0)');
    g.addColorStop(0.4, 'rgba(255, 206, 118, 0.55)');
    g.addColorStop(1, 'rgba(255, 186, 90, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return makeColorTex(c, maxAniso, trackTex);
  })();

  return {
    mudPath: trackMat(
      new THREE.MeshStandardMaterial({
        map: mudPathPbr.map,
        normalMap: mudPathPbr.normalMap,
        normalScale: mudPathPbr.normalScale,
        roughnessMap: mudPathPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.16,
      }),
    ),
    mudBank: trackMat(
      new THREE.MeshStandardMaterial({
        map: mudBankPbr.map,
        normalMap: mudBankPbr.normalMap,
        normalScale: mudBankPbr.normalScale,
        roughnessMap: mudBankPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.14,
      }),
    ),
    grassField: trackMat(
      new THREE.MeshStandardMaterial({
        map: grassPbr.map,
        normalMap: grassPbr.normalMap,
        normalScale: grassPbr.normalScale,
        roughnessMap: grassPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.16,
      }),
    ),
    grassBlade: trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c9b38, roughness: 0.84, envMapIntensity: 0.22, side: THREE.DoubleSide }),
    ),
    paddyWaterDay: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x4f6448,
        normalMap: waterRippleTex,
        normalScale: new THREE.Vector2(0.38, 0.38),
        roughness: 0.42,
        metalness: 0.0,
        transparent: true,
        opacity: 0.52,
        clearcoat: 0.12,
        clearcoatRoughness: 0.46,
        envMapIntensity: 0.22,
      }),
    ),
    paddyWaterGold: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x856a41,
        normalMap: waterRippleTex,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughness: 0.4,
        metalness: 0.0,
        transparent: true,
        opacity: 0.56,
        clearcoat: 0.14,
        clearcoatRoughness: 0.44,
        envMapIntensity: 0.26,
      }),
    ),
    riceStalkGreen: trackMat(
      attachRiceWind(new THREE.MeshStandardMaterial({ color: 0x4aa336, roughness: 0.82, envMapIntensity: 0.2, side: THREE.DoubleSide }), 0.095),
    ),
    riceStalkGold: trackMat(
      attachRiceWind(new THREE.MeshStandardMaterial({ color: 0xd0ac3d, roughness: 0.84, envMapIntensity: 0.2, side: THREE.DoubleSide }), 0.105),
    ),
    ricePanicleGold: trackMat(
      attachRiceWind(new THREE.MeshStandardMaterial({ color: 0xf0c243, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.22 }), 0.09, true),
    ),
    mountainFar: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6f96aa,
        normalMap: mountainMicro.normalMap,
        normalScale: mountainMicro.normalScale,
        roughnessMap: mountainMicro.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
    ),
    mountainMid: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x527d58,
        normalMap: mountainMicro.normalMap,
        normalScale: mountainMicro.normalScale,
        roughnessMap: mountainMicro.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
    ),
    mountainWarmFar: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8f6f76,
        normalMap: mountainMicro.normalMap,
        normalScale: mountainMicro.normalScale,
        roughnessMap: mountainMicro.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
    ),
    mountainWarmMid: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x715a4a,
        normalMap: mountainMicro.normalMap,
        normalScale: mountainMicro.normalScale,
        roughnessMap: mountainMicro.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
      }),
    ),
    woodAged: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodAgedPbr.map,
        normalMap: woodAgedPbr.normalMap,
        normalScale: woodAgedPbr.normalScale,
        roughnessMap: woodAgedPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.22,
      }),
    ),
    woodWarm: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodWarmPbr.map,
        normalMap: woodWarmPbr.normalMap,
        normalScale: woodWarmPbr.normalScale,
        roughnessMap: woodWarmPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.24,
      }),
    ),
    woodDark: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodDarkPbr.map,
        normalMap: woodDarkPbr.normalMap,
        normalScale: woodDarkPbr.normalScale,
        roughnessMap: woodDarkPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.22,
      }),
    ),
    woodFurniture: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodFurnPbr.map,
        normalMap: woodFurnPbr.normalMap,
        normalScale: woodFurnPbr.normalScale,
        roughnessMap: woodFurnPbr.roughnessMap,
        roughness: 0.86,
        envMapIntensity: 0.28,
      }),
    ),
    woodPlank: trackMat(
      new THREE.MeshStandardMaterial({
        map: woodPlankPbr.map,
        normalMap: woodPlankPbr.normalMap,
        normalScale: woodPlankPbr.normalScale,
        roughnessMap: woodPlankPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.24,
      }),
    ),
    bambooPole: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbba060,
        normalMap: woodWarmPbr.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.66,
        envMapIntensity: 0.25,
      }),
    ),
    bambooWoven: trackMat(
      new THREE.MeshStandardMaterial({
        map: bambooWeavePbr.map,
        normalMap: bambooWeavePbr.normalMap,
        normalScale: bambooWeavePbr.normalScale,
        roughnessMap: bambooWeavePbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.2,
      }),
    ),
    rumbiaThatch: trackMat(
      new THREE.MeshStandardMaterial({
        map: thatchPbr.map,
        normalMap: thatchPbr.normalMap,
        normalScale: thatchPbr.normalScale,
        roughnessMap: thatchPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.14,
        side: THREE.DoubleSide,
      }),
    ),
    zincTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8f99a3,
        normalMap: terracottaMicro.normalMap,
        normalScale: new THREE.Vector2(0.18, 0.18),
        roughness: 0.38,
        metalness: 0.72,
      }),
    ),
    pandanMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pandanTex,
        normalMap: bambooWeavePbr.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: 0.92,
        envMapIntensity: 0.16,
      }),
    ),
    riverStone: trackMat(
      new THREE.MeshStandardMaterial({
        map: riverStonePbr.map,
        normalMap: riverStonePbr.normalMap,
        normalScale: riverStonePbr.normalScale,
        roughnessMap: riverStonePbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.18,
      }),
    ),
    yardEarth: trackMat(
      new THREE.MeshStandardMaterial({
        map: yardEarthPbr.map,
        normalMap: yardEarthPbr.normalMap,
        normalScale: yardEarthPbr.normalScale,
        roughnessMap: yardEarthPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.14,
      }),
    ),
    cobblePath: trackMat(
      new THREE.MeshStandardMaterial({
        map: cobblePbr.map,
        normalMap: cobblePbr.normalMap,
        normalScale: cobblePbr.normalScale,
        roughnessMap: cobblePbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.18,
      }),
    ),
    plasterWarm: trackMat(
      new THREE.MeshStandardMaterial({
        map: plasterWarmPbr.map,
        normalMap: plasterWarmPbr.normalMap,
        normalScale: plasterWarmPbr.normalScale,
        roughnessMap: plasterWarmPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.18,
      }),
    ),
    plasterInterior: trackMat(
      new THREE.MeshStandardMaterial({
        map: plasterIntPbr.map,
        normalMap: plasterIntPbr.normalMap,
        normalScale: plasterIntPbr.normalScale,
        roughnessMap: plasterIntPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.2,
      }),
    ),
    plasterPlinth: trackMat(
      new THREE.MeshStandardMaterial({
        map: plinthPbr.map,
        normalMap: plinthPbr.normalMap,
        normalScale: plinthPbr.normalScale,
        roughnessMap: plinthPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.14,
      }),
    ),
    terracottaRoof: trackMat(
      new THREE.MeshStandardMaterial({
        map: gentengPbr.map,
        normalMap: gentengPbr.normalMap,
        normalScale: gentengPbr.normalScale,
        roughnessMap: gentengPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.22,
      }),
    ),
    terracottaPot: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb15534,
        normalMap: terracottaMicro.normalMap,
        normalScale: terracottaMicro.normalScale,
        roughnessMap: terracottaMicro.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.2,
      }),
    ),
    floorTile: trackMat(
      new THREE.MeshStandardMaterial({
        map: tileFloorPbr.map,
        normalMap: tileFloorPbr.normalMap,
        normalScale: tileFloorPbr.normalScale,
        roughnessMap: tileFloorPbr.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.2,
      }),
    ),
    windowGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd58a,
        emissive: 0xffa838,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      }),
    ),
    lanternGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffe4ad,
        emissive: 0xffae42,
        emissiveIntensity: 1.5,
        roughness: 0.3,
      }),
    ),
    treeTrunk: trackMat(
      new THREE.MeshStandardMaterial({
        map: treeBarkPbr.map,
        normalMap: treeBarkPbr.normalMap,
        normalScale: treeBarkPbr.normalScale,
        roughnessMap: treeBarkPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.15,
      }),
    ),
    palmTrunk: trackMat(
      new THREE.MeshStandardMaterial({
        map: palmBarkPbr.map,
        normalMap: palmBarkPbr.normalMap,
        normalScale: palmBarkPbr.normalScale,
        roughnessMap: palmBarkPbr.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.16,
      }),
    ),
    foliageLush: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3f7d32,
        normalMap: foliageMicro.normalMap,
        normalScale: foliageMicro.normalScale,
        roughnessMap: foliageMicro.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.18,
      }),
    ),
    foliageDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a5e25,
        normalMap: foliageMicro.normalMap,
        normalScale: foliageMicro.normalScale,
        roughnessMap: foliageMicro.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.16,
      }),
    ),
    foliageWarm: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c8a32,
        normalMap: foliageMicro.normalMap,
        normalScale: foliageMicro.normalScale,
        roughnessMap: foliageMicro.roughnessMap,
        roughness: 1.0,
        envMapIntensity: 0.18,
      }),
    ),
    ceramicCream: trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf4eee2, roughness: 0.28, clearcoat: 0.45 })),
    rattanShade: trackMat(
      new THREE.MeshStandardMaterial({
        map: bambooWeavePbr.map,
        normalMap: bambooWeavePbr.normalMap,
        normalScale: bambooWeavePbr.normalScale,
        roughnessMap: bambooWeavePbr.roughnessMap,
        roughness: 1.0,
        side: THREE.DoubleSide,
      }),
    ),
    paintingCanvas: trackMat(new THREE.MeshStandardMaterial({ map: paintingTex, roughness: 0.82 })),
    sunbeamTex,
    bokehTex,
    updateWind(elapsed: number) {
      windTime.value = elapsed;
      waterRippleTex.offset.set(elapsed * 0.018, elapsed * 0.011);
    },

    dispose() {
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
