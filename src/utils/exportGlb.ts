import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export type InstancedExportStrategy = 'group' | 'skip';

export interface GlbExportOptions {
  /** Nama file keluaran (tanpa atau dengan ekstensi `.glb`). */
  filename?: string;
  /** Ikutkan node dengan `visible === false` di dalam hierarki. Default: `false`. */
  includeHidden?: boolean;
  /** Reset posisi root hasil klon ke `(0, 0, 0)` (berguna untuk rigging karakter solo). Default: `false`. */
  resetRootPosition?: boolean;
  /** Batas maksimum instance per `InstancedMesh` sebelum dilewati agar browser tidak crash. Default: `600`. */
  maxInstancesPerMesh?: number;
  /** Batas total instance yang dikonversi dalam satu ekspor `.glb`. Default: `4000`. */
  maxTotalInstances?: number;
  /** Cara menangani `InstancedMesh`: `'group'` (konversi ke `Group` mesh) atau `'skip'`. Default: `'group'`. */
  instancedStrategy?: InstancedExportStrategy;
  /** Unduh otomatis file `.glb` ke komputer. Default: `true`. */
  autoDownload?: boolean;
  /** Nama node root bila ekspor dari beberapa objek atau root tidak bernama. */
  rootName?: string;
}

export interface GlbExportResult {
  filename: string;
  byteLength: number;
  meshCount: number;
  groupCount: number;
  instancedConverted: number;
  instancedInstancesExpanded: number;
  instancedSkipped: number;
  skippedUnsupported: number;
  warnings: string[];
}

interface CloneContext {
  includeHidden: boolean;
  maxInstancesPerMesh: number;
  maxTotalInstances: number;
  instancedStrategy: InstancedExportStrategy;
  tempMaterials: THREE.Material[];
  meshCount: number;
  groupCount: number;
  instancedConverted: number;
  instancedInstancesExpanded: number;
  instancedSkipped: number;
  skippedUnsupported: number;
  warnings: string[];
}

const HELPER_NAME_RE = /^(gridHelper|axesHelper|boxHelper|cameraHelper)$/i;

const _instMatrix = new THREE.Matrix4();
const _instPos = new THREE.Vector3();
const _instQuat = new THREE.Quaternion();
const _instScale = new THREE.Vector3();
const _instColor = new THREE.Color();
const _tintedColor = new THREE.Color();

export function sanitizeGlbFilename(rawName: string): string {
  const cleaned = rawName
    .trim()
    .toLowerCase()
    .replace(/\.glb$/i, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = cleaned || 'export_scene';
  return `${base}.glb`;
}

export function formatGlbBytes(byteLength: number): string {
  if (byteLength >= 1024 * 1024) {
    return `${(byteLength / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(byteLength / 1024))} KB`;
}

function isHelperObject(obj: THREE.Object3D): boolean {
  if (
    obj instanceof THREE.GridHelper ||
    obj instanceof THREE.AxesHelper ||
    obj instanceof THREE.BoxHelper ||
    obj instanceof THREE.Box3Helper ||
    obj instanceof THREE.CameraHelper ||
    obj instanceof THREE.SkeletonHelper ||
    obj instanceof THREE.PolarGridHelper ||
    obj instanceof THREE.DirectionalLightHelper ||
    obj instanceof THREE.PointLightHelper ||
    obj instanceof THREE.SpotLightHelper ||
    obj instanceof THREE.HemisphereLightHelper
  ) {
    return true;
  }
  if (obj.type.endsWith('Helper')) return true;
  if (HELPER_NAME_RE.test(obj.name)) return true;
  return false;
}

function isUnsupportedNonMesh(obj: THREE.Object3D): boolean {
  return (
    obj instanceof THREE.Points ||
    obj instanceof THREE.Line ||
    obj instanceof THREE.LineSegments ||
    obj instanceof THREE.LineLoop ||
    obj instanceof THREE.Sprite ||
    obj instanceof THREE.Light ||
    obj instanceof THREE.Camera ||
    isHelperObject(obj)
  );
}

function hasShaderMaterial(mat: THREE.Material | THREE.Material[]): boolean {
  if (Array.isArray(mat)) {
    return mat.some(
      (entry) =>
        entry instanceof THREE.ShaderMaterial || entry instanceof THREE.RawShaderMaterial,
    );
  }
  return mat instanceof THREE.ShaderMaterial || mat instanceof THREE.RawShaderMaterial;
}

function copyTransformAndMeta(src: THREE.Object3D, dst: THREE.Object3D): void {
  dst.name = src.name;
  dst.position.copy(src.position);
  dst.quaternion.copy(src.quaternion);
  dst.scale.copy(src.scale);
  dst.castShadow = src.castShadow;
  dst.receiveShadow = src.receiveShadow;
  dst.renderOrder = src.renderOrder;
  dst.visible = true;
}

function cloneMaterialWithTint(
  baseMat: THREE.Material,
  tint: THREE.Color,
  tempMaterials: THREE.Material[],
): THREE.Material {
  const cloned = baseMat.clone();
  // Pertahankan nama material asli (termasuk colorCore_*) agar mudah dipetakan di Blender.
  cloned.name = baseMat.name;
  const colored = cloned as THREE.Material & { color?: THREE.Color };
  if (colored.color && colored.color.isColor) {
    _tintedColor.copy(colored.color).multiply(tint);
    colored.color.copy(_tintedColor);
  }
  tempMaterials.push(cloned);
  return cloned;
}

function convertInstancedMeshToGroup(
  inst: THREE.InstancedMesh,
  ctx: CloneContext,
): THREE.Group | null {
  const label = inst.name || inst.uuid.slice(0, 8);
  const count = inst.count;

  if (count <= 0) {
    return null;
  }

  if (hasShaderMaterial(inst.material)) {
    ctx.skippedUnsupported += 1;
    ctx.warnings.push(`Lewati InstancedMesh "${label}" karena memakai ShaderMaterial.`);
    return null;
  }

  if (ctx.instancedStrategy === 'skip') {
    ctx.instancedSkipped += 1;
    ctx.warnings.push(`Lewati InstancedMesh "${label}" (${count} instance, mode skip).`);
    return null;
  }

  if (count > ctx.maxInstancesPerMesh) {
    ctx.instancedSkipped += 1;
    ctx.warnings.push(
      `Lewati InstancedMesh "${label}" (${count} instance > batas ${ctx.maxInstancesPerMesh}/mesh) agar ekspor tidak crash.`,
    );
    return null;
  }

  if (ctx.instancedInstancesExpanded + count > ctx.maxTotalInstances) {
    ctx.instancedSkipped += 1;
    ctx.warnings.push(
      `Lewati InstancedMesh "${label}" (${count} instance, total melewati batas ${ctx.maxTotalInstances}) agar ekspor tidak crash.`,
    );
    return null;
  }

  const group = new THREE.Group();
  copyTransformAndMeta(inst, group);
  group.name = inst.name ? `${inst.name}_Group` : `Instanced_${label}_Group`;

  const hasInstanceColor = Boolean(inst.instanceColor);
  const canTintMaterial = hasInstanceColor && !Array.isArray(inst.material);
  const colorMatCache = new Map<string, THREE.Material>();

  for (let i = 0; i < count; i += 1) {
    inst.getMatrixAt(i, _instMatrix);
    _instMatrix.decompose(_instPos, _instQuat, _instScale);

    // Abaikan instance dengan skala 0 (biasanya disembunyikan secara prosedural).
    if (
      Math.abs(_instScale.x) < 1e-6 &&
      Math.abs(_instScale.y) < 1e-6 &&
      Math.abs(_instScale.z) < 1e-6
    ) {
      continue;
    }

    let mat: THREE.Material | THREE.Material[] = inst.material;
    if (canTintMaterial && inst.material instanceof THREE.Material) {
      inst.getColorAt(i, _instColor);
      // Kuantisasi ringan 0..255 untuk menekan jumlah klon material duplikat.
      const key = `${Math.round(_instColor.r * 255)}_${Math.round(_instColor.g * 255)}_${Math.round(_instColor.b * 255)}`;
      let cached = colorMatCache.get(key);
      if (!cached) {
        cached = cloneMaterialWithTint(inst.material, _instColor, ctx.tempMaterials);
        colorMatCache.set(key, cached);
      }
      mat = cached;
    }

    const childMesh = new THREE.Mesh(inst.geometry, mat);
    childMesh.name = `${inst.name || 'instance'}_${i}`;
    childMesh.position.copy(_instPos);
    childMesh.quaternion.copy(_instQuat);
    childMesh.scale.copy(_instScale);
    childMesh.castShadow = inst.castShadow;
    childMesh.receiveShadow = inst.receiveShadow;
    group.add(childMesh);
    ctx.meshCount += 1;
    ctx.instancedInstancesExpanded += 1;
  }

  ctx.instancedConverted += 1;
  ctx.groupCount += 1;
  return group.children.length > 0 ? group : null;
}

function cloneNodePreservingHierarchy(
  src: THREE.Object3D,
  isRoot: boolean,
  ctx: CloneContext,
): THREE.Object3D | null {
  if (!isRoot && !ctx.includeHidden && !src.visible) {
    return null;
  }

  if (isUnsupportedNonMesh(src)) {
    ctx.skippedUnsupported += 1;
    return null;
  }

  let dst: THREE.Object3D;

  if (src instanceof THREE.InstancedMesh) {
    const expanded = convertInstancedMeshToGroup(src, ctx);
    if (!expanded) return null;
    dst = expanded;
  } else if (src instanceof THREE.Mesh) {
    if (hasShaderMaterial(src.material)) {
      ctx.skippedUnsupported += 1;
      const matName = src.name || src.type;
      ctx.warnings.push(`Lewati mesh "${matName}" karena memakai ShaderMaterial.`);
      return null;
    }
    const mesh = new THREE.Mesh(src.geometry, src.material);
    copyTransformAndMeta(src, mesh);
    ctx.meshCount += 1;
    dst = mesh;
  } else {
    // Pertahankan seluruh pivot THREE.Group / Object3D tanpa flatten.
    const group = new THREE.Group();
    copyTransformAndMeta(src, group);
    ctx.groupCount += 1;
    dst = group;
  }

  for (const child of src.children) {
    const clonedChild = cloneNodePreservingHierarchy(child, false, ctx);
    if (clonedChild) {
      dst.add(clonedChild);
    }
  }

  return dst;
}

function triggerBinaryDownload(buffer: ArrayBuffer, filename: string): void {
  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Mengekspor satu atau beberapa `THREE.Object3D` menjadi file `.glb` (biner)
 * tanpa mengubah hierarki `THREE.Group`, nama material (`colorCore_*`), maupun
 * state scene aktif yang sedang dirender.
 */
export async function exportObjectToGlb(
  source: THREE.Object3D | THREE.Object3D[],
  options: GlbExportOptions = {},
): Promise<GlbExportResult> {
  const sources = Array.isArray(source) ? source : [source];
  if (sources.length === 0) {
    throw new Error('Tidak ada objek 3D yang dipilih untuk diekspor.');
  }

  const rawName =
    options.filename ||
    options.rootName ||
    (sources.length === 1 ? sources[0].name : 'scene_group') ||
    'export_scene';
  const filename = sanitizeGlbFilename(rawName);
  const rootStem = filename.replace(/\.glb$/i, '');

  const ctx: CloneContext = {
    includeHidden: options.includeHidden ?? false,
    maxInstancesPerMesh: options.maxInstancesPerMesh ?? 600,
    maxTotalInstances: options.maxTotalInstances ?? 4000,
    instancedStrategy: options.instancedStrategy ?? 'group',
    tempMaterials: [],
    meshCount: 0,
    groupCount: 0,
    instancedConverted: 0,
    instancedInstancesExpanded: 0,
    instancedSkipped: 0,
    skippedUnsupported: 0,
    warnings: [],
  };

  try {
    // Sinkronkan transform world pose saat ini sebelum kloning.
    for (const src of sources) {
      src.updateMatrixWorld(true);
    }

    let exportRoot: THREE.Object3D;
    if (sources.length === 1) {
      const cloned = cloneNodePreservingHierarchy(sources[0], true, ctx);
      if (!cloned) {
        throw new Error(`Objek "${rawName}" tidak memiliki mesh yang kompatibel dengan .glb.`);
      }
      if (!cloned.name) {
        cloned.name = options.rootName || rootStem;
      }
      if (options.resetRootPosition) {
        cloned.position.set(0, 0, 0);
      }
      exportRoot = cloned;
    } else {
      const wrapper = new THREE.Group();
      wrapper.name = options.rootName || rootStem;
      ctx.groupCount += 1;
      for (const src of sources) {
        const cloned = cloneNodePreservingHierarchy(src, true, ctx);
        if (cloned) {
          wrapper.add(cloned);
        }
      }
      exportRoot = wrapper;
    }

    if (ctx.meshCount === 0) {
      throw new Error(
        `Ekspor "${filename}" dibatalkan karena tidak ada mesh valid tersisa setelah filter.`,
      );
    }

    exportRoot.updateMatrixWorld(true);

    if (ctx.warnings.length > 0) {
      console.warn(`[exportGlb] ${filename} memiliki ${ctx.warnings.length} peringatan:`);
      for (const warning of ctx.warnings) {
        console.warn(`  - ${warning}`);
      }
    }

    const exporter = new GLTFExporter();
    const output = await exporter.parseAsync(exportRoot, {
      binary: true,
      onlyVisible: false,
      truncateDrawRange: true,
      includeCustomExtensions: false,
    });

    if (!(output instanceof ArrayBuffer)) {
      throw new Error('GLTFExporter tidak mengembalikan data biner (.glb).');
    }

    if (options.autoDownload ?? true) {
      triggerBinaryDownload(output, filename);
    }

    const result: GlbExportResult = {
      filename,
      byteLength: output.byteLength,
      meshCount: ctx.meshCount,
      groupCount: ctx.groupCount,
      instancedConverted: ctx.instancedConverted,
      instancedInstancesExpanded: ctx.instancedInstancesExpanded,
      instancedSkipped: ctx.instancedSkipped,
      skippedUnsupported: ctx.skippedUnsupported,
      warnings: ctx.warnings,
    };

    console.info(
      `[exportGlb] Berhasil: ${result.filename} (${formatGlbBytes(result.byteLength)}) | ` +
        `mesh: ${result.meshCount}, group: ${result.groupCount}, ` +
        `instanced dikonversi: ${result.instancedConverted} (${result.instancedInstancesExpanded} objek), ` +
        `instanced dilewati: ${result.instancedSkipped}, non-mesh dilewati: ${result.skippedUnsupported}.`,
    );

    return result;
  } finally {
    // Hanya buang klon material sementara dari InstancedMesh; jangan sentuh material scene aktif.
    for (const mat of ctx.tempMaterials) {
      mat.dispose();
    }
  }
}
