import { AnimationMixer, LoopOnce, LoopRepeat, MathUtils, Quaternion, Vector3, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { FREYA_POSES_CONFIG, isSleepPose, type FreyaClipKey, type PosePostureOffsets } from '../../config/freyaPosesConfig';
import type { FreyaNodeName, FreyaPose, ToiletPhase } from '../../types/game';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { ALL_CLIP_KEYS, POSE_KEYS, findMatchingClip, pickNextIdlePose, planTransition, randomIdleDelay, randomSleepRollDelay, startCrossfadeAction } from './freyaPoseTransitions';

export interface PoseStepContext {
  dt: number; isSleeping: boolean; isOnBed: boolean; commandedPose: FreyaPose | null; isBath: boolean; toiletPhase: ToiletPhase; isWardrobe: boolean; isHeld: boolean; isReacting?: boolean; isJumpReady?: boolean;
}
interface NodeSnap { obj: Object3D | null; pos: Vector3; quat: Quaternion; scale: Vector3 }

const ADDITIVE_NODES: readonly FreyaNodeName[] = [
  'Body', 'Spine', 'Neck', 'Head', 'Jaw', 'Collar', 'Tail', 'Tail_Mid', 'Tail_Tip', 'Ear_L', 'Ear_R', 'Eye_L', 'Eye_R',
  'Eyelid_Upper_L', 'Eyelid_Upper_R', 'Eyelid_Lower_L', 'Eyelid_Lower_R', 'Eyebrow_L', 'Eyebrow_R', 'Nose', 'Snout', 'Tongue',
  'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR', 'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'
];
const LEG_FIELDS = new Set<keyof PosePostureOffsets>(['legFrontRotX', 'pawFrontRotX', 'legBackRotX', 'pawBackRotX', 'legBackSpreadZ', 'legFrontSpreadZ']);
const POSTURE_FIELDS = Object.keys(FREYA_POSES_CONFIG.postures.stand) as (keyof PosePostureOffsets)[];

/** Resolves Freya's target pose: room/care overrides take priority, then commandedPose, then random idle cycle. */
export function resolveTargetPose(
  ctx: Pick<PoseStepContext, 'isSleeping' | 'isOnBed' | 'commandedPose' | 'isBath' | 'toiletPhase' | 'isWardrobe' | 'isHeld'>,
  idlePose: FreyaPose,
  sleepPose: 'sleep' | 'sleepBelly' = 'sleep'
): FreyaPose {
  const ov = FREYA_POSES_CONFIG.roomPoseOverrides;
  if (ctx.isSleeping) return sleepPose;
  if (ctx.isHeld) return 'stand';
  if (ctx.isBath) return ov.bath;
  if (ctx.toiletPhase === 'entering' || ctx.toiletPhase === 'privacy') return ov.toiletBooth;
  if (ctx.isWardrobe) return ov.wardrobe;
  if (ctx.isOnBed) return ov.bedAwake;
  if (ctx.commandedPose) return isSleepPose(ctx.commandedPose) ? sleepPose : ctx.commandedPose;
  return idlePose;
}

/** Pose state machine + Blender AnimationMixer transition/crossfade engine + damped procedural fallback. */
export class FreyaPoseSolver {
  private mixer: AnimationMixer | null = null;
  private root: Object3D | null = null;
  private actions: Partial<Record<FreyaClipKey, AnimationAction>> = {};
  private activeAction: AnimationAction | null = null;
  private activeClipPose: FreyaPose | null = null;
  private pendingTargetPose: FreyaPose | null = null;
  private transitionFromPose: FreyaPose | null = null;
  private transitionLandPose: FreyaPose | null = null;
  private transitionTotalSec = 0;
  private oneShotRemaining = 0;
  private jumpCatchRemaining = 0;
  private jumpReadyPhase: 'idle' | 'entering' | 'ready' | 'exiting' = 'idle';
  private jumpReadyTransitionRem = 0;
  private crossfadeGuardSec = 0;
  private hasPoseClips = false;
  private idlePose: FreyaPose = 'stand';
  private idleTimer = randomIdleDelay();
  private sleepChoice: 'sleep' | 'sleepBelly' | null = null;
  private wasSleepingCtx = false;
  private sleepRollTimer = 0;
  private targetPose: FreyaPose = 'stand';
  private posture: PosePostureOffsets = { ...FREYA_POSES_CONFIG.postures.stand };
  private snaps: NodeSnap[] = ADDITIVE_NODES.map(() => ({ obj: null, pos: new Vector3(), quat: new Quaternion(), scale: new Vector3(1, 1, 1) }));
  private snapCount = 0;

  attach(root: Object3D, animations: AnimationClip[], initialPose: FreyaPose): void {
    this.dispose();
    this.root = root;
    this.idlePose = isSleepPose(initialPose) ? 'stand' : initialPose;
    this.targetPose = initialPose;
    this.posture = { ...FREYA_POSES_CONFIG.postures[initialPose] };
    this.idleTimer = randomIdleDelay();
    if (!animations.length) {
      if (isSleepPose(initialPose)) {
        const picked: 'sleep' | 'sleepBelly' = initialPose === 'sleepBelly' ? 'sleepBelly' : (Math.random() < FREYA_POSES_CONFIG.sleepBellyChance ? 'sleepBelly' : 'sleep');
        this.sleepChoice = picked; this.wasSleepingCtx = true; this.sleepRollTimer = randomSleepRollDelay();
        this.targetPose = picked; this.posture = { ...FREYA_POSES_CONFIG.postures[picked] };
      }
      return;
    }
    const mixer = new AnimationMixer(root); this.mixer = mixer;
    for (const key of ALL_CLIP_KEYS) {
      const clip = findMatchingClip(animations, key); if (!clip) continue;
      const action = mixer.clipAction(clip), once = !POSE_KEYS.includes(key as FreyaPose) && key !== 'jumpReady';
      action.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity); action.clampWhenFinished = once; this.actions[key] = action;
    }
    this.hasPoseClips = POSE_KEYS.some((k) => Boolean(this.actions[k]));
    let startPose = initialPose;
    if (isSleepPose(initialPose)) {
      const canBelly = Boolean(this.actions.sleepBelly) || !this.hasPoseClips;
      const picked: 'sleep' | 'sleepBelly' = initialPose === 'sleepBelly' && canBelly ? 'sleepBelly' : (canBelly && Math.random() < FREYA_POSES_CONFIG.sleepBellyChance ? 'sleepBelly' : 'sleep');
      this.sleepChoice = picked; this.wasSleepingCtx = true; this.sleepRollTimer = randomSleepRollDelay();
      startPose = picked; this.targetPose = picked; this.posture = { ...FREYA_POSES_CONFIG.postures[picked] };
    }
    const first = this.pickPoseAction(startPose);
    if (first) { first.action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play(); this.activeAction = first.action; this.activeClipPose = first.pose; }
  }

  usesMixer(): boolean { return Boolean(this.mixer && this.hasPoseClips); }
  hasClip(key: FreyaClipKey): boolean { return Boolean(this.actions[key]); }
  getCurrentPose(): FreyaPose { return this.targetPose; }
  getPosture(): PosePostureOffsets { return this.posture; }
  isAirborneOrCatching(): boolean { return this.jumpCatchRemaining > 0; }
  isJumpReadyActive(): boolean { return this.jumpReadyPhase !== 'idle'; }
  isSleepBellyOrRolling(): boolean {
    return this.targetPose === 'sleepBelly' || this.activeClipPose === 'sleepBelly' || this.pendingTargetPose === 'sleepBelly' || this.transitionFromPose === 'sleepBelly';
  }
  isTransitioningOrBlending(): boolean { return this.pendingTargetPose !== null || this.oneShotRemaining > 0 || this.jumpCatchRemaining > 0 || this.jumpReadyPhase === 'entering' || this.jumpReadyPhase === 'exiting' || this.crossfadeGuardSec > 0; }

  /** Trigger optional Blender one-shot clip ('eat' | 'happy'); never force standing clips over sit/lay/sleep or mid-transition/jump. */
  triggerOneShot(kind: 'eat' | 'happy'): void {
    if (this.jumpCatchRemaining > 0 || this.jumpReadyPhase !== 'idle' || this.targetPose !== 'stand' || this.activeClipPose !== 'stand' || this.pendingTargetPose !== null) return;
    const action = this.actions[kind];
    if (!this.mixer || !action || !this.hasPoseClips) return;
    const fadeSec = Math.min(0.28, FREYA_POSES_CONFIG.crossfadeSeconds * 0.45);
    startCrossfadeAction(this.activeAction, action, fadeSec);
    this.activeAction = action; this.activeClipPose = null; this.pendingTargetPose = null; this.transitionFromPose = null;
    this.oneShotRemaining = Math.max(0.25, action.getClip().duration - fadeSec);
    this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, fadeSec + 0.16);
  }

  /** Play the real Blender `JumpCatch` one-shot leap clip; returns false if unavailable or blocked. */
  triggerJumpCatch(): boolean {
    const action = this.actions.jumpCatch;
    if (!this.mixer || !action || !this.hasPoseClips) return false;
    const fadeSec = 0.08;
    startCrossfadeAction(this.activeAction, action, fadeSec);
    this.activeAction = action;
    this.activeClipPose = null;
    this.pendingTargetPose = null;
    this.transitionFromPose = null;
    this.transitionLandPose = null;
    this.transitionTotalSec = 0;
    this.oneShotRemaining = 0;
    this.jumpReadyPhase = 'idle';
    this.jumpReadyTransitionRem = 0;
    this.idlePose = 'stand';
    this.targetPose = 'stand';
    this.idleTimer = randomIdleDelay();
    this.jumpCatchRemaining = Math.max(0.25, action.getClip().duration - FREYA_POSES_CONFIG.transitionExitFadeSec);
    this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, action.getClip().duration + 0.12);
    return true;
  }

  /** Cancels in-flight transitions/one-shots & resets idle pose/timer on pickup or landing. */
  interruptOnDrop(naturalPose: FreyaPose): void {
    this.oneShotRemaining = 0; this.jumpCatchRemaining = 0; this.jumpReadyPhase = 'idle'; this.jumpReadyTransitionRem = 0;
    this.pendingTargetPose = null; this.transitionFromPose = null; this.transitionLandPose = null; this.transitionTotalSec = 0;
    this.idlePose = isSleepPose(naturalPose) ? 'stand' : naturalPose;
    this.idleTimer = randomIdleDelay();
    if (this.mixer && this.hasPoseClips && this.activeClipPose !== naturalPose) this.crossfadeToPose(naturalPose, FREYA_POSES_CONFIG.interruptFadeSec);
  }

  restorePreMixer(): void {
    for (let i = 0; i < this.snapCount; i++) {
      const s = this.snaps[i]; if (s.obj) { s.obj.position.copy(s.pos); s.obj.quaternion.copy(s.quat); s.obj.scale.copy(s.scale); }
    }
    this.snapCount = 0;
  }

  capturePostMixer(nodes: FreyaNodeMap): void {
    let count = 0;
    for (let i = 0; i < ADDITIVE_NODES.length; i++) {
      const obj = nodes[ADDITIVE_NODES[i]]; if (!obj) continue;
      const slot = this.snaps[count++]; slot.obj = obj; slot.pos.copy(obj.position); slot.quat.copy(obj.quaternion); slot.scale.copy(obj.scale);
    }
    this.snapCount = count;
  }

  update(ctx: PoseStepContext): void {
    const canInteract = !ctx.isSleeping && !ctx.isOnBed && !ctx.isBath && !ctx.isWardrobe && !ctx.isHeld && (ctx.toiletPhase === 'idle' || ctx.toiletPhase === 'exiting');
    const canCycle = canInteract && !ctx.commandedPose && !ctx.isReacting && !ctx.isJumpReady && this.jumpReadyPhase === 'idle' && this.jumpCatchRemaining <= 0;
    const canUseSleepBelly = !this.hasPoseClips || Boolean(this.actions.sleepBelly);
    const wantsSleep = ctx.isSleeping || (canInteract && ctx.commandedPose !== null && isSleepPose(ctx.commandedPose));
    if (wantsSleep) {
      if (!this.wasSleepingCtx || this.sleepChoice === null) {
        this.sleepChoice = ctx.commandedPose === 'sleepBelly' && canUseSleepBelly
          ? 'sleepBelly'
          : (canUseSleepBelly && Math.random() < FREYA_POSES_CONFIG.sleepBellyChance ? 'sleepBelly' : 'sleep');
        this.sleepRollTimer = randomSleepRollDelay();
      } else {
        this.sleepRollTimer -= ctx.dt;
        if (this.sleepRollTimer <= 0 && canUseSleepBelly && (!this.hasPoseClips || Boolean(this.actions.sleep)) && !this.isTransitioningOrBlending()) {
          this.sleepChoice = this.sleepChoice === 'sleep' ? 'sleepBelly' : 'sleep';
          this.sleepRollTimer = randomSleepRollDelay();
        }
      }
    } else {
      this.sleepChoice = null;
      this.sleepRollTimer = 0;
    }
    this.wasSleepingCtx = wantsSleep;
    const activeSleepPose: 'sleep' | 'sleepBelly' = this.sleepChoice === 'sleepBelly' && canUseSleepBelly ? 'sleepBelly' : 'sleep';

    this.idleTimer -= ctx.dt;
    if (this.idleTimer <= 0) { if (canCycle) this.idlePose = pickNextIdlePose(this.idlePose); this.idleTimer = randomIdleDelay(); }
    const prevPose = this.targetPose, next = resolveTargetPose(ctx, this.idlePose, activeSleepPose);

    if (this.mixer && this.hasPoseClips) {
      if (this.crossfadeGuardSec > 0) this.crossfadeGuardSec = Math.max(0, this.crossfadeGuardSec - ctx.dt);
      if (this.jumpCatchRemaining > 0) {
        if (!canInteract) {
          this.jumpCatchRemaining = 0;
          this.targetPose = next;
          this.crossfadeToPose(next, FREYA_POSES_CONFIG.interruptFadeSec);
        } else {
          this.jumpCatchRemaining -= ctx.dt;
          this.targetPose = 'stand';
          if (this.jumpCatchRemaining <= 0) this.crossfadeToPose('stand', FREYA_POSES_CONFIG.transitionExitFadeSec);
        }
        this.mixer.update(ctx.dt);
        return;
      }

      const wantJumpReady = Boolean(ctx.isJumpReady && canInteract && this.actions.jumpReady);
      if (this.oneShotRemaining > 0) this.oneShotRemaining -= ctx.dt;

      const cfg = FREYA_POSES_CONFIG;
      const stjr = this.actions.standToJumpReady;
      const stjrFade = cfg.standToJumpReadyFadeSec;

      if (wantJumpReady) {
        this.targetPose = 'stand';
        if (this.jumpReadyPhase === 'idle') {
          if (this.activeClipPose === 'stand' && this.pendingTargetPose === null && stjr) {
            // Paw-anchored bend-back from Stand -> JumpReady (zero jumping/sliding!)
            startCrossfadeAction(this.activeAction, stjr, stjrFade, 0);
            this.activeAction = stjr; this.activeClipPose = null; this.pendingTargetPose = null;
            this.transitionFromPose = null; this.transitionTotalSec = 0; this.oneShotRemaining = 0;
            this.jumpReadyPhase = 'entering';
            this.jumpReadyTransitionRem = Math.max(0.05, stjr.getClip().duration - stjrFade);
            this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, stjr.getClip().duration + 0.14);
          } else if (this.actions.jumpReady) {
            // Direct smooth crossfade from Sit/Lay (no standing up first!)
            startCrossfadeAction(this.activeAction, this.actions.jumpReady, cfg.jumpReadyEntryFadeSec);
            this.activeAction = this.actions.jumpReady; this.activeClipPose = null; this.pendingTargetPose = null;
            this.transitionFromPose = null; this.transitionTotalSec = 0; this.oneShotRemaining = 0;
            this.jumpReadyPhase = 'ready';
            this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, cfg.jumpReadyEntryFadeSec + 0.16);
          }
        } else if (this.jumpReadyPhase === 'exiting' && stjr) {
          stjr.enabled = true; stjr.paused = false; stjr.setEffectiveTimeScale(1).setEffectiveWeight(1).play();
          this.jumpReadyPhase = 'entering';
          this.jumpReadyTransitionRem = Math.max(0.04, stjr.getClip().duration - stjr.time - stjrFade);
        } else if (this.jumpReadyPhase === 'entering') {
          this.jumpReadyTransitionRem -= ctx.dt;
          if (this.jumpReadyTransitionRem <= 0 && this.actions.jumpReady) {
            startCrossfadeAction(this.activeAction, this.actions.jumpReady, stjrFade);
            this.activeAction = this.actions.jumpReady; this.activeClipPose = null;
            this.jumpReadyPhase = 'ready';
          }
        }
        this.mixer.update(ctx.dt);
        return;
      }

      this.targetPose = next;
      if (this.jumpReadyPhase !== 'idle') {
        if (ctx.isHeld) {
          this.jumpReadyPhase = 'idle'; this.jumpReadyTransitionRem = 0;
          this.crossfadeToPose(next, cfg.interruptFadeSec);
        } else if (next === 'stand' && stjr && this.jumpReadyPhase === 'ready') {
          // Reverse paw-anchored transition smoothly back up to Stand!
          const dur = stjr.getClip().duration;
          stjr.enabled = true; stjr.paused = false;
          stjr.reset().setEffectiveTimeScale(-1).setEffectiveWeight(1);
          stjr.time = Math.max(0, dur - 0.001);
          stjr.play();
          if (this.activeAction && this.activeAction !== stjr) this.activeAction.crossFadeTo(stjr, stjrFade, false);
          this.activeAction = stjr; this.activeClipPose = null;
          this.jumpReadyPhase = 'exiting';
          this.jumpReadyTransitionRem = Math.max(0.05, dur - stjrFade);
          this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, dur + 0.14);
        } else if (next === 'stand' && stjr && this.jumpReadyPhase === 'entering') {
          stjr.enabled = true; stjr.paused = false; stjr.setEffectiveTimeScale(-1).setEffectiveWeight(1).play();
          this.jumpReadyPhase = 'exiting';
          this.jumpReadyTransitionRem = Math.max(0.04, stjr.time - stjrFade);
        } else if (next === 'stand' && stjr && this.jumpReadyPhase === 'exiting') {
          this.jumpReadyTransitionRem -= ctx.dt;
          if (this.jumpReadyTransitionRem <= 0) {
            this.jumpReadyPhase = 'idle'; this.jumpReadyTransitionRem = 0;
            this.crossfadeToPose('stand', stjrFade);
          }
        } else {
          this.jumpReadyPhase = 'idle'; this.jumpReadyTransitionRem = 0;
          this.crossfadeToPose(next, cfg.jumpReadyExitFadeSec);
        }
      } else if (next !== prevPose) this.handlePoseChange(prevPose, next, ctx.isHeld);
      else if (this.oneShotRemaining <= 0 && this.pendingTargetPose !== null) {
        const landed = this.transitionLandPose ?? this.pendingTargetPose;
        const finalTarget = this.pendingTargetPose;
        if (landed !== finalTarget) {
          this.pendingTargetPose = null; this.transitionFromPose = null; this.transitionLandPose = null; this.activeClipPose = landed;
          this.handlePoseChange(landed, finalTarget, ctx.isHeld);
        } else {
          this.crossfadeToPose(finalTarget, FREYA_POSES_CONFIG.transitionExitFadeSec);
        }
      }
      else if (this.oneShotRemaining <= 0 && this.activeClipPose !== next) this.crossfadeToPose(next, FREYA_POSES_CONFIG.crossfadeSeconds);
      this.mixer.update(ctx.dt);
      return;
    }

    this.targetPose = next;
    const goal = FREYA_POSES_CONFIG.postures[next], cfg = FREYA_POSES_CONFIG;
    for (const f of POSTURE_FIELDS) {
      const spd = f === 'yOffset' ? cfg.yOffsetBlendSpeed : LEG_FIELDS.has(f) ? cfg.legBlendSpeed : cfg.proceduralBlendSpeed;
      this.posture[f] = MathUtils.damp(this.posture[f], goal[f], spd, ctx.dt);
    }
  }

  private handlePoseChange(prevPose: FreyaPose, nextPose: FreyaPose, isHeld: boolean): void {
    const cfg = FREYA_POSES_CONFIG;
    if (isHeld) { this.crossfadeToPose(nextPose, cfg.interruptFadeSec); return; }
    const plan = planTransition(this.actions, this.activeAction, this.activeClipPose, this.pendingTargetPose, this.transitionFromPose, this.transitionLandPose, this.transitionTotalSec, prevPose, nextPose);
    if (!plan) { this.crossfadeToPose(nextPose, this.pendingTargetPose !== null ? cfg.interruptFadeSec : cfg.crossfadeSeconds); return; }
    startCrossfadeAction(this.activeAction, plan.action, plan.fadeSec, plan.startTime);
    this.activeAction = plan.action; this.activeClipPose = null; this.pendingTargetPose = nextPose;
    this.transitionFromPose = plan.fromPose; this.transitionLandPose = plan.landPose; this.transitionTotalSec = plan.duration;
    this.oneShotRemaining = plan.remaining; this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, plan.guardSec);
  }

  private pickPoseAction(pose: FreyaPose): { pose: FreyaPose; action: AnimationAction } | null {
    if (this.actions[pose]) return { pose, action: this.actions[pose]! };
    if (pose === 'sleepBelly' && this.actions.sleep) return { pose: 'sleep', action: this.actions.sleep };
    if (this.actions.stand) return { pose: 'stand', action: this.actions.stand };
    for (const k of POSE_KEYS) if (this.actions[k]) return { pose: k, action: this.actions[k]! };
    return null;
  }

  private crossfadeToPose(pose: FreyaPose, fadeSec: number): void {
    const picked = this.pickPoseAction(pose); if (!picked) return;
    this.pendingTargetPose = null; this.transitionFromPose = null; this.transitionLandPose = null; this.transitionTotalSec = 0; this.oneShotRemaining = 0; this.jumpReadyPhase = 'idle'; this.jumpReadyTransitionRem = 0;
    if (picked.action === this.activeAction) { this.activeClipPose = picked.pose; return; }
    startCrossfadeAction(this.activeAction, picked.action, fadeSec);
    this.activeAction = picked.action; this.activeClipPose = picked.pose;
    this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, fadeSec + 0.16);
  }

  dispose(): void {
    this.snapCount = 0; for (let i = 0; i < this.snaps.length; i++) this.snaps[i].obj = null;
    if (this.mixer) { this.mixer.stopAllAction(); if (this.root) this.mixer.uncacheRoot(this.root); }
    this.mixer = null; this.root = null; this.actions = {}; this.activeAction = null; this.activeClipPose = null;
    this.pendingTargetPose = null; this.transitionFromPose = null; this.transitionLandPose = null; this.transitionTotalSec = 0; this.oneShotRemaining = 0;
    this.jumpCatchRemaining = 0; this.jumpReadyPhase = 'idle'; this.jumpReadyTransitionRem = 0; this.crossfadeGuardSec = 0; this.hasPoseClips = false;
    this.sleepChoice = null; this.wasSleepingCtx = false; this.sleepRollTimer = 0;
  }
}
