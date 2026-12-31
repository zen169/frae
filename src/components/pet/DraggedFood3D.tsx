import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, type Group, type Object3D } from 'three';
import type { FoodItem } from '../../types/game';
import { disposeObject3D, loadOptionalGlb } from '../../utils/customAssetLoader';

interface DraggedFood3DProps {
  food: FoodItem | null;
  active: boolean;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  onGlbActiveChange?: (hasLoadedGlb: boolean) => void;
}

const RAY_DIR = new Vector3();
const TARGET_POS = new Vector3();
const CAM_FWD = new Vector3();

/**
 * Optional 3D food `.glb` floating smoothly in front of the camera / near Freya's mouth
 * when dragging a food whose `glbPath` is set in `src/data/foodsCatalog.json`.
 * Falls back silently to the 2D `<GameIcon>` drag ghost if `glbPath` is null or missing.
 */
export function DraggedFood3D({
  food,
  active,
  foodPointerRef,
  isFoodHoveringRef,
  onGlbActiveChange
}: DraggedFood3DProps) {
  const [loadedModel, setLoadedModel] = useState<Object3D | null>(null);
  const holderRef = useRef<Group>(null);
  const clockRef = useRef(0);
  const snappedRef = useRef(false);
  const glbPath = active && food?.glbPath ? food.glbPath : null;

  useEffect(() => {
    let alive = true;
    let mounted: Object3D | null = null;
    snappedRef.current = false;
    if (!glbPath) {
      setLoadedModel(null);
      onGlbActiveChange?.(false);
      return undefined;
    }
    void loadOptionalGlb(glbPath, `Food3D_${food?.id ?? 'item'}`).then((obj) => {
      if (!alive) {
        if (obj) disposeObject3D(obj);
        return;
      }
      mounted = obj;
      setLoadedModel(obj);
      onGlbActiveChange?.(Boolean(obj));
    });
    return () => {
      alive = false;
      onGlbActiveChange?.(false);
      if (mounted) disposeObject3D(mounted);
    };
  }, [food?.id, glbPath, onGlbActiveChange]);

  useFrame(({ camera }, rawDelta) => {
    const holder = holderRef.current;
    if (!holder || !loadedModel || !active) return;
    const dt = Math.min(rawDelta, 0.05);
    clockRef.current += dt;

    const pt = foodPointerRef.current;
    const hovering = isFoodHoveringRef.current;
    const dist = hovering ? 3.55 : 2.9;

    RAY_DIR.set(pt.x, pt.y, 0.5).unproject(camera).sub(camera.position).normalize();
    camera.getWorldDirection(CAM_FWD);
    const cosAngle = Math.max(0.35, RAY_DIR.dot(CAM_FWD));
    TARGET_POS.copy(camera.position).addScaledVector(RAY_DIR, dist / cosAngle);
    TARGET_POS.y += Math.sin(clockRef.current * 4.5) * 0.025;

    if (!snappedRef.current) {
      holder.position.copy(TARGET_POS);
      snappedRef.current = true;
    } else {
      holder.position.lerp(TARGET_POS, Math.min(1, dt * 18));
    }
    holder.rotation.set(
      0.18 + Math.sin(clockRef.current * 3.1) * 0.08,
      Math.sin(clockRef.current * 2.4) * 0.28,
      Math.cos(clockRef.current * 2.8) * 0.08
    );

    const rawScale = food?.glbScale ?? 1;
    const hoverMult = hovering ? 1.18 : 1;
    if (Array.isArray(rawScale)) {
      holder.scale.set(rawScale[0] * hoverMult, rawScale[1] * hoverMult, rawScale[2] * hoverMult);
    } else {
      holder.scale.setScalar(rawScale * hoverMult);
    }
  });

  if (!loadedModel || !active) return null;

  return (
    <group ref={holderRef} name="DraggedFood3D">
      <primitive object={loadedModel} />
    </group>
  );
}
