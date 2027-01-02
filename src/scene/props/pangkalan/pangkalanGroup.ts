import * as THREE from 'three';
import {
  registerClimbableTargets,
  setPangkalanBoxColliders,
  setPangkalanCollisionState,
} from '../../world/studioCollision';
import { createPangkalanMaterials } from './pangkalanMaterials';
import { buildPangkalanStructures } from './pangkalanStructures';
import { buildPangkalanSupport } from './pangkalanSupport';
import type { VillagePointLightPool } from '../../world/lightPool';

export type PangkalanStage = 0 | 1 | 2 | 3;

export interface PangkalanGroupController {
  root: THREE.Group;
  getStage: () => PangkalanStage;
  setStage: (stage: PangkalanStage) => void;
  isHangarDoorOpen: () => boolean;
  setHangarDoorOpen: (open: boolean) => void;
  setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => void;
  animate: (dt: number, elapsed: number) => void;
}

/**
 * Builds the modular Pangkalan Pesawat Angkasa ERBEA centered on the flat south
 * clearing past Jembatan Sungai Desa (world coords centered near x = 21.2, z = 65.5).
 * Supports episode construction stages 0..3 and animated automatic hangar blast doors.
 */
export function buildPangkalanGroup(
  maxAniso: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(mat: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  isSoftwareGl = false,
  lightPool?: VillagePointLightPool,
): PangkalanGroupController {
  const root = new THREE.Group();
  root.name = 'PangkalanERBEA';

  const mats = createPangkalanMaterials(maxAniso, trackMat, trackTex);
  const structures = buildPangkalanStructures(mats, trackGeo, trackMat, isSoftwareGl, lightPool);
  const support = buildPangkalanSupport(mats, trackGeo, trackMat);

  root.add(
    structures.tanahLapangGroup,
    structures.constructionStakesGroup,
    structures.landasanGroup,
    structures.hanggarFrameGroup,
    structures.hanggarShellGroup,
    structures.hanggarDoorsGroup,
    structures.towerFrameGroup,
    structures.towerDeckGroup,
    structures.repairFrameGroup,
    structures.repairEquipGroup,
    structures.papanNamaGroup,
    support.lampuLandasanGroup,
    support.materialStagingGroup,
    support.spareMaterialGroup,
    support.peralatanServisGroup,
    support.rambuKeselamatanGroup,
  );

  // Register Pangkalan colliders with stage & door awareness
  const pangkalanColliders = [
    ...structures.staticColliders.map((aabb) => {
      const isSign = aabb.label?.includes('Papan Nama') ?? false;
      const isHangarOrTowerOrRepair = !isSign;
      return {
        aabb,
        minStage: (isSign ? 3 : isHangarOrTowerOrRepair ? 2 : 0) as PangkalanStage,
      };
    }),
    { aabb: structures.hangarDoorCollider, minStage: 3 as PangkalanStage, isDoor: true },
    ...support.colliders.map((aabb) => {
      const isDepot = aabb.label?.includes('Depo Material') ?? false;
      const isBeaconOrSign =
        (aabb.label?.includes('Peringatan') ||
          aabb.label?.includes('Bollard') ||
          aabb.label?.includes('Rambu')) ??
        false;
      return {
        aabb,
        minStage: (isDepot ? 0 : isBeaconOrSign ? 2 : 3) as PangkalanStage,
      };
    }),
  ];
  setPangkalanBoxColliders(pangkalanColliders);

  // Register Climbable Roof Targets for Pangkalan Hangar & Control Tower
  registerClimbableTargets([
    {
      id: 'pangkalan_hanggar_roof',
      kind: 'roof',
      label: 'Atap Hanggar ERBEA',
      x: 29.2,
      z: 70.0,
      topY: 6.72,
      radius: 7.4,
      landX: 29.2,
      landZ: 70.0,
      landY: 6.72,
    },
    {
      id: 'pangkalan_tower_roof',
      kind: 'roof',
      label: 'Dek Menara Pengawas ERBEA',
      x: 5.4,
      z: 70.5,
      topY: 9.4,
      radius: 2.2,
      landX: 5.4,
      landZ: 70.5,
      landY: 9.4,
    },
  ]);

  let currentStage: PangkalanStage = 3;
  let doorOpen = false;
  let doorSlideProgress = 0; // 0 = closed, 1 = open

  const applyStageVisibility = (stage: PangkalanStage) => {
    currentStage = stage;
    // Stage 0: Tanah lapang + patok ukur + material staging + rambu keselamatan awal + depo material
    structures.tanahLapangGroup.visible = true;
    structures.constructionStakesGroup.visible = stage <= 1;
    support.spareMaterialGroup.visible = true;
    support.materialStagingGroup.visible = stage <= 2;
    support.rambuKeselamatanGroup.visible = true;

    // Stage 1+: Landasan beton & marka parkir pesawat
    structures.landasanGroup.visible = stage >= 1;

    // Stage 2+: Rangka hanggar, rangka menara pengawas, rangka ruang perbaikan, lampu landasan
    structures.hanggarFrameGroup.visible = stage >= 2;
    structures.towerFrameGroup.visible = stage >= 2;
    structures.repairFrameGroup.visible = stage >= 2;
    support.lampuLandasanGroup.visible = stage >= 2;

    // Stage 3: Pangkalan operasional penuh
    structures.hanggarShellGroup.visible = stage >= 3;
    structures.hanggarDoorsGroup.visible = stage >= 3;
    structures.towerDeckGroup.visible = stage >= 3;
    structures.repairEquipGroup.visible = stage >= 3;
    structures.papanNamaGroup.visible = stage >= 3;
    support.peralatanServisGroup.visible = stage >= 3;

    setPangkalanCollisionState(currentStage, doorOpen);
  };

  applyStageVisibility(3);

  const updateDoorVisuals = () => {
    const shift = doorSlideProgress * 5.08;
    structures.doorLeft.position.x = 26.49 - shift;
    structures.doorRight.position.x = 31.91 + shift;
    // Green LED when fully open, bright amber while moving or closed
    if (doorSlideProgress > 0.85) {
      structures.doorGateLightMat.color.setHex(0x34d399);
      structures.doorGateLightMat.emissive.setHex(0x10b981);
    } else if (doorSlideProgress > 0.05) {
      structures.doorGateLightMat.color.setHex(0xfde047);
      structures.doorGateLightMat.emissive.setHex(0xf59e0b);
    } else {
      structures.doorGateLightMat.color.setHex(0xf87171);
      structures.doorGateLightMat.emissive.setHex(0xdc2626);
    }
  };
  updateDoorVisuals();

  return {
    root,
    getStage: () => currentStage,
    setStage: (stage: PangkalanStage) => {
      applyStageVisibility(stage);
    },
    isHangarDoorOpen: () => doorOpen,
    setHangarDoorOpen: (open: boolean) => {
      doorOpen = open;
      setPangkalanCollisionState(currentStage, doorOpen);
    },
    setAtmosphere: (wSiang: number, wSore: number, wMalam: number) => {
      const nightMix = wSiang * 0.18 + wSore * 0.72 + wMalam * 1.28;
      mats.runwayLightCyan.emissiveIntensity = 0.45 + nightMix * 1.15;
      mats.runwayLightAmber.emissiveIntensity = 0.45 + nightMix * 1.15;
      mats.hangarBayLight.emissiveIntensity = wSiang * 0.35 + wSore * 0.95 + wMalam * 1.55;
      mats.hudScreenCyan.emissiveIntensity = 0.65 + nightMix * 0.55;
      mats.signPangkalanErbea.emissiveIntensity = wSiang * 0.1 + wSore * 0.45 + wMalam * 0.85;
      mats.signHanggarBanner.emissiveIntensity = wSiang * 0.15 + wSore * 0.55 + wMalam * 0.95;
      mats.skylightGlass.emissiveIntensity = wSiang * 0.04 + wSore * 0.22 + wMalam * 0.55;

      const haloScale = 0.65 + wSore * 0.32 + wMalam * 0.52;
      support.runwayHalos.forEach((sp) => {
        sp.scale.set(haloScale, haloScale, 1);
      });

      if (structures.hangarWorkLight) {
        structures.hangarWorkLight.intensity = wSiang * 0.35 + wSore * 1.65 + wMalam * 3.8;
      }
      if (structures.repairWorkLight) {
        structures.repairWorkLight.intensity = wSiang * 0.2 + wSore * 1.15 + wMalam * 2.5;
      }
      if (structures.towerDeskLight) {
        structures.towerDeskLight.intensity = wSiang * 0.15 + wSore * 0.9 + wMalam * 1.9;
      }
    },
    animate: (dt: number, elapsed: number) => {
      // Smoothly slide double automatic hangar blast doors
      const targetSlide = doorOpen ? 1 : 0;
      if (Math.abs(doorSlideProgress - targetSlide) > 0.0005) {
        const rate = Math.min(1, dt * 3.2);
        doorSlideProgress += (targetSlide - doorSlideProgress) * rate;
        if (Math.abs(doorSlideProgress - targetSlide) < 0.002) {
          doorSlideProgress = targetSlide;
        }
        updateDoorVisuals();
      }

      // Rotate control tower radar dish
      if (currentStage >= 3) {
        structures.radarDish.rotation.y = elapsed * 0.85;
        const beaconPulse = 0.5 + 0.5 * Math.sin(elapsed * 4.4);
        mats.beaconRed.emissiveIntensity = 0.55 + beaconPulse * 1.65;
        const bh = 0.95 + beaconPulse * 0.95;
        structures.beaconHalo.scale.set(bh, bh, 1);
      }

      // Rotate warning amber beacons
      const amberPulse = 0.5 + 0.5 * Math.sin(elapsed * 6.0);
      mats.beaconAmber.emissiveIntensity = 0.65 + amberPulse * 1.35;
      support.warningBeacons.forEach((wb) => {
        wb.spinner.rotation.y = elapsed * 5.2 + wb.phase;
        const s = 0.9 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 5.2 + wb.phase));
        wb.halo.scale.set(s, s, 1);
      });
    },
  };
}
