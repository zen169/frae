import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { COUPLE_CONFIG } from '../config/coupleConfig';
import { GAME_CONFIG } from '../config/gameConfig';
import type { GrantedLevelReward } from '../config/levelRewardsConfig';
import { FOOD_ITEMS, SHOP_ITEMS } from '../config/shopConfig';
import { isFirebaseConfigured } from '../lib/firebase';
import { pushRoomState, subscribeToRoom } from '../lib/syncRoom';
import type { ActiveRoom, AffectionType, CouplePlayer, GameState, ShopItem, StickyNoteColor, SyncStatus, TouchPart, WardrobeSlot } from '../types/game';
import {
  applyAffectionAction, applyBathAction, applyBuyAndEquipRoomDecorAction, applyBuyFoodAction, applyClothingShopAction,
  applyFeedFromInventoryAction, applyFinishBathAction, applyMiniGameAction, applyReviveAction, applySetRadioAction,
  applySetRoomDecorSlotAction, applySetWardrobeSlotAction, applySleepAction, applyStartFreshAction,
  applyStickyNoteAction, applyTouchAction, applyUseToiletBoothAction, type RewardResult
} from '../utils/gameActions';
import { computeDecayedNeeds, getXpForNextLevel, loadGameState, mergeGameState, persistGameState } from '../utils/gameStateHelpers';
import { syncSfx } from '../utils/sound';
import { normalizeStreak } from '../utils/streakHelpers';

export { getXpForNextLevel, type RewardResult };
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function useGameState(activePlayer: CouplePlayer | null) {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [pendingLevelRewards, setPendingLevelRewards] = useState<GrantedLevelReward[]>([]);
  const stateRef = useRef<GameState>(state);
  const actor = activePlayer?.name ?? COUPLE_CONFIG.players[0].name;
  const isUnlocked = activePlayer !== null;
  const emitLevelRewards = useCallback((rewards: GrantedLevelReward[]) => {
    if (rewards.length > 0) setPendingLevelRewards((prev) => [...prev, ...rewards]);
  }, []);
  const clearLevelRewards = useCallback(() => setPendingLevelRewards([]), []);

  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), GAME_CONFIG.decayIntervalMs);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isUnlocked || !isFirebaseConfigured) { setSyncStatus('local'); return; }
    return subscribeToRoom((remote) => {
      const cur = stateRef.current;
      const merged = mergeGameState(remote, Date.now(), {
        soundMuted: cur.soundMuted, bgmMuted: cur.bgmMuted, bgmVolume: cur.bgmVolume, sfxVolume: cur.sfxVolume
      });
      stateRef.current = merged; setState(merged); setNowTs(Date.now()); persistGameState(merged);
    }, setSyncStatus);
  }, [isUnlocked]);

  const commit = useCallback((next: GameState, pushRemote = true) => {
    stateRef.current = next; setState(next); setNowTs(next.lastUpdatedAt || Date.now()); persistGameState(next);
    if (pushRemote && isUnlocked && isFirebaseConfigured) void pushRoomState(next);
  }, [isUnlocked]);

  const rewardTouch = useCallback((part: TouchPart): RewardResult => {
    const { next, result } = applyTouchAction(stateRef.current, part, actor, Date.now());
    commit(next); emitLevelRewards(result.gainedRewards); return result;
  }, [actor, commit, emitLevelRewards]);

  const buyFood = useCallback((foodId: string): { quantity: number } | null => {
    const food = FOOD_ITEMS.find((f) => f.id === foodId);
    const res = food ? applyBuyFoodAction(stateRef.current, food, actor, Date.now()) : null;
    if (!res) return null;
    commit(res.next); return { quantity: res.quantity };
  }, [actor, commit]);

  const feedFromInventory = useCallback((foodId: string): RewardResult | null => {
    const food = FOOD_ITEMS.find((f) => f.id === foodId);
    const res = food ? applyFeedFromInventoryAction(stateRef.current, food, actor, Date.now()) : null;
    if (!res) return null;
    commit(res.next); emitLevelRewards(res.result.gainedRewards); return res.result;
  }, [actor, commit, emitLevelRewards]);

  const popBathBubble = useCallback((): RewardResult => {
    const { next, result } = applyBathAction(stateRef.current, actor, Date.now());
    commit(next); emitLevelRewards(result.gainedRewards); return result;
  }, [actor, commit, emitLevelRewards]);
  const toiletBooth = useCallback((): RewardResult => {
    const { next, result } = applyUseToiletBoothAction(stateRef.current, actor, Date.now());
    commit(next); emitLevelRewards(result.gainedRewards); return result;
  }, [actor, commit, emitLevelRewards]);
  const finishBath = useCallback((soapUsed = ''): RewardResult => {
    const { next, result } = applyFinishBathAction(stateRef.current, soapUsed, actor, Date.now());
    commit(next); emitLevelRewards(result.gainedRewards); return result;
  }, [actor, commit, emitLevelRewards]);
  const toggleSleep = useCallback((): boolean => {
    const { next, isSleeping, gainedRewards } = applySleepAction(stateRef.current, actor, Date.now());
    commit(next); emitLevelRewards(gainedRewards); return isSleeping;
  }, [actor, commit, emitLevelRewards]);

  const buyAndEquipRoomDecor = useCallback((room: ActiveRoom, slot: string, itemId: string) => {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return 'insufficient' as const;
    const { next, status } = applyBuyAndEquipRoomDecorAction(stateRef.current, room, slot, item, actor, Date.now());
    if (next) commit(next);
    return status;
  }, [actor, commit]);

  const buyOrEquipItem = useCallback((item: ShopItem) => {
    if (item.category === 'decor' && item.room) return buyAndEquipRoomDecor(item.room, item.slot, item.id);
    const { next, status } = applyClothingShopAction(stateRef.current, item, actor, Date.now());
    if (next) commit(next);
    return status;
  }, [actor, buyAndEquipRoomDecor, commit]);

  const setWardrobeSlot = useCallback((slot: WardrobeSlot, itemId: string | null) => {
    const next = applySetWardrobeSlotAction(stateRef.current, slot, itemId, Date.now());
    if (next) commit(next);
  }, [commit]);
  const setRoomDecorSlot = useCallback((room: ActiveRoom, slot: string, itemId: string | null) => {
    const next = applySetRoomDecorSlotAction(stateRef.current, room, slot, itemId, Date.now());
    if (next) commit(next);
  }, [commit]);
  const finishMiniGame = useCallback((score: number, coins: number, xp: number) => {
    const { next, result } = applyMiniGameAction(stateRef.current, score, coins, xp, actor, Date.now());
    commit(next); emitLevelRewards(result.gainedRewards); return result;
  }, [actor, commit, emitLevelRewards]);
  const updateStickyNote = useCallback((text: string, color: StickyNoteColor) => {
    commit(applyStickyNoteAction(stateRef.current, text, color, actor, Date.now()));
  }, [actor, commit]);
  const sendAffection = useCallback((type: AffectionType) => {
    const { next, result } = applyAffectionAction(stateRef.current, type, actor, Date.now());
    commit(next); return result;
  }, [actor, commit]);
  const reviveStreak = useCallback(() => {
    const res = applyReviveAction(stateRef.current, actor, Date.now());
    if (!res) return null;
    commit(res.next); return { restoredCount: res.restoredCount, revivesLeft: res.revivesLeft };
  }, [actor, commit]);
  const startFreshStreak = useCallback(() => { commit(applyStartFreshAction(stateRef.current, Date.now())); }, [commit]);

  const toggleMute = useCallback(() => {
    const nextMuted = !stateRef.current.soundMuted;
    syncSfx(nextMuted, stateRef.current.sfxVolume);
    commit({ ...stateRef.current, soundMuted: nextMuted }, false);
  }, [commit]);
  const toggleBgmMute = useCallback(() => {
    commit({ ...stateRef.current, bgmMuted: !stateRef.current.bgmMuted }, false);
  }, [commit]);
  const setBgmVolume = useCallback((volume: number) => {
    const v = clamp01(volume);
    commit({ ...stateRef.current, bgmVolume: v, bgmMuted: v <= 0 }, false);
  }, [commit]);
  const setSfxVolume = useCallback((volume: number) => {
    const v = clamp01(volume), nextMuted = v <= 0;
    syncSfx(nextMuted, v);
    commit({ ...stateRef.current, sfxVolume: v, soundMuted: nextMuted }, false);
  }, [commit]);
  const setRadioTrack = useCallback((spotifyUrl: string | null) => {
    commit(applySetRadioAction(stateRef.current, spotifyUrl, actor, Date.now()));
  }, [actor, commit]);

  const displayNeeds = useMemo(() => computeDecayedNeeds(state, nowTs), [state, nowTs]);
  const displayStreak = useMemo(() => normalizeStreak(state.streak, nowTs), [state.streak, nowTs]);
  const xpNeeded = getXpForNextLevel(state.level);
  return {
    state, displayNeeds, displayStreak, syncStatus, xpNeeded, xpProgress: Math.min(1, Math.max(0, state.xp / xpNeeded)),
    pendingLevelRewards, clearLevelRewards,
    rewardTouch, buyFood, feedFromInventory, popBathBubble, useToiletBooth: toiletBooth, finishBath, toggleSleep,
    buyAndEquipRoomDecor, buyOrEquipItem, setWardrobeSlot, setRoomDecorSlot, finishMiniGame,
    updateStickyNote, sendAffection, reviveStreak, startFreshStreak,
    toggleMute, toggleBgmMute, setBgmVolume, setSfxVolume, setRadioTrack
  };
}
