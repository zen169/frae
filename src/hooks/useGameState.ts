import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { COUPLE_CONFIG } from '../config/coupleConfig';
import { GAME_CONFIG } from '../config/gameConfig';
import { getUnclaimedRewardCount } from '../config/levelRewardsConfig';
import { FOOD_ITEMS, SHOP_ITEMS } from '../config/shopConfig';
import { isFirebaseConfigured } from '../lib/firebase';
import { pushRoomPatch, pushRoomState, subscribeToRoom } from '../lib/syncRoom';
import type { ActiveRoom, AffectionType, CouplePlayer, GameState, MultiplayerSession, ShopItem, StickyNoteColor, SyncStatus, TouchPart, WardrobeSlot } from '../types/game';
import {
  applyAffectionAction, applyArcadeGameAction, applyBathAction, applyBuyAndEquipRoomDecorAction, applyBuyFoodAction, applyClaimLevelRewardAction,
  applyClothingShopAction, applyFeedFromInventoryAction, applyFinishBathAction, applyReviveAction,
  applySetRadioAction, applySetRoomDecorSlotAction, applySetWardrobeSlotAction, applySleepAction, applyStartFreshAction,
  applyStickyNoteAction, applyTouchAction, applyUseToiletBoothAction,
  type ArcadeRewardInput, type ClaimLevelRewardResult, type RewardResult
} from '../utils/gameActions';
import { computeDecayedNeeds, getXpForNextLevel, loadGameState, mergeGameState, persistGameState } from '../utils/gameStateHelpers';
import { syncSfx } from '../utils/sound';
import { normalizeStreak } from '../utils/streakHelpers';

export { getXpForNextLevel, type ClaimLevelRewardResult, type RewardResult };
export interface LevelUpEvent { id: number; fromLevel: number; toLevel: number; fromXpProgress: number; }
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function useGameState(activePlayer: CouplePlayer | null) {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEvent | null>(null);
  const stateRef = useRef<GameState>(state);
  const levelUpIdRef = useRef(0);
  const actor = activePlayer?.name ?? COUPLE_CONFIG.players[0].name;
  const isUnlocked = activePlayer !== null;
  const clearLevelUpEvent = useCallback(() => setLevelUpEvent(null), []);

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
    const prev = stateRef.current;
    if (pushRemote && next.level > prev.level) {
      levelUpIdRef.current += 1;
      const fromNeeded = getXpForNextLevel(prev.level);
      setLevelUpEvent({ id: levelUpIdRef.current, fromLevel: prev.level, toLevel: next.level, fromXpProgress: clamp01(prev.xp / fromNeeded) });
    }
    stateRef.current = next; setState(next); setNowTs(next.lastUpdatedAt || Date.now()); persistGameState(next);
    if (pushRemote && isUnlocked && isFirebaseConfigured) void pushRoomState(next);
  }, [isUnlocked]);

  const rewardTouch = useCallback((part: TouchPart): RewardResult => {
    const { next, result } = applyTouchAction(stateRef.current, part, actor, Date.now());
    commit(next); return result;
  }, [actor, commit]);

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
    commit(res.next); return res.result;
  }, [actor, commit]);

  const popBathBubble = useCallback((): RewardResult => {
    const { next, result } = applyBathAction(stateRef.current, actor, Date.now());
    commit(next); return result;
  }, [actor, commit]);
  const toiletBooth = useCallback((): RewardResult => {
    const { next, result } = applyUseToiletBoothAction(stateRef.current, actor, Date.now());
    commit(next); return result;
  }, [actor, commit]);
  const finishBath = useCallback((soapUsed = ''): RewardResult => {
    const { next, result } = applyFinishBathAction(stateRef.current, soapUsed, actor, Date.now());
    commit(next); return result;
  }, [actor, commit]);
  const toggleSleep = useCallback((): boolean => {
    const { next, isSleeping } = applySleepAction(stateRef.current, actor, Date.now());
    commit(next); return isSleeping;
  }, [actor, commit]);

  const claimLevelReward = useCallback((targetLevel: number): ClaimLevelRewardResult | null => {
    const res = applyClaimLevelRewardAction(stateRef.current, targetLevel, actor, Date.now());
    if (!res) return null;
    commit(res.next); return res.result;
  }, [actor, commit]);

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
    const next = applySetWardrobeSlotAction(stateRef.current, slot, itemId, Date.now()); if (next) commit(next);
  }, [commit]);
  const setRoomDecorSlot = useCallback((room: ActiveRoom, slot: string, itemId: string | null) => {
    const next = applySetRoomDecorSlotAction(stateRef.current, room, slot, itemId, Date.now()); if (next) commit(next);
  }, [commit]);
  const finishArcadeGame = useCallback((input: ArcadeRewardInput) => {
    const { next, result } = applyArcadeGameAction(stateRef.current, input, actor, Date.now());
    commit(next); return result;
  }, [actor, commit]);
  const patchMultiplayer = useCallback((session: MultiplayerSession | null, pushRemote = true) => {
    const now = Date.now(), next: GameState = { ...stateRef.current, activeMultiplayer: session };
    stateRef.current = next; setState(next); persistGameState(next);
    if (pushRemote && isUnlocked && isFirebaseConfigured) void pushRoomPatch({ activeMultiplayer: session, lastUpdatedAt: now });
  }, [isUnlocked]);
  const updateStickyNote = useCallback((text: string, color: StickyNoteColor) => {
    commit(applyStickyNoteAction(stateRef.current, text, color, actor, Date.now()));
  }, [actor, commit]);
  const sendAffection = useCallback((type: AffectionType) => {
    const { next, result } = applyAffectionAction(stateRef.current, type, actor, Date.now()); commit(next); return result;
  }, [actor, commit]);
  const reviveStreak = useCallback(() => {
    const res = applyReviveAction(stateRef.current, actor, Date.now()); if (!res) return null;
    commit(res.next); return { restoredCount: res.restoredCount, revivesLeft: res.revivesLeft };
  }, [actor, commit]);
  const startFreshStreak = useCallback(() => { commit(applyStartFreshAction(stateRef.current, Date.now())); }, [commit]);
  const toggleMute = useCallback(() => {
    const m = !stateRef.current.soundMuted; syncSfx(m, stateRef.current.sfxVolume); commit({ ...stateRef.current, soundMuted: m }, false);
  }, [commit]);
  const toggleBgmMute = useCallback(() => { commit({ ...stateRef.current, bgmMuted: !stateRef.current.bgmMuted }, false); }, [commit]);
  const setBgmVolume = useCallback((vol: number) => {
    const v = clamp01(vol); commit({ ...stateRef.current, bgmVolume: v, bgmMuted: v <= 0 }, false);
  }, [commit]);
  const setSfxVolume = useCallback((vol: number) => {
    const v = clamp01(vol), m = v <= 0; syncSfx(m, v); commit({ ...stateRef.current, sfxVolume: v, soundMuted: m }, false);
  }, [commit]);
  const setRadioTrack = useCallback((spotifyUrl: string | null) => {
    commit(applySetRadioAction(stateRef.current, spotifyUrl, actor, Date.now()));
  }, [actor, commit]);

  const displayNeeds = useMemo(() => computeDecayedNeeds(state, nowTs), [state, nowTs]);
  const displayStreak = useMemo(() => normalizeStreak(state.streak, nowTs), [state.streak, nowTs]);
  const xpNeeded = getXpForNextLevel(state.level);
  const unclaimedRewardCount = useMemo(() => getUnclaimedRewardCount(state.level, state.claimedLevelRewards), [state.level, state.claimedLevelRewards]);

  return {
    state, displayNeeds, displayStreak, syncStatus, xpNeeded, xpProgress: clamp01(state.xp / xpNeeded),
    levelUpEvent, clearLevelUpEvent, unclaimedRewardCount, claimLevelReward,
    rewardTouch, buyFood, feedFromInventory, popBathBubble, useToiletBooth: toiletBooth, finishBath, toggleSleep,
    buyAndEquipRoomDecor, buyOrEquipItem, setWardrobeSlot, setRoomDecorSlot, finishArcadeGame, patchMultiplayer,
    updateStickyNote, sendAffection, reviveStreak, startFreshStreak,
    toggleMute, toggleBgmMute, setBgmVolume, setSfxVolume, setRadioTrack
  };
}
