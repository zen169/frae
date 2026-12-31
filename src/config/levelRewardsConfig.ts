import type { LevelRewardKind, PoseCommand, ShopItem } from '../types/game';
import { SHOP_ITEMS } from './shopConfig';

/**
 * Single easy-to-edit config for ALL Level Pass rewards (strictly ONE reward per level).
 * Unlisted levels (`14+`) automatically use `fallbackLevelCoins(level)` as a single coin reward.
 */
export interface LevelReward {
  level: number;
  kind: LevelRewardKind;
  title: string;
  emoji: string;
  /** Bonus ₱ granted when claimed (only when `kind === 'coins'`). */
  coins?: number;
  /** Set `true` on the level that unlocks "Catch the Treats" (`kind === 'game'`). */
  unlockGame?: boolean;
  /** Pose command (or pair like Lay & Sleep) unlocked at this level (`kind === 'command'`). */
  unlockCommand?: PoseCommand | readonly PoseCommand[];
  /** Food ID from `FOOD_ITEMS` unlocked in the Food Store (`kind === 'food'`). */
  unlockFood?: string;
  /** Free Wardrobe or Room Decor item ID from `SHOP_ITEMS` (`kind === 'item'`). */
  freeItemId?: string;
}

export const LEVEL_REWARDS_CONFIG = {
  /** Minimum fallback bonus for unlisted levels (`14+`), gently scaling with level. */
  fallbackBaseCoins: 20,
  fallbackPerLevelCoins: 8,
  /** Ratio of a gift item's shop price awarded as ₱ if the player already owns it. */
  duplicateGiftBonusRatio: 0.5,
  duplicateGiftMinCoins: 20,
  /** Minimum highest level always displayed inside the Level Pass modal. */
  roadmapMinMaxLevel: 15,
  /** Extra upcoming levels shown beyond the player's current level. */
  roadmapAheadCount: 2
} as const;

export const LEVEL_REWARDS: readonly LevelReward[] = [
  { level: 2, kind: 'coins', title: '+₱40 Coins', emoji: '\uD83E\uDE99', coins: 40 },
  { level: 3, kind: 'game', title: 'Catch the Treats', emoji: '\uD83C\uDFAE', unlockGame: true },
  { level: 4, kind: 'food', title: 'Berry Pup-Cup', emoji: '\uD83E\uDD64', unlockFood: 'pupcup' },
  { level: 5, kind: 'command', title: 'Lay & Sleep', emoji: '\u2601\uFE0F', unlockCommand: ['lay', 'sleep'] },
  { level: 6, kind: 'item', title: 'Sky Collar', emoji: '\uD83D\uDC99', freeItemId: 'collar_sky' },
  { level: 7, kind: 'command', title: 'Happy / Spin', emoji: '\u2728', unlockCommand: 'happy' },
  { level: 8, kind: 'food', title: 'Salmon Bite', emoji: '\uD83C\uDF63', unlockFood: 'salmon' },
  { level: 9, kind: 'food', title: 'Golden Pup-Cake', emoji: '\uD83E\uDDC1', unlockFood: 'pupcake' },
  { level: 10, kind: 'item', title: 'Royal Crown', emoji: '\uD83D\uDC51', freeItemId: 'hat_crown' },
  { level: 11, kind: 'coins', title: '+₱80 Coins', emoji: '\uD83D\uDCB0', coins: 80 },
  { level: 12, kind: 'item', title: 'Heart Rug', emoji: '\uD83D\uDC96', freeItemId: 'rug_heart' },
  { level: 13, kind: 'item', title: 'Fairy Lights', emoji: '\u2728', freeItemId: 'lights_fairy' }
];

const REWARD_BY_LEVEL = new Map<number, LevelReward>(LEVEL_REWARDS.map((r) => [r.level, r]));

const toList = <T,>(value: T | readonly T[] | undefined): readonly T[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value as T];

/** Fallback bonus ₱ formula for unlisted levels (`14+`). */
export function fallbackLevelCoins(level: number): number {
  const raw = LEVEL_REWARDS_CONFIG.fallbackBaseCoins + Math.max(0, level) * LEVEL_REWARDS_CONFIG.fallbackPerLevelCoins;
  return Math.max(30, Math.round(raw / 5) * 5);
}

/** Look up the single configured reward for `level`, falling back to `fallbackLevelCoins(level)`. */
export function getLevelReward(level: number): LevelReward {
  const explicit = REWARD_BY_LEVEL.get(level);
  if (explicit) return explicit;
  const coins = fallbackLevelCoins(level);
  return { level, kind: 'coins', title: `+₱${coins.toLocaleString()} Coins`, emoji: '\uD83E\uDE99', coins };
}

/** Bonus ₱ awarded if a milestone's `freeItemId` is already owned by the player. */
export function getDuplicateGiftBonus(itemPrice: number): number {
  return Math.max(
    LEVEL_REWARDS_CONFIG.duplicateGiftMinCoins,
    Math.round((itemPrice * LEVEL_REWARDS_CONFIG.duplicateGiftBonusRatio) / 5) * 5
  );
}

/** Count how many unlocked levels (`2..level`) have not been manually claimed yet. */
export function getUnclaimedRewardCount(level: number, claimed: readonly number[]): number {
  const claimedSet = new Set(claimed);
  let count = 0;
  const maxLv = Math.floor(level);
  for (let lv = 2; lv <= maxLv; lv += 1) {
    if (!claimedSet.has(lv)) count += 1;
  }
  return count;
}

/** Level required to unlock the "Catch the Treats" mini-game (defaults to 1 if unconfigured). */
export function getGameUnlockLevel(): number {
  const entry = LEVEL_REWARDS.find((r) => r.unlockGame);
  return entry ? entry.level : 1;
}

export function isGameUnlocked(level: number): boolean {
  return level >= getGameUnlockLevel();
}

/** Minimum level required to use a Pose Command (`1` when unlocked from the start). */
export function getCommandRequiredLevel(cmd: PoseCommand): number {
  const entry = LEVEL_REWARDS.find((r) => toList(r.unlockCommand).includes(cmd));
  return entry ? entry.level : 1;
}

/** Minimum level required to buy a food item in the Food Store (`1` when unlocked from the start). */
export function getFoodRequiredLevel(foodId: string): number {
  const entry = LEVEL_REWARDS.find((r) => r.unlockFood === foodId);
  return entry ? entry.level : 1;
}

/** Resolve the free `ShopItem` gift for an `'item'` reward entry. */
export function getRewardGiftItem(reward: LevelReward): ShopItem | undefined {
  if (!reward.freeItemId) return undefined;
  return SHOP_ITEMS.find((item) => item.id === reward.freeItemId);
}

/** Ordered Level Pass milestones (`Lv. 2` through `Math.max(15, level + 2)`). */
export function getRoadmapLevels(currentLevel: number): LevelReward[] {
  const maxLevel = Math.max(
    LEVEL_REWARDS_CONFIG.roadmapMinMaxLevel,
    currentLevel + LEVEL_REWARDS_CONFIG.roadmapAheadCount
  );
  const items: LevelReward[] = [];
  for (let lv = 2; lv <= maxLevel; lv += 1) {
    items.push(getLevelReward(lv));
  }
  return items;
}
