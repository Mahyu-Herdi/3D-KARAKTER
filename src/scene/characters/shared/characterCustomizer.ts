import * as THREE from 'three';
import type { ExploreActorId } from '../../types';
import type { ProceduralSurfaceMapSet } from '../../rendering/proceduralMaps';

export type CustomizerColorCategory = 'top' | 'bottom' | 'hair' | 'shoes' | 'accent';

export type OptionalAssetSlot =
  | 'glasses'
  | 'hat'
  | 'bag'
  | 'watch'
  | 'necklace'
  | 'shawl'
  | 'mustache';

/**
 * PocketBase-compatible expanded color palette record.
 * Mirrors the `expand.colorPalette` relation shape so a live PocketBase fetch
 * can drop straight in later without changing UI or scene code.
 */
export interface ColorPaletteRecord {
  id: string;
  name: string;
  colors: string[];
}

export interface CustomizerCategory {
  id: CustomizerColorCategory;
  name: string;
  label: string;
  removable: boolean;
  expand: {
    colorPalette: ColorPaletteRecord;
  };
}

export interface OptionalAssetMeta {
  slot: OptionalAssetSlot;
  label: string;
  groupName: string;
}

export interface CharacterCustomization {
  colors: Partial<Record<CustomizerColorCategory, string>>;
  assets: Partial<Record<OptionalAssetSlot, string | null>>;
}

export interface CustomizerSnapshot {
  /** Single shared skin tone across all customized skin parts (null = keep each character's original skin). */
  skinColor: string | null;
  characters: Partial<Record<ExploreActorId, CharacterCustomization>>;
}

export interface CustomizerCategoryMeta {
  id: CustomizerColorCategory;
  label: string;
  colors: string[];
}

export const CUSTOMIZER_STORAGE_KEY = 'erbea_customizer_v1';

export const SKIN_PALETTE: Array<{ hex: string; label: string }> = [
  { hex: '#f3cfb6', label: 'Putih Hangat' },
  { hex: '#e8b896', label: 'Kuning Langsat' },
  { hex: '#dda47d', label: 'Sawo Terang' },
  { hex: '#c68860', label: 'Sawo Matang' },
  { hex: '#a96e4b', label: 'Cokelat Hangat' },
  { hex: '#865336', label: 'Cokelat Tua' },
];

/**
 * Expanded category catalog structured like PocketBase collection records
 * (`categories` with `expand.colorPalette`).
 */
export const CUSTOMIZER_CATEGORIES: CustomizerCategory[] = [
  {
    id: 'top',
    name: 'top',
    label: 'Atasan',
    removable: false,
    expand: {
      colorPalette: {
        id: 'pal_top_v1',
        name: 'Palet Atasan',
        colors: [
          '#232021',
          '#3a4d5c',
          '#2c6e7a',
          '#4f6d58',
          '#9b5b53',
          '#c44536',
          '#eab040',
          '#dfd1bf',
          '#6c584c',
          '#f3ede2',
        ],
      },
    },
  },
  {
    id: 'bottom',
    name: 'bottom',
    label: 'Bawahan',
    removable: false,
    expand: {
      colorPalette: {
        id: 'pal_bottom_v1',
        name: 'Palet Bawahan',
        colors: [
          '#7a6d5c',
          '#3c6696',
          '#282b33',
          '#3b4d63',
          '#554a3f',
          '#2f483b',
          '#6b3a34',
          '#b9aa93',
        ],
      },
    },
  },
  {
    id: 'hair',
    name: 'hair',
    label: 'Rambut / Hijab',
    removable: false,
    expand: {
      colorPalette: {
        id: 'pal_hair_v1',
        name: 'Palet Rambut & Hijab',
        colors: [
          '#1e1917',
          '#35241b',
          '#5c3b28',
          '#7a5230',
          '#9ea3a9',
          '#dfd1bf',
          '#b7947b',
          '#334f56',
          '#7f3540',
          '#283847',
        ],
      },
    },
  },
  {
    id: 'shoes',
    name: 'shoes',
    label: 'Sepatu / Sandal',
    removable: false,
    expand: {
      colorPalette: {
        id: 'pal_shoes_v1',
        name: 'Palet Alas Kaki',
        colors: [
          '#246a78',
          '#c8a98d',
          '#284361',
          '#309e50',
          '#472e21',
          '#f1eee8',
          '#24262b',
          '#9c4237',
        ],
      },
    },
  },
  {
    id: 'accent',
    name: 'accent',
    label: 'Aksen',
    removable: false,
    expand: {
      colorPalette: {
        id: 'pal_accent_v1',
        name: 'Palet Aksen',
        colors: [
          '#d9c29c',
          '#7db3c4',
          '#e3624a',
          '#1d5c40',
          '#5c3620',
          '#c82028',
          '#e6b65c',
          '#2d3748',
        ],
      },
    },
  },
];

export const OPTIONAL_ASSET_META: OptionalAssetMeta[] = [
  { slot: 'glasses', label: 'Kacamata', groupName: 'optional_glasses' },
  { slot: 'hat', label: 'Topi / Kopiah', groupName: 'optional_hat' },
  { slot: 'bag', label: 'Tas', groupName: 'optional_bag' },
  { slot: 'watch', label: 'Jam Tangan', groupName: 'optional_watch' },
  { slot: 'necklace', label: 'Kalung', groupName: 'optional_necklace' },
  { slot: 'shawl', label: 'Selendang', groupName: 'optional_shawl' },
  { slot: 'mustache', label: 'Kumis', groupName: 'optional_mustache' },
];

export function createEmptySnapshot(): CustomizerSnapshot {
  return { skinColor: null, characters: {} };
}

function isValidHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

export function loadCustomizerSnapshot(): CustomizerSnapshot {
  try {
    const raw = window.localStorage.getItem(CUSTOMIZER_STORAGE_KEY);
    if (!raw) return createEmptySnapshot();
    const parsed = JSON.parse(raw) as Partial<CustomizerSnapshot>;
    const skinColor = isValidHex(parsed.skinColor) ? parsed.skinColor : null;
    const characters: Partial<Record<ExploreActorId, CharacterCustomization>> = {};
    if (parsed.characters && typeof parsed.characters === 'object') {
      for (const [charKey, value] of Object.entries(parsed.characters)) {
        if (!value || typeof value !== 'object') continue;
        const rawColors = (value as CharacterCustomization).colors ?? {};
        const colors: Partial<Record<CustomizerColorCategory, string>> = {};
        for (const cat of CUSTOMIZER_CATEGORIES) {
          const hex = rawColors[cat.id];
          if (isValidHex(hex)) colors[cat.id] = hex;
        }
        const rawAssets = (value as CharacterCustomization).assets ?? {};
        const assets: Partial<Record<OptionalAssetSlot, string | null>> = {};
        for (const meta of OPTIONAL_ASSET_META) {
          const v = rawAssets[meta.slot];
          if (v === null || v === 'default') assets[meta.slot] = v;
        }
        characters[charKey as ExploreActorId] = { colors, assets };
      }
    }
    return { skinColor, characters };
  } catch {
    return createEmptySnapshot();
  }
}

export function saveCustomizerSnapshot(snapshot: CustomizerSnapshot): void {
  try {
    window.localStorage.setItem(CUSTOMIZER_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function shadeHex(hex: string, factor: number, out: THREE.Color): THREE.Color {
  out.set(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  out.getHSL(hsl);
  out.setHSL(hsl.h, Math.min(1, hsl.s * (factor < 1 ? 1.05 : 0.96)), THREE.MathUtils.clamp(hsl.l * factor, 0, 1));
  return out;
}

const _tmpColor = new THREE.Color();

export interface CharacterCustomizerStore {
  readonly sharedSkinMaterial: THREE.MeshPhysicalMaterial;
  readonly sharedSkinDarkMaterial: THREE.MeshPhysicalMaterial;
  getSnapshot: () => CustomizerSnapshot;
  getAvailableAssets: (root: THREE.Object3D) => OptionalAssetMeta[];
  updateColor: (charId: ExploreActorId, category: CustomizerColorCategory, hex: string | null) => void;
  updateSkin: (hex: string | null) => void;
  setAsset: (charId: ExploreActorId, slot: OptionalAssetSlot, value: string | null) => void;
  randomize: (charId: ExploreActorId, root: THREE.Object3D) => CustomizerSnapshot;
  resetCharacter: (charId: ExploreActorId) => CustomizerSnapshot;
  applyToRig: (charId: ExploreActorId, root: THREE.Object3D) => void;
  applySkinToAll: (rigs: Array<{ id: ExploreActorId; root: THREE.Object3D }>) => void;
  dispose: () => void;
}

export function createCharacterCustomizerStore(surfaceMaps: ProceduralSurfaceMapSet): CharacterCustomizerStore {
  let snapshot: CustomizerSnapshot = loadCustomizerSnapshot();

  // Single shared skin material instance (MeshPhysicalMaterial retains soft matte sheen,
  // avoiding flat plastic shading while sharing one GPU material across skin meshes).
  const sharedSkinMaterial = new THREE.MeshPhysicalMaterial({
    name: 'sharedSkinMaterial',
    color: new THREE.Color(snapshot.skinColor ?? '#dda47d'),
    normalMap: surfaceMaps.skin.normalMap,
    normalScale: new THREE.Vector2(0.022, 0.022),
    roughnessMap: surfaceMaps.skin.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.14,
    sheenColor: new THREE.Color(snapshot.skinColor ?? '#dda47d').lerp(new THREE.Color(0xffdfd0), 0.45),
    sheenRoughness: 0.78,
    clearcoat: 0.07,
    clearcoatRoughness: 0.62,
    envMapIntensity: 0.38,
  });

  const sharedSkinDarkMaterial = new THREE.MeshPhysicalMaterial({
    name: 'sharedSkinDarkMaterial',
    color: shadeHex(snapshot.skinColor ?? '#dda47d', 0.84, new THREE.Color()),
    normalMap: surfaceMaps.skin.normalMap,
    normalScale: new THREE.Vector2(0.018, 0.018),
    roughnessMap: surfaceMaps.skin.roughnessMap,
    roughness: 0.74,
    metalness: 0.0,
    sheen: 0.1,
    sheenColor: new THREE.Color(snapshot.skinColor ?? '#dda47d').lerp(new THREE.Color(0xffd6c2), 0.38),
    sheenRoughness: 0.82,
    clearcoat: 0.04,
    clearcoatRoughness: 0.68,
    envMapIntensity: 0.34,
  });

  const originalMaterialColors = new WeakMap<THREE.Material, number>();
  const originalSheenColors = new WeakMap<THREE.Material, number>();
  const originalMeshMaterials = new WeakMap<THREE.Mesh, THREE.Material>();

  const ensureCharEntry = (charId: ExploreActorId): CharacterCustomization => {
    let entry = snapshot.characters[charId];
    if (!entry) {
      entry = { colors: {}, assets: {} };
      snapshot.characters[charId] = entry;
    }
    return entry;
  };

  const syncSharedSkinColors = (hex: string) => {
    sharedSkinMaterial.color.set(hex);
    sharedSkinMaterial.sheenColor.set(hex).lerp(new THREE.Color(0xffdfd0), 0.45);
    shadeHex(hex, 0.84, sharedSkinDarkMaterial.color);
    sharedSkinDarkMaterial.sheenColor.copy(sharedSkinDarkMaterial.color).lerp(new THREE.Color(0xffd6c2), 0.38);
  };

  const applyColorCoreMaterial = (mat: THREE.Material, hex: string | undefined) => {
    if (!(mat instanceof THREE.MeshStandardMaterial)) return;
    if (!originalMaterialColors.has(mat)) {
      originalMaterialColors.set(mat, mat.color.getHex());
      if (mat instanceof THREE.MeshPhysicalMaterial) {
        originalSheenColors.set(mat, mat.sheenColor.getHex());
      }
    }

    if (!hex) {
      const origHex = originalMaterialColors.get(mat);
      if (origHex !== undefined) mat.color.setHex(origHex);
      if (mat instanceof THREE.MeshPhysicalMaterial) {
        const origSheen = originalSheenColors.get(mat);
        if (origSheen !== undefined) mat.sheenColor.setHex(origSheen);
      }
      return;
    }

    const name = mat.name;
    let factor = 1.0;
    if (name.endsWith('_dark')) factor = 0.72;
    else if (name.endsWith('_hi')) factor = 1.24;
    else if (name.endsWith('_fold')) factor = 0.86;
    else if (name.endsWith('_root')) factor = 0.58;

    shadeHex(hex, factor, _tmpColor);
    mat.color.copy(_tmpColor);
    if (mat instanceof THREE.MeshPhysicalMaterial) {
      mat.sheenColor.copy(_tmpColor).lerp(new THREE.Color(0xffffff), 0.22);
    }
  };

  const parseColorCoreCategory = (matName: string): CustomizerColorCategory | null => {
    if (!matName.startsWith('colorCore_')) return null;
    for (const cat of CUSTOMIZER_CATEGORIES) {
      if (
        matName === `colorCore_${cat.id}` ||
        matName.startsWith(`colorCore_${cat.id}_`)
      ) {
        return cat.id;
      }
    }
    return null;
  };

  const applyToRig = (_charId: ExploreActorId, root: THREE.Object3D) => {
    const entry = snapshot.characters[_charId];
    const useSharedSkin = snapshot.skinColor !== null;

    root.traverse((obj) => {
      // Optional removable asset groups
      const optSlot = obj.userData?.optionalAsset as OptionalAssetSlot | undefined;
      if (optSlot) {
        const val = entry?.assets?.[optSlot];
        obj.visible = val !== null;
      }

      if (!(obj instanceof THREE.Mesh)) return;

      // Remember original material once so reset / null skin restores it cleanly
      if (!originalMeshMaterials.has(obj) && !Array.isArray(obj.material)) {
        originalMeshMaterials.set(obj, obj.material);
      }

      const origMat = originalMeshMaterials.get(obj);
      if (origMat) {
        const skinKind = origMat.userData?.customizerSkin as 'base' | 'dark' | undefined;
        if (skinKind) {
          obj.material = useSharedSkin
            ? skinKind === 'dark'
              ? sharedSkinDarkMaterial
              : sharedSkinMaterial
            : origMat;
          return;
        }
      }

      // Traverse and recolor materials prefixed with `colorCore`
      const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of matList) {
        if (!mat || !mat.name.startsWith('colorCore')) continue;
        const cat = parseColorCoreCategory(mat.name);
        if (!cat) continue;
        applyColorCoreMaterial(mat, entry?.colors?.[cat]);
      }
    });
  };

  return {
    sharedSkinMaterial,
    sharedSkinDarkMaterial,
    getSnapshot() {
      return {
        skinColor: snapshot.skinColor,
        characters: Object.fromEntries(
          Object.entries(snapshot.characters).map(([k, v]) => [
            k,
            v ? { colors: { ...v.colors }, assets: { ...v.assets } } : undefined,
          ]),
        ) as Partial<Record<ExploreActorId, CharacterCustomization>>,
      };
    },
    getAvailableAssets(root: THREE.Object3D): OptionalAssetMeta[] {
      const found = new Set<OptionalAssetSlot>();
      root.traverse((obj) => {
        const slot = obj.userData?.optionalAsset as OptionalAssetSlot | undefined;
        if (slot) found.add(slot);
      });
      return OPTIONAL_ASSET_META.filter((m) => found.has(m.slot));
    },
    updateColor(charId, category, hex) {
      const entry = ensureCharEntry(charId);
      if (hex === null) {
        delete entry.colors[category];
      } else {
        entry.colors[category] = hex;
      }
      saveCustomizerSnapshot(snapshot);
    },
    updateSkin(hex) {
      snapshot.skinColor = hex;
      if (hex !== null) {
        syncSharedSkinColors(hex);
      }
      saveCustomizerSnapshot(snapshot);
    },
    setAsset(charId, slot, value) {
      const entry = ensureCharEntry(charId);
      if (value === 'default' || value === undefined) {
        delete entry.assets[slot];
      } else {
        entry.assets[slot] = value;
      }
      saveCustomizerSnapshot(snapshot);
    },
    randomize(charId, root) {
      const entry = ensureCharEntry(charId);
      for (const cat of CUSTOMIZER_CATEGORIES) {
        const palette = cat.expand.colorPalette.colors;
        if (palette.length > 0) {
          entry.colors[cat.id] = palette[Math.floor(Math.random() * palette.length)];
        }
      }
      // Randomize shared skin tone across natural palette
      const randomSkin = SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)];
      snapshot.skinColor = randomSkin.hex;
      syncSharedSkinColors(randomSkin.hex);

      // Randomize removable optional assets (chance of null to show off removal)
      const available = new Set<OptionalAssetSlot>();
      root.traverse((obj) => {
        const slot = obj.userData?.optionalAsset as OptionalAssetSlot | undefined;
        if (slot) available.add(slot);
      });
      available.forEach((slot) => {
        entry.assets[slot] = Math.random() < 0.38 ? null : 'default';
      });

      saveCustomizerSnapshot(snapshot);
      return this.getSnapshot();
    },
    resetCharacter(charId) {
      delete snapshot.characters[charId];
      snapshot.skinColor = null;
      saveCustomizerSnapshot(snapshot);
      return this.getSnapshot();
    },
    applyToRig,
    applySkinToAll(rigs) {
      for (const rig of rigs) {
        applyToRig(rig.id, rig.root);
      }
    },
    dispose() {
      sharedSkinMaterial.dispose();
      sharedSkinDarkMaterial.dispose();
    },
  };
}
