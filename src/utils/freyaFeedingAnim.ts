import type { Euler, Vector3 } from 'three';
import { FEEDING_CONFIG } from '../config/feedingConfig';
import type { ConsumeStyle, FreyaNodeName } from '../types/game';
import type { FreyaNodeMap } from './loadCustomGlb';

export interface PoseSnapshot { pos: Vector3; rot: Euler; scale: Vector3 }

const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const safePow = (base: number, exp: number): number => (base <= 0 ? 0 : Math.pow(base, exp));
const smoothstep = (u: number): number => { const c = clamp01(u); return c * c * (3 - 2 * c); };

export function captureRestPoses(nodes: FreyaNodeMap): Partial<Record<FreyaNodeName, PoseSnapshot>> {
  const snaps: Partial<Record<FreyaNodeName, PoseSnapshot>> = {};
  (Object.keys(nodes) as FreyaNodeName[]).forEach((name) => {
    const n = nodes[name];
    if (n) snaps[name] = { pos: n.position.clone(), rot: n.rotation.clone(), scale: n.scale.clone() };
  });
  return snaps;
}

export function applyMouthNodes(
  nodes: FreyaNodeMap,
  rest: Partial<Record<FreyaNodeName, PoseSnapshot>>,
  feed: FeedingAnimOutput,
  baseTongueScale: number,
  jawOpenAdd = 0,
  isSleeping = false
) {
  if (nodes.Jaw && rest.Jaw) {
    const baseOpen = rest.Jaw.rot.x;
    const targetOpen = isSleeping
      ? Math.max(0.02, baseOpen + jawOpenAdd)
      : feed.isGulpPhase
        ? Math.max(0.0, baseOpen + feed.jawOpenDelta)
        : Math.max(0.02, baseOpen + jawOpenAdd + feed.jawOpenDelta);
    nodes.Jaw.rotation.x = targetOpen;
  }
  if (nodes.Tongue && rest.Tongue) {
    const tScale = feed.forceTongueVisible ? feed.tongueScaleMult : baseTongueScale;
    nodes.Tongue.visible = !isSleeping && !feed.isGulpPhase && tScale > 0.04;
    nodes.Tongue.position.y = rest.Tongue.pos.y + feed.tongueBobY;
    nodes.Tongue.rotation.x = rest.Tongue.rot.x + feed.tongueRotX;
    nodes.Tongue.rotation.z = rest.Tongue.rot.z + feed.tongueRotZ;
    nodes.Tongue.scale.set(rest.Tongue.scale.x * tScale, rest.Tongue.scale.y * tScale, rest.Tongue.scale.z * tScale);
  }
  if (nodes.Snout && rest.Snout) {
    nodes.Snout.position.y = rest.Snout.pos.y + (nodes.Jaw ? feed.snoutBobY * 0.25 : feed.snoutBobY);
    nodes.Snout.scale.set(rest.Snout.scale.x * feed.snoutScaleXZ, rest.Snout.scale.y * feed.snoutScaleY, rest.Snout.scale.z * feed.snoutScaleXZ);
  }
}

export interface FeedingAnimOutput {
  isEating: boolean;
  isGulpPhase: boolean;
  hoverWeight: number;
  bounceY: number;
  bodyPitchX: number;
  spinePitchX: number;
  neckPitchX: number;
  headPitchX: number;
  headBobY: number;
  headRollZ: number;
  snoutBobY: number;
  snoutScaleY: number;
  snoutScaleXZ: number;
  jawOpenDelta: number;
  earPerkZ: number;
  earPerkX: number;
  earWiggleZ: number;
  forceTongueVisible: boolean;
  tongueScaleMult: number;
  tongueRotX: number;
  tongueRotZ: number;
  tongueBobY: number;
  excitedTail: boolean;
  tailWagSpeed: number;
  tailWagAmp: number;
  smileOverride: number | null;
  eyeSquint: boolean;
  mouthOpen: number;
  mouthDampSpeed: number;
}

const FEED_OUT: FeedingAnimOutput = {
  isEating: false, isGulpPhase: false, hoverWeight: 0, bounceY: 0, bodyPitchX: 0, spinePitchX: 0,
  neckPitchX: 0, headPitchX: 0, headBobY: 0, headRollZ: 0, snoutBobY: 0, snoutScaleY: 1,
  snoutScaleXZ: 1, jawOpenDelta: 0, earPerkZ: 0, earPerkX: 0, earWiggleZ: 0,
  forceTongueVisible: false, tongueScaleMult: 1, tongueRotX: 0, tongueRotZ: 0, tongueBobY: 0,
  excitedTail: false, tailWagSpeed: 0, tailWagAmp: 0, smileOverride: null, eyeSquint: false,
  mouthOpen: 0, mouthDampSpeed: FEEDING_CONFIG.eatMouthDampSpeed
};

/**
 * Pure zero-GC, NaN-proof motion math for mouth-hover anticipation,
 * solid eating (`~2.35s`: Chew -> Chin-lift Gulp -> Settle), and
 * liquid drinking (`~2.0s`: Tilt Down -> 4 Rhythmic Lapping Dips -> Satisfied Lift + Blink).
 */
export function computeFeedingAnim(
  t: number,
  hoverWeight: number,
  eatingStartedAt: number | null,
  consumeStyle: ConsumeStyle = 'eat',
  crouchWeight = 0,
  catchMouthOpen = 0
): FeedingAnimOutput {
  const fc = FEEDING_CONFIG;
  const jc = fc.jumpCatch;
  const dur = consumeStyle === 'drink' ? fc.drinkingDurationSec : fc.eatingDurationSec;
  let isEating = false, eatU = 0;
  if (eatingStartedAt !== null) {
    eatU = (t - eatingStartedAt) / dur;
    if (eatU >= 0 && eatU < 1) isEating = true;
  }

  const out = FEED_OUT;
  const excitedW = Math.max(hoverWeight, crouchWeight);
  out.isEating = isEating; out.isGulpPhase = false; out.hoverWeight = excitedW;
  out.bounceY = crouchWeight * jc.crouchBodyDropY;
  out.bodyPitchX = hoverWeight * fc.hoverLeanBodyPitchRad;
  out.spinePitchX = crouchWeight * jc.crouchSpinePitchRad;
  out.neckPitchX = crouchWeight * jc.crouchNeckPitchRad;
  out.headPitchX = hoverWeight * fc.hoverHeadPitchRad + crouchWeight * jc.crouchHeadPitchRad;
  out.headBobY = 0; out.headRollZ = 0;
  out.snoutBobY = excitedW * Math.abs(Math.sin(t * fc.hoverTongueBobSpeed)) * fc.hoverMouthBobAmp;
  out.snoutScaleY = 1 + excitedW * Math.sin(t * fc.hoverTongueBobSpeed) * 0.05;
  out.snoutScaleXZ = 1;
  out.jawOpenDelta = Math.max(hoverWeight * (0.18 + Math.sin(t * fc.hoverTongueBobSpeed) * 0.06), crouchWeight * 0.16, catchMouthOpen * 0.34);
  out.earPerkZ = Math.min(hoverWeight * fc.hoverEarPerkZ, crouchWeight * jc.crouchEarPerkZ);
  out.earPerkX = Math.max(hoverWeight * fc.hoverEarPerkX, crouchWeight * jc.crouchEarPerkX);
  out.earWiggleZ = 0;
  out.forceTongueVisible = excitedW > 0.15 || catchMouthOpen > 0.25;
  out.tongueScaleMult = 1 + excitedW * (0.22 + Math.sin(t * fc.hoverTongueBobSpeed) * 0.15);
  out.tongueRotX = 0;
  out.tongueRotZ = excitedW * Math.sin(t * fc.hoverTongueBobSpeed * 0.8) * 0.16;
  out.tongueBobY = excitedW * Math.sin(t * fc.hoverTongueBobSpeed) * 0.01;
  out.excitedTail = excitedW > 0.15 || catchMouthOpen > 0.1;
  out.tailWagSpeed = crouchWeight > 0.2 ? jc.crouchTailWagSpeed : fc.hoverTailWagSpeed;
  out.tailWagAmp = crouchWeight > 0.2 ? jc.crouchTailWagAmp : fc.hoverTailWagAmp;
  out.smileOverride = excitedW > 0.2 || catchMouthOpen > 0.2 ? 1.0 : null;
  out.eyeSquint = false;
  out.mouthOpen = Math.max(
    hoverWeight * (0.52 + 0.1 * Math.sin(t * fc.hoverTongueBobSpeed)),
    crouchWeight * (jc.crouchMouthOpen + 0.08 * Math.sin(t * 9)),
    catchMouthOpen
  );
  out.mouthDampSpeed = catchMouthOpen > 0.2 ? 26 : consumeStyle === 'drink' ? fc.drinkMouthDampSpeed : fc.eatMouthDampSpeed;

  if (!isEating) return out;

  out.excitedTail = true;
  out.smileOverride = 1.04;

  if (consumeStyle === 'drink') {
    out.tailWagSpeed = fc.drinkTailWagSpeed;
    out.tailWagAmp = fc.drinkTailWagAmp;
    out.snoutBobY = 0; out.snoutScaleY = 1; out.snoutScaleXZ = 1;
    out.bodyPitchX = 0;

    if (eatU < fc.drinkTiltEnd) {
      const k = smoothstep(eatU / fc.drinkTiltEnd);
      out.neckPitchX = fc.drinkNeckTiltRad * k;
      out.headPitchX = fc.drinkHeadTiltRad * k;
      out.mouthOpen = fc.drinkMouthMin * k;
      out.jawOpenDelta = 0.10 * k;
      out.forceTongueVisible = k > 0.25;
      out.tongueScaleMult = 1 + 0.18 * k;
      out.tongueRotX = 0.22 * k;
      out.earPerkZ = -0.08 * k;
      out.earPerkX = 0.06 * k;
    } else if (eatU < fc.drinkLapEnd) {
      const lapU = clamp01((eatU - fc.drinkTiltEnd) / (fc.drinkLapEnd - fc.drinkTiltEnd));
      const lapWave = 0.5 - 0.5 * Math.cos(lapU * fc.drinkLapCount * Math.PI * 2);
      out.neckPitchX = fc.drinkNeckTiltRad + fc.drinkNeckBobRad * lapWave;
      out.headPitchX = fc.drinkHeadTiltRad + fc.drinkHeadScoopRad * lapWave;
      out.headBobY = 0.012 * (1 - lapWave);
      out.headRollZ = Math.sin(lapU * Math.PI * 2) * 0.04;
      out.mouthOpen = fc.drinkMouthMin + (fc.drinkMouthMax - fc.drinkMouthMin) * lapWave;
      out.jawOpenDelta = 0.10 + 0.24 * lapWave;
      out.forceTongueVisible = true;
      out.tongueScaleMult = 1.18 + 0.34 * lapWave;
      out.tongueBobY = 0.014 * (1 - lapWave) - 0.008 * lapWave;
      out.tongueRotX = 0.22 + 0.32 * lapWave;
      out.tongueRotZ = Math.sin(lapU * fc.drinkLapCount * Math.PI) * 0.12;
      out.earPerkZ = -0.08;
      out.earPerkX = 0.06;
      out.earWiggleZ = 0.045 * lapWave;
    } else {
      const finU = clamp01((eatU - fc.drinkLapEnd) / (1 - fc.drinkLapEnd));
      const returnK = 1 - smoothstep(finU);
      const liftEnv = Math.sin(finU * Math.PI);
      out.neckPitchX = fc.drinkNeckTiltRad * returnK;
      out.headPitchX = fc.drinkHeadTiltRad * returnK + fc.drinkFinishLiftRad * liftEnv;
      out.headRollZ = 0.045 * liftEnv;
      out.mouthOpen = fc.drinkMouthMin * returnK;
      out.jawOpenDelta = 0.10 * returnK;
      out.forceTongueVisible = finU < 0.35;
      out.tongueScaleMult = 1 + 0.18 * returnK;
      out.tongueRotX = 0.22 * returnK;
      out.earPerkZ = -0.08 * returnK;
      out.earWiggleZ = 0.04 * liftEnv;
      out.eyeSquint = finU > 0.12 && finU < 0.78;
    }
    return out;
  }

  out.tailWagSpeed = fc.eatTailWagSpeed;
  out.tailWagAmp = fc.eatTailWagAmp;

  if (eatU < fc.chewPhaseEnd) {
    // Stage 1 (~1.25s): smooth relaxed chewing at ~2.8 Hz with gentle head bobs & ear perk
    const chewU = clamp01(eatU / fc.chewPhaseEnd);
    const chompWave = Math.sin(eatU * fc.eatingDurationSec * fc.chompFreqHz * Math.PI * 2);
    const chompOpen = Math.abs(chompWave);
    const chewEnv = Math.sin(chewU * Math.PI);
    out.forceTongueVisible = true;
    out.bodyPitchX += 0.06 * chewEnv;
    out.headPitchX = chompWave * fc.chompHeadPitchRad * (0.45 + 0.55 * chewEnv);
    out.headBobY = chompOpen * 0.025;
    out.headRollZ = Math.sin(chewU * Math.PI * 2) * 0.055 * chewEnv;
    out.snoutBobY = chompWave * fc.chompSnoutBobY;
    out.snoutScaleY = 1 - chompOpen * fc.chompSnoutSquash;
    out.snoutScaleXZ = 1 + chompOpen * (fc.chompSnoutSquash * 0.5);
    out.jawOpenDelta = 0.06 + chompOpen * 0.22;
    out.tongueScaleMult = 1.1 + Math.sin(t * fc.tongueWiggleSpeed) * 0.18;
    out.tongueRotZ = Math.sin(t * fc.tongueWiggleSpeed * 0.7) * fc.tongueWiggleAmp;
    out.tongueBobY = Math.sin(t * fc.tongueWiggleSpeed) * 0.01;
    out.earPerkZ = -0.1 * chewEnv;
    out.earWiggleZ = Math.sin(eatU * fc.eatingDurationSec * 2.8 * Math.PI * 2) * fc.chompEarWiggleAmp * 0.5 * chewEnv;
    out.bounceY = chompOpen * fc.joyBounceHeight * 0.35;
    out.mouthOpen = (0.18 + 0.62 * chompOpen) * Math.min(1, chewU * 5);
  } else if (eatU < fc.gulpPhaseEnd) {
    // Stage 2 (~0.85s): smooth mouth close (0.22s), gentle ~12° chin lift, downward Neck -> Spine ripple (NaN-safe!)
    const gulpDur = (fc.gulpPhaseEnd - fc.chewPhaseEnd) * fc.eatingDurationSec;
    const gulpU = clamp01((eatU - fc.chewPhaseEnd) / (fc.gulpPhaseEnd - fc.chewPhaseEnd));
    const closeU = clamp01((gulpU * gulpDur) / fc.gulpMouthCloseSec);
    const liftEnv = Math.sin(clamp01(gulpU / 0.62) * Math.PI);
    const neckDipEnv = Math.sin(clamp01((gulpU - 0.24) / 0.7) * Math.PI);
    const spineRipple = Math.sin(clamp01((gulpU - 0.38) / 0.58) * Math.PI);
    out.isGulpPhase = true;
    out.forceTongueVisible = false;
    out.mouthOpen = 0.22 * (1 - closeU) * (1 - closeU);
    out.jawOpenDelta = -0.05 * closeU;
    out.eyeSquint = gulpU > 0.62 && gulpU < 0.96;
    out.headPitchX = fc.gulpHeadLiftRad * liftEnv + 0.06 * spineRipple;
    out.neckPitchX = fc.gulpNeckLiftRad * liftEnv + fc.gulpNeckDipRad * safePow(neckDipEnv, 1.4);
    out.spinePitchX = fc.gulpSpineLiftRad * spineRipple;
    out.headRollZ = Math.sin(gulpU * Math.PI) * 0.03;
    out.earPerkZ = -0.06 * liftEnv;
    out.earPerkX = -0.07 * liftEnv;
    out.snoutBobY = 0; out.snoutScaleY = 1; out.snoutScaleXZ = 1;
  } else {
    // Stage 3 (~0.25s): cozy happy blink & satisfied head settle back to neutral
    const settleU = clamp01((eatU - fc.gulpPhaseEnd) / (1 - fc.gulpPhaseEnd));
    const settleEnv = Math.sin(settleU * Math.PI);
    out.isGulpPhase = true;
    out.forceTongueVisible = false;
    out.mouthOpen = 0;
    out.jawOpenDelta = -0.02 * (1 - settleU);
    out.eyeSquint = settleU < 0.65;
    out.headPitchX = 0.09 * settleEnv;
    out.neckPitchX = 0.04 * settleEnv;
    out.headRollZ = 0.04 * settleEnv;
    out.earWiggleZ = 0.05 * settleEnv;
    out.snoutBobY = 0; out.snoutScaleY = 1; out.snoutScaleXZ = 1;
  }

  return out;
}
