import { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import type { FoodItem, GameState, PetNeeds, RoomSlot, ShopItem, TouchPart, WardrobeSlot } from '../types/game';

export function getXpForNextLevel(level: number): number {
  return GAME_CONFIG.baseXpPerLevel + (level - 1) * GAME_CONFIG.xpStepPerLevel;
}

function clampNeed(val: number): number {
  return Math.max(0, Math.min(100, val));
}

function applyElapsedDecay(state: GameState, now: number): GameState {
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

function applyXpAndLevel(prev: GameState, xpGain: number, coinGain: number) {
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
    coins: prev.coins + coinGain + bonusCoins,
    xp: nextXp,
    level: nextLevel,
    leveledUp,
    newLevel: nextLevel,
    bonusCoins
  };
}

function loadState(): GameState {
  try {
    const raw = window.localStorage.getItem(GAME_CONFIG.storageKey);
    if (!raw) return structuredClone(GAME_CONFIG.startingState);
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = structuredClone(GAME_CONFIG.startingState);
    const merged: GameState = {
      ...base,
      ...parsed,
      needs: { ...base.needs, ...(parsed.needs ?? {}) },
      equippedWardrobe: { ...base.equippedWardrobe, ...(parsed.equippedWardrobe ?? {}) },
      equippedRoom: { ...base.equippedRoom, ...(parsed.equippedRoom ?? {}) },
      streak: { ...base.streak, ...(parsed.streak ?? {}) }
    };
    return applyElapsedDecay(merged, Date.now());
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
  bonusCoins: number;
}

export function useGameState() {
  const [state, setState] = useState<GameState>(() => loadState());
  const stateRef = useRef<GameState>(state);

  useEffect(() => {
    stateRef.current = state;
    persistState(state);
  }, [state]);

  // Gentle real-time decay tick every 30s
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => applyElapsedDecay(prev, Date.now()));
    }, GAME_CONFIG.decayIntervalMs);
    return () => window.clearInterval(id);
  }, []);

  const commit = useCallback((next: GameState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const rewardTouch = useCallback((part: TouchPart): RewardResult => {
    const reward = GAME_CONFIG.touchRewards[part];
    const prev = stateRef.current;
    const prog = applyXpAndLevel(prev, reward.xp, reward.coins);
    commit({
      ...prev,
      coins: prog.coins,
      xp: prog.xp,
      level: prog.level,
      totalTouches: prev.totalTouches + 1,
      lastUpdatedAt: Date.now(),
      needs: { ...prev.needs, happiness: clampNeed(prev.needs.happiness + 2) }
    });
    return { coinsEarned: reward.coins, xpEarned: reward.xp, ...prog };
  }, [commit]);

  const feedPet = useCallback((food: FoodItem): RewardResult | null => {
    const prev = stateRef.current;
    if (prev.coins < food.price) return null;
    const prog = applyXpAndLevel(prev, food.xpReward, food.coinBonus - food.price);
    commit({
      ...prev,
      coins: Math.max(0, prog.coins),
      xp: prog.xp,
      level: prog.level,
      isSleeping: false,
      lastUpdatedAt: Date.now(),
      needs: {
        ...prev.needs,
        hunger: clampNeed(prev.needs.hunger + food.hungerRestore),
        happiness: clampNeed(prev.needs.happiness + food.happinessRestore)
      }
    });
    return { coinsEarned: food.coinBonus, xpEarned: food.xpReward, ...prog };
  }, [commit]);

  const popBathBubble = useCallback((): RewardResult => {
    const prev = stateRef.current;
    const r = GAME_CONFIG.bathBubbleReward;
    const prog = applyXpAndLevel(prev, r.xp, r.coins);
    commit({
      ...prev,
      coins: prog.coins,
      xp: prog.xp,
      level: prog.level,
      lastUpdatedAt: Date.now(),
      needs: {
        ...prev.needs,
        hygiene: clampNeed(prev.needs.hygiene + r.hygiene),
        happiness: clampNeed(prev.needs.happiness + r.happiness)
      }
    });
    return { coinsEarned: r.coins, xpEarned: r.xp, ...prog };
  }, [commit]);

  const toggleSleep = useCallback((): boolean => {
    const prev = stateRef.current;
    const nextSleeping = !prev.isSleeping;
    commit({ ...applyElapsedDecay(prev, Date.now()), isSleeping: nextSleeping });
    return nextSleeping;
  }, [commit]);

  const buyOrEquipItem = useCallback((item: ShopItem): 'bought' | 'equipped' | 'unequipped' | 'insufficient' => {
    const prev = stateRef.current;
    const owned = prev.ownedItems.includes(item.id);
    if (!owned) {
      if (prev.coins < item.price) return 'insufficient';
      const next: GameState = {
        ...prev,
        coins: prev.coins - item.price,
        ownedItems: [...prev.ownedItems, item.id],
        equippedWardrobe: item.category === 'wardrobe'
          ? { ...prev.equippedWardrobe, [item.slot as WardrobeSlot]: item.id }
          : prev.equippedWardrobe,
        equippedRoom: item.category === 'room'
          ? { ...prev.equippedRoom, [item.slot as RoomSlot]: item.id }
          : prev.equippedRoom
      };
      commit(next);
      return 'bought';
    }
    if (item.category === 'wardrobe') {
      const slot = item.slot as WardrobeSlot;
      const isEq = prev.equippedWardrobe[slot] === item.id;
      commit({ ...prev, equippedWardrobe: { ...prev.equippedWardrobe, [slot]: isEq ? null : item.id } });
      return isEq ? 'unequipped' : 'equipped';
    }
    const slot = item.slot as RoomSlot;
    const isEq = prev.equippedRoom[slot] === item.id;
    commit({ ...prev, equippedRoom: { ...prev.equippedRoom, [slot]: isEq ? null : item.id } });
    return isEq ? 'unequipped' : 'equipped';
  }, [commit]);

  const toggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, soundMuted: !prev.soundMuted }));
  }, []);

  const xpNeeded = getXpForNextLevel(state.level);
  const xpProgress = Math.min(1, Math.max(0, state.xp / xpNeeded));

  return {
    state, xpNeeded, xpProgress,
    rewardTouch, feedPet, popBathBubble, toggleSleep, buyOrEquipItem, toggleMute
  };
}
