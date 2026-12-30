import type { SoundKind } from '../types/game';

export interface SoundFileEntry {
  file: string;
  volume: number;
  /** Optional random pitch jitter (+/-) for natural repeated SFX like scrub/wag/bark. */
  rateJitter?: number;
}

/** Cozy background music loop settings (soft, gentle, ducked when sleeping). */
export const BGM_CONFIG = {
  file: '/sounds/bgm_cozy.mp3',
  volume: 0.16,
  sleepVolume: 0.06,
  fadeSec: 0.65
} as const;

/** Continuous looping shower spray settings (real MP3 loop with seamless noise fallback). */
export const SPRAY_CONFIG = {
  file: '/sounds/water_spray.mp3',
  volume: 0.52,
  fadeInSec: 0.08,
  fadeOutSec: 0.14
} as const;

/** Real MP3 sound mappings; missing or failed files gracefully fall back to Web Audio synth. */
export const SOUND_FILES: Partial<Record<SoundKind, SoundFileEntry>> = {
  splash: { file: '/sounds/splash.mp3', volume: 0.6 },
  cabinet_open: { file: '/sounds/cabinet_open.mp3', volume: 0.52 },
  cabinet_close: { file: '/sounds/cabinet_close.mp3', volume: 0.52 },
  lamp_click: { file: '/sounds/lamp_click.mp3', volume: 0.48 },
  snore: { file: '/sounds/snore.mp3', volume: 0.34 },
  tummy_growl: { file: '/sounds/tummy_growl.mp3', volume: 0.34 },
  flies_buzz: { file: '/sounds/flies_buzz.mp3', volume: 0.28 },
  bubble_scrub: { file: '/sounds/bubble_scrub.mp3', volume: 0.42, rateJitter: 0.08 },
  scrub: { file: '/sounds/bubble_scrub.mp3', volume: 0.42, rateJitter: 0.08 },
  water_shake: { file: '/sounds/water_shake.mp3', volume: 0.58 },
  toilet: { file: '/sounds/toilet.mp3', volume: 0.52 },
  flush: { file: '/sounds/toilet.mp3', volume: 0.52 },
  waterSpray: { file: '/sounds/water_spray.mp3', volume: 0.52 },
  eat_crunch: { file: '/sounds/eat_crunch.mp3', volume: 0.58, rateJitter: 0.05 },
  drink_slurp: { file: '/sounds/drink_slurp.mp3', volume: 0.56, rateJitter: 0.05 },
  buy_coin: { file: '/sounds/buy_coin.mp3', volume: 0.5 },
  kiss: { file: '/sounds/kiss.mp3', volume: 0.56 },
  bark: { file: '/sounds/bark.mp3', volume: 0.46, rateJitter: 0.06 },
  yip: { file: '/sounds/bark.mp3', volume: 0.42, rateJitter: 0.08 },
  pet_purr: { file: '/sounds/pet_purr.mp3', volume: 0.44 },
  wag: { file: '/sounds/wag.mp3', volume: 0.32, rateJitter: 0.08 }
};

/** Unique SFX URLs preloaded once on unlock. */
export const SOUND_PRELOAD_FILES: readonly string[] = Array.from(
  new Set(Object.values(SOUND_FILES).map((entry) => entry.file))
);

/** Crisp crunch vs. slurp selection per Kitchen food ID. */
export const DRINK_FOOD_IDS: ReadonlySet<string> = new Set(['milk', 'pupcup', 'salmon']);

export function getFoodSoundKind(foodId: string): SoundKind {
  return DRINK_FOOD_IDS.has(foodId) ? 'drink_slurp' : 'eat_crunch';
}

/** Mood & ambient sound cue intervals / thresholds. */
export const MOOD_AUDIO_CONFIG = {
  splashDelayMs: 360,
  snoreMinMs: 4200,
  snoreMaxMs: 6400,
  tummyThreshold: 50,
  tummyMinMs: 18_000,
  tummyMaxMs: 26_000,
  fliesThreshold: 50,
  fliesStrongThreshold: 30,
  fliesMinMs: 10_500,
  fliesMaxMs: 16_500,
  fliesStrongMinMs: 6_500,
  fliesStrongMaxMs: 10_500,
  wagMinGapMs: 420
} as const;
