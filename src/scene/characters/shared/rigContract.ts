import * as THREE from 'three';

/**
 * Stable naming contract for the cast rigs.
 * This module intentionally does not move pivots or alter geometry/materials.
 */
export interface CharacterRigContractParts {
  id: string;
  root: THREE.Group;
  hipsGroup: THREE.Group;
  spineGroup: THREE.Group;
  torsoGroup: THREE.Group;
  neckGroup: THREE.Group;
  headGroup: THREE.Group;
  mouthGroup: THREE.Group;
  leftArm: { shoulderGroup: THREE.Group; elbowGroup: THREE.Group; hand?: { wristGroup: THREE.Group } };
  rightArm: { shoulderGroup: THREE.Group; elbowGroup: THREE.Group; hand?: { wristGroup: THREE.Group } };
  leftLeg: { hipJoint: THREE.Group; kneeJoint: THREE.Group; ankleJoint: THREE.Group };
  rightLeg: { hipJoint: THREE.Group; kneeJoint: THREE.Group; ankleJoint: THREE.Group };
}

function namePart(part: THREE.Object3D, name: string, characterId: string): void {
  part.name = name;
  part.userData.characterId = characterId;
  part.userData.rigContractVersion = 1;
}

export function normalizeCharacterRig(rig: CharacterRigContractParts): void {
  const id = rig.id;
  namePart(rig.root, `Character_${id}`, id);
  namePart(rig.hipsGroup, `${id}_hips`, id);
  namePart(rig.spineGroup, `${id}_spine`, id);
  namePart(rig.torsoGroup, `${id}_torso`, id);
  namePart(rig.neckGroup, `${id}_neck`, id);
  namePart(rig.headGroup, `${id}_head`, id);
  namePart(rig.mouthGroup, `${id}_mouth`, id);

  for (const [side, arm] of [['left', rig.leftArm], ['right', rig.rightArm]] as const) {
    namePart(arm.shoulderGroup, `${id}_${side}_shoulder`, id);
    namePart(arm.elbowGroup, `${id}_${side}_elbow`, id);
    if (arm.hand) {
      namePart(arm.hand.wristGroup, `${id}_${side}_wrist`, id);
    }
  }

  for (const [side, leg] of [['left', rig.leftLeg], ['right', rig.rightLeg]] as const) {
    namePart(leg.hipJoint, `${id}_${side}_hip`, id);
    namePart(leg.kneeJoint, `${id}_${side}_knee`, id);
    namePart(leg.ankleJoint, `${id}_${side}_ankle`, id);
    leg.ankleJoint.userData.baseToeOutY = leg.ankleJoint.rotation.y;
  }

  rig.root.userData.thighLength = Math.abs(rig.leftLeg.kneeJoint.position.y);
  rig.root.userData.calfLength = Math.abs(rig.leftLeg.ankleJoint.position.y);
  rig.root.userData.rigContractVersion = 1;
  rig.root.userData.animationController = 'characterScene';
}
