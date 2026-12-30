/**
 * One-stop re-export registry for all existing characters, props, world studio,
 * motion, collision, and rendering helpers in this repository.
 *
 * Prefer importing from here (or directly from the character/prop folders)
 * instead of rebuilding duplicate geometry or worlds from scratch.
 */

// Types & metadata
export * from './types';

// Main Cast Characters (1 folder per character)
export { buildSmoothBayuRigParts } from './characters/bayu/buildBayu';
export { buildSmoothRismaRigParts } from './characters/risma/buildRisma';
export { buildSmoothZezenRigParts } from './characters/zezen/buildZezen';
export { buildSmoothDekDunRigParts } from './characters/dekdun/buildDekDun';
export { buildSmoothOmYekRigParts } from './characters/omyek/buildOmYek';
export { buildSmoothBudiRigParts } from './characters/budi/buildBudi';
export { buildSmoothNekDinRigParts } from './characters/nekdin/buildNekDin';
export { buildSmoothCekDanRigParts } from './characters/cekdan/buildCekDan';
export { buildSmoothWaLimahRigParts } from './characters/walimah/buildWaLimah';

// Horror Characters
export { buildHorrorGroup, type HorrorRig, type HorrorGroupController } from './characters/horror/horrorCharacters';

// Shared Character Systems (Rig Contract, Motion, Customizer, Helpers)
export { normalizeCharacterRig, type CharacterRigContractParts } from './characters/shared/rigContract';
export {
  PAIN_EXPRESSION,
  STEALTH_EXPRESSION,
  blendExpressionParams,
  computeStuntKinematics,
  createHumanMotionState,
  evaluateKineticChain,
  stepLandingSquash,
  type HumanExpressionOverride,
  type HumanMotionState,
  type KineticEnvelope,
  type StuntKinematicsResult,
} from './characters/shared/humanMotion';
export {
  CUSTOMIZER_STORAGE_KEY,
  createCharacterCustomizerStore,
  type CharacterCustomizerStore,
  type CustomizerColorCategory,
  type CustomizerSnapshot,
  type OptionalAssetMeta,
  type OptionalAssetSlot,
} from './characters/shared/characterCustomizer';

// Props, Vehicles, Tools, Weapons, Farming
export { buildScoopyProp, type ScoopyRig } from './props/scoopy/scoopyProp';
export { buildSepedaProp, type SepedaRig } from './props/sepeda/sepedaProp';
export {
  buildCampingBackpackProp,
  buildFishingBucketProp,
  buildFlexibleWorldLadder,
  buildRealisticExploreTool,
  type BuiltBucketProp,
  type BuiltLadderProp,
  type BuiltToolProp,
} from './props/explore-tools/exploreTools';
export {
  ASTRONOT_SCALE,
  ROBOT_SCALE,
  ROKET_SCALE,
  UFO_SCALE,
  buildArmadaGroup,
  type ArmadaGroupController,
  type ArmadaRig,
} from './props/armada/armadaGroup';
export {
  buildSenjataGroup,
  type SenjataGroupController,
  type SenjataRig,
} from './props/senjata/senjataGroup';
export { buildTaniGroup, type TaniGroupController, type TaniRig } from './props/tani/taniGroup';
export {
  buildPangkalanGroup,
  type PangkalanGroupController,
  type PangkalanStage,
} from './props/pangkalan/pangkalanGroup';

// World / Studio Desa & Collision
export { buildLokasiGroup, type LokasiGroupController, type LokasiRig } from './world/lokasiGroup';
export { buildUnifiedLokasiStudio } from './world/lokasiStudio';
export { buildRumahBesar, type RumahBesarResult } from './world/rumahBesar';
export { buildRiverFishSystem, RIVER_FISH_SPECIES, type RiverFishSystem } from './world/riverFish';
export {
  clearCharacterObstacles,
  clearStudioExplorerObstacle,
  findNearestClimbableTarget,
  findNearestDoor,
  getCharacterCollisionHeight,
  getCharacterCollisionRadius,
  getNearestWaterPointForFishing,
  getPematangCenterX,
  getRiverSignedDist,
  getStudioGroundY,
  getTelagaSignedDist,
  isInsideRumahBesar,
  isOnWalkableGround,
  isPointBlockedByStudio,
  resolveCharacterPairOverlaps,
  resolveStudioMove,
  setStudioExplorerObstacle,
  syncAnimalObstacles,
  syncCharacterObstacles,
  type CharacterObstacle,
  type CircleCollider,
  type DoorId,
} from './world/studioCollision';

// Rendering & Atmosphere
export { createProceduralSurfaceMaps, type ProceduralSurfaceMapSet } from './rendering/proceduralMaps';
export { createSkyAtmosphere, type SkyAtmosphereInstance } from './rendering/skyAtmosphere';
export { createColorGradingPipeline, type ColorGradingPipeline } from './rendering/colorGrading';

// Full Scene Orchestrator & Standalone HTML Export
export { createCharacterScene, type CreateCharacterSceneOptions } from './characterScene';
export { buildCharacterHtml, buildScoopyHtml, downloadCharacterHtml } from './export/standaloneHtml';
export { buildArmadaHtml, buildSenjataHtml, buildSeramHtml } from './export/groupStandaloneHtml';
