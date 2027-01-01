import { useCallback, useEffect, useRef } from 'react';
import { FEEDING_CONFIG } from '../config/feedingConfig';
import { GAME_CONFIG } from '../config/gameConfig';
import { getFoodRequiredLevel, isGameUnlocked } from '../config/levelRewardsConfig';
import { FOOD_ITEMS } from '../utils/foodCatalog';
import { GAME_ICONS } from '../utils/iconRegistry';
import { getFoodSoundKind } from '../config/soundConfig';
import { THEME_CONFIG } from '../config/themeConfig';
import type { RewardResult, useGameState } from './useGameState';
import type { useRoomEffects } from './useRoomEffects';
import type { ActionBarItem, AffectionType, FeedingEvent, ShopItem, StickyNoteColor, TouchPart } from '../types/game';
import type { ArcadeRewardInput } from '../utils/gameActions';
import { playSound } from '../utils/sound';

interface UseRoomActionsParams {
  gs: ReturnType<typeof useGameState>;
  fx: ReturnType<typeof useRoomEffects>;
  soundMuted: boolean;
  setBathMode: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPlay: React.Dispatch<React.SetStateAction<boolean>>;
  setHappyPulseId: React.Dispatch<React.SetStateAction<number>>;
  setFeedingEvent: React.Dispatch<React.SetStateAction<FeedingEvent | null>>;
  closeOverlays: () => void;
}

/** Coordinates room interactions, SFX, particles, claim/streak feedback, and state commits. */
export function useRoomActions({
  gs,
  fx,
  soundMuted,
  setBathMode,
  setShowPlay,
  setHappyPulseId,
  setFeedingEvent,
  closeOverlays
}: UseRoomActionsParams) {
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;
  const feedSfxTimersRef = useRef<number[]>([]);
  useEffect(() => () => { feedSfxTimersRef.current.forEach((id) => window.clearTimeout(id)); feedSfxTimersRef.current = []; }, []);

  const showRewardToast = useCallback((res: RewardResult, fallbackText: string, sfx?: Parameters<typeof playSound>[0]) => {
    if (res.leveledUp) return; // Center-screen LevelUpOverlay owns level-up audio & visuals.
    if (res.streakCompleted) {
      playSound('levelup', soundMuted);
      fx.spawnParticles([GAME_ICONS.streakFlame, GAME_ICONS.heart], '#FF944D', 5);
      fx.showToast(`Daily streak! ${res.streakCount} days!`);
    } else {
      if (sfx) playSound(sfx, soundMuted);
      fx.showToast(fallbackText);
    }
  }, [fx.showToast, fx.spawnParticles, soundMuted]);

  const handleTouchPart = useCallback((part: TouchPart, clientX: number, clientY: number) => {
    const cfg = GAME_CONFIG.touchRewards[part];
    const res = gs.rewardTouch(part);
    fx.spawnParticles(cfg.particleIcons, cfg.particleColor, cfg.particleCount, clientX, clientY);
    showRewardToast(res, GAME_CONFIG.touchToasts[part], cfg.sound);
  }, [fx.spawnParticles, gs.rewardTouch, showRewardToast]);

  const handleBuyFood = useCallback((foodId: string): boolean => {
    const food = FOOD_ITEMS.find((f) => f.id === foodId);
    if (!food || gs.state.level < getFoodRequiredLevel(foodId)) return false;
    const res = gs.buyFood(foodId);
    if (!res) { playSound('hazard', soundMuted); return false; }
    playSound('buy_coin', soundMuted);
    return true;
  }, [gs.buyFood, gs.state.level, soundMuted]);

  const handleFeedFromInventory = useCallback((foodId: string, clientX?: number, clientY?: number, mode: 'mouth' | 'catch' = 'mouth') => {
    if (gs.state.isSleeping) { fx.showToast('Freya is sleeping in the Bedroom'); return; }
    const food = FOOD_ITEMS.find((f) => f.id === foodId);
    if (!food) return;
    const res = gs.feedFromInventory(foodId);
    if (!res) return;
    setFeedingEvent((prev) => ({
      id: (prev?.id ?? 0) + 1,
      color: food.color ?? FEEDING_CONFIG.crumbColor,
      consumeStyle: food.consumeStyle,
      mode
    }));
    if (mode === 'catch') {
      const jc = FEEDING_CONFIG.jumpCatch;
      feedSfxTimersRef.current.push(
        window.setTimeout(() => playSound('bark', soundMutedRef.current), jc.catchSoundAtMs),
        window.setTimeout(() => playSound(getFoodSoundKind(food.consumeStyle), soundMutedRef.current), jc.chewStartAfterCatchMs),
        window.setTimeout(() => playSound('gulp', soundMutedRef.current), jc.chewStartAfterCatchMs + FEEDING_CONFIG.gulpSoundAtMs)
      );
      fx.spawnParticles([...FEEDING_CONFIG.crumbIcons], FEEDING_CONFIG.crumbColor, FEEDING_CONFIG.crumbCount, clientX, clientY);
      showRewardToast(res, `Nice catch! ${food.name} (+${food.hungerRestore} food)`, 'paw_hop');
      return;
    }
    if (food.consumeStyle === 'eat') {
      const tid = window.setTimeout(() => playSound('gulp', soundMutedRef.current), FEEDING_CONFIG.gulpSoundAtMs);
      feedSfxTimersRef.current.push(tid);
    } else {
      const tid = window.setTimeout(() => playSound('drink_slurp', soundMutedRef.current), FEEDING_CONFIG.drinkSlurpSecondAtMs);
      feedSfxTimersRef.current.push(tid);
    }
    fx.spawnParticles([...FEEDING_CONFIG.crumbIcons], FEEDING_CONFIG.crumbColor, FEEDING_CONFIG.crumbCount, clientX, clientY);
    showRewardToast(res, `Yum! ${food.name} (+${food.hungerRestore} food)`, getFoodSoundKind(food.consumeStyle));
  }, [fx.spawnParticles, fx.showToast, gs.feedFromInventory, gs.state.isSleeping, setFeedingEvent, showRewardToast]);

  const handlePopBubble = useCallback((id: number, _clientX: number, _clientY: number) => {
    const res = gs.popBathBubble();
    fx.removeBubble(id, () => setBathMode(false));
    showRewardToast(res, 'Squeaky clean!', 'bubble');
  }, [fx.removeBubble, gs.popBathBubble, setBathMode, showRewardToast]);

  const handleCompleteToiletBooth = useCallback(() => {
    const res = gs.useToiletBooth();
    setHappyPulseId((n) => n + 1);
    showRewardToast(res, 'All better!', 'wag');
  }, [gs.useToiletBooth, setHappyPulseId, showRewardToast]);

  const handleCompleteBath = useCallback((soapName: string) => {
    const res = gs.finishBath(soapName);
    setHappyPulseId((n) => n + 1);
    // Pure 3D water splashing droplets + water_shake SFX (zero 2D SVG clutter or coin chime).
    showRewardToast(res, 'Sparkling clean!');
  }, [gs.finishBath, setHappyPulseId, showRewardToast]);

  const handleClaimLevelReward = useCallback((targetLevel: number): boolean => {
    const res = gs.claimLevelReward(targetLevel);
    if (!res) return false;
    playSound(res.sfx, soundMuted);
    fx.showToast(res.message);
    return true;
  }, [fx.showToast, gs.claimLevelReward, soundMuted]);

  const handleBuyOrEquip = useCallback((item: ShopItem) => {
    const status = gs.buyOrEquipItem(item);
    const equipSfx = item.category === 'clothing' ? 'equip_cloth' : 'equip_decor';
    playSound(status === 'bought' ? 'buy_coin' : status === 'insufficient' ? 'hazard' : equipSfx, soundMuted);
    const msg = status === 'bought' ? `Bought & equipped ${item.name}!`
      : status === 'equipped' ? `Equipped ${item.name}!`
      : status === 'unequipped' ? `Removed ${item.name}`
      : 'Not enough ₱ yet!';
    fx.showToast(msg);
  }, [fx.showToast, gs.buyOrEquipItem, soundMuted]);

  const handleSendAffection = useCallback((type: AffectionType) => {
    const meta = GAME_CONFIG.affectionMeta[type];
    const res = gs.sendAffection(type);
    setHappyPulseId((n) => n + 1);
    fx.spawnParticles(meta.particleIcons, meta.color, 5);
    showRewardToast(res, meta.sentToast, type === 'kiss' ? 'kiss' : 'hug');
  }, [fx.spawnParticles, gs.sendAffection, setHappyPulseId, showRewardToast]);

  const handleSaveNote = useCallback((text: string, color: StickyNoteColor) => {
    gs.updateStickyNote(text, color);
    playSound('note_save', soundMuted);
    fx.showToast('Sticky note pinned!');
  }, [fx.showToast, gs.updateStickyNote, soundMuted]);

  const handleSelectAction = useCallback((item: ActionBarItem) => {
    playSound('tap', soundMuted);
    if (item.id === 'pet') {
      closeOverlays(); setHappyPulseId((n) => n + 1);
      const res = gs.rewardTouch('head');
      fx.spawnParticles([GAME_ICONS.heart], THEME_CONFIG.hud.accentCoral, 4);
      showRewardToast(res, 'Head pat!', 'pet_purr');
    } else if (item.id === 'bath') {
      setBathMode((prev) => {
        const next = !prev;
        if (next) fx.spawnBathBubbles();
        else fx.clearBubbles();
        return next;
      });
    } else if (item.id === 'sleep') {
      closeOverlays();
      fx.showToast(gs.toggleSleep() ? 'Sweet dreams, Freya!' : 'Good morning, Freya!');
    } else if (item.id === 'play' && isGameUnlocked(gs.state.level)) {
      closeOverlays(); setShowPlay(true);
    }
  }, [closeOverlays, fx, gs, setBathMode, setHappyPulseId, setShowPlay, showRewardToast, soundMuted]);

  const handleArcadeReward = useCallback((input: ArcadeRewardInput) => {
    return gs.finishArcadeGame(input);
  }, [gs.finishArcadeGame]);

  const handleReviveStreak = useCallback(() => {
    const res = gs.reviveStreak();
    if (!res) return;
    playSound('levelup', soundMuted);
    setHappyPulseId((n) => n + 1);
    fx.spawnParticles([GAME_ICONS.streakFlame, GAME_ICONS.heart], '#FF944D', 6);
    fx.showToast(`Streak revived! ${res.restoredCount} days (${res.revivesLeft} left)`);
  }, [fx.showToast, fx.spawnParticles, gs.reviveStreak, setHappyPulseId, soundMuted]);

  const handleStartFreshStreak = useCallback(() => {
    gs.startFreshStreak();
    playSound('tap', soundMuted);
    fx.showToast('Starting a fresh streak today!');
  }, [fx.showToast, gs.startFreshStreak, soundMuted]);

  return {
    handleTouchPart, handleBuyFood, handleFeedFromInventory, handlePopBubble, handleCompleteToiletBooth, handleCompleteBath,
    handleClaimLevelReward, handleBuyOrEquip, handleSendAffection, handleSaveNote, handleSelectAction,
    handleArcadeReward, handleReviveStreak, handleStartFreshStreak
  };
}
