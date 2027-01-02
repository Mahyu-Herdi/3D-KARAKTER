import * as THREE from 'three';
import { createLokasiMaterials } from './lokasiMaterials';
import { buildUnifiedLokasiStudio } from './lokasiStudio';
import type { DoorId } from './studioCollision';
import type { RiverFishSystem } from './riverFish';

export interface LokasiRig {
  root: THREE.Group;
  update: (dt: number, elapsed: number) => void;
  setRoofOpen: (open: boolean) => void;
  setHouseAutoRoof?: (x: number, y: number, z: number) => boolean;
  setDoorOpen: (doorId: DoorId, open: boolean) => void;
  setPangkalanStage?: (stage: 0 | 1 | 2 | 3) => void;
  setHangarDoorOpen?: (open: boolean) => void;
  getPangkalanState?: () => { stage: 0 | 1 | 2 | 3; hangarDoorOpen: boolean };
  setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
  updateCulling?: (camera: THREE.Camera, lightPreviewMode?: boolean) => void;
  fishSystem?: RiverFishSystem;
}

export interface LokasiGroupController {
  studio: LokasiRig;
  dispose: () => void;
}

/**
 * Mounts the single unified "Studio Desa & Sawah" world with the grand walk-in
 * Rumah Desa Besar (Ruang Tamu, Ruang Makan, Kamar Tidur, Toilet), toggleable
 * terracotta roof, interactive openable/closable doors, and Pangkalan ERBEA.
 */
export function buildLokasiGroup(
  scene: THREE.Scene,
  maxAniso: number,
  isSoftwareGl = false,
): LokasiGroupController {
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

  const mats = createLokasiMaterials(maxAniso);
  const built = buildUnifiedLokasiStudio(mats, maxAniso, trackGeo, trackMat, trackTex, isSoftwareGl);
  built.root.visible = false;
  scene.add(built.root);

  const studio: LokasiRig = {
    root: built.root,
    fishSystem: built.fishSystem,
    update: (dt: number, elapsed: number) => {
      mats.updateWind(elapsed);
      built.animate(dt, elapsed);
    },
    setRoofOpen: (open: boolean) => {
      built.setRoofOpen?.(open);
    },
    setHouseAutoRoof: (x: number, y: number, z: number) => {
      return built.setHouseAutoRoof?.(x, y, z) ?? false;
    },
    setDoorOpen: (doorId: DoorId, open: boolean) => {
      built.setDoorOpen?.(doorId, open);
    },
    setPangkalanStage: (stage: 0 | 1 | 2 | 3) => {
      built.setPangkalanStage?.(stage);
    },
    setHangarDoorOpen: (open: boolean) => {
      built.setHangarDoorOpen?.(open);
    },
    getPangkalanState: () =>
      built.getPangkalanState?.() ?? { stage: 3, hangarDoorOpen: false },
    setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => {
      built.setAtmosphere?.(wSiang, wSore, wMalam);
    },
    updateCulling: (camera: THREE.Camera, lightPreviewMode?: boolean) => {
      built.updateCulling?.(camera, lightPreviewMode);
    },
  };

  return {
    studio,
    dispose() {
      scene.remove(built.root);
      built.dispose?.();
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      disposablesTex.forEach((t) => t.dispose());
      mats.dispose();
    },
  };
}
