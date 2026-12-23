import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { SHOP_ITEMS } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { EquippedRoom, EquippedWardrobe, ShopItem } from '../../types/game';
import { PesoCoin } from '../hud/PesoCoin';

interface ShopModalProps {
  coins: number;
  ownedItems: string[];
  equippedWardrobe: EquippedWardrobe;
  equippedRoom: EquippedRoom;
  onBuyOrEquip: (item: ShopItem) => void;
  onClose: () => void;
}

export function ShopModal({
  coins,
  ownedItems,
  equippedWardrobe,
  equippedRoom,
  onBuyOrEquip,
  onClose
}: ShopModalProps) {
  const [tab, setTab] = useState<'wardrobe' | 'room'>('wardrobe');
  const hud = THEME_CONFIG.hud;
  const items = SHOP_ITEMS.filter((i) => i.category === tab);

  const isEquipped = (item: ShopItem) => {
    if (item.category === 'wardrobe') {
      return equippedWardrobe[item.slot as keyof EquippedWardrobe] === item.id;
    }
    return equippedRoom[item.slot as keyof EquippedRoom] === item.id;
  };

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/25 p-3 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Shop"
        className="flex max-h-[68%] w-full flex-col rounded-3xl border p-3.5 shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold">Freya&apos;s Boutique</h2>
            <span
              className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: '#FFF1CE', color: '#8A5B10' }}
            >
              <PesoCoin size="sm" /> {coins.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shop"
            className="flex h-7 w-7 items-center justify-center rounded-full transition active:scale-90"
            style={{ backgroundColor: hud.xpTrack }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-2xl p-1" style={{ backgroundColor: hud.xpTrack }}>
          {(['wardrobe', 'room'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="rounded-xl py-1.5 text-xs font-extrabold transition"
              style={{
                backgroundColor: tab === t ? '#FFFFFF' : 'transparent',
                color: tab === t ? hud.textPrimary : hud.textSecondary
              }}
            >
              {t === 'wardrobe' ? 'Wardrobe (3D)' : 'Room (2D)'}
            </button>
          ))}
        </div>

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
      </div>
    </div>
  );
}

