import { MathUtils, Vector3, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { FREYA_POSES_CONFIG, type FreyaClipKey, type FreyaTransitionKey } from '../../config/freyaPosesConfig';
import type { FreyaNodeName, FreyaPose } from '../../types/game';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';

export const POSE_KEYS: readonly FreyaPose[] = ['stand', 'sit', 'lay', 'sleep', 'sleepBelly'];
export const TRANSITION_KEYS: readonly FreyaTransitionKey[] = [
  'standToSit', 'sitToStand', 'standToLay', 'layToStand', 'sitToLay', 'layToSit', 'layToSleepBelly', 'sleepBellyToLay'
];
export const ALL_CLIP_KEYS: readonly FreyaClipKey[] = [...POSE_KEYS, ...TRANSITION_KEYS, 'eat', 'happy', 'jumpReady', 'standToJumpReady', 'jumpCatch'];

/** Route pose changes (including Stand/Sit <-> SleepBelly via Lay) through real one-shot transition clips. */
const TRANSITION_TABLE: Partial<Record<FreyaPose, Partial<Record<FreyaPose, FreyaTransitionKey>>>> = {
  stand: { sit: 'standToSit', lay: 'standToLay', sleep: 'standToLay', sleepBelly: 'standToLay' },
  sit: { stand: 'sitToStand', lay: 'sitToLay', sleep: 'sitToLay', sleepBelly: 'sitToLay' },
  lay: { stand: 'layToStand', sit: 'layToSit', sleepBelly: 'layToSleepBelly' },
  sleep: { stand: 'layToStand', sit: 'layToSit', sleepBelly: 'layToSleepBelly' },
  sleepBelly: { stand: 'sleepBellyToLay', sit: 'sleepBellyToLay', lay: 'sleepBellyToLay', sleep: 'sleepBellyToLay' }
};

/** Exact resting pose reached at the end frame of a transition clip (used for multi-step chaining). */
const TRANSITION_LAND_POSE: Record<FreyaTransitionKey, FreyaPose> = {
  standToSit: 'sit', sitToStand: 'stand',
  standToLay: 'lay', layToStand: 'stand',
  sitToLay: 'lay', layToSit: 'sit',
  layToSleepBelly: 'sleepBelly', sleepBellyToLay: 'lay'
};

export function randomSleepRollDelay(): number {
  const { sleepBellyRollMinSec, sleepBellyRollMaxSec } = FREYA_POSES_CONFIG;
  return sleepBellyRollMinSec + Math.random() * Math.max(0, sleepBellyRollMaxSec - sleepBellyRollMinSec);
}

export function randomIdleDelay(): number {
  const { idleSwitchMinSec, idleSwitchMaxSec } = FREYA_POSES_CONFIG;
  return idleSwitchMinSec + Math.random() * Math.max(0, idleSwitchMaxSec - idleSwitchMinSec);
}

export function pickNextIdlePose(current: FreyaPose): FreyaPose {
  const pool = FREYA_POSES_CONFIG.idleAllowedPoses;
  if (pool.length <= 1) return pool[0] ?? 'stand';
  const candidates = pool.filter((p) => p !== current);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
}

export function getTransitionClipKey(from: FreyaPose, to: FreyaPose): FreyaTransitionKey | null {
  return from === to ? null : (TRANSITION_TABLE[from]?.[to] ?? null);
}

export function findMatchingClip(clips: AnimationClip[], key: FreyaClipKey): AnimationClip | null {
  const aliases = FREYA_POSES_CONFIG.clipAliases[key];
  for (const alias of aliases) {
    const exact = clips.find((c) => c.name.trim().toLowerCase() === alias);
    if (exact) return exact;
  }
  for (const alias of aliases) {
    const hit = clips.find((c) => c.name.trim().toLowerCase().split(/[^a-z0-9]+/).includes(alias));
    if (hit) return hit;
  }
  return null;
}

export function startCrossfadeAction(prev: AnimationAction | null, next: AnimationAction, fadeSec: number, startTime = 0): void {
  next.enabled = true;
  next.paused = false;
  next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
  if (startTime > 0) next.time = Math.min(startTime, Math.max(0, next.getClip().duration - 0.01));
  next.play();
  if (prev && prev !== next) prev.crossFadeTo(next, fadeSec, false);
}

export interface TransitionPlan {
  action: AnimationAction;
  fromPose: FreyaPose;
  landPose: FreyaPose;
  duration: number;
  startTime: number;
  fadeSec: number;
  remaining: number;
  guardSec: number;
}

/** Picks the right one-shot transition clip + blend/time offsets (supports smooth mid-transition reversal). */
export function planTransition(
  actions: Partial<Record<FreyaClipKey, AnimationAction>>,
  activeAction: AnimationAction | null,
  activeClipPose: FreyaPose | null,
  pendingTargetPose: FreyaPose | null,
  transitionFromPose: FreyaPose | null,
  transitionLandPose: FreyaPose | null,
  transitionTotalSec: number,
  prevPose: FreyaPose,
  nextPose: FreyaPose
): TransitionPlan | null {
  const cfg = FREYA_POSES_CONFIG;
  const rawTime = activeAction ? activeAction.time : 0;
  const midProgress = pendingTargetPose !== null && transitionTotalSec > 0 ? MathUtils.clamp(rawTime / transitionTotalSec, 0, 1) : 0;
  const isReversal = pendingTargetPose !== null && transitionFromPose === nextPose;
  const fromPose = pendingTargetPose !== null ? (midProgress > 0.5 ? (transitionLandPose ?? pendingTargetPose) : (transitionFromPose ?? prevPose)) : (activeClipPose ?? prevPose);
  const reverseFrom = transitionLandPose ?? pendingTargetPose!;
  const key = getTransitionClipKey(isReversal ? reverseFrom : fromPose, nextPose);
  const action = key ? actions[key] : undefined;
  if (!action || !key) return null;
  const duration = action.getClip().duration;
  const startTime = isReversal ? MathUtils.clamp((1 - midProgress) * duration, 0, Math.max(0, duration - cfg.transitionExitFadeSec)) : 0;
  const fadeSec = pendingTargetPose !== null ? cfg.interruptFadeSec : cfg.transitionEntryFadeSec;
  return {
    action,
    fromPose,
    landPose: TRANSITION_LAND_POSE[key],
    duration,
    startTime,
    fadeSec,
    remaining: Math.max(0.1, duration - startTime - cfg.transitionExitFadeSec),
    guardSec: duration - startTime + 0.25
  };
}

interface PawSpec { node: FreyaNodeName; len: number }
const PAW_SPECS: readonly PawSpec[] = [
  { node: 'Paw_FL', len: FREYA_POSES_CONFIG.pawFloorGuard.boneLengths.FL },
  { node: 'Paw_FR', len: FREYA_POSES_CONFIG.pawFloorGuard.boneLengths.FR },
  { node: 'Paw_BL', len: FREYA_POSES_CONFIG.pawFloorGuard.boneLengths.BL },
  { node: 'Paw_BR', len: FREYA_POSES_CONFIG.pawFloorGuard.boneLengths.BR }
];
const _pawHead = new Vector3();
const _pawTip = new Vector3();

/** Zero-GC runtime safety guard lifting `modelScene.position.y` if any paw dips below floor rest Y while grounded. */
export interface PawFloorGuard {
  update: (modelScene: Object3D, nodes: FreyaNodeMap, active: boolean, isGrounded: boolean, wrapperScaleY: number, baseWorldY: number, dt: number) => void;
  reset: (modelScene: Object3D | null) => void;
}

export function createPawFloorGuard(): PawFloorGuard {
  let liftY = 0;
  const cfg = FREYA_POSES_CONFIG.pawFloorGuard;
  return {
    update(modelScene, nodes, active, isGrounded, wrapperScaleY, baseWorldY, dt) {
      if (!isGrounded) { liftY = 0; if (modelScene.position.y !== 0) modelScene.position.y = 0; return; }
      let targetLift = 0;
      if (active && wrapperScaleY > 0.001) {
        (modelScene.parent ?? modelScene).updateMatrixWorld(true);
        const minHeadWorld = baseWorldY + cfg.headMinY * wrapperScaleY;
        const minTipWorld = baseWorldY + cfg.tipMinY * wrapperScaleY;
        const prevLiftWorld = liftY * wrapperScaleY;
        let maxDipWorld = 0;
        for (let i = 0; i < PAW_SPECS.length; i++) {
          const spec = PAW_SPECS[i], paw = nodes[spec.node];
          if (!paw) continue;
          paw.getWorldPosition(_pawHead);
          _pawTip.set(0, spec.len, 0);
          paw.localToWorld(_pawTip);
          const dip = Math.max(minHeadWorld - (_pawHead.y - prevLiftWorld), minTipWorld - (_pawTip.y - prevLiftWorld));
          if (dip > maxDipWorld) maxDipWorld = dip;
        }
        if (maxDipWorld > 0) targetLift = Math.min(cfg.maxLiftY, maxDipWorld / wrapperScaleY);
      }
      liftY = targetLift > liftY ? targetLift : MathUtils.damp(liftY, targetLift, cfg.settleDampSpeed, dt);
      if (liftY < 0.0002 && targetLift === 0) liftY = 0;
      modelScene.position.y = liftY;
    },
    reset(modelScene) {
      liftY = 0;
      if (modelScene) modelScene.position.y = 0;
    }
  };
}
