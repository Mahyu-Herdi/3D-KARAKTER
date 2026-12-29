# Character Rig Contract

## Purpose
Keep character part names stable so animation tools, scene composition, and future exporters can address the same rig parts consistently.

## Current responsibility split
- `src/scene/characters/<id>/build*.ts`: build character geometry, materials, and rig groups (1 folder per character: `bayu`, `risma`, `zezen`, `dekdun`, `omyek`, `budi`, `nekdin`, `cekdan`, `walimah`).
- `src/scene/characters/shared/`: shared helpers (`smoothHelpers.ts`, `castSharedHelpers.ts`, `sarungHelpers.ts`, `humanMotion.ts`, `characterCustomizer.ts`, `rigContract.ts`).
- `src/scene/characters/shared/rigContract.ts`: applies stable names and lightweight `userData` metadata to the completed cast rigs.
- `src/scene/characterScene.ts`: creates the scene, assembles the cast, and currently owns the runtime animation controller.

## Contract
Each cast rig receives a root name (`Character_<id>`) and stable names for hips, spine, torso, neck, head, mouth, shoulders, elbows, hips, knees, and ankles. Each named part receives `userData.characterId` and `userData.rigContractVersion = 1`.

## Safety boundaries
This first step is deliberately non-destructive:
- Does not change geometry, materials, textures, scale, or pivot positions.
- Does not change animation values or scene layout.
- Does not introduce dependencies.
- Keeps the existing character builders and controller API intact.

## Next upgrade stages
1. Validate each character's pivot placement and local axes in the viewer.
2. Fix only confirmed pivot/axis issues, one character at a time.
3. Add reusable animation clips after the rig contract is validated.
