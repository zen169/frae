import { ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react';
import { KITCHEN_PANTRY_PAGE_SIZE } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveFoodDrag } from '../../hooks/useFoodDrag';
import type { FoodItem } from '../../types/game';
import { FOOD_ITEMS } from '../../utils/foodCatalog';
import { GameIcon } from '../shared/GameIcon';

interface KitchenPantryGridProps {
  foodInventory: Record<string, number>;
  page: number;
  activeDrag: ActiveFoodDrag | null;
  onChangePage: (page: number) => void;
  onStartDrag: (food: FoodItem, e: React.PointerEvent<HTMLButtonElement>) => void;
  onOpenFoodStore: () => void;
}

/**
 * Pure background-free floating food icons (3/page) with only a tiny corner `xN` badge.
 * Arrows appear only when owned foods exceed 3; empty pantry shows only a glossy Cart button.
 */
export function KitchenPantryGrid({
  foodInventory, page, activeDrag, onChangePage, onStartDrag, onOpenFoodStore
}: KitchenPantryGridProps) {
  const g = THEME_CONFIG.gameHud;
  const cozy = THEME_CONFIG.cozyPalette;
  const hud = THEME_CONFIG.hud;

  const ownedFoods = FOOD_ITEMS.filter((f) => (foodInventory[f.id] ?? 0) > 0);
  const totalPages = Math.max(1, Math.ceil(ownedFoods.length / KITCHEN_PANTRY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const showArrows = ownedFoods.length > KITCHEN_PANTRY_PAGE_SIZE;
  const visibleFoods = ownedFoods.slice(
    safePage * KITCHEN_PANTRY_PAGE_SIZE,
    safePage * KITCHEN_PANTRY_PAGE_SIZE + KITCHEN_PANTRY_PAGE_SIZE
  );

  if (ownedFoods.length === 0) {
    return (
      <div className="flex w-full items-center justify-center">
        <button
          type="button"
          onClick={onOpenFoodStore}
          aria-label="Open food store"
          className="glossy-circle flex h-[54px] w-[54px] items-center justify-center hover:brightness-105"
          style={{ background: g.shopBg }}
        >
          <span className="glossy-sheen" />
          <ShoppingCart className="game-icon-shadow relative z-10 h-[25px] w-[25px]" style={{ color: cozy.cream }} strokeWidth={2.2} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-center gap-2">
      {showArrows && (
        <button
          type="button"
          aria-label="Previous food page"
          disabled={safePage <= 0}
          onClick={() => onChangePage(Math.max(0, safePage - 1))}
          className="glossy-circle flex h-[36px] w-[36px] shrink-0 items-center justify-center disabled:opacity-35"
          style={{ background: g.noteBg, color: cozy.cocoa, borderColor: hud.border }}
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2.6} />
        </button>
      )}

      <div className="flex items-center justify-center gap-5 px-2">
        {visibleFoods.map((food) => {
          const qty = foodInventory[food.id] ?? 0;
          const draggingThis = activeDrag?.food.id === food.id;
          return (
            <button
              key={food.id}
              type="button"
              onPointerDown={(e) => onStartDrag(food, e)}
              aria-label={food.name}
              className={`relative flex h-[54px] w-[54px] touch-none select-none items-center justify-center bg-transparent p-0 transition-transform ${
                draggingThis ? 'scale-90 opacity-40' : 'hover:scale-105 active:scale-95'
              } cursor-grab active:cursor-grabbing`}
            >
              <GameIcon
                src={food.iconPath}
                size={46}
                className="pointer-events-none drop-shadow-[0_5px_6px_rgba(51,34,25,0.34)]"
              />
              <span
                className="pointer-events-none absolute -right-1 -top-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white shadow-md"
                style={{ backgroundColor: '#5B3D2C' }}
              >
                x{qty}
              </span>
            </button>
          );
        })}
      </div>

      {showArrows && (
        <button
          type="button"
          aria-label="Next food page"
          disabled={safePage >= totalPages - 1}
          onClick={() => onChangePage(Math.min(totalPages - 1, safePage + 1))}
          className="glossy-circle flex h-[36px] w-[36px] shrink-0 items-center justify-center disabled:opacity-35"
          style={{ background: g.noteBg, color: cozy.cocoa, borderColor: hud.border }}
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2.6} />
        </button>
      )}
    </div>
  );
}
