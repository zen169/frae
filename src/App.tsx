import { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeHubModal } from './components/arcade/ArcadeHubModal';
import { MultiplayerGameModal } from './components/arcade/MultiplayerGameModal';
import { MultiplayerInviteBanner } from './components/arcade/MultiplayerInviteBanner';
import { MultiplayerWaitingModal } from './components/arcade/MultiplayerWaitingModal';
import { SoloGameModal, type PlayableSoloGameId } from './components/arcade/SoloGameModal';
import { BathOverlay } from './components/bath/BathOverlay';
import { DecorateOverlay } from './components/decorate/DecorateOverlay';
import { ActionBar } from './components/hud/ActionBar';
import { BathBubbles } from './components/hud/BathBubbles';
import { ParticleLayer } from './components/hud/ParticleLayer';
import { SideFloatingButtons } from './components/hud/SideFloatingButtons';
import { SpotifyMiniPlayer } from './components/hud/SpotifyMiniPlayer';
import { TopHud } from './components/hud/TopHud';
import { FoodStoreOverlay } from './components/kitchen/FoodStoreOverlay';
import { KitchenFoodTray } from './components/kitchen/KitchenFoodTray';
import { ActivityLogModal } from './components/modals/ActivityLogModal';
import { LevelRoadmapModal } from './components/modals/LevelRoadmapModal';
import { LevelUpOverlay } from './components/hud/LevelUpOverlay';
import { PlayerGateModal } from './components/modals/PlayerGateModal';
import { RadioModal } from './components/modals/RadioModal';
import { ReviveStreakModal } from './components/modals/ReviveStreakModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { StickyNoteModal } from './components/modals/StickyNoteModal';
import { WhatsNewModal } from './components/modals/WhatsNewModal';
import type { RoomWhipState } from './components/pet/CameraRig';
import { PetCanvas } from './components/pet/PetCanvas';
import { RoomBackdrop } from './components/room/RoomBackdrop';
import { RoomTransitionOverlay } from './components/room/RoomTransitionOverlay';
import { WardrobeOverlay } from './components/wardrobe/WardrobeOverlay';
import { APP_VERSION } from './config/changelogConfig';
import { GAME_CONFIG } from './config/gameConfig';
import { isGameUnlocked } from './config/levelRewardsConfig';
import { THEME_CONFIG } from './config/themeConfig';
import { useAppUpdates } from './hooks/useAppUpdates';
import { useBathSession } from './hooks/useBathSession';
import { useGameState } from './hooks/useGameState';
import { useMoodAudio } from './hooks/useMoodAudio';
import { useMultiplayerGame } from './hooks/useMultiplayerGame';
import { usePoseCommands } from './hooks/usePoseCommands';
import { useRoomActions } from './hooks/useRoomActions';
import { useRoomEffects } from './hooks/useRoomEffects';
import { useToiletSequence } from './hooks/useToiletSequence';
import type { ActiveRoom, CouplePlayer, FeedingEvent, FoodItem, ShopItem, UiMode, WardrobeSlot } from './types/game';
import { isDefaultDecorSelection } from './utils/catalogLoaders';
import { clearDeviceProfile, loadDevicePlayer, saveDevicePlayer } from './utils/deviceProfile';
import { GAME_ICONS } from './utils/iconRegistry';
import { createFoodDragVisualRef, type KitchenPlateSlotRef } from './utils/kitchenTray3D';
import { playSound, unlockAudio } from './utils/sound';
import { parseSpotifyEmbed } from './utils/spotifyEmbed';
import { GameIcon } from './components/shared/GameIcon';

const READ_LOG_KEY = 'frae_last_read_log_at', READ_NOTE_KEY = 'frae_last_read_note_at', ROOM_ORDER: readonly ActiveRoom[] = ['house', 'kitchen', 'toilet', 'bedroom'];
const readTs = (k: string) => { try { return Number(localStorage.getItem(k) ?? '0') || 0; } catch { return 0; } }, writeTs = (k: string, v: number) => { try { localStorage.setItem(k, String(v)); } catch { /* ignore */ } }, noopModelStatus = () => {};
export function App() {
  const [activePlayer, setActivePlayer] = useState<CouplePlayer | null>(() => loadDevicePlayer());
  const gs = useGameState(activePlayer);
  const { state, displayNeeds, displayStreak, syncStatus, xpProgress } = gs;
  const frameRef = useRef<HTMLDivElement>(null), levelBadgeRef = useRef<HTMLButtonElement>(null), fx = useRoomEffects(frameRef);
  const lastSeenAffectionRef = useRef<string | null>(state.lastAffection?.id ?? null);
  const isFoodHoveringRef = useRef(false), isFoodAboveRef = useRef(false), foodPointerRef = useRef({ x: 0, y: 0 }), mouthScreenPosRef = useRef({ x: 0.5, y: 0.44, valid: false }), headScreenPosRef = useRef({ x: 0.5, y: 0.42, valid: false });
  const dragVisualRef = useRef(createFoodDragVisualRef()), traySlotsRef = useRef<Map<string, KitchenPlateSlotRef>>(new Map());
  const roomWhipRef = useRef<RoomWhipState>({ phase: 'idle', dir: 1, elapsedMs: 0 });

  const [activeRoom, setActiveRoom] = useState<ActiveRoom>(() => (state.isSleeping ? 'bedroom' : 'house')), [visualRoom, setVisualRoom] = useState<ActiveRoom>(() => (state.isSleeping ? 'bedroom' : 'house'));
  const [uiMode, setUiMode] = useState<UiMode>('room'), [isOnBed, setIsOnBed] = useState<boolean>(() => state.isSleeping);
  const [wardrobeCategory, setWardrobeCategory] = useState<WardrobeSlot>('hat'), [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [decorSlot, setDecorSlot] = useState<string | null>(null), [decorPreviewItemId, setDecorPreviewItemId] = useState<string | null>(null);
  const [bathMode, setBathMode] = useState(false), [showPlay, setShowPlay] = useState(false), [activeSoloGame, setActiveSoloGame] = useState<PlayableSoloGameId | null>(null), [showNote, setShowNote] = useState(false), [showRadio, setShowRadio] = useState(false);
  const [showLog, setShowLog] = useState(false), [showSettings, setShowSettings] = useState(false), [showSwitcher, setShowSwitcher] = useState(false), [showLevelRoadmap, setShowLevelRoadmap] = useState(false);
  const [lastReadLogAt, setLastReadLogAt] = useState(() => readTs(READ_LOG_KEY)), [lastReadNoteAt, setLastReadNoteAt] = useState(() => readTs(READ_NOTE_KEY)), [affectionBanner, setAffectionBanner] = useState<{ iconPath: string; text: string } | null>(null);
  const [draggedFood, setDraggedFood] = useState<FoodItem | null>(null);
  const [trayVersion, setTrayVersion] = useState(0);
  const bumpTrayVersion = useCallback(() => setTrayVersion((v) => v + 1), []);
  const [happyPulseId, setHappyPulseId] = useState(0), [feedingEvent, setFeedingEvent] = useState<FeedingEvent | null>(null), appUpdates = useAppUpdates(Boolean(activePlayer));
  const closeOverlays = useCallback(() => { setShowNote(false); setShowLog(false); setShowSettings(false); setShowRadio(false); setShowLevelRoadmap(false); setUiMode('room'); setDecorSlot(null); setDecorPreviewItemId(null); setBathMode(false); fx.clearBubbles(); }, [fx.clearBubbles]);

  const actions = useRoomActions({ gs, fx, soundMuted: state.soundMuted, setBathMode, setShowPlay, setHappyPulseId, setFeedingEvent, closeOverlays });
  const mp = useMultiplayerGame({
    activePlayer, syncedSession: state.activeMultiplayer, soundMuted: state.soundMuted,
    onPatchMultiplayer: gs.patchMultiplayer, onFinishArcadeReward: actions.handleArcadeReward, onShowToast: fx.showToast
  });
  const poseCmd = usePoseCommands({ soundMuted: state.soundMuted, showToast: fx.showToast, spawnParticles: fx.spawnParticles, headScreenPosRef, frameRef });
  const bath = useBathSession({ soundMuted: state.soundMuted, setUiMode, onFinishBath: actions.handleCompleteBath });
  const toilet = useToiletSequence({ activeRoom, soundMuted: state.soundMuted, onComplete: actions.handleCompleteToiletBooth });
  useEffect(() => { if (uiMode !== 'bath') bath.resetBathState(); }, [uiMode, bath.resetBathState]);
  useEffect(() => { const u = () => unlockAudio(); window.addEventListener('pointerdown', u, { once: true, passive: true }); return () => window.removeEventListener('pointerdown', u); }, []);
  useEffect(() => { if (state.isSleeping) setIsOnBed(true); }, [state.isSleeping]);
  useEffect(() => {
    const showSleepZzz = (state.isSleeping && visualRoom === 'bedroom') || (!state.isSleeping && poseCmd.commandedPose === 'sleep');
    if (!showSleepZzz || !activePlayer) return;
    const id = window.setInterval(() => {
      const hp = headScreenPosRef.current, rect = frameRef.current?.getBoundingClientRect();
      const cx = hp.valid && rect ? rect.left + hp.x * rect.width : undefined;
      const cy = hp.valid && rect ? rect.top + hp.y * rect.height : undefined;
      fx.spawnParticles([GAME_ICONS.sleepZzz], '#B7A9F0', 1, cx, cy);
    }, 1900);
    return () => window.clearInterval(id);
  }, [activePlayer, poseCmd.commandedPose, state.isSleeping, visualRoom, fx.spawnParticles]);
  useEffect(() => {
    const ev = state.lastAffection;
    if (!ev || !activePlayer || ev.id === lastSeenAffectionRef.current) return;
    lastSeenAffectionRef.current = ev.id;
    if (ev.from === activePlayer.name || Date.now() - ev.sentAt >= 120_000) return;
    const meta = GAME_CONFIG.affectionMeta[ev.type];
    setAffectionBanner({ iconPath: meta.iconPath, text: `${ev.from} ${meta.receivedVerb}` }); setHappyPulseId((n) => n + 1);
    playSound('affection', state.soundMuted); fx.spawnParticles(meta.particleIcons, meta.color, 8);
    const tid = window.setTimeout(() => setAffectionBanner(null), GAME_CONFIG.couple.affectionBannerMs);
    return () => window.clearTimeout(tid);
  }, [activePlayer, fx.spawnParticles, state.lastAffection, state.soundMuted]);

  const handleOpenDecorate = useCallback(() => { playSound('tap', state.soundMuted); closeOverlays(); setUiMode('decorate'); }, [closeOverlays, state.soundMuted]);
  const handleSelectDecorSlot = useCallback((slot: string) => {
    playSound('tap', state.soundMuted);
    setDecorSlot((prev) => { const next = prev === slot ? null : slot; setDecorPreviewItemId(next ? (state.equippedDecorByRoom[activeRoom]?.[next] ?? null) : null); return next; });
  }, [activeRoom, state.equippedDecorByRoom, state.soundMuted]);
  const handleDecorEquipOrBuy = useCallback((item: ShopItem | null, slot: string) => {
    if (item === null || item.isDefault || isDefaultDecorSelection(activeRoom, slot, item.id)) {
      gs.setRoomDecorSlot(activeRoom, slot, null); playSound('equip_decor', state.soundMuted);
      fx.showToast(item ? `Equipped ${item.name}!` : 'Reset to default'); return;
    }
    if (state.ownedItems.includes(item.id)) { gs.setRoomDecorSlot(activeRoom, slot, item.id); playSound('equip_decor', state.soundMuted); fx.showToast(`Equipped ${item.name}!`); return; }
    actions.handleBuyOrEquip(item);
  }, [actions, activeRoom, fx.showToast, gs.setRoomDecorSlot, state.ownedItems, state.soundMuted]);
  const handleOpenFoodStore = useCallback(() => { playSound('tap', state.soundMuted); closeOverlays(); setUiMode('foodStore'); }, [closeOverlays, state.soundMuted]);
  const handleClickBathroomTub = useCallback(() => { if (state.isSleeping) { fx.showToast('Freya is sleeping in the Bedroom'); return; } closeOverlays(); toilet.cancelToiletSequence(); poseCmd.clearPoseCommand(); bath.enterBath(); }, [bath.enterBath, closeOverlays, fx.showToast, poseCmd.clearPoseCommand, state.isSleeping, toilet.cancelToiletSequence]);
  const handleSwapRoom = useCallback((room: ActiveRoom, dir: 1 | -1) => { roomWhipRef.current = { phase: 'entry', dir, elapsedMs: 0 }; setVisualRoom(room); if (room !== 'bedroom' && !state.isSleeping) setIsOnBed(false); }, [state.isSleeping]);
  const handleSelectRoom = useCallback((room: ActiveRoom) => { playSound('tap', state.soundMuted); closeOverlays(); toilet.cancelToiletSequence(); poseCmd.clearPoseCommand(); if (room !== activeRoom) { roomWhipRef.current = { phase: 'exit', dir: ROOM_ORDER.indexOf(room) >= ROOM_ORDER.indexOf(activeRoom) ? 1 : -1, elapsedMs: 0 }; setActiveRoom(room); } }, [activeRoom, closeOverlays, poseCmd.clearPoseCommand, state.soundMuted, toilet.cancelToiletSequence]);
  const handleSetOnBed = useCallback((onBed: boolean) => { setIsOnBed(onBed); if (!onBed) poseCmd.clearSleepCommand(); if (!onBed && state.isSleeping) { gs.toggleSleep(); fx.showToast('Good morning, Freya!'); } }, [fx.showToast, gs.toggleSleep, poseCmd.clearSleepCommand, state.isSleeping]);
  const handleToggleLamp = useCallback(() => { playSound('lamp_click', state.soundMuted); poseCmd.clearPoseCommand(); const sleeping = gs.toggleSleep(); if (sleeping) setIsOnBed(true); fx.showToast(sleeping ? 'Sweet dreams, Freya!' : 'Good morning, Freya!'); }, [fx.showToast, gs.toggleSleep, poseCmd.clearPoseCommand, state.soundMuted]);
  const handleClickBedroomBed = useCallback(() => { playSound('land', state.soundMuted); poseCmd.clearSleepCommand(); setIsOnBed(true); setHappyPulseId((n) => n + 1); fx.showToast('Cozy on the bed!'); }, [fx.showToast, poseCmd.clearSleepCommand, state.soundMuted]);
  const handleOpenWardrobe = useCallback(() => { closeOverlays(); poseCmd.clearPoseCommand(); if (state.isSleeping) gs.toggleSleep(); setIsOnBed(false); setWardrobeCategory('hat'); setPreviewItemId(state.equippedWardrobe.hat ?? null); setUiMode('wardrobe'); }, [closeOverlays, gs, poseCmd.clearPoseCommand, state.equippedWardrobe.hat, state.isSleeping]);
  const handleSelectWardrobeCategory = useCallback((slot: WardrobeSlot) => { playSound('tap', state.soundMuted); setWardrobeCategory(slot); setPreviewItemId(state.equippedWardrobe[slot] ?? null); }, [state.equippedWardrobe, state.soundMuted]);
  const handleWardrobeEquipOrBuy = useCallback((item: ShopItem | null, slot: WardrobeSlot) => {
    if (item === null) { gs.setWardrobeSlot(slot, null); playSound('equip_cloth', state.soundMuted); fx.showToast('Removed item'); return; }
    if (state.ownedItems.includes(item.id)) { gs.setWardrobeSlot(slot, item.id); playSound('equip_cloth', state.soundMuted); fx.showToast(`Equipped ${item.name}!`); return; }
    actions.handleBuyOrEquip(item);
  }, [actions, fx.showToast, gs.setWardrobeSlot, state.ownedItems, state.soundMuted]);

  const handleOpenLog = useCallback(() => { const now = Date.now(); playSound('tap', state.soundMuted); closeOverlays(); setLastReadLogAt(now); writeTs(READ_LOG_KEY, now); setShowLog(true); }, [closeOverlays, state.soundMuted]);
  const handleOpenNote = useCallback(() => { const now = Date.now(); playSound('tap', state.soundMuted); closeOverlays(); setLastReadNoteAt(now); writeTs(READ_NOTE_KEY, now); setShowNote(true); }, [closeOverlays, state.soundMuted]);
  const handleUnlockPlayer = useCallback((id: string) => { const saved = saveDevicePlayer(id); if (!saved) return; setActivePlayer(saved); setShowSwitcher(false); playSound('tap', state.soundMuted); fx.showToast(`Welcome, ${saved.name}!`); }, [fx.showToast, state.soundMuted]);
  const handleLockRoom = useCallback(() => { clearDeviceProfile(); setShowSettings(false); setShowSwitcher(false); setActivePlayer(null); }, []);

  const df = THEME_CONFIG.desktopFrame, hud = THEME_CONFIG.hud, newestLog = state.activityLog[0];
  const isWardrobe = uiMode === 'wardrobe', isDecorate = uiMode === 'decorate', isFoodStore = uiMode === 'foodStore', isBath = uiMode === 'bath', isFullScreenOverlay = isWardrobe || isDecorate || isFoodStore, isModeOverlay = isFullScreenOverlay || isBath;
  const hasUnreadLog = Boolean(newestLog && newestLog.createdAt > lastReadLogAt && (!activePlayer || newestLog.actor !== activePlayer.name)), hasUnreadNote = Boolean(state.stickyNote.text.trim() && state.stickyNote.updatedAt > lastReadNoteAt && (!activePlayer || state.stickyNote.author !== activePlayer.name));
  const showRevive = Boolean(activePlayer && displayStreak.pendingBrokenCount && displayStreak.revivesLeft > 0), spotifyParsed = state.radioSpotifyUrl ? parseSpotifyEmbed(state.radioSpotifyUrl) : null;
  const anyModal = showPlay || Boolean(activeSoloGame) || showNote || showLog || showSettings || showRadio || showSwitcher || showLevelRoadmap || showRevive || Boolean(gs.levelUpEvent) || Boolean(mp.liveGameSession) || Boolean(mp.waitingSession) || Boolean(appUpdates.whatsNew) || !activePlayer;
  useMoodAudio({ bgmMuted: state.bgmMuted, bgmVolume: state.bgmVolume, hasSpotifyRadio: Boolean(spotifyParsed), soundMuted: state.soundMuted, sfxVolume: state.sfxVolume, activeRoom: visualRoom, isSleeping: state.isSleeping, isWardrobe, uiMode, toiletPhase: toilet.toiletPhase, anyModal, needs: displayNeeds });
  const handleOpenRadio = useCallback(() => { playSound('tap', state.soundMuted); closeOverlays(); setShowRadio(true); }, [closeOverlays, state.soundMuted]), handleSetRadio = useCallback((url: string | null) => { gs.setRadioTrack(url); playSound('tap', state.soundMuted); fx.showToast(url ? 'Spotify Radio updated!' : 'Playing cozy game music!'); }, [fx.showToast, gs.setRadioTrack, state.soundMuted]);
  const effectiveWardrobe = isWardrobe ? { ...state.equippedWardrobe, [wardrobeCategory]: previewItemId } : state.equippedWardrobe, effectiveDecorByRoom = isDecorate && decorSlot ? { ...state.equippedDecorByRoom, [visualRoom]: { ...(state.equippedDecorByRoom[visualRoom] ?? {}), [decorSlot]: decorPreviewItemId } } : state.equippedDecorByRoom;
  return (
    <div className="flex h-[100dvh] w-full items-center justify-center sm:p-4" style={{ background: `linear-gradient(180deg, ${df.outerBgTop}, ${df.outerBgBottom})` }}>
      <main ref={frameRef} className="relative h-full w-full overflow-hidden sm:h-[min(860px,calc(100dvh-2rem))] sm:max-w-[430px] sm:rounded-[38px] sm:border-[6px]" style={{ borderColor: df.frameBorder, boxShadow: `0 24px 60px ${df.frameShadow}` }}>
        <RoomBackdrop isSleeping={state.isSleeping} activeRoom={visualRoom} equippedRoom={state.equippedRoom} />
        <PetCanvas
          activeRoom={visualRoom} isSleeping={state.isSleeping} isWardrobe={isWardrobe} isDecorate={isDecorate} isFoodStore={isFoodStore} isBath={isBath}
          roomWhipRef={roomWhipRef}
          bathState={{ sessionEpoch: bath.sessionEpoch, hasToRinse: bath.hasToRinse, dropSplashTrigger: bath.dropSplashTrigger, wetShakeTrigger: bath.wetShakeTrigger, soapDragRef: bath.soapDragRef, showerXLocalRef: bath.showerXLocalRef, isSprayingRef: bath.isSprayingRef, isBeingSoapedRef: bath.isBeingSoapedRef, isDraggingBathControlRef: bath.isDraggingBathControlRef, scrubWiggleRef: bath.scrubWiggleRef, dirtFadeRef: bath.dirtFadeRef, scrubbedCountRef: bath.scrubbedCountRef, rinsedFoamRef: bath.rinsedFoamRef, onHasToRinseChange: bath.setHasToRinse, onCompleteRinse: bath.completeBathRinse }}
          toiletPhase={toilet.toiletPhase} activeDecorSlot={decorSlot} isOnBed={isOnBed} needs={displayNeeds}
          equippedWardrobe={effectiveWardrobe} equippedDecorByRoom={effectiveDecorByRoom} isFoodHoveringRef={isFoodHoveringRef} isFoodAboveRef={isFoodAboveRef}
          foodPointerRef={foodPointerRef} mouthScreenPosRef={mouthScreenPosRef} headScreenPosRef={headScreenPosRef} dragVisualRef={dragVisualRef} traySlotsRef={traySlotsRef} trayVersion={trayVersion} showKitchenPlates={!isModeOverlay && !anyModal} draggedFood={draggedFood} feedingEvent={feedingEvent} happyPulseId={happyPulseId} commandedPose={poseCmd.commandedPose} spinTrigger={poseCmd.spinTrigger} soundMuted={state.soundMuted} isPlayingMusic={Boolean(spotifyParsed) || !state.bgmMuted} isSpotifyActive={Boolean(spotifyParsed)}
          onSelectDecorSlot={handleSelectDecorSlot} onClickHouseRadio={handleOpenRadio} onClickKitchenFridge={handleOpenFoodStore} onClickBathroomTub={handleClickBathroomTub} onClickBathroomBooth={() => { if (state.isSleeping) { fx.showToast('Freya is sleeping in the Bedroom'); return; } poseCmd.clearPoseCommand(); toilet.startToiletSequence(); }}
          onSetOnBed={handleSetOnBed} onClickBedroomBed={handleClickBedroomBed} onClickBedroomLamp={handleToggleLamp}
          onClickBedroomCabinet={handleOpenWardrobe} onClearPoseCommand={poseCmd.clearPoseCommand} onCustomModelStatus={noopModelStatus}
          onTouchPart={(part, x, y) => { poseCmd.clearSleepCommand(); actions.handleTouchPart(part, x, y); }}
        />
        <RoomTransitionOverlay activeRoom={activeRoom} isSleeping={state.isSleeping} onSwapRoom={handleSwapRoom} />
        {bathMode && <BathBubbles bubbles={fx.bubbles} onPop={actions.handlePopBubble} />}
        <ParticleLayer particles={fx.particles} />
        {affectionBanner && <div className="toast-pop pointer-events-none absolute left-1/2 top-[90px] z-30 flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#EBB0A3] bg-[#FBE6E0]/95 px-3.5 py-1 text-xs font-bold text-[#943B2E] shadow-md backdrop-blur-md"><GameIcon src={affectionBanner.iconPath} size={16} /><span>{affectionBanner.text}</span></div>}
        {fx.toast && <div key={fx.toast.id} className="toast-pop pointer-events-none absolute left-1/2 top-[118px] z-30 whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-bold shadow-md backdrop-blur-md" style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}>{fx.toast.text}</div>}
        {appUpdates.updateToast && <div role="status" className="pointer-events-none absolute left-1/2 top-4 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#C9B9FA] bg-[#5F4EA3]/95 px-4 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-md">{appUpdates.updateToast}</div>}

        {!isFullScreenOverlay && <TopHud level={state.level} xpProgress={xpProgress} coins={state.coins} streak={displayStreak} hasUnreadLog={hasUnreadLog} unclaimedRewardCount={gs.unclaimedRewardCount} levelBadgeRef={levelBadgeRef} hideLevelBadge={Boolean(gs.levelUpEvent)} onOpenLevelRoadmap={() => { playSound('tap', state.soundMuted); closeOverlays(); setShowLevelRoadmap(true); }} onOpenLog={handleOpenLog} onOpenSettings={() => { playSound('tap', state.soundMuted); closeOverlays(); setShowSettings(true); }} onPressStreak={() => playSound('tap', state.soundMuted)} />}
        {spotifyParsed && activePlayer && <SpotifyMiniPlayer embedUrl={spotifyParsed.embedUrl} updatedBy={state.radioUpdatedBy} compactMode={isModeOverlay || anyModal} onOpenRadio={handleOpenRadio} onStop={() => handleSetRadio(null)} />}
        {activeRoom === 'house' && !isModeOverlay && !anyModal && <SideFloatingButtons level={state.level} hasUnreadNote={hasUnreadNote} commandedPose={poseCmd.commandedPose} onOpenNote={handleOpenNote} onSendAffection={(type) => { poseCmd.clearSleepCommand(); actions.handleSendAffection(type); }} onCommandPose={(cmd) => { if (state.isSleeping) { fx.showToast('Freya is sleeping in the Bedroom'); return; } poseCmd.handlePoseCommand(cmd); }} />}
        {activeRoom === 'kitchen' && !isModeOverlay && !anyModal && <KitchenFoodTray foodInventory={state.foodInventory} frameRef={frameRef} isFoodHoveringRef={isFoodHoveringRef} isFoodAboveRef={isFoodAboveRef} foodPointerRef={foodPointerRef} mouthScreenPosRef={mouthScreenPosRef} dragVisualRef={dragVisualRef} traySlotsRef={traySlotsRef} onTraySlotTopologyChange={bumpTrayVersion} isPetPresent={!state.isSleeping} soundMuted={state.soundMuted} onDragFoodChange={setDraggedFood} onFeed={(food, x, y, mode) => { poseCmd.clearSleepCommand(); actions.handleFeedFromInventory(food, x, y, mode); }} onBlockedFeed={() => fx.showToast('Freya is sleeping in the Bedroom')} onOpenFoodStore={handleOpenFoodStore} />}
        {isFoodStore && !anyModal && <FoodStoreOverlay level={state.level} coins={state.coins} foodInventory={state.foodInventory} soundMuted={state.soundMuted} onBuyFood={actions.handleBuyFood} onClose={() => { playSound('tap', state.soundMuted); setUiMode('room'); }} />}
        {isBath && !anyModal && <BathOverlay activeSoap={bath.activeSoap} soapDragRef={bath.soapDragRef} onSelectSoap={bath.selectSoap} onClose={bath.exitBath} />}
        {isWardrobe && !anyModal && <WardrobeOverlay coins={state.coins} ownedItems={state.ownedItems} equippedWardrobe={state.equippedWardrobe} activeCategory={wardrobeCategory} previewItemId={previewItemId} onSelectCategory={handleSelectWardrobeCategory} onChangePreview={setPreviewItemId} onEquipOrBuy={handleWardrobeEquipOrBuy} onClose={() => setUiMode('room')} />}
        {isDecorate && !anyModal && <DecorateOverlay activeRoom={activeRoom} coins={state.coins} ownedItems={state.ownedItems} equippedDecorByRoom={state.equippedDecorByRoom} selectedSlot={decorSlot} previewItemId={decorPreviewItemId} onChangePreview={setDecorPreviewItemId} onEquipOrBuy={handleDecorEquipOrBuy} onClose={() => { playSound('tap', state.soundMuted); setDecorSlot(null); setDecorPreviewItemId(null); setUiMode('room'); }} />}
        {showNote && <StickyNoteModal note={state.stickyNote} onSave={(text, color) => { const now = Date.now(); setLastReadNoteAt(now); writeTs(READ_NOTE_KEY, now); actions.handleSaveNote(text, color); }} onClose={() => setShowNote(false)} />}
        {showRadio && <RadioModal currentUrl={state.radioSpotifyUrl} updatedBy={state.radioUpdatedBy} onPlaySpotify={(url) => handleSetRadio(url)} onUseCozyMusic={() => handleSetRadio(null)} onClose={() => setShowRadio(false)} />}
        {showLog && <ActivityLogModal items={state.activityLog} onClose={() => setShowLog(false)} />}
        {showSettings && <SettingsModal activePlayer={activePlayer} syncStatus={syncStatus} soundMuted={state.soundMuted} bgmMuted={state.bgmMuted} bgmVolume={state.bgmVolume} sfxVolume={state.sfxVolume} onToggleMute={() => { if (state.soundMuted) playSound('tap', false); gs.toggleMute(); }} onToggleBgmMute={gs.toggleBgmMute} onChangeBgmVolume={gs.setBgmVolume} onChangeSfxVolume={gs.setSfxVolume} onOpenWhatsNew={() => { playSound('tap', state.soundMuted); setShowSettings(false); appUpdates.openHistory(); }} onSwitchPlayer={() => { playSound('tap', state.soundMuted); setShowSettings(false); setShowSwitcher(true); }} onLockRoom={handleLockRoom} onClose={() => setShowSettings(false)} />}
        {appUpdates.whatsNew && activePlayer && <WhatsNewModal entries={appUpdates.whatsNew.entries} mode={appUpdates.whatsNew.mode} currentVersion={APP_VERSION} onDismiss={() => { playSound('tap', state.soundMuted); appUpdates.dismissWhatsNew(); }} />}
        {mp.incomingInvite && <MultiplayerInviteBanner invite={mp.incomingInvite} onAccept={() => { closeOverlays(); setShowPlay(false); setActiveSoloGame(null); mp.acceptInvite(); }} onDecline={mp.declineInvite} />}
        {showPlay && !activeSoloGame && !mp.liveGameSession && !mp.waitingSession && <ArcadeHubModal partnerName={mp.partnerName} arcadeHighScores={state.arcadeHighScores} onInvitePartner={(id) => { setShowPlay(false); mp.invitePartner(id); }} onPlayVsBot={(id) => { setShowPlay(false); mp.playVsBot(id); }} onPlaySolo={(id) => { setShowPlay(false); setActiveSoloGame(id); }} onClose={() => setShowPlay(false)} />}
        {activeSoloGame && !mp.liveGameSession && <SoloGameModal gameId={activeSoloGame} bestScore={state.arcadeHighScores[activeSoloGame] ?? 0} soundMuted={state.soundMuted} onFinishRound={(gameId, scoreOrWins, coinsEarned, happinessGain, activityMessage) => actions.handleArcadeReward({ gameId, scoreOrWins, coinsEarned, happinessGain, activityMessage })} onClose={() => { setActiveSoloGame(null); setShowPlay(true); }} />}
        {mp.waitingSession && <MultiplayerWaitingModal session={mp.waitingSession} onCancel={mp.cancelWaiting} onPlayVsBot={(id) => { setShowPlay(false); mp.playVsBot(id); }} />}
        {mp.liveGameSession && activePlayer && <MultiplayerGameModal session={mp.liveGameSession} myName={activePlayer.name} isBotMode={mp.isBotMode} onMove={mp.makeMove} onRematch={mp.rematch} onExit={mp.exitMatch} />}
        {showLevelRoadmap && <LevelRoadmapModal level={state.level} xp={state.xp} xpNeeded={gs.xpNeeded} xpProgress={xpProgress} claimedLevels={state.claimedLevelRewards} onClaimLevel={actions.handleClaimLevelReward} onClose={() => setShowLevelRoadmap(false)} />}
        {gs.levelUpEvent && activePlayer && <LevelUpOverlay event={gs.levelUpEvent} toXpProgress={xpProgress} frameRef={frameRef} levelBadgeRef={levelBadgeRef} soundMuted={state.soundMuted} hasUnclaimedReward={gs.unclaimedRewardCount > 0} onJoyPulse={() => setHappyPulseId((n) => n + 1)} onDone={gs.clearLevelUpEvent} />}
        {showRevive && <ReviveStreakModal brokenCount={displayStreak.pendingBrokenCount!} revivesLeft={displayStreak.revivesLeft} onRevive={actions.handleReviveStreak} onStartFresh={actions.handleStartFreshStreak} />}
        {showSwitcher && activePlayer && <PlayerGateModal mode="switch" currentPlayer={activePlayer} onUnlock={handleUnlockPlayer} onLock={handleLockRoom} onClose={() => setShowSwitcher(false)} />}
        {!activePlayer && <PlayerGateModal mode="gate" currentPlayer={null} onUnlock={handleUnlockPlayer} />}
        {!isFullScreenOverlay && <ActionBar level={state.level} activeRoom={activeRoom} isDecorateOpen={isDecorate} needs={displayNeeds} syncStatus={syncStatus} onOpenDecorate={handleOpenDecorate} onOpenArcade={() => { if (!isGameUnlocked(state.level)) return; playSound('tap', state.soundMuted); closeOverlays(); setShowPlay(true); }} onSelectRoom={handleSelectRoom} />}
      </main>
    </div>
  );
}

export default App;
