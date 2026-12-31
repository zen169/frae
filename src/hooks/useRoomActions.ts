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
import type { ActionBarItem, AffectionType, ShopItem, StickyNoteColor, TouchPart } from '../types/game';
import type { ArcadeRewardInput } from '../utils/gameActions';
import { playSound } from '../utils/sound';

interface UseRoomActionsParams {
  gs: ReturnType<typeof useGameState>;
  fx: ReturnType<typeof useRoomEffects>;
  soundMuted: boolean;
  setBathMode: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPlay: React.Dispatch<React.SetStateAction<boolean>>;
  setHappyPulseId: React.Dispatch<React.SetStateAction<number>>;
  setEatingTrigger: React.Dispatch<React.SetStateAction<number>>;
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
  setEatingTrigger,
  closeOverlays
}: UseRoomActionsParams) {
  const soundMutedRef = useRef(soundMuted); soundMutedRef.current = soundMuted;
  const gulpTimersRef = useRef<number[]>([]);
  useEffect(() => () => { gulpTimersRef.current.forEach((id) => window.clearTimeout(id)); gulpTimersRef.current = []; }, []);

  const showRewardToast = useCallback((res: RewardResult, fallbackText: string, sfx: Parameters<typeof playSound>[0]) => {
    if (res.leveledUp) return; // Center-screen LevelUpOverlay owns level-up audio & visuals.
    if (res.streakCompleted) {
      playSound('levelup', soundMuted);
      fx.spawnParticles([GAME_ICONS.streakFlame, GAME_ICONS.sparkle, 'lucide:party'], '#FF944D', 7);
      fx.showToast(`Daily streak! ${res.streakCount} days!`);
    } else {
      playSound(sfx, soundMuted);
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

  const handleFeedFromInventory = useCallback((foodId: string, clientX?: number, clientY?: number) => {
    if (gs.state.isSleeping) { fx.showToast('Freya is sleeping in the Bedroom'); return; }
    const food = FOOD_ITEMS.find((f) => f.id === foodId);
    if (!food) return;
    const res = gs.feedFromInventory(foodId);
    if (!res) return;
    setEatingTrigger((n) => n + 1);
    const tid = window.setTimeout(() => playSound('gulp', soundMutedRef.current), FEEDING_CONFIG.gulpSoundAtMs);
    gulpTimersRef.current.push(tid);
    fx.spawnParticles([food.iconPath, ...FEEDING_CONFIG.crumbIcons], FEEDING_CONFIG.crumbColor, FEEDING_CONFIG.crumbCount, clientX, clientY);
    showRewardToast(res, `Yum! ${food.name} (+${food.hungerRestore} food)`, getFoodSoundKind(foodId));
  }, [fx.spawnParticles, fx.showToast, gs.feedFromInventory, gs.state.isSleeping, setEatingTrigger, showRewardToast]);

  const handlePopBubble = useCallback((id: number, clientX: number, clientY: number) => {
    const res = gs.popBathBubble();
    fx.spawnParticles(['lucide:droplets', GAME_ICONS.sparkle], THEME_CONFIG.hud.accentSky, 3, clientX, clientY);
    fx.removeBubble(id, () => setBathMode(false));
    showRewardToast(res, 'Squeaky clean!', 'bubble');
  }, [fx.removeBubble, fx.spawnParticles, gs.popBathBubble, setBathMode, showRewardToast]);

  const handleCompleteToiletBooth = useCallback(() => {
    const res = gs.useToiletBooth();
    setHappyPulseId((n) => n + 1);
    fx.spawnParticles([GAME_ICONS.sparkle, GAME_ICONS.star, 'lucide:droplets'], THEME_CONFIG.hud.accentSky, 7);
    showRewardToast(res, 'All better!', 'yip');
  }, [fx.spawnParticles, gs.useToiletBooth, setHappyPulseId, showRewardToast]);

  const handleCompleteBath = useCallback((soapName: string) => {
    const res = gs.finishBath(soapName);
    setHappyPulseId((n) => n + 1);
    fx.spawnParticles([GAME_ICONS.sparkle, 'lucide:droplets', GAME_ICONS.star], THEME_CONFIG.hud.accentSky, 9);
    showRewardToast(res, 'Sparkling clean!', 'catch');
  }, [fx.spawnParticles, gs.finishBath, setHappyPulseId, showRewardToast]);

  const handleClaimLevelReward = useCallback((targetLevel: number): boolean => {
    const res = gs.claimLevelReward(targetLevel);
    if (!res) return false;
    playSound(res.sfx, soundMuted);
    fx.showToast(res.message);
    return true;
  }, [fx.showToast, gs.claimLevelReward, soundMuted]);

  const handleBuyOrEquip = useCallback((item: ShopItem) => {
    const status = gs.buyOrEquipItem(item);
    playSound(status === 'bought' ? 'buy_coin' : 'tap', soundMuted);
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
    fx.spawnParticles(meta.particleIcons, meta.color, 6);
    showRewardToast(res, meta.sentToast, type === 'kiss' ? 'kiss' : 'pet_purr');
  }, [fx.spawnParticles, gs.sendAffection, setHappyPulseId, showRewardToast]);

  const handleSaveNote = useCallback((text: string, color: StickyNoteColor) => {
    gs.updateStickyNote(text, color);
    playSound('tap', soundMuted);
    fx.showToast('Sticky note pinned!');
  }, [fx.showToast, gs.updateStickyNote, soundMuted]);

  const handleSelectAction = useCallback((item: ActionBarItem) => {
    playSound('tap', soundMuted);
    if (item.id === 'pet') {
      closeOverlays(); setHappyPulseId((n) => n + 1);
      const res = gs.rewardTouch('head');
      fx.spawnParticles([GAME_ICONS.heart, GAME_ICONS.sparkle], THEME_CONFIG.hud.accentCoral, 5);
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
    fx.spawnParticles([GAME_ICONS.streakFlame, GAME_ICONS.heart, GAME_ICONS.sparkle], '#FF944D', 8);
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
