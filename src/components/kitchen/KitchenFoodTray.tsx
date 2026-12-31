import { useEffect, useState } from 'react';
import type { MouthScreenPos } from '../pet/FreyaModel';
import { useFoodDrag } from '../../hooks/useFoodDrag';
import type { FoodItem } from '../../types/game';
import { GameIcon } from '../shared/GameIcon';
import { KitchenPantryGrid } from './KitchenPantryGrid';

interface KitchenFoodTrayProps {
  foodInventory: Record<string, number>;
  frameRef: React.RefObject<HTMLElement>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  mouthScreenPosRef?: React.MutableRefObject<MouthScreenPos>;
  isPetPresent?: boolean;
  hide2DDragGhost?: boolean;
  onDragFoodChange?: (food: FoodItem | null) => void;
  onFeed: (foodId: string, clientX: number, clientY: number) => void;
  onBlockedFeed?: () => void;
  onOpenFoodStore: () => void;
}

/**
 * Clean floating Kitchen pantry bar above bottom nav.
 * Shows custom `<GameIcon>` while dragging, or hides the 2D ghost automatically when a 3D `.glb` food preview loads in `PetCanvas`.
 */
export function KitchenFoodTray({
  foodInventory, frameRef, isFoodHoveringRef, foodPointerRef, mouthScreenPosRef,
  isPetPresent = true, hide2DDragGhost = false, onDragFoodChange,
  onFeed, onBlockedFeed, onOpenFoodStore
}: KitchenFoodTrayProps) {
  const [pantryPage, setPantryPage] = useState(0);
  const { activeDrag, isHovering, ghostRef, startDrag } = useFoodDrag({
    frameRef, isFoodHoveringRef, foodPointerRef, mouthScreenPosRef, onFeed
  });

  useEffect(() => {
    onDragFoodChange?.(activeDrag?.food ?? null);
  }, [activeDrag?.food, onDragFoodChange]);

  useEffect(() => () => { onDragFoodChange?.(null); }, [onDragFoodChange]);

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

      {/* Always mounted during drag so ghostRef tracks pointer; hidden when a 3D `.glb` food model renders */}
      {activeDrag && (
        <div
          ref={ghostRef}
          className={`pointer-events-none fixed left-0 top-0 z-50 flex items-center justify-center will-change-transform ${
            hide2DDragGhost ? 'opacity-0' : 'opacity-100'
          }`}
          style={{ transform: 'translate3d(-200px, -200px, 0)' }}
        >
          <span
            className={`inline-flex items-center justify-center drop-shadow-[0_10px_14px_rgba(51,34,25,0.42)] transition-transform duration-150 ${
              isHovering ? 'scale-125' : 'scale-105'
            }`}
          >
            <GameIcon src={activeDrag.food.iconPath} size={62} />
          </span>
        </div>
      )}
    </>
  );
}
