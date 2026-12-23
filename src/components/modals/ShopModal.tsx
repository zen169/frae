import { useState } from 'react';
import { X } from 'lucide-react';
import { ROOM_DECOR_TABS } from '../../config/shopConfig';
import { THEME_CONFIG } from '../../config/themeConfig';
import type { ActiveRoom, EquippedDecorByRoom, EquippedWardrobe, ShopItem, ShopTab } from '../../types/game';
import { PesoCoin } from '../hud/PesoCoin';
import { ShopGrid } from './ShopGrid';

interface ShopModalProps {
  coins: number;
  ownedItems: string[];
  foodInventory: Record<string, number>;
  equippedWardrobe: EquippedWardrobe;
  equippedDecorByRoom: EquippedDecorByRoom;
  initialTab?: ShopTab;
  initialRoom?: ActiveRoom;
  onBuyFood: (foodId: string) => void;
  onBuyOrEquip: (item: ShopItem) => void;
  onClose: () => void;
}

const MAIN_TABS: readonly { id: ShopTab; label: string; emoji: string }[] = [
  { id: 'food', label: 'Food', emoji: '\uD83C\uDF56' },
  { id: 'decor', label: 'Decorations', emoji: '\uD83D\uDECB\uFE0F' },
  { id: 'clothing', label: 'Clothing', emoji: '\uD83D\uDC52' }
];

export function ShopModal({
  coins,
  ownedItems,
  foodInventory,
  equippedWardrobe,
  equippedDecorByRoom,
  initialTab = 'food',
  initialRoom = 'house',
  onBuyFood,
  onBuyOrEquip,
  onClose
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [decorRoom, setDecorRoom] = useState<ActiveRoom>(initialRoom);
  const hud = THEME_CONFIG.hud;

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/25 p-3 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-label="Shop"
        className="flex max-h-[72%] w-full flex-col rounded-3xl border p-3.5 shadow-2xl"
        style={{ backgroundColor: '#FFFBF6', borderColor: hud.border, color: hud.textPrimary }}
      >
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold">Freya&apos;s Shop</h2>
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

        {/* 3 Top Category Tabs */}
        <div className="mb-2.5 grid grid-cols-3 gap-1 rounded-2xl p-1" style={{ backgroundColor: hud.xpTrack }}>
          {MAIN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-extrabold transition"
              style={{
                backgroundColor: tab === t.id ? '#FFFFFF' : 'transparent',
                color: tab === t.id ? hud.textPrimary : hud.textSecondary
              }}
            >
              <span aria-hidden="true">{t.emoji}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Per-Room Sub-Filter Pills for Decorations */}
        {tab === 'decor' && (
          <div className="mb-2.5 grid grid-cols-4 gap-1">
            {ROOM_DECOR_TABS.map((r) => {
              const active = decorRoom === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setDecorRoom(r.id)}
                  className="flex items-center justify-center gap-0.5 rounded-full border py-1 text-[10px] font-extrabold transition active:scale-95"
                  style={{
                    backgroundColor: active ? '#FFE9D2' : '#FFFFFF',
                    borderColor: active ? hud.accentHoney : hud.border,
                    color: active ? hud.textPrimary : hud.textSecondary
                  }}
                >
                  <span aria-hidden="true">{r.emoji}</span>
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <ShopGrid
          tab={tab}
          decorRoom={decorRoom}
          coins={coins}
          ownedItems={ownedItems}
          foodInventory={foodInventory}
          equippedWardrobe={equippedWardrobe}
          equippedDecorByRoom={equippedDecorByRoom}
          onBuyFood={onBuyFood}
          onBuyOrEquip={onBuyOrEquip}
        />
      </div>
    </div>
  );
}
