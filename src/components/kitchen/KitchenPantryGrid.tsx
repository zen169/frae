import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react';
import { FEEDING_CONFIG } from '../../config/feedingConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveFoodDrag } from '../../hooks/useFoodDrag';
import type { FoodItem } from '../../types/game';
import { FOOD_ITEMS } from '../../utils/foodCatalog';
import { KitchenCeramicPlate, type PlateCatchPulse, type PlateStepPulse } from './KitchenCeramicPlate';

interface KitchenPantryGridProps {
  foodInventory: Record<string, number>;
  activeDrag: ActiveFoodDrag | null;
  refillingIds: readonly string[];
  refillPopSeq: Record<string, number>;
  catchPulse: PlateCatchPulse | null;
  registerPlateRef: (foodId: string, el: HTMLButtonElement | null) => void;
  onStartDrag: (food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => void;
  onStepPlate?: () => void;
  onOpenFoodStore: () => void;
}

/**
 * One-plate-at-a-time sliding Kitchen ceramic-plate carousel (up to 3 visible).
 * Smoothly collapses & slides remaining plates together when a food runs out,
 * shows only the glossy Cart button once the exit animation clears on an empty pantry.
 */
export function KitchenPantryGrid({
  foodInventory, activeDrag, refillingIds, refillPopSeq, catchPulse,
  registerPlateRef, onStartDrag, onStepPlate, onOpenFoodStore
}: KitchenPantryGridProps) {
  const tcfg = FEEDING_CONFIG.tray;
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const hud = THEME_CONFIG.hud;

  const ownedFoods = FOOD_ITEMS.filter((f) => (foodInventory[f.id] ?? 0) > 0);
  const maxStart = Math.max(0, ownedFoods.length - tcfg.visiblePlates);
  const [startIndex, setStartIndex] = useState(0);
  const [stepPulse, setStepPulse] = useState<PlateStepPulse>({ dir: 1, seq: 0 });
  const [showEmptyCart, setShowEmptyCart] = useState(() => ownedFoods.length === 0);
  const swipeStartRef = useRef<{ id: number; x: number; y: number } | null>(null);

  const safeStart = Math.min(startIndex, maxStart);
  const showArrows = ownedFoods.length > tcfg.visiblePlates;
  const pitchPx = tcfg.plateWidthPx + tcfg.plateGapPx;
  const trackViewportWidth = tcfg.visiblePlates * tcfg.plateWidthPx + (tcfg.visiblePlates - 1) * tcfg.plateGapPx;
  const padXPx = 8;
  const trackX = ownedFoods.length > tcfg.visiblePlates ? -safeStart * pitchPx : 0;

  // Keep startIndex clamped smoothly whenever plates vanish so the tray never shows an empty gap.
  useEffect(() => {
    setStartIndex((prev) => (prev > maxStart ? maxStart : prev));
  }, [maxStart]);

  // Let the final empty plate finish shrinking out before popping in the glossy Cart button.
  useEffect(() => {
    if (ownedFoods.length > 0) {
      setShowEmptyCart(false);
      return undefined;
    }
    const tid = window.setTimeout(() => setShowEmptyCart(true), tcfg.emptyCartDelayMs);
    return () => window.clearTimeout(tid);
  }, [ownedFoods.length, tcfg.emptyCartDelayMs]);

  const stepBy = useCallback((dir: 1 | -1) => {
    const next = Math.max(0, Math.min(maxStart, safeStart + dir));
    if (next === safeStart) return;
    setStartIndex(next);
    setStepPulse((p) => ({ dir, seq: p.seq + 1 }));
    onStepPlate?.();
  }, [maxStart, onStepPlate, safeStart]);

  const handleTrayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!showArrows) return;
    if ((e.target as HTMLElement).closest('[data-plate-btn="true"]')) return;
    swipeStartRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };

  const handleTrayPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    if (!start || start.id !== e.pointerId) return;
    swipeStartRef.current = null;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) >= tcfg.swipeThresholdPx && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stepBy(dx < 0 ? 1 : -1);
    }
  };

  const cancelSwipe = () => { swipeStartRef.current = null; };

  if (showEmptyCart) {
    return (
      <div className="flex w-full items-center justify-center">
        <motion.button
          type="button"
          initial={{ scale: 0.45, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 410, damping: 20, mass: 0.78 }}
          onClick={onOpenFoodStore}
          aria-label="Open food store"
          className="glossy-circle flex h-[54px] w-[54px] items-center justify-center hover:brightness-105"
          style={{ background: g.shopBg }}
        >
          <span className="glossy-sheen" />
          <ShoppingCart className="game-icon-shadow relative z-10 h-[25px] w-[25px]" style={{ color: cozy.cream }} strokeWidth={2.2} />
        </motion.button>
      </div>
    );
  }

  return (
    <div
      className="flex touch-none items-end justify-center gap-1"
      onPointerDown={handleTrayPointerDown}
      onPointerUp={handleTrayPointerUp}
      onPointerCancel={cancelSwipe}
      onPointerLeave={cancelSwipe}
    >
      <AnimatePresence initial={false}>
        {showArrows && (
          <motion.button
            key="prev-plate"
            type="button"
            aria-label="Previous food plate"
            disabled={safeStart <= 0}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: safeStart <= 0 ? 0.35 : 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.18 }}
            onClick={() => stepBy(-1)}
            className="glossy-circle mb-[10px] flex h-[34px] w-[34px] shrink-0 items-center justify-center disabled:cursor-default"
            style={{ background: g.noteBg, color: cozy.cocoa, borderColor: hud.border }}
          >
            <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={2.7} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Horizontal clip viewport keeps vertical headspace clear for wobble, badge & refill bounce */}
      <div
        className="pointer-events-none relative overflow-x-clip overflow-y-visible pt-[22px] pb-[6px]"
        style={{ width: `${trackViewportWidth + padXPx * 2}px`, paddingLeft: `${padXPx}px`, paddingRight: `${padXPx}px` }}
      >
        <motion.div
          animate={{ x: trackX }}
          transition={{ type: 'spring', stiffness: 315, damping: 27, mass: 0.86 }}
          className={`pointer-events-auto relative flex items-end ${
            ownedFoods.length <= tcfg.visiblePlates ? 'justify-center' : 'justify-start'
          }`}
          style={{ width: `${trackViewportWidth}px`, minHeight: `${tcfg.plateHeightPx}px`, gap: `${tcfg.plateGapPx}px` }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {ownedFoods.map((food) => {
              const qty = foodInventory[food.id] ?? 0;
              const isHeldOrReturning = Boolean(
                activeDrag && activeDrag.food.id === food.id && (activeDrag.phase === 'dragging' || activeDrag.phase === 'returning')
              );
              const isRefilling = refillingIds.includes(food.id);
              const isFoodHidden = isHeldOrReturning || isRefilling;
              const displayQty = isHeldOrReturning ? Math.max(0, qty - 1) : qty;

              return (
                <KitchenCeramicPlate
                  key={food.id}
                  food={food}
                  displayQty={displayQty}
                  isFoodHidden={isFoodHidden}
                  refillPopSeq={refillPopSeq[food.id] ?? 0}
                  stepPulse={stepPulse}
                  catchPulse={catchPulse}
                  registerPlateRef={registerPlateRef}
                  onStartDrag={onStartDrag}
                />
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>

      <AnimatePresence initial={false}>
        {showArrows && (
          <motion.button
            key="next-plate"
            type="button"
            aria-label="Next food plate"
            disabled={safeStart >= maxStart}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: safeStart >= maxStart ? 0.35 : 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.18 }}
            onClick={() => stepBy(1)}
            className="glossy-circle mb-[10px] flex h-[34px] w-[34px] shrink-0 items-center justify-center disabled:cursor-default"
            style={{ background: g.noteBg, color: cozy.cocoa, borderColor: hud.border }}
          >
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={2.7} />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
