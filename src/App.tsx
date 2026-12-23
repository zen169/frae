import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionBar } from './components/hud/ActionBar';
import { BathBubbles } from './components/hud/BathBubbles';
import { ParticleLayer } from './components/hud/ParticleLayer';
import { SideFloatingButtons } from './components/hud/SideFloatingButtons';
import { TopHud } from './components/hud/TopHud';
import { KitchenFoodTray } from './components/kitchen/KitchenFoodTray';
import { ActivityLogModal } from './components/modals/ActivityLogModal';
import { MiniGameModal } from './components/modals/MiniGameModal';
import { PlayerGateModal } from './components/modals/PlayerGateModal';
import { ReviveStreakModal } from './components/modals/ReviveStreakModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { ShopModal } from './components/modals/ShopModal';
import { StickyNoteModal } from './components/modals/StickyNoteModal';
import { PetCanvas } from './components/pet/PetCanvas';
import { RoomBackdrop } from './components/room/RoomBackdrop';
import { RoomTransitionOverlay } from './components/room/RoomTransitionOverlay';
import { WardrobeOverlay } from './components/wardrobe/WardrobeOverlay';
import { GAME_CONFIG } from './config/gameConfig';
import { THEME_CONFIG } from './config/themeConfig';
import { useGameState } from './hooks/useGameState';
import { useRoomActions } from './hooks/useRoomActions';
import { useRoomEffects } from './hooks/useRoomEffects';
import type { ActiveRoom, CouplePlayer, ShopItem, ShopTab, UiMode, WardrobeSlot } from './types/game';
import { clearDeviceProfile, loadDevicePlayer, saveDevicePlayer } from './utils/deviceProfile';
import { playSound, unlockAudio } from './utils/sound';

const READ_LOG_KEY = 'frae_last_read_log_at', READ_NOTE_KEY = 'frae_last_read_note_at';
const readTs = (k: string) => { try { return Number(localStorage.getItem(k) ?? '0') || 0; } catch { return 0; } };
const writeTs = (k: string, v: number) => { try { localStorage.setItem(k, String(v)); } catch { /* ignore */ } };

export function App() {
  const [activePlayer, setActivePlayer] = useState<CouplePlayer | null>(() => loadDevicePlayer());
  const gs = useGameState(activePlayer);
  const { state, displayNeeds, displayStreak, syncStatus, xpProgress } = gs;
  const frameRef = useRef<HTMLDivElement>(null), fx = useRoomEffects(frameRef);
  const exportFnRef = useRef<(() => Promise<void>) | null>(null);
  const lastSeenAffectionRef = useRef<string | null>(state.lastAffection?.id ?? null);
  const isFoodHoveringRef = useRef(false), foodPointerRef = useRef({ x: 0, y: 0 });

  const [activeRoom, setActiveRoom] = useState<ActiveRoom>(() => (state.isSleeping ? 'bedroom' : 'house'));
  const [visualRoom, setVisualRoom] = useState<ActiveRoom>(() => (state.isSleeping ? 'bedroom' : 'house'));
  const [uiMode, setUiMode] = useState<UiMode>('room'), [isOnBed, setIsOnBed] = useState<boolean>(() => state.isSleeping);
  const [wardrobeCategory, setWardrobeCategory] = useState<WardrobeSlot>('hat'), [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [bathMode, setBathMode] = useState(false), [showShop, setShowShop] = useState(false), [shopTab, setShopTab] = useState<ShopTab>('food');
  const [showPlay, setShowPlay] = useState(false), [showNote, setShowNote] = useState(false), [showLog, setShowLog] = useState(false);
  const [showSettings, setShowSettings] = useState(false), [showSwitcher, setShowSwitcher] = useState(false);
  const [lastReadLogAt, setLastReadLogAt] = useState(() => readTs(READ_LOG_KEY)), [lastReadNoteAt, setLastReadNoteAt] = useState(() => readTs(READ_NOTE_KEY));
  const [affectionBanner, setAffectionBanner] = useState<string | null>(null), [happyPulseId, setHappyPulseId] = useState(0);
  const [eatingTrigger, setEatingTrigger] = useState(0), [usingCustomGlb, setUsingCustomGlb] = useState(false), [isExporting, setIsExporting] = useState(false);

  const closeOverlays = useCallback(() => {
    setShowShop(false); setShowNote(false); setShowLog(false); setShowSettings(false);
    setUiMode('room'); setBathMode(false); fx.clearBubbles();
  }, [fx.clearBubbles]);

  const actions = useRoomActions({ gs, fx, soundMuted: state.soundMuted, setBathMode, setShowShop, setShowPlay, setHappyPulseId, setEatingTrigger, closeOverlays });
  useEffect(() => { const u = () => unlockAudio(); window.addEventListener('pointerdown', u, { once: true, passive: true }); return () => window.removeEventListener('pointerdown', u); }, []);
  useEffect(() => {
    if (!state.isSleeping || !activePlayer) return;
    const id = window.setInterval(() => fx.spawnEmojis(['\uD83D\uDCA4', '\u2728'], '#B7A9F0', 1), 1900);
    return () => window.clearInterval(id);
  }, [activePlayer, state.isSleeping, fx.spawnEmojis]);
  useEffect(() => {
    const ev = state.lastAffection;
    if (!ev || !activePlayer || ev.id === lastSeenAffectionRef.current) return;
    lastSeenAffectionRef.current = ev.id;
    if (ev.from === activePlayer.name || Date.now() - ev.sentAt >= 120_000) return;
    const meta = GAME_CONFIG.affectionMeta[ev.type];
    setAffectionBanner(`${meta.emoji} ${ev.from} ${meta.receivedVerb}`); setHappyPulseId((n) => n + 1);
    playSound('affection', state.soundMuted); fx.spawnEmojis(meta.particleEmojis, meta.color, 8);
    const tid = window.setTimeout(() => setAffectionBanner(null), GAME_CONFIG.couple.affectionBannerMs);
    return () => window.clearTimeout(tid);
  }, [activePlayer, fx.spawnEmojis, state.lastAffection, state.soundMuted]);

  const handleOpenShop = useCallback((tab: ShopTab = 'food') => { playSound('tap', state.soundMuted); closeOverlays(); setShopTab(tab); setShowShop(true); }, [closeOverlays, state.soundMuted]);
  const handleSelectRoom = useCallback((room: ActiveRoom) => {
    playSound('tap', state.soundMuted); closeOverlays(); setActiveRoom(room);
    if (room !== 'bedroom') {
      setIsOnBed(false);
      if (state.isSleeping) { gs.toggleSleep(); fx.showToast('Good morning, Freya!'); }
    }
    if (room === 'toilet') { setBathMode(true); fx.spawnBathBubbles(); fx.showToast('Tap the bubbles to wash Freya!'); }
  }, [closeOverlays, fx, gs, state.isSleeping, state.soundMuted]);

  const handleSetOnBed = useCallback((onBed: boolean) => {
    setIsOnBed(onBed);
    if (!onBed && state.isSleeping) { gs.toggleSleep(); fx.showToast('Good morning, Freya!'); }
  }, [fx.showToast, gs.toggleSleep, state.isSleeping]);
  const handleToggleLamp = useCallback(() => {
    playSound('tap', state.soundMuted);
    const sleeping = gs.toggleSleep();
    if (sleeping) setIsOnBed(true);
    fx.showToast(sleeping ? 'Sweet dreams, Freya!' : 'Good morning, Freya!');
  }, [fx.showToast, gs.toggleSleep, state.soundMuted]);
  const handleClickBedroomBed = useCallback(() => { playSound('tap', state.soundMuted); setIsOnBed(true); setHappyPulseId((n) => n + 1); fx.showToast('Cozy on the bed!'); }, [fx.showToast, state.soundMuted]);
  const handleOpenWardrobe = useCallback(() => { playSound('tap', state.soundMuted); closeOverlays(); if (state.isSleeping) gs.toggleSleep(); setIsOnBed(false); setWardrobeCategory('hat'); setPreviewItemId(state.equippedWardrobe.hat ?? null); setUiMode('wardrobe'); }, [closeOverlays, gs, state.equippedWardrobe.hat, state.isSleeping, state.soundMuted]);
  const handleSelectWardrobeCategory = useCallback((slot: WardrobeSlot) => { playSound('tap', state.soundMuted); setWardrobeCategory(slot); setPreviewItemId(state.equippedWardrobe[slot] ?? null); }, [state.equippedWardrobe, state.soundMuted]);
  const handleWardrobeEquipOrBuy = useCallback((item: ShopItem | null, slot: WardrobeSlot) => {
    if (item === null) { gs.setWardrobeSlot(slot, null); playSound('tap', state.soundMuted); fx.showToast('Removed item'); return; }
    if (state.ownedItems.includes(item.id)) { gs.setWardrobeSlot(slot, item.id); playSound('tap', state.soundMuted); fx.showToast(`Equipped ${item.name}!`); return; }
    actions.handleBuyOrEquip(item);
  }, [actions, fx.showToast, gs.setWardrobeSlot, state.ownedItems, state.soundMuted]);

  const handleOpenLog = useCallback(() => { const now = Date.now(); playSound('tap', state.soundMuted); closeOverlays(); setLastReadLogAt(now); writeTs(READ_LOG_KEY, now); setShowLog(true); }, [closeOverlays, state.soundMuted]);
  const handleOpenNote = useCallback(() => { const now = Date.now(); playSound('tap', state.soundMuted); closeOverlays(); setLastReadNoteAt(now); writeTs(READ_NOTE_KEY, now); setShowNote(true); }, [closeOverlays, state.soundMuted]);
  const handleUnlockPlayer = useCallback((id: string) => { const saved = saveDevicePlayer(id); if (!saved) return; setActivePlayer(saved); setShowSwitcher(false); playSound('tap', state.soundMuted); fx.showToast(`Welcome, ${saved.emoji} ${saved.name}!`); }, [fx.showToast, state.soundMuted]);
  const handleLockRoom = useCallback(() => { clearDeviceProfile(); setShowSettings(false); setShowSwitcher(false); setActivePlayer(null); }, []);
  const handleExportGlb = useCallback(async () => {
    if (!exportFnRef.current || isExporting) return;
    playSound('tap', state.soundMuted); setIsExporting(true);
    try { await exportFnRef.current(); fx.showToast('Downloaded freya-template.glb'); } catch { fx.showToast('Export failed \u2014 please try again'); } finally { setIsExporting(false); }
  }, [fx.showToast, isExporting, state.soundMuted]);

  const df = THEME_CONFIG.desktopFrame, hud = THEME_CONFIG.hud;
  const newestLog = state.activityLog[0], isWardrobe = uiMode === 'wardrobe';
  const hasUnreadLog = Boolean(newestLog && newestLog.createdAt > lastReadLogAt && (!activePlayer || newestLog.actor !== activePlayer.name));
  const hasUnreadNote = Boolean(state.stickyNote.text.trim() && state.stickyNote.updatedAt > lastReadNoteAt && (!activePlayer || state.stickyNote.author !== activePlayer.name));
  const showRevive = Boolean(activePlayer && displayStreak.pendingBrokenCount && displayStreak.revivesLeft > 0);
  const anyModal = showShop || showPlay || showNote || showLog || showSettings || showSwitcher || showRevive || !activePlayer;
  const effectiveWardrobe = isWardrobe ? { ...state.equippedWardrobe, [wardrobeCategory]: previewItemId } : state.equippedWardrobe;

  return (
    <div className="flex h-[100dvh] w-full items-center justify-center sm:p-4" style={{ background: `linear-gradient(180deg, ${df.outerBgTop}, ${df.outerBgBottom})` }}>
      <main ref={frameRef} className="relative h-full w-full overflow-hidden sm:h-[min(860px,calc(100dvh-2rem))] sm:max-w-[430px] sm:rounded-[38px] sm:border-[6px]" style={{ borderColor: df.frameBorder, boxShadow: `0 24px 60px ${df.frameShadow}` }}>
        <RoomBackdrop isSleeping={state.isSleeping} activeRoom={visualRoom} equippedRoom={state.equippedRoom} />
        <PetCanvas
          activeRoom={visualRoom} isSleeping={state.isSleeping} isWardrobe={isWardrobe} isOnBed={isOnBed} needs={displayNeeds}
          equippedWardrobe={effectiveWardrobe} equippedDecorByRoom={state.equippedDecorByRoom} isFoodHoveringRef={isFoodHoveringRef}
          foodPointerRef={foodPointerRef} eatingTrigger={eatingTrigger} happyPulseId={happyPulseId} soundMuted={state.soundMuted}
          onSetOnBed={handleSetOnBed} onClickBedroomBed={handleClickBedroomBed} onClickBedroomLamp={handleToggleLamp}
          onClickBedroomCabinet={handleOpenWardrobe} onCustomModelStatus={setUsingCustomGlb}
          onExportReady={(fn) => { exportFnRef.current = fn; }} onTouchPart={actions.handleTouchPart}
        />
        <RoomTransitionOverlay activeRoom={activeRoom} isSleeping={state.isSleeping} onSwapRoom={setVisualRoom} />
        {bathMode && <BathBubbles bubbles={fx.bubbles} onPop={actions.handlePopBubble} />}
        <ParticleLayer particles={fx.particles} />
        {affectionBanner && <div className="toast-pop pointer-events-none absolute left-1/2 top-[90px] z-30 whitespace-nowrap rounded-full border border-[#EBB0A3] bg-[#FBE6E0]/95 px-3.5 py-1 text-xs font-bold text-[#943B2E] shadow-md backdrop-blur-md">{affectionBanner}</div>}
        {fx.toast && <div key={fx.toast.id} className="toast-pop pointer-events-none absolute left-1/2 top-[118px] z-30 whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-bold shadow-md backdrop-blur-md" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}>{fx.toast.text}</div>}

        {!isWardrobe && (
          <TopHud level={state.level} xpProgress={xpProgress} coins={state.coins} streak={displayStreak} hasUnreadLog={hasUnreadLog} onOpenLog={handleOpenLog} onOpenSettings={() => { playSound('tap', state.soundMuted); closeOverlays(); setShowSettings(true); }} onPressStreak={() => playSound('tap', state.soundMuted)} />
        )}
        {!isWardrobe && !anyModal && <SideFloatingButtons hasUnreadNote={hasUnreadNote} onOpenNote={handleOpenNote} onSendAffection={actions.handleSendAffection} />}
        {activeRoom === 'kitchen' && !isWardrobe && !anyModal && <KitchenFoodTray foodInventory={state.foodInventory} frameRef={frameRef} isFoodHoveringRef={isFoodHoveringRef} foodPointerRef={foodPointerRef} onFeed={actions.handleFeedFromInventory} onOpenFoodShop={() => handleOpenShop('food')} />}
        {isWardrobe && !anyModal && <WardrobeOverlay coins={state.coins} ownedItems={state.ownedItems} equippedWardrobe={state.equippedWardrobe} activeCategory={wardrobeCategory} previewItemId={previewItemId} onSelectCategory={handleSelectWardrobeCategory} onChangePreview={setPreviewItemId} onEquipOrBuy={handleWardrobeEquipOrBuy} onClose={() => { playSound('tap', state.soundMuted); setUiMode('room'); }} />}
        {showShop && <ShopModal coins={state.coins} ownedItems={state.ownedItems} foodInventory={state.foodInventory} equippedWardrobe={state.equippedWardrobe} equippedDecorByRoom={state.equippedDecorByRoom} initialTab={shopTab} initialRoom={activeRoom} onBuyFood={actions.handleBuyFood} onBuyOrEquip={actions.handleBuyOrEquip} onClose={() => setShowShop(false)} />}
        {showNote && <StickyNoteModal note={state.stickyNote} onSave={(text, color) => { const now = Date.now(); setLastReadNoteAt(now); writeTs(READ_NOTE_KEY, now); actions.handleSaveNote(text, color); }} onClose={() => setShowNote(false)} />}
        {showLog && <ActivityLogModal items={state.activityLog} onClose={() => setShowLog(false)} />}
        {showSettings && <SettingsModal activePlayer={activePlayer} syncStatus={syncStatus} soundMuted={state.soundMuted} isExporting={isExporting} usingCustomGlb={usingCustomGlb} onToggleMute={() => { if (state.soundMuted) playSound('tap', false); gs.toggleMute(); }} onSwitchPlayer={() => { playSound('tap', state.soundMuted); setShowSettings(false); setShowSwitcher(true); }} onLockRoom={handleLockRoom} onExportGlb={handleExportGlb} onClose={() => setShowSettings(false)} />}
        {showPlay && <MiniGameModal highScore={state.highScore} soundMuted={state.soundMuted} onComplete={actions.handleMiniGameComplete} onClose={() => setShowPlay(false)} />}
        {showRevive && <ReviveStreakModal brokenCount={displayStreak.pendingBrokenCount!} revivesLeft={displayStreak.revivesLeft} onRevive={actions.handleReviveStreak} onStartFresh={actions.handleStartFreshStreak} />}
        {showSwitcher && activePlayer && <PlayerGateModal mode="switch" currentPlayer={activePlayer} onUnlock={handleUnlockPlayer} onLock={handleLockRoom} onClose={() => setShowSwitcher(false)} />}
        {!activePlayer && <PlayerGateModal mode="gate" currentPlayer={null} onUnlock={handleUnlockPlayer} />}
        {!isWardrobe && <ActionBar activeRoom={activeRoom} isShopOpen={showShop} needs={displayNeeds} onOpenShop={() => handleOpenShop('food')} onOpenMiniGame={() => { playSound('tap', state.soundMuted); closeOverlays(); setShowPlay(true); }} onSelectRoom={handleSelectRoom} />}
      </main>
    </div>
  );
}

export default App;
