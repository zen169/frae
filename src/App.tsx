import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionBar } from './components/hud/ActionBar';
import { AffectionButton } from './components/hud/AffectionButton';
import { BathBubbles } from './components/hud/BathBubbles';
import { ParticleLayer } from './components/hud/ParticleLayer';
import { TopHud } from './components/hud/TopHud';
import { ActivityLogModal } from './components/modals/ActivityLogModal';
import { FoodTray } from './components/modals/FoodTray';
import { MiniGameModal } from './components/modals/MiniGameModal';
import { PlayerGateModal } from './components/modals/PlayerGateModal';
import { ReviveStreakModal } from './components/modals/ReviveStreakModal';
import { ShopModal } from './components/modals/ShopModal';
import { StickyNoteModal } from './components/modals/StickyNoteModal';
import { PetCanvas } from './components/pet/PetCanvas';
import { RoomBackdrop } from './components/room/RoomBackdrop';
import { StickyNoteWidget } from './components/room/StickyNoteWidget';
import { COUPLE_CONFIG } from './config/coupleConfig';
import { GAME_CONFIG } from './config/gameConfig';
import { THEME_CONFIG } from './config/themeConfig';
import { useGameState } from './hooks/useGameState';
import { useRoomActions } from './hooks/useRoomActions';
import { useRoomEffects } from './hooks/useRoomEffects';
import type { CouplePlayer } from './types/game';
import { clearDeviceProfile, loadDevicePlayer, saveDevicePlayer } from './utils/deviceProfile';
import { playSound, unlockAudio } from './utils/sound';

export function App() {
  const [activePlayer, setActivePlayer] = useState<CouplePlayer | null>(() => loadDevicePlayer());
  const gs = useGameState(activePlayer);
  const { state, displayNeeds, displayStreak, syncStatus, xpProgress } = gs;
  const frameRef = useRef<HTMLDivElement>(null);
  const fx = useRoomEffects(frameRef);
  const exportFnRef = useRef<(() => Promise<void>) | null>(null);
  const lastSeenAffectionRef = useRef<string | null>(state.lastAffection?.id ?? null);

  const [bathMode, setBathMode] = useState(false);
  const [showFood, setShowFood] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showPlay, setShowPlay] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [affectionBanner, setAffectionBanner] = useState<string | null>(null);
  const [happyPulseId, setHappyPulseId] = useState(0);
  const [usingCustomGlb, setUsingCustomGlb] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const closeOverlays = useCallback(() => {
    setShowFood(false); setShowShop(false); setShowNote(false); setShowLog(false); setBathMode(false); fx.clearBubbles();
  }, [fx.clearBubbles]);

  const actions = useRoomActions({
    gs, fx, soundMuted: state.soundMuted, setBathMode, setShowFood, setShowShop, setShowPlay, setHappyPulseId, closeOverlays
  });

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    if (!state.isSleeping || !activePlayer) return;
    const id = window.setInterval(() => fx.spawnEmojis(['\uD83D\uDCA4', '\u2728'], '#B7A9F0', 1), 1900);
    return () => window.clearInterval(id);
  }, [activePlayer, state.isSleeping, fx.spawnEmojis]);

  // Celebrate incoming partner kisses/hugs (banner + hearts + joy pulse + sound).
  useEffect(() => {
    const ev = state.lastAffection;
    if (!ev || !activePlayer || ev.id === lastSeenAffectionRef.current) return;
    lastSeenAffectionRef.current = ev.id;
    const isFresh = Date.now() - ev.sentAt < 120_000;
    if (ev.from === activePlayer.name || !isFresh) return;

    const meta = GAME_CONFIG.affectionMeta[ev.type];
    setAffectionBanner(`${meta.emoji} ${ev.from} ${meta.receivedVerb}`);
    setHappyPulseId((n) => n + 1);
    playSound('affection', state.soundMuted);
    fx.spawnEmojis(meta.particleEmojis, meta.color, 8);
    const tid = window.setTimeout(() => setAffectionBanner(null), GAME_CONFIG.couple.affectionBannerMs);
    return () => window.clearTimeout(tid);
  }, [activePlayer, fx.spawnEmojis, state.lastAffection, state.soundMuted]);

  const handleUnlockPlayer = useCallback((playerId: string) => {
    const saved = saveDevicePlayer(playerId);
    if (!saved) return;
    setActivePlayer(saved);
    setShowSwitcher(false);
    playSound('tap', state.soundMuted);
    fx.showToast(`Welcome, ${saved.emoji} ${saved.name}!`);
  }, [fx.showToast, state.soundMuted]);

  const handleLockRoom = useCallback(() => {
    clearDeviceProfile();
    setShowSwitcher(false);
    setActivePlayer(null);
  }, []);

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
  const showRevive = Boolean(activePlayer && displayStreak.pendingBrokenCount && displayStreak.revivesLeft > 0);
  const anyModal = showFood || showShop || showPlay || showNote || showLog || showSwitcher || showRevive || !activePlayer;

  return (
    <div className="flex h-[100dvh] w-full items-center justify-center sm:p-4" style={{ background: `linear-gradient(180deg, ${df.outerBgTop}, ${df.outerBgBottom})` }}>
      <main ref={frameRef} className="relative h-full w-full overflow-hidden sm:h-[min(860px,calc(100dvh-2rem))] sm:max-w-[430px] sm:rounded-[38px] sm:border-[6px]" style={{ borderColor: df.frameBorder, boxShadow: `0 24px 60px ${df.frameShadow}` }}>
        <RoomBackdrop isSleeping={state.isSleeping} equippedRoom={state.equippedRoom} />
        <StickyNoteWidget note={state.stickyNote} onOpen={() => { playSound('tap', state.soundMuted); setShowNote(true); }} />
        <PetCanvas isSleeping={state.isSleeping} equippedWardrobe={state.equippedWardrobe} happyPulseId={happyPulseId} onCustomModelStatus={setUsingCustomGlb} onExportReady={(fn) => { exportFnRef.current = fn; }} onTouchPart={actions.handleTouchPart} />
        {bathMode && <BathBubbles bubbles={fx.bubbles} onPop={actions.handlePopBubble} />}
        <ParticleLayer particles={fx.particles} />
        {affectionBanner && <div className="toast-pop pointer-events-none absolute left-1/2 top-[154px] z-30 whitespace-nowrap rounded-full border border-[#F2B8CB] bg-[#FFE4EC]/95 px-3.5 py-1 text-xs font-extrabold text-[#9A2D54] shadow-md backdrop-blur-md">{affectionBanner}</div>}
        {fx.toast && <div key={fx.toast.id} className="toast-pop pointer-events-none absolute left-1/2 top-[180px] z-30 whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-extrabold shadow-md backdrop-blur-md" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}>{fx.toast.text}</div>}
        <TopHud
          level={state.level} xpProgress={xpProgress} coins={state.coins} needs={displayNeeds} streak={displayStreak}
          activePlayer={activePlayer} syncStatus={syncStatus} soundMuted={state.soundMuted} isExporting={isExporting} usingCustomGlb={usingCustomGlb}
          onToggleMute={() => { if (state.soundMuted) playSound('tap', false); gs.toggleMute(); }}
          onOpenLog={() => { playSound('tap', state.soundMuted); closeOverlays(); setShowLog(true); }}
          onSwitchPlayer={() => { playSound('tap', state.soundMuted); setShowSwitcher(true); }}
          onPressStreak={() => { playSound('tap', state.soundMuted); fx.showToast(`${displayStreak.count}-day streak \u2022 ${displayStreak.revivesLeft}/${COUPLE_CONFIG.revivesPerMonth} revives left`); }}
          onExportGlb={handleExportGlb}
        />
        {!anyModal && <AffectionButton onSend={actions.handleSendAffection} />}
        {showFood && <FoodTray coins={state.coins} onFeed={actions.handleFeed} onClose={() => setShowFood(false)} />}
        {showShop && <ShopModal coins={state.coins} ownedItems={state.ownedItems} equippedWardrobe={state.equippedWardrobe} equippedRoom={state.equippedRoom} onBuyOrEquip={actions.handleBuyOrEquip} onClose={() => setShowShop(false)} />}
        {showNote && <StickyNoteModal note={state.stickyNote} onSave={actions.handleSaveNote} onClose={() => setShowNote(false)} />}
        {showLog && <ActivityLogModal items={state.activityLog} onClose={() => setShowLog(false)} />}
        {showPlay && <MiniGameModal highScore={state.highScore} soundMuted={state.soundMuted} onComplete={actions.handleMiniGameComplete} onClose={() => setShowPlay(false)} />}
        {showRevive && <ReviveStreakModal brokenCount={displayStreak.pendingBrokenCount!} revivesLeft={displayStreak.revivesLeft} onRevive={actions.handleReviveStreak} onStartFresh={actions.handleStartFreshStreak} />}
        {showSwitcher && activePlayer && <PlayerGateModal mode="switch" currentPlayer={activePlayer} onUnlock={handleUnlockPlayer} onLock={handleLockRoom} onClose={() => setShowSwitcher(false)} />}
        {!activePlayer && <PlayerGateModal mode="gate" currentPlayer={null} onUnlock={handleUnlockPlayer} />}
        <ActionBar activeAction={activeAction} onSelectAction={actions.handleSelectAction} />
      </main>
    </div>
  );
}

export default App;
