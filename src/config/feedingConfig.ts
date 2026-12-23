/**
 * Eating celebration, food-hover anticipation timings, and Kitchen drag-to-feed drop zone.
 */
export const FEEDING_CONFIG = {
  /** Total eating animation length after a successful feed (seconds). */
  eatingDurationSec: 1.25,
  /** Fraction of eating animation spent chewing before the blissful finish smile/gulp. */
  chewPhaseEnd: 0.68,

  /** Rapid chew/chomp motion during eating. */
  chompFreqHz: 5.2,
  chompHeadPitchRad: 0.24,
  chompSnoutBobY: 0.022,
  chompSnoutSquash: 0.14,
  chompEarWiggleAmp: 0.2,
  tongueWiggleSpeed: 24,
  tongueWiggleAmp: 0.42,
  joyBounceHeight: 0.12,
  eatTailWagSpeed: 22,
  eatTailWagAmp: 0.72,

  /** Excited anticipation motion while food hovers near Freya. */
  hoverLeanBodyPitchRad: 0.09,
  hoverHeadPitchRad: 0.14,
  hoverEarPerkZ: -0.22,
  hoverEarPerkX: 0.12,
  hoverTailWagSpeed: 20,
  hoverTailWagAmp: 0.7,
  hoverTongueBobSpeed: 14,
  hoverMouthBobAmp: 0.014,
  hoverBlendSpeed: 10,

  /** Drag-to-feed drop zone relative to the game frame container. */
  dropZone: {
    centerXRatio: 0.5,
    centerYRatio: 0.47,
    radiusXRatio: 0.34,
    radiusYRatio: 0.23
  },

  /** Crumb + heart celebration particles spawned on successful feed. */
  crumbEmojis: ['\u2764\uFE0F', '\u2728', '\uD83C\uDF6A'],
  crumbColor: '#F6C278',
  crumbCount: 7
} as const;

