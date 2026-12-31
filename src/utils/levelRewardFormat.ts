import type { LevelReward } from '../config/levelRewardsConfig';
import type { LevelRewardKind } from '../types/game';

export interface RewardCardMeta {
  kindLabel: string;
  pillBg: string;
  pillText: string;
  iconBg: string;
}

const KIND_STYLE: Record<LevelRewardKind, { label: string; bg: string; text: string; iconBg: string }> = {
  coins: { label: 'Coin Bonus', bg: '#FFF0C2', text: '#8A5B0E', iconBg: '#FFE7A3' },
  game: { label: 'Arcade Games', bg: '#D8F5E5', text: '#216B4C', iconBg: '#CBEFE0' },
  food: { label: 'Food Unlock', bg: '#FFE6D1', text: '#9A4D1F', iconBg: '#FFD9B8' },
  command: { label: 'Pose Command', bg: '#ECE4FF', text: '#56419C', iconBg: '#DFD4FF' },
  item: { label: 'Free Gift', bg: '#FFE2EC', text: '#9C3357', iconBg: '#FFD2E2' }
};

/** Style metadata for a single-reward Level Pass card. */
export function getRewardCardMeta(reward: LevelReward): RewardCardMeta {
  const s = KIND_STYLE[reward.kind];
  return { kindLabel: s.label, pillBg: s.bg, pillText: s.text, iconBg: s.iconBg };
}
