/**
 * Eating celebration (`chew -> chin-lift swallow/gulp -> satisfied nod`),
 * food-hover anticipation timings, and Kitchen mouth-only drag-to-feed drop zone.
 */
export const FEEDING_CONFIG = {
  /** Total eating animation length after a successful feed (seconds). */
  eatingDurationSec: 1.65,
  /** Fraction spent chewing (~0.92s) before closing mouth for the swallow/gulp. */
  chewPhaseEnd: 0.56,
  /** Fraction where swallow/gulp finishes (~1.52s), leaving ~0.13s satisfied nod. */
  gulpPhaseEnd: 0.92,
  /** Soft "gulp" SFX trigger offset after feeding starts (ms). */
  gulpSoundAtMs: 920,

  /** Rapid chew/chomp motion during Phase 1. */
  chompFreqHz: 5.0,
  chompHeadPitchRad: 0.22,
  chompSnoutBobY: 0.022,
  chompSnoutSquash: 0.14,
  chompEarWiggleAmp: 0.2,
  tongueWiggleSpeed: 24,
  tongueWiggleAmp: 0.42,
  joyBounceHeight: 0.12,
  eatTailWagSpeed: 22,
  eatTailWagAmp: 0.72,

  /** Phase 2 swallow/gulp chin-lift & neck ripple tuning. */
  gulpHeadLiftRad: -0.34,
  gulpNeckLiftRad: -0.14,
  gulpNeckDipRad: 0.18,
  gulpNeckSwellAmp: 0.055,

  /** Excited anticipation motion while food hovers near Freya's mouth. */
  hoverLeanBodyPitchRad: 0.09,
  hoverHeadPitchRad: 0.14,
  hoverEarPerkZ: -0.22,
  hoverEarPerkX: 0.12,
  hoverTailWagSpeed: 20,
  hoverTailWagAmp: 0.7,
  hoverTongueBobSpeed: 14,
  hoverMouthBobAmp: 0.014,
  hoverBlendSpeed: 10,

  /** Blender-measured mouth/muzzle center in `Head` bone local space for `public/models/freya.glb`. */
  mouthLocalGlb: [-0.2758, 0.2899, 0] as readonly [number, number, number],

  /** Tight elliptical mouth-only drop zone (relative to game frame width/height). */
  mouthDropZone: {
    radiusXRatio: 0.145,
    radiusYRatio: 0.105
  },

  /** Fallback drop zone used only before the 3D mouth coordinate finishes projecting. */
  dropZone: {
    centerXRatio: 0.5,
    centerYRatio: 0.44,
    radiusXRatio: 0.16,
    radiusYRatio: 0.12
  },

  /** Crumb + heart celebration particles spawned on successful feed. */
  crumbEmojis: ['\u2764\uFE0F', '\u2728', '\uD83C\uDF6A'],
  crumbColor: '#F6C278',
  crumbCount: 7
} as const;
