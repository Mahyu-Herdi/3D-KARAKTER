import * as THREE from 'three';

export interface WeaponsFxInstance {
  group: THREE.Group;
  plasmaRifle: THREE.Group;
  explosionGroup: THREE.Group;
  triggerExplosion: () => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

interface FragmentParticle {
  mesh: THREE.Mesh;
  dir: THREE.Vector3;
  speed: number;
  rotSpeed: THREE.Vector3;
  scale: number;
}

export function buildWeaponsFxSet(): WeaponsFxInstance {
  const group = new THREE.Group();
  group.name = 'WeaponsFxSet';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Neon Blue Plasma/Laser Weapon
  const plasmaRifle = new THREE.Group();
  plasmaRifle.name = 'NeonPlasmaBlaster';

  const matGunMetal = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.28, metalness: 0.78 }),
  );
  const matTrimWhite = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdce4ed, roughness: 0.35, metalness: 0.25 }),
  );
  const matPlasmaCore = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38d8ff,
      emissive: 0x1cb5ff,
      emissiveIntensity: 1.85,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );

  const receiver = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.14, 0.56)),
    matGunMetal,
  );
  receiver.position.set(0, 0.22, 0);
  receiver.castShadow = true;
  plasmaRifle.add(receiver);

  const shroud = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.125, 0.08, 0.38)),
    matTrimWhite,
  );
  shroud.position.set(0, 0.28, 0.14);
  shroud.castShadow = true;
  plasmaRifle.add(shroud);

  const barrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.36, 8)),
    matGunMetal,
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.22, 0.44);
  plasmaRifle.add(barrel);

  const coreTube = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 8)),
    matPlasmaCore,
  );
  coreTube.rotation.x = Math.PI / 2;
  coreTube.position.set(0, 0.24, 0.16);
  plasmaRifle.add(coreTube);

  const coilGeo = trackGeo(new THREE.TorusGeometry(0.042, 0.008, 6, 12));
  [0.34, 0.43, 0.52].forEach((cz) => {
    const coil = new THREE.Mesh(coilGeo, matPlasmaCore);
    coil.position.set(0, 0.22, cz);
    plasmaRifle.add(coil);
  });

  const grip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.18, 0.095)),
    matGunMetal,
  );
  grip.position.set(0, 0.1, -0.14);
  grip.rotation.x = 0.22;
  plasmaRifle.add(grip);

  // Laser beam pulse
  const laserMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x5be3ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const laserBeam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 2.2, 6)),
    laserMat,
  );
  laserBeam.rotation.x = Math.PI / 2;
  laserBeam.position.set(0, 0.22, 1.7);
  plasmaRifle.add(laserBeam);

  group.add(plasmaRifle);

  // 2. Stylized Explosion Cube Fragment Particle Cluster (Orange, Yellow, Blue)
  const explosionGroup = new THREE.Group();
  explosionGroup.name = 'ExplosionParticles';
  explosionGroup.position.set(0, 0.5, 2.8);
  group.add(explosionGroup);

  const paletteHex = [0xff6a24, 0xffc633, 0x3ec5ff];
  const fragMats = paletteHex.map((hex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.5,
        roughness: 0.25,
        metalness: 0.1,
      }),
    ),
  );
  const fragGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.14));

  const particles: FragmentParticle[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 28; i++) {
    const mesh = new THREE.Mesh(fragGeo, fragMats[i % fragMats.length]);
    explosionGroup.add(mesh);

    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.72;
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi) * 0.85 + 0.15,
      Math.sin(phi) * Math.sin(theta),
    ).normalize();

    particles.push({
      mesh,
      dir,
      speed: 1.2 + rand() * 2.1,
      rotSpeed: new THREE.Vector3(
        (rand() - 0.5) * 9,
        (rand() - 0.5) * 9,
        (rand() - 0.5) * 9,
      ),
      scale: 0.55 + rand() * 1.15,
    });
  }

  let burstClock = 0;
  const burstDuration = 1.65;

  return {
    group,
    plasmaRifle,
    explosionGroup,
    triggerExplosion() {
      burstClock = 0;
    },
    update(dt: number, elapsed: number) {
      burstClock = (burstClock + dt) % burstDuration;
      const t = burstClock / burstDuration;

      // Plasma core + beam pulse
      const beamCycle = Math.max(0, Math.sin(elapsed * 4.5));
      matPlasmaCore.emissiveIntensity = 1.4 + beamCycle * 1.1;
      laserMat.opacity = 0.18 + beamCycle * 0.7;
      laserBeam.scale.set(0.75 + beamCycle * 0.55, 1, 0.75 + beamCycle * 0.55);

      // Cube explosion burst
      const fade = Math.max(0, 1 - Math.pow(t, 1.5));
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dist = t * p.speed;
        p.mesh.position.set(
          p.dir.x * dist,
          p.dir.y * dist - 0.85 * t * t,
          p.dir.z * dist,
        );
        p.mesh.rotation.x += p.rotSpeed.x * dt;
        p.mesh.rotation.y += p.rotSpeed.y * dt;
        p.mesh.rotation.z += p.rotSpeed.z * dt;
        p.mesh.scale.setScalar(Math.max(0.001, p.scale * fade));
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
