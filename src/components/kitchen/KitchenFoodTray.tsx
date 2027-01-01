import { useCallback, useEffect, useRef, useState } from 'react';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { useFoodDrag, type FoodOriginRect } from '../../hooks/useFoodDrag';
import type { FoodItem } from '../../types/game';
import type { FoodDragVisualRef, KitchenPlateSlotRef } from '../../utils/kitchenTray3D';
import { playSound } from '../../utils/sound';
import type { MouthScreenPos } from '../pet/FreyaModel';
import type { PlateCatchPulse } from './KitchenCeramicPlate';
import { KitchenPantryGrid } from './KitchenPantryGrid';

interface KitchenFoodTrayProps {
  foodInventory: Record<string, number>;
  frameRef: React.RefObject<HTMLElement>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  isFoodAboveRef?: React.MutableRefObject<boolean>;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  dragVisualRef?: React.MutableRefObject<FoodDragVisualRef>;
  traySlotsRef?: React.MutableRefObject<Map<string, KitchenPlateSlotRef>>;
  onTraySlotTopologyChange?: () => void;
  isPetPresent?: boolean;
  soundMuted?: boolean;
  onDragFoodChange?: (food: FoodItem | null) => void;
  onFeed: (foodId: string, clientX: number, clientY: number, mode?: 'mouth' | 'catch') => void;
  onBlockedFeed?: () => void;
  onOpenFoodStore: () => void;
}

/**
 * Pure 3D-backed floating Kitchen tray overlay (zero 2D food SVGs or drag ghosts):
 * pointer events, spring carousel physics, `xN` badges, and `useFoodDrag` flights
 * drive `KitchenPlates3D` and `DraggedFood3D` cleanly at 60fps.
 */
export function KitchenFoodTray({
  foodInventory, frameRef, isFoodHoveringRef, isFoodAboveRef, foodPointerRef, mouthScreenPosRef,
  dragVisualRef, traySlotsRef, onTraySlotTopologyChange,
  isPetPresent = true, soundMuted = false,
  onDragFoodChange, onFeed, onBlockedFeed, onOpenFoodStore
}: KitchenFoodTrayProps) {
  const plateRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const refillTimersRef = useRef<Map<string, number>>(new Map());
  const inventoryRef = useRef(foodInventory);
  inventoryRef.current = foodInventory;
  const soundMutedRef = useRef(soundMuted);
  soundMutedRef.current = soundMuted;

  const [refillingIds, setRefillingIds] = useState<string[]>([]);
  const [refillPopSeq, setRefillPopSeq] = useState<Record<string, number>>({});
  const [catchPulse, setCatchPulse] = useState<PlateCatchPulse | null>(null);

  useEffect(() => () => {
    refillTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    refillTimersRef.current.clear();
  }, []);

  const registerPlateRef = useCallback((foodId: string, el: HTMLButtonElement | null, matchEl?: HTMLButtonElement | null) => {
    if (el) {
      plateRefs.current.set(foodId, el);
    } else if (!matchEl || plateRefs.current.get(foodId) === matchEl) {
      plateRefs.current.delete(foodId);
    }
  }, []);

  const getPlateIconRect = useCallback((foodId: string): FoodOriginRect | null => {
    const btn = plateRefs.current.get(foodId);
    if (!btn) return null;
    const slot = btn.querySelector<HTMLElement>('[data-plate-icon-slot="true"]') ?? btn;
    const rect = slot.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      centerX: rect.left + rect.width * 0.5,
      centerY: rect.top + rect.height * 0.5,
      sizePx: Math.max(24, Math.round(rect.width))
    };
  }, []);

  const getFoodQty = useCallback((foodId: string) => inventoryRef.current[foodId] ?? 0, []);

  const cancelRefill = useCallback((foodId: string) => {
    const existing = refillTimersRef.current.get(foodId);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      refillTimersRef.current.delete(foodId);
    }
    setRefillingIds((prev) => (prev.includes(foodId) ? prev.filter((id) => id !== foodId) : prev));
  }, []);

  const handleStartFeedFlight = useCallback((foodId: string, remainingQty: number) => {
    cancelRefill(foodId);
    if (remainingQty < 1) return;

    setRefillingIds((prev) => (prev.includes(foodId) ? prev : [...prev, foodId]));
    const delayMs = (FEEDING_CONFIG.tray.feedShrinkSec + FEEDING_CONFIG.tray.refillBeatSec) * 1000;
    const tid = window.setTimeout(() => {
      refillTimersRef.current.delete(foodId);
      setRefillingIds((prev) => prev.filter((id) => id !== foodId));
      setRefillPopSeq((prev) => ({ ...prev, [foodId]: (prev[foodId] ?? 0) + 1 }));
    }, delayMs);
    refillTimersRef.current.set(foodId, tid);
  }, [cancelRefill]);

  const handleReturnCatch = useCallback((foodId: string, dirSign: 1 | -1) => {
    playSound('tap', soundMutedRef.current);
    setCatchPulse((prev) => ({ foodId, dirSign, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handleStepPlate = useCallback(() => {
    playSound('card_flip', soundMutedRef.current);
  }, []);

  const { activeDrag, startDrag } = useFoodDrag({
    frameRef,
    isFoodHoveringRef,
    isFoodAboveRef,
    foodPointerRef,
    mouthScreenPosRef,
    dragVisualRef,
    getPlateIconRect,
    getFoodQty,
    onFeed,
    onStartFeedFlight: handleStartFeedFlight,
    onReturnCatch: handleReturnCatch,
    onCancelRefill: cancelRefill
  });

  useEffect(() => {
    onDragFoodChange?.(activeDrag ? activeDrag.food : null);
  }, [activeDrag, onDragFoodChange]);

  useEffect(() => () => { onDragFoodChange?.(null); }, [onDragFoodChange]);

  const handleStartDrag = useCallback((food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isPetPresent) {
      e.preventDefault();
      isFoodHoveringRef.current = false;
      onBlockedFeed?.();
      return;
    }
    startDrag(food, e);
  }, [isFoodHoveringRef, isPetPresent, onBlockedFeed, startDrag]);

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-[calc(86px+env(safe-area-inset-bottom,0px))] z-20"
      aria-label="Kitchen pantry"
    >
      <div className="pointer-events-auto w-full">
        <KitchenPantryGrid
          foodInventory={foodInventory}
          activeDrag={activeDrag}
          refillingIds={refillingIds}
          refillPopSeq={refillPopSeq}
          catchPulse={catchPulse}
          traySlotsRef={traySlotsRef}
          onTraySlotTopologyChange={onTraySlotTopologyChange}
          registerPlateRef={registerPlateRef}
          onStartDrag={handleStartDrag}
          onStepPlate={handleStepPlate}
          onOpenFoodStore={onOpenFoodStore}
        />
      </div>
    </div>
  );
}
