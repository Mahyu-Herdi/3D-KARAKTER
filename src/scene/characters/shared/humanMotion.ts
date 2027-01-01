import * as THREE from 'three';
import type { ExploreStuntId } from '../../types';

export interface HumanExpressionOverride {
  browY: number;
  browRot: number;
  browX: number;
  upperLid: number;
  lowerLid: number;
  eyeScaleY: number;
  pupilScale: number;
  mouthWidth: number;
  mouthOpen: number;
  mouthY: number;
  cornerLift: number;
  cornerRot: number;
  cornerX: number;
  teethShow: number;
  tongueShow: number;
  blushOpacity: number;
  headTiltX: number;
}

export const PAIN_EXPRESSION: HumanExpressionOverride = {
  browY: 0.618,
  browRot: 0.36, // Inner brow pinched up in genuine wincing pain
  browX: 0.192,
  upperLid: 0.78,
  lowerLid: 0.56,
  eyeScaleY: 0.72,
  pupilScale: 0.85,
  mouthWidth: 0.26,
  mouthOpen: 0.082,
  mouthY: 0.214,
  cornerLift: -0.055,
  cornerRot: -0.72,
  cornerX: 0.135,
  teethShow: 0.92,
  tongueShow: 0.18,
  blushOpacity: 0.16,
  headTiltX: 0.12,
};

export const STEALTH_EXPRESSION: HumanExpressionOverride = {
  browY: 0.608,
  browRot: -0.24,
  browX: 0.205,
  upperLid: 0.32,
  lowerLid: 0.24,
  eyeScaleY: 0.88,
  pupilScale: 0.9,
  mouthWidth: 0.185,
  mouthOpen: 0.02,
  mouthY: 0.228,
  cornerLift: -0.008,
  cornerRot: 0.05,
  cornerX: 0.098,
  teethShow: 0.0,
  tongueShow: 0.0,
  blushOpacity: 0.06,
  headTiltX: 0.06,
};

export interface KineticEnvelope {
  windup: number;
  drive: number;
  impact: number;
  followThrough: number;
  wristLag: number;
}

export function evaluateKineticChain(uRaw: number): KineticEnvelope {
  const u = THREE.MathUtils.clamp(uRaw, 0, 1);
  const s = THREE.MathUtils.smoothstep;
  const windup = s(u, 0.0, 0.26) * (1 - s(u, 0.26, 0.4));
  const drive = s(u, 0.24, 0.48) * (1 - s(u, 0.62, 0.92));
  const impact = s(u, 0.4, 0.54) * (1 - s(u, 0.56, 0.78));
  const followThrough = s(u, 0.5, 0.72) * (1 - s(u, 0.76, 1.0));
  const wristLag = -windup * 0.65 + drive * 0.45 + followThrough * 0.95;
  return { windup, drive, impact, followThrough, wristLag };
}

export interface HumanMotionState {
  initialized: boolean;
  // Smoothed lower-body & torso joints so locomotion never snaps
  lHipX: number;
  lHipZ: number;
  lKneeX: number;
  lAnkX: number;
  rHipX: number;
  rHipZ: number;
  rKneeX: number;
  rAnkX: number;
  hipsPosX: number;
  hipsPosY: number;
  hipsPosZ: number;
  hipsRotX: number;
  hipsRotY: number;
  hipsRotZ: number;
  spineRotX: number;
  spineRotY: number;
  spineRotZ: number;
  neckRotX: number;
  neckRotY: number;
  neckRotZ: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  // Landing impact squash spring
  squashY: number;
  squashVel: number;
  prevJumpY: number;
  // Blend weights for poses & facial expression overrides
  wSit: number;
  wCrouchPose: number;
  wFall: number;
  wPoint: number;
  wPunch: number;
  wCoverMouth: number;
  wScratchHead: number;
  wFacepalm: number;
  wStealth: number;
  wBreakdance: number;
  painWeight: number;
  stealthFaceWeight: number;
  surpriseFaceWeight: number;
  happyFaceWeight: number;
}

export function createHumanMotionState(baseHipY = 1.76): HumanMotionState {
  return {
    initialized: false,
    lHipX: 0,
    lHipZ: 0,
    lKneeX: 0,
    lAnkX: 0,
    rHipX: 0,
    rHipZ: 0,
    rKneeX: 0,
    rAnkX: 0,
    hipsPosX: 0,
    hipsPosY: baseHipY,
    hipsPosZ: 0,
    hipsRotX: 0,
    hipsRotY: 0,
    hipsRotZ: 0,
    spineRotX: 0,
    spineRotY: 0,
    spineRotZ: 0,
    neckRotX: 0,
    neckRotY: 0,
    neckRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    headRotZ: 0,
    squashY: 0,
    squashVel: 0,
    prevJumpY: 0,
    wSit: 0,
    wCrouchPose: 0,
    wFall: 0,
    wPoint: 0,
    wPunch: 0,
    wCoverMouth: 0,
    wScratchHead: 0,
    wFacepalm: 0,
    wStealth: 0,
    wBreakdance: 0,
    painWeight: 0,
    stealthFaceWeight: 0,
    surpriseFaceWeight: 0,
    happyFaceWeight: 0,
  };
}

export function stepLandingSquash(
  st: HumanMotionState,
  jumpWorldY: number,
  fallImpactImpulse: number,
  dt: number,
): number {
  const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
  // Detect sudden landing from jump arc or vertical fall
  if (st.prevJumpY > 0.045 && jumpWorldY <= 0.005) {
    st.squashVel -= 2.9;
  }
  if (fallImpactImpulse > 0) {
    st.squashVel -= fallImpactImpulse;
  }
  st.prevJumpY = jumpWorldY;

  const stiffness = 135;
  const damping = 14.5;
  const force = -st.squashY * stiffness - st.squashVel * damping;
  st.squashVel = THREE.MathUtils.clamp(st.squashVel + force * safeDt, -5.0, 5.0);
  st.squashY = THREE.MathUtils.clamp(st.squashY + st.squashVel * safeDt, -0.34, 0.12);
  return st.squashY;
}

export interface StuntKinematicsResult {
  active: boolean;
  /** Override hipsY directly in rig-local space (used during flips/floor stunts) */
  hipsYOverride: number | null;
  /** Additional world Y offset (e.g. salto jump parabola) */
  worldYOffset: number;
  hipsPosX: number;
  hipsRotX: number;
  hipsRotY: number;
  hipsRotZ: number;
  spineRotX: number;
  spineRotY: number;
  spineRotZ: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  lSX: number;
  lSY: number;
  lSZ: number;
  lEX: number;
  lEY: number;
  lEZ: number;
  rSX: number;
  rSY: number;
  rSZ: number;
  rEX: number;
  rEY: number;
  rEZ: number;
  lHipX: number;
  lHipZ: number;
  lKneeX: number;
  lAnkX: number;
  rHipX: number;
  rHipZ: number;
  rKneeX: number;
  rAnkX: number;
  leftHandOpen: boolean;
  rightHandOpen: boolean;
  painWeight: number;
  surpriseWeight: number;
  stealthWeight: number;
  happyWeight: number;
  /** True while lying/rolling/freezing on floor so sole-grounding lifts cleanly */
  floorContactMode: boolean;
  blendAlpha: number;
}

const _emptyStunt: StuntKinematicsResult = {
  active: false,
  hipsYOverride: null,
  worldYOffset: 0,
  hipsPosX: 0,
  hipsRotX: 0,
  hipsRotY: 0,
  hipsRotZ: 0,
  spineRotX: 0,
  spineRotY: 0,
  spineRotZ: 0,
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  lSX: 0,
  lSY: 0,
  lSZ: 0,
  lEX: 0,
  lEY: 0,
  lEZ: 0,
  rSX: 0,
  rSY: 0,
  rSZ: 0,
  rEX: 0,
  rEY: 0,
  rEZ: 0,
  lHipX: 0,
  lHipZ: 0,
  lKneeX: 0,
  lAnkX: 0,
  rHipX: 0,
  rHipZ: 0,
  rKneeX: 0,
  rAnkX: 0,
  leftHandOpen: false,
  rightHandOpen: false,
  painWeight: 0,
  surpriseWeight: 0,
  stealthWeight: 0,
  happyWeight: 0,
  floorContactMode: false,
  blendAlpha: 0,
};

export function computeStuntKinematics(opts: {
  stunt: ExploreStuntId;
  timer: number;
  duration: number;
  elapsed: number;
  isMoving: boolean;
  walkPhase: number;
  baseHipY: number;
  hasGamis: boolean;
  hasSarung: boolean;
  out?: StuntKinematicsResult;
}): StuntKinematicsResult {
  const { stunt, timer, duration, elapsed, isMoving, walkPhase, baseHipY, hasGamis, hasSarung } = opts;
  const r = opts.out ?? { ..._emptyStunt };
  if (stunt === 'none') {
    r.active = false;
    r.blendAlpha = 0;
    return r;
  }

  const s = THREE.MathUtils.smoothstep;
  const cloth = hasSarung ? 0.48 : hasGamis ? 0.7 : 1.0;
  const u = duration > 0.001 ? THREE.MathUtils.clamp(timer / duration, 0, 1) : 0;

  r.active = true;
  r.hipsYOverride = null;
  r.worldYOffset = 0;
  r.hipsPosX = 0;
  r.hipsRotX = 0;
  r.hipsRotY = 0;
  r.hipsRotZ = 0;
  r.spineRotX = 0;
  r.spineRotY = 0;
  r.spineRotZ = 0;
  r.headPitch = 0;
  r.headYaw = 0;
  r.headRoll = 0;
  r.lSX = 0;
  r.lSY = 0;
  r.lSZ = 0.08;
  r.lEX = -0.22;
  r.lEY = 0;
  r.lEZ = 0;
  r.rSX = 0;
  r.rSY = 0;
  r.rSZ = -0.08;
  r.rEX = -0.22;
  r.rEY = 0;
  r.rEZ = 0;
  r.lHipX = 0;
  r.lHipZ = 0.02;
  r.lKneeX = 0.06;
  r.lAnkX = -0.04;
  r.rHipX = 0;
  r.rHipZ = -0.02;
  r.rKneeX = 0.06;
  r.rAnkX = -0.04;
  r.leftHandOpen = false;
  r.rightHandOpen = false;
  r.painWeight = 0;
  r.surpriseWeight = 0;
  r.stealthWeight = 0;
  r.happyWeight = 0;
  r.floorContactMode = false;
  r.blendAlpha = 1;

  if (stunt === 'lempar') {
    const k = evaluateKineticChain(u);
    const fadeOut = 1 - s(u, 0.82, 1.0);
    r.blendAlpha = s(u, 0.0, 0.1) * fadeOut;

    // Right arm coils back overhead, whips through release, and follows across body
    const wind = k.windup;
    const rel = k.drive;
    const fol = k.followThrough;
    r.hipsRotY = -wind * 0.24 + rel * 0.28 + fol * 0.14;
    r.spineRotX = -wind * 0.14 + rel * 0.26 + fol * 0.22;
    r.spineRotY = -wind * 0.56 + rel * 0.44 + fol * 0.34;
    r.spineRotZ = wind * 0.12 - rel * 0.16;
    r.headYaw = wind * 0.34 - rel * 0.22;
    r.headPitch = -wind * 0.08 + rel * 0.1;

    // Right throwing arm
    r.rSX = -0.45 - wind * 1.45 - rel * 0.85 + fol * 0.95;
    r.rSY = -wind * 0.42 + fol * 0.52;
    r.rSZ = -0.18 - wind * 0.45 + fol * 0.28;
    r.rEX = -0.65 - wind * 1.05 + rel * 0.55 - fol * 0.35;

    // Left counterbalance/aiming arm
    r.lSX = -0.82 * wind - 0.18 * rel + 0.42 * fol;
    r.lSY = wind * 0.22;
    r.lSZ = 0.24 * wind + 0.18;
    r.lEX = -0.35 * wind - 0.72 * rel - 0.45 * fol;

    // Braced athletic throwing stride (left foot stepped forward)
    const stride = Math.max(wind, rel * 0.9) * cloth;
    r.lHipX = -0.34 * stride;
    r.lKneeX = 0.48 * stride;
    r.lAnkX = -0.14 * stride;
    r.rHipX = 0.26 * stride;
    r.rKneeX = 0.24 * stride;
    r.rAnkX = -0.22 * stride;
    r.rightHandOpen = rel > 0.35 || fol > 0.15;
    return r;
  }

  if (stunt === 'salto') {
    const prep = s(u, 0.0, 0.16) * (1 - s(u, 0.16, 0.25));
    const air = s(u, 0.16, 0.24) * (1 - s(u, 0.74, 0.84));
    const land = s(u, 0.74, 0.82) * (1 - s(u, 0.86, 1.0));
    const flipPhase = THREE.MathUtils.clamp((u - 0.18) / 0.56, 0, 1);
    const flipEase = flipPhase < 0.5
      ? 2 * flipPhase * flipPhase
      : 1 - Math.pow(-2 * flipPhase + 2, 2) * 0.5;
    const airArc = Math.sin(THREE.MathUtils.clamp((u - 0.16) / 0.62, 0, 1) * Math.PI);

    r.worldYOffset = airArc * 1.38;
    r.floorContactMode = air > 0.2;
    if (air > 0.15) {
      r.hipsYOverride = baseHipY * (1 - air * 0.18);
    }

    r.hipsRotX = flipEase * Math.PI * 2;
    r.spineRotX = prep * 0.48 + air * 0.62 + land * 0.38;
    r.headPitch = prep * -0.18 + air * 0.42 - land * 0.14;

    const crouchAmt = (prep * 0.95 + land * 0.78) * cloth;
    const tuckAmt = air * cloth;

    r.lHipX = -0.78 * crouchAmt - 1.36 * tuckAmt;
    r.lKneeX = 1.44 * crouchAmt + 1.88 * tuckAmt;
    r.lAnkX = -0.66 * crouchAmt - 0.25 * tuckAmt;

    r.rHipX = -0.78 * crouchAmt - 1.36 * tuckAmt;
    r.rKneeX = 1.44 * crouchAmt + 1.88 * tuckAmt;
    r.rAnkX = -0.66 * crouchAmt - 0.25 * tuckAmt;

    // Prep arms swing back -> tuck knees mid-flip -> flare out for landing balance
    r.lSX = prep * 0.78 - air * 1.18 - land * 0.65;
    r.rSX = prep * 0.78 - air * 1.18 - land * 0.65;
    r.lSZ = 0.12 + land * 0.42;
    r.rSZ = -0.12 - land * 0.42;
    r.lEX = -0.25 - air * 1.35 - land * 0.35;
    r.rEX = -0.25 - air * 1.35 - land * 0.35;
    r.happyWeight = air * 0.45 + land * 0.55;
    r.blendAlpha = s(u, 0.0, 0.07) * (1 - s(u, 0.9, 1.0));
    return r;
  }

  if (stunt === 'kepeleset') {
    const slip = s(u, 0.0, 0.12) * (1 - s(u, 0.26, 0.38));
    const impact = s(u, 0.26, 0.42) * (1 - s(u, 0.68, 0.82));
    const rub = s(u, 0.4, 0.55) * (1 - s(u, 0.72, 0.85));
    const standUp = s(u, 0.74, 0.88) * (1 - s(u, 0.92, 1.0));
    const onFloor = s(u, 0.24, 0.36) * (1 - s(u, 0.78, 0.94));
    const windmill = Math.sin(u * Math.PI * 9.5);
    const slipSeatY = Math.max(0.36, baseHipY * 0.38);

    r.floorContactMode = onFloor > 0.15;
    r.hipsYOverride = onFloor > 0.05
      ? THREE.MathUtils.lerp(baseHipY, slipSeatY, onFloor)
      : null;

    r.hipsRotX = -slip * 0.56 - onFloor * 0.94 + standUp * 0.38;
    r.hipsRotZ = slip * 0.12 + onFloor * 0.16;
    r.spineRotX = -slip * 0.2 + onFloor * 0.52 + standUp * 0.5;
    r.spineRotY = rub * Math.sin(elapsed * 4.5) * 0.14;
    r.headPitch = -slip * 0.22 + rub * 0.22;
    r.headYaw = rub * Math.sin(elapsed * 8.2) * 0.22;

    // Legs: one foot shoots forward violently on slip, then sits splayed cleanly on grass
    r.lHipX = (-slip * 1.02 - onFloor * 0.38 - standUp * 0.8) * cloth;
    r.lKneeX = (slip * 0.12 + onFloor * 0.5 + standUp * 1.42) * cloth;
    r.lAnkX = slip * 0.34 - standUp * 0.6;
    r.rHipX = (slip * 0.22 - onFloor * 0.3 - standUp * 0.76) * cloth;
    r.rKneeX = (slip * 0.44 + onFloor * 0.64 + standUp * 1.36) * cloth;
    r.rAnkX = -standUp * 0.58;
    r.lHipZ = onFloor * 0.22 * cloth;
    r.rHipZ = -onFloor * 0.22 * cloth;

    // Arms: frantic windmilling during slip, then left braces floor & right rubs hip/back
    r.lSX = slip * (-1.35 + windmill * 0.85) + onFloor * 0.32 - standUp * 0.9;
    r.lSZ = slip * 0.78 + onFloor * 0.44 + standUp * 0.24;
    r.lEX = -slip * 0.35 - onFloor * 0.24 - standUp * 0.55;

    r.rSX = slip * (-1.25 - windmill * 0.85) - rub * 0.52 - standUp * 0.9;
    r.rSZ = -slip * 0.78 - rub * 0.28 - standUp * 0.24;
    r.rEX = -slip * 0.35 - rub * 1.15 - standUp * 0.55;

    r.leftHandOpen = slip > 0.2 || onFloor > 0.3;
    r.rightHandOpen = slip > 0.2;
    r.surpriseWeight = slip * 0.95;
    r.painWeight = Math.max(impact, rub) * 0.95;
    r.blendAlpha = s(u, 0.0, 0.06) * (1 - s(u, 0.9, 1.0));
    return r;
  }

  if (stunt === 'jatuh_sakit') {
    // 0..0.38 forward tumble roll (jungkir balik), 0.38..0.76 kneel & clutch pain, 0.76..1.0 recover
    const rollU = THREE.MathUtils.clamp(u / 0.38, 0, 1);
    const rollEase = rollU < 0.5 ? 2 * rollU * rollU : 1 - Math.pow(-2 * rollU + 2, 2) * 0.5;
    const rolling = s(u, 0.0, 0.08) * (1 - s(u, 0.34, 0.42));
    const painPhase = s(u, 0.34, 0.44) * (1 - s(u, 0.74, 0.86));
    const recover = s(u, 0.72, 0.84) * (1 - s(u, 0.92, 1.0));
    const floorPhase = s(u, 0.02, 0.1) * (1 - s(u, 0.82, 0.96));
    const rollHipY = Math.max(0.76, baseHipY * 0.72);
    const kneelHipY = Math.max(0.58, baseHipY * 0.56);

    r.worldYOffset = Math.sin(rollU * Math.PI) * 0.16 * rolling;
    r.floorContactMode = floorPhase > 0.12;
    const targetHip =
      rolling > 0.4
        ? rollHipY
        : painPhase > 0.2
          ? kneelHipY
          : THREE.MathUtils.lerp(kneelHipY, baseHipY * 0.76, recover);
    r.hipsYOverride = floorPhase > 0.05 ? THREE.MathUtils.lerp(baseHipY, targetHip, floorPhase) : null;

    r.hipsRotX = rolling * (rollEase * Math.PI * 2.08) + painPhase * 0.32 + recover * 0.24;
    r.hipsRotZ = painPhase * 0.15;
    r.spineRotX = rolling * 0.88 + painPhase * 0.54 + recover * 0.42;
    r.spineRotY = painPhase * (-0.18 + Math.sin(elapsed * 4.2) * 0.08);
    r.headPitch = rolling * 0.65 + painPhase * (0.28 + Math.sin(elapsed * 6.5) * 0.06);
    r.headYaw = painPhase * Math.sin(elapsed * 8.6) * 0.24;
    r.headRoll = painPhase * 0.14;

    // Tucked roll -> asymmetric kneeling in pain -> squat rise
    r.lHipX = (-rolling * 1.38 - painPhase * 0.86 - recover * 0.76) * cloth;
    r.lKneeX = (rolling * 1.88 + painPhase * 1.62 + recover * 1.42) * cloth;
    r.lAnkX = -rolling * 0.35 - painPhase * 0.45 - recover * 0.64;

    r.rHipX = (-rolling * 1.38 + painPhase * 0.32 - recover * 0.74) * cloth;
    r.rKneeX = (rolling * 1.88 + painPhase * 1.35 + recover * 1.38) * cloth;
    r.rAnkX = painPhase * 0.35 - recover * 0.6;

    // Left arm clutches knee/stomach in agony; right arm supports on ground
    r.lSX = -rolling * 1.05 - painPhase * 0.88 - recover * 0.75;
    r.lSY = painPhase * 0.36;
    r.lSZ = rolling * 0.2 + painPhase * 0.18 + recover * 0.2;
    r.lEX = -rolling * 1.5 - painPhase * 1.24 - recover * 0.52;

    r.rSX = -rolling * 1.05 - painPhase * 0.74 - recover * 0.75;
    r.rSZ = -rolling * 0.2 - painPhase * 0.34 - recover * 0.2;
    r.rEX = -rolling * 1.5 - painPhase * 0.18 - recover * 0.52;

    r.rightHandOpen = painPhase > 0.25;
    r.surpriseWeight = rolling * 0.85;
    r.painWeight = painPhase * 1.0;
    r.blendAlpha = s(u, 0.0, 0.06) * (1 - s(u, 0.9, 1.0));
    return r;
  }

  if (stunt === 'sembunyi') {
    const sneakStep = isMoving ? Math.sin(walkPhase) : 0;
    const sneakLift = isMoving ? Math.cos(walkPhase) : 0;
    const peek = Math.sin(elapsed * 1.25) * 0.65 + Math.sin(elapsed * 2.85 + 0.9) * 0.35;
    const alertBob = Math.sin(elapsed * 2.4) * 0.025;

    r.hipsRotX = 0.16 + alertBob * 0.5;
    r.hipsRotY = -0.14 + sneakStep * 0.1;
    r.hipsRotZ = 0.04 + sneakLift * 0.04;
    r.spineRotX = 0.58 + alertBob;
    r.spineRotY = 0.12 + peek * 0.2 - sneakStep * 0.12;
    r.spineRotZ = -0.05 + peek * 0.04;
    r.headPitch = -0.32 - alertBob * 0.6;
    r.headYaw = peek * 0.52;
    r.headRoll = -peek * 0.09;

    // Deep alert half-kneeling/crouch stealth stance with wide athletic base
    r.lHipX = (-1.18 + sneakStep * 0.38) * cloth;
    r.lKneeX = (1.88 + Math.max(0, -sneakLift) * 0.32) * cloth;
    r.lAnkX = (-0.7 - sneakStep * 0.14) * cloth;

    r.rHipX = (-0.74 - sneakStep * 0.38) * cloth;
    r.rKneeX = (1.52 + Math.max(0, sneakLift) * 0.32) * cloth;
    r.rAnkX = (-0.78 + sneakStep * 0.14) * cloth;
    r.lHipZ = 0.16 * cloth;
    r.rHipZ = -0.16 * cloth;

    // Left forearm shields eyes/mouth tightly while peeking; right arm tucks low bracing near thigh/knee
    r.lSX = -1.28 + sneakStep * 0.14 + alertBob;
    r.lSY = 0.46;
    r.lSZ = 0.16;
    r.lEX = -1.72;
    r.lEZ = 0.34;

    r.rSX = -0.64 - sneakStep * 0.18;
    r.rSY = -0.26;
    r.rSZ = -0.2;
    r.rEX = -1.16;
    r.rEZ = -0.14;

    r.leftHandOpen = true;
    r.stealthWeight = 1.0;
    return r;
  }

  if (stunt === 'breakdance') {
    // Continuous rhythmic 8.0s B-Boy routine: Toprock -> Drop -> 6-Step -> Turtle Spin -> Baby Freeze -> Kip-up
    const cycle = (elapsed % 8.0) / 8.0; // 0..1
    const beat = Math.sin(elapsed * Math.PI * 2.5);
    const beat2 = Math.cos(elapsed * Math.PI * 2.5);

    const wTop = 1 - s(cycle, 0.19, 0.24) + s(cycle, 0.9, 0.98);
    const wDrop = s(cycle, 0.19, 0.24) * (1 - s(cycle, 0.27, 0.33));
    const wSix = s(cycle, 0.27, 0.33) * (1 - s(cycle, 0.54, 0.6));
    const wSpin = s(cycle, 0.54, 0.6) * (1 - s(cycle, 0.72, 0.78));
    const wFreeze = s(cycle, 0.72, 0.78) * (1 - s(cycle, 0.86, 0.91));
    const wKip = s(cycle, 0.86, 0.9) * (1 - s(cycle, 0.94, 0.99));

    const floorMix = THREE.MathUtils.clamp(wDrop * 0.8 + wSix + wSpin + wFreeze + wKip * 0.5, 0, 1);
    r.floorContactMode = floorMix > 0.12;
    if (floorMix > 0.05) {
      const targetFloorH =
        wSix * (baseHipY * 0.52) +
        wSpin * (baseHipY * 0.64) +
        wFreeze * (baseHipY * 0.6) +
        wDrop * (baseHipY * 0.48) +
        wKip * (baseHipY * 0.66);
      r.hipsYOverride = THREE.MathUtils.lerp(baseHipY, Math.max(0.46, targetFloorH), floorMix);
    }

    // 1. Toprock cross-steps & chest pops
    const topCross = Math.sin(cycle * Math.PI * 16);
    // 2. 6-step circular orbit
    const sixAng = (cycle - 0.28) * Math.PI * 8;
    // 3. Turtle handspin 2 full turns
    const spinProg = THREE.MathUtils.clamp((cycle - 0.55) / 0.22, 0, 1);
    const spinYaw = spinProg * Math.PI * 4;

    r.hipsRotX =
      wSix * -0.52 +
      wSpin * 1.12 +
      wFreeze * 0.66 -
      wKip * Math.sin(THREE.MathUtils.clamp((cycle - 0.86) / 0.12, 0, 1) * Math.PI) * 0.85;
    r.hipsRotY =
      wTop * (topCross * 0.34) +
      wDrop * 1.2 +
      wSix * Math.sin(sixAng) * 0.85 +
      wSpin * spinYaw +
      wFreeze * 0.55;
    r.hipsRotZ =
      wTop * (beat * 0.09) +
      wSix * Math.cos(sixAng) * 0.22 +
      wFreeze * 0.72;

    r.spineRotX = wTop * (0.14 + Math.max(0, beat2) * 0.18) + wSix * 0.44 + wSpin * 0.24 + wFreeze * 0.32;
    r.spineRotY = wTop * (-topCross * 0.42) + wFreeze * -0.35;
    r.spineRotZ = wFreeze * -0.22;

    r.headPitch = wTop * (beat2 * 0.1) + wSix * -0.35 + wSpin * -0.38 + wFreeze * -0.36;
    r.headYaw = wFreeze * -0.45 + wTop * (topCross * 0.2);

    // Legs choreography
    const kickL = Math.max(0, topCross);
    const kickR = Math.max(0, -topCross);
    r.lHipX =
      (wTop * (-0.28 - kickL * 0.72) +
        wDrop * -0.82 +
        wSix * (-0.42 + Math.sin(sixAng) * 0.68) +
        wSpin * -0.58 +
        wFreeze * -1.35 +
        wKip * -0.92) *
      cloth;
    r.lKneeX =
      (wTop * (0.35 + (1 - kickL) * 0.45) +
        wDrop * 1.48 +
        wSix * (0.85 + Math.cos(sixAng) * 0.55) +
        wSpin * 0.92 +
        wFreeze * 1.68 +
        wKip * 0.42) *
      cloth;
    r.lHipZ = (wTop * (kickL * 0.24) + wSix * 0.34 + wFreeze * 0.42) * cloth;

    r.rHipX =
      (wTop * (-0.28 - kickR * 0.72) +
        wDrop * -0.74 +
        wSix * (-0.42 - Math.sin(sixAng) * 0.68) +
        wSpin * -0.24 +
        wFreeze * -0.18 +
        wKip * -0.92) *
      cloth;
    r.rKneeX =
      (wTop * (0.35 + (1 - kickR) * 0.45) +
        wDrop * 1.38 +
        wSix * (0.85 - Math.cos(sixAng) * 0.55) +
        wSpin * 1.25 +
        wFreeze * 0.24 +
        wKip * 0.42) *
      cloth;
    r.rHipZ = (wTop * (-kickR * 0.24) + wSix * -0.34 + wFreeze * -0.48) * cloth;

    // Arms: groove open during Toprock, planted supporting floor during 6-step/spin/freeze
    r.lSX = wTop * (-0.52 - beat * 0.38) + wDrop * -1.05 + wSix * -1.18 + wSpin * -1.05 + wFreeze * -1.24;
    r.lSZ = wTop * (0.34 + kickR * 0.46) + wSix * 0.48 + wSpin * 0.44 + wFreeze * 0.56;
    r.lEX = wTop * (-0.82 + kickL * 0.55) + wSix * -0.18 + wSpin * -1.18 + wFreeze * -0.92;

    r.rSX = wTop * (-0.52 + beat * 0.38) + wDrop * -1.05 + wSix * -1.18 + wSpin * -1.05 + wFreeze * 0.42;
    r.rSZ = wTop * (-0.34 - kickL * 0.46) + wSix * -0.48 + wSpin * -0.44 + wFreeze * -0.98;
    r.rEX = wTop * (-0.82 + kickR * 0.55) + wSix * -0.18 + wSpin * -1.18 + wFreeze * -0.38;

    r.leftHandOpen = wSix > 0.3 || wFreeze > 0.3 || wTop > 0.4;
    r.rightHandOpen = wSix > 0.3 || wFreeze > 0.3 || wTop > 0.4;
    r.happyWeight = 0.72 + wFreeze * 0.28;
    return r;
  }

  return r;
}

export function blendExpressionParams<T extends HumanExpressionOverride>(
  base: T,
  override: HumanExpressionOverride,
  weight: number,
): T {
  const w = THREE.MathUtils.clamp(weight, 0, 1);
  if (w <= 0.001) return base;
  return {
    browY: THREE.MathUtils.lerp(base.browY, override.browY, w),
    browRot: THREE.MathUtils.lerp(base.browRot, override.browRot, w),
    browX: THREE.MathUtils.lerp(base.browX, override.browX, w),
    upperLid: THREE.MathUtils.lerp(base.upperLid, override.upperLid, w),
    lowerLid: THREE.MathUtils.lerp(base.lowerLid, override.lowerLid, w),
    eyeScaleY: THREE.MathUtils.lerp(base.eyeScaleY, override.eyeScaleY, w),
    pupilScale: THREE.MathUtils.lerp(base.pupilScale, override.pupilScale, w),
    mouthWidth: THREE.MathUtils.lerp(base.mouthWidth, override.mouthWidth, w),
    mouthOpen: THREE.MathUtils.lerp(base.mouthOpen, override.mouthOpen, w),
    mouthY: THREE.MathUtils.lerp(base.mouthY, override.mouthY, w),
    cornerLift: THREE.MathUtils.lerp(base.cornerLift, override.cornerLift, w),
    cornerRot: THREE.MathUtils.lerp(base.cornerRot, override.cornerRot, w),
    cornerX: THREE.MathUtils.lerp(base.cornerX, override.cornerX, w),
    teethShow: THREE.MathUtils.lerp(base.teethShow, override.teethShow, w),
    tongueShow: THREE.MathUtils.lerp(base.tongueShow, override.tongueShow, w),
    blushOpacity: THREE.MathUtils.lerp(base.blushOpacity, override.blushOpacity, w),
    headTiltX: THREE.MathUtils.lerp(base.headTiltX, override.headTiltX, w),
  } as T;
}
