import type { Euler, Vector3 } from 'three';
import { FEEDING_CONFIG } from '../config/feedingConfig';
import type { FreyaNodeName } from '../types/game';
import type { FreyaNodeMap } from './loadCustomGlb';

export interface PoseSnapshot { pos: Vector3; rot: Euler; scale: Vector3 }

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
  neckPitchX: number;
  gulpNeckSwell: number;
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
  tongueRotZ: number;
  tongueBobY: number;
  excitedTail: boolean;
  tailWagSpeed: number;
  tailWagAmp: number;
  smileOverride: number | null;
  eyeSquint: boolean;
  mouthOpen: number;
}

const FEED_OUT: FeedingAnimOutput = {
  isEating: false, isGulpPhase: false, hoverWeight: 0, bounceY: 0, bodyPitchX: 0, neckPitchX: 0,
  gulpNeckSwell: 0, headPitchX: 0, headBobY: 0, headRollZ: 0, snoutBobY: 0, snoutScaleY: 1,
  snoutScaleXZ: 1, jawOpenDelta: 0, earPerkZ: 0, earPerkX: 0, earWiggleZ: 0,
  forceTongueVisible: false, tongueScaleMult: 1, tongueRotZ: 0, tongueBobY: 0,
  excitedTail: false, tailWagSpeed: 0, tailWagAmp: 0, smileOverride: null, eyeSquint: false, mouthOpen: 0
};

/**
 * Pure frame-by-frame motion math for excited mouth-hover anticipation and the ~1.65s
 * three-stage feeding sequence: Chew (`0..0.56`) -> Chin-lift Gulp (`0.56..0.92`) -> Satisfied Nod (`0.92..1`).
 */
export function computeFeedingAnim(
  t: number,
  hoverWeight: number,
  eatingStartedAt: number | null
): FeedingAnimOutput {
  const fc = FEEDING_CONFIG;
  let isEating = false, eatU = 0;
  if (eatingStartedAt !== null) {
    eatU = (t - eatingStartedAt) / fc.eatingDurationSec;
    if (eatU >= 0 && eatU < 1) isEating = true;
  }

  const out = FEED_OUT;
  out.isEating = isEating; out.isGulpPhase = false; out.hoverWeight = hoverWeight;
  out.bounceY = 0; out.bodyPitchX = hoverWeight * fc.hoverLeanBodyPitchRad;
  out.neckPitchX = 0; out.gulpNeckSwell = 0;
  out.headPitchX = hoverWeight * fc.hoverHeadPitchRad;
  out.headBobY = 0; out.headRollZ = 0;
  out.snoutBobY = hoverWeight * Math.abs(Math.sin(t * fc.hoverTongueBobSpeed)) * fc.hoverMouthBobAmp;
  out.snoutScaleY = 1 + hoverWeight * Math.sin(t * fc.hoverTongueBobSpeed) * 0.06;
  out.snoutScaleXZ = 1;
  out.jawOpenDelta = hoverWeight * (0.18 + Math.sin(t * fc.hoverTongueBobSpeed) * 0.08);
  out.earPerkZ = hoverWeight * fc.hoverEarPerkZ;
  out.earPerkX = hoverWeight * fc.hoverEarPerkX;
  out.earWiggleZ = 0;
  out.forceTongueVisible = hoverWeight > 0.15;
  out.tongueScaleMult = 1 + hoverWeight * (0.25 + Math.sin(t * fc.hoverTongueBobSpeed) * 0.18);
  out.tongueRotZ = hoverWeight * Math.sin(t * fc.hoverTongueBobSpeed * 0.8) * 0.18;
  out.tongueBobY = hoverWeight * Math.sin(t * fc.hoverTongueBobSpeed) * 0.012;
  out.excitedTail = hoverWeight > 0.15;
  out.tailWagSpeed = fc.hoverTailWagSpeed;
  out.tailWagAmp = fc.hoverTailWagAmp;
  out.smileOverride = hoverWeight > 0.2 ? 1.0 : null;
  out.eyeSquint = false;
  out.mouthOpen = hoverWeight * (0.56 + 0.12 * Math.sin(t * fc.hoverTongueBobSpeed));

  if (!isEating) return out;

  out.excitedTail = true;
  out.tailWagSpeed = fc.eatTailWagSpeed;
  out.tailWagAmp = fc.eatTailWagAmp;
  out.smileOverride = 1.05;

  if (eatU < fc.chewPhaseEnd) {
    // Stage 1 (~0.92s): happy rhythmic chewing with crumbs/hearts
    const chewU = eatU / fc.chewPhaseEnd;
    const chompWave = Math.sin(eatU * fc.eatingDurationSec * fc.chompFreqHz * Math.PI * 2);
    const chewEnv = Math.sin(chewU * Math.PI);
    out.forceTongueVisible = true;
    out.bodyPitchX += 0.1 * chewEnv;
    out.headPitchX += chompWave * fc.chompHeadPitchRad * (0.55 + 0.45 * chewEnv);
    out.headBobY = Math.abs(chompWave) * 0.04;
    out.headRollZ = Math.sin(t * 4.4) * 0.075 * chewEnv;
    out.snoutBobY = chompWave * fc.chompSnoutBobY;
    out.snoutScaleY = 1 - Math.abs(chompWave) * fc.chompSnoutSquash;
    out.snoutScaleXZ = 1 + Math.abs(chompWave) * (fc.chompSnoutSquash * 0.55);
    out.jawOpenDelta = 0.08 + Math.abs(chompWave) * 0.28;
    out.tongueScaleMult = 1.15 + Math.sin(t * fc.tongueWiggleSpeed) * 0.28;
    out.tongueRotZ = Math.sin(t * fc.tongueWiggleSpeed * 0.7) * fc.tongueWiggleAmp;
    out.tongueBobY = Math.sin(t * fc.tongueWiggleSpeed) * 0.015;
    out.earWiggleZ = Math.sin(t * 6.5) * (fc.chompEarWiggleAmp * 0.55) * chewEnv;
    out.bounceY = Math.abs(chompWave) * fc.joyBounceHeight * 0.42;
    out.mouthOpen = chewEnv * (0.28 + 0.68 * Math.abs(chompWave));
  } else if (eatU < fc.gulpPhaseEnd) {
    // Stage 2 (~0.60s): mouth seals shut, chin tilts up & back, smooth downward gulp ripple through Neck
    const gulpU = (eatU - fc.chewPhaseEnd) / (fc.gulpPhaseEnd - fc.chewPhaseEnd);
    const liftEnv = Math.sin(Math.min(1, gulpU / 0.55) * Math.PI);
    const ripple = Math.sin(Math.max(0, (gulpU - 0.18) / 0.75) * Math.PI);
    out.isGulpPhase = true;
    out.forceTongueVisible = false;
    out.mouthOpen = 0;
    out.jawOpenDelta = -0.06;
    out.eyeSquint = gulpU > 0.12 && gulpU < 0.88;
    out.headPitchX = fc.gulpHeadLiftRad * liftEnv + 0.1 * Math.max(0, Math.sin((gulpU - 0.45) / 0.55 * Math.PI));
    out.neckPitchX = fc.gulpNeckLiftRad * liftEnv + fc.gulpNeckDipRad * Math.pow(ripple, 1.4);
    out.gulpNeckSwell = fc.gulpNeckSwellAmp * ripple;
    out.headRollZ = Math.sin(gulpU * Math.PI) * 0.04;
    out.earPerkZ = -0.08 * liftEnv;
    out.earPerkX = -0.1 * liftEnv;
    out.snoutBobY = 0; out.snoutScaleY = 1; out.snoutScaleXZ = 1;
  } else {
    // Stage 3 (~0.13s): cute quick satisfied head nod & cozy closed smile
    const nodU = (eatU - fc.gulpPhaseEnd) / (1 - fc.gulpPhaseEnd);
    const nodEnv = Math.sin(nodU * Math.PI);
    out.isGulpPhase = true;
    out.forceTongueVisible = false;
    out.mouthOpen = 0;
    out.jawOpenDelta = -0.03;
    out.headPitchX = 0.18 * nodEnv;
    out.neckPitchX = 0.07 * nodEnv;
    out.headRollZ = 0.05 * nodEnv;
    out.earWiggleZ = 0.08 * nodEnv;
    out.snoutBobY = 0; out.snoutScaleY = 1; out.snoutScaleXZ = 1;
  }

  return out;
}
