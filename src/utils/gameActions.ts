import { getArcadeGame } from '../config/arcadeConfig';
import { GAME_CONFIG, xpFromStatGain } from '../config/gameConfig';
import type { AffectionEvent, AffectionType, ArcadeGameId, FoodItem, GameState, MultiplayerSession, StickyNoteColor, TouchPart } from '../types/game';
import { appendActivity, applyElapsedDecay, applyElapsedDecayWithRewards, applyXpAndLevel, clampNeed, computeCompositeHygiene } from './gameStateHelpers';
import { dismissBrokenStreak, recordStreakAction, reviveBrokenStreak } from './streakHelpers';

export {
  applyBuyAndEquipRoomDecorAction, applyClothingShopAction,
  applySetRoomDecorSlotAction, applySetWardrobeSlotAction
} from './decorActions';
export { applyClaimLevelRewardAction, type ClaimLevelRewardResult } from './levelClaimAction';

export interface RewardResult {
  coinsEarned: number; xpEarned: number; leveledUp: boolean; newLevel: number;
  streakCompleted?: boolean; streakCount?: number;
}

const TOUCH_LABELS: Record<TouchPart, { iconPath: string; verb: string }> = {
  head: { iconPath: '/assets/icons/heart.svg', verb: 'gave Freya head pats' },
  nose: { iconPath: '/assets/icons/paw.svg', verb: 'booped Freya\u2019s nose' },
  body: { iconPath: '/assets/icons/sparkle.svg', verb: 'tickled Freya\u2019s tummy' },
  paw: { iconPath: '/assets/icons/paw.svg', verb: 'gave Freya a high paw' }
};

export function applyTouchAction(prev: GameState, part: TouchPart, actor: string, now: number) {
  const { state: base, leveledUp: sl } = applyElapsedDecayWithRewards(prev, now);
  const happiness = clampNeed(base.needs.happiness + GAME_CONFIG.touchHappinessBoost);
  const xpEarned = xpFromStatGain(Math.max(0, happiness - base.needs.happiness), GAME_CONFIG.xpPerStatPoint.happiness);
  const prog = applyXpAndLevel(base, xpEarned, 0);
  const { streak, completedToday } = recordStreakAction(base.streak, 'pet', now);
  let log = appendActivity(base.activityLog, 'pet', actor, TOUCH_LABELS[part].iconPath, TOUCH_LABELS[part].verb, now);
  if (completedToday) log = appendActivity(log, 'streak_complete', actor, '/assets/icons/streak_flame.svg', `Daily streak hit ${streak.count} days!`, now);
  const next: GameState = { ...base, coins: prog.coins, xp: prog.xp, level: prog.level, streak, activityLog: log, totalTouches: base.totalTouches + 1, lastUpdatedAt: now, needs: { ...base.needs, happiness } };
  return { next, result: { coinsEarned: 0, xpEarned, leveledUp: sl || prog.leveledUp, newLevel: prog.newLevel, streakCompleted: completedToday, streakCount: streak.count } };
}

export function applyBuyFoodAction(prev: GameState, food: FoodItem, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  if (base.coins < food.price) return null;
  const qty = (base.foodInventory[food.id] ?? 0) + 1;
  const log = appendActivity(base.activityLog, 'shop', actor, food.iconPath, `bought ${food.name} (x${qty})`, now);
  return { next: { ...base, coins: base.coins - food.price, foodInventory: { ...base.foodInventory, [food.id]: qty }, activityLog: log, lastUpdatedAt: now }, quantity: qty };
}

export function applyFeedFromInventoryAction(prev: GameState, food: FoodItem, actor: string, now: number) {
  const { state: base, leveledUp: sl } = applyElapsedDecayWithRewards(prev, now);
  const count = base.foodInventory[food.id] ?? 0;
  if (count <= 0) return null;
  const hunger = clampNeed(base.needs.hunger + food.hungerRestore);
  const xpEarned = xpFromStatGain(Math.max(0, hunger - base.needs.hunger), GAME_CONFIG.xpPerStatPoint.hunger);
  const prog = applyXpAndLevel(base, xpEarned, 0);
  const { streak, completedToday } = recordStreakAction(base.streak, 'feed', now);
  let log = appendActivity(base.activityLog, 'feed', actor, food.iconPath, `fed Freya ${food.name}`, now);
  if (completedToday) log = appendActivity(log, 'streak_complete', actor, '/assets/icons/streak_flame.svg', `Daily streak hit ${streak.count} days!`, now);
  const next: GameState = { ...base, coins: prog.coins, xp: prog.xp, level: prog.level, streak, activityLog: log, isSleeping: false, lastUpdatedAt: now, foodInventory: { ...base.foodInventory, [food.id]: count - 1 }, needs: { ...base.needs, hunger } };
  return { next, result: { coinsEarned: 0, xpEarned, leveledUp: sl || prog.leveledUp, newLevel: prog.newLevel, streakCompleted: completedToday, streakCount: streak.count } };
}

export function applyBathAction(prev: GameState, actor: string, now: number) {
  const { state: base, leveledUp: sl } = applyElapsedDecayWithRewards(prev, now);
  const cleanliness = clampNeed(base.needs.cleanliness + GAME_CONFIG.bathBubbleReward.hygiene);
  const xpEarned = xpFromStatGain(Math.max(0, cleanliness - base.needs.cleanliness), GAME_CONFIG.xpPerStatPoint.cleanliness);
  const prog = applyXpAndLevel(base, xpEarned, 0);
  const last = base.activityLog[0];
  const recentBath = last && last.kind === 'bath' && last.actor === actor && now - last.createdAt < 30_000;
  const log = recentBath ? base.activityLog : appendActivity(base.activityLog, 'bath', actor, 'lucide:droplets', 'gave Freya a bubbly bath!', now);
  const next: GameState = { ...base, coins: prog.coins, xp: prog.xp, level: prog.level, activityLog: log, lastUpdatedAt: now, needs: { ...base.needs, cleanliness, hygiene: computeCompositeHygiene(cleanliness, base.needs.bladder) } };
  return { next, result: { coinsEarned: 0, xpEarned, leveledUp: sl || prog.leveledUp, newLevel: prog.newLevel } };
}

export function applyUseToiletBoothAction(prev: GameState, actor: string, now: number) {
  const { state: base, leveledUp: sl } = applyElapsedDecayWithRewards(prev, now);
  const bladder = 100;
  const xpEarned = xpFromStatGain(Math.max(0, bladder - base.needs.bladder), GAME_CONFIG.xpPerStatPoint.bladder);
  const prog = applyXpAndLevel(base, xpEarned, 0);
  const log = appendActivity(base.activityLog, 'potty', actor, 'lucide:droplets', 'helped Freya use the potty!', now);
  const next: GameState = { ...base, coins: prog.coins, xp: prog.xp, level: prog.level, activityLog: log, isSleeping: false, lastUpdatedAt: now, needs: { ...base.needs, bladder, hygiene: computeCompositeHygiene(base.needs.cleanliness, bladder) } };
  return { next, result: { coinsEarned: 0, xpEarned, leveledUp: sl || prog.leveledUp, newLevel: prog.newLevel } };
}

export function applyFinishBathAction(prev: GameState, soapUsed: string, actor: string, now: number) {
  const { state: base, leveledUp: sl } = applyElapsedDecayWithRewards(prev, now);
  const cleanliness = 100;
  const xpEarned = xpFromStatGain(Math.max(0, cleanliness - base.needs.cleanliness), GAME_CONFIG.xpPerStatPoint.cleanliness);
  const prog = applyXpAndLevel(base, xpEarned, 0);
  const label = soapUsed ? `bathed Freya with ${soapUsed}!` : 'gave Freya a sparkling bath!';
  const log = appendActivity(base.activityLog, 'bath', actor, 'lucide:bath', label, now);
  const next: GameState = { ...base, coins: prog.coins, xp: prog.xp, level: prog.level, activityLog: log, isSleeping: false, lastUpdatedAt: now, needs: { ...base.needs, cleanliness, hygiene: computeCompositeHygiene(cleanliness, base.needs.bladder) } };
  return { next, result: { coinsEarned: 0, xpEarned, leveledUp: sl || prog.leveledUp, newLevel: prog.newLevel } };
}

export function applySleepAction(prev: GameState, actor: string, now: number) {
  const { state: base } = applyElapsedDecayWithRewards(prev, now);
  const isSleeping = !base.isSleeping;
  const log = appendActivity(base.activityLog, isSleeping ? 'sleep' : 'wake', actor, isSleeping ? '/assets/icons/sleep_zzz.svg' : 'lucide:sun', isSleeping ? 'tucked Freya into bed' : 'woke Freya up', now);
  return { next: { ...base, isSleeping, activityLog: log, lastUpdatedAt: now }, isSleeping };
}

export interface ArcadeRewardInput {
  gameId: ArcadeGameId;
  /** Best score for solo games, or `1` to increment human win counter for 2-player games. */
  scoreOrWins: number;
  coinsEarned?: number;
  happinessGain?: number;
  activityMessage?: string;
  /** When finalizing a live multiplayer match, atomically marks `rewardClaimed: true`. */
  multiplayerSession?: MultiplayerSession;
  isBot?: boolean;
}

/** Generalized arcade reward action (enforces `coins: 0` on all 2-player games, even vs Bot). */
export function applyArcadeGameAction(prev: GameState, input: ArcadeRewardInput, actor: string, now: number) {
  const { state: base, leveledUp: sl } = applyElapsedDecayWithRewards(prev, now);
  const cfg = getArcadeGame(input.gameId);
  const isMultiplayer = cfg.category === 'multiplayer';
  const coinsEarned = isMultiplayer ? 0 : Math.max(0, Math.floor(input.coinsEarned ?? cfg.rewards.coins));
  const rawHappy = input.happinessGain ?? cfg.rewards.happiness;
  const happiness = clampNeed(base.needs.happiness + rawHappy);
  const happinessGained = Math.max(0, Math.round(happiness - base.needs.happiness));
  const xpEarned = xpFromStatGain(Math.max(0, happiness - base.needs.happiness), GAME_CONFIG.xpPerStatPoint.happiness);
  const prog = applyXpAndLevel(base, xpEarned, coinsEarned);

  const prevScore = base.arcadeHighScores[input.gameId] ?? 0;
  const nextScore = isMultiplayer ? prevScore + Math.max(0, Math.floor(input.scoreOrWins)) : Math.max(prevScore, Math.floor(input.scoreOrWins));
  const isNewBest = !isMultiplayer && input.scoreOrWins > prevScore;
  const arcadeHighScores = { ...base.arcadeHighScores, [input.gameId]: nextScore };

  let log = base.activityLog;
  if (input.activityMessage) log = appendActivity(log, 'arcade', actor, 'lucide:gamepad', input.activityMessage, now);
  else if (isNewBest) log = appendActivity(log, 'arcade', actor, '/assets/icons/trophy.svg', `new best in ${cfg.title}: ${input.scoreOrWins} pts!`, now);

  const activeMultiplayer = input.multiplayerSession && !input.isBot
    ? { ...input.multiplayerSession, rewardClaimed: true, updatedAt: now, extra: { ...input.multiplayerSession.extra, xpEarned, happinessGained } }
    : base.activeMultiplayer;

  const next: GameState = {
    ...base, coins: prog.coins, xp: prog.xp, level: prog.level,
    arcadeHighScores, activeMultiplayer, activityLog: log, lastUpdatedAt: now,
    needs: { ...base.needs, happiness }
  };
  return { next, result: { coinsEarned, xpEarned, happinessGained, isNewBest, leveledUp: sl || prog.leveledUp, newLevel: prog.newLevel } };
}

export function applyStickyNoteAction(prev: GameState, text: string, color: StickyNoteColor, actor: string, now: number): GameState {
  const base = applyElapsedDecay(prev, now);
  const log = appendActivity(base.activityLog, 'note', actor, 'lucide:note', 'pinned a new love note', now);
  return { ...base, activityLog: log, lastUpdatedAt: now, stickyNote: { text: text.trim().slice(0, GAME_CONFIG.couple.stickyNoteMaxLength), author: actor, color, updatedAt: now } };
}

export function applyAffectionAction(prev: GameState, type: AffectionType, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const meta = GAME_CONFIG.affectionMeta[type];
  const event: AffectionEvent = { id: `${now}-${Math.random().toString(36).slice(2, 6)}`, type, from: actor, sentAt: now };
  const log = appendActivity(base.activityLog, 'affection', actor, meta.iconPath, `sent a ${type === 'kiss' ? 'Kiss' : 'Hug'}!`, now);
  return { next: { ...base, isSleeping: false, lastAffection: event, activityLog: log, lastUpdatedAt: now }, result: { coinsEarned: 0, xpEarned: 0, leveledUp: false, newLevel: base.level, event } };
}

export function applyReviveAction(prev: GameState, actor: string, now: number) {
  const base = applyElapsedDecay(prev, now);
  const res = reviveBrokenStreak(base.streak, now);
  if (!res) return null;
  const log = appendActivity(base.activityLog, 'streak_revive', actor, '/assets/icons/streak_flame.svg', `revived the ${res.restoredCount}-day streak (${res.streak.revivesLeft} left)`, now);
  return { next: { ...base, streak: res.streak, activityLog: log, lastUpdatedAt: now }, restoredCount: res.restoredCount, revivesLeft: res.streak.revivesLeft };
}

export function applyStartFreshAction(prev: GameState, now: number): GameState {
  const base = applyElapsedDecay(prev, now);
  return { ...base, streak: dismissBrokenStreak(base.streak, now), lastUpdatedAt: now };
}

export function applySetRadioAction(prev: GameState, spotifyUrl: string | null, actor: string, now: number): GameState {
  const base = applyElapsedDecay(prev, now);
  const msg = spotifyUrl ? 'put a Spotify track on the radio' : 'switched back to cozy game music';
  const log = appendActivity(base.activityLog, 'radio', actor, spotifyUrl ? 'lucide:radio' : 'lucide:music', msg, now);
  return { ...base, radioSpotifyUrl: spotifyUrl, radioUpdatedBy: spotifyUrl ? actor : null, activityLog: log, lastUpdatedAt: now };
}
