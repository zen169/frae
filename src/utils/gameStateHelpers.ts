import { COUPLE_CONFIG } from '../config/coupleConfig';
import { GAME_CONFIG } from '../config/gameConfig';
import type { ActivityItem, ActivityKind, GameState, PetNeeds } from '../types/game';
import { normalizeStreak } from './streakHelpers';

/** Calculate XP threshold needed to advance from the given level. */
export function getXpForNextLevel(level: number): number {
  return GAME_CONFIG.baseXpPerLevel + (level - 1) * GAME_CONFIG.xpStepPerLevel;
}

export function clampNeed(val: number): number {
  return Math.max(0, Math.min(100, val));
}

/** Compute live decayed needs purely from `lastUpdatedAt` without mutating or writing state. */
export function computeDecayedNeeds(state: GameState, now: number): PetNeeds {
  const elapsedMin = Math.max(0, (now - (state.lastUpdatedAt || now)) / 60_000);
  if (elapsedMin < 0.05) return state.needs;

  const mult = state.isSleeping ? GAME_CONFIG.sleepDecayMultiplier : 1;
  const d = GAME_CONFIG.decayPerMinute;
  return {
    hunger: clampNeed(state.needs.hunger - d.hunger * mult * elapsedMin),
    happiness: clampNeed(state.needs.happiness - d.happiness * mult * elapsedMin),
    hygiene: clampNeed(state.needs.hygiene - d.hygiene * mult * elapsedMin),
    energy: state.isSleeping
      ? clampNeed(state.needs.energy + GAME_CONFIG.sleepEnergyPerMinute * elapsedMin)
      : clampNeed(state.needs.energy - d.energy * elapsedMin)
  };
}

export function applyElapsedDecay(state: GameState, now: number): GameState {
  const elapsedMin = Math.max(0, (now - (state.lastUpdatedAt || now)) / 60_000);
  if (elapsedMin < 0.05) return state;
  return { ...state, needs: computeDecayedNeeds(state, now), lastUpdatedAt: now };
}

export function applyXpAndLevel(prev: GameState, xpGain: number, coinGain: number) {
  let nextXp = prev.xp + xpGain;
  let nextLevel = prev.level;
  let leveledUp = false;
  let bonusCoins = 0;
  let needed = getXpForNextLevel(nextLevel);
  while (nextXp >= needed) {
    nextXp -= needed;
    nextLevel += 1;
    leveledUp = true;
    bonusCoins += GAME_CONFIG.levelUpCoinBonus;
    needed = getXpForNextLevel(nextLevel);
  }
  return {
    coins: Math.max(0, prev.coins + coinGain + bonusCoins),
    xp: nextXp,
    level: nextLevel,
    leveledUp,
    newLevel: nextLevel,
    bonusCoins
  };
}

/** Prepend a shared activity item capped at `COUPLE_CONFIG.maxActivityLog`. */
export function appendActivity(
  log: ActivityItem[],
  kind: ActivityKind,
  actor: string,
  emoji: string,
  message: string,
  now: number = Date.now()
): ActivityItem[] {
  const entry: ActivityItem = {
    id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
    kind,
    actor,
    emoji,
    message,
    createdAt: now
  };
  return [entry, ...log].slice(0, COUPLE_CONFIG.maxActivityLog);
}

/** Merge a partial persisted/remote document safely onto defaults without writing anything. */
export function mergeGameState(
  parsed: Partial<GameState> | null | undefined,
  now: number = Date.now(),
  localSoundMuted?: boolean
): GameState {
  const base = structuredClone(GAME_CONFIG.startingState);
  const src = parsed ?? {};
  return {
    ...base,
    ...src,
    version: GAME_CONFIG.stateVersion,
    needs: { ...base.needs, ...(src.needs ?? {}) },
    equippedWardrobe: { ...base.equippedWardrobe, ...(src.equippedWardrobe ?? {}) },
    equippedRoom: { ...base.equippedRoom, ...(src.equippedRoom ?? {}) },
    stickyNote: { ...base.stickyNote, ...(src.stickyNote ?? {}) },
    lastAffection: src.lastAffection ?? null,
    highScore: typeof src.highScore === 'number' ? src.highScore : 0,
    streak: normalizeStreak(src.streak, now),
    activityLog: Array.isArray(src.activityLog)
      ? src.activityLog.slice(0, COUPLE_CONFIG.maxActivityLog)
      : [],
    soundMuted: localSoundMuted ?? Boolean(src.soundMuted)
  };
}

export function loadGameState(): GameState {
  try {
    const raw = window.localStorage.getItem(GAME_CONFIG.storageKey);
    if (!raw) return mergeGameState(null, Date.now());
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return mergeGameState(parsed, Date.now());
  } catch {
    return mergeGameState(null, Date.now());
  }
}

export function persistGameState(state: GameState): void {
  try {
    window.localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures gracefully.
  }
}
