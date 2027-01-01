import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { useFoodDrag, type FoodOriginRect } from '../../hooks/useFoodDrag';
import type { FoodItem } from '../../types/game';
import type { FoodDragVisualRef, KitchenPlateSlotRef, LoadedTray3DState } from '../../utils/kitchenTray3D';
import { playSound } from '../../utils/sound';
import type { MouthScreenPos } from '../pet/FreyaModel';
import { GameIcon } from '../shared/GameIcon';
import type { PlateCatchPulse } from './KitchenCeramicPlate';
import { KitchenPantryGrid } from './KitchenPantryGrid';

interface KitchenFoodTrayProps {
  foodInventory: Record<string, number>;
  frameRef: React.RefObject<HTMLElement>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  dragVisualRef?: React.MutableRefObject<FoodDragVisualRef>;
  traySlotsRef?: React.MutableRefObject<Map<string, KitchenPlateSlotRef>>;
  loadedTray3D?: LoadedTray3DState;
  onTraySlotTopologyChange?: () => void;
  isPetPresent?: boolean;
  hide2DDragGhost?: boolean;
  soundMuted?: boolean;
  onDragFoodChange?: (food: FoodItem | null) => void;
  onFeed: (foodId: string, clientX: number, clientY: number) => void;
  onBlockedFeed?: () => void;
  onOpenFoodStore: () => void;
}

/**
 * Full-width floating Kitchen ceramic-plate carousel & smooth zero-cut drag-to-feed overlay.
 * Drives the floating food solely via Framer Motion MotionValues (zero transform conflicts),
 * preserving live mouth-only drop detection, 3D `.glb` previews (`DraggedFood3D`), and sleep guards.
 */
export function KitchenFoodTray({
  foodInventory, frameRef, isFoodHoveringRef, foodPointerRef, mouthScreenPosRef,
  dragVisualRef, traySlotsRef, loadedTray3D, onTraySlotTopologyChange,
  isPetPresent = true, hide2DDragGhost = false, soundMuted = false,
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

  const { activeDrag, xMV, yMV, scaleMV, rotateMV, opacityMV, startDrag } = useFoodDrag({
    frameRef,
    isFoodHoveringRef,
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

  const hideGhostForGlb = Boolean(activeDrag) && hide2DDragGhost;

  return (
    <>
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
            loadedTray3D={loadedTray3D}
            traySlotsRef={traySlotsRef}
            onTraySlotTopologyChange={onTraySlotTopologyChange}
            registerPlateRef={registerPlateRef}
            onStartDrag={handleStartDrag}
            onStepPlate={handleStepPlate}
            onOpenFoodStore={onOpenFoodStore}
          />
        </div>
      </div>

      {/* MotionValue-only positioning & scaling (zero competing style/animate transforms) */}
      {activeDrag && (
        <motion.div
          className={`pointer-events-none fixed left-0 top-0 z-50 flex items-center justify-center will-change-transform ${
            hideGhostForGlb ? 'opacity-0' : 'opacity-100'
          }`}
          style={{
            x: xMV,
            y: yMV,
            width: `${activeDrag.origin.sizePx}px`,
            height: `${activeDrag.origin.sizePx}px`,
            marginLeft: `${-activeDrag.origin.sizePx / 2}px`,
            marginTop: `${-activeDrag.origin.sizePx / 2}px`
          }}
        >
          <motion.span
            style={{ scale: scaleMV, rotate: rotateMV, opacity: opacityMV, transformOrigin: '50% 50%' }}
            className="inline-flex h-full w-full items-center justify-center drop-shadow-[0_12px_16px_rgba(51,34,25,0.44)]"
          >
            <GameIcon src={activeDrag.food.iconPath} size={activeDrag.origin.sizePx} />
          </motion.span>
        </motion.div>
      )}
    </>
  );
}
