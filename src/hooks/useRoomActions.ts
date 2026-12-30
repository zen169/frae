import { useCallback } from 'react';
import { FEEDING_CONFIG } from '../config/feedingConfig';
import { GAME_CONFIG } from '../config/gameConfig';
import { getFoodRequiredLevel, isGameUnlocked } from '../config/levelRewardsConfig';
import { FOOD_ITEMS } from '../config/shopConfig';
import { getFoodSoundKind } from '../config/soundConfig';
import { THEME_CONFIG } from '../config/themeConfig';
import type { RewardResult, useGameState } from './useGameState';
import type { useRoomEffects } from './useRoomEffects';
import type { ActionBarItem, AffectionType, ShopItem, StickyNoteColor, TouchPart } from '../types/game';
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

/** Coordinates room interactions, SFX, particles, level-up/streak feedback, and state commits. */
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
  const announceLevelUp = useCallback((level: number, bonusCoins: number) => {
    fx.spawnEmojis(['\uD83C\uDF89', '\u2B50', '\u2728'], THEME_CONFIG.hud.accentHoney, 8);
    fx.showToast(`Level ${level}! +₱${bonusCoins.toLocaleString()} bonus!`);
  }, [fx.showToast, fx.spawnEmojis]);

  const showRewardToast = useCallback((res: RewardResult, fallbackText: string, sfx: Parameters<typeof playSound>[0]) => {
    if (res.leveledUp) {
      announceLevelUp(res.newLevel, res.bonusCoins);
    } else if (res.streakCompleted) {
      playSound('levelup', soundMuted);
      fx.spawnEmojis(['\uD83D\uDD25', '\u2728', '\uD83C\uDF89'], '#FF944D', 7);
      fx.showToast(`Daily streak! \uD83D\uDD25 ${res.streakCount} days!`);
    } else {
      playSound(sfx, soundMuted);
      fx.showToast(fallbackText);
    }
  }, [announceLevelUp, fx.showToast, fx.spawnEmojis, soundMuted]);

  const handleTouchPart = useCallback((part: TouchPart, clientX: number, clientY: number) => {
    const cfg = GAME_CONFIG.touchRewards[part];
    const res = gs.rewardTouch(part);
    fx.spawnEmojis(cfg.particleEmojis, cfg.particleColor, cfg.particleCount, clientX, clientY);
    showRewardToast(res, res.coinsEarned > 0 ? `${GAME_CONFIG.touchToasts[part]} +₱${res.coinsEarned}` : GAME_CONFIG.touchToasts[part], cfg.sound);
  }, [fx.spawnEmojis, gs.rewardTouch, showRewardToast]);

  const handleBuyFood = useCallback((foodId: string): boolean => {
    const food = FOOD_ITEMS.find((f) => f.id === foodId);
    if (!food || gs.state.level < getFoodRequiredLevel(foodId)) return false;
    const res = gs.buyFood(foodId);
    if (!res) { playSound('hazard', soundMuted); return false; }
    playSound('buy_coin', soundMuted);
    return true;
  }, [gs.buyFood, gs.state.level, soundMuted]);

  const handleFeedFromInventory = useCallback((foodId: string, clientX?: number, clientY?: number) => {
    const food = FOOD_ITEMS.find((f) => f.id === foodId);
    if (!food) return;
    const res = gs.feedFromInventory(foodId);
    if (!res) return;
    setEatingTrigger((n) => n + 1);
    fx.spawnEmojis([food.emoji, ...FEEDING_CONFIG.crumbEmojis], FEEDING_CONFIG.crumbColor, FEEDING_CONFIG.crumbCount, clientX, clientY);
    showRewardToast(res, `Yum! ${food.name} (+${food.hungerRestore} food)`, getFoodSoundKind(foodId));
  }, [fx.spawnEmojis, gs.feedFromInventory, setEatingTrigger, showRewardToast]);

  const handlePopBubble = useCallback((id: number, clientX: number, clientY: number) => {
    const res = gs.popBathBubble();
    fx.spawnEmojis(['\uD83E\uDEE7', '\u2728'], THEME_CONFIG.hud.accentSky, 3, clientX, clientY);
    fx.removeBubble(id, () => setBathMode(false));
    showRewardToast(res, res.coinsEarned > 0 ? `Squeaky clean! +₱${res.coinsEarned}` : 'Squeaky clean!', 'bubble');
  }, [fx.removeBubble, fx.spawnEmojis, gs.popBathBubble, setBathMode, showRewardToast]);

  const handleCompleteToiletBooth = useCallback(() => {
    const res = gs.useToiletBooth();
    setHappyPulseId((n) => n + 1);
    fx.spawnEmojis(['\u2728', '\uD83D\uDCAB', '\uD83E\uDEE7'], THEME_CONFIG.hud.accentSky, 7);
    showRewardToast(res, 'All better!', 'yip');
  }, [fx.spawnEmojis, gs.useToiletBooth, setHappyPulseId, showRewardToast]);

  const handleCompleteBath = useCallback((soapName: string) => {
    const res = gs.finishBath(soapName);
    setHappyPulseId((n) => n + 1);
    fx.spawnEmojis(['\u2728', '\uD83E\uDEE7', '\uD83D\uDCAB'], THEME_CONFIG.hud.accentSky, 9);
    showRewardToast(res, 'Sparkling clean!', 'catch');
  }, [fx.spawnEmojis, gs.finishBath, setHappyPulseId, showRewardToast]);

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
    fx.spawnEmojis(meta.particleEmojis, meta.color, 6);
    showRewardToast(res, meta.sentToast, type === 'kiss' ? 'kiss' : 'pet_purr');
  }, [fx.spawnEmojis, gs.sendAffection, setHappyPulseId, showRewardToast]);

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
      fx.spawnEmojis(['\u2764\uFE0F', '\uD83E\uDDE1', '\u2728'], THEME_CONFIG.hud.accentCoral, 5);
      showRewardToast(res, res.coinsEarned > 0 ? `Head pat! +₱${res.coinsEarned}` : 'Head pat!', 'pet_purr');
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

  const handleMiniGameComplete = useCallback((score: number, coins: number, xp: number) => {
    const res = gs.finishMiniGame(score, coins, xp);
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    return { isNewBest: res.isNewBest, xpEarned: res.xpEarned };
  }, [announceLevelUp, gs.finishMiniGame]);

  const handleReviveStreak = useCallback(() => {
    const res = gs.reviveStreak();
    if (!res) return;
    playSound('levelup', soundMuted);
    setHappyPulseId((n) => n + 1);
    fx.spawnEmojis(['\uD83D\uDD25', '\u2764\uFE0F', '\u2728'], '#FF944D', 8);
    fx.showToast(`Streak revived! \uD83D\uDD25 ${res.restoredCount} days (${res.revivesLeft} left)`);
  }, [fx.showToast, fx.spawnEmojis, gs.reviveStreak, setHappyPulseId, soundMuted]);

  const handleStartFreshStreak = useCallback(() => {
    gs.startFreshStreak();
    playSound('tap', soundMuted);
    fx.showToast('Starting a fresh streak today!');
  }, [fx.showToast, gs.startFreshStreak, soundMuted]);

  return {
    handleTouchPart, handleBuyFood, handleFeedFromInventory, handlePopBubble, handleCompleteToiletBooth, handleCompleteBath, handleBuyOrEquip,
    handleSendAffection, handleSaveNote, handleSelectAction,
    handleMiniGameComplete, handleReviveStreak, handleStartFreshStreak
  };
}

