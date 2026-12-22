import { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import type { GameState, TouchPart } from '../types/game';

/** Calculate XP threshold needed to level up from the given level. */
export function getXpForNextLevel(level: number): number {
  return GAME_CONFIG.baseXpPerLevel + (level - 1) * GAME_CONFIG.xpStepPerLevel;
}

/**
 * Persistence adapter boundary.
 * Step 4 swaps loadState/persistState here for Firebase live sync without changing UI hooks.
 */
function loadState(): GameState {
  try {
    const raw = window.localStorage.getItem(GAME_CONFIG.storageKey);
    if (!raw) return structuredClone(GAME_CONFIG.startingState);
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return {
      ...structuredClone(GAME_CONFIG.startingState),
      ...parsed,
      needs: { ...GAME_CONFIG.startingState.needs, ...(parsed.needs ?? {}) },
      streak: { ...GAME_CONFIG.startingState.streak, ...(parsed.streak ?? {}) }
    };
  } catch {
    return structuredClone(GAME_CONFIG.startingState);
  }
}

function persistState(state: GameState): void {
  try {
    window.localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures gracefully.
  }
}

export interface RewardResult {
  coinsEarned: number;
  xpEarned: number;
  leveledUp: boolean;
  newLevel: number;
}

export function useGameState() {
  const [state, setState] = useState<GameState>(() => loadState());
  const stateRef = useRef<GameState>(state);

  useEffect(() => {
    stateRef.current = state;
    persistState(state);
  }, [state]);

  const rewardTouch = useCallback((part: TouchPart): RewardResult => {
    const reward = GAME_CONFIG.touchRewards[part];
    const prev = stateRef.current;
    let nextXp = prev.xp + reward.xp;
    let nextLevel = prev.level;
    let leveledUp = false;
    let needed = getXpForNextLevel(nextLevel);
    while (nextXp >= needed) {
      nextXp -= needed;
      nextLevel += 1;
      leveledUp = true;
      needed = getXpForNextLevel(nextLevel);
    }

    const nextState: GameState = {
      ...prev,
      coins: prev.coins + reward.coins,
      xp: nextXp,
      level: nextLevel,
      totalTouches: prev.totalTouches + 1,
      needs: { ...prev.needs, happiness: Math.min(100, prev.needs.happiness + 2) }
    };
    stateRef.current = nextState;
    setState(nextState);

    return { coinsEarned: reward.coins, xpEarned: reward.xp, leveledUp, newLevel: nextLevel };
  }, []);

  const toggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, soundMuted: !prev.soundMuted }));
  }, []);

  const xpNeeded = getXpForNextLevel(state.level);
  const xpProgress = Math.min(1, Math.max(0, state.xp / xpNeeded));

  return { state, xpNeeded, xpProgress, rewardTouch, toggleMute };
}
