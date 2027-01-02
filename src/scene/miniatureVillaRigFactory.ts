import * as THREE from 'three';
import { createProceduralSurfaceMaps, type ProceduralSurfaceMapSet } from './proceduralMaps';
import { buildSmoothBayuRigParts } from './smoothBayu';
import { buildSmoothZezenRigParts } from './smoothZezen';
import { buildSmoothBudiRigParts, buildSmoothDekDunRigParts } from './smoothCastMembers';
import type { SharedFaceMats } from './smoothHelpers';

export type MiniatureVillaCharacterId = 'bayu' | 'budi' | 'zezen' | 'dekdun';

export interface MiniatureVillaCastOptions {
  /** Existing ERBEA logo texture used by Bayu's original rig. */
  erbeaLogoTex: THREE.Texture;
  /** Existing ERBEA back-print texture used by Bayu's original rig. */
  erbeaBackTex: THREE.Texture;
  maxAniso?: number;
  blushOpacity?: number;
  /** Pass a shared map set when the caller owns its lifecycle. */
  surfaceMaps?: ProceduralSurfaceMapSet;
}

export interface MiniatureVillaCharacter {
  id: MiniatureVillaCharacterId;
  root: THREE.Group;
  /** Original builder return value; kept intact so its animation controls remain available. */
  parts: unknown;
}

export interface MiniatureVillaCast {
  group: THREE.Group;
  characters: Record<MiniatureVillaCharacterId, MiniatureVillaCharacter>;
  surfaceMaps: ProceduralSurfaceMapSet;
  dispose(): void;
}

/**
 * Builds the four existing repository characters in an isolated group.
 * This is browser-only because the original Budi and Dek Dun rigs create canvas textures.
 * Existing characterScene.ts and the interactive viewer are left untouched.
 */
export function createMiniatureVillaCast(options: MiniatureVillaCastOptions): MiniatureVillaCast {
  const maxAniso = options.maxAniso ?? 8;
  const blushOpacity = options.blushOpacity ?? 0.42;
  const ownsSurfaceMaps = !options.surfaceMaps;
  const surfaceMaps = options.surfaceMaps ?? createProceduralSurfaceMaps(maxAniso);

  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const generatedTextures = new Set<THREE.Texture>();

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.add(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(material: T): T => {
    materials.add(material);
    return material;
  };
  const trackTex = <T extends THREE.Texture>(texture: T): T => {
    generatedTextures.add(texture);
    return texture;
  };

  const sharedFaceMats: SharedFaceMats = {
    eyeWhite: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0xfffdf8, roughness: 0.22, clearcoat: 0.7,
    })),
    pupil: trackMat(new THREE.MeshPhysicalMaterial({
      color: 0x211914, roughness: 0.12, clearcoat: 1,
    })),
    catchlight: trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff })),
    mouthDark: trackMat(new THREE.MeshStandardMaterial({ color: 0x321a1a, roughness: 0.9 })),
    mouthLip: trackMat(new THREE.MeshStandardMaterial({ color: 0xb96f68, roughness: 0.62 })),
    teeth: trackMat(new THREE.MeshStandardMaterial({ color: 0xfff5df, roughness: 0.28 })),
    tongue: trackMat(new THREE.MeshStandardMaterial({ color: 0xd66c76, roughness: 0.55 })),
  };

  const group = new THREE.Group();
  group.name = 'ZezenMiniatureVillaCast';

  const makeRoot = (id: MiniatureVillaCharacterId, x: number, z: number, yaw = 0) => {
    const root = new THREE.Group();
    root.name = `Character_${id}`;
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    group.add(root);
    return root;
  };

  try {
    const bayuRoot = makeRoot('bayu', -2.15, 1.2, 0.18);
    const bayuParts = buildSmoothBayuRigParts({
      root: bayuRoot, trackGeo, trackMat, surfaceMaps,
      erbeaLogoTex: options.erbeaLogoTex,
      erbeaBackTex: options.erbeaBackTex,
      blushOpacity, sharedFaceMats,
    });

    const budiRoot = makeRoot('budi', 2.05, 1.25, -0.18);
    const budiParts = buildSmoothBudiRigParts({
      root: budiRoot, trackGeo, trackMat, trackTex, maxAniso,
      surfaceMaps, blushOpacity, sharedFaceMats,
    });

    const zezenRoot = makeRoot('zezen', -1.35, -1.75, 0.28);
    const zezenParts = buildSmoothZezenRigParts({
      root: zezenRoot, trackGeo, trackMat, surfaceMaps,
      blushOpacity, sharedFaceMats,
    });

    const dekDunRoot = makeRoot('dekdun', 1.35, -1.75, -0.28);
    const dekDunParts = buildSmoothDekDunRigParts({
      root: dekDunRoot, trackGeo, trackMat, trackTex, maxAniso,
      surfaceMaps, blushOpacity, sharedFaceMats,
    });

    const characters: Record<MiniatureVillaCharacterId, MiniatureVillaCharacter> = {
      bayu: { id: 'bayu', root: bayuRoot, parts: bayuParts },
      budi: { id: 'budi', root: budiRoot, parts: budiParts },
      zezen: { id: 'zezen', root: zezenRoot, parts: zezenParts },
      dekdun: { id: 'dekdun', root: dekDunRoot, parts: dekDunParts },
    };

    return {
      group,
      characters,
      surfaceMaps,
      dispose() {
        geometries.forEach((geometry) => geometry.dispose());
        materials.forEach((material) => material.dispose());
        generatedTextures.forEach((texture) => texture.dispose());
        if (ownsSurfaceMaps) surfaceMaps.dispose();
      },
    };
  } catch (error) {
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    generatedTextures.forEach((texture) => texture.dispose());
    if (ownsSurfaceMaps) surfaceMaps.dispose();
    throw error;
  }
}
