import { useState } from 'react';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { FOOD_ITEMS, KITCHEN_PANTRY_PAGE_SIZE } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import { useFoodDrag } from '../../hooks/useFoodDrag';

interface KitchenFoodTrayProps {
  foodInventory: Record<string, number>;
  frameRef: React.RefObject<HTMLElement>;
  isFoodHoveringRef: React.MutableRefObject<boolean>;
  foodPointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onFeed: (foodId: string, clientX: number, clientY: number) => void;
  onOpenFoodShop: () => void;
}

/**
 * Compact floating Kitchen Food Bar anchored above the bottom nav.
 * Shows only owned foods (3 per page) with smooth pointer drag-to-feed (touch & mouse).
 */
export function KitchenFoodTray({
  foodInventory, frameRef, isFoodHoveringRef, foodPointerRef, onFeed, onOpenFoodShop
}: KitchenFoodTrayProps) {
  const [page, setPage] = useState(0);
  const { activeDrag, isHovering, ghostRef, startDrag } = useFoodDrag({
    frameRef, isFoodHoveringRef, foodPointerRef, onFeed
  });
  const hud = THEME_CONFIG.hud;

  const ownedFoods = FOOD_ITEMS.filter((f) => (foodInventory[f.id] ?? 0) > 0);
  const totalPages = Math.max(1, Math.ceil(ownedFoods.length / KITCHEN_PANTRY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleFoods = ownedFoods.slice(
    safePage * KITCHEN_PANTRY_PAGE_SIZE,
    safePage * KITCHEN_PANTRY_PAGE_SIZE + KITCHEN_PANTRY_PAGE_SIZE
  );

  return (
    <>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-[calc(86px+env(safe-area-inset-bottom,0px))] z-20 px-3"
        aria-label="Kitchen pantry food bar"
      >
        <div
          className="pointer-events-auto mx-auto flex max-w-[392px] items-center justify-between gap-2 rounded-3xl border px-2.5 py-2 shadow-xl backdrop-blur-md"
          style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
        >
          {ownedFoods.length === 0 ? (
            <div className="flex w-full items-center justify-between gap-2 px-1 py-0.5">
              <span className="text-[11px] font-bold leading-tight" style={{ color: hud.textSecondary }}>
                No food left! Buy treats in Shop
              </span>
              <button
                type="button"
                onClick={onOpenFoodShop}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition active:scale-95"
                style={{ backgroundColor: hud.accentHoney }}
              >
                <ShoppingBag className="h-3.5 w-3.5" /> Open Food Shop
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                aria-label="Previous food page"
                disabled={safePage <= 0}
                onClick={() => setPage(Math.max(0, safePage - 1))}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition active:scale-90 disabled:opacity-35"
                style={{ backgroundColor: '#FFFBF3', borderColor: hud.border }}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex flex-1 flex-col items-center gap-1">
                <div className="grid w-full grid-cols-3 gap-1.5">
                  {visibleFoods.map((food) => {
                    const qty = foodInventory[food.id] ?? 0;
                    const draggingThis = activeDrag?.food.id === food.id;
                    return (
                      <button
                        key={food.id}
                        type="button"
                        onPointerDown={(e) => startDrag(food, e)}
                        className={`relative flex touch-none select-none flex-col items-center justify-center rounded-2xl border px-1 py-1.5 transition ${
                          draggingThis ? 'scale-95 opacity-45' : 'active:scale-95'
                        } cursor-grab active:cursor-grabbing`}
                        style={{ backgroundColor: food.accentColor ?? '#FFF7EB', borderColor: hud.border }}
                        title={`Drag ${food.name} to Freya!`}
                      >
                        <span className="pointer-events-none text-2xl leading-none">{food.emoji}</span>
                        <span className="pointer-events-none mt-0.5 max-w-full truncate text-[9px] font-extrabold leading-tight">
                          {food.name.split(' ').slice(-1)[0]}
                        </span>
                        <span
                          className="pointer-events-none absolute -right-1 -top-1 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-sm"
                          style={{ backgroundColor: '#6A4D3D' }}
                        >
                          x{qty}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 text-[9px] font-extrabold" style={{ color: hud.textSecondary }}>
                  <span>Drag to feed Freya</span>
                  <span>&middot;</span>
                  <span>{safePage + 1} / {totalPages}</span>
                </div>
              </div>

              <button
                type="button"
                aria-label="Next food page"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage(Math.min(totalPages - 1, safePage + 1))}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition active:scale-90 disabled:opacity-35"
                style={{ backgroundColor: '#FFFBF3', borderColor: hud.border }}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Smooth floating food sprite following finger/cursor */}
      {activeDrag && (
        <div
          ref={ghostRef}
          className="pointer-events-none fixed left-0 top-0 z-50 flex flex-col items-center will-change-transform"
          style={{ transform: 'translate3d(-200px, -200px, 0)' }}
        >
          {isHovering && (
            <span className="mb-1 rounded-full bg-[#4A3428]/90 px-2 py-0.5 text-[10px] font-extrabold text-[#FFF6E5] shadow-md">
              Drop to feed!
            </span>
          )}
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full text-4xl shadow-2xl transition-transform duration-150 ${
              isHovering ? 'scale-125 ring-4 ring-[#F6C278]' : 'scale-105'
            }`}
            style={{ backgroundColor: isHovering ? '#FFF6DB' : 'rgba(255, 251, 243, 0.92)' }}
          >
            {activeDrag.food.emoji}
          </div>
        </div>
      )}
    </>
  );
}
