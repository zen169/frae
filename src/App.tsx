import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionBar } from './components/hud/ActionBar';
import { AffectionButton } from './components/hud/AffectionButton';
import { BathBubbles } from './components/hud/BathBubbles';
import { ParticleLayer } from './components/hud/ParticleLayer';
import { TopHud } from './components/hud/TopHud';
import { FoodTray } from './components/modals/FoodTray';
import { MiniGameModal } from './components/modals/MiniGameModal';
import { ShopModal } from './components/modals/ShopModal';
import { StickyNoteModal } from './components/modals/StickyNoteModal';
import { PetCanvas } from './components/pet/PetCanvas';
import { RoomBackdrop } from './components/room/RoomBackdrop';
import { StickyNoteWidget } from './components/room/StickyNoteWidget';
import { GAME_CONFIG } from './config/gameConfig';
import { THEME_CONFIG } from './config/themeConfig';
import { useGameState } from './hooks/useGameState';
import { useRoomEffects } from './hooks/useRoomEffects';
import type { ActionBarItem, AffectionType, FoodItem, ShopItem, StickyNoteColor, TouchPart } from './types/game';
import { playSound, unlockAudio } from './utils/sound';

export function App() {
  const gs = useGameState();
  const { state, xpProgress } = gs;
  const frameRef = useRef<HTMLDivElement>(null);
  const fx = useRoomEffects(frameRef);
  const exportFnRef = useRef<(() => Promise<void>) | null>(null);
  const lastSeenAffectionRef = useRef<string | null>(state.lastAffection?.id ?? null);

  const [bathMode, setBathMode] = useState(false);
  const [showFood, setShowFood] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showPlay, setShowPlay] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [affectionBanner, setAffectionBanner] = useState<string | null>(null);
  const [happyPulseId, setHappyPulseId] = useState(0);
  const [usingCustomGlb, setUsingCustomGlb] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Gentle floating Zzz particles when sleeping.
  useEffect(() => {
    if (!state.isSleeping) return;
    const id = window.setInterval(() => fx.spawnEmojis(['\uD83D\uDCA4', '\u2728'], '#B7A9F0', 1), 1900);
    return () => window.clearInterval(id);
  }, [state.isSleeping, fx.spawnEmojis]);

  // Step 4-ready affection banner when `lastAffection` changes (local send or future partner sync).
  useEffect(() => {
    const ev = state.lastAffection;
    if (!ev || ev.id === lastSeenAffectionRef.current) return;
    lastSeenAffectionRef.current = ev.id;
    const meta = GAME_CONFIG.affectionMeta[ev.type];
    const sender = ev.from === GAME_CONFIG.couple.defaultAuthor ? 'You' : ev.from;
    setAffectionBanner(`${meta.emoji} ${sender} ${meta.receivedVerb}`);
    const tid = window.setTimeout(() => setAffectionBanner(null), GAME_CONFIG.couple.affectionBannerMs);
    return () => window.clearTimeout(tid);
  }, [state.lastAffection]);

  const announceLevelUp = useCallback((level: number, bonusCoins: number) => {
    playSound('levelup', state.soundMuted);
    fx.spawnEmojis(['\uD83C\uDF89', '\u2B50', '\u2728'], THEME_CONFIG.hud.accentHoney, 8);
    fx.showToast(`Level ${level}! +${bonusCoins} bonus coins!`);
  }, [fx.showToast, fx.spawnEmojis, state.soundMuted]);

  const closeOverlays = useCallback(() => {
    setShowFood(false); setShowShop(false); setShowNote(false); setBathMode(false); fx.clearBubbles();
  }, [fx.clearBubbles]);

  const handleTouchPart = useCallback((part: TouchPart, clientX: number, clientY: number) => {
    const cfg = GAME_CONFIG.touchRewards[part];
    const res = gs.rewardTouch(part);
    fx.spawnEmojis(cfg.particleEmojis, cfg.particleColor, cfg.particleCount, clientX, clientY);
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    else { playSound(cfg.sound, state.soundMuted); fx.showToast(`${GAME_CONFIG.touchToasts[part]} +${res.coinsEarned} coins`); }
  }, [announceLevelUp, fx.showToast, fx.spawnEmojis, gs.rewardTouch, state.soundMuted]);

  const handleFeed = useCallback((food: FoodItem) => {
    const res = gs.feedPet(food);
    if (!res) return;
    setHappyPulseId((n) => n + 1); playSound('chomp', state.soundMuted);
    fx.spawnEmojis([food.emoji, '\u2764\uFE0F', '\u2728'], THEME_CONFIG.hud.accentCoral, 5);
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    else fx.showToast(`Yum! ${food.name} (+${food.hungerRestore} food)`);
  }, [announceLevelUp, fx.showToast, fx.spawnEmojis, gs.feedPet, state.soundMuted]);

  const handlePopBubble = useCallback((id: number, clientX: number, clientY: number) => {
    playSound('bubble', state.soundMuted);
    const res = gs.popBathBubble();
    fx.spawnEmojis(['\uD83E\uDEE7', '\u2728'], THEME_CONFIG.hud.accentSky, 3, clientX, clientY);
    fx.removeBubble(id, () => setBathMode(false));
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    else fx.showToast('Squeaky clean! +2 coins');
  }, [announceLevelUp, fx.removeBubble, fx.showToast, fx.spawnEmojis, gs.popBathBubble, state.soundMuted]);

  const handleBuyOrEquip = useCallback((item: ShopItem) => {
    const status = gs.buyOrEquipItem(item);
    playSound('tap', state.soundMuted);
    const msg = status === 'bought' ? `Bought & equipped ${item.name}!` : status === 'equipped' ? `Equipped ${item.name}!` : status === 'unequipped' ? `Removed ${item.name}` : 'Not enough coins yet!';
    fx.showToast(msg);
  }, [fx.showToast, gs.buyOrEquipItem, state.soundMuted]);

  const handleSendAffection = useCallback((type: AffectionType) => {
    const meta = GAME_CONFIG.affectionMeta[type];
    const res = gs.sendAffection(type);
    setHappyPulseId((n) => n + 1); playSound('affection', state.soundMuted);
    fx.spawnEmojis(meta.particleEmojis, meta.color, 6);
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    else fx.showToast(meta.sentToast);
  }, [announceLevelUp, fx.showToast, fx.spawnEmojis, gs.sendAffection, state.soundMuted]);
  const handleSaveNote = useCallback((text: string, color: StickyNoteColor) => {
    gs.updateStickyNote(text, color); playSound('tap', state.soundMuted); fx.showToast('Sticky note pinned!');
  }, [fx.showToast, gs.updateStickyNote, state.soundMuted]);

  const handleSelectAction = useCallback((item: ActionBarItem) => {
    playSound('tap', state.soundMuted);
    if (item.id === 'feed') { setShowShop(false); setBathMode(false); setShowFood((v) => !v); }
    else if (item.id === 'pet') {
      closeOverlays(); setHappyPulseId((n) => n + 1);
      const res = gs.rewardTouch('head');
      fx.spawnEmojis(['\u2764\uFE0F', '\uD83E\uDDE1', '\u2728'], THEME_CONFIG.hud.accentCoral, 5);
      if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
      else fx.showToast(`Head pat! +${res.coinsEarned} coins`);
    } else if (item.id === 'bath') {
      setShowFood(false); setShowShop(false);
      setBathMode((prev) => { const next = !prev; if (next) { fx.spawnBathBubbles(); fx.showToast('Tap the bubbles to wash Freya!'); } else fx.clearBubbles(); return next; });
    } else if (item.id === 'sleep') {
      closeOverlays();
      fx.showToast(gs.toggleSleep() ? 'Sweet dreams, Freya!' : 'Good morning, Freya!');
    } else if (item.id === 'shop') { setShowFood(false); setBathMode(false); setShowShop(true); }
    else if (item.id === 'play') { closeOverlays(); setShowPlay(true); }
  }, [announceLevelUp, closeOverlays, fx, gs, state.soundMuted]);

  const handleMiniGameComplete = useCallback((score: number, coins: number, xp: number) => {
    const res = gs.finishMiniGame(score, coins, xp);
    if (res.leveledUp) announceLevelUp(res.newLevel, res.bonusCoins);
    return { isNewBest: res.isNewBest };
  }, [announceLevelUp, gs.finishMiniGame]);

  const handleExportGlb = useCallback(async () => {
    if (!exportFnRef.current || isExporting) return;
    playSound('tap', state.soundMuted); setIsExporting(true);
    try { await exportFnRef.current(); fx.showToast('Downloaded freya-template.glb'); }
    catch { fx.showToast('Export failed \u2014 please try again'); }
    finally { setIsExporting(false); }
  }, [fx.showToast, isExporting, state.soundMuted]);

  const df = THEME_CONFIG.desktopFrame;
  const hud = THEME_CONFIG.hud;
  const activeAction = showPlay ? 'play' : showFood ? 'feed' : bathMode ? 'bath' : state.isSleeping ? 'sleep' : showShop ? 'shop' : null;

  return (
    <div className="flex h-[100dvh] w-full items-center justify-center sm:p-4" style={{ background: `linear-gradient(180deg, ${df.outerBgTop}, ${df.outerBgBottom})` }}>
      <main ref={frameRef} className="relative h-full w-full overflow-hidden sm:h-[min(860px,calc(100dvh-2rem))] sm:max-w-[430px] sm:rounded-[38px] sm:border-[6px]" style={{ borderColor: df.frameBorder, boxShadow: `0 24px 60px ${df.frameShadow}` }}>
        <RoomBackdrop isSleeping={state.isSleeping} equippedRoom={state.equippedRoom} />
        <StickyNoteWidget note={state.stickyNote} onOpen={() => { playSound('tap', state.soundMuted); setShowNote(true); }} />
        <PetCanvas isSleeping={state.isSleeping} equippedWardrobe={state.equippedWardrobe} happyPulseId={happyPulseId} onCustomModelStatus={setUsingCustomGlb} onExportReady={(fn) => { exportFnRef.current = fn; }} onTouchPart={handleTouchPart} />
        {bathMode && <BathBubbles bubbles={fx.bubbles} onPop={handlePopBubble} />}
        <ParticleLayer particles={fx.particles} />
        {affectionBanner && <div className="toast-pop pointer-events-none absolute left-1/2 top-[130px] z-30 whitespace-nowrap rounded-full border border-[#F2B8CB] bg-[#FFE4EC]/95 px-3.5 py-1 text-xs font-extrabold text-[#9A2D54] shadow-md backdrop-blur-md">{affectionBanner}</div>}
        {fx.toast && <div key={fx.toast.id} className="toast-pop pointer-events-none absolute left-1/2 top-[156px] z-30 whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-extrabold shadow-md backdrop-blur-md" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}>{fx.toast.text}</div>}
        <TopHud level={state.level} xpProgress={xpProgress} coins={state.coins} needs={state.needs} soundMuted={state.soundMuted} isExporting={isExporting} usingCustomGlb={usingCustomGlb} onToggleMute={() => { if (state.soundMuted) playSound('tap', false); gs.toggleMute(); }} onExportGlb={handleExportGlb} />
        {!showFood && !showShop && !showPlay && !showNote && <AffectionButton onSend={handleSendAffection} />}
        {showFood && <FoodTray coins={state.coins} onFeed={handleFeed} onClose={() => setShowFood(false)} />}
        {showShop && <ShopModal coins={state.coins} ownedItems={state.ownedItems} equippedWardrobe={state.equippedWardrobe} equippedRoom={state.equippedRoom} onBuyOrEquip={handleBuyOrEquip} onClose={() => setShowShop(false)} />}
        {showNote && <StickyNoteModal note={state.stickyNote} onSave={handleSaveNote} onClose={() => setShowNote(false)} />}
        {showPlay && <MiniGameModal highScore={state.highScore} soundMuted={state.soundMuted} onComplete={handleMiniGameComplete} onClose={() => setShowPlay(false)} />}
        <ActionBar activeAction={activeAction} onSelectAction={handleSelectAction} />
      </main>
    </div>
  );
}

export default App;
