import type { FreyaPose, PoseCommand } from '../types/game';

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

export interface PoseCommandOption {
  id: PoseCommand;
  label: string;
  emoji: string;
  toast: string;
}

export type FreyaClipKey = FreyaPose | 'eat' | 'happy';

/**
 * Easy-to-edit pose state machine timings, Chat Bubble pose commands, transition easing speeds,
 * room overrides, clip names, and articulated quadruped joint angles for Freya.
 */
export const FREYA_POSES_CONFIG = {
  /** Crossfade duration for THREE.AnimationMixer clip transitions (seconds). */
  crossfadeSeconds: 0.75,
  /** Silky damped blend speed for core body/neck/head/tail angles. */
  proceduralBlendSpeed: 3.9,
  /** Slightly softer easing on vertical torso settle so landing feels plush. */
  yOffsetBlendSpeed: 3.3,
  /** Slightly softer easing on leg fold angles so knees/paws glide cleanly without popping. */
  legBlendSpeed: 3.5,
  /** Random idle pose swap interval while awake in Auto mode (seconds). */
  idleSwitchMinSec: 10,
  idleSwitchMaxSec: 18,
  /** Poses eligible for random idle cycling. */
  idleAllowedPoses: ['stand', 'sit', 'lay'] as readonly FreyaPose[],

  /** Happy / Spin celebratory trick timing & hop height. */
  spinDurationSec: 1.05,
  spinHopHeight: 0.22,
  commandTailWagSec: 0.85,

  /** Subtle expressive eyebrow animation offsets (meters & radians). */
  eyebrow: {
    happyLiftY: 0.018,
    sadDropY: -0.012,
    happyTiltZ: 0.14,
    sadTiltZ: -0.26,
    lerpSpeed: 7.5
  },

  /** Interactive options displayed inside the Chat Bubble pose command menu. */
  poseCommands: [
    { id: 'stand', label: 'Stand', emoji: '\uD83D\uDC3E', toast: 'Stand tall, Freya!' },
    { id: 'sit', label: 'Sit', emoji: '\uD83D\uDC36', toast: 'Good sit, Freya!' },
    { id: 'lay', label: 'Lay', emoji: '\u2601\uFE0F', toast: 'Cozy lay down!' },
    { id: 'sleep', label: 'Sleep', emoji: '\uD83D\uDCA4', toast: 'Sweet nap, Freya!' },
    { id: 'happy', label: 'Happy / Spin', emoji: '\u2728', toast: 'Yay! Good girl, Freya!' },
    { id: 'auto', label: 'Auto', emoji: '\uD83D\uDD04', toast: 'Auto pose cycling on' }
  ] as readonly PoseCommandOption[],

  /** Forced target poses during specific care states / rooms. */
  roomPoseOverrides: {
    sleeping: 'sleep' as FreyaPose,
    bedAwake: 'lay' as FreyaPose,
    bath: 'stand' as FreyaPose,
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

  /** Articulated quadruped joint angles (radians & meters; paws rest flush on y = 0). */
  postures: {
    stand: {
      yOffset: 0, bodyTiltX: 0, neckTiltX: 0, headTiltX: 0, headRollZ: 0,
      earDroop: 0, jawOpenAdd: 0, tailPitchX: 0,
      legFrontRotX: 0, pawFrontRotX: 0,
      legBackRotX: 0, pawBackRotX: 0,
      legBackSpreadZ: 0, legFrontSpreadZ: 0
    },
    sit: {
      yOffset: -0.124, bodyTiltX: -0.58, neckTiltX: 0.52, headTiltX: 0.06, headRollZ: 0,
      earDroop: 0.04, jawOpenAdd: 0.03, tailPitchX: 0.52,
      legFrontRotX: 0.58, pawFrontRotX: 0,
      legBackRotX: -0.47, pawBackRotX: -0.28,
      legBackSpreadZ: 0.18, legFrontSpreadZ: 0
    },
    lay: {
      yOffset: -0.352, bodyTiltX: 0.03, neckTiltX: -0.06, headTiltX: 0.03, headRollZ: 0,
      earDroop: 0.11, jawOpenAdd: -0.04, tailPitchX: -0.28,
      legFrontRotX: -1.46, pawFrontRotX: 0.02,
      legBackRotX: -1.62, pawBackRotX: 0.14,
      legBackSpreadZ: 0.24, legFrontSpreadZ: 0.06
    },
    sleep: {
      yOffset: -0.362, bodyTiltX: 0.05, neckTiltX: 0.88, headTiltX: -0.44, headRollZ: 0.18,
      earDroop: 0.22, jawOpenAdd: -0.12, tailPitchX: -0.46,
      legFrontRotX: -1.46, pawFrontRotX: 0.04,
      legBackRotX: -1.64, pawBackRotX: 0.16,
      legBackSpreadZ: 0.26, legFrontSpreadZ: 0.08
    }
  } as Record<FreyaPose, PosePostureOffsets>
} as const;
