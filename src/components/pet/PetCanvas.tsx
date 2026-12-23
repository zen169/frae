import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, type Object3D } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, EquippedDecorByRoom, EquippedWardrobe, PetNeeds, TouchPart } from '../../types/game';
import { exportObjectToGlb } from '../../utils/exportGlb';
import { BASE_PITCH_RAD, CameraOrbitRig, DynamicGroundShadow, type PetPoseState } from './CameraRig';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import { FreyaModel } from './FreyaModel';
import { MoodEffects3D } from './MoodEffects3D';
import { Room3D } from './Room3D';
import { RoomProps3D } from './RoomProps3D';

interface PetCanvasProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  needs: PetNeeds;
  equippedWardrobe: EquippedWardrobe;
  equippedDecorByRoom: EquippedDecorByRoom;
  isFoodHoveringRef?: React.MutableRefObject<boolean>;
  foodPointerRef?: React.MutableRefObject<{ x: number; y: number }>;
  eatingTrigger?: number;
  happyPulseId: number;
  soundMuted: boolean;
  onCustomModelStatus: (usingCustom: boolean) => void;
  onExportReady: (fn: () => Promise<void>) => void;
  onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

/** Syncs filmic exposure and soft matching room fog without shadow-map overhead. */
function SceneAtmosphere({ activeRoom, isNight }: { activeRoom: ActiveRoom; isNight: boolean }) {
  const { gl } = useThree();
  const l = PET_LAYOUT_CONFIG.lighting;
  const fogColor = THEME_CONFIG.rooms3D[isNight ? 'bedroom' : activeRoom].fogColor;

  useEffect(() => {
    gl.toneMapping = ACESFilmicToneMapping;
    gl.toneMappingExposure = isNight ? l.toneMappingExposureNight : l.toneMappingExposureDay;
  }, [gl, isNight, l.toneMappingExposureDay, l.toneMappingExposureNight]);

  return <fog attach="fog" args={[fogColor, l.fogNear, l.fogFar]} />;
}

export function PetCanvas({
  activeRoom, isSleeping, needs, equippedWardrobe, equippedDecorByRoom,
  isFoodHoveringRef, foodPointerRef, eatingTrigger = 0, happyPulseId,
  soundMuted, onCustomModelStatus, onExportReady, onTouchPart
}: PetCanvasProps) {
  const [isHidden, setIsHidden] = useState(() => document.hidden);
  const [contextLost, setContextLost] = useState(false);

  const isHiddenRef = useRef(isHidden);
  const isDraggingPetRef = useRef(false);
  const isOrbitingRef = useRef(false);
  const orbitStartRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(BASE_PITCH_RAD);
  const petPoseRef = useRef<PetPoseState>({ x: PET_LAYOUT_CONFIG.root.position[0], y: PET_LAYOUT_CONFIG.root.position[1] });
  const rootRefOut = useRef<Object3D | null>(null);

  useEffect(() => {
    const onVis = () => { isHiddenRef.current = document.hidden; setIsHidden(document.hidden); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const exportGlb = useCallback(async () => {
    if (!rootRefOut.current) throw new Error('3D model is not ready yet.');
    await exportObjectToGlb(rootRefOut.current, PET_LAYOUT_CONFIG.exportFilename);
  }, []);

  useEffect(() => { onExportReady(exportGlb); }, [exportGlb, onExportReady]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingPetRef.current) return;
    isOrbitingRef.current = true;
    orbitStartRef.current = { x: e.clientX, y: e.clientY, yaw: targetYawRef.current, pitch: targetPitchRef.current };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingPetRef.current) { isOrbitingRef.current = false; return; }
    if (!isOrbitingRef.current || !orbitStartRef.current) return;
    const orbit = PET_LAYOUT_CONFIG.cameraOrbit;
    const dx = e.clientX - orbitStartRef.current.x;
    const dy = e.clientY - orbitStartRef.current.y;
    const nextYaw = orbitStartRef.current.yaw - dx * orbit.yawSensitivity;
    const nextPitch = orbitStartRef.current.pitch + dy * orbit.pitchSensitivity;
    targetYawRef.current = Math.max(-orbit.maxYawRad, Math.min(orbit.maxYawRad, nextYaw));
    targetPitchRef.current = Math.max(BASE_PITCH_RAD - orbit.maxPitchRad, Math.min(BASE_PITCH_RAD + orbit.maxPitchRad, nextPitch));
  };

  const handlePointerUp = () => { isOrbitingRef.current = false; orbitStartRef.current = null; };

  const isNight = isSleeping || activeRoom === 'bedroom';
  const rig = isNight ? PET_LAYOUT_CONFIG.lighting.night : PET_LAYOUT_CONFIG.lighting.day;
  const day = PET_LAYOUT_CONFIG.lighting.day;

  return (
    <CanvasErrorBoundary>
      <div
        className="absolute inset-0 z-[5] touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {contextLost ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm font-bold text-amber-900">
            WebGL paused — tap reload if Freya does not reappear.
          </div>
        ) : (
          <Canvas
            dpr={[1, 2]}
            frameloop={isHidden ? 'never' : 'always'}
            camera={{ position: PET_LAYOUT_CONFIG.camera.position, fov: PET_LAYOUT_CONFIG.camera.fov, near: 0.1, far: 40 }}
            gl={{
              alpha: true, antialias: true, powerPreference: 'high-performance',
              toneMapping: ACESFilmicToneMapping, toneMappingExposure: PET_LAYOUT_CONFIG.lighting.toneMappingExposureDay
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); setContextLost(true); });
              gl.domElement.addEventListener('webglcontextrestored', () => setContextLost(false));
            }}
          >
            <SceneAtmosphere activeRoom={activeRoom} isNight={isNight} />
            <CameraOrbitRig activeRoom={activeRoom} targetYawRef={targetYawRef} targetPitchRef={targetPitchRef} isHiddenRef={isHiddenRef} />

            {/* Cozy cinematic lighting: golden-hour window key + cool-lavender fill + warm fur rim */}
            <ambientLight intensity={rig.ambientIntensity} color={rig.ambientColor} />
            <hemisphereLight args={[rig.hemisphereSky, rig.hemisphereGround, rig.hemisphereIntensity]} />
            <directionalLight position={rig.keyPosition} intensity={rig.keyIntensity} color={rig.keyColor} />
            <directionalLight position={rig.fillPosition} intensity={rig.fillIntensity} color={rig.fillColor} />
            <directionalLight position={rig.rimPosition} intensity={rig.rimIntensity} color={rig.rimColor} />
            {!isNight && (
              <pointLight position={day.windowGlowPosition} color={day.windowGlowColor} intensity={day.windowGlowIntensity} distance={day.windowGlowDistance} decay={2} />
            )}

            <Room3D activeRoom={activeRoom} isSleeping={isSleeping} equippedDecorByRoom={equippedDecorByRoom} />
            <RoomProps3D activeRoom={activeRoom} isSleeping={isSleeping} equippedDecorByRoom={equippedDecorByRoom} />
            <DynamicGroundShadow petPoseRef={petPoseRef} />
            <MoodEffects3D petPoseRef={petPoseRef} needs={needs} isSleeping={isSleeping} />

            <FreyaModel
              isDraggingPetRef={isDraggingPetRef}
              petPoseRef={petPoseRef}
              isHiddenRef={isHiddenRef}
              rootRefOut={rootRefOut}
              isFoodHoveringRef={isFoodHoveringRef}
              foodPointerRef={foodPointerRef}
              eatingTrigger={eatingTrigger}
              needs={needs}
              isSleeping={isSleeping}
              soundMuted={soundMuted}
              equippedWardrobe={equippedWardrobe}
              happyPulseId={happyPulseId}
              onCustomModelStatus={onCustomModelStatus}
              onTouchPart={onTouchPart}
            />
          </Canvas>
        )}
      </div>
    </CanvasErrorBoundary>
  );
}
