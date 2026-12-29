import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import T from '../timeline.json';
import { buildCast } from './cast';
import { buildWorld } from './world';
import { godRays, particles } from './fx';
import { SHOTS, hookBayu, hookBudi, makeExtras, type Ctx, type Shot } from './scenes';

// acak yang bisa diulang, supaya tata letak flora sama di setiap render
let seed = 12345;
Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const GRADES = {
  siang: { top: '#4f9fe8', bot: '#d7efff', fog: 0xcfe6f5, sun: 0xfff4df, sunI: 2.5, hemi: 1.05, exp: 1.0, tint: [1.0, 1.0, 1.02], sunPos: [6, 12, 8], w: [1, 0, 0], rays: 0.1 },
  emas:  { top: '#6a9fd6', bot: '#ffdd9a', fog: 0xf3d9a4, sun: 0xffc56a, sunI: 2.9, hemi: 0.85, exp: 1.02, tint: [1.07, 1.0, 0.9], sunPos: [-9, 7, 5], w: [0.35, 0.65, 0], rays: 0.2 },
  sore:  { top: '#5d5a9e', bot: '#ffac62', fog: 0xeaa878, sun: 0xff9848, sunI: 2.6, hemi: 0.65, exp: 1.05, tint: [1.09, 0.98, 0.88], sunPos: [-10, 4.5, 9], w: [0, 1, 0], rays: 0.3 },
} as const;

async function image(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

async function init() {
  const scale = Number(new URLSearchParams(location.search).get('scale') || 1);
  const W = Math.round(1080 * scale), H = Math.round(1920 * scale);
  const [logo, astro, mouth] = await Promise.all([
    image('/assets/erbea/erbea-logo.png'), image('/assets/erbea/erbea-astronaut.png'),
    fetch('/render/audio/mouth.json').then((r) => r.json() as Promise<number[]>),
  ]);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  document.body.appendChild(out);
  const ctx2d = out.getContext('2d')!;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfe6f5, 45, 190);
  const hemi = new THREE.HemisphereLight(0xdcefff, 0x6b5a3a, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 60 });
  scene.add(hemi, sun, sun.target);
  const lamps = [[22, 3.0, -4.6, 14], [21, 2.6, -2.2, 6]].map(([x, y, z, i]) => {
    const l = new THREE.PointLight(0xffb35c, i, 9, 1.6);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1.4) }));
  bulb.position.set(22, 2.75, -5.4);
  scene.add(bulb);

  const skies = Object.fromEntries(Object.entries(GRADES).map(([k, g]) => {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 512;
    const x = c.getContext('2d')!;
    const grad = x.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, g.top); grad.addColorStop(0.55, g.bot); grad.addColorStop(1, g.bot);
    x.fillStyle = grad; x.fillRect(0, 0, 32, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return [k, tex];
  }));

  const aniso = renderer.capabilities.getMaxAnisotropy();
  const w = buildWorld(scene, aniso);
  const { bayu, budi } = buildCast(scene, aniso, logo, astro);
  const extra = makeExtras(scene, w, bayu, budi);
  const fx = { dust: particles(scene, 0xe8c25a, 700, false), mud: particles(scene, 0x5a3f28, 420, false), mist: particles(scene, 0xeaf6ff, 420), steam: particles(scene, 0xffffff, 80) };
  const rays = godRays(scene);

  // pantulan air di petak sawah tempat adegan
  const shader = {
    name: 'PaddyMirror',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP; void main(){ vUv = textureMatrix * vec4(position,1.0); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform vec3 color; uniform float time; varying vec4 vUv; varying vec3 vP; void main(){ vec4 uv = vUv; uv.x += sin(vP.y*9.0+time*2.0)*0.004*uv.w; uv.y += sin(vP.x*7.0+time*1.6)*0.004*uv.w; gl_FragColor = vec4(texture2DProj(tDiffuse,uv).rgb*color, 0.45); }',
  };
  const mirrors = [[-9, 16.5, 14, 14]].map(([x, z, sx, sz]) => {
    const r = new Reflector(new THREE.PlaneGeometry(sx, sz), { shader, color: 0xa89878, textureWidth: W / 2, textureHeight: H / 2 });
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, -0.068, z);
    (r.material as THREE.ShaderMaterial).transparent = true;
    scene.add(r);
    return r;
  });

  const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 600);
  const composer = new EffectComposer(renderer);
  composer.setSize(W, H);
  const bokeh = new BokehPass(scene, camera, { focus: 2, aperture: 0.003, maxblur: 0.008 });
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tint: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform vec3 tint; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse,vUv).rgb*tint; float l = dot(c,vec3(.299,.587,.114)); c = mix(vec3(l),c,1.12); c = (c-0.5)*1.05+0.5; vec2 d = vUv-0.5; c *= 1.0 - dot(d,d)*0.45; gl_FragColor = vec4(c,1.0); }',
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bokeh);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.4, 0.45, 0.92));
  composer.addPass(new OutputPass());
  composer.addPass(grade);

  const dt = 1 / T.fps;
  const talk = (t: number) => (who: 'bayu' | 'budi') => {
    const line = T.dialog.find((d) => d.who === who && t >= d.from && t <= d.to);
    return line ? mouth[Math.round(t * T.fps)] ?? 0 : 0;
  };

  function draw(shot: Shot, t: number) {
    const g = GRADES[shot.grade];
    const k = shot.shake ?? 0;
    camera.position.copy(shot.cam).add(new THREE.Vector3(Math.sin(t * 17) + Math.sin(t * 29), Math.sin(t * 23) + Math.sin(t * 13), 0).multiplyScalar(k * 0.5));
    camera.fov = shot.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(shot.look);
    scene.background = skies[shot.grade];
    (scene.fog as THREE.Fog).color.setHex(g.fog);
    sun.color.setHex(g.sun);
    sun.intensity = g.sunI;
    hemi.intensity = g.hemi;
    sun.target.position.copy(shot.look);
    sun.position.copy(shot.look).add(new THREE.Vector3(...g.sunPos));
    renderer.toneMappingExposure = g.exp;
    w.studio.setAtmosphere?.(g.w[0], g.w[1], g.w[2]);
    lamps.forEach((l, i) => (l.visible = shot.grade === 'sore' && (i === 0 || t > 67)));
    (grade.uniforms.tint.value as THREE.Vector3).set(...(g.tint as unknown as [number, number, number]));
    bokeh.enabled = !!shot.aperture;
    if (shot.aperture) {
      (bokeh.uniforms as any).focus.value = shot.focus;
      (bokeh.uniforms as any).aperture.value = shot.aperture;
    }
    // berkas cahaya di belakang objek, menghadap kamera
    const dir = shot.look.clone().sub(camera.position).normalize();
    rays.mesh.position.copy(shot.look).addScaledVector(dir, 5).add(new THREE.Vector3(-2.5, 4, 0));
    rays.mesh.quaternion.copy(camera.quaternion);
    rays.mesh.rotateZ(0.5);
    rays.mat.opacity = g.rays * (0.85 + Math.sin(t * 0.8) * 0.15);
    rays.mesh.visible = t < 67.5;
    mirrors.forEach((m) => { m.visible = t < 20.15; (m.material as THREE.ShaderMaterial).uniforms.time.value = t; });
    composer.render();
  }

  let last = 0;
  function frame(i: number) {
    const t = i * dt;
    let si = 0;
    T.scenes.forEach((s, k) => { if (t >= s.start) si = k; });
    const sc = T.scenes[si];
    const end = T.scenes[si + 1]?.start ?? T.duration;
    const c: Ctx = { t, dt, start: sc.start, end, u: (t - sc.start) / (end - sc.start), w, bayu, budi, scene, extra, talk: talk(t), ...fx };

    w.studio.animate(dt, t);
    w.tani.rigs.forEach((r) => { r.update(dt, t); r.updateOperate?.(dt, t, r.id === 'traktor' ? 0.5 : 1, true, true); });
    const reset = () => {
      extra.hideAll();
      bayu.root.visible = budi.root.visible = false;
      scene.add(extra.coffee);
      extra.coffee.visible = false;
      Object.values(fx).forEach((p) => p.reset());
    };

    ctx2d.clearRect(0, 0, W, H);
    if (sc.id === 'hook') {
      [hookBudi, hookBayu].forEach((fn, half) => {
        reset();
        draw(fn(c), t);
        const slide = (1 - Math.min(1, t / 0.45)) ** 3 * W * (half ? 1 : -1);
        ctx2d.drawImage(renderer.domElement, 0, H * 0.25, W, H / 2, slide, half * H / 2, W, H / 2);
      });
      ctx2d.fillStyle = '#fff';
      ctx2d.fillRect(0, H / 2 - 4 * scale, W, 8 * scale);
    } else {
      reset();
      draw(SHOTS[sc.id](c), t);
      ctx2d.drawImage(renderer.domElement, 0, 0, W, H);
    }

    // kilatan halus di setiap pergantian adegan
    const since = t - sc.start;
    if (si > 0 && since < 0.22) {
      ctx2d.fillStyle = `rgba(255,246,225,${(1 - since / 0.22) * 0.75})`;
      ctx2d.fillRect(0, 0, W, H);
    }
    last = i;
    return out.toDataURL('image/jpeg', 0.95);
  }

  Object.assign(window, { renderFrame: frame, totalFrames: Math.ceil(T.duration * T.fps), lastFrame: () => last });
}

init().catch((e) => { console.error(e); Object.assign(window, { initError: String(e?.stack || e) }); });
