import { type ArmadaId, type HorrorCharacterId, type SenjataId } from '../types';

interface StandaloneViewMeta {
  title: string;
  heading: string;
  camPos: [number, number, number];
  camTarget: [number, number, number];
  minDist: number;
  maxDist: number;
  enablePan: boolean;
  ringScale: number;
  accent: string;
  accentDark: string;
  gridSize: number;
}

const SERAM_META: Record<HorrorCharacterId | 'seram', StandaloneViewMeta> = {
  seram: {
    title: 'Kelompok Seram — Koleksi Voxel 3D',
    heading: 'Kelompok Seram',
    camPos: [0.0, 4.6, 20.8],
    camTarget: [-0.4, 2.0, 0.2],
    minDist: 3.5,
    maxDist: 48,
    enablePan: true,
    ringScale: 4.8,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 44,
  },
  pocong: {
    title: 'Pocong — Karakter Voxel 3D',
    heading: 'Pocong',
    camPos: [3.1, 2.5, 6.4],
    camTarget: [0, 1.6, 0],
    minDist: 2.6,
    maxDist: 16,
    enablePan: false,
    ringScale: 1.0,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 28,
  },
  kuntilanak: {
    title: 'Kuntilanak — Karakter Voxel 3D',
    heading: 'Kuntilanak',
    camPos: [3.2, 2.6, 6.7],
    camTarget: [0, 1.65, 0],
    minDist: 2.6,
    maxDist: 16,
    enablePan: false,
    ringScale: 1.0,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 28,
  },
  zombie: {
    title: 'Zombie — Karakter Voxel 3D',
    heading: 'Zombie',
    camPos: [3.15, 2.35, 6.35],
    camTarget: [0, 1.48, 0],
    minDist: 2.6,
    maxDist: 16,
    enablePan: false,
    ringScale: 1.0,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 28,
  },
  suster: {
    title: 'Suster Ngesot — Karakter Voxel 3D',
    heading: 'Suster Ngesot',
    camPos: [2.85, 1.85, 5.4],
    camTarget: [0, 0.72, -0.1],
    minDist: 2.6,
    maxDist: 16,
    enablePan: false,
    ringScale: 1.2,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 28,
  },
  alien: {
    title: 'Alien — Karakter Voxel 3D',
    heading: 'Alien',
    camPos: [3.15, 2.6, 6.7],
    camTarget: [0, 1.68, 0],
    minDist: 2.6,
    maxDist: 16,
    enablePan: false,
    ringScale: 1.0,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 28,
  },
  anjing: {
    title: 'Anjing Gila — Karakter Voxel 3D',
    heading: 'Anjing Gila',
    camPos: [2.8, 1.65, 4.9],
    camTarget: [0, 0.72, 0.15],
    minDist: 2.4,
    maxDist: 16,
    enablePan: false,
    ringScale: 1.1,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 28,
  },
  kingkong: {
    title: 'Kingkong Gila — Karakter Voxel 3D',
    heading: 'Kingkong Gila',
    camPos: [5.2, 3.8, 10.6],
    camTarget: [0, 1.95, 0.1],
    minDist: 3.4,
    maxDist: 24,
    enablePan: false,
    ringScale: 1.6,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 32,
  },
  tuyul: {
    title: 'Tuyul — Karakter Voxel 3D',
    heading: 'Tuyul',
    camPos: [2.3, 1.55, 4.4],
    camTarget: [0, 0.88, 0],
    minDist: 2.0,
    maxDist: 14,
    enablePan: false,
    ringScale: 0.72,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 24,
  },
  maop: {
    title: 'Maop — Karakter Voxel 3D',
    heading: 'Maop',
    camPos: [6.8, 4.4, 13.8],
    camTarget: [0, 2.45, 0.15],
    minDist: 4.0,
    maxDist: 32,
    enablePan: false,
    ringScale: 2.1,
    accent: '#991b1b',
    accentDark: '#dc2626',
    gridSize: 38,
  },
};

const ARMADA_META: Record<ArmadaId | 'armada', StandaloneViewMeta> = {
  armada: {
    title: 'Kelompok Armada ERBEA Industri — Voxel 3D',
    heading: 'Armada Antariksa, Robot & Kendaraan',
    camPos: [3.5, 16.5, 58.0],
    camTarget: [1.2, 6.2, 0.5],
    minDist: 10.0,
    maxDist: 120,
    enablePan: true,
    ringScale: 12.5,
    accent: '#1d4ed8',
    accentDark: '#3b82f6',
    gridSize: 110,
  },
  ufo: {
    title: 'UFO ERBEA Industri — Properti Voxel 3D',
    heading: 'UFO ERBEA Industri',
    camPos: [8.9, 7.2, 15.2],
    camTarget: [0, 3.98, 0],
    minDist: 5.5,
    maxDist: 44,
    enablePan: false,
    ringScale: 3.9,
    accent: '#1d4ed8',
    accentDark: '#3b82f6',
    gridSize: 48,
  },
  roket: {
    title: 'Pesawat Angkasa ERBEA — Properti Voxel 3D',
    heading: 'Pesawat Angkasa ERBEA',
    camPos: [16.3, 10.3, 27.5],
    camTarget: [0, 2.7, -0.75],
    minDist: 8.0,
    maxDist: 76,
    enablePan: false,
    ringScale: 8.2,
    accent: '#1d4ed8',
    accentDark: '#3b82f6',
    gridSize: 72,
  },
  astronot: {
    title: 'Baju Astronot ERBEA Industri — Properti Voxel 3D',
    heading: 'Baju Astronot ERBEA Industri',
    camPos: [3.6, 2.75, 7.2],
    camTarget: [0, 1.74, 0],
    minDist: 2.9,
    maxDist: 18,
    enablePan: false,
    ringScale: 1.12,
    accent: '#1d4ed8',
    accentDark: '#3b82f6',
    gridSize: 28,
  },
  robot: {
    title: 'Robot Tempur ERBEA — Properti Voxel 3D',
    heading: 'Robot Tempur ERBEA',
    camPos: [14.6, 12.2, 31.8],
    camTarget: [0, 8.9, 0],
    minDist: 10.5,
    maxDist: 82,
    enablePan: false,
    ringScale: 6.4,
    accent: '#1d4ed8',
    accentDark: '#3b82f6',
    gridSize: 78,
  },
};

const SENJATA_META: Record<SenjataId | 'senjata', StandaloneViewMeta> = {
  senjata: {
    title: 'Koleksi Senjata — Properti Voxel 3D',
    heading: 'Koleksi Senjata',
    camPos: [1.2, 4.2, 16.4],
    camTarget: [0, 1.5, 0],
    minDist: 3.5,
    maxDist: 40,
    enablePan: true,
    ringScale: 4.2,
    accent: '#3f6212',
    accentDark: '#65a30d',
    gridSize: 38,
  },
  pistol: {
    title: 'Pistol Taktis — Senjata Voxel 3D',
    heading: 'Pistol Taktis',
    camPos: [1.2, 1.55, 3.6],
    camTarget: [0.05, 1.05, 0],
    minDist: 1.6,
    maxDist: 10,
    enablePan: false,
    ringScale: 0.9,
    accent: '#3f6212',
    accentDark: '#65a30d',
    gridSize: 24,
  },
  ak47: {
    title: 'AK-47 — Senjata Voxel 3D',
    heading: 'AK-47',
    camPos: [1.8, 1.9, 5.4],
    camTarget: [0.05, 1.15, 0],
    minDist: 2.2,
    maxDist: 14,
    enablePan: false,
    ringScale: 1.4,
    accent: '#3f6212',
    accentDark: '#65a30d',
    gridSize: 26,
  },
  sniper: {
    title: 'Sniper — Senjata Voxel 3D',
    heading: 'Sniper',
    camPos: [2.2, 2.05, 6.8],
    camTarget: [0.1, 1.2, 0],
    minDist: 2.6,
    maxDist: 18,
    enablePan: false,
    ringScale: 1.8,
    accent: '#3f6212',
    accentDark: '#65a30d',
    gridSize: 28,
  },
  m14: {
    title: 'M14 — Senjata Voxel 3D',
    heading: 'M14',
    camPos: [1.9, 1.9, 5.8],
    camTarget: [0.1, 1.15, 0],
    minDist: 2.2,
    maxDist: 15,
    enablePan: false,
    ringScale: 1.5,
    accent: '#3f6212',
    accentDark: '#65a30d',
    gridSize: 28,
  },
  pisau: {
    title: 'Pisau Army — Senjata Voxel 3D',
    heading: 'Pisau Army',
    camPos: [1.4, 1.55, 3.6],
    camTarget: [0, 1.05, 0],
    minDist: 1.6,
    maxDist: 10,
    enablePan: false,
    ringScale: 0.95,
    accent: '#3f6212',
    accentDark: '#65a30d',
    gridSize: 24,
  },
  tombak: {
    title: 'Pedang Tombak — Senjata Voxel 3D',
    heading: 'Pedang Tombak',
    camPos: [2.6, 2.8, 7.6],
    camTarget: [0, 2.05, 0],
    minDist: 2.8,
    maxDist: 18,
    enablePan: false,
    ringScale: 1.1,
    accent: '#3f6212',
    accentDark: '#65a30d',
    gridSize: 28,
  },
  plasma: {
    title: 'Senjata Plasma — Senjata Voxel 3D',
    heading: 'Senjata Plasma',
    camPos: [1.8, 1.9, 5.6],
    camTarget: [0.08, 1.15, 0],
    minDist: 2.2,
    maxDist: 14,
    enablePan: false,
    ringScale: 1.45,
    accent: '#3f6212',
    accentDark: '#65a30d',
    gridSize: 26,
  },
};

function buildStandaloneShell(
  meta: StandaloneViewMeta,
  controlsHtml: string,
  extraStyles: string,
  sceneSetupJs: string,
): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${meta.title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #eaeff2; --surface: #ffffff; --surface-muted: #f1f4f6;
      --border: rgba(15, 23, 42, 0.12); --text: #0f172a; --text-muted: #52616e;
      --accent: ${meta.accent}; --accent-text: #ffffff; --ring: #0f172a; --shadow: 0 10px 30px rgba(15, 23, 42, 0.1);
    }
    html.dark {
      --bg: #14181f; --surface: #1c222c; --surface-muted: #262e3a;
      --border: rgba(255, 255, 255, 0.12); --text: #f1f5f9; --text-muted: #9aa7b6;
      --accent: ${meta.accentDark}; --accent-text: #ffffff; --ring: #ffffff; --shadow: 0 12px 34px rgba(0, 0, 0, 0.42);
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: var(--bg); color: var(--text); font-family: "Plus Jakarta Sans", system-ui, sans-serif; }
    #app { position: fixed; inset: 0; }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; }
    .topbar { position: fixed; top: 0; left: 0; right: 0; z-index: 30; background: var(--surface); border-bottom: 1px solid var(--border); padding-top: env(safe-area-inset-top); }
    .topbar-inner { height: 48px; max-width: 1440px; margin: 0 auto; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .topbar h1 { margin: 0; font-size: 14px; font-weight: 700; letter-spacing: -0.02em; }
    .top-actions { display: flex; gap: 6px; }
    .icon-btn { width: 36px; height: 36px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface-muted); color: var(--text); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
    .dock-wrap { position: fixed; left: 0; right: 0; bottom: max(14px, env(safe-area-inset-bottom)); z-index: 20; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 0 12px; pointer-events: none; }
    .dock { pointer-events: auto; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 8px 10px; box-shadow: var(--shadow); display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; max-width: 96vw; }
    .seg { display: inline-flex; gap: 3px; background: var(--surface-muted); padding: 4px; border-radius: 11px; }
    .btn { appearance: none; border: 1px solid transparent; background: transparent; color: var(--text-muted); font-family: inherit; font-size: 12px; font-weight: 600; height: 34px; padding: 0 11px; border-radius: 8px; cursor: pointer; white-space: nowrap; }
    .btn.active { background: var(--accent); color: var(--accent-text); }
    .divider { width: 1px; height: 22px; background: var(--border); }
    ${extraStyles}
    @media (min-width: 720px) { .topbar-inner { height: 56px; padding: 0 20px; } .topbar h1 { font-size: 16px; } }
  </style>
  <script type="importmap">
    { "imports": { "three": "https://unpkg.com/three@0.170.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/" } }
  </script>
</head>
<body>
  <div id="app"></div>
  <header class="topbar">
    <div class="topbar-inner">
      <h1>${meta.heading}</h1>
      <div class="top-actions">
        <button class="icon-btn" id="themeBtn" title="Ganti Tema" aria-label="Ganti Tema">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
        </button>
        <button class="icon-btn" id="resetBtn" title="Reset Kamera" aria-label="Reset Kamera">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </button>
      </div>
    </div>
  </header>
  ${controlsHtml}
  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
    import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

    const THEMES = {
      light: { bg: 0xeaeff2, fog: 0xeaeff2, floor: 0xe4e9ed, gridMain: 0x9aa9b4, gridSub: 0xcfd7de, hemiSky: 0xeef5fc, hemiGnd: 0xc9bdae, hemiInt: 1.05, keyCol: 0xfff3e0, keyInt: 2.15, fillCol: 0xcfe2f5, fillInt: 0.75, rimCol: 0xffffff, rimInt: 0.85, shOp: 0.34 },
      dark:  { bg: 0x14181f, fog: 0x14181f, floor: 0x1a1f28, gridMain: 0x3b4858, gridSub: 0x242c38, hemiSky: 0x7ea0c4, hemiGnd: 0x241f1c, hemiInt: 0.68, keyCol: 0xffe6c4, keyInt: 2.0,  fillCol: 0x6ea0cf, fillInt: 0.55, rimCol: 0xaad4e6, rimInt: 1.15, shOp: 0.55 },
    };

    function createShadowTex() {
      const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(s/2, s/2, s*0.08, s/2, s/2, s*0.48);
      g.addColorStop(0, 'rgba(12,18,24,0.85)'); g.addColorStop(0.5, 'rgba(12,18,24,0.35)'); g.addColorStop(1, 'rgba(12,18,24,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(renderer.domElement);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let currentTheme = 'light';
    const pal0 = THEMES.light;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(pal0.bg); scene.fog = new THREE.Fog(pal0.fog, 28, 78);
    const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 120);
    const defaultPos = new THREE.Vector3(${meta.camPos.join(', ')});
    const defaultTarget = new THREE.Vector3(${meta.camTarget.join(', ')});
    camera.position.copy(defaultPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget); controls.enableDamping = true; controls.dampingFactor = 0.065;
    controls.enablePan = ${meta.enablePan ? 'true' : 'false'};
    controls.minDistance = ${meta.minDist}; controls.maxDistance = ${meta.maxDist};
    controls.minPolarAngle = 0.14; controls.maxPolarAngle = Math.PI * 0.495; controls.update();

    const hemi = new THREE.HemisphereLight(pal0.hemiSky, pal0.hemiGnd, pal0.hemiInt); scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(pal0.keyCol, pal0.keyInt);
    keyLight.position.set(8.5, 13.5, 9.5); keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -15; keyLight.shadow.camera.right = 15; keyLight.shadow.camera.top = 13; keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.bias = -0.0005; keyLight.shadow.normalBias = 0.025; scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(pal0.fillCol, pal0.fillInt); fillLight.position.set(-6, 4.2, 4.0); scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(pal0.rimCol, pal0.rimInt); rimLight.position.set(-3.0, 6.0, -6.5); scene.add(rimLight);

    const floorMat = new THREE.MeshStandardMaterial({ color: pal0.floor, roughness: 0.94 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(65, 64), floorMat); floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
    const gridSize = ${meta.gridSize};
    let grid = new THREE.GridHelper(gridSize, gridSize, pal0.gridMain, pal0.gridSub);
    grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = 0.72; scene.add(grid);

    const contactTex = createShadowTex();
    const damp = THREE.MathUtils.damp;
    const addBox = (parent, w, h, d, mat, x=0, y=0, z=0, radius=0.025, rx=0, ry=0, rz=0) => {
      const r = Math.min(radius, w*0.42, h*0.42, d*0.42);
      const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    };
    const addCyl = (parent, rt, rb, h, seg, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0, cs=true) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = cs; m.receiveShadow = true; parent.add(m); return m;
    };
    const shadowMats = [];
    const makeShadow = (sx, sz) => {
      const m = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: pal0.shOp, depthWrite: false });
      shadowMats.push(m);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), m);
      mesh.rotation.x = -Math.PI * 0.5; mesh.position.y = 0.012; mesh.scale.set(sx, sz, 1);
      scene.add(mesh); return mesh;
    };

    ${sceneSetupJs}

    let camReset = false, elapsed = 0, last = performance.now();
    document.getElementById('resetBtn').addEventListener('click', () => { camReset = true; });
    document.getElementById('themeBtn').addEventListener('click', () => {
      currentTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.classList.toggle('dark', currentTheme === 'dark');
      const p = THEMES[currentTheme];
      scene.remove(grid); grid.geometry.dispose(); grid.material.dispose();
      grid = new THREE.GridHelper(gridSize, gridSize, p.gridMain, p.gridSub);
      grid.position.y = 0.004; grid.material.transparent = true; grid.material.opacity = currentTheme === 'light' ? 0.72 : 0.65;
      scene.add(grid);
    });
    controls.addEventListener('start', () => { camReset = false; });

    const tmpC = new THREE.Color();
    function animate() {
      requestAnimationFrame(animate);
      const now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; elapsed += dt;
      const p = THEMES[currentTheme], tk = 1 - Math.exp(-6.5 * dt);
      scene.background.lerp(tmpC.setHex(p.bg), tk); scene.fog.color.lerp(tmpC.setHex(p.fog), tk);
      floorMat.color.lerp(tmpC.setHex(p.floor), tk);
      hemi.color.lerp(tmpC.setHex(p.hemiSky), tk); hemi.groundColor.lerp(tmpC.setHex(p.hemiGnd), tk);
      hemi.intensity = damp(hemi.intensity, p.hemiInt, 6.5, dt); keyLight.intensity = damp(keyLight.intensity, p.keyInt, 6.5, dt);
      for (const sm of shadowMats) sm.opacity = damp(sm.opacity, p.shOp, 6.5, dt);

      if (typeof updateScene === 'function') updateScene(dt, elapsed);

      if (camReset) {
        camera.position.lerp(defaultPos, tk); controls.target.lerp(defaultTarget, tk);
        if (camera.position.distanceTo(defaultPos) < 0.02) { camera.position.copy(defaultPos); controls.target.copy(defaultTarget); camReset = false; }
      }
      controls.update(); renderer.render(scene, camera);
    }
    animate();
    window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
  </script>
</body>
</html>`;
}

// ===========================================================================
// 1. KELOMPOK SERAM STANDALONE HTML (per karakter & semua seram)
// ===========================================================================
export function buildSeramHtml(target: HorrorCharacterId | 'seram'): string {
  const meta = SERAM_META[target];
  const controlsHtml = `
  <div class="dock-wrap">
    <div class="dock">
      <div class="seg" role="group" aria-label="Pose">
        <button class="btn active" data-pose="idle">Idle</button>
        <button class="btn" data-pose="walk">Jalan</button>
        <button class="btn" data-pose="wave">Aksi</button>
      </div>
      <div class="divider"></div>
      <div class="seg" role="group" aria-label="Ekspresi">
        <button class="btn active" data-expr="normal">Normal</button>
        <button class="btn" data-expr="happy">Senang</button>
        <button class="btn" data-expr="angry">Marah</button>
        <button class="btn" data-expr="surprised">Kaget</button>
      </div>
      <div class="divider"></div>
      <button class="btn" id="talkBtn" style="border:1px solid var(--border);background:var(--surface-muted);color:var(--text);">Bicara: Mati</button>
    </div>
  </div>`;

  const sceneJs = `
    function makeRng(seed) {
      let s = seed >>> 0;
      return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }
    function makeGrimeTexture(baseHex, stainColors, aniso, seed, options = {}) {
      const size = options.size ?? 128, gridSz = options.grid ?? 8, blotchCount = options.blotchCount ?? 36;
      const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext('2d');
      const rng = makeRng(seed);
      ctx.fillStyle = baseHex; ctx.fillRect(0, 0, size, size);
      const step = Math.max(2, Math.floor(size / gridSz));
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const d = (rng() - 0.5) * 0.24;
          ctx.fillStyle = d > 0 ? \`rgba(255,248,225,\${d * 0.35})\` : \`rgba(12,10,8,\${-d * 0.55})\`;
          ctx.fillRect(x, y, step, step);
        }
      }
      if (options.stripes === 'fur') {
        for (let i = 0; i < 95; i++) {
          const fx = Math.floor(rng() * size), fy = Math.floor(rng() * size), fh = 8 + Math.floor(rng() * 20), fw = 2 + Math.floor(rng() * 3);
          ctx.fillStyle = rng() > 0.45 ? 'rgba(0,0,0,0.28)' : (stainColors[Math.floor(rng() * stainColors.length)] || 'rgba(70,50,35,0.28)');
          ctx.fillRect(fx, fy, fw, fh);
        }
      } else if (options.stripes === 'cloth') {
        for (let y = 0; y < size; y += 4) { ctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,250,235,0.03)'; ctx.fillRect(0, y, size, 2); }
      }
      for (let i = 0; i < blotchCount; i++) {
        const bx = rng() * size, by = rng() * size, r = 4 + rng() * (size * 0.14);
        const col = stainColors[Math.floor(rng() * stainColors.length)];
        const grad = ctx.createRadialGradient(bx, by, 1, bx, by, r);
        grad.addColorStop(0, col); grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
      }
      if (options.bottomMud) {
        const grad = ctx.createLinearGradient(0, size * 0.48, 0, size);
        grad.addColorStop(0, 'rgba(42,32,22,0)'); grad.addColorStop(0.65, 'rgba(46,34,21,0.52)'); grad.addColorStop(1, 'rgba(28,20,13,0.88)');
        ctx.fillStyle = grad; ctx.fillRect(0, size * 0.48, size, size * 0.52);
      }
      if (options.dripColor) {
        ctx.fillStyle = options.dripColor;
        const drips = 6 + Math.floor(rng() * 5);
        for (let i = 0; i < drips; i++) ctx.fillRect(rng() * size, 0, 2 + rng() * 5, 10 + rng() * (size * 0.36));
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = aniso;
      return tex;
    }

    const matVoidBlack = new THREE.MeshStandardMaterial({ color: 0x0a0909, roughness: 0.96 });
    const matBloodDark = new THREE.MeshStandardMaterial({ color: 0x4f0e0e, roughness: 0.42 });
    const matBloodFresh = new THREE.MeshStandardMaterial({ color: 0x7a1616, roughness: 0.28, metalness: 0.08 });
    const matBone = new THREE.MeshStandardMaterial({ color: 0xd0c6a5, roughness: 0.65 });
    const matGlowRed = new THREE.MeshStandardMaterial({ color: 0xff2d24, emissive: 0xdd1810, emissiveIntensity: 1.5, roughness: 0.2 });
    const matGlowYellow = new THREE.MeshStandardMaterial({ color: 0xe6e07a, emissive: 0x998c1e, emissiveIntensity: 1.0, roughness: 0.25 });
    const matGlowGreen = new THREE.MeshStandardMaterial({ color: 0x75ff52, emissive: 0x40cc22, emissiveIntensity: 1.15, roughness: 0.24 });
    const matGlowAmber = new THREE.MeshStandardMaterial({ color: 0xff6f1c, emissive: 0xc94206, emissiveIntensity: 1.35, roughness: 0.22 });

    function buildPocong() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(0.88, 0.88);
      const matKafan = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#c8c1a7', ['rgba(78,63,43,0.48)', 'rgba(54,48,36,0.42)', 'rgba(92,82,58,0.4)'], maxAniso, 9101, { blotchCount: 44, bottomMud: true, stripes: 'cloth' }), roughness: 0.94 });
      const matKafanDark = new THREE.MeshStandardMaterial({ color: 0x7f755d, roughness: 0.96 });
      const matRope = new THREE.MeshStandardMaterial({ color: 0x5c4f3b, roughness: 0.98 });
      const matFace = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#8b9082', ['rgba(48,44,36,0.52)', 'rgba(66,42,32,0.42)'], maxAniso, 9109, { blotchCount: 28, stripes: 'skin' }), roughness: 0.82 });
      const matCotton = new THREE.MeshStandardMaterial({ color: 0xd9d3c3, roughness: 0.96 });
      const bodyPivot = new THREE.Group(); root.add(bodyPivot);
      addBox(bodyPivot, 0.72, 0.88, 0.48, matKafan, 0, 0.44, 0, 0.08);
      addBox(bodyPivot, 0.74, 0.14, 0.50, matKafanDark, 0, 0.12, 0, 0.04);
      addBox(bodyPivot, 0.66, 0.08, 0.44, matRope, 0, 0.23, 0, 0.025);
      addBox(bodyPivot, 0.22, 0.09, 0.08, matRope, 0, 0.23, 0.24, 0.02);
      addBox(bodyPivot, 0.68, 0.08, 0.46, matRope, 0, 0.72, 0, 0.025);
      addBox(bodyPivot, 0.20, 0.08, 0.08, matRope, 0, 0.72, 0.25, 0.02);
      const torsoGroup = new THREE.Group(); torsoGroup.position.set(0, 0.88, 0); bodyPivot.add(torsoGroup);
      addBox(torsoGroup, 0.96, 0.96, 0.56, matKafan, 0, 0.48, 0, 0.1);
      addBox(torsoGroup, 0.46, 0.26, 0.04, matKafanDark, -0.16, 0.34, 0.275, 0.02);
      addBox(torsoGroup, 0.36, 0.20, 0.04, matKafanDark, 0.22, 0.68, 0.27, 0.02);
      addBox(torsoGroup, 0.86, 0.09, 0.50, matRope, 0, 0.10, 0, 0.025);
      addBox(torsoGroup, 0.24, 0.09, 0.09, matRope, 0, 0.10, 0.27, 0.02);
      addBox(torsoGroup, 0.64, 0.10, 0.52, matRope, 0, 0.98, 0, 0.03);
      addBox(torsoGroup, 0.18, 0.10, 0.09, matRope, 0, 0.98, 0.28, 0.02);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 1.04, 0); torsoGroup.add(headGroup);
      addBox(headGroup, 0.92, 0.92, 0.88, matKafan, 0, 0.46, 0, 0.12);
      addBox(headGroup, 0.66, 0.64, 0.12, matFace, 0, 0.42, 0.40, 0.04);
      addBox(headGroup, 0.19, 0.20, 0.06, matVoidBlack, -0.15, 0.49, 0.445, 0.02);
      addBox(headGroup, 0.19, 0.20, 0.06, matVoidBlack, 0.15, 0.49, 0.445, 0.02);
      addBox(headGroup, 0.052, 0.052, 0.04, matGlowYellow, -0.15, 0.48, 0.47, 0.01);
      addBox(headGroup, 0.052, 0.052, 0.04, matGlowYellow, 0.15, 0.48, 0.47, 0.01);
      addBox(headGroup, 0.11, 0.11, 0.06, matVoidBlack, 0, 0.36, 0.45, 0.015);
      addBox(headGroup, 0.055, 0.055, 0.06, matCotton, -0.05, 0.32, 0.465, 0.015);
      addBox(headGroup, 0.055, 0.055, 0.06, matCotton, 0.05, 0.32, 0.465, 0.015);
      const mouth = addBox(headGroup, 0.26, 0.09, 0.06, matVoidBlack, 0, 0.20, 0.45, 0.015);
      addBox(headGroup, 0.46, 0.11, 0.44, matRope, 0, 0.94, 0, 0.03);
      addBox(headGroup, 0.26, 0.34, 0.26, matKafan, -0.12, 1.12, 0, 0.06, 0, 0, 0.18);
      addBox(headGroup, 0.26, 0.36, 0.26, matKafan, 0.12, 1.13, 0, 0.06, 0, 0, -0.16);
      addBox(headGroup, 0.22, 0.24, 0.22, matKafanDark, 0, 1.09, -0.08, 0.05);
      return {
        id: 'pocong', root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          let hopY = 0, tiltX = 0.04, tiltZ = Math.sin(elapsed * 1.4) * 0.04;
          if (pose === 'walk') { const c = elapsed * 4.4; hopY = Math.pow(Math.abs(Math.sin(c)), 0.72) * 0.56; tiltX = 0.16 * Math.sin(c); tiltZ = Math.sin(c * 0.5) * 0.08; }
          else if (pose === 'wave') { const c = elapsed * 6.8; hopY = Math.abs(Math.sin(c)) * 0.28; tiltX = 0.22 + Math.sin(c * 2) * 0.08; tiltZ = Math.sin(elapsed * 8.5) * 0.14; }
          bodyPivot.position.y = damp(bodyPivot.position.y, hopY, 12, dt);
          bodyPivot.rotation.x = damp(bodyPivot.rotation.x, tiltX, 9, dt);
          bodyPivot.rotation.z = damp(bodyPivot.rotation.z, tiltZ, 8, dt);
          const twitch = Math.sin(elapsed * 13.0) > 0.92 ? 0.16 : 0;
          headGroup.rotation.z = damp(headGroup.rotation.z, (expr === 'angry' ? -0.14 : expr === 'surprised' ? 0.12 : 0.05) + twitch, 14, dt);
          headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(elapsed * 1.1) * 0.16, 6, dt);
          mouth.scale.y = damp(mouth.scale.y, talking ? 0.9 + Math.abs(Math.sin(elapsed * 14)) * 1.4 : expr === 'surprised' ? 1.8 : expr === 'angry' ? 1.35 : 1.0, 16, dt);
          const sScale = Math.max(0.58, 0.88 - hopY * 0.42);
          contactShadow.scale.set(sScale, sScale, 1);
        }
      };
    }

    function buildKuntilanak() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(0.95, 0.95);
      const matDress = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#cbc9c0', ['rgba(58,48,38,0.5)', 'rgba(84,18,18,0.42)', 'rgba(42,38,32,0.45)'], maxAniso, 9203, { blotchCount: 48, bottomMud: true, dripColor: 'rgba(80,14,14,0.38)', stripes: 'cloth' }), roughness: 0.92 });
      const matDressMud = new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.96 });
      const matHair = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#111011', ['rgba(30,26,24,0.6)', 'rgba(8,7,8,0.75)'], maxAniso, 9221, { blotchCount: 22, stripes: 'fur' }), roughness: 0.78 });
      const matSkin = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#b4bcc0', ['rgba(56,60,64,0.42)', 'rgba(86,28,28,0.28)'], maxAniso, 9239, { blotchCount: 24, stripes: 'skin' }), roughness: 0.65 });
      const floatPivot = new THREE.Group(); root.add(floatPivot);
      addBox(floatPivot, 0.96, 1.05, 0.56, matDress, 0, 0.78, 0, 0.06);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        addBox(floatPivot, 0.26, 0.32 + (i % 2) * 0.14, 0.12, i % 2 === 0 ? matDressMud : matDress, Math.cos(ang) * 0.36, 0.24, Math.sin(ang) * 0.22, 0.02);
      }
      const torsoGroup = new THREE.Group(); torsoGroup.position.set(0, 1.30, 0); floatPivot.add(torsoGroup);
      addBox(torsoGroup, 0.84, 0.86, 0.46, matDress, 0, 0.43, 0, 0.06);
      addBox(torsoGroup, 0.34, 0.38, 0.03, matBloodDark, -0.10, 0.44, 0.228, 0.01);
      addBox(torsoGroup, 0.16, 0.22, 0.03, matBloodFresh, 0.12, 0.26, 0.228, 0.01);
      addBox(torsoGroup, 0.24, 0.22, 0.24, matSkin, 0, 0.92, 0, 0.03);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 1.02, 0); torsoGroup.add(headGroup);
      addBox(headGroup, 0.84, 0.86, 0.78, matSkin, 0, 0.43, 0, 0.09);
      addBox(headGroup, 0.24, 0.22, 0.05, matVoidBlack, -0.18, 0.46, 0.38, 0.02);
      addBox(headGroup, 0.24, 0.22, 0.05, matVoidBlack, 0.18, 0.46, 0.38, 0.02);
      addBox(headGroup, 0.085, 0.065, 0.04, matGlowRed, -0.18, 0.46, 0.405, 0.01);
      addBox(headGroup, 0.085, 0.065, 0.04, matGlowRed, 0.18, 0.46, 0.405, 0.01);
      const mouth = addBox(headGroup, 0.32, 0.11, 0.05, matVoidBlack, 0, 0.20, 0.38, 0.015);
      addBox(headGroup, 0.06, 0.14, 0.04, matBloodDark, -0.14, 0.14, 0.39, 0.01);
      addBox(headGroup, 0.05, 0.10, 0.04, matBloodFresh, 0.13, 0.16, 0.39, 0.01);
      addBox(headGroup, 0.94, 0.22, 0.86, matHair, 0, 0.80, -0.02, 0.05);
      addBox(headGroup, 0.98, 2.08, 0.22, matHair, 0, -0.22, -0.40, 0.05);
      addBox(headGroup, 0.26, 1.55, 0.34, matHair, -0.44, 0.02, -0.16, 0.04);
      addBox(headGroup, 0.26, 1.48, 0.34, matHair, 0.44, 0.06, -0.16, 0.04);
      addBox(headGroup, 0.15, 0.78, 0.16, matHair, -0.34, 0.34, 0.34, 0.02, 0, 0, 0.08);
      addBox(headGroup, 0.14, 0.70, 0.16, matHair, 0.35, 0.38, 0.34, 0.02, 0, 0, -0.06);
      addBox(headGroup, 0.10, 0.44, 0.10, matHair, -0.05, 0.56, 0.405, 0.015, 0, 0, 0.14);
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 0.55, 0.74, 0); torsoGroup.add(sg);
        addBox(sg, 0.22, 0.74, 0.24, matDress, 0, -0.32, 0, 0.04);
        addBox(sg, 0.26, 0.20, 0.28, matDressMud, 0, -0.62, 0, 0.02);
        addBox(sg, 0.17, 0.22, 0.17, matSkin, 0, -0.78, 0, 0.03);
        for (let f = -1; f <= 1; f++) addBox(sg, 0.035, 0.14, 0.04, matVoidBlack, f * 0.055, -0.92, 0.03, 0.008);
        return sg;
      };
      const armL = buildArm(1), armR = buildArm(-1);
      return {
        id: 'kuntilanak', root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          const hover = 0.22 + Math.sin(elapsed * 1.9) * 0.14;
          floatPivot.position.y = damp(floatPivot.position.y, hover, 6, dt);
          floatPivot.rotation.x = damp(floatPivot.rotation.x, pose === 'walk' ? 0.22 : 0.06, 6, dt);
          floatPivot.rotation.z = damp(floatPivot.rotation.z, Math.sin(elapsed * 1.1) * 0.05, 6, dt);
          const targetArmX = pose === 'walk' ? -1.25 : pose === 'wave' ? -1.55 : -0.82 + Math.sin(elapsed * 1.7) * 0.1;
          armL.rotation.x = damp(armL.rotation.x, targetArmX + (pose === 'wave' ? Math.sin(elapsed * 6) * 0.2 : 0), 7, dt);
          armR.rotation.x = damp(armR.rotation.x, pose === 'wave' ? -0.45 : targetArmX, 7, dt);
          armL.rotation.z = damp(armL.rotation.z, pose === 'wave' ? 0.35 + Math.sin(elapsed * 7) * 0.25 : 0.08, 7, dt);
          const jerk = Math.sin(elapsed * 11.3) > 0.93 ? -0.34 : 0.24;
          headGroup.rotation.z = damp(headGroup.rotation.z, jerk + Math.sin(elapsed * 1.4) * 0.08, 12, dt);
          headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(elapsed * 0.9) * 0.14, 6, dt);
          mouth.scale.y = damp(mouth.scale.y, talking ? 1.0 + Math.abs(Math.sin(elapsed * 12)) * 1.6 : expr === 'angry' ? 1.6 : 1.0, 14, dt);
          const sc = Math.max(0.6, 0.95 - hover * 0.45);
          contactShadow.scale.set(sc, sc, 1);
        }
      };
    }

    function buildZombie() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.0, 1.0);
      const matSkin = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#5f784c', ['rgba(40,48,30,0.58)', 'rgba(88,20,20,0.36)', 'rgba(30,24,18,0.5)'], maxAniso, 9301, { blotchCount: 44, stripes: 'skin' }), roughness: 0.78 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0x3f5233, roughness: 0.86 });
      const matShirt = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#6a6c60', ['rgba(42,36,28,0.55)', 'rgba(92,16,16,0.52)'], maxAniso, 9311, { blotchCount: 40, dripColor: 'rgba(82,12,12,0.48)', stripes: 'cloth' }), roughness: 0.92 });
      const matPants = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#323638', ['rgba(52,38,24,0.55)', 'rgba(72,14,14,0.32)'], maxAniso, 9323, { blotchCount: 36, bottomMud: true, stripes: 'cloth' }), roughness: 0.92 });
      const matHair = new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.9 });
      const matMilky = new THREE.MeshStandardMaterial({ color: 0xdadccb, roughness: 0.25 });
      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.06, 0); root.add(hipsGroup);
      addBox(hipsGroup, 0.88, 0.28, 0.50, matPants, 0, 0.02, 0, 0.04);
      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.14, 0); hipsGroup.add(spineGroup);
      addBox(spineGroup, 0.98, 0.90, 0.56, matShirt, 0, 0.45, 0, 0.06);
      addBox(spineGroup, 0.36, 0.28, 0.04, matBloodDark, 0.08, 0.50, 0.275, 0.015);
      addBox(spineGroup, 0.24, 0.05, 0.045, matBone, 0.08, 0.55, 0.285, 0.01);
      addBox(spineGroup, 0.24, 0.05, 0.045, matBone, 0.08, 0.45, 0.285, 0.01);
      addBox(spineGroup, 0.26, 0.14, 0.06, matShirt, -0.30, -0.02, 0.26, 0.015);
      addBox(spineGroup, 0.22, 0.16, 0.06, matShirt, 0.24, -0.03, 0.26, 0.015);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.96, 0.06); spineGroup.add(headGroup);
      addBox(headGroup, 0.92, 0.90, 0.88, matSkin, 0, 0.45, 0, 0.07);
      addBox(headGroup, 0.86, 0.16, 0.78, matHair, -0.04, 0.88, -0.06, 0.03);
      addBox(headGroup, 0.34, 0.22, 0.24, matHair, 0.28, 0.72, -0.34, 0.02);
      addBox(headGroup, 0.22, 0.18, 0.05, matVoidBlack, -0.19, 0.50, 0.43, 0.02);
      addBox(headGroup, 0.14, 0.12, 0.05, matMilky, -0.19, 0.50, 0.45, 0.02);
      addBox(headGroup, 0.20, 0.16, 0.05, matVoidBlack, 0.20, 0.47, 0.43, 0.02);
      addBox(headGroup, 0.09, 0.09, 0.05, matGlowYellow, 0.20, 0.47, 0.455, 0.01);
      const jaw = new THREE.Group(); jaw.position.set(0, 0.22, 0.38); headGroup.add(jaw);
      addBox(jaw, 0.42, 0.18, 0.12, matVoidBlack, 0, -0.02, 0.04, 0.02);
      addBox(jaw, 0.06, 0.06, 0.04, matBone, -0.12, 0.04, 0.10, 0.01);
      addBox(jaw, 0.06, 0.06, 0.04, matBone, 0.02, 0.04, 0.10, 0.01);
      addBox(jaw, 0.06, 0.06, 0.04, matBone, 0.14, -0.06, 0.10, 0.01);
      addBox(jaw, 0.14, 0.14, 0.04, matBloodFresh, -0.15, -0.10, 0.10, 0.01);
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 0.64, 0.78, 0.02); spineGroup.add(sg);
        addBox(sg, 0.32, 0.36, 0.34, matShirt, 0, -0.14, 0, 0.04);
        addBox(sg, 0.27, 0.42, 0.28, matSkin, 0, -0.46, 0, 0.035);
        addBox(sg, 0.25, 0.22, 0.24, side === 1 ? matBloodDark : matSkinDark, 0, -0.74, 0, 0.03);
        return sg;
      };
      const armL = buildArm(1), armR = buildArm(-1);
      const buildLeg = (side) => {
        const hj = new THREE.Group(); hj.position.set(side * 0.23, -0.02, 0); hipsGroup.add(hj);
        addBox(hj, 0.38, side === -1 ? 0.48 : 0.78, 0.40, matPants, 0, side === -1 ? -0.24 : -0.39, 0, 0.035);
        if (side === -1) addBox(hj, 0.30, 0.34, 0.32, matSkin, 0, -0.62, 0, 0.03);
        addBox(hj, 0.34, 0.18, 0.48, matSkinDark, 0, -0.95, 0.05, 0.025);
        return hj;
      };
      const legL = buildLeg(1), legR = buildLeg(-1);
      return {
        id: 'zombie', root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          const t = elapsed;
          let bob = Math.sin(t * 2.2) * 0.025, sway = Math.sin(t * 1.4) * 0.06, lLeg = 0, rLeg = 0;
          if (pose === 'walk') { const w = t * 3.8; lLeg = Math.sin(w) * 0.48; rLeg = -Math.sin(w) * 0.32; bob = Math.abs(Math.sin(w)) * 0.07; sway = Math.sin(w) * 0.12; }
          hipsGroup.position.y = damp(hipsGroup.position.y, 1.06 + bob, 9, dt);
          spineGroup.rotation.x = damp(spineGroup.rotation.x, pose === 'walk' ? 0.24 : 0.14, 7, dt);
          spineGroup.rotation.z = damp(spineGroup.rotation.z, sway, 7, dt);
          legL.rotation.x = damp(legL.rotation.x, lLeg, 10, dt); legR.rotation.x = damp(legR.rotation.x, rLeg, 10, dt);
          armL.rotation.x = damp(armL.rotation.x, pose === 'wave' ? -2.0 + Math.sin(t * 9) * 0.45 : -1.35 + Math.sin(t * 2.6) * 0.12, 8, dt);
          armR.rotation.x = damp(armR.rotation.x, -1.18 + Math.cos(t * 2.1) * 0.14, 8, dt);
          headGroup.rotation.z = damp(headGroup.rotation.z, -0.14 + Math.sin(t * 1.8) * 0.08, 7, dt);
          headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 0.9) * 0.22, 6, dt);
          jaw.rotation.x = damp(jaw.rotation.x, talking ? 0.25 + Math.abs(Math.sin(t * 14)) * 0.32 : expr === 'angry' ? 0.35 : 0.14, 14, dt);
        }
      };
    }

    function buildSuster() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.3, 1.45);
      const matScrub = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#c5c3b6', ['rgba(58,48,36,0.52)', 'rgba(104,16,16,0.55)'], maxAniso, 9403, { blotchCount: 46, bottomMud: true, dripColor: 'rgba(92,14,14,0.45)', stripes: 'cloth' }), roughness: 0.92 });
      const matSkin = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#afb5b2', ['rgba(58,52,54,0.48)', 'rgba(98,20,20,0.34)'], maxAniso, 9419, { blotchCount: 28, stripes: 'skin' }), roughness: 0.72 });
      const matHair = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#161313', ['rgba(32,26,24,0.6)'], maxAniso, 9431, { stripes: 'fur' }), roughness: 0.8 });
      const crawlPivot = new THREE.Group(); root.add(crawlPivot);
      const skirtRear = addBox(crawlPivot, 0.92, 0.42, 0.96, matScrub, 0, 0.21, -0.58, 0.08, 0.08, 0, 0);
      addBox(skirtRear, 0.28, 0.22, 0.62, matSkin, -0.26, -0.06, -0.56, 0.04, 0, 0.14, 0);
      addBox(skirtRear, 0.28, 0.22, 0.56, matSkin, 0.24, -0.06, -0.50, 0.04, 0, -0.18, 0);
      addBox(skirtRear, 0.24, 0.20, 0.28, matBloodDark, -0.32, -0.05, -0.88, 0.03);
      addBox(skirtRear, 0.24, 0.20, 0.26, matBloodDark, 0.30, -0.05, -0.78, 0.03);
      const torsoGroup = new THREE.Group(); torsoGroup.position.set(0, 0.42, -0.04); crawlPivot.add(torsoGroup);
      addBox(torsoGroup, 0.86, 0.76, 0.48, matScrub, 0, 0.38, 0.08, 0.06, 0.24, 0, 0);
      addBox(torsoGroup, 0.08, 0.24, 0.04, matBloodFresh, 0.04, 0.46, 0.33, 0.01, 0.24, 0, 0);
      addBox(torsoGroup, 0.24, 0.08, 0.04, matBloodFresh, 0.04, 0.46, 0.33, 0.01, 0.24, 0, 0);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.78, 0.20); torsoGroup.add(headGroup);
      addBox(headGroup, 0.82, 0.80, 0.76, matSkin, 0, 0.40, 0, 0.08);
      addBox(headGroup, 0.90, 0.20, 0.84, matHair, 0, 0.74, -0.04, 0.04);
      addBox(headGroup, 0.88, 0.95, 0.22, matHair, 0, 0.22, -0.34, 0.04);
      addBox(headGroup, 0.14, 0.66, 0.16, matHair, -0.36, 0.30, 0.30, 0.02, 0, 0, 0.12);
      addBox(headGroup, 0.14, 0.62, 0.16, matHair, 0.36, 0.32, 0.30, 0.02, 0, 0, -0.10);
      const cap = new THREE.Group(); cap.position.set(0.08, 0.86, -0.04); cap.rotation.z = -0.16; headGroup.add(cap);
      addBox(cap, 0.62, 0.24, 0.26, matScrub, 0, 0.08, 0, 0.03);
      addBox(cap, 0.06, 0.14, 0.04, matBloodFresh, 0, 0.09, 0.14, 0.006);
      addBox(cap, 0.14, 0.06, 0.04, matBloodFresh, 0, 0.09, 0.14, 0.006);
      addBox(headGroup, 0.22, 0.20, 0.05, matVoidBlack, -0.17, 0.42, 0.37, 0.02);
      addBox(headGroup, 0.22, 0.20, 0.05, matVoidBlack, 0.17, 0.42, 0.37, 0.02);
      addBox(headGroup, 0.07, 0.06, 0.04, matGlowRed, -0.17, 0.42, 0.395, 0.01);
      addBox(headGroup, 0.07, 0.06, 0.04, matGlowRed, 0.17, 0.42, 0.395, 0.01);
      const mouth = addBox(headGroup, 0.26, 0.09, 0.05, matVoidBlack, 0, 0.19, 0.37, 0.015);
      addBox(headGroup, 0.06, 0.18, 0.04, matBloodFresh, 0.12, 0.10, 0.38, 0.01);
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 0.54, 0.64, 0.18); torsoGroup.add(sg);
        addBox(sg, 0.24, 0.56, 0.24, matScrub, 0, -0.26, 0, 0.035);
        addBox(sg, 0.20, 0.46, 0.20, matSkin, 0, -0.68, 0, 0.03);
        addBox(sg, 0.22, 0.12, 0.28, matBloodDark, 0, -0.92, 0.06, 0.025);
        return sg;
      };
      const armL = buildArm(1), armR = buildArm(-1);
      return {
        id: 'suster', root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          if (pose === 'walk') {
            const c = elapsed * 4.2, pull = Math.max(0, Math.sin(c));
            crawlPivot.position.z = damp(crawlPivot.position.z, pull * 0.24, 9, dt);
            crawlPivot.rotation.z = damp(crawlPivot.rotation.z, Math.sin(c) * 0.06, 8, dt);
            armL.rotation.x = damp(armL.rotation.x, -1.25 + Math.sin(c) * 0.55, 10, dt);
            armR.rotation.x = damp(armR.rotation.x, -1.25 - Math.sin(c) * 0.55, 10, dt);
          } else if (pose === 'wave') {
            crawlPivot.position.z = damp(crawlPivot.position.z, 0, 6, dt);
            armL.rotation.x = damp(armL.rotation.x, -2.05, 8, dt);
            armL.rotation.z = damp(armL.rotation.z, 0.25 + Math.sin(elapsed * 7.5) * 0.28, 10, dt);
            armR.rotation.x = damp(armR.rotation.x, -0.65, 7, dt);
          } else {
            crawlPivot.position.z = damp(crawlPivot.position.z, 0, 6, dt);
            crawlPivot.rotation.z = damp(crawlPivot.rotation.z, Math.sin(elapsed * 1.4) * 0.03, 6, dt);
            armL.rotation.x = damp(armL.rotation.x, -0.82 + Math.sin(elapsed * 1.8) * 0.08, 6, dt);
            armL.rotation.z = damp(armL.rotation.z, 0.08, 6, dt);
            armR.rotation.x = damp(armR.rotation.x, -0.78 + Math.cos(elapsed * 1.6) * 0.08, 6, dt);
          }
          torsoGroup.rotation.x = damp(torsoGroup.rotation.x, 0.16 + Math.sin(elapsed * 2.2) * 0.03, 6, dt);
          headGroup.rotation.x = damp(headGroup.rotation.x, -0.26, 6, dt);
          headGroup.rotation.z = damp(headGroup.rotation.z, -0.22 + (Math.sin(elapsed * 9.5) > 0.9 ? 0.34 : 0), 12, dt);
          mouth.scale.y = damp(mouth.scale.y, talking ? 1.0 + Math.abs(Math.sin(elapsed * 12)) * 1.5 : expr === 'angry' ? 1.5 : 1.0, 14, dt);
        }
      };
    }

    function buildAlien() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(0.92, 0.92);
      const matSkin = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#5d6e58', ['rgba(36,44,32,0.52)', 'rgba(84,104,70,0.42)', 'rgba(28,32,26,0.48)'], maxAniso, 9511, { blotchCount: 44, stripes: 'skin' }), roughness: 0.42, metalness: 0.14 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0x3b4837, roughness: 0.56 });
      const matAlienEye = new THREE.MeshStandardMaterial({ color: 0x050906, emissive: 0x0e2a0a, emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.35 });
      const bodyPivot = new THREE.Group(); root.add(bodyPivot);
      const buildLeg = (side) => {
        const hj = new THREE.Group(); hj.position.set(side * 0.21, 1.18, 0); bodyPivot.add(hj);
        addBox(hj, 0.24, 0.62, 0.26, matSkin, 0, -0.31, 0, 0.05);
        addBox(hj, 0.19, 0.52, 0.21, matSkinDark, 0, -0.84, 0, 0.04);
        addBox(hj, 0.28, 0.10, 0.46, matSkinDark, 0, -1.13, 0.08, 0.03);
        return hj;
      };
      const legL = buildLeg(1), legR = buildLeg(-1);
      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 1.16, 0); bodyPivot.add(spineGroup);
      addBox(spineGroup, 0.62, 0.88, 0.38, matSkin, 0, 0.44, 0, 0.09);
      addBox(spineGroup, 0.07, 0.14, 0.03, matGlowGreen, -0.14, 0.62, 0.19, 0.01);
      addBox(spineGroup, 0.07, 0.14, 0.03, matGlowGreen, 0.14, 0.62, 0.19, 0.01);
      addBox(spineGroup, 0.10, 0.08, 0.03, matGlowGreen, 0, 0.44, 0.19, 0.01);
      addBox(spineGroup, 0.22, 0.28, 0.22, matSkinDark, 0, 0.96, 0.02, 0.04);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 1.06, 0.04); spineGroup.add(headGroup);
      addBox(headGroup, 0.84, 0.82, 0.86, matSkin, 0, 0.44, 0.02, 0.18);
      addBox(headGroup, 1.06, 0.68, 1.06, matSkin, 0, 0.68, -0.18, 0.24, -0.22, 0, 0);
      addBox(headGroup, 0.34, 0.42, 0.12, matAlienEye, -0.25, 0.44, 0.43, 0.06, 0, -0.18, -0.22);
      addBox(headGroup, 0.34, 0.42, 0.12, matAlienEye, 0.25, 0.44, 0.43, 0.06, 0, 0.18, 0.22);
      addBox(headGroup, 0.075, 0.075, 0.04, matGlowGreen, -0.22, 0.48, 0.495, 0.02);
      addBox(headGroup, 0.075, 0.075, 0.04, matGlowGreen, 0.22, 0.48, 0.495, 0.02);
      addBox(headGroup, 0.035, 0.06, 0.04, matVoidBlack, -0.05, 0.25, 0.45, 0.01);
      addBox(headGroup, 0.035, 0.06, 0.04, matVoidBlack, 0.05, 0.25, 0.45, 0.01);
      const mouth = addBox(headGroup, 0.26, 0.045, 0.05, matVoidBlack, 0, 0.12, 0.44, 0.01);
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 0.44, 0.80, 0); spineGroup.add(sg);
        addBox(sg, 0.18, 0.62, 0.20, matSkin, 0, -0.30, 0, 0.04);
        addBox(sg, 0.15, 0.62, 0.17, matSkinDark, 0, -0.88, 0, 0.035);
        for (let f = -1; f <= 1; f++) addBox(sg, 0.045, 0.22, 0.05, matSkin, f * 0.055, -1.25, 0.02, 0.012);
        return sg;
      };
      const armL = buildArm(1), armR = buildArm(-1);
      return {
        id: 'alien', root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          const hover = pose === 'walk' ? 0 : 0.08 + Math.sin(elapsed * 2.1) * 0.06;
          bodyPivot.position.y = damp(bodyPivot.position.y, hover, 6, dt);
          if (pose === 'walk') {
            const w = elapsed * 4.5;
            legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.56, 9, dt); legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.56, 9, dt);
            armL.rotation.x = damp(armL.rotation.x, -Math.sin(w) * 0.35 - 0.15, 8, dt); armR.rotation.x = damp(armR.rotation.x, Math.sin(w) * 0.35 - 0.15, 8, dt);
            armL.rotation.z = damp(armL.rotation.z, 0.12, 8, dt);
          } else if (pose === 'wave') {
            legL.rotation.x = damp(legL.rotation.x, 0, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
            armL.rotation.x = damp(armL.rotation.x, -1.65, 8, dt); armL.rotation.z = damp(armL.rotation.z, 0.42 + Math.sin(elapsed * 5.2) * 0.25, 8, dt);
            armR.rotation.x = damp(armR.rotation.x, 0, 8, dt);
          } else {
            legL.rotation.x = damp(legL.rotation.x, 0, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
            armL.rotation.x = damp(armL.rotation.x, -0.06 + Math.sin(elapsed * 1.4) * 0.05, 6, dt); armL.rotation.z = damp(armL.rotation.z, 0.08, 6, dt);
            armR.rotation.x = damp(armR.rotation.x, -0.06 - Math.sin(elapsed * 1.4) * 0.05, 6, dt); armR.rotation.z = damp(armR.rotation.z, -0.08, 6, dt);
          }
          headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(elapsed * 1.0) * 0.16, 6, dt);
          headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(elapsed * 1.7) * 0.22, 6, dt);
          mouth.scale.y = damp(mouth.scale.y, talking ? 1.0 + Math.abs(Math.sin(elapsed * 15)) * 2.2 : expr === 'surprised' ? 2.4 : 1.0, 14, dt);
        }
      };
    }

    function buildAnjing() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.18, 1.45);
      const matFur = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#322923', ['rgba(78,42,36,0.48)', 'rgba(18,16,14,0.65)', 'rgba(96,22,22,0.34)'], maxAniso, 9601, { blotchCount: 44, stripes: 'fur' }), roughness: 0.94 });
      const matFurDark = new THREE.MeshStandardMaterial({ color: 0x1d1714, roughness: 0.96 });
      const matSore = new THREE.MeshStandardMaterial({ color: 0x6b2824, roughness: 0.72 });
      const matFoam = new THREE.MeshStandardMaterial({ color: 0xe9eae2, roughness: 0.45 });
      const bodyPivot = new THREE.Group(); bodyPivot.position.set(0, 0.78, 0); root.add(bodyPivot);
      addBox(bodyPivot, 0.62, 0.56, 0.78, matFur, 0, 0.08, 0.24, 0.08);
      addBox(bodyPivot, 0.48, 0.42, 0.64, matFurDark, 0, 0.02, -0.34, 0.07);
      for (let r = 0; r < 3; r++) addBox(bodyPivot, 0.67, 0.055, 0.07, matFurDark, 0, 0.12 - r * 0.02, 0.04 + r * 0.16, 0.015);
      addBox(bodyPivot, 0.08, 0.16, 0.22, matSore, 0.30, 0.14, -0.18, 0.02);
      for (let s = 0; s < 5; s++) addBox(bodyPivot, 0.12, 0.18, 0.14, matFurDark, 0, 0.40 - s * 0.02, 0.42 - s * 0.22, 0.02);
      const tail = addBox(bodyPivot, 0.11, 0.11, 0.56, matFurDark, 0, 0.16, -0.82, 0.03, 0.36, 0, 0);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.22, 0.72); bodyPivot.add(headGroup);
      addBox(headGroup, 0.56, 0.50, 0.52, matFur, 0, 0.12, 0.12, 0.07);
      addBox(headGroup, 0.36, 0.22, 0.46, matFurDark, 0, 0.08, 0.52, 0.04);
      addBox(headGroup, 0.14, 0.10, 0.08, matVoidBlack, 0, 0.14, 0.75, 0.02);
      addBox(headGroup, 0.05, 0.11, 0.05, matBone, -0.11, -0.05, 0.68, 0.01);
      addBox(headGroup, 0.05, 0.11, 0.05, matBone, 0.11, -0.05, 0.68, 0.01);
      addBox(headGroup, 0.12, 0.09, 0.05, matGlowAmber, -0.16, 0.24, 0.38, 0.015);
      addBox(headGroup, 0.12, 0.09, 0.05, matGlowAmber, 0.16, 0.24, 0.38, 0.015);
      addBox(headGroup, 0.14, 0.28, 0.12, matFurDark, -0.22, 0.44, 0.08, 0.02, 0.12, 0, 0.26);
      addBox(headGroup, 0.14, 0.22, 0.12, matSore, 0.23, 0.40, 0.08, 0.02, 0.22, 0, -0.45);
      const jaw = new THREE.Group(); jaw.position.set(0, -0.04, 0.30); headGroup.add(jaw);
      addBox(jaw, 0.32, 0.11, 0.42, matBloodDark, 0, -0.04, 0.20, 0.025);
      addBox(jaw, 0.12, 0.08, 0.22, matBloodFresh, 0, 0.02, 0.28, 0.02);
      addBox(jaw, 0.11, 0.08, 0.10, matFoam, -0.15, 0.0, 0.36, 0.03);
      addBox(jaw, 0.10, 0.13, 0.09, matFoam, 0.14, -0.05, 0.34, 0.03);
      addBox(jaw, 0.08, 0.16, 0.08, matFoam, -0.06, -0.10, 0.38, 0.025);
      const buildLeg = (sx, sz) => {
        const lj = new THREE.Group(); lj.position.set(sx * 0.26, -0.10, sz); bodyPivot.add(lj);
        addBox(lj, 0.18, 0.58, 0.20, matFur, 0, -0.29, 0, 0.035);
        addBox(lj, 0.22, 0.12, 0.28, matFurDark, 0, -0.62, 0.04, 0.03);
        return lj;
      };
      const fl = buildLeg(1, 0.46), fr = buildLeg(-1, 0.46), bl = buildLeg(1, -0.46), br = buildLeg(-1, -0.46);
      return {
        id: 'anjing', root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          const t = elapsed;
          if (pose === 'walk') {
            const g = t * 8.2;
            fl.rotation.x = damp(fl.rotation.x, Math.sin(g) * 0.62, 12, dt); br.rotation.x = damp(br.rotation.x, Math.sin(g) * 0.62, 12, dt);
            fr.rotation.x = damp(fr.rotation.x, -Math.sin(g) * 0.62, 12, dt); bl.rotation.x = damp(bl.rotation.x, -Math.sin(g) * 0.62, 12, dt);
            bodyPivot.position.y = damp(bodyPivot.position.y, 0.78 + Math.abs(Math.sin(g)) * 0.08, 12, dt);
            bodyPivot.rotation.x = damp(bodyPivot.rotation.x, Math.cos(g) * 0.08, 10, dt);
          } else if (pose === 'wave') {
            fl.rotation.x = damp(fl.rotation.x, -1.1 + Math.sin(t * 10) * 0.35, 12, dt);
            fr.rotation.x = damp(fr.rotation.x, -0.6, 10, dt); bl.rotation.x = damp(bl.rotation.x, 0.25, 10, dt); br.rotation.x = damp(br.rotation.x, 0.25, 10, dt);
            bodyPivot.rotation.x = damp(bodyPivot.rotation.x, -0.26, 8, dt); bodyPivot.position.y = damp(bodyPivot.position.y, 0.86, 8, dt);
          } else {
            fl.rotation.x = damp(fl.rotation.x, 0, 8, dt); fr.rotation.x = damp(fr.rotation.x, 0, 8, dt);
            bl.rotation.x = damp(bl.rotation.x, 0, 8, dt); br.rotation.x = damp(br.rotation.x, 0, 8, dt);
            bodyPivot.position.y = damp(bodyPivot.position.y, 0.78 + Math.sin(t * 5.2) * 0.02, 8, dt);
            bodyPivot.rotation.x = damp(bodyPivot.rotation.x, 0.04, 8, dt);
          }
          const pant = Math.sin(t * (talking ? 16 : 9)) * 0.16;
          jaw.rotation.x = damp(jaw.rotation.x, (expr === 'angry' ? 0.44 : 0.28) + Math.abs(pant), 14, dt);
          headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 11) * 0.05, 10, dt);
          headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 1.9) * 0.18, 6, dt);
          tail.rotation.y = Math.sin(t * 9.5) * 0.28;
        }
      };
    }

    function buildKingKong() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(2.0, 1.75);
      const matFur = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#26201c', ['rgba(12,10,8,0.68)', 'rgba(66,46,32,0.48)', 'rgba(84,18,18,0.22)'], maxAniso, 9703, { blotchCount: 52, bottomMud: true, stripes: 'fur' }), roughness: 0.94 });
      const matFurDark = new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.96 });
      const matChest = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#3e3530', ['rgba(20,16,14,0.52)', 'rgba(98,20,20,0.34)'], maxAniso, 9719, { blotchCount: 30, stripes: 'skin' }), roughness: 0.84 });
      const matScar = new THREE.MeshStandardMaterial({ color: 0x802320, roughness: 0.65 });
      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.02, 0); root.add(hipsGroup);
      const buildLeg = (side) => {
        const lj = new THREE.Group(); lj.position.set(side * 0.56, -0.10, -0.04); hipsGroup.add(lj);
        addBox(lj, 0.64, 0.72, 0.66, matFur, 0, -0.36, 0, 0.11);
        addBox(lj, 0.70, 0.24, 0.86, matFurDark, 0, -0.80, 0.12, 0.06);
        return lj;
      };
      const legL = buildLeg(1), legR = buildLeg(-1);
      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.08, -0.06); hipsGroup.add(spineGroup);
      addBox(spineGroup, 1.98, 1.62, 1.18, matFur, 0, 0.84, 0.08, 0.22);
      addBox(spineGroup, 2.26, 0.72, 1.16, matFurDark, 0, 1.48, 0.02, 0.22);
      addBox(spineGroup, 1.24, 0.98, 0.16, matChest, 0, 0.86, 0.62, 0.09);
      addBox(spineGroup, 0.10, 0.88, 0.05, matScar, 0.12, 0.86, 0.71, 0.02, 0, 0, -0.52);
      addBox(spineGroup, 0.08, 0.44, 0.05, matScar, -0.22, 0.96, 0.71, 0.02, 0, 0, 0.42);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 1.68, 0.34); spineGroup.add(headGroup);
      addBox(headGroup, 1.18, 1.06, 1.06, matFur, 0, 0.46, 0, 0.16);
      addBox(headGroup, 0.94, 0.34, 0.86, matFurDark, 0, 0.98, -0.08, 0.14);
      addBox(headGroup, 1.06, 0.24, 0.30, matFurDark, 0, 0.68, 0.48, 0.05);
      addBox(headGroup, 0.07, 0.48, 0.05, matScar, 0.26, 0.56, 0.54, 0.01, 0, 0, -0.22);
      addBox(headGroup, 0.18, 0.13, 0.06, matGlowAmber, -0.26, 0.54, 0.53, 0.02);
      addBox(headGroup, 0.18, 0.13, 0.06, matGlowAmber, 0.26, 0.54, 0.53, 0.02);
      addBox(headGroup, 0.76, 0.30, 0.34, matChest, 0, 0.30, 0.48, 0.07);
      addBox(headGroup, 0.14, 0.09, 0.06, matVoidBlack, -0.14, 0.35, 0.64, 0.02);
      addBox(headGroup, 0.14, 0.09, 0.06, matVoidBlack, 0.14, 0.35, 0.64, 0.02);
      const jaw = new THREE.Group(); jaw.position.set(0, 0.14, 0.40); headGroup.add(jaw);
      addBox(jaw, 0.74, 0.34, 0.34, matBloodDark, 0, -0.08, 0.14, 0.05);
      addBox(jaw, 0.10, 0.24, 0.10, matBone, -0.24, 0.06, 0.28, 0.02);
      addBox(jaw, 0.10, 0.24, 0.10, matBone, 0.24, 0.06, 0.28, 0.02);
      addBox(jaw, 0.08, 0.16, 0.08, matBone, -0.22, -0.14, 0.28, 0.02);
      addBox(jaw, 0.08, 0.16, 0.08, matBone, 0.22, -0.14, 0.28, 0.02);
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 1.24, 1.38, 0.06); spineGroup.add(sg);
        addBox(sg, 0.68, 1.05, 0.70, matFur, 0, -0.44, 0, 0.12);
        const eg = new THREE.Group(); eg.position.set(0, -0.92, 0.04); sg.add(eg);
        addBox(eg, 0.76, 1.02, 0.78, matFurDark, 0, -0.44, 0, 0.12);
        addBox(eg, 0.80, 0.56, 0.78, matChest, 0, -1.06, 0.04, 0.11);
        return { sg, eg };
      };
      const armL = buildArm(1), armR = buildArm(-1);
      return {
        id: 'kingkong', root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          const t = elapsed;
          if (pose === 'wave') {
            const beat = t * 9.5;
            spineGroup.rotation.x = damp(spineGroup.rotation.x, -0.12, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -1.15, 10, dt); armR.sg.rotation.x = damp(armR.sg.rotation.x, -1.15, 10, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, -0.58 + Math.sin(beat) * 0.25, 14, dt);
            armR.sg.rotation.z = damp(armR.sg.rotation.z, 0.58 + Math.sin(beat) * 0.25, 14, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.85, 12, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.85, 12, dt);
            jaw.rotation.x = damp(jaw.rotation.x, 0.45 + Math.abs(Math.sin(t * 7)) * 0.16, 12, dt);
          } else if (pose === 'walk') {
            const w = t * 3.4;
            hipsGroup.position.y = damp(hipsGroup.position.y, 1.02 + Math.abs(Math.sin(w)) * 0.10, 10, dt);
            legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.44, 10, dt); legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.44, 10, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.24, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.09, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.25 - Math.sin(w) * 0.45, 9, dt); armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.25 + Math.sin(w) * 0.45, 9, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.14, 9, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.14, 9, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.12, 9, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.12, 9, dt);
            jaw.rotation.x = damp(jaw.rotation.x, talking ? 0.38 : expr === 'angry' ? 0.42 : 0.18, 12, dt);
          } else {
            hipsGroup.position.y = damp(hipsGroup.position.y, 1.02 + Math.sin(t * 2.0) * 0.035, 8, dt);
            legL.rotation.x = damp(legL.rotation.x, 0, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.16 + Math.sin(t * 1.9) * 0.04, 6, dt);
            spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(t * 1.2) * 0.04, 6, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.18 + Math.sin(t * 1.6) * 0.06, 6, dt);
            armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.18 - Math.sin(t * 1.6) * 0.06, 6, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.18, 6, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.18, 6, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.12, 6, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.12, 6, dt);
            jaw.rotation.x = damp(jaw.rotation.x, talking ? 0.25 + Math.abs(Math.sin(t * 11)) * 0.32 : expr === 'angry' ? 0.42 : 0.12, 12, dt);
          }
          headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 0.9) * 0.18, 6, dt);
          headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 1.5) * 0.05, 6, dt);
        }
      };
    }

    function buildTuyul() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(0.68, 0.68);
      const matSkin = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#b8c3b1', ['rgba(94,104,88,0.34)', 'rgba(66,76,62,0.28)'], maxAniso, 9801, { blotchCount: 28, stripes: 'skin' }), roughness: 0.72 });
      const matSkinDark = new THREE.MeshStandardMaterial({ color: 0x8e9987, roughness: 0.78 });
      const matDiaper = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#dad3c2', ['rgba(108,96,76,0.32)', 'rgba(78,70,56,0.24)'], maxAniso, 9811, { blotchCount: 26, stripes: 'cloth' }), roughness: 0.9 });
      const matDiaperBand = new THREE.MeshStandardMaterial({ color: 0x8a8373, roughness: 0.92 });
      const matEyeWhite = new THREE.MeshStandardMaterial({ color: 0xd9e0d5, roughness: 0.35 });
      const matHair = new THREE.MeshStandardMaterial({ color: 0x202220, roughness: 0.95 });
      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 0.46, 0); root.add(hipsGroup);
      const buildLeg = (side) => {
        const lj = new THREE.Group(); lj.position.set(side * 0.16, 0.0, 0); hipsGroup.add(lj);
        addBox(lj, 0.22, 0.22, 0.22, matSkin, 0, -0.11, 0, 0.06);
        addBox(lj, 0.19, 0.18, 0.19, matSkinDark, 0, -0.29, 0.01, 0.05);
        addBox(lj, 0.21, 0.10, 0.30, matSkin, 0, -0.41, 0.06, 0.04);
        return lj;
      };
      const legL = buildLeg(1), legR = buildLeg(-1);
      addBox(hipsGroup, 0.56, 0.24, 0.44, matDiaper, 0, 0.06, 0, 0.07);
      addBox(hipsGroup, 0.58, 0.06, 0.46, matDiaperBand, 0, 0.16, 0, 0.02);
      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.16, 0); hipsGroup.add(spineGroup);
      addBox(spineGroup, 0.52, 0.46, 0.38, matSkin, 0, 0.21, 0.02, 0.09);
      addBox(spineGroup, 0.42, 0.24, 0.16, matSkin, 0, 0.14, 0.18, 0.06);
      addBox(spineGroup, 0.07, 0.06, 0.04, matSkinDark, 0, 0.12, 0.26, 0.015);
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 0.33, 0.34, 0.02); spineGroup.add(sg);
        addBox(sg, 0.16, 0.24, 0.16, matSkin, 0, -0.10, 0, 0.05);
        const eg = new THREE.Group(); eg.position.set(0, -0.22, 0); sg.add(eg);
        addBox(eg, 0.14, 0.20, 0.14, matSkinDark, 0, -0.09, 0.01, 0.045);
        addBox(eg, 0.15, 0.12, 0.15, matSkin, 0, -0.21, 0.02, 0.04);
        return { sg, eg };
      };
      const armL = buildArm(1), armR = buildArm(-1);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 0.42, 0.02); spineGroup.add(headGroup);
      addBox(headGroup, 0.80, 0.76, 0.76, matSkin, 0, 0.38, 0, 0.16);
      addBox(headGroup, 0.10, 0.20, 0.14, matSkinDark, -0.43, 0.34, 0, 0.03, 0, 0, 0.28);
      addBox(headGroup, 0.10, 0.20, 0.14, matSkinDark, 0.43, 0.34, 0, 0.03, 0, 0, -0.28);
      addBox(headGroup, 0.06, 0.14, 0.06, matHair, -0.05, 0.79, 0.04, 0.02, 0, 0, 0.22);
      addBox(headGroup, 0.05, 0.11, 0.05, matHair, 0.06, 0.78, -0.02, 0.02, 0, 0, -0.28);
      [-0.19, 0.19].forEach((ex) => {
        addBox(headGroup, 0.25, 0.24, 0.06, matVoidBlack, ex, 0.39, 0.36, 0.03);
        addBox(headGroup, 0.19, 0.19, 0.05, matEyeWhite, ex, 0.39, 0.38, 0.025);
        addBox(headGroup, 0.13, 0.13, 0.05, matVoidBlack, ex, 0.38, 0.395, 0.02);
        addBox(headGroup, 0.05, 0.05, 0.04, matGlowYellow, ex, 0.39, 0.415, 0.01);
      });
      addBox(headGroup, 0.09, 0.06, 0.05, matSkinDark, 0, 0.27, 0.38, 0.02);
      const mouth = addBox(headGroup, 0.34, 0.11, 0.06, matVoidBlack, 0, 0.16, 0.36, 0.02);
      addBox(headGroup, 0.055, 0.075, 0.04, matBone, -0.10, 0.18, 0.39, 0.01);
      addBox(headGroup, 0.055, 0.075, 0.04, matBone, 0.10, 0.18, 0.39, 0.01);
      return {
        root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          const t = elapsed;
          if (pose === 'walk') {
            const w = t * 8.2;
            hipsGroup.position.y = damp(hipsGroup.position.y, 0.46 + Math.abs(Math.sin(w)) * 0.09, 12, dt);
            legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.68, 14, dt); legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.68, 14, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.26, 10, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.12, 10, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.65 - Math.sin(w) * 0.45, 12, dt); armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.65 + Math.sin(w) * 0.45, 12, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.35, 10, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.35, 10, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.45, 10, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.45, 10, dt);
          } else if (pose === 'wave') {
            const g = t * 7.5;
            hipsGroup.position.y = damp(hipsGroup.position.y, 0.44 + Math.abs(Math.sin(g)) * 0.06, 10, dt);
            legL.rotation.x = damp(legL.rotation.x, -0.18, 10, dt); legR.rotation.x = damp(legR.rotation.x, 0.18, 10, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.16, 10, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(g) * 0.14, 10, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -1.55 + Math.sin(g) * 0.28, 12, dt); armR.sg.rotation.x = damp(armR.sg.rotation.x, -1.55 - Math.sin(g) * 0.28, 12, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.28, 10, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.28, 10, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.32, 10, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.32, 10, dt);
          } else {
            hipsGroup.position.y = damp(hipsGroup.position.y, 0.45 + Math.sin(t * 2.8) * 0.025, 8, dt);
            legL.rotation.x = damp(legL.rotation.x, -0.08, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0.08, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.14 + Math.sin(t * 2.2) * 0.04, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(t * 1.9) * 0.05, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.38 + Math.sin(t * 2.5) * 0.08, 8, dt); armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.38 - Math.sin(t * 2.5) * 0.08, 8, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.22, 8, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.22, 8, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.58, 8, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.58, 8, dt);
          }
          headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 1.65) * 0.34, 8, dt);
          headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 2.1) * 0.10, 8, dt);
          mouth.scale.y = damp(mouth.scale.y, talking ? 1.2 + Math.abs(Math.sin(t * 15)) * 1.1 : expr === 'surprised' ? 1.9 : expr === 'angry' ? 1.4 : 1.0, 14, dt);
        }
      };
    }

    function buildMaop() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(2.45, 2.05);
      const matHide = new THREE.MeshStandardMaterial({ map: makeGrimeTexture('#2d242a', ['rgba(14,10,12,0.68)', 'rgba(72,40,46,0.42)', 'rgba(84,18,18,0.22)'], maxAniso, 9901, { blotchCount: 52, bottomMud: true, stripes: 'fur' }), roughness: 0.9 });
      const matHideDark = new THREE.MeshStandardMaterial({ color: 0x191318, roughness: 0.95 });
      const matChest = new THREE.MeshStandardMaterial({ color: 0x4b353c, roughness: 0.84 });
      const matLoin = new THREE.MeshStandardMaterial({ color: 0x221b18, roughness: 0.96 });
      const matEyeBig = new THREE.MeshStandardMaterial({ color: 0xff4224, emissive: 0xd91f0b, emissiveIntensity: 2.15, roughness: 0.12 });
      const matEyeCore = new THREE.MeshStandardMaterial({ color: 0xfff07a, emissive: 0xffbe1f, emissiveIntensity: 2.4, roughness: 0.1 });
      const matMaw = new THREE.MeshStandardMaterial({ color: 0x0d0608, roughness: 0.95 });
      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 1.48, 0); root.add(hipsGroup);
      const buildLeg = (side) => {
        const lj = new THREE.Group(); lj.position.set(side * 0.72, -0.06, 0); hipsGroup.add(lj);
        addBox(lj, 0.70, 0.84, 0.74, matHide, 0, -0.34, 0, 0.11);
        addBox(lj, 0.42, 0.24, 0.22, matHideDark, 0, -0.68, 0.34, 0.05);
        addBox(lj, 0.74, 0.68, 0.76, matHideDark, 0, -0.94, 0.02, 0.10);
        addBox(lj, 0.84, 0.30, 1.12, matHide, 0, -1.27, 0.20, 0.07);
        [-0.24, 0, 0.24].forEach((cx) => addBox(lj, 0.12, 0.14, 0.26, matBone, cx, -1.33, 0.82, 0.02, 0.24, 0, 0));
        return lj;
      };
      const legL = buildLeg(1), legR = buildLeg(-1);
      addBox(hipsGroup, 1.98, 0.56, 1.18, matHideDark, 0, 0.04, 0, 0.1);
      addBox(hipsGroup, 1.38, 0.62, 0.24, matLoin, 0, -0.18, 0.58, 0.04);
      addBox(hipsGroup, 1.28, 0.54, 0.22, matLoin, 0, -0.16, -0.58, 0.04);
      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.12, -0.06); hipsGroup.add(spineGroup);
      addBox(spineGroup, 2.46, 1.88, 1.42, matHide, 0, 0.98, 0, 0.2);
      addBox(spineGroup, 1.84, 1.12, 0.38, matChest, 0, 1.16, 0.62, 0.12);
      addBox(spineGroup, 2.02, 0.82, 0.94, matHideDark, 0, 1.86, -0.34, 0.16);
      for (let si = 0; si < 4; si++) {
        addBox(spineGroup, 0.22, 0.38 - si * 0.04, 0.26, matBone, 0, 1.98 - si * 0.36, -0.78 - (si === 0 ? 0.02 : 0), 0.04, -0.45, 0, 0);
      }
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 1.56, 1.62, 0.08); spineGroup.add(sg);
        addBox(sg, 0.94, 0.84, 0.92, matHideDark, 0, 0.12, 0, 0.16);
        addBox(sg, 0.22, 0.34, 0.22, matBone, side * 0.36, 0.56, 0, 0.04, 0, 0, side * -0.45);
        addBox(sg, 0.78, 1.18, 0.78, matHide, 0, -0.68, 0, 0.12);
        const eg = new THREE.Group(); eg.position.set(0, -1.26, 0); sg.add(eg);
        addBox(eg, 0.86, 1.26, 0.86, matHideDark, 0, -0.58, 0.06, 0.13);
        addBox(eg, 0.78, 0.56, 0.74, matHide, 0, -1.30, 0.10, 0.11);
        [-0.22, 0, 0.22].forEach((cx) => addBox(eg, 0.11, 0.42, 0.14, matBone, cx, -1.66, 0.28, 0.02, 0.38, 0, 0));
        return { sg, eg };
      };
      const armL = buildArm(1), armR = buildArm(-1);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 2.02, 0.42); spineGroup.add(headGroup);
      addBox(headGroup, 1.44, 1.24, 1.24, matHide, 0, 0.62, 0, 0.18);
      addBox(headGroup, 1.16, 0.42, 0.94, matHideDark, 0, 1.24, -0.10, 0.12);
      addBox(headGroup, 0.24, 0.64, 0.24, matBone, -0.68, 1.22, 0.02, 0.05, 0.12, 0, 0.48);
      addBox(headGroup, 0.24, 0.64, 0.24, matBone, 0.68, 1.22, 0.02, 0.05, 0.12, 0, -0.48);
      addBox(headGroup, 1.38, 0.24, 0.34, matHideDark, 0, 0.98, 0.56, 0.06);
      [-0.36, 0.36].forEach((ex) => {
        addBox(headGroup, 0.44, 0.40, 0.12, matVoidBlack, ex, 0.72, 0.58, 0.06);
        addBox(headGroup, 0.36, 0.32, 0.12, matEyeBig, ex, 0.72, 0.62, 0.05);
        addBox(headGroup, 0.17, 0.17, 0.08, matEyeCore, ex, 0.72, 0.67, 0.03);
      });
      addBox(headGroup, 1.04, 0.30, 0.46, matMaw, 0, 0.32, 0.50, 0.05);
      addBox(headGroup, 0.15, 0.48, 0.15, matBone, -0.34, 0.16, 0.72, 0.03, 0.14, 0, 0.06);
      addBox(headGroup, 0.15, 0.48, 0.15, matBone, 0.34, 0.16, 0.72, 0.03, 0.14, 0, -0.06);
      [-0.18, 0, 0.18].forEach((tx) => addBox(headGroup, 0.10, 0.18, 0.09, matBone, tx, 0.32, 0.70, 0.02));
      const jaw = new THREE.Group(); jaw.position.set(0, 0.24, 0.38); headGroup.add(jaw);
      addBox(jaw, 1.12, 0.36, 0.76, matHideDark, 0, -0.14, 0.24, 0.07);
      addBox(jaw, 0.13, 0.38, 0.13, matBone, -0.38, 0.14, 0.54, 0.025, -0.12, 0, -0.08);
      addBox(jaw, 0.13, 0.38, 0.13, matBone, 0.38, 0.14, 0.54, 0.025, -0.12, 0, 0.08);
      [-0.20, 0, 0.20].forEach((tx) => addBox(jaw, 0.09, 0.15, 0.08, matBone, tx, 0.08, 0.52, 0.02));
      return {
        root, contactShadow,
        update(dt, elapsed, pose, expr, talking) {
          const t = elapsed;
          if (pose === 'wave') {
            hipsGroup.position.y = damp(hipsGroup.position.y, 1.44, 8, dt);
            legL.rotation.x = damp(legL.rotation.x, -0.16, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0.16, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, -0.10 + Math.sin(t * 5) * 0.04, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(t * 6) * 0.04, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -2.05 + Math.sin(t * 6) * 0.14, 10, dt); armR.sg.rotation.x = damp(armR.sg.rotation.x, -2.05 - Math.sin(t * 6) * 0.14, 10, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.42, 10, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.42, 10, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.52, 10, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.52, 10, dt);
            jaw.rotation.x = damp(jaw.rotation.x, 0.56 + Math.abs(Math.sin(t * 7)) * 0.16, 12, dt);
          } else if (pose === 'walk') {
            const w = t * 2.9;
            hipsGroup.position.y = damp(hipsGroup.position.y, 1.48 + Math.abs(Math.sin(w)) * 0.14, 9, dt);
            legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.42, 9, dt); legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.42, 9, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.24, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.09, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.32 - Math.sin(w) * 0.42, 8, dt); armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.32 + Math.sin(w) * 0.42, 8, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.18, 8, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.18, 8, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.22, 8, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.22, 8, dt);
            jaw.rotation.x = damp(jaw.rotation.x, talking ? 0.42 : expr === 'angry' ? 0.48 : 0.22, 12, dt);
          } else {
            hipsGroup.position.y = damp(hipsGroup.position.y, 1.48 + Math.sin(t * 1.7) * 0.045, 7, dt);
            legL.rotation.x = damp(legL.rotation.x, 0, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.16 + Math.sin(t * 1.6) * 0.04, 6, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(t * 1.1) * 0.04, 6, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, -0.24 + Math.sin(t * 1.5) * 0.07, 6, dt); armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.24 - Math.sin(t * 1.5) * 0.07, 6, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, 0.22, 6, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.22, 6, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.20, 6, dt); armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.20, 6, dt);
            jaw.rotation.x = damp(jaw.rotation.x, talking ? 0.28 + Math.abs(Math.sin(t * 10)) * 0.34 : expr === 'angry' ? 0.48 : 0.18 + Math.sin(t * 1.7) * 0.06, 12, dt);
          }
          matEyeBig.emissiveIntensity = 1.9 + Math.sin(t * 3.8) * 0.35;
          matEyeCore.emissiveIntensity = 2.2 + Math.sin(t * 4.5) * 0.35;
          headGroup.rotation.y = damp(headGroup.rotation.y, Math.sin(t * 0.8) * 0.18, 6, dt);
          headGroup.rotation.z = damp(headGroup.rotation.z, Math.sin(t * 1.3) * 0.05, 6, dt);
        }
      };
    }

    const BUILDERS = {
      pocong: buildPocong,
      kuntilanak: buildKuntilanak,
      zombie: buildZombie,
      suster: buildSuster,
      alien: buildAlien,
      anjing: buildAnjing,
      kingkong: buildKingKong,
      tuyul: buildTuyul,
      maop: buildMaop,
    };
    const GROUP_SPOTS = {
      pocong: [-7.5, 1.35, 0.30],
      kuntilanak: [-5.9, -0.65, 0.24],
      kingkong: [-3.3, -1.75, 0.16],
      maop: [-0.2, -2.55, 0.0],
      suster: [-2.35, 1.95, 0.12],
      tuyul: [0.15, 2.35, 0.04],
      zombie: [2.55, 1.55, -0.12],
      alien: [3.5, -1.55, -0.18],
      anjing: [5.45, 1.75, -0.26],
    };

    const TARGET = ${JSON.stringify(target)};
    const activeRigs = [];
    if (TARGET === 'seram') {
      for (const [id, fn] of Object.entries(BUILDERS)) {
        const rig = fn();
        const [tx, tz, tr] = GROUP_SPOTS[id];
        rig.root.position.set(tx, 0, tz);
        rig.root.rotation.y = tr;
        rig.contactShadow.position.set(tx, 0.012, tz);
        activeRigs.push(rig);
      }
    } else {
      activeRigs.push(BUILDERS[TARGET]());
    }

    let currentPose = 'idle', currentExpr = 'normal', isTalking = false;
    const poseBtns = Array.from(document.querySelectorAll('[data-pose]'));
    const exprBtns = Array.from(document.querySelectorAll('[data-expr]'));
    const talkBtn = document.getElementById('talkBtn');
    poseBtns.forEach(b => b.addEventListener('click', () => { currentPose = b.dataset.pose; poseBtns.forEach(x => x.classList.toggle('active', x === b)); }));
    exprBtns.forEach(b => b.addEventListener('click', () => { currentExpr = b.dataset.expr; exprBtns.forEach(x => x.classList.toggle('active', x === b)); }));
    talkBtn.addEventListener('click', () => {
      isTalking = !isTalking;
      talkBtn.style.background = isTalking ? 'var(--accent)' : 'var(--surface-muted)';
      talkBtn.style.color = isTalking ? '#ffffff' : 'var(--text)';
      talkBtn.textContent = isTalking ? 'Bicara: Nyala' : 'Bicara: Mati';
    });

    function updateScene(dt, elapsedTime) {
      for (const r of activeRigs) r.update(dt, elapsedTime, currentPose, currentExpr, isTalking);
    }
  `;

  return buildStandaloneShell(meta, controlsHtml, '', sceneJs);
}

// ===========================================================================
// 2. KELOMPOK ARMADA STANDALONE HTML (per properti & semua armada incl. Scoopy)
// ===========================================================================
export function buildArmadaHtml(
  target: ArmadaId | 'armada',
  crewSnippets?: {
    firstKind: 'bayu' | 'dekdun';
    firstSnippet: string;
    secondKind: 'zezen' | 'omyek';
    secondSnippet: string;
  },
): string {
  const meta = ARMADA_META[target];
  const isGroup = target === 'armada';
  const isRobot = target === 'robot';
  const hasCrew = (target === 'roket' || isRobot) && Boolean(crewSnippets);

  const controlsHtml = `
  <div class="dock-wrap">
    <div class="dock">
      <div class="seg" role="group" aria-label="Aksi Armada">
        <button class="btn active" data-pose="idle">Idle</button>
        <button class="btn" data-pose="walk">Jalan / Terbang</button>
        <button class="btn" data-pose="wave">${isRobot || isGroup ? 'Buka Kokpit' : 'Aksi'}</button>
      </div>${
        hasCrew
          ? `
      <div class="divider"></div>
      <div class="seg" role="group" aria-label="Penumpang dan Kokpit">
        <button class="btn" id="btnSeat">${isRobot ? 'Duduk di Robot' : 'Duduk di Pesawat'}</button>
        <button class="btn" id="btnExit">Turun</button>
        <button class="btn" id="btnCockpit">Lihat Dalam</button>
      </div>${
        isRobot
          ? `
      <div class="divider"></div>
      <div class="seg" role="group" aria-label="Mode bertarung dan perisai robot">
        <button class="btn" id="btnCombat">Bertarung</button>
        <button class="btn" id="btnShield">Perisai</button>
      </div>`
          : ''
      }`
          : ''
      }
    </div>
  </div>`;

  const scoopyJs = isGroup
    ? `
    function buildScoopyInline() {
      const sRoot = new THREE.Group(); scene.add(sRoot);
      const sShadow = makeShadow(1.3, 2.2);
      sRoot.scale.setScalar(1.45);
      const matCream = new THREE.MeshPhysicalMaterial({ color: 0xf1ece1, roughness: 0.24, metalness: 0.04, clearcoat: 0.85, clearcoatRoughness: 0.14 });
      const matCoral = new THREE.MeshPhysicalMaterial({ color: 0xc94c38, roughness: 0.26, metalness: 0.05, clearcoat: 0.78, clearcoatRoughness: 0.16 });
      const matLeather = new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.68 });
      const matDark = new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.84 });
      const matTire = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.92 });
      const matChrome = new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.16, metalness: 0.92 });
      const matAlloy = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.28, metalness: 0.82 });
      const headlightMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xffe4a3, emissiveIntensity: 0.65, roughness: 0.14 });
      const taillightMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xb91c1c, emissiveIntensity: 0.65, roughness: 0.2 });
      const bodyGroup = new THREE.Group(); sRoot.add(bodyGroup);
      const makeW = (zp) => {
        const wg = new THREE.Group(); wg.position.set(0, 0.36, zp); sRoot.add(wg);
        const t = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.105, 12, 24), matTire); t.rotation.y = Math.PI/2; t.castShadow = true; wg.add(t);
        addCyl(wg, 0.205, 0.205, 0.13, 18, matAlloy, 0,0,0, 0,0,Math.PI/2);
        addCyl(wg, 0.072, 0.072, 0.20, 12, matDark, 0,0,0, 0,0,Math.PI/2);
        return wg;
      };
      const fw = makeW(0.86), rw = makeW(-0.82);
      [-0.145, 0.145].forEach(x => { addCyl(bodyGroup,0.036,0.036,0.56,10,matDark,x,0.60,0.77,-0.27,0,0); addCyl(bodyGroup,0.025,0.025,0.26,8,matChrome,x,0.86,0.70,-0.27,0,0); });
      addBox(bodyGroup,0.30,0.13,0.58,matCream,0,0.76,0.88,0.055);
      addBox(bodyGroup,0.12,0.045,0.38,matCoral,0,0.818,0.88,0.014);
      addBox(bodyGroup,0.62,0.66,0.36,matCream,0,0.76,0.58,0.075,-0.24,0,0);
      addBox(bodyGroup,0.58,0.50,0.34,matCream,0,1.13,0.50,0.075,-0.26,0,0);
      addBox(bodyGroup,0.18,0.28,0.06,matCoral,0,1.14,0.69,0.018,-0.26,0,0);
      addCyl(bodyGroup,0.195,0.21,0.13,18,matCream,0,0.96,0.775,Math.PI/2,0,0);
      addCyl(bodyGroup,0.155,0.155,0.045,18,headlightMat,0,0.96,0.82,Math.PI/2,0,0,false);
      addBox(bodyGroup,0.56,0.10,0.90,matDark,0,0.36,0.06,0.028);
      addBox(bodyGroup,0.72,0.48,0.88,matCream,0,0.69,-0.66,0.115);
      [-0.36,0.36].forEach(x => addBox(bodyGroup,0.055,0.22,0.62,matCoral,x,0.70,-0.66,0.028));
      addCyl(bodyGroup,0.105,0.105,0.05,16,taillightMat,0,0.74,-1.135,Math.PI/2,0,0,false);
      addBox(bodyGroup,0.46,0.13,0.86,matLeather,0,0.96,-0.52,0.058);
      addBox(bodyGroup,0.38,0.18,0.28,matCream,0,1.44,0.41,0.065);
      [-1,1].forEach(s => {
        addCyl(bodyGroup,0.026,0.026,0.26,8,matChrome,s*0.26,1.43,0.38,0,s*0.22,Math.PI/2);
        addCyl(bodyGroup,0.034,0.034,0.16,8,matDark,s*0.40,1.43,0.35,0,s*0.22,Math.PI/2);
        addCyl(bodyGroup,0.012,0.012,0.26,6,matChrome,s*0.29,1.56,0.38,0,0,-s*0.24);
        addCyl(bodyGroup,0.09,0.09,0.03,14,matChrome,s*0.33,1.69,0.38,Math.PI/2,0,s*0.18);
      });
      addCyl(bodyGroup,0.082,0.095,0.64,12,matDark,-0.25,0.34,-0.78,Math.PI/2-0.12,0,0);
      return {
        root: sRoot, contactShadow: sShadow,
        update(dt, elapsed, pose) {
          if (pose === 'walk') { fw.rotation.x += dt * 6.2; rw.rotation.x += dt * 6.2; }
          bodyGroup.position.y = pose === 'walk' ? Math.sin(elapsed * 36) * 0.0055 : Math.sin(elapsed * 16) * 0.0012;
        }
      };
    }`
    : '';

  const sceneJs = `
    function drawSpacedText(ctx, text, centerX, y, letterSpacing) {
      let totalWidth = 0;
      for (let i = 0; i < text.length; i++) { totalWidth += ctx.measureText(text[i]).width; if (i < text.length - 1) totalWidth += letterSpacing; }
      let x = centerX - totalWidth * 0.5;
      ctx.textAlign = 'left';
      for (let i = 0; i < text.length; i++) { ctx.fillText(text[i], x, y); x += ctx.measureText(text[i]).width + letterSpacing; }
    }
    function makeErbeaIndustriTexture(style, aniso) {
      const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = style === 'ufo' ? 128 : 224;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.textBaseline = 'middle';
      if (style === 'rocket') {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(6, 6, 500, 212, 34);
        ctx.clip();
        ctx.fillStyle = '#252b34'; ctx.fillRect(0, 0, 512, 224);
        ctx.strokeStyle = '#9aa5b4'; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(10, 10, 492, 204, 30); ctx.stroke();
        ctx.fillStyle = '#eab308'; ctx.fillRect(32, 124, 448, 9);
        ctx.fillStyle = '#eef2f6'; ctx.font = '900 88px "Arial Black", "Helvetica Neue", Arial, sans-serif'; drawSpacedText(ctx, 'ERBEA', 256, 78, 10);
        ctx.fillStyle = '#cbd5e1'; ctx.font = '700 40px "Helvetica Neue", Arial, sans-serif'; drawSpacedText(ctx, 'INDUSTRI', 256, 174, 14);
        ctx.restore();
      } else if (style === 'astronaut') {
        ctx.fillStyle = '#101c31'; ctx.fillRect(0, 0, 512, 224);
        ctx.strokeStyle = '#e5b94c'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 492, 204);
        ctx.lineWidth = 3; ctx.strokeRect(24, 24, 464, 176);
        ctx.fillStyle = '#c2382b'; ctx.fillRect(36, 114, 440, 8);
        ctx.fillStyle = '#f8f6f0'; ctx.font = '800 84px Impact, "Arial Narrow", "Trebuchet MS", sans-serif'; drawSpacedText(ctx, 'ERBEA', 256, 76, 10);
        ctx.fillStyle = '#f2ca5c'; ctx.font = '700 42px "Trebuchet MS", "Arial Narrow", sans-serif'; drawSpacedText(ctx, 'INDUSTRI', 256, 160, 10);
      } else if (style === 'robot') {
        ctx.fillStyle = '#121720'; ctx.fillRect(0, 0, 512, 224);
        ctx.strokeStyle = '#4df4ff'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 496, 208);
        ctx.fillStyle = '#e6b43c'; ctx.fillRect(16, 16, 44, 14); ctx.fillRect(452, 16, 44, 14); ctx.fillRect(16, 194, 44, 14); ctx.fillRect(452, 194, 44, 14);
        ctx.save(); ctx.transform(1, 0, -0.18, 1, 22, 0);
        ctx.fillStyle = '#eef6ff'; ctx.font = '900 94px "Arial Black", Impact, sans-serif'; drawSpacedText(ctx, 'ERBEA', 248, 84, 8); ctx.restore();
        ctx.fillStyle = '#4df4ff'; ctx.font = '800 42px "Courier New", monospace'; drawSpacedText(ctx, 'INDUSTRI', 256, 166, 10);
      } else {
        ctx.fillStyle = 'rgba(18, 28, 36, 0.88)'; ctx.fillRect(0, 0, 512, 128);
        ctx.strokeStyle = '#5cffc8'; ctx.lineWidth = 4; ctx.strokeRect(6, 6, 500, 116);
        ctx.fillStyle = '#6dffce'; ctx.font = '700 42px "Courier New", Consolas, monospace'; drawSpacedText(ctx, 'ERBEA INDUSTRI', 256, 64, 3);
      }
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso; return tex;
    }

    const matRocketLogo = new THREE.MeshStandardMaterial({ map: makeErbeaIndustriTexture('rocket', maxAniso), transparent: true, alphaTest: 0.15, roughness: 0.42, metalness: 0.18, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const matSuitLogo = new THREE.MeshStandardMaterial({ map: makeErbeaIndustriTexture('astronaut', maxAniso), roughness: 0.46 });
    const matRobotLogo = new THREE.MeshStandardMaterial({ map: makeErbeaIndustriTexture('robot', maxAniso), roughness: 0.34, metalness: 0.25 });
    const matUfoLogo = new THREE.MeshStandardMaterial({ map: makeErbeaIndustriTexture('ufo', maxAniso), emissive: 0x168062, emissiveIntensity: 0.42, transparent: true, roughness: 0.24, metalness: 0.3 });

    const UFO_SCALE = 1.85, ROKET_SCALE = 2.15, ASTRONOT_SCALE = 1.12, ROBOT_SCALE = 2.7;

    function buildUfo() {
      const root = new THREE.Group(); root.scale.setScalar(UFO_SCALE); scene.add(root);
      const contactShadow = makeShadow(2.4 * UFO_SCALE, 2.4 * UFO_SCALE);
      const matHull = new THREE.MeshStandardMaterial({ color: 0xb7c2cb, roughness: 0.28, metalness: 0.72 });
      const matHullDark = new THREE.MeshStandardMaterial({ color: 0x3b4652, roughness: 0.36, metalness: 0.65 });
      const matTrim = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.42, metalness: 0.5 });
      const matDome = new THREE.MeshStandardMaterial({ color: 0x57ffd1, emissive: 0x168068, emissiveIntensity: 0.35, transparent: true, opacity: 0.46, roughness: 0.08, metalness: 0.2 });
      const matAlienPilot = new THREE.MeshStandardMaterial({ color: 0x5e7d52, roughness: 0.5 });
      const matAlienEye = new THREE.MeshStandardMaterial({ color: 0x050806, roughness: 0.1, metalness: 0.5 });
      const matGlowCyan = new THREE.MeshStandardMaterial({ color: 0x4df9ff, emissive: 0x14d4df, emissiveIntensity: 1.5, roughness: 0.18 });
      const matGlowGreen = new THREE.MeshStandardMaterial({ color: 0x76ff58, emissive: 0x37d81c, emissiveIntensity: 1.45, roughness: 0.2 });
      const saucerPivot = new THREE.Group(); saucerPivot.position.set(0, 2.25, 0); root.add(saucerPivot);
      const lowerHull = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 1.35, 0.46, 16), matHullDark); lowerHull.position.y = -0.18; lowerHull.castShadow = true; saucerPivot.add(lowerHull);
      const upperHull = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 2.48, 0.44, 16), matHull); upperHull.position.y = 0.24; upperHull.castShadow = true; saucerPivot.add(upperHull);
      const rimBand = new THREE.Mesh(new THREE.CylinderGeometry(2.56, 2.56, 0.14, 16), matTrim); rimBand.position.y = 0.03; rimBand.castShadow = true; saucerPivot.add(rimBand);
      const ufoPlateGeo = new THREE.PlaneGeometry(1.18, 0.30);
      const ufoPlateF = new THREE.Mesh(ufoPlateGeo, matUfoLogo); ufoPlateF.position.set(0, 0.29, 1.88); ufoPlateF.rotation.x = -1.24; saucerPivot.add(ufoPlateF);
      const ufoPlateB = new THREE.Mesh(ufoPlateGeo, matUfoLogo); ufoPlateB.position.set(0, 0.29, -1.88); ufoPlateB.rotation.set(1.24, Math.PI, 0); saucerPivot.add(ufoPlateB);
      const ringLights = new THREE.Group(); saucerPivot.add(ringLights);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), i % 2 === 0 ? matGlowCyan : matGlowGreen);
        bulb.position.set(Math.cos(a) * 2.48, 0.03, Math.sin(a) * 2.48); bulb.rotation.y = -a; ringLights.add(bulb);
      }
      const emitterRing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.22, 12), matGlowGreen); emitterRing.position.y = -0.45; saucerPivot.add(emitterRing);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.06, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), matDome); dome.position.y = 0.42; saucerPivot.add(dome);
      const pilot = new THREE.Group(); pilot.position.set(0, 0.44, 0); saucerPivot.add(pilot);
      addBox(pilot, 0.42, 0.34, 0.34, matAlienPilot, 0, 0.16, 0, 0.08);
      addBox(pilot, 0.52, 0.46, 0.50, matAlienPilot, 0, 0.52, 0, 0.12);
      addBox(pilot, 0.16, 0.19, 0.06, matAlienEye, -0.13, 0.50, 0.24, 0.03);
      addBox(pilot, 0.16, 0.19, 0.06, matAlienEye, 0.13, 0.50, 0.24, 0.03);
      const matBeam = new THREE.MeshBasicMaterial({ color: 0x57ff89, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 1.95, 2.25, 16, 1, true), matBeam); beam.position.y = -1.52; saucerPivot.add(beam);
      return {
        id: 'ufo', root, contactShadow,
        update(dt, elapsed, pose) {
          const hover = (pose === 'walk' ? 2.85 : 2.25) + Math.sin(elapsed * 2.1) * 0.18;
          saucerPivot.position.y = damp(saucerPivot.position.y, hover, 6, dt);
          saucerPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.045;
          saucerPivot.rotation.x = pose === 'walk' ? 0.14 : Math.cos(elapsed * 1.1) * 0.03;
          ringLights.rotation.y += dt * (pose === 'walk' ? 3.2 : 1.1);
          pilot.rotation.y = Math.sin(elapsed * 1.3) * 0.35;
          const beamOn = pose === 'walk' || pose === 'wave';
          matBeam.opacity = damp(matBeam.opacity, beamOn ? 0.22 + Math.sin(elapsed * 7) * 0.06 : 0.07 + Math.sin(elapsed * 3) * 0.02, 6, dt);
          const s = Math.max(1.4, 2.4 - (hover - 2.25) * 0.45) * UFO_SCALE;
          contactShadow.scale.set(s, s, 1);
        }
      };
    }

    function buildRoket() {
      const root = new THREE.Group(); root.scale.setScalar(ROKET_SCALE); scene.add(root);
      const contactShadow = makeShadow(4.2 * ROKET_SCALE, 3.6 * ROKET_SCALE);
      let forceCanopyOpen = false;
      const matTitanium = new THREE.MeshStandardMaterial({ color: 0xc2cad4, roughness: 0.22, metalness: 0.72 });
      const matChrome = new THREE.MeshStandardMaterial({ color: 0xe4eaf1, roughness: 0.14, metalness: 0.84 });
      const matGunmetal = new THREE.MeshStandardMaterial({ color: 0x3b434f, roughness: 0.42, metalness: 0.56 });
      const matDarkCore = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.55, metalness: 0.38 });
      const matYellow = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.34, metalness: 0.24 });
      const matCopper = new THREE.MeshStandardMaterial({ color: 0xc25e18, roughness: 0.30, metalness: 0.72 });
      const matSeat = new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.78, metalness: 0.08 });
      const matSeatTrim = new THREE.MeshStandardMaterial({ color: 0x525a66, roughness: 0.62, metalness: 0.22 });
      const matCanopyGlass = new THREE.MeshStandardMaterial({ color: 0xdbeafe, emissive: 0x0f172a, emissiveIntensity: 0.22, transparent: true, opacity: 0.30, roughness: 0.05, metalness: 0.26, depthWrite: false });
      const matHud = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95, roughness: 0.2 });
      const matLaserGreen = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.85, roughness: 0.16 });
      const matIonRing = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.15, roughness: 0.14 });
      const matFlameOuter = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 });
      const matFlameCore = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.96 });

      const shipPivot = new THREE.Group(); root.add(shipPivot);
      const gearGroup = new THREE.Group(); shipPivot.add(gearGroup);
      for (const [gx, gz, tiltX] of [[0, 2.35, 0.14], [-0.95, -0.78, -0.10], [0.95, -0.78, -0.10]]) {
        addCyl(gearGroup, 0.065, 0.085, 0.56, 10, matGunmetal, gx, 0.30, gz, tiltX);
        addBox(gearGroup, 0.32, 0.07, 0.48, matDarkCore, gx, 0.035, gz + tiltX * 0.2, 0.025);
      }

      const noseStations = [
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
      const cockpitStations = [
        { z: 1.26, yc: 0.89, rx: 0.93, ryTop: 0.29, ryBot: 0.415, innerRx: 0.66 },
        { z: 0.92, yc: 0.885, rx: 0.955, ryTop: 0.295, ryBot: 0.425, innerRx: 0.66 },
        { z: 0.48, yc: 0.88, rx: 0.96, ryTop: 0.3, ryBot: 0.43, innerRx: 0.66 },
        { z: -0.16, yc: 0.88, rx: 0.91, ryTop: 0.29, ryBot: 0.415, innerRx: 0.62 },
        { z: -0.78, yc: 0.885, rx: 0.82, ryTop: 0.275, ryBot: 0.395, innerRx: 0.56 },
        { z: -1.36, yc: 0.89, rx: 0.72, ryTop: 0.27, ryBot: 0.37, innerRx: 0.52 },
      ];
      const tailStations = [
        { z: -1.36, yc: 0.89, rx: 0.72, ryTop: 0.27, ryBot: 0.37, innerRx: 0.52 },
        { z: -1.78, yc: 0.895, rx: 0.62, ryTop: 0.265, ryBot: 0.34, innerRx: 0 },
        { z: -2.4, yc: 0.905, rx: 0.46, ryTop: 0.24, ryBot: 0.285, innerRx: 0 },
        { z: -3.2, yc: 0.92, rx: 0.29, ryTop: 0.195, ryBot: 0.21, innerRx: 0 },
        { z: -4.15, yc: 0.935, rx: 0.145, ryTop: 0.12, ryBot: 0.125, innerRx: 0 },
        { z: -4.85, yc: 0.945, rx: 0.06, ryTop: 0.055, ryBot: 0.055, innerRx: 0 },
        { z: -5.2, yc: 0.95, rx: 0.015, ryTop: 0.015, ryBot: 0.015, innerRx: 0 },
      ];
      const createClosedOvalLoft = (stations, segs = 36, capFront = true, capBack = true) => {
        const positions = [], uvs = [], indices = [], rows = stations.length;
        for (let r = 0; r < rows; r++) {
          const st = stations[r], v = r / Math.max(1, rows - 1);
          for (let s = 0; s <= segs; s++) {
            const u = s / segs, ang = u * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
            positions.push(ca * st.rx, st.yc + sa * (sa >= 0 ? st.ryTop : st.ryBot), st.z);
            uvs.push(u, v);
          }
        }
        for (let r = 0; r < rows - 1; r++) for (let s = 0; s < segs; s++) {
          const a = r * (segs + 1) + s, b = a + 1, c = a + segs + 1, d = c + 1;
          indices.push(a, d, b, a, c, d);
        }
        if (capFront) {
          const cIdx = positions.length / 3;
          positions.push(0, stations[0].yc, stations[0].z); uvs.push(0.5, 0);
          for (let s = 0; s < segs; s++) indices.push(cIdx, s + 1, s);
        }
        if (capBack) {
          const last = (rows - 1) * (segs + 1), cIdx = positions.length / 3;
          positions.push(0, stations[rows - 1].yc, stations[rows - 1].z); uvs.push(0.5, 1);
          for (let s = 0; s < segs; s++) indices.push(cIdx, last + s, last + s + 1);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices); geo.computeVertexNormals(); return geo;
      };
      const createCockpitCradleGeometry = (stations) => {
        const positions = [], uvs = [], indices = [], rows = stations.length, floorY = 0.64;
        const buildProfile = (st) => {
          const pts = [], rimY = st.yc + st.ryTop, innerX = st.innerRx, outerX = st.rx, midRimX = (innerX + outerX) * 0.52;
          pts.push([innerX, floorY], [innerX, rimY - 0.08], [innerX + 0.03, rimY], [midRimX, rimY + 0.012]);
          for (let i = 0; i <= 22; i++) {
            const ang = THREE.MathUtils.lerp(0.18, -Math.PI - 0.18, i / 22), sa = Math.sin(ang);
            pts.push([Math.cos(ang) * outerX, st.yc + sa * (sa >= 0 ? st.ryTop : st.ryBot)]);
          }
          pts.push([-midRimX, rimY + 0.012], [-innerX - 0.03, rimY], [-innerX, rimY - 0.08], [-innerX, floorY]);
          return pts;
        };
        const profLen = buildProfile(stations[0]).length;
        for (let r = 0; r < rows; r++) {
          const st = stations[r], prof = buildProfile(st), v = r / (rows - 1);
          for (let s = 0; s < profLen; s++) { positions.push(prof[s][0], prof[s][1], st.z); uvs.push(s / (profLen - 1), v); }
        }
        for (let r = 0; r < rows - 1; r++) for (let s = 0; s < profLen - 1; s++) {
          const a = r * profLen + s, b = a + 1, c = a + profLen, d = c + 1;
          indices.push(a, d, b, a, c, d);
        }
        const fBase = positions.length / 3, fProf = buildProfile(stations[0]);
        for (const [px, py] of fProf) { positions.push(px, py, stations[0].z); uvs.push(0.5, 0); }
        positions.push(0, floorY, stations[0].z); uvs.push(0.5, 0);
        for (let s = 0; s < fProf.length - 1; s++) indices.push(fBase + fProf.length, fBase + s, fBase + s + 1);
        const bBase = positions.length / 3, bProf = buildProfile(stations[rows - 1]);
        for (const [px, py] of bProf) { positions.push(px, py, stations[rows - 1].z); uvs.push(0.5, 1); }
        positions.push(0, floorY, stations[rows - 1].z); uvs.push(0.5, 1);
        for (let s = 0; s < bProf.length - 1; s++) indices.push(bBase + bProf.length, bBase + s + 1, bBase + s);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(indices); geo.computeVertexNormals(); return geo;
      };
      const noseFuseMesh = new THREE.Mesh(createClosedOvalLoft(noseStations, 38, true, true), matChrome);
      noseFuseMesh.castShadow = true; noseFuseMesh.receiveShadow = true; shipPivot.add(noseFuseMesh);
      const cradleHullMesh = new THREE.Mesh(createCockpitCradleGeometry(cockpitStations), matTitanium);
      cradleHullMesh.castShadow = true; cradleHullMesh.receiveShadow = true; shipPivot.add(cradleHullMesh);
      const bellyKeelGeo = new THREE.SphereGeometry(0.62, 24, 14);
      bellyKeelGeo.scale(1.12, 0.225, 3.55);
      const bellyKeelMesh = new THREE.Mesh(bellyKeelGeo, matGunmetal);
      bellyKeelMesh.position.set(0, 0.48, 0.12); bellyKeelMesh.castShadow = true; bellyKeelMesh.receiveShadow = true; shipPivot.add(bellyKeelMesh);
      addBox(shipPivot, 1.24, 0.04, 2.58, matDarkCore, 0, 0.65, -0.05, 0.015);

      for (const side of [-1, 1]) {
        const wingSide = new THREE.Shape();
        wingSide.moveTo(side * 0.72, -1.42);
        wingSide.quadraticCurveTo(side * 1.18, -1.65, side * 1.75, -1.36);
        wingSide.quadraticCurveTo(side * 2.75, -0.92, side * 3.32, -0.66);
        wingSide.quadraticCurveTo(side * 3.52, -0.1, side * 3.3, 0.48);
        wingSide.quadraticCurveTo(side * 2.35, 0.84, side * 1.1, 0.96);
        wingSide.quadraticCurveTo(side * 0.72, 1.12, side * 0.58, 1.32);
        wingSide.lineTo(side * 0.58, 0.16); wingSide.lineTo(side * 0.72, -1.42);
        const wingMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wingSide, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.065, bevelSize: 0.07, bevelSegments: 4, curveSegments: 20 }), matTitanium);
        wingMesh.rotation.x = -Math.PI * 0.5; wingMesh.position.y = 0.72; wingMesh.castShadow = true; wingMesh.receiveShadow = true; shipPivot.add(wingMesh);

        const intakePodGeo = new THREE.CapsuleGeometry(0.16, 1.45, 8, 16);
        intakePodGeo.rotateX(Math.PI * 0.5); intakePodGeo.scale(0.86, 0.76, 1.0);
        const intakePod = new THREE.Mesh(intakePodGeo, matChrome);
        intakePod.position.set(side * 0.88, 0.86, 0.08); intakePod.rotation.y = side * -0.05; intakePod.castShadow = true; shipPivot.add(intakePod);

        addBox(shipPivot, 0.09, 0.2, 1.18, matDarkCore, side * 0.61, 0.88, 0.54, 0.02);
        for (let li = 0; li < 6; li++) addBox(shipPivot, 0.14, 0.06, 0.58, matDarkCore, side * (1.32 + li * 0.3), 0.94, 0.84 - li * 0.12, 0.02, 0, -side * 0.28, 0);

        const sideTrimGeo = new THREE.CapsuleGeometry(0.036, 1.48, 6, 12);
        sideTrimGeo.rotateX(Math.PI * 0.5);
        const sideTrim = new THREE.Mesh(sideTrimGeo, matYellow);
        sideTrim.position.set(side * 1.005, 0.87, 0.08); sideTrim.rotation.y = side * -0.05; shipPivot.add(sideTrim);

        const wingTrimGeo = new THREE.CapsuleGeometry(0.032, 1.12, 6, 12);
        wingTrimGeo.rotateZ(Math.PI * 0.5);
        const wingTrim = new THREE.Mesh(wingTrimGeo, matYellow);
        wingTrim.position.set(side * 2.1, 0.91, 1.02); wingTrim.rotation.y = side * -0.36; shipPivot.add(wingTrim);
      }

      addCyl(shipPivot, 0.28, 0.33, 0.1, 18, matGunmetal, 0, 1.165, 1.98);
      addCyl(shipPivot, 0.19, 0.19, 0.11, 16, matDarkCore, 0, 1.175, 1.98, 0, 0, 0, false);
      for (let i = 0; i < 4; i++) addBox(shipPivot, 0.6 - i * 0.04, 0.05, 0.07, matDarkCore, 0, 1.16, 1.42 + i * 0.12, 0.02);

      const evalNoseSurfaceY = (targetX, targetZ) => {
        let idx = 0;
        while (idx < noseStations.length - 2 && noseStations[idx + 1].z > targetZ) idx++;
        const s0 = noseStations[idx], s1 = noseStations[idx + 1];
        const t = s0.z !== s1.z ? THREE.MathUtils.clamp((s0.z - targetZ) / (s0.z - s1.z), 0, 1) : 0;
        const yc = THREE.MathUtils.lerp(s0.yc, s1.yc, t);
        const rx = THREE.MathUtils.lerp(s0.rx, s1.rx, t);
        const ryTop = THREE.MathUtils.lerp(s0.ryTop, s1.ryTop, t);
        const ratio = Math.min(0.95, Math.abs(targetX) / Math.max(0.05, rx));
        return yc + Math.sqrt(Math.max(0, 1 - ratio * ratio)) * ryTop;
      };
      const badgeCenterZ = 2.6;
      const badgeGeo = new THREE.PlaneGeometry(0.7, 0.3, 24, 12);
      const bPos = badgeGeo.attributes.position;
      for (let i = 0; i < bPos.count; i++) {
        const wx = bPos.getX(i), wz = badgeCenterZ - bPos.getY(i);
        bPos.setXYZ(i, wx, evalNoseSurfaceY(wx, wz), wz);
      }
      badgeGeo.computeVertexNormals();
      const bNrm = badgeGeo.attributes.normal;
      for (let i = 0; i < bPos.count; i++) {
        bPos.setXYZ(i, bPos.getX(i) + bNrm.getX(i) * 0.0045, bPos.getY(i) + bNrm.getY(i) * 0.0045, bPos.getZ(i) + bNrm.getZ(i) * 0.0045);
      }
      badgeGeo.computeVertexNormals();
      shipPivot.add(new THREE.Mesh(badgeGeo, matRocketLogo));

      for (const side of [-1, 1]) {
        addCyl(shipPivot, 0.072, 0.095, 0.72, 12, matGunmetal, side * 0.56, 1.05, 2.04, Math.PI * 0.5 + 0.05);
        addCyl(shipPivot, 0.046, 0.062, 1.38, 12, matDarkCore, side * 0.56, 1.0, 2.86, Math.PI * 0.5 + 0.05);
        addCyl(shipPivot, 0.07, 0.07, 0.14, 12, matChrome, side * 0.56, 0.98, 3.22, Math.PI * 0.5 + 0.05);
        addCyl(shipPivot, 0.038, 0.038, 0.14, 10, matLaserGreen, side * 0.56, 0.96, 3.6, Math.PI * 0.5 + 0.05, 0, 0, false);
      }

      const tailFuseMesh = new THREE.Mesh(createClosedOvalLoft(tailStations, 36, true, true), matChrome);
      tailFuseMesh.castShadow = true; tailFuseMesh.receiveShadow = true; shipPivot.add(tailFuseMesh);
      const tailFinShape = new THREE.Shape();
      tailFinShape.moveTo(0, 0);
      tailFinShape.quadraticCurveTo(0.45, 0.12, 1.15, 0.06);
      tailFinShape.quadraticCurveTo(1.38, 0.32, 1.46, 0.54);
      tailFinShape.quadraticCurveTo(1.06, 0.56, 0.62, 0.32);
      tailFinShape.quadraticCurveTo(0.24, 0.16, 0, 0);
      const tailFinMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(tailFinShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 14 }), matTitanium);
      tailFinMesh.rotation.y = Math.PI * 0.5; tailFinMesh.position.set(-0.025, 1.02, -3.05); tailFinMesh.castShadow = true; shipPivot.add(tailFinMesh);

      addBox(shipPivot, 1.24, 0.44, 0.16, matGunmetal, 0, 0.92, -0.16, 0.04);
      addBox(shipPivot, 0.92, 0.12, 0.72, matSeat, 0, 0.73, 0.52, 0.04);
      addBox(shipPivot, 0.88, 0.64, 0.14, matSeat, 0, 1.06, 0.12, 0.04, -0.16, 0, 0);
      addBox(shipPivot, 0.52, 0.24, 0.14, matSeatTrim, 0, 1.44, 0.04, 0.04, -0.08, 0, 0);
      for (const side of [-1, 1]) {
        addBox(shipPivot, 0.10, 0.42, 0.56, matSeatTrim, side * 0.46, 0.94, 0.42, 0.03);
        addBox(shipPivot, 0.06, 0.24, 0.06, matDarkCore, side * 0.30, 0.94, 0.98, 0.015, -0.22, 0, 0);
        addBox(shipPivot, 0.11, 0.07, 0.09, matGunmetal, side * 0.30, 1.05, 0.95, 0.015);
      }
      addBox(shipPivot, 1.12, 0.24, 0.22, matDarkCore, 0, 1.04, 1.14, 0.03);
      addBox(shipPivot, 0.68, 0.11, 0.04, matHud, 0, 1.10, 1.02, 0.01, -0.38, 0, 0);

      addCyl(shipPivot, 0.46, 0.42, 0.18, 18, matGunmetal, 0, 0.74, -0.78);
      addCyl(shipPivot, 0.38, 0.38, 0.10, 18, matSeat, 0, 0.82, -0.78, 0, 0, 0, false);
      addBox(shipPivot, 0.62, 0.44, 0.12, matSeat, 0, 1.02, -1.12, 0.04, -0.14, 0, 0);
      addBox(shipPivot, 0.38, 0.18, 0.12, matSeatTrim, 0, 1.28, -1.17, 0.03);
      addBox(shipPivot, 0.46, 0.10, 0.06, matHud, 0, 1.08, -0.26, 0.015);

      const frontCanopyPivot = new THREE.Group(); frontCanopyPivot.position.set(0, 1.18, 1.24); shipPivot.add(frontCanopyPivot);
      const canopyGlass = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), matCanopyGlass);
      canopyGlass.scale.set(0.98, 1.22, 1.18); canopyGlass.position.set(0, 0.02, -0.72); frontCanopyPivot.add(canopyGlass);
      const canopyArch = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.048, 8, 20, Math.PI), matChrome);
      canopyArch.position.set(0, 0.02, -0.70); canopyArch.scale.set(1.02, 1.22, 1); frontCanopyPivot.add(canopyArch);
      const canopyRearArch = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.052, 8, 20, Math.PI), matGunmetal);
      canopyRearArch.position.set(0, 0.02, -1.36); canopyRearArch.scale.set(0.98, 1.08, 1); frontCanopyPivot.add(canopyRearArch);
      for (const side of [-1, 1]) addBox(frontCanopyPivot, 0.07, 0.07, 1.44, matChrome, side * 0.64, 0.03, -0.72, 0.02);

      const rearDomePivot = new THREE.Group(); rearDomePivot.position.set(0, 1.16, -1.34); shipPivot.add(rearDomePivot);
      const domeRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 10, 24), matChrome);
      domeRing.rotation.x = Math.PI * 0.5; domeRing.position.set(0, 0.02, 0.56); rearDomePivot.add(domeRing);
      const bubbleMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), matCanopyGlass);
      bubbleMesh.scale.set(1.0, 1.32, 1.0); bubbleMesh.position.set(0, 0.03, 0.56); rearDomePivot.add(bubbleMesh);
      const domeRib = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.032, 8, 20, Math.PI), matGunmetal);
      domeRib.rotation.y = Math.PI * 0.5; domeRib.scale.set(1.0, 1.32, 1.0); domeRib.position.set(0, 0.03, 0.56); rearDomePivot.add(domeRib);

      const frontCowlGeo = new THREE.LatheGeometry([
        new THREE.Vector2(0.65, 1.00), new THREE.Vector2(0.76, 1.50), new THREE.Vector2(0.75, 2.08),
        new THREE.Vector2(0.66, 2.42), new THREE.Vector2(0.54, 2.42), new THREE.Vector2(0.49, 2.05),
        new THREE.Vector2(0.34, 1.44), new THREE.Vector2(0.02, 1.38),
      ], 28);
      const rearConeGeo = new THREE.LatheGeometry([
        new THREE.Vector2(0.02, -4.15), new THREE.Vector2(0.075, -3.15), new THREE.Vector2(0.15, -2.02),
        new THREE.Vector2(0.29, -1.48), new THREE.Vector2(0.48, -1.08), new THREE.Vector2(0.64, -0.60),
        new THREE.Vector2(0.66, -0.22),
      ], 24);

      const exhaustFlames = [];
      for (const side of [-1, 1]) {
        const engX = side * 3.56, engY = 0.94;
        const frontCowl = new THREE.Mesh(frontCowlGeo, matChrome);
        frontCowl.rotation.x = Math.PI * 0.5; frontCowl.position.set(engX, engY, 0.20); frontCowl.castShadow = true; frontCowl.receiveShadow = true; shipPivot.add(frontCowl);
        addCyl(shipPivot, 0.49, 0.49, 0.08, 20, matDarkCore, engX, engY, 1.72, Math.PI * 0.5, 0, 0, false);
        addCyl(shipPivot, 0.05, 0.18, 0.34, 12, matChrome, engX, engY, 1.92, Math.PI * 0.5, 0, 0, false);
        for (let bi = 0; bi < 6; bi++) addBox(shipPivot, 0.92, 0.045, 0.055, matGunmetal, engX, engY, 1.78, 0.01, 0, 0, bi * (Math.PI / 6));
        addCyl(shipPivot, 0.46, 0.46, 1.48, 20, matDarkCore, engX, engY, 0.48, Math.PI * 0.5);
        for (let ri = 0; ri < 5; ri++) addCyl(shipPivot, 0.60, 0.60, 0.09, 20, matGunmetal, engX, engY, 1.02 - ri * 0.28, Math.PI * 0.5);
        addCyl(shipPivot, 0.075, 0.075, 1.28, 10, matCopper, engX + side * 0.50, engY + 0.11, 0.48, Math.PI * 0.5);
        addCyl(shipPivot, 0.06, 0.06, 1.28, 10, matCopper, engX + side * 0.47, engY - 0.14, 0.48, Math.PI * 0.5);
        addBox(shipPivot, 0.16, 0.20, 1.32, matTitanium, engX - side * 0.52, engY + 0.28, 0.48, 0.025);
        addBox(shipPivot, 0.30, 0.16, 0.24, matYellow, engX - side * 0.42, engY + 0.48, 1.02, 0.025);
        const rearCone = new THREE.Mesh(rearConeGeo, matTitanium);
        rearCone.rotation.x = Math.PI * 0.5; rearCone.position.set(engX, engY, 0.0); rearCone.castShadow = true; shipPivot.add(rearCone);
        const ionCollar = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.062, 10, 22), matIonRing);
        ionCollar.position.set(engX, engY, -1.46); shipPivot.add(ionCollar);

        const flame = new THREE.Group(); flame.position.set(engX, engY, -1.52); shipPivot.add(flame);
        const fOuter = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.1, 12), matFlameOuter); fOuter.rotation.x = -Math.PI * 0.5; fOuter.position.z = -1.05; flame.add(fOuter);
        const fCore = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1.3, 10), matFlameCore); fCore.rotation.x = -Math.PI * 0.5; fCore.position.z = -0.65; flame.add(fCore);
        exhaustFlames.push(flame);
      }

      return {
        id: 'roket', root, contactShadow, shipPivot,
        setForceCanopyOpen(open) { forceCanopyOpen = open; },
        update(dt, elapsed, pose) {
          const flying = pose === 'walk';
          const openCockpit = forceCanopyOpen || pose === 'wave';
          const targetY = flying ? 1.75 + Math.sin(elapsed * 2.4) * 0.16 : openCockpit ? 0.02 : 0.03 + Math.sin(elapsed * 1.8) * 0.015;
          shipPivot.position.y = damp(shipPivot.position.y, targetY, 6, dt);
          shipPivot.rotation.z = damp(shipPivot.rotation.z, flying ? Math.sin(elapsed * 1.4) * 0.14 : 0, 5, dt);
          shipPivot.rotation.x = damp(shipPivot.rotation.x, flying ? -0.06 + Math.cos(elapsed * 1.9) * 0.04 : 0, 5, dt);
          gearGroup.scale.y = damp(gearGroup.scale.y, flying ? 0.05 : 1.0, 8, dt);
          gearGroup.visible = gearGroup.scale.y > 0.12;
          frontCanopyPivot.rotation.x = damp(frontCanopyPivot.rotation.x, openCockpit ? 0.84 : 0, 7, dt);
          rearDomePivot.rotation.x = damp(rearDomePivot.rotation.x, openCockpit ? -0.86 : 0, 7, dt);
          const fLen = flying ? 1.2 + Math.sin(elapsed * 28) * 0.25 : 0.26 + Math.sin(elapsed * 10) * 0.05;
          const fRad = flying ? 1.08 : 0.50;
          for (const f of exhaustFlames) { f.visible = flying || pose === 'idle'; f.scale.set(fRad, fRad, fLen); }
          matIonRing.emissiveIntensity = flying ? 1.65 + Math.sin(elapsed * 18) * 0.35 : 0.72;
          matLaserGreen.emissiveIntensity = flying ? 1.4 + Math.sin(elapsed * 14) * 0.35 : 0.72;
          matHud.emissiveIntensity = openCockpit ? 1.2 + Math.sin(elapsed * 6) * 0.25 : 0.85;
          const s = Math.max(0.66, 1.0 - targetY * 0.16);
          contactShadow.scale.set(4.2 * ROKET_SCALE * s, 3.6 * ROKET_SCALE * s, 1);
        }
      };
    }

    function buildAstronot() {
      const root = new THREE.Group(); root.scale.setScalar(ASTRONOT_SCALE); scene.add(root);
      const contactShadow = makeShadow(1.05 * ASTRONOT_SCALE, 1.05 * ASTRONOT_SCALE);
      const matSuit = new THREE.MeshStandardMaterial({ color: 0xf0eee9, roughness: 0.58, metalness: 0.08 });
      const matSuitShade = new THREE.MeshStandardMaterial({ color: 0xd0ccc3, roughness: 0.68 });
      const matAccentRed = new THREE.MeshStandardMaterial({ color: 0xc2382b, roughness: 0.48 });
      const matAccentBlue = new THREE.MeshStandardMaterial({ color: 0x204d8c, roughness: 0.48 });
      const matGoldVisor = new THREE.MeshStandardMaterial({ color: 0xf2ba38, roughness: 0.08, metalness: 0.92 });
      const matBoot = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.65 });
      const suitPivot = new THREE.Group(); root.add(suitPivot);
      const buildLeg = (side) => {
        const lj = new THREE.Group(); lj.position.set(side * 0.26, 1.08, 0); suitPivot.add(lj);
        addBox(lj, 0.42, 0.56, 0.44, matSuit, 0, -0.26, 0, 0.08);
        addBox(lj, 0.44, 0.12, 0.46, matAccentRed, 0, -0.52, 0, 0.03);
        addBox(lj, 0.40, 0.38, 0.42, matSuit, 0, -0.76, 0, 0.07);
        addBox(lj, 0.44, 0.20, 0.58, matBoot, 0, -0.98, 0.06, 0.05);
        return lj;
      };
      const legL = buildLeg(1), legR = buildLeg(-1);
      const torsoGroup = new THREE.Group(); torsoGroup.position.set(0, 1.08, 0); suitPivot.add(torsoGroup);
      addBox(torsoGroup, 1.08, 1.02, 0.68, matSuit, 0, 0.51, 0, 0.12);
      addBox(torsoGroup, 1.10, 0.12, 0.70, matAccentBlue, 0, 0.04, 0, 0.03);
      addBox(torsoGroup, 0.44, 0.34, 0.14, matSuitShade, 0, 0.50, 0.36, 0.03);
      addBox(torsoGroup, 0.10, 0.08, 0.04, matAccentRed, -0.11, 0.54, 0.43, 0.01);
      addBox(torsoGroup, 0.10, 0.08, 0.04, matAccentBlue, 0.02, 0.54, 0.43, 0.01);
      addBox(torsoGroup, 0.14, 0.06, 0.04, matGoldVisor, 0.13, 0.54, 0.43, 0.01);
      const chestLogo = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), matSuitLogo); chestLogo.position.set(0, 0.78, 0.345); torsoGroup.add(chestLogo);
      addBox(torsoGroup, 0.88, 1.14, 0.46, matSuitShade, 0, 0.58, -0.52, 0.09);
      addBox(torsoGroup, 0.72, 0.24, 0.12, matAccentRed, 0, 1.02, -0.74, 0.03);
      addBox(torsoGroup, 0.05, 0.72, 0.05, matBoot, -0.30, 1.38, -0.56, 0.015);
      addCyl(torsoGroup, 0.40, 0.42, 0.10, 12, matAccentRed, 0, 1.06, 0, 0, 0, 0, false);
      const headGroup = new THREE.Group(); headGroup.position.set(0, 1.12, 0); torsoGroup.add(headGroup);
      addBox(headGroup, 0.96, 0.94, 0.94, matSuit, 0, 0.47, 0, 0.22);
      addBox(headGroup, 0.78, 0.56, 0.24, matGoldVisor, 0, 0.48, 0.39, 0.14);
      addBox(headGroup, 0.10, 0.16, 0.16, matBoot, -0.50, 0.52, 0.06, 0.02);
      addBox(headGroup, 0.10, 0.16, 0.16, matBoot, 0.50, 0.52, 0.06, 0.02);
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 0.72, 0.88, 0); torsoGroup.add(sg);
        addBox(sg, 0.36, 0.48, 0.38, matSuit, 0, -0.20, 0, 0.08);
        addBox(sg, 0.38, 0.10, 0.40, matAccentRed, 0, -0.42, 0, 0.03);
        addBox(sg, 0.34, 0.34, 0.36, matSuit, 0, -0.62, 0, 0.07);
        addBox(sg, 0.32, 0.24, 0.32, matAccentBlue, 0, -0.88, 0, 0.07);
        return sg;
      };
      const armL = buildArm(1), armR = buildArm(-1);
      return {
        id: 'astronot', root, contactShadow,
        update(dt, elapsed, pose) {
          if (pose === 'walk') {
            const w = elapsed * 4.2;
            suitPivot.position.y = damp(suitPivot.position.y, Math.abs(Math.sin(w)) * 0.26, 8, dt);
            legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.52, 9, dt); legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.52, 9, dt);
            armL.rotation.x = damp(armL.rotation.x, -Math.sin(w) * 0.42, 8, dt); armR.rotation.x = damp(armR.rotation.x, Math.sin(w) * 0.42, 8, dt);
            armL.rotation.z = damp(armL.rotation.z, 0.16, 8, dt);
          } else if (pose === 'wave') {
            suitPivot.position.y = damp(suitPivot.position.y, 0.22 + Math.sin(elapsed * 2.4) * 0.08, 6, dt);
            legL.rotation.x = damp(legL.rotation.x, 0.08, 6, dt); legR.rotation.x = damp(legR.rotation.x, -0.08, 6, dt);
            armL.rotation.x = damp(armL.rotation.x, -1.75, 8, dt); armL.rotation.z = damp(armL.rotation.z, 0.45 + Math.sin(elapsed * 6.5) * 0.25, 10, dt);
            armR.rotation.x = damp(armR.rotation.x, -0.1, 6, dt);
          } else {
            suitPivot.position.y = damp(suitPivot.position.y, 0, 6, dt);
            legL.rotation.x = damp(legL.rotation.x, 0, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
            armL.rotation.x = damp(armL.rotation.x, Math.sin(elapsed * 1.5) * 0.04, 6, dt); armL.rotation.z = damp(armL.rotation.z, 0.14, 6, dt);
            armR.rotation.x = damp(armR.rotation.x, -Math.sin(elapsed * 1.5) * 0.04, 6, dt); armR.rotation.z = damp(armR.rotation.z, -0.14, 6, dt);
          }
          headGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.16;
        }
      };
    }

    function buildRobotTempur() {
      const root = new THREE.Group(); root.scale.setScalar(ROBOT_SCALE); scene.add(root);
      const contactShadow = makeShadow(3.15 * ROBOT_SCALE, 2.55 * ROBOT_SCALE);
      const matRed = new THREE.MeshStandardMaterial({ color: 0xc82328, roughness: 0.28, metalness: 0.38 });
      const matBlue = new THREE.MeshStandardMaterial({ color: 0x1e4a9a, roughness: 0.30, metalness: 0.42 });
      const matWhite = new THREE.MeshStandardMaterial({ color: 0xedece8, roughness: 0.34, metalness: 0.28 });
      const matSilver = new THREE.MeshStandardMaterial({ color: 0xb4bec9, roughness: 0.22, metalness: 0.78 });
      const matGold = new THREE.MeshStandardMaterial({ color: 0xe8b63e, roughness: 0.22, metalness: 0.76 });
      const matDark = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.42, metalness: 0.58 });
      const matSeat = new THREE.MeshStandardMaterial({ color: 0x262e3a, roughness: 0.70, metalness: 0.22 });
      const matCyanGlow = new THREE.MeshStandardMaterial({ color: 0x52f6ff, emissive: 0x0cc8e8, emissiveIntensity: 1.55, roughness: 0.14 });
      const matAmberGlow = new THREE.MeshStandardMaterial({ color: 0xffa63b, emissive: 0xd96808, emissiveIntensity: 1.15, roughness: 0.22 });
      const matGlass = new THREE.MeshStandardMaterial({ color: 0x7ae8ff, transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.25 });
      const matShieldField = new THREE.MeshStandardMaterial({ color: 0x46e8ff, emissive: 0x0ea5e9, emissiveIntensity: 0.95, transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.12, depthWrite: false, side: THREE.DoubleSide });
      const matShieldEdge = new THREE.MeshStandardMaterial({ color: 0x9cf7ff, emissive: 0x16d4f5, emissiveIntensity: 1.75, transparent: true, opacity: 0.88, roughness: 0.1 });

      const hipsGroup = new THREE.Group(); hipsGroup.position.set(0, 2.58, 0); root.add(hipsGroup);
      addBox(hipsGroup, 2.16, 0.56, 1.28, matDark, 0, 0.02, 0, 0.08);
      addBox(hipsGroup, 0.86, 0.52, 0.22, matGold, 0, 0.02, 0.66, 0.05);
      addBox(hipsGroup, 0.42, 0.24, 0.10, matCyanGlow, 0, 0.04, 0.75, 0.03);
      [-1, 1].forEach((side) => {
        addBox(hipsGroup, 0.70, 0.52, 0.16, matWhite, side * 0.78, -0.08, 0.64, 0.05, -0.14, 0, side * -0.06);
        addBox(hipsGroup, 0.56, 0.12, 0.18, matGold, side * 0.78, -0.28, 0.66, 0.03, -0.14, 0, side * -0.06);
        addBox(hipsGroup, 0.22, 0.66, 0.94, matRed, side * 1.16, -0.10, 0, 0.06, 0, 0, side * 0.14);
        addBox(hipsGroup, 0.18, 0.16, 0.62, matSilver, side * 1.24, -0.24, 0, 0.03, 0, 0, side * 0.14);
      });
      addBox(hipsGroup, 1.56, 0.44, 0.18, matDark, 0, -0.06, -0.68, 0.05, 0.16, 0, 0);

      const buildLeg = (side) => {
        const lj = new THREE.Group(); lj.position.set(side * 0.76, -0.20, 0); hipsGroup.add(lj);
        addBox(lj, 0.68, 1.04, 0.70, matDark, 0, -0.46, 0, 0.06);
        addBox(lj, 0.86, 0.96, 0.88, matWhite, 0, -0.44, 0.02, 0.10);
        addBox(lj, 0.22, 0.64, 0.52, matRed, side * 0.44, -0.46, 0, 0.05);
        addCyl(lj, 0.075, 0.09, 0.72, 10, matSilver, side * 0.46, -0.48, -0.28);
        addBox(lj, 0.76, 0.44, 0.30, matGold, 0, -0.96, 0.48, 0.06);
        addBox(lj, 0.44, 0.12, 0.10, matCyanGlow, 0, -0.96, 0.62, 0.02);
        addCyl(lj, 0.22, 0.22, 0.94, 12, matDark, 0, -0.98, 0, 0, 0, Math.PI * 0.5);
        addBox(lj, 1.06, 1.06, 1.08, side === 1 ? matBlue : matRed, 0, -1.52, 0.02, 0.10);
        addBox(lj, 0.62, 0.68, 0.18, matWhite, 0, -1.50, 0.54, 0.05);
        addBox(lj, 0.38, 0.30, 0.08, matDark, 0, -1.48, 0.61, 0.02);
        addBox(lj, 0.48, 0.44, 0.32, matDark, 0, -1.44, -0.60, 0.06, 0.22, 0, 0);
        addCyl(lj, 0.11, 0.15, 0.22, 10, matSilver, side * -0.13, -1.68, -0.68, 0.24, 0, 0);
        addCyl(lj, 0.11, 0.15, 0.22, 10, matSilver, side * 0.13, -1.68, -0.68, 0.24, 0, 0);
        addBox(lj, 1.10, 0.20, 1.12, matSilver, 0, -1.90, 0.02, 0.04);
        addCyl(lj, 0.07, 0.07, 0.42, 8, matGold, side * 0.48, -1.98, 0.22);
        addBox(lj, 1.16, 0.38, 1.54, matDark, 0, -2.19, 0.22, 0.07);
        addBox(lj, 0.96, 0.26, 0.56, matGold, 0, -2.23, 0.88, 0.05);
        addBox(lj, 0.52, 0.14, 0.26, matCyanGlow, 0, -2.15, 0.68, 0.03);
        addBox(lj, 0.78, 0.24, 0.34, matSilver, 0, -2.22, -0.52, 0.04);
        return lj;
      };
      const legL = buildLeg(1), legR = buildLeg(-1);

      const spineGroup = new THREE.Group(); spineGroup.position.set(0, 0.30, 0); hipsGroup.add(spineGroup);
      addBox(spineGroup, 1.54, 0.38, 1.02, matDark, 0, 0.10, -0.04, 0.06);
      addCyl(spineGroup, 0.08, 0.09, 0.42, 8, matSilver, -0.62, 0.12, 0.42);
      addCyl(spineGroup, 0.08, 0.09, 0.42, 8, matSilver, 0.62, 0.12, 0.42);
      addBox(spineGroup, 2.84, 2.08, 0.76, matRed, 0, 1.14, -0.44, 0.14);
      addBox(spineGroup, 0.58, 2.08, 1.16, matRed, -1.14, 1.14, 0.22, 0.10);
      addBox(spineGroup, 0.58, 2.08, 1.16, matRed, 1.14, 1.14, 0.22, 0.10);
      addBox(spineGroup, 2.84, 0.42, 1.32, matGold, 0, 0.34, 0.28, 0.08);
      addBox(spineGroup, 2.84, 0.42, 1.28, matRed, 0, 2.02, 0.26, 0.08);
      [-1, 1].forEach((side) => {
        addBox(spineGroup, 0.42, 0.56, 0.22, matDark, side * 1.16, 1.12, 0.78, 0.04);
        addBox(spineGroup, 0.32, 0.10, 0.16, matGold, side * 1.16, 1.24, 0.86, 0.02);
        addBox(spineGroup, 0.32, 0.10, 0.16, matGold, side * 1.16, 1.04, 0.86, 0.02);
        addBox(spineGroup, 0.54, 0.32, 0.14, matGold, side * 1.16, 1.72, 0.80, 0.03, 0, 0, side * -0.34);
        addBox(spineGroup, 0.36, 0.34, 0.58, matWhite, side * 0.72, 2.26, 0.04, 0.06, 0, 0, side * 0.14);
      });

      // Empty tactical dual-seat cockpit + HUD + rear reactor
      addBox(spineGroup, 1.68, 0.14, 0.82, matDark, 0, 0.58, 0.30, 0.03);
      addBox(spineGroup, 1.56, 1.08, 0.12, matDark, 0, 1.18, -0.04, 0.03);
      addCyl(spineGroup, 0.24, 0.24, 0.12, 16, matSilver, 0, 1.24, 0.02, Math.PI * 0.5, 0, 0);
      addCyl(spineGroup, 0.15, 0.15, 0.14, 16, matCyanGlow, 0, 1.24, 0.03, Math.PI * 0.5, 0, 0, false);
      [-0.38, 0.38].forEach((sx) => {
        const seat = new THREE.Group(); seat.position.set(sx, 0.65, 0.22); spineGroup.add(seat);
        addBox(seat, 0.44, 0.12, 0.42, matSeat, 0, 0.08, 0.02, 0.03);
        addBox(seat, 0.42, 0.66, 0.12, matSeat, 0, 0.42, -0.14, 0.03, -0.12, 0, 0);
        addBox(seat, 0.10, 0.48, 0.16, matDark, -0.20, 0.36, -0.08, 0.02, -0.12, 0, 0);
        addBox(seat, 0.10, 0.48, 0.16, matDark, 0.20, 0.36, -0.08, 0.02, -0.12, 0, 0);
        addBox(seat, 0.28, 0.20, 0.12, matRed, 0, 0.78, -0.16, 0.03);
        addBox(seat, 0.18, 0.08, 0.06, matGold, 0, 0.84, -0.11, 0.015);
        addBox(seat, 0.08, 0.07, 0.32, matDark, 0.22, 0.22, 0.04, 0.015);
        addCyl(seat, 0.025, 0.035, 0.20, 8, matSilver, 0.22, 0.32, 0.16, 0.24, 0, 0);
        addBox(seat, 0.06, 0.05, 0.06, matRed, 0.22, 0.42, 0.19, 0.015);
      });
      addBox(spineGroup, 1.54, 0.24, 0.26, matDark, 0, 0.72, 0.64, 0.03, -0.28, 0, 0);
      addBox(spineGroup, 0.56, 0.18, 0.06, matCyanGlow, 0, 0.84, 0.64, 0.015, -0.35, 0, 0);
      addBox(spineGroup, 0.36, 0.14, 0.05, matCyanGlow, -0.52, 0.82, 0.62, 0.015, -0.35, 0.18, 0);
      addBox(spineGroup, 0.36, 0.14, 0.05, matCyanGlow, 0.52, 0.82, 0.62, 0.015, -0.35, -0.18, 0);
      addBox(spineGroup, 0.90, 0.05, 0.05, matAmberGlow, 0, 0.72, 0.74, 0.01);

      // Winged combat jetpack + 4 thruster nozzles
      const jetpack = new THREE.Group(); jetpack.position.set(0, 1.24, -0.98); spineGroup.add(jetpack);
      addBox(jetpack, 1.96, 1.54, 0.58, matDark, 0, 0, 0, 0.09);
      addBox(jetpack, 0.78, 0.86, 0.22, matSilver, 0, 0.10, -0.24, 0.05);
      addCyl(jetpack, 0.24, 0.24, 0.18, 14, matCyanGlow, 0, 0.10, -0.30, Math.PI * 0.5, 0, 0, false);
      [-0.60, 0.60].forEach((tx) => {
        addBox(jetpack, 0.54, 0.92, 0.44, matSilver, tx, -0.12, -0.22, 0.06);
        addCyl(jetpack, 0.22, 0.28, 0.30, 12, matDark, tx, -0.66, -0.22);
      });
      const thrusterL = addCyl(jetpack, 0.18, 0.06, 0.62, 10, matCyanGlow, -0.60, -1.04, -0.22, 0, 0, 0, false);
      const thrusterR = addCyl(jetpack, 0.18, 0.06, 0.62, 10, matCyanGlow, 0.60, -1.04, -0.22, 0, 0, 0, false);
      const thrusterOutL = addCyl(jetpack, 0.12, 0.04, 0.44, 10, matAmberGlow, -1.04, -0.78, -0.16, 0, 0, -0.18, false);
      const thrusterOutR = addCyl(jetpack, 0.12, 0.04, 0.44, 10, matAmberGlow, 1.04, -0.78, -0.16, 0, 0, 0.18, false);
      const buildWing = (side) => {
        const wg = new THREE.Group(); wg.position.set(side * 0.94, 0.48, -0.14); jetpack.add(wg);
        addBox(wg, 0.44, 0.38, 0.26, matDark, side * 0.16, 0, 0, 0.04);
        addBox(wg, 1.92, 0.62, 0.12, matRed, side * 1.10, 0.34, -0.06, 0.04, 0, side * -0.16, side * 0.28);
        addBox(wg, 1.66, 0.18, 0.14, matGold, side * 1.02, 0.60, -0.05, 0.02, 0, side * -0.16, side * 0.28);
        addBox(wg, 1.38, 0.42, 0.10, matBlue, side * 0.90, -0.16, -0.04, 0.03, 0, side * -0.14, side * 0.12);
        addBox(wg, 1.10, 0.10, 0.12, matCyanGlow, side * 1.18, 0.42, -0.02, 0.02, 0, side * -0.16, side * 0.28);
        return wg;
      };
      const wingL = buildWing(1), wingR = buildWing(-1);

      // Cockpit hatch
      const hatchPivot = new THREE.Group(); hatchPivot.position.set(0, 1.82, 0.84); spineGroup.add(hatchPivot);
      const hatchGlass = addBox(hatchPivot, 1.72, 1.30, 0.10, matGlass, 0, -0.65, 0, 0.04); hatchGlass.castShadow = false;
      addBox(hatchPivot, 1.78, 0.10, 0.15, matGold, 0, -0.02, 0.02, 0.02);
      addBox(hatchPivot, 1.78, 0.10, 0.15, matGold, 0, -1.28, 0.02, 0.02);
      addBox(hatchPivot, 0.10, 1.26, 0.14, matDark, -0.84, -0.65, 0.02, 0.02);
      addBox(hatchPivot, 0.10, 1.26, 0.14, matDark, 0.84, -0.65, 0.02, 0.02);
      const hatchLogo = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.27), matRobotLogo); hatchLogo.position.set(0, -1.28, 0.11); hatchPivot.add(hatchLogo);

      // Heroic head + double V-fin + antennas
      const headGroup = new THREE.Group(); headGroup.position.set(0, 2.32, 0.06); spineGroup.add(headGroup);
      addCyl(headGroup, 0.26, 0.30, 0.26, 12, matDark, 0, 0.04, 0);
      addBox(headGroup, 1.10, 0.98, 1.06, matWhite, 0, 0.56, 0, 0.12);
      addBox(headGroup, 1.18, 0.46, 0.78, matRed, 0, 0.86, -0.10, 0.08);
      addBox(headGroup, 0.88, 0.18, 0.14, matGold, -0.50, 1.22, 0.36, 0.03, 0, 0, -0.46);
      addBox(headGroup, 0.88, 0.18, 0.14, matGold, 0.50, 1.22, 0.36, 0.03, 0, 0, 0.46);
      addBox(headGroup, 0.50, 0.12, 0.12, matGold, -0.30, 1.32, 0.30, 0.02, 0, 0, -0.68);
      addBox(headGroup, 0.50, 0.12, 0.12, matGold, 0.30, 1.32, 0.30, 0.02, 0, 0, 0.68);
      addBox(headGroup, 0.28, 0.28, 0.22, matGold, 0, 1.04, 0.48, 0.04);
      addBox(headGroup, 0.14, 0.14, 0.08, matCyanGlow, 0, 1.06, 0.58, 0.02);
      [-1, 1].forEach((side) => {
        addBox(headGroup, 0.14, 0.40, 0.38, matDark, side * 0.60, 0.56, 0, 0.03);
        addCyl(headGroup, 0.03, 0.045, 0.52, 8, matSilver, side * 0.62, 0.96, -0.04, -0.14, 0, side * -0.08);
        addBox(headGroup, 0.08, 0.08, 0.08, matAmberGlow, side * 0.64, 1.22, -0.08, 0.02);
      });
      addBox(headGroup, 0.84, 0.24, 0.16, matCyanGlow, 0, 0.64, 0.50, 0.04);
      addBox(headGroup, 0.72, 0.26, 0.20, matSilver, 0, 0.30, 0.50, 0.04);
      addBox(headGroup, 0.42, 0.05, 0.06, matDark, 0, 0.26, 0.60, 0.01);

      let energyShieldGroup = null, energyShieldInnerRing = null;
      const buildArm = (side) => {
        const sg = new THREE.Group(); sg.position.set(side * 1.80, 1.84, 0); spineGroup.add(sg);
        addBox(sg, 1.02, 0.82, 1.08, side === 1 ? matBlue : matRed, 0, 0.18, 0, 0.12);
        addBox(sg, 1.06, 0.18, 1.12, matGold, 0, 0.48, 0, 0.04);
        addBox(sg, 0.28, 0.46, 0.72, matWhite, side * 0.48, 0.16, 0, 0.06, 0, 0, side * -0.22);
        const pod = new THREE.Group(); pod.position.set(side * 0.08, 0.72, -0.04); sg.add(pod);
        addBox(pod, 0.68, 0.44, 0.66, matDark, 0, 0, 0, 0.05);
        addBox(pod, 0.72, 0.10, 0.68, matSilver, 0, 0.22, 0, 0.02);
        [-0.18, 0.18].forEach((mx) => [-0.10, 0.10].forEach((my) => addCyl(pod, 0.07, 0.07, 0.12, 10, matRed, mx, my, 0.34, Math.PI * 0.5, 0, 0)));
        addBox(sg, 0.68, 0.86, 0.72, matSilver, 0, -0.58, 0, 0.08);
        addCyl(sg, 0.07, 0.07, 0.66, 8, matGold, side * 0.34, -0.58, -0.18);
        const eg = new THREE.Group(); eg.position.set(0, -1.04, 0); sg.add(eg);
        addBox(eg, 0.84, 0.98, 0.86, side === 1 ? matRed : matBlue, 0, -0.44, 0.04, 0.10);
        addBox(eg, 0.88, 0.16, 0.88, matSilver, 0, -0.80, 0.04, 0.03);
        addBox(eg, 0.66, 0.48, 0.66, matDark, 0, -1.06, 0.04, 0.08);
        if (side === -1) {
          const sword = new THREE.Group(); sword.position.set(0, -1.08, 0.44); sword.rotation.x = Math.PI * 0.38; eg.add(sword);
          addBox(sword, 0.18, 0.72, 0.18, matGold, 0, -0.18, 0, 0.03);
          addBox(sword, 0.86, 0.22, 0.26, matGold, 0, 0.22, 0, 0.04);
          addBox(sword, 0.22, 0.20, 0.28, matCyanGlow, 0, 0.22, 0, 0.03);
          addBox(sword, 0.34, 2.58, 0.10, matSilver, 0, 1.58, 0, 0.02);
          addBox(sword, 0.16, 2.36, 0.13, matCyanGlow, 0, 1.52, 0, 0.02);
        } else {
          const kanonPulsa = new THREE.Group(); kanonPulsa.position.set(0.32, -0.48, 0.46); eg.add(kanonPulsa);
          addBox(kanonPulsa, 0.30, 0.36, 0.74, matDark, 0, 0, 0, 0.04);
          [-0.08, 0.08].forEach((bx) => {
            addCyl(kanonPulsa, 0.06, 0.07, 0.64, 10, matSilver, bx, 0, 0.56, Math.PI * 0.5, 0, 0);
            addCyl(kanonPulsa, 0.045, 0.045, 0.12, 10, matCyanGlow, bx, 0, 0.88, Math.PI * 0.5, 0, 0, false);
          });
          const shieldGroup = new THREE.Group(); shieldGroup.position.set(0.56, -0.44, 0.06); eg.add(shieldGroup);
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
          energyShieldGroup = new THREE.Group(); energyShieldGroup.position.set(0.30, 0.04, 0); energyShieldGroup.visible = false; energyShieldGroup.scale.setScalar(0.01); shieldGroup.add(energyShieldGroup);
          const fieldBarrier = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.06, 6), matShieldField); fieldBarrier.rotation.z = Math.PI * 0.5; fieldBarrier.castShadow = false; energyShieldGroup.add(fieldBarrier);
          const outerHexRing = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.055, 8, 6), matShieldEdge); outerHexRing.rotation.y = Math.PI * 0.5; outerHexRing.castShadow = false; energyShieldGroup.add(outerHexRing);
          energyShieldInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.032, 8, 6), matShieldEdge); energyShieldInnerRing.rotation.y = Math.PI * 0.5; energyShieldInnerRing.position.x = 0.04; energyShieldInnerRing.castShadow = false; energyShieldGroup.add(energyShieldInnerRing);
          for (let si = 0; si < 3; si++) { const spoke = addBox(energyShieldGroup, 0.03, 0.04, 3.02, matShieldEdge, 0.03, 0, 0, 0.01, (si * Math.PI) / 3, 0, 0); spoke.castShadow = false; }
        }
        return { sg, eg };
      };
      const armL = buildArm(1), armR = buildArm(-1);
      let forceHatchOpen = false, combatMode = false, shieldActive = false;
      return {
        id: 'robot', root, contactShadow, spineGroup, hipsGroup,
        setForceHatchOpen(open) { forceHatchOpen = open; },
        setCombatMode(enabled) { combatMode = enabled; },
        setShieldActive(enabled) { shieldActive = enabled; },
        update(dt, elapsed, pose) {
          const t = elapsed, hatchOpen = forceHatchOpen || pose === 'wave';
          hatchPivot.rotation.x = damp(hatchPivot.rotation.x, hatchOpen ? -1.85 : 0, 6.5, dt);
          if (energyShieldGroup) {
            const targetShieldScale = shieldActive ? 1 + Math.sin(t * 5.2) * 0.025 : 0.001;
            const nextScale = damp(energyShieldGroup.scale.x, targetShieldScale, 10, dt);
            energyShieldGroup.scale.setScalar(nextScale); energyShieldGroup.visible = nextScale > 0.04;
            if (energyShieldInnerRing && shieldActive) energyShieldInnerRing.rotation.x += dt * 0.85;
          }
          matShieldEdge.emissiveIntensity = shieldActive ? 1.65 + Math.sin(t * 6.5) * 0.35 : 0.5;
          matShieldField.opacity = shieldActive ? 0.24 + Math.sin(t * 4.5) * 0.05 : 0;
          const guardHold = shieldActive && !forceHatchOpen;
          if (combatMode && pose === 'walk') {
            const w = t * 4.0;
            hipsGroup.position.y = damp(hipsGroup.position.y, 2.48 + Math.abs(Math.sin(w)) * 0.14, 9, dt);
            legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.44, 9, dt); legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.44, 9, dt);
            legL.rotation.z = damp(legL.rotation.z, 0.10, 8, dt); legR.rotation.z = damp(legR.rotation.z, -0.10, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0.14, 8, dt); spineGroup.rotation.y = damp(spineGroup.rotation.y, Math.sin(w) * 0.12 - 0.16, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.05, 8, dt);
            armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.92 - Math.sin(w) * 0.34, 8, dt); armR.sg.rotation.y = damp(armR.sg.rotation.y, -0.24, 8, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.26, 8, dt);
            armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.42, 8, dt); armR.eg.rotation.y = damp(armR.eg.rotation.y, 0.18, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, forceHatchOpen ? -0.35 : -0.78, 8, dt); armL.sg.rotation.y = damp(armL.sg.rotation.y, forceHatchOpen ? -0.22 : -0.82, 8, dt); armL.sg.rotation.z = damp(armL.sg.rotation.z, forceHatchOpen ? 0.28 : 0.20, 8, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.62, 8, dt); armL.eg.rotation.y = damp(armL.eg.rotation.y, forceHatchOpen ? 0 : -0.20, 8, dt);
            wingL.rotation.y = damp(wingL.rotation.y, 0.48, 7, dt); wingR.rotation.y = damp(wingR.rotation.y, -0.48, 7, dt);
            thrusterL.scale.y = thrusterR.scale.y = 1.38 + Math.abs(Math.sin(t * 28)) * 0.42;
            thrusterOutL.scale.y = thrusterOutR.scale.y = thrusterL.scale.y * 0.96;
          } else if (combatMode && pose === 'wave') {
            hipsGroup.position.y = damp(hipsGroup.position.y, 2.50, 8, dt);
            legL.rotation.x = damp(legL.rotation.x, -0.14, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0.16, 8, dt);
            legL.rotation.z = damp(legL.rotation.z, 0.12, 8, dt); legR.rotation.z = damp(legR.rotation.z, -0.12, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, -0.04, 8, dt); spineGroup.rotation.y = damp(spineGroup.rotation.y, -0.12, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, 0, 8, dt);
            armR.sg.rotation.x = damp(armR.sg.rotation.x, -2.18, 8, dt); armR.sg.rotation.y = damp(armR.sg.rotation.y, -0.12, 8, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, -0.26, 8, dt);
            armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.18, 8, dt); armR.eg.rotation.y = damp(armR.eg.rotation.y, 0.08, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, forceHatchOpen ? -0.35 : -0.74, 8, dt); armL.sg.rotation.y = damp(armL.sg.rotation.y, forceHatchOpen ? -0.20 : -0.72, 8, dt); armL.sg.rotation.z = damp(armL.sg.rotation.z, forceHatchOpen ? 0.28 : 0.22, 8, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.68, 8, dt); armL.eg.rotation.y = damp(armL.eg.rotation.y, 0, 8, dt);
            wingL.rotation.y = damp(wingL.rotation.y, 0.54, 6, dt); wingR.rotation.y = damp(wingR.rotation.y, -0.54, 6, dt);
            thrusterL.scale.y = thrusterR.scale.y = 1.16 + Math.sin(t * 20) * 0.18;
            thrusterOutL.scale.y = thrusterOutR.scale.y = 1.04;
          } else if (combatMode) {
            const cycle = t % 2.8, isWindup = cycle > 1.35 && cycle <= 1.95, isSlash = cycle > 1.95 && cycle <= 2.42;
            hipsGroup.position.y = damp(hipsGroup.position.y, 2.495 + Math.sin(t * 2.8) * 0.035, 8, dt);
            legL.rotation.x = damp(legL.rotation.x, -0.18, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0.20, 8, dt);
            legL.rotation.z = damp(legL.rotation.z, 0.12, 8, dt); legR.rotation.z = damp(legR.rotation.z, -0.12, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, isSlash ? 0.16 : 0.10, 9, dt);
            spineGroup.rotation.y = damp(spineGroup.rotation.y, isWindup ? -0.34 : isSlash ? 0.22 : -0.18 + Math.sin(t * 2.2) * 0.05, 10, dt);
            spineGroup.rotation.z = damp(spineGroup.rotation.z, isSlash ? -0.05 : 0.02, 8, dt);
            armR.sg.rotation.x = damp(armR.sg.rotation.x, isWindup ? -1.82 : isSlash ? -0.46 : -0.94 + Math.sin(t * 2.8) * 0.05, isSlash ? 15 : 9, dt);
            armR.sg.rotation.y = damp(armR.sg.rotation.y, isWindup ? 0.24 : isSlash ? -0.48 : -0.18, isSlash ? 15 : 9, dt);
            armR.sg.rotation.z = damp(armR.sg.rotation.z, isWindup ? -0.42 : isSlash ? -0.12 : -0.26, isSlash ? 15 : 9, dt);
            armR.eg.rotation.x = damp(armR.eg.rotation.x, isWindup ? -0.68 : isSlash ? -0.26 : -0.48, isSlash ? 15 : 9, dt);
            armR.eg.rotation.y = damp(armR.eg.rotation.y, isSlash ? -0.24 : 0.12, 10, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, forceHatchOpen ? -0.34 : guardHold ? -0.84 : -0.70, 9, dt);
            armL.sg.rotation.y = damp(armL.sg.rotation.y, forceHatchOpen ? -0.20 : guardHold ? -0.94 : -0.76, 9, dt);
            armL.sg.rotation.z = damp(armL.sg.rotation.z, forceHatchOpen ? 0.28 : 0.20, 9, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, guardHold ? -0.66 : -0.58, 9, dt);
            armL.eg.rotation.y = damp(armL.eg.rotation.y, forceHatchOpen ? 0 : -0.24, 9, dt);
            wingL.rotation.y = damp(wingL.rotation.y, 0.46 + (isSlash ? 0.14 : 0), 7, dt); wingR.rotation.y = damp(wingR.rotation.y, -0.46 - (isSlash ? 0.14 : 0), 7, dt);
            thrusterL.scale.y = thrusterR.scale.y = (isSlash ? 1.38 : 1.02) + Math.sin(t * 22) * 0.14;
            thrusterOutL.scale.y = thrusterOutR.scale.y = thrusterL.scale.y * 0.88;
          } else if (pose === 'walk') {
            const w = t * 3.2;
            hipsGroup.position.y = damp(hipsGroup.position.y, 2.58 + Math.abs(Math.sin(w)) * 0.12, 9, dt);
            legL.rotation.x = damp(legL.rotation.x, Math.sin(w) * 0.38, 9, dt); legR.rotation.x = damp(legR.rotation.x, -Math.sin(w) * 0.38, 9, dt);
            legL.rotation.z = damp(legL.rotation.z, 0, 8, dt); legR.rotation.z = damp(legR.rotation.z, 0, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0, 8, dt); spineGroup.rotation.y = damp(spineGroup.rotation.y, 0, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, Math.sin(w) * 0.04, 8, dt);
            armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.42 - Math.sin(w) * 0.28, 8, dt); armR.sg.rotation.y = damp(armR.sg.rotation.y, 0, 8, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, 0, 8, dt);
            armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.35, 8, dt); armR.eg.rotation.y = damp(armR.eg.rotation.y, 0, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, guardHold ? -0.78 : -0.28 + Math.sin(w) * 0.28, 8, dt); armL.sg.rotation.y = damp(armL.sg.rotation.y, guardHold ? -0.82 : 0, 8, dt); armL.sg.rotation.z = damp(armL.sg.rotation.z, guardHold ? 0.18 : 0, 8, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, guardHold ? -0.66 : -0.46, 8, dt); armL.eg.rotation.y = damp(armL.eg.rotation.y, guardHold ? -0.18 : 0, 8, dt);
            wingL.rotation.y = damp(wingL.rotation.y, 0.24, 6, dt); wingR.rotation.y = damp(wingR.rotation.y, -0.24, 6, dt);
            thrusterL.scale.y = thrusterR.scale.y = 1.15 + Math.abs(Math.sin(t * 24)) * 0.40;
            thrusterOutL.scale.y = thrusterOutR.scale.y = thrusterL.scale.y * 0.95;
          } else if (pose === 'wave') {
            hipsGroup.position.y = damp(hipsGroup.position.y, 2.58, 8, dt);
            legL.rotation.x = damp(legL.rotation.x, 0, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
            legL.rotation.z = damp(legL.rotation.z, 0, 8, dt); legR.rotation.z = damp(legR.rotation.z, 0, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0, 8, dt); spineGroup.rotation.y = damp(spineGroup.rotation.y, 0, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, 0, 8, dt);
            armR.sg.rotation.x = damp(armR.sg.rotation.x, -2.05, 8, dt); armR.sg.rotation.y = damp(armR.sg.rotation.y, 0, 8, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, 0, 8, dt);
            armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.22, 8, dt); armR.eg.rotation.y = damp(armR.eg.rotation.y, 0, 8, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, guardHold ? -0.76 : -0.58, 8, dt); armL.sg.rotation.y = damp(armL.sg.rotation.y, guardHold ? -0.68 : 0, 8, dt); armL.sg.rotation.z = damp(armL.sg.rotation.z, guardHold ? 0.16 : 0, 8, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, -0.78, 8, dt); armL.eg.rotation.y = damp(armL.eg.rotation.y, guardHold ? -0.14 : 0, 8, dt);
            wingL.rotation.y = damp(wingL.rotation.y, 0.42, 6, dt); wingR.rotation.y = damp(wingR.rotation.y, -0.42, 6, dt);
            thrusterL.scale.y = thrusterR.scale.y = 0.85 + Math.sin(t * 16) * 0.12;
            thrusterOutL.scale.y = thrusterOutR.scale.y = 0.82;
          } else {
            hipsGroup.position.y = damp(hipsGroup.position.y, 2.58 + Math.sin(t * 1.9) * 0.04, 7, dt);
            legL.rotation.x = damp(legL.rotation.x, 0, 8, dt); legR.rotation.x = damp(legR.rotation.x, 0, 8, dt);
            legL.rotation.z = damp(legL.rotation.z, 0, 8, dt); legR.rotation.z = damp(legR.rotation.z, 0, 8, dt);
            spineGroup.rotation.x = damp(spineGroup.rotation.x, 0, 8, dt); spineGroup.rotation.y = damp(spineGroup.rotation.y, 0, 8, dt); spineGroup.rotation.z = damp(spineGroup.rotation.z, 0, 8, dt);
            armR.sg.rotation.x = damp(armR.sg.rotation.x, -0.22 + Math.sin(t * 1.8) * 0.04, 7, dt); armR.sg.rotation.y = damp(armR.sg.rotation.y, 0, 7, dt); armR.sg.rotation.z = damp(armR.sg.rotation.z, 0, 7, dt);
            armR.eg.rotation.x = damp(armR.eg.rotation.x, -0.35, 7, dt); armR.eg.rotation.y = damp(armR.eg.rotation.y, 0, 7, dt);
            armL.sg.rotation.x = damp(armL.sg.rotation.x, guardHold ? -0.78 : -0.20 - Math.sin(t * 1.8) * 0.04, 7, dt); armL.sg.rotation.y = damp(armL.sg.rotation.y, guardHold ? -0.84 : 0, 7, dt); armL.sg.rotation.z = damp(armL.sg.rotation.z, guardHold ? 0.18 : 0, 7, dt);
            armL.eg.rotation.x = damp(armL.eg.rotation.x, guardHold ? -0.68 : -0.45, 7, dt); armL.eg.rotation.y = damp(armL.eg.rotation.y, guardHold ? -0.20 : 0, 7, dt);
            wingL.rotation.y = damp(wingL.rotation.y, 0.08 + Math.sin(t * 1.4) * 0.03, 5, dt); wingR.rotation.y = damp(wingR.rotation.y, -0.08 - Math.sin(t * 1.4) * 0.03, 5, dt);
            thrusterL.scale.y = thrusterR.scale.y = 0.58 + Math.sin(t * 12) * 0.10;
            thrusterOutL.scale.y = thrusterOutR.scale.y = 0.45 + Math.sin(t * 12) * 0.08;
          }
          headGroup.rotation.y = combatMode
            ? damp(headGroup.rotation.y, -spineGroup.rotation.y * 0.85 + Math.sin(t * 1.4) * 0.06, 9, dt)
            : damp(headGroup.rotation.y, Math.sin(t * 0.9) * 0.14, 7, dt);
        }
      };
    }

    ${scoopyJs}

    const BUILDERS = { ufo: buildUfo, roket: buildRoket, astronot: buildAstronot, robot: buildRobotTempur };
    const GROUP_SPOTS = { ufo: [-16.5, -1.5, 0.28], roket: [21.5, -4.5, -0.44], astronot: [0.2, 6.2, -0.06], robot: [-0.8, -5.0, 0.06] };

    const TARGET = ${JSON.stringify(target)};
    const activeRigs = [];
    if (TARGET === 'armada') {
      for (const [id, fn] of Object.entries(BUILDERS)) {
        const rig = fn();
        const [tx, tz, tr] = GROUP_SPOTS[id];
        rig.root.position.set(tx, 0, tz); rig.root.rotation.y = tr; rig.contactShadow.position.set(tx, 0.012, tz);
        activeRigs.push(rig);
      }
      const sc = buildScoopyInline();
      sc.root.position.set(-10.2, 0, 6.4); sc.root.rotation.y = 0.58; sc.contactShadow.position.set(-10.2, 0.012, 6.4);
      activeRigs.push(sc);
    } else {
      activeRigs.push(BUILDERS[TARGET]());
    }

    let currentPose = 'idle';
    const poseBtns = Array.from(document.querySelectorAll('[data-pose]'));
    poseBtns.forEach(b => b.addEventListener('click', () => { currentPose = b.dataset.pose; poseBtns.forEach(x => x.classList.toggle('active', x === b)); }));

    ${
      hasCrew && crewSnippets
        ? `
    function createCrewVoxelTex(hex, variance, size, aniso, seedStart) {
      const sz = Math.max(128, size);
      const c = document.createElement('canvas'); c.width = c.height = sz;
      const ctx = c.getContext('2d'); const col = new THREE.Color(hex);
      const r0 = Math.round(col.r*255), g0 = Math.round(col.g*255), b0 = Math.round(col.b*255);
      let s = seedStart; const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      const cell = 8;
      for (let y = 0; y < sz; y += cell) for (let x = 0; x < sz; x += cell) {
        const d = (rand() - 0.5) * variance * 1.9 + ((((x / cell) + (y / cell)) & 1) ? 2.5 : -2.5);
        ctx.fillStyle = \`rgb(\${THREE.MathUtils.clamp(Math.round(r0+d),0,255)},\${THREE.MathUtils.clamp(Math.round(g0+d),0,255)},\${THREE.MathUtils.clamp(Math.round(b0+d),0,255)})\`;
        ctx.fillRect(x, y, cell, cell);
      }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = aniso; return tex;
    }
    const crewEyeWhite = new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.22 });
    const crewPupil = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.12, metalness: 0.12 });
    const crewCatch = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const crewMouthDark = new THREE.MeshStandardMaterial({ color: 0x3b1d22, roughness: 0.9 });
    const crewMouthLip = new THREE.MeshStandardMaterial({ color: 0x5c2c2c, roughness: 0.78 });
    const crewBrass = new THREE.MeshStandardMaterial({ color: 0xd9a85b, roughness: 0.24, metalness: 0.88 });
    function addCrewBox(parent, w, h, d, mat, x=0, y=0, z=0, r=0, cast=true) {
      const m = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
    }
    function makeCrewMember(kind) {
      const createVoxelTex = createCrewVoxelTex;
      const addBox = addCrewBox;
      const matBrass = crewBrass;
      const characterRoot = new THREE.Group();
      characterRoot.visible = false;
      scene.add(characterRoot);
      const contactShadow = makeShadow(
        kind === 'zezen' ? 0.78 : kind === 'dekdun' ? 0.86 : kind === 'omyek' ? 1.22 : 1.0,
        kind === 'zezen' ? 0.78 : kind === 'dekdun' ? 0.86 : kind === 'omyek' ? 1.22 : 1.0,
      );
      contactShadow.visible = false;
      const buildFn = kind === ${JSON.stringify(crewSnippets.firstKind)} ? () => {
        ${crewSnippets.firstSnippet}
        return { hipsGroup, spineGroup, torsoGroup, neckGroup, headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush, leftArm: buildArm(1), rightArm: buildArm(-1), leftLeg: buildLeg(1), rightLeg: buildLeg(-1), shoulderY, breathSpeed, breathSlowSpeed, swayAmp };
      } : () => {
        ${crewSnippets.secondSnippet}
        return { hipsGroup, spineGroup, torsoGroup, neckGroup, headGroup, matSkin, matSkinDark, matIris, matBrow, matBlush, leftArm: buildArm(1), rightArm: buildArm(-1), leftLeg: buildLeg(1), rightLeg: buildLeg(-1), shoulderY, breathSpeed, breathSlowSpeed, swayAmp };
      };
      const parts = buildFn();
      const fg = new THREE.Group(); parts.headGroup.add(fg);
      const buildEye = (side) => {
        const eg = new THREE.Group(); eg.position.set(side * 0.215, kind === 'zezen' ? 0.44 : 0.475, 0.453); if (kind === 'zezen') eg.scale.x = 1.06; fg.add(eg);
        addBox(eg, 0.215, 0.205, 0.02, crewEyeWhite, 0, 0, 0, 0.008, false);
        const pg = new THREE.Group(); pg.position.set(0, 0, 0.015); eg.add(pg);
        addBox(pg, 0.12, 0.135, 0.016, parts.matIris, 0, 0, 0, 0.004, false);
        addBox(pg, 0.072, 0.088, 0.02, crewPupil, 0, 0, 0.004, 0.003, false);
        addBox(pg, 0.036, 0.036, 0.022, crewCatch, -0.026, 0.036, 0.008, 0, false);
        const ul = new THREE.Group(); ul.position.set(0, 0.105, 0.029); eg.add(ul);
        addBox(ul, 0.23, 0.215, 0.024, parts.matSkin, 0, -0.1075, 0, 0.006, false); ul.scale.y = 0.05;
        const br = new THREE.Group(); br.position.set(side * 0.215, kind === 'zezen' ? 0.58 : 0.64, 0.476); if (kind === 'zezen') br.scale.set(0.86, 0.52, 0.8); fg.add(br);
        addBox(br, 0.245, 0.068, 0.05, parts.matBrow, 0, 0, 0, 0.015, false);
        return { eg, ul };
      };
      const eyeL = buildEye(1), eyeR = buildEye(-1);
      addBox(fg, 0.11, 0.085, 0.07, parts.matSkinDark, 0, 0.365, 0.472, 0.02, false);
      addBox(fg, 0.135, 0.068, 0.014, parts.matBlush, 0.325, 0.325, 0.452, 0.005, false);
      addBox(fg, 0.135, 0.068, 0.014, parts.matBlush, -0.325, 0.325, 0.452, 0.005, false);
      const mg = new THREE.Group(); mg.position.set(0, kind === 'zezen' ? 0.215 : 0.23, 0.457); fg.add(mg);
      const mc = addBox(mg, 1, 1, 0.028, crewMouthDark, 0, 0, 0, 0, false); mc.scale.set(0.21, 0.032, 1);
      const lt = addBox(mg, 0.22, 0.026, 0.036, crewMouthLip, 0, 0.02, 0.006, 0, false);
      const lb = addBox(mg, 0.22, 0.026, 0.036, crewMouthLip, 0, -0.02, 0.006, 0, false);
      let nextBlink = THREE.MathUtils.randFloat(2.4, 4.2), blinkT = -1;
      return {
        kind, root: characterRoot, contactShadow, parts,
        update(dt, elapsed, seated, pose) {
          if (!characterRoot.visible) return;
          const b = Math.sin(elapsed * parts.breathSpeed), bs = Math.sin(elapsed * parts.breathSlowSpeed);
          nextBlink -= dt;
          if (nextBlink <= 0 && blinkT < 0) { blinkT = 0; nextBlink = THREE.MathUtils.randFloat(3.0, 5.0); }
          let blink = 0;
          if (blinkT >= 0) {
            blinkT += dt;
            if (blinkT < 0.065) blink = blinkT / 0.065;
            else if (blinkT < 0.095) blink = 1;
            else if (blinkT < 0.19) blink = 1 - (blinkT - 0.095) / 0.095;
            else { blink = 0; blinkT = -1; }
          }
          eyeL.ul.scale.y = eyeR.ul.scale.y = Math.max(0.05, blink);
          if (seated) {
            parts.hipsGroup.position.x = 0; parts.hipsGroup.rotation.set(0, 0, 0);
            parts.spineGroup.rotation.set(-0.08 + b * 0.015, 0, 0);
            parts.torsoGroup.scale.set(1 + b * 0.008, 1 + b * 0.012, 1 + b * 0.018);
            parts.headGroup.rotation.set(Math.sin(elapsed * 0.9) * 0.04, Math.sin(elapsed * 0.65) * 0.14, bs * 0.02);
            if (kind === 'bayu') {
              parts.leftArm.shoulderGroup.rotation.set(-0.78, 0.14, 0.14); parts.leftArm.elbowGroup.rotation.set(-0.62, 0, -0.18);
              parts.rightArm.shoulderGroup.rotation.set(-0.78, -0.14, -0.14); parts.rightArm.elbowGroup.rotation.set(-0.62, 0, 0.18);
            } else {
              parts.leftArm.shoulderGroup.rotation.set(-0.60, 0.1, 0.18); parts.leftArm.elbowGroup.rotation.set(-0.72, 0, -0.12);
              parts.rightArm.shoulderGroup.rotation.set(-0.60, -0.1, -0.18); parts.rightArm.elbowGroup.rotation.set(-0.72, 0, 0.12);
            }
            parts.leftLeg.hipJoint.rotation.set(-1.48, 0, 0.04); parts.leftLeg.kneeJoint.rotation.set(1.42, 0, 0); parts.leftLeg.ankleJoint.rotation.set(-0.08, 0, 0);
            parts.rightLeg.hipJoint.rotation.set(-1.48, 0, -0.04); parts.rightLeg.kneeJoint.rotation.set(1.42, 0, 0); parts.rightLeg.ankleJoint.rotation.set(-0.08, 0, 0);
          } else {
            const walking = pose === 'walk', waving = pose === 'wave';
            const walkRate = kind === 'zezen' ? 7.4 : kind === 'dekdun' ? 7.05 : kind === 'omyek' ? 5.9 : 6.4;
            const walkBob = kind === 'zezen' ? 0.072 : kind === 'dekdun' ? 0.084 : kind === 'omyek' ? 0.105 : 0.095;
            const sw = walking ? Math.sin(elapsed * walkRate) : 0;
            const cw = walking ? Math.cos(elapsed * walkRate) : 0;
            characterRoot.position.y = walking ? Math.max(-0.02, Math.abs(cw) * walkBob - 0.02) : b * 0.012;
            parts.hipsGroup.position.x = bs * parts.swayAmp;
            parts.hipsGroup.rotation.set(0, walking ? sw * 0.14 : 0, walking ? cw * 0.04 : bs * 0.02);
            parts.spineGroup.rotation.set(walking ? 0.08 : b * 0.02, walking ? -sw * 0.16 : 0, -bs * 0.02);
            parts.headGroup.rotation.set(-b * 0.02, Math.sin(elapsed * 0.7) * 0.12, waving ? -0.1 : bs * 0.03);
            parts.leftArm.shoulderGroup.rotation.set(walking ? -sw * 0.6 : -0.05, 0, 0.1);
            parts.leftArm.elbowGroup.rotation.set(walking ? -0.25 - Math.max(0, -sw) * 0.45 : -0.16, 0, 0);
            parts.rightArm.shoulderGroup.rotation.set(waving ? -0.35 : walking ? sw * 0.6 : -0.05, waving ? 0.22 : 0, waving ? -2.1 + Math.sin(elapsed * 7.8) * 0.16 : -0.1);
            parts.rightArm.elbowGroup.rotation.set(waving ? -0.18 : walking ? -0.25 - Math.max(0, sw) * 0.45 : -0.16, 0, waving ? -0.4 + Math.sin(elapsed * 7.8) * 0.35 : 0);
            const lk = walking ? Math.max(0, -cw * 0.72 + 0.1) : 0.03, rk = walking ? Math.max(0, cw * 0.72 + 0.1) : 0.03;
            parts.leftLeg.hipJoint.rotation.set(walking ? sw * 0.58 : -0.02, 0, 0.02); parts.leftLeg.kneeJoint.rotation.set(lk, 0, 0); parts.leftLeg.ankleJoint.rotation.set(walking ? -sw * 0.2 - lk * 0.25 : -0.02, 0, 0);
            parts.rightLeg.hipJoint.rotation.set(walking ? -sw * 0.58 : 0.02, 0, -0.02); parts.rightLeg.kneeJoint.rotation.set(rk, 0, 0); parts.rightLeg.ankleJoint.rotation.set(walking ? sw * 0.2 - rk * 0.25 : -0.02, 0, 0);
            contactShadow.position.set(characterRoot.position.x, 0.012, characterRoot.position.z);
          }
        }
      };
    }

    const vehicleRig = activeRigs[0];
    const isRobotVehicle = TARGET === 'robot';
    const cockpitParent = isRobotVehicle ? vehicleRig.spineGroup : vehicleRig.shipPivot;
    const setCockpitOpen = (open) => isRobotVehicle ? vehicleRig.setForceHatchOpen(open) : vehicleRig.setForceCanopyOpen(open);
    const getVehicleY = () => isRobotVehicle ? vehicleRig.hipsGroup.position.y * ROBOT_SCALE : vehicleRig.shipPivot.position.y * ROKET_SCALE;
    const vehicleBaseY = isRobotVehicle ? 2.58 * ROBOT_SCALE : 0;
    const crewA = makeCrewMember(${JSON.stringify(crewSnippets.firstKind)});
    const crewB = makeCrewMember(${JSON.stringify(crewSnippets.secondKind)});
    let boarding = isRobotVehicle ? 'inside' : 'hidden', cockpitMode = false, lastVehicleY = getVehicleY();
    const extPos = new THREE.Vector3(${meta.camPos.join(', ')}), extTarget = new THREE.Vector3(${meta.camTarget.join(', ')});
    const inPos = isRobotVehicle ? new THREE.Vector3(1.1 * ROBOT_SCALE, 4.18 * ROBOT_SCALE, 3.05 * ROBOT_SCALE) : new THREE.Vector3(1.55 * ROKET_SCALE, 2.08 * ROKET_SCALE, 2.15 * ROKET_SCALE);
    const inTarget = isRobotVehicle ? new THREE.Vector3(0, 3.92 * ROBOT_SCALE, 0.22 * ROBOT_SCALE) : new THREE.Vector3(0, 1.24 * ROKET_SCALE, -0.05 * ROKET_SCALE);
    const cockpitMinDist = isRobotVehicle ? 1.1 * ROBOT_SCALE : 0.9 * ROKET_SCALE;
    const btnSeat = document.getElementById('btnSeat'), btnExit = document.getElementById('btnExit'), btnCockpit = document.getElementById('btnCockpit');

    function syncCrew() {
      if (boarding === 'inside') {
        if (crewA.root.parent !== cockpitParent) cockpitParent.add(crewA.root);
        if (crewB.root.parent !== cockpitParent) cockpitParent.add(crewB.root);
        crewA.root.visible = true; crewA.contactShadow.visible = false;
        crewB.root.visible = true; crewB.contactShadow.visible = false;
        if (isRobotVehicle) {
          const s = 1 / ROBOT_SCALE;
          crewA.root.scale.setScalar(s); crewA.root.position.set(-0.38, 0.49, 0.24); crewA.root.rotation.set(0, 0, 0);
          crewB.root.scale.setScalar(s); crewB.root.position.set(0.38, 0.365, 0.24); crewB.root.rotation.set(0, 0, 0);
        } else {
          const s = 1 / ROKET_SCALE;
          crewA.root.scale.setScalar(s); crewA.root.position.set(0, 0.307, 0.46); crewA.root.rotation.set(0, 0, 0);
          crewB.root.scale.setScalar(s); crewB.root.position.set(0, 0.568, -0.74); crewB.root.rotation.set(0, 0, 0);
        }
      } else if (boarding === 'outside') {
        if (crewA.root.parent !== scene) scene.add(crewA.root);
        if (crewB.root.parent !== scene) scene.add(crewB.root);
        crewA.root.scale.setScalar(1); crewB.root.scale.setScalar(1);
        if (isRobotVehicle) {
          crewA.root.position.set(-5.2, 0, 5.2); crewA.root.rotation.set(0, 0.28, 0);
          crewB.root.position.set(-3.5, 0, 5.8); crewB.root.rotation.set(0, 0.14, 0);
        } else {
          crewA.root.position.set(-4.8, 0, 6.2); crewA.root.rotation.set(0, 0.32, 0);
          crewB.root.position.set(-3.3, 0, 6.7); crewB.root.rotation.set(0, 0.16, 0);
        }
        crewA.root.visible = true; crewA.contactShadow.visible = true;
        crewB.root.visible = true; crewB.contactShadow.visible = true;
      } else {
        crewA.root.visible = crewA.contactShadow.visible = false;
        crewB.root.visible = crewB.contactShadow.visible = false;
      }
      btnSeat.classList.toggle('active', boarding === 'inside');
      btnExit.classList.toggle('active', boarding === 'outside');
    }
    syncCrew();
    btnSeat.addEventListener('click', () => { boarding = 'inside'; syncCrew(); });
    btnExit.addEventListener('click', () => { boarding = 'outside'; syncCrew(); });
    btnCockpit.addEventListener('click', () => {
      cockpitMode = !cockpitMode;
      setCockpitOpen(cockpitMode);
      btnCockpit.classList.toggle('active', cockpitMode);
      btnCockpit.textContent = cockpitMode ? 'Lihat Luar' : 'Lihat Dalam';
      controls.minDistance = cockpitMode ? cockpitMinDist : ${meta.minDist};
      const curY = getVehicleY();
      const yOff = cockpitMode ? curY - vehicleBaseY : 0;
      lastVehicleY = curY;
      defaultPos.copy(cockpitMode ? inPos : extPos); defaultPos.y += yOff;
      defaultTarget.copy(cockpitMode ? inTarget : extTarget); defaultTarget.y += yOff;
      camReset = true;
    });
    if (isRobotVehicle) {
      const btnCombat = document.getElementById('btnCombat'), btnShield = document.getElementById('btnShield');
      let combatOn = false, shieldOn = false;
      btnCombat?.addEventListener('click', () => {
        combatOn = !combatOn;
        vehicleRig.setCombatMode(combatOn);
        btnCombat.classList.toggle('active', combatOn);
      });
      btnShield?.addEventListener('click', () => {
        shieldOn = !shieldOn;
        vehicleRig.setShieldActive(shieldOn);
        btnShield.classList.toggle('active', shieldOn);
      });
    }

    function updateScene(dt, elapsedTime) {
      for (const r of activeRigs) r.update(dt, elapsedTime, currentPose);
      if (cockpitMode) {
        const vy = getVehicleY(), dy = vy - lastVehicleY; lastVehicleY = vy;
        if (Math.abs(dy) > 0.0001) { camera.position.y += dy; controls.target.y += dy; defaultPos.y += dy; defaultTarget.y += dy; }
      } else { lastVehicleY = getVehicleY(); }
      crewA.update(dt, elapsedTime, boarding === 'inside', currentPose);
      crewB.update(dt, elapsedTime, boarding === 'inside', currentPose);
    }`
        : `
    function updateScene(dt, elapsedTime) {
      for (const r of activeRigs) r.update(dt, elapsedTime, currentPose);
    }`
    }
  `;

  return buildStandaloneShell(meta, controlsHtml, '', sceneJs);
}

// ===========================================================================
// 3. KELOMPOK SENJATA STANDALONE HTML (per senjata & semua senjata)
// ===========================================================================
export function buildSenjataHtml(target: SenjataId | 'senjata'): string {
  const meta = SENJATA_META[target];
  const controlsHtml = `
  <div class="dock-wrap">
    <div class="dock">
      <div class="seg" role="group" aria-label="Mode Senjata">
        <button class="btn active" data-pose="idle">Idle</button>
        <button class="btn" data-pose="walk">Putar 360</button>
        <button class="btn" data-pose="wave">Tembak / Aksi</button>
      </div>
    </div>
  </div>`;

  const sceneJs = `
    function makeWoodTex(base, dark) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128; const ctx = c.getContext('2d');
      ctx.fillStyle = base; ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = dark; for (let y = 0; y < 128; y += 8) ctx.fillRect(0, y, 128, 2 + ((y * 7) % 3));
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t;
    }

    const matSteel = new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.34, metalness: 0.72 });
    const matSteelLight = new THREE.MeshStandardMaterial({ color: 0x8e99a6, roughness: 0.24, metalness: 0.85 });
    const matGunmetal = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.44, metalness: 0.58 });
    const matOlive = new THREE.MeshStandardMaterial({ color: 0x4b5539, roughness: 0.68, metalness: 0.14 });
    const matWoodAk = new THREE.MeshStandardMaterial({ map: makeWoodTex('#995224', '#6b3413'), roughness: 0.62 });
    const matWoodM14 = new THREE.MeshStandardMaterial({ map: makeWoodTex('#6e4126', '#4a2915'), roughness: 0.6 });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.28, metalness: 0.76 });
    const matCrimson = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62 });
    const matStand = new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.72, metalness: 0.25 });
    const matStandTrim = new THREE.MeshStandardMaterial({ color: 0x525b68, roughness: 0.45, metalness: 0.5 });
    const matFlash = new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.92 });
    const matLaser = new THREE.MeshBasicMaterial({ color: 0xff2b2b, transparent: true, opacity: 0.75 });
    const matPlasmaCore = new THREE.MeshStandardMaterial({ color: 0x52f2ff, emissive: 0x0ec6f5, emissiveIntensity: 1.8, roughness: 0.12 });
    const matPlasmaGlass = new THREE.MeshStandardMaterial({ color: 0x7ef7ff, transparent: true, opacity: 0.35, roughness: 0.08 });
    const matScopeGlass = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.1, metalness: 0.6 });

    function buildStand(parent, width, depth = 0.72) {
      addBox(parent, width, 0.12, depth, matStand, 0, 0.06, 0, 0.025);
      addBox(parent, width - 0.1, 0.05, depth - 0.1, matStandTrim, 0, 0.135, 0, 0.015);
    }

    function attachWeaponMotion(pivot, baseY, flashMesh, plasmaRing, spinOnIdle) {
      return (dt, elapsed, pose) => {
        const hover = baseY + Math.sin(elapsed * 2.2) * 0.06;
        pivot.position.y = damp(pivot.position.y, hover, 6, dt);
        if (pose === 'walk') {
          pivot.rotation.y += dt * 1.4;
          pivot.rotation.z = damp(pivot.rotation.z, 0.12, 6, dt);
        } else if (pose === 'wave') {
          pivot.rotation.y = damp(pivot.rotation.y, 0, 6, dt);
          const recoil = Math.sin(elapsed * 24) > 0.72 ? -0.09 : 0;
          pivot.position.x = damp(pivot.position.x, recoil, 18, dt);
          pivot.rotation.z = damp(pivot.rotation.z, Math.sin(elapsed * 24) > 0.72 ? 0.08 : 0, 18, dt);
        } else {
          pivot.position.x = damp(pivot.position.x, 0, 8, dt);
          pivot.rotation.z = damp(pivot.rotation.z, 0.04 * Math.sin(elapsed * 1.4), 6, dt);
          pivot.rotation.y = spinOnIdle ? pivot.rotation.y + dt * 0.35 : damp(pivot.rotation.y, Math.sin(elapsed * 0.8) * 0.18, 5, dt);
        }
        if (flashMesh) {
          const firing = pose === 'wave' && Math.sin(elapsed * 26) > 0.35;
          flashMesh.visible = firing;
          if (firing) {
            const fs = 0.85 + Math.abs(Math.sin(elapsed * 40)) * 0.55;
            flashMesh.scale.set(fs, fs, fs);
          }
        }
        if (plasmaRing) plasmaRing.rotation.x += dt * (pose === 'wave' ? 9.0 : 2.2);
      };
    }

    function buildPistol() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.0, 0.65); buildStand(root, 1.45, 0.66);
      const pivot = new THREE.Group(); pivot.position.set(0, 1.15, 0); root.add(pivot);
      addBox(pivot, 1.38, 0.28, 0.24, matSteel, 0.08, 0.22, 0, 0.03);
      addBox(pivot, 0.12, 0.10, 0.26, matSteelLight, -0.42, 0.22, 0, 0.015);
      addBox(pivot, 0.10, 0.08, 0.08, matPlasmaCore, -0.50, 0.38, 0, 0.01);
      addBox(pivot, 0.07, 0.08, 0.07, matPlasmaCore, 0.66, 0.38, 0, 0.01);
      addBox(pivot, 1.24, 0.14, 0.22, matGunmetal, 0.02, 0.04, 0, 0.02);
      addBox(pivot, 0.24, 0.13, 0.13, matSteelLight, 0.80, 0.20, 0, 0.025);
      addBox(pivot, 0.42, 0.11, 0.18, matOlive, 0.36, -0.07, 0, 0.02);
      addBox(pivot, 0.06, 0.06, 0.06, matLaser, 0.58, -0.07, 0, 0.01);
      addBox(pivot, 0.36, 0.78, 0.23, matGunmetal, -0.46, -0.34, 0, 0.04, 0, 0, -0.22);
      addBox(pivot, 0.30, 0.56, 0.25, matOlive, -0.46, -0.34, 0, 0.02, 0, 0, -0.22);
      addBox(pivot, 0.38, 0.10, 0.24, matSteel, -0.56, -0.74, 0, 0.02, 0, 0, -0.22);
      addBox(pivot, 0.36, 0.06, 0.10, matGunmetal, -0.10, -0.18, 0, 0.01);
      addBox(pivot, 0.06, 0.18, 0.09, matGunmetal, 0.06, -0.10, 0, 0.01);
      addBox(pivot, 0.05, 0.14, 0.07, matSteelLight, -0.16, -0.08, 0, 0.01, 0, 0, 0.25);
      const flash = new THREE.Group(); flash.position.set(1.06, 0.20, 0); flash.visible = false; pivot.add(flash);
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 8), matFlash); f1.rotation.z = -Math.PI * 0.5; flash.add(f1);
      return { id: 'pistol', root, contactShadow, update: attachWeaponMotion(pivot, 1.15, flash, null, false) };
    }

    function buildAk47() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.65, 0.68); buildStand(root, 2.7, 0.72);
      const pivot = new THREE.Group(); pivot.position.set(0, 1.25, 0); root.add(pivot);
      addBox(pivot, 0.92, 0.34, 0.20, matWoodAk, -1.24, -0.04, 0, 0.035, 0, 0, 0.14);
      addBox(pivot, 0.08, 0.38, 0.22, matSteel, -1.70, -0.10, 0, 0.015, 0, 0, 0.14);
      addBox(pivot, 1.12, 0.34, 0.24, matSteel, -0.26, 0.08, 0, 0.03);
      addBox(pivot, 1.04, 0.14, 0.20, matGunmetal, -0.28, 0.26, 0, 0.03);
      addBox(pivot, 0.26, 0.54, 0.20, matWoodAk, -0.66, -0.28, 0, 0.035, 0, 0, -0.24);
      addBox(pivot, 0.28, 0.52, 0.20, matGunmetal, 0.12, -0.30, 0, 0.025, 0, 0, 0.18);
      addBox(pivot, 0.28, 0.42, 0.20, matSteel, 0.28, -0.66, 0, 0.025, 0, 0, 0.44);
      addBox(pivot, 0.78, 0.22, 0.22, matWoodAk, 0.68, 0.08, 0, 0.03);
      addBox(pivot, 0.64, 0.14, 0.16, matWoodAk, 0.64, 0.26, 0, 0.025);
      addBox(pivot, 1.24, 0.11, 0.11, matSteel, 1.32, 0.12, 0, 0.02);
      addBox(pivot, 0.54, 0.09, 0.10, matGunmetal, 1.14, 0.27, 0, 0.02);
      addBox(pivot, 0.10, 0.26, 0.08, matSteel, 1.66, 0.26, 0, 0.015);
      addBox(pivot, 0.20, 0.14, 0.14, matSteelLight, 1.94, 0.12, 0, 0.02);
      const flash = new THREE.Group(); flash.position.set(2.26, 0.12, 0); flash.visible = false; pivot.add(flash);
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.68, 8), matFlash); f1.rotation.z = -Math.PI * 0.5; flash.add(f1);
      return { id: 'ak47', root, contactShadow, update: attachWeaponMotion(pivot, 1.25, flash, null, false) };
    }

    function buildSniper() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(2.2, 0.72); buildStand(root, 3.6, 0.76);
      const pivot = new THREE.Group(); pivot.position.set(0, 1.28, 0); root.add(pivot);
      addBox(pivot, 1.15, 0.34, 0.24, matOlive, -1.48, 0.0, 0, 0.04);
      addBox(pivot, 0.44, 0.16, 0.22, matGunmetal, -1.42, 0.22, 0, 0.03);
      addBox(pivot, 0.10, 0.40, 0.26, matGunmetal, -2.06, -0.02, 0, 0.02);
      addBox(pivot, 1.38, 0.32, 0.26, matOlive, -0.22, 0.04, 0, 0.03);
      addBox(pivot, 0.96, 0.24, 0.22, matSteel, -0.18, 0.12, 0, 0.025);
      addBox(pivot, 0.08, 0.08, 0.22, matSteelLight, -0.50, 0.14, 0.18, 0.02);
      addBox(pivot, 0.26, 0.50, 0.20, matGunmetal, -0.82, -0.28, 0, 0.03, 0, 0, -0.22);
      addBox(pivot, 0.42, 0.36, 0.20, matGunmetal, -0.12, -0.24, 0, 0.025);
      addBox(pivot, 2.08, 0.14, 0.14, matSteel, 1.38, 0.12, 0, 0.025);
      addBox(pivot, 0.38, 0.22, 0.20, matGunmetal, 2.48, 0.12, 0, 0.025);
      addBox(pivot, 0.10, 0.22, 0.14, matGunmetal, -0.46, 0.34, 0, 0.015);
      addBox(pivot, 0.10, 0.22, 0.14, matGunmetal, 0.10, 0.34, 0, 0.015);
      addCyl(pivot, 0.11, 0.11, 1.24, 12, matGunmetal, -0.18, 0.48, 0, 0, 0, Math.PI * 0.5);
      addCyl(pivot, 0.15, 0.11, 0.28, 12, matSteel, 0.46, 0.48, 0, 0, 0, Math.PI * 0.5, false);
      addCyl(pivot, 0.13, 0.13, 0.04, 12, matScopeGlass, 0.60, 0.48, 0, 0, 0, Math.PI * 0.5, false);
      addBox(pivot, 0.08, 0.54, 0.08, matSteel, 1.06, -0.26, 0.16, 0.015, 0.32, 0, -0.18);
      addBox(pivot, 0.08, 0.54, 0.08, matSteel, 1.06, -0.26, -0.16, 0.015, -0.32, 0, -0.18);
      const flash = new THREE.Group(); flash.position.set(2.96, 0.12, 0); flash.visible = false; pivot.add(flash);
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.92, 8), matFlash); f1.rotation.z = -Math.PI * 0.5; flash.add(f1);
      return { id: 'sniper', root, contactShadow, update: attachWeaponMotion(pivot, 1.28, flash, null, false) };
    }

    function buildM14() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.85, 0.68); buildStand(root, 3.0, 0.72);
      const pivot = new THREE.Group(); pivot.position.set(0, 1.22, 0); root.add(pivot);
      addBox(pivot, 1.02, 0.32, 0.22, matWoodM14, -1.26, -0.06, 0, 0.04, 0, 0, 0.14);
      addBox(pivot, 0.09, 0.36, 0.23, matSteel, -1.78, -0.14, 0, 0.015, 0, 0, 0.14);
      addBox(pivot, 1.88, 0.26, 0.24, matWoodM14, 0.04, 0.0, 0, 0.035);
      addBox(pivot, 0.88, 0.22, 0.22, matSteel, -0.26, 0.18, 0, 0.025);
      addBox(pivot, 0.86, 0.14, 0.20, matGunmetal, 0.66, 0.20, 0, 0.025);
      addBox(pivot, 0.34, 0.44, 0.19, matGunmetal, 0.06, -0.28, 0, 0.02);
      addBox(pivot, 1.18, 0.10, 0.10, matSteel, 1.48, 0.14, 0, 0.02);
      addBox(pivot, 0.26, 0.13, 0.13, matGunmetal, 2.08, 0.14, 0, 0.02);
      addBox(pivot, 0.08, 0.20, 0.07, matSteel, 1.88, 0.26, 0, 0.01);
      addBox(pivot, 0.28, 0.12, 0.10, matSteel, -0.52, -0.18, 0, 0.015);
      const flash = new THREE.Group(); flash.position.set(2.42, 0.14, 0); flash.visible = false; pivot.add(flash);
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 8), matFlash); f1.rotation.z = -Math.PI * 0.5; flash.add(f1);
      return { id: 'm14', root, contactShadow, update: attachWeaponMotion(pivot, 1.22, flash, null, false) };
    }

    function buildPisau() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.05, 0.65); buildStand(root, 1.5, 0.66);
      const pivot = new THREE.Group(); pivot.position.set(0, 1.15, 0); pivot.rotation.z = 0.24; root.add(pivot);
      addBox(pivot, 1.18, 0.28, 0.06, matSteel, 0.42, 0, 0, 0.012);
      addBox(pivot, 1.12, 0.07, 0.07, matSteelLight, 0.42, -0.12, 0, 0.008);
      addBox(pivot, 0.34, 0.22, 0.055, matSteelLight, 1.06, -0.02, 0, 0.01, 0, 0, -0.35);
      for (let s = 0; s < 5; s++) addBox(pivot, 0.07, 0.07, 0.065, matSteelLight, s * 0.14, 0.16, 0, 0.008);
      addBox(pivot, 0.10, 0.48, 0.18, matGunmetal, -0.20, 0, 0, 0.018);
      addBox(pivot, 0.68, 0.24, 0.15, matOlive, -0.58, 0, 0, 0.035);
      for (let g = 0; g < 5; g++) addBox(pivot, 0.06, 0.26, 0.16, matGunmetal, -0.34 - g * 0.12, 0, 0, 0.01);
      addBox(pivot, 0.12, 0.28, 0.18, matSteelLight, -0.96, 0, 0, 0.02);
      return { id: 'pisau', root, contactShadow, update: attachWeaponMotion(pivot, 1.15, null, null, true) };
    }

    function buildTombak() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.15, 0.8); buildStand(root, 1.55, 0.78);
      const pivot = new THREE.Group(); pivot.position.set(0, 2.08, 0); pivot.rotation.z = -0.18; root.add(pivot);
      addCyl(pivot, 0.065, 0.065, 3.05, 10, matWoodM14, 0, -0.35, 0);
      addBox(pivot, 0.19, 0.18, 0.19, matGold, 0, -1.86, 0, 0.03);
      addBox(pivot, 0.16, 0.14, 0.16, matSteelLight, 0, -1.0, 0, 0.02);
      addBox(pivot, 0.28, 0.26, 0.24, matGold, 0, 1.12, 0, 0.04);
      addBox(pivot, 0.10, 0.56, 0.10, matCrimson, 0.16, 0.78, 0, 0.02, 0, 0, 0.18);
      addBox(pivot, 0.10, 0.44, 0.10, matCrimson, -0.15, 0.82, 0, 0.02, 0, 0, -0.16);
      addBox(pivot, 0.34, 1.18, 0.075, matSteelLight, 0.06, 1.76, 0, 0.02, 0, 0, -0.06);
      addBox(pivot, 0.22, 0.74, 0.065, matSteel, -0.06, 1.62, 0, 0.015);
      addBox(pivot, 0.24, 0.52, 0.06, matSteelLight, 0.08, 2.40, 0, 0.015, 0, 0, 0.28);
      return { id: 'tombak', root, contactShadow, update: attachWeaponMotion(pivot, 2.08, null, null, true) };
    }

    function buildPlasma() {
      const root = new THREE.Group(); scene.add(root);
      const contactShadow = makeShadow(1.75, 0.74); buildStand(root, 2.85, 0.76);
      const pivot = new THREE.Group(); pivot.position.set(0, 1.26, 0); root.add(pivot);
      addBox(pivot, 0.90, 0.36, 0.28, matGunmetal, -1.16, 0.02, 0, 0.05);
      addBox(pivot, 0.14, 0.44, 0.30, matSteel, -1.62, 0.02, 0, 0.03);
      addBox(pivot, 1.24, 0.42, 0.34, matSteel, -0.18, 0.08, 0, 0.06);
      addBox(pivot, 0.46, 0.12, 0.36, matPlasmaCore, -0.18, 0.14, 0, 0.02);
      addBox(pivot, 0.26, 0.52, 0.22, matGunmetal, -0.62, -0.32, 0, 0.035, 0, 0, -0.2);
      addBox(pivot, 0.34, 0.46, 0.22, matPlasmaCore, 0.08, -0.34, 0, 0.03, 0, 0, 0.14);
      addBox(pivot, 0.38, 0.10, 0.25, matGunmetal, 0.14, -0.56, 0, 0.02, 0, 0, 0.14);
      addBox(pivot, 1.28, 0.10, 0.18, matGunmetal, 1.06, 0.24, 0, 0.02);
      addBox(pivot, 1.28, 0.10, 0.18, matGunmetal, 1.06, -0.06, 0, 0.02);
      addCyl(pivot, 0.085, 0.085, 1.26, 12, matPlasmaCore, 1.06, 0.09, 0, 0, 0, Math.PI * 0.5, false);
      addCyl(pivot, 0.145, 0.145, 1.22, 12, matPlasmaGlass, 1.06, 0.09, 0, 0, 0, Math.PI * 0.5, false);
      const ringGroup = new THREE.Group(); ringGroup.position.set(1.12, 0.09, 0); pivot.add(ringGroup);
      for (let i = -1; i <= 1; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 8, 16), matPlasmaCore);
        ring.rotation.y = Math.PI * 0.5; ring.position.x = i * 0.36; ringGroup.add(ring);
      }
      addBox(pivot, 0.42, 0.14, 0.22, matGunmetal, -0.10, 0.36, 0, 0.02);
      addBox(pivot, 0.04, 0.18, 0.20, matPlasmaGlass, -0.10, 0.50, 0, 0.01);
      addBox(pivot, 0.05, 0.05, 0.05, matPlasmaCore, -0.10, 0.50, 0, 0.01);
      const flash = new THREE.Group(); flash.position.set(2.02, 0.09, 0); flash.visible = false; pivot.add(flash);
      const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), matPlasmaCore); f1.scale.set(1.8, 0.85, 0.85); flash.add(f1);
      return { id: 'plasma', root, contactShadow, update: attachWeaponMotion(pivot, 1.26, flash, ringGroup, false) };
    }

    const BUILDERS = {
      pistol: buildPistol,
      ak47: buildAk47,
      sniper: buildSniper,
      m14: buildM14,
      pisau: buildPisau,
      tombak: buildTombak,
      plasma: buildPlasma,
    };
    const GROUP_SPOTS = {
      sniper: [-4.4, -1.5, 0.08],
      tombak: [0.0, -1.8, 0.0],
      m14: [4.2, -1.45, -0.08],
      pistol: [-5.1, 1.5, 0.16],
      ak47: [-1.85, 1.45, 0.06],
      plasma: [2.15, 1.45, -0.06],
      pisau: [5.35, 1.55, -0.18],
    };

    const TARGET = ${JSON.stringify(target)};
    const activeRigs = [];
    if (TARGET === 'senjata') {
      for (const [id, fn] of Object.entries(BUILDERS)) {
        const rig = fn();
        const [tx, tz, tr] = GROUP_SPOTS[id];
        rig.root.position.set(tx, 0, tz); rig.root.rotation.y = tr; rig.contactShadow.position.set(tx, 0.012, tz);
        activeRigs.push(rig);
      }
    } else {
      activeRigs.push(BUILDERS[TARGET]());
    }

    let currentPose = 'idle';
    const poseBtns = Array.from(document.querySelectorAll('[data-pose]'));
    poseBtns.forEach(b => b.addEventListener('click', () => { currentPose = b.dataset.pose; poseBtns.forEach(x => x.classList.toggle('active', x === b)); }));

    function updateScene(dt, elapsedTime) {
      for (const r of activeRigs) r.update(dt, elapsedTime, currentPose);
    }
  `;

  return buildStandaloneShell(meta, controlsHtml, '', sceneJs);
}
