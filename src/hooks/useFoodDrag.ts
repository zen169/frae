import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouthScreenPos } from '../components/pet/FreyaModel';
import { FEEDING_CONFIG } from '../config/feedingConfig';
import type { FoodItem } from '../types/game';

export interface ActiveFoodDrag {
  food: FoodItem;
  pointerId: number;
}

interface UseFoodDragParams {
  frameRef: React.RefObject<HTMLElement>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  onFeed: (foodId: string, clientX: number, clientY: number) => void;
}

/**
 * Touch + mouse pointer drag-to-feed hook with zero-lag DOM ghost transform updates,
 * normalized food-tracking coordinates for Freya, and tight live mouth-only drop detection.
 */
export function useFoodDrag({ frameRef, isFoodHoveringRef, foodPointerRef, mouthScreenPosRef, onFeed }: UseFoodDragParams) {
  const [activeDrag, setActiveDrag] = useState<ActiveFoodDrag | null>(null);
  const [isHovering, setIsHovering] = useState(false);

  const dragRef = useRef<ActiveFoodDrag | null>(null);
  const hoverRef = useRef(false);
  const ghostRef = useRef<HTMLDivElement | null>(null);

  const updatePointerState = useCallback((clientX: number, clientY: number) => {
    if (ghostRef.current) {
      ghostRef.current.style.transform = `translate3d(${clientX}px, ${clientY}px, 0) translate(-50%, -50%)`;
    }
    const frame = frameRef.current;
    if (!frame) return false;
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;

    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    foodPointerRef.current = { x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) };

    const mp = mouthScreenPosRef?.current;
    const useMouth = Boolean(mp && mp.valid);
    const cx = rect.left + rect.width * (useMouth ? mp!.x : FEEDING_CONFIG.dropZone.centerXRatio);
    const cy = rect.top + rect.height * (useMouth ? mp!.y : FEEDING_CONFIG.dropZone.centerYRatio);
    const rx = rect.width * (useMouth ? FEEDING_CONFIG.mouthDropZone.radiusXRatio : FEEDING_CONFIG.dropZone.radiusXRatio);
    const ry = rect.height * (useMouth ? FEEDING_CONFIG.mouthDropZone.radiusYRatio : FEEDING_CONFIG.dropZone.radiusYRatio);
    const dx = (clientX - cx) / Math.max(1, rx);
    const dy = (clientY - cy) / Math.max(1, ry);
    const inside = dx * dx + dy * dy <= 1;
    if (inside !== hoverRef.current) {
      hoverRef.current = inside;
      isFoodHoveringRef.current = inside;
      setIsHovering(inside);
    }
    return inside;
  }, [foodPointerRef, frameRef, isFoodHoveringRef, mouthScreenPosRef]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current || e.pointerId !== dragRef.current.pointerId) return;
      updatePointerState(e.clientX, e.clientY);
    };
    const onEnd = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      const shouldFeed = e.type === 'pointerup' && updatePointerState(e.clientX, e.clientY);
      dragRef.current = null;
      hoverRef.current = false;
      isFoodHoveringRef.current = false;
      setActiveDrag(null);
      setIsHovering(false);
      if (shouldFeed) onFeed(d.food.id, e.clientX, e.clientY);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      isFoodHoveringRef.current = false;
    };
  }, [isFoodHoveringRef, onFeed, updatePointerState]);

  const startDrag = useCallback((food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    const d: ActiveFoodDrag = { food, pointerId: e.pointerId };
    dragRef.current = d;
    setActiveDrag(d);
    requestAnimationFrame(() => updatePointerState(e.clientX, e.clientY));
  }, [updatePointerState]);

  return { activeDrag, isHovering, ghostRef, startDrag };
}

