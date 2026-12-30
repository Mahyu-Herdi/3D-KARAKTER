import * as THREE from 'three';
import { createTaniMaterials } from './taniMaterials';
import {
  buildCangkul,
  buildCaping,
  buildController,
  buildDrone,
  buildHarvester,
  buildIoTSensor,
  buildSabit,
  buildSemprot,
  buildTablet,
  buildThresher,
  buildTraktor,
  buildTransplanter,
  makeShadowMesh,
  type BuiltTaniProp,
} from './taniPropsPart1';
import {
  buildIkanJagungBakar,
  buildIkanTelur,
  buildKarung,
  buildKopi,
  buildMejaMakan,
  buildNasiPanas,
  buildSambal,
  buildSaung,
  buildSawahHijau,
  buildSawahKuning,
  buildSawahLumpur,
} from './taniPropsPart2';
import type { TaniId } from '../../types';

export interface TaniRig {
  id: TaniId;
  root: THREE.Group;
  contactShadow: THREE.Mesh;
  targetX: number;
  targetZ: number;
  targetRotY: number;
  update: (dt: number, elapsed: number) => void;
  updateOperate?: (
    dt: number,
    elapsed: number,
    speed: number,
    active: boolean,
    flying?: boolean,
  ) => void;
}

export interface TaniGroupController {
  rigs: TaniRig[];
  byId: Record<TaniId, TaniRig>;
  dispose: () => void;
}

export function buildTaniGroup(
  scene: THREE.Scene,
  contactTex: THREE.Texture,
  maxAniso: number,
  initialShadowOpacity: number,
): TaniGroupController {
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

  const mats = createTaniMaterials(maxAniso);
  const shadowPlaneGeo = trackGeo(new THREE.PlaneGeometry(2.0, 2.0));

  const builders: Array<[TaniId, BuiltTaniProp]> = [
    // 1. Tradisional (Level Dasar)
    ['cangkul', buildCangkul(mats, trackGeo)],
    ['sabit', buildSabit(mats, trackGeo)],
    ['semprot', buildSemprot(mats, trackGeo)],
    ['thresher', buildThresher(mats, trackGeo)],
    ['caping', buildCaping(mats, trackGeo)],
    // 2. Modern (Level Upgrade)
    ['traktor', buildTraktor(mats, trackGeo)],
    ['transplanter', buildTransplanter(mats, trackGeo)],
    ['drone', buildDrone(mats, trackGeo)],
    ['controller', buildController(mats, trackGeo)],
    ['harvester', buildHarvester(mats, trackGeo)],
    // 3. Smart Farming (Level Futuristik)
    ['iot', buildIoTSensor(mats, trackGeo)],
    ['tablet', buildTablet(mats, trackGeo)],
    // 4. Lingkungan & Pendukung
    ['saung', buildSaung(mats, trackGeo)],
    ['kopi', buildKopi(mats, trackGeo, trackMat)],
    ['sawah_lumpur', buildSawahLumpur(mats, trackGeo)],
    ['sawah_hijau', buildSawahHijau(mats, trackGeo)],
    ['sawah_kuning', buildSawahKuning(mats, trackGeo)],
    ['karung', buildKarung(mats, trackGeo)],
    // 5. Ending (Meja Makan)
    ['meja_makan', buildMejaMakan(mats, trackGeo, trackMat)],
    ['nasi_panas', buildNasiPanas(mats, trackGeo, trackMat)],
    ['sambal', buildSambal(mats, trackGeo)],
    ['ikan_telur', buildIkanTelur(mats, trackGeo)],
    ['ikan_jagung_bakar', buildIkanJagungBakar(mats, trackGeo, trackMat, trackTex)],
  ];

  const rigs: TaniRig[] = [];
  const byId = {} as Record<TaniId, TaniRig>;

  builders.forEach(([id, built]) => {
    const contactShadow = makeShadowMesh(
      shadowPlaneGeo,
      contactTex,
      initialShadowOpacity,
      built.shadowScale[0],
      built.shadowScale[1],
      trackMat,
    );
    scene.add(built.root);
    scene.add(contactShadow);

    const rig: TaniRig = {
      id,
      root: built.root,
      contactShadow,
      targetX: 0,
      targetZ: 0,
      targetRotY: 0,
      update: (dt: number, elapsed: number) => {
        if (built.animate) {
          built.animate(dt, elapsed);
        }
      },
      updateOperate: built.updateOperate,
    };
    rigs.push(rig);
    byId[id] = rig;
  });

  return {
    rigs,
    byId,
    dispose() {
      rigs.forEach((rig) => {
        scene.remove(rig.root);
        scene.remove(rig.contactShadow);
      });
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      disposablesTex.forEach((t) => t.dispose());
      mats.dispose();
    },
  };
}
