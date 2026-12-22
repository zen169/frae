import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { CanvasTexture, type Object3D } from 'three';
import { PET_LAYOUT_CONFIG } from '../../config/petLayoutConfig';
import type { EquippedWardrobe, TouchPart } from '../../types/game';
import { exportObjectToGlb } from '../../utils/exportGlb';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import { FreyaModel } from './FreyaModel';

function CameraLookAt() {
  const { camera } = useThree();
  useEffect(() => {
    const [x, y, z] = PET_LAYOUT_CONFIG.camera.lookAt;
    camera.lookAt(x, y, z);
  }, [camera]);
  return null;
}

/** Lightweight radial-gradient shadow plane (zero shadow-map cost on mobile GPUs). */
function SoftGroundShadow() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0, 'rgba(66, 36, 16, 0.55)');
      grad.addColorStop(0.55, 'rgba(66, 36, 16, 0.22)');
      grad.addColorStop(1, 'rgba(66, 36, 16, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    return new CanvasTexture(canvas);
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);
  const s = PET_LAYOUT_CONFIG.shadow;

  return (
    <mesh position={s.position} rotation={[-Math.PI / 2, 0, 0]} scale={[s.radiusX, s.radiusZ, 1]}>
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial map={texture} transparent opacity={s.opacity} depthWrite={false} />
    </mesh>
  );
}

interface PetCanvasProps {
  isSleeping: boolean;
  equippedWardrobe: EquippedWardrobe;
  happyPulseId: number;
  onCustomModelStatus: (usingCustom: boolean) => void;
  onExportReady: (fn: () => Promise<void>) => void;
  onTouchPart: (part: TouchPart, clientX: number, clientY: number) => void;
}

export function PetCanvas({
  isSleeping,
  equippedWardrobe,
  happyPulseId,
  onCustomModelStatus,
  onExportReady,
  onTouchPart
}: PetCanvasProps) {
  const [isHidden, setIsHidden] = useState(() => document.hidden);
  const [contextLost, setContextLost] = useState(false);

  const isHiddenRef = useRef(isHidden);
  const targetYawRef = useRef(0);
  const isDraggingRef = useRef(false);
  const wasDragRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number; yaw: number } | null>(null);
  const rootRefOut = useRef<Object3D | null>(null);

  useEffect(() => {
    const onVis = () => {
      const hidden = document.hidden;
      isHiddenRef.current = hidden;
      setIsHidden(hidden);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const exportGlb = useCallback(async () => {
    if (!rootRefOut.current) throw new Error('3D model is not ready yet.');
    await exportObjectToGlb(rootRefOut.current, PET_LAYOUT_CONFIG.exportFilename);
  }, []);

  useEffect(() => {
    onExportReady(exportGlb);
  }, [exportGlb, onExportReady]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    wasDragRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY, yaw: targetYawRef.current };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.hypot(dx, dy) > PET_LAYOUT_CONFIG.drag.dragThresholdPx) {
      wasDragRef.current = true;
    }
    const nextYaw = dragStartRef.current.yaw + dx * PET_LAYOUT_CONFIG.drag.sensitivity;
    const lim = PET_LAYOUT_CONFIG.drag.maxYawRad;
    targetYawRef.current = Math.max(-lim, Math.min(lim, nextYaw));
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    dragStartRef.current = null;
  };

  const l = PET_LAYOUT_CONFIG.lighting;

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
            camera={{ position: PET_LAYOUT_CONFIG.camera.position, fov: PET_LAYOUT_CONFIG.camera.fov, near: 0.1, far: 30 }}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (ev) => {
                ev.preventDefault();
                setContextLost(true);
              });
              gl.domElement.addEventListener('webglcontextrestored', () => setContextLost(false));
            }}
          >
            <CameraLookAt />
            <ambientLight intensity={l.ambientIntensity} />
            <hemisphereLight args={[l.hemisphereSky, l.hemisphereGround, l.hemisphereIntensity]} />
            <directionalLight position={l.keyPosition} intensity={l.keyIntensity} color={l.keyColor} />
            <directionalLight position={l.fillPosition} intensity={l.fillIntensity} color={l.fillColor} />
            <directionalLight position={l.rimPosition} intensity={l.rimIntensity} color={l.rimColor} />

            <SoftGroundShadow />
            <FreyaModel
              targetYawRef={targetYawRef}
              isDraggingRef={isDraggingRef}
              wasDragRef={wasDragRef}
              isHiddenRef={isHiddenRef}
              rootRefOut={rootRefOut}
              isSleeping={isSleeping}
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

