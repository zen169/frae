import { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { MINIGAME_CONFIG } from '../config/minigameConfig';
import type {
  AffectionEvent, AffectionType, FoodItem, GameState,
  RoomSlot, ShopItem, StickyNoteColor, TouchPart, WardrobeSlot
} from '../types/game';
import {
  applyElapsedDecay, applyXpAndLevel, clampNeed,
  getXpForNextLevel, loadGameState, persistGameState
} from '../utils/gameStateHelpers';

export { getXpForNextLevel };

export interface RewardResult {
  coinsEarned: number;
  xpEarned: number;
  leveledUp: boolean;
  newLevel: number;
  bonusCoins: number;
}

export function useGameState() {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const stateRef = useRef<GameState>(state);

  useEffect(() => {
    stateRef.current = state;
    persistGameState(state);
  }, [state]);

  useEffect(() => {
    const id = window.setInterval(() => setState((p) => applyElapsedDecay(p, Date.now())), GAME_CONFIG.decayIntervalMs);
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
      ...prev, ...prog, totalTouches: prev.totalTouches + 1, lastUpdatedAt: Date.now(),
      needs: { ...prev.needs, happiness: clampNeed(prev.needs.happiness + 2) }
    });
    return { coinsEarned: reward.coins, xpEarned: reward.xp, ...prog };
  }, [commit]);

  const feedPet = useCallback((food: FoodItem): RewardResult | null => {
    const prev = stateRef.current;
    if (prev.coins < food.price) return null;
    const prog = applyXpAndLevel(prev, food.xpReward, food.coinBonus - food.price);
    commit({
      ...prev, coins: prog.coins, xp: prog.xp, level: prog.level, isSleeping: false, lastUpdatedAt: Date.now(),
      needs: { ...prev.needs, hunger: clampNeed(prev.needs.hunger + food.hungerRestore), happiness: clampNeed(prev.needs.happiness + food.happinessRestore) }
    });
    return { coinsEarned: food.coinBonus, xpEarned: food.xpReward, ...prog };
  }, [commit]);

  const popBathBubble = useCallback((): RewardResult => {
    const prev = stateRef.current;
    const r = GAME_CONFIG.bathBubbleReward;
    const prog = applyXpAndLevel(prev, r.xp, r.coins);
    commit({
      ...prev, coins: prog.coins, xp: prog.xp, level: prog.level, lastUpdatedAt: Date.now(),
      needs: { ...prev.needs, hygiene: clampNeed(prev.needs.hygiene + r.hygiene), happiness: clampNeed(prev.needs.happiness + r.happiness) }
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
    const isWardrobe = item.category === 'wardrobe';
    if (!prev.ownedItems.includes(item.id)) {
      if (prev.coins < item.price) return 'insufficient';
      commit({
        ...prev, coins: prev.coins - item.price, ownedItems: [...prev.ownedItems, item.id],
        equippedWardrobe: isWardrobe ? { ...prev.equippedWardrobe, [item.slot as WardrobeSlot]: item.id } : prev.equippedWardrobe,
        equippedRoom: !isWardrobe ? { ...prev.equippedRoom, [item.slot as RoomSlot]: item.id } : prev.equippedRoom
      });
      return 'bought';
    }
    if (isWardrobe) {
      const slot = item.slot as WardrobeSlot;
      const eq = prev.equippedWardrobe[slot] === item.id;
      commit({ ...prev, equippedWardrobe: { ...prev.equippedWardrobe, [slot]: eq ? null : item.id } });
      return eq ? 'unequipped' : 'equipped';
    }
    const slot = item.slot as RoomSlot;
    const eq = prev.equippedRoom[slot] === item.id;
    commit({ ...prev, equippedRoom: { ...prev.equippedRoom, [slot]: eq ? null : item.id } });
    return eq ? 'unequipped' : 'equipped';
  }, [commit]);

  const finishMiniGame = useCallback((score: number, coinsEarned: number, xpEarned: number): RewardResult & { isNewBest: boolean } => {
    const prev = stateRef.current;
    const isNewBest = score > prev.highScore;
    const prog = applyXpAndLevel(prev, xpEarned, coinsEarned);
    commit({
      ...prev, coins: prog.coins, xp: prog.xp, level: prog.level,
      highScore: Math.max(prev.highScore, score), lastUpdatedAt: Date.now(),
      needs: { ...prev.needs, happiness: clampNeed(prev.needs.happiness + MINIGAME_CONFIG.happinessBoost) }
    });
    return { coinsEarned, xpEarned, isNewBest, ...prog };
  }, [commit]);

  const updateStickyNote = useCallback((text: string, color: StickyNoteColor) => {
    const prev = stateRef.current;
    const trimmed = text.trim().slice(0, GAME_CONFIG.couple.stickyNoteMaxLength);
    commit({ ...prev, stickyNote: { text: trimmed, author: GAME_CONFIG.couple.defaultAuthor, color, updatedAt: Date.now() } });
  }, [commit]);

  const sendAffection = useCallback((type: AffectionType): RewardResult & { event: AffectionEvent } => {
    const prev = stateRef.current;
    const event: AffectionEvent = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, type, from: GAME_CONFIG.couple.defaultAuthor, sentAt: Date.now() };
    const prog = applyXpAndLevel(prev, GAME_CONFIG.couple.affectionXpReward, 0);
    commit({
      ...prev, coins: prog.coins, xp: prog.xp, level: prog.level, isSleeping: false,
      lastAffection: event, lastUpdatedAt: Date.now(),
      needs: { ...prev.needs, happiness: clampNeed(prev.needs.happiness + GAME_CONFIG.couple.affectionHappinessBoost) }
    });
    return { coinsEarned: 0, xpEarned: GAME_CONFIG.couple.affectionXpReward, event, ...prog };
  }, [commit]);

  const toggleMute = useCallback(() => setState((p) => ({ ...p, soundMuted: !p.soundMuted })), []);

  const xpNeeded = getXpForNextLevel(state.level);
  return {
    state, xpNeeded, xpProgress: Math.min(1, Math.max(0, state.xp / xpNeeded)),
    rewardTouch, feedPet, popBathBubble, toggleSleep, buyOrEquipItem,
    finishMiniGame, updateStickyNote, sendAffection, toggleMute
  };
}
