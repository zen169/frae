import type { FreyaPose } from '../types/game';

/** Posture offsets applied smoothly via damped blending when no Blender AnimationClip is active. */
export interface PosePostureOffsets {
  /** Vertical offset on Body (meters, negative lowers body toward floor). */
  yOffset: number;
  /** Pitch on Body (radians; +X leans forward/down, -X tilts chest up for sitting). */
  bodyTiltX: number;
  /** Pitch on Head (radians; +X looks down, -X tilts chin up). */
  headTiltX: number;
  /** Subtle extra ear droop rotation Z (radians). */
  earDroop: number;
  /** Vertical offset on Tail pivot (meters). */
  tailHeight: number;
  /** Extra tail pitch X (radians; negative lays tail lower behind Freya). */
  tailPitchX: number;
  /** Body squash/stretch ratios keeping belly grounded cleanly. */
  bodyScaleY: number;
  bodyScaleXZ: number;
  /** Attachment offsets so Head, Collar, and Paws stay seated cleanly on FreyaTemplate. */
  headOffsetY: number;
  headOffsetZ: number;
  headRollZ: number;
  collarOffsetY: number;
  collarOffsetZ: number;
  collarTiltX: number;
  pawFrontY: number;
  pawFrontZ: number;
  pawBackY: number;
  pawBackZ: number;
  pawBackRotX: number;
}

export type FreyaClipKey = FreyaPose | 'eat' | 'happy';

/**
 * Easy-to-edit pose state machine timings, room overrides, clip names, and placeholder
 * posture offsets for FreyaTemplate (used when `/models/freya.glb` has no AnimationClips).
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

  /** Smooth procedural posture offsets matched to FreyaTemplate proportions (meters & radians). */
  postures: {
    stand: {
      yOffset: 0, bodyTiltX: 0, headTiltX: 0, earDroop: 0, tailHeight: 0, tailPitchX: 0,
      bodyScaleY: 1, bodyScaleXZ: 1,
      headOffsetY: 0, headOffsetZ: 0, headRollZ: 0,
      collarOffsetY: 0, collarOffsetZ: 0, collarTiltX: 0,
      pawFrontY: 0, pawFrontZ: 0, pawBackY: 0, pawBackZ: 0, pawBackRotX: 0
    },
    sit: {
      yOffset: -0.075, bodyTiltX: -0.2, headTiltX: 0.06, earDroop: 0.04, tailHeight: -0.1, tailPitchX: -0.32,
      bodyScaleY: 0.96, bodyScaleXZ: 1.04,
      headOffsetY: -0.075, headOffsetZ: -0.065, headRollZ: 0,
      collarOffsetY: -0.068, collarOffsetZ: -0.055, collarTiltX: -0.12,
      pawFrontY: 0, pawFrontZ: 0.03, pawBackY: 0, pawBackZ: 0.095, pawBackRotX: 0.2
    },
    lay: {
      yOffset: -0.1, bodyTiltX: 0.16, headTiltX: -0.04, earDroop: 0.14, tailHeight: -0.13, tailPitchX: -0.52,
      bodyScaleY: 0.78, bodyScaleXZ: 1.11,
      headOffsetY: -0.195, headOffsetZ: 0.07, headRollZ: 0,
      collarOffsetY: -0.175, collarOffsetZ: 0.055, collarTiltX: 0.12,
      pawFrontY: -0.015, pawFrontZ: 0.14, pawBackY: -0.01, pawBackZ: -0.09, pawBackRotX: 0
    },
    sleep: {
      yOffset: -0.135, bodyTiltX: 0.24, headTiltX: 0.22, earDroop: 0.28, tailHeight: -0.15, tailPitchX: -0.68,
      bodyScaleY: 0.72, bodyScaleXZ: 1.15,
      headOffsetY: -0.255, headOffsetZ: 0.085, headRollZ: 0.15,
      collarOffsetY: -0.22, collarOffsetZ: 0.07, collarTiltX: 0.16,
      pawFrontY: -0.02, pawFrontZ: 0.11, pawBackY: -0.015, pawBackZ: -0.08, pawBackRotX: 0
    }
  } as Record<FreyaPose, PosePostureOffsets>
} as const;

