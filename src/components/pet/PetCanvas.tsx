import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type { Object3D } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { ActiveRoom, EquippedRoom, EquippedWardrobe, TouchPart } from '../../types/game';
import { exportObjectToGlb } from '../../utils/exportGlb';
import { BASE_PITCH_RAD, CameraOrbitRig, DynamicGroundShadow, type PetPoseState } from './CameraRig';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import { FreyaModel } from './FreyaModel';
import { Room3D } from './Room3D';
import { RoomProps3D } from './RoomProps3D';

interface PetCanvasProps {
  activeRoom: ActiveRoom;
  isSleeping: boolean;
  equippedWardrobe: EquippedWardrobe;
  equippedRoom: EquippedRoom;
  happyPulseId: number;
  soundMuted: boolean;
  onCustomModelStatus: (usingCustom: boolean) => void;
  onExportReady: (fn: () => Promise<void>) => void;
  onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

export function PetCanvas({
  activeRoom, isSleeping, equippedWardrobe, equippedRoom, happyPulseId,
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

  // Recenter smoothly when switching rooms so each room's hero props frame cleanly.
  useEffect(() => {
    targetYawRef.current = 0;
    targetPitchRef.current = BASE_PITCH_RAD;
  }, [activeRoom]);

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

  const handlePointerUp = () => {
    isOrbitingRef.current = false;
    orbitStartRef.current = null;
  };

  const l = PET_LAYOUT_CONFIG.lighting;
  const isNight = isSleeping || activeRoom === 'bedroom';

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
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); setContextLost(true); });
              gl.domElement.addEventListener('webglcontextrestored', () => setContextLost(false));
            }}
          >
            <CameraOrbitRig targetYawRef={targetYawRef} targetPitchRef={targetPitchRef} isHiddenRef={isHiddenRef} />

            {/* Soft stylized lighting tuned for warm daylight vs cozy night bedroom */}
            <ambientLight intensity={isNight ? 0.42 : l.ambientIntensity} color={isNight ? '#C8D2FF' : '#FFFFFF'} />
            <hemisphereLight args={[isNight ? '#525E96' : l.hemisphereSky, isNight ? '#33242B' : l.hemisphereGround, isNight ? 0.48 : l.hemisphereIntensity]} />
            <directionalLight position={l.keyPosition} intensity={isNight ? 0.58 : l.keyIntensity} color={isNight ? '#B9CBFF' : l.keyColor} />
            <directionalLight position={l.fillPosition} intensity={isNight ? 0.25 : l.fillIntensity} color={l.fillColor} />
            <directionalLight position={l.rimPosition} intensity={isNight ? 0.36 : l.rimIntensity} color={isNight ? '#9FAEFF' : l.rimColor} />

            <Room3D activeRoom={activeRoom} isSleeping={isSleeping} equippedRoom={equippedRoom} />
            <RoomProps3D activeRoom={activeRoom} isSleeping={isSleeping} equippedRoom={equippedRoom} />
            <DynamicGroundShadow petPoseRef={petPoseRef} />

            <FreyaModel
              isDraggingPetRef={isDraggingPetRef}
              petPoseRef={petPoseRef}
              isHiddenRef={isHiddenRef}
              rootRefOut={rootRefOut}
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
