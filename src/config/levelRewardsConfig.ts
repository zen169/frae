import type { PoseCommand, ShopItem } from '../types/game';
import { SHOP_ITEMS } from './shopConfig';

/**
 * Single easy-to-edit config for ALL level rewards, feature unlocks, and free gifts.
 * Customize any level below — levels not listed automatically use `fallbackLevelCoins(level)`.
 */
export interface LevelReward {
  level: number;
  title: string;
  emoji: string;
  /** Bonus ₱ granted when reaching this level. */
  coins: number;
  /** Set `true` on the level that unlocks the "Catch the Treats" mini-game. */
  unlockGame?: boolean;
  /** Pose command (or list of pose commands) unlocked at this level. */
  unlockCommand?: PoseCommand | readonly PoseCommand[];
  /** Food ID (or list of food IDs from `FOOD_ITEMS`) unlocked in the Food Store at this level. */
  unlockFood?: string | readonly string[];
  /** Free Wardrobe or Room Decor item ID (from `SHOP_ITEMS`) added straight to `ownedItems`. */
  freeItemId?: string;
}

export interface GrantedLevelReward {
  reward: LevelReward;
  giftItem?: ShopItem;
  giftAlreadyOwned?: boolean;
  duplicateBonusCoins: number;
  totalCoinsForLevel: number;
}

export const LEVEL_REWARDS_CONFIG = {
  /** Minimum fallback bonus for unlisted levels (also scales gently with level). */
  fallbackBaseCoins: 20,
  fallbackPerLevelCoins: 8,
  /** Ratio of a gift item's shop price awarded as ₱ if the player already owns it. */
  duplicateGiftBonusRatio: 0.5,
  duplicateGiftMinCoins: 20,
  /** Minimum highest level always displayed inside the Level Roadmap modal. */
  roadmapMinMaxLevel: 15,
  /** Extra upcoming levels shown beyond the player's current level in the roadmap. */
  roadmapAheadCount: 3
} as const;

export const LEVEL_REWARDS: readonly LevelReward[] = [
  { level: 2, title: 'Coin Bonus', emoji: '\uD83E\uDE99', coins: 40 },
  { level: 3, title: 'Catch the Treats!', emoji: '\uD83C\uDFAE', coins: 30, unlockGame: true },
  { level: 4, title: 'Berry Pup-Cup', emoji: '\uD83E\uDD64', coins: 40, unlockFood: 'pupcup' },
  { level: 5, title: 'Lay & Sleep Poses', emoji: '\u2601\uFE0F', coins: 50, unlockCommand: ['lay', 'sleep'] },
  { level: 6, title: 'Sky Collar Gift', emoji: '\uD83D\uDC99', coins: 50, freeItemId: 'collar_sky' },
  { level: 7, title: 'Happy / Spin Trick', emoji: '\u2728', coins: 60, unlockCommand: 'happy' },
  { level: 8, title: 'Salmon Bite', emoji: '\uD83C\uDF63', coins: 60, unlockFood: 'salmon' },
  { level: 9, title: 'Golden Pup-Cake', emoji: '\uD83E\uDDC1', coins: 80, unlockFood: 'pupcake' },
  { level: 10, title: 'Golden Crown Gift', emoji: '\uD83D\uDC51', coins: 100, freeItemId: 'hat_crown' },
  { level: 13, title: 'Heart Rug Gift', emoji: '\uD83D\uDC96', coins: 120, freeItemId: 'rug_heart' }
];

const REWARD_BY_LEVEL = new Map<number, LevelReward>(LEVEL_REWARDS.map((r) => [r.level, r]));

const toList = <T,>(value: T | readonly T[] | undefined): readonly T[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value as T];

/** Fallback bonus ₱ formula for any level not listed explicitly in `LEVEL_REWARDS`. */
export function fallbackLevelCoins(level: number): number {
  const raw = LEVEL_REWARDS_CONFIG.fallbackBaseCoins + Math.max(0, level) * LEVEL_REWARDS_CONFIG.fallbackPerLevelCoins;
  return Math.max(30, Math.round(raw / 5) * 5);
}

/** Look up the configured reward for `level`, falling back to `fallbackLevelCoins(level)`. */
export function getLevelReward(level: number): LevelReward {
  const explicit = REWARD_BY_LEVEL.get(level);
  if (explicit) return explicit;
  return {
    level,
    title: 'Level-Up Bonus',
    emoji: '\u2B50',
    coins: fallbackLevelCoins(level)
  };
}

/** Bonus ₱ granted if a milestone's `freeItemId` is already owned by the player. */
export function getDuplicateGiftBonus(itemPrice: number): number {
  return Math.max(
    LEVEL_REWARDS_CONFIG.duplicateGiftMinCoins,
    Math.round((itemPrice * LEVEL_REWARDS_CONFIG.duplicateGiftBonusRatio) / 5) * 5
  );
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
  const entry = LEVEL_REWARDS.find((r) => toList(r.unlockFood).includes(foodId));
  return entry ? entry.level : 1;
}

/** Resolve the full list of commands unlocked by a reward entry. */
export function getRewardCommands(reward: LevelReward): readonly PoseCommand[] {
  return toList(reward.unlockCommand);
}

/** Resolve the full list of food IDs unlocked by a reward entry. */
export function getRewardFoods(reward: LevelReward): readonly string[] {
  return toList(reward.unlockFood);
}

/** Resolve the free `ShopItem` gift for a reward entry, if configured. */
export function getRewardGiftItem(reward: LevelReward): ShopItem | undefined {
  if (!reward.freeItemId) return undefined;
  return SHOP_ITEMS.find((item) => item.id === reward.freeItemId);
}

/** Ordered roadmap milestones (Lv. 2 through at least Lv. 15, or slightly past `currentLevel`). */
export function getRoadmapLevels(currentLevel: number): LevelReward[] {
  const maxExplicit = LEVEL_REWARDS.reduce((m, r) => Math.max(m, r.level), 2);
  const maxLevel = Math.max(
    LEVEL_REWARDS_CONFIG.roadmapMinMaxLevel,
    maxExplicit,
    currentLevel + LEVEL_REWARDS_CONFIG.roadmapAheadCount
  );
  const items: LevelReward[] = [];
  for (let lv = 2; lv <= maxLevel; lv += 1) {
    items.push(getLevelReward(lv));
  }
  return items;
}

