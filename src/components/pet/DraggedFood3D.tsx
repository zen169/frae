import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Group, type Object3D } from 'three';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import type { FoodItem } from '../../types/game';
import { getCachedGlbClone, loadOptionalGlb } from '../../utils/customAssetLoader';
import type { FoodDragVisualRef } from '../../utils/kitchenTray3D';
import type { MouthWorldPos } from './FeedingParticles3D';
import type { MouthScreenPos } from './FreyaModel';

interface DraggedFood3DProps {
  food: FoodItem | null;
  active: boolean;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  mouthWorldPosRef?: React.MutableRefObject<MouthWorldPos>;
  dragVisualRef?: React.MutableRefObject<FoodDragVisualRef>;
  onGlbActiveChange?: (hasLoadedGlb: boolean) => void;
}

const RAY_DIR = new Vector3();
const TARGET_POS = new Vector3();
const CAM_FWD = new Vector3();
const TO_MOUTH = new Vector3();

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const easeOutCubic = (t: number) => 1 - (1 - t) * (1 - t) * (1 - t);
const easeInCubic = (t: number) => t * t * t;

/**
 * Bite-sized 3D clay food preview following the pointer across `dragging`, `returning`,
 * and `feeding` flights. Smoothly glides deeper into the room toward Freya's live muzzle
 * depth (`mouthWorldPosRef`) as screen proximity to her mouth increases.
 */
export function DraggedFood3D({
  food, active, foodPointerRef, isFoodHoveringRef,
  mouthScreenPosRef, mouthWorldPosRef, dragVisualRef, onGlbActiveChange
}: DraggedFood3DProps) {
  const [loaded, setLoaded] = useState<{ path: string; obj: Object3D } | null>(null);
  const holderRef = useRef<Group>(null);
  const clockRef = useRef(0);
  const snappedRef = useRef(false);
  const depthRef = useRef<number>(FEEDING_CONFIG.food3D.trayDepthM);
  const glbPath = active && food?.glbPath ? food.glbPath : null;

  useEffect(() => {
    let alive = true;
    snappedRef.current = false;
    depthRef.current = FEEDING_CONFIG.food3D.trayDepthM;
    if (!glbPath) {
      setLoaded(null);
      onGlbActiveChange?.(false);
      return undefined;
    }
    // Mount cached clone synchronously on frame 0 so lifting off a 3D plate has zero pop.
    const cached = getCachedGlbClone(glbPath);
    if (cached) {
      setLoaded({ path: glbPath, obj: cached });
      onGlbActiveChange?.(true);
      return () => {
        alive = false;
        onGlbActiveChange?.(false);
      };
    }
    void loadOptionalGlb(glbPath, `Food3D_${food?.id ?? 'item'}`).then((obj) => {
      if (!alive) return;
      setLoaded(obj ? { path: glbPath, obj } : null);
      onGlbActiveChange?.(Boolean(obj));
    });
    return () => {
      alive = false;
      onGlbActiveChange?.(false);
      // Never dispose cloned geometry/materials shared with glbTemplateCache.
    };
  }, [food?.id, glbPath, onGlbActiveChange]);

  const activeObj = glbPath && loaded?.path === glbPath ? loaded.obj : null;

  useFrame(({ camera, gl }, rawDelta) => {
    const holder = holderRef.current;
    if (!holder || !activeObj || !active) return;
    const f3 = FEEDING_CONFIG.food3D;
    const tcfg = FEEDING_CONFIG.tray;
    const dt = Math.min(rawDelta, 0.05);
    clockRef.current += dt;

    const vis = dragVisualRef?.current;
    const useVis = Boolean(vis && vis.active && vis.foodId === food?.id);
    let ndcX = foodPointerRef.current.x;
    let ndcY = foodPointerRef.current.y;
    if (useVis && vis) {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        ndcX = ((vis.clientX - rect.left) / rect.width) * 2 - 1;
        ndcY = -(((vis.clientY - rect.top) / rect.height) * 2 - 1);
      }
    }

    const mp = mouthScreenPosRef?.current;
    const mNdcX = (mp && mp.valid ? mp.x : FEEDING_CONFIG.dropZone.centerXRatio) * 2 - 1;
    const mNdcY = -((mp && mp.valid ? mp.y : FEEDING_CONFIG.dropZone.centerYRatio) * 2 - 1);
    const distNdc = Math.hypot(ndcX - mNdcX, ndcY - mNdcY);

    let depthT = smoothstep(clamp01(1 - distNdc / f3.depthRampRadiusNdc));
    if (useVis && vis) {
      if (vis.phase === 'dragging') {
        vis.startDepthT = depthT;
      } else if (vis.phase === 'returning') {
        depthT = vis.startDepthT * (1 - easeOutCubic(clamp01(vis.flightT)));
      } else if (vis.phase === 'feeding') {
        depthT = MathUtils.lerp(vis.startDepthT, 1, easeInCubic(clamp01(vis.flightT)));
      }
    }

    camera.getWorldDirection(CAM_FWD);
    const mw = mouthWorldPosRef?.current;
    let mouthDepth = 5.45;
    if (mw && mw.valid) {
      TO_MOUTH.copy(mw.pos).sub(camera.position);
      const rawDist = TO_MOUTH.dot(CAM_FWD) - f3.mouthDepthClearanceM;
      mouthDepth = MathUtils.clamp(rawDist, f3.trayDepthM + 0.4, 6.2);
    }
    const feedExtraDepth = useVis && vis?.phase === 'feeding' ? easeInCubic(clamp01(vis.flightT)) * 0.2 : 0;
    const targetDepth = MathUtils.lerp(f3.trayDepthM, mouthDepth, depthT) + feedExtraDepth;

    if (!snappedRef.current) {
      depthRef.current = targetDepth;
    } else {
      depthRef.current = MathUtils.lerp(depthRef.current, targetDepth, Math.min(1, dt * 16));
    }

    RAY_DIR.set(ndcX, ndcY, 0.5).unproject(camera).sub(camera.position).normalize();
    const cosAngle = Math.max(0.35, RAY_DIR.dot(CAM_FWD));
    TARGET_POS.copy(camera.position).addScaledVector(RAY_DIR, depthRef.current / cosAngle);

    const bobAmp = useVis && vis?.phase !== 'dragging' ? 0 : (1 - depthT * 0.55) * 0.016;
    TARGET_POS.y += Math.sin(clockRef.current * 4.4) * bobAmp;

    if (!snappedRef.current || (useVis && vis?.phase !== 'dragging')) {
      holder.position.copy(TARGET_POS);
      snappedRef.current = true;
    } else {
      holder.position.lerp(TARGET_POS, Math.min(1, dt * 22));
    }

    const tiltDeg = useVis && vis ? vis.rotateDeg : 0;
    const swayAmp = useVis && vis?.phase !== 'dragging' ? 0.04 : MathUtils.lerp(0.22, 0.08, depthT);
    const hovering = isFoodHoveringRef.current;
    const pitchBase = MathUtils.lerp(f3.dragBaseTiltXRad, f3.dragMouthTiltXRad, depthT) + (hovering ? 0.05 : 0);
    holder.rotation.set(
      pitchBase + Math.sin(clockRef.current * 3.1) * 0.05,
      Math.sin(clockRef.current * 2.4) * swayAmp,
      -MathUtils.degToRad(tiltDeg) * 0.85 + Math.cos(clockRef.current * 2.8) * 0.03
    );

    const rawScale = food?.glbScale ?? 1;
    const visRatio = useVis && vis ? vis.scale / tcfg.grabScale : hovering ? tcfg.hoverScale / tcfg.grabScale : 1;
    const depthBoost = MathUtils.lerp(1, f3.dragMouthScaleBoost, depthT);
    const finalMult = Math.max(0.001, f3.dragBaseScale * visRatio * depthBoost);
    holder.visible = finalMult > 0.015;
    if (Array.isArray(rawScale)) {
      holder.scale.set(rawScale[0] * finalMult, rawScale[1] * finalMult, rawScale[2] * finalMult);
    } else {
      holder.scale.setScalar(rawScale * finalMult);
    }
  });

  if (!activeObj || !active) return null;

  return (
    <group ref={holderRef} name="DraggedFood3D">
      <primitive object={activeObj} />
    </group>
  );
}
