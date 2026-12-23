import { GAME_CONFIG } from '../config/gameConfig';
import { MINIGAME_CONFIG } from '../config/minigameConfig';
import type {
  ActiveRoom, AffectionEvent, AffectionType, EquippedRoom, FoodItem,
  GameState, ShopItem, StickyNoteColor, TouchPart, WardrobeSlot
} from '../types/game';
import { appendActivity, applyElapsedDecay, applyXpAndLevel, clampNeed } from './gameStateHelpers';
import { dismissBrokenStreak, recordStreakAction, reviveBrokenStreak } from './streakHelpers';

export interface RewardResult {
  coinsEarned: number; xpEarned: number; leveledUp: boolean; newLevel: number;
  bonusCoins: number; streakCompleted?: boolean; streakCount?: number;
}

const TOUCH_LABELS: Record<TouchPart, { emoji: string; verb: string }> = {
  head: { emoji: '\u2764\uFE0F', verb: 'gave Freya head pats' },
  nose: { emoji: '\uD83D\uDC3E', verb: 'booped Freya\u2019s nose' },
  body: { emoji: '\u2728', verb: 'tickled Freya\u2019s tummy' },
  paw: { emoji: '\uD83D\uDC3E', verb: 'gave Freya a high paw' }
};
const LEGACY_HOUSE_SLOTS = new Set<string>(['rug', 'plant', 'lights', 'windowTheme']);

export function applyTouchAction(prev: GameState, part: TouchPart, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const reward = GAME_CONFIG.touchRewards[part];
  const prog = applyXpAndLevel(base, reward.xp, reward.coins);
  const { streak, completedToday } = recordStreakAction(base.streak, 'pet', now);
  let log = appendActivity(base.activityLog, 'pet', actor, TOUCH_LABELS[part].emoji, TOUCH_LABELS[part].verb, now);
  if (completedToday) log = appendActivity(log, 'streak_complete', actor, '\uD83D\uDD25', `Daily streak hit ${streak.count} days!`, now);
  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level, streak, activityLog: log,
    totalTouches: base.totalTouches + 1, lastUpdatedAt: now,
    needs: { ...base.needs, happiness: clampNeed(base.needs.happiness + 2) }
  };
  return { next, result: { coinsEarned: reward.coins, xpEarned: reward.xp, ...prog, streakCompleted: completedToday, streakCount: streak.count } };
}

export function applyBuyFoodAction(prev: GameState, food: FoodItem, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  if (base.coins < food.price) return null;
  const qty = (base.foodInventory[food.id] ?? 0) + 1;
  const log = appendActivity(base.activityLog, 'shop', actor, food.emoji, `bought ${food.name} (x${qty})`, now);
  return {
    next: { ...base, coins: base.coins - food.price, foodInventory: { ...base.foodInventory, [food.id]: qty }, activityLog: log, lastUpdatedAt: now },
    quantity: qty
  };
}

export function applyFeedFromInventoryAction(prev: GameState, food: FoodItem, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const count = base.foodInventory[food.id] ?? 0;
  if (count <= 0) return null;
  const prog = applyXpAndLevel(base, food.xpReward, food.coinBonus);
  const { streak, completedToday } = recordStreakAction(base.streak, 'feed', now);
  let log = appendActivity(base.activityLog, 'feed', actor, food.emoji, `fed Freya ${food.name}`, now);
  if (completedToday) log = appendActivity(log, 'streak_complete', actor, '\uD83D\uDD25', `Daily streak hit ${streak.count} days!`, now);
  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level, streak, activityLog: log, isSleeping: false, lastUpdatedAt: now,
    foodInventory: { ...base.foodInventory, [food.id]: count - 1 },
    needs: { ...base.needs, hunger: clampNeed(base.needs.hunger + food.hungerRestore), happiness: clampNeed(base.needs.happiness + food.happinessRestore) }
  };
  return { next, result: { coinsEarned: food.coinBonus, xpEarned: food.xpReward, ...prog, streakCompleted: completedToday, streakCount: streak.count } };
}

export function applyBathAction(prev: GameState, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const r = GAME_CONFIG.bathBubbleReward;
  const prog = applyXpAndLevel(base, r.xp, r.coins);
  const last = base.activityLog[0];
  const recentBath = last && last.kind === 'bath' && last.actor === actor && now - last.createdAt < 30_000;
  const log = recentBath ? base.activityLog : appendActivity(base.activityLog, 'bath', actor, '\uD83E\uDEE7', 'gave Freya a bubbly bath!', now);
  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level, activityLog: log, lastUpdatedAt: now,
    needs: { ...base.needs, hygiene: clampNeed(base.needs.hygiene + r.hygiene), happiness: clampNeed(base.needs.happiness + r.happiness) }
  };
  return { next, result: { coinsEarned: r.coins, xpEarned: r.xp, ...prog } };
}

export function applySleepAction(prev: GameState, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const isSleeping = !base.isSleeping;
  const log = appendActivity(base.activityLog, isSleeping ? 'sleep' : 'wake', actor, isSleeping ? '\uD83D\uDCA4' : '\u2600\uFE0F', isSleeping ? 'tucked Freya into bed' : 'woke Freya up', now);
  return { next: { ...base, isSleeping, activityLog: log, lastUpdatedAt: now }, isSleeping };
}

export function applyBuyAndEquipRoomDecorAction(
  prev: GameState, room: ActiveRoom, slot: string, item: ShopItem, actor: string, now: number
): { next: GameState | null; status: 'bought' | 'equipped' | 'unequipped' | 'insufficient' } {
  const base = applyElapsedDecay(prev, now);
  const owned = base.ownedItems.includes(item.id);
  if (!owned && base.coins < item.price) return { next: null, status: 'insufficient' };
  const roomMap = base.equippedDecorByRoom[room] ?? {};
  const nextVal = owned && roomMap[slot] === item.id ? null : item.id;
  const equippedDecorByRoom = { ...base.equippedDecorByRoom, [room]: { ...roomMap, [slot]: nextVal } };
  const equippedRoom: EquippedRoom = room === 'house' && LEGACY_HOUSE_SLOTS.has(slot)
    ? { ...base.equippedRoom, [slot]: nextVal } : base.equippedRoom;
  const log = !owned ? appendActivity(base.activityLog, 'shop', actor, item.emoji, `bought ${item.name} for ${room}`, now) : base.activityLog;
  return {
    status: !owned ? 'bought' : nextVal ? 'equipped' : 'unequipped',
    next: {
      ...base, lastUpdatedAt: now, activityLog: log,
      coins: owned ? base.coins : base.coins - item.price,
      ownedItems: owned ? base.ownedItems : [...base.ownedItems, item.id],
      equippedDecorByRoom, equippedRoom
    }
  };
}

export function applyClothingShopAction(
  prev: GameState, item: ShopItem, actor: string, now: number
): { next: GameState | null; status: 'bought' | 'equipped' | 'unequipped' | 'insufficient' } {
  const base = applyElapsedDecay(prev, now);
  const owned = base.ownedItems.includes(item.id);
  if (!owned && base.coins < item.price) return { next: null, status: 'insufficient' };
  const slot = item.slot as WardrobeSlot;
  const nextVal = owned && base.equippedWardrobe[slot] === item.id ? null : item.id;
  const log = !owned ? appendActivity(base.activityLog, 'shop', actor, item.emoji, `bought ${item.name}`, now) : base.activityLog;
  return {
    status: !owned ? 'bought' : nextVal ? 'equipped' : 'unequipped',
    next: {
      ...base, lastUpdatedAt: now, activityLog: log,
      coins: owned ? base.coins : base.coins - item.price,
      ownedItems: owned ? base.ownedItems : [...base.ownedItems, item.id],
      equippedWardrobe: { ...base.equippedWardrobe, [slot]: nextVal }
    }
  };
}

export function applySetWardrobeSlotAction(prev: GameState, slot: WardrobeSlot, itemId: string | null, now: number): GameState | null {
  if (itemId !== null && !prev.ownedItems.includes(itemId)) return null;
  if (prev.equippedWardrobe[slot] === itemId) return prev;
  return { ...prev, lastUpdatedAt: now, equippedWardrobe: { ...prev.equippedWardrobe, [slot]: itemId } };
}
export function applyMiniGameAction(prev: GameState, score: number, coinsEarned: number, xpEarned: number, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const isNewBest = score > base.highScore;
  const prog = applyXpAndLevel(base, xpEarned, coinsEarned);
  const log = isNewBest ? appendActivity(base.activityLog, 'minigame', actor, '\uD83C\uDFC6', `new high score: ${score} pts!`, now) : base.activityLog;
  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level, highScore: Math.max(base.highScore, score),
    activityLog: log, lastUpdatedAt: now, needs: { ...base.needs, happiness: clampNeed(base.needs.happiness + MINIGAME_CONFIG.happinessBoost) }
  };
  return { next, result: { coinsEarned, xpEarned, isNewBest, ...prog } };
}

export function applyStickyNoteAction(prev: GameState, text: string, color: StickyNoteColor, actor: string, now: number): GameState {
  const base = applyElapsedDecay(prev, now);
  const log = appendActivity(base.activityLog, 'note', actor, '\uD83D\uDCDD', 'pinned a new love note', now);
  return { ...base, activityLog: log, lastUpdatedAt: now, stickyNote: { text: text.trim().slice(0, GAME_CONFIG.couple.stickyNoteMaxLength), author: actor, color, updatedAt: now } };
}

export function applyAffectionAction(prev: GameState, type: AffectionType, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const meta = GAME_CONFIG.affectionMeta[type];
  const event: AffectionEvent = { id: `${now}-${Math.random().toString(36).slice(2, 6)}`, type, from: actor, sentAt: now };
  const prog = applyXpAndLevel(base, GAME_CONFIG.couple.affectionXpReward, 0);
  const log = appendActivity(base.activityLog, 'affection', actor, meta.emoji, `sent a ${type === 'kiss' ? 'Kiss' : 'Hug'}!`, now);
  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level, isSleeping: false, lastAffection: event,
    activityLog: log, lastUpdatedAt: now, needs: { ...base.needs, happiness: clampNeed(base.needs.happiness + GAME_CONFIG.couple.affectionHappinessBoost) }
  };
  return { next, result: { coinsEarned: 0, xpEarned: GAME_CONFIG.couple.affectionXpReward, event, ...prog } };
}

export function applyReviveAction(prev: GameState, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const res = reviveBrokenStreak(base.streak, now);
  if (!res) return null;
  const log = appendActivity(base.activityLog, 'streak_revive', actor, '\u2764\uFE0F\u200D\uD83D\uDD25', `revived the ${res.restoredCount}-day streak (${res.streak.revivesLeft} left)`, now);
  return { next: { ...base, streak: res.streak, activityLog: log, lastUpdatedAt: now }, restoredCount: res.restoredCount, revivesLeft: res.streak.revivesLeft };
}

export function applyStartFreshAction(prev: GameState, now: number): GameState {
  const base = applyElapsedDecay(prev, now);
  return { ...base, streak: dismissBrokenStreak(base.streak, now), lastUpdatedAt: now };
}
