import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveFoodDrag } from '../../hooks/useFoodDrag';
import type { FoodItem } from '../../types/game';
import { FOOD_ITEMS } from '../../utils/foodCatalog';
import type { KitchenPlateSlotRef, LoadedTray3DState } from '../../utils/kitchenTray3D';
import {
  CeramicPlateGraphic,
  KitchenCeramicPlate,
  type PlateCatchPulse,
  type PlateStepPulse
} from './KitchenCeramicPlate';

interface KitchenPantryGridProps {
  foodInventory: Record<string, number>;
  activeDrag: ActiveFoodDrag | null;
  refillingIds: readonly string[];
  refillPopSeq: Record<string, number>;
  catchPulse: PlateCatchPulse | null;
  loadedTray3D?: LoadedTray3DState;
  traySlotsRef?: React.MutableRefObject<Map<string, KitchenPlateSlotRef>>;
  onTraySlotTopologyChange?: () => void;
  registerPlateRef: (foodId: string, el: HTMLButtonElement | null, matchEl?: HTMLButtonElement | null) => void;
  onStartDrag: (food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => void;
  onStepPlate?: () => void;
  onOpenFoodStore: () => void;
}

interface ExitingLoopGhost {
  key: number;
  food: FoodItem;
  x: number;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;
const LOOP_OFFSETS = [-2, -1, 0, 1, 2] as const;

/**
 * Full-width ceramic-plate carousel:
 * - `>3` foods: infinite 5-slot circular loop with off-screen edge shrink/grow (`0.55 <-> 1.0`).
 * - `1-3` foods: centered static layout with `AnimatePresence` gap-collapse and no wrap duplicates.
 * - Empty pantry: single glossy Cart button after the last plate finishes exiting.
 */
export function KitchenPantryGrid({
  foodInventory, activeDrag, refillingIds, refillPopSeq, catchPulse,
  loadedTray3D, traySlotsRef, onTraySlotTopologyChange,
  registerPlateRef, onStartDrag, onStepPlate, onOpenFoodStore
}: KitchenPantryGridProps) {
  const tcfg = FEEDING_CONFIG.tray;
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const hud = THEME_CONFIG.hud;

  const ownedFoods = useMemo(
    () => FOOD_ITEMS.filter((f) => (foodInventory[f.id] ?? 0) > 0),
    [foodInventory]
  );
  const isLooping = ownedFoods.length > tcfg.visiblePlates;

  const [centerSlot, setCenterSlot] = useState(0);
  const [phaseShift, setPhaseShift] = useState(0);
  const [stepPulse, setStepPulse] = useState<PlateStepPulse>({ dir: 1, seq: 0 });
  const [showEmptyCart, setShowEmptyCart] = useState(() => ownedFoods.length === 0);
  const [exitingGhost, setExitingGhost] = useState<ExitingLoopGhost | null>(null);

  const swipeStartRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const prevStateRef = useRef({ foods: ownedFoods, centerSlot, phaseShift });
  const ghostSeqRef = useRef(1);
  const ghostTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (ghostTimerRef.current !== null) window.clearTimeout(ghostTimerRef.current);
  }, []);

  // Cancel any pending tray swipe immediately when a food drag becomes active.
  useEffect(() => {
    if (activeDrag?.phase === 'dragging') swipeStartRef.current = null;
  }, [activeDrag?.phase]);

  // Preserve visual anchor on food removal in loop mode & briefly animate the empty plate shrinking out.
  useEffect(() => {
    const prev = prevStateRef.current;
    prevStateRef.current = { foods: ownedFoods, centerSlot, phaseShift };
    if (ownedFoods.length >= prev.foods.length || prev.foods.length <= tcfg.visiblePlates) return;

    const removed = prev.foods.find((pf) => !ownedFoods.some((of) => of.id === pf.id));
    if (removed) {
      for (const rel of [-1, 0, 1] as const) {
        const idx = mod(prev.centerSlot + rel + prev.phaseShift, prev.foods.length);
        if (prev.foods[idx]?.id === removed.id) {
          if (ghostTimerRef.current !== null) window.clearTimeout(ghostTimerRef.current);
          setExitingGhost({ key: ghostSeqRef.current++, food: removed, x: rel * tcfg.sideOffsetPx });
          ghostTimerRef.current = window.setTimeout(() => {
            ghostTimerRef.current = null;
            setExitingGhost(null);
          }, 280);
          break;
        }
      }
    }

    if (ownedFoods.length > tcfg.visiblePlates) {
      const prevAnchor = prev.foods[mod(prev.centerSlot + prev.phaseShift, prev.foods.length)];
      const keptIdx = prevAnchor ? ownedFoods.findIndex((f) => f.id === prevAnchor.id) : -1;
      const targetIdx = keptIdx >= 0 ? keptIdx : mod(prev.centerSlot + prev.phaseShift, ownedFoods.length);
      setPhaseShift(targetIdx - mod(prev.centerSlot, ownedFoods.length));
    } else if (phaseShift !== 0) {
      setPhaseShift(0);
    }
  }, [centerSlot, ownedFoods, phaseShift, tcfg.sideOffsetPx, tcfg.visiblePlates]);

  useEffect(() => {
    if (ownedFoods.length > 0) {
      setShowEmptyCart(false);
      return undefined;
    }
    const tid = window.setTimeout(() => setShowEmptyCart(true), tcfg.emptyCartDelayMs);
    return () => window.clearTimeout(tid);
  }, [ownedFoods.length, tcfg.emptyCartDelayMs]);

  const stepBy = useCallback((dir: 1 | -1) => {
    if (!isLooping) return;
    setCenterSlot((prev) => prev + dir);
    setStepPulse((p) => ({ dir, seq: p.seq + 1 }));
    onStepPlate?.();
  }, [isLooping, onStepPlate]);

  const stepByRef = useRef(stepBy);
  stepByRef.current = stepBy;
  const activeDragPhaseRef = useRef(activeDrag?.phase ?? null);
  activeDragPhaseRef.current = activeDrag?.phase ?? null;

  // Window pointerup/cancel for tray swipes so releases outside the tray bar never get stuck.
  useEffect(() => {
    const onWinUp = (e: PointerEvent) => {
      const start = swipeStartRef.current;
      if (!start || start.id !== e.pointerId) return;
      swipeStartRef.current = null;
      if (activeDragPhaseRef.current === 'dragging') return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.abs(dx) >= tcfg.swipeThresholdPx && Math.abs(dx) > Math.abs(dy) * 1.2) {
        stepByRef.current(dx < 0 ? 1 : -1);
      }
    };
    const onWinCancel = (e: PointerEvent) => {
      if (swipeStartRef.current?.id === e.pointerId) swipeStartRef.current = null;
    };
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinCancel);
    return () => {
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinCancel);
    };
  }, [tcfg.swipeThresholdPx]);

  const handleTrayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isLooping || activeDrag?.phase === 'dragging') return;
    if ((e.target as HTMLElement).closest('[data-plate-btn="true"], [data-carousel-arrow="true"]')) return;
    swipeStartRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };

  if (showEmptyCart) {
    return (
      <div className="flex w-full items-center justify-center pb-2">
        <motion.button
          type="button"
          initial={{ scale: 0.45, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 410, damping: 20, mass: 0.78 }}
          onClick={onOpenFoodStore}
          aria-label="Open food store"
          className="glossy-circle flex h-[58px] w-[58px] items-center justify-center hover:brightness-105"
          style={{ background: g.shopBg }}
        >
          <span className="glossy-sheen" />
          <ShoppingCart className="game-icon-shadow relative z-10 h-[26px] w-[26px]" style={{ color: cozy.cream }} strokeWidth={2.2} />
        </motion.button>
      </div>
    );
  }

  return (
    <div
      className="relative w-full touch-none overflow-hidden pt-[28px] pb-[10px]"
      onPointerDown={handleTrayPointerDown}
    >
      <div className="relative w-full" style={{ height: `${tcfg.plateHeightPx}px` }}>
        {/* Left/right wrappers hold `absolute` so `.glossy-circle` (`position: relative`) never breaks alignment */}
        <AnimatePresence initial={false}>
          {isLooping && (
            <motion.div
              key="prev-plate"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 0.96, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto absolute left-2 top-1/2 z-30 -translate-y-1/2"
            >
              <button
                data-carousel-arrow="true"
                type="button"
                aria-label="Previous food plate"
                onClick={() => stepBy(-1)}
                className="glossy-circle flex h-[34px] w-[34px] items-center justify-center hover:brightness-105"
                style={{ background: g.noteBg, color: cozy.cocoa, borderColor: hud.border }}
              >
                <ChevronLeft className="h-[19px] w-[19px]" strokeWidth={2.8} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {isLooping ? (
          LOOP_OFFSETS.map((rel) => {
            const slotIdx = centerSlot + rel;
            const food = ownedFoods[mod(slotIdx + phaseShift, ownedFoods.length)];
            const absRel = Math.abs(rel);
            const x = rel === 0 ? 0 : Math.sign(rel) * (absRel === 1 ? tcfg.sideOffsetPx : tcfg.offscreenOffsetPx);
            const isVisible = absRel <= 1;
            const qty = foodInventory[food.id] ?? 0;
            const isHeldOrReturning = Boolean(
              activeDrag && activeDrag.food.id === food.id && (activeDrag.phase === 'dragging' || activeDrag.phase === 'returning')
            );
            const isRefilling = refillingIds.includes(food.id);
            const displayQty = isHeldOrReturning ? Math.max(0, qty - 1) : qty;

            return (
              <KitchenCeramicPlate
                key={`loop-${slotIdx}`}
                slotKey={`loop-${slotIdx}`}
                food={food}
                displayQty={displayQty}
                isFoodHidden={isHeldOrReturning || isRefilling}
                isRefOwner={isVisible}
                isInteractive={isVisible}
                hide2DPlate={Boolean(loadedTray3D?.plateReady)}
                hide2DFood={Boolean(loadedTray3D?.plateReady && loadedTray3D.foodIds.has(food.id))}
                refillPopSeq={refillPopSeq[food.id] ?? 0}
                stepPulse={stepPulse}
                catchPulse={catchPulse}
                loopPose={{
                  x,
                  scale: isVisible ? 1 : tcfg.edgeScale,
                  opacity: isVisible ? 1 : tcfg.edgeOpacity
                }}
                traySlotsRef={traySlotsRef}
                onTraySlotTopologyChange={onTraySlotTopologyChange}
                registerPlateRef={registerPlateRef}
                onStartDrag={onStartDrag}
              />
            );
          })
        ) : (
          <div
            className="flex h-full w-full items-end justify-center"
            style={{ gap: `${tcfg.plateGapPx}px` }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {ownedFoods.map((food) => {
                const qty = foodInventory[food.id] ?? 0;
                const isHeldOrReturning = Boolean(
                  activeDrag && activeDrag.food.id === food.id && (activeDrag.phase === 'dragging' || activeDrag.phase === 'returning')
                );
                const isRefilling = refillingIds.includes(food.id);
                const displayQty = isHeldOrReturning ? Math.max(0, qty - 1) : qty;

                return (
                  <KitchenCeramicPlate
                    key={food.id}
                    slotKey={food.id}
                    food={food}
                    displayQty={displayQty}
                    isFoodHidden={isHeldOrReturning || isRefilling}
                    isRefOwner
                    isInteractive
                    hide2DPlate={Boolean(loadedTray3D?.plateReady)}
                    hide2DFood={Boolean(loadedTray3D?.plateReady && loadedTray3D.foodIds.has(food.id))}
                    refillPopSeq={refillPopSeq[food.id] ?? 0}
                    stepPulse={stepPulse}
                    catchPulse={catchPulse}
                    traySlotsRef={traySlotsRef}
                    onTraySlotTopologyChange={onTraySlotTopologyChange}
                    registerPlateRef={registerPlateRef}
                    onStartDrag={onStartDrag}
                  />
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Brief shrink-out overlay when the last copy of a looped food hits zero */}
        <AnimatePresence>
          {exitingGhost && (
            <motion.div
              key={`exit-${exitingGhost.key}`}
              initial={{ x: exitingGhost.x, scale: 1, opacity: 1, y: 0 }}
              animate={{ x: exitingGhost.x, scale: 0.3, opacity: 0, y: 14 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeIn' }}
              className="pointer-events-none absolute bottom-0 left-1/2 z-10 flex flex-col items-center justify-end"
              style={{
                width: `${tcfg.plateWidthPx}px`,
                height: `${tcfg.plateHeightPx}px`,
                marginLeft: `${-tcfg.plateWidthPx / 2}px`
              }}
            >
              <CeramicPlateGraphic food={exitingGhost.food} displayQty={0} showBadge={false} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {isLooping && (
            <motion.div
              key="next-plate"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 0.96, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto absolute right-2 top-1/2 z-30 -translate-y-1/2"
            >
              <button
                data-carousel-arrow="true"
                type="button"
                aria-label="Next food plate"
                onClick={() => stepBy(1)}
                className="glossy-circle flex h-[34px] w-[34px] items-center justify-center hover:brightness-105"
                style={{ background: g.noteBg, color: cozy.cocoa, borderColor: hud.border }}
              >
                <ChevronRight className="h-[19px] w-[19px]" strokeWidth={2.8} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
