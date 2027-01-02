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
const BROW_SIDES = ['L', 'R'] as const;
const REST_EYE_SCALE: Partial<Record<'Eye_L' | 'Eye_R', number>> = { Eye_L: undefined, Eye_R: undefined };
const EYE_LOOK_OPTS = { maxYaw: 0, maxPitch: 0, dampSpeed: 0, state: { yaw: 0, pitch: 0 } };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface WetShakeOutput { active: boolean; env: number; phase: number }
export type SleepTwitchKind = 'earL' | 'earR' | 'paws' | 'tail' | 'nose';
export interface SleepTwitchState {
  nextAt: number;
  startedAt: number;
  duration: number;
  kind: SleepTwitchKind;
  pawIdx: number;
}
export function createSleepTwitchState(): SleepTwitchState {
  return { nextAt: 2.2, startedAt: -10, duration: 0.5, kind: 'earL', pawIdx: 0 };
}
const SLEEP_TWITCH_KINDS: readonly SleepTwitchKind[] = ['earL', 'earR', 'paws', 'tail', 'nose'];

export interface RigApplyParams {
  camera: Camera; freyaRoot: Object3D | null;
  nodes: FreyaNodeMap; rest: Partial<Record<FreyaNodeName, PoseSnapshot>>; usingMixer: boolean;
  po: PosePostureOffsets; m: SmoothMoodState; mo: ReturnType<typeof stepMoodState>; feed: FeedingAnimOutput;
  t: number; dt: number; isSleeping: boolean; isSleepBelly?: boolean; held: boolean; dangleWeight: number; squirming: boolean; hovering: boolean; calmJumpReady?: boolean;
  energy: number; happiness: number; landFlex: LandingFlexOutput;
  scrubWig: number; scrubActive: boolean; isBeingSoaped: boolean; isShowering: boolean; wetShake: WetShakeOutput;
  cmdWagActive: boolean; rxKind: TouchPart | 'joy' | null; rxPaw: FreyaNodeName | null; rxK: number;
  pointerX: number; pointerY: number; smileMesh: Mesh | null;
  mouthMorphRef: React.MutableRefObject<MouthMorphRef | null>;
  eyelidStateRef: React.MutableRefObject<EyelidAnimState>;
  mouthStateRef: React.MutableRefObject<MouthAnimState>;
  footRefs?: React.MutableRefObject<Partial<Record<PawKey, Group | null>>>;
  tailPhaseRef: React.MutableRefObject<number>; headLookRef: React.MutableRefObject<{ yaw: number; pitch: number }>;
  eyeLookRef: React.MutableRefObject<{ yaw: number; pitch: number }>;
  eyebrowRef: React.MutableRefObject<{ y: number; tilt: number }>; nextTwitchRef: React.MutableRefObject<number>;
  sleepTwitchRef?: React.MutableRefObject<SleepTwitchState>;
}

/** Applies eye/head look-at, floor-safe landing cushion, wet-shake wave, closed bath eyes, blinking & tail wag. */
export function applyFreyaRig(p: RigApplyParams): void {
  const { camera, freyaRoot, nodes, rest, usingMixer, po, m, mo, feed, t, dt, isSleeping, isSleepBelly = false, held, dangleWeight, squirming, hovering, calmJumpReady = false, energy, happiness, landFlex, scrubWig, scrubActive, isBeingSoaped, isShowering, wetShake, cmdWagActive, rxKind, rxPaw, rxK } = p;
  const a = PET_LAYOUT_CONFIG.animations, ht = PET_LAYOUT_CONFIG.headTracking, pq = BATHROOM_CONFIG.pottySquirm, eb = FREYA_POSES_CONFIG.eyebrow, ws = BATHROOM_CONFIG.wetShake, bm = BATHROOM_CONFIG.bathMode;
  const calm = calmJumpReady && !isSleeping && !held;
  const squirmHip = squirming && !calm ? Math.sin(t * pq.hipSpeed) * pq.hipAmpRad : 0;
  const breathRate = (isSleeping ? a.breathSpeed * 0.58 : calm ? a.breathSpeed * 1.15 : a.breathSpeed) * m.breathSpeedMult;
  const breath = Math.sin(t * breathRate) * (isSleeping ? a.breathAmount * 0.85 : calm ? a.breathAmount * 0.95 : a.breathAmount * 0.65);
  const idleSway = isSleeping || held || calm ? 0 : Math.sin(t * breathRate * 0.44) * 0.014;
  const rxActive = !isSleeping && !calm && rxKind !== null;
  // Step random cozy dream twitching whenever Freya is asleep (both Sleep & SleepBelly).
  let stKind: SleepTwitchKind | null = null, stSig = 0, stPaw = 0;
  const st = p.sleepTwitchRef?.current;
  if (st) {
    if (!isSleeping) {
      if (st.nextAt < t + 1.8) st.nextAt = t + 1.8 + Math.random() * 2.2;
      st.startedAt = -10;
    } else {
      const cfgTw = FREYA_POSES_CONFIG.sleepTwitch;
      if (t >= st.nextAt) {
        st.startedAt = t;
        st.duration = cfgTw.minDurationSec + Math.random() * (cfgTw.maxDurationSec - cfgTw.minDurationSec);
        st.kind = SLEEP_TWITCH_KINDS[Math.floor(Math.random() * SLEEP_TWITCH_KINDS.length)];
        st.pawIdx = Math.floor(Math.random() * 4);
        st.nextAt = t + cfgTw.minIntervalSec + Math.random() * (cfgTw.maxIntervalSec - cfgTw.minIntervalSec);
      }
      const el = t - st.startedAt;
      if (el >= 0 && el <= st.duration) {
        const u = el / st.duration;
        const env = Math.sin(u * Math.PI);
        // Quick organic double-pulse twitch wave (floor-safe positive burst!).
        stSig = env * Math.abs(Math.sin(u * Math.PI * (st.kind === 'paws' ? 3.5 : 2.5)));
        stKind = st.kind;
        stPaw = st.pawIdx;
      }
    }
  }
  const twCfg = FREYA_POSES_CONFIG.sleepTwitch;
  const stEarL = stKind === 'earL' ? stSig * twCfg.earAmpRad : 0;
  const stEarR = stKind === 'earR' ? stSig * twCfg.earAmpRad : 0;
  const stTail = stKind === 'tail' ? stSig * twCfg.tailAmpRad * Math.sin(t * 22) : 0;
  const stNose = stKind === 'nose' ? stSig * twCfg.noseSqAmp : 0;
  const upperPitch = !rxActive ? 0 : rxKind === 'nose' ? -0.07 * rxK : rxKind === 'paw' ? 0.03 * rxK : rxKind === 'head' ? Math.sin(t * 8.0) * 0.045 * rxK - 0.02 * rxK : Math.sin(t * 7.8) * 0.05 * rxK;
  const upperRoll = calm ? 0 : (rxActive ? Math.sin(t * (rxKind === 'body' ? 7.0 : 6.4)) * (rxKind === 'nose' ? 0.03 : rxKind === 'paw' ? 0.04 : 0.055) * rxK : 0) + mo.dirtyShake * 0.45 + mo.grumbleWiggle * 0.45 + scrubWig * bm.scrubNeckRollScale + idleSway;
  const spineYaw = rxActive ? Math.sin(t * 9.0) * 0.022 * rxK : 0;
  const nkFlex = landFlex.neck, hdFlex = landFlex.head, tlFlex = landFlex.tail;
  const sh = (off: number) => (wetShake.active ? Math.sin(wetShake.phase - off) * wetShake.env : 0);
  const shHead = sh(0), shNeck = sh(0.35), shEar = sh(0.55), shSpine = sh(0.75);

  // Floor-safe cushion: NEVER drop Body or pitch Body/Spine/Leg_* downward (Leg_FL/FR are children of Spine/Body!). Pure Y-yaw or tiny upward chest lift keeps paws pinned!
  if (usingMixer && freyaRoot) {
    if (nodes.Spine && (wetShake.active || spineYaw !== 0 || feed.spinePitchX < -0.0005)) applyAdditiveWorldRotation(nodes.Spine, freyaRoot, spineYaw, feed.spinePitchX, shSpine * ws.spineAmpRad);
  } else if (nodes.Body && rest.Body) {
    const b = nodes.Body, rb = rest.Body;
    b.position.y = rb.pos.y + po.yOffset;
    b.rotation.x = rb.rot.x + po.bodyTiltX + feed.bodyPitchX + upperPitch * 0.5;
    b.rotation.z = rb.rot.z + po.bodyRollZ + upperRoll + squirmHip + mo.hungerSway + shSpine * ws.spineAmpRad;
  }

  if (nodes.Neck && (usingMixer || rest.Neck)) {
    if (usingMixer && freyaRoot) {
      const neckPitch = (isSleeping ? (isSleepBelly ? 0 : breath * 0.45) : p.headLookRef.current.pitch * 0.24 + upperPitch * 0.65 + breath * 0.42 + feed.bodyPitchX * 0.45 + feed.neckPitchX) + nkFlex * 0.14 + hdFlex * 0.08;
      const neckYaw = isSleeping ? 0 : p.headLookRef.current.yaw * 0.24 + (rxActive ? Math.sin(t * 7.2) * 0.055 * rxK : 0);
      applyAdditiveWorldRotation(nodes.Neck, freyaRoot, neckYaw, neckPitch, (isSleeping ? 0 : upperRoll * 0.55) + shNeck * ws.neckAmpRad);
    } else if (rest.Neck) {
      nodes.Neck.rotation.x = rest.Neck.rot.x + po.neckTiltX + upperPitch * 0.5 + Math.sin(t * breathRate - 0.3) * 0.015 + feed.neckPitchX + nkFlex * 0.14 + hdFlex * 0.08;
      nodes.Neck.rotation.z = rest.Neck.rot.z + upperRoll * 0.45 + shNeck * ws.neckAmpRad;
    }
  }

  if (nodes.Tail && (usingMixer || rest.Tail)) {
    const excited = (!isSleeping && (held || rxActive || feed.excitedTail || calm)) || cmdWagActive;
    const wagSpd = isSleeping && !cmdWagActive ? a.tailWagSpeed * 0.32 : calm ? a.tailFastWagSpeed * 0.72 : feed.excitedTail ? feed.tailWagSpeed : excited ? a.tailFastWagSpeed : scrubActive ? a.tailWagSpeed * 1.45 : a.tailWagSpeed * m.tailSpeedMult;
    p.tailPhaseRef.current += dt * wagSpd;
    const wagAmp = isSleeping && !cmdWagActive ? a.tailWagAmp * 0.14 : calm ? a.tailWagAmp * 0.42 : feed.excitedTail ? feed.tailWagAmp * 0.72 : excited ? a.tailFastWagAmp * 0.58 : scrubActive ? a.tailWagAmp * 0.58 : a.tailWagAmp * m.tailAmpMult * 0.42;
    const wag = Math.sin(p.tailPhaseRef.current) * wagAmp;
    if (usingMixer && freyaRoot) {
      applyAdditiveWorldRotation(nodes.Tail, freyaRoot, wag * 0.55 + sh(1.2) * ws.tailAmpRad, -tlFlex * 0.16, wag * 0.3 + sh(1.2) * ws.tailAmpRad * 0.6);
      if (nodes.Tail_Mid) applyAdditiveWorldRotation(nodes.Tail_Mid, freyaRoot, Math.sin(p.tailPhaseRef.current - 0.45) * wagAmp * 0.55 + stTail * 0.7 + sh(1.65) * ws.tailAmpRad * 0.85, -hdFlex * 0.1 - Math.abs(stTail) * 0.25, sh(1.65) * ws.tailAmpRad * 0.5);
      if (nodes.Tail_Tip) applyAdditiveWorldRotation(nodes.Tail_Tip, freyaRoot, Math.sin(p.tailPhaseRef.current - 0.9) * wagAmp * 0.65 + stTail + sh(2.1) * ws.tailAmpRad * 0.9, -Math.abs(stTail) * 0.35, sh(2.1) * ws.tailAmpRad * 0.45);
    } else if (rest.Tail) {
      nodes.Tail.rotation.x = rest.Tail.rot.x + po.tailPitchX - tlFlex * 0.16 + (isSleeping ? 0 : Math.abs(Math.sin(p.tailPhaseRef.current * 0.5)) * 0.04);
      nodes.Tail.rotation.z = rest.Tail.rot.z + wag + sh(1.2) * ws.tailAmpRad;
    }
  }

  // Real 3D eyelids: blink, sleepy droop (<70% energy), full sleep, or happy squint when soaped/showered/wet-shaking!
  REST_EYE_SCALE.Eye_L = rest.Eye_L?.scale.y; REST_EYE_SCALE.Eye_R = rest.Eye_R?.scale.y;
  applyEyelidsOrEyeScale(nodes, REST_EYE_SCALE, usingMixer, p.eyelidStateRef.current, t, dt, energy, a.blinkIntervalSec, a.blinkJitterSec, a.blinkDurationSec, m.blinkIntervalMult, m.blinkDurationMult, isSleeping, rxKind === 'nose' || feed.eyeSquint || isBeingSoaped || isShowering || wetShake.active, hovering, m.eyeScaleY);

  // Expressive eyebrows: lift gently when happy/excited/petted/hovering food, droop smoothly when sad/sleepy.
  const happyBoost = !isSleeping && (hovering || feed.isEating || rxActive || cmdWagActive) ? 1 : 0;
  const sadFactor = clamp((1 - m.smileCurve) * 0.65, 0, 1);
  const sleepyFactor = isSleeping ? 0.75 : clamp((70 - energy) / 70, 0, 0.85);
  const ebTargetY = happyBoost * eb.happyLiftY + Math.max(sadFactor, sleepyFactor) * eb.sadDropY + Math.sin(t * breathRate * 0.6) * (calm ? 0.0020 : 0.0022);
  const ebTargetTilt = happyBoost * eb.happyTiltZ + sadFactor * eb.sadTiltZ + (isSleeping ? -0.1 : 0);
  const ebK = 1 - Math.exp(-eb.lerpSpeed * dt);
  p.eyebrowRef.current.y += (ebTargetY - p.eyebrowRef.current.y) * ebK; p.eyebrowRef.current.tilt += (ebTargetTilt - p.eyebrowRef.current.tilt) * ebK;
  for (let i = 0; i < BROW_SIDES.length; i++) {
    const s = BROW_SIDES[i], k = s === 'L' ? 'Eyebrow_L' : 'Eyebrow_R', n = nodes[k], rn = rest[k]; if (!n || !(usingMixer || rn)) continue;
    n.position.y = (usingMixer ? n.position.y : rn!.pos.y) + p.eyebrowRef.current.y;
    n.rotation.z = (usingMixer ? n.rotation.z : rn!.rot.z) + (s === 'L' ? -1 : 1) * p.eyebrowRef.current.tilt * 0.65;
  }

  // Dynamic MouthOpen shape key (closed at rest; opens for hover, eat, taps/Happy, & happy pants).
  if (usingMixer) applyMouthOpenMorph(p.mouthMorphRef.current, p.mouthStateRef.current, t, dt, isSleeping, happiness, hovering, feed.isEating, feed.mouthOpen, rxActive, rxK, feed.mouthDampSpeed);
  else applyMouthNodes(nodes, rest, feed, m.tongueScale, po.jawOpenAdd + (rxActive ? 0.16 * rxK : 0), isSleeping);

  if (p.smileMesh) {
    const sc = feed.smileOverride ?? (rxActive ? Math.max(1.05, m.smileCurve) : m.smileCurve);
    p.smileMesh.rotation.z = sc >= 0 ? Math.PI : 0; p.smileMesh.scale.y = Math.max(0.28, Math.abs(sc));
  }

  if (freyaRoot && nodes.Head) {
    EYE_LOOK_OPTS.maxYaw = ht.eyeMaxYaw; EYE_LOOK_OPTS.maxPitch = ht.eyeMaxPitch; EYE_LOOK_OPTS.dampSpeed = ht.eyeLerpSpeed * (hovering ? 1.35 : 1); EYE_LOOK_OPTS.state = p.eyeLookRef.current;
    computeCameraAwareLookAngles(camera, freyaRoot, nodes.Head, p.pointerX, p.pointerY, ht.maxYaw, ht.maxPitch, isSleeping, dt, ht.lerpSpeed * (hovering ? 1.45 : 1), p.headLookRef.current, EYE_LOOK_OPTS);
  }
  if (nodes.Head && (usingMixer || rest.Head)) {
    const h = nodes.Head, rh = rest.Head;
    const rxHdPitch = !rxActive ? 0 : rxKind === 'nose' ? -0.14 * rxK : Math.sin(t * 8.5) * 0.065 * rxK - 0.03 * rxK;
    const rxHdRoll = !rxActive ? 0 : (rxKind === 'head' || rxKind === 'joy' ? 0.085 * rxK : 0) + Math.sin(t * 6.4) * (rxKind === 'nose' ? 0.045 : 0.06) * rxK;
    const hPitchAdd = p.headLookRef.current.pitch + (isSleeping ? (isSleepBelly ? 0 : breath * 0.35) : calm ? breath * 0.45 : m.headNodPitch + mo.sleepyNod + breath * 0.3) + feed.headPitchX + rxHdPitch + (calm ? 0 : hdFlex * 0.14);
    const hRollAdd = calm ? 0 : (isSleeping ? 0 : mo.hungerTilt + Math.sin(t * breathRate * 0.42) * 0.018) + feed.headRollZ + rxHdRoll - scrubWig * bm.scrubHeadRollScale + shHead * ws.headAmpRad;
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
    const sq = rxKind === 'nose' ? 1 + 0.28 * rxK : 1 + stNose, rn = usingMixer ? nodes.Nose.scale : rest.Nose!.scale;
    nodes.Nose.scale.set(rn.x * sq, rn.y / sq, rn.z * sq);
  }
  const inTwitch = !isSleeping && t >= p.nextTwitchRef.current && t <= p.nextTwitchRef.current + a.earTwitchDurationSec;
  if (t > p.nextTwitchRef.current + a.earTwitchDurationSec) p.nextTwitchRef.current = t + a.earTwitchIntervalSec + Math.random() * 2.2;
  const tw = inTwitch && !calm ? Math.sin(((t - p.nextTwitchRef.current) / a.earTwitchDurationSec) * Math.PI * 2) * a.earTwitchAmp : 0;
  const earBounce = Math.sin(t * breathRate - 0.8) * (isSleeping ? 0.008 : calm ? 0.016 : 0.024), rxEarZ = rxActive ? 0.085 * rxK : 0, rxEarX = rxActive ? -0.05 * rxK : 0;
  const wig = calm ? 0 : (rxActive ? Math.sin(t * 9.5) * 0.11 * rxK : 0) + mo.dirtyShake * 0.35 + feed.earWiggleZ;
  const earDroop = (usingMixer ? (isSleeping ? 0 : m.earDroopZ) : po.earDroop + (isSleeping ? 0 : m.earDroopZ)) + hdFlex * 0.28;
  const earBackX = isSleeping ? 0 : m.earDroopBackX;
  const earSh = shEar * ws.earAmpRad;
  if (nodes.Ear_L && (usingMixer || rest.Ear_L)) {
    if (usingMixer && freyaRoot) applyAdditiveWorldRotation(nodes.Ear_L, freyaRoot, stEarL * 0.65, earBackX + feed.earPerkX + rxEarX - stEarL * 0.55, earDroop + earBounce + feed.earPerkZ + rxEarZ + tw + wig + stEarL + earSh);
    else if (rest.Ear_L) { nodes.Ear_L.rotation.z = rest.Ear_L.rot.z + earDroop + earBounce + feed.earPerkZ + rxEarZ + tw + wig + stEarL + earSh; nodes.Ear_L.rotation.x = rest.Ear_L.rot.x + earBackX + feed.earPerkX + rxEarX; }
  }
  if (nodes.Ear_R && (usingMixer || rest.Ear_R)) {
    if (usingMixer && freyaRoot) applyAdditiveWorldRotation(nodes.Ear_R, freyaRoot, -stEarR * 0.65, earBackX + feed.earPerkX + rxEarX - stEarR * 0.55, -(earDroop + earBounce + feed.earPerkZ + rxEarZ + tw * 0.5 + wig + stEarR) + earSh);
    else if (rest.Ear_R) { nodes.Ear_R.rotation.z = rest.Ear_R.rot.z - earDroop - earBounce - feed.earPerkZ - rxEarZ - tw * 0.5 - wig - stEarR + earSh; nodes.Ear_R.rotation.x = rest.Ear_R.rot.x + earBackX + feed.earPerkX + rxEarX; }
  }

  // Keep all 4 paws flat & planted on y = 0; pickup leg/paw dangle smoothly fades to 0 BEFORE touchdown!
  for (let idx = 0; idx < LEG_KEYS.length; idx++) {
    const key = LEG_KEYS[idx], legName = `Leg_${key}` as FreyaNodeName, pawName = `Paw_${key}` as FreyaNodeName;
    const leg = nodes[legName], rl = rest[legName], paw = nodes[pawName], rp = rest[pawName];
    const isFront = idx < 2, side = idx % 2 === 0 ? -1 : 1;
    const squirmLift = squirming && !calm ? Math.max(0, Math.sin(t * pq.pawSpeed + (idx % 2 === 0 ? 0 : Math.PI))) * (pq.pawLiftAmp * 6) : 0;
    const holdSwing = dangleWeight > 0.002 ? Math.sin(t * 13 + idx * 1.5) * 0.34 * dangleWeight : 0;
    const pawTwitch = stKind === 'paws' && (idx === stPaw || (isSleepBelly && idx === (stPaw ^ 1))) ? stSig * twCfg.pawAmpRad : 0;
    const tapLift = !usingMixer && rxKind === 'paw' && rxPaw === pawName ? -0.52 * rxK : 0;
    const legRotX = (isFront ? po.legFrontRotX : po.legBackRotX) + holdSwing + tapLift - squirmLift * 0.35, pawRotX = (isFront ? po.pawFrontRotX : po.pawBackRotX) + squirmLift * 0.7;
    if (usingMixer && freyaRoot) {
      if (dangleWeight > 0.002 || squirming) { if (leg) applyAdditiveWorldRotation(leg, freyaRoot, 0, holdSwing - squirmLift * 0.25, 0); if (paw && dangleWeight > 0.002) applyAdditiveWorldRotation(paw, freyaRoot, 0, holdSwing, 0); }
      else if (pawTwitch > 0.001) { if (leg && isSleepBelly) applyAdditiveWorldRotation(leg, freyaRoot, 0, pawTwitch * 0.35, side * pawTwitch * 0.15); if (paw) applyAdditiveWorldRotation(paw, freyaRoot, 0, (isSleepBelly ? pawTwitch : -pawTwitch * 0.65), 0); }
    }
    else { if (leg && rl) { leg.rotation.x = rl.rot.x + legRotX; leg.rotation.z = rl.rot.z + side * (isFront ? po.legFrontSpreadZ : po.legBackSpreadZ); } if (paw && rp) paw.rotation.x = rp.rot.x + pawRotX; const foot = p.footRefs?.current[key]; if (foot) foot.rotation.x = dangleWeight * 0.18 - (po.bodyTiltX + legRotX + pawRotX); }
  }
}
