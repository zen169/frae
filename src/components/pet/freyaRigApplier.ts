import type { Camera, Group, Mesh, Object3D } from 'three';
import { BATHROOM_CONFIG } from '../../config/bathroomConfig';
import { FREYA_POSES_CONFIG, type PosePostureOffsets } from '../../config/freyaPosesConfig';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { FreyaNodeName, TouchPart } from '../../types/game';
import {
  applyEyelidsOrEyeScale, applyMouthOpenMorph, type EyelidAnimState, type MouthAnimState, type MouthMorphRef
} from '../../utils/freyaFaceAnim';
import { applyMouthNodes, type FeedingAnimOutput, type PoseSnapshot } from '../../utils/freyaFeedingAnim';
import type { LandingFlexOutput } from '../../utils/freyaLandingAnim';
import { applyAdditiveWorldRotation, computeCameraAwareLookAngles } from '../../utils/freyaLookAt';
import type { SmoothMoodState, stepMoodState } from '../../utils/freyaMood';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import type { PawKey } from './FreyaTemplate';

const LEG_KEYS: readonly PawKey[] = ['FL', 'FR', 'BL', 'BR'];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface RigApplyParams {
  camera: Camera; freyaRoot: Object3D | null;
  nodes: FreyaNodeMap; rest: Partial<Record<FreyaNodeName, PoseSnapshot>>; usingMixer: boolean;
  po: PosePostureOffsets; m: SmoothMoodState; mo: ReturnType<typeof stepMoodState>; feed: FeedingAnimOutput;
  t: number; dt: number; isSleeping: boolean; held: boolean; squirming: boolean; hovering: boolean;
  energy: number; happiness: number; landFlex: LandingFlexOutput;
  scrubWig: number; scrubActive: boolean; cmdWagActive: boolean;
  rxKind: TouchPart | 'joy' | null; rxPaw: FreyaNodeName | null; rxK: number;
  pointerX: number; pointerY: number; smileMesh: Mesh | null;
  mouthMorphRef: React.MutableRefObject<MouthMorphRef | null>;
  eyelidStateRef: React.MutableRefObject<EyelidAnimState>;
  mouthStateRef: React.MutableRefObject<MouthAnimState>;
  footRefs?: React.MutableRefObject<Partial<Record<PawKey, Group | null>>>;
  tailPhaseRef: React.MutableRefObject<number>; headLookRef: React.MutableRefObject<{ yaw: number; pitch: number }>;
  eyeLookRef: React.MutableRefObject<{ yaw: number; pitch: number }>;
  eyebrowRef: React.MutableRefObject<{ y: number; tilt: number }>; nextTwitchRef: React.MutableRefObject<number>;
}

/** Applies eye/head cursor tracking, floor-safe upper-body landing flex, blinking, `MouthOpen`, eyebrows & tail wag. */
export function applyFreyaRig(p: RigApplyParams): void {
  const { camera, freyaRoot, nodes, rest, usingMixer, po, m, mo, feed, t, dt, isSleeping, held, squirming, hovering, energy, happiness, landFlex, scrubWig, scrubActive, cmdWagActive, rxKind, rxPaw, rxK } = p;
  const a = PET_LAYOUT_CONFIG.animations, ht = PET_LAYOUT_CONFIG.headTracking, pq = BATHROOM_CONFIG.pottySquirm, eb = FREYA_POSES_CONFIG.eyebrow;
  const squirmHip = squirming ? Math.sin(t * pq.hipSpeed) * pq.hipAmpRad : 0;
  const breathRate = (isSleeping ? a.breathSpeed * 0.58 : a.breathSpeed) * m.breathSpeedMult;
  const breath = Math.sin(t * breathRate) * (isSleeping ? a.breathAmount * 0.85 : a.breathAmount * 0.65);
  const idleSway = isSleeping || held ? 0 : Math.sin(t * breathRate * 0.44) * 0.014;
  const upperPitch = rxKind === 'body' ? Math.sin(t * 5.5) * 0.05 * rxK : rxKind === 'head' ? -0.04 * rxK : rxKind === 'nose' ? -0.06 * rxK : rxKind === 'paw' ? 0.03 * rxK : 0;
  const upperRoll = (rxKind === 'body' ? Math.sin(t * 6.0) * 0.06 * rxK : 0) + (rxKind === 'joy' ? Math.sin(t * 5.2) * 0.05 * rxK : 0) + mo.dirtyShake * 0.45 + mo.grumbleWiggle * 0.45 + scrubWig * 0.4 + idleSway;
  const spFlex = landFlex.spine, hdFlex = landFlex.head;

  // Floor-safe cushion: NEVER drop Body or bend Leg_* below y = 0; absorb impact through Spine/Neck/Head/Ears/Tail!
  if (usingMixer && freyaRoot) {
    if (nodes.Spine && spFlex > 0.001) applyAdditiveWorldRotation(nodes.Spine, freyaRoot, 0, spFlex * 0.16, 0);
  } else if (nodes.Body && rest.Body) {
    const b = nodes.Body, rb = rest.Body;
    b.position.y = rb.pos.y + po.yOffset;
    b.rotation.x = rb.rot.x + po.bodyTiltX + feed.bodyPitchX + upperPitch + spFlex * 0.12;
    b.rotation.z = rb.rot.z + upperRoll + squirmHip + mo.hungerSway;
  }

  if (nodes.Neck && (usingMixer || rest.Neck)) {
    if (usingMixer && freyaRoot) {
      const neckPitch = (isSleeping ? breath * 0.45 : p.headLookRef.current.pitch * 0.24 + upperPitch * 0.6 + breath * 0.42 + feed.bodyPitchX * 0.45) + hdFlex * 0.09;
      const neckYaw = isSleeping ? 0 : p.headLookRef.current.yaw * 0.24 + (rxKind === 'body' ? Math.sin(t * 5.0) * 0.05 * rxK : 0);
      applyAdditiveWorldRotation(nodes.Neck, freyaRoot, neckYaw, neckPitch, isSleeping ? 0 : upperRoll * 0.5);
    } else if (rest.Neck) {
      nodes.Neck.rotation.x = rest.Neck.rot.x + po.neckTiltX + Math.sin(t * breathRate - 0.3) * 0.015 + hdFlex * 0.09;
    }
  }

  if (nodes.Tail && (usingMixer || rest.Tail)) {
    const excited = (!isSleeping && (held || rxKind === 'body' || rxKind === 'head' || rxKind === 'joy' || rxKind === 'paw' || feed.excitedTail || scrubActive)) || cmdWagActive;
    p.tailPhaseRef.current += dt * (isSleeping && !cmdWagActive ? a.tailWagSpeed * 0.32 : feed.excitedTail ? feed.tailWagSpeed : excited ? a.tailFastWagSpeed : a.tailWagSpeed * m.tailSpeedMult);
    const wagAmp = isSleeping && !cmdWagActive ? a.tailWagAmp * 0.14 : feed.excitedTail ? feed.tailWagAmp * 0.72 : excited ? a.tailFastWagAmp * 0.58 : a.tailWagAmp * m.tailAmpMult * 0.42;
    const wag = Math.sin(p.tailPhaseRef.current) * wagAmp;
    if (usingMixer && freyaRoot) {
      applyAdditiveWorldRotation(nodes.Tail, freyaRoot, wag * 0.55, -spFlex * 0.14, wag * 0.3);
      if (nodes.Tail_Mid) applyAdditiveWorldRotation(nodes.Tail_Mid, freyaRoot, Math.sin(p.tailPhaseRef.current - 0.45) * wagAmp * 0.55, -hdFlex * 0.08, 0);
      if (nodes.Tail_Tip) applyAdditiveWorldRotation(nodes.Tail_Tip, freyaRoot, Math.sin(p.tailPhaseRef.current - 0.9) * wagAmp * 0.65, 0, 0);
    } else if (rest.Tail) {
      nodes.Tail.rotation.x = rest.Tail.rot.x + po.tailPitchX - spFlex * 0.12 + (isSleeping ? 0 : Math.abs(Math.sin(p.tailPhaseRef.current * 0.5)) * 0.04);
      nodes.Tail.rotation.z = rest.Tail.rot.z + wag;
    }
  }

  // Real 3D eyelids blinking + sleepy drooping (energy < 70%) + full closed sleep eyes.
  applyEyelidsOrEyeScale(nodes, { Eye_L: rest.Eye_L?.scale.y, Eye_R: rest.Eye_R?.scale.y }, usingMixer, p.eyelidStateRef.current, t, dt, energy, a.blinkIntervalSec, a.blinkJitterSec, a.blinkDurationSec, m.blinkIntervalMult, m.blinkDurationMult, isSleeping, rxKind === 'nose' || feed.eyeSquint, hovering, m.eyeScaleY);

  // Expressive eyebrows: lift gently when happy/excited/hovering food, droop smoothly when sad/sleepy.
  const happyBoost = !isSleeping && (hovering || feed.isEating || rxKind === 'joy' || rxKind === 'head' || rxKind === 'body' || cmdWagActive) ? 1 : 0;
  const sadFactor = clamp((1 - m.smileCurve) * 0.65, 0, 1);
  const sleepyFactor = isSleeping ? 0.75 : clamp((70 - energy) / 70, 0, 0.85);
  const ebTargetY = happyBoost * eb.happyLiftY + Math.max(sadFactor, sleepyFactor) * eb.sadDropY + Math.sin(t * breathRate * 0.6) * 0.0022;
  const ebTargetTilt = happyBoost * eb.happyTiltZ + sadFactor * eb.sadTiltZ + (isSleeping ? -0.1 : 0);
  const ebK = 1 - Math.exp(-eb.lerpSpeed * dt);
  p.eyebrowRef.current.y += (ebTargetY - p.eyebrowRef.current.y) * ebK;
  p.eyebrowRef.current.tilt += (ebTargetTilt - p.eyebrowRef.current.tilt) * ebK;
  if (nodes.Eyebrow_L && (usingMixer || rest.Eyebrow_L)) {
    nodes.Eyebrow_L.position.y = (usingMixer ? nodes.Eyebrow_L.position.y : rest.Eyebrow_L!.pos.y) + p.eyebrowRef.current.y;
    nodes.Eyebrow_L.rotation.z = (usingMixer ? nodes.Eyebrow_L.rotation.z : rest.Eyebrow_L!.rot.z) - p.eyebrowRef.current.tilt * 0.65;
  }
  if (nodes.Eyebrow_R && (usingMixer || rest.Eyebrow_R)) {
    nodes.Eyebrow_R.position.y = (usingMixer ? nodes.Eyebrow_R.position.y : rest.Eyebrow_R!.pos.y) + p.eyebrowRef.current.y;
    nodes.Eyebrow_R.rotation.z = (usingMixer ? nodes.Eyebrow_R.rotation.z : rest.Eyebrow_R!.rot.z) + p.eyebrowRef.current.tilt * 0.65;
  }

  // Dynamic MouthOpen shape key (closed at rest; opens for hover, eat, taps/Happy, & happy pants).
  if (usingMixer) applyMouthOpenMorph(p.mouthMorphRef.current, p.mouthStateRef.current, t, dt, isSleeping, happiness, hovering, feed.isEating, feed.mouthOpen, rxKind !== null, rxK);
  else applyMouthNodes(nodes, rest, feed, m.tongueScale, po.jawOpenAdd, isSleeping);

  if (p.smileMesh) {
    const sc = feed.smileOverride ?? m.smileCurve;
    p.smileMesh.rotation.z = sc >= 0 ? Math.PI : 0; p.smileMesh.scale.y = Math.max(0.28, Math.abs(sc));
  }

  if (freyaRoot && nodes.Head) {
    computeCameraAwareLookAngles(camera, freyaRoot, nodes.Head, p.pointerX, p.pointerY, ht.maxYaw, ht.maxPitch, isSleeping, dt, ht.lerpSpeed * (hovering ? 1.45 : 1), p.headLookRef.current, { maxYaw: ht.eyeMaxYaw, maxPitch: ht.eyeMaxPitch, dampSpeed: ht.eyeLerpSpeed * (hovering ? 1.35 : 1), state: p.eyeLookRef.current });
  }
  if (nodes.Head && (usingMixer || rest.Head)) {
    const h = nodes.Head, rh = rest.Head;
    const hPitchAdd = p.headLookRef.current.pitch + (isSleeping ? breath * 0.35 : m.headNodPitch + mo.sleepyNod + breath * 0.3) + feed.headPitchX + (rxKind === 'nose' ? -0.14 * rxK : 0) + hdFlex * 0.08;
    const hRollAdd = (isSleeping ? 0 : mo.hungerTilt + Math.sin(t * breathRate * 0.42) * 0.018) + feed.headRollZ + (rxKind === 'head' || rxKind === 'joy' ? 0.08 * rxK : 0) - scrubWig * 0.16;
    if (usingMixer && freyaRoot) applyAdditiveWorldRotation(h, freyaRoot, p.headLookRef.current.yaw, hPitchAdd, hRollAdd);
    else if (rh) {
      h.position.y = rh.pos.y + Math.sin(t * breathRate - 0.5) * (a.headBobAmount * 0.55) + (rxKind === 'head' || rxKind === 'joy' ? 0.03 * rxK : 0) + feed.headBobY * 0.4;
      h.rotation.y = rh.rot.y + p.headLookRef.current.yaw; h.rotation.x = rh.rot.x + po.headTiltX + hPitchAdd; h.rotation.z = rh.rot.z + po.headRollZ + hRollAdd;
    }
  }
  // Smooth leading eyeball cursor tracking (applied after Head so eyes lead naturally; eyelids stay independent!).
  if (usingMixer && freyaRoot) {
    if (nodes.Eye_L) applyAdditiveWorldRotation(nodes.Eye_L, freyaRoot, p.eyeLookRef.current.yaw, p.eyeLookRef.current.pitch, 0);
    if (nodes.Eye_R) applyAdditiveWorldRotation(nodes.Eye_R, freyaRoot, p.eyeLookRef.current.yaw, p.eyeLookRef.current.pitch, 0);
  } else {
    if (nodes.Eye_L && rest.Eye_L) nodes.Eye_L.rotation.set(rest.Eye_L.rot.x + p.eyeLookRef.current.pitch, rest.Eye_L.rot.y + p.eyeLookRef.current.yaw, rest.Eye_L.rot.z);
    if (nodes.Eye_R && rest.Eye_R) nodes.Eye_R.rotation.set(rest.Eye_R.rot.x + p.eyeLookRef.current.pitch, rest.Eye_R.rot.y + p.eyeLookRef.current.yaw, rest.Eye_R.rot.z);
  }
  if (nodes.Nose && (usingMixer || rest.Nose)) {
    const sq = rxKind === 'nose' ? 1 + 0.28 * rxK : 1, rn = usingMixer ? nodes.Nose.scale : rest.Nose!.scale;
    nodes.Nose.scale.set(rn.x * sq, rn.y / sq, rn.z * sq);
  }
  const inTwitch = !isSleeping && t >= p.nextTwitchRef.current && t <= p.nextTwitchRef.current + a.earTwitchDurationSec;
  if (t > p.nextTwitchRef.current + a.earTwitchDurationSec) p.nextTwitchRef.current = t + a.earTwitchIntervalSec + Math.random() * 2.2;
  const tw = inTwitch ? Math.sin(((t - p.nextTwitchRef.current) / a.earTwitchDurationSec) * Math.PI * 2) * a.earTwitchAmp : 0;
  const earBounce = Math.sin(t * breathRate - 0.8) * 0.024;
  const wig = (rxKind === 'head' || rxKind === 'nose' || rxKind === 'joy' || rxKind === 'body' ? Math.sin(t * 6.5) * 0.09 * rxK : 0) + mo.dirtyShake * 0.35 + feed.earWiggleZ;
  const earDroop = (usingMixer ? (isSleeping ? 0 : m.earDroopZ) : po.earDroop + (isSleeping ? 0 : m.earDroopZ)) + hdFlex * 0.24;
  if (nodes.Ear_L && (usingMixer || rest.Ear_L)) {
    if (usingMixer && freyaRoot) applyAdditiveWorldRotation(nodes.Ear_L, freyaRoot, 0, m.earDroopBackX + feed.earPerkX, earDroop + earBounce + feed.earPerkZ + tw + wig);
    else if (rest.Ear_L) { nodes.Ear_L.rotation.z = rest.Ear_L.rot.z + earDroop + earBounce + feed.earPerkZ + tw + wig; nodes.Ear_L.rotation.x = rest.Ear_L.rot.x + m.earDroopBackX + feed.earPerkX; }
  }
  if (nodes.Ear_R && (usingMixer || rest.Ear_R)) {
    if (usingMixer && freyaRoot) applyAdditiveWorldRotation(nodes.Ear_R, freyaRoot, 0, m.earDroopBackX + feed.earPerkX, -(earDroop + earBounce + feed.earPerkZ + tw * 0.5 + wig));
    else if (rest.Ear_R) { nodes.Ear_R.rotation.z = rest.Ear_R.rot.z - earDroop - earBounce - feed.earPerkZ - tw * 0.5 - wig; nodes.Ear_R.rotation.x = rest.Ear_R.rot.x + m.earDroopBackX + feed.earPerkX; }
  }

  // Keep all 4 paws planted solidly on y = 0 when usingMixer; only swing legs when picked up (held) or potty squirming!
  LEG_KEYS.forEach((key, idx) => {
    const legName = `Leg_${key}` as FreyaNodeName, pawName = `Paw_${key}` as FreyaNodeName;
    const leg = nodes[legName], rl = rest[legName], paw = nodes[pawName], rp = rest[pawName];
    const isFront = idx < 2, side = idx % 2 === 0 ? -1 : 1;
    const squirmLift = squirming ? Math.max(0, Math.sin(t * pq.pawSpeed + (idx % 2 === 0 ? 0 : Math.PI))) * (pq.pawLiftAmp * 6) : 0;
    const holdSwing = held ? Math.sin(t * 13 + idx * 1.5) * 0.34 : 0;
    const tapLift = !usingMixer && rxKind === 'paw' && rxPaw === pawName ? -0.52 * rxK : 0;
    const legRotX = (isFront ? po.legFrontRotX : po.legBackRotX) + holdSwing + tapLift - squirmLift * 0.35;
    const pawRotX = (isFront ? po.pawFrontRotX : po.pawBackRotX) + squirmLift * 0.7;
    if (usingMixer && freyaRoot) {
      if (held || squirming) {
        if (leg) applyAdditiveWorldRotation(leg, freyaRoot, 0, holdSwing - squirmLift * 0.25, 0);
        if (paw && held) applyAdditiveWorldRotation(paw, freyaRoot, 0, holdSwing, 0);
      }
    } else {
      if (leg && rl) { leg.rotation.x = rl.rot.x + legRotX; leg.rotation.z = rl.rot.z + side * (isFront ? po.legFrontSpreadZ : po.legBackSpreadZ); }
      if (paw && rp) paw.rotation.x = rp.rot.x + pawRotX;
      const foot = p.footRefs?.current[key];
      if (foot) foot.rotation.x = held ? 0.18 : -(po.bodyTiltX + legRotX + pawRotX);
    }
  });
}
