import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, Vector3, type Mesh, type Object3D } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveSoapDragRef } from '../../hooks/useBathSession';
import type { ActiveRoom, EquippedDecorByRoom, EquippedWardrobe, FeedingEvent, FoodItem, FreyaPose, PetNeeds, ToiletPhase, TouchPart } from '../../types/game';
import type { FreyaNodeMap } from '../../utils/loadCustomGlb';
import { createBedBounceState, type BedBounceState } from '../../utils/bedBounce';
import type { FoodDragVisualRef, KitchenPlateSlotRef } from '../../utils/kitchenTray3D';
import { useManilaSky, type ManilaSkyState } from '../../utils/manilaSky';
import { playSound } from '../../utils/sound';
import { BathEffects3D } from '../bath/BathEffects3D';
import { BathFoam3D } from '../bath/BathFoam3D';
import { DecorateHotspots3D } from '../decorate/DecorateHotspots3D';
import { BASE_PITCH_RAD, CameraOrbitRig, DynamicGroundShadow, type PetPoseState, type RoomWhipState } from './CameraRig';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import { DraggedFood3D } from './DraggedFood3D';
import { FeedingParticles3D, type MouthWorldPos } from './FeedingParticles3D';
import { FreyaModel, type MouthScreenPos } from './FreyaModel';
import { KitchenPlates3D } from './KitchenPlates3D';
import { MoodEffects3D } from './MoodEffects3D';
import { Room3D } from './Room3D';
import { RoomProps3D } from './RoomProps3D';

export interface BathCanvasState {
  sessionEpoch: number;
  hasToRinse: boolean;
  dropSplashTrigger: number;
  wetShakeTrigger: number;
  soapDragRef: React.MutableRefObject<ActiveSoapDragRef | null>;
  showerXLocalRef: React.MutableRefObject<number>;
  isSprayingRef: React.MutableRefObject<boolean>;
  isBeingSoapedRef: React.MutableRefObject<boolean>;
  isDraggingBathControlRef: React.MutableRefObject<boolean>;
  scrubWiggleRef: React.MutableRefObject<number>;
  dirtFadeRef: React.MutableRefObject<number[]>;
  scrubbedCountRef: React.MutableRefObject<number>;
  rinsedFoamRef: React.MutableRefObject<boolean>;
  onHasToRinseChange: (has: boolean) => void;
  onCompleteRinse: (soapName: string) => void;
}

interface PetCanvasProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  isWardrobe: boolean;
  isDecorate: boolean;
  isFoodStore: boolean;
  isBath: boolean;
  roomWhipRef: React.MutableRefObject<RoomWhipState>;
  bathState: BathCanvasState;
  toiletPhase: ToiletPhase;
  activeDecorSlot: string | null;
  isOnBed: boolean;
  needs: PetNeeds;
  equippedWardrobe: EquippedWardrobe;
  equippedDecorByRoom: EquippedDecorByRoom;
  isFoodHoveringRef?: React.MutableRefObject<boolean>;
  isFoodAboveRef?: React.MutableRefObject<boolean>;
  foodPointerRef?: React.MutableRefObject<{ x: number; y: number }>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  headScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  dragVisualRef?: React.MutableRefObject<FoodDragVisualRef>;
  traySlotsRef?: React.MutableRefObject<Map<string, KitchenPlateSlotRef>>;
  trayVersion?: number;
  showKitchenPlates?: boolean;
  draggedFood?: FoodItem | null;
  feedingEvent?: FeedingEvent | null;
  happyPulseId: number;
  commandedPose?: FreyaPose | null;
  spinTrigger?: number;
  soundMuted: boolean;
  isPlayingMusic: boolean;
  isSpotifyActive: boolean;
  onSelectDecorSlot: (slot: string) => void;
  onClickHouseRadio: () => void;
  onClickKitchenFridge: () => void;
  onClickBathroomTub: () => void;
  onClickBathroomBooth: () => void;
  onSetOnBed: (onBed: boolean) => void;
  onClickBedroomBed: () => void;
  onClickBedroomLamp: () => void;
  onClickBedroomCabinet: () => void;
  onClearPoseCommand?: () => void;
  onCustomModelStatus: (usingCustom: boolean) => void;
  onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

function SceneAtmosphere({ activeRoom, isSleeping, sky }: { activeRoom: ActiveRoom; isSleeping: boolean; sky: ManilaSkyState }) {
  const { gl } = useThree();
  const l = PET_LAYOUT_CONFIG.lighting;
  const isBedroomSleep = activeRoom === 'bedroom' && isSleeping;
  const hasWindow = activeRoom === 'house';
  const baseFogKey = activeRoom === 'bedroom' ? (isBedroomSleep ? 'bedroom' : 'bedroomLit') : activeRoom;
  const fogColor = isBedroomSleep
    ? THEME_CONFIG.rooms3D.bedroom.fogColor
    : hasWindow && sky.fogTint
      ? sky.fogTint
      : THEME_CONFIG.rooms3D[baseFogKey].fogColor;
  const exposure = isBedroomSleep ? l.toneMappingExposureNight : hasWindow ? sky.exposure : l.toneMappingExposureDay;
  useEffect(() => {
    gl.toneMapping = ACESFilmicToneMapping;
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);
  return <fog attach="fog" args={[fogColor, l.fogNear, l.fogFar]} />;
}

export function PetCanvas({
  activeRoom, isSleeping, isWardrobe, isDecorate, isFoodStore, isBath, roomWhipRef, bathState, toiletPhase, activeDecorSlot, isOnBed, needs, equippedWardrobe, equippedDecorByRoom,
  isFoodHoveringRef, isFoodAboveRef, foodPointerRef, mouthScreenPosRef, headScreenPosRef, dragVisualRef, traySlotsRef, trayVersion = 0, showKitchenPlates = false, draggedFood = null, feedingEvent = null, happyPulseId, commandedPose = null, spinTrigger = 0, soundMuted, isPlayingMusic, isSpotifyActive,
  onSelectDecorSlot, onClickHouseRadio, onClickKitchenFridge, onClickBathroomTub, onClickBathroomBooth, onSetOnBed, onClickBedroomBed, onClickBedroomLamp, onClickBedroomCabinet,
  onClearPoseCommand, onCustomModelStatus, onTouchPart
}: PetCanvasProps) {
  const [isHidden, setIsHidden] = useState(() => document.hidden);
  const [contextLost, setContextLost] = useState(false);
  const [freyaNodes, setFreyaNodes] = useState<FreyaNodeMap>({});
  const [curtainsClosed, setCurtainsClosed] = useState(false);
  const handleToggleCurtains = useCallback(() => {
    setCurtainsClosed((prev) => !prev);
    playSound('curtain_swish', soundMuted);
  }, [soundMuted]);
  const isHiddenRef = useRef(isHidden), isDraggingPetRef = useRef(false), isPickedUpRef = useRef(false), isOrbitingRef = useRef(false);
  const dirtMeshRefs = useRef<(Mesh | null)[]>([]);
  const orbitStartRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const targetYawRef = useRef(0), targetPitchRef = useRef(BASE_PITCH_RAD);
  const petPoseRef = useRef<PetPoseState>({ x: PET_LAYOUT_CONFIG.root.position[0], y: PET_LAYOUT_CONFIG.root.position[1], z: 0, baseY: 0 });
  const rootRefOut = useRef<Object3D | null>(null);
  const bedBounceRef = useRef<BedBounceState>(createBedBounceState());
  const mouthWorldPosRef = useRef<MouthWorldPos>({ pos: new Vector3(0, 0.86, 0.52), valid: false });

  useEffect(() => {
    const onVis = () => { isHiddenRef.current = document.hidden; setIsHidden(document.hidden); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingPetRef.current || bathState.isDraggingBathControlRef.current || isWardrobe || isFoodStore || isBath || toiletPhase !== 'idle') return;
    isOrbitingRef.current = true;
    orbitStartRef.current = { x: e.clientX, y: e.clientY, yaw: targetYawRef.current, pitch: targetPitchRef.current };
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingPetRef.current || bathState.isDraggingBathControlRef.current || isWardrobe || isFoodStore || isBath || toiletPhase !== 'idle') { isOrbitingRef.current = false; return; }
    if (!isOrbitingRef.current || !orbitStartRef.current) return;
    const o = PET_LAYOUT_CONFIG.cameraOrbit;
    const nextYaw = orbitStartRef.current.yaw - (e.clientX - orbitStartRef.current.x) * o.yawSensitivity;
    const nextPitch = orbitStartRef.current.pitch + (e.clientY - orbitStartRef.current.y) * o.pitchSensitivity;
    targetYawRef.current = Math.max(-o.maxYawRad, Math.min(o.maxYawRad, nextYaw));
    targetPitchRef.current = Math.max(BASE_PITCH_RAD - o.maxPitchRad, Math.min(BASE_PITCH_RAD + o.maxPitchRad, nextPitch));
  };
  const handlePointerUp = () => { isOrbitingRef.current = false; orbitStartRef.current = null; };

  const sky = useManilaSky(60_000);
  const isBedroomSleep = activeRoom === 'bedroom' && isSleeping;
  const showFreyaInRoom = !isSleeping || activeRoom === 'bedroom';
  const hasWindow = activeRoom === 'house';
  const rig = isBedroomSleep
    ? PET_LAYOUT_CONFIG.lighting.night
    : hasWindow
      ? sky.lightRig
      : PET_LAYOUT_CONFIG.lighting.day;
  const curtainLightScale = hasWindow && curtainsClosed ? 0.86 : 1;
  const canInteractRoom = !isDecorate && !isWardrobe && !isFoodStore && !isBath && toiletPhase === 'idle';

  return (
    <CanvasErrorBoundary>
      <div className="absolute inset-0 z-[5] touch-none" onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} onPointerLeave={handlePointerUp}>
        {contextLost ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm font-bold text-amber-900">WebGL paused — tap reload if Freya does not reappear.</div>
        ) : (
          <Canvas
            dpr={[1, PET_LAYOUT_CONFIG.rendering.maxDpr]}
            frameloop={isHidden ? 'never' : 'always'}
            camera={{ position: PET_LAYOUT_CONFIG.camera.position, fov: PET_LAYOUT_CONFIG.camera.fov, near: 0.1, far: 40 }}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: PET_LAYOUT_CONFIG.lighting.toneMappingExposureDay }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); setContextLost(true); });
              gl.domElement.addEventListener('webglcontextrestored', () => setContextLost(false));
            }}
          >
            <SceneAtmosphere activeRoom={activeRoom} isSleeping={isSleeping} sky={sky} />
            <CameraOrbitRig activeRoom={activeRoom} isWardrobe={isWardrobe} isDecorate={isDecorate} isBath={isBath} isOnBed={isOnBed} toiletPhase={toiletPhase} isPickedUpRef={isPickedUpRef} targetYawRef={targetYawRef} targetPitchRef={targetPitchRef} roomWhipRef={roomWhipRef} isHiddenRef={isHiddenRef} />
            <ambientLight intensity={rig.ambientIntensity * (hasWindow && curtainsClosed ? 0.9 : 1)} color={rig.ambientColor} />
            <hemisphereLight args={[rig.hemisphereSky, rig.hemisphereGround, rig.hemisphereIntensity * curtainLightScale]} />
            <directionalLight position={rig.keyPosition} intensity={rig.keyIntensity * curtainLightScale} color={rig.keyColor} />
            <directionalLight position={rig.rimPosition} intensity={rig.rimIntensity} color={rig.rimColor} />
            <Room3D
              activeRoom={activeRoom}
              isSleeping={isSleeping}
              sky={sky}
              equippedDecorByRoom={equippedDecorByRoom}
              curtainsClosed={curtainsClosed}
              curtainsInteractive={canInteractRoom}
              onToggleCurtains={handleToggleCurtains}
              onFloorClick={activeRoom === 'bedroom' && isOnBed && !isWardrobe && !isDecorate && !isFoodStore ? () => onSetOnBed(false) : undefined}
            />
            <RoomProps3D activeRoom={activeRoom} isSleeping={isSleeping} sky={sky} isWardrobe={isWardrobe} isDecorate={isDecorate} isFoodStore={isFoodStore} isBath={isBath} hasToRinse={bathState.hasToRinse} soundMuted={soundMuted} showerXLocalRef={bathState.showerXLocalRef} isSprayingRef={bathState.isSprayingRef} isDraggingBathControlRef={bathState.isDraggingBathControlRef} bedBounceRef={bedBounceRef} toiletPhase={toiletPhase} equippedDecorByRoom={equippedDecorByRoom} isPlayingMusic={isPlayingMusic} isSpotifyActive={isSpotifyActive} onClickHouseRadio={onClickHouseRadio} onClickKitchenFridge={onClickKitchenFridge} onClickBathroomTub={onClickBathroomTub} onClickBathroomBooth={onClickBathroomBooth} onClickBedroomBed={onClickBedroomBed} onClickBedroomLamp={onClickBedroomLamp} onClickBedroomCabinet={onClickBedroomCabinet} />
            {isDecorate && <DecorateHotspots3D activeRoom={activeRoom} selectedSlot={activeDecorSlot} onSelectSlot={onSelectDecorSlot} />}
            <DynamicGroundShadow petPoseRef={petPoseRef} visible={!isDecorate && !isBath && toiletPhase !== 'privacy' && showFreyaInRoom} />
            <MoodEffects3D petPoseRef={petPoseRef} needs={needs} isSleeping={isSleeping} visible={!isDecorate && !isBath && toiletPhase === 'idle' && showFreyaInRoom} />
            <FeedingParticles3D visible={activeRoom === 'kitchen' && !isDecorate && !isWardrobe && !isFoodStore && !isBath && toiletPhase === 'idle' && showFreyaInRoom} feedingEvent={feedingEvent} mouthWorldPosRef={mouthWorldPosRef} />
            {traySlotsRef && (
              <KitchenPlates3D
                visible={showKitchenPlates && activeRoom === 'kitchen' && !isFoodStore && !isDecorate && !isWardrobe && !isBath && toiletPhase === 'idle'}
                traySlotsRef={traySlotsRef}
                trayVersion={trayVersion}
              />
            )}
            {foodPointerRef && isFoodHoveringRef && (
              <DraggedFood3D
                food={draggedFood}
                active={activeRoom === 'kitchen' && !isFoodStore && !isDecorate && !isWardrobe && Boolean(draggedFood)}
                foodPointerRef={foodPointerRef}
                isFoodHoveringRef={isFoodHoveringRef}
                mouthScreenPosRef={mouthScreenPosRef}
                mouthWorldPosRef={mouthWorldPosRef}
                dragVisualRef={dragVisualRef}
              />
            )}
            <BathEffects3D visible={isBath && activeRoom === 'toilet'} showerXLocalRef={bathState.showerXLocalRef} isSprayingRef={bathState.isSprayingRef} dropSplashTrigger={bathState.dropSplashTrigger} wetShakeTrigger={bathState.wetShakeTrigger} />
            <BathFoam3D visible={isBath && activeRoom === 'toilet'} sessionEpoch={bathState.sessionEpoch} cleanliness={needs.cleanliness} soundMuted={soundMuted} nodes={freyaNodes} soapDragRef={bathState.soapDragRef} showerXLocalRef={bathState.showerXLocalRef} isSprayingRef={bathState.isSprayingRef} isBeingSoapedRef={bathState.isBeingSoapedRef} scrubWiggleRef={bathState.scrubWiggleRef} dirtFadeRef={bathState.dirtFadeRef} dirtMeshRefs={dirtMeshRefs} scrubbedCountRef={bathState.scrubbedCountRef} rinsedFoamRef={bathState.rinsedFoamRef} onHasToRinseChange={bathState.onHasToRinseChange} onCompleteRinse={bathState.onCompleteRinse} />
            <FreyaModel
              activeRoom={activeRoom} isOnBed={isOnBed} isWardrobe={isWardrobe} isBath={isBath} toiletPhase={toiletPhase} visible={!isDecorate && showFreyaInRoom}
              commandedPose={commandedPose} spinTrigger={spinTrigger}
              soapDragRef={bathState.soapDragRef} isBeingSoapedRef={bathState.isBeingSoapedRef} isSprayingRef={bathState.isSprayingRef} wetShakeTrigger={bathState.wetShakeTrigger}
              scrubWiggleRef={bathState.scrubWiggleRef} dirtFadeRef={bathState.dirtFadeRef} dirtMeshRefs={dirtMeshRefs} onNodesReady={setFreyaNodes}
              isDraggingPetRef={isDraggingPetRef} isPickedUpRef={isPickedUpRef} bedBounceRef={bedBounceRef}
              petPoseRef={petPoseRef} isHiddenRef={isHiddenRef} rootRefOut={rootRefOut} isFoodHoveringRef={isFoodHoveringRef} isFoodAboveRef={isFoodAboveRef}
              foodPointerRef={foodPointerRef} mouthScreenPosRef={mouthScreenPosRef} headScreenPosRef={headScreenPosRef} mouthWorldPosRef={mouthWorldPosRef} feedingEvent={feedingEvent} needs={needs} isSleeping={isSleeping}
              soundMuted={soundMuted} equippedWardrobe={equippedWardrobe} happyPulseId={happyPulseId}
              onSetOnBed={onSetOnBed} onDropBathroomTub={onClickBathroomTub} onDropBathroomBooth={onClickBathroomBooth} onDropBedroomCabinet={onClickBedroomCabinet}
              onClearPoseCommand={onClearPoseCommand} onCustomModelStatus={onCustomModelStatus} onTouchPart={onTouchPart}
            />
          </Canvas>
        )}
      </div>
    </CanvasErrorBoundary>
  );
}
