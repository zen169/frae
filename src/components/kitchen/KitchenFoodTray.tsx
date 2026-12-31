import { useState } from 'react';
import type { MouthScreenPos } from '../pet/FreyaModel';
import { useFoodDrag } from '../../hooks/useFoodDrag';
import type { FoodItem } from '../../types/game';
import { KitchenPantryGrid } from './KitchenPantryGrid';

interface KitchenFoodTrayProps {
  foodInventory: Record<string, number>;
  frameRef: React.RefObject<HTMLElement>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  isPetPresent?: boolean;
  onFeed: (foodId: string, clientX: number, clientY: number) => void;
  onBlockedFeed?: () => void;
  onOpenFoodStore: () => void;
}

/**
 * Clean floating Kitchen pantry bar above bottom nav (tabs & tutorial text removed).
 * Buying food now lives inside the clickable 3D Refrigerator (`Fridge3D` -> `FoodStoreOverlay`).
 */
export function KitchenFoodTray({
  foodInventory, frameRef, isFoodHoveringRef, foodPointerRef, mouthScreenPosRef, isPetPresent = true, onFeed, onBlockedFeed, onOpenFoodStore
}: KitchenFoodTrayProps) {
  const [pantryPage, setPantryPage] = useState(0);
  const { activeDrag, isHovering, ghostRef, startDrag } = useFoodDrag({
    frameRef, isFoodHoveringRef, foodPointerRef, mouthScreenPosRef, onFeed
  });
  const handleStartDrag = (food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isPetPresent) {
      e.preventDefault();
      isFoodHoveringRef.current = false;
      onBlockedFeed?.();
      return;
    }
    startDrag(food, e);
  };

  return (
    <>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom,0px))] z-20 px-4"
        aria-label="Kitchen pantry"
      >
        <div className="pointer-events-auto mx-auto flex w-fit max-w-[360px] items-center justify-center rounded-full px-3 py-1">
          <KitchenPantryGrid
            foodInventory={foodInventory}
            page={pantryPage}
            activeDrag={activeDrag}
            onChangePage={setPantryPage}
            onStartDrag={handleStartDrag}
            onOpenFoodStore={onOpenFoodStore}
          />
        </div>
      </div>

      {/* Background-free floating food sprite following finger/cursor */}
      {activeDrag && (
        <div
          ref={ghostRef}
          className="pointer-events-none fixed left-0 top-0 z-50 flex items-center justify-center will-change-transform"
          style={{ transform: 'translate3d(-200px, -200px, 0)' }}
        >
          <span
            className={`text-[58px] leading-none drop-shadow-[0_10px_14px_rgba(51,34,25,0.42)] transition-transform duration-150 ${
              isHovering ? 'scale-125' : 'scale-105'
            }`}
          >
            {activeDrag.food.emoji}
          </span>
        </div>
      )}
    </>
  );
}
