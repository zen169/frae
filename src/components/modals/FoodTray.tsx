import { X } from 'lucide-react';
import { FOOD_ITEMS } from '../../utils/foodCatalog';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { FoodItem } from '../../types/game';
import { GameIcon } from '../shared/GameIcon';

interface FoodTrayProps {
  coins: number;
  onFeed: (food: FoodItem) => void;
  onClose: () => void;
}

export function FoodTray({ coins, onFeed, onClose }: FoodTrayProps) {
  const hud = THEME_CONFIG.hud;

  return (
    <div
      className="safe-bottom absolute inset-x-0 bottom-[96px] z-30 px-3"
      role="dialog"
      aria-label="Food tray"
    >
      <div
        className="rounded-3xl border p-3 shadow-xl backdrop-blur-md"
        style={{ backgroundColor: hud.surface, borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-xs font-extrabold tracking-wide">Feed Freya</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close food tray"
            className="flex h-6 w-6 items-center justify-center rounded-full transition active:scale-90"
            style={{ backgroundColor: hud.xpTrack, color: hud.textPrimary }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {FOOD_ITEMS.map((food) => {
            const canAfford = coins >= food.price;
            return (
              <button
                key={food.id}
                type="button"
                disabled={!canAfford}
                onClick={() => onFeed(food)}
                className="flex flex-col items-center gap-1 rounded-2xl border p-2 text-center transition active:scale-95 disabled:opacity-45"
                style={{ backgroundColor: '#FFF9F2', borderColor: hud.border }}
              >
                <GameIcon src={food.iconPath} size={32} />
                <span className="text-[10px] font-extrabold leading-tight">{food.name}</span>
                <span
                  className="rounded-full px-1.5 py-0.5 text-[9px] font-extrabold"
                  style={{
                    backgroundColor: food.price === 0 ? '#DCF5E8' : '#FFF1CE',
                    color: food.price === 0 ? '#2D8560' : '#A87918'
                  }}
                >
                  {food.price === 0 ? 'Free' : `₱${food.price.toLocaleString()}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

