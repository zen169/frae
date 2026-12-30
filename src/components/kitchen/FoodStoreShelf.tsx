import { getFoodRequiredLevel } from '../../config/levelRewardsConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FoodItem } from '../../types/game';

interface FoodStoreShelfProps {
  foods: FoodItem[];
  level: number;
  coins: number;
  foodInventory: Record<string, number>;
  onTapFood: (food: FoodItem, e: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Single 3D-styled wooden shelf row for `FoodStoreOverlay`:
 * food items rest cleanly on oval ceramic saucers with `xN` corner badge and `₱ Price` (or `🔒 Lv.X`) pill below.
 */
export function FoodStoreShelf({ foods, level, coins, foodInventory, onTapFood }: FoodStoreShelfProps) {
  const cozy = THEME_CONFIG.cozyPalette;

  return (
    <div className="relative flex flex-col items-center">
      {/* Food items resting on subtle oval ceramic saucers */}
      <div className="relative z-10 flex w-full items-end justify-evenly px-4 pb-[3px]">
        {foods.map((food) => {
          const qty = foodInventory[food.id] ?? 0;
          const reqLv = getFoodRequiredLevel(food.id);
          const isLocked = level < reqLv;
          const canAfford = !isLocked && coins >= food.price;
          return (
            <button
              key={food.id}
              type="button"
              disabled={isLocked}
              onClick={(e) => { if (!isLocked) onTapFood(food, e); }}
              aria-label={isLocked ? `${food.name} locked until level ${reqLv}` : `Buy ${food.name} for ₱${food.price}`}
              className={`group relative flex flex-col items-center focus:outline-none transition-transform duration-150 ${
                isLocked ? 'cursor-not-allowed opacity-75' : canAfford ? 'hover:-translate-y-0.5 active:scale-90' : 'opacity-80 active:scale-90'
              }`}
            >
              <div className="relative flex flex-col items-center">
                {qty > 0 && !isLocked && (
                  <span
                    className="absolute -right-2 -top-1 z-20 rounded-full border border-white/80 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white shadow-md"
                    style={{ backgroundColor: '#5B3D2C' }}
                  >
                    x{qty}
                  </span>
                )}
                <span
                  className={`relative z-10 -mb-2.5 text-[52px] leading-none drop-shadow-[0_6px_6px_rgba(68,36,8,0.28)] ${isLocked ? 'grayscale-[35%] opacity-80' : ''}`}
                  aria-hidden="true"
                >
                  {food.emoji}
                </span>
                {/* White ceramic oval saucer/plate */}
                <span
                  aria-hidden="true"
                  className="h-[15px] w-[76px] rounded-[50%] border border-[#E4D5BF]"
                  style={{
                    background: 'radial-gradient(ellipse at 50% 35%, #FFFFFF 0%, #F5ECE0 72%, #D9C8B2 100%)',
                    boxShadow: '0 4px 5px rgba(74, 42, 12, 0.28)'
                  }}
                />
              </div>

              {/* Crisp ₱ Price pill (or 🔒 Lv.X badge while locked) sitting below the shelf lip */}
              <span
                className="mt-2 inline-flex min-w-[66px] items-center justify-center rounded-lg border px-2 py-0.5 text-[13px] font-extrabold leading-tight shadow-[0_3px_0_rgba(74,42,12,0.34)]"
                style={{
                  backgroundColor: isLocked ? '#EAE0D2' : canAfford ? '#FFFDF7' : '#F2E5D5',
                  borderColor: isLocked ? '#A58E76' : '#9C7046',
                  color: isLocked ? '#6E5846' : canAfford ? cozy.cocoaDeep : '#8A6A52'
                }}
              >
                {isLocked ? `\uD83D\uDD12 Lv.${reqLv}` : `₱${food.price.toLocaleString()}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3D Wooden Shelf Plank positioned directly under the saucers & behind the price pills */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[26px] z-0">
        <div className="h-[16px] w-full" style={{ background: 'linear-gradient(180deg, #E2BE93 0%, #F5E0C2 100%)' }} />
        <div className="h-[12px] w-full" style={{ background: 'linear-gradient(180deg, #C7996B 0%, #9E7147 100%)', boxShadow: '0 7px 10px rgba(74, 38, 4, 0.34)' }} />
      </div>
    </div>
  );
}

