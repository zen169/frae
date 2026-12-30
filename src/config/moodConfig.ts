import { THEME_CONFIG } from './themeConfig';

/** 0 = happy/rested (>=70%), 1 = mild (50-69%), 2 = noticeable (30-49%), 3 = strong (<30%). */
export type MoodSeverity = 0 | 1 | 2 | 3;

export function getNeedSeverity(value: number): MoodSeverity {
  const { highThreshold, midThreshold, lowThreshold } = THEME_CONFIG.liquidNav;
  if (value >= highThreshold) return 0;
  if (value >= midThreshold) return 1;
  if (value >= lowThreshold) return 2;
  return 3;
}

/**
 * Tweakable mood thresholds & animation multipliers driving Freya's resting face,
 * ears, tail, breathing, posture, and ambient 3D cues.
 * Thresholds match the 4 bottom liquid-fill meters (`THEME_CONFIG.liquidNav`).
 */
export const MOOD_CONFIG = {
  /** Indexed by MoodSeverity [0, 1, 2, 3]. */
  energy: {
    eyeScaleY: [1.0, 0.72, 0.5, 0.3] as const,
    blinkIntervalMult: [1.0, 1.2, 1.45, 1.85] as const,
    blinkDurationMult: [1.0, 1.25, 1.55, 2.0] as const,
    breathSpeedMult: [1.0, 0.86, 0.72, 0.58] as const,
    headNodPitchRad: [0, 0.03, 0.08, 0.15] as const,
    headNodSpeed: 1.25,
    headNodAmp: 0.06
  },

  happiness: {
    tailSpeedMult: [1.0, 0.65, 0.34, 0.14] as const,
    tailAmpMult: [1.0, 0.62, 0.32, 0.12] as const,
    earDroopZ: [0, 0.14, 0.28, 0.42] as const,
    earDroopBackX: [0, -0.06, -0.14, -0.22] as const,
    /** Signed smile shape: +1 happy arc, 0 flat neutral, negative pout. */
    smileCurve: [1.0, 0.72, 0.05, -0.68] as const,
    tuckTongueAtSeverity: 2 as MoodSeverity
  },

  hunger: {
    swaySpeed: 1.55,
    bodySwayZ: [0, 0.025, 0.05, 0.075] as const,
    headTiltZ: [0, 0.08, 0.15, 0.22] as const,
    tuckTongueAtSeverity: 2 as MoodSeverity,
    cravingIntervalSec: 4.8,
    cravingDurationSec: 2.1,
    grumbleWiggleAmp: 0.07,
    cravingEmoji: '\uD83C\uDF56'
  },

  hygiene: {
    shakeIntervalSec: [0, 6.2, 4.4, 2.9] as const,
    shakeDurationSec: 0.52,
    shakeAmp: [0, 0.055, 0.095, 0.135] as const,
    puffColorNoticeable: '#9FA582',
    puffColorStrong: '#7E8660',
    puffCountNoticeable: 3,
    puffCountStrong: 5,
    minSeverityForPuffs: 2 as MoodSeverity,
    flyCountNoticeable: 2,
    flyCountStrong: 4,
    flyBodyColor: '#2B231E',
    flyWingColor: '#EAF3FA'
  },

  moodLerpSpeed: 4.5
} as const;

