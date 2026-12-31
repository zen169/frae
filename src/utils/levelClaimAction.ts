import { getDuplicateGiftBonus, getLevelReward, getRewardGiftItem, type LevelReward } from '../config/levelRewardsConfig';
import type { GameState } from '../types/game';
import { appendActivity, applyElapsedDecay } from './gameStateHelpers';

export interface ClaimLevelRewardResult {
  reward: LevelReward;
  coinsAdded: number;
  giftItemName?: string;
  giftAlreadyOwned?: boolean;
  sfx: 'buy_coin' | 'levelup';
  message: string;
}

/** Manually claim one unlocked Level Pass milestone (idempotent via `claimedLevelRewards`). */
export function applyClaimLevelRewardAction(prev: GameState, targetLevel: number, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  if (!Number.isInteger(targetLevel) || targetLevel < 2 || base.level < targetLevel) return null;
  if (base.claimedLevelRewards.includes(targetLevel)) return null;

  const reward = getLevelReward(targetLevel);
  const claimedLevelRewards = [...base.claimedLevelRewards, targetLevel].sort((a, b) => a - b);
  const ownedItems = [...base.ownedItems];
  let coins = base.coins;
  let coinsAdded = 0;
  let giftItemName: string | undefined;
  let giftAlreadyOwned = false;
  let sfx: 'buy_coin' | 'levelup' = 'levelup';
  let message = `Claimed ${reward.title}!`;
  let logVerb = `claimed Lv. ${targetLevel} reward: ${reward.title}`;

  if (reward.kind === 'coins' && (reward.coins ?? 0) > 0) {
    coinsAdded = reward.coins ?? 0;
    coins += coinsAdded;
    sfx = 'buy_coin';
    message = `Claimed +₱${coinsAdded.toLocaleString()}!`;
    logVerb = `claimed Lv. ${targetLevel} bonus (+₱${coinsAdded.toLocaleString()})`;
  } else if (reward.kind === 'item') {
    const gift = getRewardGiftItem(reward);
    if (gift) {
      giftItemName = gift.name;
      if (ownedItems.includes(gift.id)) {
        giftAlreadyOwned = true;
        coinsAdded = getDuplicateGiftBonus(gift.price);
        coins += coinsAdded;
        sfx = 'buy_coin';
        message = `Owned ${gift.name} — +₱${coinsAdded.toLocaleString()}!`;
        logVerb = `claimed Lv. ${targetLevel} duplicate bonus (+₱${coinsAdded.toLocaleString()})`;
      } else {
        ownedItems.push(gift.id);
        message = `${gift.name} added to your collection!`;
        logVerb = `claimed free ${gift.name} (Lv. ${targetLevel})`;
      }
    }
  } else if (reward.kind === 'game') {
    message = `${reward.title} unlocked & ready!`;
  } else if (reward.kind === 'food') {
    message = `${reward.title} unlocked in Food Store!`;
  } else if (reward.kind === 'command') {
    message = `${reward.title} unlocked in Pose menu!`;
  }

  const log = appendActivity(base.activityLog, 'level', actor, reward.iconPath, logVerb, now);
  return {
    next: { ...base, coins, ownedItems, claimedLevelRewards, activityLog: log, lastUpdatedAt: now },
    result: { reward, coinsAdded, giftItemName, giftAlreadyOwned, sfx, message } satisfies ClaimLevelRewardResult
  };
}

