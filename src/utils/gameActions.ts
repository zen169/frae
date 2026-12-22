import { GAME_CONFIG } from '../config/gameConfig';
import { MINIGAME_CONFIG } from '../config/minigameConfig';
import type {
  AffectionEvent, AffectionType, FoodItem, GameState,
  RoomSlot, ShopItem, StickyNoteColor, TouchPart, WardrobeSlot
} from '../types/game';
import { appendActivity, applyElapsedDecay, applyXpAndLevel, clampNeed } from './gameStateHelpers';
import { dismissBrokenStreak, recordStreakAction, reviveBrokenStreak } from './streakHelpers';

export interface RewardResult {
  coinsEarned: number;
  xpEarned: number;
  leveledUp: boolean;
  newLevel: number;
  bonusCoins: number;
  streakCompleted?: boolean;
  streakCount?: number;
}

const TOUCH_LABELS: Record<TouchPart, { emoji: string; verb: string }> = {
  head: { emoji: '\u2764\uFE0F', verb: 'gave Freya head pats' },
  nose: { emoji: '\uD83D\uDC3E', verb: 'booped Freya\u2019s nose' },
  body: { emoji: '\u2728', verb: 'tickled Freya\u2019s tummy' },
  paw: { emoji: '\uD83D\uDC3E', verb: 'gave Freya a high paw' }
};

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

export function applyFeedAction(prev: GameState, food: FoodItem, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  if (base.coins < food.price) return null;
  const prog = applyXpAndLevel(base, food.xpReward, food.coinBonus - food.price);
  const { streak, completedToday } = recordStreakAction(base.streak, 'feed', now);
  let log = appendActivity(base.activityLog, 'feed', actor, food.emoji, `fed Freya ${food.name}`, now);
  if (completedToday) log = appendActivity(log, 'streak_complete', actor, '\uD83D\uDD25', `Daily streak hit ${streak.count} days!`, now);
  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level, streak, activityLog: log, isSleeping: false, lastUpdatedAt: now,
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

export function applyShopAction(prev: GameState, item: ShopItem, now: number): { next: GameState | null; status: 'bought' | 'equipped' | 'unequipped' | 'insufficient' } {
  const base = applyElapsedDecay(prev, now);
  const isWardrobe = item.category === 'wardrobe';
  if (!base.ownedItems.includes(item.id)) {
    if (base.coins < item.price) return { next: null, status: 'insufficient' };
    return {
      status: 'bought',
      next: {
        ...base, coins: base.coins - item.price, ownedItems: [...base.ownedItems, item.id], lastUpdatedAt: now,
        equippedWardrobe: isWardrobe ? { ...base.equippedWardrobe, [item.slot as WardrobeSlot]: item.id } : base.equippedWardrobe,
        equippedRoom: !isWardrobe ? { ...base.equippedRoom, [item.slot as RoomSlot]: item.id } : base.equippedRoom
      }
    };
  }
  const target = isWardrobe ? base.equippedWardrobe : base.equippedRoom;
  const eq = target[item.slot as keyof typeof target] === item.id;
  return {
    status: eq ? 'unequipped' : 'equipped',
    next: {
      ...base, lastUpdatedAt: now,
      equippedWardrobe: isWardrobe ? { ...base.equippedWardrobe, [item.slot as WardrobeSlot]: eq ? null : item.id } : base.equippedWardrobe,
      equippedRoom: !isWardrobe ? { ...base.equippedRoom, [item.slot as RoomSlot]: eq ? null : item.id } : base.equippedRoom
    }
  };
}

export function applyMiniGameAction(prev: GameState, score: number, coinsEarned: number, xpEarned: number, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const isNewBest = score > base.highScore;
  const prog = applyXpAndLevel(base, xpEarned, coinsEarned);
  const log = isNewBest ? appendActivity(base.activityLog, 'minigame', actor, '\uD83C\uDFC6', `new high score: ${score} pts!`, now) : base.activityLog;
  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level,
    highScore: Math.max(base.highScore, score), activityLog: log, lastUpdatedAt: now,
    needs: { ...base.needs, happiness: clampNeed(base.needs.happiness + MINIGAME_CONFIG.happinessBoost) }
  };
  return { next, result: { coinsEarned, xpEarned, isNewBest, ...prog } };
}

export function applyStickyNoteAction(prev: GameState, text: string, color: StickyNoteColor, actor: string, now: number): GameState {
  const base = applyElapsedDecay(prev, now);
  const trimmed = text.trim().slice(0, GAME_CONFIG.couple.stickyNoteMaxLength);
  const log = appendActivity(base.activityLog, 'note', actor, '\uD83D\uDCDD', 'pinned a new love note', now);
  return { ...base, activityLog: log, lastUpdatedAt: now, stickyNote: { text: trimmed, author: actor, color, updatedAt: now } };
}

export function applyAffectionAction(prev: GameState, type: AffectionType, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const meta = GAME_CONFIG.affectionMeta[type];
  const event: AffectionEvent = { id: `${now}-${Math.random().toString(36).slice(2, 6)}`, type, from: actor, sentAt: now };
  const prog = applyXpAndLevel(base, GAME_CONFIG.couple.affectionXpReward, 0);
  const log = appendActivity(base.activityLog, 'affection', actor, meta.emoji, `sent a ${type === 'kiss' ? 'Kiss' : 'Hug'}!`, now);
  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level, isSleeping: false,
    lastAffection: event, activityLog: log, lastUpdatedAt: now,
    needs: { ...base.needs, happiness: clampNeed(base.needs.happiness + GAME_CONFIG.couple.affectionHappinessBoost) }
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

