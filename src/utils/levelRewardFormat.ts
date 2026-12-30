import { FREYA_POSES_CONFIG } from '../config/freyaPosesConfig';
import {
  getRewardCommands,
  getRewardFoods,
  getRewardGiftItem,
  type LevelReward
} from '../config/levelRewardsConfig';
import { FOOD_ITEMS } from '../config/shopConfig';

export interface RewardBadge {
  key: string;
  emoji: string;
  label: string;
  tone: 'coin' | 'game' | 'pose' | 'food' | 'gift';
}

const COMMAND_LABEL_MAP = new Map(
  FREYA_POSES_CONFIG.poseCommands.map((o) => [o.id, { label: o.label, emoji: o.emoji }])
);
const FOOD_MAP = new Map(FOOD_ITEMS.map((f) => [f.id, f]));

/** Produce crisp readable badge pills for any `LevelReward` entry (used by Level-Up & Roadmap modals). */
export function describeRewardBadges(reward: LevelReward, coinsOverride?: number): RewardBadge[] {
  const badges: RewardBadge[] = [];
  const coins = coinsOverride ?? reward.coins;
  if (coins > 0) {
    badges.push({ key: 'coins', emoji: '\uD83E\uDE99', label: `+₱${coins.toLocaleString()}`, tone: 'coin' });
  }
  if (reward.unlockGame) {
    badges.push({ key: 'game', emoji: '\uD83C\uDFAE', label: 'Mini-Game', tone: 'game' });
  }
  for (const cmd of getRewardCommands(reward)) {
    const meta = COMMAND_LABEL_MAP.get(cmd);
    badges.push({ key: `cmd-${cmd}`, emoji: meta?.emoji ?? '\uD83D\uDC3E', label: `${meta?.label ?? cmd} pose`, tone: 'pose' });
  }
  for (const foodId of getRewardFoods(reward)) {
    const food = FOOD_MAP.get(foodId);
    badges.push({ key: `food-${foodId}`, emoji: food?.emoji ?? '\uD83C\uDF57', label: food?.name ?? foodId, tone: 'food' });
  }
  const gift = getRewardGiftItem(reward);
  if (gift) {
    badges.push({ key: `gift-${gift.id}`, emoji: gift.emoji, label: `Free ${gift.name}`, tone: 'gift' });
  }
  return badges;
}

