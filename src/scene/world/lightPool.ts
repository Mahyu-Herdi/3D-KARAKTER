import * as THREE from 'three';

export interface VirtualPointLight {
  parent: THREE.Object3D;
  localX: number;
  localY: number;
  localZ: number;
  color: THREE.Color;
  intensity: number;
  distance: number;
  decay: number;
}

const _wp = new THREE.Vector3();
const _camPos = new THREE.Vector3();

function isHierarchyVisible(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * Shared dynamic pool of real THREE.PointLight objects.
 * Allows dozens of interior/yard lights across the village to exist with zero
 * shader bloat (`NUM_POINT_LIGHTS` stays fixed at `poolSize`, never recompiling).
 */
export class VillagePointLightPool {
  readonly lights: THREE.PointLight[] = [];
  readonly virtuals: VirtualPointLight[] = [];
  private readonly topIndices: number[];
  private readonly topScores: number[];

  constructor(parent: THREE.Object3D, poolSize = 6) {
    this.topIndices = new Array(poolSize).fill(-1);
    this.topScores = new Array(poolSize).fill(Infinity);
    for (let i = 0; i < poolSize; i++) {
      const l = new THREE.PointLight(0xffdfb0, 0, 12, 1.45);
      l.name = `PooledVillagePointLight_${i}`;
      parent.add(l);
      this.lights.push(l);
    }
  }

  register(
    parent: THREE.Object3D,
    colorHex: number,
    intensity: number,
    distance: number,
    decay: number,
    x: number,
    y: number,
    z: number,
  ): VirtualPointLight {
    const entry: VirtualPointLight = {
      parent,
      localX: x,
      localY: y,
      localZ: z,
      color: new THREE.Color(colorHex),
      intensity,
      distance,
      decay,
    };
    this.virtuals.push(entry);
    return entry;
  }

  update(camera: THREE.Camera, maxActive = this.lights.length): void {
    const activeSlots = Math.min(this.lights.length, Math.max(0, maxActive));
    camera.getWorldPosition(_camPos);

    for (let s = 0; s < this.lights.length; s++) {
      this.topIndices[s] = -1;
      this.topScores[s] = Infinity;
    }

    if (activeSlots > 0) {
      for (let i = 0; i < this.virtuals.length; i++) {
        const v = this.virtuals[i];
        if (v.intensity <= 0.005) continue;
        if (!isHierarchyVisible(v.parent)) continue;
        _wp.set(v.localX, v.localY, v.localZ).applyMatrix4(v.parent.matrixWorld);
        const maxDist = v.distance + 45.0;
        const distSq = _wp.distanceToSquared(_camPos);
        if (distSq > maxDist * maxDist) continue;
        const last = activeSlots - 1;
        if (distSq < this.topScores[last]) {
          let slot = last;
          while (slot > 0 && distSq < this.topScores[slot - 1]) {
            this.topScores[slot] = this.topScores[slot - 1];
            this.topIndices[slot] = this.topIndices[slot - 1];
            slot -= 1;
          }
          this.topScores[slot] = distSq;
          this.topIndices[slot] = i;
        }
      }
    }

    for (let s = 0; s < this.lights.length; s++) {
      const pl = this.lights[s];
      const idx = s < activeSlots ? this.topIndices[s] : -1;
      if (idx >= 0) {
        const v = this.virtuals[idx];
        _wp.set(v.localX, v.localY, v.localZ).applyMatrix4(v.parent.matrixWorld);
        pl.position.copy(_wp);
        pl.color.copy(v.color);
        pl.intensity = v.intensity;
        pl.distance = v.distance;
        pl.decay = v.decay;
      } else {
        pl.intensity = 0;
      }
    }
  }
}
