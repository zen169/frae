import { useCallback } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { THEME_CONFIG } from '../config/themeConfig';
import type { RewardResult, useGameState } from './useGameState';
import type { useRoomEffects } from './useRoomEffects';
import type { ActionBarItem, AffectionType, FoodItem, ShopItem, StickyNoteColor, TouchPart } from '../types/game';
import { playSound } from '../utils/sound';

interface UseRoomActionsParams {
  gs: ReturnType<typeof useGameState>;
  fx: ReturnType<typeof useRoomEffects>;
  soundMuted: boolean;
  setBathMode: React.Dispatch<React.SetStateAction<boolean>>;
  setShowFood: React.Dispatch<React.SetStateAction<boolean>>;
  setShowShop: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPlay: React.Dispatch<React.SetStateAction<boolean>>;
  setHappyPulseId: React.Dispatch<React.SetStateAction<number>>;
  closeOverlays: () => void;
}

/** Coordinates room interactions, SFX, particles, level-up/streak feedback, and state commits. */
export function useRoomActions({
  gs,
  fx,
  soundMuted,
  setBathMode,
  setShowFood,
  setShowShop,
  setShowPlay,
  setHappyPulseId,
  closeOverlays
}: UseRoomActionsParams) {
  const announceLevelUp = useCallback((level: number, bonusCoins: number) => {
    playSound('levelup', soundMuted);
    fx.spawnEmojis(['\uD83C\uDF89', '\u2B50', '\u2728'], THEME_CONFIG.hud.accentHoney, 8);
    fx.showToast(`Level ${level}! +${bonusCoins} bonus coins!`);
  }, [fx.showToast, fx.spawnEmojis, soundMuted]);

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
    showRewardToast(res, `${GAME_CONFIG.touchToasts[part]} +${res.coinsEarned} coins`, cfg.sound);
  }, [fx.spawnEmojis, gs.rewardTouch, showRewardToast]);

  const handleFeed = useCallback((food: FoodItem) => {
    const res = gs.feedPet(food);
    if (!res) return;
    setHappyPulseId((n) => n + 1);
    fx.spawnEmojis([food.emoji, '\u2764\uFE0F', '\u2728'], THEME_CONFIG.hud.accentCoral, 5);
    showRewardToast(res, `Yum! ${food.name} (+${food.hungerRestore} food)`, 'chomp');
  }, [fx.spawnEmojis, gs.feedPet, setHappyPulseId, showRewardToast]);

  const handlePopBubble = useCallback((id: number, clientX: number, clientY: number) => {
    const res = gs.popBathBubble();
    fx.spawnEmojis(['\uD83E\uDEE7', '\u2728'], THEME_CONFIG.hud.accentSky, 3, clientX, clientY);
    fx.removeBubble(id, () => setBathMode(false));
    showRewardToast(res, 'Squeaky clean! +2 coins', 'bubble');
  }, [fx.removeBubble, fx.spawnEmojis, gs.popBathBubble, setBathMode, showRewardToast]);

  const handleBuyOrEquip = useCallback((item: ShopItem) => {
    const status = gs.buyOrEquipItem(item);
    playSound('tap', soundMuted);
    const msg = status === 'bought' ? `Bought & equipped ${item.name}!`
      : status === 'equipped' ? `Equipped ${item.name}!`
      : status === 'unequipped' ? `Removed ${item.name}`
      : 'Not enough coins yet!';
    fx.showToast(msg);
  }, [fx.showToast, gs.buyOrEquipItem, soundMuted]);

  const handleSendAffection = useCallback((type: AffectionType) => {
    const meta = GAME_CONFIG.affectionMeta[type];
    const res = gs.sendAffection(type);
    setHappyPulseId((n) => n + 1);
    fx.spawnEmojis(meta.particleEmojis, meta.color, 6);
    showRewardToast(res, meta.sentToast, 'affection');
  }, [fx.spawnEmojis, gs.sendAffection, setHappyPulseId, showRewardToast]);

  const handleSaveNote = useCallback((text: string, color: StickyNoteColor) => {
    gs.updateStickyNote(text, color);
    playSound('tap', soundMuted);
    fx.showToast('Sticky note pinned!');
  }, [fx.showToast, gs.updateStickyNote, soundMuted]);

  const handleSelectAction = useCallback((item: ActionBarItem) => {
    playSound('tap', soundMuted);
    if (item.id === 'feed') {
      setShowShop(false); setBathMode(false); setShowFood((v) => !v);
    } else if (item.id === 'pet') {
      closeOverlays(); setHappyPulseId((n) => n + 1);
      const res = gs.rewardTouch('head');
      fx.spawnEmojis(['\u2764\uFE0F', '\uD83E\uDDE1', '\u2728'], THEME_CONFIG.hud.accentCoral, 5);
      showRewardToast(res, `Head pat! +${res.coinsEarned} coins`, 'yip');
    } else if (item.id === 'bath') {
      setShowFood(false); setShowShop(false);
      setBathMode((prev) => {
        const next = !prev;
        if (next) { fx.spawnBathBubbles(); fx.showToast('Tap the bubbles to wash Freya!'); }
        else fx.clearBubbles();
        return next;
      });
    } else if (item.id === 'sleep') {
      closeOverlays();
      fx.showToast(gs.toggleSleep() ? 'Sweet dreams, Freya!' : 'Good morning, Freya!');
    } else if (item.id === 'shop') {
      setShowFood(false); setBathMode(false); setShowShop(true);
    } else if (item.id === 'play') {
      closeOverlays(); setShowPlay(true);
    }
  }, [closeOverlays, fx, gs, setBathMode, setHappyPulseId, setShowFood, setShowPlay, setShowShop, showRewardToast, soundMuted]);

  const handleMiniGameComplete = useCallback((score: number, coins: number, xp: number) => {
    const res = gs.finishMiniGame(score, coins, xp);
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    return { isNewBest: res.isNewBest };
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
    handleTouchPart, handleFeed, handlePopBubble, handleBuyOrEquip,
    handleSendAffection, handleSaveNote, handleSelectAction,
    handleMiniGameComplete, handleReviveStreak, handleStartFreshStreak
  };
}

