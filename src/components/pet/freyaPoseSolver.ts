import { AnimationMixer, LoopOnce, LoopRepeat, MathUtils, Quaternion, Vector3, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { FREYA_POSES_CONFIG, type FreyaClipKey, type PosePostureOffsets } from '../../config/freyaPosesConfig';
import type { FreyaNodeName, FreyaPose, ToiletPhase } from '../../types/game';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { ALL_CLIP_KEYS, POSE_KEYS, findMatchingClip, pickNextIdlePose, planTransition, randomIdleDelay, startCrossfadeAction } from './freyaPoseTransitions';

export interface PoseStepContext {
  dt: number; isSleeping: boolean; isOnBed: boolean; commandedPose: FreyaPose | null; isBath: boolean; toiletPhase: ToiletPhase; isWardrobe: boolean; isHeld: boolean; isReacting?: boolean;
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
  idlePose: FreyaPose
): FreyaPose {
  const ov = FREYA_POSES_CONFIG.roomPoseOverrides;
  if (ctx.isSleeping) return ov.sleeping;
  if (ctx.isHeld) return 'stand';
  if (ctx.isBath) return ov.bath;
  if (ctx.toiletPhase === 'entering' || ctx.toiletPhase === 'privacy') return ov.toiletBooth;
  if (ctx.isWardrobe) return ov.wardrobe;
  if (ctx.isOnBed) return ov.bedAwake;
  if (ctx.commandedPose) return ctx.commandedPose;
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
  private transitionTotalSec = 0;
  private oneShotRemaining = 0;
  private crossfadeGuardSec = 0;
  private hasPoseClips = false;
  private idlePose: FreyaPose = 'stand';
  private idleTimer = randomIdleDelay();
  private targetPose: FreyaPose = 'stand';
  private posture: PosePostureOffsets = { ...FREYA_POSES_CONFIG.postures.stand };
  private snaps: NodeSnap[] = ADDITIVE_NODES.map(() => ({ obj: null, pos: new Vector3(), quat: new Quaternion(), scale: new Vector3(1, 1, 1) }));
  private snapCount = 0;

  attach(root: Object3D, animations: AnimationClip[], initialPose: FreyaPose): void {
    this.dispose();
    this.root = root;
    this.idlePose = initialPose === 'sleep' ? 'stand' : initialPose;
    this.targetPose = initialPose;
    this.posture = { ...FREYA_POSES_CONFIG.postures[initialPose] };
    this.idleTimer = randomIdleDelay();
    if (!animations.length) return;
    const mixer = new AnimationMixer(root); this.mixer = mixer;
    for (const key of ALL_CLIP_KEYS) {
      const clip = findMatchingClip(animations, key); if (!clip) continue;
      const action = mixer.clipAction(clip), once = !POSE_KEYS.includes(key as FreyaPose);
      action.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity); action.clampWhenFinished = once; this.actions[key] = action;
    }
    this.hasPoseClips = POSE_KEYS.some((k) => Boolean(this.actions[k]));
    const first = this.pickPoseAction(initialPose);
    if (first) { first.action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play(); this.activeAction = first.action; this.activeClipPose = first.pose; }
  }

  usesMixer(): boolean { return Boolean(this.mixer && this.hasPoseClips); }
  getCurrentPose(): FreyaPose { return this.targetPose; }
  getPosture(): PosePostureOffsets { return this.posture; }
  isTransitioningOrBlending(): boolean { return this.pendingTargetPose !== null || this.oneShotRemaining > 0 || this.crossfadeGuardSec > 0; }

  /** Trigger optional Blender one-shot clip ('eat' | 'happy'); never force standing Happy over sit/lay/sleep or mid-transition. */
  triggerOneShot(kind: 'eat' | 'happy'): void {
    if (kind === 'happy' && (this.targetPose !== 'stand' || this.activeClipPose !== 'stand' || this.pendingTargetPose !== null)) return;
    const action = this.actions[kind];
    if (!this.mixer || !action || !this.hasPoseClips) return;
    const fadeSec = Math.min(0.28, FREYA_POSES_CONFIG.crossfadeSeconds * 0.45);
    startCrossfadeAction(this.activeAction, action, fadeSec);
    this.activeAction = action; this.activeClipPose = null; this.pendingTargetPose = null; this.transitionFromPose = null;
    this.oneShotRemaining = Math.max(0.25, action.getClip().duration - fadeSec);
    this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, fadeSec + 0.16);
  }

  /** Cancels in-flight transitions/one-shots & resets idle pose/timer on pickup or landing. */
  interruptOnDrop(naturalPose: FreyaPose): void {
    this.oneShotRemaining = 0; this.pendingTargetPose = null; this.transitionFromPose = null; this.transitionTotalSec = 0;
    this.idlePose = naturalPose === 'sleep' ? 'stand' : naturalPose;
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
    const canCycle = !ctx.isSleeping && !ctx.isOnBed && !ctx.commandedPose && !ctx.isBath && !ctx.isWardrobe && !ctx.isHeld && !ctx.isReacting && (ctx.toiletPhase === 'idle' || ctx.toiletPhase === 'exiting');
    this.idleTimer -= ctx.dt;
    if (this.idleTimer <= 0) { if (canCycle) this.idlePose = pickNextIdlePose(this.idlePose); this.idleTimer = randomIdleDelay(); }
    const prevPose = this.targetPose, next = resolveTargetPose(ctx, this.idlePose), changed = next !== prevPose;
    this.targetPose = next;

    if (this.mixer && this.hasPoseClips) {
      if (this.crossfadeGuardSec > 0) this.crossfadeGuardSec = Math.max(0, this.crossfadeGuardSec - ctx.dt);
      if (this.oneShotRemaining > 0) this.oneShotRemaining -= ctx.dt;
      if (changed) this.handlePoseChange(prevPose, next, ctx.isHeld);
      else if (this.oneShotRemaining <= 0 && this.pendingTargetPose !== null) this.crossfadeToPose(this.pendingTargetPose, FREYA_POSES_CONFIG.transitionExitFadeSec);
      else if (this.oneShotRemaining <= 0 && this.activeClipPose !== next) this.crossfadeToPose(next, FREYA_POSES_CONFIG.crossfadeSeconds);
      this.mixer.update(ctx.dt);
      return;
    }
    const goal = FREYA_POSES_CONFIG.postures[next], cfg = FREYA_POSES_CONFIG;
    for (const f of POSTURE_FIELDS) {
      const spd = f === 'yOffset' ? cfg.yOffsetBlendSpeed : LEG_FIELDS.has(f) ? cfg.legBlendSpeed : cfg.proceduralBlendSpeed;
      this.posture[f] = MathUtils.damp(this.posture[f], goal[f], spd, ctx.dt);
    }
  }

  private handlePoseChange(prevPose: FreyaPose, nextPose: FreyaPose, isHeld: boolean): void {
    const cfg = FREYA_POSES_CONFIG;
    if (isHeld) { this.crossfadeToPose(nextPose, cfg.interruptFadeSec); return; }
    const plan = planTransition(this.actions, this.activeAction, this.activeClipPose, this.pendingTargetPose, this.transitionFromPose, this.transitionTotalSec, prevPose, nextPose);
    if (!plan) { this.crossfadeToPose(nextPose, this.pendingTargetPose !== null ? cfg.interruptFadeSec : cfg.crossfadeSeconds); return; }
    startCrossfadeAction(this.activeAction, plan.action, plan.fadeSec, plan.startTime);
    this.activeAction = plan.action; this.activeClipPose = null; this.pendingTargetPose = nextPose;
    this.transitionFromPose = plan.fromPose; this.transitionTotalSec = plan.duration;
    this.oneShotRemaining = plan.remaining; this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, plan.guardSec);
  }

  private pickPoseAction(pose: FreyaPose): { pose: FreyaPose; action: AnimationAction } | null {
    if (this.actions[pose]) return { pose, action: this.actions[pose]! };
    if (this.actions.stand) return { pose: 'stand', action: this.actions.stand };
    for (const k of POSE_KEYS) if (this.actions[k]) return { pose: k, action: this.actions[k]! };
    return null;
  }

  private crossfadeToPose(pose: FreyaPose, fadeSec: number): void {
    const picked = this.pickPoseAction(pose); if (!picked) return;
    this.pendingTargetPose = null; this.transitionFromPose = null; this.transitionTotalSec = 0; this.oneShotRemaining = 0;
    if (picked.action === this.activeAction) { this.activeClipPose = picked.pose; return; }
    startCrossfadeAction(this.activeAction, picked.action, fadeSec);
    this.activeAction = picked.action; this.activeClipPose = picked.pose;
    this.crossfadeGuardSec = Math.max(this.crossfadeGuardSec, fadeSec + 0.16);
  }

  dispose(): void {
    this.snapCount = 0; for (let i = 0; i < this.snaps.length; i++) this.snaps[i].obj = null;
    if (this.mixer) { this.mixer.stopAllAction(); if (this.root) this.mixer.uncacheRoot(this.root); }
    this.mixer = null; this.root = null; this.actions = {}; this.activeAction = null; this.activeClipPose = null;
    this.pendingTargetPose = null; this.transitionFromPose = null; this.transitionTotalSec = 0; this.oneShotRemaining = 0; this.crossfadeGuardSec = 0; this.hasPoseClips = false;
  }
}
