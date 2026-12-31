/**
 * Eating celebration (`~1.25s relaxed chew -> ~0.85s gentle chin-lift swallow/gulp -> ~0.25s happy settle`),
 * food-hover anticipation timings, and Kitchen mouth-only drag-to-feed drop zone.
 */
export const FEEDING_CONFIG = {
  /** Total eating animation length after a successful feed (~2.35s). */
  eatingDurationSec: 2.35,
  /** Fraction spent chewing (~1.25s) before smoothly closing mouth for swallow/gulp. */
  chewPhaseEnd: 0.532,
  /** Fraction where swallow/gulp finishes (~2.10s), leaving ~0.25s happy blink & settle. */
  gulpPhaseEnd: 0.894,
  /** Mouth smooth close duration at start of gulp phase (seconds). */
  gulpMouthCloseSec: 0.22,
  /** Soft "gulp" SFX trigger offset after feeding starts (ms). */
  gulpSoundAtMs: 1380,

  /** Smooth relaxed chew/chomp motion during Phase 1 (~2.8 Hz). */
  chompFreqHz: 2.8,
  chompHeadPitchRad: 0.14,
  chompSnoutBobY: 0.016,
  chompSnoutSquash: 0.09,
  chompEarWiggleAmp: 0.14,
  tongueWiggleSpeed: 12,
  tongueWiggleAmp: 0.26,
  joyBounceHeight: 0.08,
  eatTailWagSpeed: 15,
  eatTailWagAmp: 0.56,

  /** Phase 2 gentle swallow/gulp chin-lift (~12°) & downward neck/spine ripple. */
  gulpHeadLiftRad: -0.21,
  gulpNeckLiftRad: -0.09,
  gulpNeckDipRad: 0.14,
  gulpSpineLiftRad: -0.032,

  /** Excited anticipation motion while food hovers near Freya's mouth. */
  hoverLeanBodyPitchRad: 0.09,
  hoverHeadPitchRad: 0.14,
  hoverEarPerkZ: -0.22,
  hoverEarPerkX: 0.12,
  hoverTailWagSpeed: 18,
  hoverTailWagAmp: 0.65,
  hoverTongueBobSpeed: 12,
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
  crumbIcons: ['/assets/icons/heart.svg', '/assets/icons/sparkle.svg', '/assets/foods/bone.svg'],
  crumbColor: '#F6C278',
  crumbCount: 7
} as const;
