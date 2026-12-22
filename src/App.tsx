import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionBar } from './components/hud/ActionBar';
import { BathBubbles } from './components/hud/BathBubbles';
import { ParticleLayer } from './components/hud/ParticleLayer';
import { TopHud } from './components/hud/TopHud';
import { FoodTray } from './components/modals/FoodTray';
import { ShopModal } from './components/modals/ShopModal';
import { PetCanvas } from './components/pet/PetCanvas';
import { RoomBackdrop } from './components/room/RoomBackdrop';
import { GAME_CONFIG } from './config/gameConfig';
import { THEME_CONFIG } from './config/themeConfig';
import { useGameState } from './hooks/useGameState';
import type { ActionBarItem, BubbleItem, FoodItem, ParticleItem, ShopItem, TouchPart } from './types/game';
import { playSound, unlockAudio } from './utils/sound';

export function App() {
  const { state, xpProgress, rewardTouch, feedPet, popBathBubble, toggleSleep, buyOrEquipItem, toggleMute } = useGameState();
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const [bubbles, setBubbles] = useState<BubbleItem[]>([]);
  const [bathMode, setBathMode] = useState(false);
  const [showFood, setShowFood] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [happyPulseId, setHappyPulseId] = useState(0);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [usingCustomGlb, setUsingCustomGlb] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const exportFnRef = useRef<(() => Promise<void>) | null>(null);
  const idCounterRef = useRef(1);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const showToast = useCallback((text: string) => {
    const id = idCounterRef.current++;
    setToast({ id, text });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), GAME_CONFIG.toastDurationMs);
  }, []);

  const spawnEmojis = useCallback((emojis: string[], color: string, count: number, clientX?: number, clientY?: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    const xPct = rect && clientX !== undefined ? Math.max(10, Math.min(90, ((clientX - rect.left) / rect.width) * 100)) : 50;
    const yPct = rect && clientY !== undefined ? Math.max(18, Math.min(78, ((clientY - rect.top) / rect.height) * 100)) : 46;
    const batch: ParticleItem[] = Array.from({ length: count }, (_, idx) => ({
      id: idCounterRef.current++,
      emoji: emojis[idx % emojis.length],
      color,
      xPct: xPct + (Math.random() - 0.5) * 16,
      yPct: yPct + (Math.random() - 0.5) * 8,
      driftX: (Math.random() - 0.5) * 64,
      sizePx: 20 + Math.round(Math.random() * 10),
      durationMs: 780 + Math.round(Math.random() * 280),
      delayMs: idx * 45
    }));
    setParticles((prev) => [...prev, ...batch].slice(-GAME_CONFIG.maxActiveParticles));
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1250);
  }, []);

  // Gentle floating Zzz particles when sleeping
  useEffect(() => {
    if (!state.isSleeping) return;
    const id = window.setInterval(() => spawnEmojis(['\uD83D\uDCA4', '\u2728'], '#B7A9F0', 1), 1900);
    return () => window.clearInterval(id);
  }, [state.isSleeping, spawnEmojis]);

  const spawnBathBubbles = useCallback(() => {
    const batch: BubbleItem[] = Array.from({ length: 6 }, () => ({
      id: idCounterRef.current++,
      xPct: 22 + Math.random() * 56,
      yPct: 30 + Math.random() * 36,
      sizePx: 38 + Math.round(Math.random() * 18)
    }));
    setBubbles(batch);
  }, []);

  const announceLevelUp = useCallback((level: number, bonusCoins: number) => {
    playSound('levelup', state.soundMuted);
    spawnEmojis(['\uD83C\uDF89', '\u2B50', '\u2728'], THEME_CONFIG.hud.accentHoney, 8);
    showToast(`Level ${level}! +${bonusCoins} bonus coins!`);
  }, [showToast, spawnEmojis, state.soundMuted]);

  const handleTouchPart = useCallback((part: TouchPart, clientX: number, clientY: number) => {
    const cfg = GAME_CONFIG.touchRewards[part];
    const result = rewardTouch(part);
    spawnEmojis(cfg.particleEmojis, cfg.particleColor, cfg.particleCount, clientX, clientY);
    if (result.leveledUp) announceLevelUp(result.newLevel, result.bonusCoins);
    else {
      playSound(cfg.sound, state.soundMuted);
      showToast(`${GAME_CONFIG.touchToasts[part]} +${result.coinsEarned} coins`);
    }
  }, [announceLevelUp, rewardTouch, showToast, spawnEmojis, state.soundMuted]);

  const handleFeed = useCallback((food: FoodItem) => {
    const res = feedPet(food);
    if (!res) return;
    setHappyPulseId((n) => n + 1);
    playSound('chomp', state.soundMuted);
    spawnEmojis([food.emoji, '\u2764\uFE0F', '\u2728'], THEME_CONFIG.hud.accentCoral, 5);
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    else showToast(`Yum! ${food.name} (+${food.hungerRestore} food)`);
  }, [announceLevelUp, feedPet, showToast, spawnEmojis, state.soundMuted]);

  const handlePopBubble = useCallback((id: number, clientX: number, clientY: number) => {
    playSound('bubble', state.soundMuted);
    const res = popBathBubble();
    spawnEmojis(['\uD83E\uDEE7', '\u2728'], THEME_CONFIG.hud.accentSky, 3, clientX, clientY);
    setBubbles((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (next.length === 0) window.setTimeout(() => setBathMode(false), 350);
      return next;
    });
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    else showToast('Squeaky clean! +2 coins');
  }, [announceLevelUp, popBathBubble, showToast, spawnEmojis, state.soundMuted]);

  const handleBuyOrEquip = useCallback((item: ShopItem) => {
    const status = buyOrEquipItem(item);
    playSound('tap', state.soundMuted);
    if (status === 'bought') showToast(`Bought & equipped ${item.name}!`);
    else if (status === 'equipped') showToast(`Equipped ${item.name}!`);
    else if (status === 'unequipped') showToast(`Removed ${item.name}`);
    else showToast('Not enough coins yet!');
  }, [buyOrEquipItem, showToast, state.soundMuted]);

  const handleSelectAction = useCallback((item: ActionBarItem) => {
    playSound('tap', state.soundMuted);
    if (item.id === 'feed') { setShowShop(false); setBathMode(false); setShowFood((v) => !v); }
    else if (item.id === 'pet') {
      setShowFood(false); setShowShop(false); setHappyPulseId((n) => n + 1);
      const res = rewardTouch('head');
      spawnEmojis(['\u2764\uFE0F', '\uD83E\uDDE1', '\u2728'], THEME_CONFIG.hud.accentCoral, 5);
      if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
      else showToast(`Head pat! +${res.coinsEarned} coins`);
    } else if (item.id === 'bath') {
      setShowFood(false); setShowShop(false);
      setBathMode((prev) => {
        const next = !prev;
        if (next) { spawnBathBubbles(); showToast('Tap the bubbles to wash Freya!'); }
        else setBubbles([]);
        return next;
      });
    } else if (item.id === 'sleep') {
      setShowFood(false); setShowShop(false); setBathMode(false); setBubbles([]);
      const sleeping = toggleSleep();
      showToast(sleeping ? 'Sweet dreams, Freya!' : 'Good morning, Freya!');
    } else if (item.id === 'shop') { setShowFood(false); setBathMode(false); setShowShop(true); }
    else showToast(item.hint);
  }, [announceLevelUp, rewardTouch, showToast, spawnBathBubbles, spawnEmojis, state.soundMuted, toggleSleep]);

  const handleExportGlb = useCallback(async () => {
    if (!exportFnRef.current || isExporting) return;
    playSound('tap', state.soundMuted);
    setIsExporting(true);
    try { await exportFnRef.current(); showToast('Downloaded freya-template.glb'); }
    catch { showToast('Export failed — please try again'); }
    finally { setIsExporting(false); }
  }, [isExporting, showToast, state.soundMuted]);

  const df = THEME_CONFIG.desktopFrame;
  const hud = THEME_CONFIG.hud;
  const activeAction = showFood ? 'feed' : bathMode ? 'bath' : state.isSleeping ? 'sleep' : showShop ? 'shop' : null;

  return (
    <div className="flex h-[100dvh] w-full items-center justify-center sm:p-4" style={{ background: `linear-gradient(180deg, ${df.outerBgTop}, ${df.outerBgBottom})` }}>
      <main ref={frameRef} className="relative h-full w-full overflow-hidden sm:h-[min(860px,calc(100dvh-2rem))] sm:max-w-[430px] sm:rounded-[38px] sm:border-[6px]" style={{ borderColor: df.frameBorder, boxShadow: `0 24px 60px ${df.frameShadow}` }}>
        <RoomBackdrop isSleeping={state.isSleeping} equippedRoom={state.equippedRoom} />
        <PetCanvas isSleeping={state.isSleeping} equippedWardrobe={state.equippedWardrobe} happyPulseId={happyPulseId} onCustomModelStatus={setUsingCustomGlb} onExportReady={(fn) => { exportFnRef.current = fn; }} onTouchPart={handleTouchPart} />
        {bathMode && <BathBubbles bubbles={bubbles} onPop={handlePopBubble} />}
        <ParticleLayer particles={particles} />

        {toast && (
          <div key={toast.id} className="toast-pop pointer-events-none absolute left-1/2 top-[154px] z-30 whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-extrabold shadow-md backdrop-blur-md" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}>
            {toast.text}
          </div>
        )}

        <TopHud level={state.level} xpProgress={xpProgress} coins={state.coins} needs={state.needs} soundMuted={state.soundMuted} isExporting={isExporting} usingCustomGlb={usingCustomGlb} onToggleMute={() => { if (state.soundMuted) playSound('tap', false); toggleMute(); }} onExportGlb={handleExportGlb} />
        {showFood && <FoodTray coins={state.coins} onFeed={handleFeed} onClose={() => setShowFood(false)} />}
        {showShop && <ShopModal coins={state.coins} ownedItems={state.ownedItems} equippedWardrobe={state.equippedWardrobe} equippedRoom={state.equippedRoom} onBuyOrEquip={handleBuyOrEquip} onClose={() => setShowShop(false)} />}
        <ActionBar activeAction={activeAction} onSelectAction={handleSelectAction} />
      </main>
    </div>
  );
}

export default App;
