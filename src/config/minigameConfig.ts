import type { MiniGameItemConfig } from '../types/game';

/**
 * Editable config for the "Catch the Treats" mini-game.
 * Tweak durations, spawn speeds, point values, and rewards right here.
 */
export const MINIGAME_CONFIG = {
  title: 'Catch the Treats',
  durationSeconds: 30,

  /** Spawn cadence (speeds up slightly as the round nears the end). */
  spawnIntervalStartMs: 760,
  spawnIntervalEndMs: 420,

  /** Falling speed in % of arena height per second. */
  fallSpeedMinPct: 30,
  fallSpeedMaxPct: 50,
  speedRampFactor: 0.4,

  /** Catcher dimensions & keyboard speed (in % of arena width). */
  catcherWidthPct: 22,
  catcherBottomPct: 12,
  catcherYHitMinPct: 76,
  catcherYHitMaxPct: 92,
  keyboardSpeedPctPerSec: 88,

  /** Combo streak bonus added per consecutive good catch (capped). */
  comboStepPoints: 2,
  maxComboBonus: 10,

  /** End-of-round rewards. */
  pointsPerCoin: 5,
  minCoins: 4,
  baseXpReward: 18,
  xpPerHundredPoints: 10,
  happinessBoost: 12,

  /** Item pool — adjust weights to make treats or hazards rarer/more common. */
  items: [
    { id: 'bone', name: 'Bone', emoji: '\uD83E\uDDB4', points: 10, isHazard: false, weight: 40, sizePx: 36 },
    { id: 'pupcup', name: 'Pup-Cup', emoji: '\uD83E\uDD64', points: 15, isHazard: false, weight: 26, sizePx: 36 },
    { id: 'golden', name: 'Golden Treat', emoji: '\u2B50', points: 30, isHazard: false, weight: 10, sizePx: 38 },
    { id: 'boot', name: 'Muddy Boot', emoji: '\uD83E\uDD7E', points: -10, isHazard: true, weight: 13, sizePx: 36 },
    { id: 'broccoli', name: 'Broccoli', emoji: '\uD83E\uDD66', points: -5, isHazard: true, weight: 11, sizePx: 34 }
  ] satisfies MiniGameItemConfig[]
} as const;

