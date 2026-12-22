import { GAME_CONFIG } from '../config/gameConfig';
import type { GameState, PetNeeds } from '../types/game';

/** Calculate XP threshold needed to advance from the given level. */
export function getXpForNextLevel(level: number): number {
  return GAME_CONFIG.baseXpPerLevel + (level - 1) * GAME_CONFIG.xpStepPerLevel;
}

export function clampNeed(val: number): number {
  return Math.max(0, Math.min(100, val));
}

export function applyElapsedDecay(state: GameState, now: number): GameState {
  const elapsedMin = Math.max(0, (now - (state.lastUpdatedAt || now)) / 60_000);
  if (elapsedMin < 0.05) return state;

  const mult = state.isSleeping ? GAME_CONFIG.sleepDecayMultiplier : 1;
  const d = GAME_CONFIG.decayPerMinute;
  const needs: PetNeeds = {
    hunger: clampNeed(state.needs.hunger - d.hunger * mult * elapsedMin),
    happiness: clampNeed(state.needs.happiness - d.happiness * mult * elapsedMin),
    hygiene: clampNeed(state.needs.hygiene - d.hygiene * mult * elapsedMin),
    energy: state.isSleeping
      ? clampNeed(state.needs.energy + GAME_CONFIG.sleepEnergyPerMinute * elapsedMin)
      : clampNeed(state.needs.energy - d.energy * elapsedMin)
  };
  return { ...state, needs, lastUpdatedAt: now };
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

/**
 * Persistence adapter boundary.
 * Step 4 swaps loadState/persistState here for Firebase live sync without changing UI hooks.
 */
export function loadGameState(): GameState {
  try {
    const raw = window.localStorage.getItem(GAME_CONFIG.storageKey);
    if (!raw) return structuredClone(GAME_CONFIG.startingState);
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = structuredClone(GAME_CONFIG.startingState);
    const merged: GameState = {
      ...base,
      ...parsed,
      version: GAME_CONFIG.stateVersion,
      needs: { ...base.needs, ...(parsed.needs ?? {}) },
      equippedWardrobe: { ...base.equippedWardrobe, ...(parsed.equippedWardrobe ?? {}) },
      equippedRoom: { ...base.equippedRoom, ...(parsed.equippedRoom ?? {}) },
      stickyNote: { ...base.stickyNote, ...(parsed.stickyNote ?? {}) },
      lastAffection: parsed.lastAffection ?? null,
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      streak: { ...base.streak, ...(parsed.streak ?? {}) }
    };
    return applyElapsedDecay(merged, Date.now());
  } catch {
    return structuredClone(GAME_CONFIG.startingState);
  }
}

export function persistGameState(state: GameState): void {
  try {
    window.localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures gracefully.
  }
}

