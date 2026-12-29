import type { FreyaPose } from '../types/game';

/** Articulated joint angles & torso offsets blended smoothly via MathUtils.damp. */
export interface PosePostureOffsets {
  /** Vertical offset on Body (meters; negative lowers torso toward floor). */
  yOffset: number;
  /** Pitch on Body (radians; -X tilts chest UP for sitting, +X tips nose down). */
  bodyTiltX: number;
  /** Neck pitch X relative to Body (radians). */
  neckTiltX: number;
  /** Head pitch X relative to Neck (radians). */
  headTiltX: number;
  /** Cute head roll tilt Z (radians). */
  headRollZ: number;
  /** Extra ear droop rotation Z (radians). */
  earDroop: number;
  /** Extra jaw opening angle X (radians; negative closes mouth toward neutral). */
  jawOpenAdd: number;
  /** Extra tail pitch X (radians; +X lifts curved tail relative to rump, -X lowers it). */
  tailPitchX: number;
  /** Upper front legs (Leg_FL/FR) shoulder pitch X relative to Body. */
  legFrontRotX: number;
  /** Lower front legs (Paw_FL/FR) elbow pitch X relative to Leg_FL/FR. */
  pawFrontRotX: number;
  /** Upper back legs (Leg_BL/BR) hip pitch X relative to Body. */
  legBackRotX: number;
  /** Lower back legs (Paw_BL/BR) hock pitch X relative to Leg_BL/BR. */
  pawBackRotX: number;
  /** Subtle outward thigh splay Z for sit/lay comfort (radians). */
  legBackSpreadZ: number;
  /** Subtle outward front paw splay Z when resting on belly (radians). */
  legFrontSpreadZ: number;
}

export type FreyaClipKey = FreyaPose | 'eat' | 'happy';

/**
 * Easy-to-edit pose state machine timings, room overrides, clip names, and articulated
 * quadruped joint angles for FreyaTemplate (used when `/models/freya.glb` has no AnimationClips).
 */
export const FREYA_POSES_CONFIG = {
  /** Crossfade duration for THREE.AnimationMixer clip transitions (seconds). */
  crossfadeSeconds: 0.55,
  /** Damped blend speed for procedural FreyaTemplate / un-animated rigs. */
  proceduralBlendSpeed: 5.5,
  /** Random idle pose swap interval while awake in normal rooms or on the bed (seconds). */
  idleSwitchMinSec: 10,
  idleSwitchMaxSec: 18,
  /** Poses eligible for random idle cycling. */
  idleAllowedPoses: ['stand', 'sit', 'lay'] as readonly FreyaPose[],

  /** Forced target poses during specific care states / rooms. */
  roomPoseOverrides: {
    sleeping: 'sleep' as FreyaPose,
    bath: 'sit' as FreyaPose,
    toiletBooth: 'sit' as FreyaPose,
    wardrobe: 'stand' as FreyaPose
  },

  /** Case-insensitive Blender Action / NLA clip names (primary key matched first). */
  clipAliases: {
    stand: ['stand', 'idle', 'idle_stand'],
    sit: ['sit', 'sitting'],
    lay: ['lay', 'lie', 'laying', 'down'],
    sleep: ['sleep', 'sleeping', 'nap'],
    eat: ['eat', 'eating', 'chomp'],
    happy: ['happy', 'joy', 'excited']
  } as Record<FreyaClipKey, readonly string[]>,

  /** Articulated quadruped joint angles (radians & meters; paws stay cleanly on y = 0). */
  postures: {
    stand: {
      yOffset: 0, bodyTiltX: 0, neckTiltX: 0, headTiltX: 0, headRollZ: 0,
      earDroop: 0, jawOpenAdd: 0, tailPitchX: 0,
      legFrontRotX: 0, pawFrontRotX: 0,
      legBackRotX: 0, pawBackRotX: 0,
      legBackSpreadZ: 0, legFrontSpreadZ: 0
    },
    sit: {
      yOffset: -0.138, bodyTiltX: -0.6, neckTiltX: 0.55, headTiltX: 0.05, headRollZ: 0,
      earDroop: 0.04, jawOpenAdd: 0, tailPitchX: 0.52,
      legFrontRotX: 0.62, pawFrontRotX: -0.02,
      legBackRotX: -0.55, pawBackRotX: -0.37,
      legBackSpreadZ: 0.14, legFrontSpreadZ: 0
    },
    lay: {
      yOffset: -0.365, bodyTiltX: 0.04, neckTiltX: -0.08, headTiltX: 0.04, headRollZ: 0,
      earDroop: 0.12, jawOpenAdd: -0.02, tailPitchX: -0.32,
      legFrontRotX: -1.48, pawFrontRotX: 0.02,
      legBackRotX: -1.66, pawBackRotX: 0.16,
      legBackSpreadZ: 0.22, legFrontSpreadZ: 0.06
    },
    sleep: {
      yOffset: -0.375, bodyTiltX: 0.06, neckTiltX: 0.88, headTiltX: -0.52, headRollZ: 0.18,
      earDroop: 0.24, jawOpenAdd: -0.22, tailPitchX: -0.52,
      legFrontRotX: -1.48, pawFrontRotX: 0.04,
      legBackRotX: -1.68, pawBackRotX: 0.18,
      legBackSpreadZ: 0.24, legFrontSpreadZ: 0.09
    }
  } as Record<FreyaPose, PosePostureOffsets>
} as const;
