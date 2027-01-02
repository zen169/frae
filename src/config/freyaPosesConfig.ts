import type { FreyaPose, PoseCommand } from '../types/game';

/** Articulated joint angles & torso offsets blended smoothly via MathUtils.damp. */
export interface PosePostureOffsets {
  /** Vertical offset on Body (meters; negative lowers torso toward floor). */
  yOffset: number;
  /** Pitch on Body (radians; -X tilts chest UP for sitting, +X tips nose down). */
  bodyTiltX: number;
  /** Roll on Body around spine axis (radians; `Math.PI` for belly-up sleep fallback). */
  bodyRollZ: number;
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
  iconPath: string;
  toast: string;
}

export type FreyaTransitionKey =
  | 'standToSit'
  | 'sitToStand'
  | 'standToLay'
  | 'layToStand'
  | 'sitToLay'
  | 'layToSit'
  | 'layToSleepBelly'
  | 'sleepBellyToLay';

export type FreyaClipKey = FreyaPose | FreyaTransitionKey | 'eat' | 'happy' | 'jumpReady' | 'standToJumpReady' | 'jumpCatch';

export function isSleepPose(pose: FreyaPose): boolean {
  return pose === 'sleep' || pose === 'sleepBelly';
}

/**
 * Easy-to-edit pose state machine timings, Chat Bubble pose commands, transition easing speeds,
 * room overrides, clip names, and articulated quadruped joint angles for Freya.
 */
export const FREYA_POSES_CONFIG = {
  /** Crossfade duration for direct looping clip swaps (e.g. Lay <-> Sleep) (seconds). */
  crossfadeSeconds: 0.75,
  /** Short smooth entry blend into one-shot in-between transition clips (seconds). */
  transitionEntryFadeSec: 0.12,
  /** Clean crossfade out of a finishing transition clip into its target loop (seconds). */
  transitionExitFadeSec: 0.14,
  /** Smooth calm entry/exit blends directly into and out of `JumpReady` from Sit/Lay (seconds). */
  jumpReadyEntryFadeSec: 0.28,
  jumpReadyExitFadeSec: 0.28,
  /** Quick crisp blend into/out of the paw-anchored `StandToJumpReady` clip (seconds). */
  standToJumpReadyFadeSec: 0.06,
  /** Quick crossfade when interrupting mid-transition or lifting Freya into held pose (seconds). */
  interruptFadeSec: 0.18,
  /** Calibrated bone-space paw floor minimums (meters in model space) for runtime safety guard. */
  pawFloorGuard: {
    headMinY: 0.112,
    tipMinY: 0.012,
    maxLiftY: 0.14,
    settleDampSpeed: 16,
    boneLengths: { FL: 0.2388, FR: 0.2388, BL: 0.2153, BR: 0.2162 }
  },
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
  /** Probability of picking belly-up `sleepBelly` when Freya falls asleep. */
  sleepBellyChance: 0.5,
  /** Gentle roll-over interval during long naps to alternate `sleep` <-> `sleepBelly` (seconds). */
  sleepBellyRollMinSec: 45,
  sleepBellyRollMaxSec: 90,
  /** Random cute dream-twitching timings & floor-safe amplitudes while asleep. */
  sleepTwitch: {
    minIntervalSec: 3.4,
    maxIntervalSec: 7.4,
    minDurationSec: 0.38,
    maxDurationSec: 0.72,
    earAmpRad: 0.22,
    pawAmpRad: 0.24,
    tailAmpRad: 0.26,
    noseSqAmp: 0.14
  },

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
    { id: 'stand', label: 'Stand', iconPath: '/assets/icons/paw.svg', toast: 'Stand tall, Freya!' },
    { id: 'sit', label: 'Sit', iconPath: '/assets/icons/star.svg', toast: 'Good sit, Freya!' },
    { id: 'lay', label: 'Lay', iconPath: 'lucide:cloud', toast: 'Cozy lay down!' },
    { id: 'sleep', label: 'Sleep', iconPath: '/assets/icons/sleep_zzz.svg', toast: 'Sweet nap, Freya!' },
    { id: 'happy', label: 'Happy / Spin', iconPath: '/assets/icons/sparkle.svg', toast: 'Yay! Good girl, Freya!' },
    { id: 'auto', label: 'Auto', iconPath: 'lucide:refresh', toast: 'Auto pose cycling on' }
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
    sleepBelly: ['sleepbelly', 'sleep_belly', 'bellysleep', 'belly_sleep'],
    standToSit: ['standtosit', 'stand_to_sit'],
    sitToStand: ['sittostand', 'sit_to_stand'],
    standToLay: ['standtolay', 'stand_to_lay'],
    layToStand: ['laytostand', 'lay_to_stand'],
    sitToLay: ['sittolay', 'sit_to_lay'],
    layToSit: ['laytosit', 'lay_to_sit'],
    layToSleepBelly: ['laytosleepbelly', 'lay_to_sleep_belly', 'sleeptosleepbelly', 'sleep_to_belly'],
    sleepBellyToLay: ['sleepbellytolay', 'sleep_belly_to_lay', 'belly_to_lay'],
    eat: ['eat', 'eating', 'chomp'],
    happy: ['happy', 'joy', 'excited'],
    jumpReady: ['jumpready', 'jump_ready'],
    standToJumpReady: ['standtojumpready', 'stand_to_jump_ready'],
    jumpCatch: ['jumpcatch', 'jump_catch']
  } as Record<FreyaClipKey, readonly string[]>,

  /** Articulated quadruped joint angles (radians & meters; paws rest flush on y = 0). */
  postures: {
    stand: {
      yOffset: 0, bodyTiltX: 0, bodyRollZ: 0, neckTiltX: 0, headTiltX: 0, headRollZ: 0,
      earDroop: 0, jawOpenAdd: 0, tailPitchX: 0,
      legFrontRotX: 0, pawFrontRotX: 0,
      legBackRotX: 0, pawBackRotX: 0,
      legBackSpreadZ: 0, legFrontSpreadZ: 0
    },
    sit: {
      yOffset: -0.124, bodyTiltX: -0.58, bodyRollZ: 0, neckTiltX: 0.52, headTiltX: 0.06, headRollZ: 0,
      earDroop: 0.04, jawOpenAdd: 0.03, tailPitchX: 0.52,
      legFrontRotX: 0.58, pawFrontRotX: 0,
      legBackRotX: -0.47, pawBackRotX: -0.28,
      legBackSpreadZ: 0.18, legFrontSpreadZ: 0
    },
    lay: {
      yOffset: -0.352, bodyTiltX: 0.03, bodyRollZ: 0, neckTiltX: -0.06, headTiltX: 0.03, headRollZ: 0,
      earDroop: 0.11, jawOpenAdd: -0.04, tailPitchX: -0.28,
      legFrontRotX: -1.46, pawFrontRotX: 0.02,
      legBackRotX: -1.62, pawBackRotX: 0.14,
      legBackSpreadZ: 0.24, legFrontSpreadZ: 0.06
    },
    sleep: {
      yOffset: -0.362, bodyTiltX: 0.05, bodyRollZ: 0, neckTiltX: 0.88, headTiltX: -0.44, headRollZ: 0.18,
      earDroop: 0.22, jawOpenAdd: -0.12, tailPitchX: -0.46,
      legFrontRotX: -1.46, pawFrontRotX: 0.04,
      legBackRotX: -1.64, pawBackRotX: 0.16,
      legBackSpreadZ: 0.26, legFrontSpreadZ: 0.08
    },
    sleepBelly: {
      yOffset: -0.362, bodyTiltX: 0, bodyRollZ: Math.PI, neckTiltX: -0.12, headTiltX: 0.08, headRollZ: 0.42,
      earDroop: 0.12, jawOpenAdd: -0.12, tailPitchX: -0.24,
      legFrontRotX: -0.82, pawFrontRotX: 1.05,
      legBackRotX: -0.58, pawBackRotX: 0.62,
      legBackSpreadZ: 0.48, legFrontSpreadZ: 0.2
    }
  } as Record<FreyaPose, PosePostureOffsets>
} as const;
