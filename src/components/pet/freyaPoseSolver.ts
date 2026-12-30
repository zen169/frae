import { AnimationMixer, LoopOnce, LoopRepeat, MathUtils, Quaternion, Vector3, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { FREYA_POSES_CONFIG, type FreyaClipKey, type PosePostureOffsets } from '../../config/freyaPosesConfig';
import type { FreyaNodeName, FreyaPose, ToiletPhase } from '../../types/game';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';

export interface PoseStepContext {
  dt: number; isSleeping: boolean; isOnBed: boolean; commandedPose: FreyaPose | null; isBath: boolean; toiletPhase: ToiletPhase; isWardrobe: boolean; isHeld: boolean; isReacting?: boolean;
}
interface NodeSnap { obj: Object3D | null; pos: Vector3; quat: Quaternion; scale: Vector3 }

const POSE_KEYS: readonly FreyaPose[] = ['stand', 'sit', 'lay', 'sleep'];
const ADDITIVE_NODES: readonly FreyaNodeName[] = [
  'Body', 'Spine', 'Neck', 'Head', 'Jaw', 'Collar', 'Tail', 'Tail_Mid', 'Tail_Tip', 'Ear_L', 'Ear_R', 'Eye_L', 'Eye_R',
  'Eyelid_Upper_L', 'Eyelid_Upper_R', 'Eyelid_Lower_L', 'Eyelid_Lower_R', 'Eyebrow_L', 'Eyebrow_R', 'Nose', 'Snout', 'Tongue',
  'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR', 'Paw_FL', 'Paw_FR', 'Paw_BL', 'Paw_BR'
];
const LEG_FIELDS = new Set<keyof PosePostureOffsets>(['legFrontRotX', 'pawFrontRotX', 'legBackRotX', 'pawBackRotX', 'legBackSpreadZ', 'legFrontSpreadZ']);
const POSTURE_FIELDS = Object.keys(FREYA_POSES_CONFIG.postures.stand) as (keyof PosePostureOffsets)[];

function randomIdleDelay(): number {
  const { idleSwitchMinSec, idleSwitchMaxSec } = FREYA_POSES_CONFIG;
  return idleSwitchMinSec + Math.random() * Math.max(0, idleSwitchMaxSec - idleSwitchMinSec);
}

function pickNextIdlePose(current: FreyaPose): FreyaPose {
  const pool = FREYA_POSES_CONFIG.idleAllowedPoses;
  if (pool.length <= 1) return pool[0] ?? 'stand';
  const candidates = pool.filter((p) => p !== current);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
}

function findMatchingClip(clips: AnimationClip[], key: FreyaClipKey): AnimationClip | null {
  const aliases = FREYA_POSES_CONFIG.clipAliases[key];
  for (const alias of aliases) { const exact = clips.find((c) => c.name.trim().toLowerCase() === alias); if (exact) return exact; }
  for (const alias of aliases) { const hit = clips.find((c) => c.name.trim().toLowerCase().split(/[^a-z0-9]+/).includes(alias)); if (hit) return hit; }
  return null;
}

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

/** Pose state machine + Blender AnimationMixer crossfade engine + silky damped procedural posture blend. */
export class FreyaPoseSolver {
  private mixer: AnimationMixer | null = null;
  private root: Object3D | null = null;
  private actions: Partial<Record<FreyaClipKey, AnimationAction>> = {};
  private activeAction: AnimationAction | null = null;
  private activeClipPose: FreyaPose | null = null;
  private oneShotRemaining = 0;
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
    for (const key of [...POSE_KEYS, 'eat', 'happy'] as const) {
      const clip = findMatchingClip(animations, key); if (!clip) continue;
      const action = mixer.clipAction(clip), once = key === 'eat' || key === 'happy';
      action.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity); action.clampWhenFinished = once; this.actions[key] = action;
    }
    this.hasPoseClips = POSE_KEYS.some((k) => Boolean(this.actions[k]));
    const first = this.pickPoseAction(initialPose);
    if (first) { first.action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play(); this.activeAction = first.action; this.activeClipPose = first.pose; }
  }

  usesMixer(): boolean { return Boolean(this.mixer && this.hasPoseClips); }
  getCurrentPose(): FreyaPose { return this.targetPose; }
  getPosture(): PosePostureOffsets { return this.posture; }

  /** Trigger optional Blender one-shot clip ('eat' | 'happy'); never force standing Happy over sit/lay/sleep. */
  triggerOneShot(kind: 'eat' | 'happy'): void {
    if (kind === 'happy' && (this.targetPose !== 'stand' || (this.activeClipPose !== null && this.activeClipPose !== 'stand'))) return;
    const action = this.actions[kind];
    if (!this.mixer || !action || !this.hasPoseClips) return;
    action.enabled = true; action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    const fadeSec = Math.min(0.32, FREYA_POSES_CONFIG.crossfadeSeconds * 0.5);
    if (this.activeAction && this.activeAction !== action) this.activeAction.crossFadeTo(action, fadeSec, false);
    this.activeAction = action; this.activeClipPose = null;
    this.oneShotRemaining = Math.max(0.25, action.getClip().duration - fadeSec);
  }

  /** Cancels in-flight one-shot clips & resets idle pose/timer so dropping never snaps back to a pre-pickup pose. */
  interruptOnDrop(naturalPose: FreyaPose): void {
    this.oneShotRemaining = 0;
    this.idlePose = naturalPose === 'sleep' ? 'stand' : naturalPose;
    this.idleTimer = randomIdleDelay();
    if (this.mixer && this.hasPoseClips && this.activeClipPose === null) this.crossfadeToPose(naturalPose);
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
    const next = resolveTargetPose(ctx, this.idlePose), changed = next !== this.targetPose;
    this.targetPose = next;

    if (this.mixer && this.hasPoseClips) {
      if (this.oneShotRemaining > 0) this.oneShotRemaining -= ctx.dt;
      if ((changed || (this.oneShotRemaining <= 0 && this.activeClipPose !== next)) && (this.oneShotRemaining <= 0 || changed)) {
        this.oneShotRemaining = 0; this.crossfadeToPose(next);
      }
      this.mixer.update(ctx.dt);
      return;
    }

    const goal = FREYA_POSES_CONFIG.postures[next];
    const cfg = FREYA_POSES_CONFIG;
    for (const f of POSTURE_FIELDS) {
      const spd = f === 'yOffset' ? cfg.yOffsetBlendSpeed : LEG_FIELDS.has(f) ? cfg.legBlendSpeed : cfg.proceduralBlendSpeed;
      this.posture[f] = MathUtils.damp(this.posture[f], goal[f], spd, ctx.dt);
    }
  }

  private pickPoseAction(pose: FreyaPose): { pose: FreyaPose; action: AnimationAction } | null {
    if (this.actions[pose]) return { pose, action: this.actions[pose]! };
    if (this.actions.stand) return { pose: 'stand', action: this.actions.stand };
    for (const k of POSE_KEYS) if (this.actions[k]) return { pose: k, action: this.actions[k]! };
    return null;
  }

  private crossfadeToPose(pose: FreyaPose): void {
    const picked = this.pickPoseAction(pose);
    if (!picked) return;
    if (picked.action === this.activeAction) { this.activeClipPose = picked.pose; return; }
    picked.action.enabled = true; picked.action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (this.activeAction) this.activeAction.crossFadeTo(picked.action, FREYA_POSES_CONFIG.crossfadeSeconds, false);
    this.activeAction = picked.action; this.activeClipPose = picked.pose;
  }

  dispose(): void {
    this.snapCount = 0;
    for (let i = 0; i < this.snaps.length; i++) this.snaps[i].obj = null;
    if (this.mixer) { this.mixer.stopAllAction(); if (this.root) this.mixer.uncacheRoot(this.root); }
    this.mixer = null; this.root = null; this.actions = {}; this.activeAction = null; this.activeClipPose = null; this.oneShotRemaining = 0; this.hasPoseClips = false;
  }
}
