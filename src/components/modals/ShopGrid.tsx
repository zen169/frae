import { Check } from 'lucide-react';
import { FOOD_ITEMS, SHOP_ITEMS } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, EquippedDecorByRoom, EquippedWardrobe, ShopItem, ShopTab } from '../../types/game';

interface ShopGridProps {
  tab: ShopTab;
  decorRoom: ActiveRoom;
  coins: number;
  ownedItems: string[];
  foodInventory: Record<string, number>;
  equippedWardrobe: EquippedWardrobe;
  equippedDecorByRoom: EquippedDecorByRoom;
  onBuyFood: (foodId: string) => void;
  onBuyOrEquip: (item: ShopItem) => void;
}

const SLOT_LABELS: Record<string, string> = { hat: 'Hat', glasses: 'Glasses', collar: 'Collar', outfit: 'Clothes' };

export function ShopGrid({
  tab, decorRoom, coins, ownedItems, foodInventory,
  equippedWardrobe, equippedDecorByRoom, onBuyFood, onBuyOrEquip
}: ShopGridProps) {
  const hud = THEME_CONFIG.hud;

  if (tab === 'food') {
    return (
      <div className="grid grid-cols-2 gap-2 overflow-y-auto pb-1">
        {FOOD_ITEMS.map((food) => {
          const ownedQty = foodInventory[food.id] ?? 0;
          const canAfford = coins >= food.price;
          return (
            <button
              key={food.id}
              type="button"
              disabled={!canAfford}
              onClick={() => onBuyFood(food.id)}
              className="relative flex flex-col gap-1.5 rounded-2xl border p-2.5 text-left transition active:scale-95 disabled:opacity-50"
              style={{ backgroundColor: '#FFFFFF', borderColor: hud.border }}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-2xl"
                  style={{ backgroundColor: food.accentColor ?? '#FFF5EB' }}
                >
                  {food.emoji}
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                  style={{ backgroundColor: ownedQty > 0 ? '#E2F5E9' : '#F3ECE2', color: ownedQty > 0 ? '#276E4E' : hud.textSecondary }}
                >
                  Owned: x{ownedQty}
                </span>
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold">{food.name}</div>
                <div className="mt-0.5 text-[10px] font-bold" style={{ color: hud.textSecondary }}>
                  +{food.hungerRestore} food &middot; +{food.happinessRestore} happy
                </div>
              </div>
              <div
                className="mt-0.5 inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{ backgroundColor: canAfford ? '#FFF1CE' : '#F1E8DE', color: canAfford ? '#8A5B10' : hud.textSecondary }}
              >
                Buy &middot; ₱{food.price.toLocaleString()}
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  const items = SHOP_ITEMS.filter((i) =>
    tab === 'clothing' ? i.category === 'clothing' : i.category === 'decor' && i.room === decorRoom
  );

  const isEquipped = (item: ShopItem) => {
    if (item.category === 'clothing') {
      return equippedWardrobe[item.slot as keyof EquippedWardrobe] === item.id;
    }
    const r = item.room ?? decorRoom;
    return (equippedDecorByRoom[r]?.[item.slot] ?? null) === item.id;
  };

  return (
    <div className="grid grid-cols-2 gap-2 overflow-y-auto pb-1">
      {items.map((item) => {
        const owned = ownedItems.includes(item.id);
        const eq = isEquipped(item);
        const canAfford = coins >= item.price;
        return (
          <button
            key={item.id}
            type="button"
            disabled={!owned && !canAfford}
            onClick={() => onBuyOrEquip(item)}
            className="flex items-center gap-2 rounded-2xl border p-2.5 text-left transition active:scale-95 disabled:opacity-50"
            style={{
              backgroundColor: eq ? '#FFF3E4' : '#FFFFFF',
              borderColor: eq ? hud.accentCoral : hud.border
            }}
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
              style={{ backgroundColor: item.accentColor ?? '#FFF5EB' }}
            >
              {item.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-extrabold">{item.name}</div>
              {tab === 'clothing' && SLOT_LABELS[item.slot] && (
                <div className="text-[9px] font-bold uppercase tracking-wide" style={{ color: hud.textSecondary }}>
                  {SLOT_LABELS[item.slot]}
                </div>
              )}
              <div className="mt-0.5 text-[10px] font-bold" style={{ color: hud.textSecondary }}>
                {eq ? (
                  <span className="inline-flex items-center gap-0.5 text-emerald-700">
                    <Check className="h-3 w-3" /> Equipped
                  </span>
                ) : owned ? (
                  'Tap to equip'
                ) : (
                  `₱${item.price.toLocaleString()}`
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

